type Tool = { key: string; name: string; status: string; tried: boolean; harnesses: string[] }

export function shortlist<T extends Tool>(tools: T[], required: string[], untried: boolean) {
  return tools
    .filter(
      (t) =>
        t.name &&
        t.status.toLowerCase() === "active" &&
        (!untried || !t.tried) &&
        required.every((h) => t.harnesses.includes(h)),
    )
    .sort((a, b) => a.name.localeCompare(b.name))
}

// Keep a valid choice in its original column when a filter removes the other tool.
export function compare<T extends Tool>(pool: T[], keys: string[]) {
  const left = pool.find((t) => t.key === keys[0])
  const right = pool.find((t) => t.key === keys[1])
  if (pool.length < 2) return pool
  const first = left ?? pool.find((t) => t !== right)!
  return [first, right && first !== right ? right : pool.find((t) => t !== first)!]
}
