import test from "node:test"
import assert from "node:assert/strict"
import {
  pair,
  eligible,
  shuffle,
  readRating,
  duration,
} from "../blocks/double-feature/src/program.ts"
const films = ["Alpha", "Beta", "Gamma", "Delta", "alpha"].map((name, i) => ({
  name,
  key: String(i),
  rating: 5 - i,
}))
test("deduplicate repeat viewings, respect minimum and read star select ratings", () => {
  assert.deepEqual(
    eligible(films, 3).map((f) => f.key),
    ["0", "1", "2"],
  )
  assert.equal(eligible(films, null).length, 4)
  assert.equal(readRating(null, "★★★★"), 4)
  assert.equal(readRating(0, ""), 0)
})
test("shuffling keeps the pin, avoids both previous titles when possible and recovers if a film is removed", () => {
  const pool = eligible(films, null)
  const current = pair(pool, [])
  assert.deepEqual(
    shuffle(pool, current, "0", () => 0),
    ["0", "2"],
  )
  assert.deepEqual(
    shuffle(pool, current, "", () => 0),
    ["2", "3"],
  )
  assert.deepEqual(
    pair(pool.slice(1), ["0", "1"]).map((f) => f.key),
    ["2", "1"],
  )
})

test("three-film pools can rotate either partner", () => {
  const pool = eligible(films, 3)
  const current = pair(pool, [])
  assert.deepEqual(
    shuffle(pool, current, "", () => 0),
    ["0", "2"],
  )
  assert.deepEqual(
    shuffle(pool, current, "", () => 0.9),
    ["2", "1"],
  )
})
test("parse half stars including a half on its own and only total known runtimes", () => {
  assert.equal(readRating(null, "★★★★½"), 4.5)
  assert.equal(readRating(null, "½"), 0.5)
  assert.equal(readRating(null, " ⭐ ⭐ ½ "), 2.5)
  assert.equal(readRating(null, "½½"), null)
  assert.equal(duration([{ minutes: 79 }, { minutes: 95 }]), "2h 54m")
  assert.equal(duration([{ minutes: null }, { minutes: 95 }]), "")
})
