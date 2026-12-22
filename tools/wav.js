'use strict';
/* =========================================================
   WAV: renderiza qualquer música ou efeito do jogo SEM navegador.
   Traz um WebAudio em miniatura (mesmos nós e mesma matemática da
   especificação) e roda NELE o tocador de verdade (js/audio/*.js):
   o que sai no arquivo é o que o navegador toca.

   node tools/wav.js titulo saida.wav [segundos]   uma música, efeito ou som contínuo
   node tools/wav.js --todos pasta                 grava tudo e imprime a tabela
   node tools/wav.js --medir [nomes...]            só a tabela (sem nomes = tudo; "musicas", "efeitos", "lacos")
   node tools/wav.js --notas [nomes...]            confere a partitura: compassos, escala, choques de meio tom
   node tools/wav.js --mix nome [nomes...]         volume de cada trilha e se a melodia aparece
   node tools/wav.js --instrumentos                tempo de geração, pico e afinação de cada instrumento
   node tools/wav.js --carga [minutos]             jogo simulado (padrão 5 min): vozes, nós, exceções, vazamento
   node tools/wav.js titulo --rolo x.png           partitura em rolo (piano roll)
   node tools/wav.js titulo --espectro x.png       espectrograma
   ========================================================= */
const fs = require('fs'), path = require('path'), E = require('./env.js');
const FILES = ['js/core/util.js', 'js/core/bmp.js', 'js/core/gfx.js', 'js/core/font.js', 'js/core/audio.js', 'js/audio/synth.js', 'js/audio/sfx.js', 'js/audio/songs.js', 'js/audio/songs2.js'];

/* =========================================================
   1. WebAudio em miniatura (fora do tempo real, blocos de 128)
   É rigoroso de propósito: valor não finito, tempo negativo ou
   start repetido viram exceção, como no navegador.
   ========================================================= */
