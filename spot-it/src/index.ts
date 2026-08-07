import { Worker } from "@notionhq/workers"
import * as Schema from "@notionhq/workers/schema"

const worker = new Worker()
export default worker

worker.database("leaderboard", {
  type: "managed",
  initialTitle: "Spot-it leaderboard",
  primaryKeyProperty: "player",
  schema: {
    properties: {
      player: Schema.title(),
      correct: Schema.number(),
      wrong: Schema.number(),
      average_time: Schema.number(),
      worst_time: Schema.number(),
      best_time: Schema.number(),
      score: Schema.number(),
    },
  },
})

worker.customBlock("spot-it", {
  path: "./blocks/spot-it",
  command: "npx vite build",
  output: "dist",
  version: 1,
  dataSources: {
    leaderboard: {
      name: "Spot-it leaderboard",
      description:
        "One row per player. Ranked runs update the player's aggregate stats.",
      icon: { type: "emoji", emoji: "🏆" },
      properties: {
        player: { name: "Player", type: "title" },
        correct: { name: "Correct", type: "number" },
        wrong: { name: "Wrong", type: "number" },
        average_time: { name: "Average time (s)", type: "number" },
        worst_time: { name: "Worst time (s)", type: "number" },
        best_time: { name: "Best time (s)", type: "number" },
        score: { name: "Score", type: "number" },
      },
    },
  },
})
