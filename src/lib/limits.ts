// Límites de la suscripción de Claude (ventana de 5 h y semanal). Funciones puras.
//
// El proveedor claude-agent de opencode guarda en cada respuesta el último `rate_limit_info` que manda
// el SDK de Claude Agent (dentro de `native`). Cada evento describe UNA ventana (rateLimitType), así que
// se guarda el más reciente de cada una por separado.

import { percent } from "./format.ts"
export type WindowKey = "five_hour" | "seven_day"

export type RawLimit = {
  status?: string // "allowed" | "allowed_warning" | "rejected"
  rateLimitType?: string
  utilization?: number // 0–1 (o 0–100 en algunas versiones)
  resetsAt?: number // segundos o milisegundos
  isUsingOverage?: boolean
  [key: string]: unknown
}

export type LimitSample = { at: number; info: RawLimit; providerID?: string }

export type Window = {
  /** % usado (0–100); undefined si el SDK no lo ha mandado */
  pct?: number
  resetsAt?: number
  rejected: boolean
  warning: boolean
  overage: boolean
  /** Cuándo llegó el dato */
  at?: number
}

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v)

/** Busca el rate limit dentro de `native`, esté donde esté el proveedor que lo guardó */
export function rateLimitIn(native: unknown): RawLimit | undefined {
  if (!isRecord(native)) return undefined
  if (isRecord(native.rateLimit)) return native.rateLimit as RawLimit
  if (isRecord(native.rate_limit_info)) return native.rate_limit_info as RawLimit
  for (const value of Object.values(native)) {
    if (isRecord(value) && isRecord(value.rateLimit)) return value.rateLimit as RawLimit
  }
  return undefined
}

/** Ventana a la que pertenece un evento. Los de Opus/Sonnet semanales cuentan como semanal. */
export const windowKeyOf = (info: RawLimit): WindowKey | undefined => {
  const type = info.rateLimitType ?? ""
  if (type === "five_hour") return "five_hour"
  if (type.startsWith("seven_day")) return "seven_day"
  return undefined
}

export function toWindow(info: RawLimit | undefined, now = Date.now()): Window | undefined {
  if (!info) return undefined
  const resetsAt = info.resetsAt ? info.resetsAt * (info.resetsAt < 1e12 ? 1000 : 1) : undefined
  // Si la ventana ya se reinició, el dato guardado no vale: empieza de cero
  if (resetsAt !== undefined && resetsAt <= now)
    return { pct: 0, resetsAt: undefined, rejected: false, warning: false, overage: false }
  const u = info.utilization
  const pct = typeof u === "number" ? Math.max(0, Math.min(100, u <= 1 ? u * 100 : u)) : undefined
  return {
    pct,
    resetsAt,
    rejected: info.status === "rejected",
    warning: info.status === "allowed_warning",
    overage: !!info.isUsingOverage,
  }
}

/**
 * La misma ventana vista ahora: si su reinicio ya pasó, empieza de cero. El dato se calcula cuando
 * opencode cambia algo; en reposo puede pasar la hora de reinicio sin que llegue nada nuevo.
 */
export const fresh = (w: Window | undefined, now = Date.now()): Window | undefined =>
  w?.resetsAt !== undefined && w.resetsAt <= now ? { pct: 0, resetsAt: undefined, rejected: false, warning: false, overage: false } : w

/**
 * Las versiones nuevas del SDK mandan todas las ventanas juntas en `unifiedWindows`
 * ({ five_hour: {utilization, resetsAt, status}, seven_day: {…} }): se separan en una muestra por ventana.
 */
export function splitWindows(sample: LimitSample): LimitSample[] {
  const unified = sample.info.unifiedWindows
  if (!isRecord(unified)) return [sample]
  const out: LimitSample[] = []
  for (const [type, w] of Object.entries(unified)) {
    if (!isRecord(w)) continue
    out.push({
      ...sample,
      info: {
        rateLimitType: type,
        status: typeof w.status === "string" ? w.status : undefined,
        utilization: typeof w.utilization === "number" ? w.utilization : undefined,
        resetsAt: typeof w.resetsAt === "number" ? w.resetsAt : undefined,
        isUsingOverage: sample.info.isUsingOverage,
      },
    })
  }
  return out.length ? out : [sample]
}

/**
 * Junta muestras (guardadas + de los mensajes) y se queda con la más reciente de cada ventana. Si en el
 * mismo momento llegan el límite semanal general y el de un modelo (seven_day_opus…), vale el general.
 */
export function latestByWindow(samples: Iterable<LimitSample>) {
  const out: Partial<Record<WindowKey, LimitSample>> = {}
  for (const s of [...samples].flatMap(splitWindows)) {
    const key = windowKeyOf(s.info)
    if (!key) continue
    const prev = out[key]
    const general = prev?.info.rateLimitType === key && s.info.rateLimitType !== key
    if (!prev || s.at > prev.at || (s.at === prev.at && !general)) out[key] = s
  }
  return out
}

/** Lo que dura cada ventana */
export const WINDOW_MS: Record<WindowKey, number> = { five_hour: 5 * 3_600_000, seven_day: 7 * 86_400_000 }

/** Parte de la ventana que tiene que haber pasado, y % gastado, para que el ritmo diga algo */
const PACE_ELAPSED = 0.1
const PACE_PCT = 5

/**
 * Si al ritmo de ahora (lo gastado desde que empezó la ventana) se llega al reinicio. `out`: cuándo se agota,
 * si es antes. undefined si aún no se puede saber, o si ya se ha llegado al tope.
 */
export function paceOf(w: Window | undefined, length: number, now = Date.now()): { out?: number } | undefined {
  if (!w || w.rejected || w.pct === undefined || w.pct < PACE_PCT || w.pct >= 100 || !w.resetsAt || !w.at) return undefined
  const elapsed = w.at - (w.resetsAt - length)
  if (elapsed < length * PACE_ELAPSED) return undefined
  const out = w.at + ((100 - w.pct) / w.pct) * elapsed
  if (out >= w.resetsAt) return {}
  // Un dato viejo: la hora ya ha pasado y no se sabe si se siguió gastando
  return out > now ? { out } : undefined
}

/** Lo que se enseña a la derecha de cada ventana: "45%", "tope alcanzado", "ok" (sin %) o "—" (sin datos) */
export const windowText = (w: Window | undefined) =>
  !w ? "—" : w.rejected ? "tope alcanzado" : w.pct !== undefined ? percent(w.pct) : "ok"

/** % que llena la barra: entera si se llegó al tope */
export const windowBarPct = (w: Window) => (w.rejected ? 100 : (w.pct ?? 0))
