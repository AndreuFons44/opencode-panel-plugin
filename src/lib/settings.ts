// Ajustes del panel: qué secciones se ven, en qué orden y las opciones de cada una.
//
// Todo sale de una sola lista (SECTION_DEFS). El menú /panel-settings se genera a partir de ella y cada
// sección solo lee su valor. Para añadir una opción basta con añadirla aquí.
//
// Los valores se buscan por capas, de abajo arriba:
//   1. los de serie (esta lista)
//   2. el archivo de configuración (opcional, escrito a mano)
//   3. lo elegido en /panel-settings (guardado con opencode; manda sobre lo demás)
// Lo que no se reconoce (secciones, opciones o valores que ya no existen) se ignora sin romper nada.

import { KEEP_CHOICES } from "./keep.ts"

export type OptionDef = {
  key: string
  title: string
  /** Una frase de qué hace */
  description: string
  values: readonly string[]
  /** Nombre visible de cada valor (mismo orden que values) */
  labels: readonly string[]
  default: string
  /** Cabecera bajo la que sale en el menú. Las mismas en todas las secciones y en este orden: Aspecto, Contenido, Al acabar */
  group: string
}

export type SectionDef = {
  id: string
  title: string
  /** Si se ve de serie (las apagadas siguen saliendo en el menú) */
  on: boolean
  /** No es una sección del panel (p. ej. la barra de conversación): no entra en el orden de secciones */
  extra?: true
  /** No se puede ocultar (los ajustes generales) */
  always?: true
  /** Descripción de la fila «Mostrar», si no es la de una sección del panel */
  showDescription?: string
  options: readonly OptionDef[]
}

const opt = (
  group: string,
  key: string,
  title: string,
  description: string,
  pairs: [string, string][],
  def: string,
): OptionDef => ({
  group,
  key,
  title,
  description,
  values: pairs.map((p) => p[0]),
  labels: pairs.map((p) => p[1]),
  default: def,
})

/** Grosor de una barra: normal ███, mediana ▀▀▀, fina ━━━ u oculta (la misma en todas las secciones) */
const BAR_VALUES: [string, string][] = [["normal", "gruesa"], ["medium", "mediana"], ["thin", "fina"], ["hidden", "oculta"]]

