import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { averageSpeed, cacheHit, contextOf, descendantsOf, lastUsage, onlyLatest, sessionTotal, turnSpeed, turnsOf, usesCache, workOf, type Msg } from "../src/lib/session.ts"

const tok = (input: number, output: number, read = 0, write = 0, reasoning = 0) => ({
  input,
  output,
  reasoning,
  cache: { read, write },
})

const step = (created: number, t: ReturnType<typeof tok>, firstToken?: number, completed?: number): Msg => ({
  type: "assistant",
  time: { created, firstToken, completed },
  model: { providerID: "claude-agent", id: "claude-sonnet-5" },
  tokens: t,
})
const user = (created: number): Msg => ({ type: "user", time: { created } })

describe("lastUsage", () => {
  test("el último paso del asistente con tokens", () => {
    const a = step(1, tok(10, 1))
    const b = step(2, tok(20, 2))
    assert.equal(lastUsage([a, user(3), b]), b)
  })
  test("después de una compactación terminada, el contexto está vacío", () => {
    const msgs: Msg[] = [step(1, tok(10, 1)), { type: "compaction", status: "completed", time: { created: 2 } }]
    assert.equal(lastUsage(msgs), undefined)
  })
  test("una compactación sin terminar no cuenta", () => {
    const a = step(1, tok(10, 1))
    assert.equal(lastUsage([a, { type: "compaction", status: "running", time: { created: 2 } }]), a)
  })
})

describe("contextOf", () => {
  test("suma caché, entrada y respuesta (con razonamiento)", () => {
    const c = contextOf(step(1, tok(100, 50, 800, 40, 10)) as never, 2000)
    assert.equal(c.used, 1000)
    assert.equal(c.pct, 50)
    assert.deepEqual(
      c.parts.map((p) => p.value),
      [800, 40, 100, 60],
    )
  })
  test("sin datos o sin límite", () => {
    assert.deepEqual(contextOf(undefined, 1000), { used: 0, limit: 1000, pct: 0, parts: [] })
    assert.equal(contextOf(step(1, tok(10, 0)) as never, 0).pct, 0)
  })
  test("no pasa del 100 %", () => {
    assert.equal(contextOf(step(1, tok(5000, 0)) as never, 1000).pct, 100)
  })
})

describe("turnsOf", () => {
  test("un turno agrupa los pasos entre dos mensajes del usuario", () => {
    const turns = turnsOf([
      user(0),
      step(1000, tok(100, 40, 500), 1000, 3000),
      step(3000, tok(10, 60, 600), 3000, 5000),
      user(6000),
      step(7000, tok(5, 10), 7000, 8000),
    ])
    assert.equal(turns.length, 2)
    const [t1, t2] = turns
    assert.equal(t1.steps, 2)
    assert.equal(t1.input, 100 + 500 + 10 + 600)
    assert.equal(t1.output, 100)
    assert.equal(t1.cacheRead, 1100)
    assert.equal(t1.generated, 100)
    assert.equal(t1.written, 100)
    assert.equal(t1.genSecs, 4)
    assert.equal(t1.end, 5000)
    assert.equal(turnSpeed(t1), 25)
    assert.equal(t2.index, 2)
    assert.equal(turnSpeed(t2), 10)
  })
  test("un paso sin tiempos no cuenta para la velocidad", () => {
    const [t] = turnsOf([step(1, tok(10, 99))])
    assert.equal(t.genSecs, 0)
    assert.equal(turnSpeed(t), 0)
  })
  test("el total del turno suma todos los pasos, también los que no tienen tiempos", () => {
    // Paso de herramienta sin firstToken (30 + 20 de razonamiento) y respuesta con tiempos (10)
    const [t] = turnsOf([step(1000, tok(5, 30, 0, 0, 20)), step(2000, tok(5, 10), 2000, 3000)])
    assert.equal(t.written, 60)
    assert.equal(t.generated, 10)
    assert.equal(turnSpeed(t), 10)
  })
  test("averageSpeed pondera por tiempo, no por turno", () => {
    // 100 tokens en 1 s y 100 en 9 s: 200 / 10 s = 20 (la media de turnos daría 55)
    const turns = turnsOf([step(1000, tok(0, 100), 1000, 2000), user(3000), step(4000, tok(0, 100), 4000, 13000)])
    assert.equal(averageSpeed(turns), 200 / 10)
    assert.equal(averageSpeed([]), 0)
  })
})

