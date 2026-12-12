import { useEffect, useMemo, useState } from "react"
import { Activity, ChevronDown } from "lucide-react"
import type {
  DataSourceQuerySnapshot,
  NotionDataSourcePropertyFilter,
} from "@notionhq/custom-blocks/data-sources"
import { connect, label, useRows, type Row } from "../../shared/notion"
import {
  Choice,
  Header,
  Limit,
  mount,
  Mappings,
  Notice,
  Peek,
  pending,
  useToday,
} from "../../shared/ui"
import { localDay, shiftDay, shortDate } from "../../shared/date"
import type { Columns } from "../../shared/bindings"
import { historyDays, pulse } from "./pulse"
import "./index.css"

const log = connect("log")
function windowQuery(first: string, last: string, columns: Columns) {
  function boundary(day: string, op: "onOrAfter" | "before"): NotionDataSourcePropertyFilter {
    const value = new Date(day + "T00:00:00").toISOString()
    const bound = op === "before" ? { before: value } : { onOrAfter: value }
    const time = columns.time
    if (!time) return { key: "time", createdTime: bound }
    return time.type === "created_time"
      ? { propertyId: time.id, createdTime: bound }
      : { propertyId: time.id, date: bound }
  }
  return { filter: { and: [boundary(first, "onOrAfter"), boundary(shiftDay(last, 1), "before")] } }
}

function AgentRows({
  days: history,
  items,
  limited,
}: {
  days: string[]
  items: Row[]
  limited: boolean
}) {
  const days = history.slice(-14)
  const [open, expand] = useState("")
  const [onlyQuiet, filter] = useState(false)
  const [focus, inspect] = useState<number | null>(null)
  const agents = pulse(
    items.map((row) => {
      const time = label(row, "time")
      return { agent: label(row, "agent"), day: localDay(time), time: Date.parse(time), row }
    }),
    history,
  )
  const quiet = agents.filter((a) => a.quiet)
  const shown = onlyQuiet && !limited ? quiet : agents
  return (
    <>
      <Header title="Agent Pulse" icon={Activity}>
        {limited ? (
          <small>Partial activity</small>
        ) : (
          <div className="switch" role="group" aria-label="Agent filter">
            <button aria-pressed={!onlyQuiet} onClick={() => filter(false)}>
              All {agents.length}
            </button>
            <button aria-pressed={onlyQuiet} onClick={() => filter(true)}>
              Quiet {quiet.length}
            </button>
          </div>
        )}
      </Header>
      {limited && (
        <Limit>
          At least one day exceeded 999 rows. Counts are partial and quiet flags are off.
        </Limit>
      )}
      {!agents.length ? (
        <Notice>No named agents logged activity in the last 28 days.</Notice>
      ) : (
        <>
          <div className="agent-grid dates">
            <span>Agent</span>
            <Choice
              label="Activity day"
              value={focus === null ? "" : String(focus)}
              change={(v) => inspect(v === "" ? null : Number(v))}
            >
              <option value="">By day</option>
              {days.map((day, i) => (
                <option value={i} key={day}>
                  {shortDate(day)}
                </option>
              ))}
            </Choice>
            <div className="bars">
              {days.map((day, i) => (
                <button
                  key={day}
                  aria-pressed={focus === i}
                  aria-label={shortDate(day)}
                  title={shortDate(day)}
                  onClick={() => inspect(i === focus ? null : i)}
                >
                  {Number(day.slice(-2))}
                </button>
              ))}
            </div>
            <span>{focus === null ? "14 days" : shortDate(days[focus])}</span>
            <span>Last seen</span>
          </div>
          <div className="agents">
            {shown.map((agent) => {
              const { name, quiet, counts, latest, silent, total, cadence } = agent
              const max = Math.max(...counts)
              return (
                <div className={quiet && !limited ? "quiet" : ""} key={name}>
                  <button
                    className="agent-grid agent"
                    aria-label={
                      name +
                      (quiet && !limited ? ", quiet" : "") +
                      ", " +
                      (focus === null
                        ? total + " actions in 14 days"
                        : counts[focus] + " actions on " + shortDate(days[focus])) +
                      ", last seen " +
                      shortDate(latest.day)
                    }
                    aria-expanded={open === name}
                    onClick={() => expand(open === name ? "" : name)}
                  >
                    <span className="identity">
                      <span className="dot" />
                      <b className="cut">{name}</b>
                      <ChevronDown size={13} />
                    </span>
                    <span className="bars" aria-hidden="true">
                      {counts.map((n, i) => (
                        <span
                          key={i}
                          className={focus === i ? "inspected" : ""}
                          title={shortDate(days[i]) + " · " + n + " actions"}
                        >
                          <i
                            style={{ height: n ? Math.max(14, (n / max) * 100) + "%" : "2px" }}
                            data-empty={!n}
                          />
                        </span>
                      ))}
                    </span>
                    <strong>{focus === null ? total : counts[focus]}</strong>
                    <span className="seen">
                      {silent === 0 ? "Today" : silent === 1 ? "Yesterday" : silent + " days ago"}
                    </span>
                  </button>
                  {open === name && (
                    <div className="detail" role="region" aria-label={name + " activity"}>
                      <Peek row={latest.row} name={"last action by " + name}>
                        <span>{label(latest.row, "action") || "Last action"}</span>
                      </Peek>
                      <small>
                        {shortDate(latest.day)}
                        {cadence !== null
                          ? " · Typically every " + (cadence === 1 ? "day" : cadence + " days")
                          : " · Learning cadence"}
                      </small>
                    </div>
                  )}
                </div>
              )
            })}
            {!shown.length && <Notice>All agents with an established rhythm are on track.</Notice>}
          </div>
          <div className="key">
            <small>
              {shortDate(days[0])} – {shortDate(days[13])}
            </small>
            <small>
              {focus !== null ? (
                <button onClick={() => inspect(null)}>Show 14 days</button>
              ) : (
                "Bars scaled per agent"
              )}
            </small>
          </div>
          {!limited && quiet.length > 0 && (
            <p className="summary">
              <span className="dot" />
              <span>
                {quiet.length} {quiet.length === 1 ? "agent has" : "agents have"} been quiet for at
                least twice the usual gap.
              </span>
            </p>
          )}
        </>
      )}
    </>
  )
}

