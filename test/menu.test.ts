import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { cardTop, choicesOf, cycle, footerOf, itemsOf, menuWidths, RESET, rowsOf, SHOW, totalChanges } from "../src/lib/menu.ts"
import { panelIds, resolve, SECTION_DEFS } from "../src/lib/settings.ts"

const base = resolve([])

describe("La lista de la izquierda", () => {
  test("Panel: General y la barra; Secciones: las del panel, en su orden", () => {
    const list = itemsOf(base, base)
    assert.deepEqual(list.filter((i) => i.group === "Panel").map((i) => [i.id, i.on, i.moves]), [["general", undefined, false], ["topbar", true, false]])
    assert.deepEqual(list.filter((i) => i.group === "Secciones").map((i) => i.id), panelIds())
    assert.ok(list.filter((i) => i.group === "Secciones").every((i) => i.moves))
  })
  test("cuántos cambios tiene cada una; estar oculta no cuenta, ya se ve", () => {
    const cur = resolve([{ values: { context: { bar: "thin" } }, on: { mcp: false } }])
    const list = itemsOf(cur, base)
    assert.equal(list.find((i) => i.id === "context")!.changes, 1)
    assert.deepEqual([list.find((i) => i.id === "mcp")!.on, list.find((i) => i.id === "mcp")!.changes], [false, 0])
    assert.equal(list.find((i) => i.id === "tools")!.changes, 0)
  })
})

describe("Las opciones de la derecha", () => {
  test("Contexto: mostrar sección y sus opciones con el valor actual", () => {
    const rows = rowsOf("context", resolve([{ values: { context: { details: "toggle" } } }]), base)
    assert.deepEqual([rows[0].id, rows[0].label, rows[0].hint], [SHOW, "Mostrar sección", "sí"])
    const det = rows.find((r) => r.id === "details")!
    assert.deepEqual([det.hint, det.changed], ["desplegable", true])
    assert.deepEqual(rows.filter((r) => r.changed).map((r) => r.id), ["details"])
    assert.equal(rowsOf("topbar", base, base)[0].label, "Mostrar barra")
    assert.deepEqual(rowsOf("nada", base, base), [])
  })
  test("General: no se puede ocultar, y acaba en Restablecer todo con cuántos cambios hay", () => {
    const rows = rowsOf("general", base, base)
    assert.ok(!rows.some((r) => r.id === SHOW))
    assert.deepEqual([rows.at(-1)!.id, rows.at(-1)!.hint, rows.at(-1)!.changed], [RESET, "sin cambios", false])
    const cur = resolve([{ values: { context: { bar: "thin" } }, on: { mcp: false }, order: ["todos", "model"] }])
    assert.equal(totalChanges(cur, base), 3)
    assert.equal(rowsOf("general", cur, base).at(-1)!.hint, "3 cambios")
  })
  test("las teclas que se anuncian son las que valen", () => {
    const list = itemsOf(base, base)
    assert.match(footerOf(list.find((i) => i.id === "context"), false), /ver\/ocultar.*ordenar/)
    assert.doesNotMatch(footerOf(list.find((i) => i.id === "topbar"), false), /ordenar/)
    assert.doesNotMatch(footerOf(list.find((i) => i.id === "general"), false), /ocultar/)
    assert.match(footerOf(list[0], true), /←→ cambiar/)
    assert.doesNotMatch(footerOf(list.find((i) => i.id === "context"), false, true), /ocultar|ordenar/)
  })
  test("las columnas caben en la terminal, y si es estrecha se ve una cada vez", () => {
    for (const cols of [300, 120, 90, 80, 60, 30]) {
      const w = menuWidths(cols)
      assert.ok((w.split ? w.list + w.options + 4 : w.list) <= Math.max(20, cols - 6), String(cols))
    }
    assert.equal(menuWidths(120).split, true)
    assert.equal(menuWidths(60).split, false)
  })
})

describe("Cabeceras de grupo", () => {
  test("Contexto: Sección, Aspecto, Contenido", () => {
    const rows = rowsOf("context", base, base)
    assert.deepEqual([...new Set(rows.map((r) => r.group))], ["Sección", "Aspecto", "Contenido"])
  })
  test("también con pocas opciones", () => {
    const rows = rowsOf("limits", base, base)
    assert.deepEqual([...new Set(rows.map((r) => r.group))], ["Sección", "Aspecto", "Contenido"])
  })
  test("las mismas en todas las secciones, cada una una vez y en el mismo orden", () => {
    for (const d of SECTION_DEFS) {
      const heads = d.options.map((o) => o.group).filter((g, i, all) => g !== all[i - 1])
      const known = d.extra ? ["General", "Aspecto", "Contenido", "Avisos", "Ajustes rápidos"] : ["Aspecto", "Contenido", "Al acabar"]
      assert.deepEqual(heads, known.filter((g) => heads.includes(g)), d.id)
    }
  })
  test("ninguna opción se llama como su cabecera", () => {
    for (const d of SECTION_DEFS) for (const o of d.options) assert.notEqual(o.title, o.group, `${d.id}/${o.key}`)
  })
})

describe("Buscador", () => {
  const found = (q: string) => itemsOf(base, base, q).map((i) => i.id)
  const keys = (id: string, q: string) => rowsOf(id, base, base, q).map((r) => r.id)
  test("sin texto sale todo", () => {
    assert.deepEqual(itemsOf(base, base, "  "), itemsOf(base, base))
    assert.deepEqual(rowsOf("context", base, base, " "), rowsOf("context", base, base))
  })
  test("deja las secciones con alguna opción que coincide, y de ellas solo esas opciones", () => {
    const ids = found("barra de uso")
    assert.ok(ids.includes("context") && ids.includes("limits") && !ids.includes("speed"))
    assert.deepEqual(keys("context", "barra de uso"), ["bar"])
    assert.deepEqual(keys("context", "libre"), ["free"])
  })
  test("el nombre de la sección la deja entera, aunque no tenga opciones", () => {
    assert.deepEqual(keys("context", "contexto"), rowsOf("context", base, base).map((r) => r.id))
    assert.ok(found("skills").includes("skills"))
  })
  test("sin acentos y por palabras; también por el nombre de los valores", () => {
    assert.ok(keys("context", "compactacion").includes("note"))
    assert.ok(keys("context", "desplegable").includes("details"))
    assert.ok(["context", "limits", "todos"].every((id) => found("barra fina").includes(id)))
    assert.ok(keys("general", "restablecer").includes(RESET))
    assert.deepEqual(found("zzz"), [])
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
      assert.deepEqual(choicesOf(id, "bar", base).map((c) => c.label), ["gruesa", "mediana", "fina", "oculta"])
      assert.equal(base.values[id].bar, "normal")
    }
  })
  test("MCP: uso con veces y funciones de serie; se puede dejar solo el estado", () => {
    assert.equal(base.values.mcp.usage, "detail")
    assert.deepEqual(choicesOf("mcp", "usage", base).map((c) => c.label), ["veces y funciones", "solo veces", "oculto"])
  })
})
