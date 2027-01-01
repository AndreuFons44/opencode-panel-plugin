// Barra de la conversación: una línea arriba de la pantalla con el modelo y el contexto.
//   reposo:     ● Sonnet 5 · Claude Agent · alto            ━━━━━━  25k/1M · 3%  5h 30%
//   trabajando: ◉ Sonnet 5 trabajando 12s · shell · 84 tok/s  ━━━━━━  27k/1M · 3%  5h 31%
//   al acabar:  ✓ Sonnet 5 listo en 34s · 2.1k tokens          (unos segundos, luego reposo)
// Sin opencode: se puede probar. Si no cabe, se quitan trozos por orden (primero el esfuerzo…).

import { textOn } from "./brands.ts"
import { mixHex, readable } from "./contrast.ts"
import { contextTitle } from "./context-buckets.ts"
import { duration, speed, tokens } from "./format.ts"
import { linesText } from "./review.ts"

export type TopbarState = "idle" | "running" | "done"

/** Lo que necesita la barra (sale del snapshot del panel) */
export type TopbarInput = {
  running: boolean
  /** Modo de opencode (Build, Plan…), leído del cuadro de texto */
  mode?: string
  modelName: string
  providerName: string
  effort?: string
  used: number
  limit: number
  /** % de la ventana de 5 h de Claude, si aplica */
  five?: number
  /** Líneas cambiadas sin commit, si van dentro de la barra */
  changes?: { additions: number; deletions: number }
  /** Herramienta que se está ejecutando */
  tool?: string
  /** Último turno (el que está en marcha, si trabaja) */
  /** cut: se paró antes de terminar, y entonces no está «listo»; written: tokens de todo el turno; generated y genSecs: solo los pasos con tiempos, para los tok/s */
  turn?: { start: number; end?: number; written: number; generated: number; genSecs: number; cut?: boolean }
}

export type TopbarOptions = {
  /** Enseñar el modo delante del modelo (de serie sí) */
  mode?: boolean
  provider: boolean
  effort: boolean
  limit: boolean
  /** Enseñar "✓ listo en…" unos segundos al acabar */
  done: boolean
  /** Qué acompaña al «listo en…»: nada (de serie), la velocidad (como el pie del chat) o los tokens escritos en el turno */
  doneShows?: "time" | "speed" | "tokens"
}

/**
 * El consumo que opencode pinta debajo del cuadro de texto, que la barra ya enseña: "26.0K (3%)" o, desde
 * la 2.6, con la caché detrás: "14.4K (7%) · 94% cache"
 */
export const isOpencodeUsage = (text: string) => /^\s*[\d.,]+\s*[kKmM]?\s*\(\d+%\)(\s*·\s*\d+%\s*cache)?\s*$/.test(text)

/** Cómo se avisa del cambio de modo: etiqueta encima, pestaña de color encima o la barra entera de color */
export type ModeNoticeStyle = "label" | "tab" | "flash"

/** Texto del aviso según el estilo: la pestaña solo lleva el nombre del modo */
export const modeNoticeText = (style: ModeNoticeStyle, mode: string) =>
  style === "tab" ? ` ${mode} ` : style === "flash" ? `◆ Modo ${mode}` : `Modo ${mode}`

/** De un color de opentui ([r, g, b, a] de 0 a 255) a "#rrggbb" */
export const hexOfInts = ([r, g, b]: readonly number[]) =>
  "#" + [r, g, b].map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, "0")).join("")

/** Cuánto se queda el aviso de cambio de modo encima de la barra */
export const MODE_NOTICE_MS = 2000
/** Tras montar la barra, opencode aún está cargando y el modo cambia solo: esos cambios no avisan */
export const MODE_SETTLE_MS = 3000

/**
 * ¿Avisar del cambio de modo? Solo si lo ha cambiado el usuario: no el primero que se lee, no mientras
 * opencode carga, y no al pasar a otra conversación (cada una guarda su modo).
 */
export function modeChanged(
  prev: { mode: string; sessionID?: string } | undefined,
  next: { mode: string; sessionID?: string },
  sinceMount: number,
): boolean {
  if (!prev || !prev.mode || !next.mode || prev.mode === next.mode) return false
  if (sinceMount < MODE_SETTLE_MS) return false
  return prev.sessionID === next.sessionID
}

/** Cuánto se queda el "✓ listo en…" */
export const DONE_MS = 8000

export function topbarState(i: TopbarInput, now: number, opts: Pick<TopbarOptions, "done">): TopbarState {
  if (i.running) return "running"
  const end = i.turn?.end
  if (opts.done && end && !i.turn?.cut && now - end >= 0 && now - end < DONE_MS) return "done"
  return "idle"
}

/** Un trozo de texto. tone: cómo se pinta. drop: orden en que se quita si no cabe (menor = antes) */
export type Piece = { text: string; tone: "icon" | "mode" | "name" | "muted" | "accent" | "ok" | "level" | "added" | "removed"; drop?: number }

