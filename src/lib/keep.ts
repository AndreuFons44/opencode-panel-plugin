// Cuánto se queda a la vista lo que acaba: la opción «Cuánto se queda a la vista» de Revisión de código y de Tareas.

export const KEEP_CHOICES: [string, string][] = [
  ["1m", "1 minuto"],
  ["5m", "5 minutos"],
  ["15m", "15 minutos"],
  ["session", "toda la sesión"],
  ["none", "no se queda"],
]

const DEFAULT_MS = 5 * 60_000
const KEEP_MS: Record<string, number> = { "1m": 60_000, "5m": DEFAULT_MS, "15m": 15 * 60_000, session: Infinity, none: 0 }

/** Si algo que acabó en `end` se sigue enseñando; con una opción desconocida, 5 minutos */
export const stillKept = (end: number, now: number, keep: string | undefined): boolean =>
  now - end < (KEEP_MS[keep ?? ""] ?? DEFAULT_MS)
