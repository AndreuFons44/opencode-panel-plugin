/** @jsxImportSource @opentui/solid */
// Piezas de los cambios sin commit que comparten el panel, la barra de conversación y el inspector.

import { For } from "solid-js"
import { linesText } from "../lib/review"
import { ink, theme } from "./parts"

/** La letra de cada estado, como en git: A nuevo, M modificado, D borrado */
export const statusLetter = (f: { status?: string }) => (f.status === "added" ? "A" : f.status === "deleted" ? "D" : "M")

export const statusColor = (f: { status?: string }) => {
  const c = theme().text.feedback
  return ink(f.status === "added" ? c.success.base : f.status === "deleted" ? c.error.base : c.warning.base)
}

/** "+6 −2" en verde y rojo */
export const Lines = (props: { f: { additions: number; deletions: number; status?: string } }) => {
  const f = () => props.f
  return (
    <text>
      <For each={linesText(f()).split(" ")}>
        {(t, i) => (
          <span
            style={{
              fg: t.startsWith("+")
                ? ink(theme().text.feedback.success.base)
                : t.startsWith("−")
                  ? ink(theme().text.feedback.error.base)
                  : theme().text.faint,
            }}
          >
            {`${i() ? " " : ""}${t}`}
          </span>
        )}
      </For>
    </text>
  )
}
