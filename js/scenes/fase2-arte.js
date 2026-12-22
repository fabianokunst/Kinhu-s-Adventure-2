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
    const N = F.nev, fogC = N.c >>> 0, fr = fogC & 0xff00ff, fv = fogC & 0xff00, nk = 256 / (N.n1 - N.n0), zb = F.zb, uz = !!(o && o.zb), tz = !!(o && o.tz), rep = !!(o && o.rep), luz = o && o.luz !== undefined ? o.luz : 256, al = o && o.al !== undefined ? o.al : 16, nl = T.length - 1, tw = T[0].w, th = T[0].h, lz = cam.f / 230;
    const ya = Math.max(0, Math.ceil(my - 0.5)), yb = Math.min(H - 1, Math.ceil(My - 0.5) - 1);
    for (let y = ya; y <= yb; y++) {
      const yy = y + 0.5; let xl = 1e9, xr = -1e9;
      for (let i = 0; i < m; i++) { const j = i + 1 === m ? 0 : i + 1, a = SY[i], c = SY[j]; if (a <= yy !== c <= yy) { const x = SX[i] + ((yy - a) / (c - a)) * (SX[j] - SX[i]); if (x < xl) xl = x; if (x > xr) xr = x; } }
      const xa = Math.max(0, Math.ceil(xl - 0.5)), xb = Math.min(W - 1, Math.ceil(xr - 0.5) - 1); if (xa > xb) continue;
      let iz = z00 + (xa + 0.5) * zx + yy * zy, u = u00 + (xa + 0.5) * ux + yy * uy, v = v00 + (xa + 0.5) * vx + yy * vy;
      for (let x = xa, i = y * W + xa; x <= xb; x++, i++, iz += zx, u += ux, v += vx) {
        const d = 1 / iz; if (tz && d > zb[x]) continue; if (al < 16 && B4[((y & 3) << 2) | (x & 3)] >= al) continue;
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

  /* =======================================================
     5. O POSSANTE (o mesmo carro das cenas entre as fases) visto de trás,
     com inclinação nas curvas, rodas que viram e giram, suspensão que
     quica e as orelhas da Farofa ao vento.
     ======================================================= */
  const T = F.T = { creme: mat(['#8a6a5a', '#c8a47a', '#f0dcae', '#fff4d4', '#ffffff'], { gloss: 0.35, shine: 16, dither: 0.5 }), azul: mat(['#1c3a6a', '#2f64a0', '#4e96cc', '#86c8ec', '#d4f2ff'], { gloss: 0.35, shine: 16, dither: 0.5 }), porta: mat(['#7a2a18', '#b84a20', '#e8743a', '#ffa864', '#ffe0b0'], { gloss: 0.3, shine: 16 }), ferr: mat(['#5a2412', '#8a4018', '#b86428', '#d88c48'], { dither: 1 }), pneu: mat(['#14141c', '#24242e', '#3a3a48', '#5a5a6a'], { dither: 0.3 }), risca: mat(['#1c1c26', '#3a3a48', '#5c5c6e', '#7c7c90'], { dither: 0.2, prio: 1.3 }), cromo: mat(PAL.metal, { gloss: 0.6, shine: 16 }), luz: mat(['#8a0c18', '#d82030', '#ff5040', '#ffb090'], { gloss: 0.4, shine: 10, prio: 1.6 }), farol: mat(['#c8b070', '#fff0b0', '#ffffff'], { amb: 0.3, prio: 1.4 }), banco: mat(['#4a2018', '#7a3a24', '#a85a34', '#cc8450'], { dither: 0.4 }), inter: mat(['#1a1420', '#2a2230', '#3c3244'], { dither: 0.4 }), placa: mat(['#a8b0c0', '#e8ecf4', '#ffffff'], { amb: 0.2, prio: 1.5 }), preto: mat(['#0c0c14', '#1a1a26', '#2c2c3a', '#464658'], { gloss: 0.1 }) };
  // roda: gira (quadro do giro), dir (graus que ela vira)
  const roda = (m, x, y, z, R, larg, o = {}) => { m.part(); m.push().tr(x, y, z).ry(o.dir || 0); m.cyl(0, 0, 0, R, larg, 'x', T.pneu, T.pneu, { seg: o.seg || 16, paint: (a, b, c) => (U.mod(Math.floor((Math.atan2(b, c) / TAU) * 14 + (o.gira || 0)), 2) ? T.risca : null) }); m.part(); m.cyl(Math.sign(x) * 0.6, 0, 0, R * 0.6, larg * 0.92, 'x', o.calota || T.cromo, o.calota || T.cromo, { seg: 12 }); m.pop(); };
  /* o = { vazio, back, dir (rodas), hy (cabeça), face, rol (inclina a lataria), sobe (suspensão), gira, orelha (graus) } */
  F.possante = function (m, o = {}) {
    const X = 19, fe = (x, y, z) => U.noise(z * 0.35 + x * 0.2 + 9, y * 0.4, 5) > 0.77 && y < 14, inset = (z, y) => (y > 15 ? (y - 15) * 0.55 : 0) + (y < 8 ? (8 - y) * 0.5 : 0) + Math.max(0, Math.abs(z) - 24) * 0.55;
    for (const s of [-1, 1]) for (const z of [20, -20]) roda(m, s * 16.6, 6.6, z, 6.6, 4.6, { dir: z > 0 ? o.dir || 0 : 0, gira: o.gira || 0, seg: 18 });
    m.push().tr(0, 6 + (o.sobe || 0), 0).rz(o.rol || 0).tr(0, -6, 0);
    m.part(); m.prism([[31, 6], [32.5, 9], [31.5, 13], [27, 17], [18, 19.6], [8, 20.4], [-14, 20.4], [-24, 18.6], [-30, 14.5], [-32, 10], [-31, 6], [-20, 4.6], [20, 4.6]], -X, X, T.azul, { smooth: true, inset, paint: (x, y, z) => (fe(x, y, z) ? T.ferr : null), sidePaint: (x, y, z) => (fe(x, y, z) ? T.ferr : z < 9 && z > -7 && y > 6.5 && x < 0 ? T.porta : null) });
    for (const s of [-1, 1]) for (const z of [20, -20]) { m.part(); m.ball(s * 17.2, 9.5, z, [4.6, 8.4, 10.4], T.azul, { paint: (a, b) => (b < -0.35 ? false : null) }); }
    m.part(); m.prism([[12, 20], [7, 30], [3, 33], [-6, 34.2], [-14, 33], [-19, 29], [-22, 20]], -14.5, 14.5, T.creme, { smooth: true, inset: (z, y) => (y - 20) * 0.24, paint: (x, y, z) => (y < 30.6 && y > 21 && Math.abs(x) < 10.8 - (y - 20) * 0.12 && (z < -18 || z > 2) ? false : null), sidePaint: (x, y, z) => (y > 21.4 && y < 30.2 && ((z < 6.4 - (y - 21) * 0.55 && z > -5.6) || (z < -7.6 && z > -16.5 + (y - 21) * 0.3)) ? false : null) });
    m.part(); m.box(0, 14, -4, 28, 6, 26, T.inter); m.part(); for (const s of [-1, 1]) m.ball(s * 8.4, 19, -8, [6, 9, 2.6], T.banco);
    const PL = 'KA2'; m.part(); m.push().tr(0, 12.6, -31.6).rx(12); m.box(0, -1.2, 0, 12.4, 5, 1, T.placa, { paint: (x, y, z) => (z < -0.3 && letra(PL, (6.2 - x) / 12.4, (2.5 - y) / 5, true) ? T.preto : null) }); m.pop();
    for (const s of [-1, 1]) { m.part(); m.ball(s * 14.2, 12.4, -28.6, [3.1, 3.9, 2.4], T.luz); }
    m.part(); m.push().tr(0, 6.4, -33).rz(-3); m.limb(-17, 0, 1.6, 17, 0, 1.6, 1.6, 1.6, T.cromo); m.pop();
    m.part(); m.limb(9.5, 4.4, -29, 9.5, 4.2, -35.4, 1.3, 1.5, T.cromo, { paint: (h, a, b, c) => (h > 0.96 ? T.preto : null) });
    for (const s of [-1, 1]) { m.part(); m.ball(s * 13.4, 13.4, 27.4, [3.8, 3.8, 3], T.farol); } m.part(); m.limb(-17, 6.6, 32.6, 17, 6.6, 32.6, 1.6, 1.6, T.cromo); m.part(); m.box(0, 10, 32.4, 14, 3, 1, T.preto);
    if (!o.vazio) {
      const col = KA.human.col, HM = KA.human.M, sh = col(PAL.shirt); m.push().tr(-8.6, 15.5, 1.5).sc(0.92); m.part(); m.ball(0, 4, 0, [7.4, 6.6, 5.6], sh); for (const s of [-1, 1]) { m.part(); m.limb(s * 6.4, 7, 0, s * 6.6, 3.6, 5, 2.6, 2.2, sh); m.limb(s * 6.6, 3.6, 5, s * 3.2, 4.6, 10, 2, 1.8, HM.skin); } m.push().tr(0, 14.6, 0.6).ry(o.hy || 0).rz(o.hz || 0); KA.human.buildHead(m, Object.assign({}, KA.human.BASE, KA.look.kinhu), Object.assign({ mouth: 'smile', back: o.back, noLens: true }, o.face)); m.pop(); m.pop();
      farofa(m, o);
    }
    m.pop(); return m;
  };
  // cabeça da Farofa para fora da janela
  function farofa(m, o) {
    const DG = mat(PAL.dog, { dither: 0.6 }), DW = mat(['#b89878', '#e0c8a8', '#f8ecd8', '#ffffff'], { dither: 0.5 }), EAR = mat(['#4e2a14', '#7c481e', '#a86a30', '#cc9050']), or = o.orelha === undefined ? -60 : o.orelha;
    m.push().tr(17, 17.5, 0).ry(14).rz(-14 + (o.fz || 0)).sc(0.98); m.part(); m.limb(0, -5, -2, 0, 0, 0, 3.4, 3, DG); m.limb(0, -1.4, -0.3, 0, -1, 0.2, 3.6, 3.6, mat(['#1c3a8a', '#2e62d8', '#6a9cff'], { prio: 1.3 })); m.tr(0, 4.2, 1.4); m.part(); m.ball(0, 0, 0, [5.2, 4.9, 5], DG); m.limb(0, -1.4, 2.9, 0, -1.7, 6.6, 2.8, 2.1, DW, { paint: (q, nx, ny) => (ny > 0.55 ? DG : null) }); m.ball(0, -0.4, 8.3, [1.5, 1.2, 1.1], mat(['#120c10', '#2a2024', '#5a4a50'], { prio: 2, noLine: true, gloss: 0.4 })); m.part(); m.limb(0, -4, 6, 1.6, -5.8 - (o.lingua || 0), 3.2 - (o.lingua || 0), 1.2, 0.9, mat(['#a83050', '#e8607a', '#ff9ab0'], { prio: 1.6, noLine: true })); for (const s of [-1, 1]) { m.part(); m.ball(s * 2.3, 1.2, 4.1, [1.25, 1.45, 1], KA.human.M.pupil); }
    for (const s of [-1, 1]) { m.part(); m.push().tr(s * 3.8, 3.2, -0.6).ry(s * -30).rx(or - s * 9); m.limb(0, 0, 0, s, -3.4, 0.3, 2, 1.7, EAR, { id: m.pid }); m.limb(s, -3.4, 0.3, s * 1.2, -6.6, -0.6, 1.7, 1, EAR, { id: m.pid }); m.pop(); } m.pop();
  }
  // true se o ponto (u, v de 0 a 1) cai numa letra do texto (para pintar letreiros nos modelos)
  const lt = new Map(); function letra(s, u, v, j) { let b = lt.get(s); if (!b) { b = new Bmp(KA.font.width(s) + 4, j ? 9 : 11); b.text(s, 2, j ? 1 : 2, '#ffffff', { shadow: null }); lt.set(s, b); } const x = (u * b.w) | 0, y = (v * b.h) | 0; return x >= 0 && y >= 0 && x < b.w && y < b.h && b.px[y * b.w + x] !== 0; }
  F.letra = letra;

  /* foto em fatias: o mesmo desenho do KA.photo, revelado em tiras, uma por vez.
     Serve para preparar os carros durante a contagem e a corrida sem travar nenhum quadro. */
  function* fatiada(build, o, pronta) {
    const m = new KA.Model(); build(m); yield; const w = o.w, h = o.h, oy = o.oy, n = w * h, out = new Bmp(w, h, Math.round(o.ox), Math.round(oy)), dep = new Float32Array(n), part = new Uint16Array(n), c0 = new Uint32Array(n), nl = new Uint8Array(n); let project = null;
    const T = w > 140 ? 16 : 24; for (let y = 0; y < h; y += T) { const k = Math.min(T, h - y), i0 = y * w; m.render(Object.assign({}, o, { h: k, oy: oy - y, outline: false, lines: false, post: (b, P) => { out.px.set(b.px, i0); dep.set(P.dep, i0); part.set(P.part, i0); for (let i = 0; i < k * w; i++) { const M = P.mats[P.mat[i]]; if (M) { c0[i0 + i] = M.ramp[0]; if (M.noLine) nl[i0 + i] = 1; } } if (!y) project = P.project; } })); yield; }
    const src = out.px.slice(), lz = o.lineZ === undefined ? 1.1 : o.lineZ, viz = (a, b) => src[b] && part[b] !== part[a] && dep[b] - dep[a] > lz && !nl[b];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!src[i] || nl[i]) continue; if ((x > 0 && viz(i, i - 1)) || (x < w - 1 && viz(i, i + 1)) || (y > 0 && viz(i, i - w)) || (y < h - 1 && viz(i, i + w))) out.px[i] = C.mix(c0[i], KA.PAL.out, 0.35); }
    if (o.post) o.post(out, { dep, part, project }); out.outline('auto', { k: 0.8 }); yield; pronta(out);
  }
  F.fatiada = fatiada;

  /* giro do carro em relação à câmera: F.GIROS em graus (0 = de costas para a tela; + = virado para a direita).
     Cada um tem 3 quadros (suspensão, orelhas e rodas). F.carro(giro, quadro) escolhe o mais próximo. */
  F.EC = 1.8; F.GIROS = [-72, -46, -31, -20, -11, -4.5, 0, 4.5, 11, 20, 31, 46, 72];
  const GN = F.GIROS.length, cq = new Array(GN * 3).fill(null), Q3 = [[0.5, -46, 0], [-0.5, -70, 0.5], [0.1, -84, 1]];
  const chaveC = (i, q) => { if (i < 2 || i > GN - 3) q = 1; else if (q === 2 && Math.abs(i - (GN >> 1)) > 1) q = 0; return [i, q]; };
  const receitaC = (i, q) => { const a = F.GIROS[i], [sobe, orelha, gira] = Q3[q], v = U.clamp(a / 27, -1, 1); return [m => F.possante(m, { back: Math.abs(a) < 60, rol: -v * 3.4, sobe, orelha, gira, dir: v * 26, hy: -v * 26, lingua: q === 1 ? 0.8 : 0 }), { w: 136, h: 100, ox: 68, oy: 84, s: F.EC, yaw: 180 - a, pitch: 19, ss: 2, post: (out, P) => { out.lan = [-1, 1].map(s => P.project(s * 14.2, 12.4, -30.4)); out.esc = P.project(9.5, 4.2, -37); out.rod = [-1, 1].map(s => P.project(s * 16.6, 0.4, -20)); out.far = [-1, 1].map(s => P.project(s * 13.4, 13.4, 30)); if (Math.abs(a) < 12) { const p = P.project(0, 12.6, -32), X = Math.round(p[0]) - 9, Y = Math.round(p[1]) - 4; out.rect(X - 1, Y - 1, 20, 10, '#241c2c'); out.rect(X, Y, 18, 8, '#f4f0e4'); out.rect(X, Y, 18, 1, '#ffffff'); [...'KA2'].forEach((ch, i) => out.text(ch, X + 1 + i * 6, Y, '#2a2440', { shadow: null })); } } }]; };
  F.carroQ = (i, q) => { [i, q] = chaveC(i, q); const k = i * 3 + q; return cq[k] || (cq[k] = KA.photo(...receitaC(i, q))); };
  F.carroG = function* (i, q) { [i, q] = chaveC(i, q); const k = i * 3 + q; if (!cq[k]) yield* fatiada(...receitaC(i, q), b => { cq[k] = cq[k] || b; }); };
  F.giroI = graus => { let b = 0; for (let i = 1; i < GN; i++) if (Math.abs(F.GIROS[i] - graus) < Math.abs(F.GIROS[b] - graus)) b = i; return b; };
  // perto = os giros que aparecem o tempo todo (carga); os de derrapagem e rodopio ficam para depois
  F.carroTarefas = perto => { const L = []; for (let i = 0; i < GN; i++) for (let q = 0; q < 3; q++) { const [, z] = chaveC(i, q), m = Math.abs(i - (GN >> 1)); if (z !== q) continue; if (perto === (m < 4 && q === 1)) L.push(perto ? () => F.carroQ(i, q) : () => F.carroG(i, q)); } return L; };

  /* =======================================================
     6. TRÁFEGO: cada tipo é modelado uma vez e fotografado de poucos ângulos
     (o outro lado é a imagem espelhada). As cores trocam só a paleta.
     ======================================================= */
  const VD = mat(['#121a2e', '#22324c', '#3a5878', '#6c98b4', '#d0ecf4'], { gloss: 0.5, shine: 18, dither: 0.5 }), LV = mat(['#8a0c18', '#d82030', '#ff5040', '#ffb090'], { gloss: 0.4, shine: 10, prio: 1.8 }), LA = mat(['#a85a08', '#f0a020', '#ffd860'], { prio: 1.6 }), BR = mat(PAL.white, { dither: 0.4, gloss: 0.15 }), PT = T.preto, CR = T.cromo, FR = T.farol, PLC = T.placa, OURO = mat(['#8a4a08', '#d88a10', '#ffbf30', '#ffe890'], { gloss: 0.4 });
  F.BASE = C.list(['#6a1420', '#a82430', '#dc4840', '#f88a68', '#ffd8b8']); // rampa trocável da lataria
  const LT = mat(F.BASE, { gloss: 0.32, shine: 16, dither: 0.5 });
  F.CORES = { verm: F.BASE, azul: C.list(['#1a2a6a', '#2c4aa8', '#4a78dc', '#86b0f8', '#d4e8ff']), pra: C.list(['#4a5064', '#767e94', '#a4aec0', '#ccd4e0', '#ffffff']), bran: C.list(['#7c80a0', '#b4b8cc', '#dcdfe8', '#f4f5f8', '#ffffff']), pret: C.list(['#14141e', '#26263a', '#3c3c56', '#62627e', '#a8a8c4']), verd: C.list(['#0c3c34', '#1a6a50', '#34a06c', '#78d090', '#d0f8c8']), amar: C.list(['#7a4408', '#c07a10', '#f0b428', '#ffdc68', '#fff8c8']), roxo: C.list(['#34145c', '#5c2a94', '#8c50c8', '#bc8cec', '#ecd8ff']), lara: C.list(['#7a2c08', '#b84c10', '#f07c24', '#ffb060', '#ffe4b8']) };
  // carro genérico: perfil da lataria (base) e da cabine, com vidros pintados
  function auto(m, o) {
    const X = o.X, yb = o.yb, cab = o.cab, y1 = Math.max(...cab.map(p => p[1])), cx = X - (o.dx || 2.4), k = o.fecha || 0.2, jz = o.jz || [];
    for (const s of [-1, 1]) for (const z of o.rodas) roda(m, s * (X - 2), o.R || 6, z, o.R || 6, 4.4, { gira: o.gira || 0, seg: 14, calota: o.calota });
    m.part(); m.prism(o.base, -X, X, LT, { smooth: true, inset: (z, y) => (y > yb - 5 ? (y - yb + 5) * 0.3 : 0) + (y < 8 ? (8 - y) * 0.4 : 0) + Math.max(0, Math.abs(z) - o.L + 7) * 0.35, paint: (x, y, z) => (y < 6.6 ? PT : o.faixa && o.faixa(x, y, z)) || null, sidePaint: (x, y, z) => { if (y < 6.4) return PT; for (const r of o.rodas) if (Math.hypot(z - r, y - (o.R || 6)) < (o.R || 6) + 1.7) return PT; if (o.faixa) { const q = o.faixa(x, y, z); if (q) return q; } return Math.abs(y - yb + 4.6) < 0.4 ? CR : null; } });
    m.part(); m.prism(cab, -cx, cx, o.teto || LT, { smooth: true, inset: (z, y) => (y - yb) * k, paint: (x, y, z) => (y > yb + 1 && y < y1 - 2.4 && Math.abs(x) < cx - (y - yb) * k - 2.2 ? VD : null), sidePaint: (x, y, z) => { if (y < yb + 1.2 || y > y1 - 2.8) return null; for (const j of jz) if (Math.abs(z - j) < 1.1) return null; let a = -1e9, b = 1e9; for (let i = 0; i < cab.length; i++) { const p = cab[i], q = cab[(i + 1) % cab.length]; if (p[1] <= y !== q[1] <= y) { const zz = p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]); if (zz < 0) a = Math.max(a, zz); else b = Math.min(b, zz); } } return z > a + 2.2 && z < b - 2.2 ? VD : null; } });
    const zt = o.zt, zf = o.zf; for (const s of [-1, 1]) { m.part(); m.box(s * (X - 4.4), o.yl || yb - 4.6, zt, 5, o.hl || 4.4, 1.6, LV); m.box(s * (X - 4.4), (o.yl || yb - 4.6) - 3, zt, 5, 1.6, 1.6, LA); m.part(); m.ball(s * (X - 4.6), yb - 4.8, zf, [3.4, 2.6, 1.8], FR); m.part(); m.ball(s * (X + 1.4), yb + 2, cab[0][0] - 3, [1.8, 1.6, 1.2], o.teto || LT); }
    m.part(); m.limb(-X + 2, 7.4, zt - 0.6, X - 2, 7.4, zt - 0.6, 1.7, 1.7, o.pc || PT); m.part(); m.limb(-X + 2, 7.4, zf + 1, X - 2, 7.4, zf + 1, 1.7, 1.7, o.pc || PT); m.part(); m.box(0, 11.4, zt - 0.8, 9, 3.6, 0.8, PLC, { paint: (x, y) => (Math.abs(y) < 1 && Math.floor((x + 9) * 0.9) % 2 === 0 ? PT : null) }); m.part(); m.box(0, yb - 5, zf + 0.6, 15, 3, 0.8, PT);
    // motorista (uma cabeça atrás do vidro) e enfeites do tipo
    if (o.extra) o.extra(m); return m;
  }
  const TIPOS = F.TIPOS = {
    // hatch popular
    hatch: { L: 27, W: 17, H: 34, m: (m, g) => auto(m, { gira: g, X: 16.5, L: 27, yb: 19, rodas: [17, -17], zt: -27, zf: 27, jz: [-3], base: [[27, 6], [28, 12], [26, 16.4], [12, 19], [-25, 19.6], [-27.6, 16], [-27.4, 6]], cab: [[13, 19], [5, 31.6], [0, 33], [-18, 33], [-23, 30], [-26, 19]], yl: 15 }) },
    // sedã comportado
    seda: { L: 32, W: 17.5, H: 33, m: (m, g) => auto(m, { gira: g, X: 17, L: 32, yb: 18.4, rodas: [20, -20], zt: -32, zf: 32, jz: [0], pc: CR, base: [[32, 6], [33, 12], [31, 15.8], [16, 18.4], [-20, 18.8], [-31, 18], [-32.6, 13], [-32, 6]], cab: [[16, 18.4], [7, 30.4], [2, 32], [-10, 32], [-14, 30.6], [-21, 18.6]] }) },
    taxi: { L: 32, W: 17.5, H: 40, cor: 'amar', m: (m, g) => auto(m, { gira: g, X: 17, L: 32, yb: 18.4, rodas: [20, -20], zt: -32, zf: 32, jz: [0], pc: CR, faixa: (x, y, z) => (Math.abs(y - 13.4) < 1.8 && Math.floor(z / 3.4 + (y > 13.4 ? 1 : 0)) % 2 === 0 && Math.abs(x) > 14 ? PT : null), base: [[32, 6], [33, 12], [31, 15.8], [16, 18.4], [-20, 18.8], [-31, 18], [-32.6, 13], [-32, 6]], cab: [[16, 18.4], [7, 30.4], [2, 32], [-10, 32], [-14, 30.6], [-21, 18.6]], extra: q => { q.part(); q.box(0, 34.4, -2, 13, 5, 4.6, BR, { paint: (x, y, z) => (Math.abs(z) > 2 && letra('TÁXI', 0.5 - (x / 13) * Math.sign(-z) * -1 * -1, 0.5 - y / 5) ? PT : null) }); } }) },
    // perua redondinha, dois tons
    perua: { L: 30, W: 18, H: 43, m: (m, g) => auto(m, { gira: g, X: 17.5, L: 30, yb: 21, dx: 1.2, fecha: 0.12, rodas: [19, -18], zt: -30.4, zf: 30, jz: [10, -1, -12], teto: BR, yl: 14, hl: 5, base: [[29.4, 6], [31, 12], [30, 21], [-29.6, 21], [-30.8, 12], [-30, 6]], cab: [[30, 21], [26, 33], [21, 40], [12, 42], [-22, 42], [-28, 39], [-30, 21]] }) },
    // caminhãozinho de feira carregado de melancia
    melanc: { L: 38, W: 20, H: 48, cor: 'verd', m: (m, g) => { auto(m, { gira: g, X: 18.5, L: 38, yb: 20, rodas: [25, -16, -26], zt: -37, zf: 38, yl: 9, hl: 3, R: 7, base: [[37, 7], [39, 13], [37.4, 20], [16, 20.4], [-36, 13.6], [-37, 7]], cab: [[37, 20], [32, 38], [28, 40], [18, 40], [16, 20]] }); const md = mat(PAL.wood, { dither: 0.6 }), r = U.rng(5); m.part(); m.box(0, 15, -10, 40, 3, 54, md); for (const s of [-1, 1]) { m.part(); for (let i = 0; i < 3; i++) m.box(s * 19.6, 20 + i * 5, -10, 1.6, 3.4, 54, md); } m.part(); m.box(0, 25, 16.6, 38, 18, 1.6, md); const cs = mat(['#123c24', '#1f6a34', '#3c9a48', '#84d068'], { gloss: 0.35, dither: 0.4 }), cl = mat(['#4c9a50', '#84c868', '#c4ec98'], { dither: 0.4 }); for (let i = 0; i < 22; i++) { const n = i % 4, l = (i / 4) | 0, x = -13.4 + n * 9 + (l & 1) * 3.6 - 1.4, z = -32 + l * 8.4, y = 21 + (i > 7 && i < 20 ? 4 : 0) + r() * 3; m.part(); m.ball(x, y, z, 5.6, cs, { paint: (a, b, c) => (Math.abs(Math.sin(Math.atan2(c, a) * 4 + b)) < 0.36 ? cl : null) }); } m.part(); m.push().tr(0, 13.4, -37.6).rx(-68); m.box(0, 5, 0, 38, 11, 1.4, md, { paint: (x, y, z) => (letra('FRÁGIL', 0.5 - x / 30, 0.5 - y / 8) ? BR : null) }); m.pop(); } },
    // carro da pamonha: perua com alto-falantes e uma espiga gigante no teto
    pamonha: { L: 30, W: 18, H: 60, cor: 'amar', m: (m, g) => { TIPOS.perua.m(m, g); const esp = mat(['#b87008', '#f0b020', '#ffe060', '#fffbc0'], { gloss: 0.3, dither: 0.3 }), esc2 = mat(['#c88410', '#e8a818'], { dither: 0.2 }), pl = mat(PAL.leaf, { dither: 0.6 }); m.part(); m.limb(0, 49, -16, 0, 50, 15, 6.4, 3.6, esp, { paint: (h, nx, ny) => ((Math.floor(h * 13) + Math.floor(Math.atan2(ny, nx) * 3.4)) % 2 ? esc2 : null) }); for (const s of [-1, 1]) { m.part(); m.limb(s * 3, 46, -18, s * 8, 51, 0, 4.4, 1, pl); } m.part(); m.limb(0, 45, -18, 0, 44.4, 4, 5, 2.4, pl); for (const s of [-1, 1]) { m.part(); m.push().tr(s * 12.6, 45.6, -20); m.cyl(0, 0, 0, 1.8, 7, 'z', CR); for (let i = 0; i < 4; i++) m.cyl(0, 0, -3 - i * 1.3, 2.4 + i * 1.1, 1.6, 'z', BR, i === 3 ? PT : BR, { seg: 14 }); m.pop(); } m.part(); m.box(0, 29, -30.4, 27, 9, 1, BR, { paint: (x, y, z) => (letra('PAMONHA', 0.5 + x / 26 * -1, 0.5 - y / 8) ? LV : Math.abs(y) > 3.9 ? LV : null) }); } },
    // ônibus da linha 404
    onibus: { L: 62, W: 23, H: 74, cor: 'azul', m: (m, g) => {
      const X = 21.5; for (const s of [-1, 1]) for (const z of [36, -34]) roda(m, s * (X - 2.4), 8.4, z, 8.4, 5, { gira: g, seg: 16 });
      const lado = (x, y, z) => { if (y < 8) return PT; for (const r of [36, -34]) if (Math.hypot(z - r, y - 8.4) < 10.6) return PT; if (y > 35 && y < 53 && Math.abs(z) < 57 && U.mod(z + 6, 13) > 1.6) return VD; if (y > 17 && y < 24) return BR; if (x > 0 && y > 9 && y < 53 && (Math.abs(z - 50) < 5 || Math.abs(z + 8) < 5)) return Math.abs(U.mod(z, 5) - 2.5) < 0.5 ? PT : VD; return null; };
      m.part(); m.prism([[60, 6], [62, 12], [61, 50], [58, 60], [52, 63], [-56, 63], [-61, 59], [-62, 12], [-61, 6]], -X, X, LT, { smooth: true, inset: (z, y) => (y > 56 ? (y - 56) * 0.5 : 0) + (Math.abs(z) > 58 ? (Math.abs(z) - 58) * 0.5 : 0), sidePaint: lado, paint: (x, y, z) => { if (y < 8) return PT; if (z > 40) return y > 28 && y < 53 && Math.abs(x) < 18.6 ? VD : y > 53.6 && y < 61 && Math.abs(x) < 16 ? (letra('404 VILA LONGE', 0.5 + x / 32, (61 - y) / 7.4) ? LA : PT) : null; if (z < -40) { if (y > 37 && y < 53 && Math.abs(x) < 17) return VD; if (y > 53.6 && y < 61 && Math.abs(x) < 15) return letra('404', 0.5 - x / 16, (61 - y) / 7.4) ? LA : PT; if (y > 17 && y < 24) return BR; if (y > 25.4 && y < 35 && Math.abs(x) < 16) return letra('SEMPRE CABE +1', 0.5 - x / 32, (34.4 - y) / 8.6) ? BR : null; if (y > 9 && y < 16.4 && Math.abs(x) < 11) return Math.abs(U.mod(y, 2.4) - 1.2) < 0.6 ? PT : null; } return null; } });
      for (const s of [-1, 1]) { m.part(); m.box(s * 17, 13, -62, 5, 8, 1.6, LV); m.part(); m.box(s * 17, 13, 62, 6, 5, 1.6, FR); m.part(); m.limb(s * 21, 50, 60, s * 25, 46, 64, 0.8, 0.8, PT); m.box(s * 25.4, 42, 64, 3, 8, 1.6, PT); } m.part(); m.limb(-X + 1, 8.6, -62.6, X - 1, 8.6, -62.6, 1.8, 1.8, PT); m.limb(-X + 1, 8.6, 62.6, X - 1, 8.6, 62.6, 1.8, 1.8, PT); m.part(); m.box(0, 65, -20, 24, 4, 26, BR);
    } },
    // motoboy: nunca para, nunca freia
    moto: { L: 18, W: 8, H: 42, m: (m, g) => {
      const HM = KA.human.M, cap = LT, jq = mat(['#14182c', '#263050', '#40507c', '#6c80ac'], { dither: 0.4 }); for (const z of [14, -14]) { m.part(); m.cyl(0, 6.4, z, 6.4, 3.4, 'x', T.pneu, T.pneu, { seg: 16, paint: (a, b, c) => (U.mod(Math.floor((Math.atan2(b - 0, c) / TAU) * 12 + g), 2) ? T.risca : null) }); m.part(); m.cyl(0, 6.4, z, 3.2, 3.8, 'x', CR, CR, { seg: 10 }); }
      m.part(); m.limb(0, 10, -10, 0, 13, 10, 3.4, 3.8, LT); m.ball(0, 16.4, 5, [4, 3.4, 6], LT); m.part(); m.limb(0, 16, -12, 0, 16, 0, 2.6, 2.8, PT); m.part(); m.limb(-8, 23, 10, 8, 23, 10, 0.9, 0.9, CR); m.limb(0, 7, 14, 0, 22, 10, 1.3, 1.1, CR); m.part(); m.ball(0, 18.4, 13.4, [3, 3, 2], FR); m.part(); m.box(0, 13.6, -17, 5, 2.4, 1.6, LV); m.part(); m.limb(5, 7, -4, 5, 9, -18, 1.4, 1.7, CR);
      for (const s of [-1, 1]) { m.part(); m.limb(s * 3.4, 17, -5, s * 6.4, 14.4, 5, 3, 2.6, HM.jeans); m.limb(s * 6.4, 14.4, 5, s * 5, 7, 2, 2.6, 2, HM.jeans); m.part(); m.limb(s * 5.4, 28.4, -3, s * 8.4, 23, 1, 2.4, 2, jq); m.limb(s * 8.4, 23, 1, s * 7, 23.4, 9, 2, 1.7, jq); }
      m.part(); m.limb(0, 17, -5, 0, 28, -3, 5, 5.6, jq); m.part(); m.ball(0, 37, -1, [6.2, 6.4, 6.6], cap, { paint: (x, y, z) => (z > 0.5 && y < 0.3 && y > -0.4 ? VD : Math.abs(x) < 0.16 && z < 0.4 ? BR : null) });
      m.part(); m.box(0, 26, -14.4, 16, 16, 12, mat(['#7a1420', '#c02838', '#f05850', '#ffa088'], { dither: 0.4 }), { paint: (x, y, z) => (z < -5 && (letra('JÁ', 0.5 - x / 13, 0.5 - (y - 3) / 9) || letra('VAI', 0.5 - x / 15, 0.5 - (y + 4) / 8)) ? BR : Math.abs(y) > 7 || Math.abs(x) > 7.2 ? PT : null) });
    } },
  };
  // ângulos fotografados (graus de giro em relação a quem olha; 0 = de costas) e escala
  F.EV = 1.5; const GV = F.GV = [0, 12, 26, 43, 66, 90, 114, 137, 154, 168, 180];
  const vq = new Map();
  const receitaV = (tipo, i, q) => { const T2 = TIPOS[tipo], L = Math.hypot(T2.L, T2.W), w = Math.ceil((2 * L + 8) * F.EV), h = Math.ceil((T2.H + L * 0.6 + 8) * F.EV), oy = Math.ceil((T2.H + 5) * F.EV); return [m => T2.m(m, q), { w, h, ox: w / 2, oy, s: F.EV, yaw: 180 - GV[i], pitch: 14, ss: 2, post: (o, P) => { o.lan = [-1, 1].map(s => (GV[i] < 90 ? P.project(s * (T2.W - 4), 13, -T2.L) : P.project(s * (T2.W - 4), 14, T2.L))); } }]; };
  const reveladaV = p => { const b = p.trim(); b.lan = p.lan.map(v => [v[0] - p.ox, v[1] - p.oy]); return b; };
  F.veic = (tipo, i, cor, q = 0) => {
    const k = tipo + i + cor + q; let b = vq.get(k); if (b) return b;
    if (cor === 'verm') b = reveladaV(KA.photo(...receitaV(tipo, i, q))); else { const b0 = F.veic(tipo, i, 'verm', q); b = b0.swapRamp(F.CORES.verm, F.CORES[cor]); b.lan = b0.lan; }
    vq.set(k, b); return b;
  };
  F.veicG = function* (tipo, i) { const k = tipo + i + 'verm0'; if (!vq.has(k)) yield* fatiada(...receitaV(tipo, i, 0), p => { if (!vq.has(k)) vq.set(k, reveladaV(p)); }); };
  // escolhe a foto para o ângulo (radianos): devolve [i, espelha]
  F.angV = a => { a = U.angDiff(0, a) / DEG; const f = a < 0, q = Math.abs(a); let b = 0; for (let i = 1; i < GV.length; i++) if (Math.abs(GV[i] - q) < Math.abs(GV[b] - q)) b = i; return [b, f]; };

  /* ---------- a LIMUSINE do Sr. Catraca ---------- */
  const NEG = mat(['#0e0a1a', '#1c1630', '#34284e', '#5a4680', '#b098d8'], { gloss: 0.55, shine: 22, dither: 0.5 }), VLIM = mat(['#1a0c10', '#3a1620', '#6a2430', '#b04a48', '#ffb890'], { gloss: 0.5, shine: 18, dither: 0.5 });
  TIPOS.limo = { L: 58, W: 22, H: 40, m: (m, g) => {
    const X = 20.5; for (const s of [-1, 1]) for (const z of [40, -36]) roda(m, s * (X - 2), 7, z, 7, 5, { gira: g, seg: 16, calota: OURO });
    m.part(); m.prism([[57, 7], [59, 12], [57, 17], [30, 21], [-40, 21.6], [-54, 20.4], [-58, 15], [-57, 7]], -X, X, NEG, { smooth: true, inset: (z, y) => (y > 16 ? (y - 16) * 0.35 : 0) + (y < 9 ? (9 - y) * 0.4 : 0) + Math.max(0, Math.abs(z) - 50) * 0.4, paint: (x, y) => (y < 7.4 ? PT : null), sidePaint: (x, y, z) => { if (y < 7.2) return PT; for (const r of [40, -36]) if (Math.hypot(z - r, y - 7) < 8.8) return PT; return Math.abs(y - 13.4) < 0.7 ? OURO : null; } });
    m.part(); m.prism([[30, 21], [20, 32], [14, 34], [-34, 34], [-40, 32], [-48, 21.4]], -(X - 2.6), X - 2.6, NEG, { smooth: true, inset: (z, y) => (y - 21) * 0.22, paint: (x, y, z) => (y > 22.4 && y < 31.6 && Math.abs(x) < 14.6 - (y - 21) * 0.2 ? VLIM : null), sidePaint: (x, y, z) => (y > 22.6 && y < 31.4 && z < 24 - (y - 21) * 0.7 && z > -43 + (y - 21) * 0.5 && U.mod(z + 3, 17) > 1.8 ? VLIM : null) });
    m.part(); m.box(0, 34.2, -14, 21, 1.4, 21, OURO); m.box(0, 34.6, -14, 17.6, 1.2, 17.6, T.inter); // teto solar
    for (const s of [-1, 1]) { m.part(); m.box(s * 14.8, 15.4, -57, 7, 4.4, 1.6, LV); m.part(); m.ball(s * 14.6, 14, 57, [4, 3.2, 2], FR); m.part(); m.ball(s * 21.4, 23, 24, [2, 1.8, 1.4], OURO); m.part(); m.limb(s * 15, 19, 50, s * 15, 32, 50, 0.6, 0.6, CR); m.part(); m.box(s * 15 - 0.4, 29, 46, 0.8, 5.4, 8, LV); }
    m.part(); m.limb(-X + 1, 8, -58, X - 1, 8, -58, 2, 2, OURO); m.part(); m.limb(-X + 1, 8, 58.6, X - 1, 8, 58.6, 2, 2, OURO); m.part(); m.box(0, 12, -58, 17, 5, 1, PLC, { paint: (x, y, z) => (z < 0 && letra('CHEFE', 0.5 - x / 16.4, 0.5 - y / 4.8, true) ? PT : null) }); m.part(); m.box(0, 13, 58, 18, 6, 1.4, OURO, { paint: (x) => (U.mod(x, 3) < 1.4 ? PT : null) });
    m.part(); m.limb(0, 19, 56, 0, 24, 57, 0.9, 0.9, OURO); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + Math.PI / 2; m.limb(0, 25, 57, cos(a) * 4, 25 + sen(a) * 4, 57, 0.8, 0.9, OURO, { id: m.pid }); }
  } };
  // Sr. Catraca da cintura para cima, no teto solar. estados: costas, ri, mira (cone), joga, multa, raiva, tonto
  const coneM = (m, k = 1) => { const L2 = mat(['#8a2408', '#d04a10', '#ff7a28', '#ffb070'], { dither: 0.3 }); m.part(); m.box(0, 0.8, 0, 11 * k, 1.6, 11 * k, PT); m.part(); m.limb(0, 1.4 * k, 0, 0, 14 * k, 0, 4.2 * k, 0.9 * k, L2, { paint: h => ((h > 0.3 && h < 0.5) || (h > 0.68 && h < 0.84) ? BR : null) }); };
  const PAPEL = mat(['#b8b4c8', '#e8e4f0', '#ffffff'], { amb: 0.15, dither: 0.2 }), TXP = mat(['#c02838'], { flat: true, noLine: true, prio: 2 });
  const CP = {
    costas: [180, k => ({ aR: [-14, 34, 92], aL: [-14, 34, 92], twist: k * 3, face: { spin: k * 24, back: true } })],
    ri: [0, k => ({ y: k * 1.2, lean: -8 + k * 6, aR: [40, 10, 100], aL: [40, 10, 100], face: { mouth: 'scream', eyes: 'happy', spin: k * 40 } })],
    mira: [0, k => ({ lean: -6, aR: [160, 24, 14 + k * 8], aL: [150, 30, 20], armK: 1.1, propR: m => { m.push().rx(180).tr(3, 1, 0); coneM(m, 0.9); m.pop(); }, face: { mouth: 'open', eyes: 'angry', spin: k * 30, led: 'amarelo' } })],
    joga: [0, k => ({ lean: 22, aR: [70, 10, 6], aL: [60, 20, 10], armK: 1.15, face: { mouth: 'open', eyes: 'angry', spin: 60 + k * 30 } })],
    multa: [0, k => ({ lean: -4, aR: [150, 34, 16 + k * 14], aL: [150, 34, 30 - k * 14], armK: 1.1, propR: m => { for (let i = 0; i < 3; i++) { m.part(); m.push().rz(i * 16 - 16).tr(0, -6, i * 0.7); m.box(0, 0, 0, 7, 9, 0.5, PAPEL, { paint: (x, y) => (Math.abs((y * 1.6) % 3) < 0.9 && Math.abs(x) < 2.6 ? TXP : null) }); m.pop(); } }, propL: m => { for (let i = 0; i < 2; i++) { m.part(); m.push().rz(i * 18 - 9).tr(0, -6, i * 0.7); m.box(0, 0, 0, 7, 9, 0.5, PAPEL); m.pop(); } }, face: { mouth: 'open', eyes: 'happy', spin: k * 40 } })],
    raiva: [0, k => ({ y: k, lean: 6, aR: [150 + k * 20, 16, 40], aL: [150 - k * 20, 16, 40], face: { mouth: 'scream', eyes: 'angry', spin: k * 60 } })],
    tonto: [0, k => ({ side: k ? 9 : -9, aR: [30, 40, 20], aL: [30, 40, 20], head: [0, 6, k ? 14 : -14], face: { mouth: 'open', eyes: 'x', spin: k * 60 } })],
  };
  const ctq = new Map(); F.CATR = Object.keys(CP);
  F.catraca = (n, k = 0) => { const q = n + k; let b = ctq.get(q); if (!b) { b = KA.human.sprite(KA.look.catraca, CP[n][1](k), { w: 88, h: 78, ox: 44, oy: 78 + 12 * 1.3, s: 1.3, yaw: CP[n][0], pitch: 10, ss: 2 }); b.oy = 78; ctq.set(q, b); } return b; };

  /* =======================================================
     7. RUA VIVA: árvores, postes, placas, barracas, obstáculos
     Todos na escala F.EO pixels por unidade, âncora no pé.
     ======================================================= */
  const EO = F.EO = 1.25, foto = (n, fn, o) => def(n, () => KA.photo(fn, Object.assign({ s: EO, pitch: 9, ss: 2 }, o)).trim());
  const TRC = mat(['#3a2430', '#5e3c38', '#8a5c46', '#b88460'], { dither: 0.9 });
  // copa feita de bolas com folhas claras e escuras espalhadas
  const copa = (m, cor, claro, L, tam = 1) => { const A = mat(cor, { dither: 1 }), B = mat(claro, { dither: 1 }); m.part(); const id = m.pid; for (const [x, y, z, r] of L) m.ball(x, y, z, r * tam, A, { id, paint: (a, b, c) => { const n = U.noise(a * 4.6 + x, b * 4.6 + c * 3 + y, 3); return n > 0.6 ? B : n < 0.24 ? false : null; } }); for (const [x, y, z, r] of L) m.ball(x * 0.94, y - 1, z - 2, r * tam * 0.9, A, { id }); };
  const NU = [[0, 78, 0, 21], [-19, 68, 3, 16], [19, 69, 2, 17], [-9, 90, -2, 15], [11, 91, 0, 15], [-26, 60, 0, 10], [27, 60, 0, 10], [2, 62, 11, 15]];
  foto('arv0', m => { m.limb(0, 0, 0, 1, 52, 0, 4.4, 3.2, TRC); m.limb(1, 44, 0, -15, 64, 0, 2.6, 1.6, TRC); m.limb(1, 44, 0, 16, 66, 0, 2.6, 1.6, TRC); copa(m, ['#123a30', '#1f5a3a', '#378a42', '#66b24a', '#a8dc68'], ['#2c7a3c', '#58a848', '#94d058', '#d0f088'], NU); }, { w: 90, h: 142, ox: 45, oy: 136 });
  foto('arv1', m => { m.limb(0, 0, 0, -1, 54, 0, 3.8, 2.6, TRC); m.limb(-1, 46, 0, -14, 66, 0, 2.2, 1.4, TRC); m.limb(-1, 46, 0, 14, 68, 0, 2.2, 1.4, TRC); copa(m, ['#a85a10', '#e09018', '#ffc42c', '#ffe45c', '#fffab8'], ['#e8a018', '#ffd840', '#fff48c', '#ffffd8'], NU, 0.96); }, { w: 90, h: 142, ox: 45, oy: 136 });
  foto('arv2', m => { m.limb(0, 0, 0, 1, 54, 0, 3.8, 2.6, TRC); m.limb(1, 46, 0, -14, 66, 0, 2.2, 1.4, TRC); m.limb(1, 46, 0, 14, 68, 0, 2.2, 1.4, TRC); copa(m, ['#5a2068', '#9a3c90', '#d868b0', '#f8a0cc', '#ffe0ec'], ['#b04c9c', '#f084bc', '#ffc0dc', '#fff4f8'], NU, 0.96); }, { w: 90, h: 142, ox: 45, oy: 136 });
  foto('arv3', m => { const F2 = mat(['#123a30', '#1f6a3c', '#48a048', '#90d058'], { dither: 0.7 }); for (let i = 0; i < 12; i++) m.limb(sen(i * 0.3) * 2, i * 9.4, 0, sen((i + 1) * 0.3) * 2, (i + 1) * 9.4, 0, 3.4 - i * 0.1, 2.7 - i * 0.1, TRC); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, X = cos(a), Z = sen(a); m.part(); m.limb(0, 113, 0, X * 17, 123, Z * 17, 1.6, 3.2, F2, { id: m.pid }); m.limb(X * 17, 123, Z * 17, X * 33, 112, Z * 33, 3.2, 2.4, F2, { id: m.pid }); m.limb(X * 33, 112, Z * 33, X * 40, 97, Z * 40, 2.4, 0.6, F2, { id: m.pid }); } }, { w: 110, h: 172, ox: 55, oy: 166 });
  foto('arv4', m => { m.limb(0, 0, 0, 0, 30, 0, 4, 3, TRC); copa(m, ['#0c2430', '#143a3a', '#1f5a48', '#3a7c54', '#70a86c'], ['#1c5044', '#36785a', '#64a068', '#a0cc88'], [[0, 40, 0, 20], [-19, 28, 4, 16], [20, 30, 3, 17], [-8, 56, 0, 15], [12, 54, 0, 14], [0, 18, 8, 16]]); }, { w: 90, h: 94, ox: 45, oy: 88 });
  foto('moita', m => copa(m, ['#143c30', '#246a3c', '#48983f', '#88c850'], ['#3a8440', '#74b84c', '#b8e078'], [[0, 7, 0, 10], [-11, 5, 2, 8], [12, 6, 1, 8]]), { w: 56, h: 30, ox: 28, oy: 26 });
  // poste com braço de luz (o braço aponta para a direita; espelhe do outro lado)
  const CON = mat(['#4a4858', '#6e6a78', '#96929c', '#bcb6ba', '#dcd6d2'], { dither: 0.7 }), VDE = mat(['#0e3a30', '#1c5c44', '#34885c', '#70bc80'], { gloss: 0.2 }), LAMP = mat(['#ffe8a0', '#fffce0', '#ffffff'], { flat: true, amb: 1, prio: 2, noLine: true });
  foto('poste', m => { m.limb(0, 0, 0, 0, 122, 0, 2.6, 1.9, CON); m.part(); m.box(0, 116, 0, 24, 2, 2.4, TRC); for (const x of [-10, 0, 10]) m.ball(x, 118.6, 0, 1.4, VD); m.part(); m.limb(-5, 94, 0, -5, 104, 0, 4, 4, CON); m.part(); m.limb(0, 100, 0, 14, 107, 0, 1.1, 1, CON); m.limb(14, 107, 0, 27, 107, 0, 1, 1, CON); m.part(); m.ball(29, 106, 0, [5.4, 2, 2.8], CON); m.ball(29.6, 104.8, 0, [4, 1.2, 2.2], LAMP); }, { w: 66, h: 162, ox: 26, oy: 156 });
  foto('luminaria', m => { m.limb(0, 0, 0, 0, 86, 0, 2.6, 1.6, VDE); m.part(); m.ball(0, 2, 0, [6, 4, 6], VDE); for (const s of [-1, 1]) { m.part(); m.limb(0, 84, 0, s * 13, 90, 0, 1.2, 1, VDE); m.part(); m.ball(s * 14, 96, 0, [4.6, 5.6, 4.6], LAMP); m.ball(s * 14, 101.4, 0, [3.6, 1.4, 3.6], VDE); } }, { w: 52, h: 134, ox: 26, oy: 128 });
  // semáforo: 0 verde, 1 amarelo, 2 vermelho
  def('sinal', () => [0, 1, 2].map(k => KA.photo(m => { m.limb(0, 0, 0, 0, 92, 0, 2.8, 2.2, mat(['#8a6408', '#d8a018', '#ffd040', '#fff0a0'], { dither: 0.4 })); m.part(); m.limb(0, 90, 0, -76, 96, 0, 2, 1.6, CON); for (const [x, y] of [[-70, 78], [5, 58]]) { m.part(); m.box(x, y, 2, 13, 33, 7, PT); m.box(x, y, 0.6, 16, 36, 1.4, mat(['#8a6408', '#e8b020', '#ffe060'], { dither: 0.2 })); [['#0c4a28', '#20e070', '#d0ffe0', 0, -10], ['#5a3c08', '#ffc820', '#fff6c0', 1, 0], ['#4e0c14', '#ff3040', '#ffd0c0', 2, 10]].forEach(([a, b, c, i, dy]) => { m.part(); m.ball(x, y + dy, 6, [4.4, 4.4, 1.6], i === k ? mat([b, b, b], { amb: 1, prio: 2 }) : mat([a, a, '#4a4a5a'])); }); } }, { w: 126, h: 130, ox: 108, oy: 124, s: EO, pitch: 6, ss: 2 })));

  // placas de trânsito desenhadas à mão (losango amarelo, redonda, retângulo)
  const poste2 = (b, x, y, h) => { b.rect(x - 1, y, 3, h, '#8a92a8'); b.rect(x - 1, y, 1, h, '#c8d0e0'); };
  const losango = (n, fn) => def(n, () => { const b = new Bmp(46, 78, 23, 77); poste2(b, 23, 40, 37); b.poly([[23, 1], [44, 22], [23, 43], [2, 22]], '#20141c'); b.poly([[23, 3], [42, 22], [23, 41], [4, 22]], (x, y) => D.pick(C.list(['#d88a10', '#ffbf20', '#ffd850']), 0.9 - y / 60, x, y)); fn(b); return b.outline(); });
  const seta = (b, x, y, d) => { b.rect(x - 9 * d - (d < 0 ? 0 : 0), y - 2, 1, 1, '#20141c'); b.rect(Math.min(x - 8 * d, x + 4 * d), y - 2, 12, 5, '#20141c'); b.poly([[x + 3 * d, y - 8], [x + 12 * d, y + 0.5], [x + 3 * d, y + 9]], '#20141c'); };
  losango('pl:curvaD', b => seta(b, 21, 22, 1)); losango('pl:curvaE', b => seta(b, 25, 22, -1)); losango('pl:lomb', b => { b.ellipse(23, 26, 13, 7, '#20141c'); b.rect(8, 26, 30, 8, '#ffbf20'); b.rect(9, 25, 28, 2, '#20141c'); b.poly([[23, 41], [36, 28], [10, 28]], '#ffc428'); }); losango('pl:obra', b => { b.ellipse(27, 14, 3, 3, '#20141c'); b.line(25, 17, 20, 26, '#20141c', 3); b.line(20, 26, 14, 33, '#20141c', 2); b.line(20, 26, 25, 33, '#20141c', 2); b.line(24, 19, 15, 24, '#20141c', 2); b.line(12, 18, 17, 30, '#20141c'); b.poly([[26, 33], [36, 33], [31, 27]], '#20141c'); }); losango('pl:capi', b => { b.ellipse(21, 23, 10, 6, '#20141c'); b.ellipse(32, 18, 5, 4, '#20141c'); for (const x of [14, 18, 25, 29]) b.rect(x, 27, 2, 6, '#20141c'); b.rect(30, 13, 2, 2, '#20141c'); }); losango('pl:cao', b => { b.rect(13, 20, 16, 6, '#20141c'); b.rect(27, 14, 8, 7, '#20141c'); b.rect(12, 14, 2, 8, '#20141c'); for (const x of [13, 17, 24, 27]) b.rect(x, 26, 2, 6, '#20141c'); b.rect(34, 17, 3, 3, '#20141c'); }); losango('pl:ped', b => { b.ellipse(23, 12, 3, 3, '#20141c'); b.line(23, 15, 22, 24, '#20141c', 4); b.line(22, 24, 16, 33, '#20141c', 3); b.line(22, 24, 28, 33, '#20141c', 3); b.line(23, 17, 30, 23, '#20141c', 2); b.line(23, 17, 16, 22, '#20141c', 2); });
  def('pl:radar', () => { const b = new Bmp(46, 84, 23, 83); poste2(b, 23, 40, 43); b.ellipse(23, 21, 20, 20, '#20141c'); b.ellipse(23, 21, 19, 19, '#e23040'); b.ellipse(23, 21, 14, 14, '#ffffff'); b.text('60', 23, 14, '#20141c', { align: 'center', scale: 2, shadow: null }); b.rect(3, 44, 41, 12, '#20141c'); b.rect(4, 45, 39, 10, '#ffffff'); b.text('RADAR', 23, 47, '#c01c2c', { align: 'center', shadow: null }); return b.outline(); });
  // caixa do radar com olho que pisca
  foto('radar', m => { m.limb(0, 0, 0, 0, 46, 0, 2.4, 2.2, CON); m.part(); m.box(0, 56, 0, 15, 20, 11, mat(['#2a3040', '#4a566c', '#7c8aa4', '#b8c4d8'])); m.part(); m.cyl(0, 60, 6, 4.6, 2, 'z', PT, VD); m.part(); m.ball(0, 50, 5.4, [2.4, 2.4, 1.4], LV); }, { w: 34, h: 92, ox: 17, oy: 86 });
  // setas de curva: chevron vermelho e branco (0 = para a direita)
  def('chev', () => [1, -1].map(d => { const b = new Bmp(44, 50, 22, 49); poste2(b, 10, 30, 19); poste2(b, 33, 30, 19); b.rect(1, 1, 42, 30, '#20141c'); b.rect(2, 2, 40, 28, (x, y) => D.pick(C.list(['#8c1020', '#d02434', '#f04848']), 0.8 - y / 50, x, y)); for (const o of [0, 15]) { const X = d > 0 ? 6 + o : 38 - o; b.poly([[X, 4], [X + 8 * d, 4], [X + 17 * d, 16], [X + 8 * d, 28], [X, 28], [X + 9 * d, 16]], '#ffffff'); } return b.outline(); }));
  // obstáculos
  foto('cone', m => coneM(m, 1.25), { w: 30, h: 34, ox: 15, oy: 29, s: 1.5, pitch: 14 });
  foto('cavalete', m => { const ama = mat(['#a86008', '#f0b020', '#ffe060'], { dither: 0.3 }); for (const s of [-1, 1]) { m.limb(s * 15, 0, 5, s * 15, 24, 0, 1.3, 1.3, TRC); m.limb(s * 15, 0, -5, s * 15, 24, 0, 1.3, 1.3, TRC); } m.part(); for (const y of [22, 13]) m.box(0, y, 3, 40, 6, 1.6, ama, { paint: (x, yy) => (U.mod(x + yy, 10) < 5 ? PT : null) }); for (const s of [-1, 1]) { m.part(); m.ball(s * 15, 28, 1, [2.6, 3, 2.6], mat(['#c84a08', '#ff9020', '#fff0b0'], { amb: 0.3, prio: 2 })); } }, { w: 66, h: 52, ox: 33, oy: 46, s: 1.4, pitch: 12 });
  foto('tambor', m => m.cyl(0, 13, 0, 9, 26, 'y', mat(['#8a2408', '#d04a10', '#ff7a28', '#ffb070'], { gloss: 0.2, dither: 0.3 }), PT, { seg: 18, paint: (x, y) => ((y > 6 && y < 11) || (y > 17 && y < 22) ? BR : null) }), { w: 36, h: 54, ox: 18, oy: 48, s: 1.4, pitch: 14 });
  def('melancia', () => [0, 1, 2, 3, 4, 5].map(i => KA.photo(m => { const cs = mat(['#0c3020', '#1c6434', '#3c9a48', '#88d868'], { gloss: 0.4, dither: 0.4 }), cl = mat(['#4c9a50', '#90d070', '#d0f4a0'], { dither: 0.4 }); m.push().rx(-i * 60); m.ball(0, 0, 0, [11, 9, 9], cs, { paint: (a, b, c) => (Math.abs(sen(Math.atan2(c, b) * 4 + sen(a * 5) * 0.4)) < 0.4 ? cl : null) }); m.pop(); }, { w: 38, h: 34, ox: 19, oy: 17, s: 1.5, pitch: 10, ss: 2 })));
  foto('fatia', m => { const V2 = mat(['#a81c30', '#e83848', '#ff7a78'], { dither: 0.4 }), C2 = mat(['#1c6434', '#3c9a48']); m.push().rx(20); m.cyl(0, 0, 0, 10, 4, 'z', C2, V2, { seg: 20, capPaint: (x, y) => (Math.hypot(x, y) > 8.4 ? BR : U.hash2(x * 0.7, y * 0.7, 3) > 0.86 ? PT : null) }); m.pop(); }, { w: 34, h: 34, ox: 17, oy: 17, s: 1.4 });
  // capivara (e filhotes): a dona da marginal
  def('capivara', () => { const P = mat(['#4a2a1a', '#7c5032', '#ab7647', '#d2a26c', '#f0d0a0'], { dither: 1 }), E2 = mat(['#2a1812', '#48301f', '#6a4830'], { dither: 0.6 }), FO = mat(['#5a3622', '#7e5436', '#a0714a'], { dither: 0.8 }), OL = mat(['#140c12'], { flat: true, prio: 6, noLine: true }), BL = mat(['#ffffff'], { flat: true, prio: 9, noLine: true });
    return [0, 1, 2, 3].map(i => KA.photo(m => { const t = (i / 4) * TAU, b = Math.abs(sen(t)) * 0.8;
      [[-4.6, 11], [4.6, 11], [-4.6, -12], [4.6, -12]].forEach(([x, z], k) => { const s = sen(t + (k === 0 || k === 3 ? 0 : Math.PI)) * 4.4; m.part(); m.limb(x, 12, z, x, 4, z + s * 0.7, 3.4, 2.2, P); m.limb(x, 4, z + s * 0.7, x, 1.4, z + s + 1, 2.2, 1.9, E2); });
      m.part(); m.ball(0, 17.4 + b, -3, [9.8, 10.2, 18.4], P, { paint: (x, y) => (y < -0.62 ? FO : null) }); m.ball(0, 19 + b, 9, [8.2, 8.4, 9], P);
      m.part(); m.push().tr(0, 25 + b, 17).rx(8 + b * 2); m.ball(0, 0.4, 0, [6.6, 6.8, 8], P); m.limb(0, -0.6, 4, 0, -1.6, 11, 6, 5.6, P, { paint: (h, x, y, z) => (z > 0.72 || y < -0.7 ? FO : null) }); m.ball(0, 1.4, 16.4, [3.4, 2, 1.2], OL); m.part(); m.limb(-4.4, -4.4, 13, 4.4, -4.4, 13, 0.7, 0.7, E2);
      for (const s of [-1, 1]) { m.part(); m.ball(s * 4.6, 6.8, -4, [1.8, 2.6, 1.4], E2); m.part(); m.ball(s * 5.7, 3.4, 5, [1.6, 1.5, 1.8], OL); m.ball(s * 6.4, 4.2, 5.4, [0.9, 0.7, 0.8], BL); } m.pop(); }, { w: 82, h: 58, ox: 39, oy: 52, s: 1.34, yaw: 72, pitch: 9, ss: 3 })); });
  def('pombo', () => [0, 1, 2].map(i => KA.photo(m => { const P = mat(['#3a3e54', '#5e6480', '#8c94ac', '#c0c8d8'], { dither: 0.5 }), ro = mat(['#4a2a6a', '#5a8a6a', '#8ac08a']); m.ball(0, 7, 0, [4, 4, 7], P); m.part(); m.ball(0, 11, 6, [2.6, 3.4, 2.6], ro); m.ball(0, 14, 7.4, 2.6, P); m.limb(0, 13.6, 9.4, 0, 13, 11.4, 0.9, 0.4, LA); if (i) for (const s of [-1, 1]) { m.part(); m.limb(s * 3, 9, 0, s * 13, i === 1 ? 18 : 3, -1, 3, 1.4, P); } else for (const s of [-1, 1]) m.limb(s * 1.4, 3, 0, s * 1.4, 0, 0, 0.6, 0.6, LV); }, { w: 44, h: 34, ox: 22, oy: 30, s: 1.4, yaw: 60, pitch: 10, ss: 2 })));
  // mobiliário
  foto('orelhao', m => { const L2 = mat(['#8a2c08', '#d85a10', '#ff8c28', '#ffc070', '#ffe8c0'], { gloss: 0.4, dither: 0.5 }); m.limb(0, 0, -6, 0, 40, -6, 2, 2, CON); m.part(); m.ball(0, 50, 0, [14, 18, 13], L2, { paint: (x, y, z) => (z > 0.25 && y < 0.62 ? false : z > 0.1 && y < 0.66 ? BR : null) }); m.part(); m.ball(0, 50, -3, [12, 16, 9], mat(['#4a1808', '#7a2c10', '#a84818']), { paint: (x, y, z) => (z > 0 ? false : null) }); m.part(); m.box(0, 47, -4, 9, 14, 5, mat(['#1c3a6a', '#2c62b0', '#6aa0e8'])); m.part(); m.limb(-3, 52, 0, -3, 44, 0, 1.4, 1.4, PT); }, { w: 48, h: 96, ox: 24, oy: 90, yaw: 138 });
  foto('banca', m => { const V3 = mat(['#0e3a4a', '#1c6480', '#3c94b4', '#88ccdc']), R = U.rng(3), cs = ['#d84040', '#f0c030', '#58b058', '#4878d8', '#d868a8', '#f4f4f8'].map(c => mat(c, { dither: 0.2 })); m.box(0, 27, 0, 62, 54, 34, V3); m.part(); m.box(0, 56, 4, 70, 4, 46, mat(['#a81828', '#e04040', '#ff9080'])); m.part(); m.box(0, 27, 17.4, 54, 40, 1, PT, { paint: (x, y, z) => { if (z < 0.2) return null; const i = Math.floor((x + 27) / 9), j = Math.floor((y + 20) / 10); return U.mod(x + 27, 9) < 1 || U.mod(y + 20, 10) < 1 ? null : cs[(U.hash2(i, j, 4) * 6) | 0]; } }); m.part(); m.box(0, 62, 14, 50, 9, 2, BR, { paint: (x, y, z) => (z > 0.4 && letra('JORNAL DE ONTEM', 0.5 + x / 49, 0.5 - y / 8.6) ? PT : null) }); }, { w: 104, h: 98, ox: 52, oy: 88, yaw: -16 });
  foto('pontoOn', m => { for (const s of [-1, 1]) m.limb(s * 30, 0, -8, s * 30, 54, -8, 1.8, 1.8, CR); m.part(); m.box(0, 56, 0, 74, 4, 28, mat(['#14306a', '#2c5cb0', '#70a4e8'])); m.part(); m.box(0, 28, -9, 60, 34, 1.4, VD); m.part(); m.box(0, 13, -2, 50, 3, 10, TRC); m.part(); m.box(24, 34, 0, 12, 34, 1.6, BR, { paint: (x, y) => (Math.abs(x) < 4.4 && U.mod(y, 5) < 1.6 ? LV : null) }); m.part(); m.box(0, 62, 6, 46, 9, 2, mat(['#ffbf30', '#ffe890']), { paint: (x, y, z) => (z > 0.4 && letra('AGORA VEM', 0.5 + x / 44, 0.5 - y / 8.6) ? PT : null) }); }, { w: 108, h: 100, ox: 54, oy: 90, yaw: -20 });
  foto('cacamba', m => { const A = mat(['#7a3c08', '#c87010', '#f0a830', '#ffd878'], { dither: 0.8 }); m.prism([[16, 2], [26, 22], [-26, 22], [-16, 2]], -17, 17, A); m.part(); for (let i = 0; i < 9; i++) m.ball(-12 + (i % 4) * 8, 23 + (i % 3) * 2, -16 + i * 4, [6, 4, 6], CON); m.part(); m.limb(5, 22, 0, 16, 44, 6, 1.4, 1.2, TRC); }, { w: 82, h: 74, ox: 41, oy: 66, yaw: 60 });
  foto('lixeira', m => { m.cyl(0, 11, 0, 6.4, 20, 'y', VDE, PT, { seg: 14 }); m.part(); m.ball(0, 23, 0, [7.4, 4, 7.4], VDE); }, { w: 26, h: 44, ox: 13, oy: 38 });
  const barraca = (n, c1, frutas, nome) => foto(n, m => { const A = mat(c1, { dither: 0.3 }); for (const s of [-1, 1]) for (const z of [-11, 13]) m.limb(s * 30, 0, z, s * 30, 52, z, 1.3, 1.3, TRC); m.part(); m.box(0, 13, 4, 62, 20, 24, mat(PAL.wood, { dither: 0.6 })); const r = U.rng(n.length * 7 + nome.length); for (let i = 0; i < 18; i++) { m.part(); m.ball(-26 + (i % 9) * 6.5, 25 + ((i / 9) | 0) * 2.4, 12 - ((i / 9) | 0) * 7, 3.8, frutas[(((i % 9) / 3) | 0) % frutas.length]); } m.part(); m.prism([[24, 47], [22, 52], [0, 64], [-18, 54], [-18, 50]], -36, 36, A, { paint: (x) => (U.mod(x + 36, 14.4) < 7.2 ? BR : null) }); m.part(); for (let i = 0; i < 10; i++) m.ball(-32.4 + i * 7.2, 47, 23.6, [3.6, 3, 1], i & 1 ? BR : A); m.part(); m.box(0, 13, 16.6, 44, 11, 1, BR, { paint: (x, y, z) => (z > 0.2 && letra(nome, 0.5 + x / 43, 0.5 - y / 10.4) ? LV : null) }); }, { w: 104, h: 92, ox: 52, oy: 82, yaw: 0, pitch: 12 });
  const fr = (a, o) => mat(a, Object.assign({ gloss: 0.3, dither: 0.4 }, o)); barraca('barr0', ['#8a1020', '#d02c38', '#ff7068'], [fr(['#8a2408', '#e06018', '#ffa850']), fr(['#6a1018', '#c82838', '#ff8070']), fr(['#a87010', '#f0c028', '#fff0a0'])], 'FRUTAS'); barraca('barr1', ['#0e4a3a', '#1f8a54', '#70d080'], [fr(['#1c5a28', '#48a040', '#b0e070']), fr(['#6a1018', '#c82838', '#ff8070']), fr(['#5a2a6a', '#9050b0', '#d0a0e0'])], 'VERDURAS'); barraca('barr2', ['#8a4a08', '#f0a018', '#ffe070'], [fr(['#8a4a10', '#d89030', '#ffd888']), fr(['#a86018', '#e8b050', '#fff0b8'])], 'PASTEL'); barraca('barr3', ['#14306a', '#2c62c0', '#80b4f8'], [fr(['#5a687c', '#98a8bc', '#e0e8f4']), fr(['#a84a50', '#e88890', '#ffd0d0'])], 'PEIXE (?)');
  // outdoor com propaganda duvidosa
  const outdoor = (n, cores, lin, c, c2) => def(n, () => { const b = new Bmp(150, 128, 75, 127); for (const x of [28, 122]) { b.rect(x - 3, 60, 7, 68, '#2a2438'); b.rect(x - 2, 60, 4, 68, '#5c5674'); b.rect(x - 2, 60, 1, 68, '#8a84a8'); } b.rect(0, 0, 150, 68, '#20141c'); b.rect(1, 1, 148, 66, '#8a84a8'); b.gradV(4, 4, 142, 60, cores); for (let i = 0; i < 5; i++) { b.rect(22 + i * 26, 68, 4, 3, '#ffe49a'); } lin.forEach(([s, y, k]) => { const col = k === 2 ? c2 : c; b.text(s, 75, y, col, { align: 'center', scale: k === 3 ? 2 : 1, shadow: '#20141c' }); }); return b; });
  outdoor('out0', ['#ffe070', '#ff9a30', '#e0502c'], [['CURSO DE', 9], ['HOME OFFICE', 21, 3], ['AULAS 100% PRESENCIAIS', 46, 2]], '#ffffff', '#fff6c0'); outdoor('out1', ['#2a1a5a', '#5a3aa0', '#a070d8'], [['COLCHÕES SONECA', 10, 2], ['+5 MINUTOS', 25, 3], ['(FECHADO: DORMINDO)', 50]], '#ffffff', '#ffe070'); outdoor('out2', ['#0a3a5a', '#1c7ca0', '#70d0d8'], [['TRAMPO S.A.', 9, 2], ['VISTA A CAMISA', 24], ['(DESCONTADA DO SALÁRIO)', 38, 2], ['VAGAS: 1', 51]], '#ffffff', '#ffe49a'); outdoor('out3', ['#5a0c18', '#c02838', '#ff8060'], [['PIZZARIA DO TIO', 10, 2], ['EM 30 MINUTOS', 24], ['OU EM 90', 37, 3], ['DEPENDE DO TRÂNSITO', 55]], '#ffffff', '#ffe070');

  /* pórtico verde de rodovia por cima da rua: linhas de texto */
  def('portico', () => [['CENTRO ▲', 'TRAMPO S.A. ▲', 'CASA (SAUDADE) ▼'], ['MARGINAL ▲', 'RETORNO: 40 KM', 'DESISTIR ►'], ['TRAMPO S.A. ▲', 'ÚLTIMA VAGA', 'A 1 KM']].map(L => { const w = 330, b = new Bmp(w, 150, w / 2, 149); for (const x of [6, w - 12]) { b.rect(x, 20, 8, 130, '#20141c'); b.rect(x + 1, 21, 6, 129, '#7a849c'); b.rect(x + 1, 21, 2, 129, '#c8d0e0'); } b.rect(4, 22, w - 8, 12, '#20141c'); b.rect(5, 23, w - 10, 10, (x, y) => ((x + y) % 12 < 2 || (x - y + 400) % 12 < 2 ? '#c8d0e0' : '#4c566c')); [[22, 124], [184, 124]].forEach(([x, q], i) => { b.roundRect(x, 6, q, 48, 4, '#20141c'); b.roundRect(x + 1, 7, q - 2, 46, 3, '#ffffff'); b.roundRect(x + 3, 9, q - 6, 42, 2, i ? '#1c4a9a' : '#0c6a48'); if (i) { b.text(L[1], x + q / 2, 18, '#ffffff', { align: 'center', shadow: null }); b.text(L[2], x + q / 2, 33, '#ffe49a', { align: 'center', shadow: null }); } else b.text(L[0], x + q / 2, 19, '#ffffff', { align: 'center', shadow: null, scale: KA.font.width(L[0]) * 2 < q - 8 ? 2 : 1 }); }); return b; }));
  /* portal do checkpoint: relógio de ponto gigante. 0 = vermelho, 1 = batido (verde) */
  def('portal', () => [0, 1].map(k => { const w = 340, b = new Bmp(w, 160, w / 2, 159), R = C.list(k ? ['#0a3a24', '#187848', '#30b068', '#90f0a8'] : ['#6a1018', '#b02430', '#e84848', '#ffa088']); for (const x of [4, w - 26]) { b.rect(x, 30, 22, 130, PAL.out); b.rect(x + 1, 31, 20, 129, (i, j) => (((i + j) >> 4) & 1 ? C.of('#ffffff') : R[2])); b.rect(x + 1, 31, 3, 129, (i, j) => (((i + j) >> 4) & 1 ? C.of('#ffffff') : R[3])); b.rect(x + 17, 31, 4, 129, (i, j) => (((i + j) >> 4) & 1 ? C.of('#b8c0d8') : R[1])); } b.rect(2, 18, w - 4, 38, PAL.out); b.rect(3, 19, w - 6, 36, (x, y) => D.pick(R, 0.86 - (y - 19) / 46, x, y)); b.rect(6, 22, w - 12, 2, R[3]); const t = KA.big(k ? 'PONTO BATIDO!' : 'BATA O PONTO', { h: 18, th: 0.26, gap: 0.22, fill: ['#ffffff', '#fff0b0', '#ffc840'], ext: [C.dark(R[0], 0.2)] }); b.paste(t, 188 - t.w / 2, 24); b.ellipse(50, 34, 28, 28, PAL.out); b.ellipse(50, 34, 26, 26, (nx, ny, x, y) => D.pick(PAL.metal, 0.6 - ny * 0.4 - nx * 0.2, x, y)); b.ellipse(50, 34, 21, 21, '#fffaf0'); for (let i = 0; i < 12; i++) b.rect(50 + sen((i / 12) * TAU) * 17.6 - 0.5, 34 - cos((i / 12) * TAU) * 17.6 - 0.5, 2, 2, '#38324c'); b.line(50, 34, 50, 20, PAL.out, 2); b.line(50, 34, k ? 60 : 40, 38, '#c01c2c', 2); return b; }));

  /* =======================================================
     8. FACHADAS (1 pixel = 1 unidade)
     ======================================================= */
  const jan = (b, x, y, w, h, o = {}) => { const g1 = o.vid || ['#1c2c48', '#34587c', '#6ca0c0', '#c8ecf4']; b.rect(x - 2, y - 2, w + 4, h + 4, o.m || '#f4ece0'); b.rect(x - 2, y + h + 1, w + 4, 2, C.dark(o.m || '#d8c8b8', 0.35)); b.rect(x, y, w, h, (i, j) => D.pick(C.list(g1), 0.3 + (1 - (j - y) / h) * 0.3 + (U.mod(i + j, 17) < 4 ? 0.4 : 0), i, j)); if (o.folhas !== 0) { b.rect(x + (w >> 1), y, 1, h, o.m || '#f4ece0'); if (h > 13) b.rect(x, y + (h >> 1), w, 1, o.m || '#f4ece0'); } if (o.grade) for (let i = 1; i < w; i += 3) b.rect(x + i, y, 1, h, '#20202c'); if (o.vaso) { b.rect(x - 1, y + h - 1, w + 2, 3, '#a04828'); for (let i = 0; i < w; i += 2) b.rect(x + i, y + h - 4 + ((i * 7) % 3), 2, 3, (i >> 1) % 3 ? '#48a048' : ['#f05070', '#ffd040', '#f090d0'][i % 3]); } if (o.toldo) b.rect(x - 3, y - 6, w + 6, 6, i => ((i - x + 3) % 6 < 3 ? o.toldo : '#ffffff')); if (o.ar) { b.rect(x + w - 9, y + h + 3, 11, 8, '#20202c'); b.rect(x + w - 8, y + h + 4, 9, 6, '#d0d4e0'); for (let i = 0; i < 3; i++) b.rect(x + w - 7, y + h + 5 + i * 2, 7, 1, '#7c8498'); } };
  const portaF = (b, x, y, w, h, c) => { const R = rp(c, 4); b.rect(x - 2, y - 2, w + 4, h + 2, '#f4ece0'); b.rect(x, y, w, h, R[2]); b.rect(x, y, 1, h, R[3]); b.rect(x + w - 1, y, 1, h, R[0]); b.frame(x + 3, y + 3, w - 6, (h >> 1) - 4, R[1]); b.frame(x + 3, y + (h >> 1) + 1, w - 6, (h >> 1) - 4, R[1]); b.rect(x + w - 4, y + (h >> 1), 2, 2, '#ffd850'); };
  const parede = (b, R, o = {}) => b.rect(0, o.y || 0, b.w, b.h - (o.y || 0), (x, y) => pick(R, 0.62 - ((y / b.h) * 0.2) + (ru(x, y) - 0.5) * 0.45 + (o.tex ? o.tex(x, y) : 0) - (y > b.h - 9 ? 0.26 : 0), x, y, 0.8));
  const tijolo = (x, y) => (y % 5 === 0 || (x + ((y / 5) | 0) % 2 * 5) % 10 === 0 ? -0.24 : 0);
  const loja = (b, x, w, nome, c, o = {}) => { const h = o.h || 40, y = b.h - h, R = rp(c, 5); b.rect(x, y - 13, w, 13, PAL.out); b.rect(x + 1, y - 12, w - 2, 11, (i, j) => D.pick(R, 0.75 - (j - y + 12) / 26, i, j)); b.text(nome, x + w / 2, y - 10, o.t || '#ffffff', { align: 'center', shadow: C.dark(c, 0.6) }); b.rect(x, y, w, h, '#2a2438'); if (o.fechada) for (let j = y + 1; j < b.h; j++) b.rect(x + 2, j, w - 4, 1, j % 3 ? '#8c94a8' : '#5c6478'); else { b.rect(x + 2, y + 4, w - 4, h - 5, (i, j) => D.pick(C.list(['#5a3a30', '#b87840', '#f0c070', '#fff0b8']), 0.7 - (j - y) / h * 0.4 + (ru(i * 3, j * 3) - 0.5) * 0.5, i, j)); for (let i = 0; i < w - 8; i += 9) { b.rect(x + 5 + i, y + 14 + ((i * 5) % 7), 6, h - 16 - ((i * 5) % 7), ['#d84848', '#4890d8', '#58b060', '#f0c040', '#b060c8'][(i / 9 + nome.length) % 5 | 0]); } } b.rect(x - 1, y, w + 2, 7, i => (U.mod(i - x, 10) < 5 ? R[3] : C.of('#ffffff'))); b.rect(x - 1, y + 7, w + 2, 1, '#5a4a5a'); };
  // casa de bairro: { f: frente, l: lado com oitão, t: telhado }
  const casa = (n, cor, porta, o = {}) => def('casa' + n, () => { const R = rp(cor, 5, { light: 0.12 }), w = o.w || 112, f = new Bmp(w, 52), l = new Bmp(72, 82); parede(f, R); f.rect(0, 0, w, 3, C.dark(R[1], 0.3)); f.rect(0, 43, w, 9, (x, y) => pick(rp(o.barra || '#a85a48', 4), 0.55 + (ru(x, y) - 0.5) * 0.4, x, y)); jan(f, 10, 14, 20, 17, { grade: 1, vaso: o.vaso }); portaF(f, 42, 14, 15, 36, porta); if (o.gar) { f.rect(66, 10, w - 76, 42, '#20202c'); for (let i = 0; i < w - 78; i += 4) f.rect(67 + i, 11, 2, 41, o.gar); f.rect(67, 24, w - 78, 2, o.gar); f.rect(67, 38, w - 78, 2, o.gar); } else jan(f, w - 40, 14, 24, 17, { grade: 1, toldo: o.toldo }); f.rect(60, 18, 5, 7, '#ffffff'); f.text(String(n + 1), 61, 18, '#2a4a9a', { shadow: null });
    l.poly([[0, 30], [36, 2], [72, 30]], (x, y) => pick(R, 0.46 + (ru(x, y) - 0.5) * 0.4, x, y)); l.rect(0, 30, 72, 52, (x, y) => pick(R, 0.5 + (ru(x, y) - 0.5) * 0.5 - (y > 72 ? 0.25 : 0), x, y)); if (o.lado === 'tijolo') l.rect(0, 30, 72, 52, (x, y) => pick(C.list(['#7a3428', '#a84c34', '#cc6a44', '#e8946a']), 0.6 + tijolo(x, y) + (ru(x, y) - 0.5) * 0.4, x, y)); l.line(0, 30, 36, 2, C.dark(R[0], 0.3), 2); l.line(36, 2, 71, 30, C.dark(R[0], 0.3), 2); l.ellipse(36, 18, 5, 5, '#f4ece0'); l.ellipse(36, 18, 3.4, 3.4, '#34587c'); if (o.anun) { l.roundRect(5, 36, 62, 28, 2, o.anunC || '#f4ece0'); o.anun.forEach((s, i) => l.text(s, 36, 40 + i * 11, o.anunT || '#c02838', { align: 'center', shadow: null })); } else { jan(l, 10, 40, 16, 16, { grade: 1 }); jan(l, 46, 40, 16, 16, { ar: 1 }); }
    return { f, l, t: art('telha') }; });
  def('telha', () => { const R = C.list(['#6a2420', '#98402c', '#c8603c', '#e88858', '#f8b080']); return pinta(new Bmp(64, 44), (x, y) => pick(R, 0.5 + (y % 8 < 1 ? -0.4 : y % 8 < 3 ? 0.18 : 0) + (x % 6 === 0 ? -0.24 : x % 6 === 2 ? 0.14 : 0) + (ru(x * 2, y * 2) - 0.5) * 0.7, x, y)); });
  casa(0, '#f0d078', '#7a4428', { gar: '#e8ecf4', vaso: 1, anun: ['VENDE-SE', 'OU NÃO'] }); casa(1, '#78c0c8', '#c84838', { toldo: '#e05848', lado: 'tijolo' }); casa(2, '#f09a88', '#3a6a9a', { w: 104, vaso: 1, anun: ['PÃO', 'QUENTE'], anunC: '#ffd850', anunT: '#7a2a18' }); casa(3, '#a8cc78', '#7a3a68', { gar: '#38486c', lado: 'tijolo' }); casa(4, '#f4ecdc', '#2c7a5a', { w: 120, toldo: '#48a060', barra: '#4878b8', anun: ['FIADO', 'SÓ AMANHÃ'], anunC: '#2c5aa8', anunT: '#ffffff' });
  // muro com pichação do bem
  def('muro', () => { const b = new Bmp(128, 34); parede(b, C.list(['#8a7a78', '#b0a098', '#ccbcac', '#e4d4c0'])); b.rect(0, 0, 128, 3, '#8a7068'); b.rect(0, 2, 128, 1, '#5c4848'); const t = KA.big('BOM DIA', { h: 15, th: 0.3, gap: 0.1, wob: 1, fill: ['#80f0ff', '#48a0f0', '#7850e0'], ext: ['#2a1a5a'], line: '#ffffff' }); b.paste(t, 12, 7); return b; });
  // prédio de avenida: { f, l }
  const predio = (n, h, cor, lojas, o = {}) => def('pred' + n, () => { const w = o.w || 128, R = rp(cor, 5, { light: 0.13 }), f = new Bmp(w, h), l = new Bmp(80, h); parede(f, R, { tex: o.tex }); parede(l, o.ladoT ? C.list(['#7a3a30', '#a45440', '#c47458', '#e09a78']) : R, { tex: o.ladoT ? tijolo : null }); for (const q of [f, l]) { q.rect(0, 0, q.w, 5, R[1]); q.rect(0, 0, q.w, 1, R[4]); q.rect(0, 5, q.w, 1, R[0]); } const cw = o.cw || 24, ch = o.ch || 26, bx = (w - Math.floor((w - 8) / cw) * cw) >> 1; for (let y = 14; y < h - 66; y += ch) { if (o.friso) f.rect(0, y - 5, w, 2, R[3]), f.rect(0, y - 3, w, 1, R[1]); for (let x = bx + 5; x + cw - 9 < w; x += cw) { const q = U.hash2(x, y, n + 3); jan(f, x, y, cw - 11, ch - 13, { m: o.m || C.hex(R[3]), vid: q > 0.8 ? ['#8a5a28', '#e0a040', '#ffe080', '#fff8d0'] : undefined, ar: q < 0.2, vaso: q > 0.62 && q < 0.72 }); if (o.sacada && q > 0.4) { f.rect(x - 4, y + ch - 14, cw - 3, 5, R[0]); f.rect(x - 4, y + ch - 14, cw - 3, 1, R[4]); } } } for (let y = 16; y < h - 60; y += ch * 2) jan(l, 34, y, 11, 13, { m: C.hex(R[2]) }); if (o.pint) { const y = o.pintY || 30, k = o.pint.length * 16 + 10; l.rect(4, y, 72, k, o.pintC || '#1c4a8a'); l.frame(4, y, 72, k, '#ffffff'); o.pint.forEach((s, i) => l.text(s, 40, y + 7 + i * 16, i ? '#ffe070' : '#ffffff', { align: 'center', shadow: '#0a1430' })); } let x = 3; const lw = (w - 6) / lojas.length; lojas.forEach(q => { loja(f, x, lw - 2, q[0], q[1], { fechada: q[2] }); x += lw; }); return { f, l, t: art('laje') }; });
  def('laje', () => { const R = C.list(['#6a6478', '#8a8494', '#aaa4ac', '#c8c2c4']); return pinta(new Bmp(64, 64), (x, y) => (x < 3 || y < 3 ? R[3] : x > 60 || y > 60 ? R[0] : Math.hypot(x - 18, y - 20) < 9 ? C.of(Math.hypot(x - 16, y - 18) < 5 ? '#88c8f0' : '#4888c0') : x > 38 && x < 54 && y > 36 && y < 50 ? C.of((x + y) & 3 ? '#d8dce8' : '#8890a4') : pick(R, 0.5 + (ru(x, y) - 0.5) * 0.8, x, y))); });
  predio(0, 176, '#c8a888', [['FARMÁCIA', '#c83040'], ['TUDO A 2', '#e08020']], { friso: 1, sacada: 1, pint: ['ALUGA-SE', 'VISTA P/', 'OUTRO', 'PRÉDIO'], pintC: '#a83040' }); predio(1, 220, '#8898b8', [['CAFÉ FRIO', '#6a3c20'], ['ÓTICA', '#2860a8']], { cw: 20, ch: 22, ladoT: 1 }); predio(2, 150, '#d88a78', [['PADARIA', '#d8a020'], ['CHAVEIRO', '#c02838', 1]], { sacada: 1, friso: 1, ladoT: 1, pint: ['COMPRO', 'OURO', 'VENDO', 'PRATA'], pintC: '#7a5a10' }); predio(3, 256, '#b0b4a8', [['GINÁSTICA', '#a02840'], ['PREGUIÇA', '#48485c', 1]], { cw: 30, ch: 24, tex: (x, y) => (x % 32 < 3 ? -0.2 : 0), pint: ['SORRIA:', 'VOCÊ ESTÁ', 'ATRASADO'], pintC: '#1c6a5a' }); predio(4, 196, '#7898a0', [['BANCO', '#1c6a48'], ['SUCOS', '#f07828']], { cw: 26, ch: 28, friso: 1 });
  // sobrados coloridos do centro
  const sobrado = (n, cor, nome, c2, o = {}) => def('sob' + n, () => { const w = 96, h = o.h || 104, R = rp(cor, 5, { light: 0.12 }), f = new Bmp(w, h), l = new Bmp(80, h), br = C.of('#fff6e4'), bs = C.of('#c8b498'); parede(f, R); parede(l, R, { tex: o.tij ? tijolo : null }); for (const q of [f, l]) { q.rect(0, 0, q.w, 9, br); q.rect(0, 7, q.w, 2, bs); for (let x = 2; x < q.w; x += 7) q.rect(x, 9, 4, 3, bs); } for (const x of [0, w - 7]) { f.rect(x, 9, 7, h - 9, br); f.rect(x + 5, 9, 2, h - 9, bs); } for (let i = 0; i < 3; i++) { const x = 15 + i * 25, y = 26; f.ellipse(x + 8, y, 11, 9, br); f.rect(x - 3, y, 22, 33, br); f.ellipse(x + 8, y + 1, 8, 7, '#2a3c5c'); f.rect(x, y + 1, 16, 30, (a, b2) => (a - x === 8 ? br : D.pick(C.list([c2, C.hex(C.light(c2, 0.35))]), ((b2 % 4) / 4) * 0.8, a, b2))); f.rect(x - 4, y + 25, 24, 2, '#20202c'); for (let k = 0; k < 24; k += 3) f.rect(x - 4 + k, y + 25, 1, 9, '#20202c'); f.rect(x - 4, y + 33, 24, 2, '#20202c'); } f.rect(0, h - 47, w, 2, br); loja(f, 9, w - 18, nome, o.lc || '#8a3a28', { h: 32, fechada: o.fech }); jan(l, 14, 30, 14, 20, { m: '#fff6e4' }); jan(l, 50, 30, 14, 20, { m: '#fff6e4' }); return { f, l, t: art('telha') }; });
  sobrado(0, '#4c9cc0', 'BAR DO TREM', '#d86848', { lc: '#a83828' }); sobrado(1, '#f0b850', 'SEBO E POEIRA', '#2c7a68', { h: 112, tij: 1, lc: '#6a4428' }); sobrado(2, '#e07a88', 'CHAPELARIA', '#3a4a8a', { lc: '#7a3a8a' }); sobrado(3, '#78b078', 'RELÓGIOS', '#8a4a28', { h: 98, lc: '#28506a', fech: 1 }); sobrado(4, '#e8d8b8', 'CARTÓRIO', '#4a7a9a', { h: 118, lc: '#a87818' });
  // torres de vidro da avenida Trampo
  const torre = (n, h, R, o = {}) => def('tor' + n, () => { const w = 136, vd = C.list(R), f = new Bmp(w, h), l = new Bmp(100, h); for (const q of [f, l]) { q.rect(0, 0, q.w, h, (x, y) => { const i = x % 17, j = y % 14; if (i < 2) return D.pick(vd, 0.28, x, y); if (j < 2) return D.pick(vd, 0.4, x, y); const k = U.hash2((x / 17) | 0, (y / 14) | 0, n + 7); return k > 0.93 ? C.of('#ffe8a0') : D.pick(vd, 0.42 + (1 - y / h) * 0.34 + (U.mod(x + y * 0.7, 90) < 16 ? 0.24 : 0) + (k - 0.5) * 0.24, x, y); }); q.rect(0, 0, q.w, 4, vd[4]); q.rect(0, h - 34, q.w, 34, (x, y) => D.pick(vd, 0.18 + (x % 34 < 3 ? 0.3 : 0), x, y)); } if (o.nome) { const t = KA.big(o.nome, { h: 15, th: 0.26, gap: 0.2, fill: ['#fff6c0', '#ffd040', '#f09018'], ext: ['#5a2a08'] }); f.paste(t, (w - t.w) / 2, 12); const t2 = KA.big(o.nome, { h: 11, th: 0.26, gap: 0.18, fill: ['#fff6c0', '#ffd040', '#f09018'], ext: ['#5a2a08'] }); l.paste(t2, (100 - t2.w) / 2, 14); } return { f, l, t: art('laje') }; });
  torre(0, 250, ['#101c3c', '#1f3a6a', '#3c6ca0', '#7cb0d0', '#d0f0f8'], { nome: 'TRAMPO' }); torre(1, 200, ['#2a1840', '#4a2c68', '#7a549a', '#b890c8', '#f0dcf4']); torre(2, 280, ['#0c2c34', '#1c5058', '#3c8488', '#84c0b8', '#dcf8ec']); torre(3, 230, ['#3a2030', '#6a3c48', '#a86c68', '#e0a890', '#fff0dc'], { nome: 'META?' });
  // paredes baixas repetidas: mureta do viaduto, defensa metálica, tapume de obra
  def('mureta', () => pinta(new Bmp(64, 18), (x, y) => (y < 2 ? C.of('#f0ece8') : x < 1 ? C.of('#5a586a') : y > 5 && y < 13 && U.mod(x + y, 32) < 14 ? C.of(U.mod(x + y, 32) < 13 ? '#e84838' : '#a02828') : pick(C.list(['#6e6c7c', '#928e9a', '#b4b0b4', '#d0cac8']), 0.6 - y / 40 + (ru(x, y) - 0.5) * 0.5, x, y))));
  def('defensa', () => pinta(new Bmp(64, 18), (x, y) => (x % 32 < 4 ? C.of(x % 32 < 1 ? '#c8d0dc' : '#5c667c') : y > 1 && y < 12 ? D.pick(PAL.metal, [0.9, 0.7, 0.4, 0.2, 0.7, 0.9, 0.6, 0.3, 0.2, 0.1][y - 2], x, y) : 0)));
  def('tapume', () => { const b = new Bmp(192, 44); b.rect(0, 0, 192, 44, (x, y) => pick(C.list(['#7a4a34', '#a8704a', '#cc9462', '#e8bc88']), 0.55 + (x % 24 < 1 ? -0.5 : 0) + (U.fbm(x / 20, y / 3, 2, 5, 0) - 0.5) * 0.9, x, y)); b.rect(0, 0, 192, 3, '#5a3428'); b.rect(6, 9, 82, 26, '#ffffff'); b.frame(6, 9, 82, 26, '#c02838'); b.text('OBRA ENTREGUE EM', 47, 13, '#20141c', { align: 'center', shadow: null }); b.text('BREVE (1998)', 47, 24, '#c02838', { align: 'center', shadow: null }); for (let i = 0; i < 3; i++) { b.rect(104 + i * 28, 8, 24, 30, ['#ffd040', '#48b0e0', '#f07898'][i]); b.text(['SHOW', 'GATO', 'YOGA'][i], 116 + i * 28, 13, '#20141c', { align: 'center', shadow: null }); b.text(['ONTEM', 'SUMIU', '5H'][i], 116 + i * 28, 25, '#20141c', { align: 'center', shadow: null }); } return b; });

  /* =======================================================
     9. HORIZONTES: silhuetas de 512 pixels que dão a volta no céu
     ======================================================= */
  // altura(x) => perfil; cores: [longe, perto] já puxadas para a névoa
  const horiz = (n, h, camadas) => def('hor' + n, () => { const b = new Bmp(512, h, 0, h); for (const c of camadas) { const R = C.list(c.r), al = new Int16Array(512); for (let x = 0; x < 512; x++) al[x] = c.f(x); b.rect(0, 0, 512, h, (x, y) => { const d = y - (h - al[x]); if (d < 0) return null; if (c.jan && d > 2 && y % 5 < 2 && x % 4 < 2 && U.hash2(x >> 2, (y / 5) | 0, n + c.jan) > 0.45) return R[R.length - 1]; return d < 1 || (c.pred && al[(x + 511) & 511] < al[x]) ? R[2] : D.pick([R[0], R[1]], U.clamp01(d / (c.gr || 30)), x, y); }); } return b; });
  const pred = (s, a, v, l) => { const r = U.rng(s), H2 = new Int16Array(512); let x = 0; while (x < 512) { const w = l[0] + r.int(l[1]), q = a + r.int(v); for (let i = x; i < Math.min(512, x + w); i++) H2[i] = q; if (r.chance(0.3) && x + (w >> 1) < 512) { H2[x + (w >> 1)] = q + 6; } x += w; } return x2 => H2[x2]; }, morro = (s, a, v, p) => x => a + (U.fbm((x / 512) * p, 3.3, 3, s, p) - 0.5) * v * 2;
  horiz(0, 40, [{ r: ['#b8c0d0', '#d8ccc4', '#ccd0d8'], f: morro(4, 22, 16, 6) }, { r: ['#a8b8b0', '#dccdb8', '#b8c4b8'], f: morro(9, 12, 9, 10) }]); horiz(1, 62, [{ r: ['#a8bcd8', '#ccd6e0', '#bccce4'], f: pred(3, 22, 34, [9, 16]), pred: 1 }, { r: ['#93a9c8', '#c8d4e0', '#a8bcd8', '#c4d4e8'], f: pred(8, 10, 30, [12, 18]), pred: 1, jan: 2 }]); horiz(2, 70, [{ r: ['#a89cc0', '#dcb8b8', '#c0b0cc'], f: morro(5, 34, 22, 5) }, { r: ['#8c84b0', '#d8b0b0', '#a89cc4', '#ffe0b0'], f: pred(14, 12, 44, [8, 14]), pred: 1, jan: 3 }]); horiz(3, 54, [{ r: ['#4a5a78', '#64768c', '#566a88'], f: morro(6, 26, 14, 6) }, { r: ['#3c4c6a', '#5c6e88', '#4a5c7c', '#e8d890'], f: pred(21, 8, 32, [10, 16]), pred: 1, jan: 5 }]); horiz(4, 50, [{ r: ['#c4b4c8', '#ecd4bc', '#d8c8d4'], f: pred(31, 16, 22, [10, 14]), pred: 1 }, { r: ['#b09cb4', '#ecd0b4', '#c8b4c4', '#fff0c8'], f: pred(35, 8, 20, [14, 20]), pred: 1, jan: 7 }]); horiz(5, 84, [{ r: ['#c898a8', '#f8c8a0', '#e0b0b4'], f: pred(41, 30, 40, [12, 18]), pred: 1 }, { r: ['#a87898', '#f0b898', '#c898b0', '#ffe8b0'], f: pred(47, 14, 44, [14, 22]), pred: 1, jan: 9 }]);
  // nuvens (512 de largura, emendam)
  def('nuvens', () => { const b = new Bmp(512, 60), R = C.list(['#c8d4ec', '#e4ecf8', '#ffffff']); for (let y = 0; y < 60; y++) for (let x = 0; x < 512; x++) { const v = U.fbm(x / 64, y / 18, 4, 8, 8) - 0.52 - Math.abs(y - 30) / 130; if (v > 0) b.px[y * 512 + x] = D.on(x, y, Math.min(1, v * 14)) ? R[v > 0.13 ? 2 : v > 0.06 ? 1 : 0] : 0; } return b; });
  def('nuvensChuva', () => { const b = new Bmp(512, 84), R = C.list(['#28344e', '#36445e', '#4a5a74', '#64748c']); b.rect(0, 0, 512, 84, (x, y) => D.pick(R, U.fbm(x / 51.2, y / 14, 4, 18, 10) * 1.2 - 0.14 + y / 260, x, y)); b.opaque = true; return b; });

  /* =======================================================
     10. DECALQUES (pintura no chão, frente para o alto) E GENTE
     ======================================================= */
  const gasta = (b, k = 0.8) => { for (let i = 0; i < b.px.length; i++) if (b.px[i]) { const x = i % b.w, y = (i / b.w) | 0, n = ru(x * 4, y * 4) + gr(x, y) * 0.3; if (n < 0.3) b.px[i] = 0; else b.px[i] = ((b.px[i] & 0xffffff) | (((n > 0.42 ? k : k * 0.6) * 250) << 24)) >>> 0; } return b; };
  // cruzamento: rua transversal com faixas de pedestre dos dois lados
  def('dec:cruz', () => [88, 132, 84, 128].map((meia, k) => { const b = new Bmp(640, 208), A = C.list([['#544a5c', '#6a5e6c', '#80727a', '#968688', '#ac9c98'], ['#3a3a4c', '#4a4a5c', '#5a5a6c', '#6c6c7e', '#80808e'], ['#4a3c48', '#6c5a60', '#8a7674', '#a8948a', '#c6b4a2'], ['#201e30', '#2c2a3e', '#38364c', '#46445c', '#58566e']][k]), Q = 44; pinta(b, (x, y) => { const t = Math.abs(x - 319.5); if (y >= Q && y < 208 - Q) return y < Q + 3 || y > 204 - Q ? (t > meia ? C.of('#d8d0c4') : pick(A, 0.5, x, y)) : pick(A, 0.5 + (ru(x, y) - 0.5) * 0.62 + gr(x, y) * 0.3, x, y, 0.8); return t < meia ? pick(A, 0.5 + (ru(x, y) - 0.5) * 0.62 + gr(x, y) * 0.3, x, y, 0.8) : 0; }); for (const y of [8, 208 - 36]) for (let x = 320 - meia + 6; x < 320 + meia - 12; x += 22) tinta(b, x, y, 12, 28, '#ffffff', 0.92); tinta(b, 320 - meia + 4, 208 - 5, meia * 2 - 8, 5, '#ffffff', 0.9); for (let x = 8; x < 640; x += 40) if (Math.abs(x - 320) > meia + 10) tinta(b, x, 102, 22, 4, '#ffd24a', 0.85); return b; }));
  def('dec:lomb', () => { const b = new Bmp(176, 30), R = C.list(['#2a2434', '#4a4250', '#6e6470']), Y2 = C.list(['#a86a08', '#f0b020', '#ffe060']); pinta(b, (x, y) => { const v = sen((y / 30) * Math.PI), q = y < 13 ? 1 : y < 20 ? 2 : 0; if (v < 0.18) return R[0]; return U.mod(x + y * 1.2, 36) < 18 ? Y2[q] : R[q]; }); return b; });
  def('dec:bur', () => [0, 1, 2].map(k => { const w = 46 - k * 5, h = 34 - k * 3, b = new Bmp(w, h), R = C.list(['#0c0812', '#1c1422', '#33263a', '#5a4650']); pinta(b, (x, y) => { const a = Math.atan2(y - h / 2, x - w / 2), d = Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2)) + (U.noise(cos(a) * 2 + 5, sen(a) * 2 + k * 9, 4) - 0.5) * 0.5; if (d > 0.98) return 0; if (d > 0.84) return D.chk(x, y) ? C.of('#b8a498') : C.of('#8a7470'); if (d > 0.7) return y > h / 2 ? R[3] : R[1]; return pick(R, 0.35 - (y < h / 2 ? 0.24 : 0) + (ru(x * 3, y * 3) - 0.5) * 0.6, x, y); }); if (k === 1) for (let i = 0; i < 12; i++) b.set(w / 2 + sen(i) * 8, h / 2 + cos(i * 2) * 5, '#7ab0c8'); return b; }));
  def('dec:poca', () => [0, 1, 2].map(k => { const w = [96, 70, 120][k], h = [60, 44, 74][k], b = new Bmp(w, h); pinta(b, (x, y) => { const a = Math.atan2(y - h / 2, x - w / 2), d = Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2)) + (U.noise(cos(a) * 1.7 + 3, sen(a) * 1.7 + k * 7, 8) - 0.5) * 0.6; return d > 0.92 ? 0 : d > 0.84 ? 0xa0f0e4d0 : d > 0.8 ? 0xb0402a20 : 0xfe806040; }); return b; }));
  def('dec:alaga', () => pinta(new Bmp(300, 256), (x, y) => { const n = U.fbm(y / 40, 3.3, 2, 9) * 40 - 20, m = U.fbm(y / 34, 9.3, 2, 9) * 40 - 20; if (x < 22 + n || x > 278 + m) return x < 18 + n || x > 282 + m ? 0 : 0xa0f0e4d0; return 0xfe806040; }));
  def('dec:oleo', () => pinta(new Bmp(64, 44), (x, y) => { const d = Math.hypot((x - 32) / 32, (y - 22) / 22) + (ru(x * 3, y * 3) - 0.5) * 0.7; return d > 0.92 ? 0 : ((C.of(['#1a1026', '#241638', '#4a2a78', '#2a6a88', '#8a7a3a'][U.mod((d * 9) | 0, 9) > 5 ? U.mod((d * 9) | 0, 3) + 2 : (d * 9) & 1]) & 0xffffff) | 0xe0000000) >>> 0; }));
  // textos e setas pintados no asfalto (esticados para ler de longe)
  const txtChao = (n, linhas, c = '#ffffff', esc3 = 3) => def('dec:' + n, () => { const w = Math.max(...linhas.map(q => KA.font.width(q))) * esc3 + 4, b = new Bmp(w, linhas.length * 9 * 11), lh = 9 * 11; linhas.forEach((q, i) => { const a = new Bmp(KA.font.width(q) + 1, 11); a.text(q, 0, 3, c, { shadow: null }); const g2 = a.scale(esc3, 9); b.paste(g2, (w - g2.w) / 2, i * lh + 6); }); return gasta(b, 0.86); });
  txtChao('devagar', ['DEVAGAR']); txtChao('60', ['60'], '#ffffff', 5); txtChao('onibus', ['SÓ', 'BUS'], '#ffe49a', 3); txtChao('pare', ['PARE'], '#ffffff', 5); txtChao('trampo', ['VAGA', 'ÚLTIMA'], '#ffe49a', 4); txtChao('acelera', ['ACELERA'], '#ffe49a', 4); txtChao('meta', ['A META', 'BATA'], '#ffffff', 4);
  def('dec:seta', () => { const b = new Bmp(26, 84); b.rect(10, 26, 7, 58, '#ffffff'); b.poly([[13, 0], [26, 30], [0, 30]], '#ffffff'); return gasta(b, 0.85); });
  def('dec:nitro', () => { const b = new Bmp(56, 120); for (let k = 0; k < 3; k++) for (let y = 0; y < 34; y++) for (let x = 0; x < 56; x++) { const d = Math.abs(x - 27.5) * 0.9; if (y > d && y < d + 13) b.set(x, k * 38 + y, C.mix('#fff0a0', '#ff7020', (y - d) / 13)); } return b; });
  def('dec:largada', () => pinta(new Bmp(176, 26), (x, y) => (((x / 13) | 0) + ((y / 13) | 0)) & 1 ? C.of('#ffffff') : C.of('#20141c'))); def('dec:chegada', () => pinta(new Bmp(256, 48), (x, y) => (((x / 16) | 0) + ((y / 16) | 0)) & 1 ? C.of('#ffffff') : C.of('#20141c')));
  // buraco que atravessa o viaduto (código de alfa 1 = fura o chão) com beirada quebrada
  def('dec:vao', () => pinta(new Bmp(230, 250), (x, y) => { const a = 12 + U.fbm(x / 15, 2.2, 3, 5) * 26, z = 238 - U.fbm(x / 15, 8.2, 3, 5) * 26; if (y < a || y > z) return 0; if (y < a + 4 || y > z - 4) return C.of(y < a + 4 ? '#5a586a' : '#e8e4e0'); return 0x01000000; }));
  def('dec:zebra', () => pinta(new Bmp(208, 90), (x, y) => (U.mod(x + y, 40) < 20 ? 0xe020b8ff : 0xe0241c20)));

  // pedestres (4 quadros andando para a direita) e gente parada
  const pq = new Map(), gsp = (k, look, pose, yaw, o) => { let b = pq.get(k); if (!b) { b = KA.human.sprite(look, pose, Object.assign({ w: 56, h: 66, ox: 28, oy: 60, s: 1.3, yaw, pitch: 8, ss: 2 }, o)); pq.set(k, b); } return b; };
  F.anda = (n, q) => gsp('a' + n + (q & 3), KA.look.colega(n), KA.anim.walk.fn((q & 3) / 4), 80);
  F.parado = (n, q) => gsp('p' + n + (q & 1), KA.look.colega(n), n % 3 === 0 ? { aR: [q & 1 ? 150 : 120, 30, 20], head: [0, -6, 0], face: { mouth: 'open' } } : n % 3 === 1 ? { aR: [60, 8, 100], aL: [4, 13, 16], head: [0, 16, 0] } : { aR: [-14, 34, 92], aL: [-14, 34, 92], head: [q & 1 ? 8 : -8, 0, 0] }, 14);
  // o fiscal da obra: 0 = SIGA (verde), 1 = PARE (vermelho)
  F.fiscal = k => gsp('f' + k, KA.look._f2fiscal || (KA.look._f2fiscal = Object.assign({}, KA.look.colega(8), { shirt: ['#a84808', '#f08010', '#ffb040', '#ffe0a0'], sleeve: 0.6, headFn: (m, L) => { m.part(); m.ball(0, 3.4, -0.2, [8.6, 6.4, 8.8], mat(['#a87008', '#f0c020', '#ffec80'], { gloss: 0.4 }), { paint: (x, y) => (y < 0.02 ? false : null) }); m.ball(0, 3.6, 6.4, [6.6, 0.9, 4.4], mat(['#a87008', '#f0c020', '#ffec80'])); } })), { aR: [90, 34, 10], aL: [-14, 34, 92], propR: m => { m.push().rx(90); m.part(); m.limb(0, -8, 0, 0, 22, 0, 0.7, 0.7, BR); m.part(); m.cyl(0, 27, 0, 8, 1.4, 'z', BR, mat(k ? ['#8a0c18', '#d82030', '#ff5040'] : ['#0c5a30', '#20a850', '#70e090'], { amb: 0.2 }), { seg: 16, capPaint: (x, y) => (letra(k ? 'PARE' : 'SIGA', 0.5 + x / 14, 0.5 - y / 6) ? BR : null) }); m.pop(); }, face: { mouth: k ? 'scream' : 'grin', eyes: k ? 'angry' : 'happy' } }, 0, { w: 90, h: 84, ox: 45, oy: 76, s: 1.5 });
  // Farofas de rua: cachorro atravessando
  F.cao = q => KA.dog.get('run', (q % 6) / 6, 84, { s: 1.4, pitch: 8 });
  // o que carregar antes da fase
