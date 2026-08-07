import type {
  NotionDataSourcePage,
  NotionPageId,
  NotionPagePropertyInputMap,
  NotionPagePropertyWriteMap,
} from "@notionhq/custom-blocks"
import { pages } from "@notionhq/custom-blocks"
import {
  NotionCustomBlock,
  NotionTokenScope,
  useCurrentUser,
  useDataSource,
} from "@notionhq/custom-blocks/react"
import type { CSSProperties } from "react"
import { useEffect, useMemo, useRef, useState } from "react"
import ReactDOM from "react-dom/client"
import "@notionhq/custom-blocks/nds.css"
import "./index.css"

const DATA_SOURCE_KEY = "leaderboard"
const RANKED_ATTEMPTS = 5
const PRACTICE_ATTEMPTS = 3
const MAX_RANKED_RUNS = 3
const PRACTICE_STORAGE_PREFIX = "spot-it:practice-complete"

const REQUIRED_LEADERBOARD_KEYS = [
  "player",
  "correct",
  "wrong",
  "average_time",
  "worst_time",
  "best_time",
  "score",
] as const

type LeaderboardStats = {
  correct: number
  wrong: number
  averageTime: number
  worstTime: number
  bestTime: number
  score: number
}

type SaveResult =
  | { status: "success" }
  | { status: "error"; message: string }

type LeaderboardEntry = LeaderboardStats & {
  id: string
  player: string
  update: (stats: LeaderboardStats) => Promise<SaveResult>
}

type RunResult = {
  correct: number
  wrong: number
  roundTimes: number[]
  score: number
  submitted?: boolean
}

type RunKind = "practice" | "ranked"
type RunMode = "ready" | "playing" | "complete"
type FeedbackState = "idle" | "wrong" | "correct"
type SubmitState = "idle" | "saving" | "saved" | "error"

type SpotSymbol = {
  id: string
  glyph: string
  name: string
}

type PlacedSymbol = {
  symbol: SpotSymbol
  x: number
  y: number
  size: number
  rotate: number
}

type Round = {
  id: string
  sharedId: string
  left: PlacedSymbol[]
  right: PlacedSymbol[]
}

// The 57 symbols of the original Spot it! deck (shared with wustep/spot-it).
const SYMBOLS: SpotSymbol[] = [
  { id: "anchor", glyph: "⚓", name: "anchor" },
  { id: "apple", glyph: "🍎", name: "apple" },
  { id: "bottle", glyph: "🍼", name: "baby bottle" },
  { id: "bomb", glyph: "💣", name: "bomb" },
  { id: "cactus", glyph: "🌵", name: "cactus" },
  { id: "candle", glyph: "🕯️", name: "candle" },
  { id: "taxi", glyph: "🚕", name: "taxi" },
  { id: "carrot", glyph: "🥕", name: "carrot" },
  { id: "horse", glyph: "🐴", name: "horse" },
  { id: "clock", glyph: "🕒", name: "clock" },
  { id: "clown", glyph: "🤡", name: "clown" },
  { id: "daisy", glyph: "🌼", name: "daisy" },
  { id: "dinosaur", glyph: "🦖", name: "dinosaur" },
  { id: "dolphin", glyph: "🐬", name: "dolphin" },
  { id: "dragon", glyph: "🐉", name: "dragon" },
  { id: "exclamation", glyph: "❗", name: "exclamation mark" },
  { id: "eye", glyph: "👁️", name: "eye" },
  { id: "fire", glyph: "🔥", name: "fire" },
  { id: "clover", glyph: "🍀", name: "four-leaf clover" },
  { id: "ghost", glyph: "👻", name: "ghost" },
  { id: "explosion", glyph: "💥", name: "explosion" },
  { id: "hammer", glyph: "🔨", name: "hammer" },
  { id: "heart", glyph: "❤️", name: "heart" },
  { id: "ice", glyph: "🧊", name: "ice cube" },
  { id: "house", glyph: "🏠", name: "house" },
  { id: "key", glyph: "🔑", name: "key" },
  { id: "ladybug", glyph: "🐞", name: "ladybug" },
  { id: "bulb", glyph: "💡", name: "light bulb" },
  { id: "bolt", glyph: "⚡", name: "lightning bolt" },
  { id: "lock", glyph: "🔒", name: "lock" },
  { id: "maple", glyph: "🍁", name: "maple leaf" },
  { id: "moon", glyph: "🌙", name: "moon" },
  { id: "noentry", glyph: "⛔", name: "no entry sign" },
  { id: "farmer", glyph: "🧑‍🌾", name: "farmer" },
  { id: "pencil", glyph: "✏️", name: "pencil" },
  { id: "bird", glyph: "🐦", name: "bird" },
  { id: "cat", glyph: "🐱", name: "cat" },
  { id: "person", glyph: "🧍", name: "person" },
  { id: "lips", glyph: "💋", name: "lips" },
  { id: "scissors", glyph: "✂️", name: "scissors" },
  { id: "skull", glyph: "☠️", name: "skull and crossbones" },
  { id: "snowflake", glyph: "❄️", name: "snowflake" },
  { id: "snowman", glyph: "⛄", name: "snowman" },
  { id: "spider", glyph: "🕷️", name: "spider" },
  { id: "web", glyph: "🕸️", name: "spider web" },
  { id: "sun", glyph: "☀️", name: "sun" },
  { id: "sunglasses", glyph: "😎", name: "sunglasses" },
  { id: "target", glyph: "🎯", name: "target" },
  { id: "turtle", glyph: "🐢", name: "turtle" },
  { id: "music", glyph: "🎼", name: "sheet music" },
  { id: "tree", glyph: "🌳", name: "tree" },
  { id: "drop", glyph: "💧", name: "water drop" },
  { id: "dog", glyph: "🐶", name: "dog" },
  { id: "yinyang", glyph: "☯️", name: "yin yang" },
  { id: "zebra", glyph: "🦓", name: "zebra" },
  { id: "question", glyph: "❓", name: "question mark" },
  { id: "cheese", glyph: "🧀", name: "cheese" },
]

