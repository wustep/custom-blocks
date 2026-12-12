import { shiftDay } from "../../shared/date.ts"
export function historyDays(today: string) {
  return Array.from({ length: 28 }, (_, i) => shiftDay(today, i - 27))
}

export type Event = { agent: string; day: string; time: number }
export function pulse<T extends Event>(events: T[], days: string[]) {
  const grouped = new Map<string, { counts: number[]; latest: T }>()
  for (const event of events) {
    const index = days.indexOf(event.day)
    if (!event.agent || index < 0) continue
    const row = grouped.get(event.agent) ?? { counts: days.map(() => 0), latest: event }
    row.counts[index]++
    if (row.latest.time < event.time) row.latest = event
    grouped.set(event.agent, row)
  }
  return [...grouped]
    .map(([name, { counts, latest }]) => {
      const active = counts.flatMap((n, i) => (n ? [i] : []))
      const gaps = active
        .slice(1)
        .map((day, i) => day - active[i])
        .sort((a, b) => a - b)
      const mid = Math.floor(gaps.length / 2)
      const cadence =
        gaps.length < 2 ? null : (gaps[mid] + gaps[Math.floor((gaps.length - 1) / 2)]) / 2
      const silent = days.length - 1 - active[active.length - 1]
      const quiet = cadence !== null && silent >= 2 * cadence
      const visible = counts.slice(-14)
      return {
        name,
        counts: visible,
        latest,
        quiet,
        cadence,
        silent,
        total: visible.reduce((a, b) => a + b, 0),
      }
    })
    .sort(
      (a, b) =>
        Number(b.quiet) - Number(a.quiet) ||
        (a.quiet ? b.silent - a.silent : 0) ||
        b.total - a.total ||
        a.name.localeCompare(b.name),
    )
}
