'use strict';
/* =========================================================
   FASE 5 — SONO PÓS-ALMOÇO: toda a ARTE da fase.
   Primeira pessoa (raycaster): paredes, pisos e tetos são
   texturas de 64x64 pintadas à mão com rampas e pontilhado;
   gente, móveis e bichos são modelos 3D "fotografados".

   1. ferramentas            5. panoramas (cidade e sonho)
   2. texturas do 7º andar   6. gente (zumbis e acordados)
   3. texturas do 8º andar   7. objetos, chefe e carneirinhos
   4. arquivo, auditório     8. mãos do Kinhu e painel (HUD)
   Tudo que a lógica usa fica em KA.f5.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, PAL = KA.PAL, Bmp = KA.Bmp, mat = KA.mat;
  const F5 = KA.f5 = {};
  const R = (...c) => C.list(c), B4 = D.B4;

  /* =========================================================
     1. FERRAMENTAS
     ========================================================= */
  // rampas (escura → clara): sombra fria, luz quente
  const X = F5.X = {
    creme: R('#5a4a58', '#8a7470', '#b89e84', '#dcc49a', '#f4e4bc', '#fff6dc'),
    teal: R('#0a2034', '#123a4e', '#1e5c68', '#32868a', '#5cb4a8', '#a0dcc4'),
    mad: R('#24121a', '#48241e', '#743e24', '#a2602e', '#cc8a44', '#eeba72'),
    madC: R('#4a2c24', '#7c4e30', '#ae7a44', '#d6a662', '#f2cc8c', '#ffeabc'),
    aco: R('#141a2a', '#2c3850', '#4e5e7a', '#7c8ea8', '#b0c0d4', '#e2ecf8', '#ffffff'),
    alu: R('#3a4056', '#68728a', '#98a4b8', '#c8d2e0', '#f4f8ff'),
    azul: R('#101a48', '#1c3478', '#2e56b0', '#4e82dc', '#8ab4f8', '#cce4ff'),
    azulC: R('#22305c', '#324a82', '#4868a8', '#6a8ccc', '#98b6e8'),
    cinzaA: R('#1e2240', '#30365a', '#464e74', '#606a90', '#8490b0', '#b2bcd4'),
    roxo: R('#120a28', '#241648', '#3c286c', '#5a4294', '#8466bc', '#b89ae0'),
    verm: R('#3a0a1c', '#721424', '#b02430', '#e04a40', '#ff8a68', '#ffc8a0'),
    ouro: R('#5a2c08', '#985a0c', '#d8941c', '#ffc83c', '#ffec90', '#fffde0'),
    verde: R('#0c2a2a', '#14483c', '#247450', '#48a45c', '#8cd47c', '#d4f4b0'),
    preto: R('#08081a', '#12142a', '#20243e', '#343a58', '#525a7c'),
    papel: R('#8a86a0', '#b8b4c4', '#dcd8dc', '#f6f2ea', '#ffffff'),
    papelao: R('#3c2424', '#6a4430', '#9a6a40', '#c49458', '#e4bc80', '#fae0ac'),
    conc: R('#2a283c', '#444258', '#626074', '#84828e', '#a8a6a8', '#cccac2'),
    noite: R('#0a0828', '#1a1450', '#2e2680', '#4a40b0', '#7a6cd8', '#b4a8f8'),
    rosa: R('#4a1a4a', '#8a3a7a', '#c86aa0', '#f0a0c0', '#ffd4e0'),
  };
  // luz que vai de a (em cima/esquerda) até z (embaixo/direita), com pontilhado e textura opcional
  function face(b, x, y, w, h, ramp, a, z, o = {}) {
    const rx = o.rx === undefined ? 0.25 : o.rx, dz = o.dither === undefined ? 0.8 : o.dither, tex = o.tex;
    return b.rect(x, y, w, h, (i, j) => { let t = a + (z - a) * (((i - x + 0.5) / w) * rx + ((j - y + 0.5) / h) * (1 - rx)); if (tex) t += tex(i, j); return D.pick(ramp, t, i, j, dz); });
  }
  // painel com relevo: fio claro em cima/esquerda, escuro embaixo/direita. fundo=true inverte (afundado)
  function painel(b, x, y, w, h, ramp, a, z, o = {}) {
    face(b, x, y, w, h, ramp, a, z, o); const n = ramp.length - 1, hi = ramp[Math.min(n, Math.round(a * n) + 1)], lo = ramp[Math.max(0, Math.round(z * n) - 1)], [p, q] = o.fundo ? [lo, hi] : [hi, lo];
    b.rect(x, y, w, 1, p); b.rect(x, y, 1, h, p); b.rect(x, y + h - 1, w, 1, q); b.rect(x + w - 1, y, 1, h, q); return b;
  }
  // escurece (k > 0) ou clareia (k < 0) linhas inteiras: sombra de contato
  const faixa = (b, y, h, k, c = '#120c24') => { for (let j = y; j < y + h; j++) for (let i = 0; i < b.w; i++) { const q = j * b.w + i; if (b.px[q] >>> 24) b.px[q] = k > 0 ? C.mix(b.px[q], c, k) : C.mix(b.px[q], '#fff4d8', -k); } return b; };
  const degr = (b, y, h, k0, k1) => { for (let j = 0; j < h; j++) faixa(b, y + j, 1, k0 + ((k1 - k0) * j) / Math.max(1, h - 1)); return b; };
  // texturas que somam à luz
  const veio = (s = 1, k = 0.3, per = 0) => (x, y) => (U.noise(x / 13 + Math.sin(y * 0.5) * 0.3, y * 0.75, 77 * s, per) - 0.5) * k;
  const veioV = (s = 1, k = 0.3) => (x, y) => (U.noise(x * 0.75, y / 14 + Math.sin(x * 0.5) * 0.3, 77 * s) - 0.5) * k;
  const grao = (s = 1, k = 0.12) => (x, y) => (U.hash2(x, y, s) - 0.5) * k;
  const nuv = (s = 1, k = 0.25, q = 16) => (x, y) => (U.fbm(x / q, y / q, 3, s * 13, 64 / q) - 0.5) * k;      // emenda em 64
  const escov = (s = 1) => (x, y) => (U.noise(x * 0.9, y / 16, 31 * s) - 0.5) * 0.16;
  // letreiro centralizado
  const letra = (b, s, x, y, c, o = {}) => b.text(s, x, y, c, Object.assign({ align: 'center' }, o));

  /* ---------- banco de texturas ----------
     F5.deftex(nome, fn(b), { glow }) registra. Cada textura vira 16 níveis de luz e
     3 tamanhos (64, 32 e 16), para não chiar ao longe. glow = pixels que brilham no escuro:
     função (cor, x, y) => 0..1 ou número. Pixel 0 = furo (mostra a cidade / o que está atrás). */
  const NL = F5.NL = 16, NOR = F5.NOR = 11, TEX = F5.TEX = [], ID = F5.ID = {};
  const deftex = F5.deftex = (nome, fn, o = {}) => { ID[nome] = TEX.length; TEX.push({ nome, fn, o }); };
  F5.id = n => { const i = ID[n]; if (i === undefined) throw new Error('textura não existe: ' + n); return i; };
  const FOG = F5.FOG = [15, 11, 38];
  const KS = F5.KS = new Float32Array(NL); for (let i = 0; i < NL; i++) KS[i] = i <= NOR ? 0.05 + 0.95 * Math.pow(i / NOR, 1.12) : 1;
  // cor c no nível de luz s (0 = breu, 11 = normal, 15 = sol batendo)
  F5.luz = (c, s) => {
    let r = c & 255, g = (c >>> 8) & 255, l = (c >>> 16) & 255;
    if (s <= NOR) { const k = KS[s], q = 1 - k; r = r * k + FOG[0] * q; g = g * k + FOG[1] * q; l = l * (k * 0.94 + 0.06) + FOG[2] * q; }
    else { const k = (s - NOR) / (NL - 1 - NOR); r = r * (1 + 0.24 * k) + 16 * k; g = g * (1 + 0.2 * k) + 11 * k; l = l * (1 + 0.08 * k) + 2 * k; }
    return (0xff000000 | (Math.min(255, l) << 16) | (Math.min(255, g) << 8) | Math.min(255, r)) >>> 0;
  };
  F5.TX = null;
  F5.montaTex = i => {
    const T = TEX[i]; if (T.ok) return; T.ok = true;
    if (!F5.TX) { const n = TEX.length; F5.TX = [new Uint32Array(n * 65536), new Uint32Array(n * 16384), new Uint32Array(n * 4096)]; }
    let b = new Bmp(64, 64); b = T.fn(b) || b; T.bmp = b; const glow = T.o.glow, gf = typeof glow === 'function' ? glow : null, g0 = gf ? 0 : glow || 0;
    let src = b.px, brilho = new Float32Array(4096); for (let q = 0; q < 4096; q++) brilho[q] = src[q] ? (gf ? gf(src[q], q & 63, q >> 6) || 0 : g0) : 0;
    for (let m = 0; m < 3; m++) {
      const n = 64 >> m, nn = n * n, out = F5.TX[m], base = i * NL * nn;
      if (m) { // reduz pela metade tirando a média (furos continuam furos)
        const w = n * 2, a = new Uint32Array(nn), h = new Float32Array(nn);
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let r = 0, g = 0, l = 0, k = 0, e = 0; for (let q = 0; q < 4; q++) { const p = (y * 2 + (q >> 1)) * w + x * 2 + (q & 1), c = src[p]; if (c >>> 24) { r += c & 255; g += (c >>> 8) & 255; l += (c >>> 16) & 255; k++; e += brilho[p]; } } if (k > 1) { a[y * n + x] = (0xff000000 | (((l / k) | 0) << 16) | (((g / k) | 0) << 8) | ((r / k) | 0)) >>> 0; h[y * n + x] = e / k; } }
        src = a; brilho = h;
      }
      for (let s = 0; s < NL; s++) for (let q = 0; q < nn; q++) { const c = src[q]; if (!(c >>> 24)) { out[base + s * nn + q] = c; continue; } const e = brilho[q]; out[base + s * nn + q] = F5.luz(c, e ? Math.max(s, Math.round(e * 13)) : s); }
    }
  };

  /* =========================================================
     2. SÉTIMO ANDAR: baias, sol da tarde, creme e verde-água
     ========================================================= */
  function parede1(b) {
    face(b, 0, 0, 64, 40, X.creme, 0.84, 0.66, { rx: 0, tex: (x, y) => ((x >> 2) & 1 ? 0.045 : 0) + nuv(3, 0.08)(x, y) });
    degr(b, 0, 6, 0.42, 0); b.rect(0, 0, 64, 2, X.madC[2]); b.rect(0, 2, 64, 1, X.madC[0]);
    face(b, 0, 40, 64, 24, X.teal, 0.62, 0.36, { rx: 0 });
    for (const x of [2, 34]) painel(b, x, 44, 28, 13, X.teal, 0.68, 0.46, { tex: nuv(5, 0.1) });
    b.rect(0, 38, 64, 1, X.madC[5]); b.rect(0, 39, 64, 2, X.madC[3]); b.rect(0, 41, 64, 1, X.madC[1]); b.rect(0, 42, 64, 1, X.teal[0]);
    b.rect(0, 59, 64, 1, X.madC[3]); b.rect(0, 60, 64, 3, X.madC[1]); b.rect(0, 63, 64, 1, X.madC[0]);
    return b;
  }
  deftex('parede1', parede1);
  // mesma parede com tomada, interruptor e a marca de um quadro que alguém levou
  deftex('parede1b', b => { parede1(b); for (let y = 9; y < 28; y++) for (let x = 17; x < 45; x++) b.set(x, y, C.mix(b.get(x, y), '#fff8e0', 0.28)); b.set(31, 7, '#4a4058'); b.set(31, 8, '#8a8098'); painel(b, 51, 26, 5, 8, X.papel, 0.8, 0.6); b.rect(53, 29, 1, 2, X.papel[0]); painel(b, 8, 49, 6, 5, X.papel, 0.8, 0.6); b.set(9, 51, X.preto[1]); b.set(12, 51, X.preto[1]); });

  // moldura de cartaz com sombra
  function cartaz(b, x, y, w, h, fundo, fn) { for (let j = 0; j < h + 1; j++) for (let i = 0; i < w + 1; i++) { const px = x + 2 + i, py = y + 2 + j; if (b.get(px, py)) b.set(px, py, C.mix(b.get(px, py), '#1c1030', 0.4)); } b.rect(x - 1, y - 1, w + 2, h + 2, PAL.out); fn(b, x, y, w, h); if (fundo) b.frame(x, y, w, h, fundo); }
  // "TRABALHE ENQUANTO ELES DORMEM": o cartaz motivacional que deu errado
  deftex('cartaz1', b => {
    parede1(b); cartaz(b, 6, 4, 52, 33, '#ffe49a', () => {
      const t = new Bmp(52, 33); t.gradV(0, 0, 52, 33, ['#1a1450', '#3a2a8a', '#7a4ab0', '#e07a90']); t.ellipse(41, 9, 6, 6, '#fff0b0'); t.ellipse(38.5, 8, 5, 5, '#3a2a86'); for (const [x, y] of [[5, 12], [22, 13], [30, 3], [48, 16], [12, 15]]) t.set(x, y, '#ffffff');
      t.rect(0, 26, 52, 7, '#140c30'); t.ellipse(26, 25, 12, 4, '#241a52'); t.rect(15, 20, 8, 6, '#0c0824'); t.rect(16, 21, 6, 4, '#80e0ff'); b.paste(t, 6, 4);
    }); letra(b, 'TRABALHE', 30, 7, '#ffffff'); letra(b, 'ENQUANTO ELES', 32, 21, '#ffe49a', {}); letra(b, 'DORMEM', 32, 29, '#ffffff');
  }, { glow: 0 });
  // funcionário do mês: o travesseiro
  deftex('cartaz2', b => {
    parede1(b); cartaz(b, 12, 3, 40, 35, null, () => { painel(b, 12, 3, 40, 35, X.ouro, 0.7, 0.4); face(b, 15, 13, 34, 22, X.azulC, 0.5, 0.95, { rx: 0 }); });
    b.roundRect(20, 17, 24, 14, 5, (x, y) => D.pick(X.papel, 0.95 - (y - 17) * 0.035 + (x < 24 ? -0.12 : 0), x, y)); b.line(27, 22, 30, 23, X.preto[2]); b.line(34, 23, 37, 22, X.preto[2]); b.rect(30, 26, 4, 2, '#c86a80'); b.rect(20, 23, 1, 4, X.papel[1]); b.rect(43, 23, 1, 4, X.papel[1]);
    letra(b, 'DO MÊS', 32, 5, '#5a2c08'); letra(b, 'TRAVES.', 32, 29, '#5a2c08', {}); b.rect(16, 28, 32, 7, X.ouro[4]); b.rect(18, 31, 28, 1, X.ouro[1]); b.rect(20, 33, 24, 1, X.ouro[1]);
  });
  // quadro branco: a energia da equipe só cai
  deftex('quadro1', b => {
    parede1(b); cartaz(b, 3, 4, 58, 33, null, () => { painel(b, 3, 4, 58, 33, X.alu, 0.8, 0.5); face(b, 5, 6, 54, 28, X.papel, 1, 0.86); });
    b.line(12, 14, 12, 31, '#30406a'); b.line(12, 31, 40, 31, '#30406a'); let py = 16; for (let i = 0; i < 26; i++) { const y = i < 5 ? 16 : i < 12 ? 16 + (i - 5) * 0.6 : 20 + (i - 12) * 0.75; b.line(13 + i, py, 14 + i, y, '#d02838'); py = y; } b.poly([[38, 28], [43, 31], [37, 32]], C.of('#d02838'));
    b.text('ENERGIA', 8, 7, '#2850a8'); b.text('MEIO-DIA', 14, 24, '#7a86a8', {}); b.rect(13, 23, 40, 0, 0); b.ellipse(51, 17, 4, 4, '#ffd040'); b.ellipse(51, 17, 3, 3, '#fff0a0'); b.rect(46, 24, 9, 7, '#8af0a0'); b.rect(47, 26, 6, 1, '#2a7a40'); b.rect(47, 28, 5, 1, '#2a7a40'); b.rect(8, 35, 12, 1, '#30406a'); b.rect(24, 35, 5, 1, '#d02838');
  });
  // propaganda do descafeinado
  deftex('cartaz3', b => {
    parede1(b); cartaz(b, 8, 3, 48, 35, '#c0e8d0', () => { face(b, 8, 3, 48, 35, X.verde, 0.55, 0.3, { rx: 0 }); });
    b.roundRect(12, 12, 15, 20, 3, (x, y) => D.pick(X.alu, 0.9 - Math.abs(x - 17) * 0.07, x, y)); b.rect(12, 17, 15, 9, '#f0f0e0'); b.ellipse(19.5, 21.5, 3.4, 3.8, '#a0907c'); b.line(18, 19, 21, 24, '#f0f0e0'); b.line(13, 30, 26, 14, '#e02838', 1);
    letra(b, 'SEM CAFÉ', 33, 5, '#ffffff'); b.text('SEM', 31, 14, '#d4f4b0'); b.text('SABOR', 29, 22, '#d4f4b0'); b.text('SEM', 31, 30, '#ffc83c'); b.text('JÁ', 0, 90, '#fff');
  });
  // relógio de parede parado às 13:58 + plaquinha
  deftex('relogio1', b => { parede1(b); b.ellipse(33.5, 19.5, 13, 13, '#6a5a60'); b.ball(32, 18, 13, 13, X.preto); b.ellipse(32, 18, 10.6, 10.6, (nx, ny, x, y) => D.pick(X.papel, 1 - ny * 0.14, x, y)); for (let i = 0; i < 12; i++) { const a = (i / 12) * U.TAU; b.rect(31.5 + Math.sin(a) * 8.6, 17.5 - Math.cos(a) * 8.6, i % 3 ? 1 : 2, i % 3 ? 1 : 2, '#30304a'); } b.line(32, 18, 31, 10, '#20203a'); b.line(32, 18, 37, 21, '#20203a', 2); b.set(32, 18, '#e02838'); });
  // extintor e a placa
  deftex('extintor', b => { parede1(b); b.rect(23, 5, 18, 14, PAL.out); painel(b, 24, 6, 16, 12, X.verm, 0.6, 0.45); b.poly([[32, 8], [35, 13], [32, 16], [29, 13]], C.of('#ffec90')); b.rect(27, 26, 13, 31, PAL.out); b.roundRect(28, 28, 11, 28, 4, (x, y) => D.pick(X.verm, 0.95 - Math.abs(x - 31) * 0.11, x, y)); b.rect(30, 38, 8, 8, '#f6f2ea'); b.rect(31, 40, 6, 1, '#b02430'); b.rect(31, 42, 6, 1, '#b02430'); b.rect(31, 23, 5, 5, X.preto[2]); b.rect(28, 22, 9, 2, X.aco[4]); b.line(37, 25, 42, 34, X.preto[1], 2); b.rect(41, 34, 2, 8, X.preto[2]); });

  // janela panorâmica: esquadria de alumínio, persiana recolhida e um vasinho. Pixel 0 = cidade; 2 = reflexo no vidro
  function janela(b, persiana, vaso) {
    parede1(b); b.rect(2, 3, 60, 43, PAL.out); painel(b, 3, 4, 58, 41, X.alu, 0.8, 0.45); b.rect(6, 7, 25, 35, 0); b.rect(33, 7, 25, 35, 0);
    b.frame(5, 6, 27, 37, X.alu[0]); b.frame(32, 6, 27, 37, X.alu[0]); b.rect(31, 6, 2, 37, X.alu[3]);
    for (const x0 of [6, 33]) for (let y = 7; y < 42; y++) for (let x = x0; x < x0 + 25; x++) { const d = x - x0 + (y - 7) * 0.8; if ((d > 13 && d < 19) || (d > 22 && d < 24)) b.px[y * 64 + x] = 2; }
    for (let i = 0; i < persiana; i++) for (let y = 0; y < 3; y++) for (const x0 of [6, 33]) b.rect(x0, 7 + i * 3 + y, 25, 1, X.creme[y === 0 ? 5 : y === 1 ? 4 : 2]);
    if (persiana) for (const x of [14, 24, 41, 51]) b.rect(x, 7, 1, persiana * 3 + 3, X.creme[3]);
    b.rect(0, 45, 64, 1, X.madC[5]); b.rect(0, 46, 64, 2, X.madC[3]); b.rect(0, 48, 64, 1, X.madC[1]); b.rect(0, 49, 64, 1, X.teal[0]);
    if (vaso) { b.roundRect(44, 39, 9, 7, 2, (x, y) => D.pick(X.verm, 0.8 - (x - 44) * 0.06, x, y)); for (const [x, y, r] of [[45, 35, 3], [50, 34, 3.4], [47.5, 31, 3.4]]) b.ball(x, y, r, r, X.verde); }
    return b;
  }
  deftex('janela1', b => janela(b, 2, false)); deftex('janela2', b => janela(b, 5, false)); deftex('janela3', b => janela(b, 1, true));

  /* ---------- portas ---------- */
  function porta(b, ramp, faixaC, sinal) {
    face(b, 0, 0, 64, 64, ramp, 0.72, 0.42, { tex: veioV(2, 0.26) }); b.frame(0, 0, 64, 64, ramp[0]); b.rect(1, 1, 62, 1, ramp[5] || ramp[4]); b.rect(1, 1, 1, 62, ramp[4]);
    painel(b, 8, 40, 48, 17, ramp, 0.6, 0.44, { tex: veioV(4, 0.24), fundo: true }); b.rect(10, 6, 44, 29, PAL.out); painel(b, 11, 7, 42, 27, X.alu, 0.75, 0.4);
    b.rect(13, 9, 38, 23, (x, y) => D.pick(X.azulC, 0.35 + (y - 9) * 0.018 + ((x + y) % 26 < 5 ? 0.3 : 0), x, y)); b.rect(31, 9, 2, 23, X.alu[1]); b.rect(13, 20, 38, 1, X.alu[1]);
    b.rect(3, 61, 58, 2, X.alu[2]); b.ellipse(57, 39, 3, 3, X.ouro[1]); b.ball(57, 38.5, 2.5, 2.5, X.ouro);
    if (faixaC) { for (let y = 34; y < 40; y++) for (let x = 1; x < 52; x++) b.set(x, y, ((x + y) >> 2) & 1 ? faixaC[4] : faixaC[2]); b.rect(1, 33, 52, 1, PAL.out); b.rect(1, 40, 52, 1, PAL.out); painel(b, 50, 26, 11, 18, X.preto, 0.7, 0.4); b.rect(52, 28, 7, 4, sinal); b.rect(52, 34, 7, 1, X.preto[0]); b.rect(52, 37, 7, 5, faixaC[3]); }
    return b;
  }
  const led = (x0, y0, w, h, k = 1) => (c, x, y) => (x >= x0 && y >= y0 && x < x0 + w && y < y0 + h ? k : 0);
  deftex('porta', b => porta(b, X.mad));
  deftex('portaAzul', b => porta(b, X.cinzaA, X.azul, '#ff5040'), { glow: led(52, 28, 7, 4) });
  deftex('portaAmar', b => porta(b, X.cinzaA, X.ouro, '#ff5040'), { glow: led(52, 28, 7, 4) });
  deftex('batente', b => { face(b, 0, 0, 64, 64, X.alu, 0.5, 0.3, { tex: escov(3) }); for (const x of [0, 30, 60]) { b.rect(x, 0, 1, 64, X.alu[4]); b.rect(x + 3, 0, 1, 64, X.alu[0]); } degr(b, 0, 8, 0.5, 0); degr(b, 56, 8, 0, 0.5); });

  /* ---------- elevador ---------- */
  // meia porta: a outra metade é a mesma textura espelhada. u = 0 é a borda que encontra a outra folha
  deftex('elevador', b => { face(b, 0, 0, 64, 64, X.aco, 0.78, 0.5, { tex: escov(1) }); for (const x of [6, 25, 44]) { painel(b, x, 5, 14, 52, X.aco, 0.72, 0.52, { tex: escov(2), fundo: true }); } b.rect(0, 0, 1, 64, X.preto[0]); b.rect(1, 0, 1, 64, X.aco[6]); b.rect(0, 60, 64, 4, X.aco[1]); for (let x = 0; x < 64; x += 8) b.poly([[x, 60], [x + 4, 60], [x + 8, 64], [x + 4, 64]], X.ouro[3]); b.rect(0, 0, 64, 3, X.aco[1]); });
  deftex('elevParede', b => { face(b, 0, 0, 64, 64, X.mad, 0.62, 0.4, { tex: veioV(6, 0.3) }); for (const x of [0, 21, 42]) { b.rect(x, 0, 1, 64, X.mad[0]); b.rect(x + 1, 0, 1, 64, X.mad[5]); } b.rect(0, 36, 64, 6, PAL.out); face(b, 0, 37, 64, 3, X.ouro, 1, 0.4, { rx: 0 }); b.rect(0, 40, 64, 1, X.ouro[1]); for (const x of [10, 52]) b.rect(x, 41, 3, 4, X.ouro[1]); painel(b, 0, 58, 64, 6, X.aco, 0.6, 0.3); degr(b, 0, 7, 0.45, 0); });
  // painel de botões: o do 8 está sempre com fila
  deftex('elevBotoes', b => { const e = TEX[ID.elevParede].fn(b) || b; b.rect(17, 7, 30, 50, PAL.out); painel(b, 18, 8, 28, 48, X.aco, 0.8, 0.5, { tex: escov(5) }); b.rect(21, 11, 22, 11, X.preto[0]); letra(b, '7', 28, 13, '#ff6a50'); b.poly([[35, 18], [38, 13], [41, 18]], C.of('#ff6a50')); for (let i = 0; i < 6; i++) { const x = 26 + (i % 2) * 12, y = 28 + ((i / 2) | 0) * 9; b.ellipse(x, y, 4, 4, PAL.out); b.ball(x, y, 3.2, 3.2, i === 1 ? X.ouro : X.papel); } b.rect(22, 51, 20, 3, X.verm[2]); return e; }, { glow: (c, x, y) => (x > 20 && x < 43 && y > 10 && y < 22 ? 1 : x > 34 && x < 42 && y > 23 && y < 33 ? 0.9 : 0) });
  // moldura do espelho: o miolo é furo e o raio "bate e volta"
  deftex('espelho', b => { const p = TEX[ID.elevParede].fn(b) || b; b.rect(0, 4, 64, 44, PAL.out); b.rect(0, 5, 64, 42, X.ouro[2]); b.rect(0, 5, 64, 1, X.ouro[4]); b.rect(0, 45, 64, 2, X.ouro[1]); b.rect(0, 8, 64, 36, 0); for (let y = 8; y < 44; y++) for (let x = 0; x < 64; x++) { const d = (x + y * 0.8) % 64; if (d > 30 && d < 35) b.px[y * 64 + x] = 2; } return p; });
  deftex('elevPiso', b => { face(b, 0, 0, 64, 64, X.cinzaA, 0.5, 0.5, { tex: (x, y) => ((((x >> 3) + (y >> 3)) & 1 ? 0.12 : -0.06) + grao(4, 0.1)(x, y)) }); });
  deftex('elevTeto', b => { face(b, 0, 0, 64, 64, X.aco, 0.6, 0.6, { tex: escov(9) }); b.rect(10, 10, 44, 44, X.aco[1]); face(b, 12, 12, 40, 40, R('#ffe8a8', '#fff4cc', '#fffbe8', '#ffffff'), 0.9, 0.7); for (let i = 22; i < 52; i += 10) { b.rect(i, 12, 1, 40, '#ffe49a'); b.rect(12, i, 40, 1, '#ffe49a'); } }, { glow: led(12, 12, 40, 40) });

  /* ---------- divisórias das baias (só a metade de baixo aparece) ---------- */
  function divisoria(b, ramp, extras) {
    b.fill(0); face(b, 0, 32, 64, 32, ramp, 0.66, 0.4, { rx: 0, tex: (x, y) => (((x + y) & 1) ? 0.05 : -0.05) + ((x ^ y) & 2 ? 0.03 : 0) + grao(7, 0.08)(x, y) });
    b.rect(0, 32, 64, 1, X.alu[4]); b.rect(0, 33, 64, 1, X.alu[3]); b.rect(0, 34, 64, 1, X.alu[1]); b.rect(0, 35, 64, 1, ramp[0]); b.rect(0, 61, 64, 1, X.alu[3]); b.rect(0, 62, 64, 2, X.alu[0]);
    for (const x of [0, 62]) { b.rect(x, 32, 1, 32, X.alu[4]); b.rect(x + 1, 32, 1, 32, X.alu[1]); }
    if (extras) extras(b); return b;
  }
  const postit = (b, x, y, c, r = 0) => { b.rect(x + 1, y + 1, 7, 7, '#1c2444'); b.rect(x, y, 7, 7, c); b.rect(x + 1, y + 2, 5, 1, C.mix(c, '#30305a', 0.6)); b.rect(x + 1, y + 4, 3 + r, 1, C.mix(c, '#30305a', 0.6)); };
  const foto = (b, x, y, w, h, fn) => { b.rect(x + 1, y + 1, w, h, '#1c2444'); b.rect(x, y, w, h, '#ffffff'); fn(b, x + 1, y + 1, w - 2, h - 3); b.rect(x + (w >> 1), y - 1, 1, 2, '#e02838'); };
  deftex('divA', b => divisoria(b, X.teal));
  deftex('divB', b => divisoria(b, X.teal, q => { postit(q, 8, 40, '#ffe060'); postit(q, 17, 42, '#ff9ac0', 2); postit(q, 11, 50, '#8af0a0', 1); foto(q, 36, 39, 18, 16, (z, x, y, w, h) => { face(z, x, y, w, h, X.azulC, 0.9, 0.7); z.ball(x + 8, y + 8, 4, 4, PAL.dog); z.rect(x + 5, y + 3, 2, 4, PAL.dog[0]); z.rect(x + 10, y + 3, 2, 4, PAL.dog[0]); }); }));
  deftex('divC', b => divisoria(b, X.azulC, q => { q.rect(9, 38, 27, 18, '#1c2444'); face(q, 8, 37, 27, 18, X.papel, 1, 0.85); q.rect(8, 37, 27, 4, '#e02838'); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) q.rect(10 + i * 4, 43 + j * 3, 2, 1, j * 6 + i < 17 ? '#e02838' : '#8a94b8'); postit(q, 44, 41, '#ffc83c', 1); postit(q, 50, 50, '#80d8ff', 2); }));
  deftex('divD', b => divisoria(b, X.azulC, q => { q.text('SEXTA?', 8, 39, '#ffffff'); foto(q, 40, 40, 15, 14, (z, x, y, w, h) => { face(z, x, y, w, h, R('#2060b0', '#40a0e0', '#a0e0ff'), 0.9, 0.3); z.rect(x, y + h - 3, w, 3, '#f0d890'); z.line(x + 4, y + 3, x + 4, y + h - 2, '#7a4a20'); z.ball(x + 4, y + 3, 3, 1.8, X.verde); }); postit(q, 12, 49, '#ff9ac0', 1); }));

  /* ---------- mesa de trabalho: lado e tampo (tampo usa só as 32 primeiras linhas) ---------- */
  deftex('mesaLado', b => { b.fill(0); face(b, 0, 42, 64, 22, X.preto, 0.5, 0.1, { rx: 0 }); b.rect(0, 42, 64, 1, X.madC[5]); b.rect(0, 43, 64, 2, X.madC[3]); b.rect(0, 45, 64, 1, X.madC[0]); painel(b, 2, 46, 20, 18, X.papel, 0.72, 0.4); for (const y of [47, 53, 59]) { painel(b, 3, y, 18, 5, X.papel, 0.8, 0.55); b.rect(9, y + 2, 6, 1, X.preto[2]); } b.rect(58, 46, 4, 18, X.alu[1]); b.rect(58, 46, 1, 18, X.alu[3]); for (let i = 0; i < 20; i++) b.set(34 + Math.round(Math.sin(i * 0.6) * 3), 46 + i, X.preto[3]); });
  function tampo(b, s) { face(b, 0, 0, 64, 64, X.madC, 0.72, 0.6, { tex: veio(s, 0.24) }); b.rect(0, 0, 64, 1, X.madC[1]); b.rect(0, 31, 64, 1, X.madC[5]); return b; }
  deftex('mesaTopo1', b => { tampo(b, 3); b.rect(19, 21, 28, 9, X.preto[0]); painel(b, 18, 20, 28, 9, X.preto, 0.7, 0.5); for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) b.rect(20 + i * 2, 22 + j * 2, 1, 1, X.preto[4]); b.ball(52, 25, 2.6, 3.4, X.papel); b.rect(3, 9, 12, 15, X.madC[0]); face(b, 2, 8, 12, 15, X.papel, 1, 0.85); for (let i = 0; i < 5; i++) b.rect(4, 11 + i * 2, 8 - (i % 3), 1, '#8a94b8'); b.ring(55, 11, 4, 1, X.madC[1]); b.rect(26, 4, 12, 4, X.preto[1]); });
  deftex('mesaTopo2', b => { tampo(b, 8); painel(b, 14, 21, 28, 9, X.papel, 0.85, 0.65); for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) b.rect(16 + i * 2, 23 + j * 2, 1, 1, X.papel[0]); b.ball(48, 25, 2.6, 3.4, X.preto); for (const [x, y, c] of [[2, 6, '#ffe060'], [9, 9, '#ff9ac0'], [3, 15, '#8af0a0']]) { b.rect(x + 1, y + 1, 7, 7, X.madC[1]); b.rect(x, y, 7, 7, c); b.rect(x + 1, y + 2, 5, 1, '#6a6080'); } b.ellipse(56, 10, 5, 5, X.madC[1]); b.ellipse(55, 9, 5, 5, '#ffffff'); b.ellipse(55, 9, 3.6, 3.6, '#4a2412'); b.ellipse(54, 8, 1.4, 1, '#8a5230'); b.rect(26, 4, 12, 4, X.preto[1]); });
  // balcão da recepção
  deftex('balcaoLado', b => { b.fill(0); face(b, 0, 35, 64, 29, X.mad, 0.66, 0.4, { tex: veio(12, 0.3) }); for (const x of [0, 32]) painel(b, x + 2, 41, 28, 18, X.mad, 0.7, 0.5, { tex: veio(14, 0.3) }); b.rect(0, 35, 64, 1, X.alu[4]); b.rect(0, 36, 64, 2, X.alu[2]); b.rect(0, 38, 64, 1, X.mad[0]); b.rect(0, 61, 64, 3, X.mad[0]); });
  deftex('balcaoTopo', b => { face(b, 0, 0, 64, 64, X.conc, 0.86, 0.7, { tex: (x, y) => nuv(21, 0.3, 8)(x, y) + grao(8, 0.2)(x, y) }); });

  /* ---------- pisos e forros ---------- */
  const carpete = (ramp, s) => b => face(b, 0, 0, 64, 64, ramp, 0.5, 0.5, { tex: (x, y) => { const p = ((x >> 5) + (y >> 5)) & 1; return (p ? U.noise(x / 1.4, y / 7, s, 0) : U.noise(x / 7, y / 1.4, s + 4, 0)) * 0.3 - 0.15 + (p ? 0.05 : -0.05) + (!(x & 31) || !(y & 31) ? -0.16 : 0) + grao(s, 0.12)(x, y); } });
  deftex('carpAzul', carpete(X.azulC, 5));
  deftex('carpFaixa', b => { carpete(X.azulC, 5)(b); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if ((x < 4 || x > 59)) b.set(x, y, C.mix(b.get(x, y), '#ffc83c', 0.42)); });
  deftex('granito', b => { face(b, 0, 0, 64, 64, X.creme, 0.74, 0.74, { tex: (x, y) => nuv(41, 0.3, 16)(x, y) + (U.hash2(x, y, 9) > 0.93 ? -0.22 : 0) + (U.hash2(x, y, 19) > 0.95 ? 0.2 : 0) }); for (const k of [0, 32]) { b.rect(k, 0, 1, 64, X.creme[2]); b.rect(0, k, 64, 1, X.creme[2]); b.rect(k + 1, 0, 1, 64, X.creme[5]); b.rect(0, k + 1, 64, 1, X.creme[5]); } });
  function forro(b, ramp = X.papel) { face(b, 0, 0, 64, 64, ramp, 0.78, 0.78, { tex: (x, y) => (U.hash2(x, y, 3) > 0.86 ? -0.2 : 0) + nuv(8, 0.08)(x, y) }); for (const k of [0, 32]) { b.rect(k, 0, 1, 64, ramp[4]); b.rect(0, k, 64, 1, ramp[4]); b.rect((k + 63) & 63, 0, 1, 64, ramp[1]); b.rect(0, (k + 63) & 63, 64, 1, ramp[1]); } return b; }
  const lamp = R('#cfe4ff', '#eaf6ff', '#ffffff');
  const luminaria = (b, acesa) => { b.rect(6, 15, 52, 34, X.alu[1]); b.rect(7, 16, 50, 32, X.alu[3]); face(b, 9, 18, 46, 28, acesa ? lamp : X.preto, acesa ? 0.7 : 0.6, acesa ? 0.9 : 0.4); for (const y of [25, 38]) { b.rect(9, y - 2, 46, 4, acesa ? '#ffffff' : X.preto[4]); } for (let x = 14; x < 55; x += 8) b.rect(x, 18, 1, 28, acesa ? '#b8d4f4' : X.preto[1]); return b; };
  deftex('forro', b => forro(b)); deftex('forroLuz', b => luminaria(forro(b), true), { glow: led(9, 18, 46, 28) }); deftex('forroOff', b => luminaria(forro(b), false));
  deftex('forroDuto', b => { forro(b); painel(b, 8, 8, 48, 48, X.alu, 0.7, 0.4); for (let y = 13; y < 52; y += 5) { b.rect(12, y, 40, 3, X.preto[1]); b.rect(12, y + 3, 40, 1, X.alu[4]); } });
  /* =========================================================
     5. PANORAMAS
     ========================================================= */
  // cidade às 14h: hy = linha do horizonte; volta = ângulo que a imagem cobre
  KA.art.def('f5:cidade', () => {
    const W = 930, H = 200, b = new Bmp(W, H), hy = 120; b.gradV(0, 0, W, hy, ['#3a78d8', '#62a4f0', '#9cd0ff', '#d8f0ff', '#fff0d0'], { steps: 16 }); b.rect(0, hy, W, H - hy, '#5a7a9a');
    return Object.assign(b, { hy, volta: Math.PI });
  });

  // tarefas de pré-carga
  F5.tarefas = () => [...TEX.map((t, i) => () => F5.montaTex(i)), ...KA.art.preload(['f5:cidade'])];
})(typeof window !== 'undefined' ? window : globalThis);
