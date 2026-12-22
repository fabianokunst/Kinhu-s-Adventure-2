'use strict';
/* =========================================================
   FASE 7 — A TORRE DA DIRETORIA (lógica)
   Escalada por fora de um prédio cilíndrico que gira de verdade.
   O mundo é "desenrolado": x anda em volta da torre (P unidades
   dão uma volta), y cresce para baixo. O Kinhu fica sempre no
   centro; quem gira é o prédio. Alturas do mapa são positivas
   para cima (y = -altura).
   Trechos: 0 vidraças | 1 andaimes | 2 RH (+ arena do drone)
            3 ventania | 4 letreiro | 5 arrancada final
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, G = KA.game, fx = KA.fx, ui = KA.ui, T = KA.torre, W = KA.W, H = KA.H, PAL = KA.PAL;
  const { sin, cos, abs, floor, min, max, round, PI, sqrt } = Math, TAU = PI * 2, P = T.P, RH = T.RH, AND = T.AND;
  const sfx = (n, o) => KA.audio.sfx(n, o), by = (a, b, c) => G.by(a, b, c), art = n => KA.art.get('f7:' + n);
  const volta = d => { d = U.mod(d, P); return d > P / 2 ? d - P : d; };                    // menor distância em volta da torre
  const HTOPO = 72 * AND, ANDARES = [0, 10, 22, 32, 50, 59, 72], VT = 42;                   // onde cada trecho começa (em andares). VT: a ventania acaba aqui e começa a central de malotes (trilho)
  const TRECHO = [
    { nome: 'VIDRAÇAS', v: 0.27, out: 'out1' }, { nome: 'ANDAIMES', v: 0.31, out: 'out2' }, { nome: 'RECURSOS HUMANOS', v: 0.33, out: 'out3', inn: 'in3' },
    { nome: 'VENTANIA', v: 0.36, out: 'out4', inn: 'in4' }, { nome: 'LETREIRO', v: 0.38, out: 'out5' }, { nome: 'A DIRETORIA', v: 0.62, out: 'out6', inn: 'in6' },
  ];
  const PAREDES = TRECHO.flatMap((q, i) => (i === 3 ? [{ a: ANDARES[3], b: VT, out: q.out, inn: q.inn }, { a: VT, b: ANDARES[4], out: 'out7', inn: 'in7' }] : [{ a: ANDARES[i], b: ANDARES[i + 1], out: q.out, inn: q.inn || 'in1' }]));
  const tecla = a => ({ up: '▲', down: '▼', left: '◄', right: '►' }[a] || KA.input.label(a)); // o motor escreve UP e DOWN; aqui vão as setas
  let S = null;

  KA.phases[6].figs = [
    { nome: 'POMBO SÊNIOR', desc: 'Vinte anos de casa. No beiral.' },
    { nome: 'DRONE DO RH', desc: 'Avaliou todo mundo. Tirou 2.' },
    { nome: 'DENTRO DO O', desc: 'A melhor vista do letreiro é de dentro.' },
  ];

  /* ---------- o trilho do MALOTE EXPRESSO ----------
     s = distância desde a estação. n: caixa (pular) | cano (abaixar) | furo (trilho que falta: pular). d = só dessa dificuldade para cima */
  const LTRI = 3900, OBS = [
    { n: 'caixa', s: 470 }, { n: 'cano', s: 780, w: 46 }, { n: 'furo', s: 1070, w: 52 }, { n: 'caixa', s: 1360 }, { n: 'cano', s: 1600, w: 46 }, { n: 'furo', s: 1860, w: 58 }, { n: 'caixa', s: 2080, d: 1 }, { n: 'cano', s: 2280, w: 46 },
    { n: 'furo', s: 2510, w: 50 }, { n: 'furo', s: 2665, w: 50, d: 1 }, { n: 'cano', s: 2920, w: 92 }, { n: 'caixa', s: 3140, d: 1 }, { n: 'furo', s: 3340, w: 60 }, { n: 'cano', s: 3560, w: 46 }, { n: 'caixa', s: 3735 },
  ];
  const VIGAS = [46, 92]; // larguras dos canos, para a carga
  const VALES_TRI = [470, 1070, 1860, 2510, 2665, 3340].flatMap(s => [[s - 40, 46], [s, 62], [s + 40, 46]]).concat([780, 1600, 3560].flatMap(s => [[s - 12, 14], [s + 12, 14]]), [[2890, 14], [2920, 14], [2950, 14]]);
  function trilho(x0, h0, sobe) {
    const L = LTRI, Y = new Float32Array(L + 1), furo = new Uint8Array(L + 1), per = new Uint8Array(L + 1), obs = OBS.filter(o => (o.d || 0) <= G.diff).map(o => Object.assign({}, o));
    // ladeira de cada pedaço: subida constante + ondulação; embaixo dos canos fica quase plano (senão a cabeça abaixada raspa na saída)
    const m = new Float32Array(L + 1), on = new Float32Array(L + 1); let somaM = 0, somaO = 0;
    for (let s = 0; s <= L; s++) { let q = s < 70 ? 0 : 1; for (const o of obs) if (o.n === 'cano') q = min(q, 0.08 + 0.92 * U.smooth(U.clamp01((abs(s - o.s) - o.w / 2 - 14) / 44))); m[s] = q; on[s] = q * U.smooth(U.clamp01((s - 70) / 200)) * U.smooth(U.clamp01((L - s) / 200)) * (0.125 * cos(s / 118) + 0.14 * cos(s / 53 + 1)); somaM += q; somaO += on[s]; }
    const A = (sobe - somaO) / somaM; for (let s = 0, y = h0; s <= L; s++) { const r = U.clamp01((s - L + 130) / 130); y += m[s] * A + on[s]; Y[s] = -(y + 20 * r * r); }
    for (const o of obs) if (o.n === 'furo') for (let s = o.s - o.w / 2 - 16; s <= o.s + o.w / 2 + 16; s++) { if (abs(s - o.s) <= o.w / 2) furo[s | 0] = 1; else per[s | 0] = 1; }
    for (let s = L - 40; s <= L; s++) per[s] = 1; return { x0, L, Y, furo, per, obs };
  }

  /* =========================================================
     1. O MAPA, feito à mão. vai(dx, dh, largura, tipo) = próxima
        plataforma da rota, medida a partir da anterior.
     ========================================================= */
  function mapa() {
    const M = { p: [], it: [], en: [], cp: [], sec: 0, zona: [], deco: [], total: 0 }; let a = null;
    const novo = (tipo, x, h, w, o) => { const p = Object.assign({ i: M.p.length, tipo: tipo.replace('!', ''), x0: x, y0: -h, x, y: -h, w, sec: M.sec, k: 1 }, o); if (tipo.endsWith('!')) p.que = 0; p.r = { x: x - w / 2, y: -h, w, h: 10, one: true, dx: 0, dy: 0, off: !!p.espera, p }; if (p.espera) p.k = 0; M.p.push(p); return p; };
    const vai = (dx, dh, w, tipo, o) => { const p = novo(tipo, a.x0 + dx, -a.y0 + dh, w, o); a.nx = p; p.an = a; a = p; return p; };
    const item = (n, x, h, o) => { const q = Object.assign({ n, x, y: -h, i: M.it.length }, o); M.it.push(q); if (n === 'vale') M.total++; return q; };
    const vales = (p, n = 3, dh = 24, e = 20) => { for (let i = 0; i < n; i++) item('vale', p.x0 + (i - (n - 1) / 2) * e, -p.y0 + dh); };
    const arco = (p, q, n = 3, alto = 40) => { for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : 0.22 + (0.56 * i) / (n - 1); item('vale', U.lerp(p.x0, q.x0, t), -U.lerp(p.y0, q.y0, t) + 22 + alto * sin(PI * t)); } };
    const coluna = (x, h0, h1, n) => { for (let i = 0; i < n; i++) item('vale', x, U.lerp(h0, h1, n === 1 ? 0.5 : i / (n - 1))); };
    const bicho = (tipo, p, o) => { const e = Object.assign({ tipo, p, x: p.x0, y: p.y0, off: 0, dir: 1, t: 0, est: 0, r: RH }, o); M.en.push(e); return e; };
    const marco = (p, dx = -44) => { p.cp = M.cp.length; p.cpx = dx; M.cp.push(p); return p.cp; };
    const portas = (p, q, dx = 0, o) => { p.porta = Object.assign({ dx, q, ab: 0 }, o); q.porta = { dx, q: p, ab: 0, volta: true }; };

    // ---------- 0. VIDRAÇAS ----------
    const chao = (a = novo('marquise', 0, 0, P)); marco(chao, -30); let b, c, d;
    const s1 = novo('pedra', -430, 54, 96); item('fig', -430, 54 + 26, { f: 0 }); for (const x of [-120, -205, -290]) item('vale', x, 18); vales(s1, 2, 24, 70); // segredo: o lado de trás da torre
    b = vai(125, 48, 112, 'pedra'); vales(b, 3);
    c = vai(112, 50, 100, 'pedra'); arco(b, c);
    b = vai(112, 50, 100, 'pedra', { dica: ['pombo', [['b', 'chinelada'], ['', 'ou pise em cima!']], 330] }); vales(b, 2);
    c = vai(115, 52, 110, 'pedra'); bicho('pombo', c, { off: 12 });
    b = vai(108, 52, 92, 'pedra'); arco(c, b);
    c = vai(-104, 54, 92, 'pedra', { dica: ['racha', [['', 'PEDRA RACHADA despenca: não pare em cima!']], 260] }); vales(c, 2);
    b = vai(-108, 50, 86, 'pedra!'); arco(c, b, 2);
    c = vai(-108, 50, 104, 'pedra', { dica: ['mola', [['', 'CLIPE GIGANTE é mola: encoste nele!']], 260] }); bicho('pombo', c, { off: -14 });
    b = vai(-104, 52, 114, 'pedra', { mola: { dx: -28, v: 11.7 } }); coluna(b.x0 - 28, -b.y0 + 62, -b.y0 + 170, 4);
    c = vai(-60, 176, 112, 'pedra'); item('pao', c.x0 + 26, -c.y0 + 18);
    b = vai(108, 50, 92, 'pedra!'); arco(c, b, 2);
    c = vai(108, 52, 92, 'pedra!'); arco(b, c, 2);
    b = vai(112, 50, 132, 'pedra', { dica: ['porta', [['up', 'entrar: a porta atravessa o prédio']], 300] }); d = b;
    c = vai(P / 2, 0, 132, 'pedra'); portas(d, c, 0); c.bando = 9;
    b = vai(-112, 52, 98, 'pedra'); vales(b, 3);
    c = vai(-108, 50, 106, 'pedra'); bicho('pombo', c);
    b = vai(-112, 52, 94, 'pedra'); arco(c, b);

    // ---------- 1. ANDAIMES E GÔNDOLA ----------
    M.sec = 1; b = vai(-112, 50, 150, 'tabua', { dica: ['capa', [['', 'CAPACETE: pise nele e ele vira trampolim!']], 300] }); marco(b);
    c = vai(118, 50, 116, 'tabua'); bicho('capacete', c);
    b = vai(112, 50, 94, 'tabua'); vales(b, 2);
    c = vai(118, 78, 118, 'gondola', { mv: { ah: 48, per: 270 } }); coluna(c.x0, -c.y0 - 20, -c.y0 + 90, 4);
    b = vai(112, 70, 100, 'tabua'); bicho('capacete', b);
    c = vai(108, 44, 86, 'tabua'); d = c; b = vai(108, 4, 86, 'tabua'); c.con = b.con = { a: c, b, d: 0 }; vales(b, 2, 40); vales(c, 2, 40);
    c = vai(108, 44, 112, 'tabua', { dica: ['corre', [['b', 'segurar = correr: pulo mais longo']], 300] }); bicho('capacete', c, { off: 20 });
    b = vai(170, 50, 124, 'gondola', { mv: { ax: 72, per: 340 } }); for (const x of [-60, 0, 60]) item('vale', b.x0 + x, -b.y0 + 26);
    c = vai(172, 50, 128, 'tabua'); item('pao', c.x0 + 24, -c.y0 + 18);
    b = vai(-108, 52, 88, 'tabua!'); vales(b, 1);
    c = vai(-103, 48, 88, 'tabua!'); vales(c, 1);
    b = vai(-103, 48, 88, 'tabua!'); vales(b, 1);
    c = vai(-112, 50, 134, 'tabua'); marco(c, -48); c.neide = 30; M.deco.push({ n: 'neide', x: c.x0 + 30, y: c.y0 - 66, w: 57, h: 60, anda: 5, brilho: 1 });
    b = vai(-132, 8, 128, 'gondola', { lift: { sobe: 300, v: 1.05 } }); coluna(b.x0, -b.y0 + 90, -b.y0 + 290, 6);
    c = vai(-130, 334, 132, 'tabua');
    b = vai(-112, 50, 104, 'tabua', { mola: { dx: -22, v: 11.3 } }); coluna(b.x0 - 22, -b.y0 + 60, -b.y0 + 150, 3);

    // ---------- 2. RH ----------
    M.sec = 2; c = vai(-46, 158, 150, 'toldo'); marco(c, 46);
    b = vai(116, 50, 106, 'toldo', { dica: ['janela', [['', 'JANELA tremendo? Vai fechar!']], 280] }); vales(b, 3);
    c = vai(104, 48, 66, 'janela', { jan: { per: 290, on: 214, ph: 0 } }); vales(c, 1);
    b = vai(97, 48, 66, 'janela', { jan: { per: 290, on: 214, ph: 0.5 }, dica: ['carimbo', [['', 'CARIMBO tremeu? Sai de baixo!']], 280] }); vales(b, 1);
    c = vai(108, 50, 118, 'toldo'); bicho('carimbo', c, { off: 0 });
    b = vai(-116, 52, 124, 'toldo'); bicho('carimbo', b, { off: -32, ph: 0.4 }); d = b;
    const s2 = novo('toldo', d.x0 + P / 2 + 36, -d.y0, 96, { mudo: true }); item('fig', s2.x0 + 24, -s2.y0 + 26, { f: 1 }); vales(s2, 3, 48); d.porta = { dx: 36, q: s2, ab: 0, segredo: true }; s2.porta = { dx: 0, q: d, ab: 0, volta: true };
    c = vai(-116, 50, 104, 'toldo', { dica: ['cv', [['', 'SETA VERMELHA: currículo voador a caminho!']], 280] }); marco(c, 36); vales(c, 2); M.zona.push({ h0: -c.y0 - 10, h1: -c.y0 + 210 });
    b = vai(-107, 50, 92, 'toldo'); vales(b, 2);
    c = vai(-99, 48, 66, 'janela', { jan: { per: 290, on: 214, ph: 0.1 } }); vales(c, 1);
    b = vai(-97, 48, 66, 'janela', { jan: { per: 290, on: 214, ph: 0.6 } }); vales(b, 1);
    bicho('cartaz', b, { off: 0 }); c = vai(107, 50, 108, 'toldo'); item('pao', c.x0, -c.y0 + 18); bicho('ronda', c, { alt: 84 });
    b = vai(114, 52, 132, 'toldo'); bicho('carimbo', b, { off: -36 }); bicho('carimbo', b, { off: 36, ph: 0.5 });
    c = vai(114, 50, 128, 'toldo'); d = c; vales(c, 2); bicho('cartaz', c, { off: -34 });
    b = vai(P / 2, 0, 128, 'toldo', { mola: { dx: -34, v: 11.9 } }); portas(d, b, 22); coluna(b.x0 - 34, -b.y0 + 60, -b.y0 + 160, 3);
    c = vai(0, 176, P, 'varanda'); M.iArena = marco(c, 60); M.arena = c; for (const x of [171, 512, 853]) novo('toldo', c.x0 + x, -c.y0 + 62, 78, { arena: true });

    // ---------- 3. VENTANIA ----------
    M.sec = 3; M.iPos = M.cp.push(c) - 1; // volta aqui depois do chefe
    b = vai(92, 30, 68, 'duto', { duto: 11.9, espera: true }); M.exaustor = b;
    c = vai(20, 180, 128, 'grade', { band: -46 }); vales(c, 3);
    b = vai(114, 48, 104, 'grade'); vales(b, 2);
    c = vai(108, 50, 68, 'mastro', { band: 26 }); arco(b, c, 2);
    b = vai(100, 48, 68, 'mastro', { band: 26 }); bicho('chuva', b, { alt: 58, off: 70 });
    c = vai(106, 50, 116, 'grade', { fala: ['vera', 'susto', 'Kinhu? Você está *do lado de fora* da minha janela? Isso conta como home office?'] }); item('pao', c.x0 + 30, -c.y0 + 18);
    b = vai(-112, 44, 68, 'duto', { duto: 11.9 }); coluna(b.x0, -b.y0 + 60, -b.y0 + 170, 4);
    c = vai(-72, 172, 124, 'grade', { band: -20 }); marco(c, 46); bicho('chuva', c, { alt: 50, off: -60 });
    b = vai(-112, 50, 68, 'mastro', { band: 26 }); vales(b, 1);
    c = vai(-100, 48, 68, 'mastro', { band: 26 }); vales(c, 1); bicho('ronda', c, { alt: 78 });
    b = vai(-100, 44, 68, 'duto', { duto: 11.3 }); coluna(b.x0 - 24, -b.y0 + 60, -b.y0 + 140, 3);
    c = vai(-106, 150, 68, 'duto', { duto: 11.3 }); coluna(c.x0 - 24, -c.y0 + 60, -c.y0 + 140, 3);
    b = vai(-102, 150, 124, 'grade'); vales(b, 3); bicho('ronda', b, { alt: 70 });

    // ---------- MALOTE EXPRESSO: o trilho em espiral (8 andares) ----------
    c = vai(116, 54, 180, 'grade', { carro: 60, dica: ['carro', [['', 'Pule no CARRINHO DO MALOTE!']], 300], nasce: -22, fala: ['bia', 'susto', 'Esse trilho sobe *8 andares* sozinho! Só não achei o *freio*...', 34] }); M.iEst = marco(c, -66); M.est = c;
    const R = (M.tri = trilho(c.x0 + 60, -c.y0, 8 * AND - 4)); for (const [s, dh] of VALES_TRI) item('vale', R.x0 + s, -R.Y[s] + dh); item('pao', R.x0 + 2790, -R.Y[2790] + 26);

    // ---------- 4. LETREIRO ----------
    M.sec = 4; c = vai(60 + R.L + 210, 8 * AND, 150, 'grade', { band: 60 }); marco(c);
    b = vai(114, 50, 60, 'letra', { l: 'T' }); vales(b, 1);
    c = vai(100, 52, 60, 'letra', { l: 'R' }); vales(c, 1);
    b = vai(100, 52, 60, 'letra', { l: 'A', que: 0, falha: true }); vales(b, 1);
    c = vai(100, 52, 60, 'letra', { l: 'M' }); vales(c, 1); bicho('pombo', c);
    b = vai(100, 52, 60, 'letra', { l: 'P', que: 0 }); vales(b, 1);
    c = vai(100, 52, 60, 'letra', { l: 'O' }); d = novo('oculta', c.x0, -c.y0 - 50, 30, { mudo: true }); item('fig', c.x0, -c.y0 - 50 + 17, { f: 2 }); // segredo: dentro do O
    b = vai(106, 50, 60, 'letra', { l: 'S', ret: { per: 280, on: 206, ph: 0 } }); vales(b, 1);
    c = vai(100, 52, 60, 'letra', { l: 'A', ret: { per: 280, on: 206, ph: 0.5 } }); vales(c, 1);
    b = vai(110, 50, 122, 'grade', { fala: ['catraca', 'bravo', 'KINHU! Quem te autorizou a *SUBIR NA VIDA*?! Desce já daí e bate o ponto!'] }); marco(b); item('pao', b.x0 + 34, -b.y0 + 18); bicho('ronda', b, { alt: 88 });
    ['R', 'A', 'R', 'A', 'P'].forEach((l, i) => { c = vai(i ? -100 : -108, 50, 60, 'letra', Object.assign({ l, tom: 1, que: 0 }, i === 1 ? { fala: ['bia', 'serio', 'Reparou? As letras azuis dizem *PARAR*. Finge que não leu e *SOBE*!'] } : null)); vales(c, 1); });
    b = vai(-112, 50, 122, 'grade', { mola: { dx: -24, v: 11.5 } }); coluna(b.x0 - 24, -b.y0 + 60, -b.y0 + 150, 3);

    // ---------- 5. ARRANCADA FINAL ----------
    M.sec = 5; c = vai(-50, 162, 150, 'viga'); M.iFim = marco(c, 48);
    b = vai(116, 50, 104, 'viga'); vales(b, 2);
    c = vai(110, 50, 92, 'viga!'); vales(c, 1);
    b = vai(108, 50, 90, 'viga!'); vales(b, 1);
    c = vai(108, 48, 108, 'viga', { mola: { dx: 26, v: 11.8 } }); coluna(c.x0 + 26, -c.y0 + 60, -c.y0 + 160, 4);
    b = vai(62, 174, 108, 'viga'); bicho('capacete', b);
    c = vai(-110, 50, 90, 'viga!'); vales(c, 1);
    b = vai(-106, 50, 90, 'viga!'); vales(b, 1);
    c = vai(-114, 50, 128, 'viga'); d = c; b = vai(P / 2, 0, 128, 'viga'); portas(d, b, 0);
    c = vai(112, 50, 92, 'viga!'); vales(c, 1);
    b = vai(106, 44, 68, 'duto', { duto: 11.3 }); coluna(b.x0 + 24, -b.y0 + 60, -b.y0 + 140, 3);
    c = vai(102, 150, 68, 'duto', { duto: 11.3 }); coluna(c.x0 + 24, -c.y0 + 60, -c.y0 + 140, 3);
    b = vai(98, 150, 120, 'viga', { mola: { dx: 22, v: 13.6, fim: true } }); M.fim = b; coluna(b.x0 + 22, -b.y0 + 60, -b.y0 + 200, 5);
    c = vai(0, HTOPO + b.y0, P, 'cobertura'); M.topo = c;
    // ventiladores no lugar de algumas venezianas da casa de máquinas (a conta segue os vãos da textura out4)
    const y4 = -VT * AND; for (let f = 0; f < 10; f++) for (let v = 0; v < 14; v++) if (((v % 7) * 2 + (f % 3) * 3) % 7 === 4) M.deco.push({ n: 'ventil', x: (v * 64 + 32) / (T.TW / P), y: y4 + (f * 92 + 49) / T.KV - 31, w: 66, h: 62, gira: 1 });
    return M;
  }

  /* =========================================================
     2. PLATAFORMAS QUE FAZEM COISAS
     Tudo que se move é função do tempo (S.t), para o robô poder
     prever e para nada sair do lugar depois de uma morte.
     ========================================================= */
  // quem cai várias vezes no mesmo ponto ganha uma folga: janelas e letras abertas por mais tempo e carrinho mais lento
  let mole = 0, moleCp = -1;
  // abre-fecha das janelas e letras: 0 fechada .. 1 aberta. Devolve [quanto, avisando?]
  function abreFecha(o, t) { const q = U.mod(t + (o.ph || 0) * o.per, o.per), on = min(o.per - 12, o.on + by(34, 14, 4) + mole * 13); if (q >= on) return [q > o.per - 40 ? -1 : 0, q > o.per - 40]; if (q < 10) return [q / 10, false]; if (q > on - 10) return [(on - q) / 10, true]; return [1, q > on - 10 - by(66, 52, 38)]; }
  const cede = () => by(72, 50, 38);                                                         // ticks até a rachada cair
  const naPlat = p => S.h.ground && S.h.ride === p.r;
  function tickPlats() {
    const h = S.h, t = S.t, L = (S.at = []);
    for (const p of S.m.p) { if (abs(p.y - h.y) > 470 && !(p.lift && p.lift.on)) continue; L.push(p); p.ox = p.x; p.oy = p.y; }
    for (const p of L) {
      if (p.mv) { const q = TAU * (t / p.mv.per + (p.mv.ph || 0)); p.x = p.x0 + (p.mv.ax || 0) * sin(q); p.y = p.y0 - (p.mv.ah || 0) * sin(q); }
      if (p.con && p === p.con.a) { const k = p.con, s = naPlat(k.a) ? 1 : naPlat(k.b) ? -1 : 0, d0 = k.d; k.d = s ? U.clamp(k.d + s * 0.55, -26, 26) : U.approach(k.d, 0, 0.25); k.a.y = k.a.y0 + k.d; k.b.y = k.b.y0 - k.d; if (s && abs(k.d) < 26 && t % 14 === 0) sfx('metal', { vol: 0.12, rate: 1.7 }); if (d0 !== k.d) k.v = sin(k.d); }
      if (p.lift) tickLift(p);
      if (p.jan || p.ret) {
        const o = p.jan || p.ret, era = p.k, ciclo = floor((t + (o.ph || 0) * o.per) / o.per); let [k, av] = abreFecha(o, t);
        if (h.landed && naPlat(p) && p.grc !== ciclo) { p.grc = ciclo; p.gr = by(120, 90, 64) + mole * 8; } // quem acabou de pousar sempre tem tempo de pensar no próximo pulo
        if (p.gr > 0) { p.gr--; if (k < 1) { k = max(k, min(1, p.gr / 10)); av = p.gr < by(66, 52, 38); } else av = av && p.gr < by(66, 52, 38); } p.k = max(0, k); p.av = av; p.r.off = p.k < 0.6; if (abs(p.y - h.y) < 170) { if (era === 0 && p.k > 0) { sfx(p.jan ? 'door' : 'zap', { vol: 0.3 }); } else if (era === 1 && p.k < 1) sfx(p.jan ? 'door' : 'buzz', { vol: 0.3, rate: 0.8 }); } }
      if (p.que !== undefined) tickQuebra(p);
      if (p.duto) tickDuto(p);
      if (p.espera && S.vento.on && p.k < 1) { p.k = min(1, p.k + 0.02); p.r.off = p.k < 1; if (p.k === 1) { sfx('metal'); fx.shake(2, 10); } }
      if (h.landed && naPlat(p) && p.tipo !== 'marquise' && p.tipo !== 'cobertura') { p.dt0 = 16; p.da = min(4, 1.2 + (h.fallV || 0) * 0.35) * (p.tipo === 'toldo' ? 1.5 : 1); if (p.l && !p.nota) { p.nota = 1; if (!p.tom && ++S.acesas === 8) acende(p); else if (p.tom && ++S.parar === 5) fx.text(p.x, p.y - 52, 'P-A-R-A-R? AGORA NÃO!', '#90ecff', { life: 90, vy: -0.3 }); S.nota = (S.nota || 0) + 1; sfx('key', { vol: 0.5, rate: 0.8 + S.nota * 0.06 }); fx.ring(p.x, p.y + 8, 34, '#fff0a0', 14); } }
      if (p.dt0 > 0) { p.dt0--; p.dip = p.da * sin((1 - p.dt0 / 16) * PI) * (p.dt0 > 8 ? 1 : 0.6); if (!p.dt0) p.dip = 0; } if (p.mt > 0) p.mt--;
      const dx = p.x - p.ox, dy = p.y - p.oy; p.r.dx = abs(dx) > 12 ? 0 : dx; p.r.dy = abs(dy) > 12 ? 0 : dy;
    }
  }
  // pisou nas oito letras vermelhas: o letreiro inteiro acende, com fogos atrás da torre
  function acende(p) { S.acende = 300; sfx('tada'); G.score(1000, p.x, p.y - 44); ui.banner('LETREIRO ACESO!', { kind: 'slide', h: 20, t: 96, y: 62 }); fx.shake(2, 14); }
  // sobem dos dois lados da torre, em coordenada de tela: estão no céu, atrás do prédio
  const FOGOC = [['#ffd040', '#fff8d0', '#ff8a20'], ['#ff5a78', '#ffd8e0', '#c02890'], ['#58d8ff', '#e8fcff', '#3a70ff'], ['#90f068', '#f4ffd8', '#18b088'], ['#ff9ae8', '#ffffff', '#9a50ff']], SOBE = 24, VIDA = 74;
  const foguete = (x, y, c) => { S.fogos.push({ x, y, c: FOGOC[c % 5], t: 0, g: c * 0.37, r: 62 + (c * 17) % 22 }); sfx('rocket', { vol: 0.14, rate: 1.6 }); };
  function tickFogos() {
    if (S.acende > 0 && --S.acende > 40 && S.acende % 30 === 0) { const k = (S.acende / 30) | 0; foguete(k & 1 ? 40 + (k % 3) * 12 : W - 40 - (k % 3) * 12, 66 + ((k * 29) % 46), k); if (k % 3 === 0) foguete(k & 1 ? W - 62 : 62, 96, k + 2); }
    if (S.fogos.length) { for (const q of S.fogos) if (++q.t === SOBE) sfx('fireworks', { vol: 0.5 }); S.fogos = S.fogos.filter(q => q.t < SOBE + VIDA); }
  }
  function pintaFogos(g) {
    for (const q of S.fogos) {
      const [c0, c1, c2] = q.c; if (q.t < SOBE) { for (let j = 0; j < 9; j++) { const k = (q.t - j * 0.7) / SOBE; if (k > 0) g.rect(q.x + sin(k * 9 + q.g) * 2, U.lerp(H, q.y, U.ease.out ? U.ease.out(k) : 1 - (1 - k) * (1 - k)), j ? 2 : 3, 3, j < 3 ? c1 : c0, 1 - j / 9); } continue; }
      const a = q.t - SOBE, fim = 1 - a / VIDA; if (a < 26) { const k = 1 - a / 26; g.oval(q.x, q.y, q.r * (0.5 + a / 40), q.r * (0.5 + a / 40), c2, { blend: 'add', alpha: 0.3 * k }); g.oval(q.x, q.y, q.r * 0.4 * k, q.r * 0.4 * k, c1, { blend: 'add', alpha: 0.8 * k }); }
      for (let i = 0; i < 74; i++) { const fora = i < 40, n = fora ? 40 : i < 62 ? 22 : 12, u = ((i + 0.5) / n) * TAU + q.g + (fora ? 0 : 0.2), R = q.r * (fora ? 1 + 0.07 * ((i * 7) % 3) : i < 62 ? 0.62 : 0.3); if (a > 44 && (i * 5 + (a >> 1)) % 4 === 0) continue; // no fim as faíscas piscam uma a uma
        for (let j = fora ? 6 : 3; j >= 0; j--) { const b = a - j * 1.9; if (b <= 0) continue; const r = R * (1 - Math.exp(-b / 12)), s = j ? 1 : a < 34 ? 3 : 2; g.rect(q.x + cos(u) * r - (s >> 1), q.y + sin(u) * r + 0.0085 * b * b - (s >> 1), j < 3 ? max(s, a < 40 ? 2 : 1) : 1, j < 3 ? max(s, a < 40 ? 2 : 1) : 1, j === 0 && a < 40 ? c1 : fora ? c0 : c2, min(1, fim * 1.6) * (1 - j / 8)); } }
    }
  }
  // tábua rachada: treme, despenca e volta a nascer da parede
  function tickQuebra(p) {
    if (p.q2 > 0) { p.q2++; if (p.q2 < 60) p.cai = (p.cai || 0) + (p.vq = (p.vq || 0) + 0.32); if (p.q2 === 60) { p.k = 0; p.cai = 0; } if (p.q2 > 200) { p.k = min(1, (p.q2 - 200) / 24); if (p.k === 1) { p.q2 = 0; p.que = 0; p.r.off = false; } } return; }
    if (p.que > 0) { p.que++; if (p.que % 9 === 0) { sfx('crash', { vol: 0.14, rate: 1.8 }); fx.dust(p.x + (fx.rnd() - 0.5) * p.w * 0.8, p.y + 12, 1, p.l ? '#ffe070' : '#c8a890'); } if (p.que > cede()) { p.q2 = 1; p.vq = 0; p.cai = 0; p.r.off = true; sfx('break', { vol: 0.6 }); fx.burst(p.x, p.y + 6, { n: 12, spd: 2.2, up: 0.6, cols: p.l ? ['#ffe070', '#ff6a50', '#a81c2c'] : p.tipo === 'pedra' ? ['#fbf0d2', '#c4a98c', '#6aa84a'] : ['#e8b070', '#a86a30', '#5e3418'], spread: p.w * 0.4 }); } }
    else if (naPlat(p)) { p.que = 1; sfx('break', { vol: 0.25, rate: 1.6 }); }
  }
  // saída de ar: enche o pulmão e sopra o Kinhu para cima
  function tickDuto(p) {
    const h = S.h; p.gira = (p.gira || 0) + (p.dt ? 1 : 0.3);
    if (p.dt) { p.dt++; if (!naPlat(p)) { if (p.dt > 3) p.dt = 0; return; } h.vx *= 0.7; if (p.dt > 13) { p.dt = 0; lanca(p.duto); sfx('wind'); sfx('spring', { rate: 0.7, vol: 0.6 }); for (let i = 0; i < 16; i++) fx.add({ x: p.x + (fx.rnd() - 0.5) * 44, y: p.y - fx.rnd() * 20, vx: (fx.rnd() - 0.5) * 0.8, vy: -4 - fx.rnd() * 6, kind: 'streak', c: '#e8ffff', life: 22 + fx.rnd() * 14, drag: 0.97 }); } }
    else if (naPlat(p) && p.k === 1) { p.dt = 1; sfx('charge', { vol: 0.4 }); }
  }
  // impulso de mola: a altura é sempre a mesma, segurando o pulo ou não (ver world.gravity)
  function lanca(v) { const h = S.h; h.vy = -v; h.ground = false; h.ride = null; h.coyote = h.jbuf = 0; h.jumped = true; h.sx = 0.7; h.sy = 1.35; S.voo = S.sopro = 1; if (S.dica && (S.dica.id === 'duto' || S.dica.id === 'mola')) S.dica.k = max(S.dica.k, S.dica.t - 10); }
  // gôndola grande: sobe devagar enquanto os baldes caem. Quem despenca não fica preso: ela desce para buscar, boiando na papelada
  function tickLift(p) {
    const L = p.lift, em = naPlat(p), topo = p.y0 - L.sobe;
    if (!em) { L.so = (L.so || 0) + 1; if (L.so > 40) L.on = 0; if (!L.dito) return; const fundo = max(topo, min(p.y0, S.pap - 44)); if (S.h.y > p.y + 34 && L.so > 24) { p.y = min(max(fundo, p.y), p.y + 3); L.fim = 0; } else if (p.y > fundo) p.y = fundo; return; }
    L.so = 0; if (p.y <= topo) { if (!L.fim) { L.fim = 1; sfx('metal'); fx.shake(2, 10); } return; }
    if (!L.on) { L.on = 1; L.t = 0; sfx('elevator'); if (!L.dito) { L.dito = 1; ui.radio('bia', 'É a gôndola do limpador! Segura firme... e olha os *BALDES*!', { id: 'f7-baldes', emo: 'susto', y: 168 }); } }
    L.t++; p.y = max(topo, p.y - min(L.v, L.t * 0.03)); if (L.t % 26 === 0) sfx('metal', { vol: 0.1, rate: 0.7 });
    const e = by(118, 92, 70); if (L.t > 60 && p.y > topo + 70 && L.t % e === 0) { const v = (floor(L.t / e) % 3) - 1; S.m.en.push({ tipo: 'balde', x: p.x + (floor(L.t / e) % 2 ? S.h.x - p.x : v * 38), y: 0, p, t: 0, est: 0, r: RH, w: 18, h: 16, solto: true }); sfx('whistle', { vol: 0.3 }); }
  }

  /* ---------- portas que atravessam o prédio: a torre dá meia-volta ---------- */
  const DESCULPAS = ['COM LICENÇA!', 'TÔ SÓ PASSANDO!', 'OPA, REUNIÃO?', 'NÃO ERA AQUI!', 'BOM TRABALHO, HEIN!'];
  function portaPerto() { const h = S.h; if (!h.ground || !h.ride || S.cena) return null; const p = h.ride.p; if (!p || !p.porta || (p.porta.segredo && !p.porta.vista)) return null; return abs(volta(p.x + p.porta.dx - h.x)) < 17 ? p : null; }
  function atravessa(p) {
    const h = S.h, o = p.porta, q = o.q, x1 = h.x + volta(p.x + o.dx - h.x), dir = o.volta ? -1 : 1, x2 = x1 + dir * (dir > 0 ? U.mod(q.x + q.porta.dx - x1, P) : U.mod(x1 - q.x - q.porta.dx, P)); h.lock = true; h.vx = 0; S.dica = null;
    S.cena = KA.co(function* () {
      sfx('door'); const dx0 = h.x; for (let i = 0; i < 12; i++) { o.ab = min(1, o.ab + 0.2); h.x = U.lerp(dx0, x1, i / 11); S.entra = { r: U.lerp(RH, 140, max(0, i - 4) / 7), yaw: 180, k: i / 14 }; yield 1; }
      h.visible = false; S.entra = null; o.ab = 0; sfx('whoosh'); fx.add({ x: 192, y: 66, vy: -0.35, text: DESCULPAS[S.nPorta++ % DESCULPAS.length], c: '#ffffff', life: 52, kind: 'text', scr: true, drag: 0.97 });
      const n = 46, y0 = h.y; for (let i = 1; i <= n; i++) { h.x = U.lerp(x1, x2, U.ease.inOut(i / n)); h.y = U.lerp(y0, q.y, i / n); S.giro = sin((i / n) * PI); if (i === 24) sfx('huh', { vol: 0.4 }); yield 1; } S.giro = 0;
      q.porta.ab = 1; sfx('door'); for (let i = 0; i < 10; i++) { S.entra = { r: U.lerp(140, RH, i / 9), yaw: 0, k: 0.6 - i / 16 }; yield 1; }
      S.entra = null; h.visible = true; h.lock = false; h.inv = max(h.inv, 40); h.ground = true; if (q.bando) { revoada(q); q.bando = 0; } yield 14; q.porta.ab = 0; sfx('door', { vol: 0.4 });
    });
  }
  // revoada: a pombaiada levanta voo em espiral em volta da torre (só enfeite)
  function revoada(p) { sfx('pigeon'); sfx('pigeon', { rate: 1.3 }); for (let i = 0; i < p.bando; i++) S.bando.push({ x: p.x + 60 + i * 24, y: p.y - (i % 3) * 12, v: 2.2 + (i % 4) * 0.4, vy: -0.5 - (i % 3) * 0.16, r: RH + 16 + (i % 5) * 12, t: i * 7, vida: 420 }); }

  /* =========================================================
     3. A PAPELADA
     ========================================================= */
  const nivel = x => S.pap + T.onda(x, S.t);
  function tickPapelada() {
    const h = S.h; if (S.papSusto > 0) S.papSusto--; if (!S.papOn || S.cena || h.dead) { S.papV *= 0.9; return; }
    if (S.car) { const y = S.m.tri.Y[S.car.s | 0] + 74; S.pap += U.clamp((y - S.pap) * 0.07, -2.4, 2.4); S.papV = 0; if (S.lp) S.lp.set({ vol: 0.3 }); return; } // atrás do carrinho ela vem raspando
    const D = S.pap - h.y; let v = TRECHO[S.sec].v * by(0.66, 1, 1.22);
    const F = by(1.3, 1, 0.92); if (D > 260 * F) v = max(v, 3); else if (D > 165 * F) v *= 2.3; else if (D < 60 * F) v *= by(0.25, 0.35, 0.35); else if (D < 95 * F) v *= 0.55; // sempre por perto, nunca injusta
    if (S.corre && D > 122 * F) v = max(v, (D > 200 * F ? 4 : 2.3) * by(0.8, 1, 1.12)); // na corrida final ela não sai da tela
    if (S.papSusto > 0) v = -0.5; S.papV += (v - S.papV) * 0.06; S.pap -= S.papV; if (S.papTeto !== null) S.pap = max(S.pap, S.papTeto); if (!S.carFeito) S.pap = max(S.pap, S.m.est.y + 44); // (na estação ela espera o embarque)
    tickVaga(); const m = S.lp; if (m) m.set({ vol: U.clamp(0.5 - (S.pap - h.y) / 520, 0, 0.42) });
    if (h.y > nivel(h.x) + 5 && !h.lock) mergulho();
  }
  // encostou: dói, mas a pilha cospe o Kinhu para cima, na direção de uma plataforma
  function mergulho() {
    const h = S.h, doeu = h.hurt(h.x + 1); if (h.dead) return; let alvo = null, d0 = 1e9;
    for (const p of S.at) { if (p.r.off || p.mudo || p.tipo === 'oculta') continue; const dy = S.pap - p.y; if (dy < 16 || dy > 236) continue; const d = max(0, abs(volta(p.x - h.x)) - p.w / 2) + dy * 0.2 + (dy > 104 ? 400 : 0); if (d < d0) { d0 = d; alvo = p; } } // de preferência uma baixa; se só há alta, o empurrão é maior (ninguém fica preso)
    const dx = alvo ? U.clamp(volta(alvo.x - h.x), -150, 150) : 0; h.vy = -max(11.2, alvo ? sqrt(0.64 * (S.pap - alvo.y + 34)) : 0); h.vx = U.clamp(dx / 34, -3, 3); h.hurtT = doeu ? 9 : 0; h.ground = false; h.ride = null; S.voo = 1; S.resg = alvo ? { p: alvo, t: 0 } : null; if (S.b) S.b.alvo = null; h.y = min(h.y, nivel(h.x) - 2); if (doeu) S.papSusto = by(80, 56, 36);
    sfx('paper'); sfx('splash', { vol: 0.5 }); fx.shake(3, 12); const F = art('folhas'); for (let i = 0; i < 9; i++) fx.toss(F[i % 3][i & 3], h.x + (i - 4) * 7, h.y, { vx: (i - 4) * 0.55, vy: -3.5 - (i % 3) * 1.4, vr: (i & 1 ? 0.2 : -0.2), life: 56, g: 0.2 });
  }

  /* ONDA GIGANTE: só na arrancada. Nasce atrás da torre, dá a volta e passa por baixo do Kinhu. Quem está no ritmo só vê; quem ficou
     para trás leva um banho de papel. A seta mostra o lado mais de dois segundos antes. */
  function novaOnda(dir, longe, alto) { S.vaga = T.vaga = { x: S.h.x - dir * longe, a: 0, w: 105, dir, t: 0, alto, base: alto, v: by(2.9, 3.3, 3.7) }; }
  function tickVaga() {
    const v = S.vaga; if (!S.corre || S.fim || S.cena || S.h.dead) return;
    if (!v) { if (++S.vagaT > by(520, 400, 320) && S.pap - S.h.y < 280) { S.vagaT = 0; S.vagaN = (S.vagaN || 0) + 1; novaOnda(S.vagaN & 1 ? 1 : -1, S.vagaN === 1 ? 400 : P / 2, by(46, 58, 66)); sfx('gust'); sfx('roar', { vol: 0.35, rate: 0.8 }); } return; }
    // cresce até a crista aparecer logo abaixo dos pés de quem está adiantado (nunca encosta em quem está no ritmo)
    if (S.h.ground) S.pisou = S.h.y; const alvo = U.clamp(S.pap - (S.pisou === undefined ? S.h.y : S.pisou) - by(64, 50, 42), v.base, v.base + 110); v.alto = U.approach(v.alto, alvo, 1.6); v.w = 105 + (v.alto - v.base) * 0.7;
    moveOnda(v); if (v.t > 330) S.vaga = T.vaga = null;
  }
  function moveOnda(v) {
    v.t++; v.x += v.dir * v.v; v.a = v.alto * U.smooth(min(1, v.t / 60)) * U.smooth(U.clamp01((330 - v.t) / 70)); const d = abs(volta(v.x - S.h.x)); if (v.t % 14 === 0 && d < 260) sfx('paper', { vol: 0.5 * (1 - d / 300) }); if (d < 90 && v.t % 8 === 0) fx.shake(2, 8);
    if (v.t % 3 === 0 && d < 300) fx.toss(art('folhas')[v.t % 9 === 0 ? 0 : 2][v.t & 3], v.x + v.dir * 20 + (fx.rnd() - 0.5) * 60, S.pap - v.a + 6, { vx: v.dir * (1.5 + fx.rnd() * 1.8), vy: -2.2 - fx.rnd() * 2.4, vr: v.dir * 0.2, life: 46, g: 0.14, r: RH + 10 + fx.rnd() * 60 });
  }
  function pintaAvisoOnda(g) { const v = S.vaga; if (!v || S.cena || S.fim || !v.alto) return; const d = volta(v.x - S.h.x) * v.dir; if (d > -150 || (S.t >> 2) % 3 === 0) return; const esq = v.dir > 0, y = 150, s = 'ONDA!', w = KA.font.width(s); g.sprEx(art('seta'), esq ? 40 + (S.t & 3) : W - 28 - (S.t & 3), y, { flip: esq }); g.text(s, esq ? 66 : W - 56 - w, y - 4, '#ffe070', { outline: true }); }

  /* =========================================================
     3b. MALOTE EXPRESSO: o carrinho do correio interno
     Sobe sozinho pelo trilho em espiral. A = o carrinho inteiro
     pula; ▼ = abaixar. Buraco no trilho não mata: a papelada vem
     logo embaixo e cospe o carrinho de volta (com um susto).
     ========================================================= */
  const VCAR = () => max(2.6, by(2.6, 3.2, 3.6) * (1 - 0.06 * mole));
  function embarca(p) {
    const h = S.h; S.car = { s: 0, v: 0, y: p.y, vy: 0, ch: true, coy: 0, buf: 0, t: 0, lento: 0, fundo: false, danos: 0, rot: 0, am: 10, ent: -volta(S.m.tri.x0 - h.x), cai: h.y - p.y };
    h.lock = true; h.vx = h.vy = 0; h.ride = null; h.shots = []; S.resg = null; S.voo = 0; S.dica = null; S.balao = null; sfx('box'); sfx('metal'); fx.dust(h.x, p.y, 6); ui.banner('MALOTE EXPRESSO', { kind: 'slide', h: 20, t: 84, y: 180 }); if (KA.audio.tempo) KA.audio.tempo(1.1); ui.radios.length = min(1, ui.radios.length); if (ui.radios[0]) ui.radios[0].dur = min(ui.radios[0].dur, ui.radios[0].t + 150); dica('trilho', [['a', 'pular'], ['down', 'abaixar']], 300);
  }
  function dorCarro(txt, cor) {
    const h = S.h, c = S.car; c.lento = 26; c.danos++; h.lock = false; if (h.hurt(h.x + 1)) h.hurtT = 18; h.lock = true; if (txt) fx.text(h.x, h.y - 54, txt, cor || '#ffe070', { life: 56 });
    if (h.dead) { fx.toss(art('carro').t, h.x, h.y, { vx: 1.4, vy: -4, vr: 0.12, life: 90, g: 0.24 }); if (S.lc) S.lc.set({ vol: 0 }); }
  }
  const estoura = o => { o.hit = 1; if (o.n !== 'caixa') return; const x = S.m.tri.x0 + o.s, y = S.m.tri.Y[o.s], F = art('folhas'); sfx('box'); sfx('break', { vol: 0.5 }); fx.burst(x, y - 10, { n: 12, spd: 3, up: 1, cols: ['#f4c88c', '#d89a58', '#a86a34'], size: 3 }); for (let i = 0; i < 4; i++) fx.toss(F[i % 3][i], x, y - 10, { vx: (i - 1) * 1.1, vy: -3 - i * 0.5, vr: 0.2, life: 44, g: 0.18 }); };
  function tickCarro() {
    const c = S.car, R = S.m.tri, h = S.h, I = KA.input; c.t++; h.t++; for (const k of ['inv', 'hurtT', 'throwT', 'landT']) if (h[k] > 0) h[k]--; if (c.am > 0) c.am--; if (c.lento > 0) c.lento--;
    const top = c.t < 34 ? 0.5 : VCAR() * (c.lento > 0 ? 0.62 : 1), a = c.s; c.v = U.approach(c.v, top, c.v > top ? 0.16 : 0.055); const b = (c.s = min(R.L, a + c.v)), y1 = R.Y[b | 0], dy = y1 - R.Y[a | 0], furo = R.furo[b | 0], pap = S.pap - 6;
    if (I.pressed('a')) c.buf = 8; else if (c.buf > 0) c.buf--; c.coy = c.ch ? 6 : max(0, c.coy - 1);
    if (c.ch) { c.y = y1; if (furo) { c.ch = false; c.vy = min(0.6, dy); } }
    if (c.buf > 0 && c.coy > 0 && c.t > 34 && !c.fundo) { c.vy = -6.6 + min(0, dy * 0.6); c.ch = false; c.buf = c.coy = 0; sfx('jump'); sfx('metal', { vol: 0.25, rate: 1.5 }); fx.dust(h.x, c.y, 3); }
    if (!c.ch) {
      c.vy = min(8, c.vy + (c.fundo ? 0.42 : c.vy < 0 && I.down('a') ? 0.33 : 0.6)); c.y += c.vy; if (c.fundo && c.vy > 0 && c.y < y1 - 4) c.fundo = false;
      if (!c.fundo && !furo && c.vy >= dy && c.y >= y1 && c.y < y1 + 12 + c.vy) { c.ch = true; c.y = y1; c.vy = 0; c.am = 10; sfx('metal', { vol: 0.5 }); fx.shake(2, 6); for (let i = 0; i < 8; i++) faisca(i & 1 ? 14 : -14, 2.4); }
      else if (c.y > pap && c.vy > 0) { c.y = pap; c.vy = -11; c.fundo = true; sfx('paper'); sfx('splash', { vol: 0.5 }); const F = art('folhas'); for (let i = 0; i < 9; i++) fx.toss(F[i % 3][i & 3], h.x + (i - 4) * 7, c.y, { vx: 2 + (i - 4) * 0.5, vy: -3.5 - (i % 3) * 1.4, vr: i & 1 ? 0.2 : -0.2, life: 56, g: 0.2 }); dorCarro('DEVOLVIDO AO REMETENTE!'); if (h.dead) return; }
    } else { if (c.t % 3 === 0) faisca(-14, 1.4); if (((b / 30) | 0) !== ((a / 30) | 0)) sfx('tac', { vol: 0.13, rate: 1.5 }); }
    if (c.t % 3 === 0 && c.v > 2) fx.add({ x: h.x + 250, y: c.y + 50 - fx.rnd() * 190, vx: -3, r: RH + 14 + fx.rnd() * 60, kind: 'streak', c: '#ffe8c8', life: 46 });
    c.rot += ((c.ch ? Math.atan2(y1 - R.Y[max(0, b - 16) | 0], 16) : U.clamp(c.vy * 0.045, -0.4, 0.4)) - c.rot) * 0.25; c.ent *= 0.8; c.cai *= 0.7;
    // obstáculos
    c.baixo = I.down('down'); const alt = o => R.Y[o.s] - c.y;
    for (const o of R.obs) { const d = abs(o.s - b); if (o.hit || o.n === 'furo' || d > 80) continue; if (o.n === 'caixa' ? d < 17 && alt(o) < 15 && alt(o) > -14 : d < o.w / 2 + 5 && alt(o) < 50 && !(c.baixo && alt(o) < 9)) { const inv = h.inv > 0; estoura(o); if (o.n === 'cano') { sfx('pan'); fx.shake(4, 12); fx.spark(h.x, h.y - 40, { size: 9 }); } if (!inv) dorCarro(o.n === 'cano' ? 'CLONK!' : 'EXTRAVIOU!'); if (h.dead) return; } }
    for (const e of S.m.en) if (!e.morto && e.w && !e.imune && !TIPO[e.tipo].imune && abs(volta(e.x - h.x)) < 34 && abs(e.y - c.y + 18) < 40) derrota(e, 1, { txt: 'ATROPELOU!' }); // o drone da estação que ficar na frente
    if (b > 1480 && a <= 1480 || b > 3020 && a <= 3020) revoada({ x: R.x0 + b + 90, y: y1 - 34, bando: 7 });
    if (S.lc) S.lc.set({ vol: c.ch ? 0.3 : 0.12, rate: 0.7 + c.v * 0.18 });
    h.x = R.x0 + b + c.ent; h.y = c.y - 12 + c.cai; h.face = 1; h.yaw = 62; h.ground = c.ch; h.duck = c.baixo; h.h = c.baixo ? 22 : 35; h.vx = 0; h.vy = c.ch ? 0 : c.vy; h.sx = h.sy = 1; h._anim(); h.vy = 0;
    if (b >= R.L) fimCarro();
  }
  const faisca = (dx, v) => { const c = S.car; fx.add({ x: S.h.x + dx, y: c.y - 1, vx: -v * fx.rnd() + 0.6, vy: -v * fx.rnd(), g: 0.12, life: 10 + fx.rnd() * 10, size: 2, kind: 'sq', c: fx.rnd() < 0.5 ? '#ffe070' : '#ff9a40', add: true }); };
  // acabou o trilho ("obra 12% concluída"): o Kinhu sai voando na direção da tela e cai no letreiro
  function fimCarro() {
    const h = S.h, c = S.car, p = S.m.cp[S.m.iEst + 1], x1 = h.x, y1 = c.y, x2 = x1 + volta(p.x0 - 20 - x1), y2 = p.y0; S.car = null; S.carFeito = true; S.voa = 0; S.base = y1; h.ground = false; h.duck = false; h.h = 35; if (KA.audio.tempo) KA.audio.tempo(1); if (S.lc) S.lc.set({ vol: 0 });
    S.cena = KA.co(function* () {
      sfx('rocket'); sfx('crash', { vol: 0.5 }); fx.shake(6, 24); fx.burst(x1, y1, { n: 16, spd: 3, cols: ['#ffffff', '#ffe070', '#ff9a40'] }); fx.toss(art('carro').t, x1, y1, { vx: 1.2, vy: -4.6, vr: 0.13, vs: 0.012, life: 100, g: 0.2, r: RH + 20 }); fx.add({ x: 192, y: 60, vy: -0.3, text: 'FIM DO TRILHOOOO!', c: '#ffe070', life: 64, kind: 'text', scr: true, drag: 0.97, big: 1 }); if (!c.danos) { G.score(1000); sfx('tada'); fx.add({ x: 192, y: 78, vy: -0.3, text: 'ENTREGA SEM ARRANHÃO! +1000', c: '#90f0a8', life: 84, kind: 'text', scr: true, drag: 0.97 }); }
      const n = 78; for (let i = 1; i <= n; i++) { const k = i / n; h.x = U.lerp(x1, x2, U.smooth(k)); S.base = U.lerp(y1, y2, U.smooth(k)); h.y = U.lerp(y1, y2, k) - 330 * k * (1 - k); S.voa = k; if (i === 30) sfx('whoosh'); if (i === 40) sfx('scream', { vol: 0.5 }); yield 1; }
      S.voa = null; h.x = x2; h.y = y2; h.vx = h.vy = 0; h.ground = true; h.lock = false; h.inv = max(h.inv, 60); h.face = 1; h.sx = 1.3; h.sy = 0.7; S.pap = y2 + 190; S.papSusto = 60; sfx('land'); fx.shake(5, 18); fx.dust(h.x, h.y, 12);
    });
  }
  // o próximo obstáculo é anunciado na borda da tela; os primeiros ainda mostram o botão
  function pintaAvisoTrilho(g) {
    const c = S.car; if (!c || S.h.dead) return; const o = S.m.tri.obs.find(q => !q.hit && q.s - (q.n === 'furo' ? q.w / 2 : 0) > c.s + 26); if (!o) return; const d = o.s - c.s; if (d > VCAR() * by(120, 104, 90)) return;
    const k = o.n === 'cano' ? 'down' : 'a', s = o.n === 'cano' ? 'ABAIXA!' : o.n === 'furo' ? 'BURACO!' : 'PULA!', x = W - 42, y = 92, on = (S.t >> 3) & 1; g.spr(art('placa')[o.n === 'cano' ? 1 : 0], x, y - (on ? 2 : 0)); g.text(s, x, y + 16, '#ffe070', { align: 'center', outline: true }); ui.key(g, tecla(k), x - ((KA.font.width(tecla(k)) + 8) >> 1), y + 27, on);
  }
  function pintaTrilho() {
    const R = S.m.tri, t = S.t, y0 = S.cyi - 60, y1 = S.cyi + H + 90; if (R.Y[0] > y0 && R.Y[R.L] - 60 < y1) { tras.push({ z: -9e8, f: () => T.trilho(R, 'costas') }); frente.push({ z: -9e8, f: () => T.trilho(R, 'frente') }); }
    for (const o of R.obs) { const x = R.x0 + o.s, y = R.Y[o.s]; if (y < y0 || y > y1 + 40) continue; if (o.n === 'caixa' && !o.hit) poeSpr(art('caixa'), x, y + 1, RH, { sx: 1 + sin(t * 0.15 + o.s) * 0.02 }); else if (o.n === 'cano') { if (o.hit && o.hit < 40) o.hit++; const an = T.ang(x), z = cos(an) * RH, m = o.w / 2 / RH, A = T.plat('trave', o.w), yy = y - 50 - (o.hit ? abs(sin(o.hit * 0.5)) * 5 * max(0, 1 - o.hit / 40) : 0), faz = part => T.slab(Object.assign({}, A, { x, y: yy, w: o.w, part })); if (abs(an) + m > 1.15) tras.push({ z, f: () => faz('costas') }); if (abs(an) - m < 1.62) frente.push({ z, f: () => faz('frente') }); } }
    const e = S.m.est; if (!S.car && !S.carFeito && e.y > y0 - 40 && e.y < y1) poeSpr(art('carro').t, e.x + e.carro, e.y + 2 + (e.dip || 0), RH, { dz: -1 });
  }
  // Kinhu dentro do carrinho: carrinho inteiro, Kinhu e, por cima das pernas, só a frente do carrinho
  function pintaNoCarro(g) {
    const c = S.car, h = S.h, A = art('carro'), q = c.am / 10, y = round(c.y) - S.cyi, x = 192 - c.ent, o = { rot: c.rot, sx: 1 + q * 0.1, sy: 1 - q * 0.14 }; KA.ui.heroi = { x: 192, y: h.y - S.cyi, q: KA.ui.q }; g.sprEx(A.t, x, y + 2, o);
    if (!(h.inv > 0 && h.hurtT <= 0 && (h.t >> 1) & 1)) { const s = h.sprite(); g.sprEx(s, 192 + sin(c.rot) * 8, round(h.y) - S.cyi + 1 + q * 3, { rot: c.rot * 0.6 }); } g.sprEx(A.f, x, y + 2, o);
  }

  // a caminho do resgate a papelada empurra de leve para a plataforma; quem quiser ir para outro lado vence o empurrão
  function tickResgate() { const h = S.h, R = S.resg; if (!R) return; if (h.ground || h.dead || R.p.r.off || ++R.t > 110) { S.resg = null; return; } const I = KA.input, dx = volta(R.p.x - h.x), alto = h.vy < 0 ? h.y - (h.vy * h.vy) / 0.64 : h.y, falta = (h.vy < 0 ? -h.vy / 0.32 : 0) + sqrt(max(4, (2 * max(0, R.p.y - alto)) / 0.62)); if (abs(dx) < 8 || (I.down('left') && dx > 0) || (I.down('right') && dx < 0)) return; h.vx += U.clamp(U.clamp(dx / max(8, falta), -3.6, 3.6) - h.vx, -0.5, 0.5); }

  /* =========================================================
     4. VENTO (só na ventania). É função do tempo.
     ========================================================= */
  const VP = () => by(430, 380, 340);
  // devolve { f: força -1..1, aviso, dir }
  function ventoEm(t) { if (!S.vento.on) return { f: 0, dir: 1, aviso: false }; const per = VP(), q = U.mod(t - S.vento.t0, per * 2), dir = q < per ? 1 : -1, s = U.mod(q, per), a = per - 200 - 66, b = per - 200; if (s < a) return { f: 0, dir, aviso: false }; if (s < b) return { f: 0, dir, aviso: true, k: (s - a) / 66 }; const u = s - b; return { f: dir * U.smooth(min(1, u / 26)) * U.smooth(min(1, (200 - u) / 40)), dir, aviso: false }; }
  function tickVento() {
    const h = S.h, v = (S.ve = ventoEm(S.t)), zona = h.y < -(ANDARES[3] * AND) - 40 && h.y > S.m.est.y + 24; S.w.wind = zona && !S.cena && !h.lock ? v.f * by(0.055, 0.08, 0.1) * (S.sopro ? 0.3 : 1) : 0; // lançado por duto ou mola o vento pesa menos: não dá para esperar a rajada passar em cima deles
    if (!zona) { v.f = 0; v.aviso = false; if (S.lv) S.lv.set({ vol: S.fim || S.arena === 1 ? 0 : S.car ? 0.26 : 0.03 + 0.09 * U.clamp01(-h.y / HTOPO) }); return; } // fora da ventania só fica o sopro da altura, que cresce com os andares
    if (v.aviso && !S.avisou) { S.avisou = 1; sfx('gust'); if (!S.ventoDito) { S.ventoDito = 1; ui.radio('bia', 'Rajada chegando! A *bandeira* mostra para que lado. Vento a favor = pulo mais longo!', { id: 'f7-vento', y: 168 }); } } else if (!v.aviso) S.avisou = 0;
    if (S.lv) S.lv.set({ vol: 0.1 + abs(v.f) * 0.4 }); const n = v.aviso ? 1 : abs(v.f) > 0.3 ? 3 : 0;
    for (let i = 0; i < n; i++) if (S.t % 2 === 0) { const r = RH + 10 + fx.rnd() * 60, folha = fx.rnd() < 0.3; fx.add({ x: h.x - v.dir * (260 - fx.rnd() * 220), y: h.y + 60 - fx.rnd() * 210, vx: v.dir * (v.aviso ? 2.4 : 7 + fx.rnd() * 3), vy: folha ? 0.5 : 0, r, kind: folha ? 'dot' : 'streak', c: folha ? (i & 1 ? '#7cc048' : '#e8a030') : '#d8f4ff', size: 3, life: v.aviso ? 60 : 36, flut: folha ? fx.rnd() * 6 : undefined }); }
  }

  /* =========================================================
     5. OS BICHOS DA TORRE
     Cada tipo: tick(e, h) e pinta(e). e.x fica sempre na volta
     do Kinhu (desenrolado perto dele), então os testes de toque
     do motor funcionam direto.
     ========================================================= */
  const tras = [], frente = [];                                                              // listas de desenho: atrás e na frente da parede
  const poe = (z, f) => (z < T.ZT ? tras : frente).push({ z, f });
  function poeSpr(b, x, y, r, o) { const q = T.proj(x, y, r); if (q.hid || q.y < -70 || q.y > H + 70) return null; poe(q.z + ((o && o.dz) || 0), () => T.spr(b, x, y, r, Object.assign({ p: q }, o))); return q; }
  // 1 = pisou em cima, 2 = bateu, 0 = nada
  function contato(e, m = 4) { const h = S.h; if (h.dead || h.lock || !KA.plat.touch(h, e, m) || (e.p && h.vy < 0 && h.y > e.p.y + 5 && e.y === e.p.y)) return 0; // (vindo por baixo da plataforma não machuca)
    return h.vy > 0.4 && h.y - h.vy * 1.3 <= e.y - e.h * 0.42 ? 1 : 2; }
  const solta = (x, y) => S.solto.push({ x, y, vx: (fx.rnd() - 0.5) * 2, vy: -3.4, t: 0 });
  function derrota(e, dir, o = {}) {
    e.morto = true; G.stats.kills++; G.addStress(9); G.score(o.val || 100, e.x, e.y - e.h - 6); sfx('kill'); fx.hitstop(o.stop || 3); const b = TIPO[e.tipo].foto(e); fx.toss(b, e.x, e.y - 6, { vx: dir * 2.2, vy: -4.6, vr: dir * 0.2, vs: 0.02, life: 74, flip: e.dir < 0 });
    if (o.txt) fx.text(e.x, e.y - e.h - 18, o.txt, o.cor || '#ffe070', { life: 56 }); solta(e.x, e.y - 12);
  }
  const penas = (x, y, n = 8) => { for (let i = 0; i < n; i++) fx.add({ x, y, vx: (fx.rnd() - 0.5) * 3.4, vy: -fx.rnd() * 2.4, g: 0.03, drag: 0.93, life: 40 + fx.rnd() * 26, size: 3, kind: 'dot', c: i & 1 ? '#aeb8d2' : '#e2e8f6', flut: fx.rnd() * 6 }); };
  const RECUSA = ['VAMOS TE LIGAR!', 'PERFIL ACIMA!', 'SEM RETORNO!', 'VAGA CONGELADA!', 'FALTOU INGLÊS!'];
  const TIPO = {
    // POMBO SÊNIOR: cisma com quem chega perto e dá a volta na torre
    pombo: { w: 22, h: 17, foto: () => art('pombo').voa[1],
      tick(e, h) {
        const d = e.x - h.x, base = h.x + volta(e.p.x + e.off - h.x);
        if (e.est === 0) { e.x = base; e.y = e.p.y; e.dir = d > 0 ? -1 : 1; if (e.esp > 0) e.esp--; else if (abs(d) < 156 && abs(h.y - e.y) < 66 && !h.lock) { e.est = 1; e.t = 0; sfx('pigeon'); } }
        else if (e.est === 1) { e.y = e.p.y - abs(sin(e.t * 0.28)) * 5; e.dir = d > 0 ? -1 : 1; if (e.t >= by(66, 50, 34)) { e.est = 2; e.t = 0; e.y1 = e.p.y - 20; e.anda = 0; e.v = 0.4; sfx('pigeon', { rate: 1.2 }); penas(e.x, e.y - 10, 3); } }
        else { e.v = U.approach(e.v, by(1.3, 1.6, 1.95), 0.05); e.x += e.dir * e.v; e.anda += e.v; e.y += (e.y1 + sin(e.t * 0.07) * 13 - e.y) * 0.12; if (e.anda > P - 40) { e.est = 0; e.esp = 160; e.t = 0; } }
        const c = contato(e, 3); if (c === 1) { h.bounce(5.4); penas(e.x, e.y - 8); derrota(e, h.face, { txt: 'PRUUU!' }); } else if (c === 2) { if (e.est === 2) { if (h.hurt(e.x)) penas(e.x, e.y - 8, 4); } else if (e.est === 0) { e.est = 1; e.t = 0; } }
      },
      levou(e, s) { penas(e.x, e.y - 8); derrota(e, U.sign(s.vx) || 1, { txt: 'PRUUU!' }); },
      pinta(e) { const A = art('pombo'), b = e.est === 2 ? A.voa[(e.t >> 2) & 3] : A.pousa[e.est === 0 && (e.t >> 4) % 5 === 0 ? 1 : 0]; const q = poeSpr(b, e.x, e.y + 1, e.r, { flip: e.dir < 0 }); if (q && e.est === 1 && !q.back) frente.push({ z: q.z + 2, f: () => KA.gfx.text('!', q.x, q.y - 34 - (e.t < 8 ? 8 - e.t : 0), '#ffe040', { align: 'center', outline: true, scale: 2 }) }); } },
    // CAPACETE: equipamento de proteção que se protege. Pisar nele vira trampolim
    capacete: { w: 24, h: 20, foto: () => art('capacete')[0],
      tick(e, h) {
        if (e.casco > 0) { e.casco--; if (e.casco < 26 && e.casco & 4) e.treme = 1; else e.treme = 0; } else if (e.pausa > 0) e.pausa--; else { e.off += e.dir * by(0.36, 0.48, 0.62); const l = e.p.w / 2 - 15; if (abs(e.off) > l) { e.off = U.sign(e.off) * l; e.dir = -U.sign(e.off); e.pausa = 22; } }
        e.x = h.x + volta(e.p.x + e.off - h.x); e.y = e.p.y; const c = contato(e, 3);
        if (c === 1) { e.casco = 130; h.bounce(8.3); S.voo = 1; sfx('spring'); sfx('metal', { vol: 0.5 }); fx.text(e.x, e.y - 34, 'BOING!', '#ffe070'); fx.ring(e.x, e.y - 14, 22, '#fff0a0', 14); G.addStress(4); e.am = 10; } else if (c === 2 && !(e.casco > 0)) h.hurt(e.x); if (e.am > 0) e.am--;
      },
      levou(e, s) { sfx('metal'); derrota(e, U.sign(s.vx) || 1, { txt: 'CAPACETAÇO!' }); },
      pinta(e) { const A = art('capacete'), q = e.am > 0 ? e.am / 10 : 0; poeSpr(e.casco > 0 ? A[0] : A[e.pausa > 0 ? 0 : floor(e.t / 6) % 6], e.x + (e.treme || 0), e.y + 1 + (e.casco > 0 ? 6 : 0), e.r, { flip: e.dir < 0, sx: 1 + q * 0.35, sy: 1 - q * 0.4 }); } },
    // RONDA: minidrone que patrulha dando voltas na torre
    ronda: { w: 32, h: 18, foto: () => art('mini')[0],
      tick(e, h) { e.x += e.dir * by(0.85, 1.15, 1.5); e.y = e.p.y - e.alt + 9 * sin(e.t * 0.05); e.r = RH + 4; const c = contato(e, 4), d = abs(e.x - h.x); if (d < 150 && abs(e.y - h.y) < 90 && e.t % 40 === 0) sfx('radar', { vol: 0.2 }); if (c === 1) { h.bounce(6.4); this.levou(e, { vx: h.face }); } else if (c === 2) h.hurt(e.x); },
      levou(e, s) { sfx('explode', { vol: 0.5 }); fx.burst(e.x, e.y - 8, { n: 14, spd: 3, cols: ['#ffffff', '#f0a8e4', '#ff3848', '#4c5272'] }); derrota(e, U.sign(s.vx) || 1, { txt: 'SEM SINAL!', val: 200 }); },
      pinta(e) { poeSpr(art('mini')[(e.t >> 1) & 1], e.x, e.y - 6, e.r + 6, { rot: e.dir * 0.12, s: 1.05 }); } },
    // GUARDA-CHUVA DESGOVERNADO: vai aonde o vento manda
    chuva: { w: 26, h: 30, foto: () => art('chuva')[0],
      tick(e, h) { e.vx = ((e.vx || 0) + S.ve.f * 0.05) * 0.97; e.off += e.vx + cos(e.t * 0.016) * 0.7; if (abs(e.off) > 120) e.vx -= U.sign(e.off) * 0.05; e.x = h.x + volta(e.p.x + e.off - h.x); e.y = e.p.y - e.alt + 20 * sin(e.t * 0.035); const c = contato(e, 5); if (c === 1) { h.bounce(8); S.voo = 1; sfx('spring'); this.levou(e, { vx: h.face }); } else if (c === 2) h.hurt(e.x); },
      levou(e, s) { sfx('whoosh'); derrota(e, U.sign(s.vx) || 1, { txt: 'FECHOU!', val: 150 }); },
      pinta(e) { poeSpr(art('chuva')[(e.t >> 3) & 3], e.x, e.y, e.r, { rot: (e.vx || 0) * 0.22 + sin(e.t * 0.04) * 0.1 }); } },
    // CARIMBO GIGANTE: treme, desce, "NEGADO!"
    carimbo: { w: 40, h: 30, imune: true, foto: () => art('carimbo'),
      tick(e, h) {
        const mira = by(68, 54, 38), per = by(260, 224, 184), q = U.mod(S.t + (e.ph || 0) * per, per), a = per - mira - 92, alt = 88, perto = abs(h.y - e.p.y) < 170 && abs(volta(e.p.x + e.off - h.x)) < 190; e.x = h.x + volta(e.p.x + e.off - h.x); e.q = q; let k;
        if (q < a) { k = 1; e.est = 0; } else if (q < a + mira) { k = 1 + sin((q - a) * 0.9) * 0.02; if (e.est === 0 && perto) sfx('charge', { vol: 0.4 }); e.est = 1; } else if (q < a + mira + 7) { k = 1 - (q - a - mira + 1) / 7; e.est = 2; } else if (q < a + mira + 46) { if (e.est === 2 && perto) { sfx('stamp'); sfx('stomp', { vol: 0.6 }); fx.shake(4, 12); fx.dust(e.x, e.p.y, 8); } k = 0; e.est = 3; } else { k = (q - a - mira - 46) / 39; e.est = 4; }
        e.y = e.p.y - alt * U.clamp(k, 0, 1.05); const dt = q - a - mira; if (dt >= 0 && dt < 11 && !h.dead && KA.plat.touch(h, { x: e.x, y: e.p.y, w: 38, h: max(20, e.p.y - e.y + 20) }, 4) && h.y > e.y - 20) { if (h.hurt(e.x)) { fx.text(h.x, h.y - 48, 'NEGADO!', '#ff5a48', { life: 60, big: 2 }); } }
      },
      levou() { sfx('tac'); },
      pinta(e) { const g = KA.gfx, tr = e.est === 1 ? ((e.t >> 1) & 1 ? 1 : -1) : 0, z = cos(T.ang(e.x)) * RH; poe(z - 1, () => { if (e.est === 1 || e.est === 2) T.alvo(e.x, e.p.y, 21, e.t); if (e.est === 0 || e.est === 4) T.pe(e.x, e.p.y, 26, 0.35); T.cabo(e.x, e.y - 40, e.y - 330, RH); }); poeSpr(art('carimbo'), e.x + tr, e.y + 1, RH, { sy: e.est === 3 && e.q % 200 < 6 ? 0.8 : 1 }); if (e.est === 1 && z > 0) poe(RH + 30, () => { const q = T.proj(e.x, e.p.y - 40, RH); if ((e.t >> 3) & 1) g.text('▼', q.x, q.y, '#ff5a48', { align: 'center', outline: true }); }); } },
    // CURRÍCULO VOADOR: a seta avisa a altura antes de ele passar
    aviao: { w: 26, h: 10, foto: () => art('aviao')[1],
      tick(e, h) {
        if (e.est === 0) { e.x = h.x - e.dir * 262; if (e.t === 1) sfx('paper', { vol: 0.7 }); if (e.t % 16 === 1) sfx('alert', { vol: 0.2 }); if (e.t > by(70, 54, 38)) { e.est = 1; e.t = 0; sfx('whoosh', { vol: 0.5 }); } return; }
        e.x += e.dir * by(2.3, 2.8, 3.3); e.y = e.y0 + sin(e.t * 0.1) * 3; if (e.t > 260) e.morto = true; if (e.t % 5 === 0) fx.add({ x: e.x - e.dir * 12, y: e.y - 6, life: 14, size: 2, kind: 'dot', c: '#ffffff' });
        const c = contato(e, 2); if (c === 1) { h.bounce(6); this.levou(e, { vx: h.face }); } else if (c === 2) { if (h.hurt(e.x)) this.levou(e, { vx: e.dir }); }
      },
      levou(e, s) { sfx('paper'); const F = art('folhas'); for (let i = 0; i < 4; i++) fx.toss(F[0][i], e.x, e.y - 6, { vx: (i - 1.5) * 1.2, vy: -2.4 - i * 0.5, vr: 0.2, life: 50, g: 0.14 }); derrota(e, U.sign(s.vx) || 1, { txt: RECUSA[S.nRec++ % RECUSA.length] }); },
      pinta(e) { const g = KA.gfx; if (e.est === 0) { const y = U.clamp(e.y0 - 6 - S.cyi, 44, H - 14), esq = e.dir > 0; if ((e.t >> 2) % 3) frente.push({ z: 900, f: () => g.sprEx(art('seta'), esq ? 38 + (e.t & 3) : W - 26 - (e.t & 3), y, { flip: esq }) }); return; } poeSpr(art('aviao')[(e.t >> 3) & 3], e.x, e.y, RH, { flip: e.dir < 0, rot: sin(e.t * 0.1) * 0.08 }); } },
    // CARTAZ MOTIVACIONAL: colado na parede; a chinelada derruba e às vezes tem coisa atrás
    cartaz: { w: 44, h: 60, foto: () => art('cartaz'), tick(e, h) { e.x = h.x + volta(e.p.x + e.off - h.x); e.y = e.p.y; if (e.cai && ++e.cai > 60) e.morto = true; },
      levou(e) { if (e.cai) return; e.cai = 1; sfx('paper'); fx.text(e.x, e.y - 74, 'SORRIA VOCÊ!', '#ffe070'); for (let i = 0; i < 3; i++) solta(e.x + (i - 1) * 10, e.y - 40); },
      pinta() {} },
    // BALDE do limpador de janelas
    balde: { w: 18, h: 16, foto: () => art('balde')[0],
      tick(e, h) { const p = e.p; if (e.est === 0) { e.x = h.x + volta(e.x - h.x); e.y = S.cyi - 14; if (e.t > by(70, 54, 40)) { e.est = 1; e.v = 2; } return; } e.v = min(5, e.v + 0.16); e.y += e.v; if (e.y >= p.y - 2) { e.morto = true; sfx('splash'); fx.burst(e.x, p.y - 4, { n: 14, spd: 2.6, up: 1.6, cols: ['#e8ffff', '#70d0f4', '#2a8ac8'] }); if (abs(e.x - h.x) < 17 && h.y > p.y - 12) { if (h.hurt(e.x)) fx.text(h.x, h.y - 46, 'BANHO TOMADO!', '#90e0ff'); } } else if (KA.plat.touch(h, e, 3) && h.hurt(e.x)) { e.morto = true; sfx('splash'); fx.text(h.x, h.y - 46, 'BANHO TOMADO!', '#90e0ff'); } },
      levou(e, s) { sfx('metal'); fx.burst(e.x, e.y - 8, { n: 10, spd: 2.4, cols: ['#e8ffff', '#70d0f4', '#2a8ac8'] }); derrota(e, U.sign(s.vx) || 1, { txt: 'CHUÁ!' }); },
      pinta(e) { const p = e.p; poe(cos(T.ang(e.x)) * RH - 1, () => { T.alvo(e.x, p.y, 14, e.t, e.est ? 0.8 : 1); }); if (e.est) poeSpr(art('balde')[(e.t >> 3) & 1], e.x, e.y, RH); else frente.push({ z: 900, f: () => { const q = T.proj(e.x, p.y, RH); if ((e.t >> 2) % 3) KA.gfx.text('▼', q.x, 42, '#ff5a48', { align: 'center', outline: true, scale: 2 }); } }); } },
  };
  function tickBichos() {
    const h = S.h, L = S.m.en; if (S.cena) return;
    for (const e of L) {
      if (e.morto) continue; if (!e.w) { e.w = TIPO[e.tipo].w; e.h = TIPO[e.tipo].h; e.t = (e.x * 7) & 63; if (!e.solto) e.t = 0; }
      if (abs(e.p ? e.p.y - h.y : e.y - h.y) > 330) continue; if (S.pap < (e.p ? e.p.y : e.y) - 6 && !e.solto) { e.morto = true; continue; } // a papelada engoliu
      e.t++; e.x = h.x + volta(e.x - h.x); TIPO[e.tipo].tick(e, h); if (e.morto) continue;
      for (const s of h.shots) if (e.est !== undefined && !(e.tipo === 'aviao' && !e.est) && !(e.tipo === 'balde' && !e.est) && s.hits(e)) { s.mark(e, TIPO[e.tipo].imune); TIPO[e.tipo].levou(e, s); if (e.morto) break; }
    }
    if (S.t % 120 === 0) S.m.en = L.filter(e => !e.morto);
    // currículos: só na altura do RH e com o Kinhu no chão
    for (const z of S.m.zona) if (-h.y >= z.h0 && -h.y <= z.h1) { z.t = (z.t || 0) + 1; if (z.t % by(330, 250, 190) === 90 && h.ground) { const dir = (z.n = (z.n || 0) + 1) & 1 ? -1 : 1; S.m.en.push({ tipo: 'aviao', x: h.x - dir * 262, y0: h.y - 14, y: h.y - 14, dir, t: 0, est: 0, r: RH, w: 26, h: 10, solto: true }); } }
    // cartaz que esconde a porta
    for (const p of S.at) if (p.porta && p.porta.segredo) { const o = p.porta; if (!o.vista) { const c = o.cx || (o.cx = { w: 44, h: 60 }); c.x = h.x + volta(p.x + o.dx - h.x); c.y = p.y; for (const s of h.shots) if (s.hits(c)) { s.mark(c); o.vista = 1; o.queda = 1; sfx('paper'); sfx('key'); fx.burst(c.x, p.y - 34, { n: 14, spd: 2, cols: ['#ffd0dc', '#ff8cb4', '#ffffff'] }); fx.text(c.x, p.y - 74, 'UMA PORTA?!', '#ffe070'); } } else if (o.queda > 0 && o.queda < 70) o.queda++; }
  }

  /* =========================================================
     6. SUBCHEFE: DRONE DO RH
     Roda em volta da torre (some por trás, volta pela frente).
     Três golpes, todos avisados: ADVERTÊNCIAS que caem em alvos no
     chão | VARREDURA que vem pelo lado da seta | CARIMBADA GERAL,
     que solta ondas e o deixa tonto.
     ========================================================= */
  const LEI = ['ADVERTÊNCIA!', 'ATRASO DE 3 ANOS!', 'CADÊ O CRACHÁ?', 'CHINELO NÃO É EPI!', 'SORRIA MAIS!'];
  function introChefe(curta) {
    const h = S.h, a = S.m.arena, hp = by(8, 11, 14), b = (S.ch = { x: h.x + P / 2, y: a.y - 40, r: RH + 74, w: 48, h: 34, hp, max: hp, modo: 'entra', t: 0, inv: 0, seq: 0, n: 0, dir: 1, marcas: [], ondas: [], rot: 0 });
    S.arena = 1; S.papTeto = a.y + 66; h.lock = true; S.dica = null; S.olha = -9; KA.audio.stop(0.5);
    S.cena = KA.co(function* () {
      yield () => h.ground; h.vx = 0; h.auto = null; yield 10; sfx('siren'); const n = curta ? 70 : 176, x0 = b.x, giro = curta ? P / 2 - 74 : P * 1.5 - 74;
      for (let i = 1; i <= n; i++) { const k = U.ease.inOut(i / n); b.x = x0 + giro * k; const rente = curta ? 0 : Math.exp(-(((giro * k - P / 2) / 150) ** 2)); b.r = U.lerp(RH + 74, RH + 6, k) + 128 * rente; if (rente > 0.96 && !b.passou) { b.passou = 1; sfx('whoosh'); sfx('robot'); fx.shake(4, 16); } b.y = U.lerp(a.y - 40, a.y - (curta ? 102 : 80), k) + sin(i * 0.1) * 5; if (!curta) S.olha = U.lerp(-9, 24, U.smooth(k)); b.rot = sin(k * PI) * 0.22; h.face = volta(b.x - h.x) < 0 ? -1 : 1; if (i % 34 === 0) sfx('radar', { vol: 0.4 }); yield 1; }
      b.rot = 0; KA.audio.play('chefe');
      if (!curta) { ui.say([
        ['sistema', 'normal', 'COLABORADOR *DO LADO DE FORA* EM HORÁRIO DE EXPEDIENTE. JUSTIFIQUE.'], ['kinhu', 'tonto', 'O elevador tá travado, moço.'],
        ['sistema', 'normal', 'DESCULPA Nº 4.812. INICIANDO *AVALIAÇÃO DE DESEMPENHO*.'], ['bia', 'serio', 'É o drone do RH! Segura *' + tecla('up') + '* e dá a chinelada: ela vai para *CIMA*!'],
      ], { id: 'f7-drone' }); yield 2; for (let i = 1; i <= 20; i++) { S.olha = U.lerp(24, -9, U.smooth(i / 20)); b.y -= 1.1; yield 1; } }
      ui.banner('DRONE DO RH', { kind: 'slam', sub: 'AVALIAÇÃO DE DESEMPENHO', h: 28, t: 80, fill: ['#ffffff', '#ffd0f4', '#e070c8', '#8a3e94'] }); yield curta ? 20 : 56;
      h.lock = false; b.modo = 'adv'; b.t = 0; S.dica = null; dica('cima', [['up', ''], ['b', 'chinelada para cima']], 420);
    });
  }
  const marca = (x, y) => S.ch.marcas.push({ x, y, t: 0 });
  function feriChefe(n, x, y) {
    const b = S.ch; if (!b || b.inv > 0 || b.modo === 'entra' || b.modo === 'morre') return false; b.hp -= n; b.inv = 26; G.addStress(6); G.score(50 * n, x, y - 16); sfx('bosshit'); fx.hitstop(n > 1 ? 6 : 4); fx.shake(n > 1 ? 4 : 2, 10); fx.burst(x, y, { n: 10 + n * 4, spd: 3, cols: ['#ffffff', '#ffe070', '#f0a8e4', '#ff5a48'] });
    if (b.hp <= 0) morreChefe(); return true;
  }
  function tickChefe() {
    const h = S.h, b = S.ch; if (!b || S.cena || b.modo === 'morre') return; const yA = S.m.arena.y, vai = m => { b.modo = m; b.t = 0; }, raiva = b.hp <= b.max / 2;
    if (h.y < yA - 150 && h.vy < 0) h.vy *= 0.8; // quicar no drone não serve de escada para fugir da briga
    b.t++; if (b.inv > 0) b.inv--; b.x = h.x + volta(b.x - h.x);
    const segue = (tx, ty, v, r = RH + 5) => { const d = U.clamp((tx - b.x) * 0.06, -v, v); b.x += d; b.y += (ty - b.y) * 0.08; b.r += (r - b.r) * 0.07; b.rot += (d * 0.07 - b.rot) * 0.15; };
    if (b.modo === 'adv') { // solta papéis nos alvos
      segue(h.x + 66 * sin(b.t * 0.021), yA - 102 + 5 * sin(b.t * 0.09), 2.1); const e = by(82, 62, 50), n = by(4, 5, 6);
      if (b.t > 24 && (b.t - 24) % e === 0 && b.n < n) { const al = [0, 46, -46, 70, -70, 0][b.n % 6], y = h.ground ? h.y : yA; marca(h.x + al * 0.5 + h.vx * 14, y); if (raiva) marca(h.x - (al || 58) * 1.1, y); if (b.n % 2 === 0) fx.text(b.x, b.y + 46, LEI[(b.seq + b.n) % LEI.length], '#ffb0a0', { life: 64, vy: -0.25 }); b.n++; sfx('printer', { vol: 0.5 }); }
      if (b.n >= n && b.t > 24 + e * n + 40) { b.n = 0; b.dup = 0; b.dir = b.seq & 1 ? -1 : 1; vai('some'); sfx('whoosh'); }
    } else if (b.modo === 'some') { b.x -= b.dir * min(7, b.t * 0.4); b.y += (yA - 86 - b.y) * 0.05; b.r += (RH + 66 - b.r) * 0.06; b.rot = -b.dir * 0.2; if (b.t > 46) { b.alta = raiva && (b.dup || b.seq & 1); vai('avisa'); sfx('siren', { vol: 0.6 }); } }
    else if (b.modo === 'avisa') { b.x = h.x - b.dir * 310; b.y = b.alta ? yA - 46 : yA - 15; b.r = RH + 4; b.rot = b.dir * 0.2; if (b.t % 20 === 1) sfx('lockon', { vol: 0.5 }); if (b.t > by(84, 64, 48)) { vai('varre'); sfx('laser'); } }
    else if (b.modo === 'varre') { b.x += b.dir * by(3.4, 4.0, 4.7); if (b.t % 3 === 0) fx.smoke(b.x - b.dir * 22, b.y + 4, { n: 1, size: 5, c: '#f0d0ff' }); if ((b.x - h.x) * b.dir > 250) { if (raiva && !b.dup) { b.dup = 1; b.dir *= -1; vai('some'); b.t = 30; } else vai('mira'); } }
    else if (b.modo === 'mira') { segue(h.x + h.vx * 10, yA - 104, by(2.2, 2.6, 3)); if (b.t > by(84, 68, 54) && abs(b.x - h.x) < 60) { b.mx = b.x; vai('trava'); sfx('charge'); } }
    else if (b.modo === 'trava') { b.x = b.mx + ((b.t >> 1) & 1 ? 1.5 : -1.5); b.y -= 0.1; b.rot = 0; if (b.t > by(62, 46, 32)) vai('cai'); }
    else if (b.modo === 'cai') { b.y += min(15, 4 + b.t * 1.6); if (abs(b.x - h.x) < 32 && h.y > b.y - 6) h.hurt(b.x); if (b.y >= yA - 15) { b.y = yA - 15; vai('tonto'); sfx('stomp'); sfx('stamp'); fx.shake(7, 22); fx.dust(b.x, yA, 14); fx.ring(b.x, yA - 4, 40, '#ffd0f4', 18); fx.text(b.x, yA - 62, 'CARIMBADO!', '#ff5a48', { big: 2, life: 50 }); const ar = by(60, 46, 30); b.ondas.push({ x: b.x + 34, dir: 1, t: 0, ar }, { x: b.x - 34, dir: -1, t: 0, ar }); } }
    else if (b.modo === 'tonto') { if (b.t === 24) dica('tonto', [['a', 'ELE FICOU TONTO: pule em cima! Dano dobrado']], 260); b.rot = sin(b.t * 0.12) * 0.12; if (b.t % 16 === 0) fx.spark(b.x + sin(b.t * 0.3) * 24, b.y - 28, { size: 5 }); if (b.t > by(210, 168, 126)) { b.seq++; vai('adv'); sfx('robot', { vol: 0.5 }); } }
    // papéis
    for (const m of b.marcas) { m.t++; const av = by(72, 56, 42); if (m.t === av) { m.bx = b.x; m.by = b.y; } const q = m.t - av; if (q === 20) { m.fim = true; sfx('paper'); sfx('hit', { vol: 0.6 }); fx.shake(2, 6); const F = art('folhas'); for (let i = 0; i < 5; i++) fx.toss(F[0][i & 3], m.x + (i - 2) * 6, m.y - 4, { vx: (i - 2) * 0.9, vy: -2.4 - (i & 1), vr: 0.24, life: 34, g: 0.2 }); if (abs(volta(m.x - h.x)) < 20 && abs(h.y - m.y) < 26) h.hurt(m.x); } } b.marcas = b.marcas.filter(m => !m.fim);
    for (const o of b.ondas) { if (o.ar > 0) { o.ar--; if (o.ar % 5 === 0) fx.dust(o.x, yA, 1, '#ffd0f4'); if (!o.ar) sfx('whoosh', { vol: 0.5 }); continue; } o.t++; o.x += o.dir * 2.9; if (o.t % 3 === 0) { fx.dust(o.x, yA, 1, '#ffd0f4'); } if (o.t < 92 && abs(volta(o.x - h.x)) < 9 && h.y > yA - 10) h.hurt(o.x); } b.ondas = b.ondas.filter(o => o.t < 92);
    // o Kinhu contra o drone
    if (b.modo === 'some' || b.modo === 'avisa') return; const c = { x: b.x, y: b.y + 17, w: b.w, h: b.h };
    for (const s of h.shots) if (b.inv <= 0 && s.hits(c)) { s.mark(c, true); if (feriChefe(1, s.x, s.y) && b.modo === 'morre') return; }
    const q = contato(c, 6); if (q === 1 && b.modo !== 'cai') { h.bounce(7.4); S.voo = 0; if (feriChefe(2, b.x, b.y - 14) && b.modo === 'varre') { fx.text(b.x, b.y - 40, 'FREADA BRUSCA!', '#ffe070'); vai('tonto'); b.y = yA - 15; } } else if (q === 2 && b.modo === 'varre') h.hurt(b.x);
  }
  function morreChefe() {
    const h = S.h, b = S.ch, yA = S.m.arena.y; b.modo = 'morre'; b.hp = 0; b.marcas = []; b.ondas = []; h.inv = 400; sfx('bossdie'); KA.audio.stop(0.6); fx.hitstop(12); G.stats.kills++;
    S.cena = KA.co(function* () {
      yield () => h.ground; h.lock = true; h.vx = 0; const x0 = b.x, y0 = b.y;
      for (let i = 0; i < 100; i++) { b.x = x0 + sin(i * 0.5) * 6 + i * 0.3; b.y = y0 + (yA - 96 - y0) * min(1, i / 60) + sin(i * 0.23) * 6; b.r = RH + 5; b.rot = sin(i * 0.3) * 0.4; h.face = volta(b.x - h.x) < 0 ? -1 : 1; if (i % 9 === 0) { sfx('explode', { vol: 0.5 }); fx.burst(b.x + (fx.rnd() - 0.5) * 40, b.y + (fx.rnd() - 0.5) * 26, { n: 9, spd: 2.6 }); fx.shake(2, 8); } if (i % 4 === 0) fx.smoke(b.x, b.y - 6, { n: 1, size: 8, c: '#6a5a78' }); yield 1; }
      sfx('bigexplode'); fx.flash('#fff4e0', 16, 0.6); fx.shake(8, 34); fx.burst(b.x, b.y, { n: 40, spd: 5, life: 46, cols: ['#ffffff', '#ffe070', '#ff8130', '#f0a8e4'] }); for (let i = 0; i < 3; i++) fx.ring(b.x, b.y, 60 + i * 30, '#ffffff', 22, { wait: i * 5 });
      fx.toss(art('drone')[2][0], b.x, b.y, { vx: 1.6, vy: -5, vs: 0.045, vr: 0.24, life: 80, g: 0.22 }); for (let i = 0; i < 8; i++) solta(b.x + (i - 3.5) * 8, b.y); G.score(2000, b.x, b.y - 30); b.fim = true; S.ch = null; for (let i = 0; i < 46; i++) { S.olha = U.approach(S.olha, 0, 0.5); yield 1; }
      ui.banner('DRONE DEMITIDO!', { kind: 'slam', h: 26, t: 90, sfx: 'tada', fill: ['#ffffff', '#ffe49a', '#ffbf30', '#e8701a'] }); h.pose = 'cheer'; yield 80; h.pose = null; sfx('crash'); fx.shake(4, 30); yield 24;
      ui.say([['bia', 'susto', 'Kinhu, ele despencou bem dentro do *EXAUSTOR* do prédio!'], ['kinhu', 'normal', 'E isso é ruim?'], ['bia', 'tonto', 'Liga *todos os ventiladores* de uma vez. Segura a barba!']], { id: 'f7-vento0' }); yield 2;
      S.vento.on = true; S.vento.t0 = S.t + 260; S.arena = 2; S.papTeto = null; S.papSusto = 60; KA.audio.play('fase7'); sfx('gust'); bate(S.m.iPos, h.x, h.y); h.lock = false; h.inv = 60; S.feito[3] = 1; ui.banner(TRECHO[3].nome, { kind: 'slide', h: 20, t: 74, y: 62 }); trecho(3); yield 30; dica('duto', [['', 'SAÍDA DE AR: suba nela e voe!']], 300);
    });
  }

  /* =========================================================
     7. ITENS, PONTOS, DICAS E FINAL
     ========================================================= */
  function tickItens() {
    const h = S.h; if (h.dead || !h.visible) return;
    for (const q of S.m.it) {
      if (q.got || abs(q.y - h.y + 16) > 44) continue; const d = volta(q.x - h.x); if (abs(d) > 17 || q.y < h.y - 46 || q.y > h.y + 8) continue; q.got = true; const X = h.x + d;
      if (q.n === 'vale') { G.coin(1, X, q.y); S.pego.push(q.i); } else if (q.n === 'pao') { G.heal(1); fx.text(X, q.y - 14, 'PÃO DE QUEIJO!', '#ffe49a'); fx.burst(X, q.y, { n: 8, cols: ['#ffe49a', '#ffffff'], spd: 1.8 }); } else if (q.n === 'fig') { G.sticker(q.f); S.pego.push(q.i); fx.ring(X, q.y, 40, '#ffe070', 24); fx.burst(X, q.y, { n: 18, spd: 2.6, cols: ['#ffe070', '#ffffff', '#ff98bc'] }); fx.hitstop(5); }
    }
    for (const q of S.solto) { q.t++; if (q.t < 22) { q.vy += 0.2; q.x += q.vx; q.y += q.vy; } else { const dx = volta(h.x - q.x), dy = h.y - 18 - q.y, d = Math.hypot(dx, dy) || 1, v = 2 + (q.t - 22) * 0.25; q.x += (dx / d) * v; q.y += (dy / d) * v; if (d < v + 9) { q.fim = true; if (q.n === 'pao') { G.heal(1); fx.text(h.x, h.y - 46, 'PÃO DE QUEIJO!', '#ffe49a'); } else { G.coin(1, h.x, h.y - 20); G.stats.coins--; } } } } S.solto = S.solto.filter(q => !q.fim);
  }
  // salva: índice do ponto + o que já foi pego (para a conta dos vales fechar)
  function bate(i, x, y) { S.cpi = i; G.checkpoint({ i, pego: S.pego.slice() }, true); if (x !== undefined) { sfx('checkpoint'); fx.text(x, y - 58, 'PONTO BATIDO!', '#90f0a8', { life: 80, vy: -0.4 }); } }
  const dica = (id, l, t = 300) => { if (ui.seen.has('f7d-' + id)) return; ui.seen.add('f7d-' + id); S.dica = { id, l, t, k: 0 }; };
  function tickRota() {
    const h = S.h, p = h.ground && h.ride && h.ride.p; if (!p || S.cena) return;
    if (p.carro && !p.dito) ui.radios.length = 0; if (p.dica) dica(...p.dica); if (p.fala && !p.dito) { p.dito = 1; ui.radio(p.fala[0], p.fala[2], { emo: p.fala[1], id: 'f7-fala-' + p.i, y: p.fala[3] || 160 }); }
    if (p.neide !== undefined && !p.dito && abs(volta(p.x + p.neide - h.x)) < 60) { p.dito = 1; sfx('huh', { rate: 1.4 }); ui.radio('neide', 'Magrinho desse jeito, pendurado em prédio! Toma um *pão de queijo*, meu filho!', { emo: 'feliz', id: 'f7-neide', y: 160 }); S.solto.push({ n: 'pao', x: p.x + p.neide, y: p.y - 34, vx: volta(h.x - p.x - p.neide) > 0 ? 0.7 : -0.7, vy: -3.6, t: -14 }); }
    if (!p.mudo && p.i > S.m.cp[S.cpi].i) for (let q = p.an; q && q.i > S.m.cp[S.cpi].i; q = q.an) if (q.cp !== undefined && q.cp > S.cpi && q !== S.m.arena) { chegou(q, p); break; } // passou por cima do relógio: vale do mesmo jeito
    if (p.cp !== undefined && p.cp > S.cpi && !(p === S.m.arena && S.arena)) chegou(p, p);
    if (p === S.m.arena && !S.arena) { bate(S.m.iArena); introChefe(false); }
    if (p === S.m.topo && !S.fim) termina();
    S.sec = max(S.sec, p.sec);
  }
  // bate o ponto do relógio q (o Kinhu está na plataforma p) e abre o trecho, se for novo
  function chegou(q, p) {
    if (q === S.m.arena) return; const c = p === q ? p.x + p.cpx : p.x; bate(q.cp, c, p.y); fx.burst(c, p.y - 30, { n: 14, spd: 2.2, cols: ['#ffe070', '#90f0a8', '#ffffff'] }); const n = p.sec;
    if (!S.feito[n] && n > 0) { S.feito[n] = 1; ui.radios.length = 0; if (n < 5) ui.banner(TRECHO[n].nome, { kind: 'slide', h: 20, t: 74, y: 62 }); trecho(n); }
  }
  // o que cada trecho novo dispara
  function trecho(n) {
    if (G.log) G.log('trecho ' + n + ' ' + TRECHO[n].nome);
    if (n === 1) ui.radio('bia', 'Andaime do limpador de janelas. Se balançar, *acompanha o balanço*!', { id: 'f7-t1', y: 160 });
    if (n === 2) ui.radio('cida', 'Colaborador no toldo? O *RH* vê tudo. Cuidado com o *carimbo*, meu anjo!', { id: 'f7-t2', emo: 'malandro', y: 160 });
    if (n === 4) ui.radio('bia', 'O letreiro da empresa! Algumas letras estão *por um fio*. Literalmente.', { id: 'f7-t4', y: 160 });
    if (n === 5) arrancada();
  }
  // última parte: a papelada vira onda e não dá mais trégua
  function arrancada() {
    const h = S.h; S.sec = 5; if (S.corre) return; S.corre = 1; h.lock = true;
    S.cena = KA.co(function* () {
      yield () => h.ground; h.vx = 0; KA.audio.sfx('siren'); fx.shake(5, 60); const c0 = S.cy; if (!ui.seen.has('f7-onda')) sfx('roar', { vol: 0.5, rate: 0.7 }); const n = ui.seen.has('f7-onda') ? 46 : 96; novaOnda(1, n === 46 ? 250 : 330, 74); S.vaga.w = 125; // vem da esquerda e para bem na frente da câmera
      for (let i = 0; i < n; i++) { S.olha = U.ease.inOut(min(1, i / 45)) * 92; S.pap += ((h.y + 118) - S.pap) * 0.08; if (i % 12 === 0) sfx('paper'); moveOnda(S.vaga); h.face = volta(S.vaga.x - h.x) < 0 ? -1 : 1; yield 1; }
      ui.say([['bia', 'grito', 'A papelada virou uma *ONDA*! Corre, Kinhu, *CORRE*!'], ['kinhu', 'grito', 'NÃO CARIMBA EEEEU!']], { id: 'f7-onda' }); yield 2;
      ui.banner('CORRE!', { kind: 'zoom', h: 40, t: 60, fill: ['#ffffff', '#ffe070', '#ff8130', '#e23040'] }); KA.audio.tempo && KA.audio.tempo(1.12); for (let i = 0; i < 16; i++) { S.olha = 92 * (1 - i / 15); yield 1; } S.olha = 0; h.lock = false; S.papOn = true; if (S.vaga) S.vaga.t = max(S.vaga.t, 268); S.vagaN = 0; S.vagaT = by(480, 385, 312); // a onda da cena se desfaz e a primeira de verdade vem logo atrás (pouco mais de um segundo)
    });
  }
  function termina() {
    const h = S.h; S.fim = 1; S.fimT = S.t; S.relo = G.clock(); h.lock = true; h.auto = null; h.inv = 0; G.clearing = true; S.dica = null; ui.radios.length = 0; if (S.lp) S.lp.set({ vol: 0 }); if (S.lv) S.lv.set({ vol: 0 });
    S.cena = KA.co(function* () {
      KA.audio.stop(0.8); sfx('land'); fx.shake(4, 16); fx.dust(h.x, h.y, 10); h.vx = 0; h.pose = 'duck'; const p0 = S.pap; // a onda bate no beiral e explode em papel picado
      for (let i = 0; i < 60; i++) { const q = U.ease.inQuad ? U.ease.inQuad(min(1, i / 44)) : min(1, i / 44); S.pap = U.lerp(p0, S.m.topo.y + 34, q); S.vaga = T.vaga = { x: h.x, a: i < 44 ? 26 * q : 26 * (1 - (i - 44) / 16), w: 190, dir: 1, t: 0 }; if (i === 44) { sfx('splash'); sfx('impact'); fx.shake(8, 40); fx.flash('#ffffff', 12, 0.4); const F = art('folhas'); for (let k = 0; k < 46; k++) fx.toss(F[k % 3][k & 3], h.x + (k - 23) * 13, h.y + 26, { vx: (fx.rnd() - 0.5) * 3, vy: -5 - fx.rnd() * 5, vr: (fx.rnd() - 0.5) * 0.5, life: 130 + fx.rnd() * 60, g: 0.1, r: RH + 22 + fx.rnd() * 20 }); } yield 1; }
      S.vaga = T.vaga = null; for (let i = 0; i < 70; i++) { S.pap += 0.9 + i * 0.05; yield 1; } h.pose = 'cheer'; KA.audio.play('vitoria'); fx.confetti(60); for (let i = 0; i < 3; i++) { fx.burst(h.x + (i - 1) * 60, h.y - 60 - (i & 1) * 20, { n: 22, spd: 3, cols: [['#ffe070', '#ffffff'], ['#f0a8e4', '#ffffff'], ['#90f0a8', '#ffffff']][i], life: 44 }); sfx('fireworks', { vol: 0.6 }); yield 22; }
      ui.say([['kinhu', 'feliz', 'CONSEGUI! Eu tô no topo de um prédio de *72 andares*!'], ['kinhu', 'susto', '...Eu tô no *TOPO* de um prédio de *72 ANDARES*.'], ['farofa', 'feliz', 'Au!'], ['bia', 'serio', 'A janela acesa é a *DIRETORIA*. O Sr. Catraca está lá dentro. E faltam *10 minutos* pras seis!']], { id: 'f7-fim' }); yield 6;
      h.pose = null; h.auto = { right: true }; h.face = 1; yield 34; G.phaseClear({ trans: 'kinhu' }); yield 600;
    });
  }

  /* ---------- quem trabalha ali dentro comenta a cena (um balão por vez, cada frase uma vez por partida) ---------- */
  const PAPO = {
    0: ['VOCÊ TÁ NO MUDO!', 'É O ESTAGIÁRIO NOVO?', 'PODIA SER UM E-MAIL!', 'MÃE, TÔ EM REUNIÃO!', 'ELE TEM CRACHÁ?'],
    1: ['ESSA OBRA ACABA QUANDO?', 'JÁ LAVOU ESSA JANELA?'],
    2: ['VAMOS ALINHAR ISSO?', 'ABRAÇO COLETIVO!', 'CADÊ O SEU FEEDBACK?', 'ENTRA! TEM BOLO!'],
    4: ['APAGA ESSA LUZ, MOÇO!', 'EU MORO AQUI AGORA.'],
    5: ['ISSO É UM ESTAGIÁRIO?', 'GOSTEI DA PROATIVIDADE!', 'QUEM PEDIU O LANCHE?', 'SUBIU RÁPIDO, HEIN!'],
  };
  function tickPapo() {
    const h = S.h, b = S.balao; if (b && ++b.t > 140) { S.balao = null; S.balT = 150; } if (S.balT > 0) { S.balT--; return; } if (S.balao || S.t % 6 || S.cena || S.ch || S.car || S.fim || S.acende > 0 || h.dead || ui.radios.length || ui.banners.length || -h.y > HTOPO - 130) return;
    let i = 0; while (i < 5 && -h.y > ANDARES[i + 1] * AND) i++; const L = T.PESSOAS[i], F = PAPO[i], n = F ? F.findIndex((s, k) => !ui.seen.has('f7b-' + i + k)) : -1; if (n < 0 || !L) return;
    const y0 = -ANDARES[i + 1] * AND, y1 = -ANDARES[i] * AND; let m = null, d0 = 92;
    for (const [a, j] of L) for (let v = 0; v < 2; v++) { const x = (((a + 0.5) / 7 + v) / 2) * P, d = volta(x - h.x), y = y0 + (round(((h.y - 60 - y0) / AND - j) / 3) * 3 + j) * AND + 44; if (abs(d) < 26 || abs(d) > d0 || y < y0 || y > y1 - 40 || y - S.cyi < 66 || y - S.cyi > 150) continue; d0 = abs(d); m = { x, y }; }
    if (m) { ui.seen.add('f7b-' + i + n); S.balao = { x: m.x, y: m.y, s: F[n], t: 0 }; sfx('huh', { vol: 0.25, rate: 1.1 + (n % 3) * 0.2 }); }
  }
  function pintaBalao() { const b = S.balao; if (!b) return; const q = T.proj(b.x, b.y, T.R); if (q.back || q.y < 62 || q.y > H - 12 || S.fim) { b.t = max(b.t, 139); return; } if (abs(q.th) > 0.72 || S.acende > 0 || -S.h.y > HTOPO - 130) b.t = max(b.t, 132); /* perto da beirada da torre o balão se fecha */ T.balao(b.s, q.x, q.y, b.t < 8 ? U.ease.outBack(b.t / 8) : b.t > 132 ? (140 - b.t) / 8 : 1); }

  /* =========================================================
     8. CÂMERA
     ========================================================= */
  function camera(ja) {
    const h = S.h; if (h.dead) return; let olha = S.olha; if (h.ground && !S.cena && !h.lock && abs(h.vx) < 0.1) { const I = KA.input, k = I.down('up') ? -1 : I.down('down') ? 1 : 0; S.olhaT = k ? S.olhaT + 1 : 0; S.olhaV = U.approach(S.olhaV, k && S.olhaT > 26 ? k * 38 : 0, 2.4); } else S.olhaV = U.approach(S.olhaV, 0, 3); olha += S.olhaV;
    const ty = h.y - 151 + olha; if (ja) { S.cy = ty; S.cyi = round(ty); return; }
    if (S.car) { const y = S.m.tri.Y[S.car.s | 0]; S.cy += U.clamp((y * 0.7 + S.car.y * 0.3 - 149 + olha - S.cy) * 0.18, -9, 9); S.cyi = round(S.cy); return; }
    if (S.voa !== null) { S.cy += U.clamp((S.base - 156 - S.cy) * 0.2, -9, 9); S.cyi = round(S.cy); return; }
    if (S.arena === 1) { S.cy += U.clamp((min(S.m.arena.y, h.y + 74) - 151 + olha - S.cy) * 0.1, -7, 8); S.cyi = round(S.cy); return; } // na luta a câmera fica no palco: subir num toldo não pode esconder o drone
    if (h.ground) S.cy += U.clamp((ty - S.cy) * 0.12, -7, 8); else { const q = h.y - S.cy; if (h.vy < -7.5) S.cy += U.clamp((ty - S.cy) * 0.16, -11, 0); else if (q < 88) S.cy += (q - 88) * 0.3; else if (q > 162) S.cy += q - 162; }
    S.cyi = round(S.cy);
  }
  // GRITO: varre os bichos da frente, assusta a papelada e o drone
  function grito() {
    const h = S.h; if (!G.scream(192, U.clamp(h.y - S.cyi - 20, 30, 190))) return; h.pose = 'scream'; S.gritoT = 34; S.papSusto = 110;
    for (const e of S.m.en) if (!e.morto && e.w && !e.imune && !TIPO[e.tipo].imune && abs(volta(e.x - h.x)) < 240 && abs(e.y - h.y) < 150) derrota(e, U.sign(volta(e.x - h.x)) || 1, { txt: 'AAAH!' });
    if (S.car) for (const o of S.m.tri.obs) if (!o.hit && o.n === 'caixa' && o.s > S.car.s && o.s < S.car.s + 420) { estoura(o); G.score(100); }
    if (S.ch) { S.ch.marcas = []; S.ch.ondas = []; if (S.ch.modo !== 'some' && S.ch.modo !== 'avisa') feriChefe(3, S.ch.x, S.ch.y); }
  }

  /* =========================================================
     9. CENA
     ========================================================= */
  function comeca(o) {
    T.vaga = null;
    const m = mapa(), cp = o.cp || null, i = cp ? U.clamp(cp.i | 0, 0, m.cp.length - 1) : 0, p = m.cp[i];
    S = { t: 0, m, at: [], sec: p.sec, cpi: i, pego: cp && cp.pego ? cp.pego.slice() : [], solto: [], bando: [], vento: { on: i >= m.iPos, t0: 120 }, ve: { f: 0, dir: 1 }, arena: i >= m.iPos ? 2 : 0, feito: { [p.sec]: 1 }, dip: 0, ch: null, cena: null, nPorta: 0, nRec: 0, olha: 0, olhaV: 0, olhaT: 0, giro: 0, voo: 0, gritoT: 0, acesas: 0, parar: 0, acende: 0, balao: null, balT: 60, vaga: null, vagaT: 0, pap: p.y0 + (i ? 236 : 300), papV: 0, papOn: i > 0, papSusto: 90, papTeto: null, dica: null, fl: [], car: null, carFeito: i > m.iEst, voa: null, base: 0, fogos: [] };
    if (i === m.iPos) { S.sec = 3; S.feito[3] = 1; } for (const q of S.pego) if (m.it[q]) m.it[q].got = true; if (S.vento.on) { m.exaustor.k = 1; m.exaustor.r.off = false; }
    S.w = { solids(x0, y0, x1, y1) { const cx = (x0 + x1) / 2, out = []; for (const q of S.at) { const r = q.r; if (r.off || q.y > y1 || q.y + 10 < y0 || (S.arena < 2 && q.y < m.arena.y - 100)) continue; if (q.w >= P) { r.x = cx - 700; r.w = 1400; } else { const d = volta(q.x - cx); if (abs(d) > (x1 - x0) / 2 + q.w / 2) continue; r.x = cx + d - q.w / 2; } r.y = q.y; out.push(r); } return out; },
      get gravity() { return S.voo && S.h.vy < 0 && !(KA.input.down('a') && !S.h.lock) ? 0.516 : 1; }, wind: 0 }; // na mola a subida é sempre igual
    S.h = new KA.Hero(S.w, p.x0 + (p.w >= P ? 0 : p.nasce !== undefined ? p.nasce : -(p.cpx || 0) * 0.5), p.y0, { look: 'kinhu7' }); S.h.ground = true; G.stats.coinsTotal = m.total; if (cp) G.stats.coins = S.pego.filter(q => m.it[q].n === 'vale').length; else G.stats.coins = 0;
    const r = U.rng(77); for (let k = 0; k < 16; k++) S.fl.push({ a: r() * P, dy: r() * 80, r: RH + 30 + r() * 70, v: 0.6 + r() * 1.2, f: r.int(3), q: r() * 6 });
    camera(true); tickPlats(); S.lp = KA.audio.loop('flood', { vol: 0 }); S.lv = KA.audio.loop('windloop', { vol: 0 }); S.lc = KA.audio.loop('motor', { vol: 0 });
    KA.audio.play('fase7');
  }
  const grande = (s, o) => ui.big(s, Object.assign({ h: 30, th: 0.25, lw: 2, ext: ['#8a2a12', '#5a1a0c'], wob: 0.4 }, o)); // mesma receita do ui.banner, para já ficar na memória
  const RADIOS = 'bia:normal bia:susto cida:malandro neide:feliz vera:susto catraca:bravo'; // rostos do rádio, que aparecem com o jogo correndo (os dos diálogos podem nascer na hora: o jogo está parado)
  KA.scene('fase7', {
    pausable: true,
    preload() { return [...T.fundoArte, ...T.arte].map(n => () => KA.art.get(n)).concat(KA.heroTasks('kinhu7'), KA.heroActor('kinhu7').tasks(['walk'], [180, 0]), KA.heroActor('kinhu7').tasks(['scream', 'cheer'], [62, -62]), KA.item.preload(), [0, 1, 2, 3, 4, 5, 6, 7].map(k => () => mapa().p.forEach((p, i) => { if (i % 8 !== k) return; if (p.tipo === 'letra') T.letraArte(p.l, p.tom || 0); else if (p.tipo !== 'oculta') T.plat(p.tipo + (p.que !== undefined ? '!' : ''), min(p.w, P)); })), TRECHO.slice(1, 5).map(t => t.nome).concat('MALOTE EXPRESSO', 'LETREIRO ACESO!').map(s => () => grande(s, { h: 20 })), VIGAS.map(w => () => T.plat('trave', w)), RADIOS.split(' ').map(s => () => { const [w, e] = s.split(':'); for (const f of [0, 1]) KA.portrait(w, e, f, 28); })); },
    init(o) {
      const ci = (o && o.cp && o.cp.i) || 0; mole = o && o.retry ? (ci === moleCp ? min(4, mole + 1) : 1) : 0; moleCp = ci;
      comeca(o || {}); if (mole === 3) ui.radio('bia', 'Respira! Falei com o prédio: ele vai esperar *um pouquinho mais* por você.', { id: 'f7-mole' + ci }); const h = S.h; if (S.cpi === S.m.iArena) { S.papOn = true; introChefe(true); return; }
      if (S.cpi === S.m.iFim) { S.papOn = false; h.lock = true; S.cena = KA.co(function* () { yield 24; arrancada(); }); return; }
      if (S.cpi > 0) return;
      h.lock = true; S.cena = KA.co(function* () {
        yield 16; sfx('whoosh'); if (!ui.seen.has('f7-ini')) { S.olha = 0; for (let i = 0; i < 30; i++) { S.olha = 46 * U.ease.inOut(i / 29); if (i % 10 === 0) sfx('paper'); S.pap = h.y + 300 - i * 5; yield 1; } fx.shake(3, 40); }
        ui.say([['bia', 'susto', 'Kinhu! O Sr. Catraca soltou a *PAPELADA*: três anos de advertências, tudo *de uma vez*!'], ['kinhu', 'susto', 'E ela tá subindo por fora do prédio?! Nem *EU* queria estar aqui fora!'], ['bia', 'serio', 'Dá a *volta na torre* e não para de subir. São só *72 andares*!'], ['kinhu', 'grito', 'SÓ?!']], { id: 'f7-ini' }); yield 2;
        for (let i = 0; i < 14; i++) { S.olha = 46 * (1 - i / 13); yield 1; } S.olha = 0; h.lock = false; S.pap = h.y + 170; S.papOn = true; S.papSusto = by(200, 130, 80); dica('ini', [['lr', 'dar a volta na torre'], ['a', 'pular']], 420);
      });
    },
    exit() { T.vaga = null; if (S) { for (const l of [S.lp, S.lv, S.lc]) if (l) l.stop(); if (KA.audio.tempo) KA.audio.tempo(1); } },
    update() {
      const h = S.h, I = KA.input; S.t++; if (S.dica && !ui.radios.length && ++S.dica.k > S.dica.t) S.dica = null;
      if (h.dead) { h.update(); return; }
      tickVento(); tickPlats();
      if (S.cena) { S.cena.update(); if (S.cena && S.cena.done) S.cena = null; }
      if (S.gritoT > 0 && --S.gritoT === 0) h.pose = null;
      const p = portaPerto(); if (p && !h.lock && I.pressed('up')) atravessa(p);
      tickResgate(); if (S.car) tickCarro(); else if (!S.entra && h.visible && S.voa === null) h.update(); else { h.t++; h.shots = []; }
      if (h.ground || h.vy > 0) S.voo = 0; if (h.ground) S.sopro = 0;
      if ((!h.lock || S.car) && !h.dead && I.pressed('c')) grito();
      molas(); tickFogos(); tickPapo(); tickBichos(); tickChefe(); tickItens(); tickRota(); tickPapelada(); camera();
      for (const b of S.bando) { b.t++; b.x += b.v; b.y += b.vy; } S.bando = S.bando.filter(b => b.t < b.vida);
      if (G.stress >= 100 && !S.cena) dica('grito', [['c', 'GRITO! Limpa a tela']], 260);
    },
    draw(g) { desenha(g); },
    focus() { return [192, U.clamp(S.h.y - S.cyi - 18, 20, 200)]; },
    bot() { return robo(); },
  });
  KA.f7 = () => S; // usado só pelas ferramentas de teste
  // clipe gigante: encostou, voou
  function molas() {
    const h = S.h; if (h.lock || h.dead || h.vy < 0) return; const e = S.m.est; if (!S.carFeito && !S.car && !S.cena && abs(volta(e.x + e.carro - h.x)) < 17 && h.y > e.y - 27 && h.y < e.y + 3) { embarca(e); return; }
    for (const p of S.at) if (p.mola && !p.r.off) { const x = h.x + volta(p.x + p.mola.dx - h.x); if (abs(x - h.x) < 14 && h.y > p.y - 27 && h.y < p.y + 3) { h.x += (x - h.x) * 0.6; h.y = p.y - 24; lanca(p.mola.v); p.mt = 26; sfx('spring'); fx.ring(x, p.y - 24, 20, '#ffe890', 12); if (p.mola.fim) { sfx('rocket'); S.salto = 1; fx.shake(4, 20); } else S.salto = 0; } }
  }

  /* =========================================================
     10. DESENHO
     ========================================================= */
  let gradil = null;                                                                         // guarda-corpo da gôndola (desenhado na frente do Kinhu)
  const fazGradil = () => { const b = new KA.Bmp(104, 27), Z = PAL.metal; for (const y of [0, 11]) { b.rect(0, y, 104, 1, Z[4]); b.rect(0, y + 1, 104, 1, Z[2]); b.rect(0, y + 2, 104, 1, Z[0]); } for (const x of [0, 34, 68, 101]) { b.rect(x, 0, 1, 27, Z[4]); b.rect(x + 1, 0, 1, 27, Z[2]); b.rect(x + 2, 0, 1, 27, Z[0]); } return b; };
  function pintaPlat(p) {
    if (p.tipo === 'oculta' || p.k <= 0) return; const g = KA.gfx, t = S.t, y = p.y + (p.cai || 0) + (p.dip || 0), sy = T.proj(p.x, y, T.RO).y; if (sy < -60 || sy > H + 90) return;
    const an = T.ang(p.x), z = cos(an) * RH, anel = p.w >= P, treme = (p.que > 0 && !p.q2) || (p.av && p.k === 1) ? ((t >> 1) & 1 ? 1.4 : -1.4) : 0, x = p.x + treme;
    if (p.l) { const on = S.acende > 0 ? true : !(p.q2 > 0) && !(p.que > 0 && (t >> 2) & 1) && !(p.av && (t >> 3) & 1) && !(p.falha && S.t % 97 < 9), q = (t >> 3) & 1; if (abs(an) < 1.75) poe(z, () => T.letra(p.l, x, y, 60, { on, q, tom: p.tom, k: p.k })); return; }
    const a = T.plat(p.tipo + (p.que !== undefined ? '!' : ''), min(p.w, P)), r1 = a.r1 || T.RO, r0 = a.r0 || T.R;
    const faz = part => { const s = Object.assign({}, a, { x, y, w: p.w, part }); if (p.k < 1) s.r1 = r0 + (r1 - r0) * p.k; if (a.tops) s.top = a.tops[floor(p.gira || 0) & 3]; T.slab(s); };
    if (anel) { tras.push({ z: -1e9, f: () => faz('costas') }); frente.push({ z: -1e9, f: () => faz('frente') }); }
    else { const m = p.w / 2 / RH; if (abs(an) + m > 1.15) tras.push({ z, f: () => faz('costas') }); if (abs(an) - m < 1.62) frente.push({ z, f: () => faz('frente') }); if (abs(an) < 1.4) S.somb.push([p.x, p.w * 0.96, y + a.h, p.tipo === 'mastro' ? 9 : 26 * p.k]); }
    // acessórios
    if (p.tipo === 'gondola') { const e = p.w / 2 - 5; for (const s of [-e, e]) { const q = T.proj(p.x + s, y, T.RO - 3); (q.back ? tras : frente).push({ z: q.z - 4, f: () => T.cabo(p.x + s, y - 420, y - 4, T.RO - 3) }); } if (abs(an) < 1.5) frente.push({ z: T.RO + 2, f: () => T.shell(gradil || (gradil = fazGradil()), p.x, y - 25, p.w, 27, T.RO - 1, {}) }); }
    if (p.con && p === p.con.a) pintaContrapeso(p.con);
    if (p.mola) poeSpr(art('clipe'), p.x + p.mola.dx, y + 1, RH, { dz: -1, sy: p.mt > 0 ? 1 + sin(p.mt * 0.7) * 0.035 * p.mt : 1, sx: p.mt > 0 ? 1 - sin(p.mt * 0.7) * 0.014 * p.mt : 1, s: p.mola.fim ? 1.25 : 1 });
    if (p.band !== undefined) { const v = S.ve, A = art('band'), on = abs(v.f) > 0.15 || v.aviso; poeSpr(on ? A[1 + ((t >> (v.aviso ? 3 : 2)) & 3)] : A[0], p.x + p.band, y + 1, RH - 11, { dz: 10, flip: on ? v.dir < 0 : false }); }
    if (p.cpx !== undefined && !anel) { const b = p.cp <= S.cpi; poeSpr(KA.item.get(b ? 'pontoOk' : 'ponto', t), p.x + p.cpx, y, RH - 10, { dz: 9 }); }
  }
  // cabos e roldanas do contrapeso
  function pintaContrapeso(k) { const g = KA.gfx, a = k.a, b = k.b, y0 = a.y0 - 128, r = T.RO - 12; for (const p of [a, b]) for (const s of [-30, 30]) { const q = T.proj(p.x + s, p.y, r); if (!q.hid) (q.back ? tras : frente).push({ z: q.z - 4, f: () => { const c = T.proj(p.x, y0 + 74, r), d = T.proj(p.x + s, p.y - 2, r); g.line(d.x, d.y, c.x, c.y, '#a8b4cc'); } }); } for (const p of [a, b]) { const q = T.proj(p.x, y0, r); if (q.hid) continue; (q.back ? tras : frente).push({ z: q.z - 3, f: () => { T.cabo(p.x, y0, y0 + 74, r); g.disc(q.x, q.y, 7, '#2a3048'); g.disc(q.x, q.y, 5, '#ffbf30'); g.disc(q.x - 1, q.y - 1, 3, '#ffe890'); const c = k.d * 0.2 * (p === a ? 1 : -1); g.line(q.x - cos(c) * 5, q.y - sin(c) * 5, q.x + cos(c) * 5, q.y + sin(c) * 5, '#8a4a08'); } }); } frente.push({ z: cos(T.ang((a.x + b.x) / 2)) * RH - 6, f: () => { let o = null; for (let i = 0; i <= 8; i++) { const q = T.proj(U.lerp(a.x, b.x, i / 8), y0 - 7, r); if (o && !q.back && !o.back) g.line(o.x, o.y, q.x, q.y, '#a8b4cc'); o = q; } } }); }
  // o que fica colado na parede: portas, cartazes
  function pintaParede() {
    const h = S.h, pt = portaPerto();
    for (const p of S.at) {
      const o = p.porta; if (!o) continue; const x = p.x + o.dx, sy = T.proj(x, p.y, T.R).y; if (abs(T.ang(x)) > 1.6 || sy < -20 || sy > H + 80) continue;
      if (!o.segredo || o.vista) T.shell(o.ab > 0.4 ? art('porta').v : art('porta').f, x, p.y - 60, 46, 60, T.R, { lit: o.ab > 0.4 ? 1 : 0.35 });
      if (o.segredo) { const q = o.queda || 0; if (q < 60) T.shell(art('cartaz'), x + (q ? sin(q * 0.3) * 8 : 0) + ((S.t % 210) < 14 ? sin(S.t) * 1.5 : 0), p.y - 66 + q * q * 0.09, 65, 66, T.R + 3, { lit: 0.3 }); }
    }
    for (const c of S.m.deco) if (abs(T.ang(c.x)) < 1.6 && abs(c.y - S.cyi - 100) < 200) { const A = art(c.n); T.shell(c.gira ? A[floor(S.t * (S.vento.on ? 0.34 + abs(S.ve.f) * 0.4 : 0.03) + c.x) & 3] : c.anda ? A[(S.t >> c.anda) & 1] : A, c.x, c.y, c.w, c.h, T.R + 1, { lit: c.brilho ? 0.9 : 0.2 }); }
    for (const e of S.m.en) if (e.tipo === 'cartaz' && !e.morto && e.w && abs(T.ang(e.x)) < 1.5) { const q = e.cai || 0; T.shell(art('cartaz'), e.x + (q ? sin(q * 0.3) * 8 : 0), e.p.y - 66 + q * q * 0.09, 65, 66, T.R + 3, { lit: 0.3 }); }
    return pt;
  }
  function pintaHeroi(g) {
    const h = S.h, act = h.actor, cam = { ix: h.x - 192, iy: S.cyi - round((h.ground && h.ride && h.ride.p && h.ride.p.dip) || 0) };
    if (S.car && !h.dead) { pintaNoCarro(g); return; }
    if (S.voa !== null) { const k = S.voa, q = T.proj(h.x, h.y, RH + 176 * sin(PI * k)); g.sprEx(act.at('scream', S.t, 62), q.x, q.y - 20 * q.s, { s: q.s, rot: -TAU * 2 * U.smooth(k) }); return; } // cresce na direção da tela, dá duas voltas e cai
    if (S.entra) { const e = S.entra, q = T.proj(h.x, h.y, e.r); g.sprEx(act.at('walk', S.t * 1.1, e.yaw), q.x, q.y + 1, { s: q.s, tint: ['#100818', U.clamp(e.k, 0, 0.85)] }); return; }
    const sh = h.shots; h.shots = []; h.draw(g, cam); h.shots = sh;
    for (const s of sh) { const q = T.proj(s.x, s.y, RH + 2); if (!q.back) KA.item.draw(g, 'chinelo', q.x, q.y, s.t); }
  }
  function pintaBando() { const A = art('pombo').voa; for (const b of S.bando) poeSpr(A[(b.t >> 2) & 3], b.x, b.y, b.r, {}); }
  function pintaChefe(g) {
    const b = S.ch; if (!b) return; const A = art('drone'), t = S.t, q = T.proj(b.x, b.y, b.r), yA = S.m.arena.y;
    if (!q.hid) { const i = q.back ? 5 : b.modo === 'varre' || b.modo === 'avisa' ? (b.dir > 0 ? 4 : 0) : U.clamp(2 - round(q.th * 1.7), 0, 4); poe(q.z, () => T.spr(A[i][(t >> 1) & 1], b.x, b.y, b.r, { p: q, rot: b.rot, tint: b.inv > 0 && (b.inv >> 2) & 1 ? ['#ffffff', 0.75] : undefined })); if (!q.back && b.modo !== 'tonto') poe(cos(q.th) * RH - 2, () => T.pe(b.x, yA, 40, 0.3)); }
    for (const m of b.marcas) { const av = by(72, 56, 42), n = m.t - av; poe(cos(T.ang(m.x)) * RH - 1, () => T.alvo(m.x, m.y, 18, m.t, m.t < 10 ? 2 - m.t / 10 : 1)); if (n > 0) { const k = n / 20, x = U.lerp(m.bx, m.x, k), y = U.lerp(m.by, m.y - 4, k) - 34 * sin(PI * k); poeSpr(art('folhas')[0][(m.t >> 1) & 3], x, y, RH + 3, { s: 1.5, rot: m.t * 0.3 }); } }
    if (b.modo === 'trava' || (b.modo === 'mira' && b.t > 10)) poe(RH - 1, () => T.alvo(b.modo === 'trava' ? b.mx : b.x, yA, 30, b.modo === 'trava' ? t * 2 : t));
    for (const o of b.ondas) { const F = art('folhas'), u = o.ar > 0 ? t : o.t, k = o.ar > 0 ? 0.5 + 0.5 * (1 - o.ar / by(60, 46, 30)) : 1; for (let i = 0; i < 4; i++) poeSpr(F[i & 1 ? 0 : 2][((u >> 2) + i) & 3], o.x - o.dir * i * 7 + (o.ar > 0 ? ((t >> 1) & 1) * 2 - 1 : 0), yA - 4 - (4 - i) * 4 * k * abs(sin(u * 0.4 + i)), RH + 4, { rot: u * 0.2, s: 0.9 + k * 0.35 }); if (o.ar > 0 && (o.ar >> 2) & 1) poe(RH + 30, () => { const q = T.proj(o.x, yA - 34, RH); if (!q.back) g.text(o.dir > 0 ? '►' : '◄', q.x, q.y, '#ff5a48', { align: 'center', outline: true }); }); }
    if (b.modo === 'avisa') { const y = T.proj(S.h.x, b.y, RH).y, esq = b.dir > 0; if ((b.t >> 2) % 3) frente.push({ z: 900, f: () => { g.sprEx(art('seta'), esq ? 46 + (b.t & 3) : W - 34 - (b.t & 3), y, { flip: esq, s: 1.3 }); const s = b.alta ? 'ABAIXA!' : 'PULA!', K = tecla(b.alta ? 'down' : 'a'), w = KA.font.width(s), kw = KA.font.width(K) + 8, x = esq ? 72 : W - 62 - w - kw; g.text(s, x, y - 4, '#ffe070', { outline: true }); ui.key(g, K, x + w + 5, y - 7, (b.t >> 3) & 1); } }); }
  }
  // a casinha da DIRETORIA no meio da cobertura (longe da beirada: precisa de conta própria)
  function pintaCasa(g, cy) { const p = S.m.topo, dy = p.y - T.ew; if (dy < -230 || dy > 400) return; const th = T.ang(S.m.fim.x0 + 60), r = 36, s = T.F / (T.DC - r * cos(th)), x = T.CX + r * sin(th) * s, y = T.EYE + dy * s; frente.push({ z: dy > 0 ? -5e8 : -3e9, f: () => { const k = (S.t >> 5) & 1; g.sprEx(art('casa')[k], x, y, { s }); g.text('DIRETORIA', x + 24 * s, y - 107 * s, k ? '#fff4c0' : '#ffd860', { align: 'center', shadow: '#8a2a12' }); } }); }
  function pintaFolhas() { const F = art('folhas'), t = S.t; if (S.pap > S.cyi + H + 100) return; for (const f of S.fl) { const x = f.a + t * f.v, y = S.pap - 14 - U.mod(f.dy + t * 0.35 * f.v, 96) + sin(t * 0.05 + f.q) * 8; poeSpr(F[f.f][((t >> 3) + f.f) & 3], x, y, f.r, { rot: sin(t * 0.03 + f.q) * 1.4 }); } }
  function desenha(g) {
    const h = S.h, cx = h.x, cy = S.cyi, t = S.t, hh = -(cy + 110), m = T.mood(hh / HTOPO), yaw = (-cx / RH) * 0.6;
    T.sky(m, { yaw, alt: 150 + max(0, hh) * 0.34, t, sea: 1080 }); pintaFogos(g);
    T.begin(cx, cy, { amb: m.amb, sun: m.sun, ang: U.angDiff(0, PI - U.angDiff(yaw, T.sunAz)), fill: 0.22, glint: 0.62 * (1 - m.k * 0.55), rim: 0.5 }); T.haze = m.sky[3]; T.haze2 = C.mix(m.sky[3], '#201030', 0.6);
    const lz = [0, 1, 2].map(i => min(300, (m.amb[i] + m.sun[i] * 0.7) * 256)), mar = S.pap - cy < H + 210; tras.length = frente.length = 0; S.somb = [];
    for (const p of S.at) pintaPlat(p);
    pintaTrilho(); for (let i = 1; i < PAREDES.length; i++) { const y = -PAREDES[i].a * AND; if (y - cy > -60 && y - cy < H + 60) { const a = T.plat('cornija', P); tras.push({ z: -2e9, f: () => T.slab(Object.assign({}, a, { x: 0, y, w: P, part: 'costas' })) }); frente.push({ z: -2e9, f: () => T.slab(Object.assign({}, a, { x: 0, y, w: P, part: 'frente' })) }); } }
    for (const q of S.m.it) if (!q.got && abs(q.y - h.y) < 250) poeSpr(KA.item.get(q.n === 'fig' ? 'figurinha' : q.n, t + q.i * 5), q.x, q.y + sin(t * 0.08 + q.i) * 1.5, q.n === 'fig' && q.f === 2 ? T.R + 6 : RH);
    for (const q of S.solto) poeSpr(KA.item.get(q.n || 'vale', t), q.x, q.y, RH + 2);
    for (const e of S.m.en) if (!e.morto && e.w && abs((e.p ? e.p.y : e.y) - h.y) < 300) TIPO[e.tipo].pinta(e);
    pintaBando(); pintaChefe(g); if (mar) pintaFolhas(); pintaCasa(g, cy);
    if (mar) { T.papelada(S.pap, t, 'costas', lz); if (T.vaga) { T.crista(S.pap + 20, t, 262, lz, 1.4, 0.62, true); T.crista(S.pap + 14, t, 214, lz, 0.9, 0.7, true); } }
    tras.sort((a, b) => a.z - b.z); for (const q of tras) q.f();
    const secs = []; for (const q of PAREDES) { const y1 = q.a ? -q.a * AND : 1e5, y0 = -q.b * AND; if (y1 > cy - 40 && y0 < cy + H + 80) secs.push({ y0, y1, out: art(q.out), inn: art(q.inn), glow: m.on }); } T.wall(secs);
    const pt = pintaParede(); pintaBalao(); for (const s of S.somb) T.shadow(s[0], s[1], s[2], s[3], 0.5);
    frente.sort((a, b) => a.z - b.z); let feito = false; for (const q of frente) { if (!feito && q.z > RH + 1.5 && S.voa === null) { feito = true; heroiEmCena(g, pt); } q.f(); } if (!feito) heroiEmCena(g, pt);
    for (const p of fx.list) { if (p.wait > 0) continue; if (p.scr) { fx._one(g, p, p.x, p.y, 1); continue; } const q = T.proj(p.x, p.y, p.r || RH + 3); if (q.hid || (q.back && !p.r)) continue; fx._one(g, p, q.x, q.y, q.s); }
    if (S.salto && h.vy < -1 && !h.ground) { g.speedLines(192, h.y - cy - 20, 74, 26, '#fff4d8', t >> 1, 0.55); if (t % 3 === 0) fx.add({ x: h.x + (fx.rnd() - 0.5) * 18, y: h.y, vy: 1.2, life: 26, size: 6, kind: 'smoke', c: '#ffe0b0' }); }
    if (mar) { T.papelada(S.pap, t, 'frente', lz); T.crista(S.pap + 8, t, 172, lz, 0.5, 0.8); T.crista(S.pap + 16, t, 214, lz, 0.9, 0.9); T.crista(S.pap + 28, t, 262, lz, 1.4, 1); }
    pintaHud(g);
  }
  function heroiEmCena(g, pt) {
    const h = S.h; if (h.ground && h.visible && !S.entra) T.pe(h.x, h.y, 20, 0.45); pintaHeroi(g);
    if (pt && !h.lock) { const x = pt.x + pt.porta.dx, q = T.proj(x, pt.y - 72, RH), b = round(sin(S.t * 0.12) * 2); ui.key(g, tecla('up'), q.x - 6, q.y - 8 + b, (S.t >> 4) & 1); }
  }
  // medidor de altura: Kinhu, papelada e a cobertura
  function pintaMedidor(g) {
    const x = 6, y0 = 52, y1 = 196, k = v => y1 - U.clamp01(-v / HTOPO) * (y1 - y0), CO = ['#8fb4dc', '#e8a060', '#ff98bc', '#74a4b0', '#8a5ce0', '#ee6840']; g.rect(x - 1, y0 - 2, 8, y1 - y0 + 4, PAL.out);
    for (let i = 0; i < 6; i++) { const a = round(k(-ANDARES[i] * AND)), b = round(k(-ANDARES[i + 1] * AND)); g.rect(x, b, 6, a - b, C.mix(CO[i], '#201838', S.sec >= i ? 0.1 : 0.55)); g.rect(x, b, 6, 1, '#ffffff'); }
    const py = round(k(min(0, S.pap))); if (S.pap < 0) { g.rect(x, py, 6, y1 - py, '#fff4e0'); for (let j = py + 2; j < y1; j += 3) g.rect(x + 1, j, 3 + (j & 1), 1, '#b08c98'); g.rect(x, py, 6, 1, '#ff5a48'); }
    const hy = round(k(S.h.y)); g.rect(x - 2, hy - 3, 10, 7, PAL.out); g.rect(x - 1, hy - 2, 8, 5, '#ffbf30'); g.rect(x, hy - 2, 6, 2, '#ffe0b0'); g.rect(x, hy + 1, 6, 1, '#8a4a22'); g.rect(x + 2, y0 - 9, 1, 7, '#e9effb'); g.rect(x + 3, y0 - 9, 5, 4, '#e23040');
  }
  function pintaDica(g) {
    const d = S.dica; if (!d || ui.radios.length) return; const k = d.k < 10 ? U.ease.outBack(d.k / 10) : d.k > d.t - 10 ? (d.t - d.k) / 10 : 1; let w = 12; const L = d.l.map(([a, s]) => { const r = a === 'lr' ? '◄ ►' : a ? tecla(a) : '', kw = r ? KA.font.width(r) + 8 : 0, tw = s ? KA.font.width(s) : 0; w += kw + (kw && s ? 5 : 0) + tw + 12; return [r, s, kw, tw]; }); w -= 12;
    let x = round((W - w) / 2); const y = round(H - (S.ch ? 47 : 23) * k); g.rectBlend(x - 1, y - 3, w + 2, 20, '#8a7a5a', 'sub', 1); g.rect(x, y - 3, w, 1, '#ffbf30'); g.rect(x, y + 16, w, 1, '#ffbf30'); x += 6; for (const [r, s, kw, tw] of L) { if (r) { ui.key(g, r, x, y, (S.t >> 4) & 1); x += kw + (s ? 5 : 0); } if (s) { g.text(s, x, y + 3, '#ffffff'); x += tw; } x += 12; }
  }
  function pintaHud(g) {
    pintaAvisoOnda(g); pintaAvisoTrilho(g); pintaMedidor(g); pintaDica(g); const b = S.ch, o = { stress: true }; if (b && b.modo !== 'entra') o.boss = { name: 'DRONE DO RH', hp: b.hp, max: b.max }; if (S.fim && G.phase && G.phase.fim) { const mi = s => +s.slice(0, 2) * 60 + +s.slice(3), t = round(U.lerp(mi(S.relo), mi(G.phase.fim), U.clamp01((S.t - S.fimT - 60) / 90))); o.clock = String(floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); } // na cobertura o relógio corre até a hora que a Bia diz
    ui.hud(g, o);
    if (S.papOn && !S.cena && !S.car && S.arena !== 1 && S.pap - S.h.y < 74 && !S.h.dead && (S.t >> 3) & 1) g.text('▲ SOBE! ▲', W / 2, 24, '#ff5a48', { align: 'center', outline: true });
  }

  /* =========================================================
     11. O ROBÔ: segue a rota do mapa, mas joga de verdade.
     No chão, simula o pulo com a mesma física do KA.Hero (e com as
     plataformas onde elas VÃO estar) e só salta quando dá certo.
     ========================================================= */
  const quando = (p, n) => { // onde a plataforma p vai estar daqui a n ticks
    const t = S.t + n; let x = p.x, y = p.y, off = p.r.off; if (p.mv) { const q = TAU * (t / p.mv.per + (p.mv.ph || 0)); x = p.x0 + (p.mv.ax || 0) * sin(q); y = p.y0 - (p.mv.ah || 0) * sin(q); } else if (p.lift || p.con) y += p.r.dy * n;
    if (p.jan || p.ret) off = abreFecha(p.jan || p.ret, t)[0] < 0.6 || abreFecha(p.jan || p.ret, t + 34)[0] < 0.6; if (p.que > 0 && !p.q2 && p.que + n > cede()) off = true; if (p.q2 > 0) off = p.q2 + n < 226; return { x, y, off };
  };
  const rumo = (dx, vx) => { const d = dx - vx * 5; return abs(d) < 4 ? 0 : d > 0 ? 1 : -1; };
  // simula um pulo a partir de agora; o = { corre, seg }. Devolve onde pousa
  function voo(alvo, o, ini) {
    const h = S.h, D0 = o.s || 0; let { x, y, vx, vy } = ini || h, chao = true, n = 0; const G0 = S.w.wind;
    for (n = 1; n < 110; n++) {
      const q = quando(alvo, n + D0), d = rumo(volta(q.x - x), vx), top = o.corre ? 3 : 1.75, ac = chao ? 0.15 : 0.12, oy = y; if (d) vx += d * (vx * d < 0 && chao ? ac * 2.2 : ac); else vx *= chao ? 0.8 : 0.965; if (abs(vx) < 0.05) vx = 0; if (abs(vx) > top) vx = U.sign(vx) * max(top, abs(vx) - 0.12); if (S.vento.on && G0 !== undefined) { const v = ventoEm(S.t + n).f * by(0.055, 0.08, 0.1); if (S.sec === 3 && !ini) vx += v * (chao ? 0.5 : 1); }
      if (n === 1) { vy = -(7.3 + abs(vx) * 0.28); chao = false; } vy = min(7.6, vy + (vy < 0 && n <= o.seg ? 0.32 : 0.62)); x += vx; y += vy;
      if (vy >= 0) { let r = null; for (const p of S.at) { if (p.tipo === 'oculta' && p !== alvo) continue; const w = quando(p, n + D0); if (w.off) continue; const dx = p.w >= P ? 0 : volta(w.x - x); if (abs(dx) < p.w / 2 + 6.9 && oy <= w.y + 3 && y >= w.y - 0.01 && (!r || w.y < r.y)) r = { p, y: w.y, n, x, m: p.w / 2 - abs(dx), ok: p === alvo }; } if (r) return r; }
      if (y > h.y + 260) return null;
    } return null;
  }
  // algum bicho atravessa o caminho do pulo?
  function perigo(alvo, r) { const h = S.h, X = alvo.w >= P ? r.x : quando(alvo, r.n).x; for (const e of S.m.en) { if (e.morto || !e.w || e.casco > 0) continue; if (e.tipo === 'carimbo') { if (e.p !== alvo) continue; const mira = by(68, 54, 38), per = by(260, 224, 184), q = U.mod(S.t + r.n + (e.ph || 0) * per, per), a = per - mira - 92; if (q > a + mira - 26 && q < a + mira + 14 && abs(volta(e.x - r.x)) < 40) return e; continue; } if (e.tipo === 'aviao' && !e.est) continue; const vx = e.tipo === 'aviao' ? e.dir * 2.8 : e.tipo === 'ronda' ? e.dir * 1.15 : e.est === 2 ? e.dir * (e.v || 0) : 0; for (const n of [12, 22, r.n]) { const k = n / r.n, hx = U.lerp(h.x, r.x, k), hy = U.lerp(h.y, r.y, k) - 80 * sin(PI * k) * 0.8; if (abs(volta(e.x + vx * n - hx)) < 24 && hy > e.y - e.h - 2 && hy - 35 < e.y) return e; } } return null; }
  const R0 = { alvo: null, corre: false, seg: 99, n: 0, esp: 0, volta: 0 };
  function robo() {
    const h = S.h, a = {}, B = S.b || (S.b = Object.assign({}, R0)); if (S.car && !h.dead) return roboCarro(a); if (h.dead || h.lock) return a; if (G.stress >= 100 && (S.ch ? S.ch.modo === 'tonto' || S.ch.modo === 'adv' : S.m.en.some(e => !e.morto && e.w && abs(volta(e.x - h.x)) < 110 && abs(e.y - h.y) < 80))) { a.c = S.t & 1; if (a.c) return a; }
    if (S.ch) return roboChefe(a, B);
    if (S.resg) return a; if (!h.ground) { // no ar: mira o alvo, segura o pulo o tempo combinado
      B.n++; let alvo = B.alvo; if (!alvo || (h.vy > 2 && alvo.y > h.y + 200)) alvo = maisPerto(); if (h.vy > 0 && alvo && !S.voo && h.y > alvo.y + 6) alvo = maisPerto(); if (!alvo) return a; const n = 6, q = quando(alvo, n), d = rumo(volta(q.x + (alvo.mola && alvo === B.alvo ? 0 : 0) - h.x), h.vx); a.right = d > 0; a.left = d < 0; a.b = B.corre; a.a = S.voo ? true : B.n < B.seg; if (S.voo) { const e = volta(q.x - h.x); a.b = abs(e) > 60; if (h.y > alvo.y - 6 && h.vy < 0) { /* sobe por fora, entra por cima */ } } return atira(a, h);
    }
    const p = h.ride && h.ride.p; if (!p) return a; if (p !== B.p) { B.p = p; B.esp = 0; B.volta = 0; } B.esp++;
    let alvo = p.nx || null; if (!alvo) { alvo = maisPerto(p); } if (!alvo) { a.right = true; return a; } B.alvo = alvo; B.n = 0;
    if (p.carro && !S.carFeito) { const d = volta(p.x + p.carro - h.x); a.right = d > 0; a.left = d < 0; return a; }
    if (p.duto) return a; if (p.lift && !p.lift.fim) { const e = S.m.en.find(q => q.tipo === 'balde' && !q.morto && abs(volta(q.x - h.x)) < 26); if (e) { const d = volta(e.x - h.x) > 0 ? -1 : 1, l = abs(volta(h.x + d * 30 - p.x)) < p.w / 2 - 6 ? d : -d; a.right = l > 0; a.left = l < 0; } else { const c = volta(p.x - h.x); a.right = c > 8; a.left = c < -8; } return a; }
    if (p.porta && !p.porta.segredo && (!p.porta.volta || !p.nx)) { const d = volta(p.x + p.porta.dx - h.x); if (abs(d) < 9) a.up = B.esp & 1; else { a.right = d > 0; a.left = d < 0; } return a; }
    if (p.mola) { const d = volta(p.x + p.mola.dx - h.x); a.right = d > 2; a.left = d < -2; return a; }
    if (atira(a, h).b) return a; const fogo = S.pap - h.y < 70, D = volta(alvo.x - h.x); // tenta pular já
    if (!(h.inv > 60 && 0)) for (const o of [{ seg: 99 }, { seg: 15 }, { seg: 8 }, { corre: true, seg: 99 }, { corre: true, seg: 14 }]) { const r = voo(alvo, o); if (r && r.ok && r.m > (fogo ? 0 : 5) && (fogo || B.esp > 150 || !perigo(alvo, r)) && (fogo || B.esp > 300 || !(alvo.mv || alvo.jan || alvo.ret) || [8, 12].every(k => { const z = voo(alvo, Object.assign({ s: k }, o)); return z && z.ok && z.m > 3; }))) { B.corre = !!o.corre; B.seg = o.seg; B.n = 1; a.a = !(KA.input.prev && KA.input.prev.a) || !KA.input.down('a'); const d = rumo(volta(quando(alvo, 1).x - h.x), h.vx); a.right = d > 0; a.left = d < 0; a.b = B.corre && KA.input.down('b'); if (B.corre) a.b = true; if (!a.a) B.n = 0; return a; } }
    // ainda não dá: vai para a beirada do lado certo (ou toma distância para correr)
    let alvoX; const meia = (p.w >= P ? 1e9 : p.w / 2 - 5), lado = U.sign(volta(alvo.x - p.x)) || 1; if (p.w >= P) alvoX = h.x + D - U.sign(D) * min(abs(D), alvo.w / 2 + 14); else { alvoX = h.x + volta(p.x - h.x) + U.clamp(volta(alvo.x - p.x), -meia, meia); if (B.esp > 110 && !alvo.mv && !alvo.jan && !alvo.ret) { if (B.volta === 0) B.volta = 1; if (B.volta === 1) { alvoX = h.x + volta(p.x - h.x) - lado * meia; if (abs(alvoX - h.x) < 5) B.volta = 2; } else a.b = true; } }
    for (const e of S.m.en) if (!e.morto && e.tipo === 'carimbo' && e.p === p && (e.est === 1 || e.est === 2) && abs(volta(e.x - h.x)) < 36) { const d = volta(h.x - e.x) >= 0 ? 1 : -1, cabe = abs(volta(e.x + d * 40 - p.x)) < p.w / 2 + 2 ? d : -d; alvoX = h.x + volta(e.x - h.x) + cabe * 42; }
    const d = alvoX - h.x; if (abs(d) > 3) { a.right = d > 0; a.left = d < 0; if (abs(d) < 12 && abs(h.vx) > 1.2 && !a.b) { a.right = a.left = false; } } return a;
  }
  // chinelada no bicho que estiver na linha
  function atira(a, h) { if (h.shots.length || KA.input.down('b') && !a.b) return a; for (const e of S.m.en) { if (e.morto || !e.w || TIPO[e.tipo].imune || e.casco > 0 || (e.tipo === 'aviao' && !e.est) || e.tipo === 'balde') continue; const d = volta(e.x - h.x); if (abs(d) > 88 || abs(d) < 6 || h.y - 22 < e.y - e.h - 7 || h.y - 22 > e.y + 7) continue; if (U.sign(d) !== h.face) { if (h.ground) { a.left = d < 0; a.right = d > 0; a.a = false; a.b = false; a.vira = 1; } return a; } a.b = true; a.tiro = 1; return a; } return a; }
  // plataforma da rota mais fácil de alcançar daqui
  function maisPerto(fora) { const h = S.h; let m = null, d0 = 1e9; for (const p of S.at) { if (p === fora || p.r.off || p.tipo === 'oculta' || (p.nx === undefined && p.w < P && !p.arena)) continue; const dy = h.y - p.y; if (h.ground ? dy < 8 || dy > 76 : dy > -2) continue; const d = max(0, abs(volta(p.x - h.x)) - p.w / 2) + (h.ground ? 0 : -dy * 0.25); if (d < d0) { d0 = d; m = p; } } return m; }
  function roboCarro(a) {
    const c = S.car, v = max(1.5, c.v); for (const o of S.m.tri.obs) { const n = (o.s - c.s) / v; if (o.hit || n < (o.n === 'cano' ? -(o.w / 2 + 10) / v : 0) || n > 60) continue; if (o.n === 'cano') { if (n < o.w / 2 / v + 12) a.down = true; } else if (c.ch && n < (o.n === 'furo' ? o.w / 2 / v + 11 : 19)) a.a = !KA.input.down('a'); } if (!c.ch && c.vy < 0) a.a = true; return a;
  }
  function roboChefe(a, B) {
    const h = S.h, b = S.ch, d = volta(b.x - h.x), yA = S.m.arena.y, vai = x => { const e = x; if (abs(e) > 5) { a.right = e > 0; a.left = e < 0; } }; B.alvo = S.m.arena; B.p = null;
    for (const o of b.ondas) { const e = volta(o.x - h.x); if (!(o.ar > 0) && abs(e) < 34 && e * o.dir < 6) { a.a = h.ground ? S.t & 1 : true; return a; } }
    if (b.marcas.some(m => abs(volta(m.x - h.x)) < 31)) { let k = 0, m0 = 1e9; for (let o = -110; o <= 110; o += 5) { if (b.marcas.some(m => abs(volta(m.x - h.x - o)) < 32)) continue; if (abs(o) < m0) { m0 = abs(o); k = o; } } if (k) { a.right = k > 0; a.left = k < 0; a.b = m0 > 40; } if (abs(d) < 14 && b.modo === 'adv' && !h.shots.length && !a.b) { a.up = true; a.b = S.t & 1; } return a; }
    if (b.modo === 'adv') { vai(d); if (abs(d) < 13 && !h.shots.length && b.inv <= 0) { a.left = a.right = false; a.up = true; a.b = S.t & 1; } }
    else if (b.modo === 'avisa') { if (b.alta && b.t > 40) a.down = true; } else if (b.modo === 'varre') { if (b.alta) { a.down = abs(d) < 150 && d * b.dir < 50; } else if (d * b.dir < 0 && abs(d) < 74) a.a = h.ground ? S.t & 1 : true; else if (!h.ground) a.a = true; }
    else if (b.modo === 'mira') { a.right = true; a.b = b.t > 40; } else if (b.modo === 'trava' || b.modo === 'cai') { const e = volta(b.mx - h.x); if (abs(e) < 74) { a.left = e > 0; a.right = !a.left; a.b = true; } }
    else if (b.modo === 'tonto') { if (!h.ground || abs(d) < 60) { vai(d); a.a = h.ground ? S.t & 1 : h.vy < 0; if (abs(d) < 26 && h.ground) { a.left = d > 0; a.right = d <= 0; a.a = false; } } else vai(d); }
    return a;
  }
})(typeof window !== 'undefined' ? window : globalThis);
