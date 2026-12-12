// The shell keeps edits in memory. Never overwrite an existing local sample file.
import { mkdirSync, writeFileSync } from "node:fs"
import { randomUUID } from "node:crypto"
import { sources } from "../src/sources.ts"
import { dayKey, shiftDay } from "../blocks/shared/date.ts"

mkdirSync("data", { recursive: true })
const today = dayKey(new Date())
const day = (n) => shiftDay(today, n)
const hour = 3600_000
function sample(key, rows, extra = {}) {
  const { name, properties } = sources[key]
  const schema = { ...properties, ...extra }
  const file = "data/worker_" + key + ".json"
  try {
    writeFileSync(file, JSON.stringify({ type: "worker", name, schema, rows }, null, 2) + "\n", {
      flag: "wx",
    })
  } catch (error) {
    if (error.code !== "EEXIST") throw error
    console.log("Keeping " + file)
  }
}

const tracking = []
const posts = [
  ["A pocket guide to the night sky", 48620, 2164, 368, 81, 927, 144],
  ["What a year of drawing every morning taught me", 19407, 904, 121, 37, 406, 105],
  ["A little tool for swapping plant cuttings", 6872, 392, 64, 28, 151, 52],
].map(([name, impressions, likes, reposts, replies, bookmarks, hours], i) => {
  const id = randomUUID()
  const start = Date.now() - hours * hour
  const postId = String(BigInt(start - 1288834974657) << 22n)
  const growth = (h) =>
    1 -
    Math.exp(-h / (14 + i * 8)) +
    0.22 / (1 + Math.exp(-(h - 43) / 3)) +
    0.14 / (1 + Math.exp(-(h - 86) / 4)) +
    0.001 * h
  for (let h = 0; h <= hours; h++) {
    tracking.push({
      id: "sample-" + i + "-" + h,
      post: [{ id, table: "block" }],
      hours: h,
      time: new Date(start + h * hour).toISOString(),
      views: Math.round((impressions * growth(h)) / growth(hours)),
    })
  }
  return {
    id,
    name,
    postId,
    posted: new Date(start).toISOString(),
    impressions,
    likes,
    reposts,
    replies,
    quotes: 12 - i * 4,
    bookmarks,
  }
})
sample("posts", [{ id: randomUUID(), name: "An untimed sketch", posted: day(0) }, ...posts])
sample("tracking", tracking, {
  post: { ...sources.tracking.properties.post, targetFile: "worker_posts.json" },
})

const words = [
  [
    "liminal",
    "adjective",
    "LIM-uh-nuhl",
    "At the threshold between two states or places.",
    "The empty station felt liminal, somewhere between sleep and the start of the day.",
  ],
  [
    "lacuna",
    "noun",
    "luh-KYOO-nuh",
    "A gap where something is missing, especially in a text.",
    "A lacuna in the records left us guessing who owned the garden.",
  ],
  [
    "salient",
    "adjective",
    "SAY-lee-uhnt",
    "Especially noticeable or important.",
    "She circled the most salient sentence in the report.",
  ],
  [
    "oblique",
    "adjective",
    "oh-BLEEK",
    "Indirect in meaning or approach.",
    "He made an oblique reference to the broken window.",
  ],
  [
    "winnow",
    "verb",
    "WIN-oh",
    "To sift through a group to find what is worth keeping.",
    "We need to winnow our ideas before Friday.",
  ],
  [
    "pellucid",
    "adjective",
    "puh-LOO-sid",
    "Clear enough to see through or easy to understand.",
    "Her pellucid account made the argument easy to follow.",
  ],
  [
    "coda",
    "noun",
    "KOH-duh",
    "A concluding passage or event.",
    "An unexpected postcard was a fitting coda to our trip.",
  ],
  [
    "aplomb",
    "noun",
    "uh-PLOM",
    "Calm confidence in a difficult situation.",
    "She handled the last-minute change with aplomb.",
  ],
].map(([word, part, pronunciation, meaning, example], i) => ({
  id: "vocab-" + i,
  word,
  part,
  pronunciation,
  meaning,
  example,
}))
sample("words", words)
sample("reviews", [
  { id: "review-first", card: words[0].id, interval: 2, due: day(-1) },
  { id: "review-later", card: words[6].id, interval: 6, due: day(2) },
])

