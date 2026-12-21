# Revisión de código

[Documentación](../README.md) › [El panel](README.md)

Quién está revisando el código y qué está haciendo, y los cambios que aún no tienen commit. Recoge el
comando `/review` y tus agentes revisores.

| En marcha | Hecha |
| --- | --- |
| <img src="../img/seccion-revision-en-marcha.png" alt="el agente revisor en marcha desde hace 4 segundos, pensando, y dos archivos sin commit" width="332"> | <img src="../img/seccion-revision.png" alt="la revisión hecha hace 2 segundos y dos archivos sin commit" width="332"> |

## Ver solo el revisor

Si no te interesan los archivos, pon **Archivos con cambios** en *ocultos*. Queda solo el revisor, y la
sección no sale hasta que haya una revisión:

<img src="../img/seccion-revision-solo-revisor.png" alt="la sección solo con el revisor, su encargo y lo que está haciendo" width="332">

## Lanzar una revisión

**Con un agente.** Pídeselo al modelo («que el revisor mire los cambios»). Cuenta como revisor cualquier
agente con «revis» o «review» en el nombre: `revisor`, `code-reviewer`…

**Con `/review`**, que ya viene con opencode. Lo hace el modelo principal:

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
| Título | «en marcha», «hecha», «falló» o «cortada». «sin revisar» si hay cambios y ninguna revisión en la sesión. |
| Revisor | El nombre del agente, o `/review`. A la derecha, las herramientas que lleva y el tiempo; al acabar, hace cuánto. Si hay varios en marcha, salen todos. |
| └ | Qué se revisa: el encargo del agente o, con `/review`, los cambios sin commit, un commit, una rama o una PR. |
| ⟳ | Qué está haciendo: «pensando…», «escribiendo…» o la herramienta que usa. |
| ▲ N archivos cambiados después | Archivos que el modelo ha tocado en esta sesión desde que acabó la revisión: puede que toque repetirla. Lo que cambies tú en tu editor no cuenta aquí. |
| Sin commit | Cuántos archivos tienen cambios según git, con las líneas añadidas en verde y las quitadas en rojo. |
| Archivos | Cada archivo con sus líneas, primero los que más cambian. |

Los cambios sin commit se ponen al día solos. Un commit hecho fuera de opencode puede tardar hasta
medio minuto en notarse. Si la carpeta no usa git, solo sale el revisor.

Un agente revisor sale también en [En segundo plano](segundo-plano.md), como los demás agentes.

## Opciones

![las opciones de Revisión de código en /panel-settings](../img/menu-revision.png)

| Opción | Valores | De serie | Qué cambia |
| --- | --- | --- | --- |
| Mostrar sección | sí · no | sí | Si la sección sale en el panel. También se cambia en [Secciones y orden](../ajustes/secciones-y-orden.md). |
| Agentes revisores | visibles · ocultos | visibles | Si salen tus agentes además de `/review`. |
| Qué está haciendo | visible · oculto | visible | La línea ⟳ mientras revisa. |
| Archivos con cambios | desplegable · entera · solo el total · ocultos | desplegable | Con más de 5 archivos: la lista se recorta con «▸ … más», o sale siempre entera. *Solo el total* deja la línea «Sin commit»; *ocultos* deja solo el revisor. |
| Cuándo sale | con cambios · solo al revisar | con cambios | Si aparece en cuanto hay cambios sin commit, o solo cuando hay una revisión. |