const Q = 128;
const fin = (v, n) => { if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError('valor não finito em ' + n + ': ' + v); return v; };
class Param {
  constructor(cx, v, kr, min = -3.4e38, max = 3.4e38) { this.cx = cx; this.v = v; this.kr = !!kr; this.min = min; this.max = max; this.ev = []; this.p = 0; this.m = 0; this.v0 = v; this.t0 = 0; this.inp = []; this.a = new Float32Array(Q); }
  get value() { return this.v; }
  set value(v) { fin(v, 'param.value'); this._in(0, v, this.cx.currentTime); this.v = v; }
  _in(k, v, t, x) { fin(v, 'automação'); fin(t, 'tempo'); if (t < 0) throw new RangeError('tempo negativo'); if (this.p > 4000) { this.ev.splice(0, this.p); this.p = 0; } let i = this.ev.length; while (i > this.p && this.ev[i - 1].t > t) i--; this.ev.splice(i, 0, { k, v, t, x }); return this; }
  _ini() { if (this.ev.length === this.p) { this.v0 = this._at(this.cx.currentTime); this.t0 = this.cx.currentTime; this.m = 0; } }
  setValueAtTime(v, t) { return this._in(0, v, t); }
  linearRampToValueAtTime(v, t) { this._ini(); return this._in(1, v, t); }
  exponentialRampToValueAtTime(v, t) { if (v === 0) throw new RangeError('rampa exponencial até 0'); this._ini(); return this._in(2, v, t); }
  setTargetAtTime(v, t, c) { fin(c, 'constante'); if (c < 0) throw new RangeError('constante negativa'); return this._in(3, v, t, c); }
  cancelScheduledValues(t) { fin(t, 'cancel'); const c = this.cx.currentTime; if (this.p < this.ev.length) this._at(c); this.ev = this.ev.filter((e, i) => i < this.p || e.t < t); return this; }
  _base(t) { return this.m === 3 ? this.tg + (this.v0 - this.tg) * Math.exp(-(t - this.t0) / this.tc) : this.v0; }
  _at(t) {
    const V = this.ev; let e = V[this.p];
    while (e && e.t <= t) { this.p++; if (e.k === 3) { this.v0 = this._base(e.t); this.t0 = e.t; this.tg = e.v; this.tc = Math.max(1e-6, e.x); this.m = 3; } else { this.v0 = e.v; this.t0 = e.t; this.m = 0; } e = V[this.p]; }
    if (e && this.m === 0 && e.k === 1) return this.v0 + (e.v - this.v0) * ((t - this.t0) / (e.t - this.t0));
    if (e && this.m === 0 && e.k === 2) return this.v0 * e.v <= 0 ? this.v0 : this.v0 * Math.pow(e.v / this.v0, (t - this.t0) / (e.t - this.t0));
    const v = this._base(t); if (this.m === 3 && Math.abs(v - this.tg) < 1e-6) { this.m = 0; this.v0 = this.tg; this.t0 = t; } return v;
  }
  // preenche this.a; devolve true quando o valor é constante no bloco (usa this.v)
  fill(t0) {
    const dt = 1 / this.cx.sampleRate, nx = this.ev[this.p], a = this.a; let c = true;
    if (this.m === 0 && (!nx || (nx.t >= t0 + Q * dt && nx.k !== 1 && nx.k !== 2))) this.v = this.v0; else if (this.kr) this.v = this._at(t0); else { for (let i = 0; i < Q; i++) a[i] = this._at(t0 + i * dt); this.v = a[0]; c = false; }
    if (this.inp.length) { const b = this.cx.b; if (this.kr) { for (const n of this.inp) { n.pull(b); if (n.n) this.v += n.L[0]; } } else { if (c) a.fill(this.v); for (const n of this.inp) { n.pull(b); if (n.n) for (let i = 0; i < Q; i++) a[i] += n.L[i]; } this.v = a[0]; c = false; } }
    if (this.v < this.min) this.v = this.min; else if (this.v > this.max) this.v = this.max; return c;
  }
}
class No {
  constructor(cx, nin = 1) { this.context = cx; this.E = []; for (let i = 0; i < nin; i++) this.E.push([]); this.S = []; this.b = -1; this.L = new Float32Array(Q); this.R = new Float32Array(Q); this.n = 0; cx.criados++; cx.tipos[this.constructor.name] = (cx.tipos[this.constructor.name] || 0) + 1; }
  connect(d, o = 0, i = 0) { if (d instanceof Param) { if (!d.inp.includes(this)) d.inp.push(this); this.S.push([d]); return undefined; } if (!(d instanceof No)) throw new TypeError('connect: destino inválido'); if (d.context !== this.context) throw new Error('connect entre contextos'); if (!d.E[i]) throw new RangeError('entrada inexistente'); d.E[i].push([this, o]); this.S.push([d, i, o]); return d; }
  disconnect(d) { for (const s of this.S) { if (d && s[0] !== d) continue; if (s[0] instanceof Param) s[0].inp = s[0].inp.filter(n => n !== this); else s[0].E[s[1]] = s[0].E[s[1]].filter(q => q[0] !== this); } this.S = d ? this.S.filter(s => s[0] !== d) : []; }
  saida() { return this; }
  pull(b) { if (this.b !== b) { this.b = b; this.proc(this.context.currentTime); } }
  // soma as entradas k em L/R; devolve 0 (silêncio), 1 (mono) ou 2 canais
  soma(k, L, R) {
    let n = 0; const b = this.context.b; for (const [q, o] of this.E[k]) { q.pull(b); const s = q.saida(o); if (!s.n) continue;
      if (!n) { L.set(s.L); if (s.n === 2) R.set(s.R); n = s.n; continue; }
      if (s.n === 2 && n === 1) { R.set(L); n = 2; }
      const A = s.L, B = s.n === 2 ? s.R : s.L; for (let i = 0; i < Q; i++) L[i] += A[i]; if (n === 2) for (let i = 0; i < Q; i++) R[i] += B[i]; }
    return n;
  }
  proc() { this.n = this.soma(0, this.L, this.R); }
}
class Ganho extends No {
  constructor(cx) { super(cx); this.gain = new Param(cx, 1); }
  proc(t) { const n = this.n = this.soma(0, this.L, this.R), g = this.gain, c = g.fill(t); if (!n) return; const L = this.L, R = this.R; if (c) { const v = g.v; if (v === 0) { this.n = 0; return; } if (v !== 1) { for (let i = 0; i < Q; i++) L[i] *= v; if (n === 2) for (let i = 0; i < Q; i++) R[i] *= v; } } else { const a = g.a; for (let i = 0; i < Q; i++) L[i] *= a[i]; if (n === 2) for (let i = 0; i < Q; i++) R[i] *= a[i]; } }
}
class Pan extends No {
  constructor(cx) { super(cx); this.pan = new Param(cx, 0, false, -1, 1); }
  proc(t) { const n = this.soma(0, this.L, this.R), c = this.pan.fill(t), L = this.L, R = this.R; this.n = n ? 2 : 0; if (!n) return;
    for (let i = 0; i < Q; i++) { const p = Math.max(-1, Math.min(1, c ? this.pan.v : this.pan.a[i])); if (n === 1) { const x = (p + 1) * Math.PI / 4, v = L[i]; L[i] = v * Math.cos(x); R[i] = v * Math.sin(x); } else { const x = (p <= 0 ? p + 1 : p) * Math.PI / 2, l = L[i], r = R[i]; if (p <= 0) { L[i] = l + r * Math.cos(x); R[i] = r * Math.sin(x); } else { L[i] = l * Math.cos(x); R[i] = r + l * Math.sin(x); } } } }
}
class Fonte extends No {
  constructor(cx) { super(cx, 0); this.buffer = null; this.playbackRate = new Param(cx, 1, true); this.detune = new Param(cx, 0, true); this.loop = false; this.loopStart = 0; this.loopEnd = 0; this.onended = null; this.t0 = -1; this.t1 = Infinity; this.x = 0; this.fim = false; }
  start(t = 0, off = 0) { fin(t, 'start'); fin(off, 'offset'); if (t < 0 || off < 0) throw new RangeError('start negativo'); if (this.t0 >= 0) throw new Error('InvalidStateError: start repetido'); this.t0 = Math.max(t, this.context.currentTime); this.x = this.buffer ? off * this.buffer.sampleRate : 0; this.context.fontes.add(this); }
  stop(t = 0) { fin(t, 'stop'); if (t < 0) throw new RangeError('stop negativo'); if (this.t0 < 0) throw new Error('InvalidStateError: stop antes de start'); this.t1 = Math.max(t, this.context.currentTime); }
  proc(t) {
    this.n = 0; if (this.fim || this.t0 < 0 || !this.buffer) return; const sr = this.context.sampleRate; if (t + Q / sr <= this.t0) return;
    this.playbackRate.fill(t); this.detune.fill(t); const B = this.buffer, ch = B.numberOfChannels, d = B.getChannelData(0), e = ch > 1 ? B.getChannelData(1) : null, N = B.length, r = Math.max(0, this.playbackRate.v * Math.pow(2, this.detune.v / 1200)) * B.sampleRate / sr, L = this.L, R = this.R;
    let i = this.t0 > t ? Math.ceil((this.t0 - t) * sr - 1e-6) : 0; const f = this.t1 < t + Q / sr ? Math.max(0, Math.ceil((this.t1 - t) * sr - 1e-6)) : Q; let x = this.x, a = 0, b = N, lp = this.loop; if (lp) { if (this.loopEnd > 0) { a = this.loopStart * B.sampleRate; b = Math.min(N, this.loopEnd * B.sampleRate); } if (b <= a) lp = false; }
    L.fill(0, 0, i); if (e) R.fill(0, 0, i);
    for (; i < f; i++) { if (lp) { while (x >= b) x -= b - a; } else if (x >= N) break; const k = Math.floor(x), q = x - k; let k1 = k + 1; if (lp && k1 >= b) k1 = Math.floor(a + (k1 - b)); const y = k1 < N ? d[k1] : lp ? d[Math.floor(a)] : d[k]; L[i] = d[k] + (y - d[k]) * q; if (e) R[i] = e[k] + ((k1 < N ? e[k1] : e[k]) - e[k]) * q; x += r; }
    this.x = x; if (i < Q) { L.fill(0, i); if (e) R.fill(0, i); if (i < f || f < Q) this.fim = true; } this.n = ch > 1 ? 2 : 1;
  }
}
class Osc extends No {
  constructor(cx) { super(cx, 0); this.frequency = new Param(cx, 440); this.detune = new Param(cx, 0); this.type = 'sine'; this.onended = null; this.t0 = -1; this.t1 = Infinity; this.ph = 0; this.fim = false; }
  start(t = 0) { fin(t, 'start'); if (this.t0 >= 0) throw new Error('InvalidStateError: start repetido'); this.t0 = Math.max(t, this.context.currentTime); this.context.fontes.add(this); }
  stop(t = 0) { fin(t, 'stop'); if (this.t0 < 0) throw new Error('InvalidStateError: stop antes de start'); this.t1 = Math.max(t, this.context.currentTime); }
  proc(t) { this.n = 0; const sr = this.context.sampleRate; if (this.fim || this.t0 < 0 || t + Q / sr <= this.t0) return; if (t >= this.t1) { this.fim = true; return; } this.frequency.fill(t); this.detune.fill(t); const w = this.frequency.v * Math.pow(2, this.detune.v / 1200) / sr, L = this.L; for (let i = 0; i < Q; i++) { const p = this.ph; L[i] = this.type === 'sine' ? Math.sin(p * 2 * Math.PI) : this.type === 'triangle' ? 1 - 4 * Math.abs(((p + 0.25) % 1) - 0.5) : this.type === 'square' ? (p < 0.5 ? 1 : -1) : 2 * p - 1; this.ph += w; if (this.ph >= 1) this.ph -= 1; } this.n = 1; }
}
class Atraso extends No {
  constructor(cx, max) { super(cx); this.delayTime = new Param(cx, 0, true, 0, max); this.N = Math.ceil(max * cx.sampleRate) + Q * 2; this.A = new Float32Array(this.N); this.B = new Float32Array(this.N); this.w = 0; this.iL = new Float32Array(Q); this.iR = new Float32Array(Q); this.vivo = 0; cx.atrasos.add(this); }
  proc(t) { this.delayTime.fill(t); const sr = this.context.sampleRate, D = Math.max(Q, this.delayTime.v * sr), N = this.N, L = this.L, R = this.R; if (this.vivo <= 0) { this.n = 0; return; } for (let i = 0; i < Q; i++) { let x = this.w + i - D; x = ((x % N) + N) % N; const k = Math.floor(x), q = x - k, j = k + 1 === N ? 0 : k + 1; L[i] = this.A[k] + (this.A[j] - this.A[k]) * q; R[i] = this.B[k] + (this.B[j] - this.B[k]) * q; } this.n = 2; }
  grava() { const n = this.soma(0, this.iL, this.iR), N = this.N; let s = 0; for (let i = 0; i < Q; i++) { const k = (this.w + i) % N, l = n ? this.iL[i] : 0, r = n === 2 ? this.iR[i] : l; this.A[k] = l; this.B[k] = r; s += l * l + r * r; } this.w = (this.w + Q) % N; if (s > 1e-12) this.vivo = N + Q; else this.vivo -= Q; }
}
class Biquad extends No {
  constructor(cx) { super(cx); this.type = 'lowpass'; this.frequency = new Param(cx, 350, true, 0, cx.sampleRate / 2); this.detune = new Param(cx, 0, true); this.Q = new Param(cx, 1, true); this.gain = new Param(cx, 0, true); this.k = ''; this.z = new Float64Array(8); this.q = 0; }
  _c() {
    const w = 2 * Math.PI * Math.min(this.frequency.v, this.context.sampleRate * 0.4999) / this.context.sampleRate, c = Math.cos(w), s = Math.sin(w), q = this.Q.v, A = Math.pow(10, this.gain.v / 40), aq = s / (2 * Math.max(1e-4, q)), ad = s / (2 * Math.pow(10, q / 20)), as = s / 2 * Math.SQRT2; let b;
    if (this.type === 'lowpass') b = [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + ad, -2 * c, 1 - ad]; else if (this.type === 'highpass') b = [(1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + ad, -2 * c, 1 - ad]; else if (this.type === 'bandpass') b = [aq, 0, -aq, 1 + aq, -2 * c, 1 - aq];
    else if (this.type === 'peaking') b = [1 + aq * A, -2 * c, 1 - aq * A, 1 + aq / A, -2 * c, 1 - aq / A]; else if (this.type === 'lowshelf' || this.type === 'highshelf') { const g = this.type === 'lowshelf' ? 1 : -1, r = 2 * Math.sqrt(A) * as; b = [A * (A + 1 - g * (A - 1) * c + r), g * 2 * A * (A - 1 - g * (A + 1) * c), A * (A + 1 - g * (A - 1) * c - r), A + 1 + g * (A - 1) * c + r, -g * 2 * (A - 1 + g * (A + 1) * c), A + 1 + g * (A - 1) * c - r]; } else throw new TypeError('filtro ' + this.type);
    this.c = [b[0] / b[3], b[1] / b[3], b[2] / b[3], b[4] / b[3], b[5] / b[3]];
  }
  proc(t) {
    let n = this.soma(0, this.L, this.R); this.frequency.fill(t); this.Q.fill(t); this.gain.fill(t); const k = this.type + this.frequency.v + '/' + this.Q.v + '/' + this.gain.v; if (k !== this.k) { this.k = k; this._c(); }
    if (!n) { if (this.q <= 0) { this.n = 0; return; } this.L.fill(0); this.R.fill(0); this.q -= Q; n = 2; } else this.q = 9600; if (n === 1) { this.R.set(this.L); }
    const [b0, b1, b2, a1, a2] = this.c, z = this.z; for (let h = 0; h < 2; h++) { const X = h ? this.R : this.L, o = h * 4; let x1 = z[o], x2 = z[o + 1], y1 = z[o + 2], y2 = z[o + 3]; for (let i = 0; i < Q; i++) { const x = X[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; X[i] = y; } z[o] = x1; z[o + 1] = x2; z[o + 2] = Math.abs(y1) < 1e-18 ? 0 : y1; z[o + 3] = Math.abs(y2) < 1e-18 ? 0 : y2; } this.n = 2;
  }
}
class Forma extends No {
  constructor(cx) { super(cx); this.curve = null; this.oversample = 'none'; }
  proc() { const n = this.n = this.soma(0, this.L, this.R), c = this.curve; if (!n || !c) return; const N = c.length; for (const X of n === 2 ? [this.L, this.R] : [this.L]) for (let i = 0; i < Q; i++) { const v = (N - 1) / 2 * (X[i] + 1); if (v <= 0) X[i] = c[0]; else if (v >= N - 1) X[i] = c[N - 1]; else { const k = Math.floor(v), f = v - k; X[i] = c[k] + (c[k + 1] - c[k]) * f; } } }
}
class Separa extends No { constructor(cx) { super(cx); this.o = [{ n: 0, L: this.L }, { n: 0, L: this.R }]; } saida(k) { return this.o[k]; } proc() { const n = this.soma(0, this.L, this.R); this.o[0].n = n ? 1 : 0; this.o[1].n = n === 2 ? 1 : 0; } }
class Junta extends No { constructor(cx) { super(cx, 2); this.t = new Float32Array(Q); } proc() { const a = this.soma(0, this.L, this.t), b = this.soma(1, this.R, this.t); if (!a) this.L.fill(0); if (!b) this.R.fill(0); this.n = a || b ? 2 : 0; } }
class Buffer_ { constructor(ch, n, sr) { if (!(n > 0) || n !== Math.floor(n)) throw new Error('NotSupportedError: tamanho ' + n); if (sr < 8000 || sr > 96000) throw new Error('NotSupportedError: taxa ' + sr); this.numberOfChannels = ch; this.length = n; this.sampleRate = sr; this.duration = n / sr; this.d = []; for (let i = 0; i < ch; i++) this.d.push(new Float32Array(n)); } getChannelData(i) { return this.d[i]; } copyToChannel(s, i) { this.d[i].set(s); } }
class Ctx {
  constructor(o = {}) { this.sampleRate = o.sampleRate || 48000; this.f = 0; this.b = 0; this.state = o.estado || 'suspended'; this.criados = 0; this.tipos = {}; this.fontes = new Set(); this.atrasos = new Set(); this.destination = new No(this); this.maxVozes = 0; }
  get currentTime() { return this.f / this.sampleRate; }
  createGain() { return new Ganho(this); } createStereoPanner() { return new Pan(this); } createBufferSource() { return new Fonte(this); } createOscillator() { return new Osc(this); } createDelay(m = 1) { return new Atraso(this, m); } createBiquadFilter() { return new Biquad(this); } createWaveShaper() { return new Forma(this); } createChannelSplitter() { return new Separa(this); } createChannelMerger() { return new Junta(this); } createBuffer(c, n, s) { return new Buffer_(c, n, s); }
  resume() { this.state = 'running'; return Promise.resolve(); } suspend() { this.state = 'suspended'; return Promise.resolve(); } close() { this.state = 'closed'; return Promise.resolve(); }
  bloco(L, R, p) {
    if (this.state !== 'running') { return; } const t = this.currentTime, d = this.destination; d.pull(this.b); if (L) { if (d.n) { L.set(d.L.subarray(0, Math.min(Q, L.length - p)), p); R.set((d.n === 2 ? d.R : d.L).subarray(0, Math.min(Q, R.length - p)), p); } }
    for (const a of this.atrasos) if (a.S.length) { a.pull(this.b); a.grava(); } else if (a.E[0].length === 0) this.atrasos.delete(a);
    this.f += Q; this.b++; const u = t + Q / this.sampleRate; let v = 0; for (const s of this.fontes) { if (s.t0 <= t) v++; if (!s.fim && s.b !== this.b - 1 && s.buffer && !s.loop && s.t0 <= t) { s.x += Q * s.playbackRate.v * s.buffer.sampleRate / this.sampleRate; if (s.x >= s.buffer.length) s.fim = true; } if (s.fim || s.t1 <= u) { s.fim = true; this.fontes.delete(s); if (s.onended) s.onended({ target: s }); } } if (v > this.maxVozes) this.maxVozes = v;
  }
  // roda `seg` segundos chamando tick() 60 vezes por segundo (como o jogo faz)
  roda(seg, tick, L, R) { const n = Math.round(seg * this.sampleRate), t0 = this.f; let prox = 0, k = 0; for (let p = 0; p < n; p += Q) { while (p >= prox) { if (tick) tick(k++); prox += this.sampleRate / 60; } this.bloco(L, R, p); } return this.f - t0; }
}

/* =========================================================
   2. Carregar o som do jogo e renderizar
   ========================================================= */
let KA = null;
function carrega() { if (KA) return KA; KA = E.boot(FILES.filter(f => fs.existsSync(path.join(E.ROOT, f)))); global.AudioContext = Ctx; return KA; }
// abre um contexto novo e limpo para cada medição
function abre(sr = 48000) { carrega(); const cx = new Ctx({ sampleRate: sr }); KA.snd.fecha(); KA.snd.abre(cx); KA.audio.setVol({ music: 0.8, sfx: 0.9 }); cx.resume(); KA.audio.unlock(); return cx; }
const ehMus = n => KA.MUS.includes(n), ehLaco = n => KA.LOOPS.includes(n), ehFx = n => KA.SFX.includes(n);
/* devolve { L, R, sr, cx }. Música: sem `seg` toca introdução + corpo inteiro + 4 s do laço seguinte.
   o.solo = função(trilha) => bool (só essas trilhas); o.k = tempo */
function render(nome, seg, o = {}) {
  carrega(); const cx = abre(o.sr); let dur = seg; KA.snd.solo = o.solo || null;
  if (ehMus(nome)) { const m = KA.snd.musica(nome); if (!m) throw new Error('música não existe: ' + nome); if (!dur) dur = m.seg + (m.volta >= 0 ? 4 : 2.2); KA.snd.prepara(nome); KA.audio.play(nome, { restart: true }); if (o.k) KA.audio.tempo(o.k); }
  else if (ehFx(nome)) { const d = KA.snd.fxDur(nome); if (!dur) dur = d + 0.6; KA.audio.sfx(nome, o.fx || {}); }
  else if (ehLaco(nome)) { dur = dur || 6; const h = KA.audio.loop(nome, o.fx || {}); let q = 0; const n = Math.round(dur * cx.sampleRate), L = new Float32Array(n), R = new Float32Array(n); cx.roda(dur, () => { q++; if (q === Math.round((dur - 0.5) * 60)) h.stop(); KA.audio.update(); }, L, R); KA.snd.solo = null; return { L, R, sr: cx.sampleRate, cx, dur }; }
  else throw new Error('nome desconhecido: ' + nome);
  const n = Math.round(dur * cx.sampleRate), L = new Float32Array(n), R = new Float32Array(n); cx.roda(dur, () => KA.audio.update(), L, R); KA.snd.solo = null; return { L, R, sr: cx.sampleRate, cx, dur };
}
function salvaWav(file, L, R, sr) {
  const n = L.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4); } fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, b); return file;
}

