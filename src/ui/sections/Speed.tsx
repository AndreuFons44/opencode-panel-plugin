/** @jsxImportSource @opentui/solid */
// Velocidad de generación: último turno, media de la sesión y gráfico de los últimos turnos.

import { sparkline, speed } from "../../lib/format"
import { turnSpeed } from "../../lib/session"
import type { Snapshot } from "../../data/snapshot"
import { Row, Title, theme, ink } from "../parts"
import { WIDTH } from "../style"

export const Speed = (props: { s: Snapshot }) => {
  const accent = () => (props.s.company.color ? ink(props.s.company.color) : theme().text.base)
  const speeds = () => props.s.turns.slice(-WIDTH).map(turnSpeed).filter((v) => v > 0)
  return (
    <box flexDirection="column">
      <Title label="Velocidad" />
      <Row label="Último turno" value={props.s.lastSpeed ? `${speed(props.s.lastSpeed)} tok/s` : "—"} color={accent()} />
      <Row label={props.s.partial ? "Media reciente" : "Media de la sesión"} value={props.s.avgSpeed ? `${speed(props.s.avgSpeed)} tok/s` : "—"} />
      {speeds().length > 1 ? <text fg={accent()}>{sparkline(speeds())}</text> : null}
    </box>
  )
}
