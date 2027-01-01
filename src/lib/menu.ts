// Lo que enseña cada pantalla del menú /panel-settings, a partir de los ajustes. Sin opencode: se puede probar.
//
//   Panel settings                     → Panel: Secciones y orden y la barra · Secciones: una por sección
//   Panel settings › Contexto          → Sección: Mostrar sección · y cada opción (bajo su cabecera, si son muchas)
//   Contexto › Barra de uso            → los valores posibles
//   Panel settings › Secciones y orden → [✓]/[ ] cada sección, para encender, apagar y mover
//
// El buscador filtra la pantalla actual; en la primera busca en todo (secciones y opciones).

import { plural } from "./format.ts"
import {
  changes,
  labelOf,
  orderChanged,
  SECTION_DEFS,
  sectionHint,
  type OptionDef,
  type Resolved,
} from "./settings.ts"

/** Clave de la pseudo-opción "Mostrar sección" (se guarda como encendido/apagado, no como valor) */
export const SHOW = "__show"

/** Nombre del menú (y del comando /panel-settings) */
export const MENU_TITLE = "Panel settings"

export type Screen =
  | { kind: "root" }
  | { kind: "order" }
  | { kind: "section"; section: string }
  | { kind: "value"; section: string; key: string }

export type Row = {
  /** Qué es: una sección, una opción, un valor… (lo usa la pantalla para saber qué hacer al elegir) */
  id: string
  label: string
  /** Lo de la derecha */
  hint?: string
  /** Si lo de la derecha es un cambio respecto a lo de partida (se marca con ●) */
  changed?: boolean
  /** [✓]/[ ] en Secciones y orden */
  check?: boolean
  /** Frase de ayuda (se enseña bajo la fila elegida) */
  description?: string
  /** Cabecera del grupo (se pinta cuando cambia respecto a la fila anterior) */
  group?: string
  /** Resultados de búsqueda: la pantalla que abre al elegirla */
  target?: Screen
}

const def = (id: string) => SECTION_DEFS.find((d) => d.id === id)
/** «Mostrar sección» en las del panel; «Mostrar» en lo que va fuera (la barra no es una sección) */
const showLabel = (id: string) => (def(id)?.extra ? "Mostrar" : "Mostrar sección")
const optionOf = (section: string, key: string) => def(section)?.options.find((o) => o.key === key)
/** Con pocas opciones las cabeceras estorban: saldría una por opción */
const GROUPED_FROM = 4
const grouped = (id: string) => (def(id)?.options.length ?? 0) >= GROUPED_FROM
const yesNo = (on: boolean) => (on ? "sí" : "no")

export function titleOf(s: Screen): string {
  if (s.kind === "root") return MENU_TITLE
  if (s.kind === "order") return `${MENU_TITLE} › Secciones y orden`
  const sec = def(s.section)?.title ?? s.section
  if (s.kind === "section") return `${MENU_TITLE} › ${sec}`
  const opt = s.key === SHOW ? showLabel(s.section) : (optionOf(s.section, s.key)?.title ?? s.key)
  return `${sec} › ${opt}`
}

export function footerOf(s: Screen): string {
  if (s.kind === "root") return "↑↓ moverse · enter abrir · ctrl+r restablecer todo"
  if (s.kind === "order") return "espacio ver/ocultar · shift+↑↓ mover · ctrl+r restablecer"
  if (s.kind === "section") return `←→ cambiar · enter elegir · ctrl+r restablecer${def(s.section)?.extra ? "" : " sección"}`
  return "↑↓ moverse · enter elegir"
}

const layoutChanged = (cur: Resolved, base: Resolved) =>
  orderChanged(cur, base) || SECTION_DEFS.some((d) => !d.extra && cur.on[d.id] !== base.on[d.id])

/** Lo que no es una sección del panel (barra de conversación…): va en el grupo Panel, tras Secciones y orden */
const extraIds = () => SECTION_DEFS.filter((d) => d.extra).map((d) => d.id)

function sectionRow(id: string, cur: Resolved, base: Resolved, group: string): Row {
  const hint = sectionHint(cur, base, id)
  const n = def(id)?.options.length ?? 0
  return {
    id,
    label: def(id)?.title ?? id,
    hint: hint ? `${hint} ›` : "›",
    changed: changes(cur, base, id) > 0,
    group,
    description: n ? plural(n, "opción", "opciones") : "Por ahora solo se puede ver u ocultar",
  }
}

/** Una opción en su sección: el valor actual (● si no es el de partida) */
function optionRow(section: string, o: OptionDef, cur: Resolved, base: Resolved): Row {
  const v = cur.values[section][o.key]
  const changed = v !== base.values[section][o.key]
  return { id: o.key, label: o.title, hint: `${labelOf(o, v)}${changed ? " ●" : ""}`, changed, description: o.description, group: grouped(section) ? o.group : undefined }
}

function showRow(section: string, cur: Resolved, base: Resolved): Row {
  const on = cur.on[section]
  const changed = on !== base.on[section]
  return {
    id: SHOW,
    label: showLabel(section),
    hint: `${yesNo(on)}${changed ? " ●" : ""}`,
    changed,
    description: def(section)?.showDescription ?? "Si la sección sale en el panel",
    group: !grouped(section) ? undefined : def(section)?.extra ? "General" : "Sección",
  }
}

