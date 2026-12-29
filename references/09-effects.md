# Effect catalogue (`shade.py --fx`)

165 effects in 10 groups, plus 10 styles that are redrawn in SVG (`styles.md`). Process: `08-shader.md`.
Look before choosing: `shade.py glyph.svg --group <group> --sheet renders/fx.png`.

## Contents
Suggestions by brief · Stacking effects · 1. Colour · 2. Shadow and light · 3. Outline · 4. Texture · 5. Relief · 6. Distortion · 7. Print and retro · 8. Art · 9. Screen and digital · 10. Transparency and masks

## Suggestions by brief

| Brief | Try first |
|---|---|
| Premium, awards | `gold-foil`, `chrome`, `marble`, `letterpress` |
| Tech, AI, games | `neon-glow`, `holographic`, `wireframe-2d`, `scan-effect`, `duotone-glitch` |
| Young, fun, stickers | `candy`, `comic`, `pop-art`, `multiple-outline`, `cutout` |
| Handmade, natural, education | `watercolor`, `pencil`, `chalk`, `wood`, `paper-cut`, `linocut` |
| Retro, music, events | `retro`, `risograph`, `screen-print`, `vhs`, `pixel-art`, `retro-halftone` |
| Clean, modern | `linear-gradient`, `long-shadow`, `soft-shadow`, `frosted-glass`, `inline` |

## Stacking effects

Type several names separated by commas. They are ordered automatically: distortion → surface → shadow/outline → mask → background → post-processing; use `--keep-order` to keep the order you typed.

- **Do:** one surface + one outside effect + at most one post effect. Examples: `gold-foil,drop-shadow` · `pixelate,neon-glow,scanlines` · `twist,linear-gradient,long-shadow` · `watercolor,soft-shadow`.
- **Avoid:** two surfaces at once (the later one hides the earlier); `neon-glow` with a material (the glow keeps only the light tube); two strong distortions; more than 3 effects.
- `--colors` applies to the first effect typed. Colours for another effect: `--set long-shadow.colors="#102A43"`. Its own parameter: `--set long-shadow.length=.8`.
- **Multi-colour icons:** these effects use only the outer silhouette, so inner details are lost: `solid-color`, the gradients, `color-blend`, `color-separation`, `misregistration`, `screen-print`, `halftone` and the patterns, `ink`, `spray-paint`, `outline-only`, `wireframe-2d`, `knockout`. Use them with single-colour glyphs.

The **Parameters** column shows default values; change them with `--set name=number`. Units are shares of the icon's side (0.05 = 5%), angles are in degrees. Default colours: `shade.py --list`.


## 1. Colour (`--group color`)
Choose these when the shape is already clear and only the mood needs to change. `duotone` and `multitone` split areas by brightness on multi-colour icons, by diagonal bands on single-colour ones.

| Effect | Best background | Parameters | SVG |
|---|---|---|---|
| `solid-color` | any | – | yes |
| `linear-gradient` | any | angle 45, radial 0 | yes |
| `radial-gradient` | any | angle 45, radial 1 | yes |
| `conic-gradient` | any | angle -90 |  |
| `duotone` | any | angle 45 | yes |
| `multitone` | any | angle 45 | yes |
| `color-overlay` | any | amount 0.65 | yes |
| `color-blend` | any | – | yes |
| `monochrome` | any | – | yes |
| `inverted` | any | – | yes |
| `neon-color` | dark | angle 60, radial 0 | yes |
| `pastel` | any | amount 0.62 | yes |
| `metallic-color` | any | – |  |
| `holographic` | dark | bands 1.6 |  |
| `iridescent` | any | shift 0.1 |  |
| `color-separation` | light | offset 0.045, line 0 | yes |

## 2. Shadow and light (`--group light`)
Shadows need a light background or a coloured tile; glows need a dark background. `light-leak` and `spotlight` add their own background.