export function leftPieces(i: TopbarInput, opts: TopbarOptions, state: TopbarState, now: number): Piece[] {
  const icon = state === "running" ? "◉" : state === "done" ? "✓" : "●"
  const out: Piece[] = [
    { text: `${icon} `, tone: state === "done" ? "ok" : "icon" },
  ]
  // El modo, con el color de su línea; se va el último si no cabe
  if (opts.mode !== false && i.mode) out.push({ text: i.mode, tone: "mode", drop: 6 }, { text: " · ", tone: "muted", drop: 6 })
  out.push({ text: i.modelName, tone: "name" })
  if (state === "running") {
    const secs = i.turn ? Math.max(0, Math.round((now - i.turn.start) / 1000)) : 0
    out.push({ text: ` trabajando ${duration(secs)}`, tone: "accent" })
    if (i.tool) out.push({ text: ` · ${i.tool}`, tone: "muted", drop: 3 })
    if (i.turn && i.turn.genSecs > 0) out.push({ text: ` · ${speed(i.turn.generated / i.turn.genSecs)} tok/s`, tone: "muted", drop: 2 })
    return out
  }
  if (state === "done" && i.turn?.end) {
    out.push({ text: ` listo en ${duration(Math.max(0, Math.round((i.turn.end - i.turn.start) / 1000)))}`, tone: "ok" })
    if (opts.doneShows === "tokens") {
      if (i.turn.written) out.push({ text: ` · ${tokens(i.turn.written)} ${i.turn.written === 1 ? "token" : "tokens"}`, tone: "muted", drop: 2 })
    } else if (opts.doneShows === "speed" && i.turn.genSecs > 0) {
      out.push({ text: ` · ${speed(i.turn.generated / i.turn.genSecs)} tok/s`, tone: "muted", drop: 2 })
    }
    return out
  }
  if (opts.provider) out.push({ text: ` · ${i.providerName}`, tone: "muted", drop: 2 })
  if (opts.effort && i.effort) out.push({ text: ` · ${i.effort}`, tone: "muted", drop: 1 })
  return out
}

export function rightPieces(i: TopbarInput, opts: TopbarOptions): Piece[] {
  const out: Piece[] = []
  // Delante del consumo, para que este no se mueva cuando salen o se van
  if (i.changes) {
    const parts = linesText(i.changes).split(" ")
    parts.forEach((t, n) =>
      out.push({ text: t + (n < parts.length - 1 ? " " : "  "), tone: t.startsWith("+") ? "added" : t.startsWith("−") ? "removed" : "muted", drop: 4 }),
    )
  }
  if (!i.limit) return [...out, { text: i.used ? tokens(i.used) : "", tone: "muted" }]
  // El mismo texto que el título de la sección Contexto ("25.3k/1M · 3%")
  out.push({ text: contextTitle(i.used, i.limit), tone: "level" })
  if (opts.limit && i.five !== undefined) {
    out.push({ text: "  5h ", tone: "muted", drop: 5 })
    out.push({ text: `${Math.round(i.five)}%`, tone: "level", drop: 5 })
  }
  return out
}

const len = (ps: readonly Piece[]) => ps.reduce((n, p) => n + [...p.text].length, 0)

/**
 * Quita trozos hasta que izquierda + derecha quepan en `width` (con un hueco de 2 entre medias).
 * Se quitan por `drop` (menor primero); los que no tienen drop se quedan. Si aún no cabe, se recorta la izquierda.
 */
export function fitPieces(left: readonly Piece[], right: readonly Piece[], width: number): { left: Piece[]; right: Piece[] } {
  let l = [...left]
  let r = [...right]
  const fits = () => len(l) + len(r) + 2 <= width
  const drops = [...new Set([...l, ...r].map((p) => p.drop).filter((d): d is number => d !== undefined))].sort((a, b) => a - b)
  for (const d of drops) {
    if (fits()) break
    // Los del mismo nivel se van juntos (p. ej. "5h" y su %)
    l = l.filter((p) => p.drop !== d)
    r = r.filter((p) => p.drop !== d)
  }
  if (!fits()) {
    let room = Math.max(1, width - len(r) - 2)
    l = l.flatMap((p) => {
      const chars = [...p.text]
      if (room <= 0) return []
      if (chars.length <= room) {
        room -= chars.length
        return [p]
      }
      const cut = { ...p, text: chars.slice(0, Math.max(0, room - 1)).join("") + "…" }
      room = 0
      return [cut]
    })
  }
  return { left: l, right: r }
}

export { mixHex }

/** Fondo y texto del tema, para que la barra se adapte a temas claros y oscuros */
export type Surface = { bg: string; fg: string }
const DARK: Surface = { bg: "#000000", fg: "#FFFFFF" }

/**
 * Colores de la barra según el fondo elegido y el estado. undefined en bg = sin fondo propio: el mismo
 * del cuadro de texto de abajo. Con fondo (trabajando, o siempre con «Fondo: siempre») va el color
 * exacto del proveedor, el mismo que la cabecera del panel, con el texto en negro o blanco según se lea.
 * Sin fondo, el color de la marca va en el texto, oscurecido o aclarado lo justo para que se lea.
 * `solid`: el fondo es el color de marca tal cual (el nivel del contexto va en el color del texto).
 */
export function barColors(
  brand: string | undefined,
  background: "working" | "always" | "never",
  state: TopbarState,
  surface: Surface = DARK,
): { bg?: string; name?: string; muted?: string; accent?: string; solid?: boolean } {
  if (!brand) return {}
  const tinted = background === "always" || (background === "working" && state === "running")
  if (!tinted) return { accent: readable(brand, surface.bg, surface.fg) }
  const fg = textOn(brand)
  return { bg: brand, name: fg, muted: mixHex(fg, brand, 0.3), accent: fg, solid: true }
}
