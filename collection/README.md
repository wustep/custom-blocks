# Collection notes

[Setup, deployment and property mappings](../README.md) · [Worker declarations](src/index.ts) · [Source schemas](src/sources.ts) · [Shared React components](blocks/shared/)

## Reading the blocks

### Post Arc

The first post with multiple linked observations is selected when available. Select a post, then hover over the chart or focus it and use the arrow keys. Home and End jump to the first and last observations. **Per hour** shows the change in cumulative views divided by the actual hours between samples. A correction can produce a negative rate.

The block derives publication time from the numeric [X Snowflake ID](https://github.com/twitter-archive/snowflake/tree/snowflake-2010). Keep it in a text property so the digits remain exact. If the ID is unusable, the block tries the median publication time implied by Hours since posting, then a timed Posted value. With neither available it starts at the first observation and omits the day-three percentage. The day-three percentage compares the last measurement from hours 70–72 with the latest plotted count once tracking reaches 72 hours. The engagement row comes from X Posts and can be newer than the chart.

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

Use one probability scale for the entire source. Notion percentage-formatted numbers normally use 0–1. The block skips archived rows before it detects a scale. It picks 0–100 if any remaining value is above 1 and at most 100, otherwise 0–1. Use the scale control to override detection for the current view, especially when every value is zero or one.

The binary Brier score is the mean squared difference between probability and outcome (1 for yes, 0 for no). Lower is better. The dashed diagonal represents perfect calibration. Select a point to compare the mean prediction in a 20-percentage-point band with the fraction of events that happened. The final band includes 100%.

Use Left and Right to move between plotted bands. [Outcome labels](blocks/forecast-check/src/scoring.ts) ignore case.

| Status | Treatment |
| --- | --- |
| Correct, Yes, True, Happened, resolved yes/true | Event happened (1) |
| Incorrect, No, False, Did not happen, resolved no/false | Event did not happen (0) |
| Partially correct | Counted separately and excluded from the binary score |
| Ongoing, Not started, Open, Pending, Unresolved, In progress, blank | Open, listed by resolution date if dated |
| Unrecognized label or invalid probability | Excluded with a count |

### Double Feature

Filter by list or minimum rating, select a title on either ticket or shuffle the pair. Pin one film to keep it through a shuffle. The arrow opens its Notion page. Changing either filter starts a fresh pairing. The footer totals the running time when both films have a known duration. Unrated titles appear under **All ratings**. Matching titles ignore case and keep the highest rating. Select ratings can use numbers, fractions on a consistent scale or stars including a trailing ½ and a standalone ½. Ticket illustrations are drawn locally with SVG.

### Byte Ladder

Choose a dataset. **Records** lists strict improvements in compressed size, newest first. **All runs** includes ties and regressions. Each delta compares that run with the previous best on the selected dataset. Expand a result for notes, revision and page access.

The first measured run establishes the baseline. Only Done, Complete or Completed rows with positive integer byte counts and valid creation dates qualify. At equal timestamps the smallest result sets the record. Savings are recomputed from the loaded history.

### Tool Match

Select one or more harnesses to require all of them. **Untried only** excludes checked rows. Choose either tool by name. **Differences only** hides fields that match, including tag sets in different orders. A single match stays visible. Clear filters from the empty state. Only named Active tools enter the comparison.

### Action Inbox

Pick a tag or select one on a request. The status tabs separate Pending and Error from the remaining actions. Step through the filtered requests or expand **Browse** to jump ahead. **Review in Notion** opens the action page. The block cannot approve or deny a request.

### Memory Audit

Connect both the memory files and the log. The join uses Agent labels, ignoring case and extra spaces. The **Review** view surfaces missing or duplicate files, empty files, missing sync dates and activity after a sync. Protected files stay out of review. Archived files are ignored, and agents with only archived files stay hidden.

Select an agent to open a file or the latest logged action. A new action is a reason to check the file. It does not establish that the file is stale. Date-only comparisons count strictly later local days, leaving same-day ordering unknown. The block uses the most recent log entries and marks coverage as unverified when a truncated file list could conceal a match.

### Sync Reel

The filmstrip runs from oldest to newest and opens at the latest dated import. Use Left, Right, Home and End on the selected frame, or the previous and next buttons. **Changes** includes additions and updates. **Errors** includes any run reporting errors, even if other entries were saved. Missing or invalid counts appear as dashes. Undated runs are counted separately.

## Data and limits

The [Notion query API](https://developers.notion.com/custom-blocks/reference/data-source-queries) caps a subscription at 999 rows. Each view flags incomplete results. Post Arc groups recent observations by relation. If the overview is truncated it queries the selected post separately, oldest first. Agent Pulse splits a busy window into daily queries and suppresses quiet flags when any day is incomplete. Word Recall pauses grading if the review schedule is truncated to avoid inserting duplicate cards.

Bindings and grants are scoped in [the Worker](src/index.ts). The frontends use the [React SDK](https://developers.notion.com/custom-blocks/reference/react), Notion design tokens and native page navigation. Keep credentials and workspace identifiers out of client code. [Viewer permissions](https://developers.notion.com/custom-blocks/guides/security) still apply.

## Development

Run these commands in this directory.

| Command | Purpose |
| --- | --- |
| `npm run samples` | Generate missing `data/worker_*.json` files with dates relative to today. Existing files are preserved. |
| `npm run dev` | Generate samples and start the local shell. |
| `npm test` | Run behavior tests using Node’s test runner. |
| `npm run typecheck` | Check the Worker, ten frontends and TypeScript tests. |
| `npm run build` | Compile the Worker and run Vite for every block. |
| `npm run test:browser` | Exercise a running dev shell with fresh synthetic samples, including review writes, keyboard interaction, both themes, reduced motion and narrow widths. |

The browser test expects port 9873. Set `NTN_DEV_PORT` if the shell selected a different one. Pass an existing empty directory as `npm run test:browser -- /path/to/screenshots` to save a light and a dark PNG for each block. The script refuses to overwrite existing files. To refresh stale fixtures, move the local `data/` directory aside and rerun `npm run dev`. The [generator](scripts/samples.mjs) creates linked records together. Generated data, preview state and deployment configuration are ignored by Git.
