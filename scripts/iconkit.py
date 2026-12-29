#!/usr/bin/env python3
"""Shared helpers for icon-design scripts: presets, SVG analysis, rendering, fonts.

Renderer: resvg-py (`pip install resvg-py`, pure wheel, works on Windows/macOS/Linux),
falls back to cairosvg. Raster I/O via Pillow.
"""
import io
import glob
import json
import math
import os
import re
import sys
import xml.etree.ElementTree as ET

from PIL import Image, ImageColor, ImageDraw, ImageFont

for _s in (sys.stdout, sys.stderr):  # Windows cp1252 consoles crash on Vietnamese text otherwise
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass

SKILL_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB_DIR = os.path.join(SKILL_DIR, "assets", "library")
SVG_NS = "{http://www.w3.org/2000/svg}"

# grid = viewBox size, stroke = default stroke width (0 = filled), pad = live-area inset (grid units)
PRESETS = {
    "ui24":        dict(grid=24, stroke=2,   pad=2,   kind="ui",  desc="Outline UI 24, stroke 2, round caps/joins (Lucide, Feather, Tabler)"),
    "ui24-light":  dict(grid=24, stroke=1.5, pad=2,   kind="ui",  desc="Light outline 24, stroke 1.5 (Heroicons outline, Iconoir, Fluent)"),
    "ui20":        dict(grid=20, stroke=1.5, pad=2,   kind="ui",  desc="Compact UI 20 (Heroicons mini)"),
    "ui16":        dict(grid=16, stroke=1,   pad=1,   kind="ui",  desc="Micro UI 16 (Octicons, Heroicons micro, Bootstrap)"),
    "solid24":     dict(grid=24, stroke=0,   pad=2,   kind="ui",  desc="Solid / glyph 24 (Material filled, Heroicons solid)"),
    "duotone24":   dict(grid=24, stroke=2,   pad=2,   kind="ui",  desc="Duotone 24: outline + fill layer at opacity .2 (Phosphor duotone)"),
    "pixel16":     dict(grid=16, stroke=0,   pad=1,   kind="ui",  desc="Pixel art 16, integer rects, shape-rendering crispEdges (pixelarticons)"),
    "color48":     dict(grid=48, stroke=0,   pad=3,   kind="ui",  desc="Flat colour / illustrative 48 (Fluent Emoji flat style)"),
    "favicon32":   dict(grid=32, stroke=0,   pad=1,   kind="app", desc="Favicon master, simplified for 16/32 px"),
    "app1024":     dict(grid=1024, stroke=0, pad=100, kind="app", desc="App icon master 1024, full-bleed square tile; platform applies the mask"),
    "adaptive108": dict(grid=108, stroke=0,  pad=21,  kind="app", desc="Android adaptive layer 108dp; content inside the 66dp safe circle"),
}


MAX_FILE = 240_000  # bytes: several coding agents reject skills with a file over 256 KiB
_LIB_SVGS = None


def lib_svgs():
    """Lazy-load packed library SVGs from assets/library/svgs-*.json (if present)."""
    global _LIB_SVGS
    if _LIB_SVGS is None:
        _LIB_SVGS = {}
        for p in glob.glob(os.path.join(LIB_DIR, "svgs-*.json")):
            with open(p, encoding="utf-8") as f:
                _LIB_SVGS.update(json.load(f))
    return _LIB_SVGS


def save_lib_svgs(packed):
    """Write {path: svg} as svgs-1.json, svgs-2.json, ... each under MAX_FILE. Returns the files."""
    global _LIB_SVGS
    chunks, size = [[]], 2
    for k, v in packed.items():
        item = json.dumps(k, ensure_ascii=False) + ":" + json.dumps(v, ensure_ascii=False)
        n = len(item.encode("utf-8")) + 1
        if chunks[-1] and size + n > MAX_FILE:
            chunks.append([])
            size = 2
        chunks[-1].append(item)
        size += n
    for p in glob.glob(os.path.join(LIB_DIR, "svgs-*.json")):
        os.remove(p)
    out = []
    for i, c in enumerate(chunks, 1):
        out.append(os.path.join(LIB_DIR, f"svgs-{i}.json"))
        with open(out[-1], "w", encoding="utf-8") as f:
            f.write("{" + ",".join(c) + "}")
    _LIB_SVGS = packed
    return out


# catalog.json stores one compact row per icon; lib, variant, style, concept and path all follow from the id.
CATALOG_FIELDS = ["id", "grid", "mode", "stroke_widths", "caps", "colors", "gradients", "shapes", "bytes",
                  "coverage", "blur", "margins"]