/* carga da fase em duas partes: F.tarefas() é o que aparece logo de cara; F.depois() é o resto, feito aos poucos na contagem 3-2-1 */
  const TARDE = /^(barr\d|banca|pontoOn|melancia|capivara|caixotes?|cacamba|tambor|cavalete|foto|multa|multinha|sede|out\d|nuvensChuva|gancho|radar|sinal|portico|fatia|orelhao|pl:(radar|ped|capi|obra|cao)|laje2|rampa|arv[34]|luminaria|pombo|cone|suco|dec:(vao|alaga|devagar))$/, nomes = t => [...KA.art.defs.keys()].filter(n => n.startsWith('f2:') && !n.includes('vaga') && n !== 'f2:fatia' && TARDE.test(n.slice(3)) === t);
  const VAI = [0, 1, 2, 3], VEM = [7, 8, 9, 10], LADO = [4, 5, 6], VOLTA = [...VAI, ...LADO, ...VEM], esquenta = v => { if (!v) return; if (Array.isArray(v)) v.forEach(esquenta); else if (v.px) F.mip(v); else if (v.f) [v.f, v.l].forEach(esquenta); }; // já deixa prontas as versões pequenas
  const fotos = L => { const R = []; for (const [t, is, cs] of L) for (const i of is) for (const c of cs) R.push(() => esquenta(F.veic(t, i, c))); return R; }, artes = t => nomes(t).map(n => () => { const b = KA.art.get(n); if (!/^f2:(tira|hor|nuvens|dec:|agua|fundo|multa$|foto|suco|laje|rampa)/.test(n)) esquenta(b); });
  F.tarefas = () => [...artes(false), ...F.carroTarefas(true), ...fotos([['hatch', VAI, ['verm', 'azul', 'pra', 'verd']], ['hatch', VEM, ['verm', 'azul']], ['seda', VAI, ['verm', 'bran', 'pret', 'roxo']], ['perua', VAI, ['verm', 'azul', 'lara']]])];
  /* o resto nasce durante a abertura, a contagem e a corrida, começando pelo trecho em que o jogador está.
     fila = trabalho miúdo ou em fatias (cabe em qualquer quadro) · parado = desenhos inteiros de 10 a 30 ms, só com o carro parado */
  const PESADO = /^f2:(nuvensChuva|sede|barr\d|sinal|foto|arv\d|portico|banca|suco|dec:.*)$/;
  F.depois = (t0 = 0) => {
    const R = [], S = [], pra = (k, ...L) => { for (const f of L.flat()) R.push({ f, k: k === 'todos' ? 0.5 : (k - t0 + 6) % 6 }); }, carros = L => { const Z = []; for (const [t, is, cs] of L) for (const i of is) { Z.push(() => F.veicG(t, i)); for (const c of cs) Z.push(() => esquenta(F.veic(t, i, c))); } return Z; };
    const DE = [[2, /rampa|laje2|gancho|cone|tambor|vao/], [3, /nuvensChuva|capi|alaga|devagar/], [4, /barr|caixote|cacamba|melancia|obra|pombo|cavalete|suco/], [5, /multa|multinha|sede/]];
    // na abertura a câmera dá a volta no carro: esses ângulos vêm primeiro
    if (!t0) pra(0, () => F.carroG(0, 1), () => F.veicG('hatch', 6), () => F.veicG('hatch', 5), () => F.carroG(12, 1), () => F.carroG(1, 1), () => F.carroG(11, 1), () => F.carroG(2, 1), () => F.carroG(10, 1)); pra(t0, [6, 5, 7].flatMap(i => [0, 2].map(q => () => F.carroG(i, q))));
    pra(0, carros([['pamonha', [...VAI, ...LADO], ['amar']]]), [0, 1, 2, 3, 4, 5].map(q => () => esquenta(F.cao(q)))); pra(t0 ? 'todos' : 0, carros([['seda', VEM, ['verm', 'bran', 'pret', 'roxo']], ['hatch', LADO, ['verm', 'azul', 'pra', 'verd']], ['perua', [...LADO, ...VEM], ['verm', 'azul', 'lara']], ['seda', LADO, ['verm', 'bran', 'pret', 'roxo']], ['hatch', VEM, ['pra', 'verd']]]));
    pra(t0, F.carroTarefas(false)); pra(1, carros([['taxi', VOLTA, ['amar']], ['onibus', [...VAI, 4, 5], ['azul']], ['moto', [...VAI, ...LADO], ['verm', 'lara']]])); for (let n = 1; n < 5; n++) for (let q = 0; q < 4; q++) pra(1, () => esquenta(F.anda(n, q)));
    const A = artes(true); nomes(true).forEach((n, i) => { if (PESADO.test(n)) S.push(A[i]); else pra((DE.find(d => d[1].test(n)) || [1])[0], A[i]); });
    pra(4, carros([['bonde', [4, 6, 2, 3, 0, 1, 5, ...VEM], ['amar']], ['melanc', [...VAI, 4, 5], ['verd']]]), () => F.fiscal(0), () => F.fiscal(1)); for (let n = 11; n < 17; n++) pra(4, () => { F.parado(n, 0); F.parado(n, 1); });
    pra(5, carros([['limo', [...VAI, 4, 5], ['verm']]])); for (const n of F.CATR) for (const k of [0, 1]) pra(5, () => esquenta(F.catraca(n, k))); pra(5, ['possante', 'hatch', 'seda', 'perua', 'limo'].map(t => () => F.topoG(t)), () => F.patioG(), () => { KA.art.get('f2:vaga:chefe'); });
    return { fila: R.map((q, i) => [q.k, i, q.f]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(q => q[2]), parado: S };
  };

  /* =======================================================
     11. PEÇAS ESPECIAIS: bonde, caixote, multa, foto do radar, rampa,
     gancho do guincho, sede da Trampo, pátio do estacionamento e figurinhas
     ======================================================= */
  // bonde do centro velho: aberto dos lados, com gente (paciente) dentro
  TIPOS.bonde = { L: 52, W: 17, H: 66, cor: 'amar', m: (m, g) => {
    const X = 16, MD = mat(PAL.wood, { dither: 0.6 }), CRM = T.creme; for (const s of [-1, 1]) for (const z of [24, -24]) roda(m, s * (X - 5), 5, z, 5, 3.4, { gira: g, seg: 12, calota: CR });
    m.part(); m.prism([[50, 8], [53, 14], [53, 26], [51, 28], [-51, 28], [-53, 26], [-53, 14], [-50, 8]], -X, X, LT, { smooth: true, inset: (z) => Math.max(0, Math.abs(z) - 46) * 0.7, paint: (x, y, z) => (Math.abs(y - 24.6) < 0.8 ? CRM : Math.abs(z) > 48 && y > 12 && y < 21 && Math.abs(x) < 7 ? (letra('BONDE 3', 0.5 + (x / 13) * Math.sign(z), (20.6 - y) / 8, true) ? PT : BR) : null), sidePaint: (x, y, z) => (Math.abs(y - 24.6) < 0.8 ? CRM : y < 10 ? PT : Math.abs(U.mod(z, 17) - 8.5) < 0.6 ? OURO : null) });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { m.part(); m.limb(s * (X - 1.6), 27, -45 + i * 18, s * (X - 1.6), 53, -45 + i * 18, 1.1, 1.1, OURO); } for (let i = 0; i < 4; i++) { m.part(); m.box(0, 31, -34 + i * 20, 27, 9, 2.4, MD); }
    [['#d85a5a', '#2a1a14', -7, -30], ['#58b070', '#c08a3a', 6, -10], ['#b070d0', '#1c1c24', -5, 12]].forEach(([c, h2, x, z]) => { m.part(); m.ball(x, 37, z, [5, 6, 3.6], mat(rp(c, 4).map(C.hex))); m.part(); m.ball(x, 46, z, [4.2, 4.6, 4.2], KA.human.M.skin); m.ball(x, 48, z - 0.8, [4.6, 3.6, 4.4], mat(rp(h2, 3).map(C.hex))); });
    m.part(); m.prism([[55, 53], [50, 58], [30, 60.6], [-30, 60.6], [-50, 58], [-55, 53]], -X - 2, X + 2, CRM, { smooth: true, inset: (z, y) => (y - 53) * 0.5 }); m.part(); m.limb(0, 60, -4, 0, 78, -16, 0.7, 0.6, PT); for (const s of [-1, 1]) { m.part(); m.ball(0, 32, s * 53, [3.4, 3.4, 1.6], s > 0 ? FR : LV); }
  } };
  foto('caixote', m => { const A2 = mat(PAL.wood, { dither: 0.8 }), B2 = mat(['#4a2a18', '#6e4426', '#98683a'], { dither: 0.6 }); m.box(0, 11, 0, 23, 22, 23, A2, { paint: (x, y, z) => (Math.abs(x) > 8.6 && Math.abs(z) > 8.6 ? B2 : Math.abs(y) > 8.8 ? B2 : U.mod(y + 11, 5.6) < 0.7 ? T.preto : null) }); }, { w: 58, h: 54, ox: 29, oy: 46, yaw: 28, pitch: 16, s: 1.4 });
  foto('caixotes', m => { const A2 = mat(PAL.wood, { dither: 0.8 }), B2 = mat(['#4a2a18', '#6e4426', '#98683a'], { dither: 0.6 }), pa = (x, y, z) => (Math.abs(x) > 8.6 && Math.abs(z) > 8.6 ? B2 : Math.abs(y) > 8.8 ? B2 : U.mod(y + 11, 5.6) < 0.7 ? T.preto : null); [[-13, 11, 0, 4], [13, 11, 3, -8], [1, 33, 1, 14]].forEach(([x, y, z, a]) => { m.part(); m.push().tr(x, y, z).ry(a); m.box(0, 0, 0, 23, 22, 23, A2, { paint: pa }); m.pop(); }); m.part(); m.box(1, 34, 13, 9, 9, 0.6, BR, { paint: (x, y) => (Math.hypot(x, y) < 3 ? LA : null) }); }, { w: 86, h: 86, ox: 43, oy: 76, yaw: 16, pitch: 16, s: 1.4 });
  // multa: versão grande (gruda na tela) e pequena (voa)
  def('multa', () => { const b = new Bmp(88, 108, 44, 54), P2 = C.list(['#d8cfc0', '#efe8dc', '#fffdf4']); b.poly([[3, 2], [84, 0], [87, 104], [60, 107], [2, 105]], (x, y) => D.pick(P2, 0.9 - y / 190 + (ru(x * 2, y * 2) - 0.5) * 0.3, x, y)); b.rect(8, 7, 72, 17, '#c01c2c'); b.text('MULTA', 44, 9, '#ffffff', { align: 'center', scale: 2, shadow: null }); ['MOTIVO: PRESSA', 'LOCAL: AQUI', 'VALOR: MUITO'].forEach((q, i) => b.text(q, 44, 32 + i * 12, '#38324c', { align: 'center', shadow: null })); for (let i = 0; i < 3; i++) b.rect(12, 71 + i * 7, 40 + ((i * 13) % 20), 2, '#a49a90'); b.ellipse(66, 86, 13, 13, '#c01c2c'); b.ellipse(66, 86, 11, 11, '#f4e8dc'); b.text('SR.C', 66, 83, '#c01c2c', { align: 'center', shadow: null }); return b.outline(); });
  def('multinha', () => { const b = new Bmp(24, 30, 12, 15); b.poly([[2, 1], [22, 0], [23, 28], [1, 29]], (x, y) => D.pick(C.list(['#d8cfc0', '#f4eee4', '#ffffff']), 0.9 - y / 60, x, y)); b.rect(4, 4, 16, 6, '#e23040'); for (let i = 0; i < 4; i++) b.rect(5, 13 + i * 4, 8 + ((i * 5) % 7), 2, '#8a8098'); return b.outline(); });
  // foto que o radar tira: Possante de frente, Kinhu com cara de quem não viu a placa
  def('foto', () => { const b = new Bmp(96, 86, 48, 43); b.rect(0, 0, 96, 86, '#20141c'); b.rect(1, 1, 94, 84, '#f4f0e8'); b.gradV(6, 6, 84, 58, ['#8c9cb0', '#c8d4dc', '#e8f0f0'], { steps: 6 }); b.rect(6, 46, 84, 18, (x, y) => D.pick(C.list(['#4a4a5c', '#6a6a7c', '#8a8a9c']), 0.4 + (ru(x * 2, y * 2) - 0.5), x, y)); const c = KA.photo(m => F.possante(m, { face: { mouth: 'scream', eyes: 'wide', brow: 0.8 }, orelha: -84 }), { w: 84, h: 62, ox: 42, oy: 54, s: 1.18, yaw: -24, pitch: 12, ss: 2 }); b.paste(c, 6, 4); b.text('MULTA!', 48, 67, '#c01c2c', { align: 'center', scale: 2, shadow: null }); return b; });
  // respingo de melancia na tela: 3 formatos, com escorrido, sementes e brilho
  def('suco', () => [3, 8, 14].map(sd => {
    const r = U.rng(sd), N = 62, b = new Bmp(N, N, 31, 24), R3 = C.list(['#b01c38', '#e03048', '#f85a62', '#ff9088']), f = new Float32Array((N + 4) * (N + 4)).fill(9), P = [[31, 24, 13]];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + r() * 0.6, d = 10 + r() * 9; P.push([31 + cos(a) * d, 24 + sen(a) * d * 0.8, 3 + r() * 5]); }
    for (let i = 0; i < 3; i++) { const x = 20 + i * 11 + r() * 4, h = 8 + r() * 16; for (let k = 0; k < h; k += 2) P.push([x, 28 + k, 2.4 - (k / h) * 0.8]); P.push([x, 28 + h, 3]); }
    for (const [a, c, z] of P) { const e = z + 4; for (let y = Math.max(-2, Math.floor(c - e)); y < Math.min(N + 2, c + e); y++) for (let x = Math.max(-2, Math.floor(a - e)); x < Math.min(N + 2, a + e); x++) { const q = (y + 2) * (N + 4) + x + 2, d = Math.sqrt((x - a) * (x - a) + (y - c) * (y - c)) - z; if (d < f[q]) f[q] = d; } }
    const em = (x, y) => f[(y + 2) * (N + 4) + x + 2]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (em(x, y) < 0) b.px[y * N + x] = em(x, y) > -1.6 ? R3[0] : em(x + 2, y + 2) > -2.4 ? R3[1] : em(x - 2, y - 2) > -2.4 ? R3[3] : D.pick(R3, 0.55 - (x + y - 55) / 150, x, y);
    for (let i = 0; i < 4; i++) { const x = 22 + r.int(18), y = 16 + r.int(16); b.rect(x, y, 2, 3, '#2a0c18'); b.set(x, y, C.of('#7a4a50')); } b.ellipse(24, 17, 2, 1, '#ffffff'); return b;
  }));
  // rampa de chapa com setas
  def('rampa', () => pinta(new Bmp(208, 120), (x, y) => { const m = Math.abs(x - 104), a = U.mod(y - m * 0.8, 44); if (m > 97) return C.of(U.mod(y, 24) < 12 ? '#e8b020' : '#241c2c'); if (y < 5) return C.of('#f4f0e8'); if (a < 15 && m < 78) return D.pick(C.list(['#c86a10', '#f0a820', '#ffe070']), 0.4 + (ru(x * 2, y * 2) - 0.3), x, y); return pick(C.list(['#4c5468', '#6c768c', '#8e9ab0', '#b0bccc']), 0.45 + (((x >> 2) + (y >> 2)) & 1 ? 0.14 : -0.08) + (ru(x, y) - 0.5) * 0.4 - (y % 40 < 2 ? 0.4 : 0), x, y); }));
  def('laje2', () => pinta(new Bmp(208, 34), (x, y) => pick(C.list(['#4a4458', '#6a6474', '#8a8490', '#aca6a8']), 0.75 - y / 44 + (ru(x, y) - 0.5) * 0.6 - (y % 11 < 2 ? 0.3 : 0), x, y)));
  // gancho do guincho (cabo desenhado à parte)
  foto('gancho', m => { const Y2 = mat(['#a86008', '#f0b020', '#ffe060'], { gloss: 0.3, dither: 0.3 }); m.box(0, 40, 0, 15, 15, 10, Y2, { paint: (x, y) => (U.mod(x + y, 9) < 4 ? T.preto : null) }); m.part(); m.limb(0, 33, 0, 0, 25, 0, 2.2, 2.2, CR); let px2 = 0, py2 = 25; for (let i = 1; i <= 9; i++) { const a = -Math.PI / 2 + (i / 9) * 4.4, x = cos(a + Math.PI) * 9 * (i > 0 ? 1 : 0), y = 16 + sen(a + Math.PI) * 9; if (i > 1) m.limb(px2, py2, 0, x, y, 0, 2.2, 2.2, CR, { id: m.pid }); px2 = x; py2 = y; } }, { w: 46, h: 80, ox: 23, oy: 74, s: 1.5, yaw: 20 });
  // a sede da Trampo S.A. com a placa do estacionamento
  def('sede', () => { const w = 380, h = 214, b = new Bmp(w, h, w / 2, h - 1), V2 = C.list(['#0c1a3a', '#1c3a6c', '#3a70a8', '#78b4d8', '#d0f0fc']), vid = (x0, y0, ww, hh, s2) => b.rect(x0, y0, ww, hh, (x, y) => { const i = (x - x0) % 15, j = (y - y0) % 11; if (i < 2 || j < 1) return V2[1]; const k = U.hash2(((x - x0) / 15) | 0, ((y - y0) / 11) | 0, s2); return k > 0.9 ? C.of('#ffe8a0') : D.pick(V2, 0.46 + (1 - (y - y0) / hh) * 0.3 + (U.mod(x + y * 0.8, 120) < 20 ? 0.26 : 0) + (k - 0.5) * 0.2, x, y); }); b.rect(20, 62, 110, 152, PAL.out); vid(21, 63, 108, 150, 3); b.rect(250, 62, 110, 152, PAL.out); vid(251, 63, 108, 150, 4); b.rect(108, 8, 164, 206, PAL.out); vid(110, 10, 160, 204, 5); b.rect(110, 10, 160, 4, V2[4]); b.rect(118, 20, 144, 44, PAL.out); b.rect(119, 21, 142, 42, (x, y) => D.pick(C.list(['#2a0a14', '#6a1420', '#a82430']), 0.9 - (y - 21) / 60, x, y)); const t = KA.big('TRAMPO S.A.', { h: 20, th: 0.26, gap: 0.14, fill: ['#fff6c0', '#ffd040', '#f09018'], ext: ['#5a2a08'] }); b.paste(t.w > 136 ? t.scale(136 / t.w) : t, 190 - Math.min(136, t.w) / 2, 28);
    b.rect(0, 148, w, 66, PAL.out); b.rect(1, 149, w - 2, 65, (x, y) => pick(C.list(['#5a5468', '#8a8494', '#b4aeb4', '#dcd6d0']), 0.7 - (y - 149) / 120 + (x % 46 < 1 ? -0.4 : 0) + (ru(x, y) - 0.5) * 0.3, x, y)); b.rect(1, 149, w - 2, 4, '#f4ece0'); b.rect(140, 160, 100, 54, '#0c0a18'); b.rect(143, 163, 94, 51, (x, y) => D.pick(C.list(['#141024', '#2a2444', '#4a4070']), 0.2 + (y - 163) / 60, x, y)); for (let i = 0; i < 5; i++) b.rect(150 + i * 18, 166, 10, 2, '#ffe8a0'); b.rect(132, 150, 116, 12, '#ffbf30'); b.rect(132, 150, 116, 12, (x, y) => (U.mod(x + y, 14) < 7 ? C.of('#20141c') : C.of('#ffbf30'))); b.roundRect(150, 146, 80, 18, 3, '#20141c'); b.roundRect(151, 147, 78, 16, 2, '#1c4a9a'); b.text('ESTACIONAMENTO', 190, 152, '#ffffff', { align: 'center', shadow: null }); for (const x of [24, 262]) { b.roundRect(x, 166, 92, 30, 3, '#20141c'); b.rect(x + 3, 169, 86, 24, '#06200f'); b.text('VAGAS LIVRES', x + 46, 172, '#40f080', { align: 'center', shadow: null }); b.text('1', x + 46, 182, '#ff6a50', { align: 'center', shadow: null }); } return b; });
  // carros vistos de cima para a manobra final
  const tq = new Map(), receitaT = tipo => { if (tipo === 'possante') return [m => F.possante(m, { hy: 0, orelha: -20, face: { mouth: 'grin' } }), { w: 100, h: 130, ox: 50, oy: 65, s: 1.55, yaw: 180, pitch: 76, ss: 2 }]; const T2 = TIPOS[tipo], L = Math.ceil((T2.L * 2 + T2.H * 0.5 + 10) * 1.55); return [m => T2.m(m, 0), { w: 88, h: L, ox: 44, oy: L / 2, s: 1.55, yaw: 180, pitch: 78, ss: 2 }]; };
  F.topo = (tipo, cor = 'verm') => { const k = tipo + cor; let b = tq.get(k); if (!b) tq.set(k, b = cor === 'verm' ? KA.photo(...receitaT(tipo)) : F.topo(tipo).swapRamp(F.CORES.verm, F.CORES[cor])); return b; };
  F.topoG = function* (tipo) { const k = tipo + 'verm'; if (!tq.has(k)) yield* fatiada(...receitaT(tipo), b => { if (!tq.has(k)) tq.set(k, b); }); };
  // pátio lotado visto de cima; a vaga livre fica no centro de (276, 100)
  F.VAGA = [258, 104];
