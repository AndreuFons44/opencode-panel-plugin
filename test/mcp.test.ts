import { test } from "node:test"
import assert from "node:assert/strict"
import { mcpRows } from "../src/lib/mcp.ts"

test("mcpRows: conectados primero, luego por usos; estado y error de cada servidor", () => {
  const rows = mcpRows(
    [
      { name: "b", status: { status: "disabled" } },
      { name: "rota", status: { status: "failed", error: "no arranca\nstack…" } },
      { name: "memoria", title: "Memoria", status: { status: "connected" } },
      { name: "otro", status: { status: "connected" } },
      { name: "rara", status: { status: "algo-nuevo" } },
    ],
    [{ name: "memoria", count: 2, errors: 1, tools: [{ name: "memory_search", count: 2, errors: 1 }] }],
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
