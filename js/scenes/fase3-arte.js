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
  const F3 = KA.f3 = {}, def = (n, f) => KA.art.def('f3:' + n, f), get = F3.get = n => KA.art.get('f3:' + n), imul = Math.imul;
  // rampa de cores com memória: várias texturas pedem a mesma rampa a cada ponto
  const RT = new Map(), R = (...c) => { let m = RT; for (const k of c) { let q = m.get(k); if (!q) m.set(k, q = new Map()); m = q; } return m.r || (m.r = C.list(c)); };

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
        if (T3.unico && s > a0) lv = T3.nivel; else { while (q > 1.35 && lv < niveis.length - 1) { q *= 0.5; lv++; } T3.nivel = lv; }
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
    P.pos(z, xa, y1, tp); camV(0, tp.x, tp.y, tp.z, u0, v0); P.pos(z, xb, y1, tp); camV(1, tp.x, tp.y, tp.z, u1, v0); P.pos(z, xb, y0, tp); camV(2, tp.x, tp.y, tp.z, u1, v1); P.pos(z, xa, y0, tp); camV(3, tp.x, tp.y, tp.z, u0, v1); T3.unico = true; T3.face(T, 4, true, nev, o.luz || 256); T3.unico = false;
  };

  // pedaço de parede ao longo do caminho (porta lateral)
  F3.lateral = (P, T, z0, z1, x, y0, y1, o = {}) => {
    const nev = o.nev || P.anel[U.clamp(Math.floor(z0 / SEG), 0, P.n - 1)].t.nev, a = o.u0 || 0, b = o.u1 === undefined ? T.w : o.u1;
    P.pos(z0, x, y1, tp); camV(0, tp.x, tp.y, tp.z, a, 0); P.pos(z1, x, y1, tp); camV(1, tp.x, tp.y, tp.z, b, 0); P.pos(z1, x, y0, tp); camV(2, tp.x, tp.y, tp.z, b, T.h); P.pos(z0, x, y0, tp); camV(3, tp.x, tp.y, tp.z, a, T.h); T3.face(T, 4, true, nev, o.luz || 256);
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
  // letreiros sempre em letra dobrada: a parede passa inclinada e em miniatura, e traço de 1 pixel vira serrilhado
  parede('m1a', b => { base1(b); moldura(b, 40, 11, 48, 56); pinta(b, 45, 16, 38, 46, CR.verm, (i, j) => 0.36 + (j < 24 ? 0.12 : 0) - Math.hypot(i - 19, j - 20) * 0.008); catracaMini(b, 48, 18, 2); plaquinha(b, 64, 71, ['DO MÊS'], { sc: 2, w: 82, b: '#ffd058', f: '#4a2218' }); });
  parede('m1b', b => { // porta dupla
    base1(b); const M = CR.mad; b.rect(20, 54, 88, 106, PAL.out); chanfro(b, 21, 55, 86, 105, CR.ouro, 0.55, { e: 3 }); b.rect(26, 60, 76, 100, PAL.out);
    for (const s of [0, 1]) { const x = 27 + s * 38; pinta(b, x, 61, 36, 99, M, (i, j) => 0.56 + (U.noise(i / 3, j / 40, 7) - 0.5) * 0.3 - j / 99 * 0.12 + (i < 1 ? 0.25 : i > 34 ? -0.3 : 0)); b.rect(x + 7, 67, 22, 36, PAL.out); pinta(b, x + 8, 68, 20, 34, R('#5a8a94', '#8cbcb8', '#c4e4d4', '#f2fce8'), (i, j) => 0.45 + (((i + j) >> 3) % 5 === 0 ? 0.35 : 0) - j * 0.004); chanfro(b, x + 6, 110, 24, 38, M, 0.5, { fundo: true, e: 3 }); b.rect(x + (s ? 2 : 31), 102, 3, 12, PAL.out); pinta(b, x + (s ? 2 : 31), 102, 2, 11, CR.ouro, 0.85); }
    plaquinha(b, 64, 10, ['RECURSOS', 'DESUMANOS'], { sc: 2, w: 118, f: '#17605a' });
  });
  parede('m1c', b => { // janela para a cidade (vidro transparente)
    base1(b); b.rect(20, 14, 88, 82, PAL.out); chanfro(b, 21, 15, 86, 80, CR.branco, 0.7, { e: 4 }); for (const x of [28, 67]) for (const y of [22, 57]) { b.rect(x - 1, y - 1, 35, 32, PAL.out); for (let j = 0; j < 30; j++) for (let i = 0; i < 33; i++) b.px[(y + j) * 128 + x + i] = 0; }
    for (const s of [0, 1]) pinta(b, s ? 96 : 14, 13, 18, 84, CR.verde, (i, j) => 0.55 + 0.3 * Math.sin((i + (s ? 2 : 0)) * 1.1) - j * 0.002, 0.5); pinta(b, 12, 11, 104, 5, CR.ouro, (i, j) => 0.95 - j * 0.18, 0.3);
  });
  parede('m1d', b => { // mural de avisos
    base1(b); b.rect(9, 53, 110, 41, PAL.out); chanfro(b, 10, 54, 108, 39, CR.mad, 0.6, { e: 3 }); pinta(b, 14, 58, 100, 31, R('#7a4a28', '#a87040', '#cc9458'), (i, j) => 0.5 + (U.hash2(i, j, 3) - 0.5) * 0.7);
    const f = [[17, 62, 22, 21, '#ffb0b8'], [43, 61, 20, 25, '#ffe070'], [67, 63, 24, 18, '#a8e0ff'], [94, 61, 18, 24, '#c0f0a8']]; f.forEach(([x, y, w, h, c], n) => { b.rect(x + 1, y + 1, w, h, '#5a3420'); b.rect(x, y, w, h, c); for (let j = 5; j < h - 2; j += 3) b.rect(x + 3, y + j, w - 6 - ((j * 7 + n * 5) % 8), 1, C.mix(c, '#20141c', 0.55)); b.rect(x + w / 2 - 1, y - 1, 3, 3, '#e23040'); }); plaquinha(b, 64, 10, ['PROIBIDO', 'SORRIR'], { sc: 2, w: 106, f: '#8a1624', b: '#fffae6' });
  });
  parede('m1e', b => { // elevador quebrado
    base1(b); b.rect(24, 28, 80, 132, PAL.out); chanfro(b, 25, 29, 78, 131, CR.metal, 0.5, { e: 4 }); for (const s of [0, 1]) pinta(b, 32 + s * 32, 38, 31, 122, CR.metal, (i, j) => 0.6 + 0.12 * Math.sin(i * 0.9) + (((i * 2 + j) >> 4) % 6 === 0 ? 0.16 : 0) - j * 0.0012 - (i > 29 ? 0.3 : 0)); b.rect(63, 38, 1, 122, PAL.out);
    b.rect(48, 14, 32, 12, PAL.out); b.rect(49, 15, 30, 10, '#2a0610'); b.text('- -', 64, 17, '#ff6a50', { align: 'center' }); b.poly([[26, 74], [102, 112], [102, 122], [26, 84]], (x, y) => ((x + y) % 18 < 9 ? C.of('#ffc820') : C.of('#20141c'))); b.poly([[102, 70], [26, 104], [26, 114], [102, 80]], (x, y) => (U.mod(x - y, 18) < 9 ? C.of('#ffd83c') : C.of('#20141c'))); plaquinha(b, 64, 80, ['QUEBRADO'], { sc: 2, w: 106, f: '#cc2c34', b: '#ffffff' });
  });
  parede('m1f', b => { // quadro da meta: gráfico só desce
    base1(b); moldura(b, 16, 13, 96, 74, CR.mad); b.rect(21, 18, 86, 64, '#fffae6'); b.rect(26, 40, 2, 37, '#39435a'); b.rect(26, 75, 76, 2, '#39435a'); [31, 27, 28, 20, 15, 9, 3].forEach((h, i) => { b.rect(32 + i * 10, 75 - h, 7, h, C.mix('#2a7e42', '#cc2c34', i / 6)); }); b.line(34, 40, 98, 70, '#cc2c34', 3); b.text('META', 64, 21, '#4a2218', { align: 'center', scale: 2 });
  });
  def('pil1', () => { const b = new Bmp(16, 160); pinta(b, 0, 0, 16, 160, CR.verde, (i, j) => 0.3 + 0.55 * Math.sin((i + 1.5) / 18 * Math.PI) + (Math.abs(U.fbm(i / 8, j / 20, 3, 9) - 0.5) < 0.03 ? 0.22 : 0) - (i > 13 ? 0.2 : 0)); for (const [y, h] of [[0, 12], [146, 14]]) pinta(b, 0, y, 16, h, CR.ouro, (i, j) => 0.75 - Math.abs(j - h / 2) / h * 0.7 + (i < 2 ? 0.2 : 0)); return b; });
  def('pil1l', () => { const b = new Bmp(16, 160); pinta(b, 0, 0, 16, 160, CR.verde, (i, j) => 0.26 + (Math.abs(U.fbm(i / 8, j / 20, 3, 19) - 0.5) < 0.03 ? 0.2 : 0)); for (const [y, h] of [[0, 12], [146, 14]]) pinta(b, 0, y, 16, h, CR.ouro, (i, j) => 0.5 - Math.abs(j - h / 2) / h * 0.5); return b; });
  def('vig1', () => { const b = new Bmp(256, 20); pinta(b, 0, 0, 256, 20, CR.verde, (i, j) => (j < 2 ? 0.8 : j > 17 ? 0.05 : 0.45 - j * 0.01)); pinta(b, 0, 3, 256, 2, CR.ouro, 0.8); pinta(b, 0, 15, 256, 2, CR.ouro, 0.5); return b; });

  /* ---------- trecho 2: ESCRITÓRIO ABERTO (carpete lilás, divisórias pêssego, janelões) ---------- */
  const paredeH = (nome, h, fn) => def(nome, () => { const b = new Bmp(128, h); fn(b, h); return b; });
  const LIL = R('#46406a', '#605a8a', '#7f7aaa', '#a09cc6', '#c4c2e0'), PES = R('#7c3c44', '#b06054', '#d98c6c', '#f3b98c', '#ffe2b8'), LILC = R('#6c6890', '#9490b6', '#b8b6d4', '#dadaec', '#f6f6ff');
  pisoT('p2', 256, (x, y) => {
    const lz = 0.12 * Math.cos(((y % 128) / 128 - 0.5) * TAU) - Math.abs(x - 128) / 128 * 0.08, m = x < 9 ? x : x > 246 ? 255 - x : -1; if (m >= 0) return D.pick(CR.metal, m < 2 ? 0.95 : m > 6 ? 0.2 : 0.62 + lz, x, y, 0.3);
    if ((Math.abs(x - 92) < 2 || Math.abs(x - 164) < 2) && (y & 63) < 40) return D.pick(LIL, 0.98 + lz, x, y, 0.4);
    const q = ((x + 4) >> 5) + (y >> 5) & 1, dx = ((x + 4) & 31) - 15.5, dy = (y & 31) - 15.5, l = Math.abs(dx) + Math.abs(dy); return D.pick(LIL, 0.46 + lz + (q ? 0.07 : 0) + (l < 5 ? 0.16 : l < 7 ? -0.1 : 0) + (U.hash2(x, y, 3) - 0.5) * 0.2, x, y, 0.7);
  });
  pisoT('p2b', 128, (x, y) => D.pick(LIL, 0.2 + ((x >> 5) + (y >> 5) & 1) * 0.05 + (U.hash2(x, y, 4) - 0.5) * 0.18, x, y, 0.7));
  pisoT('t2', 128, (x, y) => { const cx = Math.abs(x - 128), cy = Math.abs(y - 64), T2 = R('#a4a2c0', '#c6c4dc', '#e2e0f0', '#f6f4fc', '#ffffff'); if (cx < 54 && cy < 14) return cx > 51 || cy > 11 ? D.pick(CR.metal, cy > 11 && y < 64 ? 0.3 : 0.8, x, y, 0.3) : D.pick(R('#ffe8a0', '#fff6cc', '#ffffff'), 1.1 - cy / 14 * 0.6, x, y, 0.4); const e = x % 32 < 1 || y % 32 < 1 ? -0.4 : 0; return D.pick(T2, 0.5 + 0.35 * Math.exp(-(cx * cx) / 5200 - (cy * cy) / 700) + e + (U.hash2(x >> 1, y >> 1, 5) - 0.5) * 0.1, x, y, 0.5); });
  // divisórias baixas (62 de altura)
  const baia = (nome, fn) => paredeH(nome, 62, b => { pinta(b, 0, 0, 128, 62, PES, (i, j) => 0.6 - j / 62 * 0.22 + (U.hash2(i, j >> 1, 6) - 0.5) * 0.18); pinta(b, 0, 0, 128, 5, CR.metal, (i, j) => [0.95, 0.8, 0.6, 0.4, 0.15][j], 0.3); pinta(b, 0, 55, 128, 7, CR.metal, (i, j) => [0.75, 0.55, 0.45, 0.4, 0.3, 0.2, 0.05][j], 0.3); for (const x of [0, 61]) { pinta(b, x, 0, 6, 62, CR.metal, i => [0.9, 0.75, 0.6, 0.5, 0.35, 0.1][i], 0.3); } fn(b); });
  const bilhete = (b, x, y, w, h, c, linhas = 3) => { b.rect(x + 1, y + 1, w, h, C.mix(PES[0], PAL.out, 0.3)); b.rect(x, y, w, h, c); b.rect(x, y, w, 1, C.light(c, 0.5)); for (let i = 0; i < linhas; i++) b.rect(x + 2, y + 3 + i * 3, w - 4 - ((i * 5) % 6), 1, C.mix(c, '#20141c', 0.5)); };
  baia('b2a', b => { bilhete(b, 14, 12, 15, 14, '#ffe060'); bilhete(b, 33, 15, 18, 22, '#ffffff', 5); bilhete(b, 75, 11, 15, 14, '#a8e878'); bilhete(b, 94, 13, 15, 14, '#ff9ab0'); b.rect(78, 28, 30, 25, PAL.out); b.rect(79, 29, 28, 23, '#9cc8fc'); b.ellipse(92, 39, 6, 6, '#ffd040'); b.poly([[79, 52], [89, 42], [97, 48], [107, 41], [107, 52]], '#2a7e42'); });
  baia('b2b', b => { b.rect(16, 11, 36, 34, PAL.out); b.rect(17, 12, 34, 32, '#fffae6'); b.rect(17, 12, 34, 8, '#e23040'); b.text('SEG', 34, 13, '#ffffff', { align: 'center' }); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { b.rect(20 + i * 5, 23 + j * 5, 3, 3, (i + j * 6) < 11 ? '#c8a888' : '#5a4a60'); } bilhete(b, 78, 14, 15, 14, '#ffe060'); bilhete(b, 97, 22, 15, 14, '#ffe060'); });
  baia('b2c', b => { b.rect(11, 9, 106, 42, PAL.out); b.rect(12, 10, 104, 40, '#ffffff'); b.rect(14, 12, 100, 36, '#3464bc'); b.text('SORRIA!', 64, 16, '#ffffff', { align: 'center', scale: 2 }); b.text('É UMA ORDEM', 64, 36, '#ffe070', { align: 'center' }); });
  baia('b2d', b => { for (let i = 0; i < 5; i++) bilhete(b, 10 + i * 8, 11 + ((i * 7) % 9), 13, 12, ['#ffe060', '#ff9ab0', '#a8e878', '#9cd8ff', '#ffc060'][i], 2); b.rect(68, 14, 54, 30, PAL.out); b.rect(69, 15, 52, 28, '#1e3a84'); b.text('FOCO', 95, 22, '#ffd058', { align: 'center', scale: 2 }); });
  pisoT('topo2', 16, (x, y) => D.pick(CR.metal, 0.75 + (y < 2 ? -0.4 : 0) - (x / 256) * 0.3, x, y, 0.3));
  // parede do fundo do escritório (190 de altura)
  const fundo2 = (nome, fn) => paredeH(nome, 192, b => { pinta(b, 0, 0, 128, 192, LILC, (i, j) => 0.7 - Math.abs(j - 40) / 192 * 0.4 + (((i >> 4) & 1) ? 0.03 : 0)); pinta(b, 0, 0, 128, 8, LIL, (i, j) => 0.9 - j * 0.1); pinta(b, 0, 176, 128, 16, LIL, (i, j) => 0.5 - j * 0.03); fn(b); });
  const janela2 = b => { b.rect(6, 26, 116, 112, PAL.out); chanfro(b, 7, 27, 114, 110, CR.branco, 0.7, { e: 4 }); for (const x of [13, 49, 85]) { b.rect(x - 1, 33, 34, 98, PAL.out); for (let j = 0; j < 96; j++) for (let i = 0; i < 32; i++) b.px[(34 + j) * 128 + x + i] = 0; for (let k = 0; k < 5; k++) pinta(b, x, 34 + k * 5, 32, 3, CR.branco, 0.85, 0.2); } };
  fundo2('m2a', janela2); fundo2('m2b', b => { janela2(b); });
  fundo2('m2c', b => { b.rect(14, 34, 100, 72, PAL.out); chanfro(b, 15, 35, 98, 70, CR.metal, 0.7, { e: 3 }); b.rect(19, 39, 90, 62, '#fbfcff'); b.text('METAS', 64, 42, '#cc2c34', { align: 'center', scale: 2 }); b.line(24, 92, 46, 82, '#3464bc', 3); b.line(46, 82, 62, 87, '#3464bc', 3); b.line(62, 87, 78, 64, '#3464bc', 3); b.line(78, 64, 104, 96, '#cc2c34', 3); b.text('?', 98, 61, '#6a3aa8', { align: 'center', scale: 2 }); });
  fundo2('m2d', b => { b.rect(14, 26, 100, 102, PAL.out); b.rect(16, 28, 96, 98, '#1e3a84'); pinta(b, 16, 28, 96, 66, R('#101c4c', '#3464bc', '#ffb050', '#ffe8a0'), (i, j) => j / 66, 1); b.poly([[16, 94], [44, 58], [64, 78], [84, 52], [112, 94]], '#0e2a4a'); b.text('ATITUDE', 64, 97, '#ffffff', { align: 'center', scale: 2 }); b.text('(E HORA EXTRA)', 64, 116, '#9cc8fc', { align: 'center' }); });
  def('pil2', () => { const b = new Bmp(16, 192); pinta(b, 0, 0, 16, 192, LILC, (i, j) => 0.2 + 0.7 * Math.sin((i + 2) / 19 * Math.PI) - (i > 13 ? 0.2 : 0)); pinta(b, 0, 176, 16, 16, LIL, (i, j) => 0.6 - j * 0.02); pinta(b, 0, 60, 16, 4, CR.ouro, 0.7); return b; });
  def('pil2l', () => { const b = new Bmp(16, 192); pinta(b, 0, 0, 16, 192, LILC, 0.24); pinta(b, 0, 176, 16, 16, LIL, 0.2); return b; });

  /* ---------- atalho: SALA DE JOGOS da diretoria (escura, com luz de fliperama) ---------- */
  const NOI = R('#140a30', '#241450', '#3a2278', '#5c3aa8', '#8a62d8'), ROSA = R('#5a0c4a', '#a01c78', '#e8409c', '#ff8ac0', '#ffd8ec'), CIA = R('#063a5a', '#0c6a8c', '#1cb0c8', '#6cecec', '#dcffff');
  pisoT('p7', 128, (x, y) => { const k = U.hash2(x >> 4, y >> 4, 9), a = (x & 15) - 7.5, c = (y & 15) - 7.5, r = Math.hypot(a, c); if (k < 0.16 && r < 5 && r > 3) return D.pick(CIA, 0.7, x, y, 0.3); if (k > 0.86 && Math.abs(a - c) < 1.4 && r < 6) return D.pick(ROSA, 0.7, x, y, 0.3); if (k > 0.5 && k < 0.58 && Math.abs(a) + Math.abs(c) < 4) return D.pick(CR.ouro, 0.7, x, y, 0.3); if (Math.abs(x - 92) < 1.5 || Math.abs(x - 164) < 1.5) return D.pick(CIA, 0.5, x, y, 0.3); return D.pick(NOI, 0.26 + (U.hash2(x, y, 3) - 0.5) * 0.2 + 0.1 * Math.cos(((y % 128) / 128 - 0.5) * TAU), x, y, 0.7); });
  pisoT('t7', 128, (x, y) => { const e = Math.abs(((x + y) & 63) - 32); return Math.abs(x - 128) < 90 && Math.abs(Math.abs(x - 128) - 70) < 3 ? D.pick(ROSA, 0.85, x, y, 0.3) : D.pick(NOI, 0.16 + (e < 2 ? 0.1 : 0) + 0.25 * Math.exp(-Math.pow(Math.abs(x - 128) - 70, 2) / 500), x, y, 0.6); });
  const jogo = (nome, C1, tela, nomeJ) => parede(nome, b => {
    pinta(b, 0, 0, 128, 160, NOI, (i, j) => 0.36 - j / 160 * 0.16 + (((i + j) >> 3) % 6 === 0 ? 0.05 : 0)); pinta(b, 0, 8, 128, 3, CIA, 0.8, 0.2); pinta(b, 0, 148, 128, 12, NOI, 0.1);
    for (const x of [8, 68]) { b.rect(x, 24, 52, 136, PAL.out); pinta(b, x + 1, 25, 50, 134, C1, (i, j) => 0.5 - j / 134 * 0.25 + (i < 3 ? 0.3 : i > 46 ? -0.3 : 0)); b.rect(x + 5, 29, 42, 15, PAL.out); pinta(b, x + 6, 30, 40, 13, R('#ff9a30', '#ffe070', '#ffffff'), (i, j) => 0.7 - Math.abs(i - 20) / 40, 0.6); b.text(nomeJ, x + 26, 33, '#8a1624', { align: 'center' }); b.rect(x + 6, 50, 40, 34, PAL.out); tela(b, x + 8, 52, 36, 30); b.poly([[x + 3, 100], [x + 49, 100], [x + 46, 90], [x + 6, 90]], C1[1]); b.rect(x + 12, 88, 2, 7, '#c2cede'); b.ellipse(x + 13, 87, 3, 3, '#ff4838'); for (let k = 0; k < 3; k++) b.ellipse(x + 26 + k * 7, 95, 2, 2, ['#ffe070', '#6cecec', '#ff8ac0'][k]); b.rect(x + 18, 112, 16, 12, PAL.out); b.rect(x + 20, 114, 5, 8, '#ff4838'); b.rect(x + 27, 114, 5, 8, '#ff4838'); }
  });
  jogo('m7a', ROSA, (b, x, y, w, h) => { b.rect(x, y, w, h, '#0c0a16'); for (let k = 0; k < 5; k++) b.rect(x + 3 + k * 7, y + 4, 4, 3, '#a6dc64'); b.rect(x + 16, y + 24, 6, 3, '#6cecec'); b.rect(x + 18, y + 12, 1, 8, '#ffffff'); }, 'BOLETO');
  jogo('m7b', CIA, (b, x, y, w, h) => { b.gradV(x, y, w, h, ['#3a6ed8', '#b4d8ff']); b.rect(x, y + 22, w, 8, '#4c9c46'); b.rect(x + 12, y + 14, 5, 8, '#ff8130'); b.rect(x + 24, y + 16, 7, 6, '#94582e'); }, 'FÉRIAS');
  parede('m7c', b => { pinta(b, 0, 0, 128, 160, NOI, (i, j) => 0.38 - j / 160 * 0.16); pinta(b, 0, 148, 128, 12, NOI, 0.1); b.rect(10, 18, 108, 54, PAL.out); b.rect(11, 19, 106, 52, '#140a30'); b.frame(13, 21, 102, 48, ROSA[3]); b.text('SÓ PARA', 64, 28, '#ff8ac0', { align: 'center', scale: 2 }); b.text('CHEFES', 64, 48, '#6cecec', { align: 'center', scale: 2 }); b.rect(20, 84, 88, 50, PAL.out); pinta(b, 21, 85, 86, 48, ROSA, (i, j) => 0.45 - Math.abs(i - 43) / 120 + (j < 5 ? 0.35 : 0) - (j > 20 && j < 24 ? 0.3 : 0)); });

  /* ---------- trecho 3: ARQUIVO MORTO (estantes até o teto, luz quente e pouca) ---------- */
  const PINHO = R('#24140f', '#3e2418', '#5e3a22', '#82562f', '#a87a44', '#cfa468');
  pisoT('p3', 256, (x, y) => { const lz = 0.16 * Math.cos(((y % 128) / 128 - 0.5) * TAU) - Math.abs(x - 128) / 128 * 0.22, G3 = R('#2c2830', '#433e44', '#5e5a58', '#7e7a70', '#a4a08c'); if (x < 14 || x > 241) return ((x < 14 ? x : 255 - x) + y) % 24 < 12 ? D.pick(CR.ouro, 0.55 + lz, x, y, 0.5) : D.pick(CR.tinta, 0.35, x, y, 0.4); const tr = Math.abs(x - 92) < 1.5 || Math.abs(x - 164) < 1.5; const v = Math.abs(U.fbm(x / 40, y / 32, 4, 21, 8) - 0.5); return D.pick(G3, 0.5 + lz + (tr ? 0.22 : 0) + (y % 64 < 1 ? -0.3 : y % 64 < 2 ? 0.14 : 0) - (v < 0.012 ? 0.26 : 0) + (U.noise(x / 9, y / 9, 6, 0) - 0.5) * 0.14, x, y, 0.8); });
  pisoT('t3', 128, (x, y) => { const cx = Math.abs(x - 128), cy = Math.abs(y - 64), Q = R('#120c14', '#20161e', '#33242a', '#4a3632', '#6a4e3e'); if (cx < 14 && cy < 20) return D.pick(R('#ffb040', '#ffe08a', '#fffbe0'), 1.1 - Math.max(cx / 14, cy / 20) * 0.7, x, y, 0.5); for (const [px, w, r] of [[46, 9, CR.metal], [64, 5, CR.verm], [204, 11, CR.metal]]) { const q = Math.abs(x - px) / w; if (q < 1) return D.pick(r, 0.16 + 0.5 * Math.sqrt(1 - q * q) * (y % 64 < 4 ? 1.4 : 1), x, y, 0.4); } return D.pick(Q, 0.24 + 0.6 * Math.exp(-(cx * cx) / 2600 - (cy * cy) / 1700) + (x % 64 < 1 || y % 64 < 1 ? -0.2 : 0), x, y, 0.7); });
  const estante = (nome, sem, extra) => paredeH(nome, 230, b => {
    const r = U.rng(sem), CX = [CR.papelao, R('#3a2c30', '#5e4a48', '#8a7060', '#b89a7a', '#dcc49c'), R('#2a3440', '#46586a', '#6c8290', '#9ab0b4', '#c8d8d0')], LB = [CR.verm, CR.azul, CR.folha, CR.ouro, CR.roxo, R('#16343a', '#28626a', '#4c9498', '#8cc8c0')];
    pinta(b, 0, 0, 128, 230, R('#0e080c', '#1a1014', '#2a1a1c'), (i, j) => 0.5 - j / 460);
    for (let p = 0; p < 4; p++) { const y = 55 + p * 56, lz = 0.12 - p * 0.03; let x = 7; while (x < 118) {
      const k = r(); if (k < 0.42 && x < 92) { const w = 26 + r.int(8), h = 26 + r.int(12), q = r.pick(CX); b.rect(x, y - h, w, h, PAL.out); pinta(b, x + 1, y - h + 1, w - 2, h - 1, q, (i, j) => 0.52 + lz + (j < 7 ? 0.12 : 0) + (j === 7 ? -0.3 : 0) + (i < 2 ? 0.18 : i > w - 5 ? -0.22 : 0) - j / 160); b.rect(x + w / 2 - 6, y - h + 12, 12, 8, '#f0e4c8'); b.rect(x + w / 2 - 4, y - h + 14, 8, 1, '#5a4a50'); b.rect(x + w / 2 - 4, y - h + 17, 6, 1, '#5a4a50'); x += w + 1; }
      else if (k < 0.86) { const n = 3 + r.int(4), q = r.pick(LB), h = 34 + r.int(9); for (let i = 0; i < n && x < 118; i++) { const w = 7 + r.int(3); b.rect(x, y - h, w, h, PAL.out); pinta(b, x, y - h + 1, w - 1, h - 1, q, (a, j) => 0.42 + lz + (a < 1 ? 0.3 : a > w - 4 ? -0.18 : 0)); b.rect(x + 1, y - h + 7, w - 3, 9, '#fff4d8'); b.rect(x + 2, y - h + 9, w - 5, 1, '#5a4a50'); b.rect(x + 2, y - h + 12, w - 5, 1, '#5a4a50'); x += w; } }
      else { const h = 8 + r.int(20); for (let j = 0; j < h; j += 2) { const d = r.int(3); b.rect(x + d, y - j - 2, 22, 2, j % 4 ? '#d8ccb0' : '#f8f0dc'); b.rect(x + d, y - j - 1, 22, 1, '#8a7a70'); } x += 27; } }
      pinta(b, 0, y, 128, 6, PINHO, (i, j) => [0.98, 0.8, 0.62, 0.5, 0.3, 0.1][j] + (U.noise(i / 6, j, sem) - 0.5) * 0.16, 0.5); b.rect(0, y + 6, 128, 3, '#0e080c'); }
    for (const x of [0, 122]) pinta(b, x, 0, 6, 230, PINHO, (i, j) => [0.95, 0.75, 0.6, 0.5, 0.35, 0.12][i] - j / 900 + (U.noise(i, j / 9, 4) - 0.5) * 0.12, 0.5); if (extra) extra(b);
  });
  estante('m3a', 3); estante('m3b', 14); estante('m3c', 27);
  estante('m3d', 41, b => { b.rect(11, 62, 106, 60, PAL.out); chanfro(b, 12, 63, 104, 58, CR.verm, 0.5, { e: 3 }); b.text('ARQUIVO', 64, 69, '#ffffff', { align: 'center', scale: 2 }); b.text('MORTO', 64, 87, '#ffffff', { align: 'center', scale: 2 }); b.text('(DE CANSAÇO)', 64, 107, '#ffe08a', { align: 'center' }); });
  estante('m3e', 58, b => { b.rect(18, 64, 92, 48, PAL.out); chanfro(b, 19, 65, 90, 46, CR.papelao, 0.75, { e: 2 }); b.text('KINHU', 64, 71, '#4a2218', { align: 'center', scale: 2 }); b.text('3 ANOS', 64, 91, '#8a1624', { align: 'center', scale: 2 }); });
  def('pil3', () => { const b = new Bmp(16, 230); pinta(b, 0, 0, 16, 230, PINHO, (i, j) => 0.25 + 0.55 * Math.sin((i + 1.5) / 18 * Math.PI) + (U.noise(i / 2, j / 14, 5) - 0.5) * 0.2); for (const y of [0, 110, 222]) pinta(b, 0, y, 16, 8, CR.metal, (i, j) => 0.7 - j * 0.08); return b; });
  def('pil3l', () => { const b = new Bmp(16, 230); pinta(b, 0, 0, 16, 230, PINHO, (i, j) => 0.22 + (U.noise(i / 2, j / 14, 6) - 0.5) * 0.2); return b; });
  def('vig3', () => { const b = new Bmp(256, 20); pinta(b, 0, 0, 256, 20, PINHO, (i, j) => (j < 2 ? 0.85 : j > 17 ? 0.05 : 0.5 - j * 0.012) + (U.noise(i / 14, j / 2, 7) - 0.5) * 0.2); return b; });

  /* ---------- trecho 4: PASSARELA DE VIDRO (aço branco, vidro azul e a cidade lá embaixo) ---------- */
  const ACO = R('#3a5a86', '#6a90b8', '#a4c4de', '#dcecf8', '#ffffff'), VID = (a, c) => C.alpha(c, a);
  def('p4', () => { const b = new Bmp(256, 256); b.rect(0, 0, 256, 256, (x, y) => {
    const bx = Math.min(Math.abs(x - 85.3), Math.abs(x - 170.7), x, 255 - x), by = Math.min(y & 63, 63 - (y & 63)); if (bx < 4 || by < 3) return D.pick(ACO, bx < 4 ? 0.85 - bx * 0.12 : (y & 63) > 32 ? 0.95 : 0.4, x, y, 0.4);
    if (bx < 5 || by < 4) return VID(0.75, '#2a5a94'); const q = ((x + (y & 63) * 1.3) / 9 | 0) % 8; const lj = Math.abs(((x + 42) % 85.3) - 42) < 1.2 && (y & 15) < 8; return lj ? VID(0.9, '#ffffff') : q === 1 || q === 2 ? VID(0.84, '#f4fcff') : q === 4 ? VID(0.78, '#e2f6ff') : VID(0.7, '#b4e2fa'); }); return b; });
  def('b4', () => { const b = new Bmp(64, 16); pinta(b, 0, 0, 64, 16, ACO, (i, j) => (j < 3 ? 1 : j < 5 ? 0.3 : 0.62 - j * 0.03)); b.rect(0, 5, 64, 6, (x, y) => ((x + y) % 16 < 8 ? C.of('#e23040') : C.of('#ffffff'))); return b; });
  pisoT('v4', 64, (x, y) => { const e = Math.min(x, 255 - x); return (y & 31) > 12 && (y & 31) < 19 && Math.abs(x - 128) < 26 ? D.pick(ACO, 0.2, x, y, 0.3) : D.pick(ACO, e < 24 ? (x < 128 ? 1 : 0.3) : 0.66, x, y, 0.5); });
  const vidro4 = (nome, fn) => paredeH(nome, 172, b => { b.rect(0, 0, 128, 172, (x, y) => { const q = ((x + y * 0.6) / 14 | 0) % 9; return q === 2 ? VID(0.34, '#ffffff') : q === 5 || q === 6 ? VID(0.2, '#ffffff') : VID(0.09, '#c8ecff'); }); pinta(b, 0, 158, 128, 14, ACO, (i, j) => [1, 0.9, 0.7, 0.6, 0.55, 0.5, 0.5, 0.45, 0.4, 0.4, 0.3, 0.2, 0.1, 0][j], 0.3); pinta(b, 0, 98, 128, 5, ACO, (i, j) => [1, 0.85, 0.6, 0.35, 0.1][j], 0.3); pinta(b, 0, 0, 128, 7, ACO, (i, j) => 0.95 - j * 0.12, 0.3); for (const x of [0, 62]) pinta(b, x, 0, 4, 172, ACO, i => [1, 0.8, 0.5, 0.15][i], 0.3); if (fn) fn(b); });
  vidro4('m4a'); vidro4('m4b', b => { b.rect(12, 34, 84, 45, PAL.out); b.rect(13, 35, 82, 43, '#ffd058'); b.rect(13, 76, 82, 2, '#c8800c'); b.text('NÃO SE', 54, 39, '#4a2218', { align: 'center', scale: 2 }); b.text('APOIE', 54, 58, '#8a1624', { align: 'center', scale: 2 }); }); vidro4('m4c', b => { for (const [x, y] of [[80, 60], [104, 40]]) { b.poly([[x, y], [x + 10, y + 5], [x + 20, y], [x + 12, y + 10], [x + 10, y + 14], [x + 8, y + 10]], '#2a4a70'); } });
  def('pil4', () => { const b = new Bmp(16, 176); pinta(b, 0, 0, 16, 176, ACO, (i, j) => 0.3 + 0.65 * Math.sin((i + 3) / 20 * Math.PI)); for (let y = 12; y < 176; y += 26) b.ellipse(8, y, 2, 2, ACO[0]); return b; });
  def('pil4l', () => { const b = new Bmp(16, 176); pinta(b, 0, 0, 16, 176, ACO, 0.3); return b; });
  def('vig4', () => { const b = new Bmp(256, 16); pinta(b, 0, 0, 256, 16, ACO, (i, j) => (j < 3 ? 1 : j > 12 ? 0.15 : 0.6 - j * 0.02)); for (let x = 10; x < 256; x += 22) b.ellipse(x, 8, 2, 2, ACO[0]); return b; });
  // a cidade vista de cima (Mode 7)
  def('cidade', () => {
    const N = 512, b = new Bmp(N, N), r = U.rng(88), RUA = R('#4e5a74', '#66738e', '#8290aa', '#a2b0c6'), CALC = R('#a8b4c0', '#c6d0d4', '#e2e8e4'), TET = [['#8a4a40', '#b86a54', '#dc9470', '#f4bc94'], ['#50627e', '#7488a2', '#9cb0c4', '#c8d8e2'], ['#7a7468', '#a09a88', '#c4beaa', '#e6e2d0'], ['#3e7078', '#5c989c', '#84c0bc', '#b8e2d8']].map(a => R(...a)), VER = R('#2a6a48', '#3e8a50', '#62aa58', '#94cc6c');
    b.rect(0, 0, N, N, (x, y) => { const u = x % 128, v = y % 128; if (u < 20 || v < 20) { const lin = (Math.abs(u - 10) < 1 && v >= 20 && y % 12 < 6) || (Math.abs(v - 10) < 1 && u >= 20 && x % 12 < 6); return lin ? C.of('#f4f0d0') : D.pick(RUA, 0.45 + (U.hash2(x, y, 2) - 0.5) * 0.16, x, y, 0.6); } return u < 25 || v < 25 || u > 122 || v > 122 ? D.pick(CALC, 0.6, x, y, 0.5) : D.pick(VER, 0.5 + (U.noise(x / 6, y / 6, 3) - 0.5) * 0.6, x, y, 0.7); });
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { if ((i * 3 + j * 5) % 7 === 3) { for (let k = 0; k < 26; k++) { const x = i * 128 + 30 + r.int(86), y = j * 128 + 30 + r.int(86); b.ellipse(x + 2, y + 3, 6, 5, '#1f5a44'); b.ball(x, y, 6, 5.5, VER, { amb: 0.3 }); } continue; }
      for (let k = 0; k < 4; k++) { const w = 34 + r.int(10), h = 34 + r.int(10), x = i * 128 + 28 + (k & 1) * 47, y = j * 128 + 28 + (k >> 1) * 47, T = r.pick(TET); b.rect(x + 5, y + 6, w, h, '#2a4460'); b.rect(x - 1, y - 1, w + 2, h + 2, '#2c3a54'); pinta(b, x, y, w, h, T, (a, c) => 0.62 + (a < 3 || c < 3 ? 0.3 : a > w - 4 || c > h - 4 ? -0.4 : 0) + (U.hash2(a >> 2, c >> 2, k) - 0.5) * 0.12); for (let q = 0; q < 3; q++) { const a = x + 6 + r.int(w - 18), c = y + 6 + r.int(h - 16); b.rect(a + 1, c + 2, 9, 7, '#3a4a64'); pinta(b, a, c, 8, 6, CR.branco, 0.6); } } }
    for (let k = 0; k < 70; k++) { const h = r() < 0.5, q = r.int(4) * 128, s = r() < 0.5 ? 3 : 12, t = r.int(N), c = r.pick(['#e23040', '#ffffff', '#ffbf30', '#3a8aee', '#30384c']); if (t % 128 < 20) continue; if (h) { b.rect(t, q + s + 1, 9, 5, '#30384c'); b.rect(t, q + s, 9, 5, c); b.rect(t + 2, q + s + 1, 2, 3, '#20304a'); } else { b.rect(q + s + 1, t, 5, 9, '#30384c'); b.rect(q + s, t, 5, 9, c); b.rect(q + s + 1, t + 2, 3, 2, '#20304a'); } }
    return KA.gfx.tex(b);
  });
  def('horiz', () => { const b = new Bmp(512, 64), r = U.rng(9); for (const [cor, base, hmin, hmax, w0] of [['#a8cdec', 64, 14, 40, 14], ['#86b2dc', 64, 8, 30, 18]]) { let x = 0; while (x < 512) { const w = w0 + r.int(16), h = hmin + r.int(hmax - hmin), c = C.of(cor), cl = C.light(cor, 0.24), es = C.mix(cor, '#4a7ab8', 0.35); b.rect(x, base - h, w, h, c); b.rect(x, base - h, 2, h, cl); b.rect(x + w - 3, base - h, 3, h, es); for (let j = base - h + 4; j < 62; j += 4) for (let i = x + 4; i < x + w - 4; i += 4) if (r() < 0.5) b.rect(i, j, 2, 2, r() < 0.2 ? '#fff4c0' : es); if (r() < 0.3) b.rect(x + w / 2, base - h - 8, 1, 8, es); x += w + r.int(5); } } return b; });
  def('nuvens', () => [0, 1, 2].map(k => { const r = U.rng(k * 7 + 5), b = new Bmp(120, 56, 60, 34), P = R('#a8cdf0', '#cbe2fa', '#e8f4ff', '#ffffff'); for (let i = 0; i < 12; i++) { const a = i / 11, x = 16 + a * 88, q = 9 + Math.sin(a * Math.PI) * 12 + r() * 5; b.ball(x, 40 - Math.sin(a * Math.PI) * 12 + r() * 6, q, q * 0.82, P, { amb: 0.5, dither: 1 }); } for (let i = 0; i < b.px.length; i++) if (((i / 120) | 0) > 47) b.px[i] = 0; return b; }));

  /* ---------- trecho 5: CENTRAL DE IMPRESSÃO (índigo escuro com luz de máquina) ---------- */
  const IND = R('#0a0a24', '#141640', '#20265e', '#323e84', '#4e60b0', '#7c92dc');
  pisoT('p5', 256, (x, y) => { const lz = 0.1 * Math.cos(((y % 128) / 128 - 0.5) * TAU), e = Math.min(x, 255 - x); if (e < 12) return D.pick(IND, e < 2 ? 0.9 : 0.12, x, y, 0.4); const l = Math.min(Math.abs(x - 97.5), Math.abs(x - 158.5)); if (l < 1.6) return D.pick(CIA, 0.86, x, y, 0.3); const g = Math.exp(-(l * l) / 60), a = x & 31, c = y & 31; return D.pick(IND, 0.3 + lz + g * 0.26 + (a < 1 || c < 1 ? 0.18 : a > 30 || c > 30 ? -0.18 : 0) + (((a - 16) * (a - 16) + (c - 16) * (c - 16)) < 9 ? 0.14 : 0), x, y, 0.6); });
  pisoT('t5', 128, (x, y) => { const cx = Math.abs(Math.abs(x - 128) - 58); if (cx < 5) return D.pick(CIA, 0.95 - cx * 0.05, x, y, 0.4); return D.pick(IND, 0.14 + 0.34 * Math.exp(-(cx * cx) / 500) + (y % 64 < 2 ? 0.14 : 0) + (x % 64 < 1 ? -0.1 : 0), x, y, 0.6); });
  const LED5 = (b, sem, fase) => { const r = U.rng(sem); for (let k = 0; k < 46; k++) { const x = 12 + r.int(4) * 26 + r.int(5) * 4, y = 26 + r.int(9) * 14, c = r.pick(['#30e070', '#30e070', '#6cecec', '#ffbf30', '#ff4838']); if ((k + fase) % 3) b.rect(x, y, 2, 2, c); else b.rect(x, y, 2, 2, '#141640'); } };
  const rack = (nome, sem, fase) => paredeH(nome, 200, b => { pinta(b, 0, 0, 128, 200, IND, (i, j) => 0.2 - j / 1600); for (const x of [6, 66]) { b.rect(x, 14, 56, 172, PAL.out); chanfro(b, x + 1, 15, 54, 170, IND, 0.36, { e: 2 }); for (let k = 0; k < 11; k++) { const y = 20 + k * 14; b.rect(x + 4, y, 48, 12, '#080820'); pinta(b, x + 5, y + 1, 46, 10, IND, (i, j) => 0.3 + (j < 1 ? 0.25 : 0) + (i > 26 && (i & 1) && j > 2 && j < 8 ? -0.3 : 0)); } } LED5(b, sem, fase); pinta(b, 0, 186, 128, 14, IND, (i, j) => (j < 2 ? 0.8 : 0.16)); pinta(b, 0, 6, 128, 3, ROSA, 0.7, 0.2); });
  rack('m5a', 5, 0); rack('m5a2', 5, 1); 
  const bobina = (nome, cor) => paredeH(nome, 200, b => { pinta(b, 0, 0, 128, 200, IND, (i, j) => 0.24 - j / 1600 + ((i % 32) < 1 ? -0.1 : 0)); pinta(b, 0, 6, 128, 3, ROSA, 0.7, 0.2); for (const y of [54, 132]) { b.ellipse(64, y, 38, 38, PAL.out); b.ellipse(64, y, 37, 37, (nx, ny, i, j) => { const q = Math.hypot(nx, ny); return q < 0.24 ? D.pick(IND, 0.1, i, j) : D.pick(CR.branco, 0.5 - (nx * 0.3 + ny * 0.42) + (Math.floor(q * 22) & 1 ? -0.12 : 0.06), i, j, 0.6); }); b.ellipse(64, y, 9, 9, PAL.out); b.ball(64, y, 7, 7, cor); } pinta(b, 0, 92, 128, 5, CR.metal, (i, j) => 0.8 - j * 0.14); pinta(b, 0, 170, 128, 5, CR.metal, (i, j) => 0.8 - j * 0.14); pinta(b, 0, 186, 128, 14, IND, (i, j) => (j < 2 ? 0.8 : 0.16)); });
  bobina('m5b', ROSA); bobina('m5c', CIA);
  paredeH('m5d', 200, b => { pinta(b, 0, 0, 128, 200, IND, (i, j) => 0.24 - j / 1600); pinta(b, 0, 6, 128, 3, ROSA, 0.7, 0.2); for (let k = 0; k < 3; k++) { const x = 12 + k * 38, cs = [CIA, ROSA, CR.ouro][k]; b.rect(x - 1, 96, 32, 84, PAL.out); pinta(b, x, 97, 30, 82, cs, (i, j) => 0.2 + 0.6 * Math.sin((i + 2) / 34 * Math.PI) - (j < 22 ? 0.3 : 0) + (j > 20 && j < 24 ? 0.4 : 0)); pinta(b, x - 2, 90, 34, 8, CR.metal, (i, j) => 0.85 - j * 0.09); b.rect(x + 5, 128, 20, 24, '#ffffff'); b.text('CMY'[k], x + 16, 133, '#20141c', { align: 'center', scale: 2 }); } pinta(b, 0, 186, 128, 14, IND, (i, j) => (j < 2 ? 0.8 : 0.16)); b.rect(11, 34, 106, 48, PAL.out); b.rect(12, 35, 104, 46, '#080820'); b.frame(14, 37, 100, 42, CIA[2]); b.text('TINTA É', 64, 42, '#6cecec', { align: 'center', scale: 2 }); b.text('OURO', 64, 61, '#ffd058', { align: 'center', scale: 2 }); });
  def('pil5', () => { const b = new Bmp(16, 200); pinta(b, 0, 0, 16, 200, IND, (i, j) => 0.2 + 0.4 * Math.sin((i + 2) / 19 * Math.PI)); pinta(b, 7, 0, 2, 200, CIA, 0.9, 0.2); return b; });
  def('pil5l', () => { const b = new Bmp(16, 200); pinta(b, 0, 0, 16, 200, IND, 0.12); return b; });

  /* ---------- trecho 6: HALL DO PONTO (tapete vermelho, dourado e relógios por todo lado) ---------- */
  const BORD = R('#2e0612', '#560c1e', '#86162a', '#b42c38', '#dc5450', '#f89a80');
  pisoT('p6', 256, (x, y) => { const lz = 0.12 * Math.cos(((y % 128) / 128 - 0.5) * TAU), cx = Math.abs(x - 127.5); if (cx > 108) { const q = ((x >> 4) + (y >> 4)) & 1; return D.pick(CR.creme, 0.5 + q * 0.3 + lz + (x % 16 < 1 || y % 16 < 1 ? -0.2 : 0), x, y, 0.5); } if (cx > 100) return D.pick(CR.ouro, 0.75 + lz - (cx - 100) * 0.06, x, y, 0.4); if (Math.abs(cx - 35) < 1.6) return D.pick(CR.ouro, 0.62 + lz, x, y, 0.4); const dx = ((x + 8) & 31) - 16, dy = (y & 31) - 16, l = Math.abs(dx) + Math.abs(dy); return D.pick(BORD, 0.56 + lz + (l < 4 ? 0.2 : l > 13 ? -0.05 : 0) + (U.hash2(x, y, 8) - 0.5) * 0.16, x, y, 0.7); });
  pisoT('t6', 128, (x, y) => { const cx = Math.abs(x - 128), cy = Math.abs(y - 64), a = x & 63, c = y & 63; if (cx < 30 && cy < 24) return cx > 27 || cy > 21 ? D.pick(CR.ouro, 0.8, x, y, 0.3) : D.pick(R('#ffd878', '#fff0b0', '#ffffee'), 1.1 - Math.max(cx / 30, cy / 24) * 0.6, x, y, 0.4); const e = a < 5 || c < 5; return D.pick(e ? CR.ouro : CR.creme, e ? (a < 2 || c < 2 ? 0.9 : 0.5) : 0.34 + (a < 8 || c < 8 ? -0.2 : 0) + 0.4 * Math.exp(-(cx * cx) / 3000 - (cy * cy) / 1500), x, y, 0.5); });
  const base6 = b => { pinta(b, 0, 0, 128, 192, BORD, (i, j) => 0.5 + banho(i, j, 0.3, 64, 10) - (((i + 4) >> 3) & 1) * 0.05 - j / 900); pinta(b, 0, 0, 128, 10, CR.ouro, (i, j) => [0.2, 0.95, 0.8, 0.6, 0.3, 0.85, 0.95, 0.6, 0.3, 0.1][j], 0.3); pinta(b, 0, 120, 128, 6, CR.ouro, (i, j) => [0.95, 0.8, 0.6, 0.45, 0.3, 0.1][j], 0.3); pinta(b, 0, 126, 128, 56, CR.mad, (i, j) => { const p = i % 64, l = Math.min(p - 7, j - 8), r = Math.min(56 - p, 46 - j); return p < 7 || p > 56 || j < 8 || j > 46 ? 0.55 : (l < 3 && l <= r ? 0.2 : r < 3 ? 0.85 : 0.45) + (U.noise(i / 3, j / 20, 3) - 0.5) * 0.16; }); pinta(b, 0, 182, 128, 10, CR.mad, (i, j) => (j < 1 ? 0.9 : 0.2)); };
  const relogioP = (b, x, y, r, m = 59) => { b.ellipse(x + 1, y + 2, r + 2, r + 2, BORD[0]); b.ellipse(x, y, r + 1, r + 1, PAL.out); b.ball(x, y, r, r, CR.ouro, { amb: 0.3 }); b.ellipse(x, y, r * 0.8, r * 0.8, '#fffae6'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.rect(x + Math.sin(a) * r * 0.66, y - Math.cos(a) * r * 0.66, 1, 1, '#4a2218'); } const p = (a, l, c, t) => b.line(x, y, x + Math.sin(a) * l, y - Math.cos(a) * l, c, t); p((9 + m / 60) / 12 * TAU, r * 0.42, '#20141c', 2); p(m / 60 * TAU, r * 0.62, '#cc2c34', 1); };
  paredeH('m6a', 192, b => { base6(b); relogioP(b, 64, 62, 34); }); paredeH('m6b', 192, b => { base6(b); for (const [x, y, r] of [[26, 40, 15], [66, 56, 20], [104, 36, 13], [34, 92, 14], [98, 90, 17]]) relogioP(b, x, y, r, 59); });
  paredeH('m6c', 192, b => { base6(b); moldura(b, 34, 13, 60, 76); pinta(b, 39, 18, 50, 66, CR.azul, (i, j) => 0.3 - Math.hypot(i - 25, j - 26) * 0.006); catracaMini(b, 40, 18, 3); plaquinha(b, 64, 94, ['FUNDADOR?'], { sc: 2, w: 120, f: '#4a2218' }); });
  paredeH('m6d', 192, b => { base6(b); b.rect(30, 12, 68, 106, PAL.out); pinta(b, 31, 12, 66, 105, CR.ouro, (i, j) => 0.5); pinta(b, 34, 12, 60, 102, BORD, (i, j) => 0.75 + Math.sin(i * 0.5) * 0.12); b.poly([[31, 117], [97, 117], [64, 106]], BORD[1]); ['PON', 'TU', 'ALI', 'DADE'].forEach((s, i) => b.text(s, 64, 20 + i * 21, '#ffe8a0', { align: 'center', scale: 2 })); });
  def('pil6', () => { const b = new Bmp(16, 192); pinta(b, 0, 0, 16, 192, CR.creme, (i, j) => 0.25 + 0.7 * Math.sin((i + 2) / 19 * Math.PI) - ((i & 3) === 0 ? 0.12 : 0)); for (const [y, h] of [[0, 16], [172, 20]]) pinta(b, 0, y, 16, h, CR.ouro, (i, j) => 0.8 - Math.abs(j - h / 2) / h * 0.7); return b; });
  def('pil6l', () => { const b = new Bmp(16, 192); pinta(b, 0, 0, 16, 192, CR.creme, 0.3); return b; });
  def('vig6', () => { const b = new Bmp(256, 20); pinta(b, 0, 0, 256, 20, CR.ouro, (i, j) => (j < 3 ? 0.95 : j > 16 ? 0.1 : 0.6 - j * 0.02)); return b; });
  // paredes de encontro entre trechos de tamanhos diferentes
  paredeH('fecha2', 256, b => { pinta(b, 0, 0, 128, 256, IND, (i, j) => 0.36 - j / 1400 + (i % 32 < 1 || j % 40 < 1 ? 0.16 : i % 32 > 30 || j % 40 > 38 ? -0.14 : 0)); pinta(b, 0, 8, 128, 3, ROSA, 0.7, 0.2); for (let y = 20; y < 256; y += 40) for (const x of [6, 25]) for (let k = 0; k < 4; k++) b.ellipse(x + k * 32, y, 1.5, 1.5, IND[4]); });
  paredeH('fecha3', 256, b => { pinta(b, 0, 0, 128, 256, NOI, (i, j) => 0.42 - j / 900 + (((i + j) >> 3) % 6 === 0 ? 0.06 : 0)); pinta(b, 0, 3, 128, 3, ROSA, 0.85, 0.2); pinta(b, 0, 9, 128, 2, CIA, 0.85, 0.2); });
  def('fecha', () => { const b = new Bmp(128, 64); pinta(b, 0, 0, 128, 64, LILC, (i, j) => 0.6 - j / 200); return b; });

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
  // FAROFA de carona: de costas ela olha para trás (para a câmera); de frente, espia por cima do ombro
  const DG = mat(PAL.dog, { dither: 0.6 }), DW = mat(['#b89878', '#e0c8a8', '#f8ecd8', '#ffffff'], { dither: 0.5 }), EAR = mat(['#2c140c', '#4c2412', '#743a18', '#9a5626'], { dither: 0.4 }), NZ = mat(['#120c10', '#2a2024', '#5a4a50'], { prio: 2, noLine: true });
  const farofa = (m, P) => {
    const q = P.moc || 0; m.push(); if (P.frente) m.tr(9.4, 14.4 + q * 1.4, -4.6).ry(16).rz(-10); else m.tr(8.8, 12.6 + q * 1.8, -8.4).ry(152).rz(-12 + q * 9).rx(8);
    m.part(); const id = m.pid; m.ball(0, 0, 0, [4.2, 3.9, 4], DG, { id }); m.limb(0, -3, -0.6, 2.4, -6, -0.6, 3, 2.6, DG, { id }); m.limb(0, -1.2, 2.2, 0, -1.5, 5, 2.2, 1.7, DW, { id }); m.ball(0, -0.4, 6.6, [1.3, 1.1, 1], NZ); if (P.lat) { m.part(); m.ball(0, -3, 4.6, [1.4, 1, 1.4], mat(['#8a1c30', '#e05a6a'], { noLine: true })); }
    for (const s of [-1, 1]) { m.ball(s * 1.9, 1, 3.3, [1, 1.2, 0.9], KA.human.M.pupil); m.part(); m.limb(s * 3, 2.8, -0.4, s * (5 - q * 1.6), -1.2 - q * 3, -0.4, 1.7, 1.2, EAR); } m.pop();
  };
  const CABK = mat(['#3c2016', '#5e3624', '#825034', '#a87048'], { dither: 0.6, amb: 0.08 });   // da cor da barba: de costas, a careca precisa de uma franja que se leia
  const LOOK = F3.look = Object.assign({}, KA.look.kinhu, { torsoFn: (m, L, P) => { mochila(m, L, P); farofa(m, P); }, hair: 'f3', hairAt: KA.human.HAIR.kinhu, hairCol: CABK }); delete LOOK._full;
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
    foge: { n: 8, fps: 17, fn: t => { const p = AN.corre.fn(t), s = S(t * TAU); p.lean = 14; p.aR = [16, 134 + 20 * s, 14 + 12 * s]; p.aL = [16, 134 - 20 * s, 14 - 12 * s]; p.armK = 1.5; p.frente = 1; p.head = [s * 7, -6, s * 8]; p.face = { mouth: 'scream', eyes: 'wide', brow: 0.9, noLens: true }; return p; } },
    // correndo de frente e olhando para trás
    espia: { n: 8, fps: 17, fn: t => { const p = AN.corre.fn(t); p.frente = 1; p.head = [-74, -4, 0]; p.face = { mouth: 'o', eyes: 'wide', brow: 0.9, noLens: true }; return p; } },
    pulaF: { n: 1, fn: () => { const p = AN.pula.fn(); p.frente = 1; p.aR = [20, 150, 10]; p.aL = [20, 126, 10]; p.armK = 1.5; p.face = { mouth: 'scream', eyes: 'wide', brow: 0.9, noLens: true }; return p; } },
    // tombo final: de cara no chão, com a Farofa conferindo se ele respira
    caido: { n: 2, fps: 4, fn: t => ({ y: -6.4, pitch: 74, aR: [150, 40, 24], aL: [140, 52, 30], lR: [4, 20, 10 + t * 30], lL: [2, 20, 24 - t * 20], head: [t * 10, -26, 0], moc: -0.6, face: { mouth: 'o', eyes: 'x' } }) },
    comemora: { n: 4, fps: 8, fn: t => { const p = KA.anim.cheer.fn(t); return p; } },
  };
  F3.anims = AN;
  F3.ator = () => F3._at || (F3._at = KA.actor(LOOK, { s: 1.75, w: 92, h: 100, oy: 86, pitch: 15, ss: 2, anims: AN }));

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
  const foto = F3.foto = (n, fn, o) => def(n, () => KA.photo(fn, Object.assign({ pitch: 14, s: 1, ss: 1, outlineK: 0.88 }, o)));   // ss 1: nestes tamanhos não muda nada na imagem e carrega bem mais rápido
  const fotos = F3.fotos = (n, q, fn, o) => def(n, () => Array.from({ length: q }, (_, i) => KA.photo(m => fn(m, i, q), Object.assign({ pitch: 14, s: 1, ss: 1, outlineK: 0.88 }, typeof o === 'function' ? o(i, q) : o))));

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
  }, { w: 88, h: 68, ox: 44, oy: 50 });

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
  const atores = {}; F3.gente = (n, look, o) => atores[n] || (atores[n] = KA.actor(look, Object.assign({ s: 1.62, w: 84, h: 96, oy: 84, pitch: 12, ss: 2 }, o)));
  foto('pacote', m => { m.box(0, 9, 0, 32, 18, 24, M.caixa, { paint: (x, y, z) => (Math.abs(x) < 2.6 && (z > 11.5 || y > 8.6) ? M.fita : null) }); }, { w: 44, h: 32, ox: 22, oy: 27 });
  // Júnior levando a torre de caixas (atravessa o corredor sem ver nada)
  const CXJ = [M.caixa, mat(['#5a3a2a', '#94694a', '#c8986a', '#ecc894'], { dither: 0.45 }), M.caixa];
  const JUN = { leva: { n: 6, fps: 12, fn: t => { const p = KA.anim.run.fn(t), s = S(t * TAU); p.aR = [88, 6, 30]; p.aL = [88, 6, 30]; p.lean = -6; p.head = [0, -4, s * 4]; p.face = { mouth: 'o', eyes: 'wide', brow: 0.7 }; p.fn = m => { for (let i = 0; i < 3; i++) { m.push().tr(S(t * TAU + i) * (0.4 + i * 0.7), 9 + i * 8.4, 13).rz(S(t * TAU + i) * (2 + i * 2.4)); m.part(); m.box(0, 0, 0, 13 - i, 8, 11, CXJ[i], { paint: (x, y, z) => (Math.abs(x) < 1.1 && (Math.abs(z) > 5.2 || y > 3.7) ? M.fita : null) }); m.pop(); } }; return p; } }, grudado: { n: 2, fps: 8, fn: t => ({ y: 0, lR: [20, 40, 20 + t * 40], lL: [20, 40, 60 - t * 40], aR: [40, 130 + t * 40, 10], aL: [40, 150 - t * 40, 10], armK: 1.3, face: { mouth: 'scream', eyes: 'wide', brow: 0.9 } }) } };
  F3.junior = () => F3.gente('junior', KA.look.junior, { anims: JUN, w: 96, h: 104, oy: 90 });

  // TV pendurada: 0 = chiado, 1 e 2 = Sr. Catraca falando
  def('tv', () => {
    const base = KA.photo(m => { m.part(); m.limb(0, 60, -4, 0, 92, -4, 2, 2, M.aco2); rbox(m, 0, 32, 0, 70, 58, 14, 5, M.aco2); m.part(); m.box(0, 33, 7.4, 58, 46, 1, M.preto); m.part(); m.ball(26, 5, 7, 1.6, M.led); }, { w: 84, h: 100, ox: 42, oy: 66, pitch: 0, ss: 1, outlineK: 0.9 });
    return ['x', 0, 1].map(q => { const b = base.clone(); if (q === 'x') { b.rect(16, 12, 52, 44, (x, y) => D.pick(R('#20202c', '#5a5a70', '#a0a0b4', '#e8e8f4'), U.hash2(x >> 1, y, 4) * 0.8 + (y % 9 < 2 ? 0.25 : 0), x, y, 0.4)); return b; } const p = KA.portrait('catraca', 'bravo', q); for (let y = 0; y < 44; y++) for (let x = 0; x < 48; x++) { const c = p.px[(y + 2) * 48 + x]; b.px[(12 + y) * b.w + 18 + x] = y & 1 ? C.mix(c, '#140408', 0.22) : c; } b.rect(16, 12, 2, 44, '#5a0c18'); b.rect(66, 12, 2, 44, '#5a0c18'); b.rect(18, 12, 48, 1, '#ff9a80'); return b; });
  });

  // gente do escritório atrás das divisórias: trabalhando e levando susto
  F3.anims2 = { trampo: { n: 2, fps: 3, fn: t => ({ lean: 10, aR: [58 + t * 24, 10, 50], aL: [70 - t * 24, 10, 50], head: [0, 12, 0], lR: [2, 5, 4], lL: [2, 5, 4] }) }, susto: { n: 2, fps: 8, fn: t => ({ y: t * 1.4, aR: [20, 150 - t * 30, 20], aL: [20, 134 + t * 30, 20], armK: 1.1, head: [0, -6, t ? 6 : -6], face: { mouth: 'o', eyes: 'wide', brow: 0.8 } }) } };
  // estante tombada no caminho
  foto('estante', m => { m.part(); rbox(m, 0, 14, 0, 74, 28, 26, 3, M.mad); m.part(); m.box(0, 14, 13.2, 66, 20, 1, M.preto); for (let i = 0; i < 9; i++) { m.part(); m.box(-29 + i * 7.2, 12 + ((i * 5) % 3), 13.8, 6, 15 + ((i * 7) % 4), 2.4, [M.verm, M.azul, M.verde, M.amar, M.roxo][i % 5], { paint: (x, y, z) => (z > 1 && Math.abs(y - 2) < 2.6 && Math.abs(x) < 1.8 ? M.papel : null) }); } }, { w: 96, h: 56, ox: 48, oy: 46 });
  // porta corta-fogo, portão do ponto e outras folhas de frente
  const zebra = (b, x, y, w, h, c1 = '#ffc820', c2 = '#20141c') => b.rect(x, y, w, h, (i, j) => (U.mod(i + j, 20) < 10 ? C.mix(c1, '#ffffff', j < y + 2 ? 0.4 : 0) : C.of(c2)));
  def('corta', () => { const b = new Bmp(256, 160); pinta(b, 0, 0, 256, 160, CR.verm, (i, j) => 0.5 - (j % 40 < 2 ? 0.3 : j % 40 < 4 ? -0.25 : 0) - Math.abs(i - 128) / 900 + (U.noise(i / 40, j / 6, 3) - 0.5) * 0.12); for (let y = 20; y < 140; y += 40) for (let x = 10; x < 256; x += 24) { b.ellipse(x, y, 2, 2, CR.verm[4]); b.set(x + 1, y + 1, CR.verm[0]); } b.rect(46, 52, 164, 48, PAL.out); chanfro(b, 47, 53, 162, 46, CR.branco, 0.75, { e: 2 }); b.text('CORTA-FOGO', 128, 60, '#941626', { align: 'center', scale: 2 }); b.text('(E CORTA-FUNCIONÁRIO)', 128, 83, '#4a2218', { align: 'center' }); pinta(b, 0, 136, 256, 4, CR.metal, 0.9); zebra(b, 0, 140, 256, 16); pinta(b, 0, 156, 256, 4, CR.metal, (i, j) => 0.5 - j * 0.12); return b; });
  def('portao', () => { const b = new Bmp(256, 192); pinta(b, 0, 0, 256, 192, CR.metal, (i, j) => { const q = j % 12; return (q < 1 ? 0.05 : q < 3 ? 0.95 : q < 8 ? 0.62 : 0.34) - Math.abs(i - 128) / 700; }); b.rect(52, 56, 152, 62, PAL.out); chanfro(b, 53, 57, 150, 60, CR.verm, 0.5, { e: 3 }); b.text('FECHA ÀS 10H', 128, 64, '#ffffff', { align: 'center', scale: 2 }); b.text('EM PONTO. SEM CHORO.', 128, 96, '#ffd058', { align: 'center' }); pinta(b, 0, 166, 256, 4, CR.metal, 0.95); zebra(b, 0, 170, 256, 18); pinta(b, 0, 188, 256, 4, CR.metal, (i, j) => 0.5 - j * 0.12); return b; });
  // porta lateral aberta para o atalho (colada na parede direita) e a seta de néon
  def('vao', () => { const b = new Bmp(128, 160); b.rect(14, 22, 100, 138, PAL.out); pinta(b, 16, 24, 96, 136, CR.metal, (i, j) => (i < 8 || i > 87 || j < 8 ? 0.7 - (i > 87 ? 0.4 : 0) : 0.2)); pinta(b, 24, 32, 80, 128, R('#a01c78', '#e8409c', '#ff8ac0', '#ffd8ec', '#ffffff'), (i, j) => 0.9 - Math.hypot(i - 40, j - 70) / 130); for (let k = 0; k < 3; k++) b.poly([[34 + k * 20, 78], [48 + k * 20, 94], [34 + k * 20, 110], [40 + k * 20, 94]], '#5a0c4a'); return b; });
  def('seta', () => { const b = new Bmp(84, 34, 42, 34); b.rect(0, 0, 84, 26, PAL.out); b.rect(1, 1, 82, 24, '#241450'); b.frame(3, 3, 78, 20, '#ff8ac0'); b.text('ATALHO', 34, 9, '#6cecec', { align: 'center' }); b.poly([[62, 7], [74, 13], [62, 19]], '#ffe070'); b.rect(20, 26, 3, 8, PAL.out); b.rect(61, 26, 3, 8, PAL.out); return b; });

  // letreiro da sala de jogos, mesas do escritório
  def('jogos', () => { const b = new Bmp(104, 72, 52, 36); b.rect(0, 0, 104, 72, PAL.out); pinta(b, 1, 1, 102, 70, R('#140a30', '#241450', '#3a2278'), (i, j) => 0.8 - j / 90); b.frame(4, 4, 96, 64, '#ff8ac0'); b.frame(6, 6, 92, 60, '#a01c78'); b.text('SALA DE', 52, 13, '#6cecec', { align: 'center' }); b.text('JOGOS', 52, 25, '#ffe070', { align: 'center', scale: 2 }); b.text('SÓ DIRETORIA', 52, 45, '#ff8ac0', { align: 'center' }); b.text('(PORTA ABERTA)', 52, 56, '#c4b0f0', { align: 'center' }); return b; });
  fotos('mesas', 3, (m, i) => {
    if (i === 2) { m.part(); rbox(m, 0, 22, 0, 26, 44, 24, 4, M.branco); m.part(); m.box(0, 26, 12.4, 12, 8, 1, M.preto); m.ball(-4, 34, 12.6, 1.8, M.azul); m.ball(4, 34, 12.6, 1.8, M.verm); m.part(); m.cyl(0, 58, 0, 11, 24, 'y', M.agua, M.agua, { seg: 18 }); return; }
    m.part(); rbox(m, 0, 36, 0, 78, 5, 38, 2, M.mad); for (const x of [-35, 35]) { m.part(); m.box(x, 17, 0, 4, 34, 32, M.aco2); } m.part(); rbox(m, -8, 58, -4, 34, 26, 5, 2, M.aco2); m.part(); m.box(-8, 58, -0.9, 29, 21, 1, M.agua, { paint: (x, y, z) => (Math.abs(y - 3) < 1.2 && x < 8 ? M.papel : Math.abs(y + 2) < 1 && x < 2 ? M.papel : null) }); m.part(); m.box(-8, 42, -4, 8, 8, 5, M.aco); m.part(); for (let k = 0; k < 5; k++) m.box(22 + (k % 2) * 1.5, 40 + k * 2.4, 2, 18, 2, 14, k & 1 ? M.papel : M.papelE); m.part(); m.cyl(12, 42, 10, 3.4, 7, 'y', [M.verm, M.verde][i], M.barro, { seg: 12 });
  }, (i, q) => ({ w: 104, h: 96, ox: 52, oy: 86, yaw: [32, -32, 0][i], ss: 2 }));

  // adesivos de chão: turbo (piso encerado), mira vermelha, sombra, borrão de toner, seta de vento
  const vid = (n, w, h, fn) => def(n, () => { const b = new Bmp(w, h); b.rect(0, 0, w, h, fn); return b; });
  vid('turbo', 64, 64, (x, y) => { const e = Math.min(x, 63 - x); if (e < 3) return C.of('#fff8c0'); if (e < 5) return C.of('#c8740c'); const v = U.mod(y - Math.abs(x - 31.5) * 0.8, 32); return v < 10 ? (v < 2 ? C.of('#ffffff') : D.pick(R('#ff9a20', '#ffd040', '#fff6a0'), 1 - v / 10, x, y)) : D.pick(R('#7a2a08', '#c0560c', '#f0861c'), 0.3 + (v - 10) / 40, x, y); });
  vid('mira', 64, 64, (x, y) => { const e = Math.min(x, 63 - x), v = U.mod(y - Math.abs(x - 31.5) * 0.9, 32); return e < 3 ? VID(0.95, '#ff5040') : v < 9 ? VID(0.85, '#ff4030') : VID(0.34, '#ff2010'); });
  vid('poca2', 64, 64, (x, y) => { const dx = (x - 31.5) / 31, dy = (y - 31.5) / 30, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy) / (0.86 + 0.09 * S(a * 3 + 1) + 0.05 * S(a * 7)); if (d > 1) return 0; const br = Math.abs((x - 24) * 0.6 + (y - 22)) < 3.4 && x > 12 && x < 36 || Math.abs((x - 42) * 0.6 + (y - 42)) < 2 && x > 36 && x < 50; return d > 0.9 ? VID(0.95, '#e8fbff') : br ? VID(0.95, '#ffffff') : VID(0.74, C.mix('#2c88c4', '#8adcf4', U.clamp01(y / 64 + (KA.D.on(x, y, 0.4) ? 0.1 : 0)))); });
  vid('predio', 128, 128, (x, y) => { const i = x & 31, j = y & 31; if (i < 4 || j < 5 || i > 28 || j > 27) return D.pick(ACO, i === 28 || i === 4 || j === 5 ? 0.2 : 0.66 - j / 200, x, y, 0.4); const q = (x * 7 + y) * 0.13; return D.pick(R('#1e4a86', '#3a78bc', '#78b4e4', '#c4e8fc'), 0.34 + (i + 32 - j) / 110 + (((i + j) >> 2) % 6 === 1 ? 0.22 : 0), x, y, 0.4); });
  vid('faixa7', 64, 16, (x, y) => { const q = U.mod(x + y * 2, 32) < 16; return y < 2 ? C.of('#fff4b0') : y > 13 ? C.of('#7a2a08') : C.of(q ? (y < 5 ? '#ffd84a' : '#ffb81c') : '#3a1a24'); });
  vid('racha', 64, 64, (x, y) => { let m = 9; for (let k = 0; k < 6; k++) { const a = -1.2 + k * 0.5, X = 32 + (k * 23) % 40 - 20 + (63 - y) * -0 + (y) * 0, d = Math.abs((x - X) * CO(a) - y * S(a) * 0.9 + S(y * 0.35 + k * 2) * 2.4); if (y < 26 + ((k * 13) % 34)) m = Math.min(m, d); } return m < 0.8 ? VID(0.95, '#ffffff') : m < 1.7 ? VID(0.5, '#3a78b0') : 0; });
  vid('sombra', 32, 32, (x, y) => { const d = Math.hypot(x - 15.5, y - 15.5) / 15.5; return d < 1 ? VID(d < 0.7 ? 0.5 : 0.3, '#140a20') : 0; });
  vid('borrao', 64, 64, (x, y) => { const a = Math.atan2(y - 31.5, x - 31.5), d = Math.hypot(x - 31.5, y - 31.5) / (22 + 7 * Math.sin(a * 5 + 1) + 3 * Math.sin(a * 11)); return d < 1 ? (d > 0.86 ? C.of('#ffd0ea') : d < 0.8 && Math.abs((x - 22) * 0.7 + (y - 18)) < 3 && x < 34 ? C.of('#ffffff') : D.pick(R('#8a0c62', '#d0208c', '#ff5cb4', '#ff9cd4'), 0.72 - d * 0.5 + (y < 26 ? 0.12 : 0), x, y)) : 0; });
  vid('seta7', 64, 64, (x, y) => { const v = U.mod(y - Math.abs(x - 31.5) * 0.9, 32); return v < 8 ? VID(0.7, '#ffffff') : 0; });
  // mancha de toner que gruda na tela
  def('mancha', () => { const b = new Bmp(120, 110, 60, 50), P2 = R('#6a0a50', '#a81878', '#d8389c', '#ff8ac8'); b.rect(0, 0, 120, 110, (x, y) => { const a = Math.atan2(y - 50, x - 60), r = 34 + 8 * S(a * 3 + 1) + 6 * S(a * 7) + 4 * S(a * 13), d = Math.hypot(x - 60, y - 50) / r; let ok = d < 1; for (const [dx, w, h] of [[-16, 5, 26], [4, 7, 48], [22, 4, 18]]) if (Math.abs(x - 60 - dx) < w * (1 - (y - 60) / 200) && y > 50 && y < 70 + h) ok = true; return ok ? D.pick(P2, 0.3 + (d > 0.86 ? 0.4 : 0) + (Math.hypot(x - 46, y - 34) < 7 ? 0.6 : 0), x, y) : 0; }); return b; });

  // placas de aviso (câmera virada): o que vem por trás e o que fazer
  // cada ação tem forma e cor próprias, para ler de relance: pular = triângulo laranja, escorregar = triângulo azul de ponta-cabeça, desviar = placa vermelha com X
  def('avisos', () => { const o = {}, mk = (pt, cor, esc, fn) => { const b = new Bmp(42, 40, 21, 20), anel = (r, c) => b.poly(pt.map(([x, y]) => [21 + x * r, 20 + y * r]), c); anel(1, PAL.out); anel(0.9, '#ffffff'); anel(0.76, esc); anel(0.7, (x, y) => (y < 20 ? C.light(cor, 0.22) : C.of(cor))); fn(b); return b; };
    const seta = (b, s, y0) => { for (const [e, c] of [[1.4, PAL.out], [0, '#ffffff']]) { b.poly([[21, y0 - s * (9 + e * 1.3)], [30 + e * 1.4, y0 + s * e], [12 - e * 1.4, y0 + s * e]], c); const a = y0 - e, h = 8 + e * 2; b.rect(18 - e, s > 0 ? a : a - 8, 6 + e * 2, h, c); } };
    const oct = [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const a = (k + 0.5) / 8 * TAU; return [CO(a) * 20.5, S(a) * 20]; });
    o.pula = mk([[0, -20], [21, 19], [-21, 19]], '#f0901c', '#9a4a08', b => seta(b, 1, 25)); o.desliza = mk([[0, 20], [21, -19], [-21, -19]], '#2e8ae8', '#143c8a', b => seta(b, -1, 15)); o.desvia = mk(oct, '#e02838', '#7a0c1c', b => { for (const [w, c] of [[8, PAL.out], [5, '#ffffff']]) { b.line(14, 13, 28, 27, c, w); b.line(28, 13, 14, 27, c, w); } }); return o; });
  // nuvenzinha de poeira: clara (pés do Kinhu) e parda (bola e fumaça)
  def('po', () => [R('#c4b49c', '#e2d6c2', '#f8f1e4', '#ffffff'), R('#75685f', '#8c7e73', '#a09287', '#b4a79a')].map((P, c) => [0, 1, 2].map(k => { const b = new Bmp(30, 26, 15, 13), r = U.rng(k * 9 + c + 3); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r(); b.ball(15 + CO(a) * 6.5, 13 + S(a) * 5, 4.5 + r() * 2.5, 4 + r() * 2.5, P, { amb: 0.45, dither: 0.4 }); } b.ball(15, 13, 7, 6, P, { amb: 0.5, dither: 0.4 }); return b; })));
  // cone com lâmpada: marca de longe as beiradas dos buracos da passarela
  foto('cone', m => { m.part(); rbox(m, 0, 1.6, 0, 17, 3, 17, 1.2, M.laranja); m.part(); m.limb(0, 3, 0, 0, 22, 0, 6.4, 1.9, M.laranja, { paint: h => ((h > 0.26 && h < 0.44) || (h > 0.62 && h < 0.78) ? M.papel : null) }); m.part(); m.ball(0, 26, 0, 3.4, M.amar); }, { w: 26, h: 38, ox: 13, oy: 33 });

  /* =======================================================
     7. A BOLA DE PAPELADA
     Uma esfera de verdade: para cada pixel do disco já se sabe a
     latitude e a longitude; rolar é só somar um número à longitude.
     ======================================================= */
  const BR = 80, BN = BR * 2, bLat = new Uint8Array(BN * BN), bLon = new Uint8Array(BN * BN), bLuz = new Uint8Array(BN * BN);
  def('bolaT', () => {
    const w = 256, h = 128, b = new Bmp(w, h), r = U.rng(77); b.rect(0, 0, w, h, '#a89cb8');
    const papel = (cx, cy, pw, ph, a, cor, tipo) => { const s = S(a), c = CO(a), q = Math.ceil(Math.hypot(pw, ph) / 2) + 2, lado = C.mix(cor, '#4a3a68', 0.5), li = C.mix(cor, '#3a3050', 0.55); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { const u = i * c + j * s, v = -i * s + j * c, au = Math.abs(u) - pw / 2, av = Math.abs(v) - ph / 2; if (au > 1.6 || av > 1.6) continue; const y = Math.round(cy + j); if (y < 0 || y >= h) continue; const k = y * w + U.mod(Math.round(cx + i), w); if (au > 0 || av > 0) { if (u + v > 0) b.px[k] = C.mix(b.px[k], '#2c1e48', 0.55); continue; } let q2 = cor; if (au > -1.2 && u < 0 || av > -1.2 && v < 0) q2 = C.light(cor, 0.6); else if (au > -1.2 || av > -1.2) q2 = lado; else if (tipo === 1 && U.mod(v, 4) < 1.1 && Math.abs(u) < pw / 2 - 4) q2 = li; else if (tipo === 2 && Math.hypot(u, v) < 6 && Math.hypot(u, v) > 3.6) q2 = '#cc2c34'; else if (tipo === 3 && v < -ph / 2 + 6) q2 = C.mix(cor, '#20141c', 0.35); b.px[k] = C.of(q2); } };
    for (let n = 0; n < 230; n++) papel(r() * w, r() * h, 26 + r() * 18, 20 + r() * 14, r() * TAU, r.pick(['#f4f0f8', '#ffffff', '#ece6f2', '#fff8e0', '#fffae6', '#f8f4ff', '#ffe88a', '#ffc8d0', '#c8ecff', '#e8c890']), r() < 0.7 ? 1 : 0);
    for (let n = 0; n < 26; n++) papel(r() * w, 14 + r() * (h - 28), 24 + r() * 8, 18 + r() * 8, r() * TAU, r.pick(['#e8b060', '#6aa8e8', '#e87a70', '#ffffff', '#fffae6']), n < 10 ? 2 : 3);
    return b;
  });
  F3.montaBola = () => { get('bolaT'); if (F3._bola) return; F3._bola = true; const L = [-0.42, -0.62, 0.66], l = Math.hypot(...L); for (let y = 0; y < BN; y++) for (let x = 0; x < BN; x++) { const nx = (x + 0.5 - BR) / BR, ny = (y + 0.5 - BR) / BR, d = nx * nx + ny * ny, q = y * BN + x; if (d >= 1) { bLuz[q] = 255; continue; } const nz = Math.sqrt(1 - d); bLat[q] = U.clamp((Math.asin(nx) / Math.PI + 0.5) * 128, 0, 127); bLon[q] = ((Math.atan2(ny, nz) / TAU) * 256) & 255; const t = U.clamp01((nx * L[0] + ny * L[1] + nz * L[2]) / l * 0.62 + 0.42) - (d > 0.9 ? (d - 0.9) * 2.4 : 0); bLuz[q] = U.clamp(t * 128, 0, 127); } };
  // giro em 1/256 de volta
  F3.bola = (g, cx, cy, r, giro) => {
    const T = get('bolaT').px, k = BR / r, x0 = Math.max(0, Math.ceil(cx - r)), x1 = Math.min(W, Math.ceil(cx + r)), y0 = Math.max(0, Math.ceil(cy - r)), y1 = Math.min(H, Math.ceil(cy + r)), gi = Math.floor(giro) & 255, mix = g.mixPx, B4 = D.B4;
    for (let y = y0; y < y1; y++) { const v = Math.min(BN - 1, ((y + 0.5 - cy) * k + BR) | 0) * BN; for (let x = x0, u = (x0 + 0.5 - cx) * k + BR; x < x1; x++, u += k) { const q = v + Math.min(BN - 1, u | 0), l = bLuz[q]; if (l === 255) continue; const c = T[(bLat[q] << 8) + ((bLon[q] - gi) & 255)], n = (l + B4[((y & 3) << 2) + (x & 3)]) >> 4; fb[y * W + x] = n >= 7 ? c : mix(c, 0xff48203a, (7 - n) * 30); } }
  };
  // ponto preso na bola: lat (-1..1 no eixo do giro), fi (radianos) → posição no disco
  F3.naBola = (lat, fi) => { const q = Math.sqrt(1 - lat * lat); return { x: lat, y: S(fi) * q, z: CO(fi) * q }; };
  def('pontas', () => [0, 1, 2, 3].map(i => KA.photo(m => { m.push().rx(-20 + i * 12).ry(-30 + i * 22).rz(20 - i * 16); m.part(); m.box(0, 0, 0, 26, 20, 0.8, [M.papel, M.papelE, M.papel, mat(['#a88c3a', '#e0c050', '#ffe88a', '#fff6c8'], { dither: 0.3 })][i], { paint: (x, y, z) => (Math.abs(x) < 10 && U.mod(y, 4.4) < 1.3 && Math.abs(y) < 7 ? M.aco2 : null) }); m.pop(); }, { w: 36, h: 32, ox: 18, oy: 16, pitch: 0, ss: 1, outlineK: 0.8 })));

  /* =======================================================
     8. A IMPRESSORA MULTIFUNCIONAL 9000
     ======================================================= */
  const IMP = mat(['#5a5a7c', '#8e90ae', '#c4c8da', '#eceff6', '#ffffff'], { dither: 0.5, gloss: 0.18, shine: 14 }), IMP2 = mat(['#2a3050', '#445078', '#6a7ca4', '#9cb0d0', '#d4e2f4'], { dither: 0.45, gloss: 0.2 }), VERDE = mat(['#28e878', '#b0ffc8', '#ffffff'], { flat: true, amb: 0.4, noLine: true });
  const impM = F3.impM = (m, o) => {
    const bo = o.boca || 0, ta = o.tampa || 0;
    // gavetas de baixo
    m.part(); rbox(m, 0, 13, 0, 124, 22, 74, 5, IMP2); for (const y of [8, 18]) { m.part(); m.box(0, y, 37.4, 104, 7, 1.4, IMP); m.box(0, y, 38.6, 26, 2.6, 1.2, M.preto); }
    // corpo com a boca
    m.part(); rbox(m, 0, 44, 0, 132, 40, 80, 7, IMP);
    m.part(); m.box(0, 42 - bo * 6, 40.6, 100, 12 + bo * 26, 1.6, M.preto); m.box(0, 38 - bo * 12, 41.6, 84, 5 + bo * 7, 1, M.boca);
    const top = 48 + bo * 7, low = 36 - bo * 19; for (let k = 0; k < 9; k++) { const x = -44 + k * 11; m.part(); m.tri([x - 5.4, top, 42.6], [x + 5.4, top, 42.6], [x, top - 9 - (k % 2) * 2, 44], M.olho, { two: true }); if (bo > 0.2) m.tri([x - 5, low, 42.6], [x + 5, low, 42.6], [x, low + 8, 44], M.olho, { two: true }); }
    // bandejas laterais (as "orelhas")
    for (const s of [-1, 1]) { m.part(); m.push().tr(s * 68, 44, -4).rz(-s * (24 + (o.asa || 0))); m.box(s * 16, 0, 0, 34, 3.4, 52, IMP2); m.box(s * 17, 3, 0, 26, 2.4, 42, M.papel); m.pop(); }
    // vidro do scanner aceso
    m.part(); rbox(m, 0, 76, -2, 136, 24, 82, 6, IMP); m.part(); m.box(0, 88.8, -4, 110, 1.4, 60, ta > 0.1 ? VERDE : M.preto);
    // tampa
    m.push().tr(0, 89, -40).rx(-ta * 68); m.part(); rbox(m, 0, 6, 40, 132, 11, 80, 4, IMP2); m.part(); m.box(0, 12.2, 40, 70, 1.4, 30, IMP); if (ta > 0.1) { m.part(); m.box(0, -0.2, 40, 112, 1.2, 62, M.branco); } m.pop();
    // olhos no visor
    m.part(); m.box(-14, 77, 39.6, 92, 17, 1.8, M.preto); const L1 = o.dor ? M.olho : M.led; for (const s of [-1, 1]) { const x = -14 + s * 24; m.part(); if (o.dor) { for (const q of [-1, 1]) m.limb(x - 7, 77 + q * 5, 41, x + 7, 77 - q * 5, 41, 1.8, 1.8, L1, { id: m.pid }); } else { m.limb(x - s * 11, 75, 41, x + s * 11, 81, 41, 3.4, 3.8, L1, { id: m.pid }); m.ball(x - s * 1, 76.6, 44, [2.4, 3, 1.4], M.risco); } }
    // painel de botões
    m.part(); m.box(50, 77, 39.8, 26, 17, 2, IMP2); [[43, 81, M.ledV], [50, 81, M.led], [57, 81, M.amar], [43, 74, M.azul], [50, 74, M.azul], [57, 74, M.azul]].forEach(([x, y, q]) => { m.part(); m.ball(x, y, 41, [2.4, 2.2, 1.4], q); });
  };
  const impO = o => Object.assign({ w: 216, h: 196, ox: 108, oy: 150, pitch: 10, ss: 1, outlineK: 0.88 }, o);
  // uma foto por tarefa da pré-carga (cada uma é grande)
  // na parte de dentro da tampa, o recado que entrega o ponto fraco
  const recado = b => { b.text('NÃO BATA', 108, 46, '#8a0418', { align: 'center', scale: 2 }); b.text('AQUI', 108, 67, '#8a0418', { align: 'center', scale: 2 }); };
  const IP = { impA: [{}], impB: [{ boca: 1, asa: 8 }], impC: [{ tampa: 1, asa: -10 }, { h: 240, oy: 194, post: recado }], impD: [{ tampa: 0.55, dor: 1, asa: 20, boca: 0.5 }, { roll: 5, h: 216, oy: 170 }], impE: [{}, { yaw: -20 }], impF: [{}, { yaw: 20 }] }; for (const n in IP) def(n, () => KA.photo(m => impM(m, IP[n][0]), impO(IP[n][1])));
  def('imp', () => ({ normal: get('impA'), boca: get('impB'), tampa: get('impC'), dor: get('impD') }));
  // cópias do Kinhu: preto e branco reticulado, com margem de papel
  def('copia', () => [0, 2, 4, 6].map(i => { const b = F3.ator().get('foge', i / 8, 0).clone(), P5 = R('#24222e', '#5c5a70', '#a4a2b8', '#e4e2ee', '#ffffff'); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const c = b.px[y * b.w + x]; if (c) b.px[y * b.w + x] = C.of(D.pick(P5, ((c & 255) * 0.3 + ((c >> 8) & 255) * 0.55 + ((c >> 16) & 255) * 0.15) / 255 * 1.5 - 0.3 + (y % 7 === 0 ? 0.1 : 0), x, y, 0.7)); } b.outline('#ffffff'); b.outline('#ffffff'); b.outline(PAL.out); return b; }));
  def('impV', () => [get('impE'), get('impF')]);
  def('fogo', () => [0, 1, 2].map(k => { const b = new Bmp(24, 40, 12, 2), F = R('#c8480c', '#ff9a20', '#ffe060', '#ffffff'); b.rect(0, 0, 24, 40, (x, y) => { const w = (9 - y * 0.2) * (1 + 0.18 * S(y * 0.6 + k * 2.1)), d = Math.abs(x - 12 + S(y * 0.35 + k * 2) * y * 0.05) / Math.max(0.1, w); return d < 1 && y < 32 + k * 3 ? D.pick(F, 1 - d * 0.6 - y / 44, x, y) : 0; }); return b; }));
  def('tiroT', () => { const b = new Bmp(22, 26, 11, 13); b.ball(11, 14, 9, 10, R('#7a0c58', '#c81e88', '#ff5cb0', '#ffd0ea'), { amb: 0.3 }); b.outline(PAL.out); return b; });
  // folha gigante (papel contínuo) e raio do scanner: texturas para F3.paredao
  def('lencol', () => { const b = new Bmp(256, 64); b.rect(0, 0, 256, 64, (x, y) => { const e = Math.min(x, 255 - x); if (e < 14) return (y & 15) > 5 && (y & 15) < 11 && e > 4 && e < 10 ? 0 : C.of(e > 12 ? '#b8b4cc' : '#ffffff'); return D.pick(R('#b8d8c8', '#d8ecdf', '#ffffff'), (y >> 3) & 1 ? 0.3 : 1, x, y, 0.2); }); const t = KA.big('BAIXAR ARQUIVO', { h: 24, th: 0.24, fill: ['#ff6a50', '#cc2c34'], line: null, top: null, gap: 0.2 }); b.paste(t.scale(Math.min(1, 220 / t.w), 1), 18, 16); return b; });
  // a mesma folha rente ao chão (24 de altura): letra desenhada no tamanho certo, sem esmagar
  def('lencolB', () => { const b = new Bmp(256, 32); b.rect(0, 0, 256, 32, (x, y) => { const e = Math.min(x, 255 - x); if (e < 14) return (y & 15) > 5 && (y & 15) < 11 && e > 4 && e < 10 ? 0 : C.of(e > 12 ? '#b8b4cc' : '#ffffff'); return y < 2 ? C.of('#ffffff') : D.pick(R('#b8d8c8', '#d8ecdf', '#ffffff'), (y >> 3) & 1 ? 0.3 : 1, x, y, 0.2); }); b.text('PULE A FILA', 128, 9, '#cc2c34', { align: 'center', scale: 2 }); return b; });
  vid('luzScan', 64, 128, (x, y) => { const k = y / 128; return KA.D.on(x, y, 0.12 + k * 0.5) ? VID(0.16 + 0.3 * k, '#5cffa0') : VID(0.05 + 0.12 * k, '#28e060'); });
  vid('raio', 64, 32, (x, y) => { const d = Math.abs(y - 15.5) / 15.5; return d < 0.24 ? C.of('#ffffff') : d < 0.5 ? VID(0.9, '#8affb0') : VID(0.55 * (1 - d) + 0.12, '#28e060'); });

  /* =======================================================
     9. O RELÓGIO DE PONTO GIGANTE
     ======================================================= */
  const pontoM = (m, o = {}) => {
    m.part(); rbox(m, 0, 8, 0, 96, 16, 50, 4, M.aco2); m.part(); rbox(m, 0, 72, -2, 84, 118, 42, 7, M.verm); m.part(); rbox(m, 0, 134, -2, 94, 12, 50, 4, M.ouro);
    m.part(); m.cyl(0, 96, 19.6, 33, 4, 'z', M.ouro, M.ouro, { seg: 28 }); m.part(); m.cyl(0, 96, 21.4, 28, 3, 'z', M.papelE, M.papelE, { seg: 28, capPaint: (x, y) => { const a = Math.atan2(x, y - 96), r = Math.hypot(x, y - 96), k = Math.abs(U.mod(a / (TAU / 12) + 0.5, 1) - 0.5); return r > 20 && r < 25 && k < 0.13 ? M.risco : null; } });
    const p = (a, l, r, q) => { m.part(); m.limb(0, 96, 24.6, S(a) * l, 96 + CO(a) * l, 24.6, r, r * 0.7, q, { id: m.pid }); }; p((9 + 59 / 60) / 12 * TAU, 14, 2, M.risco); p(59 / 60 * TAU, 21, 1.6, M.risco); p(59 / 60 * TAU, 23, 0.9, M.led); m.part(); m.ball(0, 96, 25, 2.6, M.ouro);
    m.part(); m.box(0, 46, 19.4, 56, 16, 2, M.preto); m.part(); m.box(0, 46, 20.8, 44, 4.4, 1, o.ok ? M.ledV : M.led); m.part(); m.box(0, 28, 19.6, 60, 9, 1.6, M.amar, { paint: x => (U.mod(x, 9) < 4.5 ? M.risco : null) }); m.part(); m.ball(-34, 142, 0, [6, 5, 6], o.ok ? M.ledV : M.led); m.part(); m.ball(34, 142, 0, [6, 5, 6], o.ok ? M.ledV : M.led);
  };
  def('relogio', () => { const base = KA.photo(m => pontoM(m, {}), { w: 116, h: 164, ox: 58, oy: 152, pitch: 6, ss: 1, outlineK: 0.88 }); return [0, 1].map(ok => { const b = base.clone(); b.rect(28, 92, 60, 13, PAL.out); b.rect(29, 93, 58, 11, ok ? '#0c4a26' : '#4a0c14'); b.text(ok ? 'BATIDO!' : '09:59', 58, 95, ok ? '#80ffa8' : '#ff8a70', { align: 'center', shadow: null }); for (const x of [24, 92]) { b.ellipse(x, 10, 7, 6, PAL.out); b.ball(x, 10, 6, 5, ok ? R('#0c5a2a', '#20b050', '#70f090', '#e0ffe0') : R('#5a0c14', '#c02030', '#ff6050', '#ffd0b0'), { amb: 0.3 }); } return b; }); });

  /* =======================================================
     10. FIGURINHAS DO ÁLBUM (56 x 64)
     ======================================================= */
  const figura = (i, cores, fn) => KA.art.def('fig:2:' + i, () => { const b = new Bmp(56, 64); b.gradV(0, 0, 56, 64, cores, { steps: 10 }); const c = C.light(cores[1], 0.35); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + 0.13, a2 = a + 0.26; b.poly([[28, 32], [28 + CO(a) * 60, 32 + S(a) * 60], [28 + CO(a2) * 60, 32 + S(a2) * 60]], (x, y) => (D.on(x, y, 0.5) ? c : 0)); } fn(b); return b; });
  figura(0, ['#ffd8a0', '#e07048', '#7a1c38'], b => {
    b.rect(3, 4, 50, 48, PAL.out); pinta(b, 4, 5, 48, 46, CR.ouro, (x, y) => (x + y < 24 ? 0.95 : x > 44 || y > 42 ? 0.25 : 0.65)); const p = KA.portrait('catraca', 'bravo', 0); b.rect(8, 9, 40, 38, '#3a0c1c'); for (let y = 0; y < 38; y++) for (let x = 0; x < 40; x++) { const c = p.px[(y + 4) * p.w + x + ((p.w - 40) >> 1)]; if (c) b.px[(9 + y) * 56 + 8 + x] = c; }
    b.poly([[8, 9], [22, 9], [8, 30]], (x, y) => (D.on(x, y, 0.3) ? C.of('#ffffff') : 0)); b.rect(6, 48, 44, 13, PAL.out); chanfro(b, 7, 49, 42, 11, CR.verm, 0.55, { e: 1 }); b.text('DO MÊS', 28, 51, '#ffe8a0', { align: 'center' });
  });
  figura(1, ['#8a5a3a', '#5a3428', '#24141c'], b => {
    F3.montaBola(); const T = get('bolaT').px, r = 25; for (let y = 0; y < 50; y++) for (let x = 0; x < 50; x++) { const q = Math.min(BN - 1, ((y + 0.5) * BR / r) | 0) * BN + Math.min(BN - 1, ((x + 0.5) * BR / r) | 0), l = bLuz[q]; if (l === 255) continue; const n = (l + D.B4[((y & 3) << 2) + (x & 3)]) >> 4, c = T[(bLat[q] << 8) + ((bLon[q] + 60) & 255)]; b.px[(1 + y) * 56 + 3 + x] = n >= 7 ? c : C.mix(c, '#3a2048', ((7 - n) * 30) / 256); }
    const L = get('pontas'); [[8, 10, 0], [46, 12, 1], [6, 34, 2], [50, 36, 3], [28, 4, 1]].forEach(([x, y, i]) => b.paste(L[i].scale(0.5, 0.5), x - 9, y - 8)); const k = KA.human.sprite(LOOK, AN.foge.fn(0.2), { w: 56, h: 60, s: 0.98, oy: 54, yaw: 0, pitch: 10 }); b.paste(k, 0, 9);
  });
  figura(2, ['#c8f0ff', '#6ab0f0', '#2a5ab0'], b => {
    const k = KA.photo(m => { const G2 = mat(['#2e3448', '#54607c', '#8896b0', '#c0cce0', '#eef4ff'], { dither: 0.4 }), V = mat(['#1c5a50', '#38a07a', '#8ae0a8'], { dither: 0.4 }); m.part(); const id = m.pid; m.ball(0, 20, 0, [13, 15, 13], G2, { id }); m.limb(0, 30, 2, 0, 42, 3, 8, 6.4, V, { id }); m.ball(0, 46, 4, [8.6, 8, 8.4], G2, { id }); for (const s of [-1, 1]) { m.ball(s * 4.6, 48, 9.6, [2.8, 3.2, 1.8], M.olho); m.ball(s * 4.4, 47.6, 11.2, [1.4, 1.8, 0.8], M.risco); m.part(); m.limb(s * 13, 26, -1, s * 17, 9, -3, 4.4, 2.4, G2); m.part(); m.limb(s * 5, 7, 2, s * 6, 1, 4, 1.4, 1.4, M.laranja); } m.part(); m.limb(0, 43.4, 11, 0, 41.4, 17, 2.6, 0.9, M.laranja); m.part(); m.ball(0, 33.4, 11, [2.6, 2, 1.6], M.verm); m.limb(0, 32, 11.6, 0, 19, 14.4, 1.8, 3.2, M.verm, { id: m.pid }); m.part(); m.box(-7.4, 24, 12.4, 7, 9, 1, M.branco, { paint: (x, y) => (y > 1 ? M.azul : Math.abs(y + 2) < 0.7 ? M.risco : null) }); }, { w: 56, h: 64, ox: 28, oy: 60, pitch: 8, s: 1.02 }); b.paste(k, 0, 0);
  });
  KA.phases[2].figs = [{ nome: 'CHEFE DO MÊS', desc: 'Único candidato. Quase perdeu para o vaso.' }, { nome: 'BOLA DE PAPELADA', desc: 'Três anos de relatórios em uma só peça.' }, { nome: 'POMBO ESTAGIÁRIO', desc: 'Bate as asas, mas nunca bateu o ponto.' }];

  /* ---------- montagem dos temas ---------- */
  const TX = (n, o) => { const k = n + (o && o.vidro ? '#v' : ''); let t = texs.get(k); if (!t) { t = (o && o.vidro ? F3.texVidro : F3.tex)(get(n), o); texs.set(k, t); } return t; }, texs = new Map();
  F3.TX = TX;
  F3.temas = {};
  // cada tema é uma lista de faces (piso/teto = h, parede = v), desenhadas nesta ordem em cada anel
  const fh = (tex, a, b, y, o = {}) => Object.assign({ a, b, y, tex, u0: 0, u1: tex.w }, o), nomesT = (nomes, vidro) => nomes.map(n => TX(n, { parede: true, vidro })), fv = (nomes, x, y0, y1, o = {}) => Object.assign({ v: true, x, y0, y1, tex: nomesT(nomes, o.vidro) }, o), par2 = (nomes, x, y1, o) => [fv(nomes, -x, 0, y1, o), fv(nomes, x, 0, y1, o)];
  const portico = (n, w, esp, vh, viga) => ({ w, esp, vh, pilar: TX(n, { parede: true }), lado: TX(n + 'l', { parede: true }), viga: viga && TX(viga, { parede: true }) });
  const MT = {
    recep: () => ({ hw: 128, alt: 160, mods: 6, piso: 128, fechado: true, ceu: true, nev: F3.neblina('#e4f0c8', 500, 2700, 0.94), faces: [fh(TX('t1'), -128, 128, 160), fh(TX('p1'), -128, 128, 0), ...par2(['m1a', 'm1b', 'm1c', 'm1d', 'm1e', 'm1f'], 128, 160)], portais: [portico('pil1', 14, 12, 18, 'vig1')] }),
    esc: () => { const e = ['m2a', 'm2b', 'm2c', 'm2a', 'm2d'], b = ['b2a', 'b2b', 'b2c', 'b2d']; return { hw: 352, alt: 192, mods: 20, piso: 128, fechado: true, ceu: true, nev: F3.neblina('#dcd8f0', 600, 2700, 0.94), faces: [fh(TX('t2'), -352, 352, 192, { u0: 0, u1: 768 }), ...par2(e, 352, 192), fh(TX('p2b'), -352, -128, 0), fh(TX('p2b'), 128, 352, 0), { meio: true }, fh(TX('topo2'), -135, -128, 62), fh(TX('topo2'), 128, 135, 62), ...par2(b, 128, 62), fh(TX('p2'), -128, 128, 0)], portais: [Object.assign(portico('pil2', 16, 14, 0), { hw: 144 })] }; },
    jogos: () => ({ hw: 128, alt: 160, mods: 3, piso: 128, fechado: true, nev: F3.neblina('#2a1250', 400, 2200, 0.9), faces: [fh(TX('t7'), -128, 128, 160), fh(TX('p7'), -128, 128, 0), ...par2(['m7a', 'm7b', 'm7c'], 128, 160)] }),
    arq: () => ({ hw: 128, alt: 230, mods: 5, piso: 128, fechado: true, nev: F3.neblina('#3a2220', 420, 2200, 0.92), faces: [fh(TX('t3'), -128, 128, 230), fh(TX('p3'), -128, 128, 0), ...par2(['m3a', 'm3b', 'm3c', 'm3d', 'm3e'], 128, 230)], portais: [portico('pil3', 10, 10, 14, 'vig3')] }),
    ponte: () => ({ hw: 128, alt: 172, mods: 5, piso: 108, ceu: true, nev: F3.neblina('#d4ecff', 1000, 2900, 0.8), borda: TX('b4', { parede: true }), faces: [...par2(['m4a', 'm4a', 'm4b', 'm4a', 'm4c'], 128, 172, { vidro: true }), fh(TX('p4', { vidro: true }), -108, 108, 0, { vao: true }), fh(TX('v4'), -128, -108, 0), fh(TX('v4'), 108, 128, 0)], portais: [portico('pil4', 9, 10, 14, 'vig4')] }),
    graf: () => { const a = ['m5a', 'm5b', 'm5a', 'm5c', 'm5d'], b = ['m5a2', 'm5b', 'm5a2', 'm5c', 'm5d']; return { hw: 160, alt: 200, mods: 5, piso: 160, fechado: true, nev: F3.neblina('#241c58', 500, 2600, 0.9), faces: [fh(TX('t5'), -160, 160, 200), fh(TX('p5'), -160, 160, 0), ...[-160, 160].map(x => fv(a, x, 0, 200, { pisca: nomesT(b) }))], portais: [portico('pil5', 10, 10, 0)] }; },
    fim: () => ({ hw: 144, alt: 192, mods: 4, piso: 144, fechado: true, nev: F3.neblina('#f0c890', 700, 2900, 0.9), faces: [fh(TX('t6'), -144, 144, 192), fh(TX('p6'), -144, 144, 0), ...par2(['m6a', 'm6b', 'm6c', 'm6d'], 144, 192)], portais: [portico('pil6', 14, 14, 20, 'vig6')] }),
  };
  F3.tema = n => F3.temas[n] || (F3.temas[n] = Object.assign(MT[n](), { nome: n }));
  F3.montaTemas = () => { for (const n in MT) F3.tema(n); return F3.temas; };
})(typeof window !== 'undefined' ? window : globalThis);
