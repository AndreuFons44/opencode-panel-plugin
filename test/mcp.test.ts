import { test } from "node:test"
import assert from "node:assert/strict"
import { connectedText, mcpRows, toolsLine, toolsLineCut, usageText, type McpRow } from "../src/lib/mcp.ts"

test("mcpRows: conectados primero, luego por usos; estado y error de cada servidor", () => {
  const rows = mcpRows(
    [
      { name: "b", status: { status: "disabled" } },
      { name: "rota", status: { status: "failed", error: "no arranca\nstack…" } },
      { name: "memoria", title: "Memoria", status: { status: "connected" } },
      { name: "otro", status: { status: "connected" } },
      { name: "rara", status: { status: "algo-nuevo" } },
    ],
    [{ name: "memoria", count: 2, errors: 1, ms: 0, tools: [{ name: "memory_search", count: 2, errors: 1, ms: 0 }] }],
  )
  assert.deepEqual(
    rows.map((r) => [r.name, r.state, r.count]),
    [
      ["Memoria", "connected", 2],
      ["otro", "connected", 0],
      ["rota", "failed", 0],
      ["rara", "pending", 0],
      ["b", "disabled", 0],
    ],
  )
  assert.equal(rows[2].error, "no arranca")
  assert.equal(rows[0].errors, 1)
  assert.equal(rows[0].tools[0].name, "memory_search")
})

test("textos de la sección MCP", () => {
  const row = (count: number, tools: [string, number][] = []): McpRow => ({
    name: "memoria",
    state: "connected",
    count,
    errors: 0,
    tools: tools.map(([name, n]) => ({ name, count: n, errors: 0, ms: 0 })),
  })
  assert.equal(usageText(row(0)), "sin usar")
  assert.equal(usageText(row(1)), "×1 uso")
  assert.equal(usageText(row(2)), "×2 usos")
  assert.equal(toolsLine(row(3, [["memory_search", 2], ["save", 1]]), 40), "memory_search ×2, save ×1")
  assert.equal(toolsLine(row(3, [["memory_search", 2], ["save", 1]]), 12).length, 12)
  // Solo se puede desplegar si la línea no cabe
  assert.equal(toolsLineCut(row(3, [["memory_search", 2], ["save", 1]]), 40), false)
  assert.equal(toolsLineCut(row(3, [["memory_search", 2], ["save", 1]]), 12), true)
  assert.equal(connectedText([row(0), { ...row(0), state: "failed" }]), "1 de 2 conectados")
  assert.equal(connectedText([row(0)]), "1 de 1 conectado")
})