/** Las secciones en su orden de serie, con sus opciones */
export const SECTION_DEFS: readonly SectionDef[] = [
  {
    id: "model",
    title: "Modelo",
    on: true,
    options: [
      opt(
        "Aspecto",
        "look",
        "Cómo se ve",
        "Completo, con una fila para cada dato, o en una línea: el nombre y el esfuerzo",
        [["full", "completo"], ["line", "en una línea"]],
        "full",
      ),
      opt("Contenido", "mode", "Modo", "El modo de opencode elegido (Build, Plan…)", [["shown", "visible"], ["hidden", "oculto"]], "hidden"),
      opt("Contenido", "limit", "Contexto máximo", "Cuántos tokens le caben", [["shown", "visible"], ["hidden", "oculto"]], "hidden"),
      opt("Contenido", "others", "Otros modelos usados", "Los demás que han respondido en la conversación", [["shown", "visibles"], ["hidden", "ocultos"]], "hidden"),
    ],
  },
  {
    id: "context",
    title: "Contexto",
    on: true,
    options: [
      opt("Aspecto", "bar", "Barra de uso", "Cuánto del contexto está ocupado", BAR_VALUES, "normal"),
      opt("Contenido", "legend", "Lista de categorías", "El desglose de qué lo ocupa, con sus tokens", [["shown", "visible"], ["hidden", "oculto"]], "shown"),
      opt(
        "Contenido",
        "details",
        "Detalle de cada categoría",
        "Cómo se ve lo que hay dentro de cada categoría: con un clic en una ventana, o en el propio panel",
        [["window", "en una ventana"], ["toggle", "desplegable"], ["open", "siempre abierto"], ["hidden", "oculto"]],
        "window",
      ),
      opt("Contenido", "free", "Espacio libre y reserva", "Lo que queda libre y lo que opencode reserva para compactar", [["shown", "visible"], ["hidden", "oculto"]], "shown"),
      opt("Contenido", "note", "Nota de compactación", "La línea «compacta al llegar a…»", [["shown", "visible"], ["hidden", "oculta"]], "shown"),
    ],
  },
  {
    id: "tools",
    title: "Herramientas",
    on: true,
    options: [
      opt(
        "Contenido",
        "count",
        "Cuántas se ven",
        "Todas las usadas en la sesión o solo las 5 primeras (el resto se resume en «▸ N más»)",
        [["all", "todas"], ["top", "las 5 primeras"]],
        "all",
      ),
      opt("Contenido", "sort", "Orden", "Primero las más usadas o las que más han tardado", [["count", "por usos"], ["time", "por tiempo"]], "count"),
      opt("Contenido", "time", "Tiempo de cada una", "Lo que han tardado todas sus llamadas", [["shown", "visible"], ["hidden", "oculto"]], "hidden"),
      opt("Contenido", "failure", "Último fallo", "Debajo de la última herramienta que falló, por qué", [["shown", "visible"], ["hidden", "oculto"]], "hidden"),
    ],
  },
  {
    id: "mcp",
    title: "MCP",
    on: true,
    options: [
      opt(
        "Contenido",
        "usage",
        "Uso en la sesión",
        "Cuántas veces se ha usado cada servidor y qué funciones (oculto: solo el estado)",
        [["detail", "veces y funciones"], ["count", "solo veces"], ["hidden", "oculto"]],
        "detail",
      ),
      opt(
        "Contenido",
        "errors",
        "Errores",
        "Por qué no conecta un servidor: en una línea, recortado, o entero en las que hagan falta",
        [["cut", "una línea"], ["full", "enteros"]],
        "cut",
      ),
    ],
  },
  { id: "skills", title: "Skills", on: true, options: [] },
  {
    id: "limits",
    title: "Límites de uso",
    on: true,
    options: [
      opt("Aspecto", "bar", "Barra de uso", "Cuánto has gastado de cada límite", BAR_VALUES, "normal"),
      opt(
        "Contenido",
        "windows",
        "Qué límites se ven",
        "El de la sesión de 5 horas, el de la semana o los dos",
        [["both", "los dos"], ["five", "solo 5 h"], ["week", "solo la semana"]],
        "both",
      ),
      opt(
        "Contenido",
        "reset",
        "Cuándo se reinicia",
        "En cada límite: lo que falta («en 2h 10m») o la hora («a las 18:00»)",
        [["in", "lo que falta"], ["at", "la hora"]],
        "in",
      ),
      opt(
        "Contenido",
        "extra",
        "Uso extra",
        "Si puedes seguir, pagando aparte, al llegar al límite. Mientras se está cobrando sale siempre",
        [["shown", "visible"], ["hidden", "oculto"]],
        "hidden",
      ),
    ],
  },
  {
    id: "usage",
    title: "Consumo de la sesión",
    on: true,
    options: [
      opt(
        "Contenido",
        "cost",
        "Coste en dólares",
        "Lo que lleva gastado la sesión, según opencode. Con la suscripción de Claude o modelos locales es 0 y no sale",
        [["shown", "visible"], ["hidden", "oculto"]],
        "shown",
      ),
      opt(
        "Contenido",
        "cache",
        "Caché",
        "Lo leído, lo escrito y el acierto: entera, en una fila que se abre con un clic, u oculta",
        [["full", "entera"], ["fold", "plegada"], ["hidden", "oculta"]],
        "full",
      ),
      opt("Contenido", "subagents", "Subagentes", "Los tokens de los subagentes, que no están en el total de la sesión", [["shown", "visibles"], ["hidden", "ocultos"]], "hidden"),
    ],
  },
  {
    id: "speed",
    title: "Velocidad",
    on: true,
    options: [
      opt("Contenido", "chart", "Gráfico", "Una barrita por turno con su velocidad", [["shown", "visible"], ["hidden", "oculto"]], "shown"),
      opt("Contenido", "wait", "Cuánto tarda en empezar", "En el último turno, desde que lo pides hasta que empieza a responder", [["shown", "visible"], ["hidden", "oculto"]], "hidden"),
    ],
  },
  {
    id: "history",
    title: "Historial",
    on: true,
    options: [
      opt("Contenido", "chart", "Gráfico", "Una barrita por turno con lo que ha escrito", [["shown", "visible"], ["hidden", "oculto"]], "shown"),
      opt("Contenido", "rows", "Cuántos turnos se ven", "Los últimos turnos de la lista", [["3", "3"], ["6", "6"], ["10", "10"]], "6"),
      opt("Contenido", "show", "Qué enseña cada turno", "Sus tokens y su velocidad, o lo que pediste y lo que tardó", [["tokens", "los tokens"], ["asked", "lo que pediste"]], "tokens"),
    ],
  },
  {
    id: "review",
    title: "Revisión de código",
    on: true,
    options: [
      opt("Aspecto", "bar", "Barra de progreso", "Con varios revisores a la vez, cuántos han acabado; con uno solo no sale", BAR_VALUES, "hidden"),
      opt(
        "Contenido",
        "agents",
        "Agentes revisores",
        "Además de /review, los agentes con «revis» o «review» en el nombre",
        [["shown", "visibles"], ["hidden", "ocultos"]],
        "shown",
      ),
      opt(
        "Contenido",
        "doing",
        "Qué está haciendo",
        "Mientras revisa: si piensa, si escribe o qué herramienta usa",
        [["shown", "visible"], ["hidden", "oculto"]],
        "shown",
      ),
      opt(
        "Al acabar",
        "keep",
        "Cuánto se queda a la vista",
        "La revisión acabada, con su resultado",
        KEEP_CHOICES,
        "5m",
      ),
    ],
  },
  {
    id: "changes",
    title: "Cambios sin commit",
    // Apagada de serie: no a todo el mundo le interesa ver los archivos
    on: false,
    options: [
      opt("Aspecto", "group", "Agrupar por carpeta", "Los archivos debajo de su carpeta, como en el inspector", [["yes", "sí"], ["no", "no"]], "yes"),
      opt(
        "Contenido",
        "files",
        "Lista de archivos",
        "Los que tienen cambios: con más de 5, desplegable (clic en «más»); siempre entera; o solo cuántos son",
        [["toggle", "desplegable"], ["full", "entera"], ["total", "solo el total"]],
        "toggle",
      ),
    ],
  },
  {
    id: "background",
    title: "En segundo plano",
    on: true,
    options: [
      opt(
        "Contenido",
        "text",
        "Textos largos",
        "Nombre, encargo y lo que está haciendo cada tarea: en una línea, recortados, o enteros (lo que está haciendo, hasta 2 líneas)",
        [["cut", "recortados"], ["full", "enteros"]],
        "cut",
      ),
      opt(
        "Al acabar",
        "keep",
        "Tareas terminadas",
        "Cuánto se quedan a la vista las tareas que acaban, con ✓ / ✗ y su resumen",
        [["1m", "1 minuto"], ["5m", "5 minutos"], ["none", "no se quedan"]],
        "1m",
      ),
    ],
  },
  {
    id: "todos",
    title: "Tareas",
    on: true,
    options: [
      opt("Aspecto", "bar", "Barra de progreso", "Cuántas tareas están hechas", BAR_VALUES, "normal"),
      opt(
        "Contenido",
        "long",
        "Lista larga",
        "Con más de 6 tareas: recortada, desplegable (clic en «más» para verla entera) o entera siempre",
        [["cut", "recortada"], ["toggle", "desplegable"], ["full", "entera"]],
        "toggle",
      ),
      opt(
        "Contenido",
        "done",
        "Tareas hechas",
        "Al recortar la lista: si las hechas siguen a la vista o se resumen en «✓ N hechas más»",
        [["shown", "visibles"], ["hidden", "se resumen"]],
        "shown",
      ),
      opt("Al acabar", "keep", "Cuánto se queda a la vista", "La lista terminada, con su resumen", KEEP_CHOICES, "5m"),
    ],
  },
  {
    id: "general",
    title: "General",
    on: true,
    extra: true,
    always: true,
    options: [
      opt("Aspecto", "brand", "Nombre del proveedor", "La franja de arriba del panel: «● Claude», «● OpenAI», «● Ollama»…", [["shown", "visible"], ["hidden", "oculto"]], "shown"),
      opt(
        "Aspecto",
        "color",
        "Color del panel",
        "El de la franja, los gráficos y el esfuerzo: el del proveedor o el de tu tema",
        [["brand", "el del proveedor"], ["theme", "el del tema"]],
        "brand",
      ),
      opt(
        "Aspecto",
        "gap",
        "Separación entre secciones",
        "Lo que hay entre una sección y la siguiente",
        [["none", "ninguna"], ["normal", "un espacio"], ["line", "una raya"], ["double", "dos espacios"]],
        "normal",
      ),
      opt(
        "Ajustes rápidos",
        "gear",
        "Botón de ajustes por sección",
        "El ⛯ que sale al pasar el ratón por una sección o por la barra. Oculto, todo se cambia desde /panel-settings",
        [["shown", "visible"], ["hidden", "oculto"]],
        "shown",
      ),
    ],
  },
  {
    id: "topbar",
    title: "Barra de conversación",
    on: true,
    extra: true,
    showDescription: "Si la barra sale encima del cuadro de texto",
    options: [
      opt(
        "General",
        "home",
        "En la pantalla de inicio",
        "También encima del cuadro de texto al empezar, antes de la primera pregunta",
        [["shown", "visible"], ["hidden", "oculta"]],
        "shown",
      ),
      opt(
        "Aspecto",
        "background",
        "Color de fondo",
        "Cuándo se pinta el fondo con el color de la marca del modelo",
        [["working", "al trabajar"], ["always", "siempre"], ["never", "nunca"]],
        "working",
      ),
      opt(
        "Aspecto",
        "repeated",
        "Datos que opencode repite",
        "Esconde la línea «Build · modelo» del cuadro y el consumo de abajo, que ya salen en la barra. Al quitar la barra vuelven",
        [["hidden", "ocultos"], ["shown", "visibles"]],
        "hidden",
      ),
      opt("Contenido", "mode", "Modo", "El modo de opencode (Build, Plan…) delante del modelo, con su color", [["shown", "visible"], ["hidden", "oculto"]], "hidden"),
      opt("Contenido", "provider", "Conexión", "Con qué se conecta el modelo (Claude Agent, Ollama…)", [["shown", "visible"], ["hidden", "oculto"]], "shown"),
      opt("Contenido", "effort", "Esfuerzo", "El nivel de razonamiento elegido", [["shown", "visible"], ["hidden", "oculto"]], "shown"),
      opt("Contenido", "limit", "Límite de 5 h", "El % usado de la ventana de 5 h de Claude (solo con suscripción)", [["shown", "visible"], ["hidden", "oculto"]], "shown"),
      opt(
        "Contenido",
        "changes",
        "Cambios sin commit",
        "Las líneas añadidas y quitadas sin commit: en una etiqueta encima de la barra o dentro de ella, junto al consumo. Sin cambios no sale",
        [["shown", "encima de la barra"], ["line", "en la barra"], ["hidden", "ocultos"]],
        "hidden",
      ),
      opt(
        "Avisos",
        "modeNotice",
        "Aviso al cambiar de modo",
        "Cómo avisa durante un par de segundos cuando cambias de modo: pestaña con el color del modo, etiqueta encima o la barra entera de color",
        [["label", "etiqueta encima"], ["tab", "pestaña de color"], ["flash", "barra de color"], ["hidden", "oculto"]],
        "tab",
      ),
      opt(
        "Avisos",
        "done",
        "Aviso al acabar",
        "Qué enseña unos segundos al terminar: «✓ listo en 34s», solo o con tok/s o con los tokens escritos",
        [["time", "solo el tiempo"], ["speed", "con tok/s"], ["tokens", "con tokens"], ["hidden", "oculto"]],
        "time",
      ),
    ],
  },
]

