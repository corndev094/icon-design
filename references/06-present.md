# Phase 6 — Checkpoint: show the concepts and choose

Goal: the user judges 3 concepts from 1 minimal, WCAG-compliant image (light/dark hero, real context, consistency) and picks a direction, before any effort goes into deep refinement & the kit.

## Create the board

```bash
# UI icon: placed among library icons of the same style to show consistency
python scripts/sheet.py \
  -c concepts/a-lantern.svg "Lantern" "A lantern lighting the way — warm, close" \
  -c concepts/b-compass.svg "Compass" "A compass — clear, the most familiar" \
  -c concepts/c-spark.svg   "Spark"   "A spark — the moment of discovery" \
  --kind ui --neighbors lucide/outline --recommend 2 --recommend-label "Recommended" \
  --title "Wayfinder — 3 concepts" --subtitle "Navigation icon, 24 px tab bar, light/dark" --out board.png

# App icon / favicon: concepts are full-tile SVGs (or temporary tiles from export_kit --targets svg)
python scripts/sheet.py -c a.svg "..." "..." -c b.svg ... --kind app --shape squircle --out board.png
```

- `--neighbors`: choose the set matching the style (outline 2px → `lucide/outline`, 1.5 → `heroicons/outline`, solid → `heroicons/solid`, `material/rounded`…). If the product has its own set, omit this option.
- For an app icon whose concept is only a glyph: create a tile SVG first (`export_kit.py a.svg --tile "#…" --targets svg --out tmp-a` → use `tmp-a/svg/a-tile.svg`).
- Board labels are in the user's language (`--recommend-label`, names, ideas).

**Look at `board.png` before sending it.** If a concept is clearly much weaker (dead at 16 px, inconsistent, broken shape), fix the SVG and export `board.png` again first — do not send "filler concepts".

## Checkpoint message (template)

**Export only a single `board.png`** (all 3 concepts together; do not export/send 3 separate images) and **show it directly in the chat** so the user sees it at once (use Markdown image syntax `![Concept board](...)`; if the environment only displays images from an artifact folder, copy `board.png` there to embed it and also state the path of the original `board.png`), with this text in the user's language:

```
Three concepts for <name>:
A · Lantern — a lantern: warm, close; the most distinctive but takes a little learning.
B · Compass — a compass: recognisable at 16 px, consistent with the Lucide set.   ← recommended
C · Spark — a spark: light, suggests discovery; slightly thin next to its neighbours.

I recommend B because <1–2 reasons from the brief: recognition, small size, consistency>.
(Assumptions in use: <short note if Phase 1 made any, e.g. UI 24 px, Lucide outline 2px style, SVG + PNG export>.)

Which direction do you choose, and what would you change (or which assumption needs correcting)? Once settled, I will refine the chosen direction<for a set: , draw the rest of the set> and export a kit with <short list from the brief: clean SVG, PNG 16–1024, favicon/PWA, iOS, Android adaptive…>.
```

Rules:
- Always combine the 3 concepts into **a single `board.png`** and show it directly in the chat (not 3 separate images).
- Exactly 3 concepts, one line each: name — metaphor — strength — honest weakness.
- One recommendation, with a reason tied to the brief (not "the prettiest").
- If Phase 1 made assumptions, state them in one short line so the user knows and can correct them.
- Ask one combined question: choose/change/confirm. **Stop and wait.**

## When the user responds

| Response | Do |
|---|---|
| Picks one concept (e.g. "choose B", "continue with B") | Run **Stage 2**: Phase 5b (deep refinement ≥ 2 loops, `-small` version if needed, the full set if it is an Icon set) → Phase 7 (export kit) |
| Picks + small change ("thicker strokes", "drop the dot") | Edit, refine in depth (Phase 5b), send an image/board for confirmation, or export the kit if the user said "export once fixed" |
| Merge two concepts | Build the hybrid as concept D, make an A/B/D board, ask again |
| Dislikes all three | Ask 1–2 questions about why, return to Phase 3 with new directions (new ideas, not old variations) |
| Cannot answer (automated run) | Still stop at the checkpoint; describe what refinement + the kit will include |