/* =========================================================
   3. Medidas
   ========================================================= */
const dB = v => 10 * Math.log10(Math.max(1e-12, v)), r1 = v => Math.round(v * 10) / 10;
function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } for (let l = 2; l <= n; l <<= 1) { const a = -2 * Math.PI / l, wr = Math.cos(a), wi = Math.sin(a), h = l >> 1; for (let i = 0; i < n; i += l) { let r = 1, m = 0; for (let k = 0; k < h; k++) { const p = i + k, q = p + h, x = re[q] * r - im[q] * m, y = re[q] * m + im[q] * r; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; const t = r * wr - m * wi; m = r * wi + m * wr; r = t; } } } }
const FAIXAS = [[0, 60], [60, 120], [120, 250], [250, 500], [500, 1000], [1000, 2000], [2000, 4000], [4000, 8000], [8000, 16000], [16000, 24000]];
// espectro médio de potência (janela de Hann, N pontos)
function espectro(L, R, N = 4096, a = 0, b = L.length) { const P = new Float64Array(N / 2), re = new Float64Array(N), im = new Float64Array(N); let c = 0; for (let p = a; p + N <= b; p += N >> 1) { for (let i = 0; i < N; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); re[i] = L[p + i] * w; im[i] = R[p + i] * w; } fft(re, im); for (let k = 1; k < N / 2; k++) { const x = re[k], y = im[k], u = re[N - k], v = im[N - k]; P[k] += (x * x + y * y + u * u + v * v) / 2; } c++; } for (let k = 0; k < N / 2; k++) P[k] /= Math.max(1, c) * N * N * 0.1875; return P; }
// volume percebido (ITU BS.1770: filtro K + portão). Devolve LUFS integrado e o máximo momentâneo (400 ms)
function lufs(L, R, sr) {
  const K = (x) => { const y = new Float32Array(x.length); let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0; const k = 48000 / sr; if (k !== 1) { /* coeficientes valem para 48 kHz; em outras taxas o erro é pequeno */ } let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], u = 1.53512485958697 * v - 2.69169618940638 * x1 + 1.19839281085285 * x2 + 1.69065929318241 * y1 - 0.73248077421585 * y2; x2 = x1; x1 = v; const w = u - 2 * y1 + y2 + 1.99004745483398 * z1 - 0.99007225036621 * z2; y2 = y1; y1 = u; z2 = z1; z1 = w; y[i] = w; } return y; };
  const a = K(L), b = K(R), W = Math.round(sr * 0.4), H = Math.round(sr * 0.1), B = []; const c = new Float64Array(a.length + 1); for (let i = 0; i < a.length; i++) c[i + 1] = c[i] + a[i] * a[i] + b[i] * b[i]; for (let p = 0; p + W <= a.length; p += H) B.push((c[p + W] - c[p]) / W); if (!B.length) B.push(c[a.length] / W);
  const lk = v => -0.691 + dB(v), g1 = B.filter(v => lk(v) > -70), m1 = g1.reduce((s, v) => s + v, 0) / Math.max(1, g1.length), g2 = g1.filter(v => lk(v) > lk(m1) - 10), m2 = g2.reduce((s, v) => s + v, 0) / Math.max(1, g2.length); return { int: lk(m2), max: lk(Math.max(...B)), blocos: B.map(lk) };
}
function mede(q) {
  const { L, R, sr } = q, n = L.length; let pk = 0, s = 0, dl = 0, dr = 0; for (let i = 0; i < n; i++) { const a = Math.abs(L[i]), b = Math.abs(R[i]); if (a > pk) pk = a; if (b > pk) pk = b; s += L[i] * L[i] + R[i] * R[i]; dl += L[i]; dr += R[i]; }
  // silêncio: maior buraco abaixo de -60 dB entre dois sons
  const W = Math.round(sr * 0.02); let gap = 0, g = 0, ult = 0, ini = -1; for (let p = 0; p + W <= n; p += W) { let e = 0; for (let i = p; i < p + W; i++) e += L[i] * L[i] + R[i] * R[i]; if (dB(e / W / 2) < -60) g++; else { if (ini < 0) ini = p; else if (g > gap) gap = g; g = 0; ult = p + W; } }
  // cliques: as amostras têm 32 kHz (nada acima de 16 kHz). Energia súbita acima de 18 kHz = degrau na onda
  let cl = []; { const w = 2 * Math.PI * 18000 / sr, c = Math.cos(w), al = Math.sin(w) / 1.4, b0 = (1 + c) / 2 / (1 + al), a1 = -2 * c / (1 + al), a2 = (1 - al) / (1 + al); for (const X of [L, R]) { const st = [0, 0, 0, 0, 0, 0, 0, 0]; let m = 0; for (let i = 0; i < n; i++) { let x = X[i]; for (let h = 0; h < 8; h += 4) { const y = b0 * (x - 2 * st[h] + st[h + 1]) - a1 * st[h + 2] - a2 * st[h + 3]; st[h + 1] = st[h]; st[h] = x; st[h + 3] = st[h + 2]; st[h + 2] = y; x = y; } const v = Math.abs(x); if (v > 0.028 && v > 9 * m) cl.push([i / sr, v]); m += (v - m) * 0.0015; } } cl.sort((a, b) => a[0] - b[0]); const u = []; for (const c1 of cl) if (!u.length || c1[0] - u[u.length - 1][0] > 0.01) u.push(c1); cl = u; }
  const P = espectro(L, R), hz = sr / 4096, tot = P.reduce((a, b) => a + b, 0) || 1e-12, bd = FAIXAS.map(([a, b]) => { let v = 0; for (let k = Math.ceil(a / hz); k < Math.min(P.length, b / hz); k++) v += P[k]; return 10 * Math.log10(Math.max(1e-9, v / tot)); });
  const lu = lufs(L, R, sr); let est = 0, md = 0; for (let i = 0; i < n; i++) { const m = (L[i] + R[i]) / 2, d = (L[i] - R[i]) / 2; est += d * d; md += m * m; }
  return { pico: pk, rms: dB(s / n / 2), lufs: lu.int, mom: lu.max, blocos: lu.blocos, dur: n / sr, ate: ult / sr, buraco: gap * 0.02, cliques: cl, dc: Math.max(Math.abs(dl), Math.abs(dr)) / n, bandas: bd, lado: dB(est / Math.max(1e-12, md)) };
}
// desvio de afinação em cents (energia dos 4 primeiros harmônicos em torno da frequência esperada)
function afina(d, a, f0, SR) { const N = 16384, x = new Float32Array(N); for (let i = 0; i < N; i++) x[i] = (d[a + i] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); const en = c => { const f = f0 * Math.pow(2, c / 1200); let s = 0; for (let k = 1; k <= 4 && f * k < SR * 0.45; k++) { const w = 2 * Math.PI * f * k / SR, q = 2 * Math.cos(w); let u = 0, v = 0; for (let i = 0; i < N; i++) { const y = x[i] + q * u - v; v = u; u = y; } s += u * u + v * v - q * u * v; } return s; }; let b = 0, m = -1; for (let c = -40; c <= 40; c += 5) { const e = en(c); if (e > m) { m = e; b = c; } } for (let c = b - 4, z = b; c <= z + 4; c++) { const e = en(c); if (e > m) { m = e; b = c; } } return b; }
const pad = (s, n) => String(s).padEnd(n), lp = (s, n) => String(s).padStart(n);
function linha(nome, m, x = '') { return pad(nome, 13) + lp(m.pico.toFixed(2), 5) + lp(r1(m.rms).toFixed(1), 7) + lp(r1(m.lufs).toFixed(1), 7) + lp(r1(m.mom).toFixed(1), 7) + lp(m.dur.toFixed(1), 7) + lp(m.ate.toFixed(1), 6) + lp(m.buraco.toFixed(2), 6) + lp(m.cliques.length, 4) + lp(m.dc.toFixed(4), 8) + lp(r1(m.lado).toFixed(0), 5) + '  ' + m.bandas.map(b => lp(Math.round(b), 4)).join('') + '  ' + x; }
const CAB = pad('nome', 13) + ' pico    rms   lufs momento   dur   até  vazio clq      cc lado    <60 -120 -250 -500  -1k  -2k  -4k  -8k -16k >16k (dB por faixa)';

