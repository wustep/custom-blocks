# Spot-it custom block worker

A five-attempt Spot-it minigame for Notion. The first time a player enters,
they complete a private practice run. Ranked runs can be submitted repeatedly
and update one leaderboard row per player with correct, wrong, average time,
worst time, best time, and score.

## Local development

```zsh
npm install
npm run check
npm run build:block
ntn customblocks dev
```

Open the local dev shell at `http://localhost:9873`.

## Deployment

```zsh
ntn login
ntn workers deploy
```

The worker declares a managed `leaderboard` database in `src/index.ts`. The
block uses the `@notionhq/custom-blocks` SDK to read the configured data source,
identify the current Notion user, and create or update that player's row.
