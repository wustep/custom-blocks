import { localDay } from "../../shared/date.ts"

type File = { agent: string; status: string; synced: string }
type Activity = { agent: string; time: string }
const key = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ")
function group<T extends { agent: string }>(items: T[]) {
  const map = new Map<string, T[]>()
  for (const item of items) {
    const name = key(item.agent)
    if (!name) continue
    const group = map.get(name) ?? []
    group.push(item)
    map.set(name, group)
  }
  return map
}

export function audit<F extends File, A extends Activity>(
  files: F[],
  events: A[],
  incomplete = false,
) {
  const memory = group(files)
  const activity = group(events.filter((e) => Number.isFinite(Date.parse(e.time))))
  const agents = new Set([...memory.keys(), ...activity.keys()])
  const results = []
  for (const agent of agents) {
    const records = memory.get(agent) ?? []
    const active = records.filter((r) => r.status.toLowerCase() !== "archived")
    if (records.length && !active.length) continue
    const log = (activity.get(agent) ?? []).sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
    const file = active.length === 1 ? active[0] : undefined
    const sync = file?.synced ?? ""
    const valid = Number.isFinite(Date.parse(sync))
    // A day-only timestamp cannot tell which same-day event happened first.
    const newer = valid
      ? log.filter((e) =>
          sync.length === 10 || e.time.length === 10
            ? localDay(e.time) > localDay(sync)
            : Date.parse(e.time) > Date.parse(sync),
        ).length
      : 0
    const state = file?.status.toLowerCase()
    let flag = ""
    if (active.length > 1) flag = "Multiple files"
    else if (!file) flag = incomplete ? "Unverified" : "No file"
    else if (state === "protected") flag = "Protected"
    else if (state === "empty") flag = "Empty"
    else if (!valid) flag = "No sync date"
    else if (newer) flag = "New activity"
    else flag = "No later activity"
    const review = !["Protected", "No later activity", "Unverified"].includes(flag)
    results.push({
      agent,
      name: (file ?? active[0] ?? log[0]).agent,
      files: active,
      latest: log[0] as A | undefined,
      newer,
      flag,
      review,
    })
  }
  return results.sort(
    (a, b) =>
      Number(b.review) - Number(a.review) || b.newer - a.newer || a.name.localeCompare(b.name),
  )
}
