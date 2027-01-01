/** @jsxImportSource @opentui/solid */
// Barra de conversación: una línea encima del cuadro de texto con el modelo, el proveedor y el contexto.
// Mientras la IA trabaja se tiñe con el color del proveedor (el de la cabecera del panel) y dice qué hace; al acabar, "✓ listo en…".
// Todo se ajusta en Panel settings › Barra de conversación (lib/settings.ts); los textos, en lib/topbar.ts.

import type { BoxRenderable, RGBA } from "@opentui/core"
import { useTerminalDimensions } from "@opentui/solid"
import { createMemo, createSignal, For, onCleanup, Show } from "solid-js"
import { usedPct } from "../lib/context-buckets"
import { fresh } from "../lib/limits"
import {
  barColors,
  fitPieces,
  leftPieces,
  hexOfInts,
  isOpencodeUsage,
  modeNoticeText,
  type ModeNoticeStyle,
  MODE_NOTICE_MS,
  modeChanged,
  rightPieces,
  topbarState,
  type Piece,
  type TopbarOptions,
} from "../lib/topbar"
import type { Snapshot } from "../data/snapshot"
import { textOn } from "../lib/brands"
import { openInspector } from "./Inspector"
import { ink, settings, surface, theme } from "./parts"
import { editing, Gear, setAnchor, useHover } from "./QuickCard"
import { Lines } from "./change-parts"
import { hasChanges } from "./sections/Changes"
import { levelColor } from "./style"

