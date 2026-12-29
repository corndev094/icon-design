**English** · [Tiếng Việt](README.vi.md)

# icon-design

<p align="center">
  <img src="docs/logo.png" alt="icon-design logo" width="128">
</p>

[Showcase](#showcase) · [Install](#install) · [Requirements](#requirements) · [Try the effects](#try-the-effects) · [License and third-party code](#license-and-third-party-code)

An agent skill that designs icons and logos from brief to delivery kit, and applies visual effects to them. Works with Claude Code, Codex, Antigravity and other agents that support `SKILL.md`.

- **A real design process:** brief → research → 3 SVG concepts → you pick one → refine and audit → export kit (iOS, Android, macOS, Windows, web/PWA, UI sprite).
- **Effects:** 165 effects in 10 groups (colour, light, outline, texture, relief, distortion, print, art, screen, mask). All export PNG; 62 also export editable SVG. Plus drawing recipes for 10 styles such as origami, doodle and collage.
- **Reference library:** 1,000+ sample icons from 13 open-source sets.

**Texture**
![Texture effects](docs/texture.png)
**Shadow and light**
![Shadow and light effects](docs/light.png)
**Art**
![Art effects](docs/art.png)

## Showcase

One music note drawn in 20 icon styles:

![20 icon styles for a music note](docs/showcase-icons.png)

The same idea as 20 logo styles for a sample brand, "Nota":

![20 logo styles for the sample brand Nota](docs/showcase-logos.png)

## Install

```bash
npx skills add corndev094/icon-design
```

The command detects the agents on your machine. To choose them: `-a claude-code codex antigravity`. To install for every project: `-g`.

**Manual install for Claude Code:**

```bash
git clone https://github.com/corndev094/icon-design.git ~/.claude/skills/icon-design
```

**Claude (web, desktop):** zip the folder and upload it under Skills.

```bash
git archive --format=zip --prefix=icon-design/ -o icon-design.zip HEAD
```

Then ask your agent, for example: "Design an app icon for a reading app", "Design a logo for my coffee shop" or "Make a favicon from this SVG". The agent replies in your language.

## Requirements

- Python 3 with Pillow and resvg-py: `pip install pillow resvg-py`
- Chrome, Edge or Chromium, only for effects

## Try the effects

```bash
python scripts/shade.py --list
python scripts/shade.py glyph.svg --group texture --sheet fx.png
python scripts/shade.py glyph.svg --fx "twist,gold-foil,long-shadow" --out-dir shaded
python scripts/shade.py glyph.svg --fx dashed-outline --svg --out-dir shaded
```

Effect list and parameters: [references/09-effects.md](references/09-effects.md). Full process: [SKILL.md](SKILL.md).
After changing the engine in `scripts/fx/`, run `python scripts/test_effects.py`.

## License and third-party code

- This project: [MIT](LICENSE).
- [paper.js](http://paperjs.org) 0.17.1 and [p5.brush](https://github.com/acamposuribe/p5.brush) 3.3.2, MIT, in `scripts/fx/vendor/`.
- Sample icons in `assets/library/` keep the licence of each set: see [LICENSES.md](assets/library/LICENSES.md) and the full texts in `assets/library/licenses/`. Brand logos belong to their owners. The samples are for reference only.
