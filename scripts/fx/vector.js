// Vector side: read the glyph into layers, bend paths, trace contours, and build editable SVG for the effects that allow it.
// An effect returns any of: layers (new glyph), body (replaces the glyph), under / over (extra shapes), defs, wrap(body).
const SHAPES = 'path,circle,ellipse,rect,line,polyline,polygon';
function readSVG(text) {
  paper.setup(new paper.Size(10, 10));
  const root = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement, layers = []; let defs = '';
  const get = (el, k) => { const m = (el.getAttribute('style') || '').match(new RegExp('(?:^|;)\\s*' + k + '\\s*:\\s*([^;]+)')); return m ? m[1].trim() : el.getAttribute(k); };
  const walk = (el, inh, M) => {
    if (el.tagName === 'defs') { defs += [...el.children].map(c => new XMLSerializer().serializeToString(c)).join(''); return; }
    const s = { ...inh }; for (const k of ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill-rule']) { const v = get(el, k); if (v) s[k] = v; }
    s.fo = inh.fo * (get(el, 'fill-opacity') ?? 1); s.so = inh.so * (get(el, 'stroke-opacity') ?? 1); s.op = inh.op * (get(el, 'opacity') ?? 1);
    const t = el.transform && el !== root && el.transform.baseVal.consolidate(); if (t) M = M.multiply(DOMMatrix.fromMatrix(t.matrix));
    if (el.matches(SHAPES)) {
      const c = document.createElementNS('http://www.w3.org/2000/svg', el.tagName); for (const a of el.attributes) if (!/^(transform|style|class|id|opacity)$/.test(a.name)) c.setAttribute(a.name, a.value);
      const it = paper.project.importSVG(c, { expandShapes: true, insert: false }); if (!it || !it.pathData) return;
      it.transform(new paper.Matrix(M.a, M.b, M.c, M.d, M.e, M.f));
      const L = { d: it.pathData, fill: el.tagName === 'line' ? 'none' : s.fill, stroke: s.stroke, sw: s['stroke-width'] * Math.sqrt(Math.abs(M.a * M.d - M.b * M.c)),
        cap: s['stroke-linecap'], join: s['stroke-linejoin'], rule: s['fill-rule'], op: s.op, fo: s.fo, so: s.so };
      if (L.fill !== 'none' || L.stroke !== 'none') layers.push(L); return;
    }
    for (const c of el.children) if (!/^(title|desc|metadata|linearGradient|radialGradient|clipPath|mask|style)$/.test(c.tagName)) walk(c, s, M);
  };
  walk(root, { fill: '#000', stroke: 'none', 'stroke-width': 1, 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter', 'fill-rule': 'nonzero', fo: 1, so: 1, op: 1 }, new DOMMatrix());
  if (!layers.length) throw new Error('no drawable shapes in the SVG');
  return { layers, defs };
}
const el = (L) => `<path d="${L.d}" fill="${L.fill}"${L.rule === 'evenodd' ? ' fill-rule="evenodd"' : ''}${L.fo < 1 && L.fill !== 'none' ? ` fill-opacity="${r3(L.fo)}"` : ''}` +
  (L.stroke !== 'none' ? ` stroke="${L.stroke}" stroke-width="${r3(L.sw)}" stroke-linecap="${L.cap}" stroke-linejoin="${L.join}"${L.dash ? ` stroke-dasharray="${L.dash}"` : ''}${L.so < 1 ? ` stroke-opacity="${r3(L.so)}"` : ''}` : '') +
  `${L.op < 1 ? ` opacity="${r3(L.op)}"` : ''}/>`;
const draw = (layers) => `<g>${layers.map(el).join('')}</g>`;
const paintAll = (layers, f) => layers.map((L, i) => ({ ...L, fill: L.fill === 'none' ? 'none' : f(L.fill, i), stroke: L.stroke === 'none' ? 'none' : f(L.stroke, i) }));
const tint = (body, color) => body.replace(/\b(fill|stroke)="(?!none)[^"]*"/g, `$1="${color}"`);
const pathEl = (d, attrs) => `<path d="${d}" ${Object.entries({ fill: 'none', ...attrs }).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`;
const shift = (body, x, y) => `<g transform="translate(${r3(x)} ${r3(y)})">${body}</g>`;
// silhouette as flat shapes in one colour; traced when a pixel effect has already bent the picture
const flatGlyph = (st, color) => st.bent || !st.layers.length ? pathEl(contour(st, 0), { fill: color, 'fill-rule': 'evenodd' }) : tint(st.flat ?? draw(st.layers), color);
const maskGlyph = (st) => { const id = 'fxm' + st.uid++; return [id, `<mask id="${id}" maskUnits="userSpaceOnUse" x="${r3(st.vb[0] - st.vb[2])}" y="${r3(st.vb[1] - st.vb[3])}" width="${3 * st.vb[2]}" height="${3 * st.vb[3]}">${flatGlyph(st, '#fff')}</mask>`]; };
const X = (st, p) => st.vb[0] + p * st.vb[2], Y = (st, p) => st.vb[1] + p * st.vb[3];
const gradient = (st, id, cols, angle, type = 'linear') => { const t = angle * Math.PI / 180, dx = Math.cos(t) / 2, dy = Math.sin(t) / 2, W = st.vb[2];
  const stops = cols.map((c, i) => `<stop offset="${r3(i / Math.max(1, cols.length - 1))}" stop-color="${hex(c)}"/>`).join('');
  return type === 'radial' ? `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${r3(X(st, .5))}" cy="${r3(Y(st, .5))}" r="${r3(W * .5)}" fx="${r3(X(st, .4))}" fy="${r3(Y(st, .35))}">${stops}</radialGradient>`
    : `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${r3(X(st, .5 - dx))}" y1="${r3(Y(st, .5 - dy))}" x2="${r3(X(st, .5 + dx))}" y2="${r3(Y(st, .5 + dy))}">${stops}</linearGradient>`; };

// ---- contour of the signed distance field at `level` (glyph units, + inside), as closed polylines
function trace(st, level, F = field(st).signed) {
  const next = new Map(), at = (x, y) => F[y * N + x] - level, pts = new Map();
  const cut = (k) => { let q = pts.get(k); if (!q) { const i = k >> 1, x = i % N, y = i / N | 0, a = at(x, y), b = k & 1 ? at(x, y + 1) : at(x + 1, y), t = a / (a - b);
    pts.set(k, q = k & 1 ? [x, y + t] : [x + t, y]); } return q; };
  const T = [, [1, 0], [0, 3], [1, 3], [3, 2], [1, 0, 3, 2], [0, 2], [1, 2], [2, 1], [2, 0], [0, 3, 2, 1], [2, 3], [3, 1], [3, 0], [0, 1]];  // 0 top 1 left 2 bottom 3 right
  for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) {
    const c = (at(x, y) > 0) | (at(x + 1, y) > 0) << 1 | (at(x + 1, y + 1) > 0) << 2 | (at(x, y + 1) > 0) << 3; if (!c || c === 15) continue;
    const i = y * N + x, K = [i * 2, i * 2 + 1, (i + N) * 2, (i + 1) * 2 + 1], t = T[c]; for (let j = 0; j < t.length; j += 2) next.set(K[t[j]], K[t[j + 1]]); }
  const loops = [], s = (1 + 2 * st.pad) / N;
  while (next.size) { let k = next.keys().next().value; const loop = [];
    while (next.has(k)) { const q = cut(k); loop.push([(q[0] + .5) * s - st.pad, (q[1] + .5) * s - st.pad]); const n = next.get(k); next.delete(k); k = n; }
    if (loop.length > 12) loops.push(loop); }
  return loops;
}
// curve fitting is done in field pixels: paper's fitter loses precision on a 24-unit grid
const smooth = (st, loop) => { const k = st.vb[2] / N, p = new paper.Path({ segments: loop.map(q => [q[0] * N, q[1] * N]), closed: true, insert: false }); p.simplify(.6); p.scale(k, [0, 0]); p.translate([st.vb[0], st.vb[1]]); return p; };
const contour = (st, level) => trace(st, level).map(l => smooth(st, l).pathData).join('');
const even = (loop, step) => { const p = new paper.Path({ segments: loop, closed: true, insert: false }), n = Math.max(8, Math.round(p.length / step)), out = [];
  for (let i = 0; i < n; i++) { const o = p.length * i / n, q = p.getPointAt(o), m = p.getNormalAt(o) || { x: 0, y: 0 }; out.push([q.x, q.y, m.x, m.y]); } return out; };
const poly = (st, pts, closed = true) => 'M' + pts.map(q => r3(X(st, q[0])) + ' ' + r3(Y(st, q[1]))).join('L') + (closed ? 'Z' : '');
const curve = (st, pts, closed) => { const p = new paper.Path({ segments: pts.map(q => [X(st, q[0]), Y(st, q[1])]), closed, insert: false }); p.smooth({ type: 'catmull-rom', factor: .5 }); return p.pathData; };
const wobble = (rnd) => { const k = Array.from({ length: 5 }, () => [rnd() * 6.283, .5 + rnd()]); return (s) => k.reduce((v, [o, a], i) => v + a * Math.sin(s * (i + 1) * 1.7 + o) / (i + 1), 0) / 2; };

// ---- bending: every curve is split, points move by f and handles by its derivative, so paths stay smooth and strokes stay live
const paths = (L) => { const it = new paper.CompoundPath({ pathData: L.d, insert: false }); return it.children.length ? it.children : [it]; };
function bend(st, f) {
  const [x0, y0, w, h] = st.vb, step = w / 26, e = 1e-3;
  const g = (x, y) => { const q = f((x - x0) / w, (y - y0) / h); return [x0 + q[0] * w, y0 + q[1] * h]; };
  const side = (px, py, hx, hy) => { const l = Math.hypot(hx - px, hy - py), a = g(px, py); if (l < 1e-6) return a; const b = g(px + (hx - px) * e, py + (hy - py) * e); return [a[0] + (b[0] - a[0]) / e, a[1] + (b[1] - a[1]) / e]; };
  return st.layers.map(L => ({ ...L, d: paths(L).filter(p => p.curves.length).map(p => { let d = '';
    p.curves.forEach((c, i) => { const v = c.getValues(), n = Math.max(1, Math.ceil(c.length / step));
      for (let k = 0; k < n; k++) { const q = paper.Curve.getPart(v, k / n, (k + 1) / n);
        if (c.isStraight()) { q[2] = q[0] + (q[6] - q[0]) / 3; q[3] = q[1] + (q[7] - q[1]) / 3; q[4] = q[6] - (q[6] - q[0]) / 3; q[5] = q[7] - (q[7] - q[1]) / 3; }
        const a = g(q[0], q[1]), b = side(q[0], q[1], q[2], q[3]), m = side(q[6], q[7], q[4], q[5]), z = g(q[6], q[7]);
        if (!i && !k) d += `M${r3(a[0])} ${r3(a[1])}`; d += `C${[...b, ...m, ...z].map(r3).join(' ')}`; } });
    return d + (p.closed ? 'Z' : ''); }).join('') }));
}
const jag = (st, step, f) => st.layers.map(L => ({ ...L, d: paths(L).filter(p => p.length > 0).map(p => { let n = Math.max(3, Math.round(p.length / (step * st.vb[2]))); if (p.closed && n % 2) n++;
  const pts = []; for (let i = 0; i <= n - (p.closed ? 1 : 0); i++) { const o = p.length * i / n, q = p.getPointAt(o), m = p.getNormalAt(o) || { x: 0, y: 0 }, k = f(i, n) * st.vb[2]; pts.push(r3(q.x + m.x * k) + ' ' + r3(q.y + m.y * k)); }
  return 'M' + pts.join('L') + (p.closed ? 'Z' : ''); }).join('') }));
const V = (name, def, f) => { FX.vec[name] = f; f.def = def; };
const warp = (name, def, f) => V(name, def, (st, a) => ({ layers: bend(st, f(a, st)) }));
warp('wave', { amp: .035, freq: 2.2 }, a => (x, y) => [x + a.amp * .6 * Math.sin(y * 6.283 * a.freq), y + a.amp * Math.sin(x * 6.283 * a.freq)]);
warp('ripple', { amp: .016, freq: 9 }, a => (x, y) => { const dx = x - .5, dy = y - .5, r = Math.hypot(dx, dy) + 1e-6, k = a.amp * Math.sin(r * 6.283 * a.freq) / r; return [x + dx * k, y + dy * k]; });
warp('arc', { bend: 80 }, a => { const t = a.bend * Math.PI / 180, R = 1 / t, sag = R * (1 - Math.cos(t / 2)) / 2;  // bend the box around a circle, like arched lettering
  return (x, y) => { const r = R + .5 - y, u = (x - .5) * t; return [.5 + r * Math.sin(u), .5 + R - r * Math.cos(u) - sag]; }; });
warp('liquify', { amp: .075 }, (a, st) => { const b = Array.from({ length: 5 }, () => [.2 + .6 * st.rnd(), .2 + .6 * st.rnd(), .16 + .12 * st.rnd(), st.rnd() * 6.283]);
  return (x, y) => { let X = x, Y = y; for (const [cx, cy, r, t] of b) { const k = a.amp * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r)); X += k * Math.cos(t); Y += k * Math.sin(t); } return [X, Y]; }; });
