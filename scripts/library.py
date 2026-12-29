#!/usr/bin/env python3
"""Reference library of icon styles, sampled from open-source icon sets.

The same ~37 everyday concepts (home, search, settings, ...) are fetched from each
library/variant, so one concept can be compared across styles side by side.
Icons are REFERENCE ONLY: study conventions, never copy them into deliverables
(licences are recorded per library in catalog.json).

  library.py fetch [--libs lucide,phosphor] [--force]     download samples + build catalog.json
  library.py libs                                          libraries, variants, style, licence, count
  library.py search [--concept home] [--style outline] [--lib phosphor] [--variant fill] [--format table|paths|code]
  library.py show lucide/outline/home [...]                print reference SVG source
  library.py compare home --out home.png [--style outline] [--add my.svg]   one concept across all styles
  library.py stats [--style outline]                       conventions per variant (grid, stroke, caps, coverage...)
  library.py pack [--keep-dir]                             pack assets/library/svg/ into svgs-*.json
"""
import argparse
import os
import shutil
import statistics
import sys
import tempfile
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import iconkit as K  # noqa: E402

CDN = "https://cdn.jsdelivr.net/npm/"
CONCEPTS = ["home", "search", "settings", "user", "heart", "star", "bell", "calendar", "camera", "mail",
            "lock", "trash", "download", "upload", "cloud", "folder", "file", "chat", "phone", "map-pin",
            "cart", "play", "edit", "check", "close", "plus", "menu", "share", "image", "bookmark",
            "clock", "eye", "globe", "sun", "moon", "bolt", "gift"]

# name per concept (same order as CONCEPTS); "a|b" = try a then b; "" = not in this library
N = {
    "lucide": "house|home search settings user heart star bell calendar camera mail lock trash-2 download upload cloud folder file message-circle phone map-pin shopping-cart play pencil check x plus menu share-2 image bookmark clock eye globe sun moon zap gift",
    "feather": "home search settings user heart star bell calendar camera mail lock trash-2 download upload cloud folder file message-circle phone map-pin shopping-cart play edit-2 check x plus menu share-2 image bookmark clock eye globe sun moon zap gift",
    "tabler": "home search settings user heart star bell calendar camera mail lock trash download upload cloud folder file message-circle phone map-pin shopping-cart player-play pencil check x plus menu-2 share photo bookmark clock eye world sun moon bolt gift",
    "heroicons": "home magnifying-glass cog-6-tooth user heart star bell calendar camera envelope lock-closed trash arrow-down-tray arrow-up-tray cloud folder document chat-bubble-left phone map-pin shopping-cart play pencil check x-mark plus bars-3 share photo bookmark clock eye globe-alt sun moon bolt gift",
    "phosphor": "house magnifying-glass gear user heart star bell calendar-blank|calendar camera envelope lock trash download-simple upload-simple cloud folder file chat-circle phone map-pin shopping-cart play pencil-simple|pencil check x plus list share-network image bookmark-simple|bookmark clock eye globe sun moon lightning gift",
    "material": "home search settings person favorite star notifications calendar_today photo_camera mail lock delete download upload cloud folder description chat_bubble call location_on shopping_cart play_arrow edit check close add menu share image bookmark schedule visibility public light_mode dark_mode bolt redeem",
    "bootstrap": "house search gear person heart star bell calendar camera envelope lock trash download upload cloud folder file-earmark chat telephone geo-alt cart play pencil check-lg|check x-lg|x plus-lg|plus list share image bookmark clock eye globe sun moon lightning gift",
    "iconoir": "home search settings user heart star bell calendar camera mail lock trash download upload cloud folder page chat-bubble phone map-pin cart play edit-pencil check xmark plus menu share-android media-image bookmark clock eye globe sun-light half-moon flash gift",
    "fluent": "home search settings person heart star alert calendar_ltr camera mail lock_closed delete arrow_download arrow_upload cloud folder document chat call location cart play edit checkmark dismiss add navigation share image bookmark clock eye globe weather_sunny weather_moon flash gift",
    "octicons": "home search gear person heart star bell calendar device-camera mail lock trash download upload cloud|globe file-directory file comment device-mobile location package play pencil check x plus three-bars share-android|share image bookmark clock eye globe sun moon zap gift",
    "pixelarticons": "home search sliders|settings-cog user heart star notification calendar camera mail lock trash download upload cloud folder file message device-phone|phone pin shopping-bag|cart play edit check close plus menu share|external-link image bookmark clock eye globe|earth sun moon zap gift",
}
FLUENT_EMOJI = ["House", "Magnifying glass tilted left", "Gear", "Bust in silhouette", "Red heart", "Star", "Bell",
                "Spiral calendar", "Camera", "Envelope", "Locked", "Wastebasket", "", "", "Cloud", "File folder",
                "Page facing up", "Speech balloon", "Telephone receiver", "Round pushpin", "Shopping cart", "Play button",
                "Pencil", "Check mark button", "Cross mark", "Plus", "", "", "Framed picture", "Bookmark", "Alarm clock",
                "Eye", "Globe with meridians", "Sun", "Crescent moon", "High voltage", "Wrapped gift"]
