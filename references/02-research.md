# Phase 2 — Research

Goal: know the *conventions* (so the icon reads instantly) and the *gaps* (so it isn't bland). 10–15 minutes, no more.

## 1. Read the reference library

The library lives in `assets/library/` (`catalog.json` + `svgs-*.json`, packed from `svg/<lib>/<variant>/<concept>.svg`): 37 common concepts
(home, search, settings, user, heart, star, bell, calendar, camera, mail, lock, trash, download, upload, cloud,
folder, file, chat, phone, map-pin, cart, play, edit, check, close, plus, menu, share, image, bookmark, clock,
eye, globe, sun, moon, bolt, gift) drawn by each set/variant, plus 16 brand glyphs.

```bash
python scripts/library.py libs                      # sets, variants, styles, licences
python scripts/library.py stats --style outline     # measured conventions of a style
python scripts/library.py compare bell --out 02-research/compare-bell.png            # one concept, every style
python scripts/library.py compare bell --style outline --out x.png --add concepts/a.svg   # place your icon among them
python scripts/library.py show lucide/outline/bell phosphor/duotone/bell             # view the SVG source directly
python scripts/library.py search --lib phosphor --variant duotone --format code      # get SVG source (or --format paths)
```

Open the compare image and *look*. Read 2–3 SVG files from the set closest to the target style to learn how they are built (path structure,
corner rounding, how junctions are handled).

### Style → reference set map

| Style | Sets / variants to look at | Main conventions (from `stats`) |
|---|---|---|
| outline 2px round | lucide/outline, feather/outline, tabler/outline | grid 24, stroke 2, round cap/join, margin ≈1–2, coverage ≈0.20–0.24 |
| thin outline | heroicons/outline, iconoir/regular, phosphor/light | stroke 1.5, coverage ≈0.16 |
| outline drawn as fill (filled outlines) | material/*, fluent/regular, octicons/24, bootstrap/regular | contours are filled paths — more exact control of thickness, independent of stroke |
| solid / glyph | heroicons/solid, material/*-fill, phosphor/fill, tabler/filled, fluent/filled | coverage ≈0.32–0.40; gaps (counters) ≥ 1.5px at 24 |
| micro / compact | heroicons/mini (20), heroicons/micro (16), bootstrap (16) | few details, almost touching the edge |
| duotone | phosphor/duotone | background layer at opacity .2 + outline |
| pixel | pixelarticons | 2px cells on a 24 grid, blur = 0 |
| flat colour | fluent-emoji/flat | 3–6 colours, flat areas, no outline |
| gradient / soft 3D | fluent-emoji/color | gradients, highlights, light shadow |
| brand glyph | simple-icons | one colour, fills the 24 grid |
| Other styles (isometric, hand-drawn, skeuomorphic, glass, clay 3D, sticker, line-color) | not in the library → see the recipes in `styles.md` | |

Licences: ISC/MIT/Apache-2.0/CC0 — even so, the library is for **learning**, not for copying into deliverables (rule 7 in SKILL.md).

## 2. If there is an existing icon set

The existing set beats every preference. Take 3–5 of its icons (supplied by the user, or from the library if it is a common set),
run `audit.py <icons> --set` to read their grid/stroke/coverage, and record them as "construction rules" in `02-research.md`.

## 3. Convention vs cliché

- **Convention** (keep): shapes that have become meaning — magnifier/search, gear/settings, bell/notification, bin/delete,
  arrow down into tray/download. Breaking the convention of a *functional* icon forces users to guess.
- **Cliché** (avoid or refresh): shapes everyone in the industry uses for *brand/app* icons — light bulb/idea,
  rocket/startup, shield/security, globe/global, up arrow/growth, leaf/eco. If you must use one, change
  its form or viewpoint, or combine it with a distinctive element.

## 4. Metaphor map

From the brief, quickly write 4 columns of 4–8 items each:

| Nouns (objects) | Verbs (actions) | States / feelings | Forms / geometry |
|---|---|---|---|
| compass, map, pin | find, go, guide | reassurance, discovery | arrow, curve, intersection, circle |

The intersections between columns are the source of ideas for Phase 3.

## Template `02-research.md`

```markdown
# Research — <name>
## Target style conventions (library.py stats)
grid …, stroke …, cap/join …, margin …, coverage … (range …)
## Reference sets viewed
- compare-<concept>.png: <2–3 lines of observations>
## Construction rules (if there is an existing set)
## Conventions to keep
## Clichés to avoid
## Metaphor map
```
