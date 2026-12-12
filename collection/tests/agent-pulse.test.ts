import assert from "node:assert/strict"
import test from "node:test"
import { historyDays, pulse } from "../blocks/agent-pulse/src/pulse.ts"
const days = historyDays("2026-03-12").slice(-14)
const records = (agent: string, indices: number[]) =>
  indices.map((time) => ({ time, day: days[time], agent }))
test("measure silence against distinct active days, not burst volume", () => {
  const agents = pulse(
    [
      ...records("daily", [8, 9, 10, 10, 10]),
      ...records("slow", [1, 4, 7, 10]),
      ...records("new", [3, 3, 3]),
    ],
    days,
  )
  assert.equal(agents[0].name, "daily")
  assert.equal(agents[0].silent, 3)
  assert.equal(agents[0].counts[10], 3)
  assert.deepEqual(
    agents.filter((a) => a.quiet).map((a) => a.name),
    ["daily"],
  )
})
test("calendar windows cross month and daylight saving boundaries and exclude future events", () => {
  assert.equal(days[0], "2026-02-27")
  const [agent] = pulse(records("notes", [13, 14, 12, -1]), days)
  assert.equal(agent.total, 2)
  assert.equal(agent.latest.day, "2026-03-12")
  assert.equal(agent.silent, 0)
})

test("long-silent agents stay visible even with no events in the displayed fortnight", () => {
  const window = historyDays("2026-03-12")
  const [agent] = pulse(
    window.slice(0, 5).map((day, time) => ({ agent: "Scout", day, time })),
    window,
  )
  assert.equal(agent.silent, 23)
  assert.equal(agent.total, 0)
  assert.equal(agent.quiet, true)
})