BRANDS = ["github", "figma", "spotify", "slack", "apple", "android", "youtube", "discord", "notion", "googlechrome",
          "firefoxbrowser", "visualstudiocode", "docker", "python", "telegram", "whatsapp"]


def _fe(kind):
    return lambda n: ("https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/"
                      f"{urllib.parse.quote(n)}/{kind.title()}/{n.lower().replace(' ', '_')}_{kind}.svg")


# lib -> meta + variants {variant: (style, url template or fn, notes)}
LIBS = {
    "lucide": dict(license="ISC", home="https://lucide.dev", variants={
        "outline": ("outline", CDN + "lucide-static/icons/{n}.svg", "24 grid, stroke 2, round caps/joins")}),
    "feather": dict(license="MIT", home="https://feathericons.com", variants={
        "outline": ("outline", CDN + "feather-icons@4/dist/icons/{n}.svg", "24 grid, stroke 2, round")}),
    "tabler": dict(license="MIT", home="https://tabler.io/icons", variants={
        "outline": ("outline", CDN + "@tabler/icons@3/icons/outline/{n}.svg", "24 grid, stroke 2, round"),
        "filled": ("solid", CDN + "@tabler/icons@3/icons/filled/{n}.svg", "24 grid filled")}),
    "heroicons": dict(license="MIT", home="https://heroicons.com", variants={
        "outline": ("outline", CDN + "heroicons@2/24/outline/{n}.svg", "24 grid, stroke 1.5"),
        "solid": ("solid", CDN + "heroicons@2/24/solid/{n}.svg", "24 grid solid"),
        "mini": ("solid", CDN + "heroicons@2/20/solid/{n}.svg", "20 grid solid"),
        "micro": ("solid", CDN + "heroicons@2/16/solid/{n}.svg", "16 grid solid")}),
    "phosphor": dict(license="MIT", home="https://phosphoricons.com", variants={
        w: ("duotone" if w == "duotone" else "solid" if w == "fill" else "outline",
            CDN + "@phosphor-icons/core@2/assets/" + w + "/{n}" + ("" if w == "regular" else "-" + w) + ".svg",
            "256 grid, 6 weights") for w in ("thin", "light", "regular", "bold", "fill", "duotone")}),
    "material": dict(license="Apache-2.0", home="https://fonts.google.com/icons", variants={
        f"{s}{'-fill' if fl else ''}": ("solid" if fl else "outline",
                                        CDN + "@material-symbols/svg-400/" + s + "/{n}" + ("-fill" if fl else "") + ".svg",
                                        f"960 grid ({s} corners), weight 400")
        for s in ("outlined", "rounded", "sharp") for fl in (False, True)}),
    "bootstrap": dict(license="MIT", home="https://icons.getbootstrap.com", variants={
        "regular": ("outline", CDN + "bootstrap-icons@1/icons/{n}.svg", "16 grid, filled outlines"),
        "fill": ("solid", CDN + "bootstrap-icons@1/icons/{n}-fill.svg", "16 grid solid")}),
    "iconoir": dict(license="MIT", home="https://iconoir.com", variants={
        "regular": ("outline", CDN + "iconoir@7/icons/regular/{n}.svg", "24 grid, stroke 1.5"),
        "solid": ("solid", CDN + "iconoir@7/icons/solid/{n}.svg", "24 grid solid")}),
    "fluent": dict(license="MIT", home="https://github.com/microsoft/fluentui-system-icons", variants={
        "regular": ("outline", CDN + "@fluentui/svg-icons/icons/{n}_24_regular.svg", "24 grid, filled 1.5 outlines"),
        "filled": ("solid", CDN + "@fluentui/svg-icons/icons/{n}_24_filled.svg", "24 grid solid")}),
    "octicons": dict(license="MIT", home="https://primer.style/octicons", variants={
        "24": ("outline", CDN + "@primer/octicons@19/build/svg/{n}-24.svg", "24 grid, filled 1.5 outlines")}),
    "pixelarticons": dict(license="MIT", home="https://pixelarticons.com", variants={
        "regular": ("pixel", CDN + "pixelarticons@1/svg/{n}.svg", "24 grid, 2px pixel units")}),
    "fluent-emoji": dict(license="MIT", home="https://github.com/microsoft/fluentui-emoji", variants={
        "flat": ("flat-color", _fe("flat"), "32 grid flat colour illustration"),
        "color": ("gradient-color", _fe("color"), "32 grid, gradients / soft 3D")}),
    "simple-icons": dict(license="CC0-1.0 (brand marks are trademarks)", home="https://simpleicons.org", variants={
        "brand": ("brand-glyph", CDN + "simple-icons/icons/{n}.svg", "24 grid single-colour brand glyphs")}),
}
STYLES = {
    "outline": "Line icons drawn with strokes (or filled outlines). UI default: toolbars, nav, menus.",
    "solid": "Filled glyphs. Active/selected states, tiny sizes, high emphasis.",
    "duotone": "Outline + translucent fill layer. Friendly, adds depth without colour.",
    "pixel": "Integer pixel grid, hard edges. Retro, games, playful dev tools.",
    "flat-color": "Multi-colour flat illustration. Onboarding, empty states, marketing, stickers.",
    "gradient-color": "Gradients/soft 3D shading. Hero art, app icons, emoji-like richness.",
    "brand-glyph": "Single-colour brand marks on a 24 grid. Social/login buttons, integrations.",
}


