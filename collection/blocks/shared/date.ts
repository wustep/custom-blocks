export function dayKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return date.getFullYear() + "-" + month + "-" + day
}

export function localDay(value: string) {
  if (!value) return ""
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "" : dayKey(date)
}

export function shiftDay(ymd: string, days: number) {
  const date = new Date(ymd + "T12:00:00")
  date.setDate(date.getDate() + days)
  return dayKey(date)
}
export function shortDate(ymd: string) {
  return new Date(ymd + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })
}
