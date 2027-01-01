# Colores y temas

[Documentación](../README.md) › [Desarrollo](README.md)

opencode elige tema claro u oscuro según el fondo de la terminal, así que el panel tiene que leerse en
los dos. No pongas un color fijo directamente en `fg`: pásalo por `ink(color)`, de `src/ui/parts.tsx`.
Lo deja igual si ya se lee sobre el fondo del tema (contraste de 3:1 o más) y, si no (un verde pastel
en un tema claro), lo acerca al color del texto lo justo (`readable`, en `src/lib/contrast.ts`). Con
un tema oscuro, los colores del panel no cambian. Para un fondo de color, el texto encima va en negro o
blanco con `textOn(color)`, de `src/lib/brands.ts`.

Para probar un tema claro sin tocar la terminal, cambia su fondo antes de abrir opencode:

```powershell
[Console]::Write("$([char]27)]11;#fafafa$([char]7)$([char]27)]10;#1e1e1e$([char]7)"); opencode2
```

y el tema en `~/.config/opencode/cli.json` (`"theme": { "name": "catppuccin" }`), o solo para esa ventana, sin
tocar el archivo, con la variable `OPENCODE_CLI_CONFIG_CONTENT`:

```powershell
$env:OPENCODE_CLI_CONFIG_CONTENT = '{"theme":{"name":"catppuccin"}}'
```
