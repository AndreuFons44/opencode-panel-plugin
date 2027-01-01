# Primeros pasos

[Documentación](../README.md) › Empezar

Al abrir una sesión en opencode verás dos cosas nuevas:

![opencode con el panel a la derecha y la barra de conversación encima del cuadro de texto](../img/vista-general.png)

- **El panel**, en la barra lateral de la derecha: el modelo, el contexto, tus límites de uso, el
  consumo y lo que está pasando ahora. Cada bloque es una sección; las tienes todas explicadas en
  [El panel](../panel/README.md).
- **La barra de conversación**, justo encima del cuadro de texto: el modelo y el contexto de un
  vistazo, y mientras la IA trabaja se pinta del color del proveedor. Ver
  [Barra de conversación](../barra/README.md).

## Abrir los ajustes

Escribe **`/panel-settings`** en el cuadro de texto (o busca «Panel settings» con `ctrl+p`). Los
cambios se ven al momento y se guardan solos. Todo el menú está en [Ajustes](../ajustes/README.md).

Más rápido: pasa el ratón por una sección del panel, o por la barra, y pulsa el **⛯**. Se abre al lado una
[tarjeta con sus opciones](../ajustes/tarjeta.md).

## Lo primero que suele apetecer cambiar

| Quiero… | Dónde |
| --- | --- |
| Quitar secciones que no uso | `/panel-settings` › Secciones y orden: espacio para ocultar ([más](../ajustes/secciones-y-orden.md)) |
| Una barra de contexto más fina | `/panel-settings` › Contexto › Barra de uso ([más](../panel/contexto.md#opciones)) |
| Ver qué ocupa el contexto | Un clic en una categoría de Contexto, o `/panel-context` ([más](../panel/contexto.md#la-ventana-del-contexto)) |
| Quitar la barra de encima del cuadro | `/panel-settings` › Barra de conversación › Mostrar ([más](../barra/opciones.md)) |

## La lista de tareas (opcional)

La sección **Tareas** enseña la lista que se hace el modelo con la herramienta `todowrite`. En
opencode 2 es experimental y viene apagada. Para activarla, añade a
`~/.config/opencode/opencode.jsonc`:

```jsonc
"experimental": { "todo": true }
```
