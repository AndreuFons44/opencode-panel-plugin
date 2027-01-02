# Estructura del código

[Documentación](../README.md) › [Desarrollo](README.md)

```
test/                   un archivo de tests por módulo de src/lib
src/
├─ index.tsx            entrada: registra el panel en sidebar.content
├─ lib/                 funciones puras, sin opencode (se pueden probar solas)
│  ├─ format.ts         números, tiempos, barras, minigráficos y recortes (fit, clip)
│  ├─ contrast.ts       que un color se lea sobre su fondo, en temas claros y oscuros
│  ├─ brands.ts         empresa y color del modelo, detección de modelos locales
│  ├─ limits.ts         límites de Claude a partir del rate_limit_info
│  ├─ tools.ts          herramientas usadas (MCP agrupado por servidor) y skills activadas
│  ├─ todos.ts          lista de tareas del modelo (todowrite), recorte de listas largas
│  ├─ jobs.ts           tareas en segundo plano en árbol (cada subagente con lo que lanza)
│  ├─ keep.ts           cuánto se queda lo que acaba (opción «Cuánto se queda a la vista» de Revisión de código y Tareas)
│  ├─ review.ts         quién revisa (/review o un agente) y cambios sin commit
│  ├─ diff.ts           lo que enseña el inspector: diff en líneas, archivos por carpetas y anchos
│  ├─ mcp.ts            estado y uso de cada servidor MCP
│  ├─ context-buckets.ts agrupa el desglose de contexto (herramientas, MCP, skills, memoria…)
│  ├─ context-window.ts las piezas de cada tipo de contexto y su contenido, para la ventana
│  ├─ settings.ts       lista de ajustes (SECTION_DEFS), capas y cambios
│  ├─ menu.ts           la lista y las opciones del menú /panel-settings, y su buscador
│  ├─ topbar.ts         textos, estados y recorte de la barra de conversación
│  └─ session.ts        contexto, turnos y velocidad a partir de los mensajes
├─ data/
│  ├─ snapshot.ts       junta todo lo que pinta el panel (una vez por cambio)
│  ├─ context-usage.ts  pide a opencode el desglose del contexto (API experimental)
│  ├─ first-message.ts  el primer mensaje de cada conversación, para saber si faltan por cargar
│  ├─ jobs-store.ts     recuerda media hora las tareas terminadas (para los resúmenes)
│  ├─ changes-store.ts  cambios sin commit de la carpeta, según git
│  ├─ settings-store.ts guarda los ajustes con opencode (en disco, entre sesiones)
│  └─ limits-store.ts   guarda en disco el último dato de cada ventana de límites
└─ ui/
   ├─ Panel.tsx         pinta las secciones en el orden de los ajustes
   ├─ menu/             menú /panel-settings
   ├─ Topbar.tsx        barra de conversación (hueco "session.composer.top")
   ├─ Inspector.tsx     ventana con los cambios sin commit y el diff de cada archivo
   ├─ QuickCard.tsx     el ⛯ de cada sección y de la barra, y la tarjeta rápida que abre
   ├─ ContextWindow.tsx ventana con todo lo que ocupa el contexto y el contenido de cada pieza
   ├─ window.tsx        lo común de las ventanas grandes: ancho, alto y desplazamiento
   ├─ change-parts.tsx  letras y líneas de los cambios, para el panel, la barra y el inspector
   ├─ parts.tsx         Title, Row, Note, Bar
   ├─ style.ts          ancho, colores y umbrales
   └─ sections/         una por sección (Header, Context, Todos, Tools, Background, Mcp…)
```
