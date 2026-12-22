'use strict';
/* =========================================================
   Interface: janelas, diálogos com retrato, rádio, faixas de
   letras gigantes, HUD, barra de chefe, avisos e menus.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, PAL = KA.PAL, Bmp = KA.Bmp, W = KA.W, H = KA.H, E = U.ease;
  const boxes = new Map(), bigs = new Map();
  const STY = {
    azul: { g: ['#2a4a9a', '#16306e', '#0a1c48'], b: ['#fff4d8', '#ffbf30', '#c4700e'] },
    papel: { g: ['#fffaf0', '#f8ecd0', '#ecd8b0'], b: ['#ffffff', '#c89858', '#7a4a20'] },
    escuro: { g: ['#2a2438', '#1c1828', '#120f1c'], b: ['#8a84a8', '#5c5674', '#38324c'] },
    verde: { g: ['#0c2e1c', '#06200f', '#041408'], b: ['#90f0a8', '#30b068', '#0a5a30'] },
    vermelho: { g: ['#7a1420', '#4e0c18', '#2a0610'], b: ['#ffd0a0', '#f05a50', '#8a1c28'] },
    branco: { g: ['#ffffff', '#f4f6ff', '#e2e8f4'], b: ['#ffffff', '#8aa0c8', '#4c5a80'] },
  };
  // texto grande com cache (use em títulos)
  const big = (s, o) => { const k = s + JSON.stringify(o || 0); let b = bigs.get(k); if (!b) { if (bigs.size > 140) bigs.clear(); b = KA.big(s, o); bigs.set(k, b); } return b; };

  const ui = KA.ui = {
    big, STY, dlg: null, radios: [], banners: [], toasts: [], seen: new Set(), auto: false, q: 0, heroi: null, barraQ: -99,
    get busy() { return !!(ui.dlg && !ui.dlg.live); },
    reset() { ui.dlg = null; ui.radios.length = 0; ui.banners.length = 0; ui.heroi = null; ui.barraQ = -99; },

    /* ---------- janela estilo RPG de SNES ---------- */
    boxBmp(w, h, style = 'azul') {
      w = Math.max(8, Math.round(w)); h = Math.max(8, Math.round(h)); const k = w + 'x' + h + style; let b = boxes.get(k); if (b) return b;
      const S = STY[style] || STY.azul, B = S.b.map(C.of); b = new Bmp(w, h);
      b.roundRect(0, 0, w, h, 4, PAL.out); b.roundRect(1, 1, w - 2, h - 2, 3, (x, y) => (y < h / 3 ? B[0] : y > (h * 2) / 3 ? B[2] : B[1])); b.roundRect(2, 2, w - 4, h - 4, 3, (x, y) => (y > h / 2 ? B[1] : B[1])); b.roundRect(3, 3, w - 6, h - 6, 2, PAL.out);
      const t = new Bmp(w - 8, h - 8); t.gradV(0, 0, w - 8, h - 8, S.g, { steps: 10 }); b.paste(t, 4, 4); for (const [x, y] of [[4, 4], [w - 5, 4], [4, h - 5], [w - 5, h - 5]]) b.set(x, y, PAL.out);
      if (boxes.size > 90) boxes.clear(); boxes.set(k, b); return b;
    },
    box(g, x, y, w, h, style, alpha) { const b = ui.boxBmp(w, h, style); if (alpha !== undefined && alpha < 1) g.sprEx(b, x, y, { alpha }); else g.spr(b, x, y); },
    // tecla/botão desenhado ("Z", "◄►")
    key(g, label, x, y, on) { const w = KA.font.width(label) + 8; g.rect(x, y + 1, w, 12, PAL.out); g.rect(x + 1, y, w - 2, 13, PAL.out); g.rect(x + 1, y + (on ? 2 : 1), w - 2, 10, on ? '#ffbf30' : '#e9effb'); g.rect(x + 1, y + (on ? 11 : 10), w - 2, 2, on ? '#c4700e' : '#8a92b0'); g.text(label, x + 4, y + (on ? 3 : 2), '#20141c', { shadow: null }); return w; },

    /* ---------- diálogo (pausa a cena) ----------
       KA.ui.say([ ['kinhu', 'susto', 'O quê?! *HOJE*?!'], { who:'bia', emo:'feliz', text:'Calma!', right:true, sfx:'dun', shake:4 } ], o)
       o = { done: fn, id: 'chave' (só aparece 1 vez por partida), top: true, live: true (cena continua rodando), auto: ticks (passa sozinho) }
       *asteriscos* destacam em dourado. \n quebra linha. Até 3 linhas por fala. */
    say(lines, o = {}) {
      if (o.id) { if (ui.seen.has(o.id)) { if (o.done) o.done(); return false; } ui.seen.add(o.id); }
      const L = lines.map(l => (Array.isArray(l) ? { who: l[0], emo: l[1], text: l[2] } : l));
      ui.dlg = { L, i: 0, n: 0, t: 0, open: 0, live: !!o.live, done: o.done, top: !!o.top, auto: o.auto, skip: 0, lt: 0 }; ui._line(); return true;
    },
    _line() { const d = ui.dlg, l = d.L[d.i]; d.n = 0; d.lt = 0; d.wr = KA.font.wrap(l.text, l.who ? 268 : 326); d.len = d.wr.join('').replace(/\*/g, '').length; if (l.sfx) KA.audio.sfx(l.sfx); if (l.shake) KA.fx.shake(l.shake, 24); if (l.music) KA.audio.play(l.music); if (l.fn) l.fn(); },
    _updDlg() {
      const d = ui.dlg, I = KA.input, l = d.L[d.i]; d.t++; if (d.open < 1) { d.open = Math.min(1, d.open + 0.14); return; } if (d.closing) { d.closing -= 0.18; if (d.closing <= 0) { ui.dlg = null; I.clear(); if (d.done) d.done(); } return; }
      d.lt++; const fast = I.down('a') || I.down('b'), c = KA.cast[l.who] || {}, was = d.n;
      if (d.n < d.len) { d.n = Math.min(d.len, d.n + (fast ? 2.4 : l.spd || 0.75)); if (Math.floor(d.n) !== Math.floor(was) && Math.floor(d.n) % 3 === 1) KA.audio.sfx('type', { rate: c.voz || 1, vol: 0.5 }); }
      const next = I.pressed('a') || I.pressed('confirm') || (d.auto && d.lt > d.auto + d.len * 1.4) || (ui.auto && d.lt > 6);
      d.skip = I.down('start') ? d.skip + 1 : 0;
      if (d.skip > 26) { d.closing = 1; return; }
      if (next) { if (d.n < d.len && !ui.auto) d.n = d.len; else if (d.i + 1 < d.L.length) { d.i++; KA.audio.sfx('move', { vol: 0.5 }); ui._line(); } else { d.closing = 1; KA.audio.sfx('move', { vol: 0.5 }); } }
    },
    _drawDlg(g) {
      const d = ui.dlg, l = d.L[d.i], k = d.closing ? d.closing : E.outBack(d.open), h = 62, w = 356, x = 14, y = d.top || l.top ? 10 : H - h - 8, hh = Math.max(8, Math.round(h * k)); ui.box(g, x, y + (h - hh) / 2, w, hh, l.style || (l.who === 'catraca' ? 'vermelho' : l.who === 'sistema' ? 'verde' : 'azul')); if (k < 0.95) return;
      const c = KA.cast[l.who], right = l.right !== undefined ? l.right : l.who !== 'kinhu' && l.who !== 'farofa'; let tx = x + 14;
      if (c) { const talk = d.n < d.len && (d.lt >> 2) & 1 ? 1 : 0, p = KA.portrait(l.who, l.emo || 'normal', talk), px = right ? x + w - 55 : x + 7, bob = d.lt < 8 ? Math.round((1 - E.outBack(d.lt / 8)) * 10) : 0; g.rect(px - 1, y + 6, 50, 50, PAL.out); g.clip(px, y + 7, 48, 48); g.spr(p, px, y + 7 + bob); g.clip(); tx = right ? x + 12 : x + 63; const nw = KA.font.width(c.name) + 10; g.rect(tx - 2, y - 4, nw, 12, PAL.out); g.rect(tx - 1, y - 3, nw - 2, 10, l.who === 'catraca' ? '#c01c2c' : '#ffbf30'); g.text(c.name, tx + 3, y - 2, l.who === 'catraca' ? '#ffffff' : '#20141c', { shadow: null }); }
      const ty = y + (d.wr.length > 2 ? 13 : 17); let n = Math.floor(d.n); d.wr.forEach((s, i) => { const len = [...s].filter(q => q !== '*').length; if (n > 0) g.text(s, tx, ty + i * 14, '#ffffff', { max: n }); n -= len; });
      if (d.n >= d.len && (d.t >> 4) & 1) g.text('▼', c && right ? x + w - 66 : x + w - 14, y + h - 14, PAL.gold);
      if (d.skip > 0) g.text('PULAR...', x + w - 56, d.top ? y + h + 3 : y - 10, '#ffffff');
    },

    /* ---------- rádio/chat: fala sem parar o jogo ----------
       KA.ui.radio('bia', 'Cuidado com o *drone*!', { emo, t: ticks, id }) */
    radio(who, text, o = {}) { if (o.id) { if (ui.seen.has(o.id)) return; ui.seen.add(o.id); } ui.radios.push({ who, emo: o.emo || 'normal', wr: KA.font.wrap(text, 176), t: 0, n: 0, len: text.length, dur: o.t || 80 + text.length * 3.4, y: o.y }); },
    /* a caixa do rádio não tapa o Kinhu: KA.Hero avisa sozinho onde ele está na tela; quem desenha o Kinhu de outro
       jeito pode avisar com KA.ui.heroi = { x, y, q: KA.ui.q } (x, y = pés, a cada quadro). Tapou, ela troca de lado */
    _desviaRadio(r) { r.h = Math.max(38, 16 + r.wr.length * 11); const p = ui.heroi, a = r.y === undefined ? 34 : r.y, b = a > H / 2 ? 34 : H - r.h - (ui.barraVisivel ? 32 : ui.toasts.length ? 28 : 8), tapa = y => p && ui.q - p.q < 4 && p.x + 13 > W - 230 && p.y > y && p.y - 42 < y + r.h; if (r.outro === undefined) { r.outro = !!tapa(a) && !tapa(b); r.yy = r.outro ? b : a; r.tapou = 0; return; } r.tapou = tapa(r.outro ? b : a) && !tapa(r.outro ? a : b) ? r.tapou + 1 : 0; if (r.tapou > 8) { r.outro = !r.outro; r.tapou = 0; } const em = r.outro ? b : a; r.yy = Math.abs(em - r.yy) < 1 ? em : r.yy + (em - r.yy) * 0.22; },
    get barraVisivel() { return ui.q - ui.barraQ < 4; },
    _updRadio() { const r = ui.radios[0]; if (!r) return; if (r.t === 0) KA.audio.sfx('radio', { vol: 0.6 }); ui._desviaRadio(r); r.t++; if (r.t > 10 && r.n < r.len) { r.n += 0.9; if (Math.floor(r.n) % 4 === 0) KA.audio.sfx('type', { rate: (KA.cast[r.who] || {}).voz || 1, vol: 0.25 }); } if (r.t > r.dur) ui.radios.shift(); },
    _drawRadio(g) { const r = ui.radios[0]; if (!r) return; const k = r.t < 12 ? E.outBack(r.t / 12) : r.t > r.dur - 10 ? (r.dur - r.t) / 10 : 1, w = 224, h = Math.max(38, 16 + r.wr.length * 11), x = Math.round(W - (w + 6) * k), y = Math.round(r.yy === undefined ? (r.y === undefined ? 34 : r.y) : r.yy); ui.box(g, x, y, w, h, r.who === 'catraca' ? 'vermelho' : 'azul'); const p = KA.portrait(r.who, r.emo, r.n < r.len && (r.t >> 2) & 1 ? 1 : 0, 28); g.rect(x + 5, y + 5, 30, 30, PAL.out); g.spr(p, x + 6, y + 6); let n = Math.floor(r.n); r.wr.forEach((s, i) => { if (n > 0) g.text(s, x + 40, y + 8 + i * 11, '#ffffff', { max: n }); n -= s.length; }); },

    /* ---------- faixa: letras gigantes com escala/rotação ----------
       KA.ui.banner('CHEFE!', { kind: 'zoom'|'slam'|'slide'|'spin', sub, t, y, h, fill:[cores], sfx }) */
    banner(text, o = {}) { ui.banners.push({ text, sub: o.sub, kind: o.kind || 'zoom', t: 0, dur: o.t || 90, y: o.y === undefined ? H * 0.42 : o.y, b: big(text, Object.assign({ h: o.h || 30, th: 0.25, lw: 2, ext: ['#8a2a12', '#5a1a0c'], wob: 0.4 }, o.fill ? { fill: o.fill } : {})) }); if (o.sfx !== null) KA.audio.sfx(o.sfx || 'whoosh'); },
    _updBan() { for (const b of ui.banners) { b.t++; if (b.kind === 'slam' && b.t === 9) { KA.fx.shake(5, 14); KA.audio.sfx('impact'); } } ui.banners = ui.banners.filter(b => b.t < b.dur); },
    _drawBan(g) {
      for (const b of ui.banners) {
        const i = U.clamp01(b.t / 18), o = U.clamp01((b.dur - b.t) / 12); let s = 1, rot = 0, x = W / 2, y = b.y; const fit = Math.min(1, (W - 12) / b.b.w);
        if (b.kind === 'zoom') { s = U.lerp(5, 1, E.outCubic(i)); rot = (1 - E.outCubic(i)) * -0.9; } else if (b.kind === 'slam') { const q = U.clamp01(b.t / 9); s = U.lerp(7, 1, q * q); } else if (b.kind === 'slide') x = U.lerp(W + b.b.w, W / 2, E.outBack(i)); else if (b.kind === 'spin') { s = Math.max(0.02, E.outBack(i)); rot = (1 - E.outCubic(i)) * U.TAU * 2; }
        if (o < 1) { if (b.kind === 'slide') x = U.lerp(-b.b.w, W / 2, E.outCubic(o)); else { s *= 1 + (1 - o) * 0.6; } }
        g.sprEx(b.b, x, y, { sx: s * fit, sy: s * fit * (o < 1 && b.kind !== 'slide' ? o : 1), rot }); if (b.sub && b.t > 16 && o >= 1) g.text(b.sub, W / 2, y + (b.b.h * fit) / 2 + 4, '#ffffff', { align: 'center', outline: true, max: (b.t - 16) * 2 });
      }
    },
    // aviso pequeno no rodapé
    toast(s, o = {}) { ui.toasts.push({ s, t: 0, dur: o.t || 110, icon: o.icon }); if (ui.toasts.length > 3) ui.toasts.shift(); },
    _drawToast(g) { ui.toasts.forEach((q, i) => { const k = q.t < 8 ? q.t / 8 : q.t > q.dur - 8 ? (q.dur - q.t) / 8 : 1, w = KA.font.width(q.s) + (q.icon ? 30 : 16), barra = ui.barraVisivel, r = ui.radios[0], x = Math.round((W - w) / 2 + (barra ? (1 - k) * W : 0)), y = barra ? 36 + (r && r.yy < H / 2 ? r.h + 4 : 0) + i * 20 : Math.round(H - 22 * k) - i * 20; ui.box(g, x, y, w, 18, 'escuro'); if (q.icon) g.spr(KA.icon(q.icon), x + 7, y + 4); g.text(q.s, x + (q.icon ? 22 : 8), y + 5, '#ffffff'); }); }, // com barra de chefe embaixo, o aviso vai para cima

    /* ---------- HUD padrão ----------
       KA.ui.hud(g, { clock: '09:20' | false, hearts: false, vales: false, score: false, stress: true (medidor do GRITO),
          figs: false, weapon: { icon: Bmp, n: 12, max: 20 }, bar: { label, v, max, c }, boss: { name, hp, max } }) */
    hud(g, o = {}) {
      KA.fx.post(g); const ox = g.ox, oy = g.oy; g.origin(0, 0); const G = KA.game, r = G.run || { lives: 0, coins: 0, score: 0 }; ui._ht = (ui._ht || 0) + 1;
      let y = 6; const T = { outline: true };
      if (o.hearts !== false) { g.spr(KA.icon('vida'), 5, 4); g.text('×' + Math.max(0, r.lives), 25, 9, '#ffffff', T); for (let i = 0; i < G.maxHp; i++) { const b = KA.icon(G.hp >= i + 1 ? 'coracao' : G.hp >= i + 0.5 ? 'meio' : 'vazio'), low = G.hp <= 1 && i === 0 && (ui._ht >> 3) & 1; g.spr(b, 46 + i * 13, 7 - (low ? 1 : 0) - (G.hpFlash > 0 && i === Math.floor(G.hp) ? (G.hpFlash >> 1) & 3 : 0)); } y = 24; }
      if (o.stress) { const k = U.clamp01(G.stress / 100), full = k >= 1, w = 52; g.rect(5, y, w + 4, 8, PAL.out); g.rect(6, y + 1, w + 2, 6, '#4a4460'); for (let i = 0; i < Math.round(w * k); i++) g.rect(7 + i, y + 2, 1, 4, full && (ui._ht >> 2) & 1 ? '#ffffff' : C.mix(C.mix('#48c058', '#ffd040', Math.min(1, (i / w) * 2)), '#e23040', U.clamp01((i / w) * 2 - 1))); g.text(full ? KA.input.label('c') + ' = GRITO!' : 'ESTRESSE', w + 13, y + 1, full ? ((ui._ht >> 3) & 1 ? '#ffffff' : '#ffbf30') : '#c8ccd8', T); y += 13; }
      if (o.bar) { const b = o.bar, k = U.clamp01(b.v / b.max), w = b.w || 52; g.rect(5, y, w + 4, 8, PAL.out); g.rect(6, y + 1, w + 2, 6, '#4a4460'); g.rect(7, y + 2, Math.round(w * k), 4, b.c || '#3a8aee'); if (b.label) g.text(b.label, w + 13, y + 1, '#ffffff', T); y += 13; }
      if (o.weapon) { g.spr(o.weapon.icon, 6 + (o.weapon.icon.ox || 0), y + (o.weapon.icon.oy || 0)); g.text(o.weapon.n === undefined ? '' : '×' + o.weapon.n, 10 + o.weapon.icon.w, y + 4, '#ffffff', T); }
      if (o.vales !== false) { g.spr(KA.icon('vale'), W - 47, 4); g.text('×' + String(r.coins).padStart(2, '0'), W - 6, 8, '#ffffff', Object.assign({ align: 'right' }, T)); }
      if (o.score !== false) g.text(String(r.score).padStart(7, '0'), W - 6, 21, '#ffe49a', Object.assign({ align: 'right' }, T));
      if (o.figs !== false) { const m = (KA.save.data && KA.save.data.stickers[r.phase]) || 0; for (let i = 0; i < 3; i++) g.spr(KA.icon(m & (1 << i) ? 'fig' : 'figOff'), W - 76 + i * 9, 7); }
      if (o.clock !== false) { const s = o.clock || G.clock(), w = Math.max(46, KA.font.width(s) + 14) & ~1; g.rect(W / 2 - w / 2, 4, w, 14, PAL.out); g.rect(W / 2 - w / 2 + 1, 5, w - 2, 12, '#3a0c14'); g.text((ui._ht >> 5) & 1 ? s : s.replace(':', ' '), W / 2 - KA.font.width(s) / 2, 7, o.clockC || '#ff6a50', { shadow: null }); }
      if (o.boss) ui.bossBar(g, o.boss); g.origin(ox, oy);
    },
    // b.y (opcional) = altura da barra; o padrão é o rodapé
    bossBar(g, b) { ui.barraQ = ui.q; const w = 200, x = (W - w) / 2, y = b.y === undefined ? H - 16 : b.y; ui._bk = ui._bk === undefined || ui._bn !== b.name ? 0 : ui._bk; ui._bn = b.name; const k = U.clamp01(b.hp / b.max); ui._bk = ui._bk < k ? Math.min(k, ui._bk + 0.012) : U.approach(ui._bk, k, 0.006); g.text(b.name, W / 2, y - 10, '#ffffff', { align: 'center', outline: true }); g.rect(x - 2, y - 1, w + 4, 9, PAL.out); g.rect(x - 1, y, w + 2, 7, '#5c5674'); g.rect(x, y + 1, w, 5, '#2a0610'); g.rect(x, y + 1, Math.round(w * ui._bk), 5, '#ffd0a0'); const q = Math.round(w * Math.min(k, ui._bk)); g.rect(x, y + 1, q, 5, '#e23040'); g.rect(x, y + 1, q, 2, '#ff8a70'); for (let i = 1; i < b.max && b.max <= 24; i++) g.rect(x + Math.round((w * i) / b.max), y + 1, 1, 5, '#2a0610'); },

    /* ---------- menu de lista ----------
       new KA.ui.Menu([{ label, val: () => 'texto', ok: fn, left: fn, right: fn, off: () => bool }], { back: fn, w, style }) */
    Menu: class {
      constructor(items, o = {}) { this.items = items; this.o = o; this.sel = o.sel || 0; this.t = 0; if (this._off(this.sel)) this._mv(1, true); }
      _off(i) { const q = this.items[i]; return !q || (q.off && q.off()); }
      _mv(d, q) { const n = this.items.length; for (let i = 0; i < n; i++) { this.sel = U.mod(this.sel + d, n); if (!this._off(this.sel)) break; } if (!q) KA.audio.sfx('move'); this.t = 0; }
      update() {
        const I = KA.input, it = this.items[this.sel]; this.t++; const rep = a => I.pressed(a) || (I.held[a] > 22 && I.held[a] % 6 === 0);
        if (rep('up')) this._mv(-1); else if (rep('down')) this._mv(1); else if (it && rep('left') && it.left) { it.left(); KA.audio.sfx('move'); } else if (it && rep('right') && it.right) { it.right(); KA.audio.sfx('move'); }
        else if (I.pressed('confirm') || I.pressed('a')) { if (it && it.ok) { KA.audio.sfx('ok'); it.ok(it); } else if (it && it.right) { it.right(); KA.audio.sfx('move'); } } else if (I.pressed('back') || I.pressed('b')) { if (this.o.back) { KA.audio.sfx('back'); this.o.back(); } }
      }
      get w() { return this.o.w || Math.max(...this.items.map(q => KA.font.width(q.label) + (q.val ? 74 : 0))) + 44; } get h() { return this.items.length * (this.o.lh || 15) + 15; }
      draw(g, x, y) {
        const w = this.w, h = this.h, lh = this.o.lh || 15; if (this.o.style !== null) ui.box(g, x, y, w, h, this.o.style || 'azul');
        this.items.forEach((q, i) => { const yy = y + 9 + i * lh, on = i === this.sel, off = this._off(i); if (on) { g.rect(x + 5, yy - 3, w - 10, lh - 1, '#ffbf30', 0.22 + 0.1 * Math.sin(this.t * 0.12)); const b = KA.icon('chinelo'); g.sprEx(b, x + 9 + Math.round(Math.sin(this.t * 0.14) * 1.5), yy - 3, { s: 0.8 }); } g.text(q.label, x + 28, yy, off ? '#6a7090' : on ? '#ffe070' : '#ffffff'); if (q.val) { const v = q.val(); g.text(on && (q.left || q.right) ? '◄ ' + v + ' ►' : v, x + w - 14, yy, off ? '#6a7090' : on ? '#ffe070' : '#c8d8ff', { align: 'right' }); } });
      }
    },

    update() { ui.q++; if (ui.dlg) ui._updDlg(); if (!ui.busy) { ui._updRadio(); } ui._updBan(); for (const q of ui.toasts) q.t++; ui.toasts = ui.toasts.filter(q => q.t < q.dur); },
    draw(g) { ui._drawBan(g); if (ui.radios.length && !ui.busy) ui._drawRadio(g); if (ui.dlg) ui._drawDlg(g); ui._drawToast(g); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