def names_for(lib):
    if lib == "fluent-emoji":
        return list(zip(CONCEPTS, FLUENT_EMOJI))
    if lib == "simple-icons":
        return [("brand:" + b, b) for b in BRANDS]
    return list(zip(CONCEPTS, N[lib].split()))


def _get(url):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "icon-design-skill/1.0"})
        with urllib.request.urlopen(req, timeout=20) as r:
            body = r.read().decode("utf-8")
        return body if "<svg" in body else None
    except Exception:
        return None


def fetch(args):
    libs = args.libs.split(",") if args.libs else list(LIBS)
    jobs = []
    for lib in libs:
        for var, (style, tpl, _) in LIBS[lib]["variants"].items():
            for concept, alts in names_for(lib):
                if alts:
                    path = os.path.join(K.LIB_DIR, "svg", lib, var, concept.replace(":", "-") + ".svg")
                    jobs.append((lib, var, style, tpl, concept, alts.split("|"), path))

    def run(job):
        lib, var, style, tpl, concept, alts, path = job
        if os.path.exists(path) and not args.force:
            return job, os.path.basename(path)
        for n in alts:
            body = _get(tpl(n) if callable(tpl) else tpl.format(n=n))
            if body:
                os.makedirs(os.path.dirname(path), exist_ok=True)
                with open(path, "w", encoding="utf-8") as f:
                    f.write(body)
                return job, n
        return job, None

    ok = miss = 0
    with ThreadPoolExecutor(16) as ex:
        for job, got in ex.map(run, jobs):
            ok += bool(got)
            miss += not got
            if not got and args.verbose:
                print("  miss", job[0], job[1], job[4])
    print(f"fetched/kept {ok}, missing {miss}")
    build_catalog()


def pack_svgs(remove_dir=True):
    root = os.path.join(K.LIB_DIR, "svg")
    if not os.path.isdir(root):
        sys.exit("No svg/ directory to pack.")
    packed = {}
    for lib in sorted(os.listdir(root)):
        libdir = os.path.join(root, lib)
        if not os.path.isdir(libdir):
            continue
        for var in sorted(os.listdir(libdir)):
            vardir = os.path.join(libdir, var)
            if not os.path.isdir(vardir):
                continue
            for fn in sorted(os.listdir(vardir)):
                if fn.endswith(".svg"):
                    p = os.path.join(vardir, fn)
                    rel = os.path.relpath(p, K.LIB_DIR).replace("\\", "/")
                    with open(p, encoding="utf-8") as f:
                        packed[rel] = f.read()
    out = K.save_lib_svgs(packed)
    if remove_dir:
        shutil.rmtree(root)
    print(f"packed {len(packed)} SVGs -> {len(out)} files in {K.LIB_DIR}")


