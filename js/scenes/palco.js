'use strict';
/* =========================================================
   KA.Palco: teatrinho das cenas entre as fases e do final.
   Parede (640x150) + piso em Mode 7 + objetos e atores em
   sprites com escala por profundidade + câmera com zoom/giro.
   Coordenadas: x = 0..640 (na parede), y = linha da tela onde o
   pé encosta (150 = rodapé, 212 = bem na frente), z = altura.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, A = KA.art, W = KA.W, H = KA.H, E = U.ease;
  const CH = 150, HZ = 60, kk = y => (y - HZ) / (CH - HZ), esc = y => { const s = (y - HZ) / (194 - HZ); return Math.abs(s - 1) < 0.05 ? 1 : s; };
  const elenco = {};
  // ator em escala 2 (o mesmo sprite serve a todas as cenas)
  const ator = n => elenco[n] || (elenco[n] = KA.actor(/^colega\d/.test(n) ? KA.look.colega(+n.slice(6)) : /^zumbi\d/.test(n) ? KA.look.zumbi(+n.slice(5)) : KA.look[n], { s: 2, w: 132, h: 128, oy: 114 }));

  /* mochila do Kinhu; mochilaF = com a Farofa espiando */
  const V = KA.mat(['#1c4a6a', '#2a7a9a', '#50b0c8', '#a0e8f0']), DG = KA.mat(KA.PAL.dog, { dither: 0.6 }), DW = KA.mat(['#b89878', '#e0c8a8', '#f8ecd8', '#ffffff'], { dither: 0.5 }), EAR = KA.mat(['#4e2a14', '#7c481e', '#a86a30', '#cc9050']), NZ = KA.mat(['#120c10', '#2a2024', '#5a4a50'], { prio: 2, noLine: true });
  const bolsa = m => { m.part(); m.ball(0, 6.4, -8.4, [5.4, 6.2, 3.8], V); m.part(); m.ball(0, 4.2, -11.2, [3.6, 2.8, 1.8], V); };
  const mochila = { key: 'moch', pose: { fnTorso: bolsa } }, mochilaF = { key: 'mochF', pose: { fnTorso: m => { bolsa(m); m.push().tr(0, 14.6, -10.4).ry(28); m.part(); m.ball(0, 0, 0, [4.4, 4.1, 4.2], DG); m.limb(0, -1.2, 2.4, 0, -1.5, 5.6, 2.3, 1.8, DW, { id: m.pid }); m.ball(0, -0.4, 7.2, [1.3, 1.1, 1], NZ); m.part(); for (const s of [-1, 1]) m.ball(s * 1.9, 1, 3.6, [1, 1.2, 0.9], KA.human.M.pupil); for (const s of [-1, 1]) { m.part(); m.limb(s * 3.2, 3, -0.4, s * 5, -1, 0, 1.7, 1.2, EAR, { id: m.pid }); } m.pop(); } } };

  class Ator {
    constructor(p, nome, x, y, o = {}) { Object.assign(this, { p, nome, who: nome, x, y, z: 0, vz: 0, yaw: 62, anim: 'idle', t: p.L.length * 13, s: 1, sx: 1, sy: 1, rot: 0, extra: undefined, alvo: null, vis: true, al: 1, em: null, sombra: 17, dog: nome === 'farofa' }, o); }
    // anda até (x, y); devolve função "chegou?" para usar em yield
    vai(x, y, o = {}) { this.alvo = Object.assign({ x, y: y === undefined ? this.y : y, spd: 1.35, anim: 'walk', fim: 'idle' }, o); if (Math.abs(x - this.x) > 2) this.yaw = x > this.x ? 62 : -62; else if (y !== undefined && y < this.y - 4) this.yaw = 180; return () => !this.alvo; }
    pula(v = 4) { this.vz = v; this.z = Math.max(this.z, 0.01); return () => this.z <= 0; }
    emote(s, n = 56, c) { this.em = { s, t: 0, n, c }; return this; }
    tela() { return [W / 2 + (this.x - this.p.cx) * kk(this.y), this.y - this.z]; }
    update() {
      this.t++; const a = this.alvo; if (a) { const dx = a.x - this.x, dy = a.y - this.y, d = Math.hypot(dx, dy); this.anim = a.anim; if (d <= a.spd) { this.x = a.x; this.y = a.y; this.alvo = null; this.anim = a.fim; if (a.yaw !== undefined) this.yaw = a.yaw; } else { this.x += (dx / d) * a.spd; this.y += (dy / d) * a.spd; } if (a.passo !== false && this.t % (a.spd > 2.4 ? 11 : 20) === 0 && this.z <= 0) KA.audio.sfx('step', { vol: 0.25 }); }
      if (this.g !== 0 && (this.z > 0 || this.vz > 0)) { this.z += this.vz; this.vz -= this.g === undefined ? 0.3 : this.g; if (this.z <= 0) { this.z = 0; this.vz = 0; } }
      if (this.em && ++this.em.t > this.em.n) this.em = null; if (this.fn) this.fn(this);
    }
    fala() { const d = KA.ui.dlg; return !!(d && d.open >= 1 && !d.closing && d.n < d.len && d.L[d.i].who === this.who); }
    bmp() { const f = this.fala(); if (this.dog) return KA.dog.at(f ? 'bark' : this.anim, this.t, this.yaw, { s: 2, badge: this.badge }); let n = this.anim; if (f && n === 'idle') n = 'talk'; return ator(this.nome).at(n, this.t, this.yaw, this.extra); }
    draw(g) {
      if (!this.vis || this.al <= 0) return; const [x, y] = this.tela(), q = this.s * esc(this.y); if (x < -110 || x > W + 110) return;
      if (this.sombra && !this.atras) g.oval(x, this.y, this.sombra * q * (1 - Math.min(0.5, this.z / 120)), 4.5 * q, '#0a0a20', { alpha: 0.38 * this.al });
      const b = this.bmp(), sx = q * this.sx, sy = q * this.sy; if (sx === 1 && sy === 1 && !this.rot && this.al >= 1 && !this.mono && !this.tint) g.spr(b, Math.round(x), Math.round(y)); else g.sprEx(b, x, y, { sx, sy, rot: this.rot, alpha: this.al < 1 ? this.al : undefined, mono: this.mono, tint: this.tint });
      if (this.em) { const k = this.em, z = k.t < 16 ? E.outElastic(k.t / 16) : k.t > k.n - 8 ? (k.n - k.t) / 8 : 1, top = this.dog ? 62 : this.nome === 'catraca' ? 112 : 94; if (k.s === 'z') for (let i = 0; i < 3; i++) { const h = ((k.t * 0.7 + i * 26) % 78) / 78; g.text('z', x + 12 + h * 14, y - (top - 22) * q - h * 26, '#ffffff', { outline: true, alpha: 1 - h }); } else g.sprEx(KA.ui.big(k.s, { h: 22, th: 0.3, lw: 2, fill: k.c || ['#ffffff', '#ffe070', '#ff8130'] }), x + 2, y - top * q, { s: Math.max(0.02, z), rot: Math.sin(k.t * 0.3) * 0.06 }); }
    }
  }

  class Palco {
    constructor(o) { Object.assign(this, { cx: 320, zoom: 1, fx: W / 2, fy: H / 2, rot: 0, t: 0, L: [], mv: [], legenda: null, claro: 0 }, o); this.m7 = KA.gfx.cam7({ x: 0, y: 0, z: CH - HZ, ang: 0, hor: HZ, f: 230 }); }
    add(q) { this.L.push(q); return q; }
    ator(n, x, y, o) { return this.add(new Ator(this, n, x, y, o)); }
    // objeto parado: nome de arte ('obj:planta'), Bmp ou função (t) => Bmp
    obj(b, x, y, o = {}) { const q = Object.assign({ b, x, y, z: 0, s: 1, sx: 1, sy: 1, rot: 0, al: 1, vis: true, t: 0, sombra: 0 }, o); return this.add(q); }
    tira(q) { this.L = this.L.filter(a => a !== q); }
    // move a câmera (cx, zoom, fx, fy, rot...) em n ticks sem parar o roteiro
    move(para, n = 40, e = 'inOut') { const de = {}; for (const k in para) de[k] = this[k]; this.mv = this.mv.filter(m => !Object.keys(para).some(k => k in m.para)); this.mv.push({ de, para, n, t: 0, e: E[e] || E.inOut }); return () => !this.mv.length; }
    tela(x, y, z = 0) { return [W / 2 + (x - this.cx) * kk(y), y - z]; }
    update() { this.t++; for (const m of this.mv) { m.t++; const k = m.e(Math.min(1, m.t / m.n)); for (const q in m.para) this[q] = U.lerp(m.de[q], m.para[q], k); } this.mv = this.mv.filter(m => m.t < m.n); for (const q of this.L.slice()) if (q.update) q.update(); else { q.t++; if (q.fn) q.fn(q); } }
    draw(g) {
      const cx = this.cx = U.clamp(this.cx, W / 2, 640 - W / 2), ox = Math.round(W / 2 - cx); if (this.fundo) this.fundo(g, ox, this);
      for (const q of this.L) if (q.atras) this._um(g, q);
      g.spr(A.get('set:' + this.set), ox, 0); if (this.parede) this.parede(g, ox, this); this.m7.x = cx; g.mode7(A.get('piso:' + this.piso), this.m7, { y0: CH }); for (let i = 0; i < 6; i++) g.rect(0, CH + i, W, 1, '#0a0a20', 0.34 - i * 0.055);
      const L = this.L.filter(q => !q.atras).sort((a, b) => a.y - b.y); for (const q of L) this._um(g, q);
      KA.fx.draw(g); if (this.frente) this.frente(g, ox, this);
      if (this.zoom > 1.004 || this.rot) { const z = Math.max(1, this.zoom), b = g.snapshot(), hw = W / 2 / z, hh = H / 2 / z; g.rotozoom(b, { cx: this.rot ? this.fx : U.clamp(this.fx, hw, W - hw), cy: this.rot ? this.fy : U.clamp(this.fy, hh, H - hh), zoom: z, ang: this.rot }); }
      if (this.legenda) { const l = this.legenda, t = this.t - l.t0; if (t > 0 && t < 170) { const a = t > 150 ? (170 - t) / 20 : 1; g.text(l.h, 12, H - 32, '#ff6a50', { outline: true, alpha: a, max: t * 0.5 }); g.text(l.s, 12, H - 20, '#ffffff', { outline: true, alpha: a, max: (t - 12) * 0.7 }); } }
    }
    _um(g, q) {
      if (q instanceof Ator) { q.draw(g); return; } if (!q.vis || q.al <= 0) return; const b = typeof q.b === 'function' ? q.b(q.t, q) : typeof q.b === 'string' ? A.get(q.b) : q.b, [x, y] = this.tela(q.x, q.y, q.z), s = q.s * (q.fixo ? 1 : esc(q.y)); if (x < -b.w * s || x > W + b.w * s) return;
      if (q.sombra) g.oval(x, q.y, q.sombra * s, 5 * s, '#0a0a20', { alpha: 0.36 * q.al }); const sx = s * q.sx, sy = s * q.sy; if (sx === 1 && sy === 1 && !q.rot && q.al >= 1 && !q.flip) g.spr(b, Math.round(x), Math.round(y)); else g.sprEx(b, x, y, { sx, sy, rot: q.rot, flip: q.flip, alpha: q.al < 1 ? q.al : undefined });
    }
  }

  // fala com a cena viva: yield* KA.fala(['bia', 'feliz', 'Oi!', { sfx }], ...)
  const fala = function* (...l) { KA.ui.say(l.map(q => Object.assign({ who: q[0], emo: q[1], text: q[2], top: true }, q[3])), { live: true }); yield 1; yield () => !KA.ui.dlg; };
  // céu e cidade vistos pelas janelas
  const cidade = (ceu, o = {}) => (g, ox, p) => { g.gradV(0, 130, ceu); if (o.sol) { const x = 400 + ox * 0.3, y = o.sol; g.disc(x, y, 40, '#ff9a48', { blend: 'add', alpha: 0.2 }); g.disc(x, y, 24, '#ffc060', { blend: 'add', alpha: 0.3 }); g.disc(x, y, 14, '#fff0b0'); } g.layer(A.get(o.nuvens || 'cine:nuvens'), ox * 0.2 + p.t * 0.1, o.ny === undefined ? 14 : o.ny, { alpha: 0.85 }); const b = A.get('cine:predios'); g.layer(b, ox * 0.35, 44 + (o.py || 0), { alpha: 0.7 }); g.layer(b, ox * 0.5 + 170, 60 + (o.py || 0)); };

  KA.Palco = Palco; KA.fala = fala; KA.palco = { ator, Ator, mochila, mochilaF, cidade, CH, kk };
})(typeof window !== 'undefined' ? window : globalThis);
