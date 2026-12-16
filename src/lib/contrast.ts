// Contraste de colores: que lo que pinta el panel se lea con cualquier tema, claro u oscuro.
// Los colores del panel (categorías, marcas…) se pensaron para fondo negro; con un tema claro,
// un verde o un amarillo pastel casi no se ve. readable() los acerca al color del texto lo justo.
// Sin opencode: se puede probar.

/** Mezcla dos colores #rrggbb: t = 0 → a, t = 1 → b */
export function mixHex(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1, 7), 16)
  const pb = parseInt(b.slice(1, 7), 16)
  const ch = (shift: number) => {
    const x = (pa >> shift) & 255
    const y = (pb >> shift) & 255
    return Math.round(x + (y - x) * t)
  }
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0")}`
}

/** Luminancia relativa (WCAG) de un #rrggbb: 0 negro, 1 blanco */
export function luminance(hex: string): number {
  const v = parseInt(hex.slice(1, 7), 16)
  const ch = (shift: number) => {
    const c = ((v >> shift) & 255) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * ch(16) + 0.7152 * ch(8) + 0.0722 * ch(0)
}

/** Contraste WCAG entre dos colores: 1 (igual) a 21 (negro sobre blanco) */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x! + 0.05) / (y! + 0.05)
}

/** Si un fondo es claro (un tema claro) */
export const isLight = (hex: string) => luminance(hex) > 0.4

/**
 * El color tal cual si se lee sobre `bg` con al menos `min` de contraste; si no, mezclado con `toward`
 * (el color del texto del tema) lo justo para llegar. Con un tema oscuro, los colores no cambian.
 */
export function readable(color: string, bg: string, toward: string, min = 3): string {
  if (contrast(color, bg) >= min) return color
  for (let t = 0.1; t < 1; t += 0.1) {
    const c = mixHex(color, toward, t)
    if (contrast(c, bg) >= min) return c
  }
  return toward
}
