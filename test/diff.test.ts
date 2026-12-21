import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { firstShown, parsePatch } from "../src/lib/diff.ts"

const short = (patch: string) => parsePatch(patch).map((l) => [l.kind, l.n, l.text])

describe("parsePatch", () => {
  test("cada línea con su número: el de antes en las quitadas, el de ahora en las demás", () => {
    const patch = "diff --git a/x b/x\nindex 1..2 100644\n--- a/x\n+++ b/x\n@@ -3,3 +3,4 @@ function f()\n uno\n-dos\n+DOS\n+dos y medio\n tres\n"
    assert.deepEqual(short(patch), [["same", 3, "uno"], ["del", 4, "dos"], ["add", 4, "DOS"], ["add", 5, "dos y medio"], ["same", 6, "tres"]])
  })
  test("entre dos trozos, un salto", () => {
    assert.deepEqual(short("@@ -1 +1 @@\n-a\n+b\n@@ -9 +9 @@\n-c\n+d\n").map((l) => l[0]), ["del", "add", "gap", "del", "add"])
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

test("la lista se mueve para que se vea el archivo elegido", () => {
  assert.deepEqual([0, 4, 10, 19].map((s) => firstShown(s, 20, 8)), [0, 0, 6, 12])
  assert.equal(firstShown(2, 3, 8), 0)
})
