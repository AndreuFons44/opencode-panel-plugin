/** @jsxImportSource @opentui/solid */
// Cambios sin commit de la carpeta de la sesión, según git: archivos con sus líneas añadidas y quitadas.
// Apagada de serie; sin cambios, no se pinta. Un clic en un archivo lo abre en el inspector.

import { createSignal, For } from "solid-js"
import { plural } from "../../lib/format"
import { linesText, shortPath, type ChangedFile } from "../../lib/review"
import type { Snapshot } from "../../data/snapshot"
import { Lines, statusColor, statusLetter } from "../change-parts"
import { openInspector } from "../Inspector"
import { Fold, settings, theme } from "../parts"
import { WIDTH } from "../style"

/** Archivos a la vista con la lista recortada */
const MAX_FILES = 5
/** Si la lista recortada está desplegada (se recuerda al reiniciar) */
const OPEN_KEY = "changes.files"

const mode = () => settings().current().values.changes.files

export const hasChanges = (s: Snapshot) => !!s.changes?.files.length

/** Lo que se puede pulsar para abrir el inspector: se marca al pasar el ratón */
const Clickable = (props: { onClick: () => void; top?: number; children: any }) => {
  const [over, setOver] = createSignal(false)
  return (
    <box
      flexDirection="row"
      justifyContent="space-between"
      marginTop={props.top ?? 0}
      backgroundColor={over() ? theme().background.raised.high : undefined}
      onMouseOver={() => setOver(true)}
      onMouseOut={() => setOver(false)}
      onMouseUp={props.onClick}
    >
      {props.children}
    </box>
  )
}

const FileRow = (props: { f: ChangedFile }) => (
  <Clickable onClick={() => openInspector(props.f.file)}>
    <text>
      <span style={{ fg: statusColor(props.f) }}>{`${statusLetter(props.f)} `}</span>
      <span style={{ fg: theme().text.muted }}>{shortPath(props.f.file, WIDTH - 3 - linesText(props.f).length)}</span>
    </text>
    <Lines f={props.f} />
  </Clickable>
)

export const Changes = (props: { s: Snapshot }) => {
  const files = () => props.s.changes?.files ?? []
  const long = () => mode() === "toggle" && files().length > MAX_FILES
  const open = () => settings().isOpen(OPEN_KEY)
  const shown = () => (mode() === "total" ? [] : long() && !open() ? files().slice(0, MAX_FILES) : files())

  return (
    <box flexDirection="column">
      <Clickable top={1} onClick={() => openInspector()}>
        <text fg={theme().text.base}>
          <b>Cambios sin commit</b>
        </text>
        <Lines f={props.s.changes ?? { additions: 0, deletions: 0 }} />
      </Clickable>
      {mode() === "total" ? (
        <Clickable onClick={() => openInspector()}>
          <text fg={theme().text.muted}>{plural(files().length, "archivo", "archivos")}</text>
        </Clickable>
      ) : null}
      <For each={shown()}>{(f) => <FileRow f={f} />}</For>
      {long() ? <Fold open={open()} text={`${files().length - MAX_FILES} más`} onToggle={() => settings().toggleOpen(OPEN_KEY)} /> : null}
    </box>
  )
}
