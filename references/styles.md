# Icon styles

For each style: when to use it, construction conventions, reference sets in the library (`library.py compare <concept> --style <style>`),
suggested preset. Styles missing from the library have their own recipes at the end.

## Contents
- In the library: outline · solid · duotone · pixel · flat-color · gradient-color · brand-glyph
- Extra recipes: line-color · rounded/sharp · isometric · hand-drawn · skeuomorphic · glass · clay/soft 3D · sticker · animated
- 10 drawing styles: collage · origami · vector-illustration · flat-illustration · minimalist · geometric · abstract · doodle · cartoon · negative-space

---

## outline (line)
- **Use:** the UI default — toolbar, nav, menu, form. Light, neutral, works on light/dark backgrounds.
- **Conventions:** grid 24, stroke 2 (friendly) or 1.5 (refined), round cap/join, coverage ≈0.16–0.24.
- **References:** lucide/outline, feather/outline, tabler/outline (2px); heroicons/outline, iconoir/regular, phosphor/light|regular (1.5); material/outlined|rounded|sharp, fluent/regular, octicons/24 (filled-outline).
- **Preset:** `ui24`, `ui24-light`, `ui20`, `ui16`.

## solid (glyph)
- **Use:** active/selected states (the current tab), very small sizes, emphasis, photo backgrounds.
- **Conventions:** fill currentColor, coverage ≈0.32–0.40, counters ≥ 1.5 on grid 24, inner details are negative space.
- **References:** heroicons/solid|mini|micro, material/*-fill, phosphor/fill, tabler/filled, fluent/filled, bootstrap/fill, iconoir/solid.
- **Preset:** `solid24`.

## duotone
- **Use:** friendly products, in-app marketing, highlighted features; adds depth while staying one colour.
- **Conventions:** full outline + a fill layer of the same colour at opacity .15–.25 for *one* main area (do not fill everything).
- **References:** phosphor/duotone. **Preset:** `duotone24`.

## pixel
- **Use:** games, retro, playful dev tools, 8-bit brands.
- **Conventions:** only rects/h-v lines with integer coordinates, `shape-rendering="crispEdges"`, blur = 0 when rendered at native size; scale by whole multiples (16→32→48).
- **References:** pixelarticons/regular (2px cells on 24). **Preset:** `pixel16`.

## flat-color
- **Use:** empty states, onboarding, categories, marketing, stickers, emoji-like.
- **Conventions:** 3–6 flat colours, one assumed light source (light/dark areas on consistent sides), no outline or a very even one; still legible in greyscale.
- **References:** fluent-emoji/flat. **Preset:** `color48`.

## gradient-color (soft 3D)
- **Use:** heroes, app icons, premium illustration.
- **Conventions:** linear/radial gradients within one colour family, highlight on the top edge, soft shadow *drawn as a shape* (an ellipse fading out through gradient opacity) — no `<filter>`. Heavier in bytes, which is acceptable.
- **References:** fluent-emoji/color.

## brand-glyph
- **Use:** login/social buttons, integrations. **Always use the brand's official file**; do not redraw someone else's logo.
- **References:** simple-icons/brand (conventions: one colour, fills the 24, no padding).

---

## Recipes for styles not in the library

### line-color (outline + accent)
A currentColor outline as in `ui24` + *one* accent-coloured fill (or one coloured stroke) on the meaningful part. Shift the accent slightly off the outline (offset 1–1.5) for a misprinted feel. At most 2 colours.

### rounded vs sharp
Same shape, different radii: rounded (rx 2–3, round caps) = friendly; sharp (rx 0, butt/square caps, miter joins) = technical/fashion. Compare material/outlined vs rounded vs sharp with `library.py compare home --style outline`.

### isometric
30° axes: vector x = (cos30, sin30) ≈ (0.866, 0.5). A box has 3 faces, lightest on top, darkest on the right (or left, consistently). Suggested grid 48 or 64; use 3 flat shades for the 3 faces. Not suitable for 16–24 px UI.

### hand-drawn
Paths with small curves, slightly off stroke ends, gently varying thickness (drawn as a filled path whose two edges differ by 0.2–0.4, or stroke 2 with lines that do not quite close). Keep the grammar *deliberately uneven*: every icon has the same amount of "shake".

### skeuomorphic
Imitates materials (metal, paper, glass): several gradient layers, highlights, contact shadow. Only for app icons/heroes ≥ 64 px; always have a simplified version for 16–32.

### glass (glassmorphism)
Gradient background + white area at opacity .2–.35 with a thin .5 white border on the top-left edge; a soft shadow below made with a gradient ellipse. No blur filter — fake it with gradients.

### materials and effects (gold-foil, wood, neon-glow, watercolor…)
Draw a flat glyph with clear shapes, then apply `shade.py` (Phase 5c, `08-shader.md`; catalogue in `09-effects.md`). Use the PNGs only from 64 px up.

### clay / soft 3D
Very large rounding, radial gradient from light (top-left) to dark (bottom-right), small elliptical highlight, soft base shadow. Pastel palette.

### sticker
Flat-color + a thick white border (≈ 1/12 of the size) all around + light shadow; draw the border as an expanded copy of the shape (path offset), not a large stroke on top.

### animated
Deliver the static SVG first. Animation belongs where the icon is used (CSS on `stroke-dashoffset`, transform-origin) or in Lottie; keep each path as a separate element with an id so it can be animated.

---

## 10 drawing styles (redraw the SVG; not filters)

These names change **how the shape is built**, so `shade.py --fx <name>` only points back here. The common method: take the chosen concept, keep its metaphor
and keylines, rebuild it following the recipe, then audit and render like any other SVG. You can still add effects afterwards.

### `collage`
- 3–6 pieces of paper in different colours, straight-cut edges tilted 2–6°, overlapping by 5–10%; each piece is its own `<path>`.
- One piece carries the main meaning; the rest are background or accents. A 3–4 colour palette with one dark colour.
- Add: `paper-texture`, `drop-shadow` or `halftone` over the whole. Preset `color48`.

### `origami`
- Only straight-edged polygons, 5–12 faces, sharing vertices (identical coordinates so there are no gaps).
- One hue, 3–5 shades by fold direction: the face turned up-left is lightest, the hidden face darkest; a fold is the boundary between two shades, not a drawn line.
- No rounded corners. Add one reverse fold to reveal a "back side" in another colour.

### `vector-illustration`
- 5–9 colours, each form has 3 layers: base, shadow, light; a gentle linear gradient within each form. One light source.
- Simple foreground, main subject and background; the subject takes ≥ 60%. Only from 64 px up; needs a `-small` version.

### `flat-illustration`
- Like `flat-color` but with a little setting (ground, elliptical shadow, 1–2 props). 4–6 flat colours, no gradient, no outline.
- Shadows are areas of the same hue, 12–18% darker, cut straight at a 45° angle.

### `minimalist`
- Remove strokes one by one until removing another loses the meaning: usually 1–3 shapes remain. One colour, one stroke width, empty space ≥ 40% of the frame.
- Test by covering the label: a stranger still names it correctly.

### `geometric`
- Only circles, squares, triangles and 90°/180° arcs; sizes are multiples of a module (4 on grid 24, 8 on grid 48).
- Edges align or touch; angles only 0/45/90° (or 30/60°, choose one system). 1–3 colours.

### `abstract`
- Draw a *quality* instead of an object: convergence, spread, balance, flow. 2–5 shapes, one repeating rhythm or one large/small contrast.
- Suits app icons and brands, not functional icons. Write one sentence linking the shape to the idea; if you cannot, drop it.

### `doodle`
- Live strokes 2–2.5 (grid 24), round cap/join, slightly curved lines instead of straight ones, stroke ends overshooting junctions by 0.5–1, closed outlines not fully closed.
- Add 1–3 extra marks (rays, dots, squiggles). Every icon in the set shakes by the same amount. Add: `sketch-outline`, `pencil`, `chalk`.

### `cartoon`
- Exaggerated proportions (the meaningful part 20–40% bigger), large corner radii, thick even outlines of 2.5–3.5, 3–4 bright colours.
- One crisp shadow area and one white highlight; eyes/mouth are fine if the brief is playful. Add: `comic`, `pop-art`.

### `negative-space`
- Two ideas in one shape: the solid form is the first, the gap inside is the second. Cut it out with `fill-rule="evenodd"`; do not paint white on top.
- Gaps and empty areas ≥ 1.5 on grid 24; the negative shape must read on its own when colours are inverted. One colour. Check at 16 px first.