// For busy logs, partition by local day. Even with the window query this uses only 29 row subscriptions.
function Daily({ days, columns }: { days: string[]; columns: Columns }) {
  const [results, setResults] = useState<Record<string, DataSourceQuerySnapshot>>({})
  useEffect(() => {
    const stop = days.map((day) =>
      log.source.createQuery(windowQuery(day, day, columns)).subscribe({
        limit: 999,
        onSnapshot: (snapshot) => setResults((prev) => ({ ...prev, [day]: snapshot })),
      }),
    )
    return () => stop.forEach((fn) => fn())
  }, [days, columns])
  const data = days.map((day) => results[day])
  if (data.some((d) => d?.status === "error"))
    return <Notice error>Could not load daily logs. Check access to Agent Log.</Notice>
  if (data.some((d) => d?.status !== "success")) return <Notice>Loading daily activity…</Notice>
  return (
    <AgentRows
      days={days}
      items={data.flatMap((d) => d.items.map((row) => ({ ...row, columns })))}
      limited={data.some((d) => d.hasMore)}
    />
  )
}
function App() {
  const today = useToday()
  const days = useMemo(() => historyDays(today), [today])
  const result = useRows(log, (columns) => windowQuery(days[0], today, columns))
  return (
    pending(result) ?? (
      <>
        <Mappings states={[result]} />
        {result.hasMore ? (
          <Daily days={days} columns={result.columns} />
        ) : (
          <AgentRows days={days} items={result.items} limited={false} />
        )}
      </>
    )
  )
}
mount(<App />)
