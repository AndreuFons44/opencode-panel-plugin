/** @jsxImportSource @opentui/solid */
// Contexto al estilo /context de Claude Code: barra █████ con un tramo por categoría
// (prompt del sistema, herramientas, MCP, memoria, skills, mensajes…), espacio libre y reserva
// de autocompactación ░, y la leyenda debajo con sus tokens. El detalle └ de cada categoría,
// la barra y lo demás se ajustan en el menú /panel-settings (lib/settings.ts).
// "≈" delante del total cuando opencode solo estima el desglose.
// Si opencode no da el desglose (API experimental), se usa el reparto por tipo de token.

import { For } from "solid-js"
import { fit, share, tokens } from "../../lib/format"
import { compactionNote, contextBar, contextTitle, usedPct, type Detail } from "../../lib/context-buckets"
import type { Snapshot } from "../../data/snapshot"
import { openDetails } from "../menu/DetailsDialog"
import { SegmentBar, Title, settings, theme, type BarStyle, ink } from "../parts"
import { CATEGORY_COLORS, CONTEXT_COLORS, WIDTH, levelColor } from "../style"

type Item = { key: string; label: string; value: number; color: string; details?: Detail[]; all?: Detail[]; count?: number }

/** Opciones de la sección (menú /panel-settings → Contexto) */
const opts = () => settings().current().values.context

/**
 * Una fila de la leyenda: ■ etiqueta ........ tokens  %
 * arrow: ▸/▾ si se puede desplegar (clic para abrir o cerrar). onMore: clic en "y N más".
 */
const Legend = (props: {
  color: any
  label: string
  value: number
  limit: number
  details?: Detail[]
  arrow?: string
  onToggle?: () => void
  onMore?: () => void
}) => {
  const right = () => `${tokens(props.value).padStart(5)} ${share(props.value, props.limit).padStart(5)}`
  return (
  <box flexDirection="column">
    <box flexDirection="row" justifyContent="space-between" onMouseUp={() => props.onToggle?.()}>
      <text>
        <span style={{ fg: props.color }}>■ </span>
        {props.arrow ? (
          <span style={{ fg: props.arrow === "▾" ? ink(theme().text.feedback.info.base) : theme().text.faint }}>{`${props.arrow} `}</span>
        ) : null}
        {/* Recortada para que nunca baje de línea junto a los tokens y el %. Las filas llegan una
            columna más allá que la barra (WIDTH), así que «▸ Archivos de memoria» aún cabe entera */}
        <span style={{ fg: theme().text.muted }}>{fit(props.label, WIDTH + 1, "■ ", props.arrow ? "▸ " : "", right())}</span>
      </text>
      <text fg={theme().text.muted}>{right()}</text>
    </box>
    <For each={props.details ?? []}>
      {(d) => (
        <box flexDirection="row" justifyContent="space-between" onMouseUp={() => (d.more ? props.onMore?.() : undefined)}>
          <text fg={d.more && props.onMore ? ink(theme().text.feedback.info.base) : theme().text.faint}>
            {`  └ ${fit(d.label, WIDTH, "  └ ", d.tokens !== undefined ? tokens(d.tokens) : "")}`}
          </text>
          <text fg={theme().text.faint}>{d.tokens !== undefined ? tokens(d.tokens) : ""}</text>
        </box>
      )}
    </For>
  </box>
  )
}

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
          color: ink(CATEGORY_COLORS[c.key] ?? CATEGORY_COLORS.other),
          details: c.details,
          all: c.all,
          count: c.count,
        }))
      : props.s.context.parts
          .filter((p) => p.value > 0)
          .map((p) => ({ key: p.key, label: p.label, value: p.value, color: ink(CONTEXT_COLORS[p.key]!) }))

  // La barra cubre todo el límite: categorías, luego libre y, al final, la reserva de autocompactación
  const bar = () => contextBar(items(), used(), limit(), reserve(), WIDTH)

  // Detalle de cada categoría: oculto, desplegable (clic en la fila) o siempre abierto
  const openKey = (item: Item) => `context.${item.key}`
  const canOpen = (item: Item) => opts().details === "toggle" && !!item.details?.length
  const isOpen = (item: Item) =>
    opts().details === "open" || (opts().details === "toggle" && settings().isOpen(openKey(item)))

  return (
    <box flexDirection="column">
      <Title
        label="Contexto"
        right={contextTitle(used(), limit(), b()?.estimated)}
        rightColor={levelColor(theme(), pct())}
      />
      {limit() && opts().bar !== "hidden" ? (
        // Normal deja una línea en blanco debajo; mediana y fina van pegadas a la leyenda
        <box paddingBottom={opts().bar === "normal" ? 1 : 0}>
          <SegmentBar parts={bar().parts} free={bar().freeCells} reserve={bar().reserveCells} style={opts().bar as BarStyle} />
        </box>
      ) : null}
      {opts().legend === "shown" ? (
        <box flexDirection="column">
          <For each={items()}>
            {(item) => (
              <Legend
                color={item.color}
                label={item.label}
                value={item.value}
                limit={limit()}
                details={isOpen(item) ? item.details : undefined}
                arrow={canOpen(item) ? (isOpen(item) ? "▾" : "▸") : undefined}
                onToggle={canOpen(item) ? () => settings().toggleOpen(openKey(item)) : undefined}
                onMore={opts().details !== "hidden" ? () => openDetails(item.label, item.all ?? [], item.count ?? 0) : undefined}
              />
            )}
          </For>
          {limit() && opts().free === "shown" ? (
            <box flexDirection="column">
              <Legend color={theme().background.raised.high} label="Espacio libre" value={bar().freeTokens} limit={limit()} />
              {reserve() ? <Legend color={theme().text.faint} label="Reserva compactación" value={reserve()} limit={limit()} /> : null}
            </box>
          ) : null}
        </box>
      ) : null}
      {!limit() ? (
        <text fg={theme().text.faint}>Límite de contexto desconocido</text>
      ) : b()?.trigger && opts().note === "shown" ? (
        <text fg={theme().text.faint}>{compactionNote(b()!.trigger!, limit())}</text>
      ) : null}
    </box>
  )
}
