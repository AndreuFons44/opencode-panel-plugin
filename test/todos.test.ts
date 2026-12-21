import { describe, test } from "node:test"
import assert from "node:assert/strict"
import {
  finishedText,
  hiddenDoneText,
  hiddenPendingText,
  hiddenText,
  todoBar,
  todoList,
  todosTitle,
  todosVisible,
  visibleTodos,
  type Todo,
  type TodoList,
  type TodoStatus,
} from "../src/lib/todos.ts"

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
  test("la lista empieza en su primera llamada y se actualiza con la última", () => {
    const l = todoList([call(list(3, 0), 1000), call(list(3, 1), 2000), call(list(3, 1), 3000)])!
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

describe("lo que pinta la sección Tareas", () => {
  const summary = (todos: Todo[], extra: Partial<TodoList> = {}): TodoList => {
    const done = todos.filter((t) => t.status === "completed").length
    const cancelled = todos.filter((t) => t.status === "cancelled").length
    return { todos, done, cancelled, total: todos.length, started: 1000, updated: 52_000, finished: done + cancelled === todos.length, ...extra }
  }

  test("se ve mientras hay trabajo, y 5 minutos después de terminar", () => {
    assert.equal(todosVisible(undefined, 0), false)
    assert.equal(todosVisible(summary(list(4, 1)), 10 ** 9), true)
    const fin = summary(list(4, 4))
    assert.equal(todosVisible(fin, fin.updated + 299_999), true)
    assert.equal(todosVisible(fin, fin.updated + 300_000), false)
  })
  test("al acabar se puede quedar más, menos, siempre o nada; en marcha se ve siempre", () => {
    const fin = summary(list(4, 4))
    const shown = (keep: string, ms: number) => todosVisible(fin, fin.updated + ms, keep)
    assert.deepEqual([shown("1m", 59_999), shown("1m", 60_000)], [true, false])
    assert.deepEqual([shown("15m", 899_999), shown("15m", 900_000)], [true, false])
    assert.deepEqual([shown("session", 10 ** 12), shown("none", 0)], [true, false])
    assert.equal(todosVisible(summary(list(4, 1)), 10 ** 12, "none"), true)
  })
  test("barra: los cuatro tramos suman el ancho", () => {
    const todos: Todo[] = [
      { content: "a", status: "completed" },
      { content: "b", status: "in_progress" },
      { content: "c", status: "cancelled" },
      { content: "d", status: "pending" },
    ]
    assert.deepEqual(todoBar(todos, 34), { done: 9, doing: 8, cancelled: 9, rest: 8 })
    // Sin pendientes no puede quedar ninguna celda gris (antes salía 11 + 11 + 11 y sobraba 1)
    assert.equal(todoBar(todos.slice(0, 3), 34).rest, 0)
    for (const n of [1, 3, 7, 12]) {
      const b = todoBar(list(n, Math.floor(n / 2)), 34)
      assert.equal(b.done + b.doing + b.cancelled + b.rest, 34, `lista de ${n}`)
    }
    assert.deepEqual(todoBar(list(4, 4), 34), { done: 34, doing: 0, cancelled: 0, rest: 0 })
    assert.deepEqual(todoBar([], 34), { done: 0, doing: 0, cancelled: 0, rest: 34 })
  })
  test("título: progreso, canceladas o todo hecho", () => {
    assert.deepEqual(todosTitle(summary(list(5, 2))), { text: "2 de 5 · 40%", allDone: false })
    const withCancelled = summary([
      { content: "a", status: "completed" },
      { content: "b", status: "cancelled" },
      { content: "c", status: "pending" },
    ])
    assert.equal(todosTitle(withCancelled).text, "1 de 3 · ■ 1")
    assert.deepEqual(todosTitle(summary(list(4, 4))), { text: "4 de 4 ✓", allDone: true })
  })
  test("resumen al terminar y filas de lo oculto", () => {
    assert.equal(finishedText(summary(list(4, 4)), 68_000), "terminada hace 16s · 51s")
    assert.equal(hiddenDoneText(1), "✓ 1 hecha más")
    assert.equal(hiddenDoneText(6), "✓ 6 hechas más")
    assert.equal(hiddenPendingText(2), "○ 2 pendientes más")
  })
})

describe("hiddenText: lo oculto se nombra por lo que es", () => {
  const t = (status: Todo["status"]) => ({ content: status, status })
  test("todas hechas, todas pendientes o mezcladas", () => {
    assert.equal(hiddenText([t("completed"), t("completed")]), "✓ 2 hechas más")
    assert.equal(hiddenText([t("pending")]), "○ 1 pendiente más")
    assert.equal(hiddenText([t("pending"), t("completed"), t("cancelled")]), "… 3 más")
  })
  test("el modelo marca las del final antes que las del medio: no salen como pendientes", () => {
    const list = (["completed", "in_progress", "pending", "pending", "pending", "completed", "completed", "completed"] as const).map(t)
    const v = visibleTodos(list)
    assert.equal(hiddenText(list.slice(list.length - v.hiddenPending)), "✓ 3 hechas más")
  })
})

describe("visibleTodos con las hechas a la vista (keepDone)", () => {
  test("una lista corta, igual", () => {
    assert.deepEqual(visibleTodos(list(5, 2), 6, true), { hiddenDone: 0, shown: list(5, 2), hiddenPending: 0 })
  })
  test("no oculta ninguna hecha y siempre se ve la tarea en curso", () => {
    for (const [n, current] of [[12, 0], [12, 7], [12, 11], [20, 10], [7, 6]]) {
      const v = visibleTodos(list(n, current), 6, true)
      assert.equal(v.hiddenDone, 0)
      assert.ok(v.shown.some((t) => t.status === "in_progress"), `${n}/${current}`)
      assert.equal(v.shown.length + v.hiddenPending, n)
    }
  })
  test("al principio de la lista: cabe en 6 filas", () => {
    const v = visibleTodos(list(12, 0), 6, true)
    assert.equal(v.shown.length, 5)
    assert.equal(v.hiddenPending, 7)
  })
  test("12 tareas con la 8ª en curso: las 7 hechas, la 8ª y dos más", () => {
    const v = visibleTodos(list(12, 7), 6, true)
    assert.deepEqual(v.shown.map((t) => t.content), ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10"])
    assert.equal(v.hiddenPending, 2)
  })
  test("si solo quedaría una oculta, se enseña", () => {
    const v = visibleTodos(list(12, 8), 6, true)
    assert.equal(v.hiddenPending, 0)
    assert.equal(v.shown.length, 12)
  })
})
