/** @jsxImportSource @opentui/solid */
// Menú Panel settings (/panel-settings): un diálogo de opencode con pantallas que se apilan.
//   Panel settings → (Secciones y orden | una sección) → (una opción) → elegir valor
// Arriba el título con "esc" a la derecha y un buscador; las filas van bajo su cabecera de grupo
// y la frase de ayuda sale bajo la fila elegida. Los cambios se ven en el panel al momento y se guardan solos.

import type { InputRenderable, ScrollBoxRenderable } from "@opentui/core"
import { useTerminalDimensions } from "@opentui/solid"
import { createSignal, For } from "solid-js"
import { cycle, footerOf, initialIndex, searchRows, SHOW, titleOf, type Screen } from "../../lib/menu"
import { move, resetLayout, resetSection, setOn, setValue } from "../../lib/settings"
import { fit } from "../../lib/format"
import { pluginContext, settings, theme, ink } from "../parts"

/** Columnas de cada fila en el diálogo "medium" (sin los márgenes): la etiqueta se recorta para que
 *  quepa con el valor de la derecha y no baje de línea (p. ej. en el buscador, con la ruta entera) */
const ROW_WIDTH = 54
/** Filas que no son de la lista: título, buscador, pie y márgenes */
const CHROME = 11
/** El id de una fila, para llevar la lista hasta ella */
const rowID = (i: number) => `ajuste:${i}`

/** Abre el menú en la primera pantalla; con `search`, con eso ya escrito en el buscador, y con
 *  `start`, ya dentro de esa pantalla (Esc vuelve a la primera) */
export function openMenu(search = "", start?: Screen) {
  const ctx = pluginContext()
  ctx.ui.dialog.show(() => <Menu search={search} start={start} />)
  ctx.ui.dialog.set({ size: "medium" })
}

type Level = { screen: Screen; sel: number }

