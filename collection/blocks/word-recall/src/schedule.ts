import { dayKey, shiftDay } from "../../shared/date.ts"

export type Grade = "Again" | "Good" | "Easy"
export type Review = { card: string; due: string; interval: number }

export function schedule(card: string, previous: number, grade: Grade, now: Date): Review {
  if (grade === "Again") return { card, interval: 0, due: new Date(+now + 600_000).toISOString() }
  const interval = Math.min(
    365,
    grade === "Good"
      ? Math.max(1, Math.round(previous * 2))
      : Math.max(4, Math.round(previous * 3)),
  )
  return { card, interval, due: shiftDay(dayKey(now), interval) }
}

export function dueTime(due: string) {
  return Date.parse(due.length === 10 ? due + "T00:00:00" : due)
}
export function queue<T extends { key: string }>(
  words: T[],
  reviews: Map<string, Review>,
  now: number,
) {
  const when = (key: string) => {
    const review = reviews.get(key)
    return review ? dueTime(review.due) : Infinity
  }
  const due = words.filter((w) => when(w.key) <= now).sort((a, b) => when(a.key) - when(b.key))
  const fresh = words.filter((w) => !reviews.has(w.key))
  return { due, fresh, next: Math.min(...words.map((w) => when(w.key)).filter((t) => t > now)) }
}

export function cloze(word: string, example: string) {
  if (!word) return []
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  const parts = example.split(
    new RegExp("(?<![\\p{L}\\p{N}])" + escaped + "(?![\\p{L}\\p{N}])", "giu"),
  )
  return parts.length > 1 ? parts : []
}
