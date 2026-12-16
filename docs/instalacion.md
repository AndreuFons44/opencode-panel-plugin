# Instalación

[Proyecto](../README.md) · [Documentación](README.md) · **Instalación** · [Secciones](secciones.md) · [Ajustes](ajustes.md) · [Barra de conversación](barra-conversacion.md) · [Desarrollo](desarrollo.md)

**En esta página:** [Requisitos](#requisitos) · [Instalar desde el zip (recomendado)](#instalar-desde-el-zip-recomendado) · [Actualizar](#actualizar) · [Si venías de usage-hud](#si-venías-de-usage-hud) · [Desinstalar](#desinstalar) · [Instalar desde el código](#instalar-desde-el-código) · [Activar la lista de tareas (opcional)](#activar-la-lista-de-tareas-opcional) · [Problemas típicos](#problemas-típicos)

## Requisitos

- **opencode 2.x** (probado con 2.5.1). Se abre con `opencode2`.
- No funciona con opencode 1.x: la API de plugins es otra.

No hace falta Node ni instalar nada más: opencode trae lo que el plugin necesita.

## Instalar desde el zip (recomendado)

Cada versión publica **`opencode-panel.zip`** en la página de
[versiones](https://github.com/AndreuFons44/opencode-panel-plugin/releases). Solo lleva lo que usa el
plugin (`package.json` y `src/`), sin tests, documentación ni nada más del repositorio.

1. Descarga `opencode-panel.zip` de la [última versión](https://github.com/AndreuFons44/opencode-panel-plugin/releases/latest).
2. Descomprímelo en la carpeta de plugins de opencode. El zip ya trae la carpeta `opencode-panel`, así que
   debe quedar así:
   ```
   ~/.config/opencode/plugins/
   └─ opencode-panel/
      ├─ package.json
      └─ src/
   ```
3. Abre `opencode2`. Con `opencode2 plugin list` debe salir `opencode-panel`.

### Lo mismo con comandos

**Windows (PowerShell)**

```powershell
$zip = "$env:TEMP\opencode-panel.zip"
Invoke-WebRequest https://github.com/AndreuFons44/opencode-panel-plugin/releases/latest/download/opencode-panel.zip -OutFile $zip
New-Item -ItemType Directory -Force "$HOME\.config\opencode\plugins" | Out-Null
Expand-Archive $zip "$HOME\.config\opencode\plugins" -Force
```

**macOS / Linux**

```bash
curl -fsSL -o /tmp/opencode-panel.zip https://github.com/AndreuFons44/opencode-panel-plugin/releases/latest/download/opencode-panel.zip
mkdir -p ~/.config/opencode/plugins
unzip -o /tmp/opencode-panel.zip -d ~/.config/opencode/plugins
```

## Actualizar

Repite la instalación con el zip nuevo: sustituye la carpeta `opencode-panel`. Si opencode está abierto,
recarga el plugin solo al cambiar los archivos.

Tus ajustes **no** están en esa carpeta: los guarda opencode en su propio almacenamiento, así que se
conservan al actualizar.

Para empezar limpio (por si quedaron archivos de una versión anterior), borra antes la carpeta `src`:

```powershell
Remove-Item -Recurse -Force "$HOME\.config\opencode\plugins\opencode-panel\src"
```

## Si venías de usage-hud

El plugin antes se llamaba **usage-hud** (menú «HUD settings», comando `/hud-settings`). Para pasar al
nombre nuevo sin perder los ajustes:

1. Borra la carpeta `~/.config/opencode/plugins/usage-hud` e instala `opencode-panel` como arriba.
2. Copia tus ajustes al nombre nuevo. opencode los guarda por el id del plugin, en
   `~/.local/state/opencode/latest/tui/`:

   ```bash
   cd ~/.local/state/opencode/latest/tui
   cp plugin.usage-hud.settings.json plugin.opencode-panel.settings.json
   cp plugin.usage-hud.claude-limits.json plugin.opencode-panel.claude-limits.json
   ```

   Si no los copias, el panel arranca con los ajustes de serie y los límites aparecen con la
   siguiente respuesta de Claude.

## Desinstalar

Borra la carpeta `~/.config/opencode/plugins/opencode-panel` y reinicia opencode.

## Instalar desde el código

Si quieres la última versión sin publicar o vas a tocar el código:

```powershell
git clone https://github.com/AndreuFons44/opencode-panel-plugin.git
New-Item -ItemType Directory -Force "$HOME\.config\opencode\plugins\opencode-panel"
Copy-Item -Recurse -Force opencode-panel-plugin\package.json, opencode-panel-plugin\src "$HOME\.config\opencode\plugins\opencode-panel\"
```

```bash
git clone https://github.com/AndreuFons44/opencode-panel-plugin.git
mkdir -p ~/.config/opencode/plugins/opencode-panel
cp -r opencode-panel-plugin/package.json opencode-panel-plugin/src ~/.config/opencode/plugins/opencode-panel/
```

No copies `node_modules`: opencode pone su propio Solid y OpenTUI.

## Activar la lista de tareas (opcional)

La herramienta `todowrite` es experimental en opencode 2 y viene apagada. Para que el modelo pueda
hacerse una lista y salga la sección **Tareas**, añade a `~/.config/opencode/opencode.jsonc`:

```jsonc
"experimental": { "todo": true }
```

## Problemas típicos

| Lo que pasa | Qué mirar |
| --- | --- |
| `opencode2 plugin list` no enseña `opencode-panel` | Que la ruta sea `plugins/opencode-panel/package.json` y no `plugins/opencode-panel/opencode-panel/package.json` (pasa si descomprimes dentro de una carpeta que ya se llama así). |
| No sale el panel | Que uses `opencode2` (2.x) y no `opencode` 1.x. |
| No sale **Límites de uso** | Por ahora solo aparece con modelos de la suscripción de Claude (Claude Agent). Con otros proveedores o modelos locales se oculta sola. |
| No sale **Tareas** | Activa `todowrite` (ver arriba) y pide al modelo que se haga una lista. |
| Una sección ha desaparecido | Puede estar apagada: `/panel-settings` › Secciones y orden. `ctrl+r` en la primera pantalla lo restablece todo. |

---

← [Documentación](README.md) · [Secciones](secciones.md) →
