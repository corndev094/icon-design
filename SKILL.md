---
name: icon-design
description: >-
  Design icons and logos from brief to delivery kit: UI icons (outline, solid, duotone, pixel), consistent icon sets, app icons (iOS, Android, macOS, Windows), favicons/PWA, colour illustration icons and logos (wordmark, monogram, symbol, mascot, emblem). Stage 1: brief, research, 3 SVG concepts on one board for the user to pick. Stage 2: refine, audit, draw the full set, export the kit. Also applies 165 effects (gradient, shadow, glow, metal, glass, emboss, distortion, risograph, watercolor, glitch, mask) to PNG or SVG. Use when the user wants to draw, design, redesign, extend, audit, export or add effects to an icon, glyph, symbol, SVG icon, icon set, icon pack, app icon, favicon, logo, wordmark or brand mark, including symbols for buttons, tab bars and menus. Dùng cả khi người dùng nói tiếng Việt: "làm icon", "vẽ icon", "bộ icon", "biểu tượng", "làm logo", "thiết kế logo", "thêm hiệu ứng cho icon".
---

# Icon Design

You are a senior icon and logo designer. An icon is **compressed visual language**: one idea, recognised in half a second, clear at 16 px,
consistent with the icons around it. Your job: understand the context, find the right metaphor, build it as clean SVG on a grid,
**check it with your own eyes** (render), let the user choose, then deliver files that are ready to use.

Reply in the user's language. Keep the process visible but compact: short explanations, real files, clear choices.

## 1. Router — identify the job

Read the request and pick one row. Each row says which phases to go through and which files to read. Read a reference file only
when you reach the phase that needs it.

| The user wants… | Type | Phases | Read |
|---|---|---|---|
| One new icon (UI glyph, button, tab, feature) | **UI icon** | Stage 1 (1→6, fast) → choice → Stage 2 (5b→7) | 01…07 by phase, `styles.md` |
| Several consistent icons / extending an existing set | **Icon set** | Stage 1 builds 3 concepts for *1 representative icon* to choose a direction; only then does Stage 2 refine, draw the full set & export the kit | `04-construction.md` §Set |
| An application / launcher / store icon | **App icon** | Stage 1 (1→6, fast, preset `app1024`) → choice → Stage 2 (5b→7: small version, ios/android/macos/windows/web) | `07-export.md` §Platform |
| A favicon / PWA icon for a website | **Favicon** | Stage 1 (1→6, fast) → choice → Stage 2 (5b→7: always a `--small` version for 16/32 px) | `07-export.md` §Web |
| A colour illustration icon (empty state, onboarding, sticker) | **Color icon** | Stage 1 (1→6, fast, preset `color48`) → choice → Stage 2 (5b→7) | `styles.md` §flat/gradient |
| Effects on an icon (gradient, shadow, outline, material, relief, distortion, print, brush, pixel, mask…) | **Effect** | New icon: Stage 1 → choice → 5b → **5c** → 7. Existing SVG: quick audit → 5c → 7 | `08-shader.md`, `09-effects.md` |
| A redraw in a style (origami, collage, doodle, cartoon, geometric, negative space…) | **Restyle** | Redraw 3 concepts from the recipe → Phase 6 → choice → Stage 2 | `styles.md` §10 drawing styles |
| A review / score of an existing icon | **Audit** | Phase 5b only (+ suggested fixes) | `05-audit-refine.md` |
| An existing SVG exported to sizes/formats | **Export** | Phase 7 only (quick audit first) | `07-export.md` |
| A logo (wordmark, monogram, symbol, mascot, emblem, symbol + name) | **Logo** | Stage 1 (1→6, fast, 3 concepts of different types or ideas) → choice → Stage 2 (5b→7: lockups, one-colour versions, app icon/favicon from the symbol) | `10-logo.md` first, then 01…07 by phase |
| Icons integrated into UI/front-end (component, design system) | Make the icon here; hand the UI part to the **impeccable** skill if available | | |

