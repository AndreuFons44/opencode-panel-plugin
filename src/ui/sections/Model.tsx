/** @jsxImportSource @opentui/solid */
// Modelo: nombre, conexión (proveedor) y esfuerzo. Lo demás (modo, contexto máximo y otros modelos usados) viene
// apagado y se enciende en el menú.

import { createSignal, For, onCleanup, Show } from "solid-js"
import { fit, plural, tokens } from "../../lib/format"
import { shortName } from "../../lib/model"
import type { Snapshot } from "../../data/snapshot"
import { Note, pluginContext, Row, Title, settings, theme, ink } from "../parts"
import { findComposer, readMode } from "../prompt"
import { WIDTH } from "../style"

const opts = () => settings().current().values.model

/** El esfuerzo va en el color de la empresa */
const effortColor = (s: Snapshot) => (s.company.color ? ink(s.company.color) : theme().text.base)

/** El modo elegido en el cuadro de texto (Build, Plan…). En un subagente no hay cuadro, y no sale */
const Mode = () => {
  const [mode, setMode] = createSignal("")
  let box: any
  let wait = 0
  const read = () => {
    // Buscar el cuadro recorre la pantalla entera: solo al principio o si ha desaparecido, y no más de una vez por segundo
    if (!box || box.isDestroyed) {
      if (Date.now() < wait) return
      wait = Date.now() + 1000
      box = findComposer(pluginContext().renderer.root)
    }
    setMode(box ? readMode(box) : "")
  }
  read()
  const timer = setInterval(read, 250)
  onCleanup(() => clearInterval(timer))
  return (
    <Show when={mode()}>
      <Row label="Modo" value={mode()} />
    </Show>
  )
}

export const Model = (props: { s: Snapshot }) => {
  const line = () => opts().look === "line"
  const info = () => props.s.model
  return (
    <box flexDirection="column">
      <Show
        when={line()}
        fallback={
          <box flexDirection="column">
            <Title label="Modelo" />
            <Row label="Nombre" value={props.s.modelName} />
            <Row label="Conexión" value={props.s.providerName} />
            <Row label="Esfuerzo" value={props.s.effort ?? "—"} color={effortColor(props.s)} />
          </box>
        }
      >
        <box flexDirection="row" justifyContent="space-between" paddingTop={1}>
          <text fg={theme().text.base}>
            <b>Modelo</b>
          </text>
          <box flexDirection="row">
            {/* El hueco del ⛯ también cuenta */}
            <text fg={theme().text.muted}>{fit(shortName(props.s.modelName, props.s.company.name), WIDTH, "Modelo  ", props.s.effort ? `  ${props.s.effort}` : "")}</text>
            <Show when={props.s.effort}>
              <text fg={effortColor(props.s)}>{`  ${props.s.effort}`}</text>
            </Show>
          </box>
        </box>
      </Show>
      <Show when={opts().mode === "shown"}>
        <Mode />
      </Show>
      <Show when={opts().limit === "shown" && info().limit}>
        <Row label="Contexto máximo" value={tokens(info().limit)} />
      </Show>
      <Show when={opts().others === "shown" && info().others.length}>
        <box flexDirection="column">
          <Note>{props.s.partial ? "También en los últimos mensajes:" : "También en esta conversación:"}</Note>
          <For each={info().others}>{(m) => <Row label={fit(m.name, WIDTH, "  ", plural(m.turns, "turno", "turnos"))} value={plural(m.turns, "turno", "turnos")} color={theme().text.muted} />}</For>
        </box>
      </Show>
    </box>
  )
}