/** Las secciones del panel (las que se ordenan); las extra van aparte */
export const panelIds = (defs: readonly SectionDef[] = SECTION_DEFS) => defs.filter((d) => !d.extra).map((d) => d.id)

/** Lo que se guarda (y lo que puede traer el archivo de configuración): solo lo que difiere */
export type Saved = {
  order?: string[]
  on?: Record<string, boolean>
  values?: Record<string, Record<string, string>>
}

/** El resultado de juntar las capas: un valor para todo */
export type Resolved = {
  order: string[]
  on: Record<string, boolean>
  values: Record<string, Record<string, string>>
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v)

/** Si hay que preguntar a git por los cambios sin commit: los enseñan su sección y la barra de conversación */
export const wantsChanges = (r: Resolved) => r.on.changes || (r.on.topbar && r.values.topbar.changes !== "hidden")

/** Limpia algo leído de fuera (archivo o disco): se queda solo con lo que existe y es válido */
export function clean(raw: unknown, defs: readonly SectionDef[] = SECTION_DEFS): Saved {
  if (!isObj(raw)) return {}
  const ids = new Set(defs.map((d) => d.id))
  const always = new Set(defs.filter((d) => d.always).map((d) => d.id))
  const out: Saved = {}
  if (Array.isArray(raw.order)) {
    const order = [...new Set(raw.order.filter((id): id is string => typeof id === "string" && ids.has(id)))]
    if (order.length) out.order = order
  }
  if (isObj(raw.on)) {
    const on: Record<string, boolean> = {}
    for (const [id, v] of Object.entries(raw.on)) if (ids.has(id) && !always.has(id) && typeof v === "boolean") on[id] = v
    if (Object.keys(on).length) out.on = on
  }
  if (isObj(raw.values)) {
    const values: Record<string, Record<string, string>> = {}
    for (const def of defs) {
      const sec = raw.values[def.id]
      if (!isObj(sec)) continue
      for (const o of def.options) {
        const v = sec[o.key]
        if (typeof v === "string" && o.values.includes(v)) (values[def.id] ??= {})[o.key] = v
      }
    }
    if (Object.keys(values).length) out.values = values
  }
  return out
}

