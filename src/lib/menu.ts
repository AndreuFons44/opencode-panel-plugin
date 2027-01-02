// Lo que enseña el menú /panel-settings, a partir de los ajustes. Sin opencode: se puede probar.
//
//   A la izquierda, la lista: Panel (General y la barra de conversación) y Secciones, en su orden
//   A la derecha, las opciones de lo elegido, bajo su cabecera (las mismas filas que la tarjeta rápida)
//
// El buscador filtra las dos partes a la vez: deja lo que tiene alguna opción que coincide, y de ello esas opciones.

import { plural } from "./format.ts"
import { changes, labelOf, orderChanged, SECTION_DEFS, type OptionDef, type Resolved } from "./settings.ts"

/** Clave de la pseudo-opción «Mostrar sección» (se guarda como encendido/apagado, no como valor) */
export const SHOW = "__show"
/** El botón «Restablecer todo», al final de General */
export const RESET = "__reset"

/** Nombre del menú (y del comando /panel-settings) */
export const MENU_TITLE = "Panel settings"

/** Una fila de la lista de la izquierda */
export type Item = {
  id: string
  label: string
  /** Si se ve; sin definir en lo que no se puede ocultar (General) */
  on?: boolean
  /** Si se puede mover (las secciones del panel) */
  moves: boolean
  /** Cuántas opciones no están como de partida. Estar oculta no cuenta: ya se ve en la propia fila */
  changes: number
  group: string
}

/** Una opción, a la derecha */
export type Row = {
  id: string
  label: string
  /** El valor actual */
  hint: string
  /** Si no es el valor de partida (va en otro color) */
  changed: boolean
  /** Frase de ayuda (se enseña bajo la fila elegida) */
  description?: string
  /** Cabecera del grupo (se pinta cuando cambia respecto a la fila anterior) */
  group?: string
}

const def = (id: string) => SECTION_DEFS.find((d) => d.id === id)
/** «Mostrar sección» en las del panel; lo que va fuera dice qué es */
const showLabel = (id: string) => (def(id)?.extra ? "Mostrar barra" : "Mostrar sección")
const yesNo = (on: boolean) => (on ? "sí" : "no")

/** Minúsculas y sin acentos, para buscar "compactacion" y encontrar "compactación" */
const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
const matches = (query: string, ...texts: string[]) => {
  const hay = norm(texts.join(" "))
  return norm(query).split(/\s+/).filter(Boolean).every((w) => hay.includes(w))
}

/** Una opción en su sección: el valor actual */
function optionRow(section: string, o: OptionDef, cur: Resolved, base: Resolved): Row {
  const v = cur.values[section][o.key]
  return { id: o.key, label: o.title, hint: labelOf(o, v), changed: v !== base.values[section][o.key], description: o.description, group: o.group }
}

/** Cuánto se ha cambiado en total: opciones, lo que se ve y el orden (que cuenta como uno) */
export const totalChanges = (cur: Resolved, base: Resolved) =>
  SECTION_DEFS.reduce((n, d) => n + changes(cur, base, d.id), 0) + (orderChanged(cur, base) ? 1 : 0)

/** Las opciones de una sección; con texto en el buscador, las que coinciden (todas, si coincide el nombre de la sección) */
export function rowsOf(section: string, cur: Resolved, base: Resolved, query = ""): Row[] {
  const d = def(section)
  if (!d) return []
  const rows: Row[] = []
  if (!d.always && matches(query, d.title))
    rows.push({
      id: SHOW,
      label: showLabel(section),
      hint: yesNo(cur.on[section]),
      changed: cur.on[section] !== base.on[section],
      description: d.showDescription ?? "Si la sección sale en el panel",
      group: d.extra ? "General" : "Sección",
    })
  for (const o of d.options) if (matches(query, d.title, o.title, o.description, ...o.labels)) rows.push(optionRow(section, o, cur, base))
  if (section === "general" && matches(query, d.title, "Restablecer todo")) {
    const n = totalChanges(cur, base)
    rows.push({ id: RESET, label: "Restablecer todo", hint: n ? plural(n, "cambio", "cambios") : "sin cambios", changed: n > 0 })
  }
  return rows
}

/** La lista de la izquierda; con texto en el buscador, solo lo que tiene algo que coincide */
export function itemsOf(cur: Resolved, base: Resolved, query = ""): Item[] {
  const item = (id: string, group: string): Item => {
    const d = def(id)!
    return {
      id,
      label: d.title,
      on: d.always ? undefined : cur.on[id],
      moves: !d.extra,
      changes: changes(cur, base, id) - (cur.on[id] !== base.on[id] ? 1 : 0),
      group,
    }
  }
  return [
    ...SECTION_DEFS.filter((d) => d.extra).map((d) => item(d.id, "Panel")),
    ...cur.order.map((id) => item(id, "Secciones")),
  ].filter((i) => !query.trim() || rowsOf(i.id, cur, base, query).length > 0)
}

/** Las teclas que valen ahora: en la lista (con lo elegido) o en las opciones */
export function footerOf(item: Item | undefined, options: boolean, searching = false): string {
  const reset = item?.moves ? "ctrl+r restablecer sección" : "ctrl+r restablecer"
  if (options) return `↑↓ moverse · ←→ cambiar · ${reset} · esc volver`
  // Mientras se busca, espacio y ←/→ escriben en el buscador
  if (searching) return "↑↓ moverse · enter opciones · esc borrar la búsqueda"
  if (item?.moves) return "espacio ver/ocultar · shift+↑↓ ordenar · enter opciones · esc cerrar"
  return `${item?.on === undefined ? "↑↓ moverse" : "espacio ver/ocultar"} · enter opciones · esc cerrar`
}

/**
 * ←/→ sobre una opción: el valor siguiente o el anterior (da la vuelta).
 * Para «Mostrar sección», el contrario. undefined si no es una opción.
 */
export function cycle(section: string, key: string, cur: Resolved, delta: number): string | boolean | undefined {
  if (key === SHOW) return !cur.on[section]
  const o = def(section)?.options.find((x) => x.key === key)
  if (!o) return undefined
  const i = o.values.indexOf(cur.values[section][key])
  return o.values[(i + delta + o.values.length) % o.values.length]
}

/** Los valores de una opción, para elegirlos en la misma línea. «Mostrar» es sí o no */
export function choicesOf(section: string, key: string, cur: Resolved): { value: string; label: string; on: boolean }[] {
  if (key === SHOW) return [true, false].map((v) => ({ value: String(v), label: yesNo(v), on: cur.on[section] === v }))
  const o = def(section)?.options.find((x) => x.key === key)
  return (o?.values ?? []).map((v) => ({ value: v, label: labelOf(o!, v), on: cur.values[section][key] === v }))
}

/** La fila de la tarjeta rápida: la de su sección, o más arriba si no cabe (deja una libre arriba y abajo) */
export const cardTop = (section: number, height: number, screen: number) => Math.max(1, Math.min(section, screen - height - 1))

/**
 * Columnas del menú en una terminal de `cols`: la lista y las opciones. Si no caben juntas, `split` es false y se
 * ve una cosa cada vez, a todo lo ancho.
 */
export function menuWidths(cols: number) {
  // Lo ancho del diálogo «large» de opencode, sin sus márgenes
  const inner = Math.max(20, Math.min(88, cols - 2) - 4)
  const split = inner >= 74
  return split ? { split, list: 30, options: inner - 30 - 4 } : { split, list: inner, options: inner }
}
