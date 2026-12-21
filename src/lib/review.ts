// Code review: el último /review de la sesión y los cambios sin commit. Funciones puras.
//
// opencode no marca los reviews de ninguna forma: /review manda un mensaje normal con sus
// instrucciones, que empiezan siempre igual y llevan en «Input:» lo que se escribió detrás del comando.

import { clip, plural } from "./format.ts"

type ReviewMsg = {
  type: string
  text?: string
  outcome?: string
  time: { created: number; completed?: number }
  snapshot?: { files?: readonly (string | { file: string })[] }
}

export type ReviewState = "running" | "ok" | "error" | "cancelled"

export type Review = {
  state: ReviewState
  /** Qué se revisó: "cambios sin commit", "PR #12", "commit 1a2b3c4" o lo que se escribió */
  target: string
  start: number
  end?: number
  /** Archivos que ha tocado el modelo en esta sesión después del review */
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

/** Lo revisado, en corto */
export function targetText(input: string): string {
  if (!input) return "cambios sin commit"
  const pr = /\/pull\/(\d+)/.exec(input) ?? /^(?:pr\s*)?#?(\d{1,6})$/i.exec(input)
  if (pr) return `PR #${pr[1]}`
  if (/^[0-9a-f]{7,40}$/i.test(input)) return `commit ${input.slice(0, 7)}`
  return input
}

const STATE: Record<string, ReviewState> = { succeeded: "ok", failed: "error", interrupted: "cancelled" }

/** El último review de la sesión; running: si la sesión está trabajando ahora */
export function lastReview(messages: readonly ReviewMsg[], running: boolean): Review | undefined {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i]
    const input = m.type === "user" ? reviewInput(m.text) : undefined
    if (input === undefined) continue
    const review = { target: targetText(input), start: m.time.created }
    // Acaba con el mensaje «idle» del turno o, si no lo hay, donde empieza el siguiente
    const next = messages.findIndex((x, j) => j > i && (x.type === "idle" || x.type === "user"))
    if (next === -1) {
      if (running) return { ...review, state: "running", changedAfter: [] }
      const last = messages[messages.length - 1]
      return { ...review, state: "ok", end: last.time.completed ?? last.time.created, changedAfter: [] }
    }
    const files = messages
      .slice(next)
      .flatMap((x) => x.snapshot?.files ?? [])
      .map((f) => (typeof f === "string" ? f : f.file))
    const end = messages[next]
    return {
      ...review,
      state: end.type === "idle" ? (STATE[end.outcome ?? "succeeded"] ?? "ok") : "ok",
      end: end.time.created,
      changedAfter: [...new Set(files)],
    }
  }
  return undefined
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