def _iter_library_svgs():
    root = os.path.join(K.LIB_DIR, "svg")
    if os.path.isdir(root):
        for lib in sorted(os.listdir(root)):
            libdir = os.path.join(root, lib)
            if not os.path.isdir(libdir):
                continue
            for var in sorted(os.listdir(libdir)):
                vardir = os.path.join(libdir, var)
                if not os.path.isdir(vardir):
                    continue
                for fn in sorted(os.listdir(vardir)):
                    if fn.endswith(".svg"):
                        p = os.path.join(vardir, fn)
                        rel = os.path.relpath(p, K.LIB_DIR).replace("\\", "/")
                        yield lib, var, fn, rel, K.load(p)
        return
    for rel, svg in sorted(K.lib_svgs().items()):
        parts = rel.split("/")
        if len(parts) == 4 and parts[0] == "svg" and parts[3].endswith(".svg"):
            yield parts[1], parts[2], parts[3], rel, svg


def build_catalog():
    items = []
    for lib, var, fn, rel, svg in _iter_library_svgs():
        style = LIBS.get(lib, {}).get("variants", {}).get(var, ("?",))[0]
        a = K.analyze(svg)
        try:
            st = K.ink_stats(svg, 64)
        except Exception:
            st = {}
        items.append(dict(
            id=f"{lib}/{var}/{fn[:-4]}", lib=lib, variant=var, style=style, concept=fn[:-4].replace("brand-", "brand:"),
            path=rel, grid=a["viewBox"][2], mode=a.get("mode"),
            stroke_widths=a.get("stroke_widths"), caps=a.get("caps"), colors=len(a.get("colors", [])),
            gradients=a.get("gradients"), shapes=a.get("n_shapes"), bytes=a["bytes"],
            coverage=st.get("coverage"), blur=st.get("blur"), margins=st.get("margins")))
    meta = {lib: dict(license=m["license"], home=m["home"],
                      variants={v: dict(style=s, notes=n) for v, (s, _, n) in m["variants"].items()}) for lib, m in LIBS.items()}
    K.save_catalog(dict(styles=STYLES, concepts=CONCEPTS, libraries=meta, icons=items))
    print(f"catalog.json: {len(items)} icons")


def catalog():
    return K.load_catalog() or sys.exit("Library is empty. Run:  python library.py fetch")


def select(c, a):
    out = []
    for i in c["icons"]:
        if a.concept and i["concept"] != a.concept:
            continue
        if a.style and i["style"] != a.style:
            continue
        if a.lib and i["lib"] != a.lib:
            continue
        if getattr(a, "variant", None) and i["variant"] != a.variant:
            continue
        out.append(i)
    return out


def cmd_libs(a):
    c = catalog()
    count = {}
    for i in c["icons"]:
        count[(i["lib"], i["variant"])] = count.get((i["lib"], i["variant"]), 0) + 1
    for lib, m in c["libraries"].items():
        print(f"{lib}  [{m['license']}]  {m['home']}")
        for v, d in m["variants"].items():
            print(f"   {v:14} {d['style']:15} {count.get((lib, v), 0):3} icons  {d['notes']}")
    print("\nStyles:")
    for s, d in c["styles"].items():
        print(f"   {s:15} {d}")


def cmd_search(a):
    rows = select(catalog(), a)
    if a.format == "paths":
        for i in rows:
            rel_os = i["path"].replace("/", os.sep)
            p = os.path.join(K.LIB_DIR, rel_os)
            if os.path.exists(p):
                print(p)
            else:
                tp = os.path.join(tempfile.gettempdir(), "icon-design-library", rel_os)
                os.makedirs(os.path.dirname(tp), exist_ok=True)
                with open(tp, "w", encoding="utf-8") as f:
                    f.write(K.load_lib(i["path"]))
                print(tp)
        return
    if a.format == "code":
        for i in rows:
            print(f"<!-- {i['id']} -->")
            print(K.load_lib(i["path"]).strip())
        return
    for i in rows:
        print(f"{i['id']:45} {i['style']:14} grid={i['grid']:<5g} {i['mode']:6} sw={','.join(i['stroke_widths'] or []) or '-':6} "
              f"cov={i['coverage']} {i['bytes']}B")
    print(f"{len(rows)} icons")


def cmd_show(a):
    idx = {i["id"]: i for i in catalog()["icons"]}
    for item in a.ids:
        i = idx.get(item)
        rel = i["path"] if i else item
        print(f"<!-- {item} -->")
        print(K.load_lib(rel).strip())


