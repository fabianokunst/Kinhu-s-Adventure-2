'use strict';
/* =========================================================
   Elenco: aparência de cada personagem, cachorro Farofa,
   Sr. Catraca e retratos para os diálogos.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, PAL = KA.PAL, mat = KA.mat, Bmp = KA.Bmp, col = KA.human.col, HM = KA.human.M, look = KA.look;
  const X3 = (L, i) => L.head[i] / [8.6, 8.8, 8.6][i];

  /* ---------- roupas do Kinhu ---------- */
  // pijama: camiseta laranja em cima, calça de pijama e chinelo embaixo (home office raiz)
  const pj = col(['#3a4a7a', '#5a74b4', '#86a6e0', '#b4d0f8'], { dither: 0.3 }), dot = col(['#c8b040', '#f0dc70', '#fff6b0'], { noLine: true }), strap = col(['#0f3a4a', '#1f6a80', '#38a0b4']), rub = col(['#7a1a2a', '#c02c3c', '#f05a50', '#ff9a80']);
  const flip = (m, s, sk) => { m.ball(0, -1.1, 1.6, [2.3, 1.2, 3.5], sk); m.part(); m.ball(0, -2.1, 1.7, [2.9, 0.65, 4.4], rub); m.limb(-2.2, -1.2, 0.8, 0, 0.1, 3.2, 0.5, 0.5, strap, { id: m.pid }); m.limb(2.2, -1.2, 0.8, 0, 0.1, 3.2, 0.5, 0.5, strap, { id: m.pid }); };
  look.pijama = Object.assign({}, look.kinhu, { pants: pj, pantsPaint: (h, nx, ny, nz) => ((Math.floor(h * 5 + nx * 2) + Math.floor(nz * 3)) % 3 === 0 && Math.abs((h * 5) % 1 - 0.5) < 0.22 ? dot : null), footFn: flip });
  look.chinelo = Object.assign({}, look.kinhu, { footFn: flip });                         // jeans + chinelo
  look.cafe = Object.assign({}, look.kinhu, { shirt: ['#6a1016', '#a8221c', '#e8402e', '#ff7a5a', '#ffc0a0'] });   // turbinado com café
  look.terno = Object.assign({}, look.kinhu, { shirt: ['#14182c', '#232a48', '#38426a', '#56629a'], sleeve: 2 });

  /* ---------- colegas de trabalho ---------- */
  const HAIRS = {
    curly: (m, L, hc) => { const X = X3(L, 0), Y = X3(L, 1), Z = X3(L, 2), r = U.rng(9); for (let i = 0; i < 26; i++) { const a = r() * U.TAU, e = r() * 1.7 - 0.25, q = Math.cos(e), x = Math.cos(a) * q, z = Math.sin(a) * q, y = Math.sin(e); if (z > 0.45 && y < 0.62) continue; m.ball(x * 8.2 * X, y * 8.4 * Y + 0.8, z * 8.0 * Z - 0.6, (2.6 + r()) * X, hc, { id: m.pid }); } },
    bob: (m, L, hc) => { const X = X3(L, 0), Y = X3(L, 1), Z = X3(L, 2); m.ball(0, 0.9 * Y, -0.9 * Z, [9.5 * X, 9.4 * Y, 9.0 * Z], hc, { paint: (x, y, z) => (z > 0.36 && y < 0.58 && y > -1 ? false : null) }); for (const s of [-1, 1]) m.limb(s * 8.0 * X, 1 * Y, 0.4, s * 8.0 * X, -6.5 * Y, 0.8, 2.3 * X, 1.9 * X, hc, { id: m.pid }); },
    bun: (m, L, hc) => { const X = X3(L, 0), Y = X3(L, 1), Z = X3(L, 2); m.ball(0, 0.8 * Y, -0.7 * Z, [9.2 * X, 9.1 * Y, 8.8 * Z], hc, { paint: (x, y, z) => (z > 0.3 && y < 0.6 ? false : null) }); m.part(); m.ball(0, 9.6 * Y, -2.8 * Z, 3.9 * X, hc); },
    spiky: (m, L, hc) => { const X = X3(L, 0), Y = X3(L, 1); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.4; m.limb(Math.sin(a) * 6 * X, Math.cos(a) * 6.6 * Y, 1 - (i % 3), Math.sin(a) * 9.6 * X, Math.cos(a) * 11.4 * Y, 1.4 - (i % 3) * 2, 2.5 * X, 0.5 * X, hc, { id: m.pid }); } },
    quiff: (m, L, hc) => { const X = X3(L, 0), Y = X3(L, 1), Z = X3(L, 2); m.ball(0, 6.4 * Y, 2.6 * Z, [6.6 * X, 3.8 * Y, 5.6 * Z], hc); m.ball(1.4 * X, 7.8 * Y, 5.0 * Z, [4.4 * X, 2.6 * Y, 3.2 * Z], hc); },
    ponytail: (m, L, hc) => { const X = X3(L, 0), Y = X3(L, 1), Z = X3(L, 2); m.ball(0, 0.8 * Y, -0.7 * Z, [9.2 * X, 9.1 * Y, 8.8 * Z], hc, { paint: (x, y, z) => (z > 0.3 && y < 0.6 ? false : null) }); m.part(); m.limb(0, 5 * Y, -8.6 * Z, 0, -5 * Y, -11.5 * Z, 3.2 * X, 1.4 * X, hc); },
  };
  // boné, quepe, touca de cozinha...
  const cap = (c, brim) => (m, L) => { const X = X3(L, 0), Y = X3(L, 1), Z = X3(L, 2), k = col(c); m.part(); m.ball(0, 2.6 * Y, -0.2, [9.1 * X, 7.6 * Y, 9.0 * Z], k, { paint: (x, y) => (y < 0.06 ? false : null) }); m.ball(0, 3.4 * Y, 7.4 * Z, [6.8 * X, 0.95 * Y, 5.4 * Z], col(brim || c)); };
  const chef = (m, L) => { const X = X3(L, 0), Y = X3(L, 1), w = col(PAL.white, { dither: 0.3 }); m.part(); m.limb(0, 5.2 * Y, -0.4, 0, 9 * Y, -0.4, 7.7 * X, 7.4 * X, w); m.part(); const id = m.pid; m.ball(0, 13 * Y, -0.4, [8.6 * X, 4.8 * Y, 8 * X], w, { id }); for (const s of [-1, 1]) m.ball(s * 5.2 * X, 12.2 * Y, 0.6, [5.2 * X, 4.4 * Y, 6 * X], w, { id }); };
  const tie = c => (m, L) => { const k = col(c, { dither: 0.2 }), z = L.torso[2] + 0.35; m.part(); m.limb(0, L.shY + 1.2, z - 1.5, 0, L.shY - 0.4, z + 0.1, 1.2, 0.8, k, { id: m.pid }); m.limb(0, L.shY - 0.6, z + 0.2, 0, L.bellyY - 1.4, L.belly[2] + L.bellyZ + 0.4, 0.8, 1.45, k, { id: m.pid }); };
  const headset = (m, L) => { const X = X3(L, 0), Y = X3(L, 1), k = HM.black, q = 10; m.part(); for (let i = 0; i < q; i++) { const a = (i / q) * Math.PI, b = ((i + 1) / q) * Math.PI; m.limb(Math.cos(a) * 10.4 * X, Math.sin(a) * 11 * Y, 0, Math.cos(b) * 10.4 * X, Math.sin(b) * 11 * Y, 0, 1.0 * X, 1.0 * X, k, { id: m.pid }); } for (const s of [-1, 1]) { m.part(); m.ball(s * 10 * X, -0.6 * Y, 0, [2.0 * X, 3.5 * Y, 3.2 * X], col(['#5a1a6a', '#9a3ab0', '#d070e0', '#f4b8ff'])); } m.part(); m.limb(-10 * X, -3 * Y, 1.4, -4.4 * X, -6.6 * Y, 8.0 * X, 0.5 * X, 0.5 * X, k, { id: m.pid }); m.ball(-4.2 * X, -6.7 * Y, 8.2 * X, 1.05 * X, k, { id: m.pid }); };
  const shirt4 = c => C.ramp(c, 5, { dark: 0.3, light: 0.18 });
  Object.assign(look, {
    bia: { hair: 'long', hairFn: HAIRS.curly, hairCol: '#4a2820', skin: ['#5e2e22', '#8a4a32', '#b87048', '#dc9c6c', '#f4c89c'], shirt: shirt4('#7a4ad0'), pants: ['#1a1a28', '#2e2e42', '#48485e', '#6a6a84'], sleeve: 2, headFn: headset, nose: 1.4, torso: [5.7, 6.2, 4.6], belly: [5.5, 5, 4.6] },
    ademir: { hair: 'short', hairCol: '#a8a8b4', mustache: ['#6a6a78', '#a0a0ae', '#d4d4de', '#f4f4fa'], brow: '#8a8a98', shirt: shirt4('#5a9ad8'), pants: ['#101830', '#1c2850', '#2e3e74', '#4a5e9e'], sleeve: 0.7, headFn: cap(['#0e1a3a', '#1c2f62', '#2e4a92', '#4e70c0']), torsoFn: tie('#1c2f62'), belly: [6.8, 5.4, 6.0] },
    neide: { hair: 'long', hairCol: '#5a2a1a', skin: ['#7a3e34', '#a86248', '#d49070', '#f0b894', '#ffe0c8'], shirt: shirt4('#d84048'), pants: ['#5a1a30', '#8a2a44', '#b84460', '#e07088'], headFn: chef, hipY: 9.4, torso: [7.6, 6.4, 6.4], belly: [8.6, 6.4, 7.6], shW: 7.2, armR: 2.9, foreR: 2.4, handR: 2.4, skirt: 3.5, earring: '#f0c020',
      torsoFn: (m, L) => { const w = col(PAL.white, { dither: 0.3 }); m.part(); m.ball(0, L.bellyY - 0.4, L.bellyZ + 0.55, [L.belly[0] * 0.86, L.belly[1] * 1.12, L.belly[2]], w, { paint: (x, y, z) => (z < 0.42 ? false : null) }); m.limb(0, 1, L.belly[2] * 0.86, 0, -4.4, L.belly[2] * 0.95, 4.6, 5.6, w, { paint: (h, nx, ny, nz) => (nz < 0.35 ? false : null) }); } },
    vera: { hair: 'long', hairFn: HAIRS.bob, hairCol: ['#7a7a90', '#a8a8bc', '#d0d0de', '#f4f4fc'], brow: '#8a8a9c', skin: ['#84463a', '#b06c52', '#dc9c7c', '#f8c8a8', '#ffeadc'], shirt: shirt4('#d02848'), pants: shirt4('#a01c38'), sleeve: 2, skirt: 4.5, earring: '#fff4d8', nose: 1.3, torso: [5.6, 6.2, 4.6], belly: [5.4, 5, 4.6], torsoFn: (m, L) => { const w = col(PAL.white, { amb: 0.15 }); m.part(); for (let i = -4; i <= 4; i++) m.ball(i * 0.85, L.shY + 0.6 - (16 - i * i) * 0.09, L.torso[2] - 0.2 - i * i * 0.07, 0.75, w, { id: m.pid }); } },
    cida: { hair: 'long', hairFn: HAIRS.bun, hairCol: '#7a3418', glasses: '#c02050', shirt: shirt4('#e06a9a'), pants: ['#2a1a30', '#442c4c', '#66446e', '#8c6496'], sleeve: 2, skirt: 4.4, nose: 1.3, torso: [5.6, 6.2, 4.6], belly: [5.6, 5, 4.7] },
    junior: { hair: 'short', hairFn: HAIRS.spiky, hairCol: '#c88a3a', brow: '#8a5a20', shirt: shirt4('#48b060'), pants: ['#1c2440', '#30406c', '#4c6298', '#7490c4'], sleeve: 0.6, torso: [5.2, 6.2, 4.2], belly: [5.0, 5, 4.2], shW: 5.4 },
    chefe: { hair: 'side', hairFn: HAIRS.quiff, hairCol: '#2a1a14', mustache: '#2a1a14', shirt: PAL.white, pants: ['#141828', '#242c48', '#3a4670', '#5a689a'], sleeve: 2, torsoFn: tie('#d02838'), torso: [7.4, 6.6, 6.0], belly: [8.0, 6.2, 7.2], shW: 7 },
  });
  // colega genérico: cada número dá uma pessoa diferente (sempre a mesma)
  const SK = [PAL.skin, ['#5e2e22', '#8a4a32', '#b87048', '#dc9c6c', '#f4c89c'], ['#3a1c16', '#5e3224', '#865036', '#ae7450', '#d4a078'], ['#84463a', '#b06c52', '#dc9c7c', '#f8c8a8', '#ffeadc']];
  const cg = new Map();
  look.colega = n => {
    if (cg.has(n)) return cg.get(n);
    const r = U.rng(n * 7919 + 31), fem = r() < 0.5, hc = r.pick(['#2a1a14', '#4a2a18', '#7a4a20', '#c08a3a', '#1c1c24', '#8a3a1a']), hf = fem ? r.pick(['bob', 'bun', 'ponytail', 'curly']) : r.pick([null, 'spiky', 'quiff', 'curly']);
    const L = { hair: fem ? 'long' : r.pick(['short', 'side']), hairFn: hf ? HAIRS[hf] : null, hairCol: hc, skin: r.pick(SK), shirt: r.chance(0.4) ? PAL.white : shirt4(r.pick(['#4a8ad8', '#d85a5a', '#58b070', '#b070d0', '#e0a040', '#5ab0c0'])), pants: r.pick([['#141828', '#242c48', '#3a4670', '#5a689a'], ['#2a2420', '#4a4038', '#6e6256', '#948878'], ['#1a1a28', '#2e2e42', '#48485e', '#6a6a84']]), sleeve: r.pick([0.65, 2, 2]), glasses: r.chance(0.3) ? r.pick(['#2a2a34', '#a03040', '#305090']) : false, torso: fem ? [5.6, 6.2, 4.6] : [6.2, 6.4, 5], belly: fem ? [5.6, 5, 4.7] : [5.6 + r() * 2, 5.2, 4.8 + r() * 2], mustache: !fem && r.chance(0.25) ? hc : null, nose: fem ? 1.3 : 1.7, skirt: fem && r.chance(0.5) ? 4.4 : 0, earring: fem && r.chance(0.6) ? '#f0c020' : null };
    if (!fem && r.chance(0.65)) L.torsoFn = tie(r.pick(['#c02838', '#2850a8', '#287848', '#282838']));
    cg.set(n, L); return L;
  };
  // mesmo colega, só que ZUMBI de sono: pele pálida-esverdeada, olheiras
  const zg = new Map(), bag = col(['#4a3a6a', '#6a5488', '#8a74a4'], { noLine: true, prio: 1.4 });
  look.zumbi = n => { if (zg.has(n)) return zg.get(n); const L = Object.assign({}, look.colega(n)); delete L._full; L.skin = ['#2c4a42', '#4c7560', '#7aa680', '#a8cc9c', '#d4ecc0']; const hf = L.headFn; L.headFn = (m, l, f, M) => { if (hf) hf(m, l, f, M); const X = X3(l, 0), Y = X3(l, 1); m.part(); for (const s of [-1, 1]) m.limb(s * 1.9 * X, -0.9 * Y, l.head[2] * 0.98, s * 4.6 * X, -0.9 * Y, l.head[2] * 0.86, 0.75 * X, 0.6 * X, bag, { id: m.pid }); }; zg.set(n, L); return L; };

  /* ---------- Sr. Catraca: o vilão ----------
     terno preto e, no lugar da cabeça, uma catraca de metal com olhos de LED.
     face.spin = giro dos três braços (graus); face.led = cor dos olhos */
  const ME = mat(PAL.metal, { gloss: 0.55, shine: 18, dither: 0.4 }), DK = mat(['#0c0e18', '#1a1e2e', '#2c3248', '#465070'], { gloss: 0.2 }), RED = mat(['#7a0c18', '#e02030', '#ff6050', '#ffd0a0'], { flat: true, amb: 0.5, prio: 2.4, noLine: true }), GRN = mat(['#0a5a2a', '#28d860', '#a0ffb0'], { flat: true, amb: 0.5, prio: 2.4, noLine: true }), YEL = mat(['#a86a08', '#ffc828', '#fff0a0'], { flat: true, amb: 0.5, prio: 1.6, noLine: true });
  look.catraca = {
    hipY: 13.5, hipW: 2.7, thigh: 6.4, shin: 6.0, thighR: 2.4, kneeR: 2.0, ankleR: 1.7, foot: [2.2, 1.6, 4.0], torso: [6.4, 7.4, 4.6], torsoY: 7.6, belly: [5.2, 6, 4.2], bellyY: 3.2, bellyZ: 0.2, shW: 7.0, shY: 12.4, upper: 6.2, fore: 6.0, armR: 2.0, foreR: 1.7, handR: 1.9, sleeve: 2, neckY: 14.6, headY: 6.4, head: [7.4, 7.6, 6.2],
    skin: PAL.metal, hair: 'bald', shirt: ['#0c0e18', '#1a1e30', '#2c3350', '#4a5478'], pants: ['#0c0e18', '#181c2c', '#282e48', '#424a6c'], shoe: ['#08080c', '#181820', '#34343f', '#686878'], sole: ['#181820', '#2c2c38', '#484858'], glove: PAL.white, noBrow: true,
    torsoFn: (m, L) => { const w = col(PAL.white); m.part(); m.ball(0, L.shY - 3.4, 1.2, [2.6, 4.6, L.torso[2] - 0.6], w, { paint: (x, y, z) => (z < 0.5 ? false : null) }); tie(['#7a0c18', '#c01c2c', '#f04848', '#ff9088'])(m, L); },
    customHead: (m, L, F) => {
      const sp = F.spin || 0; m.part(); m.box(0, 0.6, -0.4, 13.6, 13.4, 9.6, { all: ME, front: DK, top: ME }); // caixa
      m.part(); m.box(0, 8.0, -0.4, 15, 1.8, 11, ME); m.box(0, -6.4, -0.4, 14.6, 1.6, 10.6, ME);
      m.part(); m.box(0, 10.2, -0.4, 5.4, 2.8, 4, F.go ? GRN : RED);                           // sinaleira
      const e = F.eyes || 'open', led = F.go ? GRN : F.led === 'amarelo' ? YEL : RED;
      for (const s of [-1, 1]) { m.part(); if (e === 'x') for (const q of [-1, 1]) m.limb(s * 3.4 - 1.6, 3.2 - q * 1.6, 4.8, s * 3.4 + 1.6, 3.2 + q * 1.6, 4.8, 0.55, 0.55, led, { id: m.pid }); else { const slope = e === 'angry' ? 1.1 : e === 'happy' ? -0.7 : 0.35; m.limb(s * 1.5, 3.2 - slope * 0.7, 4.7, s * 5.1, 3.2 + slope, 4.6, 0.95, 0.95, led, { id: m.pid }); } }
      m.part(); m.box(0, -3.9, 4.6, 7.6, 1.1, 0.8, mat(['#000008', '#0c0c14', '#1c1c28'])); if (F.mouth === 'open' || F.mouth === 'scream') m.box(0, -4.0, 5.0, 6.2, F.mouth === 'scream' ? 2.6 : 1.5, 0.5, led); // fenda do crachá = boca
      m.push().tr(0, -0.6, 5.4).rz(sp); m.part(); m.cyl(0, 0, 0.6, 2.2, 2, 'z', ME, ME); const id = m.pid + 1; m.part(); for (let i = 0; i < 3; i++) { const a = (i / 3) * U.TAU + Math.PI / 2; m.limb(Math.cos(a) * 1.4, Math.sin(a) * 1.4, 1.2, Math.cos(a) * 9.6, Math.sin(a) * 9.6, 4.4, 1.05, 1.15, ME, { id: id + i }); m.ball(Math.cos(a) * 9.8, Math.sin(a) * 9.8, 4.5, 1.6, mat(['#7a0c18', '#c01c2c', '#f04848', '#ff9088'], { gloss: 0.3 }), { id: id + i }); } m.pid += 4; m.pop();
    },
  };

  /* ---------- Farofa: vira-lata caramelo ----------
     KA.dog.get(anim, t, yaw, extra): anims idle, run, walk, sit, bark, sleep, happy; extra.badge = crachá na boca */
  const DG = mat(PAL.dog, { dither: 0.6 }), DW = mat(['#b89878', '#e0c8a8', '#f8ecd8', '#ffffff'], { dither: 0.5 }), EAR = mat(['#4e2a14', '#7c481e', '#a86a30', '#cc9050']), NZ = mat(['#120c10', '#2a2024', '#5a4a50'], { prio: 2, noLine: true, gloss: 0.4 }), TNG = mat(['#a83050', '#e8607a', '#ff9ab0'], { prio: 1.6, noLine: true }), COL = mat(['#1c3a8a', '#2e62d8', '#6a9cff'], { prio: 1.3 }), BDG = mat(['#a8b0c8', '#eef2ff', '#ffffff'], { prio: 1.3 });
  function dog(m, P) {
    const y0 = 7.2 + (P.y || 0); m.push().tr(0, y0, 0).rx(P.pitch || 0).rz(P.roll || 0);
    m.part(); const id = m.pid; m.limb(0, 0, -5.2, 0, 0.5, 4.4, 3.9, 4.3, DG, { id, paint: (h, nx, ny) => (ny < -0.62 ? DW : null) });
    // cauda
    m.part(); m.push().tr(0, 2.2, -8.4).rz(P.tail || 0).rx(-22); m.limb(0, 0, 0, 0, 4.4, -1.6, 1.3, 1.15, DG, { id: m.pid }); m.limb(0, 4.4, -1.6, 0, 7.2, 0.6, 1.15, 0.8, DG, { id: m.pid, paint: h => (h > 0.6 ? DW : null) }); m.pop();
    // patas [avanço, dobra]
    const lg = P.legs || [[0, 0], [0, 0], [0, 0], [0, 0]];
    [[-2.5, 3.8], [2.5, 3.8], [-2.5, -5], [2.5, -5]].forEach(([x, z], i) => { m.part().push().tr(x, -1.6, z).rx(-lg[i][0]); m.limb(0, 0, 0, 0, -2.8, 0, 1.95, 1.4, DG, { id: m.pid }); m.tr(0, -2.8, 0).rx(i > 1 ? -lg[i][1] : lg[i][1]); m.limb(0, 0, 0, 0, -2.0, 0, 1.4, 1.2, DW, { id: m.pid }); m.ball(0, -2.2, 0.7, [1.5, 1.0, 1.9], DW, { id: m.pid }); m.pop(); });
    // cabeça
    const h = P.head || [0, 0, 0]; m.push().tr(0, 3.4, 6.2).ry(h[0]).rx(h[1]).rz(h[2] || 0); m.part(); m.limb(0, -3, -1.5, 0, 0.5, 0.5, 2.8, 2.6, DG); m.limb(0, -2.4, -0.6, 0, -2.0, 0.2, 3.15, 3.15, COL);
    m.part(); m.tr(0, 3.6, 1.6); m.ball(0, 0, 0, [4.7, 4.4, 4.5], DG); m.limb(0, -1.3, 2.6, 0, -1.6, 6.0, 2.5, 1.9, DW, { paint: (q, nx, ny) => (ny > 0.55 ? DG : null) }); m.ball(0, -0.4, 7.5, [1.35, 1.1, 1.0], NZ);
    if (P.mouth) { m.part(); m.ball(0, -3.2 - P.mouth * 0.4, 4.6, [1.7, 0.8 + P.mouth * 0.7, 2.6], mat(['#4a0c1c', '#7a1a2a', '#a83040'], { prio: 1.4, noLine: true })); m.limb(0, -3.2 - P.mouth * 0.5, 5.4, 0.6, -4.2 - P.mouth, 6.4, 1.0, 0.8, TNG); }
    m.part(); for (const s of [-1, 1]) { if (P.eyes === 'closed') m.limb(s * 1.5, 0.9, 4.4, s * 3.1, 0.7, 3.7, 0.45, 0.45, NZ, { id: m.pid }); else { m.ball(s * 2.1, 1.1, 3.7, [1.15, 1.35, 0.9], HM.pupil); m.ball(s * 2.1 - 0.35, 1.6, 4.55, 0.42, HM.glint); } }
    for (const s of [-1, 1]) { m.part(); m.push().tr(s * 3.5, 3.2, -0.4).rz(s * (P.ear === undefined ? 24 : P.ear)); m.limb(0, 0, 0, s * 1.2, -4.6, 0.4, 1.7, 1.1, EAR); m.pop(); }
    if (P.badge) { m.part(); m.push().tr(0, -4.6, 6.6).rz(P.badgeRot || 0); m.limb(-2.4, 1.6, 0, 2.4, 1.6, 0, 0.4, 0.4, COL, { id: m.pid }); m.box(0, -2.4, 0.3, 5.0, 6.4, 0.7, BDG); m.box(0, -1.2, 0.8, 2.6, 2.6, 0.3, mat(['#7c2c0c', '#c45a0e', '#f8861c', '#ffb045'], { prio: 2, noLine: true })); m.box(0, -4.2, 0.8, 3.2, 0.7, 0.3, mat(['#24397a', '#3a5cae', '#5a82d2'], { prio: 2, noLine: true })); m.pop(); }
    m.pop(); m.pop(); return m;
  }
  const sn = Math.sin, DA = {
    idle: { n: 4, fps: 6, fn: t => ({ tail: sn(t * U.TAU) * 26, y: sn(t * U.TAU) * 0.15, mouth: 0.5 }) },
    walk: { n: 6, fps: 11, fn: t => { const s = sn(t * U.TAU), c = Math.cos(t * U.TAU); return { tail: c * 14, y: Math.abs(s) * 0.4, legs: [[24 * s, 18 * Math.max(0, c)], [-24 * s, 18 * Math.max(0, -c)], [-24 * s, 18 * Math.max(0, -c)], [24 * s, 18 * Math.max(0, c)]] }; } },
    run: { n: 6, fps: 18, fn: t => { const p = t * U.TAU, s = sn(p); return { tail: sn(p * 2) * 10, y: Math.abs(sn(p + 0.6)) * 2.0, pitch: Math.cos(p) * 9, legs: [[54 * s, 34 * Math.max(0, Math.cos(p))], [54 * sn(p - 0.5), 34 * Math.max(0, Math.cos(p - 0.5))], [-54 * sn(p - 0.2), 30 * Math.max(0, -Math.cos(p))], [-54 * sn(p - 0.7), 30 * Math.max(0, -Math.cos(p - 0.5))]], ear: 60 + 20 * Math.cos(p), mouth: 1, head: [0, -6, 0] }; } },
    sit: { n: 4, fps: 6, fn: t => ({ y: -1.4, pitch: -34, tail: sn(t * U.TAU) * 34, legs: [[-34, 0], [-34, 0], [92, 40], [92, 40]], head: [0, 34, 0], mouth: 0.6 }) },
    happy: { n: 4, fps: 14, fn: t => ({ y: Math.max(0, sn(t * U.TAU)) * 2.4, tail: sn(t * U.TAU * 2) * 44, mouth: 1.2, legs: [[12, 6], [12, 6], [-8, 6], [-8, 6]], head: [0, -14, 0], ear: 50 }) },
    bark: { n: 2, fps: 8, fn: t => ({ pitch: t < 0.5 ? 0 : -7, head: [0, t < 0.5 ? 2 : -18, 0], mouth: t < 0.5 ? 0 : 2.2, tail: 14, legs: [[12, 0], [12, 0], [-10, 0], [-10, 0]] }) },
    sleep: { n: 4, fps: 3, fn: t => ({ y: -3.6 + sn(t * U.TAU) * 0.25, legs: [[78, 20], [78, 20], [-70, 30], [-70, 30]], head: [16, 30, 0], eyes: 'closed', tail: -30 }) },
  };
  const dc = new Map();
  KA.dog = {
    anims: DA, model: dog,
    get(name, t = 0, yaw = 62, e = {}) { const a = DA[name] || DA.idle, i = U.mod(Math.floor(t * a.n + 1e-6), a.n), key = [name, i, Math.round(yaw), e.badge ? 1 : 0, e.s || 1, e.pitch || 0].join('|'); let b = dc.get(key); if (!b) { const s = e.s || 1.0, m = new KA.Model(), p = a.fn(i / a.n); p.badge = e.badge; dog(m, p); b = m.render({ w: Math.ceil(46 * s), h: Math.ceil(36 * s), oy: Math.ceil(33 * s), s, yaw, pitch: e.pitch || 0 }); dc.set(key, b); } return b; },
    at(name, tick, yaw, e) { const a = DA[name] || DA.idle; return this.get(name, ((tick * a.fps) / 60 / a.n) % 1, yaw, e); },
  };

  /* ---------- elenco dos diálogos ---------- */
  const EMO = { // emoção → rosto
    normal: { mouth: 'smile' }, feliz: { mouth: 'grin', eyes: 'happy' }, fala: { mouth: 'open' }, susto: { mouth: 'o', eyes: 'wide', brow: 0.6 }, grito: { mouth: 'scream', eyes: 'wide', brow: 0.8 }, bravo: { mouth: 'grit', eyes: 'angry', brow: -1 }, triste: { mouth: 'sad', eyes: 'half', brow: 0.9 }, sono: { mouth: 'o', eyes: 'closed' }, malandro: { mouth: 'grin', eyes: 'half', brow: -0.4, look: [0.9, 0] }, serio: { mouth: 'flat', brow: -0.3 }, tonto: { mouth: 'o', eyes: 'x' }, pensa: { mouth: 'flat', look: [0.6, 0.9], brow: 0.3 },
  };
  KA.emo = EMO;
  KA.cast = {
    kinhu: { name: 'KINHU', look: 'kinhu', bg: ['#1e4a8a', '#3a8ad0', '#8ad0f0'], voz: 1.0 }, bia: { name: 'BIA DO TI', look: 'bia', bg: ['#2a1050', '#5a2a90', '#a060d0'], voz: 1.5 }, ademir: { name: 'SEU ADEMIR', look: 'ademir', bg: ['#1a3a4a', '#2a6a7a', '#60b0a8'], voz: 0.75 }, neide: { name: 'DONA NEIDE', look: 'neide', bg: ['#5a1a10', '#a84020', '#f09040'], voz: 1.15 }, vera: { name: 'DONA VERA', look: 'vera', bg: ['#0a4a6a', '#20a0b0', '#f0e0a0'], voz: 1.3 }, cida: { name: 'CIDA DO RH', look: 'cida', bg: ['#4a1a40', '#90407a', '#e090b0'], voz: 1.4 }, junior: { name: 'JÚNIOR, O ESTAGIÁRIO', look: 'junior', bg: ['#1a4a20', '#3a8a40', '#a0d070'], voz: 1.6 }, chefe: { name: 'COORDENADOR', look: 'chefe', bg: ['#2a2a3a', '#50505e', '#8a8a9a'], voz: 0.85 },
    catraca: { name: 'SR. CATRACA', look: 'catraca', bg: ['#1a0408', '#5a0c18', '#c03020'], voz: 0.55 }, farofa: { name: 'FAROFA', dog: true, bg: ['#2a5a20', '#5a9a30', '#c0dc60'], voz: 1.9 }, sistema: { name: 'SISTEMA', bg: ['#04140c', '#0a3a20', '#10703a'], voz: 0.9 },
  };
  const PC = new Map();
  /* retrato 48x48 com fundo. KA.portrait('bia', 'feliz', falando 0/1) */
  KA.portrait = function (who, emo = 'normal', talk = 0, size = 48) {
    const key = [who, emo, talk, size].join('|'); let b = PC.get(key); if (b) return b;
    const c = KA.cast[who] || KA.cast.sistema, f = Object.assign({}, EMO[emo] || EMO.normal), k = size / 48; b = new Bmp(size, size); b.gradV(0, 0, size, size, c.bg, { steps: 9 });
    for (let i = 0; i < size; i += 6) for (let y = 0; y < size; y++) if (((i + y) % 12) < 1) b.px[y * size + ((i + y) % size)] = C.mix(b.px[y * size + ((i + y) % size)], '#ffffff', 0.12);
    if (talk) { if (f.mouth === 'open') f.mouth = 'smile'; else if (f.mouth !== 'scream' && f.mouth !== 'grit') f.mouth = 'open'; else if (f.mouth === 'grit') f.mouth = 'open'; }
    let s;
    if (c.dog) { const m = new KA.Model(); dog(m, { mouth: talk ? 1.6 : 0.5, eyes: emo === 'sono' ? 'closed' : 'open', badge: emo === 'cracha', ear: emo === 'susto' ? 80 : 24 }); s = m.render({ w: size, h: size, s: 2.5 * k, yaw: 24, ox: size / 2 - 10 * k, oy: size * 0.5 + 33 * k }); }
    else if (who === 'sistema') { s = new Bmp(size, size); s.rect(8 * k, 9 * k, 32 * k, 24 * k, '#c8d0c0'); s.rect(10 * k, 11 * k, 28 * k, 19 * k, '#06200f'); for (let i = 0; i < 4; i++) s.rect(12 * k, (13 + i * 4) * k, (8 + ((i * 7 + talk * 5) % 16)) * k, 2 * k, '#40f080'); s.rect(20 * k, 33 * k, 8 * k, 4 * k, '#98a090'); s.rect(13 * k, 37 * k, 22 * k, 3 * k, '#c8d0c0'); s.outline(KA.PAL.out); }
    else { const L = look[c.look], big = who === 'catraca' ? 1.72 : who === 'neide' ? 1.85 : 2.12; s = KA.human.head(L, f, { w: size, h: size, s: big * k, yaw: who === 'kinhu' ? 24 : -24, ox: size / 2, oy: size * (who === 'neide' ? 0.62 : 0.52), head: [0, emo === 'triste' ? 10 : 2, emo === 'pensa' ? 6 : 0] }); }
    b.paste(s); PC.set(key, b); return b;
  };
})(typeof window !== 'undefined' ? window : globalThis);
