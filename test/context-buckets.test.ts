import { describe, test } from "node:test"
import assert from "node:assert/strict"
import {
  categoriesOf,
  compactionNote,
  contextBar,
  contextTitle,
  usedPct,
  countOfferedSkills,
  MAX_DETAILS,
  moveMcpResults,
  reserveOf,
  type ContextUsage,
  type UsageBucket,
} from "../src/lib/context-buckets.ts"

const bucket = (id: string, items: [string, number][], count = items.length): UsageBucket => ({
  id,
  tokens: items.reduce((s, [, t]) => s + t, 0),
  count,
  items: items.map(([label, tokens]) => ({ label, tokens })),
})
const usage = (buckets: UsageBucket[], extra: Partial<ContextUsage> = {}): ContextUsage => ({
  measured: buckets.reduce((s, b) => s + b.tokens, 0),
  limit: 200_000,
  estimated: false,
  buckets,
  ...extra,
})
const total = (b: readonly UsageBucket[]) => b.reduce((s, x) => s + x.tokens, 0)

describe("moveMcpResults", () => {
  const buckets = [
    bucket("codemode", [
      ["execute (memoria.memory_search)", 105],
      ["execute (otro.cosa)", 40],
      ["Tool definitions (12)", 900],
    ]),
    bucket("mcp", [["mcp-guidance", 62]]),
  ]
  test("pasa las llamadas a servidores MCP conocidos a la categoría MCP", () => {
    const out = moveMcpResults(buckets, ["memoria"])
    const mcp = out.find((b) => b.id === "mcp")!
    assert.deepEqual(
      mcp.items.map((i) => i.label),
      ["memoria · memory_search", "mcp-guidance"],
    )
    assert.equal(mcp.tokens, 167)
    assert.equal(mcp.count, 2)
    const codemode = out.find((b) => b.id === "codemode")!
    assert.equal(codemode.tokens, 940)
    assert.equal(codemode.count, 2)
  })
  test("el total no cambia", () => {
    assert.equal(total(moveMcpResults(buckets, ["memoria"])), total(buckets))
  })
  test("sin bucket MCP lo crea", () => {
    const out = moveMcpResults([buckets[0]], ["memoria"])
    assert.equal(out.find((b) => b.id === "mcp")!.tokens, 105)
  })
  test("sin servidores no toca nada", () => {
    assert.deepEqual(moveMcpResults(buckets, []), buckets)
  })
  test("un servidor con caracteres especiales no rompe la expresión", () => {
    assert.doesNotThrow(() => moveMcpResults(buckets, ["a.b(c)"]))
  })
})

