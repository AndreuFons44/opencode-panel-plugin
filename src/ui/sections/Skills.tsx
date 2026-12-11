/** @jsxImportSource @opentui/solid */
// Skills activadas en la sesión, la más reciente arriba.

import { For } from "solid-js"
import { ago } from "../../lib/format"
import type { Snapshot } from "../../data/snapshot"
import { Note, Title, theme } from "../parts"
import { CATEGORY_COLORS } from "../style"

export const Skills = (props: { s: Snapshot }) => {
  const k = () => props.s.skills
  return (
    <box flexDirection="column">
      <Title label="Skills" right={`${k().length} ${k().length === 1 ? "activada" : "activadas"}`} />
      {k().length === 0 ? <Note>Ninguna activada</Note> : null}
      <For each={k()}>
        {(skill, i) => (
          <box flexDirection="row" justifyContent="space-between">
            <text>
              <span style={{ fg: CATEGORY_COLORS.skills }}>✦ </span>
              <span style={{ fg: i() === 0 ? theme().text.base : theme().text.muted }}>{skill.name}</span>
            </text>
            <text fg={theme().text.faint}>hace {ago(skill.at)}</text>
          </box>
        )}
      </For>
    </box>
  )
}
