// Medidas y colores del panel. Cambia aquí el aspecto general sin tocar las secciones.

import type { Plugin } from "@opencode/plugin/tui"
import { isLight, luminance, readable } from "../lib/contrast"
import { levelOf } from "../lib/format"
import { hexOfInts, type Surface } from "../lib/topbar"

/** Ancho útil del panel en columnas (la barra lateral menos el margen) */
export const WIDTH = 34

/** Historial: cuántos turnos se listan */
export const HISTORY_ROWS = 6


/** Un color por categoría del desglose de contexto de opencode (como /context de Claude Code) */
export const CATEGORY_COLORS: Record<string, string> = {
  system: "#9CA3AF",
  tools: "#7AA2F7",
  mcp: "#2AC3DE",
  skills: "#F7768E",
  memory: "#E0AF68",
  agents: "#73DACA",
  files: "#9ECE6A",
  shell: "#FF9E64",
  messages: "#BB9AF7",
  compaction: "#C0CAF5",
  other: "#6B7280",
}

/** Un color por categoría del contexto (desglose por tokens, cuando opencode no da el detallado) */
export const CONTEXT_COLORS: Record<string, string> = {
  cacheRead: "#7AA2F7",
  cacheWrite: "#E0AF68",
  input: "#9ECE6A",
  output: "#BB9AF7",
}

export type Theme = Plugin.Context["theme"]

/** Un color de opencode (RGBA) o nuestro (#rrggbb), como #rrggbb */
type Color = string | { toInts(): number[] }
const hexOf = (c: Color) => (typeof c === "string" ? c : hexOfInts(c.toInts()))

/**
 * Fondo y texto del tema. Con el tema «system» el fondo es transparente (el de la terminal):
 * entonces se deduce del texto (texto claro → fondo oscuro, y al revés).
 */
export const surfaceOf = (theme: Theme): Surface => {
  const fg = hexOf(theme.text.base)
  const [r, g, b, a] = theme.background.base.toInts()
  const bg = (a ?? 255) >= 128 ? hexOfInts([r!, g!, b!]) : luminance(fg) > 0.4 ? "#000000" : "#FFFFFF"
  return { bg, fg }
}

/** Si el tema es claro */
export const lightTheme = (theme: Theme) => isLight(surfaceOf(theme).bg)

/**
 * Un color que se lea sobre el fondo del tema: tal cual si ya se lee y, si no (un verde pastel en un
 * tema claro), acercado al color del texto lo justo. min: contraste mínimo (3 = texto pequeño legible).
 * bg: el fondo que tiene debajo, si no es el del tema.
 */
export const inkOn = (theme: Theme, color: Color, min = 3, bg?: string) => {
  const s = surfaceOf(theme)
  return readable(hexOf(color), bg ?? s.bg, s.fg, min)
}

/** Color según el nivel de uso (umbrales en lib/format: LEVELS) */
export const levelColor = (theme: Theme, pct: number) => {
  const level = levelOf(pct)
  return inkOn(
    theme,
    level === "crit"
      ? theme.text.feedback.error.base
      : level === "warn"
        ? theme.text.feedback.warning.base
        : theme.text.feedback.success.base,
  )
}
