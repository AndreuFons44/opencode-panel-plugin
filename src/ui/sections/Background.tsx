/** @jsxImportSource @opentui/solid */
// Tareas en segundo plano: subagentes, shells, codemode… Lo que lanza un subagente va dentro de él:
// lo que sigue corriendo, sangrado; lo terminado, resumido en una línea. Las tareas principales
// terminadas se quedan un minuto con ✓ / ✗ / ■ y su resumen. Sin nada que enseñar, no se pinta.

import { createSignal, For, onCleanup } from "solid-js"
import { ago, duration } from "../../lib/format"
import { countText, hasJobRows, jobTree, summarize, type JobNode, type JobState } from "../../lib/jobs"
import type { Snapshot } from "../../data/snapshot"
import { Title, theme } from "../parts"
import { CATEGORY_COLORS, WIDTH } from "../style"

const KIND_COLOR: Record<string, string> = {
  subagent: CATEGORY_COLORS.agents,
  shell: CATEGORY_COLORS.shell,
  codemode: CATEGORY_COLORS.messages,
}

const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, Math.max(1, max - 1))}…` : s)
const pad = (depth: number) => "  ".repeat(depth)

const ICON: Record<Exclude<JobState, "running">, string> = { ok: "✓", error: "✗", cancelled: "■" }

const stateColor = (state: JobState) =>
  state === "ok"
    ? theme().text.feedback.success.base
    : state === "error"
      ? theme().text.feedback.error.base
      : theme().text.feedback.warning.base

/** Hay algo que enseñar ahora mismo (lo usa el panel para no montar la sección sin datos) */
export const hasJobs = (s: Snapshot) => hasJobRows(s.jobs.running, s.jobs.finished)

/** "✓ 2 comandos · ✗ 1" (lo terminado dentro de un subagente que sigue corriendo) */
const DoneChildren = (props: { nodes: JobNode[]; depth: number }) => {
  const s = () => summarize(props.nodes)
  return (
    <text>
      <span style={{ fg: theme().text.faint }}>{`${pad(props.depth)}✓ ${countText(s())}`}</span>
      {s().errors ? <span style={{ fg: theme().text.feedback.error.base }}>{` · ✗ ${s().errors}`}</span> : null}
      {s().cancelled ? <span style={{ fg: theme().text.feedback.warning.base }}>{` · ■ ${s().cancelled}`}</span> : null}
    </text>
  )
}

/** Una tarea y, dentro, lo que ha lanzado. depth = nivel de sangrado */
const JobLine = (props: { node: JobNode; now: number; depth: number }) => {
  const n = () => props.node
  const color = () => KIND_COLOR[n().kind] ?? theme().text.base
  const lead = () => pad(props.depth)
  const nameMax = () => WIDTH - 12 - props.depth * 2
  const runningKids = () => n().children.filter((c) => c.running)
  const doneKids = () => n().children.filter((c) => !c.running)

  // Resumen de una tarea terminada: "3 comandos · ✗ 1 · 11 herram. · 2m 40s"
  const endSummary = () => {
    const s = summarize(n().children)
    const head = countText(s)
    const time = n().ended ? duration(Math.max(0, (n().ended! - n().started) / 1000)) : ""
    const tools = n().activity?.tools ? `${n().activity!.tools} herram.` : ""
    const marks = (s.errors ? ` · ✗ ${s.errors}` : "") + (s.cancelled ? ` · ■ ${s.cancelled}` : "")
    // Que quepa en una línea: si no, fuera las herramientas
    const fits = `${lead()}  └ ${[head + marks, tools, time].filter(Boolean).join(" · ")}`.length <= WIDTH
    const tail = [fits ? tools : "", time].filter(Boolean)
    return { head, tail: tail.join(" · "), text: head || tail.length, errors: s.errors, cancelled: s.cancelled }
  }

  return (
    <box flexDirection="column">
      <box flexDirection="row" justifyContent="space-between">
        <text>
          <span style={{ fg: n().running ? color() : stateColor(n().state) }}>
            {`${lead()}${n().running ? "◉" : ICON[n().state as Exclude<JobState, "running">]} `}
          </span>
          <span style={{ fg: n().running && props.depth === 0 ? theme().text.base : theme().text.muted }}>
            {clip(n().name, nameMax())}
          </span>
        </text>
        {n().running ? (
          <text fg={color()}>↻ {duration(Math.max(0, (props.now - n().started) / 1000))}</text>
        ) : n().state === "cancelled" ? (
          <text fg={theme().text.faint}>cancelada · {ago(n().ended ?? props.now, props.now)}</text>
        ) : (
          <text fg={theme().text.faint}>hace {ago(n().ended ?? props.now, props.now)}</text>
        )}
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
            <span style={{ fg: theme().text.muted }}>{clip(n().activity!.doing, WIDTH - 16 - props.depth * 2)}</span>
          </text>
          <text fg={theme().text.faint}>{n().activity!.tools ? `${n().activity!.tools} herram.` : ""}</text>
        </box>
      ) : null}

      {/* Lo que le queda, si se ha hecho una lista de tareas */}
      {n().running && n().activity?.todos ? (
        <text fg={theme().text.faint}>
          {`${lead()}  ☐ tareas ${n().activity!.todos!.done}/${n().activity!.todos!.total} · quedan ${n().activity!.todos!.total - n().activity!.todos!.done}`}
        </text>
      ) : null}

      {/* Lo que ha lanzado: corriendo, sangrado; terminado, en una línea */}
      {n().running ? (
        <box flexDirection="column">
          <For each={runningKids()}>{(c) => <JobLine node={c} now={props.now} depth={props.depth + 1} />}</For>
          {doneKids().length ? <DoneChildren nodes={doneKids()} depth={props.depth + 1} /> : null}
        </box>
      ) : endSummary().text ? (
        // "└ 2 comandos · ✗ 1 · 3 herram. · 2m 40s"
        <text>
          <span style={{ fg: theme().text.faint }}>{`${lead()}  └ ${endSummary().head}`}</span>
          {endSummary().errors ? (
            <span style={{ fg: theme().text.feedback.error.base }}>{`${endSummary().head ? " · " : ""}✗ ${endSummary().errors}`}</span>
          ) : null}
          {endSummary().cancelled ? (
            <span style={{ fg: theme().text.feedback.warning.base }}>{` · ■ ${endSummary().cancelled}`}</span>
          ) : null}
          <span style={{ fg: theme().text.faint }}>
            {endSummary().tail ? `${endSummary().head ? " · " : ""}${endSummary().tail}` : ""}
          </span>
        </text>
      ) : null}
    </box>
  )
}

export const Background = (props: { s: Snapshot }) => {
  // Reloj de 1 s: mueve los contadores y quita las terminadas al pasar el minuto
  const [now, setNow] = createSignal(Date.now())
  const timer = setInterval(() => setNow(Date.now()), 1000)
  onCleanup(() => clearInterval(timer))

  const tree = () => jobTree(props.s.jobs.running, props.s.jobs.finished, now())
  const active = () => tree().filter((n) => n.running).length

  // El panel solo decide al cambiar los datos: cuando caducan las terminadas, la sección se vacía sola.
  // La condición va dentro del JSX para que se reevalúe con cada tic del reloj.
  return (
    <box flexDirection="column">
      {tree().length ? (
        <box flexDirection="column">
          <Title label="En segundo plano" right={`${active()} ${active() === 1 ? "activa" : "activas"}`} />
          <For each={tree()}>{(node) => <JobLine node={node} now={now()} depth={0} />}</For>
        </box>
      ) : null}
    </box>
  )
}
