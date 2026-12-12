export const HOUR = 3600000
export function publicationTime(postId: string) {
  // X Snowflake IDs store time above the 22 worker and sequence bits.
  if (!/^\d{15,20}$/.test(postId)) return null
  const id = BigInt(postId)
  return id < 2n ** 63n ? Number(id >> 22n) + 1288834974657 : null
}
export type Sample = { time: number; views: number }
export function curve(samples: Sample[], postId: string) {
  const byTime = new Map<number, number>()
  for (const { time, views } of samples) {
    if (Number.isFinite(time) && Number.isFinite(views) && views >= 0)
      byTime.set(time, Math.max(views, byTime.get(time) ?? 0))
  }
  const sorted = [...byTime].sort(([a], [b]) => a - b)
  const published = publicationTime(postId)
  const first = sorted[0]?.[0]
  const fromFirst = published === null || published > first
  const start = fromFirst ? first : published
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
