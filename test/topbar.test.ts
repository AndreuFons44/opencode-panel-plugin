import { describe, test } from "node:test"
import assert from "node:assert/strict"
import {
  barColors,
  DONE_MS,
  fitPieces,
  leftPieces,
  mixHex,
  rightPieces,
  topbarState,
  type Piece,
  type TopbarInput,
  type TopbarOptions,
} from "../src/lib/topbar.ts"

const all: TopbarOptions = { provider: true, effort: true, limit: true, minibar: true, done: true }
const idle: TopbarInput = {
  running: false,
  modelName: "Sonnet 5",
  providerName: "Claude Agent",
  effort: "alto",
  used: 25_300,
  limit: 1_000_000,
  five: 30,
  turn: { start: 0, end: 34_000, generated: 2100, genSecs: 25 },
}
const text = (ps: readonly Piece[]) => ps.map((p) => p.text).join("")

describe("estado", () => {
  test("trabajando mientras corre; listo unos segundos al acabar; luego reposo", () => {
    assert.equal(topbarState({ ...idle, running: true }, 40_000, all), "running")
    assert.equal(topbarState(idle, 34_000 + 1000, all), "done")
    assert.equal(topbarState(idle, 34_000 + DONE_MS + 1, all), "idle")
    assert.equal(topbarState(idle, 35_000, { done: false }), "idle")
  })
})

describe("textos", () => {
  test("reposo: modelo · proveedor · esfuerzo; derecha: minibarra, contexto y 5 h", () => {
    assert.equal(text(leftPieces(idle, all, "idle", 0)), "● Sonnet 5 · Claude Agent · alto")
    const right = rightPieces(idle, all)
    assert.equal(right[0].tone, "bar")
    assert.match(text(right), /25\.3k\/1M · 3%  5h 30%$/)
  })
  test("trabajando: tiempo, herramienta y tok/s", () => {
    const run = { ...idle, running: true, tool: "shell", turn: { start: 10_000, generated: 840, genSecs: 10 } }
    assert.equal(text(leftPieces(run, all, "running", 22_000)), "◉ Sonnet 5 trabajando 12s · shell · 84.0 tok/s")
  })
  test("al acabar: ✓ listo en y tokens", () => {
    assert.equal(text(leftPieces(idle, all, "done", 35_000)), "✓ Sonnet 5 listo en 34s · 2.1k tokens")
  })
  test("las opciones quitan cada dato", () => {
    const none = { provider: false, effort: false, limit: false, minibar: false, done: true }
    assert.equal(text(leftPieces(idle, none, "idle", 0)), "● Sonnet 5")
    assert.equal(text(rightPieces(idle, none)), "25.3k/1M · 3%")
  })
  test("sin límite de 5 h (otro proveedor) no sale", () => {
    assert.doesNotMatch(text(rightPieces({ ...idle, five: undefined }, all)), /5h/)
  })
})

describe("recorte por ancho", () => {
  test("si cabe, todo", () => {
    const { left, right } = fitPieces(leftPieces(idle, all, "idle", 0), rightPieces(idle, all), 120)
    assert.equal(text(left), "● Sonnet 5 · Claude Agent · alto")
    assert.equal(right.length, 4)
  })
  test("primero se va el esfuerzo, luego el proveedor, luego la minibarra y el 5 h", () => {
    const l = leftPieces(idle, all, "idle", 0)
    const r = rightPieces(idle, all)
    const total = text(l).length + text(r).length + 2
    assert.doesNotMatch(text(fitPieces(l, r, total - 1).left), /alto/)
    assert.match(text(fitPieces(l, r, total - 1).left), /Claude Agent/)
    const narrow = fitPieces(l, r, 30)
    assert.equal(text(narrow.left), "● Sonnet 5")
    assert.ok(!narrow.right.some((p) => p.tone === "bar"))
  })
  test("muy estrecho: se recorta el nombre con …", () => {
    const { left } = fitPieces(leftPieces(idle, all, "idle", 0), rightPieces(idle, all), 20)
    assert.match(text(left), /…$/)
  })
})

describe("colores", () => {
  test("mixHex", () => {
    assert.equal(mixHex("#000000", "#ffffff", 0.5), "#808080")
    assert.equal(mixHex("#D97757", "#000000", 0), "#d97757")
  })
  test("al trabajar: fondo de marca solo trabajando; siempre: también en reposo; nunca: sin fondo", () => {
    assert.equal(barColors("#D97757", "working", "idle").bg, undefined)
    assert.ok(barColors("#D97757", "working", "running").bg)
    assert.ok(barColors("#D97757", "always", "idle").bg)
    assert.notEqual(barColors("#D97757", "always", "idle").bg, barColors("#D97757", "always", "running").bg)
    assert.equal(barColors("#D97757", "never", "running").bg, undefined)
    assert.equal(barColors(undefined, "always", "running").bg, undefined)
  })
})
