import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { cardTop, choicesOf, cycle, footerOf, initialIndex, rowsOf, searchRows, SHOW, titleOf } from "../src/lib/menu.ts"
import { panelIds, resolve, SECTION_DEFS } from "../src/lib/settings.ts"

const base = resolve([])

describe("Panel settings (primera pantalla)", () => {
  test("Panel: Secciones y orden y la barra de conversación; Secciones: las del panel en orden", () => {
    const rows = rowsOf({ kind: "root" }, base, base)
    assert.deepEqual(rows.filter((r) => r.group === "Panel").map((r) => r.id), ["order", "topbar"])
    assert.deepEqual(rows.slice(0, 2).map((r) => r.id), ["order", "topbar"])
    assert.deepEqual(rows.filter((r) => r.group === "Secciones").map((r) => r.id), panelIds())
  })
  test("debajo, cuántas opciones tiene: las de la sección, sin Mostrar sección", () => {
    const rows = rowsOf({ kind: "root" }, base, base)
    assert.equal(rows.find((r) => r.id === "history")!.description, "3 opciones")
    assert.equal(rows.find((r) => r.id === "context")!.description, "5 opciones")
  })
  test("a la derecha: cambios u oculta", () => {
    const cur = resolve([{ values: { context: { bar: "thin" } }, on: { mcp: false } }])
    const rows = rowsOf({ kind: "root" }, cur, base)
    assert.equal(rows.find((r) => r.id === "context")!.hint, "1 cambio ›")
    assert.equal(rows.find((r) => r.id === "mcp")!.hint, "oculta ›")
    assert.equal(rows[0].hint, "cambiado ●")
    assert.equal(rowsOf({ kind: "root" }, base, base)[0].hint, "›")
  })
})

describe("Secciones y orden", () => {
  test("todas salen, también las apagadas, con [✓]/[ ] y la marca de cambio", () => {
    const cur = resolve([{ on: { mcp: false } }])
    const rows = rowsOf({ kind: "order" }, cur, base)
    assert.equal(rows.length, panelIds().length)
    assert.ok(!rows.some((r) => r.id === "topbar"))
    const mcp = rows.find((r) => r.id === "mcp")!
    assert.deepEqual([mcp.check, mcp.hint, mcp.changed], [false, "desactivada ●", true])
    assert.equal(rows.find((r) => r.id === "context")!.hint, "")
  })
  test("una apagada de serie, sin tocar, no lleva nota", () => {
    const off = resolve([{ on: { speed: false } }])
    const rows = rowsOf({ kind: "order" }, off, off)
    assert.equal(rows.find((r) => r.id === "speed")!.hint, "")
  })
})

describe("Opciones de una sección y sus valores", () => {
  test("Contexto: mostrar sección y sus opciones con el valor actual", () => {
    const cur = resolve([{ values: { context: { details: "toggle" } } }])
    const rows = rowsOf({ kind: "section", section: "context" }, cur, base)
    assert.equal(rows[0].id, SHOW)
    assert.equal(rows[0].hint, "sí")
    const det = rows.find((r) => r.id === "details")!
    assert.deepEqual([det.hint, det.changed], ["desplegable ●", true])
    assert.equal(rows.find((r) => r.id === "bar")!.hint, "gruesa")
  })
  test("valores: el actual con ✓ y el de serie lo indica; la selección empieza en el actual", () => {
    const cur = resolve([{ values: { context: { bar: "thin" } } }])
    const screen = { kind: "value" as const, section: "context", key: "bar" }
    const rows = rowsOf(screen, cur, base)
    assert.deepEqual(rows.map((r) => [r.label, r.hint]), [["gruesa", "por defecto"], ["mediana", ""], ["fina", "✓"], ["oculta", ""]])
    assert.equal(initialIndex(screen, rows), 2)
  })
  test("mostrar sección: sí / no", () => {
    const rows = rowsOf({ kind: "value", section: "mcp", key: SHOW }, base, base)
    assert.deepEqual(rows.map((r) => [r.id, r.hint]), [["true", "✓"], ["false", ""]])
  })
})

test("títulos y pies de cada pantalla", () => {
  assert.equal(titleOf({ kind: "root" }), "Panel settings")
  assert.equal(titleOf({ kind: "section", section: "context" }), "Panel settings › Contexto")
  assert.equal(titleOf({ kind: "value", section: "context", key: "bar" }), "Contexto › Barra de uso")
  assert.equal(titleOf({ kind: "value", section: "context", key: SHOW }), "Contexto › Mostrar sección")
  assert.match(footerOf({ kind: "order" }), /shift\+↑↓ mover/)
})

