#!/usr/bin/env python3
"""Export the full delivery kit from approved master SVG(s).

  # app icon / favicon from one glyph on a coloured tile
  export_kit.py glyph.svg --name wayfinder --tile "#2F6BFF" --out kit --zip
  # gradient tile, simplified drawing for <=32 px
  export_kit.py glyph.svg --small glyph-16.svg --tile "#7B5CFF,#2FD5FF" --out kit
  # master already is the full artwork (its own background)
  export_kit.py app-art.svg --out kit
  # effect art (PNG from shade.py on the same glyph) at >= 64 px, flat drawing below; a PNG made with --bg fills the icon
  export_kit.py glyph.svg --shaded shaded/glyph-chrome.png --tile "#101828" --out kit
  # UI icon set
  export_kit.py icons/*.svg --targets ui,png --out kit --prefix ic-

Targets (--targets, comma list). Default: one file -> svg,png,web,ios,android,macos,windows,formats; many files -> ui.
  svg      clean master, currentColor / black / white / editable (Figma & Inkscape), tile SVGs, small version
  png      transparent PNGs at --sizes (default 16,20,24,32,48,64,128,256,512,1024)
  ui       sprite.svg (<symbol>s), cleaned currentColor SVGs, editable/<name>.svg (Figma/Inkscape), PNG 16-48 @1x-3x, icons.json
  web      favicon.ico (16/32/48), favicon.svg, favicon-16/32.png, apple-touch-icon.png (180, opaque),
           icon-192/512.png, icon-maskable-512.png, site.webmanifest, head.html
  ios      AppIcon.appiconset/AppIcon-1024.png (opaque, no alpha) + Contents.json
  android  mipmap-*/ic_launcher(.png|_round.png), adaptive foreground/background/monochrome layers,
           mipmap-anydpi-v26 xml, play-store-512.png
  macos    AppIcon.iconset/*.png (824/1024 rounded art) + AppIcon.icns
  windows  app.ico (16-256)
  formats  jpg, webp, pdf, tiff of the 1024 master
With --shaded, also shaded/<name>-64..1024.png (transparent). SVGs, tinted and monochrome layers stay flat.
Always writes README.md (contents + snippets) and preview.html. --zip also writes <out>.zip.
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import iconkit as K  # noqa: E402
from PIL import Image, ImageChops  # noqa: E402

APP_TARGETS = "svg,png,web,ios,android,macos,windows,formats"
DENS = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}


def tile_svg(glyph, fill, shape="square", scale=0.62, glyph_color=None, size=1024):
    defs_items, bg = [], ""
    if fill:
        cols = [c.strip() for c in fill.split(",")]
        paint = cols[0]
        if len(cols) > 1:
            stops = "".join(f'<stop offset="{i / (len(cols) - 1):g}" stop-color="{c}"/>' for i, c in enumerate(cols))
            defs_items.append(f'<linearGradient id="kitbg" x1="0" y1="0" x2="1" y2="1">{stops}</linearGradient>')
            paint = "url(#kitbg)"
        rx = {"square": 0, "squircle": size * 0.2237, "circle": size / 2}.get(shape, 0)
        bg = f'<rect id="background" width="{size}" height="{size}" rx="{rx:g}" fill="{paint}"/>'
    if glyph is None:
        defs = f'<defs>{"".join(defs_items)}</defs>' if defs_items else ""
        return f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">{defs}{bg}</svg>'
    if glyph_color and "currentColor" not in glyph and len(K.analyze(glyph).get("colors", [])) <= 1:
        glyph = K.recolor(glyph, glyph_color)
    gs = size * scale
    off = (size - gs) / 2
    g_defs, g_body = K.to_group(glyph, off, off, gs, gs, glyph_color, group_id="glyph")
    if g_defs:
        defs_items.append(g_defs)
    defs = f'<defs>{"".join(defs_items)}</defs>' if defs_items else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">{defs}{bg}{g_body}</svg>'


class Kit:
    def __init__(self, a):
        self.a = a
        self.glyph = K.load(a.svgs[0])
        self.small = K.load(a.small) if a.small else None
        self.out = a.out
        self.files = []
        self.notes = []
        self.pad, self.full = 0.0, False  # effect art: margin around the glyph box, finished picture with background
        self.shaded = self.load_shaded(a.shaded) if a.shaded else None
        st = K.ink_stats(self.glyph, 96)
        bb, vb = st.get("bbox", [0, 0, 1, 1]), K.viewbox(self.glyph)
        self.ink = max((bb[2] - bb[0]) / vb[2], (bb[3] - bb[1]) / vb[3], 0.2)  # ink extent as share of the glyph box
        if not a.app_name and any(t in a.targets for t in ("web",)):
            self.notes.append(f'Web manifest name is "{a.name}" (from the file name). Re-run with --app-name "Real Name".')

    def load_shaded(self, path):
        im = Image.open(path)
        try:
            meta = json.loads(im.info.get("iconfx", "null"))  # written by shade.py
        except ValueError:
            meta = None
        im = im.convert("RGBA")
        if im.width != im.height:
            sys.exit(f"--shaded {path}: must be square, as written by shade.py.")
        if im.width < 1024:
            self.notes.append(f"Effect art is only {im.width} px, larger outputs are upscaled. Re-run shade.py with --size 1024.")
        if meta:  # effects may change the outline on purpose, so compare the source drawing instead
            self.pad, self.full = float(meta["pad"]), bool(meta["full"])
            same = meta["src"] == hashlib.sha1(K.load(self.glyph).encode()).hexdigest()[:16]
        else:  # the material must sit on the same silhouette, else small (flat) and large (shaded) sizes differ in shape
            x, y = (i.getchannel("A").resize((256, 256), Image.LANCZOS).point(lambda v: 255 if v > 64 else 0)
                    for i in (im, K.render(self.glyph, 256)))
            both, either = (f(x, y).histogram()[255] for f in (ImageChops.darker, ImageChops.lighter))
            same = both >= 0.9 * either
        if not same:
            sys.exit(f"--shaded {path} was not made from {self.a.svgs[0]} as it is now. Re-run shade.py on this SVG.")
        self.notes.append(f"Effect art is used from {self.a.shaded_min} px up; smaller sizes, SVGs, tinted and monochrome icons use the flat drawing.")
        if self.full and not self.a.tile:
            self.notes.append("Effect art has its own background but sizes below that are a bare glyph. Pass --tile with a matching colour.")
        return im

    # ---- art selection
    def g(self, s):
        return self.small if (self.small and s <= 32) else self.glyph

    def scale_for(self, kind):
        """Share of the canvas taken by the glyph's own viewBox."""
        a, tiled = self.a, self.a.tile or self.full
        if kind == "full" or (kind == "glyph" and self.full):
            return a.glyph_scale if tiled else 1 / (1 + 2 * self.pad)
        if kind == "maskable":  # content inside the 80% safe circle
            return min(a.glyph_scale, 0.56 / self.ink) if tiled else 0.72
        if kind == "fg":  # ink sized to ~50dp of 108 so it stays inside the 66dp safe circle under every mask
            return min(0.75, 0.46 / self.ink) if tiled else 0.6
        return 1 / (1 + 2 * self.pad)

    def shaded_on(self, s, scale, fill=None):
        """Effect art centred on a tile fill (or on transparency); scale is the size of the glyph box, margins may be cropped."""
        im = K.render(tile_svg(None, fill), s) if fill else Image.new("RGBA", (s, s), (0, 0, 0, 0))
        w = max(1, round(s * scale * (1 + 2 * self.pad)))
        if self.full and w < s:  # a picture must cover the icon, even if the glyph ends up larger than asked
            if w < s * .9:
                note = "On some platforms the glyph is larger than the safe area. Re-run shade.py with --pad 0.5 to give the picture more margin."
                self.notes += [] if note in self.notes else [note]
            w = s
        art = self.shaded if w == self.shaded.width else self.shaded.resize((w, w), Image.LANCZOS)
        layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        layer.paste(art, ((s - w) // 2, (s - w) // 2))
        im.alpha_composite(layer)
        return im

    def svg_for(self, kind, s):
        a, g = self.a, self.g(s)
        if kind == "glyph":
            return g
        if kind == "full":
            return tile_svg(g, a.tile, "square", a.glyph_scale, a.glyph_color) if a.tile else g
        if kind == "maskable":
            return tile_svg(g, a.tile or a.bg, "square", self.scale_for(kind), a.glyph_color if a.tile else None)
        if kind == "fg":  # android adaptive foreground, 108dp canvas, 66dp safe circle
            return tile_svg(g, None, scale=self.scale_for(kind), glyph_color=a.glyph_color if a.tile else None)
        if kind == "bgl":
            return tile_svg(None, a.tile or a.bg, "square")
        raise ValueError(kind)

    def img(self, kind, s, mask=None, opaque=False, inset=1.0):
        inner = max(1, round(s * inset))
        use = self.shaded and s >= self.a.shaded_min
        if use and self.full and kind == "fg":  # the whole picture is the android background layer
            im = Image.new("RGBA", (inner, inner), (0, 0, 0, 0))
        elif use and self.full and kind == "bgl":
            im = self.shaded_on(inner, self.scale_for("fg"))
        elif use and kind != "bgl":
            fill = {"full": self.a.tile, "maskable": self.a.tile or self.a.bg}.get(kind)
            im = self.shaded_on(inner, self.scale_for(kind), fill)
        else:
            im = K.render(self.svg_for(kind, inner), inner, color=self.a.color)
        if mask:
            m = Image.new("RGBA", (inner, inner), (0, 0, 0, 0))
            m.paste(im, mask=K.rounded_mask(inner, shape=mask))
            im = m
        if inner != s:
            c = Image.new("RGBA", (s, s), (0, 0, 0, 0))
            c.alpha_composite(im, ((s - inner) // 2, (s - inner) // 2))
            im = c
        if opaque:
            flat = Image.new("RGB", (s, s), K.rgba((self.a.tile or self.a.bg).split(",")[0])[:3])
            flat.paste(im, mask=im.getchannel("A"))
            return flat
        return im

    def rounded(self, s):
        """Masked tile where the platform does not mask for us (android legacy, windows, web 'any')."""
        return self.img("full", s, mask=self.a.shape if (self.a.tile or self.a.mask_master or self.full) else None)

    def save(self, im, rel, **kw):
        p = os.path.join(self.out, rel)
        K.save_image(im, p, **kw)
        self.files.append(rel)

    def write(self, rel, text):
        p = os.path.join(self.out, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8") as f:
            f.write(text)
        self.files.append(rel)

    # ---- targets
    def t_shaded(self):
        for s in (64, 128, 256, 512, 1024):
            self.save(self.shaded.resize((s, s), Image.LANCZOS), f"shaded/{self.a.name}-{s}.png")

    def t_svg(self):
        n, a = self.a.name, self.a
        clean = K.clean(self.glyph)
        self.write(f"svg/{n}.svg", clean)
        self.write(f"svg/{n}-editable.svg", K.editable(self.glyph, color=a.color))
        if len(K.analyze(clean).get("colors", [])) <= 1:
            cc = clean if "currentColor" in clean else K.recolor(clean, "currentColor")
            self.write(f"svg/{n}-currentColor.svg", cc)
        self.write(f"svg/{n}-black.svg", K.recolor(clean, "#000000"))
        self.write(f"svg/{n}-white.svg", K.recolor(clean, "#FFFFFF"))
        if self.small:
            self.write(f"svg/{n}-small.svg", K.clean(self.small))
            self.write(f"svg/{n}-small-editable.svg", K.editable(self.small, color=a.color))
        if a.tile:
            self.write(f"svg/{n}-tile.svg", K.editable(tile_svg(self.glyph, a.tile, "square", a.glyph_scale, a.glyph_color), color=a.glyph_color))
            self.write(f"svg/{n}-tile-{a.shape}.svg", K.editable(tile_svg(self.glyph, a.tile, a.shape, a.glyph_scale, a.glyph_color), color=a.glyph_color))

    def t_png(self):
        kind = "full" if self.a.tile else "glyph"
        for s in [int(x) for x in self.a.sizes.split(",")]:
            self.save(self.img(kind, s), f"png/{self.a.name}-{s}.png")

    def t_ui(self):
        a = self.a
        symbols, meta = [], []
        for p in a.svgs:
            stem = os.path.splitext(os.path.basename(p))[0]
            raw = K.load(p)
            self.write(f"ui/editable/{stem}.svg", K.editable(raw, color=a.color))
            svg = K.clean(raw)
            if "currentColor" not in svg and len(K.analyze(svg).get("colors", [])) <= 1:
                svg = K.recolor(svg, "currentColor")
            self.write(f"ui/svg/{stem}.svg", svg)
            vb = " ".join(f"{v:g}" for v in K.viewbox(svg))
            root = svg[:svg.index(">") + 1]
            attrs = " ".join(f'{k}="{v}"' for k, v in
                             [(k, re.search(rf'\s{k}="([^"]*)"', root).group(1)) for k in
                              ("fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin")
                              if re.search(rf'\s{k}="([^"]*)"', root)])
            inner = svg[svg.index(">") + 1:svg.rindex("</svg>")]
            symbols.append(f'<symbol id="{a.prefix}{stem}" viewBox="{vb}"><g {attrs}>{inner}</g></symbol>')
            meta.append(dict(name=stem, id=a.prefix + stem, file=f"svg/{stem}.svg", editable=f"editable/{stem}.svg", viewBox=vb))
            for s in (16, 20, 24, 32, 48):
                for k in (1, 2, 3):
                    self.save(K.render(svg, s * k, color=a.color), f"ui/png/{stem}/{stem}-{s}" + (f"@{k}x" if k > 1 else "") + ".png")
        self.write("ui/sprite.svg", '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">' + "".join(symbols) + "</svg>\n")
        self.write("ui/icons.json", json.dumps(meta, indent=1))

    def t_web(self):
        a = self.a
        fav = [self.rounded(s) for s in (16, 32, 48)]
        self.save(fav[-1], "web/favicon.ico", sizes=[16, 32, 48], extra=fav[:-1])
        fsvg = tile_svg(self.g(32), a.tile, a.shape, a.glyph_scale, a.glyph_color) if a.tile else self.g(32)
        self.write("web/favicon.svg", K.clean(fsvg))
        self.save(fav[0], "web/favicon-16x16.png")
        self.save(fav[1], "web/favicon-32x32.png")
        self.save(self.img("full", 180, opaque=True), "web/apple-touch-icon.png")
        self.save(self.rounded(192), "web/icon-192.png")
        self.save(self.rounded(512), "web/icon-512.png")
        self.save(self.img("maskable", 512, opaque=True), "web/icon-maskable-512.png")
        theme = (a.tile or a.bg).split(",")[0]
        self.write("web/site.webmanifest", json.dumps(dict(
            name=a.app_name or a.name, short_name=(a.app_name or a.name)[:12], display="standalone",
            theme_color=theme, background_color=theme, icons=[
                dict(src="icon-192.png", sizes="192x192", type="image/png"),
                dict(src="icon-512.png", sizes="512x512", type="image/png"),
                dict(src="icon-maskable-512.png", sizes="512x512", type="image/png", purpose="maskable")]), indent=1))
        self.write("web/head.html", f"""<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="{theme}">
""")

    def t_ios(self):
        if not (self.a.tile or self.a.full_bleed or self.full):
            self.notes.append("iOS: master was flattened on --bg; iOS needs an opaque full-bleed square. Pass --tile if the master is a bare glyph.")
        self.save(self.img("full", 1024, opaque=True), "ios/AppIcon.appiconset/AppIcon-1024.png")
        images = [dict(filename="AppIcon-1024.png", idiom="universal", platform="ios", size="1024x1024")]
        if self.a.tile:  # iOS 18 dark + tinted appearances: glyph on transparent background
            sc = self.a.glyph_scale
            dark = tile_svg(self.glyph, None, scale=sc, glyph_color=self.a.dark_glyph or self.a.tile.split(",")[-1])
            tint = K.recolor(tile_svg(self.glyph, None, scale=sc, glyph_color="#FFFFFF"), "#FFFFFF")
            for nm, svg, val in (("Dark", dark, "dark"), ("Tinted", tint, "tinted")):
                im = self.shaded_on(1024, sc) if self.shaded and nm == "Dark" else K.render(svg, 1024)
                self.save(im, f"ios/AppIcon.appiconset/AppIcon-{nm}-1024.png")
                images.append(dict(appearances=[dict(appearance="luminosity", value=val)], filename=f"AppIcon-{nm}-1024.png",
                                   idiom="universal", platform="ios", size="1024x1024"))
        self.write("ios/AppIcon.appiconset/Contents.json", json.dumps(dict(images=images, info=dict(author="xcode", version=1)), indent=2))

    def t_android(self):
        for d, k in DENS.items():
            s48, s108 = round(48 * k), round(108 * k)
            self.save(self.img("full", s48, mask="squircle" if self.a.shape == "squircle" else self.a.shape, inset=44 / 48),
                      f"android/res/mipmap-{d}/ic_launcher.png")
            self.save(self.img("full", s48, mask="circle", inset=44 / 48), f"android/res/mipmap-{d}/ic_launcher_round.png")
            self.save(self.img("fg", s108), f"android/res/mipmap-{d}/ic_launcher_foreground.png")
            self.save(self.img("bgl", s108), f"android/res/mipmap-{d}/ic_launcher_background.png")
            mono = K.recolor(self.svg_for("fg", s108), "#FFFFFF")
            self.save(K.render(mono, s108), f"android/res/mipmap-{d}/ic_launcher_monochrome.png")
        xml = ('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
               '  <background android:drawable="@mipmap/ic_launcher_background"/>\n'
               '  <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n'
               '  <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>\n</adaptive-icon>\n')
        self.write("android/res/mipmap-anydpi-v26/ic_launcher.xml", xml)
        self.write("android/res/mipmap-anydpi-v26/ic_launcher_round.xml", xml)
        self.save(self.img("full", 512, opaque=True), "android/play-store-512.png")

    def t_macos(self):
        names = [(16, "16x16"), (32, "16x16@2x"), (32, "32x32"), (64, "32x32@2x"), (128, "128x128"),
                 (256, "128x128@2x"), (256, "256x256"), (512, "256x256@2x"), (512, "512x512"), (1024, "512x512@2x")]
        cache = {}
        for s, n in names:
            if s not in cache:
                cache[s] = self.img("full", s, mask="squircle", inset=824 / 1024)
            self.save(cache[s], f"macos/AppIcon.iconset/icon_{n}.png")
        self.save(cache[1024], "macos/AppIcon.icns", extra=[cache[s] for s in (16, 32, 64, 128, 256, 512)])

    def t_windows(self):
        ss = [16, 24, 32, 48, 64, 128, 256]
        imgs = [self.rounded(s) for s in ss]
        self.save(imgs[-1], "windows/app.ico", sizes=ss, extra=imgs[:-1])

    def t_formats(self):
        kind = "full" if self.a.tile else "glyph"
        im = self.img(kind, 1024)
        for ext in ("jpg", "webp", "pdf", "tiff"):
            self.save(im, f"formats/{self.a.name}-1024.{ext}")

    # ---- docs
    def docs(self):
        a = self.a
        pngs = [f for f in self.files if f.endswith(".png")]
        cards = "\n".join(
            f'<figure><div class="ck"><img src="{f}" style="max-width:128px;max-height:128px"></div><figcaption>{f}</figcaption></figure>'
            for f in pngs if "/ui/png/" not in "/" + f or f.endswith("-24@2x.png"))
        self.write("preview.html", f"""<!doctype html><meta charset="utf-8"><title>{a.name} icon kit</title>
<style>body{{font:14px system-ui;margin:24px;background:#fafafa;color:#111}}main{{display:flex;flex-wrap:wrap;gap:12px}}
figure{{margin:0;width:170px}}.ck{{height:140px;display:flex;align-items:center;justify-content:center;border-radius:10px;
background:conic-gradient(#eee 25%,#fff 0 50%,#eee 0 75%,#fff 0) 0 0/16px 16px}}figcaption{{font-size:11px;color:#666;word-break:break-all}}
body.dark{{background:#111;color:#eee}}body.dark .ck{{background:#222}}</style>
<h1>{a.name} — icon kit</h1><button onclick="document.body.classList.toggle('dark')">light / dark</button>
<main>{cards}</main>""")
        tree = "\n".join(f"- `{f}`" for f in sorted(self.files) + ["preview.html", "README.md"])
        snippets = []
        if "web/head.html" in self.files:
            snippets.append("### Web\nCopy `web/*` to the site root and paste into `<head>`:\n```html\n"
                            + open(os.path.join(self.out, "web/head.html"), encoding="utf-8").read() + "```")
        if "ui/sprite.svg" in self.files:
            snippets.append(f"### UI sprite\n```html\n<svg width=\"24\" height=\"24\" aria-hidden=\"true\"><use href=\"sprite.svg#{a.prefix}NAME\"/></svg>\n```\n"
                            "Icons use `currentColor`: set colour with CSS `color`. Give meaningful icons an `aria-label`/visible text.")
        if any(f.startswith("ios/") for f in self.files):
            snippets.append("### iOS\nReplace `Assets.xcassets/AppIcon.appiconset` with `ios/AppIcon.appiconset` (single 1024 size, Xcode 14+).")
        if any(f.startswith("android/") for f in self.files):
            snippets.append("### Android\nMerge `android/res` into `app/src/main/res`; manifest: `android:icon=\"@mipmap/ic_launcher\"` "
                            "`android:roundIcon=\"@mipmap/ic_launcher_round\"`. Upload `play-store-512.png` to Play Console.")
        if any(f.startswith("macos/") for f in self.files):
            snippets.append("### macOS\nUse `macos/AppIcon.icns`, or rebuild with `iconutil -c icns macos/AppIcon.iconset`.")
        notes = "\n".join(f"- {n}" for n in self.notes) or "- none"
        self.write("README.md", f"# {a.name} — icon kit\n\nGenerated by icon-design/export_kit.py.\n\n"
                                f"## Notes\n{notes}\n\n## Usage\n" + "\n\n".join(snippets) + f"\n\n## Contents\n{tree}\n")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("svgs", nargs="+")
    ap.add_argument("--name")
    ap.add_argument("--app-name", help="human name for the web manifest")
    ap.add_argument("--out", default="kit")
    ap.add_argument("--targets")
    ap.add_argument("--small", help="simplified SVG used at <= 32 px")
    ap.add_argument("--tile", help='tile colour "#2F6BFF" or gradient "#7B5CFF,#2FD5FF" (glyph is placed on it)')
    ap.add_argument("--shape", default="squircle", choices=["squircle", "circle", "square"], help="mask where the platform does not mask")
    ap.add_argument("--glyph-scale", type=float, default=0.6, help="glyph size on the tile (0-1)")
    ap.add_argument("--glyph-color", default="#FFFFFF", help="glyph colour on the tile (mono glyphs / currentColor)")
    ap.add_argument("--dark-glyph", help="glyph colour for the iOS dark icon (default: last tile colour)")
    ap.add_argument("--color", default="#000000", help="currentColor value for untiled renders")
    ap.add_argument("--bg", default="#FFFFFF", help="background for opaque outputs when there is no tile")
    ap.add_argument("--full-bleed", action="store_true", help="the master already is an opaque full-bleed tile")
    ap.add_argument("--mask-master", action="store_true", help="apply --shape to an untiled master too")
    ap.add_argument("--sizes", default="16,20,24,32,48,64,128,256,512,1024")
    ap.add_argument("--shaded", help="PNG from shade.py for this glyph: effect art used at large raster sizes")
    ap.add_argument("--shaded-min", type=int, default=64, help="smallest px size that uses --shaded (default 64)")
    ap.add_argument("--prefix", default="", help="sprite symbol id prefix (ui)")
    ap.add_argument("--zip", action="store_true")
    a = ap.parse_args()
    a.name = a.name or os.path.splitext(os.path.basename(a.svgs[0]))[0]
    targets = (a.targets or ("ui" if len(a.svgs) > 1 else APP_TARGETS)).split(",")
    a.targets = targets
    if a.shaded and (len(a.svgs) > 1 or a.full_bleed):
        ap.error("--shaded works with one bare glyph (plus --tile), not with several SVGs or --full-bleed")
    if a.shaded:
        targets = targets + ["shaded"]
    kit = Kit(a)
    for t in targets:
        getattr(kit, "t_" + t.strip())()
    kit.docs()
    if a.zip:
        z = shutil.make_archive(a.out.rstrip("/\\"), "zip", a.out)
        print("zip:", z)
    print(f"{len(kit.files)} files in {a.out}")
    for n in kit.notes:
        print("NOTE:", n)


if __name__ == "__main__":
    main()
