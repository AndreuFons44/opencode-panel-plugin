# Code review

[Documentación](../README.md) › [El panel](README.md)

El último `/review` de la sesión y lo que queda por revisar: los cambios sin commit de la carpeta.
Solo sale si hay cambios o si has lanzado un review.

| Revisado | En marcha |
| --- | --- |
| <img src="../img/seccion-review.png" alt="review hecho hace 30 segundos, con un archivo cambiado después y dos archivos sin commit" width="332"> | <img src="../img/seccion-review-en-marcha.png" alt="review en marcha desde hace 7 segundos, con siete archivos sin commit" width="332"> |

## Lanzar un review

`/review` ya viene con opencode. Escríbelo solo, o con lo que quieras revisar detrás:

| Comando | Qué revisa |
| --- | --- |
| `/review` | Los cambios sin commit. |
| `/review 1a2b3c4` | Un commit. |
| `/review devel` | Tu rama comparada con esa. |
| `/review 12` | La PR número 12 (también vale su enlace). |

Los fallos que encuentra los cuenta el modelo en la conversación; la sección no los resume.

## Qué enseña

| Campo | Qué es |
| --- | --- |
| Título | Cómo va el review: `↻ 7s` en marcha, `✓ hace 3m` hecho, `✗ falló` o `■ cortado`. «sin revisar» si hay cambios y ningún review en la sesión. |
| Revisado | Qué se revisó: los cambios sin commit, un commit, una rama o una PR. «Revisando» mientras está en marcha. |
| ▲ N archivos cambiados después | Archivos que el modelo ha tocado en esta sesión desde que acabó el review: puede que toque repetirlo. Lo que cambies tú en tu editor no cuenta aquí. |
| Sin commit | Cuántos archivos tienen cambios según git, con las líneas añadidas en verde y las quitadas en rojo. |
| Archivos | Cada archivo con sus líneas, primero los que más cambian. |

Los cambios sin commit se ponen al día solos. Un commit hecho fuera de opencode puede tardar hasta
medio minuto en notarse. Si la carpeta no usa git, solo sale el review.

## Opciones

![las opciones de Code review en /panel-settings](../img/menu-review.png)

| Opción | Valores | De serie | Qué cambia |
| --- | --- | --- | --- |
| Mostrar sección | sí · no | sí | Si la sección sale en el panel. También se cambia en [Secciones y orden](../ajustes/secciones-y-orden.md). |
| Cuándo sale | con cambios · solo tras un review | con cambios | Si aparece en cuanto hay cambios sin commit, o solo cuando has lanzado un `/review` en la sesión. |
| Archivos | desplegable · entera · solo el total | desplegable | Con más de 5 archivos: se recorta con «▸ … más» para verlos todos, o salen siempre. Con «solo el total» no hay lista. |
