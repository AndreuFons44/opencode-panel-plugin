import { test } from "node:test"
import assert from "node:assert/strict"
import { otherModels, shortName } from "../src/lib/model.ts"

test("otros modelos: sin el de ahora, de más a menos turnos", () => {
  const m = (id: string, providerID = "p") => ({ model: { providerID, id } })
  const list = otherModels([m("a"), m("b"), m("c"), m("c"), m("a", "q"), { model: undefined }], (x) => x.id === "a" && x.providerID === "p")
  assert.deepEqual(list.map((x) => [x.providerID, x.id, x.turns]), [["p", "c", 2], ["p", "b", 1], ["q", "a", 1]])
  assert.deepEqual(otherModels([m("a")], () => true), [])
})

test("nombre corto: sin la empresa, si queda algo", () => {
  assert.equal(shortName("Claude Sonnet 5", "Claude"), "Sonnet 5")
  assert.equal(shortName("Claude", "Claude"), "Claude")
  assert.equal(shortName("GPT-5", "OpenAI"), "GPT-5")
})
