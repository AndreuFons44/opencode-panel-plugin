import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { fresh, latestByWindow, paceOf, rateLimitIn, splitWindows, toWindow, windowBarPct, windowKeyOf, windowText } from "../src/lib/limits.ts"

describe("rateLimitIn", () => {
  test("encuentra el límite en cualquiera de los sitios donde lo guarda el proveedor", () => {
    const info = { rateLimitType: "five_hour" }
    assert.equal(rateLimitIn({ rateLimit: info }), info)
    assert.equal(rateLimitIn({ rate_limit_info: info }), info)
    assert.equal(rateLimitIn({ claude: { rateLimit: info } }), info)
  })
  test("sin datos devuelve undefined", () => {
    assert.equal(rateLimitIn(undefined), undefined)
    assert.equal(rateLimitIn({ otro: 1 }), undefined)
    assert.equal(rateLimitIn([1, 2]), undefined)
  })
})

test("windowKeyOf: los semanales de cada modelo cuentan como semanal", () => {
  assert.equal(windowKeyOf({ rateLimitType: "five_hour" }), "five_hour")
  assert.equal(windowKeyOf({ rateLimitType: "seven_day" }), "seven_day")
  assert.equal(windowKeyOf({ rateLimitType: "seven_day_opus" }), "seven_day")
  assert.equal(windowKeyOf({ rateLimitType: "otra" }), undefined)
})

describe("toWindow", () => {
  const now = Date.UTC(2026, 11, 11, 12)
  test("utilización 0–1 y 0–100, y reinicio en segundos o milisegundos", () => {
    const a = toWindow({ utilization: 0.45, resetsAt: now / 1000 + 3600 }, now)
    assert.equal(Math.round(a!.pct!), 45)
    assert.equal(a!.resetsAt, now + 3_600_000)
    const b = toWindow({ utilization: 45, resetsAt: now + 3_600_000 }, now)
    assert.equal(b!.pct, 45)
    assert.equal(b!.resetsAt, now + 3_600_000)
  })
  test("estado: rechazado, aviso y uso extra", () => {
    const w = toWindow({ status: "rejected", isUsingOverage: true }, now)!
    assert.equal(w.rejected, true)
    assert.equal(w.overage, true)
    assert.equal(toWindow({ status: "allowed_warning" }, now)!.warning, true)
  })
  test("si la ventana ya se reinició, vuelve a cero", () => {
    const w = toWindow({ utilization: 0.9, resetsAt: now - 1000, status: "rejected" }, now)!
    assert.equal(w.pct, 0)
    assert.equal(w.rejected, false)
    assert.equal(w.resetsAt, undefined)
  })
  test("sin utilización, pct queda sin definir", () => {
    assert.equal(toWindow({ status: "allowed" }, now)!.pct, undefined)
  })
})

describe("splitWindows y latestByWindow", () => {
  const unified = {
    at: 2000,
    info: {
      isUsingOverage: false,
      unifiedWindows: {
        five_hour: { utilization: 0.45, resetsAt: 9_999_999_999, status: "allowed" },
        seven_day: { utilization: 0.12, resetsAt: 9_999_999_999, status: "allowed" },
      },
    },
  }
  test("unifiedWindows se separa en una muestra por ventana", () => {
    const out = splitWindows(unified)
    assert.deepEqual(
      out.map((s) => [s.info.rateLimitType, s.info.utilization]),
      [
        ["five_hour", 0.45],
        ["seven_day", 0.12],
      ],
    )
  })
  test("una muestra normal se queda igual", () => {
    const s = { at: 1, info: { rateLimitType: "five_hour" } }
    assert.deepEqual(splitWindows(s), [s])
  })
  test("se queda con la más reciente de cada ventana", () => {
    const old = { at: 1000, info: { rateLimitType: "five_hour", utilization: 0.1 } }
    const latest = latestByWindow([old, unified])
    assert.equal(latest.five_hour!.info.utilization, 0.45)
    assert.equal(latest.seven_day!.info.utilization, 0.12)
  })
  test("ignora las ventanas desconocidas", () => {
    assert.deepEqual(latestByWindow([{ at: 1, info: { rateLimitType: "rara" } }]), {})
  })
})

test("texto y barra de cada ventana", () => {
  const base = { rejected: false, warning: false, overage: false }
  assert.equal(windowText(undefined), "—")
  assert.equal(windowText({ ...base, pct: 45 }), "45%")
  assert.equal(windowText({ ...base }), "ok")
  assert.equal(windowText({ ...base, pct: 98, rejected: true }), "tope alcanzado")
  assert.equal(windowBarPct({ ...base, pct: 98, rejected: true }), 100)
  assert.equal(windowBarPct({ ...base, pct: 45 }), 45)
  assert.equal(windowBarPct({ ...base }), 0)
})

describe("fresh: la ventana vista ahora", () => {
  const w = { pct: 24, resetsAt: 2_000, rejected: false, warning: true, overage: false }
  test("antes del reinicio, igual", () => assert.deepEqual(fresh(w, 1_999), w))
  test("pasado el reinicio sin datos nuevos, a cero y sin hora", () =>
    assert.deepEqual(fresh(w, 2_000), { pct: 0, resetsAt: undefined, rejected: false, warning: false, overage: false }))
  test("sin ventana o sin hora de reinicio, igual", () => {
    assert.equal(fresh(undefined, 5), undefined)
    assert.deepEqual(fresh({ ...w, resetsAt: undefined }, 9_999), { ...w, resetsAt: undefined })
  })
})

test("con el límite semanal general y el de un modelo a la vez, vale el general", () => {
  const unified = (w: Record<string, unknown>) => ({ at: 1, info: { unifiedWindows: w } })
  const [all, opus] = [{ utilization: 0.8 }, { utilization: 0.1 }]
  assert.equal(latestByWindow([unified({ seven_day: all, seven_day_opus: opus })]).seven_day!.info.utilization, 0.8)
  assert.equal(latestByWindow([unified({ seven_day_opus: opus, seven_day: all })]).seven_day!.info.utilization, 0.8)
})

describe("aviso de ritmo", () => {
  const H = 3_600_000
  const now = Date.UTC(2026, 11, 11, 12)
  // A 2 h del reinicio de una ventana de 5 h: han pasado 3
  const w = (pct: number, more = {}) => ({ pct, resetsAt: now + 2 * H, at: now, rejected: false, warning: false, overage: false, ...more })
  test("no llega: cuándo se agota", () => {
    const p = paceOf(w(75), 5 * H, now)!
    assert.equal(p.out, now + H)
  })
  test("llega al reinicio", () => {
    assert.deepEqual(paceOf(w(60), 5 * H, now), {})
    assert.deepEqual(paceOf(w(20), 5 * H, now), {})
  })
  test("no se sabe: recién empezada, casi sin gastar, al tope o sin datos", () => {
    assert.equal(paceOf(w(20, { resetsAt: now + 4.8 * H }), 5 * H, now), undefined)
    assert.equal(paceOf(w(2), 5 * H, now), undefined)
    assert.equal(paceOf(w(100), 5 * H, now), undefined)
    assert.equal(paceOf(w(80, { rejected: true }), 5 * H, now), undefined)
    assert.equal(paceOf(w(80, { at: undefined }), 5 * H, now), undefined)
    assert.equal(paceOf(undefined, 5 * H, now), undefined)
  })
  test("cuenta desde que llegó el dato; si la hora ya ha pasado, no dice nada", () => {
    assert.equal(paceOf(w(75), 5 * H, now + H / 2)!.out, now + H)
    assert.equal(paceOf(w(75), 5 * H, now + 1.5 * H), undefined)
  })
})