export function rowsOf(s: Screen, cur: Resolved, base: Resolved): Row[] {
  if (s.kind === "root")
    return [
      {
        id: "order",
        label: "Secciones y orden",
        hint: layoutChanged(cur, base) ? "cambiado ●" : "›",
        changed: layoutChanged(cur, base),
        description: "Qué secciones se ven en el panel y en qué orden",
        group: "Panel",
      },
      ...extraIds().map((id) => sectionRow(id, cur, base, "Panel")),
      ...cur.order.map((id) => sectionRow(id, cur, base, "Secciones")),
    ]

  if (s.kind === "order")
    return cur.order.map((id) => {
      const on = cur.on[id]
      const tag = on === base.on[id] ? "" : on ? "activada ●" : "desactivada ●"
      return { id, label: def(id)?.title ?? id, check: on, hint: tag, changed: on !== base.on[id], group: "Orden en el panel" }
    })

  if (s.kind === "section")
    return [showRow(s.section, cur, base), ...(def(s.section)?.options ?? []).map((o) => optionRow(s.section, o, cur, base))]

  // Valores de una opción
  if (s.key === SHOW) {
    const on = cur.on[s.section]
    return [true, false].map((v) => ({
      id: String(v),
      label: yesNo(v),
      hint: on === v ? "✓" : base.on[s.section] === v ? "por defecto" : "",
      changed: on === v,
    }))
  }
  const o = optionOf(s.section, s.key)
  if (!o) return []
  const now = cur.values[s.section][s.key]
  return o.values.map((v) => ({
    id: v,
    label: labelOf(o, v),
    hint: now === v ? "✓" : v === base.values[s.section][s.key] ? "por defecto" : "",
    changed: now === v,
  }))
}

/** Minúsculas y sin acentos, para buscar "compactacion" y encontrar "compactación" */
const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
const matches = (query: string, ...texts: (string | undefined)[]) => {
  const words = norm(query).split(/\s+/).filter(Boolean)
  const hay = norm(texts.filter(Boolean).join(" "))
  return words.every((w) => hay.includes(w))
}

/**
 * Las filas con el buscador aplicado. Sin texto, las de la pantalla.
 * En la primera pantalla busca en todo: secciones y cada opción ("Contexto › Barra de uso"), que abren su pantalla.
 * En las demás filtra sus filas.
 */
export function searchRows(s: Screen, query: string, cur: Resolved, base: Resolved): Row[] {
  if (!query.trim()) return rowsOf(s, cur, base)
  if (s.kind !== "root") return rowsOf(s, cur, base).filter((r) => matches(query, r.label, r.description, r.group))

  const out: Row[] = []
  if (matches(query, "Secciones y orden", "ocultar mostrar mover"))
    out.push({ ...rowsOf(s, cur, base)[0], group: "Resultados", target: { kind: "order" } })
  for (const id of [...extraIds(), ...cur.order]) {
    const d = def(id)
    if (!d) continue
    if (matches(query, d.title))
      out.push({
        id,
        label: d.title,
        hint: "›",
        changed: changes(cur, base, id) > 0,
        group: "Resultados",
        target: { kind: "section", section: id },
      })
    for (const o of d.options) {
      if (!matches(query, d.title, o.title, o.description, ...o.labels)) continue
      out.push({
        ...optionRow(id, o, cur, base),
        id: `${id}/${o.key}`,
        label: `${d.title} › ${o.title}`,
        group: "Resultados",
        target: { kind: "value", section: id, key: o.key },
      })
    }
  }
  return out
}

/**
 * ←/→ sobre una opción: el valor siguiente o el anterior (da la vuelta).
 * Para "Mostrar sección", el contrario. undefined si no es una opción.
 */
export function cycle(section: string, key: string, cur: Resolved, delta: number): string | boolean | undefined {
  if (key === SHOW) return !cur.on[section]
  const o = optionOf(section, key)
  if (!o) return undefined
  const i = o.values.indexOf(cur.values[section][key])
  return o.values[(i + delta + o.values.length) % o.values.length]
}

/** Los valores de una opción, para elegirlos en la misma línea. «Mostrar» es sí o no */
export function choicesOf(section: string, key: string, cur: Resolved): { value: string; label: string; on: boolean }[] {
  if (key === SHOW) return [true, false].map((v) => ({ value: String(v), label: yesNo(v), on: cur.on[section] === v }))
  const o = optionOf(section, key)
  return (o?.values ?? []).map((v) => ({ value: v, label: labelOf(o!, v), on: cur.values[section][key] === v }))
}

/** La fila de la tarjeta rápida: la de su sección, o más arriba si no cabe (deja una libre arriba y abajo) */
export const cardTop = (section: number, height: number, screen: number) => Math.max(1, Math.min(section, screen - height - 1))

/** Dónde se queda la selección al entrar en una pantalla: en el valor actual, si lo hay */
export function initialIndex(s: Screen, rows: readonly Row[]): number {
  if (s.kind !== "value") return 0
  return Math.max(0, rows.findIndex((r) => r.hint === "✓"))
}