warp('twist', { angle: 80 }, a => (x, y) => { const dx = x - .5, dy = y - .5, r = Math.hypot(dx, dy), t = a.angle * Math.PI / 180 * Math.max(0, 1 - r / .62) ** 1.4, c = Math.cos(t), s = Math.sin(t); return [.5 + dx * c - dy * s, .5 + dx * s + dy * c]; });
warp('radial', { amount: .5, radius: .55 }, a => (x, y) => { const dx = x - .5, dy = y - .5, r = Math.hypot(dx, dy), t = Math.min(1, r / a.radius), k = r >= a.radius ? 1 : a.amount > 0 ? 1 + a.amount * (1 - t) ** 1.2 : 1 + a.amount * (1 - t) ** .8; return [.5 + dx * k, .5 + dy * k]; });
warp('sphere', { amount: .8 }, a => (x, y) => { const dx = (x - .5) / .52, dy = (y - .5) / .52, r = Math.min(1, Math.hypot(dx, dy)) + 1e-6, k = 1 + a.amount * (Math.sin(r * 1.5708) / r - 1); return [.5 + dx * k * .5, .5 + dy * k * .5]; });
warp('perspective', { amount: .95 }, a => (x, y) => { const w = 1 + a.amount * (1 - y); return [.5 + (x - .5) / w * (1 + a.amount * .25), .06 + (y / w) * (1 - .06)]; });
warp('skew', { x: 14, y: 0 }, a => (x, y) => [x - (y - .5) * Math.tan(a.x * Math.PI / 180), y - (x - .5) * Math.tan(a.y * Math.PI / 180)]);
V('zigzag', { amp: .016, step: .032 }, (st, a) => ({ layers: jag(st, a.step, i => i % 2 ? a.amp : -a.amp) }));
V('roughen', { amp: .014, step: .014 }, (st, a) => ({ layers: jag(st, a.step, () => (st.rnd() - .5) * 2 * a.amp) }));
V('fragment', { pieces: 16, gap: .05, spin: 14 }, (st, a) => {
  const n = a.pieces | 0, s = Array.from({ length: n }, () => [st.rnd(), st.rnd()]); let defs = '', body = '';
  for (let it = 0; it < 3; it++) for (const p of s) for (const q of s) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (p !== q && d < .2) { p[0] += (p[0] - q[0]) * .15; p[1] += (p[1] - q[1]) * .15; } }
  const src = st.flat ?? draw(st.layers);
  s.forEach((p, i) => { let c = [[-.3, -.3], [1.3, -.3], [1.3, 1.3], [-.3, 1.3]];  // Voronoi cell by half-plane clipping
    for (const q of s) if (q !== p) { const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, nx = p[0] - q[0], ny = p[1] - q[1], side = (v) => (v[0] - mx) * nx + (v[1] - my) * ny, o = [];
      c.forEach((v, k) => { const w = c[(k + 1) % c.length], A = side(v), B = side(w); if (A >= 0) o.push(v); if (A * B < 0) o.push([v[0] + (w[0] - v[0]) * A / (A - B), v[1] + (w[1] - v[1]) * A / (A - B)]); }); c = o; }
    if (c.length < 3) return; const id = 'fxf' + st.uid++, dx = (p[0] - .5) * a.gap * 2.4, dy = (p[1] - .5) * a.gap * 2.4, t = (st.rnd() - .5) * a.spin;
    defs += `<clipPath id="${id}"><path d="${poly(st, c)}"/></clipPath>`;
    body += `<g transform="translate(${r3(dx * st.vb[2])} ${r3(dy * st.vb[3])}) rotate(${r3(t)} ${r3(X(st, p[0]))} ${r3(Y(st, p[1]))})"><g clip-path="url(#${id})">${src}</g></g>`; });
  return { defs, body };
});

