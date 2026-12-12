import { useEffect, useMemo, useState } from "react"
import {
  NotionDataSource,
  type DataSourceState,
  type DataSourceQueryOptions,
  type DataSourceQueryItem,
} from "@notionhq/custom-blocks/data-sources"
import { useQuerySubscription } from "@notionhq/custom-blocks/react"
import { sources } from "../../src/sources"
import type { NotionRichTextItem } from "@notionhq/custom-blocks"

import { resolveColumns, type Columns, type Source } from "./bindings"

export type Row = DataSourceQueryItem & { columns: Columns }
export function connect(key: Source) {
  return { key, source: NotionDataSource.fromKey(key) }
}

// Wait for column IDs before starting filters or sorts on a read-only source.
const waiting = { subscribe: () => () => {} }

export function useRows(
  { key, source }: ReturnType<typeof connect>,
  options?: (columns: Columns) => DataSourceQueryOptions,
) {
  const [meta, setMeta] = useState<DataSourceState>({ status: "success", type: "loading" })
  useEffect(() => source.subscribe(setMeta), [source])
  const [overrides, change] = useState<Record<string, string>>({})
  const slot = sources[key].name + " [" + key + "]"
  const mapping = useMemo(
    () =>
      meta.status === "success" && meta.type === "available"
        ? resolveColumns(key, meta, overrides)
        : undefined,
    [key, meta, overrides],
  )
  const columns = mapping?.columns ?? {}
  const query = mapping && !mapping.problem ? source.createQuery(options?.(columns)) : waiting
  const result = useQuerySubscription(query, { limit: 999 })
  let problem = mapping?.problem
  if (meta.status === "error") {
    problem = "Could not read " + slot + ". Check Data access and permissions."
  } else if (meta.type === "not_bound" || meta.type === "unavailable") {
    problem = "Connect " + slot + " in Data access and check sharing permissions."
  } else if (!problem && result.status === "error" && mapping) {
    problem =
      "Could not load " +
      slot +
      ". Check permissions and mappings in Data access. " +
      result.error.message
  }
  const items = useMemo(
    () => (mapping ? result.items.map((row) => ({ ...row, columns: mapping.columns })) : []),
    [result.items, mapping],
  )
  if (!problem && mapping) {
    const hidden = Object.values(columns).filter((col) =>
      items.some((row) => row.data.getPropertyById(col.id)?.restricted),
    )
    if (hidden.length)
      problem =
        "Check access to " +
        slot +
        ". Restricted properties include " +
        hidden.map((col) => col.name).join(", ") +
        "."
  }
  return {
    items,
    columns,
    note: mapping?.note,
    repairs: mapping?.repairs,
    repair: (field: string, value: string) => change((current) => ({ ...current, [field]: value })),
    reset: Object.keys(overrides).length ? () => change({}) : undefined,
    hasMore: result.hasMore,
    problem,
    loading: result.status === "loading" || (meta.status === "success" && meta.type === "loading"),
  }
}

function property(row: Row, key: string) {
  const column = row.columns[key]
  return column ? row.data.getPropertyById(column.id) : null
}

export function checked(row: Row, key: string) {
  const p = property(row, key)
  return p?.type === "checkbox" && !p.restricted && p.checkbox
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
  const p = property(row, key)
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
  const p = property(row, key)
  return p?.type === "number" && !p.restricted && p.number !== null && Number.isFinite(p.number)
    ? p.number
    : null
}

export function tags(row: Row, key: string): string[] {
  const p = property(row, key)
  if (!p || p.restricted) return []
  if (p.type === "multi_select")
    return p.multiSelect.map((o) => (o.name ?? "").trim()).filter(Boolean)
  const value = label(row, key)
  return value ? [value] : []
}

export function distinct(values: string[]) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b))
}

export function relations(row: Row, key: string) {
  const p = property(row, key)
  return p?.type === "relation" && !p.restricted ? p.relation.map((link) => link.id) : []
}
