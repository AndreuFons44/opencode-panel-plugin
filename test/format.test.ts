import { describe, test } from "node:test"
import assert from "node:assert/strict"
import {
  wrapLines,
  ago,
  atTime,
  money,
  clamp,
  clip,
  fit,
  duration,
  levelOf,
  percent,
  plural,
  progress,
  segments,
  share,
  sparkline,
  speed,
  tokens,
  until,
} from "../src/lib/format.ts"

describe("tokens", () => {
  test("números pequeños tal cual", () => {
    assert.equal(tokens(0), "0")
    assert.equal(tokens(undefined), "0")
    assert.equal(tokens(999), "999")
  })
  test("miles con un decimal, sin .0", () => {
    assert.equal(tokens(1234), "1.2k")
    assert.equal(tokens(2000), "2k")
    assert.equal(tokens(150_000), "150k")
  })
  test("millones", () => {
    assert.equal(tokens(2_000_000), "2M")
    assert.equal(tokens(1_500_000), "1.5M")
  })
})

test("percent y clamp", () => {
  assert.equal(percent(42.4), "42%")
  assert.equal(percent(7.53, 1), "7.5%")
  assert.equal(clamp(150), 100)
  assert.equal(clamp(-5), 0)
  assert.equal(clamp(5, 0, 3), 3)
})

describe("ago", () => {
  const now = 1_000_000_000
  test("segundos, minutos, horas y días", () => {
    assert.equal(ago(now - 12_000, now), "12s")
    assert.equal(ago(now - 5 * 60_000, now), "5m")
    assert.equal(ago(now - 3 * 3_600_000, now), "3h")
    assert.equal(ago(now - 2 * 86_400_000, now), "2d")
  })
  test("un momento futuro cuenta como 0s", () => {
    assert.equal(ago(now + 5000, now), "0s")
  })
})

describe("until", () => {
  const now = 1_000_000_000
  test("vacío sin fecha", () => assert.equal(until(undefined, now), ""))
  test("minutos y horas", () => {
    assert.equal(until(now + 42 * 60_000, now), "en 42m")
    assert.equal(until(now + 125 * 60_000, now), "en 2h 05m")
  })
  test("más de un día: día de la semana y hora", () => {
    assert.match(until(now + 3 * 86_400_000, now), /^(dom|lun|mar|mié|jue|vie|sáb) \d\d:\d\d$/)
  })
})

test("duration", () => {
  assert.equal(duration(42), "42s")
  assert.equal(duration(70), "1m 10s")
  assert.equal(duration(2 * 3600 + 5 * 60), "2h 05m")
})

test("speed: un decimal por debajo de 100", () => {
  assert.equal(speed(47.84), "47.8")
  assert.equal(speed(123.4), "123")
})

describe("progress", () => {
  test("llena, medio bloque y vacío suman el ancho", () => {
    const p = progress(55, 10)
    assert.equal(p.full, "█████▌")
    assert.equal(p.full.length + p.empty.length, 10)
  })
  test("0 % y 100 %", () => {
    assert.deepEqual(progress(0, 4), { full: "", empty: "    " })
    assert.deepEqual(progress(100, 4), { full: "████", empty: "" })
  })
  test("fuera de rango se recorta", () => {
    assert.equal(progress(250, 4).full, "████")
  })
})

describe("segments", () => {
  test("reparte el ancho según el valor y deja el resto libre", () => {
    const { parts, free } = segments([{ value: 50 }, { value: 25 }], 100, 20)
    assert.deepEqual(
      parts.map((p) => p.cells),
      [10, 5],
    )
    assert.equal(free, 5)
  })
  test("un segmento pequeño recibe al menos una celda", () => {
    const { parts } = segments([{ value: 1 }], 1000, 20)
    assert.equal(parts[0].cells, 1)
  })
  test("nunca se pasa del ancho", () => {
    const { parts, free } = segments([{ value: 90 }, { value: 90 }], 100, 10)
    assert.equal(
      parts.reduce((s, p) => s + p.cells, 0),
      10,
    )
    assert.equal(free, 0)
  })
  test("sin total no pinta nada", () => {
    assert.deepEqual(segments([{ value: 5 }], 0, 10), { parts: [], free: 10 })
  })
})

test("sparkline", () => {
  assert.equal(sparkline([0, 50, 100]), "▁▄█")
  assert.equal(sparkline([]), "")
})

describe("textos", () => {
  test("clip: corta con … justo al ancho, y deja los cortos igual", () => {
    assert.equal(clip("memoria · memory_search", 10), "memoria ·…")
    assert.equal(clip("memoria · memory_search", 10).length, 10)
    assert.equal(clip("corto", 10), "corto")
    assert.equal(clip("abc", 1), "a…")
  })
  test("plural", () => {
    assert.equal(plural(1, "activa", "activas"), "1 activa")
    assert.equal(plural(0, "activa", "activas"), "0 activas")
    assert.equal(plural(3, "activa", "activas"), "3 activas")
  })
  test("share: un decimal por debajo del 10 %, <0.1% para lo diminuto", () => {
    assert.equal(share(8_100, 1_000_000), "0.8%")
    assert.equal(share(120_000, 1_000_000), "12%")
    assert.equal(share(50, 1_000_000), "<0.1%")
    assert.equal(share(0, 1_000_000), "0.0%")
    assert.equal(share(10, 0), "")
  })
  test("levelOf: verde hasta 60 %, amarillo hasta 85 %, rojo desde ahí", () => {
    assert.equal(levelOf(59.9), "ok")
    assert.equal(levelOf(60), "warn")
    assert.equal(levelOf(84.9), "warn")
    assert.equal(levelOf(85), "crit")
  })
})

