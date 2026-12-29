// GLSL side. surf: paints inside the glyph; sets col (rgb) and may lower al. free: edits o (premultiplied) anywhere on the canvas.
// $name = parameter from def / catalog / --set. C[] = colours, NC = how many. p = glyph coordinates (0..1, y down).
const FRAG = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D T, M, H, D, B, I, K; uniform vec3 C[5]; uniform int NC;
uniform float seed, relief, P, thick, px, hasI, hasK, mono;
float hash(vec2 v){ v = fract(v * vec2(.1031, .1030)); v += dot(v, v.yx + 33.33); return fract((v.x + v.y) * v.x * 7.13); }
float noise(vec2 v){ vec2 i = floor(v), f = fract(v); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 v){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(v); v = v * 2.03 + 17.; a *= .5; } return s; }
vec3 ramp3(float t, vec3 a, vec3 b, vec3 c){ t = clamp(t, 0., 1.); return t < .5 ? mix(a, b, t*2.) : mix(b, c, t*2.-1.); }
vec3 loop3(float t, vec3 a, vec3 b, vec3 c){ t = fract(t) * 3.; float f = smoothstep(0., 1., fract(t));
  return t < 1. ? mix(a, b, f) : t < 2. ? mix(b, c, f) : mix(c, a, f); }
float spec(vec3 n, vec3 l, float k){ return pow(max(dot(n, normalize(normalize(l) + vec3(0,0,1))), 0.), k); }
// brightness of a studio room seen in the reflection; the slight bend keeps flat areas from going one flat tone
float studio(vec3 n, vec2 p){
  vec3 m = normalize(n + vec3((p.x-.5)*.35, (.5-p.y)*.55, 0.) + .22*vec3(fbm(p*2.+seed)-.5, fbm(p*2.+seed+9.)-.5, 0.));
  float y = 2. * m.z * m.y + .35 * m.x;
  float sky = mix(1., .42, smoothstep(.02, .75, y)) + .5 * smoothstep(.72, .95, y);
  float ground = mix(.04, .62, smoothstep(-.35, -1., y));
  return mix(ground, sky, smoothstep(-.10, .07, y));
}
float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
vec3 hsv(float h, float s, float v){ return v * mix(vec3(1), clamp(abs(fract(h + vec3(0., .6667, .3333)) * 6. - 3.) - 1., 0., 1.), s); }
vec3 rampN(float t){ t = clamp(t, 0., 1.) * float(NC - 1); int i = int(min(floor(t), float(max(NC - 2, 0)))); return mix(C[i], C[min(i + 1, 4)], clamp(t - float(i), 0., 1.)); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
vec2 dir(float deg){ return vec2(cos(radians(deg)), sin(radians(deg))); }
vec2 UV(vec2 q){ return (q + P) / (1. + 2. * P); }
vec4 tex(vec2 q){ return texture(T, UV(q)); }
vec4 cell(vec2 q, float size){ return textureLod(T, UV(q), log2(max(1., size / px))); }
float shp(vec2 q){ vec2 u = UV(q); return any(lessThan(u, vec2(0))) || any(greaterThan(u, vec2(1))) ? 0. : texture(M, u).a; }
float soft(vec2 q){ return texture(B, UV(q)).a; }
float sd(vec2 q){ return texture(D, UV(q)).r; }
vec4 over(vec4 t, vec4 b){ return t + b * (1. - t.a); }
vec3 bump(vec3 n, vec2 g){ return normalize(vec3(n.xy + vec2(-g.x, g.y), n.z)); }
float dif(vec3 n){ return .5 + .5 * dot(n, normalize(vec3(-.45, .7, .75))); }
float shade(vec3 n){ return clamp(1. + 1.5 * (dif(n) - dif(vec3(0, 0, 1))), 0., 2.); }
vec3 vor(vec2 x){ vec2 n = floor(x), f = fract(x); vec3 m = vec3(8., 8., 0.);  // F1, distance to border, id
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), q = n + g; vec2 r = g + vec2(hash(q + seed), hash(q + 31.7 + seed)) - f; float d = dot(r, r);
    if (d < m.x) { m.y = m.x; m.x = d; m.z = hash(q + 7.7); } else if (d < m.y) m.y = d; }
  return vec3(sqrt(m.x), sqrt(m.y) - sqrt(m.x), m.z); }
