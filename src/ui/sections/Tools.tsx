/** @jsxImportSource @opentui/solid */
// Herramientas propias de opencode usadas en la sesión: la que se está ejecutando y las veces de cada una
// (errores en rojo). Las llamadas a servidores MCP se cuentan en la sección MCP.

import { createSignal, For, onCleanup } from "solid-js"
import { duration } from "../../lib/format"
import type { ToolCount } from "../../lib/tools"
import type { Snapshot } from "../../data/snapshot"
import { Note, Title, theme } from "../parts"

/** "×3" y, si hubo errores, " ✗1" en rojo */
const Count = (props: { item: ToolCount }) => (
  <text>
    <span style={{ fg: theme().text.base }}>{`×${props.item.count}`}</span>
    {props.item.errors ? <span style={{ fg: theme().text.feedback.error.base }}>{` ✗${props.item.errors}`}</span> : null}
  </text>
)

export const Tools = (props: { s: Snapshot }) => {
  const u = () => props.s.tools
  const accent = () => props.s.company.color ?? theme().text.base
  const total = () => u().tools.reduce((s, t) => s + t.count, 0)

  // Reloj de 1 s solo para el contador de la herramienta en curso
  const [now, setNow] = createSignal(Date.now())
  const timer = setInterval(() => setNow(Date.now()), 1000)
  onCleanup(() => clearInterval(timer))

  return (
    <box flexDirection="column">
      <Title label="Herramientas" right={`${total()} ${total() === 1 ? "llamada" : "llamadas"}`} />
      {u().running ? (
        <box flexDirection="row" justifyContent="space-between">
          <text fg={accent()}>◉ {u().running!.name}</text>
          <text fg={accent()}>↻ {duration(Math.max(0, (now() - u().running!.since) / 1000))}</text>
        </box>
      ) : null}
      {total() === 0 && !u().running ? <Note>Ninguna usada en esta sesión</Note> : null}
      <For each={u().tools}>
        {(item) => (
          <box flexDirection="row" justifyContent="space-between">
            <text fg={theme().text.muted}>{item.name}</text>
            <Count item={item} />
          </box>
        )}
      </For>
    </box>
  )
}
