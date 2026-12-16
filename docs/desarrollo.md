# Desarrollo

[Proyecto](../README.md) · [Documentación](README.md) · [Instalación](instalacion.md) · [Secciones](secciones.md) · [Ajustes](ajustes.md) · [Barra de conversación](barra-conversacion.md) · **Desarrollo**

**En esta página:** [Comprobar los cambios](#comprobar-los-cambios) · [Estructura](#estructura) · [Añadir un ajuste](#añadir-un-ajuste) · [Textos que no caben](#textos-que-no-caben) · [Colores y temas](#colores-y-temas) · [Capturas de la documentación](#capturas-de-la-documentación) · [Ramas](#ramas) · [Publicar una versión](#publicar-una-versión)

## Comprobar los cambios

```bash
npm install        # solo instala los tipos, para comprobar
npm test           # tests de la lógica (src/lib)
npm run typecheck  # comprueba los tipos del plugin y de los tests
```

En cada PR y en cada push a `main` o `devel`, el workflow `.github/workflows/comprobar.yml` pasa los
tests y el typecheck en GitHub: la PR sale en verde o en rojo. Solo se fusiona en verde.

Los tests están en `test/`, uno por módulo de `src/lib/`, y prueban las funciones puras (formato,
límites, contexto, herramientas, MCP, segundo plano, tareas, ajustes, menú y barra). Usan el ejecutor
de tests de Node, que corre TypeScript directamente: hace falta **Node 22.18 o superior** y ningún
paquete más.

Para probarlo en opencode, copia `package.json` y `src/` a `~/.config/opencode/plugins/opencode-panel/`
(ver [Instalación desde el código](instalacion.md#instalar-desde-el-código)). No copies
`node_modules`: opencode pone su propio Solid y OpenTUI.

## Estructura

```
test/                   un archivo de tests por módulo de src/lib
src/
├─ index.tsx            entrada: registra el panel en sidebar.content
├─ lib/                 funciones puras, sin opencode (se pueden probar solas)
│  ├─ format.ts         números, tiempos, barras, minigráficos y recortes (fit, clip)
│  ├─ brands.ts         empresa y color del modelo, detección de modelos locales
│  ├─ limits.ts         límites de Claude a partir del rate_limit_info
│  ├─ tools.ts          herramientas usadas (MCP agrupado por servidor) y skills activadas
│  ├─ todos.ts          lista de tareas del modelo (todowrite), recorte de listas largas
│  ├─ jobs.ts           tareas en segundo plano en árbol (cada subagente con lo que lanza)
│  ├─ mcp.ts            estado y uso de cada servidor MCP
│  ├─ context-buckets.ts agrupa el desglose de contexto (herramientas, MCP, skills, memoria…)
│  ├─ settings.ts       lista de ajustes (SECTION_DEFS), capas y cambios
│  ├─ menu.ts           lo que enseña cada pantalla del menú /panel-settings
│  ├─ topbar.ts         textos, estados y recorte de la barra de conversación
│  └─ session.ts        contexto, turnos y velocidad a partir de los mensajes
├─ data/
│  ├─ snapshot.ts       junta todo lo que pinta el panel (una vez por cambio)
│  ├─ context-usage.ts  pide a opencode el desglose del contexto (API experimental)
│  ├─ jobs-store.ts     recuerda media hora las tareas terminadas (para los resúmenes)
│  ├─ settings-store.ts guarda los ajustes con opencode (en disco, entre sesiones)
│  └─ limits-store.ts   guarda en disco el último dato de cada ventana de límites
└─ ui/
   ├─ Panel.tsx         pinta las secciones en el orden de los ajustes
   ├─ menu/             menú /panel-settings y diálogo de detalle del contexto
   ├─ Topbar.tsx        barra de conversación (hueco "session.composer.top")
   ├─ parts.tsx         Title, Row, Note, Bar
   ├─ style.ts          ancho, colores y umbrales
   └─ sections/         una por sección (Header, Context, Todos, Tools, Background, Mcp…)
```

## Añadir un ajuste

Los ajustes salen de una sola lista, `SECTION_DEFS` en `src/lib/settings.ts`: secciones, orden, si se
ven de serie y las opciones de cada una. El menú `/panel-settings` se genera a partir de ella, así que
para añadir una opción basta con:

1. Añadirla a su sección en `SECTION_DEFS` (grupo, clave, título, ayuda, valores y valor de serie).
2. Leerla en su sección con `settings().current().values.<sección>.<clave>`.
3. Añadir un test en `test/settings.test.ts` si cambia cómo se resuelven los valores.

## Textos que no caben

El panel mide `WIDTH` columnas (34; las filas de la leyenda del contexto llegan a 35) y el menú, 54
por fila. Para que un texto no baje de línea junto a un valor a la derecha, recórtalo con
`fit(texto, ancho, …lo demás de la fila)`, de `src/lib/format.ts`: quita al ancho lo que ocupan los
prefijos y el valor, deja un espacio y pone `…` si no cabe.

## Colores y temas

opencode elige tema claro u oscuro según el fondo de la terminal, así que el panel tiene que leerse en
los dos. No pongas un color fijo directamente en `fg`: pásalo por `ink(color)`, de `src/ui/parts.tsx`.
Lo deja igual si ya se lee sobre el fondo del tema (contraste de 3:1 o más) y, si no (un verde pastel
en un tema claro), lo acerca al color del texto lo justo (`readable`, en `src/lib/contrast.ts`). Con
un tema oscuro, los colores del panel no cambian. Para un fondo de color, el texto encima va en negro o
blanco con `textOn(color)`, de `src/lib/brands.ts`.

Para probar un tema claro sin tocar la terminal, cambia su fondo antes de abrir opencode:

```powershell
[Console]::Write("$([char]27)]11;#fafafa$([char]7)$([char]27)]10;#1e1e1e$([char]7)"); opencode
```

y el tema en `~/.config/opencode/cli.json` (`"theme": { "name": "catppuccin" }`).

## Capturas de la documentación

Las imágenes de `docs/img` son capturas reales de opencode con el plugin instalado
(`~/.config/opencode/plugins/opencode-panel/`). Para que salgan iguales:

- **Una sesión limpia** solo para las capturas, movida con `opencode run -s <sesión> "…"` mientras la
  ventana de opencode está abierta en esa sesión: el panel se actualiza en vivo.
- **Los ajustes que quieras enseñar**, en
  `~/.local/state/opencode/latest/tui/plugin.opencode-panel.settings.json` (si lo borras, salen los de
  serie). Guarda antes el tuyo.
- **El menú abierto sin teclear**: arranca opencode con `OPENCODE_PANEL_CAPTURA=menu` y el menú se
  abre solo al empezar; con `OPENCODE_PANEL_CAPTURA=menu:barra`, ya buscando «barra». Sin la variable
  no hace nada.
- **Tema claro**: como se explica en [Colores y temas](#colores-y-temas).

## Ramas

| Rama | Para qué |
| --- | --- |
| `devel` | Donde se junta el trabajo. Cada cambio tiene su issue y su rama, y su PR va a `devel`. |
| `main` | Solo versiones. Recibe una PR de `devel` cuando toca sacar versión, y la fusiona el dueño del repo. |

- Una PR a `main` que no venga de `devel` sale en rojo (paso *rama* de Comprobar).
- La versión solo se publica desde `main`, al fusionar en él.
- La protección de ramas de GitHub (que nadie más pueda fusionar a `main`) no está disponible en un
  repo privado con el plan gratuito. Al hacerlo público, en **Settings → Rules → New branch ruleset**:
  para `main`, *Require a pull request* y *Require status checks* (`tests` y `rama`), con el dueño en
  la lista de *Bypass*; para `devel`, *Require status checks* (`tests`).

## Publicar una versión

La versión se publica sola al fusionar en `main`. El workflow `.github/workflows/release.yml` lee el
número de `package.json` y, si aún no hay una versión con ese número:

1. pasa los tests y el typecheck (si fallan, no publica nada),
2. crea la etiqueta `vX.Y.Z` y la versión en GitHub, con las notas sacadas de las PR fusionadas,
3. le adjunta `opencode-panel.zip`, con solo `package.json` y `src/` dentro de una carpeta `opencode-panel/`.

Si el número no ha cambiado, no hace nada: fusionar en `main` sin subirlo no saca versión.

Para sacar una:

1. Sube el número en una PR a `devel`: `npm version X.Y.Z --no-git-tag-version` (cambia
   `package.json` y `package-lock.json`).
2. Abre la PR de `devel` a `main` y fusiónala.

La última versión siempre se baja de
`https://github.com/AndreuFons44/opencode-panel-plugin/releases/latest/download/opencode-panel.zip`.

---

← [Barra de conversación](barra-conversacion.md)
