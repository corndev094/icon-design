# Logo design

Same two-stage process as icons (3 concepts → `board.png` → the user chooses → refine → kit). This file only lists what differs.

## Brief: extra questions
Fill in what you know, assume the rest and record it in `01-brief.md`:
- Exact brand name and spelling, tagline (if any), industry, audience, competitors to stay away from.
- Where it appears most: website header, app, signage, print, embroidery, social avatar.
- Three personality adjectives; colours that must be kept or avoided.

The brand name is the one thing never to guess: if it is missing and the logo needs letters, ask.

## Choose a type

| Type | Suits | Watch out for |
|---|---|---|
| Wordmark | short, distinctive names (≤ 8 letters) | change one letter, not all of them |
| Monogram | long names, avatars | must not read as other letters |
| Pictorial mark | names with a concrete image | avoid the industry's clichés |
| Abstract mark | broad or international brands | needs one sentence linking form to idea |
| Mascot | children, food, games, communities | needs a simplified small version |
| Emblem | clubs, schools, coffee, crafts | text dies at small sizes: also draw a version without it |
| Combination (symbol + name) | new brands, the safe default | the symbol must also work alone |

The 3 concepts must differ in **type or idea**, not only in style. Then pick a visual style: negative space, monoline, geometric/Bauhaus,
retro stripes, neon, pixel, luxury serif, script, overlapping gradients, brutalist, isometric, op-art lines, Japanese mon. Recipes for shared styles are in `styles.md`.

## Construction
- **Canvas:** symbol, monogram, emblem: square `viewBox` (e.g. `0 0 96 96`). Wordmark and combination: wide `viewBox` (e.g. `0 0 240 80`).
- **Letters are paths**, never `<text>`. Either draw them, or convert glyphs from a font whose licence allows logo use, then customise. Tell the user the font's name and licence.
- **Spacing by eye:** equal *area* between letters, not equal distance. Round and pointed letters (O, A, V) overshoot the baseline/cap line slightly.
- **Black first:** the shape must work in one colour before any colour, gradient or effect. At most 2–3 colours.
- **Main colour as `currentColor`** in the concepts, so the board can switch it on dark backgrounds; accents keep their hex values. A logo with a fixed dark colour disappears on dark: it needs a light version.
- **Lockup:** symbol height relates to the cap height by a simple ratio; the gap between symbol and name is about half the symbol's width or less. Clear space around the logo ≥ the height of one key letter or a quarter of the symbol.
- Do not imitate an existing logo. You cannot check trademarks: tell the user to run a trademark search before using it commercially.

## Commands
```bash
python scripts/audit.py concepts/*.svg
python scripts/sheet.py -c a.svg "Wordmark" "…" -c b.svg "Monogram" "…" -c c.svg "Combination" "…" --kind logo --recommend 3 --out board.png
python scripts/render.py master.svg --out-dir renders --sizes 32,64,128,512
python scripts/export_kit.py master.svg --targets svg,png,formats --name <brand> --out kit --zip
```
- On a wide logo, `audit.py` warns `Non-square viewBox` and about the live area: expected, no need to fix. Still fix every `ERROR`.
- PNGs are square with the wide logo centred; use the SVG or PDF where a tight crop is needed.
- App icon and favicon come from the **symbol or monogram**, never the full wordmark: a separate `export_kit.py symbol.svg --small … --tile … --app-name …` run (`07-export.md`).

## Deliver
- `logo-horizontal.svg`, `logo-stacked.svg` (if there is a symbol), `symbol.svg`, each exported with the command above.
- One-colour versions: the kit makes `-black` and `-white`; open them, because parts separated only by colour merge into one shape. Redraw those with gaps.
- A short note: colours in hex, clear space, minimum size, font name and licence.

## Check by eye
- [ ] The name is read correctly by someone who does not know it.
- [ ] Clear at 32 px high (symbol: 16 px), on light and dark backgrounds.
- [ ] Still recognisable in pure black.
- [ ] Letter spacing is even when the logo is blurred or viewed upside down.
- [ ] No accidental shapes or words in the gaps.
