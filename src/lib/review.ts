// Revisión de código: quién revisa (/review o un agente revisor), cómo va, y los cambios sin commit. Funciones puras.
//
// opencode no marca las revisiones de ninguna forma: /review manda un mensaje normal con sus
// instrucciones, que empiezan siempre igual y llevan en «Input:» lo que se escribió detrás del comando.

import { clip, plural } from "./format.ts"
import { activityOf, type Activity } from "./jobs.ts"
import { stillKept } from "./keep.ts"

type Part = {
  type: string
  name?: string
  state?: { status?: string; input?: Record<string, unknown>; metadata?: Record<string, unknown> }
  time?: { created: number; completed?: number }
}

export type ReviewMsg = {
  type: string
  text?: string
  outcome?: string
  time: { created: number; completed?: number }
  content?: readonly Part[]
  snapshot?: { files?: readonly (string | { file: string })[] }
}

export type ReviewState = "running" | "ok" | "error" | "cancelled"

export type Review = {
  /** Quién revisa: "/review" o el nombre del agente */
  who: string
  /** Si lo hace un agente (y no el modelo principal con /review) */
  agent: boolean
  state: ReviewState
  /** Qué se revisa: "cambios sin commit", "PR #12"… o el encargo del agente */
  target: string
  start: number
  end?: number
  /** En qué anda y cuántas herramientas lleva */
  activity?: Activity
  /** Archivos que ha tocado el modelo en esta sesión después de la revisión */
  changedAfter: string[]
}

export type ChangedFile = { file: string; additions: number; deletions: number; status: string }

/** Cambios sin commit de la carpeta de la sesión */
export type Changes = { files: ChangedFile[]; additions: number; deletions: number }

const HEAD = "You are a code reviewer."

/** Lo que se escribió detrás de /review, o undefined si el mensaje no es de un review */
export function reviewInput(text: string | undefined): string | undefined {
  if (!text?.startsWith(HEAD)) return undefined
  return /^Input:[ \t]*(.*)$/m.exec(text)?.[1].trim()
}

/** Lo que se pidió en un turno, en una línea. /review manda un texto largo: queda el comando */
export function askedText(text: string | undefined): string {
  if (text === undefined) return "(continúa)"
  const input = reviewInput(text)
  if (input !== undefined) return `/review ${input}`.trim()
  return text.replace(/\s+/g, " ").trim() || "(solo archivos)"
}

/** Lo revisado, en corto */
export function targetText(input: string): string {
  if (!input) return "cambios sin commit"
  const pr = /\/pull\/(\d+)/.exec(input) ?? /^(?:pr\s*)?#?(\d{1,6})$/i.exec(input)
  if (pr) return `PR #${pr[1]}`
  if (/^[0-9a-f]{7,40}$/i.test(input)) return `commit ${input.slice(0, 7)}`
  return input
}

const STATE: Record<string, ReviewState> = { succeeded: "ok", failed: "error", interrupted: "cancelled" }

/** Un agente revisor, por su nombre: revisor, code-reviewer, security-review… */
export const isReviewer = (agent: unknown): agent is string => typeof agent === "string" && /revis|review/i.test(agent)

/** Archivos tocados en la sesión desde un momento, sin repetir */
const changedSince = (messages: readonly ReviewMsg[], at: number) => [
  ...new Set(
    messages
      .filter((m) => m.type === "assistant" && m.time.created >= at)
      .flatMap((m) => m.snapshot?.files ?? [])
      .map((f) => (typeof f === "string" ? f : f.file)),
  ),
]

type Run = Omit<Review, "changedAfter">

