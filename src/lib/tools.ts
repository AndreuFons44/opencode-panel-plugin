// Herramientas usadas y skills activadas en una sesión. Funciones puras.
// Las llamadas a herramientas van dentro de cada mensaje del asistente (partes de tipo "tool");
// las skills activadas son mensajes de tipo "skill".

export type ToolPart = {
  type: "tool"
  name: string
  state: { status: string; input?: Record<string, unknown> }
  time: { created: number; ran?: number; completed?: number }
}

/** Lo mínimo que se lee de un mensaje */
export type ToolMsg = {
  type: string
  name?: string
  time: { created: number }
  content?: readonly { type: string }[]
}

export type ToolCount = { name: string; count: number; errors: number }
export type McpGroup = ToolCount & { tools: ToolCount[] }

export type ToolUsage = {
  total: number
  /** Herramientas propias de opencode, de más a menos usada */
  tools: ToolCount[]
  /** Herramientas de MCP agrupadas por servidor */
  mcp: McpGroup[]
  /** La que se está ejecutando ahora, si hay alguna */
  running?: { name: string; since: number }
}

/** Herramientas propias de opencode (no se cuentan como MCP aunque su nombre lo parezca) */
const BUILTIN = new Set([
  "bash", "read", "write", "edit", "multiedit", "patch", "apply_patch", "glob", "grep", "list", "ls",
  "webfetch", "web_fetch", "websearch", "web_search", "codesearch", "todowrite", "todoread", "task",
  "skill", "execute", "lsp", "invalid", "batch", "question",
])

const isTool = (p: { type: string }): p is ToolPart => p.type === "tool"

/** Si el nombre es de una herramienta de MCP, devuelve [servidor, herramienta] */
export function mcpToolOf(name: string, servers: readonly string[]): [string, string] | undefined {
  // Una herramienta propia de opencode nunca es de MCP, aunque empiece como un servidor (web_fetch y "web")
  if (BUILTIN.has(name)) return undefined
  // El nombre más largo primero: con "mem" y "mem_store", mem_store_search es de mem_store
  for (const server of [...servers].sort((a, b) => b.length - a.length)) {
    for (const prefix of [`mcp__${server}__`, `${server}__`, `${server}_`]) {
      if (name.startsWith(prefix) && name.length > prefix.length) return [server, name.slice(prefix.length)]
    }
  }
  return undefined
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/**
 * En opencode2 las herramientas de MCP se llaman desde código (herramienta "execute", codemode):
 * `tools.memoria.search(...)` o `tools["memoria"].search(...)`. Devuelve [servidor, función] de cada uso distinto.
 */
export function mcpCallsInCode(code: string, servers: readonly string[]): [string, string][] {
  const found = new Map<string, [string, string]>()
  for (const server of servers) {
    const s = escapeRe(server)
    const re = new RegExp(`tools(?:\\.${s}|\\[["']${s}["']\\])\\.([A-Za-z_$][\\w$]*)`, "g")
    for (const m of code.matchAll(re)) found.set(`${server}.${m[1]}`, [server, m[1]])
  }
  return [...found.values()]
}

const bump = (map: Map<string, ToolCount>, name: string, error: boolean) => {
  const item = map.get(name) ?? { name, count: 0, errors: 0 }
  item.count++
  if (error) item.errors++
  map.set(name, item)
  return item
}
const sorted = <T extends ToolCount>(list: Iterable<T>) => [...list].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))

export function toolUsage(messages: readonly ToolMsg[], mcpServers: readonly string[]): ToolUsage {
  const own = new Map<string, ToolCount>()
  const groups = new Map<string, { group: ToolCount; tools: Map<string, ToolCount> }>()
  let total = 0
  let running: ToolUsage["running"]

  for (const m of messages) {
    if (m.type !== "assistant" || !m.content) continue
    for (const part of m.content) {
      if (!isTool(part)) continue
      const status = part.state.status
      if (status === "running" || status === "streaming") {
        const since = part.time.ran ?? part.time.created
        if (!running || since >= running.since) running = { name: part.name, since }
        continue
      }
      total++
      const error = status === "error"
      const code = part.state.input?.code
      const direct = mcpToolOf(part.name, mcpServers)
      const calls = direct ? [direct] : typeof code === "string" ? mcpCallsInCode(code, mcpServers) : []
      if (!calls.length) {
        bump(own, part.name, error)
        continue
      }
      for (const [server, tool] of calls) {
        const g = groups.get(server) ?? { group: { name: server, count: 0, errors: 0 }, tools: new Map() }
        g.group.count++
        if (error) g.group.errors++
        bump(g.tools, tool, error)
        groups.set(server, g)
      }
    }
  }

  return {
    total,
    tools: sorted(own.values()),
    mcp: sorted([...groups.values()].map((g) => ({ ...g.group, tools: sorted(g.tools.values()) }))),
    running,
  }
}

export type SkillUse = { name: string; at: number }

/**
 * Skills activadas en la sesión (una vez cada una, con la activación más reciente), la última primero.
 * Llegan de dos formas: el usuario la invoca (mensaje de tipo "skill") o el modelo la carga con la
 * herramienta "skill" (input.id / input.name).
 */
export function skillsUsed(messages: readonly ToolMsg[]): SkillUse[] {
  const latest = new Map<string, number>()
  for (const m of messages) {
    if (m.type === "skill" && m.name) latest.set(m.name, m.time.created)
    if (m.type !== "assistant" || !m.content) continue
    for (const part of m.content) {
      if (!isTool(part) || part.name !== "skill" || part.state.status === "error") continue
      const id = part.state.input?.id ?? part.state.input?.name
      if (typeof id === "string" && id) latest.set(id, part.time.created)
    }
  }
  return [...latest.entries()].map(([name, at]) => ({ name, at })).sort((a, b) => b.at - a.at)
}
