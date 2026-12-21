# Cambios sin commit

[Documentación](../README.md) › [El panel](README.md)

Los archivos de la carpeta que has cambiado y aún no tienen commit, según git.

<img src="../img/seccion-cambios.png" alt="siete archivos con cambios, cinco a la vista y dos más plegados, con las líneas añadidas y quitadas de cada uno" width="332">

**Viene apagada.** Para verla: `/panel-settings` › Cambios sin commit › **Mostrar sección**.

## Qué enseña

| Campo | Qué es |
| --- | --- |
| Título | A la derecha, las líneas añadidas en verde y las quitadas en rojo, sumando todos los archivos. |
| Archivos | Cada archivo con sus líneas, primero los que más cambian. |
| ▸ … más | Con más de 5 archivos, los que faltan. Un clic los enseña y otro los cierra. |

Se pone al día sola. Un commit hecho fuera de opencode puede tardar hasta medio minuto en notarse. Si no
hay cambios, o la carpeta no usa git, no sale.

Para saber si alguien los está revisando, mira [Revisión de código](revision.md).

## Opciones

![las opciones de Cambios sin commit en /panel-settings](../img/menu-cambios.png)

| Opción | Valores | De serie | Qué cambia |
| --- | --- | --- | --- |
| Mostrar sección | sí · no | no | Si la sección sale en el panel. También se cambia en [Secciones y orden](../ajustes/secciones-y-orden.md). |
| Archivos | desplegable · entera · solo el total | desplegable | Con más de 5 archivos, la lista se recorta con «▸ … más», o sale siempre entera. *Solo el total* deja cuántos son. |
