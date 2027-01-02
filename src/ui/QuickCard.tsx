/** @jsxImportSource @opentui/solid */
// La tarjeta rápida: al pasar el ratón por una sección del panel (o por la barra de conversación) sale ⛯, y al
// pulsarlo se abre al lado una tarjeta con sus opciones. Los cambios se ven en el propio panel.
// Lo demás (buscar, recuperar lo oculto, ordenarlo todo) está en el menú, /panel-settings.

import type { BoxRenderable, MouseEvent, ScrollBoxRenderable } from "@opentui/core"
import { useTerminalDimensions } from "@opentui/solid"
import { createSignal, For, onCleanup, Show } from "solid-js"
import { textOn } from "../lib/brands"
import { fit } from "../lib/format"
import { cardTop, choicesOf, cycle, rowsOf, SHOW } from "../lib/menu"
import { resetSection, SECTION_DEFS, moveShown, setOn, setValue } from "../lib/settings"
import { openMenu } from "./menu/Menu"
import { ink, lineColor, pluginContext, settings, theme } from "./parts"
import { WIDTH } from "./style"

const TOPBAR = "topbar"
/** No es ⚙ porque muchas terminales lo pintan como un emoji, sin color y más ancho que su sitio */
const GEAR = " ⛯ "
/** Columnas de la tarjeta y de sus filas (sin los márgenes) */
const CARD = 50
const ROW = CARD - 4
/** Lo que ocupa fuera de la lista: márgenes, título y pie */
const CHROME = 7
/** Del borde de la barra lateral al texto de una sección */
const SIDEBAR_PAD = 3
/** Modo de teclas propio: mientras está abierta, las de opencode no actúan */
const MODE = "opencode-panel.card"

const [section, setSection] = createSignal<string>()
/** La caja de cada sección a la vista (y la de la barra), para poner la tarjeta a su lado */
const anchors = new Map<string, BoxRenderable>()
const anchorOf = (id: string) => {
  const box = anchors.get(id)
  return box && !box.isDestroyed ? box : undefined
}
export const setAnchor = (id: string, box: BoxRenderable) => void anchors.set(id, box)

/** La sección que se está ajustando en la tarjeta */
export const editing = section
export const openCard = (id: string) => {
  if (anchorOf(id)) setSection(id)
}
const close = () => setSection(undefined)

const titleOf = (id: string) => SECTION_DEFS.find((d) => d.id === id)?.title ?? id

/**
 * Si el ratón está encima, para enseñar el ⛯. Al salir espera un momento: cuando el botón aparece bajo el ratón,
 * opencode avisa de que ha salido de lo de debajo, y quitarlo ahí lo haría parpadear sin llegar a recibir el clic
 */
export const useHover = () => {
  const [over, setOver] = createSignal(false)
  let leaving: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => clearTimeout(leaving))
  return {
    over,
    enter: () => {
      clearTimeout(leaving)
      setOver(true)
    },
    leave: () => {
      clearTimeout(leaving)
      leaving = setTimeout(() => setOver(false), 80)
    },
  }
}

/** El botón, con sitio de sobra a los lados para acertar */
export const Gear = (props: { section: string }) => {
  const [over, setOver] = createSignal(false)
  const lit = () => over() || editing() === props.section
  return (
    <box
      width={GEAR.length}
      height={1}
      flexShrink={0}
      onMouseOver={() => setOver(true)}
      onMouseOut={() => setOver(false)}
      onMouseUp={(e: MouseEvent) => {
        e.stopPropagation()
        openCard(props.section)
      }}
    >
      {/* Sin fondo: un recuadro tan pequeño se ve como una mancha. Encima, se aclara y va en negrita */}
      <text>
        <span style={{ fg: lit() ? theme().text.base : ink(theme().text.feedback.info.base), bold: lit() }}>{GEAR}</span>
      </text>
    </box>
  )
}

/** Si sale el ⛯ (menú → General → Botón de ajustes por sección) */
export const gearOn = () => settings().current().values.general.gear !== "hidden"

/** Lo que separa una sección de la de arriba (menú → General → Separación entre secciones) */
export type Gap = "none" | "normal" | "line" | "double"
const GAP_ROWS: Record<Gap, number> = { none: 0, normal: 1, line: 1, double: 2 }