const log = []
for (const [agent, action, counts] of [
  ["Atlas", "Filed the weekly route notes", [5, 9, 7, 0, 6, 10, 4, 8, 7, 12, 8, 11, 9, 3]],
  ["Beacon", "Checked the tide tables", [7, 4, 3, 8, 2, 5, 6, 3, 5, 4, 0, 0, 0, 0]],
  ["Finch", "Sorted the field recordings", [0, 2, 6, 4, 0, 2, 6, 4, 0, 3, 4, 6, 3, 2]],
  ["Marble", "Updated the sample catalogue", [3, 0, 4, 2, 4, 4, 6, 2, 0, 0, 0, 0, 0, 0]],
  ["Orbit", "Sent the morning digest", [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]],
  ["Sprout", "Logged greenhouse temperatures", [2, 3, 4, 3, 6, 2, 1, 4, 6, 5, 4, 7, 6, 0]],
  ["Tally", "Counted unclaimed orders", [0, 4, 0, 0, 2, 0, 0, 5, 0, 0, 3, 0, 0, 0]],
]) {
  counts.forEach((count, i) => {
    for (let j = 0; j < count; j++) {
      const midnight = new Date(day(i - 13) + "T00:00:00").getTime()
      const end = i === 13 ? Date.now() : midnight + 21 * hour
      const time = new Date(midnight + ((end - midnight) * (j + 1)) / (count + 1)).toISOString()
      log.push({ id: "event-" + log.length, agent, action, time })
    }
  })
}
sample("log", log)

const predictions = []
for (const [chance, yes, total] of [
  [0.1, 1, 10],
  [0.3, 4, 10],
  [0.5, 6, 12],
  [0.7, 8, 14],
  [0.9, 11, 12],
]) {
  for (let j = 0; j < total; j++) {
    const n = predictions.length + 1
    predictions.push({
      id: "past-" + n,
      question: "Will plot " + n + " flower before the first frost?",
      chance: Math.round(chance * 100),
      archived: false,
      resolve: day(-n),
      outcome: j < yes ? "Correct" : "Incorrect",
    })
  }
}
for (const [question, chance, days] of [
  ["Will the river trail reopen this week?", 0.75, 0],
  ["Will the ceramics workshop sell out?", 0.6, 2],
  ["Will the garden yield 30 kg of tomatoes?", 0.35, 6],
  ["Will the library extend its hours?", 0.45, 20],
])
  predictions.push({
    id: "open-" + days,
    question,
    chance: Math.round(chance * 100),
    archived: false,
    resolve: day(days),
    outcome: days ? "Not started" : "Ongoing",
  })
predictions.push({
  id: "removed",
  question: "Will the old bridge close?",
  chance: 100,
  archived: true,
  resolve: day(-1),
  outcome: "Incorrect",
})
sample("predictions", predictions)

sample(
  "films",
  [
    ["The Last Ferry", 5],
    ["Orbit in Blue", 5],
    ["A Small Eclipse", 4],
    ["Rooftop Almanac", 3.5],
    ["Northbound Letters", 4],
    ["Slow Telegraph", 4.5],
    ["The Borrowed Bell", 3],
    ["Citrus Season", 4.5],
    ["The Paper Parade", 4],
    ["An Ocean of Ink", 3.5],
    ["Out Past the Dunes", 4.5],
    ["Silver Apricot", 2],
  ].map(([name, rating], i) => ({
    id: "movie-" + i,
    name,
    rating: i === 11 ? "" : "★".repeat(rating) + (rating % 1 ? "½" : ""),
    status: i === 11 ? "Watchlist" : "Watched",
    minutes: 91 + ((i * 23) % 39),
  })),
)

sample(
  "experiments",
  [
    ["Static byte model", "Baseline", 22640400, "A fixed table for a first reference."],
    [
      "Repeat the previous match",
      "Context mixing",
      21189606,
      "Remember the last offset for each context.",
    ],
    [
      "Two dictionary passes",
      "Preprocessing",
      21780122,
      "Extra dictionary cost offset the match savings.",
    ],
    [
      "Split punctuation contexts",
      "Tokenization",
      21014330,
      "Keep punctuation history separate from whitespace.",
    ],
    ["Decay old match weights", "Mixer", 20980642, "Age the longest matches first."],
    ["Four prediction lanes", "Engineering", 21059082, "Faster, but with a small size penalty."],
    [
      "Cache word endings",
      "Dictionary transform",
      20813619,
      "Reuse frequent suffixes across adjacent words.",
    ],
    [
      "Gate the short contexts",
      "Mixer",
      20761804,
      "Skip the shortest contexts on long repeated spans.",
    ],
    ["Predict section breaks", "Preprocessing", null],
    ["Small sample baseline", "Baseline", 315806, "First pass over the small sample.", "slice"],
    ["Share suffix tables", "Mixer", 309311, "Reuse the same model across segments.", "slice"],
  ].map(([idea, family, bytes, notes, dataset = "enwik8"], i) => ({
    id: "trial-" + i,
    idea,
    family,
    dataset,
    bytes: bytes ?? undefined,
    notes,
    commit: "demo-" + (i + 1),
    status: bytes ? "done" : "running",
    created: day(i - 12),
  })),
)

