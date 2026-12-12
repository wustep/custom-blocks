import test from "node:test"
import assert from "node:assert/strict"
import { audit } from "../blocks/memory-audit/src/audit.ts"
const file = (agent: string, status = "Seeded", synced = "2026-03-03") => ({
  agent,
  status,
  synced,
})
const event = (agent: string, time = "2026-03-04T10:00:00") => ({ agent, time })
test("join by normalized agent and count only strictly later activity at known precision", () => {
  const [row] = audit(
    [file("Blue  bird")],
    [event(" BLUE Bird "), event("blue bird", "2026-03-03T20:00:00")],
  )
  assert.equal(row.newer, 1)
  assert.equal(row.flag, "New activity")
  assert.equal(row.latest?.time, "2026-03-04T10:00:00")
  assert.equal(audit([file("A", "Seeded", "2026-03-04T10:00:00")], [event("A")])[0].review, false)
})
test("exclude retired agents, respect protected files and distinguish missing, duplicate and incomplete results", () => {
  const rows = audit(
    [file("a", "Archived"), file("b", "Protected"), file("c"), file("c"), file("d", "Empty")],
    ["a", "b", "e"].map((a) => event(a)),
  )
  assert.deepEqual(
    rows.filter((r) => r.review).map((r) => r.flag),
    ["Multiple files", "Empty", "No file"],
  )
  assert.equal(rows.at(-1)?.flag, "Protected")
  assert.equal(audit([], [event("e")], true)[0].flag, "Unverified")
})
