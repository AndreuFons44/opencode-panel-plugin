# Instalación

[← Volver al README](../README.md)

## Requisitos

- **opencode 2.x** (probado con 2.5.1). Se abre con `opencode2`.
- No funciona con opencode 1.x: la API de plugins es otra.

No hace falta Node ni instalar nada más: opencode trae lo que el plugin necesita.

## Instalar desde el zip (recomendado)

Cada versión publica **`usage-hud.zip`** en la página de
[versiones](https://github.com/AndreuFons44/opencode-usage-plugin/releases). Solo lleva lo que usa el
plugin (`package.json` y `src/`), sin tests, documentación ni nada más del repositorio.

1. Descarga `usage-hud.zip` de la [última versión](https://github.com/AndreuFons44/opencode-usage-plugin/releases/latest).
2. Descomprímelo en la carpeta de plugins de opencode. El zip ya trae la carpeta `usage-hud`, así que
   debe quedar así:
   ```
   ~/.config/opencode/plugins/
   └─ usage-hud/
      ├─ package.json
      └─ src/
   ```
3. Abre `opencode2`. Con `opencode2 plugin list` debe salir `usage-hud`.

### Lo mismo con comandos

**Windows (PowerShell)**

```powershell
$zip = "$env:TEMP\usage-hud.zip"
Invoke-WebRequest https://github.com/AndreuFons44/opencode-usage-plugin/releases/latest/download/usage-hud.zip -OutFile $zip
New-Item -ItemType Directory -Force "$HOME\.config\opencode\plugins" | Out-Null
Expand-Archive $zip "$HOME\.config\opencode\plugins" -Force
```

**macOS / Linux**

```bash
curl -fsSL -o /tmp/usage-hud.zip https://github.com/AndreuFons44/opencode-usage-plugin/releases/latest/download/usage-hud.zip
mkdir -p ~/.config/opencode/plugins
unzip -o /tmp/usage-hud.zip -d ~/.config/opencode/plugins
```

## Actualizar

Repite la instalación con el zip nuevo: sustituye la carpeta `usage-hud`. Si opencode está abierto,
recarga el plugin solo al cambiar los archivos.

Tus ajustes **no** están en esa carpeta: los guarda opencode en su propio almacenamiento, así que se
conservan al actualizar.

Para empezar limpio (por si quedaron archivos de una versión anterior), borra antes la carpeta `src`:

```powershell
Remove-Item -Recurse -Force "$HOME\.config\opencode\plugins\usage-hud\src"
```

## Desinstalar

Borra la carpeta `~/.config/opencode/plugins/usage-hud` y reinicia opencode.

## Instalar desde el código

Si quieres la última versión sin publicar o vas a tocar el código:

```powershell
git clone https://github.com/AndreuFons44/opencode-usage-plugin.git
New-Item -ItemType Directory -Force "$HOME\.config\opencode\plugins\usage-hud"
Copy-Item -Recurse -Force opencode-usage-plugin\package.json, opencode-usage-plugin\src "$HOME\.config\opencode\plugins\usage-hud\"
```

```bash
git clone https://github.com/AndreuFons44/opencode-usage-plugin.git
mkdir -p ~/.config/opencode/plugins/usage-hud
cp -r opencode-usage-plugin/package.json opencode-usage-plugin/src ~/.config/opencode/plugins/usage-hud/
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
| `opencode2 plugin list` no enseña `usage-hud` | Que la ruta sea `plugins/usage-hud/package.json` y no `plugins/usage-hud/usage-hud/package.json` (pasa si descomprimes dentro de una carpeta que ya se llama así). |
| No sale el panel | Que uses `opencode2` (2.x) y no `opencode` 1.x. |
| No sale **Límites de uso** | Por ahora solo aparece con modelos de la suscripción de Claude (Claude Agent). Con otros proveedores o modelos locales se oculta sola. |
| No sale **Tareas** | Activa `todowrite` (ver arriba) y pide al modelo que se haga una lista. |
| Una sección ha desaparecido | Puede estar apagada: `/hud-settings` › Secciones y orden. `ctrl+r` en la primera pantalla lo restablece todo. |
