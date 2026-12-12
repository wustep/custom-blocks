# Notion custom blocks

Ten interactive blocks in [one Worker](collection/). Each uses live Notion data, follows the viewer’s theme and fits a narrow page column.

| Block | Insert | Worker key | What it does |
| --- | --- | --- | --- |
| [Post Arc](collection/blocks/post-arc/) | `/post-arc` | `postArc` | Scrub a post’s view history, compare hourly pace and see its share of views by day three. |
| [Word Recall](collection/blocks/word-recall/) | `/word-recall` | `wordRecall` | Recall the missing word in a sentence, reveal the answer and schedule another attempt. |
| [Agent Pulse](collection/blocks/agent-pulse/) | `/agent-pulse` | `agentPulse` | Find agents that have gone unusually quiet and open their last logged action. |
| [Forecast Check](collection/blocks/forecast-check/) | `/forecast-check` | `forecastCheck` | Compare predictions with outcomes, inspect the Brier score and open questions due soon. |
| [Double Feature](collection/blocks/double-feature/) | `/double-feature` | `doubleFeature` | Pair films from a viewing log, pin a favorite and shuffle its companion. |
| [Byte Ladder](collection/blocks/byte-ladder/) | `/byte-ladder` | `byteLadder` | Follow compression records by dataset and inspect the change each experiment made. |
| [Tool Match](collection/blocks/tool-match/) | `/tool-match` | `toolMatch` | Find active tools that support a combination of harnesses and compare two side by side. |
| [Action Inbox](collection/blocks/action-inbox/) | `/action-inbox` | `actionInbox` | Review pending requests and failed actions by tag, then open the original page. |
| [Memory Audit](collection/blocks/memory-audit/) | `/memory-audit` | `memoryAudit` | Find agents without a memory file and see activity since the last sync. |
| [Sync Reel](collection/blocks/sync-reel/) | `/sync-reel` | `syncReel` | Step through film imports or jump to runs with changes or errors. |

## Try locally

Use Node.js 24+, npm 10.9.9+ and the [Notion CLI](https://developers.notion.com/custom-blocks/quickstart). Tested with `ntn 0.23.38`.

```sh
cd collection
npm ci
npm run dev
```

Open the printed dev shell URL. The script generates twelve fictional sources under `data/` and starts `ntn workers customblocks dev`. No account is needed. Switch blocks in the toolbar. **Appearance** changes the theme, **Bindings** shows the source connections and **Workspace** shows the sample rows. Local grading changes only the shell’s in-memory rows.

## Deploy the collection

After signing in to the intended Notion workspace, run this from the repository root with dependencies installed.

```sh
npm --prefix collection run deploy
```

The [deploy script](collection/scripts/deploy.mjs) runs `ntn workers deploy --name notion-block-collection` the first time and `ntn workers deploy` when the local `workers.json` exists. Keep that file private. Deploying publishes definitions. To insert an instance, type its slash command or choose it under `/custom`, then open **Settings → Data access**. [Notion’s deployment guide](https://developers.notion.com/custom-blocks/guides/preview-deploy) covers placement and updates.

## Bind data

Choose an existing source for each slot in **Settings → Data access**. Each viewer needs access to the selected sources. Read-only slots match visible columns at runtime. Word Reviews uses explicit Notion property mappings because it stores a schedule. See [Notion’s binding guide](https://developers.notion.com/custom-blocks/guides/bind-query-data).

The table lists the default columns in [sources.ts](collection/src/sources.ts). Text means rich text. The block can still run without the columns in the last column.

| Block | Slot | Source | Required fields | Optional fields |
| --- | --- | --- | --- | --- |
| Post Arc | `posts` | X Posts | Name (title), Post ID (text), Impressions, Likes, Reposts, Replies, Bookmarks (numbers) | Posted (date), Quotes (number) |
| Post Arc | `tracking` | X View Tracking | X Post (relation to posts), Recorded at (date with time), Views (cumulative number) | Hours since posting (number) |
| Word Recall | `words` | New Words | Word (title), Definition (text) | Examples, Pronunciation (text), Part of speech (select) |
| Word Recall | `reviews` | Word Reviews | Card (title), Due (date), Interval (number) | |
| Agent Pulse and Memory Audit | `log` | Agent Log | Action (title), Agent (select), Created Time (created time) | |
| Forecast Check | `predictions` | Predictions | Name (title), P (number), Date (date), Status (status), Archived (checkbox) | |
| Double Feature | `films` | Films | Title (title), Rating (star select or number) | Status (select), Runtime minutes (number) |
| Byte Ladder | `experiments` | Compression experiments | Idea (title), Status, Technique family, Dataset (selects), Result bytes (number), Created (created time) | Commit, Notes (text) |
| Tool Match | `tools` | Coding tools | Name (title), Category, Local vs cloud, Open source, Pricing, Status (selects), Harnesses, Models (multi-selects), Tried (checkbox) | |
| Action Inbox | `actions` | Agent actions | Action (title), Description (text), Status (status), Tags (multi-select) | |
| Memory Audit | `memories` | Agent memories | Name (title), Agent, Status (selects), Last synced (date) | Vendor (select), Role (text) |
| Sync Reel | `runs` | Film sync runs | Run ID (title), Started (date), Added, Updated, Errors (numbers) | Notes (text) |

**Word Reviews is a separate, private data source for one learner.** Bind an empty source with those three fields. The block inserts or updates one schedule row per word, using its Notion reference as the card title. Anyone sharing this source shares the schedule. Keep its audience as narrow as the vocabulary source. All other sources are read-only. The blocks require no external network grants and create no databases or columns.

### If columns differ

The [column resolver](collection/blocks/shared/bindings.ts) checks explicit bindings first. For reads it matches names regardless of case, spacing, underscores or hyphens, then checks aliases and compatible types. It recognizes a unique title, date and created time, status and select, single and multiple tags, and numeric or star ratings. The block shows which alternate fields it used.

For missing or ambiguous fields, the block names the slot and property and offers any compatible unused columns. A manual selection lasts for the current view. For a permanent custom name, add an alias in the resolver or adjust the default in `src/sources.ts`. If the host prompts for a connection, bind the source first. Map all three review fields explicitly in **Data access**.

[Block notes](collection/README.md) cover scoring, filters, keyboard controls and limits.

## Verify

From `collection/`, run `npm run check` for behavior tests, TypeScript checks and production builds. With the sample shell running, run `npx playwright install chromium` once and `npm run test:browser` in another terminal for the browser checks.

The older projects in this repository are independent of the collection.
