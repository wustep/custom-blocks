import { useState } from "react"
import { Database, LockKeyhole, FileText, History, ChevronRight } from "lucide-react"
import { connect, id, label, useRows, type Row } from "../../shared/notion"
import { Header, SourceView, mount, Notice, Peek, Limit } from "../../shared/ui"
import { localDay, shortDate } from "../../shared/date"
import { audit } from "./audit"
import "./index.css"

const memories = connect("memories"),
  log = connect("log")

function Folder({ empty }: { empty: boolean }) {
  return (
    <svg className="folder" viewBox="0 0 42 36" fill="currentColor" aria-hidden="true">
      <path d="M1 6q0-3 3-3h11l5 4h16q3 0 3 3v20H1Z" opacity=".78" />
      {!empty && (
        <g transform="rotate(-7 18 19)">
          <rect x="6" y="6" width="26" height="22" rx="2" fill="var(--paper)" />
          <path d="M10 10H27M10 13H22" stroke="currentColor" />
        </g>
      )}
      <path d="M2 16q0-2 3-2h34q2 0 2 3l-3 14q0 2-3 2H7q-3 0-3-2Z" />
      <rect x="9" y="19" width="11" height="3" rx=".7" fill="var(--paper)" opacity=".8" />
    </svg>
  )
}

function Audit({ rows, events, partial }: { rows: Row[]; events: Row[]; partial: boolean }) {
  const [selected, select] = useState("")
  const [only, filter] = useState(false)
  const files = rows.map((row) => ({
    row,
    agent: label(row, "agent"),
    status: label(row, "status"),
    synced: label(row, "synced"),
  }))
  const actions = events.map((row) => ({
    row,
    agent: label(row, "agent"),
    time: label(row, "time"),
  }))
  const all = audit(files, actions, partial)
  const flagged = all.filter((a) => a.review)
  const shown = only ? flagged : all
  const item = shown.find((a) => a.agent === selected) ?? shown[0]
  const unassigned = files.filter((f) => !f.agent && f.status.toLowerCase() !== "archived")
  return (
    <>
      <Header title="Memory Audit" icon={Database}>
        <div className="switch" role="group" aria-label="Memory filter">
          <button aria-pressed={!only} onClick={() => filter(false)}>
            All {all.length}
          </button>
          <button aria-pressed={only} onClick={() => filter(true)}>
            Review {flagged.length}
          </button>
        </div>
      </Header>
      {!item ? (
        <Notice>
          {only ? "No files flagged for review." : "Add an agent to a memory file or log entry."}
        </Notice>
      ) : (
        <div className="cabinet">
          <div className="scroll-list" role="group" aria-label="Agent files">
            {shown.map((a) => (
              <button
                className={a.review ? "attention" : ""}
                key={a.agent}
                aria-pressed={item === a}
                onClick={() => select(a.agent)}
              >
                <Folder empty={!a.files.length || a.flag === "Empty"} />
                <span>
                  <b className="cut">{a.name}</b>
                  <small>{a.flag}</small>
                </span>
                {a.flag === "Protected" ? <LockKeyhole size={14} /> : <ChevronRight size={14} />}
              </button>
            ))}
          </div>
          <section className="file" aria-live="polite">
            <div className="tab">
              {item.files.length === 1 ? label(item.files[0].row, "vendor") || "Memory" : "Agent"}
            </div>
            <div className="sheet">
              <div className="spread">
                <h2>{item.name}</h2>
                <span className={"tag " + (item.review ? "attention" : "")}>{item.flag}</span>
              </div>
              {item.files.length === 0 && (
                <p className="muted">
                  {partial ? "File list is incomplete." : "No memory file matches this agent."}
                </p>
              )}
              {item.files.map(({ row, synced, status }) => (
                <div key={id(row)} className="file-details">
                  {label(row, "role") && <p>{label(row, "role")}</p>}
                  <Peek name={label(row, "name") || "memory"} row={row}>
                    <FileText size={14} />
                    {label(row, "name") || "Memory file"}
                  </Peek>
                  <small>
                    {status || "No status"} ·{" "}
                    {localDay(synced)
                      ? "Synced " + shortDate(localDay(synced))
                      : "No sync recorded"}
                  </small>
                </div>
              ))}
              <div className="latest">
                <h3>
                  <History size={14} />
                  Latest logged action
                </h3>
                {item.latest ? (
                  <>
                    <Peek row={item.latest.row} name={"latest action by " + item.name}>
                      {label(item.latest.row, "action") || "Untitled action"}
                    </Peek>
                    <small>
                      {shortDate(localDay(item.latest.time))}
                      {item.newer > 0 && " · " + item.newer + " since sync"}
                    </small>
                  </>
                ) : (
                  <small>No activity in loaded log</small>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
      {unassigned.length > 0 && (
        <Limit>{unassigned.length} memory files without an Agent were left out.</Limit>
      )}
    </>
  )
}
function App() {
  const files = useRows(memories)
  const events = useRows(log, ({ time }) => ({
    sorts: [{ ...(time ? { propertyId: time.id } : { key: "time" }), direction: "descending" }],
  }))
  return (
    <SourceView states={[files, events]}>
      <Audit rows={files.items} events={events.items} partial={files.hasMore} />
    </SourceView>
  )
}
mount(<App />)
