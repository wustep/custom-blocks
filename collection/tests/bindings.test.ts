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
