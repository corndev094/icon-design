# Phase 4 — Building concepts in SVG

## Contents
1. Grid, live area, keylines
2. Stroke icons (outline)
3. Filled icons (solid, filled-outline)
4. Optical corrections
5. SVG code samples
6. App icon / favicon
7. Icon set (Set)
8. Checklist before the audit

---

## 1. Grid, live area, keylines

`scaffold.py --list` shows the presets. For grid 24 (the UI standard):

- **Canvas** 24×24, **padding** 2 → **live area** 20×20 (2..22). Fine details (rays, antennas) may intrude into the padding by at most 1.
- **Keylines** (so different shapes have the same *weight*): circle Ø20; square 18×18; portrait rectangle 16×20; landscape rectangle 20×16.
  Circles use the full Ø20; squares are smaller (18) because square corners take up more visual area.
- `audit.py x.svg --overlay out.png` draws all these keylines on an enlarged version — use it instead of guessing.

Other grids: 20 (pad 2 → live 16), 16 (pad 1 → live 14), 32 favicon (pad 1–2), 1024 app (see §6), 108 Android adaptive (safe Ø66).

## 2. Stroke icons (outline)

- Put all stroke attributes **on the root `<svg>` tag**: `fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`. Children do not override them (except on purpose).
- **Centre strokes on half pixels when the stroke is odd, on whole pixels when it is even.** Stroke 2: a horizontal line at y=12 (covers 11–13, crisp); stroke 1 or 1.5: y=11.5 or 12.25 as needed — check with the pixel zoom.
- Radius of a stroked circle: `r = (keyline diameter − stroke)/2` → Ø20, stroke 2 → r=9.
- Corner rounding: one or two values for the whole set (e.g. rx=2 for frames, rx=1 for details). Inner radius ≈ outer radius − stroke/2.
- Gap between two parallel strokes ≥ stroke (2 on grid 24) — anything smaller merges at 16 px.
- Open stroke ends stay ≥ 1.5–2 units away from other strokes.
- Prefer 45° diagonals; avoid 43° or 47° (they look like mistakes).
- Each icon has 1–6 elements. Split paths/shapes by *meaning* (`<circle>`, `<rect>`, `<path>` or a `<g id="…">` group) and keep **live strokes** (do not outline strokes into fills) — so users opening the file in Figma/Inkscape can directly edit stroke width and rounding or move individual parts.

## 3. Filled icons (solid, filled-outline)

- `fill="currentColor"` on the root. Holes/gaps: use a subpath with `fill-rule="evenodd"` or reversed winding, not a white shape on top.
- Counters (inner gaps) ≥ 1.5–2 units on grid 24; they must still be visible at 16 px.
- The solid version of an outline is not just "filled in" — inner details usually have to become negative space (e.g. solid bell: the clapper is separated from the body by a 1.5 gap).
- Filled-outline (Material/Fluent style): draw the contour as a filled path of exact thickness — the most robust when converting, but harder to edit; use it only when the existing set does.

## 4. Optical corrections

| Effect | Fix |
|---|---|
| A circle looks smaller than a square of the same size | Circle uses keyline Ø20, square 18 |
| A triangle (play) looks shifted left | Move it right by ~1/12 of its width (mass centre, not bbox) |
| Horizontal lines look thicker than vertical ones | On large/solid icons: reduce horizontals by ~5–8% |
| Pointed shapes (star, arrow) look small | Let the tips overshoot the keyline slightly |
| Top/bottom looks heavy | Place the visual centre slightly above the geometric centre (≈ 0.25–0.5 units) |
| Stroke junctions form dark "blobs" | Cut a gap or reduce the number of strokes meeting at one point |

`audit.py` reports `centre-offset` (bbox) and `mass_center_offset` (JSON) — if an offset is intentional, note the reason.

## 5. SVG code samples

Outline 24 (correct form):
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="9"/>
  <path d="M12 7v5l3 2"/>
</svg>
```
Solid with a hole (evenodd):
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
  <path fill-rule="evenodd" d="M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Zm0 4a1 1 0 0 0-1 1v4.4l3.2 2.1a1 1 0 1 0 1.1-1.7L13 11.3V8a1 1 0 0 0-1-1Z"/>
</svg>
```
Duotone:
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="9" fill="currentColor" stroke="none" opacity=".2"/>
  <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>
</svg>
```
Pixel 16: only `<rect>` with integer coordinates, `shape-rendering="crispEdges"`, or a single `<path>` with integer h/v commands only.

Path tips: use relative commands (`h v l a`) when drawing by hand, arcs as `a r r 0 0 1 dx dy`; round numbers to ≤ 2 decimals.
Write short temporary comments if needed and delete them before export.

## 6. App icon / favicon

- **Master 1024**, full-bleed square, *no* self-made rounded corners for iOS (the system masks it). Keep main content within the central ~824 (pad 100);
  the key glyph within a circle of Ø ~600–700 so it survives every mask (squircle, circle, Android teardrop).
- The simplest way: draw the **glyph** on grid 24/48, then let `export_kit.py --tile "#colour"` (or a gradient `"#a,#b"`) place it on a background and
  make every variant. Draw the 1024 master by hand only when the background has its own illustration.
- Background: a solid colour or a 2-colour gradient of the same family; avoid photos, long text, thin borders, details < 1/40 of the side.
- **Small version** (`-small.svg`, grid 16 or 32): drop details, thicker strokes, larger shape in the frame. The 16 px favicon is the harshest test. You can leave the `-small.svg` of the chosen concept to Stage 2 (after the user picks one), unless you need to prove 16 px legibility on the board itself.
- Android adaptive: foreground 108dp, only the part inside Ø66 is guaranteed visible; `export_kit` scales the glyph for you (0.44 of the canvas when there is a tile).

## 7. Icon set (Set)

1. Write a 6-line "grammar" before drawing: grid, stroke, cap/join, corner radii (1–2 values), diagonal angle, maximum detail (number of elements), state rule (outline by default, solid when active).
2. In Stage 1 (Phases 4–6), build 3 concepts for only **1 representative icon** (usually the hardest or most characteristic of the set) so the user can choose a direction and settle the grammar first.
3. After the user chooses at the checkpoint (Stage 2): refine the chosen icon carefully, then draw the whole set in that grammar; reuse identical parts (same person, same document frame, same arrow) by copying exact coordinates.
4. `audit.py set/*.svg --set` — fix every stroke/cap/coverage mismatch warning; `library.py compare <concept> --add …` to compare with standard sets.
5. Variants (outline/solid, 16/20/24) are separate drawings, not scaled copies — at least for size 16.

## 8. Checklist before the audit

- [ ] `viewBox` matches the preset (editable files for Figma/Inkscape also have `width`/`height` matching the `viewBox` and concrete hex colours instead of `currentColor`)
- [ ] Stroke/fill attributes on the root, `currentColor` for the UI master; live strokes kept & elements split by meaning (not flattened into 1 path, no nested `<svg>`)
- [ ] No text/image/filter/redundant transform/clipPath/mask/use/style; numbers rounded
- [ ] Inside the live area, on the right keyline for its shape
- [ ] Rendered and viewed at 24 px and 16 px
