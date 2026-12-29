# Thiết kế logo

Cùng quy trình 2 chặng như icon (3 concept → `board.png` → người dùng chọn → tinh chỉnh → kit). File này chỉ ghi phần khác biệt.

## Brief: hỏi thêm
Điền những gì đã biết, phần còn lại tự giả định và ghi vào `01-brief.md`:
- Tên thương hiệu và cách viết chính xác, tagline (nếu có), ngành, khách hàng, đối thủ cần tránh giống.
- Nơi xuất hiện nhiều nhất: đầu trang web, app, biển hiệu, in ấn, thêu, avatar mạng xã hội.
- Ba tính từ về cá tính; màu phải giữ hoặc phải tránh.

Tên thương hiệu là thứ duy nhất không được đoán: thiếu tên mà logo cần chữ thì phải hỏi.

## Chọn loại logo

| Loại | Hợp với | Lưu ý |
|---|---|---|
| Wordmark | tên ngắn, riêng biệt (≤ 8 chữ) | chỉ biến tấu một chữ, không phải tất cả |
| Monogram | tên dài, avatar | không được đọc nhầm thành chữ khác |
| Pictorial (hình tượng) | tên gợi hình ảnh cụ thể | tránh sáo rỗng của ngành |
| Abstract (trừu tượng) | thương hiệu rộng hoặc quốc tế | cần một câu nối hình với ý |
| Mascot | trẻ em, đồ ăn, game, cộng đồng | cần bản nhỏ đơn giản hoá |
| Emblem (huy hiệu) | câu lạc bộ, trường học, cà phê, thủ công | chữ mất ở size nhỏ: vẽ thêm bản không chữ |
| Combination (biểu tượng + tên) | thương hiệu mới, mặc định an toàn | biểu tượng phải đứng một mình được |

3 concept phải khác nhau về **loại hoặc ý tưởng**, không chỉ khác phong cách. Sau đó chọn phong cách: khoảng âm, monoline, hình học/Bauhaus,
sọc retro, neon, pixel, serif sang trọng, chữ viết tay, gradient chồng lớp, brutalist, isometric, op-art, gia huy Nhật. Công thức của các phong cách dùng chung ở `styles.md`.

## Dựng hình
- **Khung:** biểu tượng, monogram, emblem: `viewBox` vuông (vd `0 0 96 96`). Wordmark và combination: `viewBox` ngang (vd `0 0 240 80`).
- **Chữ là path**, không dùng `<text>`. Tự vẽ, hoặc chuyển từ font có giấy phép cho dùng làm logo rồi chỉnh riêng. Báo người dùng tên font và giấy phép.
- **Khoảng cách chữ theo mắt:** *diện tích* giữa các chữ bằng nhau, không phải khoảng cách bằng nhau. Chữ tròn và nhọn (O, A, V) vượt đường chân/đỉnh một chút.
- **Đen trắng trước:** hình phải đứng được ở một màu trước khi thêm màu, gradient hay hiệu ứng. Tối đa 2–3 màu.
- **Màu chính để `currentColor`** trong các concept để board tự đổi màu trên nền tối; màu nhấn giữ mã hex. Logo dùng màu tối cố định sẽ chìm trên nền tối: phải có bản sáng.
- **Lockup:** chiều cao biểu tượng theo tỉ lệ đơn giản với chiều cao chữ hoa; khe giữa biểu tượng và tên không quá khoảng nửa bề ngang biểu tượng. Vùng trống quanh logo ≥ chiều cao một chữ chính hoặc một phần tư biểu tượng.
- Không bắt chước logo có sẵn. Bạn không kiểm tra được nhãn hiệu: nhắc người dùng tra cứu nhãn hiệu trước khi dùng thương mại.

## Lệnh
```bash
python scripts/audit.py concepts/*.svg
python scripts/sheet.py -c a.svg "Wordmark" "…" -c b.svg "Monogram" "…" -c c.svg "Combination" "…" --kind logo --recommend 3 --out board.png
python scripts/render.py master.svg --out-dir renders --sizes 32,64,128,512
python scripts/export_kit.py master.svg --targets svg,png,formats --name <brand> --out kit --zip
```
- Với logo ngang, `audit.py` cảnh báo `Non-square viewBox` và live area: bình thường, không cần sửa. Vẫn phải sửa mọi `ERROR`.
- PNG là ảnh vuông, logo ngang nằm giữa; cần cắt sát thì dùng SVG hoặc PDF.
- App icon và favicon làm từ **biểu tượng hoặc monogram**, không dùng cả wordmark: chạy riêng `export_kit.py symbol.svg --small … --tile … --app-name …` (`07-export.md`).

## Giao hàng
- `logo-horizontal.svg`, `logo-stacked.svg` (nếu có biểu tượng), `symbol.svg`, mỗi file xuất bằng lệnh trên.
- Bản một màu: kit tự tạo `-black` và `-white`; phải mở ra xem, vì các phần chỉ phân biệt bằng màu sẽ dính thành một khối. Vẽ lại những phần đó có khe hở.
- Ghi chú ngắn: mã màu hex, vùng trống, kích thước nhỏ nhất, tên font và giấy phép.

## Kiểm tra bằng mắt
- [ ] Người chưa biết tên vẫn đọc đúng.
- [ ] Rõ ở chiều cao 32 px (biểu tượng: 16 px), trên nền sáng và tối.
- [ ] Vẫn nhận ra khi chỉ còn màu đen.
- [ ] Khoảng cách chữ đều khi làm mờ hoặc nhìn ngược.
- [ ] Không có hình hay chữ ngoài ý muốn trong khoảng trống.
