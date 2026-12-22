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
  F6.placa = (b, x, y, z, w, h, yaw = 0, pitch = 0, roll = 0, o = NADA) => {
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
        if (iz <= zb[i]) continue; zb[i] = iz; if (iz <= izm) { fb[i] = FC; continue; }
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
      const e = 1 - i / cores.length, wa = Math.max(0.5 + (cores.length - 1 - i) * 0.5, ra * sa * e), wb = Math.max(0.5 + (cores.length - 1 - i) * 0.5, rb * sb * e), qa = 1 / az, qb = 1 / bz; let c = C.of(cor) | 0; if (fk) c = mixPx(c, FC, fk);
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
/* (continua: a parte 5 vem a seguir) */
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
