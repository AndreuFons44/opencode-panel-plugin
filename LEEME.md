# usage-hud — panel lateral para opencode v2 (`opencode2`)

Panel en la barra lateral de cada sesión. Secciones, de arriba abajo:

- **Cabecera y Modelo**: empresa, modelo, proveedor y esfuerzo.
- **Contexto**: barra y desglose por categorías al estilo `/context` de Claude Code, espacio libre,
  reserva y a partir de cuánto se compacta.
- **Tareas**: la lista que se hace el modelo con `todowrite`, con progreso y la tarea en curso
  (solo si hay lista; ver más abajo).
- **Herramientas**: llamadas por herramienta y la que se está ejecutando.
- **En segundo plano**: subagentes y comandos, cada subagente con lo que lanza y en qué anda.
- **MCP**: estado de cada servidor y sus usos.
- **Skills**: las activadas en la sesión.
- **Límites Claude**: ventanas de 5 h y semanal de la suscripción.
- **Consumo, Velocidad e Historial** de la sesión.

Probado con opencode 2.5.1. No funciona con opencode 1.x (otra API de plugins).

## Estructura

```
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
│  └─ session.ts        contexto, turnos y velocidad a partir de los mensajes
├─ data/
│  ├─ snapshot.ts       junta todo lo que pinta el panel (una vez por cambio)
│  ├─ context-usage.ts  pide a opencode el desglose del contexto (API experimental)
│  ├─ jobs-store.ts     recuerda media hora las tareas terminadas (para los resúmenes)
│  └─ limits-store.ts   guarda en disco el último dato de cada ventana de límites
└─ ui/
   ├─ Panel.tsx         orden de secciones (lista SECTIONS)
   ├─ parts.tsx         Title, Row, Note, Bar
   ├─ style.ts          ancho, colores y umbrales
   └─ sections/         una por sección (Header, Context, Todos, Tools, Background, Mcp…)
```

## Instalar

Copiar `package.json` y `src/` (sin `node_modules`) a `~/.config/opencode/plugins/usage-hud/` y abrir
`opencode2`. `opencode2 plugin list` debe mostrarlo. Si opencode está abierto, recarga el plugin solo
al cambiar los archivos.

## Lista de tareas

La herramienta `todowrite` es experimental en opencode 2 y viene apagada. Para que el modelo pueda
hacerse una lista (y salga la sección Tareas), añade a `~/.config/opencode/opencode.jsonc`:

```jsonc
"experimental": { "todo": true }
```

## Desarrollo

`npm install` instala los tipos (solo para comprobar). `npx tsc -p .` comprueba los tipos.
No copies `node_modules` a la carpeta de plugins: opencode pone su propio Solid y OpenTUI.
