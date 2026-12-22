'use strict';
/* =========================================================
   FASE 2 — TRÂNSITO DO CAOS (arte)
   Este arquivo tem a "placa de vídeo" da fase e todos os desenhos.
   Tudo fica em KA.f2 (apelido F) e em KA.art com o prefixo 'f2:'.

    1. percurso: a rua como linha no mapa (s = distância, t = lado)
    2. chão em Mode 7 feito de blocos pintados aos poucos (mapa sem limite)
    3. polígonos com textura (prédios, rampas) e sprites com névoa
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, PAL = KA.PAL, Bmp = KA.Bmp, g = KA.gfx, mat = KA.mat, W = KA.W, H = KA.H, TAU = U.TAU, DEG = U.DEG;
  const imul = Math.imul, B4 = D.B4, fb = g.fb, sen = Math.sin, cos = Math.cos;
  const F = KA.f2 = { MEIO: 320 };                // MEIO = metade da largura desenhada em volta da rua

  /* =======================================================
     1. PERCURSO
     Trechos com retas ['r', comprimento] e curvas ['c', raio, graus] (graus > 0 = direita).
     Direção como na câmera do Mode 7: 0 = para o alto do mapa, cresce no sentido horário.
     ======================================================= */
  F.Percurso = class {
    constructor(trechos) {
      const S = this.S = []; let x = 0, y = 0, a = 0, s = 0;
      trechos.forEach((tr, k) => {
        tr.s0 = s;
        for (const q of tr.segs) {
          const e = { i: S.length, s0: s, x, y, a, r: 0, tr: k, si: sen(a), co: cos(a), len: 0 };
          if (q[0] === 'r') { e.len = q[1]; x += e.si * e.len; y -= e.co * e.len; }
          else { const th = q[2] * DEG; e.r = q[2] > 0 ? q[1] : -q[1]; e.len = q[1] * Math.abs(th); e.cx = x + cos(a) * e.r; e.cy = y + sen(a) * e.r; e.am = a + th / 2; a += th; x = e.cx - cos(a) * e.r; y = e.cy - sen(a) * e.r; }
          // caixa que contém o segmento e as margens (para saber que blocos de chão ele toca)
          const n = e.r ? 8 : 1, m = F.MEIO + 4; e.bx0 = e.by0 = Infinity; e.bx1 = e.by1 = -Infinity;
          for (let i = 0; i <= n; i++) for (const t of [-m, m]) { const p = this._em(e, (e.len * i) / n, e.r ? U.clamp(t, e.r > 0 ? -m : e.r + 1, e.r > 0 ? e.r - 1 : m) : t), f = e.r ? 24 : 1; e.bx0 = Math.min(e.bx0, p[0] - f); e.bx1 = Math.max(e.bx1, p[0] + f); e.by0 = Math.min(e.by0, p[1] - f); e.by1 = Math.max(e.by1, p[1] + f); }
          S.push(e); s += e.len;
        }
        tr.s1 = s;
      });
      this.len = s; this.ix = new Uint16Array(Math.ceil(s / 64) + 2); let j = 0;
      for (let i = 0; i < this.ix.length; i++) { while (j < S.length - 1 && i * 64 >= S[j].s0 + S[j].len) j++; this.ix[i] = j; }
    }
    // segmento onde fica a distância s
    seg(s) { const S = this.S; let i = this.ix[U.clamp(s >> 6, 0, this.ix.length - 1)]; while (i < S.length - 1 && s >= S[i].s0 + S[i].len) i++; return S[i]; }
    _em(e, d, t) { if (!e.r) return [e.x + e.si * d + e.co * t, e.y - e.co * d + e.si * t, e.a]; const a = e.a + d / e.r, k = e.r - t; return [e.cx - cos(a) * k, e.cy - sen(a) * k, a]; }
    // ponto do mapa em (s, t): [x, y, direção]
    em(s, t = 0) { const e = this.seg(s); return this._em(e, s - e.s0, t); }
    // caminho inverso dentro de um segmento: guarda em this.ds e this.t
    inv(e, x, y) {
      if (!e.r) { const dx = x - e.x, dy = y - e.y; this.ds = dx * e.si - dy * e.co; this.t = dx * e.co + dy * e.si; return; }
      let vx = e.cx - x, vy = e.cy - y; if (e.r < 0) { vx = -vx; vy = -vy; }
      const m = Math.sqrt(vx * vx + vy * vy); this.ds = e.len / 2 + U.angDiff(e.am, Math.atan2(vy, vx)) * e.r; this.t = e.r > 0 ? e.r - m : m + e.r;
    }
    // acha (s, t) do ponto perto do segmento i0: devolve [s, t, segmento]
    achar(x, y, i0) {
      let b = null, bd = Infinity;
      for (let i = Math.max(0, i0 - 2); i <= Math.min(this.S.length - 1, i0 + 2); i++) {
        const e = this.S[i]; this.inv(e, x, y); const fora = this.ds < 0 ? -this.ds : this.ds > e.len ? this.ds - e.len : 0, k = fora * 3 + Math.abs(this.t) + (i === i0 ? 0 : 0.5);
        if (k < bd) { bd = k; b = [e.s0 + U.clamp(this.ds, 0, e.len), this.t, i]; }
      }
      return b;
    }
    // curvatura média (rad por unidade) entre s e s + d: serve para setas e para o robô
    curva(s, d) { return U.angDiff(this.em(s)[2], this.em(Math.min(this.len - 1, s + d))[2]); }
  };

  /* =======================================================
     2. CHÃO: blocos de 256x256 pintados aos poucos
     Cada trecho tem uma "tira" (Bmp de 640 de largura, com o desenho da rua vista
     de cima e a frente para o alto). Cada bloco do mapa copia a tira dobrando-a
     nas curvas, e por cima cola os decalques (faixas de pedestre, buracos, textos).
     ======================================================= */
  const NV = 5, VAZIO = []; for (let i = 0; i < NV; i++) VAZIO.push(new Uint32Array((256 >> i) * (256 >> i)));
  // metade do tamanho, tirando a média (0 = vazio; alfa 254 = água, que é animada)
  function metade(px, w, h, out) {
    const nw = w >> 1, nh = h >> 1, o = out || new Uint32Array(nw * nh);
    for (let y = 0; y < nh; y++) for (let x = 0, a = y * 2 * w, q = y * nw; x < nw; x++, a += 2, q++) {
      const p0 = px[a], p1 = px[a + 1], p2 = px[a + w], p3 = px[a + w + 1];
      if (p0 && p1 && p2 && p3) { o[q] = ((((p0 >>> 24) + (p1 >>> 24) + (p2 >>> 24) + (p3 >>> 24)) < 1019 ? 0xfe000000 : 0xff000000) | ((((p0 & 0xff00ff) + (p1 & 0xff00ff) + (p2 & 0xff00ff) + (p3 & 0xff00ff)) >>> 2) & 0xff00ff) | ((((p0 & 0xff00) + (p1 & 0xff00) + (p2 & 0xff00) + (p3 & 0xff00)) >>> 2) & 0xff00)) >>> 0; continue; }
      let r = 0, v = 0, b = 0, n = 0; for (const c of [p0, p1, p2, p3]) if (c) { r += c & 255; v += (c >>> 8) & 255; b += (c >>> 16) & 255; n++; }
      o[q] = n >= 2 ? (0xff000000 | (((b / n) | 0) << 16) | (((v / n) | 0) << 8) | ((r / n) | 0)) >>> 0 : 0;
    }
    return o;
  }
  F.metade = metade;
  F.Mapa = class {
    constructor(per, tiras, decs) { this.per = per; this.tiras = tiras; this.decs = decs; this.tab = []; for (let i = 0; i < NV; i++) this.tab.push(new Array(256).fill(VAZIO[i])); this.cx = new Int32Array(256).fill(1e9); this.cy = new Int32Array(256).fill(1e9); this.buf = new Array(256).fill(null); this.livre = []; this.fila = []; this.n = 0; }
    // pinta linhas [y0, y1) do bloco j
    _linhas(j, y0, y1) {
      const px = j.lv[0], X0 = j.cx * 256, Y0 = j.cy * 256, M = F.MEIO, per = this.per;
      for (const e of j.segs) {
        const T = this.tiras[e.tr], tp = T.px, tw = T.w, hm = T.h - 1, sb = e.s0;
        for (let y = y0; y < y1; y++) {
          const wy = Y0 + y + 0.5, q = y * 256;
          if (!e.r) {
            const dx = X0 + 0.5 - e.x, dy = wy - e.y, ds = dx * e.si - dy * e.co, t = dx * e.co + dy * e.si + M; let a = 0, b = 256;
            const lim = (v, k, m) => { if (Math.abs(k) < 1e-9) { if (v < 0 || v >= m) b = 0; return; } const p = -v / k, r = (m - v) / k; a = Math.max(a, Math.ceil(Math.min(p, r))); b = Math.min(b, Math.ceil(Math.max(p, r))); };
            lim(ds, e.si, e.len); lim(t, e.co, tw);
            for (let i = a; i < b; i++) { const tt = (t + e.co * i) | 0; if (tt >= tw) continue; const c = tp[(hm - ((sb + ds + e.si * i) & hm)) * tw + tt]; if (c) px[q + i] = c; }
          } else {
            per.inv(e, X0 + 0.5, wy); let d0 = per.ds, t0 = per.t;
            for (let i = 0; i < 256; i += 8) {
              per.inv(e, X0 + i + 8.5, wy); const d1 = per.ds, t1 = per.t;
              if (!((d0 < 0 && d1 < 0) || (d0 >= e.len && d1 >= e.len) || (t0 < -M && t1 < -M) || (t0 >= M && t1 >= M))) {
                const kd = (d1 - d0) / 8, kt = (t1 - t0) / 8, ex = Math.abs(kd) > 6 || Math.abs(kt) > 6;
                for (let k = 0; k < 8; k++) { let ds, t; if (ex) { per.inv(e, X0 + i + k + 0.5, wy); ds = per.ds; t = per.t; } else { ds = d0 + kd * k; t = t0 + kt * k; } if (ds < 0 || ds >= e.len || t < -M || t >= M || (e.r > 0 ? t > e.r - 2 : t < e.r + 2)) continue; const c = tp[(hm - ((sb + ds) & hm)) * tw + ((t + M) | 0)]; if (c) px[q + i + k] = c; }
              }
              d0 = d1; t0 = t1;
            }
          }
        }
      }
      for (const q of j.decs) this._dec(q, px, X0, Y0, y0, y1);
    }
    // cola um decalque { s, t, b: Bmp (frente para o alto), rep } no pedaço do bloco
    _dec(q, px, X0, Y0, y0, y1) {
      const per = this.per, b = q.b, e = q.e, bw = b.w, bh = b.h, hw = bw / 2, hh = bh / 2;
      const xa = Math.max(0, Math.floor(q.bx0 - X0)), xb = Math.min(256, Math.ceil(q.bx1 - X0)), ya = Math.max(y0, Math.floor(q.by0 - Y0)), yb = Math.min(y1, Math.ceil(q.by1 - Y0)), d = q.s - e.s0;
      for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
        per.inv(e, X0 + x + 0.5, Y0 + y + 0.5); const u = per.t - q.t + hw, v = hh - (per.ds - d); if (u < 0 || v < 0 || u >= bw || v >= bh) continue;
        const c = b.px[(v | 0) * bw + (u | 0)]; if (c) { if (c >>> 24 === 1) px[y * 256 + x] = 0; else if (c >>> 24 < 254) { const f = px[y * 256 + x]; if (f) px[y * 256 + x] = g.mixPx(f, c | 0xff000000, c >>> 24) >>> 0; } else px[y * 256 + x] = c; }
      }
    }
    _novo(cx, cy, segs, decs) { return { cx, cy, segs, decs, y: 0, lv: this.livre.pop() || VAZIO.map(v => new Uint32Array(v.length)) }; }
    _passo(j, n) {
      if (j.y === 0) j.lv[0].fill(0);
      const y1 = Math.min(256, j.y + n); this._linhas(j, j.y, y1); j.y = y1;
      if (y1 < 256) return false;
      for (let i = 1; i < NV; i++) metade(j.lv[i - 1], 256 >> (i - 1), 256 >> (i - 1), j.lv[i]);
      const k = ((j.cy & 15) << 4) | (j.cx & 15); if (this.buf[k]) this.livre.push(this.buf[k]); this.buf[k] = j.lv; for (let i = 0; i < NV; i++) this.tab[i][k] = j.lv[i];
      return true;
    }
    // confere quais blocos a câmera precisa (px, py = ponto um pouco à frente do carro)
    _pede(x, y, raio) {
      const c0 = Math.floor(x / 256), r0 = Math.floor(y / 256), R = Math.ceil(raio / 256), L = [];
      for (let cy = r0 - R; cy <= r0 + R; cy++) for (let cx = c0 - R; cx <= c0 + R; cx++) {
        const d = Math.hypot(cx * 256 + 128 - x, cy * 256 + 128 - y); if (d > raio + 128) continue;
        const k = ((cy & 15) << 4) | (cx & 15); if (this.cx[k] === cx && this.cy[k] === cy) continue; L.push([d, cx, cy, k]);
      }
      for (const [d, cx, cy, k] of L) {
        this.cx[k] = cx; this.cy[k] = cy; for (let i = 0; i < NV; i++) this.tab[i][k] = VAZIO[i]; if (this.buf[k]) { this.livre.push(this.buf[k]); this.buf[k] = null; }
        const X0 = cx * 256, Y0 = cy * 256, toca = q => q.bx0 < X0 + 256 && q.bx1 > X0 && q.by0 < Y0 + 256 && q.by1 > Y0, segs = this.per.S.filter(toca); if (!segs.length) continue;
        const j = this._novo(cx, cy, segs, this.decs.filter(toca)); j.d = d; this.fila.push(j);
      }
      if (L.length) { this.fila = this.fila.filter(j => { const k = ((j.cy & 15) << 4) | (j.cx & 15), ok = this.cx[k] === j.cx && this.cy[k] === j.cy; if (!ok) this.livre.push(j.lv); return ok; }); for (const j of this.fila) j.d = Math.hypot(j.cx * 256 + 128 - x, j.cy * 256 + 128 - y); this.fila.sort((a, b) => a.d - b.d); }
    }
    // chame todo tick: pinta só algumas linhas por vez (n) para não engasgar
    update(x, y, n = 48, raio = 1500) { if (this.n++ % 6 === 0) this._pede(x, y, raio); while (n > 0 && this.fila.length) { const j = this.fila[0], q = Math.min(n, 256 - j.y); if (this._passo(j, q)) this.fila.shift(); n -= q; } }
    // pinta tudo de uma vez (começo da fase, volta do checkpoint)
    tudo(x, y, raio = 1500) { this._pede(x, y, raio); while (this.fila.length) this._passo(this.fila.shift(), 256); }
    // esquece um pedaço do mapa (decalque novo criado durante a fase)
    refaz(q) { for (let i = 0; i < 256; i++) if (this.cx[i] < 1e8) { const X0 = this.cx[i] * 256, Y0 = this.cy[i] * 256; if (q.bx0 < X0 + 256 && q.bx1 > X0 && q.by0 < Y0 + 256 && q.by1 > Y0) this.cx[i] = 1e9; } this.fila = this.fila.filter(j => { const X0 = j.cx * 256, Y0 = j.cy * 256, t = q.bx0 < X0 + 256 && q.bx1 > X0 && q.by0 < Y0 + 256 && q.by1 > Y0; if (t) this.livre.push(j.lv); return !t; }); this.n = 0; }
  };
  // prepara um decalque (acha o segmento e a caixa no mapa)
  F.decalque = (per, s, t, b) => { const e = per.seg(s), q = { s, t, b, e, bx0: Infinity, by0: Infinity, bx1: -Infinity, by1: -Infinity }; for (const a of [-0.5, 0, 0.5]) for (const c of [-0.5, 0.5]) { const p = per._em(e, s - e.s0 + a * b.h, t + c * b.w); q.bx0 = Math.min(q.bx0, p[0] - 2); q.bx1 = Math.max(q.bx1, p[0] + 2); q.by0 = Math.min(q.by0, p[1] - 2); q.by1 = Math.max(q.by1, p[1] + 2); } return q; };

  /* câmera: x, y, z, ang, hor (linha do horizonte), f (lente). Chame F.mira(cam) depois de mexer */
  F.mira = c => { c.si = sen(c.ang); c.co = cos(c.ang); return c; };
  F.proj = (c, x, y, z = 0) => { const dx = x - c.x, dy = y - c.y, d = dx * c.si - dy * c.co; if (d < 4) return null; const s = c.f / d; return { x: W / 2 + (dx * c.co + dy * c.si) * s, y: c.hor + (c.z - z) * s, s, d }; };
  F.zb = new Float32Array(W);                      // distância da parede mais próxima em cada coluna (esconde sprites atrás de prédios)
  F.nev = { c: 0xffd8b0a0, n0: 420, n1: 1400 };    // névoa do momento
  F.nevK = d => (d <= F.nev.n0 ? 0 : d >= F.nev.n1 ? 256 : (((d - F.nev.n0) / (F.nev.n1 - F.nev.n0)) * 256) | 0);

  /* desenha o chão. fundo = textura quadrada (com .lv) para o que não tem rua; null = deixa ver o que está atrás (viaduto).
     agua = textura 64x64 animada; tick */
  F.chao = (cam, mapa, fundo, agua, tick) => {
    const hor = cam.hor, f = cam.f, y0 = Math.max(0, Math.floor(hor) + 1), N = F.nev, fogC = N.c >>> 0, zb = F.zb, furo = !fundo, fm = fundo ? fundo.w - 1 : 0, an = (tick * 0.35) | 0, ap = agua ? agua.px : null;
    for (let y = y0; y < H; y++) {
      const p = y - hor + 0.5; if (p <= 0) continue; const d = (cam.z * f) / p, step = d / f, di = y * W;
      if (d >= N.n1) { if (!furo) fb.fill(fogC, di, di + W); continue; }
      let lv = 0, q = step; while (q > 1.35 && lv < NV - 1) { q *= 0.5; lv++; }
      const T = mapa.tab[lv], sh = 8 - lv, mk = (1 << sh) - 1, e = 1 / (1 << lv), l0 = (0.5 - W / 2) * step;
      let wx = ((((cam.x + cam.si * d + cam.co * l0) * e) % 65536) * 65536) | 0, wy = ((((cam.y - cam.co * d + cam.si * l0) * e) % 65536) * 65536) | 0;
      const dx = (cam.co * step * e * 65536) | 0, dy = (cam.si * step * e * 65536) | 0, k = F.nevK(d), kq = 256 - k, frb = imul(fogC & 0xff00ff, k), fg = imul(fogC & 0xff00, k), fl = fundo ? fundo.lv[lv] : null, fmk = fm >> lv, fsh = fundo ? fundo.sh - lv : 0;
      let lk = -1, px = null;
      for (let i = di, x = 0; x < W; x++, i++, wx = (wx + dx) | 0, wy = (wy + dy) | 0) {
        const tx = wx >> 16, ty = wy >> 16, key = (((ty >> sh) & 15) << 4) | ((tx >> sh) & 15); if (key !== lk) { lk = key; px = T[key]; }
        let c = px[((ty & mk) << sh) | (tx & mk)];
        if (c === 0) { if (furo) continue; c = fl[((ty & fmk) << fsh) | (tx & fmk)]; }
        else if (furo && d > zb[x]) continue;
        if (c >> 24 !== -1 && ap) c = ap[(((ty << lv) + an) & 63) * 64 + (((tx << lv) + (an >> 1)) & 63)];
        fb[i] = k ? 0xff000000 | (((imul(c & 0xff00ff, kq) + frb) >>> 8) & 0xff00ff) | (((imul(c & 0xff00, kq) + fg) >>> 8) & 0xff00) : c | 0xff000000;
      }
    }
  };
  // plano infinito com textura que se repete (cidade lá embaixo do viaduto): dz = altura extra da câmera; esc = tamanho
  F.plano = (cam, tx, dz, nev, esc = 1) => {
    const f = cam.f, hor = cam.hor, fogC = nev.c >>> 0, m = tx.w - 1, ie = 1 / esc;
    for (let y = Math.max(0, Math.floor(hor) + 1); y < H; y++) {
      const d = ((cam.z + dz) * f) / (y - hor + 0.5), di = y * W; if (d >= nev.n1) { fb.fill(fogC, di, di + W); continue; }
      const step = (d / f) * ie; let lv = 0, q = step; while (q > 1.3 && lv < tx.lv.length - 1) { q *= 0.5; lv++; }
      const L = tx.lv[lv], e = ie / (1 << lv), mk = m >> lv, sh = tx.sh - lv, l0 = (0.5 - W / 2) * (d / f); let wx = ((((cam.x + cam.si * d + cam.co * l0) * e) % 32768) * 65536) | 0, wy = ((((cam.y - cam.co * d + cam.si * l0) * e) % 32768) * 65536) | 0;
      const dx = (cam.co * (d / f) * e * 65536) | 0, dy = (cam.si * (d / f) * e * 65536) | 0, k = d <= nev.n0 ? 0 : (((d - nev.n0) / (nev.n1 - nev.n0)) * 256) | 0, kq = 256 - k, frb = imul(fogC & 0xff00ff, k), fg = imul(fogC & 0xff00, k);
      for (let x = 0, i = di; x < W; x++, i++, wx = (wx + dx) | 0, wy = (wy + dy) | 0) { const c = L[(((wy >> 16) & mk) << sh) | ((wx >> 16) & mk)]; fb[i] = 0xff000000 | (((imul(c & 0xff00ff, kq) + frb) >>> 8) & 0xff00ff) | (((imul(c & 0xff00, kq) + fg) >>> 8) & 0xff00); }
    }
  };
  // textura quadrada (lado potência de 2) com versões menores, para o chão
  F.quadrada = b => { const lv = [b.px]; let w = b.w; for (let i = 1; i < NV; i++) { lv.push(metade(lv[i - 1], w, w)); w >>= 1; } return { w: b.w, sh: Math.log2(b.w) | 0, lv, src: b }; };

  /* =======================================================
     3. POLÍGONOS COM TEXTURA E SPRITES
     ======================================================= */
  // versões reduzidas de um Bmp (guardadas nele): evita chiado ao longe
  F.mip = b => { if (b._m) return b._m; const L = [{ w: b.w, h: b.h, px: b.px }]; while (L.length < 4 && L[L.length - 1].w > 7 && L[L.length - 1].h > 7) { const q = L[L.length - 1]; L.push({ w: q.w >> 1, h: q.h >> 1, px: metade2(q) }); } return (b._m = L); };
  // redução para sprites (tamanho ímpar permitido)
  function metade2(q) { const w = q.w >> 1, h = q.h >> 1, o = new Uint32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let r = 0, v = 0, b = 0, n = 0; for (let k = 0; k < 4; k++) { const c = q.px[(y * 2 + (k >> 1)) * q.w + x * 2 + (k & 1)]; if (c) { r += c & 255; v += (c >>> 8) & 255; b += (c >>> 16) & 255; n++; } } if (n >= 2) o[y * w + x] = (0xff000000 | (((b / n) | 0) << 16) | (((v / n) | 0) << 8) | ((r / n) | 0)) >>> 0; } return o; }

  const A = new Float64Array(64), B = new Float64Array(64), SX = new Float64Array(16), SY = new Float64Array(16);
  /* polígono convexo em 3D com textura e perspectiva certa.
     P = [x, y, z, u, v, x, y, z, u, v, ...] (n pontos; sentido horário visto de fora)
     o = { dois: true (vê dos dois lados), zb: true (parede que esconde sprites), rep: repete a textura, luz: 0..256, al: 0..16 (pontilhado para sumir) } */
  F.poli = (cam, P, n, b, o) => {
    const T = F.mip(b), NEAR = 6; let m = 0;
    for (let i = 0; i < n; i++) { const dx = P[i * 5] - cam.x, dy = P[i * 5 + 1] - cam.y; A[i * 5] = dx * cam.co + dy * cam.si; A[i * 5 + 1] = P[i * 5 + 2] - cam.z; A[i * 5 + 2] = dx * cam.si - dy * cam.co; A[i * 5 + 3] = P[i * 5 + 3]; A[i * 5 + 4] = P[i * 5 + 4]; }
    // corta o que está atrás da câmera
    for (let i = 0; i < n; i++) { const a = i * 5, q = ((i + 1) % n) * 5, da = A[a + 2] - NEAR, dq = A[q + 2] - NEAR; if (da >= 0) { for (let k = 0; k < 5; k++) B[m * 5 + k] = A[a + k]; m++; } if (da >= 0 !== dq >= 0) { const t = da / (da - dq); for (let k = 0; k < 5; k++) B[m * 5 + k] = A[a + k] + (A[q + k] - A[a + k]) * t; m++; } }
    if (m < 3) return false;
    let my = 1e9, My = -1e9, mx = 1e9, Mx = -1e9;
    for (let i = 0; i < m; i++) { const iz = 1 / B[i * 5 + 2]; SX[i] = W / 2 + B[i * 5] * cam.f * iz; SY[i] = cam.hor - B[i * 5 + 1] * cam.f * iz; B[i * 5 + 2] = iz; B[i * 5 + 3] *= iz; B[i * 5 + 4] *= iz; if (SX[i] < mx) mx = SX[i]; if (SX[i] > Mx) Mx = SX[i]; if (SY[i] < my) my = SY[i]; if (SY[i] > My) My = SY[i]; }
    if (mx >= W || Mx <= 0 || my >= H || My <= 0) return false;
    let ar = 0, i1 = 1; for (let i = 1; i + 1 < m; i++) { const q = (SX[i] - SX[0]) * (SY[i + 1] - SY[0]) - (SX[i + 1] - SX[0]) * (SY[i] - SY[0]); if (Math.abs(q) > Math.abs(ar)) { ar = q; i1 = i; } }
    if (Math.abs(ar) < 0.5 || (ar < 0 && !(o && o.dois))) return false;
    // 1/d, u/d e v/d variam em linha reta na tela
    const i2 = i1 + 1, x1 = SX[i1] - SX[0], y1 = SY[i1] - SY[0], x2 = SX[i2] - SX[0], y2 = SY[i2] - SY[0], G = [0, 0, 0, 0, 0, 0];
    for (let k = 0; k < 3; k++) { const v0 = B[2 + k], a = B[i1 * 5 + 2 + k] - v0, c = B[i2 * 5 + 2 + k] - v0; G[k * 2] = (a * y2 - c * y1) / ar; G[k * 2 + 1] = (c * x1 - a * x2) / ar; }
    const [zx, zy, ux, uy, vx, vy] = G, z00 = B[2] - SX[0] * zx - SY[0] * zy, u00 = B[3] - SX[0] * ux - SY[0] * uy, v00 = B[4] - SX[0] * vx - SY[0] * vy;
    const N = F.nev, fogC = N.c >>> 0, fr = fogC & 0xff00ff, fv = fogC & 0xff00, nk = 256 / (N.n1 - N.n0), zb = F.zb, uz = !!(o && o.zb), rep = !!(o && o.rep), luz = o && o.luz !== undefined ? o.luz : 256, al = o && o.al !== undefined ? o.al : 16, nl = T.length - 1, tw = T[0].w, th = T[0].h, lz = cam.f / 230;
    const ya = Math.max(0, Math.ceil(my - 0.5)), yb = Math.min(H - 1, Math.ceil(My - 0.5) - 1);
    for (let y = ya; y <= yb; y++) {
      const yy = y + 0.5; let xl = 1e9, xr = -1e9;
      for (let i = 0; i < m; i++) { const j = i + 1 === m ? 0 : i + 1, a = SY[i], c = SY[j]; if (a <= yy !== c <= yy) { const x = SX[i] + ((yy - a) / (c - a)) * (SX[j] - SX[i]); if (x < xl) xl = x; if (x > xr) xr = x; } }
      const xa = Math.max(0, Math.ceil(xl - 0.5)), xb = Math.min(W - 1, Math.ceil(xr - 0.5) - 1); if (xa > xb) continue;
      let iz = z00 + (xa + 0.5) * zx + yy * zy, u = u00 + (xa + 0.5) * ux + yy * uy, v = v00 + (xa + 0.5) * vx + yy * vy;
      for (let x = xa, i = y * W + xa; x <= xb; x++, i++, iz += zx, u += ux, v += vx) {
        const d = 1 / iz; if (al < 16 && B4[((y & 3) << 2) | (x & 3)] >= al) continue;
        const q = d * lz; let lv = q < 330 ? 0 : q < 660 ? 1 : q < 1300 ? 2 : 3; if (lv > nl) lv = nl; const L = T[lv]; let uu = (u * d) | 0, vv = (v * d) | 0;
        if (rep) { uu = ((uu % tw) + tw) % tw; vv = ((vv % th) + th) % th; } else { if (uu < 0) uu = 0; else if (uu >= tw) uu = tw - 1; if (vv < 0) vv = 0; else if (vv >= th) vv = th - 1; }
        uu >>= lv; vv >>= lv; if (uu >= L.w) uu = L.w - 1; if (vv >= L.h) vv = L.h - 1; let c = L.px[vv * L.w + uu]; if (c === 0) continue;
        if (uz && d < zb[x]) zb[x] = d;
        if (luz !== 256) c = 0xff000000 | ((imul(c & 0xff00ff, luz) >>> 8) & 0xff00ff) | ((imul(c & 0xff00, luz) >>> 8) & 0xff00);
        if (d > N.n0) { let k = ((d - N.n0) * nk) | 0; if (k > 256) k = 256; const kq = 256 - k; c = 0xff000000 | (((imul(c & 0xff00ff, kq) + imul(fr, k)) >>> 8) & 0xff00ff) | (((imul(c & 0xff00, kq) + imul(fv, k)) >>> 8) & 0xff00); }
        fb[i] = c;
      }
    }
    return true;
  };
  // sprite em pé no mundo: x, y = ponto de apoio na tela; s = pixels por pixel da imagem; d = distância; o = { flip, al (0..16), tinta: [cor, k], sy, mono }
  F.blit = (b, x, y, s, d, o) => {
    const L = F.mip(b); let lv = 0, e = s; while (e < 0.6 && lv < L.length - 1) { e *= 2; lv++; }
    const q = L[lv], flip = !!(o && o.flip), al = o && o.al !== undefined ? o.al : 16, sy = s * (o && o.sy !== undefined ? o.sy : 1), sx = s * (o && o.sx !== undefined ? o.sx : 1), dw = b.w * sx, dh = b.h * sy; if (dh < 0.7 || dw < 0.7) return;
    const xf = x - (flip ? b.w - b.ox : b.ox) * sx, yf = y - b.oy * sy, xa = Math.max(0, Math.ceil(xf - 0.5)), xb = Math.min(W, Math.ceil(xf + dw - 0.5)), ya = Math.max(0, Math.ceil(yf - 0.5)), yb = Math.min(H, Math.ceil(yf + dh - 0.5)); if (xa >= xb || ya >= yb) return;
    let k = F.nevK(d), fogC = F.nev.c >>> 0; if (k >= 256) k = 255; let tk = 0, tc = 0; if (o && o.tinta) { tc = C.of(o.tinta[0]); tk = (o.tinta[1] * 256) | 0; }
    const kq = 256 - k, fr = imul(fogC & 0xff00ff, k), fv = imul(fogC & 0xff00, k), iu = q.w / dw, iv = q.h / dh, zb = F.zb, px = q.px, w = q.w;
    for (let j = ya; j < yb; j++) {
      let v = ((j + 0.5 - yf) * iv) | 0; if (v >= q.h) v = q.h - 1; const row = v * w; let u = (xa + 0.5 - xf) * iu;
      for (let i = xa, di = j * W + xa; i < xb; i++, di++, u += iu) {
        if (zb[i] < d) continue; let c = px[row + (flip ? w - 1 - (u | 0) : u | 0)]; if (!c) continue; if (al < 16 && B4[((j & 3) << 2) | (i & 3)] >= al) continue;
        if (tk) c = g.mixPx(c, tc, tk);
        fb[di] = k ? 0xff000000 | (((imul(c & 0xff00ff, kq) + fr) >>> 8) & 0xff00ff) | (((imul(c & 0xff00, kq) + fv) >>> 8) & 0xff00) : c;
      }
    }
  };

  /* =======================================================
     4. CHÃO: tiras de cada trecho (640 de largura = t de -320 a 320; frente para o alto)
     ======================================================= */
  const def = (n, f) => KA.art.def('f2:' + n, f), art = n => KA.art.get('f2:' + n), rp = (c, n = 5, o) => C.ramp(c, n, o), pick = D.pick;
  let _ru = null; // ruído suave de 128x128 que emenda (usado em todas as texturas)
  const ru = (x, y) => { if (!_ru) { _ru = new Float32Array(16384); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) _ru[j * 128 + i] = U.fbm(i / 16, j / 16, 3, 3, 8); } return _ru[((y & 127) << 7) | (x & 127)]; };
  const gr = (x, y) => U.hash2(x, y, 5) - 0.5;                      // grão fino
  const pinta = (b, fn) => { const px = b.px, w = b.w; for (let y = 0, i = 0; y < b.h; y++) for (let x = 0; x < w; x++, i++) { const c = fn(x, y); if (c) px[i] = c; } return b; };
  const esc = (b, x, y, c, k) => { x |= 0; y = U.mod(y | 0, b.h); if (x >= 0 && x < b.w) { const i = y * b.w + x, p = b.px[i]; if (p) b.px[i] = C.mix(p, c, k); } }; // mistura cor num ponto (emenda na vertical)
  // rachadura: passeio torto escuro com um fio claro ao lado
  function racha(b, x, y, n, r, c = '#1c1826', k = 0.55) { let a = r() * TAU; for (let i = 0; i < n; i++) { esc(b, x, y, c, k); esc(b, x + 1, y, '#ffffff', 0.08); a += (r() - 0.5) * 1.1; x += cos(a); y += sen(a) * 1.3; if (r() < 0.03 && n > 24) racha(b, x, y, n >> 2, r, c, k); } }
  // remendo de asfalto (retângulo torto mais escuro, com piche na borda)
  function remendo(b, x, y, w, h, r, c = '#26222e', k = 0.34) { for (let j = 0; j < h; j++) { const a = Math.round((r() - 0.5) * 2), z = Math.round((r() - 0.5) * 2); for (let i = a; i < w + z; i++) esc(b, x + i, y + j, c, (i <= a + 1 || i >= w + z - 2 || j < 2 || j >= h - 2 ? k * 1.7 : k) + gr(x + i, y + j) * 0.12); } }
  // bueiro redondo (na perspectiva fica achatado sozinho)
  function bueiro(b, x, y, R = 9) { const m = C.list(['#1e1c28', '#3a3846', '#5c5a6a', '#8a8898']); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j); if (d > R) continue; const v = d > R - 1.6 ? 0 : d > R - 3 ? 2 : ((i + 40) % 4 < 2) !== ((j + 40) % 4 < 2) ? 1 : 2; const Y = U.mod(y + j, b.h); b.px[Y * b.w + x + i] = m[v + (d > R - 3 && i + j < 0 ? 1 : 0)]; } }
  function mancha(b, x, y, rx, ry, c, k, r) { const s = r() * 99 | 0; for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) { const d = Math.hypot(i / rx, j / ry) + (ru((x + i) * 3 + s, (y + j) * 3) - 0.5) * 0.9; if (d < 1) esc(b, x + i, y + j, c, k * Math.min(1, (1 - d) * 2.4)); } }
  // sombra pontilhada de copa de árvore
  function sombra(b, x, y, R, r, k = 0.34) { const s = (r() * 97) | 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j) / R + (ru((x + i) * 5 + s, (y + j) * 5) - 0.5) * 1.1; if (d < 0.86 && (d < 0.62 || D.chk(x + i, y + j))) esc(b, x + i, y + j, '#2a1c4a', k); } }
  // tinta de sinalização gasta
  const tinta = (b, x, y, w, h, c, k = 0.9) => { c = C.of(c); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = ru((x + i) * 4, (y + j) * 4) + gr(x + i, y + j) * 0.3; if (n > 0.3) esc(b, x + i, y + j, c, n > 0.42 ? k : k * 0.6); } };

  /* tira padrão: asfalto + sarjeta + meio-fio + calçada + lote.
     o = { h, meia, calc, asf (rampa), trilhas: centros das faixas, passeio(x, y, t, lado) => cor, lote(x, y, t, lado) => cor, guia: [cores do meio-fio] } */
  function tira(o) {
    const b = new Bmp(640, o.h || 1024), A = o.asf, na = A.length - 1, guia = (o.guia || ['#7c7684', '#d8d0c4', '#f4ece0']).map(C.of), sar = (o.sar || ['#4c4856', '#625e6c', '#7a7684']).map(C.of);
    const tk = new Float32Array(640); for (let x = 0; x < 640; x++) { let v = 0; for (const f of o.trilhas || []) { const d = Math.abs(Math.abs(x - 319.5 - f) - 13); if (d < 7) v = Math.max(v, 1 - d / 7); } tk[x] = v * 0.16; }
    return pinta(b, (x, y) => {
      const t = x - 319.5, a = Math.abs(t), l = t < 0 ? -1 : 1;
      if (a < o.meia) return pick(A, (o.v0 === undefined ? 0.5 : o.v0) + (ru(x, y) - 0.5) * 0.62 + gr(x, y) * 0.3 - tk[x], x, y, 0.8);
      if (a < o.meia + 3) return sar[(ru(x * 2, y) * 3) | 0];
      if (a < o.meia + 7) { const q = a - o.meia - 3; return y % 32 === 0 ? guia[0] : q < 1.2 ? guia[l < 0 ? 1 : 0] : q > 3 ? guia[2] : guia[1]; }
      if (a < o.calc) return o.passeio(x, y, t, l);
      return o.lote(x, y, t, l);
    });
  }
  // desenhos de calçada
  const PAS = {
    lajota: (R, n = 18) => (x, y) => { const i = x % n, j = y % n, q = U.hash2((x / n) | 0, (y / n) | 0, 3); return i === 0 || j === 0 ? R[0] : pick(R, 0.45 + q * 0.3 + (ru(x * 2, y * 2) - 0.5) * 0.5 + (i === 1 || j === n - 1 ? 0.14 : 0), x, y, 0.6); },
    caquinho: (R) => (x, y) => { const cx = Math.floor(x / 7), cy = Math.floor(y / 7); let bd = 9, bq = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const h = U.hash2(cx + i, U.mod(cy + j, 146), 7), px = (cx + i + 0.2 + h * 0.6) * 7, py = (cy + j + 0.2 + U.hash2(cy + j, cx + i, 9) * 0.6) * 7, d = Math.max(Math.abs(x - px), Math.abs(y - py)); if (d < bd) { bd = d; bq = h; } } return bd > 3.2 ? C.of('#e4d2b4') : R[1 + ((bq * 3.4) | 0)]; },
    ondas: (R1, R2) => (x, y, t, l) => { const w = sen((y / 64) * TAU) * 9, k = U.mod(Math.abs(t) + w, 26) < 13; return (k ? R1 : R2)[1 + ((ru(x * 3, y * 3) * 1.4 + (x % 3 === 0 || y % 3 === 0 ? 0 : 0.7)) | 0)]; },
    losango: (R1, R2) => (x, y) => { const k = (Math.abs((x % 32) - 16) + Math.abs((y % 32) - 16)) % 16 < 8; return (k ? R1 : R2)[1 + ((ru(x * 3, y * 3) * 1.4 + (x % 3 === 0 || y % 3 === 0 ? 0 : 0.7)) | 0)]; },
  };
  const relva = (R, v = 0.5) => (x, y) => pick(R, v + (ru(x, y) - 0.5) * 0.9 + (ru(x * 5, y * 5) - 0.5) * 0.5 + gr(x, y) * 0.25, x, y);
  const calcario = C.list(['#a89c94', '#ded6cc', '#f4eee4', '#ffffff']), basalto = C.list(['#1e1c28', '#34323e', '#484654', '#5e5c6a']);

  // 0. BAIRRO: asfalto velho e quente, faixa amarela, calçada de cada um de um jeito
  def('tira0', () => {
    const r = U.rng(11), A = C.list(['#544a5c', '#6a5e6c', '#80727a', '#968688', '#ac9c98']), laj = PAS.lajota(C.list(['#a08a7a', '#c8b090', '#dcc6a4', '#ecdcbc'])), caq = PAS.caquinho(C.list(['#7a2c24', '#b04838', '#c86450', '#8e3a34', '#d88a6a'])), gra = relva(rp('#7eaa42')), ter = relva(C.list(['#8a5c3c', '#a87a4e', '#c49a66', '#dcb884']));
    const b = tira({ meia: 88, calc: 126, asf: A, trilhas: [-44, 44], passeio: (x, y, t, l) => { const q = U.hash2((y / 128) | 0, l + 2, 4); if (y % 128 > 122 && q < 0.8) return gra(x, y); if (Math.abs(t) > 118 && q > 0.35 && ru(x * 2, y * 2) > 0.36) return gra(x, y); return q < 0.34 ? caq(x, y) : laj(x, y, t, l); }, lote: (x, y, t, l) => { const q = U.hash2((y / 128) | 0, l + 5, 4); return ru(x + 30, y + 9) > (q < 0.4 ? 0.34 : 0.56) ? gra(x, y) : q < 0.4 ? laj(x, y, t, l) : ter(x, y); } });
    for (let i = 0; i < 5; i++) remendo(b, 236 + r.int(140), r.int(1024), 24 + r.int(34), 30 + r.int(60), r); for (let i = 0; i < 26; i++) racha(b, 236 + r.int(168), r.int(1024), 20 + r.int(60), r); for (let i = 0; i < 9; i++) mancha(b, 240 + r.int(160), r.int(1024), 6 + r.int(9), 10 + r.int(16), '#2a2434', 0.36, r); for (let i = 0; i < 3; i++) bueiro(b, 270 + r.int(100), 120 + i * 330);
    for (let y = 0; y < 1024; y += 64) tinta(b, 317, y, 5, 38, '#ffd24a', 0.85);
    for (let i = 0; i < 9; i++) sombra(b, (i & 1 ? 424 : 214) + r.int(16), (i * 113 + r.int(60)) | 0, 30 + r.int(16), r);
    return b;
  });
  // 1. AVENIDA: quatro faixas, corredor de ônibus vermelho, calçadão de ondas
  def('tira1', () => {
    const r = U.rng(12), A = C.list(['#3a3a4c', '#4a4a5c', '#5a5a6c', '#6c6c7e', '#80808e']), ond = PAS.ondas(calcario, basalto), pl = PAS.lajota(C.list(['#8e94a4', '#b4bac6', '#ccd2da', '#e0e6ea']), 26), gra = relva(rp('#58a04a'));
    const b = tira({ meia: 132, calc: 180, asf: A, trilhas: [-99, -33, 33, 99], passeio: ond, lote: (x, y, t) => (Math.abs(t) > 250 ? gra(x, y) : pl(x, y)) });
    for (let y = 0; y < 1024; y++) for (let x = 386; x < 450; x++) esc(b, x, y, '#b04a3c', 0.42 + gr(x, y) * 0.16);
    for (let i = 0; i < 5; i++) remendo(b, 194 + r.int(180), r.int(1024), 26 + r.int(26), 40 + r.int(70), r); for (let i = 0; i < 14; i++) racha(b, 192 + r.int(250), r.int(1024), 20 + r.int(50), r); for (let i = 0; i < 10; i++) mancha(b, [221, 287, 353, 419][i & 3] + r.int(8) - 4, r.int(1024), 5 + r.int(6), 14 + r.int(24), '#22202e', 0.32, r); for (let i = 0; i < 4; i++) bueiro(b, 254 + (i & 1) * 66, 90 + i * 256, 9);
    for (let y = 0; y < 1024; y += 64) for (const x of [252, 318]) tinta(b, x, y, 4, 34, '#ffffff', 0.92);
    tinta(b, 384, 0, 4, 1024, '#ffffff', 0.9); tinta(b, 190, 0, 3, 1024, '#ffd24a', 0.85);
    return b;
  });
  // 2. VIADUTO: laje de concreto com juntas; fora dela não há nada (dá para ver a cidade lá embaixo)
  def('tira2', () => {
    const r = U.rng(13), A = C.list(['#7a7c8e', '#9496a4', '#a8aab4', '#bcbec6', '#d0d2d8']), am = C.list(['#c88a10', '#ffc830', '#ffe078']), pr = C.list(['#24222e', '#34323e', '#464452']), b = new Bmp(640, 1024);
    pinta(b, (x, y) => { const t = Math.abs(x - 319.5); if (t > 112) return 0; if (t > 104) return ((x + y) & 31) < 16 ? am[1 + (ru(x, y) > 0.5 ? 1 : 0)] : pr[1]; const j = y % 128; if (j < 5) return j === 0 || j === 4 ? pr[2] : pr[0]; const tk = Math.abs(((t + 33) % 66) - 33); return pick(A, 0.56 + (ru(x, y) - 0.5) * 0.7 + gr(x, y) * 0.22 - (Math.abs(tk - 14) < 6 ? 0.13 : 0) + (j < 8 ? 0.2 : 0), x, y, 0.8); });
    for (let i = 0; i < 18; i++) racha(b, 222 + r.int(196), r.int(1024), 14 + r.int(44), r, '#3a3a4a', 0.45); for (let i = 0; i < 9; i++) mancha(b, 230 + r.int(180), r.int(1024), 6 + r.int(8), 14 + r.int(24), '#3c3a4c', 0.3, r); for (let i = 0; i < 3; i++) remendo(b, 230 + r.int(140), r.int(1000), 30, 40 + r.int(40), r, '#5a5a68', 0.4);
    for (let y = 16; y < 1024; y += 64) for (const x of [285, 351]) tinta(b, x, y, 4, 34, '#ffffff', 0.95); for (const x of [220, 416]) tinta(b, x, 0, 4, 1024, '#ffffff', 0.9);
    return b;
  });
  // 3. MARGINAL: asfalto molhado, poças que refletem, mato de um lado e o rio do outro
  def('tira3', () => {
    const r = U.rng(14), A = C.list(['#262c40', '#323a50', '#404a60', '#505c72', '#667488']), gra = relva(C.list(['#1c3a34', '#2a5040', '#3a684a', '#528456', '#74a066']), 0.45), lama = relva(C.list(['#3a3232', '#524640', '#6e5e50', '#8a7862']), 0.5), pl = PAS.lajota(C.list(['#4a5264', '#6a7488', '#808a9c', '#98a2b0']), 22), AG = 0xfe806040;
    const b = tira({ meia: 118, calc: 146, asf: A, v0: 0.42, trilhas: [-76, 0, 76], guia: ['#3c4458', '#8a94a4', '#b4bcc8'], sar: ['#222838', '#2c3448', '#3a445a'], passeio: (x, y, t, l) => (l < 0 ? pl(x, y) : gra(x, y)), lote: (x, y, t, l) => { if (l < 0) return gra(x, y); const m = 176 + sen((y / 1024) * TAU * 3) * 9 + (ru(x, y) - 0.5) * 16; return t < m - 8 ? gra(x, y) : t < m ? lama(x, y) : t < m + 3 ? C.of('#c8d8dc') : AG; } });
    for (let i = 0; i < 12; i++) racha(b, 206 + r.int(230), r.int(1024), 14 + r.int(40), r, '#141826', 0.5); for (let i = 0; i < 9; i++) mancha(b, 206 + r.int(230), r.int(1024), 8 + r.int(14), 20 + r.int(40), '#8aa0b8', 0.3, r);
    for (let y = 0; y < 1024; y += 64) for (const x of [279, 355]) tinta(b, x, y, 4, 34, '#dfe8f4', 0.85); for (const x of [204, 432]) tinta(b, x, 0, 3, 1024, '#ffcf60', 0.75);
    return b;
  });
  // 4. CENTRO: paralelepípedo, trilho de bonde e calçada de pedra portuguesa
  def('tira4', () => {
    const r = U.rng(15), P1 = C.list(['#4a3c48', '#6c5a60', '#8a7674', '#a8948a', '#c6b4a2']), los = PAS.losango(calcario, basalto), pl = PAS.lajota(C.list(['#a08878', '#c4aa90', '#dcc4a4', '#ecdcc0']), 24), sar = C.list(['#5c4c54', '#786668', '#94827c']), guia = C.list(['#8a7c74', '#d8ccb8', '#f4ead8']);
    const b = pinta(new Bmp(640, 1024), (x, y) => {
      const t = x - 319.5, a = Math.abs(t); if (a > 118) return pl(x, y); if (a > 91) return los(x, y); if (a > 87) return y % 32 === 0 ? guia[0] : guia[a > 89 ? 2 : 1]; if (a > 84) return sar[(ru(x * 2, y) * 3) | 0];
      const f = Math.abs(a - 26); if (f < 2.4) return C.of(f < 0.6 ? '#2c2632' : t < 0 === a > 26 ? '#d8dce8' : '#8a90a4'); // trilhos
      // pedras em leque, uma de cada tom, com fresta escura e luz de um lado
      const yy = y + ((Math.abs(((x + 640) % 64) - 32) / 4) | 0), ln = Math.floor(yy / 8), xx = x + (ln & 1 ? 6 : 0), i = xx % 12, j = yy % 8, q = U.hash2(Math.floor(xx / 12), ln & 127, 6); if (i === 0 || j === 7) return P1[0];
      return pick(P1, 0.36 + q * 0.42 + (ru(x, y) - 0.5) * 0.4 + (j === 0 || i === 1 ? 0.2 : j === 6 || i === 11 ? -0.16 : 0), x, y, 0.5);
    });
    for (let i = 0; i < 10; i++) mancha(b, 240 + r.int(160), r.int(1024), 8 + r.int(12), 12 + r.int(26), '#2c2030', 0.28, r); for (let i = 0; i < 3; i++) bueiro(b, 320, 170 + i * 340, 10); for (let i = 0; i < 6; i++) mancha(b, 250 + r.int(140), r.int(1024), 6 + r.int(10), 10 + r.int(14), '#d8ecf4', 0.3, r);
    return b;
  });
  // 5. AVENIDA TRAMPO: asfalto novinho, zebra vermelha e branca, gramado de empresa
  def('tira5', () => {
    const r = U.rng(16), A = C.list(['#201e30', '#2c2a3e', '#38364c', '#46445c', '#58566e']), pl = PAS.lajota(C.list(['#5c5672', '#867e9a', '#a49cb4', '#c0b8ca']), 32), gra = relva(rp('#4c8a5a'), 0.42), ver = C.list(['#7a1424', '#c82838', '#f05a50']), br = C.list(['#a8a0b8', '#e8e4ec', '#ffffff']);
    const b = tira({ meia: 128, calc: 200, asf: A, trilhas: [-96, -32, 32, 96], passeio: (x, y, t, l) => { const a = Math.abs(t); if (a < 142) { const k = (y & 63) < 32 ? ver : br; return k[a < 136 ? 1 : a > 140 ? 0 : 2]; } return pl(x, y); }, lote: (x, y, t) => (Math.abs(t) % 60 < 6 ? pl(x, y) : gra(x, y)), guia: ['#7a1424', '#e8e4ec', '#ffffff'] });
    for (let i = 0; i < 8; i++) mancha(b, 200 + r.int(240), r.int(1024), 4 + r.int(4), 40 + r.int(60), '#0e0c18', 0.4, r);
    for (let y = 0; y < 1024; y += 64) for (const x of [254, 318, 382]) tinta(b, x, y, 4, 36, '#ffffff', 1); for (const x of [196, 440]) tinta(b, x, 0, 4, 1024, '#ffffff', 1);
    return b;
  });
  // água animada (rio e poças)
  def('agua', () => pinta(new Bmp(64, 64), (x, y) => { const n = U.fbm(x / 8, y / 8, 3, 21, 8), k = U.noise(x / 6.4, y / 4, 33, 10); return k > 0.8 ? C.of('#c4dce4') : pick(C.list(['#2c4660', '#3a5c74', '#4c748a', '#6a94a4', '#94b8c0']), n * 1.1 - 0.05, x, y, 0.8); }));

  /* cidade vista do alto, 512x512, emenda dos quatro lados: aparece longe da rua, no sobrevoo e embaixo do viaduto */
  def('fundo', () => {
    const b = new Bmp(512, 512), r = U.rng(77), rua = C.list(['#5c5868', '#6c6876', '#7c7886']), cal = C.list(['#b4a898', '#cec2ae']), gra = relva(rp('#6c9c48')), esc2 = (x, y, w, h, c, k) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = U.mod(y + j, 512) * 512 + U.mod(x + i, 512); b.px[q] = C.mix(b.px[q], c, k); } };
    pinta(b, (x, y) => { const i = x & 127, j = y & 127, c = Math.min(i, j); if (c < 24) { const m = i < 24 && j < 24; if (!m && (i < 24 ? Math.abs(i - 12) < 1 && (y & 15) < 8 : Math.abs(j - 12) < 1 && (x & 15) < 8)) return C.of('#e8dca0'); return rua[(ru(x, y) * 3) | 0]; } if (c < 28 || i > 123 || j > 123) return cal[(x + y) & 1]; return gra(x, y); });
    const telhado = (x, y, w, h, c) => { // telhado de quatro águas visto de cima
      const R = rp(c, 5), m = Math.min(w, h) / 2; esc2(x + 4, y + 4, w, h, '#2a2040', 0.45);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = [j, w - 1 - i, h - 1 - j, i], k = e.indexOf(Math.min(...e)), d = e[k]; let v = [4, 2, 1, 3][k]; if (d < 1) v = 0; else if (Math.abs(d - m) < 1) v = 4; else if (d % 4 === 0) v = Math.max(0, v - 1); b.px[U.mod(y + j, 512) * 512 + U.mod(x + i, 512)] = R[v]; }
    }, laje = (x, y, w, h, c) => { const R = rp(c, 5); esc2(x + 6, y + 6, w, h, '#2a2040', 0.45); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) b.set(x + i, y + j, i < 2 || j < 2 ? R[4] : i > w - 3 || j > h - 3 ? R[1] : pick(R, 0.6 + (ru(x + i, y + j) - 0.5) * 0.4, i, j)); b.rect(x + 6, y + 6, 8, 8, R[1]); b.rect(x + 7, y + 7, 6, 6, '#58a8e0'); b.rect(x + w - 16, y + h - 14, 9, 6, '#e8ecf4'); }, copa = (x, y, R) => { esc2(x - R + 2, y - R + 3, R * 2, R * 2, '#1c2040', 0.3); b.ball(x, y, R, R, rp(r.pick(['#4c9040', '#5ca848', '#3c8048', '#e8b830', '#d070a0'])), { amb: 0.3 }); };
    const T = ['#c86038', '#b85030', '#d87848', '#a84a34', '#c87850'];
    for (let by = 0; by < 4; by++) for (let bx = 0; bx < 4; bx++) {
      const X = bx * 128 + 28, Y = by * 128 + 28, k = (by * 4 + bx) % 16;
      if (k === 5) { b.rect(X + 6, Y + 14, 84, 66, (x, y) => (((x - X) >> 3) & 1 ? '#58a848' : '#68b850')); b.frame(X + 8, Y + 16, 80, 62, '#f4f8f0'); b.line(X + 48, Y + 16, X + 48, Y + 77, '#f4f8f0'); b.ring(X + 48, Y + 47, 9, 1, '#f4f8f0'); }                      // campinho
      else if (k === 10) { b.rect(X, Y, 96, 96, (x, y) => rua[(ru(x, y) * 3) | 0]); for (let i = 0; i < 9; i++) for (const y of [6, 40, 74]) { b.rect(X + 4 + i * 10, Y + y, 1, 18, '#ffffff'); if (r.chance(0.75)) { const c = r.pick(['#d84040', '#f0f0f4', '#3a70c8', '#48484e', '#e8c040']); esc2(X + 7 + i * 10, Y + y + 3, 6, 13, '#201828', 0.4); b.rect(X + 6 + i * 10, Y + y + 2, 6, 13, c); b.rect(X + 7 + i * 10, Y + y + 5, 4, 3, '#28344c'); } } } // estacionamento
      else if (k === 3 || k === 12) { b.ring(X + 48, Y + 48, 22, 5, cal[1]); for (let i = 0; i < 4; i++) b.line(X + 6 + (i & 1) * 84, Y + 6 + (i >> 1) * 84, X + 48, Y + 48, cal[1], 4); b.ball(X + 48, Y + 48, 8, 8, rp('#58b0e0')); for (let i = 0; i < 16; i++) copa(X + 6 + r.int(84), Y + 6 + r.int(84), 6 + r.int(5)); } // praça
      else if (k === 7) { for (let i = 0; i < 4; i++) { b.rect(X + 4, Y + 6 + i * 21, 88, 10, '#d8dce4'); b.rect(X + 4, Y + 16 + i * 21, 88, 11, '#7c8498'); } }                                                                              // galpão
      else if (k === 14) { laje(X + 6, Y + 6, 36, 80, '#c8c0c0'); laje(X + 54, Y + 8, 36, 36, '#b8a898'); laje(X + 52, Y + 54, 38, 34, '#d8c8a8'); }
      else for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const x = X + 3 + i * 50, y = Y + 2 + j * 32; if (r.chance(0.12)) { copa(x + 20, y + 14, 9); copa(x + 32, y + 18, 7); continue; } telhado(x + r.int(5), y + r.int(4), 26 + r.int(12), 20 + r.int(5), r.pick(T)); if (r.chance(0.3)) { b.roundRect(x + 38, y + 6, 9, 14, 3, '#f0f4f8'); b.roundRect(x + 39, y + 7, 7, 12, 3, '#48c0e8'); } else if (r.chance(0.6)) copa(x + 42, y + 8 + r.int(12), 4 + r.int(3)); }
    }
    for (let i = 0; i < 26; i++) { const v = r.chance(0.5), k = r.int(4) * 128 + (r.chance(0.5) ? 5 : 14), q = r.int(512), c = r.pick(['#e04848', '#f4f4f8', '#4a80d0', '#f0c040', '#60606c']); if (v) { b.rect(k, q, 6, 11, c); b.rect(k + 1, q + 3, 4, 3, '#28344c'); } else { b.rect(q, k, 11, 6, c); b.rect(q + 3, k + 1, 3, 4, '#28344c'); } }
    return F.quadrada(b);
  });
})(typeof window !== 'undefined' ? window : globalThis);
