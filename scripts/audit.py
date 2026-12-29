#!/usr/bin/env python3
"""Audit icon SVGs: technical hygiene, grid/keyline fit, optical weight vs. the reference library,
and consistency across a set.

  audit.py icon.svg [--preset ui24] [--style outline]
  audit.py concepts/*.svg --set                 compare a family/set for consistency
  audit.py icon.svg --overlay out.png           big render with pixel grid + keylines + ink bbox
  audit.py icon.svg --json

Exit code 1 if any ERROR. Severity: ERROR (will break somewhere), WARN (likely flaw), INFO (check by eye).
"""
import argparse
import json
import os
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import iconkit as K  # noqa: E402
from PIL import ImageDraw  # noqa: E402


def library_norms(style):
    c = K.load_catalog() if style else None
    if not c:
        return None
    rows = [i for i in c["icons"] if i["style"] == style and i.get("coverage")]
    if not rows:
        return None
    cov = [i["coverage"] for i in rows]
    return dict(n=len(rows), cov_med=statistics.median(cov), cov_lo=sorted(cov)[len(cov) // 10],
                cov_hi=sorted(cov)[len(cov) * 9 // 10], blur_med=statistics.median(i["blur"] for i in rows))


def guess_style(a):
    if len(a.get("colors", [])) > 2 or a.get("gradients"):
        return "gradient-color" if a.get("gradients") else "flat-color"
    if a.get("mode") == "stroke":
        return "outline"
    return None  # filled could be solid or filled-outline: let the user say


def audit(path, preset=None, style=None):
    svg = K.load(path)
    a = K.analyze(svg)
    out = []

    def add(sev, msg):
        out.append((sev, msg))

    for e in a["errors"]:
        add("ERROR", e)
    if a["errors"]:
        return a, {}, out
    vb = a["viewBox"]
    P = K.PRESETS.get(preset) if preset else None
    if 'viewBox="' not in svg and "viewBox='" not in svg:
        add("ERROR", "No viewBox: the icon will not scale. Add viewBox and drop fixed width/height.")
    if vb[2] != vb[3]:
        add("WARN", f"Non-square viewBox {vb[2]:g}x{vb[3]:g}: icons sit on square grids.")
    if P and vb[2] != P["grid"]:
        add("WARN", f"Grid {vb[2]:g} differs from preset {preset} ({P['grid']}).")
    for flag, sev, msg in [
        ("has_text", "ERROR", "<text> element: fonts differ per machine. Convert text to paths."),
        ("has_image", "ERROR", "Embedded <image>/raster: not a vector icon."),
        ("has_script", "ERROR", "<script>/<foreignObject>: unsafe and unsupported in icon pipelines."),
        ("external_ref", "ERROR", "External/data href: self-contain the drawing."),
        ("has_filter", "WARN", "<filter> (blur/shadow): renders inconsistently and dies at small sizes."),
        ("has_style_el", "WARN", "<style> block: many pipelines (React Native, sprites, Figma) drop it. Use attributes."),
        ("editor_cruft", "WARN", "Editor metadata (Inkscape/Sketch/Illustrator). Run export_kit (it cleans) or strip it."),
    ]:
        if a.get(flag):
            add(sev, msg)
    if a["transforms"]:
        add("WARN", f"{a['transforms']} transform(s): bake them into coordinates so numbers stay on-grid.")
    if a["styled"]:
        add("INFO", f"{a['styled']} inline style attribute(s): presentation attributes are more portable.")
    if a["long_decimals"] > 3:
        add("INFO", f"{a['long_decimals']} numbers with >3 decimals: round to 0-2 decimals (smaller file, on-grid).")
    if a["n_shapes"] == 0:
        add("ERROR", "No drawable shapes.")
    if a["n_shapes"] > 40:
        add("WARN", f"{a['n_shapes']} shapes: very complex for an icon. Simplify or merge.")

    style = style or guess_style(a)
    is_ui = (P and P["kind"] == "ui") or style in ("outline", "solid", "duotone", "pixel")
    if a["mode"] == "stroke" or a["n_stroked"]:
        if len(a["stroke_widths"]) > 1:
            add("WARN", f"Mixed stroke widths {a['stroke_widths']}: one weight per set (unless deliberate accent).")
        if P and P["stroke"] and a["stroke_widths"] and a["stroke_widths"] != [f"{P['stroke']:g}"]:
            add("WARN", f"Stroke {a['stroke_widths']} vs preset {P['stroke']:g}.")
        if len(a["caps"]) > 1 or len(a["joins"]) > 1:
            add("WARN", f"Mixed caps {a['caps']} / joins {a['joins']}: pick one family.")
        if "currentColor" not in svg and is_ui:
            add("INFO", "UI icon without currentColor: themes/dark mode can't recolour it.")
    if is_ui and style not in ("flat-color", "gradient-color"):
        cols = [c for c in a["colors"] if c not in ("currentcolor",)]
        if len(cols) > 1 and style != "duotone":
            add("WARN", f"{len(cols)} colours in a UI glyph {cols}: UI icons are one colour (state = colour).")
        if a["gradients"]:
            add("WARN", "Gradient in a UI glyph: gets muddy at 16-24 px.")

    st = K.ink_stats(svg, 192)
    if not st.get("bbox"):
        add("ERROR", "Nothing visible renders.")
        return a, st, out
    g = vb[2]
    pad = P["pad"] if P else round(g / 12, 2)  # 2/24 default
    m = st["margins"]
    if min(m) < pad - g / 48:
        add("WARN", f"Ink reaches {min(m):g} from the edge (live-area padding {pad:g}): crowds neighbours, clips in masks.")
    if max(m) > pad + g * 0.2 and is_ui:
        add("INFO", f"Large empty margin ({max(m):g}): may look small next to the set; check optical size.")
    off = st["bbox_center_offset"]
    if max(abs(off[0]), abs(off[1])) > g / 40:
        add("INFO", f"BBox centre offset {off} units: fine if optical centring is intended (e.g. play triangle).")
    norms = library_norms(style)
    if norms:
        if not (norms["cov_lo"] * 0.8 <= st["coverage"] <= norms["cov_hi"] * 1.2):
            add("WARN", f"Optical weight {st['coverage']:.3f} outside library range for '{style}' "
                        f"[{norms['cov_lo']:.3f}-{norms['cov_hi']:.3f}], median {norms['cov_med']:.3f}.")
        if g <= 48 and st["blur"] > norms["blur_med"] * 1.35 and style != "pixel":
            add("INFO", f"Blur {st['blur']:.2f} at native size vs library median {norms['blur_med']:.2f}: "
                        f"snap straight edges/stroke centres to the pixel grid.")
    if style == "pixel" and st["blur"] > 0.05:
        add("WARN", f"Pixel style but {st['blur']:.0%} anti-aliased pixels: use integer rects/coords only.")
    return a, dict(st, style=style, norms=norms), out


def overlay(path, out, preset=None, scale=24):
    svg = K.load(path)
    vb = K.viewbox(svg)
    g = vb[2]
    S = int(min(960, max(480, g * scale if g <= 48 else 960)))
    u = S / g
    im = K.render(svg, S, round(S * vb[3] / vb[2]), bg="#ffffff", color="#111111")
    d = ImageDraw.Draw(im, "RGBA")
    if g <= 64:  # pixel grid
        for i in range(int(g) + 1):
            d.line((i * u, 0, i * u, S), fill=(0, 120, 255, 40))
            d.line((0, i * u, S, i * u), fill=(0, 120, 255, 40))
    pad = (K.PRESETS[preset]["pad"] if preset else g / 12) * u
    d.rectangle((pad, pad, S - pad, S - pad), outline=(229, 72, 77, 200), width=2)       # live area
    d.ellipse((pad, pad, S - pad, S - pad), outline=(255, 160, 0, 170), width=2)         # circle keyline
    q = S * (3 / 24)
    d.rectangle((q, q, S - q, S - q), outline=(0, 170, 90, 150), width=2)              # square keyline (18/24)
    d.rectangle((S * 4 / 24, pad, S * 20 / 24, S - pad), outline=(150, 80, 220, 110))   # portrait 16x20
    d.rectangle((pad, S * 4 / 24, S - pad, S * 20 / 24), outline=(150, 80, 220, 110))   # landscape 20x16
    st = K.ink_stats(svg, 192)
    if st.get("bbox"):
        x0, y0, x1, y1 = (v * u for v in st["bbox"])
        d.rectangle((x0, y0, x1, y1), outline=(0, 120, 255, 220), width=2)
    d.line((S / 2 - 10, S / 2, S / 2 + 10, S / 2), fill=(229, 72, 77, 255))
    d.line((S / 2, S / 2 - 10, S / 2, S / 2 + 10), fill=(229, 72, 77, 255))
    d.text((8, 6), "red=live area  orange=circle  green=square  purple=portrait/landscape  blue=ink bbox",
           fill=(80, 80, 80, 255), font=K.font(13))
    K.save_image(im, out)
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("svgs", nargs="+")
    ap.add_argument("--preset", choices=list(K.PRESETS))
    ap.add_argument("--style", help="outline|solid|duotone|pixel|flat-color|gradient-color|brand-glyph")
    ap.add_argument("--set", action="store_true", help="also check consistency across the files")
    ap.add_argument("--overlay", help="PNG path (single file) or directory (many files)")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    results, worst = {}, 0
    for p in a.svgs:
        an, st, issues = audit(p, a.preset, a.style)
        results[p] = dict(analysis=an, raster=st, issues=issues)
        worst = max([worst] + [2 if s == "ERROR" else 0 for s, _ in issues])
        if a.overlay:
            o = a.overlay if len(a.svgs) == 1 and a.overlay.endswith(".png") else \
                os.path.join(a.overlay, os.path.splitext(os.path.basename(p))[0] + "-overlay.png")
            results[p]["overlay"] = overlay(p, o, a.preset)
    if a.set and len(a.svgs) > 1:
        setnotes = []
        vbs = {tuple(r["analysis"]["viewBox"]) for r in results.values()}
        if len(vbs) > 1:
            setnotes.append(("WARN", f"Different viewBoxes in one set: {sorted(vbs)}"))
        sws = {tuple(r["analysis"].get("stroke_widths", [])) for r in results.values() if r["analysis"].get("n_stroked")}
        if len(sws) > 1:
            setnotes.append(("WARN", f"Different stroke widths across set: {sorted(sws)}"))
        caps = {tuple(r["analysis"].get("caps", [])) for r in results.values() if r["analysis"].get("n_stroked")}
        if len(caps) > 1:
            setnotes.append(("WARN", f"Different caps across set: {sorted(caps)}"))
        covs = {p: r["raster"].get("coverage") for p, r in results.items() if r["raster"].get("coverage")}
        if len(covs) > 2:
            med = statistics.median(covs.values())
            for p, c in covs.items():
                if abs(c - med) / med > 0.35:
                    setnotes.append(("WARN", f"{os.path.basename(p)} optical weight {c:.3f} vs set median {med:.3f}: "
                                             f"looks {'heavier' if c > med else 'lighter'} than siblings."))
        results["_set"] = setnotes
    if a.json:
        print(json.dumps(results, indent=1, default=str))
    else:
        for p, r in results.items():
            if p == "_set":
                print("\n== SET ==")
                for s, m in r or [("OK", "consistent")]:
                    print(f"  {s:5} {m}")
                continue
            an, st = r["analysis"], r["raster"]
            print(f"\n== {p}")
            if st:
                print(f"  grid {an['viewBox'][2]:g}  mode {an.get('mode')}  style {st.get('style')}  shapes {an.get('n_shapes')}  "
                      f"{an['bytes']}B  stroke {an.get('stroke_widths')}  colours {len(an.get('colors', []))}")
                print(f"  coverage {st.get('coverage')}  blur {st.get('blur')}  margins {st.get('margins')}  "
                      f"centre-offset {st.get('bbox_center_offset')}")
                if st.get("norms"):
                    n = st["norms"]
                    print(f"  library '{st['style']}' (n={n['n']}): coverage median {n['cov_med']:.3f}, blur median {n['blur_med']:.2f}")
            for s, m in r["issues"] or [("OK", "no issues found")]:
                print(f"  {s:5} {m}")
            if r.get("overlay"):
                print(f"  overlay -> {r['overlay']}")
    sys.exit(1 if worst >= 2 else 0)


if __name__ == "__main__":
    main()