/** Los /review de la sesión. Acaban con el mensaje «idle» del turno o, si no lo hay, donde empieza el siguiente */
function commandRuns(messages: readonly ReviewMsg[], running: boolean): Run[] {
  return messages.flatMap((m, i): Run[] => {
    const input = m.type === "user" ? reviewInput(m.text) : undefined
    if (input === undefined) return []
    const run = { who: "/review", agent: false, target: targetText(input), start: m.time.created }
    const next = messages.findIndex((x, j) => j > i && (x.type === "idle" || x.type === "user"))
    const own = messages.slice(i + 1, next === -1 ? undefined : next)
    const activity = activityOf(own as never)
    if (next === -1) {
      if (running) return [{ ...run, state: "running", activity }]
      const last = messages[messages.length - 1]
      // Paró sin avisar (opencode cerrado a medias): si no llegó a acabar el último paso, se cortó
      const cut = last.type === "assistant" && !last.time.completed
      return [{ ...run, state: cut ? "cancelled" : "ok", end: last.time.completed ?? last.time.created, activity }]
    }
    const end = messages[next]
    const state = end.type === "idle" ? (STATE[end.outcome ?? "succeeded"] ?? "ok") : "ok"
    return [{ ...run, state, end: end.time.created, activity }]
  })
}

/**
 * Cómo va un agente según su sesión. Está en marcha solo si opencode dice que su sesión trabaja: el «idle»
 * del final puede no llegar nunca (opencode cerrado a medias). undefined si aún no se sabe nada de él.
 */
function agentState(own: readonly ReviewMsg[], working: boolean): Pick<Run, "state" | "end"> | undefined {
  const last = own[own.length - 1]
  if (last?.type === "idle") return { state: STATE[last.outcome ?? "succeeded"] ?? "ok", end: last.time.created }
  if (working) return { state: "running" }
  if (last?.type !== "assistant") return undefined
  // Paró sin avisar: si dejó el último paso a medias, se cortó
  return { state: last.time.completed ? "ok" : "cancelled", end: last.time.completed ?? last.time.created }
}

/**
 * Los agentes revisores que ha lanzado el modelo. opencode da la llamada por terminada nada más
 * lanzarlos: cómo van se mira en su propia sesión (child: sus mensajes; working: si trabaja).
 */
function agentRuns(
  messages: readonly ReviewMsg[],
  running: boolean,
  child: (sessionID: string) => readonly ReviewMsg[],
  working: (sessionID: string) => boolean,
): Run[] {
  const runs = new Map<string, Run>()
  const lastIdle = messages.map((m) => m.type).lastIndexOf("idle")
  for (const [i, m] of messages.entries()) {
    if (m.type !== "assistant") continue
    // Lanzado en el turno en curso: si aún no se sabe nada de él, es que está arrancando
    const starting = running && i > lastIdle
    for (const p of m.content ?? []) {
      const agent = p.state?.input?.agent
      if (p.type !== "tool" || p.name !== "subagent" || !isReviewer(agent)) continue
      const start = p.time?.created ?? m.time.created
      const task = p.state?.input?.description
      const run = { who: agent, agent: true, target: typeof task === "string" ? task : "", start }
      const id = p.state?.metadata?.sessionID
      if (typeof id !== "string") {
        // Aún no ha arrancado, o no ha podido (o se cortó antes: entonces no hay nada que enseñar)
        const failed = p.state?.status === "error"
        if (failed || starting) runs.set(`${start}`, { ...run, state: failed ? "error" : "running", end: failed ? p.time?.completed : undefined })
        continue
      }
      const own = child(id).filter((x) => x.time.created >= start)
      const state = agentState(own, working(id)) ?? (starting ? { state: "running" as const } : undefined)
      // Al mismo agente se le puede encargar otra cosa: cuenta el último encargo
      if (state) runs.set(id, { ...run, ...state, activity: activityOf(own as never) })
    }
  }
  return [...runs.values()]
}

/** Cuándo acabó; las que están en marcha, aún no */
const endOf = (r: Run) => (r.state === "running" ? Infinity : (r.end ?? r.start))

/** La última tanda: las que han coincidido en marcha, de la más antigua a la más nueva */
function lastBatch(runs: readonly Run[]): Run[] {
  let batch: Run[] = []
  let end = -Infinity
  for (const r of [...runs].sort((a, b) => a.start - b.start)) {
    batch = r.start < end ? [...batch, r] : [r]
    end = batch.length > 1 ? Math.max(end, endOf(r)) : endOf(r)
  }
  return batch
}

/**
 * La última tanda de revisiones: una sola, o todas las que han trabajado a la vez, también las que ya
 * han acabado. running: si la sesión está trabajando; child y working: los mensajes de la sesión de un
 * agente y si trabaja.
 */