// ---- cells read from the picture (pixelate, mosaic, pixel art)
function cells(st, n) {
  const x = st.cur.getContext('2d'), S = st.S, d = x.getImageData(0, 0, S, S).data, G = S / (1 + 2 * st.pad), e = Math.ceil(st.pad * n), out = [];
  for (let j = -e; j < n + e; j++) for (let i = -e; i < n + e; i++) { let r = 0, g = 0, b = 0, a = 0, c = 0;
    const x0 = Math.round((st.pad + i / n) * G), x1 = Math.round((st.pad + (i + 1) / n) * G), y0 = Math.round((st.pad + j / n) * G), y1 = Math.round((st.pad + (j + 1) / n) * G);
    for (let y = Math.max(0, y0); y < Math.min(S, y1); y += 2) for (let q = Math.max(0, x0); q < Math.min(S, x1); q += 2) { const k = (y * S + q) * 4, A = d[k + 3]; r += d[k] * A; g += d[k + 1] * A; b += d[k + 2] * A; a += A; c++; }
    if (c && a / c / 255 > .02) out.push({ i, j, a: a / c / 255, c: [r / a / 255, g / a / 255, b / a / 255] }); }
  return out;
}
const rects = (st, n, list, gap = 0) => { const w = st.vb[2] / n, out = []; let last = null;
  for (const c of list) { const col = hex(c.c); if (!gap && last && last.j === c.j && last.i + last.k === c.i && last.col === col) { last.k++; continue; } out.push(last = { i: c.i, j: c.j, k: 1, col }); }
  return `<g shape-rendering="${gap ? 'auto' : 'crispEdges'}">${out.map(q => `<rect x="${r3(X(st, (q.i + gap / 2) / n))}" y="${r3(Y(st, (q.j + gap / 2) / n))}" width="${r3(w * (q.k - gap))}" height="${r3(w * (1 - gap))}" fill="${q.col}"/>`).join('')}</g>`; };
