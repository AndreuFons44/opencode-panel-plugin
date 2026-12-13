import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { mcpCallsInCode, mcpToolOf, skillsUsed, toolUsage, type ToolMsg } from "../src/lib/tools.ts"

const part = (name: string, status = "completed", input?: Record<string, unknown>, created = 0) => ({
  type: "tool",
  name,
  state: { status, input },
  time: { created },
})
const assistant = (...content: ReturnType<typeof part>[]): ToolMsg => ({ type: "assistant", time: { created: 0 }, content })

test("mcpToolOf: reconoce los prefijos de herramientas MCP", () => {
  assert.deepEqual(mcpToolOf("mcp__memoria__search", ["memoria"]), ["memoria", "search"])
  assert.deepEqual(mcpToolOf("memoria__search", ["memoria"]), ["memoria", "search"])
  assert.deepEqual(mcpToolOf("memoria_search", ["memoria"]), ["memoria", "search"])
  assert.equal(mcpToolOf("memoria_", ["memoria"]), undefined)
  assert.equal(mcpToolOf("read", ["memoria"]), undefined)
})

test("mcpCallsInCode: llamadas desde codemode, sin repetir", () => {
  const code = `const a = await tools.memoria.memory_search({q:1}); await tools["memoria"].memory_search(); tools['memoria'].save()`
  assert.deepEqual(mcpCallsInCode(code, ["memoria"]), [
    ["memoria", "memory_search"],
    ["memoria", "save"],
  ])
  assert.deepEqual(mcpCallsInCode("tools.otro.x()", ["memoria"]), [])
})

describe("toolUsage", () => {
  test("cuenta herramientas propias con sus errores, de más a menos usada", () => {
    const u = toolUsage([assistant(part("read"), part("read", "error"), part("shell"))], [])
    assert.equal(u.total, 3)
    assert.deepEqual(u.tools, [
      { name: "read", count: 2, errors: 1 },
      { name: "shell", count: 1, errors: 0 },
    ])
    assert.deepEqual(u.mcp, [])
  })
  test("execute con llamadas MCP cuenta para el servidor, no para execute", () => {
    const u = toolUsage([assistant(part("execute", "completed", { code: "await tools.memoria.memory_search()" }))], ["memoria"])
    assert.deepEqual(u.tools, [])
    assert.equal(u.mcp[0].name, "memoria")
    assert.deepEqual(u.mcp[0].tools, [{ name: "memory_search", count: 1, errors: 0 }])
  })
  test("execute sin MCP es una herramienta más", () => {
    const u = toolUsage([assistant(part("execute", "completed", { code: "return 1" }))], ["memoria"])
    assert.deepEqual(u.tools, [{ name: "execute", count: 1, errors: 0 }])
  })
  test("la que está corriendo no cuenta y sale en running", () => {
    const running = { ...part("shell", "running"), time: { created: 10, ran: 20 } }
    const u = toolUsage([assistant(part("read"), running)], [])
    assert.equal(u.total, 1)
    assert.deepEqual(u.running, { name: "shell", since: 20 })
  })
  test("ignora mensajes que no son del asistente", () => {
    assert.equal(toolUsage([{ type: "user", time: { created: 0 } }], []).total, 0)
  })
})

describe("skillsUsed", () => {
  test("del usuario y del modelo, una vez cada una, la última primero", () => {
    const msgs: ToolMsg[] = [
      { type: "skill", name: "revisar", time: { created: 100 } },
      assistant(part("skill", "completed", { id: "verificar" }, 200)),
      assistant(part("skill", "completed", { name: "revisar" }, 300)),
    ]
    assert.deepEqual(skillsUsed(msgs), [
      { name: "revisar", at: 300 },
      { name: "verificar", at: 200 },
    ])
  })
  test("una carga con error no cuenta", () => {
    assert.deepEqual(skillsUsed([assistant(part("skill", "error", { id: "x" }))]), [])
  })
})

test("mcpToolOf: herramientas propias y servidores de nombre parecido", () => {
  assert.equal(mcpToolOf("web_fetch", ["web"]), undefined)
  assert.deepEqual(mcpToolOf("mem_store_search", ["mem", "mem_store"]), ["mem_store", "search"])
  assert.deepEqual(mcpToolOf("mem_search", ["mem", "mem_store"]), ["mem", "search"])
})
