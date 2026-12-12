import { Worker } from "@notionhq/workers"
import { sources } from "./sources.js"

const worker = new Worker()
export default worker

// Required manifest properties hide the entire block when the host cannot bind
// a column. Resolve read-only columns from visible metadata inside the block.
// Keep the review schedule explicitly mapped for createPage and updateByKey.
function readSource(source: { name: string; properties: Record<string, { name: string }> }) {
  return {
    name: source.name,
    description:
      "Reads " +
      Object.values(source.properties)
        .map((p) => p.name)
        .join(", ") +
      ".",
  }
}

function frontend(slug: string, name: string, emoji: string) {
  return {
    name,
    icon: { type: "emoji" as const, emoji },
    slashCommand: slug,
    path: "./blocks/" + slug,
    command: "npx vite build",
    output: "dist",
    version: 1 as const,
  }
}

worker.customBlock("postArc", {
  ...frontend("post-arc", "Post Arc", "📈"),
  description: "See how quickly a post reached its audience and what happened after day three.",
  dataSources: { posts: readSource(sources.posts), tracking: readSource(sources.tracking) },
  grants: [{ action: "page.read", resource: ["data_source:posts", "data_source:tracking"] }],
})

worker.customBlock("wordRecall", {
  ...frontend("word-recall", "Word Recall", "📇"),
  description: "Practice recalling words in context and schedule the next review.",
  dataSources: { words: readSource(sources.words), reviews: sources.reviews },
  grants: [
    { action: "page.read", resource: ["data_source:words", "data_source:reviews"] },
    { action: "page.insert", resource: "data_source:reviews" },
    { action: "page.update", resource: "data_source:reviews" },
  ],
})

worker.customBlock("agentPulse", {
  ...frontend("agent-pulse", "Agent Pulse", "📡"),
  description: "Spot unusual silences and inspect two weeks of daily activity per agent.",
  dataSources: { log: readSource(sources.log) },
  grants: [{ action: "page.read", resource: "data_source:log" }],
})

worker.customBlock("forecastCheck", {
  ...frontend("forecast-check", "Forecast Check", "🎯"),
  description:
    "Compare predictions with results, check your Brier score and see what resolves next.",
  dataSources: { predictions: readSource(sources.predictions) },
  grants: [{ action: "page.read", resource: "data_source:predictions" }],
})

worker.customBlock("doubleFeature", {
  ...frontend("double-feature", "Double Feature", "🎬"),
  description: "Build a double bill from your film log. Keep a favorite and shuffle its companion.",
  dataSources: { films: readSource(sources.films) },
  grants: [{ action: "page.read", resource: "data_source:films" }],
})

worker.customBlock("byteLadder", {
  ...frontend("byte-ladder", "Byte Ladder", "🏔️"),
  description: "Trace the experiments that reduced compressed size, one dataset at a time.",
  dataSources: { experiments: readSource(sources.experiments) },
  grants: [{ action: "page.read", resource: "data_source:experiments" }],
})

worker.customBlock("toolMatch", {
  ...frontend("tool-match", "Tool Match", "🧰"),
  description:
    "Find active coding tools for a combination of harnesses and compare two side by side.",
  dataSources: { tools: readSource(sources.tools) },
  grants: [{ action: "page.read", resource: "data_source:tools" }],
})

worker.customBlock("actionInbox", {
  ...frontend("action-inbox", "Action Inbox", "📥"),
  description:
    "Read pending agent requests and failed actions by tag and open the original page to review.",
  dataSources: { actions: readSource(sources.actions) },
  grants: [{ action: "page.read", resource: "data_source:actions" }],
})

worker.customBlock("memoryAudit", {
  ...frontend("memory-audit", "Memory Audit", "🗂️"),
  description:
    "Check memory files against logged activity, and surface missing files and events after a sync.",
  dataSources: { memories: readSource(sources.memories), log: readSource(sources.log) },
  grants: [{ action: "page.read", resource: ["data_source:memories", "data_source:log"] }],
})

worker.customBlock("syncReel", {
  ...frontend("sync-reel", "Sync Reel", "🎞️"),
  description: "Step through film sync runs and jump directly to changes and import errors.",
  dataSources: { runs: readSource(sources.runs) },
  grants: [{ action: "page.read", resource: "data_source:runs" }],
})
