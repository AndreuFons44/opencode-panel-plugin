/** @jsxImportSource @opentui/solid */
// Historial de turnos: gráfico de tokens generados y lista de los últimos turnos.

import { For, Show } from "solid-js"
import { ago, duration, fit, plural, sparkline, tokens } from "../../lib/format"
import { askedText } from "../../lib/review"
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

  const opts = () => settings().current().values.history
  /** Con «lo que pediste»: cuánto tardó y hace cuánto. El que está en marcha, desde cuándo */
  const askedRight = (t: Turn) => {
    const when = ago(t.end ?? t.start, now())
    return t.end ? `${duration((t.end - t.start) / 1000)} · ${when}` : when
  }
  const askedLeft = (t: Turn) => fit(`#${t.index} ${askedText(t.asked)}`, WIDTH, askedRight(t))
  const asked = () => opts().show === "asked"

  return (
    <box flexDirection="column">
      <Title label="Historial" right={plural(turns().length, "turno", "turnos")} />
      <PartialNote s={props.s} />
      {turns().length === 0 ? (
        <Note>Aún no hay turnos en esta sesión</Note>
      ) : (
        <box flexDirection="column">
          <Show when={opts().chart !== "hidden"}>
            <text fg={accent()}>{sparkline(turns().slice(-WIDTH).map((t) => t.output))}</text>
          </Show>
          <For each={recent()}>
            {(t, i) => (
              <box flexDirection="row" justifyContent="space-between">
                <text fg={i() === 0 ? theme().text.base : theme().text.muted}>{asked() ? askedLeft(t) : rowLeft(t)}</text>
                <text fg={theme().text.faint}>{asked() ? askedRight(t) : rowRight(t)}</text>
              </box>
            )}
          </For>
        </box>
      )}
    </box>
  )
}
