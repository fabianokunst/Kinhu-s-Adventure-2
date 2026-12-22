'use strict';
/* =========================================================
   KA.cine: câmera de cinema para a abertura, as cenas entre
   as fases e o final (bairro 3D, quarto, legendas, barras).
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, PAL = KA.PAL, Bmp = KA.Bmp, A = KA.art, W = KA.W, H = KA.H, E = U.ease;

  // morros e cidade no horizonte (emendam na horizontal)
  const morros = (longe, perto) => () => { const b = new Bmp(1024, 60), l = [C.list(longe), C.list(perto)]; b.rect(0, 0, 1024, 60, (x, y) => { const a = 26 - U.fbm(x / 128, 3, 3, 5, 8) * 34, h = 44 - U.fbm(x / 64, 7, 4, 9, 16) * 26; return y > h ? D.pick(l[1], 0.95 - (y - h) / 22, x, y) : y > a ? D.pick(l[0], 0.95 - (y - a) / 26, x, y) : null; }); return b; };
  A.def('cine:morros', morros(['#3a2a6a', '#5a3a80', '#7a4a90'], ['#22304e', '#2e4a5e', '#3e6a6a', '#5a8a72'])); A.def('cine:morrosDia', morros(['#5a7ac0', '#7898dc', '#a0c0f0'], ['#2a6a4a', '#3e8a54', '#66b062', '#9ad478']));
  A.def('cine:predios', () => { const b = new Bmp(512, 90), r = U.rng(8); for (let k = 0; k < 2; k++) { let x = 0; while (x < 512) { const w = 12 + r.int(20), h = (k ? 14 : 26) + r.int(k ? 34 : 50), c = C.ramp(k ? '#4a5a92' : '#6a6aa8', 4, { dark: 0.2, light: 0.12 }), y = 90 - h; for (let j = y; j < 90; j++) for (let i = 0; i < w; i++) b.px[j * 512 + ((x + i) % 512)] = D.pick(c, 0.75 - i / w * 0.5, x + i, j); for (let j = y + 4; j < 86; j += 5) for (let i = 2; i < w - 3; i += 4) if (r() < 0.55) { const q = r() < 0.4 ? '#ffe49a' : C.mix(c[3], '#ffffff', 0.2), X = (x + i) % 511; b.px[j * 512 + X] = C.of(q); b.px[j * 512 + X + 1] = C.of(q); b.px[(j + 1) * 512 + X] = C.of(q); } if (r() < 0.3) for (let i = 1; i < 8; i++) b.px[(y - i) * 512 + ((x + (w >> 1)) % 512)] = c[1]; x += w + r.int(4); } } return b; });
  // nuvens (camada 512, emenda)
  const nuvem = (seed, cols, th, h) => () => { const b = new Bmp(512, h), c = C.list(cols); b.rect(0, 0, 512, h, (x, y) => { const n = U.fbm(x / 64, y / 18, 4, seed, 8) - Math.abs(y / h - 0.55) * 0.5, up = U.fbm(x / 64, (y - 5) / 18, 4, seed, 8) - Math.abs((y - 5) / h - 0.55) * 0.5; return n > th ? D.pick(c, 0.55 + (n - up) * 5, x, y) : n > th - 0.03 && D.chk(x, y) ? c[1] : null; }); return b; };
  A.def('cine:nuvens', nuvem(41, ['#b8889a', '#e8b0a0', '#ffd8b0', '#fff4d8'], 0.36, 64)); A.def('cine:nuvensDia', nuvem(17, ['#9ac0f0', '#c8e0ff', '#eef6ff', '#ffffff'], 0.35, 70)); A.def('cine:nuvensNoite', nuvem(41, ['#2a2050', '#46306a', '#6a4480', '#94588c'], 0.37, 60));

  const S = KA.cine = {
    CEU: { noite: ['#0a0a2a', '#1a1448', '#34226a', '#6a3a7e'], alba: ['#1e1a4a', '#4a2a72', '#9a3e80', '#e46a5e', '#ffae5a'], manha: ['#3a6ed8', '#86b8ff', '#ffe0b0', '#ffc080'], dia: ['#3a6ed8', '#5a92f0', '#a2c4ff', '#e4f4ff'], poente: ['#2a1a5a', '#7a2e7a', '#e05a5a', '#ff9a48', '#ffe08a'] },
    preload: () => A.preload(['bairro:mapa', 'cine:morros', 'cine:predios', 'cine:nuvens', 'cine:nuvensNoite', 'bairro:casa0', 'bairro:casa1', 'bairro:casa2', 'bairro:casa3', 'bairro:casaK', 'bairro:arvore', 'bairro:poste']),

    /* bairro em Mode 7 com casas e árvores em pé. cam = g.cam7(...)
       o = { ceu: [cores], neblina: cor, max: alcance, estrelas: 0..1, nuvens: nome, objs: [{x, y, b (Bmp) | fn(yaw) => Bmp, s, z}] } */
    bairro(g, cam, o = {}) {
      const hor = Math.round(cam.hor), fogC = C.of(o.neblina || '#b85a80'), far = o.max || 520, tx = -cam.ang * cam.f;
      g.gradV(0, Math.max(2, hor + 1), o.ceu || S.CEU.alba);
      if (o.estrelas) { const r = U.rng(9); for (let i = 0; i < 70; i++) { const x = U.mod(r() * 700 - tx, 700) - 100, y = r() * hor * 0.8, k = r(); g.px(x, y, k > 0.8 ? '#ffffff' : '#a8b0e8', o.estrelas * (0.4 + 0.6 * Math.abs(Math.sin(k * 40 + (o.t || 0) * 0.03)))); } }
      if (o.sol) { const x = W / 2 + o.sol[0] - tx, y = hor + o.sol[1]; g.disc(x, y, 46, '#ff9a48', { blend: 'add', alpha: 0.18 }); g.disc(x, y, 30, '#ffc060', { blend: 'add', alpha: 0.3 }); g.disc(x, y, 17, '#ffe890'); g.disc(x - 2, y - 2, 14, '#fff8c8'); }
      if (o.nuvens) for (const [n, k] of Array.isArray(o.nuvens) ? o.nuvens : [[o.nuvens, 1]]) if (k > 0.02) g.layer(A.get(n), tx + (o.t || 0) * 0.12, hor - 58, { alpha: 0.9 * k }); // nome, ou [[nome, força], ...] para fundir uma na outra
      const mo = A.get('cine:morros'); if (o.predios) g.layer(A.get('cine:predios'), tx * 1 + 60, hor - 66); g.layer(mo, tx, hor - 40, { h: 41 }); if (o.dia > 0.02) g.layer(A.get('cine:morrosDia'), tx, hor - 40, { h: 41, alpha: Math.min(1, o.dia) });
      g.mode7(A.get('bairro:mapa'), cam, { y0: hor, fog: { c: fogC, near: far * 0.32, far: far * 1.05, max: 0.92 } });
      const L = [], deg = cam.ang / U.DEG, wr = (v, c) => v + 1024 * Math.round((c - v) / 1024);
      for (const l of KA.bairro.lots) {
        const cx = wr(l.x + 27, cam.x), cy = wr(l.y + 27, cam.y), dx = cx - cam.x, dy = cy - cam.y; if (dx * dx + dy * dy > far * far) continue;
        if (l.kind === 'park' || l.kind === 'field') { if (l.kind === 'park') for (let k = 0; k < 2; k++) L.push([cx + ((l.seed * (k + 3)) % 40) - 20, cy + ((l.seed * (k + 7)) % 40) - 20, A.get('bairro:arvore')[(l.seed + k) % 3], 1.15]); continue; }
        const fr = A.get(l.kind === 'kinhu' ? 'bairro:casaK' : 'bairro:casa' + l.type), i = U.mod(Math.round((deg + l.rot * 90) / 22.5), 16); if (!(o.semK && l.kind === 'kinhu')) L.push([cx, cy + (l.kind === 'pool' ? 12 : 0), fr[i], 1]);
        L.push([cx + ((l.seed % 2) ? 20 : -20), cy + ((l.seed % 5) * 9 - 18), A.get('bairro:arvore')[l.seed % 7 === 0 ? 2 : l.seed % 2], 0.72]);
      }
      for (let k = 0; k < 4; k++) for (let i = 0; i < 1024; i += 64) { const x = wr(k * 256 - 7 + 1024, cam.x), y = wr(i, cam.y); if (Math.hypot(x - cam.x, y - cam.y) < far * 0.75) L.push([x, y, A.get('bairro:poste'), 1]); }
      for (const q of o.objs || []) L.push([wr(q.x, cam.x), wr(q.y, cam.y), q.b || q.fn(deg), q.s || 1, q.z || 0, q]);
      const V = []; for (const q of L) { const p = cam.project(q[0], q[1], q[4] || 0); if (p && p.d > 14 && p.d < far && p.x > -90 && p.x < W + 90) V.push([p, q]); }
      V.sort((a, b) => b[0].d - a[0].d); for (const [p, q] of V) { const k = U.clamp01((p.d - far * 0.32) / (far * 0.73)) * 0.92, f = p.d > far * 0.86 ? 1 - (p.d - far * 0.86) / (far * 0.14) : 1, near = p.d < 30 ? U.clamp01((p.d - 14) / 16) : 1; g.sprEx(q[2], p.x, p.y, { s: p.s * q[3], tint: k > 0.02 ? [fogC, k] : undefined, alpha: Math.min(f, near) < 1 ? Math.min(f, near) : undefined, rot: q[5] && q[5].rot }); }
    },

    /* quarto do Kinhu montado num Bmp de 480x270 (para passear e dar zoom com g.rotozoom)
       st = { kinhu: [anim, t, yaw, extra], dog: [anim, t], vermelho, t, semKinhu, luz } */
    quarto(st = {}) {
      const base = S._base || (S._base = (() => { const b = A.get('quarto:fundo').clone(); b.paste(A.get('quarto:vista'), 296 - 20, 30); const j = A.get('quarto:janela'), f = A.get('quarto:fundo'); for (let y = 0; y < 270; y++) for (let x = 0; x < 480; x++) if (x < 300 || x >= 396 || y < 34 || y >= 122) b.px[y * 480 + x] = f.px[y * 480 + x]; b.paste(j, 296, 30); b.paste(A.get('quarto:estante'), 40, 66); const put = (n, x, y) => { const q = A.get(n); b.paste(q, x - q.ox, y - q.oy); }; put('quarto:cama', 78, 232); put('quarto:planta', 462, 208);
        // luz da janela no chão
        for (let y = 190; y < 262; y++) for (let x = 0; x < 480; x++) { const u = x - 250 + (y - 190) * 0.9, k = (y - 190) / 72; if ((u > 0 && u < 40) || (u > 48 && u < 88)) b.px[y * 480 + x] = KA.gfx.addPx(b.px[y * 480 + x], C.of('#ffb060'), (90 * (1 - k * 0.6)) | 0); }
        put('quarto:bagunca', 168, 250); return b; })());
      const b = S._qb || (S._qb = new Bmp(480, 270)); b.px.set(base.px); b.opaque = true; const t = st.t || 0, put = (q, x, y) => b.paste(q, Math.round(x) - q.ox, Math.round(y) - q.oy);
      for (let i = 0; i < 14; i++) { const x = 250 + ((i * 53 + t * 0.12) % 130), y = 60 + ((i * 37 + Math.sin(t * 0.01 + i) * 20 + t * 0.08) % 130); if (((t >> 4) + i) % 5) b.set(x, y, '#ffe8b0'); } // pó dourado na luz
      if (!st.semCadeira) put(A.get('quarto:cadeira'), 222, 236 + (st.cy || 0));
      if (!st.semKinhu) { const k = st.kinhu || ['type', (t % 24) / 24, 62], a = S.ator(k[4] || 'pijama'); put(a.get(k[0], k[1], k[2], k[3]), 226 + (st.kx || 0), 212 + (st.ky || 0)); }
      put(A.get('quarto:mesa'), 356, 238); put(A.get('quarto:note')[st.vermelho ? 1 : 0], 312 + (st.nx || 0), 173 + (st.ny || 0)); const cup = KA.item.get('cafe', t).scale(1.4); if (!st.semCafe) put(cup, 372, 162); const d = st.dog || ['sleep', (t % 80) / 80]; put(KA.dog.get(d[0], d[1], d[2] === undefined ? -70 : d[2], { s: 2 }), 352 + (st.dx || 0), 243 + (st.dy || 0));
      return b;
    },
    ator: look => S['_a' + look] || (S['_a' + look] = KA.actor(KA.look[look], { s: 2.5, w: 132, h: 132, oy: 120 })),
    // enquadra o quarto: ponto (cx, cy) no centro com zoom z
    ver(g, b, cx, cy, z, ang = 0) { const mz = Math.max(W / b.w, H / b.h); z = Math.max(z, mz); if (!ang) { cx = U.clamp(cx, W / 2 / z, b.w - W / 2 / z); cy = U.clamp(cy, H / 2 / z, b.h - H / 2 / z); } g.rotozoom(b, { cx, cy, zoom: z, ang }); },

    // barras de cinema e legenda
    barras(g, k = 1) { const h = Math.round(20 * k); g.rect(0, 0, W, h, '#000000'); g.rect(0, H - h, W, h, '#000000'); },
    legenda(g, s, t, dur, y = H - 15, o = {}) { if (t < 0 || t > dur) return; g.text(s, W / 2, y, o.c || '#ffffff', Object.assign({ align: 'center', max: Math.floor(t * 0.7), alpha: t > dur - 16 ? (dur - t) / 16 : 1, outline: true }, o)); },
    // pisca "aperte" no canto para pular
    pular(g, t) { if (t > 90 && (t >> 5) & 1) g.text(KA.input.label('start') + ' = PULAR', W - 6, 6, '#c8d0e8', { align: 'right', outline: true }); },
  };

  /* tocador de tomadas: shots = [{ dur, start(), update(t), draw(g, t), in: ticks de fusão com a anterior }] */
  S.Filme = class {
    constructor(shots, fim) { this.shots = shots; this.fim = fim; this.i = -1; this.done = false; this._next(); }
    _next() { this.i++; this.t = 0; const s = this.shots[this.i]; if (!s) { this.done = true; this.i = this.shots.length - 1; this.t = this.shots[this.i].dur; this.fim(); return; } if (s.in && this.i > 0) { this.old = KA.gfx.snapshot(); } if (s.start) s.start(); }
    update() { if (this.done) return; const s = this.shots[this.i]; if (s.update) s.update(this.t); this.t++; if (this.t >= s.dur) this._next(); }
    draw(g) { const s = this.shots[this.i]; s.draw(g, this.t); if (s.in && this.t < s.in && this.old) { const k = 1 - this.t / s.in; g.sprEx(this.old, W / 2, H / 2, { alpha: k, s: 1 + (1 - k) * (s.zin || 0), _: 0 }); } }
  };
  KA.gfx.snapCenter = b => { b.ox = b.w >> 1; b.oy = b.h >> 1; return b; };
  const sn0 = KA.gfx.snapshot; S.foto = () => KA.gfx.snapCenter(sn0());
})(typeof window !== 'undefined' ? window : globalThis);
