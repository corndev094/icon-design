# Danh mục hiệu ứng (`shade.py --fx`)

165 hiệu ứng trong 10 nhóm, cộng 10 phong cách vẽ lại bằng SVG (`styles.md`). Quy trình ở `08-shader.md`.
Xem bằng mắt trước khi chọn: `shade.py glyph.svg --group <nhóm> --sheet renders/fx.png`.

## Mục lục
Gợi ý theo brief · Chồng hiệu ứng · 1. Màu · 2. Bóng và ánh sáng · 3. Viền · 4. Chất liệu · 5. Nổi và chìm · 6. Biến dạng · 7. In ấn và retro · 8. Nghệ thuật · 9. Màn hình và số · 10. Trong suốt và mặt nạ

## Gợi ý theo brief

| Brief | Thử trước |
|---|---|
| Cao cấp, giải thưởng | `gold-foil`, `chrome`, `marble`, `letterpress` |
| Công nghệ, AI, game | `neon-glow`, `holographic`, `wireframe-2d`, `scan-effect`, `duotone-glitch` |
| Trẻ, vui, sticker | `candy`, `comic`, `pop-art`, `multiple-outline`, `cutout` |
| Thủ công, tự nhiên, giáo dục | `watercolor`, `pencil`, `chalk`, `wood`, `paper-cut`, `linocut` |
| Retro, âm nhạc, sự kiện | `retro`, `risograph`, `screen-print`, `vhs`, `pixel-art`, `retro-halftone` |
| Sạch, hiện đại | `linear-gradient`, `long-shadow`, `soft-shadow`, `frosted-glass`, `inline` |

## Chồng hiệu ứng

Gõ nhiều tên cách nhau bằng dấu phẩy. Thứ tự chạy tự sắp: biến dạng → bề mặt → bóng/viền → mặt nạ → nền → hậu kỳ; `--keep-order` để giữ đúng thứ tự gõ.

- **Nên:** một bề mặt + một thứ bên ngoài + tối đa một hậu kỳ. Ví dụ `gold-foil,drop-shadow` · `pixelate,neon-glow,scanlines` · `twist,linear-gradient,long-shadow` · `watercolor,soft-shadow`.
- **Tránh:** hai bề mặt cùng lúc (cái sau che cái trước); `neon-glow` với chất liệu (glow chỉ giữ ống sáng); hai biến dạng mạnh; nhiều hơn 3 hiệu ứng.
- `--colors` áp cho hiệu ứng gõ đầu tiên. Màu cho hiệu ứng khác: `--set long-shadow.colors="#102A43"`. Tham số riêng: `--set long-shadow.length=.8`.
- **Icon nhiều màu:** các hiệu ứng sau chỉ lấy hình bao ngoài, chi tiết bên trong sẽ mất: `solid-color`, các gradient, `color-blend`, `color-separation`, `misregistration`, `screen-print`, `halftone` và các pattern, `ink`, `spray-paint`, `outline-only`, `wireframe-2d`, `knockout`. Dùng chúng với glyph một màu.

Cột **Tham số** ghi giá trị mặc định, đổi bằng `--set tên=số`. Đơn vị là tỉ lệ cạnh icon (0.05 = 5%), góc tính bằng độ. Màu mặc định: `shade.py --list`.


## 1. Màu (`--group color`)
Chọn khi hình đã rõ và chỉ cần đổi tâm trạng. `duotone`, `multitone` chia vùng theo độ sáng nếu icon nhiều màu, theo dải chéo nếu icon một màu.

