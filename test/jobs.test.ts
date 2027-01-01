import { describe, test } from "node:test"
import assert from "node:assert/strict"
import {
  activityOf,
  countText,
  doneChildren,
  endSummary,
  FINISHED_MS,
  keepMsOf,
  inlineDuration,
  inputSummary,
  stateText,
  jobRow,
  jobTree,
  piecesText,
  summarize,
  todosLeftText,
  type JobLike,
} from "../src/lib/jobs.ts"

const NOW = 10_000_000

const sub = (id: string, extra: Partial<JobLike> = {}): JobLike => ({
  id,
  kind: "subagent",
  status: "running",
  sessionID: "main",
  childSessionID: `child-${id}`,
  agent: "General",
  description: "Encargo",
  time: { started: NOW - 30_000 },
  ...extra,
})
const shell = (id: string, extra: Partial<JobLike> = {}): JobLike => ({
  id,
  kind: "shell",
  status: "running",
  sessionID: "main",
  command: "Start-Sleep 10",
  time: { started: NOW - 5000 },
  ...extra,
})
const done = (job: JobLike, endedAgo: number, status = "completed") => ({
  job: { ...job, status, time: { ...job.time, completed: NOW - endedAgo } },
  at: NOW - endedAgo,
})

describe("jobRow", () => {
  test("subagente: nombre del agente y su encargo", () => {
    const r = jobRow(sub("a"))
    assert.equal(r.name, "General")
    assert.equal(r.detail, "Encargo")
    assert.equal(r.state, "running")
  })
  test("shell: el comando, o el título con el comando debajo", () => {
    assert.equal(jobRow(shell("s")).name, "Start-Sleep 10")
    const r = jobRow(shell("s", { title: "Esperar" }))
    assert.equal(r.name, "Esperar")
    assert.equal(r.detail, "Start-Sleep 10")
  })
  test("estados: terminado, error y cancelado", () => {
    assert.equal(jobRow({ ...shell("s"), status: "completed" }).state, "ok")
    assert.equal(jobRow({ ...shell("s"), status: "error" }).state, "error")
    assert.equal(jobRow({ ...shell("s"), status: "cancelled" }).state, "cancelled")
  })
})

describe("jobTree", () => {
  test("lo que lanza un subagente cuelga de él", () => {
    const tree = jobTree([sub("a"), shell("s", { sessionID: "child-a" })], [done(shell("d", { sessionID: "child-a" }), 3000)], NOW)
    assert.equal(tree.length, 1)
    assert.deepEqual(tree[0].children.map((c) => c.id).sort(), ["d", "s"])
  })
  test("arriba: primero las activas (la más antigua antes), luego las terminadas (la más reciente antes)", () => {
    const tree = jobTree(
      [shell("nuevo", { time: { started: NOW - 1000 } }), shell("viejo", { time: { started: NOW - 9000 } })],
      [done(shell("hace20"), 20_000), done(shell("hace5"), 5000)],
      NOW,
    )
    assert.deepEqual(
      tree.map((n) => n.id),
      ["viejo", "nuevo", "hace5", "hace20"],
    )
  })
  test("Terminadas: 1 minuto de serie, 5 minutos o no se quedan", () => {
    assert.equal(keepMsOf(undefined), FINISHED_MS)
    assert.equal(keepMsOf("1m"), 60_000)
    assert.equal(keepMsOf("5m"), 300_000)
    assert.equal(keepMsOf("none"), 0)
    const finished = [done(shell("hace3m"), 180_000), done(shell("hace10s"), 10_000)]
    assert.deepEqual(jobTree([], finished, NOW, keepMsOf("5m")).map((n) => n.id), ["hace10s", "hace3m"])
    assert.deepEqual(jobTree([], finished, NOW, keepMsOf("none")), [])
    assert.deepEqual(jobTree([shell("corre")], finished, NOW, keepMsOf("none")).map((n) => n.id), ["corre"])
  })
  test("las principales terminadas se quitan al pasar el minuto", () => {
    const tree = jobTree([], [done(shell("viejo"), FINISHED_MS + 1000), done(shell("reciente"), 1000)], NOW)
    assert.deepEqual(
      tree.map((n) => n.id),
      ["reciente"],
    )
  })
  test("un subagente con tareas suyas corriendo sigue activo aunque opencode lo dé por terminado", () => {
    const tree = jobTree([shell("s", { sessionID: "child-a" })], [done(sub("a"), 2000)], NOW)
    assert.equal(tree[0].id, "a")
    assert.equal(tree[0].running, true)
    assert.equal(tree[0].ended, undefined)
  })
  test("una terminada que vuelve como corriendo (subagente despierto) cuenta como activa", () => {
    const woke = { job: { ...sub("a"), status: "running" }, at: NOW - 2000 }
    const [n] = jobTree([], [woke], NOW)
    assert.equal(n.running, true)
  })
  test("una terminada acaba cuando acaba lo último que lanzó", () => {
    const tree = jobTree([], [done(sub("a"), 20_000), done(shell("s", { sessionID: "child-a" }), 3000)], NOW)
    assert.equal(tree[0].ended, NOW - 3000)
  })
})

