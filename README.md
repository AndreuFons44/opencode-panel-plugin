# opencode-panel · panel lateral para opencode 2

Ve de un vistazo con qué modelo trabajas, cuánto contexto llevas, cuánto te queda de tu límite de
Claude y qué está haciendo la IA ahora mismo, sin salir de [opencode](https://opencode.ai).

![opencode con el panel a la derecha y la barra de conversación encima del cuadro de texto](docs/img/vista-general.png)

## Qué te enseña

- 🧠 **Modelo y contexto**: barra y desglose por categorías, al estilo de `/context` de Claude Code.
- ⏱️ **Límites de uso**: ventanas de 5 h y semanal, y cuándo se reinician (por ahora, de la suscripción de Claude).
- 📊 **Consumo y velocidad**: tokens, acierto de caché, tok/s e historial de turnos.
- 🔧 **Herramientas, MCP y skills** usados en la sesión.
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
Más detalles, comandos para copiar y pegar, y problemas típicos: [docs/instalacion.md](docs/instalacion.md).

## Ajustarlo

Escribe **`/panel-settings`** en opencode. Los cambios se ven al momento y se guardan solos.

<img src="docs/img/ajustes-menu.png" alt="menú /panel-settings con el buscador, el panel, la barra de conversación y una entrada por sección" width="540">

| Quiero… | Dónde |
| --- | --- |
| una barra de contexto más fina | Contexto › Barra › fina |
| ver qué hay dentro de cada categoría del contexto | Contexto › Detalle › desplegable |
| ocultar o reordenar secciones | Secciones y orden (espacio para ocultar, shift+↑↓ para mover) |
| quitar la barra de encima del cuadro de texto | Barra de conversación › Mostrar |
| ver el modo (Build, Plan…) en la barra | Barra de conversación › Modo › visible |

Todas las opciones, con capturas de cómo queda cada una: [docs/ajustes.md](docs/ajustes.md). Y una
lista larga de «Quiero…» → dónde está, en la [portada de la documentación](docs/README.md#quiero).

## Documentación

Empieza por la [portada de la documentación](docs/README.md): qué hay en cada página y dónde está cada cosa.

- [Instalación](docs/instalacion.md): descargar, actualizar, instalar desde el código y problemas típicos.
- [Secciones del panel](docs/secciones.md): qué significa cada fila.
- [Ajustes](docs/ajustes.md): el menú `/panel-settings` y todas sus opciones.
- [Barra de conversación](docs/barra-conversacion.md): estados, avisos de cambio de modo y opciones.
- [Desarrollo](docs/desarrollo.md): tests, estructura del código, añadir un ajuste, colores y temas, ramas y versiones.
