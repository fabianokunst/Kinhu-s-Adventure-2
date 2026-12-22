'use strict';
/* =========================================================
   Arte da abertura e das cenas: bairro em Mode 7, casas 3D,
   quarto do Kinhu, envelope, carta, planeta, logotipo.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, PAL = KA.PAL, Bmp = KA.Bmp, mat = KA.mat, A = KA.art, W = KA.W, H = KA.H;

  /* ---------- bairro visto de cima (1024x1024, emenda dos quatro lados) ----------
     quarteirões de 256 com ruas de 40; lotes 48x54. A mesma tabela serve para pôr as casas em pé */
  const Q = 256, RUA = 40, lots = [];
  (function () { const r = U.rng(77); for (let by = 0; by < 4; by++) for (let bx = 0; bx < 4; bx++) { const x0 = bx * Q + RUA, y0 = by * Q + RUA, park = (bx === 1 && by === 0) || (bx === 3 && by === 2), field = bx === 0 && by === 3; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) lots.push({ x: x0 + i * 54, y: y0 + j * 54, w: 54, h: 54, kind: park ? 'park' : field ? 'field' : r() < 0.14 ? 'pool' : 'house', type: r.int(4), rot: j < 1 ? 2 : j > 2 ? 0 : i < 2 ? 3 : 1, seed: r.int(9999), bx, by, i, j }); } })();
  const casaK = lots.find(l => l.bx === 2 && l.by === 2 && l.i === 1 && l.j === 3); casaK.kind = 'kinhu'; casaK.rot = 0;
  KA.bairro = { lots, casa: { x: casaK.x + 27, y: casaK.y + 24 }, RUA, Q };
  function asfalto(b, x, y, w, h) { b.rect(x, y, w, h, (i, j) => D.pick(PAL.asphalt, 0.36 + U.noise(i / 5, j / 5, 3) * 0.2 + U.hash2(i, j, 5) * 0.1, i, j, 0.6)); }
  A.def('bairro:mapa', () => {
    const b = new Bmp(1024, 1024), gr = PAL.grass, r = U.rng(5), sw = C.list(['#8a8a9c', '#a4a4b4', '#bcbcca', '#d4d4de']);
    b.rect(0, 0, 1024, 1024, (x, y) => D.pick(gr, 0.42 + (U.fbm(x / 64, y / 64, 3, 2, 16) - 0.5) * 0.9, x, y, 1));
    for (let k = 0; k < 4; k++) { asfalto(b, 0, k * Q, 1024, RUA); asfalto(b, k * Q, 0, RUA, 1024); }
    for (let k = 0; k < 4; k++) for (let i = 0; i < 1024; i++) { const off = U.mod(i, Q); if (off > RUA + 2) { for (const e of [0, 1, 2, 3]) { const c = sw[e === 0 ? 3 : (i % 12 === 0 ? 0 : 1 + (e & 1))]; b.set(i, k * Q - 1 + e - 3 < 0 ? 1024 + k * Q - 4 + e : k * Q - 4 + e, c); b.set(i, k * Q + RUA + 3 - e, c); b.set(k * Q - 4 + e < 0 ? 1024 + k * Q - 4 + e : k * Q - 4 + e, i, c); b.set(k * Q + RUA + 3 - e, i, c); } if ((i >> 3) % 2 === 0) { b.rect(i, k * Q + RUA / 2 - 1, 1, 2, '#f0c850'); b.rect(k * Q + RUA / 2 - 1, i, 2, 1, '#f0c850'); } } } // calçada e faixa
    for (let k = 0; k < 4; k++) for (let l = 0; l < 4; l++) for (let s = 0; s < 5; s++) { b.rect(k * Q + 5 + s * 7, l * Q + RUA + 5, 4, 10, '#e8e8f0'); b.rect(k * Q + 5 + s * 7, l * Q + Q - 15, 4, 10, '#e8e8f0'); } // faixa de pedestre
    const tree = (x, y, q) => { b.ellipse(x + 3, y + 3, q, q, (nx, ny, i, j) => C.mix(b.get(i, j) || '#1c3a30', '#12233a', 0.45)); b.ball(x, y, q, q, r.chance(0.8) ? PAL.leaf : ['#7a3a5a', '#b85a80', '#e88ab0', '#ffc0d8']); };
    for (const L of lots) {
      const cx = L.x + 27, cy = L.y + 27, q = U.rng(L.seed + 1);
      if (L.kind === 'park') { if (L.i === 0 && L.j === 0) { const px = L.x + 108, py = L.y + 108; b.ellipse(px, py, 100, 100, (nx, ny, i, j) => (nx * nx + ny * ny > 0.86 ? D.pick(sw, 0.7, i, j) : null)); for (let a = 0; a < 4; a++) b.line(px, py, px + Math.cos(a * 1.571 + 0.78) * 104, py + Math.sin(a * 1.571 + 0.78) * 104, sw[2], 9); b.ball(px, py, 26, 26, sw); b.ellipse(px, py, 20, 20, (nx, ny, i, j) => D.pick(C.list(['#2a6ab8', '#4a9ae0', '#8ad0ff', '#e0f8ff']), 0.5 + 0.4 * Math.sin((nx * nx + ny * ny) * 16), i, j)); } for (let k = 0; k < 5; k++) tree(L.x + q.range(4, 50), L.y + q.range(4, 50), q.range(5, 9)); continue; }
      if (L.kind === 'field') { if (L.i === 0 && L.j === 0) { b.rect(L.x + 6, L.y + 40, 204, 134, (x, y) => D.pick(gr, (Math.floor((x - L.x) / 17) & 1 ? 0.62 : 0.5), x, y, 0.4)); b.frame(L.x + 12, L.y + 46, 192, 122, '#f4f8ff'); b.rect(L.x + 107, L.y + 46, 1, 122, '#f4f8ff'); b.ring(L.x + 108, L.y + 107, 20, 1.4, '#f4f8ff'); b.frame(L.x + 12, L.y + 82, 28, 50, '#f4f8ff'); b.frame(L.x + 176, L.y + 82, 28, 50, '#f4f8ff'); } continue; }
      b.rect(L.x, L.y, 54, 54, (x, y) => D.pick(gr, 0.5 + (U.noise(x / 9, y / 9, L.seed) - 0.5) * 0.6, x, y, 0.8)); b.frame(L.x, L.y, 54, 54, C.mix(PAL.wood[2], PAL.grass[1], 0.4));
      const ex = [0, 1, 0, -1][L.rot], ey = [1, 0, -1, 0][L.rot]; b.line(cx, cy, cx + ex * 30, cy + ey * 30, sw[1], 7); // entrada
      if (L.kind === 'pool') { b.roundRect(L.x + 10, L.y + 12, 34, 22, 8, sw[2]); b.roundRect(L.x + 12, L.y + 14, 30, 18, 7, (x, y) => D.pick(C.list(['#2a8ad0', '#4ab4f0', '#90e0ff', '#ffffff']), 0.4 + 0.3 * Math.sin(x * 0.7 + Math.sin(y * 0.9) * 2), x, y)); }
      { const hw = L.rot & 1 ? 14 : 19, hh = L.rot & 1 ? 19 : 14; b.poly([[cx - hw, cy - hh], [cx + hw, cy - hh], [cx + hw + 9, cy - hh + 9], [cx + hw + 9, cy + hh + 9], [cx - hw + 9, cy + hh + 9], [cx - hw, cy + hh]], (i, j) => C.mix(b.get(i, j), '#12233a', D.chk(i, j) ? 0.5 : 0.42)); } // sombra da casa
      for (let k = 0; k < 2; k++) tree(L.x + (k ? 47 : 7), L.y + q.range(6, 48), q.range(4, 6));
    }
    b.opaque = true; return KA.gfx.tex(b);
  });
  // o mesmo mapa com os telhados pintados (para a câmera olhando reto de cima)
  A.def('bairro:topo', () => {
    const b = A.get('bairro:mapa').src.clone(); b.opaque = true;
    for (const L of lots) if (L.kind === 'house' || L.kind === 'pool' || L.kind === 'kinhu') {
      const cx = L.x + 27, cy = L.y + (L.kind === 'pool' ? 40 : 27), v = L.rot & 1, hw = v ? 14 : 20, hh = v ? 20 : L.kind === 'pool' ? 10 : 14, R = C.ramp(L.kind === 'kinhu' ? '#f07028' : telhas[L.type], 5);
      b.rect(cx - hw - 1, cy - hh - 1, hw * 2 + 2, hh * 2 + 2, PAL.out); b.rect(cx - hw, cy - hh, hw * 2, hh * 2, (x, y) => { const q = v ? x - cx : y - cy, k = Math.abs(q); return k < 1 ? R[4] : D.pick(R, (q < 0 ? 0.72 : 0.36) - (Math.floor(k / 2) & 1 ? 0.1 : 0), x, y, 0.5); }); b.rect(cx + hw - 8, cy - 3, 4, 4, PAL.brick[1]);
      if (L.kind === 'kinhu') b.ball(cx - 9, cy + 4, 4, 4, PAL.white);
    }
    return b;
  });

  /* ---------- casas em 3D (16 rotações) ---------- */
  const paredes = ['#f0e0c0', '#f4b890', '#a8d0e8', '#f0d070'], telhas = ['#c84a30', '#a83a40', '#5a6a9a', '#d8783a'], portas = ['#4a7a50', '#7a4020', '#c04040', '#3a5a9a'];
  function casa(m, k, esp) {
    const w = mat(paredes[k], { dither: 0.4, n: 5 }), t = mat(telhas[k], { dither: 0.6, n: 5 }), T2 = mat(C.dark(telhas[k], 0.28), { dither: 0.4 }), j = mat(['#2a4a7a', '#4a8ac8', '#a8e0ff', '#ffffff'], { gloss: 0.4 }), jl = mat(['#c87a10', '#ffc040', '#fff0a0'], { amb: 0.5 }), wh = mat(PAL.white), pt = mat(portas[k]);
    m.box(0, 8, 0, 34, 16, 26, { all: w, front: w }, { paint: null }); m.part();
    const tel = (x, y, z) => (Math.floor(y * 1.1) & 1 ? T2 : null); // telhado de duas águas
    m.quad([-19, 15, 15], [19, 15, 15], [19, 26, 0], [-19, 26, 0], t, { paint: tel }); m.quad([19, 15, -15], [-19, 15, -15], [-19, 26, 0], [19, 26, 0], t, { paint: tel }); m.part();
    m.tri([-17, 16, 13], [-17, 25.4, 0], [-17, 16, -13], w, { two: true }); m.tri([17, 16, 13], [17, 16, -13], [17, 25.4, 0], w, { two: true });
    m.part(); m.box(-6, 6, 13.4, 7, 12, 1, pt); m.part(); m.box(6.5, 9, 13.4, 9, 7, 1, esp ? jl : j); m.box(6.5, 9, 13.8, 1, 7, 0.6, wh); m.box(6.5, 5, 14, 11, 1, 1.4, wh); m.part(); m.box(17.3, 9, 0, 0.8, 6, 8, j); m.box(-17.3, 9, 0, 0.8, 6, 8, j); m.box(0, 9, -13.4, 9, 7, 1, j);
    m.part(); m.box(11, 26, -5, 4.4, 9, 4.4, mat(PAL.brick));
    if (esp) { m.part(); m.limb(-10, 24, 5, -10, 30, 5, 0.7, 0.7, mat(PAL.metal)); m.ball(-10, 31, 6.4, [4.6, 4.6, 1.6], mat(PAL.white, { gloss: 0.3 })); m.part(); m.box(-15, 4, 24, 1, 8, 1, mat(PAL.wood)); m.box(-15, 9, 24, 5, 3.4, 3.4, mat('#e23040')); }
  }
  for (let k = 0; k < 4; k++) A.def('bairro:casa' + k, () => KA.turn(m => casa(m, k), 16, { w: 60, h: 52, ox: 30, oy: 42, s: 1, pitch: 24 }));
  A.def('bairro:casaK', () => KA.turn(m => casa(m, 1, true), 16, { w: 60, h: 56, ox: 30, oy: 46, s: 1, pitch: 24 }));
  A.def('bairro:casaKG', () => KA.photo(m => casa(m, 1, true), { w: 190, h: 150, ox: 95, oy: 132, s: 3.8, pitch: 10, yaw: 0 }));
  A.def('bairro:arvore', () => [0, 1, 2].map(k => KA.photo(m => { const r = U.rng(k + 3); m.limb(0, 0, 0, 0, 12, 0, 2.2, 1.6, mat(PAL.wood)); m.part(); const L = mat(k === 2 ? ['#8a3a5a', '#c85a8a', '#f08ab4', '#ffc8dc'] : PAL.leaf, { dither: 1 }); const id = m.pid; m.ball(0, 19, 0, 8.5, L, { id }); for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(); m.ball(Math.cos(a) * 5.6, 17 + r() * 6, Math.sin(a) * 5.6, 4.4 + r() * 2, L, { id }); } }, { w: 34, h: 38, ox: 17, oy: 33, s: 1, pitch: 18 })));
  A.def('bairro:poste', () => KA.photo(m => { const w = mat(PAL.wood); m.limb(0, 0, 0, 0, 34, 0, 1.1, 0.9, w); m.part(); m.box(0, 31, 0, 13, 1.2, 1.2, w); m.box(0, 27, 0, 10, 1.2, 1.2, w); for (const x of [-5, 0, 5]) m.ball(x, 32.4, 0, 0.9, mat(PAL.white)); }, { w: 18, h: 42, ox: 9, oy: 39, s: 1, pitch: 12 }));

  /* ---------- quarto-escritório do Kinhu (cenário da abertura) ----------
     maior que a tela (480x270) para a câmera poder passear e dar zoom */
  A.def('quarto:fundo', () => {
    const b = new Bmp(480, 270), wall = C.list(['#3a4a78', '#4e6496', '#6a84b4', '#8aa6cc', '#aec6e0']), fl = PAL.wood;
    b.rect(0, 0, 480, 186, (x, y) => { const s = Math.floor(x / 12) & 1 ? 0.04 : 0; const d = Math.hypot((x - 330) / 300, (y - 70) / 190); return D.pick(wall, 0.92 - d * 0.62 + s, x, y, 1); });
    for (let x = 6; x < 480; x += 24) for (let y = 10; y < 176; y += 22) { const X = x + ((y / 22) & 1 ? 12 : 0); b.set(X, y, wall[4]); b.set(X - 1, y + 1, wall[3]); b.set(X + 1, y + 1, wall[3]); b.set(X, y + 2, wall[2]); } // papel de parede
    b.rect(0, 178, 480, 8, (x, y) => D.pick(PAL.white, 0.7 - (y - 178) * 0.09, x, y)); b.rect(0, 186, 480, 2, '#2a2030');
    b.rect(0, 188, 480, 82, (x, y) => { const p = (y - 186) / 84, px = (x - 240) / (0.6 + p) + 240, t = Math.floor(px / 30), l = U.mod(px, 30) < 1.2; return l ? fl[0] : D.pick(fl, 0.42 + U.hash2(t, Math.floor((y + t * 37) / 40), 2) * 0.22 + U.noise(px / 4, y / 1.5 + t * 9, 4) * 0.16 - Math.abs(x - 300) / 1600, x, y, 0.8); });
    // tapete
    b.poly([[196, 212], [400, 212], [432, 258], [164, 258]], (x, y) => { const p = (y - 212) / 46, k = Math.floor((x - 300) / (14 + p * 4) + 40) + Math.floor(p * 4), c = k & 1 ? C.list(['#8a2a3a', '#c04858', '#e87878']) : C.list(['#a86a28', '#e0a848', '#f8d888']); return D.pick(c, 0.55, x, y, 0.6); });
    return b;
  });
  // janela com o nascer do sol (o céu é animado por fora: a abertura é transparente)
  A.def('quarto:janela', () => { const b = new Bmp(104, 98), w = PAL.white; b.bevel(0, 0, 104, 90, w); b.bevel(5, 5, 94, 80, w, { base: 2 }); for (const [x, y] of [[8, 8], [54, 8], [8, 48], [54, 48]]) { b.frame(x - 1, y - 1, 44, 36, w[0]); for (let j = 0; j < 34; j++) for (let i = 0; i < 42; i++) b.px[(y + j) * 104 + x + i] = 0; } b.bevel(-2, 88, 108, 8, w); return b; });
  A.def('quarto:vista', () => { const b = new Bmp(200, 90); b.gradV(0, 0, 200, 90, ['#3a6ed8', '#6aa0f4', '#a8d0ff', '#ffeccc', '#ffdca0']); const r = U.rng(4); // manhã clara: são 08:50
    b.ellipse(96, 26, 19, 19, '#bcdcff'); b.ellipse(96, 26, 14, 14, '#e4f2ff'); b.ball(96, 26, 10, 10, C.list(['#ffe070', '#fff4b0', '#ffffff']), { amb: 0.75 }); for (const [x, y, s] of [[44, 22, 1], [128, 40, 0.8], [70, 48, 0.7], [160, 18, 1]]) for (const [u, v, a, q] of [[0, 0, 12, 5], [-8, 2, 8, 4], [9, 2, 9, 4], [2, -4, 7, 5]]) b.ellipse(x + u * s, y + v * s, a * s, q * s, (nx, ny, i, j) => D.pick(C.list(['#b8d4f8', '#e8f2ff', '#ffffff']), 0.7 - ny * 0.45, i, j));
    for (let i = 0; i < 26; i++) { const x = r.int(200), h = 12 + r.int(26), c = C.mix('#5a6cb0', '#a8b4e0', r() * 0.7); b.rect(x, 90 - h, 12, h, c); b.rect(x, 90 - h, 3, h, C.mix(c, '#ffffff', 0.35)); b.rect(x, 90 - h, 12, 1, C.mix(c, '#ffffff', 0.5)); for (let k = 0; k < 6; k++) if (r() < 0.6) b.rect(x + 4 + (k & 1) * 4, 90 - h + 4 + (k >> 1) * 6, 2, 3, C.mix(c, '#2a3a7a', 0.45)); } return b; });

  // mesa com notebook, caneca, luminária
  const WD = mat(PAL.wood, { dither: 0.6 }), MT = mat(PAL.metal, { gloss: 0.4 }), BK = mat(['#12121c', '#222232', '#3a3a50', '#5a5a74'], { gloss: 0.2 });
  A.def('quarto:mesa', () => KA.photo(m => { m.box(0, 26, 0, 74, 3.4, 26, WD); m.part(); for (const [x, z] of [[-33, 9], [33, 9], [-33, -9], [33, -9]]) m.box(x, 12.4, z, 3.6, 25, 3.6, WD); m.part(); m.box(24, 17, 2, 18, 14, 20, WD); m.part(); m.box(24, 20, 12.6, 5, 1.2, 1, MT); m.box(24, 14, 12.6, 5, 1.2, 1, MT); }, { w: 210, h: 100, ox: 105, oy: 88, s: 2.5, pitch: 12, yaw: -8 }));
  A.def('quarto:note', () => [0, 1].map(k => KA.photo(m => { const S = mat(k ? ['#7a0c18', '#ff5040', '#ffd0a0'] : ['#1a4a8a', '#58b0f0', '#e0f8ff'], { amb: 0.45, noLine: true }); m.box(0, 0.7, 0, 17, 1.4, 12, MT); m.part(); m.push().tr(0, 1.2, -6).rx(-16); m.box(0, 6, 0, 17, 12, 1, { all: MT, front: BK }); m.part(); m.box(0, 6.2, 0.7, 15, 10, 0.4, S); m.pop(); }, { w: 60, h: 52, ox: 30, oy: 42, s: 2.5, pitch: 14, yaw: -52 })));
  A.def('quarto:cadeira', () => KA.photo(m => { const G = mat(['#2a1a3a', '#4a2e66', '#7450a0', '#a888d0'], { dither: 0.5 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * U.TAU + 0.3; m.limb(0, 3, 0, Math.cos(a) * 9, 1.8, Math.sin(a) * 9, 1.2, 0.9, BK, { id: m.pid }); m.ball(Math.cos(a) * 9, 1.2, Math.sin(a) * 9, 1.3, BK, { id: m.pid }); } m.part(); m.limb(0, 3, 0, 0, 13, 0, 1.3, 1.3, MT); m.part(); m.ball(0, 14.6, 0, [9.4, 2.4, 9], G); m.part(); m.limb(-9, 16, -7, -11, 34, -9.5, 2.2, 3.2, G); m.ball(-1, 26, -9.6, [8.6, 11, 2.6], G); }, { w: 90, h: 110, ox: 45, oy: 102, s: 2.5, pitch: 8, yaw: 62 }));
  A.def('quarto:estante', () => { const b = new Bmp(92, 118), r = U.rng(12); b.bevel(0, 0, 92, 118, PAL.wood); for (let j = 0; j < 4; j++) { b.rect(4, 4 + j * 28, 84, 24, (x, y) => D.pick(PAL.wood, 0.05 + (y - 4 - j * 28) * 0.012, x, y)); let x = 6; while (x < 82) { if (r() < 0.2) { x += 8; continue; } const w = 4 + r.int(4), h = 14 + r.int(8), c = C.ramp(r.pick(['#d04848', '#4888d0', '#48a868', '#e0a840', '#8858b8', '#e8e0d0']), 4); b.bevel(x, 28 + j * 28 - h, w, h, c); if (w > 5) b.rect(x + 2, 32 + j * 28 - h, w - 4, 2, c[3]); x += w; } b.rect(4, 28 + j * 28, 84, 1, PAL.wood[0]); } return b.outline(); });
  A.def('quarto:planta', () => KA.photo(m => { const V = mat(['#7a2a1a', '#b84a2a', '#e07a48', '#f8b080']); m.limb(0, 3, 0, 0, 9, 0, 4.4, 6, V); m.part(); const L = mat(PAL.leaf, { dither: 0.7 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 5 + (i % 3) * 3; m.part(); m.limb(0, 10, 0, Math.cos(a) * q, 20 + (i % 4) * 4, Math.sin(a) * q, 0.7, 0.6, L); m.ball(Math.cos(a) * q * 1.2, 21 + (i % 4) * 4, Math.sin(a) * q * 1.2, [3.6, 5.4, 2.2], L); } }, { w: 90, h: 100, ox: 45, oy: 92, s: 2.4, pitch: 6 }));
  A.def('quarto:cama', () => KA.photo(m => { const Lc = mat(['#8a2a3a', '#c84a58', '#f08078', '#ffc0a8'], { dither: 0.6 }), T = mat(PAL.white); m.box(0, 6, 0, 54, 8, 30, WD); m.part(); m.box(0, 12, 0, 54, 6, 30, T); m.part(); m.ball(6, 14, 1, [24, 5.4, 16], Lc); m.part(); m.ball(-19, 17, 0, [7, 4, 11], T); m.part(); m.box(-28, 15, 0, 3, 28, 32, WD); }, { w: 170, h: 100, ox: 85, oy: 84, s: 2.5, pitch: 12, yaw: 18 }));
  // caixas de pizza, meias, contas: a bagunça de três anos
  A.def('quarto:bagunca', () => KA.photo(m => { const P = mat(['#a8783c', '#d8a860', '#f4d498', '#fff0c8']); for (let i = 0; i < 5; i++) { m.part(); m.push().tr(0, 1.2 + i * 2.2, 0).ry(i * 17); m.box(0, 0, 0, 20, 1.9, 20, P); m.pop(); } m.part(); m.ball(4, 13, 2, [3.4, 2.2, 3], mat('#58a0d0')); }, { w: 80, h: 60, ox: 40, oy: 48, s: 2.4, pitch: 22, yaw: 20 }));

  /* ---------- e-mail ---------- */
  A.def('mail:env', () => { const b = new Bmp(120, 84), P = C.list(['#a8b4d8', '#ccd8f0', '#e8f0ff', '#ffffff']); b.roundRect(0, 0, 120, 84, 5, (x, y) => D.pick(P, 0.9 - y / 200, x, y)); b.poly([[0, 82], [48, 40], [72, 40], [120, 82], [120, 84], [0, 84]], (x, y) => D.pick(P, 0.55, x, y)); b.line(1, 82, 49, 40, P[0]); b.line(118, 82, 71, 40, P[0]); b.poly([[0, 1], [60, 52], [120, 1]], (x, y) => D.pick(P, 1 - y / 80, x, y)); b.line(1, 2, 60, 51, P[0], 2); b.line(118, 2, 60, 51, P[0], 2); b.ball(60, 48, 11, 11, C.list(['#7a0c18', '#c01c2c', '#f04848', '#ffa090'])); b.text('!', 60, 44, '#ffffff', { align: 'center' }); b.outline(); b.outline('#ffffff', { diag: true }); return b.pad(1).center(); });
  A.def('mail:selo', () => { const T = 196, b = new Bmp(T, 46), c = '#d01828'; b.roundRect(0, 0, T, 46, 6, c); for (let y = 3; y < 43; y++) for (let x = 3; x < T - 3; x++) b.px[y * T + x] = 0; b.roundRect(5, 5, T - 10, 36, 4, c); for (let y = 7; y < 39; y++) for (let x = 7; x < T - 7; x++) b.px[y * T + x] = 0; const t = KA.big('100% PRESENCIAL', { h: 13, th: 0.24, fill: [c, c], top: c, line: null, gap: 0.16 }); b.paste(t, T / 2 - t.w / 2, 23 - t.h / 2); const r = U.rng(3); for (let i = 0; i < 1100; i++) { const x = r.int(T), y = r.int(46); if (U.noise(x / 9, y / 9, 8) > 0.55) b.px[y * T + x] = 0; } return b.center(); });

  /* ---------- espaço ---------- */
  A.def('esp:terra', () => { const n = 12, R = 46, out = []; const land = (lon, la) => { const x = Math.cos(la) * Math.cos(lon), y = Math.cos(la) * Math.sin(lon), z = Math.sin(la); return U.fbm(x * 1.7 + 9, (y + z * 1.6) * 1.7 + 9, 4, 11); }; const oc = C.list(['#0a1a5a', '#1a4aa8', '#3a86e0', '#8ad0ff']), ld = C.list(['#1c4a24', '#3a8a34', '#84c04c', '#e0e890']), cl = C.list(['#9ab0e0', '#e0ecff', '#ffffff']);
    for (let i = 0; i < n; i++) { const b = new Bmp(R * 2 + 6, R * 2 + 6), rot = (i / n) * U.TAU; b.ellipse(R + 3, R + 3, R, R, (nx, ny, x, y) => { const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), l = 0.28 + 0.75 * Math.max(0, -nx * 0.5 - ny * 0.55 + nz * 0.6), lon = Math.atan2(nx, nz) + rot, la = Math.asin(U.clamp(-ny, -1, 1)); const cv = U.fbm(Math.cos(lon) * 2.4 + 20, Math.sin(lon) * 2.4 + la * 3 + 20, 4, 21); if (Math.abs(la) > 1.25 || cv > 0.6) return D.pick(cl, l, x, y); return D.pick(land(lon, la) > 0.53 ? ld : oc, l, x, y); }); b.outline('#8ad0ff'); b.outline('#2a5ac0', { diag: true }); out.push(b.center()); } return out; });
  A.def('esp:ceu', () => { const b = new Bmp(512, 512), r = U.rng(31); b.rect(0, 0, 512, 512, (x, y) => { const n = U.fbm(x / 128, y / 128, 4, 3, 4); return D.pick(C.list(['#04041a', '#0a0a30', '#1c1450', '#3a2070', '#6a2f88']), (n - 0.34) * 1.7, x, y, 1); }); for (let i = 0; i < 620; i++) { const x = r.int(512), y = r.int(512), q = r(); b.set(x, y, q < 0.6 ? '#8a90c8' : q < 0.9 ? '#e0e8ff' : '#fff0c0'); if (q > 0.96) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.set(x + a, y + c, '#9ab0ff'); } b.opaque = true; return b; });
  A.def('esp:ovni', () => [0, 1].map(k => KA.photo(m => { m.ball(0, 2.6, 0, [5, 4.6, 5], mat(['#1a5a4a', '#38b090', '#a0ffe0', '#ffffff'], { gloss: 0.5 })); m.part(); m.ball(0, 0, 0, [13, 2.8, 13], MT); for (let i = 0; i < 6; i++) m.ball(Math.cos(i * 1.05 + k * 0.5) * 10.4, -0.8, Math.sin(i * 1.05 + k * 0.5) * 10.4, 1.4, mat(i % 2 ? ['#ff5040', '#ffd0a0'] : ['#ffd040', '#fffbd0'], { amb: 0.5 })); m.part(); m.ball(0, 3.4, 1.6, [2.6, 2.6, 2.2], mat(['#3a7a28', '#70c040', '#b8f078'])); for (const s of [-1, 1]) m.ball(s * 1.2, 3.8, 3.6, 0.85, KA.human.M.pupil); }, { w: 34, h: 24, ox: 17, oy: 13, s: 1.1, pitch: 14 })));

  /* ---------- logotipo ---------- */
  const EXT = ['#c04a14', '#9a3410', '#74220c', '#4e140a'];
  const ar = KA.bigArc, MINI = {
    i: { w: 0, s: [[[0, 0.44], [0, 1]], [[0, 0.1], [0, 0.12]]] }, n: { w: 0.5, s: [[[0, 0.42], [0, 1]], [[0, 0.7], ...ar(0.25, 0.68, 0.25, 0.27, 180, 360, 10), [0.5, 1]]] }, h: { w: 0.5, s: [[[0, -0.04], [0, 1]], [[0, 0.7], ...ar(0.25, 0.68, 0.25, 0.27, 180, 360, 10), [0.5, 1]]] },
    u: { w: 0.5, s: [[[0, 0.42], [0, 0.72], ...ar(0.25, 0.73, 0.25, 0.27, 180, 0, 10), [0.5, 0.42]], [[0.5, 0.42], [0.5, 1]]] }, s: { w: 0.42, s: [[...ar(0.21, 0.56, 0.2, 0.15, -30, -190, 7), ...ar(0.21, 0.86, 0.21, 0.15, -80, 150, 8)]] },
  };
  A.def('logo:kinhus', () => KA.big("Kinhu's", { h: 54, th: 0.25, wob: 0.55, fat: 0.2, lw: 2, keepCase: true, glyphs: MINI, gap: 0.1, ext: EXT, fill: ['#fff6b8', '#ffe04a', '#ffbf30', '#ff9a24', '#f46a18'], seed: 21 }));
  A.def('logo:adventure', () => KA.big('ADVENTURE', { h: 24, th: 0.27, wob: 0.55, fat: 0.1, lw: 1, gap: 0.16, fill: ['#ffffff', '#c8e4ff', '#78b4f8', '#3a78e0'], line: '#00153b', line2: '#ffffff', ext: ['#0a2a5e', '#00153b'], seed: 9 }));
  A.def('logo:2', () => KA.big('2', { h: 74, th: 0.29, fat: 0.2, lw: 2, ext: ['#8a1020', '#6a0c1a', '#4a0812', '#30050c'], fill: ['#ffd0a0', '#ff7a50', '#ee3040', '#b81838'], top: '#fff0d8', seed: 3 }));
  A.def('logo:sub', () => { const t = KA.big('DE VOLTA AO PRESENCIAL', { h: 11, th: 0.23, fill: ['#ffffff', '#ffe8e0'], top: null, line: null, gap: 0.2 }), b = new Bmp(t.w + 18, 24); b.roundRect(0, 0, b.w, 24, 3, '#7a0c18'); b.roundRect(1, 1, b.w - 2, 21, 3, (x, y) => D.pick(C.list(['#a81424', '#d82434', '#f04848']), 0.9 - y / 24, x, y)); b.frame(4, 4, b.w - 8, 15, '#ffd0c0'); b.paste(t, 9, 12 - t.h / 2); return b.center(); });
  // chinelo gigante da vinheta
  A.def('soft:chinelo', () => { const RUB = mat(['#7a1a2a', '#c02c3c', '#f05a50', '#ff9a80'], { dither: 0.4, gloss: 0.15 }), SOL = mat(['#c8a070', '#f0d8a8', '#fff4d8'], { dither: 0.5 }), STR = mat(['#0f3a4a', '#1f6a80', '#38a0b4', '#80d8e0'], { gloss: 0.3 }); return KA.photo(m => { m.push().rx(80); const top = (x, y) => (y > 0.62 ? SOL : null), id = m.pid; m.ball(0, 0, 3.4, [4.1, 1.3, 4.4], RUB, { id, paint: top }); m.ball(0, 0, -3.6, [3.4, 1.3, 3.9], RUB, { id, paint: top }); m.ball(0, -0.1, 0, [3.3, 1.2, 5.6], RUB, { id, paint: top }); m.part(); for (const s of [-1, 1]) m.limb(s * 3.5, 1.0, -1.6, 0, 2.2, 4.6, 0.75, 0.75, STR, { id: m.pid }); m.pop(); }, { w: 90, h: 90, ox: 45, oy: 45, s: 5, roll: 28 }); });
})(typeof window !== 'undefined' ? window : globalThis);
