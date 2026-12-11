/** @jsxImportSource @opentui/solid */
// El panel completo. Calcula el snapshot una sola vez por cambio y se lo pasa a cada sección.
// Para cambiar el orden o quitar una sección, basta con tocar la lista SECTIONS.

import { createMemo, For } from "solid-js"
import type { JSX } from "@opentui/solid"
import type { Snapshot } from "../data/snapshot"
import { Context } from "./sections/Context"
import { Header } from "./sections/Header"
import { Background, hasJobs } from "./sections/Background"
import { History } from "./sections/History"
import { Limits } from "./sections/Limits"
import { Mcp } from "./sections/Mcp"
import { Model } from "./sections/Model"
import { Skills } from "./sections/Skills"
import { Speed } from "./sections/Speed"
import { Tools } from "./sections/Tools"
import { Todos, hasTodos } from "./sections/Todos"
import { Usage } from "./sections/Usage"

type Section = {
  id: string
  view: (props: { s: Snapshot }) => JSX.Element
  /** Si devuelve false, la sección no se pinta */
  when?: (s: Snapshot) => boolean
}

// Orden por grupos, de lo más inmediato a lo acumulado:
//   1. Con qué se trabaja: modelo y contexto
//   2. Qué está pasando ahora: lo que corre en segundo plano y, debajo, el plan (tareas)
//   3. Qué se ha usado en la sesión: herramientas, MCP y skills
//   4. Cuánto se gasta: límites de la suscripción, consumo, velocidad e historial
const SECTIONS: Section[] = [
  // 1. Con qué se trabaja
  { id: "model", view: Model },
  { id: "context", view: Context },

  // 2. Qué está pasando ahora (las dos solo aparecen si hay algo)
  // Mientras haya algo corriendo o recién terminado
  { id: "background", view: Background, when: hasJobs },
  // Si el modelo se ha hecho una lista de tareas
  { id: "todos", view: Todos, when: hasTodos },

  // 3. Qué se ha usado en la sesión
  { id: "tools", view: Tools },
  { id: "mcp", view: Mcp, when: (s) => s.mcp.length > 0 },
  { id: "skills", view: Skills },

  // 4. Cuánto se gasta
  // Solo con la suscripción de Claude, o con un modelo de Claude si ya hay datos guardados
  {
    id: "limits",
    view: Limits,
    when: (s) => s.limits.applies || (s.company.key === "Claude" && !!(s.limits.five || s.limits.week)),
  },
  { id: "usage", view: Usage },
  { id: "speed", view: Speed },
  { id: "history", view: History },
]

export const Panel = (props: { sessionID: string; snapshot: (sessionID: string) => Snapshot }) => {
  const s = createMemo(() => props.snapshot(props.sessionID))
  return (
    <box flexDirection="column" paddingBottom={1}>
      <Header s={s()} />
      <box flexDirection="column" paddingLeft={1} paddingRight={1}>
        <For each={SECTIONS.filter((x) => !x.when || x.when(s()))}>{(x) => x.view({ get s() { return s() } })}</For>
      </box>
    </box>
  )
}
