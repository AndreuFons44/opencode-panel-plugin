# Contexto

[Documentación](../README.md) › [El panel](README.md)

Cuánto de la ventana de contexto del modelo está ocupado y con qué, al estilo de `/context` de
Claude Code.

![la sección Contexto con la barra y el desglose por categorías](../img/seccion-contexto.png)

## Qué enseña

| Campo | Qué es |
| --- | --- |
| Título | Tokens usados / tamaño de la ventana y el %. En **verde**; en **amarillo** desde el 60 % y en **rojo** desde el 85 %. Con `≈` delante, opencode solo ha podido estimar el desglose. |
| Barra | Un tramo de color por categoría. A la derecha, rayada, la reserva de compactación. |
| Categorías | Qué ocupa el contexto: prompt del sistema, herramientas del sistema, herramientas MCP, subagentes, archivos de memoria (`AGENTS.md`…), skills, archivos, shell, mensajes y resumen compactado. Solo salen las que ocupan algo. Cada una con sus tokens y su %. |
| Espacio libre | Lo que queda libre de la ventana. |
| Reserva compactación | Lo que opencode guarda para poder resumir la conversación cuando se llena. |
| «compacta al llegar a…» | A partir de cuántos tokens opencode resumirá la conversación para hacer sitio. |

## La ventana del contexto

Haz clic en una categoría, por ejemplo «Archivos», y se abre una ventana con todo lo que hay dentro. También se
abre escribiendo **`/panel-context`**.

![la ventana del contexto con un archivo elegido: lo que se leyó y lo que se cambió](../img/contexto-ventana.png)

A la izquierda están los tipos de contexto, con las piezas del que has elegido; a la derecha, el contenido de
la pieza:

| Tipo | Qué se ve |
| --- | --- |
| Prompt del sistema, archivos de memoria | El texto que recibe la IA. |
| Herramientas del sistema | Cada herramienta: qué se le explica a la IA, sus parámetros y si se ha usado. |
| Herramientas MCP | La guía que recibe la IA y cada llamada, con lo que se pidió y lo que devolvió. |
| Skills | Las disponibles, con para qué sirve cada una, y las que se han cargado. |
| Archivos | Lo que se ha leído, escrito o cambiado de cada uno. Avisa si se ha leído más de una vez sin cambios, porque eso ocupa sitio sin aportar nada. |
| Shell | Cada comando y su salida. |
| Subagentes | El encargo de cada uno y, con «↳», lo que devolvió. |
| Mensajes | La conversación en orden y, al final, el razonamiento. |
| Resumen compactado | El resumen que ha hecho opencode de lo anterior. |

![la ventana del contexto con una herramienta elegida](../img/contexto-ventana-herramientas.png)

| Tecla | Qué hace |
| --- | --- |
| `↑` `↓` | Pasar de una pieza a otra. |
| `←` `→` | Ir al tipo anterior o al siguiente. |
| `re pág` `av pág` | Mover el texto. |
| Escribir | Buscar una pieza por su nombre, o un tipo. |
| `enter` | En una terminal estrecha, ver el contenido de la pieza elegida. |
| `esc` | Borrar lo buscado, volver a la lista o cerrar. |

Cuando opencode compacta la conversación, los mensajes de antes salen del contexto y queda su resumen. La ventana lo
avisa arriba, y esos mensajes ya no salen en ella.

Los tokens de cada pieza son aproximados: opencode mide el total de cada tipo, y aquí se reparte entre sus piezas.

## Opciones

![las opciones de Contexto en /panel-settings](../img/menu-contexto.png)

| Opción | Valores | De serie | Qué cambia |
| --- | --- | --- | --- |
| Mostrar sección | sí · no | sí | Si la sección sale en el panel. También se cambia en [Secciones y orden](../ajustes/secciones-y-orden.md). |
| Barra de uso | gruesa · mediana · fina · oculta | gruesa | Cuánto del contexto está ocupado: el grosor de la barra, o sin ella. |
| Lista de categorías | visible · oculto | visible | La lista de categorías con sus tokens. |
| Detalle de cada categoría | en una ventana · desplegable · siempre abierto · oculto | en una ventana | Cómo se ve lo que hay dentro de cada categoría: qué archivos, qué herramientas… |
| Espacio libre y reserva | visible · oculto | visible | Las filas de espacio libre y reserva de compactación. |
| Nota de compactación | visible · oculta | visible | La línea «compacta al llegar a…». |

### Barra de uso

![la barra gruesa, mediana, fina y oculta](../img/contexto-barras.png)

### Detalle de cada categoría

Con **en una ventana**, un clic en una categoría abre [su ventana](#la-ventana-del-contexto). Con **desplegable**,
un clic en ▸ la abre en el propio panel y otro en ▾ la cierra; la fila «y N más» lleva a la ventana. Con **siempre
abierto**, se ven todas a la vez, y un clic también abre la ventana. Con **oculto**, solo salen los totales.

| Desplegable | Siempre abierto |
| --- | --- |
| <img src="../img/contexto-desplegable.png" alt="detalle desplegable con Archivos abierto" width="306"> | <img src="../img/contexto-detalle-abierto.png" alt="detalle siempre abierto" width="306"> |
