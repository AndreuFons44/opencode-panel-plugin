# Actualizar y desinstalar

[Documentación](../README.md) › Empezar

## Actualizar

Repite la [instalación](instalacion.md) con el zip nuevo: sustituye la carpeta `opencode-panel`. Si
opencode está abierto, recarga el plugin solo al cambiar los archivos.

Tus ajustes **no** están en esa carpeta (los guarda opencode aparte), así que se conservan.

Para empezar limpio, por si quedaron archivos de una versión anterior, borra antes la carpeta `src`:

```powershell
Remove-Item -Recurse -Force "$HOME\.config\opencode\plugins\opencode-panel\src"
```

Las novedades de cada versión están en la página de [versiones](https://github.com/AndreuFons44/opencode-panel-plugin/releases).

## Desinstalar

Borra la carpeta `~/.config/opencode/plugins/opencode-panel` y reinicia opencode.

## Si venías de usage-hud

El plugin antes se llamaba **usage-hud** (menú «HUD settings», `/hud-settings`). Para pasar al
nombre nuevo sin perder los ajustes:

1. Borra `~/.config/opencode/plugins/usage-hud` e instala `opencode-panel`.
2. Copia tus ajustes al nombre nuevo (opencode los guarda por el id del plugin):

   ```bash
   cd ~/.local/state/opencode/latest/tui
   cp plugin.usage-hud.settings.json plugin.opencode-panel.settings.json
   cp plugin.usage-hud.claude-limits.json plugin.opencode-panel.claude-limits.json
   ```

   Si no los copias, el panel empieza con los ajustes de serie y los límites aparecen con la
   siguiente respuesta de Claude.
