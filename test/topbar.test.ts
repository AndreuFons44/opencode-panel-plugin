import { describe, test } from "node:test"
import assert from "node:assert/strict"
import {
  barColors,
  DONE_MS,
  fitPieces,
  leftPieces,
  hexOfInts,
  isOpencodeUsage,
  modeNoticeText,
  MODE_SETTLE_MS,
  modeChanged,
  rightPieces,
  topbarState,
  type Piece,
  type TopbarInput,
  type TopbarOptions,
} from "../src/lib/topbar.ts"
import { mixHex } from "../src/lib/contrast.ts"

const all: TopbarOptions = { provider: true, effort: true, limit: true, done: true }
const idle: TopbarInput = {
  running: false,
  modelName: "Sonnet 5",
  providerName: "Claude Agent",
  effort: "alto",
  used: 25_300,
  limit: 1_000_000,
  five: 30,
  turn: { start: 0, end: 34_000, written: 2100, generated: 1800, genSecs: 25 },
}
const text = (ps: readonly Piece[]) => ps.map((p) => p.text).join("")

describe("estado", () => {
  test("un turno interrumpido no está listo", () => {
    assert.equal(topbarState({ ...idle, turn: { ...idle.turn!, cut: true } }, 34_500, all), "idle")
  })
  test("trabajando mientras corre; listo unos segundos al acabar; luego reposo", () => {
    assert.equal(topbarState({ ...idle, running: true }, 40_000, all), "running")
    assert.equal(topbarState(idle, 34_000 + 1000, all), "done")
    assert.equal(topbarState(idle, 34_000 + DONE_MS + 1, all), "idle")
    assert.equal(topbarState(idle, 35_000, { done: false }), "idle")
  })
})

describe("textos", () => {
  test("reposo: modelo · proveedor · esfuerzo; derecha: contexto y 5 h", () => {
    assert.equal(text(leftPieces(idle, all, "idle", 0)), "● Sonnet 5 · Claude Agent · alto")
    const right = rightPieces(idle, all)
    assert.equal(text(right), "25.3k/1M · 3%  5h 30%")
  })
  test("trabajando: tiempo, herramienta y tok/s", () => {
    const run = { ...idle, running: true, tool: "shell", turn: { start: 10_000, written: 900, generated: 840, genSecs: 10 } }
    assert.equal(text(leftPieces(run, all, "running", 22_000)), "◉ Sonnet 5 trabajando 12s · shell · 84.0 tok/s")
  })
  test("al acabar: ✓ listo en y tokens", () => {
    // De serie solo el tiempo; si se elige, la velocidad como el pie del chat (1800 tokens en 25 s) o el total
    assert.equal(text(leftPieces(idle, all, "done", 35_000)), "✓ Sonnet 5 listo en 34s")
    assert.equal(text(leftPieces(idle, { ...all, doneShows: "speed" }, "done", 35_000)), "✓ Sonnet 5 listo en 34s · 72.0 tok/s")
    assert.equal(text(leftPieces(idle, { ...all, doneShows: "tokens" }, "done", 35_000)), "✓ Sonnet 5 listo en 34s · 2.1k tokens")
  })
  test("las opciones quitan cada dato", () => {
    const none = { provider: false, effort: false, limit: false, done: true }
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
    assert.equal(right.length, 3)
  })
  test("primero se va el esfuerzo, luego el proveedor, luego el 5 h", () => {
    const l = leftPieces(idle, all, "idle", 0)
    const r = rightPieces(idle, all)
    const total = text(l).length + text(r).length + 2
    assert.doesNotMatch(text(fitPieces(l, r, total - 1).left), /alto/)
    assert.match(text(fitPieces(l, r, total - 1).left), /Claude Agent/)
    const narrow = fitPieces(l, r, 30)
    assert.equal(text(narrow.left), "● Sonnet 5")
    assert.doesNotMatch(text(narrow.right), /5h/)
  })
  test("los cambios sin commit van delante del consumo, y se quitan antes que el 5 h", () => {
    const l = leftPieces(idle, all, "idle", 0)
    const r = rightPieces({ ...idle, changes: { additions: 6, deletions: 2 } }, all)
    assert.equal(text(r), "+6 −2  " + text(rightPieces(idle, all)))
    assert.deepEqual(r.slice(0, 2).map((p) => p.tone), ["added", "removed"])
    const narrow = text(fitPieces(l, r, 38).right)
    assert.doesNotMatch(narrow, /\+6/)
    assert.match(narrow, /5h/)
    assert.match(text(rightPieces({ ...idle, limit: 0, changes: { additions: 6, deletions: 0 } }, all)), /^\+6  /)
  })
  test("muy estrecho: se recorta el nombre con …", () => {
    const { left } = fitPieces(leftPieces(idle, all, "idle", 0), rightPieces(idle, all), 20)
    assert.match(text(left), /…$/)
  })
})

