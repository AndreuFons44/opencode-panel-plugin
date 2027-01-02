# Capturas de la documentación

[Documentación](../README.md) › [Desarrollo](README.md)

Las imágenes de `docs/img` son capturas reales de opencode con el plugin instalado
(`~/.config/opencode/plugins/opencode-panel/`). Para que salgan iguales:

- **Una sesión limpia** solo para las capturas, movida con `opencode2 run -s <sesión> "…"` mientras la
  ventana de opencode está abierta en esa sesión: el panel se actualiza en vivo.
- **Los ajustes que quieras enseñar**, en
  `~/.local/state/opencode/latest/tui/plugin.opencode-panel.settings.json` (si lo borras, salen los de
  serie). Guarda antes el tuyo.
- **El menú abierto sin teclear**, con la variable `OPENCODE_PANEL_CAPTURA` al arrancar opencode (sin
  ella no hace nada):

  | Valor | Qué abre |
  | --- | --- |
  | `menu` | La primera pantalla del menú. |
  | `menu:barra` | El menú buscando «barra». |
  | `menu>orden` | Secciones y orden. |
  | `menu>context` | La pantalla de una sección, por su id (`context`, `tools`, `topbar`…). |
  | `tarjeta>limits` | La tarjeta rápida de una sección, por su id (`context`, `limits`, `topbar`…). |
  | `cambios` | El inspector de los cambios sin commit. |
  | `contexto` | La ventana del contexto. |
  | `contexto>files` | La ventana del contexto en un tipo, por su id (`system`, `tools`, `files`…). |
- **Tema claro**: como se explica en [Colores y temas](colores-y-temas.md).

Nombres de las imágenes: `seccion-<sección>.png` para cada sección del panel, `menu-<sección>.png`
para su pantalla de opciones, y `vista-…`, `barra-…`, `contexto-…` para el resto.
