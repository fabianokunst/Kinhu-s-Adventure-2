'use strict';
/* =========================================================
   ABERTURA: madrugada em Mode 7 → casa do Kinhu → o e-mail do
   Sr. Catraca gira na tela → close → "NÃÃÃO!" → a câmera se
   afasta da casa até o espaço → título.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, A = KA.art, G = KA.game, W = KA.W, H = KA.H, E = U.ease, S = KA.cine; let film, T, cam, objs;
  const casa = KA.bairro.casa, rosto = (n, f, yaw = 0, tilt = 0) => A.def('rosto:' + n, () => KA.human.head(KA.look.kinhu, f, { w: 236, h: 216, s: 8.4, ox: 118, oy: 116, yaw, ss: 2, head: [0, tilt, 0], outlineK: 0.9 }));
  rosto('l0', { mouth: 'flat', look: [-1, 0.2] }); rosto('l1', { mouth: 'flat', look: [0, 0.1] }); rosto('l2', { mouth: 'flat', look: [1, 0], brow: 0.2 }); rosto('susto', { mouth: 'o', eyes: 'wide', brow: 0.7 }); rosto('treme', { mouth: 'grit', eyes: 'wide', brow: 0.9 }); rosto('grito', { mouth: 'scream', eyes: 'wide', brow: 0.9 }, 0, -8);
  A.def('intro:pato', () => [0, 1].map(k => KA.photo(m => { const p = KA.mat(['#20203a', '#3a3a60', '#6a6a98']); m.ball(0, 0, 0, [2, 1.4, 3.6], p); for (const s of [-1, 1]) m.limb(s, 0.5, 0, s * 6, k ? 4 : -2.4, -1, 1.2, 0.5, p, { id: m.pid }); }, { w: 18, h: 14, ox: 9, oy: 7, s: 1.1, yaw: 60 })));

  // janela de e-mail
  const mail = () => { const b = KA.ui.boxBmp(300, 150, 'branco').clone(); b.rect(4, 4, 292, 18, (x, y) => D.pick(C.list(['#16306e', '#2a4a9a', '#4a78d0']), 0.9 - (y - 4) / 18, x, y)); b.text('CAIXA DE ENTRADA (1)', 12, 9, '#ffffff'); for (let i = 0; i < 3; i++) { b.roundRect(254 + i * 13, 8, 10, 10, 2, ['#48c058', '#ffbf30', '#e23040'][i]); } b.text('De:', 14, 30, '#8a92b0'); b.text('SR. CATRACA, Diretor de Presença', 62, 30, '#20141c'); b.text('Para:', 14, 43, '#8a92b0'); b.text('Kinhu', 62, 43, '#20141c'); b.text('Assunto:', 14, 56, '#8a92b0'); b.rect(14, 68, 272, 1, '#c8d0e8'); return b.center(); };
  A.def('intro:mail', mail);

  const XICARA = [0, 1, 2, 3].map(i => ({ key: 'caf' + i, pose: { propR: m => { m.limb(0, -1.5, 1.4, 0, 1.4, 1.6, 1.3, 1.7, KA.mat(KA.PAL.white)); } } })), SUSTO = { key: 'susto', face: { eyes: 'wide', mouth: 'o', brow: 0.6 } };
  const DIA = ['#3a6ed8', '#6aa0f4', '#a8d0ff', '#dcecff', '#ffecc8'];
  const tomadas = () => [
    // 1. voo da madrugada até a casa, com o sol nascendo no caminho
    { dur: 640, start() { KA.audio.play('abertura', { restart: true }); }, update(t) {
        const k = E.inOut(U.clamp01(t / 600)); cam.ang = U.lerp(-1.5, 0, E.outCubic(U.clamp01(t / 560))); const R = U.lerp(330, 66, k); cam.x = casa.x - Math.sin(cam.ang) * R; cam.y = casa.y + 20 + Math.cos(cam.ang) * R; cam.z = U.lerp(170, 24, k); cam.hor = U.lerp(64, 78, k); cam.f = 230; },
      // o tempo corre: k = 0 madrugada (05:12), 0,42 nascer do sol, 1 dia claro (08:49)
      draw(g, t) { const k = U.clamp01((t - 70) / 480), a = U.clamp01(k / 0.42), d = E.inOut(U.clamp01((k - 0.42) / 0.5)), sky = S.CEU.noite.concat(['#8a4a7e']).map((c, i) => C.mix(C.mix(c, S.CEU.alba[i], a), DIA[i], d)); S.bairro(g, cam, { max: 760, ceu: sky, neblina: C.mix(C.mix('#5a3a7a', '#d8707a', a), '#bcd4f0', d), estrelas: Math.max(0, 1 - a * 1.4), t, sol: [120, 22 - a * 26 - d * 34], nuvens: [['cine:nuvensNoite', 1 - a], ['cine:nuvens', a * (1 - d)], ['cine:nuvensDia', d]], dia: d, objs });
        if (a < 1) g.lightV([[0, '#2a1060', 0.25 * (1 - a)], [H, '#1a1050', 0.5 * (1 - a)]], 'mix'); else if (d < 1) g.lightV([[0, '#ff8040', 0.06 * (1 - d)], [H, '#ff7040', 0.12 * (1 - d)]], 'mix'); S.barras(g);
        const m = Math.floor(U.lerp(5 * 60 + 12, 8 * 60 + 49, k)), hora = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); if (t > 30) { const q = Math.min(1, (t - 30) / 20); g.text('SEGUNDA-FEIRA', 8, 6, '#ffffff', { alpha: q }); g.text(hora, 92, 6, k < 1 ? '#ff5040' : '#ffe070', { alpha: q }); }
        S.legenda(g, 'UMA SEGUNDA-FEIRA COMO OUTRA QUALQUER.', t - 40, 150); S.legenda(g, 'FAZIA TRÊS ANOS QUE KINHU TRABALHAVA DE CASA.', t - 215, 190); S.legenda(g, 'TRÊS ANOS DE PAZ...', t - 430, 170); if (t > 600) g.fade((t - 600) / 40, '#ffe8b0'); } },
    // 2. quarto: começa fechado ("profissional exemplar") e abre revelando o resto
    { dur: 660, draw(g, t) {
        const z = t < 210 ? U.lerp(2.5, 2.3, t / 210) : U.lerp(2.3, 0.8, E.outBack(U.clamp01((t - 210) / 46))), cx = t < 210 ? 262 : U.lerp(262, 240, U.clamp01((t - 210) / 40)), cy = t < 210 ? 142 : 135, drink = t > 400 && t < 520, dt = (t - 400) / 120, wake = t > 588;
        const q = S.quarto({ t, vermelho: t > 560 && (t >> 3) & 1, semCafe: drink, kinhu: wake ? ['sit', 0, 62, SUSTO] : drink ? ['drink', dt, 62, XICARA[Math.floor(dt * 4) & 3]] : ['type', (t % 26) / 26, 62], dog: wake ? ['bark', (t % 16) / 16, -70] : ['sleep', (t % 90) / 90] });
        S.ver(g, q, cx, cy, z); if (!wake && t > 250) for (let i = 0; i < 3; i++) { const p = ((t * 0.6 + i * 30) % 90) / 90; g.text('z', 262 + p * 16 + i * 2, 176 - p * 34, '#ffffff', { alpha: 1 - p, scale: 1, outline: true }); }
        if (t < 20) g.fade(1 - t / 20, '#ffe8b0'); S.barras(g); S.legenda(g, 'KINHU: PROFISSIONAL EXEMPLAR.', t - 24, 170); S.legenda(g, '...DA CINTURA PARA CIMA.', t - 262, 150); if (t > 590) { const s = E.outElastic(U.clamp01((t - 590) / 30)); g.sprEx(KA.ui.big('!', { h: 26, th: 0.3, fill: ['#ffffff', '#ffe070', '#ff8130'], lw: 2 }), 178, 66, { s }); } },
      update(t) { if (t === 212) KA.audio.sfx('spring'); if (t === 440) KA.audio.sfx('gulp'); if (t === 560) { KA.audio.sfx('mail'); } if (t === 604) KA.audio.sfx('bark'); } },
    // 3. o e-mail vem girando (Mode 7) e abre
    { dur: 700, start() { this.q = null; }, update(t) { if (t === 2) KA.audio.sfx('whoosh'); if (t === 66) { KA.fx.shake(3, 10); } if (t === 118) KA.audio.sfx('paper'); if (t > 150 && t < 214 && t % 4 === 0) KA.audio.sfx('type', { rate: 0.6 }); if (t > 230 && t < 430 && t % 4 === 0) KA.audio.sfx('type', { rate: 0.6, vol: 0.6 }); if (t === 500) { KA.audio.sfx('stamp'); KA.fx.shake(8, 24); KA.fx.hitstop(4); } if (t === 502) KA.audio.sfx('dun'); },
      draw(g, t) {
        const q = S.quarto({ t, vermelho: true, kinhu: ['sit', 0, 62, SUSTO], dog: ['idle', 0, -70] }), k = E.inOut(U.clamp01(t / 90)); S.ver(g, q, U.lerp(240, 300, k), U.lerp(135, 150, k), U.lerp(0.8, 1.6, k), k * 0.16 + Math.sin(t * 0.01) * 0.03 * k); g.fade(k * 0.55, '#2a0418');
        for (let i = 0; i < 16; i++) { const a = (i / 16) * U.TAU + t * 0.01; g.poly([[W / 2, H / 2], [W / 2 + Math.cos(a) * 330, H / 2 + Math.sin(a) * 330], [W / 2 + Math.cos(a + 0.2) * 330, H / 2 + Math.sin(a + 0.2) * 330]], '#ff4040', { alpha: 0.09 * k, blend: 'add' }); }
        if (t < 118) { const p = E.outCubic(U.clamp01(t / 70)), s = t < 70 ? U.lerp(0.05, 1.45, p) : 1.45 + Math.sin((t - 70) * 0.5) * 0.12 * Math.exp(-(t - 70) * 0.08), r = (1 - p) * -U.TAU * 2.5; g.sprEx(A.get('mail:env'), U.lerp(250, W / 2, p), U.lerp(130, H / 2, p), { s: t > 104 ? s * (1 + (t - 104) * 0.05) : s, rot: r, alpha: t > 104 ? 1 - (t - 104) / 14 : 1 }); }
        else {
          const p = E.outBack(U.clamp01((t - 116) / 20)), b = A.get('intro:mail'), sh = t >= 500 && t < 512 ? 1 + (512 - t) * 0.008 : 1, x = W / 2, y = H / 2; g.sprEx(b, x, y, { sx: p * sh, sy: p * sh });
          if (t > 140) { const X = x - 150, Y = y - 75; g.text('FIM DO HOME OFFICE', X + 62, Y + 56, '#d01828', { shadow: null, max: (t - 150) * 0.35 }); g.para('A partir de *HOJE*, o trabalho é *100% presencial*. Esteja no escritório às *10h em ponto*. Atrasos serão *CATRACADOS*.', X + 14, Y + 78, 272, '#20141c', { shadow: null, hi: '#d01828', max: (t - 230) * 0.62, lh: 14 }); if (t > 440) g.text('Sr. Catraca', X + 214, Y + 128, '#3a4a7a', { shadow: null, max: (t - 440) * 0.4 }); }
          if (t >= 488) { const q2 = U.clamp01((t - 488) / 12), s = U.lerp(5, 1.12, q2 * q2); g.sprEx(A.get('mail:selo'), x + 26, y + 26, { s, rot: -0.22, alpha: Math.min(1, q2 * 1.4) }); }
        } if (t > 676) g.fade((t - 676) / 24); } },
    // 4. close no rosto: lê, treme e GRITA
    { dur: 400, start() { this.f = 'l0'; }, update(t) { if (t === 1) { this.hb = KA.audio.loop('heartbeat', { vol: 0.8 }); } if (t === 262) { if (this.hb) this.hb.stop(); KA.audio.sfx('scream'); KA.fx.shake(9, 130); KA.fx.flash('#ffffff', 14, 0.7); } },
      draw(g, t) {
        const gr = t >= 262, sus = t > 150; g.clear('#0a0418'); const k = U.clamp01(t / 250), c1 = gr ? '#e23040' : C.mix('#1a2a5a', '#5a0c28', k), c2 = gr ? '#ff8130' : C.mix('#2a4a8a', '#8a1830', k); g.gradV(0, H, [c1, c2, c1]);
        for (let i = 0; i < 20; i++) { const a = (i / 20) * U.TAU + t * (gr ? 0.03 : 0.004); g.poly([[W / 2, 116], [W / 2 + Math.cos(a) * 340, 116 + Math.sin(a) * 340], [W / 2 + Math.cos(a + 0.16) * 340, 116 + Math.sin(a + 0.16) * 340]], gr ? '#ffe49a' : '#ffffff', { alpha: gr ? 0.4 : 0.05 }); }
        const f = gr ? 'grito' : t > 225 ? 'treme' : sus ? 'susto' : 'l' + (Math.floor(t / 14) % 4 === 3 ? 1 : Math.floor(t / 14) % 4), b = A.get('rosto:' + f), z = gr ? 1.05 + Math.min(0.55, (t - 262) * 0.02) + Math.sin(t * 1.4) * 0.02 : 0.86 + E.inQuad(U.clamp01(t / 262)) * 0.24, dx = t > 225 && !gr ? Math.sin(t * 2.4) * 1.6 : 0; g.sprEx(b, W / 2 + dx, gr ? 114 - Math.min(8, t - 262) : 122, { s: z });
        if (!gr) { g.rect(0, 0, W, 24, '#000000'); g.rect(0, H - 24, W, 24, '#000000'); if (t > 160) { const y = 62 + ((t - 160) % 60) * 0.9; for (const [x, o] of [[W / 2 + 66 * z, 0], [W / 2 - 60 * z, 18]]) { const yy = y + o; g.poly([[x, yy - 6], [x + 3, yy], [x - 3, yy]], '#a0e0ff'); g.disc(x, yy + 1, 3.4, '#70c0ff'); g.px(x - 1, yy, '#ffffff'); } } }
        else { g.speedLines(W / 2, 120, 112, 34, '#ffffff', t >> 1, 0.8); const n = Math.min(10, 1 + Math.floor((t - 262) / 6)), w = KA.ui.big('N' + 'Ã'.repeat(n) + 'O!', { h: 30, th: 0.28, wob: 0.9, lw: 2, fill: ['#ffffff', '#ffe070', '#ff8130', '#e23040'], ext: ['#7a1420', '#4e0c18'] }); g.sprEx(w, W / 2 + Math.sin(t * 1.9) * 3, 25, { s: Math.min(1.25, (W + 40) / w.w), rot: Math.sin(t * 0.7) * 0.03 }); }
        if (t < 14) g.fade(1 - t / 14); } },
    // 5. a câmera foge: casa → bairro girando (Mode 7) → planeta
    { dur: 560, start() { objs = null; }, update(t) { if (t === 1) KA.fx.shake(6, 70); if (t === 60) KA.audio.sfx('whoosh'); if (t === 330) KA.audio.sfx('warp', { vol: 0.5 }); if (t === 440) KA.audio.sfx('huh'); if (t === 480) KA.audio.sfx('zip'); },
      draw(g, t) {
        const nao = (x, y, s, a = 1) => { const w = KA.ui.big('NÃÃÃÃÃO!', { h: 26, th: 0.28, wob: 0.9, lw: 2, fill: ['#ffffff', '#ffe070', '#ff8130', '#e23040'], ext: ['#7a1420', '#4e0c18'] }); if (s > 0.03) g.sprEx(w, x, y, { s, alpha: a, rot: Math.sin(t * 0.8) * 0.05 }); };
        if (t < 74) { // casa pulando
          // começa colado na janela (o Kinhu gritando) e abre até a casa inteira, que pula; árvore, correio e vizinhança tremem juntos
          const j = Math.abs(Math.sin(t * 0.9)) * 6, tr = Math.sin(t * 2.3), X = W / 2, z = U.lerp(3.6, 1, E.outCubic(U.clamp01(t / 58))); g.gradV(0, 152, DIA); g.layer(A.get('cine:nuvensDia'), 40 + t * 0.6, 26); g.layer(A.get('cine:morrosDia'), 300, 98, { h: 60 }); for (const [n, x, s] of [['bairro:casa3', 84, 0.95], ['bairro:casa2', 22, 1.3], ['bairro:casa0', 306, 1.1]]) g.sprEx(A.get(n)[0], x, 158 + tr * 0.7, { s }); g.spr(A.get('intro:jardim'), X, 144);
          g.sprEx(A.get('intro:arvore'), 344, 190, { rot: Math.sin(t * 1.7) * 0.05, sx: 1 + Math.cos(t * 1.3) * 0.04 }); g.oval(X, 194, 84, 8, '#14302a', { alpha: 0.45 }); g.sprEx(A.get('intro:casa'), X, 194 - j, { sx: 1 + Math.sin(t * 1.3) * 0.025, sy: 1 + Math.cos(t * 1.7) * 0.045 }); g.sprEx(A.get('intro:correio'), 60, 206, { rot: tr * 0.14 });
          for (let i = 0; i < 16; i++) { const v = (t * 3 + i * 31) % 120, a = i * 2.4; g.rect(Math.round(344 + Math.cos(a) * (18 + v * 0.7)), Math.round(120 + Math.sin(a) * 22 - v * 0.2 + v * v * 0.004), 3, 2, KA.PAL.leaf[2 + (i % 3)]); } for (let i = 0; i < 7; i++) { const v = (t * 2.4 + i * 23) % 90; g.sprEx(A.get('intro:telha'), X + (i - 3) * (16 + v * 0.5), 60 - v * 1.1 + v * v * 0.022, { rot: v * 0.13 + i, alpha: t > 6 ? 1 : 0.01 }); }
          for (let i = 0; i < 4; i++) g.ring(X + 28, 146 - j, ((t * 5 + i * 60) % 260) + 20, 3, '#ffffff', 0.35); for (let i = 0; i < 7; i++) { const p = A.get('intro:pato')[(t + i * 3 >> 2) & 1]; g.sprEx(p, X + (i - 3) * (12 + t * 2.4), 70 - t * (0.9 + (i % 3) * 0.4) + (i % 2) * 14, { s: 1.4, flip: i < 3 }); }
          if (z > 1.01) { const s = g.snapshot(), hw = W / 2 / z, hh = H / 2 / z, q = 1 - (z - 1) / 2.6; g.rotozoom(s, { cx: U.clamp(U.lerp(X + 30, X, q), hw, W - hw), cy: U.clamp(U.lerp(147, H / 2, q), hh, H - hh), zoom: z }); }
          nao(W / 2, U.lerp(26, 34, U.clamp01(t / 58)), 1 + Math.sin(t) * 0.04);
        } else if (t < 300) { // bairro visto de cima, girando e encolhendo
          const k = (t - 74) / 226, z = 5 * Math.pow(0.045, E.inOut(Math.min(1, k * 1.02))); g.clear('#1c3a5a'); g.rotozoom(A.get('bairro:topo'), { cx: casa.x, cy: casa.y, zoom: z, ang: -k * 3.4, wrap: true }); for (let i = 0; i < 6; i++) { const r = (((t - 74) * 2.2 + i * 52) % 312); g.ring(W / 2, H / 2, r, 4, '#ffffff', 0.55 * (1 - r / 312)); } nao(W / 2, H / 2 - 30 * Math.min(1, z), U.clamp(z * 0.42, 0.25, 1.3)); g.fade(U.clamp01((k - 0.7) / 0.3) * 0.96, '#e8f4ff'); g.layer(A.get('cine:nuvensDia'), t * 3, 20, { alpha: U.clamp01((k - 0.55) * 3) * 0.8 }); g.layer(A.get('cine:nuvensDia'), t * 4 + 200, 120, { alpha: U.clamp01((k - 0.62) * 3) * 0.9 });
        } else { // espaço
          const q = t - 300, k = E.outCubic(U.clamp01(q / 120)); g.rotozoom(A.get('esp:ceu'), { cx: 256 + q * 0.2, cy: 256, zoom: U.lerp(1.6, 1, k), ang: q * 0.0008, wrap: true }); const s = U.lerp(7, 1.05, k), ti = A.get('esp:terra'); g.disc(W / 2, H / 2, 54 * s, '#4a90ff', { blend: 'add', alpha: 0.16 }); g.disc(W / 2, H / 2, 50 * s, '#6ab0ff', { blend: 'add', alpha: 0.16 }); g.sprEx(ti[Math.floor(q / 9) % ti.length], W / 2, H / 2, { s, rot: -0.3 });
          for (let i = 0; i < 4; i++) { const r = ((q * 1.5 + i * 45) % 180); if (q > 40) g.ring(W / 2, H / 2, 46 + r, 2.5, '#ffe49a', 0.5 * (1 - r / 180)); } if (q > 30) nao(W / 2, 40, 0.55 + Math.sin(t * 0.8) * 0.03, U.clamp01(1 - (q - 170) / 40));
          const ov = A.get('esp:ovni'); if (q > 70) { const p = U.clamp01((q - 70) / 60), w = q > 184 ? (q - 184) : 0; const x = U.lerp(W + 30, 300, E.outCubic(p)) + w * w * 0.35, y = 66 + Math.sin(q * 0.1) * 4 - w * 0.9; g.sprEx(ov[(t >> 3) & 1], x + (q > 140 && q < 184 ? Math.sin(q * 2) * 2 : 0), y, { s: 1.4, rot: w ? -0.4 : 0 }); if (q > 140 && q < 186) g.text('!?', x, y - 26, '#ffe070', { align: 'center', outline: true, scale: 2 }); }
          if (q < 24) g.fade(1 - q / 24, '#e8f4ff'); if (q > 236) g.fade((q - 236) / 24, '#ffffff'); } } },
  ];
  KA.scene('intro', {
    preload: () => [...(KA.snd ? KA.snd.tarefas('abertura') : []), ...S.preload(), ...KA.art.preload(['bairro:topo', 'intro:casa', 'intro:jardim', 'intro:arvore', 'intro:correio', 'intro:telha', 'cine:nuvensDia', 'cine:morrosDia', 'quarto:fundo', 'quarto:vista', 'quarto:janela', 'quarto:estante', 'quarto:cama', 'quarto:planta', 'quarto:bagunca', 'quarto:mesa', 'quarto:cadeira', 'quarto:note', 'mail:env', 'mail:selo', 'esp:terra', 'esp:ceu', 'esp:ovni', 'intro:mail', 'intro:pato', 'rosto:l0', 'rosto:l1', 'rosto:l2', 'rosto:susto', 'rosto:treme', 'rosto:grito']), ...S.ator('pijama').tasks(['type', 'drink', 'sit', 'scream'], [62]), ...[0, 1, 2, 3].map(i => () => S.ator('pijama').get('drink', i / 4, 62, XICARA[i])), () => S.ator('pijama').get('sit', 0, 62, SUSTO), ...['sleep', 'bark', 'idle'].flatMap(a => Array.from({ length: KA.dog.anims[a].n }, (_, i) => () => KA.dog.get(a, i / KA.dog.anims[a].n, -70, { s: 2 }))), () => KA.item.frames('cafe')],
    init() { T = 0; cam = KA.gfx.cam7({}); objs = null; film = new S.Filme(tomadas(), () => G.go('title', { intro: true }, 'white')); },
    exit() { const s = film.shots[3]; if (s.hb) s.hb.stop(); },
    update() { T++; film.update(); const I = KA.input; if (T > 20 && !G.trans && !I.virtual && (I.pressed('start') || I.pressed('confirm') || I.pressed('a'))) { KA.audio.stop(0.2); G.go('title', { intro: true }, 'white'); } if (G.trans && G.trans.stage === 'out') { KA.save.data.introSeen = true; KA.save.persist(); } },
    draw(g) { film.draw(g); if (film.i < 3) S.pular(g, T); },
  });
})(typeof window !== 'undefined' ? window : globalThis);
