/** @jsxImportSource @opentui/solid */
// Contexto al estilo /context de Claude Code: barra █████ con un tramo por categoría
// (prompt del sistema, herramientas, MCP, memoria, skills, mensajes…), espacio libre y reserva
// de autocompactación ░, y la leyenda debajo con el detalle └ de cada categoría y sus tokens.
// "≈" delante del total cuando opencode solo estima el desglose.
// Si opencode no da el desglose (API experimental), se usa el reparto por tipo de token.

import { For } from "solid-js"
import { percent, segments, tokens } from "../../lib/format"
import type { Detail } from "../../lib/context-buckets"
import type { Snapshot } from "../../data/snapshot"
import { Title, theme } from "../parts"
import { CATEGORY_COLORS, CONTEXT_COLORS, WIDTH, levelColor } from "../style"

type Item = { key: string; label: string; value: number; color: string; details?: Detail[] }

/** Corta etiquetas largas para que quepan en una línea */
const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1)}…` : s)

const share = (value: number, limit: number) => {
  if (!limit) return ""
  const pct = (value / limit) * 100
  return pct > 0 && pct < 0.1 ? "<0.1%" : percent(pct, pct < 10 ? 1 : 0)
}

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
          <text fg={theme().text.faint}>{`  └ ${clip(d.label, WIDTH - 10)}`}</text>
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
  const pct = () => (limit() ? Math.min(100, (used() / limit()) * 100) : 0)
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
  const reserveCells = () => (limit() ? Math.round((reserve() / limit()) * WIDTH) : 0)
  const bar = () => segments(items(), limit(), WIDTH - reserveCells())
  const free = () => Math.max(0, limit() - used() - reserve())

  return (
    <box flexDirection="column">
      <Title
        label="Contexto"
        right={`${b()?.estimated ? "≈" : ""}${limit() ? `${tokens(used())}/${tokens(limit())} · ${percent(pct())}` : tokens(used())}`}
        rightColor={levelColor(theme(), pct())}
      />
      {limit() ? (
        <text paddingBottom={1}>
          <For each={bar().parts}>{(p) => <span style={{ fg: p.color }}>{"█".repeat(p.cells)}</span>}</For>
          <span style={{ bg: theme().background.raised.high }}>{" ".repeat(bar().free)}</span>
          <span style={{ fg: theme().text.faint }}>{"░".repeat(reserveCells())}</span>
        </text>
      ) : null}
      <For each={items()}>
        {(item) => <Legend color={item.color} label={item.label} value={item.value} limit={limit()} details={item.details} />}
      </For>
      {limit() ? (
        <box flexDirection="column">
          <Legend color={theme().background.raised.high} label="Espacio libre" value={free()} limit={limit()} />
          {reserve() ? <Legend color={theme().text.faint} label="Reserva autocompactar" value={reserve()} limit={limit()} /> : null}
          {b()?.trigger ? (
            <text fg={theme().text.faint}>
              {`compacta al llegar a ${tokens(b()!.trigger!)} (${percent((b()!.trigger! / limit()) * 100)})`}
            </text>
          ) : null}
        </box>
      ) : (
        <text fg={theme().text.faint}>Límite de contexto desconocido</text>
      )}
    </box>
  )
}
