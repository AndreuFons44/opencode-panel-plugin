/** @jsxImportSource @opentui/solid */
// Diálogo con el detalle completo de una categoría del contexto (lo que en el panel queda en "y N más").
// Enseña todo lo que ha mandado opencode; si opencode no detalla algunos, lo dice al final.

import { For } from "solid-js"
import { fit, tokens } from "../../lib/format"
import type { Detail } from "../../lib/context-buckets"
import { pluginContext, theme } from "../parts"

const ROW_WIDTH = 56
/** Filas como mucho (el diálogo no tiene barra de desplazamiento) */
const MAX_ROWS = 30

export function openDetails(title: string, all: readonly Detail[], count: number) {
  const ctx = pluginContext()
  ctx.ui.dialog.show(() => <DetailsDialog title={title} all={all} count={count} />)
  ctx.ui.dialog.set({ size: "large" })
}

const DetailsDialog = (props: { title: string; all: readonly Detail[]; count: number }) => {
  const ctx = pluginContext()
  ctx.keymap.layer(() => ({
    mode: "modal",
    priority: 100,
    commands: [{ bind: "escape", title: "Cerrar", group: "Detalle", run: () => ctx.ui.dialog.clear() }],
  }))
  const shown = () => props.all.slice(0, MAX_ROWS)
  // Los que opencode cuenta pero no detalla, más los que no caben aquí
  const hidden = () => Math.max(0, props.count - props.all.length)
  const cut = () => Math.max(0, props.all.length - MAX_ROWS)

  return (
    <box flexDirection="column" paddingLeft={2} paddingRight={2} paddingTop={1} paddingBottom={1}>
      <text fg={theme().text.base}>
        <b>{props.title}</b>
      </text>
      <text> </text>
      <For each={shown()}>
        {(d) => (
          <box flexDirection="row" justifyContent="space-between" width={ROW_WIDTH}>
            <text fg={theme().text.muted}>{fit(d.label, ROW_WIDTH, d.tokens !== undefined ? tokens(d.tokens) : "")}</text>
            <text fg={theme().text.faint}>{d.tokens !== undefined ? tokens(d.tokens) : ""}</text>
          </box>
        )}
      </For>
      {cut() ? <text fg={theme().text.faint}>{`… y ${cut()} más`}</text> : null}
      {hidden() ? <text fg={theme().text.faint}>{`${hidden()} más que opencode no detalla`}</text> : null}
      <text> </text>
      <text fg={theme().text.faint}>esc cerrar</text>
    </box>
  )
}
