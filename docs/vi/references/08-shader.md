# Pha 5c — Phủ hiệu ứng (tuỳ chọn)

SVG giữ **hình**; engine web trong `scripts/fx/` phủ màu, ánh sáng, chất liệu, biến dạng, in ấn, cọ vẽ… lên hình đó. `shade.py` mở
Chrome ngầm để chạy, không cần Node hay mạng. Danh mục 165 hiệu ứng, tham số và gợi ý: `09-effects.md`.

## Ra file gì
- **PNG** nền trong suốt cho mọi hiệu ứng (có `--bg` thì là ảnh hoàn chỉnh, không trong suốt).
- **SVG sửa được** `*-fx.svg` khi thêm `--svg`, với 62 hiệu ứng hình học và màu (cột SVG trong `09-effects.md`). Chồng nhiều hiệu ứng: phần không vẽ được bằng vector bị bỏ và lệnh báo rõ tên.
- **10 phong cách** (origami, doodle, negative-space…) là cách vẽ, không phải bộ lọc: vẽ lại theo `styles.md`.

## Khi nào dùng
- **Hợp:** app icon, hero, sticker, empty state, ảnh marketing, từ 64 px trở lên.
- **Không hợp:** icon toolbar/tab bar/menu (cần một màu, `currentColor`), favicon 16–32 px.
- Chất liệu và nổi/chìm cần khối đặc hoặc nét dày (stroke ≥ 2 ở grid 24).

## Lệnh
```bash
python scripts/shade.py --list --group texture                                             # tên, màu mặc định, có SVG không
python scripts/shade.py master.svg --group light --sheet renders/fx-light.png              # so cả nhóm trong một ảnh
python scripts/shade.py master.svg --each --fx gold-foil,neon-glow,comic --sheet renders/fx.png   # so vài hiệu ứng
python scripts/shade.py master.svg --fx gold-foil --out-dir shaded                         # một hiệu ứng, 1024 px
python scripts/shade.py master.svg --fx "twist,gold-foil,long-shadow" --name hero --out-dir shaded   # chồng
python scripts/shade.py master.svg --fx dashed-outline --svg --out-dir shaded              # thêm SVG
python scripts/shade.py master.svg --fx crt --bg "#101828" --pad 0.5 --out-dir shaded      # ảnh có nền, dùng cho app icon
python scripts/shade.py master.svg --fx clipping-mask --image photo.jpg --out-dir shaded
python scripts/export_kit.py master.svg --shaded shaded/master-gold-foil.png --tile "#101828" --glyph-color "#E8C15A" --out kit --zip
```
Đưa vào glyph trần, **không** kèm tile. Glyph `currentColor` được tô `#2F6BFF`; đổi bằng `--color`.
Sáu chất liệu cũ vẫn dùng được: `--material chrome|gold|holo|glass|candy|aurora`.

## Tinh chỉnh
| Muốn | Chỉnh |
|---|---|
| Đúng màu thương hiệu | `--colors "#A,#B"` (hiệu ứng gõ đầu tiên), `--set <tên>.colors="#A"` (hiệu ứng khác) |
| Mạnh, nhẹ, to, nhỏ | `--set <tham số>=<số>`; gõ sai tên thì lệnh liệt kê tham số có sẵn |
| Vệt cọ, nhiễu, phản chiếu rơi chỗ khác | `--seed 1, 2, 3…` (cùng seed luôn ra cùng ảnh) |
| Mép sắc / phồng, nông / sâu (chất liệu) | `--bevel` 0.02–0.12, `--relief` 0.4–2 |
| Bóng, glow bị cắt mép | `--pad 0.3` |

## Nhìn lại trước khi giao
- [ ] Hình vẫn đọc được ở 64 px trên đúng nền sẽ dùng; không phần nào chìm vào nền.
- [ ] Phản chiếu, vết mòn, nét cọ không cắt ngang chi tiết mang nghĩa.
- [ ] Bản phẳng (< 64 px) và bản hiệu ứng cùng tông: chọn `--glyph-color`, `--tile` gần màu hiệu ứng.
- [ ] `export_kit.py` báo PNG không khớp SVG → SVG đã đổi, chạy lại `shade.py`.

## Giới hạn
- Kit chỉ dùng hiệu ứng cho PNG/ICO/ICNS từ `--shaded-min` (64 px). SVG, iOS tinted, Android monochrome và target `ui` luôn phẳng.
- Ảnh có nền: Android dùng làm lớp nền, lớp trước trong suốt (mất hiệu ứng parallax). Dùng `--pad 0.5` để glyph nằm trong vùng an toàn, và `--tile` cùng tông cho size nhỏ.
- Mỗi lần một glyph; bộ icon thì chạy `shade.py` từng file với cùng tham số và cùng `--seed`.
- iOS dùng Icon Composer (Liquid Glass): đưa glyph phẳng nếu muốn kính của hệ thống, hoặc tắt kính cho lớp đã phủ hiệu ứng.
- Cần Chrome, Edge hoặc Chromium. Không tự tìm thấy: `--browser <đường dẫn>` hoặc biến `ICON_BROWSER`. Chưa có bản động.
- Sửa engine xong thì chạy `test_effects.py` (khoảng 1,5 phút). Thư viện kèm theo: paper.js 0.17.1, p5.brush 3.3.2 (MIT, `scripts/fx/vendor/`; paper.js tách làm 2 file để mỗi file < 256 KiB, `shade.py` tự ghép lại).
