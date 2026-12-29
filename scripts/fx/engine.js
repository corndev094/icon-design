// icon-design effect engine. Runs inside headless Chrome (see ../shade.py), one page for many jobs.
// A job = one glyph + an ordered list of passes. State: cur (picture so far), shape (silhouette used for edges),
// layers (vector form of the glyph), and under/over/defs (vector extras) for the editable SVG.
// Coordinates: p = 0..1 over the glyph's own viewBox, y down; the canvas adds `pad` on every side.
const FX = { gl: {}, vec: {}, js: {} }, INF = 1e12, N = 1024;
const canvas = (w, h = w) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
const copy = (c) => { const k = canvas(c.width, c.height); k.getContext('2d').drawImage(c, 0, 0); return k; };
const rng = (a) => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = (c) => '#' + c.slice(0, 3).map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
const rgb = (() => { const x = canvas(1).getContext('2d', { willReadFrequently: true }); return (s) => { x.clearRect(0, 0, 1, 1); x.fillStyle = '#000';
  x.fillStyle = s; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255); }; })();
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), lum = (c) => .299 * c[0] + .587 * c[1] + .114 * c[2];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), r3 = (v) => +(+v).toFixed(3);

async function picture(src, w, h) {  // image url -> canvas, "cover" fitted
  const im = new Image(); im.src = src; await im.decode();
  const k = canvas(w, h), s = Math.max(w / im.width, h / im.height);
  k.getContext('2d').drawImage(im, (w - im.width * s) / 2, (h - im.height * s) / 2, im.width * s, im.height * s); return k;
}
const doc = (st, body, defs = st.defs) => { const [x, y, w, h] = st.vb, P = st.pad;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[x - P * w, y - P * h, w * (1 + 2 * P), h * (1 + 2 * P)].map(r3).join(' ')}">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`; };
const raster = (st, body, defs) => picture('data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(doc(st, body, defs).replace('<svg ', `<svg width="${st.S}" height="${st.S}" `)), st.S, st.S);
const paint = (dst, src, op = 'source-over') => { const x = dst.getContext('2d'); x.globalCompositeOperation = op; x.drawImage(src, 0, 0, dst.width, dst.height);
  x.globalCompositeOperation = 'source-over'; };

// ---- distance to the silhouette edge
function edt(f, border) {  // exact squared distance transform, in place
  const line = (get, set) => { const v = new Int32Array(N + 2), z = new Float64Array(N + 3), q = new Float64Array(N + 2).fill(border);
    for (let i = 0; i < N; i++) q[i + 1] = get(i);
    let j = 0; z[0] = -INF; z[1] = INF;
    for (let i = 1; i < N + 2; i++) { let s;
      do { s = ((q[i] + i * i) - (q[v[j]] + v[j] * v[j])) / (2 * i - 2 * v[j]); } while (s <= z[j] && --j > -1);
      j++; v[j] = i; z[j] = s; z[j + 1] = INF; }
    j = 0; for (let i = 0; i < N + 2; i++) { while (z[j + 1] < i) j++; if (i > 0 && i <= N) set(i - 1, (i - v[j]) ** 2 + q[v[j]]); } };
  for (let c = 0; c < N; c++) line(i => f[i * N + c], (i, w) => { f[i * N + c] = w; });
  for (let r = 0; r < N; r++) line(i => f[r * N + i], (i, w) => { f[r * N + i] = w; });
  for (let i = 0; i < N * N; i++) f[i] = Math.sqrt(f[i]);
  return f;
}
function box(h, R, times = 1) {
  const W = 2 * R + 1, pass = (src, step, jump) => { const d = new Float32Array(N * N);
    for (let r = 0; r < N; r++) { const o = r * jump; let s = 0;
      for (let i = 0; i <= R; i++) s += src[o + i * step];
      for (let i = 0; i < N; i++) { d[o + i * step] = s / W;
        if (i + R + 1 < N) s += src[o + (i + R + 1) * step]; if (i - R >= 0) s -= src[o + (i - R) * step]; } } return d; };
  for (let i = 0; i < times; i++) h = pass(pass(h, 1, N), N, 1);
  return h;
}
function field(st) {  // { inner, signed (glyph units, + inside), thick } of st.shape, cached until the shape changes
  if (st.shape.field) return st.shape.field;
  const k = canvas(N), x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(st.shape, 0, 0, N, N);
  const px = x.getImageData(0, 0, N, N).data, f = new Float64Array(N * N), g = new Float64Array(N * N), G = N / (1 + 2 * st.pad);
  for (let i = 0; i < N * N; i++) { const on = px[i * 4 + 3] > 127; f[i] = on ? INF : 0; g[i] = on ? 0 : INF; }
  edt(f, 0); let top = 0; for (let i = 0; i < N * N; i++) if (f[i] > top) top = f[i];
  if (!top) throw new Error('empty silhouette');
  edt(g, INF); let s = new Float32Array(N * N);
  // anti-aliased pixels carry the sub-pixel position of the edge
  for (let i = 0; i < N * N; i++) { const a = px[i * 4 + 3]; s[i] = (a > 0 && a < 255 && f[i] <= 1 && g[i] <= 1 ? a / 255 - .5 : f[i] ? f[i] - .5 : .5 - g[i]) / G; }
  return st.shape.field = { inner: f, signed: box(s, 1), thick: top / G, top, G, heights: {} };
}
function height(st, bevel, profile) {  // bevel height field, in field pixels
  const F = field(st), key = bevel + profile; if (F.heights[key]) return F.heights[key];
  const b = Math.min(bevel * F.G, F.top), h = new Float32Array(N * N), f = F.inner;
  for (let i = 0; i < N * N; i++) { const t = 1 - Math.min(f[i] / b, 1); h[i] = profile === 'flat' ? b * (1 - t) : b * Math.sqrt(1 - t * t); }
  return F.heights[key] = box(h, Math.max(2, Math.round(b * (profile === 'flat' ? .05 : .14))), profile === 'flat' ? 1 : 3);
}
function blurred(src, px) { if (px < .3) return src; const k = canvas(src.width), x = k.getContext('2d'); x.filter = `blur(${px}px)`; x.drawImage(src, 0, 0); return k; }

// ---- WebGL pass
let GLC = null;
function glContext(S) {
  if (GLC && GLC.c.width === S) return GLC;
  const c = canvas(S), g = c.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  if (!g) throw new Error('WebGL2 unavailable');
  const sh = (P, t, s) => { const q = g.createShader(t); g.shaderSource(q, s); g.compileShader(q);
    if (!g.getShaderParameter(q, g.COMPILE_STATUS)) throw new Error('GLSL: ' + g.getShaderInfoLog(q)); g.attachShader(P, q); };
  const cache = {}, program = (frag) => { if (cache[frag]) return cache[frag];
    const P = g.createProgram();
    sh(P, g.VERTEX_SHADER, '#version 300 es\nout vec2 uv; void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); uv = vec2(q.x, 1. - q.y); gl_Position = vec4(q * 2. - 1., 0, 1); }');
    sh(P, g.FRAGMENT_SHADER, frag); g.linkProgram(P);
    if (!g.getProgramParameter(P, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(P));
    return cache[frag] = P; };
  const tex = {}, bind = (u, P, name, src, mode) => {
    g.activeTexture(g.TEXTURE0 + u); g.bindTexture(g.TEXTURE_2D, tex[name] = tex[name] || g.createTexture());
    if (mode === 'float') { g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.R16F, N, N, 0, g.RED, g.FLOAT, src); }
    else { g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); }
    if (mode === 'mip') g.generateMipmap(g.TEXTURE_2D);
    for (const [a, v] of [[g.TEXTURE_MIN_FILTER, mode === 'mip' ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR],
      [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, v);
    g.uniform1i(g.getUniformLocation(P, name), u); };
  return GLC = { c, g, program, bind };
}
const GLOBAL = { bevel: .06, relief: 1, blur: 0, profile: 'round' };
function params(def, a, strict = true) {  // defaults <- catalogue <- user; unknown names are reported
  const out = { ...def };
  for (const [k, v] of Object.entries(a.set || {})) { if (k in def || k in GLOBAL) out[k] = v;
    else if (strict) throw new Error(`${a.id}: no parameter "${k}". Available: ${Object.keys(def).join(', ') || 'none'}`); }
  for (const [k, v] of Object.entries(a.user || {})) if (k in def) { out[k] = v; a.used.add(k); }
  return out;
}
const lit = (v) => { const s = String(+v); return /[.e]/.test(s) ? s : s + '.'; };
function glPass(st, a) {
  const fx = FX.gl[a.fx], S = st.S, v = params({ ...GLOBAL, ...fx.def }, a), { c, g, program, bind } = glContext(S);
  const fill = (s) => s.replace(/\$(\w+)/g, (m, k) => { if (!(k in v)) throw new Error(`${a.fx}: missing ${m}`); return lit(v[k]); });
  const surface = `float a = T0.a, al = 1.; vec3 src = a > .002 ? T0.rgb / a : vec3(0), col = src;\n${fx.surf}\n${/\bsrc\b|mono/.test(fx.surf) ? '' : 'if (mono < .5) col *= 1. - .6 * seam(p);'}\na *= al; o = vec4(clamp(col, 0., 1.) * a, a);`;
  const P = program(FRAG.replace('//FN', () => fill(fx.fn || '')).replace('//BODY', () => fill(fx.surf ? surface : fx.free)));
  g.useProgram(P);
  const F = field(st), G = S / (1 + 2 * st.pad), sigma = v.blur * G;
  const from = a.stage === 'post' || a.stage === 'mask' ? st.cur : st.shape;
  bind(0, P, 'T', st.cur, 'mip'); bind(1, P, 'M', st.shape); bind(2, P, 'H', height(st, v.bevel, v.profile), 'float'); bind(3, P, 'D', F.signed, 'float');
  bind(4, P, 'B', blurred(from, sigma)); bind(5, P, 'I', st.image || st.cur); bind(6, P, 'K', st.bg || canvas(S));
  const cols = a.colors.length ? a.colors : [[0, 0, 0]], used = Math.min(5, a.colors.length), U = (n) => g.getUniformLocation(P, n);
  g.uniform3fv(U('C'), Array.from({ length: 5 }, (_, i) => cols[Math.min(i, cols.length - 1)]).flat()); g.uniform1i(U('NC'), used);
  g.uniform1f(U('seed'), st.seed); g.uniform1f(U('relief'), v.relief); g.uniform1f(U('P'), st.pad); g.uniform1f(U('thick'), F.thick);
  g.uniform1f(U('px'), 1 / G); g.uniform1f(U('hasI'), st.image ? 1 : 0); g.uniform1f(U('hasK'), st.bg ? 1 : 0); g.uniform1f(U('mono'), st.mono ? 1 : 0);
  g.viewport(0, 0, S, S); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  if (g.getError()) throw new Error('WebGL error in ' + a.fx);
  return copy(c);
}

// ---- job runner
async function run(job) {
  Math.random = rng(1 + Math.round(job.seed * 1000)); if (window.brush) { brush.seed(job.seed + 1); brush.noiseSeed(job.seed + 1); }
  const S = job.S, st = { S, pad: job.pad, vb: job.vb, seed: job.seed, under: '', over: '', wrap: (b) => b, skipped: [], uid: 0, rnd: Math.random, used: new Set() };
  Object.assign(st, job.vector ? readSVG(job.svg) : { layers: [], defs: '' });
  st.mono = new Set(st.layers.flatMap(l => [l.fill, l.stroke]).filter(c => c !== 'none')).size <= 1;
  const G = S / (1 + 2 * st.pad), base = canvas(S), glyph = new Image(); glyph.src = job.png; await glyph.decode();
  base.getContext('2d').drawImage(glyph, st.pad * G, st.pad * G, G, G);
  st.cur = base; st.shape = copy(base);
  if (job.image) st.image = await picture(job.image, S, S);
  if (job.bg) st.bg = job.bg.image ? await picture(job.bg.image, S, S) : backdrop(S, job.bg.colors);
  let bgDone = !st.bg;
  for (const a of job.passes) {
    if (!bgDone && a.stage === 'post') { paint(st.cur, st.bg, 'destination-over'); bgDone = true; }
    const before = st.shape;
    a.user = job.user; a.used = st.used;
    const vec = FX.vec[a.engine === 'vec' ? a.fx : a.svg], r = vec && (job.wantSvg || a.engine === 'vec') ? await vec(st, { ...params(vec.def, a, a.engine === 'vec'), c: a.colors, id: a.id }) : null;
    if (r && r.defs) st.defs += r.defs;
    if (a.engine === 'vec') {
      if (r.layers !== undefined || r.body !== undefined) { st.cur = await raster(st, r.body !== undefined ? r.body : draw(r.layers)); }
      if (r.under) { const u = await raster(st, r.under); paint(u, st.cur); st.cur = u; }
      if (r.over) { st.cur = copy(st.cur); paint(st.cur, await raster(st, r.over)); }
    } else if (a.engine === 'js') st.cur = await FX.js[a.fx](st, { ...params(FX.js[a.fx].def || {}, a), c: a.colors, id: a.id });
    else st.cur = glPass(st, a);
    if (r) { if (r.layers) { st.layers = r.layers; st.flat = null; } if (r.body !== undefined) st.flat = r.body;
      st.under = (r.under || '') + st.under; st.over += r.over || ''; if (r.wrap) { const w = st.wrap; st.wrap = (b) => r.wrap(w(b)); } }
    else if (job.wantSvg) st.skipped.push(a.id);
    if (a.stage === 'warp' || a.grow) st.shape = copy(st.cur);
    if (a.stage === 'warp' && a.engine !== 'vec') st.bent = true;  // vector layers no longer match the picture
    if (st.shape === before && a.stage === 'warp') throw new Error('shape not updated');
  }
  const lost = Object.keys(job.user || {}).filter(k => !st.used.has(k));
  if (lost.length) throw new Error(`--set ${lost.join(', ')}: not a parameter of ${job.passes.map(a => a.id).join(', ')}. Available: ${[...new Set(job.passes.flatMap(a => Object.keys(FX[a.engine][a.fx].def)))].join(', ') || 'none'}`);
  if (!bgDone) paint(st.cur, st.bg, 'destination-over');
  const out = { png: st.cur.toDataURL('image/png').split(',')[1], skipped: st.skipped };
  if (job.wantSvg && st.skipped.length < job.passes.length) {
    const bg = job.bg && job.bg.colors ? backdropSVG(st, job.bg.colors) : '';
    out.svg = btoa(unescape(encodeURIComponent(doc(st, bg + st.wrap(whole(st))))));
  }
  return out;
}
const whole = (st) => st.under + (st.flat ?? draw(st.layers)) + st.over;
function backdrop(S, cols) { const k = canvas(S), x = k.getContext('2d'), g = x.createLinearGradient(0, 0, S, S);
  cols.forEach((c, i) => g.addColorStop(cols.length > 1 ? i / (cols.length - 1) : 0, c)); x.fillStyle = g; x.fillRect(0, 0, S, S); return k; }
function backdropSVG(st, cols) { const [x, y, w, h] = st.vb, P = st.pad;
  st.defs += `<linearGradient id="fxbg" x1="0" y1="0" x2="1" y2="1">${cols.map((c, i) => `<stop offset="${cols.length > 1 ? r3(i / (cols.length - 1)) : 0}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  return `<rect id="background" x="${r3(x - P * w)}" y="${r3(y - P * h)}" width="${r3(w * (1 + 2 * P))}" height="${r3(h * (1 + 2 * P))}" fill="url(#fxbg)"/>`; }

onload = async () => {
  const res = [];
  for (const job of JOBS) { try { res.push(await run(job)); } catch (e) { res.push({ error: String(e.message || e) + (e.stack || '').split('\n').slice(1, 3).join(' ') }); } }
  await fetch(location.href, { method: 'POST', body: JSON.stringify(res) });
};
