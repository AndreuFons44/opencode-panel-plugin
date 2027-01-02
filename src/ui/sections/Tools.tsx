/** @jsxImportSource @opentui/solid */
// Herramientas propias de opencode usadas en la sesión: la que se está ejecutando y las veces de cada una
// (errores en rojo). Las llamadas a servidores MCP se cuentan en la sección MCP.

import { createSignal, For, onCleanup, Show } from "solid-js"
import { clip, duration, fit } from "../../lib/format"
import { byTime, type ToolCount } from "../../lib/tools"
import type { Snapshot } from "../../data/snapshot"
import { Fold, Note, PartialNote, Title, settings, theme, ink } from "../parts"
import { WIDTH } from "../style"

/** "×3" y, si hubo errores, " ✗1" en rojo */
const Count = (props: { item: ToolCount }) => (
  <text>
    <span style={{ fg: theme().text.base }}>{`×${props.item.count}`}</span>
    {props.item.errors ? <span style={{ fg: ink(theme().text.feedback.error.base) }}>{` ✗${props.item.errors}`}</span> : null}
  </text>
)

/** Lo que ocupa Count, para recortar el nombre a lo que quede */
const countText = (item: ToolCount) => `×${item.count}${item.errors ? ` ✗${item.errors}` : ""}`

const opts = () => settings().current().values.tools
/** El tiempo de cada una, en una columna a la derecha (menú → Herramientas → Tiempo de cada una) */
const timeText = (item: ToolCount) => (opts().time === "shown" ? (item.ms < 1000 ? "<1s" : duration(item.ms / 1000)).padStart(8) : "")

/** Con «las 5 primeras» (menú → Herramientas → Cuántas), cuántas se ven */
export const TOP_TOOLS = 5
/** Si la lista recortada está desplegada (se recuerda al reiniciar) */
const OPEN_KEY = "tools.list"

export const Tools = (props: { s: Snapshot }) => {
  const u = () => props.s.tools
  // Ya vienen ordenadas de más a menos usadas. Con «las 5 primeras», «▸ N más» despliega el resto
  const list = () => (opts().sort === "time" ? byTime(u().tools) : u().tools)
  const top = () => opts().count === "top" && u().tools.length > TOP_TOOLS
  const open = () => settings().isOpen(OPEN_KEY)
  const shown = () => (top() && !open() ? list().slice(0, TOP_TOOLS) : list())
  const rest = () => u().tools.length - TOP_TOOLS
  const accent = () => (props.s.company.color ? ink(props.s.company.color) : theme().text.base)
  const total = () => u().tools.reduce((s, t) => s + t.count, 0)

  // Reloj de 1 s solo para el contador de la herramienta en curso
  const [now, setNow] = createSignal(Date.now())
  const timer = setInterval(() => setNow(Date.now()), 1000)
  onCleanup(() => clearInterval(timer))
  const runningTime = () => (u().running ? `↻ ${duration(Math.max(0, (now() - u().running!.since) / 1000))}` : "")

  return (
    <box flexDirection="column">
      <Title label="Herramientas" right={`${total()} ${total() === 1 ? "llamada" : "llamadas"}`} />
      <PartialNote s={props.s} />
      {u().running ? (
        <box flexDirection="row" justifyContent="space-between">
          <text fg={accent()}>◉ {fit(u().running!.name, WIDTH, "◉ ", runningTime())}</text>
          <text fg={accent()}>{runningTime()}</text>
        </box>
      ) : null}
      {total() === 0 && !u().running ? <Note>{props.s.partial ? "Ninguna usada" : "Ninguna usada en esta sesión"}</Note> : null}
      <For each={shown()}>
        {(item) => (
          <box flexDirection="column">
            <box flexDirection="row" justifyContent="space-between">
              <text fg={theme().text.muted}>{fit(item.name, WIDTH, countText(item), timeText(item))}</text>
              <box flexDirection="row">
                <Count item={item} />
                <Show when={timeText(item)}>
                  <text fg={theme().text.faint}>{timeText(item)}</text>
                </Show>
              </box>
            </box>
            <Show when={opts().failure === "shown" && u().failed?.name === item.name}>
              <text fg={ink(theme().text.feedback.error.base)}>{`  └ ${clip(u().failed?.text ?? "", WIDTH - 4)}`}</text>
            </Show>
          </box>
        )}
      </For>
      {top() ? <Fold open={open()} text={`${rest()} más`} onToggle={() => settings().toggleOpen(OPEN_KEY)} /> : null}
    </box>
  )
}
