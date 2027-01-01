// Lo que enseña la ventana del contexto: cada categoría con sus piezas (una herramienta, un archivo, un mensaje…)
// y el contenido de cada una. Junta tres cosas de opencode: el desglose (los mismos tokens que el panel), la lista
// de piezas con el texto de las del sistema, y los mensajes, de donde sale el texto del resto. Funciones puras.

import { CATEGORIES, fileName, moveMcpResults, type UsageBucket } from "./context-buckets.ts"
import { parsePatch, type DiffLine } from "./diff.ts"
import { plural, tokens } from "./format.ts"

/** Una pieza de las que manda opencode (experimental.session.contextRaw) */
export type RawPart = {
  slot: string
  role: string
  category: string
  title: string
  chars: number
  tokens: number
  text?: string
  ref?: { kind: string; source?: string; messageID?: string; partID?: string; index?: number; name?: string; toolName?: string }
}

type Content = {
  type: string
  id?: string
  name?: string
  text?: string
  state?: {
    status: string
    input?: Record<string, unknown>
    content?: readonly { type: string; text?: string }[]
    error?: { message?: string }
    metadata?: Record<string, unknown>
  }
}

/** Lo mínimo que se lee de un mensaje */
export type WindowMsg = {
  id: string
  type: string
  text?: string
  summary?: string
  command?: string
  content?: readonly Content[]
}

/** Un trozo del contenido: un título y, debajo, texto, filas «nombre · explicación» o un diff */
export type Block = {
  title?: string
  text?: string
  rows?: { name: string; text: string }[]
  diff?: DiffLine[]
}

export type Piece = {
  id: string
  label: string
  tokens: number
  /** Nombre entero, para encima del contenido (p. ej. la ruta) */
  title: string
  /** Lo que se dice junto al título: «leído 2 veces» */
  note?: string
  /** Algo que conviene saber: tokens repetidos, una herramienta sin usar */
  hint?: { text: string; kind: "good" | "warn" | "plain" }
  /** El contenido se prepara al elegir la pieza, no antes */
  blocks: () => Block[]
}

export type WindowCategory = { key: string; label: string; tokens: number; pieces: Piece[] }

