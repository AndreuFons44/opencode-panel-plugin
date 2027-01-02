# Cambios sin commit

[Documentación](../README.md) › [El panel](README.md)

Los archivos de la carpeta que has cambiado y aún no tienen commit, según git.

<img src="../img/seccion-cambios.png" alt="cinco archivos por carpetas, con su letra y sus líneas añadidas y quitadas, y 3 más plegados" width="338">

**Viene apagada.** Para verla: `/panel-settings` › Cambios sin commit › **Mostrar sección**.

## Qué enseña

| Campo | Qué es |
| --- | --- |
| Título | A la derecha, las líneas añadidas en verde y las quitadas en rojo, sumando todos los archivos. Un clic abre el [inspector](#ver-los-cambios-de-cada-archivo). |
| Carpetas | Cada una con cuántos archivos tiene cambiados, contando los plegados. Los de la carpeta principal van al final, en «raíz». |
| Archivos | Cada archivo con sus líneas: **A** nuevo, **M** modificado y **D** borrado. Un clic lo abre en el inspector. |
| ▸ … más | Con más de 5 archivos, los que faltan; a la vista quedan los que más cambian. Un clic los enseña y otro los cierra. |

Se pone al día sola. Un commit hecho fuera de opencode puede tardar hasta medio minuto en notarse. Si no
hay cambios, o la carpeta no usa git, no sale.

Para saber si alguien los está revisando, mira [Revisión de código](revision.md).

## Ver los cambios de cada archivo

Haz clic en un archivo de la sección, escribe **`/panel-changes`** o haz clic en el «+6 −2» de la [barra de conversación](../barra/opciones.md) si lo
tienes puesto. Con los dos últimos funciona aunque la sección esté apagada.

![el inspector: los archivos por carpetas a la izquierda y las líneas cambiadas del elegido a la derecha](../img/inspector-cambios.png)

A la izquierda, los archivos por carpetas: **A** nuevo, **M** modificado y **D** borrado. A la derecha, solo
lo que cambia, con tres líneas alrededor; lo que se salta sale como «··· 24 líneas sin cambios».

| Tecla | Qué hace |
| --- | --- |
| ↑ ↓ | Pasar de un archivo a otro. También con un clic. |
| ← → | Ir al cambio anterior o al siguiente del archivo. Los que están muy juntos cuentan como uno, mientras quepan en la ventana. |
| re pág · av pág | Mover lo de la derecha. También con la rueda. |
| Escribir | Buscar archivos por su nombre o su carpeta. `esc` borra la búsqueda. |
| enter | Abrir un archivo generado, como `package-lock.json`, que sale plegado. |
| esc | Cerrar. |

Si algo cambia mientras está abierto, se pone al día en unos segundos.

Solo sirve para mirar: no cambia archivos ni hace commits. La ventana crece con la terminal, hasta 180
columnas. En ventanas estrechas (menos de 100 columnas) sale
primero la lista; `enter` abre los cambios y `esc` vuelve. De un archivo con muchos cambios enseña las primeras
1500 líneas.

## Opciones

![las opciones de Cambios sin commit en /panel-settings](../img/menu-cambios.png)

| Opción | Valores | De serie | Qué cambia |
| --- | --- | --- | --- |
| Mostrar sección | sí · no | no | Si la sección sale en el panel. También se cambia en [Secciones y orden](../ajustes/secciones-y-orden.md). |
| Agrupar por carpeta | sí · no | sí | Los archivos debajo de su carpeta, o con *no*, una sola lista con la ruta de cada uno, primero los que más cambian. |
| Lista de archivos | desplegable · entera · solo el total | desplegable | Con más de 5 archivos, la lista se recorta con «▸ … más», o sale siempre entera. *Solo el total* deja cuántos son. |
