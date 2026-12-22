'use strict';
/* =========================================================
   FASE 7 — A TORRE DA DIRETORIA (arte e renderizador)

   1. KA.torre: a TORRE CILÍNDRICA em 3D de verdade. Cada coluna
      da tela é um raio que acerta o cilindro (ângulo = arcsen);
      daí saem a janela que "deita" na borda, a parede que some
      na curva e as plataformas com frente, topo, lado e fundo.
   2. Céu, cidade e nuvens que mudam com a altura.
   3. Texturas dos cinco trechos, plataformas, bichos e chefe.

   Coordenadas: x "desenrolado" (0..P dá uma volta), y do mundo
   crescendo para BAIXO (subir = y negativo). Na linha em que o
   Kinhu anda (raio RH) 1 unidade = 1 pixel.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, Bmp = KA.Bmp, PAL = KA.PAL, mat = KA.mat, g = KA.gfx, W = KA.W, H = KA.H, TAU = U.TAU, B4 = D.B4;
  const fb = g.fb, sin = Math.sin, cos = Math.cos, asin = Math.asin, abs = Math.abs, floor = Math.floor, max = Math.max, min = Math.min, PI = Math.PI;

  /* =========================================================
     1. GEOMETRIA DO CILINDRO
     ========================================================= */
  const P = 1024, RH = P / TAU;            // perímetro da caminhada e raio onde o Kinhu pisa (~163)
  const R = 148, RO = 184, RI = 134;       // parede, beirada das plataformas, fundo das janelas (dá profundidade às salas)
  const DC = 520, F = DC - RH, EYE = 60, CX = W / 2; // distância da câmera, foco, altura do olho na tela, centro
  const TW = 896, TWI = 784;               // texels por volta na parede e no interior (1:1 no centro da tela)
  const KV = F / (DC - R), KVI = F / (DC - RI);      // idem na vertical
  const ZT = (R * R) / DC;                 // profundidade em que a parede vira silhueta: menos que isso está "atrás"
  const NL = 512, LK = NL / TAU;           // tabela de luz por ângulo

  // cada coluna da tela: em que ângulo o raio encosta no cilindro de raio r (perto e longe) e com que escala
  const tabs = new Map();
  function tab(r) {
    r = Math.round(r * 2) / 2; let t = tabs.get(r); if (t) return t; // de meio em meio: as letras usam muitos raios e a memória não pode crescer
    t = { r, n: new Float32Array(W), sn: new Float32Array(W), f: new Float32Array(W), sf: new Float32Array(W), x0: W, x1: -1 };
    for (let x = 0; x < W; x++) {
      const X = x + 0.5 - CX, ph = Math.atan(X / F), p = (DC * sin(ph)) / r; if (abs(p) >= 1) continue;
      const a = asin(p); t.n[x] = a - ph; t.sn[x] = F / (DC - r * cos(t.n[x])); t.f[x] = (X > 0 ? PI : -PI) - ph - a; t.sf[x] = F / (DC - r * cos(t.f[x]));
      if (x < t.x0) t.x0 = x; if (x > t.x1) t.x1 = x;
    }
    tabs.set(r, t); return t;
  }
  const PH = new Float32Array(W), SP = new Float32Array(W), CP = new Float32Array(W); // ângulo do raio de cada coluna
  for (let x = 0; x < W; x++) { PH[x] = Math.atan((x + 0.5 - CX) / F); SP[x] = sin(PH[x]); CP[x] = cos(PH[x]); }
  const tR = tab(R), tI = tab(RI);

  // luz por ângulo relativo à câmera (256 = cor original). Preenchida a cada quadro por T.begin
  const LR = new Int32Array(NL), LG = new Int32Array(NL), LB = new Int32Array(NL), GL = new Int32Array(NL);
  const kR = new Int32Array(W * 4), kG = new Int32Array(W * 4), kB = new Int32Array(W * 4);  // parede: já com pontilhado por linha
  const li = th => (floor((th + PI) * LK) + NL * 4) & (NL - 1);
  const sh = (c, r, gg, b) => { r = ((c & 255) * r) >> 8; gg = (((c >>> 8) & 255) * gg) >> 8; b = (((c >>> 16) & 255) * b) >> 8; return 0xff000000 | ((b > 255 ? 255 : b) << 16) | ((gg > 255 ? 255 : gg) << 8) | (r > 255 ? 255 : r); };

  // faixa vertical de uma coluna de textura, com luz. Alfa parcial na textura = vidro/transparência
  function vspan(x, ya, yb, px, tw, th, u, v0, v1, r, gg, b) {
    const y0 = ya < 0 ? 0 : Math.ceil(ya - 0.5), y1 = yb > H ? H : Math.ceil(yb - 0.5); if (y0 >= y1) return;
    const dv = (v1 - v0) / (yb - ya); let v = v0 + (y0 + 0.5 - ya) * dv, di = y0 * W + x; u = u < 0 ? 0 : u >= tw ? tw - 1 : u | 0;
    for (let y = y0; y < y1; y++, di += W, v += dv) {
      const c = px[(v < 0 ? 0 : v >= th ? th - 1 : v | 0) * tw + u]; if (!c) continue;
      const q = sh(c, r, gg, b), a = c >>> 24; fb[di] = a === 255 ? q : g.mixPx(fb[di], q, a);
    }
  }
  function cspan(x, ya, yb, c, r, gg, b) { // idem, cor única
    const y0 = ya < 0 ? 0 : Math.ceil(ya - 0.5), y1 = yb > H ? H : Math.ceil(yb - 0.5); if (y0 >= y1) return;
    c = sh(c, r, gg, b); for (let y = y0, di = y0 * W + x; y < y1; y++, di += W) fb[di] = c;
  }

  // Na curva a tela pula colunas da textura, e uma haste de letra sumia inteira. T.meio guarda cada coluna
  // misturada com a vizinha; ela só entra nas colunas da tela em que haveria pulo (o resto continua nítido).
  const mistura = (a, c) => (a >>> 24 === 255 && c >>> 24 === 255 ? (0xff000000 | ((((a & 0xfe00fe) >>> 1) + ((c & 0xfe00fe) >>> 1)) & 0xff00ff) | ((((a & 0xfe00) >>> 1) + ((c & 0xfe00) >>> 1)) & 0xff00)) >>> 0 : a);
  const meio = b => { if (b._meio) return b._meio; const n = new Bmp(b.w, b.h), w = b.w; for (let y = 0; y < b.h; y++) { const r = y * w; for (let x = 0; x < w; x++) n.px[r + x] = mistura(b.px[r + x], b.px[r + (x + 1 === w ? 0 : x + 1)]); } return (b._meio = n); };

  const T = KA.torre = {
    P, RH, R, RO, RI, DC, F, EYE, CX, TW, TWI, KV, KVI, ZT, tab, li, sh, LR, LG, LB,
    cx: 0, cy: 0, ew: 0,                    // câmera: x desenrolado no centro, y do mundo no topo da tela, y do mundo na altura do olho
    haze: 0xffc0a890, back: 0.4,            // cor da distância e quanto escurece o que passa por trás
    // começa o quadro. L = { amb:[r,g,b], sun:[r,g,b], ang (sol relativo à câmera), fill, glint }
    begin(cx, cy, L) {
      T.cx = cx; T.cy = cy; T.ew = cy + EYE; const a = L.amb, s = L.sun;
      for (let i = 0; i < NL; i++) {
        const th = (i + 0.5) / LK - PI, d = max(0, cos(th - L.ang)), f = L.fill * max(-0.35, cos(th)), rim = L.rim ? L.rim * Math.pow(abs(sin(th)), 7) : 0;
        LR[i] = min(420, (a[0] + s[0] * d + f + rim * s[0]) * 256); LG[i] = min(420, (a[1] + s[1] * d + f + rim * s[1]) * 256); LB[i] = min(420, (a[2] + s[2] * d + f + rim * s[2]) * 256);
        const q = U.angDiff(L.ang * 0.5, th); GL[i] = (L.glint || 0) * Math.exp(-(q * q) / 0.016) * 256; // reflexo do sol que corre pelas vidraças
      }
      for (let x = tR.x0; x <= tR.x1; x++) { const i = li(tR.n[x]); for (let j = 0; j < 4; j++) { const t = B4[j * 4 + (x & 3)], q = x * 4 + j; kR[q] = ((LR[i] + t) >> 4) << 4; kG[q] = ((LG[i] + t) >> 4) << 4; kB[q] = ((LB[i] + t) >> 4) << 4; } }
    },
    // ângulo do ponto x em relação à câmera (-pi..pi)
    ang(x) { let d = U.mod(x - T.cx, P); if (d > P / 2) d -= P; return d / RH; },
    // ponto do mundo (x desenrolado, y, raio) → tela. back = atrás da torre; hid = escondido por ela
    proj(x, y, r = RH) { const th = T.ang(x), z = r * cos(th), s = F / (DC - z), X = r * sin(th) * s; return { x: CX + X, y: EYE + (y - T.ew) * s, s, th, z, back: z < ZT, hid: z < ZT && abs(X) < tR.x1 - CX - 2 }; },

    /* ---------- parede ----------
       trechos = [{ y0, y1 (topo e base no mundo), out: textura de fora (pixel 0 = buraco; alfa parcial = vidro), inn: interior, glow: 0..1 (luz das salas) }] */
    wall(secs, o = {}) {
      const base = o.base === undefined ? 1e9 : o.base, ew = T.ew, rot = T.cx / P; let gr = o.glintC || 0xffa0e0ff; const g0 = gr & 255, g1 = (gr >>> 8) & 255, g2 = (gr >>> 16) & 255;
      for (let x = tR.x0; x <= tR.x1; x++) {
        const s = tR.sn[x], is = 1 / s, th = tR.n[x], uf = U.mod(rot + th / TAU, 1), si = tI.sn[x] || s, isi = 1 / si, ui = U.mod(rot + (tI.sn[x] ? tI.n[x] : th * 1.1) / TAU, 1);
        const at = abs(th), mip = at > 1.06 ? 2 : at > 0.74 ? 1 : 0, pula = !mip && x < tR.x1 && floor((rot + tR.n[x + 1] / TAU) * TW) - floor((rot + th / TAU) * TW) > 1, gl = GL[li(th)], kx = x * 4;
        for (const S of secs) {
          let ya = EYE + (S.y0 - ew) * s, yb = EYE + (min(S.y1, base) - ew) * s; if (yb <= 0 || ya >= H) continue;
          const y0 = ya < 0 ? 0 : Math.ceil(ya - 0.5), y1 = yb > H ? H : Math.ceil(yb - 0.5); if (y0 >= y1) continue;
          const t = pula ? S.out._meio : S.out.mips[mip], tw = t.w, thh = t.h, px = t.px, u = floor((uf * (TW / S.out.w) % 1) * tw), I = S.inn, dv = is * KV; let v = U.mod((y0 + 0.5 - ya) * dv + (S.v0 || 0), thh), di = y0 * W + x;
          if (!I) { for (let y = y0; y < y1; y++, di += W) { const c = px[(v | 0) * tw + u], q = kx + (y & 3); if (c) fb[di] = sh(c, kR[q], kG[q], kB[q]); v += dv; if (v >= thh) v -= thh; } continue; }
          const iw = I.w, ih = I.h, ip = I.px, u2 = floor((ui * (TWI / iw) % 1) * iw), dvi = isi * KVI, on = S.glow === undefined ? 1 : S.glow, ek = (150 + 130 * on) | 0; let vi = U.mod(((y0 + 0.5 - EYE) * isi + ew - S.y0) * KVI, ih);
          const ed = max(0.35, 1 - at * 0.5), ir = (kR[kx] * 0.62 * ed) | 0, ig = (kG[kx] * 0.62 * ed) | 0, ib = (kB[kx] * 0.7 * ed) | 0, ee = (ek * ed) | 0;
          for (let y = y0; y < y1; y++, di += W) {
            const c = px[(v | 0) * tw + u], a = c >>> 24;
            if (a === 255) { const q = kx + (y & 3); fb[di] = sh(c, kR[q], kG[q], kB[q]); }
            else {
              const e = ip[(vi | 0) * iw + u2]; let p = e >>> 24 === 254 ? sh(e, ee, ee, ee) : sh(e, ir, ig, ib);
              if (a) { const q = kx + (y & 3); p = g.mixPx(p, sh(c, kR[q], kG[q], kB[q]), a); if (gl > 8) { const k = (y + x) & 1 ? gl : (gl * 3) >> 2; let r = (p & 255) + ((g0 * k) >> 8), G = ((p >>> 8) & 255) + ((g1 * k) >> 8), b = ((p >>> 16) & 255) + ((g2 * k) >> 8); p = 0xff000000 | ((b > 255 ? 255 : b) << 16) | ((G > 255 ? 255 : G) << 8) | (r > 255 ? 255 : r); } }
              fb[di] = p;
            }
            v += dv; if (v >= thh) v -= thh; vi += dvi; if (vi >= ih) vi -= ih;
          }
        }
      }
    },
    // sombra que uma plataforma joga na parede (escurece com pontilhado). k 0..1
    shadow(x, w, y, h, k = 0.45, skew = 0) {
      const a0 = T.ang(x) - w / 2 / RH, a1 = a0 + w / RH; if (a1 < -1.3 || a0 > 1.3) return;
      for (let i = tR.x0; i <= tR.x1; i++) {
        const th = tR.n[i], s = tR.sn[i], yy = EYE + (y - T.ew) * s, hh = h * s; if (yy > H || yy + hh < 0 || (!skew && (th < a0 || th > a1))) continue;
        for (let j = max(0, floor(yy)); j < min(H, yy + hh); j++) { const t = (j - yy) / hh, q = th - skew * t; if (q < a0 || q > a1) continue; if ((1 - t) * 16 * k * 2 > B4[(j & 3) * 4 + (i & 3)]) { const di = j * W + i; fb[di] = g.mulPx(fb[di], 150); } }
      }
    },

    /* ---------- bloco que sai da parede (setor de anel) ----------
       o = { x (centro), w (largura; >= P = anel inteiro), y (topo), h (espessura), r0, r1,
             front, side, top, under: Bmp (esticados) | cor,  lit: 0..1 (brilha no escuro), part: 'costas' | 'frente' (só colunas atrás/na frente da parede) , fy, fh: a imagem da frente vai de y+fy até y+fy+fh } */
    slab(o) {
      const r0 = o.r0 === undefined ? R : o.r0, r1 = o.r1 === undefined ? RO : o.r1, t1 = tab(r1), t0 = tab(r0), full = o.w >= P, c = T.ang(o.x), hw = full ? PI + 0.02 : o.w / 2 / RH, ew = T.ew, yT = o.y - ew, yB = o.y + o.h - ew, lit = o.lit || 0;
      const fr = o.front, tp = o.top, sd = o.side, un = o.under, fy = o.fy === undefined ? 0 : o.fy, fh = o.fh === undefined ? o.h : o.fh, wu = 2 * hw, part = o.part, up = un && un.px;
      for (let x = t1.x0; x <= t1.x1; x++) {
        const hitW = tR.sn[x] > 0; if (part === 'costas' ? hitW : part === 'frente' ? !hitW : false) continue;
        const pos = x + 0.5 > CX, st = abs(t1.n[x]), h0 = t0.sn[x] > 0, en = h0 ? abs(t0.n[x]) : abs(t1.f[x]), ph = abs(PH[x]), Sp = DC * abs(SP[x]);
        for (let k = -1; k <= 1; k++) { // o bloco pode estar do outro lado do ângulo 180
          if (full && k) continue; const cc = (pos ? c : -c) + k * TAU, A0 = full ? -9 : cc - hw, A1 = full ? 9 : cc + hw, a = st > A0 ? st : A0, b = en < A1 ? en : A1; if (a >= b) continue;
          const front = a === st, rA = front ? r1 : min(r1, max(r0, Sp / sin(a + ph))), dA = DC - rA * cos(a), rB = b === en ? (h0 ? r0 : r1) : min(r1, max(r0, Sp / sin(b + ph))), dB = DC - rB * cos(b), sA = F / dA, sB = F / dB;
          const tA = EYE + yT * sA, tB = EYE + yT * sB, bA = EYE + yB * sA, bB = EYE + yB * sB; if (max(bA, bB, EYE + (yT + fy + fh) * sA) < 0 || min(tA, tB, EYE + (yT + fy) * sA) > H) continue;
          const th = pos ? a : -a, i = li(th), dk = a > PI / 2 ? T.back : 0, m = 1 - dk;
          // topo (só se o olho está acima dele)
          if (tB < tA - 0.05 && tp !== null) {
            const q = lit ? 256 : (((LR[i] + LG[i] + LB[i]) / 3) * 0.42 + 158) * m, qr = max(q, LR[i] * m * 0.9), qb = max(q, LB[i] * m * 0.9);
            if (tp && tp.px) {
              const y0 = max(0, Math.ceil(tB - 0.5)), y1 = min(H, Math.ceil(tA - 0.5)), X = (x + 0.5 - CX) / F;
              for (let y = y0; y < y1; y++) { const d = (yT * F) / (y + 0.5 - EYE), lx = X * d, lz = DC - d, rr = Math.sqrt(lx * lx + lz * lz), an = Math.atan2(lx, lz); let uu = full ? U.mod((an * RH + T.cx) / tp.w, 1) : (U.angDiff(c, an) + hw) / wu; uu = uu < 0 ? 0 : uu > 0.9999 ? 0.9999 : uu; const vv = (rr - r0) / (r1 - r0), e = tp.px[(vv < 0 ? 0 : vv > 0.999 ? tp.h - 1 : (vv * tp.h) | 0) * tp.w + ((uu * tp.w) | 0)]; if (e) fb[y * W + x] = sh(e, qr, q, qb); }
            } else if (tp) cspan(x, tB, tA, tp, qr, q, qb);
          }
          // fundo (olho abaixo)
          if (bB > bA + 0.05 && un !== null) { const q = lit ? 200 : 120 * m; if (up) { const uu = full ? U.mod((th * RH + T.cx) / un.w, 1) : (U.angDiff(c, th) + hw) / wu; vspan(x, bA, bB, un.px, un.w, un.h, uu * un.w, un.h, 0, q, q, q * 1.15); } else cspan(x, bA, bB, un || 0xff201828, q, q, q * 1.15); }
          // face da frente (curva) ou lateral (reta)
          if (front) {
            const kr = lit ? max(LR[i] * m, 256 * lit) : LR[i] * m, kg = lit ? max(LG[i] * m, 256 * lit) : LG[i] * m, kb = lit ? max(LB[i] * m, 256 * lit) : LB[i] * m;
            if (fr && fr.px) { const uu = full ? U.mod((th * RH + T.cx) / (fr.uw || fr.w), 1) : (U.angDiff(c, th) + hw) / wu; const uw = uu * fr.w, du = x < t1.x1 ? ((t1.n[x + 1] - t1.n[x]) * RH * fr.w) / (full ? fr.uw || fr.w : o.w) : 0; vspan(x, EYE + (yT + fy) * sA, EYE + (yT + fy + fh) * sA, floor(uw + du) - floor(uw) > 1 ? meio(fr).px : fr.px, fr.w, fr.h, uw, 0, fr.h, kr, kg, kb); } else if (fr) cspan(x, tA, bA, fr, kr, kg, kb);
          } else if (sd !== null) {
            const j = li(pos ? th - PI / 2 : th + PI / 2), q = lit ? 200 : 0, kr = max(q, LR[j] * m * 0.86), kg = max(q, LG[j] * m * 0.86), kb = max(q, LB[j] * m * 0.9);
            if (sd && sd.px) vspan(x, EYE + (yT + (o.sy || 0)) * sA, EYE + (yT + (o.sy || 0) + (o.shh || o.h)) * sA, sd.px, sd.w, sd.h, ((rA - r0) / (r1 - r0)) * sd.w, 0, sd.h, kr, kg, kb); else if (sd) cspan(x, tA, bA, sd, kr, kg, kb);
          }
        }
      }
    },
    /* ---------- imagem curva colada num cilindro de raio r (cartaz, janela, letra) ----------
       x = centro, y = topo no mundo, w,h = tamanho no mundo. o = { lit, k (escurece), alpha, add, mono, back: true (lado de trás) } */
    shell(b, x, y, w, h, r = R, o = {}) {
      const t = r === R ? tR : tab(r), c = T.ang(x), hw = w / 2 / RH, px = b.px, bw = b.w, bh = b.h, lit = o.lit || 0, K = o.k === undefined ? 1 : o.k, far = !!o.back, N = far ? t.f : t.n, SC = far ? t.sf : t.sn, al = o.alpha === undefined ? 256 : (o.alpha * 256) | 0, add = o.add, mono = o.mono ? C.of(o.mono) : 0;
      if (!far && abs(c) - hw > 1.75) return; let i0 = t.x0, i1 = t.x1;
      if (!far) { let a = i0, b = i1 + 1; while (a < b) { const m = (a + b) >> 1; if (N[m] < c - hw) a = m + 1; else b = m; } i0 = a; b = i1 + 1; while (a < b) { const m = (a + b) >> 1; if (N[m] < c + hw) a = m + 1; else b = m; } i1 = a - 1; } // só as colunas da figura
      for (let i = i0; i <= i1; i++) {
        if (r > R && far && tR.sn[i] > 0) continue; const d = U.angDiff(c, N[i]); if (d < -hw || d >= hw) continue; const s = SC[i], ya = EYE + (y - T.ew) * s, yb = ya + h * s; if (yb < 0 || ya > H) continue;
        const u = min(bw - 1, floor(((d + hw) / (2 * hw)) * bw)), pula = !mono && u + 1 < bw && i < i1 && floor(((d + N[i + 1] - N[i] + hw) / (2 * hw)) * bw) - u > 1, y0 = ya < 0 ? 0 : Math.ceil(ya - 0.5), y1 = yb > H ? H : Math.ceil(yb - 0.5), dv = bh / (yb - ya); let v = (y0 + 0.5 - ya) * dv, di = y0 * W + i; const q = li(N[i]), m = K * (far ? 1 - T.back : 1), kr = max(LR[q] * m, 256 * lit) | 0, kg = max(LG[q] * m, 256 * lit) | 0, kb = max(LB[q] * m, 256 * lit) | 0;
        for (let j = y0; j < y1; j++, di += W, v += dv) { const ie = (v >= bh ? bh - 1 : v | 0) * bw + u; let e = px[ie]; if (!e) continue; if (mono) e = mono; else if (pula) e = mistura(e, px[ie + 1]); const a = (e >>> 24 === 255 ? al : ((e >>> 24) * al) >> 8); e = sh(e, kr, kg, kb); fb[di] = add ? g.addPx(fb[di], e, a) : a >= 255 ? e : g.mixPx(fb[di], e, a); }
      }
    },
    /* ---------- sprite de pé na torre (bicho, item, molas) ----------
       b pode ser uma lista de quadros girados: [ângulo -75 ... 75] e escolhe pelo ângulo na torre */
    spr(b, x, y, r = RH, o = {}) {
      const p = o.p || T.proj(x, y, r); if (p.hid) return p; if (Array.isArray(b)) b = b[U.clamp(Math.round((p.th / 1.31 + 1) * 0.5 * (b.length - 1)), 0, b.length - 1)];
      const i = li(p.th), lum = (LR[i] + LG[i] + LB[i]) / 768, dk = o.lit ? 0 : U.clamp((1 - lum) * 0.75, 0, 0.5) + (p.back ? 0.22 : 0), s = p.s * (o.s || 1);
      if (dk < 0.05 && abs(s - 1) < 0.02 && !o.rot && !o.sx && !o.sy && !o.tint && o.alpha === undefined && !o.mono) { g.spr(b, p.x, p.y, o.flip); return p; }
      g.sprEx(b, p.x, p.y, { sx: s * (o.sx || 1), sy: s * (o.sy || 1), rot: o.rot || 0, flip: o.flip, alpha: o.alpha, blend: o.blend, mono: o.mono, tint: o.tint || (dk > 0.05 ? [p.back ? T.haze2 || 0xff402038 : 0xff301830, dk] : undefined) }); return p;
    },
  };
  // versões mais estreitas da textura para as bordas (tira o chiado onde a parede "deita")
  T.mips = b => { b.mips = [b]; meio(b); for (let k = 0; k < 2; k++) { const s = b.mips[k], n = new Bmp(s.w >> 1, s.h); for (let y = 0; y < n.h; y++) for (let x = 0; x < n.w; x++) { const i = y * s.w + x * 2, a = s.px[i], c = s.px[i + 1]; n.px[y * n.w + x] = a >>> 24 === 255 && c >>> 24 === 255 ? (0xff000000 | ((((a & 0xfe00fe) >>> 1) + ((c & 0xfe00fe) >>> 1)) & 0xff00ff) | ((((a & 0xfe00) >>> 1) + ((c & 0xfe00) >>> 1)) & 0xff00)) >>> 0 : a; } b.mips.push(n); } return b; };

  /* =========================================================
     2. CÉU, SOL, CIDADE EM MODE 7 E NUVENS
     k = 0 (base, tarde) ... 1 (topo, crepúsculo)
     ========================================================= */
  const hx = s => C.of(s);
  const KEYS = [ // k, céu (alto → horizonte), luz ambiente, sol, cidade, luzes acesas, altura do sol
    { k: 0.00, sky: ['#2a68cc', '#4f93e6', '#93c6f4', '#ffe9c0'], amb: [0.60, 0.65, 0.76], sun: [0.60, 0.50, 0.34], city: [1.00, 0.97, 0.90], on: 0.0, el: 66, cl: ['#8fa4d8', '#c8d8f6', '#ffffff', '#fff6da'] },
    { k: 0.22, sky: ['#2f58b8', '#6f93dc', '#e8cdb8', '#ffd98a'], amb: [0.60, 0.60, 0.72], sun: [0.68, 0.50, 0.28], city: [1.02, 0.86, 0.70], on: 0.1, el: 48, cl: ['#8a86c4', '#d8b8cc', '#ffe6c8', '#fff4cc'] },
    { k: 0.45, sky: ['#33348c', '#8a57ac', '#f0876c', '#ffbf5c'], amb: [0.58, 0.50, 0.66], sun: [0.74, 0.40, 0.22], city: [0.92, 0.60, 0.54], on: 0.45, el: 24, cl: ['#5c3f8c', '#b4588c', '#ff9a72', '#ffd890'] },
    { k: 0.70, sky: ['#1b1d5c', '#54378e', '#c4557f', '#ff9c62'], amb: [0.53, 0.46, 0.70], sun: [0.50, 0.24, 0.26], city: [0.56, 0.40, 0.58], on: 0.8, el: 2, cl: ['#3a2c74', '#7a4090', '#d8688a', '#ffb08a'] },
    { k: 1.00, sky: ['#0b0d32', '#221b5a', '#57307c', '#cc5f7c'], amb: [0.50, 0.47, 0.78], sun: [0.26, 0.13, 0.24], city: [0.32, 0.28, 0.50], on: 1.0, el: -22, cl: ['#231c58', '#4a2f78', '#8a4688', '#d8748c'] },
  ].map(o => Object.assign(o, { sky: o.sky.map(hx), cl: o.cl.map(hx) }));
  // mistura as paletas para a altura k
  T.mood = k => {
    k = U.clamp01(k); let i = 0; while (i < KEYS.length - 2 && k > KEYS[i + 1].k) i++; const a = KEYS[i], b = KEYS[i + 1], t = U.clamp01((k - a.k) / (b.k - a.k)), v = n => a[n].map((q, j) => q + (b[n][j] - q) * t), cc = n => a[n].map((q, j) => C.mix(q, b[n][j], t));
    return { k, sky: cc('sky'), cl: cc('cl'), amb: v('amb'), sun: v('sun'), city: v('city'), on: U.lerp(a.on, b.on, t), el: U.lerp(a.el, b.el, t), hor: Math.round(U.lerp(118, 160, U.smooth(k * 1.05))) };
  };
  /* ---------- texturas do fundo ---------- */
  // mapa da cidade visto de cima, 512x512, emendável. O alfa guarda a LUZ (0..255) que acende no crepúsculo
  const CT = 512, CS = 6;                  // lado da textura e unidades de mundo por texel
  const lum = (c, e) => ((c & 0xffffff) | (e << 24)) >>> 0;
  const cityTex = new Bmp(CT, CT);
  const CASA = ['#b8553c', '#c8703c', '#a84838', '#8a5a4a', '#d08a50', '#9a6a8a'].map(hx), LAJE = ['#a8a498', '#8e94a4', '#b8b0a0', '#78849a', '#c4bca8', '#9a8c94'].map(hx);
  const BLD = [];                          // prédios em 3D perto da torre: { x0, y0, x1, y1, h, t }
  function quadra(bx, by) {                // pinta uma quadra (64x64 texels) do mapa
    const b = cityTex, r = U.rng(bx * 131 + by * 977 + 5), X = bx * 64, Y = by * 64, big = (bx % 4 === 0 ? 12 : 8), bigY = (by % 4 === 0 ? 12 : 8), px = (x, y, c, e = 0) => { b.px[((Y + y) & 511) * CT + ((X + x) & 511)] = lum(C.of(c), e); }, box = (x, y, w, h, c, e) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, typeof c === 'function' ? c(i, j) : c, e); };
    const asf = [hx('#4c4c5e'), hx('#54546a')];
    box(0, 0, 64, 64, (i, j) => asf[(i * 7 + j * 3) & 1]);
    // calçada e miolo
    const x0 = big, y0 = bigY, w = 64 - big, h = 64 - bigY; box(x0, y0, w, h, '#a49c94');
    // faixas da rua e postes acesos
    for (let i = 0; i < 64; i += 6) { box(i, (bigY >> 1), 3, 1, big > 8 ? '#e8c860' : '#a8a8b4'); box((big >> 1), i, 1, 3, '#a8a8b4'); }
    for (let i = 4; i < 64; i += 15) { box(i, bigY - 1, 2, 2, '#e8d8a0', 255); box(big - 1, i, 2, 2, '#e8d8a0', 255); }
    const centro = (bx === 4 || bx === 3) && (by === 4 || by === 3), t = centro ? 'praca' : r.pick(['casas', 'casas', 'predios', 'predios', 'predios', 'parque', 'campo', 'patio']);
    if (t === 'casas') for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const qx = x0 + 2 + i * 13, qy = y0 + 2 + j * 13, c = r.pick(CASA); box(qx, qy, 12, 12, r.chance(0.5) ? '#5c9448' : '#7aa858'); const a = 6 + r.int(3), d = 6 + r.int(3); box(qx + 1, qy + 1, a, d, (u, v) => (v < d / 2 ? C.light(c, 0.18) : C.dark(c, 0.2))); if (r.chance(0.3)) box(qx + a + 1, qy + d, 3, 2, '#58c8e8'); if (r.chance(0.6)) { box(qx + 9, qy + 1 + r.int(8), 3, 3, '#2f6a3a'); } if (r.chance(0.5)) px(qx + 3, qy + d + 1, '#ffe49a', 220); }
    else if (t === 'predios' || t === 'praca') {
      if (t === 'praca') { box(x0, y0, w, h, (i, j) => ((i >> 2) + (j >> 2)) & 1 ? '#c0b4a4' : '#b0a494'); for (let q = 0; q < 26; q++) { const a = x0 + 2 + r.int(w - 6), d = y0 + 2 + r.int(h - 6); box(a, d, 4, 4, '#3a7a44'); box(a + 1, d, 2, 2, '#6cb058'); } }
      else for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const qx = x0 + 3 + i * 26, qy = y0 + 3 + j * 26, a = 17 + r.int(7), d = 17 + r.int(7), c = r.pick(LAJE); box(qx, qy, a, d, (u, v) => (u === 0 || v === 0 ? C.light(c, 0.35) : u === a - 1 || v === d - 1 ? C.dark(c, 0.35) : c)); for (let q = 0; q < 3; q++) box(qx + 3 + r.int(a - 8), qy + 3 + r.int(d - 8), 3, 2, '#d8d8e0'); if (r.chance(0.5)) box(qx + 2 + r.int(6), qy + 2 + r.int(6), 5, 5, r.pick(['#4878b8', '#b84848', '#58a068'])); for (let q = 0; q < 5; q++) px(qx + r.int(a), qy + r.int(d), '#ffd890', 200);
        const wx = (X + qx) * CS, wy = (Y + qy) * CS, dx = wx + a * CS / 2 - CT * CS / 2, dy = wy + d * CS / 2 - CT * CS / 2, ds = Math.hypot(dx, dy); if (ds > 330 && ds < 1750) BLD.push({ x0: wx, y0: wy, x1: wx + a * CS, y1: wy + d * CS, h: 90 + r() * (ds < 700 ? 210 : 330), t: r.int(5), roof: C.of(c) }); }
    }
    else if (t === 'parque') { box(x0, y0, w, h, (i, j) => (U.noise(i / 7, j / 7, bx * 9 + by) > 0.5 ? '#5a9a4a' : '#4c8a44')); for (let i = 0; i < w; i++) { const q = Math.round(h / 2 + sin(i / 8) * 7); box(x0 + i, y0 + q, 1, 3, '#d8c494'); } for (let j = 0; j < 13; j++) for (let i = 0; i < 18; i++) if (((i - 9) / 9) ** 2 + ((j - 6) / 6) ** 2 < 1) px(x0 + 8 + i, y0 + 5 + j, j < 4 ? '#8ad0e8' : '#4a9ac8'); for (let q = 0; q < 34; q++) { const a = x0 + r.int(w - 5), d = y0 + r.int(h - 5); box(a, d + 1, 5, 4, '#2c6038'); box(a + 1, d, 3, 3, '#4a8a44'); px(a + 1, d, '#88c060'); } for (let q = 0; q < 4; q++) px(x0 + r.int(w), y0 + r.int(h), '#ffe49a', 255); }
    else if (t === 'campo') { box(x0 + 3, y0 + 3, w - 6, h - 6, (i, j) => ((i >> 3) & 1 ? '#58a850' : '#4c9848')); const F2 = (a, d, u, v) => { for (let i = 0; i < u; i++) { px(a + i, d, '#ffffff'); px(a + i, d + v - 1, '#ffffff'); } for (let j = 0; j < v; j++) { px(a, d + j, '#ffffff'); px(a + u - 1, d + j, '#ffffff'); } }; F2(x0 + 6, y0 + 6, w - 12, h - 12); box(x0 + (w >> 1), y0 + 6, 1, h - 12, '#ffffff'); F2(x0 + 6, y0 + (h >> 1) - 6, 8, 12); F2(x0 + w - 14, y0 + (h >> 1) - 6, 8, 12); for (const [a, d] of [[3, 3], [w - 5, 3], [3, h - 5], [w - 5, h - 5]]) box(x0 + a, y0 + d, 2, 2, '#ffffff', 255); }
    else { box(x0 + 2, y0 + 2, w - 4, h - 4, '#6a6a7c'); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const a = x0 + 4 + i * 5.6 | 0, d = y0 + 4 + j * 13; box(a, d, 1, 9, '#d8d8e4'); if (r.chance(0.7)) { const c = r.pick(['#d84848', '#4878d8', '#e8e8f0', '#e8b040', '#30343e', '#58a868']); box(a + 1, d + 1, 3, 6, c); box(a + 1, d + 3, 3, 1, '#20242e'); } } }
  }
  const t4 = b => { const L = [b]; while (L[L.length - 1].w > 8) { const s = L[L.length - 1], n = new Bmp(s.w >> 1, s.h >> 1), m = s.w; for (let y = 0; y < n.h; y++) for (let x = 0; x < n.w; x++) { const i = y * 2 * m + x * 2, a = s.px[i], c = s.px[i + 1], d = s.px[i + m], e = s.px[i + m + 1]; let v = 0; for (let k = 0; k < 32; k += 8) v |= ((((a >>> k) & 255) + ((c >>> k) & 255) + ((d >>> k) & 255) + ((e >>> k) & 255)) >> 2) << k; n.px[y * n.w + x] = v >>> 0; } L.push(n); } return L; };
  let cityL = null, macro = null, facs = null, cloudT = null;
  for (let i = 0; i < 8; i++) KA.art.def('f7:cidade' + i, () => { for (let j = 0; j < 8; j++) quadra(j, i); return true; });
  // rio que atravessa o mapa + reduções; variação larga (tira a cara de ladrilho visto de longe); fachadas
  KA.art.def('f7:cidade', () => {
    const b = cityTex; for (let x = 0; x < CT; x++) { const m = 96 + sin((x / CT) * TAU) * 26 + sin((x / CT) * TAU * 3) * 8; for (let q = -13; q <= 13; q++) { const y = (Math.round(m) + q) & 511, e = abs(q) > 10; if ((x & 127) > 2 && (x & 127) < 11) { b.px[y * CT + x] = lum(hx(abs((x & 127) - 6) > 3 ? '#d8d0c0' : '#5c5c70'), (q & 7) === 0 ? 220 : 0); continue; } b.px[y * CT + x] = hx(e ? '#c8b888' : ((x + q * 3) % 13 < 2 ? '#7ac0e0' : '#3f86b8')) & 0xffffff; } }
    cityL = t4(b); macro = new Uint8Array(64 * 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) macro[y * 64 + x] = min(255, 150 + U.fbm(x / 8, y / 8, 3, 71, 8) * 150);
    facs = [0, 1, 2, 3, 4].map(k => { const f = new Bmp(32, 64), r = U.rng(300 + k), B = [['#c8b8a0', '#e8dcc4', '#8c7c6c'], ['#7a92b8', '#a8c0dc', '#4c6084'], ['#b87a64', '#d8a088', '#7c4a40'], ['#d8d4cc', '#f4f0e8', '#9c98a0'], ['#8c86a8', '#b4aecc', '#5c5678']][k].map(hx); f.fill((x, y) => { const X = x % 8, Y = y % 8, w = k === 1 ? X > 0 && Y > 1 : k === 4 ? X > 1 && X < 7 && Y > 2 && Y < 7 : X > 1 && X < 6 && Y > 1 && Y < 6; return lum(w ? hx(Y < 4 ? '#6a88b0' : '#4a5c84') : X === 0 ? B[2] : Y === 0 ? B[1] : B[0], 0); }); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) if (r.chance(0.55)) { const c = r.pick(['#ffe09a', '#ffd070', '#fff0c0', '#a8d8ff']); for (let y = 2; y < 6; y++) for (let x = 2; x < 6; x++) { const q = (j * 8 + y) * 32 + i * 8 + x; f.px[q] = (f.px[q] & 0xffffff) | (230 << 24); } f._l = c; } return f; });
    return true;
  });
  // nuvens: bolas somadas com luz do alto. 4 tons (1..4), 0 = vazio. A cor vem da paleta do momento
  function nuvens(w, h, seed, n, o) {
    const a = new Uint8Array(w * h), zt = new Float32Array(w * h), r = U.rng(seed);
    for (let i = 0; i < n; i++) { const big = o.base && r.chance(0.35) ? 1.25 : 0.5 + r() * 0.5, cx = r() * w, base = o.base ? h * o.base : h * (0.45 + r() * 0.45), L = o.len * (0.6 + r()) * big, q = 14 + r.int(10), pk = r() * 1.2 - 0.6; for (let j = 0; j < q; j++) { const core = j < 5, t = core ? (j / 2 - 1) * 0.8 : r() * 2 - 1, e = max(0, 1 - (t - pk) * (t - pk) * 0.9), R0 = o.r * big * (core ? 0.3 + 0.38 * e : 0.16 + 0.2 * e) * (0.75 + r() * 0.5), x0 = cx + t * L, y0 = max(R0 + 1, base - R0 * 0.35 - e * o.r * big * (core ? 0.5 : 0.35 + r() * 1.25)); for (let y = floor(y0 - R0); y <= min(base, y0 + R0); y++) { if (y < 0 || y >= h) continue; for (let x = floor(x0 - R0 * 1.25); x <= x0 + R0 * 1.25; x++) { const nx = (x - x0) / (R0 * 1.25), ny = (y - y0) / R0, d = nx * nx + ny * ny; if (d > 1) continue; const z = Math.sqrt(1 - d), I = y * w + U.mod(x, w); if (z * R0 < zt[I]) continue; zt[I] = z * R0; const l = 0.5 + (-nx * 0.45 - ny * 0.75 + z * 0.2) * 0.62 - (y > base - 3 ? 0.25 : 0); a[I] = 1 + U.clamp(floor(l * 4 + (B4[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.9), 0, 3); } } } }
    return { w, h, a };
  }
  let sky1 = null, sky2 = null, linha = null;
  KA.art.def('f7:ceu1', () => (sky1 = nuvens(1024, 74, 11, 17, { base: 0.96, len: 46, r: 25 })));
  KA.art.def('f7:ceu2', () => (sky2 = nuvens(1024, 40, 23, 15, { len: 36, r: 11 })));
  // linha do horizonte: serra e prédios distantes. 1 serra clara, 2 serra, 3 prédio, 4 prédio escuro, 5 janela que acende
  KA.art.def('f7:linha', () => { const w = 1024, h = 44, a = new Uint8Array(w * h), r = U.rng(77); for (let x = 0; x < w; x++) { const q = x / w * TAU, m1 = 15 + sin(q * 3) * 6 + sin(q * 7 + 1) * 3 + sin(q * 17) * 1.4, m2 = 8 + sin(q * 4 + 2) * 4 + sin(q * 11) * 2; for (let y = 0; y < h; y++) { const f = h - y; if (f < m1) a[y * w + x] = 1; if (f < m2) a[y * w + x] = 2; } } for (let i = 0; i < 150; i++) { const x0 = r.int(w), bw = 4 + r.int(9), bh = 5 + floor(Math.pow(r(), 2) * 26), c = r.chance(0.5) ? 3 : 4; for (let y = h - bh; y < h; y++) for (let x = 0; x < bw; x++) a[y * w + ((x0 + x) & 1023)] = x && x < bw - 1 && (x & 1) && (y % 3 === 1) && r.chance(0.5) ? 5 : c; if (r.chance(0.3)) for (let y = 1; y < 5; y++) if (h - bh - y >= 0) a[(h - bh - y) * w + ((x0 + (bw >> 1)) & 1023)] = 4; } return (linha = { w, h, a }); });
  // mar de nuvens visto de cima (Mode 7): tom no byte baixo, transparência no alto
  KA.art.def('f7:mar', () => { const n = 256, a = new Uint16Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = U.fbm(x / 32, y / 32, 4, 5, 8), v2 = U.fbm((x + 5) / 32, (y + 7) / 32, 3, 5, 8), d = U.clamp01((v - 0.44) * 7), l = U.clamp01(0.42 + (v - v2) * 8 + (v - 0.5) * 2.4); a[y * n + x] = (floor(d * 255) << 8) | floor(l * 255); } return (cloudT = { n, a }); });
  // brilho do sol (somado) e estrelas
  let sunG = null; KA.art.def('f7:sol', () => { const n = 150, b = new Bmp(n, n, n >> 1, n >> 1); b.fill((x, y) => { const d = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), v = Math.pow(max(0, 1 - d), 2.2) * 15, q = floor(v + B4[(y & 3) * 4 + (x & 3)] / 16); return q > 0 ? C.mk(q * 15, q * 9, q * 4) : 0; }); return (sunG = b); });
  const STARS = (() => { const r = U.rng(91), a = []; for (let i = 0; i < 260; i++) a.push([r() * 2240, r() * 130, r.int(3), r() * 9]); return a; })();

  /* ---------- desenho do fundo ----------
     m = T.mood(k); o = { yaw (para onde a câmera olha), alt (altura sobre a cidade), t, sea: altura do mar de nuvens | null } */
  let skyB = null, skyK = '';
  const PXR = F;                           // pixels por radiano no horizonte
  T.sunAz = 0.36;                          // direção do sol no céu
  function faixa(s, scroll, y, pal, y1 = H) { // tira indexada que repete na horizontal
    const px = s.a, w = s.w; for (let j = max(0, -y); j < s.h; j++) { const Y = y + j; if (Y >= y1) break; let u = U.mod(floor(scroll), w), di = Y * W; const r = j * w; for (let x = 0; x < W; x++, di++) { const c = px[r + u]; if (++u === w) u = 0; if (c) fb[di] = pal[c]; } }
  }
  T.sky = (m, o) => {
    const hor = m.hor + (o.dy || 0), key = Math.round(m.k * 160) + '|' + hor, haze = m.sky[3], t = o.t || 0, yaw = o.yaw;
    if (key !== skyK) { skyK = key; skyB = new Bmp(8, H); skyB.gradV(0, 0, 8, hor + 6, [[0, m.sky[0]], [0.42, m.sky[1]], [0.8, m.sky[2]], [1, m.sky[3]]], { steps: 26 }); skyB.rect(0, hor + 6, 8, H, haze); skyB.opaque = true; }
    { const px = skyB.px; for (let y = 0, i = 0; y < H; y++) { const r = y * 8; for (let x = 0; x < W; x++, i++) fb[i] = px[r + (x & 7)]; } } // (mais rápido que g.layer)
    const pan = yaw * PXR;                 // rolagem do panorama
    if (m.k > 0.5) { const a = (m.k - 0.5) * 2; for (const [x, y, c, f] of STARS) { const X = U.mod(x - pan, 2240); if (X >= W || y > hor - 12) continue; const w = 0.55 + 0.45 * sin(t * 0.05 + f); g.px(X, y, c ? '#ffffff' : '#ffd8f0', a * w * (1 - y / hor)); if (c === 2 && w > 0.9 && a > 0.6) { g.px(X + 1, y, '#ffffff', 0.4); g.px(X, y + 1, '#ffffff', 0.4); } } }
    // sol: fica parado no céu; quem gira é a torre
    const da = U.angDiff(yaw, T.sunAz), sx = CX + da * PXR, sy = hor - m.el; if (abs(da) < 1) { g.sprEx(sunG, sx, sy, { blend: 'add', alpha: 0.95, s: 1.5 }); const c = C.mix('#fff6d0', '#ff6a4a', U.clamp01(m.k * 1.5)); if (sy - 15 < hor) { g.disc(sx, sy, 15, c); g.disc(sx - 2, sy - 2, 12, C.mix(c, '#ffffff', 0.45)); } }
    const cl = m.cl, f1 = [0, C.mix(cl[0], m.sky[2], 0.45), C.mix(cl[1], m.sky[2], 0.4), C.mix(cl[2], m.sky[2], 0.3), C.mix(cl[3], m.sky[3], 0.2)], f2 = [0, C.mix(cl[0], m.sky[1], 0.55), C.mix(cl[1], m.sky[1], 0.5), C.mix(cl[2], m.sky[1], 0.4), C.mix(cl[3], m.sky[1], 0.35)];
    faixa(sky2, pan * 0.92 + t * 0.03, hor - 104, f2, hor); faixa(sky1, pan * 0.97 + t * 0.05, hor - 68, f1, hor);
    const cy = q => C.mk(((q & 255) * m.city[0]), (((q >>> 8) & 255) * m.city[1]), (((q >>> 16) & 255) * m.city[2])), ln = [0, C.mix(haze, cy(hx('#7c88b8')), 0.34), C.mix(haze, cy(hx('#5c78a0')), 0.55), C.mix(haze, cy(hx('#8c94b4')), 0.62), C.mix(haze, cy(hx('#5c648c')), 0.68)]; ln[5] = C.mix(ln[4], '#ffe08a', m.on);
    const sink = min(18, o.alt / 90) | 0; faixa(linha, pan, hor - 43 + sink, ln, hor + 1);
    T.city(m, hor, o);
  };
  // chão em Mode 7 próprio: cor do momento, névoa, luzes que acendem; só as colunas fora da torre
  T.city = (m, hor, o) => {
    const z = o.alt, si = sin(o.yaw), co = cos(o.yaw), mid = CT * CS / 2, camx = mid - si * DC, camy = mid + co * DC, haze = m.sky[3], hr = haze & 255, hg = (haze >>> 8) & 255, hb = (haze >>> 16) & 255, [kr, kg, kb] = m.city, on = m.on, xa = tR.x0 + 2, xb = tR.x1 - 2;
    for (let y = max(0, hor + 1); y < H; y++) {
      const d = (z * F) / (y - hor + 0.5), st = d / F / CS; let lv = 0, q = st; while (q > 1.25 && lv < cityL.length - 2) { q /= 2; lv++; }
      const L = cityL[lv], n = L.w - 1, px = L.px, mk = 1 / (1 << lv), dx = co * st * mk, dy = si * st * mk, fk = 0.9 * (1 - Math.exp(-max(0, d - 400) / (7000 + z * 8))), f1 = 1 - fk, R0 = kr * f1, G0 = kg * f1, B0 = kb * f1, hR = hr * fk, hG = hg * fk, hB = hb * fk, el = on * f1 * 1.5;
      const bx = ((camx + si * d) / CS) * mk, by = ((camy - co * d) / CS) * mk, big = 1 / (1 << (max(0, 6 - lv)));
      for (let s = 0; s < 2; s++) {
        const x0 = s ? xb : 0, x1 = s ? W : xa; let u = bx + (x0 + 0.5 - CX) * dx, v = by + (x0 + 0.5 - CX) * dy, di = y * W + x0;
        for (let x = x0; x < x1; x++, di++, u += dx, v += dy) { const a = floor(u), b = floor(v), c = px[(b & n) * L.w + (a & n)], mc = macro[((b * big) & 63) * 64 + ((a * big) & 63)] / 256, e = (c >>> 24) * el; let r = (c & 255) * R0 * mc + hR + e, gg = ((c >>> 8) & 255) * G0 * mc + hG + e * 0.78, l = ((c >>> 16) & 255) * B0 * mc + hB + e * 0.4; fb[di] = 0xff000000 | ((l > 255 ? 255 : l) << 16) | ((gg > 255 ? 255 : gg) << 8) | (r > 255 ? 255 : r); }
      }
    }
    if (z < 1100) T.predios(m, hor, z, si, co, camx, camy, xa, xb);
    if (o.sea !== undefined && o.sea !== null && z > o.sea) T.mar(m, hor, z - o.sea, si, co, o.t || 0, xa, xb);
  };
  // prédios em 3D: para cada coluna, onde o raio entra na caixa (igual a um jogo de tiro em primeira pessoa)
  T.predios = (m, hor, z, si, co, camx, camy, xa, xb) => {
    const vis = []; for (const b of BLD) { const dx = (b.x0 + b.x1) / 2 - camx, dy = (b.y0 + b.y1) / 2 - camy, d = dx * si - dy * co; if (d < 420) continue; const X = CX + ((dx * co + dy * si) / d) * F, w = (130 / d) * F; if (X + w < 0 || X - w > W || (X - w > xa && X + w < xb)) continue; b.d = d; vis.push(b); }
    vis.sort((a, b) => b.d - a.d); const haze = m.sky[3], sa = T.sunAz, lx = max(0, sin(sa)), lxn = max(0, -sin(sa)), ly = max(0, cos(sa)), S = m.sun, A = m.amb, on = m.on, fade = U.clamp01((1100 - z) / 260);
    const Lf = d => { const k = 0.62 + d * 0.62; return [m.city[0] * k, m.city[1] * k * 0.98, m.city[2] * k * (1.08 - d * 0.2)]; }, faces = [Lf(lxn), Lf(lx), Lf(ly * 0.8), Lf(0.05)];
    for (const b of vis) {
      const tx = facs[b.t], fk = U.clamp((b.d - 300) / 2600, 0, 0.8) * fade + (1 - fade), hr = (haze & 255) * fk, hg = ((haze >>> 8) & 255) * fk, hb = ((haze >>> 16) & 255) * fk, f1 = 1 - fk, X = CX + (((b.x0 + b.x1) / 2 - camx) * co + ((b.y0 + b.y1) / 2 - camy) * si) / b.d * F, w = (120 / b.d) * F, q = b.roof, rf = C.mk((q & 255) * m.city[0] * f1 + hr, ((q >>> 8) & 255) * m.city[1] * f1 + hg, ((q >>> 16) & 255) * m.city[2] * f1 + hb), rf2 = C.mix(rf, '#ffffff', 0.18);
      for (let x = max(0, floor(X - w)); x <= min(W - 1, X + w); x++) {
        if (x >= xa && x < xb) { x = xb - 1; continue; } const xf = (x + 0.5 - CX) / F, rx = si + xf * co, ry = -co + xf * si;
        const a0 = (b.x0 - camx) / rx, a1 = (b.x1 - camx) / rx, b0 = (b.y0 - camy) / ry, b1 = (b.y1 - camy) / ry, ta = min(a0, a1), tb = min(b0, b1), n = max(ta, tb), f = min(max(a0, a1), max(b0, b1)); if (n >= f || n < 60) continue;
        const s = F / n, yT = hor + (z - b.h) * s, yB = hor + z * s, side = ta > tb, uu = side ? camy + ry * n : camx + rx * n, fc = side ? (rx > 0 ? 0 : 1) : (ry > 0 ? 3 : 2), L = faces[fc], R0 = L[0] * f1, G0 = L[1] * f1, B0 = L[2] * f1, u = floor(uu / 5) & 31;
        if (z > b.h) { const yF = hor + (z - b.h) * F / f; for (let y = max(hor + 1, Math.round(yF)); y < min(H, Math.round(yT)); y++) fb[y * W + x] = y === Math.round(yF) ? rf2 : rf; }
        const y0 = max(0, Math.round(yT)), y1 = min(H, Math.round(yB)), dv = 1 / (s * 5); let v = (y0 + 0.5 - yT) * dv, di = y0 * W + x; for (let y = y0; y < y1; y++, di += W, v += dv) { const c = tx.px[((v | 0) & 63) * 32 + u], e = (c >>> 24) * on * f1; let r = (c & 255) * R0 + hr + e, gg = ((c >>> 8) & 255) * G0 + hg + e * 0.75, l = ((c >>> 16) & 255) * B0 + hb + e * 0.3; fb[di] = 0xff000000 | ((l > 255 ? 255 : l) << 16) | ((gg > 255 ? 255 : gg) << 8) | (r > 255 ? 255 : r); }
      }
    }
  };
  // mar de nuvens: segundo plano Mode 7, com buracos por onde se vê a cidade
  T.mar = (m, hor, z, si, co, t, xa, xb) => {
    const { n, a } = cloudT, c = m.cl, pal = []; for (let i = 0; i < 16; i++) { const q = i / 15 * 3, k = min(2, floor(q)); pal.push(C.mix(c[k], c[k + 1], q - k)); } const haze = m.sky[3], pr = new Uint32Array(16);
    for (let y = max(0, hor + 1); y < H; y++) {
      const d = (z * F) / (y - hor + 0.5), st = d / F / 7, fk = U.clamp01((d - 400) / 7000) * 0.7, aa = U.clamp01(1.05 - d / 16000), dx = co * st, dy = si * st, bx = (si * d - si * DC) / 7 + t * 0.05, by = (-co * d + co * DC) / 7; if (aa <= 0) continue; for (let i = 0; i < 16; i++) pr[i] = C.mix(pal[i], haze, fk);
      for (let s = 0; s < 2; s++) { const x0 = s ? xb : 0, x1 = s ? W : xa; let u = bx + (x0 + 0.5 - CX) * dx, v = by + (x0 + 0.5 - CX) * dy, di = y * W + x0; for (let x = x0; x < x1; x++, di++, u += dx, v += dy) { const q = a[(floor(v) & (n - 1)) * n + (floor(u) & (n - 1))], al = ((q >> 8) * aa) | 0; if (al < 8) continue; const l = (q & 255) + B4[(y & 3) * 4 + (x & 3)]; fb[di] = g.mixPx(fb[di], pr[min(15, l >> 4)], al); } }
    }
  };
  T.fundoArte = ['f7:cidade0', 'f7:cidade1', 'f7:cidade2', 'f7:cidade3', 'f7:cidade4', 'f7:cidade5', 'f7:cidade6', 'f7:cidade7', 'f7:cidade', 'f7:ceu1', 'f7:ceu2', 'f7:linha', 'f7:mar', 'f7:sol'];


  /* =========================================================
     3. PAREDES DOS CINCO TRECHOS
     Cada trecho tem a textura de fora (com buracos/vidros) e a do
     interior, que fica 14 unidades mais fundo e anda em paralaxe.
     Um andar = 92 texels fora (AND unidades do mundo).
     ========================================================= */
  const AFORA = 92, AND = AFORA / KV; T.AND = AND;                  // altura de um andar
  const A = (c, a) => ((C.of(c) & 0xffffff) | (a << 24)) >>> 0;     // cor com transparência (vidro)
  const ACESO = b => { for (let i = 0; i < b.px.length; i++) if (b.px[i]) b.px[i] = ((b.px[i] & 0xffffff) | (254 << 24)) >>> 0; return b; }; // pixels que brilham com a luz da sala
  const dg = (ramp, f) => (x, y) => D.pick(ramp, f(x, y), x, y);    // degradê pontilhado
  const LX = s => C.list(s);
  const R_ALU = LX(['#33425f', '#546888', '#7e92b2', '#a9bcd6', '#d3e1f0', '#f4faff']), R_CREME = LX(['#5e4a4c', '#93786a', '#c4a98c', '#e6d2ae', '#fbf0d2', '#fffdf0']);
  // gente de verdade dentro das salas (bonecos 3D "fotografados")
  const gente = (n, anim, yaw, s = 0.86, look) => { const a = KA.anim[anim]; return KA.human.sprite(look || KA.look.colega(n), a.fn(0.25), { w: 46, h: 48, s, yaw, oy: 44, pitch: 4 }); };
  // sala: fundo, teto com luminária, chão. devolve o retângulo útil
  function sala(b, x, y, w, h, o) {
    const pr = C.ramp(o.par, 5, { dark: 0.22, light: 0.12 }), ch = C.ramp(o.chao || '#6a5a78', 4, { dark: 0.2, light: 0.1 });
    b.rect(x, y, w, h, dg(pr, (i, j) => 0.86 - ((j - y) / h) * 0.5 - abs((i - x) / w - 0.5) * 0.36));
    b.rect(x, y, w, 9, dg(LX(['#3a3648', '#5c566c', '#807a90']), (i, j) => (j - y) / 9)); b.rect(x + 9, y + 9, w - 18, 2, '#fff8dc'); b.rect(x + 11, y + 11, w - 22, 1, '#ffe9a8'); // luminária
    b.rect(x, y + h - 13, w, 13, dg(ch, (i, j) => 0.3 + ((j - y - h + 13) / 13) * 0.6)); b.rect(x, y + h - 14, w, 1, pr[1]);
  }
  const movel = {
    mesa(b, x, y, r) { const w = LX(['#5a3420', '#8a5530', '#b87c46', '#dca668']); b.bevel(x, y - 15, 30, 4, w, { base: 2 }); b.rect(x + 2, y - 11, 3, 11, w[1]); b.rect(x + 25, y - 11, 3, 11, w[1]); b.rect(x + 12, y - 30, 16, 12, '#2a2e40'); b.rect(x + 13, y - 29, 14, 10, r.pick(['#7fd0ff', '#a8e8c0', '#ffd890'])); for (let i = 0; i < 3; i++) b.rect(x + 14, y - 27 + i * 3, 5 + r.int(7), 1, '#ffffff'); b.rect(x + 18, y - 18, 4, 3, '#4c5268'); b.rect(x + 4, y - 18, 4, 3, '#e8e8f4'); },
    planta(b, x, y, r) { b.rect(x - 4, y - 8, 9, 8, '#b8603c'); b.rect(x - 4, y - 8, 9, 2, '#e08a58'); for (let i = 0; i < 12; i++) { const a = -PI * (0.1 + 0.8 * r()), l = 8 + r() * 12; b.line(x, y - 8, x + cos(a) * l * 0.8, y - 8 + sin(a) * l, r.pick(['#2f7040', '#4c9c46', '#84c850']), 2); } },
    estante(b, x, y, r) { b.rect(x, y - 44, 26, 44, '#6a4830'); for (let j = 0; j < 4; j++) { b.rect(x + 1, y - 43 + j * 11, 24, 9, '#3a2820'); let q = x + 2; while (q < x + 23) { const w = 2 + r.int(3), h = 6 + r.int(3); b.rect(q, y - 34 + j * 11 - h, min(w, x + 24 - q), h, r.pick(['#d84848', '#4878d8', '#e8c040', '#58a868', '#e8e0d0', '#a858b8'])); q += w; } } },
    quadro(b, x, y, r) { b.rect(x, y - 46, 34, 24, '#8a92b0'); b.rect(x + 1, y - 45, 32, 22, '#f8fbff'); if (r.chance(0.5)) { let v = 6; for (let i = 0; i < 9; i++) { const n = 4 + r.int(14); b.line(x + 3 + i * 3, y - 26 - v, x + 6 + i * 3, y - 26 - n, '#e23040'); v = n; } } else { for (let i = 0; i < 5; i++) { const n = 4 + i * 2 + r.int(5); b.rect(x + 5 + i * 5, y - 25 - n, 4, n, ['#3a8aee', '#48c058', '#ffbf30', '#ff8130', '#e23040'][i]); } } },
    bebedouro(b, x, y) { b.rect(x, y - 26, 11, 26, '#dfe6f4'); b.rect(x, y - 26, 3, 26, '#ffffff'); b.rect(x + 1, y - 40, 9, 14, '#5ab0e8'); b.rect(x + 2, y - 39, 2, 11, '#c0ecff'); b.rect(x + 4, y - 20, 3, 3, '#3a4060'); },
    copiadora(b, x, y) { b.rect(x, y - 24, 26, 24, '#b4bccc'); b.rect(x, y - 24, 26, 3, '#eef2fa'); b.rect(x + 3, y - 18, 20, 3, '#4c5670'); b.rect(x + 6, y - 20, 14, 6, '#ffffff'); b.rect(x + 18, y - 28, 6, 4, '#58d080'); },
    sofa(b, x, y) { const c = LX(['#5a2a4a', '#8c4470', '#bc6c98']); b.roundRect(x, y - 18, 34, 14, 4, c[1]); b.roundRect(x + 1, y - 18, 32, 4, 2, c[2]); b.roundRect(x, y - 11, 34, 9, 3, c[2]); b.rect(x + 2, y - 3, 3, 3, c[0]); b.rect(x + 29, y - 3, 3, 3, c[0]); },
    persiana(b, x, y, w, h) { for (let j = 0; j < h; j += 3) { b.rect(x, y + j, w, 2, '#e8dcc0'); b.rect(x, y + j + 1, w, 1, '#c0ac90'); } },
  };
  const cola = (b, s, x, y) => b.paste(s, x - s.ox, y - s.oy);

  /* ---------- 1. VIDRAÇAS: alumínio azul e escritórios acesos ---------- */
  KA.art.def('f7:in1a', () => { // interior: 7 salas x 3 andares
    const b = new Bmp(392, 266), r = U.rng(41), PC = ['#e8cf9c', '#b8d4c4', '#e0b8a4', '#c8c0e0', '#e8dca8', '#a8c8e0'];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) {
      const y = Math.round(j * 88.67), h = Math.round((j + 1) * 88.67) - y, x = i * 56, q = new Bmp(56, h), k = (i * 5 + j * 3) % 8; sala(q, 0, 0, 56, h, { par: PC[(i + j * 2) % 6], chao: ['#5c6488', '#7a5a50', '#4c6a60'][j] }); const f = h - 7;
      if (k === 0) { movel.quadro(q, 4, f - 8, r); movel.mesa(q, 22, f, r); } else if (k === 1) { movel.estante(q, 3, f, r); movel.planta(q, 42, f, r); } else if (k === 2) { movel.bebedouro(q, 6, f); movel.quadro(q, 20, f - 4, r); } else if (k === 3) { movel.sofa(q, 10, f); movel.planta(q, 49, f, r); } else if (k === 4) { movel.copiadora(q, 6, f); movel.estante(q, 30, f, r); } else if (k === 5) { movel.mesa(q, 4, f, r); movel.planta(q, 45, f, r); } else if (k === 6) { movel.estante(q, 28, f, r); movel.bebedouro(q, 8, f); } else { movel.quadro(q, 12, f - 6, r); movel.sofa(q, 14, f); }
      const apagada = (i * 3 + j) % 7 === 5; if (!apagada) ACESO(q); else q.paint((a, c, v) => C.mix(v, '#1a1c3a', 0.55)); b.paste(q, x, y);
    }
    return b;
  });
  const LIN1 = [[0, 0, 'type', -70, 3], [2, 0, 'drink', 40, 9], [4, 0, 'talk', -40, 12], [5, 1, 'type', 70, 5], [1, 1, 'idle', 180, 20], [3, 2, 'sleep', 60, 14], [6, 2, 'talk', 20, 27], [0, 2, 'idle', -30, 31]];
  const poeGente1 = L => { // coloca as pessoas (um quadro só), em fatias curtas de carga
    const b = KA.art.get('f7:in1a');
    for (const [i, j, an, yaw, n] of L) { const s = gente(n, an, yaw, 1.0), sit = an === 'type' || an === 'drink' || an === 'sleep'; if (sit) { ACESO(s); const x = i * 56 + 20, y = Math.round(j * 88.67) + 81; b.rect(x - 6, y - 8, 12, 3, A('#38406a', 254)); b.rect(x - 1, y - 6, 2, 6, A('#20243c', 254)); cola(b, s, x, y + 1); } else cola(b, ACESO(s), i * 56 + 28, Math.round(j * 88.67) + 82); }
    return b;
  };
  KA.art.def('f7:in1b', () => poeGente1(LIN1.slice(0, 1))); KA.art.def('f7:in1c', () => poeGente1(LIN1.slice(1, 4)));
  KA.art.def('f7:in1', () => { KA.art.get('f7:in1b'); KA.art.get('f7:in1c'); return poeGente1(LIN1.slice(4)); });
  KA.art.def('f7:out1', () => { // esquadrias, parapeitos e vidro com reflexo
    const b = new Bmp(448, AFORA * 3), r = U.rng(8), M = [0, 2, 4, 5, 4, 3, 1].map(i => R_ALU[i]);
    b.fill((x, y) => { const j = y % AFORA, i = x % 64, d = (x * 0.9 + (y % AFORA) * 1.0 + floor(x / 64) * 23) % 96, t = (j - 24) / 68; if (j < 24) return 0; const st = d < 13 || (d > 19 && d < 23); return A(D.pick(LX(['#256a9a', '#3a8cba', '#6cbada', '#b0e4f4']), 0.95 - t * 0.8 + (st ? 0.35 : 0), x, y), st ? 132 : 64 + (1 - t) * 34); });
    for (let j = 0; j < 3; j++) { const y = j * AFORA;
      b.rect(0, y, 448, 20, dg([R_ALU[1], R_ALU[2], R_ALU[3], R_ALU[4]], (x, q) => 0.9 - ((q - y) / 20) * 0.62)); b.rect(0, y, 448, 1, R_ALU[5]); b.rect(0, y + 1, 448, 1, R_ALU[4]);
      for (let x = 0; x < 448; x += 32) { b.rect(x + 6, y + 3, 1, 14, R_ALU[1]); b.rect(x + 7, y + 3, 1, 14, R_ALU[5]); } for (let x = 10; x < 448; x += 32) for (const q of [4, 15]) { b.set(x, y + q, R_ALU[0]); b.set(x, y + q - 1, R_ALU[5]); }
      b.rect(0, y + 17, 448, 1, R_ALU[1]); b.rect(0, y + 18, 448, 3, R_ALU[4]); b.rect(0, y + 18, 448, 1, R_ALU[5]); b.rect(0, y + 21, 448, 2, R_ALU[0]); for (let x = 0; x < 448; x++) for (let q = 23; q < 29; q++) if ((29 - q) * 3 > B4[(q & 3) * 4 + (x & 3)]) b.px[(y + q) * 448 + x] = A('#0c1a38', 170);
      b.rect(0, y + 46, 448, 3, R_ALU[3]); b.rect(0, y + 46, 448, 1, R_ALU[5]); b.rect(0, y + 49, 448, 1, R_ALU[0]);
    }
    for (let i = 0; i < 7; i++) { for (let k = 0; k < 7; k++) b.rect(i * 64 + k, 0, 1, b.h, M[k]); for (let y = 0; y < b.h; y++) { if (y % AFORA > 21) { b.px[y * 448 + i * 64 + 7] = A('#0c1a38', 190); if (y & 1) b.px[y * 448 + i * 64 + 8] = A('#0c1a38', 150); } } for (let j = 0; j < 3; j++) { b.rect(i * 64 + 1, j * AFORA + 19, 5, 2, R_ALU[1]); b.set(i * 64 + 3, j * AFORA + 10, R_ALU[0]); } }
    // limo e escorridos
    for (let i = 0; i < 26; i++) { const x = r.int(448), y = r.int(3) * AFORA + 19, h = 3 + r.int(9); for (let q = 0; q < h; q++) if (r.chance(0.7)) { const c = b.get(x, y - q); if (c >>> 24 === 255) b.set(x, y - q, C.mix(c, '#3c5a6a', 0.4)); } }
    return T.mips(b);
  });

  /* =========================================================
     4. PLATAFORMAS: T.plat(tipo, largura) → { front, top, side, under, h, fy, fh }
     A frente fica no raio de fora: 1 unidade = 1,2 px de largura.
     'tipo!' = versão rachada, que desmorona.
     ========================================================= */
  const KF = (RO * F) / (DC - RO) / RH, platC = new Map(), FW = w => max(4, Math.round(w * KF));
  const racha = (b, seed, y1) => { const r = U.rng(seed), n = max(2, floor(b.w / 18)); for (let i = 0; i < n; i++) { let x = r.int(b.w), y = 0; while (y < y1) { const c = b.get(x, y); if (c) { b.set(x, y, C.mix(c, '#1c1014', 0.75)); const e = b.get(x + 1, y); if (e) b.set(x + 1, y, C.mix(e, '#ffffff', 0.3)); } y++; if (r.chance(0.6)) x += r.chance(0.5) ? 1 : -1; } } return b; };
  const TIPOS = {
    // jardineira de pedra com samambaia pendurada (vidraças)
    pedra: { h: 13, fh: 27, mk(w, fw, r) {
      const f = new Bmp(fw, 27), P0 = R_CREME; f.rect(0, 0, fw, 13, dg(P0, (x, y) => 0.92 - (y / 13) * 0.55 + (U.hash2(x >> 1, y >> 1, 3) - 0.5) * 0.12)); f.rect(0, 0, fw, 2, P0[5]); f.rect(0, 11, fw, 2, P0[1]); f.rect(0, 3, fw, 1, P0[3]);
      for (let x = 14; x < fw - 6; x += 22) { f.rect(x, 4, 1, 7, P0[1]); f.rect(x + 1, 4, 1, 7, P0[5]); }
      const G = PAL.grass; for (let x = 2; x < fw - 2; x += 3 + r.int(3)) { const n = 3 + r.int(11), k = r.int(3); for (let q = 0; q < n; q++) { const xx = x + Math.round(sin(q * 0.7 + k) * 1.2), c = G[q < 2 ? 1 : 2 + ((q + k) % 3 > 1 ? 1 : 0)]; f.set(xx, 11 + q, c); if (q % 2) { f.set(xx - 1, 11 + q, G[2]); f.set(xx + 1, 11 + q, G[3]); } else f.set(xx + 1, 11 + q, G[1]); } if (r.chance(0.35)) { f.set(x, 11 + n, r.pick(['#ff7aa8', '#ffe070', '#ffffff'])); f.set(x + 1, 11 + n, '#ffb0c8'); } }
      const t = new Bmp(w, 18); t.fill(dg(P0, (x, y) => 0.55 + (y / 18) * 0.4 + (U.hash2(x >> 2, y >> 1, 9) - 0.5) * 0.1)); t.rect(0, 0, w, 3, G[1]); for (let x = 0; x < w; x++) if (U.hash2(x, 1, 4) > 0.4) t.set(x, 3, G[2]); t.rect(0, 16, w, 2, P0[5]); for (let x = 20; x < w; x += 24) t.rect(x, 4, 1, 14, P0[2]);
      const s = new Bmp(16, 13); s.rect(0, 0, 16, 13, dg(P0, (x, y) => 0.7 - (y / 13) * 0.5)); s.rect(0, 0, 16, 2, P0[4]); return { front: f, top: t, side: s, under: C.of('#5a4850') };
    } },
  };
  T.plat = (tipo, w) => {
    const k = tipo + '|' + w; let p = platC.get(k); if (p) return p; const br = tipo.endsWith('!'), D0 = TIPOS[br ? tipo.slice(0, -1) : tipo], r = U.rng(w * 31 + tipo.length * 7);
    p = Object.assign({ h: D0.h, fy: D0.fy || 0, fh: D0.fh || D0.h, lit: D0.lit || 0, r0: D0.r0, r1: D0.r1, w }, D0.mk(w, FW(w), r)); if (br) { racha(p.front, w * 7 + 1, D0.h); if (p.top.px) racha(p.top, w * 3 + 2, p.top.h); }
    platC.set(k, p); return p;
  };

  /* ---------- plataformas dos outros trechos ---------- */
  const MD = PAL.wood, MT = PAL.metal, HZ = LX(['#2a2030', '#ffb820', '#ffe890']), R_ROSA = LX(['#5e2050', '#a03a7c', '#dc649c', '#ff98bc', '#ffd0dc', '#fff4f0']), R_ACO = LX(['#1c3040', '#305264', '#4c788a', '#74a4b0', '#acd2d2', '#e8f8f0']), R_VIGA = LX(['#4a1420', '#862428', '#c43e30', '#ee6840', '#ffa468', '#ffdcb0']);
  const zebra = (b, x0, y0, w, h) => b.rect(x0, y0, w, h, (x, y) => (((x + y) >> 2) & 1 ? HZ[y === y0 ? 2 : 1] : HZ[0]));
  const rebite = (b, x, y, q) => { b.set(x, y, q[q.length - 1]); b.set(x + 1, y + 1, q[0]); b.set(x, y + 1, q[1]); b.set(x + 1, y, q[2]); };
  const anel = f => { f.uw = 128; return f; };                      // a frente dos anéis é um ladrilho de 128 unidades
  Object.assign(TIPOS, {
    // marquise de pedra: anel inteiro do começo
    marquise: { h: 18, fh: 22, mk() {
      const fw = FW(128), f = new Bmp(fw, 22), t = new Bmp(128, 18), Q = R_CREME;
      f.rect(0, 0, fw, 18, dg(Q, (x, y) => 0.95 - (y / 18) * 0.62 + (U.hash2(x >> 1, y, 5) - 0.5) * 0.08)); f.rect(0, 0, fw, 2, Q[5]); f.rect(0, 4, fw, 1, Q[1]); f.rect(0, 5, fw, 1, Q[5]); f.rect(0, 14, fw, 4, R_ALU[1]); f.rect(0, 14, fw, 1, R_ALU[4]); f.rect(0, 17, fw, 1, R_ALU[0]);
      for (let i = 0; i < 4; i++) { const x = Math.round(((i + 0.5) * fw) / 4); f.rect(x - 7, 7, 14, 5, Q[2]); f.rect(x - 7, 7, 14, 1, Q[1]); f.rect(x - 7, 11, 14, 1, Q[5]); f.rect(x - 4, 18, 8, 2, R_ALU[3]); f.rect(x - 3, 20, 6, 2, '#fff2b8'); }
      t.fill(dg(Q, (x, y) => 0.5 + (y / 18) * 0.44 + (U.hash2(x >> 2, y >> 2, 3) - 0.5) * 0.12)); for (let x = 0; x < 128; x += 16) t.rect(x, 0, 1, 16, Q[2]); t.rect(0, 8, 128, 1, Q[2]); t.rect(0, 16, 128, 2, Q[5]); t.rect(0, 0, 128, 2, Q[1]);
      return { front: anel(f), top: t, side: null, under: C.of('#4e4050') };
    } },
    // tábua de andaime com pontas listradas e tubo de aço
    tabua: { h: 8, fh: 14, mk(w, fw, r) {
      const f = new Bmp(fw, 14); f.rect(0, 0, fw, 8, dg(MD, (x, y) => 0.98 - (y / 8) * 0.55 + (U.noise(x / 11, y / 2, 5) - 0.5) * 0.4)); f.rect(0, 0, fw, 1, MD[4]); f.rect(0, 7, fw, 1, MD[0]);
      for (let x = 22 + r.int(8); x < fw - 18; x += 26 + r.int(10)) { f.rect(x, 1, 1, 6, MD[0]); for (const q of [-3, 3]) { f.set(x + q, 3, MT[4]); f.set(x + q, 4, MD[0]); } }
      zebra(f, 0, 0, 10, 8); zebra(f, fw - 10, 0, 10, 8); f.rect(0, 9, fw, 4, dg(MT, (x, y) => 1.05 - (y - 9) / 4)); f.rect(0, 13, fw, 1, MT[0]); for (const x of [13, fw - 19]) { f.bevel(x, 7, 6, 7, MT, { base: 2 }); f.set(x + 2, 10, MT[0]); }
      const t = new Bmp(w, 18); for (let k = 0; k < 3; k++) t.rect(0, k * 6, w, 6, dg(MD, (x, y) => 0.45 + k * 0.14 + (U.noise(x / 13, y * 0.7 + k * 9, 8) - 0.5) * 0.55 - (y % 6 === 0 ? 0.45 : 0))); t.rect(0, 17, w, 1, MD[4]); for (const x of [8, w - 9]) for (let k = 0; k < 3; k++) t.set(x, k * 6 + 3, MT[4]);
      const s = new Bmp(12, 8); s.fill(dg(MD, (x, y) => 0.62 - y / 14)); return { front: f, top: t, side: s, under: MD[0] };
    } },
    // gôndola do limpador de janelas (o guarda-corpo é desenhado na frente do Kinhu)
    gondola: { h: 17, mk(w, fw) {
      const Z = LX(['#14305e', '#2456a4', '#3a86dc', '#7cbcff', '#d4f0ff', '#ffffff']), f = new Bmp(fw, 17); f.rect(0, 0, fw, 17, dg(Z, (x, y) => 0.8 - (y / 17) * 0.6)); f.rect(0, 0, fw, 2, Z[4]); f.rect(6, 3, fw - 12, 10, '#fff4d8'); f.rect(6, 3, fw - 12, 1, '#c8a868'); f.text('JANELA LIMPA LTDA.', fw / 2, 5, '#c23a3a', { align: 'center', shadow: null }); f.rect(0, 15, fw, 2, Z[0]); for (const x of [2, fw - 4]) for (const y of [4, 10]) rebite(f, x, y, Z);
      const t = new Bmp(w, 18); t.fill((x, y) => D.pick(R_ALU, ((x + y * 2) % 6 < 1 ? 0.85 : 0.42) + y / 60, x, y)); t.rect(0, 16, w, 2, Z[4]); t.rect(0, 0, w, 2, Z[1]); const s = new Bmp(16, 17); s.fill(dg(Z, (x, y) => 0.6 - y / 40)); s.rect(0, 0, 16, 2, Z[4]); return { front: f, top: t, side: s, under: Z[0] };
    } },
    // toldo listrado do RH
    toldo: { h: 11, fh: 18, mk(w, fw) {
      const n = max(3, Math.round(fw / 11)) | 1, faixa = (i, v, x, y) => D.pick(i & 1 ? [R_ROSA[4], R_ROSA[5], R_ROSA[5]] : [R_ROSA[1], R_ROSA[2], R_ROSA[3]], v, x, y), f = new Bmp(fw, 18), q = fw / n;
      f.fill((x, y) => { const i = floor(x / q), u = ((x + 0.5 - i * q) / q) * 2 - 1, lim = 11 + 6 * Math.sqrt(max(0, 1 - u * u)); return y > lim ? 0 : y > lim - 1.2 ? R_ROSA[0] : faixa(i, 1 - y / 13 - u * 0.12, x, y); }); f.rect(0, 0, fw, 2, R_ROSA[5]); f.rect(0, 2, fw, 1, R_ROSA[1]);
      const t = new Bmp(w, 18); t.fill((x, y) => faixa(floor((x / w) * n), 0.35 + y / 26, x, y)); t.rect(0, 0, w, 2, R_ROSA[0]); t.rect(0, 16, w, 2, R_ROSA[5]); const s = new Bmp(16, 11); s.fill(dg([R_ROSA[0], R_ROSA[1], R_ROSA[2]], (x, y) => 0.9 - y / 11)); return { front: f, top: t, side: s, under: R_ROSA[0] };
    } },
    // folha de janela aberta: moldura de alumínio e vidro
    janela: { h: 5, mk(w, fw) {
      const f = new Bmp(fw, 5); f.rect(0, 0, fw, 5, dg(R_ROSA, (x, y) => 1 - y / 6)); f.rect(0, 4, fw, 1, R_ROSA[0]); const t = new Bmp(w, 18); t.fill((x, y) => D.pick(LX(['#4a90b8', '#78c0dc', '#b4e8f4', '#f0ffff']), 0.35 + ((x * 0.8 + y * 1.6) % 24 < 7 ? 0.5 : 0) + y / 60, x, y)); t.frame(0, 0, w, 18, R_ROSA[4]); t.frame(1, 1, w - 2, 16, R_ROSA[5]); t.rect(w >> 1, 1, 2, 16, R_ROSA[4]); t.rect(0, 17, w, 1, R_ROSA[5]); return { front: f, top: t, side: R_ROSA[2], under: C.of('#3a6a88') };
    } },
    // varanda do RH: anel da arena do drone
    varanda: { h: 18, fh: 18, mk() {
      const fw = FW(128), f = new Bmp(fw, 18), t = new Bmp(128, 18), Q = R_ROSA; f.fill(dg(Q, (x, y) => 0.9 - (y / 18) * 0.6)); f.rect(0, 0, fw, 2, Q[5]); f.rect(0, 5, fw, 8, '#fff6f0'); f.rect(0, 5, fw, 1, Q[1]); f.rect(0, 13, fw, 1, Q[1]); f.text('RH  ♥  SORRIA!', fw / 2, 6, '#a03a7c', { align: 'center', shadow: null }); f.rect(0, 16, fw, 2, Q[0]);
      t.fill((x, y) => D.pick(((x >> 4) + (y >> 3)) & 1 ? [Q[3], Q[4], Q[5]] : [C.of('#8a6cb8'), C.of('#b094d8'), C.of('#d8c4f0')], 0.35 + y / 28 + (U.hash2(x >> 2, y >> 2, 4) - 0.5) * 0.2, x, y)); t.rect(0, 0, 128, 2, Q[0]); t.rect(0, 16, 128, 2, Q[5]); return { front: anel(f), top: t, side: null, under: Q[0] };
    } },
    // grade de aço da ventania
    grade: { h: 9, mk(w, fw) {
      const f = new Bmp(fw, 9), Q = R_ACO; f.fill(dg(Q, (x, y) => 0.92 - (y / 9) * 0.7)); f.rect(0, 0, fw, 1, Q[5]); f.rect(0, 8, fw, 1, Q[0]); for (let x = 14; x < fw - 12; x += 7) { f.rect(x, 3, 4, 3, Q[0]); f.rect(x, 6, 4, 1, Q[4]); } zebra(f, 0, 1, 10, 7); zebra(f, fw - 10, 1, 10, 7);
      const t = new Bmp(w, 18); t.fill((x, y) => (x % 5 < 1 || y % 5 === 0 ? D.pick(Q, 0.72 + y / 50, x, y) : D.pick(Q, 0.1 + y / 60, x, y))); t.rect(0, 16, w, 2, Q[5]); t.rect(0, 0, w, 1, Q[1]); return { front: f, top: t, side: Q[1], under: Q[0] };
    } },
    // mastro deitado (com bandeira pendurada, desenhada à parte)
    mastro: { h: 5, r0: 155, r1: 171, sup: true, mk(w, fw) { const f = new Bmp(fw, 5), Q = LX(['#6a5a50', '#a89878', '#e8d8a8', '#fff8dc']); f.fill(dg(Q, (x, y) => 1.05 - y / 4)); for (const x of [0, fw - 5]) f.rect(x, 0, 5, 5, dg(LX(['#8a4a08', '#ffbf30', '#fff0a0']), (q, y) => 1 - y / 4)); const t = new Bmp(w, 6); t.fill(dg(Q, (x, y) => 0.5 + y / 10)); return { front: f, top: t, side: Q[1], under: Q[0] }; } },
    // saída de ar com hélice (o topo tem 4 quadros)
    duto: { h: 15, mk(w, fw) {
      const Q = R_ACO, f = new Bmp(fw, 15); f.fill(dg(Q, (x, y) => 0.9 - (y / 15) * 0.65)); f.rect(0, 0, fw, 2, Q[5]); f.rect(0, 13, fw, 2, Q[0]); f.rect(8, 4, fw - 16, 7, '#12222c'); for (let x = 10; x < fw - 10; x += 5) f.rect(x, 4, 2, 7, Q[3]); const mx = fw >> 1; f.rect(mx - 9, 3, 18, 9, HZ[1]); f.rect(mx - 9, 3, 18, 1, HZ[2]); f.text('▲', mx - 2, 4, '#2a2030', { shadow: null });
      const tops = [0, 1, 2, 3].map(k => { const t = new Bmp(w, 18); t.fill(dg(Q, (x, y) => 0.45 + y / 40)); t.ellipse(w / 2, 9, w * 0.36, 7.6, '#0e1a24'); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + (k / 12) * TAU; for (let q = 0; q < 1; q += 0.04) for (let s = -0.28; s < 0.28; s += 0.08) t.set(w / 2 + cos(a + s) * q * w * 0.33, 9 + sin(a + s) * q * 6.6, s < 0 ? Q[4] : Q[2]); } t.ellipse(w / 2, 9, 4, 1.8, Q[5]); t.rect(0, 16, w, 2, Q[5]); return t; });
      return { front: f, top: tops[0], tops, side: Q[1], under: Q[0] };
    } },
    // viga de aço do topo
    viga: { h: 15, fh: 19, mk(w, fw) {
      const f = new Bmp(fw, 19), Q = LX(['#6a0c24', '#a81830', '#dc3444', '#ff6a5c', '#ffa890']), O = LX(['#5a2a08', '#a8640e', '#e8a428', '#ffd860', '#fff4b0']), M = LX(['#2c2450', '#4c4080', '#7c6cb4', '#b4a4e0', '#e8dcff']);
      f.rect(0, 5, fw, 10, dg(M, (x, y) => 0.95 - ((y - 5) / 10) * 0.7 + (abs(U.noise(x / 17, y / 5, 6) - 0.5) < 0.03 ? 0.25 : 0))); f.rect(0, 0, fw, 5, dg(Q, (x, y) => 0.95 - y / 9)); f.rect(0, 0, fw, 1, Q[4]); f.rect(0, 5, fw, 2, O[3]); f.rect(0, 5, fw, 1, O[4]); f.rect(0, 13, fw, 2, O[2]); f.rect(0, 14, fw, 1, O[0]); for (let x = 1; x < fw; x += 3) { f.rect(x, 7, 1, 2, O[3]); f.set(x, 9, O[1]); } for (let x = 12; x < fw - 6; x += 22) { f.rect(x - 3, 14, 7, 5, O[2]); f.rect(x - 3, 14, 1, 5, O[4]); f.rect(x + 3, 14, 1, 5, O[0]); f.rect(x - 2, 18, 5, 1, O[1]); }
      const t = new Bmp(w, 18); t.fill(dg(Q, (x, y) => 0.42 + (y / 18) * 0.36 + (U.hash2(x >> 1, y, 2) - 0.5) * 0.2)); t.rect(0, 0, w, 2, O[1]); t.rect(0, 15, w, 2, O[3]); t.rect(3, 0, 2, 18, O[3]); t.rect(w - 5, 0, 2, 18, O[3]); for (let x = 14; x < w - 8; x += 12) { t.set(x, 8, O[3]); t.rect(x - 1, 9, 3, 1, O[3]); t.set(x, 10, O[2]); } const s = new Bmp(14, 15); s.fill(dg(M, (x, y) => 0.6 - y / 30)); s.rect(0, 0, 14, 5, Q[1]); s.rect(0, 5, 14, 2, O[3]); s.rect(0, 13, 14, 2, O[1]); return { front: f, top: t, side: s, under: M[0] };
    } },
    // beiral da cobertura
    cobertura: { h: 24, fh: 28, r0: 4, r1: 190, mk() {
      const fw = FW(128), f = new Bmp(fw, 28), Q = LX(['#2a2450', '#4c4484', '#7a70b8', '#b0a8e0', '#e0dcff', '#ffffff']), t = new Bmp(128, 96); f.rect(0, 0, fw, 24, dg(Q, (x, y) => 0.92 - (y / 24) * 0.7)); f.rect(0, 0, fw, 3, Q[5]); f.rect(0, 7, fw, 2, PAL.gold); f.rect(0, 9, fw, 1, '#8a4a08'); f.rect(0, 20, fw, 4, Q[0]); for (let i = 0; i < 8; i++) { const x = Math.round(((i + 0.5) * fw) / 8); f.rect(x - 4, 12, 8, 6, Q[1]); f.rect(x - 4, 12, 8, 1, Q[0]); f.rect(x - 1, 24, 3, 3, i & 1 ? '#ff6a50' : '#ffe49a'); }
      t.fill(dg(Q, (x, y) => 0.3 + (y / 96) * 0.3 + (U.hash2(x >> 2, y >> 3, 7) - 0.5) * 0.12)); for (let x = 0; x < 128; x += 32) t.rect(x, 0, 1, 88, Q[1]); for (let y = 0; y < 88; y += 16) t.rect(0, y, 128, 1, Q[1]); t.rect(0, 88, 128, 8, dg(Q, (x, y) => 0.7 + (y - 88) / 24)); return { front: anel(f), top: t, side: null, under: Q[0] };
    } },
    // cornija fina que separa os trechos (só enfeite)
    cornija: { h: 12, r1: 158, mk() { const fw = FW(128), f = new Bmp(fw, 12), Q = R_ALU; f.fill(dg(Q, (x, y) => 1 - (y / 12) * 0.75)); f.rect(0, 0, fw, 2, Q[5]); f.rect(0, 6, fw, 1, Q[0]); f.rect(0, 7, fw, 1, Q[4]); for (let x = 0; x < fw; x += 19) f.rect(x, 2, 1, 4, Q[1]); return { front: anel(f), top: Q[4], side: null, under: Q[0] }; } },
  });

  /* ---------- letreiro: letras de 60x64 que saem da parede ---------- */
  const LET = { T: [[0, 0, 60, 15], [22, 0, 16, 64]], R: [[0, 0, 16, 64], [0, 0, 60, 15], [44, 0, 16, 34], [0, 25, 58, 13], [40, 36, 16, 28]], A: [[0, 0, 16, 64], [44, 0, 16, 64], [0, 0, 60, 15], [0, 30, 60, 13]], M: [[0, 0, 15, 64], [45, 0, 15, 64], [0, 0, 60, 15], [23, 0, 14, 46]], P: [[0, 0, 16, 64], [0, 0, 60, 15], [44, 0, 16, 39], [0, 26, 60, 13]], O: [[0, 0, 60, 15], [0, 49, 60, 15], [0, 0, 16, 64], [44, 0, 16, 64]], S: [[0, 0, 60, 15], [0, 0, 16, 38], [0, 25, 60, 14], [44, 25, 16, 39], [0, 49, 60, 15]], E: [[0, 0, 16, 64], [0, 0, 60, 15], [0, 25, 50, 13], [0, 49, 60, 15]], N: [[0, 0, 16, 64], [44, 0, 16, 64], [0, 0, 60, 15]], C: [[0, 0, 60, 15], [0, 0, 16, 64], [0, 49, 60, 15], [44, 0, 16, 20], [44, 44, 16, 20]] };
  const letC = new Map();
  T.letraArte = (ch, tom = 0) => {
    const k = ch + tom; let a = letC.get(k); if (a) return a; const Q = tom ? LX(['#0c3a5a', '#1a78b0', '#30b8e8', '#90ecff', '#f0ffff']) : LX(['#5a0c1c', '#a81c2c', '#ec3c38', '#ff8450', '#ffe0a0']), R0 = LET[ch], m = new Bmp(60, 64); for (const [x, y, w, h] of R0) m.rect(x, y, w, h, '#ffffff');
    for (const [x, y] of [[0, 0], [59, 0], [0, 63], [59, 63]]) for (const [i, j] of [[0, 0], [1, 0], [0, 1]]) m.set(x ? x - i : i, y ? y - j : j, 0); const dentro = (x, y, d) => m.get(x, y) && m.get(x - d, y) && m.get(x + d, y) && m.get(x, y - d) && m.get(x, y + d) && m.get(x - d, y - d) && m.get(x + d, y + d) && m.get(x + d, y - d) && m.get(x - d, y + d);
    const f = [0, 1].map(q => { const b = new Bmp(60, 64); b.fill((x, y) => { if (!m.get(x, y)) return 0; if (!dentro(x, y, 1)) return Q[4]; if (!dentro(x, y, 3)) return Q[0]; return D.pick([Q[1], Q[2], Q[3]], 0.95 - y / 70, x, y); }); let n = 0; for (let y = 7; y < 64; y += 8) for (let x = 7; x < 60; x += 8) if (dentro(x, y, 5) && dentro(x + 1, y + 1, 5)) { const on = ((x + y) >> 3) % 2 === q; b.rect(x - 1, y - 1, 4, 4, Q[0]); b.rect(x, y, 2, 2, on ? '#ffffff' : '#ffc860'); if (on) { b.set(x - 1, y, '#fff0b0'); b.set(x + 2, y + 1, '#fff0b0'); b.set(x, y - 1, '#fff0b0'); b.set(x + 1, y + 2, '#fff0b0'); } n++; } return b; });
    const off = f[0].swap(c => C.mix(C.mix(c, '#2a2448', 0.62), '#000010', 0.12)), c = m.mono(Q[1]), lados = [], seg = q => { const r = []; let i = -1; for (let y = 0; y <= 64; y++) { const v = y < 64 && q(y); if (v && i < 0) i = y; else if (!v && i >= 0) { r.push([i, y]); i = -1; } } return r; };
    for (let e = 0; e < 60; e++) { const s0 = seg(y => m.get(e, y) && !(e && m.get(e - 1, y))), s1 = seg(y => m.get(e, y) && !(e < 59 && m.get(e + 1, y))); if (s0.length) lados.push({ e, lado: -1, s: s0 }); if (s1.length) lados.push({ e: e + 1, lado: 1, s: s1 }); }
    a = { f, off, c, lados, cor: C.of(Q[1]), fio: C.of(Q[3]), topo: C.of(Q[4]) }; letC.set(k, a); return a;
  };
  // lateral de uma haste: plano que vai da parede até a frente da letra, no ângulo A (só fatias deixariam frestas na silhueta)
  function ladoLetra(a, q, A, y, r1, on) {
    if ((q.lado < 0 ? A <= 0.01 : A >= -0.01) || abs(A) > 2) return; const sa = sin(A), ca = cos(A), xa = CX + (R * sa * F) / (DC - R * ca), xb = CX + (r1 * sa * F) / (DC - r1 * ca), i0 = max(0, Math.ceil(min(xa, xb) - 0.5)), i1 = min(W, Math.ceil(max(xa, xb) - 0.5)), n = li(A > 0 ? A - 0.9 : A + 0.9), lit = on ? 84 : 0;
    for (let i = i0; i < i1; i++) { const X = i + 0.5 - CX, r = (X * DC) / (F * sa + X * ca), s = F / (DC - r * ca); if (tR.sn[i] > s + 0.002) continue; const u = (r - R) / (RO - R), k = (on ? 0.62 : 0.34) + u * 0.4, fio = r > r1 - 1.6; for (const [v0, v1] of q.s) cspan(i, EYE + (y + v0 - T.ew) * s, EYE + (y + v1 - T.ew) * s, fio && on ? a.fio : a.cor, max(LR[n] * k, lit), max(LG[n] * k, lit), max(LB[n] * k, lit)); }
  }
  // desenha a letra com espessura. o = { on, q (quadro das lâmpadas), dy, rot }
  T.letra = (ch, x, y, w, o = {}) => {
    const a = T.letraArte(ch, o.tom || 0), h = 64, on = o.on !== false, an = abs(T.ang(x)); if (an > 1.75) return;
    const r1 = R + (RO - R) * (o.k === undefined ? 1 : o.k), pas = 5.6;
    if (an < 1.02) for (let r = R + 1; r < r1 - 1; r += pas) T.shell(a.c, x, y, w, h, r, { k: (on ? 0.5 : 0.28) + ((r - R) / (RO - R)) * 0.35, lit: on ? 0.32 : 0 });
    { const c = T.ang(x), hw = w / 2 / RH, L = a.lados, A = q => c - hw + (q.e / 60) * 2 * hw; for (let i = L.length - 1; i >= 0; i--) if (L[i].lado < 0) ladoLetra(a, L[i], A(L[i]), y, r1, on); for (let i = 0; i < L.length; i++) if (L[i].lado > 0) ladoLetra(a, L[i], A(L[i]), y, r1, on); } // da mais longe para a mais perto
    T.slab({ x, y, w, h: 3, r1, top: on ? a.topo : C.of('#5a5478'), front: null, side: null, under: null, lit: on ? 0.8 : 0, part: 'frente' }); T.shell(on ? a.f[o.q || 0] : a.off, x, y, w, h, r1, { lit: on ? 0.95 : 0 });
  };

  /* ---------- MALOTE EXPRESSO: trilho que sobe em espiral em volta da torre ----------
     q = { x0 (onde começa), L (comprimento), Y: altura do mundo a cada unidade, furo: 1 = sem trilho, per: 1 = beirada de buraco }
     Cada coluna da tela é um raio que cruza o piso do trilho da beirada até a parede (ou, fora da silhueta, até sair do outro lado). */
  const TRM = LX(['#3a1e1a', '#6e3a24', '#a8622e', '#dc9a50']), TRA = LX(['#1c2030', '#4a5270', '#8490b0', '#c4d0e6', '#ffffff']), TRV = LX(['#8a1420', '#e83844', '#ffffff']);
  const trR = new Float32Array(9), trS = new Float32Array(9), trA = new Float32Array(9), trY = new Float32Array(9);
  T.trilho = (q, part) => {
    const tO = tab(RO), ew = T.ew, costas = part === 'costas', n = costas ? 8 : 3;
    for (let x = tO.x0; x <= tO.x1; x++) {
      const hit = tR.sn[x] > 0; if (costas === hit) continue; const sg = x + 0.5 > CX ? 1 : -1, ph = abs(PH[x]), Sp = DC * abs(SP[x]), a0 = abs(tO.n[x]), a1 = hit ? abs(tR.n[x]) : abs(tO.f[x]), u0 = T.cx + sg * a0 * RH - q.x0, du = sg * RH;
      for (let j = 0; j <= n; j++) { const a = a0 + ((a1 - a0) * j) / n, r = j === 0 ? RO : min(RO, max(R, Sp / sin(a + ph))); trA[j] = a; trR[j] = (r - R) / (RO - R); trS[j] = F / (DC - r * cos(a)); }
      for (let k = Math.ceil((-u0 - 160) / P); k <= floor((q.L - u0 + 160) / P); k++) {
        const s0 = u0 + k * P, yb = EYE + (q.Y[U.clamp(s0 | 0, 0, q.L)] - ew) * trS[0]; if (yb < -40 || yb > H + 90) continue;
        for (let j = 0; j <= n; j++) trY[j] = EYE + (q.Y[U.clamp((s0 + (trA[j] - a0) * du) | 0, 0, q.L)] - ew) * trS[j];
        if (hit) { const s = s0 + (a1 - a0) * du, y0 = trY[n], h = 17 * trS[n]; if (s >= 0 && s <= q.L && !q.furo[s | 0]) for (let y = max(0, Math.ceil(y0)), e = min(H, y0 + h); y < e; y++) if ((1 - (y - y0) / h) * 18 > B4[(y & 3) * 4 + (x & 3)]) { const di = y * W + x; fb[di] = g.mulPx(fb[di], 150); } } // sombra na parede
        for (let j = n - 1; j >= 0; j--) {
          const yl = trY[j + 1], yp = trY[j], am = (trA[j] + trA[j + 1]) / 2, i = li(sg * am), m = am > PI / 2 ? 1 - T.back : 1, sa = s0 + (trA[j] - a0) * du, sb = s0 + (trA[j + 1] - a0) * du, lum = max(150, ((LR[i] + LG[i] + LB[i]) / 3) * 0.55 + 90) * m, kr = max(lum, LR[i] * m * 0.9), kb = max(lum, LB[i] * m * 0.9);
          if (yp > yl) { const y1 = min(H, Math.ceil(yp - 0.5)), iv = 1 / (yp - yl); for (let y = max(0, Math.ceil(yl - 0.5)); y < y1; y++) { const t = (y + 0.5 - yl) * iv, s = sb + (sa - sb) * t; if (s < 0 || s > q.L) continue; const e = s | 0; if (q.furo[e]) continue; const v = trR[j + 1] + (trR[j] - trR[j + 1]) * t, f = e % 15, c = v > 0.18 && v < 0.3 ? TRA[v < 0.25 ? 4 : 2] : v > 0.7 && v < 0.84 ? TRA[v < 0.78 ? 4 : 2] : f < 8 ? (q.per[e] ? TRV[f < 4 ? 1 : 2] : TRM[f === 0 ? 3 : f < 6 ? 2 : 1]) : TRA[v > 0.9 ? 1 : 0]; fb[y * W + x] = sh(c, kr, lum, kb); } }
          else { const s = (sa + sb) / 2; if (s < 0 || s > q.L || q.furo[s | 0]) continue; const d = 11 * trS[j]; cspan(x, yp + d, yl + d, TRA[0], lum, lum, lum * 1.2); }
        }
        if (s0 < 0 || s0 > q.L || q.furo[s0 | 0]) continue; const e = s0 | 0, s = trS[0], i = li(sg * a0), y0 = trY[0], kr = LR[i], kg = LG[i], kb = LB[i], f = e % 16, dg0 = abs(f - 8) * 0.8; // treliça da beirada
        for (let y = max(0, Math.ceil(y0 - 0.5)), y1 = min(H, Math.ceil(y0 + 12 * s - 0.5)); y < y1; y++) { const v = (y + 0.5 - y0) / s; let c = 0; if (v < 2.6) c = q.per[e] ? TRV[(e >> 2) & 1 ? 1 : 2] : TRA[v < 1.2 ? 4 : 3]; else if (v > 9.6) c = TRA[v < 10.8 ? 3 : 1]; else if (abs(v - 2.8 - dg0) < 1.2 || (e & 63) < 3) c = TRA[2]; else continue; fb[y * W + x] = sh(c, kr, kg, kb); }
      }
    }
  };
  // viga baixa que atravessa o caminho do carrinho (abaixe-se)
  TIPOS.trave = { h: 13, fh: 13, mk(w, fw) {
    const f = new Bmp(fw, 13); zebra(f, 0, 0, fw, 13); f.rect(0, 0, fw, 1, HZ[2]); f.rect(0, 12, fw, 1, HZ[0]); if (fw >= 44) { f.rect((fw >> 1) - 20, 1, 40, 11, '#d82838'); f.rect((fw >> 1) - 20, 1, 40, 1, '#ff8a80'); f.text('ABAIXA', fw >> 1, 3, '#ffffff', { align: 'center', shadow: null }); }
    const t = new Bmp(w, 18); zebra(t, 0, 0, w, 18); t.rect(0, 16, w, 2, HZ[2]); return { front: f, top: t, side: C.of('#c02434'), under: C.of('#5a1420') };
  } };

  /* =========================================================
     5. A PAPELADA: mar de folhas que gira em volta da torre
     ========================================================= */
  const FOLHA = [['#ffffff', '#dfe4f4', '#98a4c8'], ['#fff6d4', '#eed8a0', '#b08c58'], ['#ffdce4', '#eea4ba', '#a85c78'], ['#dcf0ff', '#a4c8ec', '#6080b0']].map(LX), VERM = hx('#d8283c');
  // folha girada com sombra, linhas de texto e carimbo; dá a volta na textura
  function folhaRot(b, cx, cy, ang, w, h, pal, o = {}) {
    const co = cos(ang), si = sin(ang), q = Math.ceil(Math.hypot(w, h) / 2) + 2;
    for (let y = -q; y <= q; y++) for (let x = -q; x <= q; x++) {
      const u = x * co + y * si, v = -x * si + y * co, X = U.mod(floor(cx + x), b.w); let Y = floor(cy + y); if (o.wy) Y = U.mod(Y, b.h); else if (Y < 0 || Y >= b.h) continue; const i = Y * b.w + X;
      if (abs(u) <= w / 2 && abs(v) <= h / 2) { const bx = u + w / 2, by = v + h / 2; let c = pal[0]; if (bx < 1 || by > h - 1.2) c = pal[1]; else if ((by | 0) % 3 === 2 && bx > 2 && bx < w - 2 - ((by * 7) | 0) % 5) c = pal[2]; if (o.car && abs(u) < w * 0.38 && abs(v - 1) < 2.6) c = abs(u) > w * 0.38 - 1.2 || abs(v - 1) > 1.6 ? VERM : (floor(bx) & 1 ? VERM : pal[0]); b.px[i] = c; }
      else if (abs(u - 1.6) <= w / 2 && abs(v - 1.6) <= h / 2 && b.px[i]) b.px[i] = C.mix(b.px[i], '#2e2448', 0.42);
    }
  }
  let papT = null, crT = null;
  KA.art.def('f7:papel', () => { const b = new Bmp(256, 256), r = U.rng(5); b.fill('#8c80a0'); for (let i = 0; i < 330; i++) folhaRot(b, r() * 256, r() * 256, r() * TAU, 15 + r.int(8), 21 + r.int(9), FOLHA[r.chance(0.55) ? 0 : r.int(4)], { wy: true, car: r.chance(0.16) }); return (papT = b); });
  KA.art.def('f7:crista', () => { const b = new Bmp(512, 46), r = U.rng(17); for (let k = 0; k < 3; k++) for (let i = 0; i < 46; i++) { const x = (i + r()) * (512 / 46), y = 22 + k * 9 + sin((x / 512) * TAU * 5 + k) * 4 + r() * 4; folhaRot(b, x, y, (r() - 0.5) * 1.9 + (r.chance(0.3) ? PI / 2 : 0), 14 + r.int(6), 19 + r.int(6), FOLHA[r.chance(0.6) ? 0 : r.int(4)], { car: r.chance(0.14) }); } for (let y = 38; y < 46; y++) for (let x = 0; x < 512; x++) if ((46 - y) * 2 < B4[(y & 3) * 4 + (x & 3)]) b.px[y * 512 + x] = 0; return (crT = b); });
  // folhas soltas: 3 tipos x 4 giros
  KA.art.def('f7:folhas', () => [0, 1, 2].map(k => [0, 1, 2, 3].map(j => { const b = new Bmp(24, 24, 12, 12); folhaRot(b, 12, 12, 0.3 + j * 0.8, 11, 15 * [1, 0.7, 0.35, 0.7][j] + 1, FOLHA[[0, 1, 2][k]], { car: k === 0 }); return b.outline('auto', { k: 0.6 }); })));
  const WS = new Float32Array(256); for (let i = 0; i < 256; i++) WS[i] = sin((i / 256) * TAU);
  // superfície. part: 'costas' (atrás da torre) | 'frente'. L = [r,g,b] em 0..256
  T.papelada = (y, t, part, L) => {
    const dy = max(20, y - T.ew), px = papT.px, RM = 330, rot = T.cx / RH, tras = part === 'costas', y0 = max(0, Math.ceil(EYE + (dy * F) / (DC + RM)));
    for (let Y = y0; Y < H; Y++) {
      const d = (dy * F) / (Y + 0.5 - EYE), Z = DC - d; if (Z < 0 !== tras) continue; const k = d / F, Z2 = Z * Z, fk = U.clamp((d - 420) / 900, 0, 0.45) * 256 | 0;
      let r1 = 0, a1 = 0, ok = -9; // raio e ângulo são contas caras: faz coluna sim, coluna não, e tira a média no meio
      for (let x = 0, di = Y * W; x < W; x++, di++) {
        if (tR.sn[x] > 0 && (tras || d * tR.sn[x] > F)) continue; let r, at;
        if (x & 1 && ok === x + 1) { const X = (x + 1.5 - CX) * k, rn = Math.sqrt(X * X + Z2), an = Math.atan2(X, Z); r = (r1 + rn) * 0.5; at = an - a1 > 3 || a1 - an > 3 ? an : (a1 + an) * 0.5; r1 = rn; a1 = an; ok = x + 2; } else if (!(x & 1) && ok === x + 1) { r = r1; at = a1; ok = x + 2; } else { const X = (x + 0.5 - CX) * k; r = r1 = Math.sqrt(X * X + Z2); at = a1 = Math.atan2(X, Z); ok = x & 1 ? -9 : x + 2; }
        if (tras && r > RM + 14 * WS[(x * 9 + Y * 31) & 255]) continue;
        const a = at + rot, c = px[(((r * 0.92 - t * 0.25) & 255) << 8) | ((a * 163 + r * 0.35 + t * 0.7) & 255)], w = 1 + 0.15 * WS[(a * 244.5 + t * 2.1) & 255] * WS[(r * 1.4 - t * 1.6) & 255];
        const q = sh(c, L[0] * w, L[1] * w, L[2] * w); fb[di] = fk ? g.mixPx(q, T.haze, fk) : q;
      }
    }
  };
  const marola = (x, t) => sin(x * 0.0184 + t * 0.045) * 5 + sin(x * 0.043 - t * 0.06) * 3.5;
  // ONDA GIGANTE (arrancada final): T.vaga = { x, a (altura), w (largura), dir }. A frente é íngreme e as costas descem devagar
  T.vaga = null;
  T.alto = x => { const v = T.vaga; if (!v || v.a < 1) return 0; let d = U.mod(x - v.x, P); if (d > P / 2) d -= P; const w = d * v.dir > 0 ? v.w * 0.62 : v.w * 1.3; return v.a * Math.exp(-(d * d) / (w * w)); };
  T.onda = (x, t) => marola(x, t) - T.alto(x); // altura da onda (a colisão usa a mesma)
  // fundo = true: o outro lado da torre, visto pelas laterais. A onda gigante é uma pilha de cristas, da mais alta para a mais baixa
  T.crista = (y, t, r, L, v = 0.6, k = 1, fundo = false) => {
    const q = tab(r), px = crT.px, n = crT.w, hh = crT.h, N = fundo ? q.f : q.n, SC = fundo ? q.sf : q.sn, ka = r < 200 ? 1 : r < 240 ? 0.86 : 0.64;
    for (let x = q.x0; x <= q.x1; x++) {
      const s = SC[x]; if (!s || (fundo && tR.sn[x] > 0)) continue; const a = N[x] * RH + T.cx, al = T.alto(a) * ka, ya = EYE + (y - 24 + marola(a + r, t) - T.ew) * s; if (fundo && al < 6) continue;
      if (al > 3) for (let e = al, i = 0; e > 2; e -= 17, i++) { const yy = ya - e * s; if (yy > H) continue; const m = k * (1.16 - min(0.34, i * 0.09)); vspan(x, yy, yy + hh * s, px, n, hh, U.mod(a + v * t + i * 61 + (T.vaga ? T.vaga.dir * i * t * 0.5 : 0), n), 0, hh, L[0] * m, L[1] * m, L[2] * m); }
      if (ya > H) continue; vspan(x, ya, ya + hh * s, px, n, hh, U.mod(a + v * t, n), 0, hh, L[0] * k, L[1] * k, L[2] * k);
    }
  };

  /* =========================================================
     6. BICHOS, MÁQUINAS E OBJETOS (modelos 3D fotografados)
     ========================================================= */
  const cor = (c, o) => mat(c, o), EW = KA.human.M.eyeW, PU = KA.human.M.pupil;
  const PENA = cor(['#30364e', '#525c7c', '#7c88aa', '#aeb8d2', '#e2e8f6'], { dither: 0.6 }), PESC = cor(['#1a5a5e', '#2c8c7e', '#62bc9a', '#b4e8c8'], { gloss: 0.4 }), BICO = cor(['#a85a18', '#f0a030', '#ffdc80'], { prio: 1.6 }), GRAV = cor(['#7a0c18', '#d82838', '#ff7a70'], { prio: 1.8 });
  // POMBO SÊNIOR: de gravata. asa = ângulo, voa = patas recolhidas
  const pombo = q => m => {
    m.part(); m.ball(0, 7.4, -0.8, [4.6, 4.8, 6.6], PENA); m.part(); m.limb(0, 7, -6, 0, 6.6, -11.4, 2.5, 1.3, PENA); m.part(); m.limb(0, 9, 3.4, 0, 12.4, 4.8, 3.1, 2.4, PESC); m.part(); m.ball(0, 14.2, 5.4, [3.0, 2.9, 3.2], PENA);
    m.part(); m.limb(0, 13.8, 8, 0, 13.2, 10.6, 1.05, 0.45, BICO); for (const s of [-1, 1]) { m.ball(s * 2.1, 15, 6.6, [1.2, 1.4, 1.1], EW); m.ball(s * 2.55, 15, 7.3, [0.65, 0.85, 0.6], PU); } m.part(); m.limb(0, 10.6, 7, 0, 6.4, 6.8, 0.8, 1.5, GRAV);
    if (!q.voa) for (const s of [-1, 1]) { m.part(); m.limb(s * 1.7, 4, 0, s * 1.8, 0.6, 0.6 + (q.p || 0) * s * 2, 0.65, 0.65, BICO); m.limb(s * 1.8, 0.5, 0, s * 1.8, 0.4, 2.8, 0.6, 0.5, BICO); }
    for (const s of [-1, 1]) { m.part(); if (q.asa === undefined) { m.ball(s * 4.0, 7.8, -1.8, [1.5, 3.6, 5.8], PENA); m.limb(s * 4.2, 6.6, -5, s * 3, 6, -9, 1.6, 0.8, PENA); } else { m.push().tr(s * 3.4, 9.4, -0.6).rz(s * q.asa); m.limb(0, 0, 0.4, s * 6, 0, 0, 2.6, 2.4, PENA, { id: m.pid }); m.limb(s * 6, 0, 0, s * 12.5, 0.4, -2.6, 2.4, 1.0, PENA, { id: m.pid }); m.pop(); } }
  };
  KA.art.def('f7:pombo', () => { const o = { w: 36, h: 32, s: 1.15, yaw: 66, oy: 29 }; return { pousa: [KA.photo(pombo({}), o), KA.photo(m => { m.push().rx(-6); pombo({ p: 1 })(m); m.pop(); }, o)], voa: [58, 18, -34, 10].map(a => KA.photo(pombo({ asa: a, voa: true }), o)) }; });
  // CAPACETE: o equipamento de proteção que se protege sozinho
  const AMAR = cor(['#9a5a08', '#e09818', '#ffcc30', '#ffe878', '#fffbd4'], { gloss: 0.5, shine: 16 }), BOTA = cor(['#2a1810', '#5a3420', '#8a5430', '#b87c48']), ESC = cor(['#141018', '#241c2c', '#3a3048'], { noLine: true });
  const capacete = t => m => { const p = t * TAU, s1 = sin(p); m.push().tr(0, abs(cos(p)) * 1, 0).rz(s1 * 5); m.part(); m.ball(0, 8.6, 0, [8, 4.8, 8.6], ESC); m.part(); m.ball(0, 9.2, 0, [9.2, 8.6, 9.8], AMAR, { paint: (x, y) => (y < 0.02 ? false : null) }); m.part(); m.ball(0, 9.6, 1.6, [10.4, 1.3, 12], AMAR); m.part(); m.limb(0, 17.6, -5, 0, 17.4, 5, 1.3, 1.3, AMAR); for (const s of [-1, 1]) { m.part(); m.ball(s * 2.8, 7.6, 8, [2, 2.3, 1.3], EW); m.ball(s * 2.6, 7.4, 9, [0.9, 1.1, 0.6], PU); } m.pop(); for (const s of [-1, 1]) { m.part(); const z = s * s1 * 4.4; m.limb(s * 3.6, 5.4, 0, s * 3.8, 2.4 + max(0, s * cos(p)) * 1.8, z, 1.8, 1.9, BOTA); m.ball(s * 3.8, 1.5 + max(0, s * cos(p)) * 1.8, z + 1.4, [2.2, 1.5, 3.4], BOTA); } };
  KA.art.def('f7:capacete', () => [0, 1, 2, 3, 4, 5].map(i => KA.photo(capacete(i / 6), { w: 34, h: 30, s: 1.15, yaw: 58, pitch: 4, oy: 27 })));
  // CURRÍCULO VOADOR: aviãozinho de papel
  const PAPM = cor(['#8a94b8', '#c0c8e0', '#eef2fc', '#ffffff'], { dither: 0.3 }), PAPR = cor(['#a03048', '#e0485c', '#ff9098'], { prio: 1.5 });
  KA.art.def('f7:aviao', () => [-14, 0, 14, 0].map((b, i) => KA.photo(m => { m.push().tr(0, 8, 0).rz(b).rx(i & 1 ? 4 : -2); const n = [0, 1, 13], l = [-8.5, 2.4, -9], r = [8.5, 2.4, -9], c = [0, 1, -8], k = [0, -4.4, -9]; m.tri(n, l, c, PAPM, { two: true }); m.part(); m.tri(n, c, r, PAPM, { two: true }); m.part(); m.tri(n, c, k, PAPR, { two: true }); m.pop(); }, { w: 34, h: 24, s: 1.1, yaw: 62, pitch: 16, oy: 18 })));
  // CARIMBO GIGANTE
  const MADC = cor(['#4a2412', '#7e4220', '#b8703a', '#e0a464', '#ffdca8'], { gloss: 0.35, dither: 0.6 }), BORRA = cor(['#5a0814', '#b01428', '#ee3848', '#ff8c84'], { dither: 0.4 });
  KA.art.def('f7:carimbo', () => KA.photo(m => { m.box(0, 3, 0, 38, 6, 17, BORRA); m.part(); m.box(0, 10, 0, 41, 8, 20, MADC); m.part(); m.box(0, 15, 0, 36, 2.4, 16, cor(PAL.metal, { gloss: 0.4 })); m.part(); m.limb(0, 17, 0, 0, 30, 0, 4.4, 3.4, MADC); m.part(); m.ball(0, 35, 0, [7.4, 6.4, 7.4], MADC); }, { w: 52, h: 52, s: 1.05, yaw: 12, pitch: 12, oy: 48 }));
  // GUARDA-CHUVA DESGOVERNADO
  KA.art.def('f7:chuva', () => [0, 1, 2, 3].map(i => KA.photo(m => { const A1 = cor(['#3a1a6a', '#6a38b0', '#a068e4', '#d8b0ff']), A2 = cor(['#a86a10', '#ffc030', '#ffe890']); m.push().tr(0, 18, 0).ry(i * 22.5).rz(6); m.ball(0, 0, 0, [14, 11, 14], A1, { paint: (x, y, z) => (y < 0.05 ? false : floor(((Math.atan2(z, x) + PI) / TAU) * 8) & 1 ? A2 : null) }); m.pop(); m.part(); m.limb(0, 28, 0, 0, 31, 0, 0.9, 0.5, cor(PAL.metal)); m.limb(0, 22, 0, 0, 3, 0, 0.9, 0.9, cor(PAL.metal)); m.part(); m.limb(0, 3, 0, 1.4, 0.8, 0, 1.3, 1.3, MADC, { id: m.pid }); m.limb(1.4, 0.8, 0, 4, 2.6, 0, 1.3, 1.2, MADC, { id: m.pid }); for (const s of [-1, 1]) { m.part(); m.ball(s * 3.6, 23, 12.2, [2.4, 2.8, 1.4], EW); m.ball(s * 3.2, 22.6, 13.4, [1.1, 1.3, 0.7], PU); m.limb(s * 1.4, 25.2, 13.4, s * 6, 27, 11.6, 0.7, 0.6, PU); } }, { w: 42, h: 42, s: 1.12, yaw: 0, pitch: -8, oy: 38 })));
  // clipe de papel gigante: é a mola
  KA.art.def('f7:clipe', () => KA.photo(m => { const Z = cor(['#2a4a8a', '#4a86dc', '#8cc4ff', '#e4f6ff'], { gloss: 0.6, shine: 14 }), p = [[-7, 4], [-7, 17], [-4.5, 21], [0, 22], [4.5, 21], [7, 17], [7, 6], [4.6, 2.4], [0, 1.6], [-3.4, 3.4], [-3.6, 14], [-1.8, 17], [1.8, 17], [3.4, 14], [3.4, 7]]; m.part(); for (let i = 0; i + 1 < p.length; i++) m.limb(p[i][0], p[i][1], i * 0.24 - 1.6, p[i + 1][0], p[i + 1][1], (i + 1) * 0.24 - 1.6, 1.35, 1.35, Z, { id: m.pid }); m.part(); m.box(0, 24.4, 0, 24, 2.8, 12, cor(['#a86a10', '#ffbf30', '#ffe890', '#fffbe0'], { gloss: 0.3 })); }, { w: 34, h: 34, s: 1.05, yaw: 14, pitch: 12, oy: 30 }));
  // CARRINHO DO MALOTE: t = inteiro, f = só a frente (cobre as pernas do Kinhu). Caixa de papelão que cai no trilho
  KA.art.def('f7:carro', () => {
    const VE = cor(['#0a3a30', '#147058', '#2cae7c', '#7ce4ac', '#dcffe8'], { gloss: 0.35, shine: 16 }), OU = cor(['#8a4a08', '#d88a10', '#ffbf30', '#ffe890'], { gloss: 0.4 }), RO1 = cor(['#141828', '#30384e', '#5a6480', '#a4b0cc'], { gloss: 0.4 }), ESC2 = cor(['#0c1a1c', '#142a2a'], { flat: true, prio: 1.2 });
    const t = KA.photo(m => { for (const z of [-9, 10]) for (const s of [-1, 1]) { m.part(); m.cyl(s * 14, 5, z, 5.2, 3, 'z', RO1, OU, { seg: 18 }); } m.part(); m.box(0, 8.4, 0, 42, 3, 18, RO1); m.part(); m.box(0, 17, 0, 46, 15, 22, VE); m.part(); m.box(0, 25.4, 0, 50, 3, 26, OU); m.part(); m.box(0, 27.2, 0, 42, 0.8, 18, ESC2); m.part(); m.ball(24.5, 17, 6, [2.6, 3.4, 3.4], cor(['#e0a040', '#fff0a0', '#ffffff'], { flat: true })); for (const [x, r] of [[-18, 14], [-13, -10], [17, -16]]) { m.part(); m.push().tr(x, 27, -4).rz(r); m.box(0, 4, 0, 8, 11, 0.8, PAPM); m.pop(); } }, { w: 66, h: 52, s: 1, yaw: 0, pitch: 12, oy: 45 });
    for (const s of [-1, 1]) { const X = t.ox + s * 14, Y = 43; t.ellipse(X, Y, 5, 5, '#20202e'); t.ellipse(X, Y, 4, 4, '#5a6480'); t.ellipse(X, Y, 2.4, 2.4, '#ffbf30'); t.set(X - 1, Y - 1, '#fff0a0'); t.set(X - 2, Y - 3, '#a4b0cc'); }
    const yf = 45 - 25, x0 = t.ox; t.rect(x0 - 18, yf + 5, 37, 11, '#fff6de'); t.rect(x0 - 18, yf + 5, 37, 1, '#ffffff'); t.rect(x0 - 18, yf + 15, 37, 1, '#b89868'); t.text('MALOTE', x0 + 1, yf + 7, '#0f5a44', { align: 'center', shadow: null });
    const f = t.clone(); for (let y = 0; y < yf - 1; y++) for (let x = 0; x < f.w; x++) f.px[y * f.w + x] = 0; return { t, f };
  });
  // placas do trilho: [0] pular, [1] abaixar
  KA.art.def('f7:placa', () => [0, 1].map(k => { const b = new Bmp(27, 27, 13, 13); b.fill((x, y) => { const d = abs(x - 13) + abs(y - 13); return d > 13 ? 0 : d > 11 ? C.of('#2a2030') : D.pick(LX(['#e09818', '#ffcc30', '#ffe890']), 0.8 - y / 40, x, y); }); for (let i = 0; i < 6; i++) b.rect(13 - i, k ? 20 - i : 6 + i, i * 2 + 1, 1, '#2a2030'); b.rect(11, k ? 7 : 12, 5, 8, '#2a2030'); return b.outline('#fffbe0'); }));
  KA.art.def('f7:caixa', () => { const PL = cor(['#6a3c1c', '#a86a34', '#d89a58', '#f4c88c'], { dither: 0.4 }), FI = cor(['#c89858', '#f0d8a0', '#fff4d0'], { prio: 1.3 }), b = KA.photo(m => { m.box(0, 9.5, 0, 25, 19, 20, PL); m.part(); m.box(0, 19.4, 0, 6, 0.8, 20.6, FI); m.box(0, 16, 10.4, 6, 7, 0.6, FI); m.part(); m.push().tr(-12, 19.4, 0).rz(24); m.box(-4, 0, 0, 8, 0.8, 19, PL); m.pop(); }, { w: 42, h: 36, s: 1, yaw: 14, pitch: 14, oy: 31 }); b.rect(b.ox - 11, 22, 17, 1, '#c02838'); b.rect(b.ox - 11, 24, 12, 1, '#c02838'); return b; });
  // DRONES. mini = ronda; RH = subchefe
  const LILA = cor(['#4a2058', '#8a3e94', '#c86cc8', '#f0a8e4', '#ffe4fa'], { gloss: 0.35, shine: 18 }), CHUM = cor(['#181828', '#2e3048', '#4c5272', '#7880a4'], { gloss: 0.3 }), HEL = cor(['#7a86a8', '#c0cce0', '#f4f8ff'], { dither: 0.9, noLine: true }), LEDV = cor(['#a01020', '#ff3848', '#ffd0c0'], { flat: true, amb: 0.6, prio: 2.4, noLine: true }), VIDC = cor(['#0a1020', '#1c2c50', '#3c5a94', '#a0d0ff'], { gloss: 0.9, shine: 10 });
  const drone = (k, giro) => m => {
    m.part(); m.ball(0, 0, 0, [12.5, 8.4, 10], LILA, { paint: (x, y) => (y < -0.42 ? CHUM : abs(y - 0.08) < 0.09 ? cor(['#ffffff'], { flat: true }) : null) }); m.part(); m.ball(0, 7.4, 0, [4, 3, 4], LEDV); // sirene
    m.part(); m.cyl(0, -0.6, 8.2, 5.8, 4, 'z', CHUM, CHUM, { seg: 18 }); m.part(); m.ball(0, -0.6, 10, [4.6, 4.6, 2], VIDC); m.ball(0, -0.6, 11.4, [2, 2, 1.2], LEDV); m.ball(-1.6, 1.2, 12, 0.8, cor(['#ffffff'], { flat: true, prio: 3, noLine: true }));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { m.part(); m.limb(sx * 8, 3, sz * 5, sx * 17, 8, sz * 9, 1.8, 1.3, CHUM); m.part(); m.cyl(sx * 17, 10, sz * 9, 1.9, 3, 'y', CHUM); m.part(); const a = giro + (sx + sz) * 0.4, l = 9; m.push().tr(sx * 17, 12, sz * 9); m.limb(-cos(a) * l, 0, -sin(a) * l, cos(a) * l, 0, sin(a) * l, 0.8, 0.8, HEL, { id: m.pid }); m.limb(sin(a) * l, 0, -cos(a) * l, -sin(a) * l, 0, cos(a) * l, 0.6, 0.6, HEL, { id: m.pid }); m.pop(); }
    if (k) { for (const s of [-1, 1]) { m.part(); m.limb(s * 9, -5, 3, s * 13, -12, 6, 1.5, 1.3, CHUM); m.part(); if (s < 0) { m.box(-14, -16.5, 7, 9, 11, 1.4, cor(['#8a5a2a', '#c89050', '#f0c88c'])); m.box(-14, -16.8, 8, 7, 8.6, 0.6, PAPM); } else { m.box(14, -17.6, 7, 9, 3, 5, BORRA); m.box(14, -15, 7, 9, 2.6, 5, MADC); m.limb(14, -14, 7, 14, -11, 7, 1.3, 1.6, MADC); } } }
  };
  KA.art.def('f7:mini', () => [0, 0.8].map(q => KA.photo(drone(0, q), { w: 46, h: 34, s: 0.8, yaw: 0, pitch: 8, oy: 20 })));
  [-64, -32, 0, 32, 64, 180].forEach((y, i) => KA.art.def('f7:drone' + i, () => [0, 0.8].map(q => KA.photo(drone(1, q), { w: 88, h: 78, s: 1.62, yaw: y, pitch: 8, oy: 40 })))); // um ângulo por vez, para a carga não engasgar
  KA.art.def('f7:drone', () => [0, 1, 2, 3, 4, 5].map(i => KA.art.get('f7:drone' + i)));
  // porta de emergência que atravessa a torre
  KA.art.def('f7:porta', () => { const f = new Bmp(40, 58), v = new Bmp(40, 58), Q = LX(['#0c3a24', '#187848', '#34b06c', '#80e8a4', '#d8ffe4']); for (const b of [f, v]) { b.rect(0, 8, 40, 50, dg(R_ALU, (x, y) => 0.8 - y / 90)); b.frame(0, 8, 40, 50, R_ALU[0]); b.roundRect(2, 0, 36, 10, 2, Q[0]); b.rect(4, 1, 32, 8, Q[1]); b.text('SAÍDA', 20, 1, '#e8fff0', { align: 'center', shadow: null }); } f.rect(4, 11, 32, 47, dg(Q, (x, y) => 0.62 - (y - 11) / 100 - (x - 4) / 160)); f.frame(4, 11, 32, 47, Q[0]); f.rect(5, 12, 30, 1, Q[3]); f.rect(5, 12, 1, 45, Q[3]); f.rect(9, 16, 22, 14, '#16304a'); f.rect(10, 17, 20, 12, dg(LX(['#2a6a9a', '#7cc4e4', '#e0faff']), (x, y) => ((x + y) % 9 < 3 ? 0.9 : 0.35))); f.rect(6, 36, 28, 3, R_ALU[4]); f.rect(6, 39, 28, 1, R_ALU[0]); f.rect(8, 44, 24, 9, dg(Q, () => 0.35)); v.rect(4, 11, 32, 47, dg(LX(['#1a1430', '#4a3a58', '#a87c5c', '#ffd88c', '#fff6d0']), (x, y) => 0.95 - abs(x - 20) / 26 - abs(y - 30) / 80)); v.rect(4, 50, 32, 8, dg(LX(['#3a2c40', '#6a5060', '#a88470']), (x, y) => (y - 48) / 9)); const alta = b => { const n = new Bmp(40, 60); n.paste(b, 0, 2); n.rect(0, 0, 40, 10, 0); n.roundRect(1, 0, 38, 12, 2, Q[0]); n.rect(3, 1, 34, 10, Q[1]); n.rect(3, 1, 34, 1, Q[2]); n.text('SAÍDA', 20, 3, '#ffffff', { align: 'center', shadow: null }); return n; }; return { f: alta(f), v: alta(v) }; }); // a placa tem lugar para o acento
  KA.art.def('f7:cartaz', () => { const b = new Bmp(58, 66); b.fill(dg(LX(['#c84888', '#ff8cb4', '#ffd0dc']), (x, y) => 0.9 - y / 90)); b.frame(0, 0, 58, 66, '#5e2050'); b.frame(1, 1, 56, 64, '#fff4f0'); b.ball(29, 20, 12, 12, LX(['#e08a10', '#ffcf40', '#fff0a0']), { amb: 0.5 }); b.rect(24, 15, 2, 4, '#3a2010'); b.rect(32, 15, 2, 4, '#3a2010'); for (let i = -6; i <= 6; i++) b.set(29 + i, 26 - Math.round((i * i) / 12), '#3a2010'); b.rect(3, 37, 52, 25, '#6a1a48'); b.rect(3, 37, 52, 1, '#ffd0dc'); b.rect(3, 61, 52, 1, '#3e0c2c'); b.text('SORRIA!', 29, 40, '#fff070', { align: 'center', shadow: null }); b.text('É META.', 29, 51, '#ffffff', { align: 'center', shadow: null }); return b; });
  KA.art.def('f7:brilho', () => { const n = 64, b = new Bmp(n, n, n >> 1, n >> 1); b.fill((x, y) => { const d = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), q = floor(Math.pow(max(0, 1 - d), 2) * 10 + B4[(y & 3) * 4 + (x & 3)] / 16); return q > 0 ? C.mk(q * 22, q * 17, q * 9) : 0; }); return b; });

  /* ---------- Kinhu de mochila (com a Farofa espiando) ---------- */
  const DG = cor(PAL.dog, { dither: 0.6 }), DW = cor(['#b89878', '#e0c8a8', '#f8ecd8', '#ffffff'], { dither: 0.5 }), EAR = cor(['#4e2a14', '#7c481e', '#a86a30', '#cc9050']), NZ = cor(['#120c10', '#2a2024', '#5a4a50'], { prio: 2, noLine: true }), MOCH = cor(['#1c4a6a', '#2a7a9a', '#50b0c8', '#a0e8f0']);
  KA.look.kinhu7 = Object.assign({}, KA.look.kinhu, { torsoFn: m => {
    m.part(); m.ball(0, 6.4, -8.4, [5.4, 6.2, 3.8], MOCH); m.part(); m.ball(0, 4.2, -11.2, [3.6, 2.8, 1.8], MOCH); m.push().tr(0, 14.6, -10.4).ry(28); m.part(); m.ball(0, 0, 0, [4.4, 4.1, 4.2], DG); m.limb(0, -1.2, 2.4, 0, -1.5, 5.6, 2.3, 1.8, DW, { id: m.pid }); m.ball(0, -0.4, 7.2, [1.3, 1.1, 1], NZ); m.part(); for (const s of [-1, 1]) m.ball(s * 1.9, 1, 3.6, [1, 1.2, 0.9], PU);
    for (const s of [-1, 1]) { m.part(); m.limb(s * 3.2, 3, -0.4, s * 5, -1, 0, 1.7, 1.2, EAR, { id: m.pid }); } m.pop();
  } }); delete KA.look.kinhu7._full;

  /* ---------- quem trabalha perto da janela ----------
     [sala 0..6, andar 0..2] da textura de dentro, por trecho; só entram pessoas que aparecem num vão de fora */
  T.PESSOAS = { 0: [[0, 0], [2, 0], [4, 0], [5, 1], [1, 1], [3, 2], [6, 2], [0, 2]], 1: [[0, 0], [6, 2]], 2: [[0, 0], [1, 0], [3, 0], [5, 0], [2, 1], [3, 1], [6, 1], [0, 2]], 4: [[0, 0], [1, 1]], 5: [[1, 0], [3, 0], [0, 1], [2, 2], [6, 2]] };
  // balão de gibi preso num ponto da tela. k 0..1 = abrindo
  T.balao = (s, x, y, k) => {
    const w = KA.font.width(s) + 12, h = 15, X = U.clamp(Math.round(x - w / 2), 20, W - w - 6), hh = Math.round(h * k), ww = Math.round(w * (0.6 + 0.4 * k)), x0 = X + ((w - ww) >> 1), y0 = Math.round(y - 7 - hh); if (hh < 3) return;
    g.rect(x0 + 1, y0 - 1, ww - 2, hh + 2, '#2a2038'); g.rect(x0 - 1, y0 + 1, ww + 2, hh - 2, '#2a2038'); g.rect(x0, y0, ww, hh, '#2a2038'); g.rect(x0 + 1, y0, ww - 2, hh, '#ffffff'); g.rect(x0, y0 + 1, ww, hh - 2, '#ffffff'); g.rect(x0 + 1, y0 + hh - 2, ww - 2, 1, '#ccd4ea');
    const px = U.clamp(Math.round(x), X + 7, X + w - 8); for (let i = 0; i < 6; i++) { const q = 5 - i; g.rect(px - (q >> 1) - 1, y0 + hh + i, q + 2, 1, '#2a2038'); if (q) g.rect(px - (q >> 1), y0 + hh + i - (i ? 0 : 1), q, 1, '#ffffff'); }
    if (k >= 1) g.text(s, X + 6, y0 + 4, '#2a2038', { shadow: null });
  };

  /* ---------- lista de carga ---------- */
  T.arte = ['out1', 'in1a', 'in1b', 'in1c', 'in1', 'out2', 'out3', 'in3', 'out4', 'in4', 'out7', 'in7', 'carro', 'caixa', 'placa', 'out5', 'out6', 'in6', 'papel', 'crista', 'folhas', 'pombo', 'capacete', 'aviao', 'carimbo', 'chuva', 'clipe', 'mini', 'drone0', 'drone1', 'drone2', 'drone3', 'drone4', 'drone5', 'drone', 'porta', 'cartaz', 'brilho', 'band', 'balde', 'seta', 'ventil', 'neide', 'casa'].map(n => 'f7:' + n);

  /* ---------- miudezas: bandeira, balde, avisos ---------- */
  // bandeira: [0] caída, [1..4] tremulando para a direita
  KA.art.def('f7:band', () => { const Q = LX(['#7a1420', '#d02c38', '#ff6a50', '#ffd0a0']), Y = LX(['#a86a10', '#ffc030', '#fff0a0']), r = []; for (let k = 0; k < 5; k++) { const b = new Bmp(38, 40, 3, 36); if (!k) { for (let y = 0; y < 22; y++) for (let x = 0; x < 7; x++) b.set(3 + x + (sin(y * 0.4) > 0.6 ? 1 : 0), 6 + y, D.pick(y % 11 < 5 ? Q : Y, 0.9 - x / 9, x, y)); } else for (let x = 0; x < 30; x++) { const p = x * 0.36 - k * PI / 2, o = sin(p) * (1 + x * 0.09), c = cos(p); for (let y = 0; y < 15; y++) b.set(4 + x, Math.round(7 + y + o), D.pick(y < 5 || y > 9 ? Q : Y, 0.62 + c * 0.3 - y / 60, x, y)); } b.outline('auto', { k: 0.6 }); b.rect(1, 3, 2, 34, dg(MT, (x) => 1 - (x - 1) * 0.6)); b.rect(0, 1, 4, 3, PAL.gold); r.push(b); } return r; });
  KA.art.def('f7:balde', () => [0, 1].map(k => KA.photo(m => { const Z = cor(['#14305e', '#2456a4', '#3a86dc', '#a4d4ff'], { gloss: 0.5 }), AG = cor(['#2a8ac8', '#70d0f4', '#e8ffff'], { flat: true }); m.push().tr(0, 8, 0).rz(k ? 24 : -18); m.cyl(0, 0, 0, 7.4, 13, 'y', Z, Z, { seg: 16 }); m.part(); m.cyl(0, 6.4, 0, 8, 1.6, 'y', cor(PAL.metal), cor(PAL.metal), { seg: 16 }); m.part(); m.cyl(0, 7.4, 0, 6.6, 0.8, 'y', AG, AG, { seg: 16 }); m.pop(); }, { w: 30, h: 30, s: 1.1, yaw: 20, pitch: 20, oy: 26 })));
  // seta de perigo que entra pelo canto da tela
  KA.art.def('f7:seta', () => { const b = new Bmp(24, 22, 0, 11); for (let y = 0; y < 22; y++) { const w = 22 - abs(y - 10.5) * 1.9; for (let x = 0; x < w; x++) { const i = min(x, 0), bd = x > w - 3 || y < 1 || y > 20; b.set(23 - x + i, y, bd ? '#ffffff' : y < 11 ? '#ff5a48' : '#d02030'); } } b.rect(18, 1, 5, 20, '#d02030'); b.rect(14, 6, 3, 6, '#ffffff'); b.rect(14, 14, 3, 3, '#ffffff'); return b.outline(PAL.out); });
  // relâmpago de vento: risca do ar em espiral na torre
  T.risco = (x, y, r, c, a) => { const p = T.proj(x, y, r), q = T.proj(x - a, y, r); if (p.hid || q.hid || p.back !== q.back) return; g.line(p.x, p.y, q.x, q.y, c, p.back ? 0.35 : 0.7); };
  // cabo de aço vertical preso no ponto x, de y0 até y1
  T.cabo = (x, y0, y1, r, c = '#2a3048', c2 = '#a8b4cc') => { const p = T.proj(x, y0, r), q = T.proj(x, y1, r); if (p.hid) return; const a = max(0, floor(min(p.y, q.y))), b = min(H, max(p.y, q.y)); if (b > a) { g.rect(Math.round(p.x), a, 1, b - a, c); if (p.s > 0.95) g.rect(Math.round(p.x) + 1, a, 1, b - a, c2); } };
  // alvo no chão da torre (elipse pontilhada que pisca)
  T.alvo = (x, y, raio, t, k = 1) => { const n = 26; for (let i = 0; i < n; i++) { if (((i + (t >> 2)) & 3) === 0) continue; const a = (i / n) * TAU, q = T.proj(x + cos(a) * raio * k, y, RH + sin(a) * 13 * k); if (q.back) continue; const c = (t >> 3) & 1 ? '#ffffff' : '#ff3040'; g.rect(Math.round(q.x) - 1, Math.round(q.y) - 1, 3, 2, '#5a0814'); g.rect(Math.round(q.x), Math.round(q.y) - 1, 2, 1, c); } };
  // sombra pequena no piso
  T.pe = (x, y, w, k = 0.5) => { const q = T.proj(x, y, RH); if (q.back) return; g.oval(q.x, q.y + 1, (w / 2) * q.s, max(1.5, w * 0.09), '#1a1030', { alpha: k }); };

  /* =========================================================
     7. FACHADAS DOS OUTROS TRECHOS
     Cada trecho tem material, cor e piada próprios. Pixels com alfa
     parcial são vidro (mostram a sala do fundo em paralaxe).
     ========================================================= */
  const disco = (b, x, y, r, c) => b.ellipse(x, y, r, r, c);
  const LF = 448, vao = (b, x, y, w, h, cor0, a0, a1) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = (i * 0.9 + j + x * 0.37) % 74, st = d < 11 || (d > 16 && d < 19), k = j / h; b.px[(y + j) * LF + ((x + i) % LF)] = A(D.pick(cor0, 0.9 - k * 0.75 + (st ? 0.3 : 0), x + i, y + j), st ? a1 : a0 + (1 - k) * 26); } for (let i = 0; i < w; i++) for (let j = 0; j < 6; j++) if ((6 - j) * 3 > B4[(j & 3) * 4 + ((x + i) & 3)]) b.px[(y + j) * LF + ((x + i) % LF)] = A('#0c1228', 170); for (let j = 0; j < h; j++) for (let i = 0; i < 3; i++) if ((3 - i) * 5 > B4[(j & 3) * 4 + (i & 3)]) b.px[(y + j) * LF + ((x + i) % LF)] = A('#0c1228', 170); };
  const mold = (b, x, y, w, h, q, e = 3) => { b.rect(x - e, y - e, w + e * 2, e, q[4]); b.rect(x - e, y - e, w + e * 2, 1, q[5] || q[4]); b.rect(x - e, y - 1, w + e * 2, 1, q[1]); b.rect(x - e, y, e, h, q[3]); b.rect(x - e, y, 1, h, q[5] || q[4]); b.rect(x - 1, y, 1, h, q[1]); b.rect(x + w, y, e, h, q[2]); b.rect(x + w + e - 1, y, 1, h, q[1]); b.rect(x - e - 1, y + h, w + e * 2 + 2, e, q[4]); b.rect(x - e - 1, y + h, w + e * 2 + 2, 1, q[5] || q[4]); b.rect(x - e - 1, y + h + e, w + e * 2 + 2, 1, q[0]); };
  const placa = (b, s, x, y, bg, fg, bd) => { const w = KA.font.width(s) + 8; b.rect(x - (w >> 1) - 1, y - 1, w + 2, 13, bd); b.rect(x - (w >> 1), y, w, 11, bg); b.text(s, x, y + 2, fg, { align: 'center', shadow: null }); };

  // frase larga para parede curva: traço de pé com 2 px e letras afastadas, para sobrar letra quando a curva espreme as colunas
  const frase = (b, s, cx, y, cor, luz) => { const lg = c => (c === 'M' ? 9 : KA.font.width(c) + 3); let w = 0; for (const c of s) w += lg(c); let x = Math.round(cx - (w - 2) / 2); for (const c of s) { if (c === 'M') { for (const [d, q] of luz ? [[1, luz], [0, cor]] : [[0, cor]]) { b.rect(x + d, y + d, 2, 7, q); b.rect(x + 5 + d, y + d, 2, 7, q); b.rect(x + 2 + d, y + 1 + d, 1, 2, q); b.rect(x + 4 + d, y + 1 + d, 1, 2, q); b.rect(x + 3 + d, y + 2 + d, 1, 2, q); } x += 9; continue; } /* o M engrossado viraria um borrão */ if (luz) { b.text(c, x + 1, y + 1, luz, { shadow: null }); b.text(c, x + 2, y + 1, luz, { shadow: null }); } b.text(c, x, y, cor, { shadow: null }); b.text(c, x + 1, y, cor, { shadow: null }); x += KA.font.width(c) + 3; } };

  /* ---------- 2. ANDAIMES: a reforma que nunca acaba ---------- */
  KA.art.def('f7:out2', () => {
    const b = new Bmp(LF, AFORA * 3), r = U.rng(23), J = LX(['#2e2846', '#4a4064', '#685a80', '#8a7898', '#b09cb4', '#d4c4cc']), CC = LX(['#4a4866', '#6c6a88', '#908ea8', '#b4b2c6', '#d6d4e0', '#f0eef4']), MA = LX(['#5a4038', '#8a6048', '#b88860', '#dcb488', '#f4d8b0', '#fff0d4']), VD = LX(['#2a6a9a', '#4a9cc4', '#8ccce0', '#d0f0f8']);
    b.fill((x, y) => { const l = floor(y / 6), q = (x + (l & 1) * 7) % LF, my = y % 6; if (q % 14 === 13 || my === 5) return J[1]; return D.pick(J, 0.38 + U.hash2(floor(q / 14), l, 7) * 0.24 + (my === 0 ? 0.17 : 0) - my * 0.02, x, y); });
    for (let j = 0; j < 3; j++) { const y = j * AFORA; b.rect(0, y, LF, 13, dg(CC, (x, q) => 0.92 - ((q - y) / 13) * 0.6 + (U.noise(x / 9, q / 3, 3) - 0.5) * 0.2)); b.rect(0, y, LF, 1, CC[5]); b.rect(0, y + 13, LF, 1, J[0]); b.rect(0, y + 14, LF, 1, J[0]);
      for (let i = 0; i < 7; i++) { const x = i * 64, k = (i + j * 3) % 7;
        if (k === 0 || k === 3 || k === 5) { vao(b, x + 13, y + 28, 40, 44, VD, 62, 128); mold(b, x + 13, y + 28, 40, 44, MA); b.rect(x + 32, y + 28, 2, 44, MA[3]); b.rect(x + 34, y + 28, 1, 44, MA[0]); // janela ensaboada
          for (let n = 0; n < 26; n++) { const X = x + 15 + r.int(35), Y = y + 30 + Math.round(r() * r() * 34), R1 = 1 + r.int(3); for (let q = -R1; q <= R1; q++) for (let p = -R1; p <= R1; p++) if (q * q + p * p <= R1 * R1 && X + p < x + 53 && X + p > x + 12 && Y + q < y + 72) b.px[(Y + q) * LF + X + p] = A(p + q < 0 ? '#ffffff' : '#d4ecf8', 210); } if (k === 3) for (let q = 0; q < 40; q++) for (const X of [x + 13 + q, x + 52 - q]) for (let p = 0; p < 2; p++) b.px[(y + 30 + q + p) * LF + X] = C.of('#f0e0a0'); }
        else if (k === 1) { for (let q = 20; q < 88; q++) for (let p = 5; p < 59; p++) { const f = sin(p * 0.55 + sin(q * 0.06) * 1.4), v = 0.55 + f * 0.35; b.px[(y + q) * LF + x + p] = A(D.pick(CC, v + 0.1, p, q), f > 0.5 ? 236 : 178); } b.rect(x + 5, y + 19, 54, 2, CC[5]); for (const p of [8, 24, 40, 55]) b.rect(x + p, y + 17, 2, 5, '#ffbf30'); } // lona plástica
        else if (k === 2) { for (let q = 15; q < 92; q++) for (let p = 0; p < 64; p++) if ((p + q) % 4 === 0 || (p - q + 400) % 4 === 0) b.set(x + p, y + q, C.mix(b.get(x + p, y + q), '#3c9a78', 0.62)); b.rect(x, y + 50, 64, 1, '#7cd0a8'); } // tela de proteção
        else if (k === 4) { b.rect(x + 2, y + 16, 60, 74, (X, Y) => { const w = floor((X - x) / 10), lim = 34 + ((w * 37) % 5) * 8; return Y - y > lim + 16 ? b.get(X, Y) : D.pick(LX(['#8a78b8', '#b0a0dc', '#d4c8f4', '#f0eaff']), 0.6 + ((X - x) % 10 < 2 ? 0.3 : 0) - (Y - y) / 260, X, Y); }); if (j !== 1) { b.rect(x + 7, y + 29, 50, 26, '#5a4a8a'); b.rect(x + 8, y + 30, 48, 24, '#fffbe8'); b.rect(x + 8, y + 30, 48, 1, '#ffffff'); [['TINTA', 'FRESCA'], [], ['DEMÃO', '1 DE 9']][j].forEach((s, i) => b.text(s, x + 32, y + 33 + i * 10, '#4a2a7a', { align: 'center', shadow: null })); continue; } disco(b, x + 32, y + 42, 11, '#ffd860'); b.rect(x + 27, y + 38, 2, 4, '#4a3010'); b.rect(x + 35, y + 38, 2, 4, '#4a3010'); for (let p = -5; p < 6; p++) b.set(x + 32 + p, y + 49 - Math.round((p * p) / 9), '#4a3010'); } // pintura pela metade
        else { placa(b, 'EM OBRAS', x + 32, y + 34, '#ffbf30', '#2a2030', '#2a2030'); placa(b, 'HÁ 12 ANOS', x + 32, y + 50, '#fff6de', '#a8301c', '#2a2030'); for (let n = 0; n < 4; n++) { const X = x + 8 + r.int(44), Y = y + 70 + r.int(3) * 6; b.rect(X, Y, 12, 5, J[0]); } } } }
    // tubos do andaime
    for (let i = 0; i < 7; i++) { for (let p = 0; p < 4; p++) b.rect(i * 64 + p, 0, 1, b.h, [MT[4], MT[3], MT[1], MT[0]][p]); for (let j = 0; j < 3; j++) { const y = j * AFORA + 82; b.rect(i * 64 - 2 < 0 ? 0 : i * 64 - 2, y - 2, 8, 7, '#e08a20'); b.rect(i * 64, y - 2, 6, 1, '#ffd070'); b.rect(i * 64, y + 4, 6, 1, '#8a4a08'); } }
    for (let j = 0; j < 3; j++) { const y = j * AFORA + 82; for (let q = 0; q < 3; q++) for (let x = 0; x < LF; x++) if (x % 64 > 5) b.px[(y + q) * LF + x] = MT[[4, 2, 0][q]]; }
    return T.mips(b);
  });

  /* ---------- 3. RH: lilás, cortinas e frases motivacionais ---------- */
  KA.art.def('f7:out3', () => {
    const b = new Bmp(LF, AFORA * 3), Q = LX(['#4e3a7c', '#7258a4', '#9a80cc', '#bea8e6', '#dccff6', '#f8f2ff']), VR = LX(['#7a5ab0', '#b08cd8', '#e0c0f0', '#ffe8fc']), PK = LX(['#a83a78', '#e0689c', '#ff9cc0', '#ffd4e0']), CO = LX(['#8470b4', '#ac9cd8', '#d8ccf4', '#fbf6ff']), FR = ['SOMOS UMA FAMÍLIA', 'VISTA A CAMISA', 'SEGUNDOU! ♥', 'FEEDBACK É PRESENTE', 'ABRACE A MUDANÇA', 'GRATIDÃO ♥'];
    b.fill((x, y) => { const X = x % 16, Y = (y + (floor(x / 16) & 1) * 8) % 16, hrt = Y > 3 && Y < 10 && ((Y < 6 && ((X > 3 && X < 7) || (X > 7 && X < 11))) || (Y >= 6 && abs(X - 7) <= 9 - Y)); return D.pick(Q, 0.5 + (hrt ? 0.12 : 0) + (U.hash2(x >> 2, y >> 2, 2) - 0.5) * 0.05, x, y); });
    for (let j = 0; j < 3; j++) { const y = j * AFORA; b.rect(0, y, LF, 18, dg(Q, (x, q) => 1.02 - ((q - y) / 18) * 0.5)); b.rect(0, y, LF, 2, Q[5]); b.rect(0, y + 16, LF, 1, Q[1]); b.rect(0, y + 17, LF, 2, Q[3]); b.rect(0, y + 17, LF, 1, Q[5]); b.rect(0, y + 19, LF, 2, Q[0]);
      for (let i = 0; i < 2; i++) frase(b, FR[(j * 2 + i) % 6], i * 224 + 112 + j * 20, y + 5, '#8c1e60', '#ffffff');
      for (let i = 0; i < 7; i++) { const x = i * 64 + 10, w = 44, h = 52, Y = y + 28; vao(b, x, Y, w, h, VR, 56, 120); // janela com cortina
        for (let q = 0; q < h; q++) for (let p = 0; p < w; p++) { const a = min(p, w - 1 - p), k = q / h, lim = k < 0.6 ? 11 - k * 11 : 4.4 + (k - 0.6) * 9; if (a < lim) b.px[(Y + q) * LF + x + p] = D.pick(CO, 0.5 + sin(a * 1.7) * 0.36 + (p < w / 2 ? 0.12 : -0.1), p, q); else if (q < 6 + abs(sin((p / w) * PI * 4)) * 2) b.px[(Y + q) * LF + x + p] = D.pick(CO, 0.55 + cos(p * 0.8) * 0.3 - q / 30, p, q); } for (const p of [2, w - 7]) b.rect(x + p, Y + 31, 5, 2, '#ffe070');
        mold(b, x, Y, w, h, Q, 4); b.rect(x - 4, Y + h + 4, w + 8, 5, '#b8603c'); b.rect(x - 4, Y + h + 4, w + 8, 1, '#ffb088'); for (let p = 0; p < w + 6; p += 3) { const c = ['#ffe070', '#ff7aa8', '#ffffff'][(p + i) % 3]; b.rect(x - 3 + p, Y + h + 2 - (p % 2), 2, 2, c); b.set(x - 2 + p, Y + h + 3, '#4c9c46'); } } }
    return T.mips(b);
  });
  KA.art.def('f7:in3', () => { // salas do RH: puff, cartazes e a hora do abraço
    const b = new Bmp(392, 266), r = U.rng(9), PC = ['#ffc8d8', '#d8c8f4', '#ffe0b8', '#c8e8dc'], PE = [[0, 0, 'talk', -50, 0, 'cida'], [1, 0, 'sit', 60, 7], [3, 0, 'cheer', 0, 14], [5, 0, 'hold', 30, 22], [2, 1, 'cheer', -20, 18], [3, 1, 'scream', 20, 25], [6, 1, 'talk', 50, 11], [0, 2, 'cheer', 10, 6], [4, 2, 'sleep', 60, 29]];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const y = Math.round(j * 88.67), h = Math.round((j + 1) * 88.67) - y, q = new Bmp(56, h), f = h - 7, k = (i * 3 + j * 2) % 5; sala(q, 0, 0, 56, h, { par: PC[(i + j) % 4], chao: ['#a86a8c', '#8a6cb0', '#b0806a'][j] }); if (k === 0) { for (const [x, c] of [[8, '#ff8130'], [34, '#48c058']]) { q.ellipse(x + 7, f - 6, 11, 8, c); q.ellipse(x + 5, f - 9, 6, 3, C.mix(c, '#ffffff', 0.4)); } } else if (k === 1) { movel.sofa(q, 10, f); q.rect(16, 18, 24, 16, '#ffffff'); q.text('♥', 28, 23, '#e23040', { align: 'center', shadow: null }); } else if (k === 2) { movel.planta(q, 10, f, r); movel.quadro(q, 18, f - 4, r); } else if (k === 3) { movel.mesa(q, 18, f, r); } else { q.rect(12, 16, 32, 22, '#fff6de'); q.rect(12, 16, 32, 5, '#e23040'); for (let n = 0; n < 12; n++) q.rect(15 + (n % 6) * 5, 24 + floor(n / 6) * 6, 3, 3, n === 7 ? '#e23040' : '#b0a890'); movel.planta(q, 46, f, r); } ACESO(q); b.paste(q, i * 56, y); }
    for (const [i, j, an, yaw, n, lk] of PE) cola(b, ACESO(gente(n, an, yaw, 1, lk ? KA.look[lk] : undefined)), i * 56 + 28, Math.round(j * 88.67) + 82); return b;
  });

  /* ---------- 4. VENTANIA: andar das máquinas ---------- */
  KA.art.def('f7:out4', () => {
    const b = new Bmp(LF, AFORA * 3), r = U.rng(61), Q = LX(['#14202e', '#22384a', '#345468', '#4c7486', '#74a0a8', '#b8dcd8']), VD = LX(['#1c5a5a', '#38908a', '#80d0b8', '#dcfff0']), CB = LX(['#5a2a18', '#96482a', '#d07a44', '#f4b480']);
    b.fill((x, y) => { const X = x % 64, Y = y % 46; let v = 0.48 - (Y / 46) * 0.16 + (U.noise(x / 14, y / 10, 4) - 0.5) * 0.16; if (X === 0 || Y === 0) v = 0.12; else if (X === 1 || Y === 1) v = 0.78; return D.pick(Q, v, x, y); });
    for (let j = 0; j < 3; j++) { const y = j * AFORA; for (let q = 0; q < 8; q++) for (let x = 0; x < LF; x++) b.px[(y + q) * LF + x] = q === 0 ? Q[5] : q === 7 ? Q[0] : ((x + q) >> 3) & 1 ? C.of(q < 3 ? '#ffd860' : '#e09818') : C.of('#2a2434');
      for (let i = 0; i < 7; i++) { const x = i * 64, k = (i * 2 + j * 3) % 7;
        if (k === 0 || k === 4) { b.rect(x + 8, y + 18, 48, 62, Q[0]); for (let q = 0; q < 15; q++) { const Y = y + 20 + q * 4; b.rect(x + 10, Y, 44, 2, Q[4]); b.rect(x + 10, Y, 44, 1, Q[5]); b.rect(x + 10, Y + 2, 44, 1, Q[2]); } b.frame(x + 8, y + 18, 48, 62, Q[3]); } // veneziana
        else if (k === 1) { disco(b, x + 32, y + 50, 25, Q[4]); disco(b, x + 32, y + 50, 23, Q[1]); for (let q = -21; q <= 21; q++) for (let p = -21; p <= 21; p++) if (p * p + q * q <= 441) b.px[(y + 50 + q) * LF + x + 32 + p] = A(D.pick(VD, 0.5 - q / 60, p, q), 96); for (let a = 0; a < 8; a++) rebite(b, x + 32 + Math.round(cos((a * PI) / 4) * 24) - 1, y + 50 + Math.round(sin((a * PI) / 4) * 24) - 1, Q); b.rect(x + 31, y + 28, 2, 44, Q[3]); b.rect(x + 10, y + 49, 44, 2, Q[3]); } // escotilha
        else if (k === 2 || k === 5) { for (const [px, w, c] of [[8, 10, CB], [24, 14, Q.slice(1)], [44, 9, CB]]) { for (let p = 0; p < w; p++) for (let q = 9; q < 92; q++) b.px[(y + q) * LF + x + px + p] = D.pick(c, 0.95 - abs(p - w * 0.3) / w * 1.1, p, q); for (const q of [24, 66]) { b.rect(x + px - 2, y + q, w + 4, 6, c[1]); b.rect(x + px - 2, y + q, w + 4, 1, c[3]); b.rect(x + px - 2, y + q + 5, w + 4, 1, c[0]); } } disco(b, x + 31, y + 48, 7, '#e8f0f0'); disco(b, x + 31, y + 48, 5, '#ffffff'); b.line(x + 31, y + 48, x + 34, y + 45, '#e23040'); } // canos e manômetro
        else if (k === 3) { b.rect(x + 3, y + 22, 60, 24, '#14202e'); b.rect(x + 4, y + 23, 58, 22, '#ffd860'); b.rect(x + 4, y + 23, 58, 1, '#fff4b0'); frase(b, 'NÃO', x + 33, y + 25, '#2a2030'); frase(b, 'ASSOPRE', x + 33, y + 35, '#2a2030'); vao(b, x + 12, y + 50, 40, 26, VD, 90, 140); mold(b, x + 12, y + 50, 40, 26, Q, 3); }
        else { vao(b, x + 10, y + 26, 44, 48, VD, 84, 140); mold(b, x + 10, y + 26, 44, 48, Q, 3); b.rect(x + 10, y + 49, 44, 2, Q[4]); } } for (let i = 0; i < 28; i++) rebite(b, i * 16 + 6, y + 12, Q); }
    for (let i = 0; i < 40; i++) { const x = r.int(LF), y = r.int(3) * AFORA + 8 + r.int(3) * 28, h = 4 + r.int(14); for (let q = 0; q < h; q++) { const c = b.get(x, y + q); if (c >>> 24 === 255 && r.chance(0.8)) b.set(x, y + q, C.mix(c, '#a8562a', 0.35)); } } // ferrugem
    return T.mips(b);
  });
  KA.art.def('f7:in4', () => { // casa de máquinas: caldeiras, LEDs e vapor
    const b = new Bmp(392, 266), r = U.rng(31), Q = LX(['#0e1826', '#1c3040', '#2e5060', '#4a7c84']); b.fill(dg(Q, (x, y) => 0.5 - ((y % 88.67) / 88) * 0.36 + (x % 56 < 2 ? -0.3 : 0)));
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const x = i * 56, y = Math.round(j * 88.67), f = y + 84, k = (i + j * 2) % 4; b.rect(x, f - 3, 56, 7, Q[1]); b.rect(x, f - 3, 56, 1, Q[3]); if (k < 2) { b.rect(x + 8, y + 16, 40, f - y - 19, '#16202e'); b.frame(x + 8, y + 16, 40, f - y - 19, Q[3]); for (let q = 0; q < 8; q++) for (let p = 0; p < 7; p++) if (r.chance(0.72)) b.rect(x + 12 + p * 5, y + 20 + q * 7, 2, 2, A(r.pick(['#50ff90', '#50ff90', '#ffd040', '#ff5040', '#60d0ff']), 254)); } else if (k === 2) { b.ellipse(x + 28, f - 26, 20, 24, '#7a4a3a'); b.ellipse(x + 24, f - 32, 12, 14, '#a86a4c'); disco(b, x + 28, f - 20, 8, A('#ff9030', 254)); disco(b, x + 28, f - 18, 5, A('#ffe880', 254)); } else { for (let q = 0; q < 4; q++) { b.rect(x, y + 18 + q * 14, 56, 5, Q[2]); b.rect(x, y + 18 + q * 14, 56, 1, Q[3]); } } b.rect(x + 20, y + 8, 16, 2, A('#c0ffe8', 254)); }
    return b;
  });

  /* ---------- 4b. CENTRAL DE MALOTES: tijolo, escaninhos e tubos de latão (é por aqui que passa o trilho) ---------- */
  KA.art.def('f7:out7', () => {
    const b = new Bmp(LF, AFORA * 3), r = U.rng(77), Q = LX(['#3a1420', '#6a2430', '#963c3c', '#bc5c4a', '#dc8a64', '#f8c898']), CR = LX(['#6a4a48', '#a88068', '#dcb890', '#f8e4bc', '#fffbe8']), LA = LX(['#6a3a08', '#a8680e', '#e0a028', '#ffd660', '#fff6b8']), VD = LX(['#7a4a2a', '#c8883c', '#ffd078', '#fff4c8']), CART = ['#ffffff', '#ffe8b0', '#b8dcff', '#ffc0c8'], FR = ['CARTA SÓ ATÉ AS SEIS', 'DEVOLVER AO REMETENTE', 'FRÁGIL: É O ESTAGIÁRIO', 'URGENTE DESDE 1998', 'CARIMBE AQUI, ALI E LÁ', 'VIA AÉREA: PELA JANELA'];
    b.fill((x, y) => { const l = floor(y / 6), X = (x + (l & 1) * 8) % 16, Y = y % 6; return X === 15 || Y === 5 ? Q[0] : D.pick(Q, 0.36 + U.hash2(floor((x + (l & 1) * 8) / 16) % 28, l, 13) * 0.24 + (Y === 0 ? 0.16 : 0), x, y); });
    for (let j = 0; j < 3; j++) { const y = j * AFORA;
      b.rect(0, y, LF, 19, dg(CR, (x, q) => 1 - ((q - y) / 19) * 0.45)); b.rect(0, y, LF, 2, LA[3]); b.rect(0, y, LF, 1, LA[4]); b.rect(0, y + 2, LF, 1, LA[0]); b.rect(0, y + 17, LF, 2, LA[2]); b.rect(0, y + 19, LF, 2, Q[0]); for (let i = 0; i < 2; i++) frase(b, FR[(j * 2 + i) % 6], i * 224 + 112 + j * 10, y + 7, '#6a1428', '#fffbe8');
      for (let i = 0; i < 7; i++) { const x = i * 64, k = (i + j * 2) % 7;
        if (k === 0 || k === 3 || k === 5) { vao(b, x + 11, y + 30, 42, 44, VD, 56, 120); mold(b, x + 11, y + 30, 42, 44, CR.concat('#ffffff'), 3); b.rect(x + 31, y + 30, 2, 44, CR[2]); b.rect(x + 11, y + 51, 42, 2, CR[2]); } // janela da triagem
        else if (k === 1 || k === 4) { b.rect(x + 6, y + 25, 52, 59, Q[0]); b.rect(x + 7, y + 26, 50, 57, CR[1]); b.rect(x + 7, y + 26, 50, 1, CR[3]); for (let v = 0; v < 5; v++) for (let u = 0; u < 4; u++) { const X = x + 9 + u * 12, Y = y + 28 + v * 11; b.rect(X, Y, 10, 9, '#3a2028'); b.rect(X, Y, 10, 1, '#1c1018'); b.rect(X, Y + 9, 10, 1, CR[4]); const m = r.int(4); for (let q = 0; q < m; q++) { const c = r.pick(CART); b.rect(X + 1 + q, Y + 7 - q * 2, 8 - q, 2, c); b.rect(X + 1 + q, Y + 8 - q * 2, 8 - q, 1, C.mix(c, '#6a4a48', 0.35)); } } } // escaninhos cheios de carta
        else if (k === 2) { for (const [px, w] of [[9, 9], [27, 12], [47, 9]]) { for (let p = 0; p < w; p++) for (let q = 21; q < 92; q++) b.px[(y + q) * LF + x + px + p] = D.pick(LA, 0.98 - (abs(p - w * 0.32) / w) * 1.15, p, q); for (const q of [30, 74]) { b.rect(x + px - 2, y + q, w + 4, 5, LA[1]); b.rect(x + px - 2, y + q, w + 4, 1, LA[4]); } b.rect(x + px + 1, y + 42, w - 2, 24, '#1c3a4a'); b.rect(x + px + 1, y + 42, 1, 24, '#8ad0e8'); const c = r.pick(['#e23040', '#48c058', '#3a8aee']), Y = y + 45 + r.int(8); b.rect(x + px + 2, Y, w - 4, 10, c); b.rect(x + px + 2, Y + 3, w - 4, 4, '#ffffff'); b.rect(x + px + 2, Y, w - 4, 1, '#ffffff'); } } // tubos de correio a ar
        else { for (let q = 0; q < 54; q++) for (let p = 0; p < 46; p++) { const f = (p % 6 < 2 && (q < 2 || q > 51)) || (q % 6 < 2 && (p < 2 || p > 43)); if (!f) b.set(x + 9 + p, y + 27 + q, p < 4 || p > 41 || q < 4 || q > 49 ? '#fffbe8' : D.pick(LX(['#1c5a7a', '#3a92b8', '#8cd0e0', '#e0f8f0']), 0.95 - q / 60, p, q)); } const X = x + 31, Y = y + 52; b.ellipse(X, Y + 3, 11, 9, '#7c88aa'); b.ellipse(X + 7, Y - 8, 6, 6, '#aeb8d2'); b.rect(X + 12, Y - 8, 5, 2, '#f0a030'); b.rect(X + 8, Y - 10, 2, 2, '#20141c'); b.rect(X - 14, Y + 1, 8, 5, '#525c7c'); b.rect(X - 3, Y + 12, 2, 4, '#f0a030'); b.rect(X + 3, Y + 12, 2, 4, '#f0a030'); b.text('R$ 2', x + 22, y + 32, '#7a1c30', { align: 'center', shadow: null }); } } } // selo do pombo-correio
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { for (let p = 0; p < 5; p++) b.rect(i * 64 + p, j * AFORA + 21, 1, AFORA - 21, [LA[1], LA[4], LA[3], LA[2], LA[0]][p]); b.rect(i * 64, j * AFORA + 21, 6, 2, LA[4]); b.rect(i * 64, j * AFORA + 23, 6, 1, LA[0]); } // colunas param embaixo do friso, para não cortar as frases
    return T.mips(b);
  });
  KA.art.def('f7:in7', () => { // triagem: prateleiras de pacotes e esteira
    const b = new Bmp(392, 266), r = U.rng(19), PC = ['#d8a068', '#b87c48', '#e8c088', '#c88a58'];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const y = Math.round(j * 88.67), h = Math.round((j + 1) * 88.67) - y, q = new Bmp(56, h), f = h - 7; sala(q, 0, 0, 56, h, { par: ['#e8b888', '#d8a890', '#f0cc98'][(i + j) % 3], chao: '#7a4a3a' });
      if ((i + j) % 3 !== 2) for (let p = 0; p < 3; p++) { const Y = f - 2 - p * 20; q.rect(4, Y, 48, 2, '#6a3c24'); q.rect(4, Y, 48, 1, '#c88a50'); let X = 6; while (X < 44) { const w = 7 + r.int(8), a = 7 + r.int(9), c = r.pick(PC); q.rect(X, Y - a, w, a, c); q.rect(X, Y - a, w, 1, C.mix(c, '#ffffff', 0.5)); q.rect(X + (w >> 1) - 1, Y - a, 2, a, '#fff0c0'); X += w + 1 + r.int(3); } } else { q.rect(0, f - 14, 56, 5, '#30384e'); q.rect(0, f - 14, 56, 1, '#a4b0cc'); for (let X = 4; X < 56; X += 12) { disco(q, X, f - 8, 3, '#5a6480'); } for (const X of [6, 30]) { const c = r.pick(PC); q.rect(X, f - 26, 15, 12, c); q.rect(X, f - 26, 15, 1, '#fff0c0'); q.rect(X + 6, f - 26, 3, 12, '#fff0c0'); } } ACESO(q); b.paste(q, i * 56, y); }
    for (const [i, j, an, yaw, n] of [[0, 0, 'carry', 60, 6], [3, 1, 'sleep', 40, 15], [6, 2, 'cheer', 0, 22]]) cola(b, ACESO(gente(n, an, yaw, 1)), i * 56 + 28, Math.round(j * 88.67) + 82); return b;
  });

  /* ---------- 5. LETREIRO: estrutura escura cheia de lâmpada ---------- */
  KA.art.def('f7:out5', () => {
    const b = new Bmp(LF, AFORA * 3), Q = LX(['#141038', '#241c58', '#382c7c', '#5444a4', '#8470d0', '#c4b4f8']), VD = LX(['#2a3a8a', '#4c68b8', '#90b0e8', '#e0f0ff']), NE = [LX(['#8a1a6a', '#ff50b8', '#ffd0f0']), LX(['#0a5a7a', '#30d0f0', '#d8ffff'])];
    b.fill((x, y) => { const X = x % 32, Y = y % 46; return D.pick(Q, X === 0 || Y === 0 ? 0.1 : X === 1 || Y === 1 ? 0.6 : 0.36 - (Y / 46) * 0.12 + (U.hash2(x >> 5, floor(y / 46), 6) - 0.5) * 0.14, x, y); });
    for (let j = 0; j < 3; j++) { const y = j * AFORA; b.rect(0, y, LF, 10, dg(Q, (x, q) => 0.9 - ((q - y) / 10) * 0.6)); b.rect(0, y, LF, 1, Q[5]); const n = NE[j & 1]; b.rect(0, y + 13, LF, 1, A(n[0], 255)); b.rect(0, y + 14, LF, 2, n[1]); b.rect(0, y + 14, LF, 1, n[2]); b.rect(0, y + 16, LF, 1, n[0]);
      for (let i = 0; i < 7; i++) { const x = i * 64; if ((i + j * 2) % 3 === 0) { vao(b, x + 9, y + 32, 46, 42, VD, 70, 130); mold(b, x + 9, y + 32, 46, 42, Q, 4); for (let p = 0; p < 7; p++) for (const Y of [y + 28, y + 76]) { b.rect(x + 8 + p * 8, Y, 2, 2, '#ffe890'); b.set(x + 8 + p * 8, Y, '#ffffff'); } } else { for (let q = 0; q < 58; q++) for (const X of [x + 4 + q, x + 61 - q]) { b.rect(X, y + 24 + q, 3, 1, Q[4]); b.set(X, y + 24 + q, Q[5]); b.set(X + 3, y + 24 + q, Q[0]); } disco(b, x + 33, y + 53, 6, Q[4]); disco(b, x + 32, y + 52, 4, Q[5]); rebite(b, x + 32, y + 52, Q); } }
      for (let i = 0; i < 28; i++) { disco(b, i * 16 + 8, y + 5, 2, '#a86a20'); b.rect(i * 16 + 7, y + 4, 2, 2, (i + j) & 1 ? '#fff4c0' : '#ffc850'); } }
    for (let i = 0; i < 7; i++) for (let p = 0; p < 5; p++) b.rect(i * 64 + p, 0, 1, b.h, [Q[4], Q[5], Q[3], Q[2], Q[0]][p]);
    return T.mips(b);
  });

  /* ---------- 6. DIRETORIA: mármore escuro, ouro e gente chique ---------- */
  const R_OURO = LX(['#5a2a08', '#96540e', '#d08c1c', '#ffc848', '#ffe88c', '#fffbdc']);
  KA.art.def('f7:out6', () => {
    const b = new Bmp(LF, AFORA * 3), Q = LX(['#100c26', '#1e1840', '#30265c', '#483a7c', '#6c5ca4', '#a89cd8']), VD = LX(['#6a4a2a', '#b88a48', '#ffd890', '#fffbe0']), O = R_OURO;
    b.fill((x, y) => { const v = U.fbm ? U.noise(x / 26 + sin(y / 17) * 1.2, y / 15, 5) : 0.5, veio = abs(v - 0.5) < 0.018; return veio ? Q[4] : D.pick(Q, 0.22 + v * 0.34, x, y); });
    for (let j = 0; j < 3; j++) { const y = j * AFORA; b.rect(0, y, LF, 15, dg(Q, (x, q) => 0.75 - ((q - y) / 15) * 0.5)); b.rect(0, y, LF, 3, O[4]); b.rect(0, y, LF, 1, O[5]); b.rect(0, y + 3, LF, 1, O[1]); b.rect(0, y + 13, LF, 2, O[3]); b.rect(0, y + 15, LF, 1, O[0]); for (let i = 0; i < 56; i++) { const x = i * 8; b.rect(x + 2, y + 6, 4, 5, O[2]); b.rect(x + 3, y + 5, 2, 1, O[4]); b.rect(x + 2, y + 6, 1, 5, O[4]); }
      for (let i = 0; i < 7; i++) { const x = i * 64 + 14, w = 42, Y = y + 26, h = 54; vao(b, x, Y, w, h, VD, 48, 104); for (let q = 0; q < 12; q++) for (let p = 0; p < w; p++) { const c = abs(p - w / 2 + 0.5); if (q < 12 - Math.sqrt(max(0, 1 - (c / (w / 2)) ** 2)) * 12) b.px[(Y + q) * LF + x + p] = Q[2]; } // arco
        for (let a = 0; a <= 40; a++) { const t = (a / 40) * PI, X = x + w / 2 - cos(t) * (w / 2 + 1), Z = Y + 12 - sin(t) * 13; b.rect(Math.round(X) - 1, Math.round(Z) - 1, 3, 3, O[3]); b.set(Math.round(X) - 1, Math.round(Z) - 1, O[5]); } b.rect(x - 3, Y + 12, 3, h - 12, O[3]); b.rect(x - 3, Y + 12, 1, h - 12, O[5]); b.rect(x + w, Y + 12, 3, h - 12, O[2]); b.rect(x + w + 2, Y + 12, 1, h - 12, O[0]); b.rect(x + (w >> 1) - 1, Y + 1, 2, h - 1, O[2]); b.rect(x + (w >> 1) - 1, Y + 1, 1, h - 1, O[4]); b.rect(x, Y + 26, w, 2, O[2]); b.rect(x, Y + 26, w, 1, O[4]);
        b.rect(x - 5, Y + h, w + 10, 4, O[3]); b.rect(x - 5, Y + h, w + 10, 1, O[5]); b.rect(x - 5, Y + h + 4, w + 10, 2, O[0]); for (let k = -3; k <= 3; k++) { const X = x + w / 2; b.line(X, Y - 3, X + k * 5, Y - 11 + abs(k) * 1.4, O[abs(k) & 1 ? 2 : 4]); } } }
    for (let i = 0; i < 7; i++) { for (let p = 0; p < 9; p++) b.rect(i * 64 + p, 0, 1, b.h, O[[0, 2, 4, 5, 3, 2, 4, 2, 0][p]]); for (let j = 0; j < 3; j++) { const y = j * AFORA; b.rect(i * 64 - (i ? 1 : 0), y + 14, 11, 5, O[4]); b.rect(i * 64, y + 18, 10, 1, O[0]); b.rect(i * 64, y + 84, 10, 5, O[4]); b.rect(i * 64, y + 88, 10, 1, O[0]); } }
    return T.mips(b);
  });
  KA.art.def('f7:in6', () => { // salões da diretoria: lustre, quadro do Sr. Catraca, cafezinho de adulto
    const b = new Bmp(392, 266), r = U.rng(3), O = R_OURO, PE = [[1, 0, 'talk', 40, 41, 'chefe'], [3, 0, 'drink', -40, 8, 'terno'], [5, 1, 'sleep', 50, 33], [0, 1, 'idle', 180, 2, 'terno'], [2, 2, 'cheer', 0, 13], [6, 2, 'talk', -50, 21, 'chefe']];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const y = Math.round(j * 88.67), h = Math.round((j + 1) * 88.67) - y, q = new Bmp(56, h), f = h - 7, k = (i * 2 + j) % 4; sala(q, 0, 0, 56, h, { par: ['#a8405a', '#b87a3c', '#7a4a8c'][(i + j) % 3], chao: '#8a2438' }); for (let x = 0; x < 56; x += 8) q.rect(x, 12, 1, f - 14, C.mix(q.get(x, 20), '#ffe0a0', 0.25)); q.rect(27, 8, 2, 7, O[2]); for (let p = -8; p <= 8; p += 4) { q.rect(27 + p, 16 - abs(p) / 4, 2, 4, O[4]); q.rect(27 + p, 14 - abs(p) / 4, 2, 2, '#ffffff'); } q.rect(18, 19, 20, 1, O[3]);
      if (k === 0) { q.rect(14, 24, 28, 26, O[3]); q.rect(16, 26, 24, 22, '#4a1a2a'); q.rect(22, 32, 12, 12, '#c8d0e0'); q.rect(24, 34, 3, 3, '#e23040'); q.rect(29, 34, 3, 3, '#e23040'); q.rect(24, 40, 8, 2, '#20141c'); q.rect(16, 34, 6, 2, '#8a92b0'); q.rect(34, 34, 6, 2, '#8a92b0'); movel.planta(q, 47, f, r); } else if (k === 1) { q.roundRect(6, f - 24, 18, 22, 4, '#7a1c30'); q.roundRect(8, f - 22, 14, 10, 3, '#b83048'); movel.estante(q, 28, f, r); } else if (k === 2) { q.rect(6, f - 16, 44, 4, '#6a3818'); q.rect(6, f - 16, 44, 1, '#e0a464'); q.rect(9, f - 12, 4, 12, '#4a2412'); q.rect(43, f - 12, 4, 12, '#4a2412'); q.rect(20, f - 24, 6, 8, O[4]); q.rect(30, f - 21, 10, 5, '#ffffff'); } else movel.sofa(q, 12, f); ACESO(q); b.paste(q, i * 56, y); }
    for (const [i, j, an, yaw, n, lk] of PE) cola(b, ACESO(gente(n, an, yaw, 1, lk ? KA.look[lk] : undefined)), i * 56 + 28, Math.round(j * 88.67) + 82); return b;
  });

  /* =========================================================
     8. COBERTURA, VENTILADORES, JANELA DA NEIDE E FIGURINHAS
     ========================================================= */
  // ventilador de parede: 4 quadros
  KA.art.def('f7:ventil', () => [0, 1, 2, 3].map(k => { const n = 60, c = n / 2 - 0.5, b = new Bmp(n, n), Q = LX(['#101a26', '#22384a', '#3c5c6e', '#6c97a2', '#b8dcd8', '#f0ffff']); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x - c, Y = y - c, d = Math.hypot(X, Y), a = Math.atan2(Y, X); if (d > 29.5) continue; if (d > 25) { b.px[y * n + x] = D.pick(Q, 0.62 - (X + Y) / 70 + (d > 28.4 || d < 26 ? -0.3 : 0.1), x, y); continue; } const p = U.mod(a + (k / 4) * (TAU / 5) + d * 0.028, TAU / 5) / (TAU / 5); b.px[y * n + x] = d < 6 ? D.pick(Q, 0.9 - (X + Y) / 14, x, y) : p < 0.52 ? D.pick(Q, 0.78 - p * 0.9 - d / 90, x, y) : C.of('#0a121c'); } for (const r of [12, 20]) for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU; b.set(Math.round(c + cos(a) * r), Math.round(c + sin(a) * r), Q[3]); } for (let i = -25; i <= 25; i++) { b.set(Math.round(c + i * 0.7), Math.round(c + i * 0.7), Q[4]); b.set(Math.round(c + i * 0.7), Math.round(c - i * 0.7), Q[3]); } return b; }));
  // Dona Neide na janela da copa (dois quadros)
  KA.art.def('f7:neide', () => [0.1, 0.6].map(f => { const b = new Bmp(50, 60), v = new Bmp(42, 46), M = LX(['#4a2412', '#7e4220', '#b8703a', '#e0a464', '#ffdca8', '#fff4dc']); v.fill(dg(LX(['#c88838', '#f0c068', '#ffe8a8', '#fff8dc']), (x, y) => 0.95 - y / 60)); for (let x = 0; x < 42; x += 7) v.rect(x, 0, 1, 46, '#f4d080'); v.rect(2, 8, 11, 3, '#a86a30'); for (const [x, c] of [[3, '#e23040'], [7, '#ffffff'], [10, '#48c058']]) v.rect(x, 4, 2, 4, c); const s = KA.human.sprite(KA.look.neide, KA.anim.cheer.fn(f), { w: 54, h: 64, s: 1.12, yaw: 14, oy: 58, pitch: 2 }); v.paste(s, 21 - s.ox, 66 - s.oy); b.rect(0, 0, 50, 52, M[2]); b.frame(0, 0, 50, 52, M[0]); b.rect(1, 1, 48, 1, M[4]); b.rect(1, 1, 1, 50, M[4]); b.paste(v, 4, 4); b.frame(3, 3, 44, 48, M[1]); b.rect(0, 50, 50, 5, M[3]); b.rect(0, 50, 50, 1, M[5]); b.rect(0, 55, 50, 1, M[0]); b.rect(6, 45, 14, 5, '#e8e8f4'); b.rect(6, 45, 14, 1, '#ffffff'); for (const x of [7, 11, 15]) { b.ellipse(x + 1.5, 43, 2.4, 2, '#e8a840'); b.set(x + 1, 42, '#fff0b0'); } return b; }));
  // cobertura: a casinha chique da DIRETORIA, com antena e caixa-d'água. [0] luz acesa [1] piscando
  KA.art.def('f7:casa', () => [0, 1].map(k => {
    const w = 236, h = 142, b = new Bmp(w, h, w >> 1, h - 2), Q = LX(['#100c26', '#1e1840', '#342a64', '#54458c', '#8a7ac0', '#cabef0']), O = R_OURO, r = U.rng(4), G2 = LX(['#8a5a20', '#e0a040', '#ffdc88', '#fffbe0']);
    // caixa-d'água
    for (const x of [18, 46]) { b.rect(x, 78, 4, 62, MT[1]); b.rect(x, 78, 1, 62, MT[3]); } b.line(20, 84, 48, 136, MT[1]); b.line(48, 84, 20, 136, MT[1]); b.rect(10, 42, 48, 38, dg(LX(['#2a3a5a', '#4a6a94', '#7ca0c4', '#c0dcf0']), (x, y) => 0.95 - abs(x - 24) / 34 - (y - 42) / 160)); b.ellipse(34, 42, 24, 6, '#8ab0d0'); b.ellipse(34, 41, 22, 4, '#c0dcf0'); b.ellipse(34, 64, 6, 6, '#2a6ac0'); b.poly([[34, 50], [28.6, 62], [39.4, 62]], '#2a6ac0'); b.ellipse(34, 64, 4.4, 4.4, '#58b8f4'); b.poly([[34, 54], [30.4, 62], [37.6, 62]], '#58b8f4'); b.rect(31, 63, 2, 3, '#ffffff');
    // corpo
    b.rect(66, 56, 150, 84, dg(Q, (x, y) => 0.55 - (y - 56) / 260 + (abs(U.noise(x / 24, y / 14, 7) - 0.5) < 0.02 ? 0.3 : 0))); b.rect(58, 48, 166, 9, dg(O, (x, y) => 1 - (y - 48) / 11)); b.rect(58, 56, 166, 2, O[0]); b.rect(66, 134, 150, 6, dg(O, (x, y) => 0.8 - (y - 134) / 9)); for (const x of [66, 108, 168, 208]) for (let p = 0; p < 8; p++) b.rect(x + p, 58, 1, 76, O[[1, 3, 5, 4, 3, 2, 1, 0][p]]);
    for (const [x, ww] of [[80, 22], [180, 22]]) { b.rect(x, 74, ww, 46, dg(G2, (X, Y) => 1 - (Y - 74) / 70)); b.rect(x + (ww >> 1) - 1, 74, 2, 46, O[2]); b.rect(x, 96, ww, 2, O[2]); b.frame(x - 2, 72, ww + 4, 50, O[3]); b.rect(x + 2, 76, 5, 14, '#ffffff'); }
    // porta dupla com a sombra do Sr. Catraca
    b.rect(118, 74, 48, 60, dg(G2, (X, Y) => 1.05 - abs(X - 142) / 60 - (Y - 74) / 130)); const cs = '#3a1a3a'; b.rect(130, 92, 24, 22, cs); b.rect(136, 84, 12, 10, cs); b.rect(120, 98, 44, 3, cs); b.rect(133, 114, 6, 20, cs); b.rect(145, 114, 6, 20, cs); b.rect(137, 87, 3, 3, k ? '#ff5040' : '#ff9080'); b.rect(144, 87, 3, 3, k ? '#ff5040' : '#ff9080'); b.rect(141, 74, 2, 60, O[2]); b.frame(116, 72, 52, 63, O[3]); b.rect(116, 72, 52, 2, O[5]); b.rect(137, 104, 2, 7, O[1]); b.rect(145, 104, 2, 7, O[1]);
    // letreiro
    b.rect(84, 28, 116, 18, Q[0]); b.frame(84, 28, 116, 18, O[3]); b.rect(84, 28, 116, 1, O[5]); for (let i = 0; i < 15; i++) for (const y of [26, 47]) b.rect(86 + i * 8, y, 2, 2, (i + k) & 1 ? '#fffbe0' : '#d08c1c'); for (const x of [92, 190]) b.rect(x, 45, 3, 5, O[1]);
    // antena
    b.line(212, 48, 212, 6, MT[2], 2); b.line(204, 48, 212, 20, MT[1]); b.line(221, 48, 212, 20, MT[1]); for (const y of [14, 22, 30]) b.rect(206, y, 14, 1, MT[3]); b.ellipse(212.5, 5, 3, 3, k ? '#ff5040' : '#7a1420'); if (k) b.rect(211, 3, 2, 2, '#ffd0c0'); return b.outline(PAL.out);
  }));
  // figurinhas (56x64)
  const ceuFig = (b, cs) => { b.gradV(0, 0, 56, 64, cs.map((c, i) => [i / (cs.length - 1), c]), { steps: 14 }); return b; };
  KA.art.def('fig:6:0', () => { const b = ceuFig(new Bmp(56, 64), ['#2a68cc', '#93c6f4', '#ffe9c0']), s = KA.photo(pombo({}), { w: 56, h: 52, s: 2.1, yaw: 40, oy: 48 }); for (const [x, y, r] of [[8, 20, 7], [16, 22, 9], [46, 34, 8], [38, 36, 6]]) b.ellipse(x, y, r, r * 0.6, '#ffffff'); b.rect(0, 52, 56, 12, dg(R_CREME, (x, y) => 1 - (y - 52) / 16)); b.rect(0, 52, 56, 1, '#ffffff'); for (let x = 1; x < 56; x += 3) b.rect(x, 58, 2, 3 + ((x * 7) % 4), x & 1 ? '#4c9c46' : '#84c850'); b.paste(s, 27 - s.ox, 53 - s.oy); b.rect(32, 4, 20, 9, '#ffffff'); b.text('PRU', 42, 5, '#d82838', { align: 'center', shadow: null }); b.rect(38, 13, 3, 3, '#ffffff'); return b; });
  KA.art.def('fig:6:1', () => { const b = ceuFig(new Bmp(56, 64), ['#5a2a7a', '#d060a0', '#ffc0b0']), s = KA.photo(drone(1, 0.5), { w: 64, h: 56, s: 1.12, yaw: -20, pitch: 8, oy: 30 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.line(28, 28, 28 + cos(a) * 50, 28 + sin(a) * 50, C.mix('#ffc0e0', '#d060a0', 0.4), 2); } b.paste(s, 28 - s.ox, 30 - s.oy); b.rect(6, 50, 44, 11, '#fff6de'); b.frame(6, 50, 44, 11, '#d82838'); b.text('NOTA 2', 28, 52, '#d82838', { align: 'center', shadow: null }); return b; });
  KA.art.def('fig:6:2', () => { const b = ceuFig(new Bmp(56, 64), ['#0b0d32', '#57307c', '#ff9c62']), Q = LX(['#5a0c1c', '#a81c2c', '#ec3c38', '#ff8450', '#ffe0a0']); b.ellipse(28, 46, 13, 13, '#ffd070'); b.ellipse(28, 46, 10, 10, '#fff4c0'); const s = KA.heroActor('kinhu7').get('cheer', 0.3, 0); b.paste(s, 28 - s.ox, 55 - s.oy); for (let y = 0; y < 64; y++) for (let x = 0; x < 56; x++) { const e = Math.pow(abs(x - 27.5) / 28, 3) + Math.pow(abs(y - 31.5) / 32, 3), i = Math.pow(abs(x - 27.5) / 19, 3) + Math.pow(abs(y - 31.5) / 24, 3); if (i > 1) b.px[y * 56 + x] = e > 1 ? C.of('#201440') : e > 0.86 || i < 1.25 ? Q[4] : D.pick([Q[1], Q[2], Q[3]], 0.9 - y / 80, x, y); } for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, X = Math.round(27.5 + cos(a) * 23), Y = Math.round(31.5 + sin(a) * 28); b.rect(X - 1, Y - 1, 3, 3, Q[0]); b.rect(X, Y - 1, 2, 2, i & 1 ? '#ffffff' : '#ffc860'); } return b; });
//FIM
})(typeof window !== 'undefined' ? window : globalThis);
