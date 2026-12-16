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

## Opciones

![las opciones de Contexto en /panel-settings](../img/menu-contexto.png)

| Opción | Valores | De serie | Qué cambia |
| --- | --- | --- | --- |
| Mostrar sección | sí · no | sí | Si la sección sale en el panel. También se cambia en [Secciones y orden](../ajustes/secciones-y-orden.md). |
| Barra | normal · mediana · fina · sin barra | normal | El grosor de la barra. |
| Desglose | visible · oculto | visible | La lista de categorías con sus tokens. |
| Detalle | oculto · desplegable · siempre abierto | oculto | Lo que hay dentro de cada categoría: qué archivos, qué herramientas… |
| Libre y reserva | visibles · ocultas | visibles | Las filas de espacio libre y reserva de compactación. |
| Nota de compactación | visible · oculta | visible | La línea «compacta al llegar a…». |

### Barra

![las cuatro barras: normal, mediana, fina y sin barra](../img/contexto-barras.png)

### Detalle

Con **desplegable**, un clic en ▸ abre una categoría y otro en ▾ la cierra. La fila «y N más» abre un
diálogo con todo lo que ha mandado opencode. Con **siempre abierto**, se ven todas a la vez.

| Desplegable | Siempre abierto |
| --- | --- |
| <img src="../img/contexto-desplegable.png" alt="detalle desplegable con Archivos abierto" width="306"> | <img src="../img/contexto-detalle-abierto.png" alt="detalle siempre abierto" width="306"> |
