import { useState, type PointerEvent } from "react"
import { Bookmark, ChartSpline, Heart, MessageCircle, Quote, Repeat2 } from "lucide-react"
import { useQuerySubscription } from "@notionhq/custom-blocks/react"
import type { Columns } from "../../shared/bindings"
import { connect, id, label, numeric, relations, useRows, type Row } from "../../shared/notion"
import { Choice, Header, Limit, mount, Mappings, Notice, Peek, pending } from "../../shared/ui"
import { curve, niceStep } from "./curve"
import "./index.css"

const posts = connect("posts"),
  tracking = connect("tracking")
const fmt = (n: number) => Math.round(n).toLocaleString("en-US")
const short = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })

function Arc({ data }: { data: ReturnType<typeof curve> }) {
  const [hourly, setHourly] = useState(false)
  const [cursor, setCursor] = useState<number>()
  const { points, dayThree, fromFirst } = data
  if (points.length < 2)
    return (
      <Notice>
        {points.length
          ? "Waiting for a second observation."
          : "No linked view counts yet. Check the X Post relation or choose another post."}
      </Notice>
    )
  const last = points[points.length - 1]
  const values = points.map((p) => (hourly ? (p.rate ?? 0) : p.views))
  const step = niceStep((Math.max(...values) - Math.min(0, ...values)) / 4)
  const floor = Math.floor(Math.min(0, ...values) / step) * step
  const top = Math.max(step, Math.ceil(Math.max(...values) / step) * step)
  const span = Math.max(96, Math.ceil(last.hour / 24) * 24)
  const x = (hour: number) => (100 * hour) / span
  const y = (v: number) => (100 * (top - v)) / (top - floor)
  const line = points.map((p, i) => x(p.hour) + "," + y(values[i])).join(" ")
  const percentage =
    !fromFirst && dayThree && last.views > 0
      ? Math.round((100 * dayThree.views) / last.views)
      : null
  const active = Math.min(points.length - 1, Math.max(hourly ? 1 : 0, cursor ?? points.length - 1))
  const picked = points[active]
  const ticks = Array.from(
    { length: Math.round((top - floor) / step) + 1 },
    (_, i) => floor + step * i,
  )
  const position = hourly ? (picked.hour + points[active - 1].hour) / 2 : picked.hour
  const stride = Math.ceil(span / 24 / 6)
  function scrub(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const target = ((e.clientX - rect.left) * span) / rect.width
    const end = points.findIndex((p) => p.hour >= target)
    setCursor(
      hourly
        ? end < 0
          ? points.length - 1
          : end
        : points.reduce(
            (best, p, i) =>
              Math.abs(p.hour - target) < Math.abs(points[best].hour - target) ? i : best,
            0,
          ),
    )
  }
  return (
    <>
      <div className="reading">
        <div className="inline">
          <strong>{fmt(values[active])}</strong>
          <span>
            {hourly ? "views/hr" : "views"}
            <small>at {+picked.hour.toFixed(1)}h</small>
          </span>
        </div>
        <div className="switch" role="group" aria-label="Measurement">
          {["Cumulative", "Per hour"].map((t, i) => (
            <button key={t} aria-pressed={hourly === !!i} onClick={() => setHourly(!!i)}>
              {t}
            </button>
          ))}
        </div>
      </div>
      <figure aria-label="Post views over time">
        <div
          className="plot"
          role="slider"
          tabIndex={0}
          aria-label="Observation"
          aria-valuemin={hourly ? 1 : 0}
          aria-valuemax={points.length - 1}
          aria-valuenow={active}
          aria-valuetext={
            fmt(values[active]) +
            (hourly ? " views per hour" : " views") +
            " at " +
            picked.hour.toFixed(1) +
            " hours"
          }
          onPointerDown={scrub}
          onPointerMove={scrub}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setCursor(undefined)
          }}
          onBlur={() => setCursor(undefined)}
          onKeyDown={(e) => {
            const next: Record<string, number> = {
              ArrowLeft: active - 1,
              ArrowDown: active - 1,
              ArrowRight: active + 1,
              ArrowUp: active + 1,
              Home: 0,
              End: points.length - 1,
            }
            if (e.key in next) {
              e.preventDefault()
              setCursor(next[e.key])
            }
          }}
        >
          {ticks.map((t) => (
            <div key={t} className="gridline" style={{ top: y(t) + "%" }}>
              <span>{short.format(t)}</span>
            </div>
          ))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="fill" x2="0" y2="1">
                <stop stopColor="currentColor" stopOpacity=".22" />
                <stop offset="1" stopColor="currentColor" stopOpacity=".015" />
              </linearGradient>
            </defs>
            {hourly ? (
              points
                .slice(1)
                .map((p, i) => (
                  <rect
                    key={p.hour}
                    x={x(points[i].hour)}
                    y={Math.min(y(p.rate!), y(0))}
                    width={x(p.hour - points[i].hour) * 0.86}
                    height={Math.abs(y(p.rate!) - y(0))}
                    fill="currentColor"
                  />
                ))
            ) : (
              <>
                <polygon
                  points={x(points[0].hour) + ",100 " + line + " " + x(last.hour) + ",100"}
                  fill="url(#fill)"
                />
                <polyline
                  points={line}
                  fill="none"
                  stroke="currentColor"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                  vectorEffect="non-scaling-stroke"
                />
              </>
            )}
          </svg>
          <div className="marker" style={{ left: x(72) + "%" }}>
            <span>
              Day 3
              {percentage !== null && !hourly && dayThree && dayThree.hour >= 70
                ? " · " + percentage + "%"
                : ""}
            </span>
          </div>
          {cursor !== undefined && <div className="hair" style={{ left: x(position) + "%" }} />}
          <span
            className="point"
            style={{ top: y(values[active]) + "%", left: x(position) + "%" }}
          />
          {Array.from({ length: Math.floor(span / 24 / stride) + 1 }, (_, i) => (
            <small className="tick" key={i} style={{ left: x(i * 24 * stride) + "%" }}>
              {i ? i * stride + "d" : "0"}
            </small>
          ))}
        </div>
      </figure>
      {fromFirst && <small>Time since the first observation. Publication time unavailable.</small>}
    </>
  )
}

