/** @jsxImportSource @opentui/solid */
// Límites de uso del proveedor, como /usage de Claude Code: % usado, barra y hora de reinicio.
// Por ahora solo los da la suscripción de Claude (Claude Agent); el nombre es general para cuando haya más.

import { Show } from "solid-js"
import { ago, atTime, until } from "../../lib/format"
import { fresh, windowText, type Window } from "../../lib/limits"
import type { Snapshot } from "../../data/snapshot"
import { Bar, Note, Row, Title, now, settings, theme, type BarStyle, ink } from "../parts"
import { levelColor } from "../style"

/** Grosor de la barra (menú Panel settings → Límites de uso) */
const barStyle = () => settings().current().values.limits.bar
/** Reinicio (menú → Límites de uso → Reinicio): lo que falta o la hora */
const resetText = (ms: number) => (settings().current().values.limits.reset === "at" ? atTime(ms, now()) : until(ms, now()))

const WindowView = (props: { label: string; w?: Window }) => {
  const color = () => levelColor(theme(), props.w?.pct ?? 0)
  return (
    <box flexDirection="column">
      <Row label={props.label} value={windowText(props.w)} color={props.w ? color() : undefined} />
      {props.w?.pct !== undefined && barStyle() !== "hidden" ? (
        <Bar pct={props.w.pct} color={color()} style={barStyle() as BarStyle} />
      ) : null}
      {props.w?.resetsAt ? <Note>{`se reinicia ${resetText(props.w.resetsAt)}`}</Note> : null}
    </box>
  )
}

export const Limits = (props: { s: Snapshot }) => {
  // Con el reloj: si la ventana se reinicia en reposo, vuelve a 0 sin esperar a otra respuesta
  const l = () => ({ ...props.s.limits, five: fresh(props.s.limits.five, now()), week: fresh(props.s.limits.week, now()) })
  /** Qué límites se ven (menú → Límites de uso): los dos, solo el de 5 h o solo el de la semana */
  const which = () => settings().current().values.limits.windows
  /** «activo» se ve siempre: se está cobrando. Lo demás, solo con la opción encendida (menú → Límites de uso → Uso extra) */
  const extra = () =>
    l().five?.overage || l().week?.overage ? "activo" : settings().current().values.limits.extra === "shown" ? l().extra : undefined
  const extraColor = () => {
    const c = theme().text.feedback
    return extra() === "activo" ? ink(c.warning.base) : extra() === "disponible" ? ink(c.success.base) : theme().text.muted
  }
  return (
    <box flexDirection="column">
      <Title label="Límites de uso" right={l().at ? `hace ${ago(l().at!, now())}` : undefined} />
      {!l().five && !l().week ? (
        <Note>Sin datos todavía: llegan con cada respuesta de Claude</Note>
      ) : (
        <box flexDirection="column">
          <Show when={which() !== "week"}>
            <WindowView label="Sesión (5 h)" w={l().five} />
          </Show>
          <Show when={which() !== "five"}>
            <WindowView label="Semana" w={l().week} />
          </Show>
          <Show when={extra()}>
            <Row label="Uso extra" value={extra()!} color={extraColor()} />
          </Show>
        </box>
      )}
    </box>
  )
}
