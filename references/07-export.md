# Phase 7 — Export the full kit

Run only after the user has chosen a concept at the checkpoint (and deep refinement in Phase 5b is complete / the full set is drawn if it is an Icon set).

## Prepare the master

1. Copy the chosen concept to `master.svg` (and `master-small.svg` if any). Delete comments and temporary guides.
2. `audit.py master.svg --preset … --style …` → no ERROR. For a set: `audit.py icons/*.svg --set`.
3. Name files by meaning, kebab-case, no diacritics: `map-pin.svg`, `wayfinder.svg`.
4. With the `web` target, always pass `--app-name "Real Name"` (the manifest shows this name when the PWA is installed). If the name is unknown: ask in the brief; if you cannot ask, infer it from context (an app name/domain the user mentioned), and if there is still none, state in the final message which line of `site.webmanifest` needs editing.

## Commands by job type

| Type | Command | Notes |
|---|---|---|
| Single UI icon | `export_kit.py master.svg --targets svg,png,ui --name <name> --out kit --zip` | ui = sprite + PNG @1x/2x/3x |
| Icon set | `export_kit.py icons/*.svg --targets ui,png --prefix ic- --out kit --zip` | `--targets ui` is the default for multiple files |
| App icon (glyph + background) | `export_kit.py glyph.svg --small glyph-small.svg --tile "#2F6BFF" --name app --app-name "App Name" --out kit --zip` | Gradient: `--tile "#7B5CFF,#2FD5FF"`; `--glyph-scale 0.6`; `--glyph-color` |
| App icon (full artwork) | `export_kit.py app-1024.svg --full-bleed --mask-master --out kit --zip` | The master already has its own background |
| App icon with an effect | `export_kit.py glyph.svg --shaded shaded/glyph-chrome.png --tile "#101828" --glyph-color "#C9D6E8" --name app --app-name "App Name" --out kit --zip` | See `08-shader.md`; keep `--glyph-color` close to the effect's colour so small sizes (flat version) match large ones. A PNG made with `--bg` covers the whole icon: create it with `shade.py … --bg … --pad 0.5`, and still pass a `--tile` in the same tone |
| Favicon / PWA | `export_kit.py mark.svg --small mark-16.svg --tile "#111" --targets svg,web --out kit` | No tile: transparent glyph |
| Render formats only | `render.py master.svg --sizes … --formats png,webp,jpg,pdf,ico,icns` | |

Available targets: `svg, png, ui, web, ios, android, macos, windows, formats` (choose with `--targets a,b,c`).

## Kit contents

```
kit/
  svg/      <name>.svg (clean), -editable.svg (Figma/Inkscape: hex colours, width/height, indented), -currentColor, -black, -white, -small, -small-editable, -tile, -tile-<shape>
  png/      <name>-16 … -1024.png (transparent; the tile if there is one)
  shaded/   <name>-64 … -1024.png (full-frame effect image, only with --shaded)
  ui/       sprite.svg (<symbol id="<prefix><name>">), svg/*.svg (currentColor for web), editable/*.svg (Figma/Inkscape), png/<name>/<name>-<s>[@2x|@3x].png, icons.json
  web/      favicon.ico (16/32/48), favicon.svg, favicon-16x16.png, favicon-32x32.png, apple-touch-icon.png (180, opaque),
            icon-192.png, icon-512.png, icon-maskable-512.png, site.webmanifest, head.html
  ios/      AppIcon.appiconset/AppIcon-1024.png (RGB, no alpha), AppIcon-Dark-1024.png, AppIcon-Tinted-1024.png (with --tile) + Contents.json
  android/  res/mipmap-{m,h,xh,xxh,xxxh}dpi/ic_launcher.png, ic_launcher_round.png,
            ic_launcher_foreground.png, ic_launcher_background.png, ic_launcher_monochrome.png
            res/mipmap-anydpi-v26/ic_launcher.xml, ic_launcher_round.xml; play-store-512.png
  macos/    AppIcon.iconset/icon_*.png (824 art in a 1024 canvas, squircle corners) + AppIcon.icns
  windows/  app.ico (16, 24, 32, 48, 64, 128, 256)
  formats/  <name>-1024.jpg/.webp/.pdf/.tiff
  README.md     contents + integration snippets + notes
  preview.html  view every PNG on a checkerboard, light/dark button
kit.zip
```

## §Platform — specs to remember

| Platform | Requirements | How the kit handles it |
|---|---|---|
| iOS / iPadOS | 1024×1024 PNG, **no alpha**, full-bleed square (the system rounds corners). iOS 18+: dark version (coloured glyph on transparent) and tinted (white/grey glyph, coloured by the system) | Opaque 1024 + Dark + Tinted (with `--tile`; dark glyph colour: `--dark-glyph`) + Contents.json `appearances`. If the master is full artwork → draw the dark version yourself if the brief needs it |
| Android | Adaptive: foreground + background 108dp (safe area Ø66), monochrome for themed icons (13+); legacy 48dp at 5 densities; Play Store 512 square, no rounding | All included; the foreground scales itself to the glyph's ink area (~50dp) |
| macOS | Squircle ~824 in a 1024 canvas, may have a light shadow; .icns | iconset + icns (no shadow — add it to the master if wanted) |
| Windows | Multi-size .ico 16–256; Store tiles use PNGs from `png/` | app.ico |
| Web | favicon.ico 16/32/48, favicon.svg, apple-touch 180 opaque, manifest 192/512 + maskable 512 (content within a Ø80% circle) | All included + head.html |
| UI web/app | SVG currentColor, `<symbol>` sprite; PNG @1x/2x/3x for native; editable SVG | `ui` target (`ui/svg/`, `ui/editable/`, `ui/sprite.svg`) |
| Figma / Inkscape / Illustrator | Concrete hex colours (no `currentColor`), `width`/`height` matching the `viewBox`, no nested `<svg>` (use `<g id="glyph">`), live strokes & layers split by group/basic shape | `svg/<name>-editable.svg`, `svg/<name>-tile*.svg`, `ui/editable/*.svg` |

## §Web — small favicons

A 16 px favicon almost always needs **its own drawing** (`--small`): 1–2 shapes, strokes ≥ 2px at 16, strong contrast,
no small gaps. Check `render.py mark-16.svg --sizes 16,32` enlarged with the board's pixel zoom before exporting.

## Check after exporting

1. Open a few files with your image-reading tool: `ios/.../AppIcon-1024.png`, `android/.../ic_launcher_foreground.png` (is the glyph inside the safe area?), `web/favicon-16x16.png`, one `ui` PNG.
2. Read `kit/README.md` and add specific notes (brand colours, naming, the user's licence).
3. Tell the user: the (full) paths of `kit/` and `kit.zip`, the main file groups, integration snippets (head.html / sprite / Android manifest), and anything not done (e.g. iOS dark/tinted, macOS shadow), if any.
