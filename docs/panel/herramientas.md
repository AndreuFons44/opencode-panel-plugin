# Herramientas

[Documentación](../README.md) › [El panel](README.md)

Qué herramientas ha usado el modelo en la sesión y cuántas veces.

![la sección Herramientas con todowrite, subagent y read](../img/seccion-herramientas.png)

## Qué enseña

| Campo | Qué es |
| --- | --- |
| Título | El total de llamadas a estas herramientas en la sesión. En una conversación larga, solo de los [últimos mensajes](README.md#solo-de-los-últimos-mensajes). |
| Cada fila | Una herramienta y cuántas veces se ha llamado (×3). Las que han fallado lo marcan, y la que se está ejecutando ahora se resalta. |
| Tiempo | Si lo enciendes: lo que han tardado todas sus llamadas. |
| «└ código 1: npm test» | Si enciendes el último fallo: por qué falló la última que falló. También los comandos que acaban mal, que opencode da por buenos y no llevan ✗. |
| «▸ N más» | Con *Cuántas se ven › las 5 primeras*, el resto se resume aquí. Un clic las enseña todas y «▾ menos» vuelve. |

Las de los servidores MCP no se cuentan aquí: salen en [MCP](mcp.md).

Con todo encendido:

![la sección Herramientas por tiempo, con lo que ha tardado cada una y el último fallo](../img/seccion-herramientas-completa.png)

## Opciones

![las opciones de Herramientas en /panel-settings](../img/menu-herramientas.png)

| Opción | Valores | De serie | Qué cambia |
| --- | --- | --- | --- |
| Mostrar sección | sí · no | sí | Si la sección sale en el panel. También se cambia en [Secciones y orden](../ajustes/secciones-y-orden.md). |
| Cuántas se ven | todas · las 5 primeras | todas | Si la lista enseña todas o solo las 5 primeras, según el orden. |
| Orden | por usos · por tiempo | por usos | Primero las más usadas, o las que más han tardado. |
| Tiempo de cada una | visible · oculto | oculto | La columna con el tiempo. |
| Último fallo | visible · oculto | oculto | La línea con el fallo, debajo de su herramienta. Si está entre las plegadas, no sale hasta abrirlas. |
