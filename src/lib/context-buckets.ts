// Agrupa el desglose de contexto de opencode (experimental.session.contextUsage) en las categorías
// que se enseñan, al estilo /context de Claude Code, con el detalle de cada una. Funciones puras.

import { percent, plural, segments, tokens } from "./format.ts"
export type UsageItem = { label: string; tokens: number }
export type UsageBucket = { id: string; tokens: number; count: number; items: UsageItem[] }

export type ContextUsage = {
  measured: number
  limit: number
  /** Tokens a partir de los que opencode compacta sola */
  compactionTrigger?: number
  /** El desglose es una estimación, no la medida real del proveedor */
  estimated: boolean
  /** Skills que se le ofrecen al modelo en el prompt */
  skillsOffered?: number
  buckets: UsageBucket[]
}

/** Una fila de detalle. `more`: es el resumen "y N más" (lo demás está en Category.all) */
export type Detail = { label: string; tokens?: number; more?: boolean }
/** details: lo que se enseña en el panel (recortado); all: todo lo que ha mandado opencode */
export type Category = { key: string; label: string; tokens: number; count: number; details: Detail[]; all: Detail[] }

/** Categoría que se enseña → ids de opencode que la forman. El orden es el de la barra (como Claude Code). */
const CATEGORIES: { key: string; label: string; ids: string[] }[] = [
  { key: "system", label: "Prompt del sistema", ids: ["baseline"] },
  { key: "tools", label: "Herram. del sistema", ids: ["cm_catalog", "codemode"] },
  { key: "mcp", label: "Herramientas MCP", ids: ["mcp"] },
  { key: "agents", label: "Subagentes", ids: ["agents"] },
  { key: "memory", label: "Archivos de memoria", ids: ["agents_global", "agents_local"] },
  { key: "skills", label: "Skills", ids: ["skills"] },
  { key: "files", label: "Archivos", ids: ["files", "media"] },
  { key: "shell", label: "Shell", ids: ["shell"] },
  { key: "messages", label: "Mensajes", ids: ["chat", "reasoning", "notices"] },
  { key: "compaction", label: "Resumen compactado", ids: ["compaction"] },
]

/** Cuántos elementos de detalle se enseñan como mucho por categoría */
export const MAX_DETAILS = 4

const fileName = (path: string) => path.split(/[\\/]/).pop() || path

/** Las filas └ de cada categoría */
function detailsOf(
  key: string,
  items: UsageItem[],
  tokens: number,
  count: number,
  mcpServers: readonly string[],
  skillsOffered?: number,
): Detail[] {
  // Elementos con la misma etiqueta (p. ej. cada resultado de "execute") van juntos: "execute ×2"
  const merged = new Map<string, { tokens: number; n: number }>()
  for (const i of items) {
    const m = merged.get(i.label) ?? { tokens: 0, n: 0 }
    m.tokens += i.tokens
    m.n++
    merged.set(i.label, m)
  }
  const byTokens = [...merged.entries()]
    .map(([label, m]) => ({ label: m.n > 1 ? `${label} ×${m.n}` : label, tokens: m.tokens }))
    .sort((a, b) => b.tokens - a.tokens)
  let out: Detail[]
  switch (key) {
    case "tools":
      out = byTokens.map((i) => {
        const defs = /^Tool definitions \((\d+)\)$/.exec(i.label)
        return { label: defs ? plural(Number(defs[1]), "definición", "definiciones") : i.label, tokens: i.tokens }
      })
      break
    case "mcp": {
      // Resultados de llamadas MCP (sacados de codemode) + el bloque de guía de MCP
      const calls = byTokens.filter((i) => i.label !== "mcp-guidance")
      const guide = byTokens.find((i) => i.label === "mcp-guidance")
      if (!calls.length) {
        // Solo está la guía: se enseñan los servidores conectados
        out = mcpServers.length === 1 ? [{ label: mcpServers[0], tokens }] : mcpServers.map((label) => ({ label }))
        break
      }
      out = [...calls, ...(guide ? [{ label: "guía MCP", tokens: guide.tokens }] : [])]
      break
    }
    case "skills":
      // "skill-guidance" es la lista de skills disponibles; el resto, skills ya cargadas con su texto
      out = [
        ...byTokens.filter((i) => i.label !== "skill-guidance"),
        ...byTokens
          .filter((i) => i.label === "skill-guidance")
          .map((i) => ({ label: skillsOffered ? `lista (${plural(skillsOffered, "disponible", "disponibles")})` : "lista de skills", tokens: i.tokens })),
      ]
      break
    case "memory":
    case "files":
      out = byTokens.map((i) => ({ label: fileName(i.label), tokens: i.tokens }))
      break
    case "agents":
      out = byTokens.map((i) => ({ label: i.label, tokens: i.tokens }))
      break
    default:
      out = []
  }
  return out
}

