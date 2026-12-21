/** @jsxImportSource @opentui/solid */
// Inspector de los cambios sin commit: los archivos a la izquierda y el diff del elegido a la derecha.
// Solo enseña: no toca archivos ni hace commits. En ventanas estrechas, primero la lista y luego el diff.

import type { ScrollBoxRenderable } from "@opentui/core"
import { useTerminalDimensions } from "@opentui/solid"
import { createMemo, createSignal, For, onCleanup, Show } from "solid-js"
import { mixHex } from "../lib/contrast"
import { firstShown, parsePatch, type DiffLine } from "../lib/diff"
import { plural } from "../lib/format"
import { changesOf, linesText, shortPath, type ChangedFile } from "../lib/review"
import { ink, pluginContext, surface, theme } from "./parts"
import { Lines } from "./sections/Changes"

/** Columnas de la lista de archivos y ancho de ventana desde el que cabe al lado del diff */
const LIST = 35
/** Ancho de la ventana más grande de opencode («xlarge») */
const DIALOG = 116
const WIDE = 100
/** Filas del cuerpo como poco, y lo que ocupan título, pie y márgenes */
const MIN_ROWS = 12
const CHROME = 6
/** Líneas de un diff como mucho: pintar miles a la vez deja la ventana parada */
const MAX_LINES = 1500
const DELAY = 600

type FileDiff = ChangedFile & { patch: string; more?: boolean }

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
  ctx.ui.dialog.set({ size: "xlarge" })
}

