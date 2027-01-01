/** @jsxImportSource @opentui/solid */
// Ventana del contexto: los tipos (prompt del sistema, herramientas, archivos…) con sus piezas a la izquierda y el
// contenido de la elegida a la derecha. Solo enseña. En ventanas estrechas, primero la lista y luego el contenido.

import type { InputRenderable, ScrollBoxRenderable } from "@opentui/core"
import { createMemo, createSignal, For, onCleanup, Show } from "solid-js"
import { contextTitle, type UsageBucket } from "../lib/context-buckets"
import { searchPieces, windowCategories, type Block, type Piece, type RawPart, type WindowCategory, type WindowMsg } from "../lib/context-window"
import { mixHex } from "../lib/contrast"
import type { DiffLine } from "../lib/diff"
import { fit, tokens } from "../lib/format"
import { ink, pluginContext, surface, theme } from "./parts"
import { CATEGORY_COLORS, inkOn, levelColor } from "./style"
import { MIN_ROWS, useWindow } from "./window"

/** Columnas de la lista */
const LIST = 38
/** Líneas de una pieza como mucho: pintar miles a la vez deja la ventana parada */
const MAX_LINES = 1500
const DELAY = 600

const GROUP = "Contexto"
const catID = (key: string) => `contexto:${key}`
const rowID = (key: string, id: string) => `contexto:${key}:${id}`

/** Abre el contexto de la conversación a la vista, en el tipo `key` si se da */
export function openContext(key?: string) {
  const ctx = pluginContext()
  const route = ctx.ui.router.current()
  if (route.type !== "session") {
    ctx.ui.toast.show({ message: "Abre una conversación para ver su contexto", variant: "info" })
    return
  }
  ctx.ui.dialog.show(() => <ContextWindow sessionID={route.sessionID} start={key} />)
  ctx.ui.dialog.set({ size: "xlarge", centered: true })
}

type Loaded = { categories: WindowCategory[]; used: number; limit: number; estimated: boolean; compacted: boolean }
type Row = { cat: WindowCategory; piece: Piece }