| Hiệu ứng | Nền hợp | Tham số | SVG |
|---|---|---|---|
| `solid-color` | mọi nền | – | có |
| `linear-gradient` | mọi nền | angle 45, radial 0 | có |
| `radial-gradient` | mọi nền | angle 45, radial 1 | có |
| `conic-gradient` | mọi nền | angle -90 |  |
| `duotone` | mọi nền | angle 45 | có |
| `multitone` | mọi nền | angle 45 | có |
| `color-overlay` | mọi nền | amount 0.65 | có |
| `color-blend` | mọi nền | – | có |
| `monochrome` | mọi nền | – | có |
| `inverted` | mọi nền | – | có |
| `neon-color` | tối | angle 60, radial 0 | có |
| `pastel` | mọi nền | amount 0.62 | có |
| `metallic-color` | mọi nền | – |  |
| `holographic` | tối | bands 1.6 |  |
| `iridescent` | mọi nền | shift 0.1 |  |
| `color-separation` | sáng | offset 0.045, line 0 | có |

## 2. Bóng và ánh sáng (`--group light`)
Bóng cần nền sáng hoặc tile màu; glow cần nền tối. `light-leak`, `spotlight` tự thêm nền.

| Hiệu ứng | Nền hợp | Tham số | SVG |
|---|---|---|---|
| `drop-shadow` | sáng | x 0.02, y 0.045, blur 0.025, opacity 0.45 |  |
| `inner-shadow` | sáng | x 0.025, y 0.04, blur 0.025, opacity 0.75 |  |
| `long-shadow` | màu | length 0.5, angle 45, fade 1, opacity 0.45 | có |
| `soft-shadow` | sáng | x 0, y 0.06, blur 0.055, opacity 0.4 |  |
| `hard-shadow` | sáng | x 0.07, y 0.07, count 1 | có |
| `multiple-shadow` | sáng | x 0.036, y 0.036, count 3 | có |
| `glow` | tối | size 0.06, strength 0.9, inner 0.55 |  |
| `outer-glow` | tối | size 0.034, strength 1, inner 0 |  |
| `inner-glow` | tối | size 0.05, strength 0.95 |  |
| `neon-glow` | tối | size 0.055, tube 0.018 |  |
| `bloom` | tối | blur 0.045, strength 1.35 |  |
| `rim-light` | tối | width 0.035, angle -45, dim 0.55 |  |
| `light-reflection` | mọi nền | angle 28, strength 0.5 |  |
| `lens-flare` | tối | x 0.74, y 0.24, size 1 |  |
| `light-leak` | tối | strength 0.95 |  |
| `spotlight` | tối | x 0.5, y 0.5, size 0.42 |  |
| `ambient-occlusion` | sáng | blur 0.022, opacity 0.6 |  |

## 3. Viền (`--group outline`)
Tất cả có SVG. Viền ngoài làm hình to thêm: icon nét mảnh nên giảm `width`.

| Hiệu ứng | Nền hợp | Tham số | SVG |
|---|---|---|---|
| `solid-outline` | sáng | width 0.04, gap 0, x 0, y 0 | có |
| `double-outline` | sáng | width 0.024, gap 0, x 0, y 0 | có |
| `multiple-outline` | mọi nền | width 0.027, gap 0, x 0, y 0 | có |
| `gradient-outline` | mọi nền | width 0.05, gap 0, angle 45 | có |
| `dashed-outline` | sáng | width 0.024, gap 0.035, dash 0.07, space 0.045 | có |
| `dotted-outline` | sáng | width 0.028, gap 0.035, dash 0, space 0.055 | có |
| `rough-outline` | sáng | width 0.036, gap 0.002, rough 0.62, wobble 0.006, passes 1 | có |
| `sketch-outline` | sáng | width 0.01, gap 0.016, rough 0, wobble 0.011, passes 3 | có |
| `hand-drawn-outline` | sáng | width 0.024, gap 0.014, rough 0.3, wobble 0.008, passes 1 | có |
| `offset-outline` | sáng | width 0.018, gap 0.022, x 0.018, y 0.018 | có |
| `inline` | mọi nền | width 0.022, inset 0.05 | có |
| `outline-only` | mọi nền | width 0.03 | có |

## 4. Chất liệu (`--group texture`)
Cần khối đặc hoặc nét ≥ 2 ở lưới 24. Icon nhiều màu: chất liệu thay màu gốc nhưng giữ đường ranh bên trong.