export const Topbar = (props: {
  sessionID: string | undefined
  snapshot: (sessionID: string | undefined) => Snapshot
  /** En la pantalla de inicio la barra no está pegada al cuadro de texto: quien la coloca dice cuál es */
  prompt?: () => BoxRenderable | undefined
}) => {
  const dims = useTerminalDimensions()

  // Reloj de 1 s: el "trabajando 12s" y el "✓ listo" que se va solo
  const [now, setNow] = createSignal(Date.now())
  const timer = setInterval(() => setNow(Date.now()), 1000)
  onCleanup(() => clearInterval(timer))

  const { over, enter, leave } = useHover()
  const s = createMemo(() => props.snapshot(props.sessionID))
  const cfg = () => settings().current()
  const v = () => cfg().values.topbar

  // La línea de la izquierda sigue la del cuadro de texto (su color cambia con el modo: Build, Plan…).
  // Opencode no da a los plugins el modo elegido, así que se copia del cuadro que hay debajo.
  let self: BoxRenderable | undefined
  const [line, setLine] = createSignal<{ color: RGBA; box: BoxRenderable }>()
  // Fondo del cuadro de texto de abajo: la barra en reposo lleva el mismo, para que parezcan una pieza
  const [promptBg, setPromptBg] = createSignal<string>()
  // El cuadro de texto: la caja visible con borde solo a la izquierda que empieza justo debajo de la barra
  const findPrompt = (): BoxRenderable | undefined => {
    const me: any = self
    if (!me) return
    let root: any = me
    for (let up = 0; root.parent && up < 6; up++) root = root.parent
    let best: any
    const stack: any[] = [[root, 0]]
    while (stack.length) {
      const [n, depth] = stack.pop()
      if (n === me) continue
      const b = n.border
      if (Array.isArray(b) && b.length === 1 && b[0] === "left" && n.borderColor && n.height > 0 && n.width > 0)
        if (n.y > me.y && n.y - me.y <= 3 && (!best || n.y < best.y)) best = n
      if (depth < 12) for (const c of n.getChildren?.() ?? []) stack.push([c, depth + 1])
    }
    return best
  }
  // Lo que opencode repite y la barra ya enseña: la línea «Build · modelo · proveedor» de dentro del
  // cuadro y el consumo de debajo. Opencode no da huecos para quitarlos, así que se esconden sus piezas
  // mientras la barra está puesta y se devuelven al quitarla (o al cambiar la opción).
  const hidden = new Set<any>()
  const hide = (n: any) => {
    if (n.visible) {
      n.visible = false
      hidden.add(n)
    }
  }
  const restore = () => {
    for (const n of hidden) if (!n.isDestroyed) n.visible = true
    hidden.clear()
  }
  const hideRepeated = (prompt: any) => {
    // Dentro del cuadro: lo que va después del área de texto
    const stack: any[] = [prompt]
    while (stack.length) {
      const n = stack.pop()
      const kids: any[] = n.getChildren?.() ?? []
      const i = kids.findIndex((c) => String(c.id).startsWith("textarea"))
      if (i >= 0) {
        for (const after of kids.slice(i + 1)) for (const c of after.getChildren?.() ?? []) hide(c)
        break
      }
      stack.push(...kids)
    }
    // Debajo del cuadro: el texto del consumo
    const below: any[] = [...(prompt.parent?.getChildren?.() ?? [])].filter((c: any) => c !== prompt && c.y > prompt.y)
    while (below.length) {
      const n = below.pop()
      let text = ""
      try {
        text = n.plainText ?? ""
      } catch {}
      if (text && isOpencodeUsage(text)) hide(n)
      below.push(...(n.getChildren?.() ?? []))
    }
  }
  // El modo (Build, Plan…): opencode no lo da a los plugins; es el primer texto que pinta el cuadro
  // después del área de texto (aunque esté escondido, lo sigue actualizando)
  const readMode = (prompt: any): string => {
    const stack: any[] = [prompt]
    while (stack.length) {
      const n = stack.pop()
      const kids: any[] = n.getChildren?.() ?? []
      const i = kids.findIndex((c) => String(c.id).startsWith("textarea"))
      if (i < 0) {
        stack.push(...kids)
        continue
      }
      const rest: any[] = kids.slice(i + 1)
      while (rest.length) {
        const m = rest.shift()
        let text = ""
        try {
          text = m.plainText ?? ""
        } catch {}
        if (text.trim()) return text.trim()
        rest.unshift(...(m.getChildren?.() ?? []))
      }
      return ""
    }
    return ""
  }
  const mountedAt = Date.now()
  const [mode, setMode] = createSignal("")
  let seen: { mode: string; sessionID?: string } | undefined
  const [notice, setNotice] = createSignal<{ style: ModeNoticeStyle; text: string; until: number }>()

  const watch = setInterval(() => {
    const box = props.prompt ? props.prompt() : findPrompt()
    const cur = line()
    if (box) {
      const next = { mode: readMode(box), sessionID: props.sessionID }
      if (next.mode) {
        const style = v().modeNotice
        if (style !== "hidden" && modeChanged(seen, next, Date.now() - mountedAt)) {
          const st = (["label", "tab", "flash"].includes(style) ? style : "label") as ModeNoticeStyle
          setNotice({ style: st, text: modeNoticeText(st, next.mode), until: Date.now() + MODE_NOTICE_MS })
        }
        seen = next
        if (next.mode !== mode()) setMode(next.mode)
      }
    }
    const n = notice()
    if (n && Date.now() >= n.until) setNotice(undefined)
    if (box && v().repeated === "hidden") hideRepeated(box)
    else if (hidden.size) restore()
    if (!box) return cur && setLine(undefined)
    if (!cur || cur.box !== box || !cur.color.equals(box.borderColor)) setLine({ color: box.borderColor, box })
    const bg = backgroundOf(box)
    if (bg !== promptBg()) setPromptBg(bg)
  }, 150)
  onCleanup(() => {
    clearInterval(watch)
    restore()
  })

  const opts = (): TopbarOptions => ({
    mode: v().mode === "shown",
    provider: v().provider === "shown",
    effort: v().effort === "shown",
    limit: v().limit === "shown",
    done: v().done !== "hidden",
    doneShows: v().done === "tokens" ? "tokens" : v().done === "speed" ? "speed" : "time",
  })

  // Cuándo empezó a trabajar: el turno nuevo tarda en aparecer en la lista de mensajes, así que se
  // apunta aquí al pasar a "trabajando" (en cuanto está en la lista, manda su inicio)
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
    // Trabajando: lo que lleva el turno en curso, o uno vacío mientras no haya pasos (nunca el anterior ya acabado)
    const work = s().work
    const start = work?.start ?? since() ?? now()
    const turn = s().running
      ? work?.stepped && last
        ? { start, written: last.written, generated: last.generated, genSecs: last.genSecs }
        : { start, written: 0, generated: 0, genSecs: 0 }
      : last
        ? { start: last.start, end: last.end, written: last.written, generated: last.generated, genSecs: last.genSecs, cut: last.cut }
        : undefined
    return {
      running: s().running,
      mode: mode() || undefined,
      modelName: s().modelName,
      providerName: s().providerName,
      effort: s().effort,
      used: used(),
      limit: limit(),
      five: s().limits.applies ? fresh(s().limits.five, now())?.pct : undefined,
      changes: v().changes === "line" && hasChanges(s()) ? s().changes : undefined,
      tool: s().tools.running?.name,
      turn,
    }
  }
  const state = () => topbarState(input(), now(), opts())
  const colors = () => barColors(s().company.color, v().background as "working" | "always" | "never", state(), surface())

  // Ancho útil: el del cuadro de texto (lo que deja el panel lateral), menos el margen de 1 a cada lado
  const [width, setWidth] = createSignal(0)
  const pieces = () =>
    fitPieces(
      leftPieces(input(), opts(), state(), now()),
      rightPieces(input(), opts()),
      Math.max(10, (width() || dims().width) - 2),
    )

  // Color del modo (el de su línea) y un texto oscuro que se lea encima
  const modeHex = () => {
    const c = line()?.color
    return c ? hexOfInts(c.toInts()) : (s().company.color ?? "#888888")
  }
  // Negro o blanco según se lea mejor sobre el color del modo (los temas claros traen modos oscuros)
  const onMode = () => textOn(modeHex())
  const above = () => {
    const n = notice()
    return n && n.style !== "flash" ? n : undefined
  }
  const flash = () => {
    const n = notice()
    return n && n.style === "flash" ? n : undefined
  }

  const color = (p: Piece) => {
    const c = colors()
    switch (p.tone) {
      case "mode":
        return line()?.color ?? c.accent ?? theme().text.base
      case "icon":
        return c.accent ?? theme().text.base
      case "name":
        return c.name ?? theme().text.base
      case "accent":
        return c.accent ?? theme().text.base
      case "ok":
        return ink(theme().text.feedback.success.base)
      case "level":
        // Sobre el color de marca, el verde/ámbar/rojo del nivel no se lee: va en el color del texto
        return c.solid ? (c.name ?? theme().text.base) : levelColor(theme(), usedPct(used(), limit()))
      case "added":
        return c.solid ? (c.name ?? theme().text.base) : ink(theme().text.feedback.success.base)
      case "removed":
        return c.solid ? (c.name ?? theme().text.base) : ink(theme().text.feedback.error.base)
      default:
        return c.muted ?? theme().text.muted
    }
  }

  return (
    <box
      ref={(r: BoxRenderable) => {
        self = r
        setAnchor("topbar", r)
      }}
      onMouseOver={enter}
      onMouseOut={leave}
      width="100%"
      height={1}
      flexDirection="row"
    >
      {/* Aviso de cambio de modo (etiqueta o pestaña): flota encima de la barra sin mover la conversación,
          con la línea del modo subiendo hasta él */}
      <Show when={above()}>
        {(n) => (
          <box position="absolute" top={-1} left={0} height={1} zIndex={10} flexDirection="row">
            <Show when={line()}>
              {(l) => (
                <box
                  height={1}
                  width={1}
                  flexShrink={0}
                  border={["left"]}
                  borderColor={l().color}
                  borderStyle={l().box.borderStyle}
                  customBorderChars={l().box.customBorderChars}
                />
              )}
            </Show>
            <box
              height={1}
              paddingLeft={n().style === "tab" ? 0 : 1}
              paddingRight={n().style === "tab" ? 0 : 1}
              backgroundColor={n().style === "tab" ? modeHex() : theme().background.raised.high}
            >
              <text>
                <span style={{ fg: n().style === "tab" ? onMode() : modeHex(), bold: true }}>{n().text}</span>
              </text>
            </box>
          </box>
        )}
      </Show>
      {/* Cambios sin commit: en su etiqueta, que también flota encima, en la otra punta. Un clic abre el inspector */}
      <box position="absolute" top={-1} right={0} height={1} zIndex={10} flexDirection="row">
      {/* Al pasar el ratón por la barra, el botón de sus ajustes, con el fondo de la conversación para tapar lo de debajo */}
      <Show when={over() || editing() === "topbar"}>
        <box backgroundColor={theme().background.base}>
          <Gear section="topbar" label="ajustes" />
        </box>
      </Show>
      <Show when={v().changes === "shown" && hasChanges(s())}>
        <box
          height={1}
          paddingLeft={1}
          paddingRight={1}
          backgroundColor={theme().background.raised.high}
          onMouseUp={() => openInspector()}
        >
          <Lines f={s().changes!} />
        </box>
      </Show>
      </box>
      <Show when={line()}>
        {(l) => (
          <box
            height={1}
            width={1}
            flexShrink={0}
            border={["left"]}
            borderColor={l().color}
            borderStyle={l().box.borderStyle}
            customBorderChars={l().box.customBorderChars}
          />
        )}
      </Show>
    <box
      flexGrow={1}
      height={1}
      onSizeChange={function (this: { width: number }) {
        setWidth(this.width)
      }}
      flexDirection="row"
      justifyContent="space-between"
      backgroundColor={flash() ? modeHex() : (colors().bg ?? promptBg() ?? theme().background.raised.high)}
      paddingLeft={1}
      paddingRight={1}
    >
      <Show
        when={flash()}
        fallback={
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
        }
      >
        {(n) => (
          <text>
            <span style={{ fg: onMode(), bold: true }}>{n().text}</span>
          </text>
        )}
      </Show>
      <box flexDirection="row">
        <For each={pieces().right}>{(p) => (
          // Los cambios sin commit, como en la etiqueta: un clic abre el inspector
          <text fg={flash() ? onMode() : color(p)} onMouseUp={p.tone === "added" || p.tone === "removed" ? () => openInspector() : undefined}>
            {p.text}
          </text>
        )}</For>
      </box>
    </box>
    </box>
  )
}

