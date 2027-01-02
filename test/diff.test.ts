import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { changeStops, fileRows, shortDir, inspectorWidths, isGenerated, parsePatch } from "../src/lib/diff.ts"

const short = (patch: string) => parsePatch(patch).map((l) => [l.kind, l.n, l.text])

describe("parsePatch", () => {
  test("cada línea con su número: el de antes en las quitadas, el de ahora en las demás", () => {
    const patch = "diff --git a/x b/x\nindex 1..2 100644\n--- a/x\n+++ b/x\n@@ -3,3 +3,4 @@ function f()\n uno\n-dos\n+DOS\n+dos y medio\n tres\n"
    assert.deepEqual(short(patch), [["gap", undefined, "2 líneas sin cambios"], ["same", 3, "uno"], ["del", 4, "dos"], ["add", 4, "DOS"], ["add", 5, "dos y medio"], ["same", 6, "tres"]])
  })
  test("lo que se salta, con cuántas líneas son, también al principio", () => {
    const lines = parsePatch("@@ -1 +1 @@\n-a\n+b\n@@ -9 +9 @@\n-c\n+d\n@@ -11 +10,0 @@\n-e\n")
    assert.deepEqual(lines.map((l) => l.kind), ["del", "add", "gap", "del", "add", "gap", "del"])
    assert.deepEqual(lines.filter((l) => l.kind === "gap").map((l) => l.text), ["7 líneas sin cambios", "1 línea sin cambios"])
    assert.deepEqual(changeStops(lines, (i) => i, 20), [0, 2, 5])
    assert.deepEqual(short("@@ -5 +5 @@\n-a\n+b\n")[0], ["gap", undefined, "4 líneas sin cambios"])
    assert.deepEqual(changeStops([], (i) => i, 20), [])
  })
  test("en un trozo más alto que la ventana, también para en los cambios que no se ven", () => {
    // Un cambio cada 5 líneas, todo en un trozo
    const lines = Array.from({ length: 40 }, (_, i) => ({ kind: i % 5 === 3 ? ("add" as const) : ("same" as const), n: i + 1, text: "x" }))
    assert.deepEqual(changeStops(lines, (i) => i, 12), [0, 11, 21, 31])
    assert.deepEqual(changeStops(lines, (i) => i, 100), [0])
    // Un archivo nuevo es un solo cambio
    assert.deepEqual(changeStops(lines.map((l) => ({ ...l, kind: "add" as const })), (i) => i, 12), [0])
  })
  test("una línea quitada que parece una cabecera es contenido", () => {
    assert.deepEqual(short("--- a/x\n+++ b/x\n@@ -1,2 +1,1 @@\n--- nota\n fin\n"), [["del", 1, "-- nota"], ["same", 1, "fin"]])
  })
  test("archivo nuevo, tabuladores, saltos de Windows y sin salto al final", () => {
    assert.deepEqual(short("@@ -0,0 +1,2 @@\n+a\r\n+\tb\r\n\\ No newline at end of file\n"), [["add", 1, "a"], ["add", 2, "  b"]])
  })
  test("sin trozos no hay líneas", () => {
    assert.deepEqual(short("diff --git a/x.png b/x.png\nBinary files a/x.png and b/x.png differ\n"), [])
    assert.deepEqual(short(""), [])
  })
})

describe("lista de archivos", () => {
  const files = ["package.json", "src/b/z.ts", "src/a.ts", "src/b/a.ts", "README.md"].map((file) => ({ file }))
  const names = (q?: string) => fileRows(files, q).map((r) => (r.file ? r.name : `[${r.dir}]`))
  test("por carpetas y por nombre, con los sueltos al final", () => {
    assert.deepEqual(names(), ["[src]", "a.ts", "[src/b]", "a.ts", "z.ts", "[raíz]", "package.json", "README.md"])
  })
  test("al buscar, solo los que lo llevan en la ruta", () => {
    assert.deepEqual(names(" B/ "), ["[src/b]", "a.ts", "z.ts"])
    assert.deepEqual(names("nada"), [])
  })
  test("archivos generados", () => {
    assert.ok(["package-lock.json", "web/yarn.lock", "dist/app.min.js", "a/b.js.map"].every(isGenerated))
    assert.ok(!["package.json", "src/lock.ts", "mapa.ts"].some(isGenerated))
  })
})

test("el inspector crece con la terminal, hasta un máximo", () => {
  const at = (cols: number, grows = true) => inspectorWidths(cols, grows).dialog
  assert.deepEqual([80, 110, 124, 150, 188, 400].map((c) => at(c)), [78, 108, 116, 142, 180, 180])
  assert.equal(at(400, false), 116)
  assert.deepEqual([100, 188, 400].map((c) => inspectorWidths(c, true).list), [45, 45, 45])
  for (let cols = 40; cols < 400; cols++) {
    const w = inspectorWidths(cols, true)
    assert.ok(w.dialog < cols && w.diff >= 20)
    if (cols >= 100) assert.equal(w.list + w.diff + 4, w.inner)
    else assert.equal(w.diff, w.inner)
  }
})

test("shortDir: el final de la carpeta que quepa", () => {
  assert.equal(shortDir("src/ui", 20), "src/ui")
  assert.equal(shortDir("src/ui/sections", 14), "…/ui/sections".slice(0, 14))
  assert.equal(shortDir("src/ui/sections", 11), "…/sections")
  assert.equal(shortDir("una-carpeta-larguisima", 10).length, 10)
})
