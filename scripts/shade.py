#!/usr/bin/env python3
"""Apply visual effects to an approved SVG glyph (165 effects: colour, light, outline, texture, relief, distortion,
print, art, screen, transparency). Output: PNG with alpha, plus an editable SVG where the effect can be vector.

  shade.py --list [--group texture]                                     effects, default colours, SVG support
  shade.py glyph.svg --group light --sheet renders/fx-light.png         compare a whole group in one image
  shade.py glyph.svg --fx gold-foil --out-dir shaded                    -> shaded/glyph-gold-foil.png (1024)
  shade.py glyph.svg --fx "twist,gold-foil,long-shadow" --out-dir shaded stack effects
  shade.py glyph.svg --fx dashed-outline --svg --out-dir shaded         also shaded/glyph-dashed-outline-fx.svg
  shade.py glyph.svg --fx long-shadow --set length=.8 --set angle=30 --colors "#102A43" --out-dir shaded
  shade.py glyph.svg --fx crt --bg "#0A0C12" --out-dir shaded           finished picture on a background
  shade.py glyph.svg --fx clipping-mask --image photo.jpg --out-dir shaded

Stacked effects run in this order whatever order you type: distort, surface, outside, mask, background, post.
--keep-order runs them as typed. Pass the bare glyph, not a tile. The engine is web code in fx/ (WebGL2, paper.js,
p5.brush) run by a Chromium-family browser (Chrome, Edge, Chromium or Playwright's): --browser or ICON_BROWSER.
"""
import argparse
import base64
import glob
import hashlib
import io
import json
import mimetypes
import os
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import iconkit as K  # noqa: E402
from PIL import Image, ImageColor, ImageDraw, PngImagePlugin  # noqa: E402

FX_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fx")
STAGES = ["warp", "surface", "outside", "mask", "post"]
GLYPH = "#2F6BFF"  # currentColor stand-in: many effects need a colour to work on


def fx_file(name):
    with open(os.path.join(FX_DIR, name), encoding="utf-8") as f:
        return f.read()


CATALOG = json.loads(fx_file("catalog.json"))


def find_browser(explicit=None):
    explicit = explicit or os.environ.get("ICON_BROWSER")
    if explicit:
        path = shutil.which(explicit) or explicit
        if not os.path.isfile(path):
            sys.exit(f"Browser not found: {explicit}")
        return path
    home = os.path.expanduser("~")
    roots = [os.environ.get("PLAYWRIGHT_BROWSERS_PATH", ""), f"{home}/Library/Caches/ms-playwright",
             f"{home}/.cache/ms-playwright", os.path.join(os.environ.get("LOCALAPPDATA", home), "ms-playwright")]
    hits = []
    for r in filter(None, roots):
        for exe in ("chrome-headless-shell", "chrome-headless-shell.exe", "headless_shell", "headless_shell.exe"):
            hits += glob.glob(os.path.join(r, "chromium_headless_shell-*", "*", exe))
    if hits:
        return max(hits, key=lambda h: int(re.search(r"shell-(\d+)", h).group(1)))
    fixed = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium",
             "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"]
    for env in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"):
        if os.environ.get(env):
            fixed += [os.path.join(os.environ[env], "Google", "Chrome", "Application", "chrome.exe"),
                      os.path.join(os.environ[env], "Microsoft", "Edge", "Application", "msedge.exe")]
    for f in fixed:
        if os.path.isfile(f):
            return f
    for n in ("google-chrome", "chromium", "chromium-browser", "microsoft-edge", "chrome"):
        if shutil.which(n):
            return shutil.which(n)
    sys.exit("No Chromium-family browser found. Install Chrome, or: npx playwright install chromium-headless-shell\n"
             "Or point to one with --browser / ICON_BROWSER.")


def parse_colors(text):
    cols = [c.strip() for c in (text or "").split(",") if c.strip()]
    return [[v / 255 for v in ImageColor.getrgb(c)[:3]] for c in cols]


