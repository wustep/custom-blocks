import "@notionhq/custom-blocks/nds.css"
import "@notionhq/custom-blocks/scrollbars.css"
import { NotionCustomBlock } from "@notionhq/custom-blocks/react"
import { openPage } from "@notionhq/custom-blocks/navigation"
import { ArrowUpRight, ChevronDown, type LucideIcon } from "lucide-react"
import { createRoot } from "react-dom/client"
import { useState, useEffect, type ReactNode } from "react"
import type { Row } from "./notion"
import { dayKey } from "./date"
import "./style.css"

export function mount(app: ReactNode) {
  createRoot(document.getElementById("root")!).render(
    <NotionCustomBlock fallback={<Notice>Loading…</Notice>}>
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
export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return (
    <div className="notice" role={error ? "alert" : "status"}>
      {children}
    </div>
  )
}

export function pending(...states: { loading: boolean; problem?: string }[]) {
  const problem = states.find((s) => s.problem)?.problem
  if (problem) return <Notice error>{problem}</Notice>
  if (states.some((s) => s.loading)) return <Notice>Loading…</Notice>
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
  const [failed, setFailed] = useState(false)
  return (
    <button
      type="button"
      title={"Open " + name + " in Notion"}
      aria-label={"Open " + name + " in Notion"}
      className="peek"
      onClick={async () => {
        const result = await openPage(row.page, { mode: "side_peek" })
        setFailed(result.status === "error")
      }}
    >
      {children}
      <ArrowUpRight size={15} />
      {failed && <small role="alert">Can't open page</small>}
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
