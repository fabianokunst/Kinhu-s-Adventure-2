'use strict';
/* =========================================================
   Itens e ícones comuns a todas as fases.
   KA.item.get('vale', tick) => Bmp do quadro certo (âncora no centro)
   KA.item.draw(g, 'vale', x, y, tick, opcoes de sprEx)
   Itens: vale (moeda), pao (cura 1), vida, figurinha, chinelo,
          cafe, coxinha, ponto (checkpoint apagado), pontoOk
   Ícones de HUD: KA.icon('coracao'|'meio'|'vazio'|'vale'|'fig'|'figOff'|'vida'|'chinelo'|'relogio')
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, PAL = KA.PAL, mat = KA.mat, Bmp = KA.Bmp, col = KA.human.col;
  const N = 8, defs = {}, cache = {};
  const GOLD = mat(['#8a4a08', '#d88a10', '#ffbf30', '#ffe070', '#fffbd0'], { gloss: 0.5, shine: 14, dither: 0.3 }), GOLD2 = mat(['#6a3406', '#a86208', '#d88a10'], { dither: 0.2, prio: 1.6 });
  const V = (x, y) => { const a = 1.7 - (y + 3.2) * 0.02; return y < 3.4 && y > -3.6 && Math.abs(Math.abs(x) - (y + 3.8) * 0.52) < a * 0.62; };
  // moeda "vale-refeição" com um V gravado
  defs.vale = { n: 8, fps: 10, fn: i => { const m = new KA.Model(); m.cyl(0, 0, 0, 6.4, 2.2, 'z', GOLD, GOLD, { seg: 24 }); m.part(); m.cyl(0, 0, 0, 5.2, 2.5, 'z', GOLD, mat(['#a86208', '#e89a18', '#ffcf50', '#ffe890'], { amb: 0.05, dither: 0.3 }), { seg: 20, capPaint: (x, y) => (V(x, y) ? GOLD2 : null) }); return m.render({ w: 16, h: 16, ox: 8, oy: 8, s: 1, yaw: (i / 8) * 180, lines: false }); } };
  // pão de queijo quentinho
  defs.pao = { n: 4, fps: 6, fn: i => { const m = new KA.Model(), B = mat(['#8a4a1a', '#c8842e', '#f0b850', '#ffe08a', '#fff6cc'], { dither: 0.7 }); m.ball(0, 0, 0, [7, 5.6, 6.6], B); for (const [x, y, z] of [[-3, 3, 4], [2, 4, 3], [4, 0, 4.4], [-1, 0, 6.2]]) m.ball(x, y, z, 1.6, mat(['#a85e20', '#e0a040', '#ffd070'], { noLine: true })); const b = m.render({ w: 18, h: 22, ox: 9, oy: 15, s: 1, pitch: 10 }); for (const [x, p] of [[6, 0], [10, 2], [13, 1]]) for (let y = 0; y < 5; y++) { const X = x + Math.round(Math.sin((y + i + p) * 1.4)); if ((y + p) % 4 !== 3 && !b.get(X, y + 1)) b.set(X, y + 1, '#ffffff'); } return b; } };
  // vida extra: a cabeça do Kinhu
  defs.vida = { n: 4, fps: 6, fn: i => KA.human.head(KA.look.kinhu, { mouth: 'grin' }, { w: 22, h: 22, s: 0.98, ox: 11, oy: 11, yaw: [18, 0, -18, 0][i], shoulders: false, outline: '#ffffff' }) };
  // figurinha dourada (gira em 3D)
  defs.figurinha = { n: 8, fps: 9, fn: i => { const m = new KA.Model(), F = mat(['#24397a', '#3a6ad0', '#6aa8ff', '#c0e4ff'], { dither: 0.6 }), S = mat(['#e08a10', '#ffd040', '#fff6c0'], { prio: 1.6, noLine: true, amb: 0.2 }); const star = (x, y) => { const a = Math.atan2(y, x) - Math.PI / 2, r = Math.hypot(x, y), k = Math.cos(Math.PI / 5) / Math.cos(U.mod(a + Math.PI / 5, U.TAU / 5) - Math.PI / 5); return r < 4.3 * (0.42 + 0.58 * Math.pow(Math.abs(U.mod(a / (U.TAU / 5) + 0.5, 1) - 0.5) * -2 + 1, 1.4)) && k; }; m.box(0, 0, 0, 12, 15, 1.4, { all: GOLD, front: mat(['#ffffff'], { flat: true }), back: GOLD }, { paint: (x, y, z) => (z < 0.4 ? null : Math.abs(x) > 4.8 || Math.abs(y) > 6.3 ? GOLD : star(x, y) ? S : F) }); return m.render({ w: 18, h: 22, ox: 9, oy: 11, s: 1, yaw: [0, 28, 56, 82, 112, 140, 200, 330][i], lines: false }); } };
  // chinelo voador (gira no plano)
  const RUB = mat(['#7a1a2a', '#c02c3c', '#f05a50', '#ff9a80'], { dither: 0.4 }), SOL = mat(['#c8a070', '#f0d8a8', '#fff4d8'], { dither: 0.3 }), STR = mat(['#0f3a4a', '#1f6a80', '#38a0b4', '#80d8e0'], { prio: 1.8, amb: 0.1 });
  const chin = m => { m.part(); const id = m.pid, top = (x, y) => (y > 0.66 ? SOL : null); m.ball(0, 0, 3.4, [4.1, 1.3, 4.4], RUB, { id, paint: top }); m.ball(0, 0, -3.6, [3.4, 1.3, 3.9], RUB, { id, paint: top }); m.ball(0, -0.1, 0, [3.3, 1.2, 5.6], RUB, { id, paint: top }); m.part(); for (const s of [-1, 1]) m.limb(s * 3.5, 1.0, -1.6, 0, 2.2, 4.6, 0.95, 0.95, STR, { id: m.pid }); };
  defs.chinelo = { n: 8, fps: 24, fn: i => { const m = new KA.Model(); m.push().rx(74); chin(m); m.pop(); return m.render({ w: 22, h: 22, ox: 11, oy: 11, s: 1.08, roll: i * 45, yaw: 18 }); } };
  defs.cafe = { n: 4, fps: 6, fn: i => { const m = new KA.Model(), w = mat(PAL.white, { gloss: 0.2 }), c = mat(['#1e0c08', '#3e1c10', '#6a3418'], { prio: 1.4 }); m.limb(0, -4, 0, 0, 2.4, 0, 3.4, 5.0, w, { paint: (h, nx, ny) => (h >= 1 && ny > 0.12 ? false : h > 0.3 && h < 0.55 ? RUB : null) }); m.cyl(0, 2.6, 0, 4.9, 0.8, 'y', w, w, { seg: 18 }); m.cyl(0, 3.0, 0, 4.1, 0.5, 'y', c, c, { seg: 18 }); m.part(); for (let k = 0; k < 7; k++) { const a = -1.4 + k * 0.42, b = a + 0.42; m.limb(5 + Math.cos(a) * 2.6, -1 + Math.sin(a) * 2.6, 0, 5 + Math.cos(b) * 2.6, -1 + Math.sin(b) * 2.6, 0, 0.8, 0.8, w, { id: m.pid }); } const b = m.render({ w: 20, h: 24, ox: 9, oy: 17, s: 1, pitch: 26, yaw: 0 }); for (const [x, p] of [[6, 0], [10, 2]]) for (let y = 0; y < 6; y++) { const X = x + Math.round(Math.sin((y + i + p) * 1.3)); if (!b.get(X, y)) b.set(X, y, y & 1 ? '#ffffff' : '#d8e0f0'); } return b; } };
  defs.coxinha = { n: 1, fn: () => { const m = new KA.Model(), B = mat(['#7a3a10', '#b8661c', '#e89a34', '#ffc868', '#ffe8a8'], { dither: 1 }); m.limb(0, -2, 0, 0, 6.8, 0, 5.4, 0.9, B); return m.render({ w: 16, h: 20, ox: 8, oy: 12, s: 1 }); } };
  // relógio de ponto: é o checkpoint do jogo. ok = cartão batido (verde)
  const ponto = ok => i => { const m = new KA.Model(), P = mat(PAL.metal, { gloss: 0.4 }), B = mat(ok ? ['#0a3a24', '#187848', '#30b068', '#90f0a8'] : ['#4a1018', '#8a1c28', '#d03a40', '#ff8a70']), W2 = mat(['#c8c8d8', '#f4f4ff', '#ffffff'], { amb: 0.2 }), K = mat(['#141824'], { flat: true, prio: 2, noLine: true });
    m.limb(0, 1, 0, 0, 24, 0, 1.6, 1.6, P); m.part(); m.ball(0, 0.6, 0, [7, 1.8, 6], P); m.part(); m.box(0, 32, 0, 18, 19, 8, B); m.part(); m.box(0, 42.4, 0, 19.4, 2.4, 9, P); m.part(); m.cyl(0, 35, 4.2, 5.6, 1.2, 'z', P, W2, { seg: 20 }); m.part(); const a = (i / 4) * U.TAU; m.limb(0, 35, 5.2, Math.sin(a) * 3.8, 35 + Math.cos(a) * 3.8, 5.2, 0.55, 0.5, K, { id: m.pid }); m.limb(0, 35, 5.2, 0, 37.4, 5.2, 0.6, 0.6, K, { id: m.pid }); m.part(); m.box(0, 25.6, 4.2, 11, 2, 0.8, K); if (ok) { m.part(); m.box(0, 21.4, 4.4, 8, 8, 0.6, W2, { paint: (x, y) => (Math.abs((y * 2) % 3) < 0.7 ? mat(['#8aa0c8'], { flat: true, noLine: true }) : null) }); } return m.render({ w: 30, h: 50, ox: 15, oy: 48, s: 1, yaw: 14, pitch: 6 }); };
  defs.ponto = { n: 1, fn: ponto(false) }; defs.pontoOk = { n: 4, fps: 10, fn: ponto(true) };

  const I = KA.item = {
    defs,
    frames(name) { if (!cache[name]) { const d = defs[name]; cache[name] = []; for (let i = 0; i < d.n; i++) cache[name].push(d.fn(i)); } return cache[name]; },
    get(name, tick = 0) { const f = I.frames(name), d = defs[name]; return f[f.length > 1 ? U.mod(Math.floor((tick * (d.fps || 8)) / 60), f.length) : 0]; },
    draw(g, name, x, y, tick = 0, o) { const b = I.get(name, tick); if (o) g.sprEx(b, x, y, o); else g.spr(b, x, y); },
    preload: () => Object.keys(defs).map(n => () => I.frames(n)),
  };

  /* ---------- ícones do HUD (feitos à mão) ---------- */
  const heart = ['..kk...kk..', '.khhk.krrk.', 'khwhrkrrrrk', 'khhrrrrrrdk', 'krrrrrrrrdk', '.krrrrrrdk.', '..krrrrdk..', '...krrdk...', '....kdk....', '.....k.....'];
  const HP = { k: '#20141c', h: '#ff9a90', w: '#ffffff', r: '#ee3040', d: '#a01838' };
  const ic = {}, mk = {
    coracao: () => Bmp.rows(heart, HP),
    vazio: () => Bmp.rows(heart, { k: '#20141c', h: '#4a4460', w: '#5c5674', r: '#38324c', d: '#2a2438' }),
    meio: () => { const a = Bmp.rows(heart, HP), b = mk.vazio(); for (let y = 0; y < a.h; y++) for (let x = 5; x < a.w; x++) a.px[y * a.w + x] = b.px[y * a.w + x]; return a; },
    vale: () => I.frames('vale')[0].trim(),
    vida: () => KA.human.head(KA.look.kinhu, { mouth: 'grin', noLens: true }, { w: 18, h: 18, s: 0.82, ox: 9, oy: 9, yaw: 14, shoulders: false }).trim(),
    fig: () => Bmp.rows(['kkkkkkk', 'kyyyyyk', 'kybbbyk', 'kybwbyk', 'kywwwyk', 'kybwbyk', 'kybbbyk', 'kyyyyyk', 'kkkkkkk'], { k: '#20141c', y: '#ffbf30', b: '#3a6ad0', w: '#fff6c0' }),
    figOff: () => Bmp.rows(['kkkkkkk', 'kdddddk', 'kd...dk', 'kd...dk', 'kd...dk', 'kd...dk', 'kd...dk', 'kdddddk', 'kkkkkkk'], { k: '#20141c', d: '#5c5674' }),
    chinelo: () => { const m = new KA.Model(); m.push().rx(78); chin(m); m.pop(); return m.render({ w: 16, h: 16, ox: 8, oy: 8, s: 0.92, roll: 30, yaw: 10 }).trim(); },
    relogio: () => Bmp.rows(['..kkkkk..', '.kwwwwwk.', 'kwwwkwwwk', 'kwwwkwwwk', 'kwwwkkkwk', 'kwwwwwwwk', 'kwwwwwwwk', '.kwwwwwk.', '..kkkkk..'], { k: '#20141c', w: '#f4f4ff' }),
  };
  KA.icon = name => { let b = ic[name]; if (!b) { b = mk[name](); b.ox = b.oy = 0; ic[name] = b; } return b; };
})(typeof window !== 'undefined' ? window : globalThis);
