import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { companyOf, isClaudeSubscription, LOCAL_COLOR, textOn } from "../src/lib/brands.ts"

describe("companyOf", () => {
  test("reconoce la marca por el proveedor o por el modelo", () => {
    assert.equal(companyOf({ providerID: "anthropic", modelID: "claude-sonnet-5" }).name, "Claude")
    assert.equal(companyOf({ providerID: "claude-agent" }).name, "Claude")
    assert.equal(companyOf({ providerID: "openrouter", modelID: "openai/gpt-6" }).name, "OpenAI")
    assert.equal(companyOf({ providerID: "openrouter", modelID: "google/gemini-3" }).name, "Google")
  })
  test("un motor local conocido es local, con su nombre", () => {
    const c = companyOf({ providerID: "ollama", modelID: "qwen3.5:4b" })
    assert.deepEqual(c, { key: "local:Ollama", name: "Ollama", color: LOCAL_COLOR, local: true })
    assert.equal(companyOf({ providerID: "lmstudio" }).name, "LM Studio")
  })
  test("una URL de esta máquina sin marca conocida es local", () => {
    const c = companyOf({ providerID: "mio", baseURL: "http://127.0.0.1:8080/v1" })
    assert.equal(c.local, true)
    assert.equal(c.name, "Local")
  })
  test("un proxy local de una marca conocida sigue siendo esa marca", () => {
    const c = companyOf({ providerID: "anthropic", baseURL: "http://localhost:3000" })
    assert.equal(c.name, "Claude")
    assert.equal(c.local, false)
  })
  test("sin marca conocida usa el nombre del proveedor, sin color", () => {
    const c = companyOf({ providerID: "acme", providerName: "Acme AI" })
    assert.deepEqual(c, { key: "Acme AI", name: "Acme AI", local: false })
  })
  test("una URL mal escrita no rompe nada", () => {
    assert.equal(companyOf({ providerID: "acme", baseURL: "no es una url" }).local, false)
  })
})

test("textOn: texto oscuro sobre fondos claros y blanco sobre oscuros", () => {
  assert.equal(textOn("#FFFFFF"), "#141414")
  assert.equal(textOn("#000000"), "#FFFFFF")
})

test("isClaudeSubscription", () => {
  assert.equal(isClaudeSubscription("claude-agent"), true)
  assert.equal(isClaudeSubscription("claude-code"), true)
  assert.equal(isClaudeSubscription("anthropic"), false)
  assert.equal(isClaudeSubscription(undefined), false)
})

test("companyOf: el paquete openai-compatible no hace que todo sea OpenAI", () => {
  const pkg = "@ai-sdk/openai-compatible"
  assert.equal(companyOf({ providerID: "opencode", providerName: "OpenCode", providerPackage: pkg, modelID: "big-pickle", modelName: "Big Pickle" }).name, "OpenCode")
  assert.equal(companyOf({ providerID: "miproxy", providerName: "Mi proxy", providerPackage: pkg, modelID: "qwen3-coder", baseURL: "https://api.ejemplo.com/v1" }).name, "Qwen")
  assert.equal(companyOf({ providerID: "miproxy", providerName: "Mi proxy", providerPackage: pkg, modelID: "gpt-5" }).name, "OpenAI")
  assert.equal(companyOf({ providerID: "lmstudio", providerPackage: pkg, modelID: "qwen/qwen3-14b" }).name, "LM Studio")
})
