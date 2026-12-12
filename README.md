# opencode-usage-plugin

Plugin para **opencode 2** (`opencode2`) que añade un panel en la barra lateral de cada sesión con
lo que estás gastando y lo que está pasando: modelo, contexto, trabajos en segundo plano, tareas,
herramientas, MCP, skills, límites de la suscripción de Claude, consumo y velocidad.

Dentro de opencode el plugin se llama `usage-hud`.

```
 Claude                       Sonnet 5
Modelo
  Conexión                Claude Agent
Contexto              75.3k/1M · 7.5%
████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
■ Prompt del sistema        8.1k  0.8%
■ Herram. del sistema      12.4k  1.2%
■ Mensajes                 54.8k  5.5%
  Espacio libre             770k   77%
  compacta al llegar a 850k (85%)

Límites Claude
  Sesión (5 h)                    45%
  Semana                          12%
…
En segundo plano            1 activa
◉ General                      ↻ 32s
  ⟳ shell · npm test        2 herram.
  ✓ 2 comandos · ✗ 1

Tareas                  2 de 5 · 40%
✓ Leer la configuración
✓ Revisar los textos largos del panel
  para que no se descuadren
▸ Probar con Sonnet
○ Subir los cambios
```

## Secciones

De arriba abajo, por grupos: con qué se trabaja (modelo y contexto), qué se ha usado en la sesión
(herramientas, MCP, skills), cuánto se gasta (límites, consumo, velocidad, historial) y, al final, qué
está pasando ahora (segundo plano y tareas). Las marcadas con *(si hay)* solo salen cuando tienen algo que enseñar.

| Sección | Qué muestra |
| --- | --- |
| **Cabecera y Modelo** | Empresa, modelo, proveedor y nivel de esfuerzo. |
| **Contexto** | Barra y desglose por categorías al estilo `/context` de Claude Code (prompt del sistema, herramientas, MCP, memoria, skills, mensajes…), espacio libre, reserva y a partir de cuánto se compacta. `≈` cuando el desglose es estimado. Barra normal, fina u oculta; el detalle de cada categoría, oculto, desplegable con un clic o siempre abierto (ver **Ajustes**). |
| **Herramientas** | Llamadas por herramienta, errores y la que se está ejecutando. |
| **MCP** *(si hay)* | Estado de cada servidor (conectado, fallo, pide login…) y cuántas veces se ha usado cada herramienta. |
| **Skills** | Las activadas en la sesión. |
| **Límites Claude** *(si aplica)* | Ventanas de 5 h y semanal de la suscripción de Claude y cuándo se reinician. |
| **Consumo, Velocidad e Historial** | Tokens de la sesión, acierto de caché, tokens/s y los últimos turnos. |
| **En segundo plano** *(si hay)* | Subagentes y comandos lanzados en segundo plano. Cada subagente muestra en qué anda y, dentro, lo que ha lanzado él; lo terminado se resume en una línea. |
| **Tareas** *(si hay)* | La lista que se hace el modelo con `todowrite`: progreso, tarea en curso resaltada, hechas y canceladas tachadas; el texto largo baja de línea. Las listas largas se recortan sin perder la tarea en curso. |

## Ajustes (HUD settings)

Escribe `/hud-settings` en opencode, o busca «HUD settings» en la paleta de comandos.

```
HUD settings                  → Panel: Secciones y orden · Secciones: una entrada por sección
HUD settings › Contexto       → Sección · Barra y desglose · Extras
Contexto › Barra              → normal · fina · sin barra
```

- **Arriba:** el título con `esc` a la derecha (clic para cerrar) y un **buscador**. En la primera
  pantalla busca en todo: «barra» lleva a Contexto › Barra. Sin acentos y por palabras.
