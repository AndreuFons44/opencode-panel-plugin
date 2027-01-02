# Problemas típicos

[Documentación](../README.md) › Empezar

| Lo que pasa | Qué mirar |
| --- | --- |
| `opencode2 plugin list` no enseña `opencode-panel` | La ruta tiene que ser `plugins/opencode-panel/package.json`, no `plugins/opencode-panel/opencode-panel/package.json` (pasa si descomprimes dentro de una carpeta que ya se llama así). |
| No sale el panel | Que uses `opencode2` (2.x) y no `opencode` 1.x. |
| No sale **Límites de uso** | Por ahora solo sale con modelos de la suscripción de Claude (Claude Agent). Con otros proveedores o modelos locales se oculta sola. |
| No sale **Tareas** | Activa `todowrite` (ver [Primeros pasos](primeros-pasos.md#la-lista-de-tareas-opcional)) y pide al modelo que se haga una lista. |
| No sale **Revisión de código** | Solo sale mientras hay una revisión y 5 minutos después. Para que se quede más: `/panel-settings` › Revisión de código › Cuánto se queda a la vista. |
| No sale **Cambios sin commit** | Viene apagada: enciéndela en `/panel-settings`. Además, solo sale con cambios y en una carpeta con git. |
| No sale mi agente revisor | Su nombre tiene que llevar «revis» o «review». |
| No sale **MCP** o **En segundo plano** | Solo salen cuando hay algo: servidores MCP configurados, o subagentes y comandos lanzados. |
| Ha desaparecido una sección | Puede estar apagada: `/panel-settings` › [Secciones y orden](../ajustes/secciones-y-orden.md). Para dejarlo todo como de serie: [General › Restablecer todo](../ajustes/general.md#restablecer-todo). |
| Los colores se leen mal con un tema claro | Actualiza a la última versión: el panel ajusta los colores al tema. Si aún pasa, abre un [issue](https://github.com/AndreuFons44/opencode-panel-plugin/issues) con el nombre del tema. |
