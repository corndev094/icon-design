# Pha 3 — 8–12 ý tưởng một câu

Mục tiêu: rộng trước, hẹp sau. Viết bằng chữ rẻ hơn vẽ bằng SVG — loại ý yếu ở đây.

## Định dạng mỗi ý (đúng một câu)

`<số>. <Tên ngắn> — <hình thể chính> + <chi tiết phân biệt>, vì <lý do hợp brief>.`

Ví dụ (brief: icon "lưu offline" cho app đọc sách):
1. Mũi tên vào sách — cuốn sách mở + mũi tên xuống ở gáy, vì gộp "tải" và "sách" trong một khối.
2. Đám mây gạch chéo — đám mây có vạch chéo, vì "không cần mạng" là lợi ích người dùng hiểu ngay.
3. Ruy băng đánh dấu có mũi tên — bookmark rỗng chứa mũi tên xuống, vì hợp với bộ icon bookmark sẵn có.

## Chiến lược để trải đều (mỗi chiến lược ít nhất 1 ý)

| Chiến lược | Câu hỏi gợi | Ví dụ "thông báo" |
|---|---|---|
| Literal | Vật thể quen thuộc nhất là gì? | chuông |
| Ẩn dụ | Vật gì *giống* ý này? | phong bì có chấm, loa |
| Hành động | Động tác/chuyển động nào? | sóng âm toả ra |
| Trạng thái | Trước/sau, bật/tắt, có/không? | chuông có chấm đỏ, chuông gạch |
| Bộ phận thay toàn thể | Một chi tiết đủ gợi cả vật? | quả lắc chuông |
| Kết hợp | Hai vật quen ghép thành nghĩa mới? | chuông + đồng hồ = nhắc lịch |
| Hình học / ký tự | Chữ cái, số, ký hiệu trừu tượng? | "!" trong vòng tròn |
| Không gian âm | Ý thứ hai ẩn trong khoảng trống? | khoảng trống trong chuông thành chữ cái |

## Chấm nhanh (0–2 mỗi tiêu chí, ghi cạnh mỗi ý)

- **N** Nhận diện: người lạ đoán đúng nghĩa trong 1 giây?
- **K** Khác biệt: không trùng icon phổ biến khác nghĩa (vd "share" vs "nodes")?
- **S** Sống ở size nhỏ nhất: ≤ 3 phần tử chính, khoảng hở ≥ 1.5 px ở 24?
- **B** Hợp bộ / brief: cùng ngữ pháp với neighbors, đúng tính từ?

Icon chức năng: trọng số N, S cao. Icon app/thương hiệu: trọng số K cao.

## Chọn 3 hướng

Chọn 3 ý điểm cao **thuộc 3 chiến lược khác nhau** — một "an toàn/quy ước", một "cân bằng", một "táo bạo".
Không chọn 3 biến thể của cùng một hình. Ghi một câu vì sao chọn mỗi ý.

## Template `03-ideas.md`

```markdown
# Ideas — <tên>
| # | Ý tưởng (một câu) | Chiến lược | N | K | S | B | Σ |
|---|---|---|---|---|---|---|---|
| 1 | … | literal | 2 | 0 | 2 | 2 | 6 |
…
## Chọn
- A (an toàn): #… — vì …
- B (cân bằng): #… — vì …
- C (táo bạo): #… — vì …
```

Trong tin nhắn cho người dùng: in gọn danh sách 8–12 dòng + 3 hướng đã chọn, rồi tiếp tục dựng (không cần chờ, trừ
khi người dùng đã yêu cầu duyệt ý tưởng trước).
