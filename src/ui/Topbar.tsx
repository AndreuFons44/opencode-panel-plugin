/** @jsxImportSource @opentui/solid */
// Barra de la conversación: una línea encima del cuadro de texto con el modelo, el proveedor y el contexto.
// Mientras la IA trabaja se tiñe con el color de la marca y dice qué hace; al acabar, "✓ listo en…".
// Todo se ajusta en HUD settings › Barra de la conversación (lib/settings.ts); los textos, en lib/topbar.ts.

import { useTerminalDimensions } from "@opentui/solid"
import { createMemo, createSignal, For, onCleanup } from "solid-js"
import { contextBar, usedPct } from "../lib/context-buckets"
import {
  barColors,
  fitPieces,
  leftPieces,
  MINIBAR,
  rightPieces,
  topbarState,
  type Piece,
  type TopbarOptions,
} from "../lib/topbar"
import type { Snapshot } from "../data/snapshot"
import { SegmentBar, pluginContext, settings, theme } from "./parts"
import { CATEGORY_COLORS, CONTEXT_COLORS, levelColor } from "./style"

export const Topbar = (props: { sessionID: string; snapshot: (sessionID: string | undefined) => Snapshot }) => {
  const ctx = pluginContext()
  const dims = useTerminalDimensions()

  // Reloj de 1 s: el "trabajando 12s" y el "✓ listo" que se va solo
  const [now, setNow] = createSignal(Date.now())
  const timer = setInterval(() => setNow(Date.now()), 1000)
  onCleanup(() => clearInterval(timer))

  const s = createMemo(() => props.snapshot(props.sessionID))
  const cfg = () => settings().current()
  const v = () => cfg().values.topbar

  const opts = (): TopbarOptions => ({
    provider: v().provider === "shown",
    effort: v().effort === "shown",
    limit: v().limit === "shown",
    minibar: v().minibar === "shown",
    done: v().done === "shown",
  })

  // Cuándo empezó a trabajar: el turno nuevo tarda en aparecer en la lista de mensajes, así que se
  // apunta aquí al pasar a "trabajando" (si el turno abierto ya está, manda su inicio)
  let wasRunning = false
  let started: number | undefined
  const since = createMemo(() => {
    const running = s().running
    if (running && !wasRunning) started = Date.now()
    if (!running) started = undefined
    wasRunning = running
    return started
  })

  const used = () => s().breakdown?.used ?? s().context.used
  const limit = () => s().breakdown?.limit || s().context.limit
  const input = () => {
    const last = s().turns[s().turns.length - 1]
    const open = last && !last.end
    // Trabajando: el turno abierto, o uno vacío desde que se vio empezar (nunca el anterior ya acabado)
    const turn = s().running
      ? open
        ? { start: Math.min(last.start, since() ?? last.start), generated: last.generated, genSecs: last.genSecs }
        : { start: since() ?? now(), generated: 0, genSecs: 0 }
      : last
        ? { start: last.start, end: last.end, generated: last.generated, genSecs: last.genSecs }
        : undefined
    return {
      running: s().running,
      modelName: s().modelName,
      providerName: s().providerName,
      effort: s().effort,
      used: used(),
      limit: limit(),
      five: s().limits.applies ? s().limits.five?.pct : undefined,
      tool: s().tools.running?.name,
      turn,
    }
  }
  const state = () => topbarState(input(), now(), opts())
  const colors = () => barColors(s().company.color, v().background as "working" | "always" | "never", state())

  // Ancho útil: el del cuadro de texto (lo que deja el panel lateral), menos el margen de 1 a cada lado
  const [width, setWidth] = createSignal(0)
  const pieces = () =>
    fitPieces(
      leftPieces(input(), opts(), state(), now()),
      rightPieces(input(), opts()),
      Math.max(10, (width() || dims().width) - 2),
    )

  // Minibarra: los mismos tramos de colores que la sección Contexto, en MINIBAR celdas
  const bar = () => {
    const b = s().breakdown
    const items = b
      ? b.categories.map((c) => ({ value: c.tokens, color: CATEGORY_COLORS[c.key] ?? CATEGORY_COLORS.other }))
      : s().context.parts.filter((p) => p.value > 0).map((p) => ({ value: p.value, color: CONTEXT_COLORS[p.key] }))
    return contextBar(items, used(), limit(), b?.reserve ?? 0, MINIBAR)
  }

  const color = (p: Piece) => {
    const c = colors()
    switch (p.tone) {
      case "icon":
        return c.accent ?? theme().text.base
      case "name":
        return c.name ?? theme().text.base
      case "accent":
        return c.accent ?? theme().text.base
      case "ok":
        return theme().text.feedback.success.base
      case "level":
        return levelColor(theme(), usedPct(used(), limit()))
      default:
        return c.muted ?? theme().text.muted
    }
  }

  return (
    <box
      width="100%"
      height={1}
      onSizeChange={function (this: { width: number }) {
        setWidth(this.width)
      }}
      flexDirection="row"
      justifyContent="space-between"
      backgroundColor={colors().bg ?? theme().background.raised.high}
      paddingLeft={1}
      paddingRight={1}
    >
      <text>
        <For each={pieces().left}>
          {(p) =>
            p.tone === "name" ? (
              <span style={{ fg: color(p), bold: true }}>{p.text}</span>
            ) : (
              <span style={{ fg: color(p) }}>{p.text}</span>
            )
          }
        </For>
      </text>
      <box flexDirection="row">
        <For each={pieces().right}>
          {(p) =>
            p.tone === "bar" ? (
              <SegmentBar parts={bar().parts} free={bar().freeCells} reserve={bar().reserveCells} style="thin" />
            ) : (
              <text fg={color(p)}>{p.text}</text>
            )
          }
        </For>
      </box>
    </box>
  )
}
