'use strict';
/* =========================================================
   Pessoas em 3D → sprite. Um "boneco" articulado serve para
   o Kinhu e para todos os outros personagens, em qualquer
   ângulo de câmera (lado, costas, frente, de cima).
   KA.human.sprite(look, pose, opcoes) => Bmp
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, PAL = KA.PAL, mat = KA.mat;

  /* ---------- materiais comuns ---------- */
  const M = {
    skin: mat(PAL.skin, { gloss: 0.10, shine: 18, dither: 0.35 }),
    nose: mat(PAL.skin, { amb: 0.08, dither: 0.2, noLine: true }),
    ear: mat(PAL.skin, { amb: -0.08 }),
    blush: mat(['#a8583f', '#d07a5c', '#ea9a7a', '#f7b79a'], { noLine: true }),
    hairK: mat(PAL.hair, { dither: 0.9 }),
    beard: mat(PAL.beard, { dither: 0.8 }),
    must: mat(PAL.beard, { amb: 0.12, dither: 0.6 }),
    brow: mat([PAL.beard[0], PAL.beard[1], PAL.beard[2]], { prio: 1.6, noLine: true }),
    white: mat(['#aab4d0', '#e4eaf6', '#ffffff'], { amb: 0.18, prio: 1.5, noLine: true, dither: 0.1 }),
    eyeW: mat(['#c4cce0', '#f2f6ff', '#ffffff'], { amb: 0.25, prio: 1.5, noLine: true, dither: 0 }),
    pupil: mat(['#141824'], { flat: true, prio: 3.2, noLine: true }),
    glint: mat(['#ffffff'], { flat: true, prio: 3, noLine: true }),
    frame: mat(['#4a2412', '#8a4a16', '#c47c26', '#f0b04c'], { prio: 3.0, noLine: true, amb: 0.02, dither: 0.1 }),
    mouth: mat(['#4a0c1c', '#7a1a2a', '#a83040'], { prio: 1.7, noLine: true, dither: 0 }),
    tongue: mat(['#a83848', '#dc5c68', '#f08a90'], { prio: 1.4, noLine: true }),
    teeth: mat(['#c8cce0', '#f4f6ff', '#ffffff'], { amb: 0.3, prio: 2.2, noLine: true, dither: 0 }),
    shirt: mat(PAL.shirt, { dither: 0.45 }),
    jeans: mat(PAL.jeans, { dither: 0.45 }),
    shoe: mat(PAL.shoe, { gloss: 0.15 }),
    sole: mat(PAL.sole, { amb: 0.1, dither: 0 }),
    metal: mat(PAL.metal, { gloss: 0.5, shine: 20 }),
    black: mat(['#0c0c14', '#1c1c28', '#34343f', '#565664'], { gloss: 0.12 }),
  };
  // cria (e guarda) material a partir de uma cor base ou rampa
  const mc = new Map();
  const col = (c, o) => { if (c && c.ramp) return c; const k = JSON.stringify([c, o || 0]); let m = mc.get(k); if (!m) { m = mat(c, o || { dither: 0.45 }); mc.set(k, m); } return m; };

  /* ---------- aparência padrão ---------- */
  const BASE = {
    hipY: 10, hipW: 3.0, thigh: 4.6, shin: 4.2, thighR: 3.0, kneeR: 2.5, ankleR: 2.1, foot: [2.3, 1.8, 3.8],
    torso: [6.2, 6.4, 5.0], torsoY: 5.6, belly: [6.0, 5.2, 5.0], bellyY: 3.4, bellyZ: 0.5,
    shW: 6.0, shY: 9.2, upper: 4.6, fore: 4.4, armR: 2.2, foreR: 1.75, handR: 2.0, sleeve: 0.62,
    neckY: 11.2, headY: 6.6, head: [7.2, 7.6, 7.2],
    skin: null, shirt: PAL.shirt, pants: PAL.jeans, shoe: PAL.shoe, sole: PAL.sole,
    hair: 'short', hairCol: '#3a2418', brow: null,
  };

  /* ---------- cabeça ---------- */
  function buildHead(m, L, F) {
    if (L.customHead) { L.customHead(m, L, F || {}); return; }
    const R = L.head, sk = L.skin ? col(L.skin, { gloss: 0.1, shine: 18, dither: 0.35 }) : M.skin, hc = L.hairCol && L.hair !== 'kinhu' ? col(L.hairCol, { dither: 0.8 }) : M.hairK;
    const X = R[0] / 8.6, Y = R[1] / 8.8, Z = R[2] / 8.6; // escala das feições conforme o crânio
    F = F || {}; const mouth = F.mouth || 'smile', eyes = F.eyes || 'open', bw = F.brow || 0, lk = F.look || [0, 0];
    m.part();
    // crânio
    const hairAt = L.hairAt || HAIR[L.hair];
    m.ball(0, 0, 0, R, sk, { paint: (x, y, z) => (hairAt && hairAt(x, y, z) ? hc : null) });
    if (L.hairFn) L.hairFn(m, L, hc, M);
    // orelhas
    if (!L.noEars) for (const s of [-1, 1]) { m.part(); m.ball(s * R[0] * 0.98, -0.6 * Y, -0.6 * Z, [1.5 * X, 2.3 * Y, 1.7 * Z], sk); if (L.earring) m.ball(s * R[0] * 1.06, -3.1 * Y, -0.2, 0.8, col(L.earring, { gloss: 0.6 })); }
    m.part();
    if (L.beard) {
      const bd = L.beardCol ? col(L.beardCol, { dither: 0.8 }) : M.beard, mu = L.beardCol ? col(L.beardCol, { amb: 0.12, dither: 0.6 }) : M.must;
      // barba cheia: volume principal, costeletas e queixo
      m.ball(0, -4.6 * Y, 1.7 * Z, [8.5 * X, 5.7 * Y, 7.2 * Z], bd, { paint: (x, y, z) => (y > 0.62 && z > 0.1 ? false : null) });
      m.ball(0, -7.2 * Y, 3.4 * Z, [6.2 * X, 4.0 * Y, 5.4 * Z], bd);
      for (const s of [-1, 1]) m.limb(s * 7.75 * X, 1.5 * Y, 1.35 * Z, s * 7.0 * X, -3.4 * Y, 2.6 * Z, 0.95 * X, 2.3 * X, bd, { id: m.pid });
      // bigode
      for (const s of [-1, 1]) m.limb(s * 0.7 * X, -2.7 * Y, 9.0 * Z, s * 4.6 * X, -3.7 * Y, 7.5 * Z, 1.35 * X, 0.85 * X, mu, { id: m.pid });
    }
    if (L.mustache) { const mu = col(L.mustache, { amb: 0.05 }); for (const s of [-1, 1]) m.limb(0, -2.5 * Y, 7.7 * Z, s * 3.6 * X, -3.2 * Y, 6.9 * Z, 1.3 * X, 0.7 * X, mu, { id: m.pid }); }
    // boca
    const mz = L.beard ? 8.1 : 6.6, my = L.beard ? -5.2 : -4.0;
    if (mouth === 'smile') { m.ball(0, my * Y, mz * Z, [3.3 * X, 1.55 * Y, 1.5 * Z], M.mouth); m.ball(0, (my + 0.45) * Y, (mz + 0.35) * Z, [2.9 * X, 0.85 * Y, 1.4 * Z], M.teeth); }
    else if (mouth === 'grin') { m.ball(0, my * Y, mz * Z, [4.0 * X, 1.5 * Y, 1.5 * Z], M.teeth); m.ball(0, (my - 0.1) * Y, (mz + 1.45) * Z, [3.4 * X, 0.22 * Y, 0.3 * Z], M.mouth); }
    else if (mouth === 'open') { m.ball(0, (my - 0.4) * Y, mz * Z, [2.7 * X, 2.2 * Y, 1.6 * Z], M.mouth); m.ball(0, (my + 1.1) * Y, (mz + 0.4) * Z, [2.1 * X, 0.7 * Y, 1.3 * Z], M.teeth); }
    else if (mouth === 'scream') { m.ball(0, (my - 1.0) * Y, mz * Z, [3.7 * X, 3.6 * Y, 1.9 * Z], M.mouth); m.ball(0, (my + 1.7) * Y, (mz + 0.4) * Z, [2.9 * X, 0.9 * Y, 1.5 * Z], M.teeth); m.ball(0, (my - 3.1) * Y, (mz + 0.5) * Z, [2.2 * X, 1.5 * Y, 1.3 * Z], M.tongue); }
    else if (mouth === 'o') m.ball(0, my * Y, mz * Z, [1.5 * X, 1.6 * Y, 1.7 * Z], M.mouth);
    else if (mouth === 'sad') { for (const s of [-1, 1]) m.limb(0, (my + 0.7) * Y, (mz + 1.4) * Z, s * 2.4 * X, (my - 0.5) * Y, (mz + 0.9) * Z, 0.5 * X, 0.5 * X, M.mouth, { id: m.pid }); }
    else if (mouth === 'flat') m.limb(-2.1 * X, my * Y, (mz + 1.2) * Z, 2.1 * X, my * Y, (mz + 1.2) * Z, 0.5 * X, 0.5 * X, M.mouth, { id: m.pid });
    else if (mouth === 'grit') { m.ball(0, my * Y, mz * Z, [3.5 * X, 1.5 * Y, 1.6 * Z], M.teeth, { paint: (x, y) => (Math.abs(y) < 0.18 || Math.abs((x * 3.5) % 1.4) < 0.24 ? M.mouth : null) }); }
    // nariz
    m.part(); m.ball(0, -0.9 * Y, R[2] * 0.98, [(L.nose || 1.7) * X, 1.55 * Y, 1.9 * Z], L.skin ? col(L.skin, { amb: 0.08, dither: 0.2, noLine: true }) : M.nose);
    // olhos
    m.part();
    const ey = 1.55 * Y, ex = 3.25 * X, ez = R[2] * 0.84;
    const open = eyes === 'wide' ? 1.28 : eyes === 'half' ? 0.62 : eyes === 'angry' ? 0.8 : 1;
    if (eyes === 'closed' || eyes === 'happy') { for (const s of [-1, 1]) for (const q of [-1, 1]) m.limb(s * ex, ey + (eyes === 'happy' ? 0.8 : -0.4) * Y, ez + 1.7 * Z, s * ex + q * 1.5 * X, ey + (eyes === 'happy' ? -0.35 : 0.1) * Y, ez + 1.4 * Z, 0.46 * X, 0.42 * X, M.pupil, { id: m.pid }); }
    else if (eyes === 'x') { for (const s of [-1, 1]) for (const q of [-1, 1]) m.limb(s * ex - 1.3 * X, ey - q * 1.2 * Y, ez + 1.6 * Z, s * ex + 1.3 * X, ey + q * 1.2 * Y, ez + 1.6 * Z, 0.42 * X, 0.42 * X, M.pupil, { id: m.pid }); }
    else for (const s of [-1, 1]) {
      m.ball(s * ex, ey, ez, [1.85 * X * (open > 1 ? 1.12 : 1), 1.95 * Y * open, 1.5 * Z], M.eyeW);
      const pr = eyes === 'wide' ? 0.62 : 0.92;
      m.ball(s * (ex - 0.25 * X) + lk[0] * 0.8 * X, ey - 0.15 * Y + lk[1] * 0.8 * Y, ez + 1.25 * Z, [pr * X, pr * 1.08 * Y * Math.min(1, open + 0.1), 0.6 * Z], M.pupil);
    }
    // sobrancelhas
    const bm = L.brow ? col(L.brow, { prio: 1.6, noLine: true }) : L.beard || L.hair === 'kinhu' ? M.brow : col(L.hairCol || '#3a2418', { prio: 1.6, noLine: true });
    const by = (4.35 + (eyes === 'wide' ? 1.1 : 0) + (F.browY || 0)) * Y;
    if (!L.noBrow && !F.back) for (const s of [-1, 1]) m.limb(s * 1.7 * X, by + bw * 1.0 * Y, ez + 1.9 * Z, s * 4.9 * X, by - bw * 0.8 * Y + 0.1, ez + 0.9 * Z, 0.62 * X, 0.5 * X, bm, { id: m.pid });
    // óculos
    if (L.glasses) {
      m.part(); const fr = L.glasses === true ? M.frame : col(L.glasses, { prio: 3, noLine: true }), gz = ez + 1.95 * Z, gr = 2.75 * X, th = L.glassTh || 0.44;
      for (const s of [-1, 1]) {
        const N = F.back ? 0 : 14; for (let i = 0; i < N; i++) { const a = (i / N) * U.TAU, b = ((i + 1) / N) * U.TAU, sq = t => { const c = Math.cos(t), v = Math.sin(t), k = 1 / Math.pow(Math.pow(Math.abs(c), 3.2) + Math.pow(Math.abs(v), 3.2), 1 / 3.2); return [c * k * gr * 1.04, v * k * gr * 0.88]; }; const p = sq(a), q = sq(b); m.limb(s * 3.35 * X + p[0], ey + p[1], gz - Math.abs(s * 3.35 + p[0] / X) * 0.10, s * 3.35 * X + q[0], ey + q[1], gz - Math.abs(s * 3.35 + q[0] / X) * 0.10, th * X, th * X, fr, { id: m.pid }); }
        m.limb(s * 6.2 * X, ey + 0.6 * Y, gz - 0.7 * Z, s * R[0] * 1.02, ey + 0.2 * Y, -0.5 * Z, th * 0.9 * X, th * 0.9 * X, fr, { id: m.pid });
        if (L.lens !== false && !F.back && !F.noLens && eyes !== 'wide') m.limb(s * 3.35 * X - 1.5 * X, ey + 0.2 * Y, gz + 0.15, s * 3.35 * X - 0.6 * X, ey + 1.4 * Y, gz + 0.15, 0.32 * X, 0.32 * X, M.glint, { id: m.pid });
      }
      if (!F.back) m.limb(-0.7 * X, ey + 0.5 * Y, gz + 0.1, 0.7 * X, ey + 0.5 * Y, gz + 0.1, th * X, th * X, fr, { id: m.pid });
    }
    if (L.headFn) L.headFn(m, L, F, M);
    if (F.fn) F.fn(m, L, M);
  }
  // regiões de cabelo pintadas no crânio (coordenadas na esfera unitária)
  const HAIR = {
    // Kinhu: careca em cima, cabelo raspado dos lados e atrás
    kinhu: (x, y, z) => y < 0.24 + 0.16 * Math.abs(x) + 0.05 * Math.sin(x * 17 + z * 11) - (z > -0.1 ? (z + 0.1) * 0.5 : 0) && y > -0.8 && z < 0.2 && (Math.abs(x) > 0.5 || z < -0.3),
    bald: () => false,
    short: (x, y, z) => y > 0.52 - (z < 0.1 ? 1.2 : 0) && !(z > 0.55 && y < 0.62),
    side: (x, y, z) => y > 0.45 - (z < 0.15 ? 1.1 : 0) - x * 0.25,
    long: (x, y, z) => y > 0.5 || z < 0.05,
    none: null,
  };

  /* ---------- corpo inteiro ---------- */
  function build(m, look, P = {}) {
    const L = look._full || (look._full = Object.assign({}, BASE, look));
    const sk = L.skin ? col(L.skin, { gloss: 0.1, shine: 18, dither: 0.35 }) : M.skin, sh = col(L.shirt), pt = col(L.pants), so = col(L.shoe, { gloss: 0.15 }), sl = col(L.sole, { amb: 0.1, dither: 0 });
    m.push().tr(P.x || 0, L.hipY + (P.y || 0), P.z || 0).ry(P.turn || 0).rx(P.pitch || 0).rz(P.roll || 0);
    // pernas
    if (!L.skirt || !P.noLegs) for (const [s, k, f] of [[-1, P.lR || [0, 3, 0], P.fR || 0], [1, P.lL || [0, 3, 0], P.fL || 0]]) {
      m.part().push().tr(s * L.hipW, 0, 0).rz(s * k[1]).rx(-k[0]);
      m.limb(0, 0, 0, 0, -L.thigh, 0, L.thighR, L.kneeR, L.shorts || L.skirt ? sk : pt, L.shorts ? { paint: h => (h < 0.75 ? pt : null) } : {});
      m.tr(0, -L.thigh, 0).rx(k[2]);
      m.limb(0, 0, 0, 0, -L.shin + 0.7, 0, L.kneeR, L.ankleR * 0.92, L.shorts || L.skirt ? sk : pt, L.pantsPaint ? { paint: L.pantsPaint } : {});
      m.tr(0, -L.shin, 0).rx(k[0] - k[2] - f).rz(-s * k[1]);
      m.part();
      if (L.footFn) L.footFn(m, s, sk, L); else m.ball(0, -L.ankleR + L.foot[1] * 0.78, L.foot[2] * 0.32, L.foot, so, { paint: (x, y) => (y < -0.4 ? sl : null) });
      m.pop();
    }
    // tronco
    m.push().rx(P.lean || 0).ry(P.twist || 0).rz(-(P.side || 0));
    m.part(); m.ball(0, 0.6, 0, [L.hipW + L.thighR * 0.95, 3.6, L.belly[2] * 0.92], pt);
    if (L.skirt) m.limb(0, 1.5, 0, 0, -L.skirt, 0, L.belly[0] * 0.8, L.belly[0] * 1.05, pt);
    m.part(); const id = m.pid;
    m.ball(0, L.bellyY, L.bellyZ, L.belly, sh, { id, paint: L.shirtPaint });
    m.ball(0, L.torsoY, 0, L.torso, sh, { id, paint: L.shirtPaint });
    if (L.torsoFn) L.torsoFn(m, L, P, M, col);
    // braços
    for (const [s, k, prop, hand] of [[-1, P.aR || [0, 14, 12], P.propR, P.hR], [1, P.aL || [0, 14, 12], P.propL, P.hL]]) {
      const ak = P.armK || 1; m.part().push().tr(s * L.shW, L.shY, 0).rz(s * k[1]).rx(-k[0]);
      m.limb(0, 0, 0, 0, -L.upper * ak, 0, L.armR * 1.12, L.armR, L.sleeve > 0 ? sh : sk, { paint: h => (L.sleeve >= 1 || h < L.sleeve ? null : sk) });
      m.tr(0, -L.upper * ak, 0).rx(-k[2]).ry(k[3] || 0);
      m.limb(0, 0, 0, 0, -L.fore * ak, 0, L.armR * (L.sleeve > 1 ? 1 : 0.92), L.foreR, L.sleeve > 1 ? sh : sk);
      m.tr(0, -L.fore * ak, 0);
      m.part(); m.ball(0, -L.handR * 0.45, 0.1, hand || L.handR, L.glove ? col(L.glove) : sk);
      if (prop) { m.push().tr(0, -L.handR * 0.45, 0); prop(m, s, M, col); m.pop(); }
      m.pop();
    }
    // cabeça
    const hd = P.head || [0, 0, 0];
    m.push().tr(0, L.neckY, 0.4).ry(hd[0]).rx(hd[1] - (P.lean || 0) * 0.55).rz(-(hd[2] || 0));
    m.limb(0, -1.5, 0, 0, 2, 0, 2.6, 2.6, sk);
    m.tr(0, L.headY, 0.3); buildHead(m, L, P.face); m.pop();
    if (P.fnTorso) P.fnTorso(m, M, col);
    m.pop();
    if (P.fn) P.fn(m, M, col);
    m.pop();
    return m;
  }
  function sprite(look, pose, o = {}) {
    const m = new KA.Model(); if (o.before) o.before(m, M, col);
    build(m, look, pose); if (o.after) o.after(m, M, col);
    return m.render(o);
  }
  // só a cabeça (retratos, painel do primeira pessoa, close)
  function head(look, face, o = {}) {
    const L = look._full || (look._full = Object.assign({}, BASE, look)), m = new KA.Model();
    if (o.shoulders !== false) {
      const sh = col(L.shirt), sk = L.skin ? col(L.skin, { gloss: 0.1, dither: 0.35 }) : M.skin; m.part(); const id = m.pid;
      m.push().tr(0, -L.headY - L.neckY, -0.6);
      m.ball(0, L.torsoY, 0, L.torso, sh, { id, paint: L.shirtPaint }); for (const s of [-1, 1]) { m.part(); m.limb(s * L.shW, L.shY, 0, s * (L.shW + 1.6), L.shY - 4, 0.4, L.armR * 1.12, L.armR, sh); }
      if (L.torsoFn) L.torsoFn(m, L, {}, M, col); m.limb(0, L.neckY - 1.5, 0.4, 0, L.neckY + 2, 0.4, 2.6, 2.6, sk); m.pop();
    }
    const t = o.head || [0, 0, 0]; m.push().ry(t[0]).rx(t[1]).rz(-(t[2] || 0)); buildHead(m, L, face); m.pop(); if (o.after) o.after(m, M, col);
    return m.render(o);
  }
  KA.human = { build, sprite, head, buildHead, M, col, BASE, HAIR };

  /* =========================================================
     KINHU: careca, barba castanha, óculos e camiseta laranja.
     ========================================================= */
  const K = {
    hipY: 9.9, hipW: 3.3, thigh: 4.1, shin: 3.8, thighR: 3.35, kneeR: 2.8, ankleR: 2.5, foot: [2.7, 2.0, 4.1],
    torso: [7.3, 6.3, 5.9], torsoY: 6.4, belly: [7.4, 5.9, 6.6], bellyY: 3.6, bellyZ: 0.9,
    shW: 6.6, shY: 9.0, upper: 4.3, fore: 4.3, armR: 2.5, foreR: 1.95, handR: 2.25, sleeve: 0.74,
    neckY: 10.2, headY: 6.6, head: [8.6, 8.8, 8.6], hair: 'kinhu', beard: true, glasses: true, nose: 1.8,
  };
  KA.look = { kinhu: K };
})(typeof window !== 'undefined' ? window : globalThis);