test("cacheHit: lo leído de caché sobre todo lo que entró", () => {
  assert.equal(cacheHit(tok(100, 0, 300, 100)), 60)
  assert.equal(cacheHit(undefined), 0)
  assert.equal(cacheHit(tok(0, 5)), 0)
})

test("consumo: total de la sesión y si hay caché", () => {
  assert.equal(sessionTotal(tok(100, 40, 1000, 60, 5)), 1205)
  assert.equal(sessionTotal(undefined), 0)
  assert.equal(usesCache(tok(100, 40, 1000)), true)
  assert.equal(usesCache(tok(100, 40)), false)
  assert.equal(usesCache(undefined), false)
})

test("solo los últimos mensajes: cuando falta el primero de la conversación", () => {
  const list = [{ id: "b" }, { id: "c" }]
  assert.equal(onlyLatest(list, "a"), true)
  assert.equal(onlyLatest(list, "b"), false)
  assert.equal(onlyLatest(list, undefined), false)
  assert.equal(onlyLatest([], "a"), false)
})

describe("el trabajo en curso", () => {
  const tokens = { input: 1, output: 100, reasoning: 0, cache: { read: 0, write: 0 } }
  const msg = (type: string, created: number) => ({ type, time: { created } })
  const step = (created: number, completed?: number) => ({ type: "assistant", tokens, time: { created, firstToken: created, completed } })

  test("que acabe un paso no acaba el turno: sigue desde el mensaje del usuario, con su velocidad", () => {
    const list = [msg("user", 1000), step(1100, 2100)]
    assert.deepEqual(workOf(list), { start: 1000, stepped: true })
    assert.equal(turnSpeed(turnsOf(list)[0]), 100)
  })
  test("sin pasos aún: desde el mensaje, sin los datos del turno anterior", () => {
    assert.deepEqual(workOf([msg("user", 1), step(2, 3), msg("idle", 4), msg("user", 10)]), { start: 10, stepped: false })
  })
  test("acabado, y el mensaje nuevo aún no está en la lista: nada", () => {
    assert.equal(workOf([msg("user", 1), step(2, 3), msg("idle", 4)]), undefined)
    assert.equal(workOf([]), undefined)
  })
  test("reanudado por un subagente: cuenta desde ahí, no desde el turno entero", () => {
    assert.deepEqual(workOf([msg("user", 1), step(2, 3), msg("idle", 4), msg("synthetic", 50), step(51)]), { start: 50, stepped: true })
  })
  test("reanudado, es otro turno: la espera no cuenta en lo que ha tardado", () => {
    const turns = turnsOf([msg("user", 0), step(1000, 5000), msg("idle", 5000), msg("synthetic", 305_000), step(306_000, 310_000)])
    assert.deepEqual(turns.map((t) => [t.index, t.start, t.end]), [[1, 1000, 5000], [2, 306_000, 310_000]])
  })
  test("un turno interrumpido o con fallo queda marcado; uno que acaba bien, no", () => {
    const cut = (outcome?: string) => turnsOf([msg("user", 0), step(1, 2), { ...msg("idle", 3), outcome }])[0]!.cut
    assert.deepEqual([cut("interrupted"), cut("failed"), cut("succeeded"), cut()], [true, true, undefined, undefined])
  })
  test("otros avisos de opencode no cuentan como trabajo", () => {
    assert.deepEqual(workOf([msg("idle", 4), msg("model-switched", 5), msg("user", 10)]), { start: 10, stepped: false })
    assert.equal(workOf([msg("idle", 4), msg("model-switched", 5)]), undefined)
  })
})

test("lo pedido y la espera de cada turno", () => {
  const turns = turnsOf([
    { ...user(0), text: "hola" },
    step(1000, tok(1, 1), 1900, 3000),
    step(3000, tok(1, 1), 9000, 9500),
    { type: "idle", time: { created: 9500 } },
    step(20_000, tok(1, 1)),
  ])
  assert.deepEqual(turns.map((t) => [t.asked, t.wait]), [["hola", 0.9], [undefined, undefined]])
})

test("descendantsOf: los subagentes de una sesión, no su madre ni sus hermanas", () => {
  const parents: Record<string, string> = { nieta: "hija", hija: "yo", yo: "madre", hermana: "madre" }
  assert.deepEqual(descendantsOf("yo", ["nieta", "madre", "yo", "hija", "hermana"], (id) => parents[id]).sort(), ["hija", "nieta"])
  assert.deepEqual(descendantsOf("yo", [], () => undefined), [])
})
