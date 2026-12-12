import { useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  Film,
  Plus,
  RefreshCw,
  TriangleAlert,
  Minus,
  CircleHelp,
} from "lucide-react"
import { connect, id, label, numeric, useRows, type Row } from "../../shared/notion"
import { Header, SourceView, mount, Notice, Peek, Limit } from "../../shared/ui"
import { localDay, shortDate } from "../../shared/date"
import { reel } from "./reel"
import "./index.css"

const runs = connect("runs")
const filters = [
  ["all", "Runs"],
  ["changes", "Changes"],
  ["failures", "Errors"],
] as const
type Filter = (typeof filters)[number][0]

function Frame({ state }: { state: string }) {
  const Icon =
    state === "Error"
      ? TriangleAlert
      : state === "Added"
        ? Plus
        : state === "Updated"
          ? RefreshCw
          : state === "Incomplete"
            ? CircleHelp
            : Minus
  return (
    <span className="exposure" aria-hidden="true">
      <svg viewBox="0 0 116 70" preserveAspectRatio="xMidYMid slice">
        <path d="M0 35H116M58 0V70" stroke="currentColor" opacity=".46" />
        <path d="M0 0H58L103 70H0Z" opacity=".08" fill="currentColor" />
        <g stroke="currentColor" fill="none">
          <circle cx="58" cy="35" r="29" opacity=".45" />
          <circle cx="58" cy="35" r="25" strokeDasharray="1 3" opacity=".65" />
          <path d="M7 13V7H13M103 7H109V13M7 57V63H13M103 63H109V57" />
        </g>
        <circle cx="58" cy="35" r="20" fill="var(--cell)" stroke="currentColor" />
      </svg>
      <Icon size={23} strokeWidth={2.25} />
    </span>
  )
}

function Player({ rows }: { rows: Row[] }) {
  const [mode, setMode] = useState<Filter>("all")
  const [selected, select] = useState("")
  const strip = useRef<HTMLDivElement>(null)
  const data = reel(
    rows.map((row) => {
      const started = label(row, "started")
      return {
        row,
        key: id(row),
        started,
        time: Date.parse(started.length === 10 ? started + "T00:00:00" : started),
        added: numeric(row, "added"),
        updated: numeric(row, "updated"),
        errors: numeric(row, "errors"),
      }
    }),
  )
  const list = data[mode]
  const frame = list.find((f) => f.run.key === selected) ?? list.at(-1)
  const index = frame ? list.indexOf(frame) : -1
  const key = frame?.run.key
  function move(i: number, keyboard = false) {
    if (!list[i]) return
    select(list[i].run.key)
    if (keyboard) strip.current?.querySelectorAll("button")[i]?.focus({ preventScroll: true })
  }
  useEffect(() => {
    const el = strip.current
    if (!el) return
    function center() {
      const target = el?.querySelector("button[aria-pressed=true]") as HTMLButtonElement | null
      if (el && target)
        el.scrollLeft = target.offsetLeft + (target.clientWidth - el.clientWidth) / 2
    }
    center()
    const observer = new ResizeObserver(center)
    observer.observe(el)
    return () => observer.disconnect()
  }, [key, index, mode])
  return (
    <>
      <Header title="Sync Reel" icon={Film}>
        <div className="switch" role="group" aria-label="Run filter">
          {filters.map(([k, title]) => (
            <button
              key={k}
              aria-pressed={mode === k}
              onClick={() => {
                setMode(k)
                select("")
              }}
            >
              {title} {data[k].length}
            </button>
          ))}
        </div>
      </Header>
      {!frame ? (
        <Notice>
          {mode === "all"
            ? "Add a sync run with a start date."
            : mode === "failures"
              ? "No reported errors."
              : "No additions or updates."}
        </Notice>
      ) : (
        <>
          <div className="filmstrip">
            <div
              className="track"
              ref={strip}
              role="group"
              aria-label="Sync runs, oldest to newest"
              onKeyDown={(e) => {
                const next: Record<string, number> = {
                  ArrowLeft: index - 1,
                  ArrowRight: index + 1,
                  Home: 0,
                  End: list.length - 1,
                }
                if (e.key in next) {
                  e.preventDefault()
                  move(next[e.key], true)
                }
              }}
            >
              {list.map((f, i) => (
                <button
                  key={f.run.key}
                  data-kind={f.state}
                  aria-pressed={i === index}
                  onClick={() => move(i)}
                  tabIndex={i === index ? 0 : -1}
                  aria-label={f.state + " · " + label(f.run.row, "run") + " · " + f.run.started}
                >
                  <Frame state={f.state} />
                  <span>{shortDate(localDay(f.run.started))}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="transport">
            <button
              className="outline"
              aria-label="Older run"
              onClick={() => move(index - 1)}
              disabled={!index}
            >
              <ArrowLeft size={16} />
            </button>
            <small>
              {index + 1} / {list.length}
            </small>
            <button
              className="outline"
              aria-label="Newer run"
              onClick={() => move(index + 1)}
              disabled={index === list.length - 1}
            >
              <ArrowRight size={16} />
            </button>
          </div>
          <section aria-live="polite">
            <div className="spread">
              <h2>
                {new Date(frame.run.time).toLocaleString("en-US", {
                  dateStyle: "medium",
                  ...(frame.run.started.length > 10 ? { timeStyle: "short" } : {}),
                })}
              </h2>
              <Peek row={frame.run.row} name={label(frame.run.row, "run") || "run"}>
                <span className="mono">{label(frame.run.row, "run") || "Open run"}</span>
              </Peek>
            </div>
            <dl>
              {(
                [
                  ["Added", frame.added],
                  ["Updated", frame.updated],
                  ["Errors", frame.errors],
                ] as const
              ).map(([title, n]) => (
                <div key={title} className={n ? title : ""}>
                  <dt>{title}</dt>
                  <dd>{n?.toLocaleString("en-US") ?? "—"}</dd>
                </div>
              ))}
            </dl>
            <p className="muted">{label(frame.run.row, "notes") || "No notes for this run."}</p>
          </section>
        </>
      )}
      {data.undated > 0 && <Limit>Excluded {data.undated} runs with no valid start date.</Limit>}
    </>
  )
}
function App() {
  const data = useRows(runs, ({ started }) => ({
    sorts: [
      { ...(started ? { propertyId: started.id } : { key: "started" }), direction: "descending" },
    ],
  }))
  return (
    <SourceView states={[data]}>
      <Player rows={data.items} />
    </SourceView>
  )
}
mount(<App />)