/* =========================================================
   4. Imagens
   ========================================================= */
function pngEspectro(file, q, o = {}) {
  const { L, R, sr } = q, N = 2048, W = o.w || 1400, H = 420, B = new KA.Bmp(W, H + 16), n = L.length, st = Math.max(1, Math.floor((n - N) / W)), re = new Float64Array(N), im = new Float64Array(N); B.fill('#08060f'); const f0 = 30, f1 = 20000;
  for (let x = 0; x < W; x++) { const p = Math.min(n - N, x * st); if (p < 0) break; for (let i = 0; i < N; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N); re[i] = (L[p + i] + R[p + i]) * 0.5 * w; im[i] = 0; } fft(re, im); for (let y = 0; y < H; y++) { const f = f0 * Math.pow(f1 / f0, 1 - y / H), f2 = f0 * Math.pow(f1 / f0, 1 - (y - 1) / H), a = Math.max(1, Math.floor(f / sr * N)), b = Math.max(a + 1, Math.ceil(f2 / sr * N)); let e = 0; for (let k = a; k < b && k < N / 2; k++) e = Math.max(e, re[k] * re[k] + im[k] * im[k]); const v = Math.max(0, Math.min(1, (dB(e / N / N * 4) + 88) / 72)); const c = v < 0.33 ? [v * 180, 0, v * 330] : v < 0.66 ? [60 + (v - 0.33) * 560, (v - 0.33) * 200, 110 - (v - 0.33) * 150] : [245, 66 + (v - 0.66) * 520, 60 + (v - 0.66) * 480]; B.px[y * W + x] = KA.C.mk(c[0], c[1], c[2]); } }
  for (const f of [100, 1000, 10000]) { const y = Math.round(H * (1 - Math.log(f / f0) / Math.log(f1 / f0))); for (let x = 0; x < W; x += 6) B.px[y * W + x] = KA.C.of('#88ffff'); B.text(f + '', 2, y - 9, '#88ffff'); } for (let s = 0; s < n / sr; s += Math.ceil(n / sr / 20)) { const x = Math.round(s * sr / st); if (x < W) { B.rect(x, H, 1, 4, '#ffffff'); B.text(s + 's', x + 2, H + 5, '#ffffff'); } } return E.savePng(file, B, 1);
}
const CORES = ['#ffe060', '#60d0ff', '#ff70a0', '#80f080', '#ff9040', '#c090ff', '#f0f0f0', '#40e0c0', '#ff5050', '#a0b0ff', '#d0d060', '#ffb0e0'];
// partitura em rolo: melodia, contracanto, acordes e baixo; embaixo, a percussão
function pngRolo(file, nome, o = {}) {
  const m = KA.snd.musica(nome), px = o.px || Math.max(1, Math.min(4, 1900 / m.len)), tr = m.tr, rit = tr.map((t, i) => [t, i]).filter(([t]) => t.p); const afin = m.ev.filter(e => !tr[e.k].p && e.n); const lo = Math.min(...afin.map(e => e.n)) - 2, hi = Math.max(...afin.map(e => e.n)) + 2, h = 5, W = Math.ceil(m.len * px) + 70, H = (hi - lo + 1) * h + rit.length * 8 + 40, B = new KA.Bmp(W, H); B.fill('#14101e');
  for (let n = lo; n <= hi; n++) { const y = 20 + (hi - n) * h; B.rect(0, y, W, h, [1, 3, 6, 8, 10].includes(n % 12) ? '#191426' : '#221c32'); if (n % 12 === 0) { B.rect(0, y + h - 1, W, 1, '#4a3f66'); B.text('C' + (n / 12 - 1), 2, y - 2, '#9a90b8'); } }
  for (const s of m.sec) { const x = 60 + s.t * px; B.rect(x, 0, 1, H, '#8a80a8'); B.text(s.n, x + 3, 3, '#ffffff'); for (let b = 0; b < s.len; b += s.bar) B.rect(60 + (s.t + b) * px, 14, 1, H - 14, b ? '#3a3250' : '#8a80a8'); }
  if (m.volta >= 0) B.rect(60 + m.volta * px, 0, 2, H, '#40ff80');
  for (const e of m.ev) { const t = tr[e.k]; if (!t) continue; const x = Math.round(60 + e.t * px); if (t.p) { const j = rit.findIndex(q => q[1] === e.k), y = 20 + (hi - lo + 1) * h + 6 + j * 8; B.rect(x, y, Math.max(1, px - 1), Math.max(2, Math.round(7 * e.v)), CORES[j % CORES.length]); } else { const c = CORES[e.k % CORES.length], y = 20 + (hi - e.n) * h; B.rect(x, y, Math.max(1, Math.round(e.d * px) - 1), h - 1, c); if (e.g) for (const [d, n] of e.g) B.rect(x + d * px, 20 + (hi - n) * h, 2, h - 1, '#ffffff'); } }
  rit.forEach(([t], j) => B.text(t.i.slice(0, 9), 2, 20 + (hi - lo + 1) * h + 5 + j * 8, CORES[j % CORES.length])); let x = 60; tr.forEach((t, i) => { if (!t.p) { B.text(t.nome + '=' + t.i, x, H - 10, CORES[i % CORES.length]); x += (t.nome.length + t.i.length + 3) * 6; } }); return E.savePng(file, B, 1);
}

