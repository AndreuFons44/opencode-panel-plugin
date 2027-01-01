# El panel

[Documentación](../README.md) › El panel

El panel va en la barra lateral derecha de cada sesión. Está hecho de **secciones**, que puedes
ocultar y ordenar en [Secciones y orden](../ajustes/secciones-y-orden.md). Al pasar el ratón por
una sale **⚙**, que abre [sus opciones](../ajustes/tarjeta.md) al lado. De arriba abajo:

<img src="../img/panel-completo.png" alt="el panel completo con todas sus secciones" width="344" align="right">

**Con qué se trabaja**
- [Modelo](modelo.md): qué modelo, con qué se conecta y con qué esfuerzo.
- [Contexto](contexto.md): cuánto de la ventana de contexto está ocupado y con qué.

**Qué se ha usado en la sesión**
- [Herramientas](herramientas.md): cuántas veces se ha llamado a cada una.
- [MCP](mcp.md): el estado de cada servidor MCP *(si hay)*.
- [Skills](skills.md): las skills activadas.

**Cuánto se gasta**
- [Límites de uso](limites.md): tus ventanas de 5 h y semanal de Claude *(si aplica)*.
- [Consumo de la sesión](consumo.md): tokens de entrada, salida y caché.
- [Velocidad](velocidad.md): tokens por segundo.
- [Historial](historial.md): los últimos turnos.

**Qué está pasando ahora**
- [Revisión de código](revision.md): quién revisa y qué está haciendo *(si hay)*.
- [Cambios sin commit](cambios.md): los archivos cambiados y sus líneas *(apagada de serie)*.
- [En segundo plano](segundo-plano.md): subagentes y comandos *(si hay)*.
- [Tareas](tareas.md): la lista de tareas del modelo *(si hay)*.

Las marcadas *(si hay)* solo salen cuando tienen algo que enseñar.

## «Solo de los últimos mensajes»

En una conversación larga, opencode solo tiene cargados los últimos mensajes, unos 20. Herramientas, MCP, Skills,
Historial y Velocidad cuentan a partir de ellos, así que se quedan cortas: entonces lo avisan debajo del título, y en
Velocidad la media pasa a llamarse «Media reciente». No tiene que ver con compactar la conversación. Contexto y
Consumo de la sesión sí son de toda la sesión.

Los colores se adaptan al tema de opencode: en un tema claro, los que no se leerían bien se oscurecen
lo justo.
