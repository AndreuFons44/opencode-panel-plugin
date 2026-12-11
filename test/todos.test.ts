import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { todoList, visibleTodos, type Todo, type TodoStatus } from "../src/lib/todos.ts"

const list = (n: number, current: number): Todo[] =>
  Array.from({ length: n }, (_, i) => ({
    content: `T${i + 1}`,
    status: (i < current ? "completed" : i === current ? "in_progress" : "pending") as TodoStatus,
  }))

const call = (todos: unknown, at: number, status = "completed", id?: string) => ({
  id,
  type: "assistant",
  time: { created: at },
  content: [{ type: "tool", name: "todowrite", state: { status, input: { todos } }, time: { completed: at } }],
})

describe("todoList", () => {
  test("la lista vigente es la de la última llamada terminada", () => {
    const l = todoList([call(list(3, 0), 1000), call(list(3, 1), 3000), call(list(3, 2), 5000, "running")])!
    assert.equal(l.done, 1)
    assert.equal(l.total, 3)
    assert.equal(l.finished, false)
  })
  test("la tarea en curso cuenta desde la primera llamada que la puso en curso", () => {
    const l = todoList([call(list(3, 0), 1000), call(list(3, 1), 2000), call(list(3, 1), 3000)])!
    assert.equal(l.currentSince, 2000)
    assert.equal(l.started, 1000)
    assert.equal(l.updated, 3000)
  })
  test("una lista nueva (sin tareas en común) empieza de cero", () => {
    const other = [{ content: "Otra", status: "pending" }]
    const l = todoList([call(list(2, 2), 1000), call(other, 8000)])!
    assert.equal(l.started, 8000)
  })
  test("terminada cuando todas están hechas o canceladas", () => {
    const todos = [
      { content: "a", status: "completed" },
      { content: "b", status: "cancelled" },
    ]
    const l = todoList([call(todos, 1000)])!
    assert.equal(l.finished, true)
    assert.equal(l.cancelled, 1)
  })
  test("lo deshecho con revert no cuenta", () => {
    const l = todoList([call(list(3, 0), 1000, "completed", "m1"), call(list(3, 2), 2000, "completed", "m2")], "m2")!
    assert.equal(l.done, 0)
  })
  test("sin llamadas, lista vacía o datos raros: no hay lista", () => {
    assert.equal(todoList([]), undefined)
    assert.equal(todoList([call([], 1000)]), undefined)
    assert.equal(todoList([call("no es una lista", 1000)]), undefined)
  })
  test("tareas sin texto se ignoran y un estado desconocido pasa a pendiente", () => {
    const l = todoList([call([{ content: "" }, { content: "x", status: "rara" }, 7], 1000)])!
    assert.deepEqual(l.todos, [{ content: "x", status: "pending" }])
  })
})

describe("visibleTodos", () => {
  const rows = (v: ReturnType<typeof visibleTodos>) => v.shown.length + (v.hiddenDone ? 1 : 0) + (v.hiddenPending ? 1 : 0)

  test("una lista corta se enseña entera", () => {
    assert.deepEqual(visibleTodos(list(5, 2)), { hiddenDone: 0, shown: list(5, 2), hiddenPending: 0 })
  })
  for (const [n, current] of [
    [12, 0],
    [12, 7],
    [12, 11],
    [7, 6],
    [20, 10],
  ]) {
    test(`lista de ${n} con la ${current + 1}ª en curso: cabe en 6 filas y se ve la que está en curso`, () => {
      const v = visibleTodos(list(n, current))
      assert.ok(rows(v) <= 6, `${rows(v)} filas`)
      assert.ok(v.shown.some((t) => t.status === "in_progress"))
      assert.equal(v.hiddenDone + v.shown.length + v.hiddenPending, n)
    })
  }
  test("12 tareas con la 8ª en curso: como en el preview", () => {
    const v = visibleTodos(list(12, 7))
    assert.equal(v.hiddenDone, 6)
    assert.deepEqual(
      v.shown.map((t) => t.content),
      ["T7", "T8", "T9", "T10"],
    )
    assert.equal(v.hiddenPending, 2)
  })
  test("sin tarea en curso se centra en la primera pendiente", () => {
    const todos = list(10, 10).map((t, i) => (i >= 6 ? { ...t, status: "pending" as TodoStatus } : t))
    const v = visibleTodos(todos)
    assert.ok(v.shown.some((t) => t.content === "T7"))
  })
})
