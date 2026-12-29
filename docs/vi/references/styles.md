# Thể loại icon (styles)

Mỗi style: khi nào dùng, quy ước dựng, bộ tham chiếu trong thư viện (`library.py compare <concept> --style <style>`),
preset gợi ý. Style không có trong thư viện có công thức dựng riêng ở cuối.

## Mục lục
- Có trong thư viện: outline · solid · duotone · pixel · flat-color · gradient-color · brand-glyph
- Công thức thêm: line-color · rounded/sharp · isometric · hand-drawn · skeuomorphic · glass · clay/3D mềm · sticker · animated
- 10 phong cách vẽ: collage · origami · vector-illustration · flat-illustration · minimalist · geometric · abstract · doodle · cartoon · negative-space

---

## outline (line)
- **Dùng:** UI mặc định — toolbar, nav, menu, form. Nhẹ, trung tính, hợp nền sáng/tối.
- **Quy ước:** grid 24, stroke 2 (thân thiện) hoặc 1.5 (tinh tế), cap/join round, coverage ≈0.16–0.24.
- **Tham chiếu:** lucide/outline, feather/outline, tabler/outline (2px); heroicons/outline, iconoir/regular, phosphor/light|regular (1.5); material/outlined|rounded|sharp, fluent/regular, octicons/24 (filled-outline).
- **Preset:** `ui24`, `ui24-light`, `ui20`, `ui16`.

