# Phase 5 — Audit, render, refine

This phase has 2 steps matching the 2 stages of the process:

- **Phase 5a (Stage 1 — before the checkpoint, for all 3 concepts):** a quick technical check to make sure the 3 concepts are clean before they go on `board.png` — **do not export 3 separate PNGs**:
  ```bash
  python scripts/audit.py concepts/*.svg --preset ui24 --style outline
  ```
  Make sure there are **0 `ERROR`s** (wrong `viewBox`, missing attributes, `<text>`/raster/filter…), then go straight to `sheet.py` in Phase 6 to export **a single `board.png`** and open `board.png` to check the whole (nothing broken or cut off). If a concept is clearly faulty, fix the SVG and export `board.png` again.

- **Phase 5b (Stage 2 — after the user has chosen, for the winning concept):** refine in depth with at least **2 loops** for the chosen concept (and for the whole set if it is an Icon set):

## The loop (Phase 5b)

```bash
python scripts/audit.py concepts/<chosen>.svg --preset ui24 --style outline --overlay renders/
python scripts/render.py concepts/<chosen>.svg --out-dir renders --sizes 16,24,32,256 --color "#111111"
python scripts/render.py concepts/<chosen>.svg --out-dir renders/dark --sizes 24,256 --bg "#18181B" --color "#FAFAFA"
python scripts/library.py compare <nearest concept> --style outline --add concepts/<chosen>.svg --out renders/cmp-chosen.png
```
*(For an Icon set that has been fully drawn, add `--set` to `audit.py icons/*.svg`.)*

Then **open them with your image-reading tool** and look: overlay (grid/keylines), 16 and 24 px, dark background, cmp (beside the standard sets).
Write yourself 2–4 specific observations per concept ("the top stroke end sticks to the frame at 16 px", "heavier than its neighbours"), fix, repeat.

## Reading audit.py results

| Item | Meaning | Action |
|---|---|---|
| ERROR | will break somewhere (missing viewBox, text, raster, script) | Must fix |
| WARN | probably a fault (mixed strokes, filter, transform, outside the live area, weight off from the library, inconsistent set) | Fix, or note the deliberate reason |
| INFO | needs a human eye (centre offset, high blur, large margin) | Look at the overlay/pixel zoom, then decide |
| coverage | share of ink = visual weight | Compare with the style's range (library) and with icons in the same set (`--set`) |
| blur | % of anti-aliased pixels at native size | High → strokes are off the pixel grid; move stroke centres to .5 / whole numbers |
| margins | distance from ink to the 4 edges (grid units) | < padding → cramped; too large → the icon looks small |

## Checklist by eye

**Recognition**
- [ ] Cover the name and look at 24 px: can you still guess the meaning?
- [ ] Not confused with a common icon of another meaning in the same interface.

**Small size**
- [ ] 16 px pixel zoom: parts are separate, no grey smear; gaps still visible.
- [ ] Is there a detail you can drop without losing meaning? Drop it.

**Consistency**
- [ ] Beside its neighbours (board/compare): same weight, same perceived size, same rounding.
- [ ] Stroke, cap, join, radii follow the grammar.

**Geometry & optics**
- [ ] Visually centred (mass centre); deliberate offsets are noted.
- [ ] Clean 45°/30° diagonals, no "almost right" angles.
- [ ] Junctions do not form dark blobs.

**Colour & background**
- [ ] Dark background: still clear (UI: currentColor inverts correctly).
- [ ] App icon: legible on light and dark wallpapers, survives a circular mask.
- [ ] Meaning is not carried by colour alone.

## Common fixes

| Symptom | Cause | Fix |
|---|---|---|
| Faint, blurry strokes at 24 px | A stroke-2 centre sits on .5 (or a stroke-1 centre on a whole number) | Shift coordinates by half a unit |
| The icon looks bigger/bolder than the set | High coverage, touching the edges | Pull back to the keyline, reduce filled areas, widen gaps |
| The icon looks small | Large margins, thin shape | Use the full keyline for its shape |
| A blob at 16 px | Too many elements, gaps < 1.5 | A separate small version: fewer elements, thick strokes, large shape |
| Shifted left/right | Mass centre is off (triangle, letter L) | Shift by mass centre |
| Heavy file, long numbers | Exported from an editor | Round, merge paths, drop transforms; `export_kit` cleans automatically |

## Record it

At the end of Phase 5, add 1–3 lines per concept to `03-ideas.md` (or `05-notes.md`): what was fixed, which WARNs remain and why.
These notes are reused when presenting.
