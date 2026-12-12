import test from "node:test"
import assert from "node:assert/strict"
import { shortlist, compare } from "../blocks/tool-match/src/compare.ts"
const tools = [["x"], ["x", "y"], ["y", "x"], ["y"]].map((harnesses, i) => ({
  harnesses,
  name: "Tool " + i,
  key: String(i),
  status: i === 3 ? "Deprecated" : "Active",
  tried: i === 2,
}))
test("require all harnesses, active status and optionally no prior trial", () => {
  assert.deepEqual(shortlist(tools, ["x", "y"], false), tools.slice(1, 3))
  assert.deepEqual(shortlist(tools, ["y"], true), [tools[1]])
  assert.deepEqual(shortlist(tools, ["z"], false), [])
})
test("keep the remaining tool in its column and never compare a tool with itself", () => {
  assert.deepEqual(compare(tools, ["gone", "0"]), [tools[1], tools[0]])
  assert.deepEqual(compare([tools[2]], ["2", "0"]), [tools[2]])
  assert.deepEqual(compare(tools, ["0", "0"]), tools.slice(0, 2))
})
