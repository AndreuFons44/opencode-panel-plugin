import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { extraOf, fresh, latestByWindow, rateLimitIn, splitWindows, toWindow, windowKeyOf, windowText } from "../src/lib/limits.ts"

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

test("texto de cada ventana", () => {
  const base = { rejected: false, warning: false, overage: false }
  assert.equal(windowText(undefined), "—")
  assert.equal(windowText({ ...base, pct: 45 }), "45%")
  assert.equal(windowText({ ...base }), "ok")
  // Al llegar al límite, 100%, aunque Claude rechace un poco antes o no mande el %
  assert.equal(windowText(toWindow({ status: "rejected", utilization: 0.98 })), "100%")
  assert.equal(windowText(toWindow({ status: "rejected" })), "100%")
})

test("uso extra: disponible, sin créditos o no disponible, con el dato más reciente", () => {
  const s = (at: number, overageStatus?: string, overageDisabledReason?: string) => ({ at, info: { overageStatus, overageDisabledReason } })
  assert.equal(extraOf([s(1, "allowed")]), "disponible")
  assert.equal(extraOf([s(1, "allowed_warning")]), "disponible")
  assert.equal(extraOf([s(1, "rejected", "out_of_credits")]), "sin créditos")
  assert.equal(extraOf([s(1, "rejected", "otra")]), "no disponible")
  assert.equal(extraOf([s(1, "allowed"), undefined, s(2, "rejected", "out_of_credits")]), "sin créditos")
  assert.equal(extraOf([s(1), undefined]), undefined)
  // También cuando las ventanas llegan juntas
  const both = latestByWindow([{ at: 1, info: { overageStatus: "allowed", unifiedWindows: { five_hour: { utilization: 0.1 } } } }])
  assert.equal(extraOf([both.five_hour]), "disponible")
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
