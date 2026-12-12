import { useState } from "react"
import { Mountain, ChevronRight, Flag } from "lucide-react"
import { connect, distinct, id, label, numeric, useRows, type Row } from "../../shared/notion"
import { Header, Options, SourceView, mount, Notice, Peek } from "../../shared/ui"
import { localDay, shortDate } from "../../shared/date"
import { ladder } from "./records"
import { Summit } from "./Summit"
import "./index.css"

const experiments = connect("experiments")
const fmt = (x: number) => x.toLocaleString("en-US")

function Log({ rows }: { rows: Row[] }) {
  const [chosen, choose] = useState("")
  const [all, showAll] = useState(false)
  const [open, expand] = useState("")
  const runs = rows.map((row) => ({
    row,
    dataset: label(row, "dataset"),
    status: label(row, "status"),
    time: Date.parse(label(row, "created")),
    bytes: numeric(row, "bytes"),
  }))
  const datasets = distinct(runs.map((r) => r.dataset))
  const dataset = datasets.includes(chosen) ? chosen : (datasets[0] ?? "")
  const { records, steps } = ladder(runs, dataset)
  const best = records[0]?.run.bytes
  const saved = (records.at(-1)?.run.bytes ?? best) - best
  return (
    <>
      <Header title="Byte Ladder" icon={Mountain}>
        {dataset && (
          <Options
            label="Dataset"
            value={dataset}
            change={(v) => {
              choose(v)
              expand("")
            }}
            values={datasets}
          />
        )}
      </Header>
      {!best ? (
        <Notice>Add a completed experiment with a dataset, date and positive byte count.</Notice>
      ) : (
        <>
          <section className="ridge" aria-live="polite">
            <Summit />
            <div>
              <small>Best result</small>
              <p>
                <b>{fmt(best)}</b> bytes
              </p>
              <span>{saved ? fmt(saved) + " saved since baseline" : "First measured result"}</span>
            </div>
          </section>
          <div className="spread view">
            <div className="switch" role="group" aria-label="Results">
              <button aria-pressed={!all} onClick={() => showAll(false)}>
                Records {records.length}
              </button>
              <button aria-pressed={all} onClick={() => showAll(true)}>
                All runs {steps.length}
              </button>
            </div>
            <small>Δ vs previous best</small>
          </div>
          <div className="scroll-list">
            {(all ? steps : records).map(({ run: { row, bytes }, delta }) => {
              const title = label(row, "idea") || "Untitled experiment"
              const key = id(row)
              return (
                <div key={key} className="run">
                  <button
                    aria-expanded={open === key}
                    onClick={() => expand(open === key ? "" : key)}
                  >
                    <ChevronRight size={14} />
                    <span className="experiment">
                      <b>{title}</b>
                      <small>
                        {[shortDate(localDay(label(row, "created"))), label(row, "family")]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </span>
                    <span className="size">{fmt(bytes)}</span>
                    {delta === null ? (
                      <small className="baseline">
                        <Flag size={12} />
                        Baseline
                      </small>
                    ) : (
                      <span className={delta < 0 ? "gain" : "muted"}>
                        {delta < 0 ? "−" : delta > 0 ? "+" : ""}
                        {fmt(Math.abs(delta))}
                      </span>
                    )}
                  </button>
                  {open === key && (
                    <div className="notes">
                      <p>{label(row, "notes") || "No experiment notes."}</p>
                      <div className="spread">
                        <span className="mono">{label(row, "commit")}</span>
                        <Peek row={row} name={title}>
                          Open experiment
                        </Peek>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}
    </>
  )
}
function App() {
  const data = useRows(experiments)
  return (
    <SourceView states={[data]}>
      <Log rows={data.items} />
    </SourceView>
  )
}
mount(<App />)