/* =========================================================
   5. Conferência da partitura (sem ouvir)
   ========================================================= */
const NOMES = ['dó', 'dó#', 'ré', 'mib', 'mi', 'fá', 'fá#', 'sol', 'láb', 'lá', 'sib', 'si'], nn = n => NOMES[((Math.round(n) % 12) + 12) % 12] + (Math.floor(n / 12) - 1);
/* acusa: compasso com soma errada (a compilação já para), notas longas fora do acorde/escala declarados
   e choques de meio tom (1 ou 13 semitons) sustentados por mais de `lim` segundos entre trilhas diferentes */
function confere(nome, o = {}) {
  const m = KA.snd.musica(nome), out = [], lim = o.lim || 0.2, sp = m.sp, ev = [], ac = t => { let a = null; for (const c of m.ac) { if (c.t <= t + 0.01) a = c; else break; } return a; }, pos = t => { let s = m.sec[0]; for (const q of m.sec) if (q.t <= t + 0.01) s = q; return s.n + ':' + (Math.floor((t - s.t) / s.bar) + 1) + '.' + r1((t - s.t) % s.bar); };
  const seg = d => d * sp; let fora = 0; for (const e of m.ev) { if (m.tr[e.k].p || !e.n) continue; if (!e.g) { ev.push(e); continue; } let t0 = 0, n = e.n; for (const [d, x, w] of [...e.g, [e.d, 0, 0]]) { const f = Math.min(e.d, d + (w || 0)); if (f > t0) ev.push(Object.assign({}, e, { t: e.t + t0, d: f - t0, n })); t0 = f; n = x; } }
  // a nota aparece como foi ESCRITA (sem o tom da música e da seção nem o oit da trilha), igual ao acorde
  const esc = e => { let s = m.sec[0]; for (const q of m.sec) if (q.t <= e.t + 0.01) s = q; return nn(e.n - (s.tom || 0) - 12 * (m.tr[e.k].oit || 0)); };
  // 1. notas longas estranhas ao acorde (nem nota do acorde, nem tensão permitida)
  for (const e of ev) { const t = m.tr[e.k], c = ac(e.t); if (!c || t.livre) continue; const iv = ((e.n - c.r) % 12 + 12) % 12; if (!c.ok.includes(iv) && seg(e.d) > lim * 0.9) { fora++; out.push('  fora do acorde  ' + pad(pos(e.t), 12) + pad(t.nome, 6) + esc(e) + ' (' + r1(seg(e.d) * 1000) + ' ms) sobre ' + c.s); } }
  // 2. choques de meio tom entre notas simultâneas
  const A = ev.slice().sort((a, b) => a.t - b.t); let ch = 0; const visto = new Set();
  for (let i = 0; i < A.length; i++) { const a = A[i]; for (let j = i + 1; j < A.length && A[j].t < a.t + a.d; j++) { const b = A[j], d = Math.abs(a.n - b.n); if (d !== 1 && d !== 13) continue; const s = Math.min(a.t + a.d, b.t + b.d) - b.t; if (seg(s) < lim) continue; const c = ac(b.t), lo = a.n < b.n ? a : b, hi = a.n < b.n ? b : a, il = ((lo.n - (c ? c.r : 0)) % 12 + 12) % 12, ih = ((hi.n - (c ? c.r : 0)) % 12 + 12) % 12; if (c && d === 13 && c.iv.includes(ih) && c.iv.includes(il) && c.b9) continue; const k = pos(b.t) + lo.n + '/' + hi.n; if (visto.has(k)) continue; visto.add(k); ch++; out.push('  choque          ' + pad(pos(b.t), 12) + m.tr[lo.k].nome + ' ' + esc(lo) + ' x ' + m.tr[hi.k].nome + ' ' + esc(hi) + ' (' + d + ' semitons, ' + r1(seg(s) * 1000) + ' ms) sobre ' + (c ? c.s : '?')); } }
  // 3. tessitura e saltos da melodia
  const T = {}; for (const e of ev) { const t = T[m.tr[e.k].nome] || (T[m.tr[e.k].nome] = { a: 999, b: 0, n: 0, i: m.tr[e.k].i }); t.a = Math.min(t.a, e.n); t.b = Math.max(t.b, e.n); t.n++; }
  return { nome, fora, choques: ch, linhas: out, trilhas: T, seg: m.seg, compassos: Math.round(m.sec.reduce((s, q) => s + q.len / q.bar, 0)) };
}
// volume de cada trilha tocando sozinha e quanto a melodia sobra na faixa dela
function mix(nome) {
  carrega(); const m = KA.snd.musica(nome), res = [], todo = mede(render(nome, m.seg)); console.log('\n== ' + nome + '  lufs ' + r1(todo.lufs) + '  pico ' + todo.pico.toFixed(2)); const grupos = new Map(); m.tr.forEach(t => { const k = t.nome; if (!grupos.has(k)) grupos.set(k, t); });
  for (const [k, t] of grupos) { const q = render(nome, m.seg, { solo: x => x.nome === k }), a = mede(q); res.push([k, t, a, q]); }
  res.sort((a, b) => b[2].lufs - a[2].lufs); for (const [k, t, a] of res) console.log('  ' + pad(k, 8) + pad(t.i, 11) + ' lufs ' + lp(r1(a.lufs).toFixed(1), 6) + ' (' + lp(r1(a.lufs - todo.lufs).toFixed(1), 5) + ')  mom ' + lp(r1(a.mom).toFixed(1), 6) + '  pico ' + a.pico.toFixed(2) + '  ' + a.bandas.map(b => lp(Math.round(b), 4)).join(''));
  { const med = (b, s, e) => { const L = b.slice(Math.round(s * 10), Math.max(1, Math.round(e * 10) - 3)).map(x => Math.pow(10, x / 10)); return 10 * Math.log10(L.reduce((x, y) => x + y, 1e-12) / Math.max(1, L.length)); }, secs = (b, f) => m.sec.map(s => s.n + ' ' + f(med(b, s.t * m.sp, (s.t + s.len) * m.sp), s)).join('  '); console.log('  volume por seção: ' + secs(todo.blocos, r1));
    // trilhas com mel: true contra a soma das outras, seção por seção (a média da música esconde o trecho em que o tema some)
    const soma = L => { const n = todo_n, a = new Float32Array(n), b = new Float32Array(n); for (const r of L) for (let i = 0; i < n; i++) { a[i] += r[3].L[i]; b[i] += r[3].R[i]; } return lufs(a, b, 48000).blocos; }, todo_n = res[0][3].L.length, me = res.filter(r => r[1].mel); if (me.length && me.length < res.length) { const a = soma(me), b = soma(res.filter(r => !r[1].mel)); console.log('  melodia menos o resto (bom: -4 a 0 dB; "-" = seção sem melodia marcada): ' + secs(a, (v, s) => { const d = v - med(b, s.t * m.sp, (s.t + s.len) * m.sp); return d < -20 ? '-' : r1(d); })); } }
  // melodia x resto, terço de oitava a terço de oitava, só onde a melodia tem energia
  const mel = res.filter(r => r[1].mel); if (mel.length) { const n = mel[0][3].L.length, a = [new Float32Array(n), new Float32Array(n)], b = [new Float32Array(n), new Float32Array(n)]; for (const r of res) { const d = r[1].mel ? a : b; for (let i = 0; i < n; i++) { d[0][i] += r[3].L[i]; d[1][i] += r[3].R[i]; } } const sr = 48000, H = sr * 0.25 | 0; let ok = 0, tot = 0, som = 0; for (let p = 0; p + 4096 <= n; p += H) { let e = 0; for (let i = p; i < p + 4096; i++) e += a[0][i] * a[0][i] + a[1][i] * a[1][i]; if (dB(e / 8192) < -46) continue; const A = espectro(a[0], a[1], 4096, p, p + 4096), B = espectro(b[0], b[1], 4096, p, p + 4096); let best = -99; for (let f = 200; f < 6000; f *= 1.26) { let x = 0, y = 0; for (let k = Math.floor(f / 11.72); k <= f * 1.26 / 11.72; k++) { x += A[k]; y += B[k]; } if (x > 0) { const forte = dB(x), d = dB(x) - dB(y); if (forte > -52) best = Math.max(best, d); } } if (best > -90) { tot++; som += best; if (best > 0) ok++; } } console.log('  melodia por cima do resto em ' + Math.round(ok / Math.max(1, tot) * 100) + '% do tempo (folga média ' + r1(som / Math.max(1, tot)) + ' dB)'); return { ok: ok / Math.max(1, tot), folga: som / Math.max(1, tot) }; }
  return null;
}

