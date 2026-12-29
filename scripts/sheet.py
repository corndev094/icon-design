#!/usr/bin/env python3
"""Concept board: one WCAG-compliant PNG showing concepts side by side as minimal cards.

Per concept (Minimal Card format):
  - Concept label (A/B/C · Name) + optional Recommended badge + concise idea description
  - Hero preview on Light and Dark surfaces
  - In-context strip (UI toolbar @1x among library neighbours, app home-screen + browser tab,
    or for --kind logo: website header + one-colour silhouette)

Usage:
  sheet.py -c a.svg "Book Arrow" "..." -c b.svg "Bookmark" "..." -c c.svg "Cloud Off" "..." \
           --kind ui --neighbors lucide/outline --recommend 2 --recommend-label "Đề xuất" \
           --title "Đọc offline" --out board.png
"""
import argparse
import os
import sys
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import iconkit as K  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

# WCAG AA/AAA verified palette:
# - Text (#111827, #4B5563) >= 5.9:1 on #FFFFFF and #E4E4E7
# - Card/box borders (#71717A) >= 3.8:1 against #E4E4E7 and >= 4.4:1 against #FFFFFF/#F4F4F5
# - Recommended accent (#1D4ED8) >= 5.2:1 against #FFFFFF/#E4E4E7; white text on #1D4ED8 = 6.7:1
CANVAS_BG = "#E4E4E7"
CARD_BG = "#FFFFFF"
LIGHT_BG = "#F4F4F5"
DARK_BG = "#18181B"
INK = "#111827"
MUTED = "#4B5563"
LIGHT_LABEL = "#3F3F46"
DARK_LABEL = "#D4D4D8"
BORDER = "#71717A"
ACCENT = "#1D4ED8"
ACCENT_SOFT = "#DBEAFE"

CW, GAP, PAD = 344, 20, 24
NEIGH = ["home", "search", "bell", "user", "settings"]


def _is_vi(*texts):
    """True if any text has Vietnamese letters (not just punctuation such as an em dash)."""
    joined = " ".join(t for t in texts if t).lower()
    return any(ch in "ăâđêôơư" or "\u1ea0" <= ch <= "\u1ef9" for ch in unicodedata.normalize("NFC", joined))


def neighbours(spec):
    if not spec:
        return []
    lib, var = spec.split("/")
    c = K.load_catalog()
    if not c:
        return []
    idx = {i["concept"]: i for i in c["icons"] if i["lib"] == lib and i["variant"] == var}
    return [K.load(os.path.join(K.LIB_DIR, idx[c]["path"])) for c in NEIGH if c in idx]


def app_tile(svg, s, shape):
    im = K.render(svg, s)
    if shape != "none":
        out = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        out.paste(im, mask=K.rounded_mask(s, shape=shape))
        return out
    return im


def silhouette(im, color):
    """One-colour version of a rendered logo: every inked pixel in the same colour."""
    flat = Image.new("RGBA", im.size, color)
    flat.putalpha(im.getchannel("A"))
    return flat


def draw_badge(draw, right_x, y, text):
    f = K.font(12, True)
    tw = draw.textlength(text, font=f)
    bw, bh = round(tw) + 18, 24
    x = right_x - bw
    draw.rounded_rectangle((x, y, right_x, y + bh), 12, fill=ACCENT)
    draw.text((x + 9, y + 4), text, fill="#FFFFFF", font=f)
    return bw


def draw_toolbar(im, d, x, y, w, svg, neigh, color, icon_size=24):
    row = (neigh[:2] + [svg] + neigh[2:4]) if neigh else [svg]
    h = icon_size + 20
    d.rounded_rectangle((x, y, x + w, y + h), 10, fill=CARD_BG, outline=BORDER, width=1)
    gap = (w - len(row) * icon_size) // (len(row) + 1)
    for i, ic in enumerate(row):
        xx = x + gap + i * (icon_size + gap)
        yy = y + (h - icon_size) // 2
        if ic is svg:
            d.rounded_rectangle(
                (xx - 7, yy - 5, xx + icon_size + 7, yy + icon_size + 5),
                8,
                fill=ACCENT_SOFT,
                outline=ACCENT,
                width=1,
            )
            c = ACCENT
        else:
            c = color
        im.alpha_composite(K.render(ic, icon_size, color=c), (xx, yy))
    return h


