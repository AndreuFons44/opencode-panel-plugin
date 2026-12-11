/** @jsxImportSource @opentui/solid */
// Menú de ajustes /hud: un diálogo de opencode con pantallas que se apilan.
//   Ajustes del panel → (Secciones y orden | una sección) → (una opción) → elegir valor
// Enter entra, Esc vuelve (en la primera pantalla, cierra). Los cambios se ven en el panel al momento
// y se guardan solos.

import { createSignal, For } from "solid-js"
import { footerOf, initialIndex, rowsOf, SHOW, titleOf, type Screen } from "../../lib/menu"
import { move, resetLayout, resetSection, setOn, setValue } from "../../lib/settings"
import { pluginContext, settings, theme } from "../parts"

/** Ancho de las filas del diálogo */
const MENU_WIDTH = 48

/** Abre el menú; con una sección, directamente en sus opciones (Esc vuelve a la lista de secciones) */
export function openMenu(section?: string) {
  const ctx = pluginContext()
  ctx.ui.dialog.show(() => <Menu section={section} />)
  ctx.ui.dialog.set({ size: "medium" })
}

type Level = { screen: Screen; sel: number }

const Menu = (props: { section?: string }) => {
  const ctx = pluginContext()
  const cfg = settings()
  const rowsFor = (screen: Screen) => rowsOf(screen, cfg.current(), cfg.base())

  const root: Level = { screen: { kind: "root" }, sel: 0 }
  if (props.section) root.sel = Math.max(0, rowsFor(root.screen).findIndex((r) => r.id === props.section))
  const [stack, setStack] = createSignal<Level[]>(
    props.section ? [root, { screen: { kind: "section", section: props.section }, sel: 0 }] : [root],
  )

  const top = () => stack()[stack().length - 1]
  const rows = () => rowsFor(top().screen)
  const sel = () => Math.max(0, Math.min(top().sel, rows().length - 1))
  const setSel = (i: number) => setStack((st) => [...st.slice(0, -1), { ...st[st.length - 1], sel: Math.max(0, Math.min(i, rows().length - 1)) }])

  const push = (screen: Screen) => setStack((st) => [...st, { screen, sel: initialIndex(screen, rowsFor(screen)) }])
  const back = () => {
    if (stack().length <= 1) ctx.ui.dialog.clear()
    else setStack((st) => st.slice(0, -1))
  }

  const enter = (i = sel()) => {
    setSel(i)
    const s = top().screen
    const row = rows()[i]
    if (!row) return
    if (s.kind === "root") return push(row.id === "order" ? { kind: "order" } : { kind: "section", section: row.id })
    if (s.kind === "order") return push({ kind: "section", section: row.id })
    if (s.kind === "section") return push({ kind: "value", section: s.section, key: row.id })
    if (s.key === SHOW) cfg.update((sv) => setOn(sv, cfg.base(), s.section, row.id === "true"))
    else cfg.update((sv) => setValue(sv, cfg.base(), s.section, s.key, row.id))
    back()
  }

  // Solo en Secciones y orden
  const toggle = () => {
    if (top().screen.kind !== "order") return
    const id = rows()[sel()]?.id
    if (id) cfg.update((sv) => setOn(sv, cfg.base(), id, !cfg.current().on[id]))
  }
  const shift = (delta: number) => {
    if (top().screen.kind !== "order") return
    const id = rows()[sel()]?.id
    if (!id) return
    cfg.update((sv) => move(sv, cfg.current(), id, delta))
    setSel(sel() + delta)
  }

  const reset = () => {
    const s = top().screen
    if (s.kind === "root") cfg.update(() => ({}))
    else if (s.kind === "order") cfg.update(resetLayout)
    else if (s.kind === "section") cfg.update((sv) => resetSection(sv, s.section))
  }

  // Teclas del diálogo (se quitan solas al cerrarlo)
  ctx.keymap.layer(() => ({
    mode: "modal",
    priority: 100,
    commands: [
      { bind: "up", title: "Arriba", group: "Ajustes", run: () => setSel(sel() - 1) },
      { bind: "down", title: "Abajo", group: "Ajustes", run: () => setSel(sel() + 1) },
      { bind: "return", title: "Abrir / elegir", group: "Ajustes", run: () => enter() },
      { bind: "right", title: "Abrir", group: "Ajustes", run: () => enter() },
      { bind: "escape", title: "Volver", group: "Ajustes", run: back },
      { bind: "left", title: "Volver", group: "Ajustes", run: back },
      { bind: "space", title: "Ver u ocultar", group: "Ajustes", run: toggle },
      { bind: "shift+up", title: "Subir", group: "Ajustes", run: () => shift(-1) },
      { bind: "shift+down", title: "Bajar", group: "Ajustes", run: () => shift(1) },
      { bind: "r", title: "Restablecer", group: "Ajustes", run: reset },
    ],
  }))

  return (
    <box flexDirection="column" paddingLeft={2} paddingRight={2} paddingTop={1} paddingBottom={1}>
      <text fg={theme().text.base}>
        <b>{titleOf(top().screen)}</b>
      </text>
      <text> </text>
      <For each={rows()}>
        {(row, i) => (
          <box flexDirection="column">
            {row.separator ? <text fg={theme().text.faint}>{"─".repeat(MENU_WIDTH)}</text> : null}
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
                  <span style={{ fg: row.check ? theme().text.feedback.success.base : theme().text.faint }}>
                    {row.check ? "[✓] " : "[ ] "}
                  </span>
                ) : null}
                <span style={{ fg: row.check === false ? theme().text.muted : theme().text.base }}>{row.label}</span>
              </text>
              <text fg={row.changed ? theme().text.feedback.info.base : theme().text.faint}>{row.hint ?? ""}</text>
            </box>
          </box>
        )}
      </For>
      <text> </text>
      <text fg={theme().text.muted}>{rows()[sel()]?.description ?? " "}</text>
      <text fg={theme().text.faint}>{footerOf(top().screen)}</text>
    </box>
  )
}
