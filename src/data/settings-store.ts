// Guarda los ajustes con el almacenamiento de plugins de opencode: en disco, siguen igual al cerrar
// y volver a abrir opencode, y se sincronizan entre ventanas abiertas.
// También guarda qué categorías del contexto están desplegadas.

import type { Plugin } from "@opencode/plugin/tui"
import { clean, resolve, type Resolved, type Saved } from "../lib/settings"

type Stored = { saved: Saved; open: Record<string, boolean> }

export type Settings = {
  /** Lo que se ve ahora: serie < archivo < guardado */
  current(): Resolved
  /** De partida: serie < archivo (para saber qué es un cambio) */
  base(): Resolved
  /** Solo lo guardado (lo que difiere) */
  saved(): Saved
  /** Aplica un cambio y lo guarda */
  update(change: (saved: Saved) => Saved): void
  /** Categorías desplegadas del contexto (u otras listas plegables), por clave */
  isOpen(key: string): boolean
  toggleOpen(key: string): void
}

export function createSettings(ctx: Plugin.Context): Settings {
  // El archivo de configuración: opciones del plugin, bajo "settings" o directamente
  const options = (ctx.options ?? {}) as Record<string, unknown>
  const file = clean(options.settings ?? options)
  const base = resolve([file])

  const [store, set] = ctx.storage.store<Stored>("settings", { initial: { saved: {}, open: {} } })
  // Leer el store aquí dentro hace que el panel y el menú se actualicen solos al cambiar
  const saved = () => clean(store.saved)

  const fail = (err: unknown) =>
    ctx.ui.toast.show({ title: "opencode-panel", message: `No se han podido guardar los ajustes: ${String((err as Error)?.message ?? err)}`, variant: "error" })

  return {
    current: () => resolve([file, saved()]),
    base: () => base,
    saved,
    update: (change) => {
      const next = change(saved())
      set((d) => {
        d.saved = next
      }).catch(fail)
    },
    isOpen: (key) => !!store.open?.[key],
    toggleOpen: (key) => {
      set((d) => {
        d.open = { ...d.open, [key]: !d.open?.[key] }
      }).catch(fail)
    },
  }
}
