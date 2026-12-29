# Pha 1 — Brief

Mục tiêu: đủ thông tin để mọi quyết định sau (style, grid, ẩn dụ, kit) có căn cứ. Brief tốt nhất là ngắn.

## Câu hỏi cốt lõi (chọn những câu chưa có câu trả lời)

| Nhóm | Hỏi | Vì sao quan trọng |
|---|---|---|
| Chức năng | Icon đại diện cho *hành động*, *đối tượng*, *trạng thái* hay *thương hiệu*? | Hành động/đối tượng → ưu tiên quy ước; thương hiệu → ưu tiên khác biệt |
| Vị trí | Toolbar, tab bar, nút, menu, launcher, store, favicon, thông báo, marketing? | Quyết định size nhỏ nhất, preset, kit |
| Kích thước | Nhỏ nhất bao nhiêu px? (UI 16–24, favicon 16, launcher 48dp, notification 24dp) | Mức chi tiết tối đa |
| Bối cảnh | Nền sáng, tối hay cả hai? Có màu thương hiệu? Đi cùng chữ hay đứng một mình? | Màu, tương phản, aria-label |
| Bộ hiện có | Sản phẩm đang dùng bộ icon nào (Lucide, Material, tự vẽ)? Có file mẫu? | Nếu có → đó là luật: khớp grid/stroke |
| Cảm xúc | 3 tính từ (vd: thân thiện, chính xác, cao cấp) | Biến thành stroke/góc/bo/màu |
| Phạm vi | 1 icon, một bộ (bao nhiêu), app icon, favicon? Nền tảng: iOS/Android/web/desktop? | Kit target |
| Tên hiển thị | Tên app/website (cho manifest PWA, nhãn dưới icon launcher) | Kit web/app |
| Ràng buộc | Hạn chót, thứ cần tránh, đối thủ, bản quyền | |

## Mặc định chạy thẳng (không dừng hỏi trước)

Mục tiêu của Chặng 1 là ra nhanh **3 concept + `board.png`** để người dùng chọn trước, nên **không dừng ở Pha 1 để hỏi**.
Đọc yêu cầu, điền những gì đã biết; phần còn thiếu thì tự đặt giả định mặc định hợp lý, ghi rõ vào mục `Giả định` của `01-brief.md` rồi chạy thẳng tới Pha 6 (nhắc lại các giả định này ở tin nhắn checkpoint để người dùng xác nhận cùng lúc):

> 1. Vị trí & kích thước: *(mặc định: UI 24 px, nền sáng + tối)*
> 2. Bộ icon / style: *(mặc định: style outline 2px bo tròn kiểu Lucide)*
> 3. Ba tính từ cảm xúc: *(mặc định: rõ ràng, thân thiện, hiện đại)*
> 4. Nền tảng xuất kit: *(mặc định: SVG + PNG; app icon thì iOS/Android/web)*

Chỉ hỏi trước (tối đa 4 câu trong một tin nhắn) nếu yêu cầu quá mơ hồ đến mức không thể đoán nổi icon đại diện cho điều gì.

## Chuyển tính từ → quyết định hình

| Tính từ | Stroke / hình | Góc | Màu / chất |
|---|---|---|---|
| Thân thiện, vui | stroke dày hơn (2–2.5), hình tròn, tỉ lệ mập | bo lớn, cap tròn | màu ấm, duotone |
| Chính xác, kỹ thuật | stroke mảnh (1.5), hình học thẳng, góc 45/90 | bo nhỏ hoặc vuông, cap butt | đơn sắc, tương phản cao |
| Cao cấp, tinh tế | stroke mảnh, nhiều khoảng thở, ít chi tiết | bo vừa, nhất quán | trung tính, một accent |
| Mạnh, năng động | solid, đường chéo, góc nhọn | vuông/sharp | màu bão hoà, gradient mạnh |
| Hoài cổ, game | pixel, hình khối | không bo | bảng màu giới hạn |
| Tự nhiên, thủ công | đường hơi không đều, hand-drawn | mềm | đất, giấy |

## Template `01-brief.md`

```markdown
# Brief — <tên icon/dự án>
- Loại việc: UI icon | Icon set (n icon) | App icon | Favicon | Color icon
- Đại diện cho: <hành động/đối tượng/trạng thái/thương hiệu> — "<một câu>"
- Vị trí & size nhỏ nhất: <toolbar 24 px…>; nền: <sáng/tối/cả hai>
- Bộ hiện có / style mục tiêu: <Lucide outline 24/2 | tự do>  → preset: <ui24…>
- Tính từ: <a>, <b>, <c>  → hệ quả hình: <stroke, góc, màu>
- Màu: <currentColor | brand #…>
- Nền tảng / kit: <svg, png, web, ios, android, macos, windows, ui sprite>
- Ràng buộc / tránh: <…>
- Giả định (chưa được xác nhận): <…>
```
