// Lista de tareas de la sesión (la que el modelo escribe con la herramienta todowrite). Funciones puras.
// Igual que la sección de serie de opencode: la lista vigente es la de la última llamada a todowrite
// terminada (sin contar lo deshecho con revert). De las llamadas anteriores se saca desde cuándo
// está en curso la tarea actual y cuándo se empezó y acabó la lista.

export type TodoStatus = "pending" | "in_progress" | "completed" | "cancelled"
export type Todo = { content: string; status: TodoStatus }

export type TodoList = {
  todos: Todo[]
  done: number
  cancelled: number
  total: number
  /** Desde cuándo está en curso la tarea actual */
  currentSince?: number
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

  // Desde cuándo la tarea en curso lleva en curso: retrocede mientras siga así
  const current = last.todos.find((t) => t.status === "in_progress")
  let currentSince: number | undefined
  if (current) {
    currentSince = last.at
    for (let i = calls.length - 2; i >= first; i--) {
      if (calls[i].todos.some((t) => t.content === current.content && t.status === "in_progress")) currentSince = calls[i].at
      else break
    }
  }

  const done = last.todos.filter((t) => t.status === "completed").length
  const cancelled = last.todos.filter((t) => t.status === "cancelled").length
  return {
    todos: last.todos,
    done,
    cancelled,
    total: last.todos.length,
    currentSince,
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
 */
export function visibleTodos(todos: readonly Todo[], max = MAX_TODOS): TodoView {
  if (todos.length <= max) return { hiddenDone: 0, shown: [...todos], hiddenPending: 0 }
  const focus = Math.max(
    0,
    todos.findIndex((t) => t.status === "in_progress") !== -1
      ? todos.findIndex((t) => t.status === "in_progress")
      : todos.findIndex((t) => t.status === "pending"),
  )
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
