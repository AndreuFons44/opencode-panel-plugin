/** @jsxImportSource @opentui/solid */
// Servidores MCP: estado de cada uno (● conectado, ✗ falló, ⚿ pide login, ○ desactivado, ◌ conectando),
// cuántas veces se ha usado en la sesión y, debajo, las funciones usadas o el error.
// El uso se puede quitar en el menú Panel settings (MCP → Uso en la sesión).

import { For } from "solid-js"
import { fit, wrapLines } from "../../lib/format"
import { connectedText, toolsLine, toolsLineCut, usageText, type McpRow, type McpState } from "../../lib/mcp"
import type { Snapshot } from "../../data/snapshot"
import { Fold, PartialNote, Title, settings, theme, ink } from "../parts"
import { WIDTH, type Theme, inkOn } from "../style"

const LOOK: Record<McpState, { icon: string; label: string; color: (t: Theme) => any }> = {
  connected: { icon: "●", label: "", color: (t) => inkOn(t, t.text.feedback.success.base) },
  failed: { icon: "✗", label: "falló", color: (t) => inkOn(t, t.text.feedback.error.base) },
  needs_auth: { icon: "⚿", label: "pide login", color: (t) => inkOn(t, t.text.feedback.warning.base) },
  disabled: { icon: "○", label: "desactivado", color: (t) => t.text.faint },
  pending: { icon: "◌", label: "conectando…", color: (t) => t.text.muted },
}

/** Uso en la sesión (menú Panel settings → MCP): veces y funciones, solo veces u oculto (solo el estado) */
const usage = () => settings().current().values.mcp.usage

/** Errores enteros (menú → MCP → Errores); de serie, en una línea */
const errorsFull = () => settings().current().values.mcp.errors === "full"

const Server = (props: { row: McpRow }) => {
  const look = () => LOOK[props.row.state]
  // Funciones desplegadas (se recuerda al reiniciar, por servidor)
  const open = () => settings().isOpen(`mcp.${props.row.name}`)
  const flip = () => settings().toggleOpen(`mcp.${props.row.name}`)
  const on = () => props.row.state === "connected"
  const showUsage = () => on() && usage() !== "hidden"
  // Lo que va a la derecha (usos y errores, o el estado): el nombre se recorta a lo que quede
  const right = () =>
    showUsage() ? `${usageText(props.row)}${props.row.errors ? ` ✗${props.row.errors}` : ""}` : on() ? "" : look().label
  return (
    <box flexDirection="column">
      <box flexDirection="row" justifyContent="space-between">
        <text>
          <span style={{ fg: look().color(theme()) }}>{`${look().icon} `}</span>
          <span style={{ fg: on() ? theme().text.base : theme().text.muted }}>{fit(props.row.name, WIDTH, `${look().icon} `, right())}</span>
        </text>
        {showUsage() ? (
          <text>
            <span style={{ fg: props.row.count ? theme().text.base : theme().text.faint }}>
              {usageText(props.row)}
            </span>
            {props.row.errors ? <span style={{ fg: ink(theme().text.feedback.error.base) }}>{` ✗${props.row.errors}`}</span> : null}
          </text>
        ) : on() ? null : (
          <text fg={look().color(theme())}>{look().label}</text>
        )}
      </box>
      {on() && usage() === "detail" && props.row.tools.length ? (
        // Si no cabe en una línea: «▸» para verlas todas, una por línea, y «▾ menos» para volver
        toolsLineCut(props.row, WIDTH - 4) ? (
          open() ? (
            <box flexDirection="column">
              <For each={props.row.tools}>
                {(t, i) => (
                  <box flexDirection="row" justifyContent="space-between">
                    <text fg={theme().text.faint}>{`  ${i() === 0 ? "└" : " "} ${fit(t.name, WIDTH, "  └ ", `×${t.count}`)}`}</text>
                    <text fg={theme().text.faint}>{`×${t.count}`}</text>
                  </box>
                )}
              </For>
              <Fold lead="  " open={true} text="" onToggle={flip} />
            </box>
          ) : (
            <text onMouseUp={flip}>
              <span style={{ fg: ink(theme().text.feedback.info.base) }}>{"  ▸ "}</span>
              <span style={{ fg: theme().text.faint }}>{toolsLine(props.row, WIDTH - 4)}</span>
            </text>
          )
        ) : (
          <text fg={theme().text.faint}>{`  └ ${toolsLine(props.row, WIDTH - 4)}`}</text>
        )
      ) : null}
      {/* Por qué no conecta: una línea o, con Errores › enteros, las que hagan falta */}
      {!on() && props.row.error ? (
        <For each={wrapLines(props.row.error, WIDTH - 4, WIDTH - 4, errorsFull() ? Infinity : 1)}>
          {(l, i) => <text fg={theme().text.faint}>{`${i() === 0 ? "  └ " : "    "}${l}`}</text>}
        </For>
      ) : null}
    </box>
  )
}

export const Mcp = (props: { s: Snapshot }) => {
  return (
    <box flexDirection="column">
      <Title label="MCP" right={connectedText(props.s.mcp)} />
      {/* Sin los usos no hay nada que contar */}
      {usage() !== "hidden" ? <PartialNote s={props.s} /> : null}
      <For each={props.s.mcp}>{(row) => <Server row={row} />}</For>
    </box>
  )
}
