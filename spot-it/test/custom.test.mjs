import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"

const workerUrl = new URL("../src/index.ts", import.meta.url)

test("registers the Spot-it block and leaderboard data source", async () => {
  const workerSource = await readFile(workerUrl, "utf8")

  assert.match(workerSource, /worker\.database\("leaderboard"/)
  assert.match(workerSource, /worker\.customBlock\("spot-it"/)
  assert.match(workerSource, /path:\s*"\.\/blocks\/spot-it"/)
  assert.match(workerSource, /leaderboard:\s*\{/)
  assert.match(workerSource, /average_time/)
})
