import assert from "node:assert/strict"
import test from "node:test"
import { ladder } from "../blocks/byte-ladder/src/records.ts"
test("compare completed runs to their prior record within one dataset", () => {
  const run = (time: number, bytes: number | null, status = "done", dataset = "a") => ({
    time,
    bytes,
    status,
    dataset,
  })
  const { steps, records } = ladder(
    [
      run(5, 83),
      run(3, 97),
      run(0, 89, "running"),
      run(1, 100),
      run(2, 90),
      run(4, 90),
      run(4, 9, "done", "b"),
      run(6, 0),
      run(7, null),
    ],
    "a",
  )
  assert.deepEqual(
    records.map((x) => x.run.bytes),
    [83, 90, 100],
  )
  assert.deepEqual(
    steps.map((x) => x.delta),
    [-7, 0, 7, -10, null],
  )
})
test("same-time ties count once and invalid dates cannot establish records", () => {
  const runs = [9, 8, 8, 7].map((bytes, i) => ({
    time: i === 3 ? NaN : 1,
    bytes,
    status: "Done",
    dataset: "slice",
  }))
  assert.deepEqual(
    ladder(runs, "slice").records.map((x) => x.run.bytes),
    [8],
  )
})
