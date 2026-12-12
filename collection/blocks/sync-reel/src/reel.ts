type Run = { time: number; added: number | null; updated: number | null; errors: number | null }
export function count(n: number | null) {
  return n !== null && Number.isSafeInteger(n) && n >= 0 ? n : null
}

export function reel<T extends Run>(runs: T[]) {
  const frames = runs
    .filter((r) => Number.isFinite(r.time))
    .sort((a, b) => a.time - b.time)
    .map((run) => {
      const added = count(run.added),
        updated = count(run.updated),
        errors = count(run.errors)
      const changed = !!(added || updated)
      const state = errors
        ? "Error"
        : added
          ? "Added"
          : updated
            ? "Updated"
            : [added, updated, errors].includes(null)
              ? "Incomplete"
              : "Unchanged"
      return { run, added, updated, errors, changed, state }
    })
  return {
    all: frames,
    changes: frames.filter((f) => f.changed),
    failures: frames.filter((f) => f.errors),
    undated: runs.length - frames.length,
  }
}
