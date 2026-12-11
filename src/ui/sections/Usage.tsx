/** @jsxImportSource @opentui/solid */
// Consumo de la sesión: tokens por tipo y acierto de caché.

import { percent, tokens } from "../../lib/format"
import type { Snapshot } from "../../data/snapshot"
import { Bar, Row, Title, theme } from "../parts"

export const Usage = (props: { s: Snapshot }) => {
  const t = () => props.s.totals
  const total = () => (t() ? t()!.input + t()!.output + t()!.reasoning + t()!.cache.read + t()!.cache.write : 0)
  const usesCache = () => !!t() && t()!.cache.read + t()!.cache.write > 0
  return (
    <box flexDirection="column">
      <Title label="Consumo sesión" right={`${tokens(total())} tokens`} />
      <Row label="↑ Entrada" value={tokens(t()?.input)} />
      <Row label="↓ Salida" value={tokens(t()?.output)} />
      {t()?.reasoning ? <Row label="✻ Razonamiento" value={tokens(t()?.reasoning)} /> : null}
      {/* Los modelos sin caché (p. ej. los locales) no enseñan estas filas */}
      {usesCache() ? (
        <box flexDirection="column">
          <Row label="⟳ Caché leída" value={tokens(t()?.cache.read)} />
          <Row label="⟳ Caché escrita" value={tokens(t()?.cache.write)} />
          <Row label="Acierto caché" value={percent(props.s.cacheHit)} color={theme().text.feedback.info.base} />
          <Bar pct={props.s.cacheHit} color={theme().text.feedback.info.base} />
        </box>
      ) : null}
    </box>
  )
}
