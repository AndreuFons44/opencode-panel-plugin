import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { afterText, changesOf, isReviewer, reviewsOf, linesText, reviewInput, reviewsVisible, shortPath, targetText } from "../src/lib/review.ts"

const lastReview = (m: Parameters<typeof reviewsOf>[0], running: boolean) => reviewsOf(m, running)[0]
const prompt = (input = "") => `You are a code reviewer. Your job is to review code changes.\n\n---\n\nInput: ${input}\n\n---\n\n## Determining`
const user = (text: string, created: number) => ({ type: "user", text, time: { created } })
const step = (created: number, files: (string | { file: string })[] = []) => ({
  type: "assistant",
  time: { created, completed: created + 5 },
  snapshot: { files },
})
const idle = (created: number, outcome = "succeeded") => ({ type: "idle", outcome, time: { created } })

describe("reconocer un /review", () => {
  test("saca lo escrito detrás del comando; vacío si no se escribió nada", () => {
    assert.equal(reviewInput(prompt()), "")
    assert.equal(reviewInput(prompt("main")), "main")
  })
  test("un mensaje normal no lo es, aunque hable de reviews", () => {
    assert.equal(reviewInput("Haz un code review. Input: x"), undefined)
    assert.equal(reviewInput(undefined), undefined)
  })
  test("qué se revisó, en corto", () => {
    assert.equal(targetText(""), "cambios sin commit")
    assert.equal(targetText("#12"), "PR #12")
    assert.equal(targetText("https://github.com/a/b/pull/37"), "PR #37")
    assert.equal(targetText("1a2b3c4d5e6f"), "commit 1a2b3c4")
    assert.equal(targetText("devel"), "devel")
  })
})

describe("último review", () => {
  test("sin review no hay nada", () => {
    assert.equal(lastReview([user("hola", 1), step(2), idle(9)], false), undefined)
    assert.equal(lastReview([], false), undefined)
  })
  test("en marcha mientras la sesión trabaja", () => {
    const r = lastReview([user(prompt(), 1), step(2)], true)
    assert.equal(r?.state, "running")
    assert.equal(r?.end, undefined)
  })
  test("hecho, fallido o cortado según cómo acabó el turno", () => {
    for (const [outcome, state] of [["succeeded", "ok"], ["failed", "error"], ["interrupted", "cancelled"]])
      assert.equal(lastReview([user(prompt(), 1), step(2), idle(9, outcome)], false)?.state, state)
  })
  test("otro turno trabajando después no lo vuelve a poner en marcha", () => {
    const r = lastReview([user(prompt(), 1), step(2), idle(9), user("arréglalo", 20), step(21)], true)
    assert.equal(r?.state, "ok")
    assert.equal(r?.end, 9)
  })
  test("cuenta una vez cada archivo tocado después, no los de antes", () => {
    const r = lastReview(
      [step(0, ["viejo.js"]), user(prompt(), 1), step(2), idle(9), user("arréglalo", 20), step(21, ["a.js", { file: "b.js" }]), step(30, ["a.js"]), idle(40)],
      false,
    )
    assert.deepEqual(r?.changedAfter, ["a.js", "b.js"])
  })
  test("con varios, manda el último", () => {
    assert.equal(lastReview([user(prompt(), 1), idle(5), user(prompt("devel"), 10), idle(15)], false)?.target, "devel")
  })
})

