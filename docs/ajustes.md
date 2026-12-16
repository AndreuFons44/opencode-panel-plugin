# Ajustes (`/panel-settings`)

[Proyecto](../README.md) · [Documentación](README.md) · [Instalación](instalacion.md) · [Secciones](secciones.md) · **Ajustes** · [Barra de conversación](barra-conversacion.md) · [Desarrollo](desarrollo.md)

**En esta página:** [Moverse por el menú](#moverse-por-el-menú) · [Buscador](#buscador) · [Secciones y orden](#secciones-y-orden) · [Opciones de cada sección](#opciones-de-cada-sección) · [Ajustes desde el archivo de configuración](#ajustes-desde-el-archivo-de-configuración)

**Opciones de:** [Contexto](#contexto) · [Herramientas](#herramientas) · [MCP](#mcp) · [Límites de uso](#límites-de-uso) · [Consumo de la sesión](#consumo-de-la-sesión) · [Historial](#historial) · [En segundo plano](#en-segundo-plano) · [Tareas](#tareas) · [Barra de conversación](#barra-de-conversación)

Escribe **`/panel-settings`** en opencode, o busca «Panel settings» en la paleta de comandos (`ctrl+p`).

<img src="img/ajustes-menu.png" alt="primera pantalla del menú: buscador, Panel (Secciones y orden y la barra de conversación) y Secciones" width="540">

- Los cambios **se ven al momento** y **se guardan solos** con el almacenamiento de plugins de
  opencode: siguen igual al cerrar y volver a abrir, y se sincronizan entre ventanas.
- Lo que has cambiado respecto a lo de serie se marca con **●**.

## Moverse por el menú

| Tecla | Qué hace |
| --- | --- |
| ↑ ↓ | Moverse |
| Enter | Entrar o elegir |
| ← → | Cambiar el valor de una opción sin entrar |
| Esc | Volver (o vaciar el buscador; en la primera pantalla, cerrar) |
| ctrl+r | Restablecer: todo, la disposición o la sección, según la pantalla |
| Espacio | En *Secciones y orden*: ver u ocultar la sección |
| shift+↑ ↓ | En *Secciones y orden*: mover la sección |

Con el ratón: clic en una fila para entrar o elegir; clic fuera o en `esc` para cerrar.

## Buscador

Arriba hay un buscador. En la primera pantalla busca en todo: secciones y cada opción, que llevan
directas a su pantalla. No distingue acentos y busca por palabras.

<img src="img/ajustes-buscador.png" alt="resultados de buscar «barra»" width="540">

## Secciones y orden

Todas las secciones salen, también las apagadas: `[✓]` visible, `[ ]` oculta. Espacio para encender o
apagar, shift+↑↓ para cambiar el orden. Ver [qué enseña cada sección](secciones.md).

## Opciones de cada sección

De serie, el primer valor de cada lista (o el que va en **negrita**).

### Contexto

| Opción | Valores |
| --- | --- |
| Barra | normal · mediana · fina · sin barra |
| Desglose | visible · oculto |
| Detalle | oculto · desplegable · siempre abierto |
| Libre y reserva | visibles · ocultas |
| Nota de compactación | visible · oculta |

**Barra**

<img src="img/contexto-barras.png" alt="las cuatro barras: normal, mediana, fina y sin barra" width="438">

**Detalle**: lo que hay dentro de cada categoría (archivos, herramientas…).

| Desplegable (clic en ▸ / ▾) | Siempre abierto |
| --- | --- |
| <img src="img/contexto-desplegable.png" alt="detalle desplegable con Archivos abierto" width="306"> | <img src="img/contexto-detalle-abierto.png" alt="detalle siempre abierto" width="306"> |

En modo desplegable, la fila «y N más» abre un diálogo con todo lo que ha mandado opencode.

### Herramientas

| Opción | Valores |
| --- | --- |
| Cuántas | todas · las 5 más usadas (el resto en «▸ N más»: clic para verlas todas y «▾ menos» para volver) |

### MCP

| Opción | Valores |
| --- | --- |
| Uso en la sesión | veces y funciones · solo veces · oculto (solo el estado) |
| Errores | una línea (recortado) · enteros (en las líneas que hagan falta) |

### Límites de uso

| Opción | Valores |
| --- | --- |
| Barra | normal · mediana · fina · sin barra |
| Reinicio | lo que falta («en 2h 10m») · a la hora («a las 18:00», «mañana a las 09:00») |

### Consumo de la sesión

| Opción | Valores |
| --- | --- |
| Coste | visible · oculto (con la suscripción de Claude o modelos locales no sale nunca) |

### Historial

| Opción | Valores |
| --- | --- |
| Filas | 3 · **6** · 10 |

### En segundo plano

| Opción | Valores |
| --- | --- |
| Terminadas | 1 minuto · 5 minutos · no se quedan |
| Textos largos | recortados (una línea) · enteros: el nombre y el encargo siguen abajo, y lo que está haciendo usa hasta 2 líneas |

### Tareas

| Opción | Valores |
| --- | --- |
| Barra | normal · mediana · fina · sin barra |
| Lista larga | recortada · **desplegable** (clic en «▸ … más» para verla entera y en «▾ menos» para cerrarla) · entera |
| Tareas hechas | **visibles** (al recortar solo se resumen las pendientes del final) · se resumen («✓ N hechas más») |

Una lista es larga cuando pasa de 6 tareas.

### Barra de conversación

Tiene su propia página: [Barra de conversación](barra-conversacion.md).

## Ajustes desde el archivo de configuración

Además del menú, el plugin lee opciones del archivo de configuración de opencode (lo que mande
opencode en las opciones del plugin, bajo `settings` o directamente). Van por debajo de lo que
cambies en el menú: el orden es **de serie < archivo < menú**, y «restablecer» vuelve a lo del archivo.

---

← [Secciones](secciones.md) · [Barra de conversación](barra-conversacion.md) →
