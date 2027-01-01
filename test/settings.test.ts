import { describe, test } from "node:test"
import assert from "node:assert/strict"
import {
  changes,
  clean,
  defaults,
  labelOf,
  mergeOrder,
  move,
  orderChanged,
  resetLayout,
  resetSection,
  resolve,
  panelIds,
  SECTION_DEFS,
  sectionHint,
  wantsChanges,
  setOn,
  setValue,
  type SectionDef, moveShown } from "../src/lib/settings.ts"

const ids = panelIds()

describe("capas", () => {
  test("sin nada guardado, todo como de serie", () => {
    const r = resolve([])
    assert.deepEqual(r.order, ids)
    assert.equal(r.on.context, true)
    assert.equal(r.values.context.bar, "normal")
    assert.equal(r.values.context.details, "window")
  })
  test("lo guardado manda sobre el archivo, y el archivo sobre lo de serie", () => {
    const file = { values: { context: { bar: "thin", legend: "hidden" } }, on: { mcp: false } }
    const saved = { values: { context: { bar: "hidden" } } }
    const r = resolve([file, saved])
    assert.equal(r.values.context.bar, "hidden")
    assert.equal(r.values.context.legend, "hidden")
    assert.equal(r.on.mcp, false)
  })
})

test("Cambios sin commit viene apagada de serie y se puede encender; Revisión de código, encendida", () => {
  assert.equal(resolve([]).on.changes, false)
  assert.equal(resolve([{ on: { changes: true } }]).on.changes, true)
  assert.equal(resolve([]).on.review, true)
  assert.equal(resolve([]).values.review.bar, "hidden")
})

test("git solo se mira si los cambios se enseñan en el panel o en la barra", () => {
  const bar = { values: { topbar: { changes: "shown" } } }
  assert.equal(wantsChanges(resolve([])), false)
  assert.equal(wantsChanges(resolve([{ on: { changes: true } }])), true)
  assert.equal(wantsChanges(resolve([bar])), true)
  assert.equal(wantsChanges(resolve([{ values: { topbar: { changes: "line" } } }])), true)
  assert.equal(wantsChanges(resolve([{ ...bar, on: { topbar: false } }])), false)
})

describe("clean: lo leído de fuera", () => {
  test("se queda solo con secciones, opciones y valores que existen", () => {
    const c = clean({
      order: ["todos", "rara", "todos", 7, "model"],
      on: { mcp: false, rara: true, tools: "no" },
      values: { context: { bar: "thin", details: "inventado", vieja: "x" }, rara: { a: "b" } },
    })
    assert.deepEqual(c, { order: ["todos", "model"], on: { mcp: false }, values: { context: { bar: "thin" } } })
  })
  test("cualquier cosa que no sea un objeto da vacío", () => {
    for (const raw of [undefined, null, 3, "x", []]) assert.deepEqual(clean(raw), {})
  })
})

describe("orden", () => {
  const def = ["a", "b", "c", "d"]
  test("el elegido se respeta", () => {
    assert.deepEqual(mergeOrder(def, ["d", "c", "b", "a"]), ["d", "c", "b", "a"])
  })
  test("una sección nueva entra en su sitio de serie, sin desordenar lo elegido", () => {
    assert.deepEqual(mergeOrder(def, ["c", "a", "d"]), ["c", "a", "b", "d"])
    assert.deepEqual(mergeOrder(def, ["d", "c", "b"]), ["a", "d", "c", "b"])
  })
  test("mover arriba y abajo, sin salirse de la lista", () => {
    const r = resolve([])
    const s = move({}, r, "todos", -1)
    const r2 = resolve([s])
    assert.deepEqual(r2.order.slice(-2), ["todos", "background"])
    assert.deepEqual(move({}, r, "model", -1), {})
    assert.deepEqual(move({}, r, "todos", 1), {})
    assert.equal(orderChanged(r2, r), true)
  })
})

