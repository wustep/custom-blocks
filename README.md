# Notion custom blocks

Five interactive blocks in [one Worker](collection/). Each uses live Notion data, follows the viewer’s theme and fits a narrow page column.

| Block | Insert | Worker key | What it does |
| --- | --- | --- | --- |
| [Post Arc](collection/blocks/post-arc/) | `/post-arc` | `postArc` | Scrub a post’s view history, compare hourly pace and see its share of views by day three. |
| [Word Recall](collection/blocks/word-recall/) | `/word-recall` | `wordRecall` | Recall the missing word in a sentence, reveal the answer and schedule another attempt. |
| [Agent Pulse](collection/blocks/agent-pulse/) | `/agent-pulse` | `agentPulse` | Find agents that have gone unusually quiet and open their last logged action. |
| [Forecast Check](collection/blocks/forecast-check/) | `/forecast-check` | `forecastCheck` | Compare predictions with outcomes, inspect the Brier score and open questions due soon. |
| [Double Feature](collection/blocks/double-feature/) | `/double-feature` | `doubleFeature` | Pair films from a viewing log, pin a favorite and shuffle its companion. |

## Try locally

Use Node.js 24+, npm 10.9.9+ and the [Notion CLI](https://developers.notion.com/custom-blocks/quickstart). Tested with `ntn 0.23.38`.

```sh
cd collection
npm ci
npm run dev
```

Open the printed dev shell URL. The script generates seven fictional sources under `data/` and starts `ntn workers customblocks dev`. No account is needed. Switch blocks in the toolbar. **Appearance** changes the theme, **Bindings** shows the field mappings and **Workspace** shows the sample rows. Local grading changes only the shell’s in-memory rows.

## Deploy all five

After signing in to the intended Notion workspace, run this from the repository root with dependencies installed.

```sh
npm --prefix collection run deploy
```

The [deploy script](collection/scripts/deploy.mjs) runs `ntn workers deploy --name notion-block-collection` the first time and `ntn workers deploy` when the local `workers.json` exists. Keep that file private. Deploying publishes definitions. To insert an instance, type its slash command or choose it under `/custom`, then open **Settings → Data access**. [Notion’s deployment guide](https://developers.notion.com/custom-blocks/guides/preview-deploy) covers placement and updates.

## Bind data

Choose an existing data source for each slot and map the properties by type. Column names can differ. Each viewer needs access to the bound sources. See [Notion’s binding guide](https://developers.notion.com/custom-blocks/guides/bind-query-data).

| Block | Slot | Source | Properties |
| --- | --- | --- | --- |
| Post Arc | `posts` | X Posts | Name (title), Post ID (text), Impressions, Likes, Reposts, Replies and Bookmarks (numbers) |
| Post Arc | `tracking` | X View Tracking | Post (relation to X Posts), Views (cumulative number), Measured at (date with time) |
| Word Recall | `words` | New Words | Word (title), Definition, Examples and Pronunciation (text), Part of speech (select) |
| Word Recall | `reviews` | Word Reviews | Card (title), Due (date), Interval (number) |
| Agent Pulse | `log` | Agent Log | Action (title), Agent (select), Logged at (created time) |
| Forecast Check | `predictions` | Predictions | Prediction (title), Probability (number), Resolve date (date), Outcome (select) |
| Double Feature | `films` | Films | Name (title), Rating (number) |

**Word Reviews is a separate, private data source for one learner.** Bind an empty source with those three fields. The block inserts or updates one schedule row per word, using its Notion reference as the card title. Anyone sharing this source shares the schedule. Keep its audience as narrow as the vocabulary source. No block creates a database, adds columns or requests external network access. All other sources are read-only.

**Check types before first deployment.** If your timestamps use a different type, your outcome is a Status, or your film rating is a Select, change the corresponding declaration in [sources.ts](collection/src/sources.ts) before deploying. The readers support those variants. Use event outcomes such as Yes and No. [Block notes](collection/README.md) cover other labels, score units and limits.

## Verify

From `collection/`, run `npm run check` for behavior tests, TypeScript checks and production builds. With the sample shell running, run `npx playwright install chromium` once and `npm run test:browser` in another terminal for the browser checks.

The older projects in this repository are independent of the collection.
