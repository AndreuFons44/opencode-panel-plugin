/** @jsxImportSource @opentui/solid */
// Cambios sin commit de la carpeta de la sesión, según git: archivos con sus líneas añadidas y quitadas.
// Apagada de serie; sin cambios, no se pinta. Un clic en un archivo lo abre en el inspector.

import { For, Show } from "solid-js"
import { fileRows, shortDir } from "../../lib/diff"
import { plural } from "../../lib/format"
import { linesText, shortPath, type ChangedFile } from "../../lib/review"
import type { Snapshot } from "../../data/snapshot"
import { Lines, statusColor, statusLetter } from "../change-parts"
import { openInspector } from "../Inspector"
import { Clickable, Fold, settings, theme } from "../parts"
import { WIDTH } from "../style"

/** Archivos a la vista con la lista recortada */
const MAX_FILES = 5
/** Si la lista recortada está desplegada (se recuerda al reiniciar) */
const OPEN_KEY = "changes.files"

const mode = () => settings().current().values.changes.files

export const hasChanges = (s: Snapshot) => !!s.changes?.files.length

/** Agrupar por carpeta (menú → Cambios sin commit). Si todos están sueltos en la raíz, no hace falta */
const grouped = (files: readonly ChangedFile[]) =>
  settings().current().values.changes.group !== "no" && files.some((f) => /[\\/]/.test(f.file))

const DirRow = (props: { dir: string; count: number }) => {
  const right = () => plural(props.count, "archivo", "archivos")
  return (
    <box flexDirection="row" justifyContent="space-between">
      <text fg={theme().text.muted}>{shortDir(props.dir, WIDTH - 1 - right().length)}</text>
      <text fg={theme().text.faint}>{right()}</text>
    </box>
  )
}

/** Un archivo: con `name`, debajo de su carpeta y solo con su nombre */
const FileRow = (props: { f: ChangedFile; name?: string }) => (
  <Clickable onClick={() => openInspector(props.f.file)}>
    <text>
      <span style={{ fg: statusColor(props.f) }}>{`${props.name ? "  " : ""}${statusLetter(props.f)} `}</span>
      <span style={{ fg: theme().text.muted }}>{shortPath(props.name ?? props.f.file, WIDTH - (props.name ? 5 : 3) - linesText(props.f).length)}</span>
    </text>
    <Lines f={props.f} />
  </Clickable>
)

export const Changes = (props: { s: Snapshot }) => {
  const files = () => props.s.changes?.files ?? []
  const long = () => mode() === "toggle" && files().length > MAX_FILES
  const open = () => settings().isOpen(OPEN_KEY)
  const shown = () => (mode() === "total" ? [] : long() && !open() ? files().slice(0, MAX_FILES) : files())

  /** Cuántos hay en una carpeta, también los que no salen */
  const counts = () => {
    const out = new Map<string, number>()
    let dir = ""
    for (const r of fileRows(files())) r.file ? out.set(dir, (out.get(dir) ?? 0) + 1) : (dir = r.dir!)
    return out
  }
  const inDir = (dir: string) => counts().get(dir) ?? 0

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
      <Show when={grouped(files())} fallback={<For each={shown()}>{(f) => <FileRow f={f} />}</For>}>
        <For each={fileRows(shown())}>
          {(r) => (r.file ? <FileRow f={r.file} name={r.name} /> : <DirRow dir={r.dir!} count={inDir(r.dir!)} />)}
        </For>
      </Show>
      {long() ? <Fold open={open()} text={`${files().length - MAX_FILES} más`} onToggle={() => settings().toggleOpen(OPEN_KEY)} /> : null}
    </box>
  )
}
