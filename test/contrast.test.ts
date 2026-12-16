import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { contrast, isLight, luminance, mixHex, readable } from "../src/lib/contrast.ts"
import { barColors } from "../src/lib/topbar.ts"
import { BRANDS } from "../src/lib/brands.ts"
import { readFileSync } from "node:fs"

// Los colores fijos del panel (ui/style.ts no se puede importar aquí: lleva tipos de opencode)
const STYLE = readFileSync(new URL("../src/ui/style.ts", import.meta.url), "utf8")
const PANEL_COLORS = [...new Set([...STYLE.matchAll(/^\s+\w+: "(#[0-9A-Fa-f]{6})",$/gm)].map((m) => m[1]!))]

const WHITE = "#FFFFFF"
const BLACK = "#000000"
const LIGHT = { bg: "#FAFAFA", fg: "#1E1E1E" }
const DARK = { bg: "#0C0C0C", fg: "#CCCCCC" }

describe("contraste", () => {
  test("luminancia y contraste WCAG", () => {
    assert.equal(luminance(BLACK), 0)
    assert.equal(luminance(WHITE), 1)
    assert.equal(Math.round(contrast(BLACK, WHITE)), 21)
    assert.equal(contrast("#123456", "#123456"), 1)
    assert.ok(isLight("#FAFAFA") && !isLight("#1A1B26"))
  })
  test("mixHex", () => {
    assert.equal(mixHex(BLACK, WHITE, 0), "#000000")
    assert.equal(mixHex(BLACK, WHITE, 1), "#ffffff")
  })
  test("un color que ya se lee no cambia", () => {
    assert.equal(readable("#9ECE6A", DARK.bg, DARK.fg), "#9ECE6A")
  })
  test("un pastel sobre blanco se oscurece hasta leerse", () => {
    const c = readable("#9ECE6A", LIGHT.bg, LIGHT.fg)
    assert.notEqual(c, "#9ECE6A")
    assert.ok(contrast(c, LIGHT.bg) >= 3)
  })
  test("lee los colores del panel", () => assert.ok(PANEL_COLORS.length > 10))
  test("en un tema oscuro, todos los colores del panel se quedan como están", () => {
    for (const c of PANEL_COLORS.filter((c) => c !== "#6B7280"))
      assert.equal(readable(c, DARK.bg, DARK.fg), c, c)
  })
  test("en un tema claro, todos los colores del panel y de las marcas se leen", () => {
    for (const c of [...PANEL_COLORS, ...BRANDS.map((b) => b.color)])
      assert.ok(contrast(readable(c, LIGHT.bg, LIGHT.fg), LIGHT.bg) >= 3, c)
  })
})

describe("barra de conversación", () => {
  test("con «siempre», el color exacto del proveedor en cualquier tema", () => {
    assert.equal(barColors("#D97757", "always", "idle", LIGHT).bg, "#D97757")
    assert.equal(barColors("#D97757", "always", "idle", DARK).bg, "#D97757")
  })
  test("al trabajar, en reposo sin fondo propio (el del cuadro de texto)", () => {
    assert.equal(barColors("#D97757", "working", "idle", LIGHT).bg, undefined)
  })
  test("sin fondo, el color de la marca va en el texto y se lee", () => {
    const c = barColors("#E5E5E5", "never", "idle", LIGHT)
    assert.ok(contrast(c.accent!, LIGHT.bg) >= 3)
  })
  test("trabajando, el color exacto de la marca en cualquier tema", () => {
    assert.equal(barColors("#D97757", "working", "running", LIGHT).bg, "#D97757")
  })
})