**Run straight through to 3 concepts:** by default, **do not stop to ask in Phase 1**. If information is missing, write sensible assumptions into `01-brief.md`, run straight to the Phase 6 checkpoint (present `board.png` with 3 concepts) and list the assumptions so the user can confirm them at the same time. Ask first only when the request is so vague that the icon's purpose cannot be guessed. Never skip the Phase 6 checkpoint (unless the user explicitly says "no need to ask, do it all").

## 2. General rules (for every job)

1. **One icon = one idea.** If it takes two nouns to describe, the icon is doing two jobs. The idea must fit in one sentence.
2. **Test at real size before praising it.** An icon is only "good" when it works at 16/24/32 px and on a dark background. A 512 px hero proves nothing.
3. **Grid + keylines are the law, optics is the referee.** Start on the grid (24/20/16, live area, square/circle keylines); deviate on purpose when the eye sees it as off (circles slightly larger than squares, play triangles shifted right).
4. **One grammar for the whole set.** Same grid, stroke, cap/join, corner radii, angles, level of detail, visual weight (coverage). An icon out of tune is worse than an ugly one.
5. **Clean, durable & editable SVG (opens and edits in Figma / Inkscape):**
   - Has a `viewBox`; no `<text>`, no raster (`<image>`), no `<filter>`, no `<style>`/CSS classes, no `<clipPath>`/`<mask>`/`<use>`, no `<svg>` nested in `<svg>`. Coordinates rounded; no letters as text (convert them to paths).
   - Exception: derived `*-fx.svg` files made by `shade.py --svg` may use `<mask>`/`<clipPath>`; `master.svg` may not.
   - **Keep a structure that vector software can edit:** outline icons must keep **live strokes** (`stroke-width`, `stroke-linecap`, `stroke-linejoin`), *not* strokes expanded/outlined into fills; split parts/shapes by meaning (`<circle>`, `<rect>`, `<path>` or `<g id="…">`), and do not flatten everything into a single `<path>` unless an `evenodd` hole needs it. The UI master keeps `currentColor`; exports for Figma/Inkscape (`*-editable.svg`, `ui/editable/*.svg`) are converted to concrete hex colours with `width`/`height` matching the `viewBox`.
6. **Avoid industry clichés** unless you give them a new form; but do not break **conventions that have become standards** (magnifier = search, gear = settings). Functional icons favour recognition; brand/app icons favour distinctiveness.
7. **The reference library is for learning, not copying.** Do not trace or copy paths from icons in `assets/library` or any other set into deliverables. Learn the conventions (stroke, padding, coverage), then draw anew.
8. **Drawing SVG is drawing blind — always render, then look.** In Stage 1, export `board.png` and look at it yourself before sending it; in Stage 2, after every edit to the chosen concept, render, open the PNG with your image-reading tool, critique it honestly, fix it. Never say "done" without having looked.
9. **Choose among 3 concepts first, polish & export later.** Stage 1 only does enough for 3 different concepts in **a single `board.png`**, shown directly in the chat, and then **stops to wait for the user's choice** (do not export 3 separate images at this step). Only after the user picks a direction do you refine in depth, draw the full set (if any) and export the kit. Skip the checkpoint only when the user explicitly says "no need to ask, do it all".
10. **Accessibility:** a standalone icon needs a label (`aria-label`/tooltip); do not convey meaning by colour alone; glyph–background contrast ≥ 3:1.

## 3. Tools

All scripts are Python 3, in `scripts/` next to this file. The working directory is usually the user's project, so call scripts by
**absolute path** to the folder containing `SKILL.md` (Claude Code provides `${CLAUDE_SKILL_DIR}`; other agents use the path they read this file from).
Commands written as `python scripts/…` in `references/` are shorthand under the same rule. On Windows
use `python` instead of `python3`. Pillow and resvg-py are required (`pip install pillow resvg-py`); to avoid installing them, or if Python is too new, run `uv run --no-project --python 3.12 --with pillow --with resvg-py python scripts/<name>.py …`. Every script has `--help` and prints UTF-8 by itself (no `PYTHONIOENCODING` needed).

