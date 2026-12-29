// Hand-made media: p5.brush (vendor/brush.js) for pencil, charcoal, chalk, watercolour; Canvas 2D for thick paint and text cells.
const J = (name, def, f) => { FX.js[name] = f; f.def = def; };
let BRUSH = null;
// The library mixes pigment with white paper, so everything is drawn on white and the paper is removed afterwards:
// ink given = draw in black, keep the coverage, colour it (works for white chalk too); else pigment becomes transparent colour.
function brushed(st, f, ink) {  // f draws in canvas pixels; returns a transparent canvas
  const S = st.S, G = S / (1 + 2 * st.pad);
  if (!BRUSH || BRUSH.S !== S) { const c = canvas(S); brush.load(c); if (!BRUSH) brush.scaleBrushes(4); BRUSH = { c, S }; }
  brush.seed(st.seed + 1); brush.noiseSeed(st.seed + 1); brush.clear('#ffffff'); brush.angleMode(brush.DEGREES); brush.push(); brush.translate(-S / 2, -S / 2);
  brush.noStroke(); brush.noFill(); brush.noHatch(); brush.noMass(); brush.noWash(); f(G / 560, G); brush.pop(); brush.render();
  const out = copy(BRUSH.c), x = out.getContext('2d'), im = x.getImageData(0, 0, S, S), d = im.data, c = ink && rgb(ink).map(v => v * 255);
  for (let i = 0; i < d.length; i += 4) { const m = Math.min(d[i], d[i + 1], d[i + 2]), a = Math.min(1, (1 - m / 255) * (ink ? 1.7 : 1)); if (a < .004) { d[i + 3] = 0; continue; }
    for (let k = 0; k < 3; k++) d[i + k] = ink ? c[k] : (d[i + k] - m) / a; d[i + 3] = a * 255; }
  x.putImageData(im, 0, 0); return out;
}
// glyph as coloured regions: [{ color, outer: [loops], holes: [loops] }], loops in canvas pixels
async function regions(st) {
  const S = st.S, G = S / (1 + 2 * st.pad), groups = [], key = (l) => l.fill !== 'none' ? l.fill : l.stroke;
  if (!st.bent && !st.flat && st.layers.length) for (const l of st.layers) { const c = /^url/.test(key(l)) ? '#888888' : key(l), g = groups.at(-1); if (g && g.color === c) g.layers.push(l); else groups.push({ color: c, layers: [l] }); }
  if (!groups.length || groups.length > 8) groups.splice(0, 99, { color: average(st), layers: null });
  for (const g of groups) { const src = g.layers ? await raster(st, draw(g.layers)) : st.shape, k = canvas(N), x = k.getContext('2d'); x.drawImage(src, 0, 0, N, N);
    const d = x.getImageData(0, 0, N, N).data, F = new Float32Array(N * N); for (let i = 0; i < N * N; i++) F[i] = d[i * 4 + 3] / 255;
    const loops = trace(st, .5, F).map(l => even(l, .012).map(q => [(q[0] + st.pad) * G, (q[1] + st.pad) * G])), area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    const big = loops.reduce((b, l) => Math.abs(area(l)) > Math.abs(b) ? area(l) : b, 0); g.outer = loops.filter(l => area(l) * big > 0); g.holes = loops.filter(l => area(l) * big < 0); g.cut = g.holes.concat(g.outer.filter(l => g.holes.some(h => insideOf(l[0], h))));  // islands inside a hole survive the cut
    g.mask = src; }
  return groups;
}
const average = (st) => { const k = canvas(1), x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; const d = st.cur.getContext('2d').getImageData(0, 0, st.S, st.S).data; let r = 0, g = 0, b = 0, a = 0;
  for (let i = 0; i < d.length; i += 64) { const A = d[i + 3]; r += d[i] * A; g += d[i + 1] * A; b += d[i + 2] * A; a += A; } return hex([r / a / 255, g / a / 255, b / a / 255]); };
const insideOf = (q, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > q[1]) !== (l[j][1] > q[1]) && q[0] < (l[j][0] - l[i][0]) * (q[1] - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
const erase = (c, loops, blur) => { const x = c.getContext('2d'); x.globalCompositeOperation = 'destination-out'; x.filter = blur ? `blur(${blur}px)` : 'none'; x.beginPath(); for (const l of loops) { l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); } x.fill('evenodd'); x.filter = 'none'; x.globalCompositeOperation = 'source-over'; return c; };
const within = (st, c, from, to, angle = 50) => { const x = c.getContext('2d'), S = st.S, t = angle * Math.PI / 180, dx = Math.cos(t) * S / 2, dy = Math.sin(t) * S / 2, g = x.createLinearGradient(S / 2 - dx, S / 2 - dy, S / 2 + dx, S / 2 + dy);
  g.addColorStop(clamp(from), 'rgba(0,0,0,0)'); g.addColorStop(clamp(to), '#000'); x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(0, 0, S, S); x.globalCompositeOperation = 'source-over'; return c; };
