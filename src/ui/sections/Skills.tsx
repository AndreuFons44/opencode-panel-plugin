/** @jsxImportSource @opentui/solid */
// Skills activadas en la sesión, la más reciente arriba.

import { For } from "solid-js"
import { ago, fit } from "../../lib/format"
import type { Snapshot } from "../../data/snapshot"
import { Note, PartialNote, Title, now, theme, ink } from "../parts"
import { CATEGORY_COLORS, WIDTH } from "../style"

export const Skills = (props: { s: Snapshot }) => {
  const k = () => props.s.skills
  return (
    <box flexDirection="column">
      <Title label="Skills" right={`${k().length} ${k().length === 1 ? "activada" : "activadas"}`} />
      <PartialNote s={props.s} />
      {k().length === 0 ? <Note>Ninguna activada</Note> : null}
      <For each={k()}>
        {(skill, i) => (
          <box flexDirection="row" justifyContent="space-between">
            <text>
              <span style={{ fg: ink(CATEGORY_COLORS.skills!) }}>✦ </span>
              <span style={{ fg: i() === 0 ? theme().text.base : theme().text.muted }}>{fit(skill.name, WIDTH, "✦ ", `hace ${ago(skill.at, now())}`)}</span>
            </text>
            <text fg={theme().text.faint}>hace {ago(skill.at, now())}</text>
          </box>
        )}
      </For>
    </box>
  )
}
