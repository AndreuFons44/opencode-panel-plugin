# Límites de uso

[Documentación](../README.md) › [El panel](README.md)

Cuánto llevas gastado de tus límites de uso y cuándo se reinician. Por ahora solo los da la
suscripción de Claude (Claude Agent), así que la sección solo sale con esos modelos.

![la sección Límites de uso con la sesión de 5 h y la semana](../img/seccion-limites.png)

## Qué enseña

| Campo | Qué es |
| --- | --- |
| «hace 5s» | Lo reciente que es el dato. Se actualiza con cada respuesta de Claude, sin llamadas ni credenciales extra. |
| Sesión (5 h) | El % usado de la ventana de 5 horas, con su barra. En **verde**; en **amarillo** desde el 60 % y en **rojo** desde el 85 %. Al llegar al límite pone 100 %. |
| Semana | Lo mismo para el límite semanal. |
| «se reinicia…» | Cuándo vuelve a empezar cada ventana. De serie, lo que falta («en 2h 10m»); a más de un día, el día y la hora («mar 09:00»). |
| Uso extra | El uso extra es una función de pago de Claude para seguir trabajando al llegar al límite. **Activo** sale siempre que se está cobrando. Con la opción encendida, también **disponible**, **sin créditos** o **no disponible**. Claude no dice cuánto llevas gastado. |

![la sección Límites de uso con «Uso extra: disponible» al final](../img/seccion-limites-extra.png)

El último dato se guarda: al abrir opencode se ve el de la última vez hasta la siguiente respuesta.

## Opciones

![las opciones de Límites de uso en /panel-settings](../img/menu-limites.png)

| Opción | Valores | De serie | Qué cambia |
| --- | --- | --- | --- |
| Mostrar sección | sí · no | sí | Si la sección sale en el panel. También se cambia en [Secciones y orden](../ajustes/secciones-y-orden.md). |
| Barra de uso | gruesa · mediana · fina · oculta | gruesa | Cuánto has gastado de cada límite: el grosor de la barra, o sin ella. |
| Qué límites se ven | los dos · solo 5 h · solo la semana | los dos | Si solo te importa uno, el otro no sale. |
| Cuándo se reinicia | lo que falta · la hora | lo que falta | «se reinicia en 2h 10m», o la hora: «a las 18:00», «mañana a las 09:00», «el jue a las 09:00» (a una semana, con el número: «el mar 22 a las 09:00»). |
| Uso extra | visible · oculto | oculto | Si puedes seguir, pagando aparte, al llegar al límite. Mientras se está cobrando sale siempre. |
