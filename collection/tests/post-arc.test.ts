import test from "node:test"
import assert from "node:assert/strict"
import { curve, HOUR, publicationTime } from "../blocks/post-arc/src/curve.ts"
const epoch = 1288834974657
const start = Date.UTC(2026, 0, 1)
const snowflake = String(BigInt(start - epoch) << 22n)
const sample = (h: number, views: number) => ({ time: start + HOUR * h, views })

test("timing comes from the post, even if tracking began late", () => {
  assert.equal(publicationTime(snowflake), start)
  const data = curve([sample(80, 80), sample(71, 70), sample(1, 10)], snowflake)
  assert.equal(data.dayThree?.views, 70)
  assert.equal(data.points[0].hour, 1)
  assert.equal(data.points[2].rate, 10 / 9)
})
test("use the first observation without a valid post ID and avoid projecting a future milestone", () => {
  const data = curve([sample(6, 100), sample(6, 99), sample(7, 0), sample(8, -2)], "abc")
  assert.equal(data.dayThree, undefined)
  assert.equal(data.fromFirst, true)
  assert.deepEqual(data.points, [
    { hour: 0, views: 100, rate: null },
    { hour: 1, views: 0, rate: -100 },
  ])
})
test("recover posting time from tracking hours or the posted timestamp", () => {
  assert.equal(curve([{ ...sample(3, 4), hours: 3 }, sample(4, 6)], "").points[1].hour, 4)
  assert.equal(curve([sample(3, 4)], "", new Date(start).toISOString()).points[0].hour, 3)
  assert.equal(curve([sample(3, 4)], "", "2026-01-01").fromFirst, true)
})