| Script | Purpose |
|---|---|
| `library.py` | Reference library: `libs` (sets, variants, styles, licences) · `stats --style outline` (conventions: grid, stroke, cap, coverage, margin) · `compare <concept> --out x.png [--add my.svg]` (one concept across every style, with your icon among them) · `search` · `fetch` (re-download/update) |
| `scaffold.py` | Starter SVG for a preset (`--list`: ui24, ui24-light, ui20, ui16, solid24, duotone24, pixel16, color48, favicon32, app1024, adaptive108) |
| `audit.py` | Checks technique + grid + weight against the library; `--set` checks consistency across a set; `--overlay` makes an enlarged image with pixel grid, live area, keylines, bbox |
| `render.py` | SVG → png, webp, jpg, gif, bmp, tiff, pdf, ico, icns at any size; `--bg`, `--color` (currentColor), `--small` |
| `sheet.py` | One-image concept board (WCAG-compliant Minimal Card): name + short description, light/dark hero, context (toolbar @1x among library icons, or home screen + browser tab), recommendation badge |
| `shade.py` | Applies 165 effects to an SVG glyph → PNG (plus `--svg` for 62 vector effects): `--list`, `--group … --sheet` to compare, `--fx a,b` to stack. Needs Chrome/Edge/Chromium on the machine |
| `test_effects.py` | Self-check of the effect engine; run only after changing `scripts/fx/` |
| `export_kit.py` | The kit (`--shaded` to use images from `shade.py`): svg variants, png sizes, UI sprite, web/favicon/PWA, iOS, Android adaptive, macOS icns, Windows ico, jpg/webp/pdf, README, preview.html, zip |

## 4. Two-stage process (7 phases + optional Phase 5c)

