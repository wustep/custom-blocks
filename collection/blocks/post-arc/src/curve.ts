export const HOUR = 3600000
export function publicationTime(postId: string) {
  // X Snowflake IDs store time above the 22 worker and sequence bits.
  if (!/^\d{15,20}$/.test(postId)) return null
  const id = BigInt(postId)
  return id < 2n ** 63n ? Number(id >> 22n) + 1288834974657 : null
}
export type Sample = { time: number; views: number; hours?: number | null }
export function curve(samples: Sample[], postId: string, posted = "") {
  const byTime = new Map<number, number>()
  for (const { time, views } of samples) {
    if (Number.isFinite(time) && Number.isFinite(views) && views >= 0)
      byTime.set(time, Math.max(views, byTime.get(time) ?? 0))
  }
  const sorted = [...byTime].sort(([a], [b]) => a - b)
  const first = sorted[0]?.[0]
  const offsets = samples
    .flatMap(({ time, hours }) =>
      hours != null && Number.isFinite(hours) && hours >= 0 && byTime.has(time)
        ? [time - hours * HOUR]
        : [],
    )
    .sort((a, b) => a - b)
  // Prefer the exact identifier. A day-only Posted value has no hour of publication.
  const published = [
    publicationTime(postId),
    offsets[Math.floor(offsets.length / 2)],
    posted.includes("T") ? Date.parse(posted) : null,
  ].find((t) => t != null && t <= first)
  const fromFirst = published == null
  const start = published ?? first
  const points = sorted.map(([time, views], i) => {
    const prev = sorted[i - 1]
    const rate = prev ? ((views - prev[1]) * HOUR) / (time - prev[0]) : null
    return { hour: (time - start) / HOUR, views, rate }
  })
  const dayThree = points.filter((p) => p.hour <= 72).at(-1)
  const reached = (points.at(-1)?.hour ?? 0) >= 72
  return { points, fromFirst, dayThree: reached ? dayThree : undefined }
}
export function niceStep(n: number) {
  const unit = 10 ** Math.floor(Math.log10(Math.max(1, n)))
  return ([1, 2, 2.5, 5, 10].find((k) => k * unit >= n) ?? 10) * unit
}
