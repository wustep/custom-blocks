type Request = { key: string; status: string; tags: string[] }
export function inbox<T extends Request>(items: T[], tag: string) {
  const tagged = items.filter((t) => !tag || t.tags.includes(tag))
  return {
    pending: tagged.filter((t) => t.status.toLowerCase() === "pending"),
    errors: tagged.filter((t) => t.status.toLowerCase() === "error"),
    history: tagged.filter((t) => !["pending", "error"].includes(t.status.toLowerCase())),
  }
}
export function current<T extends Request>(rows: T[], key: string, position: number) {
  const found = rows.findIndex((r) => r.key === key)
  const index = found >= 0 ? found : Math.min(position, rows.length - 1)
  return { item: rows[index], index }
}
