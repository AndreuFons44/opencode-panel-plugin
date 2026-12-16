# Ramas y versiones

[Documentación](../README.md) › [Desarrollo](README.md)

## Ramas

| Rama | Para qué |
| --- | --- |
| `devel` | Donde se junta el trabajo. Cada cambio tiene su issue y su rama, y su PR va a `devel`. |
| `main` | Solo versiones. Recibe una PR de `devel` cuando toca sacar versión, y la fusiona el dueño del repo. |

- Una PR a `main` que no venga de `devel` sale en rojo (paso *rama* de Comprobar).
- La versión solo se publica desde `main`, al fusionar en él.
- Para que nadie más pueda fusionar a `main`, la protección de ramas de GitHub (gratis en un
  repositorio público) se configura en **Settings → Rules → New branch ruleset**:
  para `main`, *Require a pull request* y *Require status checks* (`tests` y `rama`), con el dueño en
  la lista de *Bypass*; para `devel`, *Require status checks* (`tests`).

## Publicar una versión

La versión se publica sola al fusionar en `main`. El workflow `.github/workflows/release.yml` lee el
número de `package.json` y, si aún no hay una versión con ese número:

1. pasa los tests y el typecheck (si fallan, no publica nada),
2. crea la etiqueta `vX.Y.Z` y la versión en GitHub, con las notas sacadas de las PR fusionadas,
3. le adjunta `opencode-panel.zip`, con solo `package.json` y `src/` dentro de una carpeta `opencode-panel/`.

Si el número no ha cambiado, no hace nada: fusionar en `main` sin subirlo no saca versión.

Para sacar una:

1. Sube el número en una PR a `devel`: `npm version X.Y.Z --no-git-tag-version` (cambia
   `package.json` y `package-lock.json`).
2. Abre la PR de `devel` a `main` y fusiónala.

La última versión siempre se baja de
`https://github.com/AndreuFons44/opencode-panel-plugin/releases/latest/download/opencode-panel.zip`.