const str = (v: unknown) => (typeof v === "string" ? v : v === undefined ? "" : JSON.stringify(v, null, 2))
/** La primera línea, sin los signos de markdown */
const firstLine = (s: string) => (s.trim().split("\n")[0] ?? "").replace(/(\*\*|`|(^|\s)#+(?=\s))/g, "").trim()

const outputOf = (c: Content | undefined) =>
  (c?.state?.content ?? []).map((o) => o.text ?? `[${o.type}]`).join("\n") || (c?.state?.error?.message ?? "")

/** La ruta desde la carpeta de la conversación, con / */
export function relativePath(path: string, directory = ""): string {
  const norm = (p: string) => p.replace(/\\/g, "/").replace(/\/+$/, "")
  const [p, d] = [norm(path), norm(directory)]
  return d && p.toLowerCase().startsWith(`${d.toLowerCase()}/`) ? p.slice(d.length + 1) : p
}

// ---------- piezas del sistema ----------

const SYSTEM_LABELS: Record<string, string> = {
  "core/system-model": "Instrucciones del modelo",
  "plugin/identity": "Identidad del modelo",
  "core/environment": "Entorno",
  "core/date": "Fecha",
  "core/temp-dir": "Carpeta temporal",
  "core/codemode": "Code Mode",
  "core/skill-guidance": "Lista para la IA",
}

type ToolDef = { name: string; description?: string; inputSchema?: { properties?: Record<string, { type?: unknown; description?: string }>; required?: string[] } }

function toolDefs(text: string | undefined): ToolDef[] {
  try {
    const list = JSON.parse(text ?? "")
    return Array.isArray(list) ? list.filter((t) => typeof t?.name === "string") : []
  } catch {
    return []
  }
}

const TYPES: Record<string, string> = { string: "texto", number: "número", integer: "número", boolean: "sí o no", array: "lista", object: "objeto" }

/** Una pieza por herramienta: lo que ocupan todas se reparte según lo larga que es cada definición */
function toolPieces(part: RawPart, used: Map<string, number>): Piece[] {
  const defs = toolDefs(part.text)
  const size = (d: ToolDef) => JSON.stringify(d).length
  const all = defs.reduce((s, d) => s + size(d), 0)
  return defs.map((d) => {
    const n = used.get(d.name) ?? 0
    return {
      id: `def:${d.name}`,
      label: d.name,
      title: d.name,
      tokens: all ? (part.tokens * size(d)) / all : 0,
      hint: n
        ? { text: `Usada ${plural(n, "vez", "veces")} en el contexto actual`, kind: "good" as const }
        : { text: "Sin usar en el contexto actual", kind: "plain" as const },
      blocks: () => {
        const required = new Set(d.inputSchema?.required ?? [])
        const rows = Object.entries(d.inputSchema?.properties ?? {}).map(([name, p]) => ({
          name,
          text: [TYPES[String(p?.type)], required.has(name) ? "" : "opcional", p?.description].filter(Boolean).join(" · "),
        }))
        return [
          { title: "Qué se le explica a la IA", text: d.description ?? "" },
          ...(rows.length ? [{ title: "Parámetros", rows }] : []),
        ]
      },
    }
  })
}

const tag = (xml: string, name: string) => new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(xml)?.[1]?.trim() ?? ""

/** Las skills que se ofrecen a la IA, sacadas de su texto */
export const offeredSkills = (text: string) =>
  [...text.matchAll(/<skill>([\s\S]*?)<\/skill>/g)].map((m) => ({ name: tag(m[1]!, "name") || tag(m[1]!, "id"), text: tag(m[1]!, "description") }))

function systemPiece(p: RawPart, i: number): Piece {
  const source = p.ref?.source ?? ""
  const file = p.category === "agents_global" || p.category === "agents_local"
  const label = file ? fileName(p.title) : (SYSTEM_LABELS[source] ?? (p.title === "mcp-guidance" ? "Guía MCP" : p.title))
  const skills = p.category === "skills" ? offeredSkills(p.text ?? "") : []
  return {
    id: `system:${i}:${p.title}`,
    label,
    title: file ? p.title : label,
    tokens: p.tokens,
    ...(skills.length
      ? {
          note: plural(skills.length, "disponible", "disponibles"),
          hint: { text: "La IA solo ve el nombre y para qué sirve cada una, hasta que carga una", kind: "plain" as const },
        }
      : {}),
    blocks: () => (skills.length ? [{ title: "Disponibles", rows: skills }] : [{ text: p.text ?? "" }]),
  }
}

// ---------- piezas de la conversación ----------

/** Lo que se hizo en una llamada: el cambio si edita, lo escrito si escribe y, si no, lo que devolvió */
function fileBlocks(c: Content): Block[] {
  const input = c.state?.input ?? {}
  const files = c.state?.metadata?.files
  const patches = Array.isArray(files) ? files.map((f) => f?.patch).filter((p): p is string => typeof p === "string") : []
  if (c.name === "write" && input.content !== undefined) return [{ title: "Escrito", text: str(input.content) }]
  if (c.name !== "read" && patches.length) return patches.map((p) => ({ title: "Editado", diff: parsePatch(p) }))
  // «Read file ruta, lines 1-7» va en el título
  const text = outputOf(c)
  const head = /^Read (?:file|directory) .*?(?:, (?:lines|entries) (\d+-\d+))?\n/.exec(text)
  return [
    {
      title: c.name === "read" ? `Leído${head?.[1] ? ` · líneas ${head[1]}` : ""}` : (c.name ?? "Resultado"),
      text: head ? text.slice(head[0].length) : text,
    },
  ]
}

function callBlocks(c: Content): Block[] {
  const input = c.state?.input ?? {}
  const out = outputOf(c)
  if (c.name === "shell" || c.name === "bash") return [{ title: "Comando", text: str(input.command) }, { title: "Salida", text: out || "(sin salida)" }]
  if (input.prompt !== undefined) return [{ title: "Encargo", text: str(input.prompt) }, { title: "Respuesta", text: out || "(sin respuesta todavía)" }]
  const rows = Object.entries(input).map(([name, v]) => ({ name, text: str(v) }))
  return [...(rows.length ? [{ title: "Se le pide", rows }] : []), { title: "Resultado", text: out || "(nada)" }]
}

/** `message`: cuando no es una llamada sino un mensaje, como lo que devuelve un subagente al acabar */
type Call = { id: string; content?: Content; message?: string; title: string; asked: number; got: number }

/** La llamada y su resultado llegan como dos piezas: aquí son una */
function callsOf(parts: readonly RawPart[], contents: Map<string, Content>, messages: Map<string, WindowMsg>): Call[] {
  const calls = new Map<string, Call>()
  parts.forEach((p, i) => {
    const id = p.ref?.partID ?? `${p.ref?.messageID}:${p.ref?.index ?? i}`
    const call = calls.get(id) ?? { id, content: contents.get(p.ref?.partID ?? ""), message: p.ref?.partID ? undefined : messages.get(p.ref?.messageID ?? "")?.text, title: p.title, asked: 0, got: 0 }
    if (p.role === "tool") call.got += p.tokens
    else call.asked += p.tokens
    calls.set(id, call)
  })
  return [...calls.values()]
}

/** Una pieza por archivo, con todas las veces que se ha leído o tocado */
function filePieces(calls: readonly Call[], directory?: string): Piece[] {
  const byPath = new Map<string, Call[]>()
  for (const c of calls) {
    const path = relativePath(str(c.content?.state?.input?.path) || c.title, directory)
    byPath.set(path, [...(byPath.get(path) ?? []), c])
  }
  return [...byPath].map(([path, list]) => {
    const reads = list.filter((c) => c.content?.name === "read")
    // Leer otra vez lo mismo ocupa sitio sin aportar nada
    const seen = new Set<string>()
    let again = 0
    for (const c of reads) {
      const out = outputOf(c.content)
      if (out && seen.has(out)) again += c.got
      seen.add(out)
    }
    return {
      id: `file:${path}`,
      label: fileName(path),
      title: path,
      tokens: list.reduce((s, c) => s + c.asked + c.got, 0),
      note: reads.length > 1 ? `leído ${reads.length} veces` : undefined,
      hint: Math.round(again) ? { text: `Leído más de una vez sin cambios: ${tokens(again)} tokens repetidos`, kind: "warn" as const } : undefined,
      blocks: () => list.flatMap((c) => (c.content ? fileBlocks(c.content) : [])),
    }
  })
}

const callPieces = (calls: readonly Call[]): Piece[] =>
  calls.map((c) => ({
    id: `call:${c.id}`,
    label: `${c.message !== undefined ? "↳ " : ""}${firstLine(c.title)}`,
    title: firstLine(c.title),
    tokens: c.asked + c.got,
    note: c.message !== undefined ? "resultado" : c.content?.name && c.content.name !== "shell" ? c.content.name : undefined,
    blocks: () => (c.content ? callBlocks(c.content) : c.message !== undefined ? [{ text: c.message }] : []),
  }))

/** Los mensajes en su orden, y el razonamiento junto al final */
function messagePieces(parts: readonly RawPart[], messages: Map<string, WindowMsg>): Piece[] {
  const textOf = (p: RawPart) => {
    const m = messages.get(p.ref?.messageID ?? "")
    return p.ref?.index !== undefined ? m?.content?.[p.ref.index]?.text : (m?.text ?? m?.summary)
  }
  const out: Piece[] = []
  const thoughts = parts.filter((p) => p.category === "reasoning")
  parts.forEach((p, i) => {
    if (p.category === "reasoning") return
    if (p.category === "compaction") {
      out.push({ id: `msg:${i}`, label: "Resumen", title: "Resumen de lo anterior", tokens: p.tokens, blocks: () => [{ text: textOf(p) ?? "" }] })
      return
    }
    const who = p.category === "notices" ? "Aviso" : p.role === "user" ? "Tú" : "IA"
    out.push({ id: `msg:${i}`, label: `${who}: ${firstLine(p.title)}`, title: who, tokens: p.tokens, blocks: () => [{ text: textOf(p) ?? "" }] })
  })
  if (thoughts.length)
    out.push({
      id: "reasoning",
      label: "Razonamiento",
      title: "Razonamiento",
      tokens: thoughts.reduce((s, p) => s + p.tokens, 0),
      note: plural(thoughts.length, "vez", "veces"),
      blocks: () => thoughts.map((p, i) => ({ title: `${i + 1}`, text: textOf(p) ?? "" })),
    })
  return out
}

// ---------- todo junto ----------

export type WindowInput = {
  parts: readonly RawPart[]
  buckets: readonly UsageBucket[]
  messages: readonly WindowMsg[]
  mcpServers?: readonly string[]
  titles?: Record<string, string>
  directory?: string
}

/**
 * Las categorías con sus piezas, en el orden del panel. opencode mide de forma distinta el desglose y las piezas
 * sueltas: los tokens de cada pieza se ajustan para que sumen lo mismo que enseña el panel.
 */
export function windowCategories(input: WindowInput): WindowCategory[] {
  const { mcpServers = [], titles = {} } = input
  const messages = new Map(input.messages.map((m) => [m.id, m]))
  const contents = new Map<string, Content>()
  const used = new Map<string, number>()
  for (const m of input.messages)
    for (const c of m.content ?? [])
      if (c.type === "tool") {
        if (c.id) contents.set(c.id, c)
        if (c.name) used.set(c.name, (used.get(c.name) ?? 0) + 1)
      }

  const raw = new Map<string, number>()
  for (const p of input.parts) raw.set(p.category, (raw.get(p.category) ?? 0) + p.tokens)
  const wanted = new Map(input.buckets.map((b) => [b.id, b.tokens]))
  const isMcp = (p: RawPart) => p.category === "codemode" && moveMcpResults([{ id: "codemode", tokens: 0, count: 1, items: [{ label: p.title, tokens: 0 }] }], mcpServers).some((b) => b.id === "mcp")
  const parts = input.parts.map((p) => {
    const sum = raw.get(p.category) ?? 0
    const scaled = { ...p, tokens: sum && wanted.has(p.category) ? (p.tokens * wanted.get(p.category)!) / sum : p.tokens }
    if (!isMcp(p)) return scaled
    const [, server, fn] = /^execute \((.+)\.([\w$]+)\)$/.exec(p.title)!
    return { ...scaled, category: "mcp", title: `${titles[server!] ?? server} · ${fn}` }
  })

  const known = new Set(CATEGORIES.flatMap((c) => c.ids))
  const groups = [...CATEGORIES, { key: "other", label: "Otros", ids: [...new Set(parts.map((p) => p.category))].filter((id) => !known.has(id)) }]
  return groups
    .map(({ key, label, ids }) => {
      const mine = parts.filter((p) => ids.includes(p.category))
      const byTokens = (list: Piece[]) => list.sort((a, b) => b.tokens - a.tokens)
      let pieces: Piece[]
      if (key === "messages" || key === "compaction") pieces = messagePieces(mine, messages)
      else {
        const talk = mine.filter((p) => p.slot === "messages")
        const system = mine.filter((p) => p.slot !== "messages")
        const calls = callsOf(talk, contents, messages)
        pieces = byTokens([
          ...system.flatMap((p, i) => {
            const defs = p.ref?.kind === "tools" ? toolPieces(p, used) : []
            return defs.length ? defs : [systemPiece(p, i)]
          }),
          ...(key === "files" ? filePieces(calls, input.directory) : callPieces(calls)),
        ])
      }
      return { key, label, tokens: pieces.reduce((s, p) => s + p.tokens, 0), pieces }
    })
    .filter((c) => c.pieces.length && c.tokens > 0)
}

/** Las piezas que coinciden con lo buscado; si coincide la categoría, salen todas las suyas */
export function searchPieces(categories: readonly WindowCategory[], query: string): WindowCategory[] {
  const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
  const q = plain(query.trim())
  if (!q) return [...categories]
  return categories
    .map((c) => (plain(c.label).includes(q) ? c : { ...c, pieces: c.pieces.filter((p) => plain(`${p.label} ${p.title}`).includes(q)) }))
    .filter((c) => c.pieces.length)
}