V('pixelate', { cells: 18 }, (st, a) => ({ body: rects(st, a.cells, cells(st, a.cells).filter(c => c.a > .5)) }));
V('mosaic', { cells: 22, gap: .14, vary: .3 }, (st, a) => ({ body: rects(st, a.cells, cells(st, a.cells).filter(c => c.a > .4).map(c => { const t = (st.rnd() - .5) * 2 * a.vary; return { ...c, c: mix(c.c, t > 0 ? [1, 1, 1] : [0, 0, 0], Math.abs(t)) }; }), a.gap) }));
const near = (c, pal) => pal.reduce((b, q) => { const d = (q[0] - c[0]) ** 2 * .9 + (q[1] - c[1]) ** 2 * 1.8 + (q[2] - c[2]) ** 2 * .6; return d < b[0] ? [d, q] : b; }, [9, c])[1];
V('sprite', { cells: 24, shades: 3, outline: 1, dither: 0 }, (st, a) => {  // game sprite: lit from the top left, few tones, dark outline
  const n = a.cells, list = cells(st, n).filter(c => c.a > .5), on = new Map(list.map(c => [c.i + ',' + c.j, c])), out = [];
  for (const c of list) { const depth = (dx, dy) => { let k = 0; while (k < 5 && on.has((c.i + dx * (k + 1)) + ',' + (c.j + dy * (k + 1)))) k++; return k; };
    let t = (Math.min(depth(1, 0), 4) + Math.min(depth(0, 1), 4) - Math.min(depth(-1, 0), 4) - Math.min(depth(0, -1), 4)) / 8;
    if (a.dither) t += ((c.i + c.j) & 1 ? .16 : -.16); const q = Math.round(t * (a.shades - 1)) / (a.shades - 1 || 1);
    let col = q > 0 ? mix(c.c, [1, 1, .85], q * .6) : mix(c.c, [.08, .04, .25], -q * .62); if (a.c.length) col = near(col, a.c); out.push({ ...c, c: col }); }
  if (a.outline) { const o = new Set(); for (const c of list) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (c.i + x) + ',' + (c.j + y); if (!on.has(k)) o.add(k); }
    for (const k of o) { const [i, j] = k.split(',').map(Number); out.push({ i, j, c: [.07, .06, .14] }); } }
  return { body: rects(st, n, out.sort((p, q) => p.j - q.j || p.i - q.i)) };
});