| Effect | Best background | Parameters | SVG |
|---|---|---|---|
| `drop-shadow` | light | x 0.02, y 0.045, blur 0.025, opacity 0.45 |  |
| `inner-shadow` | light | x 0.025, y 0.04, blur 0.025, opacity 0.75 |  |
| `long-shadow` | coloured | length 0.5, angle 45, fade 1, opacity 0.45 | yes |
| `soft-shadow` | light | x 0, y 0.06, blur 0.055, opacity 0.4 |  |
| `hard-shadow` | light | x 0.07, y 0.07, count 1 | yes |
| `multiple-shadow` | light | x 0.036, y 0.036, count 3 | yes |
| `glow` | dark | size 0.06, strength 0.9, inner 0.55 |  |
| `outer-glow` | dark | size 0.034, strength 1, inner 0 |  |
| `inner-glow` | dark | size 0.05, strength 0.95 |  |
| `neon-glow` | dark | size 0.055, tube 0.018 |  |
| `bloom` | dark | blur 0.045, strength 1.35 |  |
| `rim-light` | dark | width 0.035, angle -45, dim 0.55 |  |
| `light-reflection` | any | angle 28, strength 0.5 |  |
| `lens-flare` | dark | x 0.74, y 0.24, size 1 |  |
| `light-leak` | dark | strength 0.95 |  |
| `spotlight` | dark | x 0.5, y 0.5, size 0.42 |  |
| `ambient-occlusion` | light | blur 0.022, opacity 0.6 |  |

## 3. Outline (`--group outline`)
All support SVG. Outer outlines make the shape bigger: reduce `width` for thin-stroke icons.

| Effect | Best background | Parameters | SVG |
|---|---|---|---|
| `solid-outline` | light | width 0.04, gap 0, x 0, y 0 | yes |
| `double-outline` | light | width 0.024, gap 0, x 0, y 0 | yes |
| `multiple-outline` | any | width 0.027, gap 0, x 0, y 0 | yes |
| `gradient-outline` | any | width 0.05, gap 0, angle 45 | yes |
| `dashed-outline` | light | width 0.024, gap 0.035, dash 0.07, space 0.045 | yes |
| `dotted-outline` | light | width 0.028, gap 0.035, dash 0, space 0.055 | yes |
| `rough-outline` | light | width 0.036, gap 0.002, rough 0.62, wobble 0.006, passes 1 | yes |
| `sketch-outline` | light | width 0.01, gap 0.016, rough 0, wobble 0.011, passes 3 | yes |
| `hand-drawn-outline` | light | width 0.024, gap 0.014, rough 0.3, wobble 0.008, passes 1 | yes |
| `offset-outline` | light | width 0.018, gap 0.022, x 0.018, y 0.018 | yes |
| `inline` | any | width 0.022, inset 0.05 | yes |
| `outline-only` | any | width 0.03 | yes |

## 4. Texture (`--group texture`)
Needs solid shapes or strokes ≥ 2 on grid 24. Multi-colour icons: the material replaces the original colours but keeps the inner boundaries.

| Effect | Best background | Parameters | SVG |
|---|---|---|---|
| `grain` | any | amount 0.5, scale 260, mode 0 |  |
| `noise` | any | amount 0.6, scale 200, mode 1 |  |
| `film-grain` | any | amount 0.75, scale 300, mode 2 |  |
| `paper-texture` | dark | fiber 1 |  |
| `cardboard` | any | – |  |
| `canvas` | dark | threads 52, kind 0 |  |
| `fabric` | any | threads 64, kind 1 |  |
| `concrete` | any | – |  |
| `stone` | any | – |  |
| `marble` | dark | veins 1, bevel 0.03 |  |
| `wood` | any | rings 9, bevel 0.03 |  |
| `metal` | any | – |  |
| `brushed-metal` | any | angle 0, streaks 1, bevel 0.025 |  |
| `chrome` | dark | – |  |
| `gold-foil` | dark | crinkle 1, bevel 0.02 |  |
| `silver-foil` | dark | crinkle 1, bevel 0.02 |  |
| `rust` | any | cover 0.62, bevel 0.03 |  |
| `leather` | any | stitch 1 |  |
| `plastic` | any | bevel 0.08 |  |
| `rubber` | light | bevel 0.09 |  |
| `glass-texture` | coloured | bevel 0.08 |  |
| `frosted-glass` | coloured | grain 1 |  |
| `crystal` | any | facets 6, bevel 0.05 |  |
| `liquid-texture` | any | flow 1, bevel 0.1 |  |
| `watercolor` | light | bleed 0.16, strength 150, vary 0, splash 0, line 0 |  |
| `oil-paint` | any | size 0.1, width 0.028, jitter 0.16, relief 1, bristles 12, follow 0.7, coats 3 |  |
| `spray-paint` | light | spread 0.055, drips 1 |  |
| `chalk` | dark | density 1 |  |
| `pencil` | light | density 1 |  |
| `ink` | light | size 0.02 |  |
| `halftone` | light | step 0.04, size 0.4, angle 45, fade 1 | yes |
| `dot-pattern` | any | step 0.07, size 0.27, angle 45, fade 0 | yes |
| `striped-pattern` | any | step 0.085, width 0.5, angle -45 | yes |
| `grid-pattern` | any | step 0.075, width 0.16 | yes |
| `crosshatch` | light | step 0.036, width 0.2, shade 0 | yes |