describe("cambios", () => {
  const base = resolve([])
  test("volver al valor de partida deja de guardarlo", () => {
    let s = setValue({}, base, "context", "bar", "thin")
    assert.deepEqual(s.values, { context: { bar: "thin" } })
    s = setValue(s, base, "context", "bar", "normal")
    assert.deepEqual(s.values, {})
  })
  test("apagar y volver a encender", () => {
    let s = setOn({}, base, "mcp", false)
    assert.deepEqual(s.on, { mcp: false })
    s = setOn(s, base, "mcp", true)
    assert.deepEqual(s.on, {})
  })
  test("restablecer una sección no toca las demás ni el orden", () => {
    const s0 = move(setValue(setOn({}, base, "mcp", false), base, "context", "bar", "thin"), base, "todos", -1)
    const s = resetSection(s0, "context")
    assert.equal(resolve([s]).values.context.bar, "normal")
    assert.equal(resolve([s]).on.mcp, false)
    assert.ok(s.order)
  })
  test("restablecer la disposición deja las opciones", () => {
    const s = resetLayout({ order: ["todos"], on: { mcp: false }, values: { context: { bar: "thin" } } })
    assert.deepEqual(s, { values: { context: { bar: "thin" } } })
  })
})

describe("textos del menú", () => {
  const base = resolve([])
  test("cuántos cambios lleva cada sección", () => {
    const cur = resolve([{ values: { context: { bar: "thin", details: "toggle" } } }])
    assert.equal(changes(cur, base, "context"), 2)
    assert.equal(sectionHint(cur, base, "context"), "2 cambios")
    assert.equal(sectionHint(base, base, "context"), "")
    assert.equal(sectionHint(resolve([{ on: { mcp: false } }]), base, "mcp"), "oculta")
  })
  test("nombre visible de cada valor", () => {
    const bar = SECTION_DEFS.find((d) => d.id === "context")!.options.find((o) => o.key === "bar")!
    assert.equal(labelOf(bar, "thin"), "fina")
    assert.equal(labelOf(bar, "hidden"), "sin barra")
  })
  test("una sección apagada de serie sale apagada, y se puede encender", () => {
    const defs: SectionDef[] = [
      { id: "a", title: "A", on: true, options: [] },
      { id: "b", title: "B", on: false, options: [] },
    ]
    assert.equal(defaults(defs).on.b, false)
    assert.equal(resolve([{ on: { b: true } }], defs).on.b, true)
  })
  test("cada opción tiene valor de serie válido y un nombre por valor", () => {
    for (const d of SECTION_DEFS)
      for (const o of d.options) {
        assert.ok(o.values.includes(o.default), `${d.id}.${o.key}`)
        assert.equal(o.labels.length, o.values.length, `${d.id}.${o.key}`)
      }
  })
})

describe("la barra de conversación (no es una sección del panel)", () => {
  test("no entra en el orden aunque venga en lo guardado, pero se puede encender y apagar", () => {
    const r = resolve([{ order: ["topbar", "todos", "model"], on: { topbar: false } }])
    assert.ok(!r.order.includes("topbar"))
    assert.deepEqual(r.order.slice(0, 2), ["todos", "model"])
    assert.equal(r.on.topbar, false)
  })
  test("restablecer la disposición no toca la barra", () => {
    assert.deepEqual(resetLayout({ on: { topbar: false, mcp: false }, order: ["todos"] }), { values: undefined, on: { topbar: false } })
  })
  test("de serie encendida, fondo al trabajar y todo a la vista", () => {
    const r = resolve([])
    assert.equal(r.on.topbar, true)
    assert.deepEqual(r.values.topbar, { home: "shown", background: "working", mode: "hidden", modeNotice: "tab", repeated: "hidden", provider: "shown", effort: "shown", limit: "shown", changes: "hidden", done: "time" })
    // Un valor de una versión anterior que ya no existe vuelve al de serie
    assert.equal(resolve([{ values: { topbar: { done: "shown" } } }]).values.topbar.done, "time")
  })
})

test("mover desde la tarjeta salta las secciones que no se ven", () => {
  const cur = resolve([])
  const [a, b, c, d] = cur.order as [string, string, string, string]
  const shown = (id: string) => id !== b
  assert.deepEqual(moveShown({}, cur, a, 1, shown).order!.slice(0, 4), [b, c, a, d])
  assert.deepEqual(moveShown({}, cur, c, -1, shown).order!.slice(0, 4), [c, a, b, d])
  // La primera que se ve no puede subir más
  assert.deepEqual(moveShown({}, cur, a, -1, shown), {})
  assert.deepEqual(moveShown({}, cur, c, 1, (id) => id === a), {})
})
