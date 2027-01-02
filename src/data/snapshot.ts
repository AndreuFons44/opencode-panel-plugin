// Reúne en un solo objeto todo lo que pinta el panel. Se calcula UNA vez por cambio
// (el panel lo envuelve en createMemo), no en cada fila como el plugin antiguo.

import type { FirstMessageStore } from "./first-message"
import type { Plugin } from "@opencode/plugin/tui"
import { companyOf, isClaudeSubscription, type Company } from "../lib/brands"
import { extraOf, latestByWindow, rateLimitIn, toWindow, type Extra, type LimitSample, type Window } from "../lib/limits"
import {
  averageSpeed,
  cacheHit,
  contextOf,
  lastUsage,
  turnSpeed,
  turnsOf,
  workOf,
  type Context,
  type Msg,
  type Tokens,
  type Turn,
  type Work, descendantsOf, onlyLatest, sessionTotal } from "../lib/session"
import { categoriesOf, reserveOf, type Category } from "../lib/context-buckets"
import { skillsUsed, toolUsage, type SkillUse, type ToolMsg, type ToolUsage } from "../lib/tools"
import { todoList, type TodoList } from "../lib/todos"
import { activityOf, type JobLike } from "../lib/jobs"
import { otherModels } from "../lib/model"
import { mcpRows, type McpRow } from "../lib/mcp"
import { reviewsOf, type Changes, type Review } from "../lib/review"
import type { ChangesStore } from "./changes-store"
import type { ContextUsageStore } from "./context-usage"
import type { JobsStore } from "./jobs-store"
import type { LimitsStore } from "./limits-store"

type Ctx = Plugin.Context

export type Snapshot = {
  running: boolean
  company: Company
  modelName: string
  providerName: string
  effort?: string
  /** Lo que opencode sabe del modelo; lo que no, sin definir */
  model: {
    limit?: number
    /** Los demás modelos con turnos en la conversación */
    others: { name: string; turns: number }[]
  }
  context: Context
  /** Desglose por categorías (herramientas, MCP, skills…); undefined si opencode no lo da */
  breakdown?: {
    used: number
    limit: number
    reserve: number
    /** Tokens a los que opencode compacta sola */
    trigger?: number
    /** El desglose es estimado */
    estimated: boolean
    categories: Category[]
  }
  /** Herramientas usadas en la sesión */
  tools: ToolUsage
  /** Tareas en segundo plano: las que corren y las terminadas hace poco (sin filtrar por tiempo) */
  jobs: { running: JobLike[]; finished: { job: JobLike; at: number }[] }
  /** Servidores MCP con su estado y su uso en la sesión */
  mcp: McpRow[]
  /** Skills activadas en la sesión, la más reciente primero */
  skills: SkillUse[]
  /** Lista de tareas del modelo (todowrite); undefined si no hay */
  todos?: TodoList
  /** Revisiones en marcha o, si no hay, la última acabada */
  reviews: Review[]
  /** Cambios sin commit de la carpeta de la sesión; undefined si no hay git */
  changes?: Changes
  totals?: Tokens
  /** Los subagentes de la sesión (también los de sus subagentes) y sus tokens, que no van en `totals` */
  subagents: { count: number; tokens: number }
  /** Lo que lleva gastado la sesión en dólares, según opencode (0 con suscripción o modelos locales) */
  cost: number
  cacheHit: number
  turns: Turn[]
  /** opencode solo tiene cargados los últimos mensajes: lo que se cuenta a partir de ellos no es de toda la sesión */
  partial: boolean
  /** El trabajo en curso (solo vale si running) */
  work?: Work
  lastSpeed: number
  avgSpeed: number
  limits: {
    /** El modelo activo usa la suscripción de Claude */
    applies: boolean
    five?: Window
    week?: Window
    /** El uso extra, si Claude lo dice */
    extra?: Extra
    /** Momento del dato más reciente */
    at?: number
  }
}

/** Las APIs experimentales pueden no estar: si fallan, se usa el valor por defecto */
const safe = <T,>(fn: () => T, fallback: T): T => {
  try {
    return fn() ?? fallback
  } catch {
    return fallback
  }
}

/** Cuánto se espera para volver a pedir los mensajes de una sesión si falla */
const RETRY = 5000

const EFFORT: Record<string, string> = {
  none: "sin razonar",
  minimal: "mínimo",
  low: "bajo",
  medium: "medio",
  high: "alto",
  xhigh: "muy alto",
  max: "máximo",
}

