'use strict';
/* =========================================================
   FASE 1 — HOME, DOCE HOME: toda a ARTE da fase.
   Móveis, bichos e o chefe são modelados em 3D (KA.Model) e
   "fotografados", como em Donkey Kong Country; paredes, pisos e
   estampas são pintados com rampas e pontilhado.

   1. ferramentas            5. máquina de lavar (tambor)
   2. inimigos e itens       6. cozinha
   3. quarto-escritório      7. sala e quintal
   4. closet                 8. garagem e ASPIRO-3000
   Nomes: KA.art 'f1:...'. O que a lógica precisa saber fica em KA.f1.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, PAL = KA.PAL, Bmp = KA.Bmp, mat = KA.mat;
  const F = KA.f1 = { arte: { comum: [], quarto: [], closet: [], tambor: [], cozinha: [], quintal: [], garagem: [] } };
  const R = (...c) => C.list(c), get = n => KA.art.get('f1:' + n);
  // registra a arte e anota em qual trecho ela é usada (para carregar por partes)
  let grupo = 'comum';
  const def = (n, fn) => { KA.art.def('f1:' + n, fn); F.arte[grupo].push('f1:' + n); };
  // lista de q quadros pesados: cada quadro vira uma tarefa de carga separada (a tela de espera não engasga)
  const defN = (n, q, fn) => { for (let i = 0; i < q; i++) def(n + ':' + i, () => fn(i)); def(n, () => Array.from({ length: q }, (_, i) => get(n + ':' + i))); };

  /* ---------------------------------------------------------
     1. FERRAMENTAS
     --------------------------------------------------------- */
  const X = F.X = {
    mad: PAL.wood, madEsc: R('#20100e', '#3c2018', '#5e3622', '#845230', '#b07c4a'), madClara: R('#5a3420', '#8a5830', '#ba8448', '#e0b070', '#f8dca4'),
    branco: R('#5a648a', '#8f9ab8', '#c2cce0', '#e8eef8', '#ffffff'), creme: R('#6e5648', '#a88e74', '#d8c2a0', '#f2e2c4', '#fffaec'),
    preto: R('#0e0e18', '#1c1d2c', '#30324a', '#4c5070', '#7a80a4'), inox: R('#1e2638', '#3a465e', '#627089', '#93a4bc', '#c6d3e4', '#f4f9ff'),
    coral: R('#5e1a30', '#96303f', '#d2525a', '#f48a7c', '#ffc8b0'), roxo: R('#24123c', '#432260', '#6a3c90', '#9a68c0', '#cfa4e8'),
    azul: R('#14204e', '#22397e', '#3a62bc', '#6496e6', '#a8d0ff'), menta: R('#12403e', '#207064', '#3aa68a', '#7cd4b0', '#ccf6dc'),
    verm: R('#4e0c1c', '#8a1a28', '#cc3238', '#f2685a', '#ffb49c'), ouro: R('#5a2c08', '#98580c', '#dc941c', '#ffcb40', '#fff2a0'),
    papelao: R('#4a2c1c', '#7c5230', '#b08048', '#d8aa6c', '#f6d8a0'), barro: R('#4a1c14', '#7c3420', '#b05a30', '#d88848', '#f4b878'),
    cinza: R('#26283a', '#444862', '#6c7290', '#9ca4bc', '#d0d8e6'), rosa: R('#5a1a44', '#963068', '#d45a92', '#f494b8', '#ffd0e0'),
  };
  const M = {}; // materiais prontos
  for (const k in X) M[k] = mat(X[k], { dither: 0.6 });
  M.metal = mat(PAL.metal, { gloss: 0.5, shine: 18, dither: 0.4 }); M.cromo = mat(X.inox, { gloss: 0.7, shine: 26, dither: 0.4 }); M.plast = mat(X.preto, { gloss: 0.35, shine: 20, dither: 0.4 });
  M.olho = mat(['#141824'], { flat: true, prio: 3.4, noLine: true }); M.olhoB = mat(['#c4cce0', '#f2f6ff', '#ffffff'], { amb: 0.25, prio: 1.8, noLine: true, dither: 0 }); M.brilho = mat(['#ffffff'], { flat: true, prio: 3, noLine: true }); M.boca = mat(['#4a0c1c', '#8a1c30', '#c84050'], { prio: 1.8, noLine: true, dither: 0 });
  const luz = (c, o) => mat(c, Object.assign({ flat: true, amb: 0.6, noLine: true, prio: 1.6 }, o));   // coisa acesa
  // três tons do mesmo material, para veios e estampas
  const fam = (r, k = 0.1, o = {}) => [-k, 0, k].map(a => mat(r, Object.assign({ dither: 0.8 }, o, { amb: (o.amb || 0) + a })));
  const W1 = fam(X.mad), W2 = fam(X.madEsc), W3 = fam(X.madClara);
  // veio de madeira para "paint" de caixas. l = largura da tábua; v = tábuas em pé
  const veio = (f, o = {}) => { const L = o.l || 9, sul = mat([f[0].ramp[0], f[0].ramp[1]], { amb: -0.2 }); return (x, y, z) => { const u = o.v ? x : y, w = o.v ? y : x, p = Math.floor((u + 500) / L), q = ((u + 500) / L) % 1; if (o.s !== 0 && q < 0.09) return sul; const n = U.noise(w * 0.045 + p * 7.7, u * 0.55 + z * 0.1, 3 + p); return f[n < 0.36 ? 0 : n > 0.66 ? 2 : 1]; }; };
  // perfil com cantos redondos para prism: retângulo [z0..z1] x [y0..y1]
  const perfil = (z0, y0, z1, y1, r, n = 3) => { const p = []; for (const [cz, cy, a0] of [[z1 - r, y0 + r, -90], [z1 - r, y1 - r, 0], [z0 + r, y1 - r, 90], [z0 + r, y0 + r, 180]]) for (let i = 0; i <= n; i++) { const a = (a0 + (90 * i) / n) * U.DEG; p.push([cz + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; };
  // almofada/colchão: feixe de cápsulas lado a lado (bordas macias)
  const fofo = (m, x, y, z, w, h, d, mt, o = {}) => { const r = h / 2, n = Math.max(1, Math.ceil((d - h) / (r * 0.8))); for (let i = 0; i <= n; i++) { const Z = z - (d - h) / 2 + ((d - h) * i) / n; m.limb(x - w / 2 + r, y, Z, x + w / 2 - r, y, Z, r, r, mt, Object.assign({ id: m.pid }, o)); } };
  const foto = (fn, o) => KA.photo(fn, Object.assign({ ss: 2, pitch: 11, persp: 900 }, o));
  // degradê pontilhado com textura opcional, para pintar paredes
  const pinta = (b, x, y, w, h, r, fn, dz = 0.9) => b.rect(x, y, w, h, (i, j) => D.pick(r, fn(i, j), i, j, dz));
  /* primeiro plano fora de foco: mistura com uma cor escura e dissolve a borda em pontilhado */
  F.desfoque = function (b, cor = '#140c20', k = 0.72, r = 3) {
    const w = b.w + r * 2, h = b.h + r * 2, o = new Bmp(w, h, b.ox + r, b.oy + r), W1p = w + 1, acc = [0, 1, 2, 3].map(() => new Float64Array(W1p * (h + 1)));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = b.get(x - r, y - r), i = (y + 1) * W1p + x + 1, v = c ? [1, c & 255, (c >>> 8) & 255, (c >>> 16) & 255] : [0, 0, 0, 0]; for (let q = 0; q < 4; q++) acc[q][i] = v[q] + acc[q][i - 1] + acc[q][i - W1p] - acc[q][i - W1p - 1]; }
    const cc = C.of(cor);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - r), y0 = Math.max(0, y - r), x1 = Math.min(w, x + r + 1), y1 = Math.min(h, y + r + 1), s = q => acc[q][y1 * W1p + x1] - acc[q][y0 * W1p + x1] - acc[q][y1 * W1p + x0] + acc[q][y0 * W1p + x0], n = s(0); if (!n) continue; const cob = n / ((r * 2 + 1) * (r * 2 + 1)); if (!D.on(x, y, U.clamp01((cob - 0.12) * 1.5))) continue; o.px[y * w + x] = C.mix(C.mk(s(1) / n, s(2) / n, s(3) / n), cc, k); }
    return o;
  };
  // plaquinha/quadro com moldura
  const quadro = (w, h, mold, fundo, fn) => { const b = new Bmp(w, h); b.bevel(0, 0, w, h, mold); b.bevel(2, 2, w - 4, h - 4, mold, { base: 1 }); if (typeof fundo === 'function') b.rect(4, 4, w - 8, h - 8, fundo); else b.rect(4, 4, w - 8, h - 8, fundo); if (fn) fn(b); return b.outline(); };
  F.ferr = { R, M, X, W1, W2, W3, fam, veio, perfil, fofo, foto, pinta, luz, quadro };

  /* ---------------------------------------------------------
     3. QUARTO-ESCRITÓRIO
     --------------------------------------------------------- */
  grupo = 'quarto';
  // piso de tábuas (textura do Mode 7: tábuas correm para o fundo)
  def('piso:quarto', () => { const b = new Bmp(256, 256), r = X.mad; b.rect(0, 0, 256, 256, (x, y) => { const t = x >> 4, q = x & 15, oy = (t * 97) & 255, jun = U.mod(y + oy, 128) < 2; if (q === 0 || jun) return r[0]; const n = U.noise(x / 3, y / 26, 5 + t, 0) * 0.34 + U.hash2(t, U.mod(y + oy, 256) >> 7, 3) * 0.26; return D.pick(r, 0.3 + n + (q === 1 ? 0.18 : 0), x, y, 0.8); }); return KA.gfx.tex(b); });
  // papel de parede listrado com luas e estrelas, lambri branco e rodapé
  def('parede:quarto', () => {
    const b = new Bmp(128, 288), r = R('#26335e', '#344a7c', '#486497', '#6485b4', '#86a8cc', '#accce2');
    pinta(b, 0, 0, 128, 288, r, (x, y) => 0.36 + 0.30 * Math.sin(Math.min(1, y / 230) * 2.4) + ((x >> 4) & 1 ? 0.07 : 0) - (y < 26 ? (26 - y) * 0.012 : 0));
    for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) { const x = i * 32 + (j & 1 ? 24 : 8), y = 20 + j * 24; if (y > 214) continue; if ((i + j) & 1) for (const [dx, dy] of [[0, -2], [0, -1], [0, 0], [0, 1], [0, 2], [-2, 0], [-1, 0], [1, 0], [2, 0]]) b.set(x + dx, y + dy, r[5]); else b.ellipse(x, y, 4, 4, (nx, ny) => ((nx - 0.5) * (nx - 0.5) + ny * ny > 0.72 ? r[5] : 0)); }
    b.rect(0, 226, 128, 3, (x, y) => X.branco[y === 226 ? 4 : y === 227 ? 3 : 1]); // lambri
    pinta(b, 0, 229, 128, 43, X.branco, (x, y) => { const q = x % 32; return q === 0 ? 0.1 : q < 3 ? 0.92 : (q > 5 && q < 28 && y > 233 && y < 262 ? (q === 6 || y === 234 ? 0.34 : q === 27 || y === 261 ? 0.95 : 0.6 - (y - 234) * 0.004) : 0.74 - (y - 229) * 0.003); }, 0.6);
    pinta(b, 0, 264, 128, 10, X.branco, (x, y) => (y === 264 ? 1 : y === 265 ? 0.3 : 0.8 - (y - 266) * 0.05), 0.4); b.rect(0, 273, 128, 15, '#1a1428'); b.opaque = true; return b;
  });
  // vista da janela: bairro acordando (paralaxe próprio dentro do vidro)
  def('vista', () => {
    const b = new Bmp(320, 120), r = U.rng(4); b.gradV(0, 0, 320, 120, ['#4a86d8', '#8cc4f4', '#ffe9b8', '#ffd48c'], { steps: 14 }); b.ball(96, 54, 13, 13, R('#ffd060', '#fff0a0', '#ffffff'), { amb: 0.75 });
    for (let k = 0; k < 7; k++) { const x = r.int(320), y = 10 + r.int(34); for (let i = 0; i < 4; i++) b.ellipse(U.mod(x + i * 9, 320), y - (i % 2) * 3, 9, 4, (nx, ny, X2, Y2) => D.pick(R('#c8d8f4', '#f4f8ff', '#ffffff'), 0.7 - ny * 0.6, X2, Y2)); }
    for (let x = 0; x < 320; x += 22) { const h = 26 + r.int(26); pinta(b, x, 120 - h - 14, 20, h + 14, R('#7a8cc0', '#98a8d4', '#b8c8e8'), (i, j) => 0.5 + (i - x) * 0.02, 0.6); for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (r() < 0.6) b.rect(x + 3 + i * 5, 120 - h - 8 + j * 8, 2, 3, r() < 0.4 ? '#fff0a8' : '#5a6ea8'); }
    for (let x = 0; x < 320; x += 40) { const c = C.ramp(r.pick(['#d86048', '#e09048', '#b85868', '#c87848']), 4), w = R('#d8c8b0', '#f4e8d0'); pinta(b, x + 5, 98, 28, 22, w, () => 0.6, 0.5); b.poly([[x, 99], [x + 19, 84], [x + 38, 99]], (i, j) => D.pick(c, 0.9 - (j - 84) * 0.04, i, j)); b.rect(x + 10, 104, 6, 7, '#5a86c0'); b.rect(x + 22, 106, 6, 14, '#8a4a30'); b.ball(x + 38, 110, 8, 9, PAL.leaf); }
    b.opaque = true; return b;
  });
  // janela com persiana: 'janela' tem vidro transparente; a persiana cobre a parte de cima
  def('janela', () => {
    const w = 132, h = 122, b = new Bmp(w, h, 66, 0), B = X.branco; b.bevel(0, 0, w, h - 6, B); b.bevel(5, 5, w - 10, h - 16, B, { base: 2 }); b.rect(3, h - 9, w - 6, 9, B[3]); b.rect(0, h - 8, w, 2, B[4]); b.rect(0, h - 2, w, 2, B[0]); b.rect(0, h - 6, w, 4, B[2]);
    for (const x of [9, 68]) { b.frame(x - 1, 8, 57, h - 21, B[0]); for (let j = 9; j < h - 14; j++) for (let i = x; i < x + 55; i++) b.px[j * w + i] = 0; }
    const S = X.creme; b.bevel(4, 3, w - 8, 7, S); for (let k = 0; k < 9; k++) { const y = 11 + k * 5; b.rect(7, y, w - 14, 1, S[4]); b.rect(7, y + 1, w - 14, 1, S[3]); b.rect(7, y + 2, w - 14, 1, S[1]); } for (const x of [24, 66, 107]) b.rect(x, 10, 1, 46, S[0]); b.bevel(6, 56, w - 12, 4, S); b.rect(118, 58, 1, 30, S[1]); b.ball(118.5, 90, 2.4, 3, X.ouro);
    return b.outline();
  });
  // quadros e enfeites da parede
  def('quadro:mes', () => { const b = quadro(52, 66, X.ouro, '#fff4d8'), p = KA.portrait('kinhu', 'feliz', 0, 38); b.paste(p, 7, 7); b.rect(5, 47, 42, 14, '#fff4d8'); b.text('FUNCIONÁRIO', 26, 48, '#8a1c28', { align: 'center' }); b.crop; return b; });
  def('quadro:frase', () => quadro(108, 46, X.madClara, (x, y) => D.pick(R('#e04848', '#f05a50'), 0.5, x, y), b => { b.text('MANTENHA A CALMA', 54, 9, '#fff4d8', { align: 'center' }); b.text('E FIQUE', 54, 20, '#ffe49a', { align: 'center' }); b.text('DE PIJAMA', 54, 31, '#fff4d8', { align: 'center' }); }));
  def('quadro:calend', () => { const b = new Bmp(52, 56); b.rect(2, 4, 48, 50, (x, y) => D.pick(X.creme, 0.95 - (y - 4) * 0.004, x, y)); b.rect(2, 4, 48, 12, '#d23a44'); b.text('SEGUNDA', 26, 7, '#ffffff', { align: 'center' }); for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { b.rect(6 + i * 6, 20 + j * 8, 4, 5, i === 0 ? '#e88a80' : '#b8b0c8'); } b.line(6, 21, 45, 48, '#d23a44'); b.line(45, 21, 6, 48, '#d23a44'); for (let i = 0; i < 7; i++) b.rect(7 + i * 6, 2, 2, 5, X.inox[1]); return b.outline(); });
  // relógio de parede (os ponteiros são desenhados pela lógica)
  def('relogio', () => foto(m => { m.cyl(0, 0, 0, 17, 5, 'z', M.verm, M.verm, { seg: 26 }); m.part(); m.cyl(0, 0, 1.6, 14, 3, 'z', M.branco, mat(X.creme, { amb: 0.2 }), { seg: 26, capPaint: (x, y) => { const a = Math.atan2(y, x), q = Math.hypot(x, y); return q > 10.4 && q < 12.6 && Math.abs(U.mod(a / (U.TAU / 12) + 0.5, 1) - 0.5) < 0.1 ? M.olho : null; } }); }, { w: 40, h: 40, ox: 20, oy: 20, pitch: 0, persp: 0 }));

  // mesa do home office: gabinete, teclado, caneca, luminária e bagunça
  def('mesa', () => foto(m => {
    m.box(0, 46, 0, 128, 6, 40, W1[1], { paint: veio(W1, { l: 40 }) }); for (const s of [-1, 1]) { m.part(); m.box(s * 57, 21, 0, 8, 44, 34, W1[0], { paint: veio(W1, { v: 1 }) }); }
    m.part(); m.box(38, 31, 2, 30, 25, 32, W1[1], { paint: veio(W1, { l: 12.5 }) }); m.part(); m.ball(38, 37, 19, 2, M.metal); m.ball(38, 25, 19, 2, M.metal);
    m.part(); m.box(-38, 15, -2, 18, 30, 28, M.plast); m.part(); m.box(-38, 24, 12.4, 12, 2, 0.6, luz(['#48e0ff'])); m.ball(-38, 18, 12.4, 1.6, luz(['#48ff80']));
    m.part(); m.box(-14, 50.5, 11, 38, 2.4, 10, M.branco, { paint: (x, y, z) => (y > 0.4 && (U.mod(x, 3.2) < 0.9 || U.mod(z, 3.2) < 0.9) ? M.cinza : null) }); m.part(); m.ball(14, 51, 12, [3.4, 2.4, 4.6], M.branco);
    m.part(); m.limb(30, 50, 8, 30, 57, 8, 4, 4.4, M.verm); m.cyl(30, 58.6, 8, 3.6, 0.8, 'y', M.madEsc, mat(['#1e0c08', '#4a2414'], { prio: 1.5 }));   // caneca
    m.part(); m.cyl(50, 50, 0, 7, 2, 'y', M.menta); m.part(); m.limb(50, 50, 0, 57, 68, 0, 1.4, 1.4, M.metal, { id: m.pid }); m.limb(57, 68, 0, 44, 82, 2, 1.4, 1.4, M.metal, { id: m.pid }); m.part(); m.push().tr(41, 80, 3).rz(-34); m.limb(0, 3, 0, 0, -4, 0, 3, 8, M.menta); m.ball(0, -7, 0, [6, 2, 6], luz(['#fff6c0'])); m.pop(); // luminária
  }, { w: 148, h: 104, ox: 74, oy: 98 }));
  def('monitor', () => [0, 1].map(k => foto(m => {
    m.box(0, 1.5, -2, 20, 3, 13, M.plast); m.box(0, 8, -4, 5, 12, 4, M.plast); m.part(); m.box(0, 30, -2, 58, 36, 4, M.plast); m.part(); m.box(0, 30.5, 0.3, 53, 31, 0.4, mat(k ? ['#5a0a18', '#b81a28', '#f04840'] : ['#8a1420', '#e03038', '#ff8068'], { flat: true, amb: 0.5 }));
    m.part(); m.box(0, 31, 0.8, 26, 17, 0.4, M.branco, { paint: (x, y) => (Math.abs(y - (Math.abs(x) * 0.62 - 1.5)) < 1 && y < 9 ? M.cinza : null) });
  }, { w: 64, h: 56, ox: 32, oy: 52, pitch: 6 })));
  def('cadeira', () => foto(m => { const G2 = mat(X.roxo, { dither: 0.6 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * U.TAU + 0.3; m.limb(0, 6, 0, Math.cos(a) * 17, 3.4, Math.sin(a) * 17, 2.2, 1.7, M.plast, { id: m.pid }); m.ball(Math.cos(a) * 17, 2.4, Math.sin(a) * 17, 2.5, M.plast, { id: m.pid }); } m.part(); m.limb(0, 6, 0, 0, 24, 0, 2.4, 2.4, M.metal); m.part(); m.ball(0, 27, 0, [18, 4.6, 16], G2); m.part(); m.limb(0, 28, -13, 0, 44, -17, 2, 2, M.plast); m.part(); m.ball(0, 54, -17, [15, 19, 4.6], G2); }, { w: 56, h: 82, ox: 28, oy: 78, yaw: 62, pitch: 9 }));
  // cama enorme: colcha coral (a mesma da abertura), travesseiros, cabeceira
  def('cama', () => foto(m => {
    const col = fam(X.coral, 0.09), lst = mat(X.ouro, { dither: 0.5 }), br = mat(X.branco, { dither: 0.6 });
    m.box(0, 10, 0, 184, 12, 62, W1[1], { paint: veio(W1, { l: 6 }) }); for (const s of [-1, 1]) for (const z of [-26, 26]) { m.part(); m.cyl(s * 86, 2, z, 4.4, 8, 'y', W1[0]); }
    m.part(); m.prism(perfil(-34, 0, 34, 74, 12), -98, -90, W1[1], { paint: (x, y, z) => veio(W1, { v: 1, l: 11 })(z, y, x) }); m.part(); m.box(-94, 75, 0, 13, 6, 72, W1[2]); m.part(); for (const z of [-34, 34]) m.ball(-94, 82, z, 5, W1[2]);
    m.part(); m.box(94, 21, 0, 8, 42, 66, W1[1], { paint: (x, y, z) => veio(W1, { v: 1, l: 11 })(z, y, x) }); m.part(); m.box(94, 43, 0, 13, 5, 70, W1[2]);
    m.part(); fofo(m, -2, 27, 0, 178, 22, 62, br); m.part(); const id = m.pid;
    for (let i = 0; i < 29; i++) { const x = -44 + i * 4.7, f = i % 7 === 2; m.limb(x, 29, -26, x, 29.6 + Math.sin(i * 1.3) * 1.1, 28, 11.4, 11.8, col[1], { id, paint: (h, nx, ny) => (f ? lst : ny > 0.86 ? col[2] : null) }); m.limb(x, 29, 28, x, 13 + Math.sin(i * 0.9) * 3.2, 32, 12, 6, col[1], { id, paint: () => (f ? lst : i & 1 ? col[0] : null) }); }
    m.part(); m.ball(-66, 45, -6, [21, 10, 24], br); m.part(); m.ball(-57, 47, 9, [18, 9, 18], mat(X.azul, { dither: 0.7 }), { paint: (x, y, z) => (Math.abs(U.mod(x * 3 + z * 2, 1) - 0.5) < 0.12 ? br : null) });
  }, { w: 222, h: 108, ox: 111, oy: 100 }));
  // estante de livros
  def('estante', () => foto(m => {
    const g = veio(W1), r = U.rng(5), cs = ['#c8443a', '#3a6ac8', '#e0a030', '#3a9a5a', '#8a4ab0', '#d8d0c0', '#2a8a9a'].map(c => mat(c, { dither: 0.5 })), fio = luz(['#fff0c0'], { prio: 1 });
    m.box(0, 70, -9, 92, 140, 2, W2[1], { paint: veio(W2, { v: 1, l: 12 }) }); for (const s of [-1, 1]) { m.part(); m.box(s * 46, 70, 0, 6, 140, 22, W1[1], { paint: veio(W1, { v: 1, l: 30 }) }); }
    for (const y of [3, 37, 71, 105, 139]) { m.part(); m.box(0, y, 0, 98, 5, 24, W1[1], { paint: g }); }
    for (const y of [6, 40, 74, 108]) { let x = -41; while (x < 36) { const w = 5 + r.int(5), h = 16 + r.int(11); if (r() < 0.82) { m.part(); m.push().tr(x + w / 2, y, 1).rz(r() < 0.12 ? -13 : 0); m.box(0, h / 2, 0, w - 0.7, h, 13, r.pick(cs)); m.box(0, h * 0.75, 6.6, w - 0.7, 2, 0.4, fio); m.pop(); } else if (r() < 0.5) { m.part(); m.ball(x + 5, y + 5, 2, 5, M.ouro); w; x += 6; } x += w + 0.4; } }
  }, { w: 116, h: 156, ox: 58, oy: 150, pitch: 8, persp: 760 }));
  // prateleira de parede com suporte (plataforma)
  def('prat', () => foto(m => { m.box(0, 0, 0, 92, 5, 26, W3[1], { paint: veio(W3, { l: 40 }) }); for (const s of [-1, 1]) { m.part(); m.box(s * 32, -8, -6, 4, 12, 4, M.metal); m.limb(s * 32, -13, -8, s * 32, -3, 8, 1.4, 1.4, M.metal, { id: m.pid }); } }, { w: 104, h: 30, ox: 52, oy: 8 }));
  // criado-mudo com abajur
  def('criado', () => foto(m => { m.box(0, 18, 0, 44, 30, 30, W1[1], { paint: veio(W1, { l: 40 }) }); m.part(); m.box(0, 35, 0, 50, 4, 35, W1[2], { paint: veio(W1, { l: 60 }) }); for (const y of [11, 25]) { m.part(); m.box(0, y, 15.4, 37, 11, 1.6, W1[2], { paint: veio(W1, { l: 40 }) }); m.part(); m.ball(0, y, 17.5, 2, M.ouro); } for (const s of [-1, 1]) { m.part(); m.box(s * 18, 1.5, 11, 5, 4, 5, W1[0]); } }, { w: 60, h: 48, ox: 30, oy: 44 }));
  def('abajur', () => foto(m => { m.ball(0, 5, 0, [8, 6, 8], M.azul); m.part(); m.limb(0, 9, 0, 0, 17, 0, 1.6, 1.6, M.ouro); m.part(); m.limb(0, 18, 0, 0, 30, 0, 13, 8, mat(['#c88a30', '#ffc850', '#ffe890', '#fff8d8'], { amb: 0.28, dither: 0.5 }), { paint: (h, nx, ny) => (h <= 0 && ny < 0 ? false : h >= 1 && ny > 0 ? false : null) }); }, { w: 34, h: 46, ox: 17, oy: 43, pitch: 4 }));
  // cômoda (bloco sólido que se pula)
  def('comoda', () => foto(m => { m.box(0, 26, 0, 92, 44, 34, M.menta); m.part(); m.box(0, 50, 0, 100, 5, 40, W3[1], { paint: veio(W3, { l: 60 }) }); for (const y of [14, 28, 41]) for (const s of [-1, 1]) { m.part(); m.box(s * 22.5, y, 17.4, 41, 11.4, 1.6, mat(X.menta, { amb: 0.08, dither: 0.6 })); m.part(); m.ball(s * 22.5, y, 19.6, 2, M.ouro); } for (const s of [-1, 1]) { m.part(); m.box(s * 40, 2, 12, 7, 5, 7, W3[0]); } }, { w: 112, h: 66, ox: 56, oy: 60 }));
  // esteira ergométrica que virou cabide: a lona anda de verdade (quadros do sulco)
  def('esteira', () => foto(m => {
    m.prism(perfil(-17, 2, 17, 13, 4), -76, 66, M.plast); m.part(); m.box(-4, 13.6, 0, 130, 1.6, 27, mat(['#16161f', '#26283a', '#3a3e54'], { dither: 0.3 })); for (const z of [-15.6, 15.6]) { m.part(); m.box(-4, 14.5, z, 138, 3, 4, M.metal); }
    for (const z of [-14, 14]) { m.part(); m.limb(60, 12, z, 72, 74, z, 2.6, 2.4, M.metal); m.part(); m.limb(70, 62, z, 42, 58, z, 2.2, 2.2, M.plast); } m.part(); m.push().tr(72, 78, 0).rz(-18); m.box(0, 0, 0, 10, 22, 36, M.plast); m.part(); m.box(-5.4, 2, 0, 0.6, 14, 28, luz(['#40f080'])); m.pop();
    m.part(); const t = mat(X.rosa, { dither: 0.6 }); m.limb(48, 60, 15, 54, 34, 17, 5, 7, t, { id: m.pid }); m.limb(54, 60, 15, 60, 38, 17, 5, 6, t, { id: m.pid }); // toalha
  }, { w: 172, h: 104, ox: 84, oy: 98 }));
  // porta (fechada e aberta), usada entre os cômodos
  def('porta', () => [0, 1].map(k => foto(m => {
    const w = M.branco, p = k ? W2[1] : W3[1]; m.box(-31, 52, 0, 8, 104, 10, w); m.part(); m.box(31, 52, 0, 8, 104, 10, w); m.part(); m.box(0, 106, 0, 72, 9, 12, w);
    if (!k) { m.part(); m.box(0, 51, -2, 54, 102, 4, p, { paint: veio(W3, { v: 1, l: 60 }) }); for (const y of [28, 74]) for (const s of [-1, 1]) { m.part(); m.box(s * 13, y, 0.6, 18, 36, 1.4, W3[2], { paint: veio(W3, { v: 1, l: 60 }) }); } m.part(); m.ball(21, 50, 4, 3.2, M.ouro); }
    else { m.part(); m.box(0, 51, -6, 54, 102, 1, mat(['#100818', '#1c1028', '#2c1a3c'], { dither: 1 })); m.part(); m.push().tr(-27, 51, -4).ry(-74); m.box(27, 0, 0, 54, 102, 4, W3[0], { paint: veio(W3, { v: 1, l: 60 }) }); m.pop(); }
  }, { w: 92, h: 118, ox: 46, oy: 112, pitch: 6 })));
  // vasos e silhuetas do primeiro plano
  const planta = (m, n = 11, k = 1) => { m.limb(0, 4 * k, 0, 0, 15 * k, 0, 7 * k, 10 * k, M.barro); m.part(); m.cyl(0, 17 * k, 0, 11 * k, 4 * k, 'y', M.barro); const L = mat(PAL.leaf, { dither: 0.8 }); for (let i = 0; i < n; i++) { const a = i * 2.4, q = (9 + (i % 3) * 6) * k, y = (34 + (i % 4) * 9) * k; m.part(); m.limb(0, 17 * k, 0, Math.cos(a) * q, y, Math.sin(a) * q, 1.1 * k, 0.9 * k, L); m.push().tr(Math.cos(a) * q * 1.3, y + 3 * k, Math.sin(a) * q * 1.3).rz(-Math.cos(a) * 50); m.ball(0, 3 * k, 0, [5.4 * k, 11 * k, 2.6 * k], L); m.pop(); } };
  def('planta', () => foto(m => planta(m), { w: 72, h: 92, ox: 36, oy: 88 }));
  def('fg:planta', () => F.desfoque(foto(m => planta(m, 13, 1.7), { w: 130, h: 150, ox: 65, oy: 150, outline: false }), '#101430', 0.76, 4));

  /* ---------------------------------------------------------
     2. INIMIGOS E ITENS
     --------------------------------------------------------- */
  grupo = 'comum';
  // caixa de encomenda
  def('caixa', () => foto(m => { const P = fam(X.papelao, 0.07); m.box(0, 14, 0, 28, 28, 24, { all: P[1], top: P[2], left: P[1], right: P[0] }, { paint: (x, y, z) => (Math.abs(z) < 3 && y > 13.4 ? M.creme : Math.abs(x) < 2.6 && z > 11.4 && y > 4 ? M.creme : null) }); m.part(); m.box(6.5, 8, 12.4, 10, 7, 0.4, M.branco, { paint: (x, y) => (U.mod(x, 2.2) < 1 && y > -2 ? M.olho : null) }); }, { w: 38, h: 38, ox: 19, oy: 34 }));
  // bola de poeira: tufo com olhos
  def('poeira', () => [0, 1].map(k => foto(m => {
    const P = mat(['#38344e', '#5c5876', '#8a86a2', '#b8b4ca', '#e2deee'], { dither: 1 }), r = U.rng(11), id = m.pid; m.ball(0, 10, 0, [9.6, 8.8, 9], P, { id });
    for (let i = 0; i < 34; i++) { const a = r() * U.TAU, e = r() * 2.4 - 0.7, q = Math.cos(e); const x = Math.cos(a) * q, z = Math.sin(a) * q, y = Math.sin(e); m.limb(x * 8, 10 + y * 7.4, z * 7.6, x * 12.4, 10 + y * 11 + 1, z * 11.4, 2.2, 0.5, P, { id }); }
    m.part(); for (const s of [-1, 1]) { if (k) m.limb(s * 3.4 - 1.8, 11.6, 10, s * 3.4 + 1.8, 11.6, 10, 0.6, 0.6, M.olho, { id: m.pid }); else { m.ball(s * 3.6, 12, 8.8, [2.7, 3.3, 1.8], M.olhoB); m.ball(s * 3.0, 11.6, 10.6, [1.2, 1.6, 0.6], M.olho); } } m.part(); m.ball(0, 6.4, 10.2, [2.4, 1.2, 0.8], M.boca);
  }, { w: 34, h: 32, ox: 17, oy: 27, yaw: 32, pitch: 6, persp: 0 })));
  // despertador de corda: corpo redondo, dois sinos, martelinho, pernas e cara de poucos amigos
  const desp = (m, p) => {
    const y = 18 + (p.y || 0), V = mat(X.verm, { gloss: 0.35, shine: 16, dither: 0.6 }), O = mat(X.ouro, { gloss: 0.5, shine: 14, dither: 0.4 });
    for (const [s, k] of [[-1, p.l || 0], [1, p.r || 0]]) { m.part(); m.push().tr(s * 5, y - 8, 0).rx(-k); m.limb(0, 0, 0, 0, -6, 0, 1.6, 1.4, M.plast, { id: m.pid }); m.ball(0, -7.4, 1.6, [2.6, 2, 4], M.plast, { id: m.pid }); m.pop(); }
    m.push().tr(0, y, 0).rx(p.inc || 0).rz(p.rz || 0); m.part(); m.ball(0, 0, 0, [11.6, 11.6, 7.4], V); m.part(); m.cyl(0, 0, 5, 9.8, 5, 'z', O, mat(X.creme, { amb: 0.22, dither: 0.3 }), { seg: 22, capPaint: (x, z) => { const a = Math.atan2(z, x), q = Math.hypot(x, z); return q > 7.4 && Math.abs(U.mod(a / (U.TAU / 12) + 0.5, 1) - 0.5) < 0.13 ? M.olho : null; } });
    m.part(); if (p.olho === 'dorme') { for (const s of [-1, 1]) m.limb(s * 3.4 - 1.7, 1.6, 8, s * 3.4 + 1.7, 1.6, 8, 0.6, 0.6, M.olho, { id: m.pid }); m.ball(0, -3.4, 7.6, [1.3, 1.1, 0.6], M.boca); }
    else if (p.olho === 'x') { for (const s of [-1, 1]) for (const q of [-1, 1]) m.limb(s * 3.4 - 1.5, 2 - q * 1.5, 8, s * 3.4 + 1.5, 2 + q * 1.5, 8, 0.55, 0.55, M.olho, { id: m.pid }); m.ball(0, -3.6, 7.6, [2, 1, 0.6], M.boca); }
    else { for (const s of [-1, 1]) { m.ball(s * 3.5, 1.8, 7.4, [2.5, 3, 1.1], M.olhoB); m.ball(s * 2.9, 1.4, 8.5, [1.15, 1.5, 0.4], M.olho); m.limb(s * 1.2, 4.4, 8.4, s * 5.6, 6.2, 7.6, 0.7, 0.6, M.olho, { id: m.pid }); } m.ball(0, -4, 7.5, [p.boca ? 3.6 : 2.6, p.boca ? 2.4 : 1, 0.8], M.boca); if (p.boca) m.ball(0, -2.6, 8, [2.8, 0.7, 0.6], M.olhoB); }
    m.part(); m.limb(0, 11, 0, 0, 15, 0, 1, 1, M.metal); m.ball(p.mart || 0, 15.6, 0, 1.9, M.metal); for (const s of [-1, 1]) { m.part(); m.push().tr(s * 7, 12.4, 0).rz(-s * 30); m.ball(0, 0, 0, [5, 4.6, 5], O, { paint: (x, z) => (z < -0.35 ? false : null) }); m.pop(); } m.pop();
  };
  def('desperta', () => { const q = p => foto(m => desp(m, p), { w: 42, h: 46, ox: 21, oy: 42, yaw: 34, pitch: 6, persp: 0 }); return { corre: [0, 1, 2, 3].map(i => { const s = Math.sin((i / 4) * U.TAU); return q({ l: 46 * s, r: -46 * s, y: Math.abs(s) * 1.6, inc: 8, boca: i & 1 }); }), toca: [q({ mart: -5, boca: 1, rz: -5, y: 1 }), q({ mart: 5, boca: 1, rz: 5 })], dorme: [q({ olho: 'dorme', rz: 9 })], tonto: [q({ olho: 'x', boca: 0 })] }; });
  // bilhete adesivo (o texto é escrito pela lógica): 4 cores
  def('bilhete', () => [['#ffe070', '#fff0a0', '#e0b040'], ['#ffb0c8', '#ffd0e0', '#e088a8'], ['#a8e8c0', '#ccf6dc', '#78c49c'], ['#ffb080', '#ffd0a8', '#e08850']].map((c, i) => { const w = 92, h = 44, b = new Bmp(w, h, w >> 1, h >> 1); b.rect(2, 3, w - 4, h - 5, (x, y) => D.pick(R(c[2], c[0], c[1]), 0.85 - (y / h) * 0.5 + (y < 9 ? -0.18 : 0), x, y)); b.poly([[w - 14, h - 2], [w - 2, h - 2], [w - 2, h - 12]], c[2]); b.poly([[w - 14, h - 2], [w - 12, h - 12], [w - 2, h - 12]], c[1]); b.rect((w >> 1) - 14, 0, 28, 7, (x, y) => D.pick(R('#c8d8e8', '#e8f4ff'), 0.6, x, y)); b.outline(C.mix(c[2], '#3a2418', 0.6)); return b; }));
  // os três itens da lista: ícones do HUD (aceso e apagado)
  const ico = (n, fn) => def('ico:' + n, () => { const a = fn(); a.center(); const b = a.swap(c => { const l = C.lum(c); return C.mix('#2a2438', '#6a6484', l); }); return [a, b]; });
  const calcaM = (m, k = 1, o = {}) => { const J = mat(PAL.jeans, { dither: 0.6 }), S2 = mat(['#b8782a', '#f0b850'], { prio: 1.6, noLine: true }); m.limb(-3.4 * k, 1 * k, 0, -4.6 * k, -15 * k, 0, 4.4 * k, 3.6 * k, J); m.part(); m.limb(3.4 * k, 1 * k, 0, 4.6 * k, -15 * k, 0, 4.4 * k, 3.6 * k, J); m.part(); m.limb(-2.6 * k, 4 * k, 0, 2.6 * k, 4 * k, 0, 5 * k, 5 * k, J, { paint: (h, nx, ny, nz) => (ny > 0.72 ? mat(PAL.wood, { dither: 0.4 }) : null) }); m.part(); m.ball(0, 7 * k, 4.6 * k, 1.3 * k, M.ouro); for (const s of [-1, 1]) m.limb(s * 3.2 * k, 5.4 * k, 4.4 * k, s * 6.2 * k, 2.6 * k, 3 * k, 0.5 * k, 0.5 * k, S2, { id: m.pid }); for (const s of [-1, 1]) m.limb(s * 4.6 * k - 3 * k, -15.4 * k, 1.6 * k, s * 4.6 * k + 3 * k, -15.4 * k, 1.6 * k, 0.6 * k, 0.6 * k, S2, { id: m.pid }); };
  const chaveM = (m, k = 1) => { const O = mat(X.ouro, { gloss: 0.6, shine: 14, dither: 0.3 }); for (let i = 0; i < 14; i++) { const a = (i / 14) * U.TAU, b = ((i + 1) / 14) * U.TAU; m.limb(Math.cos(a) * 4.6 * k, 7 * k + Math.sin(a) * 4.6 * k, 0, Math.cos(b) * 4.6 * k, 7 * k + Math.sin(b) * 4.6 * k, 0, 1.7 * k, 1.7 * k, O, { id: m.pid }); } m.limb(0, 2.4 * k, 0, 0, -11 * k, 0, 1.5 * k, 1.5 * k, O, { id: m.pid }); for (const y of [-6, -10]) m.box(2.6 * k, y * k, 0, 4 * k, 2.2 * k, 2 * k, O); m.part(); m.ball(0, 7 * k, 0, [2.6 * k, 2.6 * k, 1.2 * k], M.verm); };
  const crachaM = (m, k = 1) => { const L = mat(['#1c3a8a', '#2e62d8', '#6a9cff'], { dither: 0.3 }); m.limb(-3 * k, 14 * k, 0, 0, 8 * k, 0, 0.8 * k, 0.8 * k, L); m.limb(3 * k, 14 * k, 0, 0, 8 * k, 0, 0.8 * k, 0.8 * k, L); m.part(); m.box(0, 0, 0, 13 * k, 16 * k, 1.6 * k, M.branco, { paint: (x, y, z) => (z > 0.5 * k ? (y > 5 * k ? M.azul : Math.hypot(x, y - 1 * k) < 3.4 * k ? (y < 0.6 * k ? mat(PAL.beard) : mat(PAL.skin)) : Math.abs(y + 5 * k) < 0.8 * k && Math.abs(x) < 4 * k ? M.cinza : null) : null) }); };
  ico('calca', () => foto(m => calcaM(m, 0.5), { w: 18, h: 18, ox: 9, oy: 7, pitch: 0, persp: 0, ss: 3 }).trim()); ico('chave', () => foto(m => chaveM(m, 0.55), { w: 18, h: 18, ox: 9, oy: 9, pitch: 0, persp: 0, roll: 40, ss: 3 }).trim()); ico('cracha', () => foto(m => crachaM(m, 0.62), { w: 18, h: 20, ox: 9, oy: 11, pitch: 0, persp: 0, ss: 3 }).trim());
  F.modelos = { calcaM, chaveM, crachaM, desp, planta };

  /* figurinhas do álbum (56x64) */
  KA.phases[0].figs = [{ nome: 'O PIJAMA', desc: 'Uniforme oficial por três anos.' }, { nome: 'MEIA SEM PAR', desc: 'O par foi morar em outra lavadora.' }, { nome: 'ASPIRO-3000', desc: 'Suga pó, moedas e a paciência.' }];
  const fig = (i, cores, fn) => KA.art.def('fig:0:' + i, () => { const b = new Bmp(56, 64); b.gradV(0, 0, 56, 64, cores, { steps: 10 }); const c = C.light(cores[1], 0.35); for (let k = 0; k < 12; k++) { const a = (k / 12) * U.TAU, a2 = a + 0.26; b.poly([[28, 34], [28 + Math.cos(a) * 60, 34 + Math.sin(a) * 60], [28 + Math.cos(a2) * 60, 34 + Math.sin(a2) * 60]], (x, y) => (D.on(x, y, 0.5) ? c : 0)); } fn(b); return b; });
  fig(0, ['#ffe49a', '#ff9a5a', '#c84a58'], b => { const k = KA.human.sprite(KA.look.pijama, KA.anim.win.fn(), { w: 56, h: 64, s: 1.5, oy: 60, yaw: 20 }); b.paste(k, 0, 1); });
  fig(1, ['#c8b0f8', '#8a60d0', '#3a2070'], b => { b.paste(foto(m => { const V = mat(X.verm), W = mat(X.creme), ls = h => (Math.floor(h * 7) & 1 ? W : null); m.limb(0, 44, 0, 0, 20, 0, 9, 8, V, { paint: ls }); m.limb(0, 20, 0, 13, 9, 2, 8, 8.4, V); m.part(); m.ball(17, 9, 2, [8, 7.6, 8], W); m.part(); for (const s of [-1, 1]) { m.ball(s * 3.4, 40, 8.6, [3, 3.6, 1.6], M.olhoB); m.ball(s * 3, 39, 10, [1.4, 1.8, 0.6], M.olho); } m.limb(-2.6, 32, 8.4, 2.6, 33, 8.4, 0.8, 0.8, M.boca); }, { w: 56, h: 64, ox: 21, oy: 60, pitch: 6 }), 2, 0); });
  fig(2, ['#a0f0ff', '#3a8ad0', '#142a6a'], b => { b.paste(foto(m => { m.cyl(0, 13, 0, 21, 15, 'y', M.plast, M.plast, { seg: 26 }); m.part(); m.cyl(0, 21, 0, 17, 3, 'y', M.cromo, M.verm, { seg: 24 }); m.part(); m.ball(0, 24, 0, [6, 4, 6], M.verm); m.part(); for (const s of [-1, 1]) m.limb(s * 9, 16, 19.4, s * 4, 13.4, 20.8, 1.6, 1.6, luz(['#ff5040']), { id: m.pid }); m.limb(-6, 8.6, 20.4, 6, 8.6, 20.4, 1.1, 1.1, luz(['#ffd050']), { id: m.pid }); }, { w: 56, h: 56, ox: 28, oy: 44, pitch: 24 }), 0, 8); });

  /* meia-cobra: gomos soltos (a lógica monta o corpo em corrente). 3 cores: cabeca[c][0 normal | 1 boca aberta], gomo[c][2 tons], punho[c] */
  def('meia', () => {
    const cor = [[X.verm, X.creme], [X.azul, X.ouro], [X.menta, X.rosa]], r = { cabeca: [], gomo: [], punho: [] };
    for (const [a, b] of cor) {
      const MA = mat(a, { dither: 0.6 }), MB = mat(b, { dither: 0.6 });
      r.cabeca.push([0, 1].map(k => foto(m => {
        m.ball(0, 0, -1, [6.4, 6, 6.6], MA); m.part(); m.push().rx(k ? -16 : 0); m.limb(0, 0.6, 2, 0, 0.4, 9, 5.8, 4.8, MA, { paint: h => (h > 0.62 ? MB : null) }); m.pop();
        if (k) { m.part(); m.push().rx(24); m.limb(0, -3.6, 2, 0, -4.2, 8, 3.8, 3, MB); m.pop(); m.part(); m.ball(0, -1.8, 6, [3.8, 1.6, 4.4], M.boca); }
        m.part(); m.limb(0, -2.4, 12, 0, k ? -3.6 : -2.8, k ? 19 : 15, 0.8, 0.5, mat(['#a01830', '#f04860'], { prio: 1.8, noLine: true }));
        for (const s of [-1, 1]) { m.part(); m.ball(s * 3.2, 5.6, 2.4, [2.7, 3, 2.4], M.olhoB); m.ball(s * 3.4, 5.6, 4.6, [1.2, 1.5, 0.7], M.olho); m.limb(s * 1.4, 7.4, 4.2, s * 5, 9, 2.4, 0.7, 0.6, MA, { id: m.pid }); }
      }, { w: 40, h: 28, ox: 18, oy: 16, yaw: 72, pitch: 6, persp: 0 })));
      r.gomo.push([MA, MB].map(q => foto(m => m.ball(0, 0, 0, [5.6, 5.6, 5.6], q), { w: 15, h: 15, ox: 7, oy: 7, pitch: 0, persp: 0 })));
      r.punho.push(foto(m => { m.cyl(0, 0, 0, 6.2, 7, 'x', MB, MB, { seg: 14 }); for (const x of [-2, 1]) { m.part(); m.cyl(x, 0, 0, 6.5, 1.2, 'x', MA, MA, { seg: 14 }); } }, { w: 16, h: 18, ox: 8, oy: 9, pitch: 0, yaw: 24, persp: 0 }));
    }
    return r;
  });

  /* ---------------------------------------------------------
     4. CLOSET
     --------------------------------------------------------- */
  grupo = 'closet';
  // carpete roxo com listras de luz (Mode 7)
  def('piso:closet', () => { const b = new Bmp(256, 256), r = R('#241038', '#3a1a52', '#54286c', '#743c86', '#9a5ca4'), o = R('#7a4a1c', '#b87c30', '#e8b858'); b.rect(0, 0, 256, 256, (x, y) => { const q = x & 63, d = Math.abs(((x & 31) - 16)) + Math.abs(((y & 31) - 16)); if (q < 3 || (q > 6 && q < 8)) return D.pick(o, 0.4 + U.hash2(x, y, 1) * 0.3, x, y, 0.6); return D.pick(r, 0.34 + U.hash2(x, y, 4) * 0.14 + (d > 11 && d < 14 ? 0.26 : d < 4 ? 0.2 : 0), x, y, 0.7); }); return KA.gfx.tex(b); });
  // fundo do armário: painéis, nichos com roupa dobrada e sapatos (pouco contraste)
  def('parede:closet', () => {
    const w = 256, b = new Bmp(w, 288), r = R('#160c28', '#24143c', '#362052', '#4a2f69', '#624482'), rnd = U.rng(31), mud = c => C.ramp(C.mix(c, '#3a2458', 0.55), 4, { dark: 0.2, light: 0.12 });
    pinta(b, 0, 0, w, 288, r, (x, y) => { const q = x & 63; return q === 0 ? 0 : q === 1 ? 0.62 : 0.3 + U.noise(x / 2.4, y / 34, 5) * 0.22 + (y < 40 ? -0.1 : 0); });
    const nicho = (x, y, W2, H2, fn) => { b.rect(x, y, W2, H2, (i, j) => D.pick(r, 0.04 + (j - y) / H2 * 0.16, i, j)); fn(x, y + H2); b.rect(x - 2, y + H2, W2 + 4, 4, r[4]); b.rect(x - 2, y + H2 + 3, W2 + 4, 1, r[0]); b.rect(x, y, W2, 2, r[0]); };
    const cores = ['#c84a58', '#4a78c8', '#58a878', '#e0b050', '#9a60c0', '#e0e0f0', '#e08850'];
    for (let i = 0; i < 4; i++) { // roupas dobradas
      nicho(6 + i * 64, 128, 52, 44, (x, yb) => { for (let k = 0; k < 2; k++) { let y = yb; const n = 3 + rnd.int(3); for (let j = 0; j < n; j++) { const c = mud(rnd.pick(cores)), h = 6 + rnd.int(2); y -= h; b.roundRect(x + 3 + k * 25, y, 22, h, 2, (X2, Y2) => D.pick(c, 0.85 - (Y2 - y) / h * 0.7, X2, Y2)); } } });
      nicho(6 + i * 64, 192, 52, 22, (x, yb) => { for (let k = 0; k < 3; k++) { const c = mud(rnd.pick(cores)), X2 = x + 2 + k * 17; b.roundRect(X2, yb - 5, 14, 5, 2, c[1]); b.roundRect(X2 + 7, yb - 11, 7, 9, 2, c[2]); b.rect(X2, yb - 1, 14, 1, r[4]); } }); // sapatos
      nicho(6 + i * 64, 230, 52, 32, (x, yb) => { const c = mud(rnd.pick(cores)); b.rect(x + 6, yb - 22, 40, 22, (X2, Y2) => D.pick(c, 0.7 - (Y2 - yb + 22) * 0.02, X2, Y2)); b.rect(x + 4, yb - 26, 44, 7, c[3]); b.rect(x + 20, yb - 14, 12, 6, r[4]); }); // caixa de chapéu
    }
    b.opaque = true; return b;
  });
  // roupas no cabide: silhueta + dobras pintadas. Âncora no gancho
  const roupa = (tipo, cor, est) => {
    const w = 60, h = 112, b = new Bmp(w, h, 30, 0), c = Array.isArray(cor) ? cor : C.ramp(cor, 5), S = { camisa: [[22, 14], [38, 14], [47, 20], [54, 48], [46, 52], [43, 34], [43, 78], [17, 78], [17, 34], [14, 52], [6, 48], [13, 20]], vestido: [[23, 14], [37, 14], [42, 20], [40, 44], [52, 106], [8, 106], [20, 44], [18, 20]], casaco: [[20, 14], [40, 14], [50, 21], [55, 72], [47, 74], [45, 46], [46, 102], [14, 102], [15, 46], [13, 74], [5, 72], [10, 21]], calca: [[18, 18], [42, 18], [45, 104], [32, 104], [30, 48], [28, 104], [15, 104]] }[tipo];
    b.poly(S, (x, y) => { let t = 0.56 - (x - 30) * 0.011 + Math.sin(x * 0.62 + Math.sin(y * 0.05) * 1.6) * 0.17 * Math.min(1, (y - 10) / 40) - (y - 14) * 0.0022; if (est === 'listra' && ((y >> 2) % 4) === 0) t += 0.34; if (est === 'xadrez' && (((x >> 1) % 5) === 0 || ((y >> 1) % 6) === 0)) t -= 0.24; if (est === 'bola' && U.mod(x, 10) < 3 && U.mod(y + (Math.floor(x / 10) & 1) * 5, 10) < 3) t += 0.42; return D.pick(c, t, x, y, 0.8); });
    if (tipo === 'camisa' || tipo === 'casaco') { b.line(30, 16, 30, tipo === 'casaco' ? 101 : 77, c[0]); for (let y = 26; y < 74; y += 11) b.rect(28, y, 2, 2, c[4]); b.poly([[24, 13], [36, 13], [30, 23]], c[0]); b.line(23, 14, 29, 24, c[4]); b.line(37, 14, 31, 24, c[3]); } if (tipo === 'vestido') { b.rect(19, 42, 22, 3, c[0]); b.rect(19, 41, 22, 1, c[4]); }
    b.outline(); for (const [x0, y0, x1, y1] of [[30, 9, 12, 19], [30, 9, 48, 19]]) if (tipo !== 'vestido') b.line(x0, y0, x1, y1, X.mad[3]); b.line(30, 3, 30, 10, X.inox[3]); b.line(30, 3, 33, 1, X.inox[4]); b.line(33, 1, 35, 4, X.inox[2]); return b;
  };
  def('roupa', () => [roupa('camisa', X.coral, 'listra'), roupa('vestido', X.menta, 'bola'), roupa('casaco', X.madClara), roupa('camisa', X.azul, 'xadrez'), roupa('calca', PAL.jeans), roupa('casaco', X.cinza), roupa('vestido', X.rosa), roupa('camisa', X.branco), roupa('camisa', PAL.shirt, 'bola')]);
  // primeiro plano: mala de viagem e caixas de chapéu passando rente à câmera
  def('fg:malas', () => F.desfoque(foto(m => { m.prism(perfil(-16, 0, 16, 62, 9), -74, 10, M.verm); m.part(); for (const x of [-56, -8]) m.box(x, 31, 0, 8, 64, 35, M.madClara); m.part(); m.limb(-44, 62, 0, -44, 72, 0, 3, 3, M.plast); m.limb(-44, 72, 0, -20, 72, 0, 3, 3, M.plast, { id: m.pid }); m.limb(-20, 72, 0, -20, 62, 0, 3, 3, M.plast, { id: m.pid }); m.part(); m.cyl(52, 20, 0, 36, 40, 'y', M.rosa, M.creme, { seg: 26 }); m.part(); m.cyl(52, 41, 0, 38, 8, 'y', M.creme, M.creme, { seg: 26 }); m.part(); m.cyl(48, 60, 0, 27, 30, 'y', M.azul, M.creme, { seg: 26 }); m.part(); m.cyl(48, 76, 0, 29, 7, 'y', M.creme, M.creme, { seg: 26 }); }, { w: 190, h: 112, ox: 88, oy: 100, outline: false, pitch: 8 }), '#140a26', 0.66, 3));
  // varão, cabide-plataforma, maleiro
  def('varao', () => { const b = new Bmp(128, 8); pinta(b, 0, 1, 128, 6, X.inox, (x, y) => [0.5, 0.95, 0.7, 0.5, 0.3, 0.12][y - 1] + (x === 0 || x === 1 ? -0.2 : 0), 0.4); b.rect(0, 0, 128, 1, PAL.out); b.rect(0, 7, 128, 1, PAL.out); return b; });
  def('cabide', () => foto(m => { for (let i = 0; i < 9; i++) { const a = (-40 + i * 32) * U.DEG, c = (-8 + i * 32) * U.DEG; m.limb(Math.cos(a) * 5, 52 + Math.sin(a) * 5, 0, Math.cos(c) * 5, 52 + Math.sin(c) * 5, 0, 1.4, 1.4, M.metal, { id: m.pid }); } m.limb(0, 47, 0, 0, 36, 0, 1.5, 1.5, M.metal); m.part(); for (const s of [-1, 1]) { m.limb(0, 34, 0, s * 33, 8, 0, 3.6, 3.4, W3[1]); } m.part(); m.box(0, 3, 0, 76, 7, 15, W3[1], { paint: veio(W3, { l: 30 }) }); for (const s of [-1, 1]) { m.part(); m.box(s * 24, 2.6, 0, 6, 9, 17, M.verm); } }, { w: 90, h: 68, ox: 45, oy: 61 }));
  def('maleiro', () => { const b = foto(m => { m.box(0, 0, 0, 160, 9, 34, W2[2], { paint: veio(W2, { l: 60 }) }); m.part(); m.box(0, -1, 17.4, 160, 3, 1, M.ouro); }, { w: 128, h: 22, ox: 64, oy: 10, outline: false, persp: 0 }); b.rect(0, 20, 128, 1, '#0c0618'); return b; });
  def('coluna', () => foto(m => { m.box(0, 80, 0, 12, 176, 22, W2[1], { paint: veio(W2, { v: 1, l: 30 }) }); m.part(); m.box(0, 4, 0, 18, 10, 28, W2[2]); m.part(); m.box(0, 160, 0, 20, 8, 30, W2[2]); }, { w: 30, h: 184, ox: 15, oy: 178, persp: 0 }));
  // gaveteiro: corpo com nichos escuros; a gaveta tem 4 quadros de abertura (sai na direção da tela)
  const GAV = F.GAV = { w: 68, h: 38, col: [-37, 37], lin: [24, 62, 100, 138] };
  def('gaveteiro', () => foto(m => { m.box(0, 82, -4, 160, 164, 30, W2[1], { paint: veio(W2, { v: 1, l: 40 }) }); m.part(); m.box(0, 166, -2, 170, 7, 40, W2[2], { paint: veio(W2, { l: 60 }) }); for (const x of GAV.col) for (const y of GAV.lin) { m.part(); m.box(x, y, 11.2, 66, 34, 0.6, mat(['#0c0618', '#180c26', '#241236'])); } for (const s of [-1, 1]) { m.part(); m.ball(s * 68, 2, 8, [8, 5, 8], W2[0]); } }, { w: 180, h: 188, ox: 90, oy: 180, persp: 0 }));
  def('gaveta', () => [0, 0.34, 0.68, 1].map((k, q) => foto(m => { const z = 12 + k * 34, F2 = fam(X.coral, 0.08); if (k > 0) { m.box(0, 0, z / 2 + 5, 62, 30, z - 8, { all: W2[0], top: mat(['#1c0c28', '#341a44']) }); const cs = [M.verm, M.azul, M.menta, M.ouro, M.branco]; for (let i = 0; i < 7; i++) { m.part(); m.ball(-24 + i * 8, 14.5 + (i % 3), 8 + k * 15, [5.4, 3.4, 8 * k], cs[i % 5]); } } m.part(); m.box(0, 0, z, 68, 35, 4, F2[1], { paint: (x, y) => (Math.abs(x) > 31 || Math.abs(y) > 14.6 ? F2[2] : Math.abs(x) > 29.6 || Math.abs(y) > 13.2 ? F2[0] : null) }); for (const s of [-1, 1]) { m.part(); m.ball(s * 14, 1, z + 4, 3.2, M.ouro); } }, { w: 96, h: 62, ox: 48, oy: 30, pitch: 14, persp: 420 })));
  // cesto de vime com roupa suja (toca de meia-cobra) e malas de viagem
  def('cesto', () => foto(m => { const V = fam(X.madClara, 0.12), pt = (h, nx, ny, nz) => { const a = Math.atan2(nx, nz) * 6, l = Math.floor(h * 8); return V[((Math.floor(a) + l) & 1) * 2]; }; m.limb(0, 4, 0, 0, 34, 0, 18, 21, V[1], { paint: (h, nx, ny, nz) => (h >= 1 && ny > 0.1 ? false : pt(h, nx, ny, nz)) }); m.part(); m.cyl(0, 35, 0, 23, 5, 'y', V[2], mat(['#1c0c18', '#301828']), { seg: 22 }); }, { w: 56, h: 52, ox: 28, oy: 47, pitch: 13 }));
  def('cestoF', () => { const b = get('cesto').crop(0, 17, 56, 35); return b; });   // só a frente do cesto (a cobra sai por trás dela)
  def('barbatana', () => foto(m => { const V = mat(X.verm, { dither: 0.6 }), W = mat(X.creme, { dither: 0.6 }); m.push().rz(18); m.limb(0, -8, 0, -3, 15, 0, 9, 3.4, V, { paint: h => (h > 0.72 ? W : Math.abs(h - 0.34) < 0.09 || Math.abs(h - 0.55) < 0.07 ? W : null) }); m.pop(); m.part(); for (const s of [-1, 1]) { m.ball(4 + s * 3.4, 4, 7.4, [2.6, 3, 1.6], M.olhoB); m.ball(4.6 + s * 3.2, 3.6, 8.8, [1.2, 1.5, 0.6], M.olho); m.limb(4 + s * 1.2, 7, 8.4, 4 + s * 5.4, 8.8, 7.4, 0.7, 0.6, M.olho, { id: m.pid }); } }, { w: 40, h: 44, ox: 20, oy: 32, pitch: 4, persp: 0 }));
  def('mala', () => [X.verm, X.menta].map((c, i) => foto(m => { const K = mat(c, { gloss: 0.2, dither: 0.6 }), w = i ? 46 : 62, h = i ? 40 : 30; m.prism(perfil(-13, 0, 13, h, 5), -w / 2, w / 2, K); for (const s of [-1, 1]) { m.part(); m.box(s * w * 0.28, h / 2, 0, 5, h + 1, 27, M.mad); m.part(); m.box(s * w * 0.28, h * 0.6, 14, 6, 4, 1.4, M.ouro); } m.part(); m.limb(-6, h + 1, 0, -5, h + 5, 0, 1.5, 1.5, M.mad, { id: m.pid }); m.limb(-5, h + 5, 0, 5, h + 5, 0, 1.6, 1.6, M.mad, { id: m.pid }); m.limb(5, h + 5, 0, 6, h + 1, 0, 1.5, 1.5, M.mad, { id: m.pid }); m.part(); m.box(-3, h * 0.4, 13.6, 12, 8, 0.6, M.creme); }, { w: 74, h: 58, ox: 37, oy: 52 })));
  // mar de roupa suja: três fileiras de montes (fundo, meio, frente)
  // peças largadas: meia, cueca de coração, camiseta e calça amassadas
  const peca = (tipo, c, est) => {
    const b = new Bmp(44, 36, 22, 18), S = [[[5, 3], [16, 3], [17, 17], [33, 20], [39, 27], [34, 33], [12, 33], [5, 24]], [[4, 6], [40, 6], [41, 28], [26, 29], [22, 19], [18, 29], [3, 28]], [[14, 3], [30, 3], [42, 12], [37, 19], [32, 15], [32, 33], [12, 33], [12, 15], [7, 19], [2, 12]], [[3, 8], [14, 3], [30, 12], [42, 8], [42, 20], [28, 25], [16, 18], [8, 31], [2, 24]]][tipo];
    b.poly(S, (x, y) => { let t = 0.74 - y * 0.012 - Math.abs(x - 18) * 0.004 + Math.sin(x * 0.55 + y * 0.35) * 0.16; if (est === 1 && (Math.floor((x + y * 0.3) / 4) & 1)) t += 0.26; if (est === 2 && U.mod(x + (Math.floor(y / 7) & 1) * 4, 8) < 3 && U.mod(y, 7) < 3) t += 0.36; return D.pick(c, t, x, y, 0.8); });
    if (tipo === 0) { b.rect(5, 3, 11, 6, (x, y) => D.pick(X.branco, 0.8 - (x & 1) * 0.3, x, y)); b.poly([[32, 21], [39, 27], [34, 33], [29, 33]], (x, y) => D.pick(X.branco, 0.7, x, y)); } if (tipo === 1) { b.rect(4, 6, 36, 4, c[4]); for (const [x, y] of [[11, 17], [30, 14], [32, 23], [9, 24]]) { b.rect(x - 1, y, 5, 1, '#e23040'); b.rect(x - 1, y - 1, 2, 1, '#e23040'); b.rect(x + 2, y - 1, 2, 1, '#e23040'); b.rect(x, y + 1, 3, 1, '#e23040'); b.set(x + 1, y + 2, '#e23040'); } } if (tipo === 2) b.poly([[18, 3], [26, 3], [22, 9]], c[0]);
    return b.outline();
  };
  // gira um Bmp (vizinho mais próximo) para espalhar peças em qualquer ângulo
  const girado = (b, a, s = 1) => { const n = Math.ceil(Math.hypot(b.w, b.h) * s), o = new Bmp(n, n, n >> 1, n >> 1), co = Math.cos(a) / s, si = Math.sin(a) / s; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = x + 0.5 - n / 2, dy = y + 0.5 - n / 2; const c = b.get(Math.floor(dx * co + dy * si + b.w / 2), Math.floor(-dx * si + dy * co + b.h / 2)); if (c) o.px[y * n + x] = c; } return o; };
  F.ferr.girado = girado;
  def('mar', () => { const r = U.rng(66), cs = [X.verm, X.azul, X.menta, X.ouro, X.branco, X.roxo, X.rosa, PAL.jeans, PAL.shirt], ps = []; for (let i = 0; i < 14; i++) { const t = i % 4, c = t === 3 ? PAL.jeans : t === 1 ? X.branco : cs[(i * 5 + 2) % cs.length]; ps.push(girado(peca(t, c, t === 1 || t === 3 ? 0 : i % 3), (r() - 0.5) * 2.6, 1)); }
    return [0, 1, 2].map(k => { const w = 192, h = 78, b = new Bmp(w, h), esc = [0.52, 0.24, 0.06][k]; for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const p = ps[r.int(ps.length)], x = i * 24 + r.int(14) + (j & 1) * 12, y = 20 + j * 13 + r.int(7) - Math.round(Math.sin((x / w) * U.TAU * 2) * 3); for (const d of [-w, 0, w]) b.paste(p, x + d - p.ox, y - p.oy); }
      return b.paint((x, y, c) => { const q = U.clamp01((y - 34) / 34); return C.mix(C.mix(c, '#1a0c30', esc), '#140822', D.on(x, y, (q * 6) % 1) ? Math.min(1, Math.ceil(q * 6) / 6) : Math.floor(q * 6) / 6); }); }); });
  def('lampada', () => foto(m => { m.limb(0, 60, 0, 0, 14, 0, 0.9, 0.9, M.plast); m.part(); m.limb(0, 15, 0, 0, 9, 0, 3, 3.4, M.ouro); m.part(); m.ball(0, 2, 0, [5.6, 6.6, 5.6], luz(['#fff6c0'], { amb: 1 })); m.ball(-1.6, 4, 4, [1.4, 2, 1], luz(['#ffffff'])); }, { w: 20, h: 72, ox: 10, oy: 62, pitch: 0, persp: 0 }).anchor(10, 2));
  // espelho: moldura dourada com vidro vazado (o reflexo é desenhado pela lógica)
  def('espelho', () => { const w = 96, h = 132, b = new Bmp(w, h, 48, h); b.roundRect(0, 0, w, h, 26, (x, y) => { const d = Math.min(x, w - 1 - x, y, h - 1 - y); return D.pick(X.ouro, d < 2 ? 0.8 : d < 5 ? 0.62 - (x + y) * 0.001 + Math.sin((x + y) * 0.5) * 0.12 : 0.24, x, y); }); for (let y = 8; y < h - 8; y++) for (let x = 8; x < w - 8; x++) { const dx = Math.max(20 - (x - 8), x - 8 - (w - 16 - 20), 0), dy = Math.max(20 - (y - 8), 0, y - 8 - (h - 16 - 20)); if (dx * dx + dy * dy < 400) b.px[y * w + x] = 0; } b.ball(48, 4, 8, 6, X.ouro); return b.outline(); });
  // a CALÇA: 8 rotações, grande o bastante para dar zoom
  def('calca', () => [0, 1, 2, 3, 4, 5, 6, 7].map(i => foto(m => calcaM(m, 1.15), { w: 44, h: 50, ox: 22, oy: 22, yaw: i * 45 + 10, pitch: 4, persp: 0 })));
  def('altar', () => foto(m => { const P = fam(X.papelao, 0.1); for (let i = 0; i < 4; i++) { m.part(); m.push().tr(0, 3.4 + i * 6.8, 0).ry(i * 9 - 12); m.box(0, 0, 0, 46 - i * 2, 6, 34, P[1], { paint: (x, y, z) => (Math.abs(y) < 0.7 ? P[0] : y > 2.6 && Math.hypot(x, z) < 9 ? M.verm : null) }); m.pop(); } }, { w: 66, h: 46, ox: 33, oy: 40 }));
  def('sapato', () => foto(m => { const P = fam(X.rosa, 0.08); m.box(0, 8, 0, 30, 16, 20, P[1]); m.part(); m.box(0, 15, 0, 33, 6, 23, P[2]); m.part(); m.box(4, 7, 10.4, 12, 5, 0.4, M.branco); }, { w: 42, h: 26, ox: 21, oy: 22 }));
  // máquina de lavar de abertura frontal: [porta aberta, fechada girando]
  def('lavadora', () => [0, 1].map(k => foto(m => {
    const lat = mat(X.branco, { dither: 0.2 }); m.prism(perfil(-34, 4, 34, 148, 7), -62, 62, lat, { paint: (x, y, z) => (Math.abs(x) > 57 || y < 9 ? M.cinza : null) }); m.part(); m.box(0, 132, 34.6, 116, 24, 1.2, mat(X.cinza, { dither: 0.2 })); m.part(); m.cyl(-40, 132, 36, 8, 5, 'z', M.cromo, M.branco); m.part(); m.box(14, 132, 35.8, 46, 13, 1, mat(['#062010'], { flat: true })); for (let i = 0; i < 4; i++) m.box(-2 + i * 10, 132, 36.6, 5, 7, 0.4, luz(['#50ff90'])); m.part(); m.ball(48, 132, 36, 4.6, M.verm);
    m.part(); m.cyl(0, 66, 32, 46, 8, 'z', M.cromo, M.cinza, { seg: 30 }); m.part(); m.cyl(0, 66, 35, 37, 6, 'z', M.plast, mat(['#050a18', '#0c1a34', '#16305a'], { dither: 1 }), { seg: 28, capPaint: (x, y) => { const q = Math.hypot(x, y - 66 + 66), a = Math.atan2(y, x); return q > 14 && Math.abs(U.mod(q, 8) - 4) < 1.2 && Math.abs(U.mod(a * 5, 1) - 0.5) < 0.18 ? M.cinza : null; } });
    const vid = fam(R('#0c2850', '#1c5290', '#3c8cd0', '#8cccf4', '#e0f8ff'), 0.2, { dither: 0.7 }), reflexo = (x, y) => vid[Math.abs(U.mod(x * 0.8 + y, 46) - 14) < 5 ? 2 : Math.hypot(x, y) > 30 ? 0 : 1];
    if (!k) { m.part(); m.push().tr(-46, 66, 38).ry(-112); m.cyl(44, 0, 0, 42, 7, 'z', M.cromo, vid[1], { seg: 28, capPaint: (x, y) => (Math.hypot(x - 44, y) > 34 ? M.cinza : reflexo(x - 44, y)) }); m.pop(); } else { m.part(); m.cyl(0, 66, 40, 37, 2, 'z', M.cromo, vid[1], { seg: 28, capPaint: (x, y) => reflexo(x, y - 66) }); }
    for (const s of [-1, 1]) { m.part(); m.box(s * 48, 2, 26, 12, 6, 10, M.plast); }
  }, { w: 196, h: 172, ox: 116, oy: 164, pitch: 7, yaw: 0, persp: 700 })));

  /* ---------------------------------------------------------
     5. DENTRO DA MÁQUINA DE LAVAR
     O tambor é um cilindro de verdade: para cada ponto da tela uma
     tabela guarda (ângulo, profundidade, luz). Girar = somar ao
     ângulo; a luz fica parada, como na vida real.
     --------------------------------------------------------- */
  grupo = 'tambor';
  const TB = F.TB = { R: 168, RF: 94, W: 384, H: 392, TW: 1024, TH: 224, N: 8 };
  const ACO = R('#0c1830', '#18294c', '#28436e', '#406496', '#6490bc', '#98c0de', '#d8f0ff'), PAS = R('#1c3a60', '#34649a', '#64a0cc', '#a4d4ec', '#e8fbff');
  // textura aberta do tambor: linhas 0..127 = parede (boca → fundo); 128..223 = disco do fundo (borda → centro)
  def('tambor:base', () => {
    const w = TB.TW, h = TB.TH, b = new Bmp(w, h);
    for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
      let c;
      if (v < 128) {
        const pa = U.mod(u + 60, w / 3) - 60;                       // três pás que levantam a roupa
        if (v > 9 && Math.abs(pa) < 46) { const q = pa / 46; c = Math.abs(q) > 0.94 ? ACO[0] : D.pick(PAS, 0.52 - q * 0.42 + (Math.abs(q) < 0.07 ? 0.3 : 0) + (U.mod(v, 22) < 2 ? -0.16 : 0), u, v, 0.8); }
        else {
          const li = v >> 4, cx = U.mod(u + (li & 1) * 16, 32) - 16, cy = (v & 15) - 8, d = Math.hypot(cx / 6.4, cy / 4.6);
          c = v < 3 ? ACO[6] : v < 6 ? ACO[5] : v < 9 ? ACO[0] : d < 0.78 ? (cy < -1.5 ? '#050b18' : '#0a1428') : d < 1.06 ? (cy > 0 ? ACO[6] : ACO[1]) : D.pick(ACO, 0.56 + U.noise(u / 40, v / 1.6, 3, 0) * 0.16 - 0.06, u, v, 0.8);
        }
      } else {
        const r = 1 - (v - 128) / 95, a = (u / w) * 24, fa = Math.abs(U.mod(a, 1) - 0.5) * 2, an = [0.86, 0.68, 0.5].find(q => Math.abs(r - q) < 0.045), du = (U.mod(a * 1.5, 1) - 0.5) * ((an || 1) * 94 * U.TAU) / 36 / 4.4, dr = an ? (r - an) * 94 / 3.6 : 9;
        if (r < 0.2) c = D.pick(PAS, 0.86 - r * 2.4 + (U.mod(u / w * 3, 1) < 0.5 ? 0.12 : -0.14), u, v, 0.8); else if (r < 0.235) c = ACO[0];
        else if (an && Math.hypot(du, dr) < 0.95) c = '#070f20'; else if (an && Math.hypot(du, dr) < 1.3) c = ACO[dr < 0 ? 6 : 2];
        else c = r > 0.965 ? ACO[1] : D.pick(ACO, 0.5 + (U.mod(u / w * 6, 1) < 0.1 ? 0.24 : U.mod(u / w * 6, 1) < 0.2 ? -0.2 : 0) + (fa - 0.5) * 0.04, u, v, 0.8);
      }
      b.px[v * w + u] = C.of(c);
    }
    return b;
  });
  // 8 níveis de luz da textura (nítida) e uma versão borrada pela velocidade
  const nivel = (c, n) => (n < 5 ? C.mix(c, '#060a1e', 0.74 - n * 0.148) : C.mix(c, '#d4f2ff', (n - 5) * 0.15));
  def('tambor:luz', () => { const b = get('tambor:base'), n = b.px.length, o = new Uint32Array(n * TB.N), m = new Map(); for (let i = 0; i < n; i++) { let t = m.get(b.px[i]); if (!t) { t = []; for (let k = 0; k < TB.N; k++) t.push(nivel(b.px[i], k)); m.set(b.px[i], t); } for (let k = 0; k < TB.N; k++) o[k * n + i] = t[k]; } return o; });
  def('tambor:borrao', () => { const b = get('tambor:base'), w = 128, h = TB.TH, o = new Uint32Array(w * h * TB.N); for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { let r = 0, g = 0, l = 0; for (let q = -36; q < 36; q += 3) { const c = b.px[v * 1024 + ((u * 8 + q) & 1023)]; r += c & 255; g += (c >>> 8) & 255; l += (c >>> 16) & 255; } const c = C.mk(r / 24, g / 24, l / 24); for (let k = 0; k < TB.N; k++) o[(k * h + v) * w + u] = nivel(c, k); } return o; });
  def('tambor:mapa', () => {
    const { W: w, H: h, R: RR, RF, TW, TH, N } = TB, U1 = new Int16Array(w * h), V1 = new Int32Array(w * h).fill(-1), B4 = D.B4;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = x - w / 2 + 0.5, Y = y - h / 2 + 0.5, r = Math.hypot(X, Y); if (r > RR + 2) continue; const a = Math.atan2(Y, X), lz = (X * 0.55 + Y * 0.83) / r; let v, l;
      if (r > RF) { v = Math.min(127, Math.max(0, ((RR / r - 1) / (RR / RF - 1)) * 127)); l = 3.7 + lz * 2.3 - (v / 127) * 1.5 + Math.pow(Math.max(0, lz), 10) * 1.3; } else { v = 128 + (1 - r / RF) * 95; l = 3.1 + (X * 0.55 + Y * 0.83) / RF * 1.0; }
      l = U.clamp(l + (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5, 0, N - 1); const i = y * w + x; U1[i] = Math.floor((a / U.TAU) * TW) & (TW - 1); V1[i] = (Math.round(l) * TH + Math.floor(v)) * TW;
    }
    return { u: U1, v: V1 };
  });
  // moldura parada na frente: borracha da porta, anel cromado e a chapa da máquina
  def('tambor:frente', () => {
    const w = TB.W, h = TB.H, b = new Bmp(w, h, w / 2, h / 2), RR = TB.R, bo = R('#0a0c18', '#161a2e', '#262c48', '#3e4668', '#646e92'), ch = R('#161e34', '#2e3c5c', '#54688c', '#8aa0c0', '#d0e0f0'), pl = R('#141c36', '#202c4e', '#30406a', '#435786', '#5a70a0');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = x - w / 2 + 0.5, Y = y - h / 2 + 0.5, r = Math.hypot(X, Y), d = r - RR; if (d < 0) continue; const l = -(X * 0.5 + Y * 0.8) / r;   // borda convexa: clara em cima
      let c; if (d < 11) { const q = (d - 5.5) / 5.5; c = D.pick(bo, 0.42 + l * q * 0.5 + (Math.abs(q) < 0.16 ? -0.2 : 0) + 0.12, x, y, 0.8); } else if (d < 20) { const q = (d - 15.5) / 4.5; c = D.pick(ch, 0.5 + l * q * 0.55 + (Math.abs(q + l * 0.4) < 0.2 ? 0.3 : 0), x, y, 0.7); } else if (d < 22) c = '#0c1024'; else c = D.pick(pl, 0.62 - (y / h) * 0.3 + (d < 26 ? -0.2 : 0) + U.noise(x / 60, y / 60, 5) * 0.12, x, y, 0.9);
      b.px[y * w + x] = C.of(c);
    }
    for (const [x, y] of [[12, 12], [w - 13, 12], [12, h - 13], [w - 13, h - 13]]) { b.ball(x, y, 5, 5, ch); b.line(x - 3, y - 2, x + 3, y + 2, ch[0]); }
    return b;
  });
  // plataformas: esponja de louça e sabonete
  def('esponja', () => foto(m => { const Y = mat(X.ouro, { dither: 0.8 }), Yb = mat(X.ouro, { amb: -0.22 }), G2 = mat(['#0e3c2c', '#1c6a48', '#34a068', '#7cd48c'], { dither: 1 }); m.prism(perfil(-13, 0, 13, 9, 2.5), -26, 26, Y, { paint: (x, y, z) => (U.noise(x * 0.42, y * 0.6 + z * 0.4, 8) > 0.72 ? Yb : null) }); m.part(); m.box(0, -2, 0, 52, 5, 26, G2, { paint: (x, y, z) => (U.hash2(x * 2 | 0, (y + z) * 2 | 0, 4) > 0.8 ? mat(['#0e3c2c', '#145038']) : null) }); }, { w: 62, h: 34, ox: 31, oy: 20, pitch: 14, persp: 0 }));
  def('sabao', () => foto(m => { const S2 = mat(X.rosa, { gloss: 0.4, shine: 14, dither: 0.6 }); m.prism(perfil(-10, -5, 10, 5, 4.6), -21, 21, S2); m.part(); m.ball(0, 4.6, 0, [13, 1.6, 6], mat(X.rosa, { amb: 0.1 })); }, { w: 50, h: 28, ox: 25, oy: 15, pitch: 14, persp: 0 }));
  // trava da porta: [fechada, piscando, aberta]; a base aponta para fora
  def('trava', () => [0, 1, 2].map(k => foto(m => { const c = k === 2 ? ['#0a5a2a', '#28d860', '#c0ffd0'] : k ? ['#a01020', '#ff5040', '#ffd8b0'] : ['#5a0814', '#d02434', '#ff8a70']; m.box(0, -10, 0, 30, 9, 12, M.plast); m.part(); m.prism(perfil(-6, -6, 6, 11, 4), -12, 12, M.cromo); m.part(); m.ball(0, 3, 6, [7.6, 7.6, 4], mat(c, { flat: false, amb: 0.32, gloss: 0.5, prio: 2 })); m.part(); if (k < 2) { m.limb(-7, 11, 0, -7, 17, 0, 2, 2, M.metal, { id: m.pid }); m.limb(7, 11, 0, 7, 17, 0, 2, 2, M.metal, { id: m.pid }); m.limb(-7, 17, 0, 7, 17, 0, 2.2, 2.2, M.metal, { id: m.pid }); } else { m.limb(-7, 11, 0, -13, 15, 0, 2, 2, M.metal, { id: m.pid }); } }, { w: 42, h: 42, ox: 21, oy: 24, pitch: 0, persp: 0 })));
  // meia-piranha (peixe-meia com dentes) e meia solta girando
  def('piranha', () => [0, 1].map(k => foto(m => {
    const V = mat(X.verm, { dither: 0.6 }), W = mat(X.creme, { dither: 0.6 }); m.limb(0, 0, -9, 0, 0, 5, 6, 8.4, V, { paint: h => (Math.floor(h * 6) & 1 ? W : null) }); m.part(); m.push().tr(0, 0, -14).ry(k ? 24 : -24); m.limb(0, 0, 0, 0, 7, -8, 2.4, 4, W, { id: m.pid }); m.limb(0, 0, 0, 0, -7, -8, 2.4, 4, W, { id: m.pid }); m.pop();
    m.part(); m.ball(0, k ? -3.4 : -2.4, 10, [4.6, k ? 4.4 : 1.8, 5], M.boca); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { m.limb(s * 1 + s * i * 1.5, k ? 0.4 : -0.6, 13 - i * 1.6, s * 1 + s * i * 1.5, k ? -2.4 : -2.2, 13.4 - i * 1.6, 0.9, 0.3, M.brilho, { id: m.pid }); m.limb(s * 1 + s * i * 1.5, k ? -7.4 : -4.4, 12.6 - i * 1.6, s * 1 + s * i * 1.5, k ? -5 : -3, 13 - i * 1.6, 0.9, 0.3, M.brilho, { id: m.pid }); }
    for (const s of [-1, 1]) { m.part(); m.ball(s * 5.4, 4.6, 5, [2.4, 3.2, 3], M.olhoB); m.ball(s * 6.6, 4.4, 6.4, [1, 1.7, 1.4], M.olho); m.limb(s * 5, 8.4, 2.6, s * 5.4, 6.2, 8.4, 0.9, 0.7, V, { id: m.pid }); } m.part(); m.limb(0, 7, 0, 0, 13, -5, 2.4, 1, W);
  }, { w: 48, h: 36, ox: 24, oy: 18, yaw: 68, pitch: 4, persp: 0 })));
  def('meiaSolta', () => [X.verm, X.azul, X.menta].map((c, i) => { const b = peca(0, c, 1); for (const x of [24, 32]) { b.ellipse(x, 25, 3, 3.6, '#ffffff'); b.rect(x - 1, 25, 2, 2, '#141824'); b.line(x - 3, 21, x + 2, 22 + (x > 28 ? -1 : 1), '#20141c'); } return b; }));
  // patinho de borracha: plataforma que boia
  def('pato', () => foto(m => { const A2 = mat(['#a85c08', '#e89a10', '#ffcc30', '#ffe878', '#fffbd0'], { gloss: 0.4, shine: 14, dither: 0.6 }), B2 = mat(['#a02c08', '#f0641c', '#ffa04c'], { dither: 0.3 }); m.ball(-2, 7, 0, [19, 10, 13], A2); m.limb(-16, 9, 0, -23, 15, 0, 5, 2, A2); m.part(); m.ball(12, 21, 0, [9, 9, 9], A2); m.part(); m.limb(19, 20, 0, 25, 19.4, 0, 3.4, 2.2, B2); m.part(); for (const s of [-1, 1]) { m.ball(15.4, 23.4, s * 6.4, [1.7, 2.2, 1.8], M.olho); m.ball(15, 24.2, s * 8, 0.8, M.brilho); } m.part(); m.ball(-4, 9, 11.4, [9, 5, 3.4], A2); }, { w: 58, h: 42, ox: 27, oy: 36, pitch: 8, persp: 0 }));

  /* ---------------------------------------------------------
     6. COZINHA
     Azulejo verde-azulado com faixa pintada à mão, armários claros
     e aparelhos coloridos dos anos 50.
     --------------------------------------------------------- */
  grupo = 'cozinha'; F.arte.cozinha.push('f1:vista');
  def('piso:cozinha', () => { const b = new Bmp(256, 256), c1 = R('#8a7460', '#c4ac8c', '#e8d6b4', '#f8ecd0'), c2 = R('#6e2a2c', '#a03c38', '#c85c4c', '#e4866c'); b.rect(0, 0, 256, 256, (x, y) => { const q = x & 31, p = y & 31, r = ((x >> 5) + (y >> 5)) & 1 ? c1 : c2; if (q === 0 || p === 0) return '#54302c'; const br = Math.abs(U.mod(q + p * 0.7, 32) - 14) < 3 ? 0.16 : 0; return D.pick(r, 0.5 + (q < 3 || p < 3 ? 0.2 : 0) - (q > 29 || p > 29 ? 0.2 : 0) + br + U.noise(x / 14, y / 14, 6, 0) * 0.16 - 0.08, x, y, 0.8); }); return KA.gfx.tex(b); });
  // parede: pintura creme em cima, faixa de azulejo decorado e azulejo liso embaixo (336 px de altura; o y 0 é 48 px acima do mundo)
  def('parede:cozinha', () => {
    const w = 256, b = new Bmp(w, 336), t = R('#173c4c', '#235464', '#33707c', '#4c9094', '#74b2aa', '#a4d2c2'), p = R('#8a5a34', '#b07c44', '#d2a25c', '#e8c480', '#f8e2a8'), z = R('#2a3f8c', '#4468bc', '#c8dcec', '#f0f8fc');
    pinta(b, 0, 0, w, 130, p, (x, y) => 0.42 + y * 0.0022 + U.noise(x / 50, y / 40, 5) * 0.1 + (y < 60 ? (y - 60) * 0.006 : 0));
    pinta(b, 0, 120, w, 9, X.creme, (x, y) => [1, 0.8, 0.7, 0.6, 0.6, 0.5, 0.4, 0.2, 0][y - 120], 0.5);
    b.rect(0, 129, w, 207, (x, y) => { const q = x & 15, u = (y - 129) & 15; if (!q || !u) return t[1]; return D.pick(t, 0.5 + (q === 1 || u === 1 ? 0.24 : q > 13 || u > 13 ? -0.14 : 0) + (U.hash2(x >> 4, (y - 129) >> 4, 5) - 0.5) * 0.16 + (Math.abs(q + u - 10) < 2 ? 0.12 : 0) - (y - 129) * 0.0012, x, y, 0.7); });
    for (let i = 0; i < 8; i++) { const x0 = i * 32, y0 = 177; b.rect(x0, y0, 32, 32, (x, y) => { const a = x - x0 - 15.5, c = y - y0 - 15.5, d = Math.hypot(a, c), an = Math.atan2(c, a), m = Math.max(Math.abs(a), Math.abs(c)); if (m > 15) return z[0]; const pet = Math.abs(Math.sin(an * 2)) * 11 + 2.5, est = Math.abs(Math.cos(an * 2)) * 6 + 5; if (d < 3) return X.ouro[3]; if (d < est) return D.pick(z, 0.5 - d * 0.03, x, y, 0.6); if (d < pet + 1.4 && d > pet - 0.6) return z[1]; if (Math.hypot(Math.abs(a) - 15, Math.abs(c) - 15) < 6.5) return z[(x + y) & 1]; return D.pick(z, 0.84 - (m > 13 ? 0.12 : 0), x, y, 0.5); }); }
    pinta(b, 0, 308, w, 12, X.madEsc, (x, y) => (y === 308 ? 0.95 : 0.6 - (y - 308) * 0.05), 0.5); b.rect(0, 320, w, 16, '#1c1018'); b.opaque = true; return b;
  });
  // janela com cortininha xadrez (vidro transparente)
  def('janela:coz', () => {
    const w = 128, h = 116, b = new Bmp(w, h, 64, 0), B = X.branco; b.bevel(0, 6, w, h - 14, B); b.bevel(5, 11, w - 10, h - 24, B, { base: 2 }); b.rect(2, h - 11, w - 4, 11, (x, y) => D.pick(B, 0.9 - (y - h + 11) * 0.07, x, y));
    for (const x of [9, 66]) { b.frame(x - 1, 14, 55, h - 30, B[0]); for (let j = 15; j < h - 17; j++) for (let i = x; i < x + 53; i++) b.px[j * w + i] = 0; b.rect(x, 56, 53, 3, (i, j) => B[j === 56 ? 4 : j === 57 ? 3 : 0]); }
    const V = R('#7a1c28', '#c03a40', '#f07868', '#fff0e0'); for (const s of [0, 1]) for (let x = 0; x < 62; x++) { const X2 = s ? w - 1 - x : x, on = Math.sin(x * 0.5) * 0.2, fim = 34 + Math.round(Math.pow(1 - x / 62, 1.6) * 44) + ((x >> 2) & 1); for (let y = 8; y < fim; y++) { const xd = ((X2 >> 2) & 1) + ((y >> 2) & 1); b.set(X2, y, C.of(D.pick(V, [0.95, 0.62, 0.3][xd] + on * 0.7 - (y > fim - 3 ? 0.25 : 0), X2, y, 0.7))); } }
    b.rect(0, 3, w, 5, (x, y) => X.ouro[[4, 3, 2, 1, 0][y - 3]]); b.ball(2, 5.5, 4, 5, X.ouro); b.ball(w - 3, 5.5, 4, 5, X.ouro); return b.outline();
  });
  // armário de parede com louça, relógio-galo e ganchos com panelas
  def('armario', () => [0, 1].map(i => foto(m => {
    m.box(0, 34, 0, 116, 68, 26, W3[1], { paint: veio(W3, { v: 1, l: 58 }) }); m.part(); m.box(0, 70, 1, 124, 5, 32, W3[2]); m.part(); m.box(0, -1, 0, 120, 4, 28, W3[0]);
    for (let k = 0; k < 2; k++) { const x = -29 + k * 58; m.part(); if ((k + i) & 1) { m.box(x, 34, 12.6, 52, 60, 2, W3[2], { paint: veio(W3, { v: 1, l: 60 }) }); m.part(); m.box(x, 34, 14.4, 38, 46, 1, W3[1], { paint: veio(W3, { v: 1, l: 60 }) }); m.part(); m.ball(x + (k ? -21 : 21), 30, 16, 2.2, M.ouro); } else { m.box(x, 34, 12.6, 52, 60, 1, mat(['#1a1424', '#2c2238'], { dither: 1 })); for (let s = 0; s < 2; s++) { m.part(); m.box(x, 10 + s * 27, 13.6, 50, 3, 3, W3[2]); for (let q = 0; q < 3; q++) { m.part(); const cx = x - 16 + q * 16, cy = 12 + s * 27; if ((q + s + i) & 1) { m.limb(cx, cy, 14, cx, cy + 9, 14, 4.4, 5.4, [M.verm, M.azul, M.ouro][(q + i) % 3]); } else m.cyl(cx, cy + 9, 13.6, 8, 1.4, 'z', M.branco, M.branco, { capPaint: (X2, Y2) => { const d = Math.hypot(X2 - cx, Y2); return d > 5 && d < 6.6 ? M.azul : null; } }); } } } }
  }, { w: 136, h: 88, ox: 68, oy: 76, pitch: -4, persp: 0 })));
  // galo de louça num prato de madeira (enfeite de parede)
  def('galo', () => foto(m => { m.push().sc(0.84); m.cyl(0, 2, -9, 35, 3, 'z', W2[1], W1[1], { seg: 34, capPaint: (x, y) => { const q = Math.hypot(x, y - 2); return q > 30 && q < 32 ? M.ouro : q < 30 ? (U.mod(Math.atan2(y - 2, x) * 8 / Math.PI, 2) < 1 ? W3[1] : W3[2]) : null; } }); m.part(); m.ball(0, -2, 0, [18, 15, 5], M.branco); m.limb(9, 5, 0, 14, 17, 0, 8, 5.4, M.branco); m.part(); for (let i = 0; i < 4; i++) m.limb(-13, 3, -2, -24 + i * 3, 11 + i * 5, -3, 5, 2.4, [M.verm, M.azul, M.menta, M.ouro][i], { id: m.pid + (i % 2) }); m.part(); for (const [x, y] of [[11, 24], [15, 25], [19, 22]]) m.ball(x, y, 0, 3, M.verm); m.part(); m.limb(19, 17, 2, 25, 15, 2, 2.6, 0.8, M.ouro); m.part(); m.ball(16, 18.6, 5, [1.4, 1.8, 1], M.olho); m.part(); m.ball(17, 10, 3, [2.4, 4, 2], M.verm); m.part(); for (const [x, y] of [[-6, -1], [0, 2], [5, -4], [-1, -7]]) m.ball(x, y, 5, [2, 2, 0.8], M.azul); for (const s2 of [-1, 1]) m.limb(s2 * 5, -16, 0, s2 * 5, -22, 1, 1.4, 1.2, M.ouro); m.pop(); }, { w: 66, h: 66, ox: 33, oy: 34, pitch: 0, persp: 0 }));
  // banquinho de cozinha
  def('banco', () => foto(m => { m.box(0, 24, 0, 30, 5, 24, M.verm); for (const x of [-10, 10]) for (const z of [-7, 7]) { m.part(); m.limb(x * 1.15, 0, z, x, 22, z, 2, 2.2, W3[1]); } m.part(); m.limb(-10, 9, 7, 10, 9, 7, 1.4, 1.4, W3[0]); }, { w: 42, h: 38, ox: 21, oy: 33 }));
  // relógio cuco: casinha com porta fechada [0] e com o passarinho para fora [1] (o pêndulo é desenhado pela lógica)
  def('cuco', () => [0, 1].map(k => foto(m => {
    m.box(0, 24, 0, 40, 46, 12, W1[1], { paint: veio(W1, { v: 1, l: 8 }) }); m.part(); m.box(0, 51, -1, 30, 10, 10, W1[0]); m.box(0, 58, -1, 14, 8, 10, W1[0]); m.part(); m.box(0, 0, 0, 46, 4, 16, W1[2]); for (const s of [-1, 1]) { m.part(); m.push().tr(s * 14, 55, 1).rz(-s * 38); m.box(0, 0, 0, 38, 5, 20, M.verm, { paint: (x, y, z) => (Math.abs(U.mod(x, 7) - 3.5) < 0.7 ? M.creme : null) }); m.pop(); }
    m.part(); m.cyl(0, 18, 7, 12.4, 3, 'z', M.ouro, mat(X.creme, { amb: 0.22, dither: 0.3 }), { seg: 24, capPaint: (x, y) => { y -= 18; const a = Math.atan2(y, x), q = Math.hypot(x, y); return (q > 8.6 && q < 11 && Math.abs(U.mod(a / (U.TAU / 12) + 0.5, 1) - 0.5) < 0.13) || (Math.abs(x - y * 0.2) < 0.9 && y > 0 && y < 8) || (Math.abs(y + x * 0.4) < 0.9 && x < 0 && x > -6) ? M.olho : null; } });
    for (const [x, y] of [[-17, 38], [17, 38], [-17, 8], [17, 8]]) { m.part(); m.ball(x, y, 6, [4, 3, 2], mat(PAL.leaf)); } m.part(); m.box(0, 41, 6.2, 15, 15, 1, k ? mat(['#100818', '#1c1028'], { dither: 1 }) : W3[2], k ? undefined : { paint: x => (Math.abs(x) < 0.7 ? M.madEsc : null) });
    if (k) { for (const s of [-1, 1]) { m.part(); m.push().tr(s * 8, 41, 7).ry(-s * 62); m.box(s * 4, 0, 0, 8, 15, 1.4, W3[2]); m.pop(); } m.part(); m.limb(0, 38, 6, 0, 39, 18, 1.6, 1.6, M.metal); m.part(); m.ball(0, 42, 21, [6, 6, 6.4], M.ouro); m.part(); m.ball(0, 48, 22, [4.4, 4.2, 4.4], M.ouro); m.part(); m.limb(0, 47, 26, 0, 46, 32, 1.8, 0.6, M.verm); for (const s of [-1, 1]) { m.part(); m.ball(s * 2.4, 49, 25.4, [1.1, 1.4, 0.8], M.olho); m.part(); m.ball(s * 6, 42, 20, [1.6, 3.6, 4.4], M.coral); } }
  }, { w: 74, h: 84, ox: 37, oy: 76, yaw: k ? 24 : 24, pitch: 4 })));
  // prateleira de potes com rótulo
  def('potes', () => { const b = foto(m => { m.box(0, 0, 0, 132, 5, 26, W1[1], { paint: veio(W1, { l: 40 }) }); for (const s of [-1, 1]) { m.part(); m.limb(s * 52, -14, -8, s * 52, -3, 8, 1.6, 1.6, M.metal); m.limb(s * 52, -14, -8, s * 52, -2, -8, 1.6, 1.6, M.metal, { id: m.pid }); } [[-48, M.coral], [-16, M.menta], [16, M.azul], [48, M.ouro]].forEach(([x, c], i) => { m.part(); m.cyl(x, 17 + (i & 1) * 2, 0, 13, 29 + (i & 1) * 4, 'y', c, c, { seg: 22 }); m.part(); m.cyl(x, 34 + (i & 1) * 4, 0, 14, 5, 'y', M.creme, M.creme, { seg: 22 }); m.part(); m.ball(x, 39 + (i & 1) * 4, 0, [4, 3, 4], M.madClara); }); }, { w: 150, h: 72, ox: 75, oy: 54, pitch: 5 }); ['SAL', 'CHÁ', 'PÓ', '???'].forEach((t, i) => { const x = 27 + i * 32, y = 31 - (i & 1); b.rect(x - 10, y - 1, 20, 11, (X2, Y2) => D.pick(X.creme, 0.92 - (X2 - x) * 0.012, X2, Y2)); b.text(t, x, y + 1, '#4a2418', { align: 'center' }); }); return b; });
  // trança de alho pendurada
  def('alho', () => foto(m => { m.limb(0, 0, 0, 0, -60, 0, 2, 1.6, M.madClara, { paint: h => (Math.floor(h * 14) & 1 ? M.madEsc : null) }); for (let i = 0; i < 9; i++) { const s = i & 1 ? 1 : -1, y = -8 - i * 6; m.part(); m.ball(s * 6, y, 2, [6.4, 6, 6], i % 3 === 2 ? M.rosa : M.creme); m.part(); m.limb(s * 4, y + 4, 2, 0, y + 9, 2, 1.8, 1, M.creme); } }, { w: 34, h: 78, ox: 17, oy: 6, pitch: 0, persp: 0 }));
  // aviso que ninguém respeita
  def('quadro:pinguim', () => quadro(82, 58, X.madClara, (x, y) => D.pick(R('#e8f4ff', '#ffffff'), 0.6, x, y), b => { b.text('PROIBIDO', 41, 8, '#c02838', { align: 'center' }); const X0 = 41, Y0 = 32; b.ellipse(X0, Y0, 13, 13, '#d83040'); b.ellipse(X0, Y0, 11, 11, '#ffffff'); b.ellipse(X0, Y0, 7, 9, '#2a2c4c'); b.ellipse(X0, Y0 + 2, 4, 6, '#ffffff'); b.rect(X0 - 5, Y0 + 9, 4, 2, '#ffb030'); b.rect(X0 + 2, Y0 + 9, 4, 2, '#ffb030'); b.rect(X0 - 2, Y0 - 4, 1, 2, '#ffffff'); b.rect(X0 + 1, Y0 - 4, 1, 2, '#ffffff'); b.rect(X0 - 1, Y0 - 2, 2, 1, '#ffb030'); for (let i = -7; i <= 7; i++) b.rect(X0 + i, Y0 + i - 1, 2, 2, '#d83040'); b.text('PINGUIM', 41, 46, '#2a2c4c', { align: 'center' }); }));
  // pia comprida: gabinete, tampo de pedra, cuba, escorredor e detergente (tampo a 62 px)
  def('pia', () => foto(m => {
    const V = mat(X.menta, { dither: 0.6 }), V2 = mat(X.menta, { amb: 0.08, dither: 0.6 }), gr = fam(R('#2c2a3c', '#4e4a62', '#7c7690', '#b0a8bc', '#e4dce8'), 0.16, { dither: 0.6 }); m.box(0, 5, -2, 244, 10, 32, M.plast); m.part(); m.box(0, 31, 0, 252, 48, 38, V);
    for (let i = 0; i < 5; i++) { const x = -100 + i * 50; m.part(); if (i === 2) { for (let q = 0; q < 3; q++) { m.part(); m.box(x, 16 + q * 15, 19.4, 44, 12.6, 1.6, V2); m.part(); m.box(x, 18 + q * 15, 21, 16, 2, 2, M.ouro); } } else { m.box(x, 31, 19.4, 44, 43, 1.6, V2); m.part(); m.box(x, 31, 20.6, 32, 31, 1, V); m.part(); m.ball(x + (i & 1 ? -17 : 17), 38, 22, 2.2, M.ouro); } }
    m.part(); m.box(0, 58.5, 1, 260, 7, 44, gr[1], { paint: (x, y, z) => { const n = U.hash2(x | 0, (y + z * 1.3) | 0, 9); return n > 0.86 ? gr[2] : n < 0.12 ? gr[0] : null; } }); m.part(); m.box(-14, 62.2, 2, 62, 0.6, 30, M.cromo); m.part(); m.box(-14, 62.6, 2, 54, 0.6, 23, mat(R('#1c2434', '#38445c', '#6a7a94'), { dither: 1 }));
    m.part(); for (let i = 0; i < 5; i++) m.limb(62 + i * 9, 62, -8, 62 + i * 9, 74, -8, 0.8, 0.8, M.metal, { id: m.pid }); m.limb(60, 66, 6, 102, 66, 6, 1, 1, M.metal, { id: m.pid }); m.limb(60, 72, -9, 102, 72, -9, 1, 1, M.metal, { id: m.pid }); for (let i = 0; i < 4; i++) { m.part(); m.cyl(66 + i * 10, 73, -2, 11, 1.8, 'x', M.branco, M.branco); }
    m.part(); m.limb(-66, 62, 0, -66, 74, 0, 6, 5, mat(['#0a5a20', '#1c9a38', '#50d864', '#b0ffa8'], { gloss: 0.4, dither: 0.6 })); m.part(); m.limb(-66, 78, 0, -66, 82, 0, 2, 2, M.verm); m.part(); m.box(-84, 65, 6, 14, 6, 9, M.ouro);
  }, { w: 276, h: 112, ox: 138, oy: 104 }));
  // torneira alta de duas pontas com registro vermelho (água fervendo); bico em (0, 0)
  def('torneira', () => foto(m => { const c = M.cromo; m.limb(26, -38, 0, 26, 6, 0, 3.6, 3.4, c); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI, b2 = ((i + 1) / 8) * Math.PI; m.limb(13 + Math.cos(a) * 13, 6 + Math.sin(a) * 13, 0, 13 + Math.cos(b2) * 13, 6 + Math.sin(b2) * 13, 0, 3.4, 3.4, c, { id: m.pid }); } m.limb(0, 6, 0, 0, 2, 0, 3.6, 4.4, c, { id: m.pid }); m.part(); m.cyl(26, -36, 0, 7, 5, 'y', c); m.part(); m.limb(26, -20, 2, 26, -20, 9, 2.4, 2.4, c); m.part(); m.limb(20, -20, 10, 32, -20, 10, 2.6, 2.6, M.verm); m.limb(26, -26, 10, 26, -14, 10, 2.6, 2.6, M.verm, { id: m.pid }); }, { w: 52, h: 72, ox: 12, oy: 26, pitch: 4, persp: 0 }));
  // fogão industrial: 4 bocas, forno aceso com pão de queijo dentro (mesa a 66 px)
  def('fogao', () => foto(m => {
    const pqC = luz(['#ffe898']), pqE = luz(['#f0a83c']);
    const V = mat(X.verm, { gloss: 0.25, dither: 0.5 }), fo = mat(['#401008', '#a03810', '#f08c28', '#ffd870'], { flat: true, amb: 0.4, prio: 1.4 }); for (const s of [-1, 1]) for (const z of [-12, 14]) { m.part(); m.box(s * 86, 4, z, 8, 9, 8, M.plast); } m.part(); m.box(0, 34, 0, 192, 54, 38, V); m.part(); m.box(0, 62.5, 1, 198, 6, 44, M.cromo);
    for (const s of [-1, 1]) { m.part(); m.box(s * 46, 28, 19.4, 80, 33, 2, V); m.part(); m.box(s * 46, 27, 20.8, 62, 21, 1, fo, { paint: (x, y) => { const d = Math.hypot(U.mod(x + 56, 12.4) - 6.2, (y + 3.6) * 1.15); return d < 4.6 ? (y > -2.6 ? pqC : pqE) : Math.abs(y + 8.6) < 0.9 ? M.plast : null; } }); m.part(); m.limb(s * 46 - 32, 42, 24, s * 46 + 32, 42, 24, 1.8, 1.8, M.cromo); }
    for (let i = 0; i < 6; i++) { m.part(); m.cyl(-75 + i * 30, 53, 21, 4, 4, 'z', M.plast, M.plast); m.part(); m.box(-75 + i * 30, 54.4, 23.4, 1.2, 4, 0.6, M.brilho); }
    for (let i = 0; i < 4; i++) { const x = -69 + i * 46; m.part(); m.cyl(x, 66, 2, 9, 2, 'y', M.plast); m.part(); m.box(x, 67, 2, 34, 1.6, 2.4, M.plast); m.box(x, 67, 2, 2.4, 1.6, 30, M.plast, { id: m.pid }); m.box(x, 67, -11, 34, 1.6, 2.4, M.plast, { id: m.pid }); m.box(x, 67, 15, 34, 1.6, 2.4, M.plast, { id: m.pid }); }
  }, { w: 214, h: 92, ox: 107, oy: 84 }));
  // coifa de cobre, pendurada (borda de baixo em y = 0)
  def('coifa', () => foto(m => { const c = mat(['#3c1408', '#7c3416', '#b86030', '#e8985c', '#ffd8a8'], { gloss: 0.5, shine: 16, dither: 0.5 }); const cE = mat(['#3c1408', '#7c3416', '#b86030', '#e8985c', '#ffd8a8'], { gloss: 0.5, shine: 16, dither: 0.5, amb: -0.24 }), ch = (x, y, z) => (U.mod(x + 96, 48) < 1.6 ? M.madEsc : Math.hypot(U.mod(x + 96, 48) - 5, U.mod(y, 34) - 6) < 1.6 ? M.ouro : Math.abs(U.mod(x * 0.5 + y, 64) - 20) < 7 ? c : cE); m.prism([[-26, 0], [26, 0], [26, 9], [12, 46], [-14, 46], [-26, 9]], -96, 96, cE, { paint: ch }); m.part(); m.box(0, 74, -2, 56, 60, 22, cE, { paint: (x, y) => (Math.abs(y - 12) < 1.4 || Math.abs(y + 12) < 1.4 ? M.madEsc : Math.abs(x + 12) < 5 ? c : null) }); m.part(); m.box(0, 4, 0, 200, 7, 58, mat(['#5a2c10', '#a0602c', '#e0a860', '#ffe0a8'], { gloss: 0.4 })); for (let i = 0; i < 5; i++) { m.part(); m.ball(-76 + i * 38, 4, 30, 2, M.ouro); } }, { w: 220, h: 128, ox: 110, oy: 116, pitch: -5, persp: 900 }));
  // panela de pressão no fogareiro: tampa a ~92 px; válvula no centro
  def('panela', () => foto(m => {
    for (const s of [-1, 1]) for (const z of [-12, 12]) { m.part(); m.limb(s * 24, 0, z, s * 21, 16, z, 2.6, 2.6, M.plast); } m.push().tr(0, -14, 0); m.part(); m.box(0, 32, 0, 60, 6, 36, M.plast); m.part(); m.cyl(0, 36, 0, 16, 4, 'y', M.verm);
    m.part(); m.cyl(0, 58, 0, 30, 38, 'y', M.cromo, M.cromo, { seg: 26 }); m.part(); m.cyl(0, 79, 0, 32.5, 5, 'y', M.metal, M.metal, { seg: 26 }); m.part(); m.ball(0, 81, 0, [30, 8, 30], M.cromo); for (const s of [-1, 1]) { m.part(); m.limb(s * 30, 74, 0, s * 47, 76, 0, 4.4, 4, M.plast); } m.part(); m.limb(-15, 86, 8, 15, 86, 8, 3.6, 3.6, M.plast);
    m.part(); m.box(0, 60, 30.4, 24, 13, 1, M.ouro); m.part(); m.box(0, 60, 31, 18, 7, 0.6, M.verm); m.pop();
  }, { w: 116, h: 112, ox: 58, oy: 104 }));
  def('valvula', () => foto(m => { m.limb(0, 0, 0, 0, 6, 0, 2, 2, M.metal); m.part(); m.cyl(0, 9, 0, 5.4, 6, 'y', M.plast); m.part(); m.limb(0, 12, 0, 0, 15, 0, 2.6, 1.6, M.verm); }, { w: 18, h: 26, ox: 9, oy: 21, pitch: 6, persp: 0 }));
  // geladeira arredondada (topo a 196 px)
  def('geladeira', () => foto(m => {
    const V = mat(X.azul, { gloss: 0.4, shine: 20, dither: 0.5 }); for (const s of [-1, 1]) { m.part(); m.box(s * 42, 4, 8, 12, 9, 16, M.plast); } m.part(); m.prism(perfil(-28, 8, 28, 196, 15, 4), -55, 55, V); m.part(); m.box(0, 128, 28.6, 104, 2.4, 1.2, mat(['#0c1434', '#1c2c60'])); m.part(); m.box(0, 186, 27, 40, 8, 2, M.cromo);
    for (const [y, l] of [[148, 28], [104, 34]]) { m.part(); m.limb(-42, y - l / 2, 33, -42, y + l / 2, 33, 3.2, 3.2, M.cromo); for (const s of [-1, 1]) m.limb(-42, y + s * l / 2, 33, -42, y + s * l / 2, 28, 2.4, 2.4, M.cromo, { id: m.pid }); }
    m.part(); m.push().tr(12, 158, 29.4).rz(-5); m.box(0, 0, 0, 34, 24, 0.8, mat(X.creme, { amb: 0.14 }), { paint: (x, y) => (U.mod(y, 5) < 1.2 && Math.abs(x) < 13 ? M.cinza : null) }); m.part(); m.ball(0, 11, 1, 3, M.verm); m.pop(); m.part(); m.push().tr(-6, 92, 29.4).rz(6); m.box(0, 0, 0, 30, 38, 0.8, mat(['#c8a028', '#ffe070', '#fff4b0'], { amb: 0.1 }), { paint: (x, y) => (U.mod(y, 6) < 1.4 && Math.abs(x) < 11 ? M.madEsc : null) }); m.part(); m.ball(0, 18, 1, 3, M.menta); m.pop();
    for (const [x, y, c] of [[34, 110, M.coral], [40, 88, M.ouro], [28, 72, M.menta], [38, 160, M.rosa], [6, 60, M.verm]]) { m.part(); m.ball(x, y, 29.4, [3.6, 3.6, 1.6], c); }
  }, { w: 134, h: 218, ox: 67, oy: 208, persp: 1200 }));
  // o PINGUIM de geladeira: três poses de cabeça (olha para a esquerda, frente, direita) e uma de susto
  def('pinguim', () => [-1, 0, 1, 2].map(k => foto(m => {
    const P = mat(R('#10101e', '#20223a', '#383c60', '#646c98', '#a4b0d8'), { gloss: 0.6, shine: 22, dither: 0.3 }), B = mat(X.branco, { gloss: 0.4, dither: 0.3 }); m.ball(0, 13, 0, [12, 14, 10.5], P); m.part(); m.ball(0, 12, 4.6, [9, 11.4, 7], B); for (const s of [-1, 1]) { m.part(); if (k === 2) m.limb(s * 10, 18, 0, s * 19, 25, 0, 3, 2, P); else m.limb(s * 10.6, 19, 0, s * 12.6, 8, 1, 3, 2.2, P); m.part(); m.ball(s * 5, 1, 7, [5, 2, 6], M.ouro); }
    m.push().tr(0, 27, 0).ry(k === 2 ? 0 : k * 52); m.part(); m.ball(0, 5, 0, [9.4, 9, 9], P); for (const s of [-1, 1]) { m.part(); m.ball(s * 3.7, 5, 6.4, [4, 4.6, 3], B, { id: m.pid }); m.part(); m.ball(s * 3.4, 5.4, 9, k === 2 ? [2.2, 2.4, 1.2] : [1.3, 2, 1], M.olho); } m.part(); m.limb(0, 2, 8, 0, 1, 13, 2.6, 0.9, M.ouro); m.part(); m.limb(-8, -3, 0, 8, -3, 0, 4, 4, M.verm); m.ball(0, -3, 7, [3, 3, 2], M.verm, { id: m.pid }); m.pop();
  }, { w: 46, h: 50, ox: 23, oy: 46, pitch: 6, persp: 0 })));
  // mesa com toalha xadrez e café da manhã; cadeira
  def('mesaCoz', () => foto(m => {
    for (const s of [-1, 1]) for (const z of [-14, 14]) { m.part(); m.limb(s * 60, 0, z, s * 58, 48, z, 3, 4, W3[1]); } m.part(); m.box(0, 50, 0, 146, 5, 46, W3[1], { paint: veio(W3, { l: 40 }) }); const T1 = mat(X.branco, { dither: 0.4 }), T2 = mat(R('#6e1420', '#b43440', '#e87068', '#ffc0b0'), { dither: 0.4 }); m.part(); m.box(0, 46, 0, 104, 15, 49, T1, { paint: (x, y, z) => { const a = (Math.floor(x / 7) & 1) + (Math.floor((Math.abs(z) > 24 ? y : z) / 7) & 1); return a === 2 ? T2 : a ? mat(X.rosa, { amb: 0.05, dither: 0.4 }) : null; } });
    m.part(); m.cyl(-24, 55, 4, 17, 2, 'y', M.branco); for (const [x, z] of [[-32, 2], [-24, 9], [-17, 2], [-25, -4]]) { m.part(); m.ball(x, 59, z, [6, 4.6, 5.4], M.ouro); } m.part(); m.ball(-24, 65, 3, [6, 4.6, 5.4], M.ouro); m.part(); m.limb(16, 54, 2, 16, 70, 2, 7, 6, M.cromo); m.limb(22, 66, 2, 29, 71, 2, 2, 1.4, M.cromo); m.part(); m.limb(16, 77, 2, 16, 80, 2, 2, 2, M.plast); m.part(); m.limb(10, 58, 2, 4, 66, 2, 1.8, 1.8, M.plast); m.part(); m.cyl(38, 57, 6, 5, 7, 'y', M.azul);
  }, { w: 164, h: 100, ox: 82, oy: 92 }));
  def('cadeiraCoz', () => foto(m => { for (const s of [-1, 1]) for (const z of [-10, 10]) { m.part(); m.limb(s * 13, 0, z, s * 12, 30, z, 2, 2.4, W3[0]); } m.part(); m.box(0, 32, 0, 32, 5, 28, M.verm); for (const s of [-1, 1]) { m.part(); m.limb(-13, 34, s * 11, -17, 70, s * 11, 2.4, 2, W3[1]); } for (const y of [46, 58, 68]) { m.part(); m.limb(-14 - (y - 34) * 0.1, y, -11, -14 - (y - 34) * 0.1, y, 11, 2.6, 2.6, W3[1]); } }, { w: 50, h: 88, ox: 27, oy: 80, yaw: 18 }));
  // boleto voador: folha dobrada como pássaro, com código de barras e carimbo; 4 quadros de batida de asa
  def('boleto', () => [0, 1, 2, 3].map(k => foto(m => {
    const a = [44, 8, -30, 6][k], P = mat(['#7c86b0', '#b4bedc', '#e6ebf8', '#ffffff'], { dither: 0.3, amb: 0.12 }), P2 = mat(['#a8b4d8', '#dfe6f6', '#ffffff'], { dither: 0.2, amb: 0.24 }), an = s => (x, y, z) => { const u = x * s; return z > 7.5 && z < 10.6 ? M.verm : z < -5 && z > -10 && Math.abs(U.mod(u, 3.4) - 1.7) < 0.75 && u > -9 && u < 9 ? M.olho : z > 0 && z < 1.6 && u > -9 && u < 7 ? M.cinza : null; };
    for (const s of [-1, 1]) { m.part(); m.push().rz(s * a); m.tr(s * 14, 0, -2); m.box(0, 0, 0, 27, 1.8, 26, s > 0 ? P2 : P, { paint: an(s) }); m.pop(); } m.part(); m.limb(0, 0.6, -12, 0, 1.6, 12, 2.6, 3.4, P2); m.part(); m.ball(0, 4, 16, [5.4, 5.2, 5.6], P2); m.part(); m.limb(0, 3, 20, 0, 1.6, 27, 2.6, 0.6, M.ouro); for (const s of [-1, 1]) { m.part(); m.ball(s * 3.8, 5.6, 18.6, [1.8, 2.4, 1.6], M.olho); m.limb(s * 1.4, 9.6, 18, s * 6, 7.6, 18, 0.9, 0.7, M.olho, { id: m.pid }); } m.part(); m.limb(0, 0, -13, 0, 6, -22, 2, 4, P2);
  }, { w: 72, h: 62, ox: 36, oy: 32, yaw: 60, pitch: 20, persp: 0 })));
  // pernilongo de tromba comprida: 2 quadros de asa; [frente, lado]
  def('pernilongo', () => [8, 62].map(yaw => [0, 1].map(k => foto(m => {
    const V = mat(R('#1c1030', '#3a2460', '#6444a0', '#a07ce0', '#dcc8ff'), { dither: 0.5 }), as = mat(['#90b8d8', '#c8e4f8', '#ffffff'], { amb: 0.3, flat: true, dither: 0 }), fx2 = mat(X.creme, { dither: 0.4 }); m.limb(0, 0, -4, 0, -4, -22, 5.4, 3, V, { paint: h => (Math.floor(h * 5) & 1 ? fx2 : null) }); m.part(); m.ball(0, 3, 3, [6, 6, 6], V); m.part(); m.ball(0, 4, 11, [5.4, 5.4, 5], V); for (const s of [-1, 1]) { m.part(); m.ball(s * 3.8, 6, 13.6, [3.8, 4.4, 3], M.olhoB); m.part(); m.ball(s * 3.2, 5.6, 16.2, [1.5, 2, 1], M.olho); m.limb(s * 1, 10.4, 15, s * 6, 9, 14.6, 1, 0.8, V, { id: m.pid }); }
    m.part(); m.limb(0, 1, 14.6, 0, -8, 25, 1.4, 0.6, M.verm); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { m.part(); m.limb(s * 4, -1, 2 - i * 4, s * 12, 2 - i, 3 - i * 6, 0.8, 0.8, M.plast); m.limb(s * 12, 2 - i, 3 - i * 6, s * 15, -13, 2 - i * 7, 0.8, 0.6, M.plast, { id: m.pid }); }
    for (const s of [-1, 1]) { m.part(); m.push().tr(s * 3, 8, 1).rz(s * (k ? 62 : 14)).ry(s * -12); m.ball(s * 14, 0, -3, [14, 0.9, 5.4], as); m.pop(); }
  }, { w: 66, h: 66, ox: 33, oy: 36, yaw, pitch: 6, persp: 0 }))));
  // primeiro plano: panelas penduradas (fora de foco)
  def('fg:panelas', () => F.desfoque(foto(m => { m.limb(-70, 90, 0, 70, 90, 0, 3, 3, M.metal); for (const [x, r, l] of [[-46, 20, 34], [4, 15, 24], [48, 23, 38]]) { m.part(); m.limb(x, 90, 0, x, 90 - l, 0, 2, 3, M.plast); m.part(); m.cyl(x, 90 - l - r, 0, r, 10, 'z', M.cromo, M.cromo, { seg: 20 }); } }, { w: 160, h: 110, ox: 80, oy: 96, outline: false, pitch: 0 }), '#141030', 0.8, 3));

  /* ---------------------------------------------------------
     7. SALA E QUINTAL
     --------------------------------------------------------- */
  grupo = 'quintal'; F.DIV = 780;                          // x do mundo onde a sala acaba e o quintal começa
  // piso único (4096 px): taco com tapete até a divisa, depois grama com caminho de pedra. Linha da textura → distância d
  def('piso:quintal', () => {
    const w = 4096, b = new Bmp(w, 256), T1 = new Bmp(64, 256), T2 = new Bmp(256, 256), md = R('#4a2414', '#74401e', '#a0622e', '#c88848', '#e8b470'), gr = R('#1c4a20', '#2c6c28', '#449030', '#68b440', '#98d458'), D1 = y => (y >= 190 ? 512 - y : 256 - y);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) { const a = ((x >> 5) + (y >> 5)) & 1, u = a ? x & 7 : y & 7, v = a ? y & 31 : x & 31, k = U.hash2((x >> 5) * 8 + (a ? (x & 31) >> 3 : (y & 31) >> 3), y >> 5, 7); T1.px[y * 64 + x] = C.of(u === 0 || v === 0 ? md[0] : D.pick(md, 0.42 + k * 0.26 + (u === 1 ? 0.16 : 0) + U.noise(a ? x / 2 : x / 14, a ? y / 14 : y / 2, 3, 0) * 0.16, x, y, 0.8)); }
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const n = U.noise(x / 26, y / 26, 9, 0), l = U.hash2(x >> 1, (y + ((x >> 1) & 1) * 3) >> 2, 5); T2.px[y * 256 + x] = C.of(D.pick(gr, 0.3 + n * 0.3 + (l > 0.86 ? 0.26 : l < 0.12 ? -0.18 : 0), x, y, 0.8)); }
    for (let y = 0; y < 256; y++) for (let x = 0; x < w; x++) b.px[y * w + x] = x < F.DIV || x > 3600 ? T1.px[y * 64 + (x & 63)] : T2.px[y * 256 + (x & 255)];
    const linhaD = (d0, d1, fn) => { for (let y = 0; y < 256; y++) { const d = D1(y); if (d >= d0 && d < d1) fn(y, d); } }, ponto = (x, y, c) => { b.px[y * w + U.mod(Math.round(x), w)] = C.of(c); };
    // tapete com franja
    const tp = R('#3a1238', '#6a2050', '#a83a5c', '#e07468', '#ffd0a0'); linhaD(168, 282, (y, d) => { for (let x = 200; x < 460; x++) { const u = Math.min(x - 200, 459 - x), v = Math.min(d - 168, 281 - d), q = Math.min(u, v); if (u < 5) { if ((d & 3) < 2) ponto(x, y, X.creme[3]); continue; } const lo = Math.abs(U.mod(x - 330 + 520, 52) - 26) + Math.abs(U.mod(d - 225 + 520, 52) - 26); ponto(x, y, q < 7 ? tp[4] : q < 9 ? tp[0] : q < 15 ? tp[3] : q < 17 ? tp[0] : lo < 9 ? tp[4] : lo < 15 ? tp[3] : lo < 18 ? tp[0] : D.pick(tp, 0.36 + ((x ^ d) & 1 ? 0.05 : 0), x, y)); } });
    // soleira, canteiro junto ao muro, caminho de pedras, poças
    linhaD(100, 340, y => { for (let x = 772; x < 790; x++) ponto(x, y, x < 775 || x > 786 ? X.cinza[1] : X.cinza[x < 779 ? 4 : 3]); });
    linhaD(284, 340, (y, d) => { for (let x = 790; x < 2560; x++) ponto(x, y, d < 288 ? X.barro[(x >> 3) & 1 ? 3 : 2] : D.pick(R('#2c1810', '#4a2c1a', '#6a4226', '#8a5c36'), 0.4 + (U.hash2(x >> 1, y >> 1, 4) - 0.5) * 0.6, x, y)); });
    const rr = U.rng(12); for (let x = 806; x < 2520; x += 46) { const cx = x + rr.int(8), cd = 206 + rr.int(26), rx = 17 + rr.int(5), rd = 9 + rr.int(4); linhaD(cd - rd - 2, cd + rd + 3, (y, d) => { for (let i = -rx - 2; i <= rx + 2; i++) { const q = (i / rx) * (i / rx) + ((d - cd) / rd) * ((d - cd) / rd); if (q < 1) ponto(cx + i, y, D.pick(R('#6c6a78', '#9a96a4', '#c4c0c8', '#e8e4e4'), 0.6 - q * 0.3 + (d - cd) * 0.02 + U.noise(i / 5, d / 5, x) * 0.2 - 0.1, i, y)); else if (q < 1.35) ponto(cx + i, y, gr[0]); } }); }
    for (let k = 0; k < 420; k++) { const x = 800 + rr.int(1740), y = rr.int(256), d = D1(y); if (d > 282 || Math.abs(d - 218) < 26) continue; const c = rr.pick(['#ffffff', '#ffe070', '#ff9ac0', '#c8a0ff']); ponto(x, y, c); ponto(x + 1, y, c); if (rr() < 0.5) { ponto(x, (y + 1) & 255, c); } }
    linhaD(172, 206, (y, d) => { for (let x = 1236; x < 1396; x++) { const q = Math.hypot((x - 1316) / 80, (d - 189) / 17) + U.noise(x / 12, d / 8, 5) * 0.3 - 0.15; if (q < 0.9) ponto(x, y, D.pick(R('#2c6484', '#4c98b8', '#90d0e4', '#e0f8ff'), 0.7 - q * 0.5 + (((x + d * 2) % 23) < 3 ? 0.3 : 0), x, y)); } });
    return KA.gfx.tex(b);
  });
  // sala: papel de parede com leques, lambri de madeira escura
  def('parede:sala', () => {
    const w = 128, b = new Bmp(w, 336), r = R('#2e1634', '#4a2446', '#6c3656', '#904e66', '#b4747a', '#d8a694');
    pinta(b, 0, 0, w, 336, r, (x, y) => { const linhaY = Math.floor(y / 32), ox = linhaY & 1 ? 32 : 0; let d = 99; for (let k = 0; k < 2; k++) { const cx = U.mod(x + ox, 64) - 32, cy = (y - linhaY * 32) - (k ? 0 : 32) + 0; const q = Math.hypot(k ? U.mod(x + (32 - ox), 64) - 32 : cx, k ? y - linhaY * 32 - 64 : y - linhaY * 32 - 32); if (q < 32 && d === 99) d = q; } const an = d < 32 ? Math.floor(d / 6.4) : 4; return 0.34 + (y / 336) * 0.12 + [0.24, -0.05, 0.12, -0.08, 0.05][an] + (d < 32 && d % 6.4 < 1 ? 0.12 : 0); });
    b.rect(0, 262, w, 5, (x, y) => W3[1].ramp[[4, 3, 2, 1, 0][y - 262]]); pinta(b, 0, 267, w, 53, X.madEsc, (x, y) => { const q = x % 21; return (q === 0 ? 0.05 : q === 1 ? 0.75 : q === 20 ? 0.2 : 0.42 + U.noise(x / 2.6, y / 24, 4) * 0.24) - (y > 300 ? 0.08 : 0); }); pinta(b, 0, 308, w, 12, X.mad, (x, y) => (y === 308 ? 1 : 0.6 - (y - 308) * 0.05), 0.5); b.rect(0, 320, w, 16, '#1a0e18'); b.opaque = true; return b;
  });
  // céu da manhã, casario e muro (camadas do quintal)
  def('ceu', () => { const b = new Bmp(384, 270); b.gradV(0, 0, 384, 270, ['#2f7ad8', '#5aa8ec', '#a0d8f4', '#ffeec4', '#ffd8a0'], { steps: 26 }); b.opaque = true; return b; });
  def('nuvens', () => { const b = new Bmp(512, 90), r = U.rng(8), c = R('#b8cce8', '#dce8f6', '#f6faff', '#ffffff'); for (let k = 0; k < 7; k++) { const x = r.int(512), y = 20 + r.int(46), n = 5 + r.int(4); for (let i = 0; i < n; i++) { const q = 1 - Math.abs(i - n / 2) / (n / 2 + 0.5), rx = 10 + q * 10, ry = 5 + q * 10; for (const o of [-512, 0, 512]) b.ellipse(x + i * 13 + o, y - q * 5, rx, ry, (nx, ny, X2, Y2) => (Y2 > y + 5 ? b.get(X2, Y2) : D.pick(c, 0.75 - ny * 0.7, X2, Y2, 0.7))); } } return b; });
  def('casario', () => {
    const b = new Bmp(512, 130), r = U.rng(21); for (let i = 0; i < 26; i++) { const x = r.int(512), y = 78 + r.int(18), q = 13 + r.int(12); for (const o of [-512, 0, 512]) b.ellipse(x + o, y + 12, q, q * 0.9, (nx, ny, X2, Y2) => D.pick(R('#2c6a4c', '#3f8a54', '#62a85c', '#94c86c'), 0.6 - ny * 0.45 - nx * 0.1 + (U.hash2(X2 >> 1, Y2 >> 1, 3) - 0.5) * 0.35, X2, Y2)); }
    for (let i = 0; i < 6; i++) { const x = i * 85 + 6 + r.int(14), h = 44 + r.int(16), y = 130 - h, c = C.ramp(r.pick(['#e8a868', '#8cc0d8', '#e88c84', '#f0d488', '#b8a4d8']), 5), t = C.ramp(r.pick(['#c8583c', '#a84848', '#b8683c']), 4); pinta(b, x, y, 60, h, c, (X2, Y2) => 0.72 - (X2 - x) * 0.005 - (Y2 - y) * 0.003, 0.7); b.poly([[x - 6, y + 1], [x + 30, y - 21], [x + 66, y + 1]], (X2, Y2) => D.pick(t, 0.85 - (Y2 - y + 21) * 0.018 + ((Y2 & 3) === 0 ? -0.25 : 0), X2, Y2)); for (const q of [10, 36]) { b.rect(x + q, y + 11, 14, 14, X.branco[3]); b.rect(x + q + 2, y + 13, 10, 10, '#3a6494'); b.rect(x + q + 2, y + 13, 10, 3, '#8cc4e8'); b.rect(x + q - 1, y + 25, 16, 2, X.branco[2]); } b.rect(x + 42, y - 18, 7, 12, t[1]); if (i & 1) { b.line(x + 14, y - 10, x + 14, y - 32, '#4a4a62'); b.line(x + 7, y - 28, x + 21, y - 28, '#4a4a62'); b.line(x + 9, y - 24, x + 19, y - 24, '#4a4a62'); } }
    return b;
  });
  def('muro', () => {
    const w = 256, b = new Bmp(w, 132), t = R('#54281c', '#80402a', '#aa5c3a', '#cc8052', '#e8a878'), r = U.rng(5); b.rect(0, 16, w, 8, (x, y) => X.creme[y < 18 ? 4 : y < 22 ? 3 : 1]); b.rect(0, 24, w, 108, (x, y) => { const l = (y - 24) >> 3, q = U.mod(x + (l & 1) * 10, 20), u = (y - 24) & 7; if (u === 0 || q === 0) return '#c8a88c'; const k = U.hash2(Math.floor(U.mod(x + (l & 1) * 10, w) / 20), l, 3); return D.pick(t, 0.36 + k * 0.28 + (u === 1 || q === 1 ? 0.18 : u === 7 ? -0.16 : 0) - (y - 24) * 0.0012, x, y, 0.7); });
    // trepadeiras: o caule desce da mureta serpenteando, com folhas dos dois lados e florzinhas
    const cau = R('#1e3618', '#34581f', '#548034'), folha = (x, y, a, h) => b.ellipse(x, y, a, h, (nx, ny, X2, Y2) => D.pick(PAL.leaf, 0.62 - ny * 0.42 - nx * 0.12 + (U.hash2(X2, Y2, 3) - 0.5) * 0.34, X2, Y2)), flor = [];
    for (const [x0, n, v] of [[22, 58, 1], [44, 98, 2], [66, 72, 3], [86, 36, 4], [142, 74, 5], [162, 106, 6], [186, 88, 7], [212, 46, 8]]) {
      let x = x0; const F2 = []; for (let i = 0; i < n; i++) { x += Math.sin(v * 1.7 + i * 0.085) * 0.62; const y = 15 + i; b.rect(Math.round(x), y, i < n * 0.6 ? 2 : 1, 1, cau[(i >> 2) & 1]); if (i % 7 === 3) F2.push([x + ((i / 7) & 1 ? 5 : -4), y, 1 - i / n]); }
      for (const [X2, Y2, k] of F2) { folha(X2, Y2, 3.4 + k * 4, 2.8 + k * 2.8); if (r() < 0.45) flor.push([X2 + r.range(-3, 3), Y2 + r.range(-2, 2)]); }
    }
    for (const [a, n] of [[10, 9], [130, 9]]) for (let i = 0; i < n; i++) { const x = a + 8 + i * 10.4; folha(x, 15 - Math.sin((i / (n - 1)) * Math.PI) * 6, 8, 6 + (i & 1) * 2); if (i % 2) flor.push([x, 12 - (i & 2) * 2]); }
    flor.forEach(([x, y], i) => { const c = ['#ff7ab0', '#ffb0d0', '#ffffff'][i % 3]; x = Math.round(x); y = Math.round(y); b.rect(x - 1, y, 3, 1, c); b.rect(x, y - 1, 1, 3, c); b.set(x, y, '#ffe070'); });
    // ar entre o muro e a linha de jogo: puxa para um lilás claro e baixa o contraste (o Kinhu é laranja e a Farofa, caramelo)
    const ar = C.of('#c6b4cc'); for (let i = 0; i < b.px.length; i++) if (b.px[i]) b.px[i] = C.mix(b.px[i], ar, 0.3);
    return b;
  });
  // sofá-trampolim (assento a 40 px) e almofadas
  def('sofa', () => foto(m => {
    const V = mat(R('#0c2438', '#124458', '#1f7080', '#48a4a4', '#9cdccc'), { dither: 0.8 }); for (const s of [-1, 1]) { m.part(); m.limb(s * 78, 8, 12, s * 80, 0, 13, 3, 2, W1[1]); } m.part(); m.box(0, 17, -2, 176, 18, 38, V); for (let i = -1; i <= 1; i++) { m.part(); m.prism(perfil(-26, 30, -6, 80, 9, 4), i * 50 - 24.6, i * 50 + 24.6, V, { smooth: true }); } for (let i = -1; i <= 1; i++) { m.part(); fofo(m, i * 50, 33, 6, 52, 15, 32, V); }
    for (const s of [-1, 1]) { m.part(); m.limb(s * 85, 16, 17, s * 85, 46, 17, 10, 11, V); m.limb(s * 85, 16, -12, s * 85, 46, -12, 10, 11, V, { id: m.pid }); m.box(s * 85, 30, 3, 20, 40, 28, V, { id: m.pid }); m.limb(s * 85, 47, -12, s * 85, 47, 17, 11, 11, V, { id: m.pid }); } m.part(); m.push().tr(-56, 54, 4).rz(18); m.box(0, 0, 0, 27, 27, 9, M.ouro); m.pop(); m.part(); m.push().tr(55, 54, 4).rz(-12); m.box(0, 0, 0, 27, 27, 9, M.coral, { paint: (x, y) => (U.mod(x + y, 9) < 3 ? M.creme : null) }); m.pop();
  }, { w: 218, h: 104, ox: 109, oy: 96 }));
  // rack com TV de tubo (tela desenhada pela lógica; vidro em -43..19 × -97..-51)
  def('tv', () => foto(m => {
    m.box(0, 19, 0, 132, 30, 36, W1[1], { paint: veio(W1, { l: 30 }) }); for (const s of [-1, 1]) { m.part(); m.box(s * 32, 19, 18.4, 54, 21, 1, mat(['#140c14', '#2a1c20'], { dither: 1 })); m.part(); m.box(s * 60, 3, 10, 6, 6, 6, M.plast); } for (let i = 0; i < 9; i++) { m.part(); m.box(-54 + i * 5, 18, 15, 3.6, 16 - (i % 3) * 2, 8, [M.verm, M.azul, M.ouro, M.menta][i % 4]); } m.part(); m.box(32, 14, 17, 36, 8, 10, M.plast); m.part(); m.box(24, 14, 22.4, 8, 2, 0.6, luz(['#50ff90'])); m.part(); m.box(0, 35, 0, 138, 4, 40, W1[2], { paint: veio(W1, { l: 40 }) });
    m.part(); m.prism(perfil(-15, 38, 16, 110, 5), -50, 50, W3[1], { paint: veio(W3, { l: 60 }) }); m.part(); m.box(-12, 74, 16.6, 70, 54, 1.4, M.plast); m.part(); m.box(-12, 74, 17.6, 62, 46, 0.6, mat(['#0a1420'], { flat: true })); m.part(); m.box(36, 74, 16.6, 19, 54, 1.4, mat(X.cinza, { dither: 0.4 })); for (const y of [92, 78]) { m.part(); m.cyl(36, y, 18, 5, 4, 'z', M.plast, M.cromo); } for (let i = 0; i < 4; i++) { m.part(); m.box(36, 64 - i * 4, 17.8, 13, 1.6, 0.6, M.plast); }
  }, { w: 156, h: 128, ox: 78, oy: 120 }));
  def('antena', () => foto(m => { m.ball(0, 2, 0, [9, 5, 7], M.plast); for (const s of [-1, 1]) { m.part(); m.limb(0, 4, 0, s * 26, 40, 0, 1.1, 0.8, M.metal); m.ball(s * 26, 40, 0, 2, M.metal); } }, { w: 64, h: 50, ox: 32, oy: 46, pitch: 4, persp: 0 }));
  def('quadro:farofa', () => { const b = quadro(62, 56, X.ouro, '#a8dcc8'); b.paste(KA.dog.get('sit', 0, 30, { badge: false }), 8, 6); return b; });
  def('quadro:peixe', () => quadro(74, 46, X.madClara, (x, y) => D.pick(R('#2a5aa0', '#4a8cd0', '#9cd0f0'), 0.8 - y / 60, x, y), b => { b.ellipse(36, 24, 15, 8, (nx, ny, x, y) => D.pick(X.ouro, 0.6 - ny * 0.4, x, y)); b.poly([[50, 24], [60, 16], [60, 32]], X.ouro[2]); b.rect(26, 21, 3, 3, '#141824'); b.text('SÓ OBSERVO', 37, 34, '#ffffff', { align: 'center' }); }));
  def('luminaria', () => foto(m => { m.cyl(0, 2, 0, 13, 4, 'y', M.ouro); m.part(); m.limb(0, 4, 0, 0, 112, 0, 1.8, 1.6, M.ouro); m.part(); m.limb(0, 108, 0, 0, 134, 0, 21, 12, mat(X.creme, { amb: 0.4 }), { paint: h => (h <= 0 || h >= 1 ? false : null) }); m.ball(0, 113, 0, [18, 3, 18], luz(['#fff0b0'])); }, { w: 52, h: 146, ox: 26, oy: 140, pitch: -3, persp: 0 }));
  // varal, cerca-viva, mangueira, piscina, árvore, balanço, casinha
  def('poste', () => foto(m => { m.box(0, 48, 0, 8, 100, 8, W1[1], { paint: veio(W1, { v: 1, l: 30 }) }); m.part(); m.box(0, 92, 0, 30, 6, 6, W1[2]); m.part(); m.box(0, 101, 0, 10, 4, 10, W1[2]); }, { w: 40, h: 114, ox: 20, oy: 108 }));
  // canteiro de tijolo ao pé do muro: 2 arranjos de flores
  def('canteiro', () => [0, 1].map(k => foto(m => {
    const r = U.rng(9 + k), L = mat(PAL.leaf, { dither: 0.8 }), cs = k ? [M.ouro, M.branco, M.verm] : [M.rosa, M.roxo, M.branco]; m.box(0, 6, 0, 108, 12, 22, M.barro, { paint: (x, y) => (Math.abs(y - 0.4) < 0.7 || Math.abs(U.mod(x + (y > 0 ? 6 : 0), 13) - 0.6) < 0.7 ? M.creme : null) }); m.part(); m.box(0, 12, 0, 102, 2, 17, W2[0]);
    for (let i = 0; i < 13; i++) { const x = -47 + i * 7.8, h = 20 + r() * 17, z = r.range(-5, 6); m.part(); m.limb(x, 12, z, x + r.range(-2, 2), h, z, 1, 0.9, L); for (const q of [-1, 1]) { m.push().tr(x + q * 3.4, 15 + r() * 6, z).rz(-q * 48); m.ball(0, 0, 0, [2, 5.4, 1.4], L, { id: m.pid }); m.pop(); } if (i % 4 === 3) continue; const c = cs[i % 3]; m.part(); for (let j = 0; j < 5; j++) { const a = (j / 5) * U.TAU; m.ball(x + Math.cos(a) * 3.5, h + 2 + Math.sin(a) * 3.5, z + 1, [2.7, 2.7, 1.5], c, { id: m.pid }); } m.part(); m.ball(x, h + 2, z + 2.6, [2, 2, 1.2], c === M.ouro ? M.madEsc : M.ouro); }
  }, { w: 124, h: 60, ox: 62, oy: 52, pitch: 7 })));
  // anão de jardim: segue todo mundo com os olhos [0 esquerda, 1 direita]
  def('anao', () => [-1, 1].map(s => foto(m => {
    m.cyl(0, 2, 0, 11, 4, 'y', mat(PAL.leaf), mat(PAL.leaf), { seg: 18 }); m.part(); for (const q of [-1, 1]) m.ball(q * 4.4, 5, 2, [4, 3, 5.4], M.plast, { id: m.pid }); m.part(); m.limb(0, 9, 0, 0, 19, 0, 8.6, 7, M.azul); m.part(); m.cyl(0, 11, 0, 9, 2.6, 'y', M.madEsc, M.madEsc, { seg: 18 }); m.part(); m.box(0, 11, 8.8, 4, 3.4, 1, M.ouro);
    m.part(); m.ball(0, 27, 1, [7, 6.6, 6.6], mat(PAL.skin)); m.part(); m.ball(0, 21.6, 4, [7, 7.4, 4.6], M.branco); m.part(); m.ball(0, 26, 8, [2.2, 2, 2], mat(PAL.skin, { amb: 0.1 })); for (const q of [-1, 1]) { m.part(); m.ball(q * 3, 29, 6.4, [2.1, 2.4, 1.2], M.olhoB); m.part(); m.ball(q * 3 + s * 0.9, 28.8, 7.6, [1, 1.3, 0.5], M.olho); }
    m.part(); m.limb(0, 32, 0, 3, 48, -3, 7.6, 1.4, M.verm); m.part(); m.limb(9, 17, 3, 13, 22, 6, 2.6, 2.4, M.azul); m.part(); m.limb(13, 6, 7, 13, 42, 7, 1.1, 1.1, W3[1]); m.part(); m.box(13, 43, 7, 11, 2, 2, M.metal); for (const q of [-4, 0, 4]) { m.part(); m.box(13 + q, 46, 7, 1.6, 6, 1.6, M.metal); }
  }, { w: 48, h: 64, ox: 21, oy: 58, yaw: 14, pitch: 6 })));
  const folha = (r = PAL.leaf) => { const f = fam(r, 0.17, { dither: 0.9 }); return (a, b2, c) => { const n = U.hash2(Math.floor(a * 9), Math.floor(b2 * 9 + c * 5), 3); return f[n > 0.66 ? 2 : n < 0.36 ? 0 : 1]; }; };
  def('cerca', () => foto(m => { const L = mat(PAL.leaf, { dither: 0.9 }), p = folha(), r = U.rng(3); m.box(0, 6, 0, 46, 12, 26, M.barro); for (let j = 0; j < 7; j++) for (let i = 0; i < 3; i++) { m.part(); m.ball(-14 + i * 14 + r.range(-2, 2), 20 + j * 14.5, 4 + r.range(-3, 4), [13, 12, 13], L, { paint: p, id: 900 + (j % 2) }); } for (let i = 0; i < 9; i++) { m.part(); m.ball(r.range(-18, 18), r.range(24, 110), 17, 2.6, i & 1 ? M.rosa : M.branco); } }, { w: 72, h: 134, ox: 36, oy: 126 }));
  def('mang', () => ({ rolo: foto(m => { const V = mat(PAL.leaf, { gloss: 0.3, dither: 0.6 }); for (const [y, r] of [[4, 24], [10, 21], [16, 18]]) { m.part(); for (let i = 0; i < 16; i++) { const a = (i / 16) * U.TAU, b2 = ((i + 1) / 16) * U.TAU; m.limb(Math.cos(a) * r, y, Math.sin(a) * r * 0.7, Math.cos(b2) * r, y, Math.sin(b2) * r * 0.7, 4, 4, V, { id: m.pid }); } } }, { w: 66, h: 46, ox: 33, oy: 38, pitch: 18, persp: 0 }),
    bico: [0, 1].map(k => foto(m => { const V = mat(PAL.leaf, { gloss: 0.3, dither: 0.6 }); m.limb(0, 0, -12, 0, 0, 0, 5, 6, V); m.part(); m.cyl(0, 0, 4, 8, 7, 'z', M.ouro); m.part(); m.limb(0, 0, 8, 0, 0, 18, 6.4, k ? 6.4 : 4, M.verm); m.part(); m.ball(0, 0, k ? 21 : 19, [k ? 5 : 2.6, k ? 5 : 2.6, 2], M.boca); for (const s of [-1, 1]) { m.part(); m.ball(s * 5, 7, 2, [4, 4.6, 4], M.olhoB); m.part(); m.ball(s * 6.4, 7, 4.6, [1.8, 2.4, 1.6], M.olho); m.part(); m.limb(s * 3, 12.6, 3, s * 8, 10, 4, 1.3, 1, M.madEsc); } }, { w: 58, h: 42, ox: 24, oy: 23, yaw: 64, pitch: 4, persp: 0 })) }));
  const tubo = (m, y, rx, rz, r, mt, a0, a1, n = 18) => { m.part(); for (let i = 0; i < n; i++) { const a = U.lerp(a0, a1, i / n), b2 = U.lerp(a0, a1, (i + 1) / n); m.limb(Math.cos(a) * rx, y, Math.sin(a) * rz, Math.cos(b2) * rx, y, Math.sin(b2) * rz, r, r, mt, { id: m.pid }); } }, cPisc = () => [M.azul, mat(X.ouro, { gloss: 0.3, dither: 0.6 }), mat(X.rosa, { gloss: 0.3, dither: 0.6 })];
  def('piscina', () => foto(m => { const c = cPisc(); m.push().tr(0, 23, 0); m.part(); m.ball(0, 0, 0, [70, 1.6, 26], mat(R('#0c3c80', '#1c6ab8', '#3a9ce0', '#6cc4f0'), { dither: 0.6, amb: -0.36 }), { paint: (a, b2, d) => (Math.abs(U.mod(a * 5 + Math.sin(d * 7) * 0.6, 1) - 0.5) < 0.05 ? M.brilho : null) }); m.pop(); for (let i = 0; i < 3; i++) tubo(m, 6 + i * 10, 74, 28, 6.4, c[i], Math.PI, Math.PI * 2); }, { w: 176, h: 72, ox: 88, oy: 50, pitch: 14 }));
  def('piscinaF', () => foto(m => { const c = cPisc(); for (let i = 0; i < 3; i++) tubo(m, 6 + i * 10, 74, 28, 6.4, c[i], 0, Math.PI); }, { w: 176, h: 72, ox: 88, oy: 50, pitch: 14 }));
  def('arvore', () => foto(m => {
    const L = mat(PAL.leaf, { dither: 0.9 }), p = folha(), r = U.rng(9), T2 = fam(X.madEsc, 0.14), tr = (h, nx, ny, nz) => T2[Math.floor(U.noise(Math.atan2(nx, nz) * 5, h * 5, 3) * 2.99)]; m.limb(0, -4, 0, 4, 90, 0, 17, 12, T2[1], { paint: tr }); for (const [x, y] of [[-50, 150], [52, 156], [6, 176]]) m.limb(3, 86, 0, x, y, -4, 10, 5, T2[1], { paint: tr, id: m.pid }); for (const s of [-1, 1]) m.limb(s * 6, 4, 6, s * 24, -3, 10, 7, 3, T2[1], { id: m.pid });
    const q = []; for (let i = 0; i < 26; i++) { const a = r() * U.TAU, k = Math.sqrt(r()); q.push([Math.cos(a) * 92 * k + 4, 196 + Math.sin(a) * 40 * k, r.range(-16, 22)]); } q.sort((a, b2) => a[2] - b2[2]); q.forEach(([x, y, z], i) => { m.part(); m.ball(x, y, z, [30, 23, 24], L, { paint: p, id: 700 + (i % 5) }); }); for (let i = 0; i < 9; i++) { m.part(); m.ball(r.range(-86, 90), r.range(168, 224), 46, 4.6, M.verm); }
  }, { w: 270, h: 282, ox: 135, oy: 270, persp: 0, pitch: 2 }));
  def('galho', () => foto(m => { const L = mat(PAL.leaf, { dither: 0.9 }), p = folha(); m.limb(-34, -3, 0, 30, 0, 0, 5, 4, W2[1], { paint: h => W2[Math.floor(h * 14) % 3] }); for (const [x, y, q] of [[-28, 1, 9], [30, 2, 12], [18, -4, 9], [-14, -5, 7]]) { m.part(); m.ball(x, y - 3, 6, [q, q * 0.62, q * 0.7], L, { paint: p }); } }, { w: 96, h: 40, ox: 48, oy: 18, pitch: 8, persp: 0 }));
  def('ninho', () => foto(m => { for (let i = 0; i < 3; i++) tubo(m, 2 + i * 3.4, 15 + i * 1.6, 8 + i, 3, W3[i], 0, U.TAU, 12); }, { w: 48, h: 30, ox: 24, oy: 20, pitch: 12, persp: 0 }));
  def('pneu', () => foto(m => { for (let i = 0; i < 18; i++) { const a = (i / 18) * U.TAU, b2 = ((i + 1) / 18) * U.TAU; m.limb(Math.cos(a) * 15, Math.sin(a) * 15, 0, Math.cos(b2) * 15, Math.sin(b2) * 15, 0, 7, 7, M.plast, { id: m.pid, paint: (h, nx, ny, nz) => (Math.abs(nz) > 0.4 && h > 0.7 ? M.preto : null) }); } }, { w: 52, h: 52, ox: 26, oy: 26, yaw: 20, pitch: 4, persp: 0 }));
  def('casinha', () => { const b = foto(m => {
    m.box(0, 26, 0, 74, 52, 50, W3[1], { paint: veio(W3, { l: 9 }) }); m.part(); m.box(0, 20, 25.4, 34, 40, 0.8, mat(['#140c18', '#2a1a2c'], { dither: 1 })); m.part(); m.cyl(0, 38, 25.2, 17, 1, 'z', mat(['#140c18']), mat(['#1c1220', '#2a1a2c'], { dither: 1 })); const V = mat(X.verm, { dither: 0.7 }), t = (x, y, z) => (U.mod(z + 60, 11) < 1.4 ? M.madEsc : null); for (const s of [-1, 1]) { m.part(); m.push().tr(s * 22, 65, 2).rz(-s * 40); m.box(0, 0, 0, 62, 6, 64, V, { paint: t }); m.pop(); } m.part(); m.prism([[-22, 52], [22, 52], [22, 53], [-22, 53]], -37, 37, W3[1]); m.quad([-37, 52, 25], [37, 52, 25], [2, 82, 25], [-2, 82, 25], W3[2]); m.part(); m.box(0, 60, 28, 42, 12, 2, M.creme);
  }, { w: 112, h: 112, ox: 56, oy: 104, pitch: 8 }); b.text('FAROFA', 56, 42, '#8a1c28', { align: 'center' }); return b; });
  def('biscoito', () => foto(m => { const c = mat(R('#7a4414', '#b87428', '#e8a848', '#ffd890'), { dither: 0.9 }); m.limb(-9, 0, 0, 9, 0, 0, 4.6, 4.6, c); for (const s of [-1, 1]) for (const q of [-1, 1]) m.ball(s * 12, q * 4.4, 0, 5.4, c, { id: m.pid }); }, { w: 42, h: 28, ox: 21, oy: 14, pitch: 4, persp: 0 }));
  // galinha do vizinho: corre[4], agacha, salta[2], bica; duas cores
  def('galinha', () => [M.branco, mat(X.madClara, { dither: 0.7 })].map((c, cor) => [0, 1, 2, 3, 4, 5, 6, 7].map(k => foto(m => {
    const cor2 = k < 4, y = k === 4 ? 9 : cor2 ? 14 + (k & 1) : 14, asa = k === 5 ? 60 : k === 6 ? -30 : k === 4 ? 10 : 4, L = mat(X.ouro, { dither: 0.3 }), cab = k === 7 ? -13 : k === 4 ? -4 : 0; m.push().tr(0, y, 0); m.ball(0, 0, 0, [9, 9.4, 12], c); m.limb(0, 3, -8, 0, 11, -16, 5, 2.4, c, { id: m.pid }); m.part(); m.limb(0, 4, 7, 0, 14 + cab, 11 + (k === 7 ? 5 : 0), 6, 4.6, c); m.push().tr(0, 16 + cab, 12 + (k === 7 ? 6 : 0)); m.ball(0, 0, 0, [5, 5.2, 5.4], c); m.part(); m.limb(0, -0.6, 4, 0, -1.8, 10, 2.4, 0.7, L); m.part(); for (const z of [-3, 0, 3]) m.ball(0, 6, z, [1.6, 3, 2.2], M.verm); m.ball(0, -5, 5, [1.4, 3, 1.6], M.verm); for (const s of [-1, 1]) { m.part(); m.ball(s * 4.4, 1, 2, [1.2, 1.8, 1.6], M.olho); if (k >= 4 && k < 7) m.limb(s * 3.4, 4, 0.6, s * 5, 2.8, 4.4, 0.8, 0.6, M.madEsc, { id: m.pid }); } m.pop();
    for (const s of [-1, 1]) { m.part(); m.push().tr(s * 8, 2, 0).rz(s * asa); m.ball(k >= 5 && k < 7 ? s * 9 : 0, 0, -2, k >= 5 && k < 7 ? [11, 2.4, 7] : [2.6, 5.6, 8], cor ? W3[0] : mat(X.branco, { amb: -0.12, dither: 0.5 })); m.pop(); } m.pop();
    for (const s of [-1, 1]) { const f = cor2 ? Math.sin((k / 4) * U.TAU + (s > 0 ? Math.PI : 0)) : k >= 5 && k < 7 ? -0.8 : 0, up = cor2 ? Math.max(0, Math.cos((k / 4) * U.TAU + (s > 0 ? Math.PI : 0))) * 5 : k >= 5 && k < 7 ? 4 : 0; m.part(); m.limb(s * 4, y - 8, 0, s * 4, 2 + up, f * 8, 1.4, 1.2, L); m.limb(s * 4, 1.4 + up, f * 8, s * 4, 0.8 + up, f * 8 + 5, 1.2, 0.8, L, { id: m.pid }); }
  }, { w: 58, h: 50, ox: 28, oy: 44, yaw: 64, pitch: 6, persp: 0 }))));
  def('fg:folhas', () => F.desfoque(foto(m => { const r = U.rng(4), L = mat(PAL.leaf); for (let i = 0; i < 16; i++) { m.part(); m.push().tr(r.range(-70, 70), r.range(0, 34), 0).rz(r.range(-60, 60)); m.ball(0, 0, 0, [20, 8, 4], L); m.pop(); } }, { w: 200, h: 90, ox: 100, oy: 56, outline: false, pitch: 0 }), '#0c2418', 0.66, 3));

  /* ---------------------------------------------------------
     8. GARAGEM E O ASPIRO-3000
     --------------------------------------------------------- */
  grupo = 'garagem';
  const BL = R('#34344e', '#5a5a78', '#8486a0', '#aeb0c0', '#d6d4d8');
  def('piso:garagem', () => {
    const b = new Bmp(512, 256), r = R('#3c3a4c', '#5c5a6c', '#7e7c8c', '#a09ea8', '#c4c0c4'), D1 = y => (y >= 190 ? 512 - y : 256 - y); b.rect(0, 0, 512, 256, (x, y) => { if (x % 128 < 2 || y % 128 < 2) return r[0]; return D.pick(r, 0.4 + U.noise(x / 30, y / 30, 8, 0) * 0.3 + (U.hash2(x, y, 4) > 0.93 ? 0.2 : 0) + (x % 128 === 2 ? 0.14 : 0), x, y, 0.8); });
    for (const [cx, cd, q] of [[90, 238, 34], [300, 196, 26], [420, 250, 30]]) for (let y = 0; y < 256; y++) for (let i = -q; i <= q; i++) { const d = D1(y), n = Math.hypot(i / q, (d - cd) / (q * 0.42)) + U.noise(i / 9, d / 6, cx) * 0.5 - 0.25; if (n < 0.8) b.set((cx + i) & 511, y, D.pick(R('#1c1a2c', '#2c2a40', '#4a4660', '#8a78a8'), 0.5 - n * 0.3 + (((i + d) & 15) < 2 ? 0.4 : 0), i & 1023, y)); }
    for (let y = 0; y < 256; y++) { const d = D1(y); if (d > 150 && d < 300) for (const x0 of [204, 212]) for (let i = 0; i < 5; i++) if (U.hash2(x0 + i, y >> 1, 3) > 0.16) b.set(x0 - 204 + i + 8, y, D.pick(R('#b88018', '#e8b430', '#ffdc60'), 0.6, i, y)); } return KA.gfx.tex(b);
  });
  def('parede:garagem', () => {
    const w = 256, b = new Bmp(w, 288); b.rect(0, 0, w, 288, (x, y) => { const l = Math.floor(y / 20), q = U.mod(x + (l & 1) * 20, 40), u = y % 20; if (u === 0 || q === 0) return BL[0]; const k = U.hash2(Math.floor(U.mod(x + (l & 1) * 20, w) / 40), l, 6); return D.pick(BL, 0.34 + k * 0.16 + (u === 1 || q === 1 ? 0.2 : u > 17 || q > 37 ? -0.14 : 0) + (U.hash2(x, y, 5) > 0.92 ? -0.12 : 0) - (y < 60 ? (60 - y) * 0.004 : 0), x, y, 0.8); });
    b.rect(0, 206, w, 5, (x, y) => R('#8a5a10', '#e0a020', '#ffd850')[y === 206 ? 2 : y < 210 ? 1 : 0]); b.rect(0, 211, w, 61, (x, y) => { const l = Math.floor(y / 20), q = U.mod(x + (l & 1) * 20, 40), u = y % 20, r = R('#1c2c4c', '#2a4470', '#3c6094', '#5a84b8'); return u === 0 || q === 0 ? r[0] : D.pick(r, 0.46 + (u === 1 || q === 1 ? 0.24 : 0) - (y - 211) * 0.003, x, y, 0.8); }); b.rect(0, 266, w, 6, (x, y) => BL[y === 266 ? 3 : 1]); b.rect(0, 272, w, 16, '#14121e'); b.opaque = true; return b;
  });
  // portão de enrolar em gomos, com vidrinhos (212 x 130; âncora no pé) e a rua lá fora
  def('portao', () => { const w = 212, h = 132, b = new Bmp(w, h, w >> 1, h), r = X.branco; for (let j = 0; j < 4; j++) { const y = j * 33; pinta(b, 0, y, w, 33, r, (x, Y) => (Y - y === 0 ? 0.1 : Y - y < 3 ? 0.95 : Y - y > 30 ? 0.3 : 0.62 - (Y - y) * 0.005), 0.6); for (let i = 0; i < 5; i++) { const x = 8 + i * 41; if (j === 1) { b.rect(x, y + 7, 32, 19, r[0]); b.rect(x + 1, y + 8, 30, 17, (X2, Y2) => (Math.abs(U.mod(X2 + Y2, 40) - 14) < 5 ? '#bfe4f8' : D.pick(R('#4a78b0', '#78a8d8'), 0.8 - (Y2 - y) * 0.03, X2, Y2))); } else { b.frame(x, y + 7, 32, 19, r[1]); b.rect(x + 1, y + 25, 31, 1, r[4]); b.rect(x + 31, y + 8, 1, 18, r[4]); } } } b.rect(w / 2 - 16, h - 12, 32, 5, X.preto[1]); return b; });
  def('rua', () => { const b = new Bmp(212, 132, 106, 132); b.gradV(0, 0, 212, 132, ['#6ab4f4', '#c8ecff', '#fff4d0'], { steps: 20 }); b.ball(150, 34, 16, 16, R('#ffe070', '#fff4b0', '#ffffff'), { amb: 0.8 }); const v = get('casario'); b.paste(v.crop(60, 40, 212, 90), 0, 28); b.rect(0, 104, 212, 28, (x, y) => (y < 107 ? '#c8c4c8' : Math.abs(y - 119) < 1.5 && x % 34 < 20 ? '#ffe070' : D.pick(R('#50506a', '#6a6a86', '#8a8aa4'), 0.5 + (y - 107) * 0.01, x, y))); return b; });
  // carro coberto por uma lona (mistério para a próxima fase)
  def('carroCapa', () => foto(m => { const L = mat(R('#2c3a5c', '#465a88', '#6880b0', '#94accc', '#ccdcec'), { dither: 0.9 }), L2 = fam(R('#2c3a5c', '#465a88', '#6880b0', '#94accc', '#ccdcec'), 0.13, { dither: 0.9 }); for (const x of [-60, 62]) { m.part(); m.cyl(x, 13, 26, 14, 10, 'z', M.plast, M.plast); m.part(); m.cyl(x, 13, 32, 7, 2, 'z', M.cromo, M.cromo); } m.part(); m.push().ry(90); m.prism([[-100, 13], [100, 13], [101, 30], [94, 41], [60, 46], [44, 49], [22, 72], [6, 77], [-34, 77], [-50, 71], [-70, 50], [-92, 46], [-101, 34]], -34, 34, L, { smooth: true, side: L2[1], sidePaint: (x, y, z) => L2[Math.floor(U.noise(z * 0.16 + y * 0.03, y * 0.05, 7) * 2.99)] }); m.pop(); for (let i = 0; i < 9; i++) { const x = -92 + i * 23; m.limb(x, 34, 33.4, x + 2, 13, 35, 1.4, 3.4, L2[i % 3], { id: m.pid }); } m.part(); m.limb(-99, 12, 35, 99, 12, 35, 1.8, 1.8, M.ouro); }, { w: 216, h: 104, ox: 108, oy: 96, pitch: 8, persp: 900 }));
  def('painel', () => { const b = quadro(112, 74, X.mad, (x, y) => (x % 7 === 3 && y % 7 === 3 ? '#5a3a20' : D.pick(X.madClara, 0.55 + U.noise(x / 20, y / 3, 3) * 0.2, x, y))); const s = (x, y, w, h, c) => { b.rect(x, y, w, h, c); b.rect(x, y, w, 1, X.branco[4]); }; s(14, 14, 5, 34, X.inox[3]); b.ellipse(16, 14, 7, 6, (nx, ny) => (Math.abs(nx) < 0.45 && ny < 0 ? 0 : X.inox[3])); s(32, 26, 5, 30, X.mad[2]); s(25, 16, 19, 11, X.inox[2]); s(54, 14, 4, 22, X.inox[4]); s(52, 36, 8, 18, X.verm[2]); b.poly([[70, 16], [96, 30], [96, 36], [70, 30]], X.inox[3]); s(66, 16, 6, 16, X.mad[1]); b.frame(68, 42, 22, 16, '#ffffff'); b.text('CHAVE', 79, 47, '#8a1c28', { align: 'center' }); b.ball(79, 40, 2, 2, X.ouro); return b; });
  def('prateleira', () => foto(m => { for (const y of [0, 38]) { m.part(); m.box(0, y, 0, 118, 4, 26, W1[1], { paint: veio(W1, { l: 40 }) }); } for (const s of [-1, 1]) { m.part(); m.box(s * 54, 30, 0, 4, 76, 22, M.plast); } const c = [M.verm, M.azul, M.menta, M.ouro, M.coral, M.roxo, M.rosa]; for (let i = 0; i < 9; i++) { const t = i < 5 ? 0 : 1, x = -42 + (t ? (i - 5) * 24 : i * 20); m.part(); m.cyl(x, 10 + t * 38, 2, 8, 15, 'y', M.cromo, M.cromo); m.part(); m.cyl(x, 10 + t * 38, 2, 8.4, 7, 'y', c[i % 7]); } }, { w: 134, h: 92, ox: 67, oy: 82, pitch: 4 }));
  def('bici', () => foto(m => { const V = mat(X.verm, { gloss: 0.4 }); for (const s of [-1, 1]) { m.part(); for (let i = 0; i < 16; i++) { const a = (i / 16) * U.TAU, b2 = ((i + 1) / 16) * U.TAU; m.limb(s * 26 + Math.cos(a) * 17, Math.sin(a) * 17, 0, s * 26 + Math.cos(b2) * 17, Math.sin(b2) * 17, 0, 1.8, 1.8, M.plast, { id: m.pid }); } for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; m.limb(s * 26 - Math.cos(a) * 16, -Math.sin(a) * 16, 0, s * 26 + Math.cos(a) * 16, Math.sin(a) * 16, 0, 0.5, 0.5, M.metal, { id: m.pid }); } } m.part(); for (const [a, b2, c, d] of [[-26, 0, -10, 22], [-10, 22, 16, 22], [16, 22, 0, 0], [0, 0, -10, 22], [-26, 0, 0, 0], [16, 22, 26, 0], [16, 22, 14, 32]]) m.limb(a, b2, 1, c, d, 1, 1.8, 1.8, V, { id: m.pid }); m.part(); m.limb(-14, 28, 1, -5, 29, 1, 2.6, 2, M.plast); m.limb(14, 32, -6, 14, 32, 8, 1.8, 1.8, M.plast); }, { w: 100, h: 66, ox: 50, oy: 42, pitch: 6, yaw: 8 }));
  def('pneus', () => foto(m => { for (let i = 0; i < 4; i++) { m.part(); const y = 9 + i * 18, x = (i & 1 ? 1.5 : -1.5); m.cyl(x, y, 0, 22, 14, 'y', M.plast, M.plast, { seg: 22, paint: (a, b2, c) => (Math.abs(U.mod(Math.atan2(a, c) * 7, 1) - 0.5) < 0.12 ? M.preto : null) }); m.cyl(x, y, 0, 19, 17.6, 'y', M.plast, mat(X.preto, { amb: 0.08 }), { seg: 22, id: m.pid }); } m.part(); m.cyl(-1.5 + 3, 72, 0, 10, 1, 'y', mat(['#0a0a14']), mat(['#0a0a14', '#181826'])); }, { w: 58, h: 92, ox: 29, oy: 82, pitch: 16, persp: 0 }));
  def('luzFria', () => foto(m => { m.box(0, 5, 0, 96, 5, 12, M.branco); m.part(); m.limb(-42, 0, 0, 42, 0, 0, 2.6, 2.6, luz(['#f0fcff'])); }, { w: 108, h: 20, ox: 54, oy: 10, pitch: -8, persp: 0 }));
  /* ASPIRO-3000: disco preto e cromado, domo de vidro com a chave, olhos de LED e boca de escova */
  const PT = mat(R('#0c0c1a', '#191a30', '#2a2c4c', '#484c7a', '#8088c0'), { gloss: 0.5, shine: 20, dither: 0.6, amb: -0.12 }), VD = mat(R('#1c5a8c', '#3c94c8', '#84d0ee', '#d4f6ff', '#ffffff'), { gloss: 0.7, shine: 24, dither: 0.5 });
  const aspiroM = (m, o = {}) => {
    const cx = o.mini ? mat(X.coral, { gloss: 0.4, shine: 18, dither: 0.4 }) : M.cromo, led = luz(o.olho === 'tonto' ? ['#ffd860'] : ['#ff4030']), br = luz(['#ffd0a8']); for (const s of [-1, 1]) { m.part(); m.cyl(s * 34, 7, 0, 7, 9, 'x', M.plast, M.cromo); } m.part(); m.cyl(0, 11, 0, 43, 11, 'y', PT, PT, { seg: 30 }); m.push().tr(0, 0, 0).rx(o.boca ? -9 : 0);
    m.part(); m.cyl(0, 19, 0, 48, 8, 'y', cx, cx, { seg: 34 }); m.part(); m.ball(0, 22, 0, [45, 13, 45], PT, { paint: (a, b2, c) => { const q = Math.hypot(a, c); return q > 0.7 && q < 0.77 ? M.verm : null; } }); m.part(); m.cyl(0, 34, 0, 21, 5, 'y', cx, cx, { seg: 24 }); m.part(); m.ball(0, 36, 0, [18, 17, 18], VD, { paint: (a, b2, c, nx, ny, nz) => (nx < -0.4 && ny > 0.35 && nx > -0.62 ? M.brilho : null) });
    if (o.chave !== false && !o.mini) { m.part(); m.push().tr(-2, 40, 17).rz(-52); F.modelos.chaveM(m, 0.86); m.pop(); } if (o.mini) { m.part(); m.limb(0, 50, 0, 0, 62, 0, 2, 2, M.metal); m.ball(0, 64, 0, 5, luz(['#ffd040'])); }
    for (const s of [-1, 1]) { m.part(); m.push().tr(s * 19, 25.5, 38).rz(s * 16); m.box(0, 0, 0, 23, 13, 5, M.olho); m.part(); if (o.olho === 'tonto') for (const q of [-1, 1]) m.limb(-6, -3.6 * q, 3.4, 6, 3.6 * q, 3.4, 1.5, 1.5, led, { id: m.pid }); else { m.box(0, o.boca ? 0 : -0.6, 2.6, 18, o.boca ? 9 : 6.6, 1.4, led); m.part(); m.box(-s * 4, o.boca ? 0 : -0.6, 3.6, 4.4, o.boca ? 6 : 4.4, 1, br); } m.pop(); } m.pop();
    m.part(); if (o.boca) { m.ball(0, 9, 37, [30, 13, 11], mat(R('#14081c', '#3c1438', '#7c2450', '#b84068'), { prio: 1.5, noLine: true, dither: 0.8 }), { paint: (a, b2) => { const q = Math.hypot(a, b2); return q > 0.86 ? M.cromo : q < 0.36 ? mat(['#08040c'], { flat: true, prio: 1.6 }) : null; } }); for (let i = -3; i <= 3; i++) { m.part(); m.limb(i * 7.4, 19 - Math.abs(i) * 1.4, 46 - Math.abs(i) * 1.6, i * 7.4, 11.4 - Math.abs(i) * 0.6, 47 - Math.abs(i) * 1.6, 2.8, 0.6, M.creme); } }
    else { m.box(0, 8.6, 41, 46, 8, 5, M.olho); for (let i = 0; i < 12; i++) { m.part(); m.limb(-22 + i * 4, 9, 44, -22 + i * 4 + (i & 1 ? 1 : -1), 2, 47, 1.7, 1.2, i & 1 ? M.ouro : M.coral); } }
  };
  const asp = (o, yaw, s = 1) => foto(m => aspiroM(m, o), { w: Math.round(118 * s), h: Math.round(84 * s), ox: Math.round(59 * s), oy: Math.round(72 * s), s, yaw, pitch: 12, persp: 700 });
  const CARAS = [{}, { boca: 1 }, { olho: 'tonto' }];
  defN('aspiro:giro', 8, i => asp({}, i * 45)); defN('aspiro:lado', 3, i => asp(CARAS[i], 58)); defN('aspiro:frente', 3, i => asp(CARAS[i], 0));
  def('aspiro:grande', () => asp({ boca: 1 }, 0, 2));
  def('mini', () => [[{ mini: 1 }, 58], [{ mini: 1, boca: 1 }, 58], [{ mini: 1, olho: 'tonto' }, 20]].map(([o, y]) => foto(m => aspiroM(m, o), { w: 54, h: 46, ox: 27, oy: 38, s: 0.44, yaw: y, pitch: 12, persp: 0 })));
  def('pecas', () => { const f = (fn, w = 56, h = 48) => foto(fn, { w, h, ox: w >> 1, oy: h >> 1, yaw: 24, pitch: 20, persp: 0 }); return [f(m => m.ball(0, -6, 0, [18, 17, 18], VD)), f(m => m.cyl(0, 0, 0, 8, 9, 'x', M.plast, M.cromo), 26, 26), f(m => { m.box(0, 4, 0, 46, 8, 5, M.olho); for (let i = 0; i < 12; i++) { m.part(); m.limb(-22 + i * 4, 2, 0, -22 + i * 4, -8, 2, 1.7, 1.2, i & 1 ? M.ouro : M.coral); } }), f(m => { for (let i = 0; i < 8; i++) { const a = i * 0.3, b2 = a + 0.3; m.limb(Math.cos(a) * 24 - 6, Math.sin(a) * 24 - 12, 0, Math.cos(b2) * 24 - 6, Math.sin(b2) * 24 - 12, 0, 4, 4, M.cromo, { id: m.pid }); } }), f(m => { m.box(0, 0, 0, 26, 16, 6, PT); m.part(); m.box(0, 0, 4, 18, 8, 1.4, luz(['#ff4030'])); }, 40, 30), f(m => { m.limb(0, -7, 0, 0, 5, 0, 2.4, 2.4, M.metal); m.part(); m.cyl(0, 7, 0, 5.4, 3, 'y', M.metal); }, 20, 24)]; });
  def('chaveG', () => [0, 1, 2, 3, 4, 5, 6, 7].map(i => foto(m => F.modelos.chaveM(m, 1.5), { w: 40, h: 44, ox: 20, oy: 20, yaw: i * 45, pitch: 8, persp: 0 })));
  def('fg:pneu', () => F.desfoque(foto(m => { m.cyl(0, 40, 0, 44, 26, 'z', M.plast, M.plast, { seg: 26 }); m.part(); m.cyl(0, 40, 4, 20, 26, 'z', M.cromo, M.cromo, { seg: 20 }); }, { w: 100, h: 100, ox: 50, oy: 90, outline: false, pitch: 2 }), '#0c0c1e', 0.74, 4));

  F.pronto = true;
})(typeof window !== 'undefined' ? window : globalThis);
