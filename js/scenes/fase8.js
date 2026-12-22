'use strict';
/* =========================================================
   FASE 8 — HORA EXTRA: SR. CATRACA (lógica) — versão inicial jogável
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, G = KA.game, I = KA.input, fx = KA.fx, ui = KA.ui, au = KA.audio, W = KA.W, H = KA.H, FL = 172;
  let S = null;

  KA.phases[7].figs = [
    { nome: 'FUNCIONÁRIO DO MÊS', desc: 'De todos os meses. Desde 1987.' },
    { nome: 'FAROFA, A HEROÍNA', desc: 'Melhor assaltante de crachá da empresa.' },
    { nome: 'CATRACATRON 9000', desc: 'Gira, trava e não dá bom-dia.' },
  ];

  KA.scene('fase8', {
    pausable: true,
    preload() { return [...KA.heroTasks('kinhu'), ...KA.item.preload()]; },
    init(o) {
      S = { t: 0, hp: 18, max: 18, bx: 330, face: -1, est: 'anda', et: 0, inv: 0, cam: new KA.Cam(0, 0, 448, 216) };
      S.world = { solids: () => [{ x: -200, y: FL, w: 900, h: 80 }, { x: -40, y: -200, w: 48, h: 500 }, { x: 440, y: -200, w: 48, h: 500 }] };
      S.hero = new KA.Hero(S.world, 60, FL); S.actor = KA.actor(KA.look.catraca, { s: 1.5, w: 110, h: 104, oy: 96 });
      G.stats.coinsTotal = 1; au.play('final1');
      ui.say([['catraca', 'bravo', 'Atrasado *três anos*, Kinhu!'], ['kinhu', 'grito', 'NÃÃÃO!']], { id: 'f8-ini' });
    },
    update() {
      S.t++; S.et++; if (S.inv > 0) S.inv--; const h = S.hero; h.update(); S.cam.follow(h);
      if (S.hp <= 0) { if (S.et > 60) G.phaseClear({ trans: 'white' }); return; }
      const d = h.x - S.bx; S.face = d < 0 ? -1 : 1; if (S.est === 'anda') { S.bx += S.face * 0.7; if (S.et > 150) { S.est = 'avisa'; S.et = 0; } } else if (S.est === 'avisa') { if (S.et > 50) { S.est = 'corre'; S.et = 0; S.dir = S.face; } } else { S.bx = U.clamp(S.bx + S.dir * 4, 40, 408); if (S.et > 70) { S.est = 'anda'; S.et = 0; } }
      const b = { x: S.bx, y: FL, w: 30, h: 44 }; if (KA.plat.touch(h, b, 3)) h.hurt(S.bx);
      for (const s of h.shots) if (s.hits(b) && !S.inv) { s.mark(b); S.hp--; S.inv = 12; au.sfx('bosshit'); fx.hitstop(3); if (S.hp <= 0) { G.clearing = true; S.et = 0; au.sfx('bossdie'); fx.burst(S.bx, FL - 30, { n: 40, spd: 4 }); } }
    },
    draw(g) {
      g.gradV(0, FL, ['#2a1a4a', '#8a3a6a', '#f08a4a']); g.rect(0, FL, W, H - FL, '#4a2a3a'); const c = S.cam;
      if (S.hp > 0) g.spr(S.actor.at(S.est === 'corre' ? 'run' : S.est === 'avisa' ? 'angry' : 'walk', S.t, S.face * 62), S.bx - c.ix, FL + 1); S.hero.draw(g, c); fx.draw(g, c.ix, 0); ui.hud(g, { stress: true, boss: { name: 'SR. CATRACA', hp: S.hp, max: S.max } });
    },
    focus() { return [S.hero.x - S.cam.ix, S.hero.y - 20]; },
    bot() { const h = S.hero, d = S.bx - h.x, a = Math.abs(d); return { left: d < 0 ? a > 90 : a < 60, right: d > 0 ? a > 90 : a < 60, b: S.t % 24 < 3 && Math.sign(d) === h.face, a: S.est === 'corre' && a < 80 }; },
  });
})(typeof window !== 'undefined' ? window : globalThis);
