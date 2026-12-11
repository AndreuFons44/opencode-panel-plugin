/** @jsxImportSource @opentui/solid */
// Piezas comunes del panel: título de sección, fila etiqueta/valor y barra de progreso.

import type { Plugin } from "@opencode/plugin/tui"
import { For } from "solid-js"
import { fit, progress } from "../lib/format"
import type { Piece } from "../lib/jobs"
import type { Settings } from "../data/settings-store"
import { SECTION_DEFS } from "../lib/settings"
import { WIDTH, type Theme } from "./style"

type Color = Theme["text"]["base"] | string

// El contexto del plugin se fija una vez en setup(); las piezas leen el tema de aquí.
let current: Plugin.Context | undefined
let currentSettings: Settings | undefined
export const bindContext = (ctx: Plugin.Context, settings: Settings) => {
  current = ctx
  currentSettings = settings
}
export const theme = (): Theme => current!.theme
/** El contexto del plugin (diálogos, teclas…) */
export const pluginContext = (): Plugin.Context => current!
/** Los ajustes del panel */
export const settings = (): Settings => currentSettings!

// Abre el menú de ajustes en una sección (lo fija index.tsx, para no importar el menú desde aquí)
let menuOpener: ((section?: string) => void) | undefined
export const bindMenu = (open: (section?: string) => void) => (menuOpener = open)

/** El id de sección cuyo título es este (para que clicar en el título abra sus ajustes) */
const sectionByTitle = (label: string) => SECTION_DEFS.find((d) => d.title === label)?.id

/** Título de sección con un dato opcional a la derecha. Clic: abre los ajustes de la sección */
export const Title = (props: { label: string; right?: string; rightColor?: Color }) => (
  <box
    flexDirection="row"
    justifyContent="space-between"
    paddingTop={1}
    onMouseUp={() => {
      const id = sectionByTitle(props.label)
      if (id) menuOpener?.(id)
    }}
  >
    <text fg={theme().text.base}>
      <b>{props.label}</b>
    </text>
    {props.right ? <text fg={props.rightColor ?? theme().text.muted}>{props.right}</text> : null}
  </box>
)

/** Fila: etiqueta a la izquierda, valor a la derecha */
export const Row = (props: { label: string; value: string; color?: Color }) => (
  <box flexDirection="row" justifyContent="space-between">
    <text fg={theme().text.muted}>{props.label}</text>
    <text fg={props.color ?? theme().text.base}>{fit(props.value, WIDTH, props.label)}</text>
  </box>
)

/** Línea pequeña y apagada (notas, horas de reinicio…) */
export const Note = (props: { children: string }) => <text fg={theme().text.faint}>{props.children}</text>

/** Barra de progreso estilo Claude Code: █████▌ sobre un carril de fondo */
export const Bar = (props: { pct: number; color: Color; width?: number }) => {
  const parts = () => progress(props.pct, props.width ?? WIDTH)
  return (
    <text>
      <span style={{ fg: props.color }}>{parts().full}</span>
      <span style={{ bg: theme().background.raised.high }}>{parts().empty}</span>
    </text>
  )
}

/** Trozos de texto unidos por " · ", cada uno en su tono (normal apagado, error en rojo, aviso en amarillo) */
export const Pieces = (props: { lead?: string; pieces: readonly Piece[] }) => {
  const color = (p: Piece) =>
    p.tone === "error"
      ? theme().text.feedback.error.base
      : p.tone === "warning"
        ? theme().text.feedback.warning.base
        : theme().text.faint
  // Lista plana de tramos (separadores incluidos), sin fragmentos JSX
  const spans = () =>
    props.pieces.flatMap((p, i) => [
      ...(i > 0 ? [{ text: " · ", fg: theme().text.faint }] : []),
      { text: p.text, fg: color(p) },
    ])
  return (
    <text>
      <span style={{ fg: theme().text.faint }}>{props.lead ?? ""}</span>
      <For each={spans()}>{(x) => <span style={{ fg: x.fg }}>{x.text}</span>}</For>
    </text>
  )
}
