# Documentación de opencode-panel

[Proyecto](../README.md) · **Documentación** · [Instalación](instalacion.md) · [Secciones](secciones.md) · [Ajustes](ajustes.md) · [Barra de conversación](barra-conversacion.md) · [Desarrollo](desarrollo.md)

## Páginas

| Página | Qué hay |
| --- | --- |
| [Instalación](instalacion.md) | Requisitos, instalar desde el zip o desde el código, actualizar, desinstalar y problemas típicos. |
| [Secciones del panel](secciones.md) | Qué significa cada sección y cada fila del panel lateral. |
| [Ajustes](ajustes.md) | El menú `/panel-settings`: moverse, buscar, ocultar y ordenar secciones, y todas las opciones. |
| [Barra de conversación](barra-conversacion.md) | La línea de encima del cuadro de texto: estados, avisos de cambio de modo y opciones. |
| [Desarrollo](desarrollo.md) | Tests, estructura del código, añadir un ajuste, colores y temas, ramas y cómo sale una versión. |

## Quiero…

Todos los ajustes están en **`/panel-settings`** (o «Panel settings» en `ctrl+p`). En el menú, escribe
para buscar.

### Instalar y actualizar

| Quiero… | Dónde |
| --- | --- |
| instalarlo | [Instalación › Instalar desde el zip](instalacion.md#instalar-desde-el-zip-recomendado) |
| instalarlo con comandos para copiar y pegar | [Instalación › Lo mismo con comandos](instalacion.md#lo-mismo-con-comandos) |
| actualizar a la última versión | [Instalación › Actualizar](instalacion.md#actualizar) |
| quitarlo | [Instalación › Desinstalar](instalacion.md#desinstalar) |
| que salga la sección de Tareas | [Instalación › Activar la lista de tareas](instalacion.md#activar-la-lista-de-tareas-opcional) |
| arreglar que no sale el panel | [Instalación › Problemas típicos](instalacion.md#problemas-típicos) |

### Entender lo que veo

| Quiero saber… | Dónde |
| --- | --- |
| qué es cada color de la barra de contexto | [Secciones › Contexto](secciones.md#contexto) |
| cuánto me queda del límite de Claude y cuándo se reinicia | [Secciones › Límites de uso](secciones.md#límites-de-uso-si-aplica) |
| qué es el acierto de caché | [Secciones › Consumo de la sesión](secciones.md#consumo-de-la-sesión) |
| qué hace un subagente en segundo plano | [Secciones › En segundo plano y Tareas](secciones.md#en-segundo-plano-y-tareas-si-hay) |
| qué significa cada cosa de la barra de conversación | [Barra de conversación › Estados](barra-conversacion.md#estados) |

### Cambiar cómo se ve

| Quiero… | Dónde (en `/panel-settings`) |
| --- | --- |
| ocultar o reordenar secciones | Secciones y orden (espacio para ocultar, shift+↑↓ para mover) · [más](ajustes.md#secciones-y-orden) |
| una barra de contexto más fina | Contexto › Barra · [más](ajustes.md#contexto) |
| ver qué hay dentro de cada categoría del contexto | Contexto › Detalle · [más](ajustes.md#contexto) |
| solo las 5 herramientas más usadas | Herramientas › Cuántas · [más](ajustes.md#herramientas) |
| la hora del reinicio en vez de lo que falta | Límites de uso › Reinicio · [más](ajustes.md#límites-de-uso) |
| ver u ocultar el coste en dólares | Consumo de la sesión › Coste · [más](ajustes.md#consumo-de-la-sesión) |
| más o menos turnos en el historial | Historial › Filas · [más](ajustes.md#historial) |
| que las tareas terminadas se queden más tiempo | En segundo plano › Terminadas · [más](ajustes.md#en-segundo-plano) |
| ver enteros los textos largos de los subagentes | En segundo plano › Textos largos · [más](ajustes.md#en-segundo-plano) |
| ver entera una lista de tareas larga | Tareas › Lista larga · [más](ajustes.md#tareas) |
| quitar la barra de encima del cuadro de texto | Barra de conversación › Mostrar · [más](barra-conversacion.md#opciones) |
| la barra siempre del color del proveedor | Barra de conversación › Fondo › siempre · [más](barra-conversacion.md#opciones) |
| ver el modo (Build, Plan…) en la barra | Barra de conversación › Modo · [más](barra-conversacion.md#opciones) |
| cambiar o quitar el aviso al cambiar de modo | Barra de conversación › Aviso al cambiar de modo · [más](barra-conversacion.md#aviso-al-cambiar-de-modo) |
| la barra también en la pantalla de inicio | Barra de conversación › En la pantalla de inicio · [más](barra-conversacion.md#opciones) |
| fijar los ajustes en un archivo | [Ajustes › Ajustes desde el archivo de configuración](ajustes.md#ajustes-desde-el-archivo-de-configuración) |

### Colaborar

| Quiero… | Dónde |
| --- | --- |
| pasar los tests | [Desarrollo › Comprobar los cambios](desarrollo.md#comprobar-los-cambios) |
| añadir una opción al menú | [Desarrollo › Añadir un ajuste](desarrollo.md#añadir-un-ajuste) |
| que un color se lea en temas claros | [Desarrollo › Colores y temas](desarrollo.md#colores-y-temas) |
| rehacer las capturas de la documentación | [Desarrollo › Capturas de la documentación](desarrollo.md#capturas-de-la-documentación) |
| saber a qué rama va cada cambio | [Desarrollo › Ramas](desarrollo.md#ramas) |
| sacar una versión | [Desarrollo › Publicar una versión](desarrollo.md#publicar-una-versión) |
