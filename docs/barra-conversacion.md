# Barra de conversación

[Proyecto](../README.md) · [Documentación](README.md) · [Instalación](instalacion.md) · [Secciones](secciones.md) · [Ajustes](ajustes.md) · **Barra de conversación** · [Desarrollo](desarrollo.md)

**En esta página:** [Estados](#estados) · [Aviso al cambiar de modo](#aviso-al-cambiar-de-modo) · [Opciones](#opciones)

Una línea justo encima del cuadro de texto, a todo su ancho, con el modelo y el contexto de un
vistazo. Está encendida de serie y se apaga en `/panel-settings` › Barra de conversación › Mostrar.

También sale en la **pantalla de inicio**, encima del cuadro de texto, antes de empezar la
conversación (opción *En la pantalla de inicio*).

## Estados

<img src="img/barra-estados.png" alt="la barra en reposo, trabajando y al acabar" width="1140">

| Estado | Qué enseña |
| --- | --- |
| En reposo | ● modelo · proveedor · esfuerzo, y a la derecha el contexto y el % de la ventana de 5 h de Claude. Con el mismo fondo que el cuadro de texto de abajo. |
| Trabajando | Se pinta con el color del proveedor, el mismo de la cabecera del panel, con el texto en negro o blanco según se lea: cuánto lleva, la herramienta en marcha y los tok/s. |
| Al acabar | ✓ listo en N s, durante unos segundos. |

Si la ventana es estrecha se quitan trozos: primero el esfuerzo, luego el proveedor y luego el 5 h.

## Aviso al cambiar de modo

Al cambiar de modo con Tab (Build, Plan…), la barra avisa durante un par de segundos. Hay tres estilos:

<img src="img/barra-avisos-modo.png" alt="los tres avisos: pestaña de color, etiqueta y barra de color" width="1258">

| Estilo | Cómo se ve |
| --- | --- |
| pestaña de color *(serie)* | El nombre del modo encima de la barra, con el fondo del color del modo. |
| etiqueta encima | «Modo Plan» encima de la barra, con el texto del color del modo. |
| barra de color | La barra entera del color del modo con «◆ Modo Plan», sin fila extra. |
| no | Sin aviso. |

El estilo se fija en el momento del cambio: si cambias el ajuste mientras se ve un aviso, ese aviso
no cambia y el siguiente ya sale con el estilo nuevo.

## Opciones

En `/panel-settings` › Barra de conversación. De serie, el primer valor.

| Opción | Valores |
| --- | --- |
| Mostrar | sí · no |
| En la pantalla de inicio | visible · oculta |
| Fondo | al trabajar · siempre (el color del proveedor también en reposo) · nunca |
| Repetidos de opencode | ocultos · visibles |
| Modo | oculto · visible (Build, Plan… delante del modelo, con el color del modo) |
| Proveedor | visible · oculto |
| Esfuerzo | visible · oculto |
| Límite de 5 h | visible · oculto (solo con la suscripción de Claude) |
| Aviso al cambiar de modo | pestaña de color · etiqueta encima · barra de color · no |
| Al acabar | solo el tiempo · con tok/s · con tokens (total escrito en el turno) · no |

<img src="img/barra-opciones.png" alt="la barra de serie, con fondo siempre, con el modo y solo con el modelo" width="1140">

**Repetidos de opencode**: mientras la barra está puesta, esconde la línea «Plan · modelo» del
cuadro de texto y el consumo de abajo, que ya salen en la barra. Al quitar la barra vuelven.

<img src="img/barra-repetidos.png" alt="el cuadro de texto con los repetidos ocultos y con los repetidos a la vista" width="1258">

---

← [Ajustes](ajustes.md) · [Desarrollo](desarrollo.md) →
