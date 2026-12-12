export type Film = { key: string; name: string; rating: number | null }
export function readRating(n: number | null, option: string) {
  if (n !== null) return n
  if (!option) return null
  if (/^[★⭐]+$/.test(option)) return Array.from(option).length
  const match = option.match(/^(\d+(?:\.\d+)?)(?:\/\d+)?$/)
  return match ? Number(match[1]) : null
}

export function eligible<T extends Film>(films: T[], minimum: number | null) {
  const unique = new Map<string, T>()
  for (const film of films) {
    if (!film.name || (minimum !== null && (film.rating === null || film.rating < minimum)))
      continue
    const name = film.name.toLowerCase()
    const previous = unique.get(name)
    if (!previous || (film.rating ?? -Infinity) > (previous.rating ?? -Infinity))
      unique.set(name, film)
  }
  return [...unique.values()].sort(
    (a, b) => (b.rating ?? -Infinity) - (a.rating ?? -Infinity) || a.name.localeCompare(b.name),
  )
}

// Preserve the chosen positions as the live collection changes.
export function pair<T extends Film>(pool: T[], keys: string[]) {
  const chosen = keys.map((k) => pool.find((f) => f.key === k))
  const spare = pool.filter((f) => !chosen.includes(f))
  return [0, 1].map((i) => chosen[i] ?? spare.shift()).filter((v): v is T => !!v)
}

export function shuffle(pool: Film[], current: Film[], pinned: string, random = Math.random) {
  const fresh = pool.filter((f) => !current.some((prev) => prev.key === f.key))
  // With three candidates, let either slot change instead of implicitly pinning the second.
  if (!pinned && fresh.length === 1) pinned = current[Math.floor(random() * current.length)].key
  const take = () => fresh.splice(Math.floor(random() * fresh.length), 1)[0].key
  return current.map((f) => (f.key === pinned || !fresh.length ? f.key : take()))
}
