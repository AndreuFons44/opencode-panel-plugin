import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { offeredSkills, relativePath, searchPieces, windowCategories, type RawPart, type WindowMsg } from "../src/lib/context-window.ts"

const part = (category: string, title: string, tokens: number, more: Partial<RawPart> = {}): RawPart => ({
  slot: "messages", role: "assistant", category, title, chars: 1, tokens, ...more,
})
const bucket = (id: string, tokens: number) => ({ id, tokens, count: 1, items: [] })
const tool = (id: string, name: string, input: Record<string, unknown>, text: string, metadata?: Record<string, unknown>) => ({
  type: "tool", id, name, state: { status: "completed", input, content: [{ type: "text", text }], metadata },
})
const call = (category: string, title: string, id: string, asked: number, got: number) => [
  part(category, title, asked, { ref: { kind: "part", messageID: "m", partID: id } }),
  part(category, title, got, { role: "tool", ref: { kind: "part", messageID: "m", partID: id } }),
]
const msg = (content: WindowMsg["content"]): WindowMsg => ({ id: "m", type: "assistant", content })
const one = (parts: RawPart[], messages: WindowMsg[] = [], more = {}) => windowCategories({ parts, buckets: [], messages, ...more })[0]!

describe("herramientas", () => {
  const defs = [
    { name: "read", description: "Lee un archivo", inputSchema: { properties: { path: { type: "string", description: "La ruta" }, limit: { type: "integer" } }, required: ["path"] } },
    { name: "glob", description: "Busca" },
  ]
  const cat = one(
    [part("cm_catalog", "Tool definitions (2)", 100, { slot: "tools", role: "tools", text: JSON.stringify(defs), ref: { kind: "tools" } })],
    [msg([tool("a", "read", {}, ""), tool("b", "read", {}, "")])],
  )
  test("una pieza por herramienta, que juntas suman lo que ocupan todas", () => {
    assert.deepEqual(cat.pieces.map((p) => p.label), ["read", "glob"])
    assert.equal(Math.round(cat.tokens), 100)
  })
  test("dice si se ha usado, qué se le explica a la IA y sus parámetros", () => {
    assert.deepEqual(cat.pieces.map((p) => p.hint!.text), ["Usada 2 veces en el contexto actual", "Sin usar en el contexto actual"])
    const [about, params] = cat.pieces[0]!.blocks()
    assert.equal(about!.text, "Lee un archivo")
    assert.deepEqual(params!.rows, [{ name: "path", text: "texto · La ruta" }, { name: "limit", text: "número · opcional" }])
  })
  test("si el texto no se entiende, sale entero y no se pierde", () => {
    const odd = one([part("cm_catalog", "Tool definitions (2)", 100, { slot: "tools", text: "no es json", ref: { kind: "tools" } })])
    assert.equal(odd.pieces[0]!.blocks()[0]!.text, "no es json")
  })
})

describe("archivos", () => {
  const out = "Read file C:\\repo\\src\\a.js, lines 1-2\n1: uno\n2: dos"
  const patch = "--- a\n+++ a\n@@ -1 +1 @@\n-uno\n+UNO\n"
  const cat = one(
    [...call("files", "C:\\repo\\src\\a.js", "1", 5, 20), ...call("files", "src/a.js", "2", 5, 20), ...call("files", "src/a.js", "3", 10, 2)],
    [msg([tool("1", "read", { path: "C:\\repo\\src\\a.js" }, out), tool("2", "read", { path: "src/a.js" }, out), tool("3", "edit", { path: "src/a.js" }, "ok", { files: [{ patch }] })])],
    { directory: "c:\\repo" },
  )
  test("todo lo de un archivo va junto, aunque la ruta venga entera o corta", () => {
    assert.deepEqual(cat.pieces.map((p) => [p.label, p.title, p.tokens, p.note]), [["a.js", "src/a.js", 62, "leído 2 veces"]])
  })
  test("avisa de lo leído otra vez sin cambios", () => {
    assert.match(cat.pieces[0]!.hint!.text, /20 tokens repetidos/)
  })
  test("lo leído sin su cabecera, y lo editado como diff", () => {
    const blocks = cat.pieces[0]!.blocks()
    assert.deepEqual([blocks[0]!.title, blocks[0]!.text], ["Leído · líneas 1-2", "1: uno\n2: dos"])
    assert.deepEqual(blocks[2]!.diff!.map((l) => l.kind), ["del", "add"])
  })
  test("la ruta desde la carpeta de la conversación", () => {
    assert.equal(relativePath("C:\\Repo\\src\\a.js", "c:/repo/"), "src/a.js")
    assert.equal(relativePath("C:\\repo2\\a.js", "C:\\repo"), "C:/repo2/a.js")
    assert.equal(relativePath("src/a.js"), "src/a.js")
  })
})