describe("Cabeceras de grupo", () => {
  test("Contexto: Sección, Aspecto, Contenido", () => {
    const rows = rowsOf({ kind: "section", section: "context" }, base, base)
    assert.deepEqual([...new Set(rows.map((r) => r.group))], ["Sección", "Aspecto", "Contenido"])
  })
  test("también con pocas opciones", () => {
    const rows = rowsOf({ kind: "section", section: "limits" }, base, base)
    assert.deepEqual([...new Set(rows.map((r) => r.group))], ["Sección", "Aspecto", "Contenido"])
  })
  test("las mismas en todas las secciones, cada una una vez y en el mismo orden", () => {
    for (const d of SECTION_DEFS) {
      const heads = d.options.map((o) => o.group).filter((g, i, all) => g !== all[i - 1])
      const known = d.extra ? ["General", "Aspecto", "Contenido", "Avisos"] : ["Aspecto", "Contenido", "Al acabar"]
      assert.deepEqual(heads, known.filter((g) => heads.includes(g)), d.id)
    }
  })
  test("ninguna opción se llama como su cabecera", () => {
    for (const d of SECTION_DEFS) for (const o of d.options) assert.notEqual(o.title, o.group, `${d.id}/${o.key}`)
  })
})

describe("Buscador", () => {
  test("sin texto, las filas de la pantalla", () => {
    assert.deepEqual(searchRows({ kind: "root" }, "  ", base, base), rowsOf({ kind: "root" }, base, base))
  })
  test("en la primera pantalla busca opciones de todas las secciones y abre su pantalla", () => {
    const rows = searchRows({ kind: "root" }, "barra", base, base)
    const bar = rows.find((r) => r.id === "context/bar")!
    assert.equal(bar.label, "Contexto › Barra de uso")
    assert.deepEqual(bar.target, { kind: "value", section: "context", key: "bar" })
    assert.ok(rows.every((r) => r.group === "Resultados"))
  })
  test("sin acentos y por palabras; también por el nombre de los valores", () => {
    assert.ok(searchRows({ kind: "root" }, "compactacion", base, base).some((r) => r.id === "context/note"))
    assert.ok(searchRows({ kind: "root" }, "desplegable", base, base).some((r) => r.id === "context/details"))
    assert.ok(searchRows({ kind: "root" }, "tareas", base, base).some((r) => r.target?.kind === "section"))
    assert.equal(searchRows({ kind: "root" }, "zzz", base, base).length, 0)
  })
  test("en las demás pantallas filtra sus filas", () => {
    const rows = searchRows({ kind: "section", section: "context" }, "libre", base, base)
    assert.deepEqual(rows.map((r) => r.id), ["free"])
  })
})

describe("Tarjeta rápida", () => {
  const cur = resolve([{ values: { limits: { bar: "thin" } }, on: { limits: false } }])
  test("los valores de una opción, con el elegido marcado", () => {
    assert.deepEqual(choicesOf("limits", "bar", cur).filter((c) => c.on).map((c) => c.label), ["fina"])
    assert.equal(choicesOf("limits", "bar", cur).length, 4)
  })
  test("«Mostrar» es sí o no", () => {
    assert.deepEqual(choicesOf("limits", SHOW, cur), [
      { value: "true", label: "sí", on: false },
      { value: "false", label: "no", on: true },
    ])
  })
  test("sale a la altura de su sección, y más arriba si no cabe", () => {
    assert.equal(cardTop(5, 10, 40), 5)
    assert.equal(cardTop(35, 10, 40), 29)
    assert.equal(cardTop(35, 60, 40), 1)
    assert.equal(cardTop(-3, 10, 40), 1)
  })
})

test("←/→ cambia al valor siguiente o anterior, dando la vuelta", () => {
  assert.equal(cycle("context", "bar", base, 1), "medium")
  assert.equal(cycle("context", "bar", base, -1), "hidden")
  assert.equal(cycle("context", SHOW, base, 1), false)
  assert.equal(cycle("context", "nada", base, 1), undefined)
})

describe("Opciones de barra y de MCP", () => {
  test("Contexto, Límites y Tareas: gruesa, mediana, fina u oculta; de serie gruesa", () => {
    for (const id of ["context", "limits", "todos"]) {
      const rows = rowsOf({ kind: "value", section: id, key: "bar" }, base, base)
      assert.deepEqual(rows.map((r) => r.label), ["gruesa", "mediana", "fina", "oculta"])
      assert.equal(base.values[id].bar, "normal")
    }
  })
  test("MCP: uso con veces y funciones de serie; se puede dejar solo el estado", () => {
    assert.equal(base.values.mcp.usage, "detail")
    const rows = rowsOf({ kind: "value", section: "mcp", key: "usage" }, base, base)
    assert.deepEqual(rows.map((r) => r.label), ["veces y funciones", "solo veces", "oculto"])
  })
  test("el buscador encuentra las barras de todas las secciones", () => {
    const ids = searchRows({ kind: "root" }, "barra", base, base).map((r) => r.id)
    assert.ok(["context/bar", "limits/bar", "todos/bar"].every((id) => ids.includes(id)))
  })
})