def load_catalog():
    """catalog.json with every icon expanded to a dict, or None if it is missing."""
    p = os.path.join(LIB_DIR, "catalog.json")
    if not os.path.exists(p):
        return None
    with open(p, encoding="utf-8") as f:
        c = json.load(f)
    fields, icons = c.pop("fields"), []
    for row in c["icons"]:
        i = dict(zip(fields, row))
        lib, var, name = i["id"].split("/")
        icons.append(dict(i, lib=lib, variant=var, concept=name.replace("brand-", "brand:"), path=f"svg/{i['id']}.svg",
                          style=c["libraries"].get(lib, {}).get("variants", {}).get(var, {}).get("style", "?")))
    c["icons"] = icons
    return c


def save_catalog(c):
    p = os.path.join(LIB_DIR, "catalog.json")
    dump = lambda o: json.dumps(o, separators=(",", ":"), ensure_ascii=False)  # noqa: E731
    head = {k: v for k, v in c.items() if k != "icons"} | {"fields": CATALOG_FIELDS}
    rows = ",\n".join(dump([i.get(k) for k in CATALOG_FIELDS]) for i in c["icons"])
    with open(p, "w", encoding="utf-8") as f:
        f.write(dump(head)[:-1] + ',"icons":[\n' + rows + "\n]}\n")


def load_lib(rel_path):
    """Load an SVG from assets/library/svg/ on disk or from packed svgs-*.json."""
    rel = rel_path.replace("\\", "/").lstrip("/")
    p = os.path.join(LIB_DIR, rel)
    if os.path.exists(p):
        with open(p, encoding="utf-8") as f:
            return f.read()
    svgs = lib_svgs()
    if rel in svgs:
        return svgs[rel]
    raise FileNotFoundError(p)


# ---------------------------------------------------------------- SVG text helpers
def load(path_or_text):
    if "<svg" in path_or_text:
        return path_or_text
    if os.path.exists(path_or_text):
        with open(path_or_text, encoding="utf-8") as f:
            return f.read()
    rel = os.path.relpath(os.path.abspath(path_or_text), os.path.abspath(LIB_DIR)).replace("\\", "/")
    svgs = lib_svgs()
    if rel in svgs:
        return svgs[rel]
    with open(path_or_text, encoding="utf-8") as f:
        return f.read()


def viewbox(svg):
    m = re.search(r'<svg[^>]*?\sviewBox\s*=\s*["\']([^"\']+)', svg, re.S)
    if m:
        v = [float(x) for x in re.split(r"[\s,]+", m.group(1).strip())]
        if len(v) == 4 and v[2] > 0 and v[3] > 0:
            return v
    w = re.search(r'<svg[^>]*?\swidth\s*=\s*["\']([\d.]+)', svg, re.S)
    h = re.search(r'<svg[^>]*?\sheight\s*=\s*["\']([\d.]+)', svg, re.S)
    return [0, 0, float(w.group(1)) if w else 24.0, float(h.group(1)) if h else 24.0]


def recolor(svg, color):
    """Every non-none fill/stroke colour (and currentColor) -> one colour. Gradients become flat."""
    svg = re.sub(r'(?<![\w-])(fill|stroke|stop-color|color)\s*=\s*"(?!none)[^"]*"', lambda m: f'{m.group(1)}="{color}"', svg)
    svg = re.sub(r'(?<![\w-])(fill|stroke|stop-color)\s*:\s*(?!none)[^;"]+', lambda m: f"{m.group(1)}:{color}", svg)
    # elements with no explicit fill default to black -> give the root a fill
    if not re.search(r'<svg[^>]*\sfill=', svg, re.S):
        svg = re.sub(r"<svg\b", f'<svg fill="{color}"', svg, count=1)
    return svg


ET.register_namespace("", "http://www.w3.org/2000/svg")
ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")


def _strip_cruft(svg):
    svg = re.sub(r"<\?xml[^>]*\?>|<!DOCTYPE[^>]*>|<!--.*?-->", "", svg, flags=re.S)
    svg = re.sub(r"<(metadata|title|desc|sodipodi:namedview)\b.*?</\1>|<sodipodi:namedview[^>]*/>", "", svg, flags=re.S)
    svg = re.sub(r'\s(?:inkscape|sodipodi|sketch|xmlns:(?:inkscape|sodipodi|sketch|serif))(?::[\w-]+)?="[^"]*"', "", svg)
    svg = re.sub(r'\s(?:data-name|serif:id)="[^"]*"', "", svg)
    return svg.strip()


