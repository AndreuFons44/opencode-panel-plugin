/** @jsxImportSource @opentui/solid */
// Consumo de la sesión: tokens por tipo, coste en dólares (si lo hay) y acierto de caché.

import { money, percent, tokens } from "../../lib/format"
import { sessionTotal, usesCache } from "../../lib/session"
import type { Snapshot } from "../../data/snapshot"
import { Bar, Row, Title, settings, theme, ink } from "../parts"

export const Usage = (props: { s: Snapshot }) => {
  const t = () => props.s.totals
  return (
    <box flexDirection="column">
      <Title label="Consumo de la sesión" right={`${tokens(sessionTotal(t()))} tokens`} />
      <Row label="↑ Entrada" value={tokens(t()?.input)} />
      <Row label="↓ Salida" value={tokens(t()?.output)} />
      {t()?.reasoning ? <Row label="✻ Razonamiento" value={tokens(t()?.reasoning)} /> : null}
      {/* Coste (menú → Consumo → Coste): con la suscripción o los modelos locales es 0 y no sale */}
      {props.s.cost && settings().current().values.usage.cost !== "hidden" ? <Row label="$ Coste" value={money(props.s.cost)} /> : null}
      {/* Los modelos sin caché (p. ej. los locales) no enseñan estas filas */}
      {usesCache(t()) ? (
        <box flexDirection="column">
          <Row label="⟳ Caché leída" value={tokens(t()?.cache.read)} />
          <Row label="⟳ Caché escrita" value={tokens(t()?.cache.write)} />
          <Row label="Acierto de caché" value={percent(props.s.cacheHit)} color={ink(theme().text.feedback.info.base)} />
          <Bar pct={props.s.cacheHit} color={ink(theme().text.feedback.info.base)} />
        </box>
      ) : null}
    </box>
  )
}
