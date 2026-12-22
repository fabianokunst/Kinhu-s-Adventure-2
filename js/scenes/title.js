'use strict';
/* =========================================================
   Título: Kinhu e Farofa correm para o escritório ao nascer do
   sol, o logotipo se monta com escala e rotação, e o menu.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, PAL = KA.PAL, Bmp = KA.Bmp, A = KA.art, G = KA.game, W = KA.W, H = KA.H, E = U.ease; let t, lt, menu, sub, cam, idle, sc;
  // piso em perspectiva: avenida com calçada (Mode 7 correndo de lado, como o chão dos jogos de luta)
  A.def('tit:chao', () => { const b = new Bmp(256, 256), g = PAL.grass; b.rect(0, 0, 256, 256, (x, y) => D.pick(g, 0.5 + (U.fbm(x / 32, y / 32, 3, 4, 8) - 0.5) * 0.9, x, y)); b.rect(0, 96, 256, 96, (x, y) => D.pick(PAL.asphalt, 0.42 + U.noise(x / 4, y / 4, 6, 64) * 0.3, x, y, 0.7)); for (const y of [84, 192]) { b.rect(0, y, 256, 12, (x, yy) => D.pick(PAL.white, x % 32 < 1 || (yy - y) % 6 === 0 ? 0.2 : 0.62, x, yy, 0.6)); } b.rect(0, 97, 256, 2, '#e8ecf4'); b.rect(0, 188, 256, 2, '#e8ecf4'); for (let x = 0; x < 256; x += 64) b.rect(x, 142, 36, 4, '#ffcf50'); const r = U.rng(8); for (let i = 0; i < 60; i++) { const x = r.int(256), y = r.chance(0.5) ? r.int(80) : 206 + r.int(48); b.ball(x, y, 1.6, 1.6, C.list(r.pick([['#d06080', '#ffb0c8'], ['#d8a030', '#ffe880'], ['#a0a8d0', '#ffffff']]))); } b.opaque = true; return KA.gfx.tex(b); });
  // prédio da TRAMPO S.A. com uma catraca gigante no topo
  A.def('tit:torre', () => { const b = new Bmp(96, 150), r = U.rng(3), P = C.list(['#1e1a4a', '#35306e', '#5a4a92', '#8a6aa8', '#c88ab0']); b.rect(12, 34, 72, 116, (x, y) => D.pick(P, 0.78 - (x - 12) / 100 + (y > 140 ? -0.2 : 0), x, y, 0.8)); b.rect(12, 34, 72, 3, P[4]); for (let y = 58; y < 146; y += 8) for (let x = 17; x < 80; x += 8) b.rect(x, y, 5, 5, r() < 0.55 ? (r() < 0.3 ? '#fff6c0' : '#ffd070') : P[1]); b.rect(18, 40, 60, 13, '#12103a'); b.frame(18, 40, 60, 13, '#ff8130'); b.text('TRAMPO S.A.', 48, 43, '#ffbf30', { align: 'center' }); b.rect(34, 26, 28, 9, P[2]); b.outline('#141034'); b.ox = 48; b.oy = 150; return b; });
  A.def('tit:catraca', () => [0, 1, 2, 3].map(i => KA.photo(m => { const M = KA.mat(PAL.metal, { gloss: 0.5 }), R = KA.mat(['#7a0c18', '#c01c2c', '#f04848', '#ff9088']); m.cyl(0, 0, 0, 4, 4, 'z', M); for (let k = 0; k < 3; k++) { const a = (k / 3) * U.TAU + (i / 4) * (U.TAU / 3); m.part(); m.limb(0, 0, 2, Math.cos(a) * 14, Math.sin(a) * 14, 4, 1.7, 1.7, M); m.ball(Math.cos(a) * 14.4, Math.sin(a) * 14.4, 4.2, 2.6, R); } }, { w: 40, h: 40, ox: 20, oy: 20, s: 1, yaw: -14 })));
  A.def('tit:palmeira', () => KA.photo(m => { const T = KA.mat(['#4a3020', '#7a5232', '#a87c4c', '#d0a870'], { dither: 0.8 }); let x = 0, y = 0; for (let i = 0; i < 9; i++) { m.limb(x, y, 0, x + 0.9 - i * 0.12, y + 7, 0, 2.6 - i * 0.12, 2.3 - i * 0.12, T, { id: m.pid + (i & 1) }); x += 0.9 - i * 0.12; y += 7; } m.pid += 2; const L = KA.mat(PAL.leaf, { dither: 0.7 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * U.TAU; m.part(); let px = x, py = y, pz = 0; for (let k = 1; k <= 5; k++) { const q = k * 4.6, nx = x + Math.cos(a) * q, ny = y + 5 - Math.pow(k - 1.6, 2) * 1.25, nz = Math.sin(a) * q; m.limb(px, py, pz, nx, ny, nz, 2.1 - k * 0.2, 2 - k * 0.3, L, { id: m.pid }); px = nx; py = ny; pz = nz; } } }, { w: 90, h: 100, ox: 40, oy: 94, s: 1.15 }));
  A.def('tit:poste', () => KA.photo(m => { const w = KA.mat(PAL.wood), k = KA.mat(PAL.metal); m.limb(0, 0, 0, 0, 74, 0, 1.8, 1.4, w); m.part(); m.box(0, 68, 0, 26, 2, 2, w); m.box(0, 61, 0, 20, 2, 2, w); for (const x of [-11, -4, 4, 11]) m.ball(x, 70.4, 0, 1.4, KA.mat(PAL.white)); m.part(); m.cyl(4, 54, 2, 3, 8, 'y', k); }, { w: 40, h: 96, ox: 20, oy: 92, s: 1.15 }));
  // botão START vermelho, como no desenho original
  A.def('tit:start', () => { const b = new Bmp(74, 26), t = KA.big('START', { h: 11, th: 0.25, fill: ['#ffffff', '#ffe8e0'], top: null, line: '#7a0c18', gap: 0.18 }); b.roundRect(0, 0, 74, 26, 11, PAL.out); b.roundRect(1, 1, 72, 24, 10, '#7a0c18'); b.roundRect(1, 1, 72, 21, 10, (x, y) => D.pick(C.list(['#b81828', '#e23040', '#f86058', '#ffb0a0']), 0.95 - y / 22, x, y)); b.paste(t, 37 - t.w / 2, 12 - t.h / 2); return b.center(); });
  const mochila = { key: 'moch', pose: { fnTorso: (m, M) => { const V = KA.mat(['#1c4a6a', '#2a7a9a', '#50b0c8', '#a0e8f0']); m.part(); m.ball(0, 6.4, -8.4, [5.4, 6.2, 3.8], V); m.part(); m.ball(0, 4.2, -11.2, [3.6, 2.8, 1.8], V); } } };
  let run; const ator = () => run || (run = KA.actor(KA.look.kinhu, { s: 2.05, w: 112, h: 116, oy: 104 }));

  function fundo(g) {
    const x = t * 1.6; g.gradV(0, 118, ['#5a7ae0', '#8ab4ff', '#c0d8ff', '#ffe0b8', '#ffb070']); g.disc(292, 104, 60, '#ffd080', { blend: 'add', alpha: 0.14 }); g.disc(292, 104, 42, '#ffe0a0', { blend: 'add', alpha: 0.2 }); g.disc(292, 104, 26, '#fff4c8');
    for (let i = 0; i < 9; i++) { const a = -Math.PI + (i + 0.5) * (Math.PI / 9) + Math.sin(t * 0.004) * 0.1; g.poly([[292, 104], [292 + Math.cos(a - 0.05) * 330, 104 + Math.sin(a - 0.05) * 330], [292 + Math.cos(a + 0.05) * 330, 104 + Math.sin(a + 0.05) * 330]], '#fff0c0', { blend: 'add', alpha: 0.07 }); }
    g.layer(A.get('cine:nuvensDia'), x * 0.06 + 90, 6, { line: j => (j - 6) * x * 0.0006 }); g.layer(A.get('cine:nuvens'), x * 0.1, 48, { alpha: 0.85 });
    g.layer(A.get('cine:predios'), x * 0.12, 60); const tx = 343; g.spr(A.get('tit:torre'), tx, 158); g.spr(A.get('tit:catraca')[(t >> 4) & 3], tx, 20); g.layer(A.get('cine:morrosDia'), x * 0.3, 98, { h: 50 });
    cam.x = x * 1.0; g.mode7(A.get('tit:chao'), cam, { y0: 130, fog: { c: '#9ab878', near: 260, far: 900, max: 0.85 } });
    for (let i = 0; i < 6; i++) { const px = U.mod(i * 150 - x * 1.52, 900) - 200; g.spr(A.get(i % 2 ? 'tit:poste' : 'tit:palmeira'), px, 152); if (i % 2) for (let k = 0; k < 2; k++) { const nx = px + 300; for (let q = 0; q < 24; q++) { const a = q / 24, b = (q + 1) / 24, s = v => 152 - 84 + k * 8 + Math.sin(v * Math.PI) * 14; g.line(px + 300 * a, s(a), px + 300 * b, s(b), '#2a2030'); } } }
  }
  let kx = 292; function correndo(g) { const by = 203; kx += ((menu ? 336 : 292) - kx) * 0.06; g.oval(kx, by, 30, 5, '#141420', { alpha: 0.45 }); g.oval(kx - (menu ? 72 : 78), by - 1, 24, 4, '#141420', { alpha: 0.45 }); g.spr(KA.dog.at('run', t, 66, { badge: true, s: 2.1 }), kx - (menu ? 72 : 78), by); g.spr(ator().at('run', t, 58, mochila), kx, by + 1); if (t % 6 === 0) KA.fx.dust(kx - 16, by, 2); if (t % 7 === 0) KA.fx.dust(kx - 96, by, 1); }
  function logo(g) {
    const k = (a, d) => U.clamp01((lt - a) / d), bob = Math.sin(t * 0.035) * 2, cx = 126, K = 0.86;
    const a = k(0, 26); if (a > 0) { const s = U.lerp(6, 1, E.outCubic(a)); g.sprEx(A.get('logo:kinhus'), cx, 42 + bob, { s: a < 1 ? s * K : K + 0.06 * Math.sin((lt - 26) * 0.6) * Math.exp(-(lt - 26) * 0.1), rot: (1 - E.outCubic(a)) * -2.2 - 0.04 }); }
    const b = k(34, 20); if (b > 0) g.sprEx(A.get('logo:adventure'), U.lerp(-160, cx + 2, E.outBack(b)), 79 + bob * 0.7, { s: 0.94, rot: -0.04 });
    const c = k(58, 34); if (c > 0) g.sprEx(A.get('logo:2'), U.lerp(W + 60, 277, E.outCubic(c)), U.lerp(-50, 56, E.outCubic(c)) + bob * 1.2, { sx: (0.1 + 0.8 * E.outBack(c)) * (c < 1 ? Math.cos((1 - c) * 12) || 0.05 : 1), sy: 0.1 + 0.8 * E.outBack(c), rot: 0.1 });
    const d = k(100, 9); if (d > 0) g.sprEx(A.get('logo:sub'), cx + 14, 103 + bob * 0.5, { s: U.lerp(5, 1, d * d), rot: 0.0, alpha: Math.min(1, d * 1.5) });
    if (lt > 26 && lt % 90 < 24) { const x = cx - 130 + (lt % 90) * 12; g.clip(cx - 116, 12 + bob, 232, 56); g.poly([[x, 0], [x + 10, 0], [x - 16, 90], [x - 26, 90]], '#ffffff', { blend: 'add', alpha: 0.16 }); g.clip(); }
  }
  const abrir = () => {
    const d = KA.save.data, r = d.run;
    menu = new KA.ui.Menu([
      { label: 'NOVO JOGO', ok: () => dif() }, { label: 'CONTINUAR', off: () => !KA.save.data.run, val: r ? () => 'FASE ' + (KA.save.data.run.phase + 1) : undefined, ok: () => { G.loadRun(); KA.audio.stop(0.4); G.practice = false; G.startPhase(G.run.phase, { keepCp: true, trans: 'kinhu' }); } },
      { label: 'ESCOLHER FASE', off: () => d.unlocked < 2 && !d.done, ok: () => G.go('select', {}, 'mosaic') }, { label: 'EXTRAS', ok: () => extras() }, { label: 'OPÇÕES', ok: () => { sub = G.optionsMenu(() => { sub = null; }); } },
    ], { w: 196, lh: 14, sel: r ? 1 : 0 });
  };
  const extras = () => {
    const d = KA.save.data, tot = Object.values(d.stickers).reduce((a, v) => a + (v & 1) + ((v >> 1) & 1) + ((v >> 2) & 1), 0), volta = () => { sub = null; };
    sub = new KA.ui.Menu([{ label: 'ÁLBUM DE FIGURINHAS', val: () => tot + '/24', ok: () => G.go('album', {}, 'mosaic') }, { label: d.done ? 'RÁDIO DA FIRMA' : 'RÁDIO (TERMINE O JOGO)', off: () => !d.done, ok: () => G.go('radio', {}, 'mosaic') }, { label: 'REVER A ABERTURA', ok: () => G.go('intro', {}, 'fade') }, { label: 'BAIXAR SAVE', ok: () => KA.main && KA.main.save() }, { label: 'CARREGAR SAVE', ok: () => KA.main && KA.main.openFile() }, { label: 'VOLTAR', ok: volta }], { w: 214, lh: 13, back: volta });
  };
  const dif = () => { sub = new KA.ui.Menu([{ label: 'ESTAGIÁRIO  (fácil)', ok: () => novo(0) }, { label: 'PLENO  (normal)', ok: () => novo(1) }, { label: 'SÊNIOR  (difícil)', ok: () => novo(2) }], { w: 170, sel: KA.save.data.opt.diff, back: () => { sub = null; } }); };
  const novo = d => { KA.save.data.opt.diff = d; G.practice = false; G.newRun(d); KA.audio.stop(0.5); G.startPhase(0, { trans: 'kinhu' }); };
  KA.scene('title', {
    preload: () => [...A.preload(['logo:kinhus', 'logo:adventure', 'logo:2', 'logo:sub', 'tit:chao', 'tit:torre', 'tit:catraca', 'tit:palmeira', 'tit:poste', 'tit:start', 'cine:nuvens', 'cine:nuvensDia', 'cine:predios', 'cine:morrosDia', 'sil:kinhu']), ...ator().tasks(['run'], [58], mochila), ...[0, 1, 2, 3, 4, 5].map(i => () => KA.dog.get('run', i / 6, 66, { badge: true, s: 2.1 })), () => KA.icon('chinelo'), () => KA.icon('vida')],
    focus: () => [292, 160],
    init(o) { t = 0; lt = o.intro ? -10 : 200; menu = sub = null; idle = 0; cam = KA.gfx.cam7({ x: 0, y: 250, z: 40, ang: 0, hor: 128, f: 200 }); G.practice = false; G.run = null; KA.audio.play('titulo'); },
    update() {
      t++; lt++; idle++; const I = KA.input; if (I.any) idle = 0;
      if (lt === 26 || lt === 108) { KA.audio.sfx(lt === 26 ? 'impact' : 'stamp'); KA.fx.shake(lt === 26 ? 5 : 6, 14); } if (lt === 36) KA.audio.sfx('whoosh'); if (lt === 88) KA.audio.sfx('tada');
      if (idle > 60 * 45 && !menu) { G.go('intro', {}, 'fade'); idle = 0; return; }
      if (!menu) { if (I.pressed('start') || I.pressed('confirm') || I.pressed('a')) { if (lt < 120) lt = 120; else { KA.audio.sfx('ok'); abrir(); } I.clear(); } return; }
      if (sub) sub.update(); else menu.update();
    },
    draw(g) {
      fundo(g); correndo(g); KA.fx.draw(g); logo(g);
      if (!menu) { if (lt > 130) { const k = 1 + Math.sin(t * 0.09) * 0.035, bx = 122, by = 146; g.sprEx(A.get('tit:start'), bx, by, { s: k * E.outBack(U.clamp01((lt - 130) / 14)) }); if (lt > 144) { g.sprEx(KA.icon('chinelo'), bx - 58 + Math.sin(t * 0.12) * 3, by - 8, { s: 1.2 }); g.text('(' + KA.input.label('start') + ')', bx, by + 14, '#ffffff', { align: 'center', outline: true, alpha: 0.85 }); } } g.text('RECORDE ' + String(KA.save.data.hiscore).padStart(7, '0'), 8, H - 12, '#ffffff', { outline: true }); }
      else { const m = sub || menu, y = Math.max(120, H - m.h - 4); m.draw(g, 14, y); if (sub && m.items.length === 3) g.text(['Mais vidas e corações. Para quem está começando.', 'O jogo como ele foi pensado.', 'Poucos corações. Só para quem tem crachá de ouro.'][m.sel], 14, y - 11, '#ffffff', { outline: true }); }
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