describe("categoriesOf", () => {
  test("un servidor MCP con título: se reconoce por su nombre y se enseña con el título", () => {
    const u = usage([bucket("codemode", [["execute (memoria.buscar)", 50]])])
    const [mcp] = categoriesOf(u, ["memoria"], { memoria: "Memoria larga" })
    assert.deepEqual([mcp.key, mcp.details[0]!.label], ["mcp", "Memoria larga · buscar"])
  })
  test("agrupa los ids de opencode en el orden de Claude Code y quita las vacías", () => {
    const cats = categoriesOf(
      usage([
        bucket("chat", [["msg", 500]]),
        bucket("baseline", [["system", 300]]),
        bucket("reasoning", [["r", 100]]),
        bucket("skills", []),
      ]),
    )
    assert.deepEqual(
      cats.map((c) => [c.key, c.tokens]),
      [
        ["system", 300],
        ["messages", 600],
      ],
    )
  })
  test("lo desconocido va a Otros para que la suma cuadre", () => {
    const u = usage([bucket("baseline", [["s", 10]]), bucket("futuro", [["x", 25]])])
    const cats = categoriesOf(u)
    assert.equal(cats.at(-1)!.label, "Otros")
    assert.equal(
      cats.reduce((s, c) => s + c.tokens, 0),
      35,
    )
  })
  test("herramientas: 'Tool definitions (N)' pasa a 'N definiciones'", () => {
    const [tools] = categoriesOf(usage([bucket("cm_catalog", [["Tool definitions (12)", 900]])]))
    assert.deepEqual(tools.details, [{ label: "12 definiciones", tokens: 900 }])
  })
  test("elementos repetidos se juntan con ×N", () => {
    const [tools] = categoriesOf(
      usage([
        bucket("codemode", [
          ["execute", 10],
          ["execute", 20],
        ]),
      ]),
    )
    assert.deepEqual(tools.details, [{ label: "execute ×2", tokens: 30 }])
  })
  test("MCP solo con la guía enseña el servidor conectado", () => {
    const [mcp] = categoriesOf(usage([bucket("mcp", [["mcp-guidance", 62]])]), ["memoria"])
    assert.deepEqual(mcp.details, [{ label: "memoria", tokens: 62 }])
  })
  test("skills: primero las cargadas, luego la lista de disponibles", () => {
    const [skills] = categoriesOf(
      usage(
        [
          bucket("skills", [
            ["skill-guidance", 578],
            ["verificar-cambios", 624],
          ]),
        ],
        { skillsOffered: 6 },
      ),
    )
    assert.deepEqual(
      skills.details.map((d) => d.label),
      ["verificar-cambios", "lista (6 disponibles)"],
    )
  })
  test("archivos: nombre corto y 'y N más' cuando hay muchos", () => {
    const items: [string, number][] = [
      ["C:/a/uno.md", 50],
      ["/b/dos.md", 40],
      ["tres.md", 30],
    ]
    const [mem] = categoriesOf(usage([bucket("agents_global", items, 7)]))
    assert.equal(mem.details.length, MAX_DETAILS)
    assert.deepEqual(
      mem.details.map((d) => d.label),
      ["uno.md", "dos.md", "tres.md", "y 4 más"],
    )
  })
})

test("reserveOf: lo que hay entre el disparador y el límite", () => {
  assert.equal(reserveOf(usage([], { limit: 1000, compactionTrigger: 850 })), 150)
  assert.equal(reserveOf(usage([], { limit: 1000 })), 0)
  assert.equal(reserveOf(usage([], { limit: 1000, compactionTrigger: 2000 })), 0)
})

test("countOfferedSkills", () => {
  assert.equal(countOfferedSkills("<skill>a</skill><skill>b</skill>"), 2)
  assert.equal(countOfferedSkills("nada"), 0)
})

describe("lo que pinta la sección Contexto", () => {
  const items = [{ value: 100_000 }, { value: 50_000 }]
  test("la barra ocupa el ancho exacto: categorías + libre + reserva", () => {
    const b = contextBar(items, 150_000, 1_000_000, 150_000, 34)
    const cells = b.parts.reduce((s, p) => s + p.cells, 0) + b.freeCells + b.reserveCells
    assert.equal(cells, 34)
    assert.equal(b.reserveCells, 5)
    assert.equal(b.freeTokens, 700_000)
  })
  test("sin reserva no hay ░ y el libre es todo lo que queda", () => {
    const b = contextBar(items, 150_000, 1_000_000, 0, 34)
    assert.equal(b.reserveCells, 0)
    assert.equal(b.freeTokens, 850_000)
  })
  test("el espacio libre nunca es negativo", () => {
    assert.equal(contextBar(items, 990_000, 1_000_000, 150_000, 34).freeTokens, 0)
  })
  test("sin límite no pinta celdas", () => {
    const b = contextBar(items, 150_000, 0, 0, 34)
    assert.deepEqual([b.parts.length, b.reserveCells], [0, 0])
  })
  test("título: usado/límite · %, con ≈ si es estimado", () => {
    assert.equal(contextTitle(75_300, 1_000_000), "75.3k/1M · 8%")
    assert.equal(contextTitle(75_300, 1_000_000, true), "≈75.3k/1M · 8%")
    assert.equal(contextTitle(75_300, 0), "75.3k")
  })
  test("usedPct no pasa de 100", () => {
    assert.equal(usedPct(2_000, 1_000), 100)
    assert.equal(usedPct(10, 0), 0)
  })
  test("nota de compactación", () => {
    assert.equal(compactionNote(850_000, 1_000_000), "compacta al llegar a 850k (85%)")
  })
})
