/** @jsxImportSource @opentui/solid */
// Cambios sin commit de la carpeta de la sesión, según git: archivos con sus líneas añadidas y quitadas.
// Apagada de serie; sin cambios, no se pinta.

import { For } from "solid-js"
import { plural } from "../../lib/format"
import { linesText, shortPath, type ChangedFile } from "../../lib/review"
import type { Snapshot } from "../../data/snapshot"
import { Fold, ink, settings, theme } from "../parts"
import { WIDTH } from "../style"

/** Archivos a la vista con la lista recortada */
const MAX_FILES = 5
/** Si la lista recortada está desplegada (se recuerda al reiniciar) */
const OPEN_KEY = "changes.files"

const mode = () => settings().current().values.changes.files

export const hasChanges = (s: Snapshot) => !!s.changes?.files.length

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

const FileRow = (props: { f: ChangedFile }) => (
  <box flexDirection="row" justifyContent="space-between">
    <text fg={theme().text.muted}>{`${shortPath(props.f.file, WIDTH - 1 - linesText(props.f).length)}`}</text>
    <Lines f={props.f} />
  </box>
)

export const Changes = (props: { s: Snapshot }) => {
  const files = () => props.s.changes?.files ?? []
  const long = () => mode() === "toggle" && files().length > MAX_FILES
  const open = () => settings().isOpen(OPEN_KEY)
  const shown = () => (mode() === "total" ? [] : long() && !open() ? files().slice(0, MAX_FILES) : files())

  return (
    <box flexDirection="column">
      <box flexDirection="row" justifyContent="space-between" paddingTop={1}>
        <text fg={theme().text.base}>
          <b>Cambios sin commit</b>
        </text>
        <Lines f={props.s.changes ?? { additions: 0, deletions: 0 }} />
      </box>
      {mode() === "total" ? <text fg={theme().text.muted}>{plural(files().length, "archivo", "archivos")}</text> : null}
      <For each={shown()}>{(f) => <FileRow f={f} />}</For>
      {long() ? <Fold open={open()} text={`${files().length - MAX_FILES} más`} onToggle={() => settings().toggleOpen(OPEN_KEY)} /> : null}
    </box>
  )
}