describe("conversación", () => {
  test("un comando: lo que se pidió y su salida, en una pieza", () => {
    const cat = one(call("shell", "git diff", "1", 3, 7), [msg([tool("1", "shell", { command: "git diff" }, "nada")])])
    assert.deepEqual(cat.pieces.map((p) => [p.label, p.tokens]), [["git diff", 10]])
    assert.deepEqual(cat.pieces[0]!.blocks().map((b) => b.text), ["git diff", "nada"])
  })
  test("los mensajes en su orden y el razonamiento, junto al final", () => {
    const ref = (index: number) => ({ ref: { kind: "part", messageID: "m", index } })
    const cat = one(
      [part("reasoning", "pienso", 4, ref(0)), part("chat", "hola", 1, { role: "user", ref: { kind: "message", messageID: "u" } }), part("chat", "## **buenas** #1", 9, ref(1))],
      [{ id: "u", type: "user", text: "hola" }, msg([{ type: "reasoning", text: "pienso mucho" }, { type: "text", text: "buenas tardes" }])],
    )
    assert.deepEqual(cat.pieces.map((p) => p.label), ["Tú: hola", "IA: buenas #1", "Razonamiento"])
    assert.deepEqual(cat.pieces.map((p) => p.blocks()[0]!.text), ["hola", "buenas tardes", "pienso mucho"])
  })
  test("un subagente: el encargo por un lado y, al acabar, lo que devolvió", () => {
    const back = part("agents", "Revisar", 4, { role: "user", ref: { kind: "message", messageID: "s" } })
    const cat = one([...call("agents", "Revisar", "1", 9, 1), back], [msg([tool("1", "subagent", { prompt: "Mira esto" }, "lanzado")]), { id: "s", type: "synthetic", text: "Todo bien" }])
    assert.deepEqual(cat.pieces.map((p) => [p.label, p.blocks()[0]!.text]), [["Revisar", "Mira esto"], ["↳ Revisar", "Todo bien"]])
  })
  test("el resumen de una compactación, con su texto", () => {
    const cat = one([part("compaction", "Compaction checkpoint", 9, { role: "user", ref: { kind: "compaction", messageID: "c" } })], [{ id: "c", type: "compaction", summary: "Se hizo esto" }])
    assert.deepEqual([cat.key, cat.pieces[0]!.label, cat.pieces[0]!.blocks()[0]!.text], ["compaction", "Resumen", "Se hizo esto"])
  })
  test("sin el mensaje a mano no falla: se queda sin contenido", () => {
    assert.deepEqual(one(call("shell", "ls", "x", 1, 1)).pieces[0]!.blocks(), [])
  })
})

test("las skills que se ofrecen a la IA, con para qué sirven", () => {
  const text = "<skill><id>pdf</id><name>PDF</name><description>Leer\nPDF</description></skill><skill><id>x</id></skill>"
  assert.deepEqual(offeredSkills(text), [{ name: "PDF", text: "Leer\nPDF" }, { name: "x", text: "" }])
  const cat = one([part("skills", "skill-guidance", 9, { slot: "system", text, ref: { kind: "instruction", source: "core/skill-guidance" } })])
  assert.deepEqual([cat.pieces[0]!.label, cat.pieces[0]!.note], ["Lista para la IA", "2 disponibles"])
})

test("los tokens suman lo mismo que enseña el panel, y los del MCP salen en su sitio", () => {
  const cats = windowCategories({
    parts: [...call("codemode", "execute (memoria.buscar)", "1", 10, 10), ...call("codemode", "execute", "2", 10, 10), part("nuevo", "algo", 5)],
    buckets: [bucket("codemode", 80)],
    messages: [],
    mcpServers: ["memoria"],
    titles: { memoria: "Memoria" },
  })
  assert.deepEqual(cats.map((c) => [c.key, c.tokens, c.pieces[0]!.label]), [["tools", 40, "execute"], ["mcp", 40, "Memoria · buscar"], ["other", 5, "algo"]])
})

test("buscar: por pieza o por tipo, sin tildes", () => {
  const cats = windowCategories({ parts: [...call("files", "src/a.js", "1", 1, 1), ...call("files", "src/b.js", "2", 1, 1), ...call("shell", "git diff", "3", 1, 1)], buckets: [], messages: [] })
  const found = (q: string) => searchPieces(cats, q).map((c) => [c.key, c.pieces.length])
  assert.deepEqual(found("b.js"), [["files", 1]])
  assert.deepEqual(found("archivos"), [["files", 2]])
  assert.deepEqual(found("gít"), [["shell", 1]])
  assert.deepEqual(found("nada"), [])
})
