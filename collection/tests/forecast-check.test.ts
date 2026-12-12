import test from "node:test"
import assert from "node:assert/strict"
import { analyze, outcome } from "../blocks/forecast-check/src/scoring.ts"
const item = (value: number | null, status: string, day = "") => ({
  value,
  result: outcome(status),
  day,
})
test("Brier is mean squared probability error, with 100% included in the last band", () => {
  const data = analyze([item(100, "Yes"), item(0, "No"), item(50, "Yes"), item(50, "False")], 100)
  assert.equal(data.score, 0.125)
  assert.equal(data.buckets.at(-1)?.actual, 1)
  assert.equal(data.buckets[1].expected, 0.5)
  assert.equal(data.buckets[1].actual, 0.5)
})
test("ignore invalid, unresolved, and ambiguous outcomes, list open predictions in resolution order", () => {
  const data = analyze(
    [
      item(0.2, "open", "2026-12-30"),
      item(1, "", "2026-12-10"),
      item(null, "Yes"),
      item(3, "No"),
      item(0.9, "void"),
      item(0.8, "unknown"),
    ],
    1,
  )
  assert.equal(data.skipped, 4)
  assert.equal(data.score, null)
  assert.deepEqual(
    data.open.map((f) => f.value),
    [1, 0.2],
  )
})

test("score binary claims on the active scale and exclude partial and archived results", () => {
  const data = analyze([
    item(80, "Correct"),
    item(20, "Incorrect"),
    item(60, "Partially correct"),
    item(75, "Ongoing", "2026-01-02"),
    item(25, "Not started", "2026-01-01"),
    { ...item(90, "Incorrect"), archived: true },
    { ...item(80, "Open", "2026-01-03"), archived: true },
  ])
  assert.equal(data.scale, 100)
  assert.equal(data.count, 2)
  assert.ok(Math.abs(data.score! - 0.04) < 0.00001)
  assert.equal(data.partial, 1)
  assert.deepEqual(
    data.open.map((f) => f.value),
    [25, 75],
  )
  const fraction = analyze([item(0.7, "Correct"), { ...item(45, "Incorrect"), archived: true }])
  assert.equal(fraction.scale, 1)
  assert.equal(fraction.score, (1 - 0.7) ** 2)
  assert.equal(analyze([item(1, "Correct")], 100).score, 0.99 ** 2)
})
