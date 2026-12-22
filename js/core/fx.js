'use strict';
/* =========================================================
   KA.fx  partículas, textos que sobem, tremida, clarão e
          "hitstop" (aquela parada de impacto).
   KA.co  roteiros com generator: function*(){ yield 60; ... }
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, W = KA.W, H = KA.H;
  const rnd = U.rng(20061989), rr = (a, b) => a + rnd() * (b - a);
  const copia = new Uint32Array(W * H);

  const F = KA.fx = {
    list: [], shakeA: 0, shakeT: 0, stop: 0, flashT: 0, flashD: 1, flashC: 0, flashK: 0, _shook: false, max: 420, rnd,
    clear() { F.list.length = 0; F.shakeA = F.shakeT = F.stop = F.flashT = 0; },
    /* partícula avulsa. Campos: x, y, vx, vy, g (gravidade), drag (0..1), life (ticks), size,
       c (cor) ou cols (lista: muda com a idade), kind:
         'sq' quadrado | 'dot' disco que encolhe | 'smoke' fumaça que cresce e some | 'star' brilho em cruz | 'ring' anel que abre
         | 'streak' risco na direção do movimento | 'bmp' sprite (b, s, rot, vr, vs, flip) | 'text' (text, outline)
       add: true = luz aditiva; scr: true = coordenadas de tela (ignora a câmera); wait: ticks até aparecer;
       z, vz: usados só por F.draw3 (fases em 3D) */
    add(o) { if (F.list.length >= F.max) F.list.shift(); const p = Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 1, life: 30, size: 2, kind: 'sq', t: 0, wait: 0 }, o); if (p.cols) p.cols = p.cols.map(C.of); if (p.c !== undefined) p.c = C.of(p.c); F.list.push(p); return p; },
    // explosão de n partículas. o = { n, spd, up (empurrão p/ cima), g, life, size, cols, kind, drag, spread (raio inicial), arc:[a0,a1] em graus, add, scr }
    burst(x, y, o = {}) {
      const n = o.n || 10, a0 = o.arc ? o.arc[0] * U.DEG : 0, a1 = o.arc ? o.arc[1] * U.DEG : U.TAU, cols = o.cols || ['#ffffff', '#ffe49a', '#ffbf30'];
      for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (o.even ? (i + 0.5) / n : rnd()), v = (o.spd || 2.4) * (o.even ? 1 : rr(0.35, 1)), q = (o.spread || 0) * rnd(); F.add({ x: x + Math.cos(a) * q, y: y + Math.sin(a) * q, vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v - (o.up || 0), g: o.g === undefined ? 0.12 : o.g, drag: o.drag || 0.98, life: Math.round((o.life || 28) * rr(0.6, 1.1)), size: o.size ? rr(o.size * 0.6, o.size) : rr(1.4, 3), kind: o.kind || 'sq', c: cols[Math.floor(rnd() * cols.length)], add: o.add, scr: o.scr, z: o.z, vz: o.vz ? rr(-o.vz, o.vz) : 0 }); }
    },
    // poeira nos pés
    dust(x, y, n = 4, c = '#e8dcc8') { for (let i = 0; i < n; i++) F.add({ x: x + rr(-5, 5), y: y - rr(0, 3), vx: rr(-0.7, 0.7), vy: rr(-0.7, -0.1), life: 16 + rr(0, 12), size: rr(2, 4), c, kind: 'dot', drag: 0.94 }); },
    smoke(x, y, o = {}) { for (let i = 0; i < (o.n || 3); i++) F.add({ x: x + rr(-3, 3), y: y + rr(-3, 3), vx: (o.vx || 0) + rr(-0.4, 0.4), vy: (o.vy === undefined ? -0.6 : o.vy) + rr(-0.3, 0.3), life: (o.life || 34) * rr(0.7, 1.1), size: (o.size || 7) * rr(0.7, 1.2), c: o.c || '#c8ccd8', kind: 'smoke', drag: 0.96, scr: o.scr, z: o.z }); },
    spark(x, y, o = {}) { F.add({ x, y, life: o.life || 18, size: o.size || 6, c: o.c || '#fff8c0', kind: 'star', scr: o.scr, z: o.z, wait: o.wait || 0 }); },
    ring(x, y, r = 24, c = '#ffffff', life = 16, o = {}) { F.add(Object.assign({ x, y, size: r, c, life, kind: 'ring' }, o)); },
    // texto que sobe ("+100", "OPA!")
    text(x, y, s, c = '#ffffff', o = {}) { F.add(Object.assign({ x, y, text: String(s), c, vy: -0.7, drag: 0.96, life: 48, kind: 'text' }, o)); },
    // sprite jogado longe (inimigo derrotado): gira e pode crescer em direção à tela (vs = variação de escala por tick)
    toss(b, x, y, o = {}) { F.add(Object.assign({ x, y, b, vx: rr(-1.4, 1.4), vy: -4.4, g: 0.26, life: 90, s: 1, rot: 0, vr: 0.16, vs: 0, kind: 'bmp' }, o)); },
    confetti(n = 40, o = {}) { const cs = ['#ffbf30', '#ff8130', '#e23040', '#3a8aee', '#48c058', '#ffffff', '#d070e0']; for (let i = 0; i < n; i++) F.add({ x: rr(0, W), y: rr(-60, -4), vx: rr(-0.6, 0.6), vy: rr(1, 2.4), life: 200, size: rr(2, 4), c: cs[Math.floor(rnd() * cs.length)], kind: 'sq', flut: rr(0, 6), scr: true, wait: Math.floor(rr(0, o.spread || 60)) }); },

    /* ---------- impacto ---------- */
    shake(amp = 3, ticks = 14) { if (KA.save && KA.save.data && !KA.save.data.opt.shake) amp *= 0.25; if (amp >= F.shakeA * (F.shakeT > 0 ? 1 : 0)) { F.shakeA = amp; F.shakeT = ticks; F.shakeD = ticks; } },
    hitstop(n = 4) { F.stop = Math.max(F.stop, n); },
    // clarão suave (sem estrobo: um só pulso que apaga)
    flash(c = '#ffffff', ticks = 10, k = 0.6) { if (KA.save && KA.save.data && !KA.save.data.opt.shake) k *= 0.4; F.flashC = C.of(c); F.flashT = F.flashD = ticks; F.flashK = k; },

    // tremida e clarão continuam apagando durante os diálogos (senão a tela ficaria clara até a conversa acabar)
    pulso() { if (F.shakeT > 0) F.shakeT--; if (F.flashT > 0) F.flashT--; },
    update() {
      F.pulso(); const L = F.list; let n = 0;
      for (let i = 0; i < L.length; i++) {
        const p = L[i]; if (p.wait > 0) { p.wait--; L[n++] = p; continue; }
        if (++p.t >= p.life) continue;
        p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx + (p.flut !== undefined ? Math.sin(p.t * 0.15 + p.flut) * 0.8 : 0); p.y += p.vy; if (p.z !== undefined) p.z += p.vz || 0;
        if (p.vr) p.rot += p.vr; if (p.vs) p.s += p.vs; L[n++] = p;
      }
      L.length = n;
    },
    _one(g, p, x, y, s) {
      const k = p.t / p.life, c = p.cols ? p.cols[Math.min(p.cols.length - 1, Math.floor(k * p.cols.length))] : p.c, bl = p.add ? 'add' : undefined, sz = p.size * s;
      switch (p.kind) {
        case 'dot': g.disc(x, y, Math.max(0.6, sz * (1 - k)), c, bl ? { blend: bl } : undefined); break;
        case 'smoke': g.disc(x, y, sz * (0.5 + k * 0.7), c, { alpha: 0.75 * (1 - k), dither: 1 - k * 0.8 }); break;
        case 'star': { const q = Math.max(1, Math.round(sz * Math.sin(Math.PI * Math.min(1, k + 0.12)))); g.line(x - q, y, x + q, y, c); g.line(x, y - q, x, y + q, c); if (q > 3) { g.rect(x - 1, y - 1, 3, 3, '#ffffff'); } break; }
        case 'ring': g.ring(x, y, sz * U.ease.outCubic(k), Math.max(1, 4 * s * (1 - k)), c, 1 - k * k); break;
        case 'streak': g.line(x, y, x - p.vx * 3 * s, y - p.vy * 3 * s, c, 1 - k * 0.6); break;
        case 'bmp': if (p.life - p.t > 8 || p.t & 1) g.sprEx(p.b, x, y, { s: p.s * s, rot: p.rot, flip: p.flip, tint: p.tint, alpha: p.alpha }); break;
        case 'text': if (p.life - p.t > 10 || p.t & 1) g.text(p.text, x, y, c, { align: 'center', outline: p.outline === undefined ? true : p.outline, scale: p.big || 1 }); break;
        default: { const q = Math.max(1, Math.round(sz * (k > 0.7 ? 0.6 : 1))); if (bl) g.rectBlend(x - q / 2, y - q / 2, q, q, c, 'add', 1 - k * 0.5); else g.rect(x - q / 2, y - q / 2, q, q, c); }
      }
    },
    // desenha tudo; camX/camY = canto da câmera
    draw(g, camX = 0, camY = 0) { for (const p of F.list) if (p.wait <= 0 && p.z === undefined) F._one(g, p, p.scr ? p.x : p.x - camX, p.scr ? p.y : p.y - camY, 1); },
    // fases 3D: proj(p) devolve { x, y, s (escala em px por unidade), d } ou null
    draw3(g, proj) { const L = F.list.filter(p => p.wait <= 0 && p.z !== undefined).map(p => [p, proj(p)]).filter(q => q[1]).sort((a, b) => b[1].d - a[1].d); for (const [p, q] of L) F._one(g, p, q.x, q.y, q.s); },
    // aplica tremida e clarão no quadro pronto (o HUD chama antes de desenhar, para ficar parado)
    post(g) {
      if (F._shook) return; F._shook = true;
      if (F.shakeT > 0 && F.shakeA > 0) {
        const k = F.shakeA * (F.shakeT / (F.shakeD || 1)), t = F.shakeT, dx = Math.round(Math.sin(t * 2.1) * k), dy = Math.round(Math.cos(t * 2.9) * k * 0.8), fb = g.fb;
        // a borda que sobra é espelhada (repetir a última linha deixava listras)
        if (dx || dy) { const a = Math.abs(dx), S = W - a; copia.set(fb); for (let y = 0; y < H; y++) { let q = y - dy; if (q < 0) q = -q; else if (q >= H) q = 2 * (H - 1) - q; const r = q * W, d = y * W; if (dx >= 0) { fb.set(copia.subarray(r, r + S), d + a); for (let x = 0; x < a; x++) fb[d + x] = copia[r + a - x]; } else { fb.set(copia.subarray(r + a, r + W), d); for (let x = 0; x < a; x++) fb[d + S + x] = copia[r + W - 2 - x]; } } }
      }
      if (F.flashT > 0) { const k = ((F.flashK * F.flashT) / F.flashD) * 256 | 0, fb = g.fb, q = 256 - k, c1 = Math.imul(F.flashC & 0xff00ff, k), c2 = Math.imul(F.flashC & 0xff00, k); if (k > 0) for (let i = 0, n = fb.length; i < n; i++) { const p = fb[i]; fb[i] = 0xff000000 | (((Math.imul(p & 0xff00ff, q) + c1) >>> 8) & 0xff00ff) | (((Math.imul(p & 0xff00, q) + c2) >>> 8) & 0xff00); } }
    },
  };

  /* ---------- roteiros ----------
     const s = KA.co(function* () { yield 60;  yield () => hero.onGround;  yield* outraFuncao();  KA.ui.say([...]); yield 1; });
     chame s.update() todo tick; s.done fica true no fim. yield número = espera N ticks; yield função = espera devolver true */
  KA.co = function (gen) {
    const it = typeof gen === 'function' ? gen() : gen; let wait = 0, until = null;
    const o = { done: false, update() {
      if (o.done) return true;
      if (wait > 0 && --wait > 0) return false;
      if (until) { if (!until()) return false; until = null; }
      const r = it.next(); if (r.done) { o.done = true; return true; }
      if (typeof r.value === 'number') wait = r.value; else if (typeof r.value === 'function') until = r.value; else if (r.value && r.value.update) { const q = r.value; until = () => q.update(); }
      return false;
    } };
    return o;
  };
  // anima um valor: yield* KA.tween(30, t => { x = t * 10; }, 'outCubic')
  KA.tween = function* (n, fn, ease = 'inOut') { const e = U.ease[ease] || U.ease.lin; for (let i = 1; i <= n; i++) { fn(e(i / n)); yield 1; } };
})(typeof window !== 'undefined' ? window : globalThis);
