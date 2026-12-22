'use strict';
/* =========================================================
   FASE 4 — OPERAÇÃO COXINHA (furtividade vista de cima)
   12:07. O refeitório é só para quem bateu a META. O Kinhu entra
   pelos fundos e atravessa cinco salas atrás do almoço.

   Modos (S.modo): 'intro' (planta em Mode 7) → 'sala' (SALAS[n]) →
   'fuga' (corrida com a torre de comida) → 'fim' (Dona Neide).

   Como as coisas se encaixam:
   - Cada sala é um objeto: { id, nome, planta (piso, paredes, móveis),
     monta(), tick(), piso(g), topo(g), alvo() (próximo passo do robô) }.
   - Os cozinheiros andam por uma LINHA DO TEMPO (pose(e, t) diz onde
     ele vai estar em qualquer tick). O robô de teste usa isso para
     planejar o caminho no espaço E no tempo; para quem joga, a rota
     é a mesma: dá para aprender olhando.
   - A luz no chão é exatamente o que ele enxerga: desenho e regra
     usam o mesmo raio() que para em parede e móvel alto.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, PAL = KA.PAL, W = KA.W, H = KA.H, G = KA.game, I = KA.input, E = U.ease, F = KA.f4, fx = KA.fx, ui = KA.ui, TAU = U.TAU, RAD = Math.PI / 180, PI = Math.PI;
  const A = n => KA.art.get('f4:' + n), sfx = (n, o) => KA.audio.sfx(n, o), hyp = Math.hypot;
  let S = null, R = null, k = null, T = 0, rng = U.rng(1);
  const cam = { x: 0, y: 0 }, pegos = new Set(), SALAS = [], loops = {};
  const liga = (n, o) => { if (!loops[n]) loops[n] = KA.audio.loop(n, o); return loops[n]; }, desliga = n => { if (loops[n]) { loops[n].stop(); delete loops[n]; } };

  /* ---------------------------------------------------------
     1. MUNDO: blocos de 16 px + móveis (retângulos livres)
     --------------------------------------------------------- */
  // peças cuja âncora é o centro da base (as outras são ancoradas no canto de baixo, à esquerda)
  const CEN = new Set(['cadF', 'cadC', 'cadL', 'vasoA', 'vasoB', 'bebedouro', 'lixeira', 'placaPiso', 'barril', 'engradado', 'torre', 'cabide', 'pansChao', 'empilhadeira']);
  // põe um móvel: x = lado esquerdo, y = frente da base (px)
  function poe(nome, x, y, o) {
    const mv = F.MV[nome], m = Object.assign({ nome, x, y, w: mv.w, d: mv.d, b: F.mv(nome), dx: 0 }, o); m.ax = CEN.has(nome) ? mv.w >> 1 : 0; m.ay = CEN.has(nome) ? -(mv.d >> 1) + 1 : 0; R.movs.push(m);
    if (!mv.oco) { const r = m.r = { x, y: y - mv.d, w: mv.w, h: mv.d, m }; R.sol.push(r); if (!mv.baixo) R.vis.push(r); } return m;
  }
  const tiraMovel = m => { for (const q of ['movs', 'sol', 'vis']) { const i = R[q].indexOf(q === 'movs' ? m : m.r); if (i >= 0) R[q].splice(i, 1); } R.nav = null; };
  const chao = (i, j) => i >= 0 && j >= 0 && i < R.gw && j < R.gh && R.gr[j * R.gw + i] === 1, PAREDE = { parede: true };
  function bate(x0, y0, x1, y1, eu) {
    for (let j = Math.floor(y0) >> 4; j <= Math.floor(y1 - 0.01) >> 4; j++) for (let i = Math.floor(x0) >> 4; i <= Math.floor(x1 - 0.01) >> 4; i++) if (!chao(i, j)) return PAREDE;
    for (const r of R.sol) if (r !== eu && !r.off && x0 < r.x + r.w && x1 > r.x && y0 < r.y + r.h && y1 > r.y) return r; return null;
  }
  // o "corpo" de quem anda é só a base: 10 x 7 px em volta dos pés
  const corpo = (x, y, eu) => bate(x - 5, y - 6, x + 5, y + 1, eu);
  // anda contornando quinas: se bate de raspão, escorrega para o lado livre
  function anda(b, dx, dy, eu) {
    let hx = null, hy = null; const q = 8;
    if (dx) { hx = corpo(b.x + dx, b.y, eu); if (!hx) b.x += dx; else if (Math.abs(dy) < 0.3) for (let i = 1; i <= q; i++) { const s = !corpo(b.x + dx, b.y - i, eu) ? -1 : !corpo(b.x + dx, b.y + i, eu) ? 1 : 0; if (s) { const p = Math.min(1, Math.abs(dx)) * s; if (!corpo(b.x, b.y + p, eu)) b.y += p; break; } } }
    if (dy) { hy = corpo(b.x, b.y + dy, eu); if (!hy) b.y += dy; else if (Math.abs(dx) < 0.3) for (let i = 1; i <= q; i++) { const s = !corpo(b.x - i, b.y + dy, eu) ? -1 : !corpo(b.x + i, b.y + dy, eu) ? 1 : 0; if (s) { const p = Math.min(1, Math.abs(dy)) * s; if (!corpo(b.x + p, b.y, eu)) b.x += p; break; } } }
    return hx || hy ? { x: hx, y: hy } : null;
  }

  /* ---------- raio de visão: distância até a primeira parede ou móvel alto ---------- */
  function raio(x, y, a, alc, L) {
    const dx = Math.cos(a) || 1e-9, dy = Math.sin(a) || 1e-9, gw = R.gw, gr = R.gr; let i = Math.floor(x) >> 4, j = Math.floor(y) >> 4, m = alc, t = 0;
    const si = dx > 0 ? 1 : -1, sj = dy > 0 ? 1 : -1, ex = Math.abs(16 / dx), ey = Math.abs(16 / dy); let tx = (dx > 0 ? (i + 1) * 16 - x : x - i * 16) / Math.abs(dx), ty = (dy > 0 ? (j + 1) * 16 - y : y - j * 16) / Math.abs(dy);
    while (t < m) { if (tx < ty) { t = tx; tx += ex; i += si; } else { t = ty; ty += ey; j += sj; } if (t >= m) break; if (i < 0 || j < 0 || i >= gw || j >= R.gh || !gr[j * gw + i]) { m = t; break; } }
    for (const r of L) { if (r.off) continue; const p = (r.x - x) / dx, q = (r.x + r.w - x) / dx, u = (r.y - y) / dy, v = (r.y + r.h - y) / dy, n = Math.max(Math.min(p, q), Math.min(u, v)), f = Math.min(Math.max(p, q), Math.max(u, v)); if (n > 0 && n < f && n < m) m = n; }
    return m;
  }
  const porPerto = (x, y, r) => R.vis.filter(q => q.x < x + r && q.x + q.w > x - r && q.y < y + r && q.y + q.h > y - r);
  const linhaLivre = (x0, y0, x1, y1) => { const d = hyp(x1 - x0, y1 - y0); return d < 2 || raio(x0, y0, Math.atan2(y1 - y0, x1 - x0), d, porPerto(x0, y0, d)) >= d - 2; };

  /* ---------------------------------------------------------
     2. CAMINHOS: malha de 8 px, A* e campo de distâncias
     --------------------------------------------------------- */
  class Fila { // fila de prioridade
    constructor() { this.k = []; this.v = []; } get n() { return this.k.length; }
    poe(p, v) { const K = this.k, V = this.v; let i = K.length; K.push(p); V.push(v); while (i > 0) { const q = (i - 1) >> 1; if (K[q] <= p) break; K[i] = K[q]; V[i] = V[q]; i = q; } K[i] = p; V[i] = v; }
    tira() { const K = this.k, V = this.v, r = V[0], p = K.pop(), v = V.pop(), n = K.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= p) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = p; V[i] = v; } return r; }
  }
  const VZ = [[1, 0, 8], [-1, 0, 8], [0, 1, 8], [0, -1, 8], [1, 1, 11.3], [-1, 1, 11.3], [1, -1, 11.3], [-1, -1, 11.3]];
  function malha() { if (R.nav) return R.nav; const nw = R.nw = R.w >> 3, nh = R.nh = R.h >> 3, n = R.nav = new Uint8Array(nw * nh); for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) n[j * nw + i] = corpo(i * 8 + 4, j * 8 + 4) ? 0 : 1; return n; }
  const cel = (x, y) => (Math.floor(y) >> 3) * R.nw + (Math.floor(x) >> 3), cX = c => (c % R.nw) * 8 + 4, cY = c => Math.floor(c / R.nw) * 8 + 4;
  function celLivre(x, y) { const n = malha(), c = cel(x, y); if (n[c]) return c; let m = -1, md = 1e9; const ci = Math.floor(x) >> 3, cj = Math.floor(y) >> 3; for (let j = cj - 6; j <= cj + 6; j++) for (let i = ci - 6; i <= ci + 6; i++) if (i >= 0 && j >= 0 && i < R.nw && j < R.nh && n[j * R.nw + i]) { const d = hyp(i * 8 + 4 - x, j * 8 + 4 - y); if (d < md) { md = d; m = j * R.nw + i; } } return m; }
  // distância (px andados) de toda célula até (x, y)
  function campo(x, y) { const n = malha(), nw = R.nw, d = new Float32Array(n.length).fill(1e9), ok = new Uint8Array(n.length), h = new Fila(), c0 = celLivre(x, y); if (c0 < 0) return d; d[c0] = 0; h.poe(0, c0); while (h.n) { const c = h.tira(); if (ok[c]) continue; ok[c] = 1; for (const [i, j, w] of VZ) { const q = c + j * nw + i; if (!n[q] || (i && j && (!n[c + i] || !n[c + j * nw]))) continue; const e = d[c] + w; if (e < d[q]) { d[q] = e; h.poe(e, q); } } } return d; }
  // dá para ir reto?
  function reta(x0, y0, x1, y1) { const n = malha(), d = hyp(x1 - x0, y1 - y0), q = Math.ceil(d / 4); for (let i = 1; i < q; i++) if (!n[cel(x0 + (x1 - x0) * i / q, y0 + (y1 - y0) * i / q)]) return false; return true; }
  function caminho(x0, y0, x1, y1) {
    const n = malha(), nw = R.nw, a = celLivre(x0, y0), z = celLivre(x1, y1); if (a < 0 || z < 0) return []; if (reta(x0, y0, x1, y1) && n[cel(x1, y1)]) return [[x1, y1]];
    const g = new Float32Array(n.length).fill(1e9), pai = new Int32Array(n.length).fill(-1), ok = new Uint8Array(n.length), h = new Fila(), zx = cX(z), zy = cY(z); g[a] = 0; h.poe(0, a);
    while (h.n) { const c = h.tira(); if (c === z) break; if (ok[c]) continue; ok[c] = 1; for (const [i, j, w] of VZ) { const q = c + j * nw + i; if (!n[q] || ok[q] || (i && j && (!n[c + i] || !n[c + j * nw]))) continue; const e = g[c] + w; if (e < g[q]) { g[q] = e; pai[q] = c; h.poe(e + hyp(cX(q) - zx, cY(q) - zy), q); } } }
    if (pai[z] < 0 && a !== z) return []; const L = []; for (let c = z; c >= 0 && c !== a; c = pai[c]) L.push([cX(c), cY(c)]); L.reverse(); if (n[cel(x1, y1)]) L.push([x1, y1]);
    const r = []; let px = x0, py = y0, i = 0; while (i < L.length) { let j = Math.min(L.length - 1, i + 16); while (j > i && !reta(px, py, L[j][0], L[j][1])) j--; r.push(L[j]); [px, py] = L[j]; i = j + 1; } return r;
  }

  /* ---------------------------------------------------------
     3. GUARDAS (cozinheiros, fiscal, Dona Neide)
        ronda → olha ("?") → investiga → volta
        ronda → olha → alerta ("!") → persegue → golpe / procura → volta
     --------------------------------------------------------- */
  const FALAS = {
    ronda: ['Lá, lá, lá...', 'Quem mexeu no meu sal?', 'Deixei o gás ligado?', 'Sexta tem feijoada...', 'Meu joelho diz que vai chover.', 'Cadê a tampa dessa panela?', 'Alho... mais alho...', 'Hoje é segunda ainda?!'],
    ha: ['Hã?', 'Ué...', 'Quem tá aí?', 'Ouvi um ronco de barriga...', 'Isso não é a geladeira.'],
    nada: ['Foi o vento.', 'Deve ser o rato do RH.', 'Tô vendo coisa.', 'Preciso de férias.', 'Vou fingir que não ouvi.'],
    ei: ['LADRÃO DE COXINHA!', 'EI! CADÊ A SUA META?!', 'PEGA O BARBUDO!', 'VOLTA AQUI!'],
    sumiu: ['Sumiu... igual meu décimo terceiro.', 'Corre bem pra quem trabalha sentado!', 'Perdi. Ninguém conta pra Neide!'],
    pegou: ['Sem META, sem coxinha!', 'Preencha o formulário 27-B!', 'Volta pro fim da fila!', 'O almoço é pra quem MERECE!'],
    caixa: ['Caixa... andando?!', 'Essa caixa tava ali?', 'Eu juro que ela piscou.'],
    caixaOk: ['É o cansaço.', 'Caixa não anda. Caixa não anda...', 'Vou marcar um oculista.'],
    disf: ['Bom dia, chef!', 'Bigode novo, chef?', 'Bora, chef, tá atrasado!', 'Chef, cadê a farofa?'],
  };
  const fala = t => rng.pick(FALAS[t]), CACA = { alerta: 1, persegue: 1, golpe: 1 };
  const trecho = (e, n, x, y, an, a1) => { n = Math.max(1, Math.round(n)); e.seg.push({ t0: e.fimT, t1: e.fimT + n, x0: e.px, y0: e.py, x1: x, y1: y, a0: e.pa, a1: a1 === undefined ? e.pa : a1, an }); e.fimT += n; e.px = x; e.py = y; if (a1 !== undefined) e.pa = a1; };
  const vira = (e, a) => { const d = U.angDiff(e.pa, a); if (Math.abs(d) > 0.02) trecho(e, Math.abs(d) / e.giro, e.px, e.py, 'para', e.pa + d); };
  // comandos da rota: ['ir', x, y, v?] ['olha', graus, ticks, anim?]. A linha do tempo cresce sozinha.
  function estica(e, ate) {
    for (let q = 0; e.fimT <= ate && q < 5000; q++) {
      const c = e.fila.length ? e.fila.shift() : e.prox ? e.prox(e) : e.cmds[e.ci++ % e.cmds.length]; if (!c) continue;
      if (c[0] === 'ir') { const d = hyp(c[1] - e.px, c[2] - e.py); if (d < 0.5) continue; vira(e, Math.atan2(c[2] - e.py, c[1] - e.px)); trecho(e, d / (c[3] || e.v), c[1], c[2], 'anda'); }
      else if (c[0] === 'via') { let x = e.px, y = e.py; for (const p of caminho(x, y, c[1], c[2])) e.fila.push(['ir', p[0], p[1]]); if (c[3]) e.fila.push(...c[3]); }
      else if (c[0] === 'olha') { vira(e, c[1] * RAD); trecho(e, c[2], e.px, e.py, c[3] || 'para'); }
    }
    if (e.si > 60) { e.seg.splice(0, 40); e.si -= 40; }
  }
  // onde o guarda está no tick t da ronda dele
  function pose(e, t, o = {}) { estica(e, t); let i = Math.min(e.si, e.seg.length - 1); while (i > 0 && e.seg[i].t0 > t) i--; while (i < e.seg.length - 1 && e.seg[i].t1 <= t) i++; const s = e.seg[i], q = U.clamp01((t - s.t0) / (s.t1 - s.t0)); o.i = i; o.x = s.x0 + (s.x1 - s.x0) * q; o.y = s.y0 + (s.y1 - s.y0) * q; o.a = s.a0 + (s.a1 - s.a0) * U.smooth(q); o.an = s.an; if (s.a0 === s.a1 && s.x0 === s.x1 && s.y0 === s.y1) o.a += Math.sin(q * TAU) * 0.13; return o; }
  function guarda(o) {
    const e = Object.assign({ est: 'ronda', t: 0, pt: 0, sus: 0, v: 0.74, vp: G.by(1.55, 1.74, 1.86), alc: G.by(78, 90, 102), ab: G.by(23, 27, 30) * RAD, giro: 0.075, olho: 1, vento: G.by(24, 17, 13), seg: [], si: 0, ci: 0, fimT: 0, fila: [], perdeu: 0, h: 40, ux: 0, uy: 0, falaT: 200 + rng.int(400), at: F.at[o.tipo] }, o);
    e.pa = (o.a === undefined ? 90 : o.a) * RAD; e.px = e.x; e.py = e.y; e.ang = e.pa; e.an = 'para'; R.guardas.push(e); estica(e, 400 + e.pt); const p = pose(e, e.pt); e.x = p.x; e.y = p.y; e.ang = p.a; return e;
  }
  const muda = (e, est) => { e.est = est; e.t = 0; e.cam = null; }, gira = (e, a, v = 0.11) => { const d = U.angDiff(e.ang, a); e.ang += U.clamp(d, -v, v); return Math.abs(d) < 0.1; };
  const alcance = e => e.alc * (R.luz < 0.5 && !e.camera ? 0.66 : 1);
  // vapor esconde quem está dentro dele
  const noVapor = (x, y) => R.vapor.some(v => v.k > 0.55 && Math.abs(x - v.x) < v.w / 2 && Math.abs(y - v.y) < v.h / 2);
  // 0 = não vê; de 0 a 1 = vê (1 = colado)
  function ve(e, x, y) { const dx = x - e.x, dy = y - e.y, d = hyp(dx, dy), al = alcance(e); if (d > al) return 0; if (d > 13 && Math.abs(U.angDiff(e.ang, Math.atan2(dy, dx))) > e.ab) return 0; if (d > 26 && noVapor(x, y)) return 0; return d < 6 || raio(e.x, e.y, Math.atan2(dy, dx), d, porPerto(e.x, e.y, d)) >= d - 2 ? Math.max(0.02, 1 - d / al) : 0; }
  // o que ele percebe do Kinhu agora, já contando esconderijo, caixa e disfarce
  function percebe(e) {
    if (S.rot || k.esc || k.inv > 0) return 0; const v = ve(e, k.x, k.y - 2); if (!v) return 0;
    if (k.caixa) return k.mv > 0.25 ? v * 0.7 + 0.05 : 0;
    if (k.disf > 0 && !e.neide && !e.camera) { const d = hyp(k.x - e.x, k.y - e.y); if (k.corre && d < 70) return v; if (!e.oi && d < 60) { e.oi = 1; balao(e, fala('disf'), 100); } return 0; } return v;
  }
  const enxerga = e => !k.esc && hyp(k.x - e.x, k.y - e.y) < 176 && !(k.caixa && k.mv < 0.25 && e.perdeu > 20) && linhaLivre(e.x, e.y, k.x, k.y - 2) && !(noVapor(k.x, k.y) && hyp(k.x - e.x, k.y - e.y) > 40);
  // anda pelo caminho até (x, y); true = chegou
  function segue(e, x, y, v) {
    if (!e.cam || hyp(e.cx - x, e.cy - y) > 12 || --e.ct <= 0) { e.cam = caminho(e.x, e.y, x, y); e.ck = 0; e.cx = x; e.cy = y; e.ct = 40; }
    let resta = v; for (let q = 0; q < 3; q++) { const p = e.cam[e.ck]; if (!p) return true; const dx = p[0] - e.x, dy = p[1] - e.y, d = hyp(dx, dy); if (d > 0.5) gira(e, Math.atan2(dy, dx), 0.2); if (d <= resta) { e.x = p[0]; e.y = p[1]; e.ck++; resta -= d; } else { e.x += (dx / d) * resta; e.y += (dy / d) * resta; return false; } } return e.ck >= e.cam.length;
  }
  function investiga(e, x, y, pressa) { if (CACA[e.est] || e.est === 'tonto' || e.camera || e.fixo) return; const c = celLivre(x, y); if (c < 0) return; e.ix = cX(c); e.iy = cY(c); e.pressa = pressa || 0; muda(e, 'investiga'); }
  function alerta(e, txt) { if (CACA[e.est]) return; muda(e, 'alerta'); e.sus = 1; e.ux = k.x; e.uy = k.y; e.perdeu = 0; sfx('alert'); fx.shake(1.5, 8); balao(e, txt || fala('ei'), 90); if (S.alT <= 0) fx.hitstop(5); }
  const taxa = (e, v) => U.lerp(1 / 66, 1 / 21, v) * G.by(0.72, 1, 1.45) * e.olho * (k.corre ? 1.35 : 1);
  function tickGuarda(e) {
    e.t++; if (e.camera) return tickCamera(e); const v = e.est === 'tonto' ? 0 : percebe(e);
    if (e.falaT-- <= 0 && e.est === 'ronda') { e.falaT = 700 + rng.int(700); if (hyp(k.x - e.x, k.y - e.y) < 210) balao(e, e.papo ? rng.pick(e.papo) : fala('ronda'), 110); }
    switch (e.est) {
      case 'ronda': {
        if (v > 0) { e.sus = Math.min(1, e.sus + taxa(e, v)); e.ux = k.x; e.uy = k.y; if (e.sus > 0.26) { muda(e, 'olha'); sfx('huh'); if (k.caixa) balao(e, fala('caixa'), 80); else if (rng() < 0.5) balao(e, fala('ha'), 60); break; } } else e.sus = Math.max(0, e.sus - 0.012);
        const p = pose(e, ++e.pt, PO); e.si = p.i; e.x = p.x; e.y = p.y; e.ang = p.a; e.an = p.an; break;
      }
      case 'olha':
        if (v > 0) { e.ux = k.x; e.uy = k.y; e.sus = Math.min(1, e.sus + taxa(e, v) * 1.1); } else e.sus = Math.max(0, e.sus - 0.007); gira(e, Math.atan2(e.uy - e.y, e.ux - e.x), 0.07); e.an = 'olha';
        if (e.sus >= 1) { if (k.caixa && !e.jaCaixa) { e.jaCaixa = 1; e.sus = 0.4; e.vigia = 1; investiga(e, k.x + (e.x > k.x ? 20 : -20), k.y); } else alerta(e, k.caixa ? 'A CAIXA TEM PERNA!!' : undefined); }
        else if (!v && e.sus > 0.5 && e.t > 34) investiga(e, e.ux, e.uy); else if (e.sus <= 0 || (!v && e.t > 100)) { e.sus = 0; if (e.t > 40) balao(e, fala(k.caixa ? 'caixaOk' : 'nada'), 80); muda(e, 'volta'); } break;
      case 'investiga':
        if (v > 0) { e.ux = k.x; e.uy = k.y; e.sus = Math.min(1, e.sus + taxa(e, v) * 1.25); if (e.sus >= 1) { alerta(e, k.caixa ? 'A CAIXA TEM PERNA!!' : undefined); break; } } else e.sus = Math.max(0.1, e.sus - 0.004);
        if (e.ida === undefined || e.t === 1) e.ida = 0; if (e.t < 16) { e.an = 'olha'; gira(e, Math.atan2(e.iy - e.y, e.ix - e.x), 0.12); break; }
        if (!e.ida) { e.an = 'anda'; if (segue(e, e.ix, e.iy, e.pressa ? 1.25 : 0.98) || e.t > 700) { e.ida = e.t; e.base = e.ang; } } else { const q = e.t - e.ida; e.an = 'olha'; e.ang = e.base + Math.sin(q * 0.05) * 1.1; if (q > (e.demora || 125)) { e.sus = 0; e.demora = 0; balao(e, fala(e.vigia ? 'caixaOk' : 'nada'), 80); e.vigia = 0; muda(e, 'volta'); } } break;
      case 'alerta': e.an = 'susto'; gira(e, Math.atan2(k.y - e.y, k.x - e.x), 0.2); if (enxerga(e)) { e.ux = k.x; e.uy = k.y; } if (e.t > G.by(34, 26, 18)) muda(e, 'persegue'); break;
      case 'persegue': {
        e.an = 'corre'; const vejo = enxerga(e), d = hyp(k.x - e.x, k.y - e.y); if (k.esc && e.viu) { if (segue(e, k.x, k.y, e.vp) || d < 22) { balao(e, 'TE ACHEI!', 60); pego(e); } break; }
        if (vejo) { e.ux = k.x; e.uy = k.y; e.perdeu = 0; } else e.perdeu++; if (vejo && d < (e.neide ? 24 : 19)) { muda(e, 'golpe'); sfx('whoosh', { vol: 0.6 }); break; }
        const la = segue(e, e.ux, e.uy, e.vp); if (!vejo && (la || e.perdeu > 260)) { muda(e, 'procura'); e.base = e.ang; } if (e.t % 16 === 0) fx.dust(e.x, e.y, 2); break;
      }
      case 'golpe': { const w = e.vento, d = hyp(k.x - e.x, k.y - e.y); e.an = 'golpe'; e.gt = e.t < w ? 0 : e.t < w + 5 ? 0.4 : 0.8; if (e.t < w) gira(e, Math.atan2(k.y - e.y, k.x - e.x), 0.09); if (e.t === w) { sfx('metal', { vol: 0.5 }); if (d < (e.neide ? 32 : 27) && !k.esc) pego(e); else { fx.dust(e.x + Math.cos(e.ang) * 16, e.y + Math.sin(e.ang) * 16, 4); } } if (e.t > w + 30) muda(e, 'persegue'); break; }
      case 'procura': e.an = 'olha'; e.ang = e.base + Math.sin(e.t * 0.055) * 1.2; if (enxerga(e) && v > 0) { alerta(e); break; } if (e.t > 130) { balao(e, fala('sumiu'), 110); e.sus = 0; muda(e, 'volta'); } break;
      case 'volta': { if (v > 0) { e.sus += taxa(e, v); e.ux = k.x; e.uy = k.y; if (e.sus > 0.26) { muda(e, 'olha'); break; } } const p = pose(e, e.pt, PO); e.an = 'anda'; if (segue(e, p.x, p.y, 0.95) || hyp(p.x - e.x, p.y - e.y) < 2) { e.x = p.x; e.y = p.y; if (gira(e, p.a, 0.09)) { muda(e, 'ronda'); e.viu = 0; } else e.an = 'para'; } break; }
      case 'tonto': e.an = 'tonto'; if (e.t > (e.dur || 260)) { balao(e, 'Quem foi?!', 60); muda(e, 'procura'); e.base = e.ang; } break;
    }
  }
  const PO = {};
  function tonteia(e, n = 260) { if (e.est === 'tonto') return; muda(e, 'tonto'); e.dur = n; e.sus = 0; sfx('hit'); fx.burst(e.x, e.y - 28, { n: 9, spd: 2.4 }); G.stats.kills++; G.score(200, e.x, e.y - 46); }
  function tickCamera() {}
  // barulho: anel visível; quem está dentro vem olhar
  function barulho(x, y, r, o = {}) { fx.ring(x, y, r, o.cor || '#ffb060', 22); let n = 0; for (const e of R.guardas) { const d = hyp(e.x - x, e.y - y); if (d < r && e.est !== 'tonto' && !CACA[e.est] && !(e.surdo && !o.forte)) { if (e.est === 'ronda' || e.est === 'olha' || e.est === 'volta' || (e.est === 'investiga' && o.forte)) { balao(e, fala('ha'), 60); sfx('huh', { vol: 0.6 }); e.sus = Math.max(e.sus, 0.2); e.demora = o.demora || 0; investiga(e, x, y, o.forte); n++; } } } return n; }

  /* ---------------------------------------------------------
     4. KINHU: ponta do pé, corrida, assobio, esconderijo, caixa, disfarce
     --------------------------------------------------------- */
  const novoKinhu = (x, y) => { k = { x, y, vx: 0, vy: 0, ang: PI / 2, an: 'para', mv: 0, corre: false, passo: 0, inv: 0, assobT: 0, esc: null, escT: 0, caixa: false, disf: 0, frio: 0, mao: null, alfa: 1, anT: 0, trem: 0, parado: 0, lan: PI / 2, vis: true, z: 0 }; };
  function assobia() { k.assobT = 70; k.an = 'assobio'; k.anT = 26; sfx('whistle'); fx.text(k.x + 8, k.y - 40, '♪', '#a0f0ff'); fx.text(k.x - 6, k.y - 46, '♪', '#ffffff', { wait: 7 }); barulho(k.x, k.y, G.by(140, 124, 110), { cor: '#80e8ff' }); }
  function esconde(u) { k.esc = u; k.escT = 0; k.sx = k.x; k.sy = k.y; k.vx = k.vy = 0; k.mv = 0; sfx('door', { rate: 1.5, vol: 0.5 }); for (const e of R.guardas) if (CACA[e.est]) e.viu = enxergaP(e); if (u.m && u.alt) u.m.b = A(u.alt); fx.dust(u.x, u.y, 4); }
  const enxergaP = e => (hyp(k.x - e.x, k.y - e.y) < 150 && linhaLivre(e.x, e.y, k.x, k.y - 2) ? 1 : 0);
  function saiEsc() { const u = k.esc; if (!u) return; k.esc = null; if (u.m && u.alt) u.m.b = F.mv(u.m.nome); k.x = k.sx; k.y = k.sy; k.inv = Math.max(k.inv, 6); sfx('door', { rate: 1.8, vol: 0.4 }); }
  function vesteCaixa() { k.caixa = true; k.disf = 0; sfx('box'); fx.dust(k.x, k.y, 6, '#e8c690'); for (const e of R.guardas) e.jaCaixa = 0; }
  function tiraCaixa(quebra) { if (!k.caixa) return; k.caixa = false; sfx('box'); fx.toss(A('caixaK')[0], k.x, k.y - 6, { vx: -Math.cos(k.ang) * 1.6, vy: -3.2, life: 40, vr: 0.12 }); if (quebra) fx.burst(k.x, k.y - 14, { n: 10, cols: ['#d8aa6c', '#b08048', '#f6d8a0'], spd: 2.6 }); }
  function achaUso() { let m = null, md = 1e9; for (const u of R.usos) { if (u.off || (u.pode && !u.pode())) continue; const d = hyp(k.x - u.x, k.y - u.y); if (d < (u.r || 20) && d < md) { m = u; md = d; } } return m; }
  function tickKinhu() {
    const livre = !S.rot && !k.lock; let ax = livre ? I.axisX() : 0, ay = livre ? I.axisY() : 0; if (k.inv > 0) k.inv--; if (k.assobT > 0) k.assobT--; if (k.anT > 0) k.anT--;
    if (k.disf > 0 && livre && --k.disf === 0) { sfx('zip'); balao(k, 'Ih... o bigode caiu.', 90); fx.burst(k.x, k.y - 24, { n: 8, cols: ['#ffffff', '#d0dae8'] }); }
    if (k.esc) { k.escT++; k.mv = 0; S.uso = k.esc; if (livre && k.escT > 14 && (I.pressed('a') || (k.escT > 24 && (I.held.left === 1 || I.held.right === 1 || I.held.up === 1 || I.held.down === 1)))) saiEsc(); else if (livre && I.pressed('c') && !k.assobT) { k.assobT = 70; sfx('whistle'); barulho(k.x, k.y, G.by(140, 124, 110), { cor: '#80e8ff' }); } return; }
    const tremendo = k.frio > 0.72, corre = livre && I.down('b') && (ax || ay) && !k.caixa && !tremendo; if (livre && k.caixa && I.pressed('b')) tiraCaixa(); if (k.anT > 0 && k.an === 'assobio') ax = ay = 0;
    const v = (k.caixa ? 0.86 : corre ? 2.05 : 1.2) * (tremendo ? 0.72 : 1), n = ax && ay ? Math.SQRT1_2 : 1, tx = ax * v * n, ty = ay * v * n;
    if (R.gelo && !k.caixa) { const f = t => (t ? (corre ? 0.075 : 0.06) : 0.03); k.vx = U.approach(k.vx, tx, f(tx)); k.vy = U.approach(k.vy, ty, f(ty)); } else { k.vx = U.approach(k.vx, tx, 0.42); k.vy = U.approach(k.vy, ty, 0.42); }
    if (livre) { const x0 = k.x, y0 = k.y, h = anda(k, k.vx, k.vy); k.bateu = h; if (h) { if (h.x) k.vx *= R.gelo ? -0.35 : 0; if (h.y) k.vy *= R.gelo ? -0.35 : 0; } k.mv = hyp(k.x - x0, k.y - y0); k.x += k.ex || 0; k.y += k.ey || 0; if (corpo(k.x, k.y)) { k.x -= k.ex || 0; k.y -= k.ey || 0; } k.ex = k.ey = 0; }
    k.corre = corre && k.mv > 0.8; if (ax || ay) { k.ang = Math.atan2(ay, ax); k.parado = 0; } else k.parado++; k.lan += U.angDiff(k.lan, k.ang) * 0.16;
    k.passo += k.mv; if (k.corre) { if (k.passo > 30) { k.passo = 0; sfx('step', { vol: 0.7 }); fx.dust(k.x, k.y, 2); barulho(k.x, k.y, G.by(46, 56, 66)); } } else if (k.passo > 17 && k.mv > 0.3) { k.passo = 0; sfx('step', { vol: 0.12 }); }
    if (k.anT <= 0) k.an = ax || ay ? (k.corre ? 'run' : 'sneak') : tremendo ? 'frio' : 'para';
    if (!livre) return; S.uso = achaUso(); if (I.pressed('c') && !k.assobT) assobia(); if (I.pressed('a') && S.uso) { const u = S.uso; if (u.esc) esconde(u); else u.faz(u); }
  }
  // Dona Neide ou alguém acertou: perde 1 coração e volta para a entrada da sala com o que já pegou
  function pego(e, o = {}) {
    if (S.rot || k.inv > 0 || G.clearing) return; saiEsc(); tiraCaixa(true); const morreu = G.damage(1), a = e ? Math.atan2(k.y - e.y, k.x - e.x) : PI / 2; k.disf = 0; k.an = 'hurt'; k.anT = 999; k.ang = PI / 2; S.dica = null;
    sfx(o.som || 'pan'); fx.hitstop(8); fx.flash('#fff4d8', 10, 0.5); fx.text(k.x, k.y - 46, o.pow || 'TÓIM!', '#ffe070', { big: 2, life: 56 }); fx.burst(k.x, k.y - 30, { n: 14, spd: 3.4, kind: 'sq' }); if (G.log) G.log('pego por ' + (e ? e.tipo || 'câmera' : o.how) + ' na sala ' + S.n + ' em ' + Math.round(k.x) + ',' + Math.round(k.y));
    S.rot = KA.co(function* () {
      for (let i = 0; i < 26; i++) { const q = i / 26, x = k.x + Math.cos(a) * 2.4 * (1 - q), y = k.y + Math.sin(a) * 2.4 * (1 - q); if (!corpo(x, y)) { k.x = x; k.y = y; } k.z = Math.sin(q * PI) * 16; yield 1; } k.z = 0; k.an = 'tonto'; S.estrelas = 90; if (e) { e.an = e.neide ? 'ri' : 'para'; balao(e, o.fala || fala('pegou'), 90); } yield 44;
      if (morreu) { sfx('die'); yield 16; G.die({ how: 'panelada' }); yield 9999; } yield* fecha(); entra(S.n, { volta: true });
    });
  }
  function* fecha(n = 20) { sfx('whoosh', { vol: 0.5 }); yield* KA.tween(n, q => { S.iris = 1 - q; }, 'inQuad'); }

  /* ---------------------------------------------------------
     5. BALÕES, DICAS, ITENS, PORTAS
     --------------------------------------------------------- */
  function balao(e, txt, dur = 80) { S.baloes = S.baloes.filter(b => b.e !== e); S.baloes.push({ e, L: KA.font.wrap(txt, 118), t: 0, dur }); }
  // dica de controle no rodapé: fica até cond() ser verdade. cada uma aparece uma vez por partida
  function dica(id, botoes, txt, cond, dur = 900) { if (S.vistas.has(id)) return; S.vistas.add(id); S.dica = { botoes, txt, cond, dur, t: 0 }; }
  const vale = (x, y) => { const id = R.n + ':' + x + ',' + y; if (!pegos.has(id)) R.vales.push({ x, y, id, f: (x + y) % 40 }); };
  const chuva = (x, y, n) => { for (let i = 0; i < n; i++) { const a = rng() * TAU, d = 12 + rng() * 14; let X = x + Math.cos(a) * d, Y = y + Math.abs(Math.sin(a)) * d + 6; if (corpo(X, Y)) { X = k.x; Y = k.y; } R.vales.push({ x: X, y: Y, x0: x, y0: y, pulo: 1, t: 0, f: i * 7 }); } };
  function solta(tipo, x, y, o) { const i = Object.assign({ tipo, x, y, t: 0 }, o); R.itens.push(i); return i; }
  function tickItens() {
    R.vales = R.vales.filter(v => { if (v.pulo) { v.t++; if (v.t < 26) return true; } if (k.esc || S.rot || hyp(v.x - k.x, v.y - k.y) > 13) return true; if (v.id) pegos.add(v.id); G.coin(1, v.x, v.y - 8); return false; });
    R.itens = R.itens.filter(i => { i.t++; if (i.manual || k.esc || S.rot || i.t < 20 || hyp(i.x - k.x, i.y - k.y) > 14) return true; fx.spark(i.x, i.y - 10, { size: 8 }); if (i.id) pegos.add(i.id); if (i.tipo === 'pao') { G.heal(1); sfx('eat'); fx.text(i.x, i.y - 18, 'NHAC!', '#ffe49a'); } else if (i.tipo === 'vida') G.life(i.x, i.y - 10); else if (i.tipo === 'figurinha') { G.sticker(i.n); fx.ring(i.x, i.y - 8, 44, '#ffe49a', 26); fx.burst(i.x, i.y - 10, { n: 16, cols: ['#ffd040', '#ffffff', '#6aa8ff'] }); } if (i.pega) i.pega(i); return false; });
    const p = R.ponto; if (p && !p.ok && hyp(p.x - k.x, p.y - k.y) < 40 && !S.rot) { p.ok = true; fx.burst(p.x, p.y - 30, { n: 14, cols: ['#90f0a8', '#ffffff', '#30b068'] }); salva(); if (G.diff === 0) G.heal(1); }
  }
  const salva = () => { S.cpN = R.n; G.checkpoint({ s: R.n, cox: S.cox, pudim: S.pudim }); };
  // vasculhar um móvel: cai o que tiver dentro (uma vez só)
  function vasculha(m, x, y, n, txt, o = {}) { const id = R.n + ':v' + m.x; if (pegos.has(id)) return; R.usos.push({ x, y, r: 17, rot: 'VASCULHAR', m, lx: m.x + m.w / 2, ly: m.y - m.d - (o.alt || 22), faz(u) { u.off = true; pegos.add(id); m.treme = 14; sfx('box', { vol: 0.6 }); fx.dust(m.x + m.w / 2, m.y, 5); if (n) chuva(m.x + m.w / 2, m.y - 8, n); if (o.item) solta(o.item, m.x + m.w / 2, m.y + 14, { id }); if (txt) balao(k, txt, 100); } }); }
  // esconderijo num móvel. alt = arte com os olhos; sem alt, desenha os olhos em (ox, oy)
  const refugio = (m, o = {}) => { R.usos.push(Object.assign({ x: m.x + m.w / 2, y: m.y + 9, r: 24, rot: 'ESCONDER', esc: true, m, ox: m.w / 2, oy: -5, lx: m.x + m.w / 2, ly: m.y - m.d - 14 }, o)); return m; };
  // pega uma das três coxinhas da lista
  function coxinha(n, x, y, o = {}) {
    if (S.cox & (1 << n)) return; const i = solta('cox', x, y, { manual: true, z: o.z || 0 }), u = { x: o.ux || x, y: o.uy || y, r: o.r || 20, rot: 'PEGAR COXINHA', lx: x, ly: y - (o.z || 0) - 26, pode: () => !k.caixa, faz() { u.off = true; R.itens.splice(R.itens.indexOf(i), 1); S.cox |= 1 << n; comemora(KA.item.get('coxinha'), 'COXINHA ' + conta() + ' DE 3!'); if (o.fim) o.fim(); } }; R.usos.push(u); return u;
  }
  const conta = () => (S.cox & 1) + ((S.cox >> 1) & 1) + ((S.cox >> 2) & 1);
  function comemora(b, txt) { sfx('steal'); fx.hitstop(6); k.an = 'pega'; k.anT = 34; S.trof = { b, t: 0 }; fx.ring(k.x, k.y - 30, 50, '#ffe070', 26); for (let i = 0; i < 7; i++) fx.spark(k.x + Math.cos(i * 0.9) * 20, k.y - 44 + Math.sin(i * 0.9) * 14, { wait: i * 3, size: 7 }); ui.toast(txt, { t: 120 }); G.score(500, k.x, k.y - 60); }
  // portas: a primeira é a de entrada, a segunda a de saída
  const porta = (x, y, arte, o) => { const p = Object.assign({ x, y, arte, q: 0 }, o); R.portas.push(p); return p; };
  function tickPortas() { for (const p of R.portas) { if (p.para === undefined || S.rot || k.esc) continue; if (Math.abs(k.x - p.x) < 13 && k.y < p.y + 12 && I.down('up')) { const m = p.pode && p.pode(); if (m) { if (!(p.aviso > T)) { p.aviso = T + 110; balao(k, m, 100); sfx('locked'); } } else passa(p); } } }
  function passa(p) {
    if (k.caixa) tiraCaixa(); k.disf = 0; k.lock = false; S.dica = null; S.rot = KA.co(function* () { sfx('door'); k.ang = -PI / 2; k.an = 'sneak'; k.anT = 999; const x0 = k.x, y0 = k.y; yield* KA.tween(14, q => { p.q = q * 3; k.x = U.lerp(x0, p.x, q); }); yield* KA.tween(20, q => { k.y = U.lerp(y0, p.y - 4, q); k.alfa = 1 - U.clamp01(q * 1.8 - 0.8); }); yield* fecha(18); if (typeof p.para === 'function') p.para(); else entra(p.para); });
  }

  /* ---------------------------------------------------------
     6. ENTRAR NUMA SALA
     --------------------------------------------------------- */
  function montaSala(n) {
    const s = SALAS[n], p = s.planta; R = { n, s, w: p.w * 16, h: p.h * 16, gw: p.w, gh: p.h, gr: F.grade(p), bg: A('sala:' + s.id), movs: [], sol: [], vis: [], guardas: [], usos: [], vales: [], itens: [], portas: [], vapor: [], t: 0, gelo: false, luz: 1, nav: null };
    for (const m of p.movs || []) poe(m[0], m[1], m[2], m[3]); s.monta(); for (const v of s.vales || []) vale(v[0], v[1]); malha();
  }
  function entra(n, o = {}) {
    if (n >= SALAS.length) { fimDaFase(); return; } S.modo = 'sala'; S.n = n; S.baloes = []; S.uso = null; S.pl = null; S.trof = null; S.alT = 0; fx.clear(); novoKinhu(0, 0); montaSala(n); const p = R.portas[0]; k.x = p.x; k.y = p.y + 2; k.inv = 60; k.alfa = 0; if (R.ponto) R.ponto.ok = S.cpN === n; miraCam(true); S.iris = 0; KA.audio.play('fase4');
    S.rot = KA.co(function* () { k.an = 'sneak'; k.anT = 999; p.q = 3; yield* KA.tween(20, q => { S.iris = q; }, 'outQuad'); S.iris = null; if (!o.volta) ui.banner(R.s.nome, { kind: 'slide', sub: R.s.sub, h: 20, t: 96, y: 92 }); yield* KA.tween(26, q => { k.y = p.y + 2 + q * 18; k.alfa = Math.min(1, q * 3); }, 'lin'); k.anT = 0; k.an = 'para'; sfx('door', { rate: 1.2, vol: 0.5 }); yield* KA.tween(10, q => { p.q = 3 - q * 3; }); if (R.s.chega) R.s.chega(o); if (G.log) G.log('entrou: ' + R.s.nome + (o.volta ? ' (de novo)' : '')); });
  }
  function miraCam(ja) { const ax = k.x - W / 2 + (S.olhaX || 0), ay = k.y - 126, x = U.clamp(ax, 0, R.w - W), y = U.clamp(ay, 0, R.h - H); if (ja) { cam.x = x; cam.y = y; } else { cam.x += (x - cam.x) * 0.12; cam.y += (y - cam.y) * 0.12; } }

  /* ---------------------------------------------------------
     7. DESENHO
     --------------------------------------------------------- */
  // tabela polar: ângulo (0..1023) e distância de cada pixel em volta do guarda. deixa o cone barato e exato
  const LR = 136, LA = new Uint16Array(4 * LR * LR), LD = new Uint8Array(4 * LR * LR), RD = new Float32Array(1040);
  for (let y = 0; y < 2 * LR; y++) for (let x = 0; x < 2 * LR; x++) { const a = Math.atan2(y - LR + 0.5, x - LR + 0.5); LA[y * 2 * LR + x] = U.mod(Math.floor((a / TAU) * 1024), 1024); LD[y * 2 * LR + x] = Math.min(255, Math.round(hyp(y - LR + 0.5, x - LR + 0.5))); }
  // luz da visão: some com a distância, tem ondas andando para fora e para certinho na parede
  function cone(g, x, y, ang, ab, alc, cor, forca, o = {}) {
    alc = Math.min(alc, LR - 4); const sx = Math.round(x - cam.x), sy = Math.round(y - cam.y); if (sx < -alc || sy < -alc || sx > W + alc || sy > H + alc) return;
    const n = Math.min(1022, Math.max(8, Math.round((ab / PI) * 1024))), a0 = U.mod(Math.round(((ang - ab) / TAU) * 1024), 1024), L = porPerto(x, y, alc), fb = g.fb, c = C.of(cor), c2 = C.mix(cor, '#ffffff', 0.55), mix = g.mixPx, B = D.B4, fase = (T * 0.55) % 24; let al = 0;
    for (let i = 0; i <= n; i += 2) { const v = raio(x, y, ((a0 + i) / 1024) * TAU, alc, L); RD[i] = RD[i + 1] = v; if (v > al) al = v; } al = Math.ceil(al);
    let mx = 0, Mx = 0, my = 0, My = 0; for (let i = 0; i <= n; i += 4) { const q = ((a0 + i) / 1024) * TAU, d = RD[i], p = Math.cos(q) * d, s = Math.sin(q) * d; if (p < mx) mx = p; if (p > Mx) Mx = p; if (s < my) my = s; if (s > My) My = s; }
    const y0 = Math.max(0, Math.floor(sy + my) - 1), y1 = Math.min(H - 1, Math.ceil(sy + My) + 1), x0 = Math.max(0, Math.floor(sx + mx) - 1), x1 = Math.min(W - 1, Math.ceil(sx + Mx) + 1);
    for (let Y = y0; Y <= y1; Y++) { let q = (Y - sy + LR) * 2 * LR + (x0 - sx + LR), di = Y * W + x0; for (let X = x0; X <= x1; X++, q++, di++) {
      const r = (LA[q] - a0) & 1023; if (r > n) continue; const d = LD[q], v = RD[r]; if (d > v) continue; const t = d / alc; let p = forca * (1 - t * 0.62);
      if (t > 0.72 && (t - 0.72) * 44 > B[(Y & 3) * 4 + (X & 3)] + 4) p *= 0.4; if (((d - fase + 240) % 24) < 2) p += 0.1; let z = c;
      if (d > 7 && (r < 2 + 30 / d || r > n - 2 - 30 / d)) { p = forca * 1.5 * (1 - t * 0.5); z = c2; } else if (d >= alc - 2 || (v < alc - 1 && d > v - 1.5)) { p = forca * 1.2; z = c2; }
      fb[di] = mix(fb[di], z, p > 0.9 ? 230 : (p * 256) | 0);
    } }
  }
  const corCone = e => (CACA[e.est] ? '#ff4a30' : e.est === 'olha' || e.est === 'investiga' || e.est === 'procura' ? '#ff9a20' : e.sus > 0.02 ? C.mix('#ffd428', '#ff9a20', e.sus * 3) : '#ffd428');
  const LST = []; let ln = 0; // lista de desenho, reaproveitada a cada quadro
  const bota = (z, b, x, y, flip, o) => { let q = LST[ln]; if (!q) q = LST[ln] = {}; ln++; q.z = z; q.b = b; q.x = x; q.y = y; q.flip = flip; q.o = o || null; };
  const botaF = (z, fn) => { bota(z, null, 0, 0); LST[ln - 1].fn = fn; };
  function spriteKinhu() { const t = T; if (k.caixa) { const f = k.mv > 0.2 ? 1 + ((t >> 3) & 3) : k.parado > 50 && (t >> 5) % 4 === 0 ? 5 : 0; F.vira = false; return A('caixaK')[f]; } const at = k.disf > 0 && F.at.disf ? F.at.disf : F.at.kinhu, so = k.an === 'hurt' || k.an === 'tonto' || k.an === 'levanta' || k.an === 'medo'; return F.pose(so ? F.at.kinhu : at, k.an, t, so ? PI / 2 : k.ang); }
  function desenhaSala(g) {
    const cx = Math.round(cam.x), cy = Math.round(cam.y); g.layer(R.bg, cx, -cy, {}); if (R.s.piso) R.s.piso(g, cx, cy);
    for (const p of R.portas) if (p.arte) g.spr(A(p.arte)[Math.round(p.q)], p.x - cx, p.y - cy);
    // sombras e cones, no chão
    for (const e of R.guardas) if (e.at && !e.sumido) F.sombra(g, e.x - cx, e.y - cy, 9, 4); if (!k.esc && k.alfa > 0.5) F.sombra(g, k.x - cx, k.y - cy, k.caixa ? 13 : 8, 4);
    for (const e of R.guardas) if (e.est !== 'tonto' && !e.cego) cone(g, e.x, e.y, e.ang, e.ab, alcance(e), e.camera ? (e.sus > 0.3 ? '#ff3a20' : '#ff6a50') : corCone(e), (R.luz < 0.5 ? 0.3 : 0.42) + (CACA[e.est] ? 0.08 : 0));
    // tudo que fica de pé, ordenado pela base
    ln = 0; for (const m of R.movs) { const X = m.x - cx, Y = m.y - cy; if (X > W + 60 || X + m.w < -60 || Y < -10 || Y - m.d - 70 > H) continue; let dx = 0; if (m.treme > 0) { m.treme--; dx = m.treme & 2 ? 1 : -1; } bota(m.y, m.b, X + m.ax + dx, Y + m.ay, false, m.o); }
    for (const v of R.vales) { let y = v.y - 7 + Math.sin((T + v.f) * 0.08) * 1.5, x = v.x; if (v.pulo && v.t < 26) { const q = v.t / 26; x = U.lerp(v.x0, v.x, q); y = U.lerp(v.y0, v.y - 7, q) - Math.sin(q * PI) * 26; } bota(v.y, KA.item.get('vale', T + v.f), x - cx, y - cy); }
    for (const i of R.itens) { const b = i.b ? i.b(T) : i.tipo === 'cox' ? KA.item.get('coxinha') : KA.item.get(i.tipo, T), y = i.y - (i.z || 0) - 8 + Math.sin(T * 0.07) * 1.6; if (i.brilho !== 0) botaF(i.y + 0.5, () => { g.disc(i.x - cx, y - cy - 1, 13 + Math.sin(T * 0.1) * 1.5, '#ffe890', { blend: 'add', alpha: 0.3 }); }); bota(i.y + 0.6, b, i.x - cx, y - cy, false, i.tipo === 'figurinha' && G.hasSticker(i.n) ? { alpha: 0.5 } : i.o); if ((T + (i.x | 0)) % 34 === 0) fx.spark(i.x + rng.range(-9, 9), y + rng.range(-9, 6), { size: 5 }); }
    if (R.ponto) bota(R.ponto.y, KA.item.get(R.ponto.ok ? 'pontoOk' : 'ponto', T), R.ponto.x - cx, R.ponto.y - cy);
    for (const e of R.guardas) { if (!e.at || e.sumido) continue; const b = e.an === 'golpe' ? F.poseT(e.at, 'golpe', e.gt || 0, e.ang) : F.pose(e.at, e.an, T + e.falaT * 0 + (e.x0 || 0), e.an === 'susto' || e.an === 'tonto' || (e.an === 'ri' && e.neide) ? PI / 2 : e.ang), y = e.y - cy - (e.est === 'alerta' ? Math.max(0, Math.sin(Math.min(1, e.t / 12) * PI)) * 10 : 0); bota(e.y, b, e.x - cx, y, F.vira); }
    if (!k.esc && k.vis && k.alfa > 0.02) { const b = spriteKinhu(), f = F.vira, bl = k.inv > 0 && !S.rot && (T >> 2) & 1; if (!bl) bota(k.y + 0.1, b, k.x - cx, k.y - cy - k.z, f, k.alfa < 1 ? { alpha: k.alfa } : null); }
    if (k.esc) { const u = k.esc; if (!u.alt) bota(u.m.y + 0.2, A('olhos')[(T >> 5) % 5 === 0 ? 2 : (T >> 6) & 1], u.m.x + u.ox - cx, u.m.y + u.oy - cy); }
    if (R.s.lista) R.s.lista(g, cx, cy);
    const V = LST.slice(0, ln).sort((a, b) => a.z - b.z); for (const q of V) { if (q.fn) { q.fn(); q.fn = null; continue; } if (q.o) g.sprEx(q.b, q.x, q.y, Object.assign({ flip: q.flip }, q.o)); else g.spr(q.b, q.x, q.y, q.flip); }
    // Kinhu tapado por móvel: contorno fantasma por cima
    if (!k.esc && k.alfa >= 1 && !S.rot && R.movs.some(m => m.y > k.y && m.x < k.x + 8 && m.x + m.w > k.x - 8 && m.y - m.d - (m.b.h - m.d) + 6 < k.y - 8 && m.y - m.b.h < k.y - 14)) { const b = spriteKinhu(); g.sprEx(b, k.x - cx, k.y - cy, { flip: F.vira, alpha: 0.42 }); }
    if (S.estrelas > 0) { S.estrelas--; for (let i = 0; i < 4; i++) { const a = T * 0.13 + i * PI / 2; g.spr(A('estrela'), k.x - cx + Math.cos(a) * 13, k.y - cy - 38 - k.z + Math.sin(a) * 4); } }
    for (const e of R.guardas) if (e.est === 'tonto') for (let i = 0; i < 3; i++) { const a = T * 0.13 + i * TAU / 3; g.spr(A('estrela'), e.x - cx + Math.cos(a) * 12, e.y - cy - 42 + Math.sin(a) * 4); }
    fx.draw(g, cx, cy); if (R.s.topo) R.s.topo(g, cx, cy); if (S.trof) { const q = S.trof; q.t++; const s = E.outBack(Math.min(1, q.t / 12)); g.sprEx(q.b, k.x - cx, k.y - cy - 46 - Math.sin(q.t * 0.1) * 2, { s: s * 1.1 }); if (q.t > 44) S.trof = null; }
    marcas(g, cx, cy); for (const b of S.baloes) desenhaBalao(g, b, cx, cy); if (S.uso && !S.rot) rotuloUso(g, S.uso, cx, cy);
  }
  // "?" que enche conforme ele desconfia, "!" quando vê
  function marcas(g, cx, cy) {
    for (const e of R.guardas) {
      if (e.est === 'tonto' || e.sumido) continue; const x = e.x - cx, y = e.y - cy - (e.alto || 50); if (x < -10 || x > W + 10) { if (e.sus > 0.1 || CACA[e.est]) { const X = x < 0 ? 9 : W - 9, Y = U.clamp(y + 26, 46, H - 14); g.disc(X, Y, 8, PAL.out); g.disc(X, Y, 7, CACA[e.est] ? '#e23040' : '#ff9a20'); g.text(CACA[e.est] ? '!' : '?', X, Y - 3, '#ffffff', { align: 'center' }); } continue; }
      if (CACA[e.est]) { const s = e.est === 'alerta' ? 1 + Math.max(0, 1 - e.t / 9) * 2.4 : 1 + Math.sin(T * 0.3) * 0.08; g.sprEx(sinal('!'), x, y, { s }); } else if (e.sus > 0.03 || e.est === 'olha' || e.est === 'investiga' || e.est === 'procura') { const b = sinal('?'), h = Math.round(b.h * (1 - U.clamp01(e.sus))); g.spr(sinal('0'), x, y); g.clip(0, Math.max(0, Math.round(y) - b.oy + h), W, H); g.spr(b, x, y); g.clip(); }
    }
  }
  const SN = {}; const sinal = c => SN[c] || (SN[c] = (() => { const b = new KA.Bmp(15, 17, 7, 14), r = c === '!' ? ['#8a1020', '#e23040', '#ff8a60'] : c === '0' ? ['#3a3448', '#5c5674', '#8a84a8'] : ['#a85008', '#ff9a20', '#ffe070']; b.roundRect(1, 0, 13, 13, 5, (x, y) => (y < 4 ? r[2] : r[1])); b.poly([[5, 12], [10, 12], [7.5, 16]], r[1]); b.text(c === '0' ? '?' : c, c === '!' ? 7 : 5, 3, '#ffffff'); if (c === '!') { b.text(c, 6, 3, '#ffffff'); } return b.outline(PAL.out); })());
  function desenhaBalao(g, b, cx, cy) { const k2 = b.t < 8 ? E.outBack(b.t / 8) : b.dur - b.t < 6 ? (b.dur - b.t) / 6 : 1, w = Math.max(...b.L.map(s => KA.font.width(s))) + 12, h = b.L.length * 10 + 7, X = b.e.x - cx, x = U.clamp(Math.round(X - w / 2), 3, W - w - 3), y = Math.max(40, Math.round(b.e.y - cy - (b.e.alto || (b.e === k ? 42 : 52)) - 14 - h)); if (X < -40 || X > W + 40) return; const hh = Math.max(4, Math.round(h * k2)); g.rect(x + 1, y + h - hh, w - 2, hh, PAL.out); g.rect(x, y + h - hh + 1, w, hh - 2, PAL.out); g.rect(x + 1, y + h - hh + 1, w - 2, hh - 2, '#fffaf0'); const tx = U.clamp(X, x + 7, x + w - 7); g.poly([[tx - 4, y + h - 1], [tx + 4, y + h - 1], [tx, y + h + 6]], PAL.out); g.poly([[tx - 3, y + h - 2], [tx + 3, y + h - 2], [tx, y + h + 4]], '#fffaf0'); if (k2 >= 0.95) b.L.forEach((s, i) => g.text(s, x + 6, y + 5 + i * 10, '#3a2030', { shadow: null })); }
  function rotuloUso(g, u, cx, cy) { if (S.trof) return; const L = I.label('a'), t = k.esc ? 'SAIR' : u.rot, tw = KA.font.width(t), w = tw + KA.font.width(L) + 18, x = U.clamp(Math.round((u.lx === undefined ? u.x : u.lx) - cx - w / 2), 4, W - w - 4), y = U.clamp(Math.round((u.ly === undefined ? u.y - 30 : u.ly) - cy + Math.sin(T * 0.1) * 1.5), 40, H - 20); g.rect(x, y, w, 15, '#1a1024', 0.78); ui.key(g, L, x + 2, y + 1, (T >> 4) & 1); g.text(t, x + KA.font.width(L) + 13, y + 4, '#ffffff'); }
  function desenhaDica(g) { const d = S.dica; if (!d || ui.busy) return; const q = d.t < 12 ? E.outBack(d.t / 12) : 1; let w = KA.font.width(d.txt.replace(/\*/g, '')) + 14; const bs = d.botoes.map(b => (b.length === 1 && 'abc'.includes(b) ? I.label(b) : b)); for (const b of bs) w += KA.font.width(b) + 12; const x = Math.round((W - w) / 2), y = Math.round(H - 24 * q - (ui.toasts.length ? 20 * ui.toasts.length : 0)); ui.box(g, x, y, w, 21, 'escuro'); let X = x + 7; for (const b of bs) { ui.key(g, b, X, y + 4, (d.t >> 4) & 1); X += KA.font.width(b) + 12; } g.text(d.txt, X + 1, y + 7, '#ffffff'); }
  // HUD: padrão + lista de compras + olhinho (o quanto estão te vendo)
  function hud(g) {
    const bar = S.modo === 'sala' && R.gelo ? { label: 'FRIO', v: k.frio, max: 1, c: k.frio > 0.72 ? ((T >> 3) & 1 ? '#ffffff' : '#ff6a50') : '#6ac8ff' } : S.modo === 'sala' && k.disf > 0 ? { label: 'DISFARCE', v: k.disf, max: G.by(1900, 1400, 1000), c: k.disf < 240 && (T >> 3) & 1 ? '#ffffff' : '#ffbf30' } : S.modo === 'fuga' && S.f ? { label: 'SAÍDA', v: S.f.p, max: S.f.L, c: '#48c058' } : null;
    ui.hud(g, { bar }); const x = 219; g.rect(x - 1, 3, 84, 17, PAL.out); g.rect(x, 4, 82, 15, '#fff6de'); g.rect(x, 4, 82, 1, '#ffffff'); g.rect(x + 47, 6, 1, 11, '#d8c098'); g.rect(x + 66, 6, 1, 11, '#d8c098');
    const mini = (b, X, ok) => { if (ok) g.spr(b, X, 11); else g.sprEx(b, X, 11, { mono: '#d8c4a0' }); }, cm = MI.cox || (MI.cox = KA.item.get('coxinha').scale(0.66).trim().center()), pm = MI.pud || (MI.pud = A('pudim').scale(0.55).trim().center()), tm = MI.ter || (MI.ter = A('termicaI').clone().center()); for (let i = 0; i < 3; i++) mini(cm, x + 9 + i * 15, conta() > i); mini(pm, x + 57, S.pudim); mini(tm, x + 74, S.termo);
    const ol = S.modo !== 'sala' ? 0 : k.esc ? 0 : S.alT > 0 ? 3 : R.guardas.some(e => e.sus > 0.05) ? 2 : 1, X = 138, Y = 11; if (S.modo === 'sala') { g.oval(X, Y, 11, 7, PAL.out); if (ol === 0) { g.oval(X, Y, 10, 6, '#5c5674'); g.line(X - 7, Y + 1, X + 7, Y + 1, '#c8c4e0'); } else { g.oval(X, Y, 10, ol === 1 ? 4 : 6, ol === 3 ? '#ffd0c0' : '#ffffff'); g.disc(X, Y, ol === 1 ? 3 : 4, ol === 3 ? '#e23040' : ol === 2 ? '#ff9a20' : '#3464bc'); g.disc(X, Y, 1.6, PAL.out); } }
  }
  const MI = {};

  /* ---------------------------------------------------------
     8. ROBÔ DE TESTE: planeja no espaço e no tempo, usando a linha
        do tempo das rondas, e anda como uma pessoa cuidadosa
     --------------------------------------------------------- */
  const VB = 7.1; // ticks por bloco de 8 px (um pouco mais lento que o Kinhu, para sobrar folga)
  function planeja(gx, gy, o = {}) {
    const dg = campo(gx, gy), nw = R.nw, nv = malha(), N = nv.length, HZ = 150, c0 = celLivre(k.x, k.y); if (c0 < 0 || dg[c0] > 1e8) return null; const vb = (o.vb || VB) / 8;
    const memo = new Uint8Array(N * HZ), ps = R.guardas.map(() => []), gs = R.guardas.filter(e => !e.cego && e.est !== 'tonto'), mA = o.folga === undefined ? 0.16 : o.folga, mD = o.folga === 0 ? 2 : 10;
    const vis = gs.map(e => porPerto(e.x, e.y, 400));
    const perigo = (c, b) => { if (b >= HZ) b = HZ - 1; const i = b * N + c; if (memo[i]) return memo[i] === 2; const x = cX(c), y = cY(c); let r = 1; for (let q = 0; q < gs.length && r === 1; q++) { const e = gs[q], ron = e.est === 'ronda'; let p = ps[q][b]; if (!p) p = ps[q][b] = ron ? pose(e, e.pt + b * 8, {}) : e.est === 'volta' && b > 25 ? pose(e, e.pt + b * 8 - 200 > e.pt ? e.pt + b * 8 - 200 : e.pt, {}) : { x: e.x, y: e.y, a: e.ang, solto: b < 40 }; const dx = x - p.x, dy = y - p.y, d = hyp(dx, dy); if (p.solto ? d < 90 : d < 17) { if (d < 17 || linhaLivre(p.x, p.y, x, y)) r = 2; continue; } if (d > alcance(e) + mD || Math.abs(U.angDiff(p.a, Math.atan2(dy, dx))) > e.ab + mA) continue; if (raio(p.x, p.y, Math.atan2(dy, dx), d, R.vis) >= d - 3) r = 2; } if (r === 1 && R.s.perigo && R.s.perigo(x, y, b * 8)) r = 2; memo[i] = r; return r === 2; };
    const ok = new Uint8Array(N * HZ), h = new Fila(), nos = [[c0, 0, -1]]; h.poe(dg[c0] * vb, 0); let lim = o.lim || 90000, fim = -1;
    while (h.n && lim-- > 0) { const q = h.tira(), [c, t] = nos[q], b = t >> 3; if (b >= HZ) continue; if (ok[b * N + c]) continue; ok[b * N + c] = 1; if (dg[c] < (o.r || 7)) { fim = q; break; } const add = (c2, dt) => { const t2 = t + dt, b2 = t2 >> 3; if (b2 >= HZ || ok[b2 * N + c2]) return; const pr = perigo(c2, b2) || perigo(c2, Math.min(HZ - 1, b2 + 1)); if (pr && !o.risco && !(b < 2 && perigo(c, b))) return; nos.push([c2, t2, q]); h.poe(t2 + dg[c2] * vb + (pr ? 70 : 0), nos.length - 1); }; add(c, 8); for (const [i, j, w] of VZ) { const c2 = c + j * nw + i; if (!nv[c2] || (i && j && (!nv[c + i] || !nv[c + j * nw]))) continue; add(c2, w * vb); } }
    if (fim < 0) return null; const L = []; for (let q = fim; q >= 0; q = nos[q][2]) L.push([cX(nos[q][0]), cY(nos[q][0]), nos[q][1]]); L.reverse(); L[0][0] = k.x; L[0][1] = k.y; return { L, t0: T, gx, gy, i: 0 };
  }
  const vai = (x, y, f = 1.5) => { const dx = x - k.x, dy = y - k.y, v = {}; if (dx > f) v.right = true; else if (dx < -f) v.left = true; if (dy > f) v.down = true; else if (dy < -f) v.up = true; return v; };
  function foge() { // alguém viu: corre para onde não há linha de visão
    const P = S.pf; if (P && T - P.t < 26 && hyp(P.x - k.x, P.y - k.y) > 8) return Object.assign(segueCampo(P.d), { b: true }); const da = campo(k.x, k.y), gs = R.guardas.filter(e => CACA[e.est] || e.est === 'procura' || e.est === 'olha'); let m = -1, ms = 1e9;
    for (let c = 0; c < da.length; c += 1) { if (da[c] > 260 || da[c] < 16) continue; const x = cX(c), y = cY(c); let s = da[c] * 0.6; for (const e of gs) { const d = hyp(e.x - x, e.y - y); s -= Math.min(d, 160) * 0.9; if (d < 170 && linhaLivre(e.x, e.y, x, y)) s += 130; } if (s < ms) { ms = s; m = c; } } if (m < 0) return { b: true }; S.pf = { x: cX(m), y: cY(m), t: T, d: campo(cX(m), cY(m)) }; return Object.assign(segueCampo(S.pf.d), { b: true });
  }
  function segueCampo(d) { const c = celLivre(k.x, k.y); let m = c, md = d[c]; for (const [i, j] of VZ) { const q = c + j * R.nw + i; if (R.nav[q] && d[q] < md && !(i && j && (!R.nav[c + i] || !R.nav[c + j * R.nw]))) { md = d[q]; m = q; } } return vai(cX(m), cY(m), 1); }
  function botAnda(al) {
    if (!al) return {}; const d = hyp(al.x - k.x, al.y - k.y), caca = R.guardas.some(e => CACA[e.est]); if (k.esc) return caca || R.guardas.some(e => e.est !== 'ronda' && hyp(e.x - k.x, e.y - k.y) < 120) ? {} : { a: T % 9 === 0 };
    if (caca && !al.firme) { S.pl = null; return foge(); } if (d < (al.r || 5)) { S.pl = null; if (al.a) return S.uso && T % 9 === 0 ? { a: true } : {}; return al.v || {}; }
    let p = S.pl; if (p) { const t = T - p.t0; while (p.i < p.L.length - 1 && p.L[p.i + 1][2] <= t) p.i++; const a = p.L[p.i], z = p.L[Math.min(p.L.length - 1, p.i + 1)], q = z[2] > a[2] ? U.clamp01((t + 2 - a[2]) / (z[2] - a[2])) : 1, x = U.lerp(a[0], z[0], q), y = U.lerp(a[1], z[1], q); if (hyp(x - k.x, y - k.y) > 15 || p.gx !== al.x || p.gy !== al.y || (p.i >= p.L.length - 1 && t > a[2] + 6)) p = S.pl = null; else return vai(x, y); }
    if (d < 12) return vai(al.x, al.y, 1); if (T < S.plE) return R.guardas.some(e => e.est === 'olha' && ve(e, k.x, k.y)) ? foge() : {}; S.pl = planeja(al.x, al.y) || planeja(al.x, al.y, { folga: 0 }); if (!S.pl) { S.plE = T + 24; if (++S.plF > 12) { S.pl = planeja(al.x, al.y, { risco: 1, folga: 0 }); S.plF = 0; } } else S.plF = 0; return {};
  }

  /* ---------------------------------------------------------
     9. ABERTURA: a planta da empresa em Mode 7
     --------------------------------------------------------- */
  let TEX = null;
  function tickIntro() { const t = ++S.it; if (t === 4) sfx('radio'); if (t === 30) ui.banner('OPERAÇÃO COXINHA', { kind: 'zoom', h: 30, t: 130, y: 74, sub: '12:07 - NÍVEL DE FOME: CRÍTICO' }); if (t === 330) sfx('whoosh'); if ((I.pressed('a') || I.pressed('start') || I.pressed('b')) && t > 20 && t < 330) { S.it = 330; ui.banners.length = 0; } if (S.it >= 376) { S.it = 376; entra(0); if (S.rot) S.iris = 0; } }
  function desenhaIntro(g) {
    const t = S.it, a = U.clamp01(t / 330), z = U.clamp01((t - 330) / 46), q = U.smooth(a), ang = -2.4 + q * 3.0, r = U.lerp(150, 60, q) * (1 - z * 0.9), px = U.lerp(256, 352, q), py = U.lerp(262, 232, q), al = U.lerp(170, 74, q) * (1 - z * 0.82);
    const c = g.cam7({ x: px - Math.sin(ang) * r, y: py + Math.cos(ang) * r, z: al, ang, hor: U.lerp(-10, 34, q) - z * 60, f: 200 }); g.clear('#04102c'); g.mode7(TEX, c, { wrap: false, out: '#04102c', fog: { c: '#04102c', near: 260, far: 620, max: 0.95 } });
    const L = [[412, 318, 0, KA.item.get('coxinha'), 1.6], [412, 452, 0, A('pudim'), 1.2], [448, 372, 0, A('termica'), 1], [226, 128, 0, KA.item.get('vida', t), 1.2]].map(s => [c.project(s[0], s[1], 12 + Math.sin(t * 0.07 + s[0]) * 3), s]).filter(s => s[0] && s[0].s < 8).sort((u, v) => v[0].d - u[0].d); for (const [p, s] of L) { const e = c.project(s[0], s[1], 0); if (e) g.oval(e.x, e.y, 8 * p.s, 3 * p.s, '#020814', { alpha: 0.5 }); g.sprEx(s[3], p.x, p.y, { s: Math.min(5, p.s * s[4] * 0.9), rot: Math.sin(t * 0.05 + s[1]) * 0.12 }); }
    const F2 = ['ALVO: 3 COXINHAS, 1 PUDIM VIP, 1 GARRAFA TÉRMICA', 'REGRA 1: NÃO CORRER.  REGRA 2: NÃO RONCAR A BARRIGA.', 'SE FOR PEGO, A EMPRESA NEGARÁ O SEU VALE-REFEIÇÃO.']; const i = Math.min(2, Math.floor(Math.max(0, t - 60) / 90)); if (t > 60 && t < 336) { ui.box(g, 24, 180, W - 48, 25, 'verde'); g.text(F2[i], 34, 188, '#a0ffb0', { max: (t - 60 - i * 90) * 1.3, shadow: null }); } if (t < 20) g.fade(1 - t / 20); if (z > 0) g.fade(U.clamp01(z * 1.6 - 0.6)); if (t > 40 && t < 330) g.text(I.label('a') + ' PULA', W - 8, 8, '#8ab0f0', { align: 'right' });
  }

  /* ---------------------------------------------------------
     10. SALAS
     --------------------------------------------------------- */
  // sombra de contato dos móveis, pintada no piso
  function sombraMovel(b, n, x, y) { const mv = F.MV[n]; if (!mv || mv.oco) return; const esc = (X, Y, q) => { const c = b.get(X, Y); if (c && D.on(X, Y, q)) b.px[Y * b.w + X] = C.mix(c, '#1a0c28', 0.42); }; if (CEN.has(n)) { const cx = x + mv.w / 2 + 2, cy = y - mv.d / 2 + 2, rx = mv.w * 0.62 + 2, ry = mv.d * 0.55 + 1; for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) { const d = (i * i) / (rx * rx) + (j * j) / (ry * ry); if (d < 1) esc(Math.round(cx + i), Math.round(cy + j), 1.25 - d); } return; } const l = mv.alto ? 9 : 5; for (let j = y - mv.d + 3; j < y + 3; j++) for (let i = x + 1; i < x + mv.w + l; i++) if (j >= y || i >= x + mv.w) esc(i, j, j >= y ? 0.95 - (j - y) * 0.2 : 1 - (i - x - mv.w) / (l + 2)); }
  const sala = (id, nome, sub, planta, o) => { KA.art.def('f4:sala:' + id, () => { const b = F.constroi(planta); for (const m of planta.movs || []) sombraMovel(b, m[0], m[1], m[2]); return b; }); SALAS.push(Object.assign({ id, nome, sub, planta }, o)); };

  /* ---------- sala 0: corredor do refeitório (aprende cone, esconderijo e assobio) ---------- */
  sala('corredor', 'CORREDOR DO REFEITÓRIO', 'só para quem bateu a META', {
    w: 64, h: 17, tema: 'corredor', vazio: [[1, 5, 62, 10]], muro: [[15, 5, 1, 5], [32, 10, 1, 5], [48, 5, 1, 5]],
    dec: [['avisos', 92, 38], ['regra', 150, 44], ['janela', 268, 36], ['cardapio', 336, 33], ['janela', 420, 36], ['extintor', 492, 46], ['janela', 590, 36], ['meta', 652, 38], ['janela', 706, 36], ['toalhas', 796, 42], ['relogio', 906, 38], ['refeitorio', 928, 14]],
    sol: [[276, 84, 44, 74], [428, 84, 44, 60], [598, 84, 44, 40], [714, 84, 44, 74]],
    movs: [['vasoB', 20, 94], ['bebedouro', 78, 93], ['banco', 158, 92], ['lixeira', 206, 93], ['mesaA', 72, 206], ['cadF', 88, 178], ['mesaB', 150, 206], ['cadF', 166, 178], ['vasoA', 222, 238], ['selfA', 304, 164], ['selfB', 424, 164], ['mesaA', 290, 228], ['cadL', 342, 222], ['mesaB', 446, 228], ['vasoA', 262, 94],
      ['armario', 548, 91], ['mesaB', 604, 154], ['mesaA', 652, 154], ['vasoB', 586, 153], ['vasoB', 702, 153], ['carrinho', 536, 236], ['lixeira', 748, 93], ['selfB', 820, 178], ['estufa', 832, 95], ['vasoA', 930, 94], ['mesaB', 940, 232], ['cadF', 956, 204], ['placaPiso', 800, 226]],
  }, {
    vales: [[104, 130], [124, 130], [144, 130], [196, 170], [216, 190], [236, 204], [280, 120], [304, 104], [328, 104], [352, 104], [456, 104], [480, 104], [360, 200], [380, 214], [420, 214], [494, 200], [556, 120], [640, 104], [660, 104], [740, 120], [740, 200], [720, 206], [800, 200], [920, 200], [920, 180], [992, 140]],
    monta() {
      porta(48, 80, 'porta:corredor'); porta(968, 80, 'porta:corredor', { para: 1, pode: () => (S.cox & 1 ? null : 'Sem a COXINHA eu não saio daqui!') }); R.ponto = { x: 112, y: 100 };
      const M = n => R.movs.filter(m => m.nome === n); M('mesaA').forEach(m => refugio(m)); M('mesaB').forEach(m => refugio(m)); refugio(M('armario')[0], { alt: 'm:armario1', y: 100, r: 20, ly: 34 }); refugio(M('carrinho')[0], { alt: 'm:carrinho1' });
      vasculha(M('vasoB')[0], 42, 100, 5, 'Achei! A verba do cafezinho.'); vasculha(M('lixeira')[0], 212, 104, 2, 'Um relatório de 2014. E vales!'); vasculha(M('lixeira')[1], 754, 104, 0, 'Pão de queijo no lixo? Que desperdício!', { item: 'pao' });
      guarda({ tipo: 'arlindo', x: 404, y: 176, a: 180, cmds: [['olha', 180, 120], ['olha', 90, 60], ['olha', 0, 130], ['olha', -90, 76]], papo: ['Ninguém passa. Só com META.', 'Hoje o feijão tá um espetáculo.', 'Eu bati a meta em 2009.'] });
      guarda({ tipo: 'juca', x: 572, y: 108, a: 0, cmds: [['ir', 736, 108], ['olha', 90, 40], ['ir', 736, 188], ['olha', 180, 30], ['ir', 572, 188], ['olha', -90, 40], ['ir', 572, 108], ['olha', 0, 30]] });
      guarda({ tipo: 'dita', x: 858, y: 112, a: 90, cmds: [['olha', 90, 110], ['olha', 150, 70], ['olha', 90, 40], ['olha', 38, 80], ['olha', -90, 170, 'come']], papo: ['Só mais uma... controle de qualidade.', 'Essa aqui tava torta. Nhac.'] });
      coxinha(0, 890, 95, { z: 16, ux: 904, uy: 102, r: 17 });
    },
    chega(o) { if (!o.volta) { ui.say([['bia', 'malandro', 'Kinhu, tá na escuta? Entrou pela porta dos *fundos*. Ninguém te viu.'], ['kinhu', 'malandro', 'Eu nem respiro. Só minha barriga que ronca.'], ['bia', 'normal', 'Na lista: *3 coxinhas*, o *pudim VIP* e uma *garrafa térmica*. Vai na ponta do pé!']], { id: 'f4-ini' }); dica('andar', ['◄▲▼►'], 'anda na *ponta do pé* (sem barulho)', () => k.x > 180); } },
    tick() {
      if (k.x > 236 && k.x < 300) { ui.radio('bia', 'A *luz amarela* é o que ele enxerga. Espera ele *virar* e passa por cima do balcão!', { id: 'f4-cone' }); }
      if (k.x > 300 && k.x < 500) dica('esc', ['a'], 'perto de mesa ou armário: *esconde*', () => k.esc || k.x > 520, 500); if (k.x > 522 && k.x < 600) { ui.radio('bia', 'Esse faz ronda. Assobia que ele vai *ver o que é*... e você passa pelo outro lado!', { id: 'f4-ass' }); dica('assobio', ['c'], '*assobia* e atrai o cozinheiro', () => k.assobT > 0 || k.x > 780, 700); }
      if (k.x > 790) { ui.radio('bia', 'A estufa! Quando ela virar para *beliscar*, chega de lado e *pega a coxinha*.', { id: 'f4-est' }); dica('correr', ['b'], 'corre, mas faz *barulho* (o anel laranja)', () => k.corre || S.cox & 1, 500); }
    },
    alvo: () => (!(S.cox & 1) ? { x: 906, y: 103, r: 5, a: true } : { x: 968, y: 88, r: 6, v: { up: true } }),
  });

  /* ---------------------------------------------------------
     11. FIM (provisório até a fuga existir)
     --------------------------------------------------------- */
  function fimDaFase() { S.modo = 'fim'; G.clearing = true; ui.say([['neide', 'feliz', 'Era só *pedir*, menino!']], { done: () => G.phaseClear() }); }

  /* ---------------------------------------------------------
     12. A CENA
     --------------------------------------------------------- */
  KA.scene('fase4', {
    pausable: true,
    preload() { return [...KA.heroTasks ? [] : [], ...KA.item.preload(), ...F.gente(), ...KA.art.preload([...KA.art.defs.keys()].filter(n => n.startsWith('f4:'))), () => { TEX = KA.gfx.tex(A('planta')); }]; },
    init(o) {
      T = 0; rng = U.rng(4007); if (!o.retry) pegos.clear(); const cp = o.cp || {}; if (!TEX) TEX = KA.gfx.tex(A('planta')); for (const n in loops) desliga(n);
      S = { modo: 'intro', n: -1, cox: cp.cox || 0, pudim: !!cp.pudim, termo: false, rot: null, iris: null, dica: null, vistas: S && o.retry ? S.vistas : new Set(), baloes: [], uso: null, alT: 0, it: 0, pl: null, plE: 0, plF: 0, estrelas: 0, trof: null, cpN: cp.s === undefined ? -1 : cp.s }; G.stats.coinsTotal = TOTAL(); novoKinhu(0, 0);
      if (cp.s === undefined) KA.audio.play('fase4'); else entra(cp.s, { volta: o.retry });
    },
    update() {
      T++; if (S.modo === 'intro') return tickIntro(); if (S.dica) { const d = S.dica; if (++d.t > d.dur || (d.cond && d.t > 30 && d.cond())) S.dica = null; }
      S.baloes = S.baloes.filter(b => ++b.t < b.dur); if (S.rot) { const r = S.rot; if (r.update() && S.rot === r) S.rot = null; } if (S.modo !== 'sala') return; R.t++;
      tickKinhu(); if (!S.rot) for (const e of R.guardas) tickGuarda(e); if (R.s.tick) R.s.tick(); tickItens(); tickPortas(); miraCam();
      const cz = R.guardas.some(e => CACA[e.est]); if (cz) { if (S.alT <= 0) KA.audio.play('alerta'); S.alT = 80; } else if (S.alT > 0 && --S.alT === 0) KA.audio.play('fase4');
    },
    draw(g) {
      if (!S) return; if (S.modo === 'intro') return desenhaIntro(g); if (S.modo === 'sala') desenhaSala(g); else if (R) desenhaSala(g);
      hud(g); desenhaDica(g); if (S.iris !== null) g.iris(U.clamp(k.x - cam.x, 0, W), U.clamp(k.y - cam.y - 16, 0, H), Math.pow(U.clamp01(S.iris), 1.4) * 460);
    },
    focus() { return S && S.modo !== 'intro' && k ? [k.x - cam.x, k.y - cam.y - 16] : [W / 2, H / 2]; },
    exit() { for (const n in loops) desliga(n); },
    bot() { if (S.modo === 'intro') return { a: S.it % 40 === 30 }; if (S.modo !== 'sala' || S.rot) return {}; return botAnda(R.s.alvo()); },
  });
  const TOTAL = () => SALAS.reduce((n, s) => n + (s.vales || []).length + (s.extra || 0), 0);
  F.debug = { get S() { return S; }, get R() { return R; }, get k() { return k; }, cam, SALAS, montaSala, reta, pose, corpo, planeja, entra };
})(typeof window !== 'undefined' ? window : globalThis);
