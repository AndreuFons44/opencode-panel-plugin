import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { footerOf, initialIndex, rowsOf, SHOW, titleOf } from "../src/lib/menu.ts"
import { resolve, SECTION_DEFS } from "../src/lib/settings.ts"

const base = resolve([])

describe("Ajustes del panel (primera pantalla)", () => {
  test("Secciones y orden arriba, luego una entrada por sección en el orden actual", () => {
    const rows = rowsOf({ kind: "root" }, base, base)
    assert.equal(rows[0].id, "order")
    assert.deepEqual(rows.slice(1).map((r) => r.id), SECTION_DEFS.map((d) => d.id))
    assert.equal(rows[1].separator, true)
  })
  test("a la derecha: cambios u oculta", () => {
    const cur = resolve([{ values: { context: { bar: "thin" } }, on: { mcp: false } }])
    const rows = rowsOf({ kind: "root" }, cur, base)
    assert.equal(rows.find((r) => r.id === "context")!.hint, "1 cambio")
    assert.equal(rows.find((r) => r.id === "mcp")!.hint, "oculta")
    assert.equal(rows[0].hint, "cambiado ●")
    assert.equal(rowsOf({ kind: "root" }, base, base)[0].hint, "›")
  })
})

describe("Secciones y orden", () => {
  test("todas salen, también las apagadas, con [✓]/[ ] y la marca de cambio", () => {
    const cur = resolve([{ on: { mcp: false } }])
    const rows = rowsOf({ kind: "order" }, cur, base)
    assert.equal(rows.length, SECTION_DEFS.length)
    const mcp = rows.find((r) => r.id === "mcp")!
    assert.deepEqual([mcp.check, mcp.hint, mcp.changed], [false, "desactivada ●", true])
    assert.equal(rows.find((r) => r.id === "context")!.hint, "")
  })
  test("una apagada de serie lo dice", () => {
    const off = resolve([{ on: { speed: false } }])
    const rows = rowsOf({ kind: "order" }, off, off)
    assert.equal(rows.find((r) => r.id === "speed")!.hint, "desactivada por defecto")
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
    assert.equal(rows.find((r) => r.id === "bar")!.hint, "normal")
  })
  test("valores: el actual con ✓ y el de serie lo indica; la selección empieza en el actual", () => {
    const cur = resolve([{ values: { context: { bar: "thin" } } }])
    const screen = { kind: "value" as const, section: "context", key: "bar" }
    const rows = rowsOf(screen, cur, base)
    assert.deepEqual(rows.map((r) => [r.label, r.hint]), [["normal", "por defecto"], ["fina", "✓"], ["sin barra", ""]])
    assert.equal(initialIndex(screen, rows), 1)
  })
  test("mostrar sección: sí / no", () => {
    const rows = rowsOf({ kind: "value", section: "mcp", key: SHOW }, base, base)
    assert.deepEqual(rows.map((r) => [r.id, r.hint]), [["true", "✓"], ["false", ""]])
  })
})

test("títulos y pies de cada pantalla", () => {
  assert.equal(titleOf({ kind: "root" }), "Ajustes del panel")
  assert.equal(titleOf({ kind: "section", section: "context" }), "Ajustes › Contexto")
  assert.equal(titleOf({ kind: "value", section: "context", key: "bar" }), "Contexto › Barra")
  assert.equal(titleOf({ kind: "value", section: "context", key: SHOW }), "Contexto › Mostrar sección")
  assert.match(footerOf({ kind: "order" }), /shift\+↑↓ mover/)
})
