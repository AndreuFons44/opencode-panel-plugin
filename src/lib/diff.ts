// Lo que enseña el inspector de cambios: el diff de un archivo en líneas y la lista de archivos por
// carpetas. Sin opencode: se puede probar.

import { clip, plural } from "./format.ts"

export type DiffLine = {
  /** "gap": las líneas sin cambios que se saltan antes de un trozo */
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
  let now = 1
  // Lo que queda por leer del trozo: así una línea que empieza por «--- » no pasa por cabecera
  let oldLeft = 0
  let nowLeft = 0
  for (const raw of patch.split("\n")) {
    const line = raw.replace(/\r$/, "")
    if (oldLeft <= 0 && nowLeft <= 0) {
      const h = HUNK.exec(line)
      if (!h) continue
      old = Number(h[1])
      oldLeft = h[2] === undefined ? 1 : Number(h[2])
      nowLeft = h[4] === undefined ? 1 : Number(h[4])
      // Sin líneas en un lado, git da la de antes del hueco
      const start = Number(h[3]) + (h[4] === "0" ? 1 : 0)
      const skipped = start - now
      now = start
      if (skipped > 0) out.push({ kind: "gap", text: `${plural(skipped, "línea", "líneas")} sin cambios` })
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

/**
 * Las filas donde parar al ir de un cambio a otro: el principio de cada trozo y, si un trozo es más alto que
 * la ventana (`view` filas), los cambios de dentro que no se verían desde la parada anterior, con un par de
 * líneas por encima. `row`: la fila de cada línea, que una larga ocupa varias.
 */
export function changeStops(lines: readonly DiffLine[], row: (i: number) => number, view: number): number[] {
  const changed = (l?: DiffLine) => l?.kind === "add" || l?.kind === "del"
  const out: number[] = []
  lines.forEach((l, i) => {
    if (i === 0 || l.kind === "gap") out.push(row(i))
    else if (changed(l) && !changed(lines[i - 1]) && row(i) >= out[out.length - 1]! + view) out.push(row(i) - 2)
  })
  return out
}

export type FileRow<F> = { dir: string; file?: undefined } | { dir?: undefined; file: F; name: string }

/**
 * Los archivos por carpetas, cada una con su fila delante, y los sueltos al final. Con `query`, solo los
 * que la llevan en la ruta.
 */
export function fileRows<F extends { file: string }>(files: readonly F[], query = ""): FileRow<F>[] {
  const q = query.trim().toLowerCase()
  const dirs = new Map<string, { file: F; name: string }[]>()
  for (const file of files) {
    if (q && !file.file.toLowerCase().includes(q)) continue
    const parts = file.file.split(/[\\/]/)
    const name = parts.pop()!
    const dir = parts.join("/")
    dirs.set(dir, [...(dirs.get(dir) ?? []), { file, name }])
  }
  return [...dirs]
    .sort(([a], [b]) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b)))
    .flatMap(([dir, list]) => [{ dir: dir || "raíz" }, ...list.sort((a, b) => a.name.localeCompare(b.name))])
}

/** El final de una carpeta que quepa en `max` columnas: «…/ui/sections» */
export function shortDir(dir: string, max: number): string {
  if (dir.length <= max) return dir
  const parts = dir.split("/")
  while (parts.length > 1 && parts.join("/").length + 2 > max) parts.shift()
  return clip(`…/${parts.join("/")}`, max)
}

/** Ancho de la ventana más grande de opencode («xlarge»), y hasta dónde crece el inspector si hay sitio */
export const DIALOG = 116
export const MAX_DIALOG = 180
/** Columnas de la lista: no crece, lo que sobra es para el código. Los nombres largos siguen debajo */
const LIST = 45
/** Ancho de ventana desde el que la lista cabe al lado del diff */
export const WIDE = 100

/**
 * Columnas de las ventanas grandes (el inspector y la del contexto) en una terminal de `cols`: la ventana, lo que queda entre sus márgenes, la lista
 * y el diff. `grows`: si se ha podido ensanchar la ventana de opencode.
 */
export function inspectorWidths(cols: number, grows: boolean, list = LIST) {
  const dialog = grows && cols - 8 > DIALOG ? Math.min(MAX_DIALOG, cols - 8) : Math.min(DIALOG, cols - 2)
  const inner = Math.max(20, dialog - 5)
  if (cols < WIDE) return { dialog, inner, list: inner, diff: inner }
  return { dialog, inner, list, diff: inner - list - 4 }
}

/** Archivos que escribe una herramienta: su diff no se lee, así que sale plegado */
export const isGenerated = (path: string) =>
  /(^|[\\/])(package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|bun\.lockb?|go\.sum|[^\\/]+\.lock|[^\\/]+\.min\.(js|css)|[^\\/]+\.map)$/i.test(path)
