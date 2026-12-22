'use strict';
/* =========================================================
   Bmp: imagem em memória (sprite, tile, fundo) + ferramentas
   de pintura em pixel art. Pixel 0 = transparente.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D;

  class Bmp {
    constructor(w, h, ox = 0, oy = 0) {
      this.w = w | 0; this.h = h | 0;
      this.px = new Uint32Array(this.w * this.h);
      this.ox = ox; this.oy = oy;             // âncora (ponto que cai em x,y ao desenhar)
    }
    /* ---------- criação ---------- */
    // a partir de linhas de texto: cada letra é uma cor da paleta ('.' = vazio)
    static rows(rows, pal) {
      const h = rows.length, w = Math.max(...rows.map(r => r.length)), b = new Bmp(w, h);
      const p = {}; for (const k in pal) p[k] = C.of(pal[k]);
      rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = p[r[x]]; if (c) b.px[y * w + x] = c; } });
      return b;
    }
    anchor(ox, oy) { this.ox = ox; this.oy = oy; return this; }
    // âncora no meio da base (pés)
    feet() { this.ox = this.w >> 1; this.oy = this.h; return this; }
    center() { this.ox = this.w >> 1; this.oy = this.h >> 1; return this; }
    clone() { const b = new Bmp(this.w, this.h, this.ox, this.oy); b.px.set(this.px); return b; }

    /* ---------- pixels ---------- */
    get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.px[y * this.w + x]; }
    set(x, y, c) {
      x = Math.floor(x); y = Math.floor(y);
      if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = typeof c === 'number' ? c : C.of(c);
      return this;
    }
    _c(c) { return typeof c === 'function' ? c : (v => () => v)(C.of(c)); }

    /* ---------- formas (cor pode ser '#hex', inteiro ou função (x,y)=>cor) ---------- */
    fill(c) { return this.rect(0, 0, this.w, this.h, c); }
    rect(x, y, w, h, c) {
      x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
      const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(this.w, x + w), y1 = Math.min(this.h, y + h);
      if (typeof c === 'function') {
        for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const v = c(i, j); if (v !== null && v !== undefined) this.px[j * this.w + i] = C.of(v); }
      } else { const v = C.of(c); for (let j = y0; j < y1; j++) this.px.fill(v, j * this.w + x0, j * this.w + Math.max(x0, x1)); }
      return this;
    }
    // moldura de 1px
    frame(x, y, w, h, c) { this.rect(x, y, w, 1, c); this.rect(x, y + h - 1, w, 1, c); this.rect(x, y, 1, h, c); this.rect(x + w - 1, y, 1, h, c); return this; }
    // caixa com relevo: ramp escura→clara
    bevel(x, y, w, h, ramp, o = {}) {
      const n = ramp.length, base = o.base === undefined ? Math.floor((n - 1) / 2) : o.base;
      this.rect(x, y, w, h, ramp[base]);
      this.rect(x, y, w, 1, ramp[Math.min(n - 1, base + 2)]); this.rect(x, y, 1, h, ramp[Math.min(n - 1, base + 1)]);
      this.rect(x, y + h - 1, w, 1, ramp[Math.max(0, base - 2)]); this.rect(x + w - 1, y, 1, h, ramp[Math.max(0, base - 1)]);
      return this;
    }
    roundRect(x, y, w, h, r, c) {
      const f = this._c(c);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const dx = Math.max(r - i - 0.5, i + 0.5 - (w - r), 0), dy = Math.max(r - j - 0.5, j + 0.5 - (h - r), 0);
        if (dx * dx + dy * dy <= r * r) this.set(x + i, y + j, f(x + i, y + j));
      }
      return this;
    }
    line(x0, y0, x1, y1, c, th = 1) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, v = C.of(c);
      let err = dx + dy;
      for (;;) {
        if (th <= 1) this.set(x0, y0, v); else this.rect(x0 - (th >> 1), y0 - (th >> 1), th, th, v);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
      return this;
    }
    // elipse; col pode ser função (nx, ny, x, y) com nx,ny de -1 a 1
    ellipse(cx, cy, rx, ry, col) {
      const fn = typeof col === 'function' ? col : null, v = fn ? 0 : C.of(col);
      for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) { const c = fn ? fn(nx, ny, x, y) : v; if (c) this.set(x, y, c); }
      }
      return this;
    }
    // esfera/elipse sombreada com luz do alto à esquerda (rampa escura→clara)
    ball(cx, cy, rx, ry, ramp, o = {}) {
      const lx = o.lx === undefined ? -0.5 : o.lx, ly = o.ly === undefined ? -0.7 : o.ly, amb = o.amb === undefined ? 0.36 : o.amb, dz = o.dither === undefined ? 0.7 : o.dither;
      const lz = Math.sqrt(Math.max(0, 1 - lx * lx - ly * ly));
      return this.ellipse(cx, cy, rx, ry, (nx, ny, x, y) => {
        const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        return D.pick(ramp, amb + (nx * lx + ny * ly + nz * lz) * (1 - amb), x, y, dz);
      });
    }
    ring(cx, cy, r, th, c) {
      const v = C.of(c);
      for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d <= r && d > r - th) this.set(x, y, v);
      }
      return this;
    }
    poly(pts, col) {
      let minY = Infinity, maxY = -Infinity;
      for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
      const f = this._c(col);
      for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(this.h - 1, Math.ceil(maxY)); y++) {
        const yy = y + 0.5, xs = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
        xs.sort((p, q) => p - q);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.round(xs[k])); x < Math.min(this.w, Math.round(xs[k + 1])); x++) { const c = f(x, y); if (c) this.set(x, y, c); }
      }
      return this;
    }
    // degradê vertical com pontilhado. stops: [[0,'#cor'],[0.5,'#cor'],[1,'#cor']] ou lista de cores
    gradV(x, y, w, h, stops, o = {}) {
      const st = typeof stops[0] === 'object' && stops[0].length === 2 ? stops.map(s => [s[0], C.of(s[1])]) : stops.map((c, i) => [i / (stops.length - 1), C.of(c)]);
      const steps = o.steps || 0, dith = o.dither === undefined ? 1 : o.dither;
      const at = t => { let i = 0; while (i < st.length - 2 && t > st[i + 1][0]) i++; return C.mix(st[i][1], st[i + 1][1], (t - st[i][0]) / (st[i + 1][0] - st[i][0])); };
      const N = steps || Math.max(2, st.length * 4);
      const pal = []; for (let i = 0; i <= N; i++) pal.push(at(i / N));
      return this.rect(x, y, w, h, (i, j) => {
        const f = ((j - y + 0.5) / h) * N, k = Math.floor(f), fr = f - k;
        return pal[U.clamp(dith && D.on(i, j, fr) ? k + 1 : k, 0, N)];
      });
    }
    // aplica fn(x, y, corAtual) => novaCor (só em pixels não vazios, a menos que o.all)
    paint(fn, o = {}) {
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x, c = this.px[i];
        if (!c && !o.all) continue;
        const v = fn(x, y, c);
        if (v !== undefined && v !== null) this.px[i] = C.of(v);
      }
      return this;
    }
    // salpica n pontos aleatórios das cores dadas (só sobre pixels cheios)
    speckle(n, cols, seed = 1, o = {}) {
      const r = U.rng(seed), cs = cols.map(C.of), x0 = o.x || 0, y0 = o.y || 0, w = o.w || this.w, h = o.h || this.h;
      for (let i = 0; i < n; i++) { const x = x0 + r.int(w), y = y0 + r.int(h); if (this.get(x, y) || o.all) this.set(x, y, cs[r.int(cs.length)]); }
      return this;
    }

    /* ---------- acabamento ---------- */
    // contorno externo de 1px. 'auto' usa um tom escuro da cor vizinha (contorno colorido do SNES)
    outline(c = KA.PAL.out, o = {}) {
      const src = this.px.slice(), w = this.w, h = this.h, auto = c === 'auto', v = auto ? 0 : C.of(c), k = o.k === undefined ? 0.72 : o.k;
      const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[y * w + x]);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (src[y * w + x]) continue;
        const n = at(x, y - 1) || at(x, y + 1) || at(x - 1, y) || at(x + 1, y) || (o.diag ? at(x - 1, y - 1) || at(x + 1, y - 1) || at(x - 1, y + 1) || at(x + 1, y + 1) : 0);
        if (n) this.px[y * w + x] = auto ? C.mix(n, KA.PAL.out, k) : v;
      }
      return this;
    }
    // aumenta a área em p pixels de cada lado (para caber contorno)
    pad(p) { const b = new Bmp(this.w + p * 2, this.h + p * 2, this.ox + p, this.oy + p); b.paste(this, p, p); return b; }
    // cola outra imagem (respeita transparência)
    paste(src, x = 0, y = 0, o = {}) {
      x = Math.round(x); y = Math.round(y);
      for (let j = 0; j < src.h; j++) {
        const ty = y + j; if (ty < 0 || ty >= this.h) continue;
        for (let i = 0; i < src.w; i++) {
          const tx = x + i; if (tx < 0 || tx >= this.w) continue;
          const c = src.px[j * src.w + (o.flip ? src.w - 1 - i : i)];
          if (!c) continue;
          if (o.under && this.px[ty * this.w + tx]) continue;
          this.px[ty * this.w + tx] = o.alpha !== undefined && this.px[ty * this.w + tx] ? C.mix(this.px[ty * this.w + tx], c, o.alpha) : c;
        }
      }
      return this;
    }
    flipX() { const b = new Bmp(this.w, this.h, this.w - this.ox, this.oy); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) b.px[y * this.w + x] = this.px[y * this.w + this.w - 1 - x]; return b; }
    flipY() { const b = new Bmp(this.w, this.h, this.ox, this.h - this.oy); for (let y = 0; y < this.h; y++) b.px.set(this.px.subarray((this.h - 1 - y) * this.w, (this.h - y) * this.w), y * this.w); return b; }
    rot90() { const b = new Bmp(this.h, this.w); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) b.px[x * b.w + (this.h - 1 - y)] = this.px[y * this.w + x]; return b; }
    crop(x, y, w, h) { const b = new Bmp(w, h, this.ox - x, this.oy - y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) b.px[j * w + i] = this.get(x + i, y + j); return b; }
    // recorta as bordas vazias mantendo a âncora
    trim() {
      let x0 = this.w, y0 = this.h, x1 = -1, y1 = -1;
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.px[y * this.w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      return x1 < 0 ? new Bmp(1, 1) : this.crop(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    }
    // escala por vizinho mais próximo (pixels grandes)
    scale(sx, sy = sx) {
      const w = Math.max(1, Math.round(this.w * sx)), h = Math.max(1, Math.round(this.h * sy)), b = new Bmp(w, h, Math.round(this.ox * sx), Math.round(this.oy * sy));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) b.px[y * w + x] = this.px[Math.min(this.h - 1, Math.floor((y + 0.5) / sy)) * this.w + Math.min(this.w - 1, Math.floor((x + 0.5) / sx))];
      return b;
    }
    // troca de paleta: mapa {'#de':'#para'} ou função (cor)=>cor
    swap(map) {
      const b = this.clone();
      if (typeof map === 'function') { for (let i = 0; i < b.px.length; i++) if (b.px[i]) b.px[i] = C.of(map(b.px[i])); return b; }
      const m = new Map(); for (const k in map) m.set(C.of(k), C.of(map[k]));
      for (let i = 0; i < b.px.length; i++) { const v = m.get(b.px[i]); if (v !== undefined) b.px[i] = v; }
      return b;
    }
    // troca uma rampa inteira por outra (listas do mesmo tamanho)
    swapRamp(from, to) { const b = this.clone(), m = new Map(); from.forEach((c, i) => m.set(C.of(c), C.of(to[Math.min(i, to.length - 1)]))); for (let i = 0; i < b.px.length; i++) { const v = m.get(b.px[i]); if (v !== undefined) b.px[i] = v; } return b; }
    tint(c, k) { const v = C.of(c); return this.swap(p => C.mix(p, v, k)); }
    // silhueta de uma cor só
    mono(c) { const v = C.of(c); return this.swap(() => v); }
    // tem algum pixel?
    empty() { for (let i = 0; i < this.px.length; i++) if (this.px[i]) return false; return true; }
  }
  KA.Bmp = Bmp;

  /* ---------- banco de arte ----------
     KA.art.def('nome', () => Bmp | Bmp[] | objeto)   registra (não executa)
     KA.art.get('nome')                                constrói na 1ª vez e guarda
     KA.art.preload(['nome', ...])                     lista de tarefas para a tela de carregamento */
  KA.art = {
    defs: new Map(), done: new Map(),
    def(name, fn) { this.defs.set(name, fn); },
    get(name) {
      let v = this.done.get(name);
      if (v === undefined) {
        const f = this.defs.get(name);
        if (!f) throw new Error('arte não registrada: ' + name);
        v = f(); this.done.set(name, v);
      }
      return v;
    },
    has(name) { return this.defs.has(name); },
    preload(names) { return names.filter(n => !this.done.has(n)).map(n => () => this.get(n)); },
    free(prefix) { for (const k of [...this.done.keys()]) if (k.startsWith(prefix)) this.done.delete(k); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
