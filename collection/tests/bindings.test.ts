import assert from "node:assert/strict"
import test from "node:test"
import { resolveColumns, type Columns } from "../blocks/shared/bindings.ts"

function schema(fields: Record<string, string>, keys: Record<string, string> = {}) {
  const all: Columns = Object.fromEntries(
    Object.entries(fields).map(([name, type]) => [name, { name, type, id: name }]),
  )
  return {
    getPropertiesById: () => all,
    getPropertyByKey: (key: string) => all[keys[key]] ?? null,
  }
}
test("read compatible aliases and variant types without losing explicit mappings", () => {
  const { columns, problem, note } = resolveColumns(
    "films",
    schema(
      {
        "My film": "title",
        "  r A T ing ": "number",
        Status: "status",
        runtime: "number",
        Duration: "number",
      },
      { minutes: "Duration" },
    ),
  )
  assert.equal(problem, undefined)
  assert.equal(columns.minutes.name, "Duration")
  assert.equal(columns.rating.type, "number")
  assert.match(note!, /films.*Rating/)
  const log = resolveColumns("log", schema({ Title: "title", Bot: "select", Logged_at: "date" }))
  assert.equal(log.problem, undefined)
  assert.equal(log.columns.time.type, "date")
})
test("identify missing or ambiguous fields by source and property, protect write mappings", () => {
  const { problem } = resolveColumns(
    "predictions",
    schema({
      Name: "title",
      Probability: "number",
      Chance: "number",
      Date: "date",
      Outcome: "select",
    }),
  )
  assert.match(problem!, /predictions.*P \(number\).*Archived/)
  assert.doesNotMatch(problem!, /Status/)
  assert.match(
    resolveColumns("reviews", schema({ Due: "date", Card: "title", Interval: "number" })).problem!,
    /reviews.*Due/,
  )
})

test("a viewer can repair a missing read field without repurposing another mapping", () => {
  const columns = schema({
    Name: "title",
    Probability: "number",
    End: "date",
    Status: "select",
    Archived: "checkbox",
  })
  const result = resolveColumns("predictions", columns)
  assert.deepEqual(
    result.repairs.map((r) => r.options.map((p) => p.name)),
    [["End"]],
  )
  assert.match(result.problem!, /Date/)
  const fixed = resolveColumns("predictions", columns, { resolve: "End" })
  assert.equal(fixed.problem, undefined)
  assert.equal(fixed.columns.resolve.id, "End")
  assert.match(fixed.note!, /Date → End/)
  assert.match(resolveColumns("predictions", columns, { resolve: "Archived" }).problem!, /Date/)
})

test("optional film metadata can be absent without suppressing the feature", () => {
  const columns = schema({ Movie: "title", Stars: "number" })
  const result = resolveColumns("films", columns)
  assert.equal(result.problem, undefined)
  assert.match(result.note!, /Missing Status.*Missing Runtime minutes/)
})
