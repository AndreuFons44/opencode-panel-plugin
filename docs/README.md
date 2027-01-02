# Documentación de opencode-panel

[← Volver al proyecto](../README.md)

## Páginas

**Empezar**: [Instalación](empezar/instalacion.md) · [Primeros pasos](empezar/primeros-pasos.md) ·
[Actualizar y desinstalar](empezar/actualizar.md) · [Problemas típicos](empezar/problemas.md)

**El panel**: [Qué es](panel/README.md) · [Modelo](panel/modelo.md) · [Contexto](panel/contexto.md) ·
[Herramientas](panel/herramientas.md) · [MCP](panel/mcp.md) · [Skills](panel/skills.md) ·
[Límites de uso](panel/limites.md) · [Consumo de la sesión](panel/consumo.md) ·
[Velocidad](panel/velocidad.md) · [Historial](panel/historial.md) ·
[Revisión de código](panel/revision.md) ·
[Cambios sin commit](panel/cambios.md) ·
[En segundo plano](panel/segundo-plano.md) · [Tareas](panel/tareas.md)

**Barra de conversación**: [Qué es](barra/README.md) · [Aviso al cambiar de modo](barra/avisos-de-modo.md) ·
[Opciones](barra/opciones.md)

**Ajustes**: [El menú](ajustes/README.md) · [General](ajustes/general.md) · [La tarjeta rápida](ajustes/tarjeta.md) · [Secciones y orden](ajustes/secciones-y-orden.md) ·
[Todas las opciones](ajustes/todas-las-opciones.md) · [Archivo de configuración](ajustes/archivo-de-configuracion.md)

**Desarrollo**: [Comprobar los cambios](desarrollo/README.md) · [Estructura del código](desarrollo/estructura.md) ·
[Añadir un ajuste](desarrollo/anadir-un-ajuste.md) · [Colores y temas](desarrollo/colores-y-temas.md) ·
[Capturas](desarrollo/capturas.md) · [Ramas y versiones](desarrollo/ramas-y-versiones.md)

## Quiero…

Todos los ajustes están en **`/panel-settings`** (o «Panel settings» con `ctrl+p`).

### Instalar y mantener

| Quiero… | Dónde |
| --- | --- |
| instalarlo | [Instalación](empezar/instalacion.md) |
| instalarlo con comandos para copiar y pegar | [Instalación › Lo mismo con comandos](empezar/instalacion.md#lo-mismo-con-comandos) |
| actualizar a la última versión | [Actualizar y desinstalar](empezar/actualizar.md#actualizar) |
| quitarlo | [Actualizar y desinstalar › Desinstalar](empezar/actualizar.md#desinstalar) |
| que salga la sección de Tareas | [Primeros pasos › La lista de tareas](empezar/primeros-pasos.md#la-lista-de-tareas-opcional) |
| arreglar que no sale el panel o una sección | [Problemas típicos](empezar/problemas.md) |

### Entender lo que veo

| Quiero saber… | Dónde |
| --- | --- |
| qué es cada color de la barra de contexto | [Contexto](panel/contexto.md) |
| qué significa «compacta al llegar a…» | [Contexto](panel/contexto.md#qué-enseña) |
| cuánto me queda del límite de Claude y cuándo se reinicia | [Límites de uso](panel/limites.md) |
| qué es el acierto de caché | [Consumo de la sesión](panel/consumo.md) |
| si hay un revisor en marcha y qué hace | [Revisión de código](panel/revision.md) |
| qué archivos tengo sin commit | [Cambios sin commit](panel/cambios.md) |
| qué hace un subagente en segundo plano | [En segundo plano](panel/segundo-plano.md) |
| qué significa cada cosa de la barra de encima del cuadro | [Barra de conversación](barra/README.md) |
| por qué la barra se pone de color | [Barra de conversación › Estados](barra/README.md#estados) |

### Cambiar cómo se ve

| Quiero… | Dónde (en `/panel-settings`) |
| --- | --- |
| ocultar o reordenar secciones | [Secciones y orden](ajustes/secciones-y-orden.md) |
| más o menos separación entre secciones | General › Separación entre secciones · [más](ajustes/general.md) |
| una barra de contexto más fina | Contexto › Barra de uso · [más](panel/contexto.md#opciones) |
| ver qué hay dentro de cada categoría del contexto | Un clic en la categoría, o `/panel-context` · [más](panel/contexto.md#la-ventana-del-contexto) |
| solo las 5 herramientas más usadas | Herramientas › Cuántas se ven · [más](panel/herramientas.md#opciones) |
| la hora del reinicio en vez de lo que falta | Límites de uso › Cuándo se reinicia · [más](panel/limites.md#opciones) |
| ver u ocultar el coste en dólares | Consumo de la sesión › Coste en dólares · [más](panel/consumo.md#opciones) |
| más o menos turnos en el historial | Historial › Cuántos turnos se ven · [más](panel/historial.md#opciones) |
| ver los archivos sin commit | Cambios sin commit › Mostrar sección · [más](panel/cambios.md#opciones) |
| que las tareas terminadas se queden más tiempo | En segundo plano › Tareas terminadas · [más](panel/segundo-plano.md#opciones) |
| ver enteros los textos largos de los subagentes | En segundo plano › Textos largos · [más](panel/segundo-plano.md#opciones) |
| ver entera una lista de tareas larga | Tareas › Lista larga · [más](panel/tareas.md#opciones) |
| quitar la barra de encima del cuadro de texto | Barra de conversación › Mostrar barra · [más](barra/opciones.md) |
| la barra siempre del color del proveedor | Barra de conversación › Fondo › siempre · [más](barra/opciones.md) |
| ver el modo (Build, Plan…) en la barra | Barra de conversación › Modo · [más](barra/opciones.md) |
| cambiar o quitar el aviso al cambiar de modo | [Aviso al cambiar de modo](barra/avisos-de-modo.md) |
| dejar mis ajustes en un archivo | [Archivo de configuración](ajustes/archivo-de-configuracion.md) |
| ver todas las opciones de golpe | [Todas las opciones](ajustes/todas-las-opciones.md) |

### Colaborar

| Quiero… | Dónde |
| --- | --- |
| pasar los tests | [Desarrollo › Comprobar los cambios](desarrollo/README.md#comprobar-los-cambios) |
| añadir una opción al menú | [Añadir un ajuste](desarrollo/anadir-un-ajuste.md) |
| que un color se lea en temas claros | [Colores y temas](desarrollo/colores-y-temas.md) |
| rehacer las capturas de la documentación | [Capturas](desarrollo/capturas.md) |
| saber a qué rama va cada cambio o sacar una versión | [Ramas y versiones](desarrollo/ramas-y-versiones.md) |
