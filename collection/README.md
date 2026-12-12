# Collection notes

[Setup, deployment and property mappings](../README.md) · [Worker declarations](src/index.ts) · [Source schemas](src/sources.ts) · [Shared React components](blocks/shared/)

## Reading the blocks

### Post Arc

Select a post, then hover over the chart or focus it and use the arrow keys. Home and End jump to the first and last observations. **Per hour** shows the change in cumulative views divided by the actual hours between samples. A correction can produce a negative rate.

The block derives publication time from the numeric [X Snowflake ID](https://github.com/twitter-archive/snowflake/tree/snowflake-2010). Keep it in a text property so the digits remain exact. If the ID is unusable, time starts at the first observation. The day-three percentage compares the last measurement from hours 70–72 with the latest plotted count once tracking reaches 72 hours. The engagement row comes from X Posts and can be newer than the chart.

### Word Recall

The oldest due review comes first, followed by unseen words. A card needs a word and definition. When the example contains the word, the prompt hides every whole-word match. Otherwise it displays the definition. **Hint** reveals the initial letter. Write access applies only to the dedicated Word Reviews source.

| Grade | Next review |
| --- | --- |
| Again | In ten minutes, resetting the day interval |
| Good | Double the interval, starting at one day |
| Easy | Triple the interval, starting at four days |

Day intervals use local calendar days and cap at 365 days. A failed save keeps the answer visible for retry. Duplicate or incomplete schedule rows pause grading until corrected. When setting up another learner, use a separate instance and schedule.

### Agent Pulse

Bars show 14 local calendar days, each row scaled to that agent’s busiest displayed day. Click a date or use **By day** in a narrow column for exact counts. Expand a row to open its latest action.

The quiet filter uses 28 days of history. For agents active on at least three distinct days, the usual gap is the median number of calendar days between active days. Twice that gap without activity triggers a flag. Multiple events on one day count toward volume but leave that baseline unchanged. Agents with no visible rows anywhere in the window are unknown.

### Forecast Check

Use one probability scale for the entire source. Notion percentage-formatted numbers normally use 0–1. The block picks 0–100 if any value is above 1 and at most 100. The scale control overrides this for the current view.

The binary Brier score is the mean squared difference between probability and outcome (1 for yes, 0 for no). Lower is better. The dashed diagonal represents perfect calibration. Select a point to compare the mean prediction in a 20-percentage-point band with the fraction of events that happened. The final band includes 100%.

[Outcome labels](blocks/forecast-check/src/scoring.ts) ignore case. Yes, True, Happened and resolved yes/true count as positive. No, False, Did not happen and resolved no/false count as negative. Empty, Pending, Open, Unresolved, In progress and Not started are open. Only open rows with a date appear in the queue. Unrecognized outcomes and invalid probabilities are excluded with a count. Correct/Incorrect alone cannot identify whether an event happened.

### Double Feature

Choose a minimum rating, select a title on either ticket or shuffle the pair. Pin one film to keep it through a shuffle. The arrow opens its Notion page. A rating filter change starts a fresh pairing. Unrated titles appear under **All ratings**. Matching titles ignore case and keep the highest rating. Select ratings can use numbers, fractions on a consistent scale or repeated stars. Ticket illustrations are drawn locally with SVG.

## Data and limits

The [Notion query API](https://developers.notion.com/custom-blocks/reference/data-source-queries) caps a subscription at 999 rows. Each view flags incomplete results. Post Arc queries measurements for only the selected post, oldest first. Agent Pulse splits a busy window into daily queries and suppresses quiet flags when any day is incomplete. Word Recall pauses grading if the review schedule is truncated to avoid inserting duplicate cards.

Bindings and grants are scoped in [the Worker](src/index.ts). The frontends use the [React SDK](https://developers.notion.com/custom-blocks/reference/react), Notion design tokens and native page navigation. Keep credentials and workspace identifiers out of client code. [Viewer permissions](https://developers.notion.com/custom-blocks/guides/security) still apply.

## Development

Run these commands in this directory.

| Command | Purpose |
| --- | --- |
| `npm run samples` | Generate missing `data/worker_*.json` files with dates relative to today. Existing files are preserved. |
| `npm run dev` | Generate samples and start the local shell. |
| `npm test` | Run behavior tests using Node’s test runner. |
| `npm run typecheck` | Check the Worker, five frontends and TypeScript tests. |
| `npm run build` | Compile the Worker and run Vite for every block. |
| `npm run test:browser` | Exercise a running dev shell with fresh synthetic samples, including both review writes and theme changes. |

The browser test expects port 9873. Set `NTN_DEV_PORT` if the shell selected a different one. Pass an existing empty directory as `npm run test:browser -- /path/to/screenshots` to save light and dark PNGs. To refresh stale fixtures, move the local `data/` directory aside and rerun `npm run dev`. The [generator](scripts/samples.mjs) creates linked records together. Generated data, preview state and deployment configuration are ignored by Git.