const hue = (c, dh, ds = 0, dl = 0) => { const [r, g, b] = c, M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, D = M - m; let h = D ? (M === r ? (g - b) / D : M === g ? (b - r) / D + 2 : (r - g) / D + 4) * 60 : 0, s = D ? D / (1 - Math.abs(2 * l - 1) + 1e-6) : 0;
  h = (h + dh + 360) % 360; s = clamp(s + ds); const L = clamp(l + dl), q = s * Math.min(L, 1 - L), f = (n) => { const k = (n + h / 30) % 12; return L - q * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };

J('watercolor', { bleed: .16, strength: 150, vary: 0, splash: 0, line: 0 }, async (st, a) => {
  const R = await regions(st), out = canvas(st.S);
  for (const g of R) { const base = rgb(a.c.length ? hex(a.c[0]) : g.color);
    const layer = brushed(st, (u, G) => { brush.fillBleed(a.bleed, 'out'); brush.fillTexture(.55, .6);
      for (const l of g.outer) { brush.fill(hex(base), a.strength); brush.polygon(l);
        if (a.vary) { brush.fillBleed(.35, 'out'); for (const [dh, k] of [[38, .55], [-34, .5]]) { const o = l[(st.rnd() * l.length) | 0], c = [st.S / 2, st.S / 2]; brush.fill(hex(hue(base, dh * a.vary, .1)), a.strength * .75); brush.circle(o[0] + (c[0] - o[0]) * .35, o[1] + (c[1] - o[1]) * .35, G * .17 * k * 2, .4); } brush.fillBleed(a.bleed, 'out'); } }
      if (a.splash) for (let i = 0; i < 9; i++) { const l = g.outer[0]; if (!l) break; const o = l[(st.rnd() * l.length) | 0], t = 1.12 + st.rnd() * .3; brush.fill(hex(hue(base, (st.rnd() - .5) * 60)), a.strength); brush.circle(st.S / 2 + (o[0] - st.S / 2) * t, st.S / 2 + (o[1] - st.S / 2) * t, G * (.004 + .014 * st.rnd() ** 2), .3); } });
    if (a.vary) { const m = canvas(st.S), x = m.getContext('2d'); x.filter = `blur(${st.S * .008}px)`; x.drawImage(g.mask, 0, 0); x.drawImage(g.mask, 0, 0); x.filter = 'none'; if (!a.splash) { paint(layer, m, 'destination-in'); } }
    erase(layer, g.cut, st.S * .0025); paint(out, layer); }
  if (a.line) paint(out, brushed(st, (u) => { brush.set('2B', '#000000', u * 1.1); for (const g of R) for (const l of [...g.outer, ...g.holes]) brush.spline(l.filter((_, i) => i % 3 === 0).concat([l[0]]), .5); }, '#2b2b33'));
  return out;
});
// dry media. hatches = [brush, angle, spacing, weight, from, to] drawn over each region, from/to = where shading starts along the light
const dry = async (st, a, hatches, line) => { const R = await regions(st), out = canvas(st.S);
  for (const g of R) { const col = a.c.length ? hex(a.c[0]) : hex(mix(rgb(g.color), [0, 0, 0], .12)), all = [...g.outer, ...g.holes];
    for (const [name, angle, dist, w, from, to] of hatches) { const layer = brushed(st, (u) => { brush.hatch(dist * u * a.density, angle, { rand: .12, continuous: false, gradient: false }); brush.hatchStyle(name, '#000000', w * u); for (const l of g.outer) brush.polygon(l); }, col);
      if (to !== undefined) within(st, layer, from, to); paint(out, erase(layer, g.cut, 1)); }
    for (let k = 0; k < (line[2] || 1); k++) paint(out, brushed(st, (u) => { brush.set(line[0], '#000000', line[1] * u); for (const l of all) { const o = (st.rnd() * l.length) | 0, p = l.slice(o).concat(l.slice(0, o + 1 + (line[2] > 1 ? 4 : 0))), A = wobble(st.rnd); brush.spline(p.filter((_, i) => i % 2 === 0).map((q, i) => { const m = A(i * .09) * (line[3] || 0) * u; return [q[0] + m, q[1] + m * .7]; }), .5); } }, col)); }
  return out; };
J('pencil', { density: 1 }, (st, a) => dry(st, a, [['2B', 48, 4.6, 1.2], ['2B', 42, 5, 1.4, .3, .9]], ['2B', 1.5, 2, 1]));
J('pencilSketch', { density: 1 }, (st, a) => dry(st, a, [['2B', 50, 8, 1.2, .1, .6], ['2B', -38, 9, 1.3, .45, .9]], ['2B', 1.4, 3, 7]));
J('charcoal', { density: 1 }, (st, a) => dry(st, a, [['charcoal', 52, 13, 1.3], ['charcoal', 40, 13, 1.7, .3, .95]], ['charcoal', 1.2, 1, 3]));
J('inkDrawing', { density: 1 }, (st, a) => dry(st, a, [['pen', 45, 8, 1, .25, .4], ['pen', -45, 8, 1, .55, .65], ['pen', 90, 8, 1, .74, .82]], ['pen', 2.4, 2, 2]));
J('chalk', { density: 1 }, async (st, a) => { const R = await regions(st), out = canvas(st.S);
  for (const g of R) { const col = a.c.length && st.mono ? hex(a.c[0]) : hex(mix(rgb(g.color), [1, 1, 1], .45)); const layer = brushed(st, (u) => { for (const l of g.outer) { brush.mass('pastel', '#000000'); brush.polygon(l); brush.noMass(); } brush.hatch(15 * u * a.density, 58, { rand: .2 }); brush.hatchStyle('pastel', '#000000', 1.1 * u); for (const l of g.outer) brush.polygon(l); }, col);
    const m = canvas(st.S), x = m.getContext('2d'); x.filter = `blur(${st.S * .004}px)`; x.drawImage(g.mask, 0, 0); x.drawImage(g.mask, 0, 0); paint(layer, m, 'destination-in'); erase(layer, g.cut, st.S * .002);
    // tooth of the board: chalk only catches the high points
    const y = layer.getContext('2d'), im = y.getImageData(0, 0, st.S, st.S), c = st.S / 1024; const n = Float32Array.from({ length: 256 * 256 }, () => st.rnd());
    for (let j = 0; j < st.S; j++) for (let i = 0; i < st.S; i++) { const k = (j * st.S + i) * 4 + 3, v = n[((j / c / 3) | 0) % 256 * 256 + ((i / c / 3) | 0) % 256] * .6 + n[((j / c / 7) | 0) % 256 * 256 + ((i / c / 7 + 90) | 0) % 256] * .4; im.data[k] *= clamp((v - .24) * 4.5); } y.putImageData(im, 0, 0); paint(out, layer); }
  return out; });

// loaded-brush strokes that follow the shape, with bristles and raised paint
J('strokes', { size: .10, width: .028, jitter: .16, relief: 1, bristles: 12, follow: .7, coats: 3 }, (st, a) => {
  const S = st.S, G = S / (1 + 2 * st.pad), F = field(st).signed, src = st.cur.getContext('2d').getImageData(0, 0, S, S).data, out = canvas(S), h = canvas(S), x = out.getContext('2d'), y = h.getContext('2d'), fk = N / (1 + 2 * st.pad);
  const at = (u, v) => F[clamp(Math.round((v + st.pad) * fk), 0, N - 1) * N + clamp(Math.round((u + st.pad) * fk), 0, N - 1)], w1 = wobble(st.rnd), w2 = wobble(st.rnd);
  x.drawImage(st.cur, 0, 0); y.fillStyle = '#808080'; y.fillRect(0, 0, S, S); x.lineCap = y.lineCap = 'round';
  const flow = (u, v) => { const e = .012, gx = at(u + e, v) - at(u - e, v), gy = at(u, v + e) - at(u, v - e), t = Math.atan2(gx, -gy), n = 1.1 + w1(u * 2.6 + v) * 1.2 + w2(v * 3.1) * .8, near = Math.exp(-Math.max(0, at(u, v)) / .05) * a.follow; return Math.atan2(Math.sin(t) * near + Math.sin(n) * (1 - near), Math.cos(t) * near + Math.cos(n) * (1 - near)); };
  for (let coat = 0; coat < a.coats; coat++) { const k = 1 - coat * .24, len = a.size * k, wid = a.width * k, step = wid * 1.05, spots = [];
    for (let v = 0; v < 1 + step; v += step) for (let u = 0; u < 1 + step; u += step) spots.push([u + (st.rnd() - .5) * step, v + (st.rnd() - .5) * step]);
    for (let i = spots.length - 1; i > 0; i--) { const j = (st.rnd() * (i + 1)) | 0; [spots[i], spots[j]] = [spots[j], spots[i]]; }
    for (const [u, v] of spots) { if (at(u, v) < .004 + (coat ? 0 : .004) || coat && st.rnd() < .35) continue; const q = (Math.round((v + st.pad) * G) * S + Math.round((u + st.pad) * G)) * 4; if (src[q + 3] < 90) continue;
      const A = src[q + 3] / 255, base = hue([src[q] / 255, src[q + 1] / 255, src[q + 2] / 255].map(c => Math.min(1, c)), (st.rnd() - .5) * 70 * a.jitter, (st.rnd() - .5) * a.jitter, (st.rnd() - .5) * a.jitter * 1.3 + (.5 - (u * .4 + v * .6)) * .16);
      const pts = []; let X0 = u, Y0 = v, t = flow(u, v), dir = st.rnd() < .5 ? 0 : Math.PI; for (let i = 0; i < 7; i++) { pts.push([X0, Y0, t]); const f = flow(X0, Y0); t = f; const nx = X0 + Math.cos(t + dir) * len / 6, ny = Y0 + Math.sin(t + dir) * len / 6; if (at(nx, ny) < -.002) break; X0 = nx; Y0 = ny; } if (pts.length < 2) continue;
      const m = a.bristles | 0; for (let b = 0; b < m; b++) { const o = (b / (m - 1) - .5) * wid, edge = Math.abs(b / (m - 1) - .5) * 2, tone = (st.rnd() - .5) * a.jitter * .9, col = hex(tone > 0 ? mix(base, [1, 1, 1], tone) : mix(base, [0, 0, 0], -tone)), hv = Math.round(128 + 70 * (st.rnd() - .4) + 50 * (edge > .8 ? 1 : 0)), lw = wid / m * 2.1 * G, from = st.rnd() < .25 ? 1 : 0, to = pts.length - (st.rnd() < .35 ? 1 : 0);
        for (const [c, s] of [[x, col], [y, `rgb(${hv},${hv},${hv})`]]) { c.strokeStyle = s; c.lineWidth = lw; c.beginPath(); for (let i = from; i < to; i++) { const [px, py, pt] = pts[i], qx = (px - Math.sin(pt) * o + st.pad) * G, qy = (py + Math.cos(pt) * o + st.pad) * G; i === from ? c.moveTo(qx, qy) : c.lineTo(qx, qy); } c.stroke(); } } } }
  if (a.relief) { const im = x.getImageData(0, 0, S, S), H = y.getImageData(0, 0, S, S).data, D = im.data, e = Math.max(1, Math.round(S / 700)); for (let j = e; j < S - e; j++) for (let i = e; i < S - e; i++) { const k = (j * S + i) * 4; if (!D[k + 3]) continue; const l = (H[k + 4 * e] - H[k - 4 * e]) * .55 + (H[k + S * 4 * e] - H[k - S * 4 * e]) * .85, g = l * .38 * a.relief; D[k] += g; D[k + 1] += g; D[k + 2] += g; } x.putImageData(im, 0, 0); }
  return out;
});

// characters as pixels
J('text', { cells: 34, mode: 0 }, (st, a) => {  // mode 0 = ASCII by tone, 1 = binary digits
  const S = st.S, G = S / (1 + 2 * st.pad), n = a.cells | 0, k = canvas(S), x = k.getContext('2d'), w = G / n, F = field(st), fk = N / (1 + 2 * st.pad), glyphs = ' .:-=+*#%@';
  x.font = `bold ${w * (a.mode ? 1.25 : 1.4)}px Menlo, Consolas, "DejaVu Sans Mono", monospace`; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const c of cells(st, n)) { if (c.a < .4) continue; const u = (c.i + .5) / n, v = (c.j + .5) / n, d = F.signed[clamp(Math.round((v + st.pad) * fk), 0, N - 1) * N + clamp(Math.round((u + st.pad) * fk), 0, N - 1)];
    const t = clamp((st.mono ? .25 + .75 * (u * .4 + v * .6) : 1 - lum(c.c)) + .35 * Math.exp(-Math.max(0, d) / .03)), ch = a.mode ? (st.rnd() < .5 ? '0' : '1') : glyphs[Math.min(9, 2 + Math.floor(t * 8))];
    x.fillStyle = hex(a.c.length ? mix(a.c[0], a.c[1] || a.c[0], a.mode ? st.rnd() * .8 : t) : c.c); x.fillText(ch, (u + st.pad) * G, (v + st.pad) * G); }
  return k;
});