## 5. Relief (`--group relief`)
`emboss`, `deboss`, `pillow-emboss` and `flat-relief` look best when the tile is in the same tone as the glyph.

| Effect | Best background | Parameters | SVG |
|---|---|---|---|
| `bevel` | any | angle 225, light 0.7, shadow 0.6, spec 0.25, bevel 0.05 |  |
| `emboss` | coloured | depth 1, blur 0.014, light 0.75, shadow 0.55, tint 1, pillow 0 |  |
| `deboss` | coloured | depth -1, blur 0.014, light 0.75, shadow 0.55, tint 1, pillow 0 |  |
| `letterpress` | light | width 0.008, strength 0.85, blur 0.007, inner 0.65 |  |
| `inner-bevel` | any | angle 225, light 0.7, shadow 0.6, spec 0.5, bevel 0.028, relief 1.5 |  |
| `pillow-emboss` | coloured | depth 1, blur 0.022, light 0.75, shadow 0.7, tint 1, pillow 1 |  |
| `engraving` | any | lines 46, depth 1, bevel 0.12 |  |
| `etching` | any | blur 0.006 |  |
| `carved` | any | tex 1, depth 0.85, blur 0.012, bevel 0.05 |  |
| `flat-relief` | coloured | depth 1, blur 0.006, light 0.6, shadow 0.4, tint 1, pillow 0 |  |

## 6. Distortion (`--group distort`)
These change the actual shape, so check recognition again. The SVG keeps live strokes for the bending operations.

| Effect | Best background | Parameters | SVG |
|---|---|---|---|
| `wave-distortion` | any | amp 0.035, freq 2.2 | yes |
| `ripple` | any | amp 0.016, freq 9 | yes |
| `displacement` | any | amp 0.05, scale 5 |  |
| `warp` | any | bend 80 | yes |
| `liquify` | any | amp 0.075 | yes |
| `twist` | any | angle 80 | yes |
| `bulge` | any | amount 0.5, radius 0.55 | yes |
| `pinch` | any | amount -0.55, radius 0.55 | yes |
| `spherize-2d` | any | amount 0.8 | yes |
| `perspective-distortion` | any | amount 0.95 | yes |
| `skew` | any | x 14, y 0 | yes |
| `shear` | any | x 0, y 18 | yes |
| `zigzag` | any | amp 0.016, step 0.032 | yes |
| `roughen` | any | amp 0.014, step 0.014 | yes |
| `pixelate` | any | cells 18 | yes |
| `mosaic` | any | cells 22, gap 0.14, vary 0.3 | yes |
| `fragment` | any | pieces 16, gap 0.05, spin 14 | yes |
| `melt` | any | amount 0.16 |  |
| `dripping` | any | length 0.2, count 11 |  |
| `glitch` | any | amount 0.07, slices 15, split 0.012 |  |

## 7. Print and retro (`--group print`)
`worn-out`, `grunge` and `rubber-stamp` eat away details: the simpler the icon, the better.

| Effect | Best background | Parameters | SVG |
|---|---|---|---|
| `vintage` | light | amount 0.8 |  |
| `retro` | light | angle 0, bands 5 |  |
| `distressed` | light | chips 0.55, scratch 0.6, edge 0.2, dirt 0, fade 0, scale 9 |  |
| `grunge` | light | chips 0.45, scratch 0.3, edge 0.6, dirt 0.9, fade 0, scale 6 |  |
| `faded` | light | chips 0, scratch 0, edge 0, dirt 0, fade 1, scale 9 |  |
| `worn-out` | light | chips 0.05, scratch 0.25, edge 0.62, dirt 0, fade 0.35, scale 9 |  |
| `stamp` | light | rough 0.2, ring 1 |  |
| `rubber-stamp` | light | rough 0.75, ring 0 |  |
| `risograph` | light | offset 0.016, grain 1, step 0.012 |  |
| `screen-print` | light | offset 0.014, levels 3 |  |
| `offset-print` | light | cells 58, offset 0.003 |  |
| `misregistration` | light | offset 0.03, line 1 | yes |
| `newspaper-print` | light | cells 38 |  |
| `photocopy` | light | contrast 1, streaks 0, drag 0 |  |
| `xerox` | light | contrast 1, streaks 1, drag 1 |  |
| `retro-halftone` | light | step 0.068, size 0.42, angle 20, fade 1 | yes |

