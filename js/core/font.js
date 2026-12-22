'use strict';
/* =========================================================
   Fontes: "pequena" 5x7 proporcional com minúsculas e acentos
   (textos e HUD) e "grandona" feita de traços arredondados
   (logo, títulos), no estilo do logo original do Kinhu.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, Bmp = KA.Bmp, gfx = KA.gfx, W = KA.W, H = KA.H;
  // cada linha são 5 bits; linhas 7 e 8 são as "pernas" (g, p, q, j, y)
  const G = {
    A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15],
    H: [17, 17, 17, 31, 17, 17, 17], I: [28, 8, 8, 8, 8, 8, 28], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 30], M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
    P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 10, 10, 4], W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17], Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
    a: [0, 0, 14, 1, 15, 17, 15], b: [16, 16, 30, 17, 17, 17, 30], c: [0, 0, 14, 16, 16, 16, 14], d: [1, 1, 15, 17, 17, 17, 15], e: [0, 0, 14, 17, 31, 16, 14], f: [12, 16, 28, 16, 16, 16, 16], g: [0, 0, 15, 17, 17, 17, 15, 1, 14], h: [16, 16, 30, 17, 17, 17, 17], i: [16, 0, 16, 16, 16, 16, 16], j: [4, 0, 4, 4, 4, 4, 4, 4, 24],
    k: [16, 16, 18, 20, 24, 20, 18], l: [16, 16, 16, 16, 16, 16, 8], m: [0, 0, 26, 21, 21, 21, 21], n: [0, 0, 30, 17, 17, 17, 17], o: [0, 0, 14, 17, 17, 17, 14], p: [0, 0, 30, 17, 17, 17, 30, 16, 16], q: [0, 0, 15, 17, 17, 17, 15, 1, 1], r: [0, 0, 22, 24, 16, 16, 16], s: [0, 0, 14, 16, 12, 2, 28], t: [16, 16, 28, 16, 16, 16, 12], u: [0, 0, 17, 17, 17, 17, 15], v: [0, 0, 17, 17, 17, 10, 4], w: [0, 0, 17, 17, 21, 21, 10], x: [0, 0, 17, 10, 4, 10, 17], y: [0, 0, 17, 17, 17, 17, 15, 1, 14], z: [0, 0, 31, 2, 4, 8, 31],
    0: [14, 17, 19, 21, 25, 17, 14], 1: [8, 24, 8, 8, 8, 8, 28], 2: [14, 17, 1, 6, 8, 16, 31], 3: [14, 17, 1, 6, 1, 17, 14], 4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
    ' ': [0, 0, 0, 0, 0, 0, 0], '.': [0, 0, 0, 0, 0, 24, 24], ',': [0, 0, 0, 0, 0, 8, 8, 16], '!': [24, 24, 24, 24, 0, 24, 24], '?': [14, 17, 1, 6, 4, 0, 4], "'": [16, 16, 0, 0, 0, 0, 0], '"': [20, 20, 0, 0, 0, 0, 0], ':': [0, 0, 24, 24, 0, 24, 24], ';': [0, 0, 8, 8, 0, 8, 8, 16], '-': [0, 0, 0, 28, 0, 0, 0], '–': [0, 0, 0, 31, 0, 0, 0], '—': [0, 0, 0, 31, 0, 0, 0], _: [0, 0, 0, 0, 0, 0, 31], '+': [0, 4, 4, 31, 4, 4, 0], '=': [0, 0, 28, 0, 28, 0, 0],
    '/': [1, 1, 2, 4, 8, 16, 16], '\\': [16, 16, 8, 4, 2, 1, 1], '(': [8, 16, 16, 16, 16, 16, 8], ')': [16, 8, 8, 8, 8, 8, 16], '[': [24, 16, 16, 16, 16, 16, 24], ']': [24, 8, 8, 8, 8, 8, 24], '<': [2, 4, 8, 16, 8, 4, 2], '>': [16, 8, 4, 2, 4, 8, 16], '|': [16, 16, 16, 16, 16, 16, 16], '×': [0, 0, 17, 10, 4, 10, 17], $: [4, 15, 20, 14, 5, 30, 4], '%': [24, 25, 2, 4, 8, 19, 3], '#': [10, 10, 31, 10, 31, 10, 10], '&': [12, 18, 20, 8, 21, 18, 13], '@': [14, 17, 23, 21, 23, 16, 14], '°': [8, 20, 8, 0, 0, 0, 0], 'º': [12, 18, 12, 0, 30, 0, 0], 'ª': [12, 2, 14, 18, 14, 0, 30],
    '♥': [0, 10, 31, 31, 14, 4, 0], '★': [4, 4, 31, 14, 14, 27, 17], '►': [16, 24, 28, 30, 28, 24, 16], '◄': [2, 6, 14, 30, 14, 6, 2], '▲': [0, 4, 4, 14, 14, 31, 0], '▼': [0, 31, 14, 14, 4, 4, 0], '♪': [6, 5, 4, 4, 28, 28, 24], '…': [0, 0, 0, 0, 0, 0, 21], '•': [0, 0, 24, 24, 0, 0, 0], '·': [0, 0, 0, 24, 0, 0, 0], '✓': [0, 1, 2, 18, 20, 8, 0], '~': [0, 0, 8, 21, 2, 0, 0], ı: [0, 0, 16, 16, 16, 16, 16],
  };
  const MARK = { '\u0301': [[0, -2], [1, -3]], '\u0300': [[0, -2], [-1, -3]], '\u0302': [[-1, -2], [0, -3], [1, -2]], '\u0303': [[-2, -2], [-1, -3], [0, -3], [1, -2], [2, -3]], '\u0308': [[-1, -2], [1, -2]], '\u0327': [[0, 7], [-1, 8]] };
  const LOW = /[a-zı]/;
  const gc = new Map();
  // glifo pronto: { w, pts: [x,y,...] }
  function glyph(ch) {
    let r = gc.get(ch); if (r) return r;
    let n = ch, marks = ''; if (!G[ch]) { const d = ch.normalize('NFD'); n = d[0]; marks = d.slice(1); if (n === 'i' && marks && marks !== '\u0327') n = 'ı'; }
    const rows = G[n] || G['?'], pts = []; let w = 0;
    rows.forEach((b, y) => { for (let x = 0; x < 5; x++) if (b & (16 >> x)) { pts.push(x, y); if (x + 1 > w) w = x + 1; } });
    if (n === ' ') w = 3;
    const cx = (w - 1) >> 1; let shift = 0;
    for (const m of marks) for (const [x, y] of MARK[m] || []) { const X = cx + x, Y = y < 0 && LOW.test(n) ? y + 2 : y; if (X < 0) shift = Math.max(shift, -X); pts.push(X, Y); if (X + 1 > w) w = X + 1; }
    if (shift) { for (let i = 0; i < pts.length; i += 2) pts[i] += shift; w += shift; }
    r = { w, pts }; gc.set(ch, r); return r;
  }
  const esc = o => Math.max(1, Math.round(o.scale || 1)); // a letra é de pixel: só existe em escala inteira
  const F = KA.font = {
    rows: ch => { const n = G[ch] ? ch : ch.normalize('NFD')[0]; return n === ' ' ? null : G[n] || null; },
    // largura em pixels ('*' liga/desliga destaque e não ocupa espaço)
    width(s, o = {}) { let w = 0; for (const ch of String(s)) if (ch !== '*') w += glyph(ch).w + 1; return Math.max(0, w - 1) * esc(o); },
    // quebra texto em linhas de até maxW pixels
    wrap(s, maxW, o = {}) { const out = []; for (const par of String(s).split('\n')) { const i0 = out.length; let line = ''; for (const wd of par.split(' ')) { const t = line ? line + ' ' + wd : wd; if (F.width(t, o) > maxW && line) { out.push(line); line = wd; } else line = t; } out.push(line);
      // palavra de uma letra (o, a, e, à, é) não fica sozinha no fim da linha, se couber na de baixo
      for (let i = i0; i < out.length - 1; i++) { const m = /^(.+) (\*?[aeoàéóAEOÀÉÓ])$/.exec(out[i]); if (m && F.width(m[2] + ' ' + out[i + 1], o) <= maxW) { out[i] = m[1]; out[i + 1] = m[2] + ' ' + out[i + 1]; } } } let on = false; return out.map(l => { const n = l.split('*').length - 1 + (on ? 1 : 0), s = (on ? '*' : '') + l; on = n % 2 === 1; return on ? s + '*' : s; }); },
    LH: 12,
  };
  /* gfx.text(texto, x, y, cor, o)
     y = topo das maiúsculas. o = { align: 'left'|'center'|'right', shadow: cor|null (padrão escuro), outline: cor (contorno completo),
       scale, hi: cor do trecho entre *asteriscos*, max: nº de letras visíveis (máquina de escrever), wave: amplitude, t: tempo, alpha } */
  gfx.text = function (s, x, y, color = '#ffffff', o = {}) {
    s = String(s); const sc = esc(o), w = F.width(s) * sc, fb = gfx.fb;
    if (o.align === 'center') x -= Math.floor(w / 2); else if (o.align === 'right') x -= w;
    x = Math.round(x + gfx.ox); y = Math.round(y + gfx.oy);
    const base = C.of(color), hi = C.of(o.hi || KA.PAL.gold), sh = o.shadow === undefined ? KA.PAL.out : o.shadow === null ? 0 : C.of(o.shadow), al = o.alpha === undefined ? 256 : (U.clamp01(o.alpha) * 256) | 0;
    const dot = (px, py, c) => { for (let j = 0; j < sc; j++) for (let i = 0; i < sc; i++) { const X = px + i, Y = py + j; if (X >= 0 && Y >= 0 && X < W && Y < H) { const d = Y * W + X; fb[d] = al === 256 ? c : gfx.mixPx(fb[d], c, al); } } };
    const pass = (dx, dy, cc) => { let cx = x + dx, n = 0, h = false; for (const ch of s) { if (ch === '*') { h = !h; continue; } if (o.max !== undefined && n >= o.max) break; const gl = glyph(ch), wy = o.wave ? Math.round(Math.sin((o.t || 0) * 0.12 + n * 0.6) * o.wave) : 0, c = cc || (h ? hi : base); for (let i = 0; i < gl.pts.length; i += 2) dot(cx + gl.pts[i] * sc, y + dy + wy + gl.pts[i + 1] * sc, c); cx += (gl.w + 1) * sc; n++; } };
    if (o.outline) { const c = C.of(o.outline === true ? KA.PAL.out : o.outline); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) pass(dx * sc, dy * sc, c); } else if (sh) pass(sc, sc, sh);
    pass(0, 0, 0); return w;
  };
  // parágrafo com quebra automática; devolve a altura usada
  gfx.para = function (s, x, y, maxW, color, o = {}) { const L = F.wrap(s, maxW, o), lh = o.lh || F.LH; let n = o.max === undefined ? Infinity : o.max; for (let i = 0; i < L.length; i++) { const len = [...L[i]].filter(c => c !== '*').length; if (n <= 0) break; gfx.text(L[i], x, y + i * lh, color, Object.assign({}, o, { max: n })); n -= len; } return L.length * lh; };

  /* texto DENTRO de um Bmp (placas, cartazes, telas): bmp.text('SAÍDA', x, y, cor, { align, scale, shadow, outline })
     aqui a sombra só aparece se for pedida */
  KA.Bmp.prototype.text = function (s, x, y, color = '#ffffff', o = {}) {
    s = String(s); const sc = esc(o), w = F.width(s) * sc; if (o.align === 'center') x -= Math.floor(w / 2); else if (o.align === 'right') x -= w; x = Math.round(x); y = Math.round(y);
    const pass = (dx, dy, c) => { let cx = x + dx; for (const ch of s) { if (ch === '*') continue; const gl = glyph(ch); for (let i = 0; i < gl.pts.length; i += 2) this.rect(cx + gl.pts[i] * sc, y + dy + gl.pts[i + 1] * sc, sc, sc, c); cx += (gl.w + 1) * sc; } };
    if (o.outline) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) pass(a * sc, b * sc, C.of(o.outline === true ? KA.PAL.out : o.outline)); else if (o.shadow) pass(sc, sc, C.of(o.shadow));
    pass(0, 0, C.of(color)); return this;
  };

  /* ---------- letras grandes de traço arredondado ----------
     cada letra: { w, s: [traços], cada traço = [[x,y],...] com y 0 = topo e 1 = base } */
  const arc = (cx, cy, rx, ry, a0, a1, n = 10) => { const r = []; for (let i = 0; i <= n; i++) { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; r.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return r; };
  const S = {
    A: { w: 0.78, s: [[[0, 1], [0.39, 0], [0.78, 1]], [[0.17, 0.66], [0.61, 0.66]]] }, B: { w: 0.62, s: [[[0, 0], [0, 1]], [[0, 0], [0.3, 0], ...arc(0.33, 0.235, 0.24, 0.235, -90, 90), [0, 0.47]], [[0, 0.47], [0.33, 0.47], ...arc(0.35, 0.735, 0.27, 0.265, -90, 90), [0, 1]]] },
    C: { w: 0.68, s: [arc(0.38, 0.5, 0.38, 0.5, -42, -318, 16)] }, D: { w: 0.68, s: [[[0, 0], [0, 1], [0.24, 1], ...arc(0.26, 0.5, 0.42, 0.5, 90, -90, 14), [0, 0]]] }, E: { w: 0.55, s: [[[0.55, 0], [0, 0], [0, 1], [0.55, 1]], [[0, 0.48], [0.44, 0.48]]] }, F: { w: 0.54, s: [[[0.54, 0], [0, 0], [0, 1]], [[0, 0.48], [0.42, 0.48]]] },
    G: { w: 0.74, s: [[...arc(0.39, 0.5, 0.39, 0.5, -45, -300, 14), [0.74, 0.86], [0.74, 0.55], [0.46, 0.55]]] }, H: { w: 0.66, s: [[[0, 0], [0, 1]], [[0.66, 0], [0.66, 1]], [[0, 0.49], [0.66, 0.49]]] }, I: { w: 0.0, s: [[[0, 0], [0, 1]]] }, J: { w: 0.44, s: [[[0.44, 0], [0.44, 0.72], ...arc(0.22, 0.75, 0.22, 0.25, 0, 165, 8)]] },
    K: { w: 0.62, s: [[[0, 0], [0, 1]], [[0.6, 0], [0, 0.55]], [[0.2, 0.42], [0.64, 1]]] }, L: { w: 0.5, s: [[[0, 0], [0, 1], [0.5, 1]]] }, M: { w: 0.86, s: [[[0, 1], [0.06, 0], [0.43, 0.68], [0.8, 0], [0.86, 1]]] }, N: { w: 0.66, s: [[[0, 1], [0, 0], [0.66, 1], [0.66, 0]]] }, O: { w: 0.78, s: [arc(0.39, 0.5, 0.39, 0.5, 0, 360, 22)] },
    P: { w: 0.58, s: [[[0, 1], [0, 0], [0.3, 0], ...arc(0.32, 0.28, 0.26, 0.28, -90, 90), [0, 0.56]]] }, Q: { w: 0.78, s: [arc(0.39, 0.5, 0.39, 0.5, 0, 360, 22), [[0.46, 0.7], [0.78, 1.04]]] }, R: { w: 0.62, s: [[[0, 1], [0, 0], [0.3, 0], ...arc(0.32, 0.27, 0.26, 0.27, -90, 90), [0, 0.54]], [[0.26, 0.54], [0.62, 1]]] },
    S: { w: 0.58, s: [[...arc(0.3, 0.26, 0.27, 0.26, -35, -180, 8), ...arc(0.3, 0.27, 0.27, 0.23, 170, 90, 4), ...arc(0.29, 0.745, 0.28, 0.255, -90, 145, 10)]] }, T: { w: 0.66, s: [[[0, 0], [0.66, 0]], [[0.33, 0], [0.33, 1]]] }, U: { w: 0.64, s: [[[0, 0], [0, 0.66], ...arc(0.32, 0.67, 0.32, 0.33, 180, 0, 10), [0.64, 0]]] },
    V: { w: 0.7, s: [[[0, 0], [0.35, 1], [0.7, 0]]] }, W: { w: 1.0, s: [[[0, 0], [0.24, 1], [0.5, 0.3], [0.76, 1], [1, 0]]] }, X: { w: 0.64, s: [[[0, 0], [0.64, 1]], [[0.64, 0], [0, 1]]] }, Y: { w: 0.66, s: [[[0, 0], [0.33, 0.5], [0.66, 0]], [[0.33, 0.5], [0.33, 1]]] }, Z: { w: 0.6, s: [[[0, 0], [0.6, 0], [0, 1], [0.6, 1]]] },
    0: { w: 0.62, s: [arc(0.31, 0.5, 0.31, 0.5, 0, 360, 20)] }, 1: { w: 0.26, s: [[[0, 0.2], [0.24, 0], [0.24, 1]]] }, 2: { w: 0.6, s: [[...arc(0.3, 0.29, 0.28, 0.29, 200, 395, 10), [0, 1], [0.6, 1]]] }, 3: { w: 0.58, s: [[...arc(0.27, 0.25, 0.26, 0.25, 210, 450, 9), ...arc(0.27, 0.735, 0.3, 0.265, -90, 150, 10)]] }, 4: { w: 0.62, s: [[[0.46, 1], [0.46, 0], [0, 0.68], [0.62, 0.68]]] },
    5: { w: 0.58, s: [[[0.54, 0], [0.07, 0], [0.03, 0.45], ...arc(0.27, 0.69, 0.31, 0.31, -125, 145, 11)]] }, 6: { w: 0.62, s: [[[0.5, 0.0], [0.12, 0.42], ...arc(0.31, 0.69, 0.31, 0.31, 200, 560, 16)]] }, 7: { w: 0.58, s: [[[0, 0], [0.58, 0], [0.2, 1]]] }, 8: { w: 0.6, s: [arc(0.3, 0.24, 0.24, 0.24, 0, 360, 14), arc(0.3, 0.74, 0.3, 0.26, 0, 360, 16)] }, 9: { w: 0.62, s: [[[0.14, 1], [0.5, 0.58], ...arc(0.31, 0.31, 0.31, 0.31, 20, -340, 16)]] },
    '!': { w: 0, s: [[[0, 0], [0, 0.62]], [[0, 0.98], [0, 1]]] }, '?': { w: 0.5, s: [[...arc(0.25, 0.25, 0.25, 0.25, 190, 410, 9), [0.25, 0.68]], [[0.25, 0.98], [0.25, 1]]] }, '.': { w: 0, s: [[[0, 0.98], [0, 1]]] }, ',': { w: 0.08, s: [[[0.08, 0.95], [0, 1.12]]] }, "'": { w: 0.06, s: [[[0.08, 0], [0, 0.2]]] }, '-': { w: 0.34, s: [[[0, 0.52], [0.34, 0.52]]] }, ':': { w: 0, s: [[[0, 0.35], [0, 0.37]], [[0, 0.88], [0, 0.9]]] }, '/': { w: 0.4, s: [[[0, 1.05], [0.4, -0.05]]] }, '×': { w: 0.4, s: [[[0, 0.4], [0.4, 0.85]], [[0.4, 0.4], [0, 0.85]]] }, '%': { w: 0.7, s: [[[0.05, 1], [0.65, 0]], arc(0.13, 0.17, 0.12, 0.16, 0, 360, 10), arc(0.57, 0.83, 0.12, 0.16, 0, 360, 10)] }, '&': { w: 0.7, s: [[[0.7, 1], [0.14, 0.33], ...arc(0.3, 0.2, 0.17, 0.2, 160, 380, 8), [0.05, 0.62], ...arc(0.27, 0.77, 0.26, 0.23, 190, 50, 8), [0.66, 0.56]]] },
    'º': { w: 0.3, s: [arc(0.15, 0.16, 0.15, 0.16, 0, 360, 12), [[0, 0.52], [0.3, 0.52]]] }, 'ª': { w: 0.3, s: [arc(0.14, 0.18, 0.13, 0.14, 0, 360, 12), [[0.29, 0.02], [0.29, 0.34]], [[0, 0.52], [0.3, 0.52]]] },
  };
  const BM = { '\u0301': [[[0.02, -0.2], [0.16, -0.36]]], '\u0300': [[[-0.02, -0.2], [-0.16, -0.36]]], '\u0302': [[[-0.16, -0.18], [0, -0.34], [0.16, -0.18]]], '\u0303': [[[-0.2, -0.2], [-0.08, -0.32], [0.08, -0.2], [0.2, -0.32]]], '\u0327': [[[0, 1.02], [0.05, 1.16], [-0.1, 1.24]]] };
  /* KA.big('TEXTO', o) => Bmp. o = {
       h: altura da maiúscula em px, th: espessura do traço (fração de h, padrão 0.2), gap: espaço entre letras,
       fill: lista de cores de cima p/ baixo (pontilhadas), top: cor do brilho superior, low: sombra interna inferior,
       line: cor do contorno, lw: espessura do contorno, ext: lista de cores da extrusão 3D (para baixo/direita), extDx,
       wob: tremido manual (0..1), slant: inclinação, fat: engrossa embaixo (0..1), glyphs: letras próprias, seed } */
  KA.big = function (str, o = {}) {
    const h = o.h || 24, th = (o.th === undefined ? 0.2 : o.th) * h, r = th / 2, gap = (o.gap === undefined ? 0.13 : o.gap) * h, lw = o.lw === undefined ? 1 : o.lw, ext = o.ext || [], edx = o.extDx === undefined ? 1 : o.extDx, rnd = U.rng(o.seed || 7), GL = Object.assign({}, S, o.glyphs || {});
    const segs = []; let x = 0, top = 0, bot = 1;
    for (const ch0 of o.keepCase ? str : str.toUpperCase()) {
      if (ch0 === ' ') { x += h * 0.42; continue; }
      let ch = ch0, marks = ''; if (!GL[ch]) { const d = ch.normalize('NFD'); ch = d[0]; marks = d.slice(1); }
      const q = GL[ch] || GL['?'], wb = o.wob || 0, a = (rnd() - 0.5) * 0.16 * wb, dy = (rnd() - 0.5) * 0.12 * wb, w = q.w * h;
      const tr = ([px, py]) => { const X = (px - q.w / 2) * h, Y = (py - 0.5 + dy) * h, c = Math.cos(a), s = Math.sin(a); return [x + r + w / 2 + X * c - Y * s + (o.slant ? (0.5 - py) * h * o.slant : 0), h * 0.5 + X * s + Y * c]; };
      for (const st of q.s) for (let i = 0; i + 1 < st.length; i++) segs.push([tr(st[i]), tr(st[i + 1]), st[i][1], st[i + 1][1], q.r || 1]);
      for (const m of marks) for (const st of BM[m] || []) { for (let i = 0; i + 1 < st.length; i++) segs.push([tr([st[i][0] + q.w / 2, st[i][1]]), tr([st[i + 1][0] + q.w / 2, st[i + 1][1]]), 0, 0, 0.85]); if (st[0][1] < 0) top = Math.min(top, -0.42); else bot = Math.max(bot, 1.28); }
      x += w + th + gap;
    }
    const pad = lw + 2 + Math.ceil(r * (1 + (o.fat || 0))), sl = o.slant ? Math.ceil(h * Math.abs(o.slant) * 0.6) : 0, bw = Math.ceil(x - gap + pad * 2 + sl * 2 + ext.length * Math.abs(edx)), y0 = Math.ceil(-top * h) + pad, bh = Math.ceil(h * bot) + y0 + pad + ext.length + 2, m = new Float32Array(bw * bh).fill(99);
    for (const [a, b, ya, yb, k] of segs) { // campo de distância até os traços
      const ax = a[0] + pad + sl, ay = a[1] + y0, bx = b[0] + pad + sl, by = b[1] + y0, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-6, R = r * (1 + (o.fat || 0)) + 3;
      for (let y = Math.max(0, Math.floor(Math.min(ay, by) - R)); y <= Math.min(bh - 1, Math.max(ay, by) + R); y++) for (let X = Math.max(0, Math.floor(Math.min(ax, bx) - R)); X <= Math.min(bw - 1, Math.max(ax, bx) + R); X++) { const t = U.clamp01(((X + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / L2), d = Math.hypot(X + 0.5 - ax - dx * t, y + 0.5 - ay - dy * t) - r * k * (1 + (o.fat || 0) * (ya + (yb - ya) * t - 0.4)); const i = y * bw + X; if (d < m[i]) m[i] = d; }
    }
    const on = (X, y) => X >= 0 && y >= 0 && X < bw && y < bh && m[y * bw + X] <= 0, fill = (o.fill || ['#fff1a8', '#ffd23e', '#ffa01e', '#f26a1c']).map(C.of), n = fill.length, face = new Bmp(bw, bh), out = new Bmp(bw, bh);
    const tc = o.top === undefined ? C.of('#fffbe0') : o.top && C.of(o.top), lc = o.low && C.of(o.low);
    for (let y = 0; y < bh; y++) for (let X = 0; X < bw; X++) { if (!on(X, y)) continue; const t = U.clamp((y - y0) / h, 0, 0.999) * (n - 1), i = Math.floor(t), fr = U.clamp01((t - i - 0.3) / 0.4); let c = D.on(X, y, fr) ? fill[Math.min(n - 1, i + 1)] : fill[i]; if (tc && !on(X, y - 1)) c = tc; else if (tc && !on(X - 1, y - 1) && D.chk(X, y)) c = tc; else if (lc && !on(X, y + 1)) c = lc; else if (lc && !on(X + 1, y + 1) && D.chk(X, y)) c = lc; face.px[y * bw + X] = c; }
    for (let k = ext.length; k >= 1; k--) { const c = C.of(ext[k - 1]); for (let y = 0; y < bh; y++) for (let X = 0; X < bw; X++) if (on(X, y)) out.set(X + k * edx, y + k, c); }
    out.paste(face); const lc2 = o.line === null ? 0 : C.of(o.line || KA.PAL.out); if (lc2) for (let i = 0; i < lw; i++) out.outline(lc2, { diag: i % 2 === 1 || lw === 1 }); if (o.line2) out.outline(o.line2, { diag: true });
    out.center(); return out;
  };
  KA.bigGlyphs = S; KA.bigArc = arc;
})(typeof window !== 'undefined' ? window : globalThis);
