import { useState } from "react"
import { Check, Columns2, Plus, RotateCcw } from "lucide-react"
import { checked, connect, distinct, id, label, tags, useRows, type Row } from "../../shared/notion"
import { Choice, Header, SourceView, mount, Notice, Peek } from "../../shared/ui"
import { compare, shortlist } from "./compare"
import "./index.css"

const tools = connect("tools")
function Tile({ name }: { name: string }) {
  let seed = 17
  for (const c of name) seed = Math.imul(31, seed) + c.charCodeAt(0)
  return (
    <svg className="tile" viewBox="0 0 42 42" aria-hidden="true">
      <rect width="42" height="42" rx="10" fill="currentColor" opacity=".12" />
      {Array.from({ length: 25 }, (_, i) => {
        const x = i % 5,
          y = Math.floor(i / 5)
        const bit = y * 3 + Math.min(x, 4 - x)
        return (
          <rect
            key={i}
            x={7 + x * 5.75}
            y={7 + y * 5.75}
            width="5"
            height="5"
            rx=".9"
            opacity={(seed >>> bit) & 1 ? 1 : 0.15}
            fill="currentColor"
          />
        )
      })}
    </svg>
  )
}
const fields = [
  ["category", "Type"],
  ["location", "Runs on"],
  ["harnesses", "Harnesses"],
  ["models", "Models"],
  ["pricing", "Pricing"],
  ["open", "Open source"],
] as const
function Workbench({ rows }: { rows: Row[] }) {
  const [required, setRequired] = useState<string[]>([])
  const [untried, setUntried] = useState(false)
  const [selected, choose] = useState<string[]>([])
  const [differences, onlyDifferences] = useState(false)
  const entries = rows.map((row) => ({
    key: id(row),
    name: label(row, "name"),
    row,
    status: label(row, "status"),
    tried: checked(row, "tried"),
    harnesses: tags(row, "harnesses"),
  }))
  const active = shortlist(entries, [], false)
  const harnesses = distinct([...active.flatMap((t) => t.harnesses), ...required])
  const pool = shortlist(active, required, untried)
  const pair = compare(pool, selected)
  const specs = fields
    .map(([key, title]) => {
      const cells = pair.map((t) => tags(t.row, key).sort())
      return {
        key,
        title,
        cells,
        same: cells.length === 2 && JSON.stringify(cells[0]) === JSON.stringify(cells[1]),
      }
    })
    .filter((f) => !differences || !f.same)
  return (
    <>
      <Header title="Tool Match" icon={Columns2}>
        <button className="outline" aria-pressed={untried} onClick={() => setUntried(!untried)}>
          <span className="box">{untried && <Check size={12} />}</span>Untried only
        </button>
      </Header>
      {!active.length ? (
        <Notice>Add a named tool with Active status to start comparing.</Notice>
      ) : (
        <>
          <div className="controls harnesses" role="group" aria-label="Required harnesses">
            {harnesses.map((h) => {
              const on = required.includes(h)
              const Icon = on ? Check : Plus
              return (
                <button
                  key={h}
                  aria-pressed={on}
                  onClick={() =>
                    setRequired(on ? required.filter((v) => v !== h) : [...required, h])
                  }
                >
                  <Icon size={13} />
                  {h}
                </button>
              )
            })}
          </div>
          <div className="spread matches">
            <small role="status">
              {pool.length} of {active.length} active tools
            </small>
            {pair.length === 2 && (
              <button aria-pressed={differences} onClick={() => onlyDifferences(!differences)}>
                <span className="box">{differences && <Check size={12} />}</span>Differences only
              </button>
            )}
          </div>
          {!pool.length ? (
            <Notice>
              No active tools match every filter.
              <button
                className="outline"
                onClick={() => {
                  setRequired([])
                  setUntried(false)
                }}
              >
                <RotateCcw size={14} />
                Clear filters
              </button>
            </Notice>
          ) : (
            <div className={pair.length === 1 ? "comparison single" : "comparison"}>
              <div className="spec heads">
                {pair.map((tool, i) => (
                  <div className="tool" key={i}>
                    <Tile name={tool.name} />
                    <div className="tool-name">
                      <Choice
                        label={i ? "Right tool" : "Left tool"}
                        value={tool.key}
                        change={(key) => choose(pair.map((t, j) => (i === j ? key : t.key)))}
                      >
                        {pool
                          .filter((t) => t.key !== pair[1 - i]?.key)
                          .map((t) => (
                            <option value={t.key} key={t.key}>
                              {t.name}
                            </option>
                          ))}
                      </Choice>
                      <small>{tool.tried ? "Tried" : "Untried"}</small>
                    </div>
                    <Peek row={tool.row} name={tool.name} />
                  </div>
                ))}
              </div>
              <dl>
                {specs.map(({ title, key, cells }) => (
                  <div key={key} className="spec">
                    <dt>{title}</dt>
                    {cells.map((values, i) => (
                      <dd key={i}>
                        <span className="sr-only">{pair[i].name} </span>
                        {!values.length
                          ? "—"
                          : values.map((value) => (
                              <span
                                key={value}
                                className={
                                  key === "harnesses" || key === "models"
                                    ? "tag" +
                                      (key === "harnesses" && required.includes(value)
                                        ? " active"
                                        : "")
                                    : ""
                                }
                              >
                                {value}
                              </span>
                            ))}
                      </dd>
                    ))}
                  </div>
                ))}
              </dl>
              {!specs.length && <Notice>These tools match on all six fields.</Notice>}
            </div>
          )}
        </>
      )}
    </>
  )
}
function App() {
  const data = useRows(tools)
  return (
    <SourceView states={[data]}>
      <Workbench rows={data.items} />
    </SourceView>
  )
}
mount(<App />)
