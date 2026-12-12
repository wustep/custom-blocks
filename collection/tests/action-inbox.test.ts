import assert from "node:assert/strict"
import test from "node:test"
import { inbox, current } from "../blocks/action-inbox/src/queue.ts"
const items = ["Pending", "error", "Approved", "Pending", "Denied", "Completed"].map(
  (status, i) => ({ key: String(i), status, tags: i === 3 ? ["Other"] : ["Work", "Notes"] }),
)
test("a tag filter applies to every queue and only pending requests enter review", () => {
  const groups = inbox(items, "Work")
  assert.deepEqual(groups.pending, [items[0]])
  assert.deepEqual(groups.errors, [items[1]])
  assert.equal(groups.history.length, 3)
})
test("follow a selected page through reordering and clamp after it leaves the queue", () => {
  assert.equal(current(items, "3", 0).item.key, "3")
  assert.equal(current([items[1]], "3", 3).index, 0)
  assert.equal(current([], "3", 3).item, undefined)
})