/** El primer fondo con color de una caja o de lo de dentro (el cuadro de texto pinta el fondo en un hijo) */
const backgroundOf = (n: any, depth = 0): string | undefined => {
  const c = n?.backgroundColor
  const ints = c?.toInts?.()
  if (ints && (ints[3] ?? 255) > 0) return hexOfInts(ints)
  if (depth >= 3) return undefined
  for (const k of n?.getChildren?.() ?? []) {
    const found = backgroundOf(k, depth + 1)
    if (found) return found
  }
  return undefined
}

/** ¿Tiene dentro el área de texto? */
const hasTextarea = (n: any, depth = 0): boolean =>
  String(n.id).startsWith("textarea") || (depth < 8 && (n.getChildren?.() ?? []).some((c: any) => hasTextarea(c, depth + 1)))

/**
 * El cuadro de texto de la pantalla de inicio: la caja con borde solo a la izquierda que tiene dentro el
 * área de texto (debajo hay otra con el mismo borde, solo de adorno)
 */
const findHomePrompt = (from: any): BoxRenderable | undefined => {
  let root: any = from
  while (root?.parent) root = root.parent
  const stack: any[] = [[root, 0]]
  while (stack.length) {
    const [n, depth] = stack.pop()
    if (n === from) continue
    const b = n.border
    if (Array.isArray(b) && b.length === 1 && b[0] === "left" && n.borderColor && n.height > 0 && n.width > 0 && n.visible !== false && hasTextarea(n))
      return n
    if (depth < 20) for (const c of n.getChildren?.() ?? []) stack.push([c, depth + 1])
  }
}

