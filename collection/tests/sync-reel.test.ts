import assert from "node:assert/strict"
import test from "node:test"
import { reel } from "../blocks/sync-reel/src/reel.ts"
const run = (time: number, added: number | null = 0, updated = 0, errors = 0) => ({
  time,
  added,
  updated,
  errors,
})
test("a partial import appears under both changes and errors, sorted by actual start", () => {
  const data = reel([run(3, 2, 0, 1), run(1, 0, 1), run(2), run(NaN, 1)])
  assert.deepEqual(
    data.all.map((f) => f.state),
    ["Updated", "Unchanged", "Error"],
  )
  assert.equal(data.failures.length, 1)
  assert.equal(data.changes.length, 2)
  assert.equal(data.undated, 1)
})
test("missing and invalid counts are distinct from successful no-op runs", () => {
  const data = reel([run(0, null), run(1, 0, -1), run(2, 0, 0, 0.5)])
  assert.ok(data.all.every((f) => f.state === "Incomplete"))
  assert.equal(data.changes.length + data.failures.length, 0)
})
