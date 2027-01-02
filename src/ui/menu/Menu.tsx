/** @jsxImportSource @opentui/solid */
// Menú Panel settings (/panel-settings): un diálogo de opencode con la lista a la izquierda (General, la barra y las
// secciones, que aquí se ven, se ocultan y se ordenan) y las opciones de lo elegido a la derecha.
// Los cambios se ven en el panel al momento y se guardan solos. En una terminal estrecha se ve una parte cada vez.

import type { InputRenderable, MouseEvent, ScrollBoxRenderable } from "@opentui/core"
import { useTerminalDimensions } from "@opentui/solid"
import { createSignal, For, onCleanup, Show } from "solid-js"
import { textOn } from "../../lib/brands"
import { fit, plural } from "../../lib/format"
import { choicesOf, cycle, footerOf, itemsOf, MENU_TITLE, menuWidths, RESET, rowsOf, SHOW, totalChanges, type Item, type Row } from "../../lib/menu"
import { move, resetSection, setOn, setValue } from "../../lib/settings"
import { ink, lineColor, pluginContext, settings, theme } from "../parts"

/** Filas que no son de las columnas: título, buscador, pie y márgenes */
const CHROME = 11
/** Filas de las columnas como mucho: fijas, para que la ventana no cambie de alto al moverse */
const MAX_ROWS = 24
const ASK_WIDTH = 56
/** El id de cada fila, para llevar su columna hasta ella */
const itemID = (id: string) => `ajuste:${id}`
const rowID = (id: string) => `opcion:${id}`

/** Abre el menú; con `search`, con eso ya escrito en el buscador; con `section`, en esa sección, y con `key`, en esa opción */
export function openMenu(search = "", section?: string, key?: string) {
  const ctx = pluginContext()
  ctx.ui.dialog.show(() => <Menu search={search} section={section} option={key} />)
  ctx.ui.dialog.set({ size: "large" })
}

const accent = () => ink(theme().text.feedback.info.base)
const changedColor = () => ink(theme().text.feedback.warning.base)
const scrollbar = () => ({ trackOptions: { backgroundColor: theme().background.raised.high, foregroundColor: theme().text.faint } })

/** Cabecera de un grupo, con una raya hasta el final */
const Heading = (props: { label: string; width: number; first: boolean }) => (
  <text paddingTop={props.first ? 0 : 1}>
    <span style={{ fg: accent(), bold: true }}>{props.label}</span>
    <span style={{ fg: lineColor() }}>{` ${"─".repeat(Math.max(0, props.width - props.label.length - 1))}`}</span>
  </text>
)

/** Un botón; `on`: el elegido con el teclado */
const Button = (props: { label: string; on: boolean; off?: boolean; danger?: boolean; onClick: () => void }) => {
  const bg = () => (props.on ? (props.danger ? ink(theme().text.feedback.error.base) : accent()) : undefined)
  return (
    <box
      paddingLeft={2}
      paddingRight={2}
      flexShrink={0}
      backgroundColor={bg() ?? theme().background.raised.high}
      onMouseUp={(e: MouseEvent) => {
        e.stopPropagation()
        props.onClick()
      }}
    >
      <text fg={bg() ? textOn(bg()!) : props.off ? theme().text.faint : theme().text.base}>{props.label}</text>
    </box>
  )
}

