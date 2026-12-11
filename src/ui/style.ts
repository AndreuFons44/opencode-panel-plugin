// Medidas y colores del panel. Cambia aquí el aspecto general sin tocar las secciones.

import type { Plugin } from "@opencode/plugin/tui"
import { levelOf } from "../lib/format"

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

/** Color según el nivel de uso (umbrales en lib/format: LEVELS) */
export const levelColor = (theme: Theme, pct: number) => {
  const level = levelOf(pct)
  return level === "crit"
    ? theme.text.feedback.error.base
    : level === "warn"
      ? theme.text.feedback.warning.base
      : theme.text.feedback.success.base
}