/**
 * Orden final: el elegido, y las secciones que no aparecen en él (nuevas en el plugin) en su sitio
 * de serie, justo detrás de la que tienen delante de serie.
 */
export function mergeOrder(defaultOrder: readonly string[], custom?: readonly string[]): string[] {
  if (!custom?.length) return [...defaultOrder]
  const out = custom.filter((id) => defaultOrder.includes(id))
  defaultOrder.forEach((id, i) => {
    if (out.includes(id)) return
    // Detrás de la anterior de serie que ya esté colocada; si no hay ninguna, al principio
    let at = 0
    for (let j = i - 1; j >= 0; j--) {
      const k = out.indexOf(defaultOrder[j])
      if (k >= 0) {
        at = k + 1
        break
      }
    }
    out.splice(at, 0, id)
  })
  return out
}

/** Los valores de serie, sin capas */
export function defaults(defs: readonly SectionDef[] = SECTION_DEFS): Resolved {
  return {
    order: panelIds(defs),
    on: Object.fromEntries(defs.map((d) => [d.id, d.on])),
    values: Object.fromEntries(defs.map((d) => [d.id, Object.fromEntries(d.options.map((o) => [o.key, o.default]))])),
  }
}

/** Junta las capas: serie < archivo < guardado */
export function resolve(layers: readonly Saved[], defs: readonly SectionDef[] = SECTION_DEFS): Resolved {
  const out = defaults(defs)
  for (const layer of layers) {
    if (layer.order) out.order = mergeOrder(panelIds(defs), layer.order)
    for (const [id, v] of Object.entries(layer.on ?? {})) if (id in out.on) out.on[id] = v
    // Solo valores que la opción todavía admite (uno guardado de una versión anterior se ignora)
    for (const [id, sec] of Object.entries(layer.values ?? {}))
      for (const [k, v] of Object.entries(sec)) {
        const opt = defs.find((d) => d.id === id)?.options.find((o) => o.key === k)
        if (opt?.values.includes(v)) out.values[id][k] = v
      }
  }
  return out
}

