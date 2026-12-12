/** @jsxImportSource @opentui/solid */
// Límites de la suscripción de Claude, como /usage de Claude Code: % usado, barra y hora de reinicio.

import { ago, until } from "../../lib/format"
import { windowBarPct, windowText, type Window } from "../../lib/limits"
import type { Snapshot } from "../../data/snapshot"
import { Bar, Note, Row, Title, settings, theme, type BarStyle } from "../parts"
import { levelColor } from "../style"

/** Grosor de la barra (menú HUD settings → Límites de Claude) */
const barStyle = () => settings().current().values.limits.bar

const WindowView = (props: { label: string; w?: Window }) => {
  const color = () =>
    props.w?.rejected ? theme().text.feedback.error.base : levelColor(theme(), props.w?.pct ?? 0)
  return (
    <box flexDirection="column">
      <Row label={props.label} value={windowText(props.w)} color={props.w ? color() : undefined} />
      {props.w?.pct !== undefined && barStyle() !== "hidden" ? (
        <Bar pct={windowBarPct(props.w)} color={color()} style={barStyle() as BarStyle} />
      ) : null}
      {props.w?.resetsAt ? <Note>{`se reinicia ${until(props.w.resetsAt)}`}</Note> : null}
    </box>
  )
}

export const Limits = (props: { s: Snapshot }) => {
  const l = () => props.s.limits
  const overage = () => l().five?.overage || l().week?.overage
  return (
    <box flexDirection="column">
      <Title label="Límites de Claude" right={l().at ? `hace ${ago(l().at!)}` : undefined} />
      {!l().five && !l().week ? (
        <Note>Sin datos todavía: llegan con cada respuesta de Claude</Note>
      ) : (
        <box flexDirection="column">
          <WindowView label="Sesión (5 h)" w={l().five} />
          <WindowView label="Semana" w={l().week} />
          {overage() ? <Row label="Uso extra" value="activo" color={theme().text.feedback.warning.base} /> : null}
        </box>
      )}
    </box>
  )
}
