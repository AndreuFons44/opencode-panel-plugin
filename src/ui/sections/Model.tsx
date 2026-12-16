/** @jsxImportSource @opentui/solid */
// Modelo: nombre, conexión (proveedor) y esfuerzo.

import type { Snapshot } from "../../data/snapshot"
import { Row, Title, theme, ink } from "../parts"

export const Model = (props: { s: Snapshot }) => (
  <box flexDirection="column">
    <Title label="Modelo" />
    <Row label="Nombre" value={props.s.modelName} />
    <Row label="Conexión" value={props.s.providerName} />
    <Row label="Esfuerzo" value={props.s.effort ?? "—"} color={(props.s.company.color ? ink(props.s.company.color) : theme().text.base)} />
  </box>
)
