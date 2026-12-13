// Lista de tareas de la sesión (la que el modelo escribe con la herramienta todowrite). Funciones puras.
// Igual que la sección de serie de opencode: la lista vigente es la de la última llamada a todowrite
// terminada (sin contar lo deshecho con revert). De las llamadas anteriores se saca desde cuándo
// está en curso la tarea actual y cuándo se empezó y acabó la lista.

import { ago, duration, plural } from "./format.ts"
export type TodoStatus = "pending" | "in_progress" | "completed" | "cancelled"
export type Todo = { content: string; status: TodoStatus }

export type TodoList = {
  todos: Todo[]
  done: number
  cancelled: number
  total: number
  /** Primera llamada de esta lista y la última (para "terminada hace X · duró Y") */
  started: number
  updated: number
  /** Todas hechas o canceladas */
  finished: boolean
}

type Part = { type: string; name?: string; state?: { status?: string; input?: Record<string, unknown> }; time?: { completed?: number; created?: number } }
type Msg = { id?: string; type: string; time: { created: number }; content?: readonly Part[] }

const STATUSES = new Set<TodoStatus>(["pending", "in_progress", "completed", "cancelled"])

function parse(raw: unknown): Todo[] | undefined {
  if (!Array.isArray(raw)) return undefined
  return raw
    .map((t) => t as { content?: unknown; status?: unknown })
    .filter((t) => typeof t?.content === "string" && t.content)
    .map((t) => ({
      content: t.content as string,
      status: STATUSES.has(t.status as TodoStatus) ? (t.status as TodoStatus) : "pending",
    }))
}

export function todoList(messages: readonly Msg[], revertMessageID?: string): TodoList | undefined {
  const cut = revertMessageID ? messages.findIndex((m) => m.id === revertMessageID) : -1
  const calls: { todos: Todo[]; at: number }[] = []
  for (const m of cut === -1 ? messages : messages.slice(0, cut)) {
    if (m.type !== "assistant") continue
    for (const p of m.content ?? []) {
      if (p.type !== "tool" || p.name !== "todowrite" || p.state?.status !== "completed") continue
      const todos = parse(p.state.input?.todos)
      if (todos) calls.push({ todos, at: p.time?.completed ?? p.time?.created ?? m.time.created })
    }
  }
  const last = calls[calls.length - 1]
  if (!last || !last.todos.length) return undefined

  // La lista "empieza" en la última llamada que no comparte ninguna tarea con la anterior
  const names = (t: Todo[]) => new Set(t.map((x) => x.content))
  let first = calls.length - 1
  while (first > 0) {
    const prev = names(calls[first - 1].todos)
    if (!calls[first].todos.some((t) => prev.has(t.content))) break
    first--
  }

  const done = last.todos.filter((t) => t.status === "completed").length
  const cancelled = last.todos.filter((t) => t.status === "cancelled").length
  return {
    todos: last.todos,
    done,
    cancelled,
    total: last.todos.length,
    started: calls[first].at,
    updated: last.at,
    finished: done + cancelled === last.todos.length,
  }
}

/** Cuántas filas se enseñan como mucho; el resto se resume */
export const MAX_TODOS = 6

export type TodoView = { hiddenDone: number; shown: Todo[]; hiddenPending: number }

/**
 * Recorta una lista larga: quita las hechas más antiguas y las últimas pendientes,
 * dejando siempre a la vista la tarea en curso.
 * keepDone: las de antes de la tarea en curso no se quitan (solo se recortan las del final); entonces
 * la lista puede pasar de `max` filas, pero enseña siempre la tarea en curso y dos más tras ella.
 */