const Inspector = (props: { directory: string }) => {
  const ctx = pluginContext()
  const dims = useTerminalDimensions()
  const [files, setFiles] = createSignal<FileDiff[]>()
  const [failed, setFailed] = createSignal(false)
  const [picked, setPicked] = createSignal<string>()
  /** Solo en ventanas estrechas: si se ve el diff en vez de la lista */
  const [inside, setInside] = createSignal(false)
  let scroll: ScrollBoxRenderable | undefined
  let closed = false

  const load = async () => {
    try {
      const res = await ctx.client.vcs.diff({ mode: "working", location: { directory: props.directory } })
      if (closed) return
      setFiles(changesOf(res.data as FileDiff[]).files as FileDiff[])
      setFailed(false)
    } catch {
      if (!closed && !files()) setFailed(true)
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
  onCleanup(() => {
    closed = true
    clearTimeout(timer)
    offs.forEach((off) => off())
  })

  const list = () => files() ?? []
  const total = createMemo(() => changesOf(list()))
  const sel = () => Math.max(0, list().findIndex((f) => f.file === picked()))
  const file = () => list()[sel()] as FileDiff | undefined
  const lines = createMemo(() => parsePatch(file()?.patch ?? ""))
  const pick = (i: number) => {
    const next = list()[Math.max(0, Math.min(i, list().length - 1))]
    if (!next || next.file === file()?.file) return
    setPicked(next.file)
    scroll?.scrollTo(0)
  }

  const wide = () => dims().width >= WIDE
  // La ventana se abre a un cuarto de la altura: lo que queda hasta abajo. Mide lo que pida el archivo
  // más largo, para que no cambie de tamaño al pasar de uno a otro
  const longest = createMemo(() => Math.max(0, ...list().map((f) => parsePatch(f.patch).length)))
  const rows = () => {
    const room = Math.max(4, Math.floor((dims().height * 3) / 4) - CHROME - 1)
    return Math.min(room, Math.max(MIN_ROWS, longest() + 2, list().length))
  }
  const page = (way: 1 | -1) => scroll?.scrollBy(way * Math.max(1, rows() - 4))
  // Sin devolver nada: con un false, opencode da la tecla por no atendida y cierra la ventana
  const close = () => {
    if (!wide() && inside()) setInside(false)
    else ctx.ui.dialog.clear()
  }

  ctx.keymap.layer(() => ({
    mode: "modal",
    priority: 100,
    commands: [
      { bind: "escape", title: "Cerrar", group: "Cambios sin commit", run: close },
      { bind: "up", title: "Archivo anterior", group: "Cambios sin commit", run: () => pick(sel() - 1) },
      { bind: "down", title: "Archivo siguiente", group: "Cambios sin commit", run: () => pick(sel() + 1) },
      { bind: "pageup", title: "Subir el diff", group: "Cambios sin commit", run: () => page(-1) },
      { bind: "pagedown", title: "Bajar el diff", group: "Cambios sin commit", run: () => page(1) },
      { bind: "return", title: "Ver el diff", group: "Cambios sin commit", enabled: () => !wide() && !inside(), run: () => void setInside(true) },
    ],
  }))

  // Lo que hay entre los márgenes de la ventana, y lo que le queda al diff con la lista y la raya al lado
  const inner = () => Math.max(20, Math.min(DIALOG, dims().width - 2) - 3)
  const listWidth = () => (wide() ? LIST : inner())
  const diffWidth = () => (wide() ? inner() - LIST - 3 : inner())
  const first = () => firstShown(sel(), list().length, rows())
  const digits = () => String(Math.max(1, ...lines().map((l) => l.n ?? 0))).length + 1
  const tint = (l: DiffLine) =>
    l.kind === "add"
      ? mixHex(surface().bg, ink(theme().text.feedback.success.base), 0.2)
      : l.kind === "del"
        ? mixHex(surface().bg, ink(theme().text.feedback.error.base), 0.2)
        : undefined
  const color = (l: DiffLine) =>
    l.kind === "add" ? ink(theme().text.feedback.success.base) : l.kind === "del" ? ink(theme().text.feedback.error.base) : theme().text.base

  const FileList = () => (
    <box flexDirection="column" width={listWidth()} flexShrink={0}>
      <For each={list().slice(first(), first() + rows())}>
        {(f, i) => {
          const on = () => f.file === file()?.file
          return (
            <box
              flexDirection="row"
              justifyContent="space-between"
              height={1}
              paddingLeft={1}
              paddingRight={1}
              backgroundColor={on() ? theme().background.raised.high : undefined}
              onMouseUp={() => {
                pick(first() + i())
                if (!wide()) setInside(true)
              }}
            >
              <text fg={on() ? theme().text.base : theme().text.muted}>{shortPath(f.file, listWidth() - 3 - linesText(f).length)}</text>
              <Lines f={f} />
            </box>
          )
        }}
      </For>
    </box>
  )

  const Diff = () => (
    <box flexDirection="column" width={diffWidth()} flexShrink={0} height={rows()}>
      <text fg={theme().text.base} height={1} flexShrink={0} paddingLeft={wide() ? 0 : 1}>
        <b>{shortPath(file()?.file ?? "", diffWidth() - 1)}</b>
      </text>
      <scrollbox ref={(r: ScrollBoxRenderable) => (scroll = r)} marginTop={1} flexGrow={1} flexShrink={1} minHeight={0} scrollY>
        <For each={lines().slice(0, MAX_LINES)}>
          {(l) => (
            <box flexDirection="row" paddingLeft={1} backgroundColor={tint(l)}>
              <text flexShrink={0} fg={theme().text.muted}>{`${l.kind === "gap" ? "⋯" : l.n}`.padEnd(digits() + 1)}</text>
              <text flexShrink={0} fg={color(l)}>{l.kind === "add" ? "+ " : l.kind === "del" ? "- " : "  "}</text>
              <text flexGrow={1} flexShrink={1} minWidth={0} wrapMode="char" fg={color(l)}>
                {l.text || " "}
              </text>
            </box>
          )}
        </For>
        <Show when={!lines().length}>
          <text fg={theme().text.faint}> Sin líneas que enseñar: es un binario o solo cambia el archivo en sí</text>
        </Show>
        <Show when={lines().length > MAX_LINES || file()?.more}>
          <text fg={theme().text.faint}> … el diff sigue: es demasiado largo para verlo aquí entero</text>
        </Show>
      </scrollbox>
    </box>
  )

  const hint = () =>
    !list().length
      ? "esc cerrar"
      : wide()
        ? "↑↓ archivo · re pág / av pág mover el diff · esc cerrar"
        : inside()
          ? "↑↓ archivo · re pág / av pág mover · esc volver"
          : "↑↓ archivo · enter ver el diff · esc cerrar"

  return (
    <box flexDirection="column" paddingLeft={1} paddingRight={2} paddingTop={1} paddingBottom={1}>
      <box flexDirection="row" justifyContent="space-between" paddingLeft={1}>
        <box flexDirection="row">
          <text fg={theme().text.base}>
            <b>Cambios sin commit</b>
          </text>
          <Show when={list().length}>
            <text fg={theme().text.muted}>{` ${plural(list().length, "archivo", "archivos")} `}</text>
            <Lines f={total()} />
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
            <box width={1} marginLeft={1} marginRight={1} flexShrink={0} border={["left"]} borderColor={theme().border.base} />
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
