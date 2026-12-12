import { Fragment, useRef, useState, useEffect } from "react"
import { BookOpen, Check, Lightbulb, Layers } from "lucide-react"
import { createPage } from "@notionhq/custom-blocks/pages"
import { connect, id, label, numeric, useRows, type Row } from "../../shared/notion"
import { Header, Limit, mount, Mappings, Notice, Peek, pending } from "../../shared/ui"
import { cloze, dueTime, queue, schedule, type Grade, type Review } from "./schedule"
import "./index.css"

const words = connect("words"),
  reviews = connect("reviews")
type Card = { key: string; row: Row; word: string; meaning: string; example: string }
type Stored = Review & { row?: Row }

async function save(review: Review, previous?: Stored) {
  const properties = {
    due: { type: "date" as const, date: { start: review.due } },
    interval: { type: "number" as const, number: review.interval },
  }
  const response = previous?.row
    ? await previous.row.page.updateByKey({ properties })
    : await createPage({
        parent: reviews.source,
        properties: {
          ...properties,
          card: { type: "title", title: [{ type: "text", text: { content: review.card } }] },
        },
      })
  if (response.status === "error") throw Error(response.error.message)
}

function Exercise({
  card,
  review,
  record,
  blocked,
}: {
  card: Card
  review?: Stored
  record: (r: Review) => void
  blocked: boolean
}) {
  const { word, meaning, example, row } = card
  const [revealed, reveal] = useState(false)
  const [hint, showHint] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)
  const grades = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (revealed) grades.current?.querySelector("button")?.focus({ preventScroll: true })
  }, [revealed])
  const parts = cloze(word, example)
  const pronunciation = label(row, "pronunciation")
  const part = label(row, "part")
  const plan = (grade: Grade) => schedule(card.key, review?.interval ?? 0, grade, new Date())
  async function rate(grade: Grade) {
    if (saving || blocked) return
    setSaving(true)
    setError(false)
    const next = plan(grade)
    try {
      await save(next, review)
      record(next)
    } catch {
      setError(true)
      setSaving(false)
    }
  }
  return (
    <>
      <section className="card">
        <div className="tools">
          <span>
            {part || "Word"}
            {revealed && pronunciation ? "  ·  " + pronunciation : ""}
          </span>
          {revealed ? (
            <Peek name="word" row={row} />
          ) : (
            <button aria-pressed={hint} onClick={() => showHint(!hint)}>
              <Lightbulb size={15} />
              Hint
            </button>
          )}
        </div>
        <div className="prompt" aria-live="polite">
          {revealed ? (
            <>
              <h2>{word}</h2>
              <p>{meaning}</p>
              {example && <p className="example">{example}</p>}
            </>
          ) : (
            <>
              <p className="passage">
                {parts.length
                  ? parts.map((s, i) => (
                      <Fragment key={i}>
                        {i > 0 && (
                          <span
                            role="img"
                            aria-label={hint ? "Starts with " + word[0] : "missing word"}
                            className="blank"
                          >
                            {hint ? word.slice(0, 1) : "\u00a0"}
                          </span>
                        )}
                        {s}
                      </Fragment>
                    ))
                  : meaning}
              </p>
              {hint && (
                <p className="clue">{parts.length ? meaning : "Starts with “" + word[0] + "”"}</p>
              )}
            </>
          )}
        </div>
        <div className="grades" ref={grades} aria-busy={saving}>
          {!revealed ? (
            <button className="primary" onClick={() => reveal(true)}>
              <BookOpen size={16} />
              Reveal word
            </button>
          ) : (
            (["Again", "Good", "Easy"] as const).map((grade) => {
              const n = plan(grade).interval
              return (
                <button
                  className="outline"
                  key={grade}
                  disabled={blocked || saving}
                  onClick={() => void rate(grade)}
                >
                  {grade}
                  <small>{n ? n + "d" : "10m"}</small>
                </button>
              )
            })
          )}
        </div>
      </section>
      {saving && <small role="status">Saving review…</small>}
      {error && (
        <Limit>Review wasn't saved. Check edit access to Word Reviews and try again.</Limit>
      )}
    </>
  )
}

function Deck({
  wordRows,
  reviewRows,
  full,
}: {
  wordRows: Row[]
  reviewRows: Row[]
  full: boolean
}) {
  const nextCard = useRef<HTMLDivElement>(null)
  const [now, setNow] = useState(Date.now)
  const [saved, setSaved] = useState<Map<string, Review>>(() => new Map())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [])
  const cards = wordRows.flatMap((row) => {
    const word = label(row, "word"),
      meaning = label(row, "meaning")
    return word && meaning
      ? [{ key: id(row), row, word, meaning, example: label(row, "example") }]
      : []
  })
  const byCard = new Map<string, Stored>()
  let invalid = false
  for (const row of reviewRows) {
    const card = label(row, "card"),
      due = label(row, "due"),
      interval = numeric(row, "interval")
    if (
      !card ||
      !Number.isFinite(dueTime(due)) ||
      interval === null ||
      interval < 0 ||
      byCard.has(card)
    ) {
      invalid = true
      continue
    }
    byCard.set(card, { card, due, interval, row })
  }
  // A successful save can precede the host's next subscription snapshot.
  // Discard acknowledgements as the matching snapshot arrives so later edits stay live.
  const waiting = new Map<string, Review>()
  for (const [key, value] of saved) {
    const current = byCard.get(key)
    if (
      current?.interval === value.interval &&
      Math.abs(dueTime(current.due) - dueTime(value.due)) < 60000
    )
      continue
    waiting.set(key, value)
    byCard.set(key, { ...value, row: current?.row })
  }
  if (waiting.size !== saved.size) setSaved(waiting)
  const { fresh, due, next } = queue(cards, byCard, now)
  const card = due[0] ?? fresh[0]
  const blocked = invalid || full
  const previous = useRef(card?.key)
  useEffect(() => {
    if (
      previous.current &&
      previous.current !== card?.key &&
      document.activeElement === document.body
    )
      nextCard.current?.querySelector<HTMLButtonElement>(".primary")?.focus({ preventScroll: true })
    previous.current = card?.key
  }, [card?.key])
  return (
    <>
      <Header title="Word Recall" icon={Layers}>
        <div className="counts" aria-live="polite">
          <span>{due.length} due</span>
          <span>{fresh.length} new</span>
        </div>
      </Header>
      {blocked && (
        <Limit>
          {full
            ? "Schedule exceeds 999 rows."
            : "Check Word Reviews for incomplete or duplicate cards."}{" "}
          Grading paused to protect existing reviews.
        </Limit>
      )}
      <div ref={nextCard}>
        {card ? (
          <Exercise
            key={card.key}
            card={card}
            review={byCard.get(card.key)}
            blocked={blocked || waiting.has(card.key)}
            record={(r) => setSaved((prev) => new Map(prev).set(r.card, r))}
          />
        ) : cards.length ? (
          <Notice>
            <Check size={22} />
            All caught up. Next review{" "}
            {new Date(next).toLocaleString(undefined, {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
            .
          </Notice>
        ) : (
          <Notice>Add a word and a definition to start practicing.</Notice>
        )}
      </div>
    </>
  )
}

function App() {
  const w = useRows(words),
    r = useRows(reviews)
  return (
    pending(w, r) ?? (
      <>
        <Mappings states={[w, r]} />
        <Deck wordRows={w.items} reviewRows={r.items} full={r.hasMore} />
        {w.hasMore && <Limit>Practicing a subset of 999 words.</Limit>}
      </>
    )
  )
}
mount(<App />)
