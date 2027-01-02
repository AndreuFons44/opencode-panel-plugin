# Límites de uso

[Documentación](../README.md) › [El panel](README.md)

Cuánto llevas gastado de tus límites de uso y cuándo se reinician. Por ahora solo los da la
suscripción de Claude (Claude Agent), así que la sección solo sale con esos modelos.

![la sección Límites de uso con la sesión de 5 h y la semana](../img/seccion-limites.png)

## Qué enseña

| Campo | Qué es |
| --- | --- |
| «hace 5s» | Lo reciente que es el dato. Se actualiza con cada respuesta de Claude, sin llamadas ni credenciales extra. |
| Sesión (5 h) | El % usado de la ventana de 5 horas, con su barra. En **verde**; en **amarillo** desde el 60 % y en **rojo** desde el 85 % o si Claude ya rechaza peticiones. |
| Semana | Lo mismo para el límite semanal. |
| «se reinicia…» | Cuándo vuelve a empezar cada ventana. De serie, lo que falta («en 2h 10m»); a más de un día, el día y la hora («mar 09:00»). |

El último dato se guarda: al abrir opencode se ve el de la última vez hasta la siguiente respuesta.

## El aviso de ritmo

**Viene apagado.** Para verlo: `/panel-settings` › Límites de uso › **Aviso de ritmo**.

![la sección Límites de uso con el aviso «a este ritmo se agota en 1h 05m» bajo la sesión](../img/seccion-limites-ritmo.png)

Calcula si, gastando como hasta ahora, llegas al tope antes del reinicio. Usa dos datos que manda Claude con cada
respuesta: el % gastado y la hora del reinicio. Con la hora sabe cuándo empezó la ventana, y el resto es una regla de tres.

Por ejemplo, en la sesión de 5 h, si queda 1 h para el reinicio es que han pasado 4. Si llevas un 90 %, gastas un
22,5 % por hora: el 10 % que queda dura unos 27 minutos, menos que la hora que falta, y avisa.

Es una **estimación**, y a veces se equivoca:

- Reparte el gasto por igual. Si acabas de empezar a gastar mucho, tarda en notarlo; si has gastado mucho al principio
  y ya has parado, avisa de más hasta que baja la media.
- En la semana cuenta también las noches y los días que no trabajas.
- No sale al principio, cuando diría cualquier cosa: hace falta que haya pasado una décima parte de la ventana (media
  hora en la de 5 h, unas 17 horas en la semana) y llevar gastado al menos un 5 %.

## Opciones

![las opciones de Límites de uso en /panel-settings](../img/menu-limites.png)

| Opción | Valores | De serie | Qué cambia |
| --- | --- | --- | --- |
| Mostrar sección | sí · no | sí | Si la sección sale en el panel. También se cambia en [Secciones y orden](../ajustes/secciones-y-orden.md). |
| Barra de uso | gruesa · mediana · fina · oculta | gruesa | Cuánto has gastado de cada límite: el grosor de la barra, o sin ella. |
| Qué límites se ven | los dos · solo 5 h · solo la semana | los dos | Si solo te importa uno, el otro no sale. |
| Aviso de ritmo | si no llega · siempre · oculto | oculto | Si [al ritmo que llevas](#el-aviso-de-ritmo) se agota antes del reinicio. Con *siempre*, también «✓ a este ritmo llega al reinicio». |
| Cuándo se reinicia | lo que falta · la hora | lo que falta | «se reinicia en 2h 10m», o la hora: «a las 18:00», «mañana a las 09:00», «el jue a las 09:00» (a una semana, con el número: «el mar 22 a las 09:00»). |