def parse_bg(text):
    """None | colour(s) | image path -> what the engine expects."""
    if not text or text == "none":
        return None
    if os.path.isfile(text):
        return {"image": data_uri(text)}
    for c in text.split(","):
        ImageColor.getrgb(c.strip())
    return {"colors": [c.strip() for c in text.split(",")]}


def data_uri(path):
    with open(path, "rb") as f:
        raw = f.read()
    Image.open(io.BytesIO(raw)).verify()  # only real raster images reach the browser
    return f"data:{mimetypes.guess_type(path)[0] or 'image/png'};base64," + base64.b64encode(raw).decode()


def resolve(text, keep_order=False):
    """'gold-foil,twist' -> ordered effect ids, with readable errors."""
    ids = [re.sub(r"[\s_]+", "-", i.strip().lower()) for i in text.split(",") if i.strip()]
    for i in ids:
        if i not in CATALOG:
            near = [k for k in CATALOG if i in k or k in i] or sorted(CATALOG, key=lambda k: -len(set(k) & set(i)))[:4]
            raise ValueError(f"unknown effect '{i}'. Close: {', '.join(near[:6])}. See --list.")
        if CATALOG[i].get("recipe"):
            raise ValueError(f"'{i}' is a drawing style, not a filter: redraw the glyph with the '{i}' recipe in references/styles.md, then add effects.")
    return ids if keep_order else sorted(ids, key=lambda i: STAGES.index(CATALOG[i]["stage"]))


def make_job(svg, fx, size=1024, colors=None, sets=None, seed=0.0, bg=None, image=None, pad=None, svg_out=False, color=GLYPH, keep_order=False):
    """fx = 'a,b,c'. sets = {'length': .8} for every effect that has it, or {'long-shadow.length': .8} for one."""
    ids = resolve(fx, keep_order)
    first = resolve(fx, True)[0]
    passes = []
    for i in ids:
        e = CATALOG[i]
        own = {k.split(".", 1)[1]: v for k, v in (sets or {}).items() if k.startswith(i + ".")}
        cols = own.pop("colors", None) or (colors if i == first else None) or e["colors"]
        passes.append(dict(id=i, stage=e["stage"], engine=e["engine"], fx=e["fx"], svg=e.get("svg", ""), grow=e.get("grow", False),
                           colors=parse_colors(cols), set={**e.get("set", {}), **own}))
    for k in sets or {}:
        if "." in k and k.split(".", 1)[0] not in ids:
            raise ValueError(f"--set {k}: '{k.split('.', 1)[0]}' is not in --fx")
    if bg is None:
        bg = next((CATALOG[i]["bg"] for i in ids if CATALOG[i].get("bg")), None)
    if pad is None:
        pad = min(.3, max(CATALOG[i].get("spread", 0) for i in ids))
    S = min(4096, max(1024, size * 2)) if size >= 512 else 512  # supersample, then downscale
    text = K.load(svg).replace("currentColor", color)
    buf = io.BytesIO()
    K.render(text, S).save(buf, "PNG")
    return dict(S=S, size=size, pad=pad, vb=K.viewbox(text), seed=seed, svg=text, png="data:image/png;base64," + base64.b64encode(buf.getvalue()).decode(),
                passes=passes, user={k: v for k, v in (sets or {}).items() if "." not in k}, bg=parse_bg(bg), image=data_uri(image) if image else None,
                wantSvg=svg_out, vector=True, src=hashlib.sha1(K.load(svg).encode()).hexdigest()[:16])


