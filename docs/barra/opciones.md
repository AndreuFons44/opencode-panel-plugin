# Opciones de la barra

[Documentación](../README.md) › [Barra de conversación](README.md)

En `/panel-settings` › Barra de conversación.

![las opciones de la barra en /panel-settings](../img/menu-barra.png)

| Opción | Valores | De serie | Qué cambia |
| --- | --- | --- | --- |
| Mostrar | sí · no | sí | Si la barra sale encima del cuadro de texto. |
| En la pantalla de inicio | visible · oculta | visible | Si también sale al empezar, antes de la primera pregunta. |
| Fondo | al trabajar · siempre · nunca | al trabajar | Cuándo se pinta con el color del proveedor. Con «siempre», también en reposo. |
| Repetidos de opencode | ocultos · visibles | ocultos | Esconde lo que opencode ya enseña y la barra repite (ver abajo). |
| Modo | oculto · visible | oculto | El modo de opencode (Build, Plan…) delante del modelo, con su color. |
| Proveedor | visible · oculto | visible | Con qué se conecta el modelo. |
| Esfuerzo | visible · oculto | visible | El nivel de razonamiento. |
| Límite de 5 h | visible · oculto | visible | El % de la ventana de 5 h de Claude (solo con suscripción). |
| Aviso al cambiar de modo | pestaña de color · etiqueta encima · barra de color · no | pestaña de color | Ver [Aviso al cambiar de modo](avisos-de-modo.md). |
| Al acabar | solo el tiempo · con tok/s · con tokens · no | solo el tiempo | Qué enseña unos segundos al terminar: «✓ listo en 34s», con los tok/s o con los tokens escritos en el turno. |

## Cómo queda

![la barra de serie, con fondo siempre, con el modo y solo con el modelo](../img/barra-opciones.png)

De arriba abajo: de serie; con *Fondo › siempre*; con *Modo › visible*; y con proveedor, esfuerzo y
límite de 5 h ocultos.

## Repetidos de opencode

Mientras la barra está puesta, esconde la línea «Plan · modelo» del cuadro de texto y el consumo de
abajo, que ya salen en la barra. Al quitar la barra vuelven solos.

![el cuadro de texto con los repetidos ocultos y con los repetidos a la vista](../img/barra-repetidos.png)