// ---- colour
const recolor = (name, def, f) => V(name, def, (st, a) => ({ layers: paintAll(st.layers, (c) => /^url/.test(c) ? c : hex(f(rgb(c), a))) }));
recolor('solid', {}, (c, a) => a.c[0]); recolor('overlay', { amount: .65 }, (c, a) => mix(c, a.c[0], a.amount)); recolor('invert', {}, (c) => c.map(v => 1 - v));
recolor('mono', {}, (c, a) => { const t = lum(c); return t < .5 ? mix([0, 0, 0], a.c[0], .25 + t * 1.5) : mix(a.c[0], [1, 1, 1], t * 2 - 1); });
recolor('pastel', { amount: .62 }, (c, a) => { const g = lum(c), s = c.map(v => clamp(g + (v - g) * 1.15)); return mix(s, [1, 1, 1], a.amount); });
V('gradient', { angle: 45, radial: 0 }, (st, a) => { const id = 'fxg' + st.uid++; return { defs: gradient(st, id, a.c, a.angle, a.radial ? 'radial' : 'linear'), layers: paintAll(st.layers, () => `url(#${id})`) }; });
V('bands', { angle: 45 }, (st, a) => {  // duotone / multitone: tones by brightness, or diagonal bands when the glyph has one colour
  const n = a.c.length; if (!st.mono) { const ls = st.layers.flatMap(l => [l.fill, l.stroke]).filter(c => c !== 'none' && !/^url/.test(c)).map(c => lum(rgb(c))), lo = Math.min(...ls), hi = Math.max(...ls);
    return { layers: paintAll(st.layers, c => /^url/.test(c) ? c : hex(a.c[Math.min(n - 1, Math.floor((lum(rgb(c)) - lo) / (hi - lo + 1e-6) * n))])) }; }
  const [id, defs] = maskGlyph(st), W = st.vb[2]; let s = '';
  a.c.forEach((c, i) => { const y = i ? .08 + i / n * .84 : -1; s += `<rect x="${r3(X(st, -1))}" y="${r3(Y(st, y))}" width="${3 * W}" height="${3 * W}" fill="${hex(c)}"/>`; });
  return { defs, body: `<g mask="url(#${id})"><g transform="rotate(${-a.angle} ${r3(X(st, .5))} ${r3(Y(st, .5))})">${s}</g></g>` }; });
V('blobs', {}, (st, a) => { const [id, m] = maskGlyph(st), W = st.vb[2], at = [[.2, .2], [.85, .3], [.7, .9], [.15, .85]]; let defs = m, s = '';
  a.c.slice(1).forEach((c, i) => { const g = 'fxg' + st.uid++, [x, y] = at[i % 4]; defs += `<radialGradient id="${g}"><stop offset="0" stop-color="${hex(c)}"/><stop offset=".35" stop-color="${hex(c)}" stop-opacity=".8"/><stop offset="1" stop-color="${hex(c)}" stop-opacity="0"/></radialGradient>`;
    s += `<circle cx="${r3(X(st, x))}" cy="${r3(Y(st, y))}" r="${r3(W * .62)}" fill="url(#${g})"/>`; });
  return { defs, body: `<g mask="url(#${id})"><rect x="${r3(X(st, -1))}" y="${r3(Y(st, -1))}" width="${3 * W}" height="${3 * W}" fill="${hex(a.c[0])}"/>${s}</g>` }; });
V('plates', { offset: .035, line: 0 }, (st, a) => {  // shifted ink layers; line = keep a dark key drawing in register
  const o = a.offset * st.vb[2], g = flatGlyph(st, '#000'), dirs = a.c.length === 1 ? [[1, .7]] : a.c.map((_, i) => [Math.cos(i * 6.283 / a.c.length + 3.5), Math.sin(i * 6.283 / a.c.length + 3.5)]);
  const s = a.c.slice(0, a.line ? -1 : undefined).map((c, i) => `<g style="mix-blend-mode:multiply" transform="translate(${r3(dirs[i][0] * o)} ${r3(dirs[i][1] * o)})">${tint(g, hex(c))}</g>`).join('');
  return { body: `<g style="isolation:isolate">${s}${a.line ? pathEl(contour(st, .012), { stroke: hex(a.c.at(-1)), 'stroke-width': r3(.028 * st.vb[2]), 'stroke-linejoin': 'round' }) : ''}</g>` }; });

// ---- shadows made of real shapes
const plain = (st) => st.bent ? flatGlyph(st, '#000') : whole(st);
V('hardShadow', { x: .07, y: .07, count: 1 }, (st, a) => { let u = ''; const n = a.count | 0; for (let i = n; i > 0; i--) u += shift(tint(plain(st), hex(a.c[Math.min(i - 1, a.c.length - 1)])), a.x * i * st.vb[2], a.y * i * st.vb[2]); return { under: u }; });
V('longShadow', { length: .5, angle: 45, fade: 1, opacity: .45 }, (st, a) => {  // ponytail: 48 stacked copies; one swept outline would be lighter if file size ever matters
  const n = 48, t = a.angle * Math.PI / 180, id = 'fxg' + st.uid++, g = tint(plain(st), '#fff'), W = st.vb[2], m = 'fxm' + st.uid++, c = Math.cos(t), s = Math.sin(t); let k = '';
  for (let i = n; i > 0; i--) k += shift(g, c * a.length * W * i / n, s * a.length * W * i / n);
  return { defs: `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${r3(X(st, .5 - c * .3))}" y1="${r3(Y(st, .5 - s * .3))}" x2="${r3(X(st, .5 + c * (.35 + a.length)))}" y2="${r3(Y(st, .5 + s * (.35 + a.length)))}"><stop offset="0" stop-color="${hex(a.c[0])}" stop-opacity="${a.opacity}"/><stop offset="1" stop-color="${hex(a.c[0])}" stop-opacity="${a.fade ? 0 : a.opacity}"/></linearGradient><mask id="${m}" maskUnits="userSpaceOnUse" x="${r3(X(st, -1))}" y="${r3(Y(st, -1))}" width="${3 * W}" height="${3 * W}">${k}</mask>`,
    under: `<rect x="${r3(X(st, -1))}" y="${r3(Y(st, -1))}" width="${3 * W}" height="${3 * W}" fill="url(#${id})" mask="url(#${m})"/>` }; });

