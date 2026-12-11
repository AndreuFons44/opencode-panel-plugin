// Lo que enseña cada pantalla del menú /hud, a partir de los ajustes. Sin opencode: se puede probar.
//
//   Ajustes del panel                → Secciones y orden · una entrada por sección
//   Ajustes › Contexto               → Mostrar sección · cada opción con su valor
//   Ajustes › Contexto › Barra       → los valores posibles
//   Ajustes › Secciones y orden      → [✓]/[ ] cada sección, para encender, apagar y mover

import { changes, labelOf, orderChanged, SECTION_DEFS, sectionHint, type Resolved } from "./settings.ts"

/** Clave de la pseudo-opción "Mostrar sección" (se guarda como encendido/apagado, no como valor) */
export const SHOW = "__show"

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
  /** Una línea separadora antes de esta fila */
  separator?: boolean
}

const def = (id: string) => SECTION_DEFS.find((d) => d.id === id)
const yesNo = (on: boolean) => (on ? "sí" : "no")

export function titleOf(s: Screen): string {
  if (s.kind === "root") return "Ajustes del panel"
  if (s.kind === "order") return "Ajustes › Secciones y orden"
  const sec = def(s.section)?.title ?? s.section
  if (s.kind === "section") return `Ajustes › ${sec}`
  const opt = s.key === SHOW ? "Mostrar sección" : (def(s.section)?.options.find((o) => o.key === s.key)?.title ?? s.key)
  return `${sec} › ${opt}`
}

export function footerOf(s: Screen): string {
  if (s.kind === "root") return "enter abrir · r restablecer todo · esc cerrar"
  if (s.kind === "order") return "espacio ver/ocultar · shift+↑↓ mover · r restablecer · esc volver"
  if (s.kind === "section") return "enter cambiar · r restablecer sección · esc volver"
  return "enter elegir · esc volver"
}

export function rowsOf(s: Screen, cur: Resolved, base: Resolved): Row[] {
  if (s.kind === "root")
    return [
      {
        id: "order",
        label: "Secciones y orden",
        hint: orderChanged(cur, base) || SECTION_DEFS.some((d) => cur.on[d.id] !== base.on[d.id]) ? "cambiado ●" : "›",
        changed: orderChanged(cur, base) || SECTION_DEFS.some((d) => cur.on[d.id] !== base.on[d.id]),
        description: "Qué secciones se ven en el panel y en qué orden",
      },
      ...cur.order.map((id, i) => {
        const hint = sectionHint(cur, base, id)
        return {
          id,
          label: def(id)?.title ?? id,
          hint: hint || "›",
          changed: changes(cur, base, id) > 0,
          separator: i === 0,
          description: def(id)?.options.length ? `${def(id)!.options.length} opciones` : "Solo se puede ver u ocultar",
        }
      }),
    ]

  if (s.kind === "order")
    return cur.order.map((id) => {
      const on = cur.on[id]
      const tag =
        on === base.on[id] ? (base.on[id] ? "" : "desactivada por defecto") : on ? "activada ●" : "desactivada ●"
      return { id, label: def(id)?.title ?? id, check: on, hint: tag, changed: on !== base.on[id] }
    })

  if (s.kind === "section") {
    const d = def(s.section)
    const on = cur.on[s.section]
    return [
      {
        id: SHOW,
        label: "Mostrar sección",
        hint: `${yesNo(on)}${on !== base.on[s.section] ? " ●" : ""}`,
        changed: on !== base.on[s.section],
        description: "Si la sección sale en el panel",
      },
      ...(d?.options ?? []).map((o) => {
        const v = cur.values[s.section][o.key]
        const changed = v !== base.values[s.section][o.key]
        return { id: o.key, label: o.title, hint: `${labelOf(o, v)}${changed ? " ●" : ""}`, changed, description: o.description }
      }),
    ]
  }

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
  const o = def(s.section)?.options.find((x) => x.key === s.key)
  if (!o) return []
  const cur1 = cur.values[s.section][s.key]
  return o.values.map((v) => ({
    id: v,
    label: labelOf(o, v),
    hint: cur1 === v ? "✓" : v === base.values[s.section][s.key] ? "por defecto" : "",
    changed: cur1 === v,
  }))
}

/** Dónde se queda la selección al entrar en una pantalla: en el valor actual, si lo hay */
export function initialIndex(s: Screen, rows: readonly Row[]): number {
  if (s.kind !== "value") return 0
  return Math.max(0, rows.findIndex((r) => r.hint === "✓"))
}
