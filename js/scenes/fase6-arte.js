'use strict';
/* =========================================================
   FASE 6 — A REUNIÃO QUE PODIA SER UM E-MAIL (arte)
   1. Renderizador: usa a câmera, a luz e o z-buffer da KA.P3 e
      acrescenta o que o voo precisa: malhas rápidas com luz em
      degraus de xadrez (cara de SuperFX), contorno, polígonos com
      textura, chão/teto em perspectiva que ACEITAM inclinação da
      câmera, céu que gira junto, sombras e raios de luz.
   2. Fábricas de malhas: letras e desenhos em blocos, anéis...
   3. Malhas dos inimigos, dos cenários e do chefe.
   4. Texturas, céus e placas.
   5. Sprites: Kinhu na cadeira voadora, Dona Vera, figurinhas.
   Tudo fica em KA.f6 (a lógica está em fase6.js).
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, P3 = KA.P3, g = KA.gfx, Bmp = KA.Bmp, mat = KA.mat, PAL = KA.PAL, B4 = D.B4;
  const W = KA.W, H = KA.H, zb = P3.zb, fb = g.fb, TAU = U.TAU, NEAR = 1, mixPx = g.mixPx, addPx = g.addPx;
  const F6 = KA.f6 = { M: {}, T: {} };

  /* =========================================================
     1. RENDERIZADOR
     ========================================================= */
  const R = new Float64Array(9), LZ = new Float64Array(3);            // rotação da câmera e luz
  const VX = new Float64Array(6000), VY = new Float64Array(6000), VZ = new Float64Array(6000); // vértices em coordenadas de câmera
  const PX = new Float64Array(48), PY = new Float64Array(48), PZ = new Float64Array(48), PU = new Float64Array(48), PV = new Float64Array(48); // polígono na tela
  const QX = new Float64Array(48), QY = new Float64Array(48), QZ = new Float64Array(48), QU = new Float64Array(48), QV = new Float64Array(48); // polígono na câmera
  const XL = new Float64Array(H), XR = new Float64Array(H);
  let K = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, f: 240, cx: W / 2, cy: H / 2 }, FC = 0, FN = 1e8, FF = 2e8, AMB = 0.36, FADE = 1e8;

  /* começa um quadro. c = câmera da P3; o = { fog: {c, near, far}, light, amb, fade: distância em que as coisas começam a surgir (pontilhado) } */
  F6.begin = (c, o = {}) => {
    const l = o.light || [-0.45, 0.8, -0.5], n = Math.hypot(l[0], l[1], l[2]);
    K = P3.begin(c, { fog: o.fog, light: l, amb: o.amb }); LZ[0] = l[0] / n; LZ[1] = l[1] / n; LZ[2] = l[2] / n; AMB = o.amb === undefined ? 0.36 : o.amb;
    const M = P3.mulM(P3.mulM(P3.rz(-K.roll), P3.rx(K.pitch)), P3.ry(-K.yaw)); for (let i = 0; i < 9; i++) R[i] = M[i];
    if (o.fog) { FC = C.of(o.fog.c) | 0; FN = o.fog.near; FF = o.fog.far; } else { FC = 0; FN = 1e8; FF = 2e8; } FADE = o.fade || FF * 0.86; F6.cam = K; return K;
  };
  F6.fogK = d => (d <= FN ? 0 : d >= FF ? 256 : (((d - FN) / (FF - FN)) * 256) | 0);

  /* preenche o polígono convexo que está em PX, PY, PZ (PZ = 1/z). c0/c1 = xadrez; st = 1..16 (16 = cheio; menos = pontilhado que deixa ver atrás) */
  const setup = n => { // prepara as linhas; devolve [y0, y1] em YA, YB
    let mn = 1e9, mx = -1e9, xa = 1e9, xb = -1e9; for (let i = 0; i < n; i++) { const y = PY[i], x = PX[i]; if (y < mn) mn = y; if (y > mx) mx = y; if (x < xa) xa = x; if (x > xb) xb = x; }
    if (xb < 0 || xa > W) return false;
    const a = Math.max(0, Math.ceil(mn - 0.5)), b = Math.min(H - 1, Math.ceil(mx - 0.5) - 1); if (a > b) return false;
    for (let y = a; y <= b; y++) { XL[y] = 1e9; XR[y] = -1e9; }
    for (let i = 0, j = n - 1; i < n; j = i++) {
      let ax = PX[j], ay = PY[j], bx = PX[i], by = PY[i]; if (ay > by) { let t = ax; ax = bx; bx = t; t = ay; ay = by; by = t; }
      const ya = Math.max(a, Math.ceil(ay - 0.5)), yb = Math.min(b, Math.ceil(by - 0.5) - 1); if (ya > yb) continue;
      const k = (bx - ax) / (by - ay); let x = ax + (ya + 0.5 - ay) * k;
      for (let y = ya; y <= yb; y++, x += k) { if (x < XL[y]) XL[y] = x; if (x > XR[y]) XR[y] = x; }
    }
    YA = a; YB = b; return true;
  };
  let YA = 0, YB = 0, GX = 0, GY = 0, G0 = 0; // plano de uma grandeza linear na tela: v = G0 + x*GX + y*GY
  let T0 = 0, T1 = 1, T2 = 2;                  // melhor trio de vértices para achar o plano
  const trio = n => { let best = 0; T0 = 0; T1 = 1; T2 = 2; for (let i = 1; i + 1 < n; i++) { const q = Math.abs((PX[i] - PX[0]) * (PY[i + 1] - PY[0]) - (PX[i + 1] - PX[0]) * (PY[i] - PY[0])); if (q > best) { best = q; T1 = i; T2 = i + 1; } } return best > 1e-6; };
  const plano = A => {
    const x0 = PX[T0], y0 = PY[T0], x1 = PX[T1] - x0, y1 = PY[T1] - y0, x2 = PX[T2] - x0, y2 = PY[T2] - y0, v0 = A[T0], v1 = A[T1] - v0, v2 = A[T2] - v0, d = x1 * y2 - x2 * y1;
    GX = (v1 * y2 - v2 * y1) / d; GY = (v2 * x1 - v1 * x2) / d; G0 = v0 - x0 * GX - y0 * GY;
  };
  function fill(n, c0, c1, st) {
    if (!setup(n) || !trio(n)) return; plano(PZ); const gx = GX, gy = GY, g0 = G0;
    for (let y = YA; y <= YB; y++) {
      const x0 = Math.max(0, Math.ceil(XL[y] - 0.5)), x1 = Math.min(W - 1, Math.ceil(XR[y] - 0.5) - 1); if (x0 > x1) continue;
      let z = g0 + (x0 + 0.5) * gx + (y + 0.5) * gy, i = y * W + x0; const e = y * W + x1;
      if (st >= 16) {
        if (c0 === c1) { for (; i <= e; i++, z += gx) if (z > zb[i]) { zb[i] = z; fb[i] = c0; } }
        else { let q = (x0 ^ y) & 1; for (; i <= e; i++, z += gx, q ^= 1) if (z > zb[i]) { zb[i] = z; fb[i] = q ? c1 : c0; } }
      } else { const br = (y & 3) * 4; for (let x = x0; i <= e; i++, x++, z += gx) if (z > zb[i] && B4[br + (x & 3)] < st) { zb[i] = z; fb[i] = c0; } }
    }
  }
  // polígono translúcido: modo 1 = mistura, 2 = soma de luz, 3 = escurece. Não grava profundidade
  function fillMix(n, c, k, modo, bias) {
    if (!setup(n) || !trio(n)) return; plano(PZ); const gx = GX, gy = GY, g0 = G0, b = bias || 1;
    for (let y = YA; y <= YB; y++) {
      const x0 = Math.max(0, Math.ceil(XL[y] - 0.5)), x1 = Math.min(W - 1, Math.ceil(XR[y] - 0.5) - 1); if (x0 > x1) continue;
      let z = (g0 + (x0 + 0.5) * gx + (y + 0.5) * gy) * b, i = y * W + x0; const e = y * W + x1, dz = gx * b;
      if (modo === 2) { for (; i <= e; i++, z += dz) if (z >= zb[i]) fb[i] = addPx(fb[i], c, k); } else for (; i <= e; i++, z += dz) if (z >= zb[i]) fb[i] = mixPx(fb[i], c, k);
    }
  }
  // recorta no plano próximo o polígono que está em QX.. (n vértices) e projeta em PX..; devolve o novo n (0 = nada)
  function corta(n, uv) {
    let inn = 0; for (let i = 0; i < n; i++) if (QZ[i] >= NEAR) inn++; if (!inn) return 0; const f = K.f, cx = K.cx + g.ox, cy = K.cy + g.oy;
    if (inn === n) { for (let i = 0; i < n; i++) { const w = 1 / QZ[i], s = f * w; PX[i] = cx + QX[i] * s; PY[i] = cy - QY[i] * s; PZ[i] = w; if (uv) { PU[i] = QU[i] * w; PV[i] = QV[i] * w; } } return n; }
    let m = 0;
    for (let i = 0; i < n; i++) {
      const j = i + 1 === n ? 0 : i + 1, a = QZ[i], b = QZ[j];
      if (a >= NEAR) { const w = 1 / a, s = f * w; PX[m] = cx + QX[i] * s; PY[m] = cy - QY[i] * s; PZ[m] = w; if (uv) { PU[m] = QU[i] * w; PV[m] = QV[i] * w; } m++; }
      if (a >= NEAR !== b >= NEAR) { const t = (NEAR - a) / (b - a), s = f / NEAR; PX[m] = cx + (QX[i] + (QX[j] - QX[i]) * t) * s; PY[m] = cy - (QY[i] + (QY[j] - QY[i]) * t) * s; PZ[m] = 1 / NEAR; if (uv) { PU[m] = (QU[i] + (QU[j] - QU[i]) * t) / NEAR; PV[m] = (QV[i] + (QV[j] - QV[i]) * t) / NEAR; } m++; }
    }
    return m;
  }
  const view = (i, x, y, z) => { x -= K.x; y -= K.y; z -= K.z; QX[i] = R[0] * x + R[1] * y + R[2] * z; QY[i] = R[3] * x + R[4] * y + R[5] * z; QZ[i] = R[6] * x + R[7] * y + R[8] * z; };

  /* ---------- malhas ----------
     mesma estrutura da P3 ({ v, f }). Cor com '!' na frente ('!#ff4040') = acesa (não recebe luz).
     prep() guarda uma versão compacta: normais, rampas, raio e normais por vértice (para o contorno) */
  const ramps = new Map(), rampOf = c => { let r = ramps.get(c); if (!r) { const lit = typeof c === 'string' && c[0] === '!', q = lit ? c.slice(1) : c; r = lit ? Int32Array.of(C.of(q)) : Int32Array.from(P3.rampOf(q)); ramps.set(c, r); } return r; };
  function prep(m) {
    const nv = m.v.length, nf = m.f.length, V = new Float64Array(nv * 3), N = new Float64Array(nf * 3), VN = new Float64Array(nv * 3), off = new Int32Array(nf + 1), idx = [], col = []; let r = 0;
    m.v.forEach((p, i) => { V[i * 3] = p[0]; V[i * 3 + 1] = p[1]; V[i * 3 + 2] = p[2]; r = Math.max(r, Math.hypot(p[0], p[1], p[2])); });
    const pos = new Map(), key = i => V[i * 3].toFixed(2) + ',' + V[i * 3 + 1].toFixed(2) + ',' + V[i * 3 + 2].toFixed(2), grp = []; for (let i = 0; i < nv; i++) { const k = key(i); let q = pos.get(k); if (!q) { q = [0, 0, 0]; pos.set(k, q); } grp.push(q); }
    m.f.forEach((f, i) => {
      const a = m.v[f[1]], b = m.v[f[2]], c = m.v[f[3]]; let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l; N[i * 3] = nx; N[i * 3 + 1] = ny; N[i * 3 + 2] = nz; off[i] = idx.length; for (let k = 1; k < f.length; k++) { idx.push(f[k]); const q = grp[f[k]]; q[0] += nx; q[1] += ny; q[2] += nz; } col.push(rampOf(f[0]));
    });
    off[nf] = idx.length; for (let i = 0; i < nv; i++) { const q = grp[i], l = Math.max(0.25, Math.hypot(q[0], q[1], q[2])); VN[i * 3] = q[0] / l; VN[i * 3 + 1] = q[1] / l; VN[i * 3 + 2] = q[2] / l; }
    return (m._q = { nv, nf, V, N, VN, off, idx: Int32Array.from(idx), col, r, two: !!m.two });
  }
  /* desenha uma malha. o = { flash: 0..1 (branco), tinta: [cor, 0..1], linha: espessura do contorno em px, corLinha, st: 1..16 (pontilhado), semNevoa, luz: soma na luz, sx, sy, sz } */
  F6.mesh = (m, x, y, z, yaw = 0, pitch = 0, roll = 0, s = 1, o = NADA) => {
    const q = m._q || prep(m), sx = s * (o.sx || 1), sy = s * (o.sy || 1), sz = s * (o.sz || 1), rad = q.r * Math.max(sx, sy, sz);
    const X = x - K.x, Y = y - K.y, Z = z - K.z, tz = R[6] * X + R[7] * Y + R[8] * Z; if (tz + rad < NEAR || tz - rad > FF) return false;
    const tx = R[0] * X + R[1] * Y + R[2] * Z, ty = R[3] * X + R[4] * Y + R[5] * Z, lim = (tz + rad) / K.f; if (Math.abs(tx) - rad * 1.3 > lim * (W / 2 + Math.abs(K.cx - W / 2)) || Math.abs(ty) - rad * 1.3 > lim * (H / 2 + Math.abs(K.cy - H / 2))) return false;
    const cy = Math.cos(yaw), Sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    const m0 = cy * cr + Sy * sp * sr, m1 = -cy * sr + Sy * sp * cr, m2 = Sy * cp, m3 = cp * sr, m4 = cp * cr, m5 = -sp, m6 = -Sy * cr + cy * sp * sr, m7 = Sy * sr + cy * sp * cr, m8 = cy * cp;
    // câmera e luz no espaço da malha (assim cada face custa só duas contas)
    const ox = -(m0 * X + m3 * Y + m6 * Z) / sx, oy = -(m1 * X + m4 * Y + m7 * Z) / sy, oz = -(m2 * X + m5 * Y + m8 * Z) / sz, lx = m0 * LZ[0] + m3 * LZ[1] + m6 * LZ[2], ly = m1 * LZ[0] + m4 * LZ[1] + m7 * LZ[2], lz = m2 * LZ[0] + m5 * LZ[1] + m8 * LZ[2];
    const a0 = (R[0] * m0 + R[1] * m3 + R[2] * m6) * sx, a1 = (R[0] * m1 + R[1] * m4 + R[2] * m7) * sy, a2 = (R[0] * m2 + R[1] * m5 + R[2] * m8) * sz, a3 = (R[3] * m0 + R[4] * m3 + R[5] * m6) * sx, a4 = (R[3] * m1 + R[4] * m4 + R[5] * m7) * sy, a5 = (R[3] * m2 + R[4] * m5 + R[5] * m8) * sz, a6 = (R[6] * m0 + R[7] * m3 + R[8] * m6) * sx, a7 = (R[6] * m1 + R[7] * m4 + R[8] * m7) * sy, a8 = (R[6] * m2 + R[7] * m5 + R[8] * m8) * sz;
    const V = q.V, N = q.N, nv = q.nv, off = q.off, idx = q.idx, grande = rad > 22, fogM = o.semNevoa ? 0 : F6.fogK(tz), two = q.two || o.two;
    let st = o.st || 16; if (tz > FADE && !o.semNevoa) st = Math.min(st, Math.max(1, Math.round(16 * (1 - (tz - FADE) / (FF - FADE)))));
    for (let i = 0, j = 0; i < nv; i++, j += 3) { const vx = V[j], vy = V[j + 1], vz = V[j + 2]; VX[i] = a0 * vx + a1 * vy + a2 * vz + tx; VY[i] = a3 * vx + a4 * vy + a5 * vz + ty; VZ[i] = a6 * vx + a7 * vy + a8 * vz + tz; }
    const tc = o.flash ? -1 : o.tinta ? C.of(o.tinta[0]) | 0 : 0, tk = o.flash ? (o.flash * 256) | 0 : o.tinta ? (o.tinta[1] * 256) | 0 : 0, mais = o.luz || 0;
    for (let i = 0; i < q.nf; i++) {
      const p = off[i], n = off[i + 1] - p, v0 = idx[p] * 3, nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2]; let fr = nx * (ox - V[v0]) + ny * (oy - V[v0 + 1]) + nz * (oz - V[v0 + 2]), sg = 1; if (fr <= 0) { if (!two) continue; sg = -1; }
      let d = 0; for (let k = 0; k < n; k++) { const v = idx[p + k]; QX[k] = VX[v]; QY[k] = VY[v]; QZ[k] = VZ[v]; d += VZ[v]; }
      const nn = corta(n, false); if (nn < 3) continue;
      const rp = q.col[i], rn = rp.length; let c0, c1;
      if (rn === 1) c0 = c1 = rp[0]; else { let lit = AMB + (1 - AMB) * (0.5 + 0.5 * sg * (nx * lx + ny * ly + nz * lz)) + mais; lit = lit < 0 ? 0 : lit > 1 ? 1 : lit; const h = (lit * (rn - 1) * 2 + 0.5) | 0; c0 = rp[h >> 1]; c1 = h & 1 ? rp[(h >> 1) + 1] : c0; }
      if (tk) { c0 = mixPx(c0, tc, tk); c1 = c0 === c1 ? c0 : mixPx(c1, tc, tk); }
      let fk = fogM; if (grande && !o.semNevoa) fk = F6.fogK(d / n); if (fk) { fk &= 0x1f0; c0 = mixPx(c0, FC, fk); c1 = mixPx(c1, FC, fk); }
      fill(nn, c0, c1, st);
    }
    if (o.linha && st > 8 && tz < 260) { // contorno: "casca" um pouco maior, só com as faces de trás, em cor escura
      const e = (o.linha * tz) / K.f, VN = q.VN, ex = e / sx, ey = e / sy, ez = e / sz; let c = C.of(o.corLinha || '#20141c') | 0; if (fogM) c = mixPx(c, FC, fogM);
      for (let i = 0, j = 0; i < nv; i++, j += 3) { const vx = V[j] + VN[j] * ex, vy = V[j + 1] + VN[j + 1] * ey, vz = V[j + 2] + VN[j + 2] * ez; VX[i] = a0 * vx + a1 * vy + a2 * vz + tx; VY[i] = a3 * vx + a4 * vy + a5 * vz + ty; VZ[i] = a6 * vx + a7 * vy + a8 * vz + tz; }
      for (let i = 0; i < q.nf; i++) { const p = off[i], n = off[i + 1] - p, v0 = idx[p] * 3; if (N[i * 3] * (ox - V[v0]) + N[i * 3 + 1] * (oy - V[v0 + 1]) + N[i * 3 + 2] * (oz - V[v0 + 2]) > 0) continue; for (let k = 0; k < n; k++) { const v = idx[p + k]; QX[k] = VX[v]; QY[k] = VY[v]; QZ[k] = VZ[v]; } const nn = corta(n, false); if (nn >= 3) fill(nn, c, c, 16); }
    }
    return true;
  };
  const NADA = {};

  /* polígono solto no mundo. pts = [[x,y,z]...]; o = { modo: 0 cheio | 1 mistura | 2 luz | 3 mistura, k: 0..1, c2 (xadrez), bias, st, semNevoa } */
  F6.poly = (pts, cor, o = NADA) => {
    const n = pts.length; let d = 0; for (let i = 0; i < n; i++) { const p = pts[i]; view(i, p[0], p[1], p[2]); d += QZ[i]; } const nn = corta(n, false); if (nn < 3) return;
    let c = C.of(cor) | 0; const fk = o.semNevoa ? 0 : F6.fogK(d / n) & 0x1f0;
    if (o.modo) { const k = (((o.k === undefined ? 1 : o.k) * (256 - (o.modo === 2 ? fk : 0))) | 0); if (k > 0) fillMix(nn, fk && o.modo !== 2 ? mixPx(c, FC, fk) : c, Math.min(256, k), o.modo, o.bias || 1.001); return; }
    let c2 = o.c2 ? C.of(o.c2) | 0 : c; if (fk) { c = mixPx(c, FC, fk); c2 = mixPx(c2, FC, fk); } fill(nn, c, c2, o.st || 16);
  };

  /* polígono com TEXTURA em perspectiva correta. pts = [[x,y,z,u,v]...] (u, v em pixels do Bmp).
     o = { luz: 0..1 (multiplica), modo: 0 | 1 mistura | 2 luz, k, bias, tinta: [cor, k], semNevoa } */
  F6.tex = (b, pts, o = NADA) => {
    const n = pts.length; let d = 0; for (let i = 0; i < n; i++) { const p = pts[i]; view(i, p[0], p[1], p[2]); QU[i] = p[3]; QV[i] = p[4]; d += QZ[i]; } const nn = corta(n, true); if (nn < 3 || !setup(nn) || !trio(nn)) return;
    plano(PZ); const zx = GX, zy = GY, z0 = G0; plano(PU); const ux = GX, uy = GY, u0 = G0; plano(PV); const vx = GX, vy = GY, v0 = G0;
    const px = b.px, bw = b.w, um = b.w - 1, vm = b.h - 1, bi = o.bias || 1.002, luz = o.luz === undefined ? 256 : Math.max(0, Math.min(256, (o.luz * 256) | 0)), modo = o.modo || 0, k = ((o.k === undefined ? 1 : o.k) * 256) | 0, tc = o.tinta ? C.of(o.tinta[0]) | 0 : 0, tk = o.tinta ? (o.tinta[1] * 256) | 0 : 0; let fk = o.semNevoa ? 0 : F6.fogK(d / n) & 0x1f0;
    if (modo && k <= 0) return; if (fk >= 256 && !o.semNevoa) return;
    for (let y = YA; y <= YB; y++) {
      const x0 = Math.max(0, Math.ceil(XL[y] - 0.5)), x1 = Math.min(W - 1, Math.ceil(XR[y] - 0.5) - 1); if (x0 > x1) continue;
      const Y = y + 0.5, X = x0 + 0.5; let z = z0 + X * zx + Y * zy, uu = u0 + X * ux + Y * uy, vv = v0 + X * vx + Y * vy, i = y * W + x0; const e = y * W + x1;
      for (; i <= e; i++, z += zx, uu += ux, vv += vx) {
        const zz = z * bi; if (zz < zb[i]) continue; const w = 1 / z; let u = (uu * w) | 0, v = (vv * w) | 0; if (u < 0) u = 0; else if (u > um) u = um; if (v < 0) v = 0; else if (v > vm) v = vm;
        let c = px[v * bw + u]; if (!c) continue; if (luz < 256) c = g.mulPx(c, luz); if (tk) c = mixPx(c, tc, tk);
        if (modo === 2) { fb[i] = addPx(fb[i], c, fk ? (k * (256 - fk)) >> 8 : k); continue; } if (fk) c = mixPx(c, FC, fk);
        if (modo === 1) { fb[i] = mixPx(fb[i], c, k); continue; } zb[i] = zz; fb[i] = c;
      }
    }
  };
  /* placa retangular com imagem, centrada em (x, y, z), w x h unidades, girada */
  const CT = [[-0.5, 0.5, 0, 0], [0.5, 0.5, 1, 0], [0.5, -0.5, 1, 1], [-0.5, -0.5, 0, 1]];
  const metade = b => { if (b._m) return b._m; const w = b.w >> 1, h = b.h >> 1, q = new Bmp(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * 2 * b.w + x * 2, a = b.px[i], c = b.px[i + 1], d = b.px[i + b.w], e = b.px[i + b.w + 1]; if (!a || !c || !d || !e) { q.px[y * w + x] = a || c || d || e; continue; } q.px[y * w + x] = mixPx(mixPx(a, c, 128), mixPx(d, e, 128), 128); } return (b._m = q); };
  F6.placa = (b, x, y, z, w, h, yaw = 0, pitch = 0, roll = 0, o = NADA) => {
    if (b.w >= 60 && !b.vivo) { const p = P3.project(x, y, z); if (p) { const q = (w * p.s) / b.w; if (q < 0.7) b = metade(b); if (q < 0.34) b = metade(b); } }
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll), m0 = cy * cr + sy * sp * sr, m1 = -cy * sr + sy * sp * cr, m3 = cp * sr, m4 = cp * cr, m6 = -sy * cr + cy * sp * sr, m7 = sy * sr + cy * sp * cr, fr = o.fr || 0, m2 = sy * cp, m5 = -sp, m8 = cy * cp;
    F6.tex(b, CT.map(c => { const X = c[0] * w, Y = c[1] * h; return [x + m0 * X + m1 * Y - m2 * fr, y + m3 * X + m4 * Y - m5 * fr, z + m6 * X + m7 * Y - m8 * fr, c[2] * b.w, c[3] * b.h]; }), o);
  };

  /* chão (ou teto) infinito na altura y, com textura que repete (KA.gfx.tex; lado potência de 2). Aceita câmera inclinada.
     o = { sc: pixels da textura por unidade, dx, dz (deslocamento), escuro: multiplica a cor } */
  const LV = new Uint8Array(4096); for (let i = 0; i < 4096; i++) LV[i] = Math.max(0, Math.min(6, Math.floor(Math.log2(Math.max(1, i / 64)) + 0.35)));
  F6.chao = (tx, y, o = NADA) => {
    const hy = y - K.y, sc = o.sc || 1, f = K.f, fN = FN, fD = 256 / (FF - FN), lk = (sc / f) * 64 * 1.35, dx = (o.dx || 0) + K.x * sc, dz = (o.dz || 0) + K.z * sc, L = tx.levels, tw = tx.w, th = tx.h, lvm = L.length - 1, izm = 1 / FF, cx = K.cx + g.ox, cY = K.cy + g.oy, luz = o.luz === undefined ? 256 : (o.luz * 256) | 0;
    if (Math.abs(hy) < 0.05) return;
    for (let j = 0; j < H; j++) {
      const vy = (cY - j - 0.5) / f, A = (R[4] * vy + R[7]) / hy, B = R[1] / f / hy; // 1/distância = A + B * (x - cx)
      let x0 = 0, x1 = W - 1; const e0 = A + B * (0.5 - cx), e1 = A + B * (W - 0.5 - cx); if (e0 <= 1e-5 && e1 <= 1e-5) continue;
      if (e0 <= 1e-5) x0 = Math.min(W - 1, Math.max(0, Math.ceil(cx - 0.5 + (1e-5 - A) / B))); else if (e1 <= 1e-5) x1 = Math.max(0, Math.min(W - 1, Math.floor(cx - 0.5 + (1e-5 - A) / B)));
      let iz = A + B * (x0 + 0.5 - cx), i = j * W + x0; const br = (j & 3) * 4, rx = R[0] / f, rz = R[2] / f; let ax = R[3] * vy + R[6] + (x0 + 0.5 - cx) * rx, az = R[5] * vy + R[8] + (x0 + 0.5 - cx) * rz;
      for (let x = x0; x <= x1; x++, i++, iz += B, ax += rx, az += rz) {
        if (iz <= zb[i]) continue; if (iz <= izm && o.vazado) continue; zb[i] = iz; if (iz <= izm) { fb[i] = FC; continue; }
        const t = 1 / iz; let q = (t * lk) | 0; if (q > 4095) q = 4095; let lv = LV[q]; if (lv > lvm) lv = lvm; const T = L[lv], w = tw >> lv, u = (ax * t * sc + dx) >> lv, v = (az * t * sc + dz) >> lv;
        let c = T.px[((-v - 1) & ((th >> lv) - 1)) * w + (u & (w - 1))]; if (luz < 256) c = g.mulPx(c, luz); if (t > fN) { const k = (((t - fN) * fD + B4[br + (x & 3)]) | 0) & 0x1f0; if (k) c = mixPx(c, FC, k > 256 ? 256 : k); }
        fb[i] = c;
      }
    }
  };
  /* céu: imagem larga (largura potência de 2) que acompanha a direção e a inclinação da câmera. hor = linha do horizonte na imagem */
  F6.ceu = (b, o = NADA) => {
    const co = Math.cos(K.roll), si = Math.sin(K.roll), px = b.px, bw = b.w, bh = b.h, m = bw - 1, hor = o.hor === undefined ? b.h : o.hor, u0 = (o.x || 0) + K.yaw * K.f * (o.par === undefined ? 1 : o.par), v0 = hor - K.f * Math.tan(K.pitch) * (o.parY || 1) + (o.y || 0), cx = K.cx + g.ox, cy = K.cy + g.oy, op = !o.furo, zo = 1 / (o.zoom || 1);
    for (let j = 0; j < H; j++) {
      const Y = j + 0.5 - cy; let u = (co * (0.5 - cx) + si * Y) * zo + u0, v = (-si * (0.5 - cx) + co * Y) * zo + v0, i = j * W; const e = i + W, du = co * zo, dv = -si * zo;
      if (op) for (; i < e; i++, u += du, v += dv) { let q = v | 0; if (v < 0) q = 0; else if (q >= bh) q = bh - 1; fb[i] = px[q * bw + (Math.floor(u) & m)]; }
      else for (; i < e; i++, u += du, v += dv) { if (v < 0 || v >= bh) continue; const c = px[(v | 0) * bw + (Math.floor(u) & m)]; if (c) fb[i] = c; }
    }
  };
  /* sprite no mundo, respeitando a profundidade. k = unidades por pixel da imagem. o = { flip, tinta, alpha, add, rot, st, ig: ignora profundidade, min: escala mínima } */
  F6.spr = (b, x, y, z, k, o = NADA) => {
    const p = P3.project(x, y, z); if (!p) return null; let s = k * p.s; if (o.min && s < o.min) s = o.min; if (Math.abs(s - 1) < 0.04) s = 1; const fk = o.semNevoa ? 0 : F6.fogK(p.d) & 0x1f0; if (fk >= 256) return p;
    if (o.rot || o.sy) { const X = p.x | 0, Y = p.y | 0; if (o.ig || X < 0 || Y < 0 || X >= W || Y >= H || zb[Y * W + X] <= (1 / p.d) * 1.03) g.sprEx(b, p.x - g.ox, p.y - g.oy, { s, sy: o.sy, rot: o.rot, flip: o.flip, tint: fk ? [FC, fk / 256] : o.tinta, alpha: o.alpha, blend: o.add ? 'add' : undefined }); return p; }
    const w = Math.max(1, Math.round(b.w * s)), h = Math.max(1, Math.round(b.h * s)), ax = o.flip ? b.w - b.ox : b.ox, dx = Math.round(p.x - ax * s), dy = Math.round(p.y - b.oy * s), x0 = Math.max(0, dx), x1 = Math.min(W, dx + w), y0 = Math.max(0, dy), y1 = Math.min(H, dy + h), iz = o.ig ? 1 : 1 / p.d, bw = b.w, bh = b.h, px = b.px, ux = bw / w, uy = bh / h;
    const tc = o.tinta ? C.of(o.tinta[0]) | 0 : 0, tk = o.tinta ? (o.tinta[1] * 256) | 0 : 0, al = o.alpha === undefined ? 256 : (U.clamp01(o.alpha) * 256) | 0, st = o.st || 16; if (al <= 0) return p;
    for (let j = y0; j < y1; j++) {
      let v = ((j - dy + 0.5) * uy) | 0; if (v >= bh) v = bh - 1; const row = v * bw, br = (j & 3) * 4; let u = (x0 - dx + 0.5) * ux, i = j * W + x0;
      for (let q = x0; q < x1; q++, i++, u += ux) {
        let c = px[row + (o.flip ? bw - 1 - (u | 0) : u | 0)]; if (!c || iz < zb[i]) continue; if (st < 16 && B4[br + (q & 3)] >= st) continue; if (tk) c = mixPx(c, tc, tk);
        if (o.add) { fb[i] = addPx(fb[i], c, fk ? (al * (256 - fk)) >> 8 : al); continue; } if (fk) c = mixPx(c, FC, fk); if (al < 256) fb[i] = mixPx(fb[i], c, al); else { if (!o.ig) zb[i] = iz; fb[i] = c; }
      }
    }
    return p;
  };
  // sombra oval no chão (altura y)
  const OV = []; for (let i = 0; i < 12; i++) OV.push([Math.cos((i / 12) * TAU), Math.sin((i / 12) * TAU)]);
  F6.sombra = (x, y, z, rx, rz, k = 0.35, cor = '#1a1440') => F6.poly(OV.map(p => [x + p[0] * rx, y + 0.08, z + p[1] * rz]), cor, { modo: 1, k, bias: 1.01 });
  /* raio de luz entre dois pontos do mundo: faixa que sempre olha para a câmera. ra/rb = raios nas pontas; cores = [borda, meio, miolo] */
  F6.raio = (a, b, ra, rb, cores, o = NADA) => {
    view(0, a[0], a[1], a[2]); view(1, b[0], b[1], b[2]); let ax = QX[0], ay = QY[0], az = QZ[0], bx = QX[1], by = QY[1], bz = QZ[1]; if (az < NEAR && bz < NEAR) return;
    if (az < NEAR) { const t = (NEAR - az) / (bz - az); ax += (bx - ax) * t; ay += (by - ay) * t; ra += (rb - ra) * t; az = NEAR; } else if (bz < NEAR) { const t = (NEAR - bz) / (az - bz); bx += (ax - bx) * t; by += (ay - by) * t; rb += (ra - rb) * t; bz = NEAR; }
    const sa = K.f / az, sb = K.f / bz, X0 = K.cx + g.ox + ax * sa, Y0 = K.cy + g.oy - ay * sa, X1 = K.cx + g.ox + bx * sb, Y1 = K.cy + g.oy - by * sb; let dx = X1 - X0, dy = Y1 - Y0; const l = Math.hypot(dx, dy); if (l < 0.5) { dx = 1; dy = 0; } else { dx /= l; dy /= l; }
    const fk = o.semNevoa ? 0 : F6.fogK((az + bz) / 2) & 0x1f0; if (fk >= 256) return;
    cores.forEach((cor, i) => {
      const e = 1 - i / cores.length, bq = 1 + i * 0.004, wa = Math.max(0.5 + (cores.length - 1 - i) * 0.5, ra * sa * e), wb = Math.max(0.5 + (cores.length - 1 - i) * 0.5, rb * sb * e), qa = bq / az, qb = bq / bz; let c = C.of(cor) | 0; if (fk) c = mixPx(c, FC, fk);
      PX[0] = X0 - dy * wa - dx * wa * 0.6; PY[0] = Y0 + dx * wa - dy * wa * 0.6; PX[1] = X0 + dy * wa - dx * wa * 0.6; PY[1] = Y0 - dx * wa - dy * wa * 0.6; PX[2] = X1 + dy * wb + dx * wb * 0.6; PY[2] = Y1 - dx * wb + dy * wb * 0.6; PX[3] = X1 - dy * wb + dx * wb * 0.6; PY[3] = Y1 + dx * wb + dy * wb * 0.6; PZ[0] = PZ[1] = qa; PZ[2] = PZ[3] = qb;
      if (o.k !== undefined) fillMix(4, c, (o.k * 256) | 0, o.add ? 2 : 1, 1); else if (l > 1.5) fill(4, c, c, 16); else { PZ[2] = PZ[3] = qa; fill(4, c, c, 16); }
    });
  };
  F6.proj = (x, y, z) => P3.project(x, y, z);
  // luz macia em volta de um ponto da tela (disco que soma luz em degraus)
  F6.brilho = (x, y, r, cor, k = 0.5) => { for (let i = 3; i >= 1; i--) g.disc(x, y, (r * i) / 3, cor, { blend: 'add', alpha: k * (1.15 - i / 3.4) }); };

  /* =========================================================
     2. FÁBRICAS DE MALHAS
     ========================================================= */
  const hex = C.hex, esc = F6.esc = (c, k = 0.38) => hex(C.mix(c, '#20103a', k)), cla = F6.cla = (c, k = 0.3) => hex(C.mix(c, '#ffffff', k));
  // paleta de infográfico: as cores "oficiais" da apresentação
  const COR = F6.COR = { azul: '#2f7ff0', laranja: '#ff8a24', verde: '#38c068', magenta: '#e0409a', amarelo: '#ffc828', roxo: '#8a50e0', vermelho: '#e8344a', turquesa: '#1cb4be', branco: '#f2f5ff', cinza: '#8a94b0', escuro: '#2a2c48' };
  const CORES = F6.CORES = [COR.azul, COR.laranja, COR.verde, COR.magenta, COR.amarelo, COR.roxo, COR.turquesa, COR.vermelho];

  /* Obra: monta uma malha juntando peças (as formas básicas vêm da KA.P3) */
  class Obra {
    constructor() { this.v = []; this.f = []; }
    // face avulsa voltada para n
    face(cor, p, nx, ny, nz) { const [a, b, c] = p, X = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), Y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), Z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), k = this.v.length, id = p.map((q, i) => k + i); if (X * nx + Y * ny + Z * nz < 0) id.reverse(); this.v.push(...p); this.f.push([cor, ...id]); return this; }
    // junta outra malha; t = { yaw, pitch, roll, s, sx, sy, sz }
    add(m, x = 0, y = 0, z = 0, t) {
      const o = this.v.length, M = t ? P3.mulM(P3.mulM(P3.ry(t.yaw || 0), P3.rx(t.pitch || 0)), P3.rz(t.roll || 0)) : null, s = t && t.s ? t.s : 1, sx = s * (t && t.sx ? t.sx : 1), sy = s * (t && t.sy ? t.sy : 1), sz = s * (t && t.sz ? t.sz : 1);
      for (const p of m.v) { const a = p[0] * sx, b = p[1] * sy, c = p[2] * sz; this.v.push(M ? [M[0] * a + M[1] * b + M[2] * c + x, M[3] * a + M[4] * b + M[5] * c + y, M[6] * a + M[7] * b + M[8] * c + z] : [a + x, b + y, c + z]); }
      for (const q of m.f) this.f.push([q[0], ...q.slice(1).map(i => i + o)]); return this;
    }
    caixa(x, y, z, w, h, d, cor, t) { return this.add(P3.box(w, h, d, cor), x, y, z, t); }
    cil(x, y, z, r, h, n, cor, tampa, r2, t) { return this.add(P3.cyl(r, h, n, cor, tampa || cor, r2 === undefined ? r : r2), x, y, z, t); }
    bola(x, y, z, r, n, c1, c2, t) { return this.add(P3.ball(r, n, c1, c2 || c1), x, y, z, t); }
    prisma(pts, d, cor, lado, x = 0, y = 0, z = 0, t) { return this.add(P3.extrude(pts, d, cor, lado || esc(cor)), x, y, z, t); }
    fim(o) { return Object.assign({ v: this.v, f: this.f }, o || {}); }
  }
  const obra = F6.obra = fn => { const o = new Obra(); fn(o); return o.fim(); };

  /* desenho em pixels → blocos 3D (junta pixels vizinhos da mesma cor em faces grandes).
     px = lado do bloco; prof = profundidade; o = { lado: cor das laterais, costas: false para não gerar o verso } */
  F6.voxel = (b, px, prof, o = {}) => {
    const m = new Obra(), w = b.w, h = b.h, X = i => (i - w / 2) * px, Y = j => (h / 2 - j) * px, Z = prof / 2, usado = new Uint8Array(w * h), ld = c => o.lado || esc(c, 0.42);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const c = b.get(i, j); if (!c || usado[j * w + i]) continue; let e = i; while (e + 1 < w && b.get(e + 1, j) === c && !usado[j * w + e + 1]) e++;
      let k = j, ok = true; while (ok && k + 1 < h) { for (let q = i; q <= e; q++) if (b.get(q, k + 1) !== c || usado[(k + 1) * w + q]) { ok = false; break; } if (ok) k++; }
      for (let q = j; q <= k; q++) for (let r = i; r <= e; r++) usado[q * w + r] = 1; const a = X(i), d = X(e + 1), t = Y(j), u = Y(k + 1), cc = hex(c);
      m.face(cc, [[a, u, -Z], [a, t, -Z], [d, t, -Z], [d, u, -Z]], 0, 0, -1); if (o.costas !== false) m.face(cc, [[a, u, Z], [d, u, Z], [d, t, Z], [a, t, Z]], 0, 0, 1);
    }
    for (const [dy, y0] of [[-1, 0], [1, 1]]) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = b.get(i, j); if (!c || b.get(i, j + dy)) continue; let e = i; while (e + 1 < w && b.get(e + 1, j) === c && !b.get(e + 1, j + dy)) e++; const y = Y(j + y0); m.face(ld(c), [[X(i), y, -Z], [X(e + 1), y, -Z], [X(e + 1), y, Z], [X(i), y, Z]], 0, -dy, 0); i = e; }
    for (const [dx, x0] of [[-1, 0], [1, 1]]) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const c = b.get(i, j); if (!c || b.get(i + dx, j)) continue; let e = j; while (e + 1 < h && b.get(i, e + 1) === c && !b.get(i + dx, e + 1)) e++; const x = X(i + x0); m.face(ld(c), [[x, Y(j), -Z], [x, Y(e + 1), -Z], [x, Y(e + 1), Z], [x, Y(j), Z]], dx, 0, 0); j = e; }
    return Object.assign(m.fim(), { w: w * px, h: h * px });
  };
  /* palavra em blocos, com acento. cor = uma cor ou lista de cores de cima para baixo */
  const recado = (s, cor) => { const b = new Bmp(KA.font.width(s) + 2, 13), l = Array.isArray(cor) ? cor : [cor]; b.text(s, 1, 4, '#ffffff'); const t = b.trim(); return t.paint((x, y) => l[Math.min(l.length - 1, Math.floor((y / Math.max(7, t.h)) * l.length))]); };
  F6.palavra = (s, px, prof, cor, lado, o) => F6.voxel(recado(s, cor), px, prof, Object.assign({ lado }, o));
  // a mesma palavra em letras soltas: [{ ch, m, x, w }]
  F6.letras = (s, px, prof, cor, lado) => { const tot = KA.font.width(s); let x = 0; const r = []; for (const ch of s) { const w = KA.font.width(ch); if (ch !== ' ') r.push({ ch, m: F6.voxel(recado(ch, cor), px, prof, { lado }), x: (x + w / 2 - tot / 2) * px, w: w * px, h: 7 * px }); x += w + 1; } return r; };

  // anel chato (rosquinha de gráfico) de frente para a câmera; cores em pedaços iguais
  F6.anel = (r0, r1, e, n, cores, lado) => {
    const m = new Obra(), Z = e / 2, P = (r, a, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, c = cores[Math.floor((i * cores.length) / n)], q = (a + b) / 2, l = lado || esc(c, 0.34); m.face(c, [P(r0, a, -Z), P(r1, a, -Z), P(r1, b, -Z), P(r0, b, -Z)], 0, 0, -1); m.face(c, [P(r0, a, Z), P(r1, a, Z), P(r1, b, Z), P(r0, b, Z)], 0, 0, 1); m.face(l, [P(r1, a, -Z), P(r1, b, -Z), P(r1, b, Z), P(r1, a, Z)], Math.cos(q), Math.sin(q), 0); m.face(esc(l, 0.2), [P(r0, a, -Z), P(r0, b, -Z), P(r0, b, Z), P(r0, a, Z)], -Math.cos(q), -Math.sin(q), 0); }
    return m.fim();
  };
  // fatia de pizza de frente para a câmera, com borda de massa. ângulos em radianos (menos de 180°). o = { massa, ri (raio interno), pep: [[raio, posição, tamanho]] }
  F6.fatia = (r, e, a0, a1, cor, o = {}) => {
    const m = new Obra(), n = Math.max(2, Math.ceil((a1 - a0) / 0.26)), Z = e / 2, am = (a0 + a1) / 2, rb = r * 0.86, eb = Z * 1.35, P = (q, a, z) => [Math.cos(a) * q, Math.sin(a) * q, z], massa = o.massa || '#e8a040', at = i => a0 + ((a1 - a0) * i) / n, ri = o.ri || 0, lado = o.lado || esc(cor, 0.36);
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) m.face(cor, ri ? [P(ri, at(i), s * Z), P(rb, at(i), s * Z), P(rb, at(i + 1), s * Z), P(ri, at(i + 1), s * Z)] : [[0, 0, s * Z], P(rb, at(i), s * Z), P(rb, at(i + 1), s * Z)], 0, 0, s);
    for (const [a, k] of [[a0, 1], [a1, -1]]) { m.face(lado, [P(ri, a, -Z), P(rb, a, -Z), P(rb, a, Z), P(ri, a, Z)], Math.sin(a) * k, -Math.cos(a) * k, 0); m.face(esc(massa, 0.25), [P(rb, a, -eb), P(r, a, -eb * 0.7), P(r, a, eb * 0.7), P(rb, a, eb)], Math.sin(a) * k, -Math.cos(a) * k, 0); }
    for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1), q = (a + b) / 2, c = Math.cos(q), s = Math.sin(q); for (const z of [-1, 1]) m.face(i & 1 ? massa : cla(massa, 0.14), [P(rb, a, z * eb), P(rb, b, z * eb), P(r, b, z * eb * 0.7), P(r, a, z * eb * 0.7)], c * 0.3, s * 0.3, z); m.face(esc(massa, 0.18), [P(r, a, -eb * 0.7), P(r, b, -eb * 0.7), P(r, b, eb * 0.7), P(r, a, eb * 0.7)], c, s, 0); m.face(esc(massa, 0.35), [P(rb, a, -eb), P(rb, b, -eb), P(rb, b, -Z), P(rb, a, -Z)], -c, -s, 0); if (ri) m.face(lado, [P(ri, a, -Z), P(ri, b, -Z), P(ri, b, Z), P(ri, a, Z)], -c, -s, 0); }
    for (const [fr, fa, rr] of o.pep || []) { const A = a0 + (a1 - a0) * fa, X = Math.cos(A) * r * fr, Y = Math.sin(A) * r * fr, c = '#c83828', l = []; for (let i = 0; i < 7; i++) l.push([X + Math.cos((i / 7) * TAU) * rr, Y + Math.sin((i / 7) * TAU) * rr, -Z - 0.5]); m.face(c, l, 0, 0, -1); for (let i = 0; i < 7; i++) { const p = l[i], q = l[(i + 1) % 7]; m.face(esc(c, 0.35), [p, q, [q[0], q[1], -Z], [p[0], p[1], -Z]], p[0] + q[0] - 2 * X, p[1] + q[1] - 2 * Y, 0); } }
    return Object.assign(m.fim(), { am });
  };
  // fio dobrado (clipe, gráfico de linha): pts = [[x, y]...]; esp = largura; prof = profundidade
  F6.fio = (pts, esp, prof, cor, lado) => {
    const m = new Obra(), n = pts.length, Z = prof / 2, l = lado || esc(cor, 0.4);
    const nor = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) || 1, d0 = U.dist(a[0], a[1], p[0], p[1]) || 1; const k = i && i < n - 1 ? Math.min(1.8, 1 / Math.max(0.4, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / d0 / q)) : 1; return [(-dy / q) * k, (dx / q) * k]; });
    const A = pts.map((p, i) => [p[0] + (nor[i][0] * esp) / 2, p[1] + (nor[i][1] * esp) / 2]), B = pts.map((p, i) => [p[0] - (nor[i][0] * esp) / 2, p[1] - (nor[i][1] * esp) / 2]);
    for (let i = 0; i + 1 < n; i++) { const a = A[i], b = A[i + 1], c = B[i + 1], d = B[i], nx = -(b[1] - a[1]), ny = b[0] - a[0]; m.face(cor, [[...a, -Z], [...b, -Z], [...c, -Z], [...d, -Z]], 0, 0, -1); m.face(cor, [[...a, Z], [...b, Z], [...c, Z], [...d, Z]], 0, 0, 1); m.face(l, [[...a, -Z], [...b, -Z], [...b, Z], [...a, Z]], nx, ny, 0); m.face(l, [[...d, -Z], [...c, -Z], [...c, Z], [...d, Z]], -nx, -ny, 0); }
    for (const [i, s] of [[0, -1], [n - 1, 1]]) m.face(l, [[...A[i], -Z], [...B[i], -Z], [...B[i], Z], [...A[i], Z]], nor[i][1] * s, -nor[i][0] * s, 0); return m.fim();
  };
  const arco = F6.arco = (cx, cy, rx, ry, a0, a1, n) => { const r = []; for (let i = 0; i <= n; i++) { const a = (a0 + ((a1 - a0) * i) / n) * U.DEG; r.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return r; };

  /* =========================================================
     3. MALHAS DO JOGO (montadas na tela de carga, em lotes curtos)
     Tudo que ataca olha para a câmera (frente = z negativo).
     ========================================================= */
  const M = F6.M, T = F6.T, lotes = F6.lotes = [], lote = fn => lotes.push(fn);
  // par de olhos bravos: branco, pupila e sobrancelha. e = tamanho
  const olhos = (o, y, z, e, x = 0) => { for (const s of [-1, 1]) { o.caixa(x + s * e, y, z, e * 1.3, e * 1.35, 0.6, '!#ffffff'); o.caixa(x + s * e * 0.8, y - e * 0.14, z - 0.45, e * 0.62, e * 0.8, 0.4, '!#20141c'); o.caixa(x + s * e * 1.08, y + e * 0.88, z - 0.4, e * 1.7, e * 0.46, 0.8, '!#20141c', { roll: s * 0.42 }); } };
  const disco = (o, cor, x, y, z, r, n = 10) => { const l = []; for (let i = 0; i < n; i++) l.push([x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r, z]); return o.face(cor, l, 0, 0, -1); };

  /* ---------- inimigos ---------- */
  const CLIPE = [[2.2, -2.4], [2.2, 2.9], ...arco(0, 2.9, 2.2, 2.1, 0, 180, 6).slice(1), [-2.2, -3.3], ...arco(-0.4, -3.3, 1.8, 1.8, 180, 360, 5).slice(1), [1.4, 2.4], ...arco(0.15, 2.4, 1.25, 1.25, 0, 180, 4).slice(1), [-1.1, -1.9]];
  lote(() => {
    M.clipe = [COR.azul, COR.vermelho, COR.verde, COR.amarelo].map(c => obra(o => { o.add(F6.fio(CLIPE, 0.95, 1.1, c, esc(c, 0.3))); olhos(o, 1.5, -1.0, 1.05); }));
    // cursor do mouse: a setinha mais conhecida do escritório
    M.cursor = F6.voxel(Bmp.rows(['kk........', 'kwk.......', 'kwwk......', 'kwwwk.....', 'kwwwwk....', 'kwwwwwk...', 'kwwwwwwk..', 'kwwwwwwwk.', 'kwwwwwwwwk', 'kwwwwwkkkk', 'kwwkwwk...', 'kwk.kwwk..', 'kk..kwwk..', '.....kwwk.', '.....kkk..'], { k: '#28204a', w: '#ffffff' }), 0.82, 2.6, { lado: '#5a68c8' });
    // seta-míssil (ponta para a câmera)
    M.seta = obra(o => { o.add(P3.cyl(3.4, 5.2, 4, COR.vermelho, '#7a1024', 0.02), 0, 0, -4.4, { pitch: -Math.PI / 2 }); o.caixa(0, 0, 1.2, 2.5, 2.5, 6.4, { all: '#f2f5ff', left: COR.vermelho, right: COR.vermelho }); o.caixa(0, 0, 4.8, 5.4, 0.8, 2.6, COR.vermelho); o.caixa(0, 0, 4.8, 0.8, 5.4, 2.6, COR.vermelho); });
  });
  lote(() => {
    // gráfico-donut com um olho no meio (o olho é outra malha, para seguir o Kinhu)
    M.donut = F6.anel(3.5, 7, 2.8, 20, [COR.magenta, COR.magenta, COR.amarelo, COR.turquesa, COR.turquesa, COR.turquesa, COR.roxo, COR.laranja, COR.laranja, COR.verde]);
    M.olho = obra(o => { o.bola(0, 0, 0, 2.7, 10, '#f6f8ff', '#e2e8fa'); disco(o, '!#e8344a', 0, 0, -2.62, 1.5, 8); disco(o, '!#20141c', 0, 0, -2.78, 0.8, 8); disco(o, '!#ffffff', -0.5, 0.5, -2.9, 0.34, 5); });
    // janela pop-up (o texto é uma placa colada na frente)
    M.popup = obra(o => { o.caixa(0, 0, 0, 25, 17, 1.8, { all: '#3a4a90', front: '#c8d2ee', top: '#7a90e0' }); });
    // célula com erro
    M.ref = obra(o => { o.caixa(0, 0, 0, 9.4, 9.4, 9.4, { all: '#c02440', front: '#ffe4e4', top: '#ff7a80' }); });
    // notificação perdida que vira bomba: ponto de interrogação
    M.duvida = F6.palavra('?', 1.7, 3.2, ['#fff0a0', '#ffd84a', '#ffb820', '#ff8a1c'], '#a83a10');
    M.letrasBla = F6.letras('BLÁ', 1.7, 3, ['#ffffff', '#ffe49a', '#ffb060'], '#7a2a6a');
  });
  /* ---------- cenário: vale dos gráficos ----------
     barra: o topo fica em y = 0 e o corpo desce 100 (o chão esconde o que sobra); gomos alternados dão escala */
  const barra = F6.barra = (w, d, cor, n = 10) => obra(o => {
    const X = w / 2, Z = d / 2, h = 100 / n; for (let i = 0; i < n; i++) { const c = i & 1 ? esc(cor, 0.13) : cor, a = -i * h, b = -(i + 1) * h; o.face(c, [[-X, b, -Z], [-X, a, -Z], [X, a, -Z], [X, b, -Z]], 0, 0, -1); o.face(c, [[-X, b, Z], [-X, a, Z], [-X, a, -Z], [-X, b, -Z]], -1, 0, 0); o.face(c, [[X, b, Z], [X, a, Z], [X, a, -Z], [X, b, -Z]], 1, 0, 0); o.face(c, [[-X, b, Z], [-X, a, Z], [X, a, Z], [X, b, Z]], 0, 0, 1); }
    o.face(cla(cor, 0.45), [[-X, 0, -Z], [-X, 0, Z], [X, 0, Z], [X, 0, -Z]], 0, 1, 0); const q = 0.8; for (const [x0, z0, x1, z1, nx, nz] of [[-X, -Z, X, -Z, 0, -1], [-X, Z, X, Z, 0, 1], [-X, -Z, -X, Z, -1, 0], [X, -Z, X, Z, 1, 0]]) o.face(cla(cor, 0.3), [[x0 + nx * 0.02, 0, z0 + nz * 0.02], [x1 + nx * 0.02, 0, z1 + nz * 0.02], [x1 + nx * 0.05, -q * 1.6, z1 + nz * 0.05], [x0 + nx * 0.05, -q * 1.6, z0 + nz * 0.05]], nx, 0, nz);
  });
  // pizza (gráfico) de frente: frações somam 1
  F6.pizza = (r, e, fr, cores, o = {}) => obra(q => { let a = o.a0 || Math.PI / 2; fr.forEach((f, i) => { const n = Math.ceil((f * TAU) / 2.6); for (let k = 0; k < n; k++) { const b = a - (f * TAU) / n, am = (a + b) / 2, d = o.solta && i === 0 ? r * 0.16 : 0; q.add(F6.fatia(r, e, b, a, cores[i % cores.length], o), Math.cos(am) * d, Math.sin(am) * d, 0); a = b; } }); });
  lote(() => {
    M.barra = CORES.map(c => barra(12, 12, c)); M.barraLarga = CORES.map(c => barra(26, 12, c)); M.barraOutros = barra(7, 7, '#c8a050');
    M.moinhoTorre = obra(o => { o.cil(0, 17, 0, 3.6, 34, 6, '#f2f5ff', '#c8d2ee', 2.2); o.cil(0, 1.6, 0, 7, 3.2, 8, COR.cinza); o.cil(0, 32, -3.4, 1.5, 4, 6, COR.escuro, COR.amarelo, 1.5, { pitch: Math.PI / 2 }); });
    M.moinhoPizza = F6.pizza(17, 2.6, [0.34, 0.22, 0.18, 0.14, 0.12], [COR.azul, COR.laranja, COR.verde, COR.magenta, COR.amarelo], { solta: true, massa: '#f2f5ff' });
    M.funil = obra(o => { const c = [COR.azul, COR.turquesa, COR.verde, COR.amarelo, COR.laranja]; for (let i = 0; i < 5; i++) o.cil(0, 38 - i * 7.4, 0, 14 - i * 2.6, 6.4, 8, c[i], cla(c[i], 0.3), 16.4 - i * 2.6); o.cil(0, 2, 0, 2.6, 6, 6, COR.vermelho); });
    M.piramide = obra(o => { const c = [COR.roxo, COR.magenta, COR.laranja, COR.amarelo]; for (let i = 0; i < 4; i++) o.cil(0, 4.6 + i * 9.6, 0, 26 - i * 6.4, 8.4, 4, c[i], cla(c[i], 0.3), 20.4 - i * 6.4 + 0.1, { yaw: Math.PI / 4 }); });
  });
  lote(() => {
    // linha de tendência com bolinhas (fica ao longe) e a SETA DE CRESCIMENTO gigante
    const L = [[-46, 6], [-28, 18], [-14, 12], [4, 30], [20, 24], [44, 48]];
    M.tendencia = obra(o => { o.add(F6.fio(L, 2.2, 2.2, COR.vermelho)); L.forEach(p => o.bola(p[0], p[1], -0.6, 2.8, 8, '#ffffff', COR.amarelo)); });
    const S = [[-52, -14], [-30, 8], [-16, -4], [8, 18]];
    M.setona = obra(o => { o.add(F6.fio(S, 8, 9, '#f03a48', '#a01430')); o.prisma([[4, 26.5], [17.5, 10.5], [28, 34]], 9.4, '#f03a48', '#a01430'); });
    M.nuvem = obra(o => { for (const [x, y, z, r] of [[0, 0, 0, 7], [-8, -1.6, 1, 5], [8, -1.2, -1, 5.6], [2, 3.4, 2, 5], [-14, -2.6, 0, 3], [14.5, -2.4, 0, 3.4]]) o.add(P3.ball(r, 8, '#ffffff', '#eef6ff'), x, y, z, { sy: 0.72 }); });
    M.poste = obra(o => { o.caixa(0, 20, 0, 1.6, 40, 1.6, COR.escuro); o.add(P3.cyl(3, 5, 4, COR.escuro, COR.escuro, 0.02), 0, 42, 0); });
    M.bolinha = P3.ball(1.7, 6, COR.amarelo, '#fff0a0');
  });
  /* ---------- itens ---------- */
  lote(() => {
    // anel de pizza que cura: borda de massa, queijo e calabresa
    M.anel = obra(o => { o.add(F6.anel(6.6, 9.2, 1.7, 18, ['#ffd24a', '#ffc030'], '#d88a20')); o.add(F6.anel(9.2, 10.6, 2.7, 18, ['#e09030', '#f0a848'], '#a85c18')); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.2; o.cil(Math.cos(a) * 7.9, Math.sin(a) * 7.9, 0, 1.05, 2.3, 7, '#d83828', '#f05a40', 1.05, { pitch: Math.PI / 2 }); } });
    M.estilhaco = CORES.concat(['#ffffff', '#ffd24a', '#c02440', '#28204a']).map(c => ({ v: [[-1, -0.8, 0], [1.1, -0.5, 0], [0, 1.1, 0]], f: [[c, 0, 1, 2]], two: true }));
    M.cafe = obra(o => { o.cil(0, 0, 0, 2.3, 5, 8, '#f2f5ff', '#6a3418', 3.1); o.cil(0, -0.2, 0, 2.95, 1.5, 8, COR.vermelho, COR.vermelho, 3.05); o.caixa(4, 0.2, 0, 1, 3, 1, '#f2f5ff'); o.caixa(3.4, 1.6, 0, 1.6, 0.8, 1, '#f2f5ff'); o.caixa(3.2, -1.2, 0, 1.6, 0.8, 1, '#f2f5ff'); });
  });
  /* ---------- organograma ---------- */
  lote(() => {
    M.cargo = [COR.azul, COR.verde, COR.laranja, COR.roxo, COR.vermelho].map(c => obra(o => { o.caixa(0, 0, 0, 24, 13, 6, { all: c, front: '#eef2ff', top: cla(c, 0.25) }); o.caixa(0, 7.2, 0, 25, 1.6, 7, cla(c, 0.1)); o.caixa(0, -7.2, 0, 25, 1.6, 7, esc(c, 0.2)); }));
    M.canhao = obra(o => { o.cil(0, 0, 0, 3.8, 3, 8, '#3a3e60', '#6a72a0', 2.8); o.bola(0, 2.8, 0, 3.0, 8, '#f6f8ff', '#dce4fa'); o.add(P3.cyl(1.25, 5.4, 6, '#e8344a', '!#ffd24a'), 0, 2.8, -4.2, { pitch: Math.PI / 2 }); });
    M.haste = P3.box(1.5, 1.5, 1.5, '!#6fe0ff'); M.no = P3.ball(2.4, 8, '#ffffff', '#6fe0ff');
    M.vaga = obra(o => { for (let i = 0; i < 6; i++) { const x = -11 + i * 4.4; for (const y of [-6.5, 6.5]) o.caixa(x, y, 0, 2.4, 0.9, 0.9, '!#ffd24a'); } for (const x of [-12.4, 12.4]) for (let i = 0; i < 3; i++) o.caixa(x, -4 + i * 4, 0, 0.9, 2.3, 0.9, '!#ffd24a'); });
    M.planeta = obra(o => { o.bola(0, 0, 0, 30, 14, COR.magenta, '#c83890'); });
  });
})(typeof window !== 'undefined' ? window : globalThis);
/* a parte 5 vem a seguir; a 4 e a 6 ficam no fim do arquivo */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, P3 = KA.P3, g = KA.gfx, Bmp = KA.Bmp, mat = KA.mat, PAL = KA.PAL, TAU = U.TAU, F6 = KA.f6;
  /* =========================================================
     5. SPRITES: KINHU NA CADEIRA VOADORA
     Cadeira de escritório turquesa, dois extintores de foguete e
     um chinelo em cada mão, de braços abertos como asas.
     ========================================================= */
  const EST = mat(['#0a3040', '#12606a', '#1e9a98', '#4fd0c0', '#b4f6e4'], { gloss: 0.15, dither: 0.5 }), PLA = mat(['#10101c', '#222436', '#3a3e56', '#5e6480'], { gloss: 0.25 }), MET = mat(PAL.metal, { gloss: 0.6, shine: 16 }), EXT = mat(['#5a0a18', '#a01424', '#e02a30', '#ff6a50', '#ffc0a0'], { gloss: 0.5, shine: 14, dither: 0.4 }), FAI = mat(['#b0b8d0', '#eef2ff', '#ffffff'], { prio: 1.4, noLine: true }), BOC = mat(['#08080e', '#1c1c28', '#3c3c4e'], { gloss: 0.3 }), PIT = mat(['#d8a010', '#ffe040', '#fff6a0'], { prio: 1.6, noLine: true, amb: 0.2 });
  const RUB = mat(['#7a1a2a', '#c02c3c', '#f05a50', '#ff9a80'], { dither: 0.4 }), SOL = mat(['#c8a070', '#f0d8a8', '#fff4d8'], { dither: 0.3 }), TIR = mat(['#0f3a4a', '#1f8aa0', '#48d0e0', '#a0f4ff'], { prio: 1.9, amb: 0.1 });
  // chinelo na ponta do braço, aberto como asa: a sola aponta para fora e a palmilha para trás
  const chinelo = (m, s) => { m.push().tr(0, -3.4, 0.4).rx(82).rz(180 + s * 10).sc(1.24); m.part(); const id = m.pid, cima = (x, y) => (y > 0.42 ? SOL : null); m.ball(0, 0, 3.0, [2.9, 1.0, 3.3], RUB, { id, paint: cima }); m.ball(0, 0, -1.9, [2.4, 1.0, 3.0], RUB, { id, paint: cima }); m.part(); for (const q of [-1, 1]) m.limb(q * 2.4, 0.8, -0.4, 0, 1.7, 3.7, 0.7, 0.7, TIR, { id: m.pid }); m.pop(); };
  const JATO = [[-10.6, -4.6, -11.2], [10.6, -4.6, -11.2]];   // boca dos extintores (coordenadas da cadeira)
  function cadeira(m, o = {}) {
    // assento
    m.part(); const a = m.pid; m.limb(-5.2, 3.4, -3.4, -5.2, 3.4, 5.4, 2.1, 2.1, EST, { id: a }); m.limb(5.2, 3.4, -3.4, 5.2, 3.4, 5.4, 2.1, 2.1, EST, { id: a }); m.box(0, 3.4, 0.9, 10.6, 4.2, 12.6, EST, { id: a });
    // encosto baixo (para a camiseta laranja aparecer) com um bilhete colado
    m.part(); const b = m.pid; m.limb(-4.4, 7.4, -7.4, 4.4, 7.4, -7.4, 2.3, 2.3, EST, { id: b }); m.limb(-4.8, 11.0, -7.9, 4.8, 11.0, -7.9, 2.1, 2.1, EST, { id: b }); m.box(0, 9.2, -7.8, 9.6, 4.6, 4.0, EST, { id: b });
    m.part(); m.limb(0, 2.0, -5.6, 0, 6.4, -9.8, 1.1, 1.1, PLA); m.part(); m.push().tr(2.4, 9.9, -10.1).rz(10); m.box(0, 0, 0, 3.8, 3.6, 0.5, PIT); m.pop();
    // apoios de braço
    for (const s of [-1, 1]) { m.part(); m.limb(s * 7.6, 2.6, -1, s * 8.6, 7.0, -0.6, 0.8, 0.8, MET); m.part(); m.limb(s * 8.6, 7.6, -4.2, s * 8.6, 7.6, 4.4, 1.2, 1.2, PLA); }
    // coluna, estrela e rodinhas (giram com o vento)
    m.part(); m.cyl(0, 0.2, 0, 2.6, 2.0, 'y', PLA, PLA); m.limb(0, 0, 0, 0, -5.4, 0, 1.3, 1.3, MET);
    for (let i = 0; i < 5; i++) { const t = (i / 5) * TAU + 0.3 + (o.roda || 0), x = Math.sin(t), z = Math.cos(t); m.part(); m.limb(0, -5.2, 0, x * 7.6, -6.4, z * 7.6, 1.35, 0.9, MET); m.part(); m.ball(x * 8.0, -8.0, z * 8.0, [1.6, 1.6, 1.6], PLA); }
    // extintores = foguetes
    if (!o.semFoguete) for (const s of [-1, 1]) {
      m.push().tr(s * 9.7, 1.6, -5.0).rx(52).rz(s * 5); m.part(); const e = m.pid; m.limb(0, -4.0, 0, 0, 4.0, 0, 3.0, 3.0, EXT, { id: e, paint: h => (h > 0.34 && h < 0.66 ? FAI : null) });
      m.part(); m.limb(0, 6.6, 0, 0, 8.4, 0, 1.3, 1.1, BOC); m.part(); m.limb(0, -6.6, 0, 0, -8.6, 0, 1.5, 2.5, BOC); m.pop();
    }
  }
  F6.cadeira = cadeira;
  /* foto de alguém sentado na cadeira. o = { look, pose, yaw, pitch, roll, s, w, semFoguete, semCadeira }.
     O Bmp ganha .jato (2 pontos da tela onde sai o vapor) e .mao (2 pontos de onde saem os tiros) */
  F6.sentado = (o = {}) => {
    const s = o.s || 1.25, w = o.w || 92, yaw = o.yaw === undefined ? 180 : o.yaw, tras = Math.abs(U.mod(yaw, 360) - 180) < 62, p = Object.assign({ y: -2.4, lean: 5, lR: [84, 12, 62], lL: [84, 12, 62], aR: [16, 82, 12], aL: [16, 82, 12], armK: 1.14, head: [0, -5, 0] }, o.semChinelo ? {} : { propR: chinelo, propL: chinelo }, o.pose); p.face = Object.assign({}, p.face || {}, tras ? { back: true, noLens: true } : {});
    let jato = null, mao = null; const HY = (o.alt === undefined ? 9.9 : o.alt) - 11;
    const b = KA.human.sprite(o.look || KA.look.kinhu, p, { w, h: w, ox: w / 2, oy: w / 2, s, yaw, pitch: o.pitch || 0, roll: o.roll || 0, ss: 3, before: m => { m.push().tr(0, -11, 0); if (!o.semCadeira) cadeira(m, o); }, after: m => m.pop(), post: (q, e) => { const P = (x, y, z) => { const r = e.project(x, y - 11, z); return [r[0] - w / 2, r[1] - w / 2]; }; jato = JATO.map(j => P(...j)); mao = [P(-18.5, 18.5, 3), P(18.5, 18.5, 3)]; } });
    b.jato = jato; b.mao = mao; b.alt = HY; return b;
  };
})(typeof window !== 'undefined' ? window : globalThis);
/* =========================================================
   parte 4 (texturas, céus, slides) e parte 6 (extras: post-it,
   chinelo teleguiado, palavras, planilha, chefes, Dona Vera e
   figurinhas). Tudo entra em KA.f6.lotes, em tarefas curtas.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, P3 = KA.P3, g = KA.gfx, Bmp = KA.Bmp, mat = KA.mat, PAL = KA.PAL, TAU = U.TAU, E = U.ease, F6 = KA.f6, M = F6.M, T = F6.T, COR = F6.COR, CORES = F6.CORES, obra = F6.obra, esc = F6.esc, cla = F6.cla, hex = C.hex;
  const lote = fn => F6.lotes.push(fn);

  /* =========================================================
     4. TEXTURAS
     ========================================================= */
  // papel milimetrado do vale, com os rabiscos de quem não aguenta mais a reunião
  lote(() => {
    const b = new Bmp(256, 256), A = C.of('#6a9ad8'), B = C.of('#c8def2'), c1 = C.of('#f6f9ff'), c2 = C.of('#e8f1fc');
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) b.px[y * 256 + x] = x % 32 < 2 || y % 32 < 2 ? A : x % 8 === 0 || y % 8 === 0 ? B : ((x >> 6) + (y >> 6)) & 1 ? c1 : c2;
    const p = '#3a5ac8', li = (l, c = p, th = 2) => { for (let i = 0; i + 1 < l.length; i++) b.line(l[i][0], l[i][1], l[i + 1][0], l[i + 1][1], c, th); };
    const esp = []; for (let i = 0; i < 60; i++) { const a = i * 0.42, r = 1 + i * 0.36; esp.push([54 + Math.cos(a) * r, 50 + Math.sin(a) * r]); } li(esp);
    li([[150, 70], [150, 40], [168, 24], [186, 40], [186, 70], [150, 70]]); li([[150, 40], [186, 40]]); li([[162, 70], [162, 54], [174, 54], [174, 70]]); // casinha (saudade de casa)
    for (const q of [0, 1]) { li([[40 + q * 14, 150], [40 + q * 14, 192]]); li([[26, 164 + q * 14], [68, 164 + q * 14]]); } b.text('X', 30, 153, '#d83050'); b.text('O', 45, 167, p); b.text('X', 58, 181, '#d83050'); // jogo da velha
    b.text('SOCORRO', 150, 150, p, { scale: 2 }); li([[150, 168], [232, 168], [150, 172], [226, 172]], p, 1); b.text('café?', 104, 216, '#d83050', { scale: 2 }); li([[196, 214], [206, 236], [184, 222], [210, 222], [188, 236], [196, 214]], '#e09020', 1);
    T.papel = g.tex(b);
  });
  // planilha: 8x8 células de 16 unidades (32 px); a mesma textura serve ao teto, mais escura
  lote(() => {
    const b = new Bmp(256, 256), li = C.of('#7cc898'), w = C.of('#f8fff9'), z = C.of('#dcf4e2'), h = C.of('#b4e4c2'), r = U.rng(77);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) b.px[y * 256 + x] = x % 32 < 2 || y % 32 < 2 ? li : x < 32 ? h : (y >> 5) & 1 ? w : z;
    const tx = ['1.204', '37%', '=A1+?', '0,01', '9.999', 'OK', '???', 'R$ 2', '-8%', '#N/D', '404', '12/12', 'TBD', '3,14', 'SIM', 'N/A']; for (let j = 0; j < 8; j++) { b.text(String(j * 13 + 7), 17, j * 32 + 14, '#1c7a48', { align: 'center' }); for (let i = 1; i < 8; i++) { const s = r.pick(tx); b.text(s, i * 32 + 29, j * 32 + 14, s[0] === '#' ? '#d02848' : r() < 0.2 ? '#1c7a48' : '#4a6a58', { align: 'right' }); } } b.rect(130, 98, 30, 2, '#1c9a58'); b.frame(129, 97, 34, 34, '#1c9a58'); b.frame(130, 98, 32, 32, '#1c9a58'); T.celulas = g.tex(b);
    const e = new Bmp(256, 256), ca = [C.of('#0e5a40'), C.of('#0a4a36'), C.of('#083c2e'), C.of('#1c8a5a')]; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) e.px[y * 256 + x] = x % 32 < 2 || y % 32 < 2 ? ca[3] : x < 32 ? ca[2] : (y >> 5) & 1 ? ca[0] : ca[1]; for (let j = 0; j < 8; j++) for (let i = 1; i < 8; i++) { const s = r.pick(tx); e.text(s, i * 32 + 29, j * 32 + 14, s[0] === '#' ? '#ff8a9a' : '#58c08c', { align: 'right' }); } T.celulasE = g.tex(e);
    T.celPer = [0, 1].map(teto => ['#ERRO!', '#VALOR!', '#NOME?'].map((s, n) => { const w = 60, h = 120, q = new Bmp(w, h), Y = (y, a) => (teto ? h - y - a : y);
      for (let y = 0; y < h; y++) { const p = teto ? h - 1 - y : y; for (let x = 0; x < w; x++) { let c = ((x + p) >> 3) & 1 ? '#f05a6c' : '#ea5066'; if (p > 74 && D.on(x, y, Math.min(1, (p - 74) / 60))) c = '#d83a58'; q.set(x, y, c); } for (let x = 0; x < w; x++) if (p < 9) q.set(x, y, ((x + p) >> 3) & 1 ? '#ffe040' : '#7a1238'); }
      q.rect(0, Y(9, 1), w, 1, '#7a1238'); q.frame(0, 0, w, h, '#b02848'); q.rect(5, Y(17, 21), w - 10, 21, '#fff4f4'); q.frame(5, Y(17, 21), w - 10, 21, '#7a1238'); q.text(s, 30, Y(17, 21) + 7, '#c01840', { align: 'center' });
      ['0,00', '404', '-37%', '???', '#REF!', '1/0'].forEach((z, i) => q.text(z, i & 1 ? 44 : 16, Y(48 + (i >> 1) * 20, 9), i + n & 1 ? '#c83050' : '#ffa0a8', { align: 'center', shadow: null })); for (let i = 0; i < 3; i++) q.rect(0, Y(43 + i * 20, 1), w, 1, '#c83050'); q.rect(30, Y(43, 60), 1, 60, '#c83050'); return q; }));
    T.celTxt = ['1.204', '=SOMA', '#N/D', '37%', 'TOTAL', '???', '0,01', 'OK?'].map(s => { const q = new Bmp(40, 16); q.text(s, 20, 5, s[0] === '#' ? '#c83050' : '#1c6a48', { align: 'center' }); return q; });
    T.formula = [['=SE(REUNIÃO; SOFRER; IR EMBORA)', 'resultado: SOFRER'], ['=CONT.SE(IDEIAS; BOAS)', 'resultado: 0'], ['=MÉDIA(PACIÊNCIA)', 'resultado: #DIV/0!']].map(([a, c]) => { const q = new Bmp(190, 40); q.rect(0, 0, 190, 40, '#ffffff'); q.rect(0, 0, 22, 40, '#1c9a58'); q.text('fx', 6, 16, '#ffffff'); q.text(a, 28, 8, '#1a4a34'); q.text(c, 28, 24, '#c83050'); q.frame(0, 0, 190, 40, '#1a4a34'); return q; });
  });
  // nuvens de tempestade (chão e teto do trecho 3)
  lote(() => { const b = new Bmp(128, 128), R = C.list(['#20124a', '#302062', '#453280', '#6250a0', '#8a76c4', '#b8a4e2']); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const n = U.fbm(x / 32, y / 32, 3, 9, 4), q = U.fbm(x / 32 + n * 1.6, y / 32 + n * 1.2, 3, 40, 4), v = Math.pow(U.clamp01((n * 0.45 + q * 0.55 - 0.28) * 2.1), 1.25); b.px[y * 128 + x] = D.pick(R, v, x, y, 0.8); } T.nuvem = g.tex(b); });
  // mesa de reunião infinita: tampo envernizado, papéis e marcas de xícara; nas beiradas, o carpete da sala
  lote(() => {
    const b = new Bmp(256, 256), R = C.list(['#3a1a1c', '#5c2c22', '#7e4228', '#a05c34', '#c07c48']), K = C.list(['#1a1030', '#241640', '#2e1e50']);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const m = Math.abs(x - 128); let c; if (m > 98) c = D.pick(K, 0.35 + 0.4 * U.hash2(x >> 1, y >> 1, 3), x, y); else { const t = (x - 30) / 28, i = Math.floor(t), f = t - i; const v = U.noise(x * 0.5 + i * 9, y / 32, i, 0) * 0.3 + 0.5 * U.noise(x * 0.16, y / 64 + i * 3, 7 + i, 0); c = f < 0.07 || m > 96 ? R[0] : D.pick(R, 0.18 + v * 0.75 + ((i * 37) % 5) * 0.03, x, y, 0.7); } b.px[y * 256 + x] = C.of(c); }
    for (let x = 30; x < 227; x++) for (let k = 0; k < 24; k++) if (D.on(x, k, 1 - k / 24)) b.px[k * 256 + x] = C.mix(b.px[k * 256 + x], b.px[(255 - k) * 256 + x], 0.5);
    const papel = (x, y, r) => { const P = (a, c) => [x + a * Math.cos(r) - c * Math.sin(r), y + a * Math.sin(r) + c * Math.cos(r)]; b.poly([P(-11, -14), P(12, -14), P(12, 16), P(-11, 16)], '#3a1a1c'); b.poly([P(-12, -15), P(11, -15), P(11, 15), P(-12, 15)], '#f2f0fa'); for (let i = 0; i < 6; i++) { const [q, w] = P(-9, -10 + i * 4), [e, t] = P(i === 5 ? 0 : 8, -10 + i * 4); b.line(q, w, e, t, i ? '#a8b0cc' : '#4a5a9a'); } };
    papel(66, 60, 0.2); papel(180, 150, -0.35); papel(96, 210, 1.2); for (const [x, y] of [[158, 52], [58, 140]]) { b.ring(x, y, 10, 2, '#4a2018'); } b.line(196, 70, 216, 96, '#2a62d8', 3); b.line(214, 94, 217, 98, '#f2f0fa', 2); b.text('ATA', 118, 118, '#e8c89a', { scale: 2, shadow: '#3a1a1c' }); T.mesa = g.tex(b);
  });

  /* ---------- céus (largura 512; hor = linha do horizonte) ---------- */
  const poligono = (b, y0, amp, n, seed, cor, topo) => { const r = U.rng(seed), h = []; for (let i = 0; i < n; i++) h.push(y0 - r() * amp); const P = x => { const q = (x / b.w) * n, i = Math.floor(q), f = q - i; return h[i % n] + (h[(i + 1) % n] - h[i % n]) * f; }; for (let x = 0; x < b.w; x++) { const y = Math.round(P(x)); for (let j = y; j < b.h; j++) b.px[j * b.w + x] = typeof cor === 'function' ? cor(x, j, j - y) : cor; if (topo) for (let j = 0; j < 2; j++) b.px[(y + j) * b.w + x] = topo; } for (let i = 0; i < n; i++) if (topo) b.ellipse((i / n) * b.w, h[i], 2.6, 2.6, topo); };
  lote(() => {
    const b = new Bmp(512, 214); b.gradV(0, 0, 512, 190, ['#2458d0', '#3f86ee', '#7cb8ff', '#bce0ff', '#e8f4ff', '#fff4dc'], { steps: 26 }); b.rect(0, 190, 512, 24, '#fff4dc');
    // sol = gráfico de pizza (75% ensolarado)
    b.ellipse(392, 64, 30, 30, (x, y, X, Y) => (D.on(X, Y, 0.42) ? C.of('#cfeaff') : 0)); for (const [a0, a1, c, d] of [[0, 1.5 * Math.PI, '#ffe070', 0], [1.5 * Math.PI, TAU, '#ffb838', 5]]) { const am = (a0 + a1) / 2, X = 392 + Math.cos(am) * d, Y = 64 + Math.sin(am) * d; b.ellipse(X, Y, 22, 22, (x, y) => { const a = U.mod(Math.atan2(y, x), TAU); return a >= a0 && a < a1 ? C.of(x * x + y * y > 0.8 ? '#fff8d0' : c) : 0; }); }
    const nuv = (x, y, s) => { for (const [a, c, r] of [[0, 0, 12], [-15, 3, 8], [14, 2, 9], [26, 5, 5], [-26, 6, 4]]) b.ellipse(x + a * s, y + c * s, r * s * 1.2, r * s * 0.8, '#ffffff'); b.rect(x - 32 * s, y + 6 * s, 66 * s, 5 * s, (i, j) => (D.on(i, j, 0.5) ? '#dcecff' : null)); }; nuv(90, 60, 1); nuv(236, 96, 0.8); nuv(300, 38, 0.7); nuv(470, 112, 0.9);
    poligono(b, 176, 44, 9, 5, C.of('#b4cff2'), C.of('#8ab0e6')); poligono(b, 186, 38, 13, 11, C.of('#d6c4ee'), C.of('#b498dc')); poligono(b, 192, 26, 17, 23, (x, y, d) => (D.on(x, y, 0.5 - d * 0.012) ? C.of('#ffd4c0') : C.of('#fbe4d4')), C.of('#f0a48c')); T.ceuVale = b;
  });
  lote(() => {
    const b = new Bmp(512, 340); b.gradV(0, 0, 512, 340, ['#0c0830', '#180f4c', '#2a1a70', '#4a2a90', '#2a1a70', '#160e48', '#0a0628'], { steps: 28 });
    const lo = new Bmp(128, 85); for (let y = 0; y < 85; y++) for (let x = 0; x < 128; x++) lo.px[y * 128 + x] = (U.fbm(x / 32, y / 32, 3, 5, 4) * 255) | 0;
    for (let y = 0; y < 340; y++) for (let x = 0; x < 512; x++) { const n = lo.px[Math.min(84, y >> 2) * 128 + (x >> 2)] / 255, k = (n - 0.5) * 2.4 - Math.abs(y - 170) / 340; if (k > 0) { const i = y * 512 + x; if (D.on(x, y, k)) b.px[i] = C.mix(b.px[i], n > 0.66 ? '#e060c0' : '#7a50d8', 0.42); } }
    T.ceuOrg = b;
  });
  lote(() => {
    const b = T.ceuOrg, r = U.rng(31);
    for (let i = 0; i < 260; i++) { const x = r.int(512), y = r.int(340), c = r.pick(['#ffffff', '#c8d8ff', '#ffe0f4', '#8a9aff']); b.set(x, y, c); if (r() < 0.12) { b.set(x - 1, y, '#8a9aff'); b.set(x + 1, y, '#8a9aff'); b.set(x, y - 1, '#8a9aff'); b.set(x, y + 1, '#8a9aff'); } }
    // constelação de organograma e um planeta-rosquinha ao fundo (baixo, para não ficar atrás dos corações)
    const L = [[70, 40], [40, 76], [70, 76], [100, 76], [30, 108], [52, 108], [100, 108]], lg = (a, c) => { for (let t = 0; t <= 1; t += 0.06) b.set(L[a][0] + (L[c][0] - L[a][0]) * t, L[a][1] + (L[c][1] - L[a][1]) * t, '#6a78d8'); }; lg(0, 1); lg(0, 2); lg(0, 3); lg(1, 4); lg(1, 5); lg(3, 6); for (const [x, y] of L) { b.rect(x - 2, y - 1, 5, 3, '#ffffff'); }
    b.ellipse(330, 238, 26, 26, (x, y, X, Y) => { const d = Math.hypot(x, y); return d < 0.42 ? 0 : D.pick(C.list(['#5a1a78', '#a83a98', '#f07ab0', '#ffc0c8']), 0.62 - x * 0.3 - y * 0.42, X, Y); }); for (const [a, c] of [[-0.6, '#40c8d8'], [1.9, '#ffc850']]) b.ellipse(330, 238, 26, 26, (x, y, X, Y) => { const d = Math.hypot(x, y), q = Math.abs(U.angDiff(Math.atan2(y, x), a)); return d > 0.42 && q < 0.7 ? C.mix(c, '#20104a', U.clamp01(0.3 + x * 0.3 + y * 0.42) * 0.8) : 0; });
    b.ellipse(196, 262, 15, 15, (x, y, X, Y) => D.pick(C.list(['#103a78', '#2070b8', '#58c0e8', '#c8f4ff']), 0.6 - x * 0.32 - y * 0.42, X, Y)); T.ceuOrg = b;
  });
  lote(() => {
    const b = new Bmp(512, 260); b.gradV(0, 0, 512, 260, ['#160c38', '#2a1a5e', '#48307e', '#7a4a9c', '#c878a8', '#7a4a9c', '#3a2470', '#1c1044'], { steps: 28 });
    const lo = new Bmp(128, 65); for (let y = 0; y < 65; y++) for (let x = 0; x < 128; x++) lo.px[y * 128 + x] = (U.fbm(x / 16, y / 9, 3, 15, 8) * 255) | 0; const R = C.list(['#1a1042', '#2c1c60', '#443084', '#6a50a8', '#a488cc']);
    for (let y = 0; y < 260; y++) { const f = 1 - Math.abs(y - 130) / 130; for (let x = 0; x < 512; x++) { const n = lo.px[Math.min(64, y >> 2) * 128 + (((x + (y >> 1)) >> 2) & 127)] / 255, k = (n - 0.34 - f * 0.22) * 3.4; if (k > 0.12) b.px[y * 512 + x] = D.pick(R, U.clamp01(k * 0.8 + f * 0.22), x, y, 0.9); } }
    T.ceuTemp = b;
  });
  lote(() => {
    const b = T.ceuTemp, F2 = C.list(['#6a3a88', '#8c5098', '#b06ca4', '#d88aac', '#ffb4a8', '#ffe0c0']); for (let y = 98; y < 162; y++) for (let x = 0; x < 512; x++) { const h = Math.abs(y - 130) / 32, n = U.fbm(x / 32, y / 6, 3, 71, 16), m = U.fbm(x / 64, y / 14, 2, 23, 8), sol = Math.exp(-Math.pow((((x + 256) % 512) - 256) / 90, 2)); const t = 0.78 - h * 0.46 + sol * 0.2 - (n > 0.5 ? (n - 0.5) * 2.6 : 0) - (m > 0.55 ? 0.16 : 0); if (D.on(x, y, Math.min(1, (1 - h) * 3.2))) b.px[y * 512 + x] = D.pick(F2, U.clamp01(t), x, y, 0.8); } T.ceuTemp = b;
  });
  lote(() => {
    const b = new Bmp(512, 176); b.gradV(0, 0, 512, 150, ['#04241e', '#08402e', '#0f6a44', '#2a9a5c', '#7cd090', '#d4f6d8'], { steps: 24 }); b.rect(0, 150, 512, 26, '#d4f6d8'); const r = U.rng(4);
    for (let i = 0; i < 44; i++) { const x = r.int(64) * 8, y0 = r.int(90), n = 3 + r.int(8); for (let j = 0; j < n; j++) b.text(r.pick('0123456789%=$#'.split('')), x, y0 + j * 9, hex(C.mix('#2a9a5c', '#b8f8c8', (j / n) * 0.7 * (1 - y0 / 140)))); }
    poligono(b, 150, 40, 32, 9, (x, y) => (x % 16 < 1 || y % 10 < 1 ? C.of('#4cb476') : C.of('#6cc88c')), 0); T.ceuPlan = b;
  });
  // auditório do chefe: cortinas, público dormindo e a luz do projetor
  lote(() => {
    const b = new Bmp(512, 260); b.gradV(0, 0, 512, 170, ['#0c0620', '#180c38', '#2a1454', '#4a2070', '#7a3088'], { steps: 22 }); b.rect(0, 170, 512, 90, '#2a1450');
    for (let x = 0; x < 512; x++) { const q = 0.5 + 0.5 * Math.sin((x / 512) * TAU * 20), t = 40 + 10 * Math.sin((x / 512) * TAU * 4); for (let y = 0; y < t; y++) b.px[y * 512 + x] = D.pick(C.list(['#3a0820', '#6a1030', '#a01c40', '#d84058']), q * 0.8 * (0.5 + y / t / 2), x, y); b.px[Math.floor(t) * 512 + x] = C.of('#ffc850'); }
    const r = U.rng(8); for (let f = 0; f < 3; f++) { const c = ['#4a2878', '#341a5c', '#201040'][f], y = 140 + f * 13; for (let i = 0; i < 26 - f * 4; i++) { const w = 512 / (26 - f * 4), x = i * w + r() * 6, R = 6 + f * 1.6, to = r() < 0.6 ? 2.4 : 0; b.ellipse(x + to, y + r() * 3, R, R * 1.1, c); b.ellipse(x, y + R * 2.1, R * 1.9, R * 1.6, c); } b.rect(0, y + 16, 512, 60, c); } T.ceuChefe = b;
  });
  // luz do túnel do projetor (gira em rotozoom)
  lote(() => { const n = 256, b = new Bmp(n, n), R = C.list(['#14063a', '#2a0f66', '#5420a0', '#a038c8', '#f070d8', '#ffc8ec', '#ffffff']); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = x - 127.5, dy = y - 127.5, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), l = Math.log(d + 2); b.px[y * n + x] = D.pick(R, U.clamp01(0.12 + 0.62 * Math.exp(-d / 7) + 0.4 * Math.exp(-d / 34) + 0.13 * Math.sin(a * 6 + l * 6) + 0.08 * Math.sin(a * 3 - l * 9)) * 0.96 + 0.02, x, y, 0.9); } T.tunel = b; });

  /* ---------- slides com as piadas da empresa ---------- */
  const slide = (cor, tit, fn, w = 128, h = 72) => { const b = new Bmp(w, h); b.rect(0, 0, w, h, '#fbfcff'); b.rect(0, 0, w, 14, cor); b.rect(0, 14, w, 2, esc(cor, 0.3)); b.rect(0, h - 5, w, 5, cla(cor, 0.72)); if (tit) b.text(tit, 6, 4, '#ffffff'); fn(b); b.frame(0, 0, w, h, '#2a2c48'); return b; };
  const meio = (b, s, y, c, e = 1) => b.text(s, b.w / 2, y, c, { align: 'center', scale: e }), TI = '#2a2c48';
  lote(() => {
    T.slides = [
      slide(COR.azul, 'BEM-VINDOS!', b => { meio(b, 'REUNIÃO', 25, COR.azul, 2); meio(b, 'RAPIDINHA', 42, COR.laranja, 2); meio(b, '*sujeita a eternidade', 59, '#8a94b0'); }),
      slide(COR.verde, 'PAUTA DE HOJE', b => { ['1. Definir a pauta', '2. Adiar a pauta', '3. Discutir o item 1', '4. Pauta livre'].forEach((s, i) => b.text(s, 10, 22 + i * 11, i & 1 ? '#5a648a' : TI)); }),
      slide(COR.vermelho, 'AVISO', b => { b.roundRect(16, 24, 12, 20, 6, COR.vermelho); b.rect(20, 46, 4, 6, TI); b.rect(14, 52, 16, 3, TI); b.line(8, 22, 38, 56, TI, 3); b.text('VOCÊ ESTÁ', 46, 28, TI); b.text('NO MUDO', 46, 40, COR.vermelho, { scale: 2 }); }),
      slide(COR.roxo, 'NOSSOS VALORES', b => { meio(b, 'R$ 0,00', 28, COR.roxo, 3); meio(b, '(mas com muito carinho)', 56, '#8a94b0'); }),
      slide('#8a94b0', '', b => { meio(b, 'ESTE SLIDE FOI', 26, '#5a648a'); meio(b, 'DEIXADO EM BRANCO', 37, '#5a648a'); meio(b, 'DE PROPÓSITO', 48, '#5a648a'); }),
      slide(COR.laranja, 'RESULTADOS', b => { [30, 26, 21, 15, 9, 4].forEach((h, i) => b.rect(12 + i * 14, 58 - h, 10, h, CORES[i])); b.line(10, 24, 92, 54, COR.vermelho, 2); b.text('ÓTIMO!', 94, 26, COR.verde); }),
      slide(COR.turquesa, 'PRÓXIMOS PASSOS', b => { meio(b, 'MARCAR OUTRA', 27, TI); meio(b, 'REUNIÃO', 40, COR.turquesa, 2); }),
      slide(COR.magenta, 'LINHA DO TEMPO', b => { b.rect(12, 38, 104, 3, TI); [['ANO 1', 'slide 1'], ['ANO 2', 'slide 1'], ['ANO 3', 'slide 1']].forEach(([a, s], i) => { const x = 24 + i * 40; b.ellipse(x, 39.5, 5, 5, COR.magenta); b.text(a, x, 24, TI, { align: 'center' }); b.text(s, x, 50, '#5a648a', { align: 'center' }); }); }),
      slide(COR.vermelho, 'COFFEE BREAK', b => { b.rect(20, 28, 20, 20, '#ffffff'); b.frame(20, 28, 20, 20, TI); b.rect(22, 30, 16, 5, '#6a3418'); b.frame(40, 32, 7, 10, TI); b.text('15:00', 58, 24, TI); b.text('CANCELADO', 56, 38, COR.vermelho); b.line(14, 52, 50, 24, COR.vermelho, 3); }),
      slide(COR.azul, 'CONCLUSÃO', b => { b.rect(14, 26, 40, 28, '#ffffff'); b.frame(14, 26, 40, 28, TI); b.line(14, 26, 34, 42, TI); b.line(54, 26, 34, 42, TI); b.ellipse(54, 26, 6, 6, COR.vermelho); b.text('1', 53, 23, '#ffffff'); b.text('PODIA SER', 62, 28, TI); b.text('UM E-MAIL', 62, 40, COR.azul); }),
      slide(COR.verde, 'META DO MÊS', b => { meio(b, 'TER', 24, TI); meio(b, 'METAS', 36, COR.verde, 2); meio(b, 'status: em discussão', 57, '#8a94b0'); }),
      slide(COR.roxo, 'DÚVIDAS?', b => { meio(b, 'GUARDE PARA', 28, TI); meio(b, 'O SLIDE 9.999', 40, COR.roxo); }),
    ];
  });
  // janelas pop-up: 100x68, coladas na frente da malha M.popup
  lote(() => {
    const pop = (tit, l, bt, cor = '#3a5ad0') => { const b = new Bmp(100, 68); b.rect(0, 0, 100, 68, '#eef2ff'); b.rect(0, 0, 100, 12, (x, y) => D.pick(C.list([esc(cor, 0.2), cor, cla(cor, 0.25)]), 0.5 + x / 260 - y / 30, x, y)); b.text(tit, 5, 3, '#ffffff'); b.rect(88, 2, 9, 8, '#e8344a'); b.text('×', 90, 2, '#ffffff'); l.forEach((s, i) => b.text(s, 50, 19 + i * 10, '#2a2c48', { align: 'center' })); bt.forEach((s, i) => { const w = KA.font.width(s) + 10, x = 50 - (bt.length * 44) / 2 + i * 44 + 22 - w / 2; b.rect(x, 51, w, 12, '#8a94b0'); b.rect(x, 51, w - 1, 11, '#ffffff'); b.rect(x + 1, 52, w - 2, 10, '#d4daf0'); b.text(s, x + 5, 54, '#2a2c48'); }); b.frame(0, 0, 100, 68, '#2a2c48'); return b; };
    T.popup = [pop('ATUALIZAÇÃO', ['Reiniciar agora', 'ou agorinha?'], ['AGORA', 'JÁ']), pop('SENHA', ['Sua senha expirou.', 'A nova também.'], ['OK', 'OK?'], '#c03a78'), pop('CONFIRMAR', ['Tem certeza', 'dessa certeza?'], ['SIM', 'TALVEZ'], '#e07820'), pop('LEMBRETE', ['Você tem 1 reunião', 'sobre reuniões.'], ['SONECA'], '#28a068'), pop('ERRO 404', ['Paciência não', 'encontrada.'], ['TÁ BOM'], '#7a48d8')];
    T.fim = pop('ENCERRAR?', ['Só faltam 9.998', 'slides. Desiste?'], ['SIM', 'NÃO'], '#e8344a');
  });
  // plaquinha de cargo do organograma (88x46): foto genérica, nome e barra de cor
  const crach = new Map(); F6.cargo = (nome, cor) => { const k = nome + cor; let b = crach.get(k); if (b) return b; b = new Bmp(88, 46); b.rect(0, 0, 88, 46, '#eef2ff'); b.rect(0, 0, 88, 5, cor); const l = KA.font.wrap(nome.replace('?', ''), 54), y = 24 - l.length * 5.5, gr = Math.max(...l.map(s => KA.font.width(s))) > 52, fx = gr ? 11 : 16, fw = gr ? 7 : 11; b.rect(fx - fw, 10, fw * 2, 28, cla(cor, 0.6)); if (nome[0] !== '?') { b.ellipse(fx, 20, gr ? 4.5 : 6, gr ? 5.5 : 6.5, esc(cor, 0.35)); b.ellipse(fx, 36, fw - 1, 8, esc(cor, 0.35)); b.rect(fx - fw, 38, fw * 2, 8, '#eef2ff'); } else b.text('?', 12, 17, cor, { scale: 2 }); b.frame(fx - fw - 1, 9, fw * 2 + 2, 30, '#2a2c48'); l.forEach((s, i) => b.text(s, gr ? 53 : 57, y + i * 11, '#2a2c48', { align: 'center' })); b.frame(0, 0, 88, 46, '#2a2c48'); crach.set(k, b); return b; };

  /* ---------- efeitos em sprite: tiro inimigo, explosão, fumaça ---------- */
  lote(() => {
    T.bala = [0, 1, 2].map(f => { const b = new Bmp(20, 20, 10, 10), k = [1, 0.9, 1.08][f]; b.ellipse(10, 10, 9 * k, 9 * k, '#3a0420'); b.ellipse(10, 10, 7.8 * k, 7.8 * k, '#e0104a'); b.ellipse(10, 10, 6.2 * k, 6.2 * k, '#ff5a3c'); b.ellipse(9.4, 9.2, 4.4 * k, 4.4 * k, '#ffd84a'); b.ellipse(9, 8.8, 2.6 * k, 2.6 * k, '#ffffff'); return b; });
    T.volta = [0, 1, 2].map(f => T.bala[f].swap({ '#3a0420': '#04203a', '#e0104a': '#1070e0', '#ff5a3c': '#30c0ff', '#ffd84a': '#a8f4ff' })); // tiro rebatido
    const R = C.list(['#c02838', '#f0502c', '#ff9828', '#ffe060', '#ffffff']), Fu = C.list(['#6e64a4', '#a49cd0', '#d8d4f0', '#ffffff']); T.boom = [0, 1, 2, 3, 4, 5, 6, 7].map(f => { const n = 52, b = new Bmp(n, n, 26, 26), k = f / 7, r = 11 + 14 * E.outCubic(k); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = x + 0.5 - 26, dy = y + 0.5 - 26, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), q = U.noise(Math.cos(a) * 1.9 + 9, Math.sin(a) * 1.9 + 9 + f * 0.2, 3), e = r * (0.74 + q * 0.5); if (d > e) continue; const m = U.noise(x * 0.17 + 5, y * 0.17 + 9 - f * 0.3, 8), fim = Math.max(0, (k - 0.42) / 0.58); if (m < fim * 0.95) continue; const calor = 1.3 - k * 2.1 + (1 - d / e) * 0.8 + (m - 0.5) * 0.7; b.px[y * n + x] = calor > 0.16 ? D.pick(R, U.clamp01(calor), x, y, 0.8) : D.pick(Fu, U.clamp01(0.62 - (dx + dy * 1.4) / (e * 2.6) + (m - 0.5) * 0.8), x, y, 0.8); } return b; });
    T.fumaca = [5, 8, 11].map(r => { const b = new Bmp(r * 2 + 2, r * 2 + 2, r + 1, r + 1); b.ball(r + 1, r + 1, r, r, C.list(['#8a9cc8', '#c0d0ec', '#ecf4ff', '#ffffff']), { amb: 0.5 }); return b; });
    // clarão de boca e brilho macio
    T.luz = ['#ff70d8', '#60e0ff', '#ffd850'].map(c => { const n = 48, b = new Bmp(n, n, 24, 24); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - 23.5, y - 23.5) / 24; if (d < 1) b.px[y * n + x] = C.mix('#000000', d < 0.24 ? '#ffffff' : c, U.clamp01((1 - d) * (1 - d) * 1.5)); } return b; });
  });

  /* =========================================================
     6. MALHAS EXTRAS
     ========================================================= */
  const olhosB = (o, y, z, e, x = 0) => { for (const s of [-1, 1]) { o.caixa(x + s * e, y, z, e * 1.3, e * 1.35, 0.6, '!#ffffff'); o.caixa(x + s * e * 0.8, y - e * 0.14, z - 0.45, e * 0.62, e * 0.8, 0.4, '!#20141c'); o.caixa(x + s * e * 1.08, y + e * 0.88, z - 0.4, e * 1.7, e * 0.46, 0.8, '!#20141c', { roll: s * 0.42 }); } };
  lote(() => {
    // post-it que voa batendo as duas metades, como borboleta. [cor][quadro 0..3]
    M.postit = [['#ffe24a', '#ffb820'], ['#ff8ac0', '#e84a90'], ['#8af08a', '#38b860'], ['#7ad8ff', '#2a98e0']].map(([c, l]) => [0.15, 0.6, 1.05, 0.6].map(a => obra(o => {
      const ca = Math.cos(a), sa = Math.sin(a), h = 4.2, w = 5.4; for (const s of [-1, 1]) { const x = s * w * ca, z = -w * sa; for (const q of [-1, 1]) { const ex = q > 0 ? s * sa * 0.8 : 0, ez = q > 0 ? ca * 0.8 : 0, P = (X, Y, Z) => [X + ex, Y, Z + ez]; o.face(q < 0 ? c : l, [P(0, h, 0), P(x, h, z), P(x, -h * 0.55, z), P(0, -h * 0.55, 0)], 0, 0, q); o.face(q < 0 ? cla(c, 0.45) : l, [P(0, -h * 0.55, 0), P(x, -h * 0.55, z), P(x * 0.98, -h, z - 1.6), P(0, -h, -1.6)], 0, -0.2, q); } o.face(l, [[x, h, z], [x + s * sa * 0.8, h, z + ca * 0.8], [x + s * sa * 0.8, -h * 0.55, z + ca * 0.8], [x, -h * 0.55, z]], s, 0, 0); o.caixa(s * w * 0.5 * ca, h * 0.86, -w * 0.5 * sa - 0.1, w * 0.98, 1.1, 0.2, l, { yaw: s * a }); } olhosB(o, 0.5, -1.0, 1.15);
    })));
    // chinelo teleguiado (frente = z negativo; gira no eixo z)
    const S = [], B = (r, y) => { for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI + (y < 0 ? Math.PI : 0); S.push([Math.cos(a) * r, y + Math.sin(a) * r]); } }; B(3, 3.2); B(2.3, -3.6); M.chinelo = obra(o => { o.prisma(S, 1.7, '#f03a48', '#8a1424'); o.prisma(S.map(p => [p[0] * 0.84, p[1] * 0.88]), 0.4, '#ffe8b8', '#e0b070', 0, 0, -1); for (const s of [-1, 1]) o.caixa(s * 1.25, 1.6, -1.7, 0.95, 4.4, 1.1, '#30c8e0', { roll: s * 0.5 }); o.caixa(0, 3.6, -1.7, 1, 1, 1.2, '#30c8e0'); });
    M.celula = obra(o => { const X = 7.9, h = 25; for (let i = 0; i < 4; i++) { const a = -i * h, b = a - h, c = i & 1 ? '#8ad4a2' : '#a4e2b6'; o.face(c, [[-X, b, -X], [-X, a, -X], [X, a, -X], [X, b, -X]], 0, 0, -1); o.face(c, [[-X, b, X], [-X, a, X], [-X, a, -X], [-X, b, -X]], -1, 0, 0); o.face(c, [[X, b, X], [X, a, X], [X, a, -X], [X, b, -X]], 1, 0, 0); } o.face('#f8fff9', [[-X, 0, -X], [-X, 0, X], [X, 0, X], [X, 0, -X]], 0, 1, 0); o.face('#1c9a58', [[-X, 0.02, -X - 0.05], [X, 0.02, -X - 0.05], [X, -1.6, -X - 0.05], [-X, -1.6, -X - 0.05]], 0, 0, -1); });
    M.celulaV = { v: M.celula.v, f: M.celula.f.map(q => [q[0] === '#f8fff9' ? '#ffd0d4' : q[0] === '#1c9a58' ? '#ffe040' : q[0] === '#8ad4a2' ? '#d83a58' : '#f05a6c', ...q.slice(1)]) }; // célula de perigo
    M.celulaA = { v: M.celula.v, f: M.celula.f.map(q => [q[0] === '#f8fff9' ? '#fff8c8' : q[0] === '#1c9a58' ? '#b87808' : q[0] === '#8ad4a2' ? '#f0b830' : '#ffd860', ...q.slice(1)]) }; // célula de ouro
    M.marca = obra(o => { for (const [x, z, w, d] of [[0, -7.6, 16, 1], [0, 7.6, 16, 1], [-7.6, 0, 1, 16], [7.6, 0, 1, 16]]) o.caixa(x, 0, z, w, 0.5, d, '!#ff4058'); }); // contorno de célula selecionada
  });
  // palavras: cada letra é uma malha solta (podem girar, desalinhar e quebrar)
  const PAL_ = { SINERGIA: [1.7, 4, ['#fff0a0', '#ffd040', '#ff9a28'], '#a83c10'], META: [3.4, 7, ['#a8ffc8', '#48e080', '#18a860'], '#0c5a48'], KPI: [1.7, 4.4, ['#ffc0e0', '#ff70b0', '#e03a90'], '#701a5a'], FOCO: [3.6, 8, ['#c8f4ff', '#60d0ff', '#2a90f0'], '#123a90'], ALINHAR: [2.1, 4.6, ['#ffffff', '#c8d4ff', '#90a4f0'], '#3a3a90'], MINDSET: [1.7, 4, ['#fff0a0', '#ffd040', '#ff9a28'], '#a83c10'], ENGAJAR: [1.9, 4.2, ['#ffd8c0', '#ff9068', '#f05040'], '#7a1830'], PROATIVO: [1.6, 4, ['#d8ffd0', '#8ae870', '#48b848'], '#1a5a38'], REUNIÃO: [1.75, 3.6, ['#ffffff', '#ffe49a', '#ffb040'], '#a03a18'] };
  M.pal = {}; Object.keys(PAL_).forEach((k, i) => { if (i % 3 === 0) lote(() => Object.keys(PAL_).slice(i, i + 3).forEach(q => { const [px, prof, cor, lado] = PAL_[q]; M.pal[q] = F6.letras(q, px, prof, cor, lado); })); });
  lote(() => {
    // caixa da frase "pense fora da caixa": túnel de papelão por onde se voa
    M.caixa = obra(o => { const c = '#d09a58', d = '#a8743c'; for (const [x, y, w, h] of [[-31, 0, 3, 50], [31, 0, 3, 50], [0, -25, 65, 3], [0, 25, 65, 3]]) o.caixa(x, y, 0, w, h, 60, { all: c, front: d, back: d }); for (const [x, y, w, h, r] of [[-41, 0, 19, 49, 0.5], [41, 0, 19, 49, -0.5]]) o.caixa(x, y, -35, w, h, 1.4, '#e0b070', { yaw: r }); o.caixa(0, 32, -35, 60, 15, 1.4, '#e0b070', { pitch: 0.5 }); o.caixa(0, 25.2, 0, 6, 3.6, 60.4, '#f0d8a0'); });
    M.xicara = M.cafe; M.gota = P3.cyl(0.02, 3.4, 5, '#60e0ff', '#60e0ff', 1.1);
    M.portal = F6.anel(11, 14, 3, 16, ['#ffd24a', '#fff0a0'], '#c07818');
    M.extintor = obra(o => { o.cil(0, 0, 0, 2.6, 8, 8, '#f03a48', '#ff8a80'); o.cil(0, 0.6, 0, 2.75, 2.4, 8, '#f2f5ff'); o.cil(0, 5, 0, 1.1, 2.4, 6, '#2a2c48'); o.caixa(1.6, 6, 0, 4, 0.9, 1, '#2a2c48'); });
  });

  /* ---------- chefe 1: O GRÁFICO DE PIZZA SUPREMO ----------
     8 fatias, cada uma com a cor de um dado do gráfico */
  lote(() => {
    const cs = [COR.amarelo, COR.laranja, COR.vermelho, COR.magenta, COR.roxo, COR.azul, COR.turquesa, COR.verde], pep = [[[0.55, 0.3, 2.1], [0.7, 0.74, 1.8]], [[0.66, 0.5, 2.3]], [[0.5, 0.62, 1.9], [0.72, 0.28, 1.9]], [[0.68, 0.62, 2.1]]];
    M.fatias = cs.map((c, i) => { const m = F6.fatia(27, 4.6, (i / 8) * TAU, ((i + 1) / 8) * TAU, c, { pep: pep[i % 4], massa: '#e8a040' }); m.am = ((i + 0.5) / 8) * TAU; return m; });
    // fatia solta, centrada nela mesma (ataca girando)
    M.fatiaSolta = cs.map((c, i) => { const m = F6.fatia(27, 4.6, -TAU / 16, TAU / 16, c, { pep: pep[i % 4], massa: '#e8a040' }); m.v = m.v.map(p => [p[0] - 16, p[1], p[2]]); return m; });
    M.nucleo = obra(o => { o.bola(0, 0, 1, 9, 12, '#ffd24a', '#ffb428'); o.cil(0, 0, -1.6, 10, 2.4, 14, '#e8a040', '#ffd860', 10, { pitch: Math.PI / 2 }); });
    // rosto: olhos (as pupilas são outra malha), sobrancelhas de azeitona e boca de queijo derretido
    M.olhoP = obra(o => { o.cil(0, 0, 0, 3.6, 1.6, 12, '#ffffff', '#ffffff', 3.4, { pitch: Math.PI / 2 }); }); M.pupila = obra(o => { o.cil(0, 0, 0, 1.7, 1.0, 10, '!#20141c', '!#20141c', 1.6, { pitch: Math.PI / 2 }); o.caixa(-0.5, 0.5, -0.6, 0.8, 0.8, 0.3, '!#ffffff'); });
    M.sobra = obra(o => { o.caixa(0, 0, 0, 7.6, 2.0, 1.8, '#28381c'); o.caixa(0, 0.9, -0.2, 6.4, 0.6, 1.8, '#5a7a30'); });
    M.boca = [0, 1, 2].map(k => obra(o => { const h = [1.4, 4.2, 7.4][k], w = [9, 8.4, 7.6][k], l = []; for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; l.push([Math.cos(a) * w, Math.sin(a) * h]); } o.prisma(l, 1.2, '#5a0c20', '#8a2a14'); for (let i = 0; i < 4; i++) o.prisma([[-w * 0.72 + i * w * 0.48 - 1.1, 0], [-w * 0.72 + i * w * 0.48 + 1.1, 0], [-w * 0.72 + i * w * 0.48, -Math.min(h * 0.62, 2.6)]], 1.0, '#ffffff', '#c8d2ee', 0, 0, -0.7); }));
    M.calabresa = obra(o => { o.cil(0, 0, 0, 2.7, 1.3, 9, '#e03a28', '#f8644a', 2.7, { pitch: Math.PI / 2 }); for (const [x, y] of [[-0.9, 0.8], [1, 0.3], [-0.1, -1.1]]) o.caixa(x, y, -0.7, 0.7, 0.7, 0.3, '!#ffd0a0'); });
    // a imagem da legenda tem o tamanho exato que ocupa na tela (62x84), para as letras saírem inteiras
    M.legenda = obra(o => { o.caixa(0, 0, 0, 33, 44, 2.6, { all: '#4a5890', front: '#f6f8ff', top: '#aab8e8' }); });
    const b = new Bmp(62, 84); b.rect(0, 0, 62, 84, '#f6f8ff'); b.rect(0, 0, 62, 13, '#2a2c48'); b.text('LEGENDA', 31, 3, '#ffffff', { align: 'center' }); [['Reunião', '61%', cs[2]], ['Atas', '27%', cs[1]], ['Café', '12%', cs[0]], ['Trampo', '0%', cs[5]]].forEach(([s, p, c], i) => { const y = 16 + i * 17; b.rect(3, y, 13, 14, '#2a2c48'); b.rect(4, y + 1, 11, 12, c); b.rect(4, y + 1, 11, 3, cla(c, 0.4)); b.text(s, 19, y - 1, '#2a2c48'); b.text(p, 19, y + 7, esc(c, 0.42)); }); b.frame(0, 0, 62, 84, '#2a2c48'); T.legenda = b; F6.CLEG = [cs[2], cs[1], cs[0], cs[5]];
  });
  /* ---------- o elefante na sala (todo mundo vê, ninguém comenta) ---------- */
  lote(() => {
    const c = '#8c9ed8', d = '#a8b8ea', e = '#6474b4', marfim = '#fff4d8', disco = (o, cor, x, y, z, r, n) => { const l = []; for (let i = 0; i < n; i++) l.push([x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r, z]); o.face(cor, l, 0, 0, -1); }; M.elefante = obra(o => {
      o.bola(0, 14, 5, 17, 14, c, c, { sy: 1.05, sz: 0.9 }); o.bola(0, 38, -5, 12, 14, c, c, { sy: 0.95 });
      for (const l of [-1, 1]) { o.bola(l * 16.5, 40, 0, 10.5, 12, c, c, { sz: 0.22, yaw: l * -0.35 }); o.bola(l * 16.3, 39.4, -1.5, 7.4, 10, '#e88ab8', '#e88ab8', { sz: 0.2, yaw: l * -0.35 }); }
      [[33, -16.4, 4.4, 0.5], [27.6, -19, 3.9, 0.28], [22, -20.4, 3.5, 0.16], [16.6, -21.4, 3.1, 0.2], [11.6, -23.2, 2.8, 0.6], [8.4, -27, 2.6, 1.25]].forEach(([y, z, r, p], i) => o.cil(0, y, z, r, 6.6, 9, i & 1 ? d : c, i & 1 ? d : c, r + 0.4, { pitch: p }));
      for (const l of [-1, 1]) { o.cil(l * 5.6, 28.6, -17.6, 0.5, 8, 7, marfim, marfim, 1.5, { pitch: 0.75, roll: l * 0.18 }); o.cil(l * 13.6, 11, -11, 4.6, 16, 9, c, c, 4.2, { pitch: 0.75 }); o.cil(l * 13.6, 5.2, -17, 5, 3.4, 9, e, e, 4.8, { pitch: 0.75 }); o.bola(l * 5, 42, -15.2, 2.5, 9, '!#ffffff', '!#ffffff', { sz: 0.6 }); disco(o, '!#20141c', l * 4.6, 41.7, -16.9, 1.35, 8); disco(o, '!#ffffff', l * 4.6 - 0.5, 42.3, -17.05, 0.45, 5); o.caixa(l * 5.2, 45.6, -14.8, 5, 1.1, 1.2, e, { roll: l * -0.32 }); }
      o.prisma([[-2.2, 26], [2.2, 26], [3.4, 13], [0, 8.6], [-3.4, 13]], 1.4, COR.vermelho, '#8a1428', 0, 0, -11.6, { pitch: -0.12 }); // gravata: está em horário comercial
    });
    M.chapeu = obra(o => { o.cil(0, 5, 0, 5.4, 10, 10, COR.magenta, COR.amarelo, 0.3); o.cil(0, 0.6, 0, 6, 1.4, 10, COR.amarelo, COR.amarelo, 5.8); o.bola(0, 10.4, 0, 1.7, 7, '#ffffff'); });
  });
  /* ---------- balões de festa da firma, puxando faixas sobre o vale ---------- */
  lote(() => {
    M.balao = [[COR.magenta, '#ffd0e8'], [COR.laranja, '#ffe8c0'], [COR.turquesa, '#d8fbff'], [COR.vermelho, '#ffd8d0']].map(([a, b]) => obra(o => { o.bola(0, 16, 0, 11, 12, a, b, { sy: 1.08 }); o.cil(0, 5, 0, 2.6, 4, 8, a, a, 6.2); for (const x of [-1, 1]) o.caixa(x * 2, 0.4, 0, 0.5, 6, 0.5, '#8a5c2c'); o.caixa(0, -3.6, 0, 6, 4, 5, { all: '#c08848', top: '#6a4018', front: '#d8a460' }); }));
    T.faixa = [['CRESÇA!', COR.azul], ['CRESÇA MAIS!', COR.verde], ['MAIS UM POUQUINHO!', COR.laranja], ['ESTRANHO... CAIU.', COR.vermelho]].map(([s, c]) => { const w = KA.font.width(s) + 14, b = new Bmp(w, 17); b.rect(0, 0, w, 17, '#ffffff'); b.rect(0, 0, w, 3, c); b.rect(0, 14, w, 3, c); b.text(s, w / 2, 5, esc(c, 0.35), { align: 'center' }); b.frame(0, 0, w, 17, '#2a2c48'); return b; });
  });
  /* ---------- chefe 2: SLIDE 1 de 9.999 (telão) ----------
     a imagem da tela (168x96) é montada quadro a quadro em fase6.js */
  lote(() => {
    // telaoOco: a mesma moldura sem o fundo, para dar para passar por dentro no ataque TELA CHEIA
    [M.telao, M.telaoOco] = [0, 1].map(oco => obra(o => { const c = '#4a4e78', d = '#2e3052'; if (!oco) o.caixa(0, 0, 2.4, 92, 56, 3, { all: d, front: '#0c0c1c' }); for (const [x, y, w, h] of [[0, 27, 92, 4], [0, -27, 92, 4], [-45, 0, 4, 58], [45, 0, 4, 58]]) o.caixa(x, y, 0, w, h, 5, { all: c, top: '#8a90c4', front: '#6a70a4' }); for (const x of [-36, 36]) { o.caixa(x, -36, 2, 4, 16, 4, d); o.caixa(x, -44, 2, 16, 3, 10, c); } o.cil(0, 32, 0, 5, 7, 8, d, '#6a70a4', 4); }));
    M.lampada = obra(o => { o.bola(0, 0, 0, 3.4, 10, '!#ff4058', '!#ff7a80'); });
    const w = 168, h = 96, base = (cor, fn) => { const b = new Bmp(w, h); b.rect(0, 0, w, h, '#fbfcff'); b.rect(0, 0, w, 16, cor); b.rect(0, 16, w, 2, esc(cor, 0.3)); fn(b); b.text('Slide 1 de 9.999', w - 5, h - 10, '#8a94b0', { align: 'right' }); return b; };
    T.tela = {
      capa: (() => { const b = new Bmp(w, h); b.gradV(0, 0, w, h, ['#3a2a90', '#6a3ab8', '#b04ac0'], { steps: 14 }); for (let i = 0; i < 6; i++) b.poly([[i * 34 - 20, h], [i * 34 + 4, h], [i * 34 + 44, 0], [i * 34 + 20, 0]], (x, y) => (D.on(x, y, 0.2) ? C.of('#e080d8') : 0)); b.text('Slide 1 de 9.999', w - 5, h - 10, '#e8c8ff', { align: 'right' }); b.text('ALINHAMENTO DO ALINHAMENTO', w / 2, 8, '#ffe49a', { align: 'center', shadow: '#2a1468' }); return b; })(),
      grafico: base(COR.azul, b => { b.text('RESULTADOS DO TRIMESTRE', 6, 4, '#ffffff'); b.rect(10, 22, 2, 62, TI); b.rect(10, 83, 150, 2, TI); for (let i = 1; i < 4; i++) b.rect(12, 83 - i * 16, 148, 1, '#d4daf0'); }),
      duvidas: base(COR.laranja, b => { b.text('ALGUMA DÚVIDA?', 6, 4, '#ffffff'); for (let i = 0; i < 9; i++) b.text('?', 14 + ((i * 53) % 140), 24 + ((i * 29) % 50), ['#ffd8b0', '#ffe8d0'][i & 1], { scale: 2 }); }),
      cafe: base(COR.verde, b => { b.text('COFFEE BREAK', 6, 4, '#ffffff'); b.text('5 minutos', w / 2, 74, '#5a648a', { align: 'center' }); }),
      cheia: (() => { const b = new Bmp(w, h); b.gradV(0, 0, w, h, ['#140a3a', '#2a1a78', '#4a3ac0'], { steps: 14 }); for (let i = 0; i < 9; i++) { const k = i / 9; b.frame(Math.round(k * 74), Math.round(14 + k * 32), Math.round(w - k * 148), Math.round(h - 28 - k * 62), hex(C.mix('#6a5ae0', '#2a1a78', k))); } b.rect(0, 0, w, 14, COR.vermelho); b.text('MODO TELA CHEIA', w / 2, 4, '#ffffff', { align: 'center' }); b.text('para sair, use o ESC', w / 2, 19, '#a8ffc8', { align: 'center' }); return b; })(),
      fim: (() => { const b = new Bmp(w, h); b.gradV(0, 0, w, h, ['#ffe070', '#ffb040', '#ff7a40'], { steps: 12 }); b.text('OBRIGADO!', w / 2, 14, '#ffffff', { align: 'center', scale: 2, shadow: '#a03a18' }); b.text('(palmas)', w / 2, 80, '#7a2a10', { align: 'center' }); return b; })(),
      erro: (() => { const b = new Bmp(w, h); b.rect(0, 0, w, h, '#1c2ad0'); b.text(':(', 14, 14, '#ffffff', { scale: 3 }); b.text('A reunião encontrou um', 14, 46, '#ffffff'); b.text('problema: *você*.', 14, 58, '#ffffff'); b.text('0% concluída', 14, 76, '#a8b4ff'); return b; })(),
    };
    T.quadro = new Bmp(w, h); T.quadro.vivo = true; // tela montada em tempo real
  });

  /* ---------- Kinhu: todos os quadros de voo ---------- */
  F6.BK = [-40, -30, -20, -10, 0, 10, 20, 30, 40]; F6.PT = [-10, 10, 28]; T.voo = [[], [], []]; T.giro = []; T.susto = [];
  lote(() => { F6.sentado({ w: 44, s: 0.6 }); }); // esquenta o modelo: a primeira foto de verdade fica leve
  F6.PT.forEach((p, j) => F6.BK.forEach((r, i) => lote(() => { T.voo[j][i] = F6.sentado({ yaw: 180 - r * 0.45, pitch: p, roll: r, pose: { head: [-r * 0.3, -5 + (p - 12) * 0.3, -r * 0.45] } }); })));
  for (let i = 0; i < 12; i++) lote(() => { T.giro[i] = F6.sentado({ yaw: 180 + i * 30, pitch: 10, roda: i * 0.5, pose: { aR: [10, 90, 4], aL: [10, 90, 4], face: { mouth: 'scream', eyes: 'wide', brow: 0.7 } } }); });
  for (let i = 0; i < 2; i++) lote(() => { T.susto[i] = F6.sentado({ yaw: 180 + (i ? 14 : -14), pitch: 10, roll: i ? 16 : -16, pose: { aR: [20, i ? 150 : 60, 20], aL: [20, i ? 60 : 150, 20], lR: [84, 26, i ? 20 : 80], lL: [84, 26, i ? 80 : 20] } }); });

  /* ---------- Dona Vera: três anos de reunião, barba de post-its ---------- */
  const PT = ['#ffe24a', '#ff9ac8', '#8af08a', '#7ad8ff', '#ffb050'].map(c => mat(C.ramp(c, 4, { dark: 0.2, light: 0.1 }), { prio: 1.5, dither: 0.2 }));
  F6.veraLook = () => { if (T.vl) return T.vl; const L = T.vl = Object.assign({}, KA.look.vera), f = KA.look.vera.headFn; delete L._full; L.headFn = (m, l, F, Q) => { if (f) f(m, l, F, Q); if (F.livre) return; const r = U.rng(12); for (let j = 0; j < 5; j++) for (let i = -3; i <= 3; i++) { if (Math.abs(i) > 3 - (j > 2 ? j - 2 : 0)) continue; m.part(); m.push().tr(i * 2.0 + (j & 1) * 0.9, -4.0 - j * 2.2, 7.4 - Math.abs(i) * 0.75 + j * 0.25).ry(i * 9).rz(r() * 30 - 15).rx(-10); m.box(0, 0, 0, 3.5, 3.5, 0.4, PT[(i + 3 + j * 2) % 5]); m.pop(); } m.part(); m.push().tr(2.6, 6.8, 6.4).rx(-30).rz(14); m.box(0, 0, 0, 3.6, 3.6, 0.4, PT[1]); m.pop(); }; return L; };
  F6.vera = (o = {}) => F6.sentado({ look: F6.veraLook(), semFoguete: true, semChinelo: true, alt: 10, s: o.s || 2.1, w: o.w || 128, yaw: o.yaw || 0, pitch: 4, pose: Object.assign({ armK: 1, y: -2, lean: 4, lR: [84, 6, 84], lL: [84, 6, 84], aR: [34, 10, 60], aL: [34, 10, 60], head: [0, 4, 0], face: { eyes: 'half', mouth: 'flat', brow: 0.6 } }, o.pose) });
  T.vera = {}; [['cansada', {}], ['fala', { face: { eyes: 'half', mouth: 'open', brow: 0.6 } }], ['susto', { head: [0, -4, 0], face: { eyes: 'wide', mouth: 'scream', brow: 0.9 }, aR: [60, 50, 90], aL: [60, 50, 90] }], ['feliz', { head: [0, -6, 0], aR: [20, 150, 12], aL: [20, 150, 12], face: { eyes: 'happy', mouth: 'open', livre: true } }]].forEach(([n, p]) => lote(() => { T.vera[n] = F6.vera({ pose: p }); }));

  /* ---------- figurinhas do álbum ---------- */
  KA.phases[5].figs = [{ nome: 'CADEIRA TURBO', desc: 'Dois extintores e nenhuma vistoria.' }, { nome: 'CLIPE FORA DA LEI', desc: 'Prendia papel. Agora prende gente.' }, { nome: 'BARBA DE POST-IT', desc: 'Dona Vera, ano 3 da mesma reunião.' }];
  const fig = (i, cores, fn) => KA.art.def('fig:5:' + i, () => { const b = new Bmp(56, 64); b.gradV(0, 0, 56, 64, cores, { steps: 10 }); const c = C.light(cores[1], 0.35); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + 0.1, a2 = a + 0.26; b.poly([[28, 34], [28 + Math.cos(a) * 60, 34 + Math.sin(a) * 60], [28 + Math.cos(a2) * 60, 34 + Math.sin(a2) * 60]], (x, y) => (D.on(x, y, 0.5) ? c : 0)); } fn(b); return b; });
  fig(0, ['#2a50c8', '#4a90f0', '#c0e8ff'], b => { for (const x of [9, 47]) for (let i = 0; i < 4; i++) b.ellipse(x + (i & 1), 46 + i * 5, 4 + i, 3 + i * 0.6, i & 1 ? '#ffffff' : '#dcecff'); const s = F6.sentado({ yaw: 24, pitch: 8, s: 1.12, w: 90, roll: -8, pose: { face: { mouth: 'scream', eyes: 'wide', brow: 0.7 } } }); b.paste(s, 28 - s.ox, 36 - s.oy); });
  fig(1, ['#7a1430', '#e04a50', '#ffd0a0'], b => { const A = mat(C.ramp('#2f7ff0', 6), { gloss: 0.6, shine: 14, dither: 0.4 }), K = mat(['#20141c'], { flat: true, prio: 2.4, noLine: true }), Q = mat(['#c8d4f0', '#ffffff', '#ffffff'], { prio: 1.6, noLine: true, amb: 0.3 }), P = [[2.2, -2.4], [2.2, 2.9], ...F6.arco(0, 2.9, 2.2, 2.1, 0, 180, 7).slice(1), [-2.2, -3.3], ...F6.arco(-0.4, -3.3, 1.8, 1.8, 180, 360, 6).slice(1), [1.4, 2.4], ...F6.arco(0.15, 2.4, 1.25, 1.25, 0, 180, 5).slice(1), [-1.1, -1.9]]; const s = KA.photo(m => { m.sc(4.6); for (let i = 0; i + 1 < P.length; i++) { if (i % 9 === 0) m.part(); m.limb(P[i][0], P[i][1], i * 0.02, P[i + 1][0], P[i + 1][1], i * 0.02, 0.52, 0.52, A, { id: m.pid }); } for (const q of [-1, 1]) { m.part(); m.ball(q * 1.0, 1.7, 1.0, [0.95, 1.0, 0.6], Q); m.ball(q * 0.8, 1.6, 1.5, [0.42, 0.5, 0.3], K); m.part(); m.limb(q * 0.2, 2.5, 1.4, q * 2.0, 3.2, 1.2, 0.26, 0.22, K); } }, { w: 60, h: 66, ox: 30, oy: 33, s: 1, yaw: -14, pitch: 4 }); b.paste(s, -2, 0); });
  fig(2, ['#1a6a7a', '#38b0a8', '#fff0c0'], b => { const s = KA.human.head(F6.veraLook(), { eyes: 'half', mouth: 'flat', brow: 0.7 }, { w: 56, h: 64, s: 2.15, yaw: -14, ox: 28, oy: 27, head: [0, 2, 0] }); b.paste(s); });
})(typeof window !== 'undefined' ? window : globalThis);
