'use strict';
/* =========================================================
   FASE 5 — SONO PÓS-ALMOÇO: toda a ARTE da fase.
   Primeira pessoa (raycaster): paredes, pisos e tetos são
   texturas de 64x64 pintadas à mão com rampas e pontilhado;
   gente, móveis e bichos são modelos 3D "fotografados".

   1. ferramentas            5. panoramas (cidade e sonho)
   2. texturas do 3º andar   6. gente (zumbis e acordados)
   3. texturas do 4º andar   7. objetos, itens e projéteis
   4. arquivo, auditório     8. mãos do Kinhu e painel (HUD)
   Tudo que a lógica usa fica em KA.f5.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, PAL = KA.PAL, Bmp = KA.Bmp, mat = KA.mat;
  const F5 = KA.f5 = {};
  const R = (...c) => C.list(c), B4 = D.B4;
  // arte demorada sai em partes: dá para montar uma por quadro sem engasgar o jogo
  const PARTES = {};
  const defPartes = (nome, fns, junta) => { PARTES[nome] = fns.map((f, i) => { KA.art.def('f5:' + nome + '#' + i, f); return nome + '#' + i; }); KA.art.def('f5:' + nome, () => { const L = PARTES[nome].map(q => KA.art.get('f5:' + q)); return junta ? junta(L) : L; }); };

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
  F5.id = n => { const i = ID[n]; if (i === undefined) throw new Error('textura não existe: ' + n); F5.montaTex(i); return i; }; // monta na hora se ainda não estiver pronta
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
     2. TERCEIRO ANDAR: baias, sol da tarde, creme e verde-água
     ========================================================= */
  function parede1(b) {
    face(b, 0, 0, 64, 40, X.creme, 0.84, 0.66, { rx: 0, dither: 0.45, tex: (x, y) => ((x >> 2) & 1 ? 0.05 : 0) });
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
  // painel de botões: mostra o andar e a seta de subida
  for (const n of [3, 4, 5]) deftex('elevBotoes' + n, b => { TEX[ID.elevParede].fn(b); b.rect(17, 7, 30, 50, PAL.out); painel(b, 18, 8, 28, 48, X.aco, 0.8, 0.5, { tex: escov(5) }); b.rect(21, 11, 22, 11, X.preto[0]); letra(b, String(n), 28, 13, '#ff6a50'); b.poly([[35, 18], [38, 13], [41, 18]], C.of('#ff6a50')); for (let i = 0; i < 6; i++) { const x = 26 + (i % 2) * 12, y = 28 + ((i / 2) | 0) * 9; b.ellipse(x, y, 4, 4, PAL.out); b.ball(x, y, 3.2, 3.2, i === n - 2 ? X.ouro : X.papel); } b.rect(22, 51, 20, 3, X.verm[2]); }, { glow: (c, x, y) => (x > 20 && x < 43 && y > 10 && y < 22 ? 1 : 0) });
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
     3. QUARTO ANDAR (escuro) e o que os andares dividem
     ========================================================= */
  // corredor do 4º: papel de parede azul-noite com losangos, lambri de madeira e friso de latão
  function parede2(b) {
    face(b, 0, 0, 64, 42, X.cinzaA, 0.84, 0.62, { rx: 0, dither: 0.5, tex: (x, y) => ((x >> 3) & 1 ? 0.07 : 0) + nuv(23, 0.07)(x, y) });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const x = 4 + i * 16 + (j & 1 ? 8 : 0), y = 9 + j * 11; for (const [p, q] of [[0, -2], [1, -1], [2, 0], [1, 1], [0, 2], [-1, 1], [-2, 0], [-1, -1]]) b.set((x + p) & 63, y + q, X.cinzaA[5]); b.set(x & 63, y, X.ouro[2]); }
    degr(b, 0, 7, 0.5, 0); b.rect(0, 0, 64, 2, X.mad[2]); b.rect(0, 2, 64, 1, X.mad[0]);
    face(b, 0, 42, 64, 22, X.mad, 0.62, 0.36, { rx: 0, tex: veioV(8, 0.22) }); for (const x of [1, 22, 43]) painel(b, x, 45, 20, 13, X.mad, 0.68, 0.44, { tex: veioV(9, 0.2) });
    b.rect(0, 39, 64, 1, X.ouro[4]); b.rect(0, 40, 64, 1, X.ouro[2]); b.rect(0, 41, 64, 1, X.ouro[0]); b.rect(0, 42, 64, 1, X.mad[0]); b.rect(0, 59, 64, 1, X.mad[4]); b.rect(0, 60, 64, 3, X.mad[1]); b.rect(0, 63, 64, 1, X.mad[0]);
    return b;
  }
  deftex('parede2', parede2);
  deftex('parede2b', b => { parede2(b); painel(b, 25, 23, 14, 9, X.papel, 0.8, 0.6); b.rect(27, 25, 4, 5, X.papel[4]); b.rect(33, 25, 4, 5, X.papel[1]); b.set(36, 24, '#ff5040'); });
  // azulejo da copa, com barrado
  function azulejo(b) {
    face(b, 0, 0, 64, 64, X.papel, 0.92, 0.66, { rx: 0, dither: 0.5 });
    for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) { const k = U.hash2(x, y, 5) * 0.14; b.rect(x, y, 8, 8, (i, j) => C.mix(b.get(i, j), '#9ab0d0', k)); b.rect(x, y, 7, 1, '#ffffff'); b.rect(x, y, 1, 7, '#ffffff'); b.rect(x, y + 7, 8, 1, X.papel[1]); b.rect(x + 7, y, 1, 8, X.papel[1]); }
    for (let x = 0; x < 64; x += 8) { b.rect(x, 24, 7, 7, x & 8 ? X.teal[3] : X.ouro[3]); b.rect(x, 24, 7, 1, x & 8 ? X.teal[5] : X.ouro[4]); b.rect(x + 2, 26, 3, 3, x & 8 ? X.ouro[4] : X.teal[2]); }
    degr(b, 0, 6, 0.4, 0); b.rect(0, 59, 64, 5, X.teal[1]); b.rect(0, 59, 64, 1, X.teal[4]); b.rect(0, 63, 64, 1, X.teal[0]); return b;
  }
  deftex('azulejo', azulejo);
  deftex('pisoCopa', b => { b.rect(0, 0, 64, 64, (x, y) => { const p = ((x >> 4) + (y >> 4)) & 1, q = !(x & 15) || !(y & 15); return D.pick(p ? X.teal : X.papel, (p ? 0.5 : 0.78) + (q ? -0.2 : 0) + nuv(33, 0.16)(x, y), x, y, 0.6); }); });
  // cafeteira de verdade (recarrega a garrafa): letreiro aceso, bico, copinho e luz verde
  function cafeteira(b, apagada) {
    b.rect(8, 3, 48, 61, PAL.out); face(b, 9, 4, 46, 60, X.verm, 0.62, 0.36, { rx: 0.6 }); b.rect(9, 4, 46, 1, X.verm[5]); b.rect(9, 4, 1, 60, X.verm[4]); b.rect(54, 4, 1, 60, X.verm[0]);
    b.rect(12, 7, 40, 13, PAL.out); b.gradV(13, 8, 38, 11, apagada ? ['#3a2430', '#241424'] : ['#fff6c0', '#ffd050', '#f09020']); letra(b, 'CAFÉ', 32, 11, apagada ? '#6a4a50' : '#6a1016');
    painel(b, 13, 22, 38, 26, X.aco, 0.85, 0.5, { tex: escov(4) }); b.rect(16, 25, 23, 21, PAL.out); face(b, 17, 26, 21, 19, X.preto, 0.5, 0.15); b.rect(22, 26, 11, 4, X.aco[2]); b.rect(23, 30, 3, 2, X.aco[4]); b.rect(29, 30, 3, 2, X.aco[4]);
    if (!apagada) { b.rect(24, 32, 1, 5, '#8a4a20'); b.rect(30, 32, 1, 5, '#8a4a20'); } b.rect(22, 36, 11, 8, PAL.out); b.rect(23, 37, 9, 6, '#ffffff'); b.rect(23, 39, 9, 2, '#d8303a'); b.rect(17, 44, 21, 1, X.aco[5]);
    for (let i = 0; i < 4; i++) { b.rect(42, 25 + i * 5, 7, 4, PAL.out); b.rect(43, 26 + i * 5, 5, 2, i === 0 ? (apagada ? '#a02020' : '#60f080') : X.ouro[i === 1 ? 4 : 3]); }
    b.rect(12, 50, 40, 11, PAL.out); face(b, 13, 51, 38, 9, X.verm, 0.5, 0.2); for (let x = 15; x < 50; x += 4) b.rect(x, 52, 2, 7, X.preto[0]); return b;
  }
  const brCaf = (c, x, y) => (x > 12 && x < 51 && y > 7 && y < 19 ? 1 : x > 42 && x < 48 && y > 25 && y < 28 ? 1 : x > 16 && x < 38 && y > 25 && y < 45 ? 0.5 : 0);
  deftex('cafeteira1', b => cafeteira(parede1(b)), { glow: brCaf }); deftex('cafeteira2', b => cafeteira(azulejo(b)), { glow: brCaf });
  // geladeira da copa: ímãs, bilhete e um iogurte com nome
  deftex('geladeira', b => { azulejo(b); b.rect(11, 1, 42, 62, PAL.out); face(b, 12, 2, 40, 60, X.papel, 1, 0.6, { rx: 0.7 }); b.rect(12, 21, 40, 2, X.papel[0]); b.rect(12, 23, 40, 1, X.papel[4]); for (const [y, h] of [[8, 9], [28, 16]]) { b.rect(47, y, 3, h, X.aco[2]); b.rect(47, y, 1, h, X.aco[5]); } b.rect(16, 28, 27, 19, '#c8b060'); b.rect(15, 27, 27, 19, '#ffec90'); b.text('NÃO É', 17, 29, '#8a3020'); b.text('SEU!', 18, 38, '#8a3020'); for (const [x, y, c] of [[17, 6, '#e04a40'], [24, 11, '#48a45c'], [33, 7, '#4e82dc'], [38, 13, '#ffc83c']]) { b.ball(x + 2, y + 2, 2.6, 2.6, C.ramp(c, 4)); } b.rect(12, 58, 40, 4, X.papel[0]); for (let x = 14; x < 50; x += 3) b.rect(x, 59, 1, 2, X.preto[1]); });
  // quadro de luz: alavanca para baixo (0) ou para cima (1)
  const quadroLuz = (on, base = parede2, txt = 'LUZ') => b => { base(b); b.rect(14, 5, 36, 48, PAL.out); painel(b, 15, 6, 34, 46, X.aco, 0.72, 0.42, { tex: escov(7) }); b.rect(18, 9, 28, 9, PAL.out); b.rect(19, 10, 26, 7, X.ouro[3]); letra(b, txt, 32, 10, '#3a1a08'); b.rect(21, 21, 22, 23, PAL.out); face(b, 22, 22, 20, 21, X.preto, 0.6, 0.2); b.rect(31, 24, 2, 17, X.preto[0]); if (on) { b.rect(28, 23, 8, 6, X.verm[4]); b.rect(28, 23, 8, 1, X.verm[5]); b.rect(31, 29, 2, 6, X.aco[5]); } else { b.rect(31, 30, 2, 6, X.aco[5]); b.rect(28, 35, 8, 6, X.verm[4]); b.rect(28, 35, 8, 1, X.verm[5]); } for (let i = 0; i < 3; i++) { b.ellipse(24 + i * 8, 48, 2.4, 2.4, PAL.out); b.ellipse(24 + i * 8, 48, 1.6, 1.6, on ? '#60f080' : i === 0 ? '#ff5040' : '#5a2430'); } b.rect(31, 0, 2, 6, X.aco[2]); };
  deftex('quadroLuz0', quadroLuz(false), { glow: (c, x, y) => (y > 45 && y < 51 && x < 28 && x > 21 ? 1 : y > 9 && y < 18 && x > 18 && x < 46 ? 0.55 : 0) }); deftex('quadroLuz1', quadroLuz(true), { glow: (c, x, y) => (y > 45 && y < 51 && x > 21 && x < 43 ? 1 : 0) });
  // racks de servidores: luzinhas que brilham no escuro
  const rack = s => b => { face(b, 0, 0, 64, 64, X.preto, 0.62, 0.3, { rx: 0 }); for (const x0 of [0, 32]) { b.rect(x0, 0, 32, 1, X.preto[4]); b.rect(x0, 0, 2, 64, X.preto[4]); b.rect(x0 + 30, 0, 2, 64, X.preto[0]); for (let i = 0; i < 8; i++) { const y = 3 + i * 7; painel(b, x0 + 3, y, 26, 6, X.aco, 0.34, 0.16); for (let k = 0; k < 6; k++) { const h = U.hash2(i, k + x0, s); if (h > 0.35) b.rect(x0 + 5 + k * 2, y + 2, 1, 2, h > 0.86 ? '#ff5040' : h > 0.6 ? '#60f080' : '#50c8ff'); } b.rect(x0 + 19, y + 2, 8, 2, X.preto[0]); if (U.hash2(i, x0, s + 9) > 0.7) b.rect(x0 + 20, y + 2, 4, 1, '#ffc83c'); } } b.rect(0, 60, 64, 4, X.preto[0]); };
  const luzinha = c => { const r = c & 255, g = (c >>> 8) & 255, l = (c >>> 16) & 255; return Math.max(r, g, l) > 190 && Math.max(r, g, l) - Math.min(r, g, l) > 80 ? 1 : 0; };
  deftex('rack1', rack(3), { glow: luzinha }); deftex('rack2', rack(8), { glow: luzinha });
  // parede de vidro da sala de reunião
  deftex('vidro', b => { b.fill(0); face(b, 0, 0, 64, 4, X.alu, 0.8, 0.4); b.rect(0, 0, 3, 64, X.alu[3]); b.rect(61, 0, 3, 64, X.alu[1]); b.rect(3, 4, 1, 60, X.alu[0]); b.rect(60, 4, 1, 60, X.alu[4]); face(b, 0, 56, 64, 8, X.alu, 0.7, 0.2); b.rect(4, 31, 56, 3, (x, y) => C.mix('#c8e8ff', '#88b0d0', (y - 31) / 2)); for (let y = 4; y < 56; y++) for (let x = 4; x < 60; x++) { if (y > 30 && y < 34) continue; const d = x + y * 0.8; if ((d > 34 && d < 42) || (d > 46 && d < 49) || (d > 78 && d < 90)) b.px[y * 64 + x] = 2; } });
  deftex('carpRoxo', b => { carpete(R('#1c1640', '#2c2458', '#423874', '#5c5292', '#8278b4'), 15)(b); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 16 + 8, y = j * 16 + ((i & 1) * 8); for (const [p, q] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) b.set((x + p) & 63, (y + q) & 63, '#8a7ac8'); } });
  const forroE = b => forro(b, X.cinzaA); deftex('forro2', b => forroE(b)); deftex('forroLuz2', b => luminaria(forroE(b), true), { glow: led(9, 18, 46, 28) }); deftex('forroOff2', b => luminaria(forroE(b), false));
  deftex('forroEmerg', b => { forroE(b); b.ellipse(32, 32, 11, 11, X.preto[0]); b.ball(32, 32, 9, 9, R('#8a3010', '#d86018', '#ffa030', '#ffd070', '#fff4c0')); }, { glow: (c, x, y) => (Math.hypot(x - 31.5, y - 31.5) < 9 ? 1 : 0) });
  // passagens secretas: a parede do andar com um quadro torto (repare na fresta e na marca no rodapé)
  const secreta = base => b => { base(b); for (const x of [0, 63]) { b.rect(x, 3, 1, 58, PAL.out); } b.rect(1, 3, 1, 57, '#fff4d8'); const q = new Bmp(40, 27); painel(q, 0, 0, 40, 27, X.madC, 0.7, 0.4); q.rect(3, 3, 34, 21, '#fff8e8'); q.text('NADA', 20, 4, '#b02430', { align: 'center' }); q.text('AQUI', 20, 14, '#b02430', { align: 'center' }); for (let y = 0; y < 34; y++) for (let x = 0; x < 46; x++) { const u = Math.round((x - 23) * 0.985 + (y - 17) * 0.17 + 20), v = Math.round(-(x - 23) * 0.17 + (y - 17) * 0.985 + 13), c = q.get(u, v); if (c) b.set(9 + x, 4 + y, c); } for (let i = 0; i < 9; i++) b.set(4 + i * 2, 62, '#fff4d8'); };
  deftex('secreta1', secreta(parede1)); deftex('secreta2', secreta(azulejo));

  /* ---------- móveis do lounge ---------- */
  deftex('sofaLado', b => { b.fill(0); face(b, 0, 36, 64, 28, X.verm, 0.66, 0.34, { rx: 0, tex: (x, y) => ((x + y) & 1 ? 0.04 : -0.04) }); for (const x of [0, 21, 42]) { b.rect(x, 42, 1, 16, X.verm[1]); b.rect(x + 1, 42, 1, 16, X.verm[4]); b.set(x + 10, 49, X.verm[1]); } b.rect(0, 36, 64, 2, X.verm[5]); b.rect(0, 41, 64, 1, X.verm[1]); b.rect(0, 59, 64, 5, X.preto[0]); for (const x of [3, 57]) b.rect(x, 59, 4, 5, X.madC[2]); });
  deftex('sofaTopo', b => { face(b, 0, 0, 64, 64, X.verm, 0.7, 0.56, { tex: (x, y) => ((x + y) & 1 ? 0.05 : -0.05) }); for (const x of [0, 32]) { painel(b, x + 1, 14, 30, 48, X.verm, 0.78, 0.55, { tex: (i, j) => ((i + j) & 1 ? 0.05 : -0.05) }); b.set(x + 16, 38, X.verm[1]); } b.rect(0, 0, 64, 12, (x, y) => D.pick(X.verm, 0.85 - y * 0.03, x, y)); b.rect(0, 12, 64, 2, X.verm[1]); });
  deftex('mesinhaLado', b => { b.fill(0); face(b, 0, 46, 64, 18, X.preto, 0.4, 0.05, { rx: 0 }); b.rect(0, 46, 64, 4, X.madC[3]); b.rect(0, 46, 64, 1, X.madC[5]); b.rect(0, 50, 64, 1, X.madC[0]); for (const x of [4, 56]) { b.rect(x, 50, 5, 14, X.madC[2]); b.rect(x, 50, 1, 14, X.madC[4]); } });
  deftex('mesinhaTopo', b => { face(b, 0, 0, 64, 64, X.madC, 0.78, 0.62, { tex: veio(17, 0.26) }); b.frame(0, 0, 64, 64, X.madC[5]); for (const [x, y, c, r] of [[8, 10, '#e04a40', 0], [30, 6, '#4e82dc', 1], [14, 36, '#48a45c', 1]]) { b.rect(x + 2, y + 2, 20, 15, X.madC[1]); b.rect(x, y, 20, 15, c); b.rect(x + 2, y + 2, 16, 3, '#ffffff'); b.rect(x + 2, y + 7, 9, 6, C.mix(c, '#ffffff', 0.5)); } b.ellipse(49, 44, 7, 7, X.madC[1]); b.ellipse(48, 43, 7, 7, '#ffffff'); b.ellipse(48, 43, 5, 5, '#5a2c14'); b.ellipse(47, 42, 2, 1.4, '#a06838'); });

  /* =========================================================
     4. QUINTO ANDAR: arquivo morto e auditório (pé-direito duplo)
     ========================================================= */
  // estante de aço cheia de caixas; alta = parte de cima
  const RT = ['1987', 'NF', '???', 'RH', '2019', 'XEROX', 'SONO', 'OBS.', 'VIA 7'];
  const estante = (s, alta) => b => {
    face(b, 0, 0, 64, 64, X.preto, 0.42, 0.12, { rx: 0 }); const r = U.rng(s * 77 + 5);
    for (let p = 0; p < 3; p++) { const base = 20 + p * 21, x1 = 62; let x = 3; while (x < x1 - 8) { const w = 10 + r.int(13), h = 9 + r.int(8), W2 = Math.min(w, x1 - x - 1), k = r(); if (k < 0.12) { x += 6; continue; }
      if (k < 0.36) { for (let i = 0; i + 3 < W2; i += 4) { const c = r.pick(['#3a6ad0', '#c03a3a', '#2a8a5a', '#d8a030', '#6a4a9a']), hh = 13 + r.int(3); const rp = C.ramp(c, 5); b.rect(x + i, base - hh, 4, hh, (a, q) => D.pick(rp, 0.8 - (a - x - i) * 0.16 - (q - base + hh) * 0.012, a, q)); b.rect(x + i + 1, base - hh + 3, 2, 4, '#ffffff'); b.rect(x + i + 3, base - hh, 1, hh, rp[0]); } }
      else { b.rect(x, base - h - 1, W2, h + 1, PAL.out); painel(b, x, base - h, W2, h, X.papelao, 0.74, 0.44, { tex: grao(s + p, 0.14) }); b.rect(x + (W2 >> 1) - 1, base - h, 2, h, X.papelao[4]); if (W2 > 15 && h > 10) { const t = r.pick(RT), tw = Math.min(W2 - 4, KA.font.width(t) + 4); if (tw >= KA.font.width(t) + 2) { b.rect(x + ((W2 - tw) >> 1), base - h + 2, tw, 9, '#fff8e8'); b.text(t, x + (W2 >> 1), base - h + 3, '#5a2c14', { align: 'center' }); } } }
      x += W2 + 1 + r.int(2); }
      b.rect(0, base, 64, 1, X.aco[5]); b.rect(0, base + 1, 64, 2, X.aco[3]); b.rect(0, base + 3, 64, 1, X.aco[0]); faixa(b, base + 4, 3, 0.45); }
    for (const x of [0, 61]) { b.rect(x, 0, 3, 64, X.aco[3]); b.rect(x, 0, 1, 64, X.aco[5]); b.rect(x + 2, 0, 1, 64, X.aco[1]); for (let y = 3; y < 64; y += 6) b.set(x + 1, y, X.aco[0]); }
    if (alta) degr(b, 0, 14, 0.62, 0); else { b.rect(0, 62, 64, 2, X.aco[1]); }
  };
  for (const i of [1, 2, 3]) deftex('estante' + i, estante(i)); deftex('estanteA', estante(9, true));
  function bloco(b) { face(b, 0, 0, 64, 64, X.conc, 0.76, 0.52, { rx: 0, tex: (x, y) => nuv(61, 0.2, 16)(x, y) + grao(6, 0.1)(x, y) }); for (let j = 0; j < 4; j++) { b.rect(0, j * 16 + 15, 64, 1, X.conc[1]); b.rect(0, (j * 16 + 16) & 63, 64, 1, X.conc[5]); for (const x of [j & 1 ? 0 : 16, j & 1 ? 32 : 48]) { b.rect(x, j * 16, 1, 15, X.conc[1]); b.rect(x + 1, j * 16, 1, 15, X.conc[5]); } } return b; }
  deftex('bloco', b => { bloco(b); b.rect(0, 44, 64, 20, (x, y) => C.mix(b.get(x, y), '#2a6a78', 0.62)); b.rect(0, 43, 64, 1, X.ouro[4]); b.rect(0, 44, 64, 2, X.ouro[2]); b.rect(0, 62, 64, 2, X.conc[0]); });
  deftex('blocoA', b => { bloco(b); degr(b, 0, 18, 0.6, 0); b.rect(0, 26, 64, 5, X.aco[1]); face(b, 0, 26, 64, 4, X.aco, 0.9, 0.3, { rx: 0 }); for (const x of [10, 42]) { b.rect(x, 24, 4, 9, X.aco[1]); b.rect(x, 24, 1, 9, X.aco[4]); } });
  deftex('concreto', b => { face(b, 0, 0, 64, 64, X.conc, 0.6, 0.6, { tex: (x, y) => nuv(71, 0.36, 16)(x, y) + grao(12, 0.12)(x, y) }); let x = 9; for (let y = 0; y < 34; y++) { x += Math.round((U.hash2(y, 3, 8) - 0.5) * 2.4); b.set(x & 63, y, X.conc[1]); } });
  deftex('concFaixa', b => { TEX[ID.concreto].fn(b); for (let y = 0; y < 64; y++) for (let i = 0; i < 64; i++) if (y > 26 && y < 38) b.set(i, y, C.mix(b.get(i, y), ((i + y) >> 3) & 1 ? '#ffc83c' : '#20243e', 0.72)); });
  deftex('tetoAlto', b => { face(b, 0, 0, 64, 64, X.preto, 0.5, 0.5, { tex: nuv(81, 0.3) }); for (const y of [8, 40]) { face(b, 0, y, 64, 9, X.aco, 0.62, 0.12, { rx: 0 }); for (const x of [6, 38]) b.rect(x, y - 1, 3, 11, X.aco[1]); } });
  deftex('tetoAltoLuz', b => { TEX[ID.tetoAlto].fn(b); b.ellipse(32, 29, 15, 15, X.aco[0]); b.ball(32, 28, 13, 13, X.aco); b.ellipse(32, 28, 10, 10, (nx, ny, x, y) => D.pick(lamp, 1 - Math.hypot(nx, ny) * 0.5, x, y)); }, { glow: (c, x, y) => (Math.hypot(x - 31.5, y - 27.5) < 10 ? 1 : 0) });
  deftex('tetoAltoOff', b => { TEX[ID.tetoAlto].fn(b); b.ellipse(32, 29, 15, 15, X.aco[0]); b.ball(32, 28, 13, 13, X.aco); b.ellipse(32, 28, 10, 10, X.preto[2]); });
  deftex('cafeteira3', b => cafeteira(TEX[ID.bloco].fn(b) || b), { glow: brCaf }); deftex('secreta3', secreta(b => TEX[ID.bloco].fn(b)));
  deftex('alavanca0', quadroLuz(false, b => TEX[ID.bloco].fn(b), 'ABRE'), { glow: (c, x, y) => (y > 45 && y < 51 && x < 28 && x > 21 ? 1 : 0) }); deftex('alavanca1', quadroLuz(true, b => TEX[ID.bloco].fn(b), 'ABRE'), { glow: (c, x, y) => (y > 45 && y < 51 && x > 21 && x < 43 ? 1 : 0) });
  // caixas de papelão no chão (cobertura contra a copiadora)
  deftex('caixaLado', b => { b.fill(0); face(b, 0, 28, 64, 36, X.papelao, 0.76, 0.42, { tex: grao(14, 0.1) }); b.rect(0, 28, 64, 1, X.papelao[5]); b.rect(0, 28, 1, 36, X.papelao[4]); b.rect(63, 28, 1, 36, X.papelao[1]); b.rect(28, 28, 8, 36, (x, y) => D.pick(X.papelao, 0.94 - (y - 28) * 0.008, x, y)); b.rect(8, 40, 22, 15, '#fff8e8'); b.rect(10, 43, 14, 1, X.papelao[2]); b.rect(10, 46, 17, 1, X.papelao[2]); b.rect(10, 49, 11, 1, X.papelao[2]); for (const x of [44, 52]) { b.rect(x + 2, 44, 2, 9, X.papelao[0]); b.poly([[x, 47], [x + 3, 42], [x + 6, 47]], X.papelao[0]); } b.rect(0, 62, 64, 2, X.papelao[0]); });
  deftex('caixaTopo', b => { face(b, 0, 0, 64, 64, X.papelao, 0.86, 0.74, { tex: grao(15, 0.1) }); b.frame(0, 0, 64, 64, X.papelao[2]); b.rect(0, 31, 64, 1, X.papelao[0]); b.rect(0, 26, 64, 5, X.papelao[5]); b.rect(0, 32, 64, 5, X.papelao[4]); });
  // auditório: lambri acústico, cortina de veludo, porta estofada, poltronas e palco
  const CTN = R('#24040f', '#520a1c', '#8c1428', '#c42a34', '#f05a4a', '#ff9a78');
  const dobra = (x, f) => 0.44 + Math.sin(x * f) * 0.3 + Math.sin(x * f * 2.37 + 1) * 0.1;
  deftex('cortina', b => { b.rect(0, 0, 64, 64, (x, y) => D.pick(CTN, dobra(x, U.TAU / 16) - (y > 50 ? (y - 50) * 0.012 : 0), x, y, 0.8)); b.rect(0, 55, 64, 5, (x, y) => D.pick(X.ouro, 0.8 - (y - 55) * 0.12 + Math.sin(x * U.TAU / 16) * 0.16, x, y)); for (let x = 0; x < 64; x += 2) b.rect(x, 60, 1, 3, X.ouro[2 + ((x >> 1) & 1)]); });
  deftex('cortinaA', b => { b.rect(0, 0, 64, 64, (x, y) => D.pick(CTN, dobra(x, U.TAU / 16), x, y, 0.8)); for (let x = 0; x < 64; x++) { const h = 17 + Math.sin((x / 32) * Math.PI * 2 - 1.57) * 5; for (let y = 0; y < h; y++) b.set(x, y, D.pick(CTN, 0.72 - Math.abs(((x + 16) % 32) - 16) * 0.018 + Math.sin((y - h) * 0.7) * 0.12, x, y)); for (let y = 0; y < 3; y++) b.set(x, h + y, X.ouro[4 - y]); } degr(b, 0, 9, 0.6, 0); });
  function ripado(b) { face(b, 0, 0, 64, 64, X.mad, 0.68, 0.46, { rx: 0, tex: veioV(31, 0.24) }); for (let x = 0; x < 64; x += 8) { b.rect(x, 0, 2, 64, X.mad[0]); b.rect(x + 2, 0, 1, 64, X.mad[4]); } return b; }
  deftex('ripado', b => { ripado(b); b.rect(0, 40, 64, 1, X.ouro[4]); b.rect(0, 41, 64, 2, X.ouro[2]); b.rect(0, 43, 64, 1, X.mad[0]); b.rect(0, 58, 64, 6, X.mad[0]); b.rect(0, 58, 64, 1, X.mad[3]); });
  deftex('ripadoA', b => { ripado(b); degr(b, 0, 16, 0.7, 0); b.rect(22, 30, 20, 14, PAL.out); b.rect(23, 31, 18, 12, X.ouro[1]); b.poly([[25, 42], [28, 33], [36, 33], [39, 42]], (x, y) => D.pick(X.ouro, 1 - (y - 33) * 0.05, x, y)); }, { glow: (c, x, y) => (x > 24 && x < 40 && y > 32 && y < 43 ? 0.9 : 0) });
  deftex('portaDupla', b => { face(b, 0, 0, 64, 64, CTN, 0.6, 0.36, { rx: 0.4 }); b.frame(0, 0, 64, 64, PAL.out); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = 8 + i * 16, y = 8 + j * 16; for (let k = 1; k < 8; k++) { b.set(x - k, y - k, CTN[1]); b.set(x + k, y - k, CTN[1]); b.set(x - k, y + k, CTN[4]); b.set(x + k, y + k, CTN[1]); } b.rect(x - 1, y - 1, 3, 3, X.ouro[1]); b.rect(x - 1, y - 1, 2, 2, X.ouro[4]); } b.ellipse(32, 22, 12, 12, PAL.out); b.ball(32, 22, 11, 11, X.ouro); b.ellipse(32, 22, 8, 8, (nx, ny, x, y) => D.pick(X.noite, 0.4 - ny * 0.3 + (nx + ny > -0.3 && nx + ny < 0.1 ? 0.35 : 0), x, y)); b.rect(48, 36, 5, 14, PAL.out); b.rect(49, 37, 3, 12, X.ouro[3]); b.rect(49, 37, 1, 12, X.ouro[5]); });
  deftex('carpVerm', b => { carpete(R('#3a0a24', '#5c1230', '#841c3c', '#ac3048', '#d45a5c'), 45)(b); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const x = 16 + i * 32, y = 16 + j * 32; for (let k = -4; k <= 4; k++) { const w = 4 - Math.abs(k); for (let q = -w; q <= w; q++) if (Math.abs(q) === w || k === 0) b.set(x + q, y + k, '#d8941c'); } b.set(x, y, '#ffec90'); } });
  // carpete marcado: azul = carneirinhos vêm por aqui; verde = abertura do slide
  deftex('carpLa', b => { carpete(R('#142a78', '#1f46ac', '#2f6ad8', '#58a0f4', '#a8dcff'), 46)(b); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const x = 8 + i * 32, y = 10 + j * 32; for (const s of [-3, 3]) { b.ellipse(x + 6 + s, y + 5, 2.6, 4, '#e8f8ff'); b.rect(x + 5 + s, y + 1, 1, 9, '#2f6ad8'); } } b.rect(0, 0, 64, 2, '#a8dcff'); b.rect(0, 62, 64, 2, '#a8dcff'); }, { glow: 0.55 });
  deftex('carpLuz', b => { carpete(R('#0c4a34', '#148050', '#22b068', '#60e490', '#c8ffc8'), 47)(b); for (const y of [8, 40]) { b.poly([[18, y + 16], [32, y], [46, y + 16], [40, y + 16], [32, y + 7], [24, y + 16]], '#e8ffe0'); } }, { glow: 0.6 });
  deftex('nuvem', b => { const q = R('#4a3a98', '#6a58c0', '#9484e0', '#c0b4f8', '#ece6ff'); b.rect(0, 0, 64, 64, (x, y) => D.pick(q, 0.2 + U.fbm(x / 16, y / 16, 3, 4, 4) * 0.95, x, y, 1)); }, { glow: 0.55 });
  deftex('poltrona', b => { b.fill(0); face(b, 0, 40, 64, 24, CTN, 0.62, 0.3, { rx: 0 }); for (const x of [0, 32]) { b.roundRect(x + 2, 40, 28, 20, 4, (i, j) => D.pick(CTN, 0.8 - (j - 40) * 0.024 - Math.abs(i - x - 14) * 0.012, i, j)); b.rect(x, 44, 2, 20, X.preto[3]); b.rect(x + 30, 44, 2, 20, X.preto[1]); b.rect(x + 12, 46, 8, 5, X.ouro[3]); b.rect(x + 13, 47, 6, 1, X.ouro[1]); b.rect(x + 13, 49, 4, 1, X.ouro[1]); } b.rect(0, 61, 64, 3, X.preto[0]); });
  deftex('poltronaTopo', b => { face(b, 0, 0, 64, 64, CTN, 0.62, 0.5); for (const x of [0, 32]) { painel(b, x + 3, 4, 26, 56, CTN, 0.8, 0.56); b.rect(x, 0, 3, 64, X.madC[2]); b.rect(x + 29, 0, 3, 64, X.madC[1]); } });
  deftex('palcoLado', b => { b.fill(0); face(b, 0, 50, 64, 14, X.mad, 0.66, 0.3, { rx: 0, tex: veio(51, 0.3) }); b.rect(0, 50, 64, 1, X.madC[5]); b.rect(0, 51, 64, 1, X.madC[3]); for (let x = 7; x < 64; x += 16) { b.ellipse(x + 1, 57, 3, 3, X.ouro[1]); b.ellipse(x + 1, 57, 2, 2, '#fff4c0'); } }, { glow: (c, x, y) => (y > 54 && y < 60 && Math.hypot(((x - 7) & 15) - 0.5, y - 56.5) < 2.2 ? 1 : 0) });
  deftex('palcoTopo', b => { face(b, 0, 0, 64, 64, X.madC, 0.6, 0.6, { tex: veio(53, 0.26) }); for (let y = 0; y < 64; y += 16) { b.rect(0, y, 64, 1, X.madC[0]); b.rect(0, y + 1, 64, 1, X.madC[4]); } });

  /* ---------- cartazes e placas: imagens maiores presas na parede ---------- */
  const PL = F5.PL = {}, quadro = F5.quadro = (nome, w, h, fn, o = {}) => { PL[nome] = { fn: () => { const b = new Bmp(w, h); if (o.mold !== null) { painel(b, 0, 0, w, h, o.mold || X.madC, 0.75, 0.35); b.frame(0, 0, w, h, PAL.out); b.rect(3, 3, w - 6, h - 6, PAL.out); } fn(b, w, h); return b; } }; };
  F5.placa = n => { const q = PL[n]; if (!q.b) { q.b = q.fn(); let s = q.b; for (const k of ['m1', 'm2']) { const d = new Bmp(s.w >> 1, s.h >> 1); for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) { let r = 0, g = 0, l = 0, m = 0; for (let i = 0; i < 4; i++) { const c = s.px[(y * 2 + (i >> 1)) * s.w + x * 2 + (i & 1)]; if (c) { r += c & 255; g += (c >>> 8) & 255; l += (c >>> 16) & 255; m++; } } if (m > 1) d.px[y * d.w + x] = (0xff000000 | (((l / m) | 0) << 16) | (((g / m) | 0) << 8) | ((r / m) | 0)) >>> 0; } q.b[k] = d; s = d; } } return q.b; };
  const T3 = (b, L, x, y, c, lh = 11, o) => L.forEach((s, i) => b.text(s, x, y + i * lh, Array.isArray(c) ? c[i] : c, Object.assign({ align: 'center' }, o)));
  quadro('trabalhe', 112, 72, (b) => { b.gradV(4, 4, 104, 64, ['#1a1450', '#3a2a8a', '#7a4ab0', '#e07a90', '#ffb888']); b.ellipse(90, 18, 10, 10, '#fff0b0'); b.ellipse(86, 16, 9, 9, '#38298a'); for (const [x, y] of [[12, 12], [26, 24], [64, 9], [74, 28], [101, 32], [48, 15]]) b.set(x, y, '#ffffff'); b.rect(4, 56, 104, 12, '#140c30'); b.ellipse(78, 56, 24, 7, '#241a52'); b.rect(66, 44, 18, 12, '#0c0824'); b.rect(68, 46, 14, 8, '#80e0ff'); b.ball(56, 48, 6, 6, X.noite); T3(b, ['TRABALHE', 'ENQUANTO ELES'], 46, 9, ['#ffffff', '#ffe49a'], 11, { outline: '#1a1450' }); b.text('DORMEM.', 32, 34, '#ffffff', { align: 'center', outline: '#1a1450', scale: 1 }); });
  quadro('travesseiro', 84, 92, (b, w) => { painel(b, 4, 4, w - 8, 84, X.ouro, 0.8, 0.45); b.rect(8, 28, 68, 40, PAL.out); face(b, 9, 29, 66, 38, X.azulC, 0.5, 1, { rx: 0 }); b.roundRect(18, 37, 48, 26, 9, (x, y) => D.pick(X.papel, 1 - (y - 37) * 0.024 + (x < 26 ? -0.1 : 0), x, y)); b.line(30, 47, 36, 49, X.preto[2]); b.line(48, 49, 54, 47, X.preto[2]); b.rect(38, 54, 8, 2, '#c86a80'); b.rect(39, 56, 6, 1, '#c86a80'); T3(b, ['FUNCIONÁRIO', 'DO MÊS'], w / 2, 8, '#5a2c08', 10); T3(b, ['TRAVESSEIRO'], w / 2, 74, '#5a2c08'); }, { mold: X.mad });
  quadro('energia', 112, 72, (b) => { face(b, 4, 4, 104, 64, X.papel, 1, 0.86); b.text('ENERGIA DA EQUIPE', 56, 8, '#2850a8', { align: 'center' }); b.line(16, 20, 16, 58, '#30406a'); b.line(16, 58, 98, 58, '#30406a'); let p = 24; for (let i = 0; i < 74; i++) { const y = i < 22 ? 24 + Math.sin(i * 0.5) * 1.5 : i < 40 ? 24 + (i - 22) * 0.35 : Math.min(55, 30 + (i - 40) * 1.5); b.line(18 + i, p, 19 + i, y, '#d02838', 2); p = y; } b.text('ALMOÇO', 62, 24, '#7a86a8'); b.line(58, 27, 54, 30, '#7a86a8'); b.text('8H', 14, 60, '#7a86a8'); b.text('14H', 84, 60, '#7a86a8'); }, { mold: X.alu });
  quadro('descaf', 84, 92, (b, w) => { face(b, 4, 4, w - 8, 84, X.verde, 0.6, 0.28, { rx: 0 }); T3(b, ['NOVO CAFÉ', 'PRESENÇA'], w / 2, 8, ['#d4f4b0', '#ffffff'], 11); b.roundRect(13, 34, 26, 38, 4, (x, y) => D.pick(X.alu, 0.95 - Math.abs(x - 22) * 0.045, x, y)); b.rect(13, 42, 26, 18, '#f0f0e0'); b.ball(26, 51, 6, 7, X.mad); b.line(24, 46, 28, 56, '#f0f0e0'); b.line(12, 70, 42, 34, '#e02838', 2); T3(b, ['100%', 'DESCA-', 'FEINADO'], 60, 34, ['#ffc83c', '#ffffff', '#ffffff'], 11); T3(b, ['0% SABOR'], w / 2 + 2, 76, '#ffc83c'); }, { mold: X.alu });
  quadro('dias', 112, 60, (b) => { face(b, 4, 4, 104, 52, X.ouro, 0.8, 0.6, { rx: 0 }); b.rect(4, 4, 104, 5, (x) => ((x >> 3) & 1 ? PAL.out : X.ouro[3])); b.rect(4, 51, 104, 5, (x) => ((x >> 3) & 1 ? PAL.out : X.ouro[3])); b.rect(9, 14, 24, 32, PAL.out); b.rect(10, 15, 22, 30, '#ffffff'); b.text('0', 21, 20, '#d02838', { align: 'center', scale: 3 }); T3(b, ['DIAS SEM', 'REUNIÃO', 'NESTE ANDAR'], 71, 14, '#3a1a08', 11); }, { mold: X.alu });
  quadro('voce', 112, 80, (b) => { face(b, 4, 4, 104, 72, X.papel, 0.95, 0.8); b.text('3º ANDAR', 56, 7, '#30406a', { align: 'center' }); for (const [x, y, w, h] of [[14, 20, 60, 34], [14, 54, 20, 14], [36, 54, 16, 14], [56, 54, 18, 14]]) { b.frame(x, y, w, h, '#30406a'); b.rect(x + 1, y + 1, w - 2, h - 2, '#cfe0f4'); } for (const [x, y] of [[20, 26], [48, 26], [48, 40]]) b.rect(x, y, 18, 9, '#5cb4a8'); b.ellipse(26, 60, 3, 3, '#e02838'); T3(b, ['VOCÊ', 'ESTÁ', 'AQUI'], 92, 20, '#d02838', 10); b.text('(INFELIZMENTE)', 106, 66, '#7a86a8', { align: 'right' }); }, { mold: X.alu });
  quadro('silencio', 112, 60, (b) => { face(b, 4, 4, 104, 52, X.noite, 0.5, 0.25, { rx: 0 }); b.ellipse(22, 28, 13, 13, '#fff0b0'); b.ellipse(17, 25, 12, 12, X.noite[2]); b.text('Z', 34, 12, '#b4a8f8'); T3(b, ['SILÊNCIO!', 'SONECA', 'ESTRATÉGICA'], 72, 12, ['#ffffff', '#ffe49a', '#ffe49a'], 12); }, { mold: X.mad });
  quadro('copa', 104, 60, (b) => { face(b, 4, 4, 96, 52, X.papel, 1, 0.86); T3(b, ['LAVE A SUA', 'CANECA'], 52, 10, '#2850a8', 11); b.text('ASS.: A PIA', 52, 38, '#d02838', { align: 'center' }); b.rect(14, 34, 76, 1, '#98b6e8'); }, { mold: X.alu });
  quadro('email', 112, 48, (b) => { face(b, 4, 4, 104, 40, X.azul, 0.45, 0.3, { rx: 0 }); T3(b, ['ESTA PLACA PODIA', 'SER UM E-MAIL'], 56, 13, ['#ffffff', '#ffe49a'], 12); }, { mold: X.alu });
  quadro('palestra', 150, 46, (b) => { face(b, 0, 0, 150, 46, CTN, 0.62, 0.45, { rx: 0 }); b.frame(0, 0, 150, 46, X.ouro[3]); b.frame(2, 2, 146, 42, X.ouro[1]); T3(b, ['HOJE NO AUDITÓRIO:', '"COMO FICAR ACORDADO"', 'COM O COORDENADOR'], 75, 7, ['#ffe49a', '#ffffff', '#ffe49a'], 12); }, { mold: null });
  quadro('arquivo', 112, 48, (b) => { face(b, 4, 4, 104, 40, X.papelao, 0.9, 0.7, { rx: 0 }); T3(b, ['ARQUIVO MORTO', '(DE SONO)'], 56, 13, ['#3c2424', '#8a3020'], 12); }, { mold: X.aco });
  // indicações penduradas no teto
  const seta = (nome, txt, ramp, dir) => quadro(nome, 96, 26, (b, w, h) => { b.rect(0, 0, w, h, PAL.out); painel(b, 1, 1, w - 2, h - 2, ramp, 0.6, 0.4); b.text(txt, dir < 0 ? 54 : dir > 0 ? 42 : 48, 9, '#ffffff', { align: 'center' }); if (dir) { const x = dir < 0 ? 12 : 84, k = dir < 0 ? -1 : 1; b.poly([[x - 5 * k, 6], [x + 5 * k, 13], [x - 5 * k, 20]], C.of('#ffe49a')); } }, { mold: null });
  seta('pElev', 'ELEVADOR', X.azul, 0); seta('pBaias', 'BAIAS', X.teal, 0); seta('pXerox', 'XEROX', X.roxo, 0); seta('pCPD', 'CPD', X.teal, 0); seta('pCopa', 'COPA', X.mad, 0); seta('pVigia', 'VIGILÂNCIA', X.azul, 0); seta('pReuniao', 'REUNIÃO', X.roxo, 0); seta('pAudit', 'AUDITÓRIO', CTN, 0); seta('pSoneca', 'SONECÁRIO', X.noite, 0);
  // slides do Coordenador: azul de projetor, com um vão transparente para passar
  const SLIDES = [['SINERGIA', '400% MAIS', 'QUE ANTES DO ZERO'], ['ALINHAMENTO', 'DO ALINHAMENTO', '(PARTE 1 DE 40)'], ['PRÓXIMOS PASSOS', '1. FECHAR O OLHO', '2. VER ITEM 1'], ['DÚVIDAS?', 'NÃO.', 'PRÓXIMO SLIDE']], slidesB = []; F5.SLIDES = SLIDES;
  F5.slide = i => slidesB[i] || (slidesB[i] = (() => { const b = new Bmp(148, 58), rp = [X.azul, X.verde, X.verm, X.roxo][i]; b.rect(0, 0, 148, 58, '#0c1430'); b.gradV(2, 2, 144, 54, ['#f4f8ff', '#d4e2fc', '#a8c0f0']); b.rect(2, 2, 144, 13, (x, y) => D.pick(rp, 0.7 - (y - 2) * 0.03, x, y)); b.text(SLIDES[i][0], 74, 5, '#ffffff', { align: 'center' }); b.text(SLIDES[i][1], 74, 21, '#1c2c60', { align: 'center' }); b.text(SLIDES[i][2], 74, 34, '#3a5090', { align: 'center' }); b.rect(12, 47, 124, 1, '#7a90c8'); b.rect(12, 49, 20 + i * 26, 3, rp[3]); b.rect(3, 3, 142, 1, '#ffffff'); return b; })());
  // telão do auditório
  quadro('telao', 176, 100, (b) => { b.rect(0, 0, 176, 100, PAL.out); painel(b, 1, 1, 174, 98, X.preto, 0.8, 0.3); b.gradV(6, 6, 164, 88, ['#dce8ff', '#b8ccf4', '#98b0e4']); b.text('RESULTADOS DO TRIMESTRE', 88, 13, '#24346a', { align: 'center' }); for (let i = 0; i < 6; i++) { const h = [38, 32, 27, 18, 9, 3][i]; b.rect(24 + i * 22, 78 - h, 15, h, (x, y) => D.pick(X.verm, 0.8 - (y - 78 + h) / h * 0.4, x, y)); b.rect(24 + i * 22, 78 - h, 15, 1, '#ffffff'); } b.line(18, 78, 158, 78, '#24346a', 2); b.text('ZZZ', 146, 62, '#7a4ab0', { align: 'center', scale: 1 }); b.text('FONTE: SONHO MEU', 88, 84, '#4a5a90', { align: 'center' }); }, { mold: null });
  /* =========================================================
     5. PANORAMAS (hy = linha do horizonte; volta = ângulo que a imagem cobre)
     ========================================================= */
  const PW = 930, PH = 200, HY = 120;
  // pinta dando a volta na emenda
  const pt = (b, x, y, c) => { if (y < 0 || y >= PH) return; x = Math.round(x) % PW; b.px[(y | 0) * PW + (x < 0 ? x + PW : x)] = typeof c === 'number' ? c : C.of(c); };
  const nuvemP = (b, cx, cy, w, h, R4, seed, k = 1) => { // nuvem fofa de base reta
    const r = U.rng(seed), L = []; for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9 - 0.5, q = 1 - Math.abs(t) * 1.5; L.push([cx + t * w, cy - h * 0.2 * q - r() * 2, w * (0.09 + 0.09 * q) + r() * 3, h * (0.3 + 0.6 * q) * (0.75 + r() * 0.4)]); }
    for (let y = Math.floor(cy - h * 1.4); y <= cy; y++) for (let x = Math.floor(cx - w * 0.7); x < cx + w * 0.7; x++) { let best = -1; for (const [a, d, p, q] of L) { const nx = (x + 0.5 - a) / p, ny = (y + 0.5 - d) / q, m = nx * nx + ny * ny; if (m < 1) { const z = Math.sqrt(1 - m), l = 0.42 + (-nx * 0.42 - ny * 0.72 + z * 0.4) * 0.6 - Math.max(0, (y - cy + h * 0.32) / h) * 0.8; if (l > best) best = l; } } if (best > -1 && (k >= 1 || D.on(x, y, k))) pt(b, x, y, D.pick(R4, best, x, y, 1)); }
  };
  // cidade às 14h, vista do 3º andar
  KA.art.def('f5:cidade', () => {
    const b = new Bmp(PW, PH), r = U.rng(1404); b.gradV(0, 0, PW, HY + 6, ['#2c62c8', '#4c8ee8', '#84c0fc', '#c0e6ff', '#fdeccc'], { steps: 22 });
    const NB = R('#8ab0e0', '#b4d2f4', '#dceeff', '#ffffff'); for (const [x, y, w, h, s] of [[90, 58, 130, 34, 1], [270, 30, 90, 22, 2], [420, 66, 150, 36, 3], [610, 40, 100, 26, 4], [770, 72, 140, 32, 5], [880, 26, 80, 18, 6]]) nuvemP(b, x, y, w, h, NB, s);
    // morros e antena
    const MO1 = R('#7c98cc', '#98b4e0', '#b4cef0'), MO2 = R('#5a86a8', '#6ea0b0', '#8cbcb8'), PQ = R('#2c5a48', '#3a7a50', '#58a058'), TE = R('#7a2c24', '#a84a34', '#d8744c', '#f4a070');
    for (let x = 0; x < PW; x++) { const a = (x / PW) * U.TAU, h = 17 + Math.sin(a * 2 + 1) * 8 + Math.sin(a * 5) * 4 + Math.sin(a * 11 + 2) * 1.6, h2 = 9 + Math.sin(a * 3 + 4) * 5 + Math.sin(a * 8) * 2; for (let y = HY - h; y < HY + 8; y++) pt(b, x, y, D.pick(MO1, 0.95 - (y - HY + h) * 0.03, x, y | 0, 1)); for (let y = HY - h2; y < HY + 8; y++) pt(b, x, y, D.pick(MO2, 0.95 - (y - HY + h2) * 0.05, x, y | 0, 1)); }
    for (const x of [212, 676]) { for (let y = 78; y < 102; y++) pt(b, x, y, y % 6 < 3 ? '#e8705a' : '#f4f0f0'); for (let k = -2; k <= 2; k++) pt(b, x + k, 88, '#c8d0e8'); }
    // prédios em três distâncias
    const predio = (x, w, top, base, rp, o) => { const lado = Math.max(2, w >> 2); for (let y = top; y < base; y++) for (let i = 0; i < w; i++) { const s = i >= w - lado; let t = (s ? 0.3 : 0.74) - (y - top) * 0.0022; pt(b, x + i, y, D.pick(rp, t, x + i, y, 0.5)); } for (let i = 0; i < w; i++) pt(b, x + i, top, rp[rp.length - 1]);
      if (o.jan) for (let y = top + 4; y < base - 3; y += o.jan[1]) for (let i = 2; i < w - 2; i += o.jan[0]) { if (i + 1 >= w - lado && i < w - lado) continue; const h = U.hash2(x + i, y, 3), c = h > 0.9 ? '#ffe9a0' : h > 0.45 ? o.vid[1] : o.vid[0]; pt(b, x + i, y, c); pt(b, x + i + 1, y, c); pt(b, x + i, y + 1, o.vid[0]); pt(b, x + i + 1, y + 1, o.vid[0]); if (o.det && h > 0.62 && h < 0.7) { pt(b, x + i, y + 3, '#e8eef8'); pt(b, x + i + 1, y + 3, '#a8b4cc'); } } };
    let x = 0; while (x < PW) { const w = Math.min(PW - x, 9 + r.int(15)), h = 14 + r() * r() * 58; predio(x, w, Math.round(HY - h), HY + 10, R('#7490c4', '#88a6d6', '#a0bee8', '#bcd6f6'), { jan: [3, 4], vid: ['#6c8ac0', '#94b4e2'] }); x += w; }
    const CR = ['#e0b088', '#d88a78', '#c8b4a0', '#8cb4b0', '#e4cc98', '#a898c0', '#d0785c'].map(c => C.ramp(c, 5, { dark: 0.3, light: 0.14 })); x = 0;
    while (x < PW) { const w = Math.min(PW - x, 16 + r.int(24)), h = r.chance(0.2) ? 44 + r.int(30) : 4 + r.int(32), top = HY - h; if (r.chance(0.2) || w < 14) { x += w; continue; } const rp = r.pick(CR); predio(x, w, top, HY + 30, rp, { jan: [4 + r.int(2), 6 + r.int(2)], vid: ['#38608c', '#78b0dc'], det: true });
      const q = r(); if (q < 0.42) { const a = x + 3 + r.int(Math.max(1, w - 14)); for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) pt(b, a + i, top - 8 + j, j < 2 ? (i > 0 && i < 7 ? '#8ad0f4' : '#4a9ad4') : i < 5 ? '#3a88cc' : '#2464a0'); pt(b, a, top - 1, '#4a4a60'); pt(b, a + 7, top - 1, '#4a4a60'); } // caixa d'água
      else if (q < 0.68) { const a = x + (w >> 1); for (let j = 0; j < 12; j++) pt(b, a, top - j, '#4a5070'); for (let i = -3; i <= 3; i++) pt(b, a + i, top - 9, '#4a5070'); for (let i = -2; i <= 2; i++) pt(b, a + i, top - 6, '#4a5070'); } // antena
      else if (q < 0.86 && w > 22) { for (let i = 0; i < w - 8; i++) pt(b, x + 4 + i, top - 7, '#6a6078'); for (let i = 0; i < 3; i++) { const c = ['#f8f4f0', '#e8605a', '#ffd050', '#58a0e0'][r.int(4)]; for (let j = 0; j < 5; j++) for (let k = 0; k < 4; k++) pt(b, x + 6 + i * 6 + k, top - 6 + j, c); } } // varal
      x += w + (r.chance(0.25) ? 6 : 0); }
    // árvores do parque e telhados perto
    for (let i = 0; i < PW; i++) { const h = 6 + Math.sin(i * U.TAU / PW * 6) * 4; for (let y = HY + h + 14; y < PH; y++) pt(b, i, y, D.pick(PQ, 0.7 - (y - HY) * 0.006, i, y, 1)); }
    for (let i = 0; i < 84; i++) { const cx = r() * PW, cy = HY + 14 + r() * 14, q = 5 + r() * 6, rp = r.chance(0.12) ? R('#8a3a70', '#c060a0', '#f0a0d0') : r.pick([R('#1c4a40', '#2c7048', '#4c9c4c', '#8cc85c'), R('#1c5038', '#38803c', '#68ac44', '#b0dc64')]); for (let y = -q; y <= q; y++) for (let k = -q; k <= q; k++) { const m = (k * k + y * y) / (q * q); if (m < 1) pt(b, cx + k, Math.round(cy + y), D.pick(rp, 0.55 - (k + y * 1.4) / q * 0.32, Math.round(cx + k), Math.round(cy + y), 1)); } }
    x = 4; while (x < PW - 30) { const w = 26 + r.int(26); if (r.chance(0.5)) { const top = HY + 24 + r.int(10); predio(x, w, top, PH, r.pick(CR), { jan: [6, 8], vid: ['#30507c', '#70a8d8'] }); for (let j = 0; j < 7; j++) for (let i = -2 + j; i < w + 2 - j; i++) pt(b, x + i, top - j, D.pick(TE, 0.7 - (i / w) * 0.4 + ((i & 3) === 0 ? -0.2 : 0), x + i, top - j)); } x += w + 4; }
    // dirigível da firma: até o céu faz propaganda
    const dx = 520, dy = 44; for (let y = -13; y <= 13; y++) for (let i = -42; i <= 42; i++) { const m = (i * i) / 1764 + (y * y) / 169; if (m < 1) pt(b, dx + i, dy + y, D.pick(X.verm, 0.72 - y * 0.034 + (Math.abs(y) < 1 ? 0.1 : 0), i + 60, y + 20, 0.8)); } for (let j = -10; j <= 10; j++) for (let i = 0; i < 12 - Math.abs(j); i++) pt(b, dx + 34 + i, dy + j, i > 9 - Math.abs(j) ? X.verm[1] : X.verm[2]); for (let j = 0; j < 5; j++) for (let i = -9; i < 9; i++) pt(b, dx + i, dy + 14 + j, j === 0 ? '#4a3a40' : i % 4 === 0 ? '#ffe9a0' : '#7a5a50'); b.text('VOLTE JÁ', dx - 4, dy - 4, '#fff4d8', { align: 'center' });
    return Object.assign(b, { hy: HY, volta: Math.PI });
  });
  // o sonho do Coordenador: noite violeta, lua de touca e mar de nuvens
  let b2 = null, r2 = null; // tela e sorteio que passam de uma etapa para a outra
  const N1 = R('#5a3aa0', '#8a58c4', '#bc80dc', '#eab0ec', '#ffd8f4'), N2 = R('#3a2a90', '#6448bc', '#9474dc', '#c8a8f8', '#f4e4ff');
  const longe = (de, ate) => () => { const b = b2, r = r2; for (let i = de; i < ate; i++) nuvemP(b, i * 104 + r() * 30, HY + 2 + r() * 6, 120 + r() * 40, 22 + r() * 14, N1, 40 + i); return b; };
  const perto = (de, ate) => () => { const b = b2, r = r2; for (let i = de; i < ate; i++) nuvemP(b, i * 118 + 40 + r() * 30, HY + 24 + r() * 6, 150, 26 + r() * 8, N2, 60 + i); return b; };
  const mar = (de, ate) => () => { const b = b2; for (let i = de; i < ate; i++) { const a = (i * U.TAU) / PW, on = Math.sin(a * 9) * 4, nx = Math.cos(a) * 14, ny = Math.sin(a) * 14; for (let y = HY + 14; y < PH; y++) { const k = y - HY - 14 - on; if (k > 6) pt(b, i, y, D.pick(N2, 0.75 - k * 0.006 + U.noise(nx, ny + y / 9, 3) * 0.2, i, y, 1)); } } return b; };
  defPartes('sonho', [() => { // céu, estrelas e ZZZ de constelação
    const b = b2 = new Bmp(PW, PH), r = r2 = U.rng(77); b.gradV(0, 0, PW, HY + 10, ['#0c0630', '#1c1058', '#3a1e86', '#6a34a8', '#b05ac0', '#f49ac8'], { steps: 26 });
    for (let i = 0; i < 260; i++) { const x = r() * PW, y = Math.floor(r() * r() * 108), q = r(); pt(b, x, y, q < 0.6 ? '#8a7ad8' : '#ffffff'); if (q > 0.93) { for (const [p, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pt(b, x + p, y + z, '#b4a8f8'); } }
    for (const [zx, zy, s] of [[190, 34, 15], [770, 22, 12], [120, 74, 8]]) { const L = [[0, 0], [1, 0], [0, 1], [1, 1]]; for (let k = 0; k <= 12; k++) { if (k % 2 === 0) { pt(b, zx + s * k / 12, zy, '#8a7ad8'); pt(b, zx + s * k / 12, zy + s, '#8a7ad8'); pt(b, zx + s - s * k / 12, zy + s * k / 12, '#8a7ad8'); } } for (const [p, q] of L) { pt(b, zx + p * s, zy + q * s, '#ffffff'); pt(b, zx + p * s + 1, zy + q * s, '#ffe9a0'); pt(b, zx + p * s, zy + q * s + 1, '#ffe9a0'); } }
    return b;
  }, () => { // lua dorminhoca
    const b = b2;
    const mx = 465, my = 58, mr = 34, LU = R('#c08a4a', '#e8b860', '#ffdc88', '#fff2c0', '#ffffff'); for (let y = -mr - 10; y <= mr + 10; y++) for (let x = -mr - 10; x <= mr + 10; x++) { const d = Math.hypot(x, y); if (d < mr) pt(b, mx + x, my + y, D.pick(LU, 0.62 - (x + y * 1.3) / mr * 0.26 - U.fbm((x + 60) / 9, (y + 60) / 9, 2, 5) * 0.22 + 0.08, x + 60, y + 60, 1)); else if (d < mr + 9 && D.on(x + 60, y + 60, 0.5 - (d - mr) / 18)) pt(b, mx + x, my + y, C.mix(b.get(mx + x, my + y), '#ffd890', 0.4)); }
    for (const s of [-1, 1]) for (let k = -6; k <= 6; k++) { const y = 3 - Math.round((k * k) / 14); pt(b, mx + s * 12 + k, my + 2 + y, '#7a4a28'); pt(b, mx + s * 12 + k, my + 3 + y, '#7a4a28'); } for (let k = -4; k <= 4; k++) { pt(b, mx + k, my + 15 + Math.round((k * k) / 9), '#a04a50'); } for (const s of [-1, 1]) for (let y = -2; y <= 2; y++) for (let x = -4; x <= 4; x++) if (x * x / 16 + y * y / 4 < 1 && D.chk(x + 9, y + 9)) pt(b, mx + s * 20 + x, my + 11 + y, '#f0908a');
    for (let j = 0; j < 30; j++) { const w = 30 - j * 0.86, cx = mx - 6 + j * j * 0.045; for (let i = -w * 0.8; i < w * 0.8; i++) pt(b, cx + i, my - 22 - j, D.pick(X.azul, 0.62 - (i / w) * 0.3 + ((j >> 3) & 1 ? 0.2 : 0), Math.round(cx + i), j, 0.8)); } for (let i = -27; i <= 27; i++) for (let j = 0; j < 7; j++) pt(b, mx + i, my - 24 + j + Math.round(i * i * 0.008), D.pick(X.papel, 0.95 - j * 0.1 - Math.abs(i) * 0.006, i + 40, j)); for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (x * x + y * y < 36) pt(b, mx + 38 + x, my - 50 + y, D.pick(X.papel, 0.7 - (x + y) * 0.05, x + 9, y + 9));
    return b;
  }, longe(0, 2), longe(2, 4), longe(4, 6), longe(6, 9), perto(0, 2), perto(2, 4), perto(4, 6), perto(6, 8), mar(0, 232), mar(232, 465), mar(465, 698), mar(698, PW), () => { // travesseiros passeando
    const b = b2; b2 = r2 = null;
    for (const [x, y, s] of [[300, 70, 1], [640, 84, 0.8], [30, 50, 0.9], [850, 62, 1]]) for (let j = -6; j <= 6; j++) for (let i = -11; i <= 11; i++) { const q = Math.pow(Math.abs(i / 11), 3) + Math.pow(Math.abs(j / 6), 3); if (q < 1) pt(b, x + i * s, Math.round(y + j * s + i * 0.25), D.pick(X.papel, 0.75 - (i + j * 2) * 0.02, i + 20, j + 20)); }
    return Object.assign(b, { hy: HY, volta: Math.PI });
  }], L => L[0]);
  /* =========================================================
     6. GENTE: dorme em pé, de olheira e pele de alface; com café, volta ao normal
     ========================================================= */
  const LK = KA.look, HM = KA.human.M, col = KA.human.col, A0 = KA.anim, S = Math.sin, CO = Math.cos, TAU = U.TAU;
  F5.UN = 0.0186;                                   // tamanho no mundo de 1 unidade do boneco
  const bolsas = LK.zumbi(0).headFn, PZ = LK.zumbi(0).skin;
  const semCache = (L, m) => { const q = Object.assign({}, L, m); delete q._full; return q; };
  const zumb = L => { const hf = L.headFn; return semCache(L, { skin: PZ, headFn: (m, l, f, M) => { if (hf) hf(m, l, f, M); bolsas(m, l, f, M); } }); };
  const vm = mat(['#8a1c28', '#d8303a', '#ff7a60'], { noLine: true }), br = mat(PAL.white, { dither: 0.3 }), azC = mat(['#1c3a8a', '#2e62d8', '#7ab0ff'], { prio: 1.4, noLine: true }), PRT = HM.black, MT = mat(PAL.metal, { gloss: 0.45 });
  // crachá pendurado
  const cracha = (m, L) => { m.part(); const z = L.torso[2] + 0.5; for (const s of [-1, 1]) m.limb(s * 2.6, L.shY + 0.6, z - 2.2, 0, L.bellyY + 1, L.belly[2] + 0.7, 0.42, 0.42, azC, { id: m.pid }); m.box(0, L.bellyY - 0.8, L.belly[2] + 1.0, 3.6, 4.2, 0.6, br); m.box(0, L.bellyY - 0.4, L.belly[2] + 1.4, 1.8, 1.7, 0.3, mat(['#7c2c0c', '#d86a1e', '#ffb045'], { prio: 2, noLine: true })); };
  const fone = (m, L) => { const x = L.head[0] / 8.6, y = L.head[1] / 8.8; m.part(); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI, c = ((i + 1) / 9) * Math.PI; m.limb(CO(a) * 9.8 * x, S(a) * 10.8 * y, -0.4, CO(c) * 9.8 * x, S(c) * 10.8 * y, -0.4, 1.1 * x, 1.1 * x, PRT, { id: m.pid }); } for (const s of [-1, 1]) { m.part(); m.ball(s * 9.7 * x, -0.4, 0, [2.2 * x, 3.6 * y, 3.4 * x], mat(['#0a4a3a', '#18a070', '#60f0a8'], { gloss: 0.3 })); } };
  const viseira = (m, L) => { const x = L.head[0] / 8.6, y = L.head[1] / 8.8, v = mat(['#0a4a20', '#1c8a3a', '#48d060', '#b8ffa0'], { gloss: 0.5 }); m.part(); m.ball(0, 3.4 * y, -0.2, [9 * x, 3.4 * y, 9 * x], v, { paint: (a, c) => (c > 0.55 || c < -0.55 ? false : null) }); m.part(); m.ball(0, 4.0 * y, 7.2 * x, [7.2 * x, 0.9 * y, 6.2 * x], v); };
  const FC = F5.FC = {
    a: semCache(LK.colega(0), { shirt: ['#7d88ac', '#aeb9d6', '#dce4f4', '#f6f9ff'] }),
    b: semCache(LK.colega(21), { torsoFn: cracha, skirt: 0 }),
    t: semCache(LK.colega(22), { shirt: ['#0e0e1c', '#1e2036', '#363a5a', '#5a6088'], headFn: fone, glasses: '#50d0ff', torsoFn: cracha }),
    f: semCache(LK.colega(16), { headFn: viseira, hairFn: null, hair: 'side' }),
    c: LK.colega(12),
    g: semCache(LK.ademir, { hairCol: '#241c24', mustache: ['#120e16', '#241c28', '#3e3444', '#5c5064'], brow: '#241c24', shirt: C.ramp('#b89a5a', 5, { dark: 0.3, light: 0.18 }), pants: ['#241814', '#3e2c22', '#5e4634', '#80644c'], skin: ['#5e2e22', '#8a4a32', '#b87048', '#dc9c6c', '#f4c89c'] }),
    j: LK.junior,
    s: LK.colega(18),
  };
  // objetos nas mãos (o eixo y do braço aponta para o ombro: nivela() endireita)
  const caneca = ang => m => { m.push().rx(ang); m.tr(0, 1.4, 2.6); m.part(); m.limb(0, -2, 0, 0, 1.6, 0, 2.3, 2.5, br, { paint: (h, x, y) => (y > 0.5 ? false : h > 0.3 && h < 0.7 ? vm : null) }); m.cyl(0, 2.2, 0, 2.3, 0.5, 'y', br, mat(['#2a120a', '#4a2412'], { noLine: true })); m.pop(); };
  const ratoFio = q => m => { const a = q * TAU; m.push().rx(150); m.part(); m.limb(0, 0, 0, CO(a) * 7, 6 + S(a) * 6, 0, 0.36, 0.36, PRT, { id: m.pid }); m.ball(CO(a) * 7.6, 7 + S(a) * 6.6, 0, [2.6, 3.2, 1.9], mat(['#a8a8c0', '#dcdcec', '#ffffff'], { gloss: 0.4 })); m.ball(CO(a) * 7.6, 8.6 + S(a) * 6.6, 1.2, 0.9, vm); m.pop(); };
  const PG = mat(['#8a3060', '#d0608c', '#ff9ab8', '#ffd0dc'], { gloss: 0.25 });
  const porquinho = m => { m.push().rx(150); m.tr(0, 3, 0); m.part(); m.ball(0, 0, 0, [4.4, 3.8, 5.4], PG); m.part(); m.ball(0, 0.2, 5.2, [1.8, 1.5, 1.1], PG); for (const s of [-1, 1]) { m.part(); m.ball(s * 2.2, 3.6, 2.4, [1, 1.5, 0.8], PG); m.ball(s * 1.7, 1.6, 4.4, 0.55, HM.pupil); m.limb(s * 2.2, -2.6, 2.6, s * 2.2, -4.6, 2.6, 1, 0.9, PG); m.limb(s * 2.2, -2.6, -2.6, s * 2.2, -4.6, -2.6, 1, 0.9, PG); } m.part(); m.box(0, 3.7, -0.4, 0.8, 0.5, 2.8, HM.pupil); m.pop(); };
  const zz = (t, o = {}) => { const p = A0.zombie.fn(t), s = S(t * TAU); p.lR = [26 * s, 5, 12 + 30 * Math.max(0, CO(t * TAU))]; p.lL = [-26 * s, 5, 12 + 30 * Math.max(0, -CO(t * TAU))]; p.face = { eyes: 'half', mouth: 'o', brow: 0.7 }; return Object.assign(p, o); };
  const AN = {
    anda: { n: 4, fps: 6, fn: t => zz(t) },
    anda2: { n: 4, fps: 6, fn: t => { const s = S(t * TAU), p = zz(t); p.aR = [10 + 10 * s, 16, 20]; p.aL = [88 + 6 * s, 2, 8]; p.head = [s * 8, 16, -22]; p.side = -9 + s * 5; return p; } },
    cochila: { n: 2, fps: 2, fn: t => ({ y: -0.4 - t, lean: 12, side: t * 6 - 3, aR: [4, 8, 6], aL: [4, 8, 6], lR: [2, 6, 6], lL: [2, 6, 6], head: [0, 34 + t * 5, 8], face: { eyes: 'closed', mouth: 'o' } }) },
    boceja: { n: 2, fps: 5, fn: t => ({ y: 0.4, lean: -10, side: t ? 4 : -4, aR: [140, 34 + t * 10, 24], aL: [140, 34 + t * 10, 24], armK: 1.2, lR: [2, 9, 6], lL: [2, 9, 6], head: [0, -20, 0], face: { eyes: 'closed', mouth: 'scream', brow: 0.9 } }) },
    agarra: { n: 1, fn: () => ({ y: -1, lean: 30, aR: [104, -10, 4], aL: [104, -10, 4], armK: 1.35, lR: [34, 6, 24], lL: [-20, 6, 24], head: [0, -16, 0], face: { eyes: 'half', mouth: 'scream', brow: -0.6 } }) },
    leva: { n: 1, fn: () => ({ y: 0.3, lean: -20, aR: [60, 70, 40], aL: [50, 76, 44], lR: [30, 10, 20], lL: [8, 12, 30], head: [6, -14, 8], face: { eyes: 'wide', mouth: 'o', brow: 0.9 } }) },
    mira: { n: 4, fps: 12, fn: t => ({ y: 0.2, lean: -4, aR: [150, 22, 0], aL: [30, 26, 30], lR: [-6, 7, 6], lL: [10, 7, 10], head: [0, 0, 10], face: { eyes: 'half', mouth: 'grit', brow: -0.8 }, propR: ratoFio(t) }) },
    arremessa: { n: 1, fn: () => ({ y: -0.4, lean: 24, twist: -22, aR: [86, 2, 2], aL: [-24, 34, 30], lR: [-18, 6, 14], lL: [30, 6, 24], head: [10, -6, 0], face: { eyes: 'half', mouth: 'open', brow: -0.8 } }) },
    parado: { n: 1, fn: () => ({ aR: [40, 12, 84], aL: [4, 14, 14], lR: [2, 5, 4], lL: [2, 5, 4], head: [0, 0, 0], face: { mouth: 'grin' }, propR: caneca(124) }) },
    oi: { n: 4, fps: 4, fn: t => { const g = t === 0.5; return { y: S(t * TAU) * 0.3, aR: [40 + (g ? 32 : 0), g ? 2 : 12, g ? 108 : 84], aL: [4, 15, 16], lR: [2, 5, 4], lL: [2, 5, 4], head: [0, g ? -10 : 0, 0], face: g ? { eyes: 'closed', mouth: 'flat' } : { mouth: 'grin' }, propR: caneca(g ? 160 : 124) }; } },
    festa: { n: 4, fps: 8, fn: t => A0.cheer.fn(t) },
    mesa: { n: 1, fn: () => ({ y: -2.6, lean: 40, lR: [88, 7, 88], lL: [88, 7, 88], aR: [84, -10, 66], aL: [84, -10, 66], head: [20, 26, 12], face: { eyes: 'closed', mouth: 'o' } }) },
    digita: { n: 2, fps: 8, fn: t => { const p = A0.type.fn(t ? 0.25 : 0.75); p.face = { mouth: 'grin' }; return p; } },
    cad: { n: 1, fn: () => ({ y: -2.6, lean: 8, side: 6, lR: [86, 9, 84], lL: [80, 9, 70], aR: [10, 26, 10], aL: [10, 26, 10], head: [10, 24, 18], face: { eyes: 'closed', mouth: 'o' } }) },
    cadMira: { n: 2, fps: 10, fn: t => ({ y: -2.4, lean: 20 + t * 6, lR: [80, 10, 100], lL: [80, 10, 100], aR: [-20, 24, 40], aL: [-20, 24, 40], head: [0, -14, 0], face: { eyes: 'half', mouth: 'grit', brow: -0.8 } }) },
    cadVai: { n: 1, fn: () => ({ y: -2.4, lean: 14, lR: [96, 14, 20], lL: [96, 14, 20], aR: [120, 26, 6], aL: [120, 26, 6], armK: 1.2, head: [0, -12, 0], face: { eyes: 'half', mouth: 'scream' } }) },
    tonto: { n: 2, fps: 5, fn: t => ({ y: -2.8, lean: -14, side: t ? 10 : -10, lR: [80, 16, 60], lL: [74, 16, 50], aR: [12, 50, 14], aL: [12, 50, 14], head: [0, -16, t ? 18 : -18], face: { eyes: 'x', mouth: 'o' } }) },
    vigia: { n: 2, fps: 2, fn: t => ({ y: -2.6, lean: -12, lR: [84, 12, 60], lL: [84, 12, 60], aR: [40, -14, 92], aL: [40, -14, 92], head: [0, 30 + t * 5, 12], face: { eyes: 'closed', mouth: 'o' } }) },
    corre: { n: 4, fps: 11, fn: t => { const p = A0.run.fn(t); p.aR = [150, 14, 20]; p.face = { eyes: 'angry', mouth: 'scream', brow: -1 }; return p; } },
  };
  // cadeira de escritório (o boneco senta em cima: opção "before" do modelo)
  const ESP = mat(['#1a1430', '#352a58', '#5a4a90', '#8a78c4'], { dither: 0.5 });
  const cadeira = F5.cadeiraM = m => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; m.part(); m.limb(0, 1.9, 0, CO(a) * 6.4, 1.2, S(a) * 6.4, 0.8, 0.7, MT, { id: m.pid }); m.ball(CO(a) * 6.6, 0.8, S(a) * 6.6, 1.05, PRT); } m.part(); m.limb(0, 1.6, 0, 0, 4, 0, 1, 1, MT); m.part(); m.ball(0, 4.2, 0.2, [6.6, 1.5, 6.4], ESP); m.part(); m.limb(0, 4, -5.6, 0, 9, -7, 0.8, 0.8, MT); m.part(); m.ball(0, 13, -7.2, [6.4, 6.4, 1.5], ESP); };
  // ator com dois tamanhos: de frente (perto e bonito) e de lado/costas (mais leve)
  const YW = [0, 45, 90, 135, 180];
  function ator(look, o = {}) {
    const mk = (s, w, h) => KA.actor(look, Object.assign({ s, w, h, oy: h - 7, ss: 2, trim: true, anims: AN }, o)), F = mk(2.3, 104, 112), T = mk(1.7, 80, 84), A = {
      // devolve o sprite; b.un = tamanho de 1 pixel no mundo
      foto(an, t, yi) { const q = yi < 2 ? F : T, b = q.get(an, t, YW[yi]); if (!b.un) b.un = F5.UN / q.opt.s; return b; },
      n: an => F.anim(an).n || 1, fps: an => F.anim(an).fps || 8,
      tarefas(L) { const r = []; for (const [an, ys] of L) for (const y of ys) for (let i = 0; i < A.n(an); i++) r.push(() => A.foto(an, i / A.n(an), y)); return r; },
    }; return A;
  }
  // roupa trocada = outra pessoa, de graça: cópia do sprite com rampas trocadas
  const troca = (A, look, novo) => { const mp = new Map(), par = (de, para) => { const p = col(de).ramp, q = col(para, typeof de === 'string' ? undefined : undefined).ramp; p.forEach((c, i) => mp.set(c, q[Math.min(q.length - 1, Math.round((i / (p.length - 1)) * (q.length - 1)))])); }; if (novo.shirt) par(look.shirt, novo.shirt); if (novo.pants) par(look.pants, novo.pants); const cc = new Map(); return { foto(an, t, yi) { const b = A.foto(an, t, yi); let q = cc.get(b); if (!q) { q = b.clone(); for (let i = 0; i < q.px.length; i++) { const v = mp.get(q.px[i]); if (v !== undefined) q.px[i] = v; } q.un = b.un; cc.set(b, q); } return q; }, n: A.n, fps: A.fps }; };
  const G5 = F5.G = {}, sent = { before: cadeira };
  for (const k of ['a', 'b', 't', 'f', 'j', 'g']) { G5['z' + k] = ator(zumb(FC[k])); G5['k' + k] = ator(FC[k]); }
  G5.zc = ator(zumb(FC.c), sent); G5.kc = ator(FC.c); G5.zv = ator(zumb(FC.g), sent); G5.zs = ator(zumb(FC.s), sent); G5.ks = ator(FC.s, sent); G5.zr = ator(zumb(FC.a), sent); G5.kr = ator(FC.a, sent);
  const V2 = { a: { shirt: C.ramp('#e8a048', 5, { dark: 0.3, light: 0.18 }), pants: ['#1a1a28', '#2e2e42', '#48485e', '#6a6a84'] }, b: { shirt: C.ramp('#48a8b8', 5, { dark: 0.3, light: 0.18 }), pants: ['#141828', '#242c48', '#3a4670', '#5a689a'] } };
  for (const k of ['a', 'b']) for (const q of ['z', 'k']) G5[q + k + '2'] = troca(G5[q + k], FC[k], V2[k]);
  // Kinhu no espelho do elevador
  const termicaM = F5.termicaM = (m, aberta) => { const XX = mat(['#6a1016', '#b01e24', '#e84038', '#ff8a6a'], { gloss: 0.35 }), Q = mat(['#f0d8a0', '#fff4d0'], { noLine: true, prio: 1.2 }), BK = mat(['#12121c', '#222232', '#3a3a50', '#5a5a74'], { gloss: 0.2 }), M2 = mat(PAL.metal, { gloss: 0.4 }); m.part(); m.limb(0, 3, 0, 0, 20, 0, 4.6, 4.6, XX, { paint: h => (Math.abs(h - 0.35) < 0.05 || Math.abs(h - 0.62) < 0.05 ? Q : null) }); m.part(); m.limb(0, 23, 0, 0, 25.4, 0, 3.4, 3.2, M2); m.part(); if (aberta) m.cyl(0, 25.8, 0, 2.6, 0.6, 'y', BK, mat(['#1e0c08', '#4a2010'], { noLine: true })); else m.limb(0, 26.4, 0, 0, 29.4, 0, 4.2, 3.9, M2); m.part(); m.limb(4.4, 7, 0, 8.4, 9, 0, 1, 1, BK, { id: m.pid }); m.limb(8.4, 9, 0, 8.4, 16, 0, 1, 1, BK, { id: m.pid }); m.limb(8.4, 16, 0, 4.4, 18, 0, 1, 1, BK, { id: m.pid }); };
  AN.espelho = { n: 1, fn: () => ({ aR: [58, 8, 62], aL: [48, 8, 70], lR: [2, 5, 4], lL: [2, 5, 4], face: { mouth: 'grin' }, propR: m => { m.push().rx(120).sc(0.42); m.tr(0, -9, 5); termicaM(m); m.pop(); }, propL: caneca(118) }) };
  AN.careta = { n: 1, fn: () => Object.assign(AN.espelho.fn(), { head: [0, 0, 12], face: { mouth: 'open', eyes: 'wide', brow: 0.7 } }) };
  G5.eu = ator(LK.kinhu);
  // quem precisa de quais quadros (só o que aparece no jogo)
  const T5 = [0, 1, 2, 3, 4], ACORDA = [['festa', [0]], ['oi', [0]], ['parado', [1, 2, 3, 4]]];
  const GT = {
    a: () => [...G5.za.tarefas([['anda', T5], ['boceja', [0]], ['agarra', [0]], ['leva', [0]], ['cochila', [0, 1]]]), ...G5.ka.tarefas(ACORDA)], b: () => [...G5.zb.tarefas([['anda2', T5], ['boceja', [0]], ['agarra', [0]], ['leva', [0]]]), ...G5.kb.tarefas(ACORDA)],
    t: () => [...G5.zt.tarefas([['anda', [0, 1]], ['mira', [0]], ['arremessa', [0]], ['leva', [0]]]), ...G5.kt.tarefas(ACORDA)], f: () => [...G5.zf.tarefas([['anda', [0, 1]], ['mira', [0]], ['arremessa', [0]], ['leva', [0]]]), ...G5.kf.tarefas(ACORDA)],
    j: () => [...G5.zj.tarefas([['cochila', T5], ['leva', [0]]]), ...G5.kj.tarefas(ACORDA)], c: () => [...G5.zc.tarefas([['cad', T5], ['cadMira', [0]], ['cadVai', [0, 1, 2]], ['tonto', [0]]]), ...G5.kc.tarefas(ACORDA)],
    g: () => [...G5.zv.tarefas([['vigia', [0, 1, 2]]]), ...G5.zg.tarefas([['corre', [0, 1, 2]], ['boceja', [0]], ['agarra', [0]], ['leva', [0]]]), ...G5.kg.tarefas(ACORDA)],
    m: () => [...G5.zs.tarefas([['mesa', T5]]), ...G5.ks.tarefas([['digita', T5]]), ...G5.zr.tarefas([['mesa', T5]]), ...G5.kr.tarefas([['digita', T5]])], e: () => G5.eu.tarefas([['espelho', [0, 1, 2]], ['careta', [0]]]),
  };
  F5.gente = s => [...(s || 'abtfjcgme')].flatMap(k => GT[k]());
  // o financeiro sacode um cofrinho em vez do mouse
  G5.zf = (() => { const o = Object.assign({}, AN, { mira: { n: 4, fps: 12, fn: t => ({ y: 0.2 + Math.abs(S(t * TAU)) * 0.6, lean: -6, aR: [150, 6 + S(t * TAU) * 10, 0], aL: [150, 6 - S(t * TAU) * 10, 0], lR: [2, 9, 6], lL: [2, 9, 6], head: [0, -8, S(t * TAU) * 8], face: { eyes: 'half', mouth: 'grit', brow: -0.8 }, propR: porquinho }) } }); return ator(zumb(FC.f), { anims: o }); })();

  /* ---------- Coordenador Sonâmbulo: touca, travesseiro e muito ronco ---------- */
  const TC = mat(X.azul, { dither: 0.5 }), TC2 = mat(R('#a8b4e8', '#dce4ff', '#ffffff')), PLW = mat(R('#8a86b8', '#bcb8dc', '#e8e6f8', '#ffffff'), { dither: 0.7 });
  const touca = (m, L) => { const x = L.head[0] / 8.6, y = L.head[1] / 8.8; m.part(); m.ball(0, 5 * y, -0.4, [9.4 * x, 3.2 * y, 9.2 * x], PLW, { paint: (a, c) => (c < -0.5 || c > 0.62 ? false : null) }); m.part(); const id = m.pid, P = [[0, 6.4, -0.6, 7.8], [1.6, 11, -1.6, 5.8], [5.4, 14.6, -2.6, 4.2], [10.4, 14.4, -3, 3], [14, 10.6, -2.6, 1.9]]; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; m.limb(a[0] * x, a[1] * y, a[2], b[0] * x, b[1] * y, b[2], a[3] * x, b[3] * x, TC, { id, paint: h => (h > 0.42 && h < 0.72 ? TC2 : null) }); } m.part(); m.ball(14.8 * x, 8.6 * y, -2.4, 2.9 * x, PLW); };
  const LCH = semCache(LK.chefe, { headFn: touca, shoe: ['#5a1a40', '#a03a70', '#e070a0', '#ffc0d8'], sole: ['#c8a0b0', '#ffe0ec'] });
  const trav = (q = 1) => m => { m.part(); const id = m.pid; m.push().tr(0, 5.6, 9.6).rx(-10).rz(8); m.ball(0, 0, 0, [9.6, 7.4 * q, 3.8], PLW, { id }); for (const a of [-1, 1]) for (const b of [-1, 1]) m.limb(a * 4.6, b * 3 * q, 0, a * 8.8, b * 6 * q, 0, 3, 1.3, PLW, { id }); m.pop(); };
  const boia = t => ({ y: S(t * TAU) * 0.5, lR: [18 + S(t * TAU) * 6, 8, 50], lL: [8 - S(t * TAU) * 6, 8, 34], fR: -26, fL: -30 });
  const CHA = {
    boia: { n: 4, fps: 4, fn: t => Object.assign(boia(t), { lean: 6, aR: [66, -20, 78], aL: [66, -20, 78], head: [0, 14 + S(t * TAU) * 3, 10], face: { eyes: 'closed', mouth: 'flat', brow: 0.4 }, fnTorso: trav() }) },
    puxa: { n: 2, fps: 6, fn: t => Object.assign(boia(t), { lean: -16, aR: [66, -20, 78], aL: [66, -20, 78], head: [0, -24, 0], face: { eyes: 'closed', mouth: 'scream', brow: 0.9 }, fnTorso: trav(1.12) }) },
    ronca: { n: 2, fps: 10, fn: t => Object.assign(boia(t), { lean: 26, aR: [58, -16, 60], aL: [58, -16, 60], head: [0, -10, t ? 4 : -4], face: { eyes: 'closed', mouth: 'scream', brow: -0.5 }, fnTorso: trav(0.86) }) },
    chama: { n: 2, fps: 5, fn: t => Object.assign(boia(t), { lean: -4, aR: [150, 30 + t * 16, 14], aL: [66, -20, 78], head: [0, 0, -10], face: { eyes: 'closed', mouth: 'open', brow: 0.6 }, fnTorso: trav() }) },
    aponta: { n: 2, fps: 5, fn: t => Object.assign(boia(t), { lean: 6, twist: -14, aR: [92, 20 + t * 8, 2], aL: [66, -20, 78], head: [6, 0, 6], face: { eyes: 'closed', mouth: 'grit', brow: -0.8 }, fnTorso: trav() }) },
    apanha: { n: 1, fn: () => Object.assign(boia(0.2), { lean: -22, aR: [70, 60, 30], aL: [60, -20, 78], head: [0, -20, -14], face: { eyes: 'x', mouth: 'o' }, fnTorso: trav() }) },
    caido: { n: 2, fps: 4, fn: t => ({ y: -7.6, lean: 10, side: t ? 7 : -7, lR: [88, 18, 10], lL: [84, 18, 14], aR: [10, 30, 16], aL: [10, 30, 16], head: [0, 6, t ? 16 : -16], face: { eyes: 'x', mouth: 'o' } }) },
    acorda: { n: 1, fn: () => ({ y: 0.2, lean: -6, aR: [70, 60, 90], aL: [70, 60, 90], lR: [2, 8, 4], lL: [2, 8, 4], head: [0, -6, 0], face: { eyes: 'wide', mouth: 'o', brow: 0.9 } }) },
    fala: { n: 2, fps: 6, fn: t => ({ aR: [40 + t * 14, 18, 84], aL: [6, 14, 18], lR: [2, 7, 4], lL: [2, 7, 4], head: [0, 0, t * 4], face: { mouth: t ? 'open' : 'smile' } }) },
    feliz: { n: 4, fps: 8, fn: t => A0.cheer.fn(t) },
  };
  const chefeA = KA.actor(LCH, { s: 3.2, w: 150, h: 168, oy: 150, ss: 2, trim: true, anims: CHA });
  F5.chefe = (an, t) => { const b = chefeA.get(an, t, 0); b.un = 0.0355 / 3.2; return b; }; F5.chefeN = an => CHA[an].n; F5.chefeF = an => CHA[an].fps || 6;
  F5.chefeTarefas = () => Object.keys(CHA).flatMap(a => Array.from({ length: CHA[a].n }, (_, i) => () => F5.chefe(a, i / CHA[a].n)));

  /* ---------- carneirinhos corporativos ---------- */
  function carneiro(m, P) {
    const la = mat(R('#6a62a8', '#a49cd4', '#dcd6f6', '#ffffff'), { dither: 0.8 }), pr = mat(R('#161020', '#2e2640', '#54486c', '#7c6e98'), { gloss: 0.2 }), rx = U.rng(4); m.push().tr(0, 9 + (P.y || 0), 0).rx(P.pitch || 0); m.part(); const id = m.pid; m.ball(0, 0, -1, [6, 5.4, 7.6], la, { id }); for (let i = 0; i < 22; i++) { const a = rx() * TAU, e = (rx() - 0.4) * 2.4, q = CO(e); m.ball(CO(a) * q * 5.4, S(e) * 4.8, S(a) * q * 7 - 1, 2.3 + rx() * 0.8, la, { id }); }
    for (const [x, z, g] of [[-3, 4, P.f || 0], [3, 4, P.f || 0], [-3, -6, P.t || 0], [3, -6, P.t || 0]]) { m.part().push().tr(x, -3.6, z).rx(-g); m.limb(0, 0, 0, 0, -4.4, 0, 1.35, 1.2, pr); m.pop(); }
    m.push().tr(0, 3, 7.4).rx(P.cab || 0); m.part(); m.ball(0, 0, 1, [3.4, 3.9, 4], pr); m.part(); for (const [x, y, z] of [[0, 3.6, 0.4], [-2.2, 2.9, 0.2], [2.2, 2.9, 0.2]]) m.ball(x, y, z, 2.2, la, { id: m.pid }); for (const s of [-1, 1]) { m.part(); m.limb(s * 2.8, 1.2, 0, s * 6.2, -0.2, -0.6, 1.4, 0.9, pr); m.part(); m.limb(s * 0.8, 0.8, 4.6, s * 2.4, 0.5, 4.1, 0.42, 0.42, HM.glint, { id: m.pid }); } m.ball(0, -1.6, 4.6, [1.2, 0.8, 0.6], mat(['#a86a80', '#e0a0b0'], { noLine: true, prio: 1.6 })); m.pop();
    m.part(); m.limb(0, 0.4, 6.6, 0, -4.2, 7.4, 0.8, 1.5, mat(['#8a1c28', '#d8303a', '#ff7a60'], { gloss: 0.2 })); m.pop(); return m;
  }
  const CNP = [{ y: -0.6, f: 10, t: -10, cab: 8 }, { y: 0, pitch: -14, f: 62, t: -58, cab: -8 }, { y: 0.4, pitch: 8, f: 46, t: -30, cab: 0 }];
  defPartes('carneiro', CNP.map(P => () => [0, 45, 90].map(yaw => { const m = new KA.Model(); carneiro(m, P); const b = m.render({ w: 60, h: 60, oy: 52, s: 2, ss: 2, yaw, pitch: 4, trim: true }); b.un = 0.0186 / 2; return b; })));
  /* =========================================================
     7. OBJETOS, ITENS E PROJÉTEIS (b.un = células do mundo por pixel)
     ========================================================= */
  const def = (n, fn) => KA.art.def('f5:' + n, fn), UN = F5.UN, com = (b, un) => { if (Array.isArray(b)) b.forEach(q => { q.un = un; }); else b.un = un; return b; };
  const obj = (n, fn, o = {}) => def(n, () => com(KA.photo(fn, Object.assign({ s: 2, ss: 2, pitch: 6, trim: true }, o)), (o.un || UN) / (o.s || 2)));
  const gira = (n, q, ys, fn, o = {}) => def(n, () => { const m = new KA.Model(); fn(m); return ys.map(yaw => com(m.render(Object.assign({ s: 2, ss: 2, pitch: 6, trim: true }, o, { yaw })), (o.un || UN) / (o.s || 2))); });
  const LF = mat(PAL.leaf, { dither: 0.7 }), VS = mat(X.verm, { gloss: 0.2 }), PLS = mat(R('#6a7490', '#a4b0c8', '#dce4f0', '#ffffff'), { gloss: 0.3 }), SC = (c, k = 0.5) => mat(c, { amb: k, noLine: true, dither: 0.2 }), OU = mat(X.ouro, { gloss: 0.5 }), MDR = mat(X.madC, { dither: 0.6 });
  obj('planta', m => { m.part(); m.limb(0, 1, 0, 0, 7, 0, 4.4, 5.6, VS); m.part(); m.cyl(0, 8, 0, 6, 1.6, 'y', VS, mat(X.mad)); const r = U.rng(6); for (let i = 0; i < 15; i++) { const a = i * 2.4, h = 13 + r() * 15, q = 5 + r() * 7; m.part(); const x = CO(a) * q, z = S(a) * q; m.limb(0, 8, 0, x * 0.5, h * 0.8, z * 0.5, 0.7, 0.9, LF, { id: m.pid }); m.limb(x * 0.5, h * 0.8, z * 0.5, x * 1.2, h + 1 - q * 0.35, z * 1.2, 2.4, 0.6, LF, { id: m.pid }); } }, { w: 72, h: 84, oy: 78 });
  obj('bebedouro', m => { m.part(); m.box(0, 11, 0, 11, 22, 11, PLS); m.part(); m.box(0, 15, 5.8, 7, 5, 0.6, PRT); m.box(-1.8, 16.4, 6.6, 1.4, 1.6, 1.4, SC(['#8a1c28', '#ff5040'])); m.box(1.8, 16.4, 6.6, 1.4, 1.6, 1.4, SC(['#1c3a8a', '#50a0ff'])); m.part(); m.cyl(0, 23, 0, 3, 2, 'y', PLS); m.part(); const ag = mat(R('#2a68b0', '#4c9ce0', '#8ccaf8', '#dcf4ff'), { gloss: 0.7, shine: 14 }); m.limb(0, 27, 0, 0, 35, 0, 5.2, 5.4, ag, { paint: h => (h > 0.3 && h < 0.36 ? SC(['#dcf4ff']) : null) }); }, { w: 40, h: 92, oy: 86 });
  obj('lixeira', m => { m.part(); m.limb(0, 1, 0, 0, 9, 0, 3.8, 4.6, mat(X.aco, { dither: 0.5 }), { paint: (h, x, y) => (y > 0.5 ? false : null) }); m.cyl(0, 10, 0, 4.7, 1, 'y', MT, PRT); const w = br; for (const [x, y, z] of [[-1.6, 11, 1], [1.8, 11.4, -0.6], [0.2, 12.4, 0.8], [8, 1.6, 5]]) m.ball(x, y, z, 1.9, w); }, { w: 44, h: 40, oy: 34 });
  obj('cuidado', m => { const y = mat(X.ouro, { dither: 0.3 }); m.part(); m.quad([-6, 0, 5], [6, 0, 5], [4.6, 20, 0.6], [-4.6, 20, 0.6], y, { two: true }); m.part(); m.quad([-6, 0, -5], [6, 0, -5], [4.6, 20, -0.6], [-4.6, 20, -0.6], y, { two: true }); }, { w: 40, h: 52, oy: 47, post: b => { b.text('ZZ', 20, 13, '#3a1a08', { align: 'center' }); b.text('SONO', 20, 24, '#3a1a08', { align: 'center' }); b.rect(11, 33, 18, 1, '#3a1a08'); } });
  gira('cadeira', 5, YW, cadeira, { w: 48, h: 56, oy: 50 });
  // monitor: de frente aparece o descanso de tela (ZZZ)
  gira('monitor', 5, YW, m => { const tela = mat(R('#103a5a', '#1c6a8a', '#50c8d8', '#c0fff4'), { flat: true, amb: 0.62, noLine: true }), t2 = mat(['#e8ffff'], { flat: true, noLine: true, prio: 2 }); m.part(); m.box(0, 1, 0, 7, 1, 5, PRT); m.limb(0, 1, -0.5, 0, 5, -0.8, 1, 1, PRT); m.part(); m.box(0, 9.6, 0, 16, 11, 1.8, { all: PRT, front: PRT }, { paint: (x, y, z, nx, ny, nz) => { if (nz < 0.9 || Math.abs(x) > 7 || Math.abs(y) > 4.6) return null; const zz = (cx, cy, s) => { const u = (x - cx) / s, v = (y - cy) / s; return Math.abs(u) < 1 && Math.abs(v) < 1 && (Math.abs(v) > 0.6 || Math.abs(u - v) < 0.42); }; return zz(-3.6, -1.2, 1.4) || zz(0, 0.4, 1.7) || zz(4, 2, 1.9) ? t2 : tela; } }); }, { w: 44, h: 40, oy: 34 });
  // copiadora: olhos de LED e a folha de língua para fora. estado 0 = quieta, 1 = mirando, 2 = consertada
  const CPB = mat(R('#5a5870', '#8c8aa0', '#c0bcc8', '#ece6e0', '#ffffff'), { dither: 0.4 });
  const copiaM = st => m => { const ol = st === 1 ? SC(['#ff4030', '#ffb0a0'], 0.6) : st === 2 ? SC(['#60f080', '#d0ffd8'], 0.6) : SC(['#ffc83c', '#fff0b0'], 0.6); m.part(); m.box(0, 10, 0, 23, 19, 16, CPB, { paint: (x, y, z, nx, ny, nz) => (nz > 0.8 && (Math.abs(y + 1.5) < 0.35 || Math.abs(y + 5.5) < 0.35) ? PRT : nz > 0.8 && Math.abs(x) < 3 && (Math.abs(y + 3.5) < 0.6 || Math.abs(y + 7.4) < 0.6) ? MT : null) }); m.part(); m.box(0, 21, 0, 24, 3.4, 17, mat(X.cinzaA)); m.part(); m.box(0, 24.4, -0.5, 23, 3, 15.6, CPB); m.part(); m.box(-3, 27.4, -1, 14, 3, 9, mat(X.cinzaA)); m.part(); m.box(0, 13.6, 8.1, 17, 3.2, 1, PRT); if (st < 2) { m.part(); m.box(0, st ? 12 : 12.8, 11, 12, 0.6, 6, br); m.box(0, st ? 10.4 : 11.6, 13.6, 12, 3, 0.5, br); } for (const s of [-1, 1]) { m.part(); m.ball(s * 5.4, 18.6, 8.2, [2.6, 2.2, 0.8], PRT); m.ball(s * 5.4, 18.6, 8.8, [1.7, 1.5, 0.7], ol); if (st === 1) { m.part(); m.limb(s * 2.6, 19.4, 9.4, s * 8.4, 22, 9, 0.8, 0.8, PRT); } } m.part(); m.box(13.6, 14, 0, 5, 0.8, 11, CPB); m.box(13.6, 15, 0, 4.4, 1.2, 9.6, br); };
  for (const st of [0, 1, 2]) gira('copiadora' + st, 3, [0, 45, 90], copiaM(st), { w: 84, h: 76, oy: 68 });
  // relógio de ponto (checkpoint) em tamanho de gente
  const pontoM = ok => i => m => { const P = mat(PAL.metal, { gloss: 0.4 }), B = mat(ok ? ['#0a3a24', '#187848', '#30b068', '#90f0a8'] : ['#4a1018', '#8a1c28', '#d03a40', '#ff8a70']), W2 = mat(['#c8c8d8', '#f4f4ff', '#ffffff'], { amb: 0.2 }), K = mat(['#141824'], { flat: true, prio: 2, noLine: true }); m.limb(0, 1, 0, 0, 24, 0, 1.6, 1.6, P); m.part(); m.ball(0, 0.6, 0, [7, 1.8, 6], P); m.part(); m.box(0, 32, 0, 18, 19, 8, B); m.part(); m.box(0, 42.4, 0, 19.4, 2.4, 9, P); m.part(); m.cyl(0, 35, 4.2, 5.6, 1.2, 'z', P, W2, { seg: 20 }); m.part(); const a = (i / 4) * TAU; m.limb(0, 35, 5.2, S(a) * 3.8, 35 + CO(a) * 3.8, 5.2, 0.55, 0.5, K, { id: m.pid }); m.limb(0, 35, 5.2, 0, 37.4, 5.2, 0.6, 0.6, K, { id: m.pid }); m.part(); m.box(0, 25.6, 4.2, 11, 2, 0.8, K); if (ok) { m.part(); m.box(0, 21.4, 4.4, 8, 8, 0.6, W2, { paint: (x, y) => (Math.abs((y * 2) % 3) < 0.7 ? mat(['#8aa0c8'], { flat: true, noLine: true }) : null) }); } };
  def('ponto', () => [com(KA.photo(pontoM(false)(0), { w: 56, h: 100, oy: 94, s: 2, ss: 2, yaw: 12, pitch: 5, trim: true }), 0.0185 / 2)]); defPartes('pontoOk', [0, 1, 2, 3].map(i => () => com(KA.photo(pontoM(true)(i), { w: 56, h: 100, oy: 94, s: 2, ss: 2, yaw: 12, pitch: 5, trim: true }), 0.0185 / 2)));
  // cafeteira industrial: caldeira de cobre com manômetro (0 = reabastecendo, 1 = pronta)
  const COB = mat(R('#4a1c14', '#8a3c20', '#c8683a', '#f0a060', '#ffd8a0', '#fff4dc'), { gloss: 0.55, shine: 14 });
  defPartes('caldeira', [0, 1].map(ok => () => com(KA.photo(m => {
    m.part(); m.cyl(0, 2, 0, 12, 4, 'y', PRT, MT, { seg: 22 }); m.part(); m.cyl(0, 17, 0, 9.4, 27, 'y', COB, COB, { seg: 24 }); for (const y of [5.6, 12, 28]) { m.part(); m.cyl(0, y, 0, 10, 1.7, 'y', OU, OU, { seg: 24 }); } m.part(); m.ball(0, 30, 0, [9.2, 6.4, 9.2], COB); m.part(); m.cyl(0, 37, 0, 3, 3, 'y', OU); m.ball(0, 40, 0, 2.6, ok ? SC(['#28c850', '#b0ffc0'], 0.6) : SC(['#d02020', '#ff9080'], 0.5));
    m.part(); m.cyl(0, 22, 9.4, 4.4, 1.6, 'z', OU, SC(['#d8d0c0', '#ffffff'], 0.6), { seg: 18 }); m.part(); const a = ok ? 0.9 : -1; m.limb(0, 22, 10.6, S(a) * 3, 22 + CO(a) * 3, 10.6, 0.5, 0.4, SC(['#d02020']), { id: m.pid });
    for (const s of [-1, 0, 1]) { const q = s * 0.86, x = S(q) * 9.6, z = CO(q) * 9.6; m.part(); m.limb(x, 9, z, x * 1.42, 9, z * 1.42, 0.9, 0.9, MT, { id: m.pid }); m.limb(x * 1.42, 9, z * 1.42, x * 1.42, 6.6, z * 1.42, 0.9, 0.7, MT, { id: m.pid }); m.ball(x * 1.36, 11, z * 1.36, 1.2, VS); } m.part(); m.limb(-8, 33, 0, -14, 30, 0, 1.3, 1.3, OU, { id: m.pid }); m.limb(-14, 30, 0, -14, 4, 0, 1.3, 1.3, OU, { id: m.pid });
  }, { w: 92, h: 116, oy: 106, ox: 48, s: 2.4, ss: 2, pitch: 7, trim: true, post: b => { b.text('CAFÉ DE', 48, 70, '#4a1c14', { align: 'center' }); } }), 0.025 / 2.4)));
  // cerquinha e projetor do chefe
  obj('cerca', m => { const w = br; for (const x of [-10, 0, 10]) { m.part(); m.limb(x, 0, 0, x, 12, 0, 1.5, 1.5, w); m.ball(x, 13, 0, [1.6, 2, 1.6], w); } for (const y of [5, 10]) { m.part(); m.box(0, y, 0.6, 27, 2, 1.2, w); } }, { w: 64, h: 40, oy: 34 });
  // cartões de acesso girando
  const cartao = (n, rp) => gira(n, 8, [0, 45, 90, 135, 180, 225, 270, 315], m => { const K = mat(rp, { gloss: 0.4 }); m.part(); m.box(0, 7, 0, 9.4, 13, 1.1, K, { paint: (x, y, z, nx, ny, nz) => (Math.abs(nz) < 0.8 ? null : y > 3.6 && y < 5.2 ? PRT : Math.abs(x) < 2.6 && y > -2 && y < 2.6 ? br : Math.abs(x) < 3 && (Math.abs(y + 3.6) < 0.5 || Math.abs(y + 5) < 0.5) ? br : null) }); m.part(); m.limb(-1.6, 14.4, 0, 1.6, 14.4, 0, 0.6, 0.6, MT); }, { w: 34, h: 46, oy: 42, s: 2.2, un: 0.017 });
  cartao('cartaoA', X.azul); cartao('cartaoY', X.ouro);
  // expresso (rajada) e cappuccino (área)
  const fuma = (b, i, xs) => { for (const [x, p] of xs) for (let y = 0; y < 9; y++) { const q = x + Math.round(S((y + i * 2 + p) * 0.9) * 1.6); if ((y + p + i) % 5 !== 4 && !b.get(q, y + 1)) b.set(q, y + 1, y & 1 ? '#ffffff' : '#d8e0f0'); } return b; };
  const xic = (m, cor, foam, R2 = 1) => { m.part(); m.limb(0, 3.4, 0, 0, 7, 0, 3.4 * R2, 4.8 * R2, cor, { paint: (h, x, y) => (h >= 1 && y > 0.1 ? false : null) }); m.part(); m.cyl(0, 7.4, 0, 4.9 * R2, 0.9, 'y', OU, OU, { seg: 18 }); m.cyl(0, 7.8, 0, 4.2 * R2, 0.6, 'y', foam, foam, { seg: 18 }); m.part(); for (let k = 0; k < 7; k++) { const a = -1.4 + k * 0.42, b = a + 0.42; m.limb(4.6 * R2 + CO(a) * 2.6, 5 + S(a) * 2.6, 0, 4.6 * R2 + CO(b) * 2.6, 5 + S(b) * 2.6, 0, 0.8, 0.8, cor, { id: m.pid }); } m.part(); m.ball(0, 1.2, 0, [8 * R2, 1.1, 7 * R2], cor); };
  const CF = mat(R('#1e0c08', '#3e1c10', '#6a3418'), { prio: 1.2 }), ESPU = mat(R('#c89a70', '#f0d8b0', '#fff8ec', '#ffffff'), { dither: 0.8 }), PXI = mat(R('#1a0c1c', '#3c1830', '#6a2440', '#a83a4c', '#f07a68'), { gloss: 0.5 }), AZL = mat(X.azul, { gloss: 0.5 });
  defPartes('expresso', [0, 1, 2, 3].map(i => () => com(fuma(KA.photo(m => xic(m, PXI, CF), { w: 42, h: 42, ox: 19, oy: 38, s: 2, ss: 2, pitch: 24 }), i, [[14, 0], [22, 2]]), 0.0125)));
  defPartes('cappuccino', [0, 1, 2, 3].map(i => () => com(fuma(KA.photo(m => { xic(m, AZL, ESPU, 1.25); m.part(); m.ball(0, 8.6, 0, [5, 2.4, 5], ESPU); m.ball(1.4, 10, 1, [2.4, 1.6, 2.4], ESPU); for (let k = 0; k < 6; k++) m.ball(CO(k * 2) * 2.6, 10.4 - (k % 3) * 0.4, S(k * 2) * 2.6 + 0.6, 0.5, SC(['#8a4a20'], 0.4)); }, { w: 54, h: 50, ox: 24, oy: 46, s: 2, ss: 2, pitch: 24 }), i, [[17, 0], [27, 2]]), 0.0125)));
  defPartes('garrafao', [0, 1, 2, 3].map(i => () => com(fuma(KA.photo(m => { xic(m, mat(PAL.white, { gloss: 0.3 }), CF); }, { w: 42, h: 42, ox: 19, oy: 38, s: 2, ss: 2, pitch: 24 }), i, [[14, 0], [22, 2]]), 0.0125)));
  def('figura', () => { const L = KA.item.frames('figurinha'); return L.map(q => { const b = q.scale(2); b.un = 0.0092; return b; }); });
  // projéteis: café, espuma e o que jogam na gente (com contorno quente: é perigo)
  def('gota', () => [0, 1, 2, 3].map(i => { const b = new Bmp(22, 22, 11, 11), r = R('#2a100a', '#5a2814', '#94501f', '#d08a3c', '#ffe0a0'); for (let k = 0; k < 5; k++) { const a = i * 1.57 + k * 1.3, q = 5 + (k % 3) * 1.8; b.ball(11 + CO(a) * q, 11 + S(a) * q, 1.6, 1.6, r); } b.ball(11, 11, 5.4 + (i & 1), 6 - (i & 1), r); b.ellipse(9, 8.4, 1.4, 1, '#fff4d8'); b.outline('#1a0808'); return com(b, 0.0095); }));
  def('espuma', () => [0, 1, 2, 3].map(i => { const b = new Bmp(34, 34, 17, 17), r = R('#a87850', '#e0bc90', '#fff0d8', '#ffffff'); for (let k = 0; k < 7; k++) { const a = i * 0.8 + k * 0.9; b.ball(17 + CO(a) * 7, 17 + S(a) * 7, 4.6, 4.6, r); } b.ball(17, 17, 9, 9, r); for (let k = 0; k < 5; k++) { const a = i * 0.8 + k * 1.26; b.rect(17 + CO(a) * 4, 17 + S(a) * 4, 2, 2, '#a86838'); } b.outline('#5a2c14'); return com(b, 0.0105); }));
  const QUE = '#ff5a40', brasa = b => { b.outline(QUE, { diag: true }); return b; };
  def('rato', () => [0, 1, 2, 3].map(i => com(brasa(KA.photo(m => { m.push().rx(24); m.part(); m.ball(0, 0, 0, [3.2, 2.2, 4.6], mat(R('#8a8aa8', '#c8c8e0', '#ffffff'), { gloss: 0.4 }), { paint: (x, y, z) => (Math.abs(x) < 0.09 && z > 0.1 ? PRT : z < -0.2 && Math.abs(z + 0.3) < 0.08 ? PRT : null) }); m.ball(0, 2, 2, 0.8, vm); m.part(); m.limb(0, 0, -4.6, 1.5, 0.6, -8, 0.5, 0.5, PRT, { id: m.pid }); m.limb(1.5, 0.6, -8, -1.4, 0, -11, 0.5, 0.4, PRT, { id: m.pid }); m.pop(); }, { w: 40, h: 40, ox: 20, oy: 20, s: 2, ss: 2, yaw: i * 90 + 20 })), 0.0098)));
  def('centavo', () => [0, 1, 2, 3].map(i => com(brasa(KA.photo(m => { const K = mat(R('#4a1810', '#8a3c1c', '#c8703a', '#ffb070', '#ffe8c0'), { gloss: 0.5 }); m.cyl(0, 0, 0, 5.4, 2, 'z', K, K, { seg: 20, capPaint: (x, y) => (Math.hypot(x, y) > 4 && Math.hypot(x, y) < 4.7 ? PRT : Math.abs(x) < 0.7 && Math.abs(y) < 2.6 ? PRT : null) }); }, { w: 30, h: 30, ox: 15, oy: 15, s: 2, ss: 2, yaw: [0, 45, 80, 135][i], lines: false })), 0.0088)));
  def('folha', () => [0, 1, 2, 3].map(i => com(brasa(KA.photo(m => { m.part(); m.box(0, 0, 0, 8.4, 11, 0.6, br, { paint: (x, y) => (Math.abs(((y + 9) % 2.4) - 1.2) < 0.4 && Math.abs(x) < 3 ? SC(['#7a86a8'], 0.4) : null) }); }, { w: 44, h: 44, ox: 22, oy: 22, s: 2, ss: 2, yaw: [30, -40, 20, -60][i], pitch: [30, 60, -30, 10][i], roll: i * 80 })), 0.0105)));
  defPartes('letraZ', [0, 1, 2].map(i => () => { const b = KA.big('Z', { h: 34, th: 0.3, lw: 2, fill: [['#ffffff', '#e8d8ff', '#b088f8', '#7a4ae0'], ['#ffffff', '#ffe0ff', '#e890f0', '#a84ac8'], ['#ffffff', '#ffe0e0', '#ff9a90', '#e04a60']][i], ext: ['#4a2a98', '#2a1460'], line: '#1a0a3a' }); return com(b, 0.0115); }));
  def('zinho', () => com(KA.big('Z', { h: 9, th: 0.24, lw: 1, fill: ['#ffffff', '#c8b0ff', '#8a68e8'], line: '#1a0a3a' }), 0.0105));
  // respingo de café e de espuma, mancha, halo de luz, vapor e bolha do nariz
  const resp = (rp, sd) => () => [0, 1, 2, 3, 4].map(i => { const b = new Bmp(56, 56, 28, 28), r = U.rng(sd), k = i / 4; for (let q = 0; q < 16; q++) { const a = r() * TAU, l = 0.4 + r() * 0.6, d = 24 * Math.pow(k, 0.6) * l, s = (5.6 - k * 4.4) * (0.6 + r() * 0.6); if (s > 0.5) b.ball(28 + CO(a) * d, 28 + S(a) * d + k * k * 10, s, s, rp); } if (i < 2) b.ball(28, 28, 11 - i * 4, 10 - i * 4, rp); b.outline(C.mix(rp[0], PAL.out, 0.5)); return com(b, 0.0125); });
  def('respingo', resp(R('#3a180c', '#74381a', '#b46c2c', '#eab264', '#fff0c8'), 5)); def('respEspuma', resp(R('#b08860', '#ecd0a8', '#fff6e8', '#ffffff'), 9)); def('respZ', resp(R('#4a2a98', '#8a60e0', '#c8a8ff', '#ffffff'), 13)); def('respLa', resp(R('#8a86b8', '#c4c0e4', '#ffffff'), 17));
  def('mancha', () => [0, 1, 2].map(i => { const b = new Bmp(40, 40, 20, 20), r = U.rng(31 + i), c = ['#5a2c14', '#6e3a1c']; for (let q = 0; q < 14; q++) { const a = r() * TAU, d = r() * r() * 17, s = 1 + (1 - d / 18) * 5 * r(); b.ellipse(20 + CO(a) * d, 20 + S(a) * d, s, s, C.of(c[q & 1])); } b.ellipse(20, 20, 7, 7, C.of(c[0])); for (let q = 0; q < 4; q++) { const x = 10 + r.int(20), h = 6 + r.int(12); b.rect(x, 20, 2, h, c[0]); } return b; }));
  const halo = (n, cor, q = 1) => def(n, () => { const b = new Bmp(64, 64, 32, 32), [r, g, l] = C.rgb(cor); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const d = Math.hypot(x - 31.5, y - 31.5) / 32; if (d < 1) { const k = Math.pow(1 - d, 2) * q; const v = Math.floor(k * 14 + D.B4[(y & 3) * 4 + (x & 3)] / 16) / 14; if (v > 0) b.px[y * 64 + x] = C.mk(r * v, g * v, l * v); } } return com(b, 0.022); });
  halo('halo', '#ffe0a0'); halo('haloV', '#a070ff'); halo('haloR', '#ff5030'); halo('haloG', '#50ff90'); halo('haloA', '#60b0ff');
  def('vapor', () => [0, 1, 2, 3].map(i => { const b = new Bmp(26, 40, 13, 39); for (const [x0, p] of [[8, 0], [15, 1.6]]) for (let y = 0; y < 36; y++) { const k = y / 36, x = x0 + S(y * 0.24 + i * 1.57 + p) * (1.4 + (1 - k) * 2.6), w = 1.5 + S(k * Math.PI) * 1.8; for (let q = -w; q <= w; q++) if (D.on(Math.round(x + q), y, 0.75 * k)) b.set(x + q, y, '#fff8ec'); } return b; }));
  def('bolha', () => { const b = new Bmp(60, 60, 30, 30); b.ellipse(30, 30, 28, 28, (nx, ny, x, y) => { const d = Math.hypot(nx, ny), k = d > 0.9 ? 0.95 : d > 0.76 ? 0.7 : 0.45; return D.on(x, y, k) ? D.pick(R('#5a8ae0', '#90c0ff', '#d0ecff', '#ffffff'), 0.5 - (nx + ny * 1.3) * 0.36, x, y) : 0; }); b.ellipse(20, 18, 6, 4.4, '#ffffff'); b.ellipse(39, 41, 3, 2, '#e8f8ff'); return com(b, 0.0125); });
  def('pena', () => com(KA.photo(m => { m.limb(0, -4, 0, 0, 4, 0, 0.8, 2, br); m.limb(0, -7, 0, 0, -4, 0, 0.4, 0.6, br); }, { w: 14, h: 22, ox: 7, oy: 11, s: 1.2, ss: 2, roll: 30 }), 0.01));

  /* ---------- figurinhas do álbum (56x64) ---------- */
  const raios = (b, cx, cy, c0, c1) => b.rect(0, 0, 56, 64, (x, y) => { const a = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy) / 44; return D.on(x, y, U.clamp01(d - 0.2)) ? (Math.floor((a / TAU) * 16 + 16) & 1 ? c1[0] : c1[1]) : Math.floor((a / TAU) * 16 + 16) & 1 ? c0[0] : c0[1]; });
  KA.art.def('fig:4:0', () => { const b = new Bmp(56, 64); raios(b, 28, 32, ['#ffd050', '#fff0a0'], ['#e8801c', '#ffb030']); const t = KA.photo(termicaM, { w: 56, h: 64, ox: 26, oy: 58, s: 1.75, yaw: -14, pitch: 6 }); b.ellipse(27, 58, 15, 3.4, '#a8500c'); b.paste(t); for (const [x, y, s] of [[9, 14, 4], [47, 22, 3], [45, 50, 4], [8, 46, 3]]) { b.line(x - s, y, x + s, y, '#ffffff'); b.line(x, y - s, x, y + s, '#ffffff'); b.rect(x - 1, y - 1, 3, 3, '#ffffff'); } return b; });
  KA.art.def('fig:4:1', () => { const b = new Bmp(56, 64); b.gradV(0, 0, 56, 64, ['#1a1240', '#3c2a78', '#7a4ab0']); for (let i = 0; i < 15; i++) { const y = 4 + i * 4, w = 10 + ((i * 7) % 23); b.rect((i * 13) % 20, y, w, 1, i & 1 ? '#a88ae0' : '#6a50b8'); } b.rect(0, 52, 56, 12, (x, y) => D.pick(X.cinzaA, 0.6 - (y - 52) * 0.03, x, y)); const p = KA.human.sprite(zumb(FC.c), CHV(), { w: 60, h: 64, ox: 33, oy: 57, s: 1.28, yaw: 66, before: cadeira }); for (const [x, y, s] of [[17, 53, 5], [11, 50, 4], [6, 54, 3], [12, 56, 3.4]]) { b.ball(x, y, s, s * 0.8, R('#c02418', '#ff6a20', '#ffc030', '#fff4b0')); } b.paste(p, 0, 0); return b; });
  const CHV = () => AN.cadVai.fn();
  KA.art.def('fig:4:2', () => { const b = new Bmp(56, 64); b.gradV(0, 0, 56, 64, ['#0c0630', '#2a1470', '#6a34a8', '#e080c0']); for (let i = 0; i < 24; i++) b.set(U.hash2(i, 1, 4) * 56, U.hash2(i, 2, 4) * 34, i % 3 ? '#b4a8f8' : '#ffffff'); b.ball(44, 13, 8, 8, R('#e8b860', '#ffdc88', '#fff2c0')); b.ellipse(28, 66, 34, 13, (nx, ny, x, y) => D.pick(R('#2c5a48', '#48a45c', '#8cd47c'), 0.6 - ny * 0.4, x, y)); for (const x of [10, 27, 44]) { b.rect(x, 43, 4, 16, PAL.out); b.rect(x + 1, 42, 2, 16, '#ffffff'); } for (const y of [46, 52]) { b.rect(2, y, 52, 3, PAL.out); b.rect(2, y, 52, 2, '#e8ecf8'); } const m = new KA.Model(); carneiro(m, CNP[1]); b.paste(m.render({ w: 56, h: 50, ox: 26, oy: 40, s: 1.5, yaw: 56, pitch: 4 }), 0, 0); b.text('3', 12, 6, '#ffe49a', { outline: true, align: 'center' }); return b; });
  /* =========================================================
     8. MÃOS DO KINHU E PAINEL
     ========================================================= */
  const UNH = mat(R('#d89a80', '#ffd8c4', '#fff0e8'), { prio: 1.5, noLine: true, amb: 0.1 }), LRJ = HM.shirt, RLG = mat(R('#12121c', '#2a2a3c', '#4a4a64', '#7878a0'), { gloss: 0.4 });
  // dedo que passa por uma lista de pontos
  const dedo = (m, P, r0, r1, unha) => { m.part(); const id = m.pid; for (let i = 0; i + 1 < P.length; i++) { const a = r0 + ((r1 - r0) * i) / (P.length - 1), b = r0 + ((r1 - r0) * (i + 1)) / (P.length - 1); m.limb(...P[i], ...P[i + 1], a, b, HM.skin, { id }); } if (unha) { const e = P[P.length - 1]; m.ball(e[0] + unha[0], e[1] + unha[1], e[2] + unha[2], [r1 * 0.72, r1 * 0.6, r1 * 0.4], UNH, { id }); } };
  const rot2 = (x, y, a) => { const c = CO(a * U.DEG), s = S(a * U.DEG); return [x * c - y * s, x * s + y * c]; };
  // mão direita segurando a garrafa pela alça; tilt = inclinação para servir
  const maoGarrafa = (tilt, aberta = tilt > 0) => m => {
    const [wx, wy] = rot2(14.5, 9, tilt), dx = tilt * 0.03, dy = tilt * 0.13; m.push().tr(dx, dy, 0).rz(tilt); termicaM(m, aberta);
    m.part(); m.ball(12.4, 12.4, 1.6, [3.7, 5.4, 3.7], HM.skin); for (let i = 0; i < 4; i++) { const y = 16.4 - i * 2.55; dedo(m, [[12.6, y, -1.4], [9, y + 0.2, -3.3], [6.2, y, -1.6], [6.1, y, 1.2]], 1.55, 1.25); } dedo(m, [[12.8, 15, 4], [10.2, 18, 3.8], [7.4, 18.8, 2.4]], 1.9, 1.5, [0, 0.5, 1.1]); m.pop();
    m.part(); m.limb(wx + dx, wy + dy, 3.4, 31, -16, 14, 3.5, 5, HM.skin); m.part(); m.limb(27.5, -12, 12.4, 44, -32, 20, 6.6, 8.4, LRJ); m.part(); m.limb(26.6, -10.8, 12, 28.6, -13.4, 13, 7.1, 7.1, mat(R('#6a2408', '#a84c0c', '#e07818', '#ffa038'), { dither: 0.4 }));
  };
  // cinco inclinações (de pé até servindo) e, por último, de pé e sem tampa, para encher na cafeteira
  defPartes('garrafa', [[0, 160, 46], [17, 174, 60], [36, 192, 78], [56, 216, 102], [74, 236, 122], [0, 160, 46, true]].map(([t, w, ox, ab]) => () => KA.photo(maoGarrafa(t, ab), { w, h: 190, ox, oy: 128, s: 3.6, ss: 2, yaw: -8, pitch: 8, trim: true })));
  // tronco de cone (copos): y0 embaixo, y1 em cima
  const cone = (m, y0, r0, y1, r1, ma, o = {}) => { const q = o.seg || 22, dr = (r0 - r1) / (y1 - y0); for (let i = 0; i < q; i++) { const a = (i / q) * TAU, b = ((i + 1) / q) * TAU, P = (t, y, r) => [CO(t) * r, y, S(t) * r], N = t => [CO(t), dr, S(t)]; m.quad(P(a, y0, r0), P(a, y1, r1), P(b, y1, r1), P(b, y0, r0), ma, { n: [N(a), N(a), N(b), N(b)], two: true, paint: o.paint }); } };
  const PPL = mat(R('#9aa0c0', '#ccd2e6', '#f0f2fc', '#ffffff'), { gloss: 0.15, dither: 0.4 }), FXV = mat(R('#7a0c18', '#c01c2c', '#f04848', '#ff9088'), { dither: 0.3 }), CFL = mat(R('#1e0c08', '#4a2010', '#8a4a20', '#d89a50'), { gloss: 0.5, shine: 8, dither: 0.6 }), DNT = mat(R('#8a90b0', '#c8cee0', '#f0f2fc'), { amb: -0.1 });
  // recipientes: copinho de papel, xícara de expresso e canecão de cappuccino
  const VASO = {
    cafe: (m, cheio) => { m.part(); cone(m, 0, 3.3, 11, 4.9, PPL, { paint: (x, y) => (y > 3.4 && y < 7.6 ? FXV : null) }); m.part(); m.cyl(0, 11.2, 0, 5.2, 0.9, 'y', PPL, PPL, { seg: 22 }); m.part(); m.cyl(0, 11.75, 0, 4.4, 0.5, 'y', cheio ? CFL : DNT, cheio ? CFL : DNT, { seg: 22 }); },
    expresso: (m, cheio) => { m.part(); cone(m, 2.4, 2.4, 9, 4.2, PXI); m.part(); m.cyl(0, 9.2, 0, 4.4, 0.8, 'y', OU, OU, { seg: 22 }); m.cyl(0, 9.7, 0, 3.6, 0.5, 'y', cheio ? CFL : PXI, cheio ? CFL : PXI, { seg: 22 }); },
    cappuccino: (m, cheio) => { m.part(); cone(m, -0.6, 5.2, 11.4, 6.2, AZL, { paint: (x, y) => (y > 2 && y < 3.4 ? br : y > 7.6 && y < 9 ? br : null) }); m.part(); m.cyl(0, 11.6, 0, 6.5, 1, 'y', AZL, AZL, { seg: 24 }); m.part(); if (cheio) { const id = m.pid; m.ball(0, 11.8, 0, [5.8, 3.2, 5.8], ESPU, { id }); m.ball(1.4, 14, 0.6, [3.2, 2.2, 3.2], ESPU, { id }); m.ball(1.8, 15.8, 0.6, [1.4, 1.4, 1.4], ESPU, { id }); for (let k = 0; k < 14; k++) { const a = k * 2.4, q = 1.4 + (k % 4); m.ball(CO(a) * q, 14.6 - q * 0.42, S(a) * q + 1.2, 0.42, SC(['#8a4a20', '#b06a30'], 0.4), { id }); } } else m.cyl(0, 12.1, 0, 5.6, 0.4, 'y', DNT, DNT, { seg: 24 }); },
  };
  // mão esquerda com o copo. pose 0 = segurando, 1 = arremessando (o copo vira para a frente)
  const maoCopo = (tipo, pose, cheio) => m => {
    const rr = tipo === 'cappuccino' ? 1.28 : tipo === 'expresso' ? 0.84 : 1, tx = pose ? -62 : 0, wy = pose ? 6 : -1, wz = pose ? 9 : 4.6;
    m.push().tr(0, pose ? 5 : 0, 0).rx(tx); VASO[tipo](m, cheio); m.part(); m.ball(-6.4 * rr - 0.4, 4.8, 1.6, [3.2, 5, 3.6], HM.skin);
    for (let i = 0; i < 4; i++) { const y = 9.2 - i * 2.35; if (tipo === 'expresso' && i === 3) { dedo(m, [[-7, y, 0], [-5.4, y - 1, 5], [-1, y + 0.6, 8.6]], 1.4, 1.1, [0.3, 0, 0.9]); continue; } dedo(m, [[-6.6 * rr, y, -2], [-2.6 * rr, y, -5.4 * rr], [3 * rr, y - 0.2, -4.6 * rr], [5.4 * rr, y - 0.3, -1], [5.2 * rr, y - 0.3, 1.6]], 1.5, 1.2, [0.7, 0.1, 0.9]); }
    dedo(m, [[-6.6 * rr, 6.4, 4], [-3.4 * rr, 7.6, 5.6 * rr], [0.6 * rr, 7.4, 5.9 * rr]], 1.9, 1.45, [0.2, 0.3, 1.2]); m.pop();
    m.part(); m.limb(-8.6 * rr, wy, wz, -25, -22, 15, 3.4, 5, HM.skin); m.part(); m.limb(-12.6, -5.6, 6.8, -15.2, -8.6, 8.2, 4.35, 4.5, RLG); m.part(); m.box(-12.6, -5.2, 11.4, 4.6, 3.8, 1.4, RLG); m.box(-12.6, -5.2, 12.2, 3.4, 2.4, 0.4, SC(['#ff6a50', '#ffb0a0'], 0.5));
    m.part(); m.limb(-22, -18.4, 13, -38, -36, 20, 6.6, 8.4, LRJ); m.part(); m.limb(-21, -17.2, 12.4, -23, -19.6, 13.4, 7.1, 7.1, mat(R('#6a2408', '#a84c0c', '#e07818', '#ffa038'), { dither: 0.4 }));
  };
  for (const t of ['cafe', 'expresso', 'cappuccino']) defPartes('copo:' + t, [() => KA.photo(maoCopo(t, 0, true), { w: 190, h: 190, ox: 130, oy: 100, s: 3.6, ss: 2, yaw: 6, pitch: 20, trim: true }), () => KA.photo(maoCopo(t, 1, false), { w: 190, h: 190, ox: 130, oy: 110, s: 3.6, ss: 2, yaw: 6, pitch: 8, trim: true })]);
  def('copoVazio', () => KA.photo(maoCopo('cafe', 0, false), { w: 190, h: 190, ox: 130, oy: 100, s: 3.6, ss: 2, yaw: 6, pitch: 20, trim: true }));
  // jato de café visto de trás (o clarão da "arma"): 4 quadros
  for (const [nj, rp] of [['jato', R('#3a180c', '#74381a', '#b46c2c', '#eab264', '#fff0c8')], ['jatoEsp', R('#a87850', '#e0bc90', '#fff0d8', '#ffffff')]]) def(nj, () => [0, 1, 2, 3].map(i => { const b = new Bmp(110, 90, 55, 80), r = U.rng(3 + i), k = i / 3; for (let q = 0; q < 22; q++) { const t = r(), a = (r() - 0.5) * (1 - t * 0.5), y = 78 - (18 + t * 62) * (0.45 + k * 0.62), x = 55 + a * 60 * (0.4 + k * 0.7), s = (1 - k * 0.62) * (9 - t * 6.4) * (0.6 + r() * 0.5); if (s > 0.8) b.ball(x, y, s * 0.9, s, rp); } b.outline('#1a0808'); return b; }));

  /* ---------- rosto no painel ---------- */
  const RF = { n0: [0, { mouth: 'smile' }], n1: [-26, { mouth: 'smile', look: [-0.9, 0] }], n2: [26, { mouth: 'smile', look: [0.9, 0] }], c0: [0, { mouth: 'sad', eyes: 'half', brow: 0.9 }], c1: [-20, { mouth: 'o', eyes: 'half', brow: 0.9 }], c2: [20, { mouth: 'sad', eyes: 'half', brow: 0.9 }], dor: [10, { mouth: 'scream', eyes: 'x' }], feliz: [0, { mouth: 'grin', eyes: 'happy' }], grito: [0, { mouth: 'scream', eyes: 'wide', brow: 0.8 }], sono: [8, { mouth: 'o', eyes: 'closed' }], raiva: [0, { mouth: 'grit', eyes: 'angry', brow: -1 }], susto: [0, { mouth: 'o', eyes: 'wide', brow: 0.7 }] };
  for (const k in RF) def('rosto:' + k, () => KA.human.head(LK.kinhu, RF[k][1], { w: 42, h: 32, s: 1.55, ox: 21, oy: 16, yaw: RF[k][0], ss: 3 }));
  F5.rostos = Object.keys(RF);
  def('digitos', () => { const L = []; for (let i = 0; i < 10; i++) L.push(KA.big(String(i), { h: 13, th: 0.24, lw: 1, fill: ['#fffbe0', '#ffe070', '#ffb020', '#e87010'], ext: ['#7a3008'] }).trim().anchor(0, 0)); return L; });
  // barra de baixo, 384x36
  def('barra', () => {
    const b = new Bmp(384, 36), rp = R('#14122e', '#221f4a', '#353168', '#4d4888', '#6e68ac', '#9c98d0'); face(b, 0, 0, 384, 36, rp, 0.62, 0.3, { rx: 0, tex: (x, y) => (U.noise(x / 24, y * 0.9, 4) - 0.5) * 0.16 }); b.rect(0, 0, 384, 1, PAL.out); b.rect(0, 1, 384, 1, X.ouro[4]); b.rect(0, 2, 384, 1, X.ouro[2]); b.rect(0, 3, 384, 1, X.ouro[0]); b.rect(0, 35, 384, 1, rp[0]);
    const janel = (x, w, o) => { b.rect(x, 5, w, 29, rp[0]); b.rect(x, 34, w, 1, rp[4]); b.rect(x + w, 5, 1, 30, rp[4]); b.gradV(x + 1, 6, w - 1, 28, o || ['#0c0a22', '#17143a']); };
    janel(5, 74); janel(83, 80); janel(170, 44, ['#2a5a9a', '#4a9ad0']); janel(221, 62); janel(288, 90, ['#0a1430', '#101c40']);
    for (const x of [166, 217]) for (const y of [9, 30]) { b.ball(x + 0.5, y, 1.7, 1.7, X.aco); }
    return b;
  });
  def('mira', () => { const mk = c => { const b = new Bmp(15, 15, 7, 7); for (const [x, y, w, h] of [[7, 1, 1, 4], [7, 10, 1, 4], [1, 7, 4, 1], [10, 7, 4, 1]]) b.rect(x, y, w, h, c); b.set(7, 7, c); b.outline('#1a1020'); return b; }; return [mk('#ffffff'), mk('#ffd040')]; });
  def('icoAzul', () => { const b = new Bmp(11, 15); b.roundRect(0, 1, 11, 14, 2, PAL.out); painel(b, 1, 2, 9, 12, X.azul, 0.75, 0.5); b.rect(3, 4, 5, 4, '#ffffff'); b.rect(3, 10, 5, 1, '#cce4ff'); return b; }); def('icoAmar', () => { const b = new Bmp(11, 15); b.roundRect(0, 1, 11, 14, 2, PAL.out); painel(b, 1, 2, 9, 12, X.ouro, 0.75, 0.5); b.rect(3, 4, 5, 4, '#ffffff'); b.rect(3, 10, 5, 1, '#fffde0'); return b; });
  // ícones pequenos de munição
  def('icoCafe', () => KA.photo(m => VASO.cafe(m, true), { w: 22, h: 24, ox: 11, oy: 20, s: 1.42, pitch: 24 }).trim().anchor(0, 0));
  // crachá da sala de reunião, o prêmio do chefe
  def('cracha', () => { const b = new Bmp(78, 104, 39, 62); b.rect(32, 0, 5, 20, '#2e62d8'); b.rect(41, 0, 5, 20, '#1c3a8a'); b.roundRect(34, 14, 10, 9, 2, X.aco[3]); b.roundRect(4, 20, 70, 80, 6, PAL.out); b.roundRect(5, 21, 68, 78, 5, (x, y) => D.pick(X.papel, 1 - (y - 21) * 0.004, x, y)); b.rect(5, 26, 68, 16, (x, y) => D.pick(X.roxo, 0.75 - (y - 26) * 0.02, x, y)); b.text('CRACHÁ', 39, 30, '#ffffff', { align: 'center' }); b.rect(24, 46, 30, 26, PAL.out); b.gradV(25, 47, 28, 24, ['#8ad0f0', '#3a8ad0']); b.rect(31, 52, 16, 19, X.mad[1]); b.rect(32, 53, 14, 18, X.madC[3]); b.rect(42, 62, 2, 2, X.ouro[4]); b.text('SALA DE', 39, 76, '#30406a', { align: 'center' }); b.text('REUNIÃO', 39, 86, '#d02838', { align: 'center' }); b.ellipse(39, 23, 5, 2, PAL.out); return b; });
  def('icoExp', () => KA.photo(m => xic(m, PXI, CF), { w: 18, h: 16, ox: 8, oy: 14, s: 0.86, pitch: 26 }).trim().anchor(0, 0)); def('icoCap', () => KA.photo(m => { xic(m, AZL, ESPU); m.part(); m.ball(0, 8.4, 0, [4.4, 2, 4.4], ESPU); }, { w: 18, h: 16, ox: 8, oy: 14, s: 0.86, pitch: 26 }).trim().anchor(0, 0));

  KA.phases[4].figs = [{ nome: 'GARRAFA TÉRMICA', desc: 'Café de verdade. Proibido pela diretoria.' }, { nome: 'CADEIRA TURBINADA', desc: 'De zero ao bebedouro em três segundos.' }, { nome: 'CARNEIRINHO Nº 3', desc: 'O 1 e o 2 pediram demissão.' }];

  // carga: o básico na tela de carregamento, uma parte (lotes 5 e 6) enquanto Kinhu abre os olhos, o fim da luta (lote 7) durante a apresentação do chefe e o resto durante a viagem de elevador
  const BASICO = ['planta', 'cadeira', 'ponto', 'figura', 'gota', 'zinho', 'respingo', 'mancha', 'halo', 'haloV', 'haloR', 'haloG', 'haloA', 'vapor', 'garrafa', 'copo:cafe', 'copoVazio', 'jato', ...F5.rostos.map(k => 'rosto:' + k), 'digitos', 'barra', 'icoCafe', 'mira', 'icoAzul', 'icoAmar'];
  const LOTE = { 1: ['cidade', 'bebedouro', 'lixeira', 'monitor', 'cartaoA'], 2: ['cidade', 'bebedouro', 'cartaoY', 'rato'], 3: ['copiadora0', 'copiadora1', 'copiadora2', 'folha', 'centavo', 'rato'], 6: [], 5: ['copo:cappuccino', 'copo:expresso', 'pontoOk', 'expresso', 'cappuccino', 'garrafao', 'espuma', 'respEspuma', 'icoExp', 'icoCap', 'jatoEsp'], 4: ['sonho', 'caldeira', 'respLa', 'bolha', 'pena'], 7: ['carneiro', 'cerca', 'letraZ', 'respZ', 'cracha'] }, POVO = { 1: 'je', 6: 'abm', 2: 'abtcgme', 3: 'abtcf', 4: 'm' };
  const emPartes = L => KA.art.preload(L.flatMap(q => [...(PARTES[q] || []), q]).map(q => 'f5:' + q));
  F5.artes = [...new Set([...BASICO, ...Object.values(LOTE).flat()])].map(n => 'f5:' + n); F5.pronto = new Set();
  F5.lote = n => (F5.pronto.has(n) ? [] : [...emPartes(LOTE[n]), ...(POVO[n] ? F5.gente(POVO[n]) : []), ...(n === 4 ? [...F5.chefeTarefas(), ...F5.SLIDES.map((_, i) => () => F5.slide(i))] : []), () => F5.pronto.add(n)]);
  F5.tarefas = (n, resto, texs) => [...texs.map(t => () => F5.id(t)), ...Object.keys(PL).map(q => () => F5.placa(q)), ...emPartes(BASICO), ...F5.lote(n), ...(n === 1 && resto ? F5.lote(6) : []), ...(n > 1 || resto ? F5.lote(5) : [])];
})(typeof window !== 'undefined' ? window : globalThis);
