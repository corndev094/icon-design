# Pha 6 — Checkpoint: cho xem concept và chọn

Mục tiêu: người dùng đánh giá 3 concept qua 1 ảnh tối giản chuẩn WCAG (hero sáng/tối, ngữ cảnh thực tế, đồng bộ), chọn một hướng, rồi mới tốn công tinh chỉnh sâu & làm kit.

## Tạo board

```bash
# UI icon: đặt giữa icon thư viện cùng style để thấy độ đồng bộ
python scripts/sheet.py \
  -c concepts/a-lantern.svg "Lantern" "Đèn lồng soi đường — ấm, gần gũi" \
  -c concepts/b-compass.svg "Compass" "La bàn — rõ ràng, quen thuộc nhất" \
  -c concepts/c-spark.svg   "Spark"   "Tia sáng — khoảnh khắc khám phá" \
  --kind ui --neighbors lucide/outline --recommend 2 --recommend-label "Đề xuất" \
  --title "Wayfinder — 3 concept" --subtitle "Icon điều hướng, tab bar 24 px, nền sáng/tối" --out board.png

# App icon / favicon: concept là SVG full-tile (hoặc tile tạm bằng export_kit --targets svg)
python scripts/sheet.py -c a.svg "..." "..." -c b.svg ... --kind app --shape squircle --out board.png
```

- `--neighbors`: chọn bộ khớp style (outline 2px → `lucide/outline`, 1.5 → `heroicons/outline`, solid → `heroicons/solid`, `material/rounded`…). Nếu sản phẩm có bộ riêng, bỏ qua tham số này.
- Với app icon mà concept chỉ là glyph: tạo tile SVG trước (`export_kit.py a.svg --tile "#…" --targets svg --out tmp-a` → dùng `tmp-a/svg/a-tile.svg`).
- Nhãn trên board theo ngôn ngữ người dùng (`--recommend-label`, tên, ý tưởng).

**Nhìn `board.png` trước khi gửi.** Nếu một concept rõ ràng yếu hơn hẳn (16 px chết, lệch bộ, vỡ hình), sửa SVG và xuất lại `board.png` trước — đừng gửi "concept độn".

## Tin nhắn checkpoint (mẫu)

**Chỉ xuất 1 file ảnh `board.png` duy nhất** (gộp cả 3 concept, không xuất/gửi 3 ảnh lẻ) và **hiển thị trực tiếp ảnh đó trong khung chat** để người dùng xem ngay (dùng cú pháp ảnh Markdown `![Concept board](...)`; nếu môi trường cần ảnh nằm trong thư mục artifact mới hiển thị được thì copy `board.png` sang đó để nhúng, đồng thời ghi rõ đường dẫn file `board.png` gốc), kèm nội dung:

```
Ba concept cho <tên>:
A · Lantern — đèn lồng: ấm, gần gũi; khác biệt nhất nhưng cần học một chút.
B · Compass — la bàn: nhận ra ngay ở 16 px, đồng bộ tốt với bộ Lucide.   ← đề xuất
C · Spark — tia sáng: nhẹ, gợi khám phá; hơi mảnh so với neighbors.

Đề xuất B vì <1–2 lý do theo brief: nhận diện, size nhỏ, đồng bộ>.
(Giả định đang dùng: <ghi ngắn nếu có giả định từ Pha 1, vd: UI 24 px, style Lucide outline 2px, xuất SVG + PNG>.)

Bạn chọn hướng nào, muốn chỉnh gì (hoặc cần sửa giả định nào)? Khi chốt, mình sẽ tinh chỉnh kỹ hướng được chọn<nếu là set: , vẽ tiếp cả bộ> rồi xuất bộ kit gồm <liệt kê ngắn theo brief: SVG sạch, PNG 16–1024, favicon/PWA, iOS, Android adaptive…>.
```

Quy tắc:
- Luôn gộp cả 3 concept vào **1 ảnh `board.png` duy nhất** và hiển thị trực tiếp trong khung chat (không gửi 3 ảnh lẻ).
- Đúng 3 concept, mỗi concept một dòng: tên — ẩn dụ — điểm mạnh — điểm yếu thật thà.
- Một đề xuất, có lý do gắn brief (không phải "đẹp nhất").
- Nếu Pha 1 có tự đặt giả định, ghi gọn 1 dòng để người dùng biết và sửa nếu cần.
- Hỏi một câu gộp: chọn/chỉnh/xác nhận. **Dừng và chờ.**

## Khi người dùng phản hồi

| Phản hồi | Làm |
|---|---|
| Chọn một concept (vd: "chọn B", "làm tiếp hướng B") | Chạy **Chặng 2**: Pha 5b (tinh chỉnh sâu ≥ 2 vòng, bản `-small` nếu cần, vẽ đủ bộ nếu là Icon set) → Pha 7 (xuất kit) |
| Chọn + chỉnh nhỏ ("nét dày hơn", "bỏ chấm") | Sửa, tinh chỉnh sâu (Pha 5b), gửi lại ảnh/board xác nhận hoặc xuất kit nếu người dùng bảo "sửa xong xuất luôn" |
| Ghép hai concept | Dựng bản lai như concept D, ghép board A/B/D, hỏi lại |
| Không thích cả ba | Hỏi 1–2 câu vì sao, quay pha 3 với hướng mới (ý tưởng mới, không biến thể cũ) |
| Không thể trả lời (chạy tự động) | Vẫn dừng ở checkpoint; mô tả bước tinh chỉnh + kit sẽ gồm gì |
