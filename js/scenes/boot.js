'use strict';
/* =========================================================
   Ligar o console: primeira tela (o navegador só libera o som
   depois de um toque), TV acendendo e vinheta do estúdio.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, PAL = KA.PAL, mat = KA.mat, A = KA.art, G = KA.game, W = KA.W, H = KA.H, E = U.ease; let t, on, vt, Y;
  A.def('soft:nome', () => KA.big('KINHU SOFT', { h: 28, th: 0.25, wob: 0.4, fat: 0.15, lw: 2, ext: ['#0a2a5e', '#00153b'], fill: ['#ffffff', '#c8e4ff', '#6aa8ff', '#3a6ad0'] }));
  // videogame genérico com o cartucho do jogo encaixado (7 ângulos, desligado/ligado)
  const YAW = [-15, -10, -5, 0, 5, 10, 15];
  const console3d = lig => m => {
    const B = mat(['#7a7488', '#a8a4b4', '#d0ccd4', '#ece8ec', '#ffffff'], { dither: 0.35, n: 5 }), K = mat(['#2a2636', '#443e54', '#625a76', '#8a8298'], { dither: 0.4 }), O = mat(['#a84410', '#e87020', '#ffa848', '#ffd890'], { gloss: 0.2 }), CT = mat(['#5a5468', '#8a8498', '#b4b0c0', '#dcd8e4'], { dither: 0.3 }), LB = mat(['#c8501a', '#ff8a30', '#ffc048', '#fff0a0'], { amb: 0.25 }), NV = mat(['#00153b', '#12306a', '#2a55a8'], { noLine: true }), L1 = lig ? mat(['#e02020', '#ff6048', '#ffd0c0'], { amb: 0.6, noLine: true }) : mat(['#4a1018', '#701a24'], { noLine: true });
    m.box(0, 4, 0, 46, 8, 38, B); m.part(); m.box(0, 9, -3, 38, 2.4, 26, B); m.part(); m.box(0, 10.6, -4, 28, 1.6, 12, K); // corpo
    m.part(); m.box(0, 17, -4, 25, 13, 5, CT); m.part(); m.box(0, 17.4, -1.2, 19, 9, 0.8, LB); m.part(); m.limb(-3.4, 14.6, -0.6, -3.4, 20.6, -0.6, 0.9, 0.9, NV); m.limb(-3, 17.4, -0.6, 0.6, 20.6, -0.6, 0.8, 0.8, NV); m.limb(-3, 17.4, -0.6, 0.8, 14.6, -0.6, 0.8, 0.8, NV); m.limb(3.4, 20.4, -0.6, 5.6, 19.4, -0.6, 0.8, 0.8, NV); m.limb(5.6, 19.4, -0.6, 3.4, 14.8, -0.6, 0.8, 0.8, NV); m.limb(3.4, 14.7, -0.6, 6.4, 14.7, -0.6, 0.8, 0.8, NV); // "K2"
    for (const s of [-1, 1]) { m.part(); m.box(s * 12, 10.5, 8, 6, 0.8, 8, K); m.part(); m.box(s * 12, 11.6, s < 0 ? (lig ? 5.6 : 10) : 10, 4.4, 1.8, 3.4, O); }
    m.part(); m.box(0, 10.8, 8, 9, 1, 5, K); m.part(); m.ball(-19.6, 8.4, 15.4, 1.1, L1); m.part(); for (const s of [-1, 1]) { m.box(s * 9, 3.4, 19.2, 10, 4.4, 0.8, K); } for (let i = 0; i < 4; i++) { m.part(); m.box(-20 + i * 1.6, 8.2, -12, 0.6, 0.6, 9, K); }
  };
  for (const lig of [0, 1]) YAW.forEach((y, i) => A.def('boot:con' + lig + i, () => KA.photo(console3d(lig), { w: 190, h: 130, ox: 95, oy: 96, s: 3.1, yaw: y, pitch: 26 })));
  KA.scene('boot', {
    preload: () => [...A.preload(YAW.flatMap((y, i) => ['boot:con0' + i, 'boot:con1' + i])), ...A.preload(['soft:chinelo', 'soft:nome'])],
    init() { t = 0; on = false; vt = 0; Y = 3; },
    update() {
      t++; const I = KA.input;
      if (!on) { Y = U.clamp(Math.round(3 + Math.sin(t * 0.017) * 3.4), 0, 6); if (t > 12 && (I.any || I.pressed('confirm') || KA.ui.auto)) { on = true; vt = 0; KA.audio.unlock(); KA.audio.sfx('switch'); I.clear(); } return; }
      vt++; if (vt === 64) KA.audio.sfx('whoosh'); if (vt === 100) { KA.audio.sfx('impact'); KA.fx.shake(5, 14); KA.fx.burst(W / 2, 80, { n: 26, spd: 4.4, cols: ['#ffbf30', '#ffffff', '#ff8130'], g: 0.05 }); } if (vt === 118) KA.audio.sfx('logo');
      if (vt >= 238 || (vt > 40 && (I.pressed('confirm') || I.pressed('start') || I.pressed('a')))) { if (!G.trans) G.go('intro', {}, 'fade'); }
    },
    draw(g) {
      if (vt < 40) { // o console na penumbra
        const k = on ? U.clamp01(vt / 30) : 0; g.gradV(0, H, ['#05040c', '#0c0a1c', '#1a1430']); for (let i = 0; i < 5; i++) g.oval(W / 2, 128, 150 - i * 22, 40 - i * 6, '#6a5ab0', { alpha: 0.06, blend: 'add' });
        g.oval(W / 2, 134, 84, 20, '#000000', { alpha: 0.5 }); const z = 1 + E.inCubic(k) * 0.5; g.sprEx(A.get('boot:con' + (on ? 1 : 0) + Y), W / 2, 122 + Math.sin(t * 0.04) * 1.5, { s: z }); if (on) g.disc(W / 2 - 58 * z, 128, 16, '#ff4030', { blend: 'add', alpha: 0.35 });
        if (!on) { if (t < 24 || (t >> 5) & 1) g.text('APERTE QUALQUER TECLA PARA LIGAR O CONSOLE', W / 2, 178, '#e9effb', { align: 'center' }); g.text('(ou toque na tela)', W / 2, 192, '#8a92b0', { align: 'center' }); g.fade(1 - U.clamp01(t / 14)); } else if (vt > 22) g.fade((vt - 22) / 14); return;
      }
      if (vt < 64) { const k = (vt - 40) / 24, w = W * E.outCubic(Math.min(1, k * 2)), h = k < 0.5 ? 2 : 2 + (H - 2) * E.outCubic((k - 0.5) * 2); g.clear('#000000'); g.rect((W - w) / 2, (H - h) / 2, w, h, k < 0.5 ? '#ffffff' : C.mix('#ffffff', '#00153b', (k - 0.5) * 2)); return; } // tela de tubo abrindo
      g.gradV(0, H, ['#00153b', '#0a2a5e', '#1a4a8a']); for (let i = 0; i < 18; i++) { const a = (i / 18) * U.TAU + vt * 0.006; g.poly([[W / 2, 80], [W / 2 + Math.cos(a) * 340, 80 + Math.sin(a) * 340], [W / 2 + Math.cos(a + 0.17) * 340, 80 + Math.sin(a + 0.17) * 340]], '#ffffff', { alpha: 0.05 }); }
      const b = A.get('soft:chinelo'), k = U.clamp01((vt - 64) / 36), s = vt < 100 ? U.lerp(8, 1.1, E.outCubic(k)) : 1.1 + 0.3 * Math.sin((vt - 100) * 0.5) * Math.exp(-(vt - 100) * 0.12); g.sprEx(b, U.lerp(W + 120, W / 2, E.outCubic(k)), U.lerp(-90, 78, E.outCubic(k)), { s, rot: (1 - E.inQuad(k)) * -13 });
      if (vt > 104) { const n = A.get('soft:nome'), q = U.clamp01((vt - 104) / 18); g.sprEx(n, W / 2, 142, { sx: U.lerp(3, 1, E.outCubic(q)), sy: E.outBack(q), alpha: Math.min(1, q * 2) }); if (vt > 130 && vt < 156) { const x = W / 2 - 110 + (vt - 130) * 10; g.clip(W / 2 - n.w / 2, 142 - n.h / 2, n.w, n.h); g.poly([[x, 120], [x + 12, 120], [x - 4, 166], [x - 16, 166]], '#ffffff', { blend: 'add', alpha: 0.35 }); g.clip(); } }
      if (vt > 136) g.text('apresenta', W / 2, 172, '#c8dcff', { align: 'center', max: (vt - 136) * 0.5 });
      KA.fx.draw(g);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
