// Recuerda las tareas en segundo plano que han terminado. opencode solo lista las que siguen
// corriendo; las terminadas llegan por el evento experimental.job.updated. Se guardan media hora
// para poder resumir lo que hizo un subagente largo; arriba del panel solo se enseñan un minuto.

import type { Plugin } from "@opencode/plugin/tui"
import { REMEMBER_MS, type JobLike } from "../lib/jobs"

type Ctx = Plugin.Context
type State = Record<string, { job: JobLike; at: number }>

export function createJobsStore(ctx: Ctx) {
  const [finished, setFinished] = ctx.storage.memory<State>("finished-jobs", { initial: {} })

  const off = ctx.data.on("experimental.job.updated", (event: { created: number; data: { info: unknown } }) => {
    const job = event.data.info as JobLike
    if (!job || job.status === "running") return
    const now = Date.now()
    setFinished((d) => {
      d[job.id] = { job: JSON.parse(JSON.stringify(job)), at: event.created || now }
      for (const [id, f] of Object.entries(d)) if (now - f.at > REMEMBER_MS) delete d[id]
    })
  })

  return {
    /** Terminadas hace poco de estas sesiones */
    finished: (sessionIDs: ReadonlySet<string>): { job: JobLike; at: number }[] =>
      (Object.values(finished) as { job: JobLike; at: number }[]).filter((f) => sessionIDs.has(f.job.sessionID)),
    dispose: () => off(),
  }
}

export type JobsStore = ReturnType<typeof createJobsStore>
