/** @jsxImportSource @opentui/solid */
// Historial de turnos: gráfico de tokens generados y lista de los últimos turnos.

import { For } from "solid-js"
import { ago, sparkline, tokens } from "../../lib/format"
import { turnSpeed } from "../../lib/session"
import type { Snapshot } from "../../data/snapshot"
import { Note, Title, theme } from "../parts"
import { HISTORY_ROWS, WIDTH } from "../style"

export const History = (props: { s: Snapshot }) => {
  const turns = () => props.s.turns
  const accent = () => props.s.company.color ?? theme().text.base
  const recent = () => turns().slice(-HISTORY_ROWS).reverse()
  return (
    <box flexDirection="column">
      <Title label="Historial" right={`${turns().length} ${turns().length === 1 ? "turno" : "turnos"}`} />
      {turns().length === 0 ? (
        <Note>Aún no hay turnos en esta sesión</Note>
      ) : (
        <box flexDirection="column">
          <text fg={accent()}>{sparkline(turns().slice(-WIDTH).map((t) => t.output))}</text>
          <For each={recent()}>
            {(t, i) => (
              <box flexDirection="row" justifyContent="space-between">
                <text fg={i() === 0 ? theme().text.base : theme().text.muted}>
                  {`#${t.index}`.padEnd(4)} ↑{tokens(t.input).padEnd(5)} ↓{tokens(t.output)}
                </text>
                <text fg={theme().text.faint}>
                  {turnSpeed(t) ? `${turnSpeed(t).toFixed(0)}t/s ` : ""}
                  {ago(t.end ?? t.start)}
                </text>
              </box>
            )}
          </For>
        </box>
      )}
    </box>
  )
}
