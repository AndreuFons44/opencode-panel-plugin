// Tareas en segundo plano (subagentes, shells, codemode, imagen, vídeo). Funciones puras.

import { ago, duration } from "./format.ts"
export type JobLike = {
  id: string
  kind: string
  status: string // "running" | "completed" | "error" | "cancelled"
  sessionID: string
  title?: string
  time: { started: number; completed?: number }
  command?: string
  agent?: string
  description?: string
  childSessionID?: string
  /** Qué está haciendo ahora (solo subagentes, calculado de su sesión hija) */
  activity?: Activity
}

/** En qué anda un subagente: herramienta en curso o si piensa/escribe, cuántas lleva y su lista de tareas */
export type Activity = { doing: string; tools: number; todos?: { done: number; total: number } }

type Part = { type: string; name?: string; state?: { status?: string; input?: Record<string, unknown> } }
type ActivityMsg = { type: string; time: { completed?: number }; content?: readonly Part[] }

const base = (p: string) => p.split(/[\\/]/).filter(Boolean).pop() ?? p

/** Lo más corto que dice sobre qué actúa una herramienta: archivo, patrón, comando, búsqueda… */
export function inputSummary(input: Record<string, unknown> | undefined): string {
  if (!input) return ""
  for (const key of ["filePath", "file", "path", "pattern", "command", "query", "url", "description", "id"]) {
    const v = input[key]
    if (typeof v === "string" && v) return key.toLowerCase().includes("path") || key === "file" ? base(v) : v.split("\n")[0]
  }
  return ""
}

export function activityOf(messages: readonly ActivityMsg[]): Activity {
  let tools = 0
  let todos: Activity["todos"]
  for (const m of messages) {
    if (m.type !== "assistant") continue
    for (const p of m.content ?? []) {
      if (p.type !== "tool") continue
      if (p.state?.status === "completed" || p.state?.status === "error") tools++
      const list = p.state?.input?.todos
      if (Array.isArray(list))
        todos = {
          done: list.filter((t) => (t as { status?: string })?.status === "completed").length,
          // Las canceladas ni están hechas ni quedan por hacer
          total: list.filter((t) => (t as { status?: string })?.status !== "cancelled").length,
        }
    }
  }
  const last = [...messages].reverse().find((m) => m.type === "assistant")
  let doing = "esperando…"
  if (last && !last.time.completed) {
    const part = last.content?.[last.content.length - 1]
    if (part?.type === "tool" && (part.state?.status === "running" || part.state?.status === "streaming")) {
      const what = inputSummary(part.state?.input)
      doing = what ? `${part.name} · ${what}` : `${part.name ?? "herramienta"}`
    } else if (part?.type === "text") doing = "escribiendo…"
    else doing = "pensando…"
  }
  return { doing, tools, todos }
}

export type JobState = "running" | "ok" | "error" | "cancelled"

export type JobRow = {
  id: string
  kind: string
  /** Sesión dueña de la tarea y, si es un subagente, su sesión hija (para colgar debajo lo que lance) */
  sessionID: string
  childSessionID?: string
  /** Lo que se enseña en la fila */
  name: string
  /** Línea └ de debajo (encargo del subagente, comando…) */
  detail?: string
  activity?: Activity
  state: JobState
  running: boolean
  started: number
  /** Cuándo terminó (solo las terminadas) */
  ended?: number
}

/** Una tarea con lo que ha lanzado ella (comandos, otros subagentes…) */
export type JobNode = JobRow & { children: JobNode[] }

/** Cuánto se sigue enseñando una tarea principal después de terminar */
export const FINISHED_MS = 60_000

/** Cuánto se quedan a la vista las terminadas según el ajuste (1m, 5m o none) */
export const keepMsOf = (keep: string | undefined): number => (keep === "5m" ? 300_000 : keep === "none" ? 0 : FINISHED_MS)
/** Cuánto se recuerdan las terminadas (para el resumen de los subagentes largos) */
export const REMEMBER_MS = 30 * 60_000

const KIND_NAME: Record<string, string> = { codemode: "codemode", image: "imagen", video: "vídeo", shell: "shell", subagent: "subagente" }

