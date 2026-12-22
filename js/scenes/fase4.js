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
  const cam = { x: 0, y: 0 }, pegos = new Set(), SALAS = [], loops = {}, tombos = {}; // tombos[sala] = quantas vezes foi pego nela (a Bia dá uma força)
  const liga = (n, o) => { if (!loops[n]) loops[n] = KA.audio.loop(n, o); return loops[n]; }, desliga = n => { if (loops[n]) { loops[n].stop(); delete loops[n]; } };

  /* ---------------------------------------------------------
     1. MUNDO: blocos de 16 px + móveis (retângulos livres)
     --------------------------------------------------------- */
  // peças cuja âncora é o centro da base (as outras são ancoradas no canto de baixo, à esquerda)
  const CEN = new Set(['cadF', 'cadC', 'cadL', 'vasoA', 'vasoB', 'bebedouro', 'lixeira', 'placaPiso', 'barril', 'engradado', 'torre', 'cabide', 'pansChao', 'empilhadeira']);
  // põe um móvel: x = lado esquerdo, y = frente da base (px)
  function poe(nome, x, y, o) {
    const mv = F.MV[nome], m = Object.assign({ nome, x, y, w: mv.w, d: mv.d, b: nome === 'micro' ? A('micro')[0] : F.mv(nome) }, o); m.ax = CEN.has(nome) ? mv.w >> 1 : 0; m.ay = CEN.has(nome) ? -(mv.d >> 1) + 1 : 0; R.movs.push(m);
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
    cansa: ['Ai... o joelho...', 'Preciso... voltar... pra academia.', 'Vinte metros... recorde pessoal.', 'Vai... fica... com o crachá...', 'Culpa... do torresmo...'],
    pegou: ['Sem META, sem coxinha!', 'Preencha o formulário 27-B!', 'Volta pro fim da fila!', 'O almoço é pra quem MERECE!'],
    neidePega: ['Aqui só belisca quem PEDE!', 'Fora da minha cozinha!', 'Pra fila, menino!', 'Meu rolo mandou lembrança!'],
    neideVe: ['MENINO! LARGA ISSO!', 'QUEM TE DEIXOU ENTRAR?!', 'ESSE BARBUDO DE NOVO!'],
    caixa: ['Caixa... andando?!', 'Essa caixa tava ali?', 'Eu juro que ela piscou.'],
    caixaOk: ['É o cansaço.', 'Caixa não anda. Caixa não anda...', 'Vou marcar um oculista.'],
    disf: ['Bom dia, chef!', 'Bigode novo, chef?', 'Bora, chef, tá atrasado!', 'Chef, cadê a farofa?'],
  };
  const fala = t => rng.pick(FALAS[t]), CACA = { alerta: 1, persegue: 1, golpe: 1 };
  const trecho = (e, n, x, y, an, a1, fala) => { n = Math.max(1, Math.round(n)); e.seg.push({ t0: e.fimT, t1: e.fimT + n, x0: e.px, y0: e.py, x1: x, y1: y, a0: e.pa, a1: a1 === undefined ? e.pa : a1, an, fala }); e.fimT += n; e.px = x; e.py = y; if (a1 !== undefined) e.pa = a1; };
  const vira = (e, a) => { const d = U.angDiff(e.pa, a); if (Math.abs(d) > 0.02) trecho(e, Math.abs(d) / e.giro, e.px, e.py, 'para', e.pa + d); };
  // comandos da rota: ['ir', x, y, v?] ['olha', graus, ticks, anim?]. A linha do tempo cresce sozinha.
  function estica(e, ate) {
    for (let q = 0; e.fimT <= ate && q < 5000; q++) {
      const c = e.fila.length ? e.fila.shift() : e.prox ? e.prox(e) : e.cmds[e.ci++ % e.cmds.length]; if (!c) continue;
      if (c[0] === 'ir') { const d = hyp(c[1] - e.px, c[2] - e.py); if (d < 0.5) continue; vira(e, Math.atan2(c[2] - e.py, c[1] - e.px)); trecho(e, d / (c[3] || e.v), c[1], c[2], 'anda'); }
      else if (c[0] === 'via') { let x = e.px, y = e.py; for (const p of caminho(x, y, c[1], c[2])) e.fila.push(['ir', p[0], p[1]]); if (c[3]) e.fila.push(...c[3]); }
      else if (c[0] === 'olha') { vira(e, c[1] * RAD); trecho(e, c[2], e.px, e.py, c[3] || 'para', undefined, c[4]); }
    }
    if (e.si > 60) { e.seg.splice(0, 40); e.si -= 40; }
  }
  // onde o guarda está no tick t da ronda dele
  function pose(e, t, o = {}) { estica(e, t); let i = Math.min(e.si, e.seg.length - 1); while (i > 0 && e.seg[i].t0 > t) i--; while (i < e.seg.length - 1 && e.seg[i].t1 <= t) i++; const s = e.seg[i], q = U.clamp01((t - s.t0) / (s.t1 - s.t0)); o.i = i; o.x = s.x0 + (s.x1 - s.x0) * q; o.y = s.y0 + (s.y1 - s.y0) * q; o.a = s.a0 + (s.a1 - s.a0) * U.smooth(q); o.an = s.an; if (s.a0 === s.a1 && s.x0 === s.x1 && s.y0 === s.y1) o.a += Math.sin(q * TAU) * 0.13; return o; }
  function guarda(o) {
    const e = Object.assign({ est: 'ronda', t: 0, pt: 0, sus: 0, v: 0.74, vp: G.by(1.55, 1.74, 1.86), alc: G.by(78, 90, 98), ab: G.by(23, 27, 29) * RAD, giro: 0.075, olho: 1, vento: G.by(24, 17, 13), seg: [], si: 0, ci: 0, fimT: 0, fila: [], perdeu: 0, h: 40, ux: 0, uy: 0, falaT: 200 + rng.int(400), at: F.at[o.tipo] }, o);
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
  function investiga(e, x, y, pressa) { if (CACA[e.est] || e.est === 'tonto' || e.est === 'cansa' || e.camera || e.fixo) return; const c = celLivre(x, y); if (c < 0) return; e.ix = cX(c); e.iy = cY(c); e.pressa = pressa || 0; muda(e, 'investiga'); }
  function alerta(e, txt) { if (CACA[e.est]) return; R.visto = true; muda(e, 'alerta'); e.sus = 1; e.ux = k.x; e.uy = k.y; e.perdeu = 0; e.gas = 0; if (S.fugas === undefined) { S.fugas = 1; radio('foge', 'Te viram! *Corre*, some da vista e se *esconde*. Ou cansa ele: cozinheiro não tem fôlego!'); } sfx('alert'); fx.shake(1.5, 8); balao(e, txt || fala(e.neide ? 'neideVe' : 'ei'), 90); if (S.alT <= 0) fx.hitstop(5); }
  const taxa = (e, v) => U.lerp(1 / 66, 1 / 21, v) * G.by(0.72, 1, 1.45) * e.olho * (k.corre ? 1.35 : 1);
  function tickGuarda(e) {
    e.t++; if (e.camera) return tickCamera(e); const v = e.est === 'tonto' || e.est === 'cansa' ? 0 : percebe(e);
    if (e.falaT-- <= 0 && e.est === 'ronda') { e.falaT = 700 + rng.int(700); if (hyp(k.x - e.x, k.y - e.y) < 210) balao(e, e.papo ? rng.pick(e.papo) : fala('ronda'), 110, true); }
    switch (e.est) {
      case 'ronda': {
        if (v > 0) { e.sus = Math.min(1, e.sus + taxa(e, v)); e.ux = k.x; e.uy = k.y; if (e.sus > 0.26) { muda(e, 'olha'); sfx('huh'); if (k.caixa) balao(e, fala('caixa'), 80); else if (rng() < 0.5) balao(e, fala('ha'), 60); break; } } else e.sus = Math.max(0, e.sus - 0.012);
        const p = pose(e, ++e.pt, PO); e.si = p.i; e.x = p.x; e.y = p.y; e.ang = p.a; e.an = p.an; const s = e.seg[p.i]; if (s.fala && !s.dita) { s.dita = 1; balao(e, s.fala, Math.max(56, s.t1 - s.t0 + 14)); if (s.fala.endsWith('!')) sfx('huh', { vol: 0.5 }); } break;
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
        e.an = 'corre'; if (naPoca(e.x, e.y)) { tombo(e); break; }
        // ninguém aqui faz academia: depois de um tempo correndo, para com as mãos nos joelhos
        if (++e.gas > FOLEGO(e) * 0.6 && e.t % 12 === 0) fx.add({ x: e.x + rng.range(-6, 6), y: e.y - 38, vx: -Math.cos(e.ang) * 1.2, vy: -1, g: 0.12, kind: 'dot', c: '#9adcff', size: 2, life: 22 }); if (e.gas > FOLEGO(e) && hyp(k.x - e.x, k.y - e.y) > 26 && !(k.esc && e.viu)) { muda(e, 'cansa'); e.sus = 0; sfx('groan'); fx.smoke(e.x, e.y - 30, { n: 5, vy: -0.7, c: '#ffffff', size: 4, life: 30 }); balao(e, e.neide ? 'Trinta anos... de casa... e nenhum... alongamento.' : fala('cansa'), 130); break; } const vejo = enxerga(e), d = hyp(k.x - e.x, k.y - e.y); if (k.esc && e.viu) { if (segue(e, k.x, k.y, e.vp) || d < 22) { balao(e, 'TE ACHEI!', 60); pego(e); } break; }
        if (vejo) { e.ux = k.x; e.uy = k.y; e.perdeu = 0; } else e.perdeu++; if (vejo && d < (e.neide ? 24 : 19)) { muda(e, 'golpe'); sfx('whoosh', { vol: 0.6 }); break; }
        const la = segue(e, e.ux, e.uy, e.vp); if (!vejo && (la || e.perdeu > 260)) { muda(e, 'procura'); e.base = e.ang; } if (e.t % 16 === 0) fx.dust(e.x, e.y, 2); break;
      }
      case 'golpe': { const w = e.vento, d = hyp(k.x - e.x, k.y - e.y); e.an = 'golpe'; e.gt = e.t < w ? 0 : e.t < w + 5 ? 0.4 : 0.8; if (e.t < w) gira(e, Math.atan2(k.y - e.y, k.x - e.x), 0.09); if (e.t === w) { sfx('metal', { vol: 0.5 }); if (d < (e.neide ? 32 : 27) && !k.esc) pego(e); else { fx.dust(e.x + Math.cos(e.ang) * 16, e.y + Math.sin(e.ang) * 16, 4); } } if (e.t > w + 30) muda(e, 'persegue'); break; }
      case 'procura': e.an = 'olha'; e.ang = e.base + Math.sin(e.t * 0.055) * 1.2; if (enxerga(e) && v > 0) { alerta(e); break; } if (e.t > 130) { balao(e, fala('sumiu'), 110); e.sus = 0; muda(e, 'volta'); } break;
      case 'volta': { if (v > 0) { e.sus += taxa(e, v); e.ux = k.x; e.uy = k.y; if (e.sus > 0.26) { muda(e, 'olha'); break; } } const p = pose(e, e.pt, PO); e.an = 'anda'; if (segue(e, p.x, p.y, 0.95) || hyp(p.x - e.x, p.y - e.y) < 2) { e.x = p.x; e.y = p.y; if (gira(e, p.a, 0.09)) { muda(e, 'ronda'); e.viu = 0; } else e.an = 'para'; } break; }
      case 'cansa': e.an = 'cansa'; if (e.t % 34 === 0) fx.smoke(e.x + Math.cos(e.ang) * 8, e.y - 26, { n: 2, vy: -0.5, c: '#ffffff', size: 3, life: 24 }); if (e.t > G.by(230, 170, 120)) muda(e, 'volta'); break;
      case 'tonto': e.an = 'tonto'; if (e.t > (e.dur || 260)) { balao(e, 'Quem foi?!', 60); muda(e, 'procura'); e.base = e.ang; } break;
    }
  }
  const PO = {}, FOLEGO = e => G.by(280, 420, 520) * (e.neide ? 1.25 : 1);
  function tonteia(e, n = 260) { if (e.est === 'tonto') return; muda(e, 'tonto'); e.dur = n; e.sus = 0; sfx('hit'); fx.burst(e.x, e.y - 28, { n: 9, spd: 2.4 }); G.stats.kills++; G.score(200, e.x, e.y - 46); }
  // câmera: gira sozinha; se percebe algo, para e acompanha. encheu o medidor = alarme
  function tickCamera(e) { const v = R.x.alarme || e.cego ? 0 : percebe(e); if (v > 0) { if (e.sus < 0.05) sfx('radar', { vol: 0.5 }); e.sus = Math.min(1, e.sus + Math.min(taxa(e, v), 1 / G.by(88, 66, 56))); gira(e, Math.atan2(k.y - e.y, k.x - e.x), G.by(0.003, 0.005, 0.009)); e.volta = 24; if (e.sus >= 1) { sfx('siren'); pego(null, { how: 'câmera', pow: 'PANELADA AUTOMÁTICA!' }); e.sus = 0; } return; } e.sus = Math.max(0, e.sus - 0.014); if (e.volta > 0) { e.volta--; return; } const p = pose(e, e.pt, PO); if (Math.abs(U.angDiff(e.ang, p.a)) > 0.05) { gira(e, p.a, 0.02); return; } const q = pose(e, ++e.pt, PO); e.si = q.i; e.ang = q.a; }
  // poça: Kinhu correndo desliza; cozinheiro correndo leva um tombo
  const poca = (x, y, rx, ry) => R.pocas.push({ x, y, rx, ry }), naPoca = (x, y) => R.pocas.some(p => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 1);
  function tombo(e) { sfx('slide'); balao(e, e.neide ? 'AI, MINHA COLUNA!' : rng.pick(['OPA-OPA-OPA!', 'EU BOTEI A PLACA!']), 90); fx.burst(e.x, e.y, { n: 12, cols: ['#a8e0ff', '#ffffff', '#6ab8f0'], spd: 2.4 }); fx.shake(2, 10); e.x += Math.cos(e.ang) * 8; tonteia(e, G.by(330, 260, 190)); }
  // barulho: anel visível; quem está dentro vem olhar
  function barulho(x, y, r, o = {}) { fx.ring(x, y, r, o.cor || '#ffb060', 22); let n = 0; for (const e of R.guardas) { const d = hyp(e.x - x, e.y - y); if (d < r && e.est !== 'tonto' && !CACA[e.est] && !(e.surdo && !o.forte)) { if (e.est === 'ronda' || e.est === 'olha' || e.est === 'volta' || (e.est === 'investiga' && o.forte)) { balao(e, fala('ha'), 60); sfx('huh', { vol: 0.6 }); e.sus = Math.max(e.sus, 0.2); e.demora = o.demora || 0; investiga(e, x, y, o.forte); n++; } } } return n; }

  /* ---------------------------------------------------------
     4. KINHU: ponta do pé, corrida, assobio, esconderijo, caixa, disfarce
     --------------------------------------------------------- */
  const novoKinhu = (x, y) => { k = { x, y, vx: 0, vy: 0, ang: PI / 2, an: 'para', mv: 0, corre: false, passo: 0, inv: 0, assobT: 0, esc: null, escT: 0, caixa: false, disf: 0, frio: 0, mao: null, alfa: 1, anT: 0, trem: 0, des: 0, parado: 0, lan: PI / 2, vis: true, z: 0 }; };
  function assobia() { k.assobT = 70; k.an = 'assobio'; k.anT = 26; sfx('whistle'); fx.text(k.x + 8, k.y - 40, '♪', '#a0f0ff'); fx.text(k.x - 6, k.y - 46, '♪', '#ffffff', { wait: 7 }); barulho(k.x, k.y, G.by(140, 124, 110), { cor: '#80e8ff' }); }
  function esconde(u) { k.esc = u; k.escT = 0; k.sx = k.x; k.sy = k.y; k.vx = k.vy = 0; k.mv = 0; sfx('door', { rate: 1.5, vol: 0.5 }); for (const e of R.guardas) if (CACA[e.est]) e.viu = enxergaP(e); if (u.m && u.alt) { const b = A(u.alt); u.m.b = Array.isArray(b) ? b[(S.pose = (S.pose || 0) + 1) % b.length] : b; } if (u.faz) u.faz(u); fx.dust(u.x, u.y, 4); }
  const enxergaP = e => (hyp(k.x - e.x, k.y - e.y) < 150 && linhaLivre(e.x, e.y, k.x, k.y - 2) ? 1 : 0);
  function saiEsc() { const u = k.esc; if (!u) return; k.esc = null; if (u.m && u.alt) u.m.b = F.mv(u.m.nome); k.x = k.sx; k.y = k.sy; k.inv = Math.max(k.inv, 6); sfx('door', { rate: 1.8, vol: 0.4 }); }
  function vesteCaixa() { k.caixa = true; k.disf = 0; sfx('box'); fx.dust(k.x, k.y, 6, '#e8c690'); for (const e of R.guardas) e.jaCaixa = 0; }
  function tiraCaixa(quebra) { if (!k.caixa) return; k.caixa = false; sfx('box'); fx.toss(A('caixaK')[0], k.x, k.y - 6, { vx: -Math.cos(k.ang) * 1.6, vy: -3.2, life: 40, vr: 0.12 }); if (quebra) fx.burst(k.x, k.y - 14, { n: 10, cols: ['#d8aa6c', '#b08048', '#f6d8a0'], spd: 2.6 }); }
  // coisa que se carrega com as duas mãos (bloco de gelo, peixe): A pega, A larga
  function pegavel(o) { const u = o.u = { x: o.x, y: o.y, r: o.r || 22, rot: o.rot, lx: o.x, ly: o.y - 50, pode: () => !k.caixa && !o.fora, faz() { k.mao = o; u.off = true; o.fora = true; k.anT = 0; sfx(o.som || 'catch'); fx.dust(o.x, o.y, 4); } }; R.usos.push(u); R.peg.push(o); return o; }
  function larga() { const o = k.mao; if (!o) return; k.mao = null; let x = k.x + Math.cos(k.ang) * 15, y = k.y + Math.sin(k.ang) * 11; if (corpo(x, y)) { x = k.x; y = k.y + 1; } o.x = x; o.y = y; o.fora = false; o.u.off = false; Object.assign(o.u, { x, y, lx: x, ly: y - 50 }); sfx('land', { vol: 0.6 }); fx.dust(x, y, 4); }
  function achaUso() { let m = null, md = 1e9; for (const u of R.usos) { if (u.off || !!u.mao !== !!k.mao || (u.pode && !u.pode())) continue; const d = hyp(k.x - u.x, k.y - u.y); if (d < (u.r || 20) && d < md) { m = u; md = d; } } return m; }
  function tickKinhu() {
    const livre = !S.rot && !k.lock; let ax = livre ? I.axisX() : 0, ay = livre ? I.axisY() : 0; if (k.inv > 0) k.inv--; if (k.assobT > 0) k.assobT--; if (k.anT > 0) k.anT--;
    if (k.disf > 0 && livre && --k.disf === 0) { sfx('zip'); balao(k, 'Ih... o bigode caiu.', 90); fx.burst(k.x, k.y - 24, { n: 8, cols: ['#ffffff', '#d0dae8'] }); }
    if (k.esc) { k.escT++; k.mv = 0; S.uso = k.esc; if (livre && k.escT > 14 && (I.pressed('a') || (k.escT > 24 && (I.held.left === 1 || I.held.right === 1 || I.held.up === 1 || I.held.down === 1)))) saiEsc(); else if (livre && I.pressed('c') && !k.assobT) { k.assobT = 70; sfx('whistle'); barulho(k.x, k.y, G.by(140, 124, 110), { cor: '#80e8ff' }); } return; }
    const tremendo = k.frio > 0.72, corre = livre && I.down('b') && (ax || ay) && !k.caixa && !k.mao && !tremendo; if (livre && k.caixa && I.pressed('b')) tiraCaixa(); if (k.anT > 0 && k.an === 'assobio') ax = ay = 0;
    const v = (k.caixa || k.mao ? 0.88 : corre ? 2.05 : 1.2) * (tremendo ? 0.72 : 1), n = ax && ay ? Math.SQRT1_2 : 1, tx = ax * v * n, ty = ay * v * n;
    if (corre && k.des <= 0 && naPoca(k.x, k.y)) { k.des = 40; sfx('slide'); fx.burst(k.x, k.y, { n: 8, cols: ['#a8e0ff', '#ffffff'], spd: 1.8 }); balao(k, 'Uooou!', 50); } if (k.des > 0) k.des--; if ((R.gelo || k.des > 0) && !k.caixa) { const f = t => (t ? (corre ? 0.075 : 0.06) : 0.03); k.vx = U.approach(k.vx, tx, f(tx)); k.vy = U.approach(k.vy, ty, f(ty)); } else { k.vx = U.approach(k.vx, tx, 0.42); k.vy = U.approach(k.vy, ty, 0.42); }
    if (livre) { const x0 = k.x, y0 = k.y, h = anda(k, k.vx, k.vy); k.bateu = h; if (h) { if (h.x) k.vx *= R.gelo ? -0.35 : 0; if (h.y) k.vy *= R.gelo ? -0.35 : 0; } k.mv = hyp(k.x - x0, k.y - y0); k.x += k.ex || 0; k.y += k.ey || 0; if (corpo(k.x, k.y)) { k.x -= k.ex || 0; k.y -= k.ey || 0; } k.ex = k.ey = 0; }
    k.corre = corre && k.mv > 0.8; if (ax || ay) { k.ang = Math.atan2(ay, ax); k.parado = 0; } else k.parado++; k.lan += U.angDiff(k.lan, k.ang) * 0.16;
    k.passo += k.mv; if (k.corre) { if (k.passo > 30) { k.passo = 0; sfx('step', { vol: 0.7 }); fx.dust(k.x, k.y, 2); barulho(k.x, k.y, G.by(46, 56, 66)); } } else if (k.passo > 17 && k.mv > 0.3) { k.passo = 0; sfx('step', { vol: 0.12 }); }
    if (k.anT <= 0) k.an = k.mao ? (ax || ay ? 'carry' : 'hold') : ax || ay ? (k.corre ? 'run' : 'sneak') : tremendo ? 'frio' : 'para';
    if (!livre) return; S.uso = achaUso(); if (I.pressed('c') && !k.assobT) assobia(); if (I.pressed('a')) { const u = S.uso; if (!u) { if (k.mao) larga(); } else if (u.esc) esconde(u); else u.faz(u); }
  }
  // o que ele leva nas mãos, à frente do peito
  const naMao = () => { const m = k.mao, a = k.ang, c = Math.cos(a), s = Math.sin(a); return { b: m.b, x: k.x + c * 10 - (m.ox || 0), y: k.y - (m.gelo ? 2 : 14) + s * 5, z: k.y + (s < -0.3 ? -0.5 : 0.6) }; };
  // Dona Neide ou alguém acertou: perde 1 coração e volta para a entrada da sala com o que já pegou
  function pego(e, o = {}) {
    if (S.rot || k.inv > 0 || G.clearing) return; saiEsc(); tiraCaixa(true); S.pego = true; tombos[S.n] = (tombos[S.n] || 0) + 1; const morreu = G.damage(1), a = e ? Math.atan2(k.y - e.y, k.x - e.x) : PI / 2; k.disf = 0; k.an = 'hurt'; k.anT = 999; k.ang = PI / 2; S.dica = null;
    sfx(o.som || 'pan'); fx.hitstop(8); fx.flash('#fff4d8', 10, 0.5); fx.text(k.x, k.y - 46, o.pow || 'TÓIM!', '#ffe070', { big: 2, life: 56 }); fx.burst(k.x, k.y - 30, { n: 14, spd: 3.4, kind: 'sq' }); if (G.log) G.log('pego por ' + (e ? e.tipo || 'câmera' : o.how) + ' na sala ' + S.n + ' em ' + Math.round(k.x) + ',' + Math.round(k.y));
    S.rot = KA.co(function* () {
      for (let i = 0; i < 26; i++) { const q = i / 26, x = k.x + Math.cos(a) * 2.4 * (1 - q), y = k.y + Math.sin(a) * 2.4 * (1 - q); if (!corpo(x, y)) { k.x = x; k.y = y; } k.z = Math.sin(q * PI) * 16; yield 1; } k.z = 0; k.an = 'tonto'; S.estrelas = 90; if (e) { e.an = e.neide ? 'ri' : 'para'; balao(e, o.fala || fala(e.neide ? 'neidePega' : 'pegou'), 90); } yield 44;
      if (morreu) { sfx('die'); yield 16; G.die({ how: 'panelada' }); yield 9999; } yield* fecha(); entra(S.n, { volta: true });
    });
  }
  // desenha a arte da próxima sala em fatias, com a tela preta (nada de travar no meio do jogo)
  function* prepara(n) {
    const s = SALAS[n], L = s ? [...F.gente(s.gente).map(f => [f, 1]), ...[...(s.pre || []), ...new Set(s.planta.movs.filter(m => m[0] !== 'micro').map(m => 'm:' + m[0])), 'piso:' + s.planta.tema, 'parede:' + s.planta.tema, 'sala:' + s.id].map(q => [() => A(q), 3])] : [...fugaArte().map(q => [() => A(q), 4]), ...F.gente(['neide', 'juca', 'nivaldo', 'osmar', 'arlindo', 'dita']).map(f => [f, 1])];
    let c = 0; for (const [f, w] of L) { f(); c += w; if (c >= 6) { c = 0; yield 1; } }
  }
  const fugaArte = () => ['roloG', 'torreI', 'portao', 'chapaP', 'termicaG', ...ROTEIRO.map(n => 'fuga:' + n)];
  function* fecha(n = 20) { sfx('whoosh', { vol: 0.5 }); yield* KA.tween(n, q => { S.iris = 1 - q; }, 'inQuad'); }

  /* ---------------------------------------------------------
     5. BALÕES, DICAS, ITENS, PORTAS
     --------------------------------------------------------- */
  // conversa fiada (papo) dá lugar às falas que importam quando os dois estão lado a lado
  const juntos = (a, b) => Math.abs(a.x - b.x) < 132 && Math.abs(a.y - b.y) < 46;
  function balao(e, txt, dur = 80, papo) { S.baloes = S.baloes.filter(b => b.e !== e && !(b.papo && juntos(b.e, e))); if (papo && S.baloes.some(b => juntos(b.e, e))) return; S.baloes.push({ e, L: KA.font.wrap(txt, 118), t: 0, dur, papo }); }
  // dica de controle no rodapé: fica até cond() ser verdade. cada uma aparece uma vez por partida
  function dica(id, botoes, txt, cond, dur = 900) { if (S.vistas.has(id)) return; S.vistas.add(id); S.dica = { botoes, txt, cond, dur, t: 0 }; }
  // recado novo apressa o fim do antigo: dica velha não fica falando do que já passou
  const radio = (id, txt, o) => { if (ui.seen.has('f4-' + id)) return; ui.radios.length = Math.min(1, ui.radios.length); const r = ui.radios[0]; if (r) r.dur = Math.min(r.dur, Math.max(r.t + 12, 150)); ui.radio('bia', txt, Object.assign({ id: 'f4-' + id, y: H - 53 }, o)); }, alturaR = r => Math.max(38, 16 + r.wr.length * 11);
  function ajeitaRadio(x, y) { ui.heroi = { x, y, q: ui.q }; for (const r of ui.radios) r.y = H - alturaR(r) - 4 - 20 * ui.toasts.length; }
  const vale = (x, y) => { const id = R.n + ':' + x + ',' + y; if (!pegos.has(id)) R.vales.push({ x, y, id, f: (x + y) % 40 }); };
  const chuva = (x, y, n) => { for (let i = 0; i < n; i++) { const a = rng() * TAU, d = 12 + rng() * 14; let X = x + Math.cos(a) * d, Y = y + Math.abs(Math.sin(a)) * d + 6; if (corpo(X, Y)) { X = k.x; Y = k.y; } R.vales.push({ x: X, y: Y, x0: x, y0: y, pulo: 1, t: 0, f: i * 7 }); } };
  function solta(tipo, x, y, o) { const i = Object.assign({ tipo, x, y, t: 0 }, o); R.itens.push(i); return i; }
  function tickItens() {
    R.vales = R.vales.filter(v => { if (v.pulo) { v.t++; if (v.t < 26) return true; } if (k.esc || S.rot || hyp(v.x - k.x, v.y - k.y) > 13) return true; if (v.id) pegos.add(v.id); G.coin(1, v.x, v.y - 8); return false; });
    R.itens = R.itens.filter(i => { i.t++; if (i.manual || k.esc || S.rot || i.t < 20 || hyp(i.x - k.x, i.y - k.y) > 14) return true; fx.spark(i.x, i.y - 10, { size: 8 }); if (i.id) pegos.add(i.id); if (i.tipo === 'pao') { G.heal(1); sfx('eat'); fx.text(i.x, i.y - 18, 'NHAC!', '#ffe49a'); } else if (i.tipo === 'vida') G.life(i.x, i.y - 10); else if (i.tipo === 'figurinha') { G.sticker(i.n); fx.ring(i.x, i.y - 8, 44, '#ffe49a', 26); fx.burst(i.x, i.y - 10, { n: 16, cols: ['#ffd040', '#ffffff', '#6aa8ff'] }); } if (i.pega) i.pega(i); return false; });
    // bate o ponto ao passar; espera a conversa e o letreiro saírem da frente
    const p = R.ponto; if (p && !p.ok && !S.rot && !ui.busy && !ui.banners.length && (hyp(p.x - k.x, p.y - k.y) < 66 || k.x > 150)) { p.ok = true; fx.burst(p.x, p.y - 30, { n: 14, cols: ['#90f0a8', '#ffffff', '#30b068'] }); salva(); if (G.diff === 0) G.heal(1); }
  }
  const salva = () => { S.cpN = R.n; G.checkpoint({ s: R.n, cox: S.cox, pudim: S.pudim, am: S.am }); };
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
    if (k.caixa) tiraCaixa(); k.disf = 0; k.lock = false; S.dica = null; if (!R.visto && !S.pego) { G.score(500, k.x, k.y - 50); ui.toast('NINGUÉM TE VIU! +500', { t: 100 }); sfx('rank'); } S.pego = false; S.rot = KA.co(function* () { sfx('door'); k.ang = -PI / 2; k.an = 'sneak'; k.anT = 999; const x0 = k.x, y0 = k.y; yield* KA.tween(14, q => { p.q = q * 3; k.x = U.lerp(x0, p.x, q); }); yield* KA.tween(20, q => { k.y = U.lerp(y0, p.y - 4, q); k.alfa = 1 - U.clamp01(q * 1.8 - 0.8); }); yield* fecha(18); yield* prepara(p.para); entra(p.para); });
  }

  /* ---------------------------------------------------------
     6. ENTRAR NUMA SALA
     --------------------------------------------------------- */
  function montaSala(n) {
    for (const l in loops) desliga(l); if (SALAS[n].som) liga(SALAS[n].som[0], { vol: SALAS[n].som[1] }); for (const f of F.gente(SALAS[n].gente)) f(); for (const q of SALAS[n].pre || []) A(q); const s = SALAS[n], p = s.planta; R = { n, s, w: p.w * 16, h: p.h * 16, gw: p.w, gh: p.h, gr: F.grade(p), bg: A('sala:' + s.id), movs: [], sol: [], vis: [], guardas: [], usos: [], vales: [], itens: [], portas: [], peg: [], pocas: [], vapor: [], t: 0, gelo: !!s.gelo, luz: 1, nav: null, x: {} };
    for (const m of p.movs || []) poe(m[0], m[1], m[2], m[3]); s.monta(); if (R.s.id === 'cozinha') R.vapor = [{ x: 400, y: 146, w: 66, h: 52, k: 0, of: 0 }, { x: 476, y: 146, w: 66, h: 52, k: 0, of: 250 }, { x: 552, y: 146, w: 66, h: 52, k: 0, of: 180 }, { x: 626, y: 150, w: 70, h: 56, k: 0, of: 90, so: 1 }]; for (const v of s.vales || []) vale(v[0], v[1]); malha();
  }
  // desenha no tempo livre as poses de susto, corrida e golpe de quem está na sala
  const adianta = quem => { S.depois = F.resto(quem); S.di = 0; }, noTempoLivre = () => { if (S.depois && S.di < S.depois.length && T % 4 === 0) S.depois[S.di++](); };
  function entra(n, o = {}) {
    if (n >= SALAS.length) return entraFuga(o); ui.radios.length = 0; S.modo = 'sala'; S.n = n; S.baloes = []; S.uso = null; S.pl = null; S.trof = null; S.alT = 0; S.estrelas = 0; S.olhaX = 0; fx.clear(); novoKinhu(0, 0); montaSala(n); adianta(R.s.gente.concat('kinhu')); const p = R.portas[0]; k.x = p.x; k.y = p.y + 2; k.inv = 60; k.alfa = 0; if (R.ponto) R.ponto.ok = S.cpN === n; miraCam(true); S.iris = 0; KA.audio.play('fase4');
    S.rot = KA.co(function* () { k.an = 'sneak'; k.anT = 999; p.q = 3; yield* KA.tween(20, q => { S.iris = q; }, 'outQuad'); S.iris = null; if (!o.volta) ui.banner(R.s.nome, { kind: 'slide', sub: R.s.sub, h: 20, t: 96, y: 92 }); yield* KA.tween(26, q => { k.y = p.y + 2 + q * 18; k.alfa = Math.min(1, q * 3); }, 'lin'); k.anT = 0; k.an = 'para'; sfx('door', { rate: 1.2, vol: 0.5 }); yield* KA.tween(10, q => { p.q = 3 - q * 3; }); if (R.s.chega) R.s.chega(o); if (G.log) G.log('entrou: ' + R.s.nome + (o.volta ? ' (de novo)' : '')); });
  }
  function miraCam(ja) { const ax = k.x - W / 2 + (S.olhaX || 0), ay = k.y - 126, x = U.clamp(ax, 0, R.w - W), y = U.clamp(ay, 0, R.h - H); if (ja) { cam.x = x; cam.y = y; } else { cam.x += (x - cam.x) * 0.12; cam.y += (y - cam.y) * 0.12; } }

  /* ---------------------------------------------------------
     7. DESENHO
     --------------------------------------------------------- */
  // tabela polar: ângulo (0..1023) e distância de cada pixel em volta do guarda. deixa o cone barato e exato
  const LR = 220, LA = new Uint16Array(4 * LR * LR), LD = new Uint8Array(4 * LR * LR), RD = new Float32Array(1040);
  for (let y = 0; y < 2 * LR; y++) for (let x = 0; x < 2 * LR; x++) { const a = Math.atan2(y - LR + 0.5, x - LR + 0.5); LA[y * 2 * LR + x] = U.mod(Math.floor((a / TAU) * 1024), 1024); LD[y * 2 * LR + x] = Math.min(255, Math.round(hyp(y - LR + 0.5, x - LR + 0.5))); }
  // luz da visão: some com a distância, tem ondas andando para fora e para certinho na parede
  function cone(g, x, y, ang, ab, alc, cor, forca, o = {}) {
    alc = Math.min(alc, LR - 4); const sx = Math.round(x - cam.x), sy = Math.round(y - cam.y); if (sx < -alc || sy < -alc || sx > W + alc || sy > H + alc) return;
    const n = Math.min(1022, Math.max(8, Math.round((ab / PI) * 1024))), a0 = U.mod(Math.round(((ang - ab) / TAU) * 1024), 1024), L = porPerto(x, y, alc), fb = g.fb, c = C.of(cor), c2 = C.mix(cor, '#ffffff', 0.5), c3 = C.mix(cor, '#4a0c10', 0.62), mix = g.mixPx, B = D.B4, fase = (T * 0.55) % 24, AR = TAU / 1024; let al = 0;
    for (let i = 0; i <= n; i += 2) { const v = raio(x, y, ((a0 + i) / 1024) * TAU, alc, L); RD[i] = RD[i + 1] = v; if (v > al) al = v; } al = Math.ceil(al);
    let mx = 0, Mx = 0, my = 0, My = 0; for (let i = 0; i <= n; i += 4) { const q = ((a0 + i) / 1024) * TAU, d = RD[i], p = Math.cos(q) * d, s = Math.sin(q) * d; if (p < mx) mx = p; if (p > Mx) Mx = p; if (s < my) my = s; if (s > My) My = s; }
    const y0 = Math.max(0, Math.floor(sy + my) - 1), y1 = Math.min(H - 1, Math.ceil(sy + My) + 1), x0 = Math.max(0, Math.floor(sx + mx) - 1), x1 = Math.min(W - 1, Math.ceil(sx + Mx) + 1);
    for (let Y = y0; Y <= y1; Y++) { let q = (Y - sy + LR) * 2 * LR + (x0 - sx + LR), di = Y * W + x0; for (let X = x0; X <= x1; X++, q++, di++) {
      const r = (LA[q] - a0) & 1023; if (r > n) continue; const d = LD[q], v = RD[r]; if (d > v) continue; const t = d / alc; let p = forca * (1 - t * 0.62);
      if (t > 0.72 && (t - 0.72) * 44 > B[(Y & 3) * 4 + (X & 3)] + 4) p *= 0.5; if (((d - fase + 240) % 24) < 2) p += 0.12; let z = c;
      if (d > 7) { let m = r * d * AR; const m2 = (n - r) * d * AR; if (m2 < m) m = m2; if (v - d < m) m = v - d; if (m < 1.1) { z = c3; p = 0.62; } else if (m < 2.2) { z = c2; p = 0.66; } }
      fb[di] = mix(fb[di], z, p > 0.9 ? 230 : (p * 256) | 0);
    } }
  }
  const corCone = e => { const c = R.s.luzC || '#ffd428'; return CACA[e.est] ? '#ff4a30' : e.est === 'olha' || e.est === 'investiga' || e.est === 'procura' ? '#ff9a20' : e.sus > 0.02 ? C.mix(c, '#ff9a20', Math.min(1, e.sus * 3)) : c; };
  const LST = []; let ln = 0; // lista de desenho, reaproveitada a cada quadro
  const bota = (z, b, x, y, flip, o) => { let q = LST[ln]; if (!q) q = LST[ln] = {}; ln++; q.z = z; q.b = b; q.x = x; q.y = y; q.flip = flip; q.o = o || null; };
  const botaF = (z, fn) => { bota(z, null, 0, 0); LST[ln - 1].fn = fn; };
  function spriteKinhu() { const t = T; if (k.gelado) { F.vira = false; return A('picole'); } if (k.caixa) { const f = k.mv > 0.2 ? 1 + ((t >> 3) & 3) : k.parado > 50 && (t >> 5) % 4 === 0 ? 5 : 0; F.vira = false; return A('caixaK')[f]; } const at = k.disf > 0 && F.at.disf ? F.at.disf : F.at.kinhu, so = k.an === 'hurt' || k.an === 'tonto' || k.an === 'levanta' || k.an === 'medo'; return F.pose(so ? F.at.kinhu : at, k.an, t, so ? PI / 2 : k.ang); }
  function desenhaSala(g) {
    const cx = Math.round(cam.x), cy = Math.round(cam.y); ajeitaRadio(k.x - cx, k.y - cy); g.layer(R.bg, cx, -cy, {}); for (const p of R.pocas) { const x = p.x - cx, y = p.y - cy; g.oval(x, y, p.rx + 1, p.ry + 1, '#2a4a78', { alpha: 0.4 }); g.oval(x, y, p.rx, p.ry, '#8ad0f8', { alpha: 0.55 }); g.oval(x - p.rx * 0.2, y - p.ry * 0.25, p.rx * 0.6, p.ry * 0.5, '#e8faff', { alpha: 0.5 }); const q = (T >> 3) % 9; g.rect(x - p.rx * 0.5 + q * 2, y - p.ry * 0.4, 6, 1, '#ffffff'); } if (R.s.piso) R.s.piso(g, cx, cy);
    for (const p of R.portas) if (p.arte) g.spr(A(p.arte)[Math.round(p.q)], p.x - cx, p.y - cy);
    // sombras e cones, no chão
    for (const e of R.guardas) if (e.at && !e.sumido) F.sombra(g, e.x - cx, e.y - cy, 9, 4); if (!k.esc && k.alfa > 0.5) F.sombra(g, k.x - cx, k.y - cy, k.caixa ? 13 : 8, 4);
    for (const e of R.guardas) if (e.est !== 'tonto' && e.est !== 'cansa' && !e.cego) cone(g, e.x, e.y, e.ang, e.ab, alcance(e), e.camera ? (e.sus > 0.3 ? '#ff3a20' : '#ff6a50') : corCone(e), (R.luz < 0.5 ? 0.34 : R.s.luzC ? 0.58 : 0.46) + (CACA[e.est] ? 0.08 : 0));
    // no gelo o chão devolve o reflexo de todo mundo
    if (R.gelo) { for (const e of R.guardas) if (e.at && !e.sumido && Math.abs(e.x - cx - 192) < 240) { const b = F.pose(e.at, e.an, T + (e.x0 || 0), e.ang); g.sprEx(b, e.x - cx, e.y - cy, { flip: F.vira, flipY: true, alpha: 0.24 }); } if (!k.esc && k.alfa > 0.5) { const b = spriteKinhu(); g.sprEx(b, k.x - cx, k.y - cy, { flip: F.vira, flipY: true, alpha: 0.26 }); } }
    // tudo que fica de pé, ordenado pela base
    ln = 0; for (const m of R.movs) { const X = m.x - cx, Y = m.y - cy; if (X > W + 60 || X + m.w < -60 || Y < -10 || Y - m.d - 70 > H) continue; let dx = 0; if (m.treme > 0) { m.treme--; dx = m.treme & 2 ? 1 : -1; } bota(m.y, m.b, X + m.ax + dx, Y + m.ay, false, m.o); }
    for (const v of R.vales) { let y = v.y - 7 + Math.sin((T + v.f) * 0.08) * 1.5, x = v.x; if (v.pulo && v.t < 26) { const q = v.t / 26; x = U.lerp(v.x0, v.x, q); y = U.lerp(v.y0, v.y - 7, q) - Math.sin(q * PI) * 26; } bota(v.y, KA.item.get('vale', T + v.f), x - cx, y - cy); }
    for (const i of R.itens) { const b = i.b ? i.b(T) : i.tipo === 'cox' ? KA.item.get('coxinha') : KA.item.get(i.tipo, T), y = i.y - (i.z || 0) - 8 + Math.sin(T * 0.07) * 1.6; if (i.brilho !== 0) botaF(i.y + 0.5, () => { g.disc(i.x - cx, y - cy - 1, 13 + Math.sin(T * 0.1) * 1.5, '#ffe890', { blend: 'add', alpha: 0.3 }); }); bota(i.y + 0.6, b, i.x - cx, y - cy, false, i.tipo === 'figurinha' && G.hasSticker(i.n) ? { alpha: 0.5 } : i.o); if ((T + (i.x | 0)) % 34 === 0) fx.spark(i.x + rng.range(-9, 9), y + rng.range(-9, 6), { size: 5 }); }
    for (const o of R.peg) if (!o.fora) { F.sombra(g, o.x - cx, o.y - cy, 10, 4); bota(o.y, o.b, o.x - cx - (o.ox || 0), o.y - cy + (o.gelo ? 4 : -2)); }
    if (R.ponto) bota(R.ponto.y, KA.item.get(R.ponto.ok ? 'pontoOk' : 'ponto', T), R.ponto.x - cx, R.ponto.y - cy);
    for (const e of R.guardas) { if (!e.at || e.sumido) continue; const b = e.an === 'golpe' ? F.poseT(e.at, 'golpe', e.gt || 0, e.ang) : F.pose(e.at, e.an, T + e.falaT * 0 + (e.x0 || 0), e.an === 'susto' || e.an === 'tonto' || (e.an === 'ri' && e.neide) ? PI / 2 : e.ang), y = e.y - cy - (e.est === 'alerta' ? Math.max(0, Math.sin(Math.min(1, e.t / 12) * PI)) * 10 : 0); bota(e.y, b, e.x - cx, y, F.vira); }
    if (!k.esc && k.vis && k.alfa > 0.02) { const b = spriteKinhu(), f = F.vira, bl = k.inv > 0 && !S.rot && (T >> 2) & 1; if (!bl) bota(k.y + 0.1, b, k.x - cx, k.y - cy - k.z, f, k.alfa < 1 ? { alpha: k.alfa } : null); if (k.mao && k.alfa > 0.5) { const q = naMao(); bota(q.z, q.b, q.x - cx, q.y - cy - k.z); } }
    if (k.esc) { const u = k.esc; if (!u.alt) bota(u.m.y + 0.2, A('olhos')[(T >> 5) % 5 === 0 ? 2 : (T >> 6) & 1], u.m.x + u.ox - cx, u.m.y + u.oy - cy); }
    if (R.s.lista) R.s.lista(g, cx, cy);
    const V = LST.slice(0, ln).sort((a, b) => a.z - b.z); for (const q of V) { if (q.fn) { q.fn(); q.fn = null; continue; } if (q.o) g.sprEx(q.b, q.x, q.y, Object.assign({ flip: q.flip }, q.o)); else g.spr(q.b, q.x, q.y, q.flip); }
    // Kinhu tapado por móvel: contorno fantasma por cima
    if (!k.esc && k.alfa >= 1 && !S.rot && R.movs.some(m => m.y > k.y && m.x < k.x + 8 && m.x + m.w > k.x - 8 && m.y - m.d - (m.b.h - m.d) + 6 < k.y - 8 && m.y - m.b.h < k.y - 14)) { const b = spriteKinhu(); g.sprEx(b, k.x - cx, k.y - cy, { flip: F.vira, alpha: 0.42 }); }
    if (S.estrelas > 0) { S.estrelas--; for (let i = 0; i < 4; i++) { const a = T * 0.13 + i * PI / 2; g.spr(A('estrela'), k.x - cx + Math.cos(a) * 13, k.y - cy - 38 - k.z + Math.sin(a) * 4); } }
    for (const e of R.guardas) if (e.est === 'tonto') for (let i = 0; i < 3; i++) { const a = T * 0.13 + i * TAU / 3; g.spr(A('estrela'), e.x - cx + Math.cos(a) * 12, e.y - cy - 42 + Math.sin(a) * 4); }
    if (R.s.po) for (let i = 0; i < 16; i++) { const x = U.mod(i * 71 + T * (0.1 + (i % 4) * 0.05) - cam.x * 0.9, W + 20) - 10, y = U.mod(i * 47 + Math.sin(T * 0.012 + i) * 14 + T * 0.06 * (i % 3) - cam.y * 0.9, H) , a = 0.3 + 0.3 * Math.sin(T * 0.03 + i * 1.7); g.rect(x, y, i % 5 === 0 ? 2 : 1, 1, R.s.po, a); }
    fx.draw(g, cx, cy); if (R.s.topo) R.s.topo(g, cx, cy); if (S.trof) { const q = S.trof; q.t++; const s = E.outBack(Math.min(1, q.t / 12)); g.sprEx(q.b, k.x - cx, k.y - cy - 46 - Math.sin(q.t * 0.1) * 2, { s: s * 1.1 }); if (q.t > 44) S.trof = null; }
    if (k.caixa && !S.rot && !S.uso && !(R.x.rxT > 0)) g.text('▼', k.x - cx, k.y - cy - 54 + Math.sin(T * 0.12) * 2, '#ffe070', { align: 'center' });
    marcas(g, cx, cy); for (const b of S.baloes) desenhaBalao(g, b, cx, cy); if (S.uso && !S.rot && !ui.busy && !ui.banners.length) rotuloUso(g, S.uso, cx, cy);
  }
  // "?" que enche conforme ele desconfia, "!" quando vê
  function marcas(g, cx, cy) {
    for (const e of R.guardas) {
      if (e.est === 'tonto' || e.est === 'cansa' || e.sumido) continue; const x = e.x - cx, y = e.y - cy - (e.alto || 50); if (x < -10 || x > W + 10) { if (e.sus > 0.1 || CACA[e.est]) { const X = x < 0 ? 9 : W - 9, Y = U.clamp(y + 26, 46, H - 14); g.disc(X, Y, 8, PAL.out); g.disc(X, Y, 7, CACA[e.est] ? '#e23040' : '#ff9a20'); g.text(CACA[e.est] ? '!' : '?', X, Y - 3, '#ffffff', { align: 'center' }); } continue; }
      if (CACA[e.est]) { const s = e.est === 'alerta' ? 1 + Math.max(0, 1 - e.t / 9) * 2.4 : 1 + Math.sin(T * 0.3) * 0.08; g.sprEx(sinal('!'), x, y, { s }); } else if (e.sus > 0.03 || e.est === 'olha' || e.est === 'investiga' || e.est === 'procura') { const b = sinal('?'), h = Math.round(b.h * (1 - U.clamp01(e.sus))); g.spr(sinal('0'), x, y); g.clip(0, Math.max(0, Math.round(y) - b.oy + h), W, H); g.spr(b, x, y); g.clip(); }
    }
  }
  const SN = {}; const sinal = c => SN[c] || (SN[c] = (() => { const b = new KA.Bmp(15, 17, 7, 14), r = c === '!' ? ['#8a1020', '#e23040', '#ff8a60'] : c === '0' ? ['#3a3448', '#5c5674', '#8a84a8'] : ['#a85008', '#ff9a20', '#ffe070']; b.roundRect(1, 0, 13, 13, 5, (x, y) => (y < 4 ? r[2] : r[1])); b.poly([[5, 12], [10, 12], [7.5, 16]], r[1]); b.text(c === '0' ? '?' : c, c === '!' ? 7 : 5, 3, '#ffffff'); if (c === '!') { b.text(c, 6, 3, '#ffffff'); } return b.outline(PAL.out); })());
  function desenhaBalao(g, b, cx, cy) { const k2 = b.t < 8 ? E.outBack(b.t / 8) : b.dur - b.t < 6 ? (b.dur - b.t) / 6 : 1, w = Math.max(...b.L.map(s => KA.font.width(s))) + 12, h = b.L.length * 10 + 7, X = b.e.x - cx, x = U.clamp(Math.round(X - w / 2), 3, W - w - 3), y = Math.max(40, Math.round(b.e.y - cy - (b.e.alto || (b.e === k ? 42 : 52)) - 14 - h)); if (X < -40 || X > W + 40) return; const rd = ui.radios[0]; if (rd && rd.t > 0 && b.e !== k && !CACA[b.e.est] && x + w > W - 232 && y + h + 6 > rd.yy && y < rd.yy + rd.h) return; const hh = Math.max(4, Math.round(h * k2)); g.rect(x + 1, y + h - hh, w - 2, hh, PAL.out); g.rect(x, y + h - hh + 1, w, hh - 2, PAL.out); g.rect(x + 1, y + h - hh + 1, w - 2, hh - 2, '#fffaf0'); const tx = U.clamp(X, x + 7, x + w - 7); g.poly([[tx - 4, y + h - 1], [tx + 4, y + h - 1], [tx, y + h + 6]], PAL.out); g.poly([[tx - 3, y + h - 2], [tx + 3, y + h - 2], [tx, y + h + 4]], '#fffaf0'); if (k2 >= 0.95) b.L.forEach((s, i) => g.text(s, x + 6, y + 5 + i * 10, '#3a2030', { shadow: null })); }
  function rotuloUso(g, u, cx, cy) { if (S.trof) return; const L = I.label('a'), t = k.esc ? 'SAIR' : u.rot, tw = KA.font.width(t), w = tw + KA.font.width(L) + 18, x = U.clamp(Math.round((u.lx === undefined ? u.x : u.lx) - cx - w / 2), 4, W - w - 4), y = U.clamp(Math.round((u.ly === undefined ? u.y - 30 : u.ly) - cy + Math.sin(T * 0.1) * 1.5), 40, H - 20); g.rect(x, y, w, 15, '#1a1024', 0.78); ui.key(g, L, x + 2, y + 1, (T >> 4) & 1); g.text(t, x + KA.font.width(L) + 13, y + 4, '#ffffff'); }
  function desenhaDica(g) { const d = S.dica; if (!d || ui.busy || ui.radios.length) return; const q = d.t < 12 ? E.outBack(d.t / 12) : 1; let w = KA.font.width(d.txt.replace(/\*/g, '')) + 14; const bs = d.botoes.map(b => (b.length === 1 && 'abc'.includes(b) ? I.label(b) : b)); for (const b of bs) w += KA.font.width(b) + 12; const x = Math.round((W - w) / 2), y = Math.round(H - 24 * q - (ui.toasts.length ? 20 * ui.toasts.length : 0)); ui.box(g, x, y, w, 21, 'escuro'); let X = x + 7; for (const b of bs) { ui.key(g, b, X, y + 4, (d.t >> 4) & 1); X += KA.font.width(b) + 12; } g.text(d.txt, X + 1, y + 7, '#ffffff'); }
  // HUD: padrão + lista de compras + olhinho (o quanto estão te vendo)
  function hud(g) {
    const bar = S.modo === 'sala' && R.gelo ? { label: 'FRIO', v: k.frio, max: 1, c: k.frio > 0.72 ? ((T >> 3) & 1 ? '#ffffff' : '#ff6a50') : '#6ac8ff' } : S.modo === 'sala' && k.disf > 0 ? { label: 'DISFARCE', v: k.disf, max: G.by(1900, 1400, 1000), c: k.disf < 240 && (T >> 3) & 1 ? '#ffffff' : '#ffbf30' } : S.modo === 'fuga' && S.f ? { label: 'SAÍDA', v: S.f.p, max: S.f.L, c: '#48c058' } : null;
    for (let y = 0; y < 32; y++) g.rect(0, y, W, 1, '#160a1e', y < 22 ? 0.84 : 0.84 * (1 - (y - 21) / 11)); ui.hud(g, { bar }); const x = 219; g.rect(x - 1, 3, 84, 17, PAL.out); g.rect(x, 4, 82, 15, '#fff6de'); g.rect(x, 4, 82, 1, '#ffffff'); g.rect(x + 47, 6, 1, 11, '#d8c098'); g.rect(x + 66, 6, 1, 11, '#d8c098');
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
    const dg = campo(gx, gy), nw = R.nw, nv = malha(), N = nv.length, HZ = 150, c0 = celLivre(k.x, k.y); if (c0 < 0 || dg[c0] > 1e8) return null; const vb = (o.vb || (k.caixa || k.mao ? 10.4 : R.gelo ? 8.4 : VB)) / 8;
    const lag = BH ? BH.lag : 0, memo = new Uint8Array(N * HZ), ps = R.guardas.map(() => []), gs = R.guardas.filter(e => !e.cego && !e.sumido && e.est !== 'tonto' && e.est !== 'cansa' && !(k.disf > 200 && !e.neide && !e.camera)), mA = o.folga === undefined ? 0.16 : o.folga, mD = o.folga === 0 ? 2 : 10;
    const VF = R.vis.filter(r => !r.solto), cx = k.caixa;
    const perigo = (c, b) => { if (b >= HZ) b = HZ - 1; const i = b * N + c; if (memo[i]) return memo[i] === 2; const x = cX(c), y = cY(c); let r = 1; for (let q = 0; q < gs.length && r === 1; q++) { const e = gs[q], ron = e.est === 'ronda'; let p = ps[q][b]; if (!p) p = ps[q][b] = ron ? pose(e, e.pt + b * 8 + lag, {}) : e.est === 'volta' && b > 25 ? pose(e, e.pt + b * 8 - 200 > e.pt ? e.pt + b * 8 - 200 : e.pt, {}) : { x: e.x, y: e.y, a: e.ang, solto: b < 40 }; const dx = x - p.x, dy = y - p.y, d = hyp(dx, dy); if (p.solto ? d < 90 : d < 17) { if (d < 17 || linhaLivre(p.x, p.y, x, y)) r = 2; continue; } if (d > alcance(e) + mD || Math.abs(U.angDiff(p.a, Math.atan2(dy, dx))) > e.ab + mA) continue; if (raio(p.x, p.y, Math.atan2(dy, dx), d, VF) >= d - 3) r = 2; } if (r === 1 && R.s.perigo && R.s.perigo(x, y, b * 8 + lag)) r = 2; memo[i] = r; return r === 2; };
    const ok = new Uint8Array(N * HZ), h = new Fila(), nos = [[c0, 0, -1]]; h.poe(dg[c0] * vb, 0); let lim = o.lim || 90000, fim = -1;
    while (h.n && lim-- > 0) { const q = h.tira(), [c, t] = nos[q], b = t >> 3; if (b >= HZ) continue; if (ok[b * N + c]) continue; ok[b * N + c] = 1; if (dg[c] < (o.r || 7)) { fim = q; break; } const add = (c2, dt) => { const t2 = t + dt, b2 = t2 >> 3; if (b2 >= HZ || ok[b2 * N + c2]) return; const pr = !(cx && c2 === c) && (perigo(c2, b2) || perigo(c2, Math.min(HZ - 1, b2 + 1))); if (pr && !o.risco && !(b < 2 && perigo(c, b))) return; nos.push([c2, t2, q]); h.poe(t2 + dg[c2] * vb + (pr ? 70 : 0), nos.length - 1); }; add(c, 8); for (const [i, j, w] of VZ) { const c2 = c + j * nw + i; if (!nv[c2] || (i && j && (!nv[c + i] || !nv[c + j * nw]))) continue; add(c2, w * vb); } }
    if (fim < 0) return null; const L = []; for (let q = fim; q >= 0; q = nos[q][2]) L.push([cX(nos[q][0]), cY(nos[q][0]), nos[q][1]]); L.reverse(); L[0][0] = k.x; L[0][1] = k.y; return { L, t0: T + lag, gx, gy, i: 0 };
  }
  const vai = (x, y, f = 1.5) => { let dx = x - k.x, dy = y - k.y; const v = {}; if (R.gelo) { dx = U.clamp(dx * 0.16, -1.2, 1.2) - k.vx; dy = U.clamp(dy * 0.16, -1.2, 1.2) - k.vy; f = 0.16; } if (dx > f) v.right = true; else if (dx < -f) v.left = true; if (dy > f) v.down = true; else if (dy < -f) v.up = true; return v; };
  function foge() { // alguém viu: corre para onde não há linha de visão
    const P = S.pf; if (P && T - P.t < 26 && hyp(P.x - k.x, P.y - k.y) > 8) return Object.assign(segueCampo(P.d), { b: true }); const da = campo(k.x, k.y), gs = R.guardas.filter(e => CACA[e.est] || e.est === 'procura' || e.est === 'olha'); let m = -1, ms = 1e9;
    for (let c = 0; c < da.length; c += 1) { if (da[c] > 260 || da[c] < 16) continue; const x = cX(c), y = cY(c); let s = da[c] * 0.6; for (const e of gs) { const d = hyp(e.x - x, e.y - y); s -= Math.min(d, 160) * 0.9; if (d < 170 && linhaLivre(e.x, e.y, x, y)) s += 130; } if (s < ms) { ms = s; m = c; } } if (m < 0) return { b: true }; S.pf = { x: cX(m), y: cY(m), t: T, d: campo(cX(m), cY(m)) }; return Object.assign(segueCampo(S.pf.d), { b: true });
  }
  function segueCampo(d) { const c = celLivre(k.x, k.y); let m = c, md = d[c]; for (const [i, j] of VZ) { const q = c + j * R.nw + i; if (R.nav[q] && d[q] < md && !(i && j && (!R.nav[c + i] || !R.nav[c + j * R.nw]))) { md = d[q]; m = q; } } return vai(cX(m), cY(m), 1); }
  // devolve a posição em que ele vai estar quando a ordem de agora fizer efeito
  let BH = null;
  function atrasado(v, mv) { const h = BH || (BH = { L: [], lag: 0, t0: 0 }); if (v) { h.L.push(v); if (h.L.length > 24) h.L.shift(); if (!h.t0 && (v.right || v.left || v.up || v.down)) h.t0 = T; return v; } if (h.t0 && !h.ok && (mv === undefined ? k.mv : mv) > 0.1) { h.ok = 1; h.lag = Math.max(0, T - h.t0 - 1); } let x = k.x, y = k.y; const s = k.caixa || k.mao ? 0.88 : 1.2; for (const q of h.lag ? h.L.slice(-h.lag) : []) { const dx = (q.right ? 1 : 0) - (q.left ? 1 : 0), dy = (q.down ? 1 : 0) - (q.up ? 1 : 0), n = dx && dy ? 0.707 : 1; x += dx * s * n; y += dy * s * n; } return { x, y, lag: h.lag }; }
  function botAnda(al) { const q = atrasado(), x0 = k.x, y0 = k.y; if (!q.lag) return atrasado(botPensa(al, 0)); k.x = q.x; k.y = q.y; const v = botPensa(al, q.lag); k.x = x0; k.y = y0; return atrasado(v); }
  function botPensa(al, lag) {
    if (!al) return {}; const d = hyp(al.x - k.x, al.y - k.y), caca = R.guardas.some(e => CACA[e.est]); if (k.esc) return caca || R.guardas.some(e => e.est !== 'ronda' && hyp(e.x - k.x, e.y - k.y) < 120) ? {} : { a: T % 9 === 0 };
    if (caca && !al.firme) { S.pl = null; return foge(); } if (d < (al.r || 5)) { S.pl = null; if (al.a) return S.uso && T % 9 === 0 ? { a: true } : {}; return al.v || {}; }
    let p = S.pl; if (p) { const t = T + lag - p.t0; while (p.i < p.L.length - 1 && p.L[p.i + 1][2] <= t) p.i++; const a = p.L[p.i], z = p.L[Math.min(p.L.length - 1, p.i + 1)], q = z[2] > a[2] ? U.clamp01((t + 2 - a[2]) / (z[2] - a[2])) : 1, x = U.lerp(a[0], z[0], q), y = U.lerp(a[1], z[1], q); if (hyp(x - k.x, y - k.y) > 15 || p.gx !== al.x || p.gy !== al.y || (p.i >= p.L.length - 1 && t > a[2] + 6)) p = S.pl = null; else return vai(x, y); }
    if (d < 12) return vai(al.x, al.y, 1); if (T < S.plE) return R.guardas.some(e => e.est === 'olha' && ve(e, k.x, k.y)) ? foge() : {}; S.pl = planeja(al.x, al.y) || planeja(al.x, al.y, { folga: 0 }); if (!S.pl) { S.plE = T + 24; if (++S.plF > 12) { S.pl = planeja(al.x, al.y, { risco: 1, folga: 0 }); S.plF = 0; } } else S.plF = 0; return {};
  }

  /* ---------------------------------------------------------
     9. ABERTURA: a planta da empresa em Mode 7
     --------------------------------------------------------- */
  let TEX = null;
  function tickIntro() { const t = ++S.it; if (t === 4) sfx('radio'); if (t === 30) ui.banner('OPERAÇÃO COXINHA', { kind: 'zoom', h: 30, t: 130, y: 74, sub: '12:07 - NÍVEL DE FOME: CRÍTICO' }); if (t === 330) sfx('whoosh'); if ((I.pressed('a') || I.pressed('start') || I.pressed('b')) && t > 20 && t < 330) { S.it = 330; ui.banners.length = 0; } if (S.it >= 376) { S.it = 376; entra(0); if (S.rot) S.iris = 0; } }
  function desenhaIntro(g) {
    const t = S.it, z = U.clamp01((t - 330) / 46), K = [[0, 256, 250, -3.3, 60, 420, -300], [130, 262, 262, -1.5, 190, 250, -70], [230, 372, 372, -0.42, 190, 130, 6], [330, 352, 206, 0, 120, 74, 10]]; let i0 = 0; while (i0 < 2 && t > K[i0 + 1][0]) i0++; const q0 = U.smooth(U.clamp01((t - K[i0][0]) / (K[i0 + 1][0] - K[i0][0]))), V = K[i0].map((v, i) => U.lerp(v, K[i0 + 1][i], q0)), [, px, py, ang] = V, r = V[4] * (1 - z * 0.75), al = V[5] * (1 - z * 0.84);
    const c = g.cam7({ x: px - Math.sin(ang) * r, y: py + Math.cos(ang) * r, z: al, ang, hor: V[6] - z * 40, f: 200 }); g.clear('#04102c'); g.mode7(TEX, c, { wrap: false, out: '#04102c', fog: { c: '#04102c', near: 260, far: 620, max: 0.95 } });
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
    luzC: '#ffb400', gente: ['arlindo', 'juca', 'dita'], po: '#fff4c8', vales: [[104, 130], [124, 130], [144, 130], [196, 170], [216, 190], [236, 204], [304, 104], [328, 104], [352, 104], [456, 104], [480, 104], [380, 214], [494, 200], [740, 200], [776, 192], [816, 196], [850, 196], [884, 196], [916, 184], [992, 140]],
    monta() {
      porta(48, 80, 'porta:corredor'); porta(968, 80, 'porta:corredor', { para: 1, pode: () => (S.cox & 1 ? null : 'Sem a COXINHA eu não saio daqui!') }); R.ponto = { x: 112, y: 100 };
      const M = n => R.movs.filter(m => m.nome === n); M('mesaA').forEach(m => refugio(m)); M('mesaB').forEach(m => refugio(m)); refugio(M('armario')[0], { alt: 'm:armario1', y: 100, r: 20, ly: 34 }); refugio(M('carrinho')[0], { alt: 'm:carrinho1' });
      vasculha(M('vasoB')[0], 42, 100, 5, 'Achei! A verba do cafezinho.'); vasculha(M('lixeira')[0], 212, 104, 2, 'Um relatório de 2014. E vales!'); vasculha(M('lixeira')[1], 754, 104, 0, 'Pão de queijo no lixo? Que desperdício!', { item: 'pao' });
      poca(774, 212, 24, 9); guarda({ tipo: 'arlindo', x: 404, y: 176, a: 180, olho: G.by(0.85, 0.75, 0.95), alc: G.by(74, 82, 96), cmds: [['olha', 180, 120], ['olha', 90, 60], ['olha', 0, 130], ['olha', -90, 76]], papo: ['Ninguém passa. Só com META.', 'Hoje o feijão tá um espetáculo.', 'Eu bati a meta em 2009.'] });
      guarda({ tipo: 'juca', x: 572, y: 108, a: 0, olho: G.by(0.85, 0.75, 0.95), alc: G.by(74, 82, 96), cmds: [['ir', 736, 108], ['olha', 90, 40], ['ir', 736, 188], ['olha', 180, 30], ['ir', 572, 188], ['olha', -90, 40], ['ir', 572, 108], ['olha', 0, 30]] });
      guarda({ tipo: 'dita', x: 858, y: 112, a: 90, olho: 0.72, cmds: [['olha', 90, 110], ['olha', 136, 70], ['olha', 90, 40], ['olha', 38, 80], ['olha', -90, G.by(260, 215, 175), 'come']], papo: ['Só mais uma... controle de qualidade.', 'Essa aqui tava torta. Nhac.'] });
      coxinha(0, 890, 95, { z: 16, ux: 904, uy: 102, r: 17 });
    },
    chega(o) { if (!o.volta) { ui.say([['bia', 'malandro', 'Kinhu, tá na escuta? Entrou pela porta dos *fundos*. Ninguém te viu.'], ['kinhu', 'malandro', 'Eu nem respiro. Só minha barriga que ronca.'], ['bia', 'normal', 'Na lista: *3 coxinhas*, o *pudim VIP* e uma *garrafa térmica*. Vai na ponta do pé!']], { id: 'f4-ini' }); dica('andar', ['◄▲▼►'], 'anda na *ponta do pé* (sem barulho)', () => k.x > 180); } },
    tick() {
      if (k.x > 200 && k.x < 300) radio('cone', 'A *luz amarela* é o que ele enxerga. Balcão tapa a visão: espera ele *virar* e passa!');
      if (k.x > 300 && k.x < 500) dica('esc', ['a'], 'perto de mesa ou armário: *esconde*', () => k.esc || k.x > 520, 420); if (k.x > 516 && k.x < 600) { radio('ass', 'Esse faz ronda. *Assobia* que ele vem ver o que é... e você sai pelo outro lado!'); dica('assobio', ['c'], '*assobia* e atrai o cozinheiro', () => k.assobT > 0 || k.x > 780, 600); }
      if (k.x > 800 && k.y < 150 && !R.x.ronco) { R.x.ronco = 1; sfx('groan'); balao(k, 'RONC... Barriga, agora NÃO!', 100); fx.shake(1.4, 16); }
      if (k.x > 716) { radio('est', 'A estufa! Espera *atrás do balcão*. Quando ela virar para *beliscar*, chega de ladinho e pega!'); dica('correr', ['b'], 'corre, mas faz *barulho* (o anel laranja)', () => k.corre || S.cox & 1, 420); }
    },
    alvo: () => (!(S.cox & 1) ? { x: 906, y: 103, r: 5, a: true } : { x: 968, y: 88, r: 6, v: { up: true } }),
  });

  /* ---------- sala 1: depósito (caixa de papelão, batatinha frita 1-2-3 e o RAIO-X) ---------- */
  sala('deposito', 'DEPÓSITO', 'aqui até a caixa bate ponto', {
    w: 60, h: 19, tema: 'deposito', vazio: [[1, 5, 58, 12]], muro: [[17, 5, 1, 6], [40, 5, 1, 2], [40, 9, 1, 5], [40, 16, 1, 1]],
    dec: [['zelo', 186, 44], ['avisos', 214 + 96, 36], ['extintor', 376, 46], ['relogio', 410, 38], ['chefeMes', 470, 36], ['cano', 540, 44], ['prat', 806, 42], ['extintor', 880, 46]],
    luz: [[172, 120, 60, 40, '#ffe0a0', 0.22], [440, 224, 110, 44, '#ffe0a0', 0.18], [816, 176, 80, 54, '#ffe0a0', 0.24]],
    movs: [['pilha', 152, 98], ['barril', 244, 97], ['caixaOvo', 20, 152], ['sacos', 20, 268], ['caixa', 48, 214], ['caixa', 104, 214], ['engradado', 150, 262], ['caixaG', 196, 268], ['caixa', 206, 252],
      ['estA', 304, 170], ['estB', 368, 170], ['estC', 432, 170], ['estA', 496, 170], ['palete', 304, 98], ['barril', 350, 95], ['caixaG', 352, 214], ['pilha', 430, 268], ['caixaG', 512, 224], ['sacoF', 308, 268], ['engradado', 582, 268], ['caixaOvo', 556, 94],
      ['tunel', 628, 146], ['estB', 736, 94], ['mesaFiscal', 792, 172], ['empilhadeira', 790, 262], ['barril', 662, 97], ['sacos', 868, 268], ['caixa', 890, 250], ['barril', 860, 94], ['caixaG', 664, 268]],
  }, {
    gente: ['nivaldo'], pre: ['raiox', 'caixaK', 'esteira', 'chave'], po: '#d8c8a0', vales: [[196, 118], [216, 124], [236, 130], [256, 210], [326, 126], [356, 126], [386, 126], [416, 126], [446, 126], [476, 126], [330, 236], [410, 196], [420, 230], [490, 236], [566, 200], [680, 176], [680, 196], [750, 128], [850, 150], [850, 220], [750, 236]],
    som: ['fridge', 0.15],
    monta() {
      const X = R.x, M = n => R.movs.filter(m => m.nome === n); porta(48, 80, 'porta:corredor'); porta(912, 80, 'porta:deposito', { para: 2, pode: () => (S.chave ? null : 'Trancada! A chave está na mesa do fiscal.') }); R.ponto = { x: 112, y: 100 };
      R.usos.push({ x: 172, y: 106, r: 24, rot: 'VESTIR CAIXA', lx: 172, ly: 26, pode: () => !k.caixa, faz() { vesteCaixa(); M('pilha')[0].treme = 12; dica('caixa', ['b'], '*tira* a caixa. No facho de luz: *PARADO*!', () => !k.caixa, 520); } });
      // tem uma caixa que não é bem uma caixa...
      X.moita = { x: 84, y: 214, q: 0, t: S.am & 1 }; R.sol.push({ x: 72, y: 202, w: 24, h: 12 }); R.vis.push({ x: 72, y: 202, w: 24, h: 12 }); if (!(S.am & 1)) R.usos.push({ x: 84, y: 222, r: 24, rot: 'CUTUCAR', lx: 84, ly: 158, faz(u) { u.off = true; X.moita.t = 1; X.papo = KA.co(function* () { const m = X.moita; m.alto = 44; balao(m, 'Shhh! Eu sou do TI.', 90); yield 100; balao(m, 'Entrei aqui pra fugir de uma reunião... em 2016.', 130); yield 140; balao(m, 'Toma. E você não me viu! Te devo uma.', 110); S.am |= 1; if (!G.hasSticker(0)) solta('figurinha', 84, 240, { n: 0 }); else chuva(84, 226, 5); yield 90; }); } });
      X.niv = guarda({ tipo: 'nivaldo', x: 612, y: 206, a: 0, alc: G.by(150, 184, 206), ab: G.by(15, 18, 20) * RAD, cmds: [['olha', 0, 84, 'para', 'Batatinha frita...'], ['olha', 0, 48, 'para', 'Um...'], ['olha', 0, 48, 'para', 'Dois...'], ['olha', 0, 12, 'para', 'TRÊS!'], ['olha', 180, 156, 'olha']], falaT: 1e9 });
      guarda({ tipo: 'juca', x: 330, y: 128, a: 0, cmds: [['ir', 580, 128], ['olha', 0, 50], ['ir', 330, 128], ['olha', 180, 60]], papo: ['Estoque: 40 caixas, 0 respostas.', 'Essa sala me dá arrepio.'] });
      guarda({ tipo: 'dita', x: 706, y: 240, a: 180, cmds: [['olha', 180, 150], ['olha', 90, 150, 'come', 'Nhac. Inspeção de banana.']], papo: ['Ninguém entra pela porta dos fundos.'] });
      guarda({ tipo: 'arlindo', x: 736, y: 200, a: 0, cmds: [['ir', 880, 200], ['olha', -90, 20], ['ir', 880, 122], ['olha', 180, 40], ['ir', 736, 122], ['olha', 90, 30], ['ir', 736, 200], ['olha', 0, 30]] });
      R.usos.push({ x: 816, y: 182, r: 18, rot: 'PEGAR CHAVE', lx: 816, ly: 124, pode: () => !S.chave, faz() { S.chave = true; comemora(A('chave')[0], 'CHAVE DA CÂMARA FRIA!'); } });
      R.usos.push({ x: 786, y: 232, r: 20, rot: 'BUZINAR', lx: 800, ly: 190, faz(u) { u.off = true; X.buz = 240; sfx('horn'); barulho(808, 250, 250, { forte: true, demora: 200 }); balao(k, 'FOOOM! Ops.', 60); } });
      vasculha(M('barril')[0], 252, 104, 4, 'Barril de... reunião? Não, de vales.'); vasculha(M('estB')[1], 768, 102, 5, 'Material de escritório: 1 vale por página.');
    },
    chega(o) { if (!o.volta) radio('caixa', '*Caixa de papelão!* Ninguém nesta empresa olha para uma caixa. Veste a da pilha!'); dica('veste', ['a'], 'perto da pilha: *veste a caixa*', () => k.caixa || k.x > 300, 900); },
    tick() {
      const X = R.x, n = X.niv; if (X.papo && X.papo.update()) X.papo = null; if (X.buz > 0) X.buz--;
      if (k.x > 262 && k.x < 330) radio('batata', 'O fiscal está *brincando em serviço*! Anda enquanto ele conta. Virou? Vira *estátua*.');
      // caixa parada no facho: ele conta como estoque
      if (k.caixa && k.mv < 0.25 && n.est === 'ronda' && ve(n, k.x, k.y - 2)) { X.ct = (X.ct || 0) + 1; if (X.ct % 100 === 36) balao(n, ['Caixa cento e doze...', 'Cento e treze...', 'Essa eu já contei?', 'Caixa bonita, essa.'][Math.floor(X.ct / 100) % 4], 80); }
      // esteira: leva para dentro da máquina. sem caixa, a máquina reclama
      if (k.y > 111 && k.y < 147 && k.x > 592 && k.x < 704 && !S.rot && !k.esc) { k.ex = 0.42;  }
      const dentro = Math.abs(k.x - 648) < 18 && k.y > 111 && k.y < 147; if (dentro && !k.caixa) { k.ex = -2.6; if (!(X.al > 0)) { X.al = 150; sfx('buzz'); fx.shake(2, 14); barulho(648, 128, 240, { forte: true, cor: '#ff5a48' }); balao({ x: 648, y: 130, alto: 44 }, 'ISSO NÃO É UMA CAIXA!', 120); } }
      if (X.al > 0) X.al--; if (dentro && k.caixa) { if (!X.rx) { X.rx = 1; sfx('laser'); } X.rxT = 80; } else if (X.rxT > 0) X.rxT--;
    },
    piso(g, cx, cy) { for (let i = 0; i < 7; i++) g.spr(A('esteira')[(T >> 2) & 3], 592 + i * 16 - cx, 111 - cy); },
    lista(g, cx, cy) { const m = R.x.moita, pe = m.t ? 5 : hyp(k.x - m.x, k.y - m.y) > 54 && (T >> 5) % 6 < 2 ? 5 : 0; bota(214, A('caixaK')[pe], m.x - cx + (m.t && T & 4 ? 1 : 0), 213 - cy); if (!S.chave) { botaF(172.4, () => g.disc(816 - cx, 146 - cy, 12 + Math.sin(T * 0.1) * 1.5, '#ffe890', { blend: 'add', alpha: 0.35 })); bota(172.5, A('chave')[(T >> 3) % 8], 816 - cx, 147 - cy + Math.sin(T * 0.08) * 1.5); } if (R.x.buz > 0 && (T >> 3) & 1) botaF(263, () => g.disc(800 - cx, 214 - cy, 16, '#ffd060', { blend: 'add', alpha: 0.5 })); },
    topo(g, cx, cy) { const X = R.x; if (X.al > 0 && (X.al >> 3) & 1) g.rectBlend(628 - cx, 90 - cy, 40, 58, '#ff2010', 'add', 0.4); if (X.rxT > 0) { const x = U.clamp(570 - cx, 6, W - 170), y = U.clamp(34 - cy, 40, 60); ui.box(g, x, y, 162, 50, 'escuro'); g.spr(A('raiox')[(T >> 3) & 1], x + 5, y + 5); g.rectBlend(x + 5, y + 5 + ((T * 1.2) % 38), 48, 2, '#8af4ff', 'add', 0.6); ['CONTEÚDO:', '1 FUNCIONÁRIO', 'e 1 coxinha', '(FRÁGIL)'].forEach((s, i) => g.text(s, x + 60, y + 6 + i * 10, i === 1 ? '#ffe070' : '#8af4ff', { max: (80 - X.rxT) * 1.4 + 6 - i * 9 + (X.rxN || 0) })); X.rxN = Math.min(60, (X.rxN || 0) + 1); } },
    alvo() { if (!k.caixa && k.x < 300) return { x: 172, y: 106, a: true }; if (k.x < 590) return { x: 594, y: 130, r: 6 }; if (k.x < 712) return { x: 718, y: 130, r: 4 }; if (!S.chave) return { x: 816, y: 182, a: true }; return { x: 912, y: 88, r: 6, v: { up: true } }; },
  });

  /* ---------- sala 2: câmara fria (escorrega, congela, pinguim clandestino) ---------- */
  const QUENTE = [[176, 112], [444, 262], [644, 102]]; // aquecedores
  sala('fria', 'CÂMARA FRIA', '18 abaixo de zero, zero cobertor', {
    w: 56, h: 19, tema: 'fria', vazio: [[1, 5, 54, 12]], muro: [[18, 5, 1, 6], [36, 11, 1, 6]],
    dec: [['termo', 84, 40], ['casaco', 216, 34], ['cano', 326, 40], ['cano', 390, 40], ['extintor', 518, 46], ['dutoW', 688, 42], ['dutoW', 768, 42], ['regra', 540, 44]],
    luz: [[176, 116, 70, 46, '#ffb060', 0.42], [444, 258, 70, 40, '#ffb060', 0.42], [644, 108, 70, 46, '#ffb060', 0.42]],
    movs: [['aquecedor', 164, 110], ['freezer', 20, 150], ['freezer', 150, 268], ['freezer', 200, 268], ['caixaG', 246, 268],
      ['freezer', 400, 190], ['freezer', 448, 190], ['aquecedor', 432, 266], ['estGelo', 400, 94], ['estGelo2', 464, 94], ['caixa', 310, 268], ['engradado', 540, 266],
      ['aquecedor', 632, 98], ['estGelo', 700, 170], ['estGelo2', 764, 170], ['freezer', 600, 268], ['freezer', 650, 268], ['caixaG', 740, 268], ['barril', 850, 266]],
  }, {
    gelo: true, som: ['fridge', 0.5], gente: ['osmar'], pre: ['borda', 'nevoa', 'pend', 'ping', 'trilho', 'bloco', 'picole'],
    po: '#ffffff', vales: [[90, 176], [120, 190], [200, 200], [230, 220], [260, 236], [330, 160], [372, 130], [372, 250], [520, 220], [556, 120], [610, 200], [680, 236], [760, 236], [850, 200], [850, 150]],
    monta() {
      const X = R.x; porta(48, 80, 'porta:deposito'); porta(840, 80, 'porta:fria', { para: 3, pode: () => (k.mao ? 'Com as mãos cheias não dá pra abrir!' : S.cox & 2 ? null : 'Falta a COXINHA congelada!') }); R.ponto = { x: 112, y: 100 };
      X.osmar = guarda({ tipo: 'osmar', x: 344, y: 142, a: 0, alto: 48, cmds: [['ir', 552, 142], ['olha', 90, 40], ['ir', 552, 236], ['olha', 180, 30], ['ir', 344, 236], ['olha', -90, 50], ['ir', 344, 142], ['olha', 0, 30]], papo: ['Casaco tem um só. E é MEU.', 'Picanha, meu amor...', 'Aqui dentro o tempo congela mesmo.', 'Brrr... bênção de ar.'] });
      // carnes no trilho: tapam a visão e empurram quem estiver na frente
      X.carne = []; for (let i = 0; i < 4; i++) { const r = { x: 0, y: 200, w: 20, h: 8, solto: true }; R.vis.push(r); X.carne.push(r); }
      // a segunda coxinha está dentro de um bloco de gelo
      if (!(S.cox & 2)) { X.bloco = pegavel({ x: 336, y: 108, b: A('bloco')[0], ox: 12, rot: 'PEGAR BLOCO', som: 'freezer', gelo: 1, q: 0 }); for (const [x, y] of QUENTE) R.usos.push({ x, y: y + 6, r: 40, rot: 'DERRETER AQUI', mao: true, lx: x, ly: y - 46, pode: () => k.mao === X.bloco, faz: larga }); }
      // pinguim
      // (quem já foi efetivado continua efetivado, mesmo se o Kinhu for pego depois)
      X.ping = { x: 84, y: 236, a: 0, q: 0, alto: 34 }; if (S.am & 2) X.feliz = 1; else { R.sol.push(X.pr = { x: 76, y: 230, w: 16, h: 8 }); X.peixe = pegavel({ x: 548, y: 236, b: A('peixe'), rot: 'PEGAR PEIXE', som: 'splash' }); }
      R.usos.push({ x: 84, y: 244, r: 26, rot: 'CONVERSAR', lx: 84, ly: 190, pode: () => !X.feliz, faz() { balao(X.ping, rng.pick(['Quén! (tradução: PEIXE.)', 'Quén quén. (Tô no estágio desde 2021.)', 'Quén? (O RH não sabe de mim.)']), 120); sfx('huh', { rate: 1.7 }); } });
      R.usos.push({ x: 84, y: 244, r: 28, rot: 'DAR O PEIXE', mao: true, lx: 84, ly: 190, pode: () => X.peixe && k.mao === X.peixe, faz() { k.mao = null; X.feliz = 1; S.am |= 2; R.sol.splice(R.sol.indexOf(X.pr), 1); R.nav = null; sfx('gulp'); balao(X.ping, 'QUÉN! (Efetivado!)', 120); fx.burst(84, 214, { n: 12, kind: 'star', cols: ['#ffe070', '#ffffff'] }); if (!G.hasSticker(1)) solta('figurinha', 116, 240, { n: 1 }); else chuva(84, 236, 5); } });
      const g = { nome: 'gelado', x: 262, y: 96, w: 0, d: 0, b: A('gelado'), ax: 0, ay: 0 }; R.movs.push(g); R.sol.push({ x: 252, y: 88, w: 20, h: 8 }); R.usos.push({ x: 262, y: 104, r: 18, rot: 'OLHAR', lx: 262, ly: 22, faz(u) { u.off = true; balao(k, 'Funcionário congelado. Ainda bate ponto.', 130); if (!pegos.has('gel')) { pegos.add('gel'); chuva(262, 100, 4); } } });
      vasculha(R.movs[1], 44, 158, 0, 'Pão de queijo congelado. Ainda é pão de queijo.', { item: 'pao', alt: 30 });
    },
    chega(o) { if (!o.volta) radio('frio', 'Aqui o chão *escorrega* e você congela! Fica perto dos *aquecedores* quando a barra encher.'); },
    tick() {
      const X = R.x, q = QUENTE.some(([x, y]) => hyp(k.x - x, k.y - y) < 48), an = k.frio; if (S.rot) return;
      k.frio = U.clamp01(k.frio + (q ? -1 / 100 : (k.mao && k.mao.gelo ? 1.7 : 1) / (G.by(38, 29, 22) * 60))); if (an < 0.72 && k.frio >= 0.72) { sfx('warning'); balao(k, 'T-t-tô c-c-congelando!', 90); } if (k.frio >= 1 && k.inv > 0) k.frio = 0.99; /* piscando não congela: senão o bloco sumia da mão */ if (k.frio >= 1) { k.gelado = true; k.mao = null; sfx('freezer'); pego(null, { how: 'frio', som: 'glass', pow: 'PICOLÉ!' }); return; }
      if (q && k.frio > 0.05 && T % 9 === 0) fx.add({ x: k.x + rng.range(-9, 9), y: k.y - 6, vy: -0.7, kind: 'dot', c: '#ffb060', size: 2, life: 26, add: true }); if (T % 74 === 0) fx.smoke(k.x + Math.cos(k.ang) * 8, k.y - 22, { n: 2, vx: Math.cos(k.ang) * 0.5, vy: -0.2, c: '#e8f8ff', size: 3, life: 30 });
      for (let i = 0; i < 4; i++) { const c = X.carne[i], x = 304 + ((R.t * 0.5 + i * 68) % 272); c.px = x; c.x = x - 10; c.off = x < 312 || x > 568; if (!k.esc && Math.abs(k.x - x) < 15 && Math.abs(k.y - 204) < 8) { k.ex = 0.9; k.vx = Math.max(k.vx, 0.6); if (!(X.bumbo > R.t)) { X.bumbo = R.t + 160; sfx('bump'); balao(k, rng.pick(['Licença, dona picanha.', 'Opa! Desculpa, costela.', 'Tapa de alcatra!']), 80); } } }
      // ventiladores do teto: avisam (50 ticks) e sopram
      const v = R.t % 330; X.v = v > 230 ? (v < 280 ? 1 : 2) : 0; if (v === 231 && k.x > 590) sfx('wind', { vol: 0.5 }); if (X.v) for (const vx of [701, 781]) { if (T % (X.v === 1 ? 7 : 2) === 0) fx.add({ x: vx + rng.range(-20, 20), y: 82, vy: X.v === 1 ? 1.2 : 4.6, kind: 'streak', c: '#e8fbff', size: 7, life: X.v === 1 ? 14 : 34, add: true }); if (X.v === 2 && Math.abs(k.x - vx) < 24 && !(k.y > 170 && k.y < 216 && k.x > 700 && k.x < 812)) { k.ey = 1.1; k.frio = Math.min(1, k.frio + 0.0012); } }
      // o bloco derrete quando fica perto de um aquecedor
      const b = X.bloco; if (b && !b.fora && !(S.cox & 2)) { if (b.q >= 0 && QUENTE.some(([x, y]) => hyp(b.x - x, b.y - y) < 54)) { b.q++; b.u.off = true; b.b = A('bloco')[Math.min(3, Math.floor(b.q / 48))]; if (b.q % 10 === 0) { fx.add({ x: b.x + rng.range(-8, 8), y: b.y - 6, vy: 0.5, g: 0.05, kind: 'dot', c: '#8ad8ff', size: 2, life: 18 }); fx.smoke(b.x, b.y - 24, { n: 1, vy: -0.5, c: '#ffffff', size: 4, life: 30 }); } if (b.q % 40 === 0) sfx('sizzle', { vol: 0.4 }); if (b.q > 180) { b.fora = true; b.u.off = true; sfx('glass'); fx.burst(b.x, b.y - 14, { n: 16, cols: ['#ffffff', '#a8e8ff', '#6ac0f0'], spd: 2.6 }); fx.ring(b.x, b.y - 12, 36, '#ffe070', 20); X.cox = coxinha(1, b.x, b.y, { r: 24 }); } } }
      if (X.feliz) { const p = X.ping, d = hyp(k.x - p.x, k.y - p.y); p.an = 0; if (d > 30 && linhaLivre(p.x, p.y, k.x, k.y)) { p.a = Math.atan2(k.y - p.y, k.x - p.x); p.vx = (p.vx || 0) * 0.95 + Math.cos(p.a) * 0.08; p.vy = (p.vy || 0) * 0.95 + Math.sin(p.a) * 0.08; p.an = 1; } else { p.vx = (p.vx || 0) * 0.95; p.vy = (p.vy || 0) * 0.95; } if (!corpo(p.x + p.vx, p.y)) p.x += p.vx; else p.vx *= -0.5; if (!corpo(p.x, p.y + p.vy)) p.y += p.vy; else p.vy *= -0.5; }
      if (!(S.cox & 2)) { if (k.x > 312 && k.x < 420) radio('bloco', 'Tem uma *coxinha congelada* no canto! Leva o bloco até um *aquecedor*. Depressa: gelo na mão esfria o dobro.'); }
    },
    piso(g, cx, cy) { for (const [x, y] of QUENTE) g.oval(x - cx, y + 4 - cy, 46 + Math.sin(T * 0.12) * 2, 26 + Math.sin(T * 0.12), '#ff8a30', { blend: 'add', alpha: 0.13 }); for (let x = 296; x < 584; x += 16) { const X = x - cx; if (X > -16 && X < W && x > 303 && x < 576) g.spr(A('trilho'), X, 176 - 30 - cy); } },
    lista(g, cx, cy) {
      const X = R.x; for (let i = 0; i < 4; i++) { const c = X.carne[i], x = c.px || 0; if (c.off) continue; F.sombra(g, x - cx, 206 - cy, 9, 3); bota(206, A('pend')[i], x - cx + Math.sin(T * 0.06 + i) * 1.2, 170 - cy); }
      const p = X.ping, f = A('ping'), y = p.a ? F.foto5(p.a) / 45 : 0, fl = p.a ? F.vira : false; F.sombra(g, p.x - cx, p.y - cy, 7, 3); bota(p.y + 0.2, X.feliz && !p.an ? f.feliz[(T >> 3) & 1] : f.and[y][p.an ? (T >> 3) & 1 : 0], p.x - cx, p.y - cy, fl);
      for (const m of R.movs) if (m.nome === 'aquecedor') m.b = F.mv((T >> 3) & 1 ? 'aquecedor' : 'aquecedor1');
    },
    topo(g, cx, cy) {
      const bl = R.x.bloco; if (bl && !bl.fora && bl.q > 0 && bl.q <= 180) { const x = bl.x - cx - 17, y = bl.y - cy - 46; g.rect(x - 1, y - 1, 36, 7, PAL.out); g.rect(x, y, 34, 5, '#3a4a70'); g.rect(x, y, Math.round(34 * bl.q / 180), 5, (T >> 3) & 1 ? '#ffb040' : '#ffd070'); g.text('DERRETENDO', x + 17, y - 10, '#ffffff', { align: 'center' }); } const n = A('nevoa'); g.layer(n, cx * 1.15 + T * 0.35, 96 - cy, { alpha: 0.2, blend: 'add', h: 96, wrapY: false }); g.layer(n, cx * 1.3 - T * 0.22, 178 - cy, { alpha: 0.22, blend: 'add', h: 96, wrapY: false }); if (k.frio > 0.12) { const b = A('borda'), li = k.frio * 0.74, fb = g.fb, mix = g.mixPx; for (let i = 0; i < b.i.length; i++) { const d = li - b.q[i]; if (d > 0) { const p = b.i[i]; fb[p] = mix(fb[p], b.c[i], d > 0.1 ? 190 : 60 + d * 1300); } } }
    },
    alvo() { const X = R.x; if (!(S.cox & 2)) { if (X.cox) return { x: X.cox.x, y: X.cox.y + 10, a: true, r: 8 }; if (k.mao) return { x: 644, y: 122, a: true, r: 12 }; if (X.bloco.q > 0) return { x: 660, y: 126, r: 8 }; return { x: 340, y: 120, a: true, r: 8 }; } return { x: 840, y: 88, r: 6, v: { up: true } }; },
  });

  /* ---------- sala 3: cozinha principal (vapor, chapas, luz, micro-ondas, disfarce, Dona Neide) ---------- */
  const CHAPAS = [[424, 232, 0], [460, 232, 120], [496, 232, 0], [532, 232, 120], [568, 232, 0]], calor = (c, t) => { const q = (t + c[2]) % 240; return q < 104 ? 0 : q < 134 ? 1 : q < 164 ? 2 : 3; };
  const DISF = () => G.by(1900, 1400, 1000);
  sala('cozinha', 'COZINHA PRINCIPAL', 'território da Dona Neide', {
    w: 66, h: 21, tema: 'cozinha', vazio: [[1, 5, 64, 14]], muro: [[20, 5, 1, 6], [43, 12, 1, 7]],
    dec: [['facas', 150, 40], ['luzQ', 236, 40], ['toalhas', 272, 42], ['vapor', 344, 36], ['coifa', 420, 32], ['coifa', 488, 32], ['relogio', 594, 38], ['cano', 640, 40], ['monta', 740, 40], ['alavanca', 782, 48], ['panelas', 822, 38], ['chefeMes', 904, 38], ['vipPlaca', 1002 - 60, 12]],
    luz: [[844, 214, 70, 44, '#ffe8a0', 0.4], [170, 196, 100, 60, '#fff0c0', 0.16], [500, 150, 150, 50, '#ffd0a0', 0.14]],
    movs: [['pia', 176, 98], ['mesao', 120, 208], ['bancD', 24, 298], ['barril', 84, 300], ['sacoF', 20, 160], ['bancE', 200, 300], ['carrinho', 262, 298],
      ['forno', 352, 98], ['fogaoA', 424, 100], ['fogaoB', 488, 100], ['micro', 566, 98], ['geladeira', 632, 94], ['fogaoC', 400, 214], ['bancA', 464, 214], ['bancB', 528, 214], ['cabide', 350, 296], ['placaPiso', 712, 118], ['bancC', 420, 300], ['fogaoA', 488, 300], ['carrinho', 610, 300],
      ['bancCox', 820, 212], ['bancB', 720, 98 + 90], ['fogaoB', 900, 214], ['carrinho', 716, 298], ['bancE', 780, 300], ['geladeira', 852, 94], ['banc', 940, 300], ['carrinho', 996, 298], ['barril', 1012, 98]],
  }, {
    som: ['fridge', 0.12], gente: ['neide'], pre: ['chapa', 'chama', 'vapor', 'micro', 'm:cabide1'],
    vales: [[60, 150], [60, 190], [150, 240], [180, 240], [260, 150], [280, 220], [360, 150], [400, 150], [440, 150], [480, 150], [620, 200], [640, 280], [790, 130], [880, 130], [1000, 180], [1000, 230]],
    monta() {
      const X = R.x, M = n => R.movs.filter(m => m.nome === n); porta(48, 80, 'porta:fria'); X.vip = porta(984, 80, 'porta:cozinha', { para: 4, pode: () => (conta() < 3 ? 'Ainda falta coxinha na lista!' : k.disf > 0 ? null : 'SÓ CHEF ENTRA. Preciso de um disfarce... ou de um elevador.') }); R.ponto = { x: 112, y: 100 };
      guarda({ tipo: 'juca', x: 104, y: 160, a: 0, v: 0.8, cmds: [['ir', 236, 160], ['olha', 90, 30], ['ir', 236, 226], ['olha', 180, 30], ['ir', 104, 226], ['olha', -90, 40], ['ir', 104, 160], ['olha', 0, 30]], papo: ['Mise en place... mise en place...', 'Já pus sal? Pus. Já pus sal? Pus.', 'Cortei a cebola. Ou ela me cortou.'] });
      guarda({ tipo: 'arlindo', x: 390, y: 138, a: 0, cmds: [['ir', 640, 138], ['olha', 90, 50], ['olha', 180, 20], ['ir', 390, 138], ['olha', -90, 60], ['olha', 0, 20]], papo: ['Cinco minutos no fogo. Ou cinquenta.', 'Quem pediu ovo?'] });
      guarda({ tipo: 'dita', x: 650, y: 256, a: 180, cmds: [['olha', 180, 130], ['olha', -90, 50], ['olha', 90, 140, 'come', 'Nhac. Esse bolo tava torto.']] });
      // Dona Neide: rápida e imprevisível (sorteia a próxima parada)
      const rn = U.rng(77), P = [[770, 128], [980, 128], [980, 246], [780, 246], [868, 246], [730, 246], [868, 132]]; let ult = 0; X.neide = guarda({ tipo: 'neide', neide: true, x: 868, y: 246, a: 180, h: 48, alto: 56, v: 0.98, vp: G.by(1.7, 1.92, 2.08), alc: G.by(88, 102, 116), ab: G.by(24, 28, 32) * RAD, vento: G.by(26, 19, 14), giro: 0.09, papo: ['Hmm. Cheiro de estagiário.', 'Essa coxinha é pra diretoria!', 'Quem roubar, vira recheio.', 'Meu rolo tá com saudade de alguém.'], prox(e) { let i; do i = rn.int(P.length); while (i === ult); ult = i; const a = [0, 90, 180, -90][rn.int(4)]; e.fila.push(['via', P[i][0], P[i][1], [['olha', a, 34 + rn.int(40)], ['olha', a + (rn() < 0.5 ? 90 : -90), 26 + rn.int(30)]]]); } });
      poca(726, 152, 20, 9); coxinha(2, 844, 196, { z: 12, ux: 844, uy: 222, r: 22 });
      X.micro = M('micro')[0]; X.micro.b = A('micro')[0]; R.usos.push(X.uMicro = { x: 582, y: 106, r: 20, rot: 'LIGAR MICRO-ONDAS', lx: 582, ly: 36, pode: () => !(X.mt > 0), faz() { X.mt = 260; sfx('switch'); balao(k, 'Pipoca de 4 segundos. Corre!', 90); } });
      R.usos.push({ x: 490, y: 110, r: 19, rot: 'DESLIGAR EXAUSTOR', lx: 490, ly: 34, pode: () => !(X.exa > 0), faz() { X.exa = G.by(960, 780, 600); sfx('switch'); sfx('sizzle'); fx.shake(1, 8); for (const e of R.guardas) if (e.est === 'ronda') balao(e, rng.pick(['QUEM DESLIGOU O EXAUSTOR?!', 'Virou sauna!', 'Cadê a minha mão?!', 'Não tô vendo a panela!']), 90); ui.toast('SAUNA GRÁTIS! O vapor esconde você.', { t: 140 }); } });
      R.usos.push({ x: 249, y: 94, r: 20, rot: 'APAGAR A LUZ', lx: 249, ly: 24, pode: () => !(X.blecaute > 0), faz() { X.blecaute = G.by(900, 720, 560); sfx('switch'); fx.shake(1, 8); for (const e of R.guardas) balao(e, rng.pick(['QUEM APAGOU?!', 'Ué, cadê a luz?', 'Não paguei a conta?']), 90); const j = R.guardas.filter(e => e.est === 'ronda' && !e.neide).sort((a, b) => hyp(a.x - 249, a.y - 94) - hyp(b.x - 249, b.y - 94))[0]; if (j) X.eletr = j; dica('escuro', ['◄▲▼►'], 'no escuro eles enxergam *bem menos*', null, 320); } });
      const cab = M('cabide')[0]; R.usos.push({ x: 356, y: 302, r: 24, rot: 'VESTIR DISFARCE', lx: 356, ly: 236, pode: () => !(k.disf > 0) && !(X.cabT > 0), faz() { k.disf = DISF(); X.cabT = 1; cab.b = A('m:cabide1'); sfx('zip'); fx.burst(k.x, k.y - 22, { n: 14, cols: ['#ffffff', '#ffe070', '#d0dae8'] }); k.an = 'pega'; k.anT = 26; ui.toast('CHEF KINHU! (o bigode é cola em bastão)', { t: 150 }); radio('disf', 'Perfeito! Os cozinheiros caem. A *Dona Neide*, não: ela conhece cada bigode desta cozinha.'); } });
      R.usos.push({ x: 758, y: 96, r: 20, rot: 'CHAMAR ELEVADOR', lx: 758, ly: 26, pode: () => !X.ele, faz() { if (conta() < 3) { balao(k, 'Primeiro, a coxinha que falta!', 90); return; } X.ele = 1; sfx('elevator'); balao({ x: 758, y: 90, alto: 40 }, 'SUBINDO... (devagar)', 90); } });
      R.usos.push({ x: 758, y: 96, r: 22, rot: 'ENTRAR', lx: 758, ly: 26, pode: () => X.ele > 200, faz(u) { u.off = true; S.rot = KA.co(function* () { k.an = 'sneak'; k.anT = 999; k.ang = -PI / 2; yield* KA.tween(18, q => { k.y = U.lerp(96, 84, q); k.alfa = 1 - q; }); X.ele = 150; sfx('elevator'); fx.text(758, 60, 'Uuuh, apertado!', '#ffffff'); yield 46; yield* fecha(16); yield* prepara(4); entra(4); }); } });
      for (const n of [0, 1, 2, 3]) { const m = M('carrinho')[n]; if (m) refugio(m, { alt: 'm:carrinho1' }); }
      // panelas no chão: quem pisa acorda a firma
      X.pan = [[300, 176], [372, 206], [664, 170], [760, 208], [940, 262]].map(([x, y]) => { const m = poe('pansChao', x - 10, y + 6); R.sol.splice(R.sol.indexOf(m.r), 1); return { x, y, m }; });
      vasculha(M('pia')[0], 200, 106, 3, 'Achei vales lavados. Lavagem de vales!'); vasculha(M('geladeira')[0], 652, 102, 0, 'Pão de queijo com nome: "NÃO MEXER - NEIDE".', { item: 'pao' }); vasculha(M('forno')[0], 380, 106, 4, 'Tava assando... vales?!');
    },
    chega(o) { if (!o.volta) { ui.say([['bia', 'susto', 'Cuidado: a de vermelho é a *Dona Neide*. Trinta anos de casa, rolo de massa registrado em cartório.'], ['kinhu', 'susto', 'Ela é rápida?'], ['bia', 'normal', 'Ela já alcançou um *motoboy*. Ali tem quadro de luz, micro-ondas, disfarce... se vira!']], { id: 'f4-neide' }); } },
    perigo(x, y, dt) { for (const c of CHAPAS) if (x > c[0] - 5 && x < c[0] + 37 && y > c[1] - 2 && y < c[1] + 34) { const h = calor(c, R.t + dt), h2 = calor(c, R.t + dt + 24); if (h > 1 || h2 > 2) return true; } for (const p of R.x.pan) if (!p.off && Math.abs(x - p.x) < 17 && Math.abs(y - p.y) < 13) return true; return false; },
    tick() {
      const X = R.x; if (X.blecaute > 0) { X.blecaute--; R.luz = U.approach(R.luz, 0, 0.05); const j = X.eletr; if (j && X.blecaute < G.by(700, 540, 400) && j.est === 'ronda') { investiga(j, 249, 100); j.demora = 60; } if (X.blecaute === 0) { sfx('switch'); X.eletr = null; } } else R.luz = U.approach(R.luz, 1, 0.05);
      if (X.mt > 0) { X.mt--; X.micro.b = A('micro')[X.mt > 60 ? 1 + ((T >> 3) & 1) : X.mt > 0 ? 3 : 0]; if (X.mt === 60) { sfx('bell'); fx.text(582, 50, 'PLIM!', '#ffe070', { big: 2 }); barulho(582, 98, 340, { forte: true, demora: 220 }); for (let i = 0; i < 12; i++) fx.add({ x: 582, y: 74, vx: rng.range(-2, 2), vy: rng.range(-3, -1), g: 0.14, kind: 'dot', c: '#fff4c8', size: 3, life: 40 }); } }
      if (X.cabT > 0 && !(k.disf > 0) && ++X.cabT > 300) { X.cabT = 0; R.movs.find(m => m.nome === 'cabide').b = F.mv('cabide'); }
      if (X.ele > 0 && !S.rot) { if (++X.ele === 200) { sfx('bell'); fx.text(758, 60, 'DING!', '#ffe070', { big: 2 }); barulho(758, 90, 110); } if (X.ele > 900) X.ele = 0; }
      const fl = R.t % 620; if (fl === 0 && R.t > 0) { X.fogo = 70; sfx('whoosh', { vol: 0.5 }); const a = R.guardas[1]; if (a.est === 'ronda' && Math.abs(a.x - k.x) < 260) balao(a, rng.pick(['FLAMBADO! De propósito!', 'Era pra pegar fogo mesmo.', 'Chama-se técnica.']), 90); } if (X.fogo > 0) X.fogo--;
      for (const p of X.pan) if (!p.off && !k.esc && Math.abs(k.x - p.x) < 13 && Math.abs(k.y - p.y) < 9) { p.off = true; tiraMovel(p.m); sfx('pan'); sfx('metal'); fx.shake(2, 12); for (const n of ['panInox', 'panCobre', 'frigideira']) fx.toss(A('c:' + n), p.x, p.y - 8, { vx: rng.range(-2, 2), vy: rng.range(-3.6, -2) }); barulho(p.x, p.y, 170, { forte: true }); balao(k, rng.pick(['PSSSIU, panela!', 'Isso foi o vento. Vento de inox.', 'Quem deixa panela no chão?!']), 80); }
      // chapas: pisou quente, pulou (perde 1 coração, com aviso de sobra)
      if (!S.rot && k.inv <= 0 && !k.esc) for (const c of CHAPAS) if (k.x > c[0] + 2 && k.x < c[0] + 30 && k.y > c[1] + 3 && k.y < c[1] + 31 && calor(c, R.t) === 3) { k.inv = 90; sfx('sizzle'); fx.text(k.x, k.y - 44, 'AI AI AI!', '#ff9a50', { big: 1 }); fx.smoke(k.x, k.y, { n: 6, vy: -0.8, c: '#ffffff', size: 5, life: 36 }); k.vy = -2.4; barulho(k.x, k.y, 90); if (G.damage(1)) { S.rot = KA.co(function* () { k.an = 'tonto'; k.anT = 999; yield 50; G.die({ how: 'chapa' }); yield 9999; }); } break; }
      for (const v of R.vapor) { const c = (R.t + v.of) % 320; v.k = U.approach(v.k, X.exa > 0 ? 1 : v.so || c < 40 ? 0 : c < 80 ? (c - 40) / 40 : c < 200 ? 1 : c < 240 ? 1 - (c - 200) / 40 : 0, 0.03); if (c === 6 && !v.so && Math.abs(v.x - k.x) < 200) sfx('sizzle', { vol: 0.25 }); if (c < 44 && T % 5 === 0) fx.smoke(v.x + rng.range(-10, 10), v.y - 34, { n: 1, vy: 0.4, c: '#ffffff', size: 3, life: 20 }); }
      if (X.exa > 0 && --X.exa === 0) { sfx('wind'); balao(R.guardas[1], 'Pronto. Liguei de novo!', 80); }
      if (T % 26 === 0) for (const m of R.movs) if (m.nome.startsWith('fogao') && Math.abs(m.x - k.x) < 260) fx.smoke(m.x + 14 + rng.int(40), m.y - 38, { n: 1, vy: -0.6, vx: 0.1, c: '#fff4e8', size: 4, life: 44 });
      if (k.x > 336 && k.x < 380) radio('vapor', '*Vapor* esconde você melhor que desculpa de atraso. E as chapas do chão: vermelhou, *não pisa*!'); if (k.x > 700 && k.x < 760) { radio('nei2', 'A última coxinha está no *balcão iluminado*. O micro-ondas ou um assobio tiram a Neide de perto.'); }
      if (S.cox & 4) radio('ele', 'As três! Agora a *Despensa VIP*: pela porta, de *chef*... ou pelo *elevadorzinho* de comida.');
    },
    piso(g, cx, cy) { for (const x of [420, 488]) if (R.x.exa > 0) g.rect(x + 8 - cx, 67 - cy, 56, 2, (T >> 4) & 1 ? '#ff4a30' : '#5a2030'); for (const c of CHAPAS) { const h = calor(c, R.t); g.spr(A('chapa')[h], c[0] - cx, c[1] - cy); if (h > 1) g.rectBlend(c[0] + 2 - cx, c[1] + 2 - cy, 28, 28, '#ff5a10', 'add', h === 3 ? 0.35 + Math.sin(T * 0.3) * 0.08 : 0.14); } if (R.x.ele > 0) { const q = R.x.ele, x = 740 - cx, y = 40 - cy; if (q >= 200) { const a = Math.min(1, (q - 200) / 16); g.rect(x + 3, y + 3, 30, 34, '#20141c'); g.rect(x + 3, y + 3, 30, 5, '#ffe8a0', 0.7); g.rect(x + 3, y + 3, Math.round(15 * (1 - a)), 34, '#a8b4cc'); g.rect(x + 33 - Math.round(15 * (1 - a)), y + 3, Math.round(15 * (1 - a)), 34, '#a8b4cc'); } else g.text(['▲', '▲ ', ' ▲'][(q >> 4) % 3], x + 18, y - 8, '#ff6040', { align: 'center' }); } },
    lista(g, cx, cy) { const f = A('chama'); for (const m of R.movs) if (m.nome.startsWith('fogao')) { const X = m.x - cx; if (X > W || X < -70) continue; const i = (T >> 2) & 3; botaF(m.y + 0.2, () => { g.sprEx(f.azul[i], X + 32, m.y - 20 + 15 - 24 - cy, { blend: 'add', alpha: 0.7 }); if (R.x.fogo > 0 && m.nome === 'fogaoB' && m.x < 600) { const q = Math.min(1, R.x.fogo / 20); g.sprEx(f.fogo[i], X + 13, m.y - 36 - cy, { s: 1 + q * 1.1 }); g.disc(X + 13, m.y - 46 - cy, 30 * q, '#ff9030', { blend: 'add', alpha: 0.3 }); } }); } },
    topo(g, cx, cy) {
      const v = A('vapor'); for (const [i, q] of R.vapor.entries()) if (q.k > 0.02 && Math.abs(q.x - cx - W / 2) < 260) for (let j = 0; j < 9; j++) { const t = ((R.t * 0.011 + j / 9 + i * 0.3) % 1), a = Math.min(1, Math.sin(t * PI) * 1.5) * q.k * 0.86; g.sprEx(v[1 + (j & 1)], q.x - cx + Math.sin(j * 2.4 + R.t * 0.01) * (q.w * 0.42), q.y + q.h * 0.42 - t * (q.h + 14) - cy, { alpha: a, s: 0.7 + t * 0.6 }); }
      if (!k.esc && k.alfa >= 1 && noVapor(k.x, k.y)) { const b = spriteKinhu(); g.sprEx(b, k.x - cx, k.y - cy, { flip: F.vira, alpha: 0.5 }); }
      if (R.luz < 0.98) { const L = lanternas(cx, cy); for (const m of R.movs) if (m.nome.startsWith('fogao')) L.push({ x: m.x + 32 - cx, y: m.y - 30 - cy, r: 40 + Math.sin(T * 0.3 + m.x) * 2, i: 0.8, c: '#ff9a40' }); L.push({ x: 844 - cx, y: 190 - cy, r: 46, i: 0.9, c: '#ffe8a0' }); breu(g, (1 - R.luz) * 0.8, L, '#0a0820', 18); }
    },
    alvo() {
      const X = R.x; if (!(S.cox & 4)) return { x: 844, y: 224, a: true }; if (X.ele >= 200) return { x: 758, y: 97, a: true }; if (!X.ele) return { x: 758, y: 97, a: true }; return { x: 740, y: 112, r: 10 };
    },
  });

  /* ---------- sala 4: Despensa VIP (escuro, lasers, câmeras e O PUDIM) ---------- */
  // quantos lasers: 3 para o ESTAGIÁRIO, 4 para o PLENO, 5 para o SÊNIOR ([x, fase])
  let LASER = []; const PL = 210, laser = (l, t) => { const q = (t + l[1]) % PL; return q < G.by(100, 100, 92) ? 2 : q > PL - G.by(66, 56, 48) ? 1 : 0; };
  sala('vip', 'DESPENSA VIP', 'entrada só com sobrenome', {
    w: 52, h: 17, tema: 'vip', vazio: [[1, 5, 50, 10]], muro: [[16, 5, 1, 4], [16, 12, 1, 3], [33, 5, 1, 4], [33, 12, 1, 3]],
    dec: [['luminaria', 86, 44], ['luzQ', 214, 40], ['luminaria', 300, 44], ['luminaria', 400, 44], ['luminaria', 500, 44], ['chefeMes', 366 - 24, 38], ['luminaria', 570, 44], ['luminaria', 740, 44]],
    movs: [['vipVinho', 140, 94], ['vipQueijo', 60 - 40, 178], ['vipDoce', 100, 178], ['vipBau', 24, 232], ['vipVinho', 164, 178], ['vipBau', 210, 236],
      ['vipQueijo', 548, 94], ['vipDoce', 748, 94], ['estatua', 556, 226], ['estatua', 742, 226], ['pedestal', 652, 168], ['corda', 604, 200], ['corda', 692, 200], ['torre', 602, 150], ['torre', 722, 150], ['vaga', 229, 127], ['vaga', 560, 132]],
  }, {
    escuro: true, som: ['heartbeat', 0.2], gente: [], pre: ['camera', 'estK'],
    po: '#ffd890', vales: [[60, 130], [80, 130], [100, 130], [80, 210], [150, 210], [180, 210], [323, 160], [377, 160], [431, 160], [500, 160], [600, 120], [720, 120], [640, 220], [690, 220]],
    monta() {
      LASER = G.by([[296, 0], [350, 110], [458, 50]], [[296, 0], [350, 70], [404, 140], [458, 35]], [[296, 0], [344, 70], [392, 140], [440, 35], [488, 105]]);
      const X = R.x; porta(48, 80, 'porta:cozinha'); R.ponto = { x: 112, y: 100 }; R.luz = 0;
      // a primeira câmera alcança menos: quem acabou de entrar tem de poder parar e olhar
      const cam1 = (x, a0, a1, p, pausa = 46, alc = G.by(112, 128, 138)) => guarda({ camera: true, tipo: 'camera', x, y: 84, a: a0, alc, ab: G.by(14, 17, 19) * RAD, giro: 0.016, olho: 1.5, pt: p || 0, cmds: [['olha', a1, pausa], ['olha', a0, 46]] }), c0 = cam1(248, 114, 58, 0, G.by(120, 104, 92), G.by(106, 114, 118)); cam1(592, 40, 100, 0, G.by(90, 74, 62)); cam1(732, 140, 66, 90, G.by(90, 74, 62));
      // pedestais vagos: em cima deles o Kinhu vira obra de arte
      for (const m of R.movs) if (m.nome === 'vaga') refugio(m, { alt: 'estK', rot: 'VIRAR ESTÁTUA', r: 26, y: m.y + 8, ly: m.y - 78, faz() { sfx('tada', { vol: 0.5 }); fx.burst(m.x + 13, m.y - 40, { n: 12, kind: 'star', cols: ['#ffe070', '#ffffff', '#ffb030'] }); radio('arte', 'A câmera te catalogou como *patrimônio da empresa*. Não respira, patrimônio!'); } });
      // apanhou demais aqui? a Bia dá um jeito (e uma piada)
      const tb = tombos[R.n] || 0; for (const c of R.guardas) if (tb >= 6 || (tb >= 2 && c === c0)) c.cego = true; if (tb >= 4) LASER = LASER.filter((l, i) => i % 2 === 0);
      R.usos.push({ x: 668, y: 178, r: 20, rot: 'PEGAR O PUDIM', lx: 668, ly: 106, pode: () => !S.pudim, faz(u) { u.off = true; roubaPudim(); } });
      R.usos.push({ x: 226, y: 98, r: 20, rot: 'DESLIGAR LASERS', lx: 216, ly: 30, pode: () => !(X.semLaser > 0), faz() { X.semLaser = G.by(760, 600, 480); sfx('switch'); fx.shake(1, 8); radio('laser', 'Desliguei junto a cafeteira do 3º andar. Voltam em *poucos segundos*: CORRE!'); dica('corre2', ['b'], '*corre*: aqui ninguém ouve', () => k.corre, 420); } });
      R.usos.push({ x: 755, y: 234, r: 20, rot: 'CUTUCAR O NARIZ', lx: 755, ly: 150, pode: () => !pegos.has('nariz'), faz(u) { u.off = true; pegos.add('nariz'); sfx('switch'); fx.shake(1, 8); balao(k, 'O nariz é um botão. Claro que é.', 110); if (!G.hasSticker(2)) solta('figurinha', 722, 234, { n: 2 }); else chuva(740, 226, 6); } });
      vasculha(R.movs[3], 64, 230, 5, 'Vales em barra! A diretoria não brinca.'); vasculha(R.movs[5], 200, 232, 0, 'Um pão de queijo com seguro de vida.', { item: 'pao' });
    },
    chega(o) { if (!o.volta) radio('vip', 'Apaguei as luzes. *Laser* pisca antes de ligar. *Câmera* só vê o que ilumina... e é surda: aqui pode *correr*!'); const tb = tombos[R.n] || 0; if (tb === 2) radio('gato', 'Botei um vídeo de *gatinho* na primeira câmera. O vigia não pisca há dez minutos. *Vai!*'); if (tb === 4) radio('verba', 'Cortei a verba de *metade dos lasers*. Ninguém vai notar: aqui se corta tudo.'); if (tb === 6) radio('filhotes', 'O gatinho teve *filhotes*. Agora tem um em cada câmera. O vigia pediu férias pra adotar todos.'); },
    perigo(x, y, dt) { for (const l of LASER) if (!(R.x.semLaser > dt + 20) && Math.abs(x - l[0]) < 11) { const t = R.t + dt; if (laser(l, t) === 2 || laser(l, t + 16) === 2) return true; } return false; },
    tick() {
      const X = R.x; if (X.alarme) return; if (X.semLaser > 0 && --X.semLaser === 60) { sfx('charge'); balao({ x: k.x, y: k.y, alto: 42 }, 'Os lasers estão voltando!', 58); } for (const l of LASER) { const s = X.semLaser > 0 ? 0 : laser(l, R.t); if (s === 2 && Math.abs(k.x - l[0]) < 6 && !S.rot && k.inv <= 0) { pego(null, { how: 'laser', som: 'zap', pow: 'ZAP!' }); return; } if (((R.t + l[1]) % PL) === 0 && Math.abs(k.x - l[0]) < 120) sfx('laser', { vol: 0.25 }); }
      if (k.x > 516) { radio('pudim', 'É ele. O *Pudim VIP*. Dizem que treme sozinho quando sente medo.'); dica('corre3', ['b'], '*dispara*: câmera demora a acreditar no que vê', () => S.pudim, 500); }
    },
    lista(g, cx, cy) {
      const X = R.x; for (const e of R.guardas) if (e.camera) { const d = e.ang / RAD; bota(81, A('camera')[U.clamp(Math.round((d - 30) / 30), 0, 4)], e.x - cx, 62 - cy); }
      if (!S.pudim) bota(168.5, A('pudim'), 668 - cx + (X.treme ? Math.sin(T * 1.4) * 1.2 : Math.sin(T * 0.12) * 0.6), 146 - cy); else if (X.chinelo) bota(168.5, KA.item.get('chinelo'), 668 - cx, 144 - cy);
      for (const l of LASER) { bota(81, EM(), l[0] - cx, 84 - cy); bota(239, EM(), l[0] - cx, 238 - cy); }
    },
    topo(g, cx, cy) {
      const X = R.x, L = lanternas(cx, cy); for (const m of R.movs) if (m.nome === 'vaga') L.push({ x: m.x + 13 - cx, y: m.y - 26 - cy, r: 26 + Math.sin(T * 0.06 + m.x) * 2, i: 0.7, c: '#ffd070' }); for (const e of R.guardas) if (e.cego) L.push({ x: e.x - cx, y: 74 - cy, r: 26, i: 0.8, c: '#80e0ff' }); for (const x of [94, 227, 308, 408, 508, 578, 748]) L.push({ x: x - cx, y: 62 - cy, r: 22, i: 0.55, c: '#ffc860' }); if (!S.pudim || X.chinelo) L.push({ x: 668 - cx, y: 146 - cy, r: 54 + Math.sin(T * 0.05) * 3, i: 1, c: '#ffe8a0' }); if (R.ponto) L.push({ x: 112 - cx, y: 72 - cy, r: 20, i: 0.6, c: R.ponto.ok ? '#60ff90' : '#ff6050' });
      const q = X.alarme ? 0.5 + Math.sin(T * 0.09) * 0.14 : 0.72; breu(g, q, L, X.alarme ? '#3a0410' : '#0c0620'); if (X.alarme) g.colorMath('#ff2010', 'add', 0.1 + Math.sin(T * 0.09) * 0.06, 32, H);
      for (const e of R.guardas) if (e.cego && !X.alarme) g.spr(GATO()[((T >> 4) + (e.x | 0)) % 6 === 0 ? 1 : 0], e.x - cx, 92 - cy + Math.sin(T * 0.1) * 1.5);
      for (const l of LASER) { const s = X.alarme || X.semLaser > 60 ? 0 : X.semLaser > 0 ? 1 : laser(l, R.t), x = l[0] - cx; if (x < -8 || x > W + 8) continue; const y0 = 86 - cy, y1 = 236 - cy; if (s === 2) { g.rectBlend(x - 3, y0, 7, y1 - y0, '#ff1030', 'add', 0.3); g.rectBlend(x - 1, y0, 3, y1 - y0, '#ff4060', 'add', 0.8); g.rect(x, y0, 1, y1 - y0, '#ffffff'); g.oval(x, y1, 8, 3, '#ff3050', { blend: 'add', alpha: 0.6 }); } else if (s === 1 && (T >> 2) & 1) for (let y = y0; y < y1; y += 6) g.rect(x, y, 1, 3, '#ff5070', 0.8); }
    },
    alvo() { for (const x of [232, ...LASER.map((l, i) => (LASER[i + 1] ? (l[0] + LASER[i + 1][0]) >> 1 : l[0] + 30)), 518]) if (k.x < x - 5) return { x, y: 164, r: 5 }; return { x: 668, y: 180, a: true }; },
  });
  let em = null; const EM = () => em || (em = (() => { const b = new KA.Bmp(12, 10, 6, 6); b.roundRect(0, 0, 12, 10, 3, (x, y) => D.pick(C.ramp('#7a6aa0', 5), 0.9 - y * 0.09, x, y)); b.rect(4, 3, 4, 4, '#ff4060'); b.rect(5, 4, 1, 1, '#ffffff'); return b.outline(PAL.out); })());
  // telinha com o vídeo de gatinho que a Bia põe na câmera de quem já apanhou bastante (olhos abertos / piscando)
  let gt = null; const GATO = () => gt || (gt = [0, 1].map(q => { const b = new KA.Bmp(23, 18, 11, 16), c = '#ffb460', p = '#2a1420'; b.roundRect(0, 0, 23, 18, 3, '#d8f4ff'); b.rect(2, 2, 19, 14, '#2a78b0'); b.rect(6, 6, 11, 8, c); b.rect(5, 8, 13, 5, c); for (const x of [6, 14]) { b.rect(x, 3, 3, 3, c); b.rect(x + 1, 4, 1, 2, '#ff7a9a'); } for (const x of [7, 14]) { if (q) b.rect(x, 9, 2, 1, p); else { b.rect(x, 8, 2, 3, p); b.rect(x, 8, 1, 1, '#ffffff'); } } b.rect(11, 11, 1, 1, '#ff5a7a'); b.rect(10, 12, 1, 1, p); b.rect(12, 12, 1, 1, p); return b.outline(PAL.out); }));
  // escuridão com muitas luzes: cada luz só mexe na própria caixa (blocos de 2x2, pontilhado)
  const BV = new Float32Array(192 * 108), BT = new Float32Array(192 * 108), BC = new Uint32Array(192 * 108);
  const BQ = new Int32Array(14), BR = new Int32Array(14), BG = new Int32Array(14), imul = Math.imul;
  function breu(g, k0, luzes, cor, brilho = 60) {
    BV.fill(0); BT.fill(0); const c = C.of(cor), fb = g.fb, B = D.B4, kk = k0 * 12;
    for (const l of luzes) { const r = l.r, r2 = r * r, tc = C.of(l.c || '#ffffff'), i0 = Math.max(0, (l.x - r) >> 1), i1 = Math.min(191, (l.x + r) >> 1), j1 = Math.min(107, (l.y + r) >> 1); for (let j = Math.max(0, (l.y - r) >> 1); j <= j1; j++) { const dy = j * 2 + 1 - l.y; for (let i = i0; i <= i1; i++) { const dx = i * 2 + 1 - l.x, d = (dx * dx + dy * dy) / r2; if (d >= 1) continue; const a = (1 - d) * l.i, q = j * 192 + i; BV[q] += a; if (a > BT[q]) { BT[q] = a; BC[q] = tc; } } } }
    // por nível de escuro: quanto sobra do fundo (BQ) e quanto entra da cor da noite (BR, BG)
    for (let e = 0; e < 14; e++) { const m = Math.min(256, (e * 256 / 12) | 0); BQ[e] = 256 - m; BR[e] = imul(c & 0xff00ff, m); BG[e] = imul(c & 0xff00, m); }
    for (let y = 0, q = 0; y < H; y += 2) for (let x = 0; x < W; x += 2, q++) {
      const v = BV[q], t = v >= 1 ? 0 : kk * (1 - v), dk = t | 0, f = (t - dk) * 16, b = (y & 3) * 4 + (x & 3), o = y * W + x, tk = (BT[q] * brilho) | 0; let ar = 0, ag = 0, ab = 0; if (tk > 0) { const z = BC[q]; ar = imul(z & 255, tk) >> 8; ag = imul((z >>> 8) & 255, tk) >> 8; ab = imul((z >>> 16) & 255, tk) >> 8; }
      for (let j = 0; j < 4; j++) {
        const di = j < 2 ? o + j : o + W + j - 2, e = f > B[j < 2 ? b + j : b + j + 2] ? dk + 1 : dk, m = BQ[e]; let p = fb[di]; if (e) p = (((imul(p & 0xff00ff, m) + BR[e]) >>> 8) & 0xff00ff) | (((imul(p & 0xff00, m) + BG[e]) >>> 8) & 0xff00);
        if (tk > 0) { let r = (p & 255) + ar, gg = ((p >>> 8) & 255) + ag, l = ((p >>> 16) & 255) + ab; if (r > 255) r = 255; if (gg > 255) gg = 255; if (l > 255) l = 255; p = (l << 16) | (gg << 8) | r; } fb[di] = 0xff000000 | p;
      }
    }
  }
  // focos no escuro: a lanterna do Kinhu e as dos cozinheiros (seguem o cone de cada um)
  function lanternas(cx, cy) {
    const L = [], X = k.x - cx, Y = k.y - 14 - cy, a = k.lan; L.push({ x: X, y: Y, r: 34, i: 0.8, c: '#fff0d0' }); if (!k.esc) for (const [d, r, i] of [[26, 20, 0.7], [50, 26, 0.62], [78, 32, 0.46]]) L.push({ x: X + Math.cos(a) * d, y: Y + 10 + Math.sin(a) * d, r, i, c: '#fff4c8' });
    for (const e of R.guardas) { if (e.est === 'tonto' || e.cego) continue; const al = alcance(e), c = CACA[e.est] ? '#ff7050' : '#ffe070', x = e.x - cx, y = e.y - cy; if (!e.camera) L.push({ x, y: y - 20, r: 24, i: 0.6, c: '#ffe0b0' }); for (const q of [0.25, 0.52, 0.8]) { const d = raio(e.x, e.y, e.ang, al * q, porPerto(e.x, e.y, al)); L.push({ x: x + Math.cos(e.ang) * d, y: y + Math.sin(e.ang) * d, r: Math.max(10, al * q * Math.tan(e.ab) + 6), i: 0.6, c }); } } return L;
  }
  function roubaPudim() {
    k.x = 668; k.y = 180; k.ang = -PI / 2; const X = R.x; S.dica = null; S.rot = KA.co(function* () {
      k.an = 'para'; k.anT = 999; yield 24; balao(k, 'Com calma... troca pelo chinelo...', 90); X.treme = 1; yield 80; k.an = 'pega'; sfx('steal'); fx.hitstop(6); S.pudim = true; X.chinelo = 1; X.treme = 0; S.trof = { b: A('pudim'), t: 0 }; fx.ring(668, 150, 60, '#ffe070', 26); G.score(1000, 668, 120); ui.toast('PUDIM VIP: CONFISCADO!', { t: 110 }); yield 60; balao(k, 'O mesmo peso. Ninguém vai...', 76); yield 80;
      X.alarme = 1; KA.audio.play('alerta'); liga('alarm', { vol: 0.35 }); sfx('buzz'); fx.shake(4, 30); k.ang = PI / 2; k.an = 'medo'; yield 40;
      ui.say([['neide', 'bravo', '*QUEM TOCOU NO MEU PUDIM?!*', { shake: 6, sfx: 'roar' }], ['kinhu', 'susto', 'Corre, Kinhu. *CORRE!*']], { id: 'f4-alarme' }); yield () => !ui.busy; yield* fecha(18); S.tum = 1; yield* prepara(5); yield 30; S.tum = 0; salvaFuga(); entraFuga();
    });
  }
  const salvaFuga = () => { S.cpN = 5; G.checkpoint({ s: 5, cox: S.cox, pudim: true, am: S.am }, true); };

  /* ---------------------------------------------------------
     11. FUGA: corrida com a torre de comida. O chão corre sozinho; a
         Dona Neide vem atrás com três ataques, sempre anunciados:
         panela MIRADA (sombra no chão), LEQUE (sobra um corredor livre)
         e o ROLO industrial (é preciso pular).
     --------------------------------------------------------- */
  const SEG = 512, ROTEIRO = ['vip', 'cozinha', 'cozinha2', 'deposito', 'deposito', 'fria', 'fria', 'cozinha2', 'corredor', 'corredor2', 'corredor', 'saida'], FL = ROTEIRO.length * SEG, FAIXAS = [109, 140, 171, 202];
  // [x, tipo, ...]  m = móvel; b = baixo (dá para pular); v = fila de vales; c = comida; z = cozinheiro atravessando; n = ataque da Neide
  const PISTA = [
    [330, 'v', 148, 3], [470, 'c', 'pao', 118], [520, 'm', 'vipBau', 196], [600, 'b', 'corda', 150], [600, 'b', 'corda', 120], [600, 'b', 'corda', 182], [700, 'v', 120, 3], [790, 'n', 'mira'],
    [780, 'm', 'bancA', 128], [860, 'c', 'frango', 184], [930, 'm', 'fogaoC', 204], [960, 'v', 116, 3], [1020, 'b', 'pansChao', 150], [1060, 'n', 'mira'], [1130, 'c', 'bolo', 116], [1190, 'm', 'mesao', 176], [1290, 'n', 'leque'], [1330, 'v', 196, 3],
    [1470, 'c', 'queijo', 150], [1515, 'z', 'juca', 110, 192], [1560, 'm', 'pilha', 120], [1640, 'n', 'rolo'], [1700, 'v', 160, 3], [1780, 'm', 'caixaG', 150], [1840, 'c', 'abacaxi', 192], [1900, 'n', 'mira'], [2000, 'm', 'estD', 116], [2005, 'm', 'caixaG', 204],
    [2070, 'n', 'leque'], [2120, 'c', 'ovos', 140], [2300, 'z', 'nivaldo', 184, 110], [2330, 'v', 120, 3], [2330, 'n', 'rolo'], [2430, 'm', 'barril', 160], [2470, 'm', 'barril', 120], [2510, 'm', 'barril', 200], [2560, 'c', 'presunto', 176],
    [2640, 'n', 'mira'], [2680, 'm', 'freezer', 124], [2785, 'n', 'mira'], [2830, 'm', 'freezer', 200], [2840, 'v', 156, 3], [2930, 'c', 'melancia', 116], [2980, 'm', 'caixaG', 156], [3060, 'n', 'leque'], [3240, 'c', 'linguica', 196], [3290, 'b', 'placaPiso', 130], [3290, 'b', 'placaPiso', 170], [3300, 'n', 'rolo'],
    [3400, 'z', 'osmar', 110, 196], [3480, 'v', 114, 3], [3600, 'n', 'mira'], [3660, 'c', 'alface', 120], [3700, 'm', 'bancB', 196], [3725, 'm', 'forno', 120], [3800, 'n', 'leque'], [3960, 'v', 180, 3], [4005, 'z', 'arlindo', 196, 112], [4040, 'c', 'bananas', 140],
    [4060, 'n', 'rolo'], [4180, 'm', 'mesaA', 130], [4240, 'm', 'mesaB', 204], [4345, 'n', 'mira'], [4440, 'c', 'panVerm', 164], [4485, 'n', 'mira'], [4520, 'm', 'selfA', 120], [4640, 'n', 'leque'], [4650, 'v', 114, 3], [4840, 'z', 'dita', 110, 190], [4870, 'n', 'rolo'], [4900, 'm', 'mesaB', 118], [4940, 'm', 'mesaA', 200], [5000, 'c', 'pao', 156],
    [5160, 'n', 'leque'], [5230, 'v', 150, 3], [5365, 'b', 'placaPiso', 150], [5375, 'n', 'mira'], [5430, 'm', 'carrinho', 120], [5430, 'n', 'rolo'], [5500, 'c', 'queijo', 190],
  ];
  // os golpes saem quando a Neide chega perto; as coisas nascem sempre FORA da tela (listas separadas: um golpe na fila não segura um móvel)
  const COISAS = PISTA.filter(q => q[1] !== 'n' && q[1] !== 'v'), GOLPES = PISTA.filter(q => q[1] === 'n');
  const MEIO = 6 * SEG - 200; // checkpoint no meio da corrida
  function entraFuga(o = {}) { ui.radios.length = 0;
    for (const l in loops) desliga(l); S.modo = 'fuga'; S.n = 5; S.cpN = 5; S.baloes = []; S.uso = null; S.trof = null; S.dica = null; S.alT = 0; fx.clear(); novoKinhu(0, 150); S.pudim = true; S.cox = 7; for (const q of fugaArte()) A(q); for (const q of F.gente(['neide', 'juca', 'nivaldo', 'osmar', 'arlindo', 'dita']).concat(F.at.kinhu.tasks(['torre'], [45, 90, 135]))) q(); KA.audio.play('alerta'); cam.y = 0; R = null; adianta(['neide', 'kinhu']);
    const f = S.f = { p: 0, v: G.by(1.9, 2.12, 2.36), L: FL, sx: 150, sy: 150, svx: 0, svy: 0, z: 0, vz: 0, t: 0, i: 0, j: 0, ents: [], pans: [], rolo: null, th: 0, thv: 0, torre: ['pudim', 'cox', 'cox', 'cox'], ny: 150, nx: -30, nt: 0, njoga: 0, fila: [], fim: 0, tropeco: 0 };
    for (const q of PISTA) if (q[1] === 'v') for (let j = 0; j < q[3]; j++) { const id = '5:' + (q[0] + j * 20); if (!pegos.has(id)) f.ents.push({ k: 'v', x: q[0] + j * 20, y: q[2] + Math.round(Math.sin(j * 1.1) * 7), id }); }
    if (o.meio) { f.p = MEIO; f.meio = true; f.i = COISAS.findIndex(q => q[0] > MEIO + W); f.j = GOLPES.findIndex(q => q[0] > MEIO + W); f.torre.push('frango', 'bolo'); } k.an = 'torre'; S.iris = 0; S.rot = KA.co(function* () { yield* KA.tween(18, q => { S.iris = q; }, 'outQuad'); S.iris = null; }); ui.banner('CORRE!', { kind: 'slam', h: 40, t: 70, y: 96, sub: o.volta ? 'de novo! e agora com raiva' : 'o portão da saída está fechando' }); dica('pulo', ['a'], 'pula   *◄▲▼►* desvia', null, 330); if (G.log) G.log('entrou: FUGA');
  }
  const topoTorre = () => S.f.torre.length;
  function derruba(n) { const f = S.f, I2 = A('torreI'); for (let i = 0; i < n && f.torre.length > 4; i++) { const q = f.torre.pop(); fx.toss(I2[q], f.p + f.sx - 4 + i * 6, f.sy - 60 - i * 8, { vx: -2.4 - i * 0.6, vy: -3 - i * 0.5, vr: -0.14 }); } }
  function feridaF(pow, som) { const f = S.f; if (k.inv > 0 || S.rot || f.fim) return; k.inv = 96; const m = G.damage(1); derruba(2); f.thv += 0.05; sfx(som || 'pan'); fx.hitstop(7); fx.text(f.p + f.sx, f.sy - 54, pow || 'TÓIM!', '#ffe070', { big: 2, life: 50 }); fx.burst(f.p + f.sx, f.sy - 26, { n: 12, spd: 3, kind: 'sq' }); if (G.log) G.log('fuga: ' + (pow || 'panela') + ' em p=' + Math.round(f.p)); if (m) S.rot = KA.co(function* () { k.an = 'tonto'; S.estrelas = 80; f.v = 0; yield 54; G.die({ how: 'fuga' }); yield 9999; }); }
  function ataca(tipo) { const f = S.f; if (tipo === 'mira') { const n = G.by(72, 60, 50); f.pans.push({ sx: U.clamp(f.sx + f.svx * 14, 70, 320), sy: U.clamp(f.sy + f.svy * 10, 106, 204), t: 0, n, b: rng.pick(['panInox', 'panCobre', 'panVerm', 'panAzul', 'frigideira']) }); f.njoga = 26; sfx('throw'); } else if (tipo === 'leque') { const gelo = ROTEIRO[Math.floor((f.p + f.sx) / SEG)] === 'fria', livre = rng.pick([0, 1, 2, 3].filter(i => Math.abs(FAIXAS[i] - f.sy) < (gelo ? 38 : 66))), n = G.by(114, 98, 82) + (gelo ? 12 : 0); /* o corredor livre nunca fica longe demais */ for (let i = 0; i < 4; i++) if (i !== livre) f.pans.push({ faixa: 1, sx: f.sx + 6, sy: FAIXAS[i], t: -i * 4, n, b: ['panInox', 'panCobre', 'panVerm', 'panAzul'][i] }); f.njoga = 34; f.livre = { y: FAIXAS[livre], t: n + 10, sx: f.sx + 6 }; sfx('warning'); balao(NEI, 'TOMA UM CONJUNTO COMPLETO!', 80); } else { f.rolo = { x: -40, t: -G.by(84, 64, 52) }; dica('rolo', ['a'], '*PULA* na hora em que o rolo chegar!', () => !f.rolo, 260); sfx('warning'); balao(NEI, rng.pick(['ESSE ROLO É DE FAMÍLIA!', 'OLHA O ROLO!', 'MODELO INDUSTRIAL!']), 90); f.njoga = 40; } }
  const tipoV = a => (a.tipo === 'ping' ? 3.4 : 2.6);
  const NEI = { x: 0, y: 0, alto: 60 };
  function tickFuga() {
    const f = S.f, livre = !S.rot && !f.fim; f.t++; if (k.inv > 0) k.inv--; if (f.fim) { if (S.rot === null && f.fim === 1) finalNeide(); k.x = f.p + f.sx; k.y = f.sy; return tickTorre(f, 0); } if (S.rot && f.v === 0) return;
    noTempoLivre(); f.p = Math.min(f.L - W, f.p + f.v); const gelo = ROTEIRO[Math.floor((f.p + f.sx) / SEG)] === 'fria', ax = livre ? I.axisX() : 0, ay = livre ? I.axisY() : 0, ac = t => (gelo ? (t ? 0.1 : 0.14) : 0.3); f.tropeco = Math.max(0, f.tropeco - 1);
    f.svx = U.approach(f.svx, ax * 1.5 * (f.tropeco ? 0.4 : 1), ac(ax)); f.svy = U.approach(f.svy, ay * 1.75 * (f.tropeco ? 0.5 : 1), ac(ay)); f.sx = U.clamp(f.sx + f.svx, 40, 316); f.sy = U.clamp(f.sy + f.svy, 104, 205);
    if (livre && I.pressed('a') && f.z <= 0) { f.vz = 3.5; f.z = 0.1; sfx('jump'); fx.dust(f.p + f.sx, f.sy, 4); f.thv += 0.02; } if (f.z > 0) { f.z += f.vz; f.vz -= 0.21; if (f.z <= 0) { f.z = 0; f.vz = 0; sfx('land', { vol: 0.6 }); fx.dust(f.p + f.sx, f.sy, 5); f.thv -= 0.03; } }
    // acontece o que está no roteiro
    while (f.j < GOLPES.length && GOLPES[f.j][0] < f.p + 190) { const q = GOLPES[f.j++]; if (!(f.caiu > 0)) ataca(q[2]); }
    while (f.i < COISAS.length && COISAS[f.i][0] < f.p + W + 60) { const q = COISAS[f.i++]; if (q[1] === 'm') { const mv = F.MV[q[2]]; f.ents.push({ k: 'm', nome: q[2], x: q[0], y: q[3], w: mv.w, d: mv.d, b: F.mv(q[2]), ax: CEN.has(q[2]) ? mv.w >> 1 : 0, ay: CEN.has(q[2]) ? -(mv.d >> 1) + 1 : 0 }); } else if (q[1] === 'b') { const mv = F.MV[q[2]]; f.ents.push({ k: 'b', nome: q[2], x: q[0], y: q[3], w: mv.w, d: mv.d, b: F.mv(q[2]), ax: CEN.has(q[2]) ? mv.w >> 1 : 0, ay: CEN.has(q[2]) ? -(mv.d >> 1) + 1 : 0 }); } else if (q[1] === 'c') f.ents.push({ k: 'c', nome: q[2], x: q[0], y: q[3] }); else if (q[1] === 'z') f.ents.push({ k: 'z', at: F.at[q[2]], x: q[0], y: q[3], y0: q[3], y1: q[4], t: 0 }); }
    const kx = f.p + f.sx, ky = f.sy; k.x = kx; k.y = ky; cam.x = f.p; if (T % 9 === 0 && f.z <= 0) { sfx('step', { vol: 0.3 }); fx.dust(kx - 6, ky, 2); }
    f.ents = f.ents.filter(e => {
      if (e.x < f.p - 90) return false; if (e.k === 'v') { if (Math.abs(e.x - kx) < 15 && Math.abs(e.y - ky) < 14 && f.z < 22) { pegos.add(e.id); G.coin(1, e.x, e.y - 10); return false; } }
      else if (e.k === 'c') { if (Math.abs(e.x - kx) < 17 && Math.abs(e.y - ky) < 15 && f.z < 24) { f.torre.push(e.nome); f.thv += rng() < 0.5 ? 0.016 : -0.016; sfx('steal'); G.score(100 + f.torre.length * 20, e.x, e.y - 40); fx.spark(kx, ky - 60, { size: 9 }); fx.text(kx, ky - 70, rng.pick(['+1 ANDAR!', 'CABE MAIS!', 'EQUILÍBRIO!', 'OPA!']), '#ffe49a'); return false; } }
      else if (e.k === 'm') { if (kx + 7 > e.x && kx - 7 < e.x + e.w && ky + 1 > e.y - e.d && ky - 6 < e.y) { // bateu: escorrega para o lado mais perto e perde embalo
        const cima = ky < e.y - e.d / 2; if (kx - 7 < e.x + 5) { f.sx = e.x - 7 - f.p; if (!f.tropeco) { f.tropeco = 26; sfx('bump'); fx.shake(2, 8); derruba(1); f.thv -= 0.05; fx.text(kx, ky - 50, rng.pick(['UFA!', 'AI!', 'LICENÇA!', 'MINHA CANELA!']), '#ffffff'); } } f.svy = cima ? -1.6 : 1.6; } }
      else if (e.k === 'b') { if (!e.off && f.z < 7 && kx + 5 > e.x && kx - 5 < e.x + e.w && ky + 1 > e.y - e.d && ky - 5 < e.y) { e.off = true; f.tropeco = 34; f.sx -= 10; sfx(e.nome === 'pansChao' ? 'pan' : 'bump'); fx.toss(e.b, e.x + e.w / 2, e.y - 6, { vx: 2, vy: -3.4, vr: 0.2 }); derruba(1); f.thv -= 0.06; fx.text(kx, ky - 50, 'TROPECEI!', '#ffffff'); return false; } }
      else if (e.k === 'z') { e.t++; const d = Math.abs(e.y1 - e.y0), q = (e.t * 0.85) % (d * 2), yy = q < d ? q : d * 2 - q; e.y = e.y0 + Math.sign(e.y1 - e.y0) * yy; e.vai = (q < d ? 1 : -1) * Math.sign(e.y1 - e.y0); if (!e.off && Math.abs(e.x - kx) < 14 && Math.abs(e.y - ky) < 9 && f.z < 26) { e.off = true; f.tropeco = 30; f.sx -= 16; sfx('bump'); derruba(1); f.thv -= 0.05; balao(e, rng.pick(['EI! Olha por onde anda!', 'MINHA BANDEJA!', 'É o Kinhu?!']), 60); } } return true;
    });
    // panelas: a sombra marca onde cai, com o tempo todo para sair
    f.pans = f.pans.filter(q => { q.t++; if (q.t < q.n) return true; const x = f.p + q.sx; sfx('metal'); fx.shake(1.6, 8); fx.dust(x, q.sy, 7); fx.toss(A('c:' + q.b), x, q.sy - 6, { vx: rng.range(-3, -1), vy: -3, vr: 0.2 }); if (Math.abs(q.sx - f.sx) < (q.faixa ? 22 : 17) && Math.abs(q.sy - f.sy) < 13 && f.z < 16) feridaF('TÓIM!'); return false; }); if (f.livre && --f.livre.t <= 0) f.livre = null;
    const r = f.rolo; if (r) { r.t++; if (r.t === 0) { sfx('throw'); fx.shake(3, 16); } if (r.t > 0) { r.x += 2.7; if (T % 6 === 0) { fx.dust(f.p + r.x, 100 + rng.int(100), 2); fx.shake(0.8, 6); } if (Math.abs(r.x - f.sx) < 9 && f.z < 5) feridaF('ATROPELADO!', 'stomp'); if (r.x > W + 30) f.rolo = null; } }
    // quem você ajudou lá atrás aparece para retribuir: caixa do TI e pinguim
    for (const [bit, px, tipo] of [[1, 1760, 'caixa'], [2, 2900, 'ping']]) if ((S.am & bit) && !f['aj' + bit] && f.p > px - 60) { f['aj' + bit] = 1; if (f.p < px + 200) { f.aj = { tipo, x: W + 30, t: 0 }; sfx('tada', { vol: 0.5 }); } }
    if (f.aj) { const a = f.aj; a.t++; a.x -= tipoV(a); a.y = f.ny; if (!a.foi && a.x < f.nx + 16) { a.foi = 1; f.caiu = 230; sfx('hit'); fx.shake(3, 16); fx.burst(f.p + f.nx + 10, f.ny - 20, { n: 14, kind: 'star', cols: ['#ffe070', '#ffffff'], spd: 2.6 }); balao(NEI, a.tipo === 'ping' ? 'UM PINGUIM?! NA MINHA...' : 'QUEM PÔS ESSA CAIXA...', 80); balao(k, a.tipo === 'ping' ? 'VALEU, PINGUIM!' : 'VALEU, TI!', 90); G.score(500, f.p + 60, f.ny - 50); } if (a.x < -60) f.aj = null; } if (f.caiu > 0) f.caiu--;
    // Dona Neide: cola se você perde embalo
    f.nx = U.approach(f.nx, f.caiu > 0 ? -70 : 34 + Math.sin(f.t * 0.02) * 6, f.caiu > 150 ? 1.6 : 1); f.ny += U.clamp(f.sy - f.ny, -1, 1) * 0.8; if (f.njoga > 0) f.njoga--; NEI.x = f.p + f.nx; NEI.y = f.ny; if (f.sx < f.nx + 28 && !(f.caiu > 0) && k.inv <= 0 && !S.rot) { feridaF('PLAFT!', 'stomp'); f.svx = 5; f.sx += 12; f.batida = 24; } if (k.inv > 60 && f.sx < 120) f.sx += 1.6; if (f.batida > 0) f.batida--;
    tickTorre(f, ax); if (f.p > 200 && S.dica && S.dica.t > 200) S.dica = null; if (!f.meio && f.p > MEIO + 120) { f.meio = true; G.checkpoint({ s: 5, cox: 7, pudim: true, f: 1, am: S.am }); } const seg = (f.L - W - f.p) / f.v / 60; f.seg = Math.ceil(seg); if (f.seg <= 10 && f.seg !== f.ult) sfx('countdown'); f.ult = f.seg; if (f.p >= f.L - W) { f.fim = 1; f.pans.length = 0; f.rolo = null; }
  }
  function tickTorre(f, ax) { f.thv += -f.th * 0.012 - f.thv * 0.035 - ax * 0.0016 - f.svy * 0.0004 + Math.sin(f.t * 0.13) * 0.0009 * topoTorre() / 6; f.th += f.thv; f.th = U.clamp(f.th, -0.9, 0.9); }
  function desenhaTorre(g, x, y) { const f = S.f, I2 = A('torreI'), n = f.torre.length; let alt = 0; for (const q of f.torre) alt += I2[q].h * 0.62; const e = Math.min(1, Math.max(24, y - 36) / alt); let h = 0, dx = 0; for (let i = 0; i < n; i++) { const b = I2[f.torre[i]]; dx += f.th * (1.4 + i * 0.75); g.sprEx(b, x + dx, y - h, { rot: f.th * (0.3 + i * 0.08) }); h += b.h * 0.62 * e; } }
  function desenhaFuga(g) {
    const f = S.f, p = Math.round(f.p); cam.x = p; cam.y = 0; for (let i = Math.floor(p / SEG); i <= Math.floor((p + W - 1) / SEG); i++) if (ROTEIRO[i]) g.spr(A('fuga:' + ROTEIRO[i]), i * SEG - p, 0); if (f.pinta) f.pinta(g, p);
    // avisos no chão
    if (f.livre && f.livre.t > 8) { const x = Math.round(f.livre.sx), y = f.livre.y; g.rect(x - 30, y - 12, 60, 17, '#30d060', 0.36 + Math.sin(T * 0.2) * 0.1); for (const [a, b] of [[-30, -12], [21, -12], [-30, 4], [21, 4]]) g.rect(x + a, y + b, 9, 1, '#b0ffc0'); for (const a of [-30, 29]) { g.rect(x + a, y - 12, 1, 5, '#b0ffc0'); g.rect(x + a, y, 1, 5, '#b0ffc0'); } g.text('▼', f.livre.sx, f.livre.y - 24 + Math.sin(T * 0.2) * 2, '#a0ffb0', { align: 'center' }); }
    for (const q of f.pans) { if (q.t < 0) continue; const t = q.t / q.n, r = 5 + t * 11; g.oval(q.sx, q.sy - 2, r, r * 0.5, '#20081c', { alpha: 0.3 + t * 0.35 }); g.ring(q.sx, q.sy - 2, 17 - t * 3, 1, (T >> 2) & 1 ? '#ff4a30' : '#ffd040', 0.9); }
    if (f.rolo && f.rolo.t < 0) for (let i = 0; i < 4; i++) { const a = ((T >> 2) + i) & 3; g.text('►', 8 + a * 7, FAIXAS[i] - 8, '#ff5a30'); }
    ln = 0; for (const e of f.ents) { const x = e.x - p; if (e.k === 'v') { F.sombra(g, x, e.y, 5, 2); bota(e.y, KA.item.get('vale', T + e.x), x, e.y - 8 + Math.sin(T * 0.1 + e.x) * 1.5); } else if (e.k === 'c') { F.sombra(g, x, e.y, 9, 3); const b = A('torreI')[e.nome]; botaF(e.y - 0.2, () => g.disc(x, e.y - 14, 15 + Math.sin(T * 0.12) * 1.5, '#ffe890', { blend: 'add', alpha: 0.32 })); bota(e.y, b, x, e.y - 5 + Math.sin(T * 0.1 + e.x) * 2); } else if (e.k === 'z') { F.sombra(g, x, e.y, 9, 4); bota(e.y, F.pose(e.at, e.off ? 'tonto' : 'anda', T, e.off ? PI / 2 : e.vai > 0 ? PI / 2 : -PI / 2), x, e.y, F.vira); } else { F.sombra(g, x + e.w / 2 + 3, e.y - e.d / 2 + 3, e.w * 0.56, e.d * 0.55); bota(e.y, e.b, x + e.ax, e.y + e.ay); } }
    if (!f.oculta) { F.sombra(g, f.nx, f.ny, 13, 5); const jg = f.njoga > 0, b = f.npose ? F.poseT(F.at.neide, f.npose[0], f.npose[1] === undefined ? ((T >> 3) & 1) / 2 : f.npose[1], f.npose[2] || 0) : f.batida > 0 ? F.poseT(F.at.neide, 'golpe', 0.5, 0) : f.caiu > 0 ? F.pose(F.at.neide, 'tonto', T, PI / 2) : jg ? F.poseT(F.at.neide, 'joga', f.njoga > 16 ? 0 : 0.5, 0) : F.pose(F.at.neide, 'corre', T, 0); bota(f.ny, b, f.nx, f.ny, F.vira); }
    if (f.aj) { const a = f.aj; F.sombra(g, a.x, a.y, 10, 4); if (a.tipo === 'ping') bota(a.y + 1, A('ping').and[2][(T >> 2) & 1], a.x, a.y, true); else bota(a.y + 1, A('caixaK')[1 + ((T >> 2) & 3)], a.x, a.y); }
    if (f.rolo && f.rolo.t > 0) { const s = A('roloG')[(T >> 2) & 3]; for (let i = 0; i < 16; i++) bota(88 + i * 8, s[i], f.rolo.x, 88 + i * 8); g.rect(f.rolo.x - 6, 84, 22, 124, '#20081c', 0.25); }
    F.sombra(g, f.sx, f.sy, 9 - Math.min(4, f.z * 0.1), 4); const pis = k.inv > 0 && !S.rot && (T >> 2) & 1; if (!pis || f.fim) { const an = k.an === 'torre' && S.rot === null ? 'torre' : k.an, a = an === 'torre' ? Math.atan2(f.svy * 0.8, 1.2) : k.ang, b = F.pose(F.at.kinhu, an, T, a), fl = F.vira; bota(f.sy + 0.1, b, f.sx, f.sy - f.z, fl); botaF(f.sy + 0.2, () => desenhaTorre(g, f.sx + (an === 'torre' ? 2 : 0), f.sy - f.z - 36)); }
    const V = LST.slice(0, ln).sort((a, b) => a.z - b.z); for (const q of V) if (q.fn) { q.fn(); q.fn = null; } else g.spr(q.b, q.x, q.y, q.flip);
    for (const q of f.pans) { if (q.t < 0) continue; const t = q.t / q.n, x = U.lerp(f.nx + 10, q.sx, t), y = U.lerp(f.ny - 46, q.sy - 6, t) - Math.sin(t * PI) * 74; g.sprEx(A('c:' + q.b), x, y, { rot: q.t * 0.22, s: 1 + Math.sin(t * PI) * 0.9 }); }
    if (S.estrelas > 0) { S.estrelas--; for (let i = 0; i < 4; i++) { const a = T * 0.13 + i * PI / 2; g.spr(A('estrela'), f.sx + Math.cos(a) * 13, f.sy - 38 + Math.sin(a) * 4); } }
    if (f.topo) f.topo(g); fx.draw(g, p, 0); for (const b of S.baloes) desenhaBalao(g, b, p, 0); if (!f.fim) { g.colorMath('#ff2010', 'add', 0.05 + Math.sin(T * 0.08) * 0.035, 32, H); if (f.seg !== undefined && f.seg > 0) { const s = String(f.seg), q = f.seg <= 10; g.rect(W / 2 - 58, 25, 116, 13, '#160a1e', 0.7); g.text('PORTÃO FECHA EM ' + s, W / 2, 28, q && (T >> 3) & 1 ? '#ff6a50' : '#ffe070', { align: 'center' }); } }
  }
  function botFuga() {
    const f = S.f, v = {}; if (f.fim || S.rot) return {}; const lag = atrasado(undefined, Math.abs(f.svx) + Math.abs(f.svy)).lag; let sy = f.sy, vy = f.svy; for (const q of lag ? BH.L.slice(-lag) : []) { vy = U.approach(vy, ((q.down ? 1 : 0) - (q.up ? 1 : 0)) * 1.75, 0.3); sy = U.clamp(sy + vy, 104, 205); } let m = sy, mc = 1e9; for (let y = 104; y <= 204; y += 4) {
      let c = Math.abs(y - sy) * 0.34; for (const e of f.ents) { const dx = e.x - (f.p + f.sx); if (e.k === 'm' && dx + e.w > -8 && dx < 190 && y + 4 > e.y - e.d && y - 9 < e.y) c += 220 - Math.max(0, dx) * 0.7; if (e.k === 'z' && dx > -14 && dx < 170) { const t = dx / f.v, d = Math.abs(e.y1 - e.y0), q = ((e.t + t) * 0.85) % (d * 2), yy = e.y0 + Math.sign(e.y1 - e.y0) * (q < d ? q : d * 2 - q); if (Math.abs(yy - y) < 20) c += 120; } if ((e.k === 'c' || e.k === 'v') && dx > 0 && dx < 130 && Math.abs(e.y - y) < 9) c -= e.k === 'c' ? 26 : 9; if (e.k === 'b' && dx > -8 && dx < 120 && y + 2 > e.y - e.d && y - 6 < e.y) c += 12; }
      for (const q of f.pans) if (Math.abs(q.sx - f.sx) < 52) { if (Math.abs(q.sy - y) < 19) c += 260; else if ((q.sy - sy) * (q.sy - y) < 0 && q.n - q.t < 34 + lag) c += 150; } if (c < mc) { mc = c; m = y; } }
    if (m > sy + 1.5) v.down = true; else if (m < sy - 1.5) v.up = true; const alvo = 168, mira = f.pans.find(q => !q.faixa && Math.abs(q.sx - f.sx) < 26 && Math.abs(q.sy - f.sy) < 20); if (mira && mira.t > mira.n * 0.5) { if (f.sx > 150) v.left = true; else v.right = true; } else if (f.sx < alvo - 4) v.right = true; else if (f.sx > alvo + 14) v.left = true;
    const r = f.rolo, dr = r ? f.sx - r.x - 2.7 * lag : 999; if (r && r.t > 0 && dr < 34 && dr > 0) v.a = true; for (const e of f.ents) if (e.k === 'b' && !e.off) { const dx = e.x - (f.p + f.sx) - f.v * lag; if (dx > 4 && dx < 26 && sy + 4 > e.y - e.d && sy - 8 < e.y) v.a = true; } const ua = BH.L[BH.L.length - 1]; if (v.a && ua && ua.a) v.a = false; return atrasado(v);
  }

  /* ---------------------------------------------------------
     12. ENCURRALADO: "Era só pedir, menino!"
     --------------------------------------------------------- */
  function finalNeide() {
    const f = S.f, px = 262, KX = px; f.chapa = 0; S.dica = null; k.inv = 0; G.clearing = true; f.pinta = g => { const x = px, y = 80; g.spr(A('portao'), x, y); if (f.chapa > 0) { const h = Math.round(50 * f.chapa), c = A('chapaP'); g.clip(x - 36, y - 50, 72, h); g.spr(c, x - 36, y - 50 - 50 + h); g.clip(); } };
    S.rot = KA.co(function* () {
      if (G.log) G.log('fuga: chegou ao portão'); f.nx0 = f.nx; k.an = 'torre'; const x0 = f.sx, y0 = f.sy; yield* KA.tween(50, q => { f.sx = U.lerp(x0, KX, q); f.sy = U.lerp(y0, 102, q); f.svy = -1; f.nx = U.lerp(26, -50, q); }, 'lin'); sfx('metal'); yield* KA.tween(12, q => { f.chapa = q; }, 'inQuad'); f.chapa = 1; sfx('impact'); fx.shake(6, 24); fx.burst(f.p + KX, 82, { n: 16, cols: ['#ffd070', '#ffffff', '#a8b4cc'], spd: 3 }); f.sy = 104; k.ang = PI / 2; k.an = 'medo'; f.thv = 0.06; KA.audio.play('tensao'); yield 50; balao(k, 'Fechou. Fechou na minha cara.', 90); yield 90;
      // passos: a câmera treme, a sombra cresce
      f.oculta = false; f.ny = 150; f.npose = null; f.topo = g => { const q = f.somb || 0; if (q <= 0.02) return; const b = F.poseT(F.at.neide, f.somb >= 1 ? 'golpe' : 'anda', f.somb >= 1 ? 0 : 0.2, 0.7), s = 1.2 + q * 2.6; g.sprEx(b, KX + 20 - q * 52, 176 + q * 20, { flip: F.vira, s, mono: '#180420', alpha: 0.2 + q * 0.32 }); breu(g, 0.16 + q * 0.4, [{ x: f.sx, y: f.sy - 20, r: 50, i: 1.1, c: '#fff0c8' }, { x: f.nx, y: f.ny - 24, r: 42, i: 0.9, c: '#ffb090' }], '#180420', 34); }; for (let i = 0; i < 6; i++) { sfx('stomp', { vol: 0.5 + i * 0.1 }); fx.shake(2 + i * 0.7, 12); const a = f.nx, b = -30 + i * 44; yield* KA.tween(22, q => { f.nx = U.lerp(a, b, q); f.npose = ['anda', (q + (i & 1) * 0.5) % 1, 0]; f.somb = (i + q) / 6; }); f.npose = ['para', 0, 0]; yield 8; } yield* KA.tween(20, q => { f.ny = U.lerp(150, 128, q); }); f.npose = ['golpe', 0, -0.5]; f.somb = 1; k.ang = PI / 2; sfx('dun'); yield 50;
      const tem = f.torre.length - 4; ui.say([['neide', 'bravo', 'Três coxinhas. Um pudim.' + (tem > 0 ? ' E *' + tem + (tem > 1 ? ' andares* de comida' : ' andar* de comida') + ' na cabeça!' : '')], ['kinhu', 'susto', 'Eu posso explicar! É uma... *auditoria de sabor*!'], ['neide', 'bravo', '...'], ['kinhu', 'susto', 'Não me bate com o rolo. Bate com a *colher*.']]); yield () => !ui.busy;
      KA.audio.play('calma'); f.npose = ['ri', undefined, PI / 2]; f.somb = 0; fx.burst(f.p + f.nx, f.ny - 40, { n: 18, kind: 'star', cols: ['#ffe070', '#ffffff', '#ff9ab0'], spd: 2.6 }); sfx('crowd'); fx.shake(2, 20); yield 30; ui.say([['neide', 'feliz', 'HAHAHAHA! Era só *PEDIR*, menino!', { shake: 3 }], ['kinhu', 'normal', 'Pe... *pedir*?']]); yield () => !ui.busy; k.an = 'para'; f.npose = ['para', 0, 0]; f.ny = 118;
      ui.say([['neide', 'feliz', 'Trinta anos de cozinha e ninguém nunca quis *repetir o prato*. Você quis levar o prédio!'], ['neide', 'triste', 'O povo daqui anda sem fome, sem riso, *dormindo em pé*. E eu acho que é o café daquela máquina.'], ['kinhu', 'normal', 'O café? Eu tomo *dezesseis* por dia. E durmo muito bem!'], ['neide', 'normal', 'Então. Tem cheiro de café, cor de café... e *zero* de acordar. Pra mim, é *DESCAFEINADO*. Só não tenho prova.'], ['kinhu', 'susto', 'Dona Neide, isso é coisa que se diga *na hora do almoço*?!'], ['neide', 'feliz', 'Por isso eu passo o *meu* em casa, escondido. Leva esta *garrafa*: café *DE VERDADE*. Guarda bem. Você vai precisar.']]); yield () => !ui.busy;
      // a garrafa térmica aparece com pompa
      f.npose = ['para', 0, 0]; k.an = 'levanta'; S.termo = true; S.gar = 1; KA.audio.play('vitoria', { loop: false }); sfx('tada'); fx.confetti(40); yield 130; S.gar = 0; ui.toast('LISTA COMPLETA!', { t: 120 }); yield 30; ui.say([['neide', 'feliz', 'E amanhã tem *feijoada*. Entra pela porta da frente, viu?'], ['kinhu', 'feliz', 'Sim, senhora. Posso levar a *torre*?'], ['neide', 'feliz', 'Já tá levando, né, menino.']]); yield () => !ui.busy; G.score(f.torre.length * 250, f.p + KX, 60); ui.banner('TORRE DE ' + f.torre.length + ' ANDARES!', { kind: 'spin', h: 24, t: 100, y: 156 }); sfx('fireworks'); yield 80; f.fim = 2; if (G.log) G.log('final com a Dona Neide'); G.phaseClear(); yield 9999;
    });
  }
  function desenhaGarrafa(g) { S.garT = Math.min(1, (S.garT || 0) + (S.gar ? 0.06 : -0.08)); if (S.garT <= 0) return; const q = S.garT, x = W / 2, y = 112; g.rect(0, 0, W, H, '#180828', 0.62 * q); for (let i = 0; i < 12; i++) { const a = T * 0.01 + (i / 12) * TAU; g.poly([[x, y], [x + Math.cos(a) * 260, y + Math.sin(a) * 260], [x + Math.cos(a + 0.24) * 260, y + Math.sin(a + 0.24) * 260]], '#ffd060', { alpha: 0.2 * q, blend: 'add' }); } g.disc(x, y, 50 * q, '#fff0b0', { blend: 'add', alpha: 0.35 }); g.sprEx(A('termicaG'), x, y + 34, { sx: Math.cos(T * 0.05) * 0.18 + 0.95, sy: E.outBack(q), rot: Math.sin(T * 0.06) * 0.08 }); if (q > 0.9) { g.text('GARRAFA TÉRMICA', x, 168, '#ffe070', { align: 'center', scale: 2, outline: PAL.out }); g.text('conteúdo: café DE VERDADE (artigo raro)', x, 188, '#ffffff', { align: 'center' }); } }

  /* ---------------------------------------------------------
     13. A CENA
     --------------------------------------------------------- */
  KA.scene('fase4', {
    pausable: true,
    // só o que o ponto de partida usa: quem continua do meio não espera a arte das salas que já passou
    preload() { const n0 = (G.cp && G.cp.s) || 0, p0 = SALAS[n0], nomes = ['planta', 'pudim', 'termica', 'termicaI', 'olhos', 'estrela', 'porta:corredor', 'm:carrinho1', ...(p0 ? ['sala:' + p0.id, ...(p0.pre || []), ...(n0 ? [] : ['m:armario1']), ...new Set(p0.planta.movs.filter(m => m[0] !== 'micro').map(m => 'm:' + m[0]))] : fugaArte())]; return [...KA.item.preload(), ...F.gente(['kinhu', ...(p0 ? p0.gente : ['neide', 'juca', 'nivaldo', 'osmar', 'arlindo', 'dita'])]), ...KA.art.preload([...KA.art.defs.keys()].filter(n => n.startsWith('f4:c:'))), ...nomes.map(n => () => A(n)), () => { TEX = KA.gfx.tex(A('planta')); }]; },
    init(o) {
      T = 0; rng = U.rng(4007); if (!o.retry) { pegos.clear(); BH = null; for (const n in tombos) delete tombos[n]; } const cp = o.cp || {}; if (!TEX) TEX = KA.gfx.tex(A('planta')); for (const n in loops) desliga(n);
      S = { modo: 'intro', n: -1, am: cp.am || 0, cox: cp.cox || 0, pudim: !!cp.pudim, termo: false, rot: null, iris: null, dica: null, vistas: S && o.retry ? S.vistas : new Set(), baloes: [], uso: null, alT: 0, it: 0, pl: null, plE: 0, plF: 0, estrelas: 0, trof: null, cpN: cp.s === undefined ? -1 : cp.s }; G.stats.coinsTotal = TOTAL(); novoKinhu(0, 0);
      if (cp.s === undefined) KA.audio.play('fase4'); else entra(cp.s, { volta: o.retry, meio: cp.f });
    },
    update() {
      T++; if (G.stats.coins > G.stats.coinsTotal) G.stats.coinsTotal = G.stats.coins; /* os vales escondidos são bônus: nada de 134/119 no resultado */ if (S.modo === 'intro') return tickIntro(); if (S.dica && !ui.radios.length) { const d = S.dica; if (++d.t > d.dur || (d.cond && d.t > 30 && d.cond())) S.dica = null; }
      S.baloes = S.baloes.filter(b => ++b.t < b.dur); if (S.rot) { const r = S.rot; if (r.update() && S.rot === r) S.rot = null; } if (S.modo === 'fuga') return tickFuga(); R.t++;
      noTempoLivre(); tickKinhu(); if (!S.rot) for (const e of R.guardas) tickGuarda(e); if (R.s.tick) R.s.tick(); tickItens(); tickPortas(); miraCam();
      if (!S.rot && k.mv > 0.3) S.olhaX = U.approach(S.olhaX || 0, Math.cos(k.ang) * 30, 0.5); const ms = S.rot ? 0 : R.guardas.reduce((m, e) => Math.max(m, e.sus), 0); if (!R.s.escuro) { if (ms > 0.25) liga('heartbeat', { vol: 0.2 }).set({ vol: ms * 0.6 }); else desliga('heartbeat'); }
      const cz = R.guardas.some(e => CACA[e.est]); if (cz) { if (S.alT <= 0) KA.audio.play('alerta'); S.alT = 80; } else if (S.alT > 0 && --S.alT === 0) KA.audio.play('fase4');
    },
    draw(g) {
      if (!S) return; if (S.modo === 'intro') return desenhaIntro(g); if (S.modo === 'fuga') desenhaFuga(g); else desenhaSala(g);
      if (S.tum) { if (S.tum++ % 26 === 2) { sfx('stomp'); fx.shake(4, 12); } const q = (S.tum % 26) / 26, n = Math.floor(S.tum / 26); g.clear('#0c0410'); g.oval(W / 2, 120, 60 + q * 120, 24 + q * 50, '#5a1020', { alpha: 0.5 * (1 - q) }); g.text('TUM', W / 2 - 70 + (n % 3) * 70, 104 - Math.sin(q * PI) * 10, '#ff6a50', { align: 'center', scale: 2 + (n % 3), outline: PAL.out }); return; }
      hud(g); if (S.gar || S.garT > 0) desenhaGarrafa(g); desenhaDica(g); if (S.iris !== null) g.iris(U.clamp(k.x - cam.x, 0, W), U.clamp(k.y - cam.y - 16, 0, H), Math.pow(U.clamp01(S.iris), 1.4) * 460);
    },
    focus() { return S && S.modo !== 'intro' && k ? [U.clamp(k.x - cam.x, 0, W), U.clamp(k.y - cam.y - 16, 0, H)] : [W / 2, H / 2]; },
    exit() { for (const n in loops) desliga(n); G.loaded.fase4 = false; },
    bot() { if (S.modo === 'intro') return { a: S.it % 40 === 30 }; if (S.modo === 'fuga') return botFuga(); if (S.rot) return {}; return botAnda(R.s.alvo()); },
  });
  const TOTAL = () => SALAS.reduce((n, s) => n + (s.vales || []).length + (s.extra || 0), 0) + PISTA.reduce((n, q) => n + (q[1] === 'v' ? q[3] : 0), 0);
  F.debug = { caminho, vai, foge, CACA, visto: (x, y, f = 14, m = 0.3) => R.guardas.some(e => { if (e.cego || e.est === 'tonto' || e.est === 'cansa') return false; const d = hyp(x - e.x, y - e.y), al = alcance(e) + f; return d < 20 || (d < al && Math.abs(U.angDiff(e.ang, Math.atan2(y - e.y, x - e.x))) < e.ab + m && raio(e.x, e.y, Math.atan2(y - e.y, x - e.x), d, R.vis) >= d - 4); }), get S() { return S; }, get R() { return R; }, get k() { return k; }, cam, SALAS, montaSala, reta, pose, corpo, planeja, entra };
})(typeof window !== 'undefined' ? window : globalThis);
