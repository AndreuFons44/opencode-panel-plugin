import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { byTime, failureOf, mcpCallsInCode, mcpToolOf, skillsUsed, toolUsage, type ToolMsg } from "../src/lib/tools.ts"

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
      { name: "read", count: 2, errors: 1, ms: 0 },
      { name: "shell", count: 1, errors: 0, ms: 0 },
    ])
    assert.deepEqual(u.mcp, [])
  })
  test("execute con llamadas MCP cuenta para el servidor, no para execute", () => {
    const u = toolUsage([assistant(part("execute", "completed", { code: "await tools.memoria.memory_search()" }))], ["memoria"])
    assert.deepEqual(u.tools, [])
    assert.equal(u.mcp[0].name, "memoria")
    assert.deepEqual(u.mcp[0].tools, [{ name: "memory_search", count: 1, errors: 0, ms: 0 }])
  })
  test("execute sin MCP es una herramienta más", () => {
    const u = toolUsage([assistant(part("execute", "completed", { code: "return 1" }))], ["memoria"])
    assert.deepEqual(u.tools, [{ name: "execute", count: 1, errors: 0, ms: 0 }])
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

describe("tiempo y fallos de cada herramienta", () => {
  const call = (name: string, secs: number, state = {}) => ({ type: "tool" as const, name, state: { status: "completed", ...state }, time: { created: 0, ran: 1000, completed: 1000 + secs * 1000 } })
  test("suma lo que han tardado, sin contar la espera antes de empezar, y ordena por tiempo", () => {
    const u = toolUsage([assistant(call("read", 1) as never, call("read", 1) as never, call("shell", 30) as never)], [])
    assert.deepEqual(u.tools.map((t) => [t.name, t.ms]), [["read", 2000], ["shell", 30_000]])
    assert.deepEqual(byTime(u.tools).map((t) => t.name), ["shell", "read"])
  })
  test("por qué falló: el mensaje, el permiso o el código de salida del comando", () => {
    assert.equal(failureOf(call("read", 1, { status: "error", error: { message: "File not found:\n a.js" } })), "File not found: a.js")
    assert.equal(failureOf(call("edit", 1, { status: "error", error: { message: "The user rejected permission to use this specific tool call." } })), "permiso rechazado")
    assert.equal(failureOf(call("edit", 1, { status: "error" })), "ha fallado")
    assert.equal(failureOf(call("shell", 1, { input: { command: "cd web && npm test" }, metadata: { exit: 1 } })), "código 1: npm test")
    assert.equal(failureOf(call("shell", 1, { metadata: { exit: 0 } })), undefined)
    assert.equal(failureOf(call("read", 1)), undefined)
  })
  test("queda la última que falló, aunque luego otras vayan bien", () => {
    const bad = (command: string) => call("shell", 1, { input: { command }, metadata: { exit: 2 } }) as never
    const u = toolUsage([assistant(bad("a"), bad("b"), call("read", 1) as never)], [])
    assert.deepEqual(u.failed, { name: "shell", text: "código 2: b" })
  })
})
