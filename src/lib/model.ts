// Lo que enseña la sección Modelo, a partir de lo que opencode sabe de cada modelo. Funciones puras.

import type { Turn } from "./session.ts"

/** El nombre sin la empresa, que ya está en la cabecera: "Claude Sonnet 5" → "Sonnet 5" */
export const shortName = (name: string, company: string): string => {
  const rest = name.toLowerCase().startsWith(`${company.toLowerCase()} `) ? name.slice(company.length).trim() : ""
  return rest || name
}

/** Cuántos turnos ha hecho cada modelo que no es el de ahora, de más a menos */
export function otherModels(
  turns: readonly Pick<Turn, "model">[],
  isCurrent: (m: { providerID: string; id: string }) => boolean,
): { providerID: string; id: string; turns: number }[] {
  const out = new Map<string, { providerID: string; id: string; turns: number }>()
  for (const { model } of turns) {
    if (!model || isCurrent(model)) continue
    const key = `${model.providerID}/${model.id}`
    out.set(key, { ...model, turns: (out.get(key)?.turns ?? 0) + 1 })
  }
  return [...out.values()].sort((a, b) => b.turns - a.turns)
}
