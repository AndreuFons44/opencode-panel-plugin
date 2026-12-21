# Revisión de código

[Documentación](../README.md) › [El panel](README.md)

Quién está revisando el código y qué está haciendo. Recoge el comando `/review` y tus agentes
revisores. Solo sale cuando hay una revisión en marcha, y se queda 5 minutos al acabar (se puede cambiar).

| En marcha | Hecha |
| --- | --- |
| <img src="../img/seccion-revision-en-marcha.png" alt="el agente revisor en marcha desde hace 3 segundos, con su encargo y pensando" width="332"> | <img src="../img/seccion-revision.png" alt="la revisión del agente revisor, hecha hace 2 minutos" width="332"> |

Los archivos con cambios tienen su propia sección: [Cambios sin commit](cambios.md).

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
| Título | «en marcha», «hecha», «falló» o «cortada». Con varios a la vez, cuántos hay en marcha. |
| Revisor | El nombre del agente, o `/review`. A la derecha, las herramientas que lleva y el tiempo; al acabar, hace cuánto. Si hay varios en marcha, salen todos. |
| └ | Qué se revisa: el encargo del agente o, con `/review`, los cambios sin commit, un commit, una rama o una PR. |
| ⟳ | Qué está haciendo: «pensando…», «escribiendo…» o la herramienta que usa. |
| ▲ N archivos cambiados después | Archivos que el modelo ha tocado en esta sesión desde que acabó la revisión: puede que toque repetirla. Lo que cambies tú en tu editor no cuenta aquí. |

Un agente revisor sale también en [En segundo plano](segundo-plano.md), como los demás agentes.

## Opciones

![las opciones de Revisión de código en /panel-settings](../img/menu-revision.png)

| Opción | Valores | De serie | Qué cambia |
| --- | --- | --- | --- |
| Mostrar sección | sí · no | sí | Si la sección sale en el panel. También se cambia en [Secciones y orden](../ajustes/secciones-y-orden.md). |
| Agentes revisores | visibles · ocultos | visibles | Si salen tus agentes además de `/review`. |
| Qué está haciendo | visible · oculto | visible | La línea ⟳ mientras revisa. |
| Al acabar | 1 minuto · 5 minutos · 15 minutos · toda la sesión · no se queda | 5 minutos | Cuánto se queda a la vista la revisión acabada. Con *toda la sesión* sigues viendo si el modelo ha cambiado archivos después; con *no se queda*, solo sale mientras revisa. |
