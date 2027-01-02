/** @jsxImportSource @opentui/solid */
// Modelo: nombre, conexión (proveedor) y esfuerzo, que se cambia con un clic. Lo demás (modo, contexto máximo, qué
// admite, precio y otros modelos usados) viene apagado y se enciende en el menú.

import { createSignal, For, onCleanup, Show } from "solid-js"
import { fit, plural, tokens } from "../../lib/format"
import { nextVariant, shortName } from "../../lib/model"
import type { Snapshot } from "../../data/snapshot"
import { Note, pluginContext, Row, Title, settings, theme, ink } from "../parts"
import { findComposer, readMode } from "../prompt"
import { WIDTH } from "../style"

const opts = () => settings().current().values.model

/** El esfuerzo. Un clic pasa al siguiente si el modelo tiene varios; con `arrows`, entre ‹ ›, y el ‹ vuelve al anterior */
const Effort = (props: { s: Snapshot; arrows?: boolean }) => {
  const [over, setOver] = createSignal(false)
  const variant = () => pluginContext().ui.model.variant
  const can = () => !!pluginContext().ui.model.current() && variant().list().length > 0
  const change = (delta: number) => {
    if (can()) variant().set(nextVariant(variant().list(), pluginContext().ui.model.current()?.variant, delta))
  }
  const color = () => (over() && can() ? theme().text.base : props.s.company.color ? ink(props.s.company.color) : theme().text.base)
  return (
    <box flexDirection="row" flexShrink={0} onMouseOver={() => setOver(true)} onMouseOut={() => setOver(false)}>
      <Show when={props.arrows && can()}>
        <text fg={color()} onMouseUp={() => change(-1)}>{"‹ "}</text>
      </Show>
      <text fg={color()} onMouseUp={() => change(1)}>{`${props.s.effort ?? "—"}${props.arrows && can() ? " ›" : ""}`}</text>
    </box>
  )
}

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
            <box flexDirection="row" justifyContent="space-between">
              <text fg={theme().text.muted}>Esfuerzo</text>
              <Effort s={props.s} arrows />
            </box>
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
              <text>{"  "}</text>
              <Effort s={props.s} />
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
      <Show when={opts().inputs === "shown" && info().inputs}>
        <Row label="Admite" value={info().inputs!} />
      </Show>
      <Show when={opts().price === "shown" && info().price}>
        <Row label="Precio por millón" value={info().price!} />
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
