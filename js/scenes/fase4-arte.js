'use strict';
/* =========================================================
   FASE 4 — OPERAÇÃO COXINHA: toda a ARTE da fase.
   Vista 3/4 de cima (como nos clássicos): cada móvel tem o
   TAMPO (visto de cima) e a FRENTE (de pé), pintados à mão com
   rampas de cor e pontilhado; o que é redondo (panelas, comida,
   bichos) é modelado em 3D com KA.Model e "fotografado".

   1. ferramentas de pintura        5. móveis da câmara fria
   2. comida e utensílios           6. móveis da cozinha
   3. móveis do corredor            7. despensa VIP
   4. móveis do depósito            8. pisos e paredes ...
   Tudo que a lógica usa fica em KA.f4 e em KA.art ('f4:...').
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, PAL = KA.PAL, Bmp = KA.Bmp, mat = KA.mat;
  const F = KA.f4 = { T: 16 };
  const R = (...c) => C.list(c), def = (n, fn) => KA.art.def('f4:' + n, fn), get = n => KA.art.get('f4:' + n);

  /* ---------------------------------------------------------
     1. FERRAMENTAS
     --------------------------------------------------------- */
  // rampas (escura → clara): sombra fria, luz quente
  const X = F.X = {
    inox: R('#1c2436', '#36425a', '#586982', '#8497b0', '#b4c5d9', '#e0ebf7', '#ffffff'),
    aco: R('#141a28', '#28324a', '#435170', '#66789a', '#93a6c2', '#c6d4e8'),
    branco: R('#59638a', '#8c98b8', '#bcc8dc', '#e2eaf5', '#ffffff'),
    creme: R('#6e5a50', '#a08a72', '#cfbb98', '#ecdcba', '#fff6de'),
    mad: R('#2c1610', '#4e2a18', '#7a4826', '#a86c38', '#d09a54', '#f0c884'),
    madEsc: R('#1c0e10', '#341a16', '#52301e', '#74482a', '#9a683c', '#c08e58'),
    papelao: R('#4a2e1c', '#7a5230', '#a87a48', '#cda268', '#e8c690', '#fbe6bc'),
    verde: R('#0c3034', '#17504e', '#2a766c', '#4a9c88', '#86c4a8', '#c4e8cc'),
    folha: R('#0c2a22', '#165034', '#2c7a3e', '#58a846', '#9cd45c', '#dcf490'),
    barro: R('#4a1c14', '#7c3420', '#b05a30', '#d88848', '#f4b878'),
    gelo: R('#1c3a78', '#3468b0', '#5c9cd8', '#94ccf0', '#cceefc', '#ffffff'),
    verm: R('#4e0c1c', '#8a1c28', '#cc3238', '#f06850', '#ffb090'),
    ouro: R('#5a2c08', '#98580c', '#d8901c', '#ffc83c', '#ffec90', '#fffde0'),
    preto: R('#0a0a14', '#161824', '#262a3a', '#3c4258', '#5c6480'),
    roxo: R('#140a2a', '#281448', '#442268', '#683a8c', '#9862b4', '#cc9cdc'),
    azul: R('#101c4c', '#1e3a84', '#3464bc', '#5c94e4', '#9cc8fc', '#dcf0ff'),
    tijolo: R('#3c1a1c', '#662c26', '#8e4630', '#b46a44', '#d49468'),
    cimento: R('#2e2c3a', '#4c4a56', '#6c6a72', '#8e8a8c', '#b0aaa4', '#d2cab8'),
  };
  // degradê pontilhado de a (alto à esquerda) até z (embaixo à direita); o.tex soma textura
  function face(b, x, y, w, h, ramp, a, z, o = {}) {
    const rx = o.rx === undefined ? 0.35 : o.rx, dz = o.dither === undefined ? 0.8 : o.dither, tex = o.tex;
    return b.rect(x, y, w, h, (i, j) => { let t = a + (z - a) * (((i - x + 0.5) / w) * rx + ((j - y + 0.5) / h) * (1 - rx)); if (tex) t += tex(i - x, j - y); return D.pick(ramp, t, i, j, dz); });
  }
  // texturas prontas (somam à luz)
  const escovado = (s = 1) => (x, y) => (U.noise(x / 11, y * 0.9, 31 * s) - 0.5) * 0.22 + ((x * 1.0 + y * 2.2 + 400) % 46 < 7 ? 0.13 : 0);
  const veio = (s = 1, k = 0.3) => (x, y) => (U.noise(x / 13 + Math.sin(y * 0.5) * 0.4, y * 0.75, 77 * s) - 0.5) * k;
  const sujo = (s = 1, k = 0.2) => (x, y) => (U.fbm(x / 9, y / 9, 3, s * 13) - 0.5) * k;
  /* móvel em caixa: tampo de w x d e frente de w x h, com 1px de borda para o contorno.
     âncora: canto de baixo à esquerda (onde encosta no chão). fn(b, y0) pinta os detalhes; o.pos = depois do contorno (vidro);
     x vai de 1 a w; tampo de 1 a d; frente de d+1 a d+h */
  function movel(w, d, h, topo, frente, fn, o = {}) {
    const extra = o.alto || 0, b = new Bmp(w + 2, d + h + 2 + extra), y0 = 1 + extra;
    if (d > 0) { face(b, 1, y0, w, d, topo.r, topo.a === undefined ? 0.92 : topo.a, topo.z === undefined ? 0.62 : topo.z, topo); }
    if (h > 0) { face(b, 1, y0 + d, w, h, frente.r, frente.a === undefined ? 0.56 : frente.a, frente.z === undefined ? 0.26 : frente.z, frente); }
    if (d > 0 && !o.semQuina) { // quinas: luz em cima/esquerda, fio claro onde o tampo dobra para a frente
      const t = topo.r, n = t.length; b.rect(1, y0, w, 1, t[n - 1]); b.rect(1, y0, 1, d, t[n - 1]); b.rect(w, y0 + 1, 1, d - 1, t[Math.max(0, n - 4)]);
      b.rect(1, y0 + d - 1, w, 1, t[n - 2]); if (h > 1) b.rect(1, y0 + d, w, 1, frente.r[Math.max(0, 1)]);
    }
    if (fn) fn(b, y0);
    if (o.canto !== 0) for (const [x, y] of [[1, y0], [w, y0], [1, y0 + d + h - 1], [w, y0 + d + h - 1]]) b.px[y * b.w + x] = 0;
    b.outline(o.cont || 'auto', { k: 0.82 }); if (o.pos) o.pos(b, y0); b.ox = 1; b.oy = d + h + 1 + extra; return b;
  }
  // cola um Bmp pela âncora
  const cola = (b, s, x, y, o) => b.paste(s, x - s.ox, y - s.oy, o);
  // sombra oval no chão (usada em tudo que é solto)
  F.sombra = (g, x, y, rx, ry = rx * 0.45, k = 0.34) => g.oval(x, y, rx, ry, '#1a1024', { alpha: k });
  // foto padrão dos objetos redondos vistos de cima
  const foto = (fn, w, h, o = {}) => KA.photo(fn, Object.assign({ w, h, pitch: 34, s: 1, oy: h - 3 }, o));

  /* ---------------------------------------------------------
     2. COMIDA E UTENSÍLIOS (modelados em 3D, vistos de cima)
     --------------------------------------------------------- */
  const M = F.M = {
    inox: mat(X.inox, { gloss: 0.4, shine: 14, dither: 0.5 }),
    cobre: mat(R('#3e140c', '#7c3014', '#c0602a', '#ec9a54', '#ffd49c', '#fff2da'), { gloss: 0.4, shine: 12, dither: 0.5 }),
    ferro: mat(X.preto, { gloss: 0.3, shine: 12 }), verm: mat(X.verm, { gloss: 0.3, shine: 14 }), azul: mat(X.azul, { gloss: 0.3 }), verde: mat(X.folha, { gloss: 0.15 }), amar: mat(X.ouro, { gloss: 0.25 }),
    branco: mat(X.branco, { gloss: 0.2, amb: 0.06 }), mad: mat(X.mad, { dither: 0.7 }), pano: mat(X.creme, { dither: 0.7 }), casca: mat(R('#6e2e0c', '#a85418', '#e08a2c', '#ffc05a', '#ffe6a4'), { dither: 0.9 }),
    feijao: mat(R('#240c0c', '#48180e', '#6e2c18', '#98482a', '#c88058'), { gloss: 0.5, shine: 8, dither: 0.8 }), arroz: mat(R('#a8a088', '#dcd4bc', '#f8f4e4', '#ffffff'), { dither: 1 }), molho: mat(R('#6a100c', '#b0241a', '#e84a28', '#ff8a48', '#ffc48a'), { gloss: 0.4, shine: 8 }),
    vidro: mat(R('#2c5a78', '#5a9ab8', '#a4d8e8', '#e4fbff', '#ffffff'), { gloss: 0.6, shine: 10 }), rosa: mat(R('#7a2a48', '#c05070', '#f08a9c', '#ffc4c8', '#fff0ec'), { gloss: 0.25 }), carne: mat(R('#5a1420', '#96283a', '#cc5258', '#f0908a', '#ffd4c8')), laranja: mat(R('#8a3004', '#d05a08', '#ff9020', '#ffc058', '#ffeab0'), { gloss: 0.2 }),
  };
  const rot = (s, cor, tc = '#ffffff') => ({ s, cor, tc }); // rótulo de sacos e caixas
  // panela com tampa, ou aberta com algo cozinhando (o.sopa = material do caldo)
  const panela = (cor, o = {}) => foto(m => {
    const r = o.r || 8, h = o.h || 8; m.cyl(0, h / 2, 0, r, h, 'y', cor, cor, { seg: 24 });
    if (o.cabo) { m.part(); m.limb(r, h * 0.8, 0.5, r + 9, h * 0.95, 1.5, 1.2, 1.5, M.ferro); } else for (const s of [-1, 1]) { m.part(); m.limb(s * r, h * 0.72, -1.6, s * (r + 2.4), h * 0.78, 0, 0.9, 0.9, M.ferro, { id: m.pid }); m.limb(s * (r + 2.4), h * 0.78, 0, s * r, h * 0.72, 1.6, 0.9, 0.9, M.ferro, { id: m.pid }); }
    m.part(); m.cyl(0, h, 0, r + 0.5, 1.2, 'y', cor, cor, { seg: 24 });
    if (o.sopa) { m.part(); m.cyl(0, h + 0.3, 0, r - 1.2, 1, 'y', o.sopa, o.sopa, { seg: 22 }); const q = U.rng(o.n || 3); if (o.bol) for (let i = 0; i < 6; i++) { const a = q() * 6.3, d = q() * (r - 3); m.ball(Math.cos(a) * d, h + 0.8, Math.sin(a) * d, 1 + q() * 0.9, o.bol, { id: m.pid }); } }
    else { m.part(); m.ball(0, h + 0.4, 0, [r + 0.2, 2.8, r + 0.2], cor, { paint: (x, y) => (y < 0 ? false : null) }); m.part(); m.ball(0, h + 3.8, 0, 1.5, M.ferro); }
  }, 2 * ((o.r || 8) + (o.cabo ? 11 : 5)), (o.r || 8) * 1.3 + (o.h || 8) + 12);
  const COM = {
    panInox: () => panela(M.inox), panCobre: () => panela(M.cobre, { r: 7, h: 7 }), panVerm: () => panela(M.verm, { r: 8, h: 7 }), panAzul: () => panela(M.azul, { r: 7, h: 6 }),
    feijao: () => panela(M.ferro, { r: 9, h: 8, sopa: M.feijao, bol: mat(R('#6e2c18', '#a85438', '#e0a080'), { noLine: true }) }), arroz: () => panela(M.inox, { r: 9, h: 7, sopa: M.arroz }), molho: () => panela(M.cobre, { r: 8, h: 6, sopa: M.molho, bol: mat(R('#e84a28', '#ff8a48', '#ffd0a0'), { noLine: true }) }), leiteira: () => panela(M.inox, { r: 6, h: 9, cabo: true, sopa: M.branco }),
    frigideira: () => foto(m => { m.cyl(0, 1.2, 0, 8.4, 2.4, 'y', M.ferro, M.ferro, { seg: 24 }); m.part(); m.cyl(0, 2.2, 0, 7, 0.8, 'y', mat(X.preto, { amb: 0.12 }), mat(X.preto, { amb: 0.14 }), { seg: 22 }); m.part(); m.limb(8, 2, 1, 18, 3, 3, 1.2, 1.6, M.mad); }, 40, 18, { ox: 14 }),
    ovoFrito: () => foto(m => { m.cyl(0, 1.2, 0, 8.4, 2.4, 'y', M.ferro, M.ferro, { seg: 24 }); m.part(); m.ball(-0.5, 2.2, 0, [6, 0.8, 5], M.branco); m.part(); m.ball(0, 3, 0, [2.4, 1.4, 2.2], M.amar); m.part(); m.limb(8, 2, 1, 18, 3, 3, 1.2, 1.6, M.mad); }, 40, 18, { ox: 14 }),
    chaleira: () => foto(m => { m.ball(0, 5, 0, [7, 6, 7], M.verm); m.cyl(0, 0.6, 0, 6, 1.4, 'y', M.verm); m.part(); m.ball(0, 10.8, 0, [3, 1.2, 3], M.ferro); m.ball(0, 12.4, 0, 1.1, M.ferro, { id: m.pid }); m.part(); m.limb(5.4, 5.4, 1, 10.4, 10, 2, 1.7, 1, M.verm); m.part(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI, c = ((i + 1) / 8) * Math.PI; m.limb(Math.cos(a) * 5.6, 9 + Math.sin(a) * 6, 0, Math.cos(c) * 5.6, 9 + Math.sin(c) * 6, 0, 0.8, 0.8, M.ferro, { id: m.pid }); } }, 28, 26),
    pratos: () => foto(m => { for (let i = 0; i < 6; i++) { m.part(); m.cyl((i % 3) * 0.3 - 0.3, i * 1.7 + 0.8, 0, 7 - (i & 1) * 0.3, 1.1, 'y', M.branco, M.branco, { seg: 22 }); } m.part(); m.cyl(0, 10.6, 0, 4.4, 0.7, 'y', mat(X.branco, { amb: -0.12 }), mat(X.branco, { amb: -0.1 }), { seg: 20 }); }, 20, 24),
    tigela: () => foto(m => { m.limb(0, 1.5, 0, 0, 5, 0, 3.4, 7, M.azul, { paint: (h, nx, ny) => (ny > 0.3 && h >= 1 ? false : null) }); m.part(); m.cyl(0, 6, 0, 6, 0.8, 'y', M.arroz, M.arroz, { seg: 20 }); }, 20, 20),
    tabua: () => foto(m => { m.box(0, 0.8, 0, 22, 1.6, 13, M.mad); const c = [M.verde, M.laranja, M.molho]; for (let i = 0; i < 9; i++) { m.part(); m.ball(-6 + (i % 3) * 3.2, 2.2, -3 + Math.floor(i / 3) * 3, 1.7, c[i % 3], { id: m.pid }); } m.part(); m.box(6, 2, 0, 1.6, 0.7, 9, M.inox); m.part(); m.limb(6, 2.2, 5.4, 6, 2.2, 8.6, 1, 1, M.ferro); }, 28, 18),
    alface: () => foto(m => { const q = U.rng(4), a1 = mat(X.folha, { amb: -0.05 }); for (let i = 0; i < 14; i++) { const a = q() * 6.3, d = 2.5 + q() * 3; m.part(); m.ball(Math.cos(a) * d, 3.4 + q() * 2.6, Math.sin(a) * d, [3, 2.4, 3], i & 1 ? M.verde : a1); } m.part(); m.ball(0, 6, 0, [3, 2.4, 3], mat(X.folha, { amb: 0.2 })); }, 22, 20),
    tomates: () => foto(m => { for (const [x, y, z] of [[-4, 3, 0], [3.6, 3, -1.6], [0.4, 3, 3.4], [0, 7.6, 0]]) { m.part(); m.ball(x, y, z, [3.6, 3.1, 3.6], M.molho); m.part(); m.ball(x, y + 2.9, z, [1.4, 0.5, 1.4], M.verde); } }, 22, 20),
    cebolas: () => foto(m => { for (const [x, y, z] of [[-4, 3, 0], [3.6, 3, -1.4], [0, 3.2, 3.2]]) { m.part(); m.ball(x, y, z, [3.5, 3.2, 3.5], M.casca); m.limb(x, y + 2.6, z, x + 0.5, y + 5, z, 0.9, 0.4, M.casca, { id: m.pid }); } }, 20, 18),
    laranjas: () => foto(m => { for (const [x, y, z] of [[-5, 3, 0], [0, 3, -3], [5, 3, 0], [0, 3, 3], [-2, 7, 0], [2.6, 7, 0]]) { m.part(); m.ball(x, y, z, 3.1, M.laranja); } }, 24, 20),
    bananas: () => foto(m => { const Y = mat(R('#7a5008', '#c89018', '#ffd040', '#fff09a'), { dither: 0.6 }); for (let i = 0; i < 5; i++) { m.part(); const a = -0.8 + i * 0.4; m.limb(0, 6, -2, Math.sin(a) * 6, 3, 2 + Math.cos(a) * 2, 1.5, 1.9, Y, { id: m.pid }); m.limb(Math.sin(a) * 6, 3, 2 + Math.cos(a) * 2, Math.sin(a) * 9, 2.4, 6, 1.9, 0.9, Y, { id: m.pid }); } m.part(); m.ball(0, 6.6, -2, 1.5, M.feijao); }, 24, 18),
    abacaxi: () => foto(m => { const Q = mat(R('#6a3808', '#b06c14', '#eaa42c', '#ffd868'), { dither: 1 }), Q2 = mat(R('#5a2c08', '#8c5010')); m.ball(0, 6.4, 0, [5, 6.6, 5], Q, { paint: (x, y, z) => (Math.abs(Math.sin((x + y) * 7)) < 0.26 || Math.abs(Math.sin((x - y) * 7)) < 0.26 ? Q2 : null) }); m.part(); for (let i = 0; i < 7; i++) { const a = -1.1 + i * 0.37; m.limb(0, 12, 0, Math.sin(a) * 5.4, 12 + Math.cos(a) * 7, 0, 1.6, 0.4, M.verde, { id: m.pid }); } }, 18, 28),
    melancia: () => foto(m => { const e = mat(X.folha, { amb: 0.12, gloss: 0.2 }), d = mat(X.folha, { amb: -0.16, gloss: 0.2 }); m.ball(0, 6, 0, [9.5, 6.6, 6.6], e, { paint: (x, y, z) => (Math.abs(Math.sin(Math.atan2(z, y) * 5 + Math.sin(x * 9) * 0.3)) < 0.42 ? d : null) }); }, 24, 20),
    queijo: () => foto(m => { const q = mat(R('#a86a10', '#e0a028', '#ffd45c', '#fff0ac'), { dither: 0.6 }), dn = mat(R('#ffd45c', '#fff0ac', '#fffbe0')); m.cyl(0, 3, 0, 9, 6, 'y', q, dn, { seg: 26, paint: (x, y, z) => (x > 1 && z > 0 && z < x * 0.9 ? false : null), capPaint: (x, y, z) => (x > 1 && z > 0 && z < x * 0.9 ? false : null) }); m.part(); m.box(4.4, 2.8, 2.2, 7.4, 5.4, 0.6, dn); for (const [x, z] of [[-4, 2], [0, -4], [-2, 5], [4, -3]]) m.ball(x, 6, z, [1.3, 0.4, 1.1], mat(R('#c88818', '#e0a028')), { id: 900 }); }, 24, 20),
    frango: () => foto(m => { m.part(); m.ball(0, 1, 0, [11, 1.4, 8], M.branco); m.part(); const A2 = M.casca; m.ball(0, 5, -0.6, [7, 4.8, 5.4], A2); for (const s of [-1, 1]) { m.part(); m.limb(s * 4, 4.4, 2.6, s * 7.4, 6.6, 5.4, 2.5, 1.3, A2, { id: m.pid }); m.ball(s * 8.2, 7.2, 6.2, 1.3, M.branco); } }, 28, 22),
    linguica: () => foto(m => { for (let i = 0; i < 5; i++) { m.part(); const x = -7 + i * 3.6; m.limb(x, 9, 0, x + 1.2, 3, 0.6, 1.8, 1.8, i & 1 ? M.carne : M.molho); } m.part(); m.limb(-8, 11, -0.4, 9, 11, -0.4, 0.6, 0.6, M.pano); }, 24, 20),
    peixe: () => foto(m => { m.ball(0, 2.6, 0, [8, 2.5, 3.8], M.vidro); m.part(); m.limb(7, 2.6, 0, 11, 2.6, -3, 1.6, 0.6, M.azul, { id: m.pid }); m.limb(7, 2.6, 0, 11, 2.6, 3, 1.6, 0.6, M.azul, { id: m.pid }); m.part(); m.ball(-5.2, 4.4, 0.8, 1, M.ferro); }, 28, 14),
    pao: () => foto(m => { for (const [x, z] of [[-5, 0], [3, -1.6], [0, 3.6]]) { m.part(); m.ball(x, 2.8, z, [5, 3, 3], M.casca); m.limb(x - 2, 5.4, z, x + 2, 5.4, z, 0.5, 0.5, mat(R('#ffc05a', '#fff0c0')), { id: 700 }); } }, 24, 16),
    bolo: () => foto(m => { m.cyl(0, 0.6, 0, 9, 1, 'y', M.branco, M.branco, { seg: 24 }); m.part(); m.cyl(0, 4.2, 0, 7, 6.4, 'y', M.feijao, M.rosa, { seg: 24, paint: (x, y) => (y > 5.6 + Math.sin(Math.atan2(x, 1) * 8) * 0.8 ? M.rosa : Math.abs(y - 3.6) < 0.6 ? M.branco : null) }); for (let i = 0; i < 6; i++) { m.part(); const a = (i / 6) * 6.283; m.ball(Math.cos(a) * 4.6, 8, Math.sin(a) * 4.6, 1.3, M.molho); } }, 22, 22),
    ovos: () => foto(m => { m.box(0, 1.4, 0, 20, 2.8, 14, mat(R('#5a5468', '#8a8494', '#b4b0b8', '#d8d4d4'))); for (let i = 0; i < 12; i++) { m.part(); m.ball(-7 + (i % 4) * 4.7, 3.6, -4.4 + Math.floor(i / 4) * 4.4, [1.9, 2.3, 1.9], i % 5 === 2 ? M.casca : M.arroz); } }, 26, 18),
    garrafas: () => foto(m => { [[-5, M.verde], [0, M.laranja], [5, M.feijao]].forEach(([x, c], i) => { m.part(); m.limb(x, 2, i % 2, x, 8, i % 2, 2.3, 2.3, c); m.limb(x, 9, i % 2, x, 13, i % 2, 1.2, 0.9, c, { id: m.pid }); m.part(); m.ball(x, 14, i % 2, 1.1, M.branco); m.part(); m.cyl(x, 5.4, i % 2, 2.5, 3, 'y', M.branco, M.branco); }); }, 20, 24),
    potes: () => foto(m => { [[-5, M.molho], [1, M.amar], [7, M.verde]].forEach(([x, c], i) => { m.part(); m.cyl(x, 3.2, 0, 2.7, 6.4, 'y', c, c, { seg: 14 }); m.part(); m.cyl(x, 7.2, 0, 2.9, 1.8, 'y', [M.verm, M.branco, M.ferro][i], [M.verm, M.branco, M.ferro][i], { seg: 14 }); }); }, 24, 18),
    latas: () => foto(m => { const c = [M.verm, M.verde, M.azul, M.laranja, M.verm, M.verde]; [[-6, 0], [0, 0], [6, 0], [-3, 7.6], [3, 7.6], [0, 15.2]].forEach(([x, y], i) => { m.part(); m.cyl(x, y + 3.6, 0, 2.8, 7, 'y', c[i], M.inox, { seg: 14, paint: (a, h) => (Math.abs(h - y - 3.6) < 1.3 ? M.branco : null) }); }); }, 24, 34),
    vinho: () => foto(m => { for (const x of [-4.6, 0, 4.6]) { m.part(); m.limb(x, 2, 0, x, 9, 0, 2.1, 2.1, M.roxo2 || (M.roxo2 = mat(X.roxo, { gloss: 0.5 }))); m.limb(x, 10, 0, x, 14, 0, 1, 0.9, M.roxo2, { id: m.pid }); m.part(); m.ball(x, 14.6, 0, 1.2, M.amar); } }, 18, 26),
    presunto: () => foto(m => { m.limb(-3, 5, 0, 5, 5, 0, 5, 3.4, M.carne, { paint: (h, nx) => (nx < -0.75 ? M.rosa : null) }); m.part(); m.limb(8, 5.4, 0, 12, 6, 0, 1.3, 1.3, M.branco); }, 30, 18),
    concha: () => foto(m => { m.ball(-5, 2.4, 0, [3.4, 2, 3.4], M.inox); m.part(); m.limb(-2, 3, 0, 9, 4, -2, 0.7, 0.7, M.inox); }, 26, 12),
    batedeira: () => foto(m => { m.box(0, 1.2, 0, 12, 2.4, 10, M.rosa); m.part(); m.limb(4, 2, -1, 4, 11, -1, 2.2, 2.4, M.rosa); m.part(); m.limb(5, 13, 0, -5, 13, 0, 3.2, 2.6, M.rosa); m.part(); m.limb(-3, 3, 0, -3, 6, 0, 2.6, 4.6, M.inox, { paint: (h, nx, ny) => (ny > 0.35 && h >= 1 ? false : null) }); m.part(); m.limb(-3, 11, 0, -3, 7, 0, 0.8, 0.8, M.inox); }, 24, 28),
  };
  for (const k in COM) def('c:' + k, COM[k]);
  const com = n => get('c:' + n);
  // saco de mantimento com nome: 'ARROZ', 'FEIJÃO'...
  F.saco = (txt, cor, w = 34, h = 26) => { const m = mat(cor, { dither: 0.9 }), b = KA.photo(q => { q.ball(0, h * 0.42, 0, [w * 0.42, h * 0.42, 7], m); q.box(0, h * 0.36, 0, w * 0.76, h * 0.6, 10, m); q.part(); for (const s of [-1, 1]) q.limb(s * 2, h * 0.82, 0, s * w * 0.3, h * 0.92, 0, 2, 2.6, m, { id: q.pid }); }, { w: w + 4, h: h + 8, s: 1, pitch: 24, oy: h + 4 }); if (txt) b.text(txt, b.w >> 1, h * 0.52, C.mix(cor[0], PAL.out, 0.3), { align: 'center' }); return b; };
  Object.assign(F, { face, movel, cola, foto, com, panela, COM, get, def, escovado, veio, sujo });

  /* ---------------------------------------------------------
     CATÁLOGO DE MÓVEIS
     F.MV[nome] = { w, d } = área ocupada no chão (colisão);
       baixo: true  → não tampa a visão dos cozinheiros
       oco: true    → não colide (dá para passar por cima)
     --------------------------------------------------------- */
  const MV = F.MV = {};
  const mv = (nome, w, d, fn, o = {}) => { MV[nome] = Object.assign({ w, d }, o); def('m:' + nome, fn); };
  F.mv = n => get('m:' + n);
  // escurece uma elipse (sombra de contato em cima de um tampo)
  const somb = (b, x, y, rx, ry = 2.2, k = 0.42) => b.ellipse(x, y, rx, ry, (nx, ny, i, j) => { const c = b.get(i, j); return c ? C.mix(c, '#140c22', k * (1.15 - (nx * nx + ny * ny) * 0.6)) : 0; });
  // comida em cima do tampo, com sombra. x,y = ponto onde ela encosta
  const poe = (b, nome, x, y, o) => { const s = com(nome); somb(b, x + 1, y - 2, s.w * 0.36, 2.6); cola(b, s, x, y, o); };
  // clareia ou escurece uma área já pintada (reflexos, vidro sobre objeto)
  const luz = (b, x, y, w, h, c, k) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const p = b.get(i, j); if (p) b.px[j * b.w + i] = C.mix(p, c, typeof k === 'function' ? k(i - x, j - y) : k); } };
  // comida "a granel" dentro de cubas e caixas
  const granel = (b, x, y, w, h, ramp, s = 1, k = 0.9) => { b.rect(x, y, w, h, (i, j) => D.pick(ramp, 0.52 + (U.noise(i * 0.62, j * 0.62, s * 7) - 0.5) * k - (j - y < 2 ? 0.22 : 0), i, j, 0.5)); };
  // plaquinha com texto
  const placa = (b, x, y, txt, fundo = '#fff6de', cor = '#4a2210', borda = '#a86c38') => { const w = KA.font.width(txt) + 6; b.rect(x - (w >> 1), y, w, 11, borda); b.rect(x - (w >> 1) + 1, y + 1, w - 2, 9, fundo); b.text(txt, x, y + 2, cor, { align: 'center' }); };

  /* ---------------------------------------------------------
     3. CORREDOR DO REFEITÓRIO
     --------------------------------------------------------- */
  const LAM = R('#5a2410', '#96421a', '#d46a28', '#f59a48', '#ffcc88', '#fff0c8'); // laminado laranja da cantina
  // balcão de self-service: cubas de comida e vidro "protetor de bafo"
  const self = s => () => movel(80, 20, 14, { r: X.inox, a: 0.8, z: 0.55, tex: escovado(2) }, { r: X.creme, a: 0.7, z: 0.4 }, (b, y0) => {
    const fd = s ? [X.folha, LAM, R('#5a1420', '#96283a', '#e05048', '#ff9a80'), M.arroz.ramp, X.ouro] : [M.arroz.ramp, M.feijao.ramp, X.folha, M.casca.ramp, M.molho.ramp];
    fd.forEach((r, i) => { const x = 4 + i * 15; b.rect(x, y0 + 3, 13, 13, X.inox[1]); b.rect(x + 1, y0 + 4, 12, 12, X.inox[5]); granel(b, x + 1, y0 + 5, 11, 10, r, i + 3 + s * 5); b.line(x + 8, y0 + 7, x + 12, y0 + 1, X.inox[6]); b.line(x + 9, y0 + 7, x + 13, y0 + 1, X.inox[2]); });
    b.rect(1, y0 + 25, 80, 4, (i, j) => D.pick(LAM, 0.75 - (j - y0 - 25) * 0.12, i, j)); b.rect(1, y0 + 29, 80, 1, X.creme[1]);
    for (let i = 0; i < 5; i++) b.rect(1 + i * 16 + 15, y0 + 21, 1, 13, X.creme[1]); b.rect(1, y0 + 32, 80, 2, X.preto[2]);
    for (const x of [2, 40, 79]) b.rect(x, y0 - 8, 1, 14, X.inox[2]);
  }, { alto: 10, pos: (b, y0) => { for (let y = y0 - 9; y < y0 + 3; y++) for (let x = 3; x < 79; x++) { const p = b.get(x, y), br = (x + y * 1.4 + 200) % 26 < 5; if (y === y0 - 9) b.set(x, y, '#e8fbff'); else if (p) b.set(x, y, C.mix(p, '#c8f0ff', br ? 0.5 : 0.24)); else if (D.on(x, y, br ? 0.62 : 0.26)) b.set(x, y, '#c8f0ff'); } } });
  mv('selfA', 80, 20, self(0)); mv('selfB', 80, 20, self(1));
  // mesa do refeitório com toalha xadrez até o chão (esconderijo clássico)
  const mesa = v => () => { const V = ['#b02430', '#d8404a', '#f4767a'], q = (i, j, k) => { const a = (Math.floor(i / 4) & 1) + (Math.floor(j / 4) & 1); const c = a === 0 ? '#fff6ea' : a === 1 ? '#f0a0a0' : '#d8404a'; return C.mix(c, '#2a1030', k); };
    return movel(48, 24, 13, { r: X.branco }, { r: X.branco }, (b, y0) => {
      b.rect(1, y0, 48, 24, (i, j) => q(i, j, 0.02 + (j - y0) * 0.004 + (i > 44 ? 0.08 : 0))); b.rect(1, y0, 48, 1, '#ffffff'); b.rect(1, y0 + 23, 48, 1, '#fffaf0');
      b.rect(1, y0 + 24, 48, 13, (i, j) => { const o = Math.sin(i * 0.55 + v) * 0.5 + 0.5, hem = j - y0 - 24 > 10 + Math.sin(i * 0.55 + v) * 1.6; return hem ? 0 : q(i, j, 0.2 + o * 0.24 + (j - y0 - 24) * 0.012); });
      if (v === 0) { poe(b, 'pratos', 11, y0 + 16); poe(b, 'garrafas', 26, y0 + 13); b.ellipse(38, y0 + 15, 7, 4.6, X.branco[2]); b.ellipse(38, y0 + 14.4, 6.4, 4, X.branco[4]); b.ellipse(38, y0 + 14, 3.4, 2, X.folha[3]); b.set(39, y0 + 13, X.verm[3]); }
      else { for (const [x, y] of [[13, 13], [36, 11]]) { b.ellipse(x, y0 + y + 0.8, 8, 5.4, X.branco[1]); b.ellipse(x, y0 + y, 8, 5.2, X.branco[4]); b.ellipse(x, y0 + y - 0.2, 5.4, 3.4, X.branco[3]); } granel(b, 9, y0 + 11, 5, 3, M.arroz.ramp, 4); granel(b, 14, y0 + 11, 4, 4, M.feijao.ramp, 6); b.ball(36, y0 + 10, 3.4, 2.4, M.casca.ramp); b.rect(23, y0 + 9, 5, 7, X.azul[3]); b.rect(23, y0 + 9, 5, 2, X.azul[5]); b.rect(24, y0 + 7, 3, 2, '#ffffff'); }
    }, { canto: 0 }); };
  mv('mesaA', 48, 24, mesa(0)); mv('mesaB', 48, 24, mesa(1));
  const cadeira = yaw => () => KA.photo(m => { const c = mat(LAM, { gloss: 0.15 }), p = M.inox; m.box(0, 8, 0, 11, 2, 10, c); m.part(); m.box(0, 15.4, -4.8, 11, 8, 1.6, c); for (const s of [-1, 1]) { m.part(); m.limb(s * 4.6, 7, 4, s * 4.8, 0, 4.4, 0.8, 0.8, p); m.limb(s * 4.6, 7, -4, s * 4.8, 0, -4.4, 0.8, 0.8, p, { id: m.pid }); m.limb(s * 4.6, 8, -4.8, s * 4.6, 12, -4.8, 0.7, 0.7, p, { id: m.pid }); } }, { w: 22, h: 30, pitch: 34, yaw, oy: 25 });
  mv('cadF', 14, 9, cadeira(0), { baixo: true }); mv('cadC', 14, 9, cadeira(180), { baixo: true }); mv('cadL', 12, 10, cadeira(90), { baixo: true });
  // plantas: espada-de-são-jorge e palmeirinha
  const vaso = t => () => foto(m => { const q = U.rng(5 + t), pt = t ? mat(X.azul, { gloss: 0.3 }) : mat(X.barro, { dither: 0.7 }); for (let k = 0; k < 5; k++) m.cyl(0, 1 + k * 2, 0, 4.4 + k * 0.5, 2.1, 'y', pt, pt, { seg: 20 }); m.part(); m.cyl(0, 10.6, 0, 7.2, 2.4, 'y', pt, mat(X.mad, { amb: -0.2 }), { seg: 20 });
    if (t) for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.28 + q() * 0.3, r = 8 + q() * 5, h = 24 + q() * 9; m.part(); m.limb(0, 11, 0, Math.cos(a) * r * 0.5, h, Math.sin(a) * r * 0.5, 0.9, 1.4, M.verde, { id: m.pid }); m.limb(Math.cos(a) * r * 0.5, h, Math.sin(a) * r * 0.5, Math.cos(a) * r, h - 5, Math.sin(a) * r, 2.2, 0.6, M.verde, { id: m.pid }); }
    else for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 1 + (i % 4) * 1.5, h = 22 + q() * 13; m.part(); m.limb(Math.cos(a) * r, 11, Math.sin(a) * r * 0.7, Math.cos(a) * r * 1.8, h, Math.sin(a) * r, 2.3, 0.5, i % 3 ? M.verde : mat(X.folha, { amb: 0.14 }), { paint: (t2, nx) => (nx < -0.8 ? M.amar : null) }); } }, 34, 50, { oy: 44 });
  mv('vasoA', 15, 11, vaso(0)); mv('vasoB', 15, 11, vaso(1));
  // armário de vassouras: 0 fechado, 1 com alguém espiando pelas frestas, 2 aberto
  const armario = e => () => movel(24, 10, 40, { r: X.verde, a: 0.95, z: 0.7 }, { r: X.verde, a: 0.74, z: 0.46, rx: 0.7 }, (b, y0) => {
    const f = y0 + 10; if (e === 2) { b.rect(4, f + 3, 18, 35, X.preto[0]); b.rect(4, f + 3, 18, 3, X.preto[1]); b.rect(19, f + 2, 4, 37, X.verde[4]); b.line(9, f + 8, 11, f + 34, X.mad[4]); b.rect(9, f + 32, 5, 5, X.ouro[3]); return; }
    b.frame(3, f + 2, 20, 36, X.verde[1]); b.rect(4, f + 3, 18, 1, X.verde[5]); b.rect(4, f + 3, 1, 34, X.verde[4]); b.rect(21, f + 4, 1, 33, X.verde[1]);
    for (let k = 0; k < 5; k++) { b.rect(7, f + 6 + k * 3, 12, 2, X.verde[0]); b.rect(7, f + 8 + k * 3, 12, 1, X.verde[4]); }
    if (e === 1) { b.rect(7, f + 9, 12, 5, X.preto[0]); for (const x of [8, 14]) { b.rect(x, f + 9, 4, 5, '#ffffff'); b.rect(x + 1, f + 11, 2, 2, PAL.out); } b.rect(7, f + 14, 12, 1, X.verde[4]); }
    b.rect(18, f + 23, 3, 5, X.inox[4]); b.rect(18, f + 23, 3, 1, X.inox[6]); b.rect(7, f + 26, 9, 6, '#fff6de'); b.rect(8, f + 28, 7, 1, '#7a4826'); b.rect(8, f + 30, 5, 1, '#7a4826'); b.rect(1, f + 38, 24, 2, X.verde[0]);
  });
  mv('armario', 24, 10, armario(0), { alto: true }); def('m:armario1', armario(1)); def('m:armario2', armario(2));
  mv('bebedouro', 15, 11, () => foto(m => { m.box(0, 9.5, 0, 13, 19, 11, M.branco); m.part(); m.box(0, 15, 5.8, 8, 5, 0.6, M.azul); m.part(); for (const s of [-1, 1]) m.box(s * 2, 12, 6.6, 1.6, 2, 2, s < 0 ? M.verm : M.azul); m.part(); m.limb(0, 21, 0, 0, 22, 0, 3.2, 5, M.vidro); m.part(); m.limb(0, 25, 0, 0, 33, 0, 5.8, 5.6, M.vidro, { paint: (h, nx, ny) => (Math.abs(h - 0.35) < 0.05 || Math.abs(h - 0.75) < 0.05 ? M.azul : null) }); }, 24, 48, { oy: 42 }));
  mv('lixeira', 13, 10, () => foto(m => { m.cyl(0, 7, 0, 6.2, 14, 'y', M.inox, M.inox, { seg: 22 }); m.part(); m.ball(0, 14, 0, [6.4, 4, 6.4], M.verde, { paint: (x, y, z) => (y < 0 ? false : z > 0.5 && y < 0.62 ? M.ferro : null) }); m.part(); m.ball(5.4, 14.6, 3.4, 1.5, M.amar); }, 20, 28));
  // estufa de salgados: luz âmbar e coxinhas em fila. cheia: 0..3 coxinhas especiais já levadas
  const estufa = n => () => movel(64, 14, 27, { r: X.inox, a: 0.95, z: 0.7, tex: escovado(1) }, { r: X.inox, a: 0.5, z: 0.34 }, (b, y0) => {
    const f = y0 + 14; b.rect(3, f + 2, 60, 17, (i, j) => D.pick(R('#6a2408', '#c05a10', '#ff9c28', '#ffd060', '#fff2b0'), 0.95 - ((j - f) / 17) * 0.62 - Math.abs(i - 33) * 0.006, i, j)); b.rect(3, f + 10, 60, 1, X.inox[6]); b.rect(3, f + 11, 60, 1, X.inox[2]);
    const cx = KA.item.get('coxinha'), pq = cx.scale(0.62); for (let k = 0; k < 8; k++) { cola(b, pq, 8 + k * 7, f + 6); if (k & 1 || n) b.paste(com(k % 3 ? 'pao' : 'queijo').scale(0.5), 4 + k * 7, f + 11); }
    b.rect(3, f + 18, 60, 1, X.inox[6]); b.rect(1, f + 19, 64, 8, (i, j) => D.pick(LAM, 0.62 - (j - f - 19) * 0.09, i, j)); b.rect(1, f + 27, 64, 1, LAM[0]); b.text('QUENTINHO', 33, f + 20, '#fff6de', { align: 'center' });
    for (const [x, w] of [[8, 3], [13, 1], [42, 4], [48, 1]]) for (let j = 0; j < 15; j++) luz(b, x - (j >> 1) + 6, f + 3 + j, w, 1, '#ffffff', 0.3);
    b.rect(24, y0 + 2, 18, 10, X.preto[1]); b.text('65°', 26, y0 + 4, '#ff6a50');
  });
  mv('estufa', 64, 14, estufa(1), { alto: true });
  mv('placaPiso', 12, 7, () => foto(m => { const a = mat(R('#a86a08', '#e8b010', '#ffe040', '#fff8a0'), { amb: 0.08 }), k = mat(['#20141c'], { flat: true, prio: 2.5, noLine: true }); m.push().rx(-10); m.box(0, 9, 2.4, 11, 18, 1, a); m.part(); m.tri([0, 15, 3.2], [-3.4, 9.4, 3.2], [3.4, 9.4, 3.2], k, { two: true }); m.box(0, 5.6, 3.1, 7, 1, 0.5, k); m.box(0, 3.4, 3.1, 5, 1, 0.5, k); m.pop(); }, 18, 26), { baixo: true });
  // carrinho de bandejas com toalha: outro esconderijo
  const carrinho = e => () => movel(32, 14, 20, { r: X.inox, a: 0.9, z: 0.66, tex: escovado(3) }, { r: X.branco, a: 0.9, z: 0.62 }, (b, y0) => {
    b.rect(1, y0 + 14, 32, 18, (i, j) => { const o = Math.sin(i * 0.8) * 0.5 + 0.5; return j - y0 - 14 > 15 + Math.sin(i * 0.8) * 1.4 ? 0 : D.pick(X.branco, 0.9 - o * 0.3 - (j - y0 - 14) * 0.012, i, j); }); b.rect(1, y0 + 16, 32, 2, LAM[2]); b.rect(1, y0 + 19, 32, 1, LAM[3]);
    if (e) { b.rect(11, y0 + 21, 13, 6, X.preto[0]); for (const x of [12, 18]) { b.rect(x, y0 + 21, 4, 5, '#ffffff'); b.rect(x + 1, y0 + 23, 2, 2, PAL.out); } }
    for (const x of [5, 27]) b.ellipse(x, y0 + 32, 2.6, 2.4, X.preto[2]); b.rect(2, y0 - 7, 1, 9, X.inox[3]); b.rect(32, y0 - 7, 1, 9, X.inox[3]); b.rect(2, y0 - 7, 31, 1, X.inox[5]);
    poe(b, 'pratos', 9, y0 + 10); poe(b, 'tigela', 23, y0 + 10);
  }, { alto: 11, canto: 0 });
  mv('carrinho', 32, 14, carrinho(0)); def('m:carrinho1', carrinho(1));
  mv('banco', 32, 9, () => movel(32, 9, 9, { r: LAM, a: 0.86, z: 0.6 }, { r: X.aco, a: 0.4, z: 0.2 }, (b, y0) => { b.rect(1, y0 + 9, 32, 3, LAM[1]); b.rect(5, y0 + 12, 24, 6, 0); b.rect(1, y0 + 12, 2, 6, 0); b.rect(31, y0 + 12, 2, 6, 0); }, { canto: 0 }), { baixo: true });

  /* ---------------------------------------------------------
     4. DEPÓSITO
     --------------------------------------------------------- */
  // caixinha para encher prateleira: tampo de 2px, frente com fita e risco de etiqueta
  const cxm = (b, x, y, w, h, r, s = 0) => { b.rect(x, y - h, w, h, (i, j) => D.pick(r, 0.66 - ((i - x) / w) * 0.18 - ((j - y + h) / h) * 0.2, i, j, 0.6)); b.rect(x, y - h, w, 2, r[4]); b.rect(x, y - h + 2, w, 1, r[1]); b.rect(x + w - 1, y - h, 1, h, r[1]); b.rect(x, y - 1, w, 1, r[1]); if (s & 1) b.rect(x + (w >> 1) - 1, y - h, 2, h - 1, C.mix(r[4], '#ffffff', 0.4)); if (s & 2) { b.rect(x + 2, y - h + 5, Math.min(6, w - 4), 4, '#fff6de'); b.rect(x + 3, y - h + 6, Math.min(4, w - 6), 1, '#8a3a1a'); } };
  // lata/pote para prateleira
  const pote = (b, x, y, w, h, r) => { b.rect(x, y - h, w, h, (i, j) => D.pick(r, 0.92 - ((i - x + 0.5) / w) * 0.8, i, j, 0.5)); b.rect(x, y - h, w, 1, r[r.length - 1]); b.rect(x, y - h + 3, w, Math.max(2, h - 6), (i) => C.mix('#fff6de', r[1], ((i - x) / w) * 0.45)); b.rect(x + 1, y - h + 4, w - 2, 1, r[2]); b.rect(x, y - 1, w, 1, r[0]); };
  // enche uma prateleira de coisas variadas (sempre as mesmas para a mesma semente)
  const enche = (b, x0, x1, y, hm, s, o = {}) => { const q = U.rng(s), rs = o.rs || [X.papelao, X.papelao, X.verm, X.folha, X.azul, X.ouro, LAM, X.papelao]; let x = x0; while (x < x1 - 4) { const t = q(), w = Math.min(x1 - x, t < 0.4 ? 9 + q.int(8) : 6), h = Math.min(hm, t < 0.4 ? 7 + q.int(hm - 6) : 8 + q.int(4)), r = rs[q.int(rs.length)]; if (t < 0.4) cxm(b, x, y, w, h, t < 0.22 ? X.papelao : r, q.int(4)); else if (t < 0.92) { pote(b, x, y, w - 1, h, r === X.papelao ? X.verde : r); if (q() < 0.4 && h < hm - 6) pote(b, x, y - h, w - 1, Math.min(7, hm - h), rs[2 + q.int(4)]); } x += w + (q() < 0.2 ? 3 : 0); } };
  // estante alta de três andares, com mercadoria em cima também
  const estante = (s, o = {}) => () => { const r = o.cor || X.aco, hh = o.h || 42, w = o.w || 64; return movel(w, 14, hh, { r: o.topo || X.madEsc, a: 0.8, z: 0.5, tex: veio(s) }, { r: X.preto, a: 0.3, z: 0.1 }, (b, y0) => {
    const f = y0 + 14; for (let k = 0; k < 3; k++) { const y = f + Math.round((hh - 3) * (k + 1) / 3), hm = Math.round((hh - 3) / 3) - 3; b.rect(3, y - hm - 1, w - 4, hm, (i, j) => D.pick(o.fundo || X.preto, 0.5 - (j - y + hm) / hm * 0.3, i, j)); enche(b, 4, w - 2, y, hm, s * 10 + k, o); b.rect(1, y, w, 2, r[4]); b.rect(1, y + 1, w, 1, r[2]); b.rect(3, y + 2, w - 4, 1, X.preto[0]); }
    for (const x of [1, w - 1]) { b.rect(x, y0 + 2, 2, 12 + hh, r[3]); b.rect(x, y0 + 2, 1, 12 + hh, r[5]); for (let y = f; y < f + hh; y += 4) b.set(x + 1, y, r[0]); }
    if (o.cima !== false) { const q = U.rng(s + 5); let x = 4; while (x < w - 14) { const cw = 12 + q.int(9), ch = 8 + q.int(6); if (q() < 0.72) { cxm(b, x, y0 + 9, cw, ch, X.papelao, q.int(4)); } x += cw + 2 + q.int(4); } }
    if (o.fn) o.fn(b, y0, f);
  }, { alto: 9, canto: 0 }); };
  mv('estA', 64, 14, estante(1), { alto: true }); mv('estB', 64, 14, estante(2, { cor: X.verm }), { alto: true }); mv('estC', 64, 14, estante(4, { cor: X.folha }), { alto: true }); mv('estD', 48, 14, estante(7, { w: 48 }), { alto: true });
  // caixa de papelão avulsa (e a pilha de onde o Kinhu tira o disfarce)
  const caixa = (w, d, h, txt, s = 1) => () => movel(w, d, h, { r: X.papelao, a: 0.95, z: 0.72, tex: sujo(s, 0.14) }, { r: X.papelao, a: 0.62, z: 0.36, tex: sujo(s + 3, 0.14) }, (b, y0) => { b.rect((w >> 1) - 1, y0, 5, d, X.papelao[5]); b.rect((w >> 1) - 1, y0 + d, 5, 5, X.papelao[4]); b.rect(1, y0 + (d >> 1), w, 1, X.papelao[2]); if (txt) b.text(txt, 1 + (w >> 1), y0 + d + h - 9, X.papelao[0], { align: 'center' }); });
  mv('caixa', 20, 12, caixa(20, 12, 13)); mv('caixaG', 40, 16, caixa(40, 16, 20, 'FRÁGIL', 4)); mv('caixaOvo', 32, 14, caixa(32, 14, 16, 'OVOS', 7));
  mv('pilha', 40, 18, () => { const b = new Bmp(44, 60, 1, 59); cola(b, caixa(36, 14, 18, '', 5)(), 3, 53); cola(b, F.mv('caixa'), 1, 59); cola(b, F.mv('caixa'), 21, 59); cola(b, caixa(18, 11, 11, '', 9)(), 12, 34); return b; }, { alto: true });
  // caixa "vestida" pelo Kinhu: 0 parada, 1..4 andando (levanta e aparecem os tênis), 5 espiando
  def('caixaK', () => { const L = []; for (let i = 0; i < 6; i++) { const up = [0, 3, 4, 3, 4, 2][i], tx = [0, -1, 0, 1, 0, 0][i], c = caixa(24, 13, 18, '', 3)(), b = new Bmp(32, 44, 16, 41); if (i > 0 && i < 5) { const p = [[-6, 0, 2, -2], [-5, -1, 1, 0], [-6, -2, 2, 0], [-5, 0, 1, -1]][i - 1]; for (const [x, y] of [[p[0], p[1]], [p[2], p[3]]]) { b.rect(16 + x - 1, 36 + y, 5, 3, PAL.jeans[2]); b.ellipse(16 + x + 1.5, 40 + y, 3.2, 1.9, PAL.shoe[2]); b.ellipse(16 + x + 1, 39.6 + y, 2, 1, PAL.shoe[3]); } b.outline('auto', { k: 0.8 }); }
    const furo = c.clone(), y0 = 1 + 13; furo.rect(7, y0 + 5, 12, 5, X.papelao[0]); furo.rect(8, y0 + 6, 10, 4, X.preto[0]); for (const x of [8, 14]) { furo.rect(x, y0 + 6, 4, i === 5 ? 4 : 3, '#ffffff'); furo.rect(x + 1 + (i === 5 ? 1 : 0), y0 + 7, 2, 2, PAL.out); } for (const [x, y] of [[21, 0], [20, 1], [22, 1], [21, 1], [21, 2], [21, 3]]) furo.set(x, y0 + 12 + y, X.papelao[0]); cola(b, furo, 3 + tx, 41 - up); L.push(b); } return L; });
  mv('sacos', 64, 16, () => { const b = new Bmp(70, 54, 2, 52); cola(b, F.saco('FEIJÃO', X.papelao, 46, 22), 35, 39); cola(b, F.saco('ARROZ', X.creme, 40, 22), 19, 53); cola(b, F.saco('SAL', X.branco, 32, 22), 52, 53); return b; });
  mv('sacoF', 32, 12, () => { const b = new Bmp(42, 44, 4, 42); cola(b, F.saco('', X.papelao, 30, 18), 20, 29); cola(b, F.saco('TRIGO', X.creme, 39, 20), 20, 43); return b; });
  // mesa do fiscal de estoque: luminária, papéis, carimbo e a chave da câmara fria
  mv('mesaFiscal', 48, 18, () => movel(48, 18, 15, { r: X.mad, a: 0.86, z: 0.6, tex: veio(2, 0.35) }, { r: X.madEsc, a: 0.66, z: 0.36, tex: veio(5, 0.3) }, (b, y0) => { for (const x of [3, 34]) { b.frame(x, y0 + 20, 13, 11, X.madEsc[1]); b.rect(x + 5, y0 + 25, 3, 1, X.ouro[3]); } b.rect(17, y0 + 19, 16, 14, X.preto[0]); b.rect(18, y0 + 6, 13, 9, '#fff6de'); b.rect(18, y0 + 6, 13, 1, '#ffffff'); for (let k = 0; k < 3; k++) b.rect(20, y0 + 8 + k * 2, 9 - k * 2, 1, '#8a9ac0'); b.rect(33, y0 + 9, 6, 5, X.verm[2]); b.rect(34, y0 + 6, 4, 4, X.madEsc[2]); b.rect(8, y0 + 11, 6, 3, X.preto[3]); b.rect(10, y0 + 1, 1, 11, X.ouro[2]); b.poly([[6, y0 + 3], [9, y0 - 4], [14, y0 - 4], [17, y0 + 3]], X.folha[2]); b.rect(6, y0 + 3, 11, 1, X.folha[4]); luz(b, 4, y0 + 4, 16, 12, '#fff0a0', 0.32); }, { alto: 7 }));
  def('chave', () => { const L = []; for (let i = 0; i < 8; i++) { const m = new KA.Model(), k = mat(X.ouro, { gloss: 0.5, shine: 10 }); for (let j = 0; j < 12; j++) { const a = (j / 12) * 6.283, c = ((j + 1) / 12) * 6.283; m.limb(Math.cos(a) * 3, 4 + Math.sin(a) * 3, 0, Math.cos(c) * 3, 4 + Math.sin(c) * 3, 0, 1.1, 1.1, k, { id: 1 }); } m.limb(0, 1, 0, 0, -7, 0, 1.1, 1.1, k, { id: 1 }); m.limb(0, -6.6, 0, 3, -6.6, 0, 0.9, 0.9, k, { id: 1 }); m.limb(0, -3.6, 0, 2.4, -3.6, 0, 0.9, 0.9, k, { id: 1 }); L.push(m.render({ w: 16, h: 20, ox: 8, oy: 11, s: 1, yaw: i * 45 })); } return L; });
  // esteira: trecho de 16x32 px (roletes andando, 4 quadros) + túnel com cortina de tiras
  def('esteira', () => { const L = []; for (let f = 0; f < 4; f++) { const b = new Bmp(16, 36); b.rect(0, 0, 16, 4, (x, y) => D.pick(X.ouro, 0.7 - y * 0.12, x, y)); b.rect(0, 4, 16, 1, X.preto[0]); b.rect(0, 5, 16, 22, (x, y) => D.pick(X.preto, 0.52 - (y - 5) * 0.008 + (((x + 16 - f) & 3) === 0 ? 0.24 : ((x + 16 - f) & 3) === 1 ? -0.16 : 0), x, y, 0.3)); for (let k = 0; k < 2; k++) { const x = (12 - f + k * 16 + 4) % 32 - 8; for (let j = 0; j < 5; j++) { b.set(x + j, 11 + j, X.ouro[3]); b.set(x + 1 + j, 11 + j, X.ouro[2]); b.set(x + j, 20 - j, X.ouro[3]); b.set(x + 1 + j, 20 - j, X.ouro[2]); } } b.rect(0, 27, 16, 1, X.ouro[4]); b.rect(0, 28, 16, 4, (x, y) => D.pick(X.ouro, 0.56 - (y - 28) * 0.1, x, y)); for (let x = 0; x < 16; x += 8) b.poly([[x, 32], [x + 4, 28], [x + 7, 28], [x + 3, 32]], X.preto[1]); b.rect(0, 32, 16, 1, X.preto[0]); b.rect(0, 33, 16, 3, (x, y) => D.on(x, y, 0.5) ? '#1a1024' : 0); L.push(b); } return L; });
  mv('tunel', 40, 34, () => movel(40, 30, 26, { r: X.aco, a: 0.9, z: 0.6, tex: escovado(4) }, { r: X.aco, a: 0.6, z: 0.4 }, (b, y0) => { b.rect(1, y0 + 30, 40, 26, 0); for (const x of [1, 37]) b.rect(x, y0 + 30, 4, 26, (i, j) => D.pick(X.aco, 0.72 - (i - x) * 0.1, i, j)); b.rect(5, y0 + 30, 32, 4, X.ouro[3]); for (let k = 0; k < 7; k++) b.poly([[5 + k * 5, y0 + 34], [8 + k * 5, y0 + 30], [10 + k * 5, y0 + 30], [7 + k * 5, y0 + 34]], X.preto[1]); b.rect(3, y0 + 8, 36, 11, X.preto[1]); b.text('RAIO-X', 21, y0 + 10, X.folha[4], { align: 'center' }); b.ball(35, y0 + 3, 2, 2, X.verm); }, { canto: 0 }), { oco: true, alto: true });
  mv('barril', 16, 12, () => foto(m => { m.cyl(0, 9, 0, 7.4, 18, 'y', M.mad, M.mad, { seg: 22 }); for (const y of [3, 9.6, 16]) { m.part(); m.cyl(0, y, 0, 7.9, 1.6, 'y', M.inox, M.inox, { seg: 22 }); } }, 22, 34));
  mv('engradado', 26, 14, () => foto(m => { const v = mat(X.verm, { dither: 0.6 }); m.box(0, 5, 0, 24, 10, 12, { all: v, top: mat(X.preto, { amb: -0.1 }) }, { paint: (x, y, z) => (z > 5.8 && Math.abs(y) < 2 && Math.abs(Math.abs(x) % 8 - 4) < 2.6 ? mat(X.preto) : null) }); for (let i = 0; i < 8; i++) { m.part(); const x = -9 + (i % 4) * 6, z = i < 4 ? -2.8 : 2.8; m.limb(x, 7, z, x, 12, z, 2, 1, i % 3 ? M.casca : M.verde, { id: m.pid }); m.ball(x, 13.2, z, 1.1, M.branco); } }, 32, 32));
  // empilhadeira parada (com o bilhete "volto já", de 2019)
  mv('empilhadeira', 40, 22, () => KA.photo(m => { const a = mat(X.ouro, { gloss: 0.3 }), k = M.ferro; m.box(3, 9, 0, 24, 10, 17, a); m.part(); m.box(10, 17, 0, 10, 8, 16, a); m.part(); m.box(2, 15.4, 0, 8, 3, 10, k); m.box(6, 20, 0, 2.4, 9, 10, k, { id: 40 }); for (const [x, z] of [[-6, 8], [13, 8], [-6, -8], [13, -8]]) { m.part(); m.limb(x, 14, z, x + (x < 0 ? 2 : 0), 34, z * 0.9, 1, 1, k); } m.part(); m.box(4.5, 35, 0, 22, 2, 17, a); for (const [x, z, r] of [[-5, 9, 5], [12, 9, 4.4], [-5, -9, 5], [12, -9, 4.4]]) { m.part(); m.cyl(x, r, z, r, 4, 'z', k, M.inox); } m.part(); for (const z of [-5, 5]) { m.box(-12, 17, z, 2.4, 34, 2.4, M.inox); m.box(-20, 2, z, 16, 1.6, 3.4, M.inox); } m.part(); m.box(-13, 24, 0, 2, 2, 12, M.inox); m.part(); m.ball(6, 38, 0, 2, M.verm); }, { w: 72, h: 62, s: 1, yaw: 24, pitch: 28, ox: 40, oy: 50 }), { alto: true, dx: 20 });
  mv('palete', 40, 18, () => { const b = new Bmp(44, 46, 1, 45); cola(b, movel(40, 18, 5, { r: X.mad, a: 0.8, z: 0.55, tex: veio(6) }, { r: X.madEsc, a: 0.6, z: 0.4 }, (q, y0) => { for (let i = 0; i < 5; i++) q.rect(1 + i * 8 + 7, y0, 1, 18, X.madEsc[1]); for (const x of [8, 26]) q.rect(x, y0 + 20, 8, 3, X.preto[0]); }), 1, 45); cola(b, F.mv('engradado'), 13, 38); cola(b, F.mv('engradado'), 30, 37); cola(b, F.mv('engradado'), 21, 26); return b; }, { alto: true });

  /* ---------------------------------------------------------
     5. CÂMARA FRIA
     --------------------------------------------------------- */
  const GE = mat(X.gelo, { gloss: 0.6, shine: 8, dither: 0.7 }), geada = (b, k = 0.5, s = 3) => { const t = b.px.slice(); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const c = t[y * b.w + x]; if (!c) continue; const up = y > 0 ? t[(y - 1) * b.w + x] : 0, n = U.noise(x * 0.35, y * 0.35, s); if (!up || (n > 0.62 && D.on(x, y, k))) b.px[y * b.w + x] = C.mix(c, '#f4fdff', !up ? 0.9 : 0.62); else b.px[y * b.w + x] = C.mix(c, '#7ab8f0', 0.14); } return b; };
  mv('estGelo', 64, 14, () => geada(estante(12, { cor: X.gelo, topo: X.gelo, fundo: X.azul })(), 0.5, 4), { alto: true });
  mv('estGelo2', 48, 14, () => geada(estante(15, { w: 48, topo: X.gelo, fundo: X.azul })(), 0.5, 7), { alto: true });
  mv('freezer', 48, 18, () => geada(movel(48, 18, 18, { r: X.branco, a: 0.95, z: 0.75 }, { r: X.branco, a: 0.8, z: 0.55 }, (b, y0) => { b.rect(24, y0 + 1, 1, 17, X.branco[1]); b.rect(3, y0 + 3, 19, 12, (i, j) => D.pick(X.gelo, 0.4 + (i - 3 + j - y0) * 0.02, i, j)); b.rect(27, y0 + 3, 19, 12, (i, j) => D.pick(X.gelo, 0.3 + (i - 27 + j - y0) * 0.02, i, j)); for (const x of [8, 15, 32, 39]) b.ball(x, y0 + 9, 3, 3, x & 1 ? M.rosa.ramp : M.casca.ramp); for (const x of [6, 30]) b.line(x, y0 + 12, x + 8, y0 + 4, '#ffffff'); b.rect(1, y0 + 22, 48, 4, X.azul[3]); b.rect(1, y0 + 22, 48, 1, X.azul[4]); b.text('SORVETE', 25, y0 + 27, X.azul[2], { align: 'center' }); }), 0.25, 5));
  // pedaços pendurados na barra (balançam). âncora no gancho
  const pend = (fn, h) => () => geada(KA.photo(m => { m.limb(0, 0, 0, 0, -4, 0, 0.7, 0.7, M.inox); m.part(); fn(m); }, { w: 26, h, ox: 13, oy: 3, pitch: 8, s: 1 }), 0.3, 9);
  const COS = mat(R('#4a1220', '#86222e', '#c04840', '#e88a70', '#ffd0b8'), { dither: 0.8 });
  def('pend', () => [
    pend(m => { m.limb(0, -8, 0, 0, -26, 0, 3.6, 7.4, M.carne, { paint: (h, nx) => (nx < -0.6 ? M.rosa : null) }); m.part(); m.limb(0, -4, 0, 0, -9, 0, 1.5, 2, M.branco); }, 38)(),
    pend(m => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { m.part(); m.limb(s * 2.6, -5 - i * 7, 0, s * (4 - i * 0.7), -10 - i * 7, 0, 2, 2, i & 1 ? M.molho : M.carne); } m.part(); m.ball(0, -34, 0, 2.2, M.molho); }, 40)(),
    pend(m => { m.box(0, -18, 0, 15, 24, 5, COS); for (let i = 0; i < 5; i++) { m.part(); m.limb(-7, -9 - i * 4.6, 2.8, 7, -10 - i * 4.6, 2.8, 1.1, 1.1, M.branco, { id: 77 }); } }, 36)(),
    pend(m => { m.limb(0, -7, 0, 0, -24, 0, 2.6, 4.8, M.casca); m.part(); for (const y of [-12, -17, -22]) m.cyl(0, y, 0, 4.4 + (y < -20 ? 0.6 : 0), 0.8, 'y', M.pano, M.pano, { seg: 16 }); m.part(); m.ball(0, -29, 0, 2.6, M.casca); }, 36)(),
  ]);
  def('trilho', () => { const b = new Bmp(16, 7); b.rect(0, 0, 16, 5, (x, y) => D.pick(X.inox, 0.95 - y * 0.18, x, y)); b.rect(0, 5, 16, 1, X.preto[1]); b.rect(3, 1, 2, 3, X.preto[2]); return geada(b, 0.3); });
  // bloco de gelo com a coxinha dentro (0 inteiro, 1 trincado, 2 derretendo, 3 quase nada)
  def('bloco', () => [0, 1, 2, 3].map(k => { const w = 22 - k * 2, h = 20 - k * 4, d = 13 - k; return movel(w, d, h, { r: X.gelo, a: 1, z: 0.8, tex: (x, y) => ((x + y * 2) % 13 < 2 ? 0.2 : 0) }, { r: X.gelo, a: 0.78, z: 0.4, tex: (x, y) => ((x - y + 60) % 17 < 3 ? 0.26 : 0) }, (b, y0) => { const c = KA.item.get('coxinha'); if (k < 3) for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) { const p = c.get(i, j), x = i + (w >> 1) - 6, y = j + y0 + d + h - 19 + k * 2; if (p && b.get(x, y)) b.set(x, y, C.mix(p, '#a4dcff', 0.2)); } if (k === 1) { b.line(5, y0 + 4, 9, y0 + 15, '#ffffff'); b.line(9, y0 + 15, 6, y0 + 22, '#ffffff'); b.line(9, y0 + 15, 15, y0 + 19, '#ffffff'); } }); }));
  MV.bloco = { w: 22, d: 13 };
  const aquec = k => () => movel(24, 9, 21, { r: X.verm, a: 0.9, z: 0.6 }, { r: X.verm, a: 0.62, z: 0.4 }, (b, y0) => { const f = y0 + 9; b.rect(3, f + 2, 20, 15, X.preto[0]); for (let i = 0; i < 4; i++) { const y = f + 3 + i * 4; b.rect(4, y, 18, 2, (x) => C.mix('#ff7a18', '#fff4a0', 0.5 + 0.5 * Math.sin(x * 0.7 + i + k * 2.1))); b.rect(4, y + 2, 18, 1, '#b02a08'); } for (let x = 6; x < 22; x += 4) b.rect(x, f + 2, 1, 15, X.preto[3]); b.rect(1, f + 18, 24, 3, X.verm[1]); b.rect(4, f + 20, 4, 1, X.preto[0]); b.rect(17, f + 20, 4, 1, X.preto[0]); b.rect(18, y0 + 3, 4, 3, X.ouro[3]); });
  mv('aquecedor', 24, 9, aquec(0), { baixo: true }); def('m:aquecedor1', aquec(1));
  // pinguim clandestino, com crachá e cachecol
  const pinguim = P => m => { const pr = mat(R('#0c1024', '#1c2440', '#303c62', '#54648c'), { gloss: 0.35 }), am = mat(X.ouro, { prio: 1.4 }); m.push().tr(0, 1 + (P.y || 0), 0).rx(P.pitch || 0).rz(P.roll || 0); m.part(); m.ball(0, 8, 0, [6.4, 8, 5.8], pr, { paint: (x, y, z) => (z > 0.42 && y < 0.72 && Math.abs(x) < 0.78 ? M.branco : null) }); m.part(); m.ball(0, 17, 0.6, [5, 4.8, 4.8], pr, { paint: (x, y, z) => (z > 0.5 && y < 0.35 ? M.branco : null) }); m.part(); m.limb(0, 16.4, 4.6, 0, 15.8, 8, 1.6, 0.6, am); m.part(); for (const s of [-1, 1]) { m.ball(s * 2, 18, 4.7, [0.9, 1.1, 0.7], KA.human.M.pupil); m.ball(s * 2 - 0.3, 18.5, 5.4, 0.35, KA.human.M.glint); } m.part(); m.limb(-4.6, 12.8, 0, 4.6, 12.8, 0.6, 2.6, 2.6, M.verm); m.limb(3, 12, 4, 3.8, 6, 5.6, 1.5, 1.7, M.verm, { id: m.pid }); for (const s of [-1, 1]) { m.part(); m.push().tr(s * 6, 12, 0).rz(s * (16 + (P.asa || 0))); m.limb(0, 0, 0, s * 1.2, -7.4, 0, 1.6, 1.2, pr); m.pop(); } m.part(); m.box(-1.8, 7.4, 5.9, 4, 4.6, 0.6, M.branco); m.box(-1.8, 8, 6.3, 2, 1.8, 0.3, mat(X.azul, { prio: 2, noLine: true })); m.pop(); for (const s of [-1, 1]) { m.part(); m.ball(s * 3, 0.9 + (P.pe || 0) * (s > 0 ? 1 : 0), 2 + (P.pe2 || 0) * s, [2.6, 1, 3.4], am); } };
  F.pinguim = { parado: [0, 45, 90, 135, 180], fr: {} };
  def('ping', () => { const o = { w: 30, h: 36, s: 1, pitch: 28, oy: 30 }, r = { and: [], feliz: [], barriga: [] }; for (const y of [0, 45, 90, 135, 180]) r.and.push([0, 1].map(k => KA.photo(pinguim({ roll: k ? 8 : -8, pe: k ? 1.4 : 0, pe2: k ? 1 : -1 }), Object.assign({ yaw: y }, o)))); r.feliz = [0, 1].map(k => KA.photo(pinguim({ asa: k ? 70 : 34, y: k ? 2 : 0 }), Object.assign({ yaw: 0 }, o))); return r; });
  def('peixe', () => { const b = com('peixe').clone(); b.center(); return b; });

  /* ---------------------------------------------------------
     6. COZINHA PRINCIPAL
     --------------------------------------------------------- */
  // fogão industrial: 4 bocas (as chamas são animadas pela lógica em F.bocas) e forno aceso
  const fogao = (its, s = 0) => () => movel(64, 20, 16, { r: X.preto, a: 0.7, z: 0.4 }, { r: X.inox, a: 0.62, z: 0.36, tex: escovado(s + 5) }, (b, y0) => {
    for (const [x, y] of [[12, 6], [32, 6], [52, 6], [12, 15], [32, 15], [52, 15]]) { b.ellipse(x + 1, y0 + y, 7, 4, X.preto[0]); b.ellipse(x + 1, y0 + y, 5, 2.8, X.azul[2]); b.ellipse(x + 1, y0 + y, 4, 2, X.azul[4]); b.ellipse(x + 1, y0 + y, 3, 1.4, X.preto[1]); b.rect(x - 5, y0 + y, 13, 1, X.preto[3]); b.rect(x + 1, y0 + y - 3, 1, 7, X.preto[3]); }
    b.rect(8, y0 + 26, 34, 8, X.preto[0]); b.rect(9, y0 + 27, 32, 6, (i, j) => D.pick(R('#5a1408', '#b83a08', '#ff8a18', '#ffd860'), 0.25 + (j - y0 - 27) * 0.09 + Math.sin(i * 0.9) * 0.12, i, j)); b.rect(8, y0 + 24, 34, 1, X.inox[6]); for (let k = 0; k < 4; k++) b.ball(48 + k * 5, y0 + 24, 1.8, 1.8, k === 1 ? X.verm : X.preto); b.rect(46, y0 + 29, 16, 5, X.preto[1]); b.text('', 0, 0);
    for (const [n, x, y] of its) poe(b, n, x, y0 + y);
  }, { alto: 14 });
  mv('fogaoA', 64, 20, fogao([['feijao', 14, 13], ['panInox', 50, 12], ['frigideira', 27, 21]])); mv('fogaoB', 64, 20, fogao([['molho', 13, 20], ['panCobre', 34, 12], ['arroz', 52, 20]], 1)); mv('fogaoC', 64, 20, fogao([['panVerm', 13, 13], ['ovoFrito', 28, 22], ['chaleira', 52, 14]], 2));
  // bancadas de inox: cada variante com uma cena de comida brasileira em cima
  const bancada = (w, its, s, o = {}) => () => movel(w, 18, 15, { r: X.inox, a: 0.98, z: 0.68, tex: escovado(s) }, { r: X.inox, a: 0.56, z: 0.3, tex: escovado(s + 9) }, (b, y0) => {
    if (o.porta !== false) for (let x = 3; x + 18 <= w; x += 21) { b.frame(x, y0 + 21, 19, 12, X.inox[1]); b.rect(x + 1, y0 + 22, 17, 1, X.inox[5]); b.rect(x + 14, y0 + 25, 2, 5, X.inox[6]); } else { b.rect(3, y0 + 21, w - 4, 11, X.preto[0]); b.rect(3, y0 + 28, w - 4, 1, X.inox[4]); for (const [n, x] of o.baixoDe || []) cola(b, com(n).scale(0.7), x, y0 + 28); }
    b.rect(1, y0 + 33, w, 1, X.preto[1]); for (const [n, x, y] of its) poe(b, n, x, y0 + y); if (o.fn) o.fn(b, y0);
  }, { alto: 14 });
  mv('bancA', 64, 18, bancada(64, [['tabua', 18, 15], ['alface', 40, 13], ['tomates', 55, 15]], 1)); mv('bancB', 64, 18, bancada(64, [['pratos', 10, 14], ['pratos', 26, 13], ['frango', 47, 15]], 2, { porta: false, baixoDe: [['panInox', 14], ['panCobre', 34], ['panAzul', 52]] }));
  mv('bancC', 64, 18, bancada(64, [['batedeira', 13, 16], ['ovos', 34, 14], ['bolo', 53, 15]], 3)); mv('bancD', 48, 18, bancada(48, [['abacaxi', 9, 15], ['laranjas', 23, 14], ['bananas', 38, 15]], 4)); mv('bancE', 48, 18, bancada(48, [['melancia', 13, 15], ['queijo', 35, 15]], 5, { porta: false, baixoDe: [['latas', 12], ['potes', 34]] })); mv('banc', 32, 18, bancada(32, [], 6));
  mv('bancCox', 48, 18, bancada(48, [], 7, { fn: (b, y0) => { b.ellipse(25, y0 + 9, 17, 7, X.branco[1]); b.ellipse(25, y0 + 8, 17, 6.6, X.branco[4]); b.ellipse(25, y0 + 8, 13, 4.8, X.branco[3]); luz(b, 2, y0 + 1, 46, 16, '#ffe890', 0.22); } }));
  // micro-ondas em cima da bancada: 0 parado, 1 e 2 girando (luz acesa), 3 porta piscando PLIM
  def('micro', () => [0, 1, 2, 3].map(k => bancada(32, [], 8, { fn: (b, y0) => { b.rect(4, y0 - 7, 26, 18, X.preto[1]); b.rect(5, y0 - 6, 24, 3, X.preto[3]); b.rect(5, y0 - 3, 24, 13, X.preto[2]); b.rect(6, y0 - 2, 16, 11, k ? (i, j) => D.pick(R('#8a5a10', '#e8a820', '#ffe870', '#fffbd0'), 0.9 - Math.hypot(i - 14, j - y0 - 3) * 0.07, i, j) : X.preto[0]); if (k) { const s = com('frango').scale(0.5); b.paste(s, 7 + (k & 1), y0 - 2); } else { b.line(8, y0 + 7, 13, y0 - 1, X.preto[3]); b.line(10, y0 + 7, 15, y0 - 1, X.preto[3]); } b.rect(23, y0 - 1, 5, 3, k === 3 ? '#a0ffb0' : k ? '#ff6a50' : '#1a5a2a'); for (let q = 0; q < 6; q++) b.rect(23 + (q % 3) * 2, y0 + 4 + (q >> 1 << 1) - (q % 3 > 2 ? 0 : 0), 1, 1, X.preto[4]); } })()));
  MV.micro = { w: 32, d: 18 };
  mv('pia', 48, 18, () => movel(48, 18, 15, { r: X.inox, a: 0.96, z: 0.66, tex: escovado(7) }, { r: X.inox, a: 0.56, z: 0.3, tex: escovado(8) }, (b, y0) => { b.rect(4, y0 + 4, 26, 12, X.inox[1]); b.rect(5, y0 + 5, 24, 10, (i, j) => D.pick(X.azul, 0.5 + (j - y0) * 0.03 + Math.sin(i * 0.7) * 0.06, i, j)); const q = U.rng(8); for (let i = 0; i < 26; i++) b.ball(6 + q() * 22, y0 + 6 + q() * 7, 1.6 + q() * 1.2, 1.4 + q(), X.branco); b.rect(16, y0 - 7, 2, 10, X.inox[5]); b.rect(16, y0 - 7, 7, 2, X.inox[6]); b.rect(22, y0 - 6, 1, 4, X.inox[4]); poe(b, 'pratos', 39, y0 + 15); for (const x of [3, 25]) { b.frame(x, y0 + 21, 20, 12, X.inox[1]); b.rect(x + 15, y0 + 25, 2, 5, X.inox[6]); } }, { alto: 12 }));
  mv('geladeira', 40, 14, () => movel(40, 14, 44, { r: X.inox, a: 1, z: 0.74, tex: escovado(6) }, { r: X.inox, a: 0.84, z: 0.4, tex: escovado(11) }, (b, y0) => { const f = y0 + 14; b.rect(20, f + 1, 2, 39, X.inox[1]); for (const x of [15, 24]) { b.rect(x, f + 14, 3, 14, X.inox[2]); b.rect(x, f + 14, 2, 13, X.inox[6]); } b.rect(4, f + 4, 10, 9, X.preto[1]); b.text('4°', 5, f + 5, '#7adfff'); b.rect(27, f + 6, 9, 7, X.ouro[3]); b.rect(28, f + 8, 7, 1, X.ouro[1]); b.rect(28, f + 10, 5, 1, X.ouro[1]); b.rect(29, f + 5, 3, 2, X.verm[2]); b.ball(7, f + 33, 2.4, 2.4, X.folha); b.rect(1, f + 40, 40, 4, X.preto[1]); for (let x = 4; x < 40; x += 3) b.rect(x, f + 41, 1, 2, X.preto[3]); }), { alto: true });
  mv('forno', 56, 18, () => movel(56, 18, 40, { r: X.tijolo, a: 0.85, z: 0.55, tex: sujo(3) }, { r: X.tijolo, a: 0.74, z: 0.4, tex: (x, y) => (y % 7 === 0 || (x + ((y / 7 | 0) & 1) * 6) % 12 === 0 ? -0.3 : 0) }, (b, y0) => { const f = y0 + 18; b.ellipse(29, f + 20, 18, 15, X.preto[1]); b.rect(11, f + 20, 36, 11, X.preto[1]); b.ellipse(29, f + 20, 15, 12, (nx, ny, i, j) => D.pick(R('#3a0c08', '#9a2808', '#f07010', '#ffc840', '#fff8c0'), 0.75 + ny * 0.5 - Math.abs(nx) * 0.35, i, j)); b.rect(14, f + 20, 30, 10, (i, j) => D.pick(R('#3a0c08', '#9a2808', '#f07010', '#ffc840', '#fff8c0'), 0.95 - Math.abs(i - 29) * 0.03, i, j)); cola(b, com('pao'), 29, f + 30); b.rect(8, f + 31, 42, 3, X.cimento[4]); b.rect(8, f + 33, 42, 1, X.cimento[2]); for (let k = 0; k < 7; k++) { const a = Math.PI + (k + 0.5) / 7 * Math.PI; b.line(29 + Math.cos(a) * 16, f + 20 + Math.sin(a) * 13, 29 + Math.cos(a) * 20, f + 20 + Math.sin(a) * 17, X.tijolo[0]); } }), { alto: true });
  // mesão central: a linha de montagem da coxinha
  mv('mesao', 96, 30, () => movel(96, 30, 13, { r: X.mad, a: 0.96, z: 0.7, tex: veio(9, 0.32) }, { r: X.madEsc, a: 0.66, z: 0.36, tex: veio(3) }, (b, y0) => { for (const x of [3, 90]) b.rect(x, y0 + 32, 5, 11, X.madEsc[4]); b.rect(8, y0 + 34, 82, 9, X.preto[0]); b.ellipse(22, y0 + 15, 17, 10, (nx, ny, i, j) => (D.on(i, j, 0.85 - (nx * nx + ny * ny) * 0.8) ? '#fffaf0' : 0)); b.ball(19, y0 + 13, 9, 6, X.creme); b.limb = 0; const cx = KA.item.get('coxinha'), pq = cx.scale(0.72); b.rect(43, y0 + 5, 46, 21, X.inox[2]); b.rect(44, y0 + 6, 44, 19, X.inox[4]); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { somb(b, 48 + i * 7, y0 + 14 + j * 9, 3.4, 1.6); if (j === 0 && i > 3) b.ball(48 + i * 7, y0 + 11, 2.6, 2.2, X.creme); else cola(b, pq, 48 + i * 7, y0 + 11 + j * 9); } b.line(24, y0 + 22, 38, y0 + 18, X.mad[1], 4); b.line(25, y0 + 21, 37, y0 + 17, X.mad[5], 2); poe(b, 'tigela', 37, y0 + 10); }, { alto: 8 }));
  // cabide com o disfarce de cozinheiro (0 com uniforme, 1 vazio)
  const cabide = k => () => { const b = new Bmp(30, 58, 15, 55); b.ellipse(15, 53, 8, 2.6, X.madEsc[2]); b.ellipse(15, 52, 7, 2, X.mad[3]); b.rect(14, 10, 3, 43, (i, j) => D.pick(X.mad, 0.8 - (i - 14) * 0.25, i, j)); b.ball(15.5, 9, 2.6, 2.6, X.ouro); b.line(7, 14, 23, 14, X.mad[2], 2); if (!k) { b.roundRect(5, 17, 20, 26, 4, (i, j) => D.pick(X.branco, 0.95 - (i - 5) * 0.022 - (j - 17) * 0.008 - ((i * 0.8 + 3) % 7 < 1 ? 0.18 : 0), i, j)); b.rect(5, 20, 3, 15, (i, j) => D.pick(X.branco, 0.6, i, j)); b.rect(14, 19, 1, 22, X.branco[1]); for (let y = 22; y < 40; y += 5) { b.set(12, y, X.branco[0]); b.set(17, y, X.branco[0]); } b.rect(10, 17, 10, 3, X.verm[2]); b.ball(15, 4.6, 8, 4.6, X.branco); b.ball(10, 5, 4, 3.6, X.branco); b.ball(20, 5, 4, 3.6, X.branco); b.rect(9, 7, 13, 5, (i, j) => D.pick(X.branco, 0.86 - (i - 9) * 0.04, i, j)); } return b.outline('auto', { k: 0.82 }); };
  mv('cabide', 12, 8, cabide(0), { baixo: true }); def('m:cabide1', cabide(1));
  mv('pansChao', 20, 12, () => { const b = new Bmp(40, 40, 20, 38); cola(b, com('panInox'), 13, 38); cola(b, com('panCobre'), 28, 37); cola(b, com('panVerm'), 20, 27); cola(b, com('leiteira'), 19, 18); return b; }, { baixo: true, centro: true });
  // chapa quente no chão: 4 estados de calor
  def('chapa', () => [0, 1, 2, 3].map(k => { const b = new Bmp(32, 32), r = [X.preto, R('#1c1018', '#3c1a1c', '#6a2418', '#963818', '#c05a28'), R('#4a0c0c', '#8c1c0c', '#d04410', '#f88420', '#ffc050'), R('#8c1c0c', '#e04a0c', '#ff8a18', '#ffc840', '#fff8c0')][k]; b.rect(0, 0, 32, 32, X.inox[1]); b.rect(1, 1, 30, 30, X.inox[3]); b.rect(2, 2, 28, 28, (x, y) => D.pick(r, 0.5 + (x & 3 ? 0.1 : -0.28) + (15 - Math.hypot(x - 16, y - 16)) * (k ? 0.024 : 0.006), x, y, 0.6)); b.rect(1, 1, 30, 1, X.inox[5]); b.rect(1, 1, 1, 30, X.inox[4]); for (const [x, y] of [[3, 3], [28, 3], [3, 28], [28, 28]]) { b.set(x, y, X.inox[6]); b.set(x + 1, y + 1, X.preto[0]); } return b; }));
  // chama azul das bocas do fogão / chama laranja (4 quadros cada)
  def('chama', () => { const f = (r, w, h) => [0, 1, 2, 3].map(i => { const b = new Bmp(w, h, w >> 1, h - 1); for (let x = 0; x < w; x++) { const d = 1 - Math.abs(x - (w - 1) / 2) / (w / 2), hh = Math.max(1, Math.round(h * d * (0.62 + 0.38 * Math.sin(x * 2.1 + i * 1.7)))); for (let y = 0; y < hh; y++) b.set(x, h - 1 - y, r[Math.min(r.length - 1, Math.floor((1 - y / hh) * r.length))]); } return b; }); return { azul: f(R('#2a4ae0', '#4a90ff', '#a0e8ff'), 13, 6), fogo: f(R('#e03a10', '#ff8a18', '#ffd040', '#fff8c8'), 17, 13) }; });

  /* ---------------------------------------------------------
     7. DESPENSA VIP
     --------------------------------------------------------- */
  const vipE = (s, fn, w = 64, hh = 46) => () => movel(w, 14, hh, { r: X.madEsc, a: 0.95, z: 0.6, tex: veio(s) }, { r: X.madEsc, a: 0.5, z: 0.2, tex: veio(s + 1) }, (b, y0) => { const f = y0 + 14; for (let k = 0; k < 3; k++) { const y = f + 13 + k * 14; b.rect(4, y - 12, w - 6, 12, (i, j) => D.pick(R('#1c0c14', '#3a1a1c', '#6a3420', '#a86428'), 0.2 + (y - j) * 0.055, i, j)); fn(b, y, k, w); b.rect(3, y, w - 4, 2, X.ouro[3]); b.rect(3, y + 1, w - 4, 1, X.ouro[1]); } for (const x of [1, w - 1]) { b.rect(x, y0, 2, 14 + hh, X.ouro[3]); b.rect(x, y0, 1, 14 + hh, X.ouro[4]); } b.rect(1, f, w, 1, X.ouro[4]); b.rect(1, f + hh - 3, w, 3, X.ouro[1]); });
  mv('vipVinho', 64, 14, vipE(1, (b, y, k, w) => { for (let i = 0; i < 9; i++) { const x = 5 + i * 6.6 | 0, r = [X.roxo, X.verm, X.folha][(i + k) % 3]; b.rect(x, y - 7, 5, 7, (u, v) => D.pick(r, 0.8 - (u - x) * 0.14, u, v)); b.rect(x + 1, y - 11, 2, 4, r[2]); b.set(x + 1, y - 11, X.ouro[4]); b.set(x + 2, y - 11, X.ouro[3]); b.rect(x, y - 5, 5, 3, '#fff0c8'); } }), { alto: true });
  mv('vipQueijo', 64, 14, vipE(3, (b, y, k) => { [['queijo', 'presunto', 'queijo'], ['bolo', 'queijo', 'frango'], ['presunto', 'bolo', 'abacaxi']][k].forEach((n, i) => cola(b, com(n).scale(0.66), 14 + i * 19, y + 1)); }), { alto: true });
  mv('vipDoce', 64, 14, vipE(5, (b, y, k) => { for (let i = 0; i < 6; i++) { const x = 5 + i * 10, r = [M.rosa.ramp, X.ouro, X.azul, X.verm, M.feijao.ramp, X.folha][(i * 5 + k * 2) % 6]; if ((i + k) % 3 === 0) { b.roundRect(x, y - 9, 8, 9, 3, (u, v) => D.pick(X.gelo, 0.85 - (u - x) * 0.05, u, v)); granel(b, x + 1, y - 6, 6, 5, r, i); b.rect(x + 1, y - 10, 6, 2, X.ouro[3]); } else cxm(b, x, y, 9, 8, r, 1); } }), { alto: true });
  mv('vipBau', 32, 16, () => movel(32, 16, 16, { r: X.madEsc, a: 0.95, z: 0.7, tex: veio(8) }, { r: X.mad, a: 0.6, z: 0.36, tex: veio(4) }, (b, y0) => { for (const x of [4, 26]) b.rect(x, y0, 4, 32, (i, j) => D.pick(X.ouro, 0.8 - (i - x) * 0.14, i, j)); b.rect(13, y0 + 14, 8, 8, X.ouro[3]); b.rect(15, y0 + 17, 3, 3, X.preto[0]); b.text('$', 14, y0 + 24, X.ouro[4]); }));
  // pedestal de mármore com almofada vermelha (o pudim é desenhado à parte, para balançar)
  mv('pedestal', 32, 18, () => movel(32, 18, 18, { r: X.branco, a: 1, z: 0.8 }, { r: X.branco, a: 0.84, z: 0.5, tex: (x, y) => ((U.noise(x / 5 + y * 0.3, y / 9, 4) > 0.66) ? -0.18 : 0) }, (b, y0) => { b.rect(1, y0 + 18, 32, 3, X.ouro[3]); b.rect(1, y0 + 20, 32, 1, X.ouro[1]); b.rect(1, y0 + 33, 32, 3, X.ouro[2]); b.rect(1, y0 + 33, 32, 1, X.ouro[4]); b.rect(7, y0 + 21, 20, 11, X.ouro[2]); b.rect(8, y0 + 22, 18, 9, X.madEsc[0]); b.text('VIP', 17, y0 + 23, X.ouro[4], { align: 'center' }); b.ellipse(17, y0 + 11, 13, 6.4, X.verm[1]); b.ball(17, y0 + 9, 13, 6.4, X.verm); for (const [x, y] of [[4, 9], [30, 9]]) b.ball(x, y0 + y, 1.8, 1.8, X.ouro); }));
  // o pudim: calda escorrendo, furinho no meio
  const pudim = s => () => KA.photo(m => { const c = mat(R('#4a1a08', '#8a3a0c', '#c86818', '#f0a038', '#ffdc90'), { gloss: 0.6, shine: 9 }), p = mat(R('#a8641c', '#e0a040', '#ffd474', '#fff0b4', '#fffbe0'), { gloss: 0.2, dither: 0.8 }); m.cyl(0, 0.6, 0, 11.6, 1.2, 'y', M.branco, M.branco, { seg: 28 }); m.part(); m.cyl(0, 1.3, 0, 9.8, 0.6, 'y', c, c, { seg: 26 }); m.part(); const id = m.pid, cai = (x, y, z) => (y > 7.4 - Math.max(0, Math.sin(Math.atan2(x, z) * 5 + 0.6)) * 4.6 ? c : null); for (let k = 0; k < 6; k++) m.cyl(0, 2.2 + k * 1.4, 0, 8.2 - k * 0.32, 1.5, 'y', p, p, { seg: 26, id, paint: cai }); m.cyl(0, 10.2, 0, 6.6, 0.8, 'y', c, c, { seg: 26, id }); m.part(); m.ball(0, 10.6, 0, [2.3, 0.5, 2.3], mat(R('#2a0c04', '#4a1a08'), { noLine: true })); }, { w: Math.round(28 * s), h: Math.round(28 * s), s, pitch: 34, oy: Math.round(19 * s) });
  def('pudim', pudim(1)); def('pudimG', pudim(2.6));
  mv('corda', 40, 5, () => { const b = new Bmp(44, 26, 2, 24); for (const x of [4, 39]) { b.ellipse(x, 22, 4, 2, X.ouro[1]); b.ellipse(x, 21.4, 3.4, 1.6, X.ouro[3]); b.rect(x - 1, 6, 3, 15, (i, j) => D.pick(X.ouro, 0.9 - (i - x + 1) * 0.3, i, j)); b.ball(x + 0.5, 5, 2.4, 2.4, X.ouro); } for (let x = 6; x < 38; x++) { const t = (x - 6) / 31, y = 8 + Math.sin(t * Math.PI) * 7; b.rect(x, y, 1, 3, X.verm[3]); b.set(x, y, X.verm[4]); b.set(x, y + 2, X.verm[1]); } return b.outline('auto', { k: 0.82 }); }, { baixo: true });
  // estátua dourada do Sr. Catraca ("Funcionário do mês: eu")
  mv('estatua', 26, 14, () => { const s = KA.human.sprite(KA.look.catraca, { aR: [140, 30, 20], aL: [-14, 34, 92], lR: [2, 6, 2], lL: [2, 6, 2] }, { w: 50, h: 58, s: 0.96, yaw: 12, pitch: 22, oy: 52 }), o = X.ouro, b = new Bmp(50, 80, 11, 78), au = s.swap(c => o[U.clamp(Math.round(C.lum(c) * 6.4), 0, 5)]); cola(b, movel(26, 14, 13, { r: X.branco, a: 0.95, z: 0.7 }, { r: X.branco, a: 0.8, z: 0.5 }, (q, y0) => { q.rect(3, y0 + 17, 21, 8, X.ouro[2]); q.rect(4, y0 + 18, 19, 6, X.ouro[4]); q.rect(5, y0 + 20, 17, 1, X.ouro[1]); q.rect(7, y0 + 22, 13, 1, X.ouro[1]); }), 11, 78); cola(b, au, 25, 60); return b; }, { alto: true });
  // pedestal com a vaga aberta... e o Kinhu aproveitando a vaga: três poses de estátua dourada
  const vaga = (txt = 'VAGO') => movel(26, 14, 13, { r: X.branco, a: 0.95, z: 0.7 }, { r: X.branco, a: 0.8, z: 0.5 }, (q, y0) => { q.rect(1, y0 + 15, 26, 11, X.ouro[1]); q.rect(2, y0 + 16, 24, 9, X.ouro[4]); q.text(txt, txt === 'ARTE' ? 13 : 14, y0 + 17, X.madEsc[1], { align: 'center' }); q.ellipse(14, y0 + 7, 9, 4, X.branco[2]); q.ellipse(14, y0 + 6.4, 9, 4, X.branco[3]); });
  mv('vaga', 26, 14, () => vaga(), { baixo: true });
  def('estK', () => [
    { aR: [20, 146, 8], aL: [-20, 44, 100], armK: 1.4, lR: [8, 9, 4], lL: [-8, 9, 4], head: [0, -8, 0], face: { mouth: 'flat', eyes: 'closed' } },          // o herói
    { lean: 16, aR: [70, -8, 128], aL: [30, 6, 96], lR: [26, 6, 30], lL: [-4, 6, 8], head: [0, 14, 0], face: { mouth: 'flat', eyes: 'closed' } },  // o pensador
    { lean: 14, twist: 30, aR: [-70, 24, 14], aL: [96, 10, 30], lR: [30, 7, 40], lL: [-22, 7, 14], head: [20, 0, 0], face: { mouth: 'flat', eyes: 'closed' } }, // o arremessador de chinelo
  ].map(p => { const o = X.ouro, b = new Bmp(50, 80, 11, 78), s = KA.human.sprite(LK.kinhu, p, { w: 50, h: 62, s: 1.04, yaw: 14, pitch: 22, oy: 54 }).swap(c => o[U.clamp(Math.round(C.lum(c) * 5.4 + 0.5), 0, 5)]); cola(b, vaga('ARTE'), 11, 78); cola(b, s, 25, 60); return b; }));
  // câmera de segurança (olhando para 5 lados) e torre de laser
  def('camera', () => [0, 45, 90, 135, 180].map(y => KA.photo(m => { m.push().rx(24); m.box(0, 0, 0, 7, 7, 13, M.inox); m.part(); m.cyl(0, 0, 7.6, 2.8, 2.4, 'z', M.ferro, mat(X.azul, { gloss: 0.6 })); m.part(); m.ball(2.2, 2.4, 6.8, 0.9, mat(X.verm, { flat: true, amb: 0.7, prio: 3 })); m.pop(); m.part(); m.limb(0, 3, -4, 0, 8, -6, 1.2, 1.6, M.ferro); }, { w: 24, h: 24, s: 1, yaw: y, pitch: 24, oy: 14 })));
  mv('torre', 8, 6, () => foto(m => { m.box(0, 8, 0, 6, 16, 6, M.ferro); m.part(); m.box(0, 17, 0, 7.4, 2, 7.4, M.inox); for (const y of [5, 10]) { m.part(); m.ball(0, y, 3.2, 1.5, mat(X.verm, { flat: true, amb: 0.8, prio: 3 })); m.ball(3.2, y, 0, 1.5, mat(X.verm, { flat: true, amb: 0.8, prio: 3 })); m.ball(-3.2, y, 0, 1.5, mat(X.verm, { flat: true, amb: 0.8, prio: 3 })); } }, 14, 28, { oy: 24 }), { baixo: true });

  /* ---------------------------------------------------------
     8. PISOS (texturas que emendam) E PAREDES (48 px de altura)
     --------------------------------------------------------- */
  // ladrilhos de lado n com rejunte, brilho no canto e variação por peça. cor(ix, iy) => rampa; base = tom médio
  const ladri = (lado, n, cor, o = {}) => { const b = new Bmp(lado, lado), rej = o.rej, k = lado / n; return b.rect(0, 0, lado, lado, (x, y) => { const ix = Math.floor(x / n), iy = Math.floor(y / n), u = x % n, v = y % n; if (u === n - 1 || v === n - 1) return rej; const r = cor(ix, iy), h = U.hash2(ix, iy, o.s || 5); let t = (o.t || 0.66) + (h - 0.5) * (o.varia || 0.16) - (u + v) / (2 * n) * 0.14 + (U.noise(x / 7, y / 7, 9, lado / 7) - 0.5) * (o.gasto || 0.12); if (u === 0 || v === 0) t += 0.16; if (u + v < 5 && u + v > 2) t += 0.12; if (o.fn) { const q = o.fn(u, v, ix, iy); if (q !== undefined) return q; } return D.pick(r, t, x, y, 0.7); }); };
  const PISO = {
    // corredor: ladrilho hidráulico creme com losangos verdes nas emendas
    corredor: () => { const n = 32, c1 = R('#8a6c4c', '#b8986c', '#dcc294', '#f0dcb4', '#fbf0d2'), c2 = R('#1e4a48', '#2c6c64', '#3f8c7e', '#62ac98', '#94ccb4'); const b = ladri(128, n, () => c1, { rej: '#a4855c', t: 0.62, varia: 0.1 }); return b.rect(0, 0, 128, 128, (x, y) => { const u = Math.abs((x % n) - 15.5), v = Math.abs((y % n) - 15.5), d = 31 - u - v; if (d < 7.5) return d < 1.5 ? c2[4] : d > 6.4 ? '#7a5c3c' : D.pick(c2, 0.62 - (x % n + y % n) / 128 + (U.hash2(x >> 5, y >> 5, 3) - 0.5) * 0.1, x, y, 0.6); return undefined; }); },
    // depósito: cimento queimado, manchas e trincas
    deposito: () => { const b = new Bmp(128, 128), r = R('#3a3230', '#524842', '#6c6054', '#867868', '#a0907c', '#b8a890'); b.rect(0, 0, 128, 128, (x, y) => D.pick(r, 0.5 + (U.fbm(x / 16, y / 16, 4, 11, 8) - 0.5) * 0.85 + (U.noise(x / 2, y / 2, 5, 64) - 0.5) * 0.12, x, y, 0.8)); for (const p of [0, 64]) for (let i = 0; i < 128; i++) { b.set(i, p, r[0]); b.set(i, p + 1, r[4]); b.set(p, i, r[0]); b.set(p + 1, i, r[4]); } const q = U.rng(7); for (let k = 0; k < 4; k++) { let x = q() * 128, y = q() * 128, a = q() * 6.28; for (let i = 0; i < 26; i++) { x += Math.cos(a); y += Math.sin(a); a += (q() - 0.5) * 0.9; b.set(U.mod(x, 128), U.mod(y, 128), r[1]); b.set(U.mod(x + 1, 128), U.mod(y + 1, 128), r[4]); } } return b; },
    // câmara fria: gelo liso com reflexo diagonal, trincas brancas e neve nos cantos
    fria: () => { const b = new Bmp(128, 128), r = R('#4a86c8', '#6aa8e0', '#8cc6f0', '#b0def8', '#d4f0fd', '#f6fdff'); b.rect(0, 0, 128, 128, (x, y) => { const d = U.mod(x + y * 1.0, 128), br = d < 9 ? 0.22 : d > 16 && d < 21 ? 0.13 : d > 70 && d < 88 ? 0.12 : 0; return D.pick(r, 0.42 + (U.fbm(x / 32, y / 32, 3, 21, 4) - 0.5) * 0.7 + br, x, y, 0.9); }); const q = U.rng(17); for (let k = 0; k < 6; k++) { let x = q() * 128, y = q() * 128, a = q() * 6.28; for (let i = 0; i < 18; i++) { x += Math.cos(a); y += Math.sin(a); if (i % 6 === 5) a += (q() - 0.5) * 2.2; b.set(U.mod(x, 128), U.mod(y, 128), r[5]); b.set(U.mod(x, 128), U.mod(y + 1, 128), r[1]); } } return b; },
    // cozinha: xadrez branco e azul-claro bem encerado
    cozinha: () => { const a = R('#8898b4', '#b0bed4', '#d2dcea', '#eaf0f8', '#ffffff'), c = R('#3c5684', '#5876a8', '#7c9ac8', '#a2bee2', '#ccdff6'); return ladri(128, 16, (x, y) => ((x + y) & 1 ? c : a), { rej: '#8496b4', t: 0.68, varia: 0.14, gasto: 0.2 }); },
    // despensa VIP: carpete roxo com florões dourados
    vip: () => { const b = new Bmp(64, 64), r = R('#241038', '#381a54', '#4e2872', '#663a8e', '#8252aa'); b.rect(0, 0, 64, 64, (x, y) => { const f = (cx, cy) => { const dx = Math.abs(U.mod(x - cx + 32, 64) - 32), dy = Math.abs(U.mod(y - cy + 32, 64) - 32); return Math.hypot(dx, dy) < 9 && Math.abs(Math.sin(Math.atan2(dy, dx) * 2)) * 9 < 8.6 - Math.hypot(dx, dy) * 0.9 + 2 ? Math.hypot(dx, dy) : -1; }; const d = Math.max(f(16, 16), f(48, 48)); if (d >= 0) return d < 2 ? '#ffe49a' : d > 7 ? '#8a5a20' : '#c8902c'; const l = Math.abs(U.mod(x + y, 64) - 0.5) < 1 || Math.abs(U.mod(x - y, 64) - 0.5) < 1; return D.pick(r, 0.42 + (l ? 0.26 : 0) + (U.noise(x / 2, y / 2, 3, 32) - 0.5) * 0.3, x, y, 0.9); }); return b; },
    // refeitório (fim da fuga): tacos de madeira em espinha
    taco: () => { const b = new Bmp(64, 64); return b.rect(0, 0, 64, 64, (x, y) => { const w = 8, a = Math.floor(x / 16), k = a & 1 ? U.mod(y + (x % 16), 64) : U.mod(y - (x % 16), 64), i = Math.floor(k / w), e = k % w < 1, h = U.hash2(a, i, 4); return e || x % 16 === 0 ? '#6a3a1c' : D.pick(R('#7a4422', '#98602c', '#b87c3c', '#d49a54', '#ecbc78'), 0.4 + h * 0.4 + (U.noise(x / 3, y / 9, 7) - 0.5) * 0.2, x, y, 0.7); }); },
  };
  for (const k in PISO) def('piso:' + k, () => { const b = PISO[k](); b.opaque = true; return b; });
  // paredes: 64 x 48, emendam na horizontal
  const azul = (b, y0, y1, n, r, rej, s = 1) => b.rect(0, y0, b.w, y1 - y0, (x, y) => { const u = x % n, v = (y - y0) % n; if (u === n - 1 || v === n - 1) return rej; let t = 0.6 + (U.hash2(Math.floor(x / n), Math.floor((y - y0) / n), s) - 0.5) * 0.2 - v / n * 0.12; if (u === 0 || v === 0) t += 0.22; return D.pick(r, t, x, y, 0.6); });
  const PAREDE = {
    corredor: () => { const b = new Bmp(64, 48), p = R('#a87c48', '#d0a468', '#ecc88c', '#fae2b0', '#fff4d4'); b.rect(0, 0, 64, 26, (x, y) => D.pick(p, 0.86 - y * 0.012 + (U.noise(x / 8, y / 6, 3, 8) - 0.5) * 0.12, x, y, 0.8)); b.rect(0, 22, 64, 3, (x, y) => LAM[3 - (y - 22)]); azul(b, 25, 44, 8, R('#1a4a4c', '#28686a', '#3c8a88', '#62aca4', '#9cd4c4'), '#1e5454'); b.rect(0, 25, 64, 1, '#154042'); b.rect(0, 43, 64, 5, (x, y) => D.pick(X.madEsc, 0.8 - (y - 43) * 0.14, x, y)); return b; },
    deposito: () => { const b = new Bmp(64, 48); b.rect(0, 0, 64, 48, (x, y) => { const v = y % 6, l = Math.floor(y / 6), u = (x + (l & 1) * 8) % 16; if (v === 5 || u === 15) return '#4a2c24'; return D.pick(X.tijolo, 0.5 + (U.hash2(Math.floor((x + (l & 1) * 8) / 16) % 4, l, 6) - 0.5) * 0.36 - v * 0.03 + (v === 0 ? 0.14 : 0) - y * 0.003 + (U.noise(x / 3, y / 3, 8, 64 / 3 | 0) - 0.5) * 0.14, x, y, 0.8); }); b.rect(0, 0, 64, 48, (x, y) => { const m = U.noise(x / 12, y / 9, 12, 0) + U.noise((x - 64) / 12, y / 9, 12, 0) * 0; return m > 0.66 && y < 40 && x > 6 && x < 58 ? D.pick(X.cimento, 0.62 + (m - 0.66), x, y, 0.8) : undefined; }); b.rect(0, 40, 64, 8, (x, y) => D.pick(X.cimento, 0.44 - (y - 40) * 0.05 + (y === 40 ? 0.3 : 0), x, y)); return b; },
    fria: () => { const b = new Bmp(64, 48), r = R('#2c5488', '#4478ac', '#6a9ccc', '#96c2e4', '#c6e2f6', '#f0faff'); b.rect(0, 0, 64, 48, (x, y) => { const u = x % 32; if (u === 31) return r[0]; if (u === 0) return r[5]; return D.pick(r, 0.66 - y * 0.006 + (u < 5 ? 0.12 : 0) + ((u + y) % 40 < 6 ? 0.12 : 0) + (U.noise(x / 9, y / 9, 6) - 0.5) * 0.16, x, y, 0.8); }); for (const x of [3, 28, 35, 60]) for (const y of [16, 40]) { b.set(x, y, r[5]); b.set(x + 1, y + 1, r[0]); } const q = U.rng(4); for (let x = 0; x < 64; x++) { const h = 3 + U.noise(x / 5, 0, 9, 0) * 5; for (let y = 0; y < h; y++) b.set(x, y, y > h - 2 ? r[4] : '#f6fdff'); } for (let k = 0; k < 7; k++) { const x = 4 + k * 9 + q.int(4), l = 6 + q.int(12); for (let y = 0; y < l; y++) { const w = Math.max(0, Math.round((1 - y / l) * 2)); b.rect(x - w, 4 + y, w * 2 + 1, 1, r[4]); b.set(x - w, 4 + y, '#ffffff'); b.set(x + w, 4 + y, r[2]); } } b.rect(0, 43, 64, 5, (x, y) => (U.noise(x / 4, 1, 6) * 5 > y - 42 ? '#f6fdff' : r[3 - Math.min(3, y - 43)])); return b; },
    cozinha: () => { const b = new Bmp(64, 48); azul(b, 0, 48, 8, R('#7c8cb0', '#a8b6d0', '#d0dae8', '#eaf0f8', '#ffffff'), '#94a4c2', 2); for (let i = 0; i < 4; i++) { const x = i * 16; b.rect(x, 16, 16, 15, X.branco[3]); b.rect(x, 16, 16, 1, X.azul[2]); b.rect(x, 30, 16, 1, X.azul[2]); for (let v = 0; v < 13; v++) for (let u = 0; u < 16; u++) { const dx = Math.abs(u - 7.5), dy = Math.abs(v - 6), d = dx + dy, an = Math.sin(Math.atan2(dy, dx) * 2); if (d < 1.6) b.set(x + u, 17 + v, X.ouro[3]); else if (d < 6 && an > 0.5) b.set(x + u, 17 + v, X.azul[3]); else if (d > 6.6 && d < 8 && an > 0.2) b.set(x + u, 17 + v, X.azul[2]); else if (d > 10.4) b.set(x + u, 17 + v, X.azul[2]); } } b.rect(0, 44, 64, 4, (x, y) => D.pick(X.inox, 0.62 - (y - 44) * 0.13, x, y)); return b; },
    vip: () => { const b = new Bmp(64, 48), p = R('#3a0c1c', '#5c1428', '#801f36', '#a43248'); b.rect(0, 0, 64, 28, (x, y) => { const s = x % 16; const f = Math.abs(((x + (Math.floor(y / 10) & 1) * 8) % 16) - 8) + Math.abs((y % 10) - 5); return f < 3 ? (f < 1 ? X.ouro[3] : X.ouro[1]) : D.pick(p, 0.55 - y * 0.008 + (s < 1 ? 0.2 : 0), x, y, 0.8); }); b.rect(0, 0, 64, 3, (x, y) => X.ouro[4 - y]); b.rect(0, 26, 64, 3, (x, y) => X.ouro[4 - (y - 26)]); b.rect(0, 29, 64, 19, (x, y) => { const u = x % 32, v = y - 29; if (u < 2 || u > 29) return D.pick(X.madEsc, 0.6 - (u > 29 ? 0.2 : 0), x, y); const e = u === 4 || v === 3, z = u === 27 || v === 14; return D.pick(X.madEsc, (e ? 0.9 : z ? 0.1 : 0.42) + (U.noise(x / 9, y, 6) - 0.5) * 0.24, x, y, 0.7); }); b.rect(0, 46, 64, 2, X.ouro[1]); return b; },
  };
  for (const k in PAREDE) def('parede:' + k, PAREDE[k]);
  // tampo das paredes (visto de cima): rampa escura e cor do filete
  const TOPO = { corredor: [R('#3c2018', '#4e2c1e', '#623a26', '#7c4c30'), '#f0c884', '#b47844'], deposito: [R('#241614', '#32201a', '#442c22', '#5a3c2c'), '#a88460', '#6e4c34'], fria: [R('#14284c', '#1e3a68', '#2c5088', '#4070ac'), '#e8f8ff', '#88bce4'], cozinha: [R('#26304c', '#34426a', '#465886', '#5e74a4'), '#f4f8ff', '#a4b4d0'], vip: [R('#120818', '#1c0e24', '#2a1634', '#3c2248'), '#ffc83c', '#98580c'] };

  /* ---------------------------------------------------------
     9. ENFEITES DE PAREDE E PORTAS (colados na face da parede)
     --------------------------------------------------------- */
  const quadro = (w, h, borda, fn) => () => { const b = new Bmp(w, h); b.rect(0, 0, w, h, borda[1]); b.rect(0, 0, w, 1, borda[3]); b.rect(0, 0, 1, h, borda[2]); b.rect(0, h - 1, w, 1, borda[0]); b.rect(w - 1, 0, 1, h, borda[0]); fn(b); return b; };
  const DEC = {
    // cartaz: gráfico da META despencando
    meta: quadro(44, 32, X.madEsc, b => { b.rect(2, 2, 40, 28, '#fff6de'); b.text('META', 22, 3, '#b02430', { align: 'center' }); b.rect(5, 12, 1, 15, '#5a4a6a'); b.rect(5, 27, 33, 1, '#5a4a6a'); [13, 11, 8, 9, 5, 2].forEach((h, i) => b.rect(8 + i * 5, 27 - h, 4, h, ['#48b060', '#48b060', '#e8b010', '#e8b010', '#e06030', '#c02030'][i])); b.line(9, 13, 35, 24, '#c02030'); b.line(9, 14, 35, 25, '#c02030'); b.poly([[38, 26], [32, 25], [37, 20]], '#c02030'); }),
    regra: quadro(78, 22, X.verm, b => { b.rect(1, 1, 76, 20, (x, y) => D.pick(X.verm, 0.56 - y * 0.012, x, y)); b.text('SÓ PARA QUEM', 39, 3, '#ffffff', { align: 'center' }); b.text('BATEU A META', 39, 12, '#ffe49a', { align: 'center' }); }),
    refeitorio: quadro(74, 14, X.madEsc, b => { b.rect(1, 1, 72, 12, (x, y) => D.pick(X.verde, 0.6 - y * 0.03, x, y)); b.text('REFEITÓRIO', 37, 4, '#fff6de', { align: 'center' }); }),
    cardapio: quadro(66, 40, X.mad, b => { b.rect(3, 3, 60, 34, (x, y) => D.pick(R('#14241e', '#1e362c', '#2a4a3c'), 0.5 + (U.noise(x / 6, y / 6, 4) - 0.5) * 0.7, x, y)); b.text('HOJE TEM:', 33, 5, '#ffe49a', { align: 'center' }); b.text('ESPERANÇA', 33, 15, '#ffffff', { align: 'center' }); b.text('(acabou)', 33, 26, '#f0a0a0', { align: 'center' }); }),
    janela: quadro(48, 32, X.inox, b => { b.rect(2, 2, 44, 28, (x, y) => D.pick(X.azul, 0.92 - (y - 2) * 0.011, x, y)); b.ellipse(12, 12, 6, 3, '#ffffff'); b.ellipse(17, 11, 5, 3.4, '#ffffff'); b.ellipse(36, 8, 6, 2.4, '#f4fbff'); for (const [x, h, c] of [[2, 10, 2], [9, 15, 3], [17, 8, 2], [24, 13, 3], [32, 17, 2], [39, 9, 3]]) { b.rect(x, 30 - h, 7, h, C.mix(X.azul[c], '#ffd8a0', 0.25)); for (let j = 32 - h; j < 29; j += 3) for (let i = x + 1; i < x + 6; i += 2) b.set(i, j, (i * j) % 3 ? '#fff0b0' : X.azul[1]); } b.rect(23, 1, 2, 30, X.inox[4]); b.rect(1, 15, 46, 1, X.inox[4]); for (const x of [4, 28]) for (let j = 0; j < 12; j++) luz(b, x + 10 - j, 3 + j, 3, 1, '#ffffff', 0.4); }),
    relogio: () => { const b = new Bmp(20, 20); b.ball(10, 10, 9.6, 9.6, X.madEsc); b.ellipse(10, 10, 8, 8, '#fffaf0'); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; b.set(10 + Math.cos(a) * 6.4, 10 + Math.sin(a) * 6.4, '#5a4a6a'); } b.line(10, 10, 10, 5, PAL.out); b.line(10, 10, 11, 4, PAL.out); b.set(10, 10, '#e23040'); return b; },
    extintor: () => { const b = new Bmp(12, 24); b.rect(3, 6, 7, 16, (x, y) => D.pick(X.verm, 0.9 - (x - 3) * 0.12, x, y)); b.ball(6.5, 6.5, 3.5, 3, X.verm); b.rect(5, 1, 3, 3, X.preto[2]); b.line(8, 2, 11, 5, X.preto[2]); b.line(11, 5, 11, 12, X.preto[3]); b.rect(4, 11, 5, 5, '#fff6de'); b.rect(5, 13, 3, 1, X.verm[1]); return b.outline('auto', { k: 0.8 }); },
    avisos: quadro(48, 30, X.mad, b => { b.rect(2, 2, 44, 26, (x, y) => D.pick(R('#8a5a30', '#a8743e', '#c89454'), 0.5 + (U.noise(x / 2, y / 2, 5) - 0.5), x, y)); for (const [x, y, w, h, c] of [[4, 4, 13, 10, '#fff6de'], [19, 5, 10, 13, '#ffe070'], [32, 3, 12, 9, '#a8e0ff'], [6, 16, 11, 10, '#ffb0c0'], [21, 20, 9, 7, '#ffffff'], [33, 14, 11, 13, '#fff6de']]) { b.rect(x + 1, y + 1, w, h, '#6a4420'); b.rect(x, y, w, h, c); for (let k = 3; k < h - 2; k += 2) b.rect(x + 2, y + k, w - 4 - (k % 4), 1, C.mix(c, '#3a2a4a', 0.5)); b.set(x + (w >> 1), y, '#e23040'); } }),
    chefeMes: quadro(38, 40, X.ouro, b => { b.rect(3, 3, 32, 25, (x, y) => D.pick(R('#3a0c14', '#6a1420', '#9a2430'), 0.8 - y * 0.02, x, y)); const p = KA.human.head(KA.look.catraca, { eyes: 'happy' }, { w: 30, h: 25, s: 1.25, ox: 15, oy: 13, yaw: -16 }); b.paste(p, 4, 3); b.rect(3, 29, 32, 8, '#fff6de'); b.text('Nº 1', 19, 30, '#8a1c28', { align: 'center' }); }),
    vapor: quadro(30, 20, X.inox, b => { for (let y = 3; y < 17; y += 3) { b.rect(3, y, 24, 2, X.preto[0]); b.rect(3, y + 2, 24, 1, X.inox[5]); } }),
    cano: () => { const b = new Bmp(64, 9); b.rect(0, 1, 64, 6, (x, y) => D.pick(X.cimento, 0.95 - y * 0.12, x, y)); for (const x of [8, 40]) { b.rect(x, 0, 5, 8, (i, j) => D.pick(X.inox, 0.9 - j * 0.1, i, j)); } b.rect(0, 7, 64, 1, X.preto[1]); return b; },
    zelo: quadro(60, 22, X.ouro, b => { b.rect(1, 1, 58, 20, '#ffe070'); b.text('CAIXA NÃO', 30, 3, '#4a2210', { align: 'center' }); b.text('ANDA SÓ', 30, 12, '#b02430', { align: 'center' }); }),
    alavanca: quadro(18, 22, X.inox, b => { b.rect(2, 2, 14, 18, X.ouro[3]); for (let k = -2; k < 5; k++) b.line(2 + k * 4, 19, 6 + k * 4, 15, X.preto[1]); b.rect(7, 5, 4, 8, X.preto[1]); }),
    termo: quadro(20, 26, X.inox, b => { b.rect(2, 2, 16, 22, X.preto[1]); b.text('-18', 10, 4, '#7adfff', { align: 'center' }); b.rect(9, 13, 2, 7, '#ffffff'); b.rect(9, 17, 2, 3, X.azul[3]); b.ball(10, 21, 2.4, 2.4, X.azul); }),
    casaco: quadro(62, 22, X.azul, b => { b.rect(1, 1, 60, 20, '#e8f8ff'); b.text('USE CASACO', 31, 3, '#1e3a84', { align: 'center' }); b.text('(tem 1 só)', 31, 12, '#5c6480', { align: 'center' }); }),
    facas: () => { const b = new Bmp(46, 24); b.rect(1, 2, 44, 4, (x, y) => D.pick(X.madEsc, 0.8 - y * 0.08, x, y)); [[6, 12], [13, 15], [21, 10], [28, 16], [36, 13]].forEach(([x, l], i) => { b.rect(x, 1, 3, 7, i % 2 ? X.preto[2] : X.verm[2]); b.poly([[x - 1, 8], [x + 4, 8], [x + 4, 8 + l * 0.6], [x + 1, 8 + l]], (u) => (u < x + 1 ? X.inox[6] : X.inox[4])); }); return b.outline('auto', { k: 0.75 }); },
    panelas: () => { const b = new Bmp(70, 30); b.rect(1, 1, 68, 3, (x, y) => D.pick(X.inox, 0.9 - y * 0.18, x, y)); [[10, 'cobre', 7], [27, 'inox', 6], [43, 'ferro', 8], [60, 'cobre', 5]].forEach(([x, m, r]) => { b.rect(x - 1, 4, 2, 9, X.preto[2]); b.ball(x, 13 + r, r, r, M[m].ramp); b.ring(x, 13 + r, r - 1, 1, M[m].ramp[2]); }); return b.outline('auto', { k: 0.75 }); },
    coifa: () => { const b = new Bmp(72, 40); b.poly([[24, 0], [48, 0], [48, 14], [70, 32], [2, 32], [24, 14]], (x, y) => D.pick(X.inox, 0.9 - Math.abs(x - 28) * 0.012 - (y > 14 ? (y - 14) * 0.008 : 0) + ((x * 2 + y) % 34 < 4 ? 0.12 : 0), x, y)); b.rect(1, 32, 70, 6, (x, y) => D.pick(X.inox, 0.66 - (y - 32) * 0.09, x, y)); b.rect(1, 32, 70, 1, X.inox[6]); b.rect(8, 35, 56, 2, '#ffd860'); return b.outline('auto', { k: 0.8 }); },
    luzQ: quadro(26, 30, X.aco, b => { b.rect(2, 2, 22, 26, (x, y) => D.pick(X.aco, 0.66 - y * 0.008, x, y)); b.rect(4, 4, 18, 7, X.ouro[3]); b.text('LUZ', 13, 4, X.preto[0], { align: 'center' }); for (const x of [6, 14]) { b.rect(x, 14, 6, 11, X.preto[0]); b.rect(x + 1, 15, 4, 5, X.verm[3]); b.rect(x + 1, 15, 4, 1, X.verm[4]); } }),
    dutoW: quadro(26, 22, X.inox, b => { b.rect(2, 2, 22, 18, X.preto[0]); for (let x = 4; x < 24; x += 4) { b.rect(x, 2, 1, 18, X.inox[4]); b.rect(x + 1, 2, 1, 18, X.inox[2]); } b.set(2, 2, X.inox[6]); b.set(23, 2, X.inox[6]); }),
    monta: quadro(36, 40, X.inox, b => { b.rect(2, 2, 32, 36, (x, y) => D.pick(X.inox, 0.8 - (x - 2) * 0.01 - (y % 9 === 0 ? 0.3 : y % 9 === 1 ? -0.14 : 0), x, y)); b.rect(17, 2, 2, 36, X.inox[1]); }),
    toalhas: () => { const b = new Bmp(40, 22); b.rect(1, 1, 38, 2, X.inox[5]); [[4, X.verm], [16, X.branco], [28, X.folha]].forEach(([x, r]) => b.rect(x, 3, 9, 16, (i, j) => (((i - x) >> 1) & 1 ? '#fff6de' : D.pick(r, 0.7 - (j - 3) * 0.012, i, j)))); return b.outline('auto', { k: 0.75 }); },
    prat: () => { const b = new Bmp(64, 24, 0, 0); b.rect(0, 18, 64, 3, (x, y) => D.pick(X.mad, 0.9 - (y - 18) * 0.2, x, y)); b.rect(0, 21, 64, 1, X.madEsc[0]); let x = 3; [['potes', 1], ['garrafas', 1], ['queijo', 0.7], ['potes', 1]].forEach(([n, k]) => { const s = k < 1 ? com(n).scale(k) : com(n); if (x + s.w < 63) { cola(b, s, x + s.ox, 19); x += s.w - 5; } }); return b.outline('auto', { k: 0.75 }); },
    luminaria: () => { const b = new Bmp(16, 20); b.rect(6, 8, 4, 9, X.ouro[2]); b.rect(6, 8, 1, 9, X.ouro[4]); b.poly([[3, 9], [13, 9], [11, 1], [5, 1]], (x, y) => D.pick(X.ouro, 1 - Math.abs(x - 8) * 0.06, x, y)); b.ball(8, 17, 3, 2, X.ouro); return b.outline('auto', { k: 0.8 }); },
    vipPlaca: quadro(70, 20, X.ouro, b => { b.rect(2, 2, 66, 16, X.roxo[1]); b.text('DESPENSA VIP', 35, 3, X.ouro[4], { align: 'center' }); b.text('RESERVADA', 35, 11, X.ouro[3], { align: 'center' }); }),
  };
  for (const k in DEC) def('d:' + k, DEC[k]);
  // porta vaivém de cozinha (32x48): 0 fechada .. 3 aberta
  const porta = (r, o = {}) => () => [0, 1, 2, 3].map(k => { const b = new Bmp(36, 50, 18, 50); b.rect(0, 0, 36, 50, (x, y) => D.pick(o.bat || X.inox, 0.66 - x * 0.006, x, y)); b.rect(0, 0, 36, 1, (o.bat || X.inox)[5]); b.rect(2, 3, 32, 47, X.preto[0]); if (k > 1) b.rect(4, 5, 28, 45, (x, y) => D.pick(o.dentro || R('#20141c', '#3a2430', '#5a3a3c'), (y - 5) / 60, x, y)); const lw = [16, 12, 8, 4][k]; for (const s of [0, 1]) { const x0 = s ? 34 - lw : 2; b.rect(x0, 3, lw, 47, (x, y) => D.pick(r, 0.74 - (x - x0) / lw * 0.22 - (y - 3) * 0.004, x, y)); b.rect(x0, 3, 1, 47, r[r.length - 1]); b.rect(x0 + lw - 1, 3, 1, 47, r[1]); if (lw > 6) { if (o.gelo) { b.rect(x0 + 3, 10, lw - 6, 12, r[4]); b.rect(s ? x0 + 1 : x0 + lw - 4, 26, 3, 9, X.inox[5]); } else { const cx = x0 + lw / 2; b.ellipse(cx, 15, lw * 0.32, 5.2, X.inox[2]); b.ellipse(cx, 15, lw * 0.24, 4, o.vidro || '#fff0b0'); b.rect(x0 + 2, 38, lw - 4, 8, X.inox[4]); b.rect(x0 + 2, 38, lw - 4, 1, X.inox[6]); } } } return b; });
  def('porta:corredor', porta(LAM)); def('porta:deposito', porta(X.gelo, { gelo: true, dentro: X.azul })); def('porta:fria', porta(X.inox, { vidro: '#ffe8a0' })); def('porta:cozinha', porta(X.inox)); def('porta:vip', porta(X.madEsc, { bat: X.ouro, vidro: '#ffe070' }));

  /* ---------------------------------------------------------
     10. CONSTRUTOR DE SALA: piso + paredes + sombras + enfeites → uma imagem só
         s = { w, h (blocos), tema, vazio: [[x,y,w,h]...] (áreas de chão), muro: [[...]...] (paredes por cima),
               dec: [[nome, x, y]...] em px, luz: [[x, y, rx, ry, cor, k]...], faixa: fn(b) pintura extra no chão }
         Devolve { bg, chao(tx, ty) }.  A face da parede ocupa os 3 blocos de cima do chão.
     --------------------------------------------------------- */
  F.grade = s => { const g = new Uint8Array(s.w * s.h); for (const [x, y, w, h] of s.vazio) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j * s.w + i] = 1; for (const [x, y, w, h] of s.muro || []) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j * s.w + i] = 0; return g; };
  F.constroi = s => {
    const T = 16, W = s.w, H = s.h, gr = F.grade(s), chao = (x, y) => x >= 0 && y >= 0 && x < W && y < H && gr[y * W + x] === 1, b = new Bmp(W * T, H * T), tp = TOPO[s.tema], pisoT = s.pisos || [[0, W, s.piso || s.tema]], par = s.paredes || [[0, W, s.tema]], px = b.px, bw = b.w;
    // chão: copia a textura linha a linha
    for (const [x0, x1, nome] of pisoT) { const t = get('piso:' + nome), tw = t.w, th = t.h; for (let y = 0; y < b.h; y++) { const ty = (y % th) * tw; let x = x0 * T; while (x < x1 * T) { const u = x % tw, n = Math.min(tw - u, x1 * T - x); px.set(t.px.subarray(ty + u, ty + u + n), y * bw + x); x += n; } } }
    if (s.faixa) s.faixa(b);
    // tampo das paredes
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (chao(x, y)) continue; let r = tp[0]; if (s.paredes) for (const [a, z, nome] of par) if (x >= a && x < z) r = TOPO[nome][0]; for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const X0 = x * T + i, Y0 = y * T + j; px[Y0 * bw + X0] = D.pick(r, 0.42 + (((X0 + Y0) >> 3) & 1 ? 0.1 : -0.04) + (U.hash2(X0 >> 1, Y0 >> 1, 5) - 0.5) * 0.12, X0, Y0, 0.6); } }
    // faces viradas para nós (3 blocos)
    for (const [a, z, nome] of par) { const t = get('parede:' + nome), fi = TOPO[nome]; for (let y = 0; y < H - 1; y++) for (let x = a; x < z; x++) if (!chao(x, y) && chao(x, y + 1)) { const yb = (y + 1) * T; for (let j = 0; j < 48; j++) { const Y0 = yb - 48 + j; if (Y0 < 0) continue; const u = (x * T) % t.w; px.set(t.px.subarray(j * t.w + u, j * t.w + u + T), Y0 * bw + x * T); } const yt = yb - 48; if (yt >= 3) { b.rect(x * T, yt - 3, T, 1, fi[2]); b.rect(x * T, yt - 2, T, 1, fi[1]); b.rect(x * T, yt - 1, T, 1, PAL.out); }
      // laterais da face quando a parede acaba (quina)
      if (chao(x - 1, y) && !chao(x - 1, y + 1) === false) for (let j = Math.max(0, yb - 48); j < yb; j++) if (chao(x - 1, Math.floor(j / T))) b.set(x * T, j, fi[1]); if (chao(x + 1, y)) for (let j = Math.max(0, yb - 48); j < yb; j++) if (chao(x + 1, Math.floor(j / T))) b.set(x * T + 15, j, PAL.out); } }
    // filetes: onde o tampo encontra o chão pelos lados e por baixo
    const face = (x, y) => !chao(x, y) && (chao(x, y + 1) || chao(x, y + 2) || chao(x, y + 3)), f1 = tp[1], f2 = tp[2];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (chao(x, y) || face(x, y)) continue; const X0 = x * T, Y0 = y * T; if (chao(x + 1, y) || face(x + 1, y)) { b.rect(X0 + 13, Y0, 1, T, f2); b.rect(X0 + 14, Y0, 1, T, f1); b.rect(X0 + 15, Y0, 1, T, PAL.out); } if (chao(x - 1, y) || face(x - 1, y)) { b.rect(X0, Y0, 1, T, PAL.out); b.rect(X0 + 1, Y0, 1, T, f1); b.rect(X0 + 2, Y0, 1, T, f2); } if (chao(x, y - 1)) { b.rect(X0, Y0, T, 1, PAL.out); b.rect(X0, Y0 + 1, T, 1, f1); b.rect(X0, Y0 + 2, T, 1, f2); } }
    // sombras: embaixo da parede de cima e à direita das paredes da esquerda (pontilhadas)
    const esc = (x, y, k) => { const i = y * bw + x; px[i] = C.mix(px[i], '#1c1030', k); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!chao(x, y)) continue; const X0 = x * T, Y0 = y * T; if (!chao(x, y - 1)) for (let j = 0; j < 12; j++) for (let i = 0; i < T; i++) { const t = 1 - j / 12; if (j < 3 || D.on(X0 + i, Y0 + j, t)) esc(X0 + i, Y0 + j, j < 3 ? 0.42 : 0.26); } if (!chao(x - 1, y)) for (let i = 0; i < 7; i++) for (let j = 0; j < T; j++) if (i < 2 || D.on(X0 + i, Y0 + j, 1 - i / 7)) esc(X0 + i, Y0 + j, 0.24); }
    // manchas de luz no chão (janelas, lâmpadas) e penumbra
    for (const [cx, cy, rx, ry, cor, k] of s.luz || []) for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(b.h, cy + ry); y++) for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(bw, cx + rx); x++) { if (!chao(x >> 4, y >> 4)) continue; const d = 1 - Math.hypot((x - cx) / rx, (y - cy) / ry); if (d <= 0) continue; const q = Math.min(1, d * 1.7); if (D.on(x, y, q)) px[y * bw + x] = C.mix(px[y * bw + x], cor, k * (0.5 + 0.5 * q)); }
    // luz de janela: paralelogramo inclinado
    for (const [x0, y0, w, h, k] of s.sol || []) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = Math.round(x0 + i + j * 0.55), y = y0 + j; if (x >= bw || !chao(x >> 4, y >> 4)) continue; if ((i > (w >> 1) - 2 && i < (w >> 1) + 2) || !D.on(x, y, 1.1 - j / h * 0.7)) continue; px[y * bw + x] = C.mix(px[y * bw + x], '#fff8d0', k || 0.4); }
    for (const [n, x, y, op] of s.dec || []) { const d = get('d:' + n); if (op !== 'liso') for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) if (d.get(i, j)) { const p = (y + j + 2) * bw + x + i + 2; if (px[p]) px[p] = C.mix(px[p], '#1c1030', 0.3); } b.paste(d, x, y); }
    b.opaque = true; return b;
  };

  /* ---------------------------------------------------------
     11. GENTE vista de cima (pitch 30). São 8 direções: 5 ângulos
         fotografados (0, 45, 90, 135, 180) e o resto espelhado.
         F.at[nome] = ator;  F.pose(ator, anim, tick, ang) => Bmp (e F.vira = espelhar?)
     --------------------------------------------------------- */
  const LK = KA.look, col = KA.human.col, AN = KA.anim;
  const novo = (base, o) => { const L = Object.assign({}, base, o); delete L._full; return L; };
  const touca = LK.neide.headFn, botao = mat(['#2a2038'], { flat: true, prio: 2.4, noLine: true });
  // dólmã: lenço colorido no pescoço e duas fileiras de botões
  const dolma = c => (m, L) => { const q = col(C.ramp(c, 5)), z = L.belly[2] + L.bellyZ; m.part(); const id = m.pid; m.limb(-3, L.shY + 1.7, 1.2, 3, L.shY + 1.7, 1.2, 3, 3, q, { id }); m.limb(0, L.shY + 1, L.torso[2] * 0.8, 1.8, L.shY - 2.8, L.torso[2] + 0.7, 1.7, 0.9, q, { id }); m.part(); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) m.ball(s * 2, L.bellyY + 3.2 - i * 2.7, z - 0.1 - Math.abs(i - 1) * 0.5, 0.62, botao); };
  const CALCA = ['#1a1c2c', '#2e3248', '#4a5070', '#6e769a'], BR = ['#7e88ac', '#b4bed8', '#e2e8f4', '#ffffff'];
  // coisas na mão (o eixo z local aponta para cima quando o braço está para a frente)
  const frigi = m => { m.part(); m.limb(0, -0.5, -1, 0, -0.5, 7, 0.9, 1, M.mad); m.part(); m.cyl(0, -0.5, 12.6, 5.4, 2.2, 'y', M.ferro, M.ferro, { seg: 18 }); };
  const rolo = m => { m.part(); m.limb(0, -0.8, -6.6, 0, -0.8, 6.6, 2.4, 2.4, M.mad); m.part(); for (const s of [-1, 1]) m.limb(0, -0.8, s * 8.4, 0, -0.8, s * 11, 1, 1.3, mat(X.madEsc, { dither: 0.4 }), { id: m.pid }); };
  const pranch = m => { m.part(); m.box(0, -1.4, 3.4, 8, 1, 10.5, M.mad); m.part(); m.box(0, -0.7, 3, 6.6, 0.5, 8.4, M.branco); m.part(); m.box(0, -0.6, 7.8, 3, 1, 1.4, M.inox); };
  const coxi = m => { m.part(); m.limb(0, -1.4, -0.6, 0, -1, 5, 3, 0.6, M.casca); };
  // capacete e colete do fiscal de estoque
  const capacete = (m, L) => { const Xk = L.head[0] / 8.6, a = col(X.ouro, { gloss: 0.4 }); m.part(); m.ball(0, 2.6 * Xk, -0.2, [9.4 * Xk, 7.8 * Xk, 9.4 * Xk], a, { paint: (x, y) => (y < 0.04 ? false : null) }); m.ball(0, 3 * Xk, 3.6 * Xk, [8.8 * Xk, 0.9, 8.6 * Xk], a, { id: m.pid }); m.part(); m.limb(0, 10.2 * Xk, -5 * Xk, 0, 10.2 * Xk, 5 * Xk, 1.3, 1.3, col(['#a85a08', '#e08a10', '#ffb030'], {})); };
  const colete = (m, L) => { const a = col(['#a83c08', '#e8660c', '#ff9a28', '#ffd070']), p = col(['#c8d0a0', '#f4ffb0', '#ffffff'], { amb: 0.2, prio: 1.4 }); m.part(); m.ball(0, L.bellyY + 0.2, L.bellyZ, [L.belly[0] * 1.05, L.belly[1] * 1.06, L.belly[2] * 1.05], a, { paint: (x, y, z) => (Math.abs(x) < 0.12 && z > 0 ? false : y > 0.1 && y < 0.34 ? p : null) }); m.ball(0, L.torsoY, 0, [L.torso[0] * 1.05, L.torso[1] * 1.02, L.torso[2] * 1.05], a, { id: m.pid, paint: (x, y, z) => (Math.abs(x) < 0.12 && z > 0 ? false : Math.abs(Math.abs(x) - 0.6) < 0.12 ? p : null) }); };
  // casacão com capuz de pelo (câmara fria: tem 1 só)
  const capuz = (m, L) => { const Xk = L.head[0] / 8.6, a = col(X.azul), p = col(X.creme, { dither: 1 }); m.part(); m.ball(0, 0.8 * Xk, -1.6 * Xk, [10 * Xk, 10 * Xk, 9.4 * Xk], a, { paint: (x, y, z) => (z > 0.34 ? false : null) }); m.part(); for (let i = 0; i < 14; i++) { const t = (i / 14) * U.TAU; m.ball(Math.cos(t) * 8.8 * Xk, 0.8 + Math.sin(t) * 8.8 * Xk, 2.2 * Xk, 2.1 * Xk, p, { id: m.pid }); } };
  const zp = col(['#c8d0e0', '#ffffff'], { prio: 1.6, noLine: true });
  const casacao = (m, L) => { m.part(); m.limb(0, L.shY, L.torso[2] + 0.2, 0, 0.6, L.belly[2] + L.bellyZ, 0.7, 0.7, zp); };
  const GENTE = {
    arlindo: novo(LK.colega(2), { skin: null, hair: 'side', hairFn: null, hairCol: '#2a1a14', brow: '#2a1a14', mustache: '#2a1a14', glasses: false, earring: null, skirt: 0, shirt: BR, sleeve: 2, pants: CALCA, torso: [7.6, 6.4, 6.4], belly: [8.8, 6.4, 8], shW: 7.2, armR: 2.7, headFn: touca, torsoFn: dolma('#e23040') }),
    juca: novo(LK.colega(2), { skin: ['#4a261a', '#74432c', '#a0663e', '#c88e5c', '#e8ba88'], hair: 'short', hairFn: null, hairCol: '#1c1c24', brow: null, mustache: null, glasses: false, earring: null, skirt: 0, shirt: BR, sleeve: 2, pants: ['#3a2a20', '#5e4632', '#86684a', '#ac8c68'], hipY: 12, thigh: 5.6, shin: 5.2, torso: [5.4, 6.8, 4.5], belly: [5.1, 5.4, 4.5], shW: 5.8, headFn: touca, torsoFn: dolma('#3464e0') }),
    dita: novo(LK.cida, { skin: LK.vera.skin, hairCol: '#c0602a', glasses: false, earring: '#f0c020', shirt: BR, sleeve: 2, pants: ['#0e3a30', '#1c5e4a', '#2f8a66', '#5cb88a'], skirt: 4, headFn: touca, torsoFn: dolma('#30b068') }),
    nivaldo: novo(LK.ademir, { shirt: ['#24304c', '#3a4e78', '#5a76a8', '#86a4d0', '#b8d0ec'], sleeve: 2, pants: ['#3a3020', '#5e5034', '#86744c', '#ae9a6c'], headFn: capacete, torsoFn: colete, glasses: '#2a2a34' }),
    osmar: novo(LK.colega(5), { skin: null, hair: 'short', hairFn: null, hairCol: '#5a3418', brow: '#5a3418', beard: true, beardCol: '#5a3418', glasses: false, earring: null, mustache: null, skirt: 0, shirt: X.azul, sleeve: 2, glove: '#e23040', pants: CALCA, torso: [7.6, 6.8, 6.6], belly: [8, 6.4, 7.4], shW: 7.4, armR: 3, foreR: 2.6, headFn: capuz, torsoFn: casacao }),
    neide: novo(LK.neide, {}),
    kinhu: LK.kinhu,
    // disfarce: dólmã, touca e um bigode que não convence ninguém
    disf: novo(LK.kinhu, { shirt: BR, sleeve: 2, torsoFn: dolma('#ffbf30'), headFn: (m, L, f, q) => { touca(m, L, f, q); const Xk = L.head[0] / 8.6, b = col(['#0c0c14', '#24202c', '#403a4a']); m.part(); for (const s of [-1, 1]) m.limb(0, -2 * Xk, 9.8 * Xk, s * 5.8 * Xk, -1 * Xk, 8 * Xk, 1.7 * Xk, 0.6 * Xk, b, { id: m.pid }); } }),
  };
  const sn = Math.sin, TAU = U.TAU, bravo = { mouth: 'grit', eyes: 'angry', brow: -1 };
  // animações próprias da fase
  const AC = {
    para: { n: 2, fps: 2.2, fn: t => ({ y: t ? -0.4 : 0, aR: [4, 13 + t * 4, 16], aL: [4, 13 + t * 4, 16], lR: [2, 5, 4], lL: [2, 5, 4], head: [0, t * 3, 0] }) },
    anda: { n: 6, fps: 8, fn: t => AN.walk.fn(t) },
    olha: { n: 1, fn: () => ({ lean: 9, aR: [120, 8, 116], aL: [-14, 34, 92], lR: [10, 6, 8], lL: [-8, 6, 8], head: [0, 3, 0], face: { eyes: 'wide', mouth: 'o', brow: 0.5 } }) },
    susto: { n: 1, fn: () => ({ y: 2, lean: -8, aR: [50, 104, 26], aL: [50, 104, 26], lR: [22, 14, 34], lL: [8, 14, 34], face: { mouth: 'scream', eyes: 'wide', brow: 0.8 } }) },
    corre: { n: 6, fps: 14, fn: t => { const p = AN.run.fn(t); p.aR = [146 + 8 * sn(t * TAU), 12, 26]; p.face = bravo; p.arma = 1; return p; } },
    golpe: { n: 3, fps: 9, fn: t => (t < 0.3 ? { lean: -12, twist: 24, aR: [176, 14, 30], aL: [30, 40, 60], lR: [-14, 6, 10], lL: [26, 6, 20], face: bravo, arma: 1 } : t < 0.6 ? { lean: 16, twist: -8, aR: [96, 6, 10], aL: [-10, 40, 60], lR: [20, 6, 20], lL: [-10, 6, 10], face: { mouth: 'scream', eyes: 'angry', brow: -1 }, arma: 1 } : { lean: 26, twist: -18, aR: [48, 2, 6], aL: [-20, 40, 60], lR: [26, 6, 26], lL: [-14, 6, 10], face: bravo, arma: 1 }) },
    tonto: { n: 2, fps: 4, fn: t => ({ y: -0.6, side: t ? 9 : -9, aR: [20, 30, 20], aL: [20, 30, 20], lR: [4, 9, 12], lL: [4, 9, 12], head: [0, 6, t ? -14 : 14], face: { mouth: 'o', eyes: 'x' } }) },
    come: { n: 2, fps: 4, fn: t => ({ y: 0, lean: 6, aR: [66 + t * 26, 0, 112], aL: [10, 12, 80], lR: [2, 5, 4], lL: [2, 5, 4], head: [0, 6 - t * 8, 0], face: { eyes: 'happy', mouth: t ? 'open' : 'smile' }, propR: coxi }) },
    ri: { n: 2, fps: 6, fn: t => ({ y: t * 0.9, lean: -8, aR: [26, 26, 104], aL: [26, 26, 104], lR: [2, 8, 6], lL: [2, 8, 6], head: [0, -10, t ? 6 : -4], face: { mouth: 'open', eyes: 'happy' } }) },
    joga: { n: 3, fps: 10, fn: t => (t < 0.3 ? { lean: -14, twist: 36, aR: [184, 20, 30], aL: [60, 20, 20], lR: [-18, 6, 14], lL: [30, 6, 26], face: bravo, arma: 1 } : { lean: 24, twist: -30, aR: [t < 0.6 ? 110 : 40, 4, 8], aL: [-20, 30, 50], lR: [24, 6, 24], lL: [-16, 6, 10], face: { mouth: 'scream', eyes: 'angry', brow: -1 } }) },
    // do Kinhu
    assobio: { n: 1, fn: () => ({ lean: -4, aR: [70, -6, 128], aL: [10, 22, 40], lR: [2, 6, 4], lL: [2, 6, 4], head: [0, -8, 0], face: { mouth: 'o', eyes: 'happy' } }) },
    frio: { n: 2, fps: 14, fn: t => ({ y: -0.8, lean: 14, side: t ? 2 : -2, aR: [62, -16, 118], aL: [62, -16, 118], lR: [10, 1, 22], lL: [10, 1, 22], head: [0, 4, t ? 3 : -3], face: { mouth: 'grit', eyes: 'closed', brow: 0.8 } }) },
    pega: { n: 1, fn: () => ({ lean: 14, aR: [108, 2, 8], aL: [108, 2, 8], lR: [10, 5, 14], lL: [-8, 5, 8], head: [0, -6, 0], face: { mouth: 'grin', eyes: 'wide' } }) },
    levanta: { n: 2, fps: 3, fn: t => ({ y: t * 0.4, aR: [172, 10, 4], aL: [172, 10, 4], armK: 1.35, lR: [2, 7, 4], lL: [2, 7, 4], head: [0, -12, 0], face: { mouth: 'grin', eyes: 'happy' } }) },
    empurra: { n: 4, fps: 8, fn: t => AN.push.fn(t) },
    torre: { n: 6, fps: 15, fn: t => { const p = AN.run.fn(t); p.aR = [168, 16, 12]; p.aL = [168, 16, 12]; p.armK = 1.3; p.lean = 6; p.twist = 0; p.face = { mouth: 'grit', eyes: 'wide', brow: 0.5 }; return p; } },
    // mãos nos joelhos, sem fôlego
    cansa: { n: 2, fps: 3.4, fn: t => ({ y: -1.8 - t * 0.6, lean: 30 + t * 8, aR: [30, 16, 6], aL: [30, 16, 6], lR: [16, 12, 30], lL: [16, 12, 30], head: [0, 8 - t * 12, 0], face: { mouth: t ? 'open' : 'o', eyes: 'closed', brow: 0.8 } }) },
    medo: { n: 2, fps: 12, fn: t => ({ y: -1.4, lean: -10, side: t ? 2 : -2, aR: [86, 14, 96], aL: [86, 14, 96], lR: [18, 2, 34], lL: [18, 2, 34], head: [0, -2, t ? 4 : -4], face: { mouth: 'scream', eyes: 'wide', brow: 0.9 } }) },
  };
  const ARMA = { neide: rolo }, mkAt = (n, o) => KA.actor(GENTE[n], Object.assign({ s: 0.9, w: 46, h: 60, pitch: 30, ss: 2, oy: 48, anims: AC, mod(p) { if (p.arma) { p.propR = ARMA[n] || frigi; delete p.arma; } else if (n === 'neide' && !p.propR) p.propR = rolo; else if (n === 'nivaldo' && !p.propR) { p.propL = pranch; p.aL = [24, 4, 74]; } } }, o));
  F.at = { arlindo: mkAt('arlindo', { w: 52 }), juca: mkAt('juca', { h: 66, oy: 54 }), dita: mkAt('dita'), nivaldo: mkAt('nivaldo', { w: 48 }), osmar: mkAt('osmar', { w: 52 }), neide: mkAt('neide', { s: 1.0, w: 62, h: 72, oy: 56 }), kinhu: mkAt('kinhu', { w: 44, h: 52, oy: 44 }), disf: mkAt('disf', { w: 44, h: 60, oy: 48 }) };
  // ângulo do mundo (0 = direita, 90 = para baixo, em radianos) → ângulo da foto + espelho
  F.vira = false;
  F.foto5 = ang => { let y = U.mod(90 - Math.round(ang / (Math.PI / 4)) * 45, 360); F.vira = y > 180; return F.vira ? 360 - y : y; };
  F.pose = (at, an, tick, ang) => { const y = F.foto5(ang), a = AC[an] || AN[an]; return at.get(an, a.n > 1 ? ((tick * (a.fps || 8)) / 60 / a.n) % 1 : 0, y); };
  // quadro escolhido na mão (t de 0 a 1)
  F.poseT = (at, an, t, ang) => at.get(an, t, F.foto5(ang));
  const Y5 = [0, 45, 90, 135, 180];
  // poses que só aparecem na confusão: a cena desenha uma por vez, no tempo livre, para o primeiro susto não engasgar
  F.resto = (quem = []) => quem.flatMap(n => (n === 'kinhu' ? [['assobio', 'pega'], ['hurt', 'tonto', 'medo']] : n === 'neide' ? [['corre', 'golpe', 'olha', 'joga', 'cansa'], ['susto', 'tonto', 'ri']] : [['corre', 'golpe', 'olha', 'cansa'], ['susto', 'tonto']]).flatMap((L, i) => F.at[n].tasks(L, i ? [0] : Y5)));
  F.gente = (quem = []) => quem.flatMap(n => F.at[n].tasks(n === 'kinhu' ? ['sneak', 'run', 'para'] : ['anda', 'para'], Y5)); // o resto nasce na hora (cerca de 1 ms cada)

  /* ---------------------------------------------------------
     12. MIUDEZAS: olhos no escuro, garrafa térmica, vapor, neblina, estrelas
     --------------------------------------------------------- */
  def('olhos', () => { const f = q => { const b = new Bmp(17, 8, 8, 4); b.roundRect(0, 0, 17, 8, 3, X.preto[0]); if (q === 2) { b.rect(3, 4, 4, 1, '#ffffff'); b.rect(10, 4, 4, 1, '#ffffff'); } else for (const x of [3, 10]) { b.rect(x, 2, 4, 4, '#ffffff'); b.rect(x + (q ? 2 : 1), 3, 2, 2, PAL.out); } return b; }; return [f(0), f(1), f(2)]; });
  // a MESMA garrafa da cena antes da fase 5 ('obj:termica', em cuts-arte.js): vermelha, duas listras creme, tampa de metal, alça preta quadrada. mudou lá, muda aqui
  const termica = s => () => KA.photo(m => { const v = mat(['#6a1016', '#b01e24', '#e84038', '#ff8a6a'], { gloss: 0.35 }), li = mat(['#f0d8a0', '#fff4d0'], { noLine: true, prio: 1.2 }), mt = mat(PAL.metal, { gloss: 0.4 }), al = mat(['#12121c', '#222232', '#3a3a50', '#5a5a74'], { gloss: 0.2 }); m.limb(0, 3, 0, 0, 20, 0, 4.6, 4.6, v, { paint: h => (Math.abs(h - 0.35) < 0.05 || Math.abs(h - 0.62) < 0.05 ? li : null) }); m.part(); m.limb(0, 23, 0, 0, 25.4, 0, 3.4, 3.2, mt); m.part(); m.limb(0, 26.4, 0, 0, 29.4, 0, 4.2, 3.9, mt); m.part(); for (const [a, b, c, d] of [[4.4, 7, 8.4, 9], [8.4, 9, 8.4, 16], [8.4, 16, 4.4, 18]]) m.limb(a, b, 0, c, d, 0, 1, 1, al, { id: m.pid }); }, { w: Math.round(28 * s), h: Math.round(40 * s), s, pitch: 6, yaw: -14, oy: Math.round(36 * s) });
  def('termica', termica(1)); def('termicaG', termica(2.2)); def('termicaI', () => termica(0.36)().trim());
  // bolas de vapor (3 tamanhos) já pontilhadas; a cena desenha com alpha
  def('vapor', () => [18, 26, 36].map((r, k) => { const b = new Bmp(r * 2, r * 2, r, r), c = R('#a8b8d4', '#ccd8ea', '#e8f0fa', '#ffffff'); return b.rect(0, 0, r * 2, r * 2, (x, y) => { const dx = (x + 0.5 - r) / r, dy = (y + 0.5 - r) / r, d = Math.hypot(dx, dy), n = U.fbm(x / 7 + k * 9, y / 7, 3, 5) - 0.5, e = 1 - d + n * 0.7; return e > 0.12 && (e > 0.42 || D.on(x, y, (e - 0.12) * 3.2)) ? D.pick(c, 0.7 - dy * 0.35 + n * 0.8 - dx * 0.2, x, y, 0.8) : null; }); }));
  // neblina rasteira: faixa que emenda (256 x 96)
  def('nevoa', () => { const b = new Bmp(256, 96); return b.rect(0, 0, 256, 96, (x, y) => { const n = U.fbm(x / 32, y / 14, 4, 31, 8) - 0.5 + (1 - Math.abs(y - 48) / 48) * 0.35 - 0.2; return n > 0 && D.on(x, y, n * 4.2) ? (n > 0.16 ? '#ffffff' : '#e4f4ff') : null; }); });
  def('estrela', () => { const b = new Bmp(9, 9, 4, 4); b.poly([[4.5, 0], [5.8, 3.2], [9, 3.4], [6.6, 5.6], [7.4, 9], [4.5, 7.1], [1.6, 9], [2.4, 5.6], [0, 3.4], [3.2, 3.2]], X.ouro[4]); return b.outline ? b : b; });
  // boneco de gelo: o cozinheiro que esqueceu o casaco (congelado desde 2019)
  def('gelado', () => geada(KA.human.sprite(GENTE.juca, AC.susto.fn(0), { w: 50, h: 66, s: 0.9, ss: 2, pitch: 30, yaw: 20, oy: 54 }).tint('#8cd0ff', 0.55), 0.6, 3));

  /* ---------------------------------------------------------
     13. PLANTA DA EMPRESA (512 x 512) para a abertura em Mode 7
     --------------------------------------------------------- */
  def('planta', () => {
    const b = new Bmp(512, 512), az = R('#0a1c4c', '#10286a', '#183688', '#2448a4'), L1 = C.of('#bfe0ff'), L2 = C.of('#5a86d8');
    b.rect(0, 0, 512, 512, (x, y) => (x % 32 === 0 || y % 32 === 0 ? az[3] : x % 8 === 0 || y % 8 === 0 ? az[2] : az[1]));
    const sala = (x, y, w, h, nome, o = {}) => { b.rect(x, y, w, h, (i, j) => (o.cor && ((i + j) & 3) < 2 ? o.cor : o.fundo || (i % 8 === 0 || j % 8 === 0 ? az[2] : az[1]))); b.frame(x, y, w, h, L1); b.frame(x + 1, y + 1, w - 2, h - 2, L1); b.frame(x + 2, y + 2, w - 4, h - 4, L2); if (nome) KA.font.wrap(nome, w - 8).forEach((s, i, a) => b.text(s, x + (w >> 1), y + (h >> 1) - a.length * 5 + i * 10 + (o.dy || 0), o.txt || '#ffffff', { align: 'center' })); };
    const porta = (x, y, v) => (v ? b.rect(x, y, 4, 18, az[1]) : b.rect(x, y, 18, 4, az[1]));
    b.frame(20, 20, 472, 472, L1); b.frame(22, 22, 468, 468, L1); b.frame(17, 17, 478, 478, L2);
    sala(24, 24, 128, 92, 'DIRETORIA (NÃO ENTRE)', { cor: '#1c3a94' }); sala(152, 24, 96, 92, 'SALA DE REUNIÃO 1'); sala(248, 24, 96, 92, 'SALA DE REUNIÃO 2'); sala(344, 24, 144, 92, 'SALA DE REUNIÃO SOBRE REUNIÕES');
    sala(24, 148, 100, 96, 'RH (SORRIA)'); sala(124, 148, 84, 96, 'TI (REINICIE)'); sala(24, 244, 100, 84, 'BANHEIRO (FILA)'); sala(124, 244, 84, 84, 'ELEVADOR: QUEBRADO', { cor: '#4a1a5a' });
    sala(24, 360, 184, 128, 'GARAGEM', { dy: -18 }); for (let i = 0; i < 6; i++) { b.rect(40 + i * 28, 436, 2, 44, L1); if (i < 5) b.roundRect(46 + i * 28, 442, 18, 34, 5, i === 3 ? '#ffbf30' : L2); }
    const co = '#5a2c1c', cz = '#8a3a1a';
    sala(240, 148, 248, 76, 'REFEITÓRIO', { cor: co, dy: -14 }); for (let i = 0; i < 5; i++) { b.roundRect(262 + i * 44, 192, 24, 14, 3, L2); for (const x of [258, 288]) b.rect(x + i * 44, 196, 3, 6, L1); }
    sala(240, 256, 96, 84, 'DEPÓSITO', { cor: '#4a3a24' }); sala(240, 340, 96, 72, 'CÂMARA FRIA', { cor: '#1c62a4' }); sala(336, 256, 152, 156, '', { cor: cz }); b.text('COZINHA', 412, 318, '#ffe49a', { align: 'center', scale: 2 }); sala(336, 412, 152, 76, 'DESPENSA VIP', { cor: '#5a4a10', txt: '#ffe070' }); sala(240, 412, 96, 76, 'LIXO (PROJETOS)');
    for (const [x, y] of [[352, 268], [392, 268], [432, 268], [360, 372], [404, 372], [448, 372]]) { b.roundRect(x, y, 26, 16, 2, L2); b.frame(x + 2, y + 2, 22, 12, L1); }
    for (const [x, y, v] of [[80, 114], [190, 114], [290, 114], [410, 114], [80, 146], [160, 146], [122, 270, 1], [350, 146], [480, 380, 1], [280, 254], [334, 300, 1], [280, 338], [334, 372, 1], [410, 410], [90, 358]]) porta(x, y, v);
    // tapete vermelho pontilhado: a rota do plano
    const ro = [[226, 132], [226, 240], [288, 240], [288, 300], [288, 376], [336, 376], [412, 346], [412, 446]]; for (let i = 0; i + 1 < ro.length; i++) { const [x0, y0] = ro[i], [x1, y1] = ro[i + 1], n = Math.hypot(x1 - x0, y1 - y0) / 9; for (let q = 0; q < n; q++) { const t = q / n; b.rect(x0 + (x1 - x0) * t - 2, y0 + (y1 - y0) * t - 2, 5, 5, '#20141c'); b.rect(x0 + (x1 - x0) * t - 1, y0 + (y1 - y0) * t - 1, 4, 4, '#ff5a48'); } }
    b.text('TRAMPO S.A. - PLANTA BAIXA', 116, 340, L1, { align: 'center' }); b.text('ESCALA: 1 PARA MUITO', 412, 494, L2, { align: 'center' });
    // manchas de café e fita adesiva: a Bia não achou papel melhor
    b.paint((x, y, c) => { const d = Math.hypot(x - 178, y - 196), e = Math.hypot(x - 452, y - 90); return Math.abs(d - 30 - Math.sin(x * 0.1)) < 1.6 || Math.abs(e - 22) < 1.3 ? C.mix(c, '#7a4a20', 0.55) : undefined; });
    b.opaque = true; return b;
  });

  /* ---------------------------------------------------------
     14. FIGURINHAS DO ÁLBUM
     --------------------------------------------------------- */
  KA.phases[3].figs = [{ nome: 'CAIXA QUE ANDA', desc: 'Frete grátis: ela mesma se entrega.' }, { nome: 'PINGUIM CLANDESTINO', desc: 'Setor: geladeira. Cargo: ninguém sabe.' }, { nome: 'PUDIM VIP', desc: 'Treme mais que estagiário em reunião.' }];
  const fig = (i, cores, fn) => KA.art.def('fig:3:' + i, () => { const b = new Bmp(56, 64); b.gradV(0, 0, 56, 64, cores, { steps: 10 }); const c = C.light(cores[1], 0.35); for (let q = 0; q < 12; q++) { const a = (q / 12) * U.TAU, e = a + 0.26; b.poly([[28, 36], [28 + Math.cos(a) * 60, 36 + Math.sin(a) * 60], [28 + Math.cos(e) * 60, 36 + Math.sin(e) * 60]], (x, y) => (D.on(x, y, 0.45) ? c : 0)); } fn(b); return b; });
  fig(0, ['#ffe49a', '#e89a3a', '#8a3a1a'], b => { b.ellipse(28, 55, 20, 5, '#7a3014'); const q = get('caixaK')[2].scale(1.5); b.paste(q, 28 - q.ox, 57 - q.oy); });
  fig(1, ['#e8fbff', '#6ab8f0', '#1c4a9a'], b => { b.ellipse(28, 54, 19, 5, '#3a78c0'); const q = KA.photo(pinguim({ asa: 40 }), { w: 52, h: 58, s: 1.75, pitch: 14, yaw: -16, oy: 50 }); b.paste(q, 28 - q.ox, 55 - q.oy); });
  fig(2, ['#ffd0f0', '#a04ab8', '#3a1058'], b => { b.ellipse(28, 54, 22, 5, '#2a0c44'); const q = pudim(1.85)(); b.paste(q, 28 - q.ox, 50 - q.oy); for (const [x, y] of [[8, 14], [47, 10], [44, 26], [12, 30]]) { b.line(x - 3, y, x + 3, y, '#fff6c0'); b.line(x, y - 3, x, y + 3, '#fff6c0'); } });

  /* ---------------------------------------------------------
     15. RAIO-X do depósito, Kinhu picolé, borda de geada
     --------------------------------------------------------- */
  // esqueleto agachado dentro da caixa (2 quadros: ele rebola)
  def('raiox', () => [0, 1].map(q => {
    const b = new Bmp(48, 40), v = ['#04202c', '#0a3a48', '#2a8a9a', '#8af4ff', '#eaffff'], d = q ? 1 : -1; b.rect(0, 0, 48, 40, (x, y) => (y % 3 === 0 ? v[1] : v[0])); b.frame(6, 3, 36, 34, v[2]); b.line(6, 10, 42, 10, v[1]);
    const o = (x0, y0, x1, y1) => { b.line(x0, y0, x1, y1, v[3]); b.line(x0, y0 + 1, x1, y1 + 1, v[2]); b.rect(x0 - 1, y0 - 1, 3, 3, v[4]); b.rect(x1 - 1, y1 - 1, 3, 3, v[4]); };
    b.ellipse(24 + d, 12, 6, 5.4, v[3]); b.rect(21 + d, 15, 7, 4, v[3]); b.rect(20 + d, 11, 3, 3, v[0]); b.rect(25 + d, 11, 3, 3, v[0]); b.rect(23 + d, 14, 2, 1, v[0]); for (let i = 0; i < 3; i++) b.rect(22 + d + i * 2, 17, 1, 2, v[0]);
    b.rect(23, 19, 2, 11, v[4]); for (let i = 0; i < 4; i++) { b.line(17 + i, 20 + i * 2, 23, 21 + i * 2, v[3]); b.line(31 - i, 20 + i * 2, 25, 21 + i * 2, v[3]); } o(17, 20, 12, 25 + d); o(12, 25 + d, 17, 30); o(31, 20, 36, 25 - d); o(36, 25 - d, 31, 30); o(22, 30, 15, 31); o(15, 31, 18, 35); o(26, 30, 33, 31); o(33, 31, 30, 35);
    b.ellipse(24, 27, 3, 2.4, '#ffd060'); return b; }));
  def('picole', () => { const s = F.at.kinhu.get('medo', 0, 0).tint('#8cd0ff', 0.6), b = new Bmp(46, 56, 23, 50), g = X.gelo; b.roundRect(3, 2, 40, 50, 7, (x, y) => D.pick(g, 0.78 - (x - 3) * 0.008 - (y - 2) * 0.006 + ((x + y) % 17 < 3 ? 0.22 : 0), x, y)); b.paste(s, 23 - s.ox, 48 - s.oy, { alpha: 0.92 }); b.rect(8, 6, 3, 26, '#ffffff'); b.rect(12, 6, 2, 12, '#ffffff'); return b.outline('auto', { k: 0.8 }); });
  // cristais nas bordas da tela: lista de pixels com o "quanto de frio" que cada um pede
  def('borda', () => { const L = []; for (let y = 32; y < 216; y++) for (let x = 0; x < 384; x++) { const d = Math.min(x, 383 - x, 215 - y, y - 22); if (d > 66) continue; const n = U.fbm(x / 13, y / 13, 3, 77), r = Math.abs(Math.sin((x + y) * 0.09 + n * 9)); const q = d / 74 + (n - 0.5) * 0.9 + r * 0.12 + 0.16; if (q < 0.72) L.push([y * 384 + x, q, n + r * 0.3]); } return { i: Int32Array.from(L, q => q[0]), q: Float32Array.from(L, q => q[1]), c: Uint32Array.from(L, q => C.of(q[2] > 0.72 ? '#ffffff' : q[2] > 0.56 ? '#d8f4ff' : '#a4dcfa')) }; });

  /* ---------------------------------------------------------
     16. FUGA: trechos que emendam (512 x 224), rolo industrial, portão de enrolar
     --------------------------------------------------------- */
  // móvel encostado na parede, já com sombra (mob: [[nome, x], ...]; a frente fica em y = 98)
  const encosta = (b, L) => { for (const [n, x] of L) { const q = get('m:' + n), v = MV[n], cen = q.ox > 5; for (let j = 92; j < 102; j++) for (let i = x + 2; i < x + v.w + 6; i++) if ((j >= 98 || i >= x + v.w) && D.on(i, j, 0.9 - Math.max(0, j - 98) * 0.2)) { const c = b.get(i, j); if (c) b.px[j * b.w + i] = C.mix(c, '#1a0c28', 0.42); } b.paste(q, x + (cen ? v.w >> 1 : 0) - q.ox, (cen ? 99 - (v.d >> 1) : 98) - q.oy); } };
  const trechoF = (id, tema, dec, o = {}) => def('fuga:' + id, () => { const b = F.constroi(Object.assign({ w: 34, h: 14, tema, vazio: [[0, 5, 34, 8]], dec: dec.map(d => [d[0], d[1] + 16, d[2]]) }, o)).crop(16, 0, 512, 224); encosta(b, o.mob || []); // soleira de metal onde um trecho encontra o outro
    b.rect(0, 80, 7, 128, (x, y) => D.pick(X.aco, 0.8 - x * 0.09 + ((y >> 2) & 1 ? 0.06 : 0), x, y)); b.rect(0, 28, 7, 52, (x, y) => D.pick(X.aco, 0.9 - x * 0.1, x, y)); b.rect(7, 28, 1, 180, PAL.out); b.opaque = true; return b; });
  trechoF('vip', 'vip', [['luminaria', 60, 44], ['chefeMes', 130, 38], ['luminaria', 220, 44], ['luminaria', 420, 44]], { mob: [['vipVinho', 276], ['vipDoce', 340], ['vipBau', 180], ['vipQueijo', 444]], luz: [[90, 120, 70, 40, '#ffc860', 0.3], [250, 120, 70, 40, '#ffc860', 0.3], [450, 120, 70, 40, '#ffc860', 0.3]] });
  trechoF('cozinha', 'cozinha', [['coifa', 40, 32], ['panelas', 126, 38], ['luzQ', 262, 40], ['toalhas', 300, 42], ['facas', 440, 40]], { mob: [['fogaoA', 44], ['geladeira', 208], ['bancB', 356], ['barril', 486]] });
  trechoF('cozinha2', 'cozinha', [['relogio', 30, 38], ['coifa', 140, 32], ['coifa', 212, 32], ['monta', 300, 40], ['alavanca', 342, 48], ['prat', 424, 42], ['extintor', 492, 46]], { mob: [['forno', 68], ['fogaoB', 144], ['fogaoC', 216], ['pia', 368]] });
  trechoF('deposito', 'deposito', [['zelo', 162, 44], ['avisos', 292, 36], ['extintor', 376, 46], ['chefeMes', 404, 36]], { mob: [['estA', 18], ['estB', 82], ['pilha', 236], ['barril', 350], ['palete', 456]] });
  trechoF('fria', 'fria', [['termo', 36, 40], ['dutoW', 74, 42], ['casaco', 244, 44], ['dutoW', 322, 42], ['cano', 436, 40]], { mob: [['estGelo', 116], ['estGelo2', 180], ['freezer', 366]] });
  trechoF('corredor', 'corredor', [['janela', 30, 36], ['avisos', 112, 38], ['regra', 178, 44], ['janela', 278, 36], ['extintor', 360, 46], ['meta', 384, 38]], { mob: [['vasoA', 88], ['banco', 200], ['bebedouro', 336], ['armario', 444], ['vasoB', 482]], sol: [[56, 84, 44, 74], [326, 84, 44, 74]] });
  trechoF('corredor2', 'corredor', [['cardapio', 30, 33], ['janela', 130, 36], ['toalhas', 196, 42], ['relogio', 252, 38], ['janela', 284, 36], ['refeitorio', 420, 42]], { mob: [['vasoB', 106], ['lixeira', 210], ['estufa', 346], ['vasoA', 488]], sol: [[156, 84, 44, 74], [310, 84, 44, 74]] });
  def('fuga:saida', () => { const b = F.constroi({ w: 33, h: 14, tema: 'corredor', vazio: [[0, 5, 29, 8]], dec: [['regra', 66, 44], ['janela', 166, 36], ['toalhas', 236, 42], ['extintor', 446, 46]], sol: [[192, 84, 44, 74]], luz: [[406, 110, 70, 50, '#fff0b0', 0.35]] }).crop(16, 0, 512, 224); encosta(b, [['vasoB', 150], ['vasoA', 222]]); b.rect(0, 80, 7, 128, (x, y) => D.pick(X.aco, 0.8 - x * 0.09, x, y)); b.rect(7, 28, 1, 180, PAL.out); b.rect(268, 42, 70, 16, PAL.out); b.rect(269, 43, 68, 14, (x, y) => D.pick(X.verde, 0.8 - (y - 43) * 0.02, x, y)); b.text('SAÍDA  ►', 303, 46, '#ffffff', { align: 'center' }); b.opaque = true; return b; });
  // portão largo de enrolar: moldura + lâminas (a cena desce a chapa)
  def('portao', () => { const b = new Bmp(84, 58, 42, 58); b.rect(0, 0, 84, 58, (x, y) => D.pick(X.verm, 0.7 - x * 0.002, x, y)); b.rect(0, 0, 84, 58, (x, y) => (x < 5 || x > 78 || y < 7 ? (((x + y) >> 3) & 1 ? X.ouro[3] : X.preto[1]) : PAL.out)); b.rect(6, 8, 72, 50, (x, y) => D.pick(R('#5a90d8', '#8ac0f0', '#c0e4ff', '#f4fcff'), 0.3 + (y - 8) * 0.014, x, y)); b.rect(6, 40, 72, 18, (x, y) => D.pick(X.verde, 0.5 + (y - 40) * 0.02, x, y)); return b; });
  def('chapaP', () => { const b = new Bmp(72, 50); return b.rect(0, 0, 72, 50, (x, y) => (y > 46 ? D.pick(X.ouro, 0.8, x, y) : D.pick(X.aco, 0.86 - (y % 6) * 0.13 - x * 0.002, x, y))); });
  // rolo industrial em fatias de 8 px (4 fases do giro); a fatia de cima e a de baixo têm os cabos
  def('roloG', () => [0, 1, 2, 3].map(q => { const b = new Bmp(26, 128, 13, 0); b.rect(4, 6, 18, 116, (x, y) => { const u = (x - 4) / 17, z = Math.sin(u * Math.PI), n = U.fbm(((u * 2 + q * 0.5) % 2) * 6, y / 26, 3, 8); return D.pick(X.mad, 0.25 + z * 0.62 - u * 0.24 + (n - 0.5) * 0.7, x, y); }); b.rect(10, 0, 6, 6, (x) => D.pick(X.madEsc, 1 - (x - 10) * 0.14, x, 1)); b.rect(10, 122, 6, 6, (x) => D.pick(X.madEsc, 1 - (x - 10) * 0.14, x, 1)); b.outline('auto', { k: 0.8 }); return Array.from({ length: 16 }, (_, i) => { const s = b.crop(0, i * 8, 26, 8); s.ox = 13; s.oy = 8; return s; }); }));
  // comidas da torre: aparadas e centradas pela base
  F.TORRE = ['frango', 'bolo', 'queijo', 'abacaxi', 'melancia', 'pao', 'bananas', 'presunto', 'alface', 'ovos', 'linguica', 'panVerm'];
  def('torreI', () => { const o = {}; for (const n of F.TORRE) { const b = com(n).clone().trim(); b.ox = b.w >> 1; b.oy = b.h; o[n] = b; } const c = KA.item.get('coxinha').scale(0.9).trim(); c.ox = c.w >> 1; c.oy = c.h; o.cox = c; const p = get('pudim').clone().trim(); p.ox = p.w >> 1; p.oy = p.h; o.pudim = p; return o; });
})(typeof window !== 'undefined' ? window : globalThis);
