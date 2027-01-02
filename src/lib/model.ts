// Lo que enseña la sección Modelo, a partir de lo que opencode sabe de cada modelo. Funciones puras.

import type { Turn } from "./session.ts"

const INPUTS: Record<string, string> = { image: "imágenes", pdf: "PDF", audio: "audio", video: "vídeo" }

/** Qué se le puede mandar además de texto: "imágenes · PDF", o "solo texto" */
export const inputsText = (inputs: readonly string[] | undefined): string | undefined => {
  if (!inputs?.length) return undefined
  return inputs.flatMap((i) => (INPUTS[i] ? [INPUTS[i]] : [])).join(" · ") || "solo texto"
}

/** Dólares por millón de tokens, sin ceros de más: "$3", "$0.25" */
const dollars = (v: number) => `$${Number(v.toFixed(2))}`

/**
 * Precio por millón de tokens de entrada y de salida: "$3 · $15". undefined si opencode no lo sabe (la suscripción
 * de Claude, Ollama…). Algunos cobran más con mucho contexto (`tier`): vale el precio normal.
 */
export function priceText(cost: readonly { input: number; output: number; tier?: unknown }[] | undefined): string | undefined {
  const c = cost?.find((x) => !x.tier) ?? cost?.[0]
  if (!c) return undefined
  return c.input || c.output ? `${dollars(c.input)} · ${dollars(c.output)}` : "gratis"
}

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

/** El esfuerzo siguiente (o el anterior), dando la vuelta. undefined es el de por defecto del modelo, que va el primero */
export function nextVariant(list: readonly string[], now: string | undefined, delta: number): string | undefined {
  const all = [undefined, ...list.filter((v) => v !== "default")]
  const i = Math.max(0, all.indexOf(now))
  return all[(i + delta + all.length) % all.length]
}