// ---- outlines: all follow the traced contour, so they work for filled, stroked and already distorted glyphs
const ring = (st, inner, w, stroke, more = {}) => pathEl(contour(st, -(inner + w / 2)), { stroke, 'stroke-width': r3(w * st.vb[2]), 'stroke-linejoin': 'round', ...more });
V('outline', { width: .04, gap: 0, x: 0, y: 0 }, (st, a) => { let u = ''; const n = a.c.length, w = a.width; if (n > 1) for (let i = n - 1; i >= 0; i--) u += pathEl(contour(st, -(a.gap + (i + 1) * w)), { fill: hex(a.c[i]), 'fill-rule': 'evenodd' });  // nested shapes fill small holes cleanly
  else for (let i = n - 1; i >= 0; i--) u += ring(st, a.gap + i * w - (i || a.gap ? .002 : .006), w + (i || a.gap ? .002 : .006), hex(a.c[i])); return { under: a.x || a.y ? shift(u, a.x * st.vb[2], a.y * st.vb[2]) : u }; });
V('gradientOutline', { width: .05, gap: 0, angle: 45 }, (st, a) => { const id = 'fxg' + st.uid++; return { defs: gradient(st, id, a.c, a.angle), under: ring(st, a.gap - .006, a.width + .006, `url(#${id})`) }; });
V('dashes', { width: .024, gap: .035, dash: .07, space: .045 }, (st, a) => { const W = st.vb[2], lv = -(a.gap + a.width / 2); let s = '';
  for (const l of trace(st, lv)) { const p = smooth(st, l), per = (a.dash + a.space) * W, n = Math.max(3, Math.round(p.length / per)), k = p.length / n / per;  // whole number of dashes, no seam
    s += pathEl(p.pathData, { stroke: hex(a.c[0]), 'stroke-width': r3(a.width * W), 'stroke-linecap': a.dash ? 'butt' : 'round', 'stroke-dasharray': `${r3(Math.max(.001, a.dash * W * k))} ${+(a.space * W * k).toFixed(4)}` }); }
  return { under: s }; });
V('inline', { width: .022, inset: .05 }, (st, a) => { const t = field(st).thick, i = Math.min(a.inset, t * .5), w = Math.min(a.width, t * .45); return { over: pathEl(contour(st, i), { stroke: hex(a.c[0]), 'stroke-width': r3(w * st.vb[2]), 'stroke-linejoin': 'round' }) }; });
V('outlineOnly', { width: .03 }, (st, a) => { const w = Math.min(a.width, field(st).thick * .6); return { body: pathEl(contour(st, w / 2), { stroke: a.c.length ? hex(a.c[0]) : mainColor(st), 'stroke-width': r3(w * st.vb[2]), 'stroke-linejoin': 'round' }) }; });
const mainColor = (st) => { const c = st.layers.flatMap(l => [l.fill, l.stroke]).find(c => c !== 'none' && !/^url/.test(c)); return c || '#111827'; };
V('ribbon', { width: .03, gap: .02, rough: .3, wobble: .006, passes: 1 }, (st, a) => {  // hand-made line: uneven width, wobble, optional repeated passes
  let s = ''; for (const l of trace(st, -(a.gap + a.width / 2))) for (let k = 0; k < a.passes; k++) {
    const pts = even(l, a.rough > .5 ? .009 : .024), n = pts.length, A = wobble(st.rnd), B = wobble(st.rnd), over = a.passes > 1 ? Math.round(n * .035) : 0, start = Math.floor(st.rnd() * n), up = [], dn = [];
    for (let j = 0; j <= n + over - (a.passes > 1 ? 0 : Math.round(n * .012)); j++) { const q = pts[(start + j) % n], u = j / n * 6.283 * Math.max(1, n / (a.rough > .5 ? 60 : 45)), m = A(u) * a.wobble, w = a.width / 2 * Math.max(.18, 1 + B(u * 1.3) * .55 + (a.rough > .5 ? (st.rnd() - .5) * a.rough * 1.4 : 0));
      up.push([q[0] + q[2] * (m + w), q[1] + q[3] * (m + w)]); dn.push([q[0] + q[2] * (m - w * (a.rough > .5 ? 1 + (st.rnd() - .5) * a.rough : 1)), q[1] + q[3] * (m - w)]); }
    const all = up.concat(dn.reverse()); s += pathEl(a.rough > .5 ? poly(st, all) : curve(st, all, true), { fill: hex(a.c[0]), ...(a.passes > 1 ? { opacity: .8 } : {}) }); }
  return { under: s }; });

// ---- patterns: real dots and lines behind a glyph-shaped mask (no <pattern>, design tools drop it)
const pattern = (st, a, marks) => { const [id, defs] = maskGlyph(st), W = st.vb[2], bg = a.c.length > 1 ? `<rect x="${r3(X(st, -.5))}" y="${r3(Y(st, -.5))}" width="${2 * W}" height="${2 * W}" fill="${hex(a.c[1])}"/>` : '';
  return { defs, body: `<g mask="url(#${id})">${bg}${marks}</g>` }; };