export function reviewsOf(
  messages: readonly ReviewMsg[],
  running: boolean,
  child: (sessionID: string) => readonly ReviewMsg[] = () => [],
  working: (sessionID: string) => boolean = () => false,
): Review[] {
  const batch = lastBatch([...commandRuns(messages, running), ...agentRuns(messages, running, child, working)])
  const end = Math.max(...batch.map(endOf))
  const changedAfter = batch.length && end !== Infinity ? changedSince(messages, end) : []
  return batch.map((r) => ({ ...r, changedAfter }))
}

/**
 * Las que se enseñan ahora: las que están en marcha, y las acabadas mientras dure su tiempo (opción
 * «Cuánto se queda a la vista»), que cuenta desde que acaba la última: las de una tanda se quitan juntas.
 */
export function reviewsVisible(reviews: readonly Review[], now: number, keep: string | undefined): Review[] {
  const kept = stillKept(Math.min(now, Math.max(...reviews.map(endOf))), now, keep)
  return reviews.filter((r) => r.state === "running" || kept)
}

/** Cómo va la tanda, para el título; el estado da el color */
export function reviewsTitle(reviews: readonly Review[]): { text: string; state: ReviewState } | undefined {
  if (!reviews.length) return undefined
  const count = (state: ReviewState) => reviews.filter((r) => r.state === state).length
  const [running, error, cancelled] = [count("running"), count("error"), count("cancelled")]
  if (running) return { state: "running", text: running > 1 ? `${running} en marcha` : "en marcha" }
  if (reviews.length === 1) return { state: reviews[0].state, text: error ? "falló" : cancelled ? "interrumpida" : "hecha" }
  if (error) return { state: "error", text: error > 1 ? `${error} fallaron` : "1 falló" }
  if (cancelled) return { state: "cancelled", text: plural(cancelled, "interrumpida", "interrumpidas") }
  return { state: "ok", text: `${reviews.length} hechas` }
}

/** El orden de los tramos de la barra: lo acabado, lo que sigue y lo que no llegó al final */
const BAR_ORDER: readonly ReviewState[] = ["ok", "running", "cancelled", "error"]

/**
 * La barra de una tanda: un tramo por estado, según cuántas revisiones hay en cada uno (suman `width`).
 * Con una sola no hay avance que enseñar: vacía. Se redondea dónde acaba cada tramo, como en Tareas.
 */
export function reviewsBar(reviews: readonly Review[], width: number): { state: ReviewState; cells: number }[] {
  if (reviews.length < 2) return []
  let count = 0
  let edge = 0
  return BAR_ORDER.flatMap((state) => {
    const n = reviews.filter((r) => r.state === state).length
    if (!n) return []
    count += n
    const cells = Math.round((count / reviews.length) * width) - edge
    edge += cells
    return [{ state, cells }]
  })
}

/** Suma los cambios y pone primero los archivos con más líneas cambiadas */
export function changesOf(files: readonly ChangedFile[]): Changes {
  return {
    files: [...files].sort((a, b) => b.additions + b.deletions - (a.additions + a.deletions) || a.file.localeCompare(b.file)),
    additions: files.reduce((n, f) => n + f.additions, 0),
    deletions: files.reduce((n, f) => n + f.deletions, 0),
  }
}

/** "+6 −2", sin los ceros; "borrado" o "nuevo" si no hay líneas que contar */
export function linesText(f: { additions: number; deletions: number; status?: string }): string {
  const parts = [f.additions ? `+${f.additions}` : "", f.deletions ? `−${f.deletions}` : ""].filter(Boolean)
  return parts.join(" ") || (f.status === "added" ? "nuevo" : f.status === "deleted" ? "borrado" : "±0")
}

/** Una ruta que quepa: entera, solo el nombre con …/ delante, o el nombre recortado */
export function shortPath(path: string, max: number): string {
  if (path.length <= max) return path
  const name = path.split(/[\\/]/).pop() ?? path
  return name.length + 2 <= max ? `…/${name}` : clip(name, max)
}

export const afterText = (files: readonly string[]) =>
  `${plural(files.length, "archivo cambiado", "archivos cambiados")} después`
