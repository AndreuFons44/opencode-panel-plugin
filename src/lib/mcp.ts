// Servidores MCP: estado de cada uno junto con lo que se ha usado en la sesión. Funciones puras.

import { clip, plural } from "./format.ts"
import type { McpGroup, ToolCount } from "./tools"

export type McpServerLike = {
  name: string
  title?: string
  status: { status: string; error?: string }
}

export type McpState = "connected" | "failed" | "needs_auth" | "pending" | "disabled"

export type McpRow = {
  name: string
  state: McpState
  error?: string
  /** Llamadas en esta sesión */
  count: number
  errors: number
  tools: ToolCount[]
}

const ORDER: Record<McpState, number> = { connected: 0, failed: 1, needs_auth: 2, pending: 3, disabled: 4 }

const stateOf = (s: string): McpState =>
  s === "connected" || s === "failed" || s === "needs_auth" || s === "pending" || s === "disabled" ? s : "pending"

export function mcpRows(servers: readonly McpServerLike[], usage: readonly McpGroup[]): McpRow[] {
  const used = new Map(usage.map((g) => [g.name, g]))
  return servers
    .map((s) => {
      const u = used.get(s.name)
      return {
        name: s.title || s.name,
        state: stateOf(s.status.status),
        error: s.status.error?.split("\n")[0],
        count: u?.count ?? 0,
        errors: u?.errors ?? 0,
        tools: u?.tools ?? [],
      }
    })
    .sort((a, b) => ORDER[a.state] - ORDER[b.state] || b.count - a.count || a.name.localeCompare(b.name))
}

/** "×2 usos", "×1 uso" o "sin usar" */
export const usageText = (row: McpRow) => (row.count ? `×${plural(row.count, "uso", "usos")}` : "sin usar")

/** "memory_search ×2, save ×1" cortado al ancho */
export const toolsLine = (row: McpRow, max: number) => clip(toolsText(row), max)

/** Todas las funciones usadas en una línea, sin recortar */
const toolsText = (row: McpRow) => row.tools.map((t) => `${t.name} ×${t.count}`).join(", ")

/** Si la línea de funciones no cabe en `max` columnas (entonces se puede desplegar, una por línea) */
export const toolsLineCut = (row: McpRow, max: number) => toolsText(row).length > max

/** "1 de 2 conectados" */
export const connectedText = (rows: readonly McpRow[]) =>
  `${rows.filter((r) => r.state === "connected").length} de ${rows.length} ${rows.length === 1 ? "conectado" : "conectados"}`