/** En las de archivos, opencode manda solo los más grandes: en el panel el resto se resume en "y N más" */
function shortDetails(key: string, all: Detail[], tokens: number, count: number): Detail[] {
  if (key !== "memory" && key !== "files" && key !== "agents") return all
  const total = Math.max(count, all.length)
  if (total <= MAX_DETAILS) return all
  const shown = all.slice(0, MAX_DETAILS - 1)
  const rest = tokens - shown.reduce((s, d) => s + (d.tokens ?? 0), 0)
  return [...shown, { label: `y ${total - shown.length} más`, tokens: rest > 0 ? rest : undefined, more: true }]
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/**
 * opencode apunta el resultado de cada "execute" a codemode con la etiqueta "execute (memoria.memory_search)".
 * Si es una llamada a un servidor MCP conocido, se pasa a la categoría MCP como "memoria · memory_search".
 * titles: cómo se enseña cada servidor, si no es por su nombre.
 */
export function moveMcpResults(buckets: readonly UsageBucket[], mcpServers: readonly string[], titles: Record<string, string> = {}): UsageBucket[] {
  if (!mcpServers.length) return [...buckets]
  const re = new RegExp(`^execute \\((${mcpServers.map(escapeRe).join("|")})\\.([\\w$]+)\\)$`)
  const moved: UsageItem[] = []
  const out = buckets.map((b) => {
    if (b.id !== "codemode" && b.id !== "cm_catalog") return b
    const keep: UsageItem[] = []
    for (const i of b.items) {
      const m = re.exec(i.label)
      if (m) moved.push({ label: `${titles[m[1]!] ?? m[1]} · ${m[2]}`, tokens: i.tokens })
      else keep.push(i)
    }
    const out = b.items.length - keep.length
    if (!out) return b
    const outTokens = b.items.filter((i) => !keep.includes(i)).reduce((s, i) => s + i.tokens, 0)
    return { ...b, items: keep, tokens: b.tokens - outTokens, count: b.count - out }
  })
  if (!moved.length) return out
  const movedTokens = moved.reduce((s, i) => s + i.tokens, 0)
  const mcp = out.find((b) => b.id === "mcp")
  if (mcp) return out.map((b) => (b === mcp ? { ...b, tokens: b.tokens + movedTokens, count: b.count + moved.length, items: [...moved, ...b.items] } : b))
  return [...out, { id: "mcp", tokens: movedTokens, count: moved.length, items: moved }]
}

export function categoriesOf(usage: ContextUsage, mcpServers: readonly string[] = [], titles: Record<string, string> = {}): Category[] {
  const known = new Set(CATEGORIES.flatMap((c) => c.ids))
  const buckets = moveMcpResults(usage.buckets, mcpServers, titles)
  const out: Category[] = CATEGORIES.map((c) => {
    const parts = buckets.filter((b) => c.ids.includes(b.id))
    const tokens = parts.reduce((s, b) => s + b.tokens, 0)
    const count = parts.reduce((s, b) => s + b.count, 0)
    const all = detailsOf(c.key, parts.flatMap((b) => b.items), tokens, count, mcpServers.map((s) => titles[s] ?? s), usage.skillsOffered)
    return { key: c.key, label: c.label, tokens, count, details: shortDetails(c.key, all, tokens, count), all }
  })
  // Lo que opencode añada en el futuro y no conozcamos va a "Otros", para que la suma cuadre
  const other = buckets.filter((b) => !known.has(b.id))
  if (other.length)
    out.push({
      key: "other",
      label: "Otros",
      tokens: other.reduce((s, b) => s + b.tokens, 0),
      count: other.reduce((s, b) => s + b.count, 0),
      details: [],
      all: [],
    })
  return out.filter((c) => c.tokens > 0)
}

/** Reserva de autocompactación: lo que hay entre el disparador y el límite */
export const reserveOf = (usage: ContextUsage) =>
  usage.compactionTrigger && usage.limit > usage.compactionTrigger ? usage.limit - usage.compactionTrigger : 0

/** Cuenta las skills que se ofrecen al modelo en el texto de la guía de skills */
export const countOfferedSkills = (text: string) => (text.match(/<skill>/g) ?? []).length

// ---------- lo que pinta la sección Contexto ----------

export type BarItem = { value: number }

/**
 * Barra de contexto a todo el límite: un tramo por categoría, luego el espacio libre y, al final,
 * la reserva de autocompactación (░). `freeTokens` es lo que queda libre sin contar la reserva.
 */
export function contextBar<T extends BarItem>(items: readonly T[], used: number, limit: number, reserve: number, width: number) {
  const reserveCells = limit ? Math.round((reserve / limit) * width) : 0
  const { parts, free } = segments(items, limit, width - reserveCells)
  return { parts, freeCells: free, reserveCells, freeTokens: Math.max(0, limit - used - reserve) }
}

/** "≈75.3k/1M · 8%" (≈ si el desglose es estimado); solo los tokens si no se sabe el límite */
export const contextTitle = (used: number, limit: number, estimated = false) =>
  `${estimated ? "≈" : ""}${limit ? `${tokens(used)}/${tokens(limit)} · ${percent(usedPct(used, limit))}` : tokens(used)}`

/** % del límite usado, sin pasar de 100 */
export const usedPct = (used: number, limit: number) => (limit ? Math.min(100, (used / limit) * 100) : 0)

/** "compacta al llegar a 850k (85%)" */
export const compactionNote = (trigger: number, limit: number) =>
  `compacta al llegar a ${tokens(trigger)} (${percent((trigger / limit) * 100)})`
