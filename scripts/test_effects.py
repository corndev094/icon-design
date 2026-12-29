#!/usr/bin/env python3
"""Self-check of the effect engine: every effect on three kinds of glyph, SVG output, seeds, catalogue.

  test_effects.py                 everything (needs Chrome)
  test_effects.py --glyph solid   one glyph: solid, line, color
"""
import argparse
import collections
import os
import sys
import xml.etree.ElementTree as ET

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import iconkit as K  # noqa: E402
import shade  # noqa: E402
from PIL import Image, ImageChops, ImageStat  # noqa: E402

X = 'xmlns="http://www.w3.org/2000/svg" viewBox='
GLYPHS = {
    "solid": f'<svg {X}"0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="M12 2a7.5 7.5 0 0 0-7.5 7.5C4.500 15 12 22 12 22s7.500-7 7.500-12.500A7.500 7.500 0 0 0 12 2zm0 4.500a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/></svg>',
    "line": f'<svg {X}"0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="2.500"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.500" r="1"/></svg>',
    "color": f'<svg {X}"0 0 48 48"><circle cx="24" cy="24" r="20" fill="#FFB02E"/><path fill="#E0315C" d="M24 9l4.500 10 10.500 1-8 7.500 2.500 11L24 33l-9.500 5.500 2.500-11-8-7.500 10.500-1z"/><circle cx="24" cy="25" r="4.500" fill="#2F6BFF"/></svg>',
}
COUNTS = dict(color=16, light=17, outline=12, texture=35, relief=10, distort=20, print=16, art=25, screen=14, mask=10)
BANNED = {"filter", "image", "pattern", "text", "foreignObject", "script", "style"}


def grey(im):
    return Image.alpha_composite(Image.new("RGBA", im.size, "#808080"), im.convert("RGBA")).convert("RGB")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--glyph", choices=list(GLYPHS))
    ap.add_argument("--browser")
    a = ap.parse_args()
    bad = []

    listed = {i: e for i, e in shade.CATALOG.items() if e["group"] != "material"}
    counts = collections.Counter(e["group"] for e in listed.values())
    if counts != COUNTS:
        bad.append(f"catalogue counts {dict(counts)}")
    with open(os.path.join(shade.FX_DIR, "..", "..", "references", "styles.md"), encoding="utf-8") as f:
        styles = f.read()
    bad += [f"{i}: no recipe in styles.md" for i, e in listed.items() if e.get("recipe") and f"`{i}`" not in styles]

    ids = [i for i, e in shade.CATALOG.items() if not e.get("recipe")]
    for g in [a.glyph] if a.glyph else GLYPHS:
        svg = GLYPHS[g]
        jobs = [shade.make_job(svg, i, 128, svg_out=True) for i in ids]
        vectors = 0
        for i, j, (im, vec, _) in zip(ids, jobs, shade.render_all(jobs, a.browser, workers=5)):
            w = round(128 / (1 + 2 * j["pad"]))
            flat = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
            flat.paste(K.render(svg.replace("currentColor", shade.GLYPH), w), ((128 - w) // 2,) * 2)
            if ImageStat.Stat(im.getchannel("A")).mean[0] < 4:
                bad.append(f"{g}/{i}: empty image")
            if max(ImageStat.Stat(ImageChops.difference(grey(im), grey(flat))).mean) < 0.4:
                bad.append(f"{g}/{i}: looks the same as the flat glyph")
            e = shade.CATALOG[i]
            if e.get("svg") or e["engine"] == "vec":
                if not vec:
                    bad.append(f"{g}/{i}: SVG promised but missing")
                    continue
                vectors += 1
                tags = {n.tag.split("}")[-1] for n in ET.fromstring(vec).iter()}
                if tags & BANNED:
                    bad.append(f"{g}/{i}: SVG uses {', '.join(tags & BANNED)}")
                if ImageStat.Stat(K.render(vec, 128).getchannel("A")).mean[0] < 2:
                    bad.append(f"{g}/{i}: SVG renders empty")
        print(f"{g}: {len(ids)} effects, {vectors} with SVG")

    rnd = [i for i in ids if shade.CATALOG[i]["engine"] == "js"] + ["grunge", "digital-noise", "rough-outline", "stippling"]
    one, two = ([im.tobytes() for im, _, _ in shade.render_all([shade.make_job(GLYPHS["solid"], i, 128, seed=3) for i in order], a.browser)]
                for order in (rnd, rnd[::-1]))
    bad += [f"{i}: same seed, different image" for i, x, y in zip(rnd, one, two[::-1]) if x != y]
    print(f"seed: {len(rnd)} effects")

    print("\n".join("FAIL " + b for b in bad) or "OK")
    sys.exit(bool(bad))


if __name__ == "__main__":
    main()
