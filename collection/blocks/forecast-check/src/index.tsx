import { useState } from "react"
import { Crosshair, CalendarDays } from "lucide-react"
import { checked, connect, id, label, numeric, useRows } from "../../shared/notion"
import {
  Header,
  Limit,
  Mappings,
  mount,
  Notice,
  Peek,
  pending,
  useToday,
  Choice,
} from "../../shared/ui"
import { localDay, shortDate } from "../../shared/date"
import { analyze, outcome, type Bucket } from "./scoring"
import "./index.css"

const predictions = connect("predictions")
const pct = (x: number) => Math.round(100 * x) + "%"
function Calibration({ buckets }: { buckets: Bucket[] }) {
  const [focus, setFocus] = useState<number>()
  const bucket =
    buckets.find((b) => b.index === focus) ?? buckets.reduce((a, b) => (b.n > a.n ? b : a))
  const gap = Math.round((bucket.actual - bucket.expected) * 100)
  return (
    <div className="calibration">
      <figure className="cal-chart">
        <figcaption>Actual frequency</figcaption>
        <div className="chart">
          {[0, 25, 50, 75, 100].map((n) => (
            <Axes n={n} key={n} />
          ))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M0 100L100 0"
              stroke="var(--muted)"
              strokeWidth="1.25"
              vectorEffect="non-scaling-stroke"
              strokeDasharray="4 4"
            />
            <polyline
              fill="none"
              stroke="var(--accent)"
              vectorEffect="non-scaling-stroke"
              strokeWidth="2"
              points={buckets.map((b) => 100 * b.expected + "," + (100 - 100 * b.actual)).join(" ")}
            />
          </svg>
          {buckets.map((b) => (
            <button
              key={b.index}
              className="node"
              aria-label={
                pct(b.expected) +
                " predicted, " +
                pct(b.actual) +
                " observed, " +
                b.n +
                " predictions"
              }
              aria-pressed={b === bucket}
              onClick={() => setFocus(b.index)}
              onKeyDown={(e) => {
                const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0
                if (!step) return
                e.preventDefault()
                const next = (buckets.indexOf(b) + step + buckets.length) % buckets.length
                setFocus(buckets[next].index)
                e.currentTarget.parentElement?.querySelectorAll("button")[next].focus()
              }}
              style={{ left: b.expected * 100 + "%", bottom: b.actual * 100 + "%" }}
            >
              <span />
            </button>
          ))}
        </div>
        <figcaption>Predicted probability</figcaption>
      </figure>
      <section className="breakdown" aria-live="polite">
        <h2>
          {bucket.index * 20}–{(bucket.index + 1) * 20}% forecasts
        </h2>
        <p>
          <b>{pct(bucket.expected)}</b> predicted
        </p>
        <p>
          <b>{pct(bucket.actual)}</b> observed
        </p>
        <div className="outcomes" aria-hidden="true">
          <i style={{ width: pct(bucket.actual) }} />
        </div>
        <div>
          {bucket.yes} of {bucket.n} happened
        </div>
        <small>
          {gap === 0
            ? "On target"
            : Math.abs(gap) +
              " percentage point" +
              (Math.abs(gap) === 1 ? "" : "s") +
              (gap > 0 ? " higher" : " lower") +
              " than forecast"}
        </small>
      </section>
    </div>
  )
}
function Axes({ n }: { n: number }) {
  return (
    <>
      <div className="horizontal" style={{ bottom: n + "%" }}>
        <span>{n}%</span>
      </div>
      <div className="vertical" style={{ left: n + "%" }}>
        <span>{n}%</span>
      </div>
    </>
  )
}

function App() {
  const today = useToday()
  const result = useRows(predictions)
  const [scale, setScale] = useState<1 | 100>()
  const [showAll, expand] = useState(false)
  const forecasts = result.items.map((row) => ({
    row,
    archived: checked(row, "archived"),
    value: numeric(row, "chance"),
    result: outcome(label(row, "outcome")),
    day: localDay(label(row, "resolve")),
  }))
  const {
    score,
    count,
    buckets,
    open,
    skipped,
    partial,
    total,
    scale: unit,
  } = analyze(forecasts, scale)
  return (
    <>
      <Header title="Forecast Check" icon={Crosshair}>
        <Choice
          label="Probability scale"
          value={scale?.toString() ?? ""}
          change={(v) => setScale(!v ? undefined : v === "1" ? 1 : 100)}
        >
          <option value="">Auto · 0–{unit}</option>
          <option value="1">Scale 0–1</option>
          <option value="100">Scale 0–100</option>
        </Choice>
      </Header>
      <Mappings states={[result]} />
      {pending(result) ??
        (!total ? (
          <Notice>No active predictions. Add a claim with a probability.</Notice>
        ) : (
          <>
            {result.hasMore && (
              <Limit>Based on 999 rows. Older results and open questions may be missing.</Limit>
            )}
            {score === null ? (
              <Notice>Mark a prediction Correct or Incorrect to start scoring.</Notice>
            ) : (
              <>
                <div className="brier">
                  <b>{score.toFixed(3)}</b>
                  <span>Brier score</span>
                  <small>0 is best</small>
                  <small>{count} resolved</small>
                </div>
                <Calibration buckets={buckets} />
              </>
            )}
            {open.length > 0 && (
              <section className="upcoming">
                <h2>
                  <CalendarDays size={16} />
                  Next to resolve
                </h2>
                <div className="questions">
                  {open.slice(0, showAll ? open.length : 3).map(({ row, value, day }) => (
                    <Peek row={row} key={id(row)} name={label(row, "question") || "prediction"}>
                      <span className="muted">{pct(value! / unit)}</span>
                      <span className="question cut">
                        {label(row, "question") || "Untitled prediction"}
                      </span>
                      <span className={day < today ? "late" : "muted"}>
                        {day === today ? "Today" : day < today ? "Overdue" : shortDate(day)}
                      </span>
                    </Peek>
                  ))}
                </div>
                {open.length > 3 && (
                  <button aria-expanded={showAll} className="more" onClick={() => expand(!showAll)}>
                    {showAll ? "Show fewer" : "Show all " + open.length}
                  </button>
                )}
              </section>
            )}
            {partial > 0 && <small>{partial} partially correct · excluded from score</small>}
            {skipped > 0 && (
              <Limit>Skipped {skipped} with invalid probabilities or unrecognized outcomes.</Limit>
            )}
          </>
        ))}
    </>
  )
}
mount(<App />)
