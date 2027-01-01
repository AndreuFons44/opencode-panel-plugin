/** @jsxImportSource @opentui/solid */
// Historial de turnos: gráfico de tokens generados y lista de los últimos turnos.

import { For } from "solid-js"
import { ago, plural, sparkline, tokens } from "../../lib/format"
import { turnSpeed, type Turn } from "../../lib/session"
import type { Snapshot } from "../../data/snapshot"
import { Note, PartialNote, Title, now, settings, theme, ink } from "../parts"
import { HISTORY_ROWS, WIDTH } from "../style"

export const History = (props: { s: Snapshot }) => {
  const turns = () => props.s.turns
  const accent = () => (props.s.company.color ? ink(props.s.company.color) : theme().text.base)
  // Filas (menú → Historial → Filas): 3, 6 o 10
  const rows = () => Number(settings().current().values.history.rows) || HISTORY_ROWS
  const recent = () => turns().slice(-rows()).reverse()
  // "84 tok/s" como en el resto del panel; si la fila no cabe en el ancho, "84t/s"
  const rowLeft = (t: Turn) => `${`#${t.index}`.padEnd(4)} ↑${tokens(t.input).padEnd(5)} ↓${tokens(t.output)}`
  const rowRight = (t: Turn) => {
    const when = ago(t.end ?? t.start, now())
    const v = turnSpeed(t)
    if (!v) return when
    const long = `${v.toFixed(0)} tok/s ${when}`
    return rowLeft(t).length + 1 + long.length <= WIDTH ? long : `${v.toFixed(0)}t/s ${when}`
  }

  return (
    <box flexDirection="column">
      <Title label="Historial" right={plural(turns().length, "turno", "turnos")} />
      <PartialNote s={props.s} />
      {turns().length === 0 ? (
        <Note>Aún no hay turnos en esta sesión</Note>
      ) : (
        <box flexDirection="column">
          <text fg={accent()}>{sparkline(turns().slice(-WIDTH).map((t) => t.output))}</text>
          <For each={recent()}>
            {(t, i) => (
              <box flexDirection="row" justifyContent="space-between">
                <text fg={i() === 0 ? theme().text.base : theme().text.muted}>{rowLeft(t)}</text>
                <text fg={theme().text.faint}>{rowRight(t)}</text>
              </box>
            )}
          </For>
        </box>
      )}
    </box>
  )
}