def _ensure_xmlns(svg):
    if "xmlns=" not in svg[:300]:
        return svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"', 1)
    return svg


def clean(svg):
    """Light, safe minify: comments, metadata, editor attributes, whitespace."""
    svg = _ensure_xmlns(_strip_cruft(svg))
    svg = re.sub(r">\s+<", "><", svg).strip()
    return svg + "\n"


def _fmt_num(v):
    return f"{round(v, 4):g}"


def to_group(svg, x, y, w, h, color=None, group_id="glyph"):
    """Convert an SVG document into (defs_items_xml, <g transform="...">) so design tools (Figma/Inkscape) don't choke on nested <svg>."""
    svg = _ensure_xmlns(_strip_cruft(svg))
    if color:
        svg = re.sub(r"currentColor", color, svg, flags=re.I)
    root = ET.fromstring(svg)
    vb = viewbox(svg)
    sx, sy = w / vb[2], h / vb[3]
    tx, ty = x - vb[0] * sx, y - vb[1] * sy
    scale_part = f"scale({_fmt_num(sx)})" if abs(sx - sy) < 1e-6 else f"scale({_fmt_num(sx)} {_fmt_num(sy)})"
    g = ET.Element(f"{SVG_NS}g")
    if group_id:
        g.set("id", group_id)
    g.set("transform", f"translate({_fmt_num(tx)} {_fmt_num(ty)}) {scale_part}")
    for k in _PRES:
        if root.get(k) is not None:
            g.set(k, root.get(k))
    defs_xml = []
    for child in list(root):
        tag = child.tag.replace(SVG_NS, "").split("}")[-1]
        if tag == "defs":
            for dc in list(child):
                defs_xml.append(ET.tostring(dc, encoding="unicode"))
        else:
            g.append(child)
    return "".join(defs_xml), ET.tostring(g, encoding="unicode")


def editable(svg, color="#000000"):
    """Format SVG for vector editors (Figma, Inkscape, Illustrator): concrete hex color, explicit width/height, indented layers."""
    svg = _ensure_xmlns(_strip_cruft(svg))
    if color:
        svg = re.sub(r"currentColor", color, svg, flags=re.I)
    vb = viewbox(svg)
    root = ET.fromstring(svg)
    if not root.get("viewBox"):
        root.set("viewBox", " ".join(_fmt_num(v) for v in vb))
    root.set("width", _fmt_num(vb[2]))
    root.set("height", _fmt_num(vb[3]))
    ET.indent(root, space="  ")
    return ET.tostring(root, encoding="unicode") + "\n"


def nest(svg, x, y, w, h, color=None):
    """Turn a whole SVG document into a nested <svg> placed at x,y,w,h (for compositing on tiles/sheets)."""
    svg = re.sub(r"<\?xml[^>]*\?>|<!DOCTYPE[^>]*>", "", svg).strip()
    if color:
        svg = svg.replace("currentColor", color)

    def fix(m):
        tag = re.sub(r'\s(width|height|x|y)\s*=\s*"[^"]*"', "", m.group(0))
        if "viewBox" not in tag:
            vb = viewbox(svg)
            tag = tag[:-1] + f' viewBox="{" ".join(f"{v:g}" for v in vb)}">'
        return tag[:-1] + f' x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}">'
    return re.sub(r"<svg\b[^>]*>", fix, svg, count=1, flags=re.S)


# ---------------------------------------------------------------- rendering
def _png_bytes(svg, w, h):
    try:
        import resvg_py
        return resvg_py.svg_to_bytes(svg_string=svg, width=w, height=h)
    except ImportError:
        pass
    try:
        import cairosvg
        return cairosvg.svg2png(bytestring=svg.encode("utf-8"), output_width=w, output_height=h)
    except ImportError:
        pass
    sys.exit("No SVG renderer found. Install one:  pip install resvg-py")


def rgba(c):
    if c is None:
        return (0, 0, 0, 0)
    if isinstance(c, tuple):
        return c if len(c) == 4 else c + (255,)
    v = ImageColor.getrgb(c)
    return v if len(v) == 4 else v + (255,)


