/** @jsxImportSource @opentui/solid */
// Tareas en segundo plano: subagentes, shells, codemode… Lo que lanza un subagente va dentro de él:
// lo que sigue corriendo, sangrado; lo terminado, resumido en una línea. Las tareas principales
// terminadas se quedan un rato (ajuste Terminadas: 1 o 5 minutos, o nada) con ✓ / ✗ / ■ y su resumen. Sin nada que enseñar, no se pinta.

import { createSignal, For, onCleanup } from "solid-js"
import { clip, plural, wrapLines } from "../../lib/format"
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
import { Pieces, Title, settings, theme, ink } from "../parts"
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
    ? ink(theme().text.feedback.success.base)
    : state === "error"
      ? ink(theme().text.feedback.error.base)
      : ink(theme().text.feedback.warning.base)

/** Hay algo que enseñar ahora mismo (lo usa el panel para no montar la sección sin datos) */
export const hasJobs = (s: Snapshot) => hasJobRows(s.jobs.running, s.jobs.finished, Date.now(), keepMs())

/** Cuánto se quedan las terminadas (menú Panel settings → En segundo plano → Terminadas) */
const keepMs = () => keepMsOf(settings().current().values.background.keep)
/** Textos largos enteros (menú → En segundo plano → Textos largos); de serie, recortados a una línea */
const full = () => settings().current().values.background.text === "full"
/** Lo que está haciendo cambia a cada momento: con textos enteros, hasta 2 líneas para que la sección no baile */
const DOING_LINES = 2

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
  const color = () => (KIND_COLOR[n().kind] ? ink(KIND_COLOR[n().kind]!) : theme().text.base)
  const lead = () => pad(props.depth)
  const icon = () => (n().running ? "◉" : ICON[n().state as Exclude<JobState, "running">])
  // Lo de la derecha manda: el nombre ocupa lo que quede en la fila (y, con textos enteros, sigue abajo).
  // Mientras corre, a la derecha va también cuántas herramientas lleva: "3 herram. · ↻ 34s"
  const state = () => stateText(n(), props.now)
  const tools = () => (n().running && n().activity?.tools ? `${n().activity!.tools} herram.` : "")
  const right = () => (tools() ? `${tools()} · ${state()}` : state())
  const head = () => `${lead()}${icon()} `
  const nameLines = () =>
    wrapLines(n().name, WIDTH - head().length - right().length - 1, WIDTH - head().length, full() ? Infinity : 1)
  // Encargo y lo que está haciendo: sangrados tras "  └ " / "  ⟳ "
  const detailLines = () => wrapLines(n().detail ?? "", WIDTH - 4, WIDTH - 4, full() ? Infinity : 1)
  const doingLines = () => {
    const w = WIDTH - lead().length - 4
    return wrapLines(n().activity?.doing ?? "", w, w, full() ? DOING_LINES : 1)
  }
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
            {nameLines()[0] ?? ""}
          </span>
        </text>
        <text>
          {tools() ? <span style={{ fg: theme().text.faint }}>{`${tools()} · `}</span> : null}
          <span style={{ fg: n().running ? color() : theme().text.faint }}>{state()}</span>
        </text>
      </box>
      <For each={nameLines().slice(1)}>
        {(l) => (
          <text fg={n().running && props.depth === 0 ? theme().text.base : theme().text.muted}>{`${" ".repeat(head().length)}${l}`}</text>
        )}
      </For>

      {/* Encargo (solo las principales que corren, para no repetir en cada nivel) */}
      {n().running && props.depth === 0 && n().detail ? (
        <For each={detailLines()}>{(l, i) => <text fg={theme().text.faint}>{`${i() === 0 ? "  └ " : "    "}${l}`}</text>}</For>
      ) : null}

      {/* En qué anda un subagente (cuántas herramientas lleva va arriba, junto al tiempo) */}
      {n().running && n().activity ? (
        <For each={doingLines()}>
          {(l, i) => (
            <text>
              <span style={{ fg: color() }}>{i() === 0 ? `${lead()}  ⟳ ` : `${lead()}    `}</span>
              <span style={{ fg: theme().text.muted }}>{l}</span>
            </text>
          )}
        </For>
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
