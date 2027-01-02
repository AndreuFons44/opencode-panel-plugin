/** @jsxImportSource @opentui/solid */
// Consumo de la sesión: tokens por tipo, coste en dólares (si lo hay) y acierto de caché.

import { Show } from "solid-js"
import { money, percent, tokens } from "../../lib/format"
import { sessionTotal, usesCache } from "../../lib/session"
import type { Snapshot } from "../../data/snapshot"
import { Bar, Row, Title, settings, theme, ink } from "../parts"

/** Si la caché plegada está abierta (se recuerda al reiniciar) */
const OPEN_KEY = "usage.cache"

export const Usage = (props: { s: Snapshot }) => {
  const t = () => props.s.totals
  const opts = () => settings().current().values.usage
  const folded = () => opts().cache === "fold"
  const open = () => settings().isOpen(OPEN_KEY)
  return (
    <box flexDirection="column">
      <Title label="Consumo de la sesión" right={`${tokens(sessionTotal(t()))} tokens`} />
      <Row label="↑ Entrada" value={tokens(t()?.input)} />
      <Row label="↓ Salida" value={tokens(t()?.output)} />
      {t()?.reasoning ? <Row label="✻ Razonamiento" value={tokens(t()?.reasoning)} /> : null}
      {/* Coste (menú → Consumo → Coste): con la suscripción o los modelos locales es 0 y no sale */}
      {props.s.cost && settings().current().values.usage.cost !== "hidden" ? <Row label="$ Coste" value={money(props.s.cost)} /> : null}
      {/* Los modelos sin caché (p. ej. los locales) no enseñan estas filas */}
      <Show when={usesCache(t()) && folded()}>
        <box flexDirection="row" justifyContent="space-between" onMouseUp={() => settings().toggleOpen(OPEN_KEY)}>
          <text fg={ink(theme().text.feedback.info.base)}>{`${open() ? "▾" : "▸"} Caché`}</text>
          <text fg={theme().text.muted}>{`${percent(props.s.cacheHit)} de acierto`}</text>
        </box>
      </Show>
      <Show when={usesCache(t()) && opts().cache !== "hidden" && (!folded() || open())}>
        <box flexDirection="column">
          <Row label="⟳ Caché leída" value={tokens(t()?.cache.read)} />
          <Row label="⟳ Caché escrita" value={tokens(t()?.cache.write)} />
          <Show when={!folded()}>
            <Row label="Acierto de caché" value={percent(props.s.cacheHit)} color={ink(theme().text.feedback.info.base)} />
          </Show>
          <Bar pct={props.s.cacheHit} color={ink(theme().text.feedback.info.base)} />
        </box>
      </Show>
      <Show when={opts().subagents === "shown" && props.s.subagents.count}>
        <Row label={`Subagentes (${props.s.subagents.count})`} value={`${tokens(props.s.subagents.tokens)} tokens`} />
      </Show>
    </box>
  )
}
