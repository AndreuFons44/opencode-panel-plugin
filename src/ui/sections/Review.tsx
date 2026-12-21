/** @jsxImportSource @opentui/solid */
// Revisión de código: quién revisa (/review o un agente revisor) y qué está haciendo, si se han tocado
// archivos después, y los cambios sin commit de la carpeta (se pueden ocultar para ver solo el revisor).

import { For, Show } from "solid-js"
import { ago, clip, duration, fit, plural } from "../../lib/format"
import { afterText, linesText, shortPath, type ChangedFile, type Review as ReviewData } from "../../lib/review"
import type { Snapshot } from "../../data/snapshot"
import { Fold, Title, ink, now, settings, theme } from "../parts"
import { WIDTH } from "../style"

/** Archivos a la vista con la lista recortada */
const MAX_FILES = 5
/** Si la lista recortada está desplegada (se recuerda al reiniciar) */
const OPEN_KEY = "review.files"

const opts = () => settings().current().values.review

/** Las que tocan según el ajuste «Agentes revisores» */
const shownReviews = (s: Snapshot) => (opts().agents === "hidden" ? s.reviews.filter((r) => !r.agent) : s.reviews)

/** Hay revisión, o cambios por revisar (si no se ha elegido «solo al revisar») */
export const hasReview = (s: Snapshot) => shownReviews(s).length > 0 || (opts().when === "changes" && !!s.changes?.files.length)

const ICON: Record<ReviewData["state"], string> = { running: "◉", ok: "✓", error: "✗", cancelled: "■" }
const colorOf = (state: ReviewData["state"]) =>
  ink(
    state === "running"
      ? theme().text.feedback.info.base
      : state === "ok"
        ? theme().text.feedback.success.base
        : state === "error"
          ? theme().text.feedback.error.base
          : theme().text.feedback.warning.base,
  )

/** Quién revisa y cómo va, como una tarea: nombre, encargo y qué está haciendo */
const Reviewer = (props: { r: ReviewData }) => {
  const r = () => props.r
  const active = () => r().state === "running"
  const time = () => {
    if (active()) return `↻ ${duration(Math.max(0, (now() - r().start) / 1000))}`
    const when = `hace ${ago(r().end ?? r().start, now())}`
    return r().state === "error" ? `falló ${when}` : r().state === "cancelled" ? `cortada ${when}` : when
  }
  const tools = () => (active() && r().activity?.tools ? `${r().activity!.tools} herram. · ` : "")
  return (
    <box flexDirection="column">
      <box flexDirection="row" justifyContent="space-between">
        <text>
          <span style={{ fg: colorOf(r().state) }}>{`${ICON[r().state]} `}</span>
          <span style={{ fg: theme().text.base }}>{fit(r().who, WIDTH, "◉ ", tools(), time())}</span>
        </text>
        <text>
          <span style={{ fg: theme().text.faint }}>{tools()}</span>
          <span style={{ fg: active() ? colorOf("running") : theme().text.faint }}>{time()}</span>
        </text>
      </box>
      {r().target ? <text fg={theme().text.faint}>{`  └ ${clip(r().target, WIDTH - 4)}`}</text> : null}
      {active() && opts().doing !== "hidden" && r().activity ? (
        <text>
          <span style={{ fg: colorOf("running") }}>{"  ⟳ "}</span>
          <span style={{ fg: theme().text.muted }}>{clip(r().activity!.doing, WIDTH - 4)}</span>
        </text>
      ) : null}
    </box>
  )
}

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
  const reviews = () => shownReviews(props.s)
  const last = () => reviews()[0]
  const files = () => (opts().files === "hidden" ? [] : (props.s.changes?.files ?? []))
  const title = () => {
    const state = last()?.state
    if (!state) return "sin revisar"
    if (state === "running") return reviews().length > 1 ? `${reviews().length} en marcha` : "en marcha"
    return state === "ok" ? "hecha" : state === "error" ? "falló" : "cortada"
  }
  const long = () => opts().files === "toggle" && files().length > MAX_FILES
  const open = () => settings().isOpen(OPEN_KEY)
  const shown = () => (opts().files === "total" ? [] : long() && !open() ? files().slice(0, MAX_FILES) : files())
  const count = () => plural(files().length, "archivo", "archivos")

  return (
    <box flexDirection="column">
      <Title label="Revisión de código" right={title()} rightColor={last() ? colorOf(last()!.state) : undefined} />
      <For each={reviews()}>{(r) => <Reviewer r={r} />}</For>
      <Show when={last()?.changedAfter.length}>
        <text fg={ink(theme().text.feedback.warning.base)}>{`▲ ${afterText(last()!.changedAfter)}`}</text>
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
