/** @jsxImportSource @opentui/solid */
// Inspector de los cambios sin commit: los archivos por carpetas a la izquierda y lo cambiado del elegido a la derecha.
// Solo enseña: no toca archivos ni hace commits. En ventanas estrechas, primero la lista y luego el diff.

import type { BoxRenderable, InputRenderable, ScrollBoxRenderable } from "@opentui/core"
import { useTerminalDimensions } from "@opentui/solid"
import { createMemo, createSignal, For, onCleanup, Show } from "solid-js"
import { mixHex } from "../lib/contrast"
import { changeStops, DIALOG, fileRows, inspectorWidths, WIDE, isGenerated, parsePatch, type DiffLine } from "../lib/diff"
import { plural } from "../lib/format"
import { changesOf, type ChangedFile } from "../lib/review"
import { ink, pluginContext, surface, theme } from "./parts"
import { Lines } from "./sections/Changes"
import { inkOn } from "./style"

/** Filas del cuerpo como poco, y lo que ocupan título, pie y márgenes */
const MIN_ROWS = 12
const MAX_ROWS = 40
const CHROME = 7
/** Filas libres por encima y por debajo: lo que ocupan la barra, el cuadro de texto y el pie, para no taparlos */
const AIR = 9
/** Líneas de un diff como mucho: pintar miles a la vez deja la ventana parada */
const MAX_LINES = 1500
const DELAY = 600
/** Cada cuánto se vuelve a mirar mientras está abierto: opencode no siempre avisa de lo que cambia fuera de él */
const POLL = 3000
/** Líneas sin cambios que se enseñan alrededor de cada cambio */
const AROUND = 3

type FileDiff = ChangedFile & { patch: string; more?: boolean }

/** La letra de cada estado, como en git */
const LETTER: Record<string, string> = { added: "A", deleted: "D" }

/** El id de la fila de un archivo, para llevar la lista hasta ella */
const rowID = (path: string) => `cambio:${path}`

/** Abre los cambios de la carpeta de la conversación a la vista (en el inicio, la de opencode) */
export function openInspector() {
  const ctx = pluginContext()
  const route = ctx.ui.router.current()
  const session = route.type === "session" ? ctx.data.session.get(route.sessionID) : undefined
  const directory = session?.location?.directory ?? ctx.location?.directory
  if (!directory) {
    ctx.ui.toast.show({ message: "Abre una conversación para ver sus cambios sin commit", variant: "info" })
    return
  }
  ctx.ui.dialog.show(() => <Inspector directory={directory} />)
  ctx.ui.dialog.set({ size: "xlarge", centered: true })
}

