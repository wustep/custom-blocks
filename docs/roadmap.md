# A roadmap for Notion custom blocks

| Priority | Build | Why |
| --- | --- | --- |
| **Now** | Cursor reads, live aggregates, flexible bindings | Keep results correct as tables grow and schemas vary. |
| **Next** | Boolean filters, conditional writes, private state, test scenarios, release checks | Make interactive blocks dependable for multiple viewers and maintainers. |
| **Later** | Cross-source lookups, Worker actions | Extend what blocks can do across permission boundaries. |

These proposals come from building [ten blocks in one Worker](../collection/README.md) and reviewing [Notion’s public docs](https://developers.notion.com/llms-full.txt). All signatures and example commands below are **proposed**. Examples assume bound sources and omit imports. Every operation must respect the viewer’s access and the block’s grants.

## Now

### 1. Read a complete history with a cursor

[Block queries](https://developers.notion.com/custom-blocks/reference/data-source-queries#row-limits) stop at 999 rows. `hasMore` flags truncation, but there’s no cursor or offset. The [`ntn datasources query` command](https://developers.notion.com/cli/reference/commands#data-sources) already accepts a cursor. Even [Post Arc’s single-post query](../collection/blocks/post-arc/src/index.tsx) can hit the cap. Byte Ladder can lose the experiment that established its baseline.

Offer a finite scan alongside live subscriptions. Read every page from one snapshot, break ties by page ID and invalidate the cursor if access or bindings change.

```ts
declare function readPage(query: DataSourceQuery, options: {
  limit: number
  after?: string
}): Promise<{ items: DataSourceQueryItem[], next?: string }>

let after: string | undefined
do {
  const page = await readPage(postHistory, { limit: 250, after })
  appendObservations(page.items)
  after = page.next
} while (after)
```

### 2. Subscribe to grouped counts

Notion allows [32 active subscriptions per block](https://developers.notion.com/custom-blocks/reference/data-source-queries#row-limits). [Agent Pulse](../collection/blocks/agent-pulse/src/index.tsx) can spend 29 on one overview and 28 daily queries. If a single day overflows, it disables quiet-agent alerts.

Count all matching events on the host before applying any row limit. One subscription could track daily activity per agent across daylight saving changes.

```ts
type DailyCount = { group: string, day: string, count: number }
declare function watchCounts(query: DataSourceQuery, by: {
  group: string, day: string, timeZone: string
}, receive: (counts: DailyCount[]) => void): () => void

const stop = watchCounts(lastFourWeeks, {
  group: "agent", day: "time", timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
}, updateCadence)
```

### 3. Declare optional fields and accepted types

Each [manifest property](https://developers.notion.com/workers/reference/sdk#data-source-schemas) declares one type. In the dev shell, a mismatch hid the block behind setup. We had to [resolve read fields ourselves](../collection/blocks/shared/bindings.ts), and manual repairs last only for the current view.

Let Double Feature accept numeric or star ratings and keep pairing films without runtimes. Suggest aliases, ask an editor to resolve ambiguities and save the choice on the instance. Require explicit write mappings.

```ts
declare function readField(name: string, types: NotionPropertyType[],
  options?: { aliases?: string[], optional?: boolean }): ReadField

const properties = {
  rating: readField("Rating", ["number", "select"], { aliases: ["Stars"] }),
  minutes: readField("Runtime", ["number"], { optional: true })
}
```

## Next

### 4. Combine filters before the row limit

[Filters](https://developers.notion.com/custom-blocks/reference/data-source-queries#filters) allow a single condition or a flat AND of up to 25 conditions. With nested OR, [Action Inbox](../collection/blocks/action-inbox/src/queue.ts) could fetch pending or failed requests for one tag before completed work fills the result window.

```ts
type Filter = NotionDataSourcePropertyFilter | { and: Filter[] } | { or: Filter[] }
declare function queryWhere(source: NotionDataSource, filter: Filter): DataSourceQuery

const queue = queryWhere(actions, { and: [
  { key: "tags", multiSelect: { contains: selectedTag } },
  { or: ["Pending", "Error"].map(equals => ({ key: "status", status: { equals } })) }
] })
```

### 5. Make retries and concurrent edits safe

[Worker syncs](https://developers.notion.com/workers/reference/sdk#sync-changes) support upserts. The [block SDK](https://developers.notion.com/custom-blocks/reference/pages) separates creation and updates. Two tabs can both decide to insert the first review. [Word Recall](../collection/blocks/word-recall/src/index.tsx) pauses grading on duplicate or truncated schedules.

Atomically match one card and check its revision. A null revision means create only if absent. Reuse the attempt ID on retry and return a conflict for stale or ambiguous matches.

```ts
declare function upsert(source: NotionDataSource, options: {
  match: Record<string, string>, expectedRevision: string | null
  requestId: string, set: NotionPagePropertyWrites
}): Promise<"saved" | "conflict">

const result = await upsert(reviews, {
  match: { card: cardKey }, expectedRevision: revision, requestId: attemptId, set: nextReview
})
if (result === "conflict") await reloadCard()
```

### 6. Save preferences per viewer and instance

[Browser storage](https://developers.notion.com/custom-blocks/guides/security#browser-isolation) can be blocked or shared across instances of a definition. Give signed-in viewers a small, private store that follows them across devices and resets on rebinding. Forecast Check could remember a scale override and Tool Match could reopen a shortlist.

```ts
declare function viewerSetting<T>(key: string, fallback: T): {
  get(): Promise<T>
  set(value: T): Promise<void>
}

const scale = viewerSetting<"auto" | 1 | 100>("probabilityScale", "auto")
showScale(await scale.get())
onScaleChange(value => scale.set(value))
```

### 7. Run repeatable dev-shell scenarios

The [dev shell](https://developers.notion.com/custom-blocks/guides/preview-deploy#dev-shell) supports fixtures and JSON startup output. Our [browser checks](../collection/scripts/browser-check.mjs) still drive toolbar controls, and in-app preview writes reach the workspace. Give `ntn workers customblocks test` a fixed clock and simulated permissions so a test can verify that a denied save leaves a due card available for retry.

```ts
declare function preview(key: string, options: {
  fixture: string, now: string, width: number, theme: "light" | "dark", deny: string[]
}): Promise<FrameLocator>

const deck = await preview("wordRecall", {
  fixture: "due-card", now: "2030-01-01T12:00Z", width: 280, theme: "dark",
  deny: ["page.update"]
})
await gradeCard(deck, "Good")
await expect(deck.getByText(/wasn't saved/)).toBeVisible()
await expect(deck.getByRole("button", { name: /^Good/ })).toBeEnabled()
```

### 8. Preview a Worker release

[Renaming a block key](https://developers.notion.com/workers/reference/sdk#remove-or-rename-a-custom-block) leaves existing instances pointing at the removed definition. The [CLI](https://developers.notion.com/cli/reference/commands) lists deployed capabilities but lacks a release diff. A read-only `ntn workers plan --json` could catch an accidentally omitted block and flag a new write grant before publication.

```ts
declare function planWorker(directory: string): Promise<{
  removedKeys: string[], brokenBindings: string[], addedGrants: string[]
}>

const plan = await planWorker("./collection")
if (plan.removedKeys.length || plan.brokenBindings.length) throw Error("Review migration")
console.table(plan.addedGrants)
```

## Later

### 9. Look up matches across bound sources

[Queries target one source](https://developers.notion.com/custom-blocks/reference/data-sources). [Memory Audit](../collection/blocks/memory-audit/src/audit.ts) joins two snapshots by agent label. A truncated file list can make a match look absent. Have the host check each distinct active agent against visible memory files and distinguish duplicates from incomplete results.

```ts
type Match = "one" | "multiple" | "no_visible_match" | "incomplete"
declare function lookup(left: DataSourceQuery, right: DataSourceQuery,
  on: { leftKey: string, rightKey: string }): AsyncIterable<[string, Match]>

const coverage = lookup(recentLog, activeFiles, { leftKey: "agent", rightKey: "agent" })
for await (const [agent, match] of coverage) {
  if (match === "no_visible_match") flagForReview(agent)
}
```

### 10. Invoke a narrowly scoped Worker action

[Custom blocks](https://developers.notion.com/workers/guides/custom-blocks) run in the browser without an `execute` handler. The SDK exposes no direct way for a block to call a [Worker tool](https://developers.notion.com/workers/guides/tools). Sync Reel could let an authorized editor retry one failed import while credentials stay in the Worker.

Require a declared action grant and native confirmation. The Worker must check the viewer’s permission for the selected run and deduplicate retries.

```ts
declare function invokeAction(name: string, input: {
  row: NotionPage, requestId: string
}): Promise<"queued" | "denied" | "cancelled">

const outcome = await invokeAction("retryImport", { row: failedRun.page, requestId: retryId })
if (outcome === "queued") showRetryPending()
```