/* =========================================================
   6. Jogo simulado: 5 minutos trocando músicas, efeitos e laços
   ========================================================= */
function carga(min = 5) {
  carrega(); const A = KA.audio, r = KA.U.rng(77), t0 = performance.now(), erros = []; KA.snd.fecha(); let cx = null; global.AudioContext = class extends Ctx { constructor(o) { super(o); cx = this; } };
  // música que ainda não tem partitura entra como cópia transposta de uma que já existe, para o teste sempre trocar de música de verdade
  const M = KA.SOM.musicas, base = Object.keys(M), copias = []; KA.MUS.forEach((n, i) => { if (M[n]) return; const b = M[base[i % base.length]]; copias.push(n); M[n] = Object.assign({}, b, { tom: (i * 5) % 12 - 6, bpm: 88 + (i * 17) % 90, interrompe: n === 'alerta', ordem: ['abertura', 'cartao', 'vitoria', 'gameover'].includes(n) ? Object.keys(b.secoes)[0] : b.ordem }); });
  const tocou = new Set(); let trocas = 0, juntos = 0, mxN = 0, sozinhas = 0;
  // 1. antes do primeiro toque: tudo mudo, sem erro, e a música pedida fica guardada
  A.play('titulo'); A.sfx('coin'); const l0 = A.loop('rain'); A.update(); if (cx) erros.push('criou AudioContext antes do gesto'); A.unlock(); if (!cx) erros.push('unlock não criou o contexto'); A.update(); if (!KA.snd.tocando()) erros.push('a música pedida antes do gesto não voltou'); l0.stop();
  const N = Math.round(min * 60 * 60), laços = []; let nos = 0, pico = 0, mxV = 0, nivel = []; const viva = () => { const s = new Set(), f = n => { if (s.has(n)) return; s.add(n); for (const e of n.E) for (const [q] of e) f(q); for (const k of ['gain', 'pan', 'playbackRate', 'delayTime', 'frequency']) if (n[k] && n[k].inp) for (const q of n[k].inp) f(q); }; f(cx.destination); return s.size; };
  const L = new Float32Array(800), R = new Float32Array(800); let resto = 0;
  for (let k = 0; k < N; k++) {
    try {
      if (k % 420 === 210 || (k % 2100 >= 1000 && k % 2100 < 1008 && k % 3 === 0)) { const n = r.pick(KA.MUS); A.play(n, r() < 0.3 ? { restart: true } : r() < 0.5 ? { fade: r() * 1.5 } : {}); }      // a cada 7 s, e de vez em quando várias trocas em poucos quadros
      if (k % 2600 === 2000) A.stop(r() * 0.5); if (r() < 0.12) A.sfx(r.pick(KA.SFX), r() < 0.5 ? {} : { vol: r(), rate: 0.6 + r(), pan: r() * 2 - 1 }); if (k % 997 === 0) A.tempo(0.8 + r() * 0.6); if (k % 811 === 0) A.duck(0.3 + r() * 0.7); if (k % 1500 === 900) A.mute(true); if (k % 1500 === 960) A.mute(false); if (k % 4000 === 3000) A.suspend(); if (k % 4000 === 3060) A.resume();
      if (k % 400 === 100) laços.push(A.loop(r.pick(KA.LOOPS), { vol: r() })); if (laços.length && k % 3 === 0) laços[laços.length - 1].set({ rate: 0.6 + r(), vol: r(), pan: r() * 2 - 1 }); if (laços.length > 2) laços.shift().stop(); if (k % 5000 === 4000) A.setVol({ music: r(), sfx: r() }); if (k % 60 === 0) A.unlock(); const an = KA.snd.tocando(); A.update(); const T = KA.snd.tocando(); if (an && !T) sozinhas++; if (T && !tocou.has(T)) { tocou.add(T); trocas++; } let vv = 0; for (const x of tocou) { if (x.foi) tocou.delete(x); else vv++; } juntos = Math.max(juntos, vv); mxN = Math.max(mxN, KA.snd.vozes());
    } catch (e) { erros.push('tick ' + k + ': ' + e.stack.split('\n').slice(0, 3).join(' | ')); if (erros.length > 8) break; }
    resto += 800; while (resto >= Q) { cx.bloco(L, R, 0); resto -= Q; for (let i = 0; i < Q; i++) { const v = Math.abs(L[i]); if (v > pico) pico = v; if (v !== v) { erros.push('NaN na saída, tick ' + k); resto = 0; k = N; break; } } }
    if (k % 600 === 599) { nos = viva(); nivel.push(nos + '/' + cx.fontes.size); } if (cx.fontes.size > mxV) mxV = cx.fontes.size;
  }
  for (const l of laços) l.stop(); A.stop(0.1); for (let k = 0; k < 60 * 8; k++) { A.update(); resto += 800; while (resto >= Q) { cx.bloco(L, R, 0); resto -= Q; } } const sobra = viva();
  if (sobra > 12 || cx.fontes.size || KA.snd.vozes()) erros.push('vazamento: ' + sobra + ' nós, ' + cx.fontes.size + ' fontes, ' + KA.snd.vozes() + ' vozes');
  console.log(JSON.stringify({ minutos: min, trocas_de_musica: trocas, musicas_que_acabaram_sozinhas: sozinhas, tocadores_juntos_max: juntos, notas_e_efeitos_juntos_max: mxN, copias_no_lugar_de_partituras_que_faltam: copias.length, nos_criados: cx.criados, tipos: cx.tipos, fontes_simultaneas_max: mxV, nos_ligados_a_cada_10s: nivel.join(' '), nos_no_fim: sobra, fontes_no_fim: cx.fontes.size, vozes_no_fim: KA.snd.vozes(), pico: +pico.toFixed(3), erros, ms: Math.round(performance.now() - t0) }, null, 1)); return { erros, sobra, fontes: cx.fontes.size };
}

