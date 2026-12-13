/** @jsxImportSource @opentui/solid */
// Tareas: la lista que se hace el modelo con todowrite. Barra de progreso (hechas, en curso,
// canceladas, pendientes), la tarea en curso resaltada, las hechas y canceladas tachadas.
// Las listas largas se recortan sin perder de vista la que está en curso. Al terminar todas
// queda una línea de resumen durante unos minutos y luego la sección se quita.

import { createSignal, For, onCleanup } from "solid-js"
import {
  finishedText,
  hiddenText,
  todoBar,
  todosTitle,
  todosVisible,
  visibleTodos,
  type Todo,
} from "../../lib/todos"
import type { Snapshot } from "../../data/snapshot"
import { SegmentBar, Title, settings, theme, type BarStyle } from "../parts"
import { WIDTH } from "../style"

/** Hay lista que enseñar (las terminadas solo unos minutos) */
export const hasTodos = (s: Snapshot) => todosVisible(s.todos, Date.now())

/** Barra en cuatro tramos: hechas · en curso · canceladas · pendientes */
const TodoBar = (props: { todos: readonly Todo[]; style: BarStyle }) => {
  const seg = () => todoBar(props.todos, WIDTH)
  return (
    <SegmentBar
      parts={[
        { cells: seg().done, color: theme().text.feedback.success.base },
        { cells: seg().doing, color: theme().text.feedback.info.base },
        { cells: seg().cancelled, color: theme().text.feedback.warning.base },
      ]}
      free={seg().rest}
      style={props.style}
    />
  )
}

/** Grosor de la barra (menú HUD settings → Tareas) */
const barStyle = () => settings().current().values.todos.bar

const ICON: Record<Todo["status"], string> = { in_progress: "▸", completed: "✓", cancelled: "■", pending: "○" }

/**
 * Una tarea, sin recortar: como en la sección de serie de opencode, el texto largo sigue en la
 * línea de abajo, alineado con el texto (el icono va en su propia columna, que no se encoge).
 * Sin contador: el modelo puede dejar una tarea "en curso" sin estar trabajando en ella.
 */
const TodoLine = (props: { todo: Todo }) => {
  const t = () => props.todo
  const struck = () => t().status === "completed" || t().status === "cancelled"
  const iconColor = () =>
    t().status === "in_progress"
      ? theme().text.feedback.info.base
      : t().status === "completed"
        ? theme().text.feedback.success.base
        : t().status === "cancelled"
          ? theme().text.feedback.warning.base
          : theme().text.muted
  return (
    <box flexDirection="row">
      <text flexShrink={0} fg={iconColor()}>{`${ICON[t().status]} `}</text>
      <text flexGrow={1} flexShrink={1} minWidth={0} wrapMode="word">
        {/* opentui solo tacha si el estilo lleva strikethrough: true (no lee un número de atributos) */}
        <span
          style={{
            fg: t().status === "in_progress" ? theme().text.base : theme().text.muted,
            strikethrough: struck(),
          }}
        >
          {t().content}
        </span>
      </text>
    </box>
  )
}

export const Todos = (props: { s: Snapshot }) => {
  // Reloj de 1 s para quitar la lista terminada a su hora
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
          {barStyle() !== "hidden" ? <TodoBar todos={l()!.todos} style={barStyle() as BarStyle} /> : null}
          {l()!.finished ? (
            <text fg={theme().text.faint}>
              {`  └ ${finishedText(l()!, now())}`}
            </text>
          ) : (
            <box flexDirection="column">
              {view().hiddenDone ? (
                <text fg={theme().text.faint}>{`  ${hiddenText(l()!.todos.slice(0, view().hiddenDone))}`}</text>
              ) : null}
              <For each={view().shown}>{(todo) => <TodoLine todo={todo} />}</For>
              {view().hiddenPending ? (
                <text fg={theme().text.faint}>
                  {`  ${hiddenText(l()!.todos.slice(l()!.todos.length - view().hiddenPending))}`}
                </text>
              ) : null}
            </box>
          )}
        </box>
      ) : null}
    </box>
  )
}
