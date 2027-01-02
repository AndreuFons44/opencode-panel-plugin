import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { inputsText, nextVariant, otherModels, priceText, shortName } from "../src/lib/model.ts"

test("qué admite: lo que no es texto, o solo texto; sin datos, nada", () => {
  assert.equal(inputsText(["text", "image", "pdf"]), "imágenes · PDF")
  assert.equal(inputsText(["text"]), "solo texto")
  assert.equal(inputsText(["text", "otra"]), "solo texto")
  assert.equal(inputsText([]), undefined)
  assert.equal(inputsText(undefined), undefined)
})

test("precio: entrada y salida, gratis, o nada si no se sabe", () => {
  assert.equal(priceText([{ input: 3, output: 15 }]), "$3 · $15")
  assert.equal(priceText([{ input: 0.25, output: 1.255 }]), "$0.25 · $1.25")
  assert.equal(priceText([{ input: 0, output: 0 }]), "gratis")
  assert.equal(priceText([]), undefined)
  assert.equal(priceText([{ input: 6, output: 22, tier: { type: "context", size: 200_000 } }, { input: 3, output: 15 }]), "$3 · $15")
})

test("otros modelos: sin el de ahora, de más a menos turnos", () => {
  const m = (id: string, providerID = "p") => ({ model: { providerID, id } })
  const list = otherModels([m("a"), m("b"), m("c"), m("c"), m("a", "q"), { model: undefined }], (x) => x.id === "a" && x.providerID === "p")
  assert.deepEqual(list.map((x) => [x.providerID, x.id, x.turns]), [["p", "c", 2], ["p", "b", 1], ["q", "a", 1]])
  assert.deepEqual(otherModels([m("a")], () => true), [])
})

describe("esfuerzo", () => {
  const list = ["low", "high"]
  test("pasa al siguiente o al anterior y da la vuelta por el de por defecto", () => {
    assert.equal(nextVariant(list, undefined, 1), "low")
    assert.equal(nextVariant(list, "low", 1), "high")
    assert.equal(nextVariant(list, "high", 1), undefined)
    assert.equal(nextVariant(list, undefined, -1), "high")
  })
  test("«default» es el de por defecto, y uno que ya no existe también cuenta como él", () => {
    assert.equal(nextVariant(["default", ...list], "default", 1), "low")
    assert.equal(nextVariant(list, "viejo", 1), "low")
  })
})

test("nombre corto: sin la empresa, si queda algo", () => {
  assert.equal(shortName("Claude Sonnet 5", "Claude"), "Sonnet 5")
  assert.equal(shortName("Claude", "Claude"), "Claude")
  assert.equal(shortName("GPT-5", "OpenAI"), "GPT-5")
})
