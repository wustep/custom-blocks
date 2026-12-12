import { useState } from "react"
import { ArrowLeft, ArrowRight, Inbox, Clock3, AlertCircle, Archive } from "lucide-react"
import { connect, distinct, id, label, tags, useRows, type Row } from "../../shared/notion"
import { Options, Header, SourceView, mount, Notice, Peek } from "../../shared/ui"
import { inbox, current } from "./queue"
import "./index.css"

const source = connect("actions")
const views = [
  ["pending", "Pending", Clock3],
  ["errors", "Errors", AlertCircle],
  ["history", "Other", Archive],
] as const
type View = (typeof views)[number][0]

function Stamp({ view }: { view: View }) {
  const Icon = views.find(([key]) => key === view)![2]
  return (
    <div className="stamp" aria-hidden="true">
      <svg viewBox="0 0 94 78" fill="none" stroke="currentColor">
        {[0, 1, 2, 3].map((y) => (
          <path key={y} d={"M2 " + (28 + y * 7) + "q14-7 26 0t24 0"} strokeWidth="1.3" />
        ))}
        <circle cx="58" cy="38" r="33" strokeWidth="2.5" fill="var(--paper)" />
        <circle cx="58" cy="38" r="28" strokeDasharray="1 3" strokeWidth="3" />
        <circle cx="58" cy="38" r="23" />
      </svg>
      <Icon size={26} />
    </div>
  )
}

function Desk({ rows }: { rows: Row[] }) {
  const [tag, filter] = useState("")
  const [view, show] = useState<View>("pending")
  const [selection, select] = useState({ key: "", index: 0 })
  const entries = rows.map((row) => ({
    key: id(row),
    row,
    title: label(row, "action") || "Untitled action",
    status: label(row, "status"),
    tags: tags(row, "tags"),
  }))
  const options = distinct([...entries.flatMap((t) => t.tags), tag])
  const groups = inbox(entries, tag)
  const list = groups[view]
  const { item, index } = current(list, selection.key, selection.index)
  function move(i: number) {
    if (list[i]) select({ key: list[i].key, index: i })
  }
  function reset() {
    select({ key: "", index: 0 })
  }
  return (
    <>
      <Header title="Action Inbox" icon={Inbox}>
        {options.length > 0 && (
          <Options
            label="Action tag"
            all="All tags"
            values={options}
            value={tag}
            change={(v) => {
              filter(v)
              reset()
            }}
          />
        )}
      </Header>
      {!entries.length ? (
        <Notice>No requests in Actions yet.</Notice>
      ) : (
        <div className={"desk " + view}>
          <div className="switch" role="group" aria-label="Request status">
            {views.map(([key, title]) => (
              <button
                key={key}
                aria-pressed={view === key}
                onClick={() => {
                  show(key)
                  reset()
                }}
              >
                {title} {groups[key].length}
              </button>
            ))}
          </div>
          {item ? (
            <>
              <article className="slip" aria-live="polite">
                <Stamp view={view} />
                <div className="kicker">{item.status || "No status"}</div>
                <h2>{item.title}</h2>
                <p>{label(item.row, "description") || "No description provided."}</p>
                <div className="spread slip-foot">
                  <div className="controls">
                    {item.tags.map((t) => (
                      <button
                        className="tag"
                        key={t}
                        aria-label={"Filter by " + t}
                        aria-pressed={tag === t}
                        onClick={() => {
                          filter(tag === t ? "" : t)
                          select({ key: item.key, index: 0 })
                        }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <Peek name={item.title} row={item.row}>
                    Review in Notion
                  </Peek>
                </div>
              </article>
              <div className="spread stepper">
                <button
                  className="outline"
                  aria-label="Previous request"
                  disabled={index === 0}
                  onClick={() => move(index - 1)}
                >
                  <ArrowLeft size={16} />
                </button>
                <span className="mono" role="status">
                  {index + 1} / {list.length}
                </span>
                <button
                  className="outline"
                  aria-label="Next request"
                  disabled={index === list.length - 1}
                  onClick={() => move(index + 1)}
                >
                  <ArrowRight size={16} />
                </button>
              </div>
              {list.length > 1 && (
                <details>
                  <summary>Browse {list.length} actions</summary>
                  <div className="scroll-list">
                    {list.map((r, i) => (
                      <button key={r.key} aria-pressed={i === index} onClick={() => move(i)}>
                        <small>{i + 1}</small>
                        <span>{r.title}</span>
                      </button>
                    ))}
                  </div>
                </details>
              )}
            </>
          ) : (
            <Notice>
              {view === "errors"
                ? "No failed actions."
                : view === "pending"
                  ? "No pending requests."
                  : "No other actions."}
              {tag && (
                <button className="outline" onClick={() => filter("")}>
                  Show all tags
                </button>
              )}
            </Notice>
          )}
        </div>
      )}
    </>
  )
}
function App() {
  const data = useRows(source)
  return (
    <SourceView states={[data]}>
      <Desk rows={data.items} />
    </SourceView>
  )
}
mount(<App />)
