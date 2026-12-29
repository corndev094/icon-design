[English](README.md) · **Tiếng Việt**

# icon-design

<p align="center">
  <img src="docs/logo.png" alt="icon-design logo" width="128">
</p>

[Tác phẩm mẫu](#tác-phẩm-mẫu) · [Cài đặt](#cài-đặt) · [Yêu cầu](#yêu-cầu) · [Dùng thử hiệu ứng](#dùng-thử-hiệu-ứng) · [Mã nguồn của bên thứ ba](#mã-nguồn-của-bên-thứ-ba)

Skill cho coding agent (Claude Code, Codex, Antigravity…): thiết kế icon và logo từ brief đến bộ kit giao hàng, và phủ hiệu ứng lên icon.

- **Thiết kế theo quy trình:** 
Thông tin chính → nghiên cứu → 3 concept SVG → chọn một ảnh → tinh chỉnh và audit → xuất kit (iOS, Android, macOS, Windows, web/PWA, UI sprite).
- **Hiệu ứng:** 165 hiệu ứng trong 10 nhóm (màu, bóng, viền, chất liệu, dập nổi, biến dạng, in ấn, cọ vẽ, màn hình, mask). Tất cả ra PNG, 62 hiệu ứng ra thêm SVG sửa được. Có thêm công thức vẽ cho 10 phong cách như origami, doodle, collage.
- **Tham chiếu:** hơn 1.000 icon mẫu từ 13 bộ mã nguồn mở.

**Nhóm chất liệu:**
![Nhóm chất liệu](docs/texture.png)
**Nhóm đổ bóng và ánh sáng:**
![Nhóm bóng và ánh sáng](docs/light.png)
**Nhóm nghệ thuật:**
![Nhóm nghệ thuật](docs/art.png)

## Tác phẩm mẫu

Một nốt nhạc vẽ theo 20 phong cách icon:

![20 phong cách icon cho nốt nhạc](docs/showcase-icons.png)

Cùng ý tưởng đó thành 20 phong cách logo cho thương hiệu mẫu "Nota":

![20 phong cách logo cho thương hiệu mẫu Nota](docs/showcase-logos.png)

## Cài đặt

```bash
npx skills add corndev094/icon-design
```

Lệnh trên tự nhận ra agent trên máy. Chọn sẵn agent: `-a claude-code codex antigravity`. Cài cho mọi dự án: `-g`.

**Cài tay cho Claude Code:**

```bash
git clone https://github.com/corndev094/icon-design.git ~/.claude/skills/icon-design
```

**Claude (web, desktop):** nén thư mục thành zip rồi tải lên trong phần Skills.

```bash
git archive --format=zip --prefix=icon-design/ -o icon-design.zip HEAD
```

## Yêu cầu

- Python 3 với Pillow và resvg-py: `pip install pillow resvg-py`
- Chrome, Edge hoặc Chromium, chỉ khi dùng hiệu ứng

## Dùng thử hiệu ứng

```bash
python scripts/shade.py --list
python scripts/shade.py glyph.svg --group texture --sheet fx.png
python scripts/shade.py glyph.svg --fx "twist,gold-foil,long-shadow" --out-dir shaded
python scripts/shade.py glyph.svg --fx dashed-outline --svg --out-dir shaded
```

Danh mục và tham số: [09-effects.md](docs/vi/references/09-effects.md). Quy trình đầy đủ: [SKILL.vi.md](docs/vi/SKILL.vi.md).
Sửa engine trong `scripts/fx/` xong thì chạy `python scripts/test_effects.py`.

## Mã nguồn của bên thứ ba

- [paper.js](http://paperjs.org) 0.17.1 và [p5.brush](https://github.com/acamposuribe/p5.brush) 3.3.2, giấy phép MIT, trong `scripts/fx/vendor/`.
- Icon mẫu trong `assets/library/` giữ giấy phép của từng bộ, xem [LICENSES.md](assets/library/LICENSES.md) và toàn văn trong `assets/library/licenses/`. Logo thương hiệu thuộc về chủ sở hữu. Icon mẫu chỉ để tham khảo.
