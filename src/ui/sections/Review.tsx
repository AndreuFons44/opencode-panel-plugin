/** @jsxImportSource @opentui/solid */
// Revisión de código: quién revisa (/review o un agente revisor), qué está haciendo y si se han tocado
// archivos después. Sin revisiones en la sesión, no se pinta.

import { For, Show } from "solid-js"
import { ago, clip, duration, fit } from "../../lib/format"
import { afterText, reviewsBar, reviewsTitle, reviewsVisible, type Review as ReviewData } from "../../lib/review"
import type { Snapshot } from "../../data/snapshot"
import { SegmentBar, Title, ink, now, settings, theme, type BarStyle } from "../parts"
import { WIDTH } from "../style"

const opts = () => settings().current().values.review

/** Las que tocan según el ajuste «Agentes revisores» */
const wanted = (s: Snapshot) => (opts().agents === "hidden" ? s.reviews.filter((r) => !r.agent) : s.reviews)
const shownReviews = (s: Snapshot, at: number) => reviewsVisible(wanted(s), at, opts().keep)

/** Hay una revisión en marcha, o acabada hace poco (opción «Cuánto se queda a la vista») */
export const hasReview = (s: Snapshot) => shownReviews(s, Date.now()).length > 0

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
    return r().state === "error" ? `falló ${when}` : r().state === "cancelled" ? `interrumpida ${ago(r().end ?? r().start, now())}` : when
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

export const Review = (props: { s: Snapshot }) => {
  // Con el reloj: en reposo el panel no se vuelve a pintar solo, y la acabada tiene que quitarse a su hora
  const reviews = () => shownReviews(props.s, now())
  const title = () => reviewsTitle(reviews())
  // El mismo en toda la tanda
  const changed = () => reviews()[0]?.changedAfter ?? []
  // De la tanda entera, también las acabadas que ya no salen (con «Cuánto se queda a la vista» en «no se queda»)
  const bar = () =>
    opts().bar === "hidden" ? [] : reviewsBar(wanted(props.s), WIDTH).map((p) => ({ cells: p.cells, color: colorOf(p.state) }))

  return (
    <Show when={reviews().length}>
      <box flexDirection="column">
        <Title label="Revisión de código" right={title()?.text} rightColor={title() ? colorOf(title()!.state) : undefined} />
        <Show when={bar().length}>
          <SegmentBar parts={bar()} free={0} style={opts().bar as BarStyle} />
        </Show>
        <For each={reviews()}>{(r) => <Reviewer r={r} />}</For>
        <Show when={changed().length}>
          <text fg={ink(theme().text.feedback.warning.base)}>{`▲ ${afterText(changed())}`}</text>
        </Show>
      </box>
    </Show>
  )
}
