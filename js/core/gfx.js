'use strict';
/* =========================================================
   gfx: a "placa de vídeo" do jogo, toda em software, imitando
   (e passando) os truques do Super Nintendo:
   sprites com escala/rotação, camadas com parallax por linha
   (HDMA), Mode 7, transparência aditiva/subtrativa (color math),
   mosaico, ondas, íris, escuridão com luzes, quadrilátero 3D...
   O quadro fica em gfx.fb (Uint32Array, 0xAABBGGRR).
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, Bmp = KA.Bmp, B4 = KA.D.B4;
  const W = KA.W, H = KA.H;
  const fb = new Uint32Array(W * H);
  const imul = Math.imul;

  // mistura rápida: k de 0 a 256
  function mixPx(a, b, k) {
    const q = 256 - k;
    return 0xff000000 | (((imul(a & 0xff00ff, q) + imul(b & 0xff00ff, k)) >>> 8) & 0xff00ff) | (((imul(a & 0xff00, q) + imul(b & 0xff00, k)) >>> 8) & 0xff00);
  }
  // soma saturada (luz): b multiplicado por k/256
  function addPx(a, b, k) {
    let r = (a & 255) + (imul(b & 255, k) >> 8), g = ((a >>> 8) & 255) + (imul((b >>> 8) & 255, k) >> 8), l = ((a >>> 16) & 255) + (imul((b >>> 16) & 255, k) >> 8);
    if (r > 255) r = 255; if (g > 255) g = 255; if (l > 255) l = 255;
    return 0xff000000 | (l << 16) | (g << 8) | r;
  }
  function subPx(a, b, k) {
    let r = (a & 255) - (imul(b & 255, k) >> 8), g = ((a >>> 8) & 255) - (imul((b >>> 8) & 255, k) >> 8), l = ((a >>> 16) & 255) - (imul((b >>> 16) & 255, k) >> 8);
    if (r < 0) r = 0; if (g < 0) g = 0; if (l < 0) l = 0;
    return 0xff000000 | (l << 16) | (g << 8) | r;
  }
  function mulPx(a, k) { // escurece: k de 0 a 256
    return 0xff000000 | ((imul(a & 0xff00ff, k) >>> 8) & 0xff00ff) | ((imul(a & 0xff00, k) >>> 8) & 0xff00);
  }
  const MODE = { copy: 0, alpha: 1, add: 2, sub: 3 };

  let cx0 = 0, cy0 = 0, cx1 = W, cy1 = H; // recorte
  const g = KA.gfx = {
    W, H, fb, mixPx, addPx, subPx, mulPx,
    ox: 0, oy: 0,                      // deslocamento global (câmera / tremida)
    /* ---------- estado ---------- */
    origin(x = 0, y = 0) { g.ox = Math.round(x); g.oy = Math.round(y); },
    clip(x, y, w, h) { if (x === undefined) { cx0 = 0; cy0 = 0; cx1 = W; cy1 = H; } else { cx0 = Math.max(0, x | 0); cy0 = Math.max(0, y | 0); cx1 = Math.min(W, (x + w) | 0); cy1 = Math.min(H, (y + h) | 0); } },
    clear(c = 0xff000000) { fb.fill(C.of(c)); },
    snapshot() { const b = new Bmp(W, H); b.px.set(fb); return b; },
    put(b) { fb.set(b.px.length === fb.length ? b.px : b.px.subarray(0, fb.length)); },

    /* ---------- sprites ---------- */
    // desenha na âncora (b.ox, b.oy). flip espelha na horizontal
    spr(b, x, y, flip) {
      const bw = b.w, px = b.px;
      x = Math.round(x + g.ox) - (flip ? bw - b.ox : b.ox); y = Math.round(y + g.oy) - b.oy;
      const x0 = x < cx0 ? cx0 : x, y0 = y < cy0 ? cy0 : y, x1 = x + bw > cx1 ? cx1 : x + bw, y1 = y + b.h > cy1 ? cy1 : y + b.h;
      if (x0 >= x1 || y0 >= y1) return;
      for (let j = y0; j < y1; j++) {
        let di = j * W + x0;
        if (flip) { let si = (j - y) * bw + (bw - 1 - (x0 - x)); for (let i = x0; i < x1; i++, di++, si--) { const c = px[si]; if (c) fb[di] = c; } }
        else { let si = (j - y) * bw + (x0 - x); for (let i = x0; i < x1; i++, di++, si++) { const c = px[si]; if (c) fb[di] = c; } }
      }
    },
    /* sprite com efeitos. o = {
         sx, sy (escala; s = as duas), rot (radianos), flip, flipY,
         alpha (0..1), blend: 'alpha'|'add'|'sub',
         tint: [cor, k 0..1], mono: cor (silhueta),
         zbuf: Float32Array(W), z: distância (só desenha colunas onde z < zbuf[x]; para raycaster) } */
    sprEx(b, x, y, o = {}) {
      let sx = (o.sx === undefined ? 1 : o.sx) * (o.s === undefined ? 1 : o.s), sy = (o.sy === undefined ? 1 : o.sy) * (o.s === undefined ? 1 : o.s);
      if (!(Math.abs(sx) > 0.001) || !(Math.abs(sy) > 0.001)) return;
      let flip = !!o.flip, flipY = !!o.flipY;
      if (sx < 0) { sx = -sx; flip = !flip; }
      if (sy < 0) { sy = -sy; flipY = !flipY; }
      const bw = b.w, bh = b.h, px = b.px, rot = o.rot || 0;
      const mode = o.blend ? MODE[o.blend] : o.alpha !== undefined && o.alpha < 1 ? 1 : 0;
      const k = ((o.alpha === undefined ? 1 : U.clamp01(o.alpha)) * 256) | 0;
      if (mode && k <= 0) return;
      const tintC = o.tint ? C.of(o.tint[0]) : 0, tintK = o.tint ? (U.clamp01(o.tint[1]) * 256) | 0 : 0, mono = o.mono !== undefined ? C.of(o.mono) : 0;
      const zb = o.zbuf || null, z = o.z || 0;
      const ax = flip ? bw - b.ox : b.ox, ay = flipY ? bh - b.oy : b.oy;
      const X = x + g.ox, Y = y + g.oy;
      const put = (di, c) => {
        if (mono) c = mono;
        if (tintK) c = mixPx(c, tintC, tintK);
        fb[di] = mode === 0 ? c : mode === 1 ? mixPx(fb[di], c, k) : mode === 2 ? addPx(fb[di], c, k) : subPx(fb[di], c, k);
      };
      if (!rot) {
        const dx = Math.round(X - ax * sx), dy = Math.round(Y - ay * sy);
        const dw = Math.max(1, Math.round(bw * sx)), dh = Math.max(1, Math.round(bh * sy));
        const x0 = Math.max(cx0, dx), x1 = Math.min(cx1, dx + dw), y0 = Math.max(cy0, dy), y1 = Math.min(cy1, dy + dh);
        if (x0 >= x1 || y0 >= y1) return;
        const ux = bw / dw, uy = bh / dh, plain = mode === 0 && !tintK && !mono;
        for (let j = y0; j < y1; j++) {
          let v = ((j - dy + 0.5) * uy) | 0; if (v >= bh) v = bh - 1; if (flipY) v = bh - 1 - v;
          const row = v * bw, dr = j * W;
          let uf = (x0 - dx + 0.5) * ux;
          for (let i = x0; i < x1; i++, uf += ux) {
            if (zb && zb[i] < z) continue;
            const c = px[row + (flip ? bw - 1 - (uf | 0) : uf | 0)];
            if (c) { if (plain) fb[dr + i] = c; else put(dr + i, c); }
          }
        }
        return;
      }
      // com rotação: mapeamento inverso
      const co = Math.cos(rot), si = Math.sin(rot);
      const cs = [[-ax * sx, -ay * sy], [(bw - ax) * sx, -ay * sy], [(bw - ax) * sx, (bh - ay) * sy], [-ax * sx, (bh - ay) * sy]];
      let mx = Infinity, Mx = -Infinity, my = Infinity, My = -Infinity;
      for (const [px0, py0] of cs) { const rx = px0 * co - py0 * si, ry = px0 * si + py0 * co; mx = Math.min(mx, rx); Mx = Math.max(Mx, rx); my = Math.min(my, ry); My = Math.max(My, ry); }
      const x0 = Math.max(cx0, Math.floor(X + mx)), x1 = Math.min(cx1, Math.ceil(X + Mx) + 1), y0 = Math.max(cy0, Math.floor(Y + my)), y1 = Math.min(cy1, Math.ceil(Y + My) + 1);
      const iu = co / sx, iv = si / sx, ju = -si / sy, jv = co / sy;
      for (let j = y0; j < y1; j++) {
        const ry = j + 0.5 - Y;
        let u = (x0 + 0.5 - X) * iu + ry * iv + ax, v = (x0 + 0.5 - X) * ju + ry * jv + ay;
        for (let i = x0; i < x1; i++, u += iu, v += ju) {
          if (u < 0 || v < 0 || u >= bw || v >= bh) continue;
          if (zb && zb[i] < z) continue;
          const c = px[(flipY ? bh - 1 - (v | 0) : v | 0) * bw + (flip ? bw - 1 - (u | 0) : u | 0)];
          if (c) put(j * W + i, c);
        }
      }
    },
    // sprite em 3D: cola a imagem num quadrilátero em perspectiva. p = 4 cantos [x,y] (sup-esq, sup-dir, inf-dir, inf-esq)
    quad(b, p, o = {}) {
      const [[X0, Y0], [X1, Y1], [X2, Y2], [X3, Y3]] = p.map(q => [q[0] + g.ox, q[1] + g.oy]);
      const dx1 = X1 - X2, dx2 = X3 - X2, sx = X0 - X1 + X2 - X3, dy1 = Y1 - Y2, dy2 = Y3 - Y2, sy = Y0 - Y1 + Y2 - Y3;
      const den = dx1 * dy2 - dx2 * dy1;
      if (Math.abs(den) < 1e-6) return;
      const gg = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den;
      const a = X1 - X0 + gg * X1, bb = X3 - X0 + hh * X3, c = X0, d = Y1 - Y0 + gg * Y1, e = Y3 - Y0 + hh * Y3, f = Y0;
      // inversa da homografia
      const A = e - f * hh, B = c * hh - bb, CC = bb * f - c * e, DD = f * gg - d, E = a - c * gg, F = c * d - a * f, G = d * hh - e * gg, HH = bb * gg - a * hh, I = a * e - bb * d;
      const mode = o.blend ? MODE[o.blend] : o.alpha !== undefined && o.alpha < 1 ? 1 : 0, k = ((o.alpha === undefined ? 1 : U.clamp01(o.alpha)) * 256) | 0;
      const tC = o.tint ? C.of(o.tint[0]) : 0, tK = o.tint ? (U.clamp01(o.tint[1]) * 256) | 0 : 0;
      const x0 = Math.max(cx0, Math.floor(Math.min(X0, X1, X2, X3))), x1 = Math.min(cx1, Math.ceil(Math.max(X0, X1, X2, X3)) + 1);
      const y0 = Math.max(cy0, Math.floor(Math.min(Y0, Y1, Y2, Y3))), y1 = Math.min(cy1, Math.ceil(Math.max(Y0, Y1, Y2, Y3)) + 1);
      const bw = b.w, bh = b.h, px = b.px;
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
        const x = i + 0.5, y = j + 0.5, w = G * x + HH * y + I;
        const u = (A * x + B * y + CC) / w, v = (DD * x + E * y + F) / w;
        if (u < 0 || v < 0 || u >= 1 || v >= 1) continue;
        let q = px[((v * bh) | 0) * bw + ((u * bw) | 0)];
        if (!q) continue;
        if (tK) q = mixPx(q, tC, tK);
        const di = j * W + i;
        fb[di] = mode === 0 ? q : mode === 1 ? mixPx(fb[di], q, k) : mode === 2 ? addPx(fb[di], q, k) : subPx(fb[di], q, k);
      }
    },

    /* ---------- camadas de fundo ----------
       layer(b, scrollX, y, o): repete b na horizontal.
       o = { h (altura visível), line: fn(linhaDaTela, linhaDaImagem) => deslocamento extra (parallax por linha/HDMA),
             alpha, blend, wrapY: true + sy (rolagem vertical), noWrap: true (não repete) } */
    layer(b, scrollX, y = 0, o = {}) {
      const bw = b.w, bh = b.h, px = b.px, mode = o.blend ? MODE[o.blend] : o.alpha !== undefined && o.alpha < 1 ? 1 : 0, k = ((o.alpha === undefined ? 1 : U.clamp01(o.alpha)) * 256) | 0;
      y = Math.round(y + g.oy);
      const y0 = Math.max(cy0, o.wrapY ? cy0 : y), y1 = Math.min(cy1, o.wrapY ? (o.h ? y + o.h : cy1) : y + (o.h || bh)), sy = Math.floor(o.sy || 0);
      for (let j = y0; j < y1; j++) {
        const v = o.wrapY ? U.mod(j - y + sy, bh) : j - y;
        if (v >= bh) break;
        const off = scrollX - g.ox + (o.line ? o.line(j, v) : 0);
        const row = v * bw;
        let di = j * W + cx0;
        if (o.noWrap) {
          let u = Math.floor(cx0 + off);
          for (let i = cx0; i < cx1; i++, di++, u++) { if (u < 0 || u >= bw) continue; const c = px[row + u]; if (c) fb[di] = mode === 0 ? c : mode === 1 ? mixPx(fb[di], c, k) : mode === 2 ? addPx(fb[di], c, k) : subPx(fb[di], c, k); }
          continue;
        }
        let u = U.mod(Math.floor(cx0 + off), bw);
        if (b.opaque && mode === 0) { // cópia rápida de linhas inteiras
          let i = cx0;
          while (i < cx1) { const n = Math.min(bw - u, cx1 - i); fb.set(px.subarray(row + u, row + u + n), j * W + i); i += n; u = 0; }
          continue;
        }
        for (let i = cx0; i < cx1; i++, di++) { const c = px[row + u]; if (++u === bw) u = 0; if (c) fb[di] = mode === 0 ? c : mode === 1 ? mixPx(fb[di], c, k) : mode === 2 ? addPx(fb[di], c, k) : subPx(fb[di], c, k); }
      }
    },

    /* ---------- formas ---------- */
    rect(x, y, w, h, c, alpha) {
      x = Math.round(x + g.ox); y = Math.round(y + g.oy); w = Math.round(w); h = Math.round(h);
      const x0 = Math.max(cx0, x), y0 = Math.max(cy0, y), x1 = Math.min(cx1, x + w), y1 = Math.min(cy1, y + h);
      if (x0 >= x1) return;
      c = C.of(c);
      if (alpha === undefined || alpha >= 1) { for (let j = y0; j < y1; j++) fb.fill(c, j * W + x0, j * W + x1); return; }
      const k = (U.clamp01(alpha) * 256) | 0;
      for (let j = y0; j < y1; j++) for (let i = j * W + x0, e = j * W + x1; i < e; i++) fb[i] = mixPx(fb[i], c, k);
    },
    // retângulo com mistura 'add' ou 'sub'
    rectBlend(x, y, w, h, c, blend, alpha = 1) {
      x = Math.round(x + g.ox); y = Math.round(y + g.oy);
      const x0 = Math.max(cx0, x), y0 = Math.max(cy0, y), x1 = Math.min(cx1, Math.round(x + w)), y1 = Math.min(cy1, Math.round(y + h)), k = (alpha * 256) | 0, f = blend === 'add' ? addPx : subPx;
      c = C.of(c);
      for (let j = y0; j < y1; j++) for (let i = j * W + x0, e = j * W + x1; i < e; i++) fb[i] = f(fb[i], c, k);
    },
    frame(x, y, w, h, c) { g.rect(x, y, w, 1, c); g.rect(x, y + h - 1, w, 1, c); g.rect(x, y, 1, h, c); g.rect(x + w - 1, y, 1, h, c); },
    px(x, y, c, alpha) { x = Math.round(x + g.ox); y = Math.round(y + g.oy); if (x >= cx0 && y >= cy0 && x < cx1 && y < cy1) { const i = y * W + x; fb[i] = alpha === undefined ? C.of(c) : mixPx(fb[i], C.of(c), (U.clamp01(alpha) * 256) | 0); } },
    line(x0, y0, x1, y1, c, alpha) {
      x0 = Math.round(x0 + g.ox); y0 = Math.round(y0 + g.oy); x1 = Math.round(x1 + g.ox); y1 = Math.round(y1 + g.oy); c = C.of(c);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, k = alpha === undefined ? 256 : (U.clamp01(alpha) * 256) | 0;
      if (dx - dy > 6000) return;
      let err = dx + dy;
      for (;;) {
        if (x0 >= cx0 && y0 >= cy0 && x0 < cx1 && y0 < cy1) { const i = y0 * W + x0; fb[i] = k === 256 ? c : mixPx(fb[i], c, k); }
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    },
    // disco cheio; alpha/blend opcionais; dither: borda pontilhada
    disc(cx, cy, r, c, o = {}) { g.oval(cx, cy, r, r, c, o); },
    oval(cx, cy, rx, ry, c, o = {}) {
      cx += g.ox; cy += g.oy; c = C.of(c);
      const mode = o.blend ? MODE[o.blend] : o.alpha !== undefined && o.alpha < 1 ? 1 : 0, k = ((o.alpha === undefined ? 1 : U.clamp01(o.alpha)) * 256) | 0;
      if (rx <= 0 || ry <= 0) return;
      for (let j = Math.max(cy0, Math.floor(cy - ry)); j < Math.min(cy1, Math.ceil(cy + ry)); j++) {
        const ny = (j + 0.5 - cy) / ry, s = 1 - ny * ny; if (s <= 0) continue;
        const hw = Math.sqrt(s) * rx, x0 = Math.max(cx0, Math.round(cx - hw)), x1 = Math.min(cx1, Math.round(cx + hw));
        for (let i = x0, di = j * W + x0; i < x1; i++, di++) {
          if (o.dither && !KA.D.on(i, j, o.dither)) continue;
          fb[di] = mode === 0 ? c : mode === 1 ? mixPx(fb[di], c, k) : mode === 2 ? addPx(fb[di], c, k) : subPx(fb[di], c, k);
        }
      }
    },
    ring(cx, cy, r, th, c, alpha) {
      cx += g.ox; cy += g.oy; c = C.of(c);
      const k = alpha === undefined ? 256 : (U.clamp01(alpha) * 256) | 0, r2 = r * r, q = Math.max(0, r - th), q2 = q * q;
      for (let j = Math.max(cy0, Math.floor(cy - r)); j <= Math.min(cy1 - 1, cy + r); j++) for (let i = Math.max(cx0, Math.floor(cx - r)); i <= Math.min(cx1 - 1, cx + r); i++) {
        const dx = i + 0.5 - cx, dy = j + 0.5 - cy, d = dx * dx + dy * dy;
        if (d <= r2 && d > q2) { const di = j * W + i; fb[di] = k === 256 ? c : mixPx(fb[di], c, k); }
      }
    },
    // polígono convexo ou côncavo simples. o = {alpha, blend, c2, t}: c2 + t = pontilhado entre duas cores (estilo SuperFX)
    poly(pts, c, o = {}) {
      c = C.of(c); const c2 = o.c2 !== undefined ? C.of(o.c2) : 0, t = o.t || 0;
      const mode = o.blend ? MODE[o.blend] : o.alpha !== undefined && o.alpha < 1 ? 1 : 0, k = ((o.alpha === undefined ? 1 : U.clamp01(o.alpha)) * 256) | 0;
      let mY = Infinity, MY = -Infinity; const n = pts.length;
      for (const p of pts) { if (p[1] < mY) mY = p[1]; if (p[1] > MY) MY = p[1]; }
      const y0 = Math.max(cy0, Math.floor(mY + g.oy)), y1 = Math.min(cy1 - 1, Math.ceil(MY + g.oy)), xs = [];
      for (let j = y0; j <= y1; j++) {
        const yy = j + 0.5 - g.oy; xs.length = 0;
        for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1 === n ? 0 : i + 1]; if ((a[1] <= yy) !== (b[1] <= yy)) xs.push(a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]) + g.ox); }
        if (xs.length > 2) xs.sort((p, q) => p - q); else if (xs.length === 2 && xs[0] > xs[1]) { const q = xs[0]; xs[0] = xs[1]; xs[1] = q; }
        for (let q = 0; q + 1 < xs.length; q += 2) {
          const x0 = Math.max(cx0, Math.round(xs[q])), x1 = Math.min(cx1, Math.round(xs[q + 1]));
          for (let i = x0, di = j * W + x0; i < x1; i++, di++) { const v = t && KA.D.on(i, j, t) ? c2 : c; fb[di] = mode === 0 ? v : mode === 1 ? mixPx(fb[di], v, k) : mode === 2 ? addPx(fb[di], v, k) : subPx(fb[di], v, k); }
        }
      }
    },
    // degradê vertical na tela com pontilhado (céu). stops como em Bmp.gradV
    gradV(y0, y1, stops, o = {}) {
      const key = JSON.stringify([stops, y1 - y0, o.steps || 0]);
      let b = gradCache.get(key);
      if (!b) { b = new Bmp(8, y1 - y0); b.gradV(0, 0, 8, y1 - y0, stops, o); b.opaque = true; if (gradCache.size > 60) gradCache.clear(); gradCache.set(key, b); }
      g.layer(b, 0, y0 - g.oy, {});
    },

    /* ---------- MODE 7 ----------
       Câmera sobre um plano (textura quadrada com lado potência de 2).
       ang = 0 olha para o topo do mapa (y negativo); cresce no sentido horário. */
    cam7(o = {}) { return Object.assign(Object.create(Cam7), { x: 0, y: 0, z: 40, ang: 0, hor: 70, f: 220, cx: W / 2 }, o); },
    /* mode7(tex, cam, o): tex = KA.gfx.tex(bmp) (com mipmaps).
       o = { y0, y1 (faixa da tela), ceil: true (teto; usa o.ceilZ - cam.z),
             wrap: false → fora do mapa usa o.out (cor) ou o.outTex (textura pequena),
             scale: unidades do mundo por pixel da textura (padrão 1),
             fog: {c: cor, near, far, max}, shade: fn(dist) => 0..1 (escurece) } */
    mode7(tex, cam, o = {}) {
      const ceil = !!o.ceil, hor = cam.hor + g.oy, f = cam.f, hz = ceil ? (o.ceilZ || 80) - cam.z : cam.z, sc = 1 / (o.scale || 1);
      const y0 = ceil ? Math.max(cy0, o.y0 || 0) : Math.max(cy0, Math.floor(hor) + 1, o.y0 || 0), y1 = ceil ? Math.min(cy1, Math.floor(hor), o.y1 === undefined ? H : o.y1) : Math.min(cy1, o.y1 === undefined ? H : o.y1);
      const co = Math.cos(cam.ang), si = Math.sin(cam.ang), wrap = o.wrap !== false, out = o.out !== undefined ? C.of(o.out) : 0, ot = o.outTex || null;
      const fogC = o.fog ? C.of(o.fog.c) : 0;
      for (let y = y0; y < y1; y++) {
        const p = ceil ? hor - y - 0.5 : y - hor + 0.5; if (p <= 0) continue;
        const d = (hz * f) / p;
        const step = (d / f) * sc;
        let lv = 0, q = Math.abs(step); while (q > 1.4 && lv < tex.levels.length - 1) { q /= 2; lv++; }
        const L = tex.levels[lv], tw = L.w, th = L.h, tp = L.px, mk = 1 / (1 << lv), mx = tw - 1, my = th - 1;
        const l0 = (cx0 - cam.cx - g.ox + 0.5) * step;
        let wx = ((cam.x + si * d) * sc + co * l0) * mk, wy = ((cam.y - co * d) * sc + si * l0) * mk;
        const dx = co * step * mk, dy = si * step * mk;
        let fk = 0; if (o.fog) fk = (U.clamp01((d - o.fog.near) / (o.fog.far - o.fog.near)) * (o.fog.max === undefined ? 1 : o.fog.max) * 256) | 0;
        const sh = o.shade ? (U.clamp01(o.shade(d)) * 256) | 0 : 256;
        let di = y * W + cx0;
        for (let i = cx0; i < cx1; i++, di++, wx += dx, wy += dy) {
          const tx = Math.floor(wx), ty = Math.floor(wy); let c;
          if (wrap) c = tp[(ty & my) * tw + (tx & mx)];
          else if (tx >= 0 && ty >= 0 && tx < tw && ty < th) c = tp[ty * tw + tx];
          else if (ot) { const O = ot.levels[Math.min(lv, ot.levels.length - 1)]; c = O.px[(ty & (O.h - 1)) * O.w + (tx & (O.w - 1))]; }
          else c = out;
          if (!c) continue;
          if (sh !== 256) c = mulPx(c, sh);
          fb[di] = fk ? mixPx(c, fogC, fk) : c;
        }
      }
    },
    // prepara textura para mode7/rotozoom (mips: versões reduzidas para tirar o chiado ao longe)
    tex(b, o = {}) {
      const levels = [b];
      if (o.mips !== false) while (levels[levels.length - 1].w > 8 && levels[levels.length - 1].h > 8 && levels.length < (o.max || 7)) {
        const s = levels[levels.length - 1], n = new Bmp(s.w >> 1, s.h >> 1);
        for (let y = 0; y < n.h; y++) for (let x = 0; x < n.w; x++) {
          let r = 0, gg = 0, l = 0, m = 0;
          for (let k = 0; k < 4; k++) { const c = s.px[(y * 2 + (k >> 1)) * s.w + x * 2 + (k & 1)]; if (c) { r += c & 255; gg += (c >>> 8) & 255; l += (c >>> 16) & 255; m++; } }
          if (m >= 2) n.px[y * n.w + x] = (0xff000000 | (((l / m) | 0) << 16) | (((gg / m) | 0) << 8) | ((r / m) | 0)) >>> 0;
        }
        levels.push(n);
      }
      return { w: b.w, h: b.h, levels, src: b };
    },
    /* plano girando e escalando na tela inteira (Mode 7 "de frente").
       o = { cx, cy: ponto da textura no centro; ang; zoom; sx, sy: centro na tela; wrap; alpha; y0; y1 } */
    rotozoom(b, o) {
      const px = b.px, bw = b.w, bh = b.h, ang = o.ang || 0, z = 1 / (o.zoom || 1), co = Math.cos(ang) * z, si = Math.sin(ang) * z;
      const X = (o.sx === undefined ? W / 2 : o.sx) + g.ox, Y = (o.sy === undefined ? H / 2 : o.sy) + g.oy, cx = o.cx === undefined ? bw / 2 : o.cx, cy = o.cy === undefined ? bh / 2 : o.cy;
      const k = o.alpha === undefined ? 256 : (U.clamp01(o.alpha) * 256) | 0, wrap = !!o.wrap;
      for (let j = Math.max(cy0, o.y0 || 0); j < Math.min(cy1, o.y1 === undefined ? H : o.y1); j++) {
        const ry = j + 0.5 - Y; let u = (cx0 + 0.5 - X) * co + ry * si + cx, v = -(cx0 + 0.5 - X) * si + ry * co + cy, di = j * W + cx0;
        for (let i = cx0; i < cx1; i++, di++, u += co, v -= si) {
          let a = Math.floor(u), b2 = Math.floor(v);
          if (wrap) { a = ((a % bw) + bw) % bw; b2 = ((b2 % bh) + bh) % bh; } else if (a < 0 || b2 < 0 || a >= bw || b2 >= bh) continue;
          const c = px[b2 * bw + a]; if (c) fb[di] = k === 256 ? c : mixPx(fb[di], c, k);
        }
      }
    },

    /* ---------- efeitos de tela inteira ---------- */
    // mosaico do SNES (n = tamanho do bloco)
    mosaic(n) {
      n |= 0; if (n < 2) return;
      for (let y = 0; y < H; y += n) for (let x = 0; x < W; x += n) {
        const c = fb[Math.min(H - 1, y + (n >> 1)) * W + Math.min(W - 1, x + (n >> 1))], xe = Math.min(W, x + n);
        for (let j = y; j < Math.min(H, y + n); j++) fb.fill(c, j * W + x, j * W + xe);
      }
    },
    // brilho em 16 degraus, como o registrador do console: k = 1 → cor cheia
    fade(k, c = 0xff000000) {
      const q = (Math.round(U.clamp01(k) * 16) * 16) | 0; if (q <= 0) return; c = C.of(c);
      if (q >= 256) { fb.fill(c); return; }
      for (let i = 0; i < fb.length; i++) fb[i] = mixPx(fb[i], c, q);
    },
    // soma (add) ou subtrai (sub) uma cor na tela inteira ou numa faixa
    colorMath(c, blend, alpha = 1, y0 = 0, y1 = H) { const ox = g.ox, oy = g.oy; g.ox = g.oy = 0; g.rectBlend(0, y0, W, y1 - y0, c, blend, alpha); g.ox = ox; g.oy = oy; },
    // luz em degradê vertical (HDMA): stops [[y, cor, forca 0..1], ...] somada à tela
    lightV(stops, blend = 'add') {
      const f = blend === 'add' ? addPx : blend === 'sub' ? subPx : mixPx;
      for (let i = 0; i + 1 < stops.length; i++) {
        const [ya, ca, ka] = stops[i], [yb, cb, kb] = stops[i + 1];
        for (let y = Math.max(0, ya | 0); y < Math.min(H, yb | 0); y++) { const t = (y - ya) / (yb - ya), c = C.mix(ca, cb, t), k = ((ka + (kb - ka) * t) * 256) | 0; if (k > 0) for (let x = 0, di = y * W; x < W; x++, di++) fb[di] = f(fb[di], c, k); }
      }
    },
    // ondulação por linha (calor, água, sonho)
    wave(amp, freq, phase, y0 = 0, y1 = H) {
      for (let y = Math.max(0, y0 | 0); y < Math.min(H, y1 | 0); y++) {
        const d = Math.round(Math.sin(y * freq + phase) * (typeof amp === 'function' ? amp(y) : amp)); if (!d) continue;
        const r = y * W; rowBuf.set(fb.subarray(r, r + W));
        for (let x = 0; x < W; x++) fb[r + x] = rowBuf[U.clamp(x + d, 0, W - 1)];
      }
    },
    // fecha/abre em círculo: fora do raio fica da cor c
    iris(cx, cy, r, c = 0xff000000) {
      c = C.of(c); const r2 = r * r;
      for (let y = 0; y < H; y++) {
        const dy = y + 0.5 - cy, s = r2 - dy * dy, row = y * W;
        if (s <= 0) { fb.fill(c, row, row + W); continue; }
        const hw = Math.sqrt(s), a = Math.max(0, Math.round(cx - hw)), b = Math.min(W, Math.round(cx + hw));
        if (a > 0) fb.fill(c, row, row + Math.min(W, a)); if (b < W) fb.fill(c, row + Math.max(0, b), row + W);
      }
    },
    // íris com formato: silhueta de um Bmp ampliada; fora dela fica c
    irisShape(b, cx, cy, scale, c = 0xff000000) {
      c = C.of(c); const iz = 1 / Math.max(0.001, scale);
      for (let y = 0; y < H; y++) { const v = Math.floor((y + 0.5 - cy) * iz + b.oy); for (let x = 0; x < W; x++) { const u = Math.floor((x + 0.5 - cx) * iz + b.ox); if (u < 0 || v < 0 || u >= b.w || v >= b.h || !b.px[v * b.w + u]) fb[y * W + x] = c; } }
    },
    /* escuridão com luzes: k = quanto escurece (0..1), lights = [{x, y, r, i (força), c (cor opcional)}]
       calculado em blocos 2x2 com pontilhado, bem barato */
    darkness(k, lights = [], c = 0xff140a1c) {
      c = C.of(c);
      const LV = 12;
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
        let v = 0, tint = 0, tk = 0;
        for (const l of lights) { const dx = x + 1 - l.x - g.ox, dy = y + 1 - l.y - g.oy, d2 = (dx * dx + dy * dy) / (l.r * l.r); if (d2 < 1) { const a = (1 - d2) * (l.i === undefined ? 1 : l.i); v += a; if (l.c && a > tk) { tk = a; tint = C.of(l.c); } } }
        let dk = k * (1 - Math.min(1, v)) * LV; const f = dk - Math.floor(dk); dk = Math.floor(dk);
        for (let q = 0; q < 4; q++) {
          const X = x + (q & 1), Y = y + (q >> 1); if (X >= W || Y >= H) continue;
          const di = Y * W + X, e = dk + (f * 16 > B4[(Y & 3) * 4 + (X & 3)] ? 1 : 0);
          let p = e ? mixPx(fb[di], c, Math.min(256, ((e * 256) / LV) | 0)) : fb[di];
          if (tk > 0) p = addPx(p, tint, (tk * 60) | 0);
          fb[di] = p;
        }
      }
    },
    // linhas radiais de velocidade (mangá)
    speedLines(cx, cy, r0, n, c, seed, alpha = 1) {
      const r = U.rng(seed);
      for (let i = 0; i < n; i++) { const a = r() * U.TAU, w = 0.004 + r() * 0.022, q = r0 * (0.8 + r() * 0.6), R = 460; g.poly([[cx + Math.cos(a) * q, cy + Math.sin(a) * q], [cx + Math.cos(a - w) * R, cy + Math.sin(a - w) * R], [cx + Math.cos(a + w) * R, cy + Math.sin(a + w) * R]], c, { alpha }); }
    },
  };
  const gradCache = new Map(), rowBuf = new Uint32Array(W);

  /* câmera do Mode 7: projeta pontos do mundo na tela (para desenhar sprites em cima) */
  const Cam7 = {
    // devolve null se estiver atrás. s = pixels por unidade de mundo; d = distância
    project(wx, wy, wz = 0) {
      const dx = wx - this.x, dy = wy - this.y, si = Math.sin(this.ang), co = Math.cos(this.ang);
      const d = dx * si - dy * co; if (d < 2) return null;
      const l = dx * co + dy * si, s = this.f / d;
      return { x: this.cx + l * s, y: this.hor + (this.z - wz) * s, s, d };
    },
    // ponto do chão sob o pixel (sx, sy); null acima do horizonte
    ground(sx, sy) {
      const p = sy - this.hor; if (p <= 0) return null;
      const d = (this.z * this.f) / p, l = ((sx - this.cx) * d) / this.f, si = Math.sin(this.ang), co = Math.cos(this.ang);
      return [this.x + si * d + co * l, this.y - co * d + si * l];
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
