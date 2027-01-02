# En segundo plano

[Documentación](../README.md) › [El panel](README.md)

Los subagentes y comandos que el modelo ha lanzado para que trabajen por detrás. Solo sale cuando
hay alguno.

![un subagente explorador terminado, con una herramienta](../img/seccion-segundo-plano.png)

## Qué enseña

| Campo | Qué es |
| --- | --- |
| Título | Cuántas tareas siguen en marcha («0 activas» si todas han acabado). |
| Cada tarea | El subagente o comando, con su estado: en marcha, ✓ terminado o ✗ con fallos, y desde hace cuánto. |
| Debajo | Lo que está haciendo ahora y, junto al tiempo, cuántas herramientas lleva («3 herram. · ↻ 34s»). |
| Lo que ha lanzado | Dentro de cada subagente, lo que ha lanzado él. Cuando acaba se resume en una línea («▸ 2 comandos · 7s»): un clic enseña cada cosa y otro lo cierra. Ese resumen se guarda media hora. |

![la vista de opencode al acabar, con el subagente terminado en el panel](../img/vista-listo.png)

## Opciones

![las opciones de En segundo plano en /panel-settings](../img/menu-segundo-plano.png)

| Opción | Valores | De serie | Qué cambia |
| --- | --- | --- | --- |
| Mostrar sección | sí · no | sí | Si la sección sale en el panel. También se cambia en [Secciones y orden](../ajustes/secciones-y-orden.md). |
| Textos largos | recortados · enteros | recortados | Nombre, encargo y lo que está haciendo, en una línea recortada; o enteros, siguiendo en las líneas de abajo (lo que está haciendo, hasta 2). |
| Tareas terminadas | 1 minuto · 5 minutos · no se quedan | 1 minuto | Cuánto se quedan a la vista las tareas que acaban, con ✓ o ✗. |
