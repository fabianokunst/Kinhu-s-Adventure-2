'use strict';
/* =========================================================
   KINHU'S ADVENTURE 2 — núcleo: matemática, sorteio, ruído,
   curvas de animação e cores (rampas no estilo pixel art).
   Tudo fica no objeto global KA.
   ========================================================= */
(function (root) {
  const KA = root.KA = root.KA || {};
  KA.W = 384; KA.H = 216;           // resolução interna (16:9, 1080p = 5x exato)
  KA.VERSION = '2.0';

  /* ---------- matemática ---------- */
  const TAU = Math.PI * 2;
  const U = KA.U = {
    TAU,
    DEG: Math.PI / 180,
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    clamp01: v => (v < 0 ? 0 : v > 1 ? 1 : v),
    lerp: (a, b, t) => a + (b - a) * t,
    invlerp: (a, b, v) => (v - a) / (b - a),
    // remapeia v de [a,b] para [c,d] com limite
    map(v, a, b, c, d) { const t = U.clamp01((v - a) / (b - a)); return c + (d - c) * t; },
    smooth(t) { t = U.clamp01(t); return t * t * (3 - 2 * t); },
    sign: v => (v > 0 ? 1 : v < 0 ? -1 : 0),
    mod: (a, n) => ((a % n) + n) % n,
    dist: (x0, y0, x1, y1) => Math.hypot(x1 - x0, y1 - y0),
    // aproxima v de target no máximo step
    approach: (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target)),
    angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; },
    lerpAng: (a, b, t) => a + U.angDiff(a, b) * t,
    overlap: (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y,
    // gerador pseudoaleatório com semente (mesma arte sempre)
    rng(seed) {
      let a = (seed >>> 0) || 1;
      const f = function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      f.int = n => Math.floor(f() * n);
      f.range = (lo, hi) => lo + f() * (hi - lo);
      f.pick = arr => arr[Math.floor(f() * arr.length)];
      f.chance = p => f() < p;
      return f;
    },
    hash2(x, y, s = 0) {
      let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    },
    // ruído suave 2D; period > 0 deixa o padrão emendável (tileable)
    noise(x, y, seed = 0, period = 0) {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
      const w = v => (period ? U.mod(v, period) : v);
      const a = U.hash2(w(xi), w(yi), seed), b = U.hash2(w(xi + 1), w(yi), seed);
      const c = U.hash2(w(xi), w(yi + 1), seed), d = U.hash2(w(xi + 1), w(yi + 1), seed);
      const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    },
    fbm(x, y, oct = 4, seed = 0, period = 0) {
      let s = 0, amp = 0.5, n = 0;
      for (let i = 0; i < oct; i++) { s += amp * U.noise(x, y, seed + i * 17, period); n += amp; amp *= 0.5; x *= 2; y *= 2; period *= 2; }
      return s / n;
    },
  };

  /* ---------- curvas de animação (easing) ---------- */
  U.ease = {
    lin: t => t,
    inQuad: t => t * t, outQuad: t => t * (2 - t), inOut: t => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)),
    inCubic: t => t * t * t, outCubic: t => 1 - Math.pow(1 - t, 3),
    outBack: t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    inBack: t => { const c = 1.70158; return (c + 1) * t * t * t - c * t * t; },
    outElastic: t => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1),
    outBounce(t) {
      const n = 7.5625, d = 2.75;
      if (t < 1 / d) return n * t * t;
      if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
      if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
      return n * (t -= 2.625 / d) * t + 0.984375;
    },
  };

  /* ---------- cores ----------
     Internamente cada cor é um inteiro 0xAABBGGRR (formato do ImageData).
     Quase toda função aceita '#rrggbb' OU o inteiro.                      */
  const cache = new Map();
  const C = KA.C = {
    of(c) {
      if (typeof c === 'number') return c >>> 0;
      if (c === null || c === undefined) return 0;
      let v = cache.get(c);
      if (v !== undefined) return v;
      const h = c[0] === '#' ? c.slice(1) : c;
      const n = h.length === 3 ? h.split('').map(k => k + k).join('') : h;
      const r = parseInt(n.slice(0, 2), 16), g = parseInt(n.slice(2, 4), 16), b = parseInt(n.slice(4, 6), 16);
      const a = n.length >= 8 ? parseInt(n.slice(6, 8), 16) : 255;
      v = ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
      cache.set(c, v);
      return v;
    },
    mk: (r, g, b, a = 255) => ((U.clamp(a | 0, 0, 255) << 24) | (U.clamp(b | 0, 0, 255) << 16) | (U.clamp(g | 0, 0, 255) << 8) | U.clamp(r | 0, 0, 255)) >>> 0,
    rgb: c => { c = C.of(c); return [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]; },
    hex(c) { const [r, g, b] = C.rgb(c); return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join(''); },
    lum(c) { const [r, g, b] = C.rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; },
    // mistura a→b (t de 0 a 1); sempre opaca
    mix(a, b, t) {
      a = C.of(a); b = C.of(b);
      const k = (U.clamp01(t) * 256) | 0, q = 256 - k;
      const rb = (((a & 0xff00ff) * q + (b & 0xff00ff) * k) >>> 8) & 0xff00ff;
      const g = (((a & 0x00ff00) * q + (b & 0x00ff00) * k) >>> 8) & 0x00ff00;
      return (0xff000000 | rb | g) >>> 0;
    },
    add(a, b) { const [r, g, l] = C.rgb(a), [r2, g2, l2] = C.rgb(b); return C.mk(r + r2, g + g2, l + l2); },
    sub(a, b) { const [r, g, l] = C.rgb(a), [r2, g2, l2] = C.rgb(b); return C.mk(r - r2, g - g2, l - l2); },
    // OKLCH: espaço de cor perceptual, usado para criar rampas bonitas
    toLch(c) {
      const f = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      const [R, G, B] = C.rgb(c).map(f);
      const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
      const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
      const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
      const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
      const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
      const b = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
      return [L, Math.hypot(a, b), Math.atan2(b, a)];
    },
    fromLch(L, ch, h) {
      const a = Math.cos(h) * ch, b = Math.sin(h) * ch;
      const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
      const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
      const s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
      const f = v => { v = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(v, 0), 1 / 2.4) - 0.055; return Math.round(U.clamp01(v) * 255); };
      return C.mk(f(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), f(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), f(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s));
    },
    /* rampa de n tons (do escuro ao claro) a partir de uma cor base.
       Sombras puxam para o roxo/azul e luzes para o amarelo (hue shift). */
    ramp(base, n = 5, o = {}) {
      const [L, ch, h] = C.toLch(base);
      const dark = o.dark === undefined ? 0.34 : o.dark, light = o.light === undefined ? 0.2 : o.light, shift = o.shift === undefined ? 0.5 : o.shift;
      const mid = o.mid === undefined ? Math.round((n - 1) * 0.5) : o.mid, out = [];
      for (let i = 0; i < n; i++) {
        const t = i < mid ? (i - mid) / Math.max(1e-6, mid) : (i - mid) / Math.max(1e-6, n - 1 - mid);
        const l2 = t < 0 ? L + t * dark : L + t * light;
        const target = t < 0 ? (o.cold === undefined ? -1.35 : o.cold) : (o.warm === undefined ? 1.75 : o.warm);
        const hs = ch < 0.02 ? (t < 0 ? target : h) : U.lerpAng(h, target, Math.abs(t) * shift * (t < 0 ? 0.55 : 0.35));
        const c2 = ch < 0.02 && t < 0 ? 0.018 * -t + ch : ch * (t < 0 ? 1 - 0.18 * -t : 1 - 0.35 * t);
        out.push(C.fromLch(U.clamp(l2, 0.04, 0.995), c2, hs));
      }
      return out;
    },
    // rampa a partir de uma lista de cores escolhidas a dedo
    list: arr => arr.map(C.of),
    // escurece/clareia mantendo o matiz
    dark: (c, k = 0.3) => C.mix(c, 0xff1c1014, k),
    light: (c, k = 0.3) => C.mix(c, 0xffffffff, k),
    alpha: (c, a) => ((C.of(c) & 0xffffff) | (U.clamp(Math.round(a * 255), 0, 255) << 24)) >>> 0,
  };

  /* pontilhado (dither) ordenado: marca registrada do 16-bit */
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const B8 = new Uint8Array(64);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    let v = 0; const xc = x ^ y;
    for (let b = 0; b < 3; b++) v |= (((y >> b) & 1) << (4 - b * 2)) | (((xc >> b) & 1) << (5 - b * 2));
    B8[y * 8 + x] = v;
  }
  KA.D = {
    B4, B8,
    // devolve true se o pixel (x,y) deve receber a "próxima" cor, t de 0 a 1
    on: (x, y, t) => t * 16 > B4[(y & 3) * 4 + (x & 3)] + 0.5,
    on8: (x, y, t) => t * 64 > B8[(y & 7) * 8 + (x & 7)] + 0.5,
    // xadrez 50%
    chk: (x, y) => ((x + y) & 1) === 0,
    // escolhe a cor da rampa para um valor t (0..1), com pontilhado entre faixas
    pick(ramp, t, x, y, amt = 1) {
      const n = ramp.length, f = U.clamp01(t) * (n - 1), i = Math.floor(f), fr = f - i;
      if (i >= n - 1) return ramp[n - 1];
      const th = (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      return ramp[fr > 0.5 + (th - 0.5) * amt ? i + 1 : i];
    },
  };

  /* paletas fixas do projeto (identidade visual) */
  KA.PAL = {
    out: C.of('#20141c'),
    navy: C.of('#00153b'), navy2: C.of('#0a2a5e'), gold: C.of('#ffbf30'), orange: C.of('#ff8130'), cream: C.of('#fff4d8'), ink: C.of('#e9effb'), red: C.of('#e23040'),
    skin: C.list(['#7e4238', '#a8624a', '#d18c68', '#f2bc94', '#ffe4cc']),
    hair: C.list(['#54321f', '#8a5e3c', '#b8865e', '#d6aa80']),
    beard: C.list(['#2e1510', '#4a2612', '#6e3c1c', '#8e5426', '#b2713a']),
    shirt: C.list(['#7c2c0c', '#c45a0e', '#f8861c', '#ffb045', '#ffdc92']),
    jeans: C.list(['#151d47', '#24397a', '#3a5cae', '#5a82d2', '#8ab0f0']),
    shoe: C.list(['#14141c', '#2c2c34', '#484858', '#74748a']),
    sole: C.list(['#8c8ca0', '#d4d4de', '#ffffff']),
    white: C.list(['#8a92b0', '#b8c0d8', '#e2e8f4', '#ffffff']),
    metal: C.list(['#2a3040', '#4c5568', '#7a869c', '#aab6ca', '#e4ecf8']),
    dog: C.list(['#6e3f1e', '#a8682c', '#d8954a', '#f0bc72', '#fbe0ac']),
    wood: C.list(['#3e2216', '#66381f', '#94582e', '#c08144', '#e2ae6c']),
    leaf: C.list(['#123524', '#1f5a34', '#3a8a40', '#6cb84c', '#b0e070']),
    grass: C.list(['#1c4a34', '#2c7040', '#4c9c46', '#84c850', '#c4ec78']),
    brick: C.list(['#4e1c1c', '#823026', '#b84a30', '#dc7446', '#f4a870']),
    asphalt: C.list(['#22222e', '#32323e', '#444452', '#5a5a68', '#787886']),
    skyDay: C.list(['#3a6ed8', '#5a92f0', '#86b8ff', '#b4d8ff', '#e4f4ff']),
    dusk: C.list(['#1e1a4a', '#4a2a72', '#9a3e80', '#e46a5e', '#ffae5a', '#ffe49a']),
  };
})(typeof window !== 'undefined' ? window : globalThis);