const ContextWindow = (props: { sessionID: string; start?: string }) => {
  const ctx = pluginContext()
  const win = useWindow(LIST)
  const [data, setData] = createSignal<Loaded>()
  const [failed, setFailed] = createSignal(false)
  const [picked, setPicked] = createSignal<{ key: string; id?: string } | undefined>(props.start ? { key: props.start } : undefined)
  /** Solo en ventanas estrechas: si se ve el contenido en vez de la lista */
  const [inside, setInside] = createSignal(false)
  const [query, setQuery] = createSignal("")
  let listBox: ScrollBoxRenderable | undefined
  let scroll: ScrollBoxRenderable | undefined
  let input: InputRenderable | undefined
  let closed = false

  let asked = 0
  const load = async () => {
    const mine = ++asked
    try {
      const api = ctx.client.experimental.session
      const sessionID = props.sessionID
      const [usage, raw, messages] = await Promise.all([
        api.contextUsage({ sessionID, topItems: 1 }),
        api.contextRaw({ sessionID, includePrompt: true }),
        // Los que están en el contexto. Los del panel no valen: opencode solo tiene cargados los últimos
        ctx.client.session.context({ sessionID }),
      ])
      // Si mientras tanto se ha pedido otra vez, vale la última
      if (closed || mine !== asked) return
      const servers = (ctx.data.location.mcp.server.list() ?? []).filter((s) => s.status.status === "connected")
      const first = !data()
      setData({
        categories: windowCategories({
          parts: raw.parts as RawPart[],
          buckets: usage.buckets as UsageBucket[],
          messages: messages as unknown as WindowMsg[],
          mcpServers: servers.map((s) => s.name),
          titles: Object.fromEntries(servers.flatMap((s) => (s.title ? [[s.name, s.title]] : []))),
          directory: ctx.data.session.get(sessionID)?.location?.directory,
        }),
        used: usage.window.measured,
        limit: usage.window.limit,
        estimated: usage.prompt.source === "estimated",
        compacted: usage.compacted,
      })
      setFailed(false)
      if (first) follow()
    } catch {
      if (!closed && mine === asked && !data()) setFailed(true)
    }
  }
  void load()
  // Si la IA sigue trabajando con la ventana abierta, se pone al día
  let timer: ReturnType<typeof setTimeout> | undefined
  const refresh = (event: { data: { sessionID: string } }) => {
    if (event.data.sessionID !== props.sessionID) return
    clearTimeout(timer)
    timer = setTimeout(load, DELAY)
  }
  const offs = [ctx.data.on("session.step.ended", refresh), ctx.data.on("session.compaction.ended", refresh)]
  onCleanup(() => {
    closed = true
    clearTimeout(timer)
    offs.forEach((off) => off())
  })

  const shown = createMemo(() => searchPieces(data()?.categories ?? [], query()))
  const flat = createMemo((): Row[] => shown().flatMap((cat) => cat.pieces.map((piece) => ({ cat, piece }))))
  /** La fila elegida; si ya no está, la primera de su tipo o, si no, la primera de todas */
  const sel = createMemo(() => {
    const p = picked()
    const exact = flat().findIndex((r) => r.cat.key === p?.key && r.piece.id === p?.id)
    return Math.max(0, exact >= 0 ? exact : flat().findIndex((r) => r.cat.key === p?.key))
  })
  const row = () => flat()[sel()]
  const isOpen = (key: string) => !!query().trim() || row()?.cat.key === key

  /** Lleva la lista a la fila elegida, cuando ya se ha pintado */
  const follow = () => {
    setTimeout(() => {
      const r = row()
      if (closed || !r || !listBox || listBox.isDestroyed) return
      // Con la primera de un tipo, que se vea también su nombre
      if (r.piece === r.cat.pieces[0]) listBox.scrollChildIntoView(catID(r.cat.key))
      listBox.scrollChildIntoView(rowID(r.cat.key, r.piece.id))
    }, 50)
  }
  const pick = (r: Row | undefined) => {
    if (!r) return
    setPicked({ key: r.cat.key, id: r.piece.id })
    follow()
  }
  const step = (way: 1 | -1) => pick(flat()[sel() + way])
  /** Al tipo anterior o al siguiente, en su primera pieza */
  const jump = (way: 1 | -1) => {
    const cat = shown()[shown().findIndex((c) => c.key === row()?.cat.key) + way]
    if (cat) pick({ cat, piece: cat.pieces[0]! })
  }
  const page = (way: 1 | -1) => scroll?.scrollBy(way * Math.max(1, rows() - 5))
  const search = (text: string) => {
    setQuery(text)
    listBox?.scrollTo(0)
  }
  // Sin devolver nada: con un false, opencode da la tecla por no atendida y cierra la ventana
  const close = () => {
    if (query()) {
      const kept = row()
      search("")
      if (input) input.value = ""
      pick(kept)
    } else if (!win.wide() && inside()) setInside(false)
    else ctx.ui.dialog.clear()
  }

  ctx.keymap.layer(() => ({
    mode: "modal",
    priority: 100,
    commands: [
      { bind: "escape", title: "Cerrar", group: GROUP, run: close },
      { bind: "up", title: "Anterior", group: GROUP, run: () => step(-1) },
      { bind: "down", title: "Siguiente", group: GROUP, run: () => step(1) },
      { bind: "left", title: "Tipo anterior", group: GROUP, run: () => jump(-1) },
      { bind: "right", title: "Tipo siguiente", group: GROUP, run: () => jump(1) },
      { bind: "pageup", title: "Subir el texto", group: GROUP, run: () => page(-1) },
      { bind: "pagedown", title: "Bajar el texto", group: GROUP, run: () => page(1) },
      { bind: "return", title: "Ver el contenido", group: GROUP, enabled: () => !win.wide() && !inside(), run: () => void setInside(true) },
    ],
  }))

  const rows = () => Math.max(Math.min(MIN_ROWS, win.room()), Math.min(30, win.room())) - (data()?.compacted ? 1 : 0)
  const blue = () => ink(theme().text.feedback.info.base)
  const size = (n: number) => tokens(Math.round(n))

  const List = () => (
    <box flexDirection="column" width={win.widths().list} height={rows()} flexShrink={0}>
      <box flexDirection="row" height={1} flexShrink={0} marginBottom={1} paddingLeft={1}>
        <text fg={blue()}>{"› "}</text>
        <input ref={(r: InputRenderable) => (input = r)} focused flexGrow={1} placeholder="Buscar…" value={query()} onInput={search} />
      </box>
      <Show when={!flat().length}>
        <text fg={theme().text.muted} paddingLeft={1}>{`Nada coincide con «${query()}»`}</text>
      </Show>
      <scrollbox ref={(r: ScrollBoxRenderable) => (listBox = r)} flexGrow={1} flexShrink={1} minHeight={0} scrollY scrollbarOptions={win.scrollbar()}>
        <For each={shown()}>
          {(cat) => (
            <box flexDirection="column" flexShrink={0}>
              <box
                id={catID(cat.key)}
                flexDirection="row"
                justifyContent="space-between"
                paddingLeft={1}
                paddingRight={1}
                onMouseUp={() => pick({ cat, piece: cat.pieces[0]! })}
              >
                <text>
                  <span style={{ fg: ink(CATEGORY_COLORS[cat.key] ?? CATEGORY_COLORS.other!) }}>■ </span>
                  <span style={{ fg: isOpen(cat.key) ? theme().text.base : theme().text.muted }}>{cat.label}</span>
                </text>
                <text fg={theme().text.muted}>{size(cat.tokens)}</text>
              </box>
              <For each={isOpen(cat.key) ? cat.pieces : []}>
                {(piece) => {
                  const isSel = () => row()?.cat.key === cat.key && row()?.piece.id === piece.id
                  return (
                    <box
                      id={rowID(cat.key, piece.id)}
                      flexDirection="row"
                      justifyContent="space-between"
                      paddingRight={1}
                      backgroundColor={isSel() ? theme().background.raised.high : undefined}
                      onMouseUp={() => {
                        pick({ cat, piece })
                        if (!win.wide()) setInside(true)
                      }}
                    >
                      <text>
                        <span style={{ fg: blue() }}>{isSel() ? "▌  " : "   "}</span>
                        <span style={{ fg: isSel() ? theme().text.base : theme().text.muted }}>
                          {fit(piece.label, win.widths().list - 2, "   ", size(piece.tokens))}
                        </span>
                      </text>
                      <text fg={theme().text.faint}>{size(piece.tokens)}</text>
                    </box>
                  )
                }}
              </For>
            </box>
          )}
        </For>
      </scrollbox>
    </box>
  )

  /** El contenido, cortado si es larguísimo */
  const content = createMemo(() => {
    let left = MAX_LINES
    let cut = false
    const blocks = (row()?.piece.blocks() ?? []).flatMap((b): Block[] => {
      if (left <= 0) {
        cut = true
        return []
      }
      const lines = b.text?.replace(/\r/g, "").replace(/\t/g, "  ").split("\n")
      const n = lines?.length ?? b.diff?.length ?? b.rows?.length ?? 0
      const max = left
      left -= n
      if (n <= max) return [lines ? { ...b, text: lines.join("\n") } : b]
      cut = true
      return [{ ...b, text: lines?.slice(0, max).join("\n"), diff: b.diff?.slice(0, max), rows: b.rows?.slice(0, max) }]
    })
    return { blocks, cut, empty: !blocks.some((b) => b.text?.trim() || b.diff?.length || b.rows?.length) }
  })

  const diffColor = (l: DiffLine) =>
    l.kind === "add" ? ink(theme().text.feedback.success.base) : l.kind === "del" ? ink(theme().text.feedback.error.base) : undefined
  const DiffRow = (p: { l: DiffLine }) => {
    const c = () => diffColor(p.l)
    const bg = () => (c() ? mixHex(surface().bg, c()!, 0.2) : undefined)
    return (
      <box backgroundColor={bg()} paddingLeft={1}>
        <text wrapMode="word" fg={c() ? inkOn(theme(), c()!, 4.5, bg()) : theme().text.muted}>
          {p.l.kind === "gap" ? `··· ${p.l.text}` : `${p.l.kind === "add" ? "+" : p.l.kind === "del" ? "-" : " "} ${p.l.text}`}
        </text>
      </box>
    )
  }

  const hintColor = (kind: "good" | "warn" | "plain") =>
    kind === "good" ? ink(theme().text.feedback.success.base) : kind === "warn" ? ink(theme().text.feedback.warning.base) : theme().text.faint

  const Content = () => (
    <box flexDirection="column" width={win.widths().diff} flexShrink={0} height={rows()} paddingLeft={win.wide() ? 0 : 1}>
      <Show when={row()}>
        {(r) => (
          <box flexDirection="column" flexShrink={0}>
            <text wrapMode="word">
              <span style={{ fg: theme().text.base }}>
                <b>{r().piece.title}</b>
              </span>
              <span style={{ fg: theme().text.faint }}>{`  ${[`${size(r().piece.tokens)} tokens`, r().piece.note].filter(Boolean).join(" · ")}`}</span>
            </text>
            <Show when={r().piece.hint}>
              {(h) => (
                <text wrapMode="word" fg={hintColor(h().kind)}>
                  {h().text}
                </text>
              )}
            </Show>
          </box>
        )}
      </Show>
      {/* keyed: una caja nueva por pieza, para que cada una empiece por arriba */}
      <Show when={row() && rowID(row()!.cat.key, row()!.piece.id)} keyed>
        <scrollbox ref={(r: ScrollBoxRenderable) => (scroll = r)} marginTop={1} flexGrow={1} flexShrink={1} minHeight={0} scrollY scrollbarOptions={win.scrollbar()}>
          <For each={content().blocks}>
            {(b, i) => (
              <box flexDirection="column" flexShrink={0} marginTop={i() ? 1 : 0} paddingRight={1}>
                {b.title ? (
                  <text fg={blue()}>
                    <b>{b.title}</b>
                  </text>
                ) : null}
                {b.text ? (
                  <text wrapMode="word" fg={theme().text.muted}>
                    {b.text}
                  </text>
                ) : null}
                <For each={b.rows ?? []}>
                  {(r) => (
                    <text wrapMode="word">
                      <span style={{ fg: theme().text.base }}>{r.name}</span>
                      <span style={{ fg: theme().text.muted }}>{`  ${r.text}`}</span>
                    </text>
                  )}
                </For>
                <For each={b.diff ?? []}>{(l) => <DiffRow l={l} />}</For>
              </box>
            )}
          </For>
          <Show when={content().empty}>
            <text fg={theme().text.muted}>opencode no da el contenido de esta parte</text>
          </Show>
          <Show when={content().cut}>
            <text fg={theme().text.faint}>… sigue: es demasiado largo para verlo aquí entero</text>
          </Show>
        </scrollbox>
      </Show>
    </box>
  )

  const hint = () =>
    !data()
      ? "esc cerrar"
      : win.wide()
        ? "↑↓ moverse · ←→ tipo anterior o siguiente · re pág / av pág mover el texto · esc cerrar"
        : inside()
          ? "↑↓ moverse · re pág / av pág mover el texto · esc volver"
          : "↑↓ moverse · ←→ tipo · enter ver el contenido · esc cerrar"

  return (
    <box ref={win.bind} flexDirection="column" paddingLeft={2} paddingRight={3} paddingTop={1} paddingBottom={1}>
      <box flexDirection="row" justifyContent="space-between" paddingLeft={1}>
        <box flexDirection="row">
          <text fg={theme().text.base}>
            <b>Contexto</b>
          </text>
          <Show when={data()}>
            {(d) => (
              <text fg={levelColor(theme(), d().limit ? (d().used / d().limit) * 100 : 0)}>{`  ${contextTitle(d().used, d().limit, d().estimated)}`}</text>
            )}
          </Show>
        </box>
        <text fg={theme().text.faint} onMouseUp={() => ctx.ui.dialog.clear()}>
          esc
        </text>
      </box>
      <Show when={data()?.compacted}>
        <text fg={theme().text.faint} paddingLeft={1}>
          {fit("Conversación compactada: los mensajes de antes ya no están en el contexto, solo su resumen", win.widths().inner - 1)}
        </text>
      </Show>
      <Show
        when={data()?.categories.length}
        fallback={
          <text fg={theme().text.muted} paddingLeft={1} paddingTop={1}>
            {failed() ? "opencode no ha dado el contenido del contexto" : data() ? "El contexto está vacío" : "Leyendo el contexto…"}
          </text>
        }
      >
        <box flexDirection="row" marginTop={1} height={rows()}>
          <Show when={win.wide() || !inside()}>
            <List />
          </Show>
          <Show when={win.wide()}>
            <box width={1} marginLeft={1} marginRight={2} flexShrink={0} border={["left"]} borderColor={theme().border.base} />
          </Show>
          <Show when={win.wide() || inside()}>
            <Content />
          </Show>
        </box>
      </Show>
      <text fg={theme().text.faint} paddingLeft={1} paddingTop={1}>
        {hint()}
      </text>
    </box>
  )
}