// Sr. Catraca visto de cima, no teto solar (frente para o alto)
  def('vaga:chefe', () => { const b = new Bmp(40, 34, 20, 18), T3 = rp('#2e3258', 4), CZ = rp('#8c92a4', 5); b.ellipse(20, 20, 17, 8, (x, y) => pick(T3, 0.75 - y / 40 + (x < 20 ? 0.1 : -0.1), x, y)); b.rect(17, 11, 6, 8, '#e8e4f0'); b.rect(19, 9, 2, 8, '#e23040'); b.roundRect(11, 9, 18, 17, 3, (x, y) => pick(CZ, 0.9 - (y - 9) / 26 - (x - 11) / 70, x, y)); for (let i = 0; i < 3; i++) b.rect(13, 13 + i * 4, 14, 1, CZ[1]); b.ellipse(20, 17, 4, 4, '#a01828'); b.ellipse(19, 16, 2, 2, '#ff9080'); for (const x of [6, 34]) b.ellipse(x, 14, 3, 4, '#f4f0f8'); return b.outline(); });
  const PAT = C.list(['#2c2a3a', '#3a384a', '#4a485c', '#5c5a70']), asfalto = (b, y0, y1) => { for (let y = y0; y < y1; y++) for (let x = 0; x < b.w; x++) b.px[y * b.w + x] = pick(PAT, 0.55 + (ru(x, y) - 0.5) * 0.7 + gr(x, y) * 0.3, x, y, 0.8); }; let chaoP = null;
  F.patioG = function* () { const b = new Bmp(640, 420); for (let y = 0; y < 420; y += 30) { asfalto(b, y, y + 30); yield; } chaoP = b; for (const [t, c] of [['hatch', 'azul'], ['seda', 'pra'], ['perua', 'verd'], ['seda', 'roxo'], ['hatch', 'bran']]) { F.topo(t, c); yield; } KA.art.get('f2:vaga:patio'); };
  def('vaga:patio', () => { const w = 640, h = 420, b = chaoP || new Bmp(w, h); if (!chaoP) asfalto(b, 0, h); const lin = (x, y, ww, hh) => tinta(b, x, y, ww, hh, '#f4f0e4', 0.9);
    b.rect(0, 0, w, 40, (x, y) => pick(PAS.lajota(C.list(['#7a7484', '#b0a8a8', '#d4ccc4', '#f0e8dc']), 20)(x, y), 0.5, x, y) || PAS.lajota(C.list(['#7a7484', '#b0a8a8', '#d4ccc4', '#f0e8dc']), 20)(x, y)); b.rect(0, 40, w, 4, '#fff4e0'); b.rect(0, 44, w, 3, '#6a6474'); b.rect(0, 370, w, 50, (x, y) => pick(C.list(['#1c4a30', '#2c6c3c', '#48944a', '#74bc5c']), 0.5 + (ru(x * 2, y * 2) - 0.5) * 0.9, x, y)); b.rect(0, 366, w, 4, '#fff4e0');
    const R3 = U.rng(8), ts = ['hatch', 'seda', 'perua', 'seda', 'hatch'], cs = ['azul', 'pra', 'verd', 'roxo', 'bran', 'verm', 'lara']; for (let i = 0; i <= 9; i++) lin(26 + i * 65, 56, 4, 96), lin(26 + i * 65, 262, 4, 96); for (let i = 0; i < 9; i++) for (const y of [104, 310]) { const x = 28 + i * 65 + 32.5; if (y === 104 && i === 3) continue; const cr = F.topo(ts[R3.int(5)], cs[(i * 3 + (y > 200 ? 2 : 0)) % 7]); for (let j = -34; j < 38; j++) for (let k = -22; k < 26; k++) esc(b, x + k + 3, y + j + 5, '#140e20', 0.4); b.paste(y > 200 ? cr.rot90().rot90() : cr, x - cr.w / 2 + 2, y - cr.h / 2); }
    // seta e letreiro da última vaga
    b.text('ÚLTIMA', 258, 74, '#ffe070', { align: 'center', shadow: '#20141c' }); b.text('VAGA', 258, 86, '#ffe070', { align: 'center', shadow: '#20141c' }); for (let i = 0; i < 3; i++) { tinta(b, 60 + i * 200, 204, 70, 6, '#f4f0e4', 0.8); b.poly([[130 + i * 200, 194], [150 + i * 200, 207], [130 + i * 200, 220]], '#d8d4cc'); } bueiro(b, 420, 230, 11); mancha(b, 180, 240, 30, 14, '#100a1a', 0.4, R3); mancha(b, 470, 190, 22, 12, '#100a1a', 0.4, R3); for (let i = 0; i < 5; i++) racha(b, R3() * w, 60 + R3() * 290, 40, R3); return b; });

  /* figurinhas do álbum (56x64) */
  const molduraF = (c1, c2, fn) => () => { const b = new Bmp(56, 64); b.gradV(0, 0, 56, 64, [c1, c2], { steps: 12 }); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, a2 = a + 0.3; b.poly([[28, 34], [28 + cos(a) * 60, 34 + sen(a) * 60], [28 + cos(a2) * 60, 34 + sen(a2) * 60]], (x, y) => C.mix(b.get(x, y) || C.of(c1), '#ffffff', 0.16)); } fn(b); return b; };
  KA.art.def('fig:1:0', molduraF('#8cd0f4', '#e8b060', b => { const c = KA.photo(m => F.possante(m, { orelha: -76, face: { mouth: 'grin', eyes: 'happy' } }), { w: 56, h: 52, ox: 27, oy: 42, s: 0.74, yaw: -38, pitch: 14, ss: 3 }); for (const [x, y, z] of [[9, 12, 3], [46, 9, 2], [40, 18, 1], [16, 20, 1]]) { b.line(x - z, y, x + z, y, '#ffffff'); b.line(x, y - z, x, y + z, '#ffffff'); } b.ellipse(28, 54, 24, 5, '#5a4a6a'); b.paste(c, 0, 12); }));
  KA.art.def('fig:1:1', molduraF('#6a4ab0', '#f0a0a0', b => { b.rect(0, 52, 20, 12, '#8a8494'); b.rect(0, 52, 20, 2, '#f0ece8'); b.rect(44, 56, 12, 8, '#8a8494'); const c = KA.photo(m => F.possante(m, { orelha: -90, face: { mouth: 'scream', eyes: 'wide' } }), { w: 56, h: 52, ox: 28, oy: 36, s: 0.68, yaw: -62, pitch: 6, roll: -18, ss: 3 }); for (let i = 0; i < 6; i++) b.line(2, 20 + i * 6, 12, 18 + i * 6, '#ffffff'); b.paste(c, 1, 4); }));
  KA.art.def('fig:1:2', molduraF('#a83050', '#f8c060', b => { const m1 = KA.photo(m => TIPOS.pamonha.m(m, 0), { w: 56, h: 60, ox: 28, oy: 52, s: 0.8, yaw: 150, pitch: 12, ss: 3 }); b.ellipse(28, 56, 22, 5, '#6a3040'); b.paste(m1.swapRamp(F.CORES.verm, F.CORES.amar), 0, 4); }));

})(typeof window !== 'undefined' ? window : globalThis);
