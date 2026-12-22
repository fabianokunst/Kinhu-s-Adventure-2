'use strict';
/* =========================================================
   KA.game: gerenciador de cenas e regras gerais (vidas, vales,
   estresse, checkpoint, pausa, transições, notas).

   Uma cena:  KA.scene('nome', {
     pausable: true,                      // fases: Enter abre a pausa
     preload() { return [fn, fn...]; },   // tarefas de arte (rodam na tela de carregamento)
     init(o) {},                          // o.cp = dados do último checkpoint (ou null); o.retry = morreu e voltou
     update() {}, draw(g) {}, exit() {},
     bot() { return { right: true, a: true }; }   // robô de teste que joga sozinho
   })
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, W = KA.W, H = KA.H, E = U.ease;
  KA.scenes = {};
  KA.scene = (name, def) => { def.name = name; KA.scenes[name] = def; return def; };
  const now = () => (root.performance ? performance.now() : 0);
  const HP = [6, 5, 4], LIVES = [6, 4, 3];
  let grito = null;

  const G = KA.game = {
    tick: 0, scene: null, name: '', opts: {}, trans: null, loaded: {}, paused: null, run: null, diff: 1, hp: 5, maxHp: 5, stress: 0, cp: null, hpFlash: 0, god: false, clearing: false, log: null,
    stats: null, DIFF: ['ESTAGIÁRIO', 'PLENO', 'SÊNIOR'],
    // escolhe valor conforme a dificuldade: G.by(3, 2, 1)
    by: (a, b, c) => [a, b, c][G.diff],

    /* ---------- partida ---------- */
    newRun(diff = 1, phase = 0) { G.run = { phase, lives: LIVES[diff], coins: 0, score: 0, diff }; G.diff = diff; G.cp = null; KA.ui.seen.clear(); KA.save.data.plays++; KA.save.persist(); },
    loadRun() { const r = KA.save.data.run; if (!r) return false; G.run = { phase: r.phase, lives: r.lives, coins: r.coins, score: r.score, diff: r.diff }; G.diff = r.diff; G.cp = r.cp || null; KA.ui.seen.clear(); return true; },
    saveRun() { if (!G.run || G.practice) return; const d = KA.save.data; d.run = { phase: G.run.phase, lives: Math.max(1, G.run.lives), coins: G.run.coins, score: G.run.score, diff: G.run.diff, cp: G.cp, savedAt: Date.now() }; d.hiscore = Math.max(d.hiscore, G.run.score); d.unlocked = Math.max(d.unlocked, G.run.phase + 1); KA.save.persist(); },
    resetStats() { G.stats = { time: 0, hits: 0, deaths: 0, coins: 0, coinsTotal: 0, kills: 0, score0: G.run ? G.run.score : 0, extra: {} }; },
    // vai para o cartão de abertura da fase i (que carrega a arte e começa a fase)
    startPhase(i, o = {}) { if (!G.run) G.newRun(G.diff, i); G.run.phase = i; if (!o.keepCp) G.cp = null; G.maxHp = HP[G.diff]; G.hp = G.maxHp; G.stress = 0; G.resetStats(); G.clearing = false; G.go('card', { phase: i }, o.trans || 'fade'); },
    // entra direto na fase (usado pelo cartão, por testes e ao voltar da morte)
    enter(i, o = {}) { const p = KA.phases[i]; if (!G.run) G.newRun(G.diff, i); G.run.phase = i; G.maxHp = HP[G.diff]; G.hp = G.maxHp; if (!G.stats) G.resetStats(); G.clearing = false; G.go(p.scene, { cp: G.cp, retry: !!o.retry }, o.trans || 'iris'); },
    get phase() { return G.run ? KA.phases[G.run.phase] : null; },
    // relógio da história: corre entre a hora de início e a de fim da fase
    clock() { const p = G.phase; if (!p) return '--:--'; const m = s => +s.slice(0, 2) * 60 + +s.slice(3), a = m(p.hora), b = m(p.fim), t = Math.min(b, a + Math.floor((G.stats.time / 60 / (p.par * 1.15)) * (b - a))); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); },

    /* ---------- vida, vales, estresse ---------- */
    // tira vida; devolve true se acabou. A fase cuida da animação e depois chama G.die()
    damage(n = 1) { if (G.clearing) return false; if (!G.god) G.hp = Math.max(0, G.hp - n); G.stats.hits++; G.hpFlash = 24; G.addStress(12); KA.fx.shake(4, 14); KA.audio.sfx('hurt'); return G.hp <= 0; },
    heal(n = 1) { const a = G.hp; G.hp = Math.min(G.maxHp, G.hp + n); KA.audio.sfx('heart'); if (a === G.hp) G.score(500); return G.hp > a; },
    coin(n = 1, x, y) { const r = G.run; r.coins += n; G.stats.coins += n; r.score += n * 10; KA.audio.sfx('coin'); if (x !== undefined) KA.fx.spark(x, y, { size: 5 }); if (r.coins >= 100) { r.coins -= 100; G.life(x, y); } },
    score(n, x, y) { G.run.score += n; if (x !== undefined) KA.fx.text(x, y, n, '#ffffff'); },
    life(x, y) { G.run.lives = Math.min(99, G.run.lives + 1); KA.audio.sfx('1up'); if (x !== undefined) KA.fx.text(x, y - 8, '1UP', '#90f0a8'); else KA.ui.toast('VIDA EXTRA!', { icon: 'vida' }); },
    addStress(n) { const a = G.stress; G.stress = U.clamp(G.stress + n, 0, 100); if (a < 100 && G.stress >= 100) KA.audio.sfx('power'); },
    // tenta usar o GRITO: se o medidor está cheio, esvazia, toca o som/tremida e devolve true (a fase aplica o efeito)
    scream(x = W / 2, y = H / 2) { if (G.stress < 100) { KA.audio.sfx('erro', { vol: 0.5 }); return false; } G.stress = 0; KA.audio.sfx('scream'); KA.fx.shake(7, 40); KA.fx.flash('#fff4d8', 14, 0.5); G.screamT = 40; G.screamX = x; G.screamY = y; for (let i = 0; i < 3; i++) KA.fx.ring(x, y, 190, '#ffe49a', 26, { scr: true, wait: i * 7 }); return true; },
    // figurinha i (0..2) da fase atual. Devolve false se já tinha
    hasSticker(i, ph = G.run.phase) { return !!((KA.save.data.stickers[ph] || 0) & (1 << i)); },
    sticker(i) { const s = KA.save.data.stickers, p = G.run.phase, had = G.hasSticker(i); s[p] = (s[p] || 0) | (1 << i); KA.save.persist(); KA.audio.sfx('sticker'); G.score(had ? 1000 : 3000); const f = (KA.phases[p].figs || [])[i]; KA.ui.toast((had ? 'FIGURINHA REPETIDA: ' : 'FIGURINHA NOVA: ') + (f ? f.nome : i + 1), { icon: 'fig', t: 150 }); return !had; },
    // guarda o checkpoint. data precisa caber em JSON
    checkpoint(data, quiet) { G.cp = data; G.saveRun(); if (!quiet) { KA.audio.sfx('checkpoint'); KA.ui.toast('PONTO BATIDO! PROGRESSO SALVO', { icon: 'relogio' }); } },

    /* ---------- fim de tentativa / fase ---------- */
    die(o = {}) {
      if (G.trans || G.clearing) return; G.stats.deaths++; if (G.log) G.log('morreu ' + (o.how || '')); if (!G.infinite) G.run.lives--;
      if (G.run.lives < 0) { G.run.lives = 0; G.go('gameover', {}, 'mosaic'); } else { KA.save.data.run && (KA.save.data.run.lives = Math.max(1, G.run.lives)); KA.save.persist(); G.hp = G.maxHp; G.go(G.phase.scene, { cp: G.cp, retry: true }, o.trans || 'iris'); }
    },
    // fase concluída → cartão de ponto (nota) → próxima
    phaseClear(o = {}) { if (G.clearing && G._cl) return; G.clearing = true; G._cl = true; G.cp = null; if (G.log) G.log('FASE CONCLUÍDA'); KA.ui.radios.length = 0; G.go('result', Object.assign({ phase: G.run.phase }, o), o.trans || 'iris'); },
    // nota da fase: S A B C
    grade() { const s = G.stats, p = G.phase; if (s.coinsTotal) s.coins = Math.min(s.coins, s.coinsTotal); /* quem morre pode pegar o mesmo vale de novo */ const t = s.time / 60 / p.par, a = t <= 1 ? 3 : t <= 1.35 ? 2 : t <= 1.8 ? 1 : 0, h = s.deaths ? 0 : s.hits <= 1 ? 3 : s.hits <= 4 ? 2 : 1, q = s.coinsTotal ? s.coins / s.coinsTotal : 0.8, c = q >= 0.85 ? 3 : q >= 0.6 ? 2 : q >= 0.3 ? 1 : 0, sum = a + h + c; return { rank: sum >= 8 ? 'S' : sum >= 6 ? 'A' : sum >= 3 ? 'B' : 'C', a, h, c }; },

    /* ---------- troca de cena ----------
       tipos: 'fade' | 'iris' (cx, cy) | 'mosaic' | 'kinhu' (silhueta) | 'spin' (a tela antiga gira e some, Mode 7) | 'white' | 'none' */
    go(name, opts = {}, trans = 'fade') {
      const t = typeof trans === 'string' ? { type: trans } : trans; const D = { fade: [18, 18], iris: [30, 28], mosaic: [24, 24], kinhu: [30, 34], spin: [1, 46], white: [18, 26], none: [0, 0] }[t.type] || [18, 18];
      G.trans = Object.assign({ cx: W / 2, cy: H / 2, out: D[0], in: D[1] }, t, { stage: 'out', t: 0, name, opts });
      if (t.type === 'none') G._swap();
    },
    _swap() {
      const T = G.trans, sc = KA.scenes[T.name]; if (!sc) throw new Error('cena não existe: ' + T.name);
      if (T.type === 'spin') T.snap = KA.gfx.snapshot();
      if (G.scene && G.scene.exit) G.scene.exit();
      T.stage = 'load'; T.t = 0; T.tasks = !G.loaded[T.name] && sc.preload ? [...sc.preload()] : []; if (sc.pausable && !grito) T.tasks.push(G._letreiro); T.total = T.tasks.length; T.lt = 0; G._load();
    },
    _load() {
      const T = G.trans, t0 = now(); while (T.tasks.length && (root.KA_TEST || now() - t0 < 11)) T.tasks.shift()();
      if (T.tasks.length) return;
      G.loaded[T.name] = true; KA.fx.clear(); KA.ui.reset(); KA.gfx.origin(0, 0); KA.gfx.clip(); G.paused = null; G.screamT = 0; G._cl = false; if (KA.scenes[T.name].pausable) G.clearing = false;
      G.scene = KA.scenes[T.name]; G.name = T.name; G.opts = T.opts; KA.input.clear(); G.scene.init(T.opts); T.stage = 'in'; T.t = 0; if (T.type === 'none') G.trans = null;
      if (G.log) G.log('cena: ' + G.name);
    },
    // ponto da tela onde a íris fecha/abre (a cena pode definir focus() => [x, y])
    _focus() { const T = G.trans; let f = G.scene && G.scene.focus && G.scene.focus(); if (f && f.x !== undefined) f = [f.x, f.y]; return f && isFinite(f[0]) && isFinite(f[1]) ?[U.clamp(f[0], 0, W), U.clamp(f[1], 0, H)] : [T.cx, T.cy]; },

    /* ---------- laço ---------- */
    update() {
      const I = KA.input; I.update(); G.tick++; if (G.hpFlash > 0) G.hpFlash--; if (G.screamT > 0) G.screamT--; KA.fx._shook = false;
      if (I.pressed('mute') && !I.virtual) { KA.audio.mute(!KA.audio.muted); KA.ui.toast(KA.audio.muted ? 'SOM DESLIGADO' : 'SOM LIGADO'); }
      const T = G.trans;
      if (T) { T.t++; if (T.stage === 'out') { if (T.t >= T.out) G._swap(); KA.audio.update(); return; } if (T.stage === 'load') { T.lt++; G._load(); KA.audio.update(); return; } if (T.t >= T.in) G.trans = null; }
      if (G.paused) { G.paused.update(); KA.audio.update(); return; }
      if (G.scene && G.scene.pausable && !G.trans && !KA.ui.busy && I.pressed('start') && !I.virtual) { G.pause(); return; }
      if (KA.fx.stop > 0) { KA.fx.stop--; I.guarda(); } else { // botão apertado durante a parada de impacto vale assim que ela acaba
        if (!KA.ui.busy) { if (G.scene) { if (G.stats && G.scene.pausable && !G.clearing) G.stats.time++; G.scene.update(); } KA.fx.update(); } else KA.fx.pulso();
      }
      KA.ui.update(); KA.audio.update();
    },
    draw() {
      const g = KA.gfx, T = G.trans; g.origin(0, 0); g.clip(); KA.fx._shook = false;
      if (T && T.stage === 'load') { G._drawLoad(g, T); return; }
      if (G.scene) G.scene.draw(g); g.origin(0, 0); g.clip(); KA.fx.post(g);
      if (G.screamT > 0) G._drawScream(g);
      KA.ui.draw(g); if (G.paused) G.paused.draw(g);
      if (T) G._drawTrans(g, T);
    },
    // letreiro do grito: nasce na carga da primeira fase, para o primeiro grito não engasgar
    _letreiro() { return grito || (grito = KA.big('NÃÃÃO!', { h: 34, th: 0.27, wob: 1, lw: 2, fill: ['#ffffff', '#ffe070', '#ff8130', '#e23040'], ext: ['#7a1420', '#4e0c18'] })); },
    _drawScream(g) { const k = G.screamT / 40, b = G._letreiro(); g.speedLines(G.screamX, G.screamY, 70 + (1 - k) * 60, 22, '#ffffff', G.screamT >> 2, 0.35 * k); g.sprEx(b, U.clamp(G.screamX, 80, W - 80), U.clamp(G.screamY - 46, 40, H - 40), { s: 0.7 + (1 - k) * 0.9, rot: Math.sin(G.screamT * 0.9) * 0.08, alpha: Math.min(1, k * 3) }); },
    _drawTrans(g, T) {
      const out = T.stage === 'out', k = U.clamp01(T.t / (out ? T.out : T.in)), v = out ? k : 1 - k, [cx, cy] = T.type === 'iris' || T.type === 'kinhu' ? G._focus() : [T.cx, T.cy];
      if (T.type === 'fade') g.fade(v); else if (T.type === 'white') g.fade(v, '#ffffff');
      else if (T.type === 'iris') g.iris(cx, cy, Math.pow(1 - v, 1.5) * 460);
      else if (T.type === 'mosaic') { g.mosaic(1 + Math.round(v * 15)); g.fade(U.clamp01(v * 1.5 - 0.5)); }
      else if (T.type === 'kinhu') g.irisShape(KA.art.get('sil:kinhu'), cx, cy, Math.pow(1 - v, 2.4) * 26 + 0.01, '#ff8130');
      else if (T.type === 'spin' && !out && T.snap) { const q = E.inCubic(k); if (k < 1) g.rotozoom(T.snap, { ang: q * 5.2, zoom: Math.max(0.001, 1 - q), alpha: 1 }); }
    },
    _drawLoad(g, T) { g.clear('#000000'); if (T.type === 'kinhu') g.clear('#ff8130'); if (T.lt > 8) { const k = 1 - T.tasks.length / Math.max(1, T.total); g.text('CARREGANDO' + '.'.repeat(1 + ((T.lt >> 4) % 3)), W - 100, H - 26, '#ffffff'); g.rect(W - 100, H - 12, 84, 4, '#38324c'); g.rect(W - 100, H - 12, Math.round(84 * k), 4, '#ffbf30'); } },

    /* ---------- pausa ---------- */
    pause() {
      KA.audio.sfx('pause'); KA.audio.duck(0.35); const snap = KA.gfx.snapshot(); let sub = null, t = 0; const close = () => { G.paused = null; KA.audio.duck(1); KA.input.clear(); };
      const menu = new KA.ui.Menu([{ label: 'CONTINUAR', ok: close }, { label: 'VOLTAR AO CHECKPOINT', ok: () => { close(); if (G.trans || G.clearing) return; if (!G.infinite) G.run.lives++; G.stats.deaths--; G.die(); } }, { label: 'OPÇÕES', ok: () => { sub = G.optionsMenu(() => { sub = null; }); } }, { label: 'SAIR PARA O TÍTULO', ok: () => { G.saveRun(); close(); KA.audio.stop(0.4); G.go('title', {}, 'mosaic'); } }], { back: close, w: 190 });
      G.paused = { update() { t++; if (KA.input.pressed('start') && !sub) { KA.audio.sfx('pause'); close(); return; } (sub || menu).update(); },
        draw(q) { q.put(snap); q.fade(0.5, '#0a0c24'); const m = sub || menu, b = KA.ui.big('PAUSA', { h: 24, wob: 0.5, ext: ['#8a2a12'] }); q.sprEx(b, W / 2, 34, { rot: Math.sin(t * 0.04) * 0.05, s: 1 + (1 - E.outBack(Math.min(1, t / 12))) * 1.5 }); m.draw(q, (W - m.w) / 2, 60); const p = G.phase; if (p && !sub) { q.text(p.nome, W / 2, 144, '#ffe49a', { align: 'center' }); q.para('*Objetivo:* ' + p.objetivo, 62, 160, 262, '#e9effb'); } } };
    },
    // menu de opções (usado na pausa e no título)
    optionsMenu(back) {
      const o = KA.save.data.opt, bar = v => '■'.repeat(0) + String(v * 10) + '%', set = () => { KA.save.persist(); KA.audio.setVol({ music: o.music / 10, sfx: o.sfx / 10 }); if (KA.main) KA.main.applyOptions(); };
      const step = (k, d) => () => { o[k] = U.clamp(o[k] + d, 0, 10); set(); }, tog = k => () => { o[k] = !o[k]; set(); };
      return new KA.ui.Menu([{ label: 'MÚSICA', val: () => bar(o.music), left: step('music', -1), right: step('music', 1) }, { label: 'EFEITOS SONOROS', val: () => bar(o.sfx), left: step('sfx', -1), right: step('sfx', 1) }, { label: 'FILTRO DE TV DE TUBO', val: () => (o.crt ? 'SIM' : 'NÃO'), left: tog('crt'), right: tog('crt') }, { label: 'TREMIDA E CLARÕES', val: () => (o.shake ? 'NORMAL' : 'SUAVE'), left: tog('shake'), right: tog('shake') }, { label: 'TELA CHEIA', val: () => 'F', ok: () => KA.main && KA.main.toggleFull() }, { label: 'VOLTAR', ok: back }], { back, w: 236 });
    },
  };
  KA.art.def('sil:kinhu', () => { const b = KA.human.head(KA.look.kinhu, {}, { w: 32, h: 32, s: 1.4, ox: 16, oy: 17, shoulders: false }); return b.mono('#ffffff'); });
})(typeof window !== 'undefined' ? window : globalThis);
