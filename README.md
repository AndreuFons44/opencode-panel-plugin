# opencode-panel · panel lateral para opencode 2

Ve de un vistazo con qué modelo trabajas, cuánto contexto llevas, cuánto te queda de tu límite de
Claude y qué está haciendo la IA ahora mismo, sin salir de [opencode](https://opencode.ai).

![opencode con el panel a la derecha y la barra de conversación encima del cuadro de texto](docs/img/vista-general.png)

## Qué te enseña

- 🧠 **Modelo y contexto**: barra y desglose por categorías, al estilo de `/context` de Claude Code.
- ⏱️ **Límites de uso**: ventanas de 5 h y semanal, y cuándo se reinician (por ahora, de la suscripción de Claude).
- 📊 **Consumo y velocidad**: tokens, acierto de caché, tok/s e historial de turnos.
- 🔧 **Herramientas, MCP y skills** usados en la sesión.
- 🔎 **Revisión de código**: quién revisa y qué está haciendo.
- 📝 **Cambios sin commit**: los archivos que has cambiado, con sus líneas *(apagada de serie)*.
- 🔄 **En segundo plano y Tareas**: subagentes, comandos y la lista de tareas del modelo.
- ▬ **Barra de conversación**: modelo, contexto y estado justo encima del cuadro de texto.

| Trabajando | Al acabar |
| --- | --- |
| ![la barra se pinta con el color del proveedor mientras trabaja](docs/img/vista-trabajando.png) | ![al acabar, la barra dice cuánto ha tardado y el panel resume el subagente y las tareas](docs/img/vista-listo.png) |

## Instalar

Necesitas **opencode 2.x** (no funciona con opencode 1.x).

1. Descarga **`opencode-panel.zip`** de la [última versión](https://github.com/AndreuFons44/opencode-panel-plugin/releases/latest).
   Solo lleva lo que necesita el plugin: no hace falta bajarse el repositorio.
2. Descomprímelo dentro de la carpeta de plugins de opencode, para que quede así:
   ```
   ~/.config/opencode/plugins/opencode-panel/package.json
   ~/.config/opencode/plugins/opencode-panel/src/…
   ```
   En Windows, `~` es tu carpeta de usuario (`C:\Users\<tú>`).
3. Abre `opencode2` y comprueba que sale con `opencode2 plugin list`.

Para actualizar, repite los pasos con el zip nuevo. Tus ajustes se conservan.
Más detalles y comandos para copiar y pegar: [Instalación](docs/empezar/instalacion.md). Si algo no sale:
[Problemas típicos](docs/empezar/problemas.md).

## Ajustarlo

Escribe **`/panel-settings`** en opencode. Los cambios se ven al momento y se guardan solos.

O pasa el ratón por una sección del panel (o por la barra) y pulsa el **⛯**: se abre al lado una
[tarjeta con sus opciones](docs/ajustes/tarjeta.md).

<img src="docs/img/ajustes-menu.png" alt="menú /panel-settings con el buscador, el panel, la barra de conversación y una entrada por sección" width="540">

| Quiero… | Dónde |
| --- | --- |
| una barra de contexto más fina | Contexto › Barra de uso › fina |
| ver qué hay dentro de cada categoría del contexto | Un clic en la categoría, o `/panel-context` |
| ocultar o reordenar secciones | Secciones y orden (espacio para ocultar, shift+↑↓ para mover) |
| quitar la barra de encima del cuadro de texto | Barra de conversación › Mostrar |
| ver el modo (Build, Plan…) en la barra | Barra de conversación › Modo › visible |

Cada sección tiene su página con sus opciones y capturas ([El panel](docs/panel/README.md)); todas juntas
en [Todas las opciones](docs/ajustes/todas-las-opciones.md). Y una lista larga de «Quiero…» → dónde
está, en la [portada de la documentación](docs/README.md#quiero).

## Documentación

Empieza por la [portada de la documentación](docs/README.md): todas las páginas y dónde está cada cosa.
También en la web: **https://andreufons44.github.io/opencode-panel-docs/**

- [Empezar](docs/empezar/instalacion.md): instalar, primeros pasos, actualizar y problemas típicos.
- [El panel](docs/panel/README.md): una página por sección, con qué es cada campo y sus opciones.
- [Barra de conversación](docs/barra/README.md): estados, aviso al cambiar de modo y opciones.
- [Ajustes](docs/ajustes/README.md): el menú `/panel-settings`, secciones y orden, y todas las opciones.
- [Desarrollo](docs/desarrollo/README.md): tests, estructura, añadir un ajuste, colores, capturas, ramas y versiones.