test("summarize y countText", () => {
  const tree = jobTree(
    [sub("a")],
    [
      done(shell("1", { sessionID: "child-a" }), 1000),
      done(shell("2", { sessionID: "child-a" }), 1000, "error"),
      done(sub("b", { sessionID: "child-a" }), 1000, "cancelled"),
    ],
    NOW,
  )
  const s = summarize(tree[0].children)
  assert.deepEqual(s, { commands: 2, subagents: 1, others: 0, ok: 1, errors: 1, cancelled: 1 })
  assert.equal(countText(s), "1 subagente · 2 comandos")
  assert.equal(countText({ commands: 1, subagents: 0, others: 2 }), "1 comando · 2 otras")
  assert.equal(countText({ commands: 0, subagents: 0, others: 0 }), "")
})

test("inputSummary: lo más corto que dice sobre qué actúa la herramienta", () => {
  assert.equal(inputSummary({ filePath: "C:\\a\\b\\limits.ts" }), "limits.ts")
  assert.equal(inputSummary({ command: "npm test\nmás" }), "npm test")
  assert.equal(inputSummary({ pattern: "src/**/*.ts" }), "src/**/*.ts")
  assert.equal(inputSummary(undefined), "")
  assert.equal(inputSummary({ otra: 1 }), "")
})

describe("activityOf", () => {
  const msg = (completed: number | undefined, ...content: object[]) => ({
    type: "assistant",
    time: { completed },
    content: content as never,
  })
  const tool = (name: string, status: string, input?: object) => ({ type: "tool", name, state: { status, input } })

  test("lista de un subagente: las canceladas no quedan por hacer", () => {
    const todos = ["completed", "cancelled", "pending"].map((status) => ({ content: "x", status }))
    const a = activityOf([{ type: "assistant", time: {}, content: [{ type: "tool", name: "todowrite", state: { status: "completed", input: { todos } } }] }])
    assert.deepEqual(a.todos, { done: 1, total: 2 })
  })
  test("herramienta en curso con sobre qué actúa, y cuántas lleva", () => {
    const a = activityOf([
      msg(1, tool("glob", "completed")),
      msg(undefined, tool("read", "completed"), tool("read", "running", { filePath: "/x/format.ts" })),
    ])
    assert.equal(a.doing, "read · format.ts")
    assert.equal(a.tools, 2)
  })
  test("pensando, escribiendo o esperando", () => {
    assert.equal(activityOf([msg(undefined, { type: "text" })]).doing, "escribiendo…")
    assert.equal(activityOf([msg(undefined, { type: "reasoning" })]).doing, "pensando…")
    assert.equal(activityOf([msg(5, { type: "text" })]).doing, "esperando…")
    assert.equal(activityOf([]).doing, "esperando…")
  })
  test("lista de tareas: la de la última llamada", () => {
    const todos = (n: number) => Array.from({ length: 3 }, (_, i) => ({ status: i < n ? "completed" : "pending" }))
    const a = activityOf([msg(1, tool("todowrite", "completed", { todos: todos(0) }), tool("todowrite", "completed", { todos: todos(2) }))])
    assert.deepEqual(a.todos, { done: 2, total: 3 })
  })
})