/** Una sección del panel, con la separación de la de arriba y su ⛯ junto al título al pasar el ratón */
export const Editable = (props: { section: string; gap: Gap; children: any }) => {
  const { over, enter, leave } = useHover()
  const active = () => editing() === props.section
  return (
    <box
      ref={(r: BoxRenderable) => setAnchor(props.section, r)}
      flexDirection="column"
      flexShrink={0}
      onMouseOver={enter}
      onMouseOut={leave}
    >
      <Show when={GAP_ROWS[props.gap] > 0}>
        <box height={GAP_ROWS[props.gap]} flexShrink={0}>
          <Show when={props.gap === "line"}>
            <text fg={lineColor()}>{"─".repeat(WIDTH)}</text>
          </Show>
        </box>
      </Show>
      {props.children}
      {/* En la fila del título, que va debajo de la separación */}
      <Show when={(over() && gearOn()) || active()}>
        <box position="absolute" top={GAP_ROWS[props.gap]} left={titleOf(props.section).length} zIndex={5}>
          <Gear section={props.section} />
        </box>
      </Show>
    </box>
  )
}

export const QuickCard = () => (
  <Show when={section()} keyed>
    {(id) => <Card section={id as unknown as string} />}
  </Show>
)

const Card = (props: { section: string }) => {
  const ctx = pluginContext()
  const cfg = settings()
  const id = props.section
  const bar = id === TOPBAR
  const dims = useTerminalDimensions()

  const rows = () => rowsOf(id, cfg.current(), cfg.base())
  // Empieza en la primera opción, no en «Mostrar»
  const [sel, setSelected] = createSignal(rows().length > 1 ? 1 : 0)
  let self: BoxRenderable | undefined
  let list: ScrollBoxRenderable | undefined
  const [height, setHeight] = createSignal(1)
  const [pos, setPos] = createSignal<{ top: number; left: number; room: number }>()

  const rowID = (i: number) => `tarjeta:${i}`
  const select = (i: number) => {
    setSelected(Math.max(0, Math.min(i, rows().length - 1)))
    // Cuando ya se ha pintado con su ayuda y sus valores debajo
    setTimeout(() => list && !list.isDestroyed && (sel() ? list.scrollChildIntoView(rowID(sel())) : list.scrollTo(0)), 30)
  }
  const set = (key: string, value: string | boolean | undefined) => {
    if (value === undefined) return
    if (key === SHOW) cfg.update((sv) => setOn(sv, cfg.base(), id, value === true || value === "true"))
    else cfg.update((sv) => setValue(sv, cfg.base(), id, key, String(value)))
  }
  const change = (delta: number) => {
    const key = rows()[sel()]?.id
    if (key) set(key, cycle(id, key, cfg.current(), delta))
  }
  const shift = (delta: number) => {
    if (bar) return
    cfg.update((sv) => moveShown(sv, cfg.current(), id, delta, (other) => !!anchorOf(other)))
    setTimeout(reveal, 60)
  }
  /** Lleva el panel hasta la sección, por si al moverla se ha quedado fuera de la vista */
  const reveal = () => {
    const box = anchorOf(id)
    let up: any = box?.parent
    while (up && typeof up.scrollChildIntoView !== "function") up = up.parent
    if (box) up?.scrollChildIntoView(box)
  }
  const all = () => {
    close()
    // Con la tarjeta ya quitada, para que el menú se quede con las teclas
    setTimeout(() => openMenu("", id), 20)
  }

  // Sigue a su sección: cambia de sitio al moverla, al cambiar su alto o el de la terminal
  const route = () => JSON.stringify(ctx.ui.router.current())
  const where = route()
  const place = () => {
    // Otra pantalla, o un diálogo de opencode por encima: la tarjeta sobra
    if (route() !== where || ctx.keymap.mode.current() !== MODE) return close()
    const a = anchorOf(id)
    // La barra desaparece si se apaga desde aquí: la tarjeta se queda donde estaba, para poder volver a encenderla
    if (!a) return bar && pos() ? undefined : close()
    const h = self?.height ?? 0
    const next = bar
      ? { left: a.x, top: Math.max(0, a.y - 1 - h), room: a.y - 1 - CHROME }
      : { left: Math.max(0, a.x - SIDEBAR_PAD - CARD), top: cardTop(a.y, h, dims().height), room: dims().height - 2 - CHROME }
    const cur = pos()
    if (!cur || cur.top !== next.top || cur.left !== next.left || cur.room !== next.room) setPos(next)
  }

  // Las teclas son de la tarjeta mientras está abierta; al cerrarla, el cursor vuelve al cuadro de texto
  const before = ctx.renderer.currentFocusedRenderable
  const release = ctx.keymap.mode.push(MODE)
  const follow = setInterval(place, 50)
  onCleanup(() => {
    clearInterval(follow)
    release()
    if (before && !before.isDestroyed) before.focus()
  })
  ctx.keymap.layer(() => ({
    mode: MODE,
    priority: 100,
    commands: [
      { bind: "up", title: "Arriba", group: "Panel settings", run: () => select(sel() - 1) },
      { bind: "down", title: "Abajo", group: "Panel settings", run: () => select(sel() + 1) },
      { bind: "right", title: "Siguiente valor", group: "Panel settings", run: () => change(1) },
      { bind: "left", title: "Valor anterior", group: "Panel settings", run: () => change(-1) },
      { bind: "return", title: "Siguiente valor", group: "Panel settings", run: () => change(1) },
      { bind: "space", title: "Siguiente valor", group: "Panel settings", run: () => change(1) },
      { bind: "shift+up", title: "Subir", group: "Panel settings", run: () => shift(-1) },
      { bind: "shift+down", title: "Bajar", group: "Panel settings", run: () => shift(1) },
      { bind: "ctrl+r", title: "Restablecer", group: "Panel settings", run: () => cfg.update((sv) => resetSection(sv, id)) },
      { bind: "tab", title: "Todos los ajustes", group: "Panel settings", run: all },
      { bind: "escape", title: "Cerrar", group: "Panel settings", run: close },
    ],
  }))

  const accent = () => ink(theme().text.feedback.info.base)

  return (
    <box position="absolute" top={0} left={0} width="100%" height="100%" zIndex={50}>
      {/* Un clic fuera la cierra */}
      <box position="absolute" top={0} left={0} width="100%" height="100%" onMouseUp={close} />
      <box
        ref={(r: BoxRenderable) => {
          self = r
          setTimeout(() => !r.isDestroyed && r.focus(), 1)
        }}
        focusable
        position="absolute"
        // Hasta saber dónde va, fuera de la vista
        top={pos()?.top ?? 0}
        left={pos()?.left ?? -CARD}
        width={CARD}
        flexDirection="column"
        padding={1}
        paddingLeft={2}
        paddingRight={2}
        backgroundColor={theme().background.raised.base}
      >
        <box flexDirection="row" justifyContent="space-between" flexShrink={0} paddingBottom={1}>
          <text fg={theme().text.base}>
            <b>{titleOf(id)}</b>
          </text>
          <box flexDirection="row">
            <Show when={!bar}>
              <text fg={accent()} onMouseUp={() => shift(-1)}>{" ▲ "}</text>
              <text fg={accent()} onMouseUp={() => shift(1)}>{" ▼ "}</text>
            </Show>
            <text fg={theme().text.muted} onMouseUp={close}>{"  esc"}</text>
          </box>
        </box>
        <scrollbox
          ref={(r: ScrollBoxRenderable) => (list = r)}
          height={Math.min(height(), Math.max(3, pos()?.room ?? 3))}
          marginRight={-1}
          flexShrink={0}
          scrollY
          scrollbarOptions={{ trackOptions: { backgroundColor: theme().background.raised.high, foregroundColor: theme().text.faint } }}
        >
          <box
            flexDirection="column"
            width={ROW}
            flexShrink={0}
            onSizeChange={function (this: { height: number }) {
              setHeight(this.height)
            }}
          >
            <For each={rows()}>
              {(row, i) => (
                <box id={rowID(i())} flexDirection="column" onMouseUp={() => select(i())}>
                  {row.group && i() > 0 && row.group !== rows()[i() - 1]?.group ? (
                    <text fg={accent()} paddingTop={1}>
                      <b>{row.group}</b>
                    </text>
                  ) : null}
                  <box flexDirection="row" justifyContent="space-between" backgroundColor={i() === sel() ? theme().background.raised.high : undefined}>
                    <text fg={theme().text.base}>{fit(row.label, ROW, i() === sel() ? "› " : "  ", row.hint)}</text>
                    <text fg={row.changed ? ink(theme().text.feedback.warning.base) : theme().text.muted}>{row.hint}</text>
                  </box>
                  {i() === sel() ? (
                    <box flexDirection="column" paddingLeft={2}>
                      <text fg={theme().text.muted}>{row.description ?? ""}</text>
                      <box flexDirection="row" flexWrap="wrap">
                        <For each={choicesOf(id, row.id, cfg.current())}>
                          {(c) => (
                            <box
                              paddingLeft={1}
                              paddingRight={1}
                              marginRight={1}
                              flexShrink={0}
                              backgroundColor={c.on ? accent() : undefined}
                              onMouseUp={(e: MouseEvent) => {
                                e.stopPropagation()
                                set(row.id, c.value)
                              }}
                            >
                              <text fg={c.on ? textOn(accent()) : theme().text.muted}>{c.label}</text>
                            </box>
                          )}
                        </For>
                      </box>
                    </box>
                  ) : null}
                </box>
              )}
            </For>
          </box>
        </scrollbox>
        <box flexDirection="row" justifyContent="space-between" flexShrink={0} paddingTop={1} onMouseUp={all}>
          <text fg={accent()}>Todos los ajustes</text>
          <text fg={theme().text.muted}>tab</text>
        </box>
        <text fg={theme().text.faint}>{bar ? "↑↓ moverse · ←→ cambiar" : "↑↓ moverse · ←→ cambiar · shift+↑↓ mover"}</text>
      </box>
    </box>
  )
}