const SYMBOLS_PER_CARD = 8

/**
 * Eight slots per card, tuned like a real Spot-it deal: one big symbol near
 * the middle, an uneven inner ring, and a looser outer ring. Cards spin the
 * whole layout (and sometimes mirror it) so no two deals look alike while
 * spacing stays collision-free.
 */
const CARD_SLOTS = [
  { r: 5, angle: 0, size: 2.5 },
  { r: 25, angle: 14, size: 1.95 },
  { r: 27, angle: 99, size: 1.8 },
  { r: 24, angle: 206, size: 2.0 },
  { r: 27, angle: 287, size: 1.75 },
  { r: 38, angle: 54, size: 1.5 },
  { r: 39, angle: 160, size: 1.6 },
  { r: 38, angle: 322, size: 1.45 },
]

function layoutSymbols(symbols: SpotSymbol[]): PlacedSymbol[] {
  const spin = Math.random() * 360
  const mirror = Math.random() < 0.5 ? -1 : 1
  return symbols.map((symbol, index) => {
    const slot = CARD_SLOTS[index % CARD_SLOTS.length]
    const angle = ((slot.angle * mirror + spin) * Math.PI) / 180
    return {
      symbol,
      x: 50 + slot.r * Math.cos(angle),
      y: 50 + slot.r * Math.sin(angle),
      size: slot.size,
      rotate: Math.round((Math.random() - 0.5) * 56),
    }
  })
}

const FIELD_LABELS: Record<string, string> = {
  player: "Player",
  correct: "Correct",
  wrong: "Wrong",
  average_time: "Average time",
  worst_time: "Worst time",
  best_time: "Best time",
  score: "Score",
}

function shuffle<T>(values: T[]): T[] {
  const result = [...values]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[swapIndex]] = [
      result[swapIndex],
      result[index],
    ]
  }
  return result
}

