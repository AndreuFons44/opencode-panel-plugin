# Barra de conversación

[Documentación](../README.md) › Barra de conversación

Una línea justo encima del cuadro de texto, a todo su ancho, con el modelo y el contexto de un
vistazo. Así no hace falta mirar el panel para lo básico.

![la barra en reposo, trabajando y al acabar](../img/barra-estados.png)

## Qué enseña

| Campo | Qué es |
| --- | --- |
| ● | El color de la empresa del modelo. |
| Modelo | El nombre del modelo activo. Con la opción *Modo*, delante va el modo de opencode (Build, Plan…). |
| Proveedor | Con qué se conecta (Claude Agent, Ollama…). |
| Esfuerzo | El nivel de razonamiento, si el modelo tiene. |
| Cambios sin commit | Las líneas añadidas y quitadas, «+6 −2», si lo enciendes en las [opciones](opciones.md#cambios-sin-commit). |
| Contexto | A la derecha: tokens usados / ventana y el %, con los colores del [contexto](../panel/contexto.md). |
| 5h | El % usado de tu ventana de 5 horas de Claude (solo con la suscripción). |

Si la ventana es estrecha se quitan trozos: primero el esfuerzo, luego el proveedor, los cambios sin
commit, el 5h y, lo último, el modo.

## Estados

| Estado | Cómo se ve |
| --- | --- |
| En reposo | Con el mismo fondo que el cuadro de texto de abajo, para que parezcan una pieza. |
| Trabajando | Toda la barra del color del proveedor (el mismo de la franja del panel), con el texto en negro o blanco según se lea mejor: «trabajando 7s», la herramienta en marcha y los tok/s de lo que lleva el turno. Salen al acabar su primer paso: en una respuesta de un solo paso no da tiempo a verlos. |
| Al acabar | «✓ listo en 13s» durante unos segundos. Si la paras tú o falla, no sale. Lo que enseña se elige en la opción *Aviso al acabar*. |

También puede salir en la **pantalla de inicio**, antes de la primera pregunta.

## Más

- [Aviso al cambiar de modo](avisos-de-modo.md): cómo avisa cuando pasas de Build a Plan.
- [Opciones](opciones.md): fondo, qué datos enseña, repetidos de opencode…
