# Pha 7 — Xuất bộ kit đầy đủ

Chỉ chạy sau khi người dùng đã chọn concept ở checkpoint (và đã hoàn tất tinh chỉnh sâu ở Pha 5b / vẽ đủ bộ nếu là Icon set).

## Chuẩn bị master

1. Copy concept được chọn thành `master.svg` (và `master-small.svg` nếu có). Xoá comment, guide tạm.
2. `audit.py master.svg --preset … --style …` → không ERROR. Với bộ: `audit.py icons/*.svg --set`.
3. Đặt tên file theo nghĩa, kebab-case, không dấu: `map-pin.svg`, `wayfinder.svg`.
4. Có target `web` thì luôn truyền `--app-name "Tên thật"` (manifest hiển thị tên này khi cài PWA). Chưa biết tên: hỏi trong brief; không hỏi được thì suy từ ngữ cảnh (tên app/domain người dùng đã nhắc), và nếu vẫn không có, ghi rõ trong tin nhắn cuối dòng nào trong `site.webmanifest` cần sửa.

## Lệnh theo loại việc

| Loại | Lệnh | Ghi chú |
|---|---|---|
| UI icon đơn | `export_kit.py master.svg --targets svg,png,ui --name <tên> --out kit --zip` | ui = sprite + PNG @1x/2x/3x |
| Icon set | `export_kit.py icons/*.svg --targets ui,png --prefix ic- --out kit --zip` | `--targets ui` mặc định khi nhiều file |
| App icon (glyph + nền) | `export_kit.py glyph.svg --small glyph-small.svg --tile "#2F6BFF" --name app --app-name "Tên App" --out kit --zip` | Gradient: `--tile "#7B5CFF,#2FD5FF"`; `--glyph-scale 0.6`; `--glyph-color` |
| App icon (artwork đầy đủ) | `export_kit.py app-1024.svg --full-bleed --mask-master --out kit --zip` | Master đã có nền riêng |
| App icon có hiệu ứng | `export_kit.py glyph.svg --shaded shaded/glyph-chrome.png --tile "#101828" --glyph-color "#C9D6E8" --name app --app-name "Tên App" --out kit --zip` | Xem `08-shader.md`; `--glyph-color` gần màu hiệu ứng để size nhỏ (bản phẳng) khớp size lớn. PNG làm với `--bg` phủ kín icon: tạo bằng `shade.py … --bg … --pad 0.5`, vẫn truyền `--tile` cùng tông |
| Favicon / PWA | `export_kit.py mark.svg --small mark-16.svg --tile "#111" --targets svg,web --out kit` | Không tile: glyph trong suốt |
| Chỉ render định dạng | `render.py master.svg --sizes … --formats png,webp,jpg,pdf,ico,icns` | |

Target có sẵn: `svg, png, ui, web, ios, android, macos, windows, formats` (chọn bằng `--targets a,b,c`).

## Nội dung kit

```
kit/
  svg/      <name>.svg (clean), -editable.svg (Figma/Inkscape: màu hex, width/height, indented), -currentColor, -black, -white, -small, -small-editable, -tile, -tile-<shape>
  png/      <name>-16 … -1024.png (trong suốt; có tile thì là tile)
  shaded/   <name>-64 … -1024.png (ảnh hiệu ứng nguyên khung, chỉ khi có --shaded)
  ui/       sprite.svg (<symbol id="<prefix><name>">), svg/*.svg (currentColor cho web), editable/*.svg (Figma/Inkscape), png/<name>/<name>-<s>[@2x|@3x].png, icons.json
  web/      favicon.ico (16/32/48), favicon.svg, favicon-16x16.png, favicon-32x32.png, apple-touch-icon.png (180, opaque),
            icon-192.png, icon-512.png, icon-maskable-512.png, site.webmanifest, head.html
  ios/      AppIcon.appiconset/AppIcon-1024.png (RGB, không alpha), AppIcon-Dark-1024.png, AppIcon-Tinted-1024.png (khi có --tile) + Contents.json
  android/  res/mipmap-{m,h,xh,xxh,xxxh}dpi/ic_launcher.png, ic_launcher_round.png,
            ic_launcher_foreground.png, ic_launcher_background.png, ic_launcher_monochrome.png
            res/mipmap-anydpi-v26/ic_launcher.xml, ic_launcher_round.xml; play-store-512.png
  macos/    AppIcon.iconset/icon_*.png (art 824 trong canvas 1024, bo squircle) + AppIcon.icns
  windows/  app.ico (16, 24, 32, 48, 64, 128, 256)
  formats/  <name>-1024.jpg/.webp/.pdf/.tiff
  README.md     nội dung + snippet tích hợp + ghi chú
  preview.html  xem toàn bộ PNG trên nền caro, nút sáng/tối
kit.zip
```

