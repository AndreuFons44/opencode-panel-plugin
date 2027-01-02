# Modelo

[Documentación](../README.md) › [El panel](README.md)

Arriba del todo, con qué modelo estás trabajando.

![la franja de color con el nombre de la empresa y la sección Modelo](../img/seccion-modelo.png)

## Qué enseña

| Campo | Qué es |
| --- | --- |
| Franja de color | El nombre de la **empresa** del modelo con su color (Claude naranja, OpenAI verde, Google azul…). Los modelos locales van en gris. Mientras la IA trabaja, a la derecha pone «trabajando…». |
| Nombre | El modelo activo, (Claude Sonnet 5, GPT-5…). |
| Conexión | Con qué se conecta: Claude Agent, Ollama (local), OpenAI… |
| Esfuerzo | El nivel de razonamiento elegido (bajo, medio, alto…), «por defecto» si no has elegido ninguno, o «—» si el modelo no tiene. Un clic pasa al siguiente y, en el `‹`, al anterior. Vale desde tu próximo mensaje. |

Y, si lo enciendes en las opciones:

![la sección Modelo con el modo, el contexto máximo, qué admite y otros modelos usados](../img/seccion-modelo-completa.png)

| Campo | Qué es |
| --- | --- |
| Modo | El modo de opencode elegido en el cuadro de texto (Build, Plan…). En la conversación de un subagente no hay cuadro de texto, y no sale. |
| Contexto máximo | Cuántos tokens le caben. |
| Admite | Lo que se le puede mandar además de texto: imágenes, PDF, audio, vídeo; o «solo texto». |
| Precio por millón | Dólares por millón de tokens, de entrada y de salida: «$3 · $15», o «gratis». Solo si opencode lo sabe: con la suscripción de Claude o los modelos de Ollama no sale. |
| También en esta conversación | Los demás modelos que han respondido, con sus turnos. En una conversación larga opencode solo tiene cargados los últimos mensajes, y entonces pone «También en los últimos mensajes». |

Al cambiar de modo, opencode vuelve al esfuerzo por defecto.

## Opciones

![las opciones de Modelo en /panel-settings](../img/menu-modelo.png)

| Opción | Valores | De serie | Qué cambia |
| --- | --- | --- | --- |
| Mostrar sección | sí · no | sí | Si la sección sale en el panel. También se cambia en [Secciones y orden](../ajustes/secciones-y-orden.md). |
| Cómo se ve | completo · en una línea | completo | *En una línea* deja el nombre y el esfuerzo al lado del título: «Sonnet 5  alto». Un clic en el esfuerzo también lo cambia. |
| Modo | visible · oculto | oculto | El modo elegido (Build, Plan…). |
| Contexto máximo | visible · oculto | oculto | Cuántos tokens le caben. |
| Qué admite | visible · oculto | oculto | Si acepta imágenes, PDF, audio… |
| Precio | visible · oculto | oculto | Dólares por millón de tokens, de entrada y de salida. |
| Otros modelos usados | visibles · ocultos | ocultos | Los demás modelos de la conversación, con sus turnos. |