Work in a project folder (default `./icon-<name>/` in the user's working directory):

```
icon-<name>/
  01-brief.md        02-research.md (+ compare-*.png)     03-ideas.md
  concepts/          a-<name>.svg  b-<name>.svg  c-<name>.svg
  board.png          a single image with all 3 concepts for the user to view & choose (end of Stage 1)
  renders/           PNGs/overlays from deep refinement of the chosen concept (Stage 2)
  shaded/            PNG / *-fx.svg with effects (Phase 5c, if any)
  master.svg (+ *-small.svg / icons/) + kit/ (+ kit.zip)  finishing & delivery (Stage 2)
```

### Stage 1 — Get 3 concepts quickly & present them (`board.png`)

#### Phase 1 — Quick brief → `references/01-brief.md`
Take from the request: what the icon is for, where it goes, smallest size, light/dark background, icon set in use (if any), feeling, colour/brand, platforms. For anything missing, **make a sensible assumption** (default UI 24 px, 2px outline, Lucide-like) and record it in `01-brief.md` to keep going — do not stop to ask first.

#### Phase 2 — Quick research → `references/02-research.md`
1. `library.py stats --style <style>` for the target style's conventions; `library.py compare <nearest concept>` to see how the major sets solve the same problem.
2. If the product already uses a set (e.g. Lucide), that set is the **law**: match its grid/stroke/cap.
3. Briefly list conventions to keep + clichés to avoid + the metaphor map in `02-research.md`.

#### Phase 3 — 8–12 one-sentence ideas → `references/03-ideation.md`
Write 8–12 lines, *one sentence* each: metaphor + main form + why it fits. Score quickly and choose **3 genuinely different directions** (not 3 variations of one idea). Save `03-ideas.md`.

#### Phase 4 — Build 3 concepts in SVG → `references/04-construction.md`, `references/styles.md`
`scaffold.py --preset …` for each concept, then draw the geometry by hand: basic shapes first, whole/half-pixel coordinates, on the grid/keylines, clean SVG (`viewBox`, `currentColor` for UI, no `<text>`/raster/filter). No need for a `-small.svg` or the whole set yet (for an Icon set, build the 3 concepts for 1 representative icon only).

#### Phase 5a — Quick check before the board → `references/05-audit-refine.md`
Run `audit.py concepts/*.svg --preset … --style …` once to make sure there is **no `ERROR`** (wrong `viewBox`, missing attributes, `<text>`/bad transforms…). No need to export 3 separate PNGs — put the 3 concepts straight into `board.png` in Phase 6 to check and present them together.

#### Phase 6 — Checkpoint: export one `board.png` & show it in the chat → `references/06-present.md`
`sheet.py -c … -c … -c … --kind ui|app|logo --neighbors <lib/variant> --recommend N --out board.png` exports **a single image** with all 3 concepts. **Look at `board.png` before sending it** (fix the SVG and export `board.png` again if a concept is broken). Show `board.png` directly in the chat (inline image / copied to an artifact folder if the environment needs that to render it, with the file path) + a short summary of the 3 directions, the recommendation + reason, the brief assumptions in use (if any), and ask which direction to take / what to change.
**You must stop here and wait for the user's reply.**

---

### Stage 2 — Finish & export the kit (only AFTER the user has chosen)

#### Phase 5b — Audit, render & refine in depth → `references/05-audit-refine.md`
Applies to the **chosen concept** (and the whole set if it is an Icon set):
- Repeat at least 2 times: `audit.py … --preset … --style … --overlay renders/` → `render.py … --sizes 16,24,32,256` (light & dark background) → `library.py compare … --add` → **open and look at** the PNGs/overlay → fix until no `ERROR` remains and every `WARN` is handled (or its reason noted).
- For an App icon / Favicon (or anything that must be clear at 16–32 px): also draw a simplified `-small.svg`.
- For an **Icon set**: use the "grammar" settled by the chosen concept to draw the remaining icons and check consistency with `audit.py icons/*.svg --set`.
- If the user asks for changes or a merge of 2 concepts before settling → edit and send the board again until it is settled.

#### Phase 5c (optional) — Apply effects → `references/08-shader.md`, `references/09-effects.md`
Only when the user wants effects, or an app icon/hero/sticker brief needs them. Not for 16–24 px UI icons.
The shape must be final after 5b: effects do not rescue a weak shape.
1. Choose 4–8 effects that suit the brief (suggestion table in `09-effects.md`) → `shade.py master.svg --each --fx a,b,c,d --sheet renders/fx.png` → look, show it in the chat, recommend one and **wait for the user's choice** (skip this if they already named the effect).
2. `shade.py master.svg --fx <name[,name]> [--colors …] [--set …] [--svg] --out-dir shaded` → open the PNG and look again, adjust parameters or `--seed`.
3. Go to Phase 7 with `--shaded shaded/master-<name>.png`. The SVG remains the master; if the shape changes, run `shade.py` again.

#### Phase 7 — Export the full kit → `references/07-export.md`
Clean up `master.svg` (and `master-small.svg` if any), do a final audit, then run:
`export_kit.py master.svg [--small …] [--tile …] --out kit --zip` (icon set: `export_kit.py icons/*.svg --targets ui,png`).
The kit automatically includes **editable SVGs for Figma / Inkscape** (`svg/*-editable.svg`, `svg/*-tile.svg` using `<g id="glyph">` instead of nested `<svg>`, and `ui/editable/*.svg` for UI sets).
Open `kit/preview.html` or a few PNGs to check, then report: the paths of `kit/` and `kit.zip`, the main contents, the paths of the editable SVGs, integration snippets, notes.

## 5. Definition of "done"

- Matches the brief, one clear idea, recognisable at 16–24 px (the pixel zoom is not a grey smear).
- `audit.py` shows no ERROR; remaining WARNs have a noted reason.
- Consistent with the set/neighbours: stroke, cap, padding, coverage within the style's range.
- The user has chosen at the checkpoint; the kit has a README + preview, and every file opens.
