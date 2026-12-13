// Pide a opencode el desglose del contexto de una sesión y lo guarda en memoria.
// Se vuelve a pedir al acabar cada paso, al compactar o al activar una skill (con un pequeño retardo
// para no lanzar una petición por cada evento seguido).

import type { Plugin } from "@opencode/plugin/tui"
import { countOfferedSkills, MAX_DETAILS, type ContextUsage } from "../lib/context-buckets"

type Ctx = Plugin.Context
type State = Record<string, ContextUsage | null>

const DELAY = 400

export function createContextUsage(ctx: Ctx) {
  const [state, setState] = ctx.storage.memory<State>("context-usage", { initial: {} })
  const timers = new Map<string, ReturnType<typeof setTimeout>>()
  const requested = new Set<string>()
  // Modelo con el que se pidió el desglose de cada sesión: al cambiarlo, el límite es otro
  const models = new Map<string, string>()

  const fetchNow = async (sessionID: string) => {
    try {
      // Con el texto del prompt se cuentan las skills ofrecidas; topItems lo deja en lo justo
      const info = await ctx.client.experimental.session.contextUsage({ sessionID, topItems: MAX_DETAILS, includeText: true })
      const skillGuide = info.prompt.system.find((p) => p.source.includes("skill"))?.text
      const usage: ContextUsage = {
        measured: info.window.measured,
        limit: info.window.limit,
        compactionTrigger: info.window.compactionTrigger,
        estimated: info.prompt.source === "estimated",
        skillsOffered: skillGuide ? countOfferedSkills(skillGuide) : undefined,
        buckets: info.buckets.map((b) => ({
          id: b.id,
          tokens: b.tokens,
          count: b.count,
          items: b.items.map((i) => ({ label: i.label, tokens: i.tokens })),
        })),
      }
      setState((d) => {
        d[sessionID] = usage
      })
    } catch {
      // API experimental: si no está o falla, el panel usa el desglose por tokens de siempre
      setState((d) => {
        d[sessionID] = null
      })
    }
  }

  const refresh = (sessionID: string) => {
    clearTimeout(timers.get(sessionID))
    timers.set(
      sessionID,
      setTimeout(() => {
        timers.delete(sessionID)
        void fetchNow(sessionID)
      }, DELAY),
    )
  }

  const onSession = (event: { data: { sessionID: string } }) => {
    if (requested.has(event.data.sessionID)) refresh(event.data.sessionID)
  }
  const offs = [
    ctx.data.on("session.step.ended", onSession),
    ctx.data.on("session.compaction.ended", onSession),
    ctx.data.on("session.skill.activated", onSession),
  ]

  return {
    /**
     * Desglose de la sesión; la primera vez lanza la petición y devuelve undefined hasta que llega.
     * model: el modelo elegido ahora; si cambia, se vuelve a pedir (el límite de contexto es otro).
     */
    get(sessionID: string, model?: string): ContextUsage | null | undefined {
      const modelChanged = model !== undefined && models.has(sessionID) && models.get(sessionID) !== model
      if (model !== undefined) models.set(sessionID, model)
      if (!requested.has(sessionID) || modelChanged) {
        requested.add(sessionID)
        refresh(sessionID)
      }
      return state[sessionID]
    },
    dispose() {
      offs.forEach((off) => off())
      timers.forEach((t) => clearTimeout(t))
    },
  }
}

export type ContextUsageStore = ReturnType<typeof createContextUsage>
