/** @jsxImportSource @opentui/solid */
// Límites de la suscripción de Claude, como /usage de Claude Code: % usado, barra y hora de reinicio.

import { ago, percent, until } from "../../lib/format"
import type { Window } from "../../lib/limits"
import type { Snapshot } from "../../data/snapshot"
import { Bar, Note, Row, Title, theme } from "../parts"
import { levelColor } from "../style"

const WindowView = (props: { label: string; w?: Window }) => {
  const color = () =>
    props.w?.rejected ? theme().text.feedback.error.base : levelColor(theme(), props.w?.pct ?? 0)
  const value = () =>
    !props.w ? "—" : props.w.rejected ? "tope alcanzado" : props.w.pct !== undefined ? percent(props.w.pct) : "ok"
  return (
    <box flexDirection="column">
      <Row label={props.label} value={value()} color={props.w ? color() : undefined} />
      {props.w?.pct !== undefined ? <Bar pct={props.w.rejected ? 100 : props.w.pct} color={color()} /> : null}
      {props.w?.resetsAt ? <Note>{`se reinicia ${until(props.w.resetsAt)}`}</Note> : null}
    </box>
  )
}

export const Limits = (props: { s: Snapshot }) => {
  const l = () => props.s.limits
  const overage = () => l().five?.overage || l().week?.overage
  return (
    <box flexDirection="column">
      <Title label="Límites Claude" right={l().at ? `hace ${ago(l().at!)}` : undefined} />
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