module.exports = { Ctx, Param, carrega, abre, render, mede, espectro, lufs, salvaWav, pngEspectro, pngRolo, confere, mix, carga, linha, CAB, FAIXAS };

/* ---------- linha de comando ---------- */
if (require.main === module) {
  const a = process.argv.slice(2), op = k => { const i = a.indexOf(k); return i < 0 ? null : a[i + 1] || true; }; carrega();
  const lista = v => { const L = []; for (const n of v) { if (n === 'musicas') L.push(...KA.MUS); else if (n === 'efeitos') L.push(...KA.SFX); else if (n === 'lacos') L.push(...KA.LOOPS); else L.push(n); } return L.length ? L : [...KA.MUS, ...KA.SFX, ...KA.LOOPS]; };
  const tabela = (nomes, pasta) => { console.log(CAB); for (const n of nomes) { const q = render(n), m = mede(q); if (pasta) salvaWav(path.join(pasta, n + '.wav'), q.L, q.R, q.sr); const al = []; if (m.pico > 0.95) al.push('ESTOURA'); if (m.cliques.length) al.push('clique em ' + m.cliques.slice(0, 4).map(c => c[0].toFixed(2) + 's').join(' ')); if (m.dc > 0.003) al.push('CORRENTE CONTÍNUA'); if (KA.MUS.includes(n) && m.buraco > 0.6) al.push('BURACO'); console.log(linha(n, m, al.join(', '))); } };
  if (a[0] === '--todos') tabela(lista(a.slice(2)), a[1] || path.join(require('os').tmpdir(), 'ka2-som'));
  else if (a[0] === '--medir') tabela(lista(a.slice(1)));
  else if (a[0] === '--notas') { let t = 0; for (const n of a.length > 1 ? lista(a.slice(1)) : KA.MUS) { const c = confere(n); t += c.fora + c.choques; console.log(pad(n, 11) + lp(c.compassos, 4) + ' compassos ' + lp(c.seg.toFixed(1), 6) + ' s   fora do acorde: ' + c.fora + '   choques: ' + c.choques + '   ' + Object.entries(c.trilhas).map(([k, v]) => k + ' ' + nn(v.a) + '-' + nn(v.b)).join(', ')); for (const l of c.linhas) console.log(l); } console.log(t ? t + ' avisos' : 'tudo certo'); }
  else if (a[0] === '--mix') for (const n of lista(a.slice(1))) mix(n);
  else if (a[0] === '--instrumentos') { const S = KA.snd, SR = S.SR, so = a.slice(1); let N = 0, T = 0; for (const G of [S.I, S.P]) for (const n in G) { if (so.length && !so.includes(n)) continue; let ms = 0, pk = 0, ce = []; G[n].z.forEach((r, i) => { const t = performance.now(), z = S.zona(n, i); ms += performance.now() - t; N += z.d.length * (z.e ? 2 : 1); for (const v of z.d) pk = Math.max(pk, Math.abs(v)); if (G === S.I && n !== 'golpe') ce.push(afina(z.d, z.b ? z.a : 2500, 440 * Math.pow(2, (z.r - 69) / 12), SR)); }); T += ms; console.log(pad(n, 11) + lp((ms / G[n].z.length).toFixed(1), 6) + ' ms/amostra  x' + pad(G[n].z.length, 3) + ' pico ' + pk.toFixed(2) + (ce.length ? '  desvio em cents: ' + ce.join(' ') : '')); } console.log(Math.round(T) + ' ms, ' + (N * 4 / 1e6).toFixed(1) + ' MB no total (o jogo só gera as amostras que a música pede)'); }
  else if (a[0] === '--carga') { const r = carga(+(a[1] || 5)); process.exit(r.erros.length ? 1 : 0); }
  else if (a[0] && !a[0].startsWith('--')) { const n = a[0], rolo = op('--rolo'), esp = op('--espectro'), pos = a.slice(1).filter((x, i, v) => !x.startsWith('--') && !(v[i - 1] || '').startsWith('--')); if (rolo) console.log(pngRolo(rolo, n)); if (esp || pos.length || !rolo) { const q = render(n, +pos.find(x => +x > 0) || 0), m = mede(q); console.log(CAB); console.log(linha(n, m, m.cliques.slice(0, 6).map(c => c[0].toFixed(3) + 's:' + c[1].toFixed(3)).join(' '))); if (esp) console.log(pngEspectro(esp, q)); const f = pos.find(x => !(+x > 0)); if (f) console.log(salvaWav(f, q.L, q.R, q.sr)); } }
  else console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].replace(/^'use strict';\s*\/\*\s*/, ''));
}
