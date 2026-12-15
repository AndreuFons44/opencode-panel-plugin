/** @jsxImportSource @opentui/solid */
// Tareas en segundo plano: subagentes, shells, codemode… Lo que lanza un subagente va dentro de él:
// lo que sigue corriendo, sangrado; lo terminado, resumido en una línea. Las tareas principales
// terminadas se quedan un rato (ajuste Terminadas: 1 o 5 minutos, o nada) con ✓ / ✗ / ■ y su resumen. Sin nada que enseñar, no se pinta.

import { createSignal, For, onCleanup } from "solid-js"
import { clip, fit, plural } from "../../lib/format"
import {
  doneChildren,
  endSummary,
  hasJobRows,
  inlineDuration,
  jobTree,
  keepMsOf,
  stateText,
  todosLeftText,
  type JobNode,
  type JobState,
} from "../../lib/jobs"
import type { Snapshot } from "../../data/snapshot"
import { Pieces, Title, settings, theme } from "../parts"
import { CATEGORY_COLORS, WIDTH } from "../style"

const KIND_COLOR: Record<string, string> = {
  subagent: CATEGORY_COLORS.agents,
  shell: CATEGORY_COLORS.shell,
  codemode: CATEGORY_COLORS.messages,
}

const pad = (depth: number) => "  ".repeat(depth)

const ICON: Record<Exclude<JobState, "running">, string> = { ok: "✓", error: "✗", cancelled: "■" }

const stateColor = (state: JobState) =>
  state === "ok"
    ? theme().text.feedback.success.base
    : state === "error"
      ? theme().text.feedback.error.base
      : theme().text.feedback.warning.base

/** Hay algo que enseñar ahora mismo (lo usa el panel para no montar la sección sin datos) */
export const hasJobs = (s: Snapshot) => hasJobRows(s.jobs.running, s.jobs.finished, Date.now(), keepMs())

/** Cuánto se quedan las terminadas (menú Panel settings → En segundo plano → Terminadas) */
const keepMs = () => keepMsOf(settings().current().values.background.keep)

/**
 * Resúmenes desplegados («▸ 2 comandos · 7s» → cada cosa que lanzó), por id de tarea. Solo mientras
 * opencode está abierto: las tareas terminadas desaparecen solas y sus ids no vuelven
 */
const [unfolded, setUnfolded] = createSignal<ReadonlySet<string>>(new Set())
const toggleUnfold = (id: string) =>
  setUnfolded((s) => {
    const next = new Set(s)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })

/** Una tarea y, dentro, lo que ha lanzado. depth = nivel de sangrado */
const JobLine = (props: { node: JobNode; now: number; depth: number }) => {
  const n = () => props.node
  const color = () => KIND_COLOR[n().kind] ?? theme().text.base
  const lead = () => pad(props.depth)
  const icon = () => (n().running ? "◉" : ICON[n().state as Exclude<JobState, "running">])
  // Lo de la derecha manda: el nombre se recorta a lo que quede en la fila
  const right = () => stateText(n(), props.now)
  const tools = () => (n().activity?.tools ? `${n().activity!.tools} herram.` : "")
  const runningKids = () => n().children.filter((c) => c.running)
  const doneKids = () => n().children.filter((c) => !c.running)

  // Resumen de una tarea terminada ("3 comandos · ✗ 1 · 11 herram. · 2m 40s"), a lo que quepa tras "  └ "
  const summary = () => endSummary(n(), WIDTH - lead().length - 4)
  // Con algo dentro, el resumen se despliega: ▸ para ver cada cosa que lanzó, ▾ para volver
  const open = () => unfolded().has(n().id)
  const flip = () => toggleUnfold(n().id)

  return (
    <box flexDirection="column">
      <box flexDirection="row" justifyContent="space-between">
        <text>
          <span style={{ fg: n().running ? color() : stateColor(n().state) }}>
            {`${lead()}${icon()} `}
          </span>
          <span style={{ fg: n().running && props.depth === 0 ? theme().text.base : theme().text.muted }}>
            {fit(n().name, WIDTH, `${lead()}${icon()} `, right())}
          </span>
        </text>
        <text fg={n().running ? color() : theme().text.faint}>{right()}</text>
      </box>

      {/* Encargo (solo las principales que corren, para no repetir en cada nivel) */}
      {n().running && props.depth === 0 && n().detail ? (
        <text fg={theme().text.faint}>{`  └ ${clip(n().detail!, WIDTH - 4)}`}</text>
      ) : null}

      {/* En qué anda un subagente y cuántas herramientas lleva */}
      {n().running && n().activity ? (
        <box flexDirection="row" justifyContent="space-between">
          <text>
            <span style={{ fg: color() }}>{`${lead()}  ⟳ `}</span>
            <span style={{ fg: theme().text.muted }}>{fit(n().activity!.doing, WIDTH, `${lead()}  ⟳ `, tools())}</span>
          </text>
          <text fg={theme().text.faint}>{tools()}</text>
        </box>
      ) : null}

      {/* Lo que le queda, si se ha hecho una lista de tareas */}
      {n().running && n().activity?.todos ? (
        <text fg={theme().text.faint}>
          {clip(`${lead()}  ${todosLeftText(n().activity!.todos!)}`, WIDTH)}
        </text>
      ) : null}

      {/* Lo que ha lanzado: corriendo, sangrado; terminado, en una línea */}
      {n().running ? (
        <box flexDirection="column">
          <For each={runningKids()}>{(c) => <JobLine node={c} now={props.now} depth={props.depth + 1} />}</For>
          {doneKids().length ? (
            <box flexDirection="column">
              <Pieces lead={pad(props.depth + 1)} arrow={open() ? "▾" : "▸"} onToggle={flip} pieces={doneChildren(doneKids())} />
              {open() ? <For each={doneKids()}>{(c) => <JobLine node={c} now={props.now} depth={props.depth + 1} />}</For> : null}
            </box>
          ) : null}
        </box>
      ) : !inlineDuration(n()) && summary().length ? (
        n().children.length ? (
          <box flexDirection="column">
            <Pieces lead={`${lead()}  `} arrow={open() ? "▾" : "▸"} onToggle={flip} pieces={summary()} />
            {open() ? <For each={n().children}>{(c) => <JobLine node={c} now={props.now} depth={props.depth + 1} />}</For> : null}
          </box>
        ) : (
          <Pieces lead={`${lead()}  └ `} pieces={summary()} />
        )
      ) : null}
    </box>
  )
}

export const Background = (props: { s: Snapshot }) => {
  // Reloj de 1 s: mueve los contadores y quita las terminadas cuando pasa su tiempo
  const [now, setNow] = createSignal(Date.now())
  const timer = setInterval(() => setNow(Date.now()), 1000)
  onCleanup(() => clearInterval(timer))

  const tree = () => jobTree(props.s.jobs.running, props.s.jobs.finished, now(), keepMs())
  const active = () => tree().filter((n) => n.running).length

  // El panel solo decide al cambiar los datos: cuando caducan las terminadas, la sección se vacía sola.
  // La condición va dentro del JSX para que se reevalúe con cada tic del reloj.
  return (
    <box flexDirection="column">
      {tree().length ? (
        <box flexDirection="column">
          <Title label="En segundo plano" right={plural(active(), "activa", "activas")} />
          <For each={tree()}>{(node) => <JobLine node={node} now={now()} depth={0} />}</For>
        </box>
      ) : null}
    </box>
  )
}
