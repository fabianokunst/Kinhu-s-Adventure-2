'use strict';
/* =========================================================
   FASE 3 — CORRE QUE O PONTO FECHA! (visto de costas)
   Kinhu corre para dentro da tela por um corredor de verdade
   (motor em fase3-arte.js), com a Farofa de carona na mochila.

   1. pista, mapas e criação de objetos   5. a BOLA DE PAPELADA
   2. tipos de objeto                     6. chefe: IMPRESSORA 9000
   3. Kinhu: controles, tombos e tiros    7. trechos e roteiros
   4. câmera e avisos                     8. desenho, robô e cena

   Medidas: 1 unidade = 1 pixel na distância do Kinhu.
   z = distância pelo caminho, x = lado (-72, 0, 72), h = altura.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, G = KA.game, I = KA.input, F3 = KA.f3, T3 = F3.T, fx = KA.fx, W = KA.W, H = KA.H, TAU = U.TAU, E = U.ease, SEG = F3.SEG, LX = 72;
  const get = F3.get, sfx = (n, o) => KA.audio.sfx(n, o), ui = KA.ui, S0 = Math.sin;
  let S = null; // estado da cena

  const pw = {}, tela = (z, x, h) => F3.proj(S.P.pos(z, x, h, pw));
  const nevoa = (z, d) => { const v = S.P.anel[U.clamp(Math.floor(z / SEG), 0, S.P.n - 1)].t.nev; return [v.c, Math.pow(U.clamp01((d - v.de) / (v.ate - v.de)), 0.8) * v.max]; };
  const naTela = (z, x, h) => { const q = tela(z, x, h); return q ? [U.clamp(q.x, 10, W - 10), U.clamp(q.y, 44, H - 20)] : [W / 2, 90]; };

  /* =======================================================
     1. PISTA, MAPAS E CRIAÇÃO DE OBJETOS
     ======================================================= */
  // pedaços de pista: [anéis, curva total em graus, subida total, extras]; entram e saem suaves
  function trilho(T, pecas) {
    const P = S.P, r = S.rp, f = t => t - S0(t * TAU) / TAU;
    for (const [n, ang = 0, sobe = 0, ex] of pecas) for (let k = 0; k < n; k++) {
      const a = k / n, b = (k + 1) / n, i = P.n; if (!(i & 1) || S.modT !== T) { S.modT = T; let q; do q = r.int(T.mods); while (q === S.me); S.me = q; do q = r.int(T.mods); while (q === S.md); S.md = q; }
      P.add(T, ang * U.DEG * (f(b) - f(a)), sobe * (U.smooth(b) - U.smooth(a)), Object.assign({ e: S.me, d: S.md, portal: T.portais && i % (T.nome === 'esc' ? 8 : 4) === 0 ? 1 : 0 }, ex));
    }
  }
  let nid = 0;
  const novo = (tp, z, x, o) => { const T = TP[tp]; return Object.assign({ tp, T, z, x, h: 0, vz: 0, vx: 0, t: 0, id: nid++, vida: T.q || 0 }, o); };
  const cria = (tp, z, x, o) => { const q = novo(tp, z, x, o); S.objs.push(q); return q; };
  const solta = (tp, z, x, o) => { const q = novo(tp, z, x, o); S.at.push(q); return q; };   // já ativo (coisas do chefe, vales de caixa)

  /* letras dos mapas: cada linha do mapa são as 3 faixas; 'P^ . x' (com espaços) põe mais de uma coisa por faixa */
  const vale = (z, x, h) => cria('vale', z, x, { h: h || 16, cod: S.nVale++ });
  const LETRA = {
    o: (z, x) => vale(z, x), O: (z, x, p) => { for (let k = -1; k < 2; k++) vale(z + (k * p) / 3, x); },
    '^': (z, x) => { for (let k = -1; k < 2; k++) vale(z + k * 62, x, 78 - k * k * 20); },
    P: 'placa', X: 'caixa', x: 'pilha', V: 'vaso', C: 'catraca', A: 'poca', G: 'grampeador', K: 'cadeira', R: 'galao', T: 'carrinho', W: 'aviao', B: 'pombo', '>': 'turbo', Q: 'pao', U: (z, x) => cria(S.pegos.vida ? 'pao' : 'vida', z, x), E: 'estante',
    Z: (z, x) => cria('carrinho', z, x, { zig: 1 }), 1: (z, x) => cria('pilha', z, x, { fig: 0 }), 2: (z, x) => cria('figu', z, x, { fig: 1, h: 26 }), 3: (z, x) => cria('figu', z, x, { fig: 2, h: 74 }),
    J: (z, x) => cria('junior', z, x, { lado: x > 0 ? -1 : 1 }),
    '#': (z, x) => { const i = Math.round(z / SEG) - 1, q = x < 0 ? 1 : x > 0 ? 4 : 2; for (let k = 0; k < 3; k++) if (S.P.anel[i + k]) S.P.anel[i + k].buraco |= q; cria('beira', i * SEG - 18, x); cria('furo', (i + 1.5) * SEG, x); },
  };
  function linha(l, z, passo, alt) {
    if (Array.isArray(l)) { if (l[1]) S.ev.push({ z: z - (l[1].ant || (l[1].aqui ? passo / 2 : 1250)), fn: l[1], alvo: z }); l = l[0]; }
    const c = l.includes(' ') ? l.trim().split(/\s+/) : [...l]; if (l.includes('F')) cria('fita', z, 0); if (l.includes('D')) cria('porta', z, 0);
    c.forEach((cel, q) => { for (const ch of cel) { const f = LETRA[ch]; if (!f) continue; const x = (q - 1) * LX; if (typeof f === 'string') cria(f, z, x); else f(z, x, passo); } });
  }
  // monta o trecho n a partir do fim da pista atual
  function monta(n) {
    const t = TR[n], T = F3.tema(t.tema), z0 = S.P.n * SEG, tot = Math.ceil((t.mapa.length * t.passo + (t.sobra || 0)) / SEG / 2) * 2; let k = 0, i = 0;
    while (k < tot) { const p = t.pista[i++ % t.pista.length].slice(); if (p[0] > tot - k) { const q = (tot - k) / p[0]; p[0] = tot - k; p[1] = (p[1] || 0) * q; p[2] = (p[2] || 0) * q; } trilho(T, [p]); k += p[0]; }
    S.nVale = n * 1000; const n0 = S.objs.length; t.mapa.forEach((l, j) => linha(l, z0 + (j + 0.5) * t.passo, t.passo)); const q = { n, t, z0, z1: S.P.n * SEG }; if (t.monta) t.monta(q);
    const novos = S.objs.splice(n0).sort((a, b) => a.z - b.z); S.objs.push(...novos); S.ev.sort((a, b) => a.z - b.z); S.tr.push(q); return q;
  }
  // total possível: em cada linha só dá para estar em uma faixa
  const contaVales = () => { let n = 0; for (const t of TR) if (t) for (let l of t.mapa) { if (Array.isArray(l)) l = l[0]; n += /[\^O]/.test(l) ? 3 : l.includes('o') ? 1 : 0; } return n; };

  /* =======================================================
     2. TIPOS DE OBJETO
     w = meia largura; h0..h1 = altura que acerta; p = meia profundidade; q = golpes para quebrar (0 = não quebra)
     sai = como escapar: p pular, d deslizar, l trocar de lado (o robô e os avisos usam)
     ======================================================= */
  const quad = (o, n, fps = 10) => Math.floor((o.t * fps) / 60 + o.id) % n;
  const TP = {
    placa: { w: 16, h0: 0, h1: 28, p: 7, q: 1, sai: 'pl', pts: 50, som: 'tac', bmp: () => get('placa') },
    caixa: { w: 21, h0: 0, h1: 32, p: 14, q: 1, sai: 'pl', pts: 100, som: 'box', cor: ['#805634', '#b08450', '#f0d09a'], vales: 1, bmp: () => get('caixa') },
    pilha: { w: 22, h0: 0, h1: 78, p: 14, q: 1, sai: 'l', pts: 100, som: 'box', cor: ['#805634', '#b08450', '#f0d09a'], vales: 2, des: desPilha, bmp: () => get('caixa') },
    vaso: { w: 15, h0: 0, h1: 56, p: 9, q: 1, sai: 'l', pts: 50, som: 'break', cor: ['#cc602e', '#f0935a', '#3a8a40', '#6cb84c'], bmp: () => get('vaso') },
    catraca: { w: 38, h0: 0, h1: 31, p: 6, q: 0, sai: 'p', bmp: o => get('catraca')[o.gira ? Math.floor(o.t / 3) % 3 : 0], upd: o => { if (o.pas && !o.gira) { o.gira = 1; sfx('metal', { vol: 0.35 }); } } },
    estante: { w: 36, h0: 0, h1: 30, p: 10, q: 0, sai: 'p', bmp: () => get('estante') },
    fita: { w: 128, h0: 33, h1: 96, p: 5, q: 0, sai: 'd', larga: 1, bmp: () => get('fita') },
    porta: { w: 140, h0: 30, h1: 200, p: 6, q: 0, sai: 'd', larga: 1, upd: updPorta, des: desPorta },
    furo: { w: 23, h0: -9, h1: 1, p: 74, q: 0, sai: 'pl', des() {}, semColisao: 1 },
    carrinho: { w: 23, h0: 0, h1: 58, p: 14, q: 2, sai: 'l', pts: 200, inim: 1, som: 'metal', cor: ['#ffffff', '#fff6d8', '#3464bc', '#f08020'], vales: 2, upd: updCarrinho, bmp: o => get('carrinho')[quad(o, 2, 14)] },
    cadeira: { w: 17, h0: 0, h1: 50, p: 11, q: 1, sai: 'l', pts: 150, inim: 1, som: 'bump', cor: ['#941626', '#dc3034', '#ff6e50', '#48546e'], upd: updCadeira, bmp: o => get('cadeira')[Math.floor(o.t / 5) & 7] },
    galao: { w: 28, h0: 0, h1: 25, p: 13, q: 1, sai: 'pl', pts: 150, inim: 1, som: 'splash', cor: ['#5cb0f0', '#a0dcff', '#ffffff'], upd: o => { if (perto(o, 1700)) o.vz = -2.6; }, bmp: o => get('galao')[Math.floor(o.t / 4) % 4] },
    grampeador: { w: 17, h0: 0, h1: 34, p: 14, q: 1, sai: 'pl', pts: 200, inim: 1, som: 'metal', cor: ['#dc3034', '#ff6e50', '#eef4fc'], upd: updGrampo, bmp: o => get('grampeador')[o.h > 14 ? 2 : o.h > 3 ? 1 : 0] },
    aviao: { w: 17, h0: -10, h1: 14, p: 12, q: 1, sai: 'dl', pts: 150, inim: 1, som: 'paper', cor: ['#ffffff', '#d8ccf0'], upd: updAviao, bmp: o => get('aviao')[S0(o.t * 0.08 + o.id) < -0.4 ? 0 : S0(o.t * 0.08 + o.id) > 0.4 ? 2 : 1], esc: 1.25 },
    pombo: { w: 20, h0: -10, h1: 14, p: 10, q: 1, sai: 'dl', pts: 150, inim: 1, som: 'pigeon', cor: ['#c0cce0', '#8896b0', '#ffffff'], upd: updPombo, bmp: o => get('pombo')[quad(o, 4, 14)], esc: 1.3 },
    junior: { w: 20, h0: 0, h1: 80, p: 12, q: 1, sai: 'l', pts: 100, som: 'box', cor: ['#805634', '#b08450', '#ffffff'], vales: 2, upd: updJunior, bmp: o => F3.junior().at('leva', o.t, 90), vira: 1 },
    poca: { w: 30, h0: -4, h1: 5, p: 16, q: 0, sai: 'pl', chao: 1, toca: o => escorrega(o, '#a0dcff'), des: (g, o) => F3.decal(S.P, F3.TX('poca2', { vidro: true }), o.z - 42, o.z + 42, o.x - 36, o.x + 36) },
    borrao: { w: 26, h0: -4, h1: 5, p: 14, q: 0, sai: 'pl', chao: 1, toca: o => { escorrega(o, '#ff5cb0'); suja(); }, des: (g, o) => { if (o.h > 1) { const q = tela(o.z, o.x, o.h); if (q) F3.spr(g, get('tiroT'), q.x, q.y, q.s * 1.6, { rot: o.t * 0.2 }); sombra(g, o.z, o.x, 20, 0.3); } else { const k = Math.min(1, o.tc / 8) || 0.2; F3.decal(S.P, F3.TX('borrao', { vidro: true }), o.z - 40 * k, o.z + 40 * k, o.x - 34 * k, o.x + 34 * k); } }, upd: updBorrao },
    turbo: { w: 34, h0: -4, h1: 8, p: 30, q: 0, bom: 1, toca: pegaTurbo, des: (g, o) => F3.decal(S.P, F3.TX('turbo'), o.z - 84, o.z + 84, o.x - 32, o.x + 32, { rep: 3, desl: S.t * 3 }) },
    // folha A4, papel contínuo e raio do scanner (chefe)
    folha: { w: 17, h0: 0, h1: 62, p: 10, q: 1, sai: 'l', pts: 50, som: 'paper', cor: ['#ffffff', '#c4c2d6'], upd: o => { o.vz = S.v + o.vr; o.x += (o.ax - o.x) * 0.2 * S.dt; o.h = 34 + S0(o.t * 0.3) * 5; }, bmp: o => get('folha')[Math.floor(o.t / 3) % 6], esc: 1.5, semY: 1 },
    // cópia do Kinhu em preto e branco, correndo na contramão; e a luz do scanner (inofensiva: verde)
    copia: { w: 19, h0: 0, h1: 62, p: 10, q: 1, sai: 'l', pts: 200, inim: 1, som: 'paper', cor: ['#ffffff', '#c4c2d6', '#5a5870'], upd: o => { o.vz = S.v + o.vr; o.x += (o.ax - o.x) * 0.2 * S.dt; }, des: desCopia },
    scan: { enf: 1, upd: updScan, des: desScan },
    povo: { enf: 1, des: desPovo },
    lencol: { w: 150, h0: 0, h1: 24, p: 7, q: 0, sai: 'p', larga: 1, upd: o => { o.vz = S.v + o.vr; }, des: desLencol },
    investida: { w: 76, h0: 0, h1: 140, p: 40, q: 0, sai: 'l', upd: o => { o.vz = 0; o.z = S.z + S.B.d; o.x = S.B.x; if (S.B.d < -160) o.fim = true; }, des() {} },
    livre: { enf: 1, des: (g, o) => { if (Math.abs(o.x) > 108) o.vx = 0; const q = tela(o.z, o.x, 0); if (!q || q.s > 5) return; sombra(g, o.z, o.x, 18); F3.spr(g, F3.junior().at(o.vx ? 'run' : 'scared', o.t, o.vx ? (o.lado > 0 ? 90 : 270) : 180), q.x, q.y, q.s, opcoes(null, o.z, q.d)); } },
    // coisas boas
    vale: { item: 1, bmp: o => KA.item.get('vale', S.t + o.id * 5), esc: 1.35, pega: o => { const [x, y] = naTela(o.z, o.x, o.h); if (o.cod !== undefined && S.pegos[o.cod]) { sfx('coin'); G.score(10); fx.spark(x, y, { size: 5 }); } else { if (o.cod !== undefined) S.pegos[o.cod] = 1; G.coin(1, x, y); } } },
    pao: { item: 1, bmp: () => KA.item.get('pao', S.t), esc: 1.6, h: 20, pega: o => { const [x, y] = naTela(o.z, o.x, 40); fx.text(x, y, G.heal(1) ? '+1 PÃO DE QUEIJO' : 'QUENTINHO! +500', '#ffe08a'); } },
    vida: { item: 1, bmp: () => KA.item.get('vida', S.t), esc: 1.4, h: 26, pega: o => { S.pegos.vida = 1; G.life(...naTela(o.z, o.x, 40)); } },
    figu: { item: 1, bmp: () => KA.item.get('figurinha', S.t), esc: 1.7, pega: o => { G.sticker(o.fig); const [x, y] = naTela(o.z, o.x, o.h); fx.burst(x, y, { n: 18, cols: ['#ffd040', '#fff6c0', '#6aa8ff'], spd: 3 }); } },
    // enfeites
    beira: { enf: 1, chao: 1, des: desBeira }, mesa: { enf: 1, atras: 1, des: desMesa },
    tv: { enf: 1, des: desTv }, ponto: { enf: 1, des: desPonto }, muro: { enf: 1, des: desMuro }, portaLat: { enf: 1, des: desPortaLat }, gente: { enf: 1, atras: 1, des: desGente }, fachada: { enf: 1, des: desFachada }, portao: { enf: 1, des: desPortao }, relogio: { enf: 1, des: desRelogio },
  };
  const perto = (o, d) => o.z - S.z < d;
  function updCarrinho(o) { if (!perto(o, 1900)) return; o.vz = -2.4; if (o.zig) { o.x = S0(o.t * 0.035 + o.id) * LX; } if (Math.floor(o.t) % 26 === 0 && perto(o, 900)) papelada(o.z, o.x, 40, 1); }
  function updCadeira(o) { if (o.dir === undefined) { o.dir = o.x > 0 ? -1 : o.x < 0 ? 1 : o.id & 1 ? 1 : -1; } if (!perto(o, 1500)) { o.vx = 0; return; } o.vx = o.dir * 1.15; if (o.x * o.dir > LX + 8) o.dir = -o.dir; }
  function updGrampo(o) { if (!perto(o, 1300)) { o.h = 0; return; } const k = (o.t % 46) / 46; o.h = k < 0.5 ? S0((k / 0.5) * Math.PI) * 24 : 0; o.vz = k < 0.5 ? -3 : 0; if (Math.floor(o.t) % 46 === 23 && perto(o, 700)) sfx('metal', { vol: 0.25, rate: 1.6 }); }
  function updAviao(o) { if (o.h < 10) o.h = 50; if (!perto(o, 2200)) return; o.vz = -3.4; o.h = 50 + S0(o.t * 0.09 + o.id) * 4; }
  function updPombo(o) { if (o.x0 === undefined) { o.x0 = o.x; o.h = 260; } const d = o.z - S.z, k = U.smooth(U.clamp01((d - 560) / 900)); o.h = 50 + k * 230 + S0(o.t * 0.15) * 3; o.x = o.x0 + k * 160 * (o.id & 1 ? 1 : -1); o.vz = d < 1500 ? -2 : 0; if (d < 900 && !o.pru) { o.pru = 1; sfx('pigeon', { vol: 0.4 }); } }
  function updJunior(o) { if (!o.ini) { o.x = -112 * o.lado; o.ini = 1; } const d = o.z - S.z; if (!o.anda && d / Math.max(3, S.v) < 96) { o.anda = 1; const [x, y] = naTela(o.z, o.x * 0.5, 100); fx.text(x, y, 'LICENÇA! LICENÇA!', '#a0f0a8', { life: 70 }); sfx('huh', { vol: 0.5 }); } o.vx = o.anda && o.x * o.lado < 112 ? o.lado * 1.18 : 0; if (!o.vx) o.t = 0; }
  function updBorrao(o) { if (o.tv === undefined) { o.tc = 9; return; } if (o.h > 0) { const k = Math.min(1, o.t / o.tv); o.z = U.lerp(o.z0 + (S.z - o.sz), o.z1, k); o.x = U.lerp(o.x0, o.x1, k); o.h = Math.max(0, U.lerp(o.h0i, 0, k) + S0(k * Math.PI) * 70); if (k >= 1) { o.h = 0; o.z = o.z1; o.tc = 0; sfx('splash', { vol: 0.5, rate: 0.7 }); espirra(o.z, o.x, 4, ['#c81e88', '#ff5cb0', '#ffd0ea'], 8); } } else o.tc += S.dt; }
  function updPorta(o) { const d = o.z - S.z, tau = d / Math.max(4, S.v), foi = d < -S.cam.D - 16; o.ab = d < 0 ? (foi ? 0 : 36) : 36 + U.clamp01((tau - 16) / 120) * 130; if (foi && !o.bateu) { o.bateu = 1; fx.shake(4, 14); sfx('impact'); } if (!o.som && tau < 130) { o.som = 1; sfx('siren', { vol: 0.5 }); } }

  /* =======================================================
     3. KINHU
     ======================================================= */
  function escorrega(o, cor) { const K = S.K; if (o.usado || K.ar || S.trava) return; o.usado = 1; if (K.inv > 60) return; K.esc = 30; K.desl = 0; sfx('slide'); sfx('splash', { vol: 0.6 }); espirra(S.z, K.x, 2, [cor, '#ffffff'], 9); aviso2('OPA!', '#a0dcff'); }
  function suja() { S.mancha = 170; S.mSem = (S.mSem || 0) + 1; }
  function pegaTurbo(o) { if (o.usado || S.K.ar) return; o.usado = 1; S.turbo = 80; sfx('nitro', { vol: 0.8 }); fx.flash('#ffe8a0', 10, 0.25); aviso2('PISO ENCERADO!', '#ffe070'); }
  const aviso2 = (s, cor) => { const [x, y] = naTela(S.z, S.K.x, 84); fx.text(x, y, s, cor); };
  // partículas em 3D: x = lado, y = -altura, z = distância
  function espirra(z, x, h, cols, n = 10, o = {}) { for (let i = 0; i < n; i++) { const a = fx.rnd() * TAU, v = 0.8 + fx.rnd() * 2.6; fx.add(Object.assign({ x: x + Math.cos(a) * 6, y: -h - fx.rnd() * 16, z: z + fx.rnd() * 20 - 10, vx: Math.cos(a) * v, vy: -1 - fx.rnd() * 3.4, vz: (o.vz === undefined ? S.v * 0.8 : o.vz) + S0(a) * v, g: 0.2, life: 26 + fx.rnd() * 18, size: 2 + fx.rnd() * 3.4, c: cols[Math.floor(fx.rnd() * cols.length)], kind: 'sq' }, o.p)); } }
  function papelada(z, x, h, n = 6, vz) { const L = get('pontas'); for (let i = 0; i < n; i++) fx.add({ kind: 'bmp', b: L[Math.floor(fx.rnd() * 4)], x: x + fx.rnd() * 30 - 15, y: -h - fx.rnd() * 20, z, vx: fx.rnd() * 5 - 2.5, vy: -1 - fx.rnd() * 3, vz: vz === undefined ? S.v * 0.7 : vz, g: 0.09, drag: 0.97, life: 50 + fx.rnd() * 30, s: 0.6 + fx.rnd() * 0.5, rot: fx.rnd() * 6, vr: fx.rnd() * 0.3 - 0.15 }); }
  // nuvenzinha que cresce e some (tipo 0 = clara, 1 = parda)
  function nuvem(tipo, x, h, z, o) { const p = fx.add(Object.assign({ kind: 'bmp', b: get('po')[tipo][Math.floor(fx.rnd() * 3)], x, y: -h, z, vx: 0, vy: -0.5, vz: S.v * 0.4, life: 18, s: 0.3, vs: 0.02, rot: fx.rnd() * 6, vr: 0.04, drag: 0.94 }, o)); Object.defineProperty(p, 'alpha', { get() { return 0.8 * (1 - this.t / this.life); } }); }
  const poeira = (n = 1, dx) => { for (let i = 0; i < n; i++) nuvem(0, S.K.x + (dx === undefined ? fx.rnd() * 24 - 12 : dx), 1, S.z - 4, { vx: fx.rnd() * 1.6 - 0.8, vy: -0.3 - fx.rnd() * 0.5, vz: S.v * 0.5, s: 0.22 + fx.rnd() * 0.16, life: 13 + fx.rnd() * 8 }); };

  // quebra um objeto: ele voa girando, solta pedaços e, às vezes, vales
  function quebra(o, forca) {
    const T = o.T; o.fim = true; const [x, y] = naTela(o.z, o.x, 40); sfx(T.som || 'break'); if (T.cor) espirra(o.z, o.x, 14, T.cor, 9); if (o.tp === 'caixa' || o.tp === 'pilha' || o.tp === 'junior' || o.tp === 'carrinho') papelada(o.z, o.x, 30, 5);
    if (T.bmp && o.tp !== 'junior' && o.tp !== 'galao') for (let k = 0; k < (o.tp === 'pilha' ? 2 : 1); k++) fx.add({ kind: 'bmp', b: T.bmp(o), x: o.x, y: -(o.h || 0) - 14 - k * 36, z: o.z, vx: (o.x < S.K.x ? -1 : 1) * (2 + fx.rnd() * 3), vy: -4 - fx.rnd() * 2, vz: S.v * (forca || 1.2), g: 0.26, life: 44, s: (T.esc || 1) * 0.9, rot: 0, vr: 0.2 + fx.rnd() * 0.2 });
    if (o.tp === 'pombo') fx.text(x, y, 'PRU?!', '#ffffff'); if (o.tp === 'copia') fx.text(x, y - 12, ['AMASSOU!', 'ERA RASCUNHO!', 'SEM AUTENTICAÇÃO!'][o.id % 3], '#ffffff'); if (o.tp === 'junior') { fx.text(x, y, 'MEUS PROCESSOS!', '#a0f0a8', { life: 70 }); solta('livre', o.z, o.x, { lado: o.lado, vx: o.lado * 2 }); }
    for (let k = 0; k < (T.vales || 0); k++) solta('vale', o.z + 70 + k * 60, o.x, { h: 16 }); if (o.fig !== undefined) { const f = solta('figu', o.z + 150, o.x, { fig: o.fig, h: 26 }); f.nova = 1; }
    if (T.inim) { G.stats.kills++; G.addStress(9); } else G.addStress(4);
  }
  function golpe(o, forca = 1, t) { if (!o.vida) return false; o.vida -= forca; o.pisca = 8; const [x, y] = naTela(o.z, o.x, 46); if (o.vida <= 0) { G.score(o.T.pts || 50, x, y); quebra(o); fx.hitstop(2); } else { sfx('hit'); fx.spark(x, y); o.vz += 3; } return true; }

  function muda(d) { const K = S.K, f = U.clamp(K.f + d, -1, 1); if (f === K.f) { K.bate = d * 5; return; } K.f = f; K.mudou++; K.vira = 9 * d; sfx('step', { vol: 0.5, rate: 1.4 }); }
  const furado = (z, x) => { const i = Math.floor(z / SEG), L = S.P.anel, A = L[i]; if (!A || !A.buraco) return false; const q = x < -36 ? 1 : x < 36 ? 2 : 4; if (!(A.buraco & q)) return false; const f = z - i * SEG; return !((f < 30 && !(L[i - 1].buraco & q)) || (f > 34 && !(L[i + 1].buraco & q))); };   // meio passo de tolerância em cada beirada

  function controles() {
    if (S.trava) return S.auto || {}; const m = Math.cos(S.cam.ang) < 0, L = m ? 'right' : 'left', R = m ? 'left' : 'right', rep = a => I.pressed(a) || (I.held[a] > 15 && (I.held[a] - 15) % 11 === 0);
    return { esq: rep(L), dir: rep(R), segE: I.down(L), segD: I.down(R), pula: I.pressed('a') || I.pressed('up'), segA: I.down('a') || I.down('up'), desce: I.pressed('down'), joga: I.pressed('b'), grita: I.pressed('c') };
  }
  function kinhu() {
    const K = S.K, dt = S.dt, e = controles(); for (const k of ['scan', 'inv', 'esc', 'trop', 'joga', 'cd', 'grito', 'pouso', 'bp', 'bd']) if (K[k] > 0) K[k] = Math.max(0, K[k] - dt); K.vira = U.approach(K.vira, 0, dt); K.bate = U.approach(K.bate, 0, dt); K.passo += S.v * dt;
    if (K.fim) return; // derrota: quem manda é o roteiro
    if (K.cai) { queda(dt); return; }
    const livre = !(K.esc > 0); if (livre) { if (e.esq) muda(-1); if (e.dir) muda(1); }
    K.x += (K.f * LX - K.x) * (1 - Math.pow(0.77, dt)); if (e.pula) K.bp = 9; if (e.desce) K.bd = 9;
    if (!K.ar) {
      if (K.bp > 0 && livre) { K.ar = true; K.vh = 6.5; K.h = 0.1; K.bp = 0; K.desl = 0; sfx('jump'); poeira(4); }
      else if (K.bd > 0 && livre && K.desl < 12) { K.desl = 36; K.bd = 0; sfx('slide'); }
      else if (K.desl > 0) { K.desl = Math.max(0, K.desl - dt); if (S.t % 3 === 0) poeira(1); }
      if (S.v > 2 && !K.desl) { const m = Math.floor(K.passo / 84); if (m !== K.mp) { K.mp = m; sfx('step', { vol: 0.22, rate: 0.9 + (m & 1) * 0.15 }); if (S.v > 6) poeira(1, m & 1 ? 8 : -8); } }
      if (S.v > 1 && furado(S.z, K.x)) { K.cai = 1; K.tc = 0; K.vh = 0; K.ar = true; K.desl = 0; sfx('whoosh', { rate: 0.7 }); return; }
    } else {
      if (e.desce) { K.vh = Math.min(K.vh, -7); K.bd = 16; } K.vh -= (e.segA && K.vh > 0 ? 0.33 : 0.46) * G.by(0.9, 1, 1) * dt; K.h += K.vh * dt;
      if (K.h <= 0) { K.h = 0; K.ar = false; K.pouso = 6; if (!furado(S.z, K.x)) { sfx('land', { vol: 0.5 }); poeira(5); } }
    }
    if (e.joga && K.cd <= 0 && S.tiros.length < 2 && livre) { K.cd = 14; K.joga = 13; S.tiros.push({ x: K.x, h: K.h + (K.desl > 0 ? 18 : 34), z: S.z + 14, t: 0 }); sfx('throw'); }
    if (e.grita) { const [x] = naTela(S.z, K.x, 60); if (G.scream(x, 142)) grito(); }
  }
  // caiu no buraco: perde um coração e volta de carona com os pombos
  function queda(dt) {
    const K = S.K; K.tc += dt;
    if (K.cai === 1) { K.vh -= 0.5 * dt; K.h += K.vh * dt; if (K.tc > 34) { sfx('pigeon'); if (G.damage(1)) { derrota(); return; } let z = S.z + 260, n = 0; const f = () => { for (let k = -1; k < 10; k++) { const A = S.P.anel[Math.floor(z / SEG) + k]; if (A && A.buraco & 2) return true; } return false; }; while (f() && n++ < 40) z += SEG; K.cai = 2; K.zv = z; K.tc = 0; K.f = 0; K.h = -190; K.inv = 170; } }
    else { K.x += (0 - K.x) * 0.1; const q = U.clamp01(K.tc / 40); K.h = U.lerp(-190, 74, E.outBack(q)) + S0(S.t * 0.2) * 3; if (S.z >= K.zv && K.tc > 44) { K.cai = 0; K.vh = 0; K.ar = true; K.inv = 80; for (const s of [-1, 1]) fx.add({ kind: 'bmp', b: get('pombo')[0], x: s * 22, y: -140, z: S.z, vx: s * 2.4, vy: -3, vz: S.v + 3, life: 60, s: 1 }); } }
  }
  function leva(o) {
    const K = S.K; if (K.inv > 0 || S.trava || G.clearing || K.fim) return; if (o && o.T.q) quebra(o, 1.6); else if (o && o.tp === 'fita') { o.pas = 1; }
    fx.hitstop(6); const [x, y] = naTela(S.z, K.x, 40); fx.burst(x, y, { n: 12, cols: ['#ffffff', '#ffe49a', '#ff8130'], spd: 3.4 }); if (G.damage(1)) { derrota(); return; }
    K.inv = 100; K.trop = 34; K.desl = 0; S.v *= 0.5; S.turbo = 0; if (S.bola) S.bola.susto = 60; fx.text(x, y - 34, S.frase[S.nf++ % S.frase.length], '#ffd0a0');
  }
  function derrota() {
    const K = S.K; if (K.fim) return; K.fim = 1; K.desl = 0; S.trava = true; S.auto = null; sfx('die'); KA.audio.stop(0.4); K.tf = 0; if (K.h < -20) K.some = true;
    S.rot = KA.co(function* () { yield* KA.tween(26, t => { S.vMax = 5 * (1 - t); K.h = Math.max(K.h * 0.8, 0); }); S.vMax = 0; K.fim = 2; sfx('land'); yield 10; sfx('stamp'); S.carimbo = S.t; fx.shake(6, 16); yield 54; G.die({ how: 'trecho ' + S.n }); yield 999; });
  }
  // GRITO: uma onda corre pelo corredor e varre tudo
  function grito() { S.K.grito = 40; S.onda = { z: S.z, t: 0 }; if (S.bola) S.bola.grito = 90; if (S.B && S.B.luta) S.B.gritou = 1; }

  function tiros() {
    for (const t of S.tiros) {
      t.t += S.dt; const pz = t.z; t.z += (S.v + 17) * S.dt; t.h -= 0.12 * S.dt; if (t.z - S.z > 980) t.fim = true;
      for (const o of S.at) { const T = o.T; if (o.fim || t.fim || T.item || T.enf || T.bom || T.chao || T.semColisao) continue; if (o.z < pz - 30 || o.z > t.z + 24) continue; if (Math.abs(o.x - t.x) > (o.w || T.w) + 9) continue; const h0 = (T.semY ? 0 : o.h) + T.h0, h1 = (T.semY ? 0 : o.h) + (o.h1 || T.h1); if (o.tp === 'porta' ? t.h < o.ab : t.h < h0 - 12 || t.h > h1 + 16) continue; if (T.larga && !T.q && o.tp !== 'porta') continue; t.fim = true; if (!golpe(o, 1)) ricochete(t); }
      if (S.B && S.B.luta && !t.fim && Math.abs(t.z - (S.z + S.B.d)) < 26 && Math.abs(t.x - S.B.x) < 100) { t.fim = true; bateChefe(t); }
    }
    S.tiros = S.tiros.filter(t => !t.fim);
  }
  function ricochete(t) { sfx('tac'); const [x, y] = naTela(t.z, t.x, t.h); fx.spark(x, y, { size: 7 }); fx.add({ kind: 'bmp', b: KA.item.get('chinelo', 0), x: t.x, y: -t.h, z: t.z, vx: fx.rnd() * 6 - 3, vy: -4.5, vz: S.v - 5, g: 0.24, life: 36, s: 1.2, rot: 0, vr: 0.5 }); }

  // itens e perigos perto do Kinhu
  function objetos() {
    const K = S.K, dt = S.dt; while (S.io < S.objs.length && S.objs[S.io].z < S.z + 2900) S.at.push(S.objs[S.io++]);
    for (const o of S.at) {
      const T = o.T; if (o.fim) continue; o.t += dt; if (o.pisca > 0) o.pisca--; if (T.upd) T.upd(o); o.z += o.vz * dt; o.x += o.vx * dt; const rel = o.z - S.z;
      if (T.enf) { if (o.upd) o.upd(o, rel); if (rel < -900) o.fim = true; continue; }
      if (S.bola && o.z < S.z - S.bola.d + 60) { o.fim = true; if (T.bmp && !T.item) { espirra(o.z, o.x, 20, T.cor || ['#ffc820', '#ffffff'], 7, { vz: S.v + 3 }); sfx('break', { vol: 0.35 }); } continue; }
      if (rel < (S.bola ? -900 : -300)) { o.fim = true; continue; }
      if (o.fig !== undefined && !o.faro && rel < 1150 && rel > 0 && !G.hasSticker(o.fig)) { o.faro = 1; fareja(); }
      if (T.item) { if (o.nova) { o.z += S.v * 0.6 * dt; if (o.t > 40) o.nova = 0; } const hi = o.h || T.h || 0; if (Math.abs(rel) < 24 && Math.abs(o.x - K.x) < 34 && hi > K.h - 14 && hi < K.h + 74 && !K.fim && !K.cai) { o.fim = true; T.pega(o); } continue; }
      if (T.semColisao || K.cai || K.fim) continue;
      if (Math.abs(rel) > T.p + 10) { if (rel < 0 && !o.pas) { o.pas = 1; raspao(o); } continue; }
      if (Math.abs(o.x - K.x) > (o.w || T.w) + 12) { if (Math.abs(o.x - K.x) < (o.w || T.w) + 30) o.quase = 1; continue; }
      const y1 = K.h + (K.desl > 0 ? 25 : 54), b0 = T.semY ? 0 : o.h, h0 = b0 + (o.h0 === undefined ? T.h0 : o.h0), h1 = b0 + (o.h1 === undefined ? T.h1 : o.h1); if (y1 <= h0 || K.h >= h1 - (h1 - b0 > 12 ? 5 : 0)) { o.quase = 1; continue; }   // raspou a sola? passou
      if (T.toca) T.toca(o); else leva(o);
    }
    S.at = S.at.filter(o => !o.fim);
    const w = S.onda; if (w) { w.t += dt; const a = w.z; w.z += 44 * dt; for (const o of S.at) if (!o.fim && o.T.q !== undefined && !o.T.bom && !o.T.semColisao && o.z > a - 40 && o.z <= w.z && o.tp !== 'porta' && o.tp !== 'investida') { if (o.T.bmp) quebra(o, 2); else o.fim = true; } if (w.z - S.z > 1700) S.onda = null; }
  }
  function fareja() { sfx('bark'); const [x, y] = naTela(S.z, S.K.x - 26, 66); fx.text(x, y, 'AU! AU!', '#ffe08a', { life: 60 }); ui.radio('farofa', 'AU! *(Tradução: tem figurinha aqui perto.)*', { emo: 'feliz', id: 'f3-faro', t: 140 }); }
  // passou raspando: ponto de coragem
  function raspao(o) { if (!o.quase || S.K.inv > 0 || S.trava || o.T.chao || o.T.bom || S.t - S.tr0 < 30) return; S.tr0 = S.t; const [x, y] = naTela(S.z, S.K.x, 86); G.score(50); G.addStress(2); fx.text(x + 34, y + 8, ['UFA!', 'OLÉ!', 'RASPÃO!', 'POR POUCO!'][o.id & 3], '#fff0b0', { life: 34 }); }

  /* =======================================================
     4. CÂMERA, VENTO E AVISOS
     ======================================================= */
  function velocidade() {
    const t = S.ta, k = t ? U.clamp01((S.z - t.z0) / (t.z1 - t.z0)) : 0, v = t ? U.lerp(t.t.v[0], t.t.v[1], k) * G.by(0.88, 1, 1.1) : 7; if (S.turbo > 0) S.turbo -= S.dt;
    let a = v * (S.turbo > 0 ? 1.34 : 1); if (S.K.trop > 0) a *= 0.62; if (S.K.cai === 1) a *= 0.8; if (S.vMax !== null) a = Math.min(a, S.vMax); S.v = U.approach(S.v, a, a < S.v ? 0.3 : S.turbo > 0 ? 0.3 : 0.09);
  }
  function camera() {
    const c = S.cam, K = S.K, dt = S.dt, m = S.turbo > 0 ? 176 : 220; c.x += (K.x * 0.6 - c.x) * 0.13; const y = S.P.chao(S.z + 30); c.y += (y - c.y) * 0.2; if (c.solta) return;
    // abaixa para passar por baixo das portas junto com o Kinhu
    const baixa = S.at.some(o => (o.tp === 'porta' || o.tp === 'portao') && o.z - S.z < (K.desl > 0 ? 64 : 24) && o.z - S.z > -c.D - 20); c.du = U.approach(c.du, baixa ? 1 : 0, 0.12 * dt); c.alt = U.approach(c.alt, S.B ? 104 : 122, 0.25 * dt); const du = U.smooth(c.du), hb = S.B ? 71 : 66; /* no chefe a cena sobe um pouco: a barra de vida não encosta nos pés */ c.h = U.lerp(c.alt, 24, du); c.hor += (U.lerp(hb, 154, du) - c.hor) * (du > 0 ? 1 : 0.08);
    c.D += (m - c.D) * 0.06; c.f = c.D; c.hd += ((K.ar && !K.cai ? K.h * 0.16 : 0) - c.hd) * 0.12; c.bob = S.v > 3 && !K.ar && !K.desl ? S0((K.passo / 84) * Math.PI) * 0.9 : 0;
  }
  function posCam() {
    const k = S.cam, c = T3.cam, P = S.P, co = Math.cos(k.ang), si = S0(k.ang), zc = S.z - k.D * co, a = P.pos(zc, k.x * Math.abs(co) + k.lado * si, 0, {}), b = P.pos(S.z + 40 * co + (Math.abs(co) < 0.3 ? 10 : 0), U.lerp(k.x, S.K.x, si * si), 0, {});
    const s2 = si * si; c.x = a.x; c.z = a.z; const A = P.anel[Math.max(0, Math.floor(zc / SEG))], teto = A ? P.chao(zc) + A.t.alt - (A.t.portais ? A.t.portais[0].vh : 0) - 14 : 1e6; c.y = Math.max(P.chao(zc) + 18, P.chao(zc + 70) + 18, Math.min(teto, k.y + U.lerp(k.h, 82, s2) + k.hd + k.bob)); /* na descida, a câmera baixa não pode entrar no piso de trás */ c.yaw = Math.atan2(b.x - a.x, b.z - a.z); c.hor = U.lerp(k.hor, 74, s2); c.f = U.lerp(k.f, 124, s2); c.s = S0(c.yaw); c.c = Math.cos(c.yaw); return Math.floor(zc / SEG);
  }
  // rajada: empurra uma faixa, a não ser que se segure para o outro lado
  function vento() {
    const v = S.vento; if (!v) return; v.t += S.dt; const [av, du] = [v.av, 66], e = controles();
    if (v.t > av * 0.4) for (let i = 0; i < 2; i++) fx.add({ x: -v.d * (150 + fx.rnd() * 60), y: -fx.rnd() * 130, z: S.z + fx.rnd() * 500 - 60, vx: v.d * (v.t > av ? 15 : 7), vy: fx.rnd() - 0.5, vz: S.v, kind: 'streak', c: '#ffffff', life: 24, drag: 1 });
    if (v.t >= av && !v.ok) { v.ok = 1; sfx('gust'); v.n = 0; } if (v.ok && v.t < av + du) { const seg = v.d > 0 ? e.segE : e.segD; S.K.x += v.d * (seg ? 0.5 : 1.6) * S.dt; if (!seg && Math.floor((v.t - av) / 24) > v.n) { v.n++; muda(v.d); } if (seg) v.venceu = 1; }
    if (v.t > av + du) { if (v.venceu) aviso2('FIRME!', '#a0f0ff'); S.vento = null; }
  }
  const dica = (k, teclas, texto, ok, t = 260, alvo) => { if (S.dicas[k]) return; S.dicas[k] = 1; S.dica = { teclas, texto, ok, t: 0, dur: t, alvo }; };

  /* =======================================================
     5. A BOLA DE PAPELADA
     ======================================================= */
  function bola() {
    const b = S.bola; if (!b) return; const dt = S.dt; b.t += dt; if (b.susto > 0) b.susto -= dt; if (b.grito > 0) b.grito -= dt; const kb = S.fimBola ? U.clamp01(1 - (S.fimBola - S.z) / 13000) : 0, alvo = b.grito > 0 ? 330 : b.susto > 0 ? 150 : (b.alvo > 500 ? b.alvo : U.lerp(228, 180, kb)) + S0(b.t * 0.021) * 16; /* vai chegando cada vez mais perto */ b.d += (alvo - b.d) * 0.05 * dt; b.giro += ((S.v / b.r) * 256) / TAU * dt; b.x += (S.K.x * 0.25 - b.x) * 0.04 * dt;
    b.y = Math.abs(S0(b.t * 0.11)) * 5; if (S.t % 5 === 0) { const x = (fx.rnd() - 0.5) * 230; papelada(S.z - b.d + 40, Math.abs(x - S.K.x) < 58 ? S.K.x + (x < S.K.x ? -1 : 1) * 84 : x, 20 + fx.rnd() * 160, 1, S.v + 2); } if (S.t % 26 === 0) { fx.shake(1.6, 10); sfx('hole', { vol: 0.3, rate: 0.6 }); }
    const xn = b.x + (fx.rnd() - 0.5) * 220; if (S.t % 2 === 0 && Math.abs(xn - S.K.x) > 60) nuvem(1, xn, 4, S.z - b.d + 50, { vx: fx.rnd() * 2 - 1, vy: -0.8, vz: S.v * 0.75, s: 0.7 + fx.rnd() * 0.4, vs: 0.035, life: 28 });
  }
  function desBola(g) {
    const b = S.bola, z = S.z - b.d, q = tela(z, b.x, b.r + b.y); if (!q) return; const r = b.r * q.s; sombra(g, z + 20, b.x, b.r * 0.9, 0.5);
    const pts = []; for (let i = 0; i < 34; i++) { const lat = ((i * 0.618) % 1) * 1.7 - 0.85, fi = i * 2.4 + (b.giro / 256) * TAU; pts.push([F3.naBola(lat, fi), i, fi]); }
    const L = get('pontas'), poe = ([p, i, fi]) => F3.spr(g, L[i & 3], q.x + p.x * r * 1.03, q.y + p.y * r * 1.03, q.s * (1.3 + (i % 3) * 0.25) * (0.75 + 0.25 * p.z), { rot: i * 1.3 + (p.z < 0.3 ? S0(S.t * 0.5 + i) * 0.2 : 0) });
    for (const p of pts) if (p[0].z < 0.02 && p[0].z > -0.5) poe(p); F3.bola(g, q.x, q.y, r, b.giro); for (const p of pts) if (p[0].z >= 0.02) poe(p);
    // Júnior preso na papelada
    const fi = 0.8 + (b.giro / 256) * TAU, p = F3.naBola(0.36, fi); b.jz = p.z; if (p.z > 0) { F3.spr(g, F3.junior().at('grudado', S.t, 0), q.x + p.x * r, q.y + p.y * r + 26 * q.s, q.s * 1.15, { rot: fi % TAU > Math.PI ? 0.3 : -0.3, sy: 0.5 + 0.5 * p.z }); if (p.z > 0.94 && !b.falou) { b.falou = 1; const f = ['SOCORRO!', 'EU SÓ VIM TIRAR UMA CÓPIA!', 'KINHUUU!', 'TÔ TONTO!', 'ISSO CONTA COMO ESTÁGIO?!']; fx.text(U.clamp(q.x + p.x * r, 70, W - 70), 60, f[b.nf++ % f.length], '#a0f0a8', { life: 60 }); } } else b.falou = 0;
  }

  /* =======================================================
     6. CHEFE: IMPRESSORA MULTIFUNCIONAL 9000
     ======================================================= */
  function novoChefe() { const m = G.by(10, 14, 17); return { hp: m, max: m, x: 0, h: 210, d: 420, ax: 0, ah: 36, ad: 400, kd: 0.06, kx: 0.07, boca: 0, tampa: 0, dor: 0, t: 0, msg: '...', luta: false, giro: 0, esc: 1.3, marcas: [], abre: 0 }; }
  function chefe() {
    const B = S.B; if (!B) return; const dt = S.dt; B.t += dt; B.x += (B.ax - B.x) * B.kx * dt; B.h += (B.ah - B.h) * 0.08 * dt; if (!B.livre) B.d += (B.ad - B.d) * B.kd * dt; if (B.dor > 0) B.dor -= dt; if (B.rot && B.rot.update()) B.rot = null;
    if (B.h > 12) B.pousou = 0; else if (B.luta && !B.livre) { if (!B.pousou) { B.pousou = 1; sfx('land', { vol: 0.7 }); fx.shake(2, 8); } if (S.t % 7 === 0) for (const s of [-1, 1]) espirra(S.z + B.d, B.x + s * 60, 3, ['#ffe070', '#ff9a20', '#ffffff'], 2); }
    for (const m of B.marcas) m.t += dt; B.marcas = B.marcas.filter(m => m.t < m.dur); if (B.fumo && S.t % 5 === 0) nuvem(1, B.x + fx.rnd() * 90 - 45, B.h + 120, S.z + B.d, { vy: -1.4, vz: S.v, s: 0.8, vs: 0.04, life: 30 });
    while (S.P.n * SEG < S.z + 3300 && S.n === 5) trilho(F3.tema('graf'), [S.B.np++ & 1 ? [12, 34] : [10, -28], [6]]);
  }
  function bateChefe(t) {
    const B = S.B; if (B.tampa > 0.5 && B.hp > 0 && B.dor <= 6) { B.hp--; B.dor = 16; B.levou++; sfx('bosshit'); fx.hitstop(4); fx.shake(3, 8); const [x, y] = naTela(S.z + B.d, B.x, 90); G.score(200, x, y); fx.burst(x, y, { n: 14, cols: ['#b0ffc8', '#28e878', '#ffffff'], spd: 3.4 }); papelada(S.z + B.d, B.x, 90, 6); G.addStress(4); }
    else { ricochete(t); if (B.dor <= 0 && B.tampa <= 0) { const [x, y] = naTela(S.z + B.d, B.x, 100); fx.text(x, y - 10, 'TOC!', '#c2cede'); } }
  }
  const marca = (B, f, dur, w) => B.marcas.push({ x: f, w: w || 30, t: 0, dur });
  const atira = (B, x) => solta('folha', S.z + B.d - 20, B.x, { ax: x, vr: -G.by(10.5, 13, 16), h: 34, w: 17 });
  const recua = function* (B, d, n = 40) { B.kd = 0.09; B.ad = d; yield n; };
  // 1) rajada de folhas nas faixas marcadas
  function* aFolhas(B, f) {
    B.msg = ['IMPRIMINDO 1 DE 9000', 'FRENTE E VERSO', 'CÓPIA AMPLIADA'][f]; yield* recua(B, 430); const n = [4, 5, 6][f] + G.diff - 1, r = S.rb;
    for (let i = 0; i < n && B.hp > 0; i++) { let a = i & 1 ? r.int(3) - 1 : S.K.f; const L = [a]; if (f > 0 && i % 2 === 1) L.push(a === 0 ? (r.chance(0.5) ? 1 : -1) : 0); B.ax = a * 46; for (const k of L) marca(B, k * LX, G.by(86, 66, 50)); sfx('lockon', { vol: 0.4 }); yield G.by(38, 30, 22); B.boca = 1; sfx('printer'); for (const k of L) atira(B, k * LX); yield 9; B.boca = 0; yield G.by(26, 18, 10); }
    yield 30;
  }
  // 2) papel contínuo: baixo = pule, alto = escorregue
  function* aLencol(B, f) {
    B.msg = 'PAPEL CONTÍNUO'; yield* recua(B, 440); B.ax = 0; const r = S.rb, L = f === 2 ? ['b', 'a', 'b', 'b'] : ['b', 'a', 'b']; if (r.chance(0.4)) L.reverse();
    for (const k of L) { if (B.hp <= 0) return; const alto = k === 'a'; B.ah = alto ? 78 : 4; B.alerta = alto ? 'desliza' : 'pula'; sfx('charge', { vol: 0.5 }); yield G.by(40, 32, 22); B.boca = 1; sfx('paper'); solta('lencol', S.z + B.d - 10, 0, { vr: -G.by(5.8, 7.8, 10.8), h: 0, h0: alto ? 32 : 0, h1: alto ? 96 : 24, alto }); B.alerta = null; yield 12; B.boca = 0; yield G.by(66, 47, 31); }   // o aviso segue na folha (desLencol); a próxima só carrega depois que esta passou
    B.ah = 36; yield 26;
  }
  // 3) toner: borrões que escorregam e mancham a tela
  function* aToner(B, f) {
    B.msg = 'FALTA MAGENTA'; yield* recua(B, 420); B.ah = 50; const r = S.rb, n = [5, 7, 8][f]; let livre = r.int(3) - 1;
    for (let i = 0; i < n && B.hp > 0; i++) { const L = [-1, 0, 1].filter(q => q !== livre); B.ax = -livre * 50; B.boca = 1; sfx('shoot'); for (const q of f || i & 1 ? L : [L[i % 2]]) solta('borrao', S.z + B.d, B.x, { z0: S.z + B.d, sz: S.z, z1: S.z + S.v * 34 + 640, x0: B.x, x1: q * LX, h0i: B.h + 60, h: 60, tv: 34 }); yield 8; B.boca = 0; yield G.by(34, 26, 20); if (i % 2) livre = U.clamp(livre + (r.chance(0.5) ? 1 : -1), -1, 1); }
    B.ah = 36; yield 40;
  }
  // 5) cópia de funcionário: escaneia o Kinhu e manda cópias dele na contramão
  function* aCopia(B, f) {
    B.msg = 'DIGITALIZANDO...'; yield* recua(B, 430, 30); B.ax = 0; B.ah = 30; sfx('laser', { vol: 0.6 }); const c = solta('scan', S.z + B.d - 30, 0, {}); for (let i = 0; i < 110 && !c.bip; i++) yield 1; yield 16; B.msg = '';
    const n = [3, 4, 5][f] + (G.diff ? 0 : -1), r = S.rb; let livre = S.K.f; pensa('EI! EU SOU INSUBSTITUÍVEL!')();
    for (let i = 0; i < n && B.hp > 0; i++) {
      livre = r.pick([-1, 0, 1].filter(q => Math.abs(q - livre) <= 1 && (i || q !== livre))); const L = f === 0 && !(i & 1) ? [S.K.f === livre ? (livre ? 0 : 1) : S.K.f] : [-1, 0, 1].filter(q => q !== livre); B.ax = -livre * 40;
      for (const q of L) marca(B, q * LX, G.by(92, 74, 56)); sfx('lockon', { vol: 0.4 }); yield G.by(38, 30, 22); B.boca = 1; sfx('printer'); for (const q of L) solta('copia', S.z + B.d - 20, B.x, { ax: q * LX, vr: -G.by(8, 10, 12.4) }); if (!i) B.msg = 'CÓPIAS: FUNCIONÁRIO'; if (i === 1) pensa('...NÃO SOU?')(); yield 9; B.boca = 0; yield G.by(36, 27, 18);
    }
    B.ah = 36; yield 34;
  }
  // 4) investida: recua, mira em duas faixas e passa voando pela câmera
  function* aInvestida(B, f) {
    B.msg = 'MODO TURBO'; const s = S.K.f <= 0 ? -1 : 1; B.kx = 0.12; B.ax = s * 64; B.alerta = 'desvia'; yield* recua(B, 720, 34); sfx('warning'); for (const q of [s * LX, 0]) marca(B, q, G.by(110, 86, 64), 36); yield G.by(56, 40, 28); B.alerta = null; sfx('roar'); B.boca = 1; B.ah = 8; B.livre = true; const o = solta('investida', S.z + B.d, B.x, {}); let v = 6; while (B.d > -330) { v = Math.min(30, v + G.by(0.7, 0.9, 1.15)); B.d -= v; if (B.d < 60 && !o.pas2) { o.pas2 = 1; fx.shake(6, 20); sfx('whoosh'); papelada(S.z + 60, B.x, 60, 10); } yield 1; }
    B.some = true; B.boca = 0; yield 26; B.some = false; B.x = B.ax = 0; B.d = 30; B.h = 250; B.ah = 40; B.ad = 200; B.livre = false; B.kd = 0.05; B.fumo = 1; B.kx = 0.07; sfx('whoosh', { rate: 0.8 }); yield 40; B.quente = 1;
  }
  // tampa aberta: hora da chinelada
  function* aberta(B, f) {
    B.msg = B.quente ? 'SUPERAQUECEU!' : ['TAMPA ABERTA', 'SEM CIANO', 'ERRO: CHINELO'][f]; B.levou = 0; B.ad = 296; B.kd = 0.08; B.ah = 2; B.kx = 0.06; sfx('door'); yield* KA.tween(12, t => { B.tampa = t; }); B.abre = 1; dica('tampa', ['b'], 'CHINELADA NA TAMPA!', () => B.levou > 0, 400);
    const dur = G.by(210, 170, 135) + (B.quente ? 60 : 0), max = B.quente ? 4 : 3; let k = 0; for (let i = 0; i < dur && B.levou < max && B.hp > 0; i++) { if (i % 56 === 20) { const L = [-1, 0, 1].filter(q => q * 62 !== B.ax); B.ax = L[(k++ + S.rb.int(2)) % L.length] * 62; } yield 1; }
    B.abre = 0; B.quente = 0; B.fumo = 0; yield 8; B.ah = 36; sfx('switch'); yield* KA.tween(8, t => { B.tampa = 1 - t; }); B.tampa = 0;
  }
  function* luta(B) {
    B.luta = true; const L = [aFolhas, aLencol, aCopia, aToner, aInvestida]; let n = 0, fa = 0;
    while (B.hp > 0) { const f = B.hp > (B.max * 2) / 3 ? 0 : B.hp > B.max / 3 ? 1 : 2; if (f !== fa) { fa = f; B.raiva = f; sfx('roar'); fx.shake(4, 20); } if (B.gritou) { B.gritou = 0; } yield* L[n++ % 5](B, f); if (B.hp > 0) yield* aberta(B, f); }
    yield* atolou(B);
  }
  function* atolou(B) {
    B.luta = false; S.trava = true; S.auto = null; for (const o of S.at) if (!o.T.item && !o.T.enf) o.fim = true; B.marcas.length = 0; B.alerta = null; KA.audio.stop(0.3); B.msg = 'PAPEL ATOLADO'; S.lento = 0.45; B.tampa = 0.3; B.dor = 999; B.ax = 0; S.K.f = 0; B.ad = 270; B.ah = 8; B.fumo = 1; sfx('bossdie');
    for (let i = 0; i < 5; i++) { const [x, y] = naTela(S.z + B.d, B.x + fx.rnd() * 120 - 60, 40 + fx.rnd() * 80); sfx('explode', { vol: 0.6 }); fx.burst(x, y, { n: 14, cols: ['#ffffff', '#ffe060', '#ff8130'], spd: 3.6 }); papelada(S.z + B.d, B.x, 80, 8); fx.shake(4, 14); yield 17; }
    ui.banner('ATOLOU!', { kind: 'slam', sub: 'Abra a bandeja 2, a 3, a 4 e a porta dos fundos.', t: 120, y: 72 }); S.lento = 1; sfx('bigexplode'); fx.flash('#ffffff', 16, 0.7); papelada(S.z + B.d, B.x, 90, 30); B.livre = true; B.cai = 1; let v = 2; while (B.d > -300) { v += 0.5; B.d -= v; B.h += 3.4 - v * 0.16; B.giro += 0.05; yield 1; } S.B = null;
  }

  /* =======================================================
     7. TRECHOS E ROTEIROS
     ======================================================= */
  const tvFala = (texto, t) => () => { S.at.push(novo('tv', S.z + 1500, S.K.f > 0 ? -58 : 58, { upd: (o, rel) => { if (!o.ok && rel < 1150) { o.ok = 1; sfx('switch'); ui.radio('catraca', texto, { emo: 'bravo', id: 'f3-' + texto.slice(0, 14), t }); } } })); };
  // ensina um botão na hora em que ele é preciso; some quando o obstáculo passou
  const ens = (k, teclas, texto) => Object.assign(z => dica(k, teclas, texto, () => S.z > z + 50 || (k === 'lado' && S.K.mudou > 3), 900, z), { ant: k === 'lado' ? 2300 : 900 });
  const vem = d => Object.assign(() => rajada(d), { aqui: 1 });
  // t: duração em ticks (uma fala comprida demais faz a dica seguinte chegar atrasada)
  const radio = (quem, texto, emo, id, t) => () => ui.radio(quem, texto, { emo, id: 'f3-' + (id || texto.slice(0, 14)), t });
  const pensa = (texto, cor = '#ffe49a') => () => { if (ui.seen.has('f3-' + texto)) return; ui.seen.add('f3-' + texto); const [x, y] = naTela(S.z, S.K.x, 92); fx.text(U.clamp(x, 90, W - 90), y, texto, cor, { life: 96, vy: -0.3 }); };
  const TR = [null,
    { nome: 'RECEPÇÃO', tema: 'recep', v: [6.4, 7.5], h: [581, 585], passo: 250, pista: [[14], [16, 46], [10], [16, -52], [8], [14, 0, 90], [12, 40], [10], [14, 0, -90], [18, -64], [12]],
      mapa: ['...', '...', '...', '...', '.o.', '...', 'O..', '...', '..O', '.o.', ['.P.', ens('lado', ['◄', '►'], 'TROCAR DE LADO')], 'o..', 'P.P', '.o.', 'PP.', '..o', '...', ['P P^ P', ens('pula', ['a'], 'PULAR')], '...', '.o.', 'P^ P P^', '...', ['.A.', radio('bia', 'Enceraram o piso *hoje*. Pisou na poça, *escorregou*!', 'fala', 'poca', 164)], 'o.o', 'A.A', ['.o.', tvFala('É PROIBIDO correr nos corredores! E andar *devagar* também!')], '...', '.V.', 'o.V', '...', '...', ['FFF', ens('desliza', ['▼'], 'ESCORREGAR')], '...', '.o.', 'FFF', 'o..', '...', '...', ['xxx', ens('joga', ['b'], 'CHINELADA NAS CAIXAS!')], '...', '.o.', 'P1x', '..o', '...', ['C C^ C', pensa('CATRACAS? É A FAMÍLIA DO CHEFE!')], '...', ['Q..', radio('bia', 'Carrinho de correspondência, sem *freio*! *DESVIA!*', 'susto', 'carro', 166)], '.T.', '...', 'T.T', '.o.', ['...', radio('bia', 'Um *grampeador-jacaré*! Esse morde.', 'susto')], 'G..', '..o', '.GP', 'o..', 'FFF', '...', 'C C^ C', '...', '>..', 'O..', '...', '...', '...'],
      monta(q) { const r = U.rng(7); for (let z = q.z0 + 1410, k = 0; z < q.z1 - 700; z += 128 * (4 + r.int(5)), k++) cria('povo', z, (k & 1 ? -1 : 1) * 107, { n: (k * 5 + 1) % 6, modo: 'susto', fala: k % 2 ? 0 : 1 + (k >> 1) }); } },
    { nome: 'ESCRITÓRIO ABERTO', tema: 'esc', v: [7.4, 8.4], h: [585, 589], passo: 270, pista: [[14], [18, 50], [12], [20, -60], [10], [16, 0, -80], [12, 36], [14], [16, 0, 80], [16, -44]],
      mapa: ['...', '.o.', ['K..', radio('bia', 'Cadeiras soltas! Alguém tirou o *freio de mão* do RH.', 'susto')], '..o', '..K', '...', '...', 'X.X', '.o.', '.K.', 'o..', 'R..', '.R.', '..R', '...', 'R R^ R', '...', '...', '...', 'J..', '..o', '...', '>..', 'o..', 'o.P', '.P.', '...', ['...', tvFala('Fechem as portas corta-fogo! Esse funcionário está *pegando fogo*!', 184)], '...', 'DDD', '...', '...', 'K.K', '.o.', 'DDD', '...', ['..o', Object.assign(() => ui.radio('bia', 'Psst... a *porta da direita* é a sala de jogos da diretoria. Eu não falei nada.', { emo: 'malandro', id: 'f3-jogos', t: 215 }), { ant: 1800 })], '..o', '..o', '..o', 'W..', '.W.', 'P.P', '.K.', 'R.R', '.G.', 'o..', 'X P^ X', '...', 'KoK', '..J', '...', 'RRR', '...', '..o', '...', 'Q..', '.T.', 'o..', 'DDD', '...', 'WWW', '...', 'G.G', '.o.', 'x.x', '.K.', 'R R^ R', '...', 'FFF', '...', '>>>', '.o.', '...', '...'],
      monta(q) { cria('ponto', q.z0 + 90, 104); for (let i = 0; i < 92; i++) { const l = (i >> 1) & 1 ? 1 : -1, z = q.z0 + 160 + i * ((q.z1 - q.z0 - 400) / 92); if (i & 1) cria('gente', z, l * (178 + ((i * 37) % 60)), { n: (i * 5) % 6, lado: l }); else cria('mesa', z, l * (196 + ((i * 29) % 70)), { lado: l, q: (i * 7) % 5 }); } S.atalho = { z: q.z0 + 40 * 270, z1: q.z0 + 57 * 270 }; cria('portaLat', S.atalho.z, 128, { upd: portaAtalho }); cria('muro', q.z1 - 1, 0, { A: [352, 192], B: [128, 172], txt: 'ARQUIVO MORTO', por: ['pil3', 'vig3'] }); } },
    { nome: 'ARQUIVO MORTO', tema: 'arq', v: [6.8, 7.6], h: [589, 592], passo: 250, pista: [[22], [16, 44], [10], [14, 0, -110], [16, -50], [12], [14, 0, -110], [14, 40], [12]], sobra: 1500,
      mapa: ['...', '...', '...', '...', '...', '...', '...', '...', '...', '...', '.o.', '.P.', 'o..', 'P.P', '.o.', '...', 'X X^ X', '...', 'FFF', '..o', 'PP.', '..o', '.XX', 'o..', '...', 'EEE', '...', 'Q..', 'x.P', '.o.', 'FFF', '...', 'E E^ E', '...', '.x.', 'o..', 'P.P', '.o.', 'FFF', '...', 'xx.', '..o', '...', 'XXX', '...', 'FFF', '.o.', 'P.x', '...', '...', 'E E^ E', '...', '.o.', '...', '...', '...'],
      monta(q) { cria('ponto', q.z0 + 90, 104); S.fimBola = q.z1 - 1240; cria('porta', S.fimBola, 0, { final: 1 }); }, entra: chegaArquivo },
    { nome: 'PASSARELA DE VIDRO', tema: 'ponte', v: [8.2, 9.2], h: [592, 595], passo: 300, pista: [[20], [18, 46], [12], [18, -52], [10], [16, 0, 100], [12], [16, 0, -100], [18, 40]],
      mapa: ['...', '.o.', '.o.', ['#..', radio('bia', 'Passarela de vidro, *27 andares* de altura. Não olha pra baixo!', 'fala', 'vidro', 160)], '..o', '#.#', '.o.', '...', ['# #^ #', () => radio('kinhu', 'Por que você *FALOU* isso?!', 'grito')()], '...', 'o..', '##.', '..o', 'B..', '.B.', '..B', '...', '...', ['...', vem(1)], '...', '..#', 'o.#', '.o.', '# #^ #', '...', '.#.', 'o.o', ['X#X', tvFala('A manutenção da passarela foi *cortada*. Literalmente.')], '...', 'BBB', '...', '#o#', '...', ['...', vem(-1)], '...', '#..', '#.o', '...', '###', '...', 'Q..', '.##', 'o..', '...', '.B#', '#o.', '...', '..o', '. . 3#', '...', '# #^ #', '..o', '##.', '...', 'B.B', '.#.', '...', '###', '.o.', '...', '...'],
      monta(q) { cria('ponto', q.z0 + 90, 88); cria('fachada', q.z1 - 1, 0); } },
    { nome: 'CENTRAL DE IMPRESSÃO', tema: 'graf', v: [8.6, 8.8], h: [595, 598], passo: 300, pista: [[24], [12, 30], [10]], mapa: ['...', '.o.', '...', 'Q..', '...', '...', '...', '...'], sobra: 3400, monta(q) { cria('ponto', q.z0 + 90, 124); }, entra: chegaChefe },
    { nome: 'HALL DO PONTO', tema: 'fim', v: [9.8, 11.2], h: [599, 599], passo: 340, pista: [[20], [14, 34], [10], [14, -34], [10]], sobra: 2300,
      mapa: ['...', '.o.', '...', '...', 'P.P', ['.o.', tvFala('Faltam *DEZ SEGUNDOS*! Fechem o portão!', 170)], 'C C^ C', '...', 'o.x', 'oX.', '...', 'FFF', '.o.', 'C C^ C', '...', '.T.', 'o.o', '...', 'FFF', '...', '>>>', '.o.', 'PPP', '...', '.o.', '...'],
      monta(q) { cria('ponto', q.z0 + 90, 110); if (S.tr.length) cria('muro', q.z0 - 1, 0, { A: [160, 200], B: [128, 176], txt: 'RELÓGIO DE PONTO', tex: 'fecha2', por: ['pil6', 'vig6'] }); S.zPortao = q.z1 - 1500; S.zRel = q.z1 - 150; { const r = U.rng(11); for (let z = q.z0 + 700, k = 0; z < S.zRel - 90; z += 64 + r.int(3) * 64, k++) if (Math.abs(z - S.zPortao) > 150) for (const l of k % 3 === 2 ? [-1, 1] : [k & 1 ? -1 : 1]) cria('povo', z + r.int(40), l * (117 + r.int(8)), { n: (k * 5 + (l > 0 ? 3 : 0)) % 6, modo: 'torce', fala: k % 5 === 1 ? 1 + ((k / 5) | 0) : 0 }); } cria('portao', S.zPortao, 0); cria('relogio', S.zRel, 0); }, entra() { KA.audio.play('fase3'); KA.audio.tempo(1.25); S.prazo = 1; } },
  ];
  function rajada(d) { S.vento = { d, t: 0, av: G.by(84, 66, 50) }; sfx('wind'); dica('vento' + d, [d > 0 ? '◄' : '►'], 'SEGURE CONTRA O VENTO!', () => !S.vento, 170); }

  // abertura: Kinhu vem de frente, a câmera dá a volta e entrega o controle
  function abertura() {
    const c = S.cam; c.solta = true; c.ang = Math.PI; S.trava = true; S.auto = {}; S.v = 6; const fala = (t, x, y, s, c) => { if (S.t < 200) fx.text(x, y, s, c, { life: t }); };
    S.rot = KA.co(function* () { yield 14; fala(66, W / 2, 74, 'SEGURA, FAROFA!', '#ffd9a0'); yield 32; sfx('bark'); fala(60, W / 2 + 46, 112, 'AU!', '#ffe08a'); yield* KA.tween(72, t => { c.ang = Math.PI * (1 - t); }, 'inOut'); c.ang = 0; c.solta = false; S.trava = false; S.auto = null; sfx('go'); ui.banner('CORRE!', { kind: 'zoom', h: 34, t: 56, y: 84, sfx: null }); yield 58; radio('bia', 'O relógio de ponto fica no fim do corredor. É o corredor *mais comprido do mundo*!', 'grito', 'inicio')(); });
  }
  // entrada de cada trecho: faixa com o nome, checkpoint
  function entra(q) {
    S.ta = q; S.n = q.n; if (q.n > 1) { ui.banner(q.t.nome, { kind: 'slide', h: 18, t: 76, y: 84, sfx: null }); }
    if (q.n > 1 && !(S.cp && S.cp.t === q.n)) { G.checkpoint({ t: q.n }); } if (q.t.entra) q.t.entra(q);
  }
  // atalho: porta aberta na parede direita
  function portaAtalho(o, rel) {
    if (rel > 0 && rel < 1500 && S.K.f === 1 && rel < 700) dica('atalho', ['►'], 'ENTRAR NO ATALHO', () => o.foi, 90); if (o.foi || rel > 40 || rel < -70 || S.trava) return; if (S.K.f === 1 && !S.K.cai && I.down('right')) { o.foi = 1; sfx('door'); sfx('whoosh'); S.branco = 1; abreAtalho(); }
  }
  function abreAtalho() {
    const a = S.atalho, T = F3.tema('jogos'), i0 = Math.floor(S.z / SEG) + 1, i1 = Math.floor(a.z1 / SEG); S.noAtalho = { i0: Math.floor((S.z - 400) / SEG), i1 }; const r = S.rp; for (let i = S.noAtalho.i0; i < i1; i++) { const A = S.P.anel[i]; A.t = T; A.portal = 0; if (!(i & 1)) { S.me = r.int(3); S.md = r.int(3); } A.e = S.me; A.d = S.md; }
    const z1 = a.z1, fora = o => o.z > S.z - 500 && o.z < z1; S.at = S.at.filter(o => !fora(o)); for (let k = S.io; k < S.objs.length; k++) if (fora(S.objs[k])) S.objs[k].fim = true; S.objs = S.objs.filter((o, k) => k < S.io || !o.fim);
    const M = ['.o.', 'o.o', '.o.', 'ooo', '.2.', 'ooo', 'o.o', '.U.', '.o.', 'o..', '..o']; const n0 = S.objs.length; S.nVale = 2500; let z = S.z + 420; for (const l of M) { linha(l, z, 260); z += 260; } S.objs.splice(n0).forEach(o => S.at.push(o)); S.at.push(novo('muro', a.z1 - 1, 0, { A: [128, 160], B: [112, 132], txt: 'VOLTE AO TRABALHO', tex: 'fecha3' })); radio('kinhu', 'Então é *AQUI* que fica o orçamento do ar-condicionado!', 'susto')();
  }

  // trecho 3: o arquivo desaba e a câmera vira
  function chegaArquivo(q) {
    const falou = ui.seen.has('f3-arquivo'); S.trava = true; S.auto = {}; S.K.f = 0; S.vMax = 7;
    S.rot = KA.co(function* () {
      yield falou ? 10 : 48; KA.audio.play('tensao'); S.vMax = 3; yield falou ? 10 : 30;
      ui.say([['bia', 'susto', 'Kinhu... essa é a sala do *ARQUIVO MORTO*. Pisa leve.'], ['kinhu', 'pensa', 'Por que o chão tá tremendo?', { shake: 3, sfx: 'hole' }], ['bia', 'triste', 'Lembra dos relatórios que você *não entregou* em três anos?'], ['kinhu', 'susto', 'Eles... *GUARDARAM*?'], ['bia', 'grito', 'Eles *EMPILHARAM!* CORRE!', { shake: 6, sfx: 'roar' }]].map(l => Object.assign({ who: l[0], emo: l[1], text: l[2] }, l[3])), { id: 'f3-arquivo', top: true }); yield 1;
      S.vMax = null; KA.audio.play('fase3'); F3.montaBola(); S.bola = { t: 0, d: 620, alvo: 214, r: 112, giro: 0, x: 0, y: 0, susto: 0, grito: 0, nf: 0 }; S.som = KA.audio.loop('flood', { vol: 0.5, rate: 0.7 }); fx.shake(5, 40); S.cam.solta = true; S.K.grito = 30; const D0 = S.cam.D;
      yield* KA.tween(64, t => { S.cam.ang = Math.PI * t; S.cam.D = S.cam.f = U.lerp(D0, 320, t); }, 'inOut'); S.cam.ang = Math.PI; S.trava = false; S.auto = null; ui.banner('CORRE!', { kind: 'zoom', h: 34, t: 60, y: 70 }); yield 62; dica('bola', ['◄', '►'], 'FUJA! OLHE OS AVISOS NO CHÃO', () => false, 230);
      // a bola entala nas estantes e fica para trás: sem isso ela taparia a tela inteira quando a câmera desse a volta
      yield () => S.fimBola - S.z < 980; S.trava = true; S.auto = {}; S.K.f = 0; S.bola.alvo = 660; sfx('land'); fx.shake(6, 18); fx.text(W / 2, 84, 'ENTALOU!', '#ffe070'); yield 10; radio('bia', 'A porta! *ESCORREGA POR BAIXO!*', 'grito', 'porta')(); yield* KA.tween(52, t => { S.cam.ang = Math.PI * (1 - t); S.cam.D = S.cam.f = U.lerp(320, 220, t); }, 'inOut'); S.cam.ang = 0; S.cam.solta = false; S.trava = false; S.auto = null; dica('porta', ['▼'], 'ESCORREGUE!', () => S.K.desl > 0, 90);
      // de costas outra vez, a ameaça continua em papéis que passam voando e no chão tremendo
      for (let i = 0; S.z <= S.fimBola + 60; i++) { if (i % 9 === 0) { papelada(S.z - 130, i & 1 ? 104 : -104, 40, 2, S.v + 5); fx.shake(2, 8); } yield 1; } yield 16; S.bola = null; if (S.som) S.som.stop(); sfx('bigexplode'); fx.shake(9, 40); fx.flash('#fff8e8', 14, 0.6); papelada(S.z + 40, 0, 40, 26, S.v + 5); G.score(2000); G.addStress(30); yield 40; radio('kinhu', 'Pronto. Relatório *entregue*.', 'malandro', 'entregue', 104)();
    });
  }
  // trecho 5: a impressora
  function chegaChefe(q) {
    S.rot = KA.co(function* () {
      yield () => S.z > q.z0 + 1500; S.trava = true; S.auto = {}; S.K.f = 0; KA.audio.play('tensao'); S.B = novoChefe(); const B = S.B; B.np = 0; B.d = 1100; B.ad = 330; B.kd = 0.035; yield 70; sfx('printer');
      ui.say([['sistema', 'normal', 'IMPRESSORA MULTIFUNCIONAL 9000. STATUS: *PRONTA*.'], ['kinhu', 'susto', 'Uma impressora que *FUNCIONA*?! Agora sim eu tô com medo.'], ['sistema', 'normal', 'FUNCIONÁRIO DETECTADO. TAREFA: *IMPRIMIR*. FRENTE E VERSO.']].map(l => ({ who: l[0], emo: l[1], text: l[2] })), { id: 'f3-chefe', top: true }); yield 1; KA.audio.play('chefe'); ui.banner('IMPRESSORA 9000', { kind: 'slam', sub: 'multifuncional: imprime, copia, escaneia e atropela', t: 90 }); sfx('roar'); yield 40; S.trava = false; S.auto = null; B.rot = KA.co(luta(B));
      yield () => !S.B; S.trava = false; S.auto = null; S.v = 9; G.score(5000); G.stats.kills++; S.zLivre = S.P.n * SEG; const n0 = S.at.length; for (let k = 0; k < 8; k++) solta('vale', S.z + 700 + k * 90, S0(k * 0.8) * LX, { h: 16 }); KA.audio.play('fase3'); const f = monta(6); S.proximo = f; yield 62; radio('kinhu', 'Já tentou *desligar e ligar* de novo?', 'malandro')(); });
  }

  // chegada: portão, relógio de ponto e PLIM
  function chegada() {
    if (!S.zPortao || S.chegou) return; const d = S.zPortao - S.z, tau = d / Math.max(4, S.v);
    if (d < 1500 && !S.avisoP) { S.avisoP = 1; radio('bia', 'KINHU, O PORTÃO! *ESCORREGA!*', 'grito')(); S.pulso = KA.audio.loop('heartbeat', { vol: 0.7 }); }
    S.abPortao = 40 + U.clamp01((d - 150) / 2600) * 130; if (d < 330 && d > 0) { S.lento = Math.max(0.38, S.lento - 0.05); dica('portao' + S.tent, ['▼'], 'ESCORREGUE!', () => S.K.desl > 0, 200); }
    if (d < 14 && d > -30 && !S.passou) { if (S.K.desl > 0 && S.K.h < 4) { S.passou = 1; S.chegou = 1; S.rot = KA.co(final()); } else { S.passou = 1; S.rot = KA.co(rebobina()); } }
  }
  function* rebobina() { // bateu no portão: volta a fita
    S.trava = true; S.auto = {}; S.lento = 1; S.vMax = 0; S.v = 0; fx.shake(8, 20); sfx('impact'); S.K.inv = 0; if (G.damage(1)) { derrota(); return; } yield 30; sfx('rewind'); S.vhs = 1; const z0 = S.z; S.tent++; yield* KA.tween(56, t => { S.z = z0 - 1500 * t; S.K.passo -= 14; S.K.h = 0; S.K.ar = false; }, 'inOut'); S.vhs = 0; S.vMax = null; S.v = 9; S.K.inv = 60; S.passou = 0; S.trava = false; S.auto = null; if (S.tent === 1) radio('kinhu', 'Não valeu! Eu tava *aquecendo*!', 'bravo')();
  }
  function* final() {
    const K = S.K; S.trava = true; S.auto = {}; K.desl = 60; if (S.pulso) S.pulso.stop(); KA.audio.stop(0.2); K.f = 0; sfx('whoosh', { rate: 0.6 }); while (S.z < S.zPortao + S.cam.D + 22) { S.lento = U.approach(S.lento, S.z > S.zPortao + 90 ? 0.8 : 0.4, 0.02); K.desl = 30; yield 1; } S.lento = 1; sfx('impact'); fx.shake(8, 22); S.fechou = 1; radio('bia', 'PASSOU! Agora *BATE ESSE PONTO*!', 'feliz', 'passou')(); S.vMax = 7; yield () => S.z > S.zRel - 620; S.vMax = 4.4; yield () => S.z > S.zRel - 260; S.vMax = 0; K.parado = 1; S.v = 0; const c = S.cam; c.solta = true; const D0 = c.D, h0 = c.h; yield* KA.tween(30, t => { c.D = c.f = U.lerp(D0, 200, t); c.h = U.lerp(h0, 96, t); c.hor = U.lerp(66, 84, t); }); yield 14; sfx('jump'); K.ar = true; K.vh = 5; K.soca = 1; const z0 = S.z; yield* KA.tween(20, t => { S.z = U.lerp(z0, S.zRel - 66, t); }, 'lin'); sfx('stamp'); fx.hitstop(10); fx.shake(5, 16); yield 1; S.bateu = 1; sfx('checkpoint'); sfx('bell'); fx.flash('#fff6d0', 24, 0.8); KA.audio.play('vitoria'); fx.confetti(90, { spread: 90 }); const [x, y] = naTela(S.zRel, 0, 100); fx.ring(x, y, 150, '#ffe49a', 30); ui.banner('09:59:59', { kind: 'slam', h: 40, t: 130, sub: 'PONTO BATIDO!', y: 92 }); K.soca = 0; K.feliz = 1; yield 130;
    ui.say([['sistema', 'normal', 'PONTO REGISTRADO: *09:59:59*. BOM DIA, FUNCIONÁRIO.'], ['catraca', 'bravo', 'POR... UM... *SEGUNDO*!', { shake: 5, sfx: 'roar' }], ['kinhu', 'feliz', 'Sobrou um segundo inteiro. Dá até pra tomar um *café*!'], ['farofa', 'feliz', 'Au!', { sfx: 'bark' }], ['catraca', 'susto', 'Essa mochila... *LATIU*?'], ['kinhu', 'malandro', 'É o *zíper*.']].map(l => Object.assign({ who: l[0], emo: l[1], text: l[2] }, l[3])), { id: 'f3-fim' }); yield 1; G.phaseClear(); yield 9999;
  }

  /* =======================================================
     8. DESENHO
     ======================================================= */
  function sombra(g, z, x, w, a = 0.4) { const q = tela(z, x, 0.5); if (q && q.s < 4) g.oval(q.x, q.y, w * q.s, Math.max(1, w * q.s * 0.3), '#140a20', { alpha: a * (1 - nevoa(z, q.d)[1]) }); }
  // opções de desenho de um sprite: neblina, piscada de golpe e sumiço perto da câmera
  function opcoes(o, z, d) { const n = nevoa(z, d), p = {}; if (o && o.pisca > 0 && (o.pisca >> 1) & 1) p.tint = ['#ffffff', 0.75]; else if (n[1] > 0.02) p.tint = n; const inv = Math.cos(S.cam.ang) < 0, k = U.clamp01((d - (inv ? 14 : 44)) / (inv ? 40 : 90)); if (k < 1) p.alpha = k; if (o && o.lado < 0 && (o.T.vira || o.T.atras)) p.flip = true; return p; }
  function desObj(g, o) {
    const T = o.T; if (T.des) { T.des(g, o); return; }
    const alto = (o.h || T.h || 0) + (T.item ? S0(S.t * 0.1 + o.id) * 3 : 0), q = tela(o.z, o.x, alto); if (!q || q.s > 6) return;
    sombra(g, o.z, o.x, T.item ? 9 : Math.min(30, T.w * 1.1), T.item ? 0.25 : 0.4); F3.spr(g, T.bmp(o), q.x, q.y, q.s * (T.esc || 1), opcoes(o, o.z, q.d));
  }
  function desPilha(g, o) { sombra(g, o.z, o.x, 26); for (let k = 0; k < 2; k++) { const q = tela(o.z, o.x + (k ? 3 : 0), k * 37); if (!q || q.s > 6) return; F3.spr(g, get('caixa'), q.x, q.y, q.s * (k ? 0.94 : 1), opcoes(o, o.z, q.d)); if (k && o.fig !== undefined) F3.spr(g, KA.icon('fig'), q.x - 4 * q.s, q.y - 26 * q.s, q.s * 1.1, opcoes(o, o.z, q.d)); } }
  // folha de porta que desce: mostra a parte de baixo da textura
  function folhaPorta(tex, z, hw, ab, alt) { if (ab >= alt) return; const T = F3.TX(tex, { parede: true }), k = T.h / Math.max(T.h, alt); F3.paredao(S.P, T, z, -hw, hw, ab, Math.min(alt, ab + T.h / k), { v0: Math.max(0, T.h - (alt - ab) * k) }); }
  function postes(z, hw, alt, tex) { const T = F3.TX(tex, { parede: true }); for (const s of [-1, 1]) F3.paredao(S.P, T, z - 3, s > 0 ? hw - 8 : -hw - 10, s > 0 ? hw + 10 : -hw + 8, 0, alt); }
  function desPorta(g, o) {
    const ab = o.ab === undefined ? 166 : o.ab, t = S.P.anel[Math.floor(o.z / SEG)].t, alt = Math.min(t.alt, 192), hw = t.nome === 'esc' ? 134 : 128; folhaPorta('corta', o.z, hw, ab, alt); postes(o.z, hw, alt, 'pil2');
    const liga = o.som && (S.t >> 3) & 1; for (const s of [-1, 1]) { const q = tela(o.z - 6, s * (hw - 14), alt - 18); if (q) { if (liga) g.disc(q.x, q.y, 20 * q.s, '#ff5030', { alpha: 0.35 }); g.disc(q.x, q.y, 7 * q.s, liga ? '#ffd0a0' : '#c02030'); } }
  }
  // cópia: recorte de papel que balança enquanto corre
  function desCopia(g, o) {
    const q = tela(o.z, o.x, 0); if (!q || q.s > 6) return; sombra(g, o.z, o.x, 20, 0.4); const p = opcoes(o, o.z, q.d); p.sx = 0.86 + 0.14 * S0(o.t * 0.22 + o.id); p.rot = 0.07 * S0(o.t * 0.31); F3.spr(g, get('copia')[Math.floor(o.t / 4) & 3], q.x, q.y - Math.abs(S0(o.t * 0.2)) * 5 * q.s, q.s, p);
  }
  function updScan(o) { o.vz = S.v - 8.5; const d = o.z - S.z; if (d < 0 && !o.bip) { o.bip = 1; S.K.scan = 22; sfx('radar'); aviso2('BIP!', '#8affb0'); } if (d < -150) o.fim = true; }
  function desScan(g, o) { const T = F3.TX('raio', { vidro: true }); F3.decal(S.P, T, o.z - 26, o.z + 26, -150, 150, { h: 1 }); F3.paredao(S.P, F3.TX('luzScan', { vidro: true }), o.z, -150, 150, 0, 128); }
  // colegas encostados na parede: levam susto na recepção e fazem torcida na reta final
  const GRITOS = { torce: ['VAI, KINHU!', 'CORRE!', 'FALTA POUCO!', 'EU ACREDITO!', 'BATE O PONTO!', 'É AGORA!'], susto: ['EITA!', 'MEU CAFÉ!', 'BOM DIA?', 'QUEM É ESSE?', 'UAU, PERNAS!', 'É O DO VÍDEO!'] };
  function desPovo(g, o) {
    const d = o.z - S.z; if (d > 1900) return; const q = tela(o.z, o.x, 0); if (!q || q.s > 3.4) return; const vivo = o.modo === 'torce' || d < 420, A = F3.gente('col' + o.n, KA.look.colega(o.n), { anims: F3.anims2 }), b = vivo ? A.at('susto', S.t + o.id * 7, 0) : A.get('idle', 0, 0);
    if (!o.disse && d < 560 && d > 200 && o.fala) { o.disse = 1; const L = GRITOS[o.modo]; fx.text(U.clamp(q.x, 50, W - 50), Math.max(56, q.y - 74 * q.s), L[o.fala % L.length], o.modo === 'torce' ? '#ffe49a' : '#ffffff', { life: 46 }); }
    sombra(g, o.z, o.x, 15, 0.35); F3.spr(g, b, q.x, q.y - (vivo ? Math.abs(S0(S.t * 0.2 + o.id * 1.3)) * 7 * q.s : 0), q.s, opcoes(null, o.z, q.d));
  }
  function desLencol(g, o) {
    // depois que a folha alta passa do Kinhu ela sobe, para não tapar a tela inteira
    const T = F3.TX(o.alto ? 'lencol' : 'lencolB', { parede: true }), y = S0(o.t * 0.4) * 2 + (o.alto ? Math.max(0, S.z - 16 - o.z) * 1.5 : 0), q = tela(o.z, 0, 0.5); if (q) g.oval(q.x, q.y, 150 * q.s, 5 * q.s, '#140a20', { alpha: 0.35 }); F3.paredao(S.P, T, o.z, -150, 150, o.h0 + y, o.h1 + y);
    const p = o.z - S.z > 60 && tela(o.z, 0, o.h1 + 26); if (p && p.s < 2) F3.spr(g, get('avisos')[o.alto ? 'desliza' : 'pula'], p.x, Math.max(58, p.y), Math.max(0.6, 0.9 * p.s) + 0.08 * S0(S.t * 0.4));
  }
  function desTv(g, o) { const alt = S.P.anel[Math.floor(o.z / SEG)].t.alt, q = tela(o.z, o.x, alt - 92); if (!q || q.s > 5) return; F3.spr(g, get('tv')[o.ok ? 1 + ((S.t >> 3) & 1) : 0], q.x, q.y, q.s, opcoes(null, o.z, q.d)); }
  function desPonto(g, o) { const q = tela(o.z, o.x, 0); if (!q || q.s > 5) return; sombra(g, o.z, o.x, 16); F3.spr(g, KA.item.get(S.z > o.z - 200 ? 'pontoOk' : 'ponto', S.t), q.x, q.y, q.s * 1.5, opcoes(null, o.z, q.d)); }
  const placas = new Map(), placaTxt = s => { let b = placas.get(s); if (!b) { const w = KA.font.width(s) * 2 + 24; b = new KA.Bmp(w, 30, w / 2, 30); F3.plaquinha(b, w / 2, 3, [s], { sc: 2, f: '#8a1624', b: '#fff4d8', w: w - 4 }); placas.set(s, b); } return b; };   // letra dobrada, desenhada na metade da escala
  function desMuro(g, o) {
    const [A0, A1] = o.A, [B0, B1] = o.B, T = F3.TX(o.tex || 'fecha'), p = (a, b, y0, y1) => { if (b - a > 0.5 && y1 - y0 > 0.5) F3.paredao(S.P, T, o.z, a, b, y0, y1, { u0: a + 1024, u1: b + 1024, v0: A1 - y1, v1: A1 - y0 }); };
    p(-A0, -B0, 0, A1); p(B0, A0, 0, A1); p(-B0, B0, B1, A1); if (o.por) { postes(o.z, B0 + 4, B1, o.por[0]); const V = F3.TX(o.por[1], { parede: true }); F3.paredao(S.P, V, o.z - 3, -B0 - 12, B0 + 12, B1 - 8, B1 + 12); }
    if (o.txt) { const q = tela(o.z - 5, 0, B1 - 6); if (q && q.d > 60) F3.spr(g, placaTxt(o.txt), q.x, q.y, q.s * Math.min(0.95, (B0 * 2 + 30) / placaTxt(o.txt).w), opcoes(null, o.z, q.d)); }
  }
  function desFachada(g, o) { const T = F3.TX('predio'), p = (a, b, y0, y1) => F3.paredao(S.P, T, o.z, a, b, y0, y1, { u0: a + 2048, u1: b + 2048, v0: 1024 - y1, v1: 1024 - y0 }); p(-1100, -128, -700, 700); p(128, 1100, -700, 700); p(-128, 128, 172, 700); const q = tela(o.z - 2, 0, 176); if (q) F3.spr(g, placaTxt('CENTRAL DE IMPRESSÃO'), q.x, q.y, q.s * 0.95,opcoes(null, o.z, q.d)); }
  // beira do buraco: faixa zebrada e vidro trincado
  function desBeira(g, o) {
    const z = o.z + 18; F3.decal(S.P, F3.TX('racha', { vidro: true }), z - 63, z, o.x - 36, o.x + 36); F3.decal(S.P, F3.TX('faixa7'), z - 26, z, o.x - 36, o.x + 36, { h: 0.8 });
    // dois cones com lâmpada por buraco: é o que se enxerga de longe
    for (const s of [-1, 1]) { const q = tela(z - 13, o.x + s * 28, 0); if (!q || q.s > 4) continue; F3.spr(g, get('cone'), q.x, q.y, q.s * 1.1, opcoes(null, z, q.d)); g.disc(q.x, q.y - 29 * q.s, Math.max(1.5, (5 + 2 * S0(S.t * 0.12 + s)) * q.s), '#ffe070', { alpha: 0.5 }); }
  }
  function desMesa(g, o) { if (o.z - S.z > 2300) return; const q = tela(o.z, o.x, 0); if (!q || q.s > 4) return; F3.spr(g, get('mesas')[o.q === 4 ? 2 : o.lado > 0 ? 1 : 0], q.x, q.y, q.s, opcoes(null, o.z, q.d)); }
  function desPortaLat(g, o) { const T = F3.TX('fecha3'); F3.paredao(S.P, T, o.z, 128, 250, 0, 176, { u0: 0, u1: 122, v0: 0, v1: 176 }); F3.lateral(S.P, F3.TX('vao', { parede: true }), o.z, o.z + 128, o.x, 0, 160); F3.lateral(S.P, T, o.z, o.z + 128, o.x, 160, 176, { u1: 128 });
    { const q = tela(o.z - 3, 189, 84); if (q && q.d > 40) F3.spr(g, get('jogos'), q.x, q.y, q.s, opcoes(null, o.z, q.d)); } for (const d of [-700, -360]) { const q = tela(o.z + d, 152, 62); if (q && q.d > 50) F3.spr(g, get('seta'), q.x, q.y, q.s * (1 + 0.06 * S0(S.t * 0.2)), opcoes(null, o.z + d, q.d)); } }
  function desGente(g, o) { const d = o.z - S.z; if (d > 2100) return; const q = tela(o.z, o.x, 0); if (!q || q.s > 4) return; const susto = d < 520, b = F3.gente('col' + o.n, KA.look.colega(o.n), { anims: F3.anims2 }).at(susto ? 'susto' : 'trampo', S.t + o.id * 9, susto ? 0 : 300); F3.spr(g, b, q.x, q.y - (susto ? Math.abs(S0(S.t * 0.25 + o.id)) * 5 * q.s : 0), q.s, opcoes(o, o.z, q.d)); }
  function desPortao(g, o) { const ab = S.fechou ? Math.max(0, S.quedaP = (S.quedaP === undefined ? S.abPortao : S.quedaP) - 5) : S.abPortao === undefined ? 180 : S.abPortao; folhaPorta('portao', o.z, 144, ab, 192); postes(o.z, 140, 192, 'pil6'); }
  function desRelogio(g, o) {
    const T = F3.TX('m6b', { parede: true }); for (const a of [-1, 0]) F3.paredao(S.P, T, o.z + 40, a * 144, a * 144 + 144, 0, 192, { u0: 0, u1: 128 }); const q = tela(o.z, 0, 0); if (!q || q.s > 6) return; sombra(g, o.z, 0, 62, 0.5); if (S.bateu) g.disc(q.x, q.y - 90 * q.s, 120 * q.s, '#fff0a0', { alpha: 0.18 + 0.06 * S0(S.t * 0.2) });
    F3.spr(g, get('relogio')[S.bateu ? 1 : 0], q.x, q.y, q.s * 1.35, opcoes(null, o.z, q.d));
  }
  function desKinhu(g) {
    const K = S.K; if (K.some) return; const q = tela(S.z, K.x, K.h); if (!q) return; const A = F3.ator(), y = U.clamp(Math.round((180 - S.cam.ang / U.DEG) / 30) * 30, 0, 180), frente = y === 0, lado = y !== 0 && y !== 180; let nome = 'corre', t = U.mod(K.passo / 168, 1), yy = y; ui.heroi = { x: q.x + 12, y: (K.cai === 2 ? q.y : q.y + K.h * q.s) - 4, q: ui.q };
    if (lado) t = Math.floor(t * 2) / 2; else if (K.fim === 2) { nome = 'caido'; t = ((S.t >> 4) & 1) / 2; } else if (K.fim) { nome = 'tropeca'; t = 0.25; } else if (K.feliz) { nome = 'comemora'; t = (S.t % 32) / 32; } else if (K.soca) { nome = 'joga'; t = Math.min(0.99, K.h / 40); } else if (K.cai) { nome = 'cai'; t = ((S.t >> 3) & 1) / 2; }
    else if (K.trop > 0) { nome = 'tropeca'; t = (S.t % 20) / 20; } else if (K.desl > 0) { nome = 'desliza'; t = ((S.t >> 2) & 1) / 2; } else if (K.ar) { nome = frente ? 'pulaF' : 'pula'; t = 0; } else if (K.grito > 0) { nome = 'grita'; t = ((S.t >> 2) & 1) / 2; } else if (K.joga > 0) { nome = 'joga'; t = (13 - K.joga) / 13.01; } else if (S.v < 0.6) { nome = 'parado'; t = (S.t % 40) / 40; }
    else if (frente) { if ((S.t >> 5) % 6 === 2) { nome = 'espia'; t = Math.floor(t * 4) / 4; } else nome = 'foge'; } else if (Math.abs(K.vira) > 2) { yy = 180 - 25 * Math.sign(K.vira); t = Math.floor(t * 4) / 4; }
    if (!furado(S.z, K.x)) sombra(g, S.z, K.x, 25 * (1 - U.clamp01(K.h / 260)), 0.5); const o = {}, pis = K.inv > 0 && !K.fim && !K.cai && (S.t >> 2) & 1; if (pis) o.alpha = 0.45; if (K.h < -8 && K.cai === 1) o.alpha = U.clamp01(1 + K.h / 190); if (K.scan > 0) o.tint = ['#60ffa0', 0.6 * K.scan / 22];
    const b = A.get(nome, t, yy); if (S.turbo > 0 && !lado) for (let k = 3; k > 0; k--) g.sprEx(b, q.x - K.vira * k, q.y + k * 7, { s: q.s * (1 + k * 0.06), mono: k & 1 ? '#ffb030' : '#ff6a20', alpha: 0.24 });
    F3.spr(g, b, q.x, q.y, q.s, pis || o.tint || o.alpha !== undefined ? o : null); if (K.cai === 2) for (const s of [-1, 1]) { const p = tela(S.z, K.x + s * 19, K.h + 66); if (p) F3.spr(g, get('pombo')[(S.t >> 2) & 3], p.x, p.y, p.s * 0.9, { flip: s < 0 }); }
  }
  function desTiro(g, t) { const q = tela(t.z, t.x, t.h); if (!q || q.s > 6) return; sombra(g, t.z, t.x, 9, 0.3); F3.spr(g, KA.item.get('chinelo', 0), q.x, q.y, q.s * 1.5, { rot: t.t * 0.5 }); }
  const tami = B => 1.5 - 0.38 * B.tampa;   // ao abrir a tampa ela se agacha: assim a tampa em pé cabe embaixo do teto
  // o botão que resolve cada aviso
  function botao(g, tipo, x, y) { const t = tipo === 'pula' ? I.label('a') : tipo === 'desliza' ? '▼' : '◄►'; ui.key(g, t, Math.round(x - KA.font.width(t) / 2 - 4), Math.round(y), true); }
  // visor da impressora e placa de aviso: por cima das paredes, por trás do Kinhu
  function visorChefe(g) {
    const B = S.B; if (!B || B.some) return; const q = tela(S.z + B.d, B.x, B.h); if (!q || q.d < 190) return; const k = q.s * tami(B), s = B.msg, w = KA.font.width(s) + 10, x = U.clamp(q.x, w / 2 + 4, W - w / 2 - 4), y = U.clamp(q.y - 12 * k - 5, 44, 150);
    // com folha no caminho, quem fala é o aviso preso nela
    if (s && q.d < 1400 && !S.at.some(o => o.tp === 'lencol' && o.z > S.z)) { g.rect(x - w / 2, y - 3, w, 14, '#0a0a18'); g.rect(x - w / 2 + 1, y - 2, w - 2, 12, '#063a2a'); g.text(s, x, y, '#50ff9a', { align: 'center', shadow: null }); }
    if (B.alerta) { const l = q.x > W / 2 + 40 ? -1 : 1, ax = U.clamp(q.x + l * (74 * k + 22), 30, W - 30), ay = Math.max(66, q.y - 76 * k); F3.spr(g, get('avisos')[B.alerta], ax, ay, 1.2 + 0.14 * S0(S.t * 0.4)); botao(g, B.alerta, ax, ay + 29); }
  }
  function desChefe(g) {
    const B = S.B; if (!B || B.some) return; const z = S.z + B.d, tr = B.dor > 0 ? S0(S.t * 2.2) * 3 : 0, q = tela(z, B.x + tr, B.h + S0(B.t * 0.07) * 4); if (!q || q.s > 7) return; const L = get('imp'), v = B.ax - B.x, k = q.s * tami(B), b =B.dor > 0 ? L.dor : B.tampa > 0.5 ? L.tampa : B.boca > 0.5 ? L.boca : Math.abs(v) > 26 ? get('impV')[v > 0 ? 1 : 0] : L.normal, o = opcoes(null, z, q.d);
    if (B.dor > 10 && B.dor < 900) o.tint = ['#ffffff', 0.7 * U.clamp01((B.dor - 10) / 9)]; if (B.giro) o.rot = B.giro; sombra(g, z, B.x, 96, 0.5); const fo = U.clamp01((B.h - 6) / 24); if (fo > 0.1) for (const s of [-1, 1]) F3.spr(g, get('fogo')[(S.t >> 2) % 3], q.x + s * 44 * k, q.y - 4 * k, k * 1.1 * fo, { alpha: 0.9 }); F3.spr(g, b, q.x, q.y, k, o);
    if (B.tampa > 0.5 && B.abre && B.dor <= 0) { g.oval(q.x, q.y - 92 * k, 58 * k, 12 * k, '#b0ffc8', { alpha: (S.t >> 3) & 1 ? 0.5 : 0.2 }); const r = 26 + 5 * S0(S.t * 0.25); g.ring(q.x, q.y - 90 * k, r, 3, '#fff6a0', 0.9); for (let i = 0; i < 4; i++) { const a = i * 1.571 + S.t * 0.05; g.line(q.x + Math.cos(a) * (r - 7), q.y - 90 * k + S0(a) * (r - 7), q.x + Math.cos(a) * (r + 6), q.y - 90 * k + S0(a) * (r + 6), '#fff6a0'); } }
  }
  // céu, cidade lá embaixo e nuvens
  function ceu(g, ic) {
    const c = T3.cam, L = S.P.anel; g.gradV(0, H, ['#3a7eea', '#7cb8ff', '#cfeaff', '#eef8ff']); let p = false; for (let i = Math.max(0, ic - (Math.cos(S.cam.ang) < 0 ? 42 : 0)); i < Math.min(S.P.n, ic + 42); i += 2) if (L[i].t.nome === 'ponte') { p = true; break; }
    if (p) { g.mode7(get('cidade'), g.cam7({ x: c.x, y: -c.z, z: 1500, ang: c.yaw, hor: c.hor, f: c.f }), { scale: 7, fog: { c: '#cfe6fb', near: 5000, far: 26000, max: 1 } }); const N = get('nuvens'); for (let k = 0; k < 5; k++) { const x = U.mod(k * 171 - c.yaw * 300 - S.t * 0.12 * (1 + (k % 3) * 0.4), 640) - 128; F3.spr(g, N[k % 3], x, c.hor - 34 - (k * 37) % 30, 0.7 + (k % 3) * 0.22); } } if (p || S.n < 3) g.layer(get('horiz'), c.yaw * 220 + 900, c.hor - 60, {}); /* nos trechos sem janela ninguém vê o horizonte */
  }
  // onda do GRITO correndo pelo corredor
  function desOnda(g) { const w = S.onda; if (!w) return; for (let k = 0; k < 3; k++) { const q = tela(w.z - k * 70, 0, 74); if (q && q.d > 30) g.ring(q.x, q.y, Math.min(230, 118 * q.s), Math.max(1, (9 - k * 2) * q.s), k ? '#ffd890' : '#ffffff', 0.7 - k * 0.2); } }

  const BK = Array.from({ length: 96 }, () => []), KIN = { esp: g => { visorChefe(g); desKinhu(g); }, z: 0 }, BOL = { esp: desBola, z: 0 }, CHE = { esp: desChefe, z: 0 };
  function mundo(g) {
    const ic = posCam(), co = Math.cos(S.cam.ang), base = ic - 46; F3.tick = S.t; ceu(g, ic); for (const q of BK) q.length = 0;
    const poe = o => { let i = Math.floor(o.z / SEG); i = i > ic ? Math.max(ic, Math.floor((o.z - 16) / SEG)) : i < ic ? Math.min(ic, Math.floor((o.z + 16) / SEG)) : ic; const k = i - base; if (k >= 0 && k < 96) BK[k].push(o); };
    for (const o of S.at) if (!o.fim) poe(o); for (const t of S.tiros) { t.esp = null; poe(t); } KIN.z = S.z; poe(KIN); if (S.bola) { BOL.z = S.z - S.bola.d; poe(BOL); } if (S.B) { CHE.z = S.z + S.B.d; poe(CHE); }
    const vai = (i, meio) => { const L = BK[i - base]; if (!L || !L.length) return; if (!meio && L.length > 1) L.sort(i < ic ? (a, b) => (a.T && a.T.chao ? -1 : 0) - (b.T && b.T.chao ? -1 : 0) || a.z - b.z : (a, b) => (a.T && a.T.chao ? -1 : 0) - (b.T && b.T.chao ? -1 : 0) || b.z - a.z); for (const o of L) { if (!!(o.T && o.T.atras) !== meio) continue; if (o.esp) o.esp(g); else if (o.T) desObj(g, o); else desTiro(g, o); } };
    F3.corredor(g, S.P, { ic, frente: co > -0.2 ? 42 : 3, atras: co < 0.2 ? 42 : 0, meio: i => vai(i, true), sprites: i => { if (S.B && S.B.marcas.length) marcas(g, i); vai(i, false); } });
    desOnda(g); fx.draw3(g, p => tela(p.z, p.x, -p.y));
  }
  // faixas vermelhas: onde o ataque vai cair
  function marcas(g, i) {
    const B = S.B, a = i * SEG, z0 = Math.max(a, S.z - 90), z1 = Math.min(a + SEG, S.z + Math.min(B.d, 640)); if (z1 - z0 < 2) return;
    for (const m of B.marcas) if (m.t < 10 || (S.t >> 2) & 1 || m.t > m.dur * 0.6) F3.decal(S.P, F3.TX('mira', { vidro: true }), z0, z1, m.x - m.w, m.x + m.w, { rep: (z1 - z0) / 64, desl: a + SEG - z1 - S.t * 4, h: 1 });
  }

  // câmera virada: o que vem por trás dela aparece antes como aviso na borda de baixo
  function avisos(g) {
    if (Math.cos(S.cam.ang) > -0.5 || !S.bola) return; const tau0 = G.by(108, 90, 74), L = [null, null, null]; for (const o of S.at) { const T = o.T; if (o.fim || T.item || T.enf || T.bom || T.semColisao) continue; const rel = o.z - S.z, tau = rel / Math.max(4, S.v); if (tau < 4 || tau > tau0) continue; for (let l = 0; l < 3; l++) if (Math.abs(o.x - (l - 1) * LX) < (o.w || T.w) + 12 && (!L[l] || L[l].tau > tau)) L[l] = { tau, o }; }
    L.forEach((a, l) => { if (!a) return; const q = tela(S.z, (l - 1) * LX, 0), k = 1 - a.tau / tau0, s = a.o.T.sai, tipo = s.includes('p') ? 'pula' : s.includes('d') ? 'desliza' : 'desvia', b = get('avisos')[tipo]; if (!q) return;
      // nas primeiras vezes a placa vem com o botão embaixo
      if (!a.o.av) a.o.av = S.nAv[tipo] = (S.nAv[tipo] || 0) + 1; const novo = a.o.av < 8; if (novo) botao(g, tipo, q.x, 202);
      const y = novo ? 180 : 192, p = 0.6 + k * 0.42 + (a.tau < 34 ? 0.08 * S0(S.t * 0.7) : 0); g.oval(q.x, y + 14, 22 * p, 5 * p, '#140a20', { alpha: 0.4 }); F3.spr(g, b, q.x, y, p, {}); });
  }
  function hora() {
    if (S.bateu) return '09:59:59'; const t = S.ta || { t: TR[S.n], z0: S.z, z1: S.z + 1 }; let k = U.clamp01((S.z - t.z0) / (t.z1 - t.z0)); if (S.n === 5) k = S.B && S.B.luta ? 0.15 + 0.85 * (1 - S.B.hp / S.B.max) : S.B || S.zLivre ? (S.zLivre ? 1 : 0.1) : 0.05; const s = S.n === 6 ? 35990 + Math.min(9, Math.floor(U.clamp01((S.z - t.z0) / ((S.zPortao || 1e6) - t.z0)) * 9.4)) : Math.floor(U.lerp(t.t.h[0], t.t.h[1], k) * 60), f = q => String(q).padStart(2, '0'); S.prog = (S.n - 1 + k) / 6; return f(Math.floor(s / 3600)) + ':' + f(Math.floor(s / 60) % 60) + ':' + f(s % 60);
  }
  function painel(g) {
    let s = hora(); if (s < (S.hMax || '')) s = S.hMax; S.hMax = s; const al = S.n >= 6, w = 60, x = W / 2 - w / 2; g.rect(x, 4, w, 14, KA.PAL.out); g.rect(x + 1, 5, w - 2, 12, al && (S.t >> 4) & 1 && !S.bateu ? '#6a1018' : '#3a0c14'); g.text(s, W / 2 - KA.font.width(s) / 2, 7, S.bateu ? '#70ff90' : al ? '#ffd070' : '#ff6a50', { shadow: null });
    g.rect(x, 20, w, 5, KA.PAL.out); g.rect(x + 1, 21, w - 2, 3, '#4a4460'); g.rect(x + 1, 21, Math.round((w - 2) * U.clamp01(S.prog || 0)), 3, '#ffd040'); for (let k = 1; k < 6; k++) g.rect(x + 1 + Math.round(((w - 2) * k) / 6), 21, 1, 3, KA.PAL.out);
  }
  const CARIMBO = { h: 33, th: 0.25, fill: ['#ff8a70', '#c01c2c'] };
  function desDica(g) {
    const d = S.dica; if (!d || S.trava) return; const k = Math.min(1, d.t / 8, (d.dur - d.t) / 8), N = { a: 1, b: 1, c: 1 }, L = d.teclas.map(t => (N[t] ? I.label(t) : t)), wk = L.reduce((a, s) => a + KA.font.width(s) + 12, 0), w = wk + KA.font.width(d.texto) + 18, luta = !!S.B && !ui.radios.length, cima = !!S.B || Math.cos(S.cam.ang) < 0, ao = luta && w < 160, x = Math.round(ao ? (S.K.x > -20 ? 6 - (1 - k) * w : W - 6 - w * k) : (W - w) / 2), y = luta ? (ao ? 132 : 104 + (1 - k) * 12) : cima ? (ui.radios.length ? 78 : 40) - (1 - k) * 30 : H - 21 * k - ui.toasts.length * 20 - (ui.radios.length && ui.radios[0].yy > H / 2 ? ui.radios[0].h + 6 : 0), tau = d.alvo ? (d.alvo - S.z) / Math.max(4, S.v) : 99, ja = tau > 3 && tau < 24; ui.box(g, x, y, w, 20, ja ? 'verde' : 'escuro'); let q = x + 8; for (const s of L) q += ui.key(g, s, q, y + 4, ja || (d.t >> 3) & 1) + 4; g.text(d.texto, q + 4, y + 6, ja ? '#fff6a0' : '#ffffff');
  }
  function tudo(g) {
    mundo(g); const cam = T3.cam; if (S.turbo > 0 || S.v > 9.6 || S.K.soca) g.speedLines(W / 2, cam.hor + 10, 118, S.turbo > 0 ? 16 : 9, '#ffffff', S.t >> 1, S.turbo > 0 ? 0.3 : 0.16);
    fx.draw(g, 0, 0); avisos(g); if (S.mancha > 0) { const k = U.clamp01(S.mancha / 40), M = get('mancha'), r = U.rng(S.mSem * 17); for (let i = 0; i < 3; i++) { const l = i === 1 ? 1 : 0; g.sprEx(M, l ? W - 40 - r() * 40 : 30 + r() * 50, 60 + r() * 60 + (170 - S.mancha) * 0.12, { s: 0.6 + r() * 0.4, alpha: 0.86 * k, flip: r() < 0.5 }); } }
    if (S.vhs) { g.wave(5, 0.4, S.t * 0.9); g.colorMath('#4060ff', 'alpha', 0.16); for (let y = 0; y < H; y += 3) g.rect(0, y, W, 1, '#000018', 0.22); g.text('◄◄ REBOBINANDO', 12, 34, '#ffffff', { outline: true }); }
    const B = S.B; ui.hud(g, { stress: true, clock: false, boss: B && B.luta && B.hp > 0 ? { name: 'IMPRESSORA 9000', hp: B.hp, max: B.max } : null }); if (S.K.feliz === undefined || S.bateu) painel(g); desDica(g);
    if (S.carimbo) { const k = Math.min(1, (S.t - S.carimbo + 1) / 12), b = ui.big('CATRACADO!', CARIMBO); g.sprEx(b, W / 2, 92, { s: 1 + 2 * Math.pow(1 - k, 3), rot: -0.16, alpha: Math.min(1, k * 3) }); }
  }

  /* =======================================================
     9. ROBÔ: olha o que vem em cada faixa e decide como gente
     ======================================================= */
  const RB = { a: 0, down: 0, b: 0, c: 0, left: 0, right: 0, ult: 0, f: 0 };
  function ameacas() {
    const v = Math.max(4, S.v), L = []; for (const o of S.at) {
      const T = o.T; if (o.fim || T.enf || T.bom || (T.item && o.tp !== 'vale' && o.tp !== 'pao' && o.tp !== 'vida' && o.tp !== 'figu')) continue; const rel = o.z - S.z; if (rel < -24 - (o.tp === 'furo' ? 80 : 0)) continue; const vr = Math.max(2, v - o.vz), tau = o.tp === 'investida' ? 12 : rel / vr; if (tau > 120) continue; let x = o.x + o.vx * tau; const an = F3.ant || 0;   // F3.ant: antecipação (só para os testes de tolerância)
      if (T.item) { L.push({ tau, x, w: 20, item: o.tp === 'vale' ? 2.4 : o.tp === 'pao' ? (G.hp < G.maxHp ? 14 : 3) : 30, h: o.h }); continue; }
      if (o.zig) x = S0((o.t + tau) * 0.035 + o.id) * LX; if (o.tp === 'cadeira' && o.vx) { const p = 320, u = U.mod(o.x * o.dir + 80 + Math.abs(o.vx) * tau, p); x = (u < 160 ? u - 80 : 240 - u) * o.dir; } if (o.tp === 'folha' || o.tp === 'copia') x = o.ax; if (o.tp === 'junior') x = o.anda ? U.clamp(o.x + o.lado * 1.18 * tau, -112, 112) : 0; if (o.tp === 'pombo' && o.x0 !== undefined) x = o.x0; if (o.tp === 'borrao' && o.x1 !== undefined) x = o.x1;
      const p = (T.p + 12) / vr; L.push({ tau, t0: tau - p - an, t1: tau + p, x, w: (o.w || T.w) + 16, sai: o.tp === 'lencol' ? (o.alto ? 'd' : 'p') : T.sai, q: T.q && o.tp !== 'folha' && o.tp !== 'copia' ? o.vida : 0, chao: T.chao, o, furo: o.tp === 'furo' });
    }
    if (S.B) for (const m of S.B.marcas) L.push({ tau: Math.max(8, m.dur - m.t), t0: Math.max(5, m.dur - m.t - 6), t1: m.dur - m.t + 6, x: m.x, w: m.w + 6, sai: 'l', q: 0 }); return L;
  }
  function robo() {
    const K = S.K, e = {}; for (const k in RB) if (k !== 'ult' && k !== 'f' && RB[k] > 0) { RB[k]--; if (RB[k] > 0 || k === 'a') e[k] = true; } if (S.trava || K.fim || K.cai) return e; const inv = Math.cos(S.cam.ang) < 0, L = ameacas(), perto = S.t - RB.ult; let mel = K.f, mc = 1e9;
    if (S.vento && S.vento.t > S.vento.av * 0.5) { const d = S.vento.d > 0 ? 'left' : 'right'; e[d] = true; }
    for (let l = -1; l < 2; l++) {
      let c = Math.abs(l - K.f) * 3.2; const x = l * LX; for (const a of L) { if (Math.abs(a.x - x) >= a.w) continue; const pe = a.tau < 62 ? 1 : U.clamp01((124 - a.tau) / 62); if (a.item) { if (a.tau < 90) c -= a.item * pe; continue; } if (a.chao) { c += 5 * pe; continue; } if (l !== K.f && a.t0 < 9) c += 90; if (a.sai.includes('p') || a.sai.includes('d')) c += 7 * pe; else if (a.q && a.tau > 24) c += 13 * pe; else c += 70 * pe + 40 / (a.tau + 4); }
      if (Math.abs(l - K.f) === 2) for (const a of L) if (!a.item && Math.abs(a.x) < a.w && a.t0 < 14 && a.t1 > -1) c += 150; if (S.B && S.B.tampa > 0.5 && Math.abs(x - S.B.x) < 84) c -= 9; if (S.atalho && S.z > S.atalho.z - 700 && S.z < S.atalho.z + 40 && l === 1) c -= 40; if (c < mc - 0.6) { mc = c; mel = l; }
    }
    if (mel !== K.f && perto > 13 && !(K.esc > 0)) { const d = Math.sign(mel - K.f), k = (d < 0) !== inv ? 'left' : 'right'; RB[k] = 3; RB.ult = S.t; e[k] = true; }
    if (S.atalho && Math.abs(S.z - S.atalho.z) < 90 && K.f === 1) e.right = true;
    // na faixa em que está (ou para onde vai): pular, escorregar ou jogar
    const a = L.filter(q => !q.item && q.tau > -1 && Math.abs(q.x - K.f * LX) < q.w).sort((p, q) => p.t0 - q.t0)[0];
    if (a && perto > 4) { const s = a.sai; if (s.includes('p') && a.t0 < (a.furo ? 12 : 20) && a.t0 > -2 && !K.ar && !(a.q && s === 'pl' && S.tiros.some(t => Math.abs(t.x - a.x) < 40))) { if (!RB.a) RB.a = 24; } else if (s.includes('d') && a.t0 < 20 && !K.ar && K.desl < 6) { RB.down = 3; } else if (s.includes('d') && a.t0 < 14 && K.ar) RB.down = 3; }
    for (const q of L) if (q.q && !q.item && q.tau > 9 && q.tau < 80 && Math.abs(q.x - K.x) < 34 && S.tiros.length < q.q && !RB.b && K.cd <= 0) { RB.b = 3; break; } if (S.B && S.B.luta && S.B.tampa > 0.5 && Math.abs(S.B.x - K.x) < 84 && !RB.b && K.cd <= 0) RB.b = 3;
    if (G.stress >= 100 && !RB.c && L.filter(q => !q.item && q.tau < 50).length > 1) RB.c = 3; if (S.zPortao && S.zPortao - S.z < 190 && S.zPortao - S.z > 0 && K.desl < 20) RB.down = 3; return e;
  }

  /* =======================================================
     10. A CENA
     ======================================================= */
  KA.scene('fase3', {
    pausable: true,
    preload() {
      const A = F3.ator(), q = (n, ts, y) => ts.map(t => () => A.get(n, t, y)), oit = [0, 1, 2, 3, 4, 5, 6, 7].map(i => i / 8), qua = [0, 0.25, 0.5, 0.75], doi = [0, 0.5];
      const L = ['p1', 't1', 'm1a', 'm1b', 'm1c', 'm1d', 'm1e', 'm1f', 'p2', 'p2b', 't2', 'm2a', 'm2c', 'm2d', 'p7', 't7', 'p3', 't3', 'm3a', 'm3b', 'm3c', 'm3d', 'm3e', 'p4', 'v4', 'm4a', 'cidade', 'horiz', 'nuvens', 'p5', 't5', 'm5a', 'm5b', 'p6', 't6', 'placa', 'catraca', 'carrinho', 'cadeira', 'galao', 'caixa', 'estante', 'grampeador', 'aviao', 'vaso', 'fita', 'poca2', 'pombo', 'folha', 'tv', 'pontas', 'bolaT', 'corta', 'portao', 'impA', 'impB', 'impC', 'impD', 'impE', 'impF', 'imp', 'impV', 'relogio', 'avisos', 'mancha', 'lencol', 'predio', 'mesas', 'jogos', 'po', 'cone', 'lencolB', 'racha', 'faixa7', 'fecha', 'fecha2', 'fecha3', 'vao', 'seta'].map(n => () => get(n));
      for (const n of ['recep', 'esc', 'jogos', 'arq', 'ponte', 'graf', 'fim']) L.push(() => F3.tema(n));
      L.push(...q('corre', oit, 180), ...q('corre', qua, 155), ...q('corre', qua, 205), ...q('pula', [0], 180), ...q('cai', doi, 180), ...q('desliza', doi, 180), ...q('tropeca', qua, 180), ...q('joga', qua, 180), ...q('grita', doi, 180), ...q('parado', qua, 180), ...q('comemora', qua, 180), ...q('caido', doi, 180), ...q('caido', doi, 0)); for (const y of [150, 120, 90, 60, 30]) L.push(...q('corre', doi, y));
      L.push(...q('foge', oit, 0), ...q('espia', qua, 0), ...q('pulaF', [0], 0), ...q('desliza', doi, 0), ...q('tropeca', qua, 0), ...q('joga', qua, 0), ...q('grita', doi, 0)); const J = F3.junior(); L.push(...J.tasks(['leva'], [90]), ...J.tasks(['grudado'], [0]));
      for (let n = 0; n < 6; n++) { const c = F3.gente('col' + n, KA.look.colega(n), { anims: F3.anims2 }); L.push(...c.tasks(['trampo'], [300]), ...c.tasks(['susto'], [0]), () => c.get('idle', 0, 0)); } L.push(() => get('copia'), () => F3.montaBola());
      const FX = (t, h) => L.push(() => ui.big(t, { h, th: 0.25, lw: 2, ext: ['#8a2a12', '#5a1a0c'], wob: 0.4 }));
      for (let i = 1; i < 7; i++) FX(TR[i].nome, 18); FX('CORRE!', 34); FX('ATOLOU!', 30); FX('IMPRESSORA 9000', 30); FX('09:59:59', 40);
      L.push(() => ui.big('CATRACADO!', CARIMBO), () => ui.big('NÃÃÃO!', { h: 34, th: 0.27, wob: 1, lw: 2, fill: ['#ffffff', '#ffe070', '#ff8130', '#e23040'], ext: ['#7a1420', '#4e0c18'] }));
      for (const [w, l, t] of [['bia', 'fala susto malandro grito', 28], ['kinhu', 'susto grito malandro bravo', 28], ['catraca', 'bravo', 28], ['farofa', 'feliz', 28]]) for (const e of l.split(' ')) for (const f of [0, 1]) L.push(() => KA.portrait(w, e, f, t));
      // texturas e rosto que só aparecem no meio da corrida: sem engasgo na hora (os rostos grandes das conversas nascem com o jogo parado)
      L.push(() => KA.portrait('bia', 'feliz', 0, 28), () => KA.portrait('bia', 'feliz', 1, 28), () => { for (const n of ['borrao', 'luzScan', 'mira', 'poca2', 'racha', 'raio']) F3.TX(n, { vidro: true }); }, () => { for (const n of ['turbo', 'faixa7', 'corta', 'fecha', 'fecha2', 'fecha3']) F3.TX(n);F3.TX('vao', { parede: true }); });
      for (const n of ['vale', 'pao', 'vida', 'figurinha', 'chinelo', 'ponto', 'pontoOk']) L.push(() => KA.item.frames(n));
      return L;
    },
    init(o) {
      const n = (o.cp && o.cp.t) || 1, ex = G.stats.extra; nid = 0; Object.assign(RB, { a: 0, down: 0, b: 0, c: 0, left: 0, right: 0, ult: 0 });
      S = { P: new F3.Pista(), rp: U.rng(31 + n), rb: U.rng(900 + n), modT: null, me: -1, md: -1, nVale: 0, objs: [], at: [], ev: [], tr: [], io: 0, it: 0, n, ta: null, cp: o.cp || null, t: 0, dt: 1, lento: 1, z: 640, v: 5, vMax: null, turbo: 0, tiros: [], onda: null, bola: null, B: null, vento: null, mancha: 0, dicas: ex.f3d || (ex.f3d = {}), dica: null, pegos: ex.f3 || (ex.f3 = {}), rot: null, trava: false, auto: null, tent: 0, tr0: 0, nf: 0, nAv: {},
        frase: ['AI, MEU CRACHÁ!', 'NÃO TAVA NO MAPA!', 'ISSO É HORA EXTRA!', 'DESCONTA DO VT!', 'AU! (FAROFA)', 'EU TROPECEI NO BOLETO!'],
        cam: { ang: 0, lado: 100, x: 0, y: 0, h: 122, alt: 122, hd: 0, bob: 0, D: 220, f: 220, hor: 66, du: 0, solta: false }, K: { x: 0, f: 0, h: 0, vh: 0, ar: false, desl: 0, inv: 0, esc: 0, trop: 0, joga: 0, cd: 0, grito: 0, pouso: 0, bp: 0, bd: 0, vira: 0, bate: 0, passo: 0, mudou: 0, cai: 0, fim: 0 } };
      G.stats.coinsTotal = contaVales(); if (n > 1) trilho(F3.tema(TR[n].tema), [[14]]); monta(n); S.cam.y = S.P.chao(S.z); KA.audio.tempo(1); KA.audio.play('fase3'); if (n === 1) abertura();
    },
    update() {
      S.t++; S.dt = S.lento; const r = S.rot; if (r && r.update() && S.rot === r) S.rot = null; velocidade(); S.z += S.v * S.dt; vento(); kinhu(); tiros(); objetos(); bola(); chefe(); chegada(); camera(); if (S.mancha > 0) S.mancha -= S.dt;
      while (S.ev.length && S.ev[0].z <= S.z) { const q = S.ev.shift(); q.fn(q.alvo); } while (S.tr[S.it] && S.z >= S.tr[S.it].z0) entra(S.tr[S.it++]); const u = S.tr[S.tr.length - 1]; if (u.n < 5 && S.z > u.z1 - 3600) monta(u.n + 1);
      if (G.stress >= 100 && !S.trava && !S.dica) dica('grito', ['c'], 'GRITE: DERRUBA TUDO À FRENTE!', () => S.onda || G.stress < 100, 420); const d = S.dica; if (d && !S.trava) { d.t++; if (d.ok() && d.t > 20 && d.t < d.dur - 8) d.t = d.dur - 8; if (d.t >= d.dur) S.dica = null; }
    },
    draw(g) { tudo(g); },
    focus() { const q = S && tela(S.z, S.K.x, 40); return q ? [q.x, q.y] : [W / 2, H / 2]; },
    exit() { if (S && S.som) S.som.stop(); if (S && S.pulso) S.pulso.stop(); KA.audio.tempo(1); },
    bot: robo,
  });
  KA.f3.estado = () => S; // para os testes
})(typeof window !== 'undefined' ? window : globalThis);