| Hiệu ứng | Nền hợp | Tham số | SVG |
|---|---|---|---|
| `grain` | mọi nền | amount 0.5, scale 260, mode 0 |  |
| `noise` | mọi nền | amount 0.6, scale 200, mode 1 |  |
| `film-grain` | mọi nền | amount 0.75, scale 300, mode 2 |  |
| `paper-texture` | tối | fiber 1 |  |
| `cardboard` | mọi nền | – |  |
| `canvas` | tối | threads 52, kind 0 |  |
| `fabric` | mọi nền | threads 64, kind 1 |  |
| `concrete` | mọi nền | – |  |
| `stone` | mọi nền | – |  |
| `marble` | tối | veins 1, bevel 0.03 |  |
| `wood` | mọi nền | rings 9, bevel 0.03 |  |
| `metal` | mọi nền | – |  |
| `brushed-metal` | mọi nền | angle 0, streaks 1, bevel 0.025 |  |
| `chrome` | tối | – |  |
| `gold-foil` | tối | crinkle 1, bevel 0.02 |  |
| `silver-foil` | tối | crinkle 1, bevel 0.02 |  |
| `rust` | mọi nền | cover 0.62, bevel 0.03 |  |
| `leather` | mọi nền | stitch 1 |  |
| `plastic` | mọi nền | bevel 0.08 |  |
| `rubber` | sáng | bevel 0.09 |  |
| `glass-texture` | màu | bevel 0.08 |  |
| `frosted-glass` | màu | grain 1 |  |
| `crystal` | mọi nền | facets 6, bevel 0.05 |  |
| `liquid-texture` | mọi nền | flow 1, bevel 0.1 |  |
| `watercolor` | sáng | bleed 0.16, strength 150, vary 0, splash 0, line 0 |  |
| `oil-paint` | mọi nền | size 0.1, width 0.028, jitter 0.16, relief 1, bristles 12, follow 0.7, coats 3 |  |
| `spray-paint` | sáng | spread 0.055, drips 1 |  |
| `chalk` | tối | density 1 |  |
| `pencil` | sáng | density 1 |  |
| `ink` | sáng | size 0.02 |  |
| `halftone` | sáng | step 0.04, size 0.4, angle 45, fade 1 | có |
| `dot-pattern` | mọi nền | step 0.07, size 0.27, angle 45, fade 0 | có |
| `striped-pattern` | mọi nền | step 0.085, width 0.5, angle -45 | có |
| `grid-pattern` | mọi nền | step 0.075, width 0.16 | có |
| `crosshatch` | sáng | step 0.036, width 0.2, shade 0 | có |

## 5. Nổi và chìm (`--group relief`)
`emboss`, `deboss`, `pillow-emboss`, `flat-relief` đẹp nhất khi tile cùng tông với glyph.

| Hiệu ứng | Nền hợp | Tham số | SVG |
|---|---|---|---|
| `bevel` | mọi nền | angle 225, light 0.7, shadow 0.6, spec 0.25, bevel 0.05 |  |
| `emboss` | màu | depth 1, blur 0.014, light 0.75, shadow 0.55, tint 1, pillow 0 |  |
| `deboss` | màu | depth -1, blur 0.014, light 0.75, shadow 0.55, tint 1, pillow 0 |  |
| `letterpress` | sáng | width 0.008, strength 0.85, blur 0.007, inner 0.65 |  |
| `inner-bevel` | mọi nền | angle 225, light 0.7, shadow 0.6, spec 0.5, bevel 0.028, relief 1.5 |  |
| `pillow-emboss` | màu | depth 1, blur 0.022, light 0.75, shadow 0.7, tint 1, pillow 1 |  |
| `engraving` | mọi nền | lines 46, depth 1, bevel 0.12 |  |
| `etching` | mọi nền | blur 0.006 |  |
| `carved` | mọi nền | tex 1, depth 0.85, blur 0.012, bevel 0.05 |  |
| `flat-relief` | màu | depth 1, blur 0.006, light 0.6, shadow 0.4, tint 1, pillow 0 |  |

