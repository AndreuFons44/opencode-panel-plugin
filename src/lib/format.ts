// Formato de números, tiempos y barras. Funciones puras, sin dependencias de opencode.

/** 1234 → "1.2k", 2_000_000 → "2M" */
export const tokens = (value?: number): string => {
  const v = value ?? 0
  // Desde 999 500 los miles redondearían a "1000k": ya es "1M"
  if (v >= 999_500) return `${trim(v / 1_000_000)}M`
  if (v >= 1_000) return `${trim(v / 1_000)}k`
  return String(Math.round(v))
}
const trim = (v: number) => (v >= 100 ? v.toFixed(0) : v.toFixed(1).replace(/\.0$/, ""))

export const percent = (value: number, digits = 0) => `${value.toFixed(digits)}%`

export const clamp = (value: number, min = 0, max = 100) => Math.max(min, Math.min(max, value))

/** Tiempo transcurrido: "12s", "5m", "3h", "2d" */
export const ago = (ms: number, now = Date.now()): string => {
  // Cada unidad se decide con el valor ya redondeado: 59m 40s es "1h", no "60m"
  const s = Math.max(0, Math.round((now - ms) / 1000))
  if (s < 60) return `${s}s`
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m`
  const h = Math.round(s / 3600)
  if (h < 24) return `${h}h`
  return `${Math.round(s / 86400)}d`
}

const DAYS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"]
const pad = (v: number) => String(v).padStart(2, "0")

/** Hasta un momento futuro: "en 42m", "en 2h 05m", o "lun 14:00" si queda más de un día */
export const until = (ms: number | undefined, now = Date.now()): string => {
  if (!ms) return ""
  const mins = Math.max(0, Math.round((ms - now) / 60000))
  if (mins < 60) return `en ${mins}m`
  if (mins < 24 * 60) return `en ${Math.floor(mins / 60)}h ${pad(mins % 60)}m`
  const d = new Date(ms)
  return `${DAYS[d.getDay()]} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/**
 * Hora a la que llega ms: "a las 18:05" hoy, "mañana a las 09:00", "el jue a las 09:00" esta semana y,
 * a 7 días o más (el mismo día de la semana que hoy), con el número: "el mar 22 a las 09:00"
 */
export const atTime = (ms: number | undefined, now = Date.now()): string => {
  if (!ms) return ""
  const d = new Date(ms)
  const hhmm = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const days = Math.round((day(d) - day(new Date(now))) / 86_400_000)
  if (days <= 0) return `a las ${hhmm}`
  if (days === 1) return `mañana a las ${hhmm}`
  if (days < 7) return `el ${DAYS[d.getDay()]} a las ${hhmm}`
  return `el ${DAYS[d.getDay()]} ${d.getDate()} a las ${hhmm}`
}

/** Dólares: "$0.42", "$12.30", "$123"; por debajo de un céntimo, "<$0.01" */
export const money = (usd: number): string => {
  if (usd > 0 && usd < 0.01) return "<$0.01"
  return usd >= 100 ? `$${usd.toFixed(0)}` : `$${usd.toFixed(2)}`
}

/** Duración en segundos: "42s", "1m 10s", "2h 05m" */
export const duration = (secs: number): string => {
  const s = Math.round(secs)
  if (s < 60) return `${s}s`
  if (s < 3600) return `${Math.floor(s / 60)}m ${pad(s % 60)}s`
  return `${Math.floor(s / 3600)}h ${pad(Math.floor((s % 3600) / 60))}m`
}

/** Velocidad en tok/s con un decimal si es pequeña */
export const speed = (value: number) => (value >= 100 ? value.toFixed(0) : value.toFixed(1))

// ---------- barras ----------

/** Barra de progreso estilo Claude Code: bloques llenos + medio bloque + vacío */
export const progress = (pct: number, width: number) => {
  const cells = (clamp(pct) / 100) * width
  const full = Math.floor(cells)
  const half = cells - full >= 0.5 && full < width ? 1 : 0
  return { full: "█".repeat(full) + (half ? "▌" : ""), empty: " ".repeat(Math.max(0, width - full - half)) }
}

/**
 * Reparte `width` celdas entre segmentos según su valor sobre `total`.
 * Cada segmento con valor > 0 recibe al menos 1 celda; nunca se pasa del ancho.
 */
export const segments = <T extends { value: number }>(items: readonly T[], total: number, width: number) => {
  const out: (T & { cells: number })[] = []
  let used = 0
  if (total <= 0) return { parts: out, free: width }
  for (const item of items) {
    if (item.value <= 0) continue
    const cells = Math.min(width - used, Math.max(1, Math.round((item.value / total) * width)))
    if (cells <= 0) break
    out.push({ ...item, cells })
    used += cells
  }
  return { parts: out, free: width - used }
}

const SPARK = "▁▂▃▄▅▆▇█"
/** Minigráfico de barras: ▁▃▅█ */
export const sparkline = (values: readonly number[]) => {
  const max = Math.max(1, ...values)
  return values.map((v) => SPARK[Math.min(SPARK.length - 1, Math.floor((v / max) * (SPARK.length - 1)))]).join("")
}

// ---------- textos ----------

/** Corta un texto largo con "…" para que quepa en `max` columnas */
/** Dónde se puede partir un texto sin espacios (un patrón de grep, una ruta…): justo después de estos */
const BREAK_AFTER = /[|/,;&]/

/**
 * Parte un texto en líneas: la primera de `first` columnas y las demás de `rest`, como mucho `max`
 * (la última se recorta con «…»). Parte por espacios o, si queda más a la derecha, tras | / , ; &,
 * y solo a media palabra si no hay otra.
 */
export function wrapLines(text: string, first: number, rest = first, max = Infinity): string[] {
  const out: string[] = []
  let s = text.replace(/\s+/g, " ").trim()
  while (s.length) {
    const w = Math.max(1, out.length ? rest : first)
    if (s.length <= w) {
      out.push(s)
      break
    }
    if (out.length >= max - 1) {
      out.push(clip(s, w))
      break
    }
    const space = s.lastIndexOf(" ", w)
    let mark = -1
    for (let i = w - 1; i > 0; i--)
      if (BREAK_AFTER.test(s[i]!)) {
        mark = i
        break
      }
    const cut = Math.max(space, mark + 1)
    if (cut <= 0) {
      out.push(s.slice(0, w))
      s = s.slice(w)
    } else {
      out.push(s.slice(0, cut).trimEnd())
      s = s.slice(cut).trimStart()
    }
  }
  return out
}

export const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, Math.max(1, max - 1))}…` : s)

/** "1 activa", "3 activas" */
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Parte de un total en %: "0.8%", "12%", "<0.1%"; vacío si no hay total */
export const share = (value: number, total: number) => {
  if (!total) return ""
  const pct = (value / total) * 100
  return pct > 0 && pct < 0.1 ? "<0.1%" : percent(pct, pct < 10 ? 1 : 0)
}

/** Umbrales de aviso (% usado): verde → amarillo → rojo */
export const LEVELS = { warn: 60, crit: 85 }
export type Level = "ok" | "warn" | "crit"
export const levelOf = (pct: number): Level => (pct >= LEVELS.crit ? "crit" : pct >= LEVELS.warn ? "warn" : "ok")

/**
 * Recorta `text` para que quepa en una fila de `width` columnas junto a lo demás que va en ella
 * (prefijos como "✓ " o "  └ ", el valor de la derecha…), dejando un espacio de separación.
 */
export const fit = (text: string, width: number, ...rest: string[]) =>
  clip(text, Math.max(1, width - rest.reduce((n, s) => n + s.length, 0) - 1))
