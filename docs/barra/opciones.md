# Opciones de la barra

[Documentación](../README.md) › [Barra de conversación](README.md)

En `/panel-settings` › Barra de conversación, o con el ⛯ que sale al pasar el ratón por la barra
([la tarjeta rápida](../ajustes/tarjeta.md)).

![las opciones de la barra en /panel-settings](../img/menu-barra.png)

| Opción | Valores | De serie | Qué cambia |
| --- | --- | --- | --- |
| Mostrar barra | sí · no | sí | Si la barra sale encima del cuadro de texto. |
| En la pantalla de inicio | visible · oculta | visible | Si también sale al empezar, antes de la primera pregunta. |
| Color de fondo | al trabajar · siempre · nunca | al trabajar | Cuándo se pinta con el color del proveedor. Con «siempre», también en reposo. |
| Datos que opencode repite | ocultos · visibles | ocultos | Esconde lo que opencode ya enseña y la barra repite (ver abajo). |
| Modo | oculto · visible | oculto | El modo de opencode (Build, Plan…) delante del modelo, con su color. |
| Conexión | visible · oculto | visible | Con qué se conecta el modelo. |
| Esfuerzo | visible · oculto | visible | El nivel de razonamiento. |
| Límite de 5 h | visible · oculto | visible | El % de la ventana de 5 h de Claude (solo con suscripción). |
| Cambios sin commit | encima de la barra · en la barra · ocultos | ocultos | Las líneas añadidas y quitadas sin commit (ver abajo). |
| Aviso al cambiar de modo | pestaña de color · etiqueta encima · barra de color · oculto | pestaña de color | Ver [Aviso al cambiar de modo](avisos-de-modo.md). |
| Aviso al acabar | solo el tiempo · con tok/s · con tokens · oculto | solo el tiempo | Qué enseña unos segundos al terminar: «✓ listo en 34s», con los tok/s o con los tokens escritos en el turno. |

## Cómo queda

![la barra de serie, con fondo siempre, con el modo y solo con el modelo](../img/barra-opciones.png)

De arriba abajo: de serie; con *Color de fondo › siempre*; con *Modo › visible*; y con conexión, esfuerzo y
límite de 5 h ocultos.

## Cambios sin commit

Con esta opción salen las líneas añadidas (en verde) y quitadas (en rojo) que hay sin commit en la carpeta de
la conversación, las haya cambiado la IA o tú. Con «encima de la barra» van en una etiqueta, a la derecha del todo:

![«+6 −2» encima de la barra, a la derecha](../img/barra-cambios.png)

Con «en la barra» van en la misma línea que el consumo. Si la barra está pintada con el color del proveedor,
salen del color del texto, para que se lean; y si no caben, se quitan.

![«+4844 −1633» dentro de la barra, delante del contexto](../img/barra-cambios-linea.png)

Un clic en los números abre los archivos con [sus cambios](../panel/cambios.md#ver-los-cambios-de-cada-archivo).

Sin cambios, o si la carpeta no usa git, no sale. En la pantalla de inicio tampoco, porque aún no hay
conversación. Si haces el commit fuera de opencode, tarda hasta medio minuto en quitarse. Los archivos
uno a uno están en la sección [Cambios sin commit](../panel/cambios.md) del panel.

## Datos que opencode repite

Mientras la barra está puesta, esconde la línea «Plan · modelo» del cuadro de texto y el consumo de
abajo, que ya salen en la barra. Al quitar la barra vuelven solos.

![el cuadro de texto con los repetidos ocultos y con los repetidos a la vista](../img/barra-repetidos.png)