function createRounds(count: number): Round[] {
  return Array.from({ length: count }, (_, index) => {
    const [shared, ...rest] = shuffle(SYMBOLS)
    const perSide = SYMBOLS_PER_CARD - 1
    const left = shuffle([shared, ...rest.slice(0, perSide)])
    const right = shuffle([shared, ...rest.slice(perSide, perSide * 2)])
    return {
      id: `${Date.now()}-${index}-${Math.random()}`,
      sharedId: shared.id,
      left: layoutSymbols(left),
      right: layoutSymbols(right),
    }
  })
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function roundToHundredths(value: number): number {
  return Math.round(value * 100) / 100
}

function formatSeconds(seconds: number): string {
  return `${Math.max(0, seconds).toFixed(2)}s`
}

function numberValue(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0
}

function textValue(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function playerLabel(user: ReturnType<typeof useCurrentUser>): string {
  const name = user.name?.trim()
  if (name) return name
  const emailName = user.person.email.split("@")[0]?.trim()
  return emailName || "Player"
}

function normalizePlayer(value: string): string {
  return value.trim().toLocaleLowerCase()
}

function statsFromRow(row: NotionDataSourcePage): LeaderboardStats {
  return {
    correct: numberValue(row.propertiesByKey.correct),
    wrong: numberValue(row.propertiesByKey.wrong),
    averageTime: numberValue(row.propertiesByKey.average_time),
    worstTime: numberValue(row.propertiesByKey.worst_time),
    bestTime: numberValue(row.propertiesByKey.best_time),
    score: numberValue(row.propertiesByKey.score),
  }
}

function makeLeaderboardProperties(
  player: string,
  stats: LeaderboardStats,
): NotionPagePropertyInputMap {
  return {
    player: {
      type: "title",
      title: [{ type: "text", text: { content: player } }],
    },
    correct: { type: "number", number: stats.correct },
    wrong: { type: "number", number: stats.wrong },
    average_time: { type: "number", number: stats.averageTime },
    worst_time: { type: "number", number: stats.worstTime },
    best_time: { type: "number", number: stats.bestTime },
    score: { type: "number", number: stats.score },
  }
}

function makeRawWriteProperties(
  player: string,
  stats: LeaderboardStats,
  propertyIdsByKey: Record<string, string | undefined>,
): NotionPagePropertyWriteMap {
  const input = makeLeaderboardProperties(player, stats)
  const output: NotionPagePropertyWriteMap = {}

  for (const key of REQUIRED_LEADERBOARD_KEYS) {
    const propertyId = propertyIdsByKey[key]
    const property = input[key]
    if (propertyId === undefined || property === undefined) continue
    output[propertyId] = {
      ...property,
      id: propertyId,
    } as NotionPagePropertyWriteMap[string]
  }

  return output
}

function parseLeaderboardEntry(row: NotionDataSourcePage): LeaderboardEntry {
  const player = textValue(row.propertiesByKey.player) || "Unnamed player"
  return {
    id: row.id,
    player,
    ...statsFromRow(row),
    update: async stats => {
      const result = await row.update({
        properties: makeLeaderboardProperties(player, stats),
      })
      return result.status === "success"
        ? { status: "success" }
        : { status: "error", message: result.error.message }
    },
  }
}

function makeCreatedEntry(args: {
  id: NotionPageId
  player: string
  stats: LeaderboardStats
  propertyIdsByKey: Record<string, string | undefined>
}): LeaderboardEntry {
  return {
    id: args.id,
    player: args.player,
    ...args.stats,
    update: async stats => {
      const result = await pages.update({
        pageId: args.id,
        properties: makeRawWriteProperties(
          args.player,
          stats,
          args.propertyIdsByKey,
        ),
      })
      return result.status === "success"
        ? { status: "success" }
        : { status: "error", message: result.error.message }
    },
  }
}

/**
 * Each correct find is worth 15–100 points: full marks under ~0.8s, then a
 * smooth exponential decay (about 47 points at 3.5s, 25 at 6s) so slow finds
 * still count for something. Wrong guesses cost a flat 15 from the run total.
 */
function scoreForRound(seconds: number): number {
  const decayed = Math.round(100 * Math.exp(-Math.max(0, seconds - 0.8) / 3.5))
  return clamp(decayed, 15, 100)
}

function scoreForRun(roundTimes: number[], wrong: number): number {
  const base = roundTimes.reduce(
    (total, seconds) => total + scoreForRound(seconds),
    0,
  )
  return clamp(base - wrong * 15, 0, roundTimes.length * 100)
}

function mergeLeaderboardStats(
  previous: LeaderboardStats | undefined,
  run: RunResult,
): LeaderboardStats {
  const previousCorrect = previous?.correct ?? 0
  const nextCorrect = previousCorrect + run.roundTimes.length
  const previousTimeTotal = (previous?.averageTime ?? 0) * previousCorrect
  const runTimeTotal = run.roundTimes.reduce((total, seconds) => total + seconds, 0)
  const bestTime = Math.min(
    previous?.bestTime && previous.bestTime > 0
      ? previous.bestTime
      : Number.POSITIVE_INFINITY,
    ...run.roundTimes,
  )

  return {
    correct: nextCorrect,
    wrong: (previous?.wrong ?? 0) + run.wrong,
    averageTime: roundToHundredths(
      (previousTimeTotal + runTimeTotal) / nextCorrect,
    ),
    worstTime: roundToHundredths(
      Math.max(previous?.worstTime ?? 0, ...run.roundTimes),
    ),
    bestTime: roundToHundredths(bestTime),
    // The board tracks your best run, not an average — beat yourself to climb.
    score: Math.max(previous?.score ?? 0, run.score),
  }
}

function SymbolButton(props: {
  placed: PlacedSymbol
  disabled: boolean
  onGuess: (symbolId: string) => void
}) {
  const style = {
    left: `${props.placed.x}%`,
    top: `${props.placed.y}%`,
    "--symbol-rotation": `${props.placed.rotate}deg`,
    "--symbol-size": `${props.placed.size}rem`,
  } as CSSProperties & Record<string, string>

  return (
    <button
      type="button"
      className="symbol-button"
      style={style}
      disabled={props.disabled}
      aria-label={`Choose ${props.placed.symbol.name}`}
      onClick={() => props.onGuess(props.placed.symbol.id)}
    >
      <span aria-hidden="true">{props.placed.symbol.glyph}</span>
    </button>
  )
}

function SpotCard(props: {
  side: "a" | "b"
  symbols: PlacedSymbol[]
  feedback: FeedbackState
  disabled: boolean
  onGuess: (symbolId: string) => void
}) {
  return (
    <div className="spot-card">
      <div
        className={`card-surface card-surface--${props.side} ${
          props.feedback === "correct" ? "card-surface--correct" : ""
        }`}
        role="group"
        aria-label={`${props.side === "a" ? "Left" : "Right"} card. Choose the symbol that appears on both cards.`}
      >
        {props.symbols.map(placed => (
          <SymbolButton
            key={placed.symbol.id}
            placed={placed}
            disabled={props.disabled}
            onGuess={props.onGuess}
          />
        ))}
      </div>
    </div>
  )
}

function SetupNotice(props: { missingFields: string[] }) {
  const fields = props.missingFields
    .map(field => FIELD_LABELS[field] ?? field)
    .join(", ")

  return (
    <div className="setup-notice" role="status">
      <span className="setup-notice-icon" aria-hidden="true">
        ⓘ
      </span>
      <div>
        <strong>Connect the leaderboard database</strong>
        <p>
          Ranked submissions need the Spot-it leaderboard with these fields: {fields || "all required fields"}.
        </p>
      </div>
    </div>
  )
}

function ReadyView(props: {
  firstRun: boolean
  canStart: boolean
  hasPracticeState: boolean
  dataSourceReady: boolean
  missingFields: string[]
  rankedRunsLeft: number
  onStart: () => void
}) {
  const finished = !props.firstRun && props.rankedRunsLeft <= 0

  if (finished) {
    return (
      <div className="ready-view">
        <h2 className="ready-title">That’s a wrap!</h2>
        <p className="ready-description">
          You’ve played all {MAX_RANKED_RUNS} of your ranked runs. Your best
          score is locked in on the board — thanks for playing.
        </p>
      </div>
    )
  }

  return (
    <div className="ready-view">
      <h2 className="ready-title">Spot it!</h2>
      <p className="ready-description">
        {props.firstRun
          ? "Every pair of cards shares exactly one symbol. Warm up with three quick practice attempts — nothing from the warm-up touches the leaderboard."
          : "Find the one symbol shared by each pair. Fast eyes and clean guesses climb the board."}
      </p>
      <div className="rule-list" aria-label="Run rules">
        <div>
          <span className="rule-dot rule-dot--a" aria-hidden="true" />
          <span>Five attempts per ranked run</span>
        </div>
        <div>
          <span className="rule-dot rule-dot--b" aria-hidden="true" />
          <span>Wrong guesses cost points</span>
        </div>
        <div>
          <span className="rule-dot rule-dot--c" aria-hidden="true" />
          <span>{MAX_RANKED_RUNS} ranked runs per player — best one counts</span>
        </div>
      </div>
      <button
        type="button"
        className="primary-button start-button"
        disabled={!props.canStart}
        onClick={props.onStart}
      >
        {!props.hasPracticeState
          ? "Checking practice history…"
          : props.firstRun
            ? "Start practice run"
            : "Start ranked run"}
        <span aria-hidden="true">→</span>
      </button>
      {!props.firstRun ? (
        <p className="setup-footnote">
          {props.rankedRunsLeft} of {MAX_RANKED_RUNS} ranked runs left.
        </p>
      ) : null}
      {!props.firstRun && !props.dataSourceReady ? (
        <SetupNotice missingFields={props.missingFields} />
      ) : null}
      {props.firstRun && !props.dataSourceReady ? (
        <p className="setup-footnote">
          Practice is ready locally. Connect the database before your first ranked submission.
        </p>
      ) : null}
    </div>
  )
}

function PlayingView(props: {
  kind: RunKind
  round: Round
  attempt: number
  totalAttempts: number
  elapsedMs: number
  wrongCount: number
  feedback: FeedbackState
  onGuess: (symbolId: string) => void
  onQuit: () => void
}) {
  const feedbackText =
    props.feedback === "wrong"
      ? "Not this one — keep looking."
      : props.feedback === "correct"
        ? "Nice find."
        : "Click the symbol that appears on both cards."

  return (
    <div className="playing-view">
      <div className="playing-header">
        <div>
          <div className="run-chip">
            {props.kind === "practice" ? "Practice run" : "Ranked run"}
          </div>
          <h2>Find the match.</h2>
        </div>
        <div className="live-timer" aria-label={`Current attempt time ${formatSeconds(props.elapsedMs / 1000)}`}>
          <span>{formatSeconds(props.elapsedMs / 1000)}</span>
          <small>this attempt</small>
        </div>
      </div>

      <div className="attempt-progress">
        <span>
          Attempt <strong>{props.attempt + 1}</strong> of {props.totalAttempts}
        </span>
        <div className="attempt-dots" aria-label={`${props.attempt + 1} of ${props.totalAttempts} attempts`}>
          {Array.from({ length: props.totalAttempts }, (_, index) => (
            <span
              key={index}
              className={`attempt-dot ${index < props.attempt ? "is-complete" : ""} ${index === props.attempt ? "is-current" : ""}`}
            />
          ))}
        </div>
      </div>

      <div className={`card-pair feedback-${props.feedback}`}>
        <SpotCard
          side="a"
          symbols={props.round.left}
          feedback={props.feedback}
          disabled={props.feedback !== "idle"}
          onGuess={props.onGuess}
        />
        <div className="match-connector" aria-hidden="true">
          <span>find</span>
          <span>one</span>
        </div>
        <SpotCard
          side="b"
          symbols={props.round.right}
          feedback={props.feedback}
          disabled={props.feedback !== "idle"}
          onGuess={props.onGuess}
        />
      </div>

      <div className="playing-instruction" aria-live="polite">
        <span className={`feedback-dot feedback-dot--${props.feedback}`} aria-hidden="true" />
        {feedbackText}
      </div>

      <div className="playing-footer">
        <span>
          Wrong guesses <strong>{props.wrongCount}</strong>
        </span>
        <button type="button" className="text-button" onClick={props.onQuit}>
          Quit run
        </button>
      </div>
    </div>
  )
}

function ResultView(props: {
  result: RunResult
  kind: RunKind
  submitState: SubmitState
  submitError: string | undefined
  onSubmit: () => void
  onStart: () => void
  dataSourceReady: boolean
  missingFields: string[]
  rankedRunsLeft: number
}) {
  const isPractice = props.kind === "practice"
  const average =
    props.result.roundTimes.reduce((total, time) => total + time, 0) /
    props.result.roundTimes.length

  return (
    <div className="result-view">
      <div className="result-confetti" aria-hidden="true">
        <span>✦</span>
        <span>●</span>
        <span>✳︎</span>
      </div>
      <div className="run-chip run-chip--done">
        {isPractice ? "Warm-up complete" : "Run complete"}
      </div>
      <h2>{isPractice ? "You’re ready." : "Sharp eyes."}</h2>
      <p className="result-description">
        {isPractice
          ? "That’s the loop. Your next run can go on the board."
          : "Your run is scored from speed, correct finds, and clean guesses."}
      </p>

      <div className="score-lockup">
        <span className="score-value">{props.result.score}</span>
        <span className="score-max">/ {props.result.roundTimes.length * 100}</span>
        <span className="score-label">run score</span>
      </div>

      <div className="result-stats">
        <div>
          <span>Correct</span>
          <strong>{props.result.correct}</strong>
        </div>
        <div>
          <span>Wrong</span>
          <strong>{props.result.wrong}</strong>
        </div>
        <div>
          <span>Average</span>
          <strong>{formatSeconds(average)}</strong>
        </div>
        <div>
          <span>Best</span>
          <strong>{formatSeconds(Math.min(...props.result.roundTimes))}</strong>
        </div>
      </div>

      {isPractice ? (
        <div className="result-note result-note--practice">
          <span aria-hidden="true">✓</span>
          Practice runs stay private.
        </div>
      ) : props.submitState === "saved" ? (
        <div className="result-note result-note--saved" role="status">
          <span aria-hidden="true">✓</span>
          Saved to the leaderboard.
        </div>
      ) : props.submitState === "error" ? (
        <>
          <p className="error-message" role="alert">
            Couldn’t save this run{props.submitError ? `: ${props.submitError}` : "."}
          </p>
          <button
            type="button"
            className="primary-button"
            disabled={!props.dataSourceReady}
            onClick={props.onSubmit}
          >
            Retry save
            <span aria-hidden="true">↗</span>
          </button>
          {!props.dataSourceReady ? <SetupNotice missingFields={props.missingFields} /> : null}
        </>
      ) : !props.dataSourceReady ? (
        <SetupNotice missingFields={props.missingFields} />
      ) : (
        <div className="result-note" role="status">
          <span className="saving-dot" aria-hidden="true" />
          Saving to the leaderboard…
        </div>
      )}

      {isPractice || props.rankedRunsLeft > 0 ? (
        <button type="button" className="secondary-button" onClick={props.onStart}>
          {isPractice ? "Start ranked run" : "Run it again"}
          <span aria-hidden="true">↻</span>
        </button>
      ) : (
        <p className="setup-footnote">
          That was your final ranked run — thanks for playing!
        </p>
      )}
    </div>
  )
}

function LeaderboardPanel(props: {
  entries: LeaderboardEntry[]
  playerName: string
  isLoading: boolean
  queryError: string | undefined
  hasMore: boolean
}) {
  const currentRank = props.entries.findIndex(
    entry => normalizePlayer(entry.player) === normalizePlayer(props.playerName),
  )

  return (
    <section className="leaderboard-card" aria-labelledby="leaderboard-title">
      <header className="leaderboard-header">
        <h2 id="leaderboard-title">Leaderboard</h2>
        <div className="leaderboard-player">
          <span className="player-avatar" aria-hidden="true">
            {props.playerName.slice(0, 1).toUpperCase()}
          </span>
          <span>
            {currentRank >= 0 ? `#${currentRank + 1}` : "Not ranked"}
          </span>
        </div>
      </header>

      {props.queryError ? (
        <div className="table-message table-message--error" role="alert">
          {props.queryError}
        </div>
      ) : props.isLoading && props.entries.length === 0 ? (
        <div className="table-message">Loading the board…</div>
      ) : props.entries.length === 0 ? (
        <div className="table-message">
          <span className="empty-board-mark" aria-hidden="true">✦</span>
          <strong>Be the first name up.</strong>
          <span>Submit a ranked run to claim the top spot.</span>
        </div>
      ) : (
        <div className="leaderboard-scroll">
          <table>
            <caption className="sr-only">Spot-it player leaderboard</caption>
            <thead>
              <tr>
                <th scope="col">Player</th>
                <th scope="col">Score</th>
                <th scope="col">Correct</th>
                <th scope="col">Wrong</th>
                <th scope="col">Avg</th>
                <th scope="col">Best</th>
                <th scope="col">Worst</th>
              </tr>
            </thead>
            <tbody>
              {props.entries.map((entry, index) => {
                const isCurrentPlayer =
                  normalizePlayer(entry.player) === normalizePlayer(props.playerName)
                return (
                  <tr key={entry.id} className={isCurrentPlayer ? "is-current-player" : undefined}>
                    <th scope="row">
                      <div className="player-cell">
                        <span className={`rank-badge rank-badge--${index + 1}`}>
                          {index + 1}
                        </span>
                        <span className="player-name">
                          {entry.player}
                          {isCurrentPlayer ? <em>you</em> : null}
                        </span>
                      </div>
                    </th>
                    <td className="score-cell">{Math.round(entry.score)}</td>
                    <td>{entry.correct}</td>
                    <td>{entry.wrong}</td>
                    <td>{entry.averageTime > 0 ? formatSeconds(entry.averageTime) : "—"}</td>
                    <td>{entry.bestTime > 0 ? formatSeconds(entry.bestTime) : "—"}</td>
                    <td>{entry.worstTime > 0 ? formatSeconds(entry.worstTime) : "—"}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <footer className="leaderboard-footer">
        <span>Score is your best ranked run. Runs save automatically.</span>
        {props.hasMore ? <span>Top 50 shown</span> : null}
      </footer>
    </section>
  )
}

function App() {
  const currentUser = useCurrentUser()
  const playerName = playerLabel(currentUser)
  const {
    items,
    collectionSchema,
    propertyIdsByKey,
    isLoading,
    hasMore,
    error,
  } = useDataSource(DATA_SOURCE_KEY, { limit: 50 })

  const [hasPracticed, setHasPracticed] = useState<boolean | null>(null)
  const [mode, setMode] = useState<RunMode>("ready")
  const [runKind, setRunKind] = useState<RunKind | null>(null)
  const [rounds, setRounds] = useState<Round[]>(() =>
    createRounds(PRACTICE_ATTEMPTS),
  )
  const [attempt, setAttempt] = useState(0)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [roundStartedAt, setRoundStartedAt] = useState<number | null>(null)
  const [wrongCount, setWrongCount] = useState(0)
  const [roundTimes, setRoundTimes] = useState<number[]>([])
  const [feedback, setFeedback] = useState<FeedbackState>("idle")
  const [runResult, setRunResult] = useState<RunResult | null>(null)
  const [submitState, setSubmitState] = useState<SubmitState>("idle")
  const [submitError, setSubmitError] = useState<string | undefined>()
  const [localEntries, setLocalEntries] = useState<LeaderboardEntry[]>([])
  const advanceTimerRef = useRef<number | null>(null)

  const practiceStorageKey = `${PRACTICE_STORAGE_PREFIX}:${currentUser.id}`

  useEffect(() => {
    let completed = false
    try {
      completed = window.localStorage.getItem(practiceStorageKey) === "true"
    } catch {
      completed = false
    }
    setHasPracticed(completed)
  }, [practiceStorageKey])

  useEffect(() => {
    if (mode !== "complete" || runKind !== "practice" || runResult === null) return
    try {
      window.localStorage.setItem(practiceStorageKey, "true")
    } catch {
      // A private or restricted iframe may not permit localStorage. The current session still works.
    }
    setHasPracticed(true)
  }, [mode, practiceStorageKey, runKind, runResult])

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (mode !== "playing" || roundStartedAt === null) return
    const updateTimer = () => {
      setElapsedMs(Math.max(0, performance.now() - roundStartedAt))
    }
    updateTimer()
    const interval = window.setInterval(updateTimer, 50)
    return () => window.clearInterval(interval)
  }, [mode, roundStartedAt])

  const serverEntries = useMemo(
    () => items.map(parseLeaderboardEntry),
    [items],
  )

  const { entries, rankedRunsUsed } = useMemo(() => {
    const byId = new Map<string, LeaderboardEntry>()
    for (const entry of serverEntries) byId.set(entry.id, entry)
    for (const entry of localEntries) byId.set(entry.id, entry)
    const ranked = [...byId.values()].sort(
      (left, right) =>
        right.score - left.score ||
        left.averageTime - right.averageTime ||
        left.player.localeCompare(right.player),
    )
    // Every submitted run adds exactly ATTEMPTS to `correct`, so a player's
    // run count is recoverable from their rows even across duplicates.
    const playerKey = normalizePlayer(playerName)
    let playerCorrect = 0
    for (const entry of byId.values()) {
      if (normalizePlayer(entry.player) === playerKey) {
        playerCorrect += entry.correct
      }
    }
    // One row per player on the board: the list is sorted best-first, so the
    // first entry we see for a name is that player's best.
    const seenPlayers = new Set<string>()
    const deduped = ranked.filter(entry => {
      const key = normalizePlayer(entry.player)
      if (seenPlayers.has(key)) return false
      seenPlayers.add(key)
      return true
    })
    return {
      entries: deduped,
      rankedRunsUsed: Math.floor(playerCorrect / RANKED_ATTEMPTS),
    }
  }, [localEntries, playerName, serverEntries])

  const currentEntry = entries.find(
    entry => normalizePlayer(entry.player) === normalizePlayer(playerName),
  )
  const missingFields = REQUIRED_LEADERBOARD_KEYS.filter(
    key => propertyIdsByKey[key] === undefined,
  )
  const dataSourceReady =
    collectionSchema !== undefined && missingFields.length === 0
  const firstRun = hasPracticed !== true
  const rankedRunsLeft = Math.max(0, MAX_RANKED_RUNS - rankedRunsUsed)
  const currentRound = rounds[attempt] ?? rounds[0]

  // Ranked runs save themselves — no submit button to remember.
  useEffect(() => {
    if (
      mode !== "complete" ||
      runKind !== "ranked" ||
      runResult === null ||
      runResult.submitted ||
      submitState !== "idle"
    ) {
      return
    }
    void submitRun()
    // submitRun reads freely from surrounding state; this effect only needs to
    // fire when a ranked run lands on the complete screen (or once the data
    // source becomes ready afterwards).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, runKind, runResult, submitState, dataSourceReady])

  function clearAdvanceTimer() {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current)
      advanceTimerRef.current = null
    }
  }

  function startRun() {
    if (hasPracticed === null) return
    if (hasPracticed && (!dataSourceReady || rankedRunsLeft <= 0)) return
    clearAdvanceTimer()
    const kind: RunKind = hasPracticed ? "ranked" : "practice"
    setRunKind(kind)
    setRounds(
      createRounds(kind === "ranked" ? RANKED_ATTEMPTS : PRACTICE_ATTEMPTS),
    )
    setAttempt(0)
    setElapsedMs(0)
    setRoundStartedAt(performance.now())
    setWrongCount(0)
    setRoundTimes([])
    setFeedback("idle")
    setRunResult(null)
    setSubmitState("idle")
    setSubmitError(undefined)
    setMode("playing")
  }

  function quitRun() {
    clearAdvanceTimer()
    setMode("ready")
    setRoundStartedAt(null)
    setFeedback("idle")
    setRunResult(null)
  }

  function handleGuess(symbolId: string) {
    if (
      mode !== "playing" ||
      feedback !== "idle" ||
      currentRound === undefined ||
      roundStartedAt === null
    ) {
      return
    }

    if (symbolId !== currentRound.sharedId) {
      setWrongCount(count => count + 1)
      setFeedback("wrong")
      clearAdvanceTimer()
      advanceTimerRef.current = window.setTimeout(() => {
        setFeedback("idle")
        advanceTimerRef.current = null
      }, 300)
      return
    }

    const durationSeconds = roundToHundredths(
      Math.max(0.01, (performance.now() - roundStartedAt) / 1000),
    )
    const nextRoundTimes = [...roundTimes, durationSeconds]
    const nextCorrect = attempt + 1
    setRoundTimes(nextRoundTimes)
    setFeedback("correct")
    clearAdvanceTimer()

    if (attempt === rounds.length - 1) {
      setRunResult({
        correct: nextCorrect,
        wrong: wrongCount,
        roundTimes: nextRoundTimes,
        score: scoreForRun(nextRoundTimes, wrongCount),
      })
      advanceTimerRef.current = window.setTimeout(() => {
        setMode("complete")
        setRoundStartedAt(null)
        setElapsedMs(durationSeconds * 1000)
        advanceTimerRef.current = null
      }, 650)
      return
    }

    advanceTimerRef.current = window.setTimeout(() => {
      setAttempt(currentAttempt => currentAttempt + 1)
      setRoundStartedAt(performance.now())
      setElapsedMs(0)
      setFeedback("idle")
      advanceTimerRef.current = null
    }, 650)
  }

  function upsertLocalEntry(entry: LeaderboardEntry) {
    setLocalEntries(previous => [
      ...previous.filter(existing => existing.id !== entry.id),
      entry,
    ])
  }

  async function submitRun() {
    if (
      runKind !== "ranked" ||
      runResult === null ||
      runResult.submitted ||
      submitState === "saving" ||
      !dataSourceReady
    ) {
      return
    }

    setSubmitState("saving")
    setSubmitError(undefined)
    const nextStats = mergeLeaderboardStats(currentEntry, runResult)

    if (currentEntry !== undefined) {
      const result = await currentEntry.update(nextStats)
      if (result.status === "error") {
        setSubmitState("error")
        setSubmitError(result.message)
        return
      }
      upsertLocalEntry({ ...currentEntry, ...nextStats })
    } else {
      const result = await pages.create({
        parent: { type: "data_source_key", key: DATA_SOURCE_KEY },
        properties: makeLeaderboardProperties(playerName, nextStats),
      })
      if (result.status === "error") {
        setSubmitState("error")
        setSubmitError(result.error.message)
        return
      }
      upsertLocalEntry(
        makeCreatedEntry({
          id: result.page.id,
          player: playerName,
          stats: nextStats,
          propertyIdsByKey,
        }),
      )
    }

    setSubmitState("saved")
    setRunResult(previous =>
      previous === null ? previous : { ...previous, submitted: true },
    )
  }

  return (
    <main className="spot-it-app" aria-label="Spot it! minigame">
      <div className="spot-it-layout">
        <section className="game-card" aria-labelledby="game-title">
          {mode === "playing" && currentRound !== undefined ? (
            <PlayingView
              kind={runKind ?? "practice"}
              round={currentRound}
              attempt={attempt}
              totalAttempts={rounds.length}
              elapsedMs={elapsedMs}
              wrongCount={wrongCount}
              feedback={feedback}
              onGuess={handleGuess}
              onQuit={quitRun}
            />
          ) : mode === "complete" && runResult !== null && runKind !== null ? (
            <ResultView
              result={runResult}
              kind={runKind}
              submitState={submitState}
              submitError={submitError}
              onSubmit={submitRun}
              onStart={startRun}
              dataSourceReady={dataSourceReady}
              missingFields={missingFields}
              rankedRunsLeft={rankedRunsLeft}
            />
          ) : (
            <div id="game-title">
              <ReadyView
                firstRun={firstRun}
                canStart={
                  hasPracticed !== null &&
                  (firstRun || (dataSourceReady && rankedRunsLeft > 0))
                }
                hasPracticeState={hasPracticed !== null}
                dataSourceReady={dataSourceReady}
                missingFields={missingFields}
                rankedRunsLeft={rankedRunsLeft}
                onStart={startRun}
              />
            </div>
          )}
        </section>

        <LeaderboardPanel
          entries={entries}
          playerName={playerName}
          isLoading={isLoading}
          queryError={error?.message}
          hasMore={hasMore}
        />
      </div>

      <footer className="spot-it-footer">
        <span>Five attempts</span>
        <span className="footer-divider" aria-hidden="true">·</span>
        <span>one shared symbol</span>
        <span className="footer-divider" aria-hidden="true">·</span>
        <span>best score wins</span>
      </footer>
    </main>
  )
}

const root = document.getElementById("root")
if (!root) throw new Error("Missing #root element")

ReactDOM.createRoot(root).render(
  <NotionCustomBlock autoResize>
    <NotionTokenScope>
      <App />
    </NotionTokenScope>
  </NotionCustomBlock>,
)
