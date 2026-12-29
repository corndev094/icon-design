# Pha 2 — Nghiên cứu

Mục tiêu: biết *quy ước* (để icon đọc được ngay) và *khoảng trống* (để icon không nhạt). 10–15 phút, không hơn.

## 1. Đọc thư viện tham chiếu

Thư viện nằm ở `assets/library/` (`catalog.json` + `svgs-*.json`, đóng gói từ `svg/<lib>/<variant>/<concept>.svg`): 37 khái niệm phổ biến
(home, search, settings, user, heart, star, bell, calendar, camera, mail, lock, trash, download, upload, cloud,
folder, file, chat, phone, map-pin, cart, play, edit, check, close, plus, menu, share, image, bookmark, clock,
eye, globe, sun, moon, bolt, gift) vẽ bởi từng bộ/biến thể, cộng 16 brand glyph.

```bash
python scripts/library.py libs                      # bộ nào, biến thể nào, style gì, licence
python scripts/library.py stats --style outline     # quy ước định lượng của style
python scripts/library.py compare bell --out 02-research/compare-bell.png            # một khái niệm, mọi style
python scripts/library.py compare bell --style outline --out x.png --add concepts/a.svg   # đặt icon của bạn vào giữa
python scripts/library.py show lucide/outline/bell phosphor/duotone/bell             # xem mã SVG trực tiếp
python scripts/library.py search --lib phosphor --variant duotone --format code      # lấy mã SVG (hoặc --format paths)
```

Mở ảnh compare và *nhìn*. Đọc 2–3 file SVG của bộ gần nhất với style mục tiêu để học cách họ dựng (cấu trúc path,
cách bo góc, cách xử lý giao điểm).

### Bản đồ style → bộ tham chiếu

| Style | Bộ / biến thể nên xem | Quy ước chính (từ `stats`) |
|---|---|---|
| outline 2px tròn | lucide/outline, feather/outline, tabler/outline | grid 24, stroke 2, cap/join round, margin ≈1–2, coverage ≈0.20–0.24 |
| outline mảnh | heroicons/outline, iconoir/regular, phosphor/light | stroke 1.5, coverage ≈0.16 |
| outline dạng fill (filled outlines) | material/*, fluent/regular, octicons/24, bootstrap/regular | đường viền là path fill — kiểm soát độ dày chính xác hơn, không phụ thuộc stroke |
| solid / glyph | heroicons/solid, material/*-fill, phosphor/fill, tabler/filled, fluent/filled | coverage ≈0.32–0.40; khoảng hở (counter) ≥ 1.5px ở 24 |
| micro / compact | heroicons/mini (20), heroicons/micro (16), bootstrap (16) | ít chi tiết, gần như chạm mép |
| duotone | phosphor/duotone | lớp nền opacity .2 + outline |
| pixel | pixelarticons | ô 2px trên lưới 24, blur = 0 |
| flat colour | fluent-emoji/flat | 3–6 màu, mảng phẳng, không viền |
| gradient / 3D mềm | fluent-emoji/color | gradient, highlight, bóng nhẹ |
| brand glyph | simple-icons | một màu, lấp đầy 24 grid |
| Các style khác (isometric, hand-drawn, skeuomorphic, glass, clay 3D, sticker, line-color) | không có trong thư viện → xem công thức trong `styles.md` | |

Licences: ISC/MIT/Apache-2.0/CC0 — dù vậy, thư viện là để **học**, không chép vào sản phẩm (luật 7 trong SKILL.md).

## 2. Nếu có bộ icon hiện tại

Bộ hiện tại thắng mọi sở thích. Lấy 3–5 icon của bộ đó (người dùng cung cấp hoặc tìm trong thư viện nếu là bộ phổ biến),
chạy `audit.py <các icon> --set` để đọc grid/stroke/coverage của họ, ghi thành "luật dựng" trong `02-research.md`.

## 3. Quy ước vs sáo rỗng

- **Quy ước** (giữ): hình đã thành nghĩa — kính lúp/search, bánh răng/settings, chuông/notification, thùng rác/delete,
  mũi tên xuống khay/download. Phá quy ước của icon *chức năng* làm người dùng phải đoán.
- **Sáo rỗng** (tránh hoặc làm mới): hình ai cũng dùng cho icon *thương hiệu/app* của ngành — bóng đèn/ý tưởng,
  tên lửa/startup, khiên/bảo mật, địa cầu/toàn cầu, mũi tên lên/tăng trưởng, chiếc lá/eco. Nếu buộc dùng, đổi
  hình thể, góc nhìn hoặc kết hợp với một yếu tố riêng.

## 4. Bản đồ ẩn dụ

Từ brief, viết nhanh 4 cột, mỗi cột 4–8 mục:

| Danh từ (vật thể) | Động từ (hành động) | Trạng thái / cảm giác | Hình thể / hình học |
|---|---|---|---|
| la bàn, bản đồ, ghim | tìm, đi, dẫn | an tâm, khám phá | mũi tên, đường cong, giao điểm, vòng tròn |

Giao điểm giữa các cột là nguồn ý tưởng cho pha 3.

## Template `02-research.md`

```markdown
# Research — <tên>
## Quy ước style mục tiêu (library.py stats)
grid …, stroke …, cap/join …, margin …, coverage … (khoảng …)
## Bộ tham chiếu đã xem
- compare-<concept>.png: <quan sát 2–3 dòng>
## Luật dựng (nếu có bộ hiện tại)
## Quy ước phải giữ
## Sáo rỗng cần tránh
## Bản đồ ẩn dụ
```