describe("agentes revisores", () => {
  const launch = (created: number, agent: string, id: string | undefined, status = "completed") => ({
    type: "assistant",
    time: { created, completed: created + 5 },
    content: [
      {
        type: "tool",
        name: "subagent",
        state: { status, input: { agent, description: "Revisar src/" }, metadata: id ? { sessionID: id } : undefined },
        time: { created, completed: created + 1 },
      },
    ],
  })
  test("por el nombre: revisor, code-reviewer… pero no otros", () => {
    assert.deepEqual(["revisor", "code-reviewer", "Security-Review", "explorador", undefined].map(isReviewer), [true, true, true, false, false])
  })
  test("sigue en marcha mientras su sesión no acabe, y dice qué hace", () => {
    const child = [user("x", 11), { type: "assistant", time: { created: 12 }, content: [{ type: "tool", name: "read", state: { status: "running", input: { path: "src/a.js" } } }] }]
    const [r] = reviewsOf([user("revisa", 1), launch(10, "revisor", "s1"), idle(16)], false, () => child)
    assert.deepEqual([r.who, r.agent, r.state, r.target, r.activity?.doing], ["revisor", true, "running", "Revisar src/", "read · a.js"])
  })
  test("acaba como acabe su sesión", () => {
    for (const [outcome, state] of [["succeeded", "ok"], ["failed", "error"], ["interrupted", "cancelled"]]) {
      const [r] = reviewsOf([launch(10, "revisor", "s1")], false, () => [step(12), idle(30, outcome)])
      assert.deepEqual([r.state, r.end], [state, 30])
    }
  })
  test("si no ha podido arrancar, falló", () => {
    assert.equal(reviewsOf([launch(10, "revisor", undefined, "error")], false)[0].state, "error")
  })
  test("otros agentes no cuentan", () => {
    assert.deepEqual(reviewsOf([launch(10, "explorador", "s1")], false), [])
  })
  test("varios en marcha salen todos; acabados, solo el último", () => {
    const two = [launch(10, "revisor", "s1"), launch(20, "code-reviewer", "s2")]
    assert.deepEqual(reviewsOf(two, false, () => [step(21)]).map((r) => r.who), ["revisor", "code-reviewer"])
    const done = reviewsOf(two, false, (id) => [step(21), idle(id === "s1" ? 50 : 40)])
    assert.deepEqual(done.map((r) => r.who), ["revisor"])
  })
})

describe("cambios sin commit", () => {
  const f = (file: string, additions: number, deletions: number, status = "modified") => ({ file, additions, deletions, status })
  test("suma y ordena por líneas cambiadas", () => {
    const c = changesOf([f("a", 1, 0), f("b", 6, 2)])
    assert.deepEqual([c.additions, c.deletions, c.files[0].file], [7, 2, "b"])
  })
  test("líneas sin ceros", () => {
    assert.equal(linesText(f("a", 6, 2)), "+6 −2")
    assert.equal(linesText(f("a", 3, 0)), "+3")
    assert.equal(linesText(f("a", 0, 0, "added")), "nuevo")
  })
  test("la ruta se recorta dejando el nombre", () => {
    assert.equal(shortPath("src/a.js", 20), "src/a.js")
    assert.equal(shortPath("src/ui/sections/Review.tsx", 16), "…/Review.tsx")
    assert.equal(shortPath("src/un-nombre-larguisimo.tsx", 10).length, 10)
  })
  test("aviso en singular y plural", () => {
    assert.equal(afterText(["a"]), "1 archivo cambiado después")
    assert.equal(afterText(["a", "b"]), "2 archivos cambiados después")
  })
})

describe("cuánto se queda una revisión acabada", () => {
  const done = reviewsOf([user(prompt(), 1000), step(1100), idle(2000)], false)
  const shown = (keep: string | undefined, now: number) => reviewsVisible(done, now, keep).length
  test("5 minutos de serie, también si la opción no se conoce", () => {
    for (const keep of ["5m", undefined, "otra"]) assert.deepEqual([shown(keep, 2000 + 299_999), shown(keep, 2000 + 300_000)], [1, 0])
  })
  test("1 minuto, 15 minutos, toda la sesión o nada", () => {
    assert.deepEqual([shown("1m", 61_999), shown("1m", 62_000)], [1, 0])
    assert.deepEqual([shown("15m", 901_999), shown("15m", 902_000)], [1, 0])
    assert.equal(shown("session", 10 ** 12), 1)
    assert.equal(shown("none", 2000), 0)
  })
  test("la que está en marcha se ve siempre", () => {
    const active = reviewsOf([user(prompt(), 1000), step(1100)], true)
    assert.equal(reviewsVisible(active, 10 ** 12, "none").length, 1)
  })
})