def render(svg, size, height=None, bg=None, color="#000000", pad=0):
    """SVG text -> RGBA image exactly size x height, art fitted (aspect kept) and centred."""
    svg = load(svg).replace("currentColor", color)
    W, H = size, height or size
    iw, ih = max(1, W - 2 * pad), max(1, H - 2 * pad)
    vb = viewbox(svg)
    ar = vb[2] / vb[3]
    w, h = (iw, max(1, round(iw / ar))) if ar >= iw / ih else (max(1, round(ih * ar)), ih)
    im = Image.open(io.BytesIO(_png_bytes(svg, w, h))).convert("RGBA")
    if im.size != (w, h):
        im = im.resize((w, h), Image.LANCZOS)
    canvas = Image.new("RGBA", (W, H), rgba(bg))
    canvas.alpha_composite(im, ((W - w) // 2, (H - h) // 2))
    return canvas


def save_image(im, path, sizes=None, extra=None):
    """Save by extension. .ico/.icns take several sizes; .jpg/.bmp/.pdf are flattened on white."""
    ext = os.path.splitext(path)[1].lower()
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    if ext == ".ico":
        sizes = sizes or [16, 32, 48]
        im.save(path, format="ICO", sizes=[(s, s) for s in sizes], append_images=extra or [])
    elif ext == ".icns":
        im.save(path, format="ICNS", append_images=extra or [])
    elif ext in (".jpg", ".jpeg", ".bmp", ".pdf"):
        flat = Image.new("RGB", im.size, (255, 255, 255))
        flat.paste(im, mask=im.getchannel("A"))
        flat.save(path, quality=95) if ext != ".bmp" else flat.save(path)
    else:  # png, webp, tiff, avif...
        im.save(path)


# ---------------------------------------------------------------- raster metrics
def ink_stats(svg, px=96, color="#000000"):
    """Alpha-based metrics of the art on its own viewBox (rendered at px).
    bbox in viewBox units, centre offset, coverage (optical weight) and blur
    (share of anti-aliased pixels at native grid size -> lower = crisper)."""
    svg = load(svg)
    vb = viewbox(svg)
    im = render(svg, px, round(px * vb[3] / vb[2]), color=color)
    a = im.getchannel("A")
    bb = a.getbbox()
    data = a.tobytes()
    W, H = im.size
    total = sum(data)
    cov = total / (255 * W * H)
    if total:
        cx = sum((i % W + 0.5) * v for i, v in enumerate(data)) / total
        cy = sum((i // W + 0.5) * v for i, v in enumerate(data)) / total
    else:
        cx, cy = W / 2, H / 2
    u = vb[2] / W
    nw = round(vb[2]) if vb[2] <= 48 else 24  # big-grid sets (Material 960, Phosphor 256) are shown at 24
    native = render(svg, max(1, nw), max(1, round(nw * vb[3] / vb[2])), color=color).getchannel("A")
    nd = [v for v in native.tobytes() if v > 0]
    blur = (sum(1 for v in nd if v < 250) / len(nd)) if nd else 0
    out = dict(coverage=round(cov, 4), blur=round(blur, 3), grid=vb[2])
    if bb:
        x0, y0, x1, y1 = (bb[0] * u, bb[1] * u, bb[2] * u, bb[3] * u)
        out.update(bbox=[round(x0, 2), round(y0, 2), round(x1, 2), round(y1, 2)],
                   margins=[round(x0, 2), round(y0, 2), round(vb[2] - x1, 2), round(vb[3] - y1, 2)],
                   bbox_center_offset=[round((x0 + x1) / 2 - vb[2] / 2, 2), round((y0 + y1) / 2 - vb[3] / 2, 2)],
                   mass_center_offset=[round(cx * u - vb[2] / 2, 2), round(cy * u - vb[3] / 2, 2)])
    return out


# ---------------------------------------------------------------- static analysis
_PRES = ("fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "opacity", "fill-opacity", "stroke-opacity")
SHAPES = ("path", "circle", "ellipse", "rect", "line", "polyline", "polygon")


def _attrs(el):
    d = {k: el.get(k) for k in _PRES if el.get(k) is not None}
    for part in (el.get("style") or "").split(";"):
        if ":" in part:
            k, v = (s.strip() for s in part.split(":", 1))
            if k in _PRES:
                d[k] = v
    return d


def analyze(svg):
    """Static facts about an SVG (inherited presentation attributes resolved)."""
    svg = load(svg)
    f = dict(bytes=len(svg.encode("utf-8")), viewBox=viewbox(svg), errors=[])
    try:
        root = ET.fromstring(svg)
    except ET.ParseError as e:
        f["errors"].append(f"XML parse error: {e}")
        return f
    tags, sw, caps, joins, fills, strokes = [], set(), set(), set(), set(), set()
    n_shapes = n_stroked = n_filled = transforms = styled = ids = 0
    decimals = 0

    def walk(el, inh):
        nonlocal n_shapes, n_stroked, n_filled, transforms, styled, ids, decimals
        tag = el.tag.replace(SVG_NS, "").split("}")[-1]
        tags.append(tag)
        a = dict(inh)
        a.update(_attrs(el))
        if el.get("transform"):
            transforms += 1
        if el.get("style"):
            styled += 1
        if el.get("id"):
            ids += 1
        if tag in ("linearGradient", "radialGradient", "defs", "clipPath", "mask", "symbol"):
            for c in el:
                walk(c, a if tag != "defs" else inh)
            return
        if tag in SHAPES:
            n_shapes += 1
            fill = a.get("fill", "#000")
            stroke = a.get("stroke", "none")
            if stroke != "none":
                n_stroked += 1
                sw.add(a.get("stroke-width", "1"))
                caps.add(a.get("stroke-linecap", "butt"))
                joins.add(a.get("stroke-linejoin", "miter"))
                strokes.add(stroke.lower())
            if fill != "none":
                n_filled += 1
                fills.add(fill.lower())
            for k in ("d", "points", "x", "y", "cx", "cy", "r", "x1", "y1", "x2", "y2", "width", "height"):
                for num in re.findall(r"-?\d*\.(\d+)", el.get(k) or ""):
                    if len(num) > 3:
                        decimals += 1
        for c in el:
            walk(c, a)

    walk(root, {})
    root_has = {k: root.get(k) for k in ("width", "height")}
    f.update(
        tags=sorted(set(tags)), n_elements=len(tags), n_shapes=n_shapes,
        n_stroked=n_stroked, n_filled=n_filled,
        stroke_widths=sorted(sw), caps=sorted(caps), joins=sorted(joins),
        fills=sorted(fills), strokes=sorted(strokes),
        colors=sorted(c for c in fills | strokes if not c.startswith("url(")),
        gradients=sum(t in ("linearGradient", "radialGradient") for t in tags),
        transforms=transforms, styled=styled, ids=ids, long_decimals=decimals,
        width_height=root_has,
        mode=("stroke" if n_stroked and not n_filled else "fill" if n_filled and not n_stroked else "mixed" if n_shapes else "empty"),
        editor_cruft=bool(re.search(r"inkscape:|sodipodi:|sketch:|data-name=|serif:id", svg)),
        has_text="text" in tags, has_image="image" in tags, has_filter="filter" in tags,
        has_script="script" in tags or "foreignObject" in tags, has_style_el="style" in tags,
        external_ref=bool(re.search(r'href\s*=\s*"(https?:|data:)', svg)),
    )
    return f


# ---------------------------------------------------------------- fonts / drawing
_FONTS = {
    False: ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf", "/System/Library/Fonts/Supplemental/Arial.ttf",
            "/Library/Fonts/Arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/TTF/DejaVuSans.ttf"],
    True: ["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
           "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/TTF/DejaVuSans-Bold.ttf"],
}


def font(size, bold=False):
    for p in _FONTS[bold]:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default(size)


def wrap(draw, text, fnt, width):
    lines = []
    for para in str(text).split("\n"):
        line = ""
        for word in para.split():
            t = f"{line} {word}".strip()
            if draw.textlength(t, font=fnt) <= width:
                line = t
            else:
                if line:
                    lines.append(line)
                line = word
        lines.append(line)
    return lines


def rounded_mask(size, radius_ratio=0.2237, shape="squircle"):
    m = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(m)
    if shape == "circle":
        d.ellipse((0, 0, size - 1, size - 1), fill=255)
    elif shape == "square":
        d.rectangle((0, 0, size, size), fill=255)
    else:
        d.rounded_rectangle((0, 0, size - 1, size - 1), radius=round(size * radius_ratio), fill=255)
    return m


if __name__ == "__main__":  # self-check
    s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/></svg>'
    a = analyze(s)
    assert a["mode"] == "stroke" and a["stroke_widths"] == ["2"] and a["caps"] == ["round"], a
    st = ink_stats(s)
    assert abs(st["bbox_center_offset"][0]) < 0.3 and 2 < st["margins"][0] < 4, st
    im = render(s, 64, bg="#ffffff")
    assert im.size == (64, 64)
    assert "#f00" in recolor(s, "#f00")
    print("iconkit ok", st)
