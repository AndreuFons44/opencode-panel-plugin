// Cambios sin commit de la carpeta de cada sesión, según el git que lee opencode.
// Se vuelven a pedir cuando cambia un archivo o la rama y al acabar cada paso, juntando los avisos
// seguidos. Un commit hecho fuera de opencode no avisa: para eso se repasa cada medio minuto.

import type { Plugin } from "@opencode/plugin/tui"
import { changesOf, type ChangedFile, type Changes } from "../lib/review"

type Ctx = Plugin.Context

const DELAY = 600
const EVERY = 30_000

/** wanted: si la sección se ve y enseña los cambios; si no, no se pregunta a git */
export function createChangesStore(ctx: Ctx, wanted: () => boolean) {
  const [state, setState] = ctx.storage.memory<Record<string, Changes | null>>("changes", { initial: {} })
  /** La carpeta que se está viendo: solo se repasa esa */
  let current: string | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  const fetchNow = async (directory: string) => {
    let next: Changes | null = null
    try {
      const res = await ctx.client.vcs.status({ location: { directory } })
      next = changesOf(res.data as ChangedFile[])
    } catch {
      // Sin git o sin esta API: la sección se queda solo con el review
    }
    // Sin cambios no se toca, para no volver a pintar el panel porque sí
    if (JSON.stringify(state[directory]) !== JSON.stringify(next))
      setState((d) => {
        d[directory] = next
      })
  }

  const refresh = () => {
    clearTimeout(timer)
    timer = setTimeout(() => current && void fetchNow(current), DELAY)
  }

  const offs = [
    ctx.data.on("filesystem.changed", refresh),
    ctx.data.on("vcs.branch.updated", refresh),
    ctx.data.on("session.step.ended", refresh),
  ]
  const interval = setInterval(refresh, EVERY)

  return {
    /** Cambios de la carpeta; undefined hasta que llegan, null si no hay git */
    get(directory: string): Changes | null | undefined {
      if (!wanted()) {
        current = undefined
        return undefined
      }
      if (directory !== current) {
        current = directory
        refresh()
      }
      return state[directory]
    },
    dispose() {
      offs.forEach((off) => off())
      clearTimeout(timer)
      clearInterval(interval)
    },
  }
}

export type ChangesStore = ReturnType<typeof createChangesStore>
