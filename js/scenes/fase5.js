'use strict';
/* =========================================================
   FASE 5 — SONO PÓS-ALMOÇO (primeira pessoa).
   Um raycaster que passa dos clássicos dos anos 90: paredes,
   piso e forro texturizados com mapa de luz, divisórias baixas
   (dá para ver as cabeças por cima), móveis em caixa com tampo,
   vidro, janelas com a cidade e um espelho de verdade no elevador.

   1. motor de raios           6. chefe
   2. mapas dos andares        7. roteiro dos andares
   3. montagem do andar        8. desenho, mãos e painel
   4. Kinhu, café, itens       9. robô
   5. gente com sono (acorda)  10. cena
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, G = KA.game, I = KA.input, F5 = KA.f5, fx = KA.fx, W = KA.W;
  const g0 = KA.gfx, fb = g0.fb, mixPx = g0.mixPx, addPx = g0.addPx, B4 = D.B4, TAU = U.TAU, PI = Math.PI, cos = Math.cos, sin = Math.sin, hyp = Math.hypot;

  /* =========================================================
     1. MOTOR DE RAIOS
     Mundo em células de 1x1; ângulo 0 = leste, cresce no sentido
     horário (y aponta para o sul). A área 3D tem 384x180.
     ========================================================= */
  const VH = 180, FOC = 296, N = 32, HM = 12;
  // tipos de célula especial
  const PAREDE = 1, PORTA = 2, CAIXA = 3, ESPELHO = 4, VERGA = 255; // VERGA: pedaço de parede acima de uma porta aberta
  // tabelas das definições (o raio só lê números)
  const dT = new Uint8Array(256), dTex = new Int32Array(256), dTex2 = new Int32Array(256), dTopo = new Int32Array(256), dH = new Float32Array(256), dX0 = new Float32Array(256), dY0 = new Float32Array(256), dX1 = new Float32Array(256), dY1 = new Float32Array(256), dAb = new Float32Array(256), dFuro = new Uint8Array(256), dO = new Uint8Array(256), dRec = new Float32Array(256);
  let nDef = 1; dT[VERGA] = 5; dH[VERGA] = 9;
  // tabela luz (0..~530) -> deslocamento do nível de luz na textura, para cada tamanho
  const SH = [0, 1, 2].map(m => { const a = new Int32Array(560); for (let i = 0; i < 560; i++) a[i] = U.clamp((i - 256) >> 4, 0, F5.NL - 1) * (4096 >> (m * 2)); return a; });
  // resultado dos raios
  const zbuf = new Float32Array(W), HN = new Uint8Array(W), HT = new Float32Array(W * HM), HE = new Float32Array(W * HM), HL = new Int16Array(W * HM), HU = new Uint8Array(W * HM), HD = new Uint8Array(W * HM), HK = new Int32Array(W * HM), HC = new Int32Array(W * HM), H2 = new Int32Array(W * HM); // H2 = textura da metade de cima (pé-direito duplo)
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
    const ca = Math.cos(cam.a), sa = Math.sin(cam.a), cel = M.cel, ev = M.ev, eh = M.eh, par = M.par, par2 = M.par2, alto = M.alt > 1, px = cam.x, py = cam.y;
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
              const fr = vert ? my * N + mx - sx : (my - sy) * N + mx;
              if (u >= 0) { const i = b + n; HT[i] = t; HE[i] = t; HU[i] = U.clamp(u * 64, 0, 63); HD[i] = d; HK[i] = dTex[d] < 0 ? par[fr] : dTex[d]; H2[i] = dTex2[d] < 0 ? par2[fr] : dTex2[d]; HC[i] = c0; HL[i] = 256 + luzEm(ox + rx * (t - 0.06), oy + ry * (t - 0.06)) - atenua(t) - (vert ? 20 : 0); n++; fim = t; break; }
              if (alto && dTex2[d] < 0 && n < HM - 2) { const i = b + n; HT[i] = t; HE[i] = t; HU[i] = U.clamp(al * 64, 0, 63); HD[i] = VERGA; HK[i] = H2[i] = par2[fr]; HC[i] = 0; HL[i] = 256 + luzEm(ox + rx * (t - 0.06), oy + ry * (t - 0.06)) - atenua(t) - (vert ? 20 : 0); n++; }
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
          const i = b + n; HT[i] = t; HE[i] = t; HU[i] = u; HD[i] = q; HK[i] = H2[i] = dTex[q]; HC[i] = 0; HL[i] = 256 + luzEm(ox + rx * (t - 0.05), oy + ry * (t - 0.05)) - atenua(t); n++; refl = true;
          if (lado === 0) { const p = sx > 0 ? mx : mx + 1; ox = 2 * p - ox; rx = -rx; sx = -sx; mx += sx; } else { const p = sy > 0 ? my : my + 1; oy = 2 * p - oy; ry = -ry; sy = -sy; my += sy; }
        } else if (q && (dT[q] === PAREDE || dT[q] === ESPELHO)) {
          const i = b + n; const fr = lado === 0 ? my * N + mx - sx : (my - sy) * N + mx, tex = dTex[q] < 0 ? par[fr] : dTex[q]; H2[i] = dTex2[q] < 0 ? par2[fr] : dTex2[q];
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
  function ceu(y0, y1) { const p = M.pano, px = p.px, off = p.hy - Math.round(cam.hor); for (let y = y0; y < y1; y++) { const r = Math.min(p.h - 1, Math.abs(y + off)) * p.w; /* acima da imagem o céu espelha: nada de estrela esticada */ for (let x = 0, di = y * W; x < W; x++, di++) fb[di] = px[r + pu[x]]; } }

  // pinta as colunas de trás para a frente
  function colunas() {
    const olho = cam.olho, hor = cam.hor, alt = M.alt;
    for (let x = 0; x < W; x++) {
      const b = x * HM; let ln = 0;
      for (let i = b + HN[x] - 1; i >= b; i--) {
        const t = HT[i], d = HD[i], verga = d === VERGA, h = verga || dT[d] === PAREDE || dT[d] === PORTA || dT[d] === ESPELHO ? alt : Math.min(alt, dH[d]), s = FOC / t, m = t > 9 ? 2 : t > 4.6 ? 1 : 0, l = Math.max(0, HL[i]) | 0;
        const yT = hor - (h - olho) * s, yB = hor + olho * s, y0 = Math.max(0, Math.ceil(yT - 0.5)), y1 = Math.min(VH, Math.ceil(yB - 0.5)), dv = 64 / s, dvi = (dv * 65536) | 0;
        if (y1 > y0) {
          const v0 = (y0 + 0.5 - yT) * dv + (h < 1 ? 64 * (1 - h) : 0), furo = dFuro[d];
          if (furo) {
            if (furo === 1) { const p = M.pano, off = p.hy - Math.round(hor); for (let y = y0, di = y0 * W + x; y < y1; y++, di += W) fb[di] = p.px[U.clamp(y + off, 0, p.h - 1) * p.w + pu[x]]; }
            else if (furo === 2) { GT[x] = t; GX[x] = (HK[i] * 65536 + F5.NOR * 4096 + HU[i]) | 0; GY[x] = yT; GS[x] = dv; }
            tracoFuro(x, y0, y1, (v0 * 65536) | 0, dvi, HK[i], HU[i], l, m, furo);
          } else if (h > 1.001) { // parede alta: textura de cima + textura de baixo
            const ym = U.clamp(Math.ceil(hor - (1 - olho) * s - 0.5), y0, y1), t2 = H2[i], vt = (y0 + 0.5 - yT) * dv + 64 * (2 - h);
            if (ym > y0) traco(x, y0, ym, (vt * 65536) | 0, dvi, t2, HU[i], l, m);
            if (y1 > ym && !verga) traco(x, ym, y1, ((ym + 0.5 - (hor - (1 - olho) * s)) * dv * 65536) | 0, dvi, HK[i], HU[i], l, m);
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
      for (let i = b; i < b + HN[x] && ln < 8; i++) { const d = HD[i]; if (d === VERGA || dFuro[d] || dT[d] === PAREDE || dT[d] === PORTA) continue; const te = HE[i], h = dH[d]; if (h >= alt) break; const y = Math.ceil(hor + ((olho - h) * FOC) / (dT[d] === CAIXA && h < olho ? te : HT[i]) - 0.5); if (y < topo) topo = y; LT[x * 8 + ln] = te; LY[x * 8 + ln] = topo; ln++; }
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
  /* paredes  # parede  J janela  M espelho  E elevador  D porta  A/Y porta azul/amarela  S passagem secreta  T estante que desliza
              U auditório  C cafeteira  Q quadro (luz ou alavanca)  G geladeira  1-9 texturas de A.tex
     móveis   s sofá  m mesinha  n mesa de reunião  l balcão  p poltrona  x caixa  k palco
     objetos  f planta  g bebedouro  r lixeira  c cadeira vazia  ? relógio de ponto
     gente    j Júnior  a b e d sonolentos  z dorme em pé  t TI  $ financeiro  h cadeira  v vigia  & copiadora
     itens    o vale  + pão de queijo  ! expresso  % cappuccino  = garrafa cheia  * figurinha  ~ cartão  i vida  @ começo */
  const ANDARES = [];
  const ELEV = { par: 'elevParede', piso: 'elevPiso', teto: 'elevTeto', luz: 'elevTeto', apagada: 'elevTeto', amb: 172, lamp: [9, 9, 0, 0], raio: 2, i: 26, cab: true };
  ANDARES[1] = {
    nome: 'TERCEIRO ANDAR', sub: 'Baias de produtividade (em repouso)', pano: 'cidade', alt: 1, nev: 10, musica: 'fase5', fig: 0,
    m: [
      '################################',
      '########JJJJJJJJJJJJJJJJ########',
      '###o*o##..o.......o.....f....f##',
      '###.%.##....o........o...znnz.##',
      '###ooo.S..................nn~.##',
      '########..................z...##',
      '##f.s..#..o......o............##',
      '##.....#...o...b....o...C#######',
      '##@..j.D..o.......o..e..########',
      '##.....#...............?#s..f.##',
      '##g.mr.#.......a.f.ss...D....+##',
      '########...........mo..f#m.d.o##',
      '########..........o.a...#soo..##',
      '########g...d..........r########',
      '#########D#####A####C###########',
      '########....#......#############',
      '########.=..#f....f#############',
      '########o!o.#......#############',
      '###############EE1##############',
      '###############..###############',
      '###############..###############',
      '###############MM###############',
    ],
    tex: { 1: 'elevBotoes3', C: 'cafeteira1', S: 'secreta1' }, cartao: 'A',
    zonas: [
      { r: [0, 0, 31, 31], par: 'parede1', piso: 'granito', teto: 'forro', luz: 'forroLuz', amb: 104, lamp: [3, 3, 1, 1], raio: 3.2, i: 76 },
      { r: [8, 2, 23, 13], par: 'parede1', piso: 'carpAzul', teto: 'forro', luz: 'forroLuz', amb: 100, lamp: [4, 3, 1, 1], raio: 3.3, i: 72 },
      { r: [24, 2, 29, 6], par: 'parede1', piso: 'carpAzul', teto: 'forro', luz: 'forroLuz', amb: 104, lamp: [3, 3, 1, 1], raio: 3, i: 74 },
      Object.assign({ r: [15, 19, 16, 20] }, ELEV),
    ],
    baias: [[9, 3, 'n'], [11, 3, 'n'], [13, 3, 'n'], [9, 5, 's'], [11, 5, 's'], [13, 5, 's'], [17, 3, 'n'], [19, 3, 'n'], [21, 3, 'n'], [17, 5, 's'], [19, 5, 's'], [21, 5, 's'], [9, 9, 'n'], [11, 9, 'n'], [13, 9, 'n'], [9, 11, 's'], [11, 11, 's'], [13, 11, 's']],
    vidros: [[24, 2, 24, 6]],
    dorm: [['s', 14, 5.92, 'n'], ['r', 20, 4.05, 's'], ['s', 12, 11.92, 'n']],
    placas: [['voce', 7, 6.95, 'o'], ['descaf', 7, 9.98, 'o'], ['trabalhe', 24, 8.5, 'o'], ['energia', 12.5, 14, 'n'], ['dias', 8, 9.6, 'l'], ['travesseiro', 27.5, 9, 's'], ['email', 27, 2, 's'], ['silencio', 24, 12, 'o']],
    letreiros: [['pBaias', 8.7, 8.5, 'x'], ['pReuniao', 23.4, 6.5, 'x'], ['pElev', 15.5, 13.3, 'y'], ['pElev', 15.95, 17.3, 'y'], ['pSoneca', 23.4, 10.5, 'x']],
    sai: [15, 19, 16, 20], abre: [[7, 8, 'junior']],
  };
  ANDARES[2] = {
    nome: 'QUARTO ANDAR', sub: 'Salas, copa e nenhuma lâmpada', pano: 'cidade', alt: 1, nev: 12, musica: 'fase5', fig: 1,
    m: [
      '################################',
      '################################',
      '################################',
      '#########o*o####################',
      '#########.i.####################',
      '#########o.%####################',
      '########GC#S##########12Q21#####',
      '########.....g#######1.......1##',
      '########l.....#######2..o....2##',
      '###MM###l..mm.#......1.12.21.1##',
      '###..###l..mmo#.nnnn.2...t...2##',
      '###..###...b..#.nnnn.1.12.21.1##',
      '###EE###o...+.#......2...o...2##',
      '##....##......#......1.....t.1##',
      '##....####D####......####D######',
      '##....Y.......o........o....h.##',
      '##....#..e.........o.........?##',
      '#########D###......####D########',
      '######s.z.s####EE3##........####',
      '######..!..####..###....c..f####',
      '######o.z.o####..###..v.m~..####',
      '######s.o.s####MM###........####',
      '################################',
    ],
    tex: { 1: 'rack1', 2: 'rack2', 3: 'elevBotoes4', C: 'cafeteira2', S: 'secreta2', Q: 'quadroLuz0', G: 'geladeira' }, cartao: 'Y',
    zonas: [
      { r: [0, 0, 31, 31], par: 'parede2', piso: 'carpRoxo', teto: 'forro2', luz: 'forroLuz2', apagada: 'forroOff2', amb: 52, claro: 70, lamp: [4, 2, 1, 0], raio: 3.3, i: 84, escuro: true },
      { r: [8, 3, 13, 13], par: 'azulejo', piso: 'pisoCopa', teto: 'forro2', luz: 'forroLuz2', apagada: 'forroOff2', amb: 54, claro: 74, lamp: [3, 3, 1, 1], raio: 3, i: 82, escuro: true },
      { r: [15, 9, 20, 14], par: 'parede2', piso: 'carpRoxo', teto: 'forro2', luz: 'forroLuz2', apagada: 'forroOff2', amb: 50, claro: 70, lamp: [3, 3, 1, 1], raio: 3, i: 82, escuro: true },
      { r: [22, 7, 28, 13], par: 'parede2', piso: 'granito', teto: 'forro2', luz: 'forroLuz2', apagada: 'forroOff2', amb: 48, claro: 64, lamp: [3, 3, 0, 1], raio: 3, i: 78, escuro: true },
      { r: [20, 18, 27, 21], par: 'parede2', piso: 'granito', teto: 'forro2', luz: 'forroLuz2', apagada: 'forroOff2', amb: 54, claro: 70, lamp: [3, 2, 1, 1], raio: 3, i: 76, escuro: true },
      { r: [2, 13, 5, 16], par: 'parede2', piso: 'granito', teto: 'forro2', luz: 'forroLuz2', apagada: 'forroOff2', amb: 54, claro: 74, lamp: [2, 2, 1, 1], raio: 2.6, i: 74, escuro: true },
      Object.assign({ r: [15, 19, 16, 20] }, ELEV), Object.assign({ r: [3, 10, 4, 11] }, ELEV),
    ],
    emerg: [[10, 15], [16, 16], [22, 15], [28, 16], [25, 8], [11, 10], [24, 19], [18, 12], [8, 19]],
    vidros: [[15, 15, 17, 15], [18, 15, 21, 15]],
    dorm: [['s', 16.9, 9.62, 's'], ['r', 18.8, 9.62, 's'], ['r', 17.2, 12.38, 'n'], ['s', 19.1, 12.38, 'n']],
    placas: [['descaf', 12.4, 14, 'n'], ['copa', 13.99, 9, 'o'], ['silencio', 7.5, 18, 's'], ['energia', 18, 9, 's'], ['email', 27, 15, 's'], ['dias', 12.5, 17, 'n'], ['travesseiro', 20, 19.5, 'l'], ['trabalhe', 3.9, 17, 'n']],
    letreiros: [['pCPD', 25.5, 15.25, 'y'], ['pCopa', 10.5, 15.25, 'y'], ['pReuniao', 17.5, 15.25, 'y'], ['pVigia', 23.5, 16.75, 'y'], ['pSoneca', 9.5, 16.75, 'y'], ['pElev', 7.3, 15.5, 'x']],
    sai: [3, 10, 4, 11],
    onda: [['a', 9.5, 15.5], ['d', 13.5, 16.4], ['h', 7.6, 16.5], ['b', 17.5, 16.5]],
  };
  ANDARES[3] = {
    nome: 'QUINTO ANDAR', sub: 'Arquivo morto (de sono)', alt: 2, nev: 11, musica: 'fase5', fig: 2,
    m: [
      '################################',
      '################################',
      '################################',
      '################################',
      '################################',
      '################################',
      '################################',
      '################################',
      '################################',
      '###MM###########################',
      '###..###########################',
      '###..###########################',
      '###EE4#########Q########C#######',
      '##.......1..&.....3....o...f####',
      '##.......2........1....t....####',
      '##.x..o..3..x.....2.........####',
      '##..12...1.....x..3..12..31.####',
      '##..31...2..12....1..31..12.####',
      '##.....a.3..31....T......o..U###',
      '##..23...1......x.T.........####',
      '##..12...2.o..23..T..x...x..####',
      '##.......3....12..2..23..13.####',
      '##.xx....1.$......1..12..21.####',
      '##......o.....b...3.........####',
      '##.h............o.2...&..$..####',
      '##...?............3o.......+####',
      '#######S########################',
      '#####o.o.#######################',
      '#####*o!.#######################',
      '################################',
    ],
    tex: { 1: 'estante1', 2: 'estante2', 3: 'estante3', 4: 'elevBotoes5', C: 'cafeteira3', S: 'secreta3', T: 'estante1', Q: 'alavanca0', U: 'portaDupla' },
    zonas: [
      { r: [0, 0, 31, 31], par: 'bloco', par2: 'blocoA', piso: 'concreto', teto: 'tetoAlto', luz: 'tetoAltoLuz', apagada: 'tetoAltoOff', amb: 82, lamp: [4, 4, 2, 1], raio: 4.2, i: 104 },
      { r: [9, 13, 17, 25], par: 'bloco', par2: 'blocoA', piso: 'concreto', teto: 'tetoAlto', luz: 'tetoAltoLuz', apagada: 'tetoAltoOff', amb: 74, lamp: [4, 4, 2, 1], raio: 4.2, i: 104, pisca: true },
      Object.assign({ par2: 'elevParede', r: [3, 10, 4, 11] }, ELEV),
    ],
    faixa: [[2, 13, 8, 14], [16, 17, 20, 21], [26, 17, 27, 19]],
    dorm: [], placas: [['arquivo', 6.6, 13, 's'], ['silencio', 2, 17, 'l'], ['dias', 28, 15, 'o'], ['travesseiro', 13.5, 26, 'n'], ['email', 23, 26, 'n'], ['palestra', 28, 20.4, 'o'], ['palestra', 28, 16.6, 'o']],
    letreiros: [['pXerox', 13.5, 14.2, 'y'], ['pAudit', 26.6, 18.5, 'x']],
    onda: [['e', 21.6, 14.5], ['d', 23.5, 19.5], ['t', 26.5, 18.5], ['a', 14.5, 17.5], ['h', 26.4, 23.6]],
  };
  const AUD = '######....................######';
  ANDARES[4] = {
    nome: 'AUDITÓRIO', sub: '"Como ficar acordado", com o Coordenador', alt: 2, nev: 7, musica: 'chefe', pano: 'sonho',
    m: ['################################', '################################', '################################', '################################', '################################', '######kkkkkkkkkkkkkkkkkkkk######', '######kkkkkkkkkkkkkkkkkkkk######', AUD, AUD, AUD, '######..pp............pp..######', AUD, AUD, '######..pp............pp..######', AUD, AUD, '######..pp............pp..######', AUD, AUD, '######.........@..........######', '###############U################'],
    tex: { U: 'portaDupla' },
    zonas: [
      { r: [0, 0, 31, 31], par: 'ripado', par2: 'ripadoA', piso: 'carpVerm', teto: 'tetoAlto', luz: 'tetoAltoLuz', apagada: 'tetoAltoOff', amb: 76, lamp: [5, 5, 2, 2], raio: 4.6, i: 92 },
      { r: [0, 0, 31, 6], par: 'cortina', par2: 'cortinaA', piso: 'carpVerm', teto: 'tetoAlto', luz: 'tetoAltoLuz', apagada: 'tetoAltoOff', amb: 108, lamp: [5, 9, 2, 5], raio: 4, i: 80 },
    ],
    // plateia que não aguentou a palestra
    dorm: [['s', 8.5, 10.55, 'n'], ['r', 9.5, 13.55, 'n'], ['s', 8.5, 16.55, 'n'], ['r', 22.5, 10.55, 'n'], ['s', 23.5, 13.55, 'n'], ['r', 22.5, 16.55, 'n']], placas: [['palestra', 6, 12, 'l'], ['palestra', 26, 12, 'o']], letreiros: [],
  };

  /* =========================================================
     3. MONTAGEM DO ANDAR
     ========================================================= */
  const tid = n => F5.id(n), SOLIDO = '#JMEDAYSUCQGT123456789 ';
  const MOVEL = {
    s: { tex: 'sofaLado', topo: 'sofaTopo', h: 28 / 64, b: [0.03, 0.1, 0.97, 0.9] }, m: { tex: 'mesinhaLado', topo: 'mesinhaTopo', h: 18 / 64, b: [0.06, 0.06, 0.94, 0.94] }, n: { tex: 'mesinhaLado', topo: 'mesinhaTopo', h: 18 / 64 },
    l: { tex: 'balcaoLado', topo: 'balcaoTopo', h: 29 / 64, b: [0, 0, 0.72, 1] }, p: { tex: 'poltrona', topo: 'poltronaTopo', h: 24 / 64, b: [0, 0.1, 1, 0.9] }, x: { tex: 'caixaLado', topo: 'caixaTopo', h: 36 / 64, b: [0.07, 0.07, 0.93, 0.93] }, k: { tex: 'palcoLado', topo: 'palcoTopo', h: 14 / 64 },
  };
  function novaDef(o) { const i = nDef++; dT[i] = o.t; dTex[i] = o.tex === undefined ? -1 : typeof o.tex === 'string' ? tid(o.tex) : o.tex; dTex2[i] = o.tex2 ? tid(o.tex2) : -1; dTopo[i] = o.topo ? tid(o.topo) : 0; dH[i] = o.h === undefined ? 9 : o.h; const b = o.b || [0, 0, 1, 1]; dX0[i] = b[0]; dY0[i] = b[1]; dX1[i] = b[2]; dY1[i] = b[3]; dAb[i] = 0; dFuro[i] = o.furo || 0; dO[i] = o.o || 0; dRec[i] = o.rec === undefined ? 0.5 : o.rec; return i; }

  // texturas que o andar usa (para preparar antes de chegar lá)
  function texDo(n) {
    const A = ANDARES[n], L = new Set(['porta', 'batente', 'vidro', ...{ 1: ['portaAzul', 'elevador', 'espelho', 'janela1', 'janela2', 'janela3', 'divA', 'divB', 'divC', 'divD', 'mesaLado', 'mesaTopo1', 'mesaTopo2'], 2: ['portaAmar', 'elevador', 'espelho', 'quadroLuz1', 'forroEmerg'], 3: ['elevador', 'espelho', 'alavanca1', 'estanteA', 'concFaixa'], 4: ['carpLa', 'carpLuz', 'nuvem'] }[n]]);
    for (const z of A.zonas) for (const k of ['par', 'par2', 'piso', 'teto', 'luz', 'apagada']) if (z[k]) L.add(z[k]); for (const k in A.tex) L.add(A.tex[k]); for (const l of A.m) for (const c of l) if (MOVEL[c]) { L.add(MOVEL[c].tex); L.add(MOVEL[c].topo); } return [...L];
  }
  function montaAndar(n, aceso = true) {
    const A = ANDARES[n], nn = N * N; nDef = 1;
    M = { n, A, alt: A.alt, nev: A.nev, ceu: false, pano: A.pano ? KA.art.get('f5:' + A.pano) : null, panoX: 0, cel: new Uint8Array(nn), ev: new Uint8Array(33 * 33), eh: new Uint8Array(33 * 33), par: new Int32Array(nn), par2: new Int32Array(nn), piso: new Int32Array(nn), teto: new Int32Array(nn), pisoT: null, tetoT: null, lm: new Uint8Array(65536), lb: new Float32Array(65536), luzes: [], portas: [], visto: new Uint8Array(nn), livre: new Uint8Array(nn), nav: new Uint8Array(nn), ent: [], solidos: [], cafs: [], q: null, ini: null, mini: null, sujo: true, caixa: {} };
    const at = (x, y) => (A.m[y] && A.m[y][x]) || '#', chao = c => !SOLIDO.includes(c), cache = {}, frente = (x, y) => { for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (chao(at(x + a, y + b))) return { x: x + 0.5 + a * 0.5, y: y + 0.5 + b * 0.5, nx: a, ny: b }; return null; };
    const zona = (x, y) => { let z = A.zonas[0]; for (const q of A.zonas) if (x >= q.r[0] && y >= q.r[1] && x <= q.r[2] && y <= q.r[3]) z = q; return z; };
    M.zona = zona; const def = (k, o) => cache[k] || (cache[k] = novaDef(o));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const c = at(x, y), q = y * N + x, z = zona(x, y); M.par[q] = tid(z.par); M.par2[q] = tid(z.par2 || z.par); M.piso[q] = tid(z.piso); M.teto[q] = tid(z.teto);
      if (c === '#' || c === ' ') M.cel[q] = def('#', { t: PAREDE });
      else if (c === 'J') { const v = 1 + ((U.hash2(x, y, 7) * 3) | 0); M.cel[q] = def('J' + v, { t: PAREDE, tex: 'janela' + v, furo: 1 }); }
      else if (c === 'M') M.cel[q] = def('M', { t: ESPELHO, tex: 'espelho', furo: 3 });
      else if ('CQG123456789'.includes(c)) { M.cel[q] = def(c, { t: PAREDE, tex: A.tex[c] }); const f = frente(x, y); if (f && c === 'C') M.cafs.push(f); if (f && c === 'Q') M.q = Object.assign(f, { d: M.cel[q] }); }
      else if ('DAYSETU'.includes(c)) {
        const vert = chao(at(x - 1, y)) || chao(at(x + 1, y)) ? 0 : 1; let b = [0, 0, 1, 1]; if (c === 'E') { const antes = vert === 0 ? at(x, y - 1) === 'E' : at(x - 1, y) === 'E'; b = [antes ? 2 : 1, 0, 1, 1]; }
        const id = novaDef({ t: PORTA, tex: { D: 'porta', A: 'portaAzul', Y: 'portaAmar', E: 'elevador' }[c] || A.tex[c], tex2: c === 'T' ? 'estanteA' : 0, o: vert, b, rec: c === 'S' ? (n === 3 ? 0.02 : 0.98) : 0.5 });
        M.cel[q] = id; if (c === 'E') { M.par[q] = tid('elevParede'); M.par2[q] = tid(z.par2 || 'elevParede'); } else if ('DAYU'.includes(c)) M.par[q] = tid('batente'); M.nav[q] = 2; M.portas.push({ x, y, c, id, ab: 0, alvo: 0, eixo: vert, tr: null, t: 0 });
      } else { M.livre[q] = 1; M.nav[q] = 1; if (MOVEL[c]) { M.cel[q] = def(c, Object.assign({ t: CAIXA }, MOVEL[c])); M.nav[q] = 0; } else if (c === '@') M.ini = [x + 0.5, y + 0.5]; else if (c !== '.') M.ent.push({ c, x: x + 0.5, y: y + 0.5 }); }
    }
    for (const [x, y, tr] of A.abre || []) for (const p of M.portas) if (p.x === x && p.y === y) p.tr = tr;
    // baias: divisória fina em volta, mesa com tampo e abertura para o corredor; e os vidros da sala de reunião
    const DV = ['divA', 'divB', 'divC', 'divD'].map(t => novaDef({ t: 0, tex: t, h: 0.5 })), VD = novaDef({ t: 0, tex: 'vidro', furo: 2 }), aresta = (x0, y0, x1, y1, id) => { if (x0 === x1) for (let y = Math.min(y0, y1); y < Math.max(y0, y1); y++) M.ev[y * 33 + x0] = typeof id === 'function' ? id(x0, y) : id; else for (let x = Math.min(x0, x1); x < Math.max(x0, x1); x++) M.eh[y0 * 33 + x] = typeof id === 'function' ? id(x, y0) : id; };
    const dv = (x, y) => DV[(U.hash2(x, y, 31) * 4) | 0]; for (const v of A.vidros || []) aresta(...v, VD);
    for (const [x, y, lado] of A.baias || []) {
      const topo = lado === 's' ? y : y + 2, fr = lado === 's' ? y + 2 : y; aresta(x, topo, x + 2, topo, dv); aresta(x, y, x, y + 2, dv); aresta(x + 2, y, x + 2, y + 2, dv); aresta(x + 1, fr, x + 2, fr, dv);
      for (let i = 0; i < 2; i++) { const cx = x + i, cy = lado === 's' ? y : y + 1; M.cel[cy * N + cx] = def('mesa' + lado + i, { t: CAIXA, tex: 'mesaLado', topo: i ? 'mesaTopo2' : 'mesaTopo1', h: 0.33, b: lado === 's' ? [0, 0, 1, 0.5] : [0, 0.5, 1, 1], o: lado === 's' ? 0 : 1 }); M.livre[cy * N + cx] = 1; M.nav[cy * N + cx] = 0; }
    }
    for (const [x0, y0, x1, y1] of A.faixa || []) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ((y === y0 || y === y1 || x === x0 || x === x1) && M.livre[y * N + x]) M.piso[y * N + x] = tid('concFaixa');
    luzDoAndar(aceso); atualizaPlanos(); return M;
  }
  // tabelas de textura do piso e do forro já multiplicadas para cada tamanho
  function atualizaPlanos() { M.pisoT = [0, 1, 2].map(m => M.piso.map(t => t * (65536 >> (m * 2)))); M.tetoT = [0, 1, 2].map(m => M.teto.map(t => t * (65536 >> (m * 2)))); }

  // luz: ambiente da zona + lâmpadas (que não atravessam paredes) + sol das janelas
  function luzDoAndar(aceso) {
    const A = M.A, lb = M.lb, amb = z => (z.escuro && aceso ? z.claro : z.amb); M.aceso = aceso;
    for (let cy = 0; cy < N; cy++) for (let cx = 0; cx < N; cx++) { const a = amb(M.zona(cx, cy)); for (let j = 0; j < 8; j++) lb.fill(a, (cy * 8 + j) * 256 + cx * 8, (cy * 8 + j) * 256 + cx * 8 + 8); }
    for (const z of A.zonas) { const [dx, dy, ox, oy] = z.lamp || [99, 99, 99, 99]; for (let y = z.r[1] + oy; y <= z.r[3]; y += dy) for (let x = z.r[0] + ox; x <= z.r[2]; x += dx) if (M.livre[y * N + x] && M.zona(x, y) === z) { const L = novaLuz(x + 0.5, y + 0.5, z.raio, z.i, z); if (z.escuro && !aceso) { apagaLuz(L); L.k = 0; } } }
    for (const [x, y] of A.emerg || []) novaLuz(x + 0.5, y + 0.5, 2.7, 74, EMERG);
    // manchas de sol no chão, inclinadas, com a sombra da esquadria
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if ((M.A.m[y] || '')[x] === 'J') for (let j = 0; j < 22; j++) for (let i = -2; i < 26; i++) {
      const dy = (j + 0.5) / 8, u = (i + 0.5) / 8 - dy * 0.55; if (u < 0.12 || u > 0.9 || Math.abs(u - 0.5) < 0.045 || dy < 0.25) continue; const X = x * 8 + i, Y = (y + 1) * 8 + j; if (M.livre[(Y >> 3) * N + (X >> 3)]) lb[Y * 256 + X] += 84 * (1 - dy / 3.4);
    }
    passaLuz();
  }
  const EMERG = { luz: 'forroEmerg', apagada: 'forroEmerg' };
  function passaLuz() { const lb = M.lb, lm = M.lm; for (let i = 0; i < 65536; i++) { const v = lb[i]; lm[i] = v < 0 ? 0 : v > 255 ? 255 : v; } }
  function novaLuz(x, y, r, i, z) {
    const L = { x, y, k: 1, idx: [], val: [], z, cel: (y | 0) * N + (x | 0), on: tid(z.luz), off: tid(z.apagada || 'forroOff'), pisca: 0 }; M.teto[L.cel] = L.on;
    // células alcançáveis a partir da lâmpada sem atravessar parede
    const vis = new Set([L.cel]), fl = [L.cel]; while (fl.length) { const c = fl.pop(), cx = c & 31, cy = c >> 5; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = cx + a, Y = cy + b, q = Y * N + X; if (X < 0 || Y < 0 || X > 31 || Y > 31 || vis.has(q) || hyp(X + 0.5 - x, Y + 0.5 - y) > r + 0.7) continue; if (!M.livre[q]) { vis.add(q); continue; } vis.add(q); fl.push(q); } }
    for (const c of vis) for (let j = 0; j < 8; j++) for (let k = 0; k < 8; k++) { const X = (c & 31) * 8 + k, Y = (c >> 5) * 8 + j, d = hyp((X + 0.5) / 8 - x, (Y + 0.5) / 8 - y) / r; if (d < 1) { const v = i * (1 - d * d) * (1 - d * d); L.idx.push(Y * 256 + X); L.val.push(v); M.lb[Y * 256 + X] += v; } }
    M.luzes.push(L); return L;
  }
  function apagaLuz(L) { for (let i = 0; i < L.idx.length; i++) M.lb[L.idx[i]] -= L.val[i]; M.teto[L.cel] = L.off; }
  // muda a força de uma lâmpada (0..1) sem refazer o mapa inteiro
  function ajustaLuz(L, k) { if (Math.abs(k - L.k) < 0.02) return; const d = k - L.k, lb = M.lb, lm = M.lm; for (let i = 0; i < L.idx.length; i++) { const q = L.idx[i], v = (lb[q] += L.val[i] * d); lm[q] = v < 0 ? 0 : v > 255 ? 255 : v; } L.k = k; const t = k > 0.45 ? L.on : L.off; if (M.teto[L.cel] !== t) { M.teto[L.cel] = t; for (let m = 0; m < 3; m++) M.tetoT[m][L.cel] = t * (65536 >> (m * 2)); } }

  /* ---------- colisão, visão e caminhos ---------- */
  function bloqueado(x, y, r) {
    const x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      if (cx < 0 || cy < 0 || cx > 31 || cy > 31) return true; const d = M.cel[cy * N + cx]; if (!d) continue; const t = dT[d];
      if (t === PORTA) { if (dAb[d] < 0.8) return true; } else if (t === CAIXA) { if (x + r > cx + dX0[d] && x - r < cx + dX1[d] && y + r > cy + dY0[d] && y - r < cy + dY1[d]) return true; } else return true;
    }
    if (x1 !== x0) for (let cy = y0; cy <= y1; cy++) if (M.ev[cy * 33 + x1]) return true;
    if (y1 !== y0) for (let cx = x0; cx <= x1; cx++) if (M.eh[y1 * 33 + cx]) return true;
    for (const o of M.solidos) { const a = x - o.x, b = y - o.y, q = r + o.r; if (a * a + b * b < q * q) return true; }
    return false;
  }
  function anda(o, dx, dy, r) { let bateu = false; if (dx) { if (!bloqueado(o.x + dx, o.y, r)) o.x += dx; else bateu = true; } if (dy) { if (!bloqueado(o.x, o.y + dy, r)) o.y += dy; else bateu = true; } return bateu; }
  // o que há entre dois pontos bem próximos, na altura z: 0 = nada, 1 = parede de frente para x, 2 = para y, 3 = móvel
  function barra(x0, y0, x1, y1, z) {
    const a0 = Math.floor(x0), b0 = Math.floor(y0), a1 = Math.floor(x1), b1 = Math.floor(y1);
    if (a0 !== a1) { const e = M.ev[b0 * 33 + Math.max(a0, a1)]; if (e && z < dH[e]) return 1; }
    if (b0 !== b1) { const e = M.eh[Math.max(b0, b1) * 33 + a1]; if (e && z < dH[e]) return 2; }
    const d = M.cel[(b1 & 31) * N + (a1 & 31)]; if (!d) return 0; const t = dT[d];
    if (t === PORTA) { if (dAb[d] > 0.7) return 0; const v = dO[d] === 0, p = (v ? a1 : b1) + dRec[d], q0 = v ? x0 : y0, q1 = v ? x1 : y1; return (q0 - p) * (q1 - p) <= 0 || (a0 !== a1 && dRec[d] > 0.9) || (b0 !== b1 && (dRec[d] > 0.9 || dRec[d] < 0.1)) ? (v ? 1 : 2) : 0; }
    if (t === CAIXA) return z < dH[d] && x1 > a1 + dX0[d] && x1 < a1 + dX1[d] && y1 > b1 + dY0[d] && y1 < b1 + dY1[d] ? 3 : 0;
    return a0 !== a1 ? 1 : 2;
  }
  function visada(x0, y0, x1, y1, z = 0.51) { const n = Math.max(1, Math.ceil(hyp(x1 - x0, y1 - y0) / 0.12)), dx = (x1 - x0) / n, dy = (y1 - y0) / n; let x = x0, y = y0; for (let i = 0; i < n; i++) { if (barra(x, y, x + dx, y + dy, z)) return false; x += dx; y += dy; } return true; }
  const reto = (x0, y0, x1, y1, r) => { const n = Math.ceil(hyp(x1 - x0, y1 - y0) / 0.25); for (let i = 1; i < n; i++) if (bloqueado(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r)) return false; return true; };
  // mapa de distâncias (largura primeiro) até um ponto
  const fila = new Int16Array(N * N), campoP = new Int16Array(N * N), campoB = new Int16Array(N * N);
  function campo(out, x, y, passa) {
    out.fill(-1); let h = 0, t = 0; const q = (y | 0) * N + (x | 0); out[q] = 0; fila[t++] = q;
    while (h < t) { const c = fila[h++], cx = c & 31, cy = c >> 5, d = out[c] + 1; if (cx < 31 && out[c + 1] < 0 && !M.ev[cy * 33 + cx + 1] && passa(c + 1)) { out[c + 1] = d; fila[t++] = c + 1; } if (cx > 0 && out[c - 1] < 0 && !M.ev[cy * 33 + cx] && passa(c - 1)) { out[c - 1] = d; fila[t++] = c - 1; } if (cy < 31 && out[c + N] < 0 && !M.eh[(cy + 1) * 33 + cx] && passa(c + N)) { out[c + N] = d; fila[t++] = c + N; } if (cy > 0 && out[c - N] < 0 && !M.eh[cy * 33 + cx] && passa(c - N)) { out[c - N] = d; fila[t++] = c - N; } }
    return out;
  }
  // vizinha da célula c mais perto do destino do campo f (ou -1)
  function desce(f, c) { const cx = c & 31, cy = c >> 5; let b = f[c] < 0 ? 9999 : f[c], r = -1; const v = (q, e) => { if (!e && f[q] >= 0 && f[q] < b) { b = f[q]; r = q; } }; if (cx < 31) v(c + 1, M.ev[cy * 33 + cx + 1]); if (cx > 0) v(c - 1, M.ev[cy * 33 + cx]); if (cy < 31) v(c + N, M.eh[(cy + 1) * 33 + cx]); if (cy > 0) v(c - N, M.eh[cy * 33 + cx]); return r; }
  const passaZ = c => M.nav[c] === 1 || (M.nav[c] === 2 && dAb[M.cel[c]] > 0.7);

  /* =========================================================
     4. KINHU, CAFÉ, ITENS E PORTAS
     ========================================================= */
  // P = Kinhu, S = estado do andar (roteiro e bandeiras), guarda = o que não volta depois de uma soneca
  let P = null, S = null, T = 0, guarda = { vales: new Set(), gratos: new Set() }, gente = [], itens = [], objs = [], tiros = [], partes = [], letras = [], decal = [];
  const rr = U.rng(1404), CAFE_MAX = 24, Au = KA.audio, A5 = n => KA.art.get('f5:' + n), ESCAN = 0.0135;
  const sfx = (n, o) => Au.sfx(n, o), wrap = a => U.angDiff(0, a);
  // som que vem de um lugar: mais baixo longe, para o lado certo do fone
  function som(n, x, y, vol = 1, rate = 1) { const dx = x - P.x, dy = y - P.y, d = hyp(dx, dy); if (d < 14) sfx(n, { vol: vol / (1 + d * 0.3), pan: U.clamp(sin(U.angDiff(P.a, Math.atan2(dy, dx))) * Math.min(1, d / 2), -0.8, 0.8), rate }); }
  const novoKinhu = (x, y, a) => ({ x, y, a, vx: 0, vy: 0, va: 0, kx: 0, ky: 0, passo: 0, pe: 0, cafe: 18, exp: 0, cap: 0, arma: 'cafe', troca: 0, cool: 0, desde: 99, dur: 20, vazio: 0, enche: 0, inv: 0, cA: false, cY: false, rosto: null, morto: 0, sono: 0, cai: 0, dir: 0, dirT: 0, mira: null, tranco: 0, seq: 0, parado: 0 });
  const aviso = (s, c = '#fff4d8', dur = 110) => { S.aviso = { s, c, t: 0, dur }; };
  const cara = (n, t) => { P.rosto = [n, t]; };
  const dica = (L, ate) => { S.dica = { L, ate, t: 0 }; };

  /* ---------- partículas e letras no mundo ---------- */
  // o = { vx, vy, vz, g, dur, c (cor), s (tamanho) } ou { b: [quadros], un, claro, add }
  function parte(x, y, z, o) { if (partes.length > 190) partes.shift(); partes.push(Object.assign({ x, y, z, vx: 0, vy: 0, vz: 0, g: 0, t: 0, dur: 26 }, o)); }
  function chuvisco(x, y, z, n, cores, o = {}) { for (let i = 0; i < n; i++) { const a = rr() * TAU, v = (o.v || 0.03) * (0.3 + rr() * 0.8); parte(x, y, z, { vx: cos(a) * v, vy: sin(a) * v, vz: (o.up === undefined ? 0.025 : o.up) * (0.3 + rr()), g: o.g === undefined ? 0.0022 : o.g, dur: (o.dur || 30) * (0.6 + rr() * 0.6), c: cores[(rr() * cores.length) | 0], s: (o.s || 0.03) * (0.6 + rr() * 0.7), claro: o.claro }); } }
  const CAF = ['#3a180c', '#74381a', '#b46c2c', '#eab264'].map(C.of), ESP = ['#ecd0a8', '#fff6e8', '#ffffff', '#c89a70'].map(C.of), LUZ = ['#ffffff', '#fff4a0', '#ffd050', '#ffb030'].map(C.of), ROX = ['#4a2a98', '#8a60e0', '#c8a8ff', '#ffffff'].map(C.of), LA = ['#c4c0e4', '#ffffff', '#ffffff'].map(C.of), FOL = ['#48a45c', '#8cd47c', '#1c5038'].map(C.of), PLO = ['#a87844', '#d0a468', '#7a5230', '#ecc890'].map(C.of), PAP = ['#ffffff', '#dfe8f8', '#b8c4e0'].map(C.of), FAI = ['#ffffff', '#ffe070', '#ff9030', '#60c0ff'].map(C.of);
  const RESP = { cafe: ['respingo', CAF], expresso: ['respingo', CAF], cappuccino: ['respEspuma', ESP] };
  function respingo(x, y, z, tipo, k = 1) { const [n, c] = RESP[tipo] || RESP.cafe; parte(x, y, z, { b: A5(n), dur: 15, un: 0.0125 * k }); chuvisco(x, y, z, 6 * k, c, { v: 0.035 }); }
  function letra3(x, y, z, s, c = '#ffffff', dur = 80) { if (letras.length > 7) letras.shift(); letras.push({ x, y, z, s, c, t: 0, dur }); }
  function zinhos(x, y, z, o = {}) { parte(x + (rr() - 0.5) * 0.1, y + (rr() - 0.5) * 0.1, z, { b: [A5('zinho')], un: 0.0105 * (o.k || 1), vz: 0.0062, vx: (rr() - 0.5) * 0.004, vy: (rr() - 0.5) * 0.004, dur: 64, cresce: 1, claro: 1 }); }

  /* ---------- andar, girar, abrir ---------- */
  function moveKinhu() {
    const livre = !S.trava, gira = livre ? (I.down('tr') || (I.down('right') && !I.down('sr')) ? 1 : 0) - (I.down('tl') || (I.down('left') && !I.down('sl')) ? 1 : 0) : 0, lado = livre ? (I.down('sr') || I.down('r') ? 1 : 0) - (I.down('sl') || I.down('l') ? 1 : 0) : 0, fr = livre ? (I.down('up') ? 1 : 0) - (I.down('down') ? 1 : 0) : 0;
    const corre = I.down('b') && fr >= 0 && (fr || lado), pes = P.sono > 0 ? 0.72 : 1; P.corre = corre && hyp(P.vx, P.vy) > 0.05; P.va = U.approach(P.va, gira * (corre ? 0.047 : 0.041), gira ? 0.0055 : 0.012); P.a = U.mod(P.a + P.va, TAU);
    const v = (corre ? 0.084 : 0.055) * pes, ca = cos(P.a), sa = sin(P.a); let vx = (ca * fr - sa * lado) * v, vy = (sa * fr + ca * lado) * v; if (fr && lado) { vx *= 0.72; vy *= 0.72; } if (fr < 0) { vx *= 0.8; vy *= 0.8; }
    P.vx = U.lerp(P.vx, vx, 0.2); P.vy = U.lerp(P.vy, vy, 0.2); P.quer = [vx, vy]; anda(P, P.vx + P.kx, P.vy + P.ky, 0.22); P.kx *= 0.86; P.ky *= 0.86; const vel = hyp(P.vx, P.vy); P.passo += vel * 4.6; P.balanco = U.lerp(P.balanco || 0, Math.min(1, vel / 0.055), 0.12);
    P.pe += vel; if (P.pe > 0.78) { P.pe = 0; sfx('step', { vol: corre ? 0.3 : 0.16, rate: 0.9 + rr() * 0.2 }); } P.parado = vel < 0.004 && !gira ? P.parado + 1 : 0;
    // quem já acordou dá passagem
    for (const e of gente) if (!(e.ok && e.imovel)) { const dx = e.x - P.x, dy = e.y - P.y, d = hyp(dx, dy); if (d < 0.5 && d > 0.01) { if (e.ok && !e.fixo) anda(e, (dx / d) * 0.05, (dy / d) * 0.05, 0.18); else { anda(P, (-dx / d) * 0.05, (-dy / d) * 0.05, 0.22); } } }
    if (P.parado > 480 && (P.parado - 480) % 700 === 40 && P.arma === 'cafe' && P.cafe > 0) { sfx('gulp', { vol: 0.6 }); cara('feliz', 70); } // parado, toma um golinho
    if (P.inv > 0) P.inv--; if (P.sono > 0) P.sono--; if (P.dirT > 0) P.dirT--; if (P.rosto && --P.rosto[1] <= 0) P.rosto = null;
  }
  function abre(p, rate = 1) { p.alvo = 1; som('door', p.x + 0.5, p.y + 0.5, 1, rate); M.sujo = true; }
  function portas() {
    const ca = cos(P.a), sa = sin(P.a), B = I.pressed('b');
    for (const p of M.portas) {
      const dx = p.x + 0.5 - P.x, dy = p.y + 0.5 - P.y, d = hyp(dx, dy) || 0.01, olha = (dx * ca + dy * sa) / d > 0.4, empurra = P.quer && (P.quer[0] * dx + P.quer[1] * dy) / d > 0.02; if (p.t > 0) p.t--;
      if (!p.alvo && d < 1.32 && !S.trava && 'DAYSU'.includes(p.c)) {
        const nega = (s, som2 = 'locked') => { if (p.t > 0 || (!empurra && !(B && olha))) return; p.t = 100; sfx(som2); aviso(s, '#ff9a80'); cara('raiva', 40); };
        if (p.c === 'D') { if (p.tr === 'junior' && !S.jr) nega('O JÚNIOR DORMIU COM A CHAVE!'); else if (empurra || (B && olha)) abre(p); }
        else if (p.c === 'A') { if (P.cA) { if (empurra || (B && olha)) { abre(p); sfx('card'); aviso('CARTÃO AZUL ACEITO', '#8ad0ff'); } } else nega('PRECISA DO CARTÃO AZUL'); }
        else if (p.c === 'Y') { if (!S.luz) nega('LEITOR SEM ENERGIA: LIGUE A LUZ'); else if (P.cY) { if (empurra || (B && olha)) { abre(p); sfx('card'); aviso('CARTÃO AMARELO ACEITO', '#ffe070'); } } else nega('PRECISA DO CARTÃO AMARELO'); }
        else if (p.c === 'S') { if ((B && olha && d < 1.2) || (empurra && olha && d < 0.95 && ++p.emp > 14)) abreSegredo(p); if (!p.emp) p.emp = 0; if (!empurra) p.emp = 0; }
        else if (p.c === 'U' && S.n === 3 && (empurra || (B && olha))) { p.alvo = 1; roteiro(entraAuditorio()); } else if (p.c === 'U' && S.n === 4) nega('NINGUÉM SAI ANTES DO CHEFE ACORDAR!');
      }
      if (p.ab !== p.alvo) { if (p.alvo < p.ab && d < 0.7) continue; const era = p.ab; p.ab = U.approach(p.ab, p.alvo, p.c === 'T' ? 0.0075 : p.c === 'E' ? 0.024 : 0.034); dAb[p.id] = p.ab; if ((era < 0.8) !== (p.ab < 0.8)) M.sujo = true; }
    }
  }
  function abreSegredo(p) { abre(p, 0.7); S.sg = true; sfx('tada'); aviso('PASSAGEM SECRETA!', '#ffe070', 140); G.score(1000); cara('feliz', 90); chuvisco(p.x + 0.5, p.y + 0.5, 0.5, 14, LUZ, { claro: 1 }); }

  /* ---------- garrafa, copinho e pontaria ---------- */
  const ARMAS = { cafe: { cad: 20, v: 0.2, g: 0.0026, dano: 1, nome: 'CAFÉ' }, expresso: { cad: 7, v: 0.28, g: 0.0018, dano: 1, nome: 'EXPRESSO' }, cappuccino: { cad: 32, v: 0.15, g: 0.0044, dano: 3, area: 1.75, nome: 'CAPPUCCINO' } };
  const municao = () => (P.arma === 'expresso' ? P.exp : P.arma === 'cappuccino' ? P.cap : P.cafe);
  function troca(a) { if (P.arma !== a) { P.arma = a; P.troca = 16; sfx('switch', { vol: 0.6 }); } }
  // B segurado corre; um toque rápido troca de bebida (igual no teclado, no controle e no toque). 1, 2 e 3 escolhem direto
  const temOutra = () => ['cafe', 'expresso', 'cappuccino'].filter(a => a !== P.arma && (a === 'cafe' || (a === 'expresso' ? P.exp : P.cap) > 0));
  function trocaRapida() {
    if (S.trava) { P.bt = 0; return; }
    if (I.pressed('b')) { P.bt = 1; P.bUsa = !!S.perto || M.portas.some(p => { const dx = p.x + 0.5 - P.x, dy = p.y + 0.5 - P.y, d = hyp(dx, dy); return !p.alvo && d < 1.45 && 'DAYSU'.includes(p.c) && (dx * cos(P.a) + dy * sin(P.a)) / d > 0.4; }); } // de frente para porta ou painel, B é só "abrir"
    else if (I.down('b')) { if (P.bt) P.bt++; }
    else { if (P.bt > 0 && P.bt < 12 && !P.bUsa && P.enche <= 0) { const L = ['cafe', 'expresso', 'cappuccino'], ok = temOutra(); for (let i = 1; i < 3; i++) { const a = L[(L.indexOf(P.arma) + i) % 3]; if (ok.includes(a)) { troca(a); P.trocou = true; aviso(ARMAS[a].nome + '!', '#ffd090', 40); break; } } } P.bt = 0; }
  }
  // garrafa seca de tudo: ninguém fica preso sem café, a raspa do fundo sempre rende mais uns goles
  function raspa() { if (P.cafe + P.exp + P.cap > 0 || P.enche > 0 || S.trava || S.viagem) { P.seco = 0; return; } if (++P.seco < 200) return; P.seco = 0; P.cafe = 4; P.vazio = 0; sfx('gulp', { vol: 0.7 }); aviso('RASPA DO FUNDO DA GARRAFA! +4', '#ffd090', 90); cara('feliz', 50); }
  // ajuda leve: o tiro procura quem está quase no meio da tela
  function miraAlvo() {
    let best = null, bk = 1; const ver = (x, y, z, r, ref) => { const dx = x - P.x, dy = y - P.y, d = hyp(dx, dy); if (d > 13 || d < 0.1) return; const a = Math.atan2(dy, dx), q = Math.abs(U.angDiff(P.a, a)), lim = Math.max(0.085, Math.atan(r / d) * 1.15); if (q < lim && q / lim + d * 0.03 < bk) { bk = q / lim + d * 0.03; best = { a, d, z, ref }; } };
    for (const e of gente) if (!e.ok && e.vis) ver(e.x, e.y, e.alvoZ || 0.36, e.r, e); if (S.chefe && !S.chefe.fim) ver(S.chefe.x, S.chefe.y, S.chefe.z + 0.8, 0.6, S.chefe); for (const q of tiros) if (!q.meu && q.fragil) ver(q.x, q.y, q.z, 0.34, q); for (const c of S.carneiros) if (!c.fim) ver(c.x, c.y, c.z + 0.2, 0.3, c);
    return best;
  }
  // sem ninguém na mira, o arco termina no que estiver bem na frente (caixa, vaso, parede)
  function longe(a) { const dx = cos(a) * 0.15, dy = sin(a) * 0.15; let x = P.x, y = P.y; for (let i = 1; i < 46; i++) { if (barra(x, y, x + dx, y + dy, 0.3)) return i * 0.15; x += dx; y += dy; for (const o of objs) if (!o.z && hyp(o.x - x, o.y - y) < 0.2) return i * 0.15; } return 7; }
  function armas() {
    if (P.cool > 0) P.cool--; if (P.troca > 0) P.troca--; if (P.vazio > 0) P.vazio--; if (P.tranco > 0) P.tranco--; P.desde++; P.mira = miraAlvo();
    if (I.key && I.key('Digit1')) troca('cafe'); if (I.key && I.key('Digit2') && P.exp) troca('expresso'); if (I.key && I.key('Digit3') && P.cap) troca('cappuccino');
    if (S.trava || P.enche > 0) return; const quer = I.pressed('a') || (I.down('a') && (P.arma === 'expresso' || I.held.a > 12)); if (!quer || P.cool || P.troca > 6) return;
    if (municao() <= 0) { const o = P.arma !== 'cafe' && P.cafe > 0 ? 'cafe' : P.exp ? 'expresso' : P.cap ? 'cappuccino' : 'cafe'; if (o !== P.arma) { troca(o); return; } P.vazio = 22; P.cool = 24; sfx('empty'); cara('susto', 40); aviso(S.n === 4 ? 'SEM CAFÉ! CORRA ATÉ A CALDEIRA' : S.jr ? 'SEM CAFÉ! SIGA A SETA ATÉ A CAFETEIRA' : 'SEM CAFÉ! ESPERE A RASPA DO FUNDO', '#ff9a80'); return; }
    const w = ARMAS[P.arma], m = P.mira, a = m ? m.a : P.a, d = m ? m.d : longe(a), t = Math.max(2, d / w.v), z0 = 0.41, zt = m ? m.z : 0.25; if (P.arma === 'expresso') P.exp--; else if (P.arma === 'cappuccino') P.cap--; else P.cafe--;
    P.cool = P.dur = w.cad; P.desde = 0; P.tranco = 6; P.seq++; S.atirou = T; sfx('throw', { rate: P.arma === 'expresso' ? 1.5 : P.arma === 'cappuccino' ? 0.75 : 1, vol: 0.75 });
    const q = { x: P.x + cos(a) * 0.12, y: P.y + sin(a) * 0.12, z: z0, vx: cos(a) * w.v, vy: sin(a) * w.v, vz: (zt - z0) / t + 0.5 * w.g * t, g: w.g, tipo: P.arma, t: 0, meu: true }; tiros.push(q);
    if (P.arma !== 'cafe' && municao() <= 0) S.voltaCafe = w.cad; q.certo = !!m;
  }
  // o escritório também gosta de café: planta, lixeira, cadeira vazia, monitor...
  const ALTO = { planta: 0.6, bebedouro: 0.68, lixeira: 0.27, cadeira: 0.36, monitor: 0.62 };
  function reage(o, q) {
    o.bal = 24; o.toc = (o.toc || 0) + 1; const novo = o.id && !guarda.gratos.has(o.id), diz = (s, c) => letra3(o.x, o.y, (ALTO[o.n] || 0.4) + 0.16, s, c || '#ffffff', 70);
    if (o.n === 'planta') { if (o.toc === 1) { som('wake', o.x, o.y, 0.6, 1.5); diz('HMMM... ARÁBICA!', '#a0f090'); chuvisco(o.x, o.y, 0.5, 9, FOL, { v: 0.03 }); } else if (o.toc === 4) diz('CHEGA, TÔ TREMENDO!', '#a0f090'); }
    else if (o.n === 'lixeira') { if (o.toc === 1) { som('tada', o.x, o.y, 0.6, 1.3); diz('CESTA! +300', '#ffe070'); G.score(300); } else som('metal', o.x, o.y, 0.5, 1.4); }
    else if (o.n === 'bebedouro') { som('swim', o.x, o.y, 0.8); if (o.toc === 1) diz('GLUB! (ÁGUA NÃO RESOLVE)', '#90d8ff'); }
    else if (o.n === 'monitor') { som('zap', o.x, o.y, 0.6); if (o.toc === 1) diz(['TELA AZUL!', 'CTRL+Z! CTRL+Z!', 'ERRO: MUITO FORTE'][(o.x | 0) % 3], '#90d8ff'); chuvisco(o.x, o.y, 0.5, 5, FAI, { claro: 1 }); }
    else if (o.n === 'cadeira') { o.gira = 0.5; som('whoosh', o.x, o.y, 0.5, 1.4); }
    if (novo && (o.n === 'planta' || o.n === 'lixeira')) { guarda.gratos.add(o.id); solta('vale', o.x, o.y, { voa: 1, z: 0.5 }); }
  }
  function mexeCoisas() { for (const o of objs) { if (o.bal > 0) o.bal--; if (o.gira) { o.ang += o.gira; o.gira *= 0.965; if (o.gira < 0.01) o.gira = 0; } } }
  // caixa de papelão molhada de café desmancha (e sempre tem alguma coisa dentro)
  function molha(c, dano) {
    const x = c & 31, y = c >> 5, X = x + 0.5, Y = y + 0.5; if ((M.A.m[y] || '')[x] !== 'x' || !M.cel[c]) return; const h = (M.caixa[c] = (M.caixa[c] || 0) + dano); chuvisco(X, Y, 0.5, 5, PLO); if (h < 2) { som('box', X, Y, 0.9); return; }
    M.cel[c] = 0; M.nav[c] = 1; M.sujo = true; som('break', X, Y, 1); fx.shake(2, 8); chuvisco(X, Y, 0.3, 24, PLO, { v: 0.05, up: 0.04, s: 0.06 }); letra3(X, Y, 0.6, 'PLOFT!', '#ffe070', 40); G.score(100);
    const id = 'cx' + S.n + ':' + c; if (!guarda.gratos.has(id)) { guarda.gratos.add(id); solta('vale', X, Y, { voa: 1, z: 0.4 }); } if (rr() < 0.6) solta(G.hp < G.maxHp && rr() < 0.5 ? 'pao' : 'cafezinho', X, Y, { z: 0.4, vz: 0.02 });
  }
  function tiroBate(q, b, nx, ny) {
    q.fim = true; if (!q.meu) { if (q.tipo === 'folha') chuvisco(q.x, q.y, q.z, 5, PAP); else if (q.tipo === 'letraZ') { parte(q.x, q.y, q.z, { b: A5('respZ'), dur: 15, un: 0.013 }); } else { som('tac', q.x, q.y, 0.5); chuvisco(q.x, q.y, q.z, 4, FAI); } return; }
    som(q.tipo === 'cappuccino' ? 'bigexplode' : 'splash', q.x, q.y, q.tipo === 'cappuccino' ? 0.5 : 0.5, q.tipo === 'expresso' ? 1.5 : 1.1); if (q.tipo === 'cappuccino') return espumaca(q.x, q.y, Math.max(0.15, q.z)); respingo(q.x, q.y, Math.max(0.03, q.z), q.tipo, q.tipo === 'expresso' ? 0.7 : 1);
    if (b === 3) molha((ny | 0) * N + (nx | 0), ARMAS[q.tipo].dano);
    if (b === 1 || b === 2) { // mancha na parede
      const c = M.cel[((b === 1 ? q.y : ny) | 0) * N + (nx | 0)], pt = c && dT[c] === PORTA, p = pt ? (b === 1 ? (nx | 0) : (ny | 0)) + dRec[c] : b === 1 ? Math.max(Math.floor(q.x), Math.floor(nx)) : Math.max(Math.floor(q.y), Math.floor(ny)), s = b === 1 ? Math.sign(q.x - p) || 1 : Math.sign(q.y - p) || 1;
      if (pt) { for (const o of M.portas) if (o.id === c && o.c === 'S' && !o.alvo) abreSegredo(o); } else { if (decal.length > 15) decal.shift(); decal.push({ b: A5('mancha')[(rr() * 3) | 0], x: b === 1 ? p + s * 0.014 : q.x, y: b === 2 ? p + s * 0.014 : q.y, z: q.z, e: b, s, t: 0 }); }
    }
  }
  function espumaca(x, y, z) {
    parte(x, y, z + 0.1, { b: [A5('halo')], dur: 12, un: 0.036, add: 1 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + rr(), d = i ? 0.25 + rr() * 0.75 : 0, k = 0.6 + rr() * 0.6; parte(x + cos(a) * d * 0.4, y + sin(a) * d * 0.4, z + 0.05 + rr() * 0.35, { b: A5('respEspuma'), dur: 18 + rr() * 14, un: 0.02 * k, vx: cos(a) * d * 0.045, vy: sin(a) * d * 0.045, vz: 0.012, g: 0.0009 }); }
    chuvisco(x, y, z + 0.1, 22, ESP, { v: 0.075, up: 0.05, s: 0.045 }); fx.shake(3, 12); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) molha((((y | 0) + j) & 31) * N + (((x | 0) + i) & 31), 3); for (const e of gente) if (!e.ok && hyp(e.x - x, e.y - y) < ARMAS.cappuccino.area && visada(x, y, e.x, e.y, 0.55)) acerta(e, 3, x, y); for (const q of tiros) if (!q.meu && hyp(q.x - x, q.y - y) < 1.75) tiroBate(q); for (const c of S.carneiros) if (hyp(c.x - x, c.y - y) < 1.75) tosa(c); const c = S.chefe; if (c && !c.fim && hyp(c.x - x, c.y - y) < 1.6) fereChefe(4, x, y); }
  function atualizaTiros() {
    for (const q of tiros) {
      q.t++; if (q.espera > 0) { q.espera--; continue; } const n = q.meu ? 2 : 1;
      for (let i = 0; i < n && !q.fim; i++) {
        const nx = q.x + q.vx / n, ny = q.y + q.vy / n; q.z += q.vz / n; q.vz -= q.g / n; const b = barra(q.x, q.y, nx, ny, q.z); if (b) { tiroBate(q, b, nx, ny); break; } q.x = nx; q.y = ny; if (q.z < 0.03) { tiroBate(q, 0); break; } if (q.z > M.alt) { q.fim = true; break; }
        if (q.meu) {
          for (const e of gente) if (!e.ok && !e.fora && hyp(e.x - q.x, e.y - q.y) < e.r + 0.08 && q.z < (e.h || 0.74)) { q.fim = true; if (q.tipo === 'cappuccino') tiroBate(q); else { respingo(q.x, q.y, q.z, q.tipo, q.tipo === 'expresso' ? 0.7 : 1); acerta(e, ARMAS[q.tipo].dano, q.x - q.vx, q.y - q.vy); } break; }
          if (q.fim) break; for (const o of objs) if (o !== q.obj && hyp(o.x - q.x, o.y - q.y) < 0.24 && q.z < ALTO[o.n] && q.z > (o.z || 0)) { q.obj = o; reage(o, q); respingo(q.x, q.y, q.z, q.tipo, 0.7); if (!q.certo) { q.fim = true; if (q.tipo === 'cappuccino') tiroBate(q); } break; }
          if (q.fim) break; for (const c of S.carneiros) if (!c.fim && hyp(c.x - q.x, c.y - q.y) < 0.34 && Math.abs(q.z - c.z - 0.2) < 0.36) { tiroBate(q); tosa(c); break; } if (q.fim) break;
          for (const o of tiros) if (!o.meu && o.fragil && !o.fim && hyp(o.x - q.x, o.y - q.y) < 0.32 && Math.abs(o.z - q.z) < 0.34) { o.hp = (o.hp || 1) - ARMAS[q.tipo].dano; respingo(q.x, q.y, q.z, q.tipo); q.fim = true; if (o.hp <= 0) { tiroBate(o); som('zap', o.x, o.y, 0.8); G.score(50); if (rr() < 0.3) solta('cafezinho', o.x, o.y); } break; } if (q.fim) break;
          const c = S.chefe; if (c && !c.fim && hyp(c.x - q.x, c.y - q.y) < 0.58 && q.z > c.z - 0.1 && q.z < c.z + 1.65) { if (q.tipo === 'cappuccino') tiroBate(q); else { q.fim = true; respingo(q.x, q.y, q.z, q.tipo); fereChefe(ARMAS[q.tipo].dano, q.x, q.y); } break; }
        } else if (hyp(P.x - q.x, P.y - q.y) < (q.r || 0.27)) { q.fim = true; tiroBate(q); if (leva(1, q.x - q.vx * 4, q.y - q.vy * 4) && q.tipo === 'letraZ') P.sono = 100; }
        else if (!q.zuniu && hyp(P.x - q.x, P.y - q.y) < 0.8) { q.zuniu = 1; som('gust', q.x, q.y, 0.4, 1.6); }
      }
      if (q.t > (q.vida || 400)) q.fim = true; if (q.tipo === 'cappuccino' && q.t % 3 === 0) parte(q.x, q.y, q.z, { c: ESP[1], s: 0.035, dur: 16, g: 0.0008 }); else if (q.meu && q.t % 2 === 0) parte(q.x, q.y, q.z, { c: CAF[(q.t >> 1) & 3], s: 0.026, dur: 12, g: 0.0016 });
    }
    tiros = tiros.filter(q => !q.fim);
  }
  // Kinhu leva a pior. devolve true se valeu
  function leva(n, x, y) {
    if (P.inv > 0 || S.fim || P.morto || S.viagem || G.clearing) return false; const a = Math.atan2(P.y - y, P.x - x); P.inv = G.by(120, 96, 80); P.kx = cos(a) * 0.075; P.ky = sin(a) * 0.075; P.dir = U.angDiff(P.a, a + PI); P.dirT = 34; cara('dor', 42); fx.flash('#e02838', 14, 0.42); fx.hitstop(4); S.levou = T;
    if (G.damage(n)) { P.morto = 1; P.rosto = null; S.trava = true; Au.stop && Au.stop(0.6); sfx('die'); KA.ui.radios.length = 0; } return true;
  }
  function grita() {
    if (!I.pressed('c') || S.trava) return; if (!G.scream(W / 2, 90)) return; cara('grito', 60); S.grito = 1; let n = 0; for (const q of tiros) if (!q.meu) tiroBate(q); for (const c of S.carneiros) tosa(c);
    for (const e of gente) if (!e.ok && !e.fora && hyp(e.x - P.x, e.y - P.y) < 9 && (e.vis || visada(P.x, P.y, e.x, e.y, 0.6))) { acerta(e, e.hpM > 4 ? 4 : 99, P.x, P.y); n++; } if (S.chefe && !S.chefe.fim) fereChefe(8, P.x, P.y); S.grito = 0; if (n > 1) aviso('ACORDOU ' + n + ' DE UMA VEZ!', '#ffe070');
  }

  /* ---------- itens ---------- */
  // un = tamanho de cada pixel no mundo; z = altura
  const ITEM = {
    vale: { b: () => KA.item.get('vale', T), un: 0.0135, z: 0.24 }, pao: { b: () => KA.item.get('pao', T), un: 0.0135, z: 0.16 }, vida: { b: () => KA.item.get('vida', T), un: 0.014, z: 0.26 }, figura: { b: () => A5('figura')[(T >> 3) % A5('figura').length], z: 0.26 },
    expresso: { b: () => A5('expresso')[(T >> 3) & 3], z: 0.05 }, cappuccino: { b: () => A5('cappuccino')[(T >> 3) & 3], z: 0.05 }, garrafao: { b: () => A5('garrafao')[(T >> 3) & 3], z: 0.05 }, cafezinho: { b: () => A5('garrafao')[(T >> 3) & 3], z: 0.03, k: 0.72 }, cartao: { b: i => A5(i.cor === 'A' ? 'cartaoA' : 'cartaoY')[(T >> 3) & 7], z: 0.12 },
  };
  function solta(tipo, x, y, o = {}) { const i = Object.assign({ tipo, x, y, z: ITEM[tipo].z, t: 0, id: 0 }, o); itens.push(i); return i; }
  function pega(i) {
    const X = i.x, Y = i.y, brilha = (c = LUZ) => chuvisco(X, Y, 0.25, 7, c, { claro: 1, g: 0.0006, up: 0.02 }); i.fim = true;
    switch (i.tipo) {
      case 'vale': G.coin(1); if (i.id) guarda.vales.add(i.id); brilha(); break;
      case 'pao': G.heal(1); sfx('eat'); aviso('PÃO DE QUEIJO! NHAC!', '#ffe49a'); cara('feliz', 60); break;
      case 'vida': G.life(W / 2, 90); guarda.vales.add(i.id); cara('feliz', 90); break;
      case 'figura': G.sticker(ANDARES[S.n].fig); guarda.vales.add(i.id); brilha(); cara('feliz', 120); break;
      case 'expresso': P.exp = Math.min(60, P.exp + G.by(30, 26, 22)); troca('expresso'); sfx('power'); aviso(KA.ui.seen.has('f5exp') ? 'EXPRESSO!' : 'EXPRESSO! SEGURE ' + I.label('a'), '#ffb060'); KA.ui.seen.add('f5exp'); cara('grito', 50); brilha(); break;
      case 'cappuccino': P.cap = Math.min(9, P.cap + G.by(5, 4, 3)); troca('cappuccino'); sfx('power'); aviso(KA.ui.seen.has('f5cap') ? 'CAPPUCCINO!' : 'CAPPUCCINO! ACORDA A TURMA TODA', '#a0d0ff'); KA.ui.seen.add('f5cap'); cara('feliz', 50); brilha(); break;
      case 'garrafao': case 'cafezinho': P.cafe = Math.min(CAFE_MAX, P.cafe + (i.tipo === 'garrafao' ? 12 : 4)); sfx('gulp', { vol: 0.7 }); if (i.tipo === 'garrafao') aviso('CAFÉ FRESCO! +12', '#ffd090'); brilha(CAF); break;
      case 'cartao': if (i.cor === 'A') P.cA = true; else P.cY = true; sfx('key'); G.score(500); brilha(); cara('feliz', 90); aviso(i.cor === 'A' ? 'CARTÃO AZUL!' : 'CARTÃO AMARELO!', i.cor === 'A' ? '#8ad0ff' : '#ffe070', 130); pegouCartao(); break;
    }
    if (i.id) S.pegos.add(i.id); if ((i.tipo === 'expresso' || i.tipo === 'cappuccino') && !KA.ui.seen.has('f5tro')) S.ensinaTroca = 100;
  }
  // o andar ensina cada botão na hora em que ele passa a servir para alguma coisa
  function ensina() {
    if (S.ensinaTroca > 0 && --S.ensinaTroca === 0) { if (S.dica || S.trava) S.ensinaTroca = 30; else { KA.ui.seen.add('f5tro'); P.trocou = false; dica([[I.label('b'), 'TOQUE RÁPIDO: TROCA DE BEBIDA']], () => P.trocou || S.dica.t > 260); } }
    if (G.stress >= 100 && !S.dica && !S.trava && !S.viagem && !KA.ui.seen.has('f5gri')) { KA.ui.seen.add('f5gri'); dica([[I.label('c'), 'ESTRESSE CHEIO: GRITE E ACORDE GERAL!']], () => G.stress < 100 || S.dica.t > 280); }
  }
  function atualizaItens() {
    for (const i of itens) { i.t++; if (i.voa) { const dx = P.x - i.x, dy = P.y - i.y, d = hyp(dx, dy), v = Math.min(0.02 + i.t * 0.004, 0.16); if (i.t > 16) { i.x += (dx / d) * v; i.y += (dy / d) * v; } i.z = U.lerp(i.z, 0.32, 0.08); if (d < 0.32) pega(i); continue; } if (i.vz !== undefined) { i.z += i.vz; i.vz -= 0.0022; if (i.z < ITEM[i.tipo].z) { i.z = ITEM[i.tipo].z; i.vz = undefined; } } if (hyp(P.x - i.x, P.y - i.y) < 0.52 && i.t > 6 && !P.morto && !(i.tipo === 'pao' && G.hp >= G.maxHp)) pega(i); }
    itens = itens.filter(i => !i.fim);
  }
  // cafeteiras de parede (e a caldeira do auditório): encostou, encheu
  function cafeteiras() {
    if (P.enche > 0) { P.enche--; if (P.enche % 3 === 0 && P.cafe < CAFE_MAX) P.cafe++; const f = S.fonte; if (P.enche % 5 === 0) parte(f.x + (f.nx || 0) * 0.1, f.y + (f.ny || 0) * 0.1, 0.45, { b: A5('vapor'), dur: 26, un: 0.0115, vz: 0.006, claro: 1 }); if (P.enche === 0) { P.cafe = CAFE_MAX; sfx('ok'); aviso('GARRAFA CHEIA!', '#ffd090', 70); cara('feliz', 50); } return; }
    if (P.cafe >= CAFE_MAX || S.trava) return; for (const f of S.cald ? [S.cald] : M.cafs) { const lim = f.cald ? 1.2 : 0.95; if (hyp(P.x - f.x - (f.nx || 0) * 0.3, P.y - f.y - (f.ny || 0) * 0.3) < lim && f.pronto !== false) { P.enche = Math.min(66, (CAFE_MAX - P.cafe) * 3 + 6); S.fonte = f; if (f.cald) { f.pronto = false; f.t = G.by(420, 560, 700); P.enche = 30; P.cafe = Math.max(P.cafe, CAFE_MAX - 9); } P.enche0 = P.enche; sfx('coffee'); break; } }
  }

  /* =========================================================
     5. GENTE COM SONO (ninguém morre: todo mundo acorda)
     ========================================================= */
  const G5 = F5.G, TIPOS = {
    a: { z: 'za', k: 'ka', anda: 'anda', hp: [2, 2, 3], v: 0.0135 }, e: { z: 'za2', k: 'ka2', anda: 'anda', hp: [2, 2, 3], v: 0.0125 }, b: { z: 'zb', k: 'kb', anda: 'anda2', hp: [2, 2, 3], v: 0.0125 }, d: { z: 'zb2', k: 'kb2', anda: 'anda2', hp: [2, 2, 3], v: 0.0145 },
    z: { z: 'za', k: 'ka', anda: 'anda', hp: [1, 2, 2], v: 0.015, dorme: 1 }, t: { z: 'zt', k: 'kt', anda: 'anda', hp: [2, 3, 4], v: 0.012, longe: 'rato' }, $: { z: 'zf', k: 'kf', anda: 'anda', hp: [2, 3, 4], v: 0.011, longe: 'centavo' },
    h: { z: 'zc', k: 'kc', hp: [2, 2, 3], v: 0 }, v: { z: 'zg', k: 'kg', anda: 'corre', hp: [4, 5, 6], v: 0.036 }, j: { z: 'zj', k: 'kj', hp: [1, 1, 1], v: 0 }, '&': { hp: [3, 4, 5], v: 0, imovel: 1 }, s: { z: 'zs', k: 'ks', hp: [1, 1, 1], v: 0, imovel: 1, mesa: 1 }, r: { z: 'zr', k: 'kr', hp: [1, 1, 1], v: 0, imovel: 1, mesa: 1 },
  };
  const BOMDIA = ['BOM DIA!', 'JÁ É SEXTA?', 'QUE HORAS SÃO?', 'EU TAVA PENSANDO!', 'A REUNIÃO ACABOU?', 'CAFÉ DE VERDADE!', 'TÔ ACORDADO! TÔ!', 'PERDI O PRAZO?', 'VALEU, KINHU!', 'FOI SÓ UMA PISCADA', 'SONHEI COM FÉRIAS', 'JÁ POSSO IR?'];
  const PAPO = ['MAIS UM GOLE?', 'NUNCA DORMI TÃO MAL', 'VOU FINGIR QUE TRABALHO', 'QUEM BABOU NO TECLADO?', 'ME ACORDA ÀS 18H', 'ISSO SIM É CAFÉ', 'PODIA SER UM E-MAIL', 'SEGUE EM FRENTE!', 'TEM AÇÚCAR?', 'BOA, KINHU!'];
  let falaN = 0;
  function novo(c, x, y, id, o = {}) { const K = TIPOS[c], hp = G.by(...K.hp), e = Object.assign({ c, K, id, x, y, x0: x, y0: y, ang: PI, hp, hpM: hp, st: K.dorme || K.mesa || c === 'h' || c === 'v' || c === 'j' || c === '&' ? 'dorme' : 'vaga', t: (id * 37) % 60, r: 0.3, vis: false, ok: false, esp: 40, pisca: 0, imovel: !!K.imovel, d: 99, fora: false }, o); if (c === '&') e.r = 0.42; if (K.mesa) { e.r = 0.32; e.alvoZ = 0.34; e.h = 0.62; } if (c === 'e' || (c === 'z' && id & 1)) e.v2 = 1; gente.push(e); return e; }
  const muda = (e, st) => { e.st = st; e.t = 0; };
  const telegrafo = e => G.by(60, 46, 32) + (e.vis && Math.abs(U.angDiff(P.a, Math.atan2(e.y - P.y, e.x - P.x))) > 0.56 ? 26 : 0);
  function segue(e, v, perto = 0) {
    if ((T + e.id) % 9 === 0 || e.reto === undefined) e.reto = e.d < 9 && reto(e.x, e.y, P.x, P.y, 0.2); let tx = P.x, ty = P.y;
    if (!e.reto) { const c = desce(campoP, (e.y | 0) * N + (e.x | 0)); if (c < 0) return false; tx = (c & 31) + 0.5; ty = (c >> 5) + 0.5; } else if (e.d < perto) return false;
    const a = Math.atan2(ty - e.y, tx - e.x); e.ang = U.lerpAng(e.ang, a, 0.14); if (anda(e, cos(a) * v, sin(a) * v, 0.2)) { if (!e.reto) { const cx = (e.x | 0) + 0.5, cy = (e.y | 0) + 0.5; anda(e, U.clamp(cx - e.x, -v, v), U.clamp(cy - e.y, -v, v), 0.2); } } return true;
  }
  const encara = (e, k = 0.12) => { e.ang = U.lerpAng(e.ang, Math.atan2(P.y - e.y, P.x - e.x), k); };
  function atira(e, tipo, da, v, o = {}) { const a = Math.atan2(P.y - e.y, P.x - e.x) + da, d = Math.max(0.6, e.d), z0 = o.z0 || 0.46; tiros.push(Object.assign({ x: e.x + cos(a) * 0.34, y: e.y + sin(a) * 0.34, z: z0, vx: cos(a) * v, vy: sin(a) * v, vz: ((0.4 - z0) / d) * v, g: 0, tipo, t: 0, vida: 260 }, o)); }

  function passo(e) {
    e.t++; if (e.pisca > 0) e.pisca--; const dx = P.x - e.x, dy = P.y - e.y, d = e.d = hyp(dx, dy); if ((T + e.id) % 5 === 0) { e.vis = d < 14 && visada(P.x, P.y, e.x, e.y, 0.55); if (e.vis && e.viu === undefined) e.viu = T; }
    if (e.kx || e.ky) { anda(e, e.kx, e.ky, 0.2); e.kx *= 0.82; e.ky *= 0.82; if (Math.abs(e.kx) + Math.abs(e.ky) < 0.002) e.kx = e.ky = 0; }
    if (e.ok) return depois(e); if (d > 17) return;
    if (e.vis && e.c !== '&' && (e.st === 'dorme' ? (T + e.id * 7) % 46 === 0 : (T + e.id * 7) % 88 === 0)) { zinhos(e.x, e.y, e.K.mesa ? 0.56 : 0.76); if (e.st === 'dorme' && rr() < 0.35) som('snore', e.x, e.y, 0.35, 0.9 + rr() * 0.3); }
    if (e.esp > 0) e.esp--; const ataca = !S.trava && !S.viagem && !P.morto && P.inv < 40;
    switch (e.st) {
      case 'dorme':
        if (e.c === 'h') { if (e.vis && d < 11 && e.esp <= 0 && ataca && (T + e.id) % 6 === 0 && reto(e.x, e.y, P.x, P.y, 0.2)) { muda(e, 'cadMira'); e.dur = telegrafo(e) + 10; som('brake', e.x, e.y, 0.5, 1.5); letra3(e.x, e.y, 0.85, 'VRUM...', '#ff9a80', 40); KA.ui.radio('bia', 'Cadeira de rodinha! *Sai da reta* dela e espera bater na parede!', { id: 'f5cad', emo: 'susto' }); } }
        else if (e.c === 'v') { if (e.vis && d < 5.4 && (P.corre || T - (S.atirou || -99) < 3)) acordaVigia(e); }
        else if (e.c === '&') { if (e.vis && d < 9.5 && e.esp <= 0 && ataca) { muda(e, 'mira'); e.dur = telegrafo(e) + 16; KA.ui.radio('bia', 'Olho vermelho na copiadora? Ela vai *cuspir papel*! Joga café nela!', { id: 'f5cop', emo: 'susto' }); } else if (e.vis) encara(e, 0.02); }
        else if (e.c === 'z' && S.alerta && d < 11) { muda(e, 'vaga'); e.t = 60; som('groan', e.x, e.y, 0.7, 0.9 + rr() * 0.3); }
        break;
      case 'vaga': {
        if ((e.vis && d < 9 && e.t > 20 && !S.trava) || e.bravo) { muda(e, 'segue'); som('groan', e.x, e.y, 0.8, 0.85 + rr() * 0.35); break; }
        if (e.t > (e.prox || 60)) { e.t = 0; e.prox = 60 + rr() * 110; e.va = rr() < 0.4 ? null : rr() * TAU; if (hyp(e.x - e.x0, e.y - e.y0) > 1.4) e.va = Math.atan2(e.y0 - e.y, e.x0 - e.x); }
        if (e.va !== null && e.va !== undefined) { e.ang = U.lerpAng(e.ang, e.va, 0.05); if (anda(e, cos(e.va) * 0.006, sin(e.va) * 0.006, 0.2)) e.va = null; } break; }
      case 'segue': {
        if (S.trava) break; if (e.K.longe) {
          const alc = 7.5; if (e.vis && d < alc && e.esp <= 0 && ataca && visada(e.x, e.y, P.x, P.y, 0.46)) { muda(e, 'mira'); e.dur = telegrafo(e) + 6; som(e.c === 't' ? 'zip' : 'coin', e.x, e.y, 0.6, e.c === 't' ? 0.8 : 0.6); break; }
          if (d > 4.6 || !e.vis) segue(e, e.K.v); else { encara(e); const s = ((e.t / 70) | 0) & 1 ? 1 : -1, a = Math.atan2(dy, dx) + (s * PI) / 2; anda(e, cos(a) * 0.009, sin(a) * 0.009, 0.2); if (d < 2) anda(e, (-dx / d) * 0.012, (-dy / d) * 0.012, 0.2); } break;
        }
        if (d < 1.2 && e.vis && e.esp <= 0 && ataca && reto(e.x, e.y, P.x, P.y, 0.1)) { muda(e, 'arma'); e.dur = telegrafo(e); som('groan', e.x, e.y, 1, 0.7); letra3(e.x, e.y, 0.88, e.c === 'v' ? 'CRACHÁ!' : 'UAAAAH...', '#c8ffb0', 44); break; }
        segue(e, e.K.v * G.by(0.85, 1, 1.2), 0.75); if (e.c === 'v' && e.t % 16 === 0) som('step', e.x, e.y, 0.8); break; }
      case 'arma': encara(e); if (e.t > e.dur) { muda(e, 'bote'); som('gust', e.x, e.y, 0.8, 1.3); } break;
      case 'bote': { const k = e.t < 15 ? 0.05 : 0; anda(e, (dx / d) * k * (d > 0.4 ? 1 : 0), (dy / d) * k * (d > 0.4 ? 1 : 0), 0.2); if (d < 0.68 && e.t < 16 && leva(1, e.x, e.y)) { P.sono = Math.max(P.sono, 60); letra3(e.x, e.y, 0.9, 'ABRAÇO DE SONO!', '#ff9a80', 60); } if (e.t > 26) { muda(e, 'segue'); e.esp = G.by(90, 64, 44); } break; }
      case 'mira': encara(e, 0.1);
        if (e.c === '&') { if (e.t % 13 === 1) som('buzz', e.x, e.y, 0.5, 1 + e.t / 60); if (e.t > e.dur) { muda(e, 'cospe'); } break; }
        if (e.t % 15 === 0) som('zip', e.x, e.y, 0.35, 1 + e.t / 90); if (e.t > e.dur) muda(e, 'joga'); break;
      case 'joga': if (e.t === 5) { som('throw', e.x, e.y, 1, 0.8); const v = G.by(0.052, 0.062, 0.078); if (e.c === 't') atira(e, 'rato', 0, v, { r: 0.26 }); else for (const q of [-0.2, 0, 0.2]) atira(e, 'centavo', q, v * 0.92, { r: 0.24 }); } if (e.t > 22) { muda(e, 'segue'); e.esp = G.by(130, 95, 66); } break;
      case 'cospe': if (e.t % 11 === 1 && e.t < 33) { atira(e, 'folha', (rr() - 0.5) * 0.14, G.by(0.055, 0.066, 0.082), { z0: 0.3, r: 0.27 }); som('printer', e.x, e.y, 0.9, 1.4); } if (e.t > 44) { muda(e, 'dorme'); e.esp = G.by(150, 110, 78); } break;
      case 'cadMira': encara(e, 0.1); if (e.t % 9 === 0) { chuvisco(e.x, e.y, 0.04, 2, PAP, { v: 0.02, up: 0.008 }); som('step', e.x, e.y, 0.5, 1.7); } if (e.t > e.dur) { muda(e, 'cadVai'); e.dir = Math.atan2(dy, dx); som('nitro', e.x, e.y, 1, 1.2); } break;
      case 'cadVai': { e.ang = e.dir; const v = Math.min(G.by(0.09, 0.105, 0.125), 0.03 + e.t * 0.006); if (e.t % 2 === 0) parte(e.x - cos(e.dir) * 0.3, e.y - sin(e.dir) * 0.3, 0.07, { c: FAI[(rr() * 4) | 0], s: 0.05, dur: 14, vz: 0.006, claro: 1, vx: (rr() - 0.5) * 0.01, vy: (rr() - 0.5) * 0.01 }); const bateu = anda(e, cos(e.dir) * v, sin(e.dir) * v, 0.24); if (d < 0.56 && leva(1, e.x, e.y)) { muda(e, 'tonto'); break; } if (bateu && e.t > 3) { muda(e, 'tonto'); som('crash', e.x, e.y, 1); if (d < 5) fx.shake(3, 12); chuvisco(e.x + cos(e.dir) * 0.3, e.y + sin(e.dir) * 0.3, 0.3, 10, FAI, { claro: 1 }); letra3(e.x, e.y, 0.9, 'PÓIM!', '#ffe070', 50); } if (e.t > 220) muda(e, 'tonto'); break; }
      case 'tonto': if (e.t % 24 === 1) { const a = e.t * 0.2; parte(e.x + cos(a) * 0.2, e.y + sin(a) * 0.2, 0.8, { c: LUZ[2], s: 0.05, dur: 24, claro: 1 }); } if (e.t > 105) { muda(e, 'dorme'); e.esp = 34; } break;
      case 'leva': if (e.t > (e.c === 'v' ? 9 : 17)) { muda(e, e.volta || 'segue'); e.volta = null; e.esp = Math.max(e.esp, 14); } break;
      case 'furia': encara(e); if (e.t > 52) muda(e, 'segue'); break;
    }
  }
  function acordaVigia(e) { if (e.st !== 'dorme') return; muda(e, 'furia'); e.bravo = true; S.vigia = 'bravo'; som('whistle', e.x, e.y, 1.2); letra3(e.x, e.y, 0.92, 'QUEM CORRE NO MEU PLANTÃO?!', '#ff8a70', 90); objs.push({ n: 'cadeira', x: e.x, y: e.y + 0.1, ang: 0 }); fx.shake(2, 12); }
  function acerta(e, dano, x, y) {
    if (e.ok) return; e.hp -= dano; e.pisca = 9; som('hit', e.x, e.y, 0.9, 0.9 + rr() * 0.3); if (e.hp <= 0) return desperta(e); const a = Math.atan2(e.y - y, e.x - x);
    if (e.c === '&') { chuvisco(e.x, e.y, 0.4, 7, FAI, { claro: 1 }); som('zap', e.x, e.y, 0.6); return; } if (e.st === 'cadVai' || e.st === 'cadMira' || e.st === 'tonto' || (e.c === 'h' && e.st === 'dorme')) { muda(e, 'tonto'); e.t = 40; e.kx = cos(a) * 0.06; e.ky = sin(a) * 0.06; return; }
    if (e.c === 'v' && e.st === 'dorme') return acordaVigia(e); if (e.st === 'arma' && e.c === 'v') return; e.volta = 'segue'; muda(e, 'leva'); e.kx = cos(a) * 0.045; e.ky = sin(a) * 0.045; e.ang = Math.atan2(P.y - e.y, P.x - e.x);
  }
  function desperta(e) {
    e.ok = true; e.vir = e.st; muda(e, 'acorda'); S.acord++; S.cmb = T - (S.cmbT || -99) < 55 ? S.cmb + 1 : 1; S.cmbT = T; if (S.cmb > 1 && !S.fim && !S.grito) { const k = Math.min(3, S.cmb - 1); aviso(['', 'DUPLA ACORDADA! +200', 'TRIO ACORDADO! +500', 'DEPARTAMENTO ACORDADO! +1000'][k], '#ffe070'); G.score([0, 200, 500, 1000][k]); sfx('coin', { rate: 0.8 + k * 0.2 }); } fx.hitstop(3); G.addStress(e.K.mesa ? 5 : 10); G.score(e.K.mesa ? 100 : e.hpM * 100); som(e.c === '&' ? 'printer' : 'wake', e.x, e.y, 1.1); sfx('kill', { vol: 0.35 });
    parte(e.x, e.y, 0.4, { b: [A5('halo')], dur: 22, un: 0.034, add: 1 }); chuvisco(e.x, e.y, 0.5, 12, LUZ, { claro: 1, v: 0.04 });
    letra3(e.x, e.y, 0.92, e.c === '&' ? 'CONSERTADA!' : e.c === 'j' ? 'OPA!' : S.n === 4 ? PLATEIA[falaN++ % PLATEIA.length] : BOMDIA[falaN++ % BOMDIA.length], '#ffffff', 95);
    if (!guarda.gratos.has(e.id)) { guarda.gratos.add(e.id); G.stats.kills++; if (e.id) solta('vale', e.x, e.y, { voa: 1, z: 0.6 }); } if (e.c === 'h') objs.push({ n: 'cadeira', x: e.x, y: e.y, ang: e.ang });
    if (!e.K.mesa && e.c !== 'j') { const a = Math.atan2(P.y - e.y, P.x - e.x) + (rr() - 0.5); const px = e.x + cos(a) * 0.35, py = e.y + sin(a) * 0.35, onde = bloqueado(px, py, 0.1) ? [e.x, e.y] : [px, py]; if (G.hp <= 2 && rr() < G.by(0.6, 0.42, 0.22)) solta('pao', ...onde, { z: 0.4, vz: 0.02 }); else if (P.cafe < 14 && rr() < 0.7) solta('cafezinho', ...onde, { z: 0.4, vz: 0.02 }); }
    if (e.c === 'j') acordouJunior(e); if (e.c === 'v' && !P.cY && S.vigia !== 'bravo') S.vigia = 'bravo'; if (S.perto === e) S.perto = null;
  }
  // depois do café: comemora, agradece e toma um gole
  const PLATEIA = ['JÁ ACABOU?', 'TEM CERTIFICADO?', 'ANOTEI TUDO!', 'VALE HORA EXTRA?', 'QUEM TÁ FALANDO?', 'BRAVO! BIS NÃO!'];
  function depois(e) {
    // não fica no caminho nem na cara de ninguém
    if (e.d < 1.25 && !e.imovel && !e.fixo) { const v = e.d < 0.8 ? 0.045 : 0.026; e.alvo = null; anda(e, ((e.x - P.x) / e.d) * v, ((e.y - P.y) / e.d) * v, 0.18); }
    if (e.c === '&' || e.K.mesa) { if (e.st === 'acorda' && e.t > 30) muda(e, 'oi'); return; } if (e.st === 'acorda' && e.t > 26) muda(e, 'festa'); else if (e.st === 'festa' && e.t > 78) muda(e, 'oi');
    if (e.st === 'oi') { encara(e, 0.05); if (e.alvo) { const dx = e.alvo[0] - e.x, dy = e.alvo[1] - e.y, d = hyp(dx, dy); if (d > 0.08) anda(e, (dx / d) * 0.03, (dy / d) * 0.03, 0.16); else e.alvo = null; } if (e.d < 1.7 && !e.falou && e.t > 60 && e.c !== 'j') { e.falou = true; letra3(e.x, e.y, 0.9, PAPO[falaN++ % PAPO.length], '#ffffff', 90); } }
  }
  function separa() { for (let i = 0; i < gente.length; i++) { const a = gente[i]; if (a.ok || a.imovel || a.d > 12) continue; for (let j = i + 1; j < gente.length; j++) { const b = gente[j]; if (b.ok || b.imovel) continue; const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy); if (d < 0.55 && d > 0.001) { const k = (0.55 - d) * 0.12; anda(a, (-dx / d) * k, (-dy / d) * k, 0.2); anda(b, (dx / d) * k, (dy / d) * k, 0.2); } } } }

  // quadro de animação e desenho de cada um
  const fase = (A, an, t) => (Math.floor((t * A.fps(an)) / 60) % A.n(an)) / A.n(an);
  function lado5(ang, x, y) { const d = U.angDiff(ang, Math.atan2(y - cam.y, x - cam.x) + PI); return [Math.min(4, Math.round(Math.abs(d) / (PI / 4))), d < 0]; }
  function desenhaGente(e) {
    const [yi, fl] = lado5(e.ang, e.x, e.y), o = { flip: fl && yi > 0 }; let b, z = 0; if (e.ok && e.d < 1) o.alpha = U.clamp((e.d - 0.25) / 0.6, 0.2, 1); if (o.alpha > 0.97) delete o.alpha;
    if (e.c === '&') { const st = e.ok ? 2 : e.st === 'mira' || e.st === 'cospe' ? 1 : 0, L = A5('copiadora' + st), y3 = Math.min(2, yi); b = L[y3]; o.sx = 1 + (e.st === 'cospe' ? Math.sin(e.t * 1.4) * 0.05 : 0); o.sy = 1 - (e.st === 'cospe' ? Math.sin(e.t * 1.4) * 0.05 : 0); if (e.pisca) o.tint = ['#fff4c0', 0.5]; if (e.st === 'mira') o.luz = 40 + 40 * ((e.t >> 3) & 1); sombra(e.x, e.y, 0.36, 0.5); sprite(b, e.x, e.y, 0, b.un, o); if (st === 1) sprite(A5('haloR'), e.x, e.y, 0.36, 0.012 + 0.006 * Math.sin(e.t * 0.3), { claro: 1, blend: 'add', alpha: 0.8 }); return; }
    const K = e.K, zA = G5[e.v2 && K.z === 'za' ? 'za2' : K.z], kA = G5[e.v2 && K.k === 'ka' ? 'ka2' : K.k];
    if (e.ok) {
      if (e.st === 'acorda' && e.t < 12) { b = K.mesa ? zA.foto('mesa', 0, yi) : zA.foto(e.c === 'h' ? 'tonto' : 'leva', 0, 0); o.flip = K.mesa ? o.flip : false; o.tint = ['#fff8d8', Math.min(0.95, e.t / 11)]; z = Math.sin((e.t / 12) * PI) * 0.03; }
      else if (K.mesa) { b = kA.foto('digita', fase(kA, 'digita', T + e.id * 5), yi); if (e.st === 'acorda') o.tint = ['#fff8d8', 1 - (e.t - 12) / 20]; }
      else if (e.st === 'acorda' || e.st === 'festa') { b = kA.foto('festa', fase(kA, 'festa', e.t), 0); o.flip = false; if (e.st === 'acorda') o.tint = ['#fff8d8', 1 - (e.t - 12) / 15]; z = e.st === 'festa' ? Math.abs(Math.sin(e.t * 0.2)) * 0.05 : 0; }
      else b = yi === 0 ? kA.foto('oi', fase(kA, 'oi', e.t + e.id * 9), 0) : kA.foto('parado', 0, yi);
    } else {
      let an, t = e.t, y = yi; const frente = n => { an = n; y = 0; o.flip = false; };
      switch (e.st) {
        case 'dorme': if (K.mesa) an = 'mesa'; else if (e.c === 'h') an = 'cad'; else if (e.c === 'v') { an = 'vigia'; b = G5.zv.foto('vigia', fase(G5.zv, 'vigia', T), Math.min(2, y)); } else { an = 'cochila'; t = T + e.id * 11; } break;
        case 'vaga': an = K.anda; t = e.va === null || e.va === undefined ? 0 : T + e.id * 5; break; case 'segue': an = K.anda; t = (T + e.id * 5) * (e.c === 'v' ? 1 : 1.15); if (e.c === 't' || e.c === '$') y = Math.min(1, y); if (e.c === 'v') y = Math.min(2, y); break;
        case 'arma': frente('boceja'); o.sy = 1 + (e.t / e.dur) * 0.07; if (e.dur - e.t < 12) o.tint = ['#ff9050', 0.35 * ((e.t >> 1) & 1)]; break; case 'furia': frente('boceja'); break; case 'bote': frente('agarra'); break; case 'mira': frente('mira'); if (e.dur - e.t < 12) o.tint = ['#ff9050', 0.35 * ((e.t >> 1) & 1)]; break; case 'joga': frente(e.t < 5 ? 'mira' : 'arremessa'); break;
        case 'cadMira': frente('cadMira'); o.sx = 1 + Math.sin(e.t * 0.9) * 0.05; if (e.dur - e.t < 12) o.tint = ['#ff9050', 0.35 * ((e.t >> 1) & 1)]; break; case 'cadVai': an = 'cadVai'; y = Math.min(2, y); break; case 'tonto': frente('tonto'); break; case 'leva': frente(e.c === 'h' ? 'tonto' : 'leva'); break; default: an = K.anda || 'cochila';
      }
      if (!S.luz) o.luz = 26; if (!b) b = zA.foto(an, fase(zA, an, t), y); if (e.pisca) o.tint = ['#fff4c0', 0.55]; if (e.st === 'arma' || e.st === 'mira' || e.st === 'cadMira') { o.luz = S.luz ? 34 : 96; if (!S.luz) sprite(A5('haloR'), e.x, e.y, 0.5, 0.016, { claro: 1, blend: 'add', alpha: 0.35 }); }
    }
    sombra(e.x, e.y, 0.24, 0.5); sprite(b, e.x, e.y, z, b.un, o); if (!e.ok && e.st === 'cadVai') sprite(A5('haloR'), e.x, e.y, 0.1, 0.012, { claro: 1, blend: 'add', alpha: 0.7 });
  }
  // sombra redonda no chão (cola os bonecos no piso)
  function sombra(X, Y, r, k) {
    const dx = X - cam.x, dy = Y - cam.y, ca = cos(cam.a), sa = sin(cam.a), z = dx * ca + dy * sa; if (z < r + 0.2 || z > 12) return; const cx = W / 2 + ((-dx * sa + dy * ca) * FOC) / z, rx = (r * FOC) / z, y0 = cam.hor + (cam.olho * FOC) / (z + r * 0.8), y1 = cam.hor + (cam.olho * FOC) / (z - r * 0.8), cy = (y0 + y1) / 2, ry = (y1 - y0) / 2, kk = (k * 256) | 0;
    for (let x = Math.max(0, Math.ceil(cx - rx)); x < Math.min(W, cx + rx); x++) { if (zbuf[x] < z - 0.02) continue; const q = (x + 0.5 - cx) / rx, h = 1 - q * q; if (h <= 0) continue; const hh = Math.sqrt(h) * ry; let e = Math.min(VH, cy + hh); const j = x * 8; for (let i = LN[x] - 1; i >= 0; i--) if (LT[j + i] < z) { if (LY[j + i] < e) e = LY[j + i]; break; } for (let y = Math.max(0, Math.ceil(cy - hh)); y < e; y++) fb[y * W + x] = mixPx(fb[y * W + x], FOGC, kk); }
  }

  /* =========================================================
     6. COORDENADOR SONÂMBULO
     ========================================================= */
  const CX = 16, CY = 12.6, X0 = 6, X1 = 26, Y0 = 7, Y1 = 20;            // caldeira no meio e limites do auditório
  const pose = an => { const c = S.chefe; if (c.an !== an) { c.an = an; c.at = 0; } }, vai = (x, y) => { S.chefe.tx = x; S.chefe.ty = y; };
  function criaChefe() {
    const hp = G.by(54, 68, 84); S.chefe = { x: 16, y: 8.2, z: 0.1, tx: 16, ty: 8.2, hp, max: hp, fase: 1, an: 'boia', at: 0, pisca: 0, inv: 0, fim: false, alt: 0.1, dx: 0 };
    S.cald = { x: CX, y: CY, cald: true, pronto: true, t: 0 }; M.solidos.push({ x: CX, y: CY, r: 0.36 }); M.nav[(CY | 0) * N + CX] = 0; M.nav[(CY | 0) * N + CX - 1] = 0;
  }
  // pinta (ou limpa) uma faixa do carpete para avisar de onde vem o perigo
  function marcaPiso(x0, y0, x1, y1, tex) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= X0 && x < X1 && y >= Y0 && y < Y1) { const t = tid(tex); M.piso[y * N + x] = t; for (let m = 0; m < 3; m++) M.pisoT[m][y * N + x] = t * (65536 >> (m * 2)); } }
  const limpaPiso = () => marcaPiso(X0, Y0, X1 - 1, Y1 - 1, 'carpVerm');
  function soltaZ(da, o = {}) { const c = S.chefe, a = Math.atan2(P.y - c.y, P.x - c.x) + da, v = G.by(0.038, 0.046, 0.057) * (o.v || 1), d = Math.max(1, hyp(P.x - c.x, P.y - c.y)), z0 = c.z + 1; tiros.push({ x: c.x + cos(a) * 0.45, y: c.y + sin(a) * 0.45, z: z0, vx: cos(a) * v, vy: sin(a) * v, vz: ((0.42 - z0) / d) * v, g: 0, tipo: 'letraZ', t: 0, vida: 420, r: 0.32, fragil: true, hp: 1, cor: (rr() * 3) | 0, chao: 0.34 }); }
  function* inspira(n) { const c = S.chefe; pose('puxa'); som('snore', c.x, c.y, 1.6, 0.7); for (let i = 0; i < n; i++) { if (i % 2 === 0) { const a = PI / 2 + (rr() - 0.5) * 2, d = 1.2 + rr() * 1.4, k = 22; parte(c.x + cos(a) * d, c.y + sin(a) * d, c.z + 0.7 + rr() * 0.8, { vx: (-cos(a) * d) / k, vy: (-sin(a) * d) / k, dur: k, c: ROX[(rr() * 4) | 0], s: 0.04, claro: 1 }); } if (i > n - 14) c.dx = Math.sin(i * 1.3) * 0.03; yield 1; } c.dx = 0; pose('ronca'); som('roar', c.x, c.y, 0.7, 1.4); fx.shake(3, 16); }
  // flutua sempre perto de Kinhu, para encher a tela, sem entrar na caldeira
  function rondar() {
    const c = S.chefe, D = [5, 4.7, 5.3][c.fase - 1], a = (hyp(16 - P.x, 11 - P.y) > 2.5 ? Math.atan2(11 - P.y, 16 - P.x) : Math.atan2(c.y - P.y, c.x - P.x)) + (rr() - 0.5) * (c.fase === 2 ? 2 : 1.2); let x = U.clamp(P.x + cos(a) * D, 7.6, 24.4); const y = U.clamp(P.y + sin(a) * D, 8, 18.2); if (hyp(x - CX, y - CY) < 1.6) x += x < CX ? -1.7 : 1.7; vai(x, y);
  }
  function* passeia(n) {
    const c = S.chefe; pose('boia'); for (let i = 0; i < n; i++) {
      if (i % 50 === 0) rondar();
      if (i % 34 === 8) { zinhos(c.x, c.y, c.z + 1.6, { k: 1.8 }); som('snore', c.x, c.y, 0.4); } yield 1;
    }
  }
  const ATAQUE = {
    *z() { yield* inspira(G.by(64, 50, 34)); for (let k = 0; k < [3, 4, 4][S.chefe.fase - 1]; k++) { soltaZ(0); som('gust', S.chefe.x, S.chefe.y, 0.8, 0.8); yield G.by(30, 24, 17); } yield 14; },
    *leque() { yield* inspira(G.by(66, 52, 36)); const L = S.chefe.fase === 1 ? [-0.42, 0, 0.42] : [-0.6, -0.3, 0, 0.3, 0.6]; for (const a of L) soltaZ(a, { v: 0.9 }); som('gust', S.chefe.x, S.chefe.y, 1, 0.7); yield 34; },
    // carneirinhos pulam a cerca em fila: saia da faixa marcada
    *carneiro() {
      const c = S.chefe, estreia = !KA.ui.seen.has('f5car') ? 70 : 0; pose('chama'); KA.ui.radio('bia', 'Carneirinhos na *faixa azul*! *Sai dela*!', { id: 'f5car', emo: 'susto', y: 138, t: 190 }); let n = 1;
      for (let leva2 = 0; leva2 < (c.fase === 3 ? 2 : G.by(1, 2, 2)); leva2++) {
        const L = U.clamp(Math.floor(P.y), 8, 18), dir = P.x > CX ? -1 : 1, linhas = c.fase === 3 ? [L, L > 13 ? L - 3 : L + 3] : [L]; for (const y of linhas) { marcaPiso(X0, y, X1 - 1, y, 'carpLa'); S.cercas.push({ x: 12, y: y + 0.5, t: 0 }, { x: 20, y: y + 0.5, t: 0 }); }
        for (let i = 0; i < G.by(84, 66, 48) + (leva2 ? 0 : estreia); i++) { if (i % 20 === 0) som('bell', c.x, c.y, 0.9, 1 + i / 160); yield 1; } pose('boia');
        for (let k = 0; k < G.by(3, 4, 5); k++) { for (const y of linhas) S.carneiros.push({ x: dir > 0 ? 6.35 : 25.65, y: y + 0.5, z: 0, v: dir * G.by(0.06, 0.072, 0.088), t: 0, n: n, fim: false }); n++; som('bark', dir > 0 ? 6 : 26, L, 0.9, 1.7); yield G.by(52, 42, 34); }
        yield () => !S.carneiros.length; limpaPiso(); S.cercas.length = 0; yield 20;
      }
    },
    // o slide vem varrendo a sala: passe pela abertura iluminada no carpete
    *slide() {
      pose('aponta'); const w = G.by(4, 3, 3), lado = P.x > 20 ? -1 : P.x < 12 ? 1 : rr() < 0.5 ? -1 : 1, estreia = !KA.ui.seen.has('f5sli') ? 70 : 0, gx = U.clamp(Math.round(P.x + lado * (3 + rr() * 2.4) - w / 2), X0 + 1, X1 - 1 - w); KA.ui.radio('bia', 'Slide gigante! Passa pela *abertura verde*!', { id: 'f5sli', emo: 'susto', y: 138, t: 190 });
      S.slide = { y: 7.05, gx, w, espera: G.by(100, 78, 56) + estreia, v: G.by(0.036, 0.046, 0.058), k: (S.nSlide = (S.nSlide || 0) + 1) % 4, t: 0 }; marcaPiso(gx, Y0, gx + w - 1, Y1 - 1, 'carpLuz'); sfx('warning'); yield 50; pose('boia'); yield () => !S.slide; yield 12;
    },
  };
  const PLANO = { 1: ['z', 'leque', 'z', 'z', 'leque'], 2: ['carneiro', 'leque', 'z', 'carneiro', 'z'], 3: ['slide', 'leque', 'slide', 'carneiro', 'z'] };
  function* chefeIA() { for (;;) for (const q of PLANO[S.chefe.fase]) { yield* passeia(G.by(120, 84, 58)); yield* ATAQUE[q](); } }
  function limpaArena() { for (const q of tiros) if (!q.meu) tiroBate(q); tiros = tiros.filter(q => !q.fim); for (const c of S.carneiros) tosa(c); S.carneiros = []; S.cercas = []; S.slide = null; S.chefe.dx = 0; limpaPiso(); }
  function penas(n) { const c = S.chefe; for (let i = 0; i < n; i++) { const a = rr() * TAU, v = 0.012 + rr() * 0.03; parte(c.x, c.y, c.z + 0.5 + rr() * 0.4, { b: [A5('pena')], un: 0.011, vx: cos(a) * v, vy: sin(a) * v, vz: 0.012 + rr() * 0.02, g: 0.0007, dur: 60 + rr() * 50, claro: 1, plana: 1 }); } }
  function fereChefe(d, x, y) {
    const c = S.chefe; if (!c || c.fim) return; if (c.inv > 0) { som('tac', c.x, c.y, 0.5); return; }
    if (c.an === 'puxa') { d *= 2; letra3(c.x, c.y, c.z + 1.6, 'NA BOCA! x2', '#ffe070', 44); } const lim = Math.ceil((c.max * (3 - c.fase)) / 3); c.hp = Math.max(lim, c.hp - d); c.pisca = 8; som('bosshit', c.x, c.y, 0.8, 0.9 + rr() * 0.3); G.addStress(1.6); G.score(20 * d); penas(2); if (c.hp <= lim) { if (c.fase === 3) { S.ia = null; limpaArena(); roteiro(fimDoChefe()); } else { c.inv = 999; limpaArena(); S.ia = KA.co(transicao(c.fase + 1)); } }
  }
  function* transicao(f) {
    const c = S.chefe; pose('apanha'); fx.hitstop(10); fx.flash('#ffffff', 18, 0.7); fx.shake(7, 40); sfx('bigexplode'); penas(18); solta('pao', U.clamp(P.x + (P.x > CX ? -2 : 2), 8, 24), U.clamp(P.y, 9, 18), { z: 1.4, vz: 0 }); solta(f === 2 ? 'expresso' : 'cappuccino', P.x < CX ? 23 : 9, 15, { z: 1.4, vz: 0 }); vai(16, 8.2); for (let i = 0; i < 46; i++) { c.dx = Math.sin(i * 0.9) * 0.08 * (1 - i / 46); yield 1; } c.dx = 0; c.fase = f; pose('boia');
    if (f === 2) { letra3(c.x, c.y, c.z + 1.6, 'ZZZ... UM CARNEIRINHO...', '#e0d0ff', 120); KA.ui.banner('O SONHO VAZOU!', { kind: 'zoom', h: 26, t: 100, y: 96, fill: ['#ffffff', '#e8d0ff', '#a878f0'], sfx: 'warp' }); yield* KA.tween(26, t => { S.mosaico = 1 + t * 13; }, 'lin'); M.ceu = true; yield* KA.tween(26, t => { S.mosaico = 14 - t * 13; }, 'lin'); S.mosaico = 0; }
    else { letra3(c.x, c.y, c.z + 1.6, 'ZZZ... PRÓXIMO SLIDE...', '#e0d0ff', 120); KA.ui.banner('SONO PROFUNDO!', { kind: 'slam', h: 26, t: 100, y: 96, fill: ['#ffffff', '#e8d0ff', '#a878f0'], sfx: 'warp' }); for (let y = 5; y <= 20; y++) { for (let x = 4; x < 28; x++) { const q = y * N + x; if (y > 6) M.par[q] = M.par2[q] = tid('nuvem'); } if (y % 3 === 0) sfx('gust', { vol: 0.4 }); yield 5; } M.nuvens = true; }
    yield 20; c.inv = 0; S.ia = KA.co(chefeIA());
  }
  function tosa(c) { if (c.fim) return; c.fim = true; parte(c.x, c.y, c.z + 0.2, { b: A5('respLa'), dur: 18, un: 0.016 }); chuvisco(c.x, c.y, c.z + 0.2, 8, LA, { claro: 1 }); som('stomp', c.x, c.y, 0.9, 1.4); letra3(c.x, c.y, c.z + 0.5, 'BÉÉÉ!', '#ffffff', 40); G.score(150); if (rr() < 0.45) solta('cafezinho', c.x, c.y, { z: 0.4, vz: 0.02 }); }
  function atualizaChefe() {
    const c = S.chefe; if (!c) return; if (S.ia) S.ia.update(); c.at++; if (c.pisca > 0) c.pisca--; if (c.inv > 0 && c.inv < 900) c.inv--;
    if (!c.fim) { const dx = c.tx - c.x, dy = c.ty - c.y, d = hyp(dx, dy); if (d > 0.05 && c.an !== 'puxa' && c.an !== 'ronca') { const v = Math.min(d * 0.05, c.fase === 2 ? 0.05 : 0.036); c.x += (dx / d) * v; c.y += (dy / d) * v; } c.z = c.alt + Math.sin(T * 0.045) * 0.07; if (c.inv <= 0 && S.luta && hyp(P.x - c.x, P.y - c.y) < 0.7) leva(1, c.x, c.y); /* trocando de estágio ele não machuca */ }
    if (S.cald && !S.cald.pronto && --S.cald.t <= 0) { S.cald.pronto = true; som('bell', CX, CY, 1.2, 1.3); } if (S.cald && T % 26 === 0) parte(CX, CY, 1.02, { b: A5('vapor'), dur: 30, un: 0.014, vz: 0.005, claro: 1, alpha: S.cald.pronto ? 1 : 0.4 });
    for (const q of S.cercas) q.t++;
    for (const q of S.carneiros) { q.t++; q.x += q.v; let z = Math.abs(Math.sin(q.t * 0.17)) * 0.05; for (const f of q.y > 12 && q.y < 13.4 ? [12, CX, 20] : [12, 20]) { const k = Math.abs(q.x - f) / 1.35; if (k < 1) { z = Math.max(z, (f === CX ? 1.15 : 0.62) * (1 - k * k)); if (k < 0.06 && q.ult !== f) { q.ult = f; if (f !== CX) { som('jump', q.x, q.y, 0.8, 1.3); if (Math.abs(f - 12) < 1 === q.v > 0) letra3(q.x, q.y, 0.9, q.n + '...', '#c8d8ff', 40); } } } } q.vz = z - q.z; q.z = z; if (q.x < 6.2 || q.x > 25.8) q.fim = true; if (hyp(P.x - q.x, P.y - q.y) < 0.46 && q.z < 0.5 && leva(1, q.x - q.v * 8, q.y)) P.sono = Math.max(P.sono, 50); }
    S.carneiros = S.carneiros.filter(q => !q.fim);
    const s = S.slide; if (s) { s.t++; if (s.espera > 0) { s.espera--; if (s.espera === 0) sfx('laser', { rate: 0.7 }); } else { s.y += s.v; const fora = P.x < s.gx + 0.12 || P.x > s.gx + s.w - 0.12; if (Math.abs(P.y - s.y) < 0.2 && fora) { if (leva(1, P.x, s.y - 1)) P.ky = 0.09; } if (s.y > Y1 + 0.1) { S.slide = null; limpaPiso(); } } }
  }
  // Kinhu levanta os olhos quando o chefe chega perto: o rosto dele sempre cabe embaixo do HUD
  function levantaOlhos() {
    const c = S.chefe; let q = 0; if (c && !P.morto) { const d = Math.max(1.3, hyp(c.x - P.x, c.y - P.y)); if (Math.abs(U.angDiff(P.a, Math.atan2(c.y - P.y, c.x - P.x))) < 0.8) q = U.clamp(78 + (c.z + (c.an === 'caido' ? 0.7 : 1.24) - 0.52) * FOC / d - 103, 0, S.fim ? 62 : 40); } P.olhos = U.lerp(P.olhos || 0, q, 0.07);
  }
  function desenhaChefe(L) {
    const c = S.chefe; if (!c) return; const D3 = (x, y, f) => L.push([prof(x, y), f]);
    D3(c.x, c.y, () => { const b = F5.chefe(c.an, (Math.floor((c.at * F5.chefeF(c.an)) / 60) % F5.chefeN(c.an)) / F5.chefeN(c.an)), x = c.x + (c.dx || 0), o = {}; if (c.pisca) o.tint = ['#fff4c0', 0.5]; o.luz = 50; if (c.an === 'puxa') o.sx = 1 + Math.min(0.1, c.at * 0.002); if (c.inv > 0 && !c.fim && (T >> 2) & 1) o.tint = ['#c8a8ff', 0.4]; if (!c.fim || c.z > 0.05) { sprite(A5('haloV'), x, c.y, c.z + 0.78, 0.04 + Math.sin(T * 0.06) * 0.004, { claro: 1, blend: 'add', alpha: 0.7 }); } sombra(x, c.y, 0.5, 0.5); sprite(b, x, c.y, c.z, b.un, o); if (c.an === 'boia') { const k = 0.35 + Math.abs(Math.sin(T * 0.05)) * 0.75, q = A5('bolha'); sprite(q, x + 0.17, c.y + 0.12, c.z + 1.12, q.un * 0.36 * k, { claro: 1 }); } });
    if (S.cald) D3(CX, CY, () => { const b = A5('caldeira')[S.cald.pronto ? 1 : 0]; sombra(CX, CY, 0.42, 0.6); sprite(A5(S.cald.pronto ? 'haloG' : 'haloR'), CX, CY, 1, 0.012, { claro: 1, blend: 'add', alpha: 0.5 }); sprite(b, CX, CY, 0, b.un, { luz: 40 }); });
    for (const q of S.cercas) D3(q.x, q.y, () => { const b = A5('cerca'), k = Math.min(1, q.t / 14); sprite(b, q.x, q.y, (1 - k) * 0.6, b.un, { luz: 40, alpha: k < 1 ? k : undefined }); });
    for (const q of S.carneiros) D3(q.x, q.y, () => { const A = A5('carneiro')[q.z > 0.1 ? (q.vz > 0 ? 1 : 2) : 0], dir = q.v > 0 ? 0 : PI, [yi, fl] = lado5(dir, q.x, q.y), b = A[Math.min(2, yi)]; sombra(q.x, q.y, 0.24, 0.5); sprite(b, q.x, q.y, q.z, b.un, { flip: fl, luz: 50 }); });
    const s = S.slide; if (s) D3(s.gx + s.w / 2 + (P.x > s.gx + s.w / 2 ? 3 : -3), s.y, () => { const b = F5.slide(s.k), al = s.espera > 0 ? 0.2 + 0.2 * Math.abs(Math.sin(s.t * 0.16)) : 0.88, h = 1.55, o = { claro: 1, alpha: al }; for (let x = s.gx; x > X0; x -= 4) placa(b, x - 4, s.y, x, s.y, 0.02, h, o); for (let x = s.gx + s.w; x < X1; x += 4) placa(b, x, s.y, x + 4, s.y, 0.02, h, o); });
  }

  /* =========================================================
     7. ROTEIRO: andares, elevador, luz, alavanca e auditório
     ========================================================= */
  let cos_ = []; const roteiro = g => { cos_.push(KA.co(g)); };
  const portasDe = r => M.portas.filter(p => p.c === 'E' && p.x >= r[0] - 1 && p.x <= r[2] + 1 && p.y >= r[1] - 1 && p.y <= r[3] + 1), dentro = (r, x, y) => x > r[0] && x < r[2] + 1 && y > r[1] && y < r[3] + 1;
  const ENTRA = { 2: [15, 19, 16, 20], 3: [3, 10, 4, 11] };
  const estado = () => ({ an: S.n, x: +P.x.toFixed(2), y: +P.y.toFixed(2), a: +P.a.toFixed(2), c: Math.max(P.cafe, 14), e: P.exp, p: P.cap, A: P.cA ? 1 : 0, Y: P.cY ? 1 : 0, jr: S.jr ? 1 : 0, luz: S.luz ? 1 : 0, al: S.al ? 1 : 0, sg: S.sg ? 1 : 0, pt: S.pt ? 1 : 0, ac: gente.filter(e => e.ok).map(e => e.id), pg: [...S.pegos], v: [...guarda.vales] });
  const conta = q => { let n = 0; for (const a of [1, 2, 3, 4]) { const A = ANDARES[a]; for (const l of A.m) for (const c of l) if (q(c)) n++; if (q('mesa')) n += A.dorm.length; if (q('onda')) n += (A.onda || []).length; } return n; };

  // povoa o andar n. cp = estado salvo (ou nada)
  function popula(n, cp) {
    const A = M.A, base = n * 1000, ac = new Set((cp && cp.ac) || []), pg = new Set((cp && cp.pg) || []); gente = []; itens = []; objs = []; tiros = []; partes = []; letras = []; decal = [];
    S = { n, trava: false, viagem: false, andou: 0, pegos: pg, carneiros: [], cercas: [], slide: null, chefe: null, cald: null, ia: null, acord: 0, total: 0, aviso: null, dica: null, apaga: 0, mosaico: 0, luz: n !== 2 || !!(cp && cp.luz), al: !!(cp && cp.al), jr: n > 1 || !!(cp && cp.jr), sg: !!(cp && cp.sg), pt: !!(cp && cp.pt), alerta: false, acertos: 0, fim: false, vigia: null, perto: null, ponto: null };
    M.ent.forEach((q, i) => {
      const id = base + i, c = q.c; if (TIPOS[c]) { const e = novo(c, q.x, q.y, id); if (c === 'j') { e.ang = PI; e.imovel = true; } if (ac.has(id)) { e.ok = true; e.st = 'oi'; e.falou = true; e.imovel = false; e.hp = 0; } } else if (c === 'o') { if (!guarda.vales.has(id)) solta('vale', q.x, q.y, { id }); } else if (c === '*') { if (!guarda.vales.has(id)) solta('figura', q.x, q.y, { id }); } else if (c === 'i') { if (!guarda.vales.has(id)) solta('vida', q.x, q.y, { id }); }
      else if ('+!%='.includes(c)) { if (!pg.has(id)) solta({ '+': 'pao', '!': 'expresso', '%': 'cappuccino', '=': 'garrafao' }[c], q.x, q.y, { id }); } else if (c === '~') { if (!pg.has(id)) solta('cartao', q.x, q.y, { id, cor: A.cartao }); }
      else if (c === '?') S.ponto = { x: q.x, y: q.y, ok: S.pt }; else { const nome = { f: 'planta', g: 'bebedouro', r: 'lixeira', c: 'cadeira', u: 'cuidado' }[c]; objs.push({ n: nome, x: q.x, y: q.y, ang: rr() * TAU, id }); M.solidos.push({ x: q.x, y: q.y, r: c === 'f' ? 0.24 : 0.2 }); M.nav[(q.y | 0) * N + (q.x | 0)] = 0; }
    });
    A.dorm.forEach(([c, x, y, l], i) => { const id = base + 500 + i, e = novo(c, x, y, id, Object.assign({ ang: l === 'n' ? -PI / 2 : PI / 2 }, n === 4 ? { alvoZ: 0.54, h: 0.8 } : null)); if (ac.has(id)) { e.ok = true; e.st = 'oi'; e.hp = 0; } });
    for (const [x, y, l] of A.baias || []) objs.push({ n: 'monitor', x: x + 0.52, y: l === 's' ? y + 0.17 : y + 1.83, z: 0.33, ang: l === 's' ? PI / 2 : -PI / 2 });
    if (A.onda && (n === 2 ? S.luz : S.al)) chegaOnda(ac); if (M.q && (n === 2 ? S.luz : S.al)) dTex[M.q.d] = tid(n === 2 ? 'quadroLuz1' : 'alavanca1');
    for (const p of M.portas) if ((p.c === 'T' && S.al) || (p.c === 'S' && S.sg) || (p.tr === 'junior' && S.jr) || (p.c === 'A' && cp && cp.aberta) || (p.c === 'D' && p.tr === 'junior' && S.jr)) { p.ab = p.alvo = 1; dAb[p.id] = 1; }
    S.total = gente.length; S.acord = gente.filter(e => e.ok).length; campo(campoP, P.x, P.y, passaZ); marca();
  }
  function chegaOnda(ac) { (M.A.onda || []).forEach(([c, x, y], i) => { const id = S.n * 1000 + 700 + i; if (!ac || !ac.has(id)) novo(c, x, y, id, { bravo: false }); }); S.total = gente.length; }

  function* comeco(n, cp) {
    const A = M.A; KA.ui.banner(A.nome, { kind: 'slide', sub: A.sub, t: 120, y: 84, h: 26, fill: GELO, sfx: 'whoosh' });
    if (n === 1 && !S.jr) {
      // pálpebra pesada: acabou de almoçar
      S.palp = 1; for (const [a, k] of [[1, 0.55], [0.55, 0.9], [0.9, 0.2], [0.2, 0.7], [0.7, 0]]) yield* KA.tween(k < a ? 17 : 11, t => { S.palp = a + (k - a) * t; }); S.palp = 0; yield 24; dica([['▲▼', 'ANDA'], ['◄►', 'GIRA'], [I.label('l') + ' ' + I.label('r'), 'DE LADO']], () => S.jr || S.dica.t > 230 || (S.andou > 2.2 && S.dica.t > 90)); yield 60;
      KA.ui.radio('neide', 'Kinhu, é a Neide! Escondi *café de verdade* nas cafeteiras vermelhas. Acorda esse povo!', { id: 'f5n1', emo: 'bravo' }); yield () => S.jr || S.dica === null; if (!S.jr) dica([[I.label('a'), 'JOGA CAFÉ NO JÚNIOR!']], () => S.jr);
    } else if (n === 1) KA.ui.radio('bia', 'O elevador abre com o *cartão azul*. Tá na sala de reunião, a de vidro.', { id: 'f5b1' });
    else if (n === 2 && !S.luz) { yield 136; /* depois do letreiro */ KA.ui.radio('neide', 'Ih, caiu a *luz*! O quadro fica no *CPD*, à direita, no fim do corredor. Segue a luz laranja.', { id: 'f5n2', emo: 'susto' }); }
    else if (n === 3 && !S.al) { yield 136; KA.ui.radio('neide', 'Arquivo morto... de *sono*! Tem uma *alavanca* que arrasta as estantes. O auditório fica atrás delas.', { id: 'f5n3', emo: 'pensa' }); }
  }
  function acordouJunior(e) {
    S.jr = true; S.dica = null; roteiro((function* () {
      S.trava = true; yield 46; KA.ui.say([['junior', 'susto', 'Hã?! Eu não tava dormindo! Tava *pensando com os olhos fechados*!'], ['kinhu', 'malandro', 'Pensando e *babando no crachá*, né, Júnior?'], ['junior', 'feliz', 'Toma o *mapa*! E a *seta* lá em cima mostra o caminho. O elevador só abre com o *cartão azul*, na sala de vidro.', { }]], { id: 'f5jr' }); yield 2;
      S.trava = false; e.alvo = [5.5, 7.4]; e.imovel = false; guardaChave(); S.mapaT = 60; sfx('radar'); for (const p of M.portas) if (p.tr === 'junior') abre(p); aviso('MAPA LIGADO!', '#8af0a0'); yield 70; dica([[I.label('b'), 'SEGURE PARA CORRER']], () => S.dica.t > 210 || (P.corre && S.dica.t > 60)); yield 80; KA.ui.radio('bia', 'Eles não mordem, mas o *abraço dá sono*! Bocejou de braço aberto? *Recua* e joga café!', { id: 'f5b2' });
    })());
  }
  // cartão, luz e alavanca ficam guardados na hora: quem cochilar depois volta ao último relógio, mas não refaz a tarefa
  function guardaChave() { const q = estado(), c = G.cp; if (c && c.an === S.n) { q.x = c.x; q.y = c.y; q.a = c.a; q.pt = c.pt; } G.checkpoint(q, true); }
  function pegouCartao() {
    roteiro((function* () { yield 2; guardaChave(); })());
    if (S.n === 1) roteiro((function* () { S.alerta = true; yield 26; sfx('dun'); aviso('REUNIÃO SURPRESA!', '#ff9a80', 120); fx.shake(3, 18); Au.play('alerta'); KA.ui.radio('bia', 'É *reunião surpresa*! Eles só levantam quando é pra te segurar na sala!', { id: 'f5b3', emo: 'susto' }); })());
    if (S.n === 2) roteiro((function* () { const ninja = S.vigia !== 'bravo'; if (ninja) { yield 50; G.score(1500); aviso('NINJA DO EXPEDIENTE! +1500', '#ffe070', 140); sfx('tada'); } yield 70; KA.ui.radio('bia', 'O leitor amarelo fica no *fim do corredor, à esquerda*. Vai!', { id: 'f5b4' }); })());
  }
  // quadro de luz (4º andar) e alavanca (5º andar)
  function mexeNoQuadro() {
    const q = M.q; S.perto = null; if (!q || (S.n === 2 ? S.luz : S.al) || S.trava) return; const d = hyp(P.x - q.x, P.y - q.y), olha = Math.abs(U.angDiff(P.a, Math.atan2(-q.ny, -q.nx))) < 0.9; if (d > 1.25 || !olha) return;
    S.perto = { k: I.label('b'), s: S.n === 2 ? 'LIGAR A LUZ' : 'PUXAR A ALAVANCA' }; if (!I.pressed('b')) return; S.perto = null; if (S.n === 2) { S.luz = true; roteiro(acendeLuz()); } else { S.al = true; roteiro(arrastaEstantes()); } guardaChave();
  }
  function* acendeLuz() {
    dTex[M.q.d] = tid('quadroLuz1'); sfx('switch'); fx.shake(2, 10); cara('feliz', 80); chuvisco(M.q.x, M.q.y + 0.1, 0.5, 12, FAI, { claro: 1 }); yield 22; sfx('power'); Au.play('fase5'); const L = M.luzes.filter(l => l.z.escuro).sort((a, b) => hyp(a.x - M.q.x, a.y - M.q.y) - hyp(b.x - M.q.x, b.y - M.q.y));
    for (let i = 0; i < L.length; i++) { ajustaLuz(L[i], 1); som('switch', L[i].x, L[i].y, 1.4, 0.8 + (i % 3) * 0.1); for (let j = 0; j < 65536; j++) M.lb[j] += 26 / L.length; passaLuz(); yield i < 6 ? 9 : 4; }
    M.aceso = true; aviso('FEZ-SE A LUZ!', '#ffe070', 120); yield 40; KA.ui.radio('bia', 'Boa! O leitor do *cartão amarelo* voltou. Quem guarda o cartão é o *vigia*... que dorme em serviço. Vai *sem correr*!', { id: 'f5b5', emo: 'feliz' }); yield 60; chegaOnda(); som('groan', P.x - 4, P.y, 1.5); yield 200; aviso('CHEGOU GENTE DO ALMOÇO', '#ff9a80'); if (S.ponto && !S.ponto.ok) S.ponto.brilha = true;
  }
  function* arrastaEstantes() {
    dTex[M.q.d] = tid('alavanca1'); sfx('switch'); cara('feliz', 80); yield 16; sfx('crash', { rate: 0.6 }); for (const p of M.portas) if (p.c === 'T') p.alvo = 1; for (let i = 0; i < 120; i++) { if (i % 8 === 0) { fx.shake(3, 10); som('metal', 18.5, 19.5, 1.6, 0.6); } if (i % 3 === 0) chuvisco(18.5, 18 + rr() * 3, 0.05, 2, PAP, { v: 0.03, up: 0.01 }); yield 1; }
    aviso('O ARQUIVO DESLIZOU!', '#ffe070', 120); sfx('tada'); chegaOnda(); yield 90; som('groan', 22, 16, 1.6); aviso('O TURNO DA TARDE CHEGOU!', '#ff9a80'); yield 60; KA.ui.radio('neide', 'Abriu! O *Coordenador* tá no auditório, dando palestra... *dormindo*. Enche a garrafa antes!', { id: 'f5n4', emo: 'susto' });
  }
  // letreiros grandes de cada andar, prontos antes de aparecer (mesma receita do KA.ui.banner)
  const LILAS = ['#ffffff', '#e8d0ff', '#a878f0'], GELO = ['#ffffff', '#cfe4ff', '#6aa8f0'];
  const letreiros = n => (n < 4 ? [[ANDARES[n].nome, 26, GELO]] : [['COORDENADOR', 25, LILAS], ['SONÂMBULO', 25, LILAS], ['O SONHO VAZOU!', 26, LILAS], ['SONO PROFUNDO!', 26, LILAS]]).map(([t, h, fill]) => () => KA.ui.big(t, { h, th: 0.25, lw: 2, ext: ['#8a2a12', '#5a1a0c'], wob: 0.4, fill }));
  // monta arte sem engasgar: pelo menos `min` peças e, sobrando tempo no quadro, mais algumas
  function adianta(L, min) { const t = Date.now(); for (let k = 0; L.length && (k < min || Date.now() - t < 4); k++) L.shift()(); }
  // elevador: fecha, sobe com musiquinha e troca de andar no instante em que a luz pisca
  function* elevador() {
    const r = M.A.sai, n = S.n; S.viagem = true; yield 26; for (const p of portasDe(r)) { p.alvo = 0; } sfx('door'); yield () => portasDe(r).every(p => p.ab === 0) || !dentro(r, P.x, P.y); if (!dentro(r, P.x, P.y)) { S.viagem = false; return; }
    if (S.total && S.acord >= S.total) { aviso('ANDAR INTEIRO ACORDADO! +2000', '#ffe070', 150); G.score(2000); sfx('tada'); } Au.play('calma'); sfx('elevator'); fx.shake(2, 18); S.sobe = 1; yield 50; KA.ui.radio(...(n === 1 ? ['kinhu', 'Musiquinha de elevador... *Resiste*, Kinhu. Pensa no *boleto*.', { emo: 'sono', id: 'f5e1' }] : ['kinhu', 'Tô com café até na alma. *Bora, quinto andar*!', { emo: 'bravo', id: 'f5e2' }])); // a arte do próximo andar é preparada enquanto o elevador sobe
    const L = (n === 2 ? [3, 4] : [2]).flatMap(q => [...texDo(q).map(t => () => tid(t)), ...F5.lote(q), ...letreiros(q)]); if (n === 2) L.push(...F5.lote(7)); for (let i = 0; i < 150 || L.length; i++) { adianta(L, Math.ceil(L.length / Math.max(1, 150 - i))); if (i % 50 === 20) letra3(P.x + cos(P.a) * 1.4, P.y + sin(P.a) * 1.4, 0.8, ['PLIM...', 'LÁ LÁ LÁ...', 'DUM DI DUM...'][(i / 50) | 0] || 'PLIM...', '#ffe49a', 46); yield 1; }
    fx.shake(2, 10); for (let i = 1; i <= 8; i++) { S.apaga = i / 8; yield 1; } montaAndar(n + 1, n + 1 !== 2); popula(n + 1, null); S.viagem = true; S.apaga = 1; S.sobe = 1; for (let i = 1; i <= 10; i++) { S.apaga = 1 - i / 10; yield 1; }
    yield 40; S.sobe = 0; sfx('bell'); yield 14; Au.play(n === 1 ? 'tensao' : 'fase5'); for (const p of portasDe(ENTRA[n + 1])) p.alvo = 1; sfx('door'); roteiro(comeco(n + 1)); yield 26; S.viagem = false; G.checkpoint(estado());
  }
  function* entraAuditorio() {
    S.trava = true; sfx('door', { rate: 0.7 }); yield 26; for (let i = 1; i <= 20; i++) { S.apaga = i / 20; yield 1; } montaAndar(4); const p0 = P; P = Object.assign(novoKinhu(15.5, 18.7, -PI / 2), { cafe: Math.max(16, p0.cafe), exp: p0.exp, cap: p0.cap, arma: p0.arma, cA: p0.cA, cY: p0.cY }); popula(4, null); S.apaga = 1; criaChefe(); S.trava = true; Au.play('tensao'); G.checkpoint(estado()); yield* palco(false);
  }
  // apresentação do chefe
  function* palco(rapido) {
    const c = S.chefe; S.trava = true; c.x = c.tx = 12.5; for (let i = 1; i <= 20; i++) { S.apaga = 1 - i / 20; yield 1; } S.apaga = 0;
    // a câmera entra na sala enquanto o homem flutua de travesseiro na mão
    if (!rapido) { yield 24; S.olha = c; vai(13.4, 11.4); for (let i = 0; i < 84; i++) { const k = Math.sin((i / 84) * PI); P.y -= 0.045 * k; P.x -= 0.006 * k; P.passo += 0.2 * k; P.balanco = k; if (i % 17 === 8) sfx('step', { vol: 0.25 }); if (i % 40 === 20) som('snore', c.x, c.y, 1); yield 1; } yield 14; KA.ui.say([['chefe', 'sono', 'Zzz... no próximo *slide*... zzz... temos... mais *slides*...', { right: true }], ['kinhu', 'susto', 'Ele tá dando palestra *DORMINDO*? E a plateia não percebeu?!'], ['bia', 'serio', 'Kinhu, é o *Coordenador Sonâmbulo*! Quando ele *puxar o ar*, joga café *dentro da boca*!']], { id: 'f5ch' }); yield 2; }
    const RX = { kind: 'slam', h: 25, t: 104, fill: LILAS }; KA.ui.banner('COORDENADOR', Object.assign({ y: 78, sfx: 'dun' }, RX)); yield 7; KA.ui.banner('SONÂMBULO', Object.assign({ y: 114, sfx: null }, RX)); Au.play('chefe'); som('roar', c.x, c.y, 1, 1.2); fx.shake(4, 30); yield 40; S.olha = null; yield 30; S.trava = false; S.luta = true; S.ia = KA.co(chefeIA()); aviso('A CALDEIRA NO MEIO ENCHE A GARRAFA', '#ffd090', 150);
  }
  // Kinhu anda sozinho até ficar a tantos passos de alguém (contornando a caldeira)
  function* chega(c, perto) { for (let i = 0; i < 170; i++) { const dx = c.x - P.x, dy = c.y - P.y, d = hyp(dx, dy), re = d < perto - 0.3 ? -1 : 1; if (d < perto && re > 0) break; /* perto demais: dá uns passos para trás, para o rosto dele caber na tela */ const vx = (dx / d) * 0.05 * re, vy = (dy / d) * 0.05 * re, x0 = P.x, y0 = P.y; anda(P, vx, vy, 0.22); if (hyp(P.x - x0, P.y - y0) < 0.02) { if (re < 0) break; anda(P, (P.x < CX ? -0.05 : 0.05), 0, 0.22); } P.passo += 0.23; P.balanco = U.lerp(P.balanco, 1, 0.1); if (i % 16 === 8) sfx('step', { vol: 0.25 }); yield 1; } P.balanco = 0; }
  function* fimDoChefe() {
    const c = S.chefe; c.fim = true; S.fim = true; S.trava = true; S.dica = null; Au.stop && Au.stop(0.3); sfx('bossdie'); pose('apanha'); fx.hitstop(16); fx.flash('#ffffff', 24, 0.8); fx.shake(8, 60); penas(30); S.olha = c;
    const z0 = c.z; for (let i = 1; i <= 54; i++) { c.dx = Math.sin(i * 0.7) * 0.1; c.z = Math.max(0, z0 + Math.sin((i / 54) * PI) * 0.45 - (i / 54) * z0); if (i % 9 === 0) penas(3); yield 1; } c.dx = 0; c.z = 0; pose('caido'); fx.shake(7, 26); sfx('crash'); chuvisco(c.x, c.y, 0.1, 18, LA, { v: 0.06, claro: 1 }); yield 30; yield* chega(c, 3.1); yield 10;
    KA.ui.say([['chefe', 'tonto', 'Zzz... alguma... *dúvida*...?'], ['kinhu', 'malandro', 'Uma só, chefia: com *açúcar* ou *sem*?']], { id: 'f5f1' }); yield 2; P.arma = 'cafe'; P.desde = 0; P.dur = 24; P.tranco = 6; sfx('throw', { rate: 0.7 });
    const d = hyp(c.x - P.x, c.y - P.y); for (let i = 1; i <= 26; i++) { const k = i / 26; parte(P.x + (c.x - P.x) * k, P.y + (c.y - P.y) * k, 0.42 + Math.sin(k * PI) * (0.3 + d * 0.06), { b: A5('gota'), un: 0.015, dur: 5, loop: 1 }); yield 1; }
    respingo(c.x, c.y, 0.6, 'cafe', 2.4); sfx('wake'); sfx('splash'); fx.flash('#fff4d8', 26, 0.9); fx.shake(5, 24); pose('acorda'); S.acord++; if (!guarda.gratos.has('chefe')) { guarda.gratos.add('chefe'); G.stats.kills++; }
    yield* KA.tween(18, t => { S.mosaico = 1 + t * 13; }, 'lin'); M.ceu = false; for (let q = 0; q < N * N; q++) { const z = M.zona(q & 31, q >> 5); M.par[q] = tid(z.par); M.par2[q] = tid(z.par2); } yield* KA.tween(18, t => { S.mosaico = 14 - t * 13; }, 'lin'); S.mosaico = 0; sfx('crowd'); Au.play('vitoria'); for (const e of gente) if (!e.ok) { desperta(e); yield 7; } yield 20;
    KA.ui.say([['chefe', 'susto', 'Hã?! Que horas são?! Eu tava apresentando *o quê*?!'], ['kinhu', 'feliz', 'O fundo das suas pálpebras. *Quarenta minutos*. A plateia adorou.'], ['chefe', 'feliz', 'Toma o *crachá da sala de reunião*! Ninguém entra lá... e, pensando bem, ninguém *sai*.']], { id: 'f5f2' }); yield 2;
    pose('fala'); S.cracha = 1; sfx('tada'); cara('feliz', 400); for (let i = 0; i < 130; i++) { S.cracha++; if (i === 24) { pose('feliz'); fx.confetti(50); } if (i % 30 === 0) sfx('fireworks', { vol: 0.5 }); yield 1; } G.clearing = true; G.phaseClear();
  }

  /* ---------- luzes que falham, mapa e relógio de ponto ---------- */
  function luzes() { for (const L of M.luzes) { if (L.z === EMERG) { if (T % 6 === 0) ajustaLuz(L, 0.82 + 0.18 * Math.sin(T * 0.05 + L.x)); continue; } if (!L.z.escuro && !L.z.pisca) continue; if (L.z.escuro && !M.aceso) continue; if (L.pisca > 0) { L.pisca--; ajustaLuz(L, L.pisca === 0 ? 1 : (T * 7 + L.cel) % 5 < 2 ? 0.35 : 0.9); if (L.pisca === 6) som('zap', L.x, L.y, 0.25, 1.6); } else if (rr() < 0.0016) L.pisca = 10 + ((rr() * 22) | 0); } }
  function marca() { for (let i = 0; i < 34; i++) { const a = P.a + (i / 33 - 0.5) * 1.3, dx = cos(a) * 0.42, dy = sin(a) * 0.42; let x = P.x, y = P.y; for (let k = 0; k < 24; k++) { const nx = x + dx, ny = y + dy, c = ((ny | 0) & 31) * N + ((nx | 0) & 31); if (!M.visto[c]) { M.visto[c] = 1; M.sujo = true; } if (barra(x, y, nx, ny, 0.9)) break; x = nx; y = ny; } } }
  function relogio() { const p = S.ponto; if (!p || p.ok || S.trava) return; if (hyp(P.x - p.x, P.y - p.y) < 0.8) { p.ok = true; p.t = T; S.pt = true; chuvisco(p.x, p.y, 0.7, 12, LUZ, { claro: 1 }); cara('feliz', 60); G.checkpoint(estado()); } }
  // o andar vive: vapor nas cafeteiras, telefone que ninguém atende e dica para quem se perdeu
  const AJUDA = {
    'ACORDEO JÚNIOR': 'Mira no Júnior e *joga café*! Ele tem a chave da porta.', 'PEGUEO CARTÃOAZUL': 'O cartão azul tá na *sala de vidro*, lá no fundo, à direita. Segue o *ponto amarelo* no mapa!', 'LIGUEO QUADRODE LUZ': 'O quadro de luz fica no *CPD*, a sala das luzinhas. Segue o *ponto amarelo* no mapa!',
    'PEGUEO CARTÃOAMARELO': 'O cartão amarelo tá na *vigilância*, no fim do corredor. *Sem correr* lá dentro!', 'VÁ ATÉO ELEVADOR': 'O *ponto amarelo* no mapa mostra o elevador. Vai, vai, vai!', 'PUXEA ALAVANCA': 'A alavanca fica na *parede do fundo*, atrás das estantes. Olha o *ponto amarelo*!', 'VÁ ATÉO AUDITÓRIO': 'O auditório é a *porta dupla* à direita, depois das estantes que deslizaram.',
  };
  function ambiente() {
    for (const f of M.cafs) if ((T + ((f.x * 7) | 0)) % 44 === 0 && hyp(f.x - P.x, f.y - P.y) < 9) parte(f.x + f.nx * 0.1, f.y + f.ny * 0.1, 0.42, { b: A5('vapor'), dur: 30, un: 0.008, vz: 0.004, claro: 1, alpha: 0.7 });
    if (S.n === 1 && S.jr && !S.alo) { const x = 12.5, y = 9.4, t = T % 560; if (t === 0 || t === 34) { som('phone', x, y, 1.3); if (hyp(x - P.x, y - P.y) < 9) letra3(x, y, 0.6, 'TRIIIM!', '#ffe070', 34); } if (hyp(x - P.x, y - P.y) < 1.9 && t < 70) { S.alo = true; sfx('type'); G.score(200); aviso('ALÔ? TÁ TODO MUNDO DORMINDO. +200', '#a0f0c0', 130); } }
    if (P.cafe <= 4 && P.arma === 'cafe' && M.cafs.length && !KA.ui.seen.has('f5caf')) KA.ui.radio('neide', 'Garrafa no fim? *Encosta na cafeteira vermelha* que ela enche sozinha!', { id: 'f5caf', emo: 'susto' });
    if (S.n < 4 && !S.trava && !S.viagem) { const o = objetivo(), k = o[0] + o[1] + o[2]; if (S.ajK !== k) { S.ajK = k; S.ajT = 0; } if (++S.ajT === 4200 && AJUDA[k]) KA.ui.radio('bia', AJUDA[k], { id: 'f5aj' + k }); }
  }
  function objetivo() {
    if (S.n === 1) return !S.jr ? ['ACORDE', 'O JÚNIOR', '', 5.5, 8.5] : !P.cA ? ['PEGUE', 'O CARTÃO', 'AZUL', 28.5, 4.5] : ['VÁ ATÉ', 'O ELEVADOR', '', 16, 20]; if (S.n === 2) return !S.luz ? ['LIGUE', 'O QUADRO', 'DE LUZ', M.q.x, M.q.y + 0.4] : !P.cY ? ['PEGUE', 'O CARTÃO', 'AMARELO', 25.5, 20.5] : ['VÁ ATÉ', 'O ELEVADOR', '', 4, 11];
    if (S.n === 3) return !S.al ? ['PUXE', 'A ALAVANCA', '', M.q.x, M.q.y + 0.4] : ['VÁ ATÉ', 'O AUDITÓRIO', '', 28.5, 18.5]; return ['ACORDE', 'O COORDENADOR', '', S.chefe ? S.chefe.x : 16, S.chefe ? S.chefe.y : 8];
  }

  // bússola: aponta o CAMINHO (contornando paredes) até o objetivo; sem café, aponta a cafeteira mais perto
  const campoO = new Int16Array(N * N), passaO = c => M.nav[c] === 1 || (M.nav[c] === 2 && (dAb[M.cel[c]] > 0.7 || !'ST'.includes((M.A.m[c >> 5] || '')[c & 31])));
  function bussola() {
    S.bus = null; if (S.n > 3 || S.trava || S.viagem || P.morto || S.palp > 0) return; const o = objetivo(); let gx = o[3], gy = o[4], cafe = false;
    if (S.jr && M.cafs.length && P.cafe + P.exp + P.cap <= 1) { campo(campoO, P.x, P.y, passaO); let m = 1e9; for (const f of M.cafs) { const x = f.x + f.nx * 0.5, y = f.y + f.ny * 0.5, d = campoO[(y | 0) * N + (x | 0)]; if (d >= 0 && d < m) { m = d; gx = x; gy = y; cafe = true; } } }
    campo(campoO, gx, gy, passaO); let c = (P.y | 0) * N + (P.x | 0), tx = gx, ty = gy; if (hyp(gx - P.x, gy - P.y) > 1) for (let i = 0; i < 9; i++) { const q = desce(campoO, c); if (q < 0) { if (i && reto(P.x, P.y, gx, gy, 0.18)) { tx = gx; ty = gy; } break; } const x = (q & 31) + 0.5, y = (q >> 5) + 0.5; if (i && !reto(P.x, P.y, x, y, 0.18)) break; tx = x; ty = y; c = q; }
    S.bus = { a: Math.atan2(ty - P.y, tx - P.x), cafe };
  }
  function desenhaBussola(g) {
    if (!S.bus || P.enche > 0) { S.busA = undefined; return; } const q = S.bus.cafe, alvo = U.angDiff(P.a, S.bus.a); S.busA = S.busA === undefined ? alvo : U.lerpAng(S.busA, alvo, 0.22); const a = S.busA, ca = cos(a), sa = sin(a), y0 = 28 - Math.abs(sin(T * 0.09)) * 1.5, p = (x, y) => [192 + x * ca - y * sa, y0 + (x * sa + y * ca) * 0.86], s = S.objT > 0 ? 1.25 : 1;
    g.poly([[0, -11], [9, 1], [4.4, 2], [4.4, 9], [-4.4, 9], [-4.4, 2], [-9, 1]].map(v => p(v[0] * s, v[1] * s)), '#20101c'); g.poly([[0, -8.6], [0, 7], [-2.6, 7], [-2.6, 0], [-6, 0]].map(v => p(v[0] * s, v[1] * s)), q ? '#ff9a70' : '#fff0a0'); g.poly([[0, -8.6], [6, 0], [2.6, 0], [2.6, 7], [0, 7]].map(v => p(v[0] * s, v[1] * s)), q ? '#d83a30' : '#f0a020');
    if (q) g.spr(A5('icoCafe'), 206, 18);
  }

  /* =========================================================
     8. DESENHO: mundo, mãos e painel
     ========================================================= */
  const prof = (x, y) => (x - cam.x) * cos(cam.a) + (y - cam.y) * sin(cam.a), PLU = 0.0086, rv = U.rng(77);
  const mip = (b, d) => (d > 6.5 ? b.m2 : d > 3.2 ? b.m1 : b);
  // cartaz na parede: lado = para onde ele olha (n s l o)
  function cartazes() {
    for (const [n, x, y, l] of M.A.placas || []) { const d = hyp(x - cam.x, y - cam.y); if (d > 15 || prof(x, y) < -1 || (l === 'o' ? cam.x > x : l === 'l' ? cam.x < x : l === 's' ? cam.y < y : cam.y > y)) continue; /* de trás não se vê cartaz */ const b = F5.placa(n), w = (b.w * PLU) / 2, h = b.h * PLU, z0 = M.alt > 1 ? 0.52 : 0.55 - h / 2 + 0.06, m = mip(b, d), q = 0.012; if (l === 'o') placa(m, x - q, y - w, x - q, y + w, z0, z0 + h); else if (l === 'l') placa(m, x + q, y + w, x + q, y - w, z0, z0 + h); else if (l === 's') placa(m, x - w, y + q, x + w, y + q, z0, z0 + h); else placa(m, x + w, y - q, x - w, y - q, z0, z0 + h); }
    if (S.n === 4) { const b = F5.placa('telao'); if (!S.slide) placa(b, 12.9, 4.98 + 0.03, 19.1, 5.01, 0.62, 1.9, { claro: 1 }); else placa(F5.slide(S.slide.k), 12.9, 5.01, 19.1, 5.01, 0.62, 1.9, { claro: 1 }); }
    for (const k of decal) { const r = 0.17; if (k.e === 1) placa(k.b, k.x, k.y - r, k.x, k.y + r, k.z - r, k.z + r); else placa(k.b, k.x - r, k.y, k.x + r, k.y, k.z - r, k.z + r); }
  }
  // Kinhu no espelho do elevador: bate no vidro, volta, e a moldura vem por cima
  function reflexo() {
    let tem = false; for (let x = 0; x < W; x += 6) if (OX[x] !== cam.x || OY[x] !== cam.y) { tem = true; break; } if (!tem) return; let pl = null, vy = true; for (let x = 0; x < W; x++) { if (OY[x] !== cam.y) { pl = (OY[x] + cam.y) / 2; break; } if (OX[x] !== cam.x) { pl = (OX[x] + cam.x) / 2; vy = false; break; } } if (pl === null) return;
    const z0 = zbuf.slice(); for (let x = 0; x < W; x++) if (OX[x] === cam.x && OY[x] === cam.y) zbuf[x] = 0; const X = vy ? P.x : 2 * pl - P.x, Y = vy ? 2 * pl - P.y : P.y, ang = vy ? -P.a : PI - P.a, [yi, fl] = lado5(ang, X, Y), careta = P.parado > 200 && P.parado % 300 < 90, b = G5.eu.foto(careta ? 'careta' : 'espelho', 0, careta ? 0 : Math.min(2, yi)); sprite(b, X, Y, 0, b.un, { flip: !fl, claro: 1, tint: ['#6a88b0', 0.2] }); zbuf.set(z0);
    for (let x = 0; x < W; x++) if (OX[x] !== cam.x || OY[x] !== cam.y) for (let i = x * HM; i < x * HM + HN[x]; i++) { const d = HD[i]; if (dT[d] !== ESPELHO) continue; const t = HT[i], s = FOC / t, h = M.alt, yT = cam.hor - (h - cam.olho) * s, yB = cam.hor + cam.olho * s, y0 = Math.max(0, Math.ceil(yT - 0.5)), y1 = Math.min(VH, Math.ceil(yB - 0.5)), dv = 64 / s; tracoFuro(x, y0, y1, ((y0 + 0.5 - yT) * dv * 65536) | 0, (dv * 65536) | 0, HK[i], HU[i], Math.max(0, HL[i]) | 0, t > 9 ? 2 : t > 4.6 ? 1 : 0, 1); break; }
  }
  function desenhaMundo(g) {
    preparaCeu(); raios(); planos(); colunas(); cartazes(); if (S.n < 4) reflexo(); const L = [], D3 = (x, y, f) => { const p = prof(x, y); if (p > 0.12 && p < 17) L.push([p, f]); };
    for (const [n, x, y, e] of M.A.letreiros || []) D3(x, y, () => { const b = F5.placa(n), w = (b.w * 0.0078) / 2, h = b.h * 0.0078, z1 = M.alt - (M.alt > 1 ? 0.62 : 0.03), m = mip(b, hyp(x - cam.x, y - cam.y)); if (e === 'x') { const s = cam.x < x ? 1 : -1; placa(m, x, y - w * s, x, y + w * s, z1 - h, z1, { luz: 40 }); } else { const s = cam.y > y ? 1 : -1; placa(m, x - w * s, y, x + w * s, y, z1 - h, z1, { luz: 40 }); } });
    for (const o of objs) D3(o.x, o.y, () => { const q = A5(o.n), z = o.z || 0; let b = q, fl = false; if (Array.isArray(q)) { const [yi, f] = lado5(o.ang, o.x, o.y); b = q[Math.min(q.length - 1, yi)]; fl = f && yi > 0; } if (!z) sombra(o.x, o.y, 0.22, 0.45); const k = o.bal > 0 ? Math.sin(o.bal * 0.9) * (o.bal / 24) : 0; sprite(b, o.x, o.y, z, b.un, { flip: fl, luz: o.n === 'monitor' ? 30 : 0, sx: 1 + k * 0.12, sy: 1 - k * 0.1 }); });
    for (const f of S.cald ? [] : M.cafs) D3(f.x + f.nx * 0.06, f.y + f.ny * 0.06, () => { if (P.cafe < CAFE_MAX) sprite(A5('haloG'), f.x + f.nx * 0.08, f.y + f.ny * 0.08, 0.5, 0.011 + Math.sin(T * 0.08) * 0.002, { claro: 1, blend: 'add', alpha: 0.5 }); });
    if (M.q && !(S.n === 2 ? S.luz : S.al)) D3(M.q.x, M.q.y + 0.08, () => sprite(A5('haloR'), M.q.x, M.q.y + 0.08, 0.5, 0.012 + Math.sin(T * 0.1) * 0.003, { claro: 1, blend: 'add', alpha: 0.7 }));
    if (S.ponto) D3(S.ponto.x, S.ponto.y, () => { const p = S.ponto, q = A5(p.ok ? 'pontoOk' : 'ponto'), b = q[p.ok ? (T >> 3) & 3 : 0]; sombra(p.x, p.y, 0.2, 0.5); sprite(b, p.x, p.y, 0, b.un, { luz: 30 }); if (!p.ok) sprite(A5('haloA'), p.x, p.y, 0.62, 0.011, { claro: 1, blend: 'add', alpha: 0.35 + 0.25 * Math.sin(T * 0.08) }); });
    for (const i of itens) D3(i.x, i.y, () => { const K = ITEM[i.tipo], b = K.b(i), un = (K.un || b.un) * (K.k || 1), alto = i.tipo === 'cartao' || i.tipo === 'figura', z = i.z + Math.abs(Math.sin(T * 0.06 + i.x * 3)) * 0.035; if (!i.voa) sombra(i.x, i.y, 0.11, 0.4); if (alto || i.tipo === 'expresso' || i.tipo === 'cappuccino') sprite(A5(i.tipo === 'cappuccino' ? 'haloA' : i.cor === 'A' ? 'haloA' : 'halo'), i.x, i.y, z + (alto ? 0.12 : 0.1), alto ? 0.013 : 0.009, { claro: 1, blend: 'add', alpha: 0.55 }); sprite(b, i.x, i.y, z, un, { luz: 60, flip: false }); if ((T + (i.id || 0) * 13) % 97 < 9) parte(i.x + (rv() - 0.5) * 0.12, i.y, z + 0.06 + rv() * 0.1, { c: LUZ[0], s: 0.022, dur: 12, claro: 1 }); });
    for (const e of gente) D3(e.x, e.y, () => desenhaGente(e));
    for (const q of tiros) if (!(q.espera > 0)) D3(q.x, q.y, () => { const n = { cafe: 'gota', expresso: 'gota', cappuccino: 'espuma' }[q.tipo] || q.tipo, A = A5(n), b = A[n === 'letraZ' ? q.cor : (T >> 2) & 3], z = q.tipo === 'letraZ' ? Math.max(q.chao, q.z) + Math.sin(q.t * 0.12) * 0.05 : q.z; if (!q.meu) { sprite(A5(q.tipo === 'letraZ' ? 'haloV' : 'haloR'), q.x, q.y, z + (q.tipo === 'letraZ' ? 0.05 : 0), 0.0105, { claro: 1, blend: 'add', alpha: 0.6 }); sombra(q.x, q.y, 0.12, 0.4); } const k = q.tipo === 'letraZ' ? Math.min(1, 0.35 + q.t * 0.03) * (1 + Math.sin(q.t * 0.2) * 0.08) : (q.tipo === 'expresso' ? 0.75 : 1) * (q.meu ? U.clamp(prof(q.x, q.y) / 1.7, 0.1, 1) : 1); /* saindo do copo ele nasce pequeno, em vez de tapar a tela */ sprite(b, q.x, q.y, z, b.un * k, { claro: q.meu ? 0 : 1, luz: 40, flip: q.tipo === 'letraZ' && false }); });
    desenhaChefe(L);
    for (const p of partes) D3(p.x, p.y, () => { const k = p.t / p.dur; if (p.b) { const b = p.b[p.loop ? (T >> 2) % p.b.length : Math.min(p.b.length - 1, (k * p.b.length) | 0)], o = { claro: p.claro || p.add ? 1 : 0 }; if (p.add) { o.blend = 'add'; o.alpha = 1 - k; } else if (p.alpha !== undefined) o.alpha = p.alpha; else if (p.plana) o.sx = Math.max(0.2, Math.abs(Math.sin(p.t * 0.12 + p.x * 9))); sprite(b, p.x + (p.cresce ? Math.sin(p.t * 0.1) * 0.03 : 0), p.y, p.z, (p.un || b.un) * (p.cresce ? 0.6 + k * 0.9 : 1) * Math.min(1, prof(p.x, p.y) / (p.loop ? 1.7 : 0.8)), o); return; } const q = projeta(p.x, p.y, p.z); if (!q || !q.vis || q.y < 0 || q.y >= VH) return; if (q.d < 0.45) return; const s = U.clamp(Math.round(q.s * p.s * (1 - k * 0.6)), 1, 6); g.rect(q.x - s / 2, q.y - s / 2, s, Math.min(s, VH - q.y + s / 2), p.c); });
    L.sort((a, b) => b[0] - a[0]); for (const l of L) l[1]();
    // falas que sobem sobre as cabeças
    for (const l of letras) { const q = projeta(l.x, l.y, l.z + Math.min(0.12, l.t * 0.004)); if (!q || !q.vis || q.d > 11) continue; const w = KA.font.width(l.s) / 2, y = Math.max(S.luta ? 58 : 40, Math.round(q.y - 8)), x = U.clamp(Math.round(q.x), w + 4, W - w - 4); if (l.t > l.dur - 14 && l.t & 1) continue; const n = Math.min(l.s.length, 1 + (l.t >> 1)); g.text(l.s, x - w, y, l.c, { outline: true, max: n }); }
  }

  /* ---------- mãos ---------- */
  const escuros = new WeakMap(), noEscuro = (b, k) => { if (!k) return b; let L = escuros.get(b); if (!L) escuros.set(b, L = []); return L[k] || (L[k] = b.tint('#140e30', k * 0.17)); };
  function desenhaMaos(g) {
    if (P.morto > 40 || S.cracha) { if (S.cracha) { const b = A5('cracha'), k = U.ease.outBack(Math.min(1, S.cracha / 20)); g.clip(0, 0, W, VH); g.sprEx(b, 292, 106 + (1 - k) * 90, { s: k * 1.3, rot: Math.sin(T * 0.05) * 0.06 }); g.clip(); } return; }
    const lz = M.lm[((((P.y * 8) | 0) & 255) << 8) | (((P.x * 8) | 0) & 255)], ne = lz > 120 ? 0 : lz > 88 ? 1 : lz > 60 ? 2 : 3, bx = sin(P.passo) * 6 * (P.balanco || 0), by = Math.abs(cos(P.passo)) * 5 * (P.balanco || 0) + sin(T * 0.045) * 1.4, vira = -P.va * 170, D = P.dur, t = P.desde;
    if (P.troca === 8 || P.vis === undefined || (P.troca === 0 && P.vis !== P.arma)) P.vis = P.arma; const tr = P.troca ? (1 - Math.abs(P.troca - 8) / 8) * 92 : 0, mo = P.morto ? P.morto * 3 : 0;
    // garrafa: poses 0 (de pé) a 4 (servindo) e 5 (de pé, sem tampa). serve = 0..1 enquanto o café cai no copinho
    let cx = 168, cy = 158, gx = 306, gy = 196, tilt = 0, copo = 0, serve = -1, bica = 0, some = false, vazio = P.vis === 'cafe' && P.cafe <= 0; const suave = q => { q = U.clamp01(q); return q * q * (3 - 2 * q); };
    if (P.enche > 0) { const k = suave(Math.min(P.enche / 8, (P.enche0 - P.enche + 1) / 9)); cy += 84 * k; gx -= 104 * k; gy += 2 * k + sin(T * 0.5) * 1.2; tilt = k > 0.5 ? 5 : 0; bica = k; }
    else if (t < D) {
      const k = t / D; if (P.vis === 'expresso') { copo = t < 4 ? 1 : 0; cy -= t < 4 ? 14 - t * 2 : (D - t) * 1.6; cx += 6; }
      else if (k < 0.28) { const q = k / 0.28; copo = 1; cy -= sin(q * PI) * 20 - 2; cx += 12 * sin(q * PI * 0.8); }
      else if (P.vis === 'cafe') { const q = suave((k - 0.26) / 0.2) - suave((k - 0.8) / 0.2); cx += 22 * q; cy += 44 * q; gx -= 22 * q; gy -= 14 * q; tilt = Math.round(q * 4); vazio = k < 0.76 || P.cafe <= 0; if (P.cafe > 0 && k > 0.44 && k < 0.8) serve = (k - 0.44) / 0.32; }
      else { const q = (k - 0.28) / 0.72; copo = q < 0.5 ? 1 : 0; cy += sin(q * PI) * 104; gy += sin(q * PI) * 10; } // cappuccino: a mão desce e volta com outro canecão
    }
    P.abaixa = U.lerp(P.abaixa || 0, P.vis === 'expresso' && t < 14 ? 26 : 0, 0.2); gy += P.abaixa;
    const gole = P.parado > 480 ? (P.parado - 480) % 700 : 999; if (gole < 84 && P.vis === 'cafe' && P.cafe > 0 && t >= D) { const k = sin((gole / 84) * PI); cx += 20 * k; cy -= 58 * k; some = true; }
    if (P.vazio) { gx += sin(T * 1.9) * 5; gy -= 10 + cos(T * 1.9) * 4; vazio = true; }
    if (P.dirT > 0) { const k = sin(P.dirT * 0.7) * P.dirT * 0.14; cx += k; cy += Math.abs(k) * 1.4; gx += k * 1.3; gy += Math.abs(k); } // levou uma: as mãos sacodem
    if (G.screamT > 0) { const k = suave(G.screamT / 14); cy -= 22 * k; gy -= 26 * k; cx += sin(T * 2.3) * 2.4 * k; gx -= sin(T * 2.1) * 2.4 * k; }
    g.clip(0, 0, W, VH); const Bg = A5('garrafa')[tilt], Bc = vazio && P.vis === 'cafe' && !copo ? A5('copoVazio') : A5('copo:' + P.vis)[copo], yg = Math.round(gy + by + tr * 0.3 + mo), yc = Math.round(cy + by * 1.2 + tr + mo), xg = Math.round(gx + bx * 0.6 + vira), xc = Math.round(cx - bx + vira * 0.8);
    if (bica > 0) { const y = Math.round(-14 + 74 * bica), h = yg - 92 - y; g.rect(xg - 8, 0, 16, y - 8, '#141a2a'); g.rect(xg - 7, 0, 14, y - 9, '#7c8ea8'); g.rect(xg - 6, 0, 4, y - 9, '#e2ecf8'); g.rect(xg - 11, y - 9, 22, 10, '#141a2a'); g.rect(xg - 10, y - 8, 20, 8, '#4e5e7a'); g.rect(xg - 9, y - 8, 18, 3, '#b0c0d4'); if (bica > 0.9 && h > 0) cafeCai(g, xg, y, xg, yg - 90, 5); }
    g.spr(noEscuro(Bg, ne), xg, yg); g.spr(noEscuro(Bc, ne), xc, yc);
    if (serve >= 0) { const q = Math.min(1, serve * 1.15); g.oval(xc + 1, yc - 40, 5 + 10 * q, 2 + 2.6 * q, '#4a2010'); g.oval(xc + 1, yc - 40 + 0.6, 3 + 8 * q, 1 + 1.6 * q, '#8a4a20'); cafeCai(g, xg - 87, yg - 55, xc + 1, yc - 40, 4); }
    else if (!vazio && !copo && !some && tr < 1 && P.vis !== 'cappuccino' && P.enche <= 0) g.sprEx(A5('vapor')[(T >> 3) & 3], xc + 1, yc - (P.vis === 'expresso' ? 34 : 42), { alpha: 0.34 });
    if (t < 8) { const J = A5(P.vis === 'cappuccino' ? 'jatoEsp' : 'jato')[t >> 1]; g.spr(J, Math.round(cx + 18 + vira * 0.5), Math.round(cy - 26 - t * 2)); } g.clip();
  }
  // fio de café caindo de (x0, y0) até (x1, y1): sai de lado e cai, com brilho e gotinhas
  function cafeCai(g, x0, y0, x1, y1, w) {
    const h = y1 - y0; for (let y = 0; y < h; y++) { const q = y / h, x = Math.round(x0 + (x1 - x0) * Math.sqrt(q) + sin(y * 0.5 - T * 0.9) * 0.6), l = Math.max(2, Math.round(w * (1 - q * 0.35))); g.rect(x - (l >> 1), y0 + y, l, 1, '#3a180c'); g.rect(x - (l >> 1) + 1, y0 + y, Math.max(1, l - 2), 1, (y - T * 3) & 7 ? '#94501f' : '#eab264'); }
    for (let i = 0; i < 4; i++) { const k = ((T * 0.11 + i * 0.27) % 1), a = i * 1.9 + 0.6; g.rect(Math.round(x1 + cos(a) * k * 11), Math.round(y1 - sin(k * PI) * 9), k < 0.6 ? 2 : 1, k < 0.6 ? 2 : 1, i & 1 ? '#b46c2c' : '#74381a'); }
  }

  /* ---------- painel ---------- */
  const COR = {}; const cc = c => COR[c] || (COR[c] = C.of(c));
  function pintaMapa() {
    const b = M.mini || (M.mini = new KA.Bmp(N * 2, N * 2)); b.fill(0); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = y * N + x; if (!M.visto[q]) continue; const d = M.cel[q], t = d ? dT[d] : 0, l = (M.A.m[y] || '')[x]; let c = '#2c4a86'; if (t === PAREDE || t === ESPELHO) c = l === 'C' ? '#ff5a40' : l === 'J' ? '#b8e4ff' : l === 'Q' ? '#ffd040' : '#8ab0f0'; else if (t === PORTA) c = l === 'A' ? '#40a0ff' : l === 'Y' ? '#ffc020' : l === 'E' ? '#60f090' : l === 'S' && dAb[d] < 0.5 ? '#8ab0f0' : l === 'T' && dAb[d] < 0.5 ? '#8ab0f0' : dAb[d] > 0.5 ? '#3a5ca0' : '#c07838'; else if (t === CAIXA) c = '#5a78b8'; b.rect(x * 2, y * 2, 2, 2, cc(c)); } M.sujo = false;
  }
  function numero(g, n, x, y) { const L = A5('digitos'), s = String(Math.max(0, n)); for (const c of s) { const b = L[+c]; g.spr(b, x + b.ox, y + b.oy); x += b.w - 1; } return x; }
  function painel(g) {
    g.spr(A5('barra'), 0, VH); const y = VH; if (S.caf !== municao()) { S.cafT = S.caf === undefined ? 0 : 8; S.caf = municao(); } if (S.cafT > 0) S.cafT--;
    // munição: ícone, número grande e a reserva de café em grãos
    const pouco = P.arma === 'cafe' && P.cafe <= 4 && (T >> 3) & 1, ico = A5(P.arma === 'expresso' ? 'icoExp' : P.arma === 'cappuccino' ? 'icoCap' : 'icoCafe'); g.clip(6, y + 6, 73, 28); g.spr(ico, 8 + ((14 - ico.w) >> 1), y + 6 + ((17 - ico.h) >> 1)); numero(g, municao(), 26, y + 6 - (S.cafT >> 2)); g.clip();
    for (let q = 0; q < 12; q++) { const x = 55 + (q % 4) * 6, v = y + 7 + ((q / 4) | 0) * 5, on = P.cafe >= q * 2 + 2 ? 2 : P.cafe === q * 2 + 1 ? 1 : 0; g.rect(x, v, 5, 4, on ? (pouco ? '#8a2018' : '#5a2814') : '#221a30'); if (on) { g.rect(x, v, on === 2 ? 5 : 3, 3, pouco ? '#ff5040' : '#a8642c'); g.rect(x + 1, v, on === 2 ? 2 : 1, 1, pouco ? '#ffc0b0' : '#f0c078'); } }
    if (temOutra().length && (T >> 6) % 3 === 2) g.text(I.label('b') + ': TROCAR', 42, y + 24, '#ffb060', { align: 'center' }); else g.text({ cafe: 'CAFÉ COADO', expresso: 'EXPRESSO', cappuccino: 'CAPPUCCINO' }[P.arma], 42, y + 24, pouco ? '#ff8070' : '#ffe49a', { align: 'center' });
    // objetivo
    const o = objetivo(), nv = o[0] + o[1] + o[2]; if (S.obj !== nv) { S.obj = nv; S.objT = 90; } if (S.objT > 0) S.objT--; const pisc = S.objT > 0 && (T >> 3) & 1; g.text(o[0], 123, y + (o[2] ? 6 : 10), '#ffc83c', { align: 'center' }); g.text(o[1], 123, y + (o[2] ? 16 : 20), pisc ? '#ffe49a' : '#ffffff', { align: 'center' }); if (o[2]) g.text(o[2], 123, y + 25, pisc ? '#ffe49a' : '#ffffff', { align: 'center' });
    // rosto do Kinhu
    let r; const baixo = G.hp <= Math.max(1, G.maxHp * 0.34); if (P.morto) r = 'sono'; else if (P.rosto) r = P.rosto[0]; else if (P.sono > 0) r = 'sono'; else if (P.desde < 26) r = 'raiva'; else { const q = (T >> 5) % 9; r = (baixo ? 'c' : 'n') + (q === 3 || q === 4 ? 1 : q === 6 || q === 7 ? 2 : 0); } const treme = r === 'dor' || r === 'grito' ? (T & 2) - 1 : 0; g.clip(171, y + 6, 43, 28); if (baixo && !P.morto) g.rect(171, y + 6, 43, 28, '#a02030', 0.4 + 0.25 * Math.sin(T * 0.14)); else if (P.morto) g.rect(171, y + 6, 43, 28, '#1a1440', 0.6); g.spr(A5('rosto:' + r), 192 + treme, y + 20); g.clip();
    // cartões e acordados
    const car = (tem, n, x) => { const b = A5(n); if (tem) g.spr(b, x, y + 7); else g.sprEx(b, x, y + 7, { mono: '#2a2650' }); }; car(P.cA, 'icoAzul', 226); car(P.cY, 'icoAmar', 240); g.spr(KA.icon(G.hasSticker(M.A.fig || 0) && S.n < 4 ? 'fig' : 'figOff'), 256, y + 9); g.text('ACORDOU', 226, y + 25, '#9c98d0'); g.text(String(S.acord), 281, y + 25, '#ffe49a', { align: 'right' });
    mapaDoAndar(g, o);
  }
  function mapaDoAndar(g, o) {
    const x0 = 289, y0 = VH + 6, w = 89, h = 28; if (!S.jr) { g.text('SEM MAPA', x0 + w / 2, y0 + 10, '#5a78b8', { align: 'center' }); return; } if (M.sujo && T % 4 === 0 || !M.mini) pintaMapa(); const cx = x0 + (w >> 1), cy = y0 + (h >> 1), px = Math.round(P.x * 2), py = Math.round(P.y * 2); g.clip(x0, y0, w, h); g.spr(M.mini, cx - px, cy - py);
    const pt = (x, y, c, s = 2) => g.rect(cx - px + Math.round(x * 2) - (s >> 1), cy - py + Math.round(y * 2) - (s >> 1), s, s, c); for (const e of gente) if (!e.ok && e.viu !== undefined && e.d < 14 && !e.K.mesa) pt(e.x, e.y, e.st === 'dorme' ? '#5a9a50' : '#70ff60'); for (const c of S.carneiros) pt(c.x, c.y, '#ffffff'); if (S.chefe) pt(S.chefe.x, S.chefe.y, '#e080ff', 4); if (S.cald) pt(S.cald.x, S.cald.y, S.cald.pronto ? '#60f080' : '#c04030', 3); if (S.slide) g.rect(cx - px + 12, cy - py + Math.round(S.slide.y * 2), 40, 1, '#80c0ff');
    if (o && (T >> 3) & 1 && S.n < 4) { const ox = U.clamp(cx - px + Math.round(o[3] * 2), x0 + 2, x0 + w - 3), oy = U.clamp(cy - py + Math.round(o[4] * 2), y0 + 2, y0 + h - 3); g.rect(ox - 2, oy - 1, 5, 3, '#ffe040'); g.rect(ox - 1, oy - 2, 3, 5, '#ffe040'); }
    const ca = cos(P.a), sa = sin(P.a), T3 = [[cx + ca * 4, cy + sa * 4], [cx - ca * 2 - sa * 2.4, cy - sa * 2 + ca * 2.4], [cx - ca * 2 + sa * 2.4, cy - sa * 2 - ca * 2.4]]; g.poly(T3, '#ff8130'); g.rect(cx, cy, 1, 1, '#ffffff'); g.clip();
  }
  // pálpebras fechando (k de 0 a 1)
  function palpebras(g, k) { if (k <= 0) return; const c = C.of('#160c18'), h = VH / 2 + 26; for (let x = 0; x < W; x++) { const q = (x - W / 2) / (W / 2), e = 1 - q * q * 0.28, a = Math.min(VH, Math.max(0, h * k * 1.16 - 26 * e * (k < 1 ? 1 : 0.2))), b = Math.max(0, VH - Math.max(0, h * k * 1.02 - 22 * e * (k < 1 ? 1 : 0.2))); for (let y = 0, d = x; y < a; y++, d += W) fb[d] = c; for (let y = Math.ceil(b), d = y * W + x; y < VH; y++, d += W) fb[d] = c; } }
  function telas(g) {
    // sono: a vista ondula e as pálpebras pesam
    if (P.sono > 0 && !P.morto) { const k = Math.min(1, P.sono / 40); g.wave(3 * k, 0.09, T * 0.13, 0, VH); palpebras(g, 0.24 * k * (0.7 + 0.3 * Math.sin(T * 0.11))); }
    if (S.mosaico > 1) g.mosaic(Math.round(S.mosaico)); if (G.hp <= 1 && !P.morto && !S.fim) { const k = 0.2 + 0.12 * Math.sin(T * 0.12); for (let i = 0; i < 12; i++) { g.rect(0, i * 2 + 0, W, 2, '#c01830', k * (1 - i / 12)); g.rect(0, VH - 2 - i * 2, W, 2, '#c01830', k * (1 - i / 12)); } }
    // de onde veio a pancada
    if (P.dirT > 0) { const k = P.dirT / 34, a = P.dir, X = 192 + sin(a) * 76, Y = 90 - cos(a) * 62; const dx = sin(a), dy = -cos(a); g.poly([[X + dx * 14, Y + dy * 14], [X - dy * 17, Y + dx * 17], [X - dx * 4, Y - dy * 4], [X + dy * 17, Y - dx * 17]], '#ff3a40', { alpha: k }); }
    // perigo fora da vista
    for (const e of gente) if (!e.ok && (e.st === 'arma' || e.st === 'mira' || e.st === 'cadMira' || e.st === 'cadVai') && e.d < 9 && e.vis) { const a = U.angDiff(P.a, Math.atan2(e.y - P.y, e.x - P.x)); if (Math.abs(a) < 0.58) continue; const s = a > 0 ? 1 : -1, x = s > 0 ? W - 14 : 14, p = ((T >> 2) & 3); g.poly([[x + s * (6 + p), 96], [x - s * 6 + s * p, 84], [x - s * 6 + s * p, 108]], '#20101c'); g.poly([[x + s * (4 + p), 96], [x - s * 5 + s * p, 87], [x - s * 5 + s * p, 105]], (T >> 2) & 1 ? '#ffd040' : '#ff5a40'); g.text('!', x - s * 14, 92, '#ffd040', { align: 'center', outline: true }); }
    if (S.palp > 0) palpebras(g, S.palp); if (P.morto) { palpebras(g, U.clamp01((P.morto - 26) / 70)); if (P.morto > 78) g.text('SÓ CINCO MINUTINHOS...', W / 2, 84, '#c8b0ff', { align: 'center', max: (P.morto - 78) >> 1 }); } if (S.apaga > 0) { const c = C.of('#08060e'), k = (S.apaga * 256) | 0; for (let i = 0; i < VH * W; i++) fb[i] = mixPx(fb[i], c, k); }
  }
  function avisos(g) {
    KA.ui.barraQ = KA.ui.q; // avisos do jogo sobem: o rodapé aqui é o painel
    const m = P.mira; if (!P.morto && !S.trava && !S.viagem && S.n) g.spr(A5('mira')[m ? 1 : 0], W / 2, 90); desenhaBussola(g);
    if (S.luta && !S.trava && !P.morto) { const c = S.chefe, a = U.angDiff(P.a, Math.atan2(c.y - P.y, c.x - P.x)); if (Math.abs(a) > 0.6) { const s = a > 0 ? 1 : -1, x = s > 0 ? W - 14 : 14, p = (T >> 3) & 3; g.poly([[x + s * (8 + p), 74], [x - s * 6 + s * p, 60], [x - s * 6 + s * p, 88]], '#20101c'); g.poly([[x + s * (5 + p), 74], [x - s * 4 + s * p, 64], [x - s * 4 + s * p, 84]], '#c890ff'); g.text('CHEFE', s > 0 ? W - 26 : 26, 71, '#e8d0ff', { align: s > 0 ? 'right' : 'left', outline: true }); } } // o Coordenador saiu da vista
    if (S.aviso) { const a = S.aviso; if (++a.t > a.dur) S.aviso = null; else { const k = a.t < 10 ? U.ease.outBack(a.t / 10) : a.t > a.dur - 8 ? (a.dur - a.t) / 8 : 1; if (k > 0.2) g.text(a.s, W / 2, Math.round((KA.ui.radios[0] && KA.ui.radios[0].yy < 90 && !S.luta ? KA.ui.radios[0].yy + KA.ui.radios[0].h + 8 : S.luta ? 118 : 62) - (1 - k) * 10), a.c, { align: 'center', outline: true }); } }
    const rb = KA.ui.radios[0]; if (S.dica && !(rb && rb.yy > 90)) { const d = S.dica; d.t++; /* com o rádio embaixo (na luta), a dica espera a vez */ if (d.ate && d.ate()) { S.dica = null; } else { let w = 12; for (const [k, s] of d.L) w += KA.font.width(k) + 8 + 5 + KA.font.width(s) + 12; const y = 152 + Math.round((1 - Math.min(1, d.t / 10)) * 30); let x = Math.round((W - w) / 2); g.clip(0, 0, W, VH); KA.ui.box(g, x, y, w, 22, 'escuro'); x += 10; for (const [k, s] of d.L) { x += KA.ui.key(g, k, x, y + 4, (T >> 4) & 1) + 5; g.text(s, x, y + 7, '#ffffff'); x += KA.font.width(s) + 12; } g.clip(); } }
    else if (S.perto) { const w = KA.font.width(S.perto.k) + 8 + KA.font.width(S.perto.s) + 24, x = Math.round((W - w) / 2); KA.ui.box(g, x, 112, w, 22, 'escuro'); const q = KA.ui.key(g, S.perto.k, x + 9, 116, (T >> 4) & 1); g.text(S.perto.s, x + 14 + q, 119, '#ffffff'); }
    if (S.sobe) { const n = S.n + 2, y = 44, k = (T >> 3) % 3; g.rect(166, y, 52, 22, '#120c1c'); g.rect(168, y + 2, 48, 18, '#3a0c14'); g.text(n + 'º', 178, y + 7, '#ff6a50', { outline: false }); for (let i = 0; i < 3; i++) if ((k + i) % 3 < 2) g.poly([[203 - 5, y + 16 - i * 5], [203, y + 11 - i * 5], [203 + 5, y + 16 - i * 5]], '#ff6a50'); }
    if (S.chefe && S.luta && (!S.chefe.fim || S.chefe.an === 'apanha')) { g.origin(0, -160); KA.ui.bossBar(g, { name: 'COORDENADOR SONÂMBULO', hp: S.chefe.hp, max: S.chefe.max }); g.origin(0, 0); }
  }

  /* =========================================================
     9. ROBÔ: joga com os mesmos botões de uma pessoa
     ========================================================= */
  const RB = { t: 0, cal: 0, lag: 0, hist: [], pa: 0, fim: 0, px: 0, py: 0, preso: 0, lx: 0, ly: 0, foge: 0, lado: 1, it: null, itT: 0, seg: false, tSeg: 0, nao: new Set() };
  const passaB = c => { const n = M.nav[c]; if (n === 1) return true; if (n !== 2) return false; const d = M.cel[c]; if (dAb[d] > 0.7) return true; for (const p of M.portas) if (p.id === d) return p.c === 'D' ? !(p.tr === 'junior' && !S.jr) : p.c === 'A' ? P.cA : p.c === 'Y' ? P.cY && S.luz : p.c === 'E' ? !!(M.A.sai && portasDe(M.A.sai).includes(p)) : p.c === 'U' || (p.c === 'S' && RB.seg); return false; };
  // o robô mede o próprio atraso e prevê onde vai estar quando o botão fizer efeito
  function preve() { let va = P.va, a = P.a; const g = { x: P.x, y: P.y }, L = RB.lag ? RB.hist.slice(-RB.lag) : []; for (const [c, r, f, l] of L) { va = U.approach(va, c * (r ? 0.047 : 0.041), c ? 0.0055 : 0.012); a += va; const v = r ? 0.08 : 0.052, ca = cos(a), sa = sin(a); if (f || l) anda(g, (ca * f - sa * l) * v * (f && l ? 0.72 : 1), (sa * f + ca * l) * v * (f && l ? 0.72 : 1), 0.22); } RB.pa = a; while (Math.abs(va) > 0.0005) { va = U.approach(va, 0, 0.012); a += va; } RB.fim = a; RB.px = g.x; RB.py = g.y; }
  function anota(v) { RB.hist.push([(v.tr ? 1 : 0) - (v.tl ? 1 : 0), v.b && !v.down ? 1 : 0, (v.up ? 1 : 0) - (v.down ? 1 : 0), (v.r ? 1 : 0) - (v.l ? 1 : 0)]); if (RB.hist.length > 40) RB.hist.shift(); return v; }
  function robo() { RB.t++; if (RB.cal < 30 && !P.morto && !S.trava) { RB.cal++; if (RB.cal === 1) return anota({ tr: true }); if (P.va > 0) { RB.lag = Math.max(0, RB.cal - 2); RB.cal = 99; } else return anota({}); } preve(); return anota(pensa()); }
  // traduz "quero ir para lá" em botões, sem precisar olhar para onde anda
  function rumo(v, mx, my) { const ca = cos(RB.pa), sa = sin(RB.pa), f = mx * ca + my * sa, r = -mx * sa + my * ca, n = hyp(mx, my) || 1; if (f / n > 0.38) v.up = true; else if (f / n < -0.38) v.down = true; if (r / n > 0.38) v.r = true; else if (r / n < -0.38) v.l = true; }
  function vira(v, a, tol = 0.05) { const d = U.angDiff(RB.fim, a); if (d > tol) v.tr = true; else if (d < -tol) v.tl = true; return Math.abs(U.angDiff(RB.pa, a)); }
  function vaiAte(v, x, y, olhar = true) { if (RB.t % 12 === 0 || RB.gx !== (x | 0) || RB.gy !== (y | 0) || RB.sn !== S.n) { campo(campoB, x, y, passaB); RB.gx = x | 0; RB.gy = y | 0; RB.sn = S.n; } const c = desce(campoB, (RB.py | 0) * N + (RB.px | 0)); let tx = x, ty = y; if (c >= 0) { tx = (c & 31) + 0.5; ty = (c >> 5) + 0.5; const c2 = desce(campoB, c); if (c2 >= 0) { const ex = (c2 & 31) + 0.5, ey = (c2 >> 5) + 0.5; if (reto(RB.px, RB.py, ex, ey, 0.24)) { tx = ex; ty = ey; } } } const a = Math.atan2(ty - RB.py, tx - RB.px); if (olhar) { const q = vira(v, a, 0.06); if (q < 0.7) rumo(v, tx - RB.px, ty - RB.py); } else rumo(v, tx - RB.px, ty - RB.py); return c >= 0 || hyp(tx - RB.px, ty - RB.py) < 1.5; }
  function pensa() {
    const v = {}; if (P.morto || S.trava) return v; if (S.viagem) return v; if (S.n === 4) return roboChefe(v);
    // desvio de projétil e de cadeira embalada
    let ex = 0, ey = 0; for (const q of tiros) if (!q.meu) { const dx = P.x - q.x, dy = P.y - q.y, s = hyp(q.vx, q.vy) || 1, k = (dx * q.vx + dy * q.vy) / s, l = (dx * -q.vy + dy * q.vx) / s; if (k > 0 && k < 3.4 && Math.abs(l) < 0.6) { const g = l >= 0 ? 1 : -1; ex += (-q.vy / s) * g; ey += (q.vx / s) * g; } }
    for (const e of gente) if (!e.ok && (e.st === 'cadVai' || (e.st === 'cadMira' && e.dur - e.t < 26)) && e.d < 7) { const a = e.st === 'cadVai' ? e.dir : Math.atan2(P.y - e.y, P.x - e.x), l = (P.x - e.x) * -sin(a) + (P.y - e.y) * cos(a), g = l >= 0 ? 1 : -1; if (Math.abs(l) < 0.95) { ex += -sin(a) * g; ey += cos(a) * g; } }
    let alvo = null, bd = 99; for (const e of gente) { if (e.ok || !e.vis || (e.c === 'v' && e.st === 'dorme') || (e.K.mesa && (P.cafe < 14 || e.d > 4)) || (e.c === 'z' && e.st === 'dorme' && !S.alerta && e.d > 5) || (e.c === 'h' && e.st === 'dorme' && e.d > 8)) continue; let k = e.d; if (e.st === 'arma' || e.st === 'mira' || e.st === 'cadMira' || e.st === 'cadVai' || e.st === 'bote') k -= 2.4; if (e.d < 7.8 && k < bd && visada(P.x, P.y, e.x, e.y, 0.42)) { bd = k; alvo = e; } }
    const mun = municao(); if (alvo && (mun > 0 || P.arma !== 'cafe')) {
      const q = vira(v, Math.atan2(alvo.y - P.y, alvo.x - P.x), 0.04); if (q < Math.max(0.1, Math.atan(0.3 / alvo.d)) && P.mira) v.a = P.arma === 'expresso' ? true : RB.t % 4 < 2; if (ex || ey) rumo(v, ex, ey); else if ((alvo.st === 'arma' || alvo.st === 'bote' || alvo.d < 1.5) && !alvo.K.mesa) rumo(v, P.x - alvo.x, P.y - alvo.y); else if (alvo.d > 4.4 || alvo.c === '&') { if (alvo.K.longe || alvo.c === '&') rumo(v, -(alvo.y - P.y) * RB.lado, (alvo.x - P.x) * RB.lado); if (RB.t % 80 === 0) RB.lado = -RB.lado; }
      if (hyp(P.x - RB.lx, P.y - RB.ly) < 0.01 && (ex || ey) && RB.t % 30 === 0) RB.lado = -RB.lado; RB.lx = P.x; RB.ly = P.y; RB.preso = 0; if (G.stress >= 100 && gente.filter(e => !e.ok && e.vis && e.d < 6).length > 1) v.c = RB.t % 4 < 2; return v;
    }
    if (ex || ey) { rumo(v, ex, ey); return v; }
    // para onde ir: café acabando, coisas boas por perto ou o objetivo
    let o = objetivo(), gx = o[3], gy = o[4]; if (RB.segN !== S.n) { RB.segN = S.n; RB.tSeg = 0; } const fig = itens.find(i => i.tipo === 'figura'); RB.seg = !!fig && S.jr && S.luz && RB.tSeg < 2400; if (RB.seg) { RB.tSeg++; gx = fig.x; gy = fig.y; } 
    if (P.cafe < 8 && M.cafs.length && S.jr) { let m = 1e9; campo(campoB, P.x, P.y, passaB); RB.gx = -1; for (const f of M.cafs) { const c = ((f.y + f.ny * 0.5) | 0) * N + ((f.x + f.nx * 0.5) | 0), d = campoB[c]; if (d >= 0 && d < m && d < 16) { m = d; gx = f.x + f.nx * 0.5; gy = f.y + f.ny * 0.5; } } for (const i of itens) if (i.tipo === 'garrafao') { const d = campoB[(i.y | 0) * N + (i.x | 0)]; if (d >= 0 && d < m) { m = d; gx = i.x; gy = i.y; } } }
    // coisa boa por perto: escolhe uma e vai até pegar (ou desiste)
    if (RB.it && (RB.it.fim || !itens.includes(RB.it) || RB.t > RB.itT)) { if (!RB.it.fim && itens.includes(RB.it)) RB.nao.add(RB.it); RB.it = null; } if (!RB.it && RB.t % 15 === 0) { campo(campoB, P.x, P.y, passaB); RB.gx = -1; let m = 7; for (const i of itens) { if (i.voa || i.tipo === 'cartao' || RB.nao.has(i) || (i.tipo === 'pao' && G.hp >= G.maxHp) || (S.n === 2 && S.vigia !== 'bravo' && i.x > 19 && i.y > 17.5)) continue; const d = campoB[(i.y | 0) * N + (i.x | 0)]; if (d >= 0 && d < m) { m = d; RB.it = i; RB.itT = RB.t + 280; } } }
    const it = RB.it; if (it && (P.cafe >= 8 || it.tipo === 'garrafao')) { gx = it.x; gy = it.y; } if (S.ponto && !S.ponto.ok && hyp(S.ponto.x - P.x, S.ponto.y - P.y) < 5 && reto(P.x, P.y, S.ponto.x, S.ponto.y, 0.2)) { gx = S.ponto.x; gy = S.ponto.y; }
    if (M.q && !(S.n === 2 ? S.luz : S.al) && hyp(P.x - M.q.x, P.y - M.q.y) < 1.1 && !(P.cafe < 8 && (gx !== o[3] || gy !== o[4]))) { vira(v, Math.atan2(-M.q.ny, -M.q.nx), 0.1); v.b = RB.t % 8 < 2; return v; }
    vaiAte(v, gx, gy); const calmo = S.n === 2 && P.x > 18 && P.y > 17; if (v.up && !calmo && !it && RB.t % 200 > 60) v.b = true; if (RB.t % 40 === 20) for (const p of M.portas) if (!p.alvo && hyp(p.x + 0.5 - P.x, p.y + 0.5 - P.y) < 1.4) v.b = true; if (calmo) v.b = false;
    if (hyp(P.x - RB.lx, P.y - RB.ly) < 0.004 && (v.up || v.l || v.r || v.down)) RB.preso++; else RB.preso = Math.max(0, RB.preso - 2); RB.lx = P.x; RB.ly = P.y; if (RB.preso > 40) { RB.foge = 26; RB.preso = 0; RB.lado = -RB.lado; } if (RB.foge > 0) { RB.foge--; delete v.up; v.down = RB.foge > 14; v[RB.lado > 0 ? 'r' : 'l'] = true; delete v[RB.lado > 0 ? 'l' : 'r']; }
    return v;
  }
  function roboChefe(v) {
    const c = S.chefe; if (!c || c.fim || !S.luta) return v; let mx = 0, my = 0, urg = false; const vai2 = (x, y, k) => { mx += x * k; my += y * k; };
    for (const q of tiros) if (!q.meu) { const dx = P.x - q.x, dy = P.y - q.y, s = hyp(q.vx, q.vy) || 1, k = (dx * q.vx + dy * q.vy) / s, l = (dx * -q.vy + dy * q.vx) / s; if (k > -0.2 && k < 3 && Math.abs(l) < 0.85) { const g = l >= 0 ? 1 : -1; vai2((-q.vy / s) * g, (q.vx / s) * g, 2.4 / Math.max(0.6, k)); urg = true; } }
    const L = new Set(S.cercas.map(q => q.y)); for (const y of L) if (Math.abs(P.y - y) < 1.05) { let s = P.y >= y ? 1 : -1; if ((s > 0 && y > 18) || (L.has(y + 3 * s) && Math.abs(P.y - y) < 0.4)) s = -s; vai2(0, s, 3); urg = true; }
    if (S.slide && S.slide.y < P.y + 0.3) { const m = S.slide.gx + S.slide.w / 2; if (Math.abs(P.x - m) > 0.45) { vai2(Math.sign(m - P.x), 0, 4); urg = true; if (P.y < 11 && S.slide.y < P.y - 0.4) vai2(0, 1, 1.5); } }
    const sem = P.arma === 'cafe' && P.cafe < 5; if (sem && S.cald.pronto && !(urg && S.slide)) { const dx = S.cald.x - P.x, dy = S.cald.y + 0.75 - P.y, d = hyp(dx, dy) || 1; vai2(dx / d, dy / d, 1.6); }
    else if (!urg) { const it = itens.filter(i => !i.voa && !(i.tipo === 'pao' && G.hp >= G.maxHp)).sort((a, b) => hyp(a.x - P.x, a.y - P.y) - hyp(b.x - P.x, b.y - P.y))[0]; if (it && hyp(it.x - P.x, it.y - P.y) < 9) { const d = hyp(it.x - P.x, it.y - P.y) || 1; vai2((it.x - P.x) / d, (it.y - P.y) / d, 1); } else { const d = hyp(c.x - P.x, c.y - P.y); if (d < 4) vai2(P.x - c.x, P.y - c.y, 1 / d); else if (d > 7.5) vai2(c.x - P.x, c.y - P.y, 1 / d); } }
    if (P.x < 7) mx += 1; if (P.x > 25) mx -= 1; if (P.y > 19.3) my -= 1; if (hyp(P.x - CX, P.y - CY) < 0.9 && !sem) { mx += (P.x - CX) * 2; my += (P.y - CY) * 2; } if (Math.abs(mx) + Math.abs(my) > 0.3) { if (Math.abs(P.vx) + Math.abs(P.vy) < 0.004 && RB.t % 50 < 14) { const q = mx; mx = -my * RB.lado; my = q * RB.lado; } rumo(v, mx, my); if (urg) RB.cor = 16; }
    if (RB.cor > 0) { RB.cor--; v.b = true; } // segura a corrida (soltar logo seria trocar de bebida)
    let alvo = c, bd = 2.6; for (const q of tiros) if (!q.meu && q.fragil) { const d = hyp(q.x - P.x, q.y - P.y); if (d < bd) { bd = d; alvo = q; } } const a = Math.atan2(alvo.y - P.y, alvo.x - P.x), q = vira(v, a, 0.045); if (q < 0.12 && municao() > 0) v.a = P.arma === 'expresso' ? true : RB.t % 4 < 2; if (G.stress >= 100) v.c = RB.t % 4 < 2; return v;
  }

  /* =========================================================
     10. CENA
     ========================================================= */
  KA.scene('fase5', {
    pausable: true,
    preload() { const n = Math.max(1, Math.min(4, (G.cp && G.cp.an) || 1)), L = [...F5.tarefas(n, !!(G.cp && G.cp.jr), texDo(n)), ...letreiros(n), () => KA.ui.big('NÃÃÃO!', { h: 34, th: 0.27, wob: 1, lw: 2, fill: ['#ffffff', '#ffe070', '#ff8130', '#e23040'], ext: ['#7a1420', '#4e0c18'] }), // o grito do motor também fica pronto (mesma receita do game.js)
      ...KA.item.preload()]; for (const [w, e] of [['neide', 'bravo'], ['bia', 'susto'], ['bia', 'normal'], ['junior', 'susto'], ['chefe', 'sono']]) L.push(() => KA.portrait(w, e, 0, 28), () => KA.portrait(w, e, 1, 28)); return L; },
    init(o) {
      const cp = o.cp || null, n = Math.max(1, Math.min(4, (cp && cp.an) || 1)); T = 0; cos_ = []; RB.t = RB.preso = RB.foge = RB.cal = RB.lag = 0; RB.hist = []; RB.gx = -1; RB.it = null; RB.tSeg = 0; RB.nao.clear(); if (!o.retry) guarda = { vales: new Set(), gratos: new Set() }; if (cp && cp.v) for (const q of cp.v) guarda.vales.add(q); G.stats.coinsTotal = conta(c => c === 'o' || c === 'f' || c === 'r' || c === 'x' || c === 'mesa' || c === 'onda' || 'jabedzt$hv&'.includes(c) && c.length === 1);
      for (const f of F5.lote(n)) f(); const resto = n === 1 ? [...F5.lote(6), ...F5.lote(5)] : F5.lote(5); if (n > 1 || (cp && cp.jr)) while (resto.length) resto.shift()(); if (n === 4) resto.push(...F5.lote(7)); montaAndar(n, n !== 2 || !!(cp && cp.luz)); const [x, y, a] = n === 1 ? [M.ini[0], M.ini[1], 0] : n === 2 ? [16, 20.1, -PI / 2] : n === 3 ? [4, 11, PI / 2] : [15.5, 18.7, -PI / 2]; P = novoKinhu(x, y, a); if (cp) { if (cp.x) { P.x = cp.x; P.y = cp.y; P.a = cp.a || 0; } P.cafe = cp.c || 18; P.exp = cp.e || 0; P.cap = cp.p || 0; P.cA = !!cp.A || n > 1; P.cY = !!cp.Y || n > 2; if (bloqueado(P.x, P.y, 0.2)) { P.x = x; P.y = y; P.a = a; } }
      popula(n, cp); S.fundo = resto; if (ENTRA[n]) for (const p of portasDe(ENTRA[n])) { p.ab = p.alvo = 1; dAb[p.id] = 1; } S.andou = 0; if (cp) P.inv = 60;
      if (n === 4) { criaChefe(); S.apaga = 1; S.trava = true; Au.play('tensao'); roteiro(palco(!!o.retry)); } else { Au.play(n === 2 && !S.luz ? 'tensao' : 'fase5'); roteiro(comeco(n, cp)); }
    },
    update() {
      T++; if (S.fundo && S.fundo.length && (S.n < 4 || T % 3 === 0)) adianta(S.fundo, 1); for (const c of cos_.slice()) c.update(); cos_ = cos_.filter(c => !c.done); if (S.chefe && S.olha) P.a = U.lerpAng(P.a, Math.atan2(S.chefe.y - P.y, S.chefe.x - P.x), 0.07); levantaOlhos();
      if (P.morto) { P.morto++; P.vx = P.vy = 0; if (P.morto % 22 === 0 && P.morto < 130) zinhos(P.x + cos(P.a) * 0.9, P.y + sin(P.a) * 0.9, 0.3, { k: 1.4 }); if (P.morto === 40) sfx('snore'); if (P.morto === 128) G.die({ how: 'andar ' + S.n }); vivas(); return; }
      moveKinhu(); S.andou += hyp(P.vx, P.vy); trocaRapida(); portas(); armas(); raspa(); grita(); cafeteiras(); mexeNoQuadro(); relogio(); ambiente(); ensina(); if (T % 10 === 0) bussola(); if (S.voltaCafe > 0 && --S.voltaCafe === 0) troca(P.exp ? 'expresso' : P.cap ? 'cappuccino' : 'cafe'); if (S.n === 2 && !S.shh && S.vigia !== 'bravo' && P.x > 20.1 && P.y > 18.1 && P.x < 28 && S.luz) { S.shh = true; aviso('SHHH... SEM CORRER NEM JOGAR CAFÉ!', '#ffe070', 150); } if (T % 8 === 0 && S.n < 4) campo(campoP, P.x, P.y, passaZ); if (T % 6 === 0) marca();
      for (const e of gente) passo(e); separa(); atualizaTiros(); atualizaItens(); mexeCoisas(); atualizaChefe(); luzes(); vivas();
      const r = M.A.sai; if (r && !S.viagem && !S.trava) { const L = portasDe(r); for (const p of L) if (!p.alvo && hyp(p.x + 0.5 - P.x, p.y + 0.5 - P.y) < 2.3 && visada(P.x, P.y, p.x + 0.5, p.y + 0.5 + (p.y > P.y ? -0.6 : 0.6), 0.5)) abre(p); if (dentro([r[0] + 0.18, r[1] + 0.18, r[2] - 0.18, r[3] - 0.18], P.x, P.y) && L.every(p => p.ab > 0.7)) { S.viagem = true; roteiro(elevador()); } }
    },
    draw(g) {
      cam.x = P.x; cam.y = P.y; cam.a = P.a; const cai = P.morto ? U.ease.inOut(U.clamp01(P.morto / 60)) : 0; cam.olho = 0.52 + Math.sin(P.passo * 2) * 0.011 * (P.balanco || 0) - cai * 0.36; cam.hor = (S.n === 4 ? 103 + Math.round(P.olhos || 0) : 90) + Math.round(cai * 34) - (P.tranco > 3 ? 1 : 0);
      desenhaMundo(g); desenhaMaos(g); telas(g); avisos(g); painel(g); KA.ui.hud(g, { stress: true, figs: true });
    },
    // a íris fecha no rosto do Kinhu, no painel; no fim da fase, no crachá que ele acabou de ganhar
    focus: () => (S && S.cracha ? [292, 106] : [192, VH + 20]),
    bot: robo,
    _t: { // só para os testes automáticos
      fere: d => fereChefe(d, P.x, P.y), estado: () => ({ P, S, M, gente, itens, RB, tiros }), ANDARES, montaAndar, bloqueado, campo, passaB, campoB },
  });
  // partículas e letras seguem vivas até quando Kinhu cochila
  function vivas() { for (const p of partes) { p.t++; p.x += p.vx; p.y += p.vy; p.z += p.vz; p.vz -= p.g; if (p.z < 0.01 && p.g) { p.z = 0.01; p.vx *= 0.5; p.vy *= 0.5; p.vz = 0; } } partes = partes.filter(p => p.t < p.dur); for (const l of letras) l.t++; letras = letras.filter(l => l.t < l.dur); }
})(typeof window !== 'undefined' ? window : globalThis);
