'use strict';
/* =========================================================
   Telas entre as fases:
     card      cartão de abertura da fase (e tela de carregamento)
     result    cartão de ponto com a nota da fase
     gameover  "JUSTA CAUSA!"
     select    escolher fase (carrossel que gira em 3D)
     album     álbum de figurinhas (páginas que viram)
     radio     Rádio da Firma: todas as músicas do jogo
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, PAL = KA.PAL, Bmp = KA.Bmp, A = KA.art, G = KA.game, W = KA.W, H = KA.H, E = U.ease, mat = KA.mat;
  const POSE = [['pijama', 'run', 62], ['kinhu', 'drive', 34], ['kinhu', 'sprint', 180], ['kinhu', 'sneak', 62], ['cafe', 'throw', 40], ['kinhu', 'fly', 40], ['kinhu', 'climb', 180], ['kinhu', 'scream', 20]];
  const atores = {}, ator = (l, s) => atores[l + s] || (atores[l + s] = KA.actor(KA.look[l], { s, w: Math.ceil(54 * s), h: Math.ceil(53 * s), oy: Math.ceil(48 * s) }));
  const pose = (i, t, s = 2.5) => ator(POSE[i][0], s).at(POSE[i][1], t, POSE[i][2]), poseTasks = (i, s = 2.5) => ator(POSE[i][0], s).tasks([POSE[i][1]], [POSE[i][2]]);
  const ok = () => KA.input.pressed('a') || KA.input.pressed('confirm') || KA.input.pressed('start');
  const mmss = t => { const s = Math.floor(t / 60); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const min = s => +s.slice(0, 2) * 60 + +s.slice(3), hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m) % 60).padStart(2, '0');
  const RANK = { S: ['#fffbe0', '#ffe070', '#ffbf30', '#e88a10'], A: ['#ffe0c0', '#ff9a50', '#ee4030', '#a81838'], B: ['#e0f4ff', '#80c0ff', '#3a7ae0', '#1c3a9a'], C: ['#e8ffd8', '#98dc70', '#48a050', '#1e5a40'] };
  const letra = (r, h = 84) => KA.ui.big(r, { h, th: 0.3, fat: 0.2, lw: 2, fill: RANK[r], ext: ['#3a1030', '#2a0a24', '#1a0618'], line2: '#ffffff', seed: 3 });
  A.def('menu:estrela', () => [1, 0].map(on => { const b = new Bmp(11, 11, 5, 5), c = C.list(on ? ['#c4700e', '#ffbf30', '#ffe890'] : ['#b8a888', '#d0c4a8', '#e0d8c0']), p = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i & 1 ? 2.1 : 5; p.push([5.5 + Math.cos(a) * r, 5.8 + Math.sin(a) * r]); } b.poly(p, (x, y) => D.pick(c, 1 - y / 11, x, y)); return b; }));
  const estrelas = (g, n, x, y) => { const s = A.get('menu:estrela'); for (let i = 0; i < 3; i++) g.spr(s[i < n ? 0 : 1], x + i * 12, y); };

  // nome da fase em letras grandes, em até duas linhas que caibam na largura
  function titulo(nome, maxW, h1 = 25, h2 = 19) {
    const o = { th: 0.25, wob: 0.35, lw: 1, gap: 0.16, ext: ['#7a2410', '#4e140a'] }, um = KA.ui.big(nome, Object.assign({ h: h1 }, o)); if (um.w <= maxW) return [um];
    const w = nome.split(' '); let k = 1, best = 1e9; for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < best) { best = d; k = i; } }
    for (let h = h2; h > 11; h--) { const l = [w.slice(0, k).join(' '), w.slice(k).join(' ')].map(s => KA.ui.big(s, Object.assign({ h }, o))); if (Math.max(l[0].w, l[1].w) <= maxW || h === 12) return l; }
  }
  const raios = (g, cx, cy, t, c, a, n = 16) => { for (let i = 0; i < n; i++) { const q = (i / n) * U.TAU + t, w = U.TAU / n / 2; g.poly([[cx, cy], [cx + Math.cos(q) * 420, cy + Math.sin(q) * 420], [cx + Math.cos(q + w) * 420, cy + Math.sin(q + w) * 420]], c, { alpha: a }); } };

  /* =====================================================
     CARTÃO DA FASE: chão de relógios em Mode 7, ponteiros
     correndo até a hora da fase; a arte da fase carrega aqui
     ===================================================== */
  A.def('menu:relogio', () => {
    const b = new Bmp(256, 256), P = C.list(['#c8a878', '#e8d4a8', '#fff4d8', '#ffffff']), N = C.list(['#0a1a44', '#12295e', '#1c3a7c', '#2a4e9a']);
    b.rect(0, 0, 256, 256, (x, y) => D.pick(N, 0.42 + (((x >> 5) + (y >> 5)) & 1 ? 0.14 : -0.08) + U.hash2(x, y, 3) * 0.16, x, y));
    b.ellipse(128, 128, 116, 116, (nx, ny, x, y) => D.pick(C.list(['#7a3a10', '#c4700e', '#ffbf30', '#ffe890']), 0.5 - (nx + ny) * 0.4, x, y)); b.ellipse(128, 128, 104, 104, (nx, ny, x, y) => D.pick(P, 0.95 - (nx * nx + ny * ny) * 0.4, x, y));
    for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, r0 = i % 5 ? 95 : 86; b.line(128 + Math.sin(a) * r0, 128 - Math.cos(a) * r0, 128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100, '#20141c', i % 5 ? 1 : 4); }
    for (const [s, a] of [['12', 0], ['3', 90], ['6', 180], ['9', 270]]) { const q = KA.big(s, { h: 26, th: 0.24, fill: ['#20141c', '#20141c'], top: null, line: null, gap: 0.2 }); b.paste(q, 128 + Math.sin(a * U.DEG) * 66 - q.w / 2, 128 - Math.cos(a * U.DEG) * 66 - q.h / 2); }
    b.text('TRAMPO S.A.', 128, 150, '#8a5a30', { align: 'center' }); b.opaque = true; return KA.gfx.tex(b);
  });
  let c;
  KA.scene('card', {
    preload: () => [...A.preload(['menu:relogio', 'sil:kinhu', 'menu:estrela']), () => KA.icon('chinelo')],
    focus: () => [96, 150],
    init(o) {
      const i = o.phase, p = KA.phases[i]; c = { i, p, t: 0, cam: KA.gfx.cam7({}), nome: titulo(p.nome, 280), a: 0, go: false, tasks: [...poseTasks(i)], total: 0 };
      if (!G.loaded[p.scene] && KA.scenes[p.scene] && KA.scenes[p.scene].preload) c.tasks.push(...KA.scenes[p.scene].preload()); c.total = Math.max(1, c.tasks.length);
      c.de = i ? min(KA.phases[i - 1].fim) : min('08:50'); c.ate = min(p.hora); KA.audio.play('cartao');
    },
    update() {
      c.t++; const t0 = root.performance ? performance.now() : 0; while (c.tasks.length && (root.KA_TEST || performance.now() - t0 < 9)) c.tasks.shift()(); if (!c.tasks.length) G.loaded[c.p.scene] = true;
      if (c.t < 66 && c.t % 6 === 0) KA.audio.sfx('count', { vol: 0.5 }); if (c.t === 14) KA.audio.sfx('whoosh');
      if (!c.go && !c.tasks.length && c.t > 40 && (ok() || (KA.ui.auto && c.t > 90))) { c.go = true; KA.audio.sfx('ok'); KA.audio.stop(0.5); G.enter(c.i, { trans: 'iris' }); }
    },
    draw(g) {
      const { p, t, cam } = c, cor = p.cor.map(C.of), k = E.outCubic(U.clamp01(t / 70)), hor = 98, m = U.lerp(c.de, c.ate, E.inOut(U.clamp01((t - 4) / 62)));
      g.gradV(0, hor + 1, [cor[2], cor[1], cor[0]]); g.clip(0, 0, W, hor); raios(g, 96, hor, t * 0.004, '#ffffff', 0.1); g.clip();
      const an = t * 0.006 + (1 - k) * 3; cam.ang = an + 0.4; const R = U.lerp(460, 206, k); cam.x = 128 - Math.sin(an) * R; cam.y = 128 + Math.cos(an) * R; cam.z = U.lerp(200, 83, k); cam.hor = hor; cam.f = 230; g.mode7(A.get('menu:relogio'), cam, { y0: hor, fog: { c: cor[0], near: 240, far: 900, max: 0.96 } });
      const pt = (a, len, w, cc) => { const dx = Math.sin(a), dy = -Math.cos(a), P = [[-12, w], [len, w * 0.35], [len, -w * 0.35], [-12, -w]].map(([l, s]) => cam.project(128 + dx * l - dy * s, 128 + dy * l + dx * s, 1)); if (P.every(Boolean)) g.poly(P.map(q => [q.x, q.y]), cc); };
      pt((m / 720) * U.TAU, 48, 5, '#20141c'); pt((m / 60) * U.TAU, 80, 4, '#20141c'); pt(t * 0.12, 88, 1.6, '#e23040');
      const q = cam.project(128, 128, 0), px = q ? q.x : 96, py = q ? q.y : 180; g.oval(px, py + 1, 32, 8, '#20141c', { alpha: 0.45 }); if (!poseTasks || c.tasks.length < c.total) g.sprEx(pose(c.i, t), px, py + 3, { s: E.outBack(U.clamp01((t - 8) / 20)) || 0.01 });
      // letreiro
      const sl = E.outBack(U.clamp01((t - 10) / 20)); g.poly([[0, 8], [86 * sl, 8], [78 * sl, 22], [0, 22]], '#e23040'); if (sl > 0.8) { g.text('FASE ' + (c.i + 1), 10, 11, '#ffffff'); g.text(p.estilo, 92, 11, '#ffffff', { outline: true }); }
      c.nome.forEach((b, i) => { const s = E.outCubic(U.clamp01((t - 16 - i * 6) / 18)); g.sprEx(b, U.lerp(-b.w, 8 + b.w / 2, s), (c.nome.length > 1 ? 37 : 46) + i * 25, {}); });
      g.rect(W - 78, 6, 72, 24, PAL.out); g.rect(W - 77, 7, 70, 22, '#3a0c14'); g.text(hhmm(m), W - 42, 11, '#ff6a50', { align: 'center', scale: 2, shadow: null });
      // painel com objetivo e controles
      const pk = E.outBack(U.clamp01((t - 30) / 18)); if (pk > 0) { const x = Math.round(W - 188 * pk), y = 78, nl = KA.font.wrap(p.objetivo, 160).length, h = 30 + nl * 11 + p.controles.length * 14; KA.ui.box(g, x, y, 182, h, 'azul'); g.text('OBJETIVO', x + 10, y + 8, '#ffbf30'); g.para(p.objetivo, x + 10, y + 19, 162, '#ffffff'); let yy = y + 24 + nl * 11; for (const [b, s] of p.controles) { const L = b.replace(/[ABCQE]/g, q => KA.input.label({ Q: 'l', E: 'r' }[q] || q.toLowerCase())), w = KA.ui.key(g, L, x + 10, yy); g.text(s, x + 16 + w, yy + 2, '#e9effb'); yy += 14; } }
      if (c.tasks.length) { const v = 1 - c.tasks.length / c.total; g.text('CARREGANDO', 96, 196, '#ffffff', { align: 'center', outline: true }); g.rect(50, 206, 92, 6, PAL.out); g.rect(51, 207, Math.round(90 * v), 4, '#ffbf30'); }
      else if (t > 46) { const s = 'APERTE ' + KA.input.label('a') + ' PARA COMEÇAR', w = KA.font.width(s) + 16; g.rect(96 - (w >> 1), 197, w, 15, PAL.out, 0.72); g.rect(96 - (w >> 1), 211, w, 1, '#ffbf30'); if ((t >> 4) % 3) g.text(s, 96, 201, '#ffffff', { align: 'center' }); }
      KA.fx.draw(g);
    },
  });

  /* =====================================================
     RESULTADO: cartão de ponto carimbado com a nota
     ===================================================== */
  A.def('menu:tapete', () => { const b = new Bmp(128, 128), N = C.list(['#0a1c48', '#12295e', '#1c3a7c']); b.rect(0, 0, 128, 128, (x, y) => D.pick(N, ((x + y) >> 5) & 1 ? 0.62 : 0.4, x, y, 0.7)); const r = KA.item.get('chinelo', 0), v = KA.item.get('vale', 0); b.paste(r.mono('#2a4e9a'), 21, 21); b.paste(v.mono('#2a4e9a'), 88, 88); b.opaque = true; return b; });
  const FRASE = { S: [['FUNCIONÁRIO', 'DO SÉCULO!'], 'A foto já está na parede. Emoldurada.'], A: [['FUNCIONÁRIO', 'DO MÊS!'], 'Ganhou um aperto de mão e um bombom.'], B: [['DENTRO', 'DA META!'], 'O chefe disse "ok". Isso é muito, vindo dele.'], C: [['PASSOU NA', 'EXPERIÊNCIA!'], 'Por pouco. Mas passou.'] };
  let r;
  KA.scene('result', {
    preload: () => [...A.preload(['menu:tapete', 'menu:estrela', 'sil:kinhu']), ...ator('kinhu', 2.5).tasks(['cheer', 'win'], [18]), ...[0, 1, 2, 3].map(i => () => KA.dog.get('happy', i / 4, -30, { s: 2.2 }))],
    focus: () => [304, 150],
    init(o) {
      const i = o.phase, s = G.stats || (G.resetStats(), G.stats), q = G.grade(), d = KA.save.data, b = d.best[i], ord = 'CBAS'; const bonus = { S: 10000, A: 5000, B: 2000, C: 500 }[q.rank], semDano = s.hits === 0 && !s.deaths ? 3000 : 0; G.run.score += bonus + semDano;
      const ganho = G.run.score - s.score0, novo = !b || ord.indexOf(q.rank) > ord.indexOf(b.rank) || (q.rank === b.rank && s.time < b.time); if (novo) d.best[i] = { rank: q.rank, time: s.time, score: Math.max(ganho, b ? b.score : 0) };
      d.unlocked = Math.max(d.unlocked, Math.min(KA.phases.length, i + 2)); d.hiscore = Math.max(d.hiscore, G.run.score); G.cp = null;
      if (i === KA.phases.length - 1) { d.done = true; if (!G.practice) d.run = null; KA.save.persist(); } else if (!G.practice) { G.run.phase = i + 1; G.saveRun(); } else KA.save.persist();
      r = { i, q, s, t: 0, novo: novo && !!b, bonus: bonus + semDano, ganho, p: KA.phases[i], out: false, end: 0, saida: hhmm(Math.min(min(KA.phases[i].fim), min(KA.phases[i].hora) + Math.max(1, Math.floor(s.time / 60 / (KA.phases[i].par * 1.15) * (min(KA.phases[i].fim) - min(KA.phases[i].hora)))))) };
      r.rows = [['ENTRADA', r.p.hora], ['SAÍDA', r.saida], ['TEMPO DE FASE', mmss(s.time), q.a], ['TOMBOS E DANOS', s.deaths ? s.hits + ' + ' + s.deaths + (s.deaths > 1 ? ' QUEDAS' : ' QUEDA') : String(s.hits), q.h], ['VALES', s.coinsTotal ? s.coins + '/' + s.coinsTotal : String(s.coins), q.c]]; r.T = 40 + r.rows.length * 20; KA.audio.play('resultado');
    },
    update() {
      const t = ++r.t; if (t === 8) KA.audio.sfx('paper'); r.rows.forEach((_, k) => { if (t === 40 + k * 20) KA.audio.sfx('stamp', { vol: 0.6, rate: 1.2 }); }); if (t > r.T && t < r.T + 46 && t % 4 === 0) KA.audio.sfx('count');
      if (t === r.T + 74) { KA.audio.sfx('stamp'); KA.fx.shake(7, 20); KA.fx.burst(176, 166, { n: 24, spd: 4, cols: RANK[r.q.rank], g: 0.06, scr: true }); } if (t === r.T + 84) { KA.audio.sfx('rank'); if (r.q.rank === 'S' || r.q.rank === 'A') KA.fx.confetti(r.q.rank === 'S' ? 90 : 45); }
      if (t < r.T + 74 && ok() && t > 20) { r.t = r.T + 73; KA.input.clear(); return; }
      if (!r.out && t > r.T + 100 && (ok() || (KA.ui.auto && t > r.T + 150))) { r.out = true; KA.audio.sfx('ok'); KA.audio.stop(0.5); if (G.practice) G.go('select', {}, 'mosaic'); else if (r.i >= KA.phases.length - 1) G.go('ending', {}, 'white'); else if (KA.scenes.cut) G.go('cut', { to: r.i + 1 }, 'kinhu'); else G.startPhase(r.i + 1, { trans: 'kinhu' }); }
    },
    draw(g) {
      const t = r.t; g.rotozoom(A.get('menu:tapete'), { cx: t * 0.5, cy: t * 0.35, zoom: 1.4 + Math.sin(t * 0.007) * 0.3, ang: Math.sin(t * 0.004) * 0.5, wrap: true }); g.fade(0.25, '#00103a');
      const y0 = Math.round(U.lerp(H + 10, 8, E.outBack(U.clamp01(t / 26)))), x = 10; KA.ui.box(g, x, y0, 216, 200, 'papel'); g.rect(x + 5, y0 + 5, 206, 24, '#00153b'); g.text('CARTÃO DE PONTO', x + 12, y0 + 9, '#ffbf30'); g.text('TRAMPO S.A.', x + 204, y0 + 9, '#ffffff', { align: 'right' }); g.text('FUNCIONÁRIO: KINHU', x + 12, y0 + 19, '#c8d8ff');
      const nm = KA.font.width(r.p.nome) > 160 ? r.p.nome.slice(0, 26) + '...' : r.p.nome; g.text('FASE ' + (r.i + 1) + ': ' + nm, x + 12, y0 + 34, '#7a2410', { shadow: null });
      r.rows.forEach(([a, v, n], k) => { const y = y0 + 48 + k * 15; g.rect(x + 10, y + 11, 196, 1, '#d8c090'); if (t < 40 + k * 20) return; const z = Math.max(0, 1 - (t - 40 - k * 20) / 6); g.rect(x + 11, y + 2, 4, 6, '#20141c'); g.text(a, x + 20, y + 2, '#6a4a30', { shadow: null }); g.text(v, x + 164 - z * 14, y + 2, z > 0 ? '#e23040' : '#20141c', { align: 'right', shadow: null }); if (n !== undefined) estrelas(g, n, x + 176, y + 5); });
      const y1 = y0 + 128, k = U.clamp01((t - r.T) / 46), fig = KA.save.data.stickers[r.i] || 0; if (t > r.T) { g.text('BÔNUS', x + 20, y1, '#6a4a30', { shadow: null }); g.text('+' + Math.round(r.bonus * k), x + 100, y1, '#20141c', { align: 'right', shadow: null }); g.text('PONTOS', x + 20, y1 + 13, '#6a4a30', { shadow: null }); g.text(String(Math.round(U.lerp(r.s.score0, G.run.score, k))).padStart(7, '0'), x + 100, y1 + 13, '#c02c3c', { align: 'right', shadow: null }); }
      g.text('FIGURINHAS', x + 20, y1 + 28, '#6a4a30', { shadow: null }); for (let i = 0; i < 3; i++) { const on = fig & (1 << i), b = on && A.defs.has('fig:' + r.i + ':' + i) ? A.get('fig:' + r.i + ':' + i) : null, X = x + 20 + i * 24, Y = y1 + 38; g.rect(X, Y, 21, 24, PAL.out); g.rect(X + 1, Y + 1, 19, 22, on ? '#ffbf30' : '#d8c8a0'); if (b) g.sprEx(b, X + 10.5 - (28 - b.ox) * 0.3, Y + 12 - (32 - b.oy) * 0.3, { s: 0.3 }); else g.text(on ? '★' : '?', X + 10, Y + 9, on ? '#7a2410' : '#a89868', { align: 'center', shadow: null }); }
      const st = t - (r.T + 62); if (st > 0) { const q = U.clamp01(st / 12), b = letra(r.q.rank), s = U.lerp(6, 0.74, q * q) * (st > 12 ? 1 + 0.12 * Math.sin((st - 12) * 0.6) * Math.exp(-(st - 12) * 0.12) : 1); if (q >= 1) { g.ring(166, y0 + 158, 36, 3, RANK[r.q.rank][2], 0.85); g.ring(166, y0 + 158, 31, 1, RANK[r.q.rank][2], 0.7); } g.sprEx(b, 166, y0 + 158, { s, rot: -0.16, alpha: Math.min(1, q * 1.6) }); }
      const kx = 304, ky = 196, fim = t > r.T + 74; g.oval(kx, ky, 34, 6, '#00081e', { alpha: 0.5 }); g.oval(kx + 46, ky + 2, 20, 4, '#00081e', { alpha: 0.5 }); g.spr(ator('kinhu', 2.5).at(fim && r.q.rank !== 'C' ? 'cheer' : 'win', t, 18), kx, ky); g.spr(KA.dog.at('happy', t, -30, { s: 2.2 }), kx + 46, ky + 3);
      if (fim) { const F = FRASE[r.q.rank], z = E.outBack(U.clamp01((t - r.T - 76) / 14)); F[0].forEach((s, i) => { const b = KA.ui.big(s, { h: 15, th: 0.24, wob: 0.3, gap: 0.17, ext: ['#7a2410'] }); g.sprEx(b, 304, 26 + i * 21, { s: z * Math.min(1, 150 / b.w) }); }); KA.font.wrap(F[1], 146).forEach((s, i) => g.text(s, 304, 62 + i * 11, '#ffffff', { align: 'center', outline: true })); if (r.novo && (t >> 4) % 4) g.text('NOVO RECORDE PESSOAL!', 304, 5, '#ffe070', { align: 'center', outline: true }); }
      if (t > r.T + 100 && (t >> 4) % 3) g.text(KA.input.label('a') + ' = CONTINUAR', W - 8, H - 11, '#ffffff', { align: 'right', outline: true }); KA.fx.draw(g);
    },
  });

  /* =====================================================
     JUSTA CAUSA (fim de jogo)
     ===================================================== */
  A.def('go:caixa', () => KA.photo(m => { const P = mat(['#7a5228', '#b08048', '#d8ac70', '#f4d8a4'], { dither: 0.5 }); m.box(0, 8, 0, 34, 16, 22, P); m.part(); m.box(0, 8, 11.4, 6, 16, 0.6, mat(['#c8a060', '#e8cc90'])); m.part(); m.box(-9, 19, 0, 9, 8, 1.4, mat('#4888d0')); m.part(); m.limb(8, 16, -2, 8, 21, -2, 3, 3.6, mat(['#7a2a1a', '#b84a2a', '#e07a48'])); m.part(); for (let i = 0; i < 6; i++) m.ball(8 + Math.cos(i) * 2.8, 25 + (i % 3) * 2, -2 + Math.sin(i) * 2.8, 2.4, mat(PAL.leaf)); m.part(); m.limb(0, 17, 5, 3, 24, 5, 1.4, 1.4, mat('#ffbf30')); }, { w: 110, h: 90, ox: 55, oy: 80, s: 2.5, yaw: -18, pitch: 12 }));
  let o0;
  KA.scene('gameover', {
    preload: () => [...A.preload(['go:caixa']), ...ator('kinhu', 2.5).tasks(['sit'], [24], TRISTE), ...[0, 1, 2, 3].map(i => () => KA.dog.get('sit', i / 4, -34, { s: 2.2 }))],
    init() {
      const recomeca = () => { G.run.lives = [6, 4, 3][G.diff]; G.run.score = 0; G.run.coins = 0; KA.audio.stop(0.4); if (G.stats) { G.stats.deaths++; } if (!G.practice) G.saveRun(); G.enter(G.run.phase, { retry: true, trans: 'kinhu' }); };
      const sai = () => { KA.audio.stop(0.4); if (!G.practice) { G.run.lives = [6, 4, 3][G.diff]; G.run.score = 0; G.saveRun(); } G.go(G.practice ? 'select' : 'title', {}, 'mosaic'); };
      o0 = { t: 0, menu: new KA.ui.Menu([{ label: 'RECORRER DA DECISÃO', ok: recomeca }, { label: 'ACEITAR E IR PRA CASA', ok: sai }], { w: 190, style: 'escuro' }) }; KA.audio.play('gameover');
    },
    update() { o0.t++; if (o0.t === 30) { KA.audio.sfx('stamp'); KA.fx.shake(8, 24); } if (o0.t === 70) KA.audio.sfx('whine'); if (o0.t > 60 && !G.trans) { o0.menu.update(); if (KA.ui.auto && o0.t > 120) o0.menu.items[0].ok(); } },
    draw(g) {
      const t = o0.t; g.gradV(0, H, ['#0a0a1c', '#141430', '#1e1c3e']); g.poly([[150, -4], [190, -4], [268, 190], [72, 190]], '#ffe8b0', { blend: 'add', alpha: 0.1 }); g.oval(170, 190, 100, 14, '#ffe8b0', { blend: 'add', alpha: 0.14 });
      g.spr(A.get('go:caixa'), 226, 192); g.oval(164, 191, 34, 6, '#05050f', { alpha: 0.6 }); g.spr(ator('kinhu', 2.5).at('sit', t * 0.6, 24, TRISTE), 160, 194); g.spr(KA.dog.at('sit', t * 0.5, -34 + 68, { s: 2.2 }), 102, 192);
      for (let i = 0; i < 46; i++) { const x = U.mod(i * 71 + t * -1.6, W + 20) - 10, y = U.mod(i * 47 + t * (5 + (i % 3)), H + 20) - 10; g.line(x, y, x - 2, y + 7, '#8aa0e0', 0.35); }
      const k = U.clamp01((t - 18) / 12), b = KA.ui.big('JUSTA CAUSA!', { h: 30, th: 0.26, wob: 0.5, lw: 2, fill: ['#ffd0a0', '#ff7a50', '#e23040', '#a01838'], ext: ['#5a0c18', '#30050c'] }); if (t > 18) g.sprEx(b, W / 2, 34, { s: U.lerp(6, 1, k * k), rot: -0.05, alpha: Math.min(1, k * 1.5) }); if (t > 44) g.text('SR. CATRACA CARIMBOU A SUA DEMISSÃO.', W / 2, 60, '#ffd0c0', { align: 'center', max: (t - 44) * 0.8, outline: true });
      if (t > 60) o0.menu.draw(g, W - 200, 73);
    },
  });
  const TRISTE = { key: 'triste', face: { mouth: 'sad', eyes: 'half', brow: 0.9 }, pose: { head: [0, 14, 4] } };

  /* =====================================================
     ESCOLHER FASE: carrossel com escala
     ===================================================== */
  A.def('menu:cadeado', () => KA.photo(m => { const O = mat(['#8a4a08', '#d88a10', '#ffbf30', '#ffe890'], { gloss: 0.4 }), M = mat(PAL.metal, { gloss: 0.4 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI, b = ((i + 1) / 8) * Math.PI; m.limb(Math.cos(a) * 5, 14 + Math.sin(a) * 6, 0, Math.cos(b) * 5, 14 + Math.sin(b) * 6, 0, 1.6, 1.6, M, { id: m.pid }); } m.part(); m.box(0, 7, 0, 17, 14, 7, O); m.part(); m.ball(0, 8.4, 3.6, 2, mat(['#20141c', '#3a2a34'])); m.limb(0, 8, 3.7, 0, 4, 3.7, 1, 1.2, mat(['#20141c', '#3a2a34'])); }, { w: 40, h: 46, ox: 20, oy: 42, s: 1.7, yaw: 16, pitch: 8 }));
  let s0; const cartas = [];
  function carta(i) {
    const p = KA.phases[i], d = KA.save.data, aberta = i < d.unlocked || d.done, b = new Bmp(104, 134), cor = p.cor.map(C.of), best = d.best[i]; b.roundRect(0, 0, 104, 134, 6, PAL.out); b.roundRect(1, 1, 102, 132, 5, aberta ? '#fff4d8' : '#5c5674'); b.roundRect(2, 2, 101, 131, 5, aberta ? '#c89858' : '#38324c'); b.roundRect(2, 2, 100, 130, 5, aberta ? '#f8ecd0' : '#4a4460');
    b.rect(6, 16, 92, 76, PAL.out); b.gradV(7, 17, 90, 74, aberta ? [cor[2], cor[1], cor[0]] : ['#1c1828', '#2a2438', '#38324c']);
    if (aberta) { const q = new Bmp(90, 74), sp = pose(i, 6, 1.7); q.ellipse(45, 68, 24, 5, (nx, ny, x, y) => (D.on(x, y, 0.55) ? cor[2] : null)); q.paste(sp, 45 - sp.ox, 69 - sp.oy); b.paste(q, 7, 17); } else { const q = A.get('menu:cadeado'); b.paste(q, 52 - q.ox, 78 - q.oy); }
    if (aberta && best) { const l = letra(best.rank, 26); b.paste(l, 82 - l.w / 2, 76 - l.h / 2); } if (aberta) for (let k = 0; k < 3; k++) b.paste(KA.icon((d.stickers[i] || 0) & (1 << k) ? 'fig' : 'figOff'), 9 + k * 9, 80); return b.center();
  }
  // letras da carta em tamanho real (a arte encolhe com a distância, o texto não)
  function letreiroCarta(g, i, x, y, sx, sy, k) {
    const w = 104 * sx; if (w < 62) return; const p = KA.phases[i], d = KA.save.data, aberta = i < d.unlocked || d.done, x0 = x - w / 2, y0 = y - 67 * sy, o = { shadow: null, alpha: U.clamp01((w - 62) / 10) };
    g.text('FASE ' + (i + 1), x0 + 8 * sx, y0 + 6 * sy, aberta ? '#7a2410' : '#8a84a8', o); if (aberta) g.text(p.hora, x0 + 97 * sx, y0 + 6 * sy, '#c02c3c', Object.assign({ align: 'right' }, o));
    KA.font.wrap(aberta ? p.nome : '? ? ?', k > 0.97 ? 92 : 68).slice(0, 3).forEach((s, n) => g.text(s, x, y0 + 96 * sy + n * 10, aberta ? '#20141c' : '#8a84a8', Object.assign({ align: 'center' }, o)));
  }
  KA.scene('select', {
    preload: () => [...A.preload(['menu:tapete', 'menu:cadeado', 'sil:kinhu']), ...POSE.map((_, i) => () => pose(i, 6, 1.7))],
    focus: () => [W / 2, 84],
    init() { const d = KA.save.data; s0 = { t: 0, sel: G.practiceSel === undefined ? Math.min(d.unlocked, KA.phases.length) - 1 : G.practiceSel, diff: d.opt.diff }; s0.pos = s0.sel - 2; for (let i = 0; i < KA.phases.length; i++) cartas[i] = carta(i); KA.audio.play('cartao'); },
    update() {
      const I = KA.input, N = KA.phases.length, d = KA.save.data; s0.t++; const rep = a => I.pressed(a) || (I.held[a] > 20 && I.held[a] % 9 === 0); if (rep('left')) { s0.sel--; KA.audio.sfx('move'); } if (rep('right')) { s0.sel++; KA.audio.sfx('move'); } if (I.pressed('up') || I.pressed('down')) { s0.diff = U.mod(s0.diff + (I.pressed('up') ? 1 : -1), 3); d.opt.diff = s0.diff; KA.save.persist(); KA.audio.sfx('move'); }
      s0.pos += (s0.sel - s0.pos) * 0.16; const i = U.mod(s0.sel, N); if (I.pressed('back') || I.pressed('b')) { KA.audio.sfx('back'); G.practiceSel = undefined; G.go('title', {}, 'mosaic'); return; }
      if (ok() && s0.t > 10) { if (i < d.unlocked || d.done) { KA.audio.sfx('ok'); KA.audio.stop(0.4); G.practice = true; G.practiceSel = i; G.newRun(s0.diff, i); G.startPhase(i, { trans: 'kinhu' }); } else { KA.audio.sfx('locked'); KA.ui.toast('TERMINE A FASE ' + i + ' PARA ABRIR ESTA'); } }
    },
    draw(g) {
      const t = s0.t, N = KA.phases.length; g.rotozoom(A.get('menu:tapete'), { cx: t * 0.4, cy: -t * 0.3, zoom: 1.6, ang: 0.3, wrap: true }); g.fade(0.35, '#00103a'); g.oval(W / 2, 140, 190, 26, '#4a80e0', { blend: 'add', alpha: 0.12 }); g.oval(W / 2, 140, 130, 17, '#4a80e0', { blend: 'add', alpha: 0.12 });
      const L = cartas.map((b, i) => { const a = ((i - s0.pos) / N) * U.TAU; return { b, i, x: W / 2 + Math.sin(a) * 152, z: Math.cos(a) }; }).sort((a, b) => a.z - b.z); for (const q of L) { const k = (q.z + 1) / 2, s = 0.42 + 0.58 * k * k; g.oval(q.x, 100 + 34 * k + 6, 48 * s, 7 * s, '#00081e', { alpha: 0.4 }); const y = 78 + 13 * k + (q.z > 0.98 ? Math.sin(t * 0.06) * 2 : 0), sx = s * (0.72 + 0.28 * Math.abs(q.z)); g.sprEx(q.b, q.x, y, { sx, sy: s, tint: k < 0.97 ? ['#00103a', (1 - k) * 0.7] : undefined }); letreiroCarta(g, q.i, q.x, y, sx, s, k); }
      const i = U.mod(s0.sel, N), p = KA.phases[i], d = KA.save.data, ab = i < d.unlocked || d.done, b = d.best[i]; KA.ui.box(g, 20, 160, W - 40, 38, 'azul'); g.text(ab ? p.nome : 'FASE FECHADA', 30, 167, '#ffe070'); g.text(ab ? p.estilo : '', W - 30, 167, '#c8d8ff', { align: 'right' }); g.text(ab ? (b ? 'MELHOR: NOTA ' + b.rank + '  TEMPO ' + mmss(b.time) + '  PONTOS ' + b.score : 'AINDA NÃO CONCLUÍDA') : 'TERMINE A ANTERIOR PRIMEIRO', 30, 181, '#ffffff'); g.text('▲▼ ' + G.DIFF[s0.diff], W - 30, 181, '#90f0a8', { align: 'right' });
      g.text('◄ ► ESCOLHER    ' + KA.input.label('a') + ' JOGAR    ' + KA.input.label('b') + ' VOLTAR', W / 2, 203, '#ffffff', { align: 'center', outline: true }); g.sprEx(KA.ui.big('ESCOLHA A FASE', { h: 15, th: 0.24, wob: 0.3, gap: 0.18, ext: ['#7a2410'] }), W / 2, 11);
    },
  });

  /* =====================================================
     ÁLBUM DE FIGURINHAS: páginas que viram em perspectiva
     ===================================================== */
  const PW = 170, PH = 150; let al; const pgs = new Map();
  const papel = (b, esq) => { b.rect(0, 0, b.w, b.h, (x, y) => D.pick(C.list(['#d8bc88', '#ecd8b0', '#f8ecd0', '#fffaf0']), 0.86 - Math.pow((esq ? x : PW - x) / PW, 6) * 0.55 - U.noise(x / 14, y / 14, 3) * 0.12, x, y)); for (let y = 0; y < b.h; y++) b.px[y * b.w + (esq ? 0 : b.w - 1)] = C.of('#a88a58'); b.rect(0, 0, b.w, 1, '#a88a58'); b.rect(0, b.h - 1, b.w, 1, '#a88a58'); return b; };
  function pagina(i, lado) {
    const key = i + '|' + lado; if (pgs.has(key)) return pgs.get(key); const p = KA.phases[i], b = papel(new Bmp(PW, PH), !lado), F = p.figs || [], m = KA.save.data.stickers[i] || 0, cor = p.cor.map(C.of);
    const cola = (k, x, y) => { const on = m & (1 << k), def = 'fig:' + i + ':' + k; b.roundRect(x - 3, y - 3, 62, 70, 3, on ? PAL.out : '#c8ac78'); if (on) { b.roundRect(x - 2, y - 2, 60, 68, 2, (X, Y) => D.pick(C.list(['#c4700e', '#ffbf30', '#fff0a0']), 0.5 + 0.5 * Math.sin((X + Y) * 0.16), X, Y)); const a = A.defs.has(def) ? A.get(def) : null; if (a) b.paste(a, x, y); else { b.gradV(x, y, 56, 64, cor); b.text('★', x + 28, y + 28, '#ffffff', { align: 'center' }); } } else { b.roundRect(x - 1, y - 1, 58, 66, 2, '#e4d0a4'); b.text('?', x + 28, y + 24, '#b89c68', { align: 'center', scale: 2, shadow: null }); b.text(String(i * 3 + k + 1).padStart(2, '0'), x + 28, y + 46, '#b89c68', { align: 'center', shadow: null }); } };
    if (!lado) { b.rect(8, 8, PW - 20, 20, cor[2]); b.rect(8, 8, PW - 20, 9, C.mix(cor[2], cor[1], 0.4)); b.text('FASE ' + (i + 1), 14, 14, '#ffffff'); b.text(p.hora, PW - 18, 14, '#ffe070', { align: 'right' }); KA.font.wrap(p.nome, PW - 26).forEach((s, k) => b.text(s, 12, 34 + k * 10, '#7a2410', { shadow: null })); cola(0, 54, 64); } else { cola(1, 16, 30); cola(2, 94, 30); b.text('ÁLBUM DO KINHU', PW / 2, 126, '#a88a58', { align: 'center', shadow: null }); b.text(i + 1 + ' / ' + KA.phases.length, PW / 2, 137, '#a88a58', { align: 'center', shadow: null }); }
    pgs.set(key, b); return b;
  }
  const FPOS = [[-170 + 54, 64], [16, 30], [94, 30]];
  KA.scene('album', {
    preload: () => A.preload(['menu:tapete', 'sil:kinhu']),
    init() { pgs.clear(); al = { t: 0, pg: 0, sel: 0, flip: 0, de: 0, dir: 1 }; KA.audio.play('calma'); },
    update() {
      const I = KA.input, N = KA.phases.length; al.t++; if (al.flip > 0) { al.flip = Math.max(0, al.flip - 1 / 26); return; } const vira = d => { const n = U.mod(al.pg + d, N); al.de = al.pg; al.pg = n; al.dir = d; al.flip = 1; al.sel = d > 0 ? 0 : 2; KA.audio.sfx('paper'); };
      if (I.pressed('right')) { if (al.sel < 2) { al.sel++; KA.audio.sfx('move'); } else vira(1); } if (I.pressed('left')) { if (al.sel > 0) { al.sel--; KA.audio.sfx('move'); } else vira(-1); } if (I.pressed('r') || I.pressed('down')) vira(1); if (I.pressed('l') || I.pressed('up')) vira(-1);
      if (I.pressed('back') || I.pressed('b') || I.pressed('start')) { KA.audio.sfx('back'); G.go('title', {}, 'mosaic'); }
    },
    draw(g) {
      const t = al.t, cx = W / 2, y = 22; g.rotozoom(A.get('menu:tapete'), { cx: t * 0.2, cy: t * 0.2, zoom: 1.5, ang: 0.4, wrap: true }); g.fade(0.4, '#1a0a20'); g.rect(cx - PW - 7, y - 5, PW * 2 + 14, PH + 12, PAL.out); g.rect(cx - PW - 6, y - 4, PW * 2 + 12, PH + 10, '#8a1c28'); g.rect(cx - PW - 6, y - 4, PW * 2 + 12, 2, '#d03a40'); for (let i = 3; i > 0; i--) { g.rect(cx - PW - i, y + i, PW * 2 + i * 2, PH, '#c8ac78'); }
      const f = al.flip, k = 1 - f, dir = al.dir, eL = f > 0 && dir > 0 ? al.de : al.pg, eR = f > 0 && dir < 0 ? al.de : al.pg; g.spr(pagina(eL, 0), cx - PW, y); g.spr(pagina(eR, 1), cx, y);
      if (f > 0) { const q = E.inOut(k), a = dir > 0 ? q * Math.PI : (1 - q) * Math.PI, cs = Math.cos(a), lift = Math.sin(a) * 16, x = cx + cs * PW; if (dir > 0 ? cs >= 0 : cs > 0) g.quad(pagina(dir > 0 ? al.de : al.pg, 1), [[cx, y], [x, y - lift], [x, y + PH + lift * 0.6], [cx, y + PH]]); else g.quad(pagina(dir > 0 ? al.pg : al.de, 0), [[x, y - lift], [cx, y], [cx, y + PH], [x, y + PH + lift * 0.6]]); }
      else { const [fx, fy] = FPOS[al.sel], x = cx + fx - 5, yy = y + fy - 5, p = 1 + (t >> 3) % 2; for (const [a, b, c2, d] of [[-p, -p, 12, 2], [-p, -p, 2, 12], [66 + p - 12, -p, 12, 2], [66 + p - 2, -p, 2, 12], [-p, 74 + p - 2, 12, 2], [-p, 74 + p - 12, 2, 12], [66 + p - 12, 74 + p - 2, 12, 2], [66 + p - 2, 74 + p - 12, 2, 12]]) g.rect(x + a, yy + b, c2, d, '#e23040'); }
      for (let x = 0; x < 5; x++) g.rect(cx - 2 + x, y, 1, PH, '#7a5a30', [0.1, 0.2, 0.3, 0.2, 0.1][x]);
      const tot = Object.values(KA.save.data.stickers).reduce((a, v) => a + (v & 1) + ((v >> 1) & 1) + ((v >> 2) & 1), 0), F = (KA.phases[al.pg].figs || [])[al.sel], on = (KA.save.data.stickers[al.pg] || 0) & (1 << al.sel); KA.ui.box(g, 16, 180, W - 32, 32, 'azul'); g.text(on && F ? F.nome : 'FIGURINHA ' + (al.pg * 3 + al.sel + 1), 26, 186, '#ffe070'); g.text(on && F ? F.desc : 'Ainda perdida em algum canto da fase ' + (al.pg + 1) + '.', 26, 198, '#ffffff'); g.text(tot + '/24', W - 26, 186, '#90f0a8', { align: 'right' }); g.text('ÁLBUM DE FIGURINHAS', W / 2, 5, '#ffffff', { align: 'center', outline: true });
    },
  });

  /* =====================================================
     RÁDIO DA FIRMA: toca-discos com as músicas do jogo
     ===================================================== */
  const NOMES = { abertura: 'TRÊS ANOS DE PAZ', titulo: 'TEMA DO KINHU', cartao: 'BATENDO O PONTO', fase1: 'SAMBA DO PIJAMA', fase2: 'POSSANTE ENVENENADO', fase3: 'FREVO DO ATRASO', fase4: 'BOSSA DA COXINHA', alerta: 'PEGA O LADRÃO DE PUDIM!', fase5: 'DESCAFEINADO', fase6: 'SLIDE 1 DE 9.999', fase7: 'BAIÃO DA DIRETORIA', chefe: 'HORA DO CHEFE', final1: 'SR. CATRACA', final2: 'CATRACATRON 9000', vitoria: 'META BATIDA', resultado: 'CAFEZINHO DEPOIS DA META', gameover: 'JUSTA CAUSA', tensao: 'ASSUNTO: URGENTE', calma: 'CAFUNÉ NA FAROFA', final: 'PÔR DO SOL SEM CRACHÁ', creditos: 'SEXTOU!' };
  A.def('radio:disco', () => { const b = new Bmp(120, 120, 60, 60), P = C.list(['#0a0a14', '#16162a', '#2a2a44', '#4a4a70']); b.ellipse(60, 60, 59, 59, (nx, ny, x, y) => { const q = Math.hypot(nx, ny), a = Math.atan2(ny, nx); return D.pick(P, 0.24 + Math.pow(Math.abs(Math.cos(a - 0.7)), 10) * 0.55 + (Math.floor(q * 40) & 1 ? 0.08 : 0), x, y); }); b.ellipse(60, 60, 23, 23, (nx, ny, x, y) => D.pick(C.list(['#c4500e', '#ff8130', '#ffbf30']), 0.6 - ny * 0.5, x, y)); b.text('KINHU', 60, 46, '#00153b', { align: 'center', shadow: null }); b.text('SOFT', 60, 68, '#00153b', { align: 'center', shadow: null }); b.ellipse(60, 60, 2.6, 2.6, '#0a0a14'); b.outline(); return b; });
  let rd;
  KA.scene('radio', {
    preload: () => [...A.preload(['radio:disco', 'menu:tapete', 'sil:kinhu']), ...ator('kinhu', 2.5).tasks(['cheer'], [18])],
    init() { rd = { t: 0, sel: Math.max(0, KA.MUS.indexOf('titulo')), on: 'titulo', rot: 0 }; KA.audio.play('titulo'); },
    update() { const I = KA.input, n = KA.MUS.length; rd.t++; rd.rot += 0.055; const rep = a => I.pressed(a) || (I.held[a] > 20 && I.held[a] % 6 === 0); if (rep('up')) { rd.sel = U.mod(rd.sel - 1, n); KA.audio.sfx('move'); } if (rep('down')) { rd.sel = U.mod(rd.sel + 1, n); KA.audio.sfx('move'); } if (ok()) { rd.on = KA.MUS[rd.sel]; KA.audio.play(rd.on, { restart: true }); } if (I.pressed('back') || I.pressed('b')) { KA.audio.sfx('back'); G.go('title', {}, 'mosaic'); } },
    draw(g) {
      const t = rd.t, n = KA.MUS.length; g.rotozoom(A.get('menu:tapete'), { cx: t * 0.5, cy: 0, zoom: 1.4 + Math.sin(t * 0.03) * 0.1, ang: t * 0.002, wrap: true }); g.fade(0.4, '#200a30'); g.sprEx(A.get('radio:disco'), 82, 108, { rot: rd.rot, s: 1.05 }); g.line(150, 48, 128, 92, '#20141c', 1); g.line(151, 48, 129, 92, '#d8dce8'); g.disc(151, 47, 6, '#8a92b0'); g.rect(124, 90, 8, 5, '#e23040');
      for (let i = 0; i < 14; i++) { const h = 4 + Math.abs(Math.sin(t * (0.09 + (i % 5) * 0.023) + i * 1.7)) * 22; g.rect(14 + i * 10, 206 - h, 7, h, C.mix('#ffbf30', '#e23040', i / 14)); } g.spr(ator('kinhu', 2.5).at('cheer', t, 18), 82, 206);
      g.sprEx(KA.ui.big('RÁDIO DA FIRMA', { h: 15, th: 0.24, wob: 0.3, gap: 0.18, ext: ['#7a2410'] }), W / 2, 16); KA.ui.box(g, 176, 34, 200, 160, 'azul'); for (let k = -5; k <= 5; k++) { const i = U.mod(rd.sel + k, n), m = KA.MUS[i], y = 109 + k * 13; if (k === 0) g.rect(182, y - 3, 188, 13, '#ffbf30', 0.28); g.text((m === rd.on ? '► ' : '') + NOMES[m], 190, y, m === rd.on ? '#90f0a8' : k === 0 ? '#ffe070' : '#ffffff', { alpha: 1 - Math.abs(k) * 0.12 }); } g.text(KA.input.label('a') + ' TOCAR    ' + KA.input.label('b') + ' VOLTAR', W - 8, 202, '#ffffff', { align: 'right', outline: true });
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
