/** @jsxImportSource @opentui/solid */
// Code review: el último /review de la sesión (en marcha, hecho o fallido), si se han tocado archivos
// después, y los cambios sin commit de la carpeta.

import { For, Show } from "solid-js"
import { ago, duration, fit, plural } from "../../lib/format"
import { afterText, linesText, shortPath, type ChangedFile } from "../../lib/review"
import type { Snapshot } from "../../data/snapshot"
import { Fold, Row, Title, ink, now, settings, theme } from "../parts"
import { WIDTH } from "../style"

/** Archivos a la vista con la lista recortada */
const MAX_FILES = 5
/** Si la lista recortada está desplegada (se recuerda al reiniciar) */
const OPEN_KEY = "review.files"

const opts = () => settings().current().values.review

/** Hay review, o cambios por revisar (si no se ha elegido «solo tras un review») */
export const hasReview = (s: Snapshot) => !!s.review || (opts().when === "changes" && !!s.changes?.files.length)

/** "+6 −2" en verde y rojo */
const Lines = (props: { f: { additions: number; deletions: number; status?: string } }) => {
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
    <text fg={theme().text.muted}>{`  ${shortPath(props.f.file, WIDTH - 3 - linesText(props.f).length)}`}</text>
    <Lines f={props.f} />
  </box>
)

export const Review = (props: { s: Snapshot }) => {
  const r = () => props.s.review
  const files = () => props.s.changes?.files ?? []
  const state = (): { text: string; color?: ReturnType<typeof ink> } => {
    const x = r()
    if (!x) return { text: "sin revisar" }
    if (x.state === "running")
      return { text: `↻ ${duration(Math.max(0, (now() - x.start) / 1000))}`, color: ink(theme().text.feedback.info.base) }
    const when = `hace ${ago(x.end ?? x.start, now())}`
    if (x.state === "error") return { text: `✗ falló ${when}`, color: ink(theme().text.feedback.error.base) }
    if (x.state === "cancelled") return { text: `■ cortado ${when}`, color: ink(theme().text.feedback.warning.base) }
    return { text: `✓ ${when}`, color: ink(theme().text.feedback.success.base) }
  }
  const long = () => opts().files === "toggle" && files().length > MAX_FILES
  const open = () => settings().isOpen(OPEN_KEY)
  const shown = () => (opts().files === "hidden" ? [] : long() && !open() ? files().slice(0, MAX_FILES) : files())
  const count = () => plural(files().length, "archivo", "archivos")

  return (
    <box flexDirection="column">
      <Title label="Code review" right={state().text} rightColor={state().color} />
      <Show when={r()}>
        <Row label={r()!.state === "running" ? "Revisando" : "Revisado"} value={r()!.target} />
      </Show>
      <Show when={r()?.changedAfter.length}>
        <text fg={ink(theme().text.feedback.warning.base)}>{`▲ ${afterText(r()!.changedAfter)}`}</text>
      </Show>
      <Show when={files().length}>
        <box flexDirection="row" justifyContent="space-between">
          <text fg={theme().text.muted}>Sin commit</text>
          <box flexDirection="row">
            <text fg={theme().text.base}>{`${fit(count(), WIDTH, "Sin commit", linesText(props.s.changes!))} `}</text>
            <Lines f={props.s.changes!} />
          </box>
        </box>
        <For each={shown()}>{(f) => <FileRow f={f} />}</For>
        {long() ? <Fold lead="  " open={open()} text={`${files().length - MAX_FILES} más`} onToggle={() => settings().toggleOpen(OPEN_KEY)} /> : null}
      </Show>
    </box>
  )
}