## §Platform — thông số cần nhớ

| Nền tảng | Yêu cầu | Kit xử lý |
|---|---|---|
| iOS / iPadOS | 1024×1024 PNG, **không alpha**, vuông full-bleed (hệ thống bo góc). iOS 18+: bản dark (glyph màu trên nền trong suốt) và tinted (glyph trắng/xám, hệ thống tô màu) | Opaque 1024 + Dark + Tinted (khi có `--tile`; màu glyph dark: `--dark-glyph`) + Contents.json `appearances`. Master là artwork đầy đủ → tự vẽ bản dark nếu brief cần |
| Android | Adaptive: foreground + background 108dp (vùng an toàn Ø66), monochrome cho themed icon (13+); legacy 48dp ở 5 density; Play Store 512 vuông không bo | Đủ cả; foreground tự co theo vùng mực của glyph (~50dp) |
| macOS | Squircle ~824 trong canvas 1024, có thể có bóng nhẹ; .icns | iconset + icns (không bóng — thêm vào master nếu muốn) |
| Windows | .ico đa size 16–256; tile Store dùng PNG từ `png/` | app.ico |
| Web | favicon.ico 16/32/48, favicon.svg, apple-touch 180 opaque, manifest 192/512 + maskable 512 (nội dung trong vòng Ø80%) | Đủ + head.html |
| UI web/app | SVG currentColor, sprite `<symbol>`; PNG @1x/2x/3x cho native; SVG editable | `ui` target (`ui/svg/`, `ui/editable/`, `ui/sprite.svg`) |
| Figma / Inkscape / Illustrator | Màu hex cụ thể (không `currentColor`), `width`/`height` khớp `viewBox`, không lồng `<svg>` (dùng `<g id="glyph">`), giữ stroke sống & tách layer theo nhóm/hình cơ bản | `svg/<name>-editable.svg`, `svg/<name>-tile*.svg`, `ui/editable/*.svg` |

## §Web — favicon nhỏ

Favicon 16 px gần như luôn cần **bản vẽ riêng** (`--small`): 1–2 hình khối, nét ≥ 2px ở 16, tương phản mạnh,
không khoảng hở nhỏ. Xem `render.py mark-16.svg --sizes 16,32` phóng to bằng pixel zoom của board trước khi xuất.

## Kiểm tra sau khi xuất

1. Mở vài file bằng công cụ đọc ảnh: `ios/.../AppIcon-1024.png`, `android/.../ic_launcher_foreground.png` (glyph nằm trong vùng an toàn?), `web/favicon-16x16.png`, một PNG `ui`.
2. Đọc `kit/README.md`, bổ sung ghi chú đặc thù (màu thương hiệu, cách đặt tên, licence của người dùng).
3. Báo người dùng: đường dẫn `kit/` và `kit.zip` (đầy đủ), các nhóm file chính, snippet tích hợp (head.html / sprite / Android manifest), và những gì chưa làm (vd: dark/tinted iOS, bóng macOS) nếu có.
