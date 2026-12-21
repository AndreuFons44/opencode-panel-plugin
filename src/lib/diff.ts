// El diff de un archivo, de texto a líneas que pintar en el inspector. Sin opencode: se puede probar.

export type DiffLine = {
  /** "gap": lo que se salta entre dos trozos del archivo */
  kind: "same" | "add" | "del" | "gap"
  /** Número de línea: en las quitadas, el de antes; en las demás, el de ahora */
  n?: number
  text: string
}

const HUNK = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/

/** Líneas de un patch de git. Sin trozos (un binario, solo un cambio de nombre) da una lista vacía. */
export function parsePatch(patch: string): DiffLine[] {
  const out: DiffLine[] = []
  let old = 0
  let now = 0
  // Lo que queda por leer del trozo: así una línea que empieza por «--- » no pasa por cabecera
  let oldLeft = 0
  let nowLeft = 0
  for (const raw of patch.split("\n")) {
    const line = raw.replace(/\r$/, "")
    if (oldLeft <= 0 && nowLeft <= 0) {
      const h = HUNK.exec(line)
      if (!h) continue
      old = Number(h[1])
      now = Number(h[3])
      oldLeft = h[2] === undefined ? 1 : Number(h[2])
      nowLeft = h[4] === undefined ? 1 : Number(h[4])
      if (out.length) out.push({ kind: "gap", text: "" })
      continue
    }
    const text = line.slice(1).replace(/\t/g, "  ")
    if (line[0] === "+") {
      out.push({ kind: "add", n: now++, text })
      nowLeft--
    } else if (line[0] === "-") {
      out.push({ kind: "del", n: old++, text })
      oldLeft--
    } else if (line[0] !== "\\") {
      out.push({ kind: "same", n: now++, text })
      old++
      oldLeft--
      nowLeft--
    }
  }
  return out
}

/** Primera fila a la vista de una lista de `total` con `room` huecos, para que se vea la elegida */
export const firstShown = (sel: number, total: number, room: number) =>
  Math.max(0, Math.min(sel - Math.floor(room / 2), total - room))