## solid (glyph)
- **Dùng:** trạng thái active/selected (tab bar đang chọn), size rất nhỏ, nhấn mạnh, nền ảnh.
- **Quy ước:** fill currentColor, coverage ≈0.32–0.40, counter ≥ 1.5 ở grid 24, chi tiết bên trong là khoảng âm.
- **Tham chiếu:** heroicons/solid|mini|micro, material/*-fill, phosphor/fill, tabler/filled, fluent/filled, bootstrap/fill, iconoir/solid.
- **Preset:** `solid24`.

## duotone
- **Dùng:** sản phẩm thân thiện, marketing trong app, tính năng nổi bật; thêm chiều sâu mà vẫn một màu.
- **Quy ước:** outline đầy đủ + lớp fill cùng màu opacity .15–.25 cho *một* mảng chính (không tô mọi thứ).
- **Tham chiếu:** phosphor/duotone. **Preset:** `duotone24`.

## pixel
- **Dùng:** game, retro, dev tool vui, thương hiệu 8-bit.
- **Quy ước:** chỉ rect/đường h-v toạ độ nguyên, `shape-rendering="crispEdges"`, blur = 0 khi render ở size gốc; phóng theo bội số nguyên (16→32→48).
- **Tham chiếu:** pixelarticons/regular (ô 2px trên 24). **Preset:** `pixel16`.

## flat-color
- **Dùng:** empty state, onboarding, danh mục, marketing, sticker, emoji-like.
- **Quy ước:** 3–6 màu phẳng, một nguồn sáng giả định (mảng sáng/tối cùng phía), không viền hoặc viền rất đều; vẫn đọc được khi chuyển xám.
- **Tham chiếu:** fluent-emoji/flat. **Preset:** `color48`.

## gradient-color (soft 3D)
- **Dùng:** hero, app icon, minh hoạ cao cấp.
- **Quy ước:** gradient tuyến tính/radial cùng họ màu, highlight ở mép trên, bóng đổ mềm *vẽ bằng hình* (ellipse mờ dần bằng gradient opacity) — không dùng `<filter>`. Nặng hơn về byte, chấp nhận được.
- **Tham chiếu:** fluent-emoji/color.

## brand-glyph
- **Dùng:** nút đăng nhập/xã hội, tích hợp. **Luôn dùng file chính thức của thương hiệu**, không tự vẽ lại logo người khác.
- **Tham chiếu:** simple-icons/brand (quy ước: một màu, lấp đầy 24, không padding).

---

## Công thức cho style không có trong thư viện

### line-color (outline + accent)
Outline currentColor như `ui24` + *một* mảng fill màu accent (hoặc một nét màu) ở phần mang nghĩa. Accent lệch nhẹ khỏi đường viền (offset 1–1.5) tạo cảm giác in lệch. Giữ 2 màu tối đa.

### rounded vs sharp
Cùng hình, khác bán kính: rounded (rx 2–3, cap round) = thân thiện; sharp (rx 0, cap butt/square, join miter) = kỹ thuật/thời trang. So material/outlined vs rounded vs sharp bằng `library.py compare home --style outline`.

### isometric
Trục 30°: vector x = (cos30, sin30) ≈ (0.866, 0.5). Hộp: 3 mặt, sáng nhất trên, tối nhất bên phải (hoặc trái, nhất quán). Grid gợi ý 48 hoặc 64; dùng màu phẳng 3 sắc độ cho 3 mặt. Không hợp UI 16–24 px.

### hand-drawn
Path có độ cong nhỏ, đầu nét hơi lệch, độ dày thay đổi nhẹ (vẽ bằng path fill có hai mép lệch 0.2–0.4, hoặc stroke 2 với nét nối không khép kín). Giữ ngữ pháp *không đều có chủ đích*: mọi icon cùng mức "run tay".

### skeuomorphic
Mô phỏng vật liệu (kim loại, giấy, kính): nhiều lớp gradient, highlight, bóng tiếp xúc. Chỉ cho app icon/hero ≥ 64 px; luôn có bản đơn giản hoá cho 16–32.

### glass (glassmorphism)
Nền gradient + mảng trắng opacity .2–.35 có viền trắng .5 mảnh ở mép trên-trái; bóng mờ bên dưới bằng ellipse gradient. Không dùng blur filter — giả lập bằng gradient.

### chất liệu và hiệu ứng (gold-foil, wood, neon-glow, watercolor…)
Vẽ glyph phẳng, khối rõ, rồi phủ bằng `shade.py` (Pha 5c, `08-shader.md`; danh mục ở `09-effects.md`). PNG chỉ dùng từ 64 px.

### clay / 3D mềm
Hình bo rất lớn, gradient radial từ sáng (trên-trái) sang tối (dưới-phải), highlight elip nhỏ, bóng đáy mềm. Bảng màu pastel.

### sticker
Flat-color + viền trắng dày (≈ 1/12 kích thước) bao ngoài + bóng nhẹ; vẽ viền bằng một bản copy hình nở ra (path offset), không bằng stroke lớn đè.

### animated
Giao SVG tĩnh trước. Hoạt ảnh nên làm ở tầng sử dụng (CSS trên `stroke-dashoffset`, transform-origin) hoặc Lottie; giữ mỗi path là một phần tử riêng có id để animate.

---

## 10 phong cách vẽ (vẽ lại SVG, không phải bộ lọc)

Các tên này đổi **cách dựng hình**, nên `shade.py --fx <tên>` chỉ báo quay về đây. Cách làm chung: lấy concept đã chọn, giữ nguyên ẩn dụ
và keyline, dựng lại theo công thức, rồi audit và render như mọi SVG khác. Vẽ xong vẫn phủ thêm hiệu ứng được.

### `collage` — cắt dán
- 3–6 mảnh giấy khác màu, mép cắt thẳng lệch 2–6°, chồng lên nhau 5–10%; mỗi mảnh là một `<path>` riêng.
- Một mảnh mang nghĩa chính, các mảnh còn lại là nền hoặc dấu nhấn. Bảng 3–4 màu, có một màu đậm.
- Phủ thêm: `paper-texture`, `drop-shadow` hoặc `halftone` cho cả hình. Preset `color48`.

### `origami` — gấp giấy
- Chỉ đa giác cạnh thẳng, 5–12 mặt, các mặt dùng chung đỉnh (toạ độ trùng khít để không hở).
- Một tông màu, 3–5 sắc độ theo hướng gấp: mặt ngửa lên trái sáng nhất, mặt khuất tối nhất; nếp gấp là ranh giới hai sắc, không vẽ nét.
- Không bo góc. Thêm một mặt gấp ngược để lộ "mặt sau" màu khác.

### `vector-illustration` — minh hoạ vector
- 5–9 màu, mỗi khối có 3 lớp: nền, bóng, sáng; gradient tuyến tính nhẹ trong từng khối. Một nguồn sáng.
- Có tiền cảnh, vật chính, hậu cảnh đơn giản; vật chính chiếm ≥ 60%. Chỉ từ 64 px; cần bản `-small`.

### `flat-illustration` — minh hoạ phẳng
- Như `flat-color` nhưng có bối cảnh nhỏ (mặt đất, bóng elip, 1–2 vật phụ). 4–6 màu phẳng, không gradient, không viền.
- Bóng là mảng cùng tông đậm hơn 12–18%, cắt thẳng theo một góc 45°.

### `minimalist` — tối giản
- Bỏ dần từng nét tới khi bỏ thêm là mất nghĩa: thường còn 1–3 hình. Một màu, một độ dày nét, khoảng trống ≥ 40% khung.
- Kiểm tra bằng cách che nhãn: người lạ vẫn gọi đúng tên.

### `geometric` — hình học
- Chỉ hình tròn, vuông, tam giác, cung 90°/180°; kích thước theo bội của một mô-đun (4 ở lưới 24, 8 ở lưới 48).
- Cạnh thẳng hàng hoặc tiếp xúc nhau; góc chỉ 0/45/90° (hoặc 30/60°, chọn một hệ). 1–3 màu.

### `abstract` — trừu tượng
- Vẽ *tính chất* thay cho đồ vật: hội tụ, lan toả, cân bằng, dòng chảy. 2–5 khối, một nhịp lặp hoặc một tương phản lớn/nhỏ.
- Hợp app icon và thương hiệu, không hợp icon chức năng. Viết một câu nối hình với ý; không viết được thì bỏ.

### `doodle` — vẽ nguệch ngoạc
- Stroke sống 2–2.5 (lưới 24), cap/join round, nét hơi cong thay cho thẳng, đầu nét vượt giao điểm 0.5–1, đường khép không kín hẳn.
- Thêm 1–3 dấu phụ (tia, chấm, gạch xoắn). Mọi icon trong bộ run tay cùng mức. Phủ thêm: `sketch-outline`, `pencil`, `chalk`.

### `cartoon` — hoạt hình
- Tỉ lệ phóng đại (phần mang nghĩa to hơn 20–40%), góc bo lớn, viền đậm 2.5–3.5 đều nhau, 3–4 màu tươi.
- Một mảng bóng cắt gọn và một vệt sáng trắng; có thể thêm mắt/miệng nếu brief vui. Phủ thêm: `comic`, `pop-art`.

### `negative-space` — khoảng âm
- Hai ý trong một hình: khối đặc là ý một, khoảng trống bên trong là ý hai. Khoét bằng `fill-rule="evenodd"`, không vẽ đè màu trắng.
- Khe hở và phần trống ≥ 1.5 ở lưới 24; hình âm phải tự đọc được khi đảo màu. Một màu. Kiểm tra ở 16 px trước tiên.
