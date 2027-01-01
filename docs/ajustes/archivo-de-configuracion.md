# Archivo de configuración

[Documentación](../README.md) › [Ajustes](README.md)

Además del menú, el plugin lee ajustes del archivo de configuración de opencode: lo que opencode le
pase en las opciones del plugin, bajo `settings` o directamente. Sirve para dejar tus ajustes fijados
en un archivo (por ejemplo, para llevarlos a otro equipo).

Se aplican en capas, y gana la de la derecha:

**de serie < archivo < menú**

- Lo que cambies en el menú pasa por encima del archivo.
- *Restablecer* (`ctrl+r`) vuelve a lo del archivo, no a lo de serie.

Lo que se puede poner es lo mismo que guarda el menú:

```json
{
  "order": ["model", "context", "limits", "usage", "tools", "skills", "speed", "history", "review", "changes", "background", "todos", "mcp"],
  "on": { "speed": false, "history": false },
  "values": {
    "context": { "bar": "thin", "details": "toggle" },
    "topbar": { "background": "always", "mode": "shown" }
  }
}
```

Lo que no exista o no sea válido se ignora. Los nombres de cada valor son los de `SECTION_DEFS`, en
`src/lib/settings.ts`.