/**
 * La barra en la pantalla de inicio, antes de empezar la conversación. Opencode no tiene un hueco
 * encima del cuadro de texto ahí (solo el pie de la pantalla), así que se pone en el pie y flota
 * justo encima del cuadro, siguiéndolo si se mueve o cambia de ancho.
 */
export const HomeTopbar = (props: { snapshot: (sessionID: string | undefined) => Snapshot }) => {
  let anchor: BoxRenderable | undefined
  const [box, setBox] = createSignal<BoxRenderable>()
  const [pos, setPos] = createSignal<{ top: number; left: number; width: number }>()
  const place = setInterval(() => {
    const a: any = anchor
    const p: any = a && findHomePrompt(a)
    if (p !== box()) setBox(p)
    if (!a || !p) return pos() && setPos(undefined)
    const next = { top: p.y - 1 - a.y, left: p.x - a.x, width: p.width }
    const cur = pos()
    if (!cur || cur.top !== next.top || cur.left !== next.left || cur.width !== next.width) setPos(next)
  }, 150)
  onCleanup(() => clearInterval(place))
  return (
    <box ref={(r: BoxRenderable) => (anchor = r)} height={0} width="100%">
      <Show when={pos()}>
        {(p) => (
          <box position="absolute" top={p().top} left={p().left} width={p().width} height={1} zIndex={10}>
            <Topbar sessionID={undefined} snapshot={props.snapshot} prompt={box} />
          </box>
        )}
      </Show>
    </box>
  )
}
