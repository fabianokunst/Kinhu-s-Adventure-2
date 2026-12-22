'use strict';
/* =========================================================
   Animações do boneco 3D. Cada animação é uma função de
   t (0..1) que devolve uma POSE em graus:
     lR/lL = perna dir/esq [avanço, abertura, dobra do joelho]
     aR/aL = braço dir/esq [avanço, abertura, dobra do cotovelo]
     lean = tronco para a frente, twist = giro do tronco, side = inclinação
     head = [giro, abaixar, inclinar], y = altura do quadril
     face = { mouth, eyes, brow, look }
   KA.actor(look, opcoes).get('run', t, yaw) => sprite com cache.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, S = Math.sin, CO = Math.cos, T = U.TAU, pos = v => Math.max(0, v);

  const A = KA.anim = {
    idle: { n: 4, fps: 5, fn: t => ({ y: S(t * T) * 0.28 - 0.2, aR: [4, 13 + S(t * T) * 2, 16], aL: [4, 13 + S(t * T) * 2, 16], lR: [2, 5, 4], lL: [2, 5, 4], head: [0, S(t * T) * 1.6, 0] }) },
    walk: { n: 8, fps: 11, fn: t => { const p = t * T, s = S(p); return { y: Math.abs(CO(p)) * 0.6 - 0.5, lean: 4, twist: s * 7, lR: [30 * s, 2, 8 + 42 * pos(CO(p - 0.25))], lL: [-30 * s, 2, 8 + 42 * pos(-CO(p - 0.25))], aR: [-32 * s, 12, 24], aL: [32 * s, 12, 24], head: [-s * 6, 1, 0] }; } },
    run: { n: 8, fps: 16, fn: t => { const p = t * T, s = S(p); return { y: Math.abs(CO(p)) * 1.5 - 0.9, lean: 13, twist: s * 13, lR: [52 * s + 6, 2, 14 + 88 * pos(CO(p - 0.35))], lL: [-52 * s + 6, 2, 14 + 88 * pos(-CO(p - 0.35))], aR: [-58 * s, 16, 82], aL: [58 * s, 16, 82], fR: 8 * s, fL: -8 * s, head: [-s * 11, 2, 0], face: { mouth: 'open' } }; } },
    sprint: { n: 8, fps: 20, fn: t => { const p = t * T, s = S(p); return { y: Math.abs(CO(p)) * 1.8 - 1.2, lean: 24, twist: s * 9, lR: [64 * s + 10, 2, 16 + 98 * pos(CO(p - 0.35))], lL: [-64 * s + 10, 2, 16 + 98 * pos(-CO(p - 0.35))], aR: [-62, 26, 10 + 8 * s], aL: [-62, 26, 10 - 8 * s], head: [0, 6, 0], face: { mouth: 'grit', eyes: 'angry', brow: -0.6 } }; } },
    jump: { n: 1, fn: () => ({ y: 0.5, lean: 6, lR: [44, 6, 74], lL: [-14, 6, 34], aR: [146, 26, 6], aL: [-34, 40, 34], armK: 1.4, fR: -12, fL: -26, head: [0, -8, 0], face: { mouth: 'open' } }) },
    fall: { n: 2, fps: 9, fn: t => ({ y: 0.6, lean: 3, lR: [26, 10, 34], lL: [-8, 10, 26], aR: [92, 62 + S(t * T) * 16, 18], aL: [92, 62 - S(t * T) * 16, 18], fR: -18, fL: -22, head: [0, 9, 0], face: { mouth: 'o', eyes: 'wide', brow: 0.5 } }) },
    land: { n: 1, fn: () => ({ y: -3.0, lean: 22, lR: [46, 12, 82], lL: [40, 12, 78], aR: [30, 34, 34], aL: [30, 34, 34], head: [0, 6, 0] }) },
    duck: { n: 1, fn: () => ({ y: -5.6, lean: 40, lR: [96, 16, 140], lL: [88, 16, 136], aR: [58, 20, 96], aL: [58, 20, 96], head: [0, 14, 0], face: { mouth: 'flat', brow: -0.4 } }) },
    slide: { n: 1, fn: () => ({ y: -6.4, lean: -44, lR: [82, 6, 8], lL: [64, 8, 48], aR: [-52, 34, 20], aL: [120, 24, 20], head: [0, 34, 0], face: { mouth: 'open' } }) },
    skid: { n: 1, fn: () => ({ y: -1.2, lean: -18, twist: -14, lR: [52, 4, 14], lL: [26, 4, 44], aR: [58, 44, 30], aL: [-30, 52, 30], fR: 20, head: [0, 6, 0], face: { mouth: 'grit', eyes: 'wide' } }) },
    throw: { n: 4, fps: 18, fn: t => { const k = U.smooth(t * 1.25); return { y: -0.4, lean: -8 + 26 * k, twist: 34 - 62 * k, lR: [-20 + 8 * k, 5, 12], lL: [24, 5, 20], aR: [-160 + 236 * k, 26 - 8 * k, 74 - 62 * k], aL: [44 - 60 * k, 26, 40], head: [-20 + 34 * k, 0, 0], face: { mouth: 'grit', eyes: 'angry', brow: -0.8 } }; } },
    airthrow: { n: 4, fps: 18, fn: t => { const p = A.throw.fn(t); p.lR = [40, 6, 70]; p.lL = [-12, 6, 38]; p.y = 0.6; return p; } },
    hurt: { n: 1, fn: () => ({ y: 0.2, lean: -24, lR: [38, 12, 24], lL: [16, 12, 40], aR: [80, 62, 30], aL: [70, 66, 34], head: [0, -14, 8], face: { mouth: 'scream', eyes: 'x' } }) },
    scream: { n: 4, fps: 14, fn: t => ({ y: S(t * T) * 0.5, lean: -8, lR: [4, 12, 10], lL: [4, 12, 10], aR: [96, 58, 118], aL: [96, 58, 118], armK: 1.15, head: [S(t * T * 2) * 5, -8, 0], face: { mouth: 'scream', eyes: 'wide', brow: 0.8 } }) },
    cheer: { n: 4, fps: 8, fn: t => ({ y: pos(S(t * T)) * 2.2 - 0.4, lR: [2, 9, 6 + 10 * pos(-S(t * T))], lL: [2, 9, 6 + 10 * pos(-S(t * T))], aR: [20, 138 + S(t * T) * 14, 10], aL: [20, 138 - S(t * T) * 14, 10], armK: 1.45, head: [0, -8, 0], face: { mouth: 'open', eyes: 'happy' } }) },
    win: { n: 1, fn: () => ({ lR: [0, 9, 4], lL: [0, 9, 4], aR: [140, 34, 6], aL: [-14, 34, 92], armK: 1.4, head: [8, -6, 4], face: { mouth: 'grin', eyes: 'happy' } }) },
    climb: { n: 4, fps: 9, fn: t => { const s = S(t * T); return { y: s * 0.7, lean: 8, lR: [46 + 26 * s, 8, 74 + 22 * s], lL: [46 - 26 * s, 8, 74 - 22 * s], aR: [150 - 26 * s, 10, 26 + 22 * s], aL: [150 + 26 * s, 10, 26 - 22 * s], head: [0, -16, 0] }; } },
    push: { n: 8, fps: 9, fn: t => { const p = t * T, s = S(p); return { y: Math.abs(CO(p)) * 0.4 - 1.6, lean: 32, lR: [34 * s, 3, 24 + 34 * pos(CO(p))], lL: [-34 * s, 3, 24 + 34 * pos(-CO(p))], aR: [84, 6, 12], aL: [84, 6, 12], head: [0, 4, 0], face: { mouth: 'grit', brow: -0.6 } }; } },
    sneak: { n: 8, fps: 8, fn: t => { const p = t * T, s = S(p); return { y: Math.abs(CO(p)) * 0.8 - 2.4, lean: 20, lR: [34 * s + 16, 3, 42 + 44 * pos(CO(p - 0.2))], lL: [-34 * s + 16, 3, 42 + 44 * pos(-CO(p - 0.2))], aR: [64, 14, 104], aL: [64, 14, 104], head: [S(p * 0.5) * 12, -8, 0], face: { mouth: 'flat', eyes: 'half', look: [S(p), 0] } }; } },
    carry: { n: 8, fps: 11, fn: t => { const p = A.walk.fn(t); p.aR = [92, 4, 38]; p.aL = [92, 4, 38]; p.lean = -5; return p; } },
    hold: { n: 4, fps: 5, fn: t => { const p = A.idle.fn(t); p.aR = [92, 4, 38]; p.aL = [92, 4, 38]; p.lean = -4; return p; } },
    sit: { n: 4, fps: 4, fn: t => ({ y: -2.6, lean: 2, lR: [88, 7, 88], lL: [88, 7, 88], aR: [38, 8, 56], aL: [38, 8, 56], head: [0, 2 + S(t * T) * 1.5, 0] }) },
    type: { n: 4, fps: 10, fn: t => ({ y: -2.6, lean: 5, lR: [88, 7, 88], lL: [88, 7, 88], aR: [42 + 7 * pos(S(t * T)), 3, 52], aL: [42 + 7 * pos(-S(t * T)), 3, 52], head: [0, 5, 0] }) },
    drink: { n: 4, fps: 4, fn: t => ({ y: -2.6, lean: -4, lR: [88, 7, 88], lL: [88, 7, 88], aR: [70 + 10 * S(t * Math.PI), 6, 118], aL: [38, 8, 56], head: [0, -10 * S(t * Math.PI), 0], face: { eyes: 'happy', mouth: 'flat' } }) },
    drive: { n: 1, fn: () => ({ y: -2.6, lean: 3, lR: [82, 8, 60], lL: [82, 8, 60], aR: [66, 2, 30], aL: [66, 2, 30], head: [0, 0, 0] }) },
    fly: { n: 4, fps: 8, fn: t => ({ y: -2.6, lean: 10, lR: [86, 14, 70 + 8 * S(t * T)], lL: [86, 14, 70 - 8 * S(t * T)], aR: [60, 24, 44], aL: [60, 24, 44], head: [0, -10, 0] }) },
    sleep: { n: 4, fps: 3, fn: t => ({ y: -2.6, lean: 26 + S(t * T) * 2, lR: [88, 7, 88], lL: [88, 7, 88], aR: [72, -6, 78], aL: [72, -6, 78], head: [12, 34 + S(t * T) * 3, 10], face: { eyes: 'closed', mouth: 'o' } }) },
    zombie: { n: 8, fps: 7, fn: t => { const p = t * T, s = S(p); return { y: Math.abs(CO(p)) * 0.5 - 0.7, lean: 8, side: s * 7, lR: [20 * s, 4, 10 + 26 * pos(CO(p))], lL: [-20 * s, 4, 10 + 26 * pos(-CO(p))], aR: [84 + 6 * s, 4, 10], aL: [80 - 6 * s, 4, 16], head: [s * 10, 12, 16], face: { eyes: 'half', mouth: 'o' } }; } },
    talk: { n: 4, fps: 8, fn: t => ({ y: S(t * T) * 0.2, aR: [40 + 18 * S(t * T), 18, 84], aL: [6, 14, 18], lR: [2, 5, 4], lL: [2, 5, 4], head: [S(t * T) * 5, 0, 0], face: { mouth: t < 0.5 ? 'open' : 'smile' } }) },
    angry: { n: 4, fps: 8, fn: t => ({ y: pos(S(t * T)) * 0.6, lean: 10, lR: [6, 10, 6], lL: [6, 10, 6], aR: [150 + 20 * S(t * T), 16, 40], aL: [-14, 36, 92], head: [0, 2, 0], face: { mouth: 'grit', eyes: 'angry', brow: -1 } }) },
    point: { n: 1, fn: () => ({ aR: [86, 4, 4], aL: [-14, 34, 92], lR: [4, 7, 4], lL: [-4, 7, 4], lean: 6, face: { mouth: 'open', brow: -0.5 } }) },
    lie: { n: 2, fps: 2, fn: t => ({ y: -7.4, pitch: -90, aR: [6, 30, 14], aL: [6, 34, 20], lR: [4, 8, 8], lL: [2, 8, 4], head: [0, S(t * T), 0], face: { eyes: 'x', mouth: 'o' } }) },
  };

  /* ---------- ator: look + câmera + cache de sprites ----------
     const k = KA.actor(KA.look.kinhu, { s: 1.08, w: 60, h: 60, oy: 54 });
     k.get('run', t, 62)          t = 0..1 (quantizado nos quadros da animação); yaw em graus
     k.at('run', tick, yaw)       escolhe o quadro pelo contador de ticks (60/s) usando o fps da animação
     k.tasks(['run','idle'], [62,-62])  lista de funções p/ pré-carregar
     opcoes: mesmas do Model.render + mod(pose, nome, t) para ajustar a pose, anims: animações extras */
  KA.actor = function (look, opt = {}) {
    const o = Object.assign({ s: 1.08, w: 60, h: 60, pitch: 0 }, opt); if (o.oy === undefined) o.oy = o.h - 6;
    const cache = new Map();
    const act = {
      look, opt: o, cache,
      anim: name => (o.anims && o.anims[name]) || A[name] || A.idle,
      get(name, t = 0, yaw = 62, extra) {
        const an = this.anim(name), n = an.n || 1, i = U.mod(Math.floor(t * n + 1e-6), n), y = U.mod(Math.round(yaw), 360), key = name + '|' + i + '|' + y + (extra ? '|' + (extra.key || JSON.stringify(extra)) : '');
        let b = cache.get(key);
        if (!b) {
          const p = an.fn(i / n); if (o.mod) o.mod(p, name, i / n); if (extra && extra.pose) Object.assign(p, extra.pose); if (extra && extra.face) p.face = Object.assign({}, p.face, extra.face);
          if (Math.abs(y - 180) < 62 || (o.pitch > 15 && o.s < 1.6)) p.face = Object.assign({}, p.face, { back: Math.abs(y - 180) < 62, noLens: true });
          b = KA.human.sprite((extra && extra.look) || look, p, Object.assign({}, o, extra && extra.render, { yaw: y })); cache.set(key, b);
        }
        return b;
      },
      at(name, tick, yaw, extra) { const an = this.anim(name), n = an.n || 1; return this.get(name, n > 1 ? ((tick * (an.fps || 8)) / 60 / n) % 1 : 0, yaw, extra); },
      tasks(names, yaws, extra) { const r = []; for (const a of names) for (const y of yaws) for (let i = 0; i < (this.anim(a).n || 1); i++) r.push(() => this.get(a, i / (this.anim(a).n || 1), y, extra)); return r; },
    };
    return act;
  };
})(typeof window !== 'undefined' ? window : globalThis);
