# Desarrollo

[Documentación](../README.md) › Desarrollo

Para tocar el código del plugin.

| Página | Para qué |
| --- | --- |
| [Estructura del código](estructura.md) | Qué hay en cada carpeta y archivo. |
| [Añadir un ajuste](anadir-un-ajuste.md) | Una opción nueva en el menú, y textos que no caben. |
| [Colores y temas](colores-y-temas.md) | Que los colores se lean en temas claros y oscuros. |
| [Capturas](capturas.md) | Rehacer las imágenes de la documentación. |
| [Ramas y versiones](ramas-y-versiones.md) | A qué rama va cada cambio y cómo sale una versión. |

## Comprobar los cambios

```bash
npm install        # solo instala los tipos, para comprobar
npm test           # tests de la lógica (src/lib)
npm run typecheck  # comprueba los tipos del plugin y de los tests
```

En cada PR y en cada push a `main` o `devel`, el workflow `.github/workflows/comprobar.yml` pasa los
tests y el typecheck en GitHub: la PR sale en verde o en rojo. Solo se fusiona en verde.

Los tests están en `test/`, uno por módulo de `src/lib/`, y prueban las funciones puras (formato,
límites, contexto, herramientas, MCP, segundo plano, tareas, revisión de código, ajustes, menú y barra). Usan el ejecutor
de tests de Node, que corre TypeScript directamente: hace falta **Node 22.18 o superior** y ningún
paquete más.

Para probarlo en opencode, copia `package.json` y `src/` a `~/.config/opencode/plugins/opencode-panel/`
(ver [Instalación desde el código](../empezar/instalacion.md#instalar-desde-el-código)). No copies
`node_modules`: opencode pone su propio Solid y OpenTUI.

## Documentación

La documentación vive en `docs/` y se cambia en la misma PR que el código. Cada página es corta y de
una sola cosa; las capturas van en `docs/img/`. El orden del menú lateral de la web está en
`docs/menu.json`: si añades una página, añádela ahí también.

La web pública (Astro Starlight) se genera desde `docs/` de la rama `main` en el repositorio
[opencode-panel-docs](https://github.com/AndreuFons44/opencode-panel-docs).
