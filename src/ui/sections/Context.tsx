/** @jsxImportSource @opentui/solid */
// Contexto al estilo /context de Claude Code: barra █████ con un tramo por categoría
// (prompt del sistema, herramientas, MCP, memoria, skills, mensajes…), espacio libre y reserva
// de autocompactación ░, y la leyenda debajo con el detalle └ de cada categoría y sus tokens.
// "≈" delante del total cuando opencode solo estima el desglose.
// Si opencode no da el desglose (API experimental), se usa el reparto por tipo de token.

import { For } from "solid-js"
import { fit, share, tokens } from "../../lib/format"
import { compactionNote, contextBar, contextTitle, usedPct, type Detail } from "../../lib/context-buckets"
import type { Snapshot } from "../../data/snapshot"
import { Title, theme } from "../parts"
import { CATEGORY_COLORS, CONTEXT_COLORS, WIDTH, levelColor } from "../style"

type Item = { key: string; label: string; value: number; color: string; details?: Detail[] }

/** Una fila de la leyenda: ■ etiqueta ........ tokens  % */
const Legend = (props: { color: any; label: string; value: number; limit: number; details?: Detail[] }) => (
  <box flexDirection="column">
    <box flexDirection="row" justifyContent="space-between">
      <text>
        <span style={{ fg: props.color }}>■ </span>
        <span style={{ fg: theme().text.muted }}>{props.label}</span>
      </text>
      <text fg={theme().text.muted}>
        {tokens(props.value).padStart(5)} {share(props.value, props.limit).padStart(5)}
      </text>
    </box>
    <For each={props.details ?? []}>
      {(d) => (
        <box flexDirection="row" justifyContent="space-between">
          <text fg={theme().text.faint}>{`  └ ${fit(d.label, WIDTH, "  └ ", d.tokens !== undefined ? tokens(d.tokens) : "")}`}</text>
          <text fg={theme().text.faint}>{d.tokens !== undefined ? tokens(d.tokens) : ""}</text>
        </box>
      )}
    </For>
  </box>
)

export const Context = (props: { s: Snapshot }) => {
  const b = () => props.s.breakdown
  const used = () => b()?.used ?? props.s.context.used
  const limit = () => b()?.limit || props.s.context.limit
  const pct = () => usedPct(used(), limit())
  const reserve = () => b()?.reserve ?? 0

  const items = (): Item[] =>
    b()
      ? b()!.categories.map((c) => ({
          key: c.key,
          label: c.label,
          value: c.tokens,
          color: CATEGORY_COLORS[c.key] ?? CATEGORY_COLORS.other,
          details: c.details,
        }))
      : props.s.context.parts
          .filter((p) => p.value > 0)
          .map((p) => ({ key: p.key, label: p.label, value: p.value, color: CONTEXT_COLORS[p.key] }))

  // La barra cubre todo el límite: categorías, luego libre y, al final, la reserva de autocompactación
  const bar = () => contextBar(items(), used(), limit(), reserve(), WIDTH)

  return (
    <box flexDirection="column">
      <Title
        label="Contexto"
        right={contextTitle(used(), limit(), b()?.estimated)}
        rightColor={levelColor(theme(), pct())}
      />
      {limit() ? (
        <text paddingBottom={1}>
          <For each={bar().parts}>{(p) => <span style={{ fg: p.color }}>{"█".repeat(p.cells)}</span>}</For>
          <span style={{ bg: theme().background.raised.high }}>{" ".repeat(bar().freeCells)}</span>
          <span style={{ fg: theme().text.faint }}>{"░".repeat(bar().reserveCells)}</span>
        </text>
      ) : null}
      <For each={items()}>
        {(item) => <Legend color={item.color} label={item.label} value={item.value} limit={limit()} details={item.details} />}
      </For>
      {limit() ? (
        <box flexDirection="column">
          <Legend color={theme().background.raised.high} label="Espacio libre" value={bar().freeTokens} limit={limit()} />
          {reserve() ? <Legend color={theme().text.faint} label="Reserva autocompactar" value={reserve()} limit={limit()} /> : null}
          {b()?.trigger ? (
            <text fg={theme().text.faint}>
              {compactionNote(b()!.trigger!, limit())}
            </text>
          ) : null}
        </box>
      ) : (
        <text fg={theme().text.faint}>Límite de contexto desconocido</text>
      )}
    </box>
  )
}