describe("fit: que todo quepa en una fila", () => {
  const W = 34
  const long = "Start-Sleep -Seconds 300; Write-Output 'esto es un comando larguísimo'"
  test("con cualquier cosa a la derecha, la fila no pasa del ancho", () => {
    for (const right of ["", "6s", "hace 18s", "59s · cancelada 42s", "1h 2m · cancelada 59m", "×12 usos ✗3"]) {
      for (const lead of ["", "✓ ", "    ■ ", "  └ "]) {
        const row = `${lead}${fit(long, W, lead, right)} ${right}`
        assert.ok(row.length <= W, `${JSON.stringify(row)} (${row.length})`)
      }
    }
  })
  test("lo que ya cabe no se toca", () => {
    assert.equal(fit("General", 34, "✓ ", "hace 24s"), "General")
  })
  test("aunque no quede sitio, deja al menos una letra y …", () => {
    assert.equal(fit("General", 10, "x".repeat(20)), "G…")
  })
})

describe("cambios de unidad sin «1000k» ni «60m»", () => {
  test("tokens: justo antes del millón ya es 1M", () => {
    assert.equal(tokens(999_499), "999k")
    assert.equal(tokens(999_500), "1M")
    assert.equal(tokens(999_999), "1M")
  })
  test("ago: la unidad se elige con el valor redondeado", () => {
    const now = 1_000_000_000
    assert.equal(ago(now - 59 * 60_000 - 40_000, now), "1h")
    assert.equal(ago(now - (23 * 60 + 50) * 60_000, now), "1d")
    assert.equal(ago(now - 59_600, now), "1m")
    assert.equal(ago(now - 29 * 60_000, now), "29m")
  })
})

describe("atTime (reinicio a la hora)", () => {
  const now = new Date(2026, 11, 15, 16, 30).getTime()
  test("hoy: a las HH:MM; mañana: mañana a las…; más allá: el día", () => {
    assert.equal(atTime(new Date(2026, 11, 15, 18, 5).getTime(), now), "a las 18:05")
    assert.equal(atTime(new Date(2026, 11, 16, 9, 0).getTime(), now), "mañana a las 09:00")
    assert.match(atTime(new Date(2026, 11, 18, 9, 0).getTime(), now), /^el \S+ a las 09:00$/)
    // A una semana (el mismo día que hoy), con el número para que no parezca hoy
    assert.match(atTime(new Date(2026, 11, 22, 9, 0).getTime(), now), /^el \S+ 22 a las 09:00$/)
    assert.equal(atTime(undefined, now), "")
  })
})

describe("money (coste)", () => {
  test("dos decimales, sin decimales desde 100 y <$0.01 por debajo de un céntimo", () => {
    assert.equal(money(0.4213), "$0.42")
    assert.equal(money(12.3), "$12.30")
    assert.equal(money(123.4), "$123")
    assert.equal(money(0.004), "<$0.01")
    assert.equal(money(0), "$0.00")
  })
})

describe("wrapLines", () => {
  test("deja igual lo que cabe", () => {
    assert.deepEqual(wrapLines("glob · docs/**/*.md", 30), ["glob · docs/**/*.md"])
    assert.deepEqual(wrapLines("", 30), [])
  })
  test("parte por espacios", () => {
    assert.deepEqual(wrapLines("Mira por qué falla atTime en format.test.ts", 20), [
      "Mira por qué falla",
      "atTime en",
      "format.test.ts",
    ])
  })
  test("sin espacios, parte tras | / , y no a media palabra", () => {
    assert.deepEqual(wrapLines("grep · jobTree|hasJobRows|keepMsOf", 22), ["grep · jobTree|", "hasJobRows|keepMsOf"])
    assert.deepEqual(wrapLines("src/ui/sections/Background.tsx", 16), ["src/ui/sections/", "Background.tsx"])
  })
  test("a media palabra solo si no hay otra", () => {
    assert.deepEqual(wrapLines("abcdefghij", 4), ["abcd", "efgh", "ij"])
  })
  test("primera línea más corta que las demás", () => {
    assert.deepEqual(wrapLines("Revisar los tests de la sección de tareas", 12, 30), [
      "Revisar los",
      "tests de la sección de tareas",
    ])
  })
  test("como mucho max líneas: la última con «…»", () => {
    const l = wrapLines("shell · npm test -- --test-name-pattern=atTime 2>&1 | tail -20", 20, 20, 2)
    assert.equal(l.length, 2)
    assert.ok(l[1]!.endsWith("…") && l[1]!.length <= 20)
    assert.deepEqual(wrapLines("una línea muy larga que no cabe", 10, 10, 1), ["una línea…"])
  })
})