const grid = (step, angle, f) => { const t = angle * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), n = Math.ceil(.95 / step), out = []; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const x = .5 + (i * c - j * s) * step, y = .5 + (i * s + j * c) * step; if (x > -.12 && x < 1.12 && y > -.12 && y < 1.12) out.push(f(x, y, i, j)); } return out.join(''); };
const dot = (st, x, y, r, col) => r < .0012 ? '' : `<circle cx="${r3(X(st, x))}" cy="${r3(Y(st, y))}" r="${r3(r * st.vb[2])}"${col ? ` fill="${col}"` : ''}/>`;
const lines = (st, step, angle, w, color) => { const n = Math.ceil(.8 / step); let d = ''; for (let i = -n; i <= n; i++) d += `M${r3(X(st, -.3))} ${r3(Y(st, .5 + i * step))}H${r3(X(st, 1.3))}`; return `<path transform="rotate(${angle} ${r3(X(st, .5))} ${r3(Y(st, .5))})" d="${d}" fill="none" stroke="${color}" stroke-width="${r3(w * st.vb[2])}"/>`; };
V('dots', { step: .055, size: .34, angle: 45, fade: 0 }, (st, a) => pattern(st, a, `<g fill="${hex(a.c[0])}">${grid(a.step, a.angle, (x, y) => dot(st, x, y, a.step * (a.fade ? clamp(.1 + a.size * 1.75 * (a.fade * (y * .8 + x * .2) + (1 - a.fade) * .5), .06, .72) : a.size)))}</g>`));
V('stripes', { step: .085, width: .5, angle: -45 }, (st, a) => pattern(st, a, lines(st, a.step, a.angle, a.step * a.width, hex(a.c[0]))));
V('gridlines', { step: .075, width: .16 }, (st, a) => pattern(st, a, lines(st, a.step, 0, a.step * a.width, hex(a.c[0])) + lines(st, a.step, 90, a.step * a.width, hex(a.c[0]))));
V('crosshatch', { step: .036, width: .2, shade: 0 }, (st, a) => { const c = hex(a.c[0]); if (!a.shade) return pattern(st, a, lines(st, a.step, 45, a.step * a.width, c) + lines(st, a.step, -45, a.step * a.width, c));
  // drawn hatching: short uneven strokes, more directions towards the bottom right
  let d = ''; [[45, .0], [-45, .42], [0, .68]].forEach(([ang, from]) => { const t = ang * Math.PI / 180, cx = Math.cos(t), sy = Math.sin(t), n = Math.ceil(.85 / a.step);
    for (let i = -n; i <= n; i++) { let u = -.85 + st.rnd() * .05; while (u < .85) { const len = .1 + st.rnd() * .16, m = i * a.step + (st.rnd() - .5) * a.step * .3, x = .5 + u * cx - m * sy, y = .5 + u * sy + m * cx, x2 = x + len * cx, y2 = y + len * sy, dark = (x + x2) * .25 + (y + y2) * .25;
      if (dark > from && x > -.2 && x < 1.2 && y > -.2 && y < 1.2) d += `M${r3(X(st, x))} ${r3(Y(st, y))}L${r3(X(st, x2))} ${r3(Y(st, y2 + (st.rnd() - .5) * .006))}`; u += len + .006 + st.rnd() * .012; } } });
  const p = pattern(st, a, pathEl(d, { stroke: c, 'stroke-width': r3(a.step * a.width * st.vb[2]), 'stroke-linecap': 'round' })); if (!st.mono) p.body += draw(st.layers.filter(l => l.fill !== 'none').map(l => ({ ...l, fill: 'none', stroke: c, sw: .010 * st.vb[2], join: 'round' })));
  p.body += pathEl(contour(st, .006), { stroke: c, 'stroke-width': r3(.012 * st.vb[2]), 'stroke-linejoin': 'round' }); return p; });
V('stipple', { size: .0052, count: 5200, color: 0 }, (st, a) => {  // dart throwing with a tone-dependent radius; color = paint dots instead of ink dots
  const F = field(st), k = N / (1 + 2 * st.pad), sd = (x, y) => F.signed[clamp(Math.round((y + st.pad) * k), 0, N - 1) * N + clamp(Math.round((x + st.pad) * k), 0, N - 1)], pts = [], cell = .02, map = new Map(), out = [];
  const px = a.color || !st.mono ? st.cur.getContext('2d').getImageData(0, 0, st.S, st.S).data : null;
  for (let t = 0; t < a.count * 14 && pts.length < a.count; t++) { const x = st.rnd(), y = st.rnd(), d = sd(x, y); if (d < a.size * .6) continue;
    const q0 = (Math.round((y + st.pad) * st.S / (1 + 2 * st.pad)) * st.S + Math.round((x + st.pad) * st.S / (1 + 2 * st.pad))) * 4,
      tone = clamp(.15 + .9 * (x * .45 + y * .65) - .12 + .25 * Math.exp(-d / .02) + (px && !a.color ? .55 - 1.1 * lum([px[q0] / 255, px[q0 + 1] / 255, px[q0 + 2] / 255]) : 0)), r = a.color ? a.size * 1.55 : a.size * (3.9 - 2.5 * tone), gx = x / cell | 0, gy = y / cell | 0, reach = Math.ceil(r / cell); let ok = true;
    for (let j = -reach; ok && j <= reach; j++) for (let i = -reach; i <= reach; i++) for (const q of map.get((gy + j) * 99 + gx + i) || []) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 < r * r) { ok = false; break; }
    if (!ok) continue; const p = [x, y]; pts.push(p); const key = gy * 99 + gx; map.has(key) ? map.get(key).push(p) : map.set(key, [p]); let col = '';
    if (a.color) { const q = q0, b = [px[q] / 255, px[q + 1] / 255, px[q + 2] / 255], w = st.rnd(); col = hex(w < .5 ? mix(b, [1, 1, 1], st.rnd() * .45) : w < .75 ? mix(b, a.c[0], .75) : mix(b, a.c[1], .7)); }
    out.push(dot(st, x, y, a.size * (a.color ? .8 + st.rnd() * .4 : .75 + tone * .5), col)); }
  return { body: `<g fill="${hex(a.c[0])}">${out.join('')}</g>` }; });
