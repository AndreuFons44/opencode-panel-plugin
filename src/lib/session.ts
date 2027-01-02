// Cálculos sobre los mensajes de una sesión: contexto, turnos y velocidad. Funciones puras.
// Los tipos son mínimos (solo lo que se usa) para poder probar esto sin opencode.

export type Tokens = { input: number; output: number; reasoning: number; cache: { read: number; write: number } }

export type Msg = {
  type: string
  status?: string
  /** Cómo acabó el turno (mensajes «idle»): succeeded, failed o interrupted */
  outcome?: string
  time: { created: number; firstToken?: number; completed?: number }
  model?: { providerID: string; id: string; variant?: string }
  tokens?: Tokens
  native?: unknown
  /** Lo que escribió el usuario (mensajes «user») */
  text?: string
}

export type Assistant = Msg & { type: "assistant"; tokens: Tokens }

const isAssistant = (m: Msg): m is Assistant => m.type === "assistant" && !!m.tokens

// ---------- contexto ----------

export type ContextPart = { key: string; label: string; value: number }

export type Context = {
  used: number
  limit: number
  pct: number
  /** Desglose del último paso, en el orden en que se pinta */
  parts: ContextPart[]
}

/**
 * Lo que ocupa el contexto ahora: el último paso del asistente con tokens, siempre que no haya
 * una compactación completada después (en ese caso el contexto se acaba de vaciar).
 */
export function lastUsage(messages: readonly Msg[]): Assistant | undefined {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i]
    if (m.type === "compaction" && m.status === "completed") return undefined
    if (isAssistant(m)) return m
  }
  return undefined
}

export function contextOf(last: Assistant | undefined, limit: number): Context {
  const t = last?.tokens
  const parts: ContextPart[] = t
    ? [
        { key: "cacheRead", label: "Historial en caché", value: t.cache.read },
        { key: "cacheWrite", label: "Escrito en caché", value: t.cache.write },
        { key: "input", label: "Entrada nueva", value: t.input },
        { key: "output", label: "Respuesta", value: t.output + t.reasoning },
      ]
    : []
  const used = parts.reduce((sum, p) => sum + p.value, 0)
  return { used, limit, pct: limit ? Math.min(100, (used / limit) * 100) : 0, parts }
}

/** Si solo están cargados los últimos mensajes: el primero de la lista no es el primero de la conversación */
export const onlyLatest = (messages: readonly { id?: string }[], firstID: string | undefined): boolean =>
  !!firstID && !!messages.length && !messages.some((m) => m.id === firstID)

// ---------- turnos ----------

/**
 * Un turno = lo que hace el asistente desde un mensaje del usuario hasta que para (puede tener varios pasos).
 * Si luego lo reanuda otra cosa (p. ej. el resultado de un subagente), es otro turno: la espera no cuenta.
 */
export type Turn = {
  index: number
  start: number
  end?: number
  steps: number
  input: number
  output: number
  cacheRead: number
  /** tokens escritos en todo el turno (salida + razonamiento de todos los pasos) */
  written: number
  /** tokens generados en los pasos con tiempos: solo para la velocidad, va con genSecs */
  generated: number
  /** segundos generando (del primer token al final de cada paso) */
  genSecs: number
  model?: { providerID: string; id: string }
  /** Lo que pidió el usuario; sin definir si el turno lo reanudó otra cosa */
  asked?: string
  /** Segundos desde que se pide hasta el primer token, en el primer paso */
  wait?: number
  /** Se paró antes de terminar: interrumpido o con un fallo */
  cut?: boolean
}

export function turnsOf(messages: readonly Msg[]): Turn[] {
  const turns: Turn[] = []
  let current: Turn | undefined
  let asked: string | undefined
  for (const m of messages) {
    if (m.type === "user") {
      current = undefined
      asked = m.text
      continue
    }
    if (m.type === "idle") {
      if (current && m.outcome && m.outcome !== "succeeded") current.cut = true
      current = undefined
      continue
    }
    if (!isAssistant(m)) continue
    if (!current) {
      current = {
        index: turns.length + 1,
        start: m.time.created,
        steps: 0,
        input: 0,
        output: 0,
        cacheRead: 0,
        written: 0,
        generated: 0,
        genSecs: 0,
        asked,
        wait: m.time.firstToken ? Math.max(0, (m.time.firstToken - m.time.created) / 1000) : undefined,
      }
      asked = undefined
      turns.push(current)
    }
    const t = m.tokens
    current.steps++
    current.input += t.input + t.cache.read + t.cache.write
    current.output += t.output
    current.written += t.output + t.reasoning
    current.cacheRead += t.cache.read
    current.end = m.time.completed ?? current.end
    current.model = m.model ? { providerID: m.model.providerID, id: m.model.id } : current.model
    const secs = stepSeconds(m)
    if (secs > 0) {
      current.genSecs += secs
      current.generated += t.output + t.reasoning
    }
  }
  return turns
}

/** Lo que está haciendo ahora: desde cuándo, y si ya ha acabado o empezado algún paso con tokens */
export type Work = { start: number; stepped: boolean }

/**
 * El trabajo en curso: desde el último mensaje del usuario, o desde lo que lo ha reanudado (p. ej. el
 * resultado de un subagente). undefined si lo último es «idle»: el turno acabó y el nuevo aún no está
 * en la lista. Que un paso haya acabado no significa que haya acabado el turno.
 */
export function workOf(messages: readonly Msg[]): Work | undefined {
  let work: Work | undefined
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i]
    if (m.type === "idle") break
    if (m.type !== "user" && m.type !== "synthetic" && m.type !== "assistant") continue
    work = { start: m.time.created, stepped: !!work?.stepped || isAssistant(m) }
    if (m.type === "user") break
  }
  return work
}

const stepSeconds = (m: Msg) =>
  m.time.firstToken && m.time.completed ? Math.max(0, (m.time.completed - m.time.firstToken) / 1000) : 0

export const turnSpeed = (t: Turn) => (t.genSecs > 0 ? t.generated / t.genSecs : 0)

/** Media ponderada de la sesión: tokens generados / segundos generando */
export function averageSpeed(turns: readonly Turn[]) {
  const gen = turns.reduce((s, t) => s + t.generated, 0)
  const secs = turns.reduce((s, t) => s + t.genSecs, 0)
  return secs > 0 ? gen / secs : 0
}

/** Acierto de caché: lo leído de caché sobre todo lo que entró */
export const cacheHit = (t?: Tokens) => {
  if (!t) return 0
  const total = t.input + t.cache.read + t.cache.write
  return total ? (t.cache.read / total) * 100 : 0
}

/** Todos los tokens de la sesión: entrada, salida, razonamiento y caché */
export const sessionTotal = (t?: Tokens) => (t ? t.input + t.output + t.reasoning + t.cache.read + t.cache.write : 0)

/** Las sesiones que cuelgan de una: sus subagentes y los de ellos. `parentOf`: la madre de cada sesión */
export function descendantsOf(id: string, family: readonly string[], parentOf: (id: string) => string | undefined): string[] {
  const out = new Set<string>()
  for (let size = -1; size !== out.size; ) {
    size = out.size
    for (const x of family) {
      const parent = parentOf(x)
      if (x !== id && parent && (parent === id || out.has(parent))) out.add(x)
    }
  }
  return [...out]
}

/** Si el modelo usa caché (los locales no: entonces no se enseñan esas filas) */
export const usesCache = (t?: Tokens) => !!t && t.cache.read + t.cache.write > 0