export function visibleTodos(todos: readonly Todo[], max = MAX_TODOS, keepDone = false): TodoView {
  if (todos.length <= max) return { hiddenDone: 0, shown: [...todos], hiddenPending: 0 }
  const focus = Math.max(
    0,
    todos.findIndex((t) => t.status === "in_progress") !== -1
      ? todos.findIndex((t) => t.status === "in_progress")
      : todos.findIndex((t) => t.status === "pending"),
  )
  if (keepDone) {
    // Todo hasta la tarea en curso, y lo que quepa detrás (al menos dos); una fila va al resumen
    let end = Math.max(max - 1, focus + 3)
    // Si solo quedaría una, se enseña en vez de su resumen
    if (end >= todos.length - 1) end = todos.length
    return { hiddenDone: 0, shown: todos.slice(0, end), hiddenPending: todos.length - end }
  }
  // Una fila se gasta en cada resumen; se reparte con una hecha antes del foco si la hay
  let start = Math.max(0, focus - 1)
  let end = start + max
  if (start > 0) end-- // fila "✓ N hechas más"
  if (end < todos.length) end-- // fila "○ N pendientes más"
  if (end > todos.length) {
    end = todos.length
    start = Math.max(0, end - (max - 1))
  }
  const shown = todos.slice(start, end)
  return {
    hiddenDone: todos.slice(0, start).length,
    shown,
    hiddenPending: todos.length - end,
  }
}

/** Cuánto se sigue enseñando una lista terminada */
export const TODOS_DONE_MS = 5 * 60_000

// ---------- lo que pinta la sección Tareas ----------

/** Si la sección se enseña: hay lista y no está terminada, o terminó hace menos de TODOS_DONE_MS */
export const todosVisible = (l: TodoList | undefined, now: number) => !!l && (!l.finished || now - l.updated < TODOS_DONE_MS)

/**
 * Celdas de la barra en cuatro tramos: hechas · en curso · canceladas · pendientes (suman `width`).
 * Se redondea dónde acaba cada tramo, no cada tramo por separado: así los errores no se acumulan
 * y un tramo vacío (p. ej. sin pendientes) nunca se queda con una celda.
 */
export function todoBar(todos: readonly Todo[], width: number) {
  if (!todos.length) return { done: 0, doing: 0, cancelled: 0, rest: width }
  const count = (st: TodoStatus) => todos.filter((t) => t.status === st).length
  const edge = (k: number) => Math.round((k / todos.length) * width)
  const a = edge(count("completed"))
  const b = edge(count("completed") + count("in_progress"))
  const c = edge(count("completed") + count("in_progress") + count("cancelled"))
  return { done: a, doing: b - a, cancelled: c - b, rest: width - c }
}

/** Título de la derecha: "2 de 5 · 40%", "1 de 4 · ■ 1" o "4 de 4 ✓" (allDone: todo hecho sin cancelar) */
export function todosTitle(l: TodoList) {
  const allDone = l.finished && !l.cancelled
  if (allDone) return { text: `${l.done} de ${l.total} ✓`, allDone }
  const pct = Math.round((l.done / l.total) * 100)
  return { text: `${l.done} de ${l.total} · ${l.cancelled ? `■ ${l.cancelled}` : `${pct}%`}`, allDone }
}

/** "terminada hace 16s · 51s" */
export const finishedText = (l: TodoList, now: number) =>
  `terminada hace ${ago(l.updated, now)} · ${duration(Math.max(0, (l.updated - l.started) / 1000))}`

/** "✓ 6 hechas más" / "○ 2 pendientes más" */
export const hiddenDoneText = (n: number) => `✓ ${plural(n, "hecha", "hechas")} más`
export const hiddenPendingText = (n: number) => `○ ${plural(n, "pendiente", "pendientes")} más`

/**
 * Resumen de unas tareas ocultas según lo que son: "✓ N hechas más" si todas están hechas,
 * "○ N pendientes más" si todas pendientes, y "N más" si se mezclan (el modelo no siempre va en orden).
 */
export function hiddenText(todos: readonly Todo[]): string {
  if (todos.every((t) => t.status === "completed")) return hiddenDoneText(todos.length)
  if (todos.every((t) => t.status === "pending")) return hiddenPendingText(todos.length)
  return `… ${todos.length} más`
}