const Inspector = (props: { directory: string }) => {
  const ctx = pluginContext()
  const dims = useTerminalDimensions()
  const [files, setFiles] = createSignal<FileDiff[]>()
  const [failed, setFailed] = createSignal(false)
  const [picked, setPicked] = createSignal<string>()
  /** Solo en ventanas estrechas: si se ve el diff en vez de la lista */
  const [inside, setInside] = createSignal(false)
  /** Si la caja de opencode se ha dejado ensanchar */
  const [grows, setGrows] = createSignal(false)
  const [query, setQuery] = createSignal("")
  /** Archivos generados que se han abierto (salen plegados) */
  const [opened, setOpened] = createSignal<string[]>([])
  let scroll: ScrollBoxRenderable | undefined
  let listBox: ScrollBoxRenderable | undefined
  let input: InputRenderable | undefined
  /** La caja de cada línea del diff, para saber dónde ha quedado (una larga ocupa varias filas) */
  let drawn: BoxRenderable[] = []
  let closed = false

  let loading = false
  let last = ""
  const load = async () => {
    if (loading) return
    loading = true
    try {
      const read = () => ctx.client.vcs.diff({ mode: "working", context: AROUND, location: { directory: props.directory } })
      let res = await read()
      // La primera vez que opencode mira una carpeta puede contestar vacío antes de tiempo: se confirma
      if (!res.data.length && !files()) {
        await new Promise((ok) => setTimeout(ok, DELAY))
        res = await read()
      }
      if (closed) return
      setFailed(false)
      // Sin novedades no se toca nada, para no volver a pintar la lista cada vez
      const text = JSON.stringify(res.data)
      if (text === last) return
      last = text
      // Al ponerse al día, se queda en el mismo archivo y a la vista, si lo estaba
      const kept = file()
      const seen = !!kept && inView(kept)
      if (kept) setPicked(kept.file)
      setFiles(changesOf(res.data as FileDiff[]).files as FileDiff[])
      if (seen) setTimeout(() => !closed && follow(file()), 50)
    } catch {
      if (!closed && !files()) setFailed(true)
    } finally {
      loading = false
    }
  }
  void load()
  // Si se cambia algo con la ventana abierta, se pone al día
  let timer: ReturnType<typeof setTimeout> | undefined
  const refresh = () => {
    clearTimeout(timer)
    timer = setTimeout(load, DELAY)
  }
  const offs = [ctx.data.on("filesystem.changed", refresh), ctx.data.on("session.step.ended", refresh)]
  const poll = setInterval(load, POLL)
  onCleanup(() => {
    closed = true
    clearInterval(poll)
    clearTimeout(timer)
    offs.forEach((off) => off())
  })

  const list = () => files() ?? []
  const total = createMemo(() => changesOf(list()))
  const visible = createMemo(() => fileRows(list(), query()))
  /** Los archivos en el orden en que salen, sin las carpetas */
  const order = createMemo(() => visible().flatMap((r) => (r.file ? [r.file] : [])))
  const sel = () => Math.max(0, order().findIndex((f) => f.file === picked()))
  const file = () => order()[sel()] as FileDiff | undefined
  const folded = () => !!file() && isGenerated(file()!.file) && !opened().includes(file()!.file)
  // Si el diff de un archivo no ha cambiado, valen sus mismas líneas: así no se vuelve a pintar ni pierde el sitio
  let before = new Map<string, { patch: string; lines: DiffLine[] }>()
  const parsed = createMemo(() => {
    before = new Map(
      list().map((f) => {
        const old = before.get(f.file)
        return [f.file, old?.patch === f.patch ? old : { patch: f.patch, lines: parsePatch(f.patch) }]
      }),
    )
    return new Map([...before].map(([name, d]) => [name, d.lines]))
  })
  const lines = () => (folded() ? [] : (parsed().get(file()?.file ?? "") ?? []))
  const pick = (f: FileDiff | undefined) => f && setPicked(f.file)
  /** Mueve la lista lo justo para que se vea un archivo (con el primero, también su carpeta) */
  const follow = (f: FileDiff | undefined) => {
    if (!f) return
    if (f.file === order()[0]?.file) listBox?.scrollTo(0)
    else listBox?.scrollChildIntoView(rowID(f.file))
  }
  /** Si la fila de un archivo se ve en la lista */
  const inView = (f: FileDiff) => {
    const row = listBox?.content.findDescendantById(rowID(f.file))
    const view = listBox?.viewport
    return !!row && !!view && row.y >= view.y && row.y < view.y + view.height
  }
  const step = (way: 1 | -1) => {
    const next = order()[sel() + way]
    pick(next)
    follow(next)
  }
  const search = (text: string) => {
    setQuery(text)
    listBox?.scrollTo(0)
  }
  const unfold = () => void setOpened((o) => [...o, file()!.file])

  const wide = () => dims().width >= WIDE
  // Centrada, con aire arriba y abajo. Mide lo que pida el archivo más largo, para que no cambie de
  // tamaño al pasar de uno a otro
  const longest = createMemo(() => Math.max(0, ...[...parsed().values()].map((l) => l.length)))
  const rows = () => {
    const space = dims().height - CHROME
    // En una ventana muy baja no cabe todo: ahí sí tapa lo de abajo
    const room = Math.max(4, Math.min(MIN_ROWS, space - 2), Math.min(MAX_ROWS, space - 2 * AIR))
    return Math.min(room, Math.max(MIN_ROWS, longest() + 2, fileRows(list()).length + 2))
  }
  const page = (way: 1 | -1) => scroll?.scrollBy(way * Math.max(1, rows() - 4))
  /** Al cambio siguiente o al anterior, contando desde lo que se ve arriba */
  const jump = (way: 1 | -1) => {
    if (!scroll || !drawn[0]) return
    const at = scroll.scrollTop
    const tops = changeStops(lines().slice(0, MAX_LINES), (i) => drawn[i]!.y - drawn[0]!.y, scroll.viewport.height)
    const to = way > 0 ? tops.find((y) => y > at) : tops.filter((y) => y < at).pop()
    if (to !== undefined) scroll.scrollTo(to)
  }
  // Sin devolver nada: con un false, opencode da la tecla por no atendida y cierra la ventana
  const close = () => {
    if (query()) {
      const kept = file()
      search("")
      if (input) input.value = ""
      // Se queda en el archivo encontrado, ya con la lista entera
      pick(kept)
      setTimeout(() => follow(kept), 50)
    } else if (!wide() && inside()) setInside(false)
    else ctx.ui.dialog.clear()
  }

  ctx.keymap.layer(() => ({
    mode: "modal",
    priority: 100,
    commands: [
      { bind: "escape", title: "Cerrar", group: "Cambios sin commit", run: close },
      { bind: "up", title: "Archivo anterior", group: "Cambios sin commit", run: () => step(-1) },
      { bind: "down", title: "Archivo siguiente", group: "Cambios sin commit", run: () => step(1) },
      { bind: "pageup", title: "Subir el diff", group: "Cambios sin commit", run: () => page(-1) },
      { bind: "pagedown", title: "Bajar el diff", group: "Cambios sin commit", run: () => page(1) },
      { bind: "left", title: "Cambio anterior", group: "Cambios sin commit", run: () => jump(-1) },
      { bind: "right", title: "Cambio siguiente", group: "Cambios sin commit", run: () => jump(1) },
      { bind: "return", title: "Abrir el archivo generado", group: "Cambios sin commit", enabled: () => folded() && (wide() || inside()), run: unfold },
      { bind: "return", title: "Ver el diff", group: "Cambios sin commit", enabled: () => !wide() && !inside(), run: () => void setInside(true) },
    ],
  }))

  // Lo que hay entre los márgenes de la ventana, y lo que le queda al diff con la lista y la raya al lado
  const widths = () => inspectorWidths(dims().width, grows())
  const listWidth = () => widths().list
  const diffWidth = () => widths().diff

  // Opencode no deja pasar de «xlarge»: se ensancha su caja, la que envuelve a esta (se centra sola), y al
  // cerrar se deja como estaba. Se repasa a menudo porque al cambiar el tamaño de la terminal cambia también
  let self: BoxRenderable | undefined
  const widen = () => {
    const box = self?.parent
    if (!box || box.isDestroyed) return
    const want = inspectorWidths(dims().width, true).dialog
    if (box.width === want) {
      tries = 0
      if (!grows()) setGrows(true)
    } else if (tries++ < 10) box.width = want
    // No obedece (opencode habrá cambiado por dentro): se queda con el ancho de serie
    else if (grows()) setGrows(false)
  }
  let tries = 0
  const watch = setInterval(widen, 60)
  onCleanup(() => {
    clearInterval(watch)
    const box = self?.parent
    if (box && !box.isDestroyed) box.width = DIALOG
  })
  const digits = () => String(Math.max(1, ...lines().map((l) => l.n ?? 0))).length + 1
  /** El color de lo añadido o lo quitado, y el fondo suave de su línea */
  const base = (l: DiffLine) =>
    l.kind === "add" ? ink(theme().text.feedback.success.base) : l.kind === "del" ? ink(theme().text.feedback.error.base) : undefined
  const tint = (l: DiffLine) => {
    const c = base(l)
    return c && mixHex(surface().bg, c, 0.2)
  }
  // El código se lee seguido, así que se le pide más contraste, y sobre el fondo de su línea: con un tema
  // claro, el verde del tema encima de verde claro casi no se ve
  const color = (l: DiffLine) => {
    const c = base(l)
    return c ? inkOn(theme(), c, 4.5, tint(l)) : theme().text.base
  }
  const numberColor = (l: DiffLine) => (base(l) ? inkOn(theme(), theme().text.muted, 3, tint(l)) : theme().text.muted)
  // De serie, OpenTUI pinta la barra de desplazamiento para fondo oscuro
  const scrollbar = () => ({ trackOptions: { backgroundColor: theme().background.raised.high, foregroundColor: theme().text.faint } })

  const letterColor = (f: FileDiff) =>
    ink(f.status === "added" ? theme().text.feedback.success.base : f.status === "deleted" ? theme().text.feedback.error.base : theme().text.feedback.warning.base)

  /** Cuántos hay de cada: «7 nuevos», «26 modificados», «4 borrados» */
  const kinds = () =>
    [
      { status: "added", one: "nuevo", many: "nuevos" },
      { status: "modified", one: "modificado", many: "modificados" },
      { status: "deleted", one: "borrado", many: "borrados" },
    ].flatMap((k) => {
      const of = list().filter((f) => f.status === k.status)
      return of.length ? [{ text: plural(of.length, k.one, k.many), color: letterColor(of[0]!) }] : []
    })

  const FileList = () => (
    <box flexDirection="column" width={listWidth()} height={rows()} flexShrink={0}>
      <box flexDirection="row" height={1} flexShrink={0} marginBottom={1} paddingLeft={1}>
        <text fg={ink(theme().text.feedback.info.base)}>{"› "}</text>
        <input ref={(r: InputRenderable) => (input = r)} focused flexGrow={1} placeholder="Buscar archivo…" value={query()} onInput={search} />
      </box>
      <Show when={!order().length}>
        <text fg={theme().text.muted} paddingLeft={1}>Ningún archivo</text>
      </Show>
      <scrollbox ref={(r: ScrollBoxRenderable) => (listBox = r)} flexGrow={1} flexShrink={1} minHeight={0} scrollY scrollbarOptions={scrollbar()}>
        <For each={visible()}>
          {(row, i) => {
            if (!row.file)
              return (
                <text paddingLeft={1} paddingRight={1} marginTop={i() ? 1 : 0} wrapMode="word" fg={ink(theme().text.feedback.info.base)}>
                  <b>{row.dir}</b>
                </text>
              )
            const f = row.file
            const isSel = () => f.file === file()?.file
            return (
              <box
                id={rowID(f.file)}
                flexDirection="row"
                paddingRight={1}
                backgroundColor={isSel() ? theme().background.raised.high : undefined}
                onMouseUp={() => {
                  pick(f)
                  if (!wide()) setInside(true)
                }}
              >
                <text flexShrink={0} fg={ink(theme().text.feedback.info.base)}>{isSel() ? "▌ " : "  "}</text>
                <text flexShrink={0} fg={letterColor(f)}>{`${LETTER[f.status ?? ""] ?? "M"} `}</text>
                {/* Un nombre largo sigue en la línea de abajo, sin cortarse */}
                <text flexGrow={1} flexShrink={1} minWidth={0} wrapMode="word" fg={isSel() ? theme().text.base : theme().text.muted}>
                  {row.name}
                </text>
                <box flexShrink={0} marginLeft={1}>
                  <Lines f={f} />
                </box>
              </box>
            )
          }}
        </For>
      </scrollbox>
    </box>
  )

  const Diff = () => (
    <box flexDirection="column" width={diffWidth()} flexShrink={0} height={rows()}>
      {/* La ruta entera: si no cabe, sigue en la línea de abajo */}
      <box flexDirection="row" flexShrink={0} paddingLeft={wide() ? 0 : 1}>
        <text flexShrink={1} minWidth={0} wrapMode="word" fg={theme().text.base}>
          <b>{file()?.file ?? ""}</b>
        </text>
        <box flexShrink={0} marginLeft={1}>
          <Show when={file()}>{(f) => <Lines f={f()} />}</Show>
        </box>
      </box>
      {/* keyed: una caja nueva por archivo, para que cada uno empiece por arriba */}
      <Show when={file()?.file} keyed>
      <scrollbox ref={(r: ScrollBoxRenderable) => (scroll = r)} marginTop={1} flexGrow={1} flexShrink={1} minHeight={0} scrollY scrollbarOptions={scrollbar()}>
        <For each={lines().slice(0, MAX_LINES)}>
          {(l, i) => l.kind === "gap" ? (
            <box ref={(r: BoxRenderable) => (drawn[i()] = r)} paddingLeft={1} backgroundColor={theme().background.raised.high}>
              <text fg={theme().text.muted}>{`··· ${l.text}`}</text>
            </box>
          ) : (
            <box ref={(r: BoxRenderable) => (drawn[i()] = r)} flexDirection="row" paddingLeft={1} paddingRight={1} backgroundColor={tint(l)}>
              <text flexShrink={0} fg={numberColor(l)}>{`${l.n}`.padEnd(digits() + 1)}</text>
              <text flexShrink={0} fg={color(l)}>{l.kind === "add" ? "+ " : l.kind === "del" ? "- " : "  "}</text>
              <text flexGrow={1} flexShrink={1} minWidth={0} wrapMode="word" fg={color(l)}>
                {l.text || " "}
              </text>
            </box>
          )}
        </For>
        <Show when={folded()}>
          <box paddingLeft={1} onMouseUp={unfold}>
            <text fg={theme().text.muted}>{`Archivo generado, plegado (${plural(parsed().get(file()!.file)?.length ?? 0, "línea", "líneas")})`}</text>
            <text fg={ink(theme().text.feedback.info.base)}>▸ enter o clic para verlo</text>
          </box>
        </Show>
        <Show when={file() && !folded() && !lines().length}>
          <text fg={theme().text.muted} paddingLeft={1} wrapMode="word">Sin líneas que enseñar: es un binario o solo cambia el archivo en sí</text>
        </Show>
        <Show when={lines().length > MAX_LINES || file()?.more}>
          <text fg={theme().text.faint}> … el diff sigue: es demasiado largo para verlo aquí entero</text>
        </Show>
      </scrollbox>
      </Show>
    </box>
  )

  const hint = () =>
    !list().length
      ? "esc cerrar"
      : wide()
        ? "↑↓ archivo · ←→ cambio anterior o siguiente · re pág / av pág mover · esc cerrar"
        : inside()
          ? "↑↓ archivo · ←→ cambio · re pág / av pág mover · esc volver"
          : "↑↓ archivo · enter ver el diff · esc cerrar"

  return (
    <box ref={(r: BoxRenderable) => (self = r)} flexDirection="column" paddingLeft={2} paddingRight={3} paddingTop={1} paddingBottom={1}>
      <box flexDirection="row" justifyContent="space-between" paddingLeft={1}>
        <box flexDirection="row">
          <text fg={theme().text.base}>
            <b>Cambios sin commit</b>
          </text>
          <Show when={list().length}>
            <text fg={theme().text.muted}>{` ${plural(list().length, "archivo", "archivos")} `}</text>
            <Lines f={total()} />
          </Show>
          <Show when={wide()}>
            <text>
              <For each={kinds()}>{(k) => <span style={{ fg: k.color }}>{`   ${k.text}`}</span>}</For>
            </text>
          </Show>
        </box>
        <text fg={theme().text.faint} onMouseUp={() => ctx.ui.dialog.clear()}>
          esc
        </text>
      </box>
      <Show
        when={list().length}
        fallback={
          <text fg={theme().text.muted} paddingLeft={1} paddingTop={1}>
            {failed() ? "No se han podido leer los cambios: puede que esta carpeta no use git" : files() ? "No hay cambios sin commit" : "Leyendo los cambios…"}
          </text>
        }
      >
        <box flexDirection="row" marginTop={1} height={rows()}>
          <Show when={wide() || !inside()}>
            <FileList />
          </Show>
          <Show when={wide()}>
            <box width={1} marginLeft={1} marginRight={2} flexShrink={0} border={["left"]} borderColor={theme().border.base} />
          </Show>
          <Show when={wide() || inside()}>
            <Diff />
          </Show>
        </box>
      </Show>
      <text fg={theme().text.faint} paddingLeft={1} paddingTop={1}>
        {hint()}
      </text>
    </box>
  )
}