sample(
  "tools",
  [
    ["Arc Lamp", "IDE", ["Kite", "Shellkit"], ["Pine", "Opal"], "Local", "Free", "Yes", true],
    [
      "Burrow",
      "Orchestrator",
      ["Kite", "Scribe", "Folio"],
      ["Opal", "Dawn"],
      "Hybrid",
      "Subscription",
      "No",
      false,
    ],
    ["Crossbar", "Desktop", ["Shellkit", "Folio"], ["Reed", "Pine"], "Local", "Free", "Yes", false],
    [
      "Field Note",
      "IDE fork",
      ["Scribe", "Shellkit", "Kite"],
      ["Dawn"],
      "Local",
      "Free",
      "Yes",
      false,
    ],
    ["Mooring", "Web app", ["Folio", "Kite"], ["Reed"], "Cloud", "Subscription", "No", true],
    ["Plume", "Extension", ["Kite", "Scribe"], ["Pine"], "Hybrid", "Free", "Yes", false],
    ["Slate", "CLI", ["Shellkit", "Scribe"], ["Opal"], "Local", "Free", "Yes", true],
    ["Switchyard", "Desktop", ["Scribe"], ["Pine"], "Local", "Free", "Yes", false, "Deprecated"],
  ].map(
    (
      [name, category, harnesses, models, location, pricing, open, tried, status = "Active"],
      i,
    ) => ({
      id: "tool-" + i,
      name,
      category,
      harnesses,
      models,
      location,
      pricing,
      open,
      tried,
      status,
    }),
  ),
)

sample(
  "actions",
  [
    [
      "Publish the field notes",
      "Share the illustrated plant index with the volunteer group. The draft includes six new sketches and a revised trail guide.",
      "Pending",
      ["Publishing", "Garden"],
    ],
    [
      "Move the rehearsal",
      "Shift the weekly rehearsal to the smaller studio and notify the quartet.",
      "Pending",
      ["Calendar"],
    ],
    [
      "Order more labels",
      "Restock the greenhouse label printer with waterproof tape.",
      "Pending",
      ["Garden", "Supplies"],
    ],
    [
      "Send the final proof",
      "Forward the revised cover to the print shop.",
      "Pending",
      ["Publishing"],
    ],
    [
      "Refresh the catalogue",
      "The catalogue import stopped at a duplicate accession number.",
      "Error",
      ["Garden"],
    ],
    ["Reserve the workshop", "The booking window has closed.", "Error", ["Calendar"]],
    ["Archive last winter’s plans", "Moved to the seasonal archive.", "Completed", ["Garden"]],
    ["Schedule a reminder", "Remind the group to check the light meter.", "Approved", ["Calendar"]],
    ["Print extra copies", "The first edition is still in stock.", "Denied", ["Publishing"]],
  ].map(([action, description, status, tags], i) => ({
    id: "request-" + i,
    action,
    description,
    status,
    tags,
  })),
)

sample(
  "memories",
  [
    ["Atlas", "Route planner for the walking club.", "Seeded", "Canopy", -2],
    ["Beacon", "Checks coastal conditions for the sailing team.", "Seeded", "Canopy", -1],
    ["Finch", "Labels birdsong in field recordings.", "Empty", "Perch", null],
    ["Marble", "Maintains the sample index.", "Protected", "Foundry", -7],
    ["Orbit", "Collects updates for the morning bulletin.", "Seeded", "Perch", -4],
    ["Tally", "Keeps the order book current.", "Seeded", "Foundry", 0],
    ["Clover", "Retired event scheduler.", "Archived", "Canopy", -10],
  ].map(([agent, role, status, vendor, offset], i) => ({
    id: "file-" + i,
    name: agent.toLowerCase() + "-notes.md",
    agent,
    role,
    status,
    vendor,
    synced: offset === null ? undefined : day(offset),
  })),
)

sample(
  "runs",
  [
    [0, 0, 0, "No changes since the last import."],
    [2, 3, 0, "Added two matinees and refreshed the cast list."],
    [1, 0, 0, "Imported the latest screening."],
    [0, 0, 1, "Skipped a row with no title."],
    [0, 2, 0, "Refreshed two reviews."],
    [0, 0, 0, "No new entries."],
    [3, 1, 0, "Imported the weekend programme."],
    [0, 2, 1, "One rating could not be read. Other changes were saved."],
    [0, 0, 0, "No new entries."],
    [0, 4, 0, "Refreshed four viewing dates."],
    [2, 6, 0, "Imported two films and refreshed six reviews. All entries matched."],
  ].map(([added, updated, errors, notes], i) => ({
    id: "sync-" + i,
    run: "Import " + (301 + i),
    started: new Date(day(i - 11) + "T18:15:00").toISOString(),
    added,
    updated,
    errors,
    notes,
  })),
)
