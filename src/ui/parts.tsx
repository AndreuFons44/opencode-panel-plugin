/** @jsxImportSource @opentui/solid */
// Piezas comunes del panel: título de sección, fila etiqueta/valor y barra de progreso.

import type { Plugin } from "@opencode/plugin/tui"
import { createSignal, For, Show } from "solid-js"
import { fit, progress } from "../lib/format"
import type { Piece } from "../lib/jobs"
import type { Settings } from "../data/settings-store"
import { WIDTH, inkOn, surfaceOf, type Theme } from "./style"

type Color = Theme["text"]["base"] | string

// El contexto del plugin se fija una vez en setup(); las piezas leen el tema de aquí.
let current: Plugin.Context | undefined
let currentSettings: Settings | undefined
export const bindContext = (ctx: Plugin.Context, settings: Settings) => {
  current = ctx
  currentSettings = settings
}
export const theme = (): Theme => current!.theme
/** Un color que se lea sobre el fondo del tema (más oscuro en un tema claro si hace falta): ver style/inkOn */
export const ink = (color: Parameters<typeof inkOn>[1], min?: number) => inkOn(theme(), color, min)
/** El color del panel (menú → General → Color del panel): el del proveedor, si lo tiene, o el del tema */
export const brandColor = (s: { company: { color?: string } }) =>
  settings().current().values.general.color === "theme" ? ink(theme().text.feedback.info.base) : s.company.color
/** El mismo, para letras y gráficos sobre el fondo del panel */
export const brandInk = (s: { company: { color?: string } }) => {
  const c = brandColor(s)
  return c ? ink(c) : theme().text.base
}
/** El color de las rayas: el de los bordes del tema, aclarado u oscurecido lo justo donde casi no se vería */
export const lineColor = () => ink(theme().border.base, 1.7)
/** Fondo y texto del tema actual */
export const surface = () => surfaceOf(theme())
/** El contexto del plugin (diálogos, teclas…) */
export const pluginContext = (): Plugin.Context => current!
/** Los ajustes del panel */
export const settings = (): Settings => currentSettings!

// Reloj común del panel (1 s): lo que enseña tiempo ("hace 3m", "se reinicia en…") lo lee para
// no quedarse parado cuando opencode no cambia nada (en reposo el panel no se vuelve a pintar solo)
const [clock, setClock] = createSignal(Date.now())
export const now = clock
/** Pone en marcha el reloj; devuelve cómo pararlo */
export const startClock = () => {
  const timer = setInterval(() => setClock(Date.now()), 1000)
  return () => clearInterval(timer)
}

/** Título de sección con un dato opcional a la derecha */
export const Title = (props: { label: string; right?: string; rightColor?: Color }) => (
  <box flexDirection="row" justifyContent="space-between">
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

/** Bajo el título de lo que se cuenta a partir de los mensajes, cuando opencode no los tiene todos cargados */
export const PartialNote = (props: { s: { partial: boolean } }) => (
  <Show when={props.s.partial}>
    <Note>Solo de los últimos mensajes</Note>
  </Show>
)

/** Barra de progreso estilo Claude Code: █████▌ sobre un carril de fondo */
export const Bar = (props: { pct: number; color: Color; width?: number; style?: BarStyle }) => {
  const width = () => props.width ?? WIDTH
  const parts = () => progress(props.pct, width())
  // Mediana y fina no tienen media celda: se redondea
  const cells = () => Math.round((Math.max(0, Math.min(100, props.pct)) / 100) * width())
  // Show (y no un ?: suelto) para que cambie al momento si se cambia el grosor en el menú
  return (
    <Show
      when={props.style && props.style !== "normal"}
      fallback={
        <text>
          <span style={{ fg: props.color }}>{parts().full}</span>
          <span style={{ bg: theme().background.raised.high }}>{parts().empty}</span>
        </text>
      }
    >
      <SegmentBar parts={[{ cells: cells(), color: props.color }]} free={width() - cells()} style={props.style} />
    </Show>
  )
}

/** Grosor de barra (menú Panel settings): normal ███, mediana ▀▀▀, fina ━━━ */
export type BarStyle = "normal" | "medium" | "thin"

const BAR_CHAR: Record<BarStyle, string> = { normal: "█", medium: "▀", thin: "━" }

/**
 * Barra en tramos de colores, luego el hueco libre y, opcional, un tramo de reserva al final.
 * En normal el hueco es fondo y la reserva ░; en mediana y fina todo es el mismo carácter en tonos apagados.
 */
export const SegmentBar = (props: {
  parts: readonly { cells: number; color: Color }[]
  free: number
  reserve?: number
  style?: BarStyle
}) => {
  const style = () => props.style ?? "normal"
  const ch = () => BAR_CHAR[style()]
  return (
    <text>
      <For each={props.parts}>{(p) => <span style={{ fg: p.color }}>{ch().repeat(Math.max(0, p.cells))}</span>}</For>
      {style() === "normal" ? (
        <span style={{ bg: theme().background.raised.high }}>{" ".repeat(Math.max(0, props.free))}</span>
      ) : (
        <span style={{ fg: theme().background.raised.high }}>{ch().repeat(Math.max(0, props.free))}</span>
      )}
      {props.reserve ? (
        <span style={{ fg: theme().text.faint }}>{(style() === "normal" ? "░" : ch()).repeat(props.reserve)}</span>
      ) : null}
    </text>
  )
}

/** Trozos de texto unidos por " · ", cada uno en su tono (normal apagado, error en rojo, aviso en amarillo) */
export const Pieces = (props: { lead?: string; pieces: readonly Piece[]; arrow?: string; onToggle?: () => void }) => {
  const color = (p: Piece) =>
    p.tone === "error"
      ? ink(theme().text.feedback.error.base)
      : p.tone === "warning"
        ? ink(theme().text.feedback.warning.base)
        : theme().text.faint
  // Lista plana de tramos (separadores incluidos), sin fragmentos JSX
  const spans = () =>
    props.pieces.flatMap((p, i) => [
      ...(i > 0 ? [{ text: " · ", fg: theme().text.faint }] : []),
      { text: p.text, fg: color(p) },
    ])
  return (
    <text onMouseUp={props.onToggle}>
      <span style={{ fg: theme().text.faint }}>{props.lead ?? ""}</span>
      {props.arrow ? <span style={{ fg: ink(theme().text.feedback.info.base) }}>{`${props.arrow} `}</span> : null}
      <For each={spans()}>{(x) => <span style={{ fg: x.fg }}>{x.text}</span>}</For>
    </text>
  )
}

/**
 * Fila para desplegar una lista recortada, como en Tareas: cerrada «▸ N más», abierta «▾ menos».
 * Clic para cambiar; quien la usa guarda si está abierta.
 */
export const Fold = (props: { open: boolean; text: string; onToggle: () => void; lead?: string }) => (
  <text fg={ink(theme().text.feedback.info.base)} onMouseUp={props.onToggle}>
    {`${props.lead ?? ""}${props.open ? "▾ menos" : `▸ ${props.text}`}`}
  </text>
)

/** Lo que se puede pulsar para abrir una ventana: se marca al pasar el ratón */
export const Clickable = (props: { onClick: () => void; children: any }) => {
  const [over, setOver] = createSignal(false)
  return (
    <box
      flexDirection="row"
      justifyContent="space-between"
      backgroundColor={over() ? theme().background.raised.high : undefined}
      onMouseOver={() => setOver(true)}
      onMouseOut={() => setOver(false)}
      onMouseUp={props.onClick}
    >
      {props.children}
    </box>
  )
}