## 6. Biến dạng (`--group distort`)
Đổi hình thật nên phải kiểm tra nhận diện lại. SVG giữ stroke sống ở các phép bẻ cong.

| Hiệu ứng | Nền hợp | Tham số | SVG |
|---|---|---|---|
| `wave-distortion` | mọi nền | amp 0.035, freq 2.2 | có |
| `ripple` | mọi nền | amp 0.016, freq 9 | có |
| `displacement` | mọi nền | amp 0.05, scale 5 |  |
| `warp` | mọi nền | bend 80 | có |
| `liquify` | mọi nền | amp 0.075 | có |
| `twist` | mọi nền | angle 80 | có |
| `bulge` | mọi nền | amount 0.5, radius 0.55 | có |
| `pinch` | mọi nền | amount -0.55, radius 0.55 | có |
| `spherize-2d` | mọi nền | amount 0.8 | có |
| `perspective-distortion` | mọi nền | amount 0.95 | có |
| `skew` | mọi nền | x 14, y 0 | có |
| `shear` | mọi nền | x 0, y 18 | có |
| `zigzag` | mọi nền | amp 0.016, step 0.032 | có |
| `roughen` | mọi nền | amp 0.014, step 0.014 | có |
| `pixelate` | mọi nền | cells 18 | có |
| `mosaic` | mọi nền | cells 22, gap 0.14, vary 0.3 | có |
| `fragment` | mọi nền | pieces 16, gap 0.05, spin 14 | có |
| `melt` | mọi nền | amount 0.16 |  |
| `dripping` | mọi nền | length 0.2, count 11 |  |
| `glitch` | mọi nền | amount 0.07, slices 15, split 0.012 |  |

## 7. In ấn và retro (`--group print`)
`worn-out`, `grunge`, `rubber-stamp` ăn mất chi tiết: icon càng đơn giản càng hợp.

| Hiệu ứng | Nền hợp | Tham số | SVG |
|---|---|---|---|
| `vintage` | sáng | amount 0.8 |  |
| `retro` | sáng | angle 0, bands 5 |  |
| `distressed` | sáng | chips 0.55, scratch 0.6, edge 0.2, dirt 0, fade 0, scale 9 |  |
| `grunge` | sáng | chips 0.45, scratch 0.3, edge 0.6, dirt 0.9, fade 0, scale 6 |  |
| `faded` | sáng | chips 0, scratch 0, edge 0, dirt 0, fade 1, scale 9 |  |
| `worn-out` | sáng | chips 0.05, scratch 0.25, edge 0.62, dirt 0, fade 0.35, scale 9 |  |
| `stamp` | sáng | rough 0.2, ring 1 |  |
| `rubber-stamp` | sáng | rough 0.75, ring 0 |  |
| `risograph` | sáng | offset 0.016, grain 1, step 0.012 |  |
| `screen-print` | sáng | offset 0.014, levels 3 |  |
| `offset-print` | sáng | cells 58, offset 0.003 |  |
| `misregistration` | sáng | offset 0.03, line 1 | có |
| `newspaper-print` | sáng | cells 38 |  |
| `photocopy` | sáng | contrast 1, streaks 0, drag 0 |  |
| `xerox` | sáng | contrast 1, streaks 1, drag 1 |  |
| `retro-halftone` | sáng | step 0.068, size 0.42, angle 20, fade 1 | có |

## 8. Nghệ thuật (`--group art`)
Cọ vẽ đổi theo `--seed`: thử 3–4 giá trị rồi chọn. 9 tên còn lại của nhóm này là công thức vẽ lại trong `styles.md`.