def cmd_stats(a):
    rows = select(catalog(), a)
    groups = {}
    for i in rows:
        groups.setdefault((i["lib"], i["variant"], i["style"]), []).append(i)
    print(f"{'library/variant':28} {'style':14} {'grid':>5} {'mode':7} {'stroke':8} {'caps':12} {'cover':>6} {'blur':>5} {'margin':>6} {'bytes':>6}")
    for (lib, var, style), g in sorted(groups.items(), key=lambda kv: kv[0][2]):
        def med(k):
            v = [x[k] for x in g if x.get(k) is not None]
            return statistics.median(v) if v else 0
        modes = max(set(x["mode"] for x in g), key=[x["mode"] for x in g].count)
        sws = sorted({s for x in g for s in (x["stroke_widths"] or [])})
        caps = sorted({s for x in g for s in (x["caps"] or [])})
        marg = statistics.median([min(x["margins"]) / x["grid"] * 24 for x in g if x.get("margins")] or [0])
        print(f"{lib + '/' + var:28} {style:14} {med('grid'):>5g} {modes:7} {','.join(sws)[:8] or '-':8} {','.join(caps)[:12] or '-':12} "
              f"{med('coverage'):6.3f} {med('blur'):5.2f} {marg:6.2f} {med('bytes'):6.0f}")
    print("\ncover = ink coverage (optical weight); blur = share of anti-aliased px at native size (lower = crisper);"
          "\nmargin = median smallest margin, normalised to a 24 grid.")


def cmd_compare(a):
    from PIL import Image, ImageDraw
    rows = select(catalog(), argparse.Namespace(concept=a.concept, style=a.style, lib=None, variant=None))
    cells = [(i["id"].rsplit("/", 1)[0], K.load(os.path.join(K.LIB_DIR, i["path"]))) for i in rows]
    cells += [("YOURS: " + os.path.basename(p), K.load(p)) for p in (a.add or [])]
    if not cells:
        sys.exit("nothing matched")
    s, cols, lab = a.size, min(a.cols, len(cells)), 34
    cw, ch = max(s * 2, 150), s * 2 + 30 + lab
    W, H = cols * cw, ((len(cells) + cols - 1) // cols) * ch + 60
    im = Image.new("RGBA", (W, H), "#ffffff")
    d = ImageDraw.Draw(im)
    d.text((16, 16), f"Concept: {a.concept}" + (f"  ·  style: {a.style}" if a.style else ""), fill="#111", font=K.font(22, True))
    fs = K.font(12)
    for n, (label, svg) in enumerate(cells):
        x, y = (n % cols) * cw, 60 + (n // cols) * ch
        yours = label.startswith("YOURS")
        if yours:
            d.rectangle((x + 2, y + 2, x + cw - 3, y + ch - 3), outline="#e5484d", width=3)
        im.alpha_composite(K.render(svg, s * 2, color="#111111"), (x + (cw - s * 2) // 2, y + 10))
        im.alpha_composite(K.render(svg, s // 2, color="#111111"), (x + 8, y + s * 2 + 10 - s // 2))
        for k, line in enumerate(K.wrap(d, label, fs, cw - 10)[:2]):
            d.text((x + 6, y + s * 2 + 16 + k * 14), line, fill="#e5484d" if yours else "#555", font=fs)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    im.convert("RGB").save(a.out)
    print("wrote", a.out, f"({len(cells)} icons)")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    f = sp.add_parser("fetch")
    f.add_argument("--libs")
    f.add_argument("--force", action="store_true")
    f.add_argument("-v", "--verbose", action="store_true")
    sp.add_parser("libs")
    sp.add_parser("rebuild")
    pk = sp.add_parser("pack")
    pk.add_argument("--keep-dir", action="store_true")
    sh = sp.add_parser("show")
    sh.add_argument("ids", nargs="+", help="icon ids like lucide/outline/home")
    for name in ("search", "stats"):
        s = sp.add_parser(name)
        s.add_argument("concept", nargs="?", help="concept name (same as --concept)")
        s.add_argument("--concept", dest="concept_opt")
        s.add_argument("--style", choices=list(STYLES))
        s.add_argument("--lib")
        s.add_argument("--variant")
        s.add_argument("--format", default="table", choices=["table", "paths", "code"])
    c = sp.add_parser("compare")
    c.add_argument("concept")
    c.add_argument("--out", required=True)
    c.add_argument("--style", choices=list(STYLES))
    c.add_argument("--add", nargs="*", help="your SVGs to place among the references")
    c.add_argument("--size", type=int, default=48)
    c.add_argument("--cols", type=int, default=8)
    a = ap.parse_args()
    if getattr(a, "concept_opt", None):
        a.concept = a.concept_opt
    dict(fetch=fetch, libs=cmd_libs, search=cmd_search, show=cmd_show, stats=cmd_stats, compare=cmd_compare,
         rebuild=lambda _: build_catalog(), pack=lambda args: pack_svgs(not args.keep_dir))[a.cmd](a)


if __name__ == "__main__":
    main()
