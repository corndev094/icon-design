# Pha 4 — Dựng concept bằng SVG

## Mục lục
1. Lưới, live area, keyline
2. Stroke icon (outline)
3. Filled icon (solid, filled-outline)
4. Hiệu chỉnh quang học
5. Mẫu code SVG
6. App icon / favicon
7. Bộ icon (Set)
8. Checklist trước khi audit

---

## 1. Lưới, live area, keyline

`scaffold.py --list` cho các preset. Với grid 24 (chuẩn UI):

- **Canvas** 24×24, **padding** 2 → **live area** 20×20 (2..22). Chi tiết mảnh (tia, ăng-ten) được phép lấn vào padding tối đa 1.
- **Keyline** (để các hình khác nhau có cùng *trọng lượng*): tròn Ø20; vuông 18×18; chữ nhật đứng 16×20; chữ nhật ngang 20×16.
  Hình tròn dùng toàn bộ Ø20, hình vuông nhỏ hơn (18) vì góc vuông chiếm nhiều diện tích thị giác hơn.
- `audit.py x.svg --overlay out.png` vẽ đủ các keyline này lên bản phóng to — dùng nó thay cho đoán.

Grid khác: 20 (pad 2 → live 16), 16 (pad 1 → live 14), 32 favicon (pad 1–2), 1024 app (xem §6), 108 Android adaptive (safe Ø66).

## 2. Stroke icon (outline)

- Toàn bộ thuộc tính stroke đặt **trên thẻ `<svg>` gốc**: `fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`. Phần tử con không đặt lại (trừ ngoại lệ có chủ đích).
- **Đặt trục stroke trên nửa pixel khi stroke lẻ, trên pixel nguyên khi stroke chẵn.** Stroke 2: đường ngang tại y=12 (phủ 11–13, nét); stroke 1 hay 1.5: y=11.5 hoặc 12.25 tuỳ — kiểm bằng pixel zoom.
- Bán kính hình tròn có stroke: `r = (đường kính keyline − stroke)/2` → Ø20, stroke 2 → r=9.
- Bo góc: một hoặc hai giá trị cho cả bộ (vd rx=2 cho khung, rx=1 cho chi tiết). Bo trong ≈ bo ngoài − stroke/2.
- Khoảng hở giữa hai nét song song ≥ stroke (2 ở grid 24) — nhỏ hơn sẽ dính khi ở 16 px.
- Đầu nét hở cách nét khác ≥ 1.5–2 đơn vị.
- Góc chéo ưu tiên 45°; tránh 43° hay 47° (trông như lỗi).
- Mỗi icon 1–6 phần tử. Tách path/shape theo *ý* (`<circle>`, `<rect>`, `<path>` hoặc nhóm `<g id="…">`) và giữ **stroke sống** (không outline stroke thành fill) — để người dùng mở trong Figma/Inkscape có thể sửa trực tiếp độ dày nét, bo góc hoặc di chuyển từng phần.

## 3. Filled icon (solid, filled-outline)

- `fill="currentColor"` trên gốc. Lỗ/khoảng trống: dùng path con với `fill-rule="evenodd"` hoặc hướng vẽ ngược, không đè hình trắng.
- Counter (khoảng trống trong) ≥ 1.5–2 đơn vị ở grid 24; ở 16 px phải còn thấy.
- Bản solid của một outline: không chỉ "tô kín" — thường phải đổi chi tiết bên trong thành khoảng âm (vd solid bell: quả lắc tách khỏi thân bằng khe 1.5).
- Filled-outline (kiểu Material/Fluent): vẽ đường viền là path fill có độ dày chính xác — bền nhất khi chuyển đổi, nhưng sửa khó hơn; chỉ dùng khi bộ hiện tại làm thế.

## 4. Hiệu chỉnh quang học

| Hiện tượng | Sửa |
|---|---|
| Tròn trông nhỏ hơn vuông cùng kích thước | Tròn dùng keyline Ø20, vuông 18 |
| Tam giác (play) trông lệch trái | Dịch sang phải ~1/12 chiều rộng (mass centre, không phải bbox) |
| Đường ngang trông dày hơn đường dọc | Ở icon lớn/solid: giảm đường ngang ~5–8% |
| Hình nhọn (sao, mũi tên) trông nhỏ | Cho đỉnh vượt keyline một chút |
| Phần trên/dưới nặng | Đặt tâm thị giác cao hơn tâm hình học một chút (≈ 0.25–0.5 đơn vị) |
| Giao điểm stroke tạo "cục" đậm | Cắt hở (gap) hoặc giảm số nét gặp tại một điểm |

