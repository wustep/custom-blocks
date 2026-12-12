import "@notionhq/custom-blocks/nds.css"
import "@notionhq/custom-blocks/scrollbars.css"
import { NotionCustomBlock } from "@notionhq/custom-blocks/react"
import { openPage } from "@notionhq/custom-blocks/navigation"
import { ArrowUpRight, ChevronDown, CircleAlert, LoaderCircle, type LucideIcon } from "lucide-react"
import { createRoot } from "react-dom/client"
import { useState, useEffect, type ReactNode } from "react"
import type { Row, useRows } from "./notion"
import { dayKey } from "./date"
import "./style.css"

export function mount(app: ReactNode) {
  createRoot(document.getElementById("root")!).render(
    <NotionCustomBlock fallback={<Loading />}>
      <main>{app}</main>
    </NotionCustomBlock>,
  )
}
export function useToday() {
  const [today, setToday] = useState(() => dayKey(new Date()))
  useEffect(() => {
    const update = () => setToday(dayKey(new Date()))
    const timer = setInterval(update, 60000)
    window.addEventListener("focus", update)
    return () => {
      clearInterval(timer)
      window.removeEventListener("focus", update)
    }
  }, [])
  return today
}

export function Header({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon
  title: string
  children?: ReactNode
}) {
  return (
    <header>
      <h1>
        <Icon size={19} />
        {title}
      </h1>
      {children}
    </header>
  )
}
function Loading() {
  return (
    <Notice>
      <LoaderCircle className="loading" size={20} />
      Loading…
    </Notice>
  )
}
export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return (
    <div className="notice" role={error ? "alert" : "status"}>
      {error && <CircleAlert size={20} />}
      {children}
    </div>
  )
}

type State = ReturnType<typeof useRows>
function Repair({ state: { repairs, repair, reset } }: { state: State }) {
  if (!repairs?.length) return null
  return (
    <div className="repair">
      {repairs.some((r) => r.options.length > 0) && <small>Choose a column for this view.</small>}
      {repairs.map(({ key, name, options }) =>
        options.length ? (
          <label key={key}>
            {name}
            <Choice label={"Map " + name} value="" change={(value) => repair(key, value)}>
              <option value="" disabled>
                Choose column
              </option>
              {options.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Choice>
          </label>
        ) : (
          <small key={key}>Check the source and access to {name}.</small>
        ),
      )}
      {reset && (
        <button className="outline" onClick={reset}>
          Reset choices
        </button>
      )}
    </div>
  )
}
export function pending(...states: State[]) {
  const problem = states
    .map((s) => s.problem)
    .filter(Boolean)
    .join(" ")
  if (problem)
    return (
      <Notice error>
        {problem}
        {states.map((state, i) => (
          <Repair key={i} state={state} />
        ))}
      </Notice>
    )
  if (states.some((s) => s.loading)) return <Loading />
  return null
}
export function Limit({ children }: { children: ReactNode }) {
  return (
    <p className="limit" role="status">
      {children}
    </p>
  )
}

export function Peek({ row, children, name }: { row: Row; children?: ReactNode; name: string }) {
  const [failed, setFailed] = useState("")
  return (
    <button
      type="button"
      title={"Open " + name + " in Notion"}
      aria-label={"Open " + name + " in Notion"}
      className="peek"
      onClick={async () => {
        const result = await openPage(row.page, { mode: "side_peek" })
        setFailed(result.status === "error" ? row.page.target.pageId : "")
      }}
    >
      {children}
      <ArrowUpRight size={15} />
      {failed === row.page.target.pageId && <small role="alert">Can't open page</small>}
    </button>
  )
}
export function Choice({
  label,
  value,
  change,
  children,
}: {
  label: string
  value: string
  change: (v: string) => void
  children: ReactNode
}) {
  return (
    <div className="choice">
      <select aria-label={label} value={value} onChange={(e) => change(e.target.value)}>
        {children}
      </select>
      <ChevronDown size={14} aria-hidden />
    </div>
  )
}

export function Mappings({ states }: { states: State[] }) {
  const notes = states.filter((s) => s.note && !s.problem)
  if (!notes.length) return null
  return (
    <div className="mappings" role="status">
      Property mappings
      {notes.map((state) => (
        <div key={state.note}>
          {state.note}
          {state.repairs?.length ? (
            <Repair state={state} />
          ) : (
            state.reset && <button onClick={state.reset}>Reset choices</button>
          )}
        </div>
      ))}
    </div>
  )
}

export function SourceView({ states, children }: { states: State[]; children: ReactNode }) {
  return (
    pending(...states) ?? (
      <>
        <Mappings states={states} />
        {states.some((s) => s.hasMore) && (
          <Limit>Partial results. A source exceeds the 999-row limit.</Limit>
        )}
        {children}
      </>
    )
  )
}

export function Options({
  label,
  values,
  value,
  change,
  all,
}: {
  label: string
  values: string[]
  value: string
  change: (v: string) => void
  all?: string
}) {
  return (
    <Choice label={label} value={value} change={change}>
      {all && <option value="">{all}</option>}
      {values.map((v) => (
        <option key={v}>{v}</option>
      ))}
    </Choice>
  )
}