// ── Cambios (cada uno devuelve el nuevo Saved; base = serie + archivo, para saber qué es "cambio") ──

/** Cambia una opción; si vuelve al valor de partida, deja de guardarse */
export function setValue(saved: Saved, base: Resolved, section: string, key: string, value: string): Saved {
  const values = { ...saved.values, [section]: { ...saved.values?.[section] } }
  if (base.values[section]?.[key] === value) delete values[section][key]
  else values[section][key] = value
  if (!Object.keys(values[section]).length) delete values[section]
  return { ...saved, values }
}

/** Enciende o apaga una sección */
export function setOn(saved: Saved, base: Resolved, section: string, on: boolean): Saved {
  const next = { ...saved.on, [section]: on }
  if (base.on[section] === on) delete next[section]
  return { ...saved, on: next }
}

/** Mueve una sección arriba (-1) o abajo (+1) en el orden actual */
export function move(saved: Saved, current: Resolved, section: string, delta: number): Saved {
  const order = [...current.order]
  const i = order.indexOf(section)
  const j = i + delta
  if (i < 0 || j < 0 || j >= order.length) return saved
  ;[order[i], order[j]] = [order[j], order[i]]
  return { ...saved, order }
}

/**
 * Mueve una sección por encima o por debajo de la siguiente que se ve en el panel: las ocultas o sin datos que haya
 * en medio se saltan (si no, habría que pulsar varias veces sin ver ningún cambio)
 */
