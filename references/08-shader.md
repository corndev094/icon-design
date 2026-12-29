# Phase 5c — Apply effects (optional)

The SVG holds the **shape**; the web engine in `scripts/fx/` adds colour, light, material, distortion, print, brushwork… to that shape. `shade.py` opens
headless Chrome to run it; no Node or network needed. Catalogue of 165 effects, parameters and suggestions: `09-effects.md`.

## Output files
- **PNG** with a transparent background for every effect (with `--bg` it is a finished, opaque picture).
- **Editable SVG** `*-fx.svg` when you add `--svg`, for 62 geometry and colour effects (the SVG column in `09-effects.md`). When stacking effects, parts that cannot be drawn as vectors are dropped and the command names them.
- **10 styles** (origami, doodle, negative-space…) are ways of drawing, not filters: redraw following `styles.md`.

## When to use
- **Good for:** app icons, heroes, stickers, empty states, marketing images, from 64 px up.
- **Not for:** toolbar/tab bar/menu icons (they need one colour, `currentColor`), 16–32 px favicons.
- Materials and relief need solid shapes or thick strokes (stroke ≥ 2 on grid 24).

## Commands
```bash
python scripts/shade.py --list --group texture                                             # names, default colours, SVG support
python scripts/shade.py master.svg --group light --sheet renders/fx-light.png              # compare a whole group in one image
python scripts/shade.py master.svg --each --fx gold-foil,neon-glow,comic --sheet renders/fx.png   # compare a few effects
python scripts/shade.py master.svg --fx gold-foil --out-dir shaded                         # one effect, 1024 px
python scripts/shade.py master.svg --fx "twist,gold-foil,long-shadow" --name hero --out-dir shaded   # stacked
python scripts/shade.py master.svg --fx dashed-outline --svg --out-dir shaded              # SVG as well
python scripts/shade.py master.svg --fx crt --bg "#101828" --pad 0.5 --out-dir shaded      # picture with a background, for an app icon
python scripts/shade.py master.svg --fx clipping-mask --image photo.jpg --out-dir shaded
python scripts/export_kit.py master.svg --shaded shaded/master-gold-foil.png --tile "#101828" --glyph-color "#E8C15A" --out kit --zip
```
Pass the bare glyph, **without** its tile. A `currentColor` glyph is painted `#2F6BFF`; change it with `--color`.
The six older materials still work: `--material chrome|gold|holo|glass|candy|aurora`.

## Fine-tuning
| To get | Adjust |
|---|---|
| The exact brand colour | `--colors "#A,#B"` (first effect typed), `--set <name>.colors="#A"` (other effects) |
| Stronger, lighter, bigger, smaller | `--set <parameter>=<number>`; if you mistype a name, the command lists the available parameters |
| Brush marks, noise, reflections in other places | `--seed 1, 2, 3…` (the same seed always gives the same image) |
| Sharp / puffy edges, shallow / deep (materials) | `--bevel` 0.02–0.12, `--relief` 0.4–2 |
| Shadow or glow cut off at the edge | `--pad 0.3` |

## Look again before delivering
- [ ] The shape still reads at 64 px on the background it will be used on; no part sinks into the background.
- [ ] Reflections, wear and brush strokes do not cut across meaningful details.
- [ ] The flat version (< 64 px) and the effect version share a tone: choose `--glyph-color` and `--tile` close to the effect's colours.
- [ ] `export_kit.py` reports that the PNG does not match the SVG → the SVG changed, run `shade.py` again.

## Limits
- The kit uses effects only for PNG/ICO/ICNS from `--shaded-min` (64 px) up. SVG, iOS tinted, Android monochrome and the `ui` target are always flat.
- Pictures with a background: Android uses them as the background layer with a transparent foreground (no parallax effect). Use `--pad 0.5` to keep the glyph in the safe area, and a `--tile` in the same tone for small sizes.
- One glyph at a time; for an icon set, run `shade.py` on each file with the same parameters and the same `--seed`.
- iOS with Icon Composer (Liquid Glass): supply the flat glyph if you want the system's glass, or turn glass off for the layer that already has an effect.
- Needs Chrome, Edge or Chromium. If it is not found: `--browser <path>` or the `ICON_BROWSER` variable. No animated output yet.
- After changing the engine, run `test_effects.py` (about 1.5 minutes). Bundled libraries: paper.js 0.17.1, p5.brush 3.3.2 (MIT, `scripts/fx/vendor/`; paper.js is split into 2 files to keep each < 256 KiB, `shade.py` joins them).