const stateOf = (status: string): JobState =>
  status === "running" ? "running" : status === "completed" ? "ok" : status === "cancelled" ? "cancelled" : "error"

export function jobRow(job: JobLike, endedAt?: number): JobRow {
  let name: string
  let detail: string | undefined
  switch (job.kind) {
    case "subagent":
      name = job.agent || job.title || "subagente"
      detail = job.description || (job.title !== name ? job.title : undefined)
      break
    case "shell":
      name = job.title || job.command || "shell"
      detail = job.title && job.command && job.command !== job.title ? job.command : undefined
      break
    default:
      name = job.title || KIND_NAME[job.kind] || job.kind
      detail = job.title ? KIND_NAME[job.kind] : undefined
  }
  const state = stateOf(job.status)
  return {
    id: job.id,
    kind: job.kind,
    sessionID: job.sessionID,
    childSessionID: job.childSessionID,
    name,
    detail,
    activity: job.activity,
    state,
    running: state === "running",
    started: job.time.started,
    ended: state === "running" ? undefined : (job.time.completed ?? endedAt),
  }
}

const byStart = (a: JobRow, b: JobRow) => a.started - b.started
const byEnd = (a: JobRow, b: JobRow) => (b.ended ?? 0) - (a.ended ?? 0)

/**
 * Árbol de tareas: lo que lanza un subagente (su sesión hija) cuelga de él.
 * Arriba solo las principales: las que corren (la más antigua primero) y las terminadas hace menos
 * de keepMs (de serie FINISHED_MS; la más reciente primero). Las de dentro se guardan todas para el resumen.
 */
export function jobTree(
  running: readonly JobLike[],
  finished: readonly { job: JobLike; at: number }[],
  now = Date.now(),
  keepMs = FINISHED_MS,
): JobNode[] {
  const nodes = new Map<string, JobNode>()
  for (const j of running) if (j.status === "running") nodes.set(j.id, { ...jobRow(j), children: [] })
  // Una "terminada" puede volver como corriendo (subagente que se ha despertado): cuenta como activa
  for (const f of finished) if (!nodes.has(f.job.id)) nodes.set(f.job.id, { ...jobRow(f.job, f.at), children: [] })

  const bySession = new Map<string, JobNode>()
  for (const n of nodes.values()) if (n.kind === "subagent" && n.childSessionID) bySession.set(n.childSessionID, n)

  const top: JobNode[] = []
  for (const n of nodes.values()) {
    const parent = bySession.get(n.sessionID)
    if (parent && parent !== n) parent.children.push(n)
    else top.push(n)
  }
  // Quien aún tiene tareas suyas corriendo no ha terminado
  const wake = (n: JobNode): boolean => {
    const busy = n.children.map(wake).some(Boolean)
    if (busy && !n.running) Object.assign(n, { running: true, state: "running" as JobState, ended: undefined })
    return n.running
  }
  top.forEach(wake)
  // Una terminada acaba cuando acaba lo último que lanzó (opencode la cierra al primer turno)
  const lastEnd = (n: JobNode): number | undefined => {
    const ends = n.children.map(lastEnd).filter((e): e is number => e !== undefined)
    if (!n.running && ends.length) n.ended = Math.max(n.ended ?? 0, ...ends)
    return n.ended
  }
  top.forEach(lastEnd)
  const sortLevel = (list: JobNode[]) => {
    list.sort((a, b) => (a.running !== b.running ? (a.running ? -1 : 1) : a.running ? byStart(a, b) : byEnd(a, b)))
    list.forEach((n) => sortLevel(n.children))
    return list
  }
  return sortLevel(top.filter((n) => n.running || now - (n.ended ?? 0) < keepMs))
}

/** Lo que ha lanzado una tarea, contado: comandos, subagentes, otras, cuántas fallaron o se cancelaron */
export type ChildSummary = { commands: number; subagents: number; others: number; ok: number; errors: number; cancelled: number }