| Hiệu ứng | Nền hợp | Tham số | SVG |
|---|---|---|---|
| `watercolor-painting` | sáng | bleed 0.2, strength 150, vary 1, splash 1, line 1 |  |
| `oil-painting` | sáng | size 0.15, width 0.045, jitter 0.3, relief 1.4, bristles 12, follow 0.7, coats 3 |  |
| `acrylic-painting` | sáng | size 0.24, width 0.085, jitter 0.13, relief 0.8, bristles 22, follow 0.3, coats 2 |  |
| `gouache` | sáng | size 0.2, width 0.06, jitter 0.07, relief 0.12, bristles 16, follow 0.4, coats 3 |  |
| `pencil-sketch` | sáng | density 1 |  |
| `charcoal` | sáng | density 1 |  |
| `ink-drawing` | sáng | density 1 |  |
| `linocut` | sáng | lines 30, wood 0, angle 20, bevel 0.12 |  |
| `woodcut` | sáng | lines 24, wood 1, angle -12, bevel 0.12 |  |
| `stippling` | sáng | size 0.0052, count 5200, color 0 | có |
| `pointillism` | sáng | size 0.0125, count 2600, color 1 | có |
| `crosshatching` | sáng | step 0.024, width 0.24, shade 1 | có |
| `cutout` | màu | edge 0.022 |  |
| `paper-cut` | sáng | layers 4, step 0.036 |  |
| `pop-art` | mọi nền | cells 24, line 0.02, shine 1, burst 1 |  |
| `comic` | sáng | cells 30, line 0.02, shine 1, burst 0 |  |

## 9. Màn hình và số (`--group screen`)
Hợp nền tối. `pixel-art`, `8-bit`, `16-bit` ra SVG gồm các ô vuông.

| Hiệu ứng | Nền hợp | Tham số | SVG |
|---|---|---|---|
| `pixel-art` | mọi nền | cells 24, shades 3, outline 1, dither 0 | có |
| `8-bit` | mọi nền | cells 16, shades 3, outline 1, dither 0 | có |
| `16-bit` | mọi nền | cells 40, shades 5, outline 1, dither 1 | có |
| `crt` | tối | cells 96, curve 0.1, mask 1 |  |
| `scanlines` | tối | lines 60, strength 0.55 |  |
| `rgb-split` | tối | x 0.022, y 0, radial 0 |  |
| `chromatic-aberration` | tối | x 0.022, y 0, radial 1 |  |
| `vhs` | tối | bleed 0.034, noise1 1, blur 0.03 |  |
| `digital-noise` | tối | amount 0.5, cells 44 |  |
| `binary-pattern` | tối | cells 26, mode 1 |  |
| `ascii-art` | mọi nền | cells 34, mode 0 |  |
| `wireframe-2d` | tối | points 34, width 0.007, node 0.013 | có |
| `duotone-glitch` | tối | amount 0.06, slices 13 |  |
| `scan-effect` | tối | from 0.52, length 0.2 |  |

## 10. Trong suốt và mặt nạ (`--group mask`)
`clipping-mask`, `double-exposure` nhận ảnh qua `--image`; không có thì dùng cảnh dựng sẵn. `blend-mode` tự thêm nền; `--set mode=` 0 multiply, 1 screen, 2 overlay, 3 difference. Tên thứ 10, `negative-space`, là công thức vẽ lại trong `styles.md`.

| Hiệu ứng | Nền hợp | Tham số | SVG |
|---|---|---|---|
| `opacity` | màu | opacity 0.65 | có |
| `semi-transparent` | màu | opacity 0.35 | có |
| `cutout-mask` | màu | x 0.74, y 0.74, size 0.21 | có |
| `clipping-mask` | sáng | zoom 1 |  |
| `knockout` | màu | radius 0.22, scale 0.62 | có |
| `double-exposure` | sáng | amount 0.9 |  |
| `gradient-mask` | màu | angle 90, start 0.2, end 0.95 | có |
| `alpha-mask` | màu | scale 5, softness 0.16 |  |
| `blend-mode` | màu | mode 2 |  |