def browse(html, browser, timeout):
    """Open one page in headless Chrome and return what it POSTs back (localhost only, random path)."""
    key, box, done = "/" + secrets.token_hex(12), [], threading.Event()

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            ok = self.path == key
            self.send_response(200 if ok else 404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(html if ok else b"")

        def do_POST(self):
            body = self.rfile.read(int(self.headers["Content-Length"]))
            self.send_response(200 if self.path == key else 404)
            self.end_headers()
            if self.path == key:
                box.append(body)
                done.set()

        def log_message(self, *args):
            pass
    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        # software GL: same pixels on every machine, works without a GPU
        cmd = [find_browser(browser), "--headless", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-first-run",
               "--no-default-browser-check", "--remote-debugging-port=0", f"--user-data-dir={os.path.join(tmp, 'profile')}",
               f"http://127.0.0.1:{server.server_port}{key}"]
        with open(os.path.join(tmp, "log"), "w+b") as log:
            proc = subprocess.Popen(cmd, stdout=log, stderr=log)
            try:
                end = time.monotonic() + timeout
                while not done.wait(.2) and proc.poll() is None and time.monotonic() < end:
                    pass
            finally:
                proc.terminate()
                try:
                    proc.wait(10)
                except subprocess.TimeoutExpired:
                    proc.kill()
                server.shutdown()
                server.server_close()
            if not box:
                log.seek(0)
                sys.exit("Effect render failed or timed out: " + log.read().decode("utf-8", "replace")[-600:])
    return box[0]


def run_jobs(jobs, browser=None):
    """Render jobs in one browser page. Returns [(RGBA image, svg text or None, skipped ids)]."""
    paint = any(p["engine"] == "js" for j in jobs for p in j["passes"])
    libs = [fx_file("vendor/paper-core.min.1.js") + fx_file("vendor/paper-core.min.2.js")] + ([fx_file("vendor/brush.js")] if paint else [])
    code = [fx_file(n) for n in ("engine.js", "vector.js", "shaders.js", "paint.js")]
    data = json.dumps(jobs).replace("<", "\\u003c")  # an SVG may contain "</script>"
    html = ('<!doctype html><meta charset="utf-8"><body><script>Math.random = (() => { let a = 7; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();</script>'
            + "".join(f"<script>{c}</script>" for c in libs) + f"<script>const JOBS = {data};\n" + "\n".join(code) + "</script>")
    results = json.loads(browse(html.encode(), browser, 60 + 40 * len(jobs)))
    out = []
    for j, o in zip(jobs, results):
        if "error" in o:
            sys.exit(f"{','.join(p['id'] for p in j['passes'])}: {o['error'].split('    at ')[0]}")
        im = Image.open(io.BytesIO(base64.b64decode(o["png"]))).convert("RGBA")
        im = im.resize((j["size"],) * 2, Image.LANCZOS) if im.width != j["size"] else im
        if j["bg"]:  # a finished picture is opaque, also where an effect such as crt rounds the corners
            back = ImageColor.getrgb((j["bg"].get("colors") or ["#000000"])[0])[:3]
            im = Image.alpha_composite(Image.new("RGBA", im.size, back), im)
        out.append((im, base64.b64decode(o["svg"]).decode() if o.get("svg") else None, o["skipped"]))
    return out


def render_all(jobs, browser=None, chunk=8, workers=3):
    parts = [jobs[i:i + chunk] for i in range(0, len(jobs), chunk)]
    with ThreadPoolExecutor(workers) as ex:
        return [r for part in ex.map(lambda p: run_jobs(p, browser), parts) for r in part]


def save_png(im, path, job):
    """PNG + a note for export_kit.py: which SVG it came from, how much margin was added, whether it has a background."""
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    info = PngImagePlugin.PngInfo()
    info.add_text("iconfx", json.dumps(dict(src=job["src"], pad=job["pad"], full=bool(job["bg"]), fx=[p["id"] for p in job["passes"]])))
    im.save(path, pnginfo=info)


def sheet(items, out, tile, cols=None):
    """Grid of cards: the effect large on the background it suits, then light / dark / tile, and 48 px."""
    big, small, gap, head = 208, 64, 14, 26
    cols = cols or min(6, max(2, round(len(items) ** .5 * 1.25)))
    cw, ch, rows = big + small + 4, big + head, -(-len(items) // cols)
    im = Image.new("RGBA", (gap + cols * (cw + gap), gap + rows * (ch + gap)), (228, 228, 231, 255))
    d = ImageDraw.Draw(im)
    a, b = [ImageColor.getrgb(c.strip())[:3] for c in (tile.split(",") * 2)[:2]]

    def surface(kind, s):
        if kind == "color":
            return Image.composite(Image.new("RGB", (s, s), b), Image.new("RGB", (s, s), a), Image.linear_gradient("L").resize((s, s))).convert("RGBA")
        return Image.new("RGBA", (s, s), "#18181B" if kind == "dark" else "#FAFAFA")

    def place(kind, s, art, k):
        c = surface(kind, s)
        c.alpha_composite(art.resize((k, k), Image.LANCZOS), ((s - k) // 2,) * 2)
        return c
    for i, (name, art, on) in enumerate(items):
        x, y = gap + i % cols * (cw + gap), gap + i // cols * (ch + gap)
        d.text((x, y), f"{i + 1}. {name}", font=K.font(16, True), fill="#111827")
        im.paste(place("light" if on == "any" else on, big, art, big - 20), (x, y + head))
        for j, (kind, k) in enumerate((("light", 56), ("dark", 56), ("color", 48))):
            im.paste(place(kind, small + 5, art, k), (x + big + 4, y + head + j * (small + 5)))
    K.save_image(im, out)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("svg_file", nargs="?", metavar="svg")
    ap.add_argument("--list", action="store_true")
    ap.add_argument("--fx", help="effect, or several stacked with commas")
    ap.add_argument("--group", help="every effect of a group: " + ", ".join(dict.fromkeys(e["group"] for e in CATALOG.values())))
    ap.add_argument("--material", help="chrome, gold, holo, glass, candy, aurora, a comma list (one image each), or all six")
    ap.add_argument("--each", action="store_true", help="with --fx a,b,c: one image per effect instead of stacking")
    ap.add_argument("--out-dir", help="write <stem>-<effect>.png here")
    ap.add_argument("--name", help="file name part for a stack (default: effect names joined with +)")
    ap.add_argument("--svg", action="store_true", help="also write <stem>-<effect>-fx.svg when the effect can be vector")
    ap.add_argument("--sheet", help="write one comparison image")
    ap.add_argument("--sheet-tile", default="#7B5CFF,#2FD5FF", help="tile colour(s) used on --sheet")
    ap.add_argument("--size", type=int, default=1024)
    ap.add_argument("--color", default=GLYPH, help=f"colour of a currentColor glyph (default {GLYPH})")
    ap.add_argument("--colors", help='colours replacing the defaults of the first effect, e.g. "#FF5C8A,#FF9A5C"')
    ap.add_argument("--set", action="append", default=[], metavar="KEY=VALUE", help="effect parameter: length=.8, or long-shadow.length=.8 in a stack")
    ap.add_argument("--bg", help='background: colour, "#a,#b" gradient, image file, or none')
    ap.add_argument("--image", help="picture for clipping-mask and double-exposure")
    ap.add_argument("--pad", type=float, help="extra margin around the glyph, share of its size (default: what the effect needs)")
    ap.add_argument("--keep-order", action="store_true")
    ap.add_argument("--bevel", type=float, help="rounded edge width as share of the canvas (0.02 crisp - 0.12 puffy)")
    ap.add_argument("--relief", type=float, help="depth: 0 flat, 1 round, 2 strong")
    ap.add_argument("--seed", type=float, default=0.0, help="moves reflections, noise and brush strokes")
    ap.add_argument("--browser")
    a = ap.parse_args()
    groups = list(dict.fromkeys(e["group"] for e in CATALOG.values()))
    if a.group and a.group not in groups:
        ap.error(f"unknown group '{a.group}'; choose from {', '.join(groups)}")
    if a.list:
        for i, e in CATALOG.items():
            if not a.group or e["group"] == a.group:
                kind = "recipe" if e.get("recipe") else "png+svg" if e.get("svg") or e["engine"] == "vec" else "png"
                print(f"{e['group']:9} {i:24} {kind:8} {'redraw, see references/styles.md' if e.get('recipe') else e['colors']}")
        return
    if not a.svg_file:
        ap.error("give an SVG (or --list)")
    if not (a.out_dir or a.sheet):
        ap.error("give --out-dir and/or --sheet")
    if not 16 <= a.size <= 2048 or not 0 < (a.bevel or .06) <= 0.5 or not 0 <= (a.pad or 0) <= .5:
        ap.error("--size must be 16-2048, --bevel between 0 and 0.5, --pad between 0 and 0.5")
    if sum(map(bool, (a.fx, a.group, a.material))) > 1:
        ap.error("use one of --fx, --group, --material")
    if a.fx:
        chains = [i for i in a.fx.split(",") if i.strip()] if a.each else [a.fx]
    elif a.group:
        chains = [i for i, e in CATALOG.items() if e["group"] == a.group and not e.get("recipe")]
    else:
        six = ["chrome", "gold", "holo", "glass", "candy", "aurora"]
        chains = six if a.material in (None, "all") else [m.strip() for m in a.material.split(",")]
    sets = {}
    for kv in a.set:
        k, sep, v = kv.partition("=")
        try:
            sets[k.strip()] = v if k.endswith(".colors") else float(v)
        except ValueError:
            ap.error(f"--set {kv}: use KEY=NUMBER")
    sets.update({k: v for k, v in (("bevel", a.bevel), ("relief", a.relief)) if v is not None})
    svg, stem = K.load(a.svg_file), os.path.splitext(os.path.basename(a.svg_file))[0]
    if K.ink_stats(svg)["coverage"] > 0.9:
        print("WARN: the drawing fills its whole canvas, so effects will cover a plain square. Pass the bare glyph without its tile.")
    size = a.size if a.out_dir else min(a.size, 420)  # a sheet alone needs no full-size render
    try:
        jobs = [make_job(svg, c, size, a.colors, sets, a.seed, a.bg, a.image, a.pad, a.svg, a.color, a.keep_order) for c in chains]
    except (ValueError, OSError) as e:
        ap.error(str(e))
    for j in jobs:
        ids = [p["id"] for p in j["passes"]]
        if any(CATALOG[i].get("image") for i in ids) and not a.image:
            print(f"NOTE {','.join(ids)}: no --image, using a built-in scene.")
        if j["bg"] and not a.bg:
            print(f"NOTE {','.join(ids)}: needs a scene, added its default background (--bg to change, --bg none to drop).")
    items = []
    for c, j, (im, vec, skipped) in zip(chains, jobs, render_all(jobs, a.browser)):
        ids = [p["id"] for p in j["passes"]]
        items.append((" + ".join(ids), im, CATALOG[ids[-1]].get("on", "any")))
        if a.out_dir:
            base = os.path.join(a.out_dir, f"{stem}-{a.name if a.name and len(chains) == 1 else '+'.join(ids)}")
            save_png(im, base + ".png", j)
            print(base + ".png")
            if vec:
                with open(base + "-fx.svg", "w", encoding="utf-8") as f:
                    f.write(vec + "\n")
                print(base + "-fx.svg" + (f"  (without {', '.join(skipped)}: PNG only)" if skipped else ""))
            elif a.svg:
                print(f"NOTE {'+'.join(ids)}: no vector version, PNG only.")
    if a.sheet:
        sheet(items, a.sheet, a.sheet_tile)
        print(a.sheet)


if __name__ == "__main__":
    main()