// 1 on the border between two colours inside the glyph, so materials can keep the inner drawing of a multi-colour icon
float seam(vec2 q){ vec4 c = tex(q); float s = 0.; for (int i = 0; i < 8; i++) { float t = float(i) * .7854; vec4 v = tex(q + .006 * vec2(cos(t), sin(t))); if (v.a > .95 && c.a > .95) s = max(s, distance(v.rgb, c.rgb)); } return smoothstep(.06, .22, s); }
//FN
void main(){
  vec2 p = uv * (1. + 2. * P) - P, d1 = vec2(1.5 / 1024.);
  vec2 g = vec2(texture(H, uv+vec2(d1.x,0)).r - texture(H, uv-vec2(d1.x,0)).r,
                texture(H, uv+vec2(0,d1.y)).r - texture(H, uv-vec2(0,d1.y)).r) / 3.;
  vec3 n = normalize(vec3(-g.x * relief, g.y * relief, 1.));
  float e = clamp(length(n.xy), 0., 1.), d = texture(D, uv).r;
  vec4 T0 = texture(T, uv); o = T0;
  //BODY
}`;
const G = (name, def, surf, fn) => { FX.gl[name] = { def, surf, fn }; }, FREE = (name, def, free, fn) => { FX.gl[name] = { def, free, fn }; };
// textured relief: the material supplies hgt(), this turns it into a bumped normal
const HB = (k, eps = '.0016') => `n = bump(n, vec2(hgt(p + vec2(${eps}, 0)) - hgt(p - vec2(${eps}, 0)), hgt(p + vec2(0, ${eps})) - hgt(p - vec2(0, ${eps}))) / (2. * ${eps}) * ${k});`;

// ---------------------------------------------------------------- 1. colour
G('solid', {}, `col = C[0];`);
G('gradient', { angle: 45, radial: 0 }, `col = rampN($radial > .5 ? length(p - vec2(.4, .35)) / .62 : dot(p - .5, dir($angle)) + .5);`);
G('conic', { angle: -90 }, `float t = fract(atan(p.y - .5, p.x - .5) / 6.28318 - $angle / 360.) * float(NC); int i = int(t); col = mix(C[i % NC], C[(i + 1) % NC], fract(t));`);
G('overlay', { amount: .65 }, `col = mix(src, C[0], $amount);`);
G('invert', {}, `col = 1. - src;`);
G('mono', {}, `float t = lum(src); col = t < .5 ? C[0] * (.25 + t * 1.5) : mix(C[0], vec3(1), t * 2. - 1.);`);
G('pastel', { amount: .62 }, `float t = lum(src); col = mix(clamp(t + (src - t) * 1.15, 0., 1.), vec3(1), $amount);`);
G('metalTint', {}, `vec3 b = NC > 0 ? C[0] : src; float t = studio(n, p); col = ramp3(t, b * .22, b, mix(b, vec3(1), .82)) + spec(n, vec3(-.45,.65,.62), 50.) * .5;`);
G('spectral', { bands: 1.6 }, `
  float t = (p.x * .8 + p.y * .6) * $bands + n.x * .7 - n.y * .5 + .3 * fbm(p * 2.4 + seed);
  col = mix(hsv(t, .62, 1.), vec3(.93, .95, 1.), .18 + .4 * smoothstep(.55, .95, studio(n, p)));
  float line = .5 + .5 * sin((p.x - p.y) * 260.); col += line * .06; vec2 q = floor(p * 170.); col += step(.988, hash(q + seed)) * .5;
  col *= 1. - .25 * e * smoothstep(.1, -.6, n.y); col += spec(n, vec3(-.4,.6,.7), 40.) * .5;`);
G('thinFilm', { shift: .1 }, `
  float f = fbm(p * 1.7 + seed), t = f * 1.1 + n.z * .9 + dot(p, vec2(.35, .5)) + n.x * .5 + $shift;
  vec3 film = .58 + .36 * cos(6.28318 * (t * vec3(1., 1.12, 1.27) + vec3(0., .33, .62)));
  float s = studio(n, p); col = mix(C[0], film, .9) * (.55 + .6 * s) + spec(n, vec3(-.45,.65,.62), 40.) * .7;`);

// ---------------------------------------------------------------- 2. light
FREE('dropShadow', { x: .02, y: .045, blur: .025, opacity: .45 }, `float s = soft(p - vec2($x, $y)) * $opacity; o = over(T0, vec4(C[0] * s, s));`);
FREE('hardShadow', { x: .07, y: .07, count: 1 }, `for (float i = 1.; i <= $count; i++) { float s = shp(p - vec2($x, $y) * i); o = over(o, vec4(C[min(int(i) - 1, NC - 1)] * s, s)); }`);
FREE('longShadow', { length: .5, angle: 45, fade: 1, opacity: .45 }, `
  vec2 v = dir($angle); float s = 0., hit = 1.; for (int i = 1; i <= 160; i++) { float t = float(i) / 160.; float m = shp(p - v * $length * t); if (m > s) { s = m; hit = min(hit, t); } }
  s *= $opacity * ($fade > .5 ? 1. - clamp(dot(p - .5 + v * .3, v) / (.65 + $length), 0., 1.) : 1.); o = over(T0, vec4(C[0] * s, s));`);
G('innerShadow', { x: .025, y: .04, blur: .025, opacity: .75 }, `float s = 1. - soft(p - vec2($x, $y)); col = mix(src, C[0], clamp(s * 1.25, 0., 1.) * $opacity);`);
FREE('glow', { size: .05, strength: .9, inner: 0 }, `float q = max(-d, 0.), s = $strength * (exp(-q / $size) * .75 + exp(-q * q / ($size * $size * 5.)) * .25) * smoothstep(.0, .06, P + .5 - max(abs(p.x - .5), abs(p.y - .5)));
  vec4 t = T0; t.rgb = mix(t.rgb, mix(C[0], vec3(1), .5) * t.a, $inner * exp(-max(d, 0.) / .04)); o = over(t, vec4(C[0] * s, s));`);
G('innerGlow', { size: .05, strength: .95 }, `col = mix(src, C[0], $strength * exp(-max(d, 0.) / min($size, thick * .6)));`);
FREE('neonGlow', { size: .055, tube: .018 }, `
  float solid = smoothstep(.10, .075, thick), w = min($tube, thick * .5), t = abs(d - w);  // thin strokes light up whole, big shapes become a tube along the edge
  float core = mix(smoothstep(w, w * .55, t), smoothstep(0., .012, d), solid), hot = mix(smoothstep(w * .75, 0., t), smoothstep(.2, .9, d / thick), solid);
  float q = mix(max(t - w, 0.), max(-d, 0.), solid), fall = smoothstep(.0, .1, P + .5 - max(abs(p.x - .5), abs(p.y - .5)));
  float s = clamp((.85 * exp(-q / ($size * .35)) + .4 * exp(-q / ($size * 1.4))) * fall, 0., 1.);
  vec3 c = NC > 1 ? mix(C[0], C[1], smoothstep(.15, .85, p.y * .7 + p.x * .3)) : C[0];
  o = over(vec4(mix(c, vec3(1), hot * .88) * core, core), vec4(c * s, s) * .85);`);
FREE('bloom', { blur: .045, strength: 1.35 }, `
  vec4 b = texture(B, uv), w = textureLod(T, uv, 6.5); vec3 l = b.rgb * .8 + w.rgb * .5; float s = clamp(max(b.a * .8, w.a * .5) * $strength, 0., 1.);
  vec4 t = vec4(T0.rgb + (T0.a - T0.rgb) * (.05 + .38 * smoothstep(0., .07, d)) * T0.a, T0.a); o = over(t, vec4(min(l * $strength, vec3(s)), s));`);
G('rimLight', { width: .035, angle: -45, dim: .55 }, `
  vec2 v = dir($angle); float k = smoothstep(-.1, .75, dot(normalize(vec2(n.x, -n.y) + 1e-5), v)), w = min($width, thick * .5);
  col = src * (1. - $dim * (.4 + .6 * p.y)); col = mix(col, C[0], k * smoothstep(w, 0., d)); col += C[0] * k * exp(-max(d, 0.) / (w * 1.8)) * .35;`);
G('reflection', { angle: 28, strength: .5 }, `
  float x = dot(p - .5, dir($angle)); float b = smoothstep(-.21, -.205, x) * smoothstep(-.03, -.035, x) + .6 * smoothstep(.02, .025, x) * smoothstep(.075, .07, x);
  col = src * (1.04 - .22 * p.y); col = mix(col, vec3(1), $strength * (b * (1. - .55 * p.y) + .35 * smoothstep(.5, .0, p.y + .12 * sin(p.x * 3.14))));`);
FREE('lensFlare', { x: .74, y: .24, size: 1 }, `
  vec2 c = vec2($x, $y), q = (p - c) / $size, v = vec2(.5) - c; float r = length(q), a = atan(q.y, q.x);
  vec3 f = C[0] * (.012 / (r * r + .012)) + vec3(1) * smoothstep(.05, .0, r);
  f += C[0] * .55 * exp(-abs(q.y) * 90.) * exp(-abs(q.x) * 3.6) + C[1] * .22 * pow(abs(cos(a * 4. + .6)), 60.) * exp(-r * 6.);
  f += C[1] * .28 * smoothstep(.012, .0, abs(r - .17)) ;
  for (int i = 1; i < 6; i++) { float k = float(i) * .42, s = .025 + .028 * hash(vec2(k, 3.)); vec2 z = p - (c + v * k * 1.25); float l = length(z); f += mix(C[1], C[2], hash(vec2(k, 9.))) * .34 * smoothstep(s, s * .82, l) * (.45 + .55 * l / s); }
  float s = clamp(max(f.r, max(f.g, f.b)), 0., 1.); o = vec4(T0.rgb + f * (1. - T0.rgb * .4), T0.a + s * (1. - T0.a)); o.rgb = min(o.rgb, o.a);`);
FREE('lightLeak', { strength: .95 }, `
  float w = fbm(p * 1.4 + seed); vec3 f = C[0] * smoothstep(.62, -.1, length((p - vec2(1.06, .18 + .3 * w)) * vec2(1., .62))) * 1.15 + C[1] * smoothstep(.55, 0., length((p - vec2(-.08, .95)) * vec2(.8, 1.))) + C[2] * .55 * smoothstep(.16, 0., abs(p.x + p.y * .25 - .98 - .1 * w));
  f *= $strength; float s = clamp(max(f.r, max(f.g, f.b)), 0., 1.); vec3 b = T0.rgb; o = vec4(1. - (1. - b) * (1. - clamp(f, 0., 1.)), max(T0.a, s));`);
FREE('spotlight', { x: .5, y: .5, size: .42 }, `
  vec2 c = vec2($x, $y); float r = length((p - c) * vec2(1., 1.06)), pool = smoothstep($size * 1.25, $size * .35, r), top = -.16, t = (p.y - top) / (c.y - top);
  float beam = smoothstep(1., .55, abs(p.x - c.x) / (.03 + $size * .95 * clamp(t, 0., 1.2))) * smoothstep(1.35, .3, t) * .30;
  vec3 b = T0.rgb * (.38 + .85 * pool); o = vec4(min(b + C[0] * (beam + .16 * pool) * (T0.a > .5 ? 1. : .6), 1.), max(T0.a, clamp(beam + .2 * pool, 0., 1.)));`);
FREE('occlusion', { blur: .022, opacity: .6 }, `
  float near = soft(p - vec2(0., .012)), y = .5; for (int i = 0; i < 40; i++) { float q = 1. - float(i) / 40.; if (texture(M, UV(vec2(.5, q))).a + texture(M, UV(vec2(.42, q))).a + texture(M, UV(vec2(.58, q))).a > .5) { y = q; break; } }
  float gr = exp(-pow(length((p - vec2(.5, y + .012)) / vec2(.27, .034)), 2.)) * .85, s = clamp(max(near * near * $opacity, gr * $opacity * 1.2), 0., 1.);
  vec4 t = T0; t.rgb *= 1. - .5 * smoothstep(.62, 1.02, p.y + .1) * (1. - .4 * e) - .22 * exp(-max(d, 0.) / .02); o = over(t, vec4(C[0] * s, s));`);

// ---------------------------------------------------------------- 4. texture & material (old six first, unchanged)
G('chrome', {}, `float t = studio(n, p); col = ramp3(t, C[0], C[1], C[2]); col += spec(n, vec3(-.45,.65,.62), 60.) * .6;`);
G('gold', {}, `float t = studio(n, p); col = ramp3(.12 + .88 * t, C[0], C[1], C[2]); col += spec(n, vec3(-.45,.65,.62), 50.) * .5 * C[2];`);
G('holo', {}, `float t = p.x * .9 + p.y * .7 + n.x * .55 - n.y * .45 + .35 * fbm(p * 2.2 + seed); col = loop3(t, C[0], C[1], C[2]);
  col = mix(col, vec3(1), .45 * smoothstep(.55, .95, studio(n, p))); col *= 1. - .22 * e * smoothstep(.1, -.6, n.y); col += spec(n, vec3(-.4,.6,.7), 40.) * .5;`);
G('glass', {}, `col = mix(C[0], C[1], smoothstep(.1, .9, p.y)); float rim = pow(1. - n.z, 1.4); float s = spec(n, vec3(-.45,.7,.55), 30.);
  col = mix(col, C[2], clamp(rim * smoothstep(-.4, .7, n.y) + s, 0., 1.)); al = clamp(.46 + .16 * (1. - p.y) + .55 * rim + s, 0., 1.);`);
G('candy', {}, `vec3 base = mix(C[1], C[0], smoothstep(.1, .9, p.y)); float dd = .5 + .5 * dot(n, normalize(vec3(-.35,.7,.75))); col = base * mix(.5, 1.12, dd);
  col += .22 * e * smoothstep(.2, -.8, n.y) * base; col = mix(col, C[2], .85 * smoothstep(.35, .8, spec(n, vec3(-.4,.62,.68), 34.)));`);
G('aurora', {}, `vec2 q = p * 1.5 + seed; vec2 w = vec2(fbm(q), fbm(q + 5.2)); float f = fbm(q + 1.8 * w); col = mix(C[0], C[1], smoothstep(.3, .62, f + .25 * (p.x - .5)));
  col = mix(col, C[2], smoothstep(.45, .75, w.y + .35 * (.5 - p.y))); col += (hash(floor(p * 900.)) - .5) * .06;`);
// speckle over the current colour. mode 0 sand grain, 1 colour noise, 2 film
G('speckle', { amount: .5, scale: 260, mode: 0 }, `
  vec2 q = p * $scale; if ($mode < .5) { float k = hash(floor(q) + seed), s = smoothstep(.0, 1., p.y * .9 + p.x * .2); col = mix(src, src * .25, step(k, $amount * .75 * s)); col = mix(col, mix(src, vec3(1), .75), step(1. - $amount * .55 * (1. - s), k)); }
  else if ($mode < 1.5) { vec2 i = floor(q); col = src + (vec3(hash(i + seed), hash(i + 11.3 + seed), hash(i + 27.1 + seed)) - .5) * $amount * 1.7; }
  else { float k = noise(q + seed) * .6 + noise(q * 2.1 + seed + 5.) * .4 - .5, l = lum(src); col = src * vec3(1.05, 1., .92) * (1.05 - .3 * length(p - .5)) + k * $amount * (1.35 - l); }`);
G('paper', { fiber: 1 }, `${HB('.016')} col = C[0] * shade(n) * (.97 + .05 * fbm(p * 5. + seed)); vec2 q = rot(noise(floor(p * 24.) + seed) * 6.) * p * vec2(300., 46.); col = mix(col, C[1], .5 * $fiber * smoothstep(.86, .95, noise(q)));`,
  `float hgt(vec2 p){ return fbm(p * 46. + seed) + .5 * noise(p * vec2(150., 60.) + seed); }`);
G('cardboard', {}, `${HB('.006')} float w = .5 + .5 * sin(p.x * 6.283 * 30.); col = C[0] * mix(1., shade(n), .75) * (.88 + .12 * w + .10 * (fbm(p * 3. + seed) - .5)); vec2 q = rot(floor(noise(p * 30.) * 4.)) * p; col = mix(col, C[1], .6 * smoothstep(.80, .90, noise(q * vec2(40., 330.) + seed))); col = mix(col, C[0] * 1.25, .5 * smoothstep(.82, .92, noise(q * vec2(330., 50.) + 9.))); col = mix(col, C[1] * .75, smoothstep(.013, .009, d) * (.55 + .45 * step(.5, fract((p.x + p.y) * 42.))));`,
  `float hgt(vec2 p){ return .5 * sin(p.x * 6.283 * 30.) + .5 * noise(p * 130. + seed); }`);
// woven cloth. kind 0 plain canvas, 1 twill
G('weave', { threads: 52, kind: 0 }, `
  vec2 q = p * $threads + .12 * vec2(noise(p * 9. + seed), noise(p * 9. + 4. + seed)), i = floor(q), f = fract(q) - .5; float up = $kind < .5 ? mod(i.x + i.y, 2.) : step(mod(i.x + i.y, 4.), 1.5);
  float a1 = up > .5 ? f.x : f.y, b1 = up > .5 ? f.y : f.x; float round1 = sqrt(max(0., 1. - a1 * a1 * 3.6)), over1 = .72 + .28 * cos(b1 * 3.14159);
  vec3 th = mix(C[1], C[0], up) * (.88 + .24 * hash(up > .5 ? vec2(i.x, 1.) : vec2(i.y, 2.))); col = th * round1 * over1 * (.9 + .2 * noise(q * vec2(9., 9.))) * shade(n) * 1.08;`);
G('concrete', {}, `${HB('.012')} col = C[0] * (.78 + .42 * fbm(p * 4. + seed)) * shade(n); vec3 v = vor(p * 26.); float hole = step(.80, v.z) * smoothstep(.24, .12, v.x + .15 * noise(p * 90.)); col = mix(col, C[1], hole * .85); col += (hash(floor(p * 420.)) - .5) * .09;`,
  `float hgt(vec2 p){ return fbm(p * 34. + seed) + .35 * noise(p * 130.); }`);
G('stone', {}, `${HB('.02')} vec3 v = vor(p * 5.5 + .5 * fbm(p * 6. + seed)); col = mix(C[0], C[1], v.z * .75 + .25 * fbm(p * 14.)) * shade(n); float k = hash(floor(p * 210.) + seed); col = mix(col, C[2], step(.93, k) * .55); col = mix(col, C[0] * .3, step(k, .06) * .7 + .7 * smoothstep(.07, .015, v.y));`,
  `float hgt(vec2 p){ vec3 v = vor(p * 5.5 + .5 * fbm(p * 6. + seed)); return fbm(p * 26. + seed) * .9 + 1.6 * smoothstep(0., .22, v.y); }`);
G('marble', { veins: 1 }, `
  vec2 q = p * 2.1 + seed; vec2 w = vec2(fbm(q * 1.3), fbm(q * 1.3 + 8.)); float a1 = abs(sin((p.x * .7 + p.y + 2.1 * w.x) * 6.5)), b1 = abs(sin((p.x * 1.3 - p.y * .5 + 2.6 * w.y) * 9. + 2.));
  col = mix(C[0], mix(C[0], C[1], .3), fbm(q * 1.6 + 3.)); col = mix(col, C[1], $veins * (.85 * pow(1. - a1, 9.) + .5 * pow(1. - b1, 16.))); col = mix(col, C[2], $veins * .6 * pow(1. - a1, 40.)); col *= .93 + .1 * shade(n); col += spec(n, vec3(-.45,.65,.62), 60.) * .35;`);
G('wood', { rings: 9 }, `
  vec2 q = p * vec2(1., .16) + vec2(.12 * fbm(p * vec2(2., 1.1) + seed), 0.); float knot = exp(-pow(length((p - vec2(.63, .42)) * vec2(1.7, .75)), 2.) * 42.);
  float r = q.x * $rings + knot * 2.6 + .5 * fbm(p * vec2(3., .7) + seed), t = fract(r), ring = smoothstep(0., .75, t) * smoothstep(1., .9, t); float g1 = noise(p * vec2(230., 7.) + seed) * .6 + noise(p * vec2(90., 3.)) * .4;
  col = mix(C[0], C[1], ring * .72 + .25 * g1); col = mix(col, C[2], .55 * smoothstep(.62, .8, noise(p * vec2(330., 11.) + 9.)) + .35 * knot); col *= .62 + .38 * shade(n) ;`);
G('brushed', { angle: 0, streaks: 1 }, `
  vec2 q = rot(radians(-$angle)) * (p - .5); float s = 0., w = 1.; for (int i = 0; i < 4; i++) { s += w * noise(q * vec2(2.5, 190.) * (1. + float(i) * .9) + seed + float(i) * 7.); w *= .72; } s = s / 2.6 - .5;
  float band = .5 + .5 * sin(q.x * 5.5 + 1.2 + n.x * 2.) ; float t = .30 + .42 * band + s * .55 * $streaks + .25 * (shade(n) - 1.); col = ramp3(t, C[0], C[1], C[2]); col += spec(n, vec3(-.45,.65,.62), 22.) * .22;`);
G('steel', {}, `float t = studio(n, p), s = fbm(p * 7. + seed); col = ramp3(.16 + .62 * t + .22 * (s - .5), C[0], C[1], C[2]); col += (hash(floor(p * 500.)) - .5) * .05 + spec(n, vec3(-.45,.65,.62), 18.) * .3;`);
G('foil', { crinkle: 1 }, `${HB('.024 * $crinkle', '.002')} float t = studio(normalize(vec3(n.xy * .35, 1.)), p), w = 1.7 * (dif(n) - dif(vec3(0, 0, 1))); col = ramp3(.30 + .34 * t + w, C[0], C[1], C[2]); col += C[2] * pow(clamp(w * 1.6 + .1, 0., 1.), 3.) * .5; vec2 q = floor(p * 230.); col += C[2] * step(.988, hash(q + seed)) * .5 * t; float ed = noise(p * 40. + seed); al = 1. - smoothstep(.0, .010, .008 * ed - d) * .9;`,
  `float hgt(vec2 p){ vec2 w = vec2(fbm(p * 5. + seed), fbm(p * 5. + 5. + seed)); float a = 0.; for (int i = 0; i < 4; i++) { float t = float(i) * 1.9 + .5; a += abs(sin(dot(p + .16 * w, vec2(cos(t), sin(t))) * (17. + 7. * float(i)) + 5. * w.x)) * .55; } return a + fbm(p * 30.) * .5; }`);
G('rust', { cover: .62 }, `${HB('.018')} float f = fbm(p * 5. + seed) * .7 + fbm(p * 19. + 3.) * .3, m = smoothstep($cover + .06, $cover - .08, f + .12 * smoothstep(0., .08, d) - .06);
  vec3 r = ramp3(fbm(p * 15. + 7.) * 1.25 - .1, C[0], C[1], C[2]); vec3 iron = vec3(.42, .45, .48) * (.7 + .5 * studio(n, p)); col = mix(iron, r * shade(n), m); col *= 1. - .35 * smoothstep(.02, 0., abs(f - $cover)) ; col += (hash(floor(p * 380.)) - .5) * .12 * m;`,
  `float hgt(vec2 p){ return fbm(p * 28. + seed) + .5 * noise(p * 120.); }`);
G('leather', { stitch: 1 }, `${HB('.022')} col = C[0] * (.80 + .3 * fbm(p * 3.5 + seed)) * mix(.55, 1., shade(n)); col = mix(col, col * .45, smoothstep(.10, .0, vor(p * 34. + .6 * fbm(p * 20.)).y)); col += spec(n, vec3(-.45,.65,.62), 16.) * .16;
  if ($stitch > .5 && thick > .1) { float w = .036, t = atan(p.y - .5, p.x - .5) * .5 * 26., q = smoothstep(.007, .004, abs(d - w)), k = smoothstep(-.35, -.1, sin((atan(p.y - .5, p.x - .5)) * 26.)); col = mix(col, col * .5, smoothstep(.016, .004, abs(d - w))); col = mix(col, C[1], q * k); }`,
  `float hgt(vec2 p){ vec3 v = vor(p * 34. + .6 * fbm(p * 20.)); return 1.2 * smoothstep(0., .4, v.y) + .4 * fbm(p * 60.); }`);
G('plastic', {}, `vec3 b = NC > 0 ? C[0] : src; col = b * (.62 + .42 * shade(n)); float s = spec(n, vec3(-.45,.68,.6), 70.); col += .55 * smoothstep(.25, .75, s); float w = smoothstep(.62, .9, n.y) * .35; col += w * e; col = mix(col, b * 1.25, .35 * e * smoothstep(.1, -.7, n.y));`);
G('rubber', {}, `${HB('.0035')} col = C[0] * (.55 + .55 * shade(n)) + C[1] * (.10 * e + .16 * spec(n, vec3(-.45,.65,.62), 5.));`, `float hgt(vec2 p){ return noise(p * 210. + seed) + .6 * noise(p * 390.); }`);
G('glassTex', {}, `
  vec3 b = hasK > .5 ? texture(K, UV(p + n.xy * vec2(-.09, .09))).rgb : mix(C[0], C[1], p.y); float rim = pow(1. - n.z, 1.2), s = spec(n, vec3(-.45,.7,.55), 60.), t = studio(n, p);
  col = mix(b, mix(C[0], C[1], p.y), .32) + .28 * t * rim + .75 * s; col = mix(col, C[2], clamp(rim * .75 * smoothstep(-.6, .6, n.y), 0., 1.)); col = mix(col, C[1] * .55, .5 * smoothstep(.012, 0., d)); al = hasK > .5 ? 1. : clamp(.55 + .5 * rim + s + .12 * t, 0., 1.);`);
G('frosted', { grain: 1 }, `
  vec3 b = C[1]; if (hasK > .5) { vec3 s = vec3(0); for (int i = 0; i < 24; i++) { float a1 = float(i) * 2.4, r = .012 * sqrt(float(i)); s += texture(K, UV(p + r * vec2(cos(a1), sin(a1)))).rgb; } b = s / 24.; }
  float g1 = hash(floor(p * 480.) + seed) - .5; col = mix(b, C[0], .42 + .14 * (1. - p.y)) + g1 * .11 * $grain; float rim = smoothstep(.018, .002, d); col = mix(col, vec3(1), .75 * rim * smoothstep(1.1, .1, p.x * .5 + p.y * .6)); al = hasK > .5 ? 1. : .62 + .3 * rim + .1 * g1;`);
G('crystal', { facets: 6 }, `
  vec3 v = vor(p * $facets + 3.); float a1 = v.z * 6.283, a2 = hash(vec2(v.z, 4.)) * .8 + .15; vec3 m = normalize(vec3(cos(a1) * a2, sin(a1) * a2, 1.) + vec3(n.xy * .9, 0.)); float t = studio(m, p + v.z);
  col = ramp3(t * .95 + .1 * v.z, C[0], C[1], C[2]); col = mix(col, vec3(1), .85 * smoothstep(.045, .0, v.y)); col += hsv(v.z + p.x, .5, 1.) * .16 * t; col += smoothstep(.75, 1., spec(m, vec3(-.4,.6,.7), 10.)) * .6; al = .9 + .1 * t;`);
G('liquid', { flow: 1 }, `${HB('.11 * $flow', '.004')} float t = studio(n, p); col = ramp3(.15 + .8 * t, C[0], C[1], C[2]); col += smoothstep(.55, .9, spec(n, vec3(-.45,.65,.62), 40.)) * .85; col += C[1] * .25 * e * smoothstep(0., -.7, n.y);`,
  `float hgt(vec2 p){ vec2 q = p * 2.4 + seed; vec2 w = vec2(fbm(q), fbm(q + 4.)); return noise(q * 1.3 + 2.6 * w) * 1.1; }`);
G('ink', { bleed: .5 }, `float f = fbm(p * 9. + seed), k = noise(p * 60. + seed); col = mix(C[0], C[0] + .20, smoothstep(.42, .72, f) * .75); col = mix(col, C[0] * .6, exp(-max(d, 0.) / .012) * .7); al = clamp(1. - smoothstep(.55, .85, f) * .28 - .1 * k, 0., 1.) * smoothstep(-.001, .004, d - .009 * $bleed * smoothstep(.45, .8, noise(p * 34. + seed)));`);
FREE('inkBleed', { size: .02 }, `float r = fbm(p * 26. + seed) * .7 + noise(p * 90. + seed) * .3, s = smoothstep(-$size * (.1 + 1.5 * r * r), .002, d); vec3 c = C[0] * (.9 + .5 * fbm(p * 8. + seed)); float a = s * (.86 + .14 * fbm(p * 20.)); a = max(a, .38 * smoothstep(-$size * 2.4 * r, 0., d)); o = vec4(c * a, a);`);
FREE('sprayPaint', { spread: .055, drips: 1 }, `
  float k = hash(floor(p * 420.) + seed), k2 = hash(floor(p * 170.) + seed + 3.), f = fbm(p * 5. + seed); float s = smoothstep(-.012, .014, d + .012 * (f - .5)); s = max(s, step(k, .85 * exp(-max(-d, 0.) / ($spread * .42)))); s = max(s, step(.9985 - .02 * exp(min(d, 0.) / $spread), k2) * step(-$spread * 2.2, d));
  if ($drips > .5) for (int i = 0; i < 6; i++) { float x = .16 + .13 * float(i) + .06 * (hash(vec2(i, seed)) - .5), y = -1.; for (int j = 0; j < 48; j++) { float q = 1. - float(j) / 48.; if (sd(vec2(x, q)) > .012) { y = q; break; } } float l = .05 + .17 * hash(vec2(i, seed + 4.)), w = .0075; if (y > 0. && hash(vec2(i, seed + 8.)) > .3) { float t = (p.y - y) / l, q = abs(p.x - x); s = max(s, step(-.3, t) * smoothstep(w + .002, w, q) * step(t, 1.)); s = max(s, smoothstep(w * 1.5 + .002, w * 1.5, length(vec2(q, (p.y - y - l))))); } }
  vec3 b = NC > 1 ? mix(C[0], C[1], smoothstep(.2, .8, p.y + .15 * (f - .5))) : C[0]; b *= .93 + .14 * f; b = mix(b, b * .8, step(.93, k) * .5); o = vec4(b * s, s);`);

// ---------------------------------------------------------------- 5. relief
// both sides of the edge, from the blurred silhouette: depth > 0 raised, < 0 pressed in
FREE('emboss', { depth: 1, blur: .014, light: .75, shadow: .55, tint: 1, pillow: 0 }, `
  vec2 q = vec2(.004, 0.), g2 = vec2(soft(p + q.xy) - soft(p - q.xy), soft(p + q.yx) - soft(p - q.yx)) / .008 * max($blur, .004) * 1.6; float l = dot(g2, normalize(vec2(.55, .83))) * $depth * mix(1., d > 0. ? 1. : -1., $pillow);
  float hi = clamp(l, 0., 1.) * $light, lo = clamp(-l, 0., 1.) * $shadow; vec4 t = T0; vec3 c = t.a > .002 ? t.rgb / t.a : vec3(0); c = mix(c, vec3(1), hi * .85 * $tint); c = mix(c, C[0], lo * $tint); t.rgb = c * t.a;
  float s = max(hi * .95, lo) * (1. - t.a); vec3 oc = hi > lo ? vec3(1) : C[0]; o = over(t, vec4(oc * s, s));`);
G('bevelLit', { angle: 225, light: .7, shadow: .6, spec: .25 }, `
  vec2 v = dir($angle); float l = dot(vec2(n.x, -n.y), v); col = src; col = mix(col, vec3(1), clamp(l, 0., 1.) * $light); col = mix(col, C[0], clamp(-l, 0., 1.) * $shadow); col += $spec * spec(n, vec3(-.45,.65,.62), 30.);`);
G('carve', { tex: 0, depth: .85 }, `
  float inner = 1. - soft(p - vec2(.022, .034)); vec3 m = vec3(-n.xy, n.z); ${''}
  vec3 b = src; if ($tex > 1.5) { float s = noise(p * vec2(8., 260.) + seed) * .5 + noise(p * vec2(4., 120.)) * .5; b = ramp3(.25 + .55 * s + .3 * (shade(m) - 1.), C[1] * .6, C[1], mix(C[1], vec3(1), .5)); }
  else if ($tex > .5) { float s = noise(p * vec2(9., 150.) + seed) * .55 + fbm(p * vec2(3., 22.)) * .45; b = mix(C[1] * .62, C[1], s); }
  col = b * clamp(.25 + .75 * shade(m), 0., 1.6); col = mix(col, C[0], clamp(inner * 1.2, 0., 1.) * $depth); col += .22 * smoothstep(.35, .9, m.y * -1. + .0) * smoothstep(.02, 0., d);`);
FREE('lip', { width: .008, strength: .85, blur: .007, inner: .65 }, `vec4 t = T0; t.rgb = mix(t.rgb, C[0] * t.a, clamp((1. - soft(p - vec2(.006, .014))) * 1.3, 0., 1.) * $inner); t.rgb *= .97 + .05 * fbm(p * 60. + seed); float s = smoothstep(-$width * 2., -$width * .3, d) * (1. - T0.a) * clamp(.15 + dot(normalize(vec2(sd(p + vec2(.004, 0.)) - sd(p - vec2(.004, 0.)), sd(p + vec2(0., .004)) - sd(p - vec2(0., .004))) + 1e-6), vec2(-.4, -.9)), 0., 1.) * $strength; o = over(t, vec4(vec3(s), s));`);
G('engrave', { lines: 46, depth: 1 }, `
  float t = clamp(.5 + .8 * (shade(n) - 1.) + .18 * sin(p.x * 5. + 1.), .06, .95), w = 1. - t, y = p.y + .02 * sin(p.x * 9. + seed) + .22 * texture(H, uv).r / 1024., l = abs(fract(y * $lines) - .5) * 2.; float aa = px * $lines * 2.5;
  float ink = smoothstep(w + aa, w - aa, l) ; vec3 metal = ramp3(.35 + .5 * studio(vec3(0, 0, 1), p) + .1 * noise(p * vec2(4., 200.)), C[1] * .55, C[1], mix(C[1], vec3(1), .55)); col = mix(metal, C[0], ink * $depth); col = mix(col, metal * 1.35, (1. - ink) * smoothstep(w + aa * 4., w + aa, l) * .45); col = mix(col, C[0], smoothstep(.012, .004, d));`);
G('etch', {}, `float k = fbm(p * 42. + seed) * .55 + hash(floor(p * 380.) + seed) * .45, bite = smoothstep(.0, .02, d + .012 * (noise(p * 60. + seed) - .6)); vec3 metal = ramp3(.45 + .45 * studio(vec3(0, 0, 1), p), C[1] * .5, C[1], mix(C[1], vec3(1), .6)); col = mix(metal, mix(C[0], C[1], .18 + .42 * k), bite); float inner = 1. - soft(p - vec2(.008, .012)); col = mix(col, C[0] * .5, clamp(inner, 0., 1.) * .6);`);

// ---------------------------------------------------------------- 6. pixel distortion
FREE('displace', { amp: .05, scale: 5 }, `vec2 w = vec2(fbm(p * $scale + seed), fbm(p * $scale + 7.3 + seed)) - .47; w += .35 * (vec2(noise(p * $scale * 4. + seed), noise(p * $scale * 4. + 3. + seed)) - .5); o = tex(p + w * $amp * 2.);`);
FREE('melt', { amount: .16 }, `float c = fbm(vec2(p.x * 7. + seed, 1.)) * .7 + noise(vec2(p.x * 17. + seed, 4.)) * .3, k = smoothstep(.28, 1.05, p.y), s = $amount * (.35 + 1.9 * smoothstep(.35, .72, c)) * k; vec2 q = vec2(p.x + .018 * sin(p.y * 13. + seed) * k, p.y - s); o = tex(q);`);
FREE('drip', { length: .2, count: 11 }, `
  float best = 0.; vec4 c = vec4(0); for (int i = 0; i < 16; i++) { if (float(i) >= $count) break; float h = hash(vec2(i, seed + 1.)), x = (float(i) + .5 + .5 * (h - .5)) / $count, y = -1.; for (int j = 0; j < 64; j++) { float q = 1.02 - float(j) / 64.; if (sd(vec2(x, q)) > .006) { y = q; break; } }
    if (y < 0. || hash(vec2(i, seed + 5.)) < .2 || min(sd(vec2(x - .016, y - .03)), sd(vec2(x + .016, y - .03))) < 0.) continue; float l = $length * (.25 + .85 * hash(vec2(i, seed + 2.))), w = .010 + .012 * hash(vec2(i, seed + 3.)), t = (p.y - y + .02) / l; if (t < -.05) continue; float fl = smoothstep(-.012, .004, min(sd(vec2(x - .034, y - .03)), sd(vec2(x + .034, y - .03)))); float ww = w * (1. + 1.6 * fl * exp(-max(t, 0.) * 7.) - .15 * smoothstep(.0, .8, t)); float a = smoothstep(ww + px * 1.5, ww - px * 1.5, abs(p.x - x)) * step(t, 1.); a = max(a, smoothstep(w * 1.3 + px * 1.5, w * 1.3 - px * 1.5, length(vec2(p.x - x, (p.y - y + .02 - l) * .85)))); if (a > best) { best = a; c = tex(vec2(x, y - .012)); c /= max(c.a, .01); } } o = over(T0, c * best);`);
FREE('glitch', { amount: .07, slices: 15, split: .012 }, `
  float y = floor(p.y * $slices + .4 * hash(vec2(floor(p.y * 7.), seed))), k = hash(vec2(y, seed + 2.)), s = step(.52, k) * (hash(vec2(y, seed + 4.)) - .5) * 2. * $amount; vec2 q = p + vec2(s, 0.); vec4 a1 = tex(q + vec2($split * (1. + 3. * abs(s) / $amount), 0.)), b1 = tex(q), c1 = tex(q - vec2($split * (1. + 3. * abs(s) / $amount), 0.));
  float al2 = max(a1.a, max(b1.a, c1.a)); vec3 l = a1.a * C[0] * (1. - b1.a) + c1.a * C[1] * (1. - b1.a); o = vec4(b1.rgb + l, b1.a + (1. - b1.a) * max(a1.a, c1.a)); o.rgb = min(o.rgb, o.a); float blk = step(.93, hash(vec2(floor(p.x * 9.), y + 40. + seed))) * b1.a; o.rgb = mix(o.rgb, C[k > .75 ? 0 : 1] * o.a, blk * .85);`);

// ---------------------------------------------------------------- 7. print & retro (post = works on the finished picture)
// one wear shader: chips and scratches eat alpha, dirt darkens, edge = worn rim, fade = washed-out ink
FREE('wear', { chips: .4, scratch: .4, edge: .3, dirt: 0, fade: 0, scale: 9 }, `
  float f = fbm(p * $scale + seed) * .6 + fbm(p * $scale * 4.3 + seed + 3.) * .4, g3 = noise(p * 130. + seed), q = smoothstep(.30 + .17 * $chips, .27 + .17 * $chips, f + .1 * (g3 - .5)) * step(.001, $chips);
  float s = 0.; for (int i = 0; i < 9; i++) { float a1 = (hash(vec2(i, seed + 2.)) - .5) * 1.5 + .5; vec2 v = rot(a1) * (p - vec2(hash(vec2(i, seed)), hash(vec2(i, seed + 1.)))); float l = .12 + .3 * hash(vec2(i, 5.)); s = max(s, smoothstep(.0045, .001, abs(v.y + .006 * sin(v.x * 20.))) * step(abs(v.x), l) * step(.35, noise(vec2(v.x * 50., float(i)) + seed))); }
  float r = smoothstep(.045 * $edge * (.4 + 1.6 * noise(p * 22. + seed)), .0, d - .004) * step(.32, noise(p * 60. + seed)) * step(.001, $edge); float k = clamp(max(max(q, s * $scratch * 1.6), r), 0., 1.);
  float dirt = $dirt * smoothstep(.42, .75, fbm(p * 6. + 9. + seed) + .25 * (g3 - .5)); vec4 t = T0; vec3 c = t.a > .002 ? t.rgb / t.a : vec3(0); float l2 = lum(c); c = mix(c, mix(vec3(l2), vec3(.86, .82, .74), .6), $fade * (.55 + .3 * fbm(p * 3. + seed))); c = mix(c, C[0], dirt * .7); t = vec4(c * t.a, t.a) * (1. - $fade * .22 * fbm(p * 7.)); o = t * (1. - k);
  float sp = $dirt * step(.985, hash(floor(p * 120.) + seed)) * step(-.09, d) * (1. - o.a) * .8; o = over(o, vec4(C[0] * sp, sp));`);
G('vintage', { amount: .8 }, `float l = lum(src); vec3 s = mix(src, vec3(l) * vec3(1.12, .96, .74) + vec3(.10, .06, .02), .55 * $amount); s = mix(vec3(.20, .13, .10), vec3(.97, .90, .75), s); col = mix(src, s, $amount) * (1.06 - .38 * $amount * length(p - vec2(.46, .42))); col += (noise(p * 330. + seed) - .5) * .12 * $amount; col = mix(col, vec3(.93, .86, .72), .5 * smoothstep(.63, .72, fbm(p * 8. + seed)));`);
G('retroBands', { angle: 0, bands: 5 }, `float t = dot(p - .5, dir($angle + 90.)) + .5, b = clamp((t - .08) / .84, 0., .999) * float(NC); int i = int(b); col = C[min(i, NC - 1)]; float w = fract(b); col *= .97 + .05 * step(.5, w); col += (noise(p * 300. + seed) - .5) * .06;`);
FREE('stamp', { rough: .5, ring: 1 }, `
  float f = fbm(p * 6. + seed), k = hash(floor(p * 300.) + seed) * .5 + noise(p * 70. + seed) * .5, r = length(p - .5); vec2 q = (p - .5) / ($ring > .5 ? .66 : 1.) + .5; float m = shp(q); if ($ring > .5) { float a1 = atan(p.y - .5, p.x - .5); m = max(m, smoothstep(.004, 0., abs(r - .475) - .018)); m = max(m, smoothstep(.003, 0., abs(r - .425) - .005)); }
  m *= smoothstep(.76 - .22 * $rough, .68 - .26 * $rough, k * .55 + f * .5 - .12 * smoothstep(.0, .6, 1. - p.y) * $rough + .05); float a = m * (.80 + .2 * f); o = vec4(C[0] * a, a);`);
FREE('riso', { offset: .016, grain: 1, step: .012 }, `
  vec2 v = vec2($offset, -$offset * .6); vec4 a1 = tex(p), b1 = tex(p + v); float l = lum(b1.a > .01 ? b1.rgb / b1.a : vec3(1)), t = clamp(.25 + .7 * (p.y * .75 + p.x * .25) + .25 * (.5 - l), 0., 1.); float k1 = hash(floor(p * 340.) + seed), k2 = noise(p * 230. + seed);
  float i1 = a1.a * (.93 - .22 * step(.86, k1) * $grain), i2 = b1.a * step(k1 * .6 + k2 * .4, t * .98); vec3 c = mix(vec3(1), C[0], i1) * mix(vec3(1), C[1], i2 * .95); float a = max(i1, i2); o = vec4(c * a, a);`);
FREE('screenPrint', { offset: .014, levels: 3 }, `
  vec4 u = tex(p - vec2($offset, $offset * .8)); vec4 t = T0; vec3 c = t.a > .002 ? t.rgb / t.a : vec3(0); float l = floor((lum(c) + .6 * (.5 - p.y)) * $levels + .5) / $levels; vec3 c2 = mix(C[1], C[0], clamp(.35 + .9 * l, 0., 1.)); c2 = mix(c2, C[2], step(.58, .8 * (1. - p.y) + .35 * (1. - p.x) + .04 * noise(p * 50.)) * smoothstep(.030, .034, d)); float pin = step(.990, noise(p * 120. + seed) * .6 + hash(floor(p * 210.) + seed) * .5), mesh = .97 + .03 * sin(p.x * 900.) * sin(p.y * 900.); float a = t.a * (1. - pin); vec4 top = vec4(c2 * mesh * a, a); float ua = u.a * (.96 - .2 * step(.9, hash(floor(p * 260.)))); o = over(top, vec4(C[1] * .55 * ua, ua));`);
FREE('cmyk', { cells: 58, offset: .0 }, `
  vec3 pap = vec3(.985, .975, .95), c = pap; float al2 = T0.a; for (int i = 0; i < 4; i++) { float a1 = i == 0 ? .262 : i == 1 ? 1.309 : i == 2 ? 0. : .785; mat2 R = rot(a1); vec2 off = $offset * vec2(cos(float(i) * 2.1), sin(float(i) * 2.1)); vec2 q = R * (p + off) * $cells, z = (floor(q) + .5) / $cells; vec2 w = transpose(R) * z - off; vec4 s = cell(w, .6 / $cells); vec3 u = s.a > .01 ? s.rgb / s.a : vec3(1); float k = 1. - max(u.r, max(u.g, u.b)); float v = i == 3 ? k : (1. - (i == 0 ? u.r : i == 1 ? u.g : u.b) - k) / max(1. - k, .001); v = clamp(v * s.a, 0., 1.); float r = sqrt(v) * .72, m = smoothstep(r + .09, r - .09, length(fract(q) - .5)); vec3 ink = i == 0 ? vec3(0., .66, .93) : i == 1 ? vec3(.93, .05, .52) : i == 2 ? vec3(1., .93, .0) : vec3(.10); c *= mix(vec3(1), ink, m); } o = vec4(c * al2, al2);`);
FREE('newsprint', { cells: 38 }, `
  vec2 q = rot(.785) * p * $cells, z = transpose(rot(.785)) * ((floor(q) + .5) / $cells); vec4 s = cell(z, .8 / $cells); vec3 u = s.a > .01 ? s.rgb / s.a : vec3(1); float v = s.a * clamp(.78 - lum(u) * .7 + .55 * (p.y - .5) + .2 * (p.x - .5), .06, .9); float r = sqrt(v) * .72, m = smoothstep(r + .1, r - .1, length(fract(q) - .5) + .1 * (noise(p * 160. + seed) - .5)); m = max(m, smoothstep(.009, .004, abs(d - .004)) * step(.25, noise(p * 90.)));
  vec3 b = T0.a > .01 ? vec3(.90, .87, .80) : vec3(0); float a = T0.a; b = mix(b, C[0], m * .92); b *= .95 + .08 * fbm(p * 60. + seed); o = vec4(b * a, a); `);
FREE('photocopy', { contrast: 1, streaks: 0, drag: 0 }, `
  vec2 q = p; if ($drag > .5) q.x += .11 * smoothstep(.55, .62, p.y) * smoothstep(.83, .68, p.y) * (.6 + .4 * sin(p.y * 40.)); vec4 t = tex(q); vec3 c = t.a > .002 ? t.rgb / t.a : vec3(1); float dd = sd(q), k = hash(floor(p * 360.) + seed), f = fbm(p * 5. + seed), l = lum(c);
  float ink = t.a * mix(.62 + .3 * smoothstep(.09, 0., dd), 1., smoothstep(.6, .15, l)); ink -= .55 * smoothstep(.48, .72, f) * smoothstep(.02, .09, dd); ink = step(k * .9 + .05, clamp((ink - .5) * (1.3 + $contrast) + .5, 0., 1.)); ink = max(ink, step(.9988, k) * step(-.16, d)); ink = max(ink, step(.9965, hash(floor(p * 170.) + seed + 2.)) * step(-.1, d));
  if ($streaks > .5) { ink *= 1. - .85 * step(.80, noise(vec2(p.x * 75., seed))) * step(.35, noise(vec2(p.x * 75., p.y * 4.))); ink = max(ink, .8 * smoothstep(.0022, .0008, abs(p.x - .83 - .002 * sin(p.y * 9.))) * step(-.35, d)); } o = vec4(C[0] * ink, ink);`);

// ---------------------------------------------------------------- 8. art
// relief print: gouged lines follow the light; wood adds grain
G('blockPrint', { lines: 30, wood: 0, angle: 20 }, `
  float w1 = .5 * fbm(p * 3. + seed), ang = radians($angle), y = dot(p, vec2(-sin(ang), cos(ang))) + .10 * w1 + ($wood > .5 ? .05 * sin(p.x * 7. + 4. * w1) : 0.), q = y * $lines, i = floor(q), l = abs(fract(q) - .5) * 2.; float x = dot(p, vec2(cos(ang), sin(ang)));
  float lit = clamp(1.05 - (p.x * .55 + p.y * .75) + .25 * (shade(n) - 1.), 0., 1.), taper = noise(vec2(x * ($wood > .5 ? 5. : 9.), i * 3.7 + seed)); float cut = smoothstep(.10, -.02, l - (lit * 1.45 - .28) * (.45 + .8 * taper)) * smoothstep(.014, .022, d + .006 * noise(p * 40.));
  float ink = 1. - cut; if (mono < .5) ink = max(ink, step(.5, 1. - lum(src))) * (1. - seam(p)); ink *= 1. - .8 * step(.80, noise(p * 150. + seed)) * step(.52, fbm(p * 9. + seed)); if ($wood > .5) ink *= 1. - .75 * smoothstep(.66, .78, noise(vec2(x * 7., y * 210.) + seed)); col = NC > 1 ? mix(C[1], C[0], ink) : C[0]; al = NC > 1 ? 1. : ink;`);
G('paperCut', { layers: 4, step: .036 }, `
  float s = min($step, thick * .82 / $layers), w = .35 * s * (fbm(p * 6. + seed) - .5), q = (d + w) / s, i = min(floor(q), $layers - 1.); col = mono < .5 && i > $layers - 1.5 ? src : C[int(clamp(i, 0., float(NC - 1)))]; vec2 o1 = vec2(.010, .016); float q2 = (sd(p - o1) + w) / s, up = step(floor(q2) + .5, i), near = fract(q); 
  float sh = 0.; for (int k = 0; k < 6; k++) { vec2 z = p - o1 * (.3 + float(k) * .28); sh += step(min(floor((sd(z) + .35 * s * (fbm(z * 6. + seed) - .5)) / s), $layers - 1.) + .5, i) / 6.; } col *= 1. - .5 * sh; col = mix(col, vec3(1), .28 * smoothstep(.10, .0, near) * step(.5, i)); col *= .96 + .08 * fbm(p * 70. + seed);`);
FREE('cutPaper', { edge: .022 }, `
  float w = .010 * (fbm(p * 7. + seed) - .5) * 2., s = smoothstep(-.001, .001, d + w), b = smoothstep(-.001, .001, d + $edge + 1.4 * w + .004 * (noise(p * 60. + seed) - .5)); float g1 = .95 + .09 * fbm(p * 60. + seed), sh = 0.; for (int k = 1; k < 9; k++) { vec2 z = p - vec2(.006, .011) * float(k) * .5; sh += smoothstep(-.001, .001, sd(z) + $edge) / 8.; }
  vec4 t = T0; vec3 c = t.a > .1 ? t.rgb / t.a : tex(p + normalize(vec2(sd(p + vec2(.01, 0.)) - sd(p - vec2(.01, 0.)), sd(p + vec2(0., .01)) - sd(p - vec2(0., .01))) + 1e-5) * .02).rgb; vec4 top = vec4(c * g1 * s, s), pap = vec4(vec3(.985, .975, .95) * g1 * b, b); o = over(over(top, pap), vec4(0., 0., 0., sh * .34));`);
// ink outline + flat tone + halftone shade; comic and pop art
FREE('comic', { cells: 30, line: .02, shine: 1, burst: 0 }, `
  vec4 t = T0; vec3 c = t.a > .002 ? t.rgb / t.a : vec3(0); if (NC > 2) c = mono > .5 ? C[1] : c; float l = .5 * (p.x + p.y) + .30 * (.5 - clamp(d / max(thick, .01), 0., 1.)); vec2 q = rot(.785) * p * $cells; float r = clamp((l - .34) * 1.45, 0., .74), m = smoothstep(r + .07, r - .07, length(fract(q) - .5)); vec3 dark = NC > 2 ? C[2] : c * .55; vec3 b = mix(c, dark, m); 
  b = mix(b, vec3(1), $shine * smoothstep(.004, -.004, abs(d - min(.055, thick * .5)) - .010) * smoothstep(.40, .37, p.x * .55 + p.y * .75)); float k = smoothstep(-$line - .001, -$line + .001, d) * (1. - smoothstep(-.001, .001, d - .004)); float a = max(t.a, k); vec4 s = vec4(mix(b, C[0], k) * a, a);
  if ($burst > .5) { float a1 = atan(p.y - .5, p.x - .5), rr = length(p - .5), z = step(.5, fract(a1 / 6.28318 * 12.)); s = over(s, vec4(mix(C[3], C[4], z), 1.)); } o = s;`);

// ---------------------------------------------------------------- 9. screen
FREE('crt', { cells: 96, curve: .10, mask: 1 }, `
  vec2 z = (p - .5) * (1. + 2. * P > 1. ? 1. : 1.), q = z * (1. + $curve * dot(z, z) * 2.) + .5; vec2 i = (floor(q * $cells) + .5) / $cells; vec4 t = cell(vec2(q.x, i.y), .6 / $cells), w = textureLod(T, UV(q), 5.5); float y = fract(q.y * $cells) - .5, s = exp(-y * y * 9.); float x = fract(q.x * $cells) * 3.; vec3 m = mix(vec3(1), vec3(smoothstep(1.3, .4, abs(x - .5)), smoothstep(1.3, .4, abs(x - 1.5)), smoothstep(1.3, .4, abs(x - 2.5))) * 1.1 + .25, $mask);
  vec3 c = t.rgb * m * (.40 + .75 * s) + w.rgb * .30; float a = max(t.a, w.a * .55); c *= 1.1 - .7 * dot(z, z); vec2 b = abs(q - .5); float in1 = smoothstep(.5 + P, .485 + P, max(b.x, b.y)); o = vec4(min(c, vec3(a)), a) * in1;`);
FREE('scanlines', { lines: 60, strength: .55 }, `float s = smoothstep(.25, .75, abs(fract(p.y * $lines) - .5) * 2.); o = vec4(T0.rgb * (1. - $strength * s) , T0.a * (1. - $strength * .35 * s)); o.rgb = min(o.rgb * 1.08, o.a);`);
FREE('rgbSplit', { x: .022, y: 0, radial: 0 }, `
  vec2 v = $radial > .5 ? (p - .5) * $x * 2.6 : vec2($x, $y); vec4 r = tex(p + v), g1 = tex(p), b = tex(p - v); vec3 cr = r.rgb, cg = g1.rgb, cb = b.rgb; float a = max(r.a, max(g1.a, b.a)); vec3 bg1 = vec3(0);
  vec3 c = vec3(cr.r, cg.g, cb.b) + .0; float only = 1. - min(r.a, min(g1.a, b.a)); c = mix(c, vec3(r.a, g1.a, b.a) * vec3(1., .92, 1.), only * .85); o = vec4(min(c, vec3(a)), a);`);
FREE('vhs', { bleed: .034, noise1: 1 }, `
  float j = (noise(vec2(p.y * 60., seed)) - .5) * .020 + .09 * smoothstep(.86, .9, p.y) * smoothstep(.97, .93, p.y) * (.4 + noise(vec2(p.y * 300., 3.))); vec2 q = p + vec2(j, 0.); vec4 y = tex(q), c1 = vec4(0); for (int i = 0; i < 10; i++) c1 += tex(q + vec2(-$bleed * (float(i) * .28 - .5), .004)) / 10.; float l = lum(y.rgb), a = max(y.a, c1.a * .85); vec3 ch = c1.rgb - lum(c1.rgb); vec3 c = vec3(l) + ch * 1.2 + .05 * a; c.r += .55 * (tex(q + vec2(.014, 0.)).a - y.a); c.b += .5 * (tex(q - vec2(.016, 0.)).a - y.a);
  c *= .90 + .14 * sin(p.y * 6.283 * 110.); c += $noise1 * .22 * (hash(floor(p * vec2(160., 330.)) + seed) - .5) * step(.01, a); float line = step(.985, hash(vec2(floor(p.y * 130.), seed))) * step(.4, noise(vec2(p.x * 26., p.y * 130.))); c = mix(c, vec3(.95), line * .75); a = max(a, line * .75 * step(.02, soft(p))); o = vec4(clamp(c, 0., a), a);`);
FREE('digitalNoise', { amount: .5, cells: 44 }, `
  vec2 i = floor(p * vec2($cells, $cells * 1.)), i2 = floor(p * vec2($cells * .25, $cells * .5)); float k = hash(i + seed), k2 = hash(i2 + seed + 9.), near = smoothstep(-.07, .02, d); vec4 t = tex(p + vec2(step(.9, k2) * (k2 - .95) * 1.2, 0.)); vec3 c = t.a > .002 ? t.rgb / t.a : C[0]; float hit = step(1. - $amount * .62, k); vec3 v = k2 > .66 ? vec3(hash(i + 3.), hash(i + 5.), hash(i + 8.)) : k2 > .33 ? c * 1.6 : c * .25; float a = max(t.a * (1. - step(.94, hash(i + 61. + seed))), hit * near * step(.5, hash(i + 71.))); c = mix(c, v, hit * .85); o = vec4(clamp(c, 0., 1.) * a, a);`);
FREE('duoGlitch', { amount: .06, slices: 13 }, `
  float y = floor(p.y * $slices), k = hash(vec2(y, seed + 2.)), s = step(.45, k) * (hash(vec2(y, seed + 4.)) - .5) * 2. * $amount; vec2 q = p + vec2(s, 0.); float a1 = tex(q + vec2(.022, .006)).a, b1 = tex(q - vec2(.022, .006)).a, m = tex(q).a; vec3 u = vec3(0); float a = max(a1, b1); u = mix(u, C[0], a1); u = mix(u, mix(C[1], C[0] * C[1] + .12, a1), b1); vec4 t = tex(q); float l = lum(t.rgb); if (mono < .5 && t.a > .5) u = mix(C[2], u, smoothstep(.2, .85, l)); else u = mix(u, C[2], step(.99, min(a1, b1)) * m); u *= 1. - .16 * step(.5, fract(p.y * 90.)); o = vec4(u * a, a);`);
FREE('slitScan', { from: .52, length: .2 }, `
  float t = smoothstep($from, 1., p.y), y = p.y < $from ? p.y : $from + (p.y - $from) * .12 + .012 * floor(t * 9.), x = p.x + .045 * t * sin(p.y * 24. + seed) + .012 * (hash(vec2(floor(p.y * 90.), seed)) - .5) * t; vec4 s = tex(vec2(x, y)); s *= 1. - .45 * t * step(.5, fract(p.y * 70.)); float b = exp(-abs(p.y - $from) / .004), h = exp(-abs(p.y - $from) / .035) * .55, in1 = smoothstep(.56, .50, abs(p.x - .5)); o = s; float g1 = clamp(b + h * .6, 0., 1.) * in1; o = vec4(mix(o.rgb, C[0] * max(o.a, g1), g1), max(o.a, g1)); o.rgb += vec3(b * in1 * .5); o.rgb = min(o.rgb, o.a);`);

// ---------------------------------------------------------------- 10. transparency
FREE('fade', { opacity: .5 }, `o = T0 * $opacity;`);
FREE('cutout', { x: .74, y: .74, size: .21 }, `float r = length(p - vec2($x, $y)); o = T0 * smoothstep($size - px, $size + px, r);`);
FREE('gradientMask', { angle: 90, start: .2, end: .95 }, `o = T0 * (1. - clamp((dot(p - .5, dir($angle)) + .5 - $start) / ($end - $start), 0., 1.));`);
FREE('alphaMask', { scale: 5, softness: .16 }, `float m = hasI > .5 ? lum(texture(I, uv).rgb) : smoothstep(.5 - $softness, .5 + $softness, fbm(p * $scale + seed) + .22 * (.5 - p.y)); o = T0 * m;`);
G('clip', { zoom: 1 }, `if (hasI > .5) col = texture(I, (uv - .5) / $zoom + .5).rgb; else { float r = length(p - vec2(.68, .3)), hill = .62 + .10 * sin(p.x * 7. + 1.) + .05 * sin(p.x * 17.), hill2 = .76 + .08 * sin(p.x * 5. + 4.); col = mix(C[0], C[1], smoothstep(.05, .7, p.y)); col = mix(col, C[2], smoothstep(.122, .118, r)); col = mix(col, C[3], smoothstep(hill - .002, hill + .002, p.y)); col = mix(col, C[4], smoothstep(hill2 - .002, hill2 + .002, p.y)); }`);
G('doubleExposure', { amount: .9 }, `
  vec3 b; if (hasI > .5) b = texture(I, uv).rgb; else { float y = p.y, m1 = .48 + .16 * fbm(vec2(p.x * 5. + seed, 1.)) - .05, m2 = .60 + .14 * fbm(vec2(p.x * 9. + seed, 5.)); b = mix(vec3(.98), vec3(.72, .80, .86), y); b = mix(b, vec3(.45, .55, .64), smoothstep(m1 - .003, m1 + .003, y)); b = mix(b, vec3(.16, .24, .30), smoothstep(m2 - .003, m2 + .003, y)); float tx = floor(p.x * 34.), h1 = .74 - .10 * hash(vec2(tx, 2.)), w = abs(fract(p.x * 34.) - .5); b = mix(b, vec3(.05, .09, .12), step(h1 + w * .16, y)); }
  vec3 s = 1. - (1. - src * .75) * (1. - b * .85); col = mix(src, mix(s, b * mix(vec3(1), src, .45), smoothstep(.25, .9, p.y)), $amount); col = mix(col, vec3(.97), .35 * smoothstep(.45, .0, p.y));`);
FREE('blend', { mode: 0 }, `vec3 s = T0.a > .002 ? T0.rgb / T0.a : vec3(0), b = hasK > .5 ? texture(K, uv).rgb : vec3(1), r; if ($mode < .5) r = s * b; else if ($mode < 1.5) r = 1. - (1. - s) * (1. - b); else if ($mode < 2.5) r = mix(2. * s * b, 1. - 2. * (1. - s) * (1. - b), step(.5, b)); else r = abs(b - s); float a = T0.a * step(.5, hasK); o = vec4(r * T0.a, T0.a);`);
