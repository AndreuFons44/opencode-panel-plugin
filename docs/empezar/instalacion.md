# Instalación

[Documentación](../README.md) › Empezar

## Qué necesitas

- **opencode 2.x** (probado con 2.5.1), el que se abre con `opencode2`. Con opencode 1.x no
  funciona: la forma de hacer plugins es otra.
- Nada más: ni Node ni instalar paquetes. opencode ya trae lo que el plugin usa.

## Instalar desde el zip

Cada versión publica **`opencode-panel.zip`**, con solo lo que usa el plugin (`package.json` y
`src/`).

1. Descarga [`opencode-panel.zip`](https://github.com/AndreuFons44/opencode-panel-plugin/releases/latest/download/opencode-panel.zip) de la última versión.
2. Descomprímelo en la carpeta de plugins de opencode. El zip ya trae la carpeta `opencode-panel`,
   así que tiene que quedar así:
   ```
   ~/.config/opencode/plugins/
   └─ opencode-panel/
      ├─ package.json
      └─ src/
   ```
   En Windows, `~` es tu carpeta de usuario (`C:\Users\<tú>`).
3. Abre `opencode2`. Para comprobar que lo ha cargado: `opencode2 plugin list` tiene que enseñar
   `opencode-panel`.

Sigue con [Primeros pasos](primeros-pasos.md).

## Lo mismo con comandos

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

## Instalar desde el código

Para la última versión sin publicar, o si vas a tocar el código:

```bash
git clone https://github.com/AndreuFons44/opencode-panel-plugin.git
mkdir -p ~/.config/opencode/plugins/opencode-panel
cp -r opencode-panel-plugin/package.json opencode-panel-plugin/src ~/.config/opencode/plugins/opencode-panel/
```

No copies `node_modules`: opencode pone su propio Solid y OpenTUI.