const Menu = (props: { search: string; section?: string; option?: string }) => {
  const ctx = pluginContext()
  const cfg = settings()
  const dims = useTerminalDimensions()

  const [query, setQuery] = createSignal(props.search)
  const [section, setSection] = createSignal(props.section)
  /** La opción elegida; sin definir, se está en la lista */
  const [option, setOption] = createSignal(props.option)
  /** La pregunta de «Restablecer todo», con el botón elegido */
  const [ask, setAsk] = createSignal<"no" | "yes">()
  let input: InputRenderable | undefined
  let list: ScrollBoxRenderable | undefined
  let options: ScrollBoxRenderable | undefined

  const size = () => menuWidths(dims().width)
  // opencode pone el diálogo a un cuarto de la altura
  const height = () => Math.max(4, Math.min(MAX_ROWS, dims().height - Math.floor(dims().height / 4) - CHROME))

  const items = () => itemsOf(cfg.current(), cfg.base(), query())
  const item = (): Item | undefined => items().find((i) => i.id === section()) ?? items()[0]
  const rows = (): Row[] => {
    const id = item()?.id
    return id ? rowsOf(id, cfg.current(), cfg.base(), query()) : []
  }
  const inside = () => option() !== undefined && rows().length > 0
  const row = (): Row | undefined => (inside() ? (rows().find((r) => r.id === option()) ?? rows()[0]) : undefined)

  /** Lleva las dos columnas a lo elegido, cuando ya se ha pintado con su ayuda debajo. El cursor, al buscador */
  let timer: ReturnType<typeof setTimeout> | undefined
  const follow = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const [i, r] = [item(), row()]
      // En la primera, hasta arriba del todo, para que se vea su cabecera
      if (list && !list.isDestroyed) i && i.id !== items()[0]?.id ? list.scrollChildIntoView(itemID(i.id)) : list.scrollTo(0)
      if (options && !options.isDestroyed) r && r.id !== rows()[0]?.id ? options.scrollChildIntoView(rowID(r.id)) : options.scrollTo(0)
      if (input && !input.isDestroyed) input.focus()
    }, 30)
  }
  onCleanup(() => clearTimeout(timer))
  follow()

  const pick = (id: string) => {
    setSection(id)
    setOption(undefined)
    follow()
  }
  const pickRow = (id: string) => {
    setSection(item()?.id)
    setOption(id)
    follow()
  }
  const step = (delta: number) => {
    const all: { id: string }[] = inside() ? rows() : items()
    const at = all.findIndex((x) => x.id === (inside() ? row() : item())?.id)
    const next = all[Math.max(0, Math.min(at + delta, all.length - 1))]
    if (next) inside() ? pickRow(next.id) : pick(next.id)
  }
  const enter = () => {
    const first = rows()[0]
    if (first) pickRow(first.id)
  }

  const set = (key: string, value: string | boolean | undefined) => {
    const id = item()?.id
    if (!id || value === undefined) return
    if (key === SHOW) cfg.update((sv) => setOn(sv, cfg.base(), id, value === true || value === "true"))
    else cfg.update((sv) => setValue(sv, cfg.base(), id, key, String(value)))
    follow()
  }
  const change = (delta: number) => {
    const [i, r] = [item(), row()]
    if (!i) return
    if (!r) return delta > 0 ? enter() : undefined
    if (r.id !== RESET) set(r.id, cycle(i.id, r.id, cfg.current(), delta))
  }
  const toggle = (id = item()?.id) => {
    const i = items().find((x) => x.id === id)
    if (i?.on !== undefined) cfg.update((sv) => setOn(sv, cfg.base(), i.id, !i.on))
  }
  const shift = (delta: number, id = item()?.id) => {
    if (!id || !items().find((x) => x.id === id)?.moves) return
    cfg.update((sv) => move(sv, cfg.current(), id, delta))
    follow()
  }

  const askReset = () => {
    if (totalChanges(cfg.current(), cfg.base())) setAsk("no")
  }
  const answer = (yes: boolean) => {
    if (yes) cfg.update(() => ({}))
    setAsk(undefined)
    follow()
  }

  const clearQuery = () => {
    setQuery("")
    if (input) input.value = ""
    follow()
  }
  const back = () => {
    if (ask()) return answer(false)
    if (inside()) {
      setOption(undefined)
      return follow()
    }
    if (query()) return clearQuery()
    ctx.ui.dialog.clear()
  }

  const asking = () => ask() !== undefined
  const quiet = () => !asking()
  // En la lista, con texto en el buscador, ←/→ y espacio son del buscador
  const free = () => asking() || inside() || !query()
  const sorting = () => quiet() && !inside() && !query()
  const other = () => void setAsk(ask() === "yes" ? "no" : "yes")
  const main = () => {
    if (asking()) return answer(ask() === "yes")
    if (!inside()) return enter()
    row()?.id === RESET ? askReset() : change(1)
  }

  // Teclas del diálogo (se quitan solas al cerrarlo)
  const group = MENU_TITLE
  ctx.keymap.layer(() => ({
    mode: "modal",
    priority: 100,
    commands: [
      { bind: "up", title: "Arriba", group, run: () => void (quiet() && step(-1)) },
      { bind: "down", title: "Abajo", group, run: () => void (quiet() && step(1)) },
      { bind: "return", title: "Opciones / siguiente valor", group, run: main },
      { bind: "tab", title: "Lista u opciones", group, run: () => (asking() ? other() : inside() ? back() : enter()) },
      { bind: "escape", title: "Volver", group, run: back },
      { bind: "right", title: "Siguiente valor", group, enabled: free, run: () => (asking() ? other() : change(1)) },
      { bind: "left", title: "Valor anterior", group, enabled: free, run: () => (asking() ? other() : change(-1)) },
      { bind: "space", title: "Ver u ocultar / siguiente valor", group, enabled: free, run: () => (asking() || inside() ? main() : toggle()) },
      { bind: "shift+up", title: "Subir", group, enabled: sorting, run: () => shift(-1) },
      { bind: "shift+down", title: "Bajar", group, enabled: sorting, run: () => shift(1) },
      {
        bind: "ctrl+r",
        title: "Restablecer sección",
        group,
        run: () => {
          const id = item()?.id
          if (id && quiet()) cfg.update((sv) => resetSection(sv, id))
        },
      },
    ],
  }))

  const itemRight = (i: Item) => (i.changes ? `•${i.changes}` : "")
  const arrows = (i: Item) => i.moves && !query() && !inside() && i.id === item()?.id

  const List = () => (
    <scrollbox ref={(r: ScrollBoxRenderable) => (list = r)} width={size().list + 1} height={height()} flexShrink={0} scrollY scrollbarOptions={scrollbar()}>
      {/* El ancho, fijo: la barra de desplazamiento va en la columna que sobra y las filas no se mueven cuando sale */}
      <box flexDirection="column" width={size().list} flexShrink={0}>
        <For each={items()}>
          {(i, n) => (
            <box id={itemID(i.id)} flexDirection="column">
              <Show when={!query() && i.group !== items()[n() - 1]?.group}>
                <Heading label={i.group} width={size().list} first={n() === 0} />
              </Show>
              <box
                flexDirection="row"
                backgroundColor={i.id === item()?.id ? theme().background.raised.high : undefined}
                onMouseUp={() => pick(i.id)}
              >
                <text fg={accent()}>{i.id === item()?.id && !inside() ? "▌" : " "}</text>
                <text
                  fg={i.on ? ink(theme().text.feedback.success.base) : theme().text.faint}
                  onMouseUp={(e: MouseEvent) => {
                    e.stopPropagation()
                    pick(i.id)
                    toggle(i.id)
                  }}
                >
                  {i.on === undefined ? "  " : i.on ? "● " : "○ "}
                </text>
                <text flexGrow={1} fg={i.on === false ? theme().text.muted : theme().text.base}>
                  {fit(i.label, size().list - 3, arrows(i) ? " ▲  ▼ " : "", itemRight(i))}
                </text>
                <Show when={arrows(i)}>
                  <text
                    fg={accent()}
                    onMouseUp={(e: MouseEvent) => {
                      e.stopPropagation()
                      shift(-1, i.id)
                    }}
                  >
                    {" ▲ "}
                  </text>
                  <text
                    fg={accent()}
                    onMouseUp={(e: MouseEvent) => {
                      e.stopPropagation()
                      shift(1, i.id)
                    }}
                  >
                    {" ▼ "}
                  </text>
                </Show>
                <text fg={changedColor()}>{itemRight(i)}</text>
              </box>
            </box>
          )}
        </For>
        <Show when={items().length === 0}>
          <text fg={theme().text.faint}>{fit(`Nada coincide con «${query()}»`, size().list)}</text>
        </Show>
      </box>
    </scrollbox>
  )

  const Option = (p: { row: Row; width: number }) => {
    const on = () => row()?.id === p.row.id
    const hint = () => (on() ? `‹ ${p.row.hint} ›` : p.row.hint)
    return (
      <box flexDirection="column">
        <box flexDirection="row" backgroundColor={on() ? theme().background.raised.high : undefined}>
          <text fg={accent()}>{on() ? "▌" : " "}</text>
          <text flexGrow={1} fg={theme().text.base}>
            {fit(p.row.label, p.width - 2, hint())}
          </text>
          <text fg={p.row.changed ? changedColor() : theme().text.muted}>{`${hint()} `}</text>
        </box>
        <Show when={on()}>
          <box flexDirection="column" paddingLeft={2}>
            <text fg={theme().text.muted}>{p.row.description ?? ""}</text>
            <box flexDirection="row" flexWrap="wrap">
              <For each={choicesOf(item()?.id ?? "", p.row.id, cfg.current())}>
                {(c) => (
                  <box
                    paddingLeft={1}
                    paddingRight={1}
                    marginRight={1}
                    flexShrink={0}
                    backgroundColor={c.on ? accent() : undefined}
                    onMouseUp={(e: MouseEvent) => {
                      e.stopPropagation()
                      set(p.row.id, c.value)
                    }}
                  >
                    <text fg={c.on ? textOn(accent()) : theme().text.muted}>{c.label}</text>
                  </box>
                )}
              </For>
            </box>
          </box>
        </Show>
      </box>
    )
  }

  const Options = () => (
    <box flexDirection="column" width={size().options + 1} height={height()} flexShrink={0}>
      <box flexDirection="row" justifyContent="space-between" width={size().options} height={2} flexShrink={0}>
        <text fg={theme().text.base}>
          <b>{item()?.label ?? ""}</b>
        </text>
        <text fg={theme().text.muted}>{item()?.on === false ? "oculta" : ""}</text>
      </box>
      <scrollbox ref={(r: ScrollBoxRenderable) => (options = r)} height={height() - 2} scrollY scrollbarOptions={scrollbar()}>
        <box flexDirection="column" width={size().options} flexShrink={0}>
          <For each={rows()}>
            {(r, n) => (
              <box id={rowID(r.id)} flexDirection="column" onMouseUp={() => pickRow(r.id)}>
                <Show when={r.group && r.group !== rows()[n() - 1]?.group}>
                  <Heading label={r.group ?? ""} width={size().options} first={n() === 0} />
                </Show>
                <Show when={r.id === RESET} fallback={<Option row={r} width={size().options} />}>
                  <box flexDirection="row" paddingTop={n() === 0 ? 0 : 1} paddingLeft={1}>
                    <Button
                      label={r.label}
                      on={row()?.id === RESET && r.changed}
                      off={!r.changed}
                      onClick={() => {
                        pickRow(RESET)
                        askReset()
                      }}
                    />
                    <text fg={row()?.id === RESET ? theme().text.base : theme().text.faint}>{`  ${r.hint}`}</text>
                  </box>
                </Show>
              </box>
            )}
          </For>
        </box>
      </scrollbox>
    </box>
  )

  /** La pregunta, encima del menú (también de la fila que opencode deja arriba). Un clic fuera la quita */
  const Ask = () => {
    const n = () => totalChanges(cfg.current(), cfg.base())
    return (
      <box position="absolute" top={-1} bottom={0} left={0} right={0} zIndex={10} backgroundColor="#00000080" alignItems="center" justifyContent="center" onMouseUp={() => answer(false)}>
        <box
          width={Math.min(ASK_WIDTH, dims().width - 8)}
          flexDirection="column"
          flexShrink={0}
          padding={1}
          paddingLeft={2}
          paddingRight={2}
          border
          borderColor={accent()}
          backgroundColor={theme().background.raised.base}
          onMouseUp={(e: MouseEvent) => e.stopPropagation()}
        >
          <text fg={theme().text.base}>
            <b>¿Restablecer todo?</b>
          </text>
          <text fg={theme().text.muted} paddingTop={1}>
            {`${n() === 1 ? "Se pierde tu cambio" : `Se pierden tus ${plural(n(), "cambio", "cambios")}`} en el panel, la barra y las secciones. No se puede deshacer.`}
          </text>
          <box flexDirection="row" justifyContent="flex-end" gap={2} paddingTop={1} paddingBottom={1}>
            <Button label="Cancelar" on={ask() === "no"} onClick={() => answer(false)} />
            <Button label="Restablecer" on={ask() === "yes"} danger onClick={() => answer(true)} />
          </box>
          <text fg={theme().text.faint}>←→ elegir · enter aceptar · esc cancelar</text>
        </box>
      </box>
    )
  }

  return (
    <box flexDirection="column">
      <box flexDirection="column" paddingLeft={2} paddingRight={2} paddingTop={1} paddingBottom={1}>
        <box flexDirection="row" justifyContent="space-between">
          <text fg={theme().text.base}>
            <b>{MENU_TITLE}</b>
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
            placeholder="Buscar ajustes…"
            onInput={(v: string) => {
              if (v === query()) return
              setQuery(v)
              setOption(undefined)
              follow()
            }}
          />
        </box>
        <box flexDirection="row" height={height()} flexShrink={0}>
          <Show when={size().split || !inside()}>
            <List />
          </Show>
          <Show when={size().split}>
            <box width={1} marginRight={2} flexShrink={0} border={["left"]} borderColor={lineColor()} />
          </Show>
          <Show when={size().split || inside()}>
            <Options />
          </Show>
        </box>
        <text fg={theme().text.faint} paddingTop={1}>
          {fit(footerOf(item(), inside(), !!query().trim()), size().split ? 84 : size().list)}
        </text>
      </box>
      <Show when={asking()}>
        <Ask />
      </Show>
    </box>
  )
}
