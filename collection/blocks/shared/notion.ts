import { useEffect, useState } from "react"
import {
  NotionDataSource,
  type DataSourceState,
  type DataSourceQueryOptions,
  type DataSourceQueryItem,
} from "@notionhq/custom-blocks/data-sources"
import { useQuerySubscription } from "@notionhq/custom-blocks/react"
import { sources } from "../../src/sources"
import type { NotionRichTextItem } from "@notionhq/custom-blocks"

export type Row = DataSourceQueryItem
type Source = keyof typeof sources
export function connect(key: Source) {
  return { key, source: NotionDataSource.fromKey(key) }
}

export function useRows(
  { key, source }: ReturnType<typeof connect>,
  options?: DataSourceQueryOptions,
) {
  const result = useQuerySubscription(source.createQuery(options), { limit: 999 })
  const [meta, setMeta] = useState<DataSourceState>({ status: "success", type: "loading" })
  useEffect(() => source.subscribe(setMeta), [source])
  const schema = sources[key]
  let problem: string | undefined
  if (meta.status === "error" || result.status === "error") {
    problem =
      "Check access to " +
      schema.name +
      " and its property mappings in Data access. " +
      (result.error?.message ?? "")
  } else if (meta.type === "available") {
    const missing = Object.entries(schema.properties).filter(
      ([key, prop]) => meta.getPropertyByKey(key)?.type !== prop.type,
    )
    if (missing.length)
      problem =
        "Map " +
        missing.map(([, prop]) => prop.name).join(", ") +
        " in Data access for " +
        schema.name +
        "."
  } else if (meta.type !== "loading") {
    problem = "Connect " + schema.name + " in Data access, then check sharing permissions."
  }
  return {
    items: result.items,
    hasMore: result.hasMore,
    problem,
    loading: result.status === "loading" || (meta.status === "success" && meta.type === "loading"),
  }
}

export function id(row: Row) {
  return row.page.target.pageId
}
function plainText(items: NotionRichTextItem[]) {
  return items
    .map(
      ({ plainText, text }) =>
        plainText ??
        (text && typeof text === "object" && "content" in text && typeof text.content === "string"
          ? text.content
          : ""),
    )
    .join("")
    .trim()
}
export function label(row: Row, key: string) {
  const p = row.data.getPropertyByKey(key)
  if (!p || p.restricted) return ""
  switch (p.type) {
    case "title":
      return plainText(p.title)
    case "rich_text":
      return plainText(p.richText)
    case "select":
      return p.select?.name?.trim() ?? ""
    case "status":
      return p.status?.name?.trim() ?? ""
    case "date":
      return p.date?.start ?? ""
    case "created_time":
      return p.createdTime ?? ""
    default:
      return ""
  }
}
export function numeric(row: Row, key: string) {
  const p = row.data.getPropertyByKey(key)
  return p?.type === "number" && !p.restricted && p.number !== null && Number.isFinite(p.number)
    ? p.number
    : null
}
