# Phase 1 — Brief

Goal: enough information to ground every later decision (style, grid, metaphor, kit). The best brief is a short one.

## Core questions (pick the ones not yet answered)

| Topic | Ask | Why it matters |
|---|---|---|
| Function | Does the icon stand for an *action*, an *object*, a *state* or a *brand*? | Action/object → favour convention; brand → favour distinctiveness |
| Placement | Toolbar, tab bar, button, menu, launcher, store, favicon, notification, marketing? | Decides the smallest size, preset, kit |
| Size | What is the smallest size in px? (UI 16–24, favicon 16, launcher 48dp, notification 24dp) | Maximum level of detail |
| Context | Light background, dark, or both? Brand colour? Next to text or standing alone? | Colour, contrast, aria-label |
| Existing set | Which icon set does the product use (Lucide, Material, custom)? Any sample files? | If there is one, it is the law: match its grid/stroke |
| Feeling | 3 adjectives (e.g. friendly, precise, premium) | Turned into stroke/angles/rounding/colour |
| Scope | 1 icon, a set (how many), app icon, favicon? Platforms: iOS/Android/web/desktop? | Kit targets |
| Display name | App/website name (for the PWA manifest and the label under the launcher icon) | Web/app kit |
| Constraints | Deadline, things to avoid, competitors, copyright | |

## Default: run straight through (do not stop to ask first)

Stage 1 exists to produce **3 concepts + `board.png`** quickly so the user can choose first, so **do not stop at Phase 1 to ask**.
Read the request and fill in what you know; for anything missing, make a sensible default assumption, record it under `Assumptions` in `01-brief.md`, then run straight to Phase 6 (repeat these assumptions in the checkpoint message so the user can confirm them at the same time):

> 1. Placement & size: *(default: UI 24 px, light + dark background)*
> 2. Icon set / style: *(default: outline style, 2px, rounded, Lucide-like)*
> 3. Three feeling adjectives: *(default: clear, friendly, modern)*
> 4. Kit platforms: *(default: SVG + PNG; for an app icon, iOS/Android/web)*

Ask first (at most 4 questions in one message) only if the request is so vague that you cannot guess what the icon represents.

## From adjectives to shape decisions

| Adjective | Stroke / shape | Corners | Colour / material |
|---|---|---|---|
| Friendly, fun | thicker stroke (2–2.5), circles, chubby proportions | large radius, round caps | warm colours, duotone |
| Precise, technical | thin stroke (1.5), straight geometry, 45/90 angles | small radius or square, butt caps | monochrome, high contrast |
| Premium, refined | thin stroke, lots of breathing room, few details | medium radius, consistent | neutral, one accent |
| Strong, energetic | solid, diagonals, sharp points | square/sharp | saturated colours, strong gradient |
| Nostalgic, gaming | pixel, blocky shapes | no rounding | limited palette |
| Natural, handmade | slightly uneven lines, hand-drawn | soft | earth, paper |

## Template `01-brief.md`

```markdown
# Brief — <icon/project name>
- Job type: UI icon | Icon set (n icons) | App icon | Favicon | Color icon
- Represents: <action/object/state/brand> — "<one sentence>"
- Placement & smallest size: <toolbar 24 px…>; background: <light/dark/both>
- Existing set / target style: <Lucide outline 24/2 | free>  → preset: <ui24…>
- Adjectives: <a>, <b>, <c>  → shape consequences: <stroke, corners, colour>
- Colour: <currentColor | brand #…>
- Platforms / kit: <svg, png, web, ios, android, macos, windows, ui sprite>
- Constraints / avoid: <…>
- Assumptions (not yet confirmed): <…>
```
