/** @jsxImportSource @opentui/solid */
// Tareas: la lista que se hace el modelo con todowrite. Barra de progreso (hechas, en curso,
// canceladas, pendientes), la tarea en curso resaltada con su tiempo, las hechas tachadas.
// Las listas largas se recortan sin perder de vista la que está en curso. Al terminar todas
// queda una línea de resumen durante unos minutos y luego la sección se quita.

import { createSignal, For, onCleanup } from "solid-js"
import { ago, duration } from "../../lib/format"
import { TODOS_DONE_MS, visibleTodos, type Todo } from "../../lib/todos"
import type { Snapshot } from "../../data/snapshot"
import { Title, theme } from "../parts"
import { WIDTH } from "../style"

// Tachado de opentui (STRIKETHROUGH de TextAttributes); en número para no depender de @opentui/core
const STRIKETHROUGH = 128

const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, Math.max(1, max - 1))}…` : s)

/** Hay lista que enseñar (las terminadas solo unos minutos) */
export const hasTodos = (s: Snapshot) => !!s.todos && (!s.todos.finished || Date.now() - s.todos.updated < TODOS_DONE_MS)

/** Barra en cuatro tramos: hechas · en curso · canceladas · pendientes */
const TodoBar = (props: { todos: readonly Todo[] }) => {
  const seg = () => {
    const n = props.todos.length || 1
    const count = (st: Todo["status"]) => props.todos.filter((t) => t.status === st).length
    const cells = (k: number) => Math.round((k / n) * WIDTH)
    const done = cells(count("completed"))
    const doing = Math.min(WIDTH - done, cells(count("in_progress")))
    const cancelled = Math.min(WIDTH - done - doing, cells(count("cancelled")))
    return { done, doing, cancelled, rest: Math.max(0, WIDTH - done - doing - cancelled) }
  }
  return (
    <text>
      <span style={{ fg: theme().text.feedback.success.base }}>{"█".repeat(seg().done)}</span>
      <span style={{ fg: theme().text.feedback.info.base }}>{"█".repeat(seg().doing)}</span>
      <span style={{ fg: theme().text.feedback.warning.base }}>{"█".repeat(seg().cancelled)}</span>
      <span style={{ bg: theme().background.raised.high }}>{" ".repeat(seg().rest)}</span>
    </text>
  )
}

const TodoLine = (props: { todo: Todo; since?: number; now: number }) => {
  const t = () => props.todo
  return t().status === "in_progress" ? (
    <box flexDirection="row" justifyContent="space-between">
      <text>
        <span style={{ fg: theme().text.feedback.info.base }}>▸ </span>
        <span style={{ fg: theme().text.base }}>{clip(t().content, WIDTH - 11)}</span>
      </text>
      {props.since ? (
        <text fg={theme().text.feedback.info.base}>↻ {duration(Math.max(0, (props.now - props.since) / 1000))}</text>
      ) : null}
    </box>
  ) : (
    <text>
      <span
        style={{
          fg:
            t().status === "completed"
              ? theme().text.feedback.success.base
              : t().status === "cancelled"
                ? theme().text.feedback.warning.base
                : theme().text.muted,
        }}
      >
        {t().status === "completed" ? "✓ " : t().status === "cancelled" ? "■ " : "○ "}
      </span>
      <span
        style={{
          fg: theme().text.muted,
          attributes: t().status === "completed" || t().status === "cancelled" ? STRIKETHROUGH : undefined,
        }}
      >
        {clip(t().content, WIDTH - 2)}
      </span>
    </text>
  )
}

export const Todos = (props: { s: Snapshot }) => {
  // Reloj de 1 s para el tiempo de la tarea en curso y para quitar la lista terminada
  const [now, setNow] = createSignal(Date.now())
  const timer = setInterval(() => setNow(Date.now()), 1000)
  onCleanup(() => clearInterval(timer))

  const l = () => props.s.todos
  const visible = () => !!l() && (!l()!.finished || now() - l()!.updated < TODOS_DONE_MS)
  const view = () => visibleTodos(l()?.todos ?? [])
  const right = () => {
    const x = l()!
    if (x.finished && !x.cancelled) return `${x.done} de ${x.total} ✓`
    const pct = Math.round((x.done / x.total) * 100)
    return `${x.done} de ${x.total} · ${x.cancelled ? `■ ${x.cancelled}` : `${pct}%`}`
  }

  // La condición va dentro del JSX para que se reevalúe con cada tic del reloj
  return (
    <box flexDirection="column">
      {visible() ? (
        <box flexDirection="column">
          <Title
            label="Tareas"
            right={right()}
            rightColor={l()!.finished && !l()!.cancelled ? theme().text.feedback.success.base : undefined}
          />
          <TodoBar todos={l()!.todos} />
          {l()!.finished ? (
            <text fg={theme().text.faint}>
              {`  └ terminada hace ${ago(l()!.updated, now())} · ${duration(Math.max(0, (l()!.updated - l()!.started) / 1000))}`}
            </text>
          ) : (
            <box flexDirection="column">
              {view().hiddenDone ? (
                <text fg={theme().text.faint}>{`  ✓ ${view().hiddenDone} ${view().hiddenDone === 1 ? "hecha" : "hechas"} más`}</text>
              ) : null}
              <For each={view().shown}>{(todo) => <TodoLine todo={todo} since={l()!.currentSince} now={now()} />}</For>
              {view().hiddenPending ? (
                <text fg={theme().text.faint}>
                  {`  ○ ${view().hiddenPending} ${view().hiddenPending === 1 ? "pendiente" : "pendientes"} más`}
                </text>
              ) : null}
            </box>
          )}
        </box>
      ) : null}
    </box>
  )
}