export function summarize(nodes: readonly JobNode[]): ChildSummary {
  const s: ChildSummary = { commands: 0, subagents: 0, others: 0, ok: 0, errors: 0, cancelled: 0 }
  for (const n of nodes) {
    if (n.kind === "shell") s.commands++
    else if (n.kind === "subagent") s.subagents++
    else s.others++
    if (n.state === "ok") s.ok++
    if (n.state === "error") s.errors++
    if (n.state === "cancelled") s.cancelled++
  }
  return s
}

/** "2 comandos", "1 subagente · 3 comandos"… */
export function countText(s: Pick<ChildSummary, "commands" | "subagents" | "others">): string {
  const parts: string[] = []
  if (s.subagents) parts.push(`${s.subagents} ${s.subagents === 1 ? "subagente" : "subagentes"}`)
  if (s.commands) parts.push(`${s.commands} ${s.commands === 1 ? "comando" : "comandos"}`)
  if (s.others) parts.push(`${s.others} ${s.others === 1 ? "otra" : "otras"}`)
  return parts.join(" · ")
}

/** Para el panel: ¿hay algo que enseñar? */
export const hasJobRows = (
  running: readonly JobLike[],
  finished: readonly { job: JobLike; at: number }[],
  now = Date.now(),
  keepMs = FINISHED_MS,
) => jobTree(running, finished, now, keepMs).length > 0

// ---------- lo que pinta la sección En segundo plano ----------

/** Un trozo de texto con su tono; los trozos se pintan unidos por " · " */
export type Piece = { text: string; tone?: "error" | "warning" }

/** Une los trozos como se ven en pantalla (para comprobarlos y medirlos) */
export const piecesText = (pieces: readonly Piece[]) => pieces.map((p) => p.text).join(" · ")

const marks = (s: ChildSummary): Piece[] => [
  ...(s.errors ? [{ text: `✗ ${s.errors}`, tone: "error" as const }] : []),
  ...(s.cancelled ? [{ text: `■ ${s.cancelled}`, tone: "warning" as const }] : []),
]

/** Lo terminado dentro de un subagente que sigue corriendo: "✓ 2 comandos · ✗ 1" */
export function doneChildren(nodes: readonly JobNode[]): Piece[] {
  const s = summarize(nodes)
  return [{ text: `✓ ${countText(s)}` }, ...marks(s)]
}

/**
 * Resumen de una tarea terminada: "2 comandos · ✗ 1 · 3 herram. · 25s".
 * Si no cabe en `max` columnas, se quita el número de herramientas.
 */
export function endSummary(node: JobNode, max: number): Piece[] {
  const s = summarize(node.children)
  const head = countText(s)
  const time = node.ended ? duration(Math.max(0, (node.ended - node.started) / 1000)) : ""
  const tools = node.activity?.tools ? `${node.activity.tools} herram.` : ""
  const build = (withTools: boolean): Piece[] =>
    [...(head ? [{ text: head }] : []), ...(head ? marks(s) : []), ...(withTools && tools ? [{ text: tools }] : []), ...(time ? [{ text: time }] : [])]
  const full = build(true)
  return piecesText(full).length <= max ? full : build(false)
}

/** "☐ tareas 2/5 · quedan 3" (lista de tareas de un subagente) */
export const todosLeftText = (t: { done: number; total: number }) => `☐ tareas ${t.done}/${t.total} · quedan ${t.total - t.done}`

/** Terminada sin nada dentro (un comando suelto): su duración va en la misma línea, sin "└" aparte */
export const inlineDuration = (node: JobNode) => !node.running && !node.children.length && !node.activity?.tools

/** Lo de la derecha de una tarea: "↻ 34s" · "hace 24s" · "6s · hace 18s" · "59s · cancelada 42s" */
export function stateText(node: JobNode, now: number): string {
  if (node.running) return `↻ ${duration(Math.max(0, (now - node.started) / 1000))}`
  const when = `${node.state === "cancelled" ? "cancelada" : "hace"} ${ago(node.ended ?? now, now)}`
  const time = node.ended ? duration(Math.max(0, (node.ended - node.started) / 1000)) : ""
  return inlineDuration(node) && time ? `${time} · ${when}` : when
}