`audit.py` báo `centre-offset` (bbox) và `mass_center_offset` (JSON) — lệch có chủ đích thì ghi lý do.

## 5. Mẫu code SVG

Outline 24 (đúng chuẩn):
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="9"/>
  <path d="M12 7v5l3 2"/>
</svg>
```
Solid với lỗ (evenodd):
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
  <path fill-rule="evenodd" d="M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Zm0 4a1 1 0 0 0-1 1v4.4l3.2 2.1a1 1 0 1 0 1.1-1.7L13 11.3V8a1 1 0 0 0-1-1Z"/>
</svg>
```
Duotone:
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="9" fill="currentColor" stroke="none" opacity=".2"/>
  <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>
</svg>
```
Pixel 16: chỉ `<rect>` toạ độ nguyên, `shape-rendering="crispEdges"`, hoặc một `<path>` chỉ có lệnh h/v nguyên.

Mẹo path: dùng lệnh tương đối (`h v l a`) khi vẽ tay, cung tròn `a r r 0 0 1 dx dy`; làm tròn số ≤ 2 chữ số thập phân.
Viết comment ngắn tạm thời nếu cần, xoá trước khi xuất.

## 6. App icon / favicon

- **Master 1024** full-bleed vuông, *không* tự bo góc cho iOS (hệ thống mask). Nội dung chính trong vùng ~ 824 giữa (pad 100);
  glyph quan trọng nhất trong vòng tròn Ø ~ 600–700 để sống qua mọi mask (squircle, circle, teardrop của Android).
- Cách đơn giản nhất: vẽ **glyph** trên grid 24/48 rồi để `export_kit.py --tile "#màu"` (hoặc gradient `"#a,#b"`) đặt glyph lên nền và
  tự làm mọi biến thể. Chỉ vẽ master 1024 thủ công khi nền có hình minh hoạ riêng.
- Nền: màu đặc hoặc gradient 2 màu cùng họ; tránh ảnh, chữ dài, viền mảnh, chi tiết < 1/40 cạnh.
- **Bản small** (`-small.svg`, grid 16 hoặc 32): bỏ chi tiết, nét dày hơn, hình to hơn trong khung. Favicon 16 px là bài test khắc nghiệt nhất. Có thể để sang Chặng 2 (sau khi người dùng chọn 1 concept) rồi mới vẽ bản `-small.svg` cho concept được chọn, trừ khi cần kiểm chứng độ đọc ở 16 px ngay trên board.
- Android adaptive: foreground 108dp, chỉ phần trong Ø66 chắc chắn hiển thị; `export_kit` tự co glyph (0.44 canvas khi có tile).

## 7. Bộ icon (Set)

1. Viết "ngữ pháp" 6 dòng trước khi vẽ: grid, stroke, cap/join, bán kính góc (1–2 giá trị), góc chéo, mức chi tiết tối đa (số phần tử), quy tắc trạng thái (outline mặc định, solid khi active).
2. Ở Chặng 1 (Pha 4–6), chỉ dựng 3 concept cho **1 icon đại diện** (thường là icon khó nhất hoặc đặc trưng nhất của bộ) để người dùng chọn hướng và chốt ngữ pháp trước.
3. Sau khi người dùng chọn ở Checkpoint (Chặng 2): tinh chỉnh kỹ icon đã chọn, rồi vẽ cả bộ theo đúng ngữ pháp đó; dùng lại các mảnh giống nhau (cùng hình người, cùng khung tài liệu, cùng mũi tên) bằng cách chép đúng toạ độ.
4. `audit.py set/*.svg --set` — sửa mọi cảnh báo lệch stroke/cap/coverage; `library.py compare <concept> --add …` để so với bộ chuẩn.
5. Biến thể (outline/solid, 16/20/24) là các bản vẽ riêng, không phải scale — ít nhất cho size 16.

## 8. Checklist trước khi audit

- [ ] `viewBox` đúng preset (file editable xuất cho Figma/Inkscape có thêm `width`/`height` khớp `viewBox` và màu hex cụ thể thay `currentColor`)
- [ ] Thuộc tính stroke/fill ở gốc, `currentColor` cho UI master; giữ stroke sống & tách phần tử theo ngữ nghĩa (không flatten thành 1 path, không lồng `<svg>`)
- [ ] Không text/image/filter/transform thừa/clipPath/mask/use/style; số làm tròn
- [ ] Nằm trong live area, đúng keyline của hình thể
- [ ] Đã render và nhìn ở 24 px và 16 px
