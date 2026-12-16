# Secciones del panel

[Proyecto](../README.md) · [Documentación](README.md) · [Instalación](instalacion.md) · **Secciones** · [Ajustes](ajustes.md) · [Barra de conversación](barra-conversacion.md) · [Desarrollo](desarrollo.md)

**En esta página:** [Cabecera y Modelo](#cabecera-y-modelo) · [Contexto](#contexto) · [Herramientas](#herramientas) · [MCP (si hay)](#mcp-si-hay) · [Skills](#skills) · [Límites de uso (si aplica)](#límites-de-uso-si-aplica) · [Consumo de la sesión](#consumo-de-la-sesión) · [Velocidad](#velocidad) · [Historial](#historial) · [En segundo plano y Tareas (si hay)](#en-segundo-plano-y-tareas-si-hay)

El panel va en la barra lateral derecha de cada sesión. De arriba abajo, por grupos:

1. **Con qué se trabaja**: cabecera, modelo y contexto.
2. **Qué se ha usado en la sesión**: herramientas, MCP y skills.
3. **Cuánto se gasta**: límites de uso, consumo, velocidad e historial.
4. **Qué está pasando ahora**: en segundo plano y tareas.

Las marcadas con *(si hay)* solo salen cuando tienen algo que enseñar. El orden y cuáles se ven se
cambian en [`/panel-settings`](ajustes.md).

<img src="img/panel-completo.png" alt="el panel completo con todas sus secciones" width="344">

## Cabecera y Modelo

La franja de arriba lleva el **color de la empresa** del modelo (Claude naranja, OpenAI verde,
Google azul…); los modelos locales van en gris. Mientras la IA trabaja, a la derecha pone
«trabajando…».

| Fila | Qué es |
| --- | --- |
| Nombre | El modelo activo. |
| Conexión | Con qué se conecta (Claude Agent, Ollama…). |
| Esfuerzo | El nivel de razonamiento elegido (bajo, medio, alto… o «por defecto»). |

## Contexto

Cuánto de la ventana de contexto está ocupado y con qué, al estilo de `/context` de Claude Code.

<img src="img/contexto-detalle-abierto.png" alt="desglose del contexto con el detalle de cada categoría abierto" width="306">

- **Título**: tokens usados / límite y el %. Va en verde, en amarillo desde el 60% y en rojo desde el 85%.
  Con `≈` delante, opencode solo ha podido estimar el desglose.
- **Barra**: un tramo de color por categoría; a la derecha, en gris, la reserva de autocompactación.
- **Categorías**: prompt del sistema, herramientas del sistema, herramientas MCP, subagentes,
  archivos de memoria (`AGENTS.md`…), skills, archivos, shell, mensajes y resumen compactado. Solo
  salen las que ocupan algo.
- **Espacio libre** y **Reserva compactación**: lo que queda y lo que opencode guarda para compactar.
- **«compacta al llegar a…»**: a partir de cuántos tokens opencode resumirá la conversación.

El detalle de cada categoría (qué archivos, qué herramientas…) puede ir oculto, desplegable con un
clic o siempre abierto: ver [Ajustes › Contexto](ajustes.md#contexto).

## Herramientas

Cuántas veces se ha llamado a cada herramienta en la sesión, cuáles han fallado y cuál se está
ejecutando ahora. Las de un mismo servidor MCP van agrupadas. Se puede dejar en las 5 más usadas
([Ajustes › Herramientas](ajustes.md#herramientas)), con «▸ N más» para desplegar el resto.

## MCP *(si hay)*

Estado de cada servidor MCP (conectado, fallo, pide login…) y cuántas veces se ha usado cada uno y
qué funciones. Si las funciones no caben en una línea, «▸» las despliega una por línea.

## Skills

Las skills que se han activado en la sesión.

## Límites de uso *(si aplica)*

Los límites de uso del proveedor. Por ahora solo los da la suscripción de Claude (Claude Agent), así
que la sección solo sale con esos modelos. Las ventanas de **5 h** y **semanal**: el % usado,
una barra y cuándo se reinician. «hace 5s» arriba a la derecha dice lo reciente que es el dato: se
actualiza con cada respuesta de Claude, sin llamadas ni credenciales extra. El reinicio puede decir
lo que falta («en 2h 10m») o la hora («a las 18:00»).

## Consumo de la sesión

Tokens de entrada, salida, razonamiento, caché leída y escrita, y el **acierto de caché** (qué parte
de la entrada salió de la caché). Con proveedores que cobran por uso, también el **coste** en dólares
que calcula opencode; con la suscripción de Claude o modelos locales es 0 y no sale.

## Velocidad

Tokens por segundo del último turno y la media de la sesión.

## Historial

Un minigráfico con lo que ha escrito cada turno y, debajo, los últimos turnos: entrada, salida,
velocidad y hace cuánto. 6 turnos de serie; también 3 o 10.

## En segundo plano y Tareas *(si hay)*

<img src="img/segundo-plano-tareas.png" alt="un subagente terminado y la lista de tareas completada" width="344">

**En segundo plano**: los subagentes y comandos lanzados en segundo plano.

- Cada subagente enseña en qué anda y, junto al tiempo, cuántas herramientas lleva hechas
  («3 herram. · ↻ 34s»). Debajo, lo que ha lanzado él.
- Los textos largos van recortados a una línea; con *Textos largos › enteros* siguen en las líneas
  de abajo.
- Lo que ha terminado dentro de un subagente se resume en una línea (✓ hecho, ✗ con fallos) durante
  media hora. Un clic en ese resumen («▸ 2 comandos · 7s») enseña cada cosa que lanzó; otro clic lo
  cierra.
- Los subagentes terminados se quedan 1 minuto de serie (5 minutos o nada, en
  [Ajustes › En segundo plano](ajustes.md#en-segundo-plano)).

**Tareas**: la lista que se hace el modelo con `todowrite`. Progreso arriba («2 de 5 · 40%»), la
tarea en curso resaltada con ▸, las hechas con ✓ y las canceladas tachadas. El texto largo baja de
línea. Con más de 6 tareas la lista se recorta sin perder la tarea en curso; de serie las hechas
siguen a la vista y un clic en «▸ … más» la despliega entera (se cambia en
[Ajustes › Tareas](ajustes.md#tareas)). Necesita activar `todowrite`: ver
[Instalación](instalacion.md#activar-la-lista-de-tareas-opcional).

---

← [Instalación](instalacion.md) · [Ajustes](ajustes.md) →
