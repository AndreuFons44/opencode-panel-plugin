// El primer mensaje de cada conversación. opencode solo tiene cargados los últimos: comparando con este se sabe si
// faltan los de antes, y entonces el panel avisa de que sus cuentas son solo de los últimos.

import type { Plugin } from "@opencode/plugin/tui"

/** Cuánto se espera para volver a pedirlo si falla */
const RETRY = 5000

export function createFirstMessage(ctx: Plugin.Context) {
  const [ids, setIds] = ctx.storage.memory<Record<string, string>>("first-message", { initial: {} })
  const asked = new Set<string>()

  return {
    /** Su id; la primera vez lo pide y devuelve undefined hasta que llega */
    get(sessionID: string): string | undefined {
      if (!ids[sessionID] && !asked.has(sessionID)) {
        asked.add(sessionID)
        ctx.client.message
          .list({ sessionID, limit: 1, order: "asc" })
          .then((res) => {
            const id = res.data[0]?.id
            if (id) setIds((d) => void (d[sessionID] = id))
          })
          .catch(() => setTimeout(() => asked.delete(sessionID), RETRY))
      }
      return ids[sessionID]
    },
  }
}

export type FirstMessageStore = ReturnType<typeof createFirstMessage>
