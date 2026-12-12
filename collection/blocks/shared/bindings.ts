import { sources } from "../../src/sources.ts"

export type Source = keyof typeof sources
type Column = { id: string; name: string; type: string }
export type Columns = Record<string, Column>
type Schema = {
  getPropertyByKey(key: string): Column | null
  getPropertiesById(): Readonly<Record<string, Column | undefined>>
}

const aliases: Record<string, string[]> = {
  Description: ["Details", "Summary"],
  Tags: ["Labels", "Topics"],
  "Last synced": ["Synced at", "Last sync"],
  Vendor: ["Provider"],
  Role: ["Purpose"],
  Started: ["Start", "Started at", "Created time"],
  Added: ["Inserted", "New"],
  Updated: ["Changed", "Modified"],
  Errors: ["Failures", "Error count"],
  Category: ["Kind", "Type"],
  Harnesses: ["Harness", "Supported harnesses"],
  Models: ["Model", "Supported models"],
  "Local vs cloud": ["Location", "Environment"],
  Pricing: ["Price", "Cost"],
  "Open source": ["OSS"],
  Tried: ["Tested"],
  "Result bytes": ["Bytes", "Compressed bytes", "Result size"],
  Created: ["Created time", "Date", "Started"],
  "Technique family": ["Technique", "Family"],
  Dataset: ["Corpus"],
  Commit: ["Revision", "Hash"],
  Notes: ["Note", "Details"],
  "Post ID": ["Tweet ID", "X ID"],
  Posted: ["Published", "Posted at", "Created time"],
  Impressions: ["Views"],
  Reposts: ["Retweets"],
  Replies: ["Comments"],
  Bookmarks: ["Saves"],
  Quotes: ["Quote tweets"],
  "X Post": ["Post", "Tweet", "Posts"],
  "Recorded at": ["Measured at", "Timestamp", "Recorded", "Created time"],
  "Hours since posting": ["Hours", "Elapsed hours"],
  Views: ["Impressions", "View count"],
  Definition: ["Meaning"],
  Examples: ["Example", "Sentence"],
  Pronunciation: ["Phonetics", "IPA"],
  "Part of speech": ["POS", "Word class"],
  Agent: ["Bot", "Agent name"],
  "Created Time": ["Logged at", "Created", "Timestamp", "Date"],
  P: ["Probability", "Chance", "Confidence"],
  Date: ["Resolve date", "Resolve by", "Due"],
  Status: ["Outcome", "Result", "State"],
  Archived: ["Archive", "Is archived"],
  Rating: ["Stars", "My rating", "Score"],
  "Runtime minutes": ["Runtime", "Minutes", "Duration"],
}
// These fields enrich the view but aren't needed to compute its main result.
const supplemental: Partial<Record<Source, string[]>> = {
  posts: ["posted", "quotes"],
  tracking: ["hours"],
  words: ["example", "pronunciation", "part"],
  films: ["status", "minutes"],
  experiments: ["commit", "notes"],
  memories: ["vendor", "role"],
  runs: ["notes"],
}

const alternatives: Record<string, string[]> = {
  date: ["created_time"],
  created_time: ["date"],
  status: ["select"],
  select: ["status"],
  multi_select: ["select"],
}
const normalize = (s: string) => s.toLowerCase().replace(/[\s_-]+/g, "")

export type Repair = { key: string; name: string; options: Column[] }
export function resolveColumns(
  source: Source,
  schema: Schema,
  overrides: Record<string, string> = {},
) {
  const { properties, name } = sources[source]
  const columns: Columns = {}
  const problems: string[] = []
  const changes: string[] = []
  const repairs: Repair[] = []
  const visible = Object.values(schema.getPropertiesById()).filter((p): p is Column => !!p)
  const bound = new Set(Object.keys(properties).map((key) => schema.getPropertyByKey(key)?.id))
  for (const [key, prop] of Object.entries(properties)) {
    const direct = schema.getPropertyByKey(key)
    const types = [prop.type, ...(alternatives[prop.type] ?? [])]
    if (prop.name === "Rating") types.push("number", "rich_text")
    let match = direct
    // Never infer a write destination, including the due date on a review.
    if (!direct && source !== "reviews") {
      const options = visible.filter((p) => !bound.has(p.id) && types.includes(p.type))
      const names = [prop.name, key, ...(aliases[prop.name] ?? [])].map(normalize)
      const exact = options.filter((p) => normalize(p.name) === names[0])
      const candidates = exact.length
        ? exact
        : options.filter((p) => prop.type === "title" || names.includes(normalize(p.name)))
      match =
        options.find((p) => p.id === overrides[key]) ??
        (candidates.length === 1 ? candidates[0] : null)
      if (match) bound.add(match.id)
      else repairs.push({ key, name: prop.name, options })
    }
    if (!match || (source === "reviews" ? match.type !== prop.type : !types.includes(match.type))) {
      if (supplemental[source]?.includes(key)) changes.push("Missing " + prop.name)
      else problems.push(prop.name + " (" + prop.type.replaceAll("_", " ") + ")")
      continue
    }
    columns[key] = match
    if (overrides[key] || match.name !== prop.name || match.type !== prop.type)
      changes.push(
        prop.name +
          " → " +
          match.name +
          (match.type === prop.type ? "" : " (" + match.type.replaceAll("_", " ") + ")"),
      )
  }
  const slot = name + " [" + source + "]"
  return {
    columns,
    repairs: repairs.map((r) => ({ ...r, options: r.options.filter((c) => !bound.has(c.id)) })),
    problem: problems.length
      ? (source === "reviews" ? "Check " + slot + " in Data access. Map " : slot + " needs ") +
        problems.join(", ") +
        "."
      : undefined,
    note: changes.length ? slot + " · " + changes.join(", ") : undefined,
  }
}