V('wireframe', { points: 34, width: .007, node: .013 }, (st, a) => {  // contour points + inner points, Delaunay edges that stay inside
  const F = field(st), k = N / (1 + 2 * st.pad), sd = (x, y) => F.signed[clamp(Math.round((y + st.pad) * k), 0, N - 1) * N + clamp(Math.round((x + st.pad) * k), 0, N - 1)], lv = .004, loops = trace(st, lv), step = clamp(loops.reduce((s, l) => s + new paper.Path({ segments: l, closed: true, insert: false }).length, 0) / a.points / 1.6, .04, .12);
  const rim = loops.map(l => even(l, step).map(q => [q[0], q[1]])), P = rim.flat(); for (let y = step / 2, r = 0; y < 1; y += step * .9, r++) for (let x = (r % 2) * step / 2; x < 1; x += step) if (sd(x, y) > step * .5) P.push([x + (st.rnd() - .5) * step * .3, y + (st.rnd() - .5) * step * .3]);
  const E = new Set(), n = P.length; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let m = j + 1; m < n; m++) { const [A, B, C] = [P[i], P[j], P[m]], D = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1])); if (Math.abs(D) < 1e-7) continue;
    if (Math.hypot(A[0] - B[0], A[1] - B[1]) > step * 3 || Math.hypot(A[0] - C[0], A[1] - C[1]) > step * 3) continue; const q = (p) => p[0] ** 2 + p[1] ** 2, ux = (q(A) * (B[1] - C[1]) + q(B) * (C[1] - A[1]) + q(C) * (A[1] - B[1])) / D, uy = (q(A) * (C[0] - B[0]) + q(B) * (A[0] - C[0]) + q(C) * (B[0] - A[0])) / D, R = (A[0] - ux) ** 2 + (A[1] - uy) ** 2 - 1e-9;
    let ok = true; for (let t = 0; t < n; t++) if (t !== i && t !== j && t !== m && (P[t][0] - ux) ** 2 + (P[t][1] - uy) ** 2 < R) { ok = false; break; } if (ok) for (const [u, v] of [[i, j], [j, m], [i, m]]) { let inside = true; for (let s = 1; s < 8; s++) if (sd(P[u][0] + (P[v][0] - P[u][0]) * s / 8, P[u][1] + (P[v][1] - P[u][1]) * s / 8) < -.004) inside = false; if (inside) E.add(u + ',' + v); } }
  let d = ''; for (const e of E) { const [u, v] = e.split(',').map(Number); d += poly(st, [P[u], P[v]], false); } for (const l of rim) d += poly(st, l);
  return { body: pathEl(d, { stroke: hex(a.c[0]), 'stroke-width': r3(a.width * st.vb[2]), 'stroke-linejoin': 'round' }) + `<g fill="${hex(a.c[1] || a.c[0])}">${P.map(q => dot(st, q[0], q[1], a.node)).join('')}</g>` }; });

// ---- transparency
const hide = (st, white, black) => { const id = 'fxm' + st.uid++, b = `x="${r3(X(st, -1))}" y="${r3(Y(st, -1))}" width="${3 * st.vb[2]}" height="${3 * st.vb[3]}"`; return [id, `<mask id="${id}" maskUnits="userSpaceOnUse" ${b}><rect ${b} fill="${white}"/>${black}</mask>`]; };
V('fade', { opacity: .5 }, (st, a) => ({ wrap: (b) => `<g opacity="${a.opacity}">${b}</g>` }));
V('cutout', { x: .74, y: .74, size: .21 }, (st, a) => { const [id, defs] = hide(st, '#fff', `<circle cx="${r3(X(st, a.x))}" cy="${r3(Y(st, a.y))}" r="${r3(a.size * st.vb[2])}" fill="#000"/>`); return { defs, wrap: (b) => `<g mask="url(#${id})">${b}</g>` }; });
V('knockout', { radius: .22, scale: .62 }, (st, a) => { const k = a.scale, g = `<g transform="translate(${r3(X(st, .5) * (1 - k))} ${r3(Y(st, .5) * (1 - k))}) scale(${k})">${flatGlyph(st, '#000')}</g>`, [id, defs] = hide(st, '#fff', g), W = st.vb[2];
  return { defs, body: `<rect x="${r3(X(st, 0))}" y="${r3(Y(st, 0))}" width="${r3(W)}" height="${r3(W)}" rx="${r3(a.radius * W)}" fill="${a.c.length ? hex(a.c[0]) : mainColor(st)}" mask="url(#${id})"/>` }; });
V('gradientMask', { angle: 90, start: .2, end: .95 }, (st, a) => { const id = 'fxg' + st.uid++, t = a.angle * Math.PI / 180, dx = Math.cos(t) / 2, dy = Math.sin(t) / 2;
  const [m, defs] = hide(st, `url(#${id})`, ''); return { defs: `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${r3(X(st, .5 - dx))}" y1="${r3(Y(st, .5 - dy))}" x2="${r3(X(st, .5 + dx))}" y2="${r3(Y(st, .5 + dy))}"><stop offset="${a.start}" stop-color="#fff"/><stop offset="${a.end}" stop-color="#000"/></linearGradient>` + defs, wrap: (b) => `<g mask="url(#${m})">${b}</g>` }; });