// Keep a focused query for long histories that exceed the overview limit.
function History({ row, columns }: { row: Row; columns: Columns }) {
  const result = useQuerySubscription(
    tracking.source.createQuery({
      filter: { propertyId: columns.post.id, relation: { contains: row.page } },
      sorts: [{ propertyId: columns.time.id, direction: "ascending" }],
    }),
    { limit: 999 },
  )
  if (result.status === "error")
    return <Notice error>Check the X Post relation in X View Tracking [tracking].</Notice>
  if (result.status === "loading") return <Notice>Loading view history…</Notice>
  return (
    <>
      <Chart row={row} items={result.items.map((item) => ({ ...item, columns }))} />
      {result.hasMore && <Limit>Chart limited to the first 999 observations.</Limit>}
    </>
  )
}
function Chart({ row, items }: { row: Row; items: Row[] }) {
  const samples = items.flatMap((item) => {
    const views = numeric(item, "views")
    return views === null
      ? []
      : [{ views, hours: numeric(item, "hours"), time: Date.parse(label(item, "time")) }]
  })
  return <Arc data={curve(samples, label(row, "postId"), label(row, "posted"))} />
}
function Engagement({ row }: { row: Row }) {
  return (
    <dl className="engagement">
      {(
        [
          ["impressions", "Impressions", ChartSpline],
          ["likes", "Likes", Heart],
          ["reposts", "Reposts", Repeat2],
          ["replies", "Replies", MessageCircle],
          ["quotes", "Quotes", Quote],
          ["bookmarks", "Bookmarks", Bookmark],
        ] as const
      ).map(([key, text, Icon]) => {
        const n = numeric(row, key)
        return (
          <div key={key}>
            <dt>
              <Icon size={14} />
              {text}
            </dt>
            <dd>{n === null ? "—" : fmt(n)}</dd>
          </div>
        )
      })}
    </dl>
  )
}
function App() {
  const result = useRows(posts)
  const [selected, select] = useState("")
  const history = useRows(tracking, ({ time }) => ({
    sorts: [{ propertyId: time.id, direction: "descending" }],
  }))
  const linked = new Map<string, Row[]>()
  for (const item of history.items) {
    for (const key of relations(item, "post")) {
      const group = linked.get(key) ?? []
      group.push(item)
      linked.set(key, group)
    }
  }
  // Open a plottable post first, even if the latest post has no samples yet.
  const row =
    result.items.find((item) => id(item) === selected) ??
    result.items.find((item) => (linked.get(id(item))?.length ?? 0) > 1) ??
    result.items.find((item) => linked.has(id(item))) ??
    result.items[0]
  return (
    <>
      <Header title="Post Arc" icon={ChartSpline}>
        {row && (
          <div className="inline post-choice">
            <Choice label="Post" value={id(row)} change={select}>
              {result.items.map((item) => (
                <option key={id(item)} value={id(item)}>
                  {label(item, "name") || "Untitled"}
                  {!history.hasMore && !linked.has(id(item)) ? " · No data" : ""}
                </option>
              ))}
            </Choice>
            <Peek row={row} name="post" />
          </div>
        )}
      </Header>
      <Mappings states={[result, history]} />
      {pending(result, history) ??
        (row ? (
          <>
            {history.hasMore ? (
              <History key={id(row)} row={row} columns={history.columns} />
            ) : (
              <Chart key={id(row)} row={row} items={linked.get(id(row)) ?? []} />
            )}
            <Engagement row={row} />
          </>
        ) : (
          <Notice>Add a post to X Posts to see its view history.</Notice>
        ))}
      {result.hasMore && <Limit>Showing 999 posts.</Limit>}
    </>
  )
}
mount(<App />)