## 8. Art (`--group art`)
Brushwork changes with `--seed`: try 3–4 values, then choose. The other 9 names in this group are redraw recipes in `styles.md`.

| Effect | Best background | Parameters | SVG |
|---|---|---|---|
| `watercolor-painting` | light | bleed 0.2, strength 150, vary 1, splash 1, line 1 |  |
| `oil-painting` | light | size 0.15, width 0.045, jitter 0.3, relief 1.4, bristles 12, follow 0.7, coats 3 |  |
| `acrylic-painting` | light | size 0.24, width 0.085, jitter 0.13, relief 0.8, bristles 22, follow 0.3, coats 2 |  |
| `gouache` | light | size 0.2, width 0.06, jitter 0.07, relief 0.12, bristles 16, follow 0.4, coats 3 |  |
| `pencil-sketch` | light | density 1 |  |
| `charcoal` | light | density 1 |  |
| `ink-drawing` | light | density 1 |  |
| `linocut` | light | lines 30, wood 0, angle 20, bevel 0.12 |  |
| `woodcut` | light | lines 24, wood 1, angle -12, bevel 0.12 |  |
| `stippling` | light | size 0.0052, count 5200, color 0 | yes |
| `pointillism` | light | size 0.0125, count 2600, color 1 | yes |
| `crosshatching` | light | step 0.024, width 0.24, shade 1 | yes |
| `cutout` | coloured | edge 0.022 |  |
| `paper-cut` | light | layers 4, step 0.036 |  |
| `pop-art` | any | cells 24, line 0.02, shine 1, burst 1 |  |
| `comic` | light | cells 30, line 0.02, shine 1, burst 0 |  |

## 9. Screen and digital (`--group screen`)
Best on dark backgrounds. `pixel-art`, `8-bit` and `16-bit` export an SVG made of squares.

| Effect | Best background | Parameters | SVG |
|---|---|---|---|
| `pixel-art` | any | cells 24, shades 3, outline 1, dither 0 | yes |
| `8-bit` | any | cells 16, shades 3, outline 1, dither 0 | yes |
| `16-bit` | any | cells 40, shades 5, outline 1, dither 1 | yes |
| `crt` | dark | cells 96, curve 0.1, mask 1 |  |
| `scanlines` | dark | lines 60, strength 0.55 |  |
| `rgb-split` | dark | x 0.022, y 0, radial 0 |  |
| `chromatic-aberration` | dark | x 0.022, y 0, radial 1 |  |
| `vhs` | dark | bleed 0.034, noise1 1, blur 0.03 |  |
| `digital-noise` | dark | amount 0.5, cells 44 |  |
| `binary-pattern` | dark | cells 26, mode 1 |  |
| `ascii-art` | any | cells 34, mode 0 |  |
| `wireframe-2d` | dark | points 34, width 0.007, node 0.013 | yes |
| `duotone-glitch` | dark | amount 0.06, slices 13 |  |
| `scan-effect` | dark | from 0.52, length 0.2 |  |

## 10. Transparency and masks (`--group mask`)
`clipping-mask` and `double-exposure` take a picture via `--image`; without one they use a built-in scene. `blend-mode` adds its own background; `--set mode=` 0 multiply, 1 screen, 2 overlay, 3 difference. The 10th name, `negative-space`, is a redraw recipe in `styles.md`.

| Effect | Best background | Parameters | SVG |
|---|---|---|---|
| `opacity` | coloured | opacity 0.65 | yes |
| `semi-transparent` | coloured | opacity 0.35 | yes |
| `cutout-mask` | coloured | x 0.74, y 0.74, size 0.21 | yes |
| `clipping-mask` | light | zoom 1 |  |
| `knockout` | coloured | radius 0.22, scale 0.62 | yes |
| `double-exposure` | light | amount 0.9 |  |
| `gradient-mask` | coloured | angle 90, start 0.2, end 0.95 | yes |
| `alpha-mask` | coloured | scale 5, softness 0.16 |  |
| `blend-mode` | coloured | mode 2 |  |
