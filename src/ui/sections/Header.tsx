/** @jsxImportSource @opentui/solid */
// Cabecera: una línea a todo el ancho con el color de la empresa del modelo activo.
// "● Claude" en reposo, "◉ Claude … trabajando…" mientras responde.

import { textOn } from "../../lib/brands"
import type { Snapshot } from "../../data/snapshot"
import { brandColor, theme } from "../parts"

export const Header = (props: { s: Snapshot }) => {
  const bg = () => brandColor(props.s) ?? theme().background.raised.high
  const fg = () => {
    const c = brandColor(props.s)
    return c ? textOn(c) : theme().text.base
  }
  return (
    <box
      width="100%"
      height={1}
      flexDirection="row"
      justifyContent="space-between"
      backgroundColor={bg()}
      paddingLeft={1}
      paddingRight={1}
    >
      <text fg={fg()}>
        {props.s.running ? "◉ " : "● "}
        {props.s.company.name}
      </text>
      <text fg={fg()}>{props.s.running ? "trabajando…" : ""}</text>
    </box>
  )
}
