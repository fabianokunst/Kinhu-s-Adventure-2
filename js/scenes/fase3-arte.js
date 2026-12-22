'use strict';
/* =========================================================
   FASE 3 — CORRE QUE O PONTO FECHA! (arte)

   1. ferramentas e materiais        6. objetos, gente e placas
   2. rasterizador do corredor       7. a BOLA DE PAPELADA
   3. texturas de cada trecho        8. a IMPRESSORA 9000
   4. Kinhu de costas e de frente    9. relógio de ponto e final
   5. obstáculos e inimigos         10. figurinhas do álbum

   Tudo que a lógica (fase3.js) usa fica em KA.f3 e no banco
   KA.art com o prefixo 'f3:'.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, PAL = KA.PAL, Bmp = KA.Bmp, mat = KA.mat, W = KA.W, H = KA.H, TAU = U.TAU;
  const F3 = KA.f3 = {}, def = (n, f) => KA.art.def('f3:' + n, f), get = F3.get = n => KA.art.get('f3:' + n), R = (...c) => C.list(c), imul = Math.imul;

  /* =======================================================
     1. FERRAMENTAS
     ======================================================= */
  // sprite com versões menores já prontas (média dos pixels): longe fica limpo, sem chiado
  function meio(b) {
    const w = (b.w + 1) >> 1, h = (b.h + 1) >> 1, o = new Bmp(w, h, b.ox / 2, b.oy / 2);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let r = 0, g = 0, l = 0, m = 0;
      for (let k = 0; k < 4; k++) { const X = x * 2 + (k & 1), Y = y * 2 + (k >> 1); if (X >= b.w || Y >= b.h) continue; const c = b.px[Y * b.w + X]; if (c) { r += c & 255; g += (c >>> 8) & 255; l += (c >>> 16) & 255; m++; } }
      if (m >= 2) o.px[y * w + x] = (0xff000000 | (((l / m) | 0) << 16) | (((g / m) | 0) << 8) | ((r / m) | 0)) >>> 0;
    }
    return o;
  }
  const mips = new Map();
  F3.mip = b => { let m = mips.get(b); if (!m) { const a = meio(b), c = meio(a); m = [b, a, c, meio(c)]; mips.set(b, m); } return m; };
  /* desenha um sprite na escala s escolhendo a versão certa. o = opções do sprEx (alpha, flip, rot, tint, sx, sy...) */
  F3.spr = (g, b, x, y, s, o) => {
    if (s < 0.02) return; const m = F3.mip(b), n = s < 0.17 ? 3 : s < 0.34 ? 2 : s < 0.68 ? 1 : 0, q = m[n];
    if (!o && n === 0 && s > 0.97 && s < 1.03) { g.spr(b, x, y); return; }
    const p = o ? Object.assign({}, o) : {}; p.s = s * (1 << n); g.sprEx(q, x, y, p);
  };

  /* =======================================================
     2. O CORREDOR
     Desenha polígonos com textura em perspectiva correta: piso e
     teto são varridos por LINHA, paredes por COLUNA (nos dois casos
     a distância é constante ao longo da varredura, como no Mode 7).
     Assim a câmera pode girar 360 graus dentro do corredor.
     ======================================================= */
  const fb = KA.gfx.fb, PERTO = 12;
  const vL = new Float64Array(8), vA = new Float64Array(8), vD = new Float64Array(8), vU = new Float64Array(8), vV = new Float64Array(8);          // entrada: lateral, altura abaixo da câmera, distância, textura
  const pP = new Float64Array(12), pS = new Float64Array(12), pW = new Float64Array(12), pU = new Float64Array(12), pV = new Float64Array(12);    // projetado
  const T3 = F3.T = {
    cam: { x: 0, y: 120, z: 0, yaw: 0, hor: 72, f: 220, cx: W / 2, s: 0, c: 1 },
    x0: 0, y0: 0, x1: W, y1: H,                 // janela de recorte
    recorta(x0, y0, x1, y1) { T3.x0 = Math.max(0, x0 | 0); T3.y0 = Math.max(0, y0 | 0); T3.x1 = Math.min(W, Math.ceil(x1)); T3.y1 = Math.min(H, Math.ceil(y1)); },
    // vértice k no espaço da câmera
    v(k, l, a, d, u, v) { vL[k] = l; vA[k] = a; vD[k] = d; vU[k] = u; vV[k] = v; },
    /* cola a textura T no polígono de n vértices já informado.
       coluna: true para paredes. nev: tabela de neblina { q, k, e }. luz: 0..256 */
    face(T, n, coluna, nev, luz = 256) {
      const cam = T3.cam, f = cam.f, sa = coluna ? pS : pP, sb = coluna ? pP : pS; let m = 0;
      // recorte no plano próximo + projeção
      for (let i = 0; i < n; i++) {
        const j = i + 1 === n ? 0 : i + 1, a = vD[i], b = vD[j];
        if (a >= PERTO) { const w = 1 / a; sa[m] = cam.cx + vL[i] * f * w; sb[m] = cam.hor + vA[i] * f * w; pW[m] = w; pU[m] = vU[i] * w; pV[m] = vV[i] * w; m++; }
        if ((a >= PERTO) !== (b >= PERTO)) { const t = (PERTO - a) / (b - a), w = 1 / PERTO; sa[m] = cam.cx + (vL[i] + (vL[j] - vL[i]) * t) * f * w; sb[m] = cam.hor + (vA[i] + (vA[j] - vA[i]) * t) * f * w; pW[m] = w; pU[m] = (vU[i] + (vU[j] - vU[i]) * t) * w; pV[m] = (vV[i] + (vV[j] - vV[i]) * t) * w; m++; }
      }
      if (m < 3) return;
      // limites na tela
      let s0 = Infinity, s1 = -Infinity, p0 = Infinity, p1 = -Infinity;
      for (let i = 0; i < m; i++) { if (pS[i] < s0) s0 = pS[i]; if (pS[i] > s1) s1 = pS[i]; if (pP[i] < p0) p0 = pP[i]; if (pP[i] > p1) p1 = pP[i]; }
      const cs0 = coluna ? T3.x0 : T3.y0, cs1 = coluna ? T3.x1 : T3.y1, cp0 = coluna ? T3.y0 : T3.x0, cp1 = coluna ? T3.y1 : T3.x1;
      if (p1 <= cp0 || p0 >= cp1) return;
      const a0 = Math.max(cs0, Math.ceil(s0 - 0.5)), a1 = Math.min(cs1, Math.ceil(s1 - 0.5)); if (a0 >= a1) return;
      // gradientes de 1/d, u/d e v/d na tela (usa o maior triângulo)
      let det = 0, B = 1, Q = 2;
      for (let i = 1; i + 1 < m; i++) { const e = (pP[i] - pP[0]) * (pS[i + 1] - pS[0]) - (pP[i + 1] - pP[0]) * (pS[i] - pS[0]); if (Math.abs(e) > Math.abs(det)) { det = e; B = i; Q = i + 1; } }
      if (Math.abs(det) < 1e-7) return;
      const id = 1 / det, bp = pP[B] - pP[0], bs = pS[B] - pS[0], qp = pP[Q] - pP[0], qs = pS[Q] - pS[0];
      const bw = pW[B] - pW[0], qw = pW[Q] - pW[0], bu = pU[B] - pU[0], qu = pU[Q] - pU[0], bv = pV[B] - pV[0], qv = pV[Q] - pV[0];
      const Wp = (bw * qs - qw * bs) * id, Ws = (qw * bp - bw * qp) * id, Up = (bu * qs - qu * bs) * id, Us = (qu * bp - bu * qp) * id, Vp = (bv * qs - qv * bs) * id, Vs = (qv * bp - bv * qp) * id;
      const passo = coluna ? W : 1, linha = coluna ? 1 : W, niveis = T.levels, nq = nev.q, nk = nev.k, ne = nev.e, vidro = T.vidro;
      for (let s = a0; s < a1; s++) {
        const sc = s + 0.5; let xa = Infinity, xb = -Infinity;
        for (let i = 0, j = m - 1; i < m; j = i++) { const si = pS[i], sj = pS[j]; if ((si <= sc) !== (sj <= sc)) { const x = pP[i] + ((sc - si) * (pP[j] - pP[i])) / (sj - si); if (x < xa) xa = x; if (x > xb) xb = x; } }
        const i0 = Math.max(cp0, Math.ceil(xa - 0.5)), i1 = Math.min(cp1, Math.ceil(xb - 0.5)), N = i1 - i0; if (N <= 0) continue;
        const dp = i0 + 0.5 - pP[0], ds = sc - pS[0]; let w = pW[0] + Wp * dp + Ws * ds, uw = pU[0] + Up * dp + Us * ds, vw = pV[0] + Vp * dp + Vs * ds;
        const we = w + Wp * (N - 1); if (w <= 0 || we <= 0) continue;
        const wm = (w + we) * 0.5, d = 1 / wm, plano = Math.abs(we - w) < wm * 0.012;
        // nível de detalhe
        const um = (uw + Up * (N - 1) * 0.5) * d, vm = (vw + Vp * (N - 1) * 0.5) * d;
        let q = Math.max(Math.abs((Up - um * Wp) * d) + Math.abs((Vp - vm * Wp) * d), (Math.abs((Us - um * Ws) * d) + Math.abs((Vs - vm * Ws) * d)) * 0.42), lv = 0;
        while (q > 1.35 && lv < niveis.length - 1) { q *= 0.5; lv++; }
        const L = niveis[lv], tp = L.px, tw = L.w, mu = T.mu >> lv, mv = T.mv < 0 ? -1 : T.mv >> lv, esc = 65536 / (1 << lv);
        // luz e neblina desta linha/coluna
        const fi = Math.min(255, (d * ne) | 0); let kq = nq[fi], kk = nk[fi]; if (luz !== 256) { kq = (kq * luz) >> 8; kk = (((imul(kk & 0xff00ff, luz) >>> 8) & 0xff00ff) | ((imul(kk & 0xff00, luz) >>> 8) & 0xff00)); }
        const krb = kk & 0xff00ff, kg = kk & 0xff00;
        let di = s * linha + i0 * passo;
        if (plano) {
          let u = Math.round(uw / w * esc), v = Math.round(vw / w * esc); const ue = Math.round((uw + Up * (N - 1)) / we * esc), ve = Math.round((vw + Vp * (N - 1)) / we * esc);
          let du = N > 1 ? ((ue - u) / (N - 1)) | 0 : 0, dv = N > 1 ? ((ve - v) / (N - 1)) | 0 : 0;
          if (mv < 0) { const mx = L.h * 65536 - 1; if (v < 0) v = 0; else if (v > mx) v = mx; const fim = v + dv * (N - 1); if (fim < 0) dv = Math.ceil(-v / Math.max(1, N - 1)); else if (fim > mx) dv = Math.floor((mx - v) / Math.max(1, N - 1)); }
          if (vidro) { for (let i = 0; i < N; i++, di += passo, u = (u + du) | 0, v = (v + dv) | 0) { const c = tp[((v >> 16) & mv) * tw + ((u >> 16) & mu)]; if (!c) continue; const al = c >>> 24, o = (((imul(c & 0xff00ff, kq) >>> 8) & 0xff00ff) + krb) | (((imul(c & 0xff00, kq) >>> 8) & 0xff00) + kg); if (al === 255) fb[di] = 0xff000000 | o; else { const b = fb[di], r = 256 - al; fb[di] = 0xff000000 | (((imul(b & 0xff00ff, r) + imul(o & 0xff00ff, al)) >>> 8) & 0xff00ff) | (((imul(b & 0xff00, r) + imul(o & 0xff00, al)) >>> 8) & 0xff00); } } }
          else if (kq === 256) { for (let i = 0; i < N; i++, di += passo, u = (u + du) | 0, v = (v + dv) | 0) { const c = tp[((v >> 16) & mv) * tw + ((u >> 16) & mu)]; if (c) fb[di] = c; } }
          else for (let i = 0; i < N; i++, di += passo, u = (u + du) | 0, v = (v + dv) | 0) { const c = tp[((v >> 16) & mv) * tw + ((u >> 16) & mu)]; if (c) fb[di] = 0xff000000 | (((imul(c & 0xff00ff, kq) >>> 8) & 0xff00ff) + krb) | (((imul(c & 0xff00, kq) >>> 8) & 0xff00) + kg); }
        } else { // rampas vistas de lado: divide a cada pixel
          const h1 = L.h - 1, k1 = 1 / (1 << lv);
          for (let i = 0; i < N; i++, di += passo, w += Wp, uw += Up, vw += Vp) {
            const z = k1 / w; let v = Math.floor(vw * z); if (mv < 0) v = v < 0 ? 0 : v > h1 ? h1 : v; else v &= mv;
            const c = tp[v * tw + (Math.floor(uw * z) & mu)]; if (!c) continue; const al = c >>> 24, o = (((imul(c & 0xff00ff, kq) >>> 8) & 0xff00ff) + krb) | (((imul(c & 0xff00, kq) >>> 8) & 0xff00) + kg);
            if (al === 255) fb[di] = 0xff000000 | o; else { const b = fb[di], r = 256 - al; fb[di] = 0xff000000 | (((imul(b & 0xff00ff, r) + imul(o & 0xff00ff, al)) >>> 8) & 0xff00ff) | (((imul(b & 0xff00, r) + imul(o & 0xff00, al)) >>> 8) & 0xff00); }
          }
        }
      }
    },
  };
  // prepara uma textura: larguras em potência de 2; altura livre só nas paredes (mv = -1)
  F3.tex = (b, o = {}) => { const p2 = n => (n & (n - 1)) === 0, t = KA.gfx.tex(b, { max: 5 }); return { levels: t.levels, mu: b.w - 1, mv: p2(b.h) && !o.parede ? b.h - 1 : -1, vidro: !!o.vidro, w: b.w, h: b.h }; };
  // textura com partes translúcidas: gfx.tex perde o alfa nas reduções, então refaz aqui
  F3.texVidro = (b, o = {}) => {
    const levels = [b]; while (levels[levels.length - 1].w > 8 && levels[levels.length - 1].h > 8 && levels.length < 5) {
      const s = levels[levels.length - 1], n = new Bmp(s.w >> 1, s.h >> 1);
      for (let y = 0; y < n.h; y++) for (let x = 0; x < n.w; x++) { let r = 0, g = 0, l = 0, a = 0; for (let k = 0; k < 4; k++) { const c = s.px[(y * 2 + (k >> 1)) * s.w + x * 2 + (k & 1)], q = c >>> 24; r += (c & 255) * q; g += ((c >>> 8) & 255) * q; l += ((c >>> 16) & 255) * q; a += q; } if (a > 24) n.px[y * n.w + x] = (((a >> 2) << 24) | (((l / a) | 0) << 16) | (((g / a) | 0) << 8) | ((r / a) | 0)) >>> 0; }
      levels.push(n);
    }
    return { levels, mu: b.w - 1, mv: (b.h & (b.h - 1)) === 0 && !o.parede ? b.h - 1 : -1, vidro: true, w: b.w, h: b.h };
  };
  /* tabela de neblina: cor final = textura * q + k. { c: cor, de, ate, max } */
  F3.neblina = (c, de, ate, max = 1) => { const q = new Uint16Array(256), k = new Uint32Array(256), e = 256 / (ate * 1.02), v = C.of(c); for (let i = 0; i < 256; i++) { const t = Math.pow(U.clamp01((i / e - de) / (ate - de)), 0.8) * max, a = Math.round(t * 256); q[i] = 256 - a; k[i] = ((((v & 0xff00ff) * a) >>> 8) & 0xff00ff) | ((((v & 0xff00) * a) >>> 8) & 0xff00); } return { q, k, e, c: v, de, ate, max }; };

  /* ---------- a pista: um caminho feito de anéis de 64 unidades ----------
     1 unidade = 1 pixel na distância do Kinhu. Cada anel tem curva, subida
     e um tema (lista de faces: h = piso/teto, v = parede). */
  const SEG = F3.SEG = 64;
  F3.Pista = class {
    constructor() { this.X = [0]; this.Z = [0]; this.A = [0]; this.Y = [0]; this.S = [0]; this.K = [1]; this.anel = []; }
    get n() { return this.anel.length; }
    // adiciona um anel. curva em radianos por anel; sobe em unidades por anel
    add(tema, curva = 0, sobe = 0, extra) {
      const i = this.anel.length, a = this.A[i], m = a + curva / 2, b = a + curva; this.X.push(this.X[i] + Math.sin(m) * SEG); this.Z.push(this.Z[i] + Math.cos(m) * SEG); this.A.push(b); this.Y.push(this.Y[i] + sobe); this.S.push(Math.sin(b)); this.K.push(Math.cos(b));
      this.anel.push(Object.assign({ t: tema, e: 0, d: 0, buraco: 0, portal: 0, luz: 256 }, extra)); return this;
    }
    // ponto do mundo na distância z do caminho, x para o lado, h acima do piso
    pos(z, x = 0, h = 0, o = {}) {
      const f = U.clamp(z / SEG, 0, this.n - 1e-6), i = Math.floor(f), t = f - i, a = U.lerp(this.A[i], this.A[i + 1], t), s = Math.sin(a), c = Math.cos(a);
      o.x = U.lerp(this.X[i], this.X[i + 1], t) + c * x; o.z = U.lerp(this.Z[i], this.Z[i + 1], t) - s * x; o.y = U.lerp(this.Y[i], this.Y[i + 1], t) + h; o.a = a; o.i = i; return o;
    }
    chao(z) { const f = U.clamp(z / SEG, 0, this.n - 1e-6), i = Math.floor(f); return U.lerp(this.Y[i], this.Y[i + 1], f - i); }
  };
  // ponto do mundo → tela: { x, y, s (escala), d } ou null
  F3.proj = (p, o = {}) => { const c = T3.cam, dx = p.x - c.x, dz = p.z - c.z, d = dx * c.s + dz * c.c; if (d < PERTO) return null; const s = c.f / d; o.x = c.cx + (dx * c.c - dz * c.s) * s; o.y = c.hor + (c.y - p.y) * s; o.s = s; o.d = d; return o; };

  const MAXB = 200, bl = new Float64Array(MAXB), bd = new Float64Array(MAXB), bdl = new Float64Array(MAXB), bdd = new Float64Array(MAXB), by = new Float64Array(MAXB), jan = [];
  for (let i = 0; i < MAXB; i++) jan.push([0, 0, W, H]);
  /* desenha os anéis visíveis de trás para a frente.
     o = { ic: anel da câmera, frente, atras: quantos anéis olhar para cada lado, meio(i): coisas atrás das divisórias, sprites(i) } */
  let cbMeio = null; F3.tick = 0;
  // fecha o fundo do corredor com a cor da neblina (quando ele não termina numa curva)
  const tampa = (g, P, i, k) => { const t = P.anel[U.clamp(i, 0, P.n - 1)].t; if (!t.fechado) return; const hw = t.hw, c = T3.cam, q = (x, a) => { const d = bd[k] + bdd[k] * x; return d < PERTO ? null : [c.cx + ((bl[k] + bdl[k] * x) * c.f) / d, c.hor + ((by[k] - a) * c.f) / d]; }, p = [q(-hw, t.alt), q(hw, t.alt), q(hw, 0), q(-hw, 0)]; if (p.every(Boolean)) g.poly(p, t.nev.c); };
  F3.corredor = (g, P, o) => {
    const cam = T3.cam; cam.s = Math.sin(cam.yaw); cam.c = Math.cos(cam.yaw);
    const ic = U.clamp(o.ic, 0, P.n - 1), i0 = Math.max(0, ic - (o.atras || 0)), i1 = Math.min(P.n, ic + (o.frente || 40) + 1);
    for (let i = i0; i <= i1; i++) { const k = i - i0, dx = P.X[i] - cam.x, dz = P.Z[i] - cam.z; bl[k] = dx * cam.c - dz * cam.s; bd[k] = dx * cam.s + dz * cam.c; bdl[k] = P.K[i] * cam.c + P.S[i] * cam.s; bdd[k] = P.K[i] * cam.s - P.S[i] * cam.c; by[k] = cam.y - P.Y[i]; }
    // janela visível de cada anel (paredes fechadas escondem o que vem depois da curva)
    let fim = i1 - 1; const reto = Math.abs(U.angDiff(P.A[ic], cam.yaw)) < 0.6;
    cbMeio = o.meio || null; tampa(g, P, i0, 0); { let w = [0, 0, W, H]; for (let i = ic; i < i1; i++) { const J = jan[i - i0], t = P.anel[i].t; J[0] = w[0]; J[1] = w[1]; J[2] = w[2]; J[3] = w[3]; if (!reto || !t.fechado) continue; const k = i + 1 - i0, hw = t.hw, d0 = bd[k] - bdd[k] * hw, d1 = bd[k] + bdd[k] * hw; if (d0 < 40 || d1 < 40) continue; const xa = cam.cx + ((bl[k] - bdl[k] * hw) * cam.f) / d0, xb = cam.cx + ((bl[k] + bdl[k] * hw) * cam.f) / d1, dm = Math.min(d0, d1), dM = Math.max(d0, d1); w = [Math.max(w[0], xa - 1), Math.max(w[1], cam.hor + ((by[k] - t.alt) * cam.f) / ((by[k] - t.alt) < 0 ? dm : dM) - 1), Math.min(w[2], xb + 1), Math.min(w[3], cam.hor + (by[k] * cam.f) / (by[k] > 0 ? dm : dM) + 1)]; if (w[2] - w[0] < 1 || w[3] - w[1] < 1) { fim = i; break; } } } if (fim === i1 - 1 && i1 > ic + 1) tampa(g, P, i1 - 1, i1 - i0);
    for (let i = i0; i < ic; i++) { const J = jan[i - i0]; J[0] = 0; J[1] = 0; J[2] = W; J[3] = H; }
    const um = (i, inv) => { const k = i - i0; if (bd[k] < PERTO - 90 && bd[k + 1] < PERTO - 90) return; const J = jan[k]; T3.recorta(J[0], J[1], J[2], J[3]); anel(P, i, k, inv); if (inv && P.anel[i].portal) portal(P, i, k, true); if (o.sprites) { T3.recorta(0, 0, W, H); o.sprites(i); } };
    for (let i = fim; i > ic; i--) { um(i); portal(P, i, i - i0, false); }
    for (let i = i0; i < ic; i++) um(i, true);
    um(ic); T3.recorta(0, 0, W, H); if (P.anel[ic].portal) portal(P, ic, ic - i0, false);
  };
  const v4 = (k, xa, xb, ha0, hb0, ha1, hb1, u0, u1, v0, v1) => { T3.v(0, bl[k] + bdl[k] * xa, ha0, bd[k] + bdd[k] * xa, u0, v0); T3.v(1, bl[k] + bdl[k] * xb, hb0, bd[k] + bdd[k] * xb, u1, v0); T3.v(2, bl[k + 1] + bdl[k + 1] * xb, hb1, bd[k + 1] + bdd[k + 1] * xb, u1, v1); T3.v(3, bl[k + 1] + bdl[k + 1] * xa, ha1, bd[k + 1] + bdd[k + 1] * xa, u0, v1); };
  const lado4 = (k, x, y0, y1, u0, u1, v0, v1) => { T3.v(0, bl[k] + bdl[k] * x, by[k] - y1, bd[k] + bdd[k] * x, u0, v0); T3.v(1, bl[k + 1] + bdl[k + 1] * x, by[k + 1] - y1, bd[k + 1] + bdd[k + 1] * x, u1, v0); T3.v(2, bl[k + 1] + bdl[k + 1] * x, by[k + 1] - y0, bd[k + 1] + bdd[k + 1] * x, u1, v1); T3.v(3, bl[k] + bdl[k] * x, by[k] - y0, bd[k] + bdd[k] * x, u0, v1); };
  function anel(P, i, k, inv) {
    const A = P.anel[i], t = A.t, nev = t.nev, luz = A.luz;
    for (const f of t.faces) {
      if (f.meio) { if (cbMeio) cbMeio(i); continue; }
      if (f.v) { // parede: módulos de 128 unidades (2 anéis)
        const ms = f.pisca && ((F3.tick >> 3) + (i >> 1) * 5) % 7 < 2 ? f.pisca : f.tex, id = f.x < 0 ? A.e : A.d, T = ms[id < 0 ? 0 : id % ms.length]; if (id < 0 && f.some) continue; const n = f.anda === 1 ? (i & 3) * 64 : (i & 1) * 64, inv = f.x > 0, u0 = inv ? 128 - n : n, u1 = inv ? 64 - n : n + 64;
        lado4(k, f.x, f.y0, f.y1, u0, u1, 0, T.h); T3.face(T, 4, true, nev, luz);
      } else {
        const T = f.tex, TL = T.h, e = f.esc || 1, v1 = TL - ((i * SEG * e) % TL), v0 = v1, vv = v0 - SEG * e, y = f.y;
        if (!f.vao || !A.buraco) { v4(k, f.a, f.b, by[k] - y, by[k] - y, by[k + 1] - y, by[k + 1] - y, f.u0, f.u1, v0, vv); T3.face(T, 4, false, nev, luz); }
        else { const c = [f.a, -36, 36, f.b], ku = (f.u1 - f.u0) / (f.b - f.a); for (let q = 0; q < 3; q++) if (!(A.buraco & (1 << q))) { v4(k, c[q], c[q + 1], by[k] - y, by[k] - y, by[k + 1] - y, by[k + 1] - y, f.u0 + (c[q] - f.a) * ku, f.u0 + (c[q + 1] - f.a) * ku, v0, vv); T3.face(T, 4, false, nev, luz); } }
      }
    }
    // espessura do piso no fim de um buraco
    const an = i > 0 && !inv ? P.anel[i - 1].buraco & ~A.buraco : 0; if (an && t.borda) { const c = [-t.piso, -36, 36, t.piso], T = t.borda, l = x => bl[k] + bdl[k] * x, d = x => bd[k] + bdd[k] * x; for (let q = 0; q < 3; q++) if (an & (1 << q)) { const a = c[q], b = c[q + 1]; T3.v(0, l(a), by[k], d(a), 0, 0); T3.v(1, l(b), by[k], d(b), T.w, 0); T3.v(2, l(b), by[k] + 16, d(b), T.w, T.h); T3.v(3, l(a), by[k] + 16, d(a), 0, T.h); T3.face(T, 4, true, nev, luz); } }
  }
  // arco/pilares na borda do anel i, com espessura
  function portal(P, i, k, inv) {
    const A = P.anel[i]; if (!A.portal) return; const p = A.t.portais && A.t.portais[A.portal - 1]; if (!p) return; const nev = A.t.nev, J = jan[k]; T3.recorta(J[0], J[1], J[2], J[3]);
    const hw = p.hw || A.t.hw, al = p.alt || A.t.alt, w = p.w, e = p.esp / SEG, lx = (j, x) => bl[j] + bdl[j] * x, dx = (j, x) => bd[j] + bdd[j] * x, mx = (a, b) => a + (b - a) * e;
    for (const s of [-1, 1]) {
      const xe = s * hw, xi = s * (hw - w), T = p.pilar, y = by[k], y2 = mx(by[k], by[k + 1]);
      // lado de dentro (espessura)
      T3.v(0, lx(k, xi), y - al, dx(k, xi), 0, 0); T3.v(1, mx(lx(k, xi), lx(k + 1, xi)), y2 - al, mx(dx(k, xi), dx(k + 1, xi)), p.lado.w, 0); T3.v(2, mx(lx(k, xi), lx(k + 1, xi)), y2, mx(dx(k, xi), dx(k + 1, xi)), p.lado.w, p.lado.h); T3.v(3, lx(k, xi), y, dx(k, xi), 0, p.lado.h); T3.face(p.lado, 4, true, nev);
      if (inv) { const X = q => mx(lx(k, q), lx(k + 1, q)), Q = q => mx(dx(k, q), dx(k + 1, q)); T3.v(0, X(xe), y2 - al, Q(xe), 0, 0); T3.v(1, X(xi), y2 - al, Q(xi), T.w, 0); T3.v(2, X(xi), y2, Q(xi), T.w, T.h); T3.v(3, X(xe), y2, Q(xe), 0, T.h); T3.face(T, 4, true, nev); continue; }
      T3.v(0, lx(k, xe), y - al, dx(k, xe), 0, 0); T3.v(1, lx(k, xi), y - al, dx(k, xi), T.w, 0); T3.v(2, lx(k, xi), y, dx(k, xi), T.w, T.h); T3.v(3, lx(k, xe), y, dx(k, xe), 0, T.h); T3.face(T, 4, true, nev);
    }
    if (p.viga) { const T = p.viga, h = p.vh, xi = hw, y = by[k] - al; T3.v(0, lx(k, -xi), y + h, dx(k, -xi), 0, 0); T3.v(1, lx(k, xi), y + h, dx(k, xi), T.w, 0); const y2 = mx(by[k], by[k + 1]) - al + h; T3.v(2, mx(lx(k, xi), lx(k + 1, xi)), y2, mx(dx(k, xi), dx(k + 1, xi)), T.w, 8); T3.v(3, mx(lx(k, -xi), lx(k + 1, -xi)), y2, mx(dx(k, -xi), dx(k + 1, -xi)), 0, 8); T3.face(p.baixo || T, 4, false, nev); if (inv) { const X = q => mx(lx(k, q), lx(k + 1, q)), Q = q => mx(dx(k, q), dx(k + 1, q)); T3.v(0, X(-xi), y2 - h, Q(-xi), 0, 0); T3.v(1, X(xi), y2 - h, Q(xi), T.w, 0); T3.v(2, X(xi), y2, Q(xi), T.w, T.h); T3.v(3, X(-xi), y2, Q(-xi), 0, T.h); T3.face(T, 4, false, nev); T3.recorta(0, 0, W, H); return; } T3.v(0, lx(k, -xi), y, dx(k, -xi), 0, 0); T3.v(1, lx(k, xi), y, dx(k, xi), T.w, 0); T3.v(2, lx(k, xi), y + h, dx(k, xi), T.w, T.h); T3.v(3, lx(k, -xi), y + h, dx(k, -xi), 0, T.h); T3.face(T, 4, false, nev); }
    T3.recorta(0, 0, W, H);
  }

  const tp = {}, camV = (k, x, y, z, u, v) => { const c = T3.cam, dx = x - c.x, dz = z - c.z; T3.v(k, dx * c.c - dz * c.s, c.y - y, dx * c.s + dz * c.c, u, v); };
  /* adesivo no chão: cola T no piso entre z0 e z1, de xa a xb, acompanhando curvas e rampas.
     o = { h: altura, desl: rolagem da textura, rep: repetições no comprimento, luz } */
  F3.decal = (P, T, z0, z1, xa, xb, o = {}) => {
    const tot = z1 - z0, h = o.h === undefined ? 0.5 : o.h, L = T.h * (o.rep || 1), ds = o.desl || 0; let z = z0, n = 0;
    while (z < z1 - 0.01 && n++ < 40) {
      const zf = Math.min(z1, (Math.floor(z / SEG + 1e-6) + 1) * SEG), va = (1 - (z - z0) / tot) * L + ds, vb = (1 - (zf - z0) / tot) * L + ds, nev = o.nev || P.anel[U.clamp(Math.floor(z / SEG), 0, P.n - 1)].t.nev;
      P.pos(z + 0.01, xa, h, tp); camV(0, tp.x, tp.y, tp.z, 0, va); P.pos(z + 0.01, xb, h, tp); camV(1, tp.x, tp.y, tp.z, T.w, va); P.pos(zf - 0.01, xb, h, tp); camV(2, tp.x, tp.y, tp.z, T.w, vb); P.pos(zf - 0.01, xa, h, tp); camV(3, tp.x, tp.y, tp.z, 0, vb); T3.face(T, 4, false, nev, o.luz || 256); z = zf;
    }
  };
  /* parede de frente para o caminho (portão, porta corta-fogo, telão, raio): de xa a xb e de y0 a y1 na distância z.
     o = { u0, u1, v0, v1: pedaço da textura, luz } */
  F3.paredao = (P, T, z, xa, xb, y0, y1, o = {}) => {
    const nev = o.nev || P.anel[U.clamp(Math.floor(z / SEG), 0, P.n - 1)].t.nev, u0 = o.u0 || 0, u1 = o.u1 === undefined ? T.w : o.u1, v0 = o.v0 || 0, v1 = o.v1 === undefined ? T.h : o.v1;
    P.pos(z, xa, y1, tp); camV(0, tp.x, tp.y, tp.z, u0, v0); P.pos(z, xb, y1, tp); camV(1, tp.x, tp.y, tp.z, u1, v0); P.pos(z, xb, y0, tp); camV(2, tp.x, tp.y, tp.z, u1, v1); P.pos(z, xa, y0, tp); camV(3, tp.x, tp.y, tp.z, u0, v1); T3.face(T, 4, true, nev, o.luz || 256);
  };

  /* =======================================================
     3. TEXTURAS DE CADA TRECHO
     paredes: módulos de 128 x 160 (1 pixel = 1 unidade);
     pisos: 256 x 256 (o corredor tem 256 de largura); a luz das
     luminárias (uma a cada 128 unidades) já vem pintada.
     ======================================================= */
  const CR = F3.CR = {
    creme: R('#8f7d68', '#b8a686', '#dccba4', '#f3e8c6', '#fffae6'), verde: R('#07302f', '#0e4644', '#17605a', '#28806c', '#4faa82', '#92d8a6'), ouro: R('#5e3208', '#a0640e', '#dc9a22', '#ffd058', '#fff2b4'),
    mad: R('#2a1210', '#4a2218', '#743c22', '#a05c30', '#c98446', '#ecb270'), metal: R('#1e2436', '#39435a', '#5f6d86', '#8f9eb6', '#c2cede', '#f2f7ff'), branco: R('#7c86a4', '#a8b2c8', '#d2d9e6', '#f0f4fa', '#ffffff'),
    verm: R('#4a0a18', '#8a1624', '#cc2c34', '#f4604a', '#ffac88'), azul: R('#101c4c', '#1e3a84', '#3464bc', '#5c94e4', '#9cc8fc'), folha: R('#0b2c26', '#145238', '#2a7e42', '#5cae4a', '#a6dc64'), papelao: R('#4e2f1c', '#805634', '#ae804c', '#d2a86c', '#f0d09a'),
    tinta: R('#0c0a16', '#1a1628', '#2c2640', '#443c5c', '#645a80'), roxo: R('#1a0c34', '#301a56', '#4c2e7e', '#7048a8', '#9c74cc', '#cca8ec'),
  };
  // pinta um retângulo com rampa + função de luz (0..1)
  const pinta = F3.pinta = (b, x, y, w, h, ramp, fn, dz = 0.55) => b.rect(x, y, w, h, typeof fn === 'number' ? (i, j) => D.pick(ramp, fn, i, j, dz) : (i, j) => D.pick(ramp, fn(i - x, j - y, i, j), i, j, dz));
  // placa com chanfro: borda clara em cima/esquerda e escura embaixo/direita
  const chanfro = F3.chanfro = (b, x, y, w, h, ramp, t = 0.55, o = {}) => { const e = o.e || 2, fundo = o.fundo; return pinta(b, x, y, w, h, ramp, (i, j) => { const l = Math.min(i, j), r = Math.min(w - 1 - i, h - 1 - j); if (l < e && l <= r) return (fundo ? t - 0.28 : t + 0.3) - l * 0.05; if (r < e) return (fundo ? t + 0.26 : t - 0.32) + r * 0.04; return t + (o.f ? o.f(i, j) : (h / 2 - j) / h * 0.12); }, o.dz === undefined ? 0.5 : o.dz); };
  const contorno = (b, x, y, w, h, c = PAL.out) => b.frame(x, y, w, h, c);
  // luz de luminária caindo na parede (centro do módulo)
  const banho = (x, y, k = 0.22, cx = 64, cy = 10) => k * Math.exp(-((x - cx) * (x - cx)) / 1500 - ((y - cy) * (y - cy)) / 5200) - (y > 120 ? (y - 120) * 0.0022 : 0);
  // plaquinha com texto
  const plaquinha = F3.plaquinha = (b, cx, y, linhas, o = {}) => { const sc = o.sc || 1, w = o.w || Math.max(...linhas.map(s => KA.font.width(s) * sc)) + 10, h = linhas.length * (9 * sc + 1) + 5, x = Math.round(cx - w / 2); b.rect(x - 1, y - 1, w + 2, h + 2, PAL.out); b.rect(x, y, w, h, o.b || '#ffd058'); b.rect(x + 1, y + 1, w - 2, h - 2, o.f || '#0e4644'); linhas.forEach((s, i) => b.text(s, cx, y + 4 + i * (9 * sc + 1), o.c || '#fffae6', { align: 'center', scale: sc })); return h; };
  // retrato pequeno do Sr. Catraca pintado à mão (para quadros e cartazes)
  const catracaMini = (b, x, y, k = 1) => { const P = (a, c, w, h, q) => b.rect(x + a * k, y + c * k, w * k, h * k, q); P(1, 0, 14, 1, '#c2cede'); P(0, 1, 16, 2, '#8f9eb6'); P(1, 3, 14, 11, '#39435a'); P(1, 3, 1, 11, '#c2cede'); P(14, 3, 1, 11, '#1e2436'); P(3, 5, 4, 2, '#ff4838'); P(9, 5, 4, 2, '#ff4838'); P(3, 4, 2, 1, '#ffb088'); P(11, 4, 2, 1, '#ffb088'); P(5, 11, 6, 1, '#0c0a16'); P(7, 8, 2, 2, '#c2cede'); P(4, 9, 3, 1, '#8f9eb6'); P(9, 9, 3, 1, '#8f9eb6'); P(7, 6, 2, 2, '#8f9eb6'); P(0, 14, 16, 2, '#8f9eb6'); P(2, 16, 12, 6, '#1a1e30'); P(6, 16, 4, 3, '#ffffff'); P(7, 17, 2, 5, '#cc2c34'); };

  const parede = (nome, fn) => def(nome, () => { const b = new Bmp(128, 160); fn(b); return b; });
  const pisoT = (nome, h, fn) => def(nome, () => { const b = new Bmp(256, h); b.rect(0, 0, 256, h, fn); return b; });

  /* ---------- trecho 1: RECEPÇÃO (mármore claro, verde e dourado) ---------- */
  pisoT('p1', 256, (() => {
    const A = R('#86a890', '#a9c8a6', '#c9dfba', '#e4f1d0', '#f8fdea'), V = R('#0c3f42', '#155853', '#237a66', '#3f9c7a', '#79c898'), O = CR.ouro;
    return (x, y) => {
      const lz = 0.1 * Math.cos(((y % 128) / 128 - 0.5) * TAU) - Math.abs(x - 128) / 128 * 0.1, m = x < 18 ? 17 - x : x > 237 ? x - 238 : -1;
      if (m >= 0) { const v = Math.abs(U.fbm(x / 32, y / 32, 3, 5, 8) - 0.5) < 0.03 ? 0.16 : 0; return m > 12 ? D.pick(V, 0.12, x, y, 0.4) : m < 2 ? D.pick(O, 0.72 + lz, x, y, 0.4) : D.pick(V, 0.42 + lz + v, x, y, 0.5); }
      const lx = x - 18, c = Math.floor(lx / 36.67), ex = lx - c * 36.67, r = y >> 5, ey = y & 31, q = (c + r) & 1;
      if (Math.abs(x - 91.5) < 1.2 || Math.abs(x - 164.5) < 1.2) return D.pick(O, (y & 31) < 2 ? 0.4 : 0.8 + lz, x, y, 0.3);
      const v = Math.abs(U.fbm(x / 64 + q * 1.7, y / 64, 4, 11 + q * 5, 4) - 0.5), e = ex < 1 || ey < 1 ? 0.16 : ex > 35.2 || ey > 30.4 ? -0.24 : 0;
      return q ? D.pick(V, 0.5 + lz + e + (v < 0.018 ? 0.22 : 0) + (U.noise(x / 16, y / 16, 3, 16) - 0.5) * 0.14, x, y, 0.45) : D.pick(A, 0.74 + lz + e - (v < 0.022 ? 0.24 : 0) + (U.noise(x / 16, y / 16, 4, 16) - 0.5) * 0.12, x, y, 0.45);
    };
  })());
  pisoT('t1', 128, (() => {
    const A = R('#9db8a4', '#c0d4bc', '#dfead2', '#f4f8e6', '#ffffff'), L = R('#ffd878', '#fff0b0', '#ffffee'), O = CR.ouro;
    return (x, y) => {
      const cx = Math.abs(x - 128), cy = Math.abs(y - 64);
      if (cx < 38 && cy < 22) { if (cx > 35 || cy > 19) return D.pick(O, cy > 19 && y < 64 ? 0.35 : 0.8, x, y, 0.3); return D.pick(L, 1.1 - Math.max(cx / 38, cy / 22) * 0.5 - (x % 24 < 1 ? 0.3 : 0), x, y, 0.4); }
      const ex = (x + 4) % 44, ey = y % 32, halo = 0.34 * Math.exp(-(cx * cx) / 3600 - (cy * cy) / 1100), e = ex < 1 || ey < 1 ? -0.35 : ex < 2 || ey < 2 ? 0.16 : 0;
      if (Math.abs(cx - 84) < 11 && cy < 9) return D.pick(CR.metal, (y & 3) < 2 ? 0.72 : 0.3, x, y, 0.2);
      return D.pick(A, 0.5 + halo + e - (cx > 100 ? (cx - 100) * 0.008 : 0), x, y, 0.5);
    };
  })());
  const base1 = (b, o = {}) => {
    const Cc = CR.creme, V = CR.verde, O = CR.ouro;
    pinta(b, 0, 9, 128, 88, Cc, (i, j) => { const ds = ((i >> 3) & 1) * 0.05, mx = (i + (j & 32 ? 16 : 0)) % 32 - 16, my = (j % 32) - 16, f = Math.abs(mx) + Math.abs(my) < 5 ? (Math.abs(mx) + Math.abs(my) > 3 ? -0.1 : 0.07) : 0; return 0.58 + ds + f + banho(i, j, 0.4, 64, 0) - (j < 6 ? 0.16 : 0); });
    pinta(b, 0, 0, 128, 9, O, (i, j) => [0.15, 0.95, 0.75, 0.6, 0.3, 0.8, 0.95, 0.5, 0.12][j], 0.3);
    pinta(b, 0, 97, 128, 51, V, (i, j) => { const px = i % 64; if (px < 7 || px > 56 || j < 8 || j > 44) return 0.52 + banho(i, j + 97, 0.16); const l = Math.min(px - 7, j - 8), r = Math.min(56 - px, 44 - j); return (l < 3 && l <= r ? 0.18 : r < 3 ? 0.78 : 0.42) + banho(i, j + 97, 0.12); });
    pinta(b, 0, 95, 128, 5, O, (i, j) => [0.95, 0.75, 0.55, 0.3, 0.1][j], 0.3);
    pinta(b, 0, 148, 128, 12, V, (i, j) => (j < 1 ? 0.95 : j < 3 ? 0.6 : 0.2 - j * 0.01), 0.3);
    return b;
  };
  const moldura = (b, x, y, w, h, ramp = CR.ouro) => { b.rect(x - 1, y - 1, w + 2, h + 2, PAL.out); chanfro(b, x, y, w, h, ramp, 0.62, { e: 3 }); b.rect(x + 4, y + 4, w - 8, h - 8, PAL.out); b.rect(x + 1, y + h + 1, w + 2, 2, C.mix(CR.creme[1], PAL.out, 0.3)); };
  parede('m1a', b => { base1(b); moldura(b, 40, 20, 48, 60); pinta(b, 45, 25, 38, 50, CR.verm, (i, j) => 0.36 + (j < 24 ? 0.12 : 0) - Math.hypot(i - 19, j - 20) * 0.008); catracaMini(b, 48, 28, 2); plaquinha(b, 64, 83, ['DO MÊS'], { b: '#ffd058', f: '#4a2218' }); });
  parede('m1b', b => { // porta dupla
    base1(b); const M = CR.mad; b.rect(20, 30, 88, 130, PAL.out); chanfro(b, 21, 31, 86, 129, CR.ouro, 0.55, { e: 3 }); b.rect(26, 36, 76, 124, PAL.out);
    for (const s of [0, 1]) { const x = 27 + s * 38; pinta(b, x, 37, 36, 123, M, (i, j) => 0.56 + (U.noise(i / 3, j / 40, 7) - 0.5) * 0.3 - j / 123 * 0.12 + (i < 1 ? 0.25 : i > 34 ? -0.3 : 0)); b.rect(x + 7, 45, 22, 44, PAL.out); pinta(b, x + 8, 46, 20, 42, R('#5a8a94', '#8cbcb8', '#c4e4d4', '#f2fce8'), (i, j) => 0.45 + (((i + j) >> 3) % 5 === 0 ? 0.35 : 0) - j * 0.004); chanfro(b, x + 6, 98, 24, 48, M, 0.5, { fundo: true, e: 3 }); b.rect(x + (s ? 2 : 31), 90, 3, 12, PAL.out); pinta(b, x + (s ? 2 : 31), 90, 2, 11, CR.ouro, 0.85); }
    plaquinha(b, 64, 14, ['RECURSOS', 'DESUMANOS'], { f: '#17605a' });
  });
  parede('m1c', b => { // janela para a cidade (vidro transparente)
    base1(b); b.rect(20, 14, 88, 82, PAL.out); chanfro(b, 21, 15, 86, 80, CR.branco, 0.7, { e: 4 }); for (const x of [28, 67]) for (const y of [22, 57]) { b.rect(x - 1, y - 1, 35, 32, PAL.out); for (let j = 0; j < 30; j++) for (let i = 0; i < 33; i++) b.px[(y + j) * 128 + x + i] = 0; }
    for (const s of [0, 1]) pinta(b, s ? 96 : 14, 13, 18, 84, CR.verde, (i, j) => 0.55 + 0.3 * Math.sin((i + (s ? 2 : 0)) * 1.1) - j * 0.002, 0.5); pinta(b, 12, 11, 104, 5, CR.ouro, (i, j) => 0.95 - j * 0.18, 0.3);
  });
  parede('m1d', b => { // mural de avisos
    base1(b); b.rect(17, 21, 94, 62, PAL.out); chanfro(b, 18, 22, 92, 60, CR.mad, 0.6, { e: 3 }); pinta(b, 22, 26, 84, 52, R('#7a4a28', '#a87040', '#cc9458'), (i, j) => 0.5 + (U.hash2(i, j, 3) - 0.5) * 0.7);
    const f = [[26, 29, 24, 20, '#fffae6'], [53, 28, 22, 26, '#ffe070'], [79, 30, 24, 18, '#a8e0ff'], [27, 53, 22, 20, '#ffb0b8'], [52, 58, 26, 17, '#fffae6'], [81, 52, 21, 22, '#c0f0a8']]; f.forEach(([x, y, w, h, c], n) => { b.rect(x + 1, y + 1, w, h, '#5a3420'); b.rect(x, y, w, h, c); for (let j = 5; j < h - 2; j += 3) b.rect(x + 3, y + j, w - 6 - ((j * 7 + n * 5) % 8), 1, C.mix(c, '#20141c', 0.55)); b.rect(x + w / 2 - 1, y - 1, 3, 3, '#e23040'); }); plaquinha(b, 64, 8, ['PROIBIDO SORRIR'], { f: '#8a1624', b: '#fffae6' });
  });
  parede('m1e', b => { // elevador quebrado
    base1(b); b.rect(24, 28, 80, 132, PAL.out); chanfro(b, 25, 29, 78, 131, CR.metal, 0.5, { e: 4 }); for (const s of [0, 1]) pinta(b, 32 + s * 32, 38, 31, 122, CR.metal, (i, j) => 0.6 + 0.12 * Math.sin(i * 0.9) + (((i * 2 + j) >> 4) % 6 === 0 ? 0.16 : 0) - j * 0.0012 - (i > 29 ? 0.3 : 0)); b.rect(63, 38, 1, 122, PAL.out);
    b.rect(48, 14, 32, 12, PAL.out); b.rect(49, 15, 30, 10, '#2a0610'); b.text('- -', 64, 17, '#ff6a50', { align: 'center' }); b.poly([[26, 74], [102, 112], [102, 122], [26, 84]], (x, y) => ((x + y) % 18 < 9 ? C.of('#ffc820') : C.of('#20141c'))); b.poly([[102, 70], [26, 104], [26, 114], [102, 80]], (x, y) => (U.mod(x - y, 18) < 9 ? C.of('#ffd83c') : C.of('#20141c'))); plaquinha(b, 64, 86, ['QUEBRADO'], { f: '#cc2c34', b: '#ffffff' });
  });
  parede('m1f', b => { // quadro da meta: gráfico só desce
    base1(b); moldura(b, 26, 22, 76, 58, CR.mad); b.rect(31, 27, 66, 48, '#fffae6'); b.rect(36, 34, 1, 36, '#39435a'); b.rect(36, 69, 56, 1, '#39435a'); [30, 26, 27, 19, 14, 9, 3].forEach((h, i) => { b.rect(40 + i * 7, 69 - h, 5, h, C.mix('#2a7e42', '#cc2c34', i / 6)); }); b.line(40, 36, 88, 66, '#cc2c34', 2); b.text('META', 64, 29, '#4a2218', { align: 'center' });
  });
  def('pil1', () => { const b = new Bmp(16, 160); pinta(b, 0, 0, 16, 160, CR.verde, (i, j) => 0.3 + 0.55 * Math.sin((i + 1.5) / 18 * Math.PI) + (Math.abs(U.fbm(i / 8, j / 20, 3, 9) - 0.5) < 0.03 ? 0.22 : 0) - (i > 13 ? 0.2 : 0)); for (const [y, h] of [[0, 12], [146, 14]]) pinta(b, 0, y, 16, h, CR.ouro, (i, j) => 0.75 - Math.abs(j - h / 2) / h * 0.7 + (i < 2 ? 0.2 : 0)); return b; });
  def('pil1l', () => { const b = new Bmp(16, 160); pinta(b, 0, 0, 16, 160, CR.verde, (i, j) => 0.26 + (Math.abs(U.fbm(i / 8, j / 20, 3, 19) - 0.5) < 0.03 ? 0.2 : 0)); for (const [y, h] of [[0, 12], [146, 14]]) pinta(b, 0, y, 16, h, CR.ouro, (i, j) => 0.5 - Math.abs(j - h / 2) / h * 0.5); return b; });
  def('vig1', () => { const b = new Bmp(256, 20); pinta(b, 0, 0, 256, 20, CR.verde, (i, j) => (j < 2 ? 0.8 : j > 17 ? 0.05 : 0.45 - j * 0.01)); pinta(b, 0, 3, 256, 2, CR.ouro, 0.8); pinta(b, 0, 15, 256, 2, CR.ouro, 0.5); return b; });

  /* =======================================================
     4. KINHU de mochila (o herói visto de costas)
     ======================================================= */
  const HM = KA.human.M, col = KA.human.col, S = Math.sin, CO = Math.cos, pos = v => Math.max(0, v);
  const MOC = mat(['#0e3450', '#17577c', '#2486a4', '#4cbac6', '#a4ecec'], { dither: 0.4, gloss: 0.12 }), MOC2 = mat(['#0b2a44', '#134866', '#1d6f8e', '#38a2b4'], { dither: 0.35 }), ALCA = mat(['#0b2a44', '#134866', '#1d6f8e', '#38a2b4'], { dither: 0.2, prio: 1.5 }), ZIP = mat(['#a0640e', '#ffd058', '#fff2b4'], { prio: 2.2, noLine: true, amb: 0.1 });
  const BORR = mat(['#7a1a2a', '#c02c3c', '#f05a50', '#ff9a80'], { dither: 0.3, prio: 1.4 }), TIRA = mat(['#0f3a4a', '#1f6a80', '#38a0b4', '#80d8e0'], { prio: 2, amb: 0.1 });
  const RISCA = mat(['#6a1424', '#9a2032', '#c83c44'], { dither: 0.1, prio: 1.2, noLine: true });
  // chinelo em pé, com a sola para fora (y = bico para cima)
  const chineloM = (m, k = 1) => { const sola = y0 => (x, y, z) => (z < -0.3 && Math.abs(x) < 0.7 && U.mod(y * y0, 1.7) < 0.55 ? RISCA : null); m.part(); const id = m.pid; m.ball(0, 3.0 * k, 0, [3.1 * k, 3.3 * k, 1.1], BORR, { id, paint: sola(3.3) }); m.ball(0, -2.6 * k, 0, [2.5 * k, 3.0 * k, 1.1], BORR, { id, paint: sola(3.0) }); m.ball(0, 0, 0, [2.4 * k, 4.4 * k, 1.0], BORR, { id }); };
  // mochila azul-petróleo: corpo, bolso com zíper dourado, alças e um chinelo reserva no bolso
  const mochila = (m, L, P) => {
    const q = P.moc || 0; // balanço
    m.push().tr(0, 5.2 + q, -5.6).rx(-6); m.part(); const id = m.pid;
    m.ball(0, 2.4, 0, [5.3, 4.6, 3.5], MOC, { id }); m.ball(0, -2.0, -0.2, [5.7, 4.2, 3.9], MOC, { id }); m.limb(-3.4, 0.2, -0.3, 3.4, 0.2, -0.3, 3.7, 3.7, MOC, { id });
    m.push().tr(0.4, 1.6, -4.3).rz(12).rx(6); chineloM(m, 0.92); m.pop();
    m.part(); m.ball(0, -3.0, -3.0, [4.5, 2.7, 2.5], MOC2); m.limb(-3.0, -1.0, -5.0, 3.0, -1.0, -5.0, 0.4, 0.4, ZIP, { id: m.pid }); m.ball(3.3, -1.7, -4.9, 0.7, ZIP, { id: m.pid });
    m.part(); m.limb(-1.4, 6.6, 0.6, 1.4, 6.6, 0.6, 0.7, 0.7, ALCA); // alcinha de cima
    m.pop();
    // alças por cima dos ombros
    for (const s of [-1, 1]) { m.part(); const j = m.pid; m.limb(s * 3.9, 9.6, -4.6, s * 4.3, 12.0, -1.0, 0.95, 0.95, ALCA, { id: j }); m.limb(s * 4.3, 12.0, -1.0, s * 4.4, 11.0, 3.6, 0.95, 0.95, ALCA, { id: j }); m.limb(s * 4.4, 11.0, 3.6, s * 4.9, 5.4, 6.4, 0.95, 0.9, ALCA, { id: j }); m.limb(s * 4.9, 5.4, 6.4, s * 6.4, 2.6, 3.4, 0.9, 0.8, ALCA, { id: j }); }
  };
  const CABK = mat(['#5c3a26', '#855a3c', '#ac7c56', '#cc9e76'], { dither: 0.35 });
  const LOOK = F3.look = Object.assign({}, KA.look.kinhu, { torsoFn: mochila, hair: 'f3', hairAt: KA.human.HAIR.kinhu, hairCol: CABK }); delete LOOK._full;
  const AN = {
    // corrida exagerada para ser lida de trás: joelho alto, cotovelo aberto, quadril gingando
    corre: { n: 8, fps: 16, fn: t => { const p = t * TAU, s = S(p), c = CO(p); return { y: Math.abs(c) * 2.4 - 1.2, x: s * 0.7, lean: 16, twist: s * 17, side: s * 6, lR: [60 * s + 10, 4, 16 + 104 * pos(CO(p - 0.35))], lL: [-60 * s + 10, 4, 16 + 104 * pos(-CO(p - 0.35))], aR: [-66 * s + 4, 30, 92], aL: [66 * s + 4, 30, 92], fR: 16 * s, fL: -16 * s, head: [-s * 8, 3, s * 5], moc: -Math.abs(s) * 0.9, face: { mouth: 'open' } }; } },
    pula: { n: 1, fn: () => ({ y: 1, lean: 8, twist: 10, lR: [70, 8, 92], lL: [-26, 8, 46], aR: [150, 34, 16], aL: [-46, 46, 40], armK: 1.25, fR: -10, fL: -30, head: [0, -10, 4], moc: 1.2, face: { mouth: 'open' } }) },
    cai: { n: 2, fps: 10, fn: t => ({ y: 0.6, lean: 4, lR: [34, 14, 46], lL: [-10, 14, 36], aR: [40, 96 + S(t * TAU) * 20, 24], aL: [40, 96 - S(t * TAU) * 20, 24], armK: 1.2, head: [0, 8, 0], moc: 1.6, face: { mouth: 'o', eyes: 'wide', brow: 0.6 } }) },
    desliza: { n: 2, fps: 12, fn: t => ({ y: -5.4 + t * 0.4, lean: -38, twist: -10, lR: [84, 10, 6], lL: [58, 12, 62], aR: [-34, 58, 20], aL: [96, 58, 30], head: [0, 26, 0], face: { mouth: 'grin', eyes: 'wide', brow: 0.4 } }) },
    tropeca: { n: 4, fps: 12, fn: t => { const s = S(t * TAU); return { y: -0.6 + s * 0.6, lean: 38 + 6 * s, twist: 20 * s, side: 14 * s, lR: [40 + 30 * s, 8, 60], lL: [-30 - 20 * s, 8, 50], aR: [90 + 60 * s, 70, 20], aL: [90 - 60 * s, 70, 20], armK: 1.15, head: [0, -20, 10 * s], face: { mouth: 'scream', eyes: 'wide', brow: 0.8 } }; } },
    joga: { n: 4, fps: 18, fn: t => { const k = U.smooth(t * 1.3), p = AN.corre.fn((t * 0.5 + 0.1) % 1); p.aR = [-150 + 250 * k, 30 - 14 * k, 70 - 60 * k]; p.aL = [40 - 60 * k, 34, 50]; p.twist = 34 - 60 * k; p.armK = 1.12; p.face = { mouth: 'grit', eyes: 'angry', brow: -0.8 }; return p; } },
    grita: { n: 2, fps: 14, fn: t => { const p = AN.corre.fn(t * 0.5); p.aR = [92, 64, 118]; p.aL = [92, 64, 118]; p.armK = 1.15; p.lean = -6; p.head = [t ? 5 : -5, -12, 0]; p.face = { mouth: 'scream', eyes: 'wide', brow: 0.9 }; return p; } },
    parado: { n: 4, fps: 6, fn: t => { const p = KA.anim.idle.fn(t); p.aR = [10, 18, 34]; p.aL = [10, 18, 34]; p.y -= 0.2 * S(t * TAU); p.lean = 4; return p; } },
    // de frente, em pânico: braços para o alto, boca aberta
    foge: { n: 8, fps: 17, fn: t => { const p = AN.corre.fn(t), s = S(t * TAU); p.lean = 14; p.aR = [16, 134 + 20 * s, 14 + 12 * s]; p.aL = [16, 134 - 20 * s, 14 - 12 * s]; p.armK = 1.5; p.head = [s * 7, -6, s * 8]; p.face = { mouth: 'scream', eyes: 'wide', brow: 0.9, noLens: true }; return p; } },
    // correndo de frente e olhando para trás
    espia: { n: 8, fps: 17, fn: t => { const p = AN.corre.fn(t); p.head = [-74, -4, 0]; p.face = { mouth: 'o', eyes: 'wide', brow: 0.9, noLens: true }; return p; } },
    pulaF: { n: 1, fn: () => { const p = AN.pula.fn(); p.aR = [20, 150, 10]; p.aL = [20, 126, 10]; p.armK = 1.5; p.face = { mouth: 'scream', eyes: 'wide', brow: 0.9, noLens: true }; return p; } },
    comemora: { n: 4, fps: 8, fn: t => { const p = KA.anim.cheer.fn(t); return p; } },
  };
  F3.anims = AN;
  F3.ator = () => F3._at || (F3._at = KA.actor(LOOK, { s: 1.75, w: 92, h: 100, oy: 86, pitch: 15, anims: AN }));

  /* =======================================================
     5. OBSTÁCULOS E INIMIGOS (1 unidade = 1 pixel perto do Kinhu)
     ======================================================= */
  const M = F3.M = {
    aco: mat(['#1e2436', '#414c66', '#76859e', '#b0bdd0', '#eef4fc'], { gloss: 0.45, shine: 16, dither: 0.4 }), aco2: mat(['#141828', '#2a3248', '#48546e', '#74839c'], { gloss: 0.25, dither: 0.4 }), preto: mat(['#0b0912', '#1a1726', '#302b40', '#4e4862'], { gloss: 0.2, dither: 0.3 }),
    amar: mat(['#7a4208', '#c8800c', '#ffc020', '#ffe468', '#fffad0'], { dither: 0.35, gloss: 0.15 }), verm: mat(['#4e0a18', '#941626', '#dc3034', '#ff6e50', '#ffb898'], { gloss: 0.35, shine: 14, dither: 0.35 }), laranja: mat(['#6e2208', '#b8480c', '#f08020', '#ffb050', '#ffe0a0'], { dither: 0.4 }),
    papel: mat(['#8c88a8', '#c4c2d6', '#f0eef4', '#ffffff'], { dither: 0.3, amb: 0.06 }), papelE: mat(['#a08a70', '#d8c49c', '#f6e8c4', '#fffae6'], { dither: 0.3 }), caixa: mat(['#4e2f1c', '#805634', '#b08450', '#d6ae72', '#f2d69e'], { dither: 0.45 }), fita: mat(['#a8824e', '#d8b478', '#f4dca4'], { prio: 1.4, noLine: true }),
    azul: mat(['#101c4c', '#1e3a84', '#3464bc', '#5c94e4', '#a4ccfc'], { dither: 0.4, gloss: 0.15 }), agua: mat(['#1a4a90', '#2e7ccc', '#5cb0f0', '#a0dcff', '#f0fcff'], { gloss: 0.6, shine: 18, dither: 0.4 }), roxo: mat(['#24104a', '#432078', '#6a3aa8', '#9862d0', '#cfa4f0'], { dither: 0.4, gloss: 0.1 }), verde: mat(PAL.leaf, { dither: 0.6 }), barro: mat(['#5a1e14', '#96381e', '#cc602e', '#f0935a', '#ffc896'], { dither: 0.5 }),
    mad: mat(PAL.wood, { dither: 0.5 }), branco: mat(PAL.white, { dither: 0.35, gloss: 0.1 }), risco: mat(['#20141c'], { flat: true, noLine: true, prio: 1.8 }), led: mat(['#8a0c14', '#ff3828', '#ffc0a0'], { flat: true, amb: 0.5, noLine: true, prio: 2.4 }), ledV: mat(['#0a5a2a', '#30e070', '#c0ffd0'], { flat: true, amb: 0.5, noLine: true, prio: 2.4 }), olho: mat(['#d8dcf0', '#ffffff'], { amb: 0.4, noLine: true, prio: 1.6, dither: 0 }), ouro: mat(['#6e3a06', '#b8740c', '#f4b020', '#ffe070', '#fff8c8'], { gloss: 0.5, shine: 14, dither: 0.3 }), boca: mat(['#3a0814', '#6e1424', '#a83040'], { noLine: true, prio: 1.4, dither: 0.1 }),
  };
  // caixa com cantos arredondados
  const rbox = F3.rbox = (m, x, y, z, w, h, d, r, mt, o = {}) => { const X = w / 2 - r, Y = h / 2 - r, Z = d / 2 - r, id = m.pid, q = Object.assign({ id }, o), l = (a, b) => m.limb(x + a[0], y + a[1], z + a[2], x + b[0], y + b[1], z + b[2], r, r, mt, { id }); m.box(x, y, z, w, h - 2 * r, d - 2 * r, mt, q); m.box(x, y, z, w - 2 * r, h, d - 2 * r, mt, q); m.box(x, y, z, w - 2 * r, h - 2 * r, d, mt, q); for (const a of [-1, 1]) for (const b of [-1, 1]) { l([a * X, b * Y, -Z], [a * X, b * Y, Z]); l([-X, a * Y, b * Z], [X, a * Y, b * Z]); l([a * X, -Y, b * Z], [a * X, Y, b * Z]); } return m; };
  const foto = F3.foto = (n, fn, o) => def(n, () => KA.photo(fn, Object.assign({ pitch: 14, s: 1, outlineK: 0.88 }, o)));
  const fotos = F3.fotos = (n, q, fn, o) => def(n, () => Array.from({ length: q }, (_, i) => KA.photo(m => fn(m, i, q), Object.assign({ pitch: 14, s: 1, outlineK: 0.88 }, typeof o === 'function' ? o(i, q) : o))));

  // placa de piso molhado: cavalete amarelo com o bonequinho escorregando
  const escorrega = (x, y) => { const d = (ax, ay, bx, by, r) => { const vx = bx - ax, vy = by - ay, t = U.clamp01(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)); return Math.hypot(x - ax - vx * t, y - ay - vy * t) < r; }; return Math.hypot(x + 5, y - 11) < 3 || d(-3, 7, 3, 1, 2.1) || d(3, 1, 9, 5, 1.6) || d(3, 1, 8, -3, 1.6) || d(-3, 7, -9, 4, 1.3) || d(-2, 7, 3, 9, 1.3) || (Math.abs(y + 8 + Math.sin(x * 0.7) * 1.2) < 1 && Math.abs(x) < 10); };
  foto('placa', m => { for (const s of [1, -1]) { m.part(); m.push().tr(0, 40, s * 1.5).rx(-s * 15); m.box(0, -20, 0, 32, 40, 2.4, M.amar, { paint: (x, y, z) => (s > 0 && z > 0.5 ? (Math.abs(x) > 14 || y > 18 || y < -18.4 ? M.laranja : y > 13.5 ? M.verm : y < -12.5 ? M.verm : escorrega(x, y - 1) ? M.risco : null) : null) }); m.pop(); } m.part(); m.limb(-10, 41, 0, 10, 41, 0, 2.2, 2.2, M.laranja); }, { w: 44, h: 54, ox: 22, oy: 49 });

  // catraca de uma faixa: pedestal com olhos de LED e três braços
  fotos('catraca', 3, (m, i) => {
    m.part(); rbox(m, 25, 19, 0, 17, 38, 26, 3, M.aco); m.part(); rbox(m, 25, 38.5, 0, 20, 5, 29, 2, M.aco2);
    m.part(); m.box(25, 27, 13.2, 13, 9, 1, M.preto); for (const s of [-1, 1]) m.limb(25 + s * 1.8, 27 - 0.8, 14.2, 25 + s * 5, 27 + 1.6, 14.2, 1.1, 1.1, M.led, { id: m.pid });
    m.part(); m.box(25, 16, 13.4, 9, 1.6, 0.8, M.preto); m.part(); m.box(25, 8, 13.2, 14, 4, 0.6, M.amar, { paint: x => (U.mod(x, 5) < 2.5 ? M.risco : null) });
    m.push().tr(15, 27, 2).rz(i * 40); m.part(); m.cyl(0, 0, 0, 5, 5, 'x', M.aco2, M.aco2); for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + 0.2; m.part(); m.limb(-2, S(a) * 2, CO(a) * 2, -44, S(a) * 13 - 1, CO(a) * 13, 2.3, 2.3, M.aco); m.ball(-45, S(a) * 13 - 1, CO(a) * 13, 3.4, M.verm); } m.pop();
    m.part(); rbox(m, -33, 15, 0, 9, 30, 18, 2.5, M.aco2); m.part(); m.ball(-33, 31, 0, [4, 3, 6], M.verm);
  }, { w: 88, h: 56, ox: 44, oy: 50 });

  // carrinho de correspondência desgovernado
  fotos('carrinho', 2, (m, i) => {
    for (const x of [-17, 17]) for (const z of [-12, 12]) { m.part(); m.cyl(x, 4, z, 4, 3, 'x', M.preto, M.aco2); } m.part(); m.box(0, 10, 0, 44, 3, 32, M.aco2);
    m.part(); m.box(0, 26, 0, 40, 28, 28, M.azul, { paint: (x, y, z) => (z > 13 && Math.abs(y) < 5 && Math.abs(x) < 12 ? M.papel : null) }); for (const x of [-21, 21]) for (const z of [-15, 15]) { m.part(); m.limb(x, 10, z, x, 43, z, 1.5, 1.5, M.aco); } for (const z of [-15, 15]) { m.part(); m.limb(-21, 42, z, 21, 42, z, 1.6, 1.6, M.aco); }
    const r = U.rng(4); for (let k = 0; k < 9; k++) { m.part(); m.push().tr(-14 + (k % 5) * 7, 41 + (k % 3) * 3 + (i ? 1 : 0), -8 + ((k * 5) % 14)).rz(r.range(-40, 40)).rx(r.range(-24, 24)); m.box(0, 0, 0, 13, 9, 1.4, k % 4 === 1 ? M.papelE : k % 4 === 3 ? M.laranja : M.papel, { paint: (x, y, z) => (z > 0.4 && ((Math.abs(y - Math.abs(x) * 0.6) < 0.8 && y > 0) || (x > 3 && x < 5.5 && y > 1.4 && y < 3.8)) ? (y > 1.4 && x > 3 ? M.verm : M.risco) : null) }); m.pop(); } m.part(); rbox(m, 9, 45, 4, 14, 12, 12, 1, M.caixa);
  }, i => ({ w: 60, h: 72, ox: 30, oy: 64, yaw: 14, roll: i ? 2 : -1 }));

  // cadeira giratória (8 ângulos)
  const cadeiraM = F3.cadeiraM = (m, C1 = M.roxo) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; m.part(); m.limb(0, 6, 0, CO(a) * 13, 4, S(a) * 13, 1.9, 1.5, M.aco2, { id: m.pid }); m.ball(CO(a) * 13.4, 2.4, S(a) * 13.4, 2.4, M.preto, { id: m.pid }); } m.part(); m.limb(0, 5, 0, 0, 16, 0, 2.2, 2.2, M.aco); m.part(); m.ball(0, 19, 0, [14, 4, 13], C1); m.part(); m.limb(0, 18, -11, 0, 28, -14, 2, 2, M.aco2); m.part(); m.ball(0, 38, -13, [12.4, 14, 3.4], C1); for (const s of [-1, 1]) { m.part(); m.limb(s * 13, 18, 0, s * 15, 27, 0, 1.4, 1.4, M.aco2); m.limb(s * 15, 28, -5, s * 15, 28, 6, 2, 2, M.preto); } };
  fotos('cadeira', 8, m => cadeiraM(m), (i, q) => ({ w: 46, h: 64, ox: 23, oy: 56, yaw: (i * 360) / q }));

  // galão de água rolando na direção da tela
  fotos('galao', 4, (m, i, q) => { m.push().tr(0, 15, 0).rx((i / q) * 90 * 1); m.part(); const id = m.pid; m.limb(-13, 0, 0, 12, 0, 0, 14.5, 14.5, M.agua, { id, paint: (h, nx, ny, nz) => { const a = Math.atan2(ny, nz) + (i / q) * TAU; return h > 0.2 && h < 0.8 ? (U.mod(a, TAU) < 1.9 ? (U.mod(a, TAU) > 0.5 && U.mod(a, TAU) < 1.4 && Math.abs(h - 0.5) < 0.16 ? M.azul : M.papel) : null) : Math.abs(U.mod(h * 9, 1) - 0.5) < 0.14 ? M.azul : null; } }); m.part(); m.cyl(24, 0, 0, 6, 9, 'x', M.agua, M.agua); m.part(); m.cyl(29.4, 0, 0, 6.8, 4, 'x', M.azul, M.azul); m.pop(); }, { w: 74, h: 44, ox: 34, oy: 38 });

  // caixa de papelão
  foto('caixa', m => { m.part(); m.box(0, 19, 0, 42, 38, 34, M.caixa, { paint: (x, y, z) => (Math.abs(x) < 3.4 && (z > 16.5 ? y > 4 : y > 18) ? M.fita : z > 16.5 && Math.abs(y + 6) < 5 && Math.abs(x) < 14 && (Math.abs(y + 6) > 4 || Math.abs(x) > 13) ? M.verm : null) }); for (const s of [-1, 1]) { m.part(); m.push().tr(s * 21, 38, 0).rz(-s * 24); m.box(s * 5, 0, 0, 10, 1.2, 33, M.caixa); m.pop(); } }, { w: 64, h: 56, ox: 32, oy: 50, post: b => { b.text('FRÁGIL', 32, 31, '#941626', { align: 'center' }); } });

  // GRAMPEADOR-JACARÉ: pula e morde
  fotos('grampeador', 3, (m, i) => {
    const a = [4, 24, 44][i]; m.part(); rbox(m, 0, 4, 0, 24, 7, 44, 3, M.verm); m.part(); m.box(0, 8.4, 2, 15, 2, 38, M.aco); for (let k = 0; k < 4; k++) { m.part(); m.limb(-7.5 + k * 5, 8.4, 20, -7.5 + k * 5, 12.4, 21, 1.5, 0.4, M.olho); }
    m.push().tr(0, 9, -19).rx(-a); m.part(); rbox(m, 0, 6, 19, 24, 9, 44, 4, M.verm); m.part(); m.box(0, 1, 20, 17, 2, 38, M.boca); for (let k = 0; k < 4; k++) { m.part(); m.limb(-7.5 + k * 5, 1, 39, -7.5 + k * 5, -3.4, 40, 1.5, 0.4, M.olho); }
    for (const s of [-1, 1]) { m.part(); m.ball(s * 6.6, 13.4, 22, [5, 5.4, 5], M.olho); m.ball(s * 5.8, 13.4, 26, [2, 2.6, 1.6], M.risco); m.part(); m.limb(s * 2, 17.4, 25, s * 10.6, 20.6, 23, 1.7, 1.7, M.verm); } m.pop();
  }, { w: 50, h: 62, ox: 25, oy: 54, yaw: 16, pitch: 10 });

  // aviãozinho de papel
  fotos('aviao', 3, (m, i) => { m.push().tr(0, 10, 0).rz([-14, 0, 14][i]).rx(-6); m.part(); for (const s of [-1, 1]) { m.tri([0, 0, 20], [s * 20, 5, -15], [s * 3, 2, -15], M.papel, { two: true }); m.part(); m.tri([0, 0, 20], [s * 3, 2, -15], [0, -7, -13], M.papelE, { two: true }); } m.part(); m.limb(-13, 3.4, -9, -8, 2.2, 0, 0.8, 0.8, M.verm); m.limb(13, 3.4, -9, 8, 2.2, 0, 0.8, 0.8, M.verm); m.pop(); }, { w: 48, h: 32, ox: 24, oy: 18, pitch: -14 });

  // vaso com planta (a "Planta Motivacional")
  const plantaM = (m, k = 1, n = 11) => { m.part(); m.limb(0, 3, 0, 0, 15, 0, 9, 12, M.barro); m.part(); m.cyl(0, 17, 0, 13, 4, 'y', M.barro, M.preto, { seg: 18 }); for (let i = 0; i < n; i++) { const a = i * 2.4, q = (5 + (i % 3) * 4) * k, h = (30 + (i % 4) * 7) * k; m.part(); m.limb(0, 17, 0, CO(a) * q, h * 0.8, S(a) * q, 0.9, 0.7, M.verde); m.push().tr(CO(a) * q * 1.3, h, S(a) * q * 1.3).rz(-CO(a) * 40).rx(S(a) * 40); m.ball(0, 0, 0, [4.4, 9, 2.4], M.verde); m.pop(); } };
  foto('vaso', m => plantaM(m), { w: 60, h: 74, ox: 30, oy: 68 });

  // fita zebrada entre dois pedestais: escorregue por baixo
  foto('fita', m => { for (const x of [-116, -40, 40, 116]) { m.part(); m.ball(x, 2, 0, [9, 2.4, 8], M.aco2); m.limb(x, 2, 0, x, 52, 0, 2, 2, M.amar); m.ball(x, 54, 0, 3.4, M.verm); } for (let i = 0; i < 3; i++) { const a = -116 + i * 76, b = a + 80; m.part(); for (let k = 0; k < 8; k++) { const f = q => 46 - S((q / 8) * Math.PI) * 5, x0 = a + (k / 8) * (b - a), x1 = a + ((k + 1) / 8) * (b - a); m.quad([x0, f(k) - 5, 2], [x1, f(k + 1) - 5, 2], [x1, f(k + 1) + 5, 2], [x0, f(k) + 5, 2], M.amar, { two: true, paint: (x, y) => (U.mod(x + y, 14) < 7 ? M.risco : null) }); } } }, { w: 256, h: 68, ox: 128, oy: 62, pitch: 6 });

  // poça brilhante (desenhada deitada no chão pela fase, em escala)
  def('poca', () => { const b = new Bmp(96, 40, 48, 20), P2 = R('#2c6c98', '#4a9cc4', '#82cce4', '#c8f2fc', '#ffffff'); b.ellipse(48, 20, 46, 18, (nx, ny, x, y) => { const e = nx * nx + ny * ny + (U.fbm(x / 12, y / 8, 3, 6) - 0.5) * 0.7; return e < 0.72 ? D.pick(P2, 0.42 + (((x + y * 2) >> 3) % 7 === 0 ? 0.4 : 0) + (e > 0.6 ? 0.3 : 0) - ny * 0.14, x, y, 0.6) : e < 0.8 ? C.of('#e4fbff') : null; }); return b; });

  // pombo da passarela
  fotos('pombo', 4, (m, i) => { const a = [50, 14, -34, 10][i], G2 = mat(['#2e3448', '#54607c', '#8896b0', '#c0cce0', '#eef4ff'], { dither: 0.4 }), V = mat(['#1c5a50', '#38a07a', '#8ae0a8'], { dither: 0.3, gloss: 0.4 }); m.push().tr(0, 16, 0); m.part(); m.ball(0, 0, 0, [7, 6.6, 11], G2); m.part(); m.ball(0, 5, 8, [4.4, 4, 4.4], V); m.part(); m.ball(0, 9, 10.6, [4.4, 4.4, 4.4], G2); for (const s of [-1, 1]) { m.ball(s * 3.4, 10.2, 13, 1.4, mat(['#ff8a30', '#ffc060'], { flat: true, noLine: true, prio: 2 })); m.ball(s * 3.7, 10.2, 14, 0.7, M.risco); } m.part(); m.limb(0, 8, 14, 0, 6.8, 17.6, 1.3, 0.4, M.papelE); for (const s of [-1, 1]) { m.part(); m.push().tr(s * 5, 3, -1).rz(s * a); m.ball(s * 10, 0, -1, [11, 1.6, 7], G2); m.part(); m.ball(s * 20, 0, -4, [7, 1.2, 5], M.aco2); m.pop(); } m.pop(); }, { w: 66, h: 54, ox: 33, oy: 34, pitch: 0 });

  // folha A4 cuspida pela impressora (gira no ar) e folha caída
  fotos('folha', 6, (m, i, q) => { m.push().tr(0, 0, 0).rx(40 * S((i / q) * TAU)).ry((i / q) * 360 * 0.5).rz(14); m.part(); m.box(0, 0, 0, 24, 32, 0.8, M.papel, { paint: (x, y, z) => (Math.abs(x) < 9 && U.mod(y, 5) < 1.5 && Math.abs(y) < 13 ? M.aco2 : null) }); m.pop(); }, { w: 44, h: 44, ox: 22, oy: 22, pitch: 0 });

  // gente: Júnior com a torre de caixas, colegas distraídos
  const atores = {}; F3.gente = (n, look, o) => atores[n] || (atores[n] = KA.actor(look, Object.assign({ s: 1.62, w: 84, h: 96, oy: 84, pitch: 12 }, o)));
  foto('pacote', m => { m.box(0, 9, 0, 32, 18, 24, M.caixa, { paint: (x, y, z) => (Math.abs(x) < 2.6 && (z > 11.5 || y > 8.6) ? M.fita : null) }); }, { w: 44, h: 32, ox: 22, oy: 27 });
  /* ---------- montagem dos temas ---------- */
  const TX = (n, o) => { const k = n + (o && o.vidro ? '#v' : ''); let t = texs.get(k); if (!t) { t = (o && o.vidro ? F3.texVidro : F3.tex)(get(n), o); texs.set(k, t); } return t; }, texs = new Map();
  F3.TX = TX;
  F3.temas = {};
  F3.montaTemas = () => {
    const h = (tex, a, b, y, o = {}) => Object.assign({ a, b, y, tex, u0: 0, u1: tex.w }, o), v = (nomes, x, y0, y1, o = {}) => Object.assign({ v: true, x, y0, y1, tex: nomes.map(n => TX(n, { parede: true, vidro: o.vidro })) }, o);
    const T = F3.temas;
    T.recep = { hw: 128, alt: 160, fechado: true, nev: F3.neblina('#e4f0c8', 500, 2700, 0.92), faces: [h(TX('t1'), -128, 128, 160), h(TX('p1'), -128, 128, 0, { vao: true }), v(['m1a', 'm1b', 'm1c', 'm1d', 'm1e', 'm1f'], -128, 0, 160), v(['m1a', 'm1b', 'm1c', 'm1d', 'm1e', 'm1f'], 128, 0, 160)], portais: [{ w: 14, esp: 12, vh: 18, pilar: TX('pil1', { parede: true }), lado: TX('pil1l', { parede: true }), viga: TX('vig1', { parede: true }) }] };
    return T;
  };
})(typeof window !== 'undefined' ? window : globalThis);
