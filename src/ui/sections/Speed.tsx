/** @jsxImportSource @opentui/solid */
// Velocidad de generación: último turno, media de la sesión y gráfico de los últimos turnos.

import { Show } from "solid-js"
import { duration, sparkline, speed } from "../../lib/format"
import { turnSpeed } from "../../lib/session"
import type { Snapshot } from "../../data/snapshot"
import { Row, Title, settings, theme, ink } from "../parts"
import { WIDTH } from "../style"

/** Segundos con un decimal si son pocos: "0.9s", "12s" */
const wait = (secs: number) => (secs < 10 ? `${secs.toFixed(1)}s` : duration(secs))

export const Speed = (props: { s: Snapshot }) => {
  const accent = () => (props.s.company.color ? ink(props.s.company.color) : theme().text.base)
  const opts = () => settings().current().values.speed
  const last = () => props.s.turns[props.s.turns.length - 1]
  const speeds = () => props.s.turns.slice(-WIDTH).map(turnSpeed).filter((v) => v > 0)
  return (
    <box flexDirection="column">
      <Title label="Velocidad" />
      <Row label="Último turno" value={props.s.lastSpeed ? `${speed(props.s.lastSpeed)} tok/s` : "—"} color={accent()} />
      <Row label={props.s.partial ? "Media reciente" : "Media de la sesión"} value={props.s.avgSpeed ? `${speed(props.s.avgSpeed)} tok/s` : "—"} />
      <Show when={opts().wait === "shown" && last()?.wait !== undefined}>
        <Row label="Tarda en empezar" value={wait(last()?.wait ?? 0)} />
      </Show>
      <Show when={opts().chart !== "hidden" && speeds().length > 1}>
        <text fg={accent()}>{sparkline(speeds())}</text>
      </Show>
    </box>
  )
}