export function createSnapshot(ctx: Ctx, limitsStore: LimitsStore, contextUsage: ContextUsageStore, jobsStore: JobsStore, changesStore: ChangesStore, firstMessage: FirstMessageStore) {
  // Pide al servidor los mensajes de una sesión la primera vez que se ven vacíos
  const synced = new Set<string>()
  // opencode da por "completed" un comando en segundo plano aunque falle: el código de salida
  // solo llega en el mensaje con su resultado (metadata.exit). Se buscan en la sesión y su familia.
  const failedShells = (sessionID: string): Set<string> => {
    const ids = new Set<string>()
    for (const id of [sessionID, ...safe(() => ctx.data.session.family(sessionID), [] as string[])])
      for (const m of messages(id) as unknown as { metadata?: { source?: string; jobID?: string; exit?: number } }[]) {
        const meta = m.metadata
        if (meta?.source === "shell" && meta.jobID && typeof meta.exit === "number" && meta.exit !== 0) ids.add(meta.jobID)
      }
    return ids
  }

  const messages = (sessionID: string): Msg[] => {
    const list = ctx.data.session.message.list(sessionID) ?? []
    if (!list.length && !synced.has(sessionID)) {
      synced.add(sessionID)
      // Si falla, se puede volver a pedir, pero no en cada repintado
      ctx.data.session.message.sync(sessionID).catch(() => setTimeout(() => synced.delete(sessionID), RETRY))
    }
    return list as unknown as Msg[]
  }

  /** Cuántos subagentes cuelgan de una sesión y los tokens que llevan: opencode no los suma a los de la sesión */
  const subagentsOf = (sessionID: string) => {
    const family = safe(() => ctx.data.session.family(sessionID), [] as string[])
    const ids = descendantsOf(sessionID, family, (id) => (ctx.data.session.get(id) as { parentID?: string } | undefined)?.parentID)
    return { count: ids.length, tokens: ids.reduce((n, id) => n + sessionTotal(ctx.data.session.get(id)?.tokens), 0) }
  }

  const modelInfo = (providerID?: string, modelID?: string) =>
    providerID
      ? ctx.data.location.model.list()?.find((m) => m.providerID === providerID && (m.modelID === modelID || m.id === modelID))
      : undefined
  const providerInfo = (providerID?: string) =>
    providerID ? ctx.data.location.provider.list()?.find((p) => p.id === providerID) : undefined

  return (sessionID: string | undefined): Snapshot => {
    const list = sessionID ? messages(sessionID) : []
    const session = sessionID ? ctx.data.session.get(sessionID) : undefined

    // Modelo: el elegido en el prompt (con su variante); si no, el del último paso o el de la sesión
    const selected = ctx.ui.model.current()
    const lastModel = [...list].reverse().find((m) => m.type === "assistant" && m.model)?.model ?? session?.model
    const ref = selected
      ? { providerID: selected.providerID, modelID: selected.modelID, variant: selected.variant }
      : lastModel
        ? { providerID: lastModel.providerID, modelID: lastModel.id, variant: lastModel.variant }
        : undefined
    const model = modelInfo(ref?.providerID, ref?.modelID)
    const provider = providerInfo(ref?.providerID)
    const settings = provider?.settings as Record<string, unknown> | undefined
    const company = companyOf({
      providerID: ref?.providerID ?? "",
      modelID: ref?.modelID,
      modelName: model?.name,
      modelFamily: model?.family,
      providerName: provider?.name,
      providerPackage: provider?.package,
      baseURL: typeof settings?.baseURL === "string" ? settings.baseURL : undefined,
    })
    const variants = ctx.ui.model.variant.list()

    const turns = turnsOf(list)
    const last = turns[turns.length - 1]

    // Límites: lo guardado en disco + lo que traigan los mensajes de esta sesión y sus subagentes
    const samples: LimitSample[] = Object.values(limitsStore.stored()).filter((s): s is LimitSample => !!s)
    if (sessionID)
      for (const id of new Set([sessionID, ...safe(() => ctx.data.session.family(sessionID), [] as string[])]))
        for (const m of id === sessionID ? list : messages(id)) {
          const info = m.type === "assistant" ? rateLimitIn(m.native) : undefined
          if (info) samples.push({ at: m.time.completed ?? m.time.created, info, providerID: m.model?.providerID })
        }
    const latest = latestByWindow(samples)
    const limitProvider = latest.five_hour?.providerID ?? latest.seven_day?.providerID

    const mcpServers = ctx.data.location.mcp.server.list() ?? []
    const failed = sessionID ? failedShells(sessionID) : new Set<string>()
    const tools = toolUsage(
      list as unknown as ToolMsg[],
      mcpServers.map((s) => s.name),
    )
    const usage = sessionID ? contextUsage.get(sessionID) : undefined
    // opencode mide el desglose con el modelo de la última respuesta. Si se ha elegido otro y aún no ha
    // respondido, el límite es el del elegido; su punto de compactación no se sabe hasta que responda.
    const other = !!selected && !!lastModel && (selected.providerID !== lastModel.providerID || selected.modelID !== lastModel.id)
    const otherLimit = other && model?.limit.context ? model.limit.context : undefined
    const isCurrent = (m: { providerID: string; id: string }) =>
      m.providerID === ref?.providerID && (m.id === ref?.modelID || m.id === model?.id || m.id === model?.modelID)
    const breakdown = usage
      ? {
          used: usage.measured,
          limit: otherLimit ?? usage.limit,
          reserve: otherLimit ? 0 : reserveOf(usage),
          trigger: otherLimit ? undefined : usage.compactionTrigger,
          estimated: usage.estimated,
          categories: categoriesOf(
            usage,
            mcpServers.filter((s) => s.status.status === "connected").map((s) => s.name),
            Object.fromEntries(mcpServers.flatMap((s) => (s.title ? [[s.name, s.title]] : []))),
          ),
        }
      : undefined

    const running = sessionID ? ctx.data.session.status(sessionID) === "running" : false
    const directory = session?.location?.directory

    return {
      running,
      company,
      modelName: model?.name ?? ref?.modelID ?? "Sin modelo",
      providerName: provider?.name ?? ref?.providerID ?? "—",
      effort: ref?.variant ? (EFFORT[ref.variant] ?? ref.variant) : variants.length ? "por defecto" : undefined,
      model: {
        limit: model?.limit.context || undefined,
        others: otherModels(turns, isCurrent).map((m) => ({ name: modelInfo(m.providerID, m.id)?.name ?? m.id, turns: m.turns })),
      },
      context: contextOf(lastUsage(list), model?.limit.context ?? 0),
      breakdown,
      tools,
      jobs: {
        running: sessionID
          ? safe(() => ctx.data.job.list(sessionID) as unknown as JobLike[], []).map((job) =>
              // De cada subagente se mira su sesión hija para saber en qué anda
              job.kind === "subagent" && job.childSessionID
                ? { ...job, activity: activityOf(messages(job.childSessionID) as never) }
                : job,
            )
          : [],
        finished: sessionID
          ? jobsStore.finished(new Set([sessionID, ...safe(() => ctx.data.session.family(sessionID), [] as string[])])).map((f) =>
              f.job.kind === "shell" && failed.has(f.job.id)
                ? { ...f, job: { ...f.job, status: "error" } }
                : f.job.kind === "subagent" && f.job.childSessionID
                ? {
                    ...f,
                    job: {
                      ...f.job,
                      // opencode da el trabajo por terminado al acabar su primer turno, pero el subagente
                      // se despierta otra vez cuando acaba un comando suyo: mientras su sesión trabaje, sigue activo
                      status: safe(() => ctx.data.session.status(f.job.childSessionID!), "idle") === "running" ? "running" : f.job.status,
                      activity: activityOf(messages(f.job.childSessionID) as never),
                    },
                  }
                : f,
            )
          : [],
      },
      mcp: mcpRows(mcpServers, tools.mcp),
      skills: skillsUsed(list as unknown as ToolMsg[]),
      todos: sessionID
        ? todoList(
            list as never,
            safe(() => (ctx.data.session.get(sessionID) as { revert?: { messageID?: string } } | undefined)?.revert?.messageID, undefined),
          )
        : undefined,
      reviews: reviewsOf(
        list as never,
        running,
        (id) => messages(id) as never,
        (id) => safe(() => ctx.data.session.status(id), "idle") === "running",
      ),
      changes: (directory ? changesStore.get(directory) : undefined) ?? undefined,
      totals: session?.tokens,
      subagents: sessionID ? subagentsOf(sessionID) : { count: 0, tokens: 0 },
      cost: Number((session as { cost?: number } | undefined)?.cost) || 0,
      cacheHit: cacheHit(session?.tokens),
      turns,
      partial: !!sessionID && list.length > 0 && onlyLatest(list as readonly { id?: string }[], firstMessage.get(sessionID)),
      work: workOf(list),
      lastSpeed: last ? turnSpeed(last) : 0,
      avgSpeed: averageSpeed(turns),
      limits: {
        applies: !!ref && (isClaudeSubscription(ref.providerID) || ref.providerID === limitProvider),
        five: toWindow(latest.five_hour?.info),
        week: toWindow(latest.seven_day?.info),
        extra: extraOf([latest.five_hour, latest.seven_day]),
        at: Math.max(latest.five_hour?.at ?? 0, latest.seven_day?.at ?? 0) || undefined,
      },
    }
  }
}
