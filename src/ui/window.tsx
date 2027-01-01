/** @jsxImportSource @opentui/solid */
// Lo común de las ventanas grandes (el inspector de cambios y la del contexto): una lista a la izquierda y el
// contenido a la derecha. Aquí van el ancho, que se adapta a la terminal, el alto y la barra de desplazamiento.

import type { BoxRenderable } from "@opentui/core"
import { useTerminalDimensions } from "@opentui/solid"
import { createSignal, onCleanup } from "solid-js"
import { DIALOG, inspectorWidths, WIDE } from "../lib/diff"
import { theme } from "./parts"

/** Filas del cuerpo como poco, y lo que ocupan título, pie y márgenes */
export const MIN_ROWS = 12
const MAX_ROWS = 40
const CHROME = 7
/** Filas libres por encima y por debajo: lo que ocupan la barra, el cuadro de texto y el pie, para no taparlos */
const AIR = 9

/** `list`: columnas de la lista; sin ella, las del inspector */
export function useWindow(list?: number) {
  const dims = useTerminalDimensions()
  /** Si la caja de opencode se ha dejado ensanchar */
  const [grows, setGrows] = createSignal(false)
  let self: BoxRenderable | undefined
  let tries = 0

  // Opencode no deja pasar de «xlarge»: se ensancha su caja, la que envuelve a esta (se centra sola), y al
  // cerrar se deja como estaba. Se repasa a menudo porque al cambiar el tamaño de la terminal cambia también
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
  const watch = setInterval(widen, 60)
  onCleanup(() => {
    clearInterval(watch)
    const box = self?.parent
    if (box && !box.isDestroyed) box.width = DIALOG
  })

  return {
    /** Para el `ref` de la caja de fuera */
    bind: (r: BoxRenderable) => void (self = r),
    /** Si cabe la lista al lado del contenido; si no, se ve una cosa cada vez */
    wide: () => dims().width >= WIDE,
    widths: () => inspectorWidths(dims().width, grows(), list),
    /** Filas que puede ocupar el cuerpo. En una ventana muy baja no cabe todo: ahí sí tapa lo de abajo */
    room: () => {
      const space = dims().height - CHROME
      return Math.max(4, Math.min(MIN_ROWS, space - 2), Math.min(MAX_ROWS, space - 2 * AIR))
    },
    // De serie, OpenTUI pinta la barra de desplazamiento para fondo oscuro
    scrollbar: () => ({ trackOptions: { backgroundColor: theme().background.raised.high, foregroundColor: theme().text.faint } }),
  }
}
