'use strict';
/* =========================================================
   FASE 5 — SONO PÓS-ALMOÇO (primeira pessoa).
   Um raycaster que passa dos clássicos dos anos 90: paredes,
   piso e forro texturizados com mapa de luz, divisórias baixas
   (dá para ver as cabeças por cima), móveis em caixa com tampo,
   vidro, janelas com a cidade e um espelho de verdade no elevador.

   1. motor de raios        5. inimigos (que não morrem: acordam)
   2. mapas dos andares     6. chefe
   3. montagem do andar     7. painel, desenho e robô
   4. Kinhu, armas, itens   8. cena
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, G = KA.game, I = KA.input, F5 = KA.f5, fx = KA.fx, W = KA.W;
  const g0 = KA.gfx, fb = g0.fb, mixPx = g0.mixPx, addPx = g0.addPx, B4 = D.B4, TAU = U.TAU;

  /* =========================================================
     1. MOTOR DE RAIOS
     Mundo em células de 1x1; ângulo 0 = leste, cresce no sentido
     horário (y aponta para o sul). A área 3D tem 384x180.
     ========================================================= */
  const VH = 180, FOC = 296, N = 32, HM = 12;
  // tipos de célula especial
  const PAREDE = 1, PORTA = 2, CAIXA = 3, ESPELHO = 4;
  // tabelas das definições (o raio só lê números)
  const dT = new Uint8Array(256), dTex = new Int32Array(256), dTex2 = new Int32Array(256), dTopo = new Int32Array(256), dH = new Float32Array(256), dX0 = new Float32Array(256), dY0 = new Float32Array(256), dX1 = new Float32Array(256), dY1 = new Float32Array(256), dAb = new Float32Array(256), dFuro = new Uint8Array(256), dO = new Uint8Array(256), dRec = new Float32Array(256);
  let nDef = 1;
  // tabela luz (0..~530) -> deslocamento do nível de luz na textura, para cada tamanho
  const SH = [0, 1, 2].map(m => { const a = new Int32Array(560); for (let i = 0; i < 560; i++) a[i] = U.clamp((i - 256) >> 4, 0, F5.NL - 1) * (4096 >> (m * 2)); return a; });
  // resultado dos raios
  const zbuf = new Float32Array(W), HN = new Uint8Array(W), HT = new Float32Array(W * HM), HE = new Float32Array(W * HM), HL = new Int16Array(W * HM), HU = new Uint8Array(W * HM), HD = new Uint8Array(W * HM), HK = new Int32Array(W * HM), HC = new Int32Array(W * HM);
  const LN = new Uint8Array(W), LT = new Float32Array(W * 8), LY = new Int16Array(W * 8);          // obstáculos baixos (cortam sprites atrás deles)
  const GT = new Float32Array(W), GX = new Int32Array(W), GY = new Float32Array(W), GS = new Float32Array(W); // vidro mais próximo da coluna
  const angCol = new Float32Array(W); for (let x = 0; x < W; x++) angCol[x] = Math.atan((x + 0.5 - W / 2) / FOC);
  const pu = new Int32Array(W), RX = new Float32Array(W), RY = new Float32Array(W), OX = new Float32Array(W), OY = new Float32Array(W);
  const VIDRO = C.of('#a8d8e8'), BRILHO = C.of('#c8e8ff');

  let M = null;                                   // andar atual
  const cam = { x: 0, y: 0, a: 0, olho: 0.52, hor: 90 };

  // nível de luz (0..255) num ponto do mapa
  const luzEm = (x, y) => M.lm[((((y * 8) | 0) & 255) << 8) | (((x * 8) | 0) & 255)];
  const atenua = d => Math.min(236, d * M.nev);

  // um traço vertical de textura. v/dv em 16.16; l já inclui +256
  function traco(x, y0, y1, v, dv, tex, u, l, m) {
    const T = F5.TX[m], sr = 10 + m * 2, msk = (63 >> m) << (6 - m), base = tex * (65536 >> (m * 2)) + (u >> m), sh = SH[m], k = x & 3, d4 = dv * 4;
    for (let p = 0; p < 4; p++) {
      const y = y0 + p; if (y >= y1) break;
      const a = base + sh[l + B4[(y & 3) * 4 + k]];
      for (let di = y * W + x, e = y1 * W, q = v + dv * p; di < e; di += W * 4, q += d4) fb[di] = T[a + ((q >> sr) & msk)];
    }
  }
  // traço de textura com furos: pinta por cima do que já está na tela. modo 2 = vidro (tinge), 3 = espelho
  function tracoFuro(x, y0, y1, v, dv, tex, u, l, m, modo) {
    const T = F5.TX[m], sr = 10 + m * 2, msk = (63 >> m) << (6 - m), base = tex * (65536 >> (m * 2)) + (u >> m), sh = SH[m], k = x & 3;
    for (let y = y0, di = y0 * W + x; y < y1; y++, di += W, v += dv) {
      const c = T[base + sh[l + B4[(y & 3) * 4 + k]] + ((v >> sr) & msk)];
      if (c >>> 24) fb[di] = c; else if (c === 2) fb[di] = addPx(fb[di], BRILHO, modo === 1 ? 46 : 34); else if (modo === 2) fb[di] = mixPx(fb[di], VIDRO, 34); else if (modo === 3) fb[di] = mixPx(fb[di], VIDRO, 18);
    }
  }

  // lança 384 raios e anota tudo o que cada um atravessa (de perto para longe)
  function raios() {
    const ca = Math.cos(cam.a), sa = Math.sin(cam.a), cel = M.cel, ev = M.ev, eh = M.eh, par = M.par, px = cam.x, py = cam.y;
    for (let x = 0; x < W; x++) {
      const kk = (x + 0.5 - W / 2) / FOC; let rx = ca - sa * kk, ry = sa + ca * kk, ox = px, oy = py;
      if (Math.abs(rx) < 1e-6) rx = 1e-6; if (Math.abs(ry) < 1e-6) ry = 1e-6;
      let mx = px | 0, my = py | 0, sx = rx < 0 ? -1 : 1, sy = ry < 0 ? -1 : 1; const dx = Math.abs(1 / rx), dy = Math.abs(1 / ry);
      let tx = (rx < 0 ? px - mx : mx + 1 - px) * dx, ty = (ry < 0 ? py - my : my + 1 - py) * dy, tin = 0, n = 0, refl = false; const b = x * HM;
      LN[x] = 0; GT[x] = 1e9; let fim = 1e9;
      for (let passo = 0; passo < 72; passo++) {
        const c0 = my * N + mx, d = cel[c0], tout = tx < ty ? tx : ty;
        // conteúdo da célula atual: móvel ou porta
        if (d) {
          const tp = dT[d];
          if (tp === CAIXA && n < HM - 2) {
            let a = (mx + dX0[d] - ox) / rx, e = (mx + dX1[d] - ox) / rx, lx = a; if (a > e) { const q = a; a = e; e = q; lx = a; }
            let f = (my + dY0[d] - oy) / ry, h = (my + dY1[d] - oy) / ry; if (f > h) { const q = f; f = h; h = q; }
            const t0 = a > f ? a : f, t1 = e < h ? e : h;
            if (t1 > t0 && t1 > 0.02) {
              const t = t0 < 0.02 ? 0.02 : t0, lado = a > f ? 0 : 1; let al = lado ? ox + rx * t - mx : oy + ry * t - my; if (lado ? sy > 0 : sx < 0) al = 1 - al;
              const i = b + n; HT[i] = t; HE[i] = t1; HU[i] = U.clamp(al * 64, 0, 63); HD[i] = d; HK[i] = dTex[d]; HC[i] = c0; RX[x] = rx; RY[x] = ry;
              HL[i] = 256 + luzEm(ox + rx * (t - 0.05), oy + ry * (t - 0.05)) - atenua(t) - (lado ? 0 : 20); n++;
              if (dH[d] >= M.alt) { fim = t; break; }
            }
          } else if (tp === PORTA) {
            const vert = dO[d] === 0, plano = (vert ? mx : my) + dRec[d], t = vert ? (plano - ox) / rx : (plano - oy) / ry;
            if (t >= tin - 1e-4 && t <= tout + 1e-4 && t > 0.02) {
              const al = vert ? oy + ry * t - my : ox + rx * t - mx, ab = dAb[d]; let u = -1;
              if (dX0[d] === 1) { if (al <= 1 - ab) u = 1 - (al + ab); } else if (dX0[d] === 2) { if (al >= ab) u = al - ab; }  // folhas do elevador
              else if (al >= ab) { u = al - ab; if (vert ? sx < 0 : sy > 0) u = 1 - u; }
              if (u >= 0) { const i = b + n; HT[i] = t; HE[i] = t; HU[i] = U.clamp(u * 64, 0, 63); HD[i] = d; HK[i] = dTex[d] < 0 ? par[(vert ? my * N + mx - sx : (my - sy) * N + mx)] : dTex[d]; HC[i] = c0; HL[i] = 256 + luzEm(ox + rx * (t - 0.06), oy + ry * (t - 0.06)) - atenua(t) - (vert ? 20 : 0); n++; fim = t; break; }
            }
          }
        }
        // cruza para a célula vizinha
        const lado = tx < ty ? 0 : 1, t = tout; let e, al;
        if (lado === 0) { tx += dx; const gx = sx > 0 ? mx + 1 : mx; e = ev[my * 33 + gx]; mx += sx; al = oy + ry * t - my; if (sx < 0) al = 1 - al; }
        else { ty += dy; const gy = sy > 0 ? my + 1 : my; e = eh[gy * 33 + mx]; my += sy; al = ox + rx * t - mx; if (sy > 0) al = 1 - al; }
        const u = U.clamp((al - Math.floor(al)) * 64, 0, 63);
        if (e && n < HM - 2) { // parede fina: divisória, vidro, cerca
          const i = b + n; HT[i] = t; HE[i] = t; HU[i] = u; HD[i] = e; HK[i] = dTex[e]; HC[i] = 0; HL[i] = 256 + luzEm(ox + rx * (t - 0.05), oy + ry * (t - 0.05)) - atenua(t) - (lado ? 0 : 20); n++;
          if (dH[e] >= M.alt && !dFuro[e]) { fim = t; break; }
        }
        const c1 = (my & 31) * N + (mx & 31), q = cel[c1];
        if (q && dT[q] === ESPELHO && !refl) { // bate e volta
          const i = b + n; HT[i] = t; HE[i] = t; HU[i] = u; HD[i] = q; HK[i] = dTex[q]; HC[i] = 0; HL[i] = 256 + luzEm(ox + rx * (t - 0.05), oy + ry * (t - 0.05)) - atenua(t); n++; refl = true;
          if (lado === 0) { const p = sx > 0 ? mx : mx + 1; ox = 2 * p - ox; rx = -rx; sx = -sx; mx += sx; } else { const p = sy > 0 ? my : my + 1; oy = 2 * p - oy; ry = -ry; sy = -sy; my += sy; }
        } else if (q && (dT[q] === PAREDE || dT[q] === ESPELHO)) {
          const i = b + n; let tex = dTex[q]; if (tex < 0) tex = par[lado === 0 ? my * N + mx - sx : (my - sy) * N + mx];
          HT[i] = t; HE[i] = t; HU[i] = u; HD[i] = q; HK[i] = tex; HC[i] = c1; HL[i] = 256 + luzEm(ox + rx * (t - 0.05), oy + ry * (t - 0.05)) - atenua(t) - (lado ? 0 : 20); n++; fim = t; break;
        }
        tin = t;
      }
      HN[x] = n; zbuf[x] = fim; RX[x] = rx; RY[x] = ry; OX[x] = ox; OY[x] = oy;
    }
  }

  // piso e forro, linha por linha, com textura por célula e mapa de luz
  function planos() {
    const ca = Math.cos(cam.a), sa = Math.sin(cam.a), lm = M.lm, hor = cam.hor;
    let mb = VH, mt = 0; for (let x = 0; x < W; x++) { const s = FOC / zbuf[x], b = hor + cam.olho * s, t = hor - (M.alt - cam.olho) * s; if (b < mb) mb = b; if (t > mt) mt = t; }
    for (let parte = 0; parte < 2; parte++) {
      if (parte && M.ceu) { ceu(0, Math.min(VH, Math.ceil(mt) + 1)); continue; }
      const alt = parte ? M.alt - cam.olho : cam.olho, y0 = parte ? 0 : Math.max(0, Math.floor(mb), Math.floor(hor) + 1), y1 = parte ? Math.min(VH, Math.ceil(mt) + 1, Math.floor(hor)) : VH, F = parte ? M.tetoT : M.pisoT;
      for (let y = y0; y < y1; y++) {
        const dist = (alt * FOC) / (parte ? hor - y - 0.5 : y - hor + 0.5), m = dist > 5.2 ? 2 : dist > 2.6 ? 1 : 0, ps = dist / FOC, k0 = (0.5 - W / 2) * ps;
        let X = ((cam.x + ca * dist - sa * k0) * 65536) | 0, Y = ((cam.y + sa * dist + ca * k0) * 65536) | 0; const iX = (-sa * ps * 65536) | 0, iY = (ca * ps * 65536) | 0;
        const T = F5.TX[m], ft = F[m], sh = SH[m], sxx = 10 + m, mxx = 63 >> m, syy = 4 + m * 2, myy = (63 >> m) << (6 - m), l = (256 - atenua(dist)) | 0, r = (y & 3) * 4, l0 = l + B4[r], l1 = l + B4[r + 1], l2 = l + B4[r + 2], l3 = l + B4[r + 3];
        for (let di = y * W, e = di + W; di < e;) {
          fb[di++] = T[ft[((Y >> 11) & 992) | ((X >> 16) & 31)] + sh[lm[((Y >> 5) & 0xff00) | ((X >> 13) & 255)] + l0] + ((Y >> syy) & myy) + ((X >> sxx) & mxx)]; X += iX; Y += iY;
          fb[di++] = T[ft[((Y >> 11) & 992) | ((X >> 16) & 31)] + sh[lm[((Y >> 5) & 0xff00) | ((X >> 13) & 255)] + l1] + ((Y >> syy) & myy) + ((X >> sxx) & mxx)]; X += iX; Y += iY;
          fb[di++] = T[ft[((Y >> 11) & 992) | ((X >> 16) & 31)] + sh[lm[((Y >> 5) & 0xff00) | ((X >> 13) & 255)] + l2] + ((Y >> syy) & myy) + ((X >> sxx) & mxx)]; X += iX; Y += iY;
          fb[di++] = T[ft[((Y >> 11) & 992) | ((X >> 16) & 31)] + sh[lm[((Y >> 5) & 0xff00) | ((X >> 13) & 255)] + l3] + ((Y >> syy) & myy) + ((X >> sxx) & mxx)]; X += iX; Y += iY;
        }
      }
    }
  }
  // panorama (cidade pela janela ou céu do sonho): coluna u de cada coluna da tela
  function preparaCeu() { const p = M.pano; if (!p) return; const k = p.w / (p.volta || TAU); for (let x = 0; x < W; x++) pu[x] = U.mod(Math.floor((cam.a + angCol[x]) * k + (M.panoX || 0)), p.w); }
  function ceu(y0, y1) { const p = M.pano, px = p.px, off = p.hy - Math.round(cam.hor); for (let y = y0; y < y1; y++) { const r = U.clamp(y + off, 0, p.h - 1) * p.w; for (let x = 0, di = y * W; x < W; x++, di++) fb[di] = px[r + pu[x]]; } }

  // pinta as colunas de trás para a frente
  function colunas() {
    const olho = cam.olho, hor = cam.hor, alt = M.alt;
    for (let x = 0; x < W; x++) {
      const b = x * HM; let ln = 0;
      for (let i = b + HN[x] - 1; i >= b; i--) {
        const t = HT[i], d = HD[i], h = dT[d] === PAREDE || dT[d] === PORTA || dT[d] === ESPELHO ? alt : Math.min(alt, dH[d]), s = FOC / t, m = t > 9 ? 2 : t > 4.6 ? 1 : 0, l = Math.max(0, HL[i]) | 0;
        const yT = hor - (h - olho) * s, yB = hor + olho * s, y0 = Math.max(0, Math.ceil(yT - 0.5)), y1 = Math.min(VH, Math.ceil(yB - 0.5)), dv = 64 / s, dvi = (dv * 65536) | 0;
        if (y1 > y0) {
          const v0 = (y0 + 0.5 - yT) * dv + (h < 1 ? 64 * (1 - h) : 0), furo = dFuro[d];
          if (furo) {
            if (furo === 1) { const p = M.pano, off = p.hy - Math.round(hor); for (let y = y0, di = y0 * W + x; y < y1; y++, di += W) fb[di] = p.px[U.clamp(y + off, 0, p.h - 1) * p.w + pu[x]]; }
            else if (furo === 2) { GT[x] = t; GX[x] = (HK[i] * 65536 + F5.NOR * 4096 + HU[i]) | 0; GY[x] = yT; GS[x] = dv; }
            tracoFuro(x, y0, y1, (v0 * 65536) | 0, dvi, HK[i], HU[i], l, m, furo);
          } else if (h > 1.001) { // parede alta: textura de cima + textura de baixo
            const ym = U.clamp(Math.ceil(hor - (1 - olho) * s - 0.5), y0, y1), t2 = dTex2[d] < 0 ? M.par2 : dTex2[d], vt = (y0 + 0.5 - yT) * dv + 64 * (2 - h);
            if (ym > y0) traco(x, y0, ym, (vt * 65536) | 0, dvi, t2, HU[i], l, m);
            if (y1 > ym) traco(x, ym, y1, ((ym + 0.5 - (hor - (1 - olho) * s)) * dv * 65536) | 0, dvi, HK[i], HU[i], l, m);
          } else traco(x, y0, y1, (v0 * 65536) | 0, dvi, HK[i], HU[i], l, m);
        }
        // tampo do móvel
        if (dT[d] === CAIXA && h < olho && h < alt) {
          const te = HE[i], yf = hor + ((olho - h) * FOC) / te, a = Math.max(0, Math.ceil(yf - 0.5)), e = Math.min(VH, y0), rx = RX[x], ry = RY[x], T = F5.TX[0], base = dTopo[d] * 65536, o = dO[d], c = HC[i], mx = c & 31, my = c >> 5, lq = l + 26, k = x & 3;
          for (let y = a, di = a * W + x; y < e; y++, di += W) { const ds = ((olho - h) * FOC) / (y - hor + 0.5), fxx = OX[x] + rx * ds - mx, fy = OY[x] + ry * ds - my; let u = fxx, v = fy; if (o === 1) { u = 1 - fxx; v = 1 - fy; } else if (o === 2) { u = 1 - fy; v = fxx; } else if (o === 3) { u = fy; v = 1 - fxx; } fb[di] = T[base + SH[0][lq + B4[(y & 3) * 4 + k]] + (((v * 64) & 63) << 6) + ((u * 64) & 63)]; }
        }
      }
      // cortes para sprites: do mais perto para o mais longe, guardando a borda mais alta
      let topo = VH;
      for (let i = b; i < b + HN[x] && ln < 8; i++) { const d = HD[i]; if (dFuro[d] || dT[d] === PAREDE || dT[d] === PORTA) continue; const te = HE[i], h = dH[d]; if (h >= alt) break; const y = Math.ceil(hor + ((olho - h) * FOC) / (dT[d] === CAIXA && h < olho ? te : HT[i]) - 0.5); if (y < topo) topo = y; LT[x * 8 + ln] = te; LY[x * 8 + ln] = topo; ln++; }
      LN[x] = ln;
    }
  }

  // sprite no mundo. un = células por pixel do desenho; o = { flip, claro (ignora a luz), tint, alpha, blend, sx, sy, rot }
  function sprite(b, X, Y, Z, un, o) {
    const dx = X - cam.x, dy = Y - cam.y, ca = Math.cos(cam.a), sa = Math.sin(cam.a), z = dx * ca + dy * sa; if (z < 0.16 || z > 40) return;
    const s = FOC / z, k = s * un, cx = W / 2 + (-dx * sa + dy * ca) * s, by = cam.hor + (cam.olho - Z) * s, kx = k * (o && o.sx || 1), ky = k * (o && o.sy || 1), flip = !!(o && o.flip);
    const bw = b.w, bh = b.h, px = b.px, ax = flip ? bw - b.ox : b.ox, x0 = Math.round(cx - ax * kx), y0 = Math.round(by - b.oy * ky), dw = Math.max(1, Math.round(bw * kx)), dh = Math.max(1, Math.round(bh * ky));
    if (x0 >= W || x0 + dw <= 0 || y0 >= VH || y0 + dh <= 0) return;
    let l = o && o.claro ? F5.NOR : U.clamp((luzEm(X, Y) - atenua(z) + (o && o.luz || 0)) >> 4, 0, 15);
    const esc = l < F5.NOR ? ((1 - F5.KS[l]) * 256) | 0 : 0, sol = l > F5.NOR ? (l - F5.NOR) * 9 : 0, tk = o && o.tint ? (U.clamp01(o.tint[1]) * 256) | 0 : 0, tc = tk ? C.of(o.tint[0]) : 0;
    const al = o && o.alpha !== undefined ? (U.clamp01(o.alpha) * 256) | 0 : 256, add = !!(o && o.blend === 'add'), especial = tk || sol || al < 256 || add, nev = FOGC;
    const iu = bw / dw, iv = ((bh / dh) * 65536) | 0, xa = Math.max(0, x0), xb = Math.min(W, x0 + dw), ya = Math.max(0, y0), yb0 = Math.min(VH, y0 + dh), v0 = (((ya - y0 + 0.5) * bh) / dh * 65536) | 0;
    for (let x = xa; x < xb; x++) {
      if (zbuf[x] < z) continue;
      let yb = yb0; const q = x * 8; for (let i = LN[x] - 1; i >= 0; i--) if (LT[q + i] < z) { if (LY[q + i] < yb) yb = LY[q + i]; break; }
      let u = ((x - x0 + 0.5) * iu) | 0; if (u >= bw) u = bw - 1; if (flip) u = bw - 1 - u;
      const vid = GT[x] < z;
      for (let y = ya, di = ya * W + x, v = v0; y < yb; y++, di += W, v += iv) {
        let c = px[(v >> 16) * bw + u]; if (!c) continue;
        if (esc) c = mixPx(c, nev, esc);
        if (vid) { const vv = ((y - GY[x]) * GS[x]) | 0, t = F5.TX[0][GX[x] + ((vv & 63) << 6)]; if (t >>> 24) continue; c = mixPx(c, VIDRO, 34); if (t === 2) c = addPx(c, BRILHO, 34); }
        if (especial) { if (sol) c = addPx(c, 0xff406080, sol); if (tk) c = mixPx(c, tc, tk); if (add) { fb[di] = addPx(fb[di], c, al); continue; } if (al < 256) { fb[di] = mixPx(fb[di], c, al); continue; } }
        fb[di] = c;
      }
    }
  }
  let FOGC = C.mk(...F5.FOG);
  // placa plana presa no mundo (slides, letreiros pendurados): de (xa,ya) a (xb,yb), altura z0..z1
  function placa(b, xa, ya, xb, yb, z0, z1, o = {}) {
    const ca = Math.cos(cam.a), sa = Math.sin(cam.a), ex = xb - xa, ey = yb - ya, qx = xa - cam.x, qy = ya - cam.y; let x0 = W, x1 = 0;
    const p = (X, Y) => { const dx = X - cam.x, dy = Y - cam.y, z = dx * ca + dy * sa; return z < 0.12 ? null : W / 2 + ((-dx * sa + dy * ca) * FOC) / z; };
    const pa = p(xa, ya), pb = p(xb, yb); if (pa === null && pb === null) return; if (pa === null || pb === null) { x0 = 0; x1 = W; } else { x0 = Math.max(0, Math.floor(Math.min(pa, pb))); x1 = Math.min(W, Math.ceil(Math.max(pa, pb)) + 1); }
    for (let x = x0; x < x1; x++) {
      const kk = (x + 0.5 - W / 2) / FOC, rx = ca - sa * kk, ry = sa + ca * kk, den = rx * ey - ry * ex; if (Math.abs(den) < 1e-6) continue;
      const t = (qx * ey - qy * ex) / den, f = (qx * ry - qy * rx) / den; if (t < 0.12 || f < 0 || f >= 1 || t > zbuf[x]) continue;
      const s = FOC / t, yT = cam.hor - (z1 - cam.olho) * s, yB = cam.hor - (z0 - cam.olho) * s, a = Math.max(0, Math.ceil(yT - 0.5)); let e = Math.min(VH, Math.ceil(yB - 0.5)); const q = x * 8; for (let i = LN[x] - 1; i >= 0; i--) if (LT[q + i] < t) { if (LY[q + i] < e) e = LY[q + i]; break; }
      const l = o.claro ? F5.NOR : U.clamp((luzEm(cam.x + rx * t, cam.y + ry * t) - atenua(t) + (o.luz || 0)) >> 4, 0, 15), esc = l < F5.NOR ? ((1 - F5.KS[l]) * 256) | 0 : 0, u = Math.min(b.w - 1, ((o.duas && den > 0 ? 1 - f : f) * b.w) | 0), dv = b.h / (yB - yT), al = o.alpha === undefined ? 256 : (o.alpha * 256) | 0;
      for (let y = a, di = a * W + x, v = (a + 0.5 - yT) * dv; y < e; y++, di += W, v += dv) { let c = b.px[(v | 0) * b.w + u]; if (!c) continue; if (esc) c = mixPx(c, FOGC, esc); if (o.tint) c = mixPx(c, C.of(o.tint[0]), (o.tint[1] * 256) | 0); fb[di] = o.blend === 'add' ? addPx(fb[di], c, al) : al < 256 ? mixPx(fb[di], c, al) : c; }
    }
  }
  // projeta um ponto do mundo: { x, y, s (px por célula), d, vis }
  function projeta(X, Y, Z) { const dx = X - cam.x, dy = Y - cam.y, ca = Math.cos(cam.a), sa = Math.sin(cam.a), z = dx * ca + dy * sa; if (z < 0.16) return null; const s = FOC / z, x = W / 2 + (-dx * sa + dy * ca) * s, xi = x | 0; return { x, y: cam.hor + (cam.olho - Z) * s, s, d: z, vis: xi >= 0 && xi < W && zbuf[xi] > z - 0.05 }; }

  /* =========================================================
     2. MAPAS DOS ANDARES
     ========================================================= */
  // letras: # parede  J janela  M espelho  E elevador  D porta  A/Y porta azul/amarela  S passagem secreta  . chão  1-9 cartazes
  const ANDARES = [];
  ANDARES[1] = {
    nome: '7º ANDAR', sub: 'Baias de produtividade (em repouso)', pano: 'cidade', alt: 1, nev: 11, musica: 'fase5',
    m: [
      '################################',
      '########JJJJJJJJJJJJJJJJ########',
      '###....#................########',
      '###....#................########',
      '###....S................########',
      '########................########',
      '########................########',
      '########................########',
      '########................########',
      '########................########',
      '########................########',
      '########................########',
      '########................########',
      '########................########',
      '#########D##########D###########',
      '#####......#....##......########',
      '#####......#....##......########',
      '#####......A....##......########',
      '#M..E......#....##......########',
      '#M..E......#....################',
      '#############EE#################',
      '#############..#################',
      '#############..#################',
      '#############MM#################',
    ],
    zonas: [
      { r: [0, 0, 31, 31], par: 'parede1', piso: 'granito', teto: 'forro', luz: 'forroLuz', amb: 118, lamp: [3, 3, 1, 1], raio: 3.2, i: 96 },
      { r: [8, 2, 23, 13], par: 'parede1', piso: 'carpAzul', teto: 'forro', luz: 'forroLuz', amb: 116, lamp: [4, 3, 1, 1], raio: 3.4, i: 84 },
      { r: [2, 18, 3, 19], par: 'elevParede', piso: 'elevPiso', teto: 'elevTeto', luz: 'elevTeto', amb: 170, lamp: [9, 9, 0, 0], raio: 2, i: 30 },
      { r: [13, 21, 14, 22], par: 'elevParede', piso: 'elevPiso', teto: 'elevTeto', luz: 'elevTeto', amb: 170, lamp: [9, 9, 0, 0], raio: 2, i: 30 },
    ],
    ini: [3, 19, Math.PI],
    baias: [[9, 3, 'n'], [11, 3, 'n'], [13, 3, 'n'], [9, 5, 's'], [11, 5, 's'], [13, 5, 's'], [17, 9, 'n'], [19, 9, 'n'], [21, 9, 'n'], [17, 11, 's'], [19, 11, 's'], [21, 11, 's']],
  };

  /* =========================================================
     3. MONTAGEM DO ANDAR
     ========================================================= */
  const tid = n => F5.id(n);
  function novaDef(o) { const i = nDef++; dT[i] = o.t; dTex[i] = o.tex === undefined ? -1 : typeof o.tex === 'string' ? tid(o.tex) : o.tex; dTex2[i] = o.tex2 ? tid(o.tex2) : -1; dTopo[i] = o.topo ? tid(o.topo) : 0; dH[i] = o.h === undefined ? 9 : o.h; const b = o.b || [0, 0, 1, 1]; dX0[i] = b[0]; dY0[i] = b[1]; dX1[i] = b[2]; dY1[i] = b[3]; dAb[i] = 0; dFuro[i] = o.furo || 0; dO[i] = o.o || 0; dRec[i] = o.rec === undefined ? 0.5 : o.rec; return i; }

  function montaAndar(n) {
    const A = ANDARES[n]; nDef = 1; const nn = N * N;
    M = { n, A, alt: A.alt, nev: A.nev, ceu: !!A.ceu, pano: A.pano ? KA.art.get('f5:' + A.pano) : null, cel: new Uint8Array(nn), ev: new Uint8Array(33 * 33), eh: new Uint8Array(33 * 33), par: new Int32Array(nn), piso: new Int32Array(nn), teto: new Int32Array(nn), pisoT: null, tetoT: null, lm: new Uint8Array(65536), lb: new Float32Array(65536), luzes: [], portas: [], visto: new Uint8Array(nn), livre: new Uint8Array(nn), mapa: A.m, par2: A.par2 ? tid(A.par2) : 0 };
    const at = (x, y) => (A.m[y] && A.m[y][x]) || '#', chao = c => !'#JMEDAYS123456789 '.includes(c), cache = {};
    const zona = (x, y) => { let z = A.zonas[0]; for (const q of A.zonas) if (x >= q.r[0] && y >= q.r[1] && x <= q.r[2] && y <= q.r[3]) z = q; return z; };
    M.zona = zona;
    const def = (k, o) => cache[k] || (cache[k] = novaDef(o));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const c = at(x, y), q = y * N + x, z = zona(x, y); M.par[q] = tid(z.par); M.piso[q] = tid(z.piso); M.teto[q] = tid(z.teto);
      if (c === '#' || c === ' ') M.cel[q] = def('#', { t: PAREDE });
      else if (c === 'J') { const v = 1 + ((U.hash2(x, y, 7) * 3) | 0); M.cel[q] = def('J' + v, { t: PAREDE, tex: 'janela' + v, furo: 1 }); }
      else if (c === 'M') M.cel[q] = def('M', { t: ESPELHO, tex: 'espelho', furo: 3 });
      else if (c >= '1' && c <= '9') M.cel[q] = def(c, { t: PAREDE, tex: A.cartaz[c] });
      else if ('DAYSE'.includes(c)) {
        const vert = chao(at(x - 1, y)) || chao(at(x + 1, y)) ? 0 : 1; let b = [0, 0, 1, 1]; if (c === 'E') { const antes = vert === 0 ? at(x, y - 1) === 'E' : at(x - 1, y) === 'E'; b = [antes ? 2 : 1, 0, 1, 1]; }
        const id = novaDef({ t: PORTA, tex: { D: 'porta', A: 'portaAzul', Y: 'portaAmar', E: 'elevador' }[c], o: vert, b, rec: c === 'S' ? (A.secreta && A.secreta[x + ',' + y]) || 0.98 : 0.5 });
        M.cel[q] = id; M.par[q] = tid(c === 'E' ? 'elevParede' : 'batente'); M.portas.push({ x, y, c, id, ab: 0, alvo: 0, eixo: vert });
      } else M.livre[q] = 1;
    }
    // baias: divisória fina em volta, mesa com tampo e abertura para o corredor
    const DV = ['divA', 'divB', 'divC', 'divD'].map(t => novaDef({ t: 0, tex: t, h: 0.5 })), aresta = (x0, y0, x1, y1, id) => { if (x0 === x1) for (let y = Math.min(y0, y1); y < Math.max(y0, y1); y++) M.ev[y * 33 + x0] = typeof id === 'function' ? id(x0, y) : id; else for (let x = Math.min(x0, x1); x < Math.max(x0, x1); x++) M.eh[y0 * 33 + x] = typeof id === 'function' ? id(x, y0) : id; };
    M.aresta = aresta; const dv = (x, y) => DV[(U.hash2(x, y, 31) * 4) | 0];
    for (const [x, y, lado] of A.baias || []) {
      const topo = lado === 's' ? y : y + 2, fr = lado === 's' ? y + 2 : y; aresta(x, topo, x + 2, topo, dv); aresta(x, y, x, y + 2, dv); aresta(x + 2, y, x + 2, y + 2, dv); aresta(x + 1, fr, x + 2, fr, dv);
      for (let i = 0; i < 2; i++) { const cx = x + i, cy = lado === 's' ? y : y + 1; M.cel[cy * N + cx] = def('mesa' + lado + i, { t: CAIXA, tex: 'mesaLado', topo: i ? 'mesaTopo2' : 'mesaTopo1', h: 0.33, b: lado === 's' ? [0, 0, 1, 0.5] : [0, 0.5, 1, 1], o: lado === 's' ? 0 : 1 }); M.livre[cy * N + cx] = 1; }
    }
    luzDoAndar(); atualizaPlanos();
    return M;
  }
  // tabelas de textura do piso e do forro já multiplicadas para cada tamanho
  function atualizaPlanos() { M.pisoT = [0, 1, 2].map(m => M.piso.map(t => t * (65536 >> (m * 2)))); M.tetoT = [0, 1, 2].map(m => M.teto.map(t => t * (65536 >> (m * 2)))); }

  // luz: ambiente da zona + lâmpadas (que não atravessam paredes) + sol das janelas
  function luzDoAndar() {
    const A = M.A, lb = M.lb;
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) lb[y * 256 + x] = M.zona(x >> 3, y >> 3).amb;
    for (const z of A.zonas) { const [dx, dy, ox, oy] = z.lamp || [99, 99, 99, 99]; for (let y = z.r[1] + oy; y <= z.r[3]; y += dy) for (let x = z.r[0] + ox; x <= z.r[2]; x += dx) if (M.livre[y * N + x] && M.zona(x, y) === z) novaLuz(x + 0.5, y + 0.5, z.raio, z.i, z); }
    // manchas de sol no chão, inclinadas, com a sombra da esquadria
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if ((M.A.m[y] || '')[x] === 'J') for (let j = 0; j < 22; j++) for (let i = -2; i < 26; i++) {
      const dy = (j + 0.5) / 8, u = (i + 0.5) / 8 - dy * 0.55; if (u < 0.12 || u > 0.9 || Math.abs(u - 0.5) < 0.045 || dy < 0.25) continue; const X = x * 8 + i, Y = (y + 1) * 8 + j; if (M.livre[(Y >> 3) * N + (X >> 3)]) lb[Y * 256 + X] += 74 * (1 - dy / 3.4);
    }
    for (let i = 0; i < 65536; i++) M.lm[i] = U.clamp(lb[i], 0, 255);
  }
  function novaLuz(x, y, r, i, z) {
    const L = { x, y, k: 1, idx: [], val: [], z, cel: (y | 0) * N + (x | 0), on: tid(z.luz), off: tid(z.apagada || 'forroOff') }; M.teto[L.cel] = L.on;
    // células alcançáveis a partir da lâmpada sem atravessar parede
    const vis = new Set([L.cel]), fila = [L.cel]; while (fila.length) { const c = fila.pop(), cx = c & 31, cy = c >> 5; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = cx + a, Y = cy + b, q = Y * N + X; if (X < 0 || Y < 0 || X > 31 || Y > 31 || vis.has(q) || Math.hypot(X + 0.5 - x, Y + 0.5 - y) > r + 0.7) continue; if (!M.livre[q]) { vis.add(q); continue; } vis.add(q); fila.push(q); } }
    for (const c of vis) for (let j = 0; j < 8; j++) for (let k = 0; k < 8; k++) { const X = (c & 31) * 8 + k, Y = (c >> 5) * 8 + j, d = Math.hypot((X + 0.5) / 8 - x, (Y + 0.5) / 8 - y) / r; if (d < 1) { const v = i * (1 - d * d) * (1 - d * d); L.idx.push(Y * 256 + X); L.val.push(v); M.lb[Y * 256 + X] += v; } }
    M.luzes.push(L); return L;
  }
  // muda a força de uma lâmpada (0..1) sem refazer o mapa inteiro
  function ajustaLuz(L, k) { if (Math.abs(k - L.k) < 0.02) return; const d = k - L.k, lb = M.lb, lm = M.lm; for (let i = 0; i < L.idx.length; i++) { const q = L.idx[i], v = (lb[q] += L.val[i] * d); lm[q] = v < 0 ? 0 : v > 255 ? 255 : v; } L.k = k; const t = k > 0.45 ? L.on : L.off; if (M.teto[L.cel] !== t) { M.teto[L.cel] = t; for (let m = 0; m < 3; m++) M.tetoT[m][L.cel] = t * (65536 >> (m * 2)); } }

  /* ---------- colisão ---------- */
  function bloqueado(x, y, r) {
    const x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      if (cx < 0 || cy < 0 || cx > 31 || cy > 31) return true; const d = M.cel[cy * N + cx]; if (!d) continue; const t = dT[d];
      if (t === PORTA) { if (dAb[d] < 0.8) return true; } else if (t === CAIXA) { if (x + r > cx + dX0[d] && x - r < cx + dX1[d] && y + r > cy + dY0[d] && y - r < cy + dY1[d]) return true; } else return true;
    }
    if (x1 !== x0) for (let cy = y0; cy <= y1; cy++) if (M.ev[cy * 33 + x1]) return true;
    if (y1 !== y0) for (let cx = x0; cx <= x1; cx++) if (M.eh[y1 * 33 + cx]) return true;
    return false;
  }
  function anda(o, dx, dy, r) { let bateu = false; if (dx) { if (!bloqueado(o.x + dx, o.y, r)) o.x += dx; else bateu = true; } if (dy) { if (!bloqueado(o.x, o.y + dy, r)) o.y += dy; else bateu = true; } return bateu; }

  /* =========================================================
     4. KINHU
     ========================================================= */
  let P = null, tick = 0;

  /* =========================================================
     8. CENA
     ========================================================= */
  KA.scene('fase5', {
    pausable: true,
    preload() { return [...F5.tarefas()]; },
    init(o) {
      tick = 0; montaAndar(1); const [x, y, a] = M.A.ini; P = { x, y, a, vx: 0, vy: 0, va: 0, passo: 0 };
      for (const p of M.portas) if (p.c === 'E' && p.x === 4) p.alvo = 1;
      KA.audio.play('fase5');
    },
    update() {
      tick++; const gira = (I.down('tr') || (I.down('right') && !I.down('sr')) ? 1 : 0) - (I.down('tl') || (I.down('left') && !I.down('sl')) ? 1 : 0), lado = (I.down('sr') || I.down('r') ? 1 : 0) - (I.down('sl') || I.down('l') ? 1 : 0), fr = (I.down('up') ? 1 : 0) - (I.down('down') ? 1 : 0);
      P.va = U.approach(P.va, gira * 0.043, gira ? 0.006 : 0.012); P.a = U.mod(P.a + P.va, TAU); const v = I.down('b') ? 0.075 : 0.048, ca = Math.cos(P.a), sa = Math.sin(P.a);
      let vx = (ca * fr - sa * lado) * v, vy = (sa * fr + ca * lado) * v; if (fr && lado) { vx *= 0.72; vy *= 0.72; }
      P.vx = U.lerp(P.vx, vx, 0.22); P.vy = U.lerp(P.vy, vy, 0.22); anda(P, P.vx, P.vy, 0.22); P.passo += Math.hypot(P.vx, P.vy) * 5;
      for (const p of M.portas) { if (Math.hypot(P.x - p.x - 0.5, P.y - p.y - 0.5) < 1.3) p.alvo = 1; if (p.ab !== p.alvo) { p.ab = U.approach(p.ab, p.alvo, 0.03); dAb[p.id] = p.ab; } }
    },
    draw(g) {
      cam.x = P.x; cam.y = P.y; cam.a = P.a; cam.olho = 0.52 + Math.sin(P.passo) * 0.012; cam.hor = 90;
      preparaCeu(); raios(); planos(); colunas();
      g.rect(0, VH, W, 36, '#20243e');
      KA.ui.hud(g, { hearts: false });
    },
    bot() { return { up: true, right: tick % 200 > 150 }; },
  });
})(typeof window !== 'undefined' ? window : globalThis);