const Menu = (props: { search: string; start?: Screen }) => {
  const ctx = pluginContext()
  const cfg = settings()

  const [stack, setStack] = createSignal<Level[]>([
    { screen: { kind: "root" }, sel: 0 },
    ...(props.start ? [{ screen: props.start, sel: 0 }] : []),
  ])
  const [query, setQuery] = createSignal(props.search)
  let input: InputRenderable | undefined
  // Lo que no cabe en la ventana se desplaza. opencode pone el diálogo a un cuarto de la altura
  const dims = useTerminalDimensions()
  let list: ScrollBoxRenderable | undefined
  const [height, setHeight] = createSignal(1)
  const room = () => Math.max(3, dims().height - Math.floor(dims().height / 4) - CHROME)
  /** Lleva la lista a la fila elegida, cuando ya se ha pintado con su ayuda debajo */
  const follow = () => {
    setTimeout(() => list && !list.isDestroyed && (sel() ? list.scrollChildIntoView(rowID(sel())) : list.scrollTo(0)), 30)
  }

  const top = () => stack()[stack().length - 1]
  const rowsFor = (screen: Screen, q = "") => searchRows(screen, q, cfg.current(), cfg.base())
  const rows = () => rowsFor(top().screen, query())
  const sel = () => Math.max(0, Math.min(top().sel, rows().length - 1))
  const setSel = (i: number) => {
    setStack((st) => [...st.slice(0, -1), { ...st[st.length - 1], sel: Math.max(0, Math.min(i, rows().length - 1)) }])
    follow()
  }

  // El buscador se vacía al cambiar de pantalla
  const clearQuery = () => {
    setQuery("")
    if (input) input.value = ""
    follow()
  }
  const push = (screen: Screen) => {
    clearQuery()
    setStack((st) => [...st, { screen, sel: initialIndex(screen, rowsFor(screen)) }])
  }
  const back = () => {
    if (query()) return clearQuery()
    if (stack().length <= 1) return ctx.ui.dialog.clear()
    setStack((st) => st.slice(0, -1))
    follow()
  }

  const enter = (i = sel()) => {
    setSel(i)
    const s = top().screen
    const row = rows()[i]
    if (!row) return
    if (row.target) return push(row.target)
    if (s.kind === "root") return push(row.id === "order" ? { kind: "order" } : { kind: "section", section: row.id })
    if (s.kind === "order") return push({ kind: "section", section: row.id })
    if (s.kind === "section") return push({ kind: "value", section: s.section, key: row.id })
    if (s.key === SHOW) cfg.update((sv) => setOn(sv, cfg.base(), s.section, row.id === "true"))
    else cfg.update((sv) => setValue(sv, cfg.base(), s.section, s.key, row.id))
    back()
  }

  // ←/→ en las opciones de una sección: cambia el valor sin entrar
  const change = (delta: number) => {
    const s = top().screen
    if (s.kind !== "section") return delta > 0 ? enter() : back()
    const key = rows()[sel()]?.id
    if (!key) return
    const next = cycle(s.section, key, cfg.current(), delta)
    if (typeof next === "boolean") cfg.update((sv) => setOn(sv, cfg.base(), s.section, next))
    else if (next !== undefined) cfg.update((sv) => setValue(sv, cfg.base(), s.section, key, next))
  }

  // Solo en Secciones y orden
  const toggle = () => {
    const id = rows()[sel()]?.id
    if (id) cfg.update((sv) => setOn(sv, cfg.base(), id, !cfg.current().on[id]))
  }
  const shift = (delta: number) => {
    const id = rows()[sel()]?.id
    if (!id) return
    cfg.update((sv) => move(sv, cfg.current(), id, delta))
    setSel(sel() + delta)
  }

  const reset = () => {
    const s = top().screen
    if (s.kind === "root") cfg.update(() => ({}))
    else if (s.kind === "order") cfg.update(resetLayout)
    else cfg.update((sv) => resetSection(sv, s.section))
  }

  const onOrder = () => top().screen.kind === "order" && !query()
  // Con texto en el buscador, ←/→ mueven el cursor del buscador
  const noQuery = () => !query()

  // Teclas del diálogo (se quitan solas al cerrarlo)
  ctx.keymap.layer(() => ({
    mode: "modal",
    priority: 100,
    commands: [
      { bind: "up", title: "Arriba", group: "Panel settings", run: () => setSel(sel() - 1) },
      { bind: "down", title: "Abajo", group: "Panel settings", run: () => setSel(sel() + 1) },
      { bind: "return", title: "Abrir / elegir", group: "Panel settings", run: () => enter() },
      { bind: "escape", title: "Volver", group: "Panel settings", run: back },
      { bind: "right", title: "Siguiente valor", group: "Panel settings", enabled: noQuery, run: () => change(1) },
      { bind: "left", title: "Valor anterior", group: "Panel settings", enabled: noQuery, run: () => change(-1) },
      { bind: "space", title: "Ver u ocultar", group: "Panel settings", enabled: onOrder, run: toggle },
      { bind: "shift+up", title: "Subir", group: "Panel settings", enabled: onOrder, run: () => shift(-1) },
      { bind: "shift+down", title: "Bajar", group: "Panel settings", enabled: onOrder, run: () => shift(1) },
      { bind: "ctrl+r", title: "Restablecer", group: "Panel settings", run: reset },
    ],
  }))

  const placeholder = () => (top().screen.kind === "root" ? "Buscar ajustes…" : "Buscar…")

  return (
    <box flexDirection="column" paddingLeft={2} paddingRight={2} paddingTop={1} paddingBottom={1}>
      <box flexDirection="row" justifyContent="space-between">
        <text fg={theme().text.base}>
          <b>{titleOf(top().screen)}</b>
        </text>
        <text fg={theme().text.faint} onMouseUp={() => ctx.ui.dialog.clear()}>
          esc
        </text>
      </box>
      <box flexDirection="row" paddingTop={1} paddingBottom={1}>
        <text fg={theme().text.faint}>{"› "}</text>
        <input
          ref={(r: InputRenderable) => (input = r)}
          focused
          value={props.search}
          flexGrow={1}
          placeholder={placeholder()}
          onInput={(v: string) => {
            setQuery(v)
            setSel(0)
          }}
        />
      </box>
      <scrollbox
        ref={(r: ScrollBoxRenderable) => (list = r)}
        height={Math.min(height(), room())}
        marginRight={-1}
        scrollY
        scrollbarOptions={{ trackOptions: { backgroundColor: theme().background.raised.high, foregroundColor: theme().text.faint } }}
      >
      {/* El ancho, fijo: la barra de desplazamiento va en el margen y las filas no se mueven cuando sale */}
      <box
        flexDirection="column"
        width={ROW_WIDTH + 2}
        flexShrink={0}
        onSizeChange={function (this: { height: number }) {
          setHeight(this.height)
        }}
      >
      <For each={rows()}>
        {(row, i) => (
          <box id={rowID(i())} flexDirection="column">
            {row.group && row.group !== rows()[i() - 1]?.group ? (
              <text fg={ink(theme().text.feedback.info.base)} paddingTop={i() === 0 ? 0 : 1}>
                <b>{row.group}</b>
              </text>
            ) : null}
            <box
              flexDirection="row"
              justifyContent="space-between"
              paddingLeft={1}
              paddingRight={1}
              backgroundColor={i() === sel() ? theme().background.raised.high : undefined}
              onMouseUp={() => enter(i())}
            >
              <text>
                {row.check !== undefined ? (
                  <span style={{ fg: row.check ? ink(theme().text.feedback.success.base) : theme().text.faint }}>
                    {row.check ? "[✓] " : "[ ] "}
                  </span>
                ) : null}
                <span style={{ fg: row.check === false ? theme().text.muted : theme().text.base }}>{fit(row.label, ROW_WIDTH, row.check !== undefined ? "[✓] " : "", row.hint ?? "")}
                </span>
              </text>
              <text fg={row.changed ? ink(theme().text.feedback.info.base) : theme().text.faint}>{row.hint ?? ""}</text>
            </box>
            {i() === sel() && row.description ? (
              <text fg={theme().text.muted} paddingLeft={3}>
                {row.description}
              </text>
            ) : null}
          </box>
        )}
      </For>
      {rows().length === 0 ? <text fg={theme().text.faint}>Nada coincide con «{query()}»</text> : null}
      </box>
      </scrollbox>
      <text> </text>
      <text fg={theme().text.faint}>{footerOf(top().screen)}</text>
    </box>
  )
}
