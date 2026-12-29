#!/usr/bin/env python3
"""Write a clean starter SVG for a preset (correct viewBox, stroke defaults, live-area comment).

  scaffold.py --list
  scaffold.py --preset ui24 --out concepts/a-lantern.svg
  scaffold.py --preset app1024 --out concepts/app.svg --tile "#2F6BFF"
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import iconkit as K  # noqa: E402


def starter(preset, tile=None):
    P = K.PRESETS[preset]
    g, sw, pad = P["grid"], P["stroke"], P["pad"]
    head = f'<!-- {preset}: {P["desc"]}. Live area {pad:g}..{g - pad:g}. Delete this comment when done. -->\n'
    if preset == "pixel16":
        return head + (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {g} {g}" fill="currentColor" shape-rendering="crispEdges">\n'
                       f'  <rect x="{pad}" y="{pad}" width="2" height="2"/>\n</svg>\n')
    if sw:
        extra = (f'  <path d="M{pad + 2} {g - pad - 2}h{g - 2 * pad - 4}" fill="currentColor" stroke="none" opacity=".2"/>\n'
                 if preset == "duotone24" else "")
        return head + (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {g} {g}" fill="none" stroke="currentColor" '
                       f'stroke-width="{sw:g}" stroke-linecap="round" stroke-linejoin="round">\n{extra}'
                       f'  <circle cx="{g / 2:g}" cy="{g / 2:g}" r="{g / 2 - pad - sw / 2:g}"/>\n</svg>\n')
    if P["kind"] == "app":
        bg = f'  <rect width="{g}" height="{g}" fill="{tile or "#2F6BFF"}"/>\n' if preset != "adaptive108" else ""
        return head + (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {g} {g}">\n{bg}'
                       f'  <circle cx="{g / 2:g}" cy="{g / 2:g}" r="{g / 2 - pad:g}" fill="#ffffff"/>\n</svg>\n')
    return head + (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {g} {g}" fill="currentColor">\n'
                   f'  <circle cx="{g / 2:g}" cy="{g / 2:g}" r="{g / 2 - pad:g}"/>\n</svg>\n')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--preset", choices=list(K.PRESETS))
    ap.add_argument("--out")
    ap.add_argument("--tile")
    ap.add_argument("--list", action="store_true")
    a = ap.parse_args()
    if a.list or not a.preset:
        for k, v in K.PRESETS.items():
            print(f"{k:12} grid {v['grid']:<5} stroke {v['stroke']:<4} pad {v['pad']:<4} {v['desc']}")
        return
    s = starter(a.preset, a.tile)
    if a.out:
        os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
        with open(a.out, "w", encoding="utf-8") as f:
            f.write(s)
        print("wrote", a.out)
    else:
        print(s)


if __name__ == "__main__":
    main()
