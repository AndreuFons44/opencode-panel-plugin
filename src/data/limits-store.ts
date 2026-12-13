// Guarda en disco el último dato de cada ventana de límites de Claude.
// Los límites son de la cuenta, no de la sesión: se recuerdan aunque cambies de sesión o reinicies.

import type { Plugin } from "@opencode/plugin/tui"
import { latestByWindow, rateLimitIn, type LimitSample, type WindowKey } from "../lib/limits"

type Ctx = Plugin.Context
type Stored = Partial<Record<WindowKey, LimitSample>>

export function createLimitsStore(ctx: Ctx) {
  const [stored, setStored] = ctx.storage.store<Stored>("claude-limits", { initial: {} })

  /** Guarda una muestra si es más reciente que la que había para su ventana */
  const remember = (sample: LimitSample) => {
    const next = latestByWindow([...Object.values(stored).filter((s): s is LimitSample => !!s), sample])
    const changed = (Object.keys(next) as WindowKey[]).filter((k) => next[k] !== stored[k])
    if (!changed.length) return
    // Si no se puede guardar en disco, el dato sigue en memoria: no hace falta avisar
    Promise.resolve(
      setStored((draft) => {
        for (const k of changed) draft[k] = JSON.parse(JSON.stringify(next[k]))
      }),
    ).catch(() => {})
  }

  // Cada paso del asistente (también los que fallan por llegar al tope) trae el rate limit en `native`
  const onStep = (event: { created: number; data: { sessionID: string; assistantMessageID: string; native?: unknown } }) => {
    const info = rateLimitIn(event.data.native)
    if (!info) return
    const message = ctx.data.session.message.get(event.data.sessionID, event.data.assistantMessageID)
    const providerID = message?.type === "assistant" ? message.model.providerID : undefined
    remember({ at: event.created, info, providerID })
  }
  const offEnded = ctx.data.on("session.step.ended", onStep)
  const offFailed = ctx.data.on("session.step.failed", onStep)

  return {
    stored: () => stored,
    dispose: () => {
      offEnded()
      offFailed()
    },
  }
}

export type LimitsStore = ReturnType<typeof createLimitsStore>
