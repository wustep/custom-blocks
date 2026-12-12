export type Outcome = 0 | 1 | "open" | "partial" | "skip"
export function outcome(value: string): Outcome {
  switch (
    value
      .trim()
      .toLowerCase()
      .replace(/^resolved\s*[:–-]\s*/, "resolved ")
  ) {
    case "correct":
    case "yes":
    case "true":
    case "resolved yes":
    case "resolved true":
    case "happened":
      return 1
    case "incorrect":
    case "no":
    case "false":
    case "resolved no":
    case "resolved false":
    case "did not happen":
      return 0
    case "partially correct":
      return "partial"
    case "ongoing":
    case "":
    case "pending":
    case "open":
    case "unresolved":
    case "in progress":
    case "not started":
      return "open"
    default:
      return "skip"
  }
}
export type Prediction = { value: number | null; result: Outcome; day: string; archived?: boolean }
export type Bucket = { index: number; n: number; yes: number; expected: number; actual: number }

export function analyze<T extends Prediction>(items: T[], override?: 1 | 100) {
  const rows = items.filter((item) => !item.archived)
  const scale =
    override ?? (rows.some(({ value }) => value !== null && value > 1 && value <= 100) ? 100 : 1)
  let partial = 0
  const groups = Array.from({ length: 5 }, (_, index) => ({ index, n: 0, yes: 0, sum: 0 }))
  let loss = 0,
    count = 0,
    skipped = 0
  const open: T[] = []
  for (const item of rows) {
    if (item.result === "partial") {
      partial++
      continue
    }
    const { value, result } = item
    if (
      value === null ||
      !Number.isFinite(value) ||
      value < 0 ||
      value > scale ||
      result === "skip"
    ) {
      skipped++
      continue
    }
    if (result === "open") {
      if (item.day) open.push(item)
      continue
    }
    const p = value / scale
    const group = groups[Math.min(4, Math.floor(p * 5))]
    group.n++
    group.sum += p
    group.yes += result
    count++
    loss += (p - result) ** 2
  }
  const buckets: Bucket[] = groups
    .filter((g) => g.n)
    .map((g) => ({ ...g, expected: g.sum / g.n, actual: g.yes / g.n }))
  return {
    scale,
    partial,
    total: rows.length,
    buckets,
    score: count ? loss / count : null,
    count,
    skipped,
    open: open.sort((a, b) => a.day.localeCompare(b.day)),
  }
}
