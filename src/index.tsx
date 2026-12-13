/** @jsxImportSource @opentui/solid */
// usage-hud — panel lateral para opencode v2.
// Cabecera con la empresa y el modelo, contexto estilo /context de Claude Code, límites de la
// suscripción de Claude, consumo de la sesión, velocidad e historial de turnos.
//
// Estructura:
//   lib/    funciones puras (formato, marcas, límites, cálculos de sesión) — se pueden probar sin opencode
//   data/   lectura de datos de opencode (snapshot del panel, límites guardados en disco)
//   ui/     componentes: Panel, piezas comunes, estilo y una carpeta por sección

import type { Plugin } from "@opencode/plugin/tui"
import { createContextUsage } from "./data/context-usage"
import { createJobsStore } from "./data/jobs-store"
import { createLimitsStore } from "./data/limits-store"
import { createSettings } from "./data/settings-store"
import { createSnapshot } from "./data/snapshot"
import { Panel } from "./ui/Panel"
import { openMenu } from "./ui/menu/Menu"
import { bindContext, settings, startClock } from "./ui/parts"
import { Topbar } from "./ui/Topbar"
import { Show } from "solid-js"

const plugin: Plugin.Definition = {
  id: "usage-hud",
  setup(ctx) {
    try {
      bindContext(ctx, createSettings(ctx))
      const stopClock = startClock()

      // Menú de ajustes: /hud-settings o desde la paleta de comandos
      // mode "global": sin esto opencode deja el comando solo en el modo base y en otros no sale en /
      ctx.keymap.layer(() => ({
        mode: "global",
        commands: [
          {
            id: "usage-hud.settings",
            title: "HUD settings",
            description: "Ajustes de usage-hud: el panel, sus secciones y la barra de conversación",
            group: "usage-hud",
            palette: true,
            slash: { name: "hud-settings" },
            run: () => openMenu(),
          },
        ],
      }))
      const limits = createLimitsStore(ctx)
      const contextUsage = createContextUsage(ctx)
      const jobs = createJobsStore(ctx)
      const snapshot = createSnapshot(ctx, limits, contextUsage, jobs)

      const disposeSlot = ctx.ui.slot({
        prepend: "sidebar.content",
        render: (input) => <Panel sessionID={input.sessionID} snapshot={snapshot} />,
      })

      // Barra de conversación, encima del cuadro de texto (se enciende y apaga en HUD settings)
      const disposeTopbar = ctx.ui.slot({
        prepend: "session.composer.top",
        render: (input) => (
          <Show when={settings().current().on.topbar}>
            <Topbar sessionID={input.sessionID} snapshot={snapshot} />
          </Show>
        ),
      })

      return () => {
        stopClock()
        disposeSlot()
        disposeTopbar()
        limits.dispose()
        contextUsage.dispose()
        jobs.dispose()
      }
    } catch (err) {
      // Que un fallo al arrancar se vea, en vez de dejar el panel vacío sin explicación
      ctx.ui.toast.show({ title: "usage-hud no ha arrancado", message: String((err as Error)?.message ?? err), variant: "error", duration: 15000 })
      return () => {}
    }
  },
}

export default plugin