test("reconoce el consumo que pinta opencode debajo del cuadro", () => {
  assert.ok(isOpencodeUsage("26.0K (3%)"))
  assert.ok(isOpencodeUsage("812 (0%)"))
  assert.ok(isOpencodeUsage("1.2M (85%)"))
  assert.ok(isOpencodeUsage("14.4K (7%) · 94% cache"))
  assert.ok(!isOpencodeUsage("ctrl+p commands"))
  assert.ok(!isOpencodeUsage("compacta al llegar a 850k (85%)"))
})

describe("modo", () => {
  test("delante del modelo, y se puede quitar", () => {
    assert.equal(text(leftPieces({ ...idle, mode: "Plan" }, all, "idle", 0)), "● Plan · Sonnet 5 · Claude Agent · alto")
    assert.equal(text(leftPieces({ ...idle, mode: "Plan" }, { ...all, mode: false }, "idle", 0)), "● Sonnet 5 · Claude Agent · alto")
    assert.equal(text(leftPieces(idle, all, "idle", 0)), "● Sonnet 5 · Claude Agent · alto")
  })
  test("es lo último que se quita si no cabe", () => {
    const l = leftPieces({ ...idle, mode: "Plan" }, all, "idle", 0)
    assert.equal(text(fitPieces(l, rightPieces(idle, all), 34).left), "● Plan · Sonnet 5")
  })
  test("texto del aviso según el estilo", () => {
    assert.equal(modeNoticeText("label", "Plan"), "Modo Plan")
    assert.equal(modeNoticeText("tab", "Plan"), " Plan ")
    assert.equal(modeNoticeText("flash", "Plan"), "◆ Modo Plan")
    assert.equal(hexOfInts([118, 153, 254, 255]), "#7699fe")
  })
  test("el aviso solo sale cuando lo cambia el usuario", () => {
    const late = MODE_SETTLE_MS + 1
    assert.ok(modeChanged({ mode: "Build", sessionID: "a" }, { mode: "Plan", sessionID: "a" }, late))
    assert.ok(!modeChanged(undefined, { mode: "Plan", sessionID: "a" }, late), "primera lectura")
    assert.ok(!modeChanged({ mode: "Build", sessionID: "a" }, { mode: "Plan", sessionID: "a" }, 500), "opencode aún cargando")
    assert.ok(!modeChanged({ mode: "Build", sessionID: "a" }, { mode: "Plan", sessionID: "b" }, late), "otra conversación")
    assert.ok(!modeChanged({ mode: "Plan", sessionID: "a" }, { mode: "Plan", sessionID: "a" }, late), "sin cambio")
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
    // «Siempre»: el color del proveedor también en reposo
    assert.equal(barColors("#D97757", "always", "idle").bg, "#D97757")
    assert.equal(barColors("#D97757", "never", "running").bg, undefined)
    assert.equal(barColors(undefined, "always", "running").bg, undefined)
  })
  test("trabajando: el color exacto del proveedor (el de la cabecera) y texto que se lea encima", () => {
    const claude = barColors("#D97757", "working", "running")
    assert.equal(claude.bg, "#D97757")
    assert.equal(claude.solid, true)
    assert.equal(barColors("#F2F2F2", "working", "running").name, "#141414")
    assert.equal(barColors("#1A1A6E", "working", "running").name, "#FFFFFF")
  })
})
