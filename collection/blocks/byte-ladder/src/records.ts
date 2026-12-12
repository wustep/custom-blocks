type Run = { dataset: string; status: string; bytes: number | null; time: number }
export function ladder<T extends Run>(runs: T[], dataset: string) {
  const complete = runs.filter(
    (r): r is T & { bytes: number } =>
      !!dataset &&
      r.dataset === dataset &&
      /^(done|complete|completed)$/i.test(r.status) &&
      Number.isFinite(r.time) &&
      r.bytes !== null &&
      Number.isSafeInteger(r.bytes) &&
      r.bytes > 0,
  )
  // At equal timestamps let the smallest result establish the record.
  complete.sort((a, b) => a.time - b.time || a.bytes - b.bytes)
  let best: number | null = null
  const steps = complete
    .map((run) => {
      const delta: number | null = best === null ? null : run.bytes - best
      const record = delta === null || delta < 0
      if (record) best = run.bytes
      return { run, delta, record }
    })
    .reverse()
  return { steps, records: steps.filter((step) => step.record) }
}