- Las filas van bajo su cabecera de grupo y la frase de ayuda sale bajo la fila elegida.
- **Teclas:** ↑↓ moverse, Enter entrar o elegir, Esc volver (o vaciar el buscador; en la primera
  pantalla, cerrar), ←/→ cambiar el valor de una opción sin entrar, ctrl+r restablecer (todo, la
  disposición o la sección, según la pantalla). Con el ratón, clic en una fila; clic fuera cierra.
- **Secciones y orden:** todas las secciones salen, también las apagadas (`[✓]` se ve, `[ ]` no).
  Espacio para ver u ocultar, shift+↑↓ para moverla.
- Lo cambiado respecto a lo de serie se marca con ●. Los cambios se ven al momento.
- **Se guarda solo** con el almacenamiento de plugins de opencode: sigue igual al cerrar y volver a
  abrir opencode, y se sincroniza entre ventanas abiertas.

Opciones de cada sección (de serie, el primer valor):

| Sección | Opción | Valores |
| --- | --- | --- |
| Contexto | Barra | normal ███ · mediana ▀▀▀ · fina ━━━ · sin barra |
| Contexto | Desglose | con desglose · sin desglose |
| Contexto | Detalle | oculto · desplegable (clic en la categoría ▸/▾) · siempre abierto |
| Contexto | Libre y reserva | se ven · ocultas |
| Contexto | Nota de compactación | se ve · oculta |
| MCP | Uso en la sesión | veces y funciones · solo veces · oculto (solo el estado) |
| Límites Claude | Barra | normal · mediana · fina · sin barra |
| Tareas | Barra | normal · mediana · fina · sin barra |

En modo desplegable, la fila «y N más» abre un diálogo con todo lo que ha mandado opencode.

## Barra de la conversación

Una línea justo encima del cuadro de texto, a todo su ancho, con el modelo y el contexto de un vistazo:

```
● Plan · Sonnet 5 · Claude Agent · alto                                      25.3k/1M · 3%  5h 30%
◉ Plan · Sonnet 5 trabajando 12s · shell · 84 tok/s                         27k/1M · 3%  5h 31%
✓ Plan · Sonnet 5 listo en 34s
```

Mientras la IA trabaja se tiñe con el color de la marca del modelo. Al acabar enseña unos segundos
cuánto ha tardado. Si la ventana es estrecha se quitan trozos: primero el esfuerzo, luego el
proveedor y luego el 5 h. Se ajusta en **HUD settings › Barra de la conversación** (de serie
encendida mientras se prueba):

| Opción | Valores |
| --- | --- |
| Fondo | al trabajar · siempre de la marca · nunca |
| Proveedor / Esfuerzo / Límite de 5 h | se ve · oculto |
| Modo | se ve · oculto (Build, Plan… delante del modelo, con el color del modo) |
| Aviso al cambiar de modo | etiqueta encima («Modo Plan» encima de la barra) · pestaña de color («Plan» encima, con el fondo del color del modo) · barra de color (la barra entera del color del modo con «◆ Modo Plan», sin fila extra) · no |
| Lo que repite opencode | oculto · se ve (con la barra puesta, esconde «Build · modelo · proveedor» del cuadro y el «26K (3%)» de abajo; al quitar la barra vuelven) |
| Al acabar | solo el tiempo · con tok/s (velocidad, como el chat) · con tokens (total escrito en el turno) · no |

## Requisitos

- opencode **2.x** (probado con 2.5.1). No funciona con opencode 1.x: la API de plugins es otra.

## Instalar

Copia `package.json` y la carpeta `src/` (sin `node_modules`) a la carpeta de plugins de opencode.

Windows (PowerShell):

```powershell
git clone https://github.com/AndreuFons44/opencode-usage-plugin.git
New-Item -ItemType Directory -Force "$HOME\.config\opencode\plugins\usage-hud"
Copy-Item -Recurse -Force opencode-usage-plugin\package.json, opencode-usage-plugin\src "$HOME\.config\opencode\plugins\usage-hud\"
```

macOS / Linux:

