/** @jsxImportSource @opentui/solid */
// El panel completo. Calcula el snapshot una sola vez por cambio y se lo pasa a cada sección.
// El orden y qué secciones se ven salen de los ajustes (menú /panel-settings).

import { createMemo, For, Show } from "solid-js"
import type { JSX } from "@opentui/solid"
import type { Snapshot } from "../data/snapshot"
import { SECTION_DEFS } from "../lib/settings"
import { Changes, hasChanges } from "./sections/Changes"
import { Context } from "./sections/Context"
import { Header } from "./sections/Header"
import { Background, hasJobs } from "./sections/Background"
import { History } from "./sections/History"
import { Limits } from "./sections/Limits"
import { Mcp } from "./sections/Mcp"
import { Model } from "./sections/Model"
import { Review, hasReview } from "./sections/Review"
import { Skills } from "./sections/Skills"
import { Speed } from "./sections/Speed"
import { Tools } from "./sections/Tools"
import { Todos, hasTodos } from "./sections/Todos"
import { Usage } from "./sections/Usage"
import { editing, Editable, type Gap } from "./QuickCard"
import { settings, theme } from "./parts"

type Section = {
  id: string
  view: (props: { s: Snapshot }) => JSX.Element
  /** Si devuelve false, la sección no se pinta */
  when?: (s: Snapshot) => boolean
}

// Las secciones por id. El orden y si se ven salen de los ajustes (lib/settings.ts: SECTION_DEFS
// tiene el orden de serie; el menú /panel-settings deja cambiarlo). `when` decide además si hay algo que enseñar.
const SECTIONS: Record<string, Section> = {
  model: { id: "model", view: Model },
  context: { id: "context", view: Context },
  tools: { id: "tools", view: Tools },
  mcp: { id: "mcp", view: Mcp, when: (s) => s.mcp.length > 0 },
  skills: { id: "skills", view: Skills },
  // Solo con la suscripción de Claude, o con un modelo de Claude si ya hay datos guardados
  limits: {
    id: "limits",
    view: Limits,
    when: (s) => s.limits.applies || (s.company.key === "Claude" && !!(s.limits.five || s.limits.week)),
  },
  usage: { id: "usage", view: Usage },
  speed: { id: "speed", view: Speed },
  history: { id: "history", view: History },
  // Si hay una revisión en marcha o ya acabada en la sesión
  review: { id: "review", view: Review, when: hasReview },
  // Apagada de serie
  changes: { id: "changes", view: Changes, when: hasChanges },
  // Mientras haya algo corriendo o recién terminado
  background: { id: "background", view: Background, when: hasJobs },
  // Si el modelo se ha hecho una lista de tareas
  todos: { id: "todos", view: Todos, when: hasTodos },
}

/** En el sitio de una sección que se acaba de ocultar desde su tarjeta, mientras la tarjeta siga abierta */
const Gone = (props: { section: string; on: boolean }) => (
  <box flexDirection="row" justifyContent="space-between">
    <text fg={theme().text.faint}>{SECTION_DEFS.find((d) => d.id === props.section)?.title ?? props.section}</text>
    <text fg={theme().text.faint}>{props.on ? "sin datos" : "oculta"}</text>
  </box>
)

export const Panel = (props: { sessionID: string; snapshot: (sessionID: string) => Snapshot }) => {
  const s = createMemo(() => props.snapshot(props.sessionID))
  // En el orden de los ajustes, solo las encendidas y con algo que enseñar
  const shown = (x: Section) => settings().current().on[x.id] !== false && (!x.when || x.when(s()))
  const visible = () => {
    const cfg = settings().current()
    return cfg.order
      .map((id) => SECTIONS[id])
      .filter((x): x is Section => !!x && (shown(x) || editing() === x.id))
  }
  const general = () => settings().current().values.general
  // Debajo de la franja siempre va un espacio; sin franja, la primera sección empieza arriba del todo
  const gapOf = (x: Section): Gap => (visible()[0]?.id !== x.id ? (general().gap as Gap) : general().brand === "hidden" ? "none" : "normal")
  return (
    <box flexDirection="column" paddingBottom={1}>
      <Show when={general().brand !== "hidden"}>
        <Header s={s()} />
      </Show>
      <box flexDirection="column" paddingLeft={1} paddingRight={1}>
        <For each={visible()}>
          {(x) => (
            <Editable section={x.id} gap={gapOf(x)}>
              <Show when={shown(x)} fallback={<Gone section={x.id} on={settings().current().on[x.id] !== false} />}>
                {x.view({ get s() { return s() } })}
              </Show>
            </Editable>
          )}
        </For>
      </box>
    </box>
  )
}
