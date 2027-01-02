# Consumo de la sesión

[Documentación](../README.md) › [El panel](README.md)

Cuántos tokens lleva la sesión, de qué tipo y cuánto ha ayudado la caché.

![la sección Consumo de la sesión](../img/seccion-consumo.png)

## Qué enseña

| Campo | Qué es |
| --- | --- |
| Título | El total de tokens de la sesión. |
| ↑ Entrada | Tokens que se han mandado al modelo sin salir de la caché. |
| ↓ Salida | Tokens que ha escrito el modelo. |
| ✻ Razonamiento | Tokens que ha usado pensando, si el modelo razona. |
| ⟳ Caché leída | Entrada que ha salido de la caché: más barata y más rápida. |
| ⟳ Caché escrita | Entrada que se ha guardado en la caché para los turnos siguientes. |
| Acierto de caché | Qué parte de la entrada ha salido de la caché, con su barra. Cuanto más alto, mejor. |
| Coste | Lo que lleva gastado la sesión en dólares, según opencode. Con la suscripción de Claude o modelos locales es 0 y no sale. |

## Opciones

![las opciones de Consumo de la sesión en /panel-settings](../img/menu-consumo.png)

| Opción | Valores | De serie | Qué cambia |
| --- | --- | --- | --- |
| Mostrar sección | sí · no | sí | Si la sección sale en el panel. También se cambia en [Secciones y orden](../ajustes/secciones-y-orden.md). |
| Coste en dólares | visible · oculto | visible | Si sale la fila del coste (cuando lo hay). |
