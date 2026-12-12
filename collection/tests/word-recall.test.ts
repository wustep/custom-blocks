import test from "node:test"
import assert from "node:assert/strict"
import { cloze, queue, schedule, dueTime } from "../blocks/word-recall/src/schedule.ts"
const now = new Date(2026, 11, 31, 23, 55)
test("successful recall grows intervals by calendar days across year boundaries", () => {
  assert.deepEqual(schedule("word", 3, "Good", now), {
    card: "word",
    due: "2027-01-06",
    interval: 6,
  })
  assert.equal(schedule("word", 3, "Easy", now).interval, 9)
  assert.equal(schedule("word", 200, "Easy", now).interval, 365)
})
test("an again card reappears after ten minutes and gets priority over new cards", () => {
  const review = schedule("a", 5, "Again", now)
  assert.equal(dueTime(review.due), +now + 600000)
  const cards = [{ key: "b" }, { key: "a" }]
  const state = new Map([["a", review]])
  assert.deepEqual(queue(cards, state, +now), { fresh: [cards[0]], due: [], next: +now + 600000 })
  assert.deepEqual(queue(cards, state, +now + 600000).due, [cards[1]])
})
test("gaps hide every whole-word match, including punctuation, without hinting through substrings", () => {
  assert.deepEqual(cloze("art", "Art is part of art."), ["", " is part of ", "."])
  assert.deepEqual(cloze("c++", "Learn C++!"), ["Learn ", "!"])
  assert.deepEqual(cloze("log", "catalogue"), [])
})
