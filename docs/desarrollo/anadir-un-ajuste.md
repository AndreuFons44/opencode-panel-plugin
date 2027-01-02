# Añadir un ajuste

[Documentación](../README.md) › [Desarrollo](README.md)

Los ajustes salen de una sola lista, `SECTION_DEFS` en `src/lib/settings.ts`: secciones, orden, si se
ven de serie y las opciones de cada una. El menú `/panel-settings` se genera a partir de ella, así que
para añadir una opción basta con:

1. Añadirla a su sección en `SECTION_DEFS` (grupo, clave, título, ayuda, valores y valor de serie).
2. Leerla en su sección con `settings().current().values.<sección>.<clave>`.
3. Añadir un test en `test/settings.test.ts` si cambia cómo se resuelven los valores.

Para los textos:

- **El nombre se entiende solo**: «Barra de uso», no «Barra».
- **Las cabeceras son siempre las mismas**, aunque haya una sola opción, y en este orden: Aspecto, Contenido y Al acabar (en la barra de
  conversación: General, Aspecto, Contenido y Avisos; en General: Aspecto y Ajustes rápidos).
- **Lo que se apaga** es «oculto» u «oculta», y las barras, gruesa, mediana, fina u oculta.

Explica la opción nueva en la página de su sección (`docs/panel/…`) y en
[Todas las opciones](../ajustes/todas-las-opciones.md).

## Textos que no caben

El panel mide `WIDTH` columnas (34; las filas de la leyenda del contexto llegan a 35) y el menú,
30 en la lista y 50 en las opciones. Para que un texto no baje de línea junto a un valor a la derecha, recórtalo con
`fit(texto, ancho, …lo demás de la fila)`, de `src/lib/format.ts`: quita al ancho lo que ocupan los
prefijos y el valor, deja un espacio y pone `…` si no cabe.
