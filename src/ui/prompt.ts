// El cuadro de texto de opencode. No da a los plugins el modo elegido (Build, Plan…), así que se lee de lo que pinta.

/** Las piezas de dentro de una, aunque aún no tenga */
const kidsOf = (n: any): any[] => n?.getChildren?.() ?? []
const isInput = (n: any) => String(n.id).startsWith("textarea")

/** El modo: el primer texto que pinta el cuadro después del área de texto (aunque esté escondido, lo sigue actualizando) */
export const readMode = (prompt: any): string => {
  const stack: any[] = [prompt]
  while (stack.length) {
    const kids = kidsOf(stack.pop())
    const i = kids.findIndex(isInput)
    if (i < 0) {
      stack.push(...kids)
      continue
    }
    const rest: any[] = kids.slice(i + 1)
    while (rest.length) {
      const m = rest.shift()
      let text = ""
      try {
        text = m.plainText ?? ""
      } catch {}
      if (text.trim()) return text.trim()
      rest.unshift(...kidsOf(m))
    }
    return ""
  }
  return ""
}

/** El cuadro de texto, buscándolo por toda la pantalla: la caja con borde solo a la izquierda que tiene dentro el área de texto */
export const findComposer = (root: any): any => {
  const stack: any[] = [[root, undefined]]
  while (stack.length) {
    const [n, box] = stack.pop()
    if (isInput(n) && box) return box
    const b = n.border
    const inside = Array.isArray(b) && b.length === 1 && b[0] === "left" ? n : box
    for (const c of kidsOf(n)) stack.push([c, inside])
  }
}