export function moveShown(saved: Saved, current: Resolved, section: string, delta: number, shown: (id: string) => boolean): Saved {
  const order = [...current.order]
  const from = order.indexOf(section)
  if (from < 0) return saved
  for (let to = from + delta; order[to] !== undefined; to += delta) {
    if (!shown(order[to]!)) continue
    order.splice(to, 0, ...order.splice(from, 1))
    return { ...saved, order }
  }
  return saved
}

/** Deja una sección como de partida (sus opciones y si se ve; el orden no se toca) */
export function resetSection(saved: Saved, section: string): Saved {
  const values = { ...saved.values }
  delete values[section]
  const on = { ...saved.on }
  delete on[section]
  return { ...saved, values, on }
}

// ── Lo que pinta el menú ──

/** Nombre visible de un valor */
export const labelOf = (o: OptionDef, value: string) => o.labels[o.values.indexOf(value)] ?? value

/** Cuántas opciones de una sección difieren de las de partida (contando si se ve o no) */
export function changes(current: Resolved, base: Resolved, section: string): number {
  const def = SECTION_DEFS.find((d) => d.id === section)
  let n = current.on[section] !== base.on[section] ? 1 : 0
  for (const o of def?.options ?? []) if (current.values[section]?.[o.key] !== base.values[section]?.[o.key]) n++
  return n
}

/** Si el orden difiere del de partida */
export const orderChanged = (current: Resolved, base: Resolved) => current.order.join() !== base.order.join()
