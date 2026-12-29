# Pha 5 — Audit, render, tinh chỉnh

Pha này chia thành 2 bước tương ứng với 2 chặng của quy trình:

- **Pha 5a (Chặng 1 — trước checkpoint, cho cả 3 concept):** Kiểm tra kỹ thuật nhanh để chắc chắn 3 concept sạch lỗi trước khi ghép lên `board.png` — **không xuất 3 ảnh PNG lẻ**:
  ```bash
  python scripts/audit.py concepts/*.svg --preset ui24 --style outline
  ```
  Đảm bảo **0 `ERROR`** (sai `viewBox`, thiếu thuộc tính, `<text>`/raster/filter…), sau đó chạy thẳng `sheet.py` ở Pha 6 để xuất **1 ảnh `board.png` duy nhất** và mở `board.png` kiểm tra tổng thể (không bị vỡ/cắt mép). Nếu có concept lỗi rõ rệt thì sửa SVG và xuất lại `board.png`.

- **Pha 5b (Chặng 2 — sau khi người dùng đã chọn, cho concept thắng cuộc):** Tinh chỉnh sâu tối thiểu **2 vòng lặp** cho concept được chọn (và cho toàn bộ bộ icon nếu là Icon set):

## Vòng lặp (Pha 5b)

```bash
python scripts/audit.py concepts/<chosen>.svg --preset ui24 --style outline --overlay renders/
python scripts/render.py concepts/<chosen>.svg --out-dir renders --sizes 16,24,32,256 --color "#111111"
python scripts/render.py concepts/<chosen>.svg --out-dir renders/dark --sizes 24,256 --bg "#18181B" --color "#FAFAFA"
python scripts/library.py compare <concept gần nhất> --style outline --add concepts/<chosen>.svg --out renders/cmp-chosen.png
```
*(Nếu là Icon set đã vẽ đủ bộ, thêm `--set` vào `audit.py icons/*.svg`.)*

Rồi **mở bằng công cụ đọc ảnh** và nhìn: overlay (lưới/keyline), 16 và 24 px, nền tối, cmp (cạnh các bộ chuẩn).
Viết cho mình 2–4 nhận xét cụ thể mỗi concept ("đầu nét trên dính vào khung ở 16 px", "nặng hơn neighbors"), sửa, lặp.

## Đọc kết quả audit.py

| Mục | Nghĩa | Hành động |
|---|---|---|
| ERROR | sẽ hỏng ở đâu đó (thiếu viewBox, text, raster, script) | Bắt buộc sửa |
| WARN | lỗi khả năng cao (stroke lẫn, filter, transform, ra ngoài live area, trọng lượng lệch thư viện, lệch bộ) | Sửa, hoặc ghi lý do có chủ đích |
| INFO | cần mắt người (offset tâm, blur cao, margin lớn) | Nhìn overlay/pixel zoom rồi quyết |
| coverage | tỉ lệ mực = trọng lượng thị giác | So với khoảng của style (thư viện) và với các icon cùng bộ (`--set`) |
| blur | % pixel khử răng cưa ở size gốc | Cao → nét không nằm trên pixel grid; dời trục stroke sang .5 / nguyên |
| margins | khoảng cách mực tới 4 mép (đơn vị grid) | < padding → chật; quá lớn → icon trông bé |

## Checklist bằng mắt

**Nhận diện**
- [ ] Che tên đi, nhìn 24 px: còn đoán đúng nghĩa không?
- [ ] Không bị nhầm với icon phổ biến khác nghĩa trong cùng giao diện.

**Size nhỏ**
- [ ] 16 px pixel zoom: các phần tách biệt, không thành vệt xám; khoảng hở còn thấy.
- [ ] Bỏ được chi tiết nào mà không mất nghĩa? Bỏ đi.

**Đồng bộ**
- [ ] Cạnh neighbors (board/compare): cùng độ đậm, cùng kích thước cảm nhận, cùng độ bo.
- [ ] Stroke, cap, join, bán kính đúng ngữ pháp.

**Hình học & quang học**
- [ ] Cân giữa về thị giác (mass centre), lệch có chủ đích được ghi lại.
- [ ] Góc chéo 45°/30° sạch, không có góc 'gần đúng'.
- [ ] Giao điểm không tạo cục đậm.

**Màu & nền**
- [ ] Nền tối: vẫn rõ (UI: currentColor đảo màu đúng).
- [ ] App icon: đọc được trên hình nền sáng và tối, sống qua mask tròn.
- [ ] Không truyền nghĩa chỉ bằng màu.

## Sửa lỗi thường gặp

| Triệu chứng | Nguyên nhân | Sửa |
|---|---|---|
| Nét mờ, nhoè ở 24 px | Trục stroke 2 nằm ở .5 (hoặc stroke 1 nằm ở nguyên) | Dời toạ độ nửa đơn vị |
| Icon trông to/đậm hơn bộ | Coverage cao, chạm mép | Thu về keyline, giảm phần tô, khoảng hở lớn hơn |
| Icon trông bé | Margin lớn, hình mảnh | Dùng hết keyline của hình thể |
| 16 px thành cục | Quá nhiều phần tử, khoảng hở < 1.5 | Bản small riêng: ít phần tử, nét dày, hình to |
| Lệch trái/phải | Mass centre lệch (tam giác, chữ L) | Dịch theo mass centre |
| File nặng, số dài | Xuất từ editor | Làm tròn, gộp path, bỏ transform; `export_kit` tự clean |

## Ghi lại

Cuối pha 5, thêm vào `03-ideas.md` (hoặc `05-notes.md`) 1–3 dòng mỗi concept: đã sửa gì, WARN nào còn lại và vì sao.
Những ghi chú này dùng lại khi trình bày.
