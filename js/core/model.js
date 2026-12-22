'use strict';
/* =========================================================
   Model: modelador 3D que vira SPRITE em pixel art.
   Mesma ideia do Donkey Kong Country: o personagem é montado
   com formas 3D (bolas, membros, caixas, perfis) e "fotografado"
   de qualquer ângulo. A saída é quantizada em rampas de cor,
   com contorno e linhas internas, para parecer pixel art.

   Eixos do modelo: x = direita, y = cima, z = para o observador.
   yaw 0 = de frente, 90 = virado para a direita, 180 = de costas.
   pitch > 0 = câmera olhando de cima. Ângulos em GRAUS.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, Bmp = KA.Bmp, RAD = Math.PI / 180;

  // material: ramp escura→clara. prio alto faz detalhes finos sobreviverem em sprites pequenos
  KA.mat = (ramp, o = {}) => Object.assign({ ramp: Array.isArray(ramp) ? ramp.map(C.of) : C.ramp(ramp, o.n || 5, o), prio: 1, dither: 0.5, amb: 0.0, gloss: 0, flat: false }, o);

  const mul = (a, b) => [ // matrizes 3x4
    a[0] * b[0] + a[1] * b[4] + a[2] * b[8], a[0] * b[1] + a[1] * b[5] + a[2] * b[9], a[0] * b[2] + a[1] * b[6] + a[2] * b[10], a[0] * b[3] + a[1] * b[7] + a[2] * b[11] + a[3],
    a[4] * b[0] + a[5] * b[4] + a[6] * b[8], a[4] * b[1] + a[5] * b[5] + a[6] * b[9], a[4] * b[2] + a[5] * b[6] + a[6] * b[10], a[4] * b[3] + a[5] * b[7] + a[6] * b[11] + a[7],
    a[8] * b[0] + a[9] * b[4] + a[10] * b[8], a[8] * b[1] + a[9] * b[5] + a[10] * b[9], a[8] * b[2] + a[9] * b[6] + a[10] * b[10], a[8] * b[3] + a[9] * b[7] + a[10] * b[11] + a[11]];
  const app = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
  const rotX = a => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
  const rotY = a => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
  const rotZ = a => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
  const inv3 = m => { // inversa da parte 3x3
    const [a, b, c, , d, e, f, , g, h, i] = m, A = e * i - f * h, B = -(d * i - f * g), Cc = d * h - e * g, det = a * A + b * B + c * Cc || 1e-9, k = 1 / det;
    return [A * k, (c * h - b * i) * k, (b * f - c * e) * k, B * k, (a * i - c * g) * k, (c * d - a * f) * k, Cc * k, (b * g - a * h) * k, (a * e - b * d) * k];
  };
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

  class Model {
    constructor() { this.P = []; this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; this.st = []; this.pid = 1; }
    /* ---------- transformações (pilha) ---------- */
    push() { this.st.push(this.m); return this; }
    pop() { this.m = this.st.pop(); return this; }
    tr(x, y, z) { this.m = mul(this.m, [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]); return this; }
    rx(a) { this.m = mul(this.m, rotX(a)); return this; }
    ry(a) { this.m = mul(this.m, rotY(a)); return this; }
    rz(a) { this.m = mul(this.m, rotZ(a)); return this; }
    sc(x, y = x, z = x) { this.m = mul(this.m, [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0]); return this; }
    at(x, y, z, fn) { this.push().tr(x, y, z); fn(this); return this.pop(); }
    // começa uma "peça" nova: linhas internas só aparecem entre peças diferentes
    part() { this.pid++; return this; }

    /* ---------- formas ---------- */
    // bola/elipsoide. r = número ou [rx, ry, rz]. o.paint(ux,uy,uz, nx,ny,nz) => material (u = ponto na esfera unitária local)
    ball(x, y, z, r, mat, o = {}) {
      const R = Array.isArray(r) ? r : [r, r, r];
      this.P.push({ k: 0, m: mul(this.m, [R[0], 0, 0, x, 0, R[1], 0, y, 0, 0, R[2], z]), mat, paint: o.paint, id: o.id || this.pid, cut: o.cut });
      return this;
    }
    // membro (cone arredondado) do ponto a ao b. o.paint(h, nx,ny,nz) com h de 0 (a) a 1 (b)
    limb(ax, ay, az, bx, by, bz, ra, rb, mat, o = {}) {
      this.P.push({ k: 1, a: app(this.m, [ax, ay, az]), b: app(this.m, [bx, by, bz]), ra: ra * this._s(), rb: rb * this._s(), mat, paint: o.paint, id: o.id || this.pid });
      return this;
    }
    _s() { const m = this.m; return Math.cbrt(Math.abs(m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]))); }
    // triângulo. o.n = [n0,n1,n2] normais suaves; o.paint(x,y,z, nx,ny,nz) recebe a posição local
    tri(p0, p1, p2, mat, o = {}) {
      this.P.push({ k: 2, p: [app(this.m, p0), app(this.m, p1), app(this.m, p2)], l: [p0, p1, p2], n: o.n ? o.n.map(v => this._dir(v)) : null, mat, paint: o.paint, id: o.id || this.pid, two: o.two });
      return this;
    }
    _dir(v) { const m = this.m; return norm([m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[4] * v[0] + m[5] * v[1] + m[6] * v[2], m[8] * v[0] + m[9] * v[1] + m[10] * v[2]]); }
    quad(a, b, c, d, mat, o = {}) { this.tri(a, b, c, mat, Object.assign({}, o, { n: o.n && [o.n[0], o.n[1], o.n[2]] })); return this.tri(a, c, d, mat, Object.assign({}, o, { n: o.n && [o.n[0], o.n[2], o.n[3]] })); }
    // caixa centrada em (x,y,z). mat pode ser um material ou {top,bottom,left,right,front,back,all}
    box(x, y, z, w, h, d, mat, o = {}) {
      const X = w / 2, Y = h / 2, Z = d / 2, f = k => (mat.ramp ? mat : mat[k] || mat.all);
      const q = (a, b, c, e, k) => { const M = f(k); if (M) this.quad(a, b, c, e, M, o); };
      this.push().tr(x, y, z);
      q([-X, -Y, Z], [X, -Y, Z], [X, Y, Z], [-X, Y, Z], 'front'); q([X, -Y, -Z], [-X, -Y, -Z], [-X, Y, -Z], [X, Y, -Z], 'back');
      q([X, -Y, Z], [X, -Y, -Z], [X, Y, -Z], [X, Y, Z], 'right'); q([-X, -Y, -Z], [-X, -Y, Z], [-X, Y, Z], [-X, Y, -Z], 'left');
      q([-X, Y, Z], [X, Y, Z], [X, Y, -Z], [-X, Y, -Z], 'top'); q([-X, -Y, -Z], [X, -Y, -Z], [X, -Y, Z], [-X, -Y, Z], 'bottom');
      return this.pop();
    }
    /* perfil lateral extrudado: pts = [[z,y],...] no sentido anti-horário visto da direita (+x); vai de x0 a x1.
       o.smooth = normais suaves no contorno (carrocerias arredondadas); o.side = material das laterais; o.inset = estreita o topo */
    prism(pts, x0, x1, mat, o = {}) {
      const n = pts.length, side = o.side || mat, cz = pts.reduce((s, p) => s + p[0], 0) / n, cy = pts.reduce((s, p) => s + p[1], 0) / n;
      const ins = o.inset || (() => 0), X = (i, s) => (s ? x1 - ins(pts[i][0], pts[i][1]) : x0 + ins(pts[i][0], pts[i][1]));
      const en = pts.map((p, i) => { const q = pts[(i + 1) % n], dz = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dz, dy) || 1; let v = [0, -dz / l, dy / l]; if (v[2] * ((p[0] + q[0]) / 2 - cz) + v[1] * ((p[1] + q[1]) / 2 - cy) < 0) v = [0, -v[1], -v[2]]; return v; });
      const vn = pts.map((p, i) => norm([0, en[i][1] + en[(i + n - 1) % n][1], en[i][2] + en[(i + n - 1) % n][2]]));
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = [X(i, 0), pts[i][1], pts[i][0]], b = [X(i, 1), pts[i][1], pts[i][0]], c = [X(j, 1), pts[j][1], pts[j][0]], d = [X(j, 0), pts[j][1], pts[j][0]];
        const sm = o.smooth && en[i][1] * en[j][1] + en[i][2] * en[j][2] > -0.2;
        this.quad(a, b, c, d, mat, { paint: o.paint, two: true, n: sm ? [vn[i], vn[i], vn[j], vn[j]] : [en[i], en[i], en[i], en[i]] });
      }
      for (const s of [0, 1]) for (let i = 1; i + 1 < n; i++) this.tri([X(0, s), pts[0][1], pts[0][0]], [X(i, s), pts[i][1], pts[i][0]], [X(i + 1, s), pts[i + 1][1], pts[i + 1][0]], side, { paint: o.sidePaint || o.paint, two: true, n: [0, 1, 2].map(() => [s ? 1 : -1, 0.12, 0]) });
      return this;
    }
    // cilindro no eixo 'x' | 'y' | 'z'. cap = material das tampas
    cyl(x, y, z, r, len, axis, mat, cap = mat, o = {}) {
      const N = o.seg || 14, hl = len / 2, pt = (a, s) => { const u = Math.cos(a) * r, v = Math.sin(a) * r; return axis === 'x' ? [x + s * hl, y + v, z + u] : axis === 'y' ? [x + u, y + s * hl, z + v] : [x + u, y + v, z + s * hl]; };
      const nm = a => { const u = Math.cos(a), v = Math.sin(a); return axis === 'x' ? [0, v, u] : axis === 'y' ? [u, 0, v] : [u, v, 0]; }, cn = s => (axis === 'x' ? [s, 0, 0] : axis === 'y' ? [0, s, 0] : [0, 0, s]);
      for (let i = 0; i < N; i++) {
        const a = (i / N) * U.TAU, b = ((i + 1) / N) * U.TAU;
        this.quad(pt(a, -1), pt(a, 1), pt(b, 1), pt(b, -1), mat, { n: [nm(a), nm(a), nm(b), nm(b)], two: true, paint: o.paint });
        for (const s of [-1, 1]) this.tri([x + (axis === 'x' ? s * hl : 0), y + (axis === 'y' ? s * hl : 0), z + (axis === 'z' ? s * hl : 0)], pt(a, s), pt(b, s), cap, { n: [cn(s), cn(s), cn(s)], two: true, paint: o.capPaint });
      }
      return this;
    }

    /* ---------- "fotografia" ----------
       o = { w, h (tamanho do sprite), ox, oy (onde cai a origem do modelo; padrão: meio da base),
             s (pixels por unidade), yaw, pitch, roll, ss (superamostragem 2-4),
             light [x,y,z], outline: 'auto' | cor | false, lines: true, persp: distância da câmera (0 = ortográfica),
             lineZ: diferença de profundidade que gera linha interna, trim: true } */
    render(o = {}) {
      const w = o.w || 48, h = o.h || 48, S = o.ss || 3, s = o.s || 1, ox = o.ox === undefined ? w / 2 : o.ox, oy = o.oy === undefined ? h - 2 : o.oy;
      const V = mul(mul(rotZ(-(o.roll || 0)), rotX(o.pitch || 0)), rotY(o.yaw || 0));
      const L = norm(o.light || [-0.52, 0.72, 0.62]), HV = norm([L[0], L[1], L[2] + 1]), amb = o.amb === undefined ? 0 : o.amb, persp = o.persp || 0;
      const W = w * S, Hh = h * S, N = W * Hh, zb = new Float32Array(N).fill(-1e9), sh = new Float32Array(N), mi = new Uint16Array(N), pi = new Uint16Array(N);
      const mats = [null], idx = new Map(), matId = m => { let i = idx.get(m); if (i === undefined) { i = mats.length; mats.push(m); idx.set(m, i); } return i; };
      const k = s * S, X0 = ox * S, Y0 = oy * S;
      const put = (q, z, m, nx, ny, nz, id) => {
        let t;
        if (m.flat) t = m.amb || 1;
        else {
          const d = nx * L[0] + ny * L[1] + nz * L[2];
          t = 0.5 + 0.5 * d; t = t * t * 0.55 + t * 0.45 + amb + m.amb;
          if (m.gloss) { const hd = nx * HV[0] + ny * HV[1] + nz * HV[2]; if (hd > 0) t += m.gloss * Math.pow(hd, m.shine || 24); }
        }
        zb[q] = z; sh[q] = t; mi[q] = matId(m); pi[q] = id;
      };
      for (const p of this.P) {
        if (p.k === 0) {
          let M = mul(V, p.m), c = [M[3], M[7], M[11]], z0 = 1;
          if (persp) { z0 = persp / (persp - c[2]); M = M.map((v, i) => (i % 4 === 3 ? v : v * z0)); c = [c[0] * z0, c[1] * z0, c[2]]; }
          const B = inv3(M), ex = Math.hypot(M[0], M[1], M[2]), ey = Math.hypot(M[4], M[5], M[6]);
          const x0 = Math.max(0, Math.floor(X0 + (c[0] - ex) * k)), x1 = Math.min(W - 1, Math.ceil(X0 + (c[0] + ex) * k)), y0 = Math.max(0, Math.floor(Y0 - (c[1] + ey) * k)), y1 = Math.min(Hh - 1, Math.ceil(Y0 - (c[1] - ey) * k));
          const b0 = B[2], b1 = B[5], b2 = B[8], bb = b0 * b0 + b1 * b1 + b2 * b2;
          for (let j = y0; j <= y1; j++) {
            const dy = (Y0 - j - 0.5) / k - c[1];
            for (let i = x0; i <= x1; i++) {
              const dx = (i + 0.5 - X0) / k - c[0], a0 = B[0] * dx + B[1] * dy, a1 = B[3] * dx + B[4] * dy, a2 = B[6] * dx + B[7] * dy;
              const ab = a0 * b0 + a1 * b1 + a2 * b2, D2 = ab * ab - bb * (a0 * a0 + a1 * a1 + a2 * a2 - 1);
              if (D2 < 0) continue;
              const dz = (-ab + Math.sqrt(D2)) / bb, z = c[2] + dz, q = j * W + i;
              if (z <= zb[q]) continue;
              const u0 = a0 + dz * b0, u1 = a1 + dz * b1, u2 = a2 + dz * b2;
              let nx = B[0] * u0 + B[3] * u1 + B[6] * u2, ny = B[1] * u0 + B[4] * u1 + B[7] * u2, nz = B[2] * u0 + B[5] * u1 + B[8] * u2;
              const l = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
              let m = p.mat; if (p.paint) { const r = p.paint(u0, u1, u2, nx, ny, nz); if (r === false) continue; if (r) m = r; }
              put(q, z, m, nx, ny, nz, p.id);
            }
          }
        } else if (p.k === 1) {
          let a = app(V, p.a), b = app(V, p.b), ra = p.ra, rb = p.rb;
          if (persp) { const f = persp / (persp - a[2]), g = persp / (persp - b[2]); a = [a[0] * f, a[1] * f, a[2]]; b = [b[0] * g, b[1] * g, b[2]]; ra *= f; rb *= g; }
          const ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], m0 = ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2], rr = ra - rb, d2 = m0 - rr * rr;
          const x0 = Math.max(0, Math.floor(X0 + Math.min(a[0] - ra, b[0] - rb) * k)), x1 = Math.min(W - 1, Math.ceil(X0 + Math.max(a[0] + ra, b[0] + rb) * k)), y0 = Math.max(0, Math.floor(Y0 - Math.max(a[1] + ra, b[1] + rb) * k)), y1 = Math.min(Hh - 1, Math.ceil(Y0 - Math.min(a[1] - ra, b[1] - rb) * k));
          const ZF = Math.max(a[2] + ra, b[2] + rb) + 1;
          for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
            const rx = (i + 0.5 - X0) / k, ry = (Y0 - j - 0.5) / k;
            const o0 = rx - a[0], o1 = ry - a[1], o2 = ZF - a[2], e0 = rx - b[0], e1 = ry - b[1], e2 = ZF - b[2];
            let z = -1e9, nx = 0, ny = 0, nz = 1, hh = 0;
            if (d2 > 1e-6) {
              const m1 = ba[0] * o0 + ba[1] * o1 + ba[2] * o2, m2 = -ba[2], m3 = -o2, m5 = o0 * o0 + o1 * o1 + o2 * o2;
              const k2 = d2 - m2 * m2, k1 = d2 * m3 - m1 * m2 + m2 * rr * ra, k0 = d2 * m5 - m1 * m1 + m1 * rr * ra * 2 - m0 * ra * ra, hq = k1 * k1 - k0 * k2;
              if (hq >= 0 && Math.abs(k2) > 1e-9) {
                const t = (-Math.sqrt(hq) - k1) / k2, y = m1 - ra * rr + t * m2;
                if (y > 0 && y < d2) { z = ZF - t; nx = d2 * o0 - ba[0] * y; ny = d2 * o1 - ba[1] * y; nz = d2 * (o2 - t) - ba[2] * y; hh = y / d2; }
              }
            }
            if (z < -1e8) {
              const h1 = ra * ra - o0 * o0 - o1 * o1, h2 = rb * rb - e0 * e0 - e1 * e1;
              if (h1 > 0) { const zz = a[2] + Math.sqrt(h1); if (zz > z) { z = zz; nx = o0; ny = o1; nz = zz - a[2]; hh = 0; } }
              if (h2 > 0) { const zz = b[2] + Math.sqrt(h2); if (zz > z) { z = zz; nx = e0; ny = e1; nz = zz - b[2]; hh = 1; } }
              if (z < -1e8) continue;
            }
            const q = j * W + i; if (z <= zb[q]) continue;
            const l = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
            let m = p.mat; if (p.paint) { const r = p.paint(hh, nx, ny, nz); if (r === false) continue; if (r) m = r; }
            put(q, z, m, nx, ny, nz, p.id);
          }
        } else {
          const v = p.p.map(t => { const q = app(V, t); if (persp) { const f = persp / (persp - q[2]); return [q[0] * f, q[1] * f, q[2]]; } return q; });
          let fn = null; const e1 = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], e2 = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]];
          fn = norm([e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]);
          if (fn[2] < 0) { if (!p.two && !p.n) continue; fn = [-fn[0], -fn[1], -fn[2]]; }
          let vn = null; if (p.n) { vn = p.n.map(n => [V[0] * n[0] + V[1] * n[1] + V[2] * n[2], V[4] * n[0] + V[5] * n[1] + V[6] * n[2], V[8] * n[0] + V[9] * n[1] + V[10] * n[2]]); if (vn[0][2] < -0.02 && vn[1][2] < -0.02 && vn[2][2] < -0.02 && !p.two) continue; }
          const P = v.map(q => [X0 + q[0] * k, Y0 - q[1] * k]);
          const ar = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]); if (Math.abs(ar) < 1e-6) continue;
          const x0 = Math.max(0, Math.floor(Math.min(P[0][0], P[1][0], P[2][0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(P[0][0], P[1][0], P[2][0]))), y0 = Math.max(0, Math.floor(Math.min(P[0][1], P[1][1], P[2][1]))), y1 = Math.min(Hh - 1, Math.ceil(Math.max(P[0][1], P[1][1], P[2][1])));
          for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
            const x = i + 0.5, y = j + 0.5, w1 = ((x - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (y - P[0][1])) / ar, w2 = ((P[1][0] - P[0][0]) * (y - P[0][1]) - (x - P[0][0]) * (P[1][1] - P[0][1])) / ar, w0 = 1 - w1 - w2;
            if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
            const z = w0 * v[0][2] + w1 * v[1][2] + w2 * v[2][2], q = j * W + i; if (z <= zb[q]) continue;
            let n = fn; if (vn) { n = norm([w0 * vn[0][0] + w1 * vn[1][0] + w2 * vn[2][0], w0 * vn[0][1] + w1 * vn[1][1] + w2 * vn[2][1], w0 * vn[0][2] + w1 * vn[1][2] + w2 * vn[2][2]]); if (n[2] < 0 && fn[2] > 0) n = [n[0], n[1], -n[2]]; }
            let m = p.mat; if (p.paint) { const l = p.l, r = p.paint(w0 * l[0][0] + w1 * l[1][0] + w2 * l[2][0], w0 * l[0][1] + w1 * l[1][1] + w2 * l[2][1], w0 * l[0][2] + w1 * l[1][2] + w2 * l[2][2], n[0], n[1], n[2]); if (r === false) continue; if (r) m = r; }
            put(q, z, m, n[0], n[1], n[2], p.id);
          }
        }
      }
      /* resolve: cada pixel final escolhe o material mais votado (sem borrar cores) */
      const out = new Bmp(w, h, Math.round(ox), Math.round(oy)), dep = new Float32Array(w * h).fill(-1e9), part = new Uint16Array(w * h), mat = new Uint16Array(w * h), need = S * S * (o.cover === undefined ? 0.45 : o.cover);
      const vote = new Float32Array(mats.length), ssum = new Float32Array(mats.length), scnt = new Uint16Array(mats.length), zmax = new Float32Array(mats.length), pid = new Uint16Array(mats.length);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let cov = 0, used = [];
        for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
          const q = (y * S + j) * W + x * S + i, m = mi[q]; if (!m) continue;
          cov++; if (!scnt[m]) { used.push(m); vote[m] = 0; ssum[m] = 0; zmax[m] = -1e9; }
          scnt[m]++; vote[m] += mats[m].prio; ssum[m] += sh[q]; if (zb[q] > zmax[m]) { zmax[m] = zb[q]; pid[m] = pi[q]; }
        }
        if (cov >= need) {
          let b = used[0]; for (const m of used) if (vote[m] > vote[b]) b = m;
          const M = mats[b], t = ssum[b] / scnt[b], q = y * w + x;
          out.px[q] = M.flat ? M.ramp[Math.min(M.ramp.length - 1, Math.round(U.clamp01(t) * (M.ramp.length - 1)))] : D.pick(M.ramp, t, x, y, M.dither);
          dep[q] = zmax[b]; part[q] = pid[b]; mat[q] = b;
        }
        for (const m of used) scnt[m] = 0;
      }
      if (o.lines !== false) {
        const lz = o.lineZ === undefined ? 1.1 : o.lineZ, src = out.px.slice();
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const q = y * w + x; if (!src[q] || mats[mat[q]].noLine) continue;
          let hit = false;
          if (x > 0 && src[q - 1] && part[q - 1] !== part[q] && dep[q - 1] - dep[q] > lz && !mats[mat[q - 1]].noLine) hit = true;
          else if (x < w - 1 && src[q + 1] && part[q + 1] !== part[q] && dep[q + 1] - dep[q] > lz && !mats[mat[q + 1]].noLine) hit = true;
          else if (y > 0 && src[q - w] && part[q - w] !== part[q] && dep[q - w] - dep[q] > lz && !mats[mat[q - w]].noLine) hit = true;
          else if (y < h - 1 && src[q + w] && part[q + w] !== part[q] && dep[q + w] - dep[q] > lz && !mats[mat[q + w]].noLine) hit = true;
          if (hit) out.px[q] = C.mix(mats[mat[q]].ramp[0], KA.PAL.out, o.lineK === undefined ? 0.35 : o.lineK);
        }
      }
      if (o.post) o.post(out, { dep, part, mat, mats, project: (x, y, z) => { const v = app(V, [x, y, z]); return [ox + v[0] * s, oy - v[1] * s, v[2]]; } });
      if (o.outline !== false) out.outline(o.outline || 'auto', { k: o.outlineK === undefined ? 0.8 : o.outlineK });
      return o.trim ? out.trim() : out;
    }
  }
  KA.Model = Model;
  /* KA.turn(m => {...monta o modelo...}, n, opcoes do render) => n Bmp girando no eixo vertical (quadro i = yaw i*360/n).
     KA.photo(m => {...}, opcoes) => 1 Bmp */
  KA.photo = (build, o = {}) => { const m = new Model(); build(m); return m.render(o); };
  KA.turn = (build, n, o = {}) => { const m = new Model(), r = []; build(m); for (let i = 0; i < n; i++) r.push(m.render(Object.assign({}, o, { yaw: (o.yaw || 0) + (i * 360) / n }))); return r; };
  KA.mat3 = { mul, app, rotX, rotY, rotZ, norm };
})(typeof window !== 'undefined' ? window : globalThis);
