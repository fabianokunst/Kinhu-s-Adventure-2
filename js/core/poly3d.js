'use strict';
/* =========================================================
   P3: polígonos 3D em tempo real no estilo do chip SuperFX
   (Star Fox): faces de cor chapada, luz por face e pontilhado
   entre tons, com z-buffer. Mundo: x direita, y cima, z frente.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, B4 = KA.D.B4, W = KA.W, H = KA.H, g = KA.gfx;
  const zb = new Float32Array(W * H);          // guarda 1/z (maior = mais perto)
  const NEAR = 1;
  let cam = null, R = null, fog = null, light = [-0.4, 0.8, -0.45], amb = 0.34;

  const mulM = (a, b) => [a[0] * b[0] + a[1] * b[3] + a[2] * b[6], a[0] * b[1] + a[1] * b[4] + a[2] * b[7], a[0] * b[2] + a[1] * b[5] + a[2] * b[8], a[3] * b[0] + a[4] * b[3] + a[5] * b[6], a[3] * b[1] + a[4] * b[4] + a[5] * b[7], a[3] * b[2] + a[4] * b[5] + a[5] * b[8], a[6] * b[0] + a[7] * b[3] + a[8] * b[6], a[6] * b[1] + a[7] * b[4] + a[8] * b[7], a[6] * b[2] + a[7] * b[5] + a[8] * b[8]];
  const rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
  const ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
  const rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
  const ramps = new Map();
  const rampOf = c => { if (Array.isArray(c)) return c._r || (c._r = c.map(C.of)); let r = ramps.get(c); if (!r) { r = C.ramp(c, 6, { dark: 0.42, light: 0.13, mid: 4 }); ramps.set(c, r); } return r; };

  // preenche triângulo já projetado: v = [x, y, 1/z]
  function fillTri(a, b, c, c0, c1, th) {
    if (a[1] > b[1]) { const t = a; a = b; b = t; } if (b[1] > c[1]) { const t = b; b = c; c = t; } if (a[1] > b[1]) { const t = a; a = b; b = t; }
    const y0 = Math.max(0, Math.ceil(a[1] - 0.5)), y1 = Math.min(H - 1, Math.ceil(c[1] - 0.5) - 1);
    if (y0 > y1) return;
    const den = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(den) < 1e-7) return;
    const dzdx = ((b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1])) / den, dzdy = ((c[2] - a[2]) * (b[0] - a[0]) - (b[2] - a[2]) * (c[0] - a[0])) / den;
    const fb = g.fb, kac = (c[0] - a[0]) / (c[1] - a[1] || 1e-9), kab = (b[0] - a[0]) / (b[1] - a[1] || 1e-9), kbc = (c[0] - b[0]) / (c[1] - b[1] || 1e-9);
    for (let y = y0; y <= y1; y++) {
      const yy = y + 0.5; let xa = a[0] + (yy - a[1]) * kac, xb = yy < b[1] ? a[0] + (yy - a[1]) * kab : b[0] + (yy - b[1]) * kbc;
      if (xa > xb) { const t = xa; xa = xb; xb = t; }
      const x0 = Math.max(0, Math.ceil(xa - 0.5)), x1 = Math.min(W - 1, Math.ceil(xb - 0.5) - 1);
      let z = a[2] + (x0 + 0.5 - a[0]) * dzdx + (yy - a[1]) * dzdy, di = y * W + x0; const br = (y & 3) * 4;
      for (let x = x0; x <= x1; x++, di++, z += dzdx) if (z > zb[di]) { zb[di] = z; fb[di] = B4[br + (x & 3)] < th ? c1 : c0; }
    }
  }
  const P3 = KA.P3 = {
    zb, rampOf, rx, ry, rz, mulM,
    /* começa um quadro 3D. cam = {x,y,z, yaw, pitch, roll (radianos), f: distância focal em px, cx, cy}
       o = { fog: {c, near, far}, light: [x,y,z] (de onde vem a luz), amb } */
    begin(camera, o = {}) {
      cam = Object.assign({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, f: 260, cx: W / 2, cy: H / 2 }, camera);
      R = mulM(mulM(rz(-cam.roll), rx(cam.pitch)), ry(-cam.yaw)); zb.fill(0); fog = o.fog ? { c: C.of(o.fog.c), near: o.fog.near, far: o.fog.far } : null;
      const l = o.light || [-0.4, 0.8, -0.45], n = Math.hypot(...l); light = l.map(v => v / n); amb = o.amb === undefined ? 0.34 : o.amb;
      return cam;
    },
    // ponto do mundo → visão da câmera [x, y, z]
    view(x, y, z) { x -= cam.x; y -= cam.y; z -= cam.z; return [R[0] * x + R[1] * y + R[2] * z, R[3] * x + R[4] * y + R[5] * z, R[6] * x + R[7] * y + R[8] * z]; },
    // ponto do mundo → tela {x, y, s (px por unidade), d} ou null se atrás
    project(x, y, z) { const v = P3.view(x, y, z); if (v[2] < NEAR) return null; const s = cam.f / v[2]; return { x: cam.cx + v[0] * s + g.ox, y: cam.cy - v[1] * s + g.oy, s, d: v[2] }; },
    // polígono convexo do mundo. ramp = rampa ou cor base; o = {glow: true (sem luz), two: true (dois lados), lit: 0..1 (luz fixa), flash: [cor,k]}
    poly(pts, color, o = {}) {
      const v = pts.map(p => P3.view(p[0], p[1], p[2]));
      let ax = pts[1][0] - pts[0][0], ay = pts[1][1] - pts[0][1], az = pts[1][2] - pts[0][2], bx = pts[2][0] - pts[0][0], by = pts[2][1] - pts[0][1], bz = pts[2][2] - pts[0][2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const facing = nx * (pts[0][0] - cam.x) + ny * (pts[0][1] - cam.y) + nz * (pts[0][2] - cam.z);
      if (facing > 0) { if (!o.two) return; nx = -nx; ny = -ny; nz = -nz; }
      P3._draw(v, rampOf(color), o.glow ? 1 : o.lit !== undefined ? o.lit : U.clamp01(amb + (1 - amb) * (0.5 + 0.5 * (nx * light[0] + ny * light[1] + nz * light[2]))), o);
    },
    _draw(v, ramp, lit, o) {
      // recorte no plano próximo
      let inn = 0; for (const p of v) if (p[2] >= NEAR) inn++;
      if (!inn) return;
      if (inn < v.length) { const out = []; for (let i = 0; i < v.length; i++) { const a = v[i], b = v[(i + 1) % v.length], ia = a[2] >= NEAR, ib = b[2] >= NEAR; if (ia) out.push(a); if (ia !== ib) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); } } v = out; if (v.length < 3) return; }
      const n = ramp.length, f = lit * (n - 1), i = Math.min(n - 1, Math.floor(f)); let c0 = ramp[i], c1 = ramp[Math.min(n - 1, i + 1)], th = (f - i) * 16;
      if (o.flash) { c0 = C.mix(c0, o.flash[0], o.flash[1]); c1 = C.mix(c1, o.flash[0], o.flash[1]); }
      if (fog) { let d = 0; for (const p of v) d += p[2]; d /= v.length; const k = U.clamp01((d - fog.near) / (fog.far - fog.near)); if (k >= 1 && !o.noCull) return; if (k > 0) { c0 = C.mix(c0, fog.c, k); c1 = C.mix(c1, fog.c, k); } }
      const q = v.map(p => { const s = cam.f / p[2]; return [cam.cx + p[0] * s + g.ox, cam.cy - p[1] * s + g.oy, 1 / p[2]]; });
      for (let k = 1; k + 1 < q.length; k++) fillTri(q[0], q[k], q[k + 1], c0, c1, th);
    },
    /* malha: { v: [[x,y,z]...], f: [[cor, i0, i1, i2, ...]...] } (faces no sentido horário vistas de fora).
       t = { x,y,z, yaw, pitch, roll, s | sx,sy,sz }; o = { glow, flash:[cor,k], recolor: fn(cor)=>cor, two } */
    mesh(m, t = {}, o = {}) {
      const M = mulM(mulM(ry(t.yaw || 0), rx(t.pitch || 0)), rz(t.roll || 0)), sx = t.sx === undefined ? (t.s === undefined ? 1 : t.s) : t.sx, sy = t.sy === undefined ? (t.s === undefined ? 1 : t.s) : t.sy, sz = t.sz === undefined ? (t.s === undefined ? 1 : t.s) : t.sz;
      const X = t.x || 0, Y = t.y || 0, Z = t.z || 0;
      const w = m.v.map(p => { const x = p[0] * sx, y = p[1] * sy, z = p[2] * sz; return [M[0] * x + M[1] * y + M[2] * z + X, M[3] * x + M[4] * y + M[5] * z + Y, M[6] * x + M[7] * y + M[8] * z + Z]; });
      const v = w.map(p => P3.view(p[0], p[1], p[2]));
      for (const f of m.f) {
        const a = w[f[1]], b = w[f[2]], c = w[f[3]];
        let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        if (nx * (a[0] - cam.x) + ny * (a[1] - cam.y) + nz * (a[2] - cam.z) > 0) { if (!o.two && !m.two) continue; nx = -nx; ny = -ny; nz = -nz; }
        const pts = []; for (let i = 1; i < f.length; i++) pts.push(v[f[i]]);
        P3._draw(pts, rampOf(o.recolor ? o.recolor(f[0]) : f[0]), o.glow || m.glow ? 1 : U.clamp01(amb + (1 - amb) * (0.5 + 0.5 * (nx * light[0] + ny * light[1] + nz * light[2]))), o);
      }
    },
    // sprite que respeita a profundidade. hWorld = altura em unidades do mundo (âncora do Bmp cai no ponto)
    sprite(b, x, y, z, hWorld, o = {}) {
      const p = P3.project(x, y, z); if (!p) return null; const s = (hWorld * p.s) / b.h, iz = 1 / p.d, fb = g.fb;
      const w = b.w * s, h = b.h * s, dx = Math.round(p.x - (o.flip ? b.w - b.ox : b.ox) * s), dy = Math.round(p.y - b.oy * s), x0 = Math.max(0, dx), x1 = Math.min(W, Math.round(dx + w)), y0 = Math.max(0, dy), y1 = Math.min(H, Math.round(dy + h));
      const tc = o.tint ? C.of(o.tint[0]) : 0, tk = o.tint ? (o.tint[1] * 256) | 0 : 0, al = o.alpha === undefined ? 256 : (o.alpha * 256) | 0; let fk = 0; if (fog && !o.noFog) fk = (U.clamp01((p.d - fog.near) / (fog.far - fog.near)) * 256) | 0;
      for (let j = y0; j < y1; j++) { const v = Math.min(b.h - 1, ((j + 0.5 - dy) / s) | 0) * b.w; for (let i = x0; i < x1; i++) { const u = Math.min(b.w - 1, ((i + 0.5 - dx) / s) | 0); let c = b.px[v + (o.flip ? b.w - 1 - u : u)]; if (!c) continue; const di = j * W + i; if (iz < zb[di]) continue; if (al === 256) zb[di] = iz; if (tk) c = g.mixPx(c, tc, tk); if (fk) c = g.mixPx(c, fog.c, fk); fb[di] = al === 256 ? c : g.mixPx(fb[di], c, al); } }
      return p;
    },
    // linha 3D (laser, grade)
    line(a, b, color, th = 1) { let v = [P3.view(...a), P3.view(...b)]; if (v[0][2] < NEAR && v[1][2] < NEAR) return; if (v[0][2] < NEAR) v = [v[1], v[0]]; if (v[1][2] < NEAR) { const t = (NEAR - v[0][2]) / (v[1][2] - v[0][2]); v[1] = v[0].map((q, i) => q + (v[1][i] - q) * t); } const q = v.map(p => [cam.cx + (p[0] * cam.f) / p[2] + g.ox, cam.cy - (p[1] * cam.f) / p[2] + g.oy, 1 / p[2]]); const n = Math.min(900, Math.ceil(Math.max(Math.abs(q[0][0] - q[1][0]), Math.abs(q[0][1] - q[1][1])))) || 1, c = C.of(color); for (let i = 0; i <= n; i++) { const t = i / n, x = Math.round(q[0][0] + (q[1][0] - q[0][0]) * t), y = Math.round(q[0][1] + (q[1][1] - q[0][1]) * t), z = q[0][2] + (q[1][2] - q[0][2]) * t; for (let k = 0; k < th; k++) for (let l = 0; l < th; l++) { const X = x + l, Y = y + k; if (X >= 0 && Y >= 0 && X < W && Y < H && z >= zb[Y * W + X]) g.fb[Y * W + X] = c; } } },

    /* ---------- fábricas de malhas ---------- */
    // caixa centrada; cores: uma cor ou {top,bottom,front,back,left,right,all}. front = lado que olha para a câmera (z negativo)
    box(w, h, d, col) {
      const X = w / 2, Y = h / 2, Z = d / 2, k = n => (typeof col === 'object' && !Array.isArray(col) ? col[n] || col.all : col);
      return P3.orient({ v: [[-X, -Y, -Z], [X, -Y, -Z], [X, Y, -Z], [-X, Y, -Z], [-X, -Y, Z], [X, -Y, Z], [X, Y, Z], [-X, Y, Z]], f: [[k('front'), 0, 3, 2, 1], [k('back'), 5, 6, 7, 4], [k('top'), 3, 7, 6, 2], [k('bottom'), 0, 1, 5, 4], [k('left'), 4, 7, 3, 0], [k('right'), 1, 2, 6, 5]] });
    },
    // cilindro/cone/prisma no eixo Y. r2 = raio do topo
    cyl(r, h, n, col, capCol = col, r2 = r) { const v = [], f = []; for (let i = 0; i < n; i++) { const a = (i / n) * U.TAU; v.push([Math.cos(a) * r, -h / 2, Math.sin(a) * r], [Math.cos(a) * r2, h / 2, Math.sin(a) * r2]); } const top = [capCol], bot = [capCol]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push([Array.isArray(col) && Array.isArray(col[0]) ? col[i % col.length] : col, i * 2, i * 2 + 1, j * 2 + 1, j * 2]); top.push(i * 2 + 1); bot.push(i * 2); } f.push(top, bot); return P3.orient({ v, f }); },
    // esfera facetada
    ball(r, n, col, col2 = col) { const v = [], f = [], m = Math.max(3, n >> 1); for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const t = (j / m) * Math.PI, a = (i / n) * U.TAU; v.push([Math.sin(t) * Math.cos(a) * r, Math.cos(t) * r, Math.sin(t) * Math.sin(a) * r]); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, a = j * n + i, b = j * n + k, c = (j + 1) * n + k, d = (j + 1) * n + i, cc = (i + j) & 1 ? col2 : col; if (j === 0) f.push([cc, a, c, d]); else if (j === m - 1) f.push([cc, a, b, d]); else f.push([cc, a, b, c, d]); } return P3.orient({ v, f }); },
    // fatia de pizza (gráfico!): ângulos em radianos, eixo Y
    pie(r, h, a0, a1, col, sideCol = col) { const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 0.35)), v = [[0, -h / 2, 0], [0, h / 2, 0]], f = [], top = [col, 1], bot = [sideCol, 0]; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; v.push([Math.cos(a) * r, -h / 2, Math.sin(a) * r], [Math.cos(a) * r, h / 2, Math.sin(a) * r]); top.push(3 + i * 2); bot.push(2 + i * 2); } for (let i = 0; i < n; i++) f.push([sideCol, 2 + i * 2, 3 + i * 2, 5 + i * 2, 4 + i * 2]); f.push(top, bot, [sideCol, 0, 1, 3, 2], [sideCol, 0, 1, 3 + n * 2, 2 + n * 2]); return P3.orient({ v, f }, [Math.cos((a0 + a1) / 2) * r * 0.5, 0, Math.sin((a0 + a1) / 2) * r * 0.5]); },
    // perfil 2D [[x,y]...] CONVEXO extrudado em z
    extrude(pts, d, col, sideCol = col) { const n = pts.length, v = [], f = [], a = [col], b = [col]; pts.forEach(p => v.push([p[0], p[1], -d / 2], [p[0], p[1], d / 2])); for (let i = 0; i < n; i++) { a.push(i * 2); b.push(i * 2 + 1); const j = (i + 1) % n; f.push([sideCol, i * 2, i * 2 + 1, j * 2 + 1, j * 2]); } f.push(a, b); return P3.orient({ v, f }); },
    // palavra em blocos 3D (usa a fonte 5x7). px = tamanho de cada bloco
    word(str, px, depth, col, sideCol = col) { const parts = []; let x = 0; for (const ch of str) { const r = KA.font.rows(ch); if (!r) { x += px * 3; continue; } let w = 0; for (let y = 0; y < 7; y++) { let c = 0; while (c < 5) { if (r[y] & (16 >> c)) { let e = c; while (e < 5 && r[y] & (16 >> e)) e++; parts.push([P3.box((e - c) * px, px, depth, { all: sideCol, front: col, back: col }), x + ((c + e) / 2) * px, (3 - y) * px, 0]); w = Math.max(w, e); c = e; } else c++; } } x += (w + 1) * px; } return P3.join(parts.map(([m, a, b, c]) => [m, a - (x - px) / 2, b, c])); },
    // junta malhas: [[malha, x, y, z, {yaw,pitch,roll,s}?], ...]
    join(list) { const v = [], f = []; for (const [m, x, y, z, t] of list) { const o = v.length, M = t ? mulM(mulM(ry(t.yaw || 0), rx(t.pitch || 0)), rz(t.roll || 0)) : null, s = t && t.s ? t.s : 1; for (const p of m.v) { const q = p.map(k => k * s); v.push(M ? [M[0] * q[0] + M[1] * q[1] + M[2] * q[2] + x, M[3] * q[0] + M[4] * q[1] + M[5] * q[2] + y, M[6] * q[0] + M[7] * q[1] + M[8] * q[2] + z] : [q[0] + x, q[1] + y, q[2] + z]); } for (const q of m.f) f.push([q[0], ...q.slice(1).map(i => i + o)]); } return { v, f }; },
    // acerta a ordem dos vértices para todas as faces olharem para fora (sólidos convexos)
    orient(m, ctr = [0, 0, 0]) { for (const q of m.f) { const a = m.v[q[1]], b = m.v[q[2]], c = m.v[q[3]], nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let mx = 0, my = 0, mz = 0; const n = q.length - 1; for (let i = 1; i <= n; i++) { mx += m.v[q[i]][0] / n; my += m.v[q[i]][1] / n; mz += m.v[q[i]][2] / n; } if (nx * (mx - ctr[0]) + ny * (my - ctr[1]) + nz * (mz - ctr[2]) < 0) { const r = q.slice(1).reverse(); for (let i = 0; i < r.length; i++) q[i + 1] = r[i]; } } return m; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
