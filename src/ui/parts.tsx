/** @jsxImportSource @opentui/solid */
// Piezas comunes del panel: título de sección, fila etiqueta/valor y barra de progreso.

import type { Plugin } from "@opencode/plugin/tui"
import { progress } from "../lib/format"
import { WIDTH, type Theme } from "./style"

type Color = Theme["text"]["base"] | string

// El contexto del plugin se fija una vez en setup(); las piezas leen el tema de aquí.
let current: Plugin.Context | undefined
export const bindContext = (ctx: Plugin.Context) => (current = ctx)
export const theme = (): Theme => current!.theme

/** Título de sección con un dato opcional a la derecha */
export const Title = (props: { label: string; right?: string; rightColor?: Color }) => (
  <box flexDirection="row" justifyContent="space-between" paddingTop={1}>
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
    <text fg={props.color ?? theme().text.base}>{props.value}</text>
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
