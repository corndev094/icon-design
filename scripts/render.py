#!/usr/bin/env python3
"""Render SVG icons to raster/document formats.

  render.py a.svg b.svg --out-dir renders --sizes 16,24,32,64,512 --formats png
  render.py icon.svg --out-dir out --sizes 1024 --formats png,jpg,webp,pdf,tiff,bmp,gif
  render.py icon.svg --out-dir out --formats ico,icns            (multi-size containers, one file each)
  render.py icon.svg --out-dir out --sizes 512 --bg "#0B1220" --color "#ffffff" --pad 48

Naming: <stem>-<size>.<ext>; ico/icns -> <stem>.<ext>. --color replaces currentColor.
Formats: png webp jpg/jpeg bmp tiff gif pdf ico icns (+ avif if your Pillow supports it).
After rendering, LOOK at the PNGs with your image-reading tool: drawing SVG is drawing blind.
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import iconkit as K  # noqa: E402

ICO_SIZES = [16, 24, 32, 48, 64, 128, 256]
ICNS_SIZES = [16, 32, 64, 128, 256, 512, 1024]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("svgs", nargs="+")
    ap.add_argument("--out-dir", default="renders")
    ap.add_argument("--sizes", default="512")
    ap.add_argument("--formats", default="png")
    ap.add_argument("--bg", help="background colour (default transparent; jpg/bmp/pdf get white)")
    ap.add_argument("--color", default="#000000", help="value for currentColor")
    ap.add_argument("--pad", type=int, default=0, help="padding in output px")
    ap.add_argument("--small", help="simplified SVG used for sizes <= 32 (ico/icns/png)")
    a = ap.parse_args()
    sizes = [int(s) for s in a.sizes.split(",")]
    fmts = [f.strip().lower().lstrip(".") for f in a.formats.split(",")]
    small = K.load(a.small) if a.small else None
    written = []
    for p in a.svgs:
        svg = K.load(p)
        stem = os.path.splitext(os.path.basename(p))[0]

        def r(s):
            return K.render(small if (small and s <= 32) else svg, s, bg=a.bg, color=a.color, pad=round(a.pad * s / max(sizes)))
        for f in fmts:
            if f in ("ico", "icns"):
                ss = ICO_SIZES if f == "ico" else ICNS_SIZES
                imgs = [r(s) for s in ss]
                out = os.path.join(a.out_dir, f"{stem}.{f}")
                K.save_image(imgs[-1], out, sizes=ss, extra=imgs[:-1])
                written.append(out)
                continue
            for s in sizes:
                out = os.path.join(a.out_dir, f"{stem}-{s}.{f}")
                try:
                    K.save_image(r(s), out)
                except (KeyError, OSError, ValueError) as e:
                    sys.exit(f"cannot write .{f}: {e}")
                written.append(out)
    for w in written:
        print(w)


if __name__ == "__main__":
    main()
