'use strict';
/* =========================================================
   EFEITOS SONOROS E SONS CONTÍNUOS
   Tudo é sintetizado aqui, em JavaScript puro, no espírito do chip
   de som do Super Nintendo: timbres "amostrados" guardados em
   vetores, envelope, ruído com relógio, filtro que fecha e eco curto.

   KA.SOM.sfx[nome]   = { vol, max, varia, gera(SR) } → Float32Array ou [E, D]
   KA.SOM.lacos[nome] = { vol, gera(SR) }      → vetor que emenda sem clique

   COMO LER UMA RECEITA: m é a "mesa" (o vetor final) e cada linha põe
   uma camada nela. Tempos em segundos, alturas em Hz.
     t início · d duração · f altura · a volume no tempo [t, v, t, v...]
     v ganho da camada · p posição (-1 esquerda, 1 direita) · w forma de onda
     lp / hp / bp  filtro grave / agudo / faixa: número ou curva [t, Hz, ...]
     q ressonância · vib [Hz, semitons] · trem [Hz, fundo] · acaso [Hz, semitons]
     sat saturação · k curvatura da queda (0 = reta)
   Nada aqui depende de outro arquivo nem de AudioContext.
   ========================================================= */
(function fabrica(root) {
  const KA = root.KA = root.KA || {}, SOM = KA.SOM = KA.SOM || { sfx: {}, lacos: {}, musicas: {} };
  SOM.sfx = SOM.sfx || {}; SOM.lacos = SOM.lacos || {};

  /* =========================================================
     1. CAIXA DE FERRAMENTAS
     ========================================================= */
  const TAU = Math.PI * 2, NT = 2048, MT = NT - 1, NB = 1 << 17, MB = NB - 1;
  let sr = 32000, sem = 1, SEN = null, BR = null; const RX = [], TAB = {};
  const R = () => { sem = (Math.imul(sem, 1664525) + 1013904223) | 0; return (sem >>> 0) / 4294967296; };   // sorteio que sempre se repete
  const entre = (a, b) => a + (b - a) * R();
  const nt = n => 440 * Math.pow(2, (n - 69) / 12);                                                         // nota MIDI → Hz
  const rasc = (k, n) => (RX[k] && RX[k].length >= n ? RX[k] : (RX[k] = new Float32Array(Math.max(n, 98304))));   // rascunhos reaproveitados
  function base() {   // tabela de seno e 4 s de ruído branco
    if (SEN) return; SEN = new Float32Array(NT + 1); for (let i = 0; i <= NT; i++) SEN[i] = Math.sin(TAU * i / NT);
    BR = new Float32Array(NB); let s = 0x2545F491; for (let i = 0; i < NB; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; BR[i] = s / 2147483648; }
  }

  /* ---------- curvas ---------- */
  // valor de uma curva de pontos no instante t (geo = interpola em oitavas)
  function val(p, t, geo) {
    if (typeof p === 'number') return p; const n = p.length; if (t <= p[0]) return p[1];
    for (let i = 2; i < n; i += 2) if (t < p[i]) { const u = (t - p[i - 2]) / (p[i] - p[i - 2]), a = p[i - 1], b = p[i + 1]; return geo ? a * Math.pow(b / a, u) : a + (b - a) * u; }
    return p[n - 1];
  }
  // volume: subida reta, queda natural (exponencial com curvatura k)
  function env(x, n, p, k) {
    if (typeof p === 'number') { x.fill(p, 0, n); return x; }
    let i = Math.min(n, Math.round(p[0] * sr)), v0 = p[1]; x.fill(v0, 0, i);
    for (let s = 2; s < p.length && i < n; s += 2) {
      const v1 = p[s + 1], f = Math.round(p[s] * sr), q = f - i, e = Math.min(n, f); if (q <= 0) { v0 = v1; continue; }
      if (v1 < v0 && k > 0) { const ek = Math.exp(-k), m = Math.exp(-k / q), A = (v0 - v1) / (1 - ek), B = v1 - A * ek; let z = A; for (; i < e; i++) { x[i] = B + z; z *= m; } }
      else { const d = (v1 - v0) / q; let v = v0; for (; i < e; i++) { x[i] = v; v += d; } }
      v0 = v1;
    }
    for (; i < n; i++) x[i] = v0; return x;
  }
  // altura: desliza em oitavas entre os pontos
  function tom(x, n, p) {
    if (typeof p === 'number') { x.fill(p, 0, n); return x; }
    let i = Math.min(n, Math.round(p[0] * sr)), v0 = p[1]; x.fill(v0, 0, i);
    for (let s = 2; s < p.length && i < n; s += 2) { const v1 = p[s + 1], f = Math.round(p[s] * sr), q = f - i, e = Math.min(n, f); if (q <= 0) { v0 = v1; continue; } const m = Math.pow(v1 / v0, 1 / q); let v = v0; for (; i < e; i++) { x[i] = v; v *= m; } v0 = v1; }
    for (; i < n; i++) x[i] = v0; return x;
  }
  // balanço regular (velocidade e fundo podem ser curvas) e balanço ao acaso
  function lfo(y, n, hz, prof, fase) { let p = (fase || 0) * NT; for (let i = 0; i < n;) { const e = Math.min(n, i + 32), t = i / sr, w = val(hz, t) * NT / sr, d = val(prof, t); for (; i < e; i++) { y[i] = d * SEN[p | 0]; p += w; if (p >= NT) p -= NT; } } return y; }
  function sorteio(y, n, hz, prof, circ) { const K = Math.max(2, Math.round(n / sr * hz)), P = []; for (let i = 0; i <= K + 1; i++) P.push(R() * 2 - 1); if (circ) { P[K] = P[0]; P[K + 1] = P[1]; } const q = K / n; let x = 0; for (let i = 0; i < n; i++) { const j = x | 0, u = x - j; y[i] = prof * (P[j] + (P[j + 1] - P[j]) * u * u * (3 - 2 * u)); x += q; } return y; }
  function dobra(F, n, y) { for (let i = 0; i < n; i++) { const z = y[i] * 0.0577623; F[i] *= 1 + z * (1 + z * (0.5 + z / 6)); } }   // y em semitons

  /* ---------- ondas de um ciclo (sem serrilhado: só os harmônicos que cabem) ---------- */
  const ONDAS = {
    sen: h => (h < 2 ? 1 : 0), tri: h => (h & 1 ? ((h >> 1) & 1 ? -1 : 1) / (h * h) : 0), quad: h => (h & 1 ? 1 / h : 0), serra: h => 1 / h,
    p25: h => Math.sin(Math.PI * h * 0.25) / h, p12: h => Math.sin(Math.PI * h * 0.125) / h,
    oco: h => [0, 1, 0.12, 0.42, 0.05, 0.16, 0.02, 0.07][h] || 0,          // madeira oca, clarinete
    orgao: h => [0, 1, 0.6, 0.35, 0.3, 0.1, 0.16, 0.04, 0.1][h] || 0,
  };
  const NIV = [1, 2, 3, 4, 6, 8, 12, 16, 24, 40];
  function onda(nome, fmax) {
    let H = 1; for (const h of NIV) if (h <= 0.47 * sr / fmax) H = h; const ch = nome + H; if (TAB[ch]) return TAB[ch];
    const a = new Float32Array(NT + 1), fn = ONDAS[nome], co = nome[0] === 'p' ? NT / 4 : 0; let pk = 0;
    for (let h = 1; h <= H; h++) { const s = h / (H + 1) * Math.PI, v = fn(h) * (H > 1 ? Math.sin(s) / s : 1); if (v) for (let i = 0; i < NT; i++) a[i] += v * SEN[(i * h + co) & MT]; }
    for (let i = 0; i < NT; i++) pk = Math.max(pk, Math.abs(a[i])); for (let i = 0; i < NT; i++) a[i] /= pk; a[NT] = a[0]; return (TAB[ch] = a);
  }
  const maior = f => { if (typeof f === 'number') return f; let m = 0; for (let i = 1; i < f.length; i += 2) if (f[i] > m) m = f[i]; return m; };

  /* ---------- filtros ---------- */
  // filtro de estado: tipo 0 grave, 1 faixa, 2 agudo. circ = laço (uma volta de aquecimento, sem gravar)
  function filtra(x, n, tipo, f, q, circ) {
    let a = 0, b = 0, a1 = 0, a2 = 0, a3 = 0; const k = 1 / q, cv = typeof f !== 'number', lim = sr * 0.46;
    for (let volta = circ ? 0 : 1; volta < 2; volta++) for (let i = 0; i < n;) {
      if (cv || i === 0) { const g = Math.tan(Math.PI * Math.min(lim, cv ? val(f, i / sr, true) : f) / sr); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
      const e = cv ? Math.min(n, i + 16) : n;
      if (!volta) for (; i < e; i++) { const v3 = x[i] - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; }
      else if (tipo === 0) for (; i < e; i++) { const v3 = x[i] - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; x[i] = v2; }
      else if (tipo === 1) for (; i < e; i++) { const v3 = x[i] - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; x[i] = v1 * k; }
      else for (; i < e; i++) { const v0 = x[i], v3 = v0 - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; x[i] = v0 - k * v1 - v2; }
    }
    return x;
  }
  function satura(x, n, k) { for (let i = 0; i < n; i++) { let v = x[i] * k; v = v > 3 ? 3 : v < -3 ? -3 : v; const w = v * v; x[i] = v * (27 + w) / (27 + 9 * w); } return x; }

  /* ---------- formantes da voz: F1 B1 F2 B2 F3 B3 F4 B4 F5 B5 e o zero do nariz (270 = sem nariz) ---------- */
  const VOG = {
    a: [780, 90, 1280, 110, 2550, 160, 3500, 230, 4500, 300, 270], A: [700, 110, 1330, 130, 2600, 180, 3550, 240, 4500, 300, 480],   // A = ã
    e: [560, 80, 1780, 110, 2550, 160, 3500, 230, 4500, 300, 270], i: [310, 60, 2200, 110, 2950, 170, 3600, 240, 4500, 300, 270],
    o: [470, 70, 860, 90, 2450, 160, 3300, 230, 4300, 300, 270], O: [500, 90, 920, 110, 2450, 180, 3350, 240, 4300, 300, 400],       // O = o nasal do ÃO
    G: [830, 105, 1420, 115, 2620, 115, 3280, 130, 4350, 230, 390],   // G = ã berrado, boca escancarada
    u: [340, 60, 760, 90, 2300, 160, 3200, 230, 4200, 300, 270], n: [280, 70, 1250, 300, 2300, 350, 3300, 400, 4400, 500, 650],
    x: [500, 80, 1500, 100, 2500, 150, 3500, 220, 4500, 300, 270], r: [430, 120, 1150, 200, 1900, 260, 3000, 340, 4200, 450, 270],
  };

  // miolo da voz: amostras i..e. S = filtros [0..9], nariz [10..13], brilho 14, fase 15, força 16, desvio 17, alterna 18, ruído 19 · C = coeficientes · G = oq, rouquidão, sopro, voz, jit, brilho
  function pregas(x, i, e, F, S, C, G) {
    const oq = G[0], rg = G[1], ar = G[2], vz = G[3], jit = G[4], tc = G[5], az = C[18], bz = C[19], cz = C[20]; let ph = S[15], amp = S[16], fj = S[17], alt = S[18], z = S[19] | 0, tl = S[14], n1 = S[10], n2 = S[11], m1 = S[12], m2 = S[13], pk = 0;
    for (; i < e; i++) {
      const dt = F[i] * fj / sr; ph += dt; if (ph >= 1) { ph -= 1; alt = 1 - alt; const q = BR[z++ & MB], h = BR[z++ & MB]; amp = (1 - rg * 0.62 * alt) * (1 + (0.05 + rg * 0.34) * q); fj = 1 + (jit + rg * 0.045) * h; }
      let g = 0; if (ph < oq) { const w = ph / oq; g = w * (2 - 3 * w); } const d = (ph - oq) / dt; if (d >= 0 && d < 1) g += 0.5 * (2 * d - d * d - 1); else if (d < 0 && d > -1) g += 0.5 * (d * d + 2 * d + 1);
      tl += tc * (g * amp * vz - tl); let y = tl + ar * BR[z++ & MB] * (ph < oq ? 0.8 : 0.3);
      for (let h = 0, l = 0; h < 10; h += 2, l += 3) { const v = C[l] * y + C[l + 1] * S[h] + C[l + 2] * S[h + 1]; S[h + 1] = S[h]; S[h] = v; y = v; }
      const v = az * (y - bz * n1 - cz * n2); n2 = n1; n1 = y; const w = C[15] * v + C[16] * m1 + C[17] * m2; m2 = m1; m1 = w; x[i] = w; const q = w < 0 ? -w : w; if (q > pk) pk = q;
    }
    S[15] = ph; S[16] = amp; S[17] = fj; S[18] = alt; S[19] = z & MB; S[14] = tl; S[10] = n1; S[11] = n2; S[12] = m1; S[13] = m2; return pk;
  }

  /* ---------- a mesa ---------- */
  class Mesa {
    constructor(dur, st, circ) { this.dur = dur; this.circ = !!circ; this.n = Math.max(16, Math.round(dur * sr)); this.E = new Float32Array(this.n); this.D = st ? new Float32Array(this.n) : null; this.k = 0; this.i0 = 0; }
    _ini(o) { const t = o.t || 0, d = o.d || (Array.isArray(o.a) ? o.a[o.a.length - 2] : this.dur - t); this.i0 = Math.round(t * sr); this.k = Math.max(1, this.circ ? Math.min(this.n, Math.round(d * sr)) : Math.min(this.n - this.i0, Math.round(d * sr))); return this.k; }
    // altura da camada, com vibrato e desafino; em laço de volta inteira fecha em número redondo de ciclos
    _alt(o, k) {
      const F = tom(rasc(2, k), k, o.f); if (o.vib) dobra(F, k, lfo(rasc(4, k), k, o.vib[0], o.vib[1], o.vib[2])); if (o.acaso) dobra(F, k, sorteio(rasc(4, k), k, o.acaso[0], o.acaso[1], this.circ && k === this.n));
      if (this.circ && k === this.n) { let s = 0; for (let i = 0; i < k; i++) s += F[i]; const c = s / sr, g = Math.max(1, Math.round(c)) / c; for (let i = 0; i < k; i++) F[i] *= g; } return F;
    }
    // filtros, volume e posição; soma na mesa
    _fim(x, k, o) {
      const c = this.circ && k === this.n; if (o.sat) satura(x, k, o.sat);
      if (o.hp) filtra(x, k, 2, o.hp, o.qh || 0.7, c); if (o.lp) filtra(x, k, 0, o.lp, o.q || 0.7, c); if (o.bp) { filtra(x, k, 1, o.bp, o.q || 2, c); if (o.bis) filtra(x, k, 1, o.bp, o.q || 2, c); }
      if (o.a !== undefined) { const A = env(rasc(1, k), k, o.a, o.k === undefined ? 4 : o.k); for (let i = 0; i < k; i++) x[i] *= A[i]; }
      if (o.trem) { const y = lfo(rasc(4, k), k, o.trem[0], 0.5, o.trem[2]); const f = o.trem[1]; for (let i = 0; i < k; i++) x[i] *= 1 - val(f, 0) * (0.5 - y[i]); }
      if (o.onda) { const y = sorteio(rasc(4, k), k, o.onda[0], 0.5, c), f = o.onda[1]; for (let i = 0; i < k; i++) x[i] *= 1 - f * (0.5 - y[i]); }   // volume que respira ao acaso
      this.poe(x, k, this.i0, o.v === undefined ? 1 : o.v, o.p || 0);
    }
    poe(x, k, i0, g, p) {
      const n = this.n, E = this.E, D = this.D, a = D ? g * Math.cos((p + 1) * Math.PI / 4) * Math.SQRT2 : g, b = g * Math.sin((p + 1) * Math.PI / 4) * Math.SQRT2;
      if (this.circ) { let j = ((i0 % n) + n) % n; for (let i = 0; i < k; i++) { E[j] += x[i] * a; if (D) D[j] += x[i] * b; if (++j === n) j = 0; } return; }
      const m = Math.min(k, n - i0); if (!D) for (let i = 0; i < m; i++) E[i0 + i] += x[i] * a; else for (let i = 0; i < m; i++) { E[i0 + i] += x[i] * a; D[i0 + i] += x[i] * b; }
    }

    // oscilador de tabela
    osc(o) { const k = this._ini(o), x = rasc(0, k), F = this._alt(o, k), T = onda(o.w || 'sen', maior(o.f) * (o.vib || o.acaso ? 1.25 : 1)), q = NT / sr; let p = (o.fase || 0) * NT; for (let i = 0; i < k; i++) { const j = p | 0, u = p - j; x[i] = T[j] + (T[j + 1] - T[j]) * u; p += F[i] * q; if (p >= NT) p -= NT; } this._fim(x, k, o); return this; }
    // dois osciladores em FM: r = razão da moduladora, i = índice no tempo (sinos, vidros, eletrônicos)
    fm(o) { const k = this._ini(o), x = rasc(0, k), F = this._alt(o, k), I = env(rasc(3, k), k, o.i, 3), c = NT / sr, w = NT / TAU, r = o.r; let p = 0, q = 0; for (let i = 0; i < k; i++) { const d = F[i] * c, s = p + I[i] * w * SEN[q | 0] + 65536, j = s | 0, u = s - j, h = j & MT; x[i] = SEN[h] + (SEN[h + 1] - SEN[h]) * u; p += d; if (p >= NT) p -= NT; q += d * r; while (q >= NT) q -= NT; } this._fim(x, k, o); return this; }
    // várias notas com o mesmo envelope e filtro (metais, cordas, coro): notas [[Hz, força, posição], ...] · det desafino · abre largura · sobe curva de altura (1 = na nota) · vias filtros em paralelo
    coro(o) {
      const k = this._ini(o), G = tom(rasc(2, k), k, o.sobe || 1), D = this.D, xe = rasc(0, k), xd = rasc(7, k), q = NT / sr, v = o.v === undefined ? 1 : o.v; xe.fill(0, 0, k); if (D) xd.fill(0, 0, k); if (o.vib) dobra(G, k, lfo(rasc(4, k), k, o.vib[0], o.vib[1], o.vib[2]));
      for (const [f0, fo, p0] of o.notas) for (const s of o.det ? [-1, 1] : [0]) {
        let f = f0 * (1 + s * (o.det || 0)); if (this.circ && k === this.n) f = Math.round(f * this.dur) / this.dur; const T = onda(o.w || 'serra', f * 1.12), w = f * q, p = Math.max(-1, Math.min(1, (p0 || 0) + s * (o.abre || 0))), a = fo * (D ? Math.cos((p + 1) * Math.PI / 4) * Math.SQRT2 : 1), b = fo * Math.sin((p + 1) * Math.PI / 4) * Math.SQRT2; let h = R() * NT;
        if (D) for (let i = 0; i < k; i++) { const j = h | 0, y = T[j] + (T[j + 1] - T[j]) * (h - j); xe[i] += y * a; xd[i] += y * b; h += w * G[i]; if (h >= NT) h -= NT; } else for (let i = 0; i < k; i++) { const j = h | 0; xe[i] += (T[j] + (T[j + 1] - T[j]) * (h - j)) * a; h += w * G[i]; if (h >= NT) h -= NT; }
      }
      const sai = (x, p) => { const g = D ? v * Math.SQRT1_2 : v; if (!o.vias) return this._fim(x, k, Object.assign({}, o, { v: g, p })); const y = rasc(8, k); for (let i = 0; i < k; i++) y[i] = x[i]; for (const q of o.vias) { for (let i = 0; i < k; i++) x[i] = y[i]; this._fim(x, k, Object.assign({}, o, q, { v: g * (q.v === undefined ? 1 : q.v), p })); } };
      sai(xe, D ? -1 : 0); if (D) sai(xd, 1); return this;
    }
    // um sinal feito à mão (fn escreve nele) passando por vários filtros em paralelo
    vias(o, fn, L) { const k = this._ini(o), y = rasc(7, k); y.fill(0, 0, k); fn(y, k); for (const q of L) { const x = rasc(0, k); for (let i = 0; i < k; i++) x[i] = y[i]; this._fim(x, k, Object.assign({}, o, q)); } return this; }
    // ruído; clk = relógio do ruído em Hz (degraus ásperos, a marca do console)
    ruido(o) {
      const k = this._ini(o), x = rasc(0, k), s = (R() * NB) | 0;
      if (o.clk) { const F = tom(rasc(2, k), k, o.clk); let p = 0, j = s, v = BR[s]; for (let i = 0; i < k; i++) { p += F[i] / sr; if (p >= 1) { p -= 1; v = BR[++j & MB]; } x[i] = v; } } else { const g = Math.sqrt(sr / 32000); for (let i = 0; i < k; i++) x[i] = BR[(s + i) & MB] * g; }
      this._fim(x, k, o); return this;
    }
    // estalos soltos: n por segundo (número ou curva); óleo, papel, brasa, chuva
    estalos(o) { const k = this._ini(o), x = rasc(0, k), s = (R() * NB) | 0, z = (R() * NB) | 0, g = 3 * sr / 32000; for (let i = 0; i < k;) { const e = Math.min(k, i + 64), lim = 2 * val(o.n, i / sr) / sr - 1; for (; i < e; i++) { const h = BR[(s + i * 5) & MB]; if (h < lim) { const v = BR[(z + i) & MB]; x[i] = v * v * v * g; } else x[i] = 0; } } this._fim(x, k, o); return this; }
    // corpo batido (metal, madeira, vidro): m = [[razão, força, segundos até sumir], ...]
    modos(o) {
      const i0 = Math.round((o.t || 0) * sr), v0 = o.v === undefined ? 1 : o.v, p = o.p || 0, D = this.D, a = D ? Math.cos((p + 1) * Math.PI / 4) * Math.SQRT2 : 1, b = Math.sin((p + 1) * Math.PI / 4) * Math.SQRT2, n = this.n, E = this.E, ab = o.ab || 1;
      for (const [r, fo, te] of o.m) {
        const f = o.f * r; if (f > sr * 0.45) continue; const w = TAU * f / sr, te2 = te * ab, d = Math.exp(-6.91 / (te2 * sr)), c1 = 2 * d * Math.cos(w), c2 = d * d; let y1 = 0, y0 = v0 * fo * d * Math.sin(w), k = Math.round(te2 * 1.15 * sr); if (!this.circ) k = Math.min(k, n - i0);
        if (this.circ) { let j = i0 % n; for (let i = 0; i < k; i++) { E[j] += y1 * a; if (D) D[j] += y1 * b; const y = c1 * y0 - c2 * y1; y1 = y0; y0 = y; if (++j === n) j = 0; } }
        else if (!D) for (let i = i0, e = i0 + k; i < e; i++) { E[i] += y1; const y = c1 * y0 - c2 * y1; y1 = y0; y0 = y; }
        else for (let i = i0, e = i0 + k; i < e; i++) { E[i] += y1 * a; D[i] += y1 * b; const y = c1 * y0 - c2 * y1; y1 = y0; y0 = y; }
      } return this;
    }
    /* voz sintetizada: pulsos da glote → formantes em série.
       fo [t, 'A', t, 'O'...] vogais · esc tamanho da cabeça (1 = adulto) · ar sopro · vz voz (0 = só sopro)
       rouco 0..1 rouquidão · jit tremor da corda vocal · oq abertura · bri brilho (Hz) · niv 0..1 iguala a força das vogais
       · pre reforço dos agudos acima de 1,7 kHz (0 = conversa, 2 = fala alta, [3, 3] = dois estágios, berro) */
    voz(o) {
      const k = this._ini(o), x = rasc(0, k), F = this._alt(o, k), S = new Float64Array(20), C = new Float64Array(21), G = new Float64Array(6), esc = o.esc || 1, fo = o.fo, P = new Float64Array(11), nz = 2 * Math.exp(-Math.PI * 90 / sr); let pk = 1e-9;
      const coef = (j, f, b) => { const c = -Math.exp(-TAU * b / sr), B = 2 * Math.exp(-Math.PI * b / sr) * Math.cos(TAU * Math.min(f, sr * 0.46) / sr); C[j] = 1 - B - c; C[j + 1] = B; C[j + 2] = c; };
      G[0] = o.oq || 0.6; G[4] = o.jit === undefined ? 0.012 : o.jit; G[5] = 1 - Math.exp(-TAU * (o.bri || 3200) / sr); S[16] = S[17] = 1; S[19] = (R() * NB) | 0; coef(15, 270 * esc, 90); C[20] = -Math.exp(-TAU * 90 / sr);
      for (let i = 0; i < k; i += 48) {
        const t = i / sr, rg = G[1] = val(o.rouco || 0, t); G[2] = val(o.ar === undefined ? 0.06 : o.ar, t); G[3] = val(o.vz === undefined ? 1 : o.vz, t);
        let s = 0; while (s + 2 < fo.length && t >= fo[s + 2]) s += 2; const A = VOG[fo[s + 1]], B = VOG[fo[Math.min(fo.length - 1, s + 3)]], u0 = s + 2 < fo.length ? Math.max(0, (t - fo[s]) / (fo[s + 2] - fo[s])) : 0, u = u0 * u0 * (3 - 2 * u0);
        for (let j = 0; j < 11; j++) P[j] = A[j] + (B[j] - A[j]) * u; for (let j = 0; j < 5; j++) coef(j * 3, P[j * 2] * esc, P[j * 2 + 1] * (1 + rg * 0.5)); C[19] = nz * Math.cos(TAU * P[10] * esc / sr); C[18] = 1 / (1 - C[19] - C[20]);
        const q = pregas(x, i, Math.min(k, i + 48), F, S, C, G); if (q > pk) pk = q;
      }
      if (o.pre) for (const g of [].concat(o.pre)) { const c = 1 - Math.exp(-TAU * 1700 / sr); let l = 0; pk = 1e-9; for (let i = 0; i < k; i++) { l += c * (x[i] - l); const v = x[i] += g * (x[i] - l), q = v < 0 ? -v : v; if (q > pk) pk = q; } }
      if (o.niv) { // blocos de 12 ms puxados para a mesma força, com passagem suave entre eles
        const W = Math.round(0.012 * sr), N = Math.ceil(k / W), g = new Float64Array(N + 2); let mx = 1e-9; for (let b = 0; b < N; b++) { let q = 0; const e = Math.min(k, (b + 1) * W); for (let i = b * W; i < e; i++) q += x[i] * x[i]; g[b] = Math.sqrt(q / Math.max(1, e - b * W)); if (g[b] > mx) mx = g[b]; }
        for (let b = 0; b < N; b++) g[b] = Math.pow(mx / Math.max(g[b], mx * 0.05), o.niv); g[N] = g[N + 1] = g[N - 1]; pk = 1e-9; for (let i = 0; i < k; i++) { const h = Math.max(0, i / W - 0.5), b = h | 0, v = x[i] *= g[b] + (g[b + 1] - g[b]) * (h - b), q = v < 0 ? -v : v; if (q > pk) pk = q; }
      }
      for (let i = 0; i < k; i++) x[i] /= pk; this._fim(x, k, o); return this;
    }
    // joga aqui um trecho pronto (outra mesa), r = velocidade (muda altura e tamanho)
    grao(g, t, v, p, r) { const a = g.E, k = Math.min(this.n, Math.floor((g.n - 2) / r)), x = rasc(0, k); let q = 0; for (let i = 0; i < k; i++) { const j = q | 0; x[i] = a[j] + (a[j + 1] - a[j]) * (q - j); q += r; } this.poe(x, k, Math.round(t * sr), v, p); return this; }

    /* ---------- tratamento da mesa inteira ---------- */
    lados() { return this.D ? [this.E, this.D] : [this.E]; }
    sat(k) { for (const x of this.lados()) satura(x, this.n, k); return this; }
    lp(f, q) { for (const x of this.lados()) filtra(x, this.n, 0, f, q || 0.7, this.circ); return this; }
    hp(f, q) { for (const x of this.lados()) filtra(x, this.n, 2, f, q || 0.7, this.circ); return this; }
    // eco do console: atraso t, retorno fb, volume g, retorno filtrado (sem graves, abafado em lp Hz); em estéreo troca de lado
    eco(t, fb, g, lp) {
      const n = this.n, d = Math.round(t * sr), c = 1 - Math.exp(-TAU * (lp || 3500) / sr), h = 1 - Math.exp(-TAU * 240 / sr), b = [0, 0], L = this.lados(), W = L.map((_, j) => rasc(5 + j, n)); for (const w of W) w.fill(0, 0, Math.min(d, n)); const z = [0, 0], s = L.length - 1;
      for (let i = d; i < n; i++) for (let j = 0; j <= s; j++) { const v = L[j][i - d] + fb * W[s - j][i - d]; z[j] += c * (v - z[j]); b[j] += h * (z[j] - b[j]); W[j][i] = z[j] - b[j]; }
      for (let j = 0; j <= s; j++) { const x = L[j], w = W[s - j]; for (let i = d; i < n; i++) x[i] += g * w[i]; } return this;
    }
    // sala: quatro ecos curtos em paralelo + dois difusores (só para o que é grande)
    sala(seg, g, lp) {
      const n = this.n, c = 1 - Math.exp(-TAU * (lp || 2600) / sr); this.lados().forEach((x, l) => {
        const y = rasc(5, n); y.fill(0, 0, n);
        for (const ms of l ? [31.3, 36.1, 41.9, 45.7] : [29.7, 37.1, 41.1, 43.7]) { const d = Math.round(ms * sr / 1000), fb = Math.pow(10, -3 * ms / 1000 / seg), w = rasc(6, n); let z = 0; for (let i = 0; i < d && i < n; i++) w[i] = 0; for (let i = d; i < n; i++) { z += c * (w[i - d] - z); w[i] = x[i - d] + fb * z; y[i] += w[i]; } }
        for (const ms of l ? [5.3, 1.9] : [5, 1.7]) { const d = Math.round(ms * sr / 1000), w = rasc(6, n); for (let i = 0; i < n; i++) { const h = i >= d ? w[i - d] : 0, v = y[i] + 0.6 * h; w[i] = v; y[i] = h - 0.6 * v; } }
        for (let i = 0; i < n; i++) x[i] += g * 0.5 * y[i];
      }); return this;
    }
  }

  /* ---------- acabamento: abafado de 32 kHz, sem corrente contínua, pontas em zero, pico igual ---------- */
  function acaba(m, o) {
    const n = m.n, L = m.lados(); let pk = 1e-9;
    for (const x of L) {
      filtra(x, n, 0, Math.min(o.teto || 13500, sr * 0.43), 0.6, m.circ);
      if (!m.circ) {
        const c = Math.exp(-TAU * 22 / sr); let a = 0, b = 0; for (let i = 0; i < n; i++) { const v = x[i]; b = v - a + c * b; a = v; x[i] = b; }
        const e = Math.max(2, Math.round((o.ent || 0.0006) * sr)), s = Math.min(n >> 1, Math.max(8, Math.round((o.sai || 0.012) * sr))); for (let i = 0; i < e; i++) x[i] *= i / e; for (let i = 0; i < s; i++) x[n - 1 - i] *= i / s;
        let q = 0; for (let i = 0; i < n; i++) q += x[i]; q /= n; for (let i = 0; i < n; i++) { const u = i / (n - 1); x[i] -= q * 6 * u * (1 - u); }
      } else { let q = 0; for (let i = 0; i < n; i++) q += x[i]; q /= n; for (let i = 0; i < n; i++) x[i] -= q; }
      for (let i = 0; i < n; i++) { const v = x[i] < 0 ? -x[i] : x[i]; if (v > pk) pk = v; }
    }
    const g = (o.pico || 0.9) / pk; for (const x of L) for (let i = 0; i < n; i++) x[i] *= g; return m.D ? [m.E, m.D] : m.E;
  }
  function faz(SR, nome, dur, fn, o, circ) { sr = SR || 32000; base(); let h = 7; for (let i = 0; i < nome.length; i++) h = (Math.imul(h, 31) + nome.charCodeAt(i)) | 0; sem = h; const m = new Mesa(dur, o.st, circ); fn(m); return acaba(m, o); }
  // sons que o ajudante (seção 12) já deixou prontos: são entregues uma vez e esquecidos, para não ocupar memória em dobro
  const PRONTO = new Map(), FEITO = new Set();
  const pega = (ch, SR, f) => { const v = PRONTO.get(ch); PRONTO.delete(ch); FEITO.add(ch); return v && SR === 32000 ? v : f(); };
  // o que se repete muito muda um tiquinho de altura a cada toque (0.05 = até 5% para cima ou para baixo), para não virar metralhadora
  const VARIA = { type: 0.045, step: 0.09, land: 0.06, throw: 0.05, catch: 0.05, tac: 0.06, bump: 0.05, climb: 0.06, swim: 0.07, splash: 0.05, eat: 0.05, box: 0.06, break: 0.06, stomp: 0.03, hit: 0.06, kill: 0.04, shoot: 0.03, zap: 0.05, explode: 0.07, bark: 0.05, whine: 0.04, pigeon: 0.07, paper: 0.08, glass: 0.05, metal: 0.05, hole: 0.06, coffee: 0.05, polyhit: 0.05, sizzle: 0.05, fireworks: 0.08, groan: 0.05, whoosh: 0.04 };
  // som(nome, volume, duração, receita, { st: estéreo, max: cópias ao mesmo tempo, sai: fim suave })
  const som = (nome, vol, dur, fn, o = {}) => { SOM.sfx[nome] = { vol, max: o.max || 3, varia: VARIA[nome] || 0, gera(SR) { return pega('sfx:' + nome, SR, () => faz(SR, nome, dur, fn, o, false)); } }; };
  const laco = (nome, vol, dur, fn, o = {}) => { SOM.lacos[nome] = { vol, gera(SR) { return pega('lacos:' + nome, SR, () => faz(SR, nome, dur, fn, o, true)); } }; };

  /* =========================================================
     2. TIMBRES QUE SE REPETEM (n = nota MIDI, 60 = dó central)
     ========================================================= */
  // sininho de vidro: o "plim" do jogo (r = 3 soa doce; 3.5 soa a bronze)
  const sino = (m, t, n, v, d, p = 0, br = 1, r = 3.01) => { const f = nt(n); m.fm({ t, f, r, i: [0, 1.25 * br, d * 0.25, 0.22 * br, d, 0], a: [0, 0, 0.0015, 1, d, 0], k: 5, v, p }); m.osc({ t, f: f * 2.003, a: [0, 0, 0.001, 1, d * 0.45, 0], k: 5, v: v * 0.3, p }); };
  // marimba de plástico: corpo redondo, ataque de madeira
  const tecla = (m, t, n, v, d, p = 0) => { const f = nt(n); m.osc({ t, f, a: [0, 0, 0.002, 1, d, 0], k: 4.5, v, p }); m.osc({ t, f: f * 2, a: [0, 0, 0.002, 1, d * 0.5, 0], k: 5, v: v * 0.2, p }); m.osc({ t, f: f * 3.98, a: [0, 0, 0.001, 1, Math.min(0.05, d), 0], k: 5, v: v * 0.26, p }); };
  // pulso de videogame com filtro que fecha
  const pulso = (m, t, n, v, d, p = 0, w = 'p25') => m.osc({ t, f: nt(n), w, a: [0, 0, 0.003, 1, d * 0.6, 0.6, d, 0], k: 2.5, lp: [0, 5200, d, 1500], v, p });
  // metais de orquestra amostrada: dois serrotes, filtro que abre, chegada por baixo
  const metais = (m, t, notas, d, br = 1, v = 1) => m.coro({ t, notas: notas.map(([n, f, p]) => [nt(n), f, p || 0]), w: 'serra', det: 0.0025, abre: 0.25, sobe: [0, 0.965, 0.04, 1], a: [0, 0, 0.014, 1, 0.09, 0.8, d * 0.72, 0.66, d, 0], k: 2.5, lp: [0, 700, 0.045, 3800 * br, 0.22, 2300 * br, d, 800], q: 0.9, v: v * 0.55 });
  const prato = (m, t, v, d, p = 0) => { m.ruido({ t, a: [0, 0, 0.001, 1, 0.05, 0.55, d, 0], k: 4, hp: 5200, v: v * 0.8, p }); m.ruido({ t, a: [0, 0, 0.001, 1, d * 0.6, 0], k: 4, clk: 7300, bp: 6200, q: 1.2, v: v * 0.7, p: -p }); };
  const tambor = (m, t, f0, f1, d, v, sat = 1.5) => m.osc({ t, f: [0, f0, d * 0.3, f1 * 1.15, d, f1], a: [0, 0, 0.002, 1, d, 0], k: 3.6, sat, v });
  const bolha = (m, t, f, d, v, p = 0, k = 1.9) => m.osc({ t, f: [0, f, d, f * k], a: [0, 0, 0.004, 1, d, 0], k: 3, v, p });
  const clique = (m, t, f, v, p = 0) => { m.modos({ t, f, m: [[1, 1, 0.014], [1.73, 0.7, 0.01], [2.61, 0.5, 0.007]], v, p }); m.ruido({ t, a: [0, 0, 0.0004, 1, 0.006, 0], hp: 2500, v: v * 0.5, p }); };

  /* =========================================================
     3. INTERFACE
     ========================================================= */
  som('move', 0.57, 0.08, m => { m.osc({ f: [0, 1500, 0.012, 1175, 0.08, 1165], w: 'tri', a: [0, 0, 0.0015, 1, 0.075, 0], k: 5 }); m.osc({ f: 2350, a: [0, 0, 0.001, 1, 0.03, 0], v: 0.2 }); m.ruido({ a: [0, 0, 0.0005, 1, 0.007, 0], hp: 3000, v: 0.1 }); }, { max: 2 });
  som('ok', 0.44, 0.46, m => { pulso(m, 0, 86, 0.5, 0.07, -0.25); pulso(m, 0.055, 93, 0.5, 0.17, 0.25); sino(m, 0.055, 93, 0.4, 0.32); sino(m, 0.055, 90, 0.22, 0.3, 0.3); m.eco(0.09, 0.3, 0.2, 3600); }, { st: 1, max: 2 });
  som('back', 0.37, 0.2, m => { tecla(m, 0, 81, 0.7, 0.08); tecla(m, 0.055, 74, 0.85, 0.14); }, { max: 2 });
  som('pause', 0.48, 0.52, m => { for (const [t, n, v, d] of [[0, 86, 0.6, 0.08], [0.07, 86, 0.6, 0.08], [0.17, 81, 0.75, 0.2]]) { pulso(m, t, n, v * 0.55, d); sino(m, t, n, v * 0.55, d * 1.3); } m.eco(0.1, 0.32, 0.26, 2800); }, { st: 1, max: 1 });
  // voz de teclado dos diálogos: uma sílaba arredondada (toca 15 vezes por segundo)
  som('type', 0.59, 0.052, m => { m.osc({ f: [0, 380, 0.014, 445, 0.052, 415], w: 'tri', a: [0, 0, 0.007, 1, 0.022, 0.85, 0.052, 0], k: 1.4 }); m.osc({ f: [0, 380, 0.014, 445, 0.052, 415], w: 'p25', a: [0, 0, 0.007, 1, 0.045, 0], k: 1.6, bp: 1050, q: 1.6, v: 0.5 }); }, { max: 2, ent: 0.002, sai: 0.008 });
  som('radio', 0.21, 0.27, m => { m.ruido({ a: [0, 0, 0.002, 1, 0.025, 0.5, 0.045, 0], bp: 1900, q: 1.2, clk: 9000, v: 0.9 }); m.osc({ t: 0.045, f: 1245, w: 'quad', a: [0, 0, 0.003, 1, 0.05, 0.8, 0.06, 0], bp: 1700, q: 0.8, v: 0.55 }); m.osc({ t: 0.11, f: 1661, w: 'quad', a: [0, 0, 0.003, 1, 0.07, 0.7, 0.085, 0], bp: 1900, q: 0.8, v: 0.55 }); m.ruido({ t: 0.19, a: [0, 0, 0.004, 1, 0.07, 0], bp: 2300, q: 1, clk: 8000, v: 0.4 }); }, { max: 2 });
  som('save', 0.32, 0.95, m => { [79, 83, 86, 91].forEach((n, i) => sino(m, i * 0.075, n, 0.5 + i * 0.08, i === 3 ? 0.6 : 0.3, [-0.4, 0.3, -0.2, 0.1][i])); m.osc({ t: 0.22, f: nt(79), w: 'tri', a: [0, 0, 0.03, 1, 0.5, 0], v: 0.3 }); m.eco(0.12, 0.35, 0.25, 3200); }, { st: 1, max: 1 });
  som('erro', 0.39, 0.27, m => { for (const t of [0, 0.13]) { m.osc({ t, f: [0, 168, 0.11, 156], w: 'p25', a: [0, 0, 0.004, 1, 0.08, 0.8, 0.11, 0], k: 1.5, lp: 1900, v: 0.7 }); m.osc({ t, f: [0, 238, 0.11, 221], w: 'quad', a: [0, 0, 0.004, 1, 0.08, 0.7, 0.11, 0], k: 1.5, lp: 1500, v: 0.45 }); } }, { max: 1 });
  // carimbo de verdade: mola, pancada na mesa, papel e a mola voltando
  som('stamp', 0.56, 0.42, m => { clique(m, 0, 1900, 0.25); tambor(m, 0.012, 185, 60, 0.18, 1, 2.2); m.ruido({ t: 0.012, a: [0, 0, 0.001, 1, 0.055, 0], lp: [0, 6000, 0.055, 1100], v: 1.1 }); m.modos({ t: 0.012, f: 262, m: [[1, 1, 0.13], [1.93, 0.9, 0.09], [3.17, 0.8, 0.06], [5.4, 0.5, 0.04]], v: 0.75 }); m.ruido({ t: 0.035, a: [0, 0, 0.008, 1, 0.09, 0], bp: 1300, q: 1.4, v: 0.4 }); clique(m, 0.15, 1450, 0.25); m.sat(1.9); m.sala(0.22, 0.2, 2400); }, { max: 2 });
  som('count', 0.93, 0.05, m => { m.modos({ f: 2280, m: [[1, 1, 0.03], [1.62, 0.55, 0.018], [2.31, 0.4, 0.012]] }); m.osc({ f: 1175, w: 'tri', a: [0, 0, 0.001, 1, 0.035, 0], v: 0.6 }); }, { max: 2 });
  // nota do cartão de ponto: acorde de orquestra com prato e brilho
  som('rank', 0.61, 1.5, m => { tambor(m, 0, 140, 73, 0.3, 0.8); prato(m, 0, 0.5, 0.9, 0.3); metais(m, 0, [[50, 0.5], [57, 0.4, -0.3], [62, 0.45, 0.3], [66, 0.42, -0.5], [69, 0.42, 0.5], [74, 0.4]], 0.9, 1.35); m.sat(1.7); [86, 90, 93, 98].forEach((n, i) => sino(m, 0.05 + i * 0.06, n, 0.3, 0.6, i & 1 ? 0.6 : -0.6)); m.eco(0.13, 0.36, 0.24, 2800); }, { st: 1, max: 1, sai: 0.1 });
  som('whoosh', 0.43, 0.42, m => { m.ruido({ a: [0, 0, 0.15, 1, 0.38, 0], k: 2, bp: [0, 260, 0.17, 2300, 0.38, 420], q: 1.7, v: 1, p: -0.7 }); m.ruido({ t: 0.045, a: [0, 0, 0.14, 1, 0.37, 0], k: 2, bp: [0, 320, 0.16, 2900, 0.37, 520], q: 1.7, v: 1, p: 0.7 }); m.ruido({ a: [0, 0, 0.17, 1, 0.36, 0], k: 2, lp: 480, v: 0.8 }); }, { st: 1, max: 2, sai: 0.03 });
  som('impact', 0.71, 0.9, m => { tambor(m, 0, 150, 42, 0.55, 0.95, 2.6); m.ruido({ a: [0, 0, 0.001, 1, 0.08, 0.5, 0.55, 0], lp: [0, 8000, 0.09, 1900, 0.55, 260], v: 1.15, p: -0.25 }); m.ruido({ a: [0, 0, 0.001, 1, 0.12, 0], clk: [0, 9000, 0.12, 2500], v: 0.55, p: 0.35 }); m.ruido({ a: [0, 0, 0.001, 1, 0.3, 0], bp: [0, 900, 0.3, 420], q: 0.7, v: 0.7, p: 0.2 }); m.modos({ f: 196, m: [[1, 1, 0.3], [2.43, 0.8, 0.2], [4.1, 0.5, 0.12]], v: 0.5 }); m.sala(0.7, 0.3, 2200); m.sat(1.7); }, { st: 1, max: 2, sai: 0.12 });
  // o vilão apareceu: "ta-DUUUM" de orquestra grave, com trítono e tímpano
  som('dun', 0.77, 2.1, m => { metais(m, 0, [[37, 0.5], [49, 0.5], [55, 0.3]], 0.11); tambor(m, 0, 92, 69, 0.12, 0.6); metais(m, 0.115, [[38, 0.7], [50, 0.62, -0.3], [53, 0.45, 0.4], [56, 0.5, -0.5], [62, 0.45, 0.5]], 1.45, 1.6); tambor(m, 0.115, 96, 73.4, 1.1, 1, 1.8); m.osc({ t: 0.115, f: 36.7, a: [0, 0, 0.01, 1, 1.3, 0], k: 2.5, v: 0.5 }); m.ruido({ t: 0.115, a: [0, 0, 0.002, 1, 0.12, 0], lp: 1400, v: 0.5 }); m.sat(1.5); m.sala(1.1, 0.26, 1900); }, { st: 1, max: 1, sai: 0.35 });
  // PLIM! o e-mail: apoio curto e um sino aberto que tremula e ecoa de um lado para o outro
  som('mail', 0.57, 1.55, m => { sino(m, 0, 84, 0.5, 0.12, -0.2); for (const [e, p] of [[1, -0.35], [1.004, 0.35]]) { const f = nt(91) * e; m.fm({ t: 0.062, f, r: 3.5, i: [0, 1.7, 0.16, 0.5, 0.9, 0.05], a: [0, 0, 0.0015, 1, 0.12, 0.62, 1.0, 0], k: 3.6, trem: [9, 0.28], v: 0.5, p }); m.osc({ t: 0.062, f: f * 2, a: [0, 0, 0.001, 1, 0.55, 0], k: 4, v: 0.22, p: -p }); } m.osc({ t: 0.062, f: nt(79), a: [0, 0, 0.002, 1, 0.5, 0], k: 4, v: 0.3 }); clique(m, 0.06, 3900, 0.12); m.eco(0.17, 0.42, 0.34, 4200); }, { st: 1, max: 1, sai: 0.15 });
  som('phone', 0.29, 1.05, m => { const f = []; for (let i = 0; i < 14; i++) { const h = i & 1 ? 1319 : 1047; f.push(i * 0.026, h, (i + 1) * 0.026, h); } for (const t of [0, 0.46]) { m.osc({ t, f, w: 'quad', a: [0, 0, 0.004, 1, 0.3, 0.8, 0.364, 0], k: 2, lp: 3600, v: 0.5 }); m.osc({ t, f: f.map((q, i) => (i & 1 ? q * 2.01 : q)), a: [0, 0, 0.004, 1, 0.3, 0.7, 0.364, 0], k: 2, v: 0.35 }); } m.sala(0.3, 0.16, 3500); }, { max: 1 });
  // fita voltando: assobio que sobe e desce cada vez mais rápido
  som('rewind', 0.36, 0.95, m => { const f = [0, 500]; let t = 0; for (let i = 0; i < 11; i++) { t += 0.135 * Math.pow(0.88, i); f.push(t, i & 1 ? 420 + i * 30 : 1900 + i * 90); } m.osc({ d: 0.9, f, w: 'serra', lp: 3200, a: [0, 0, 0.03, 1, 0.8, 0.8, 0.9, 0], k: 1.5, trem: [31, 0.55], v: 0.5 }); m.osc({ d: 0.9, f: f.map((q, i) => (i & 1 ? q * 1.5 : q)), a: [0, 0, 0.03, 1, 0.8, 0.8, 0.9, 0], k: 1.5, v: 0.4 }); m.ruido({ d: 0.9, bp: f.map((q, i) => (i & 1 ? q * 2.2 : q)), q: 2.5, a: [0, 0, 0.03, 1, 0.8, 0.9, 0.9, 0], trem: [31, 0.7], v: 0.5 }); }, { max: 1 });
  // ta-ta-TÁÁÁ! (o acorde final cai em 0,33 s, junto com o letreiro)
  som('tada', 0.54, 1.9, m => { for (const t of [0, 0.166]) { metais(m, t, [[55, 0.4, -0.5], [62, 0.36, -0.25], [67, 0.36], [71, 0.36, 0.25], [74, 0.4, 0.5]], 0.13, 1.15); m.ruido({ t, a: [0, 0, 0.001, 1, 0.07, 0], bp: 1900, q: 0.8, v: 0.35 }); } metais(m, 0.333, [[48, 0.45, -0.6], [55, 0.36, -0.4], [60, 0.4, -0.2], [64, 0.36], [67, 0.36, 0.2], [72, 0.42, 0.4], [76, 0.38, 0.6]], 1.1, 1.25); tambor(m, 0.333, 130, 65, 0.4, 0.8); prato(m, 0.333, 0.55, 1.1, 0.4); [84, 88, 91].forEach((n, i) => sino(m, 0.36 + i * 0.05, n, 0.22, 0.6, i - 1)); m.sat(1.8); m.eco(0.14, 0.35, 0.22, 3000); }, { st: 1, max: 1, sai: 0.2 });
  // vinheta do estúdio: cinco sinos e um acorde que floresce
  som('logo', 0.54, 2.15, m => { [[0, 74, 0.5], [0.14, 78, 0.5], [0.28, 83, 0.55], [0.42, 81, 0.55], [0.7, 90, 0.7]].forEach(([t, n, v], i) => { sino(m, t, n, v, i === 4 ? 1.2 : 0.5, [-0.5, 0.4, -0.3, 0.3, 0][i]); tecla(m, t, n - 12, v * 0.4, 0.3); }); m.coro({ t: 0.62, notas: [[50, 0.3], [57, 0.24], [62, 0.22], [66, 0.2], [69, 0.2], [76, 0.14]].map(([n, v]) => [nt(n), v, 0]), det: 0.003, abre: 0.55, a: [0, 0, 0.12, 1, 0.5, 0.8, 1.35, 0], k: 2, lp: [0, 500, 0.3, 2400, 1.35, 700], v: 0.8 }); prato(m, 0.7, 0.18, 0.9); for (let i = 0; i < 7; i++) sino(m, 0.78 + i * 0.07, [98, 93, 102, 95, 100, 98, 105][i], 0.09, 0.4, i & 1 ? 0.8 : -0.8); m.eco(0.17, 0.4, 0.28, 3400); }, { st: 1, max: 1, sai: 0.3 });

  /* =========================================================
     4. KINHU
     ========================================================= */
  // pulo: sobe uma oitava e pouco com corpo macio e um sopro de pano
  som('jump', 0.31, 0.21, m => { const f = [0, 300, 0.03, 372, 0.2, 790]; m.osc({ f, w: 'p25', a: [0, 0, 0.004, 1, 0.07, 0.72, 0.2, 0], k: 2, lp: [0, 1500, 0.2, 3300], v: 0.62 }); m.osc({ f, a: [0, 0, 0.004, 1, 0.09, 0.8, 0.2, 0], k: 1.8, v: 0.6 }); m.ruido({ a: [0, 0, 0.008, 1, 0.07, 0], bp: [0, 700, 0.07, 1800], q: 1, v: 0.3 }); }, { max: 2 });
  som('land', 0.43, 0.12, m => { tambor(m, 0, 210, 84, 0.09, 0.8, 1.8); m.ruido({ a: [0, 0, 0.001, 1, 0.045, 0], lp: 1600, v: 0.9 }); m.modos({ f: 372, m: [[1, 1, 0.06], [1.9, 0.6, 0.04]], v: 0.4 }); m.ruido({ t: 0.014, a: [0, 0, 0.001, 1, 0.02, 0], bp: 2100, q: 0.9, v: 0.6 }); m.sat(1.3); }, { max: 2 });
  som('step', 0.8, 0.06, m => { m.osc({ f: [0, 210, 0.04, 105], a: [0, 0, 0.002, 1, 0.045, 0], v: 0.7 }); m.ruido({ a: [0, 0, 0.002, 1, 0.03, 0], bp: 950, q: 0.9, v: 0.9 }); m.ruido({ t: 0.014, a: [0, 0, 0.001, 1, 0.014, 0], bp: 2600, q: 1.2, v: 0.28 }); }, { max: 2 });
  // chinelo girando no ar: sopro picotado que sobe
  som('throw', 0.42, 0.21, m => { m.ruido({ a: [0, 0, 0.03, 1, 0.2, 0], k: 2.2, bp: [0, 800, 0.09, 2900, 0.2, 1500], q: 1.8, trem: [34, 0.75], v: 1.1 }); m.osc({ f: [0, 330, 0.07, 690, 0.18, 520], w: 'tri', a: [0, 0, 0.01, 1, 0.17, 0], k: 2.5, trem: [34, 0.5], v: 0.5 }); }, { max: 3 });
  som('catch', 0.65, 0.11, m => { m.osc({ f: [0, 300, 0.03, 470, 0.1, 500], w: 'tri', a: [0, 0, 0.002, 1, 0.095, 0], k: 4, v: 0.8 }); m.ruido({ a: [0, 0, 0.001, 1, 0.022, 0], bp: 1500, q: 0.9, v: 0.8 }); tambor(m, 0, 190, 110, 0.05, 0.5); }, { max: 2 });
  // chinelada: PLÁFT! sola batendo de chapa (duas batidas coladas) com corpo
  som('tac', 0.6, 0.17, m => { m.ruido({ a: [0, 0, 0.0008, 1, 0.012, 0.25, 0.05, 0], k: 3, bp: [0, 2300, 0.05, 1100], q: 0.7, v: 1.2 }); m.ruido({ t: 0.011, a: [0, 0, 0.0008, 1, 0.045, 0], bp: 1500, q: 0.9, v: 1 }); tambor(m, 0.004, 330, 118, 0.11, 0.85, 1.8); m.modos({ t: 0.004, f: 610, m: [[1, 1, 0.05], [1.58, 0.6, 0.035], [2.9, 0.4, 0.02]], v: 0.4 }); m.sat(1.5); }, { max: 4 });
  // cabeçada: TÓC de coco
  som('bump', 0.49, 0.15, m => { m.osc({ f: [0, 540, 0.03, 398, 0.12, 362], w: 'oco', a: [0, 0, 0.0015, 1, 0.115, 0], k: 3.6, v: 0.85 }); m.modos({ f: 668, m: [[1, 1, 0.065], [2.2, 0.6, 0.04], [3.6, 0.4, 0.025]], v: 0.5 }); tambor(m, 0, 205, 96, 0.08, 0.6); m.ruido({ a: [0, 0, 0.001, 1, 0.012, 0], lp: 2400, v: 0.5 }); m.sat(1.3); }, { max: 2 });
  // mola: bóóóinnng
  som('spring', 0.5, 0.62, m => { const f = [0, 150, 0.05, 215, 0.3, 330, 0.6, 390]; m.osc({ f, vib: [[0, 27, 0.6, 15], [0, 6.5, 0.25, 3, 0.6, 0.6], 0.25], w: 'p25', a: [0, 0, 0.003, 1, 0.15, 0.7, 0.6, 0], k: 2.6, lp: 2600, v: 0.75 }); m.osc({ f: f.map((q, i) => (i & 1 ? q * 3 : q)), vib: [[0, 27, 0.6, 15], [0, 6.5, 0.25, 3, 0.6, 0.6], 0.25], a: [0, 0, 0.003, 1, 0.4, 0], k: 3, v: 0.3 }); m.modos({ f: 880, m: [[1, 1, 0.12], [2.7, 0.6, 0.08], [4.9, 0.4, 0.05]], v: 0.22 }); m.ruido({ a: [0, 0, 0.001, 1, 0.015, 0], bp: 1800, q: 1, v: 0.4 }); }, { max: 2 });
  // AI! pancada, a voz curta do Kinhu e a queda eletrônica
  som('hurt', 0.55, 0.34, m => { m.ruido({ a: [0, 0, 0.001, 1, 0.06, 0], clk: [0, 9000, 0.06, 2500], lp: 3800, v: 0.5 }); tambor(m, 0, 230, 80, 0.12, 0.7); m.voz({ t: 0.012, f: [0, 330, 0.05, 440, 0.13, 390, 0.27, 270], a: [0, 0, 0.012, 1, 0.13, 0.8, 0.28, 0], k: 2, fo: [0, 'a', 0.09, 'a', 0.2, 'i'], esc: 1.13, ar: 0.12, rouco: 0.12, oq: 0.46, bri: 5600, pre: 1.8, sat: 1.4, v: 0.95 }); m.osc({ f: [0, 760, 0.05, 520, 0.3, 170], w: 'p25', a: [0, 0, 0.002, 1, 0.3, 0], k: 2.4, lp: 2300, trem: [26, 0.5], v: 0.34 }); }, { max: 2 });
  // perdeu uma vida: assobio de êmbolo caindo, pluft e dois suspiros de trombone
  som('die', 0.59, 1.25, m => { tambor(m, 0, 250, 85, 0.13, 0.7); m.ruido({ a: [0, 0, 0.001, 1, 0.05, 0], lp: 3000, v: 0.4 }); m.osc({ t: 0.05, f: [0, 880, 0.09, 1320, 0.68, 185], vib: [9, [0, 0.2, 0.6, 1.1]], w: 'tri', a: [0, 0, 0.02, 1, 0.55, 0.85, 0.7, 0], k: 1.5, v: 0.62 }); m.ruido({ t: 0.05, bp: [0, 880, 0.09, 1320, 0.68, 185], q: 5, a: [0, 0, 0.02, 1, 0.7, 0], v: 0.2 }); m.ruido({ t: 0.74, a: [0, 0, 0.003, 1, 0.11, 0], lp: [0, 1800, 0.1, 300], v: 0.75 }); tambor(m, 0.74, 150, 52, 0.16, 0.9); metais(m, 0.8, [[50, 0.5]], 0.14, 0.7); metais(m, 0.95, [[45, 0.6]], 0.28, 0.6); }, { max: 1, sai: 0.05 });
  /* O GRITO: "NÃÃÃÃO!" — duas vozes quase iguais, altura que sobe mais de uma oitava,
     tremor crescente, a voz que falha e a rouquidão do fim; depois, o eco do console */
  som('scream', 0.73, 1.95, m => {
    const f = [0, 178, 0.05, 198, 0.12, 268, 0.2, 335, 0.5, 405, 0.84, 512, 0.95, 556, 0.962, 712, 1, 655, 1.012, 486, 1.1, 398, 1.25, 322, 1.42, 192], a = [0, 0, 0.02, 0.36, 0.075, 0.44, 0.12, 1, 0.3, 0.86, 0.85, 1, 1.1, 0.92, 1.27, 0.66, 1.42, 0];
    const fo = [0, 'n', 0.075, 'n', 0.13, 'G', 0.97, 'G', 1.12, 'O', 1.3, 'O', 1.42, 'u'], r = [0, 0, 0.45, 0.05, 0.8, 0.24, 0.95, 0.5, 1.1, 0.8, 1.42, 1], ar = [0, 0.03, 0.4, 0.06, 0.95, 0.2, 1.42, 0.5];
    m.voz({ d: 1.42, f, vib: [[0, 5.5, 0.9, 7.2], [0, 0, 0.3, 0.15, 0.93, 1.05, 1.42, 0.7]], a, k: 1.2, fo, esc: 1.1, rouco: r, ar, oq: 0.42, bri: 9000, jit: 0.014, niv: 0.75, pre: [3.4, 3.4], sat: 1.9, v: 0.8, p: -0.22 });
    m.voz({ t: 0.013, d: 1.42, f: f.map((q, i) => (i & 1 ? q * 1.009 : q)), vib: [[0, 5.1, 0.9, 6.6], [0, 0, 0.3, 0.2, 0.93, 1.2, 1.42, 0.9], 0.3], a, k: 1.2, fo, esc: 1.04, rouco: r, ar, oq: 0.46, bri: 7000, jit: 0.02, niv: 0.75, pre: [2, 2], sat: 1.9, v: 0.55, p: 0.4 });
    m.hp(150); m.eco(0.125, 0.4, 0.28, 2800); m.sat(1.25);
  }, { st: 1, max: 1, sai: 0.2 });
  // poder! arpejo que dispara para cima e abre num acorde
  som('power', 0.66, 1.35, m => { [62, 66, 69, 74, 78, 81, 86, 90, 93].forEach((n, i) => { pulso(m, i * 0.045, n, 0.45, 0.09, i & 1 ? 0.35 : -0.35); sino(m, i * 0.045, n + 12, 0.16, 0.2, i & 1 ? -0.4 : 0.4); }); [[74, 0.3], [78, 0.26], [81, 0.26], [86, 0.3]].forEach(([n, v], i) => m.osc({ t: 0.405, f: nt(n), vib: [6, 0.18], w: 'p25', a: [0, 0, 0.01, 1, 0.2, 0.75, 0.6, 0], k: 2.4, lp: [0, 1400, 0.16, 5200, 0.6, 1400], v, p: (i - 1.5) * 0.4 })); m.ruido({ a: [0, 0, 0.4, 1, 0.75, 0], bp: [0, 900, 0.42, 6500, 0.75, 8000], q: 1.4, v: 0.16 }); tambor(m, 0.4, 150, 73, 0.2, 0.5); m.eco(0.11, 0.38, 0.24, 3600); }, { st: 1, max: 1, sai: 0.12 });
  som('slide', 0.32, 0.46, m => { m.ruido({ a: [0, 0, 0.02, 1, 0.14, 0.75, 0.44, 0], k: 2, bp: [0, 2600, 0.44, 850], q: 0.9, onda: [38, 0.55], v: 1 }); m.ruido({ a: [0, 0, 0.02, 1, 0.4, 0], k: 2, lp: 420, v: 0.6 }); m.osc({ f: [0, 1150, 0.1, 900, 0.3, 640], w: 'tri', acaso: [45, 1.4], a: [0, 0, 0.03, 1, 0.3, 0], k: 2, v: 0.1 }); }, { max: 2, sai: 0.03 });
  som('climb', 0.92, 0.17, m => { [[0, 1, 0.9], [0.07, 1.18, 0.65]].forEach(([t, r, v]) => { m.modos({ t, f: 392 * r, m: [[1, 1, 0.07], [2.71, 0.45, 0.05], [5.1, 0.2, 0.03]], v }); m.ruido({ t, a: [0, 0, 0.001, 1, 0.018, 0], bp: 1300, q: 0.9, v: v * 0.55 }); }); }, { max: 2 });
  som('splash', 0.68, 0.8, m => { m.ruido({ a: [0, 0, 0.004, 1, 0.09, 0.45, 0.6, 0], k: 3, bp: [0, 900, 0.05, 3200, 0.6, 1500], q: 0.6, v: 1, p: -0.3 }); m.ruido({ t: 0.03, a: [0, 0, 0.02, 1, 0.5, 0], k: 3.4, hp: 2600, onda: [60, 0.8], v: 0.5, p: 0.4 }); tambor(m, 0, 190, 70, 0.16, 0.7); for (let i = 0; i < 11; i++) bolha(m, 0.05 + i * 0.05 + R() * 0.03, entre(420, 1500), entre(0.03, 0.07), 0.3 * (1 - i / 13), entre(-0.8, 0.8)); }, { st: 1, max: 2, sai: 0.06 });
  som('swim', 0.45, 0.3, m => { m.ruido({ a: [0, 0, 0.05, 1, 0.24, 0], k: 2, bp: [0, 380, 0.1, 900, 0.24, 420], q: 1.2, v: 0.8 }); bolha(m, 0.05, 330, 0.07, 0.8); bolha(m, 0.12, 480, 0.06, 0.6); bolha(m, 0.185, 690, 0.05, 0.4); }, { max: 2, sai: 0.03 });
  // NHAC-nhac: duas mordidas crocantes com a boca cheia
  som('eat', 0.62, 0.4, m => { [[0, 1], [0.16, 0.85]].forEach(([t, v], i) => { m.estalos({ t, n: [0, 3200, 0.08, 900], a: [0, 0, 0.003, 1, 0.1, 0], k: 2.2, bp: 2100, q: 0.6, v: v * 1.7 }); m.ruido({ t, a: [0, 0, 0.002, 1, 0.06, 0], bp: 1150, q: 0.9, v: v * 0.6 }); m.voz({ t: t + 0.012, f: [0, 170, 0.1, 128], a: [0, 0, 0.015, 1, 0.12, 0], k: 2.2, fo: [0, i ? 'e' : 'A', 0.1, 'n'], esc: 1.1, ar: 0.25, hp: 260, v: v * 0.5 }); tambor(m, t, 170, 90, 0.06, v * 0.4); }); m.sat(2.4); bolha(m, 0.31, 260, 0.06, 0.4, 0, 1.6); }, { max: 2 });
  som('gulp', 0.38, 0.32, m => { m.osc({ f: [0, 400, 0.06, 205, 0.085, 190], a: [0, 0, 0.006, 1, 0.09, 0], k: 2.6, v: 0.85 }); m.osc({ t: 0.095, f: [0, 200, 0.035, 330, 0.09, 720], a: [0, 0, 0.008, 1, 0.05, 0.7, 0.1, 0], k: 2, v: 1 }); m.ruido({ t: 0.09, a: [0, 0, 0.003, 1, 0.03, 0], lp: 900, v: 0.5 }); bolha(m, 0.215, 520, 0.05, 0.35, 0, 1.5); m.sala(0.12, 0.2, 1500); }, { max: 1 });
  // RRRONC... fiuuu
  som('snore', 0.63, 1.75, m => { m.voz({ f: [0, 44, 0.25, 52, 0.7, 31], a: [0, 0, 0.12, 0.6, 0.45, 1, 0.74, 0], k: 1.6, fo: [0, 'x', 0.35, 'r', 0.7, 'o'], ar: 0.55, rouco: 0.7, jit: 0.08, oq: 0.35, bri: 2600, sat: 1.6, v: 1 }); m.ruido({ a: [0, 0, 0.2, 1, 0.74, 0], bp: [0, 700, 0.6, 1500], q: 1.6, trem: [41, 0.8], v: 0.35 }); m.osc({ t: 0.9, f: [0, 990, 0.12, 1180, 0.75, 620], vib: [6, 0.25], a: [0, 0, 0.09, 1, 0.75, 0], k: 1.8, v: 0.26 }); m.ruido({ t: 0.88, bp: [0, 990, 0.12, 1180, 0.75, 620], q: 5, a: [0, 0, 0.1, 1, 0.8, 0], k: 1.8, v: 0.45 }); }, { max: 1, sai: 0.06 });
  // zíper: dentinhos cada vez mais rápidos
  som('zip', 0.49, 0.3, m => { m.osc({ f: [0, 70, 0.24, 265], w: 'p12', a: [0, 0, 0.01, 0.8, 0.22, 1, 0.26, 0], k: 1, bp: [0, 1500, 0.25, 5200], q: 1.1, v: 1 }); m.ruido({ a: [0, 0, 0.02, 0.6, 0.22, 1, 0.27, 0], k: 1.5, bp: [0, 1800, 0.25, 6500], q: 1.4, v: 0.45 }); m.osc({ f: [0, 420, 0.25, 1500], w: 'tri', a: [0, 0, 0.02, 0.5, 0.21, 1, 0.26, 0], k: 1.5, v: 0.22 }); clique(m, 0.255, 2600, 0.3); }, { max: 2 });
  /* =========================================================
     5. ITENS
     ========================================================= */
  // vale-refeição: o papelzinho estala e o caixa responde "pli-PLIM"
  som('coin', 0.37, 0.36, m => { m.ruido({ a: [0, 0, 0.001, 1, 0.018, 0], hp: 4200, v: 0.2 }); sino(m, 0, 81, 0.5, 0.075); sino(m, 0.042, 90, 0.8, 0.3); m.osc({ t: 0.042, f: nt(78), w: 'tri', a: [0, 0, 0.002, 1, 0.14, 0], v: 0.36 }); }, { max: 3 });
  // pão de queijo quentinho: três notas redondas que se abraçam
  som('heart', 0.46, 0.85, m => { [[0, 76, 0.5, 0.22, -0.3], [0.085, 80, 0.55, 0.26, 0.3], [0.17, 83, 0.6, 0.6, -0.15], [0.17, 88, 0.45, 0.6, 0.2]].forEach(([t, n, v, d, p]) => { m.coro({ t, notas: [[nt(n), 1, p]], w: 'tri', det: 0.0035, abre: 0.4, a: [0, 0, 0.012, 1, d, 0], k: 3, v: v * 0.6 }); m.osc({ t, f: nt(n) * 2, a: [0, 0, 0.008, 1, d * 0.5, 0], v: v * 0.16, p: -p }); }); m.osc({ f: [0, 165, 0.17, 165], a: [0, 0, 0.02, 1, 0.3, 0], v: 0.3 }); m.eco(0.12, 0.3, 0.22, 2400); }, { st: 1, max: 2 });
  // vida extra: frase curta que pula e pousa no alto
  som('1up', 0.61, 1.15, m => { [[0, 81], [0.075, 85], [0.15, 88], [0.225, 90], [0.3, 88], [0.375, 93]].forEach(([t, n], i) => { const u = i === 5; pulso(m, t, n, 0.42, u ? 0.34 : 0.085, i & 1 ? 0.35 : -0.35); sino(m, t, n, 0.42, u ? 0.6 : 0.16, i & 1 ? -0.3 : 0.3); if (!(i & 1)) tecla(m, t, n - 24, 0.4, 0.12); }); sino(m, 0.4, 97, 0.2, 0.5, 0.5); tecla(m, 0.375, 69, 0.45, 0.25); m.eco(0.1125, 0.36, 0.24, 3600); }, { st: 1, max: 1, sai: 0.1 });
  // figurinha: o adesivo descola e a harpa sobe até o brilho
  som('sticker', 0.52, 1.4, m => { m.estalos({ n: [0, 1500, 0.1, 5000], a: [0, 0, 0.02, 1, 0.1, 0.8, 0.12, 0], k: 1, bp: [0, 1600, 0.11, 4200], q: 0.9, v: 1 }); [79, 81, 83, 86, 88, 91, 93, 95, 98, 100].forEach((n, i) => sino(m, 0.09 + i * 0.032, n, 0.28 + i * 0.015, 0.3, (i / 9 - 0.5) * 1.5)); [[91, -0.6], [95, 0.6], [98, -0.2], [103, 0.3]].forEach(([n, p], i) => sino(m, 0.42 + i * 0.012, n, 0.36 - i * 0.03, 0.85, p)); m.osc({ t: 0.42, f: nt(79), w: 'tri', a: [0, 0, 0.004, 1, 0.5, 0], v: 0.4 }); m.eco(0.13, 0.42, 0.28, 4200); }, { st: 1, max: 1, sai: 0.15 });
  // relógio de ponto: ca-TCHUNC... PLIM! ponto batido
  som('checkpoint', 0.56, 1.4, m => { clique(m, 0, 1500, 0.4, -0.2); tambor(m, 0.06, 200, 70, 0.13, 0.8, 1.8); m.ruido({ t: 0.06, a: [0, 0, 0.001, 1, 0.045, 0], lp: 3200, v: 0.6 }); m.modos({ t: 0.06, f: 505, m: [[1, 1, 0.09], [2.32, 0.7, 0.07], [3.9, 0.5, 0.05]], v: 0.45 }); clique(m, 0.13, 1150, 0.25, 0.2); [[0.17, 86, 0.75, -0.25], [0.245, 93, 0.62, 0.3]].forEach(([t, n, v, p]) => { sino(m, t, n, v, 0.95, p, 1.2, 3.5); m.osc({ t, f: nt(n - 12), a: [0, 0, 0.002, 1, 0.4, 0], v: v * 0.3, p }); }); m.eco(0.15, 0.4, 0.26, 3400); }, { st: 1, max: 1, sai: 0.15 });
  som('key', 0.61, 0.8, m => { for (let i = 0; i < 9; i++) { const t = i * 0.036 + R() * 0.018; m.modos({ t, f: entre(2500, 4700), m: [[1, 1, 0.13], [1.47, 0.7, 0.09], [2.09, 0.45, 0.06]], v: entre(0.35, 0.9) * (i === 0 || i === 5 ? 1 : 0.6) }); } m.ruido({ a: [0, 0, 0.01, 1, 0.3, 0], hp: 5500, onda: [40, 0.9], v: 0.12 }); sino(m, 0.3, 86, 0.5, 0.25); sino(m, 0.365, 91, 0.6, 0.4); }, { max: 1, sai: 0.04 });
  // porta: trinco, rangidinho e a folha batendo
  som('door', 0.53, 0.46, m => { m.modos({ f: 640, m: [[1, 1, 0.04], [2.4, 0.7, 0.025], [4.1, 0.5, 0.015]], v: 0.6 }); clique(m, 0.022, 1500, 0.35); m.osc({ t: 0.05, f: [0, 300, 0.06, 430, 0.13, 350], w: 'serra', acaso: [70, 1.5], a: [0, 0, 0.03, 1, 0.1, 0.7, 0.14, 0], bp: 1250, q: 2.4, v: 0.26 }); m.ruido({ t: 0.05, a: [0, 0, 0.1, 1, 0.16, 0], lp: 700, v: 0.3 }); tambor(m, 0.195, 180, 72, 0.16, 0.8, 2); m.ruido({ t: 0.195, a: [0, 0, 0.001, 1, 0.055, 0], lp: 2600, v: 0.95 }); m.modos({ t: 0.195, f: 246, m: [[1, 1, 0.12], [1.72, 1, 0.09], [2.9, 0.8, 0.07]], v: 0.75 }); clique(m, 0.225, 1100, 0.35); m.sat(1.5); m.sala(0.2, 0.18, 2200); }, { max: 2 });
  som('locked', 0.52, 0.32, m => { [[0, 1, 1], [0.07, 0.94, 0.75], [0.155, 1.03, 0.95]].forEach(([t, r, v]) => { m.modos({ t, f: 590 * r, m: [[1, 1, 0.06], [1.93, 0.75, 0.045], [3.31, 0.5, 0.03]], v: v * 0.8 }); m.ruido({ t, a: [0, 0, 0.001, 1, 0.02, 0], bp: 1700, q: 0.9, v: v * 0.6 }); tambor(m, t, 175, 112, 0.05, v * 0.6); }); m.sat(1.8); }, { max: 1 });
  som('switch', 0.64, 0.12, m => { clique(m, 0, 1650, 0.9); m.osc({ f: [0, 290, 0.03, 190], w: 'tri', a: [0, 0, 0.001, 1, 0.03, 0], v: 0.5 }); clique(m, 0.05, 2350, 0.65); m.modos({ t: 0.05, f: 820, m: [[1, 1, 0.03], [2.2, 0.5, 0.02]], v: 0.4 }); m.sat(3); }, { max: 2 });
  // caixa de papelão: oca e surda
  som('box', 0.62, 0.2, m => { tambor(m, 0, 225, 102, 0.12, 0.8); m.ruido({ a: [0, 0, 0.001, 1, 0.05, 0], lp: 1500, v: 0.85 }); m.modos({ f: 172, m: [[1, 1, 0.12], [1.52, 0.7, 0.08], [2.68, 0.45, 0.05]], v: 0.7 }); m.ruido({ t: 0.02, a: [0, 0, 0.004, 1, 0.04, 0], bp: 2700, q: 1, v: 0.22 }); m.sat(1.3); }, { max: 3 });
  som('break', 0.57, 0.55, m => { m.ruido({ a: [0, 0, 0.001, 1, 0.05, 0.5, 0.2, 0], k: 3, clk: [0, 11000, 0.2, 3000], lp: [0, 6500, 0.2, 1300], v: 0.9 }); tambor(m, 0, 210, 62, 0.14, 0.8, 2); for (let i = 0; i < 11; i++) { const t = Math.pow(R(), 1.5) * 0.34, r = entre(480, 1650); m.modos({ t, f: r, m: [[1, 1, 0.04], [2.13, 0.5, 0.025], [3.4, 0.3, 0.015]], v: entre(0.25, 0.6) * (1 - t) }); } m.estalos({ t: 0.03, n: [0, 900, 0.45, 80], a: [0, 0, 0.01, 1, 0.48, 0], k: 2, bp: 2600, q: 0.6, v: 0.8 }); m.sat(1.3); }, { max: 3, sai: 0.03 });

  /* =========================================================
     6. INIMIGOS E CHEFES
     ========================================================= */
  // estouro: ruído com relógio que desacelera (de um lado), corpo de médios (do outro) e o grave que despenca
  const estouro = (m, t, d, v, p = 0, br = 1) => { const a = Math.max(-1, p - 0.4), b = Math.min(1, p + 0.4); m.ruido({ t, a: [0, 0, 0.001, 1, d * 0.12, 0.62, d, 0], k: 3.2, clk: [0, 13000 * br, d * 0.6, 2600], lp: [0, 8500 * br, d * 0.14, 2600 * br, d, 320], v, p: a }); m.ruido({ t, a: [0, 0, 0.001, 1, d * 0.2, 0.6, d * 0.85, 0], k: 3, bp: [0, 1700 * br, d * 0.25, 760, d * 0.85, 330], q: 0.6, v: v * 1.2, p: b }); tambor(m, t, 170, 41, d * 0.6, v * 0.8, 2.6); };
  // pisão: esmaga e devolve o pulo
  som('stomp', 0.63, 0.22, m => { tambor(m, 0, 260, 82, 0.09, 0.95, 1.8); m.ruido({ a: [0, 0, 0.001, 1, 0.05, 0], bp: [0, 2300, 0.05, 520], q: 1.1, v: 0.75 }); m.osc({ t: 0.04, f: [0, 270, 0.12, 960, 0.16, 1010], w: 'tri', a: [0, 0, 0.008, 1, 0.05, 0.7, 0.165, 0], k: 2.4, v: 0.7 }); m.osc({ t: 0.04, f: [0, 270, 0.12, 960, 0.16, 1010], w: 'p25', a: [0, 0, 0.008, 1, 0.13, 0], k: 2.4, lp: 2600, v: 0.28 }); }, { max: 3 });
  som('hit', 0.56, 0.15, m => { m.ruido({ a: [0, 0, 0.0008, 1, 0.055, 0], bp: [0, 2100, 0.055, 750], q: 0.8, v: 1.1 }); m.osc({ f: [0, 560, 0.1, 150], w: 'quad', a: [0, 0, 0.001, 1, 0.12, 0], k: 3, lp: 2600, v: 0.6 }); tambor(m, 0, 270, 95, 0.09, 0.7); m.sat(1.5); }, { max: 4 });
  // derrotado: piu... POF! e uma estrelinha
  som('kill', 0.73, 0.42, m => { m.osc({ f: [0, 1300, 0.12, 230], w: 'p25', a: [0, 0, 0.002, 1, 0.08, 0.7, 0.125, 0], k: 2, lp: 3800, v: 0.5 }); m.osc({ f: [0, 1300, 0.12, 230], a: [0, 0, 0.002, 1, 0.125, 0], k: 2, v: 0.4 }); m.ruido({ t: 0.095, a: [0, 0, 0.003, 1, 0.24, 0], k: 3, clk: [0, 9000, 0.22, 2000], lp: [0, 4600, 0.24, 480], v: 0.95 }); tambor(m, 0.095, 185, 55, 0.17, 0.9, 1.8); sino(m, 0.13, 88, 0.22, 0.12); sino(m, 0.18, 95, 0.24, 0.2); }, { max: 3 });
  som('shoot', 0.46, 0.18, m => { m.osc({ f: [0, 1750, 0.15, 330], w: 'p25', a: [0, 0, 0.0015, 1, 0.16, 0], k: 2.6, lp: [0, 6500, 0.15, 1500], v: 0.6 }); m.osc({ f: [0, 875, 0.15, 165], a: [0, 0, 0.0015, 1, 0.16, 0], k: 2.6, v: 0.55 }); m.ruido({ a: [0, 0, 0.001, 1, 0.025, 0], hp: 2800, v: 0.3 }); }, { max: 4 });
  som('zap', 0.88, 0.36, m => { const a = [0, 0, 0.002, 1, 0.09, 0.55, 0.16, 0.95, 0.24, 0.5, 0.34, 0]; m.osc({ f: 118, w: 'serra', acaso: [65, 7], a, k: 2, hp: 420, lp: 5600, onda: [75, 0.8], sat: 2.2, v: 0.8 }); m.ruido({ a, k: 2, clk: 11000, hp: 2600, onda: [95, 1], v: 0.55 }); m.osc({ f: [0, 2600, 0.05, 900, 0.1, 2200, 0.2, 700, 0.33, 1500], w: 'quad', acaso: [80, 5], a, k: 2, lp: 5200, v: 0.24 }); }, { max: 3 });
  som('explode', 0.63, 1, m => { estouro(m, 0, 0.9, 1); m.estalos({ t: 0.08, n: [0, 520, 0.75, 50], a: [0, 0, 0.02, 1, 0.8, 0], k: 2, bp: 1700, q: 0.7, v: 0.7, p: 0.2 }); m.sat(1.7); }, { st: 1, max: 3, sai: 0.1 });
  som('bigexplode', 0.82, 2.5, m => { estouro(m, 0, 0.6, 0.85, -0.4, 1.1); estouro(m, 0.13, 0.7, 0.8, 0.4); estouro(m, 0.31, 1.7, 1, 0, 0.9); m.ruido({ t: 0.2, a: [0, 0, 0.15, 1, 2.1, 0], k: 2.2, lp: 210, onda: [9, 0.6], v: 1.4 }); m.estalos({ t: 0.35, n: [0, 420, 1.6, 40], a: [0, 0, 0.02, 1, 1.7, 0], k: 2, bp: 1900, q: 0.7, v: 0.8, p: -0.3 }); m.sala(1.5, 0.24, 1500); m.sat(1.9); }, { st: 1, max: 2, sai: 0.4 });
  // acertou o chefe: pancada, chapa de metal e um golpe de metais
  som('bosshit', 0.59, 0.5, m => { tambor(m, 0, 230, 58, 0.24, 1, 2.2); m.ruido({ a: [0, 0, 0.001, 1, 0.07, 0], clk: [0, 10000, 0.07, 3000], v: 0.75 }); m.modos({ f: 247, m: [[1, 1, 0.3], [1.006, 0.7, 0.3], [2.76, 0.7, 0.2], [5.4, 0.5, 0.12], [8.3, 0.25, 0.07]], v: 0.5 }); m.osc({ f: [0, 620, 0.22, 130], w: 'quad', a: [0, 0, 0.001, 1, 0.24, 0], k: 3, lp: 2400, v: 0.5 }); metais(m, 0, [[45, 0.5], [51, 0.4], [57, 0.35]], 0.24, 1.2); m.sat(1.6); }, { max: 2, sai: 0.04 });
  // o chefe cai: explosões cada vez mais juntas, o rugido que afunda e o estrondo final
  som('bossdie', 0.78, 3.3, m => { [[0, -0.6], [0.3, 0.5], [0.56, -0.3], [0.78, 0.7], [0.96, -0.7], [1.1, 0.2]].forEach(([t, p], i) => estouro(m, t, 0.36, 0.55 + i * 0.05, p, 1.1)); m.osc({ f: [0, 330, 1.25, 48], w: 'serra', vib: [[0, 11, 1.25, 24], 1.6], a: [0, 0, 0.02, 0.8, 1.1, 1, 1.28, 0], k: 1, lp: [0, 2600, 1.25, 500], sat: 1.6, v: 0.5 }); estouro(m, 1.26, 1.9, 1.15, 0, 1); m.ruido({ t: 1.28, a: [0, 0, 0.05, 1, 1.9, 0], k: 2.2, lp: 190, onda: [8, 0.6], v: 1.3 }); [98, 95, 91, 86, 83, 79].forEach((n, i) => sino(m, 1.42 + i * 0.11, n, 0.24, 0.5, i & 1 ? 0.6 : -0.6)); m.sala(1.4, 0.22, 1500); m.sat(1.8); }, { st: 1, max: 1, sai: 0.5 });
  som('roar', 0.73, 1.45, m => { const fo = [0, 'o', 0.18, 'a', 0.8, 'a', 1.3, 'u'], a = [0, 0, 0.09, 1, 0.8, 0.95, 1.35, 0]; m.voz({ f: [0, 82, 0.2, 148, 0.7, 118, 1.35, 58], acaso: [22, 1.2], a, k: 1.6, fo, esc: 0.84, rouco: 0.85, ar: 0.5, jit: 0.05, oq: 0.4, bri: 5600, niv: 0.5, pre: 1.8, sat: 2.4, v: 0.9, p: -0.35 }); m.voz({ t: 0.02, f: [0, 55, 0.2, 98, 0.7, 79, 1.35, 41], acaso: [17, 1.4], a, k: 1.6, fo, esc: 0.72, rouco: 0.9, ar: 0.35, jit: 0.06, oq: 0.4, bri: 3000, niv: 0.5, sat: 2.4, v: 0.8, p: 0.35 }); m.ruido({ a, k: 1.6, bp: [0, 500, 0.25, 1300, 1.3, 400], q: 1, onda: [48, 0.7], v: 0.4 }); m.sala(0.8, 0.22, 1700); m.sat(1.3); }, { st: 1, max: 1, sai: 0.1 });
  // robô resmungando: bips sorteados com vogais de lata
  som('robot', 0.5, 0.56, m => { const S = [57, 69, 64, 76, 60, 72, 81], f = []; S.forEach((n, i) => f.push(i * 0.07, nt(n - 12), (i + 1) * 0.07, nt(n - 12))); m.voz({ d: 0.5, f, fo: [0, 'i', 0.07, 'o', 0.14, 'e', 0.21, 'u', 0.28, 'i', 0.35, 'a', 0.42, 'u', 0.5, 'i'], a: [0, 0, 0.006, 1, 0.46, 0.9, 0.5, 0], k: 1, jit: 0, ar: 0, oq: 0.4, bri: 6000, niv: 0.6, trem: [57, 0.5], sat: 1.6, v: 0.7 }); S.forEach((n, i) => m.osc({ t: i * 0.07, f: nt(n + 12), w: 'quad', a: [0, 0, 0.002, 1, 0.045, 0.6, 0.06, 0], k: 1, lp: 3600, v: 0.32 })); m.eco(0.031, 0.45, 0.35, 4500); }, { max: 2, sai: 0.03 });
  som('laser', 0.43, 0.55, m => { for (const e of [0.994, 1.006]) m.osc({ f: [0, 2700 * e, 0.06, 1500 * e, 0.5, 210 * e], vib: [48, 1.1], w: 'serra', a: [0, 0, 0.002, 1, 0.25, 0.75, 0.52, 0], k: 2, lp: [0, 8000, 0.5, 1300], v: 0.45 }); m.osc({ f: [0, 1350, 0.06, 750, 0.5, 105], a: [0, 0, 0.002, 1, 0.5, 0], k: 2, v: 0.45 }); m.ruido({ a: [0, 0, 0.001, 1, 0.05, 0], hp: 3500, v: 0.35 }); m.eco(0.07, 0.4, 0.2, 3000); }, { max: 2, sai: 0.03 });
  // carregando: sobe, treme cada vez mais rápido e segura
  som('charge', 0.47, 1.02, m => { const a = [0, 0, 0.05, 0.3, 0.85, 1, 0.94, 0.95, 1, 0]; for (const e of [1, 1.007]) m.osc({ f: [0, 110 * e, 0.88, 1180 * e, 1, 1240 * e], w: 'serra', a, k: 1, lp: [0, 700, 0.88, 5200], trem: [[0, 8, 0.9, 34], 0.6], v: 0.42 }); m.osc({ f: [0, 220, 0.88, 2360, 1, 2480], a, k: 1, trem: [[0, 8, 0.9, 34], 0.6, 0.5], v: 0.3 }); m.ruido({ a, k: 1, bp: [0, 300, 0.9, 5600], q: 2, v: 0.32 }); }, { max: 1, sai: 0.03 });
  som('buzz', 0.43, 0.5, m => { const a = [0, 0, 0.006, 1, 0.42, 0.95, 0.48, 0]; m.coro({ notas: [[98, 0.6], [138.6, 0.42], [196, 0.3]], w: 'serra', det: 0.006, sobe: [0, 1, 0.4, 1, 0.48, 0.95], a, k: 1, lp: 2300, sat: 1.8, v: 0.8 }); m.osc({ f: 98, w: 'p12', a, k: 1, bp: 1300, q: 1.2, v: 0.4 }); }, { max: 1 });
  // despertador de corda: martelinho entre duas campainhas
  som('alarmclock', 0.5, 0.95, m => { for (let i = 0; i < 17; i++) { const b = i & 1, t = i * 0.042; m.modos({ t, f: b ? 2330 : 1980, m: [[1, 1, 0.26], [1.007, 0.6, 0.24], [2.41, 0.5, 0.12], [3.87, 0.3, 0.07], [0.5, 0.2, 0.1]], v: i < 2 ? 0.7 : 0.55 }); m.ruido({ t, a: [0, 0, 0.0008, 1, 0.006, 0], bp: 3200, q: 0.8, v: 0.4 }); } m.osc({ f: 210, w: 'quad', a: [0, 0, 0.004, 1, 0.66, 0.9, 0.7, 0], k: 1, trem: [23.8, 0.9], lp: 900, v: 0.14 }); }, { max: 2, sai: 0.06 });
  // AU! a Farofa: vogal que fecha, altura em arco e um pouco de lixa
  som('bark', 0.5, 0.3, m => { const f = [0, 395, 0.035, 610, 0.09, 560, 0.21, 300]; m.voz({ f, a: [0, 0, 0.007, 1, 0.09, 0.9, 0.22, 0], k: 2.4, fo: [0, 'a', 0.07, 'a', 0.16, 'o', 0.21, 'u'], esc: 1.3, rouco: [0, 0.5, 0.06, 0.28, 0.21, 0.4], ar: [0, 0.6, 0.04, 0.2, 0.21, 0.3], jit: 0.03, oq: 0.44, bri: 6500, niv: 0.4, pre: 1.6, sat: 1.9, v: 1 }); m.ruido({ a: [0, 0, 0.002, 1, 0.035, 0], bp: 1700, q: 0.9, v: 0.45 }); tambor(m, 0, 300, 150, 0.06, 0.3); m.eco(0.075, 0.25, 0.12, 1800); }, { max: 2, sai: 0.03 });
  // aúúú... choro fininho pelo nariz
  som('whine', 0.28, 1.02, m => { const g = [[0, 0.2, [0, 760, 0.07, 990, 0.2, 860], 0.7], [0.27, 0.7, [0, 820, 0.12, 1230, 0.32, 1160, 0.7, 640], 1]]; for (const [t, d, f, v] of g) { const a = [0, 0, d * 0.22, 1, d * 0.55, 0.8, d, 0]; m.osc({ t, f, vib: [7.5, [0, 0.1, d, 0.55]], w: 'tri', a, k: 1.8, v: v * 0.75 }); m.voz({ t, d, f, vib: [7.5, [0, 0.1, d, 0.55]], a, k: 1.8, fo: [0, 'n', d, 'u'], esc: 1.45, ar: 0.12, jit: 0.02, niv: 0.6, v: v * 0.4 }); m.ruido({ t, a, k: 1.8, bp: f, q: 4, v: v * 0.12 }); } m.eco(0.09, 0.25, 0.14, 2200); }, { max: 1, sai: 0.06 });
  // pombo: pru-prruuuu
  som('pigeon', 0.25, 0.78, m => { [[0, 0.14, [0, 330, 0.14, 385], 0], [0.18, 0.44, [0, 365, 0.12, 470, 0.44, 350], 0.75]].forEach(([t, d, f, tr]) => { const a = [0, 0, 0.03, 1, d * 0.7, 0.9, d, 0]; m.osc({ t, f, a, k: 1.5, trem: [27, tr], v: 0.8 }); m.osc({ t, f, w: 'orgao', a, k: 1.5, lp: 900, trem: [27, tr], v: 0.3 }); m.ruido({ t, a, bp: 700, q: 1.4, trem: [27, tr], v: 0.18 }); }); for (let i = 0; i < 3; i++) m.ruido({ t: 0.56 + i * 0.065, a: [0, 0, 0.012, 1, 0.05, 0], bp: 900 + i * 160, q: 0.8, v: 0.4 - i * 0.07 }); }, { max: 2, sai: 0.03 });
  som('paper', 0.62, 0.36, m => { const a = [0, 0, 0.02, 0.8, 0.09, 0.4, 0.17, 1, 0.34, 0]; m.ruido({ a, k: 2, bp: [0, 2200, 0.17, 4600, 0.34, 2600], q: 0.7, onda: [75, 0.95], v: 0.8 }); m.estalos({ n: [0, 1200, 0.17, 2600, 0.34, 500], a, k: 2, hp: 1700, v: 1 }); m.ruido({ t: 0.12, a: [0, 0, 0.03, 1, 0.12, 0], lp: 600, v: 0.35 }); }, { max: 3, sai: 0.03 });
  som('glass', 0.56, 1.05, m => { m.ruido({ a: [0, 0, 0.0008, 1, 0.04, 0], hp: 3000, v: 0.8 }); m.modos({ f: 1460, m: [[1, 1, 0.08], [1.71, 0.8, 0.06], [2.83, 0.7, 0.05]], v: 0.6 }); for (let i = 0; i < 30; i++) { const u = R(), t = u * u * 0.6, f = entre(2100, 7200); m.modos({ t, f, m: [[1, 1, entre(0.06, 0.26)], [1.62, 0.35, 0.07]], v: entre(0.2, 0.6) * (1 - t), p: entre(-0.9, 0.9) }); } m.estalos({ t: 0.02, n: [0, 1500, 0.6, 100], a: [0, 0, 0.01, 1, 0.65, 0], k: 2, hp: 4200, v: 0.55, p: 0.3 }); }, { st: 1, max: 2, sai: 0.08 });
  // chapa de ferro: CLANG
  som('metal', 0.49, 1.05, m => { const M = [[1, 0.8, 0.9], [2.32, 0.9, 0.75], [3.41, 0.7, 0.55], [4.87, 0.6, 0.4], [6.28, 0.45, 0.28], [8.13, 0.3, 0.18]]; m.modos({ f: 262, m: M, v: 0.5 }); m.modos({ f: 263.7, m: M, v: 0.35 }); m.ruido({ a: [0, 0, 0.0008, 1, 0.03, 0], bp: 2600, q: 0.7, v: 0.9 }); tambor(m, 0, 210, 84, 0.12, 0.8); m.sat(1.2); }, { max: 3, sai: 0.1 });
  // perigo: sirene curta que sobe três vezes
  som('warning', 0.45, 1.05, m => { for (let i = 0; i < 3; i++) { const t = i * 0.32, a = [0, 0, 0.015, 1, 0.2, 0.9, 0.27, 0]; m.coro({ t, notas: [[392, 0.5, -0.3], [394.5, 0.5, 0.3], [196, 0.45]], w: 'quad', sobe: [0, 1, 0.2, 1.95, 0.27, 2], a, k: 1.2, lp: [0, 1500, 0.2, 3400], v: 0.8 }); } m.eco(0.12, 0.3, 0.2, 2200); }, { st: 1, max: 1, sai: 0.05 });

  /* =========================================================
     7. CARRO
     ========================================================= */
  // fon-FÓÓN: buzina de carrinho velho, duas cornetas que não se entendem e bateria fraca
  som('horn', 0.53, 0.66, m => { [[0, 0.13], [0.18, 0.42]].forEach(([t, d]) => { const s = [0, 0.86, 0.022, 1, d * 0.6, 1, d, 0.95], a = [0, 0, 0.008, 1, d - 0.05, 0.85, d, 0]; m.coro({ t, notas: [[415, 0.55], [521, 0.5]], w: 'serra', sobe: s, vib: [17, 0.12], a, k: 1, lp: 2700, sat: 2, v: 0.6 }); m.coro({ t, notas: [[415, 0.55], [521, 0.5]], w: 'p25', sobe: s, a, k: 1, bp: 1150, q: 1.6, v: 0.9 }); m.ruido({ t, a, k: 1, bp: 1900, q: 1, trem: [104, 0.8], v: 0.12 }); }); }, { max: 2, sai: 0.02 });
  som('brake', 0.44, 0.78, m => { const a = [0, 0, 0.025, 1, 0.45, 0.8, 0.76, 0]; [[1190, 0.5], [1430, 0.4], [1745, 0.25]].forEach(([f, v]) => m.osc({ f: [0, f * 1.04, 0.5, f * 0.96, 0.76, f * 0.82], w: 'tri', acaso: [32, 1.1], a, k: 1.8, onda: [45, 0.5], v })); m.ruido({ a, k: 1.8, bp: 1500, q: 1.1, onda: [55, 0.6], v: 0.75 }); m.ruido({ a: [0, 0, 0.05, 1, 0.6, 0], lp: 420, v: 0.4 }); }, { max: 2, sai: 0.03 });
  // café no motor: engasga, explode e assobia
  som('nitro', 0.64, 1.3, m => { estouro(m, 0, 0.4, 0.8, -0.2, 1.1); m.ruido({ a: [0, 0, 0.05, 1, 0.7, 0.75, 1.25, 0], k: 2, bp: [0, 380, 0.2, 1700, 1.2, 3400], q: 0.8, onda: [40, 0.35], v: 0.9, p: 0.3 }); m.ruido({ a: [0, 0, 0.05, 1, 1.2, 0], k: 2, lp: [0, 300, 0.3, 700, 1.2, 260], v: 0.9, p: -0.3 }); m.coro({ notas: [[92, 0.6, -0.2], [138, 0.4, 0.3]], det: 0.006, abre: 0.3, sobe: [0, 1, 0.5, 2.4, 1.25, 3.6], a: [0, 0, 0.04, 1, 0.8, 0.8, 1.25, 0], k: 1.6, lp: 1900, sat: 1.6, v: 0.45 }); m.osc({ f: [0, 900, 0.6, 3000, 1.25, 3900], a: [0, 0, 0.3, 1, 1.25, 0], k: 1.6, v: 0.09 }); m.sat(1.4); }, { st: 1, max: 1, sai: 0.1 });
  // batida: lataria, vidro e a calota que sai rodando
  som('crash', 0.7, 1.25, m => { tambor(m, 0, 195, 46, 0.3, 1.1, 2.2); m.ruido({ a: [0, 0, 0.001, 1, 0.07, 0.5, 0.3, 0], k: 3, clk: [0, 12000, 0.3, 3500], lp: [0, 7000, 0.3, 1500], v: 1, p: -0.3 }); [[0, 183, 1], [0.045, 236, 0.8], [0.1, 157, 0.7]].forEach(([t, f, v], i) => m.modos({ t, f, m: [[1, 1, 0.2], [2.41, 0.9, 0.16], [3.93, 0.7, 0.12], [6.1, 0.5, 0.08]], v: v * 0.5, p: [0.3, -0.5, 0.6][i] })); for (let i = 0; i < 12; i++) { const t = 0.06 + R() * R() * 0.45; m.modos({ t, f: entre(2300, 6200), m: [[1, 1, 0.12], [1.6, 0.4, 0.06]], v: entre(0.12, 0.3), p: entre(-0.9, 0.9) }); } m.estalos({ t: 0.05, n: [0, 900, 0.5, 90], a: [0, 0, 0.01, 1, 0.55, 0], k: 2, bp: 2400, q: 0.6, v: 0.7, p: 0.3 }); let t = 0.5, d = 0.115; for (let i = 0; i < 9 && t < 1.12; i++) { m.modos({ t, f: 1240 + (i & 1) * 90, m: [[1, 1, 0.11], [2.6, 0.6, 0.07]], v: 0.26 * (1 - i * 0.08), p: 0.2 + i * 0.07 }); t += d; d *= 0.83; } m.sat(1.5); }, { st: 1, max: 2, sai: 0.06 });
  // buraco: roda da frente, roda de trás e a lataria chocalhando
  som('hole', 0.62, 0.42, m => { [[0, 1], [0.115, 0.8]].forEach(([t, v]) => { tambor(m, t, 175, 58, 0.15, v * 0.85, 2.6); m.ruido({ t, a: [0, 0, 0.001, 1, 0.055, 0], lp: 2100, v }); m.modos({ t, f: 345, m: [[1, 1, 0.09], [2.2, 0.8, 0.07], [3.6, 0.7, 0.05]], v: v * 0.7 }); }); for (let i = 0; i < 6; i++) m.modos({ t: 0.03 + i * 0.05 + R() * 0.02, f: entre(900, 1700), m: [[1, 1, 0.06], [2.3, 0.6, 0.035]], v: 0.34 - i * 0.03 }); m.sat(1.6); }, { max: 2, sai: 0.03 });
  // radar: diafragma da câmera e o flash recarregando
  som('radar', 1, 0.62, m => { m.osc({ f: 2093, w: 'quad', a: [0, 0, 0.002, 1, 0.035, 0.8, 0.042, 0], k: 1, lp: 5000, v: 0.35 }); clique(m, 0.055, 2500, 0.8); m.ruido({ t: 0.055, a: [0, 0, 0.001, 1, 0.022, 0], bp: 4200, q: 0.9, v: 0.6 }); clique(m, 0.105, 1700, 0.9); m.ruido({ t: 0.105, a: [0, 0, 0.001, 1, 0.035, 0], bp: 2600, q: 0.8, v: 0.8 }); m.osc({ t: 0.13, f: [0, 1500, 0.42, 4800], a: [0, 0, 0.05, 1, 0.3, 0.7, 0.45, 0], k: 1.5, v: 0.1 }); m.osc({ t: 0.13, f: [0, 300, 0.12, 190], w: 'p25', a: [0, 0, 0.003, 1, 0.16, 0], lp: 1500, v: 0.3 }); }, { max: 1, sai: 0.03 });
  // passou no controle: +20!
  som('lap', 0.69, 0.95, m => { [[0, 79, 0.07], [0.085, 84, 0.07], [0.17, 83, 0.07], [0.255, 88, 0.42]].forEach(([t, n, d], i) => { pulso(m, t, n, 0.5, d, i & 1 ? 0.3 : -0.3); pulso(m, t, n - 12, 0.32, d, i & 1 ? -0.3 : 0.3, 'quad'); sino(m, t, n, 0.24, d * 1.5); }); pulso(m, 0.255, 91, 0.3, 0.42, 0.4); tambor(m, 0.255, 180, 82, 0.16, 0.5); prato(m, 0.255, 0.16, 0.4); m.eco(0.1275, 0.35, 0.22, 3200); }, { st: 1, max: 1, sai: 0.08 });
  som('countdown', 0.4, 0.34, m => { m.osc({ f: nt(72), w: 'quad', a: [0, 0, 0.003, 1, 0.13, 0.75, 0.2, 0], k: 2, lp: 3000, v: 0.6 }); m.osc({ f: nt(60), w: 'tri', a: [0, 0, 0.003, 1, 0.2, 0], k: 2, v: 0.5 }); m.osc({ f: nt(84), a: [0, 0, 0.002, 1, 0.12, 0], v: 0.25 }); m.ruido({ a: [0, 0, 0.001, 1, 0.012, 0], bp: 2400, q: 1, v: 0.3 }); m.eco(0.08, 0.3, 0.15, 2000); }, { max: 1 });
  som('go', 1, 1, m => { m.coro({ notas: [[nt(72), 0.4, -0.3], [nt(79), 0.34, 0.3], [nt(84), 0.5], [nt(88), 0.3, -0.5]], w: 'p25', det: 0.002, abre: 0.3, a: [0, 0, 0.003, 1, 0.3, 0.75, 0.62, 0], k: 2, lp: [0, 6000, 0.6, 1800], v: 0.75 }); m.osc({ f: nt(60), w: 'tri', a: [0, 0, 0.003, 1, 0.5, 0], v: 0.45 }); sino(m, 0, 96, 0.3, 0.5); prato(m, 0, 0.3, 0.6); tambor(m, 0, 165, 65, 0.25, 0.7); m.eco(0.13, 0.35, 0.2, 3000); }, { st: 1, max: 1, sai: 0.1 });
  /* =========================================================
     8. COZINHA (furtividade)
     ========================================================= */
  // "!": cordas que saltam para um trítono e ficam tremendo
  som('alert', 0.89, 0.85, m => { m.coro({ notas: [[nt(74), 0.5, -0.4], [nt(80), 0.45, 0.4], [nt(86), 0.5], [nt(92), 0.22, 0.2]], w: 'serra', det: 0.004, abre: 0.3, sobe: [0, 0.78, 0.055, 1], a: [0, 0, 0.004, 1, 0.12, 0.72, 0.62, 0], k: 2.2, lp: [0, 6500, 0.62, 2200], trem: [17, 0.4], v: 0.85 }); m.ruido({ a: [0, 0, 0.001, 1, 0.05, 0], clk: 9000, hp: 1500, v: 0.5 }); tambor(m, 0, 240, 92, 0.13, 0.7); sino(m, 0.055, 98, 0.22, 0.4); m.eco(0.1, 0.36, 0.22, 2600); }, { st: 1, max: 1, sai: 0.08 });
  // "Hã?": a voz que vira pergunta
  som('huh', 0.36, 0.44, m => { const f = [0, 148, 0.1, 152, 0.2, 196, 0.35, 285]; m.voz({ d: 0.42, f, a: [0, 0, 0.03, 0.5, 0.11, 1, 0.28, 0.85, 0.4, 0], k: 1.6, fo: [0, 'x', 0.07, 'A', 0.36, 'A'], esc: 1.12, ar: [0, 0.9, 0.09, 0.14, 0.4, 0.24], niv: 0.5, oq: 0.52, bri: 4600, pre: 1.5, hp: 220, v: 1 }); m.osc({ d: 0.42, f: f.map((q, i) => (i & 1 ? q * 2 : q)), w: 'oco', a: [0, 0, 0.05, 0.5, 0.12, 1, 0.38, 0], k: 1.8, v: 0.2 }); }, { max: 1, sai: 0.03 });
  // assobio de gente: fiu-fiííu
  som('whistle', 0.19, 0.82, m => { [[0, [0, 1480, 0.11, 2230, 0.17, 2150], [0, 0, 0.02, 1, 0.12, 0.8, 0.17, 0]], [0.24, [0, 1650, 0.13, 2620, 0.24, 2480, 0.48, 1560], [0, 0, 0.03, 1, 0.3, 0.8, 0.5, 0]]].forEach(([t, f, a]) => { m.osc({ t, f, a, k: 1.6, acaso: [30, 0.12], v: 0.8 }); m.osc({ t, f: f.map((q, i) => (i & 1 ? q * 2 : q)), a, k: 1.6, v: 0.06 }); m.ruido({ t, a, k: 1.6, bp: f, q: 6, v: 0.5 }); }); m.eco(0.12, 0.3, 0.16, 2600); }, { max: 1, sai: 0.05 });
  // peguei! mão leve: sopro e três pinçadas sorrateiras
  som('steal', 0.48, 0.46, m => { m.ruido({ a: [0, 0, 0.06, 1, 0.14, 0], k: 2, bp: [0, 900, 0.11, 3600], q: 1.5, v: 0.6 }); [[0.05, 64, 0.8], [0.12, 70, 0.8], [0.19, 76, 1]].forEach(([t, n, v]) => { tecla(m, t, n, v * 0.7, 0.16); m.osc({ t, f: nt(n), w: 'oco', a: [0, 0, 0.002, 1, 0.09, 0], v: v * 0.35 }); m.ruido({ t, a: [0, 0, 0.001, 1, 0.01, 0], bp: 1900, q: 1, v: 0.3 }); }); m.eco(0.095, 0.3, 0.2, 2000); }, { max: 2, sai: 0.05 });
  // câmara fria: trava pesada, borracha que descola e o bafo gelado
  som('freezer', 0.36, 1.4, m => { m.modos({ f: 148, m: [[1, 1, 0.18], [2.31, 0.8, 0.12], [3.9, 0.6, 0.08], [6.3, 0.4, 0.05]], v: 0.8 }); clique(m, 0.03, 1250, 0.5); tambor(m, 0, 150, 66, 0.12, 0.7); bolha(m, 0.11, 190, 0.07, 0.55, 0, 2.4); m.ruido({ t: 0.13, a: [0, 0, 0.09, 1, 0.45, 0.5, 1.2, 0], k: 2, hp: 2400, lp: 8500, onda: [14, 0.4], v: 0.85, p: -0.3 }); m.ruido({ t: 0.15, a: [0, 0, 0.12, 1, 1.15, 0], k: 2, bp: [0, 1500, 1.1, 600], q: 0.9, v: 0.85, p: 0.3 }); [103, 98, 106, 101, 108].forEach((n, i) => sino(m, 0.24 + i * 0.13, n, 0.1, 0.4, i & 1 ? 0.7 : -0.7)); m.osc({ t: 0.1, f: 120, w: 'tri', a: [0, 0, 0.2, 1, 1.2, 0], k: 2, v: 0.05 }); m.sat(1.6); }, { st: 1, max: 1, sai: 0.15 });
  // panela: PÉÉÉNG, com o tremelique da chapa fina
  som('pan', 0.93, 1.15, m => { const M = [[1, 0.8, 1], [1.73, 0.5, 0.7], [2.61, 0.9, 0.75], [3.93, 0.6, 0.5], [5.2, 0.45, 0.35], [7.1, 0.3, 0.2]]; m.modos({ f: 432, m: M, v: 0.55 }); m.modos({ f: 436.5, m: M, v: 0.4 }); m.osc({ f: [0, 560, 0.05, 530, 0.7, 522], vib: [10, 0.35], a: [0, 0, 0.002, 1, 0.75, 0], k: 3, v: 0.4 }); m.ruido({ a: [0, 0, 0.0008, 1, 0.014, 0], bp: 2900, q: 0.8, v: 0.8 }); tambor(m, 0, 260, 128, 0.07, 0.5); }, { max: 2, sai: 0.1 });
  // óleo quente: TSSSS com estalos
  som('sizzle', 0.53, 1.2, m => { const a = [0, 0, 0.025, 1, 0.22, 0.6, 1.17, 0]; m.ruido({ a, k: 2, hp: 3600, onda: [42, 0.45], v: 0.7, p: -0.3 }); m.ruido({ a, k: 2, bp: 2300, q: 0.8, onda: [30, 0.6], v: 0.5, p: 0.3 }); m.estalos({ n: [0, 900, 0.3, 480, 1.1, 160], a, k: 1.4, bp: 3100, q: 0.7, v: 1.5 }); for (let i = 0; i < 9; i++) bolha(m, 0.04 + R() * 0.8, entre(500, 1300), 0.035, 0.14, entre(-0.7, 0.7)); }, { st: 1, max: 2, sai: 0.1 });
  som('siren', 0.4, 1.55, m => { const f = [0, 640, 0.36, 1230, 0.72, 640, 1.08, 1230, 1.44, 640]; m.coro({ d: 1.5, notas: [[640, 0.6, -0.2], [320, 0.3, 0.2]], w: 'quad', det: 0.003, abre: 0.4, sobe: f.map((q, i) => (i & 1 ? q / 640 : q)), a: [0, 0, 0.03, 1, 1.3, 0.95, 1.5, 0], k: 1.4, lp: 2700, v: 0.8 }); m.osc({ d: 1.5, f, a: [0, 0, 0.03, 1, 1.3, 0.95, 1.5, 0], k: 1.4, v: 0.4 }); m.eco(0.14, 0.3, 0.18, 1900); }, { st: 1, max: 1, sai: 0.05 });

  /* =========================================================
     9. PRIMEIRA PESSOA
     ========================================================= */
  // cafezada: aperta a bomba, TCHLÓF, bolhinhas e vapor
  som('coffee', 0.62, 0.4, m => { clique(m, 0, 1350, 0.35); m.ruido({ t: 0.006, a: [0, 0, 0.005, 1, 0.06, 0.55, 0.24, 0], k: 2.6, bp: [0, 650, 0.05, 2500, 0.24, 950], q: 0.8, v: 1 }); tambor(m, 0.004, 260, 110, 0.09, 0.7); bolha(m, 0.04, 420, 0.055, 0.6); bolha(m, 0.09, 610, 0.05, 0.45); bolha(m, 0.15, 860, 0.04, 0.3); m.ruido({ t: 0.05, a: [0, 0, 0.05, 1, 0.32, 0], k: 2.4, hp: 4600, v: 0.26 }); }, { max: 4, sai: 0.03 });
  // acordou! suspiro, "aah!" e o dia clareando
  som('wake', 0.5, 0.95, m => { m.voz({ f: [0, 205, 0.12, 238, 0.26, 330, 0.36, 300], a: [0, 0, 0.09, 0.45, 0.16, 1, 0.26, 0.8, 0.38, 0], k: 1.8, fo: [0, 'x', 0.12, 'a', 0.38, 'a'], esc: 1.14, vz: [0, 0, 0.07, 0, 0.13, 1], ar: [0, 0.9, 0.12, 0.25, 0.38, 0.2], niv: 0.5, bri: 4600, pre: 1.4, v: 0.62 }); [[0.1, 79, -0.4], [0.16, 83, 0.3], [0.22, 86, -0.2], [0.28, 91, 0.2]].forEach(([t, n, p], i) => { sino(m, t, n, 0.4 + i * 0.05, i === 3 ? 0.6 : 0.22, p); tecla(m, t, n - 12, 0.28, 0.16, -p); }); m.eco(0.11, 0.35, 0.2, 3400); }, { st: 1, max: 3, sai: 0.08 });
  // RRROOONC: serve para barriga vazia e para zumbi com sono
  som('groan', 0.56, 1.35, m => { m.voz({ f: [0, 72, 0.3, 101, 0.75, 84, 1.3, 55], acaso: [12, 1.6], a: [0, 0, 0.12, 0.9, 0.45, 1, 0.8, 0.8, 1.32, 0], k: 1.5, fo: [0, 'u', 0.35, 'o', 0.8, 'r', 1.3, 'u'], esc: 0.93, rouco: [0, 0.35, 0.6, 0.7, 1.3, 0.8], ar: 0.22, jit: 0.04, oq: 0.46, bri: 3400, niv: 0.6, pre: 1.2, sat: 1.9, v: 1 }); m.ruido({ a: [0, 0, 0.15, 1, 0.6, 0.8, 1.3, 0], k: 1.6, bp: [0, 180, 0.5, 330, 1.3, 150], q: 2.4, onda: [17, 0.95], v: 0.9 }); for (let i = 0; i < 6; i++) bolha(m, 0.18 + i * 0.15 + R() * 0.06, entre(130, 260), 0.08, 0.35, 0, 1.6); }, { max: 2, sai: 0.06 });
  // garrafa vazia (e motor afogado): téc, téc... puf
  som('empty', 0.88, 0.42, m => { [[0, 1180, 0.9], [0.075, 1010, 0.75]].forEach(([t, f, v]) => { clique(m, t, f, v); m.osc({ t, f: [0, 260, 0.03, 170], w: 'tri', a: [0, 0, 0.001, 1, 0.035, 0], v: v * 0.6 }); }); m.ruido({ t: 0.135, a: [0, 0, 0.012, 1, 0.24, 0], k: 3, lp: [0, 1900, 0.22, 350], v: 0.95 }); m.osc({ t: 0.135, f: [0, 230, 0.2, 78], w: 'tri', a: [0, 0, 0.006, 1, 0.22, 0], k: 2.6, v: 0.6 }); }, { max: 2, sai: 0.03 });
  // crachá aceito: passa na fenda e a trava responde
  som('card', 0.23, 0.46, m => { m.ruido({ a: [0, 0, 0.02, 0.8, 0.085, 1, 0.105, 0], k: 1.4, bp: [0, 1500, 0.1, 4300], q: 1.2, onda: [120, 0.5], v: 0.6 }); clique(m, 0.105, 1800, 0.35); [[0.145, 88, 0.05], [0.215, 95, 0.12]].forEach(([t, n, d]) => { m.osc({ t, f: nt(n), w: 'quad', a: [0, 0, 0.002, 1, d * 0.8, 0.8, d, 0], k: 1, lp: 4600, v: 0.42 }); m.osc({ t, f: nt(n), a: [0, 0, 0.002, 1, d * 1.3, 0], k: 2, v: 0.35 }); }); m.eco(0.07, 0.25, 0.14, 2800); }, { max: 1, sai: 0.03 });
  // elevador: DIM... e as portas
  som('elevator', 0.37, 1.7, m => { for (const [e, p] of [[1, -0.3], [1.003, 0.3]]) m.fm({ f: nt(81) * e, r: 2.76, i: [0, 1.1, 0.4, 0.25, 1.1, 0], a: [0, 0, 0.002, 1, 1.2, 0], k: 4, v: 0.55, p }); m.osc({ f: nt(69), a: [0, 0, 0.003, 1, 0.8, 0], k: 4, v: 0.3 }); m.ruido({ t: 0.42, a: [0, 0, 0.12, 1, 0.75, 0.8, 0.95, 0], k: 1.5, bp: [0, 420, 0.5, 640, 0.95, 430], q: 1, onda: [26, 0.4], v: 0.55, p: -0.25 }); m.osc({ t: 0.42, f: [0, 74, 0.2, 98, 0.75, 96, 0.95, 70], w: 'serra', a: [0, 0, 0.1, 1, 0.8, 0.8, 0.95, 0], k: 1.5, lp: 420, v: 0.28, p: 0.25 }); tambor(m, 1.36, 130, 58, 0.17, 0.75); m.ruido({ t: 1.36, a: [0, 0, 0.001, 1, 0.05, 0], lp: 1300, v: 0.4 }); m.sala(0.6, 0.16, 2400); }, { st: 1, max: 1, sai: 0.08 });
  // impressora: quatro passadas do carro e o papel avançando
  som('printer', 0.42, 1.2, m => { [[0, 620], [0.2, 700], [0.4, 620], [0.6, 780]].forEach(([t, f], i) => { const a = [0, 0, 0.012, 1, 0.14, 0.9, 0.165, 0]; m.osc({ t, f: [0, f * 0.9, 0.05, f, 0.165, f * 1.04], w: 'quad', a, k: 1, lp: 2800, trem: [96, 0.85], v: 0.45 }); m.ruido({ t, a, k: 1, bp: 2900, q: 1.3, trem: [96, 0.9], v: 0.75 }); clique(m, t + 0.175, 900 + i * 120, 0.4); }); for (let i = 0; i < 6; i++) { const t = 0.82 + i * 0.043; m.osc({ t, f: [0, 210 + i * 14, 0.03, 150], w: 'serra', a: [0, 0, 0.002, 1, 0.034, 0], lp: 1500, v: 0.4 }); m.ruido({ t, a: [0, 0, 0.001, 1, 0.012, 0], bp: 2100, q: 0.9, v: 0.45 }); } m.ruido({ t: 0.82, a: [0, 0, 0.1, 1, 0.3, 0], k: 2, bp: 4200, q: 0.8, onda: [80, 0.8], v: 0.3 }); }, { max: 1, sai: 0.03 });

  /* =========================================================
     10. DIMENSÃO POWERPOINT, TORRE E FINAL
     ========================================================= */
  // portal: espiral que sobe girando de um lado para o outro
  som('warp', 0.66, 1.6, m => { const a = [0, 0, 0.12, 0.5, 0.95, 1, 1.18, 0.9, 1.42, 0]; for (const s of [-1, 1]) m.fm({ f: [0, 92, 1.15, 920, 1.42, 1500], r: 1.5 + s * 0.006, i: [0, 0.6, 0.6, 3.2, 1.42, 0.8], vib: [[0, 3, 1.4, 13], 1.2, s > 0 ? 0 : 0.5], a, k: 1.4, v: 0.55, p: s * 0.75 }); m.ruido({ a, k: 1.4, bp: [0, 260, 1.2, 4600, 1.42, 7000], q: 3, trem: [[0, 3, 1.4, 13], 0.7], v: 0.6 }); m.osc({ f: [0, 46, 1.2, 180], w: 'tri', a, k: 1.4, v: 0.5 }); m.eco(0.013, 0.55, 0.5, 5200); [98, 103, 107].forEach((n, i) => sino(m, 1.2 + i * 0.05, n, 0.14, 0.3, i - 1)); }, { st: 1, max: 1, sai: 0.08 });
  // giro da cadeira: vrum-vrum de vento dando a volta na cabeça
  som('barrel', 0.92, 0.56, m => { [[0, -0.85, 1], [0.15, 0.85, 1.12], [0.3, -0.3, 0.95]].forEach(([t, p, r]) => { m.ruido({ t, a: [0, 0, 0.09, 1, 0.23, 0], k: 1.8, bp: [0, 420 * r, 0.09, 2100 * r, 0.23, 560 * r], q: 1.8, v: 1, p }); m.osc({ t, f: [0, 300 * r, 0.09, 640 * r, 0.23, 330 * r], w: 'tri', a: [0, 0, 0.08, 1, 0.22, 0], k: 2, v: 0.36, p }); }); }, { st: 1, max: 2, sai: 0.03 });
  som('lockon', 0.26, 0.34, m => { [[0, 1568, 0.04], [0.07, 1568, 0.04], [0.14, 2093, 0.15]].forEach(([t, f, d]) => { m.osc({ t, f, w: 'quad', a: [0, 0, 0.002, 1, d * 0.75, 0.8, d, 0], k: 1, lp: 4200, v: 0.45 }); m.osc({ t, f: f / 2, w: 'tri', a: [0, 0, 0.002, 1, d, 0], k: 1.6, v: 0.45 }); }); m.eco(0.06, 0.25, 0.12, 2600); }, { max: 2, sai: 0.02 });
  // polígono atingido: digital, quadradão, com quina
  som('polyhit', 0.45, 0.2, m => { m.fm({ f: [0, 420, 0.04, 420, 0.041, 640, 0.08, 640, 0.081, 240, 0.17, 170], r: 1.41, i: [0, 5, 0.17, 1.2], a: [0, 0, 0.001, 1, 0.18, 0], k: 2.6, v: 0.7 }); m.ruido({ a: [0, 0, 0.001, 1, 0.12, 0], k: 3, clk: [0, 5200, 0.12, 1100], v: 0.6 }); tambor(m, 0, 240, 88, 0.09, 0.6); m.sat(1.5); }, { max: 4 });
  som('wind', 0.46, 1.85, m => { const a = [0, 0, 0.65, 1, 1.8, 0]; m.ruido({ a, k: 1.4, bp: [0, 280, 0.75, 860, 1.8, 330], q: 1.5, onda: [5, 0.45], v: 1, p: -0.45 }); m.ruido({ a, k: 1.4, bp: [0, 340, 0.6, 1050, 1.8, 380], q: 1.5, onda: [6, 0.45], v: 0.9, p: 0.45 }); m.ruido({ a: [0, 0, 0.75, 1, 1.75, 0], k: 1.6, bp: [0, 700, 0.85, 1420, 1.75, 820], q: 13, v: 0.75, p: 0.15 }); }, { st: 1, max: 2, sai: 0.12 });
  // rajada: chega de uma vez e empurra
  som('gust', 0.58, 1.2, m => { const a = [0, 0, 0.2, 1, 0.5, 0.75, 1.15, 0]; m.ruido({ a, k: 1.8, bp: [0, 360, 0.24, 1700, 1.15, 420], q: 1.1, onda: [15, 0.55], v: 1, p: -0.5 }); m.ruido({ a, k: 1.8, bp: [0, 420, 0.28, 2050, 1.15, 480], q: 1.1, onda: [13, 0.55], v: 1, p: 0.5 }); m.ruido({ a, k: 1.8, lp: [0, 300, 0.25, 620, 1.15, 220], onda: [11, 0.5], v: 1 }); m.ruido({ a: [0, 0, 0.25, 1, 0.9, 0], k: 2, bp: [0, 900, 0.27, 2300, 0.9, 1100], q: 12, v: 0.5 }); }, { st: 1, max: 1, sai: 0.1 });
  // trovão: rasga perto e rola para longe
  som('thunder', 0.87, 2.9, m => { [[0, -0.5, 1], [0.055, 0.5, 0.8], [0.13, 0, 0.9]].forEach(([t, p, v]) => m.ruido({ t, a: [0, 0, 0.001, 1, 0.035, 0.35, 0.16, 0], k: 3, bp: [0, 3200, 0.16, 900], q: 0.6, v: v * 1.1, p })); const r = [0, 0, 0.03, 1, 0.28, 0.45, 0.46, 0.85, 0.85, 0.4, 1.1, 0.62, 2.75, 0]; m.ruido({ t: 0.05, a: r, k: 2, lp: [0, 2200, 0.35, 620, 2.75, 130], onda: [11, 0.6], v: 1.1, p: -0.35 }); m.ruido({ t: 0.08, a: r, k: 2, lp: [0, 1800, 0.4, 520, 2.75, 120], onda: [9, 0.6], v: 1.1, p: 0.35 }); m.ruido({ t: 0.05, a: r, k: 2, lp: 95, onda: [6, 0.5], v: 1.7 }); m.sala(1.6, 0.25, 1200); m.sat(1.9); }, { st: 1, max: 2, sai: 0.5 });
  // sino das 18h: bronze grande, com o batido lento dos parciais
  som('bell', 0.59, 3.4, m => { const f = 233.1; m.modos({ f, m: [[0.5, 0.42, 3.2], [1, 0.75, 2.6], [1.197, 0.6, 2], [1.5, 0.35, 1.6], [2, 1, 1.8], [2.52, 0.45, 1.2], [2.66, 0.45, 1.1], [3.01, 0.6, 1], [4.08, 0.5, 0.75], [5.36, 0.38, 0.5], [6.8, 0.25, 0.32], [8.4, 0.15, 0.2]], v: 0.5, p: -0.25 }); m.modos({ f: f * 1.0035, m: [[0.5, 0.35, 3], [1, 0.65, 2.5], [1.199, 0.5, 1.9], [2, 0.85, 1.7], [3, 0.5, 0.95], [4.1, 0.4, 0.7]], v: 0.42, p: 0.35 }); m.ruido({ a: [0, 0, 0.001, 1, 0.03, 0], bp: 2100, q: 0.7, v: 0.7 }); tambor(m, 0, 190, 110, 0.1, 0.4); m.sala(1.4, 0.18, 2600); m.sat(1.2); }, { st: 1, max: 2, sai: 0.5 });
  // gente: cada grito ou sílaba é uma voz sintetizada; depois elas são espalhadas com alturas e lugares diferentes
  const gente = (d, f, fo, esc, o = {}) => { const g = new Mesa(d); g.voz(Object.assign({ d, f, fo, esc, a: [0, 0, d * 0.16, 1, d * 0.6, 0.85, d, 0], k: 1.6, ar: 0.12, rouco: 0.15, jit: 0.02, niv: 0.5, pre: 1.6, bri: 5000, oq: 0.5 }, o)); return g; };
  // plateia: "êêê!", "uhúúú!", "aêêê!", palmas e dois assobios
  som('crowd', 0.58, 2.5, m => {
    const G = [gente(0.85, [0, 175, 0.16, 255, 0.5, 240, 0.85, 165], [0, 'e', 0.85, 'e'], 1.05), gente(0.8, [0, 340, 0.12, 310, 0.26, 640, 0.58, 590, 0.8, 390], [0, 'u', 0.8, 'u'], 1.2, { rouco: 0.05 }), gente(0.9, [0, 285, 0.2, 430, 0.6, 405, 0.9, 290], [0, 'e', 0.6, 'e', 0.9, 'a'], 1.18), gente(0.8, [0, 145, 0.18, 215, 0.42, 268, 0.8, 190], [0, 'a', 0.24, 'a', 0.4, 'e', 0.8, 'e'], 1, { rouco: 0.3 }), gente(0.75, [0, 132, 0.25, 196, 0.75, 148], [0, 'o', 0.75, 'o'], 0.96)];
    for (let i = 0; i < 30; i++) m.grao(G[i % 5], 0.02 + Math.pow(i / 30, 1.3) * 1.55 + R() * 0.07, entre(0.3, 0.75), entre(-0.95, 0.95), entre(0.86, 1.2));
    for (const [f, p] of [[1250, -0.6], [1750, 0.6]]) m.estalos({ n: [0, 40, 0.4, 300, 1.6, 280, 2.4, 50], a: [0, 0, 0.12, 1, 1.7, 0.9, 2.45, 0], k: 1.4, bp: f, q: 1.3, v: 7, p }); [[0.35, 1900, -0.5], [1.05, 2150, 0.6]].forEach(([t, f, p]) => m.osc({ t, f: [0, f * 0.75, 0.1, f, 0.22, f * 0.98, 0.36, f * 1.3, 0.42, f * 0.9], a: [0, 0, 0.04, 1, 0.34, 0.8, 0.44, 0], k: 1.6, v: 0.22, p })); m.sat(1.2);
  }, { st: 1, max: 2, sai: 0.2 });
  // fogos: o estouro vem junto com o clarão; depois chovem estrelinhas
  som('fireworks', 0.74, 1.9, m => { tambor(m, 0, 175, 48, 0.32, 1, 2.2); m.ruido({ a: [0, 0, 0.001, 1, 0.07, 0.45, 0.45, 0], k: 3, lp: [0, 6500, 0.1, 1500, 0.45, 300], v: 1, p: -0.2 }); m.estalos({ t: 0.14, n: [0, 60, 0.18, 520, 0.7, 330, 1.5, 30], a: [0, 0, 0.12, 1, 0.8, 0.7, 1.6, 0], k: 1.8, hp: 2300, v: 2.2, p: -0.5 }); m.estalos({ t: 0.18, n: [0, 60, 0.2, 480, 0.8, 300, 1.5, 30], a: [0, 0, 0.14, 1, 0.8, 0.7, 1.6, 0], k: 1.8, bp: 3300, q: 0.7, v: 2.2, p: 0.5 }); for (let i = 0; i < 5; i++) { const f = entre(2600, 3900); m.osc({ t: 0.16 + i * 0.08, f: [0, f, 0.7, f * 0.55], a: [0, 0, 0.06, 1, 0.75, 0], k: 2.4, v: 0.055, p: entre(-0.8, 0.8) }); } m.sala(1, 0.24, 2600); m.sat(1.5); }, { st: 1, max: 3, sai: 0.2 });
  // míssil: acende, empurra e some
  som('rocket', 0.44, 1.35, m => { m.ruido({ a: [0, 0, 0.001, 1, 0.09, 0], clk: [0, 9000, 0.09, 3000], lp: 5000, v: 0.7 }); tambor(m, 0, 175, 66, 0.15, 0.7); for (const e of [1, 1.013]) m.osc({ f: [0, 320 * e, 0.22, 1180 * e, 0.45, 1090 * e, 1.3, 330 * e], w: 'serra', acaso: [34, 0.45], a: [0, 0, 0.1, 1, 0.5, 0.85, 1.3, 0], k: 1.6, bp: [0, 700, 0.25, 2100, 1.3, 620], q: 1.3, v: 0.75 }); m.ruido({ a: [0, 0, 0.05, 1, 0.6, 0.8, 1.3, 0], k: 1.6, bp: [0, 480, 0.3, 1500, 1.3, 520], q: 0.8, trem: [37, 0.7], v: 0.75 }); m.sat(1.6); }, { max: 2, sai: 0.1 });

  /* =========================================================
     11. SONS CONTÍNUOS (a volta fecha sem emenda: tudo é periódico)
     ========================================================= */
  // curva sorteada que termina onde começou (K pontos, até `oit` oitavas para cada lado)
  const vaga = (T, K, f, oit) => { const p = []; let v0 = 0; for (let i = 0; i <= K; i++) { const v = i === K ? v0 : f * Math.pow(2, oit * (R() * 2 - 1)); if (!i) v0 = v; p.push(i * T / K, v); } return p; };
  // o POSSANTE: quatro cilindros cansados (um deles falha), escapamento, válvulas e correia
  laco('engine', 0.74, 1, m => {
    const N = 60, cil = [1, 0.8, 0.93, 0.56], ex = (y, k) => { for (let j = 0; j < N; j++) { const i0 = Math.round(((j + 0.55) / N + (R() - 0.5) * 0.0011) * sr), a = cil[j & 3] * entre(0.9, 1.08), q = Math.exp(-1 / (0.0021 * sr)), L = Math.round(0.013 * sr), s = (R() * NB) | 0; let z = a; for (let i = 0; i < L; i++) { y[(i0 + i + k) % k] += z * (0.75 + 0.6 * BR[(s + i) & MB]); z *= q; } } };
    m.vias({}, ex, [{ bp: 92, q: 1.6, v: 1.1 }, { bp: 188, q: 2.4, v: 1.4 }, { bp: 395, q: 2.8, v: 1.7 }, { bp: 830, q: 2.6, v: 1.5 }, { bp: 1720, q: 2, v: 0.9 }]);
    m.estalos({ n: 900, bp: 2900, q: 1.3, trem: [30, 0.85], v: 0.45 }); m.osc({ f: 660, w: 'tri', acaso: [12, 0.12], trem: [15, 0.3], v: 0.035 }); m.ruido({ lp: 700, trem: [60, 0.7], v: 0.16 }); m.sat(2);
  });
  // motor elétrico: zumbido redondo, engrenagem e escovas (drone, elevador, máquina)
  laco('motor', 0.48, 1, m => { m.osc({ f: 120, w: 'tri', acaso: [7, 0.1], v: 0.42 }); m.osc({ f: 240, w: 'oco', acaso: [7, 0.1], trem: [30, 0.15], v: 0.5 }); m.osc({ f: 960, w: 'tri', acaso: [9, 0.1], trem: [60, 0.35], v: 0.3 }); m.osc({ f: 1440, acaso: [9, 0.1], trem: [60, 0.5], v: 0.15 }); m.osc({ f: 2880, acaso: [9, 0.1], trem: [120, 0.5], v: 0.05 }); m.ruido({ bp: 2400, q: 1.1, trem: [120, 0.75], v: 0.32 }); m.ruido({ bp: 600, q: 1, trem: [30, 0.4], v: 0.22 }); });
  // pneu cantando no asfalto
  laco('skid', 0.49, 1.2, m => { [[930, 0.5], [1210, 0.42], [1555, 0.24], [1990, 0.1]].forEach(([f, v]) => m.osc({ f, w: 'tri', acaso: [26, 0.85], onda: [31, 0.6], v })); m.ruido({ bp: 1350, q: 1, onda: [40, 0.55], v: 0.95 }); m.ruido({ lp: 380, onda: [18, 0.4], v: 0.7 }); });
  // aspirador: turbina, sopro e a sujeira batendo no cano
  laco('vacuum', 0.61, 1.6, m => { m.osc({ f: 228, w: 'serra', acaso: [5, 0.1], lp: 1500, v: 0.34 }); m.osc({ f: 456, w: 'tri', acaso: [5, 0.1], v: 0.22 }); m.osc({ f: 1824, acaso: [6, 0.1], trem: [15, 0.3], v: 0.07 }); m.ruido({ bp: 900, q: 0.6, onda: [9, 0.2], v: 0.75 }); m.ruido({ hp: 2600, lp: 7500, onda: [12, 0.25], v: 0.28 }); m.ruido({ lp: 210, trem: [30, 0.5], v: 0.7 }); m.estalos({ n: 26, bp: 1300, q: 2.2, v: 3 }); });
  // vento que nunca se repete igual ao ouvido: duas correntes e um assobio de fresta
  laco('windloop', 0.47, 4.5, m => { m.ruido({ bp: vaga(4.5, 8, 430, 0.75), q: 1.3, onda: [1.4, 0.55], v: 1, p: -0.6 }); m.ruido({ bp: vaga(4.5, 7, 520, 0.75), q: 1.3, onda: [1.6, 0.55], v: 1, p: 0.6 }); m.ruido({ lp: 210, onda: [1, 0.5], v: 1 }); m.ruido({ bp: vaga(4.5, 6, 1080, 0.45), q: 14, onda: [1.2, 0.9], v: 0.8, p: 0.2 }); }, { st: 1 });
  // mar de papel subindo: ronco embaixo, ondas de folhas por cima
  laco('flood', 0.44, 4, m => { m.ruido({ lp: 190, onda: [3, 0.45], v: 1.4 }); m.ruido({ bp: vaga(4, 8, 440, 0.6), q: 1, onda: [2, 0.65], v: 0.55, p: -0.5 }); m.ruido({ bp: vaga(4, 7, 560, 0.6), q: 1, onda: [2.25, 0.65], v: 0.55, p: 0.5 }); for (let i = 0; i < 52; i++) { const d = entre(0.08, 0.2); m.ruido({ t: i * 4 / 52 + R() * 0.06, a: [0, 0, d * 0.25, 1, d, 0], k: 2, bp: entre(1000, 2900), q: 1, trem: [entre(24, 46), 0.95], v: entre(0.7, 2.2), p: entre(-0.9, 0.9) }); } m.estalos({ n: 300, bp: 2600, q: 0.6, onda: [5, 0.75], v: 0.6 }); m.sat(1.2); }, { st: 1 });
  // alarme da cozinha: UÉÉÉ-UÓÓÓ
  laco('alarm', 0.48, 1.2, m => { [[0, 784, 1.07], [0.6, 587, 0.94]].forEach(([t, f, g]) => { const a = [0, 0, 0.02, 1, 0.5, 0.92, 0.57, 0], s = [0, f / g, 0.07, f, 0.57, f]; m.osc({ t, f: s, w: 'quad', a, k: 1, lp: 2500, v: 0.55 }); m.osc({ t, f: s.map((q, i) => (i & 1 ? q * 1.007 : q)), w: 'p25', a, k: 1, lp: 2900, v: 0.4 }); m.osc({ t, f: s.map((q, i) => (i & 1 ? q / 2 : q)), w: 'tri', a, k: 1, v: 0.4 }); }); });
  // geladeira: 60 Hz da tomada, compressor cansado e uma grade que vibra
  laco('fridge', 0.5, 3, m => { m.osc({ f: 60, w: 'tri', v: 0.6 }); m.osc({ f: 120, v: 0.8, onda: [1.3, 0.2] }); m.osc({ f: 180, v: 0.22 }); m.osc({ f: 240.333, v: 0.28, onda: [2, 0.4] }); m.osc({ f: 360, v: 0.22 }); m.osc({ f: 480, v: 0.1, onda: [1.6, 0.5] }); m.ruido({ lp: 380, trem: [30, 0.4], v: 0.35 }); m.ruido({ bp: 1500, q: 1.4, trem: [60, 0.8], onda: [2.3, 0.8], v: 0.3 }); });
  laco('rain', 0.19, 4, m => { m.ruido({ hp: 1100, lp: 7000, onda: [2, 0.18], v: 0.42, p: -0.7 }); m.ruido({ hp: 1100, lp: 7000, onda: [2.25, 0.18], v: 0.42, p: 0.7 }); m.ruido({ bp: 420, q: 0.7, onda: [1.5, 0.3], v: 0.3 }); m.estalos({ n: 420, bp: 3600, q: 0.8, v: 1.3, p: -0.5 }); m.estalos({ n: 380, bp: 2700, q: 0.8, v: 1.3, p: 0.5 }); for (let i = 0; i < 46; i++) bolha(m, R() * 3.9, entre(900, 2600), entre(0.012, 0.03), entre(0.06, 0.2), entre(-0.9, 0.9), 1.35); m.sat(2.2); }, { st: 1 });
  // plateia ao fundo: conversa, torcida e palmas perdidas
  laco('crowdloop', 0.21, 3.6, m => {
    const G = [gente(0.24, [0, 128, 0.1, 142, 0.24, 118], [0, 'a', 0.12, 'e', 0.24, 'i'], 1), gente(0.28, [0, 212, 0.1, 245, 0.28, 196], [0, 'e', 0.14, 'o', 0.28, 'u'], 1.15), gente(0.2, [0, 116, 0.2, 104], [0, 'o', 0.2, 'A'], 0.96), gente(0.26, [0, 226, 0.13, 208, 0.26, 268], [0, 'i', 0.13, 'a', 0.26, 'a'], 1.18), gente(0.22, [0, 152, 0.1, 168, 0.22, 140], [0, 'u', 0.1, 'e', 0.22, 'e'], 1.04), gente(0.3, [0, 188, 0.12, 236, 0.3, 180], [0, 'n', 0.08, 'a', 0.3, 'o'], 1.12), gente(0.7, [0, 170, 0.2, 238, 0.7, 176], [0, 'e', 0.7, 'e'], 1.05)];
    for (let i = 0; i < 112; i++) { const u = i % 28 === 27; m.grao(G[u ? 6 : i % 6], i * 3.6 / 112 + R() * 0.05, u ? 0.5 : entre(0.22, 0.75), entre(-0.95, 0.95), entre(0.86, 1.18)); }
    m.ruido({ bp: vaga(3.6, 9, 850, 0.4), q: 0.6, onda: [5, 0.5], v: 0.12 }); m.estalos({ n: 40, bp: 1450, q: 1.3, onda: [2, 0.7], v: 2.4, p: -0.5 }); m.estalos({ n: 36, bp: 1900, q: 1.3, onda: [2.2, 0.7], v: 2.4, p: 0.5 }); m.sat(1.3);
  }, { st: 1 });
  // coração: TUM-tum
  laco('heartbeat', 0.78, 0.95, m => { [[0.03, 118, 52, 0.17, 1], [0.29, 140, 64, 0.14, 0.72]].forEach(([t, f0, f1, d, v]) => { m.osc({ t, f: [0, f0, d * 0.5, f1, d, f1 * 0.92], w: 'tri', a: [0, 0, 0.006, 1, d, 0], k: 2.4, sat: 3, v: v * 0.62 }); m.ruido({ t, a: [0, 0, 0.004, 1, 0.08, 0], lp: 700, v: v * 1.2 }); m.modos({ t, f: 238, m: [[1, 1, 0.1], [1.6, 0.8, 0.08], [2.4, 0.5, 0.06]], v: v * 0.85 }); }); m.sat(2); });
  // pernilongo no ouvido: altura que passeia e asas batendo
  laco('fly', 0.56, 3, m => { const f = vaga(3, 14, 540, 0.17); m.osc({ f, w: 'serra', fase: 0.5, lp: 3800, hp: 480, onda: [6, 0.55], v: 0.6 }); m.osc({ f: f.map((q, i) => (i & 1 ? q * 2 : q)), w: 'tri', onda: [7, 0.7], v: 0.28 }); m.ruido({ bp: 2300, q: 1.6, onda: [8, 0.6], v: 0.07 }); });

  /* =========================================================
     12. AJUDANTE: adianta o serviço
     Cada som leva de 1 a 40 ms para nascer. Para não engasgar na primeira
     vez que toca, no meio da fase, um Worker (outro núcleo do computador)
     gera todos logo que a página abre. Ele é feito a partir deste mesmo
     código, sem carregar arquivo, então também serve em file://. Se o
     navegador recusar, nada muda: o som nasce na hora em que for pedido.
     ========================================================= */
  if (root.document && root.Worker && root.Blob && root.URL && root.URL.createObjectURL && (root.AudioContext || root.webkitAudioContext) && !root.KA_TEST) {
    try {
      const fala = "for (const t of ['sfx', 'lacos']) for (const n in KA.SOM[t]) { const v = KA.SOM[t][n].gera(32000); postMessage([t + ':' + n, v], [].concat(v).map(x => x.buffer)); } postMessage(0);";
      const url = root.URL.createObjectURL(new root.Blob(["'use strict';\n(" + fabrica + ')(self);\n' + fala], { type: 'text/javascript' })), w = new root.Worker(url), fim = () => { w.terminate(); root.URL.revokeObjectURL(url); };
      w.onmessage = e => { if (!e.data) fim(); else if (!FEITO.has(e.data[0])) PRONTO.set(e.data[0], e.data[1]); }; w.onerror = e => { if (e && e.preventDefault) e.preventDefault(); fim(); };
    } catch (e) { /* sem ajudante: gera na hora */ }
  }
})(typeof window !== 'undefined' ? window : globalThis);