```bash
git clone https://github.com/AndreuFons44/opencode-usage-plugin.git
mkdir -p ~/.config/opencode/plugins/usage-hud
cp -r opencode-usage-plugin/package.json opencode-usage-plugin/src ~/.config/opencode/plugins/usage-hud/
```

Abre `opencode2`: `opencode2 plugin list` debe mostrar `usage-hud`. Si opencode ya está abierto,
recarga el plugin solo al cambiar los archivos.

### Activar la lista de tareas (opcional)

La herramienta `todowrite` es experimental en opencode 2 y viene apagada. Para que el modelo pueda
hacerse una lista y salga la sección **Tareas**, añade a `~/.config/opencode/opencode.jsonc`:

```jsonc
"experimental": { "todo": true }
```

## Desarrollo

```bash
npm install        # solo instala los tipos, para comprobar
npm test           # tests de la lógica (src/lib)
npm run typecheck  # comprueba los tipos del plugin y de los tests
```

Los tests están en `test/` y prueban las funciones puras de `src/lib/` (formato, límites, contexto,
herramientas, MCP, segundo plano, tareas, ajustes y menú…). Usan el ejecutor de tests de Node, que corre TypeScript
directamente: hace falta **Node 22.18 o superior** y ningún paquete más.

No copies `node_modules` a la carpeta de plugins: opencode pone su propio Solid y OpenTUI.
Los ajustes salen de una sola lista, `SECTION_DEFS` en `src/lib/settings.ts` (secciones, orden y si
se ven de serie, y las opciones de cada una). El menú `/hud-settings` se genera a partir de ella: para añadir
una opción basta con añadirla ahí y leerla en su sección.

### Estructura

```
test/                   un archivo de tests por módulo de src/lib
src/
├─ index.tsx            entrada: registra el panel en sidebar.content
├─ lib/                 funciones puras, sin opencode (se pueden probar solas)
│  ├─ format.ts         números, tiempos, barras y minigráficos
│  ├─ brands.ts         empresa y color del modelo, detección de modelos locales
│  ├─ limits.ts         límites de Claude a partir del rate_limit_info
│  ├─ tools.ts          herramientas usadas (MCP agrupado por servidor) y skills activadas
│  ├─ todos.ts          lista de tareas del modelo (todowrite), recorte de listas largas
│  ├─ jobs.ts           tareas en segundo plano en árbol (cada subagente con lo que lanza)
│  ├─ mcp.ts            estado y uso de cada servidor MCP
│  ├─ context-buckets.ts agrupa el desglose de contexto (herramientas, MCP, skills, memoria…)
│  ├─ settings.ts       lista de ajustes (SECTION_DEFS), capas y cambios
│  ├─ menu.ts           lo que enseña cada pantalla del menú /hud-settings
│  ├─ topbar.ts         textos, estados y recorte de la barra de la conversación
│  └─ session.ts        contexto, turnos y velocidad a partir de los mensajes
├─ data/
│  ├─ snapshot.ts       junta todo lo que pinta el panel (una vez por cambio)
│  ├─ context-usage.ts  pide a opencode el desglose del contexto (API experimental)
│  ├─ jobs-store.ts     recuerda media hora las tareas terminadas (para los resúmenes)
│  ├─ settings-store.ts guarda los ajustes con opencode (en disco, entre sesiones)
│  └─ limits-store.ts   guarda en disco el último dato de cada ventana de límites
└─ ui/
   ├─ Panel.tsx         pinta las secciones en el orden de los ajustes
   ├─ menu/             menú /hud-settings y diálogo de detalle del contexto
   ├─ Topbar.tsx        barra de la conversación (hueco "session.composer.top")
   ├─ parts.tsx         Title, Row, Note, Bar
   ├─ style.ts          ancho, colores y umbrales
   └─ sections/         una por sección (Header, Context, Todos, Tools, Background, Mcp…)
```
