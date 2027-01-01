/** @jsxImportSource @opentui/solid */
// Tareas: la lista que se hace el modelo con todowrite. Barra de progreso (hechas, en curso,
// canceladas, pendientes), la tarea en curso resaltada, las hechas y canceladas tachadas.
// Las listas largas se recortan sin perder de vista la que está en curso (o se despliegan, o van
// enteras: Panel settings › Tareas › Lista larga); las hechas siguen a la vista de serie. Al terminar todas
// queda una línea de resumen un rato (Panel settings › Tareas › Cuánto se queda a la vista) y luego la sección se quita.

import { createSignal, For, onCleanup } from "solid-js"
import {
  finishedText,
  hiddenText,
  todoBar,
  todosTitle,
  todosVisible,
  visibleTodos,
  MAX_TODOS,
  type Todo,
} from "../../lib/todos"
import type { Snapshot } from "../../data/snapshot"
import { SegmentBar, Title, settings, theme, type BarStyle, ink } from "../parts"
import { WIDTH } from "../style"

/** Hay lista que enseñar (las terminadas, solo un rato) */
export const hasTodos = (s: Snapshot) => todosVisible(s.todos, Date.now(), settings().current().values.todos.keep)

/** Barra en cuatro tramos: hechas · en curso · canceladas · pendientes */
const TodoBar = (props: { todos: readonly Todo[]; style: BarStyle }) => {
  const seg = () => todoBar(props.todos, WIDTH)
  return (
    <SegmentBar
      parts={[
        { cells: seg().done, color: ink(theme().text.feedback.success.base) },
        { cells: seg().doing, color: ink(theme().text.feedback.info.base) },
        { cells: seg().cancelled, color: ink(theme().text.feedback.warning.base) },
      ]}
      free={seg().rest}
      style={props.style}
    />
  )
}

/** Opciones de la sección (menú Panel settings → Tareas) */
const opts = () => settings().current().values.todos
const barStyle = () => opts().bar

/** Clave con la que se recuerda si la lista desplegable está abierta */
const OPEN_KEY = "todos.list"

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
      ? ink(theme().text.feedback.info.base)
      : t().status === "completed"
        ? ink(theme().text.feedback.success.base)
        : t().status === "cancelled"
          ? ink(theme().text.feedback.warning.base)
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
  const visible = () => todosVisible(l(), now(), settings().current().values.todos.keep)
  const all = () => l()?.todos ?? []
  // Desplegable: se abre con un clic en «más» y se cierra con «▾ menos»
  const toggle = () => opts().long === "toggle"
  const open = () => opts().long === "full" || (toggle() && settings().isOpen(OPEN_KEY))
  const view = () =>
    open() ? { hiddenDone: 0, shown: all(), hiddenPending: 0 } : visibleTodos(all(), MAX_TODOS, opts().done !== "hidden")
  const flip = () => settings().toggleOpen(OPEN_KEY)
  /** Fila de resumen: en desplegable lleva ▸ y se puede pulsar */
  const Hidden = (props: { todos: readonly Todo[] }) => (
    <text fg={toggle() ? ink(theme().text.feedback.info.base) : theme().text.faint} onMouseUp={() => toggle() && flip()}>
      {`${toggle() ? "▸ " : "  "}${hiddenText(props.todos)}`}
    </text>
  )
  const title = () => todosTitle(l()!)

  // La condición va dentro del JSX para que se reevalúe con cada tic del reloj
  return (
    <box flexDirection="column">
      {visible() ? (
        <box flexDirection="column">
          <Title
            label="Tareas"
            right={title().text}
            rightColor={title().allDone ? ink(theme().text.feedback.success.base) : undefined}
          />
          {barStyle() !== "hidden" ? <TodoBar todos={l()!.todos} style={barStyle() as BarStyle} /> : null}
          {l()!.finished ? (
            <text fg={theme().text.faint}>
              {`  └ ${finishedText(l()!, now())}`}
            </text>
          ) : (
            <box flexDirection="column">
              {view().hiddenDone ? <Hidden todos={all().slice(0, view().hiddenDone)} /> : null}
              <For each={view().shown}>{(todo) => <TodoLine todo={todo} />}</For>
              {view().hiddenPending ? <Hidden todos={all().slice(all().length - view().hiddenPending)} /> : null}
              {toggle() && open() && all().length > MAX_TODOS ? (
                <text fg={ink(theme().text.feedback.info.base)} onMouseUp={flip}>
                  ▾ menos
                </text>
              ) : null}
            </box>
          )}
        </box>
      ) : null}
    </box>
  )
}
