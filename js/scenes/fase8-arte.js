'use strict';
/* =========================================================
   FASE 8 — HORA EXTRA: SR. CATRACA (arte)
   Tudo aqui é "fotografado" de modelos 3D (KA.Model) ou pintado
   em Bmp com pontilhado. Nomes: 'f8:...' (e as 3 figurinhas).

   1. materiais e ajudantes          5. corredor e diretoria (atos 0 e 1)
   2. Kinhu de mochila, Sr. Catraca  6. cidade, céu e cobertura (ato 2)
   3. CATRACATRON 9000 em partes     7. telhado em Mode 7 e relógio-sol (ato 3)
   4. objetos, inimigos e perigos    8. grito final e figurinhas do álbum
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, PAL = KA.PAL, Bmp = KA.Bmp, mat = KA.mat, col = KA.human.col, HM = KA.human.M, TAU = U.TAU;
  const def = (n, f) => KA.art.def('f8:' + n, f), art = n => KA.art.get('f8:' + n);

  /* =======================================================
     1. MATERIAIS (aço e tecidos já banhados de pôr do sol)
     ======================================================= */
  const M = {
    aco: mat(['#1c1636', '#38305a', '#5f5880', '#9086a2', '#c9b4b8', '#fbe4d0'], { gloss: 0.4, shine: 14, dither: 0.5 }),
    aco2: mat(['#141030', '#262046', '#423a64', '#665c82', '#94869c'], { gloss: 0.25, dither: 0.5 }),
    terno: mat(['#0a0a22', '#14163c', '#22285a', '#384284', '#5c68aa'], { gloss: 0.18, dither: 0.5 }),
    terno2: mat(['#12143a', '#1f2456', '#343c7c', '#525ca4', '#8088c8'], { gloss: 0.2, dither: 0.4 }),
    verm: mat(['#4a0a1e', '#96142e', '#d82c38', '#ff6a4c', '#ffb890'], { gloss: 0.4, shine: 16, dither: 0.4 }),
    amar: mat(['#6e3c08', '#b87410', '#ffb820', '#ffe070', '#fff6c8'], { gloss: 0.3, dither: 0.3 }),
    ouro: mat(['#6e3206', '#b46a0a', '#f6a81c', '#ffd85c', '#fff8cc'], { gloss: 0.6, shine: 14, dither: 0.35 }),
    preto: mat(['#07050e', '#120e1e', '#221c32', '#3a3250'], { gloss: 0.2, dither: 0.4 }),
    luva: mat(['#3c2f60', '#6e5e8c', '#a897b4', '#dccdd0', '#fbeee0', '#ffffff'], { gloss: 0.1, dither: 0.6 }),
    camisa: mat(['#6a6088', '#a69cb8', '#e0d6dc', '#fff8ee'], { dither: 0.4 }),
    janela: mat(['#ffc850', '#ffe894'], { flat: true, amb: 0.4, noLine: true, prio: 1.4 }),
    janela2: mat(['#30284e'], { flat: true, noLine: true, prio: 1.3 }),
    risco: mat(['#1a1430'], { flat: true, noLine: true, prio: 1.5 }),
    fundo: mat(['#04020a'], { flat: true, noLine: true, prio: 1.6 }),
    tela: mat(['#0c0410', '#1a0814', '#2c0e1a'], { dither: 0.2 }),
    fita: mat(['#142a6e', '#2450b0', '#4a86e8', '#8cc0ff'], { dither: 0.3 }),
    papel: mat(['#a89cb8', '#e4dce4', '#fffaf0', '#ffffff'], { dither: 0.3 }),
    madeira: mat(['#2a0f16', '#4a1c1e', '#743028', '#a04e36', '#cc7c4c'], { gloss: 0.3, shine: 12, dither: 0.6 }),
    couro: mat(['#3a0c18', '#6a1624', '#9c2830', '#cc4c40', '#f08860'], { gloss: 0.3, dither: 0.5 }),
    marmore: mat(['#6a5c80', '#a090ac', '#d8c8cc', '#fff0e2', '#ffffff'], { gloss: 0.3, dither: 0.6 }),
    concreto: mat(['#2c2444', '#4c4264', '#756a86', '#a4969e', '#d4c2b6'], { dither: 0.7 }),
    verde: mat(['#0a5a34', '#20c860', '#a8ffb8'], { flat: true, amb: 0.5, noLine: true, prio: 2 }),
    folha: mat(['#0c2a30', '#144a40', '#24744c', '#58a858', '#a8d870'], { dither: 0.6 }),
    pelo: mat(PAL.dog, { dither: 0.5 }), peloC: mat(['#c8a888', '#f0dcc0', '#ffffff'], { dither: 0.3 }), orelha: mat(['#4e2a14', '#7c481e', '#a86a30', '#cc9050']),
    mochila: mat(['#0c3a40', '#16605e', '#24907e', '#5cc49a', '#b4f0c0'], { dither: 0.45 }), mochila2: mat(['#0a2a34', '#10464a', '#1a6c68', '#3aa088'], { dither: 0.4 }),
    borracha: mat(['#5a0c20', '#a01c30', '#e03a3c', '#ff7c5c'], { dither: 0.3 }), cabo: mat(['#3a1810', '#6e3218', '#a85a28', '#dc9044', '#ffc880'], { gloss: 0.5, shine: 12, dither: 0.5 }),
    led: mat(['#a01020', '#ff3040', '#ff9070'], { flat: true, amb: 0.5, noLine: true, prio: 2.2 }),
  };
  /* caixa de cantos arredondados: o "tijolo" de todas as máquinas da fase (centro x, y, z).
     Por padrão só arredonda o que aparece de frente (barato); o.volta = true arredonda tudo (objetos que giram) */
  function rbox(m, x, y, z, w, h, d, r, mt, o = {}) {
    const X = w / 2 - r, Y = h / 2 - r, Z = d / 2 - r, q = Object.assign({ id: m.pid }, o), l = (a, b) => m.limb(x + a[0], y + a[1], z + a[2], x + b[0], y + b[1], z + b[2], r, r, mt, { id: q.id });
    m.box(x, y, z, w, h - 2 * r, d - 2 * r, mt, q); m.box(x, y, z, w - 2 * r, h, d - 2 * r, mt, q); m.box(x, y, z, w - 2 * r, h - 2 * r, d, mt, q);
    if (o.volta) { for (const a of [-1, 1]) for (const b of [-1, 1]) { l([a * X, b * Y, -Z], [a * X, b * Y, Z]); l([-X, a * Y, b * Z], [X, a * Y, b * Z]); l([a * X, -Y, b * Z], [a * X, Y, b * Z]); } return m; }
    for (const a of [-1, 1]) { l([-X, a * Y, Z], [X, a * Y, Z]); l([a * X, -Y, Z], [a * X, Y, Z]); }
    return m;
  }
  // luz de contorno: o sol está atrás, à direita — acende a borda direita de cada peça
  function rim(b, c = '#ffb060', k = 0.55, w = 2) {
    const s = b.px.slice(), W = b.w, v = C.of(c);
    for (let y = 0; y < b.h; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!s[i]) continue; let n = 0; for (let j = 1; j <= w; j++) if (x + j >= W || !s[i + j]) { n = w + 1 - j; break; } if (n) b.px[i] = C.mix(s[i], v, (k * n) / w); }
    return b;
  }
  // brilho redondo (para somar na tela): centro forte, borda pontilhada
  function brilho(r, cor, k = 1, e = 1.7) { const b = new Bmp(r * 2, r * 2, r, r), c = C.of(cor); for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r; if (d >= 1) continue; const v = Math.pow(1 - d, e) * k, q = v * 8, i = Math.floor(q) + (D.on(x, y, q - Math.floor(q)) ? 1 : 0); if (i > 0) b.set(x, y, C.mix('#000000', c, i / 8)); } return b; }
  /* redução com paleta fixa: média da área → cor mais próxima da paleta do próprio sprite → contorno de novo.
     Sai quase igual a fotografar menor, por uma fração do tempo */
  function reduz(b, k, linha = 0.55) {
    const w = Math.ceil(b.w * k), h = Math.ceil(b.h * k), o = new Bmp(w, h, Math.round(b.ox * k), Math.round(b.oy * k)), cont = new Map();
    for (const c of b.px) if (c) cont.set(c, (cont.get(c) || 0) + 1);
    const ps = [...cont].sort((a, q) => q[1] - a[1]).slice(0, 48).map(q => q[0]), memo = new Map();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let r = 0, g = 0, l = 0, n = 0, t = 0; const x0 = Math.floor(x / k), x1 = Math.min(b.w, Math.ceil((x + 1) / k)), y0 = Math.floor(y / k), y1 = Math.min(b.h, Math.ceil((y + 1) / k));
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const c = b.px[j * b.w + i]; t++; if (c) { r += c & 255; g += (c >>> 8) & 255; l += (c >>> 16) & 255; n++; } }
      if (n < t * 0.5) continue; r /= n; g /= n; l /= n;
      const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (l >> 2); let v = memo.get(key);
      if (v === undefined) { let bd = 1e9; for (const c of ps) { const dr = (c & 255) - r, dg = ((c >>> 8) & 255) - g, dl = ((c >>> 16) & 255) - l, d = dr * dr * 2 + dg * dg * 4 + dl * dl; if (d < bd) { bd = d; v = c; } } memo.set(key, v); }
      o.px[y * w + x] = v;
    }
    if (linha) { // escurece a borda (o contorno some na redução)
      const s = o.px.slice(), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : s[y * w + x]);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (s[y * w + x] && !(at(x - 1, y) && at(x + 1, y) && at(x, y - 1) && at(x, y + 1))) o.px[y * w + x] = C.mix(s[y * w + x], PAL.out, linha);
    }
    return o;
  }
  const F8 = KA.f8arte = { M, rbox, rim, brilho, reduz };

  /* =======================================================
     3. CATRACATRON 9000 — três tamanhos de cada peça:
        G (perto, 1 unidade = 1 pixel), M (médio) e P (longe).
        G é fotografado; M e P são reduções.
     ======================================================= */
  const TAM = F8.TAM = { P: 0.26, M: 0.55, G: 1 };
  const zebra = (x, y, p = 9) => (U.mod(x + y, p * 2) < p ? M.amar : M.preto);   // faixa amarela e preta de "cuidado"

  // cabeça sem o queixo, sem olhos acesos e sem os braços da catraca (desenhados por cima). Origem: eixo da catraca
  const cabeca = m => {
    m.part(); // caixa principal: chapas, parafusos, persianas nas bochechas e sombra debaixo da aba
    rbox(m, 0, 8, 0, 88, 66, 60, 7, M.aco, { paint: (x, y, z) => { if (z < 29) return Math.abs(U.mod(y + 40, 8) - 4) < 0.8 && Math.abs(z) < 20 ? M.risco : null; const ax = Math.abs(x); if (y > 21) return M.aco2; if (ax > 30 && ax < 41 && y < 3 && y > -21 && U.mod(y, 5) < 2) return M.risco; if (Math.abs(y - 5.6) < 0.6 && ax > 13) return M.risco; if (Math.abs(ax - 13) < 0.6 && y < 5 && y > -14) return M.risco; if (Math.hypot(ax - 23, y - 0.5) < 1.7 || Math.hypot(ax - 23, y + 9) < 1.7) return M.aco2; return null; } });
    m.part(); rbox(m, 0, 36, 1, 100, 12, 70, 4, M.aco, { paint: (x, y, z) => (z > 34 && Math.abs(Math.abs(x) - 42) < 1.6 && Math.abs(y) < 1.8 ? M.aco2 : null) });   // aba
    m.part(); m.box(0, 36, 37, 70, 9, 2, M.tela); m.part();                                                                 // letreiro de LED da testa
    // órbitas dos olhos e sobrancelhas de chapa (inclinadas para dentro: brabo)
    for (const s of [-1, 1]) { m.part(); m.box(s * 23, 16, 30, 36, 20, 3, M.preto); m.part(); m.push().tr(s * 23, 26.5, 34).rz(s * 14); rbox(m, 0, 0, 0, 40, 8, 9, 3, M.aco2); m.pop(); }
    // boca: fenda de passar o crachá
    m.part(); rbox(m, 0, -21.5, 31, 68, 13, 7, 3, M.aco2); m.part(); m.box(0, -21.5, 35, 58, 5.5, 1, M.fundo);
    // orelhas: tambores com lâmpada e antena
    for (const s of [-1, 1]) { m.part(); m.cyl(s * 49, 8, 0, 15, 11, 'x', M.aco2, M.aco); m.part(); m.cyl(s * 54, 8, 0, 9.5, 5, 'x', M.verm, M.verm); m.part(); m.limb(s * 50, 20, -4, s * 59, 52, -8, 2.4, 1.5, M.aco, { id: m.pid }); m.part(); m.ball(s * 59.4, 53, -8, 3.8, M.verm); }
    // sirene
    m.part(); m.cyl(0, 44, 0, 14, 5, 'y', M.aco2, M.aco2, { seg: 20 }); m.part(); m.ball(0, 46, 0, [11.5, 12, 11.5], M.verm);
  };
  // queixo com dentes de tecla
  const queixo = m => { m.part(); rbox(m, 0, -9, 0, 82, 21, 58, 6, M.aco, { paint: (x, y, z) => (z > 28 && Math.abs(x) < 31 && Math.abs(y) < 5 ? zebra(x, y, 7) : null) }); m.part(); for (let i = -3; i <= 3; i++) m.limb(i * 8.6, 0, 24, i * 8.6, 4.6, 25, 3.1, 2.5, M.luva, { id: m.pid }); };
  const cubo = m => { m.part(); m.cyl(0, 0, 0, 12, 8, 'z', M.aco2, M.aco, { seg: 20 }); m.part(); m.cyl(0, 0, 3, 8.6, 5, 'z', M.aco2, M.aco2, { seg: 18 }); m.part(); m.ball(0, 0, 5, [6.2, 6.2, 4], M.verm); };
  // um braço da catraca apontando para cima (a montagem gira 3 cópias)
  const braco = m => { m.part(); m.limb(0, 4, 0, 0, 44, 8, 5.4, 5.8, M.aco, { id: m.pid, paint: h => (h > 0.62 && h < 0.7 ? M.risco : null) }); }, bola = m => { m.part(); m.ball(0, 0, 0, 9, M.verm); };
  // peito: paletó blindado que também é prédio (janelinhas acesas), camisa e gravata
  const torso = m => {
    m.part(); m.limb(0, 66, 0, 0, 86, 0, 26, 23, M.preto, { paint: h => (U.mod(h * 5, 1) < 0.4 ? M.aco2 : null) }); // pescoço sanfonado
    const jan = (x, y, z) => { if (z < 34) return null; const ax = Math.abs(x); if (ax > 45 && ax < 81 && y < 30 && y > -54) { const cx = U.mod(ax - 45, 9), cy = U.mod(y + 54, 12); if (cx > 1.6 && cx < 7.4 && cy > 2.5 && cy < 9.5) return U.hash2(Math.floor((ax - 45) / 9) + (x > 0 ? 7 : 0), Math.floor((y + 54) / 12), 5) < 0.62 ? M.janela : M.janela2; } return null; };
    m.part(); rbox(m, 0, 4, 0, 178, 124, 72, 12, M.terno, { paint: jan });
    // camisa em V, lapelas
    m.part(); m.tri([-22, 66, 37.5], [22, 66, 37.5], [0, 4, 39], M.camisa, { two: true, paint: (x, y) => (Math.abs(Math.abs(x) - (y - 4) * 0.3) < 1.2 ? HM.white : null) });
    for (const s of [-1, 1]) { m.part(); m.tri([s * 3, -2, 41], [s * 47, 64, 41], [s * 19, 66, 41], M.terno2, { two: true, n: [[s * -0.5, 0.2, 0.8], [s * 0.2, 0.7, 0.7], [s * -0.4, 0.5, 0.8]] }); m.tri([s * 3, -2, 41], [s * 41, 30, 41], [s * 47, 64, 41], M.terno2, { two: true, n: [[s * -0.5, 0.2, 0.8], [s * 0.3, -0.3, 0.9], [s * 0.2, 0.7, 0.7]] }); m.part(); m.limb(s * 41, 30, 42, s * 32, 40, 42, 1, 1, M.preto, { id: m.pid }); }
    // gravata: nó + lâmina arredondada recortada em ponta
    m.part(); m.ball(0, 58, 41, [10, 8, 7], M.verm); m.part();
    m.ball(0, 10, 36, [20, 52, 12], M.verm, { paint: (x, y) => { const Y = y * 52, w = Y > -34 ? 5.4 + (40 - Y) * 0.115 : (Y + 48) * 0.95; return Y > 42 || Y < -48 || Math.abs(x * 20) > w ? false : U.mod(Y + x * 20 * 0.8, 17) < 3.4 ? M.borracha : null; } });
    // bolso com lencinho e botões
    m.part(); m.box(57, 43, 37, 26, 4, 2, M.terno2); m.part(); m.tri([49, 45, 38], [63, 45, 38], [54, 57, 38], M.camisa, { two: true }); m.tri([57, 45, 38], [67, 45, 38], [64, 54, 38], M.camisa, { two: true });
    m.part(); for (const y of [-20, -40]) m.ball(24, y, 37, [3.4, 3.4, 2], M.ouro);
    // cinto zebrado
    m.part(); rbox(m, 0, -62, 0, 182, 14, 76, 4, M.preto, { paint: (x, y, z) => (z > 36 ? zebra(x, y, 10) : null) });
  };
  const ombro = m => { m.part(); m.ball(0, 0, 0, [37, 34, 34], M.aco, { paint: (x, y, z) => (Math.abs(y + 0.36) < 0.14 ? zebra(x * 37, y * 34, 7) : Math.abs(y - 0.02) < 0.025 ? M.risco : Math.hypot(Math.abs(x) - 0.42, y - 0.36) < 0.07 && z > 0 ? M.aco2 : null) }); m.part(); m.cyl(0, 34, 0, 9, 6, 'y', M.aco2); m.part(); m.ball(0, 38, 0, [7, 8, 7], M.verm); };
  // gomo do braço telescópico: bola de aço com anel
  const gomo = m => { m.part(); m.ball(0, 0, 0, 18, M.aco, { paint: (x, y) => (Math.abs(y) < 0.2 ? M.preto : Math.abs(y) < 0.27 ? M.risco : null) }); };
  // punho fechado visto de frente (luva branca, nós de borracha vermelha)
  const punho = m => {
    m.part(); m.cyl(0, 0, -22, 31, 14, 'z', M.terno, M.terno, { seg: 20 }); m.part(); m.cyl(0, 0, -13, 33, 8, 'z', M.camisa, M.camisa, { seg: 20 }); m.part(); m.ball(0, 0, 0, [39, 35, 26], M.luva);
    for (let i = 0; i < 4; i++) { const x = -27 + i * 18; m.part(); m.limb(x, 23, 8, x, 14, 27, 10.5, 10.5, M.luva, { id: m.pid }); m.limb(x, 14, 27, x, -12, 27, 10.2, 9.4, M.luva, { id: m.pid }); m.part(); m.ball(x, 17, 33, [7, 6.4, 6], M.verm); }
    m.part(); m.limb(-32, -10, 16, -14, -24, 33, 10, 9.5, M.luva, { id: m.pid }); m.limb(-14, -24, 33, 12, -24, 36, 9.5, 8.6, M.luva, { id: m.pid });
  };
  // mão agarrando a mureta: dedos dobrados para a frente
  const garra = m => { m.part(); m.ball(0, 14, -12, [42, 22, 24], M.luva); for (let i = 0; i < 4; i++) { const x = -30 + i * 20; m.part(); m.limb(x, 18, -4, x, 16, 16, 11, 11, M.luva, { id: m.pid }); m.limb(x, 16, 16, x, -10, 19, 10.6, 9, M.luva, { id: m.pid }); m.part(); m.ball(x, 20, 17, [7, 5.6, 6], M.verm); } m.part(); m.limb(-38, 10, -4, -50, -4, 12, 10, 8.6, M.luva, { id: m.pid }); };
  // mão espalmada (tapa e o "segura o ponteiro"): palma para a frente
  const palma = m => { m.part(); m.cyl(0, -34, -6, 24, 12, 'y', M.terno, M.terno, { seg: 18 }); m.part(); m.cyl(0, -26, -5, 26, 7, 'y', M.camisa, M.camisa, { seg: 18 }); m.part(); m.ball(0, -4, 0, [34, 27, 14], M.luva); for (let i = 0; i < 4; i++) { const x = -25 + i * 16.6; m.part(); m.limb(x, 10, 2, x * 1.3, 42 - Math.abs(i - 1.5) * 4, 6, 9.4, 8, M.luva, { id: m.pid }); } m.part(); m.limb(28, -10, 4, 50, 8, 10, 9.6, 8.4, M.luva, { id: m.pid }); m.part(); m.ball(0, -6, 12, [15, 11, 4], M.borracha); };
  // perna de calça social: coxa, joelho com lâmpada e sapato (só aparece de longe)
  const perna = m => { m.part(); m.limb(0, 74, 0, 0, 40, 0, 27, 22, M.terno, { id: m.pid }); m.part(); m.limb(0, 36, 0, 0, -8, 0, 19, 17, M.terno, { id: m.pid, paint: (h, nx, ny, nz) => (Math.abs(nx) < 0.07 && nz > 0 ? M.terno2 : null) }); m.part(); m.ball(0, 38, 12, [17, 16, 14], M.aco); m.part(); m.ball(0, 38, 24, [10, 10, 6], M.verm); m.part(); m.ball(0, -14, 14, [23, 12, 32], M.preto); m.limb(-16, -20, 14, 16, -20, 14, 5, 5, M.aco2, { id: m.pid }); };
  const PARTES = { cabeca: [cabeca, 130, 120, 65, 66, -7], queixo: [queixo, 94, 38, 47, 14, -7], cubo: [cubo, 30, 30, 15, 15, 0], braco: [braco, 16, 54, 8, 52, 0], bola: [bola, 22, 22, 11, 11, 0], torso: [torso, 198, 166, 99, 92, -4], ombro: [ombro, 82, 84, 41, 48, -6], gomo: [gomo, 40, 40, 20, 20, 0], punho: [punho, 92, 88, 46, 44, 0], garra: [garra, 122, 62, 66, 40, 0], palma: [palma, 116, 104, 52, 56, 0], perna: [perna, 62, 140, 31, 106, 0] };
  for (const p in PARTES) {
    const [fn, w, h, ox, oy, pitch] = PARTES[p];
    def('r:' + p + ':G', () => rim(KA.photo(fn, { w, h, ox, oy, s: 1, ss: 1, pitch, outlineK: 0.88, lineK: 0.5, lineZ: 1.6 }), '#ffb060', 0.5, 2));
    for (const t of ['M', 'P']) def('r:' + p + ':' + t, () => rim(reduz(art('r:' + p + ':G'), TAM[t]), '#ffb060', 0.35, 1));
  }
  F8.partes = Object.keys(PARTES);

  // olhos de LED (matriz de 11x6 quadradinhos). Desenhado para o olho esquerdo da tela; o direito é espelhado
  const LED = {
    bravo: ['##.........', '#####......', '########...', '##########.', '.#########.', '...######..'],
    normal: ['...........', '.#########.', '.#########.', '.#########.', '.#########.', '...........'],
    pisca: ['...........', '...........', '...........', '.#########.', '...........', '...........'],
    x: ['.##....##..', '..##..##...', '...####....', '...####....', '..##..##...', '.##....##..'],
    medo: ['...#####...', '..#######..', '..###.###..', '..###.###..', '..#######..', '...#####...'],
    feliz: ['...........', '...#####...', '.#########.', '.###...###.', '.#.......#.', '...........'],
    tonto: ['..#######..', '.#.......#.', '.#..###..#.', '.#..#.#..#.', '.#..#....#.', '..#..####..'],
  };
  const TOM = { verm: ['#6e0a1c', '#ff2c3c', '#ffa890'], verde: ['#0a5a34', '#28e468', '#d0ffd8'], amar: ['#7a4408', '#ffb820', '#fff4b0'], azul: ['#12306e', '#58a8ff', '#e0f4ff'] };
  for (const f in LED) for (const c in TOM) def('olho:' + f + ':' + c, () => { const b = new Bmp(35, 20, 17, 10), T = TOM[c]; LED[f].forEach((r, y) => { for (let x = 0; x < 11; x++) { const on = r[x] === '#', X = 1 + x * 3, Y = 1 + y * 3; b.rect(X, Y, 2, 2, on ? T[1] : '#241a30'); if (on) b.set(X, Y, T[2]); } }); return b; });

  // interior da boca: rolos de papel e escuridão; a língua é uma fita de comprovante de ponto
  def('r:boca', () => { const b = new Bmp(68, 30, 34, 0); b.rect(0, 0, 68, 30, (x, y) => D.pick(C.list(['#04020a', '#12061a', '#2a0c24', '#4a1430']), 0.9 - Math.abs(x - 34) / 40 - y / 60, x, y)); for (const y of [6, 16]) b.rect(5, y, 58, 5, (x, j) => D.pick(M.aco.ramp, 0.75 - Math.abs(j - y - 1.4) * 0.22 - (x % 11 === 0 ? 0.3 : 0), x, j)); return b; });
  def('r:lingua', () => { const b = new Bmp(24, 46, 12, 0); b.rect(0, 0, 24, 44, (x, y) => (x === 0 || x === 23 ? '#b8a8bc' : y % 6 === 3 && x > 3 && x < 20 - ((y * 5) % 9) ? '#a090b0' : y > 38 && (x + y) % 6 < 2 ? 0 : '#fff6ea')); b.text('PLIM!', 12, 14, '#d82c38', { align: 'center' }); return b.outline(); });
  // crachá-mestre: o coração do robô (e o brinquedo da Farofa)
  const mestre = m => { m.part(); rbox(m, 0, 0, 0, 24, 32, 4, 2, M.ouro, { volta: true, paint: (x, y, z) => { if (Math.abs(z) < 1.9) return null; if (Math.abs(x) > 9.6 || Math.abs(y) > 13.6) return null; if (y > 8) return M.verm; if (Math.hypot(x, y - 1) < 6) return Math.hypot(x, y - 1) < 2.2 ? M.verm : Math.abs(((Math.atan2(y - 1, x) / TAU) * 3 + 10.25) % 1 - 0.5) > 0.36 ? M.aco : M.camisa; if (Math.abs(y + 9) < 1 || (Math.abs(y + 12) < 0.8 && Math.abs(x) < 6)) return M.risco; return M.papel; } }); m.part(); m.limb(-4, 17, 0, 4, 17, 0, 1.6, 1.6, M.aco, { id: m.pid }); };
  def('mestre', () => [0, 40, 78, 140, 180, 220, 262, 320].map(y => KA.photo(mestre, { w: 34, h: 44, ox: 17, oy: 23, s: 1, yaw: y, pitch: 6, ss: 2 })));

  /* montagem articulada. r = {
       x, y: centro do peito na tela; k: escala; rot: inclinação do corpo;
       cx, cy, crot: deslocamento da cabeça (unidades do robô); boca 0..1; giro: ângulo da catraca do rosto; giroR: comprimento dos braços da catraca
       olho, cor, olhar (-1..1), led: texto da testa, ledT: rolagem;
       mao: [{ x, y, t: 'punho'|'garra'|'palma'|null, s, rot, atras }, idem] posição da mão esquerda/direita da tela, em unidades relativas ao peito (null = ombro sem braço)
       pernas: [dy, dy] (só de longe) | null; mestre: true mostra o crachá-mestre; flash: 0..1; luz: { olhos, joelhos, boca } 0..1 (verde = pode acertar)
       sem: Set de peças já perdidas } */
  F8.tier = k => (k > 0.74 ? 'G' : k > 0.36 ? 'M' : 'P');
  F8.robo = function (g, r) {
    const k = r.k, T = F8.tier(k), s = k / TAM[T], co = Math.cos(r.rot || 0), si = Math.sin(r.rot || 0), sem = r.sem || NADA, tint = r.flash > 0 ? [r.flashC || '#ffffff', r.flash] : undefined;
    const pt = (x, y) => [r.x + (x * co + y * si) * k, r.y + (x * si - y * co) * k];                                  // unidades do robô (y para cima) → tela
    const p = (n, x, y, o = {}) => { const [X, Y] = pt(x, y), b = art('r:' + n + ':' + T); g.sprEx(b, X, Y, { sx: s * (o.sx || 1), sy: s * (o.sy || 1), rot: (r.rot || 0) + (o.rot || 0), flip: o.flip, tint: o.tint || tint }); };
    const extra = (n, x, y, o = {}) => { const [X, Y] = pt(x, y); g.sprEx(n, X, Y, Object.assign({ s: k, rot: r.rot || 0, tint }, o)); };
    const braco = i => { // braço telescópico: gomos entre o ombro e a mão, com cotovelo em curva
      const q = r.mao && r.mao[i], sg = i ? 1 : -1; if (sem.has('mao' + i) || !q || !q.t) return; const ax = sg * 104, ay = 40, mx = (ax + q.x) / 2 + sg * (q.dobra === undefined ? 26 : q.dobra), my = (ay + q.y) / 2 - 10, n = 5;
      for (let j = 1; j <= n; j++) { const t = j / (n + 1), u = 1 - t; p('gomo', u * u * ax + 2 * u * t * mx + t * t * q.x, u * u * ay + 2 * u * t * my + t * t * q.y, { sx: 0.82 + t * 0.2, sy: 0.82 + t * 0.2, rot: t * 0.6 * sg }); }
      p(q.t, q.x, q.y, { sx: q.s || 1, sy: q.s || 1, rot: q.rot || 0, flip: i === 1 });
    };
    if (r.pernas && !sem.has('pernas')) for (const i of [0, 1]) p('perna', (i ? 1 : -1) * 48, -128 + r.pernas[i], { flip: i === 1 });
    for (const i of [0, 1]) if (r.mao && r.mao[i] && r.mao[i].atras) braco(i);
    if (!sem.has('torso')) p('torso', 0, 0);
    // cordão e crachá-mestre
    if (r.mestre && !sem.has('torso')) { const bal = Math.sin((r.t || 0) * 0.05) * 3, [x0, y0] = pt(-25, 64), [x1, y1] = pt(25, 64), [xm, ym] = pt(bal, 6), w = Math.max(1, 3 * k); for (const [x, y] of [[x0, y0], [x1, y1]]) g.poly([[x - w, y], [x + w, y], [xm + w, ym], [xm - w, ym]], '#3a78e0', {}); extra(art('mestre')[0], bal, -14, { s: k * 1.05, rot: bal * 0.03 }); }
    for (const i of [0, 1]) if (!sem.has('ombro' + i)) p('ombro', (i ? 1 : -1) * 104, 44, { flip: i === 1 });
    if (!sem.has('cabeca')) {
      const hx = r.cx || 0, hy = 107 + (r.cy || 0), hr = r.crot || 0, ch = Math.cos(hr), sh = Math.sin(hr), h = (x, y) => [hx + x * ch + y * sh, hy + (-x * sh + y * ch)], open = (r.boca || 0) * 24;
      if (open > 1) { const [a, b] = h(0, -24); extra(art('r:boca'), a, b, { rot: (r.rot || 0) + hr }); if (r.luz && r.luz.boca) { const [X, Y] = pt(...h(0, -36)); g.sprEx(art('luz:verde'), X, Y, { s: k * 1.5 * r.luz.boca, blend: 'add' }); } if (r.lingua) { const [c, d] = h(Math.sin((r.t || 0) * 0.1) * 6, -30); extra(art('r:lingua'), c, d, { rot: (r.rot || 0) + hr + Math.sin((r.t || 0) * 0.13) * 0.2, sy: r.lingua }); } }
      if (!sem.has('queixo')) { const [a, b] = h(0, -32 - open); p('queixo', a, b, { rot: hr }); }
      { const [a, b] = h(0, 0); p('cabeca', a, b, { rot: hr }); }
      // olhos
      const cor = r.cor || 'verm', lk = (r.olhar || 0) * 3; if (r.olho !== 'apagado') for (const sg of [-1, 1]) { const [a, b] = h(sg * 23 + lk, 15.5); if (k > 0.36) extra(art('olho:' + (r.olho || 'bravo') + ':' + cor), a, b, { flip: sg > 0, rot: (r.rot || 0) + hr }); else { const [X, Y] = pt(a, b); g.rect(X - 4 * k * 3, Y - 1, Math.max(3, 26 * k), Math.max(2, 9 * k), TOM[cor][1]); } }
      if (r.brilhoOlho) for (const sg of [-1, 1]) { const [X, Y] = pt(...h(sg * 23 + lk, 15.5)); g.sprEx(art('luz:' + cor), X, Y, { s: k * r.brilhoOlho, blend: 'add' }); }
      // letreiro da testa (texto num Bmp próprio, para poder rolar dentro do recorte)
      if (r.led && k > 0.4 && Math.abs((r.rot || 0) + hr) < 0.12) {
        const [X, Y] = pt(...h(0, 38)), w = Math.round(70 * k), b = letreiro(r.led, r.ledC || '#ff5040'), x0 = Math.round(X - w / 2), y0 = Math.round(Y - 4.5); g.rect(x0, y0, w, 9, '#14040c');
        g.clip(x0 + g.ox, y0 + g.oy, w, 9); g.spr(b, b.w <= w - 2 ? Math.round(X - b.w / 2) : Math.round(X + w / 2 - U.mod((r.ledT || 0) * 0.6, b.w + w)), y0 + 1); g.clip();
      }
      // a catraca do rosto
      const gr = r.giro || 0, len = r.giroR || 0.5; if (!sem.has('rotor')) { for (let i = 0; i < 3; i++) { const a = gr + (i * TAU) / 3, [X, Y] = h(0, 0), [BX, BY] = h(Math.sin(a) * 49 * len, Math.cos(a) * 49 * len); p('braco', X, Y, { rot: hr + a, sy: len }); p('bola', BX, BY); } const [X, Y] = h(0, 0); p('cubo', X, Y, { rot: hr }); }
    }
    for (const i of [0, 1]) if (r.mao && r.mao[i] && !r.mao[i].atras) braco(i);
    if (r.luz && r.luz.joelhos && r.pernas) for (const i of [0, 1]) { const [X, Y] = pt((i ? 1 : -1) * 48, -90 + r.pernas[i]); g.sprEx(art('luz:verde'), X, Y, { s: Math.max(0.35, k * 1.2) * r.luz.joelhos, blend: 'add' }); }
  };

  /* =======================================================
     5. CORREDOR DA DIRETORIA E SALA DO SR. CATRACA
        A parede fica num plano mais ao fundo (rola a 0,805 da
        câmera) e o piso é Mode 7 na mesma perspectiva.
     ======================================================= */
  const mogno = C.list(['#2a1020', '#451a2a', '#662a34', '#8a4040', '#b06050', '#dc9468']), ouroC = C.list(['#7a3e10', '#b8741c', '#f0b03c', '#ffe08c']);
  // painel de madeira com almofada em relevo
  const painel = (b, x, y, w, h, q = mogno, o = {}) => {
    b.rect(x, y, w, h, (X, Y) => D.pick(q, 0.44 + (U.noise(X / 5, Y / 26, o.sem || 4) - 0.5) * 0.34 - ((Y - y) / h) * 0.16, X, Y));
    const m = o.m === undefined ? 5 : o.m; b.frame(x + m, y + m, w - m * 2, h - m * 2, q[1]); b.rect(x + m, y + m, w - m * 2, 1, q[0]); b.rect(x + m, y + m, 1, h - m * 2, q[0]); b.rect(x + m, y + h - m - 1, w - m * 2, 1, q[4]); b.rect(x + w - m - 1, y + m, 1, h - m * 2, q[4]);
    if (w - m * 2 > 9 && h - m * 2 > 9) b.rect(x + m + 3, y + m + 3, w - m * 2 - 6, h - m * 2 - 6, (X, Y) => D.pick(q, 0.56 + (U.noise(X / 5, Y / 26, 9) - 0.5) * 0.3 - ((Y - y - m) / h) * 0.12, X, Y)), b.rect(x + m + 3, y + m + 3, w - m * 2 - 6, 1, q[4]);
    b.rect(x, y, 1, h, q[0]); b.rect(x + 1, y, 1, h, q[4]); return b;
  };
  const friso = (b, x, y, w, q = ouroC) => { b.rect(x, y, w, 1, q[3]); b.rect(x, y + 1, w, 1, q[2]); b.rect(x, y + 2, w, 1, q[1]); b.rect(x, y + 3, w, 1, '#200c18'); };
  // papel de parede verde-petróleo com a catraca da firma em dourado apagado
  def('cor:parede', () => {
    const w = 128, h = 150, b = new Bmp(w, h), q = C.list(['#0c2430', '#12343e', '#1a464c', '#235a5a', '#2f7068']);
    b.rect(0, 0, w, 100, (x, y) => { const X = U.mod(x + ((y / 32) | 0) * 16, 32) - 16, Y = U.mod(y, 32) - 17, d = Math.hypot(X, Y), a = U.mod(Math.atan2(X, -Y) / TAU * 3 + 0.5, 1) - 0.5, mot = d < 3.4 || (d < 11.5 && Math.abs(a) * d * 2.1 < 1.5) || (d >= 9.6 && d < 13 && Math.abs(a) < 0.12); return D.pick(q, 0.5 - Math.abs(y - 62) * 0.0052 + (mot ? 0.27 : 0) + (x % 16 === 0 ? -0.1 : 0), x, y); });
    b.rect(0, 0, w, 13, (x, y) => D.pick(mogno, 0.12 + y * 0.03, x, y)); friso(b, 0, 13, w); b.rect(0, 17, w, 4, '#0a1c28');
    friso(b, 0, 98, w); for (let i = 0; i < 4; i++) painel(b, i * 32, 102, 32, 42); b.rect(0, 144, w, 6, (x, y) => mogno[y === 144 ? 5 : y < 147 ? 3 : 1]);
    b.rect(0, 13, 14, 131, (x, y) => D.pick(mogno, 0.66 - Math.abs(x - 5) * 0.09, x, y)); b.rect(14, 17, 3, 127, '#0a1a26'); for (const y of [13, 98, 138]) { b.rect(-1, y, 16, 7, (x, Y) => ouroC[Y === y ? 3 : Y < y + 3 ? 2 : Y < y + 5 ? 1 : 0]); }                 // pilastra
    b.opaque = true; return b;
  });
  const passadeira = (x, y, q, am) => { const X = U.mod(x, 32) - 16, Y = U.mod(y, 32) - 16, d = Math.abs(X) + Math.abs(Y); return d < 4 ? am[2] : d > 12 && d < 15 ? D.pick(q, 0.3, x, y) : D.pick(q, 0.55 + (U.hash2(x, y, 4) - 0.5) * 0.3, x, y); };
  def('cor:piso', () => { const b = new Bmp(128, 128), q = C.list(['#5a1024', '#8a1a2c', '#b82c38', '#d84c48']), am = ouroC; b.rect(0, 0, 128, 128, (x, y) => { if (y >= 26 && y < 98) { const e = Math.min(y - 26, 97 - y); if (e < 2 || (e > 4 && e < 6)) return am[2]; if (e < 5) return am[1]; return passadeira(x, y, q, am); } const t = (x + ((y >> 3) & 1) * 16) & 31, tom = U.hash2((x + ((y >> 3) & 1) * 16) >> 5, y >> 3, 6); return (y & 7) === 0 || t === 0 ? mogno[0] : D.pick(mogno, 0.3 + tom * 0.3 + (U.noise(x / 9, y, 7) - 0.5) * 0.2, x, y); }); return b; });
  // quadros do "funcionário do mês": é sempre ele
  const moldura = (b, w, h) => { for (let i = 0; i < 4; i++) { b.rect(i, i, w - i * 2, 1, ouroC[i === 1 ? 3 : 2]); b.rect(i, i, 1, h - i * 2, ouroC[i === 1 ? 3 : 2]); b.rect(i, h - 1 - i, w - i * 2, 1, ouroC[i === 2 ? 1 : 0]); b.rect(w - 1 - i, i, 1, h - i * 2, ouroC[i === 2 ? 1 : 0]); } return b; };
  const MESES = [['JAN', 'serio'], ['FEV', 'feliz'], ['MAR', 'bravo'], ['ABR', 'normal'], ['MAI', 'grito'], ['JUN', 'malandro']];
  def('quadros', () => MESES.map(([m, e]) => { const b = new Bmp(36, 50, 18, 25); b.rect(0, 0, 36, 50, '#1a0c18'); b.paste(KA.portrait('catraca', e, 0, 28), 4, 4); b.rect(4, 32, 28, 14, '#f0dcb0'); b.text(m, 18, 36, '#6a1830', { align: 'center' }); moldura(b, 36, 50); return b.outline(); }));
  def('cofre', () => { const b = new Bmp(32, 40, 16, 20); b.rect(0, 0, 32, 40, '#1a0c18'); b.rect(2, 2, 28, 36, (x, y) => D.pick(C.list(['#0c0814', '#1c1428', '#2e2240']), 0.2 + y / 60, x, y)); return b.outline(); });
  // plaquinhas de metal com avisos da firma
  const placa = (s, w, o = {}) => { const L = KA.font.wrap(s, w - 10), h = L.length * 10 + 7, b = new Bmp(w, h, w >> 1, h >> 1); b.rect(0, 0, w, h, (x, y) => D.pick(o.q || C.list(['#a87c40', '#d8ac58', '#f8dc90']), 0.85 - y / h * 0.5, x, y)); b.frame(1, 1, w - 2, h - 2, o.f || '#7a4a18'); L.forEach((t, i) => b.text(t, w / 2, 4 + i * 10, o.c || '#4a1c20', { align: 'center' })); if (o.ast) { const n = o.ast === 'fim' ? L.length - 1 : 0, m = KA.font.width(L[n]) / 2, X = Math.round(w / 2 + (o.ast === 'fim' ? m + 2 : -m - 7)), Y = 3 + n * 10; [10, 4, 31, 4, 10].forEach((q, j) => { for (let i = 0; i < 5; i++) if (q & (16 >> i)) b.set(X + i, Y + j, '#b01c28'); }); } for (const [x, y] of [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]]) b.set(x, y, '#fff4c8'); return b.outline(); };
  def('placas', () => [placa('MISSÃO: GIRAR. VISÃO: GIRAR MAIS.', 92), placa('SORRIA! VOCÊ ESTÁ SENDO CRONOMETRADO', 104), placa('BANHEIRO: 3 MIN (COM RECIBO)', 102), placa('AQUI SOMOS UMA FAMÍLIA', 78, { ast: 'fim' }), placa('SEM FERIADO', 86, { ast: 'ini' })]);
  def('batasign', () => placa('BATA ANTES DE ENTRAR', 66, { q: C.list(['#d8c8b0', '#f4ead4', '#fffaf0']), f: '#c03040', c: '#a01c30' }));
  // arandela
  def('arandela', () => KA.photo(m => { m.part(); m.limb(0, -7, 0, 0, 0, 5, 1.6, 1.4, M.ouro); m.ball(0, -8, 0, [3.4, 4.4, 2], M.ouro); m.part(); m.limb(0, 2, 6, 0, 10, 6, 4, 6.4, mat(['#d87830', '#ffb858', '#ffe4a0', '#fffbe8'], { amb: 0.35 })); }, { w: 20, h: 30, ox: 10, oy: 17, s: 1 }));
  // porta dupla da diretoria: [fechada, aberta]
  def('porta', () => [0, 1].map(ab => { const w = 92, h = 118, b = new Bmp(w, h, w >> 1, h); b.rect(0, 0, w, h, (x, y) => D.pick(mogno, 0.7 - Math.abs(x - 46) * 0.006, x, y)); friso(b, 0, 0, w); friso(b, 2, 12, w - 4); b.rect(8, 18, 76, 100, '#14060e');
    if (ab) { b.rect(8, 18, 76, 100, (x, y) => D.pick(C.list(['#6a2038', '#b84040', '#ff8a48', '#ffd080', '#fff4c8']), 1 - Math.hypot((x - 46) / 46, (y - 76) / 84) * 0.75, x, y)); for (const s of [0, 1]) b.poly(s ? [[83, 18], [70, 24], [70, 116], [83, 118]] : [[8, 18], [21, 24], [21, 116], [8, 118]], mogno[2]); }
    else for (const s of [0, 1]) { const x = 8 + s * 38; painel(b, x, 18, 38, 34, mogno, { m: 4 }); painel(b, x, 52, 38, 66, mogno, { m: 4 }); b.ellipse(s ? 50 : 42, 70, 2.6, 3.6, ouroC[2]); b.set(s ? 49 : 41, 68, ouroC[3]); }
    if (!ab) { b.ring(46, 38, 12, 2, ouroC[2]); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; b.line(46, 38, 46 + Math.sin(a) * 10, 38 - Math.cos(a) * 10, ouroC[3], 2); } }
    return b.outline(); }));

  // parede da diretoria: três janelões (vazados), colunas, estante e lambri
  F8.JAN = [[44, 104], [168, 104], [292, 104]];                                                                                                                           // [x, largura] de cada janela
  def('dir:parede', () => {
    const w = 440, h = 150, b = new Bmp(w, h), q = C.list(['#3a1430', '#5a2040', '#84344c', '#ac5054', '#d87c60']);
    b.rect(0, 0, w, h, (x, y) => D.pick(q, 0.46 + (U.noise(x / 40, y / 30, 2) - 0.5) * 0.3 - (y < 24 ? (24 - y) * 0.02 : 0), x, y));
    b.rect(0, 0, w, 15, (x, y) => D.pick(mogno, x % 44 < 3 ? 0.1 : 0.36 + (y > 11 ? 0.3 : 0), x, y)); friso(b, 0, 15, w);
    for (const [x, jw] of F8.JAN) { // vão da janela, caixilho e divisórias
      b.rect(x - 5, 21, jw + 10, 82, (X, Y) => D.pick(mogno, X < x ? 0.75 : X > x + jw ? 0.3 : 0.55, X, Y)); b.frame(x - 5, 21, jw + 10, 82, mogno[0]); b.rect(x - 1, 25, jw + 2, 74, ouroC[1]); for (let Y = 26; Y < 98; Y++) for (let X = x; X < x + jw; X++) b.px[Y * w + X] = 0;
      for (const X of [x + 34, x + 69]) { b.rect(X - 1, 26, 1, 72, mogno[4]); b.rect(X, 26, 2, 72, mogno[1]); } b.rect(x, 44, jw, 1, mogno[4]); b.rect(x, 45, jw, 2, mogno[1]);
    }
    friso(b, 0, 103, w); for (let i = 0; i < 11; i++) painel(b, i * 40, 107, 40, 37, mogno, { sem: 12 }); b.rect(0, 144, w, 6, (x, y) => mogno[y === 144 ? 5 : y < 147 ? 3 : 1]);
    // estante de troféus à esquerda e diplomas à direita
    b.rect(2, 24, 34, 79, mogno[1]); b.frame(2, 24, 34, 79, mogno[4]); for (const y of [48, 74, 100]) { b.rect(3, y, 32, 3, mogno[3]); b.rect(3, y, 32, 1, mogno[5]); } const liv = C.list(['#a83848', '#3a6a9a', '#d09038', '#5a8a58', '#7a4a90', '#d8ccc0']), r = U.rng(4); for (const y of [48, 74]) for (let x = 5; x < 33;) { const lw = 2 + r.int(3), lh = 11 + r.int(8); if (r() < 0.8) { b.rect(x, y - lh, lw, lh, liv[r.int(6)]); b.rect(x, y - lh, 1, lh, '#ffe0b0'); } x += lw + 1; }
    for (const [x, s] of [[412, 'MBA EM GIRAR'], [412, 'PHD EM TRAVAR']].map((v, i) => [v[0], v[1], i])) { const y = s[0] === 'M' ? 28 : 66; b.rect(x - 9, y, 34, 30, '#f4e4c0'); moldura(b, 0, 0); b.frame(x - 9, y, 34, 30, ouroC[2]); b.frame(x - 8, y + 1, 32, 28, ouroC[0]); KA.font.wrap(s, 32).forEach((t, i) => b.text(t, x + 8, y + 4 + i * 8, '#7a2038', { align: 'center' })); }
    return b;
  });
  // cortina de veludo (balança com o vento) e cacos que sobram na janela quebrada
  def('cortina', () => { const w = 22, h = 82, b = new Bmp(w, h, 0, 0), q = C.list(['#4a0c26', '#7a1630', '#ac2a3c', '#d84c4c', '#ff8a68']); b.rect(0, 0, w, h, (x, y) => (x > 19 - Math.max(0, Math.sin((y / h) * 3)) * 5 + (y > 60 ? (y - 60) * 0.2 : 0) ? 0 : D.pick(q, 0.5 + Math.sin(x * 1.05 + y * 0.012) * 0.32 - y * 0.0016, x, y))); b.rect(0, 54, 15, 3, ouroC[2]); b.rect(0, 56, 15, 1, ouroC[0]); return b; });
  def('bando', () => { const w = 128, b = new Bmp(w, 13), q = C.list(['#4a0c26', '#7a1630', '#ac2a3c', '#d84c4c', '#ff8a68']); b.rect(0, 0, w, 13, (x, y) => { const d = 7 + Math.abs(Math.sin((x / 32) * Math.PI)) * 5; return y > d ? 0 : y > d - 1.6 ? ouroC[x & 1 ? 2 : 3] : D.pick(q, 0.75 - y * 0.045 - Math.abs(Math.cos((x / 32) * Math.PI)) * 0.3, x, y); }); return b; });
  def('cacosjanela', () => { const w = 104, h = 72, b = new Bmp(w, h), r = U.rng(12), v = C.list(['#ffd0a0', '#ffecd0', '#c890b0']); const caco = (x, y, dx, dy, t) => { const l = 6 + r() * 15, e = 4 + r() * 6; b.poly([[x - dy * e, y - dx * e], [x + dx * l + (r() - 0.5) * 6, y + dy * l + (r() - 0.5) * 6], [x + dy * e, y + dx * e]], v[t]); }; for (let i = 0; i < 9; i++) { caco(r() * w, 0, 0, 1, i % 3); caco(r() * w, h, 0, -1, (i + 1) % 3); } for (let i = 0; i < 5; i++) { caco(0, r() * h, 1, 0, i % 3); caco(w, r() * h, -1, 0, (i + 1) % 3); } return b; });
  // piso de mármore xadrez com tapete e a luz que entra pelas janelas (512x128)
  def('dir:piso', () => { const W2 = 512, b = new Bmp(W2, 128), cl = C.list(['#6a4660', '#8e6270', '#b48880', '#dcb294', '#fbdcb4']), es = C.list(['#2c1838', '#40224a', '#5a3258', '#7c4a66', '#a86c74']), qt = C.list(['#4a0c2a', '#781a3a', '#a42c46', '#c84850']);
    b.rect(0, 0, W2, 128, (x, y) => { const tx = x >> 5, ty = y >> 5, lx = x & 31, ly = y & 31, veio = Math.abs(U.noise(x / 13 + 7, y / 17, 3) - 0.5) < 0.035 ? 0.18 : 0, luz = F8.JAN.some(([jx, jw]) => { const u = (x - 36 - (jx + jw / 2 - 220) * 1.24 - 188 + (y - 8) * 0.55) / 1.24; return y > 6 && y < 92 && Math.abs(u) < jw / 2 && Math.abs(u + 17) > 2 && Math.abs(u - 18) > 2 && Math.abs(y - 34) > 1.5; }) ? 0.3 : 0;
      if (y > 40 && y < 82 && x > 118 && x < 394) { const e = Math.min(y - 41, 81 - y, x - 119, 393 - x); return e < 2 ? ouroC[2] : e < 4 ? qt[0] : e < 5 ? ouroC[1] : D.pick(qt, 0.35 + luz + ((x >> 3) + (y >> 3) & 1) * 0.12, x, y); }
      if (lx === 0 || ly === 0) return es[0]; return D.pick((tx + ty) & 1 ? cl : es, 0.4 + veio + luz + (lx + ly) * 0.0035, x, y); }); return b; });

  /* =======================================================
     6. CIDADE, CÉU E COBERTURA (ato 2; a cidade também aparece
        pelas janelas da diretoria)
     ======================================================= */
  F8.ceu = ['#1c1450', '#46206e', '#8e327c', '#d84e66', '#ff8248', '#ffc064', '#ffe090'];
  // sol do fim do expediente: disco em faixas pontilhadas
  def('sol', () => { const r = 40, b = new Bmp(r * 2 + 2, r * 2 + 2, r + 1, r + 1), q = C.list(['#ff8a48', '#ffb254', '#ffd470', '#fff0a8', '#fffbe0']); b.ellipse(r + 1, r + 1, r, r, (nx, ny, x, y) => D.pick(q, 0.98 - Math.hypot(nx, ny) * 0.35 - (ny + 1) * 0.22, x, y)); return b; });
  def('luz:sol', () => brilho(120, '#ff9a50', 0.62, 1.35));
  // nuvens compridas acesas por baixo (o sol está na altura delas). tom = rampa escura → clara
  const nuvem = (w, h, sem, cort, tom, alt) => { const b = new Bmp(w, h), q = C.list(tom); for (let y = 0; y < h; y++) { const pf = Math.sin((Math.PI * (y + 2)) / (h + 3)); for (let x = 0; x < w; x++) { const d = U.fbm(x / 48, y / alt, 4, sem, w / 48 | 0) * (0.55 + 0.55 * pf) - cort; if (d <= 0) continue; const baixo = U.fbm(x / 48, (y + 4) / alt, 3, sem, w / 48 | 0) * (0.55 + 0.55 * pf) - cort; b.px[y * w + x] = D.pick(q, U.clamp01(0.95 - d * 5.2 + (d - baixo) * 5), x, y); } } return b; };
  def('nuvens1', () => nuvem(480, 46, 11, 0.40, ['#5a2a72', '#9c3e7a', '#e0686c', '#ffa466', '#ffd890'], 13));
  def('nuvens2', () => nuvem(576, 60, 29, 0.42, ['#2e1a56', '#542a70', '#96407c', '#dc6470', '#ffa870'], 17));
  // prédios: silhueta em blocos com janelas, caixa d'água, antena e letreiro
  const predios = (w, h, o) => {
    const b = new Bmp(w, h), r = U.rng(o.sem), P = o.cor.map(C.of), J = o.jan.map(C.of); let x = 0;
    while (x < w) {
      let bw = o.lmin + r.int(o.lmax - o.lmin); if (w - x < o.lmin + 6 || x + bw > w) bw = w - x; let bh = o.hmin + r.int(o.hmax - o.hmin); if (o.vao && x + bw > o.vao[0] && x < o.vao[1]) bh = o.vao[2] + r.int(5); const y = h - bh, tom = r.int(2), lado = 2 + r.int(3);
      b.rect(x, y, bw, bh, (X, Y) => { const t = (Y - y) / Math.max(30, h - y), c = X > x + bw - 1 - lado ? P[2] : P[tom]; return D.on(X, Y, t * o.nev) ? P[3] : c; });
      b.rect(x, y, bw, 1, P[4]); b.rect(x + bw - 1, y, 1, bh, (X, Y) => (D.on(X, Y, 0.75 - (Y - y) / bh) ? P[4] : P[2]));                                        // fio de luz do sol
      const pu = o.pj, tipo = r.int(3); for (let Y = y + 4; Y < h - 1; Y += pu + (tipo === 1 ? 1 : 2)) for (let X = x + 3; X + pu < x + bw - lado - 1; X += pu + 2) if (r() < o.luz) b.rect(X, Y, tipo === 2 ? pu + 1 : pu - (pu > 2 ? 1 : 0), Math.max(1, pu - 1), r.pick(J)); else if (o.esc && r() < 0.5) b.rect(X, Y, pu - 1, Math.max(1, pu - 1), P[2]);
      const k = r(), mx = x + (bw >> 1); if (k < 0.2) { b.rect(mx, y - 9, 1, 9, P[2]); b.rect(mx - 2, y - 6, 5, 1, P[2]); b.set(mx, y - 10, '#ff4048'); } else if (k < 0.42 && bw > 14) { b.rect(mx - 4, y - 8, 9, 6, P[0]); b.rect(mx - 4, y - 8, 9, 1, P[4]); b.rect(mx - 3, y - 2, 1, 2, P[2]); b.rect(mx + 3, y - 2, 1, 2, P[2]); } else if (k < 0.55 && bw > 18) { b.rect(x + 4, y - 4, bw - 10, 4, P[1]); b.rect(x + 4, y - 4, bw - 10, 1, P[4]); }
      x += bw + (r() < 0.25 ? 1 : 0);
    }
    for (const [s, X, Y, c] of o.placas || []) { const lw = KA.font.width(s) + 8; b.rect(X, Y, lw, 13, PAL.out); b.rect(X + 1, Y + 1, lw - 2, 11, '#1a0c2c'); b.frame(X + 1, Y + 1, lw - 2, 11, C.mix(c, '#1a0c2c', 0.45)); b.text(s, X + 4, Y + 3, c); b.rect(X + 5, Y + 13, 1, 5, PAL.out); b.rect(X + lw - 6, Y + 13, 1, 5, PAL.out); }
    return b;
  };
  def('cidade1', () => predios(480, 60, { sem: 5, cor: ['#8a3a74', '#9a4274', '#74306c', '#d86468', '#ffae74'], jan: ['#ffcf80', '#ffa860'], lmin: 12, lmax: 30, hmin: 14, hmax: 46, luz: 0.16, pj: 2, nev: 0.85 }));
  def('cidade2', () => predios(576, 92, { sem: 21, cor: ['#3a1c56', '#44225e', '#28124a', '#8a3868', '#ff9a68'], jan: ['#ffe08a', '#ffb850', '#ffd070', '#ff8a5a'], lmin: 24, lmax: 52, hmin: 22, hmax: 62, luz: 0.42, pj: 4, nev: 0.5, esc: true, vao: [150, 262, 13], placas: [['PASTEL', 84, 20, '#ffb040'], ['HOTEL SONECA', 286, 16, '#ff6a90'], ['CAFÉ 24H', 446, 22, '#60e0c0']] }));
  // mureta da cobertura (fica no fundo da arena, na frente do robô)
  def('mureta', () => {
    const w = 448, h = 26, b = new Bmp(w, h), q = C.list(['#241c44', '#362a58', '#4c3c70', '#685488', '#8c74a0', '#d0a4a0', '#ffd8a8']);
    b.rect(0, 5, w, h - 5, (x, y) => D.pick(q.slice(0, 5), 0.62 - (y - 5) * 0.022 + (U.fbm(x / 24, y / 9, 3, 3) - 0.5) * 0.7, x, y));
    for (let x = 0; x < w; x += 48) { b.rect(x, 5, 1, h - 5, q[0]); b.rect(x + 1, 5, 1, h - 5, q[3]); }
    b.rect(0, 0, w, 6, (x, y) => (y === 0 ? q[6] : y === 1 ? q[5] : y < 4 ? q[4] : q[1])); for (let x = 24; x < w; x += 48) b.rect(x, 0, 1, 5, q[2]);
    for (const [x, s] of [[52, 'PROIBIDO PULAR (SEM CRACHÁ)'], [258, 'VISTA EXCLUSIVA DA DIRETORIA']]) { const lw = KA.font.width(s) + 8; b.rect(x, 9, lw, 13, '#1c1636'); b.rect(x + 1, 10, lw - 2, 11, '#e8d4c0'); b.rect(x + 1, 10, lw - 2, 1, '#fff4dc'); b.text(s, x + 4, 12, '#5a2038'); }
    b.rect(0, h - 2, w, 2, q[0]); b.opaque = true; return b;
  });
  /* telhado visto de cima, para o Mode 7 (512x512; 1 unidade = 1 pixel; emenda nas bordas).
     No ato 2 é o chão da cobertura; no ato 3 F8.quebraTelhado recorta a laje solta no céu */
  F8.LAJE = { x0: 60, x1: 452, y0: 60, y1: 452, cx: 256, cy: 256, raio: 168 };
  def('telhado', () => {
    const N = 512, b = new Bmp(N, N), L = F8.LAJE, q = C.list(['#3a3258', '#4c426c', '#5e5480', '#706692', '#847aa2']), branco = C.list(['#a89cbc', '#d8ccd8', '#f8ece4']), amar = C.list(['#b87820', '#f0b030', '#ffd860']), esc = C.of('#2a2240');
    const rui = new Float32Array(64 * 64); for (let i = 0; i < 4096; i++) rui[i] = U.fbm((i & 63) / 8, (i >> 6) / 8, 3, 8, 8); const R = (x, y) => rui[((y >> 2) & 63) * 64 + ((x >> 2) & 63)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const lx = x & 31, ly = y & 31, fino = U.hash2(x, y, 3); let c = lx === 0 || ly === 0 ? q[0] : D.pick(q, 0.36 + U.hash2(x >> 5, y >> 5, 9) * 0.22 + (R(x, y) - 0.5) * 0.8 + (fino - 0.5) * 0.12 + (lx === 1 || ly === 1 ? 0.2 : 0), x, y);
      const dx = x + 0.5 - L.cx, dy = y + 0.5 - L.cy, d2 = dx * dx + dy * dy;
      if (d2 < 32000 && R(x + 91, y + 37) * 0.8 + fino * 0.35 < 0.72) { // tinta gasta do heliponto
        const d = Math.sqrt(d2), ax = Math.abs(dx), ay = Math.abs(dy);
        if (Math.abs(d - 96) < 4.5) c = D.pick(amar, 0.75 - R(x, y) * 0.5, x, y); else if (Math.abs(d - 84) < 1.6 && U.mod(Math.atan2(dy, dx) * 12, 1) < 0.6) c = branco[1];
        else if (Math.abs(d - L.raio) < 5) c = U.mod(Math.atan2(dy, dx) * 14, 1) < 0.5 ? amar[1] : esc;                                                     // limite zebrado da arena
        if ((ax > 22 && ax < 36 && ay < 44) || (ax < 23 && ay < 7)) c = D.pick(branco, 0.9 - R(x, y) * 0.6, x, y);
      }
      b.px[y * N + x] = c;
    }
    // claraboias acesas, grelhas e o nome da firma
    for (const [x, y] of [[90, 90], [374, 90], [90, 384], [374, 384]]) { b.rect(x - 2, y - 2, 52, 40, q[0]); b.rect(x, y, 48, 36, (X, Y) => ((X - x) % 12 === 0 || (Y - y) % 12 === 0 ? '#7a4a30' : D.pick(C.list(['#f08a30', '#ffb848', '#ffe08a', '#fff8d0']), 0.95 - Math.hypot(X - x - 18, Y - y - 12) / 44, X, Y))); }
    for (const [x, y] of [[176, 70], [298, 70], [150, 420], [330, 414]]) { b.rect(x, y, 40, 14, q[0]); for (let i = 1; i < 14; i += 3) b.rect(x + 2, y + i, 36, 1, q[3]); }
    b.text('TRAMPO S.A.', 256, 118, '#c8bccc', { align: 'center', scale: 2 }); b.text('TRAMPO S.A.', 256, 396, '#c8bccc', { align: 'center', scale: 2 });
    return b;
  });
  F8.texTelhado = () => { const t = KA.gfx.tex(art('telhado')); t.orig = t.levels.map(l => l.px.slice()); return t; };   // guarda o original para recomeçar o ato
  /* recorta a laje: k = quanto já se soltou (0 = quadrada inteira com beirada irregular; 1 = só o círculo da arena).
     Mexe direto nos pixels de todos os níveis do Mode 7 */
  const DENTE = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const a = (i / 1024) * 32; DENTE[i] = U.noise(a, 0, 5, 32) * 26 + U.noise(a * 4, 1, 6, 128) * 9; }
  F8.quebraTelhado = (tex, k = 0) => {
    const L = F8.LAJE, claro = C.of('#d8b8a8'), esc = C.of('#2a2244'), lq = U.lerp(204, 186, k), lc = U.lerp(268, 186, k), kq = U.lerp(1, 0.35, k), miolo = U.lerp(150, 158, k);
    tex.levels.forEach((l, n) => {
      const f = 1 << n, w = l.w; for (let y = 0; y < l.h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (!l.px[i]) continue; const dx = (x + 0.5) * f - L.cx, dy = (y + 0.5) * f - L.cy, q = Math.max(Math.abs(dx), Math.abs(dy)); if (q < 118) continue; const d = Math.sqrt(dx * dx + dy * dy); if (d < miolo) continue; if (q > 214) { l.px[i] = 0; continue; }
        const den = DENTE[((Math.atan2(dy, dx) / TAU + 1) * 1024) & 1023], e = Math.min(lq - den * kq - q, lc - den * 0.6 - d);
        if (e < 0) l.px[i] = 0; else if (e < 2.5) l.px[i] = claro; else if (e < 5) l.px[i] = esc;
      }
    });
    return tex;
  };
  F8.restauraTelhado = tex => { tex.levels.forEach((l, i) => l.px.set(tex.orig[i])); return tex; };

  /* =======================================================
     7. ATO 3: MAR DE NUVENS E O SOL-RELÓGIO
     ======================================================= */
  // nuvens vistas de cima, com a cidade acesa nos buracos (128x128, emenda; usado com escala grande)
  def('marnuvens', () => { const N = 128, b = new Bmp(N, N), q = C.list(['#4a2468', '#7c3478', '#b84c78', '#ec7a68', '#ffac6c', '#ffdc9c']); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = U.fbm(x / 16, y / 16, 4, 31, 8), l = d - U.fbm((x + 2) / 16, (y - 3) / 16, 4, 31, 8); b.px[y * N + x] = d < 0.40 ? (x % 5 === 0 || y % 6 === 0 ? (U.hash2(x, y, 2) < 0.35 ? C.of('#ffc060') : C.of('#3a1c5c')) : C.of('#281448')) : D.pick(q, U.clamp01((d - 0.38) * 1.9 + l * 2.6 + 0.12), x, y); } b.opaque = true; return b; });
  // sol-relógio: o sol poente vira o mostrador da hora da saída
  F8.RS = 62;
  def('solrel', () => { const r = F8.RS, b = new Bmp(r * 2 + 8, r * 2 + 8, r + 4, r + 4), q = C.list(['#ff8a44', '#ffab50', '#ffcb68', '#ffe494', '#fff6cc']), c = r + 4; b.ellipse(c, c, r + 3, r + 3, '#a83c4c'); b.ellipse(c, c, r + 2, r + 2, (nx, ny, x, y) => D.pick(C.list(['#c85a3c', '#ff9a48', '#ffd070', '#fff4c0']), 0.55 - nx * 0.25 - ny * 0.4, x, y)); b.ellipse(c, c, r - 3, r - 3, (nx, ny, x, y) => D.pick(q, 0.99 - Math.hypot(nx, ny) * 0.42 - (ny + 1) * 0.16, x, y));
    for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, g = i % 5 === 0, r0 = r - (g ? 13 : 8), r1 = r - 5, s = Math.sin(a), k = -Math.cos(a); for (let t = r0; t <= r1; t += 0.5) { b.set(c + s * t, c + k * t, '#8a2440'); if (g) { b.set(c + s * t + k * 0.9, c + k * t - s * 0.9, '#8a2440'); if (i % 15 === 0) b.set(c + s * t - k * 1.2, c + k * t + s * 1.2, '#8a2440'); } } }
    return b; });
  F8.ponteiro = (g, x, y, a, len, w, c, tras = 8) => { const s = Math.sin(a), k = -Math.cos(a); g.poly([[x - s * tras - k * w, y - k * tras + s * w], [x + s * len - k * w * 0.4, y + k * len + s * w * 0.4], [x + s * len + k * w * 0.4, y + k * len - s * w * 0.4], [x - s * tras + k * w, y - k * tras - s * w]], c); };
  const NADA = new Set(), letras = new Map();
  const letreiro = F8.letreiro = (s, c) => { const k = s + c; let b = letras.get(k); if (!b) { b = new Bmp(KA.font.width(s) + 2, 9); b.text(s, 1, 1, c); if (letras.size > 60) letras.clear(); letras.set(k, b); } return b; };
  for (const [n, c] of [['verde', '#30ff70'], ['verm', '#ff3038'], ['amar', '#ffb030'], ['azul', '#60a8ff'], ['branco', '#ffe8c0']]) def('luz:' + n, () => brilho(30, c, 0.95));

  /* =======================================================
     2. KINHU DE MOCHILA (a Farofa espia) E OS GOLPES DO SR. CATRACA
     ======================================================= */
  const MOC = mat(['#0e3450', '#17577c', '#2486a4', '#4cbac6', '#a4ecec'], { dither: 0.4, gloss: 0.12 }), MOC2 = mat(['#0b2a44', '#134866', '#1d6f8e', '#38a2b4'], { dither: 0.35 }), ZIP = mat(['#a0640e', '#ffd058', '#fff2b4'], { prio: 2.2, noLine: true, amb: 0.1 });
  const cabecaFarofa = (m, boca) => { // só a cabeça, olhando para a frente do modelo
    m.part(); m.ball(0, 0, 0, [4.4, 4.1, 4.2], M.pelo); m.limb(0, -1.2, 2.4, 0, -1.5, 5.6, 2.3, 1.8, M.peloC, { id: m.pid }); m.ball(0, -0.4, 7.2, [1.3, 1.1, 1], HM.pupil); if (boca) { m.part(); m.ball(0, -3, 4.4, [1.6, 1.3, 2.2], M.verm); }
    m.part(); for (const s of [-1, 1]) m.ball(s * 1.9, 1, 3.6, [1, 1.2, 0.9], HM.pupil); for (const s of [-1, 1]) { m.part(); m.limb(s * 3.2, 3, -0.4, s * 5, -1, 0, 1.7, 1.2, M.orelha, { id: m.pid }); }
  };
  const bolsa = dog => m => {
    m.push().tr(0, 5.4, -6.4).rx(-6); m.part(); const id = m.pid; m.ball(0, 2.3, 0, [5.3, 4.8, 3.5], MOC, { id }); m.ball(0, -2, -0.2, [5.7, 4.2, 3.9], MOC, { id }); m.part(); m.ball(0, -2.8, -3, [4.4, 2.6, 2.4], MOC2); m.limb(-2.8, -1, -4.9, 2.8, -1, -4.9, 0.45, 0.45, ZIP, { id: m.pid }); m.pop();
    for (const s of [-1, 1]) { m.part(); const j = m.pid; m.limb(s * 4.2, 12, -2, s * 4.4, 11, 3.6, 0.9, 0.9, MOC2, { id: j }); m.limb(s * 4.4, 11, 3.6, s * 5, 5.4, 6.4, 0.9, 0.8, MOC2, { id: j }); }
    if (dog) { m.push().tr(0, 14.4, -10.2).ry(26); cabecaFarofa(m); m.pop(); }
  };
  for (const [n, dog] of [['f8', true], ['f8sem', false]]) { KA.look[n] = Object.assign({}, KA.look.kinhu, { torsoFn: bolsa(dog) }); delete KA.look[n]._full; }

  const sen = Math.sin, cos = Math.cos, pos = v => Math.max(0, v), ira = (t, o) => Object.assign({ spin: t * 120, eyes: 'angry' }, o);
  const GOLPES = {
    // cavando o chão, touro bravo
    cava: { n: 4, fps: 9, fn: t => { const s = sen(t * TAU); return { y: -2.6, lean: 50, lR: [-6 + 34 * s, 5, 46 + 34 * pos(s)], lL: [34, 5, 62], aR: [-74, 30, 16], aL: [-74, 30, 16], head: [0, -16 + 5 * s, 0], face: ira(t) }; } },
    touro: { n: 6, fps: 20, fn: t => { const p = t * TAU, s = sen(p); return { y: Math.abs(cos(p)) * 1.6 - 3.2, lean: 66, lR: [64 * s + 26, 4, 20 + 88 * pos(cos(p - 0.35))], lL: [-64 * s + 26, 4, 20 + 88 * pos(-cos(p - 0.35))], aR: [-100, 26, 10], aL: [-100, 26, 10], head: [0, -24, 0], face: ira(t, { mouth: 'open' }) }; } },
    agacha: { n: 1, fn: () => ({ y: -8.2, lean: 6, lR: [104, 20, 146], lL: [98, 20, 144], aR: [26, 40, 122], aL: [26, 40, 122], head: [0, 4, 0], face: ira(0) }) },
    bananeira: { n: 1, fn: () => ({ pitch: 180, y: 16.5, lR: [26, 24, 50], lL: [-34, 20, 62], aR: [148, 34, 16], aL: [148, 34, 16], head: [0, 0, 0], face: ira(0) }) },
    cansado: { n: 4, fps: 7, fn: t => { const s = sen(t * TAU); return { y: -2 + s * 0.7, lean: 34 + s * 4, lR: [22, 9, 34], lL: [10, 9, 30], aR: [44 + s * 5, 8, 10], aL: [40 - s * 5, 8, 10], head: [0, 12 + s * 5, 0], face: { spin: 0, eyes: 'open', led: 'amarelo', mouth: 'open' } }; } },
    tonto: { n: 6, fps: 9, fn: t => { const s = sen(t * TAU), c = cos(t * TAU); return { y: -1.2, side: 15 * s, lean: 8 * c, lR: [4, 14, 14], lL: [2, 14, 14], aR: [20 + 20 * s, 44, 20], aL: [20 - 20 * s, 44, 20], head: [0, 6 * c, -16 * s], face: { spin: t * 120, eyes: 'x', led: 'amarelo' } }; } },
    aponta: { n: 2, fps: 6, fn: t => ({ y: 0, lean: -8, lR: [6, 10, 6], lL: [2, 10, 6], aR: [172, 10 + t * 14, 4], aL: [-14, 36, 92], head: [0, -14, 0], face: ira(t * 0.5, { mouth: 'scream' }) }) },
    ri: { n: 4, fps: 12, fn: t => { const s = pos(sen(t * TAU)); return { y: s * 1.2 - 0.6, lean: -14 - s * 5, lR: [2, 10, 8], lL: [2, 10, 8], aR: [30, 34, 104], aL: [30, 34, 104], head: [0, -12 - s * 8, 0], face: { spin: t * 120, eyes: 'happy', mouth: 'scream' } }; } },
    pisa: { n: 1, fn: () => ({ y: 0.4, lean: -6, lR: [88, 8, 78], lL: [-4, 6, 6], aR: [60, 60, 60], aL: [60, 60, 60], head: [0, 0, 0], face: ira(0.3, { mouth: 'scream' }) }) },
    ajoelha: { n: 4, fps: 6, fn: t => { const s = sen(t * TAU); return { y: -6.6 + s * 0.4, lean: 26 + s * 3, lR: [84, 6, 92], lL: [-8, 6, 96], aR: [50, 8, 20], aL: [30, 14, 30], head: [0, 16 + s * 4, 6 * s], face: { spin: 0, eyes: 'x', led: 'amarelo', mouth: 'open' } }; } },
    pula: { n: 1, fn: () => ({ y: 1, lean: 10, lR: [70, 8, 100], lL: [40, 8, 90], aR: [150, 40, 10], aL: [150, 40, 10], armK: 1.1, head: [0, -4, 0], face: ira(0.5, { mouth: 'scream' }) }) },
    voa: { n: 1, fn: () => ({ y: 0.4, lean: -34, lR: [60, 14, 30], lL: [36, 14, 44], aR: [110, 60, 20], aL: [100, 66, 20], head: [0, -10, 8], face: { spin: 40, eyes: 'x', mouth: 'scream' } }) },
  };
  let ator0; F8.cat = () => ator0 || (ator0 = KA.actor(KA.look.catraca, { s: 1.5, w: 120, h: 112, oy: 98, anims: GOLPES, mod(p, n, t) { if (!GOLPES[n]) p.face = Object.assign({ eyes: 'angry' }, p.face, { spin: t * 120 }); } }));
  F8.catTarefas = () => { const a = F8.cat(), r = a.tasks(['idle', 'walk', 'cava', 'touro', 'cansado', 'tonto', 'aponta', 'ri', 'pisa', 'ajoelha', 'pula', 'voa', 'throw'], [62]); for (let y = 0; y < 360; y += 45) r.push(() => a.get('agacha', 0, y), () => a.get('bananeira', 0, y)); return r; };
  // Kinhu visto de cima e por trás (ato 3)
  const COST = { corre: { n: 6, fps: 15, fn: t => KA.anim.run.fn(t) } }, atK = {};
  F8.kin3 = (dog = true) => atK[dog] || (atK[dog] = KA.actor(KA.look[dog ? 'f8' : 'f8sem'], { s: 1.2, w: 70, h: 72, oy: 60, pitch: 14, anims: COST }));
  F8.kin3Tarefas = () => { const a = F8.kin3(); return a.tasks(['corre'], [180, 135, 90, 45, 0]).concat(a.tasks(['idle', 'throw', 'jump', 'fall', 'hurt'], [180])); };

  /* =======================================================
     4. OBJETOS, INIMIGOS E PERIGOS
     ======================================================= */
  // carimbo gigante: base no chão = origem
  def('carimbo', () => rim(KA.photo(m => { m.part(); m.ball(0, 45, 0, [9.5, 8, 9], M.madeira); m.part(); m.limb(0, 39, 0, 0, 20, 0, 4, 7, M.madeira, { paint: h => (h > 0.86 ? M.ouro : null) }); m.part(); rbox(m, 0, 14, 0, 36, 10, 22, 3, M.aco2); m.part(); rbox(m, 0, 5, 0, 39, 10, 25, 2, M.borracha, { paint: (x, y, z) => (z > 10 && Math.abs(y) < 2.4 && U.mod(x + 1, 6) < 3.4 ? M.verm : null) }); }, { w: 50, h: 64, ox: 25, oy: 57, s: 1, pitch: 8, ss: 2 }), '#ffb060', 0.4, 1));
  // marca que o carimbo deixa no chão (colada em perspectiva)
  def('reprovado', () => { const b = new Bmp(62, 20, 31, 10); b.frame(0, 0, 62, 20, '#e02838'); b.frame(1, 1, 60, 18, '#a81830'); b.text('REPROVADO', 31, 7, '#e02838', { align: 'center' }); for (let i = 0; i < 90; i++) b.set(U.hash2(i, 3) * 62, U.hash2(i, 9) * 20, 0); return b; });
  // catraca que brota do chão: o rotor gira de frente (5 quadros = 1/3 de volta)
  def('brota', () => [0, 1, 2, 3, 4].map(i => rim(KA.photo(m => {
    m.part(); rbox(m, 0, 16, -4, 24, 32, 14, 3, M.aco, { paint: (x, y, z) => (z > 6 && Math.abs(x) < 9 && y > 7 && y < 12 ? M.tela : z > 6 && y < -9 ? zebra(x, y, 4) : null) }); m.part(); rbox(m, 0, 35, -4, 28, 6, 17, 2, M.aco2); m.part(); m.ball(-6, 25, 3.4, [2.2, 2.2, 1.6], M.led); m.ball(6, 25, 3.4, [2.2, 2.2, 1.6], M.verde);
    m.push().tr(0, 17, 5).rz(i * 24); m.part(); m.cyl(0, 0, 1, 5, 5, 'z', M.aco2, M.aco); for (let j = 0; j < 3; j++) { const a = j * TAU / 3; m.part(); m.limb(sen(a) * 3, cos(a) * 3, 3, sen(a) * 19, cos(a) * 19, 6, 2.2, 2.4, M.aco, { id: m.pid }); m.ball(sen(a) * 20, cos(a) * 20, 6.4, 3.8, M.verm); } m.pop();
  }, { w: 60, h: 60, ox: 30, oy: 50, s: 1, pitch: 6, ss: 2 }), '#ffb060', 0.4, 1)));
  // advertência: aviãozinho de papel com tarja vermelha (aponta para a direita)
  def('aviao', () => KA.photo(m => { const T = (a, b, c, q, n) => m.tri(a, b, c, q, { two: true, n: [n, n, n], paint: (x, y, z) => (x > -4 && x < 0 ? M.verm : null) }); m.part(); T([14, 0, 0], [-10, 2, 9], [-8, 1, 1.6], M.papel, [-0.2, 0.9, 0.4]); m.part(); T([14, 0, 0], [-10, 2, -9], [-8, 1, -1.6], M.papel, [-0.2, 0.7, -0.4]); m.part(); T([14, 0, 0], [-8, 1, 1.6], [-9, -6, 0], M.marmore, [0, 0.1, 1]); }, { w: 32, h: 22, ox: 16, oy: 11, s: 1, pitch: 34, yaw: -8 }));
  // crachá de colega: o que se arremessa para dentro da tela (8 quadros girando)
  def('cracha', () => KA.turn(m => { m.part(); rbox(m, 0, 0, 0, 13, 17, 2.4, 1.2, M.papel, { volta: true, paint: (x, y, z) => { if (Math.abs(z) < 1) return M.fita; if (y > 4.8) return M.fita; if (Math.hypot(x, y - 0.6) < 3.2) return y > 0.2 ? HM.skin : M.amar; if (y < -4.4 && y > -6.2 && Math.abs(x) < 4.4) return M.risco; return null; } }); m.part(); m.limb(-2.6, 9.4, 0, 2.6, 9.4, 0, 1.1, 1.1, M.aco); m.part(); m.limb(-2, 10, 0, -4.4, 15, 0, 0.9, 0.9, M.fita, { id: m.pid }); m.limb(2, 10, 0, 4.4, 15, 0, 0.9, 0.9, M.fita, { id: m.pid }); }, 8, { w: 24, h: 32, ox: 12, oy: 18, s: 1, ss: 2, outline: '#fff0b0', yaw: 14 }));
  def('ico:cracha', () => { const b = art('cracha')[0].trim(); b.ox = b.oy = 0; return b.scale(0.72); });
  // catraca-serra: roda dentada com os três braços (gira no desenho)
  def('serra', () => rim(KA.photo(m => { m.part(); for (let i = 0; i < 14; i++) { const a = i * TAU / 14, c = cos(a), s = sen(a); m.tri([c * 27, s * 27, 0], [cos(a + 0.3) * 20, sen(a + 0.3) * 20, 0], [cos(a - 0.16) * 20, sen(a - 0.16) * 20, 0], M.aco, { two: true, n: [[c * 0.5, s * 0.5, 0.7], [0, 0, 1], [0, 0, 1]] }); } m.part(); m.cyl(0, 0, 0, 21, 6, 'z', M.aco2, M.aco, { seg: 24, capPaint: (x, y) => { const r = Math.hypot(x, y); return r > 16 && r < 18.4 ? M.verm : r < 14 && U.mod(Math.atan2(y, x) / TAU * 3 + 0.25, 1) < 0.5 ? M.aco2 : null; } }); for (let j = 0; j < 3; j++) { const a = j * TAU / 3; m.part(); m.limb(0, 0, 4, cos(a) * 15, sen(a) * 15, 5, 3, 3.2, M.aco, { id: m.pid }); m.ball(cos(a) * 16, sen(a) * 16, 6, 4.4, M.verm); } m.part(); m.ball(0, 0, 5, [5.4, 5.4, 4], M.ouro); }, { w: 58, h: 58, ox: 29, oy: 29, s: 1, ss: 2 }), '#ffb060', 0.4, 1));
  // alçapão da cobertura: tampa (atrás) e caixa (na frente do ajudante)
  def('alcapao', () => [KA.photo(m => { m.part(); m.push().tr(0, 10, -9).rx(-16); rbox(m, 0, 13, 0, 42, 26, 3, 1.4, M.aco2, { paint: (x, y, z) => (z > 1 && Math.abs(Math.abs(x) - 15) < 1.4 ? M.aco : null) }); m.pop(); }, { w: 56, h: 48, ox: 28, oy: 44, s: 1, pitch: 12, ss: 2 }), KA.photo(m => { m.part(); rbox(m, 0, 6, 9, 46, 12, 4, 1.6, M.aco, { paint: (x, y, z) => (z > 1.6 && Math.abs(y) < 3.4 ? zebra(x, y, 5) : null) }); for (const s of [-1, 1]) { m.part(); rbox(m, s * 21, 6, 0, 4, 12, 20, 1.6, M.aco2); } }, { w: 56, h: 30, ox: 28, oy: 24, s: 1, pitch: 12, ss: 2 })]);
  // tomada gigante que o Sr. Catraca enfia na parede
  def('tomada', () => KA.photo(m => { m.part(); rbox(m, 0, 0, 0, 16, 18, 12, 4, M.preto); m.part(); for (const s of [-1, 1]) { m.limb(9, s * 4.6, 0, 18, s * 4.6, 0, 1.5, 1.4, M.ouro, { id: m.pid }); } m.part(); m.limb(-8, 0, 0, -15, 0, 0, 4, 3, M.verm); }, { w: 44, h: 26, ox: 22, oy: 13, s: 1, ss: 2 }));
  // ajudantes que surgem no alçapão
  const gente = {}; F8.gente = n => gente[n] || (gente[n] = KA.actor(KA.look[n] || KA.look.colega(+n.slice(6)), { s: 1.05, w: 64, h: 70, oy: 62 }));
  F8.genteTarefas = () => { const r = []; for (const n of ['neide', 'bia', 'junior', 'cida', 'ademir', 'colega3', 'colega7']) r.push(...F8.gente(n).tasks(['throw', 'cheer'], [36])); return r; };
  // lajotas arrancadas do telhado (onda do pisão)
  def('entulho', () => [0, 1, 2, 3].map(i => KA.photo(m => { m.push().ry(i * 34).rz([-8, 10, 4, -14][i]).rx([6, -8, 14, 2][i]); m.part(); rbox(m, 0, 0, 0, [18, 15, 17, 14][i], [12, 16, 11, 15][i], 14, 1.4, M.concreto, { paint: (x, y, z) => (Math.abs(y) < 0.8 && (i & 1) ? M.risco : null) }); m.pop(); }, { w: 34, h: 32, ox: 17, oy: 16, s: 1, pitch: 20, ss: 2 })));
  // teco-teco da propaganda (2 quadros da hélice)
  def('teco', () => [0, 1].map(i => KA.photo(m => { m.part(); m.limb(-9, 0, 0, 10, 0.6, 0, 3.4, 2, M.verm); m.part(); rbox(m, -2, 2.4, 0, 6, 1.4, 30, 0.6, M.ouro); m.part(); rbox(m, 10, 3, 0, 4, 7, 1.4, 0.6, M.verm); rbox(m, 10, 1.4, 0, 4, 1, 11, 0.4, M.ouro); m.part(); m.ball(-2, 3.6, 0, [3, 2.4, 2], M.janela); m.part(); m.limb(-13, i ? 7 : 1.4, 0, -13, i ? -7 : -1.4, 0, 0.7, 0.7, M.papel); }, { w: 36, h: 24, ox: 18, oy: 12, s: 1, ss: 2, yaw: 12, pitch: 8 })));
  // a catraquinha da portaria, sem o prédio em volta (5 quadros do rotor)
  def('catraquinha', () => [0, 1, 2, 3, 4].map(i => KA.photo(m => {
    m.part(); rbox(m, 0, 15, -4, 22, 30, 13, 3, M.aco, { paint: (x, y, z) => (z > 5.4 && Math.abs(x) < 8.4 && y > 4 && y < 12 ? M.tela : null) }); m.part(); rbox(m, 0, 33, -4, 26, 6, 16, 2, M.verm); m.part(); for (const s of [-1, 1]) { m.ball(s * 4.2, 24.4, 3, [2, 1.5, 1], M.led); m.limb(s * 6.4, 27.4, 3, s * 2.6, 28.4, 3, 0.6, 0.6, M.led, { id: m.pid }); } m.part(); rbox(m, 0, 1, -3, 27, 3, 17, 1, M.aco2);
    m.push().tr(0, 13, 4).rz(i * 24); m.part(); m.cyl(0, 0, 1, 4, 4, 'z', M.aco2, M.aco); for (let j = 0; j < 3; j++) { const a = (j * TAU) / 3; m.part(); m.limb(sen(a) * 3, cos(a) * 3, 3, sen(a) * 13, cos(a) * 13, 5, 1.7, 1.9, M.aco, { id: m.pid }); m.ball(sen(a) * 13.6, cos(a) * 13.6, 5.2, 2.7, M.verm); } m.pop();
  }, { w: 48, h: 52, ox: 24, oy: 44, s: 1, pitch: 12, ss: 2 })));

  /* =======================================================
     8. O GRITO FINAL E AS FIGURINHAS
     ======================================================= */
  // céus prontos (degradê + brilho do sol): copiar um Bmp custa muito menos do que somar luz a cada quadro
  const assa = (n, h, fn) => def(n, () => { const g = KA.gfx, antes = g.snapshot(), ox = g.ox, oy = g.oy; g.origin(0, 0); g.clip(); fn(g); const s = g.snapshot(); g.put(antes); g.origin(ox, oy); const b = new Bmp(KA.W, h); b.px.set(s.px.subarray(0, KA.W * h)); return b; });
  assa('ceu:dir', 86, g => { g.gradV(0, 86, F8.ceu); g.sprEx(art('luz:sol'), 248, 52, { blend: 'add' }); g.spr(art('sol'), 248, 48); });
  assa('ceu:cob', 132, g => { g.gradV(0, 132, F8.ceu); g.sprEx(art('luz:sol'), 260, 92, { blend: 'add' }); });
  assa('ceu:tel', 96, g => { g.gradV(0, 90, ['#1c1450', '#46206e', '#a03a78', '#e8605c', '#ff9850', '#ffcf78']); g.rect(0, 90, KA.W, 6, '#ffcf78'); g.sprEx(art('luz:sol'), 192, 92, { s: 1.25, blend: 'add' }); g.spr(art('solrel'), 192, 92); });
  // botão vermelho gigante (a letra é escrita por cima, conforme o controle)
  def('botao', () => KA.photo(m => { m.part(); m.cyl(0, 0, -6, 50, 12, 'z', M.preto, M.aco2, { seg: 40 }); m.part(); m.ball(0, 0, 0, [43, 43, 15], M.verm); }, { w: 116, h: 116, ox: 58, oy: 58, s: 1, pitch: 16, ss: 1 }));
  const raio = (a, b, meio) => () => { const N = 256, q = new Bmp(N, N), A = C.list(a), B = C.list(b), K = C.list(meio); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = x - 127.5, dy = y - 127.5, d = Math.hypot(dx, dy), t = U.mod((Math.atan2(dy, dx) / TAU) * 16 + Math.sin(d * 0.05) * 0.22, 1), k = 1 - d / 170; q.px[y * N + x] = d < 26 + (t < 0.5 ? 5 : 0) ? D.pick(K, 1 - d / 34, x, y) : D.pick(t < 0.5 ? A : B, k, x, y); } return q; };
  def('raios', raio(['#7a1020', '#c02828', '#ff6a30', '#ffa840'], ['#c04018', '#ff9030', '#ffd050', '#fff4a8'], ['#ffd050', '#fff4a8', '#ffffff'])); def('raiosAzul', raio(['#0c0a30', '#1a1a58', '#2c3488', '#4860c0'], ['#141448', '#28307c', '#4458b4', '#7c98e8'], ['#4458b4', '#a8c8ff']));
  // close do Kinhu: puxando o ar (0) e gritando (1 e 2)
  const caras = () => { const poses = { ar: { n: 1, fn: () => ({ y: 0, lean: -10, aR: [40, 40, 120], aL: [40, 40, 120], lR: [4, 12, 10], lL: [4, 12, 10], head: [0, -14, 0], face: { mouth: 'o', eyes: 'closed', brow: 0.7 } }) }, ja: { n: 2, fn: t => ({ y: 0, lean: 2, aR: [104, 66, 104], aL: [104, 66, 104], armK: 1.1, lR: [4, 12, 10], lL: [4, 12, 10], head: [t ? 3 : -3, -5, t ? 5 : -5], face: { mouth: 'scream', eyes: t ? 'wide' : 'closed', brow: 1 } }) } }, a = KA.actor(KA.look.f8sem, { s: 6, w: 268, h: 176, oy: 250, anims: poses }); return a; }; let atC; ['ar', 'ja', 'ja'].forEach((n, i) => def('cara' + i, () => { const b = (atC = atC || caras()).get(n, i > 1 ? 0.5 : 0, 0); b.oy = 91; return b; }));

  const fig = (i, cores, fn) => KA.art.def('fig:7:' + i, () => { const b = new Bmp(56, 64); b.gradV(0, 0, 56, 64, cores, { steps: 10 }); const c = C.light(cores[1], 0.35); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + 0.13, a2 = a + 0.26; b.poly([[28, 32], [28 + cos(a) * 60, 32 + sen(a) * 60], [28 + cos(a2) * 60, 32 + sen(a2) * 60]], (x, y) => (D.on(x, y, 0.5) ? c : 0)); } fn(b); return b; });
  // 0: o Sr. Catraca emoldurado em ouro
  fig(0, ['#6a1c2c', '#a83440', '#e8804c'], b => { b.rect(9, 6, 38, 46, PAL.out); b.rect(10, 7, 36, 44, (x, y) => D.pick(C.list(['#a0640e', '#ffbf30', '#fff0a0']), 0.5 + 0.5 * sen((x + y) * 0.35), x, y)); b.rect(13, 10, 30, 38, PAL.out); b.rect(14, 11, 28, 36, (x, y) => D.pick(C.list(['#3a4a78', '#6a88c0', '#a8c8e8']), 1 - (y - 11) / 40, x, y)); const t = KA.actor(KA.look.catraca, { s: 1.5, w: 28, h: 36, ox: 14, oy: 74 }).get('idle', 0, 18, { face: { spin: 0, eyes: 'happy', led: 'amarelo' } }); b.paste(t, 14, 11); b.rect(12, 51, 32, 12, PAL.out); b.rect(13, 52, 30, 10, '#ffd058'); b.text('1987', 28, 54, '#7a2410', { align: 'center', shadow: null }); });
  // 1: a Farofa com o crachá-mestre na boca
  fig(1, ['#1c4a8a', '#3a8ad0', '#a0e0f0'], b => { b.ellipse(28, 56, 20, 4, '#1c3a6a'); const d = KA.dog.get('sit', 0, 34, { s: 1.9, badge: true, w: 90, h: 80, ox: 45, oy: 70 }).trim(); b.paste(d, Math.round(28 - d.w / 2), 60 - d.h); for (const [x, y, s] of [[8, 12, 4], [48, 16, 4], [46, 42, 3], [9, 40, 3]]) { b.line(x - s, y, x + s, y, '#ffffff'); b.line(x, y - s, x, y + s, '#ffffff'); b.rect(x - 1, y - 1, 3, 3, '#ffe070'); } });
  // 2: o robozão
  fig(2, ['#2a1458', '#8a3478', '#ff9a50'], b => { const g = KA.gfx, W = KA.W, fundo = g.snapshot(); g.origin(0, 0); g.clip(); g.rect(0, 0, W, KA.H, '#ff00fe'); F8.robo(g, { x: 100, y: 100, k: 0.178, t: 0, mestre: true, olho: 'bravo', cor: 'verm', giro: 0.3, mao: [{ x: -112, y: 96, t: 'punho' }, { x: 112, y: 96, t: 'punho' }], pernas: [0, 0], luz: {} }); const s = g.snapshot(); g.put(fundo); const fora = C.of('#ff00fe'); for (let y = 0; y < 64; y++) for (let x = 0; x < 56; x++) { const c = s.px[(100 - 32 + y) * W + 100 - 28 + x]; if (c !== fora) b.set(x, y, c); } });
})(typeof window !== 'undefined' ? window : globalThis);
