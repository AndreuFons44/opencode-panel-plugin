/** @jsxImportSource @opentui/solid */
// Servidores MCP: estado de cada uno (● conectado, ✗ falló, ⚿ pide login, ○ desactivado, ◌ conectando),
// cuántas veces se ha usado en la sesión y, debajo, las funciones usadas o el error.

import { For } from "solid-js"
import type { McpRow, McpState } from "../../lib/mcp"
import type { Snapshot } from "../../data/snapshot"
import { Title, theme } from "../parts"
import { WIDTH, type Theme } from "../style"

const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1)}…` : s)

const LOOK: Record<McpState, { icon: string; label: string; color: (t: Theme) => any }> = {
  connected: { icon: "●", label: "", color: (t) => t.text.feedback.success.base },
  failed: { icon: "✗", label: "falló", color: (t) => t.text.feedback.error.base },
  needs_auth: { icon: "⚿", label: "pide login", color: (t) => t.text.feedback.warning.base },
  disabled: { icon: "○", label: "desactivado", color: (t) => t.text.faint },
  pending: { icon: "◌", label: "conectando…", color: (t) => t.text.muted },
}

const Server = (props: { row: McpRow }) => {
  const look = () => LOOK[props.row.state]
  const on = () => props.row.state === "connected"
  return (
    <box flexDirection="column">
      <box flexDirection="row" justifyContent="space-between">
        <text>
          <span style={{ fg: look().color(theme()) }}>{`${look().icon} `}</span>
          <span style={{ fg: on() ? theme().text.base : theme().text.muted }}>{clip(props.row.name, WIDTH - 16)}</span>
        </text>
        {on() ? (
          <text>
            <span style={{ fg: props.row.count ? theme().text.base : theme().text.faint }}>
              {props.row.count ? `×${props.row.count} ${props.row.count === 1 ? "uso" : "usos"}` : "sin usar"}
            </span>
            {props.row.errors ? <span style={{ fg: theme().text.feedback.error.base }}>{` ✗${props.row.errors}`}</span> : null}
          </text>
        ) : (
          <text fg={look().color(theme())}>{look().label}</text>
        )}
      </box>
      {on() && props.row.tools.length ? (
        <text fg={theme().text.faint}>{`  └ ${clip(props.row.tools.map((t) => `${t.name} ×${t.count}`).join(", "), WIDTH - 4)}`}</text>
      ) : null}
      {!on() && props.row.error ? <text fg={theme().text.faint}>{`  └ ${clip(props.row.error, WIDTH - 4)}`}</text> : null}
    </box>
  )
}

export const Mcp = (props: { s: Snapshot }) => {
  const connected = () => props.s.mcp.filter((r) => r.state === "connected").length
  return (
    <box flexDirection="column">
      <Title label="MCP" right={`${connected()} de ${props.s.mcp.length} ${props.s.mcp.length === 1 ? "conectado" : "conectados"}`} />
      <For each={props.s.mcp}>{(row) => <Server row={row} />}</For>
    </box>
  )
}