def column(svg, letter, name, idea, kind, neigh, color, dcolor, shape, rec, rec_label, vi):
    W = CW
    M = 18
    inner = W - 2 * M
    im = Image.new("RGBA", (W, 900), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    # Pre-measure height cleanly after drawing onto transparent card canvas
    title_font = K.font(18, True)
    idea_font = K.font(13)
    rec_text = rec_label.replace("★", "").strip() if rec else ""
    badge_w = (round(d.textlength(rec_text, font=K.font(12, True))) + 26) if rec else 0

    title_str = f"{letter} · {name}"
    max_title_w = inner - badge_w
    while title_str and d.textlength(title_str, font=title_font) > max_title_w:
        title_str = title_str[:-2].rstrip() + "…"

    idea_lines = K.wrap(d, idea, idea_font, inner)[:2]

    hero_h = 110
    ctx_label_h = 18
    ctx_h = {"ui": 24 + 20, "logo": 52}.get(kind, 96 + 10 + 36)
    idea_block_h = 2 * 18  # always reserve 2 lines so all cards & sections align horizontally
    total_h = 18 + 28 + idea_block_h + 14 + hero_h + 16 + ctx_label_h + ctx_h + 18

    # Draw card frame with WCAG-compliant border against both CANVAS_BG and CARD_BG
    d.rounded_rectangle(
        (0, 0, W - 1, total_h - 1),
        14,
        fill=CARD_BG,
        outline=ACCENT if rec else BORDER,
        width=2 if rec else 1,
    )

    y = 18
    d.text((M, y), title_str, fill=INK, font=title_font)
    if rec:
        draw_badge(d, W - M, y - 1, rec_text)
    y += 28

    for idx_ln, ln in enumerate(idea_lines):
        d.text((M, y + idx_ln * 18), ln, fill=MUTED, font=idea_font)
    y += idea_block_h + 14

    # Hero preview: Light & Dark surfaces
    bw = (inner - 10) // 2
    light_lbl = "Sáng" if vi else "Light"
    dark_lbl = "Tối" if vi else "Dark"
    for j, (bg, c, lbl, lbl_c, has_border) in enumerate((
        (LIGHT_BG, color, light_lbl, LIGHT_LABEL, True),
        (DARK_BG, dcolor, dark_lbl, DARK_LABEL, False),
    )):
        bx = M + j * (bw + 10)
        d.rounded_rectangle(
            (bx, y, bx + bw, y + hero_h),
            10,
            fill=bg,
            outline=BORDER if has_border else None,
            width=1 if has_border else 0,
        )
        if kind == "logo":  # wide logos use the full card width
            art = K.render(svg, bw - 24, 72, color=c)
        else:
            art = app_tile(svg, 64, shape) if kind == "app" else K.render(svg, 56, color=c)
        im.alpha_composite(art, (bx + (bw - art.width) // 2, y + (10 if kind == "logo" else 18)))
        d.text((bx + 10, y + hero_h - 20), lbl, fill=lbl_c, font=K.font(11, True))
    y += hero_h + 16

    # Context strip
    if kind == "ui":
        lbl = "Trong toolbar (@1x)" if vi else "In toolbar (@1x)"
        d.text((M, y), lbl, fill=MUTED, font=K.font(11, True))
        y += ctx_label_h
        draw_toolbar(im, d, M, y, inner, svg, neigh, color, icon_size=24)
    elif kind == "logo":
        d.text((M, y), "Đầu trang web & một màu" if vi else "Website header & one colour", fill=MUTED, font=K.font(11, True))
        y += ctx_label_h
        d.rounded_rectangle((M, y, M + inner, y + ctx_h), 10, fill=CARD_BG, outline=BORDER, width=1)
        for j, art in enumerate((K.render(svg, bw - 24, 32, color=color), silhouette(K.render(svg, bw - 24, 32, color=color), INK))):
            im.alpha_composite(art, (M + j * (bw + 10) + 12, y + 10))
    else:
        lbl = "Màn hình chính & tab trình duyệt" if vi else "Home screen & browser tab"
        d.text((M, y), lbl, fill=MUTED, font=K.font(11, True))
        y += ctx_label_h
        d.rounded_rectangle((M, y, M + inner, y + 96), 10, fill="#27272A")
        gx = M + 18
        greys = ["#71717A", "#D4D4D8", "#A1A1AA"]
        for k in range(4):
            if k == 2:
                im.alpha_composite(app_tile(svg, 54, shape), (gx, y + 12))
                d.text((gx, y + 72), name[:10], fill="#FFFFFF", font=K.font(11, True))
            else:
                g = Image.new("RGBA", (54, 54), K.rgba(greys[k if k < 2 else 2]))
                tile = Image.new("RGBA", (54, 54), (0, 0, 0, 0))
                tile.paste(g, mask=K.rounded_mask(54, shape="squircle"))
                im.alpha_composite(tile, (gx, y + 12))
            gx += 54 + 17
        y += 106
        d.rounded_rectangle((M, y, M + inner, y + 36), 8, fill=LIGHT_BG, outline=BORDER, width=1)
        im.alpha_composite(K.render(svg, 16), (M + 12, y + 10))
        d.text((M + 36, y + 10), f"{name[:20]} — tab", fill=INK, font=K.font(12))

    return im.crop((0, 0, W, total_h))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("-c", "--concept", nargs=3, action="append", metavar=("SVG", "NAME", "IDEA"), required=True)
    ap.add_argument("--kind", choices=["ui", "app", "logo"], default="ui")
    ap.add_argument("--neighbors", help="library lib/variant shown around UI concepts, e.g. lucide/outline")
    ap.add_argument("--shape", default="squircle", choices=["squircle", "circle", "square", "none"], help="app tile mask")
    ap.add_argument("--color", default=INK)
    ap.add_argument("--dark-color", default="#FAFAFA")
    ap.add_argument("--recommend", type=int, help="1-based index of the recommended concept")
    ap.add_argument("--recommend-label", default="Recommended")
    ap.add_argument("--title", default="Icon concepts")
    ap.add_argument("--subtitle", default="")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()

    vi = _is_vi(a.title, a.subtitle, a.recommend_label, *(x for c in a.concept for x in c[1:]))
    neigh = neighbours(a.neighbors)
    cols = [
        column(
            K.load(p), chr(65 + i), n, idea, a.kind, neigh, a.color, a.dark_color, a.shape,
            a.recommend == i + 1, a.recommend_label, vi,
        )
        for i, (p, n, idea) in enumerate(a.concept)
    ]

    head = 90 if a.subtitle else 64
    card_h = max(c.height for c in cols)
    W = PAD * 2 + len(cols) * CW + max(0, len(cols) - 1) * GAP
    H = head + card_h + PAD
    board = Image.new("RGBA", (W, H), CANVAS_BG)
    d = ImageDraw.Draw(board)
    d.text((PAD, 20), a.title, fill=INK, font=K.font(24, True))
    if a.subtitle:
        d.text((PAD, 54), a.subtitle, fill=MUTED, font=K.font(13))
    for i, c in enumerate(cols):
        board.alpha_composite(c, (PAD + i * (CW + GAP), head))

    K.save_image(board, a.out)
    print("wrote", a.out)


if __name__ == "__main__":
    main()
