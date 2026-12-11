/** @jsxImportSource @opentui/solid */
// Tareas: la lista que se hace el modelo con todowrite. Barra de progreso (hechas, en curso,
// canceladas, pendientes), la tarea en curso resaltada con su tiempo, las hechas tachadas.
// Las listas largas se recortan sin perder de vista la que está en curso. Al terminar todas
// queda una línea de resumen durante unos minutos y luego la sección se quita.

import { createSignal, For, onCleanup } from "solid-js"
import { clip, duration } from "../../lib/format"
import {
  finishedText,
  hiddenDoneText,
  hiddenPendingText,
  todoBar,
  todosTitle,
  todosVisible,
  visibleTodos,
  type Todo,
} from "../../lib/todos"
import type { Snapshot } from "../../data/snapshot"
import { Title, theme } from "../parts"
import { WIDTH } from "../style"

// Tachado de opentui (STRIKETHROUGH de TextAttributes); en número para no depender de @opentui/core
const STRIKETHROUGH = 128

/** Hay lista que enseñar (las terminadas solo unos minutos) */
export const hasTodos = (s: Snapshot) => todosVisible(s.todos, Date.now())

/** Barra en cuatro tramos: hechas · en curso · canceladas · pendientes */
const TodoBar = (props: { todos: readonly Todo[] }) => {
  const seg = () => todoBar(props.todos, WIDTH)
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
  const visible = () => todosVisible(l(), now())
  const view = () => visibleTodos(l()?.todos ?? [])
  const title = () => todosTitle(l()!)

  // La condición va dentro del JSX para que se reevalúe con cada tic del reloj
  return (
    <box flexDirection="column">
      {visible() ? (
        <box flexDirection="column">
          <Title
            label="Tareas"
            right={title().text}
            rightColor={title().allDone ? theme().text.feedback.success.base : undefined}
          />
          <TodoBar todos={l()!.todos} />
          {l()!.finished ? (
            <text fg={theme().text.faint}>
              {`  └ ${finishedText(l()!, now())}`}
            </text>
          ) : (
            <box flexDirection="column">
              {view().hiddenDone ? (
                <text fg={theme().text.faint}>{`  ${hiddenDoneText(view().hiddenDone)}`}</text>
              ) : null}
              <For each={view().shown}>{(todo) => <TodoLine todo={todo} since={l()!.currentSince} now={now()} />}</For>
              {view().hiddenPending ? (
                <text fg={theme().text.faint}>
                  {`  ${hiddenPendingText(view().hiddenPending)}`}
                </text>
              ) : null}
            </box>
          )}
        </box>
      ) : null}
    </box>
  )
}
