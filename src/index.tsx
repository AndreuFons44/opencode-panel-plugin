/** @jsxImportSource @opentui/solid */
// opencode-panel — panel lateral para opencode v2.
// Cabecera con la empresa y el modelo, contexto estilo /context de Claude Code, límites de la
// suscripción de Claude, consumo de la sesión, velocidad e historial de turnos.
//
// Estructura:
//   lib/    funciones puras (formato, marcas, límites, cálculos de sesión) — se pueden probar sin opencode
//   data/   lectura de datos de opencode (snapshot del panel, límites guardados en disco)
//   ui/     componentes: Panel, piezas comunes, estilo y una carpeta por sección

import type { Plugin } from "@opencode/plugin/tui"
import { createChangesStore } from "./data/changes-store"
import { createContextUsage } from "./data/context-usage"
import { createJobsStore } from "./data/jobs-store"
import { createLimitsStore } from "./data/limits-store"
import { createSettings } from "./data/settings-store"
import { createFirstMessage } from "./data/first-message"
import { createSnapshot } from "./data/snapshot"
import { wantsChanges } from "./lib/settings"
import { Panel } from "./ui/Panel"
import { openContext } from "./ui/ContextWindow"
import { openInspector } from "./ui/Inspector"
import { openMenu } from "./ui/menu/Menu"
import { openCard, QuickCard } from "./ui/QuickCard"
import { bindContext, settings, startClock } from "./ui/parts"
import { HomeTopbar, Topbar } from "./ui/Topbar"
import { Show } from "solid-js"

const plugin: Plugin.Definition = {
  id: "opencode-panel",
  setup(ctx) {
    try {
      bindContext(ctx, createSettings(ctx))
      const stopClock = startClock()

      // Menú de ajustes: /panel-settings o desde la paleta de comandos
      // mode "global": sin esto opencode deja el comando solo en el modo base y en otros no sale en /
      ctx.keymap.layer(() => ({
        mode: "global",
        commands: [
          {
            id: "opencode-panel.settings",
            title: "Panel settings",
            description: "Ajustes de opencode-panel: el panel, sus secciones y la barra de conversación",
            group: "opencode-panel",
            palette: true,
            slash: { name: "panel-settings" },
            run: () => openMenu(),
          },
          {
            id: "opencode-panel.changes",
            title: "Cambios sin commit",
            description: "Los archivos cambiados sin commit, con el diff de cada uno",
            group: "opencode-panel",
            palette: true,
            slash: { name: "panel-changes" },
            run: () => openInspector(),
          },
          {
            id: "opencode-panel.context",
            title: "Contexto de la conversación",
            description: "Todo lo que ocupa el contexto, con el contenido de cada parte",
            group: "opencode-panel",
            palette: true,
            slash: { name: "panel-context" },
            run: () => openContext(),
          },
        ],
      }))
      // Solo para las capturas de la documentación (docs/desarrollo/capturas.md): con
      // OPENCODE_PANEL_CAPTURA=menu abre el menú al arrancar; menu:texto, buscando ese texto;
      // menu>orden, en Secciones y orden; menu>context (id de sección), en esa sección; cambios, el inspector;
      // tarjeta>limits (id de sección), la tarjeta rápida de esa sección;
      // contexto, la ventana del contexto; contexto>files (id del tipo), en ese tipo
      const captura: string | undefined = (globalThis as any).process?.env?.OPENCODE_PANEL_CAPTURA
      if (captura === "cambios") setTimeout(() => openInspector(), 2500)
      else if (captura?.startsWith("contexto")) setTimeout(() => openContext(captura.slice(9) || undefined), 2500)
      else if (captura?.startsWith("tarjeta>")) setTimeout(() => openCard(captura.slice(8)), 2500)
      else if (captura?.startsWith("menu>")) {
        const id = captura.slice(5)
        setTimeout(() => openMenu("", id === "orden" ? { kind: "order" } : { kind: "section", section: id }), 1500)
      } else if (captura?.startsWith("menu")) setTimeout(() => openMenu(captura.slice(5)), 1500)

      const limits = createLimitsStore(ctx)
      const contextUsage = createContextUsage(ctx)
      const jobs = createJobsStore(ctx)
      const changes = createChangesStore(ctx, () => wantsChanges(settings().current()))
      const snapshot = createSnapshot(ctx, limits, contextUsage, jobs, changes, createFirstMessage(ctx))

      const disposeSlot = ctx.ui.slot({
        prepend: "sidebar.content",
        render: (input) => <Panel sessionID={input.sessionID} snapshot={snapshot} />,
      })

      // Barra de conversación, encima del cuadro de texto (se enciende y apaga en Panel settings)
      const disposeTopbar = ctx.ui.slot({
        prepend: "session.composer.top",
        render: (input) => (
          <Show when={settings().current().on.topbar}>
            <Topbar sessionID={input.sessionID} snapshot={snapshot} />
          </Show>
        ),
      })

      // La misma barra en la pantalla de inicio (opción «En la pantalla de inicio»)
      const disposeHomeTopbar = ctx.ui.slot({
        append: "home.footer",
        render: () => (
          <Show when={settings().current().on.topbar && settings().current().values.topbar.home !== "hidden"}>
            <HomeTopbar snapshot={snapshot} />
          </Show>
        ),
      })

      // La tarjeta rápida (⛯ en una sección o en la barra) se dibuja encima de todo
      const disposeCard = ctx.ui.slot({ append: "app", render: () => <QuickCard /> })

      return () => {
        stopClock()
        disposeCard()
        disposeSlot()
        disposeTopbar()
        disposeHomeTopbar()
        limits.dispose()
        contextUsage.dispose()
        jobs.dispose()
        changes.dispose()
      }
    } catch (err) {
      // Que un fallo al arrancar se vea, en vez de dejar el panel vacío sin explicación
      ctx.ui.toast.show({ title: "opencode-panel no ha arrancado", message: String((err as Error)?.message ?? err), variant: "error", duration: 15000 })
      return () => {}
    }
  },
}

export default plugin