describe("lo que pinta la sección En segundo plano", () => {
  const finishedSub = (children: { job: JobLike; at: number }[], tools = 2) =>
    jobTree([], [done({ ...sub("a"), activity: { doing: "", tools }, time: { started: NOW - 40_000 } }, 20_000), ...children], NOW)[0]

  test("terminados dentro de un subagente activo: ✓ con los fallos en rojo y las canceladas en amarillo", () => {
    const tree = jobTree(
      [sub("a")],
      [
        done(shell("1", { sessionID: "child-a" }), 1000),
        done(shell("2", { sessionID: "child-a" }), 1000, "error"),
        done(shell("3", { sessionID: "child-a" }), 1000, "cancelled"),
      ],
      NOW,
    )
    assert.deepEqual(doneChildren(tree[0].children.filter((c) => !c.running)), [
      { text: "✓ 3 comandos" },
      { text: "✗ 1", tone: "error" },
      { text: "■ 1", tone: "warning" },
    ])
  })
  test("resumen final: comandos, fallos, herramientas y duración hasta lo último que lanzó", () => {
    const node = finishedSub([
      done(shell("1", { sessionID: "child-a" }), 5000),
      done(shell("2", { sessionID: "child-a" }), 3000, "error"),
    ])
    assert.equal(piecesText(endSummary(node, 40)), "2 comandos · ✗ 1 · 2 herram. · 37s")
    assert.equal(endSummary(node, 40)[1].tone, "error")
  })
  test("si no cabe, se quitan las herramientas", () => {
    const node = finishedSub([done(shell("1", { sessionID: "child-a" }), 3000), done(shell("2", { sessionID: "child-a" }), 3000, "error")])
    const s = piecesText(endSummary(node, 24))
    assert.equal(s, "2 comandos · ✗ 1 · 37s")
    assert.ok(s.length <= 24)
  })
  test("sin nada lanzado: solo herramientas y tiempo", () => {
    assert.equal(piecesText(endSummary(finishedSub([]), 30)), "2 herram. · 20s")
  })
  test("tareas que le quedan a un subagente", () => {
    assert.equal(todosLeftText({ done: 2, total: 5 }), "☐ tareas 2/5 · quedan 3")
  })
})

describe("lo de la derecha de cada tarea", () => {
  test("un comando suelto terminado lleva su duración en la misma línea", () => {
    const [n] = jobTree([], [done({ ...shell("1"), time: { started: NOW - 26_000 } }, 18_000)], NOW)
    assert.equal(inlineDuration(n), true)
    assert.equal(stateText(n, NOW), "8s · hace 18s")
  })
  test("cancelado: duración y cuándo se canceló", () => {
    const [n] = jobTree([], [done({ ...shell("1"), time: { started: NOW - 101_000 } }, 42_000, "cancelled")], NOW)
    assert.equal(stateText(n, NOW), "59s · cancelada 42s")
  })
  test("un subagente con cosas dentro deja el resumen para su línea └", () => {
    const n = jobTree([], [done({ ...sub("a"), activity: { doing: "", tools: 3 } }, 24_000)], NOW)[0]
    assert.equal(inlineDuration(n), false)
    assert.equal(stateText(n, NOW), "hace 24s")
  })
  test("corriendo: el contador", () => {
    const [n] = jobTree([{ ...shell("1"), time: { started: NOW - 34_000 } }], [], NOW)
    assert.equal(stateText(n, NOW), "↻ 34s")
  })
})
