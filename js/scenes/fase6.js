'use strict';
/* =========================================================
   FASE 6 — A REUNIÃO QUE PODIA SER UM E-MAIL (voo 3D)
   Kinhu voa numa cadeira de escritório com extintores de foguete
   por dentro de uma apresentação que nunca acaba.

   Coordenadas do jogo: s = distância percorrida no trilho,
   u = lado (direita positivo), v = altura. A lógica é toda reta;
   só na hora de desenhar o trilho faz as curvas (função em()).

    1. trilho e câmera         6. trechos (túnel, vale, organograma,
    2. objetos e colisão          tempestade, planilha)
    3. Kinhu, tiros, giro      7. chefes
    4. inimigos                8. desenho
    5. itens e cenário         9. robô e cena
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, G = KA.game, I = KA.input, fx = KA.fx, P3 = KA.P3, F6 = KA.f6, M = F6.M, T = F6.T, COR = F6.COR, CORES = F6.CORES, W = KA.W, H = KA.H, TAU = U.TAU, E = U.ease, Bmp = KA.Bmp;
  const sfx = (n, vol = 1, rate = 1, pan = 0) => KA.audio.sfx(n, { vol, rate, pan }), by = (a, b, c) => G.by(a, b, c), abs = Math.abs, sin = Math.sin, cos = Math.cos, lerp = U.lerp, clamp = U.clamp;
  const DK = 26, FOCO = 240, VIS = 440;                 // distância câmera→Kinhu, lente, alcance da visão
  let tick = 0, K = null, L = [], tiros = [], balas = [], cacos = [], bums = [], TR = null, nTR = 0, fila = [], prox = 0, co = null, trans = null, LC = 0, LR = 26, alvoLC = 0, alvoLR = 26, V0 = 4, V1 = 38, chefe = null, dica = null, rnd = U.rng(1), rota = 0, mira = null, vento = 0, rajada = null, raioT = 0, fim = null, cine = 0, laco = null, viuC = 0, pegos = 0;
  const cam = { u: 0, v: 20, roll: 0, pitch: -0.07, yaw: 0, f: FOCO };

  /* =========================================================
     1. TRILHO
     ========================================================= */
  const PASSO = 8, RX = new Float64Array(1400), RZ = new Float64Array(1400), RA = new Float64Array(1400); let RN = 2;
  // curvas: [[início, fim, ângulo total em radianos]...]
  function montaTrilho(comp, curvas = []) {
    RN = Math.min(1400, Math.ceil(comp / PASSO) + 90); let x = 0, z = 0, a = 0;
    for (let i = 0; i < RN; i++) { RX[i] = x; RZ[i] = z; RA[i] = a; const s = i * PASSO; for (const [s0, s1, t] of curvas) if (s >= s0 && s < s1) a += (t / (s1 - s0)) * PASSO * (1 - cos(((s - s0) / (s1 - s0)) * TAU)); x += sin(a) * PASSO; z += cos(a) * PASSO; }
  }
  const tr = { x: 0, z: 0, a: 0 };
  function trilho(s) {
    const q = s / PASSO; if (q < 0) { tr.x = RX[0] + sin(RA[0]) * s; tr.z = RZ[0] + cos(RA[0]) * s; tr.a = RA[0]; return tr; }
    const i = q | 0; if (i >= RN - 1) { const d = s - (RN - 1) * PASSO; tr.a = RA[RN - 1]; tr.x = RX[RN - 1] + sin(tr.a) * d; tr.z = RZ[RN - 1] + cos(tr.a) * d; return tr; }
    const f = q - i; tr.x = RX[i] + (RX[i + 1] - RX[i]) * f; tr.z = RZ[i] + (RZ[i + 1] - RZ[i]) * f; tr.a = RA[i] + (RA[i + 1] - RA[i]) * f; return tr;
  }
  const em = (s, u, v) => { trilho(s); return [tr.x + cos(tr.a) * u, v, tr.z - sin(tr.a) * u]; };
  const malha = (m, s, u, v, yaw = 0, pitch = 0, roll = 0, sc = 1, o) => { trilho(s); return F6.mesh(m, tr.x + cos(tr.a) * u, v, tr.z - sin(tr.a) * u, yaw + tr.a, pitch, roll, sc, o); };
  const placa = (b, s, u, v, w, h, yaw = 0, pitch = 0, roll = 0, o) => { trilho(s); F6.placa(b, tr.x + cos(tr.a) * u, v, tr.z - sin(tr.a) * u, w, h, yaw + tr.a, pitch, roll, o); };
  const sprite = (b, s, u, v, k, o) => { trilho(s); return F6.spr(b, tr.x + cos(tr.a) * u, v, tr.z - sin(tr.a) * u, k, o); };
  const proj = (s, u, v) => { trilho(s); return P3.project(tr.x + cos(tr.a) * u, v, tr.z - sin(tr.a) * u); };
  // posição aproximada na tela usando só o estado do jogo (serve à lógica, que também roda sem desenhar)
  const tela = (s, u, v) => { const d = s - K.s + DK; if (d < 4) return null; const k = cam.f / d; return { x: W / 2 + (u - cam.u) * k, y: H / 2 - (v - cam.v) * k + cam.f * cam.pitch, s: k, d }; };

  /* =========================================================
     2. OBJETOS
     cx = caixas de colisão [du, dv, ds, meia largura, meia altura, meia profundidade]
     fere: machuca ao encostar · hp: pode ser derrubado · solido: segura tiro
     ========================================================= */
  const SEM = [];
  const novo = o => { if (o.grupo && !o.grupo.cont) { o.grupo.cont = 1; F6.conta.prem += o.grupo.premio; } o = Object.assign({ s: 0, u: 0, v: 14, yaw: 0, pitch: 0, roll: 0, sc: 1, t: 0, hp: 0, fl: 0, cx: SEM, tras: 44, ds: 0, du: 0, dv: 0, morto: false }, o); L.push(o); if (o.ini) o.ini(o); return o; };
  const bate = (o, s, u, v, hw, hh, hd) => { for (const c of o.cx) if (abs(o.s + c[2] - s) < c[5] + hd && abs(o.u + c[0] - u) < c[3] + hw && abs(o.v + c[1] - v) < c[4] + hh) return c; return null; };
  const cacoCor = { '#2f7ff0': 0, '#ff8a24': 1, '#38c068': 2, '#e0409a': 3, '#ffc828': 4, '#8a50e0': 5, '#1cb4be': 6, '#e8344a': 7, branco: 8, ouro: 9, erro: 10, tinta: 11 };
  function explode(s, u, v, tam = 1, cores = [8, 9, 1]) {
    if (bums.length < 40) bums.push({ s, u, v, t: 0, tam }); const n = Math.round(6 + tam * 6);
    for (let i = 0; i < n && cacos.length < 130; i++) { const a = rnd() * TAU, q = (0.3 + rnd() * 0.7) * (0.5 + tam * 0.35); cacos.push({ s, u, v, ds: (rnd() - 0.2) * 1.4, du: cos(a) * q, dv: sin(a) * q + 0.25, t: 0, life: 26 + rnd() * 26, c: cores[i % cores.length], r: rnd() * 6, vr: (rnd() - 0.5) * 0.5, sc: 0.6 + rnd() * tam * 0.8 }); }
    const d = s - K.s; sfx(tam > 2 ? 'bigexplode' : 'explode', clamp(1.1 - d / 330, 0.25, 1), 0.9 + rnd() * 0.25, clamp((u - cam.u) / 50, -0.8, 0.8));
  }
  // primeira linha livre para letreiros: abaixo do HUD e, se houver, abaixo da caixa do rádio
  const livre = () => { const r = KA.ui.radios[0]; return r ? 50 + (r.h || 49) : 48; };
  function pontos(o, n) { const p = tela(o.s, o.u, o.v); if (p && p.x > 8 && p.x < W - 8) G.score(n, p.x, clamp(p.y - 10, 44, H - 30)); else G.score(n); }
  function texto(o, s, c = '#ffe070') { const p = tela(o.s, o.u, o.v); if (p) fx.text(clamp(p.x, 70, W - 70), clamp(p.y - 14, livre(), H - 40), s, c); }
  function derruba(o, como) {
    if (o.morto) return; o.morto = true; G.stats.kills++; G.addStress(o.est === undefined ? 8 : o.est); pontos(o, (o.pts || 100) * (como === 'giro' ? 2 : 1)); explode(o.s, o.u, o.v, o.tam || 1, o.cores);
    const q = o.grupo; if (q) { q.mortos++; if (q.mortos === q.n) { G.score(1000); sfx('tada', 0.6); fx.text(W / 2, Math.max(72, livre() + 4), 'FORMAÇÃO COMPLETA! +1000', '#ffe070'); premia(o, q.premio); } }
    if (o.aoCair) o.aoCair(o);
  }
  function leva(o, n, t) {
    if (K.morto && o.chefe) return; // sem empate: tiro que sobrou no ar não derrota o chefe de quem já caiu
    if (o.levar) return o.levar(o, n, t); o.hp -= n; o.fl = 7;
    if (o.hp <= 0) derruba(o, t && t.volta ? 'giro' : 'tiro'); else sfx('polyhit', 0.7, 0.9 + rnd() * 0.3);
  }
  const vivos = () => L.filter(o => o.hp > 0 && !o.morto && o.s > K.s && o.s < K.s + 260 && !o.cenario);

  function objetos() {
    for (let i = 0; i < L.length; i++) {
      const o = L[i]; if (o.morto) continue; const s0 = o.s, u0 = o.u, v0 = o.v; o.t++; if (o.fl > 0) o.fl--; if (o.fn) o.fn(o); if (o.morto) continue; o.ds = o.s - s0; o.du = o.u - u0; o.dv = o.v - v0;
      if (o.fere && !K.morto) { const c = bate(o, K.s, K.u, K.v, 2.0, 2.4, 1.6); if (c) toca(o, c); else if (o.raspa !== 0 && !o.passou && o.s < K.s - 1) { o.passou = 1; let m = 99; for (const q of o.cx) m = Math.min(m, Math.max(abs(o.u + q[0] - K.u) - q[3], abs(o.v + q[1] - K.v) - q[4])); if (m < 16) { sfx('whoosh', clamp(0.7 - m / 26, 0.1, 0.6), 0.8 + rnd() * 0.4, clamp((o.u - K.u) / 20, -0.9, 0.9)); if (m < 4.2 && K.inv <= 0 && o.cx[0][5] < 12 && tick > (K.rasp || 0)) { K.rasp = tick + 150; G.score(50); const p = tela(K.s, K.u, K.v); fx.text(p.x + (o.u > K.u ? 40 : -40), p.y - 6, 'RASPOU! +50', '#c8f4ff'); } } } }
      if (o.s < K.s - o.tras) o.morto = true;
    }
    let n = 0; for (const o of L) if (!o.morto) L[n++] = o; L.length = n;
  }
  function toca(o, c) { F6.conta.ult = o.tipo;
    if (o.encosta) { o.encosta(o, c); return; }
    if (o.leve && (K.giro > 0 || K.inv > 0)) { if (K.giro > 0) { derruba(o, 'giro'); fx.hitstop(2); } return; }
    if (K.inv > 0) return; machuca(1, o.u + c[0], o.v + c[1]); if (o.leve) derruba(o, 'batida');
  }
  function machuca(n, du, dv) {
    if (K.inv > 0 || K.morto || G.clearing || cine) return false; const p = tela(K.s, K.u, K.v), treino = TR.id === 'tunel'; let f = false; // o túnel é treino: a batida assusta, mas não tira coração
    if (treino) { sfx('hurt'); fx.shake(4, 14); fx.text(clamp(p.x, 90, W - 90), clamp(p.y - 52, livre() + 8, H - 40), 'TREINO: ESSA FOI DE GRAÇA!', '#a8f4ff', { life: 80 }); } else f = G.damage(n); K.inv = by(110, 90, 80); K.dano = 1; K.tonto = 26; K.carga = 0; fx.hitstop(5); fx.flash('#ff5040', 9, 0.3);
    fx.burst(p.x, p.y, { n: 18, spd: 3.6, cols: ['#ffffff', '#ffe49a', '#ff8130', '#e23040'], g: 0.08 }); if (du !== undefined) { K.vu += (K.u >= du ? 1 : -1) * 1.15; K.vv += (K.v >= dv ? 1 : -1) * 0.5; } if (f) morre(); return true;
  }
  function morre() { K.morto = 1; K.giro = 0; sfx('die'); fx.shake(6, 26); KA.audio.stop(0.6); if (laco) { laco.stop(); laco = null; } dica = null; }

  /* =========================================================
     3. KINHU
     ========================================================= */
  function novoK() { return { s: 0, u: 0, v: 18, vu: 0, vv: 0, bank: 0, arf: 0, mu: 0, mv: 0, vel: 1.6, velA: 1.6, inv: 60, giro: 0, gdir: 1, gcd: 0, carga: 0, cd: 0, tonto: 0, morto: 0, trava: false, some: false, alt: 0, cai: 0, comTiro: true, foguete: true, zoom: 1, rot: 0, vr: 0.19, treme: 0 }; }
  const GIRO = 30;
  function voa() {
    if (K.inv > 0 && --K.inv === 0) K.dano = 0; if (K.tonto > 0) K.tonto--; if (K.gcd > 0) K.gcd--;
    K.vel += (K.velA - K.vel) * 0.03; K.s += K.vel;
    if (K.morto) { K.morto++; K.velA = 0.2; K.vel *= 0.982; K.cai += 0.055; K.v -= K.cai * 0.5; K.vu *= 0.97; K.u += K.vu; K.rot += K.vr;
      if (TR.chao !== undefined && K.v < TR.chao + 2.6) { K.v = TR.chao + 2.6; if (K.cai > 0.45) { const p = tela(K.s, K.u, TR.chao); sfx('land', 0.9, 0.8); fx.shake(3 + K.cai * 2, 9); if (p) { fx.smoke(p.x, p.y, { n: 6, c: '#fff4e0', size: 8 }); fx.burst(p.x, p.y, { n: 10, spd: 3, up: 1.6, cols: ['#ffffff', '#ffe49a', '#c8dcff'], g: 0.12 }); } } K.cai *= -0.5; K.vr *= 0.45; K.vu *= 0.7; } if (K.morto % 5 === 0) { const p = tela(K.s, K.u, K.v); if (p) { fx.smoke(p.x, p.y, { n: 2, c: '#5c5674', size: 9 }); if (K.morto % 15 === 0) fx.burst(p.x, p.y, { n: 8, spd: 2.6, cols: ['#ffe49a', '#ff8130'], g: 0.05 }); } } if (K.morto === 84) G.die({ how: TR.id }); return; }
    const ax = K.trava ? 0 : I.axisX(), ay = K.trava ? 0 : -I.axisY(), solta = K.tonto > 0 ? 0.4 : 1;
    K.vu += (ax * 0.86 * solta - K.vu) * 0.105; K.vv += (ay * 0.7 * solta - K.vv) * 0.115;
    K.u += K.vu + vento; K.v += K.vv; LC = U.approach(LC, alvoLC, 0.42); LR = U.approach(LR, alvoLR, 0.42);
    const a = LC - LR, b = LC + LR; if (K.u < a) { K.u += (a - K.u) * 0.35; if (K.vu < 0) K.vu *= 0.6; } if (K.u > b) { K.u += (b - K.u) * 0.35; if (K.vu > 0) K.vu *= 0.6; } if (K.v < V0) { K.v = V0; if (K.vv < 0) K.vv = 0; } if (K.v > V1) { K.v += (V1 - K.v) * 0.4; if (K.vv > 0) K.vv *= 0.5; }
    K.bank += (clamp(K.vu / 0.86, -1.3, 1.3) * 38 - K.bank) * 0.16; K.arf += (clamp(K.vv / 0.7, -1, 1) - K.arf) * 0.14; K.mu += (ax * 0.2 + K.vu * 0.06 - K.mu) * 0.13; K.mv += (ay * 0.13 + K.vv * 0.06 - K.mv) * 0.13;
    // rodinhas no chão: faísca de papel
    if (TR.chao !== undefined && K.v < V0 + 0.6 && tick % 3 === 0) { const p = tela(K.s, K.u, TR.chao); if (p) fx.burst(p.x + (rnd() - 0.5) * 16, p.y, { n: 2, spd: 2, up: 1, cols: ['#ffffff', '#ffe49a', '#c8dcff'], life: 14, size: 2 }); if (tick % 24 === 0) sfx('step', 0.3, 1.6); }
    // giro completo da cadeira: rebate tiros, derruba o que encostar e dá um pulo para o lado
    if (K.giro > 0) { K.giro--; if (K.giro === 0) K.gcd = 14; } else if (!K.trava && K.gcd <= 0 && I.pressed('b')) { K.giro = GIRO; K.gdir = ax < 0 ? -1 : 1; if (ax) K.vu += ax * 0.95; if (ay) K.vv += ay * 0.5; sfx('barrel'); K.usouGiro = 1; }
    // tiro: aperto = chinelo-laser; segurar = rajada e carga; soltar com carga = chinelo teleguiado
    if (K.cd > 0) K.cd--; if (!K.trava && K.comTiro) {
      if (I.down('a')) { K.carga++; if (K.carga === CARGA) sfx('charge', 0.6); if (K.cd <= 0 && K.giro <= 0) { atira(); K.cd = 8; } } else { if (K.carga >= CARGA) teleguiado(); K.carga = 0; }
      if (I.pressed('c')) grita();
    } else K.carga = 0;
    mirar();
  }
  const CARGA = 44;
  // escolhe quem está na mira (ajuda generosa: quem aponta perto, acerta)
  function mirar() {
    let m = null, mb = 1; const lim = (K.carga >= CARGA ? 1.9 : 1) * by(1.35, 1, 0.8);
    for (const o of L) { if (!(o.hp > 0) || o.morto || o.semMira) continue; const d = o.s - K.s; if (d < 14 || d > (o.chefe ? 400 : 205)) continue; const au = o.au || 0, av = o.av || 0, eu = o.u + au - K.u - K.mu * d, ev = o.v + av - K.v - K.mv * d, r = Math.hypot(eu, ev) / ((7 + d * 0.085) * lim) + (o === mira ? -0.15 : 0) + d * 0.0007; if (r < mb) { mb = r; m = o; } }
    if (m && m !== mira && K.carga >= CARGA) sfx('lockon', 0.6); mira = m;
  }
  function atira() {
    const vt = 9.5; for (const l of [-1, 1]) { let du = K.mu * vt, dv = K.mv * vt; const s = K.s + 5, u = K.u + l * 2.7 * cos(K.bank * U.DEG), v = K.v + 0.9 - l * 2.7 * sin(K.bank * U.DEG); if (mira) { const tt = Math.max(2, (mira.s - s) / (vt - mira.ds + K.vel)); du = (mira.u + (mira.au || 0) + mira.du * tt - u) / tt; dv = (mira.v + (mira.av || 0) + mira.dv * tt - v) / tt; } tiros.push({ s, u, v, ds: vt + K.vel, du, dv, t: 0, n: 0.5, r: 1.5 }); }
    sfx('shoot', 0.5, 0.96 + rnd() * 0.1); K.coice = 4;
  }
  function teleguiado() { K.usouTele = 1; tiros.push({ s: K.s + 9, u: K.u + (tick & 1 ? 3 : -3), v: K.v + 1.5, ds: 5.2 + K.vel, du: K.mu * 5, dv: K.mv * 5 + 0.1, t: 0, n: 5, r: 3, alvo: mira, tele: true }); sfx('rocket', 0.8); K.coice = 10; fx.shake(2, 8); }
  function grita() {
    const p = tela(K.s, K.u, K.v); if (!G.scream(p.x, p.y)) return; for (const b of balas) { bums.push({ s: b.s, u: b.u, v: b.v, t: 0, tam: 0.5 }); G.score(20); } balas.length = 0;
    for (const o of L.slice()) if (o.hp > 0 && !o.morto && o.s > K.s - 10 && o.s < K.s + 300) { if (o.chefe) leva(o, o.max * 0.09, null); else if (!o.cenario || o.hp < 30) derruba(o, 'grito'); }
  }
  function tirosAndam() {
    let n = 0;
    for (const t of tiros) {
      t.t++; if (t.tele || t.volta) { const a = t.alvo; if (a && !a.morto && a.s > t.s) { const tt = Math.max(3, (a.s - t.s) / (t.ds - a.ds)), k = t.volta ? 0.3 : 0.2; t.du += ((a.u + (a.au || 0) - t.u) / tt - t.du) * k; t.dv += ((a.v + (a.av || 0) - t.v) / tt - t.dv) * k; } }
      const s0 = t.s; t.s += t.ds; t.u += t.du; t.v += t.dv; let ac = null, as = 1e9, ax = null;
      for (const o of L) { if (o.morto || !(o.hp > 0 || o.solido)) continue; if (o.s - 80 > t.s) continue; for (const c of o.cx) { const f = o.s + c[2] - c[5]; if (t.s >= f && s0 <= o.s + c[2] + c[5] + o.ds + 1 && f < as && abs(o.u + c[0] - t.u) < c[3] + (o.hp > 0 ? t.r : 0.2) && abs(o.v + c[1] - t.v) < c[4] + (o.hp > 0 ? t.r : 0.2)) { ac = o; as = f; ax = c; } } }
      if (ac) {
        const p = Math.max(as, s0); if (ac.hp > 0) leva(ac, t.n, t); else sfx('tac', 0.25, 1.3); if (t.tele) { explode(p, t.u, t.v, 1.8, [7, 9, 8]); fx.shake(3, 10); for (const o of L) if (o !== ac && o.hp > 0 && !o.morto && !o.chefe && Math.hypot(o.s - p, o.u - t.u, o.v - t.v) < 26) leva(o, 3, t); } else faisca(p, t.u, t.v); continue;
      }
      if ((TR.chao !== undefined && t.v < TR.chao) || t.t > (t.tele ? 52 : 22)) { if (t.tele) explode(t.s, t.u, t.v, 1.4, [7, 9, 8]); else if (t.t <= 22) faisca(t.s, t.u, TR.chao + 0.3); continue; } tiros[n++] = t;
    }
    tiros.length = n;
  }
  const faisca = (s, u, v) => { for (let i = 0; i < 3 && cacos.length < 130; i++) { const a = rnd() * TAU; cacos.push({ s: s - 1, u, v, ds: K.vel * 0.6 - 0.5, du: cos(a) * 0.5, dv: sin(a) * 0.5, t: 0, life: 9 + rnd() * 6, c: i ? 9 : 8, r: rnd() * 6, vr: 0.3, sc: 0.45 }); } };

  /* tiros dos inimigos: sempre visíveis por tempo suficiente antes de poder acertar */
  const VB = () => by(1.0, 1.25, 1.6), aviso = () => by(60, 45, 30), pode = (o, vb = VB()) => (o.s - K.s) / (K.vel + vb) > aviso() + 8 && o.s - K.s < 300;
  function bala(s, u, v, o = {}) { const vb = o.vb || VB(), tt = Math.max(10, (s - K.s) / (K.vel + vb)), tu = o.tu === undefined ? K.u : o.tu, tv = o.tv === undefined ? K.v : o.tv; balas.push(Object.assign({ s, u, v, ds: -vb, du: (tu - u) / tt, dv: (tv - v) / tt, t: 0, r: 1.7, m: null, sc: 1 }, o.x)); if (!o.mudo) sfx('zap', clamp(0.7 - (s - K.s) / 500, 0.15, 0.6), 1.1, clamp((u - cam.u) / 50, -0.8, 0.8)); }
  function balasAndam() {
    let n = 0;
    for (const b of balas) {
      b.t++; b.s += b.ds; b.u += b.du; b.v += b.dv; if (b.fn) b.fn(b); if (b.s < K.s - DK - 4 || b.t > 400 || (TR.chao !== undefined && b.v < TR.chao)) continue;
      if (!K.morto && abs(b.s - K.s) < 2.6 && abs(b.u - K.u) < b.r + 1.7 && abs(b.v - K.v) < b.r + 2.1) {
        if (K.giro > 0) { let a = null, d = 1e9; for (const o of L) if (o.hp > 0 && !o.morto && o.s > K.s + 12) { const q = Math.hypot(o.u + (o.au || 0) - K.u, o.v + (o.av || 0) - K.v) + (o.s - K.s) * 0.2; if (q < d) { d = q; a = o; } } tiros.push({ s: K.s + 4, u: b.u, v: b.v, ds: 6 + K.vel, du: 0, dv: 0, t: 0, n: 2.5, r: 3, volta: true, alvo: a }); sfx('catch', 0.8, 1.3); G.score(50); const p = tela(K.s, b.u, b.v); fx.ring(p.x, p.y, 20, '#a8f4ff', 12); fx.hitstop(2); G.addStress(3); K.rebateu = 1; continue; }
        if (K.inv <= 0) { F6.conta.ult = b.m === M.calabresa ? 'calabresa' : 'bala'; machuca(1, b.u, b.v); continue; }
      }
      balas[n++] = b;
    }
    balas.length = n;
  }

  /* =========================================================
     4. INIMIGOS
     ========================================================= */
  // caminho por pontos-chave [[tempo, distância à frente, u, v]...], suave
  const CP = [0, 0, 0];
  function caminho(p, t) {
    const n = p.length; if (t <= p[0][0]) { CP[0] = p[0][1]; CP[1] = p[0][2]; CP[2] = p[0][3]; return CP; } if (t >= p[n - 1][0]) { const q = p[n - 1]; CP[0] = q[1]; CP[1] = q[2]; CP[2] = q[3]; return CP; }
    let i = 0; while (t > p[i + 1][0]) i++; const a = p[i], b = p[i + 1], h = b[0] - a[0], k = (t - a[0]) / h, q = p[i - 1], w = p[i + 2], k2 = k * k, k3 = k2 * k;
    for (let c = 1; c < 4; c++) { const ma = q ? ((b[c] - q[c]) / (b[0] - q[0])) * h : b[c] - a[c], mb = w ? ((w[c] - a[c]) / (w[0] - a[0])) * h : b[c] - a[c]; CP[c - 1] = (2 * k3 - 3 * k2 + 1) * a[c] + (k3 - 2 * k2 + k) * ma + (3 * k2 - 2 * k3) * b[c] + (k3 - k2) * mb; } return CP;
  }
  const olha = (o, k = 0.6) => { const d = Math.max(20, o.s - K.s); o.yaw = Math.atan2(o.u - K.u, d) * k; o.pitch = Math.atan2(o.v - K.v, d) * -k; }; // vira de frente para o Kinhu
  const BICHO = {
    clipe: o => novo(Object.assign({ tipo: 'clipe', c: 0, hp: 1, cx: [[0, 0, 0, 4.2, 7, 2.4]], leve: true, fere: true, pts: 100, linha: 1.3, sc: 1.5, des: q => malha(M.clipe[q.c], q.s, q.u, q.v, q.yaw + (q.t < 0 ? 0 : 0), q.pitch, q.roll, q.sc, estilo(q)) }, o, { cores: [[0, 8], [7, 8], [2, 8], [4, 8]][o.c || 0] })),
    postit: o => novo(Object.assign({ tipo: 'postit', c: 0, hp: 1, cx: [[0, 0, 0, 5.6, 5.2, 2]], leve: true, fere: true, pts: 120, sc: 1.4, linha: 1.3, cores: [4, 8], des: q => malha(M.postit[q.c % 4][((q.t + 900) >> 2) & 3], q.s, q.u, q.v + sin(q.t * 0.4) * 0.7, q.yaw, q.pitch, q.roll, q.sc, estilo(q)) }, o)),
    donut: o => novo(Object.assign({ tipo: 'donut', hp: by(3, 4, 5), cx: [[0, 0, 0, 7.6, 7.6, 2.4]], leve: true, fere: true, pts: 300, tam: 1.8, sc: 1.18, est: 12, cores: [3, 6, 4, 1, 5], linha: 1.3, des: q => { const e = estilo(q); malha(M.donut, q.s, q.u, q.v, q.yaw * 0.5, q.pitch * 0.5, q.t * 0.05, q.sc, e); malha(M.olho, q.s, q.u, q.v, q.yaw, q.pitch, 0, q.sc * (q.carrega ? 1.15 + sin(tick * 0.6) * 0.12 : 1), q.carrega ? { linha: 1.2, tinta: ['#ff3050', 0.35] } : e); } }, o)),
    cursor: o => novo(Object.assign({ tipo: 'cursor', hp: 3, cx: [[0, 0, 0, 4.8, 6.4, 2]], leve: true, fere: true, pts: 250, tam: 1.4, sc: 1.35, cores: [8, 11, 5], linha: 1.2, des: q => { malha(M.cursor, q.s, q.u, q.v, q.yaw, q.pitch, q.roll, q.sc, estilo(q)); if (q.lx !== undefined) alvoNoAr(q.lx, q.ly, q.lt); } }, o)),
    popup: o => novo(Object.assign({ tipo: 'popup', c: 0, hp: 3, cx: [[0, 0, 0, 12.4, 8.4, 1.2]], fere: true, leve: true, pts: 200, tam: 1.6, cores: [8, 0, 7], linha: 1.2, sc: 1, est: 9, des: q => { const k = q.sc * E.outBack(clamp(q.t / 16, 0.02, 1)), e = estilo(q); malha(M.popup, q.s, q.u, q.v, q.yaw, 0, q.roll, k, e); placa(T.popup[q.c % 5], q.s, q.u, q.v, 24.2 * k, 16.4 * k, q.yaw, 0, q.roll, { fr: 1.05 * k, bias: 1.004, tinta: e.flash ? ['#ffffff', e.flash] : undefined }); } }, o)),
    seta: o => novo(Object.assign({ tipo: 'seta', hp: 1, cx: [[0, 0, 0, 3, 3, 5]], leve: true, fere: true, pts: 150, sc: 1.35, cores: [7, 8], linha: 1.1, raspa: 0, des: q => { malha(M.seta, q.s, q.u, q.v, -Math.atan2(q.du * 3, 3), Math.atan2(q.dv * 3, 3), q.t * 0.12, q.sc, estilo(q)); raioJato(q.s + 7, q.u, q.v); } }, o)),
    ref: o => novo(Object.assign({ tipo: 'ref', hp: by(3, 4, 5), cx: [[0, 0, 0, 5.4, 5.4, 5.4]], leve: true, fere: true, pts: 300, tam: 1.7, sc: 1.2, est: 11, cores: [10, 7, 8], linha: 1.3, des: q => { malha(M.ref, q.s, q.u, q.v, q.yaw, q.pitch, q.roll, q.sc, estilo(q)); placa(T.ref, q.s, q.u, q.v, 9 * q.sc, 9 * q.sc, q.yaw, q.pitch, q.roll, { fr: 4.8 * q.sc, bias: 1.004 }); } }, o)),
    canhao: o => novo(Object.assign({ tipo: 'canhao', hp: by(2, 3, 4), cx: [[0, 1.5, 0, 3.4, 4, 3.4]], av: 2, leve: true, fere: true, pts: 250, tam: 1.3, est: 10, cores: [8, 7, 11], linha: 1.3, sc: 1.5, des: q => malha(M.canhao, q.s, q.u, q.v, q.yaw, 0, 0, q.sc, Object.assign(estilo(q), q.carrega ? { tinta: ['#ff4060', 0.4 + sin(tick * 0.7) * 0.2] } : {})) }, o)),
  };
  const estilo = q => ({ linha: q.linha, flash: q.fl > 0 ? (q.fl / 7) * (q.cenario ? 0.18 : 0.42) : 0, st: q.s < K.s - 1 ? 7 : 16 });
  const TRANSL = { modo: 1, k: 0.3 }, NADA = {}, passou = q => (q.s < K.s + 5 ? TRANSL : NADA);
  const raioJato = (s, u, v) => F6.raio(em(s, u, v), em(s + 5 + sin(tick * 0.9) * 2, u, v), 1.3, 0.2, ['#ff6a28', '#ffe49a']);
  // mira vermelha que aparece no plano do Kinhu quando alguém escolhe onde atacar
  const ALV = []; function alvoNoAr(u, v, t) { ALV.push([u, v, t]); }
  function desAlvo(u, v, t) { const p = proj(K.s, u, v); if (!p) return; const k = 1 - clamp(t / 45, 0, 1), r = 13 + k * 22, g = KA.gfx, c = '#ff3050'; for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.78 + k * 2, x = p.x + cos(a) * r, y = p.y + sin(a) * r; g.line(x - cos(a) * 6, y - sin(a) * 6, x, y, '#20041a'); g.line(x - cos(a) * 6 + 1, y - sin(a) * 6, x + 1, y, c); g.line(x - cos(a) * 6, y - sin(a) * 6 + 1, x, y + 1, c); } g.ring(p.x, p.y, r * 0.55, 2.6, '#20041a'); g.ring(p.x, p.y, r * 0.55, 1.5, c); if ((tick >> 2) & 1) g.disc(p.x, p.y, 1.6, '#ffffff'); }

  /* esquadrilha: n bichos no mesmo caminho. o = { atraso entre um e outro, off(i) => [u, v, d], tiro: [começo, intervalo], ex: campos extras } */
  function esquadra(tipo, n, pts, o = {}) {
    const gr = { n, mortos: 0, premio: o.premio === undefined ? 1 : o.premio }, tot = pts[pts.length - 1][0], c0 = LC, R = [];
    for (let i = 0; i < n; i++) {
      const f = o.off ? o.off(i, n) : [0, 0, 0], ex = typeof o.ex === 'function' ? o.ex(i) : o.ex;
      R.push(BICHO[tipo](Object.assign({ grupo: gr, t: -(o.atraso || 0) * i, s: K.s + pts[0][1] + (f[2] || 0), u: c0 + pts[0][2] + f[0], v: pts[0][3] + f[1], fn: q => {
        const p = caminho(pts, q.t), u0 = q.u, v0 = q.v; q.s = K.s + p[0] + (f[2] || 0); if (!q.vista) { if (p[0] > 60) q.vista = 1; q.fere = !!q.vista; } q.u = c0 + p[1] + f[0]; q.v = p[2] + f[1]; if (o.gira) { const a = q.t * o.gira + (i / n) * TAU, r = o.raio * clamp(q.t / 50, 0, 1); q.u += cos(a) * r; q.v += sin(a) * r; }
        q.roll += (clamp((q.u - u0) * 0.5, -0.8, 0.8) - q.roll) * 0.1; olha(q); if (tipo === 'clipe' && q.t > 0 && q.t < 34) q.yaw += (1 - q.t / 34) * 6.28; if (q.t >= tot) { q.morto = true; return; }
        if (o.tiro && q.t > o.tiro[0] && Math.floor((q.t - o.tiro[0] + i * 23) % Math.round(o.tiro[1] * by(1.7, 1, 0.75))) === 0 && pode(q)) bala(q.s - 3, q.u, q.v, o.bla ? { x: { m: M.letrasBla[(i + q.t) % 3].m, r: 2.4, sc: 0.8 } } : {});
      } }, ex)));
    }
    return R;
  }
  // donut parado no ar (ou deslizando) que encara, carrega e atira
  const vigia = (s, u, v, o = {}) => BICHO.donut(Object.assign({ s, u, v, u0: u, v0: v, fn: q => { q.u = q.u0 + sin(q.t * 0.024 + (o.fase || 0)) * (o.amp || 0); q.v = q.v0 + sin(q.t * 0.05) * 1.6; olha(q, 1); const c = q.t % by(150, 104, 80); q.carrega = c > by(110, 70, 54) && pode(q); if (c === 0 && pode(q)) { bala(q.s - 4, q.u, q.v); if (G.diff === 2) bala(q.s - 4, q.u, q.v, { tu: K.u + 9, mudo: true }); } } }, o));
  // cursor: persegue, escolhe onde vai clicar (mira vermelha) e mergulha
  const cursorMau = (u, v, o = {}) => BICHO.cursor(Object.assign({ s: K.s + 380, u: LC + u, v, d: 380, fase: 0, fn: q => {
    const T0 = 90, TA = by(70, 52, 40); if (q.t < T0) { q.d += (120 - q.d) * 0.06; q.u += clamp(K.u + u * 0.35 - q.u, -0.5, 0.5); q.v += clamp(K.v + 4 - q.v, -0.4, 0.4); q.roll = sin(q.t * 0.1) * 0.2; olha(q); }
    else if (q.t < T0 + TA) { if (q.lx === undefined) { q.lx = K.u; q.ly = K.v; sfx('lockon', 0.7); } q.lt = q.t - T0; q.d += 0.25; q.roll = sin(q.t * 0.9) * 0.16; if (q.lt < TA * 0.4) { q.lx = lerp(q.lx, K.u, 0.1); q.ly = lerp(q.ly, K.v, 0.1); } olha(q); }
    else { const k = q.t - T0 - TA; if (k === 0) { q.u1 = q.u; q.v1 = q.v; q.d1 = q.d; sfx('whoosh', 0.8, 1.3); } const e = k / 30; q.d = lerp(q.d1, 0, e); q.u = lerp(q.u1, q.lx, Math.min(1, e * 1.1)); q.v = lerp(q.v1, q.ly, Math.min(1, e * 1.1)); q.roll += 0.3; if (e > 1) q.lx = undefined; if (e > 1.6) q.morto = true; }
    q.s = K.s + q.d;
  } }, o));
  // seta-míssil: persegue devagar (dá para desviar, atirar ou girar)
  const missil = (s, u, v) => { sfx('rocket', 0.5, 1.2); return BICHO.seta({ s, u, v, vu: 0, vv: 0, fn: q => { const d = q.s - K.s; if (d > 34) { q.vu += clamp(K.u - q.u, -1, 1) * 0.02; q.vv += clamp(K.v - q.v, -1, 1) * 0.02; const m = by(0.24, 0.34, 0.44); q.vu = clamp(q.vu, -m, m); q.vv = clamp(q.vv, -m, m); } q.u += q.vu; q.v += q.vv; q.s -= by(0.5, 0.8, 1.1); if (tick % 3 === 0) cacos.push({ s: q.s + 8, u: q.u, v: q.v, ds: 0.4, du: 0, dv: 0.05, t: 0, life: 14, c: 8, r: 0, vr: 0.1, sc: 0.7 }); } }); };

  /* =========================================================
     5. ITENS E CENÁRIO
     ========================================================= */
  F6.conta = { v: 0, prem: 0, pago: 0, ult: '' }; const vale = (s, u, v, o) => F6.conta.v++ < 0 ? null : novo(Object.assign({ tipo: 'vale', s, u, v, item: true, k: 0.17, fn: pegavel, pega: q => { const p = tela(q.s, q.u, q.v) || { x: W / 2, y: H / 2 }; G.coin(1, p.x, p.y); }, des: q => sprite(KA.item.get('vale', q.t + q.s), q.s, q.u, q.v, q.k) }, o));
  function pegavel(q) {
    const d = q.s - K.s; if (q.vai) { q.vai++; const k = clamp(q.vai / 40, 0, 1) * 0.3; q.s += K.vel + (K.s - q.s) * k + (q.v3 || 0) * (1 - k * 3); q.u += (K.u - q.u) * k + (q.v1 || 0); q.v += (K.v - q.v) * k + (q.v2 || 0); q.v1 *= 0.93; q.v2 *= 0.93; if (abs(d) < 4 && abs(q.u - K.u) < 5) pega(q); if (q.vai > 200) q.morto = true; return; }
    const h = Math.hypot(q.u - K.u, q.v - K.v); if (d < 34 && d > -6 && h < 9.5) { q.u += (K.u - q.u) * 0.2; q.v += (K.v - q.v) * 0.2; } if (d < 3 && d > -7 && h < 7) pega(q);
  }
  const pega = q => { if (q.morto || K.morto) return; q.morto = true; q.pega(q); };
  // prêmio de formação: vales que saltam e vêm até o Kinhu
  function premia(o, n) { F6.conta.pago += n; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; vale(o.s, o.u, o.v, { vai: 1, v1: cos(a) * 0.9, v2: sin(a) * 0.9, v3: 0 }); } }
  const fio = (n, s, ds, fu, fv, o) => { for (let i = 0; i < n; i++) vale(s + i * ds, typeof fu === 'function' ? fu(i) : fu, typeof fv === 'function' ? fv(i) : fv, o); };
  // anel de pizza: passar por dentro cura
  const anel = (s, u, v, o) => novo(Object.assign({ tipo: 'anel', s, u, v, item: true, r: 8.4, fn: q => { q.s += q.anda || 0; if (!q.foi && q.s <= K.s + 1) { q.foi = 1; if (!K.morto && Math.hypot(q.u - K.u, q.v - K.v) < q.r) { const p = tela(K.s, K.u, K.v); fx.ring(p.x, p.y, 60, '#ffd24a', 18); fx.burst(p.x, p.y, { n: 16, spd: 3.4, cols: ['#ffd24a', '#ffffff', '#f05a40'], kind: 'star', size: 5, g: 0 }); q.pegou = 1; if (q.pega) q.pega(q); else { sfx('eat', 0.8); G.heal(1); fx.text(p.x, p.y - 26, 'PIZZA! +1', '#ffe070'); } } } }, des: q => { if (q.pegou) return; malha(M.anel, q.s, q.u, q.v, sin(q.t * 0.05) * 0.35, 0, q.t * 0.03, 1.1, { linha: 1.3, luz: 0.12, st: q.s < K.s ? 8 : 16 }); } }, o));
  const figura = (i, s, u, v) => novo({ tipo: 'fig', s, u, v, item: true, fn: q => { pegavel(q); if (q.t % 16 === 0) { const p = tela(q.s, q.u, q.v); if (p && p.d < 200) fx.spark(p.x + (rnd() - 0.5) * 24, p.y + (rnd() - 0.5) * 24, { size: 4 }); } }, pega: q => { if (q.cobaia) return; G.sticker(i); const p = tela(q.s, q.u, q.v); if (p) fx.burst(p.x, p.y, { n: 22, spd: 3.6, kind: 'star', size: 6, g: 0 }); }, des: q => sprite(KA.item.get('figurinha', q.t), q.s, q.u, q.v + sin(q.t * 0.08), 0.26, { alpha: G.hasSticker(i) ? 0.5 : 1 }) });
  // cenário simples: malha parada (não machuca)
  const cen = (m, s, u, v, o) => novo(Object.assign({ tipo: 'cen', m, s, u, v, cenario: true, des: q => malha(q.m, q.s, q.u, q.v, q.yaw, q.pitch, q.roll, q.sc, { st: q.s < K.s ? 9 : 16, linha: q.linha }) }, o));
  // barra do gráfico: v = altura do topo
  const barra = (s, u, h, c, o = {}) => novo(Object.assign({ tipo: 'barra', m: o.larga ? M.barraLarga[c] : M.barra[c], s, u, v: h, solido: true, fere: true, cx: [[0, -50, 0, o.larga ? 13 : 6, 50, 6]], tras: 50, des: q => { malha(q.m, q.s, q.u, q.v, 0, 0, 0, 1, { st: q.s < K.s - 1 ? 6 : 16 }); if (q.seta) placa(T.setas[q.dv >= -0.01 ? 0 : 1], q.s, q.u, q.v - 7, 8, 8, 0, 0, 0, { fr: 6.1, bias: 1.004 }); } }, o));
  // barra que sobe e desce (a seta na frente mostra para onde vai)
  const pistao = (s, u, c, h0, h1, per, fase = 0, o = {}) => barra(s, u, h0, c, Object.assign({ seta: true, fn: q => { const k = 0.5 - 0.5 * cos((tick / per) * TAU + fase); q.v = lerp(h0, h1, U.smooth(k)); } }, o));
  const telaSlide = (i, s, u, v, w = 40, yaw = 0, o) => novo(Object.assign({ tipo: 'slide', s, u, v, cenario: true, des: q => { const h = w * 0.5625; malha(M.moldura, q.s, q.u, q.v, yaw, 0, q.roll, w / 40, { linha: 1.1, st: q.s < K.s ? 8 : 16 }); placa(T.slides[i], q.s, q.u, q.v, w, h, yaw, 0, q.roll, Object.assign({ fr: 0.9 * (w / 40), bias: 1.004 }, passou(q))); } }, o));
  const moinho = (s, u, v = 0, vr = 0.03) => novo({ tipo: 'moinho', s, u, v, solido: true, fere: true, cx: [[0, 16, 0, 3, 16, 3], [0, 32, -5, 12.5, 12.5, 2.4]], des: q => { const st = q.s < K.s ? 7 : 16; malha(M.moinhoTorre, q.s, q.u, q.v, 0, 0, 0, 1, { linha: 1.1, st }); malha(M.moinhoPizza, q.s - 5, q.u, q.v + 32, 0, 0, q.t * vr, 1, { linha: 1.2, st }); } });
  // pizza gigante que vem rolando em zigue-zague pelo vale, batendo nas paredes
  const rolo = (u, d) => { const R = 14.4, cx = [-2, -1, 0, 1, 2].map(() => [0, 0, 0, 3.4, 5, 3.4]), o = novo({ tipo: 'rolo', s: K.s + 420, u, v: R, d, gira: 0, giro: d * 0.95, hp: by(6, 9, 12), fere: true, leve: true, pts: 600, est: 14, tam: 2.6, cores: [4, 9, 7, 2, 0], raspa: 0, tras: 50, cx, fn: q => { const v = by(0.6, 0.85, 1.1); q.s -= v; q.u += q.d * 0.62; if (abs(q.u) > 20 && q.u * q.d > 0) { q.d *= -1; sfx('impact', clamp(1 - (q.s - K.s) / 300, 0.1, 0.8), 1.2); if (q.s - K.s < 160) fx.shake(2, 8); } q.giro += (q.d * 0.95 - q.giro) * 0.14; q.gira += 0.075; const c = cos(q.giro), s = sin(q.giro); cx.forEach((b, i) => { const x = (i - 2) * 5.6; b[0] = x * c; b[2] = -x * s; b[4] = Math.sqrt(R * R - x * x); b[3] = 1.6 + abs(c) * 2.6; b[5] = 1.6 + abs(s) * 2.6; }); if (tick % 5 === 0) cacos.push({ s: q.s + 6, u: q.u, v: 1, ds: 0.3, du: (rnd() - 0.5) * 0.6, dv: 0.5, t: 0, life: 18, c: 8, r: 0, vr: 0.3, sc: 0.8 }); }, aoCair: q => premia(q, 1), des: q => malha(M.moinhoPizza, q.s, q.u, q.v, q.giro, 0, q.gira, R / 17, { linha: 1.5, flash: q.fl / 10, st: q.s < K.s ? 7 : 16 }) }); return o; };
  // seta de tendência gigante: zigue-zague que nasce do chão (ou cai do céu) e vira obstáculo
  const LINHA = [[-52, -14], [-30, 8], [-16, -4], [8, 18], [20, 27]], CXS = []; for (let i = 0; i + 1 < LINHA.length; i++) { const [a, b] = [LINHA[i], LINHA[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5); for (let k = 0; k < n; k++) CXS.push([a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, a[1] + ((b[1] - a[1]) * (k + 0.5)) / n, 0, 3.4, 3.4, 4.4]); }
  const tendencia = (s, v, esp, deOnde = -1) => novo({ tipo: 'tendencia', s, u: 8 * (esp ? -1 : 1), v: v + deOnde * 90, v1: v, solido: true, fere: true, tras: 60, cx: CXS.map(c => (esp ? [-c[0], c[1], c[2], c[3], c[4], c[5]] : c)), fn: q => { const d = q.s - K.s; if (d < 300) { const k = clamp((300 - d) / 130, 0, 1); q.v = lerp(q.v1 + deOnde * 90, q.v1, E.outBack(k)); if (!q.som) { q.som = 1; sfx('whoosh', 0.8, 0.6); } if (k >= 1 && !q.bum) { q.bum = 1; sfx('impact', 0.7); fx.shake(3, 12); } } }, des: q => malha(M.setona, q.s, q.u, q.v, esp ? Math.PI : 0, 0, 0, 1, { linha: 1.6, st: q.s < K.s ? 7 : 16 }) });

  /* ---------- montagem dos trechos ---------- */
  const ja = (s, fn) => fila.push([s, fn]), la = (s, fn) => fila.push([s - VIS, fn]);   // ja = quando o Kinhu chega em s; la = coisa que FICA em s (nasce ao longe)
  const ajuda = (teclas, txt, t = 300, ok) => { dica = { teclas, txt, t: 0, dur: t, ok }; };
  const fala = (q, t, o) => KA.ui.radio(q, t, Object.assign({ t: 62 + Math.round(t.length * 2.6) }, o)), bia = (t, o) => fala('bia', t, o);

  /* =========================================================
     6. TRECHOS
     ========================================================= */
  const TRECHOS = [
    /* ---------- 0. o túnel do projetor (aprender a voar) ---------- */
    { id: 'tunel', nome: '', comp: 1900, vel: 1.55, v: [3, 38], ceu: 'tunel', nevoa: { c: '#4a1c88', near: 60, far: 400 }, amb: 0.5, luz: [-0.2, 0.5, -0.85],
      monta() {
        K.foguete = false; K.trava = true; K.comTiro = false; K.velA = 1.3; let ex = null;
        co = KA.co(function* () {
          sfx('warp'); K.zoom = 4.2; K.rot = 0; yield* KA.tween(66, k => { K.zoom = lerp(4.2, 1, k); K.rot = (1 - k) * -9; }, 'outCubic'); K.zoom = 1; K.rot = 0; yield 10;
          KA.ui.say([['kinhu', 'grito', 'EU SÓ VIM AVISAR QUE ISSO PODIA SER UM *E-MAIL*!', ], ['bia', 'susto', 'Kinhu! O projetor te jogou *DENTRO* da apresentação! A Dona Vera está presa no último slide!'], ['kinhu', 'susto', 'E eu estou caindo numa *cadeira de escritório*!'], ['bia', 'pensa', 'Então pilota ela, ué. Segura esses *extintores*!']].map((l, i) => (i ? l : { who: l[0], emo: l[1], text: l[2], shake: 3 })), { id: 'f6-inicio', top: true }); yield 2;
          ex = novo({ tipo: 'ext', s: K.s, u: 0, v: 0, k: 0, fn: q => { q.s = K.s; }, des: q => { for (const l of [-1, 1]) malha(M.extintor, K.s + 1, K.u + l * lerp(46, 4, q.k), K.v - 2 + (1 - q.k) * 14, 0, q.k * 0.9, (1 - q.k) * l * 9, lerp(1.8, 0.8, q.k), { linha: 1.2 }); } }); sfx('whoosh'); yield* KA.tween(34, k => { ex.k = k; }, 'inQuad'); ex.morto = true; K.foguete = true; sfx('metal'); sfx('rocket'); fx.flash('#ffffff', 10, 0.5); fx.shake(5, 18); const p = tela(K.s, K.u, K.v); fx.burst(p.x, p.y + 8, { n: 26, spd: 4.4, cols: ['#ffffff', '#dcecff', '#a8d4ff'] }); fx.ring(p.x, p.y, 90, '#ffffff', 20);
          KA.ui.banner('CADEIRA TURBO!', { kind: 'slam', h: 26, t: 70, y: 66 }); K.trava = false; K.velA = 1.55; laco = KA.audio.loop('fly', { vol: 0.35 }); ajuda(['◄▲▼►'], 'VOAR: passe por dentro das pizzas', 420);
        });
        const base = 330; for (const [s, u, v] of [[0, 0, 20], [120, -15, 24], [240, 14, 13]]) la(base + s, () => anel(base + s, u, v, { pega: () => { sfx('catch'); G.score(200); premia({ s: K.s + 6, u: K.u, v: K.v }, 1); } }));
        la(base + 300, () => fio(3, base + 300, 16, i => 14 - i * 5, i => 13 + sin(i * 0.9) * 5));
        ja(620, () => { K.comTiro = true; ajuda(['a'], 'ATIRAR (segure = rajada)', 420, () => G.stats.kills >= 3); bia('Janelinhas inúteis à frente! *Atira nelas* com o chinelo-laser!', { id: 'f6-tiro', emo: 'fala' }); });
        [[830, -13, 24, 0], [890, 12, 16, 2], [950, 0, 27, 3]].forEach(([s, u, v, c]) => ja(s - 230, () => BICHO.popup({ s, u, v, c, hp: 2, dano: 0, est: 14 })));
        ja(960, () => { ajuda(['a'], 'SEGURE até a mira ficar vermelha e SOLTE!', 460, () => K.usouTele); esquadra('clipe', 5, [[0, 390, 0, 24], [80, 130, 0, 24], [420, 104, 0, 22], [500, 200, 0, 90]], { gira: 0.03, raio: 9, ex: i => ({ c: i % 4 }) }); });
        ja(1330, () => { ajuda(['b'], 'GIRO DA CADEIRA: devolve os tiros!', 460, () => K.rebateu); bia('Esse donut é *blindado*! Espera ele atirar e *gira a cadeira*!', { id: 'f6-giro', emo: 'fala' }); donutBlindado(); });
      },
      saida: 'cubo' },

    /* ---------- 1. o vale dos gráficos ---------- */
    { id: 'vale', nome: 'VALE DOS GRÁFICOS', sub: 'crescer é preciso (desviar também)', comp: 4350, vel: 1.75, chao: 0, v: [3.6, 38], ceu: 'ceuVale', hor: 190, piso: 'papel', sc: 2, nevoa: { c: '#fff4dc', near: 190, far: 430 }, luz: [-0.45, 0.8, -0.5], curvas: [[300, 1000, 0.5], [1200, 1900, -0.8], [2500, 3400, 0.7], [3500, 4300, -0.5]], saida: 'persiana',
      monta() {
        const r = U.rng(61); let a = 34, b = 46; const faixa = s => 41 + 23 * (U.smooth((s - 2440) / 160) - U.smooth((s - 3440) / 160));
        for (let i = 0, s = 90; s < 4700; s += 23, i++) { const g = Math.floor(s / 900) % 4; a = clamp(a + (r() - 0.48) * 26, 16, 74); b = clamp(b + (r() - 0.48) * 26, 16, 74); const cs = [[0, 6], [2, 4], [1, 3], [5, 0]][g], c1 = cs[i & 1], c2 = cs[(i + 1) & 1], f = faixa(s), qda = 1 - 0.8 * U.smooth(clamp((s - 3900) / 380, 0, 1)), h1 = a * qda, h2 = b * qda, x = r() * 7; // no fim do vale o mercado despenca (o último balão comenta)
 la(s, () => { cen(M.barra[c1], s, -f - x, h1); cen(M.barra[c2], s, f + 7 - x, h2); }); if (i % 3 === 0) { const y = (20 + r() * 40) * qda; la(s, () => { cen(M.barraLarga[c2], s, -f - 34, h1 * 0.7 + y); cen(M.barraLarga[c1], s, f + 34, h2 * 0.7 + y); }); } }
        // balões: colocados onde nenhum rádio tapa a faixa
        [[620, -9], [1080, 8], [1690, -7], [4240, 0]].forEach(([s, u], i) => la(s, () => balao(s, u, i)));
        // aquecimento
        la(330, () => telaSlide(0, 330, -27, 27, 34, -0.35)); la(300, () => fio(3, 300, 24, i => sin(i * 1.4) * 11, i => 15 + cos(i * 0.8) * 5));
        ja(150, () => esquadra('clipe', 5, [[0, 400, 0, 30], [80, 150, 0, 25], [170, 118, -13, 20], [260, 108, 13, 21], [350, 96, 0, 24], [430, 240, 0, 80]], { off: i => [(i - 2) * 9, -abs(i - 2) * 4 + 4, abs(i - 2) * 9] }));
        for (const [s, u, h, c] of [[720, -13, 31, 3], [800, 13, 36, 1], [890, 0, 22, 4], [980, -20, 40, 0], [980, 20, 40, 0]]) la(s, () => barra(s, u, h, c)); la(890, () => fio(3, 876, 14, 0, 28));
        ja(760, () => esquadra('clipe', 6, [[0, 420, -34, 20], [90, 190, 20, 28], [170, 120, -18, 16], [250, 90, 16, 26], [330, 40, -10, 18], [370, -36, 4, 34]], { atraso: 13, tiro: [70, 160], bla: true, ex: { c: 1 } }));
        la(1130, () => moinho(1130, -19)); la(1240, () => moinho(1240, 19, 0, -0.03)); la(1240, () => telaSlide(5, 1290, -30, 26, 36, -0.4)); la(1180, () => fio(3, 1130, 34, i => (i < 2 ? 12 : -12), 20));
        // barras que sobem e descem
        ja(1050, () => bia('As barras *sobem e descem*! A setinha mostra pra onde elas vão.', { id: 'f6-barras' }));
        for (const [s, u, c, f] of [[1420, -16, 2, 0], [1420, 16, 2, 3.14], [1510, 0, 4, 1.2], [1600, -17, 6, 3.14], [1600, 17, 6, 0], [1690, 0, 3, 2.2]]) la(s, () => pistao(s, u, c, 5, 34, 150, f)); la(1510, () => fio(3, 1490, 20, 11, 24)); ja(1360, () => { vigia(K.s + 380, -12, 28); vigia(K.s + 430, 13, 24, { fase: 2 }); });
        la(1760, () => anel(1760, 0, 14)); la(1700, () => telaSlide(3, 1720, 32, 24, 36, 0.4));
        ja(1500, () => esquadra('postit', 6, [[0, -34, 26, 34], [60, 60, 14, 26], [130, 170, -14, 20], [210, 130, 12, 26], [300, 70, -8, 16], [350, -36, -14, 24]], { atraso: 11, off: i => [0, sin(i) * 2, 0], ex: i => ({ c: 0 }) }));
        // tendência de queda (e de alta)
        ja(1700, () => { bia('Alerta de mercado: *tendências fortes*! Passa por cima ou por baixo da linha!', { id: 'f6-tend', emo: 'susto' }); sfx('warning', 0.6); }); la(2060, () => tendencia(2060, 16, false, -1)); la(2210, () => tendencia(2210, 18, true, 1)); la(2350, () => tendencia(2350, 14, false, -1)); la(2060, () => fio(3, 2050, 13, -20, 10)); la(2210, () => fio(3, 2200, 13, 20, 32));
        // bifurcação
        la(2560, () => { cen(M.piramide, 2590, 0, 0, { sc: 1.15, solido: true, fere: true, cx: [[0, 20, 0, 9, 40, 14]], cenario: true }); placaRota(2520, -26, 'ROTA SEGURA', 'devagar e sempre', COR.verde); placaRota(2520, 26, 'ROTA DE RISCO', 'o dobro de vales!', COR.vermelho); });
        for (let s = 2640; s < 3440; s += 25) { const h = 52 + 14 * sin(s * 0.02), c = Math.floor(s / 100) % 8; la(s, () => barra(s, 0, h, c, { larga: true, raspa: 0 })); }
        ja(2150, () => bia('Vem *bifurcação*! Esquerda é tranquila. Direita paga *o dobro*!', { id: 'f6-rota', emo: 'pensa' }));
        ja(2480, () => { rota = K.u < 3 ? -1 : 1; // quem não escolheu vai pela rota segura 
          alvoLC = rota * 31; alvoLR = 15; G.stats.extra.rota = rota; }); ja(3400, () => { alvoLC = 0; alvoLR = 26; });
        ja(2500, () => {
          const c = rota * 31;
          if (rota < 0) { fio(3, 2720, 26, i => c + sin(i * 2) * 8, i => 14 + i * 2); esquadra('clipe', 4, [[0, 400, 0, 26], [90, 140, 0, 22], [200, 110, -7, 18], [300, 90, 7, 24], [390, 220, 0, 80]], { off: i => [(i - 1.5) * 8, 0, 0], ex: { c: 2 } }); anel(3000, c, 18); barra(3100, c - 9, 26, 2); fio(3, 3200, 18, c, 20); barra(3280, c + 9, 26, 6); }
          else { for (let i = 0; i < 5; i++) { const s = 2730 + i * 116; pistao(s, c + (i & 1 ? 8.5 : -8.5), [7, 1, 3][i % 3], 4, 34, 120, i * 1.3); fio(i < 1 || i > 3 ? 3 : 2, s - 9, 18, c + (i & 1 ? -7 : 7), 14 + (i % 3) * 7); } vigia(3020, c, 32, { amp: 5 }); vigia(3262, c, 16, { amp: 8, fase: 2 }); pistao(3330, c - 9.5, 7, 6, 36, 120, 0); pistao(3330, c + 9.5, 7, 6, 36, 120, 0); figura(0, 3336, c, 27); }
        });
        // reta final
        la(3600, () => telaSlide(9, 3600, 0, 46, 40)); la(3560, () => anel(3560, -12, 22)); ja(3300, () => { esquadra('postit', 5, [[0, -34, -28, 30], [70, 80, -12, 22], [150, 180, 14, 26], [230, 120, -12, 18], [320, 60, 10, 26], [370, -36, 18, 20]], { atraso: 12, ex: i => ({ c: 1 }) }); });
        ja(3480, () => esquadra('postit', 5, [[0, -34, 28, 30], [70, 80, 12, 22], [150, 180, -14, 26], [230, 120, 12, 18], [320, 60, -10, 26], [370, -36, -18, 20]], { atraso: 12, ex: i => ({ c: 3 }) }));
        for (const [s, u, h, c] of [[3690, -15, 30, 1], [3690, 15, 30, 1]]) la(s, () => barra(s, u, h, c)); ja(3500, () => { bia('Lá vêm as *fatias de mercado*! Elas quicam nas paredes: passa por cima ou *detona*!', { id: 'f6-rolo', emo: 'susto' }); sfx('horn', 0.6); }); ja(3560, () => rolo(-14, 1)); ja(3720, () => rolo(14, -1)); ja(3860, () => { rolo(-18, 1); vigia(K.s + 460, 0, 31); }); la(4080, () => fio(3, 4060, 26, i => cos(i * 1.8) * 10, i => 18 + sin(i * 1.2) * 8));
      } },

    /* ---------- 2. o organograma ---------- */
    { id: 'org', nome: 'O ORGANOGRAMA', sub: 'subindo na carreira a 200 por hora', comp: 3950, vel: 1.85, v: [2, 40], ceu: 'ceuOrg', hor: 170, nevoa: { c: '#3c2280', near: 230, far: 440 }, amb: 0.44, luz: [-0.4, 0.7, -0.6], curvas: [[200, 900, -0.5], [1000, 1700, 0.7], [2700, 3300, -0.5]], saida: 'dissolver',
      monta() {
        const r = U.rng(26); for (let i = 0; i < 9; i++) { const s = 500 + i * 460, l = i & 1 ? 1 : -1, u = l * (120 + r() * 60), v = -46 + r() * 62; // baixos: não passam por trás do HUD
 la(s, () => cen(i % 3 ? M.planeta : M.moinhoPizza, s, u, v, { sc: i % 3 ? 0.7 + r() * 0.7 : 2, tras: 120, yaw: 0.4, fn: q => { q.roll += 0.002; } })); }
        // colunas de departamentos dos dois lados
        for (let i = 0, s = 160; s < 4300; s += 74, i++) for (const l of [-1, 1]) { const u = l * (52 + (i % 3) * 13), v = 4 + ((i * 17) % 40), c = (i + (l > 0 ? 2 : 0)) % 5; la(s, () => { cargoFundo(s, u, v, c, i * 2 + (l > 0 ? 1 : 0), l); feixe(s, u, v, s + 74 * 3, l * (52 + ((i + 3) % 3) * 13), 4 + (((i + 3) * 17) % 40), 0.35); }); }
        const N = (s, l, o = {}) => { la(s, () => { l.forEach(([nome, u, v, c, e]) => { const q = cargo(s, u, v, nome, c, o); if (e === 'c') { const k = canhao(q); k.s = s; } }); }); };
        N(430, [['ESTAGIÁRIO', -20, 12, 1], ['ESTAGIÁRIO', 20, 12, 1], ['?VAGA ABERTA', 0, 28, 5]]); N(620, [['ASSISTENTE', 0, 13, 0, 'c'], ['ASSISTENTE DO ASSISTENTE', -24, 30, 0], ['TRAINEE', 24, 30, 0]]);
        ja(330, () => esquadra('clipe', 6, [[0, 420, 0, 22], [100, 150, 0, 22], [300, 110, 0, 21], [420, 60, 0, 22], [470, -36, 0, 22]], { gira: 0.035, raio: 13, tiro: [120, 200], ex: i => ({ c: i % 4 }) }));
        N(830, [['ANALISTA', -20, 24, 2, 'c'], ['ANALISTA JÚNIOR', 6, 10, 2], ['ANALISTA QUASE PLENO', 24, 32, 2]]); la(730, () => fio(3, 700, 24, i => -12 + i * 11, i => 24 - sin(i) * 8));
        ja(260, () => fala('vera', 'Alô? Tem alguém aí? Acho que estou *no mudo* faz três anos...', { id: 'f6-vera1', emo: 'sono' })); ja(720, () => { bia('Setas teleguiadas! *Atira* nelas ou *gira a cadeira*!', { id: 'f6-seta', emo: 'susto' }); }); for (const [s, u, v] of [[760, -30, 30], [800, 30, 14], [1060, -26, 12], [1100, 26, 32], [1130, 0, 38]]) ja(s, () => missil(K.s + 380, u, v));
        N(1060, [['SUPERVISOR', -24, 13, 1], ['SUPERVISOR DO SUPERVISOR', 0, 27, 1, 'c'], ['SUB DO SUPERVISOR', 24, 13, 1]]); la(1180, () => anel(1180, 14, 28)); ja(1000, () => cursorMau(-20, 30)); ja(1180, () => cursorMau(22, 16));
        N(1300, [['COORDENADOR DE COORDENAÇÃO', 0, 10, 3, 'c'], ['COORDENADOR ADJUNTO', -25, 30, 3, 'c'], ['?VAGA ABERTA', 22, 30, 5]]); la(1340, () => fio(3, 1320, 18, 22, 30));
        ja(1420, () => { KA.ui.banner('REESTRUTURAÇÃO!', { kind: 'slide', h: 22, t: 110, y: 58, sub: 'os cargos vão mudar de lugar' }); sfx('alert', 0.6); });
        [[1660, 0, 'GERENTE', 'GERENTE GERAL', 'GERENTE DE GERENTES'], [1840, 2.1, 'GERENTE DE PAUTA', 'GERENTE DE ATA', 'GERENTE DE CAFÉ'], [2020, 4.2, 'DIRETOR DE NADA', 'DIRETOR DE TUDO', 'DIRETOR DE RESTO']].forEach(([s, f, a, b, c], i) => N(s, [[a, -27, 12, i + 1], [b, 0, 27, i + 1], [c, 27, 12, i + 1]], { fn: q => { const e = clamp((q.s - K.s - 105) / 60, 0, 1); q.ph = (q.ph === undefined ? tick * 0.026 + f : q.ph) + 0.03 * e; q.u = q.u0 + sin(q.ph) * 13; if (!e && !q.trv) { q.trv = 1; q.fl = 4; if (q.u0 === 0) sfx('stamp', 0.6); } } }));
        ja(1500, () => esquadra('postit', 6, [[0, 400, -30, 34], [90, 160, 16, 22], [180, 120, -16, 26], [270, 100, 14, 16], [350, 30, -4, 26], [390, -36, 0, 30]], { atraso: 12, ex: { c: 2 } })); la(1930, () => fio(3, 1900, 26, i => sin(i * 1.8) * 12, 36));
        ja(1980, () => { vigia(K.s + 400, -14, 30, { amp: 9 }); vigia(K.s + 440, 14, 14, { amp: 9, fase: 3 }); }); la(2240, () => figura(1, 2240, 0, 39)); la(2240, () => cargo(2240, 0, 27, '?VAGA ABERTA', 5)); la(2300, () => anel(2300, -16, 14));
        N(2440, [['VICE-DIRETOR', -22, 28, 4, 'c'], ['VICE DO VICE', 22, 28, 4, 'c'], ['VICE DO VICE DO VICE', 0, 11, 4]]); N(2620, [['ACIONISTA', -22, 11, 3, 'c'], ['PRIMO DO ACIONISTA', 22, 11, 3, 'c'], ['?VAGA ABERTA', 0, 29, 5]]); la(2640, () => fio(3, 2610, 18, 0, 29)); for (const [s, u, v] of [[2300, 0, 36], [2380, -30, 20], [2460, 30, 20]]) ja(s, () => missil(K.s + 390, u, v));
        ja(2760, () => presidencia());
      } },

    /* ---------- 3. a tempestade de jargões ---------- */
    { id: 'temp', nome: 'TEMPESTADE DE JARGÕES', sub: 'ninguém sabe o que significa', comp: 4660, vel: 1.9, v: [2, 40], ceu: 'ceuTemp', hor: 130, nevoa: { c: '#b06ca4', near: 170, far: 420 }, amb: 0.42, luz: [-0.4, 0.75, -0.55], curvas: [[200, 900, 0.6], [1500, 2100, -0.6], [2500, 3300, 0.5]], nuvens: true, chuva: true, saida: 'xadrez',
      monta() {
        for (const [s, p, l] of [[330, 'MINDSET', -1], [700, 'PROATIVO', 1], [1150, 'ENGAJAR', -1], [1640, 'SINERGIA', 1], [2080, 'ALINHAR', -1], [3180, 'KPI', -1], [3620, 'ENGAJAR', 1], [4320, 'MINDSET', -1]]) la(s, () => fantasma(p, s, l));
        la(440, () => palavra('SINERGIA', 440, 0, 21, { gira: 0.018 })); la(400, () => fio(3, 480, 20, i => -8 + i * 8, 20)); ja(255, () => bia('*Jargões* corporativos! As letras quebram: abre caminho no tiro!', { id: 'f6-jargao', emo: 'susto' }));
        ja(440, () => esquadra('clipe', 6, [[0, 400, 30, 34], [80, 170, -18, 24], [170, 120, 18, 18], [260, 100, -14, 28], [340, 50, 8, 20], [380, -36, 0, 34]], { atraso: 12, tiro: [80, 150], bla: true, ex: { c: 3 } }));
        for (const [s, u, v, f] of [[760, -16, 28, 0.03], [820, 15, 15, -0.03], [890, 0, 24, 0.035]]) la(s, () => palavra('KPI', s, u, v, { gira: f, tomba: f * 0.7 }));
        ja(720, () => ventania(1)); la(1000, () => fio(2, 1000, 22, -14, 18)); la(1040, () => anel(1040, 14, 20)); ja(840, () => esquadra('postit', 6, [[0, -34, -24, 34], [60, 70, -14, 26], [140, 170, 14, 18], [220, 120, -10, 26], [310, 50, 6, 18], [350, -36, 12, 26]], { atraso: 11, ex: { c: 0 } }));
        ja(930, () => bia('Passa por dentro da *META*! Ela tá logo ali.', { id: 'f6-meta', emo: 'feliz' })); ja(1060, () => metaFujona());
        // tempestade cerebral
        ja(1850, () => { KA.ui.banner('BRAINSTORM!', { kind: 'slam', h: 28, t: 100, y: 60, sub: 'fuja das luzes roxas: ali cai raio!' }); sfx('thunder', 0.7); }); for (let i = 0; i < 9; i++) ja(1930 + i * 58, () => raioCai(i % 3 === 0 ? K.u : clamp(K.u + (i & 1 ? 14 : -14), -24, 24), 150)); la(2100, () => fio(3, 2060, 34, i => sin(i * 1.5) * 14, i => 20 + cos(i) * 6)); ja(2080, () => vigia(K.s + 400, 0, 26, { amp: 16 }));
        // FOCO: dá para voar por dentro das letras O
        ja(2440, () => bia('Mantenha o *FOCO*! ...Por dentro do *O*, sabe?', { id: 'f6-foco', emo: 'malandro' })); la(2700, () => foco(2700));
        ja(2620, () => ventania(-1)); ja(2660, () => esquadra('clipe', 5, [[0, 420, 0, 34], [90, 170, 0, 26], [190, 130, 0, 22], [320, 110, 0, 22], [420, 240, 0, 90]], { off: i => [(i - 2) * 10, (i & 1) * 7, 0], tiro: [100, 170], ex: { c: 1 } }));
        for (const [s, p, v, f] of [[2990, 'MINDSET', 28, 0.016], [3130, 'ENGAJAR', 14, -0.016]]) la(s, () => palavra(p, s, 0, v, { gira: f })); la(3060, () => fio(3, 3030, 20, i => -8 + i * 8, 20)); la(3250, () => alinhar(3250)); ja(3300, () => { KA.ui.banner('FUNIL DE VENDAS!', { kind: 'spin', h: 24, t: 110, y: 60, sub: 'ele suga tudo: fuja para o lado, voando baixo!' }); sfx('wind'); funil(); }); ja(2830, () => fala('vera', 'Socorro... Quando eu levanto pra ir embora, alguém diz: *só mais um pontinho*...', { id: 'f6-vera2', emo: 'susto' }));
        // pense fora da caixa
        ja(3700, () => bia('Uma caixa? *Quebra a parede do fundo* e pensa fora dela!', { id: 'f6-caixa', emo: 'pensa' })); caixaDeIdeias(3960); la(4320, () => anel(4320, 0, 20)); la(4360, () => fio(2, 4360, 24, i => -8 + i * 16, 20));
        ja(4120, () => esquadra('postit', 7, [[0, 420, 0, 36], [90, 170, 16, 24], [180, 120, -16, 20], [280, 90, 10, 28], [360, 20, 0, 18], [390, -36, 0, 18]], { atraso: 10, ex: i => ({ c: i % 4 }) }));
      } },

    /* ---------- 4. a planilha infinita ---------- */
    { id: 'plan', nome: 'PLANILHA INFINITA', sub: 'role para baixo para continuar rolando', comp: 4100, vel: 2.1, chao: 0, teto: 46, v: [3.6, 41], ceu: 'ceuPlan', hor: 150, piso: 'celulas', sc: 2, nevoa: { c: '#c8f0d0', near: 180, far: 430 }, luz: [-0.4, 0.85, -0.4], saida: 'mosaico',
      monta() {
        alvoLR = LR = 27; const r = U.rng(44); for (let i = 0, s = 56; s < 4500; s += 48, i++) for (const l of [-1, 1]) { const h = 10 + ((i * 7 + (l > 0 ? 3 : 0)) % 5) * 6; la(s, () => { cen(M.celula, s, l * 40, h, { des: q => { malha(M.celula, q.s, q.u, q.v, 0, 0, 0, 1, { st: q.s < K.s ? 5 : 16 }); if (q.s > K.s - 2 && q.s < K.s + 240) placa(T.celTxt[(i + (l > 0 ? 3 : 0)) % 8], q.s, q.u, q.v - 6, 15, 6, 0, 0, 0, { fr: 8, bias: 1.006 }); } }); if (i % 2) cen(M.celula, s + 16, l * 56, h + 12); }); }
        [[830, 0], [1720, 1], [2830, 2]].forEach(([s, i]) => la(s, () => novo({ tipo: 'cen', s, u: 0, v: 40.5, cenario: true, des: q => placa(T.formula[i], q.s, q.u, q.v, 47, 9.9, 0, 0, 0, passou(q)) })));
        const row = (s, padrao, o) => la(s, () => fileira(s, padrao, o)); // padrao: por faixa, [altura do chão, descida do teto]
        ja(275, () => bia('As células *vermelhas* vão levantar! Voa pela coluna que sobrar!', { id: 'f6-cel', emo: 'susto' }));
        row(456, [34, 34, 0, 34]); row(620, [34, 0, 34, 34]); row(784, [0, 34, 34, 34]); la(470, () => fio(2, 448, 18, 8, 16)); la(630, () => fio(2, 612, 18, -8, 16)); la(800, () => fio(2, 776, 18, -24, 16));
        ja(560, () => { refSalta(-14); refSalta(14); }); row(912, [16, 16, 16, 16]); row(1030, [[0, 26], [0, 26], [0, 26], [0, 26]]); row(1148, [18, 18, 18, 18]); la(1030, () => fio(2, 1022, 20, 0, 9));
        ja(900, () => esquadra('clipe', 6, [[0, 420, -24, 30], [80, 190, 16, 14], [160, 130, -16, 28], [240, 100, 16, 14], [320, 40, 0, 26], [360, -36, 0, 20]], { atraso: 12, tiro: [60, 140], bla: true, ex: { c: 2 } })); la(1220, () => anel(1220, -8, 24));
        row(1336, [[14, 14], [14, 14], 40, 40]); row(1432, [40, [14, 14], [14, 14], 40]); row(1528, [40, 40, [14, 14], [14, 14]]); la(1400, () => fio(3, 1336, 62, i => -14 + i * 9, 23)); ja(1380, () => cursorMau(-18, 30)); ja(1520, () => cursorMau(18, 14));
        ja(1640, () => { bia('Erro de *referência* se espalhando! Atira nos cubos *#REF!*', { id: 'f6-ref', emo: 'susto' }); refSalta(-18); refSalta(0); refSalta(18); }); ja(1820, () => { for (let i = 0; i < 4; i++) BICHO.popup({ s: K.s + 250 + i * 60, u: [-16, 14, -8, 18][i], v: [26, 16, 14, 30][i], c: i }); });
        // coluna oculta: a célula de ouro guarda a figurinha
        la(2070, () => celOuro(2072, -24)); la(2150, () => anel(2150, 16, 16)); for (let i = 0; i < 5; i++) { const s = 2270 + i * 128, g = [1, 2, 3, 2, 1][i]; row(s, [0, 1, 2, 3].map(j => (j === g ? 0 : i & 1 ? [0, 40] : 40))); la(s, () => vale(s, -24 + g * 16, 20)); }
        ja(2260, () => fala('vera', 'Kinhu? É você? Traz um *cafezinho*? E um *advogado*?', { id: 'f6-vera3', emo: 'feliz' })); ja(2300, () => { vigia(2718, 8, 23, { amp: 10 }); }); ja(2690, () => esquadra('postit', 7, [[0, -34, 0, 38], [60, 80, -16, 28], [140, 180, 16, 18], [220, 130, -16, 14], [300, 70, 12, 28], [350, -36, 4, 20]], { atraso: 10, ex: { c: 1 } }));
        row(2944, [22, 22, 22, 22]); row(3050, [[0, 22], [0, 22], [0, 22], [0, 22]]); row(3156, [[10, 16], [10, 16], [10, 16], [10, 16]]); la(3150, () => fio(2, 3130, 22, 0, 19)); ja(2900, () => { refSalta(-14); refSalta(14); missil(K.s + 380, 0, 38); }); la(3240, () => anel(3240, 0, 20));
        ja(3180, () => { cursorMau(-20, 30); cursorMau(20, 12, { t: -50 }); }); for (let i = 0; i < 4; i++) { const s = 3420 + i * 88; row(s, i & 1 ? [30, 0, 30, 0] : [0, 30, 0, 30]); }
        ja(3500, () => bia('Divisão por zero à frente! *Quebra a célula dourada* ou a gente trava!', { id: 'f6-div', emo: 'susto' })); la(3880, () => paredeFinal(3880));
      } },

    /* ---------- 5 e 6. a mesa de reunião infinita: os chefes ---------- */
    { id: 'pizza', nome: 'MESA DE REUNIÃO INFINITA', sub: 'a pauta é você', comp: 1e9, vel: 1.45, chao: 0, v: [3.6, 40], ceu: 'ceuChefe', hor: 172, piso: 'mesa', segue: 0.95, sc: 1.7, nevoa: { c: '#341a5c', near: 190, far: 520 }, amb: 0.42, luz: [-0.3, 0.7, -0.65], mus: 'chefe', mesa: true, monta() { chefePizza(); } },
    { id: 'telao', nome: 'SLIDE 1 DE 9.999', sub: '', comp: 1e9, vel: 1.45, chao: 0, v: [3.6, 40], ceu: 'ceuChefe', hor: 172, piso: 'mesa', segue: 0.95, sc: 1.7, nevoa: { c: '#341a5c', near: 190, far: 520 }, amb: 0.42, luz: [-0.3, 0.7, -0.65], mus: 'chefe', mesa: true, monta() { chefeTelao(); } },
  ];

  /* ---------- peças dos trechos ---------- */
  // o professor de giro: tiro comum ricocheteia na bolha; só o tiro devolvido resolve (e a cadeira dispara para fora do túnel)
  const donutBlindado = () => vigia(K.s + 330, 0, 22, { hp: 4, pts: 600, sc: 1.5, blindado: true,
    levar: (q, n, t) => { if (t && t.volta) { q.hp = 0; derruba(q, 'giro'); texto(q, 'DEVOLVIDO!', '#a8f4ff'); return; } q.bolha = 14; if (tick > (q.diz || 0)) { q.diz = tick + 110; texto(q, 'BLINDADO!', '#a8f4ff'); } sfx('tac', 0.3, 1.5); },
    aoCair: () => { if (K.s < 1790) { K.velA = 3.4; sfx('nitro', 0.8); fx.shake(3, 14); } },
    fn: q => { q.s = K.s + lerp(330, 112, E.outCubic(clamp(q.t / 80, 0, 1))); q.u = sin(q.t * 0.02) * 9; olha(q, 1); if (q.bolha > 0) q.bolha--; const c = q.t % 96; q.carrega = c > 50; if (c === 0 && q.t > 80 && K.s < 1790) bala(q.s - 4, q.u, q.v, { vb: by(0.3, 0.9, 1.3) }); if (K.s > 1820) q.s += (K.s - 1820) * 2; },
    des2: q => { const p = proj(q.s, q.u, q.v); if (!p) return; const r = 14 * p.s * (1 + 0.04 * sin(q.t * 0.12)), k = q.bolha > 0 ? q.bolha / 14 : 0; KA.gfx.disc(p.x, p.y, r, '#60d8ff', { blend: 'add', alpha: 0.12 + k * 0.3 }); KA.gfx.ring(p.x, p.y, r, 1.6 + k * 1.6, '#a8f4ff', 0.75); KA.gfx.disc(p.x - r * 0.45, p.y - r * 0.5, r * 0.14, '#ffffff', { alpha: 0.8 }); } });
  // balão da firma com faixa: as frases se completam ao longo do vale
  const balao = (s, u, i) => novo({ tipo: 'cen', s, u, v: 42, cenario: true, tras: 40, des: q => { const v = q.v + sin(q.t * 0.03 + i) * 1.4, b = T.faixa[i], w = b.w * 0.5, st = q.s < K.s + 4 ? 7 : 16; malha(M.balao[i], q.s, q.u, v + 12, sin(q.t * 0.02) * 0.5, 0, sin(q.t * 0.025 + i) * 0.05, 0.95, { linha: 1.2, st }); for (const l of [-1, 1]) F6.raio(em(q.s, q.u + l * 2, v + 8), em(q.s, q.u + l * w * 0.46, v + 4), 0.14, 0.14, ['#8a5c2c']); placa(b, q.s, q.u, v, w, 8.5, sin(q.t * 0.03) * 0.08, 0, 0, passou(q)); } });
  /* o elefante na sala: enorme, de gravata, e ninguém comenta. Cinco chineladas e o assunto é finalmente abordado */
  const elefante = (s, u, festa) => novo({ tipo: 'elefante', s, u, v: -5, hp: 40, est: 0, cenario: true, raspa: 0, tras: 60, n: 0, av: 38, cx: [[0, 30, 0, 18, 24, 8]],
    levar: q => { q.fl = 6; sfx('polyhit', 0.6, 0.6); if (++q.n < 10) return; q.hp = 0; q.festa = 1; G.score(2000); G.addStress(25); texto({ s: q.s, u: q.u, v: 46 }, 'ASSUNTO ABORDADO! +2000', '#ffe070'); sfx('horn', 0.8, 0.6); const p = tela(q.s, q.u, 46); if (p) fx.burst(clamp(p.x, 10, W - 10), p.y, { n: 34, spd: 4.4, cols: ['#ffe24a', '#ff9ac8', '#8af08a', '#7ad8ff'], g: 0.1, life: 60 }); },
    fn: q => { q.festa = q.festa || (festa && fim && fim.livre); }, des: q => { const f = q.festa, pulo = f ? abs(sin(q.t * 0.11)) * 5 : 0, y = clamp(q.u * 0.0075, -0.5, 0.5), r = f ? sin(q.t * 0.11) * 0.08 : sin(q.t * 0.025) * 0.02, o = { linha: 1.6, flash: q.fl / 14, st: q.s < K.s + 10 ? 8 : 16 }; malha(M.elefante, q.s, q.u, q.v + pulo, y, 0, r, 1, o); if (f) malha(M.chapeu, q.s - 3 * cos(y), q.u - 3 * sin(y) - 48 * sin(r), q.v + pulo + 49.5, 0, 0, r - 0.12, 1, o); } });
  const placaRota = (s, u, a, b, cor) => { const k = a, img = T.rota[k] || (T.rota[k] = (() => { const q = new Bmp(112, 44); q.rect(0, 0, 112, 44, cor); q.rect(0, 0, 112, 3, F6.cla(cor, 0.4)); q.rect(0, 40, 112, 4, F6.esc(cor, 0.4)); q.text(a, 56, 9, '#ffffff', { align: 'center' }); q.text(b, 56, 26, '#fff4c0', { align: 'center' }); q.frame(0, 0, 112, 44, '#2a2c48'); return q; })()); return novo({ s, u, v: 18, cenario: true, des: q => { placa(img, q.s, q.u, q.v, 36, 14, 0, 0, 0, passou(q)); malha(M.poste, q.s + 0.6, q.u, q.v - 47.5, 0, 0, 0, 0.92, { st: q.s < K.s + 5 ? 6 : 16 }); } }); }; // baixa, para o rádio não tapar; a ponta do poste fica sob a placa
  // cartões de fundo: apagados, só para dar profundidade
  const OUTROS = ['ESTAGIÁRIO', 'AUXILIAR', 'ANALISTA', 'CONSULTOR', 'GESTOR DE GESTÃO', 'APOIO', 'APOIO DO APOIO', 'TÉCNICO', 'CHEFE DE CHEFE', 'SÓCIO', 'EX-SÓCIO', 'SOBRINHO'], APAG = ['#2a1a6c', 0.5];
  const cargoFundo = (s, u, v, c, i, l) => novo({ tipo: 'cen', s, u, v, cenario: true, tras: 40, des: q => { malha(M.cargo[c], q.s, q.u, q.v, l * 0.3, 0, 0, 0.9, { tinta: APAG, st: q.s < K.s ? 9 : 16 }); if (q.s > K.s - 14 && q.s < K.s + 300) placa(F6.cargo(OUTROS[i % 12], [COR.azul, COR.verde, COR.laranja, COR.roxo, COR.vermelho][c]), q.s, q.u, q.v, 21, 11.2, l * 0.3, 0, 0, { fr: 2.75, bias: 1.004, tinta: APAG }); } });
  // linha de energia do organograma, em ângulos retos
  const feixe = (s0, u0, v0, s1, u1, v1, k = 1) => novo({ tipo: 'feixe', s: s0, u: 0, v: 0, cenario: true, tras: 200, s1, des: q => { const m = (s0 + s1) / 2, P = [[s0 + 4, u0, v0], [m, u0, v0], [m, u1, v0], [m, u1, v1], [s1 - 4, u1, v1]], c = ['#1c4ac8', '#60d8ff', '#ffffff'], p = (tick * 0.012 + s0 * 0.01) % 1; for (let i = 0; i < 4; i++) { const a = P[i], b = P[i + 1]; if (b[0] < K.s - DK && a[0] < K.s - DK) continue; if (b[0] < K.s + 2 && a[0] < K.s + 2) continue; F6.raio(em(Math.max(a[0], K.s + 2), a[1], a[2]), em(Math.max(b[0], K.s + 2), b[1], b[2]), 0.42 * k, 0.42 * k, k < 0.6 ? c.slice(0, 2) : c); } const x = p * 4, i = Math.min(3, x | 0), f = x - i, a = P[i], b = P[i + 1], S = lerp(a[0], b[0], f); if (S > K.s) sprite(T.luz[1], S, lerp(a[1], b[1], f), lerp(a[2], b[2], f), 0.13, { add: true }); } });
  let ultCargo = [];
  function cargo(s, u, v, nome, c, o = {}) {
    const vaga = nome[0] === '?', q = novo(Object.assign({ tipo: 'cargo', s, u, u0: u, v, nome, solido: !vaga, fere: !vaga, tras: 40, cx: vaga ? SEM : [[0, 0, 0, 12.4, 7.8, 3]], des: vaga ? z => { if (z.usou) return; malha(M.vaga, z.s, z.u, z.v, 0, 0, 0, 1, { luz: 0.2, st: z.s < K.s ? 7 : 16 }); sprite(T.vagaTxt, z.s, z.u, z.v + 9.4, 0.14, {}); } : z => { const st = z.s < K.s - 1 ? 7 : 16; malha(M.cargo[c], z.s, z.u, z.v, 0, 0, 0, 1, { linha: 1.2, st }); placa(F6.cargo(z.nome, [COR.azul, COR.verde, COR.laranja, COR.roxo, COR.vermelho][c]), z.s, z.u, z.v, 23.4, 12.4, 0, 0, 0, Object.assign({ fr: 3.05, bias: 1.004 }, passou(z))); } }, o));
    if (vaga) q.fn = z => { if (!z.foi && z.s <= K.s) { z.foi = 1; if (abs(z.u - K.u) < 12 && abs(z.v - K.v) < 7.5 && !K.morto) { z.usou = 1; G.score(500); texto({ s: K.s, u: K.u, v: K.v }, 'CONTRATADO! +500', '#ffe070'); sfx('stamp'); G.addStress(4); } } };
    // liga este cargo aos da fileira seguinte
    ultCargo = ultCargo.filter(z => !z.morto && z.s > K.s - 40); const antes = ultCargo.filter(z => z.s < s - 20).sort((a, b) => b.s - a.s)[0]; if (antes && !o.fn && !antes.movel) feixe(antes.s, antes.u, antes.v, s, u, v, 0.8); q.movel = !!o.fn; ultCargo.push(q); return q;
  }
  const canhao = base => BICHO.canhao({ s: base.s, u: base.u, v: base.v + 8.2, base, fase: Math.floor(rnd() * 60), fn: q => { q.u = base.u; q.v = base.v + 8.2; const d = Math.max(20, q.s - K.s); q.yaw = Math.atan2(q.u - K.u, d); const c = (q.t + q.fase) % by(170, 118, 90); q.carrega = c > by(125, 82, 64) && pode(q); if (c === 0 && pode(q)) bala(q.s - 6, q.u, q.v + 3); } });
  // sala da presidência: caixa enorme com quatro canhões (subchefe do trecho 2)
  function horaExtra() {
    const s = K.s; if (s > 3560) return; ja2(s + 70, () => esquadra('clipe', 6, [[0, 400, -30, 32], [80, 170, 18, 24], [170, 125, -18, 18], [260, 105, 14, 28], [340, 50, -6, 20], [380, -36, 4, 34]], { atraso: 12, tiro: [80, 150], bla: true, premio: 0, ex: i => ({ c: i % 4 }) }));
    ja2(s + 210, () => { anel(K.s + 300, s % 2 < 1 ? 12 : -12, 24); esquadra('postit', 5, [[0, -34, 28, 30], [70, 80, 12, 22], [150, 180, -14, 26], [230, 120, 12, 18], [320, 60, -10, 26], [370, -36, -18, 20]], { atraso: 12, premio: 0, ex: i => ({ c: (i + 1) % 4 }) }); }); if (s < 3420) ja2(s + 330, () => { cursorMau(-20, 28); cursorMau(20, 14, { t: -40 }); });
  }
  function presidencia() {
    KA.ui.banner('PRESIDÊNCIA', { kind: 'zoom', h: 24, t: 90, y: 62, sub: 'status: EM REUNIÃO' }); sfx('dun'); const gr = { n: 4, mortos: 0, premio: 3 }, st = { d: 420 };
    const cx = novo({ tipo: 'pres', s: K.s + 420, u: 0, v: 21, solido: true, tras: 80, cx: [[0, 0, 0, 25, 14, 6]], fn: q => { const idade = q.t; st.d = lerp(420, 158, E.outCubic(clamp(idade / 110, 0, 1))); if (q.foge) { q.foge++; st.d += q.foge * q.foge * 0.04; q.v += q.foge * 0.06; if (q.foge > 90) q.morto = true; } else if (idade > 60 * 26 || gr.mortos === 4) { q.foge = 1; if (gr.mortos === 4) { horaExtra(); sfx('door'); ja2(K.s + 90, () => bia('Sala vazia! A Dona Vera está *mais pra dentro* da apresentação!', { id: 'f6-pres', emo: 'pensa' })); } } q.s = K.s + st.d; q.u = sin(idade * 0.014) * 15; q.v = q.foge ? q.v : 21 + sin(idade * 0.021) * 6; }, des: q => { malha(M.cargo[4], q.s, q.u, q.v, 0, 0, 0, 2.05, { linha: 1.4 }); placa(F6.cargo('PRESIDENTE EM REUNIÃO', '#ffc828'), q.s, q.u, q.v, 48, 25.4, 0, 0, 0, { fr: 6.3, bias: 1.004 }); } });
    [[-20, 15.4], [20, 15.4], [-20, -19], [20, -19]].forEach(([u, v], i) => BICHO.canhao({ s: cx.s, u, v, sc: 1.5, hp: by(5, 7, 9), grupo: gr, est: 14, pts: 500, tam: 2, tras: 90, fn: q => { q.s = cx.s - 1; q.u = cx.u + u; q.v = cx.v + v; if (cx.morto) { q.morto = true; return; } q.yaw = Math.atan2(q.u - K.u, 150); const p = by(240, 176, 136), c = (q.t + i * (p >> 2)) % p; q.carrega = c > p - 40 && q.t > 90 && !cx.foge; if (c === 0 && q.t > 90 && !cx.foge) { bala(q.s - 6, q.u, q.v + 3, { vb: by(0.55, 1.15, 1.6) }); if (i > 1) missil(q.s - 6, q.u, q.v); } } }));
  }
  /* ---------- jargões ---------- */
  // palavra que gira inteira; cada letra é um alvo
  function palavra(txt, s, u, v, o = {}) {
    const L_ = M.pal[txt], gr = { n: L_.length, mortos: 0, premio: o.premio === undefined ? 1 : o.premio }, c = { yaw: o.yaw || 0, roll: 0, s, u, v }; novo({ tipo: 'ctl', s: s, u, v, tras: 90, cenario: true, des: () => {}, fn: q => { c.yaw += o.gira || 0; c.roll += o.tomba || 0; if (o.fn) o.fn(c, q); } });
    return L_.map((l, i) => novo({ tipo: 'letra', s, u, v, hp: o.hp || by(1, 1.5, 2), pts: 80, est: 3, leve: false, fere: true, grupo: gr, m: l.m, cores: [9, 1, 8], tras: 60, cx: [[0, 0, 0, l.w / 2, l.h / 2, 2.4]], fn: q => { const cy = cos(c.yaw), sy = sin(c.yaw), cr = cos(c.roll), sr = sin(c.roll); q.s = c.s - l.x * sy * cr; q.u = c.u + l.x * cy * cr; q.v = c.v + l.x * sr + (q.dvv || 0); q.yaw = c.yaw; q.roll = c.roll; const b = q.cx[0]; b[3] = abs(cy) * l.w / 2 + abs(sy) * 2; b[5] = abs(sy) * l.w / 2 + abs(cy) * 2; }, des: q => malha(q.m, q.s, q.u, q.v, q.yaw, 0, q.roll, 1, { linha: 1.3, flash: q.fl / 10, st: q.s < K.s ? 7 : 16 }) }));
  }
  // palavras-fantasma enormes, ao longe, engolidas pelas nuvens
  const fantasma = (txt, s, l) => novo({ tipo: 'cen', s, u: l * 138, v: 27, cenario: true, tras: 90, des: q => { const a = l * 0.85, sc = 3, c = tick % 210, raio = c < 16 ? 1 - c / 16 : 0; for (const e of M.pal[txt]) { const S = q.s - e.x * sin(a) * sc, st = Math.min(16, ((S - K.s - 40) / 2.4) | 0); if (st > 0) malha(e.m, S, q.u + e.x * cos(a) * sc, q.v + sin(tick * 0.02 + e.x * 0.05) * 3, a, 0, 0, sc, { tinta: raio ? ['#f0d8ff', 0.66] : ['#5c3a8c', 0.8], st }); } } }); // o relâmpago acende as letras
  // caixas de colisão de uma letra gigante, a partir do desenho da fonte
  const cxLetra = (ch, px, hd) => { const r = KA.font.rows(ch), b = []; let w = 0; for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if (r[y] & (16 >> x)) w = Math.max(w, x + 1); for (let y = 0; y < 7; y++) { let x = 0; while (x < 5) { if (r[y] & (16 >> x)) { let e = x; while (e < 5 && r[y] & (16 >> e)) e++; b.push([((x + e) / 2 - w / 2) * px, (3 - y) * px, 0, ((e - x) / 2) * px - 0.5, px / 2, hd]); x = e; } else x++; } } return b; };
  const letraDura = (l, ch, px, s, u, v, o = {}) => novo(Object.assign({ tipo: 'letrona', s, u: u + l.x, v, solido: true, fere: true, tras: 50, cx: cxLetra(ch, px, 4), des: q => malha(l.m, q.s, q.u, q.v, q.yaw, 0, q.roll, 1, { linha: 1.6, st: q.s < K.s ? 7 : 16 }) }, o));
  function foco(s) { M.pal.FOCO.forEach((l, i) => letraDura(l, 'FOCO'[i], 3.6, s, 0, 20)); const O = M.pal.FOCO.filter((l, i) => i === 1 || i === 3); O.forEach((l, i) => novo({ s: s, u: l.x, v: 20, cenario: true, des: () => {}, fn: q => { if (!q.foi && q.s <= K.s) { q.foi = 1; if (abs(q.u - K.u) < 5.6 && abs(q.v - K.v) < 9.6 && !K.morto) { G.score(1000); texto({ s: K.s, u: K.u, v: K.v }, 'FOCO TOTAL! +1000', '#a8f4ff'); sfx('power'); G.addStress(20); premia({ s: K.s + 4, u: K.u, v: K.v }, 2); } } } })); fio(2, s - 20, 16, O[0].x, 20); fio(2, s - 20, 16, O[1].x, 20); }
  function metaFujona() {
    const P = [[-14, 24], [15, 14], [0, 26]], o = novo({ tipo: 'meta', s: K.s + 330, u: P[0][0], v: P[0][1], n: 0, mv: 0, fn: q => { const d = q.s - K.s; if (q.mv > 0) { q.mv--; q.s += K.vel + 165 / 40; q.u += (P[q.n][0] - q.u) * 0.09; q.v += (P[q.n][1] - q.v) * 0.09; } else if (q.n < 2 && d < 92) { q.n++; q.mv = 40; sfx('huh', 0.9); sfx('whoosh', 0.7); texto({ s: K.s + 60, u: K.u, v: K.v + 10 }, q.n === 1 ? 'A META MUDOU!' : 'MUDOU DE NOVO!', '#a8ffc8'); } if (!q.foi && d <= 0) { q.foi = 1; if (Math.hypot(q.u - K.u, q.v - K.v) < 11 && !K.morto) { sfx('tada'); G.score(2000); texto({ s: K.s, u: K.u, v: K.v }, 'META BATIDA! +2000', '#a8ffc8'); fx.confetti(40); premia({ s: K.s + 5, u: K.u, v: K.v }, 3); } else texto({ s: K.s + 10, u: K.u, v: K.v }, 'FICA PRA PRÓXIMA...', '#c8d4ff'); } }, des: q => { malha(M.portal, q.s, q.u, q.v, sin(q.t * 0.04) * 0.3, 0, q.t * 0.02, 1, { linha: 1.3, luz: 0.2, st: q.s < K.s ? 7 : 16 }); M.pal.META.forEach(l => malha(l.m, q.s, q.u + l.x * 0.42, q.v + 21 + sin(q.t * 0.1 + l.x) * 0.8, 0, 0, 0, 0.42, { linha: 1.2, st: q.s < K.s ? 7 : 16 })); } }); return o;
  }
  function alinhar(s) { const r = U.rng(5), gr = { n: 7, mortos: 0, premio: 2 }; M.pal.ALINHAR.forEach((l, i) => { const f = r() * TAU, a = 9 + r() * 6; novo({ tipo: 'letra', s, u: l.x * 1.15, v: 20, hp: by(1, 1.5, 2), pts: 100, est: 3, fere: true, grupo: gr, cores: [8, 5], cx: [[0, 0, 0, l.w / 2, l.h / 2, 2.6]], fn: q => { const k = clamp((q.s - K.s - 90) / 160, 0, 1); q.v = 20 + sin(tick * 0.035 + f) * a * (0.35 + 0.65 * k); q.roll = sin(tick * 0.03 + f * 2) * 0.5 * k; }, des: q => malha(l.m, q.s, q.u, q.v, 0, 0, q.roll, 1, { linha: 1.3, flash: q.fl / 10, st: q.s < K.s ? 7 : 16 }) }); }); }
  function caixaDeIdeias(s0) {
    for (let i = 0; i < 4; i++) { const s = s0 + i * 60; la(s, () => novo({ tipo: 'caixa', s, u: 0, v: 21, cenario: true, tras: 60, des: q => malha(M.caixa, q.s, q.u, q.v, 0, 0, 0, 1, { linha: 1.4 }) })); }
    ja(s0 - 60, () => { alvoLR = 23; }); ja(s0 + 230, () => { alvoLR = 26; }); la(s0 + 60, () => { BICHO.popup({ s: s0 + 90, u: -12, v: 28, c: 4 }); BICHO.popup({ s: s0 + 140, u: 12, v: 15, c: 1 }); });
    la(s0 + 214, () => novo({ tipo: 'parede', s: s0 + 214, u: 0, v: 21, hp: by(5, 7, 9), fere: true, leve: true, pts: 500, est: 10, tam: 3, cores: [1, 9, 8], cx: [[0, 0, 0, 29, 23, 1]], aoCair: q => { sfx('break'); texto(q, 'PENSOU FORA DA CAIXA! +500', '#ffe49a'); for (let i = 0; i < 5; i++) explode(q.s, -20 + i * 10, 12 + (i & 1) * 18, 1.3, [1, 9]); }, des: q => { malha(M.tampa, q.s, q.u, q.v, 0, 0, 0, 1, { flash: q.fl / 10, linha: 1.2 }); placa(T.tampa, q.s, q.u, q.v, 40, 22, 0, 0, 0, { fr: 1.05, bias: 1.004, tinta: q.fl ? ['#ffffff', q.fl / 12] : undefined }); } }));
  }
  // funil de vendas: tornado que dança de um lado para o outro e puxa quem estiver perto
  function funil() {
    novo({ tipo: 'funil', s: K.s + 420, u: 0, v: -4, d: 420, solido: true, fere: true, raspa: 0, tras: 70, cx: [[0, 4, 0, 3, 7, 3], [0, 16, 0, 6, 6, 5], [0, 28, 0, 9.5, 6, 8], [0, 42, 0, 14, 9, 11]], fn: q => {
      q.d -= 0.55 + (q.d < -10 ? 2 : 0) + (q.d > 0 ? 1.55 : 0); q.s = K.s + q.d; q.u = sin(q.t * 0.026) * 17; q.yaw += 0.16; const perto = q.d < 190 && q.d > 4; q.k = U.approach(q.k || 0, perto ? 1 : 0, 0.02); if (perto && !K.morto) K.vu += clamp((q.u - K.u) * 0.05, -1, 1) * by(0.012, 0.02, 0.03) * q.k; if (q.t % 40 === 0 && perto) sfx('gust', 0.5, 0.8);
      if (tick % 3 === 0 && cacos.length < 110) { const a = rnd() * TAU, h = 4 + rnd() * 38, R = 6 + h * 0.36; cacos.push({ s: q.s + sin(a) * R, u: q.u + cos(a) * R, v: h, ds: K.vel - 0.5 + cos(a) * 0.8, du: -sin(a) * 0.9, dv: 0.25, t: 0, life: 30, c: (rnd() * 9) | 0, r: rnd() * 6, vr: 0.3, sc: 1.3 }); }
    }, des: q => { const st = q.s < K.s ? 7 : 16, b = sin(tick * 0.09) * 0.08; malha(M.funil, q.s, q.u, q.v, q.yaw, b, sin(tick * 0.07) * 0.1, 1.15, { linha: 1.5, st }); for (let i = 0; i < 7; i++) { const a = tick * 0.09 + (i * TAU) / 7, h = 8 + ((i * 17) % 34), R = 9 + h * 0.4; malha(i % 3 ? M.postit[i % 4][(tick >> 2) & 3] : M.clipe[i % 4], q.s + sin(a) * R, q.u + cos(a) * R, h, a * 2, 0, a, 0.62, { linha: 1.1, st }); } } });
  }
  // vento: aviso com setas, depois empurra
  function ventania(d) { rajada = { d, t: 0 }; sfx('wind'); }
  // raio: luz roxa marca o lugar, depois cai
  function raioCai(u, d) { novo({ tipo: 'raio', s: K.s + d, d, u, v: 20, raspa: 0, cx: SEM, cenario: true, T0: by(80, 62, 46), fn: q => { q.d = d * (1 - q.t / (q.T0 + 6)); q.s = K.s + Math.max(0, q.d); if (q.t === q.T0) { q.cx = [[0, 0, 0, 3.6, 60, 5]]; q.fere = true; sfx('thunder', 0.8); fx.shake(4, 12); if (raioT <= 0) { fx.flash('#e8c8ff', 12, 0.28); raioT = 90; } } if (q.t > q.T0 + 12) q.morto = true; }, prev: q => (q.t < q.T0 + 12 ? [[Math.max(0, q.T0 - q.t), Math.max(1, q.T0 + 12 - q.t), q.u, 20, 0, 0, 3.6, 60]] : []), des2: q => {
    if (q.t < q.T0) { const k = q.t / q.T0; F6.raio(em(q.s, q.u, -12), em(q.s, q.u, 60), 2.6, 2.6, ['#c060ff'], { k: 0.16 + 0.2 * k + 0.06 * sin(q.t * 0.5), add: true, semNevoa: true }); F6.raio(em(q.s, q.u, -12), em(q.s, q.u, 60), 0.3, 0.3, ['#ffffff'], { k: 0.4 + 0.5 * k, add: true, semNevoa: true }); }
    else for (const [cor, w, z] of [['#7a28d8', 2.1, 0], ['#d8a0ff', 1.3, 0.3], ['#ffffff', 0.6, 0.6]]) { const r = U.rng((q.t >> 1) * 7 + 3); let x = q.u, y = 60; for (let i = 0; i < 8; i++) { const nx = q.u + (i === 7 ? 0 : (r() - 0.5) * 8), ny = 60 - (i + 1) * 9.2; F6.raio(em(q.s - z, x, y), em(q.s - z, nx, ny), w, w, [cor], { semNevoa: true }); x = nx; y = ny; } }
  } }); }
  /* ---------- planilha ---------- */
  const FX = [-24, -8, 8, 24];
  // fileira de células: padrao[i] = altura do chão, ou [altura do chão, descida do teto]
  function celPerigo(q, l, n) {
    const st = q.s < K.s - 1 ? 6 : 16; malha(M.celulaV, q.s, q.u, q.v, 0, l > 0 ? 0 : Math.PI, 0, 1, { st }); if (st < 16 || q.s > K.s + 320) return; const b = T.celPer[l > 0 ? 0 : 1][n % 3], v = q.v - l * 15, d = cam.u < q.u - 8 ? -1 : cam.u > q.u + 8 ? 1 : 0; placa(b, q.s, q.u, v, 15.8, 30, 0, 0, 0, { fr: 8, bias: 1.006 }); if (d && q.s < K.s + 170) placa(b, q.s, q.u, v, 15.8, 30, -d * Math.PI / 2, 0, 0, { fr: 8, bias: 1.004, luz: 0.8 });
  }
  function fileira(s, padrao, o = {}) {
    padrao.forEach((p, i) => { const [a, b] = Array.isArray(p) ? p : [p, 0], u = FX[i]; for (const [h, l] of [[a, 1], [b, -1]]) if (h > 0) novo({ tipo: 'celula', s, u, v: l > 0 ? 0 : TR.teto, h, solido: true, fere: true, tras: 50, raspa: i ? 0 : 1, cx: [[0, l > 0 ? -50 : 50, 0, 7.6, 50, 7.6]], fn: q => { const d = q.s - K.s, k = clamp((by(290, 265, 235) - d) / 110, 0, 1); if (k > 0 && !q.som) { q.som = 1; if (i === 0 || padrao[0] === 0) sfx('switch', 0.5, 0.7); } q.k = k; const e = E.outBack(k); q.v = l > 0 ? q.h * e : TR.teto - q.h * e; }, des: q => { const st = q.s < K.s - 1 ? 6 : 16; if (q.k <= 0) { malha(M.marca, q.s, q.u, l > 0 ? 0.4 : TR.teto - 0.4, 0, 0, 0, 1, { luz: 0.2 }); return; } celPerigo(q, l, i + ((s / 8) | 0)); }, prev: q => { const d = q.s - K.s, t0 = (d - 9.5) / K.vel; return t0 > 95 || d < -10 ? [] : [[Math.max(0, t0), (d + 9.5) / K.vel, q.u, l > 0 ? q.h - 50 : TR.teto - q.h + 50, 0, 0, 7.6, 50]]; } }); });
  }
  // cubo #REF! que quica pela planilha
  const refSalta = u => BICHO.ref({ s: K.s + 420, u, v: 40, d: 420, vv: 0, fn: q => { q.d -= q.d > 150 ? 3.4 : by(0.5, 0.8, 1.1); q.s = K.s + q.d; q.vv -= 0.055; q.v += q.vv; if (q.v < 5) { q.v = 5; q.vv = 1.75; sfx('bump', clamp(0.8 - q.d / 300, 0.1, 0.6), 0.8); } q.u = u + sin(q.t * 0.02) * 6; q.pitch -= 0.045; q.yaw = sin(q.t * 0.03) * 0.3; const c = (q.t + (u > 0 ? 40 : 0)) % by(170, 120, 90); if (c === 0 && pode(q)) bala(q.s - 5, q.u, q.v); }, aoCair: q => { for (let i = 0; i < 3; i++) cacos.push({ s: q.s, u: q.u, v: q.v, ds: 0, du: (i - 1) * 0.6, dv: 0.6, t: 0, life: 40, c: 10, r: 0, vr: 0.2, sc: 2 }); } });
  const celOuro = (s, u) => novo({ tipo: 'ouro', s, u, v: 20, hp: 4, fere: false, pts: 1000, tam: 2, cores: [4, 9, 8], cx: [[0, -10, 0, 7.6, 10, 7.6]], av: -8, aoCair: q => { if (!K.pegouFig) { K.pegouFig = 1; const f = figura(2, q.s, q.u, q.v - 6); f.vai = 1; f.v1 = 0; f.v2 = 0.6; } }, des: q => malha(M.celulaA, q.s, q.u, q.v, 0, 0, 0, 1, { flash: q.fl / 10, luz: 0.1 + 0.08 * sin(tick * 0.1), st: q.s < K.s ? 7 : 16 }) });
  function paredeFinal(s) {
    for (let i = 0; i < 4; i++) for (const l of [1, -1]) novo({ tipo: 'celula', s, u: FX[i], v: l > 0 ? 0 : 46, solido: true, fere: false, raspa: 0, tras: 50, cx: [[0, l > 0 ? -50 : 50, 0, 7.8, 50, 7.8]], fn: q => { const k = clamp((330 - (q.s - K.s)) / 110, 0, 1), h = i === 1 || i === 2 ? 11.5 : 23; q.fere = k > 0.9; q.v = l > 0 ? h * E.outBounce(k) : 46 - h * E.outBounce(k); if (k >= 1 && !q.b) { q.b = 1; if (!i && l > 0) { sfx('impact'); fx.shake(5, 16); } } }, des: q => celPerigo(q, l, i) });
    novo({ tipo: 'div0', s: s - 1, u: 0, v: 23, hp: by(7, 10, 13), fere: true, leve: true, pts: 1000, est: 20, tam: 3, cores: [4, 9, 10], cx: [[0, 0, 0, 15.6, 11.6, 5]], aoCair: q => { fx.shake(6, 20); texto(q, 'ERRO CORRIGIDO! +1000'); for (let i = 0; i < 4; i++) explode(q.s, -12 + i * 8, 18 + (i & 1) * 12, 1.6, [4, 9, 10]); }, des: q => { malha(M.div0, q.s, q.u, q.v, 0, 0, 0, 1, { flash: q.fl / 10, luz: 0.1 + 0.06 * sin(tick * 0.15), linha: 1.4 }); placa(T.div0, q.s, q.u, q.v, 28, 14, 0, 0, 0, { fr: 5.1, bias: 1.004 }); } });
  }

  /* =========================================================
     7. CHEFES
     ========================================================= */
  // cada derrota para o mesmo chefe deixa a próxima tentativa um pouco mais curta (até 36%): insistir sempre compensa
  let quedas = 0, ondeCaiu = -1; const alivio = () => 1 - 0.12 * Math.min(3, quedas);
  const HP1 = () => Math.round(by(270, 340, 330) * alivio()), HP2 = () => Math.round(by(410, 540, 600) * alivio());
  function chefePizza() {
    const o = chefe = novo({ tipo: 'pizza', chefe: true, nome: 'O GRÁFICO DE PIZZA SUPREMO', hp: HP1(), max: HP1(), s: K.s + 460, d: 460, u: 0, v: 30, tras: 999, cx: [[0, 0, 0, 24, 24, 3]], abre: 0, boca: 0, roll: 0, vr: 0, yaw: 0, falta: new Array(8).fill(0), olho: [0, 0], semMira: true, base: [0, 30], bal: 0 });
    o.levar = (q, n, t) => { if (q.semMira || q.fimT) return; const mole = q.abre > 0.35 && t && Math.hypot(t.u - q.u, t.v - q.v) < 15, d = !t ? n : mole ? n : n * 0.3; q.hp -= d; q.fl = mole ? 8 : 3; if (!t || mole) { sfx('bosshit', 0.7, 0.95 + rnd() * 0.1); G.addStress(0.8); } else sfx('tac', 0.3, 0.9); if (q.hp <= 0) { q.hp = 0; q.fimT = 1; co = KA.co(fimPizza(q)); } };
    o.fn = q => { q.s = K.s + q.d; q.roll += q.vr; if (!q.semMira && !q.fimT) { q.bal++; q.u = q.base[0] + sin(q.bal * 0.017) * 10; q.v = q.base[1] + sin(q.bal * 0.027) * 3; } q.olho[0] += (clamp((K.u - q.u) / 24, -1, 1) - q.olho[0]) * 0.1; q.olho[1] += (clamp((K.v - q.v) / 16, -1, 1) - q.olho[1]) * 0.1; q.yaw += (clamp((q.u - K.u) * 0.006, -0.3, 0.3) - q.yaw) * 0.1; };
    o.des = desPizza; const novato = !KA.ui.seen.has('f6-pizza'); elefante(K.s + 360, -58);
    co = KA.co(function* () {
      if (novato) { yield 104; bia('Ninguém vai comentar o *elefante na sala*?!', { id: 'f6-elefante', emo: 'susto' }); yield 70; } else yield 40; if (quedas > 1) bia('Respira! A pizza já está *esfriando*. Agora vai!', { id: 'f6-alivio5', emo: 'feliz' }); sfx('roar', 0.5, 0.7); yield* KA.tween(140, k => { o.d = lerp(460, 104, k); o.v = 30 + abs(sin(k * 9.4)) * 18 * (1 - k); o.roll = (1 - k) * 22; if (abs(sin(k * 9.4)) < 0.08 && k < 0.95) { fx.shake(4, 8); if (tick % 4 === 0) sfx('impact', 0.5, 0.8); } }, 'lin'); o.roll = 0; sfx('impact'); fx.shake(7, 20);
      KA.ui.say([{ who: 'sistema', text: 'DISTRIBUIÇÃO DO SEU TEMPO: reuniões 61%, atas 27%, cafezinho 12%, trabalho *0%*.', sfx: 'dun' }, ['kinhu', 'bravo', 'Uma pizza que *não dá pra comer*? Agora é pessoal.'], ['bia', 'fala', 'Quando ela *abrir as fatias*, atira no *queijo do meio*!']], { id: 'f6-pizza' }); yield 2;
      KA.ui.banner('PIZZA SUPREMA', { kind: 'slam', h: 28, t: 80, y: 70, sub: 'oito fatias, nenhum sentido' }); sfx('roar'); o.semMira = false; yield 60;
      for (let n = 0; ; n++) { const bravo = o.hp < o.max * 0.5; const goles = by([0.62, 0.3], [0.62, 0.3], [0.72, 0.46, 0.22]); if (o.hp < o.max * (goles[o.cafe | 0] || 0)) { o.cafe = (o.cafe | 0) + 1; sfx('coffee'); xicara(o, clamp(K.u, -14, 14), 1); if (o.cafe === 1) bia('Caiu um *cafezinho* dela! Pega, que cura!', { id: 'f6-cafe', emo: 'feliz' }); } yield* atkFatias(o, by(3, 4, 4) + (bravo ? 1 : 0)); yield by(50, 36, 28); yield* atkLegenda(o, by(2, 3, 3) + (bravo && G.diff < 2 ? 1 : 0)); yield by(50, 36, 28); yield* atkCalabresa(o, bravo ? 3 : 2); yield by(60, 44, 34); }
    });
  }
  const abreBoca = (o, k, n = 22) => KA.tween(n, q => { o.abre = lerp(k ? 0 : 1, k, q); o.boca = k ? 2 : 0; }, 'outBack');
  // as fatias se soltam, marcam o alvo e mergulham girando
  function* atkFatias(o, n) {
    sfx('charge', 0.6); yield* abreBoca(o, 1); const seq = [6, 1, 3, 0, 4, 7, 2, 5];
    for (let i = 0; i < n; i++) { const f = seq[(i + o.bal) % 8]; if (o.falta[f]) continue; o.falta[f] = 1; const a = M.fatias[f].am + o.roll, T1 = by(66, 50, 46), T2 = by(46, 40, 38); sfx('steal', 0.5, 1.2);
      novo({ tipo: 'fatia', s: o.s, u: o.u, v: o.v, hp: by(2, 3, 4), fere: true, leve: true, pts: 300, est: 10, tam: 1.8, cores: [f % 8, 9, 7], raspa: 0, tras: 60, cx: [[0, 0, 0, 7, 6, 3]], fn: q => { const d0 = o.d - 6; if (q.t < T1) { const k = E.outCubic(q.t / T1); q.d = d0 - 26 * k; q.u = o.u + cos(a) * (14 + 20 * k); q.v = clamp(o.v + sin(a) * (12 + 14 * k), 8, 42); q.roll = a + k * 7; if (q.t < T1 * 0.55) { q.lx = K.u; q.ly = K.v; } q.lt = q.t; if (q.t === (T1 * 0.55) | 0) sfx('lockon', 0.5); q.a = [q.d, q.u, q.v]; } else { const k = (q.t - T1) / T2; if (q.t === T1) sfx('whoosh', 0.9, 0.8); q.d = lerp(q.a[0], 0, k); q.u = lerp(q.a[1], q.lx, Math.min(1, k * 1.05)); q.v = lerp(q.a[2], q.ly, Math.min(1, k * 1.05)); q.roll += 0.36; if (k > 1.5) q.morto = true; } q.s = K.s + q.d; }, des: q => { malha(M.fatiaSolta[f], q.s, q.u, q.v, 0, 0, q.roll, 0.86, { linha: 1.4, flash: q.fl / 10, tinta: q.t < T1 && (q.t >> 3) & 1 ? ['#ffffff', 0.35] : undefined, st: q.s < K.s ? 7 : 16 }); if (q.lx !== undefined && q.d > 4) alvoNoAr(q.lx, q.ly, q.lt || 45); } });
      yield by(40, 30, 28); }
    yield by(60, 46, 38); yield* abreBoca(o, 0); for (let i = 0; i < 8; i++) if (o.falta[i]) o.falta[i] = -30;
  }
  // a legenda entra em cena e atira um laser deitado e um em pé
  function* atkLegenda(o, n) {
    const l = novo({ tipo: 'legenda', s: K.s + 98, u: 100, v: 26, k: 0, cenario: true, tras: 999, fn: q => { q.s = K.s + 98; q.u = lerp(104, 49, q.k); q.v = 25 + sin(q.t * 0.05) * 1.6; }, des: q => { malha(M.legenda, q.s, q.u, q.v, 0, 0, 0, 1, { linha: 1.3 }); placa(T.legenda, q.s, q.u, q.v, 31.4, 42.5, 0, 0, 0, { fr: 1.4, bias: 1.004 }); } }); sfx('whoosh'); yield* KA.tween(26, k => { l.k = k; }, 'outBack'); yield* abreBoca(o, 1);
    for (let i = 0; i < n; i++) { const c = i % 4; laserL(l, c, 'h', K.v); if (i > 0) laserL(l, (c + 2) % 4, 'v', K.u); sfx('charge', 0.7, 1.2); yield TLASER(); sfx('laser'); fx.shake(3, 16); yield by(56, 48, 46); } // o primeiro vem sozinho, para ensinar
    yield* abreBoca(o, 0); yield* KA.tween(24, k => { l.k = 1 - k; }, 'inQuad'); l.morto = true;
  }
  const TLASER = () => by(92, 72, 68); // aviso do laser, em ticks
  function laserL(l, c, tipo, p) {
    const T0 = TLASER(), T1 = T0 + by(20, 20, 18), cor = F6.CLEG[c]; novo({ tipo: 'laser', s: K.s, u: tipo === 'v' ? p : 0, v: tipo === 'h' ? p : 20, raspa: 0, cenario: true, tras: 99, fn: q => { q.s = K.s; if (q.t === T0) { q.cx = [tipo === 'h' ? [0, 0, 0, 70, 1, 3] : [0, 0, 0, 1, 60, 3]]; q.fere = true; } if (q.t > T0 + 14) q.fere = false; if (q.t > T1) q.morto = true; }, prev: q => (q.t > T0 + 14 ? [] : [[Math.max(0, T0 - q.t), T0 + 14 - q.t, q.u, q.v, 0, 0, tipo === 'h' ? 70 : 1, tipo === 'h' ? 1 : 60]]), des2: q => {
      const O = em(l.s - 3, l.u - 10.9, l.v + 9.6 - c * 8.6), k = clamp(q.t / T0, 0, 1), on = q.t >= T0, pl = P3.project(O[0], O[1], O[2]); if (pl) F6.brilho(pl.x, pl.y, on ? 12 : 4 + 8 * k, cor, 0.5); const w = on ? 1.5 * (1 - abs((q.t - T0) / (T1 - T0) - 0.4)) + 0.5 : 0.24; const A = tipo === 'h' ? [em(K.s - 8, -62, q.v), em(K.s - 8, 62, q.v)] : [em(K.s - 8, q.u, -14), em(K.s - 8, q.u, 62)];
      F6.poly([O, A[0], A[1]], cor, { modo: 2, k: on ? 0.5 : 0.1 + k * 0.12, semNevoa: true }); F6.poly([O, A[1], A[0]], cor, { modo: 2, k: 0.01, semNevoa: true }); for (const z of [K.s + 40, K.s, K.s - 8]) { const f = (z - K.s + 8) / (l.s - K.s), a = tipo === 'h' ? em(z, lerp(-62, l.u, f), lerp(q.v, O[1], f)) : em(z, lerp(q.u, l.u - 10.9, f), -14), b = tipo === 'h' ? em(z, lerp(62, l.u, f), lerp(q.v, O[1], f)) : em(z, lerp(q.u, l.u - 10.9, f), 62); if (z === K.s) F6.raio(a, b, w, w, on ? [cor, '#ffffff'] : [cor], { semNevoa: true, k: on ? undefined : 0.45 + 0.4 * k }); }
    } });
  }
  // rodelas de calabresa em círculo (dá para girar e devolver)
  function* atkCalabresa(o, n) {
    yield* abreBoca(o, 1); for (let i = 0; i < n; i++) { sfx('charge', 0.5, 0.9); o.vr = 0.12; yield 26; const q = by(7, 9, 9), cu = K.u, cv = K.v; for (let j = 0; j < q; j++) { const a = (j / q) * TAU + i * 0.4, r = i === n - 1 && G.diff > 0 && j % 3 === 0 ? 0 : 11; bala(o.s - 4, o.u + cos(a) * 9, o.v + sin(a) * 9, { tu: cu + cos(a) * r, tv: cv + sin(a) * r, vb: by(0.1, 0.56, 0.66), mudo: j > 0, x: { m: M.calabresa, r: 2.2, sc: 1.05 } }); } sfx('throw'); yield by(64, 48, 44); } o.vr = 0; yield 20; yield* KA.tween(20, k => { o.roll = lerp(o.roll, Math.round(o.roll / TAU) * TAU, k); }); yield* abreBoca(o, 0);
  }
  function* fimPizza(o) {
    o.semMira = true; o.vr = 0; balas.length = 0; for (const q of L) if (q !== o && (q.fere || q.prev || q.tipo === 'legenda')) q.morto = true; sfx('bossdie'); fx.hitstop(16); fx.shake(8, 60); fx.flash('#fff4c0', 16, 0.5); o.abre = 1; o.boca = 2; G.score(5000); G.stats.kills++; KA.audio.stop(1); yield 20;
    for (let i = 0; i < 8; i++) { o.falta[i] = 1; const a = M.fatias[i].am; explode(o.s - 4, o.u + cos(a) * 18, o.v + sin(a) * 18, 1.8, [i, 9, 7]); fx.shake(4, 10); yield 9; } explode(o.s - 4, o.u, o.v, 4, [4, 9, 1, 7]); fx.shake(9, 40); fx.flash('#ffffff', 22, 0.7); premia(o, 3); o.morto = true; chefe = null; yield 70;
    KA.ui.say([['kinhu', 'feliz', 'Acabou! Cadê a Dona Vera?'], { who: 'sistema', text: 'Obrigado. Esta foi a *introdução*.', sfx: 'dun' }, ['kinhu', 'susto', 'A... *INTRODUÇÃO*?!', ]], { id: 'f6-intro9999' }); yield 2; vaiTrecho(6, 'none');
  }

  /* ---------- SLIDE 1 de 9.999 ---------- */
  function chefeTelao() {
    const o = chefe = novo({ tipo: 'telao', chefe: true, nome: 'SLIDE 1 DE 9.999', hp: HP2(), max: HP2(), s: K.s + 98, d: 98, u: 0, v: -60, tras: 999, cx: [[0, 0, 0, 44, 26, 3]], semMira: true, slide: 'capa', prox: null, vira: 0, bal: 0, cara: 'normal', num: 1, barras: null, ler: 0 });
    o.levar = (q, n, t) => { if (q.semMira || q.fimT) return; if (q.cego) { sfx('tac', 0.25, 0.8); return; } q.hp -= n; q.fl = 7; sfx('bosshit', 0.6, 0.95 + rnd() * 0.1); G.addStress(0.7); if (q.hp <= 0) { q.hp = 0; q.fimT = 1; co = KA.co(fimTelao(q)); } };
    o.fn = q => { q.s = K.s + q.d; if (!q.semMira && !q.fimT && !q.para) q.bal++; q.baixa = U.approach(q.baixa || 0, q.slide === 'cheia' ? 5 : 0, 0.25); if (!q.entra) { q.u = sin(q.bal * 0.013) * 8; q.v = 28 - q.baixa + sin(q.bal * 0.022) * 2; } if (q.vira > 0) q.vira--; if (q.fimT) q.d += (98 - q.d) * 0.1; }; o.entra = true; o.des = desTelao; elefante(K.s + 380, 58);
    co = KA.co(function* () {
      KA.audio.play('chefe'); yield 20; sfx('robot'); yield* KA.tween(70, k => { o.v = lerp(-60, 28, k); }, 'outBack'); o.entra = false; sfx('impact'); fx.shake(7, 20); KA.ui.banner('SLIDE 1 DE 9.999', { kind: 'slam', h: 28, t: 90, y: 66 }); yield 50;
      KA.ui.say([{ who: 'sistema', text: 'Bom dia a todos. Vou *compartilhar minha tela*. Vocês estão vendo minha tela?', sfx: 'radio' }, ['kinhu', 'grito', 'TODO MUNDO ESTÁ VENDO A SUA *TELA*!', ]], { id: 'f6-telao' }); yield 2; if (quedas > 1) bia('Esse telão está *esquentando*. Mais um pouco e ele trava!', { id: 'f6-alivio6', emo: 'malandro' }); o.semMira = false;
      for (let n = 0; ;) { const b = o.hp < o.max * 0.5; if (o.hp < o.max * 0.45 && !o.fake) { o.fake = 1; n = 0; yield* sldFim(o); yield* sldCheia(o, by(1, 2, 2)); continue; } const ord = o.fake ? ['capa', 'grafico', 'cheia', 'duvidas'] : ['capa', 'grafico', 'duvidas'], q = ord[n++ % ord.length]; if (q !== 'cheia') yield* troca(o, q); yield* { capa: sldCapa, grafico: sldGrafico, duvidas: sldDuvidas, cheia: sldCheia }[q](o, q === 'cheia' ? 1 : b); yield by(40, 26, 16); if (q === 'duvidas') { yield* troca(o, 'cafe'); yield* sldCafe(o); } }
    });
  }
  function* troca(o, s) { o.antes = o.slide; o.slide = s; o.vira = 26; o.num++; o.barras = null; sfx('paper'); yield 30; }
  // capa: as letras do título se soltam e voam
  function* sldCapa(o, bravo) {
    const l = M.pal.REUNIÃO, gr = { n: l.length, mortos: 0, premio: 0 }, ord = [3, 0, 6, 2, 5, 1, 4], T0 = by(66, 50, 40), V = by(56, 46, 38), P = by(24, 17, 12); sfx('charge', 0.6);
    l.forEach((q, i) => novo({ tipo: 'letraT', s: o.s - 6, u: o.u + q.x, v: o.v, hp: by(1, 1, 1.5), pts: 150, est: 5, fere: true, leve: true, grupo: gr, cores: [8, 9, 1], raspa: 0, cx: [[0, 0, 0, q.w / 2, q.h / 2, 2.4]], fn: z => { const k = z.t - T0 - ord[i] * P; if (k < 0) { z.d = o.d - 6 - 10 * clamp(z.t / 20, 0, 1); z.u = o.u + q.x; z.v = o.v + 1 + (k > -26 ? sin(z.t * 1.2) * 0.8 : 0); if (k > -45) { z.lt = k + 45; if (k < -16) { z.lx = K.u; z.ly = K.v; } } z.a = [z.d, z.u, z.v]; } else { if (k === 0) sfx('whoosh', 0.7, 1.1); const e = k / V; z.d = lerp(z.a[0], 0, e); z.u = lerp(z.a[1], z.lx, Math.min(1, e * 1.05)); z.v = lerp(z.a[2], z.ly, Math.min(1, e * 1.05)); z.roll += 0.16; z.yaw += 0.1; if (e > 1.4) z.morto = true; } z.s = K.s + z.d; }, des: z => { malha(q.m, z.s, z.u, z.v, z.yaw, 0, z.roll, 1, { linha: 1.4, flash: z.fl / 10, st: z.s < K.s ? 7 : 16 }); if (z.lx !== undefined && z.d > 4) alvoNoAr(z.lx, z.ly, z.lt); } }));
    yield T0 + P * 7 + V + (bravo ? 0 : 20);
  }
  // gráfico: as barras saem da tela até o fundo da sala; o fantasma mostra onde vão passar
  function* sldGrafico(o, bravo) {
    const r = U.rng(tick + 7), n = bravo ? 4 : 3, FXB = [-28, -14, 0, 14, 28]; o.para = true;
    for (let i = 0; i < n; i++) {
      const alta = [0, 1, 2, 3, 4].map(() => 0); const livres = i % 2 ? [r.int(5)] : [r.int(5), r.int(5)]; for (let j = 0; j < 5; j++) alta[j] = livres.includes(j) ? 8 : 24 + r.int(3) * 8; o.barras = alta; sfx('charge', 0.7, 1 + i * 0.1); const T0 = by(80, 60, 46), T1 = 12, T2 = 34;
      alta.forEach((h, j) => { if (h < 9 && G.diff < 2) h = 0; if (!h) return; novo({ tipo: 'coluna', s: K.s, u: FXB[j], v: 0, h, c: j, solido: false, raspa: 0, cenario: true, tras: 999, k: 0, fn: q => { q.s = K.s; const t = q.t - T0; q.k = t < 0 ? 0 : t < T1 ? t / T1 : t < T1 + T2 ? 1 : 1 - (t - T1 - T2) / 14; if (t === 0 && j === 0) { sfx('laser', 0.8, 0.7); fx.shake(4, 14); } if (t >= T1 && !q.fere) { q.fere = true; q.cx = [[0, h / 2 - 0.5, 0, 5.4, h / 2 + 0.5, 6]]; } if (t > T1 + T2) q.fere = false; if (t > T1 + T2 + 14) q.morto = true; }, prev: q => (q.t < T0 + T1 + T2 ? [[Math.max(0, T0 + T1 - 4 - q.t), T0 + T1 + T2 - q.t, q.u, h / 2 - 0.5, 0, 0, 5.4, h / 2 + 0.5]] : []), des2: q => coluna3d(o, q, T0) }); });
      yield T0 + T1 + T2 + 22;
    } o.para = false; o.barras = null;
  }
  // DÚVIDAS?: pontos de interrogação teleguiados
  function* sldDuvidas(o, bravo) {
    const n = by(4, 6, 7) + (bravo ? 2 : 0), gr = { n, mortos: 0, premio: 0 }; for (let i = 0; i < n; i++) { const l = i & 1 ? 1 : -1; sfx('huh', 0.5, 1 + i * 0.05); novo({ tipo: 'duvida', s: o.s - 8, u: o.u + l * 20, v: o.v + 4, d: o.d - 8, hp: 1, pts: 200, est: 7, fere: true, leve: true, grupo: gr, cores: [9, 1, 4], vu: l * 0.9, vv: 0.5, raspa: 0, cx: [[0, 0, 0, 4, 5.6, 2.4]], fn: q => { const m = by(0.3, 0.42, 0.52); q.d -= q.t < 40 ? 0.7 : by(1.0, 1.35, 1.7); if (q.d > 24) { q.vu += clamp((K.u - q.u) * 0.004, -0.03, 0.03); q.vv += clamp((K.v - q.v) * 0.004, -0.03, 0.03); if (q.t > 40) { q.vu = clamp(q.vu, -m, m); q.vv = clamp(q.vv, -m, m); } } q.u += q.vu; q.v = Math.max(5, q.v + q.vv); q.s = K.s + q.d; q.yaw = sin(q.t * 0.09) * 0.7; q.roll = sin(q.t * 0.13) * 0.25; if (q.d < -40) q.morto = true; }, des: q => malha(M.duvida, q.s, q.u, q.v, q.yaw, 0, q.roll, 0.95, { linha: 1.4, flash: q.fl / 10, st: q.s < K.s ? 7 : 16 }) }); yield by(34, 24, 18); }
    yield () => !L.some(q => q.tipo === 'duvida' && q.d > 10);
  }
  /* TELA CHEIA: o telão toma distância e avança até engolir a câmera. Só escapa quem estiver dentro do quadro verde do ESC,
     que aparece ao mesmo tempo na tela dele e, em tamanho real, no plano da cadeira */
  const FW = 7.7, FH = 6.8;
  function* sldCheia(o, n) {
    yield* troca(o, 'cheia'); o.para = true; const P = [[-17, 16], [17, 30], [0, 16], [-17, 30], [17, 16], [0, 31]]; if (!o.leu) { o.leu = 1; ajuda([], 'TELA CHEIA: saia pelo quadro verde!', 200, () => o.furo && noFuro(o)); }
    const z = novo({ tipo: 'cheia', s: K.s, cenario: true, raspa: 0, tras: 999, te: -1, des: () => {}, fn: q => { q.s = K.s; }, prev: q => { if (!o.furo || q.te < 0) return []; const [u, v] = o.furo, t = q.te, a = (60 + u - FW) / 2, b = (60 - u - FW) / 2; return [[t, t + 4, -60 + a, 20, 0, 0, a, 60], [t, t + 4, 60 - b, 20, 0, 0, b, 60], [t, t + 4, u, v + FH + 30, 0, 0, FW, 30], [t, t + 4, u, v - FH - 30, 0, 0, FW, 30]]; }, des2: q => {
      if (!o.furo || q.te < 0) return; const [u, v] = o.furo, a = proj(K.s, u - FW, v + FH), b = proj(K.s, u + FW, v - FH); if (!a || !b) return; const g = KA.gfx, dentro = noFuro(o), c = dentro ? '#ffffff' : (tick >> 3) & 1 ? '#60ff9a' : '#18d068', L = 20, X0 = Math.round(a.x), Y0 = Math.round(a.y), X1 = Math.round(b.x), Y1 = Math.round(b.y);
      for (const [e, cor] of [[1, '#06281a'], [0, c]]) for (const [x, y, sx, sy] of [[X0, Y0, 1, 1], [X1, Y0, -1, 1], [X0, Y1, 1, -1], [X1, Y1, -1, -1]]) { g.rect(Math.min(x, x + sx * L) - e, y - 1 - e, L + e * 2, 3 + e * 2, cor); g.rect(x - 1 - e, Math.min(y, y + sy * L) - e, 3 + e * 2, L + e * 2, cor); }
      const cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2, p = proj(K.s, K.u, K.v); if (dentro) g.text('AÍ MESMO!', cx, Y0 + 5, '#c8ffdc', { align: 'center', outline: true }); else { g.text('ESC', cx, Y0 + 5, c, { align: 'center', outline: true }); if (p) { const an = Math.atan2(cy - p.y, cx - p.x), R = 30 + ((tick >> 1) % 8), x = p.x + cos(an) * R, y = p.y + sin(an) * R, m = (w, k) => g.poly([[x + cos(an) * k, y + sin(an) * k], [x - cos(an) * w - sin(an) * k, y - sin(an) * w + cos(an) * k], [x - cos(an) * w + sin(an) * k, y - sin(an) * w - cos(an) * k]], w > 7 ? '#06281a' : c); m(8, 12); m(5, 9); } }
    } });
    for (let i = 0; i < n; i++) {
      const long = p => Math.hypot(p[0] - K.u, p[1] - K.v), L1 = P.filter(p => p !== o.ult && long(p) > 11 && long(p) < 38), f = o.ult = L1[(rnd() * L1.length) | 0] || P[2], T0 = by(66, 48, 38), T1 = by(92, 72, 58), d0 = o.d; o.furo = f; o.aberto = false; sfx('charge', 0.8, 0.7);
      for (let t = 0; t < T0; t++) { o.d = lerp(d0, 138, E.outCubic((t + 1) / T0)); z.te = T0 - t + T1; yield 1; } o.aberto = true; o.cego = true; sfx('rocket', 1, 0.6);
      for (let t = 0; t < T1; t++) { const k = (t + 1) / T1; o.d = 138 * (1 - k * k); z.te = T1 - t; if (t % 10 === 0) fx.shake(1 + k * 4, 8); yield 1; }
      z.te = -1; const p = tela(K.s, K.u, K.v) || { x: W / 2, y: H / 2 }; sfx('impact'); fx.shake(8, 20); if (K.morto) yield 200; else if (noFuro(o)) { sfx('power', 0.8); G.score(1000); G.addStress(18); fx.text(p.x, p.y - 30, 'ESC! +1000', '#a8ffc8'); fx.ring(p.x, p.y, 90, '#60ff9a', 18); } else if (machuca(1)) fx.text(clamp(p.x, 90, W - 90), p.y - 34, 'ERA PELO QUADRO VERDE!', '#ffd0a0', { life: 80 });
      for (let t = 0; t < 8; t++) { o.d -= 4; yield 1; } o.furo = null; o.aberto = false; o.slide = i < n - 1 ? 'cheia' : 'capa'; o.d = 440; yield 8; sfx('whoosh', 0.8, 0.8); yield* KA.tween(48, k => { o.d = lerp(420, 98, k); }, 'outCubic'); o.cego = false; yield by(36, 22, 14);
    } z.morto = true; o.para = false;
  }
  const noFuro = o => abs(K.u - o.furo[0]) < FW && abs(K.v - o.furo[1]) < FH;
  // cafezinho: pausa que cura (dura pouco, claro)
  const xicara = (o, u, i) => novo({ tipo: 'xicara', s: o.s - 8, u, v: 22, d: o.d - 8, item: true, fn: q => { q.d -= 1.5; q.s = K.s + q.d; q.v = 18 + sin(q.t * 0.05 + i) * 6; const h = Math.hypot(q.u - K.u, q.v - K.v); if (abs(q.d) < 4 && h < 8.5 && !K.morto) { q.morto = true; const p = tela(K.s, K.u, K.v); if (i === 1 || G.hp < G.maxHp) { sfx('gulp'); G.heal(1); fx.text(p.x, p.y - 26, 'CAFÉ! +1', '#ffe070'); } fx.burst(p.x, p.y, { n: 12, spd: 3, cols: ['#ffffff', '#c08144'] }); G.score(200); } if (q.d < -30) q.morto = true; }, des: q => malha(M.cafe, q.s, q.u, q.v, q.t * 0.06, 0.2, 0, 1.4, { linha: 1.4, st: q.s < K.s ? 7 : 16 }) });
  function* sldCafe(o) { for (let i = 0; i < 3; i++) xicara(o, (i - 1) * 15, i); yield 150; }
  // final falso
  function* sldFim(o) { yield* troca(o, 'fim'); balas.length = 0; sfx('tada'); fx.confetti(60); KA.ui.banner('OBRIGADO!', { kind: 'spin', h: 34, t: 90, y: 66, sfx: null }); sfx('crowd', 0.7); yield 100; KA.ui.say([['kinhu', 'feliz', 'Acabou? Acabou *mesmo*?!'], { who: 'sistema', text: 'Antes de encerrar... só mais *9.998 slides*.', sfx: 'dun', shake: 4 }], { id: 'f6-falso' }); yield 2; o.bravo = 1; sfx('roar', 0.8, 1.3); fx.shake(6, 24); yield 20; }

  function* fimTelao(o) {
    // apaga tudo o que ainda podia machucar (prev = golpes que estavam para sair)
    o.semMira = true; o.barras = o.furo = null; o.para = true; balas.length = 0; for (const q of L) if (q !== o && (q.fere || q.prev)) q.morto = true; dica = null; o.slide = 'erro'; o.vira = 0; sfx('bossdie'); fx.hitstop(16); fx.shake(8, 50); fx.flash('#c8d4ff', 14, 0.5); yield 40; for (let i = 0; i < 6; i++) { explode(o.s - 4, o.u - 36 + rnd() * 72, o.v - 20 + rnd() * 40, 1.6, [0, 8, 11]); fx.shake(4, 8); yield 10; }
    // a janela final: foge duas vezes do tiro
    G.stats.kills++; KA.ui.banner('ENCERRAR?', { kind: 'slam', h: 28, t: 70, y: 58 }); ajuda(['a'], 'ATIRE NO "SIM"!', 9999); const P = [[0, 22], [-17, 29], [17, 13], [0, 21]];
    const j = novo({ tipo: 'fimJ', s: o.s - 14, u: 0, v: 22, d: 96, hp: 99, n: 0, cx: [[-5.6, -5, 0, 5, 3.4, 2]], au: -5.6, av: -5, tras: 999, fn: q => { q.d += (84 - q.d) * 0.05; q.s = K.s + q.d; q.u += (P[q.n][0] - q.u) * 0.12; q.v += (P[q.n][1] - q.v) * 0.12; }, levar: q => { q.fl = 8; sfx('polyhit'); q.lev = (q.lev || 0) + 1; if (q.pausa > tick) return; if (q.n < 2) { if (q.lev >= 2) { q.n++; q.lev = 0; q.pausa = tick + 40; sfx('huh'); texto({ s: q.s, u: q.u, v: q.v + 8 }, q.n === 1 ? 'TEM CERTEZA?' : 'CERTEZA MESMO?', '#ffffff'); } } else if (q.lev >= 5) q.clicou = 1; }, des: q => { malha(M.popup, q.s, q.u, q.v, 0, 0, 0, 1.55, { linha: 1.4 }); placa(T.fim, q.s, q.u, q.v, 37.5, 25.5, 0, 0, 0, { fr: 1.6, bias: 1.004 }); const p = proj(q.s, q.u - 5.6, q.v - 5); if (p) KA.gfx.ring(p.x, p.y, 13 + sin(tick * 0.2) * 2, 2, '#ff3050'); } });
    yield () => j.clicou; dica = null; G.clearing = true; cine = 1; K.trava = true; j.morto = true; explode(j.s, j.u, j.v, 3, [8, 0, 7]); sfx('ok'); fx.hitstop(10); yield 6; sfx('bigexplode'); fx.shake(9, 60); fx.flash('#ffffff', 40, 0.9); for (let i = 0; i < 5; i++) explode(o.s - 4, o.u - 30 + i * 15, o.v, 2.6, [0, 8, 9]); G.score(10000); o.morto = true; chefe = null; KA.audio.stop(1.2); yield 60; yield* salvaVera();
  }
  // Dona Vera, na ponta da mesa
  function* salvaVera() {
    KA.audio.play('calma'); K.velA = 0; const v = fim = { d: 210, u: 9, emo: 'cansada', livre: 0 }; const u0 = K.u, v0 = K.v; elefante(K.s + 196, -44, 1); if (laco) laco.set({ vol: 0.15 }); yield* KA.tween(110, k => { v.d = lerp(210, 17, k); K.u = lerp(u0, -8, k); K.v = lerp(v0, 9, k); K.vu = K.vv = 0; }, 'outCubic'); K.pousou = 1; yield 20;
    v.emo = 'fala'; KA.ui.say([['kinhu', 'susto', 'Dona Vera! A senhora está... com uma *barba de post-its*?'], ['vera', 'sono', 'Três anos... Três anos no *slide 1*... Já posso ir ao banheiro?'], ['kinhu', 'feliz', 'Pode! A reunião *acabou*!']], { top: true }); yield 2; v.emo = 'susto'; sfx('dun'); yield 40; v.emo = 'feliz'; v.livre = 1; sfx('tada'); KA.audio.play('vitoria'); fx.confetti(80, { spread: 80 }); for (let i = 0; i < 14; i++) fx.add({ x: W / 2 + (i - 7) * 6, y: 100, vx: (i - 7) * 0.5, vy: -3 - rnd() * 2, g: 0.09, life: 90, size: 5, c: ['#ffe24a', '#ff9ac8', '#8af08a', '#7ad8ff'][i % 4], scr: true }); yield 90;
    KA.ui.say([['vera', 'feliz', 'ACABOU?! Meu filho, você merece uma *promoção*!'], ['kinhu', 'susto', 'E esse *elefante* na sala?'], ['vera', 'sono', 'Está aí há três anos. Ninguém quis *comentar*.'], ['kinhu', 'serio', 'Eu só queria meu *home office* de volta.'], ['vera', 'susto', 'De volta? Como assim, *DE VOLTA*? Quem foi que tir...']], { top: true }); yield 2; sfx('switch'); v.apaga = 1; for (let i = 0; i < 26; i++) { v.apaga++; yield 1; } sfx('zip'); G.phaseClear({ trans: 'white' }); yield 600;
  }

  /* =========================================================
     troca de trecho: transições de apresentação
     ========================================================= */
  const NT = { cubo: 'CUBO', persiana: 'PERSIANA', dissolver: 'DISSOLVER', xadrez: 'XADREZ', mosaico: 'MOSAICO' };
  function ja2(s, fn) { let i = prox; while (i < fila.length && fila[i][0] <= s) i++; fila.splice(i, 0, [s, fn]); }
  function vaiTrecho(n, tipo, quieto) {
    if (tipo && tipo !== 'none') { trans = { tipo, t: 0, dur: 74, snap: (desenha(KA.gfx, true), KA.gfx.snapshot()) }; sfx('whoosh'); sfx('warp', 0.5, 1.3); }
    const vo = K; nTR = n; TR = TRECHOS[n]; K.s = 0; montaTrilho(TR.comp > 1e6 ? 2000 : TR.comp, TR.curvas); L.length = 0; tiros.length = 0; balas.length = 0; cacos.length = 0; bums.length = 0; ultCargo = []; fila = []; prox = 0; co = null; chefe = null; dica = null; rajada = null; vento = 0; mira = null; rota = 0; LC = alvoLC = 0; LR = alvoLR = 26; [V0, V1] = TR.v; K.velA = TR.vel; if (!vo.andou) K.vel = TR.vel; K.andou = 1; K.u = clamp(K.u, -20, 20); if (n) { K.trava = false; K.foguete = true; K.comTiro = true; } K.inv = Math.max(K.inv, 80); K.dano = 0;
    // fôlego na troca de trecho: +1 coração; antes de cada chefe, a vida volta inteira (igual a quem recomeça dali)
    if (n && !quieto && G.hp < G.maxHp) { G.heal(n >= 5 ? G.maxHp : 1); const p = tela(K.s, K.u, K.v); if (p) fx.text(clamp(p.x, 60, W - 60), Math.min(p.y + 40, H - 34), n >= 5 ? 'VIDA CHEIA!' : 'FÔLEGO! +1', '#ffc0c8', { life: 160 }); } // embaixo da cadeira (em cima fica o letreiro do trecho) e longo o bastante para sobrar depois da transição
    TR.monta(); fila.sort((a, b) => a[0] - b[0]); if (n) { G.checkpoint({ tr: n, c: G.stats.coins }, quieto); if (TR.nome && n < 6) KA.ui.banner(TR.nome, { kind: 'slide', h: TR.nome.length > 20 ? 18 : 22, sub: TR.sub, t: 120, y: 70, sfx: null }); } if (!laco && n) laco = KA.audio.loop('fly', { vol: 0.35 }); if (TR.mus && n !== 6) KA.audio.play(TR.mus);
  }

  /* =========================================================
     8. DESENHO
     ========================================================= */
  const ventoP = []; for (let i = 0; i < 26; i++) ventoP.push([U.hash2(i, 1) * 300, (U.hash2(i, 2) - 0.5) * 110, U.hash2(i, 3) * 60 - 6]);
  function camera() {
    cam.u += (LC + (K.u - LC) * 0.7 - cam.u) * 0.13; const vm = (V0 + V1) / 2; cam.v += (vm + ((K.morto ? Math.max(K.v, V0) : K.v) - vm) * (TR.segue || 0.84) + 6.3 - cam.v) * 0.13; cam.roll += (-K.bank * U.DEG * 0.24 - cam.roll) * 0.12; cam.pitch += (-0.07 + K.arf * 0.035 - cam.pitch) * 0.1; const fv = FOCO - (K.vel - 1.6) * 34; cam.f += (fv - cam.f) * 0.05;
  }
  function desPizza(o) {
    for (let i = 0; i < 8; i++) if (o.falta[i] < 0) o.falta[i]++; const e = { linha: 1.5, flash: o.fl === 7 ? 0.16 : 0 }, ab = o.abre * 9, cy = cos(o.yaw), P = (x, y, z) => [o.u + (x * cos(o.roll) - y * sin(o.roll)) * cy, o.v + x * sin(o.roll) + y * cos(o.roll), o.s + z];
    for (let i = 0; i < 8; i++) { if (o.falta[i] === 1) continue; const am = M.fatias[i].am, k = o.falta[i] < 0 ? 1 + o.falta[i] / 30 : 1, [u, v, s] = P(cos(am) * ab, sin(am) * ab, 0); malha(M.fatias[i], s, u, v, o.yaw, 0, o.roll, Math.max(0.05, k) * (1 + 0.01 * sin(tick * 0.1 + i)), e); }
    const z = o.s - 3, pul = o.abre > 0.3 ? 1 + 0.05 * sin(tick * 0.3) : 1; malha(M.nucleo, z, o.u, o.v, o.yaw, 0, 0, pul, { linha: 1.4, flash: o.fl > 5 ? 0.2 : 0, luz: o.abre > 0.3 ? 0.12 + 0.1 * sin(tick * 0.2) : 0 }); const brav = o.hp < o.max * 0.5 ? 1 : 0, L2 = { linha: 1.3 };
    for (const l of [-1, 1]) { const u = o.u + l * 5.0 * cy; malha(M.olhoP, z - 9.4, u, o.v + 3.4, o.yaw, 0, 0, 1.12, L2); malha(M.pupila, z - 10.6, u - l * 0.5 + o.olho[0] * 1.6, o.v + 3 + o.olho[1] * 1.4, o.yaw, 0, 0, 1.15 - brav * 0.25); malha(M.sobra, z - 11, u + l * 0.6, o.v + 8.2 - brav * 1.4, o.yaw, 0, l * (0.42 + brav * 0.16), 1, L2); } malha(M.boca[o.boca], z - 9.6, o.u, o.v - 3.6, o.yaw, 0, 0, 1, L2);
  }
  // imagem da tela do segundo chefe
  function montaTela(o) {
    const b = T.quadro, w = b.w, h = b.h, s = T.tela[o.slide]; b.px.set(s.px); const br = o.bravo || o.hp < o.max * 0.4, lx = clamp(Math.round((K.u - o.u) * 0.16), -5, 5), ly = clamp(Math.round((o.v - K.v) * 0.14), -3, 4);
    if (o.slide === 'grafico' && o.barras) o.barras.forEach((a, i) => { const q = Math.round((a / 40) * 62), pis = (tick >> 2) & 1; b.rect(22 + i * 27, 83 - q, 18, q, a > 9 ? (pis ? '#ffffff' : CORES[i]) : CORES[i]); b.frame(22 + i * 27, 83 - q, 18, q, '#2a2c48'); });
    // rosto: olhos e boca de apresentação
    if (o.slide !== 'erro') { const cx = 84, cy = o.slide === 'grafico' ? 38 : o.slide === 'cafe' ? 42 : 46, c = '#20143c', pis = tick % 190 < 7; for (const l of [-1, 1]) { const x = cx + l * 24; if (pis) b.rect(x - 9, cy, 18, 3, c); else { b.ellipse(x, cy, 11, o.slide === 'cafe' ? 6 : 12, c); b.ellipse(x, cy, 9, o.slide === 'cafe' ? 4 : 10, '#ffffff'); b.ellipse(x + lx, cy + ly, 4, 4, br ? '#e01838' : c); } for (let i = 0; i < 4; i++) b.line(x - l * 12, cy - 11 + i + (o.slide === 'cafe' || o.slide === 'fim' ? -4 : 0), x + l * 12, cy - (o.slide === 'cafe' || o.slide === 'fim' ? 16 : 19) + i, c); } const fala = (tick >> 3) & 1; if (o.slide === 'capa' || o.slide === 'duvidas') { b.ellipse(cx, cy + 22, 15, fala ? 8 : 4, c); if (fala) b.ellipse(cx, cy + 26, 9, 3, '#e04a60'); } else if (o.slide === 'cafe' || o.slide === 'fim') { b.ellipse(cx, cy + 16, 16, 10, c); b.rect(cx - 17, cy + 5, 34, 11, (x, y) => s.px[y * w + x]); } }
    if (o.vira > 0 && o.antes) { const a = T.tela[o.antes], x = Math.round((o.vira / 26) * w); for (let y = 0; y < h; y++) for (let i = 0; i < x; i++) b.px[y * w + i] = a.px[y * w + ((i + w - x) % w)]; b.rect(x - 2, 0, 3, h, '#2a2c48'); }
    if (o.fl > 4) for (let i = 0; i < b.px.length; i += 1) b.px[i] = KA.gfx.mixPx(b.px[i], 0xffffffff | 0, 26); for (let y = (tick >> 1) % 3; y < h; y += 3) for (let x = 0; x < w; x++) b.px[y * w + x] = KA.gfx.mulPx(b.px[y * w + x], 238);
    if (o.furo) { // saída de emergência: quadro verde; aberta, dá para ver o outro lado
      const x = Math.round(w / 2 + ((o.furo[0] - o.u) * w) / 86), y = Math.round(h / 2 - ((o.furo[1] - o.v) * h) / 49.2), rx = Math.round((FW * w) / 86), ry = Math.round((FH * h) / 49.2), c = (tick >> 3) & 1 ? '#60ff9a' : '#18d068';
      b.rect(x - rx - 4, y - ry - 4, rx * 2 + 8, ry * 2 + 8, '#06281a'); b.rect(x - rx - 3, y - ry - 3, rx * 2 + 6, ry * 2 + 6, c); if (o.aberto) { for (let j = Math.max(0, y - ry); j < Math.min(h, y + ry); j++) for (let i = Math.max(0, x - rx); i < Math.min(w, x + rx); i++) b.px[j * w + i] = 0; } else { b.rect(x - rx, y - ry, rx * 2, ry * 2, '#0a4028'); b.text('ESC', x, y - 3, '#ffffff', { align: 'center' }); }
    } return b;
  }
  function desTelao(o) { const r = o.bravo && !o.furo ? sin(tick * 0.5) * 0.008 : 0; malha(o.aberto ? M.telaoOco : M.telao, o.s, o.u, o.v, 0, 0, r, 1, { linha: 1.6 }); placa(montaTela(o), o.s, o.u, o.v, 86, 49.2, 0, 0, r, { fr: 0.6, bias: 1.004, semNevoa: o.d < 150 }); malha(M.lampada, o.s, o.u, o.v + 36, 0, tick * 0.05, 0, 1, { linha: 1.2 }); }
  function coluna3d(o, q, T0) {
    const S1 = o.s - 2, S0 = lerp(S1, K.s - DK + 3, q.k), c = CORES[q.c], u0 = q.u - 5.6, u1 = q.u + 5.6, h = q.h;
    if (q.t < T0) { const k = 0.16 + 0.22 * (q.t / T0) + 0.07 * sin(q.t * 0.35), f = K.s - 14, m = Math.min(1, q.t / 14); F6.poly([em(f, u0, 0.2), em(lerp(f, S1, m), u0, 0.2), em(lerp(f, S1, m), u1, 0.2), em(f, u1, 0.2)], '#ff3050', { modo: 1, k: k * 1.5, bias: 1.01, semNevoa: true }); const L4 = [[u0, 0.3], [u0, h], [u1, h], [u1, 0.3]]; for (const z of [K.s + 3, K.s + 40, K.s + 76]) for (let i = 0; i < 3; i++) F6.raio(em(z, L4[i][0], L4[i][1]), em(z, L4[i + 1][0], L4[i + 1][1]), 0.26, 0.26, ['#ff4060'], { k: (z < K.s + 9 ? 0.95 : 0.5) * (0.6 + 0.4 * sin(q.t * 0.35)), semNevoa: true }); for (const x of [u0, u1]) F6.raio(em(K.s + 3, x, h), em(S1, x, h), 0.16, 0.16, ['#ff4060'], { k: 0.45, semNevoa: true }); return; }
    if (q.k <= 0.02) return; const F0 = lerp(S1, K.s - 1, q.k), n = 7, e = [F6.esc(c, 0.3), F6.esc(c, 0.42)], l = [F6.cla(c, 0.35), F6.cla(c, 0.18)], f = (cor, p) => F6.poly(p, cor, NADA);
    for (let i = 0; i < n; i++) { const a = lerp(F0, S1, i / n), b = lerp(F0, S1, (i + 1) / n), z = i & 1; if (cam.v > h) f(l[z], [em(a, u0, h), em(b, u0, h), em(b, u1, h), em(a, u1, h)]); if (cam.u < u0) f(e[z], [em(a, u0, 0), em(a, u0, h), em(b, u0, h), em(b, u0, 0)]); if (cam.u > u1) f(e[z], [em(a, u1, 0), em(a, u1, h), em(b, u1, h), em(b, u1, 0)]); }
    f(c, [em(F0, u0, 0), em(F0, u0, h), em(F0, u1, h), em(F0, u1, 0)]); placa(T.pct[q.c], F0, q.u, h - 4.5, 9.6, 4.8, 0, 0, 0, { fr: 0.12, bias: 1.004 });
  }

  function fundoTunel(g) {
    const p = proj(K.s + 420, 0, 21) || { x: W / 2, y: H / 2 }; g.rotozoom(T.tunel, { sx: p.x, sy: p.y, ang: tick * 0.012 + cam.roll, zoom: 2.7 + sin(tick * 0.03) * 0.12, wrap: true });
  }
  // slides nas paredes do túnel, girando em hélice
  function paredeTunel() {
    const Q = 52, i0 = Math.floor((K.s - DK) / Q), R = 47; for (let i = i0 + 8; i >= i0; i--) { const s = i * Q + 30; if (s < K.s - DK + 3) continue; for (let j = 0; j < 5; j++) { const a = (j / 5) * TAU + i * 0.55 + tick * 0.006, ca = cos(a), sa = sin(a), w = 21, h = 13, ct = 0.72, st = 0.69, b = T.slides[U.mod(i * 5 + j * 7, 12)], X = ca * R, Y = 21 + sa * R; F6.tex(b, [[-w, h, 0, 0], [w, h, b.w, 0], [w, -h, b.w, b.h], [-w, -h, 0, b.h]].map(([x, y, tu, tv]) => { const q = em(s + y * ct, X - sa * x - ca * y * st, Y + ca * x - sa * y * st); return [q[0], q[1], q[2], tu, tv]; }), { luz: 0.8 }); } }
  }
  function ambiente(g) {
    if (TR.nuvens) { F6.chao(T.nuvem, -13, { sc: 1.1, dx: tick * 0.5, vazado: true }); F6.chao(T.nuvem, 66, { sc: 0.9, dx: -tick * 0.7, luz: 0.8, vazado: true }); } else if (TR.piso) F6.chao(T[TR.piso], TR.chao, { sc: TR.sc, dx: TR.mesa ? 128 : 0 }); if (TR.teto) F6.chao(T.celulasE, TR.teto, { sc: 2 });
    // sombras no chão
    if (TR.chao !== undefined) { const y = TR.chao; for (const o of L) if (!o.cenario && !o.item && (o.leve || o.tipo === 'pizza') && o.s > K.s - 20 && o.s < K.s + 300) { const p = em(o.s, o.u, 0), r = o.chefe ? 22 : o.cx.length ? o.cx[0][3] : 4; F6.sombra(p[0], y, p[2], r, r * 0.6, 0.3); } if (!K.some) { const p = em(K.s, K.u, 0); F6.sombra(p[0], y, p[2], 4.2, 2.6, clamp(0.55 - K.v * 0.009, 0.2, 0.5)); } }
  }
  function desKinhu(g) {
    if (K.some) return; const p = proj(K.s, K.u, K.v); if (!p) return; let b; const bi = clamp(Math.round(K.bank / 10) + 4, 0, 8), pi = K.arf > 0.45 ? 0 : K.arf < -0.45 ? 2 : 1, x = p.x, y = p.y + sin(tick * 0.07) * 1.2;
    if (K.giro > 0) { const k = 1 - K.giro / GIRO; b = T.giro[U.mod(Math.round(E.inOut(k) * 12 * K.gdir), 12)]; } else if (K.tonto > 0 || K.morto) b = T.susto[(tick >> 3) & 1]; else b = T.voo[pi][bi];
    if (K.foguete && !K.morto) for (const [jx, jy] of b.jato) { const X = x + jx, Y = y + jy, f = 3.4 + sin(tick * 1.3 + jx) * 1.2 + (K.vel - 1.5) * 2; F6.brilho(X, Y + 2, 9, '#60b0ff', 0.4); g.poly([[X - 2.6, Y], [X + 2.6, Y], [X + 1.2, Y + f * 2.1], [X - 1.2, Y + f * 2.1]], '#a8e0ff'); g.poly([[X - 1.5, Y], [X + 1.5, Y], [X, Y + f * 1.6]], '#ffffff'); if (tick % 2 === 0 && !KA.ui.busy) fx.add({ x: X + (U.hash2(tick, jx) - 0.5) * 3, y: Y + 5, vx: (U.hash2(tick, jx + 9) - 0.5) * 0.9 - K.vu * 0.8, vy: 1.3 + U.hash2(tick, jx + 5) - K.vv, life: 15, size: 4.5, c: '#eef6ff', kind: 'smoke', drag: 0.95, scr: true }); }
    // depois de apanhar ele pisca meio transparente (nunca some de vez); no giro, mantém a inclinação da curva
    const pisca = K.dano && K.inv > 0 && !K.morto && !K.trava && K.tonto <= 0 && (K.inv >> 2) & 1 && !cine, z0 = K.zoom * p.s * (DK / FOCO), z = abs(z0 - 1) < 0.06 ? 1 : z0, rot = K.rot + (K.giro > 0 ? K.bank * U.DEG * 0.6 : 0);
    if (z === 1 && !pisca && abs(rot) < 0.03) g.spr(b, x, y); else g.sprEx(b, x, y, { s: z, rot, alpha: pisca ? 0.35 : 1 });
    if (K.giro > 0) { const k = 1 - K.giro / GIRO; for (let i = 0; i < 3; i++) { const r = 25 + i * 4, a = k * TAU * 2 * K.gdir + i * 0.5; for (let j = 0; j < 9; j++) { const q = a - j * 0.17 * K.gdir; g.rect(x + cos(q) * r - 1, y + sin(q) * r * 0.42 - 3, 3, 3, i & 1 ? '#ffffff' : '#7ae8ff', 0.85 - j * 0.09); } } }
    if (K.carga > 14 && !K.morto && b.mao) { const k = clamp((K.carga - 14) / (CARGA - 14), 0, 1), ch = k >= 1; for (const [mx, my] of b.mao) { const X = x + mx, Y = y + my; F6.brilho(X, Y, (ch ? 13 : 4 + k * 6) + sin(tick * 0.5) * 1.5, ch ? '#ff7a40' : '#60e0ff', ch ? 0.6 : 0.4); if (ch) g.sprEx(KA.item.get('chinelo', tick * 1.5), X, Y - 2, { s: 0.55, rot: tick * 0.3 }); } }
  }
  function desMira(g) {
    if (K.trava || K.morto || !K.comTiro || cine) return; const car = K.carga >= CARGA, a = proj(K.s + 42, K.u + K.mu * 42, K.v + K.mv * 42), m = mira && mira.s - K.s > 20 ? proj(mira.s, mira.u + (mira.au || 0), mira.v + (mira.av || 0)) : null, l = m ? null : proj(K.s + 110, K.u + K.mu * 110, K.v + K.mv * 110);
    const quad = (x, y, r, c) => { x = Math.round(x); y = Math.round(y); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const X = x + sx * r, Y = y + sy * r; g.rect(Math.min(X, X - sx * 5) - 1, Y - 1, 7, 3, '#14102a'); g.rect(X - 1, Math.min(Y, Y - sy * 5) - 1, 3, 7, '#14102a'); g.rect(Math.min(X, X - sx * 5), Y, 5 + 1, 1, c); g.rect(X, Math.min(Y, Y - sy * 5), 1, 5 + 1, c); } };
    if (a) quad(a.x, a.y, 9, car ? '#ff9a40' : '#60ff9a'); if (l) quad(l.x, l.y, 6, '#60ff9a'); if (m) { const r = clamp(m.s * 5, 7, 22) + (car ? sin(tick * 0.3) * 2 : 0); if (car) { for (let i = 0; i < 4; i++) { const q = tick * 0.08 + (i * TAU) / 4, X = m.x + cos(q) * (r + 7), Y = m.y + sin(q) * (r + 7); g.poly([[X - cos(q) * 7, Y - sin(q) * 7], [X + sin(q) * 4 + cos(q) * 2, Y - cos(q) * 4 + sin(q) * 2], [X - sin(q) * 4 + cos(q) * 2, Y + cos(q) * 4 + sin(q) * 2]], '#14102a'); g.poly([[X - cos(q) * 5, Y - sin(q) * 5], [X + sin(q) * 3 + cos(q), Y - cos(q) * 3 + sin(q)], [X - sin(q) * 3 + cos(q), Y + cos(q) * 3 + sin(q)]], '#ff4050'); } } quad(m.x, m.y, r, car ? '#ff4050' : '#ffe060'); }
  }
  function desTransicao(g) {
    const t = trans, k = clamp(t.t / t.dur, 0, 1), s = t.snap, e = E.inOut(k), fb = g.fb;
    if (t.tipo === 'persiana') { const n = 12, w = W / n; for (let i = 0; i < n; i++) { const q = clamp(e * 1.6 - (i / n) * 0.6, 0, 1), ww = Math.round(w * (1 - q)); if (ww < 1) continue; for (let y = 0; y < H; y++) for (let x = 0; x < ww; x++) { const X = Math.round(i * w) + x; fb[y * W + X] = s.px[y * W + Math.min(W - 1, Math.round(i * w) + (((x + 0.5) * w) / ww) | 0)]; } g.rect(i * w + ww - 1, 0, 1, H, '#ffffff', 0.5); } }
    else if (t.tipo === 'cubo') { const n = g.snapshot(), a = e * Math.PI / 2, P = (b, ang) => { const D2 = 330, r = W / 2, X = z => [z[0], z[1]], pt = (x, y) => { const c = cos(ang), q = sin(ang), X0 = x * c + r * q, Z = r * c - x * q - r + D2 * 1.0, k2 = D2 / (D2 + (D2 - Z)); return [W / 2 + X0 * k2, H / 2 + y * k2]; }; if (cos(ang) > 0.02) g.quad(b, [pt(-r, -H / 2), pt(r, -H / 2), pt(r, H / 2), pt(-r, H / 2)], { tint: ['#000000', abs(sin(ang)) * 0.45] }); }; g.clear('#1a0a30'); P(n, Math.PI / 2 - a); P(s, -a); }
    else if (t.tipo === 'dissolver') { const B = D.B8, q = e * 66; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (B[((y >> 1) & 7) * 8 + ((x >> 1) & 7)] >= q) fb[y * W + x] = s.px[y * W + x]; }
    else if (t.tipo === 'xadrez') { const n = 24; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const cx = (x / n) | 0, cy = (y / n) | 0, q = clamp(e * 2 - ((cx + cy) & 1 ? 0.8 : 0) - (cx / 16) * 0.2, 0, 1), dx = abs((x % n) - n / 2) / (n / 2), dy = abs((y % n) - n / 2) / (n / 2); if (Math.max(dx, dy) > q) fb[y * W + x] = s.px[y * W + x]; } }
    else if (t.tipo === 'mosaico') { if (k < 0.5) { fb.set(s.px); g.mosaic(1 + Math.round(k * 2 * 22)); } else g.mosaic(1 + Math.round((1 - k) * 2 * 22)); }
    if (k > 0.1 && k < 0.9) { const x = 'TRANSIÇÃO: ' + NT[t.tipo], w = KA.font.width(x) + 14; KA.ui.box(g, W - w - 6, H - 40, w, 16, 'branco'); g.text(x, W - w + 1, H - 36, '#2a2c48', { shadow: null }); }
  }
  function desDica(g) {
    const d = dica; if (!d || cine) return; const k = d.t < 10 ? d.t / 10 : d.t > d.dur - 10 ? (d.dur - d.t) / 10 : 1, tx = d.txt; let w = KA.font.width(tx) + 20; const ks = d.teclas.map(q => (q.length === 1 ? I.label(q) : q)); for (const q of ks) w += KA.font.width(q) + 14; const bar = chefe && !chefe.semMira, rd = KA.ui.radios[0], alto = rd && rd.yy > H / 2 ? H - rd.yy + 24 : KA.ui.toasts.length ? 48 : 26, x0 = Math.round((W - w) / 2 + (bar ? (1 - k) * W : 0)), y = bar ? 40 : Math.round(H - alto * k); KA.ui.box(g, x0, y, w, 21, 'escuro'); let x = x0 + 8; for (const q of ks) x += KA.ui.key(g, q, x, y + 4, (tick >> 4) & 1) + 5; g.text(tx, x, y + 7, '#ffffff');
  }
  function desenha(g, limpo) {
    trilho(K.s - DK); const a0 = tr.a, x0 = tr.x + cos(a0) * cam.u, z0 = tr.z - sin(a0) * cam.u; trilho(K.s + 60); const a1 = tr.a, cv = U.angDiff(a0, a1); F6.begin({ x: x0, y: cam.v, z: z0, yaw: a0 + cv * 0.35 + K.vu * 0.02, pitch: cam.pitch, roll: cam.roll + cv * 0.35, f: cam.f }, { fog: TR.nevoa, light: TR.luz, amb: TR.amb });
    if (TR.ceu === 'tunel') { fundoTunel(g); paredeTunel(); } else F6.ceu(T[TR.ceu], { hor: TR.hor }); if (TR.chuva) { const c = tick % 210; if (c < 16) { const r = U.rng(((tick / 210) | 0) + 5), k = 1 - c / 16; let x = 40 + r() * 300, y = 0; for (let i = 0; i < 9; i++) { const nx = x + (r() - 0.5) * 34, ny = y + 12; g.line(x - 1, y, nx - 1, ny, '#d8a8ff', k * 0.7); g.line(x, y, nx, ny, '#ffffff', k); x = nx; y = ny; } g.rect(0, 0, W, 120, '#e0b0ff', 0.13 * k); } }
    if (TR.mesa) { for (let i = 0; i < 14; i++) { const p = (tick * 0.2 + i * 17.3) % 50, x = U.mod(i * 61 + sin(p * 0.18 + i) * 5 - cam.u * 0.6, W + 40) - 20; g.text(p < 22 ? 'z' : 'Z', x, 96 - p * 0.9, '#a898e8', { alpha: clamp(1.1 - p / 50, 0, 0.9), shadow: null }); } bordas(); } const pertoL = []; for (const o of L) { if (o.s < K.s - 1 && !o.chefe && o.tipo !== 'feixe') { pertoL.push(o); continue; } if (o.des) o.des(o); else if (o.m && !o.des2) malha(o.m, o.s, o.u, o.v, o.yaw, o.pitch, o.roll, o.sc, estilo(o)); }
    ambiente(g); for (const o of L) if (o.des2) o.des2(o);
    if (fim) sprite(T.vera[fim.emo], K.s + fim.d, fim.u, 11.5, 0.135, { semNevoa: true });
    for (const c of cacos) { const k = c.t / c.life; malha(M.estilhaco[c.c], c.s, c.u, c.v, c.r, c.r * 1.3, c.r * 0.7, c.sc * (1 - k * 0.6), {}); }
    for (const b of balas) { if (b.m) malha(b.m, b.s, b.u, b.v, sin(b.t * 0.1) * 0.6, 0, b.t * 0.12, b.sc, { linha: 1.4, luz: 0.25 }); else { sprite(T.luz[0], b.s, b.u, b.v, 0.2, { add: true, alpha: 0.5, semNevoa: true }); sprite(T.bala[(b.t >> 2) % 3], b.s, b.u, b.v, 0.24, { min: 0.45, semNevoa: true }); } }
    for (const t of tiros) { if (t.tele) { malha(M.chinelo, t.s, t.u, t.v, 0.5, 0, t.t * 0.5, 0.82 + Math.min(0.5, t.t * 0.03), { linha: 1.4, luz: 0.2, semNevoa: true }); sprite(T.luz[2], t.s, t.u, t.v, 0.3, { add: true, alpha: 0.6, semNevoa: true }); } else if (t.volta) { sprite(T.luz[1], t.s, t.u, t.v, 0.26, { add: true, alpha: 0.6, semNevoa: true }); sprite(T.volta[(t.t >> 1) % 3], t.s, t.u, t.v, 0.28, { min: 0.5, semNevoa: true }); } else { const c = 9; F6.raio(em(t.s, t.u, t.v), em(t.s + c, t.u + (t.du / t.ds) * c, t.v + (t.dv / t.ds) * c), 0.62, 0.5, ['#0c2a90', '#30d0ff', '#ffffff'], { semNevoa: true }); } }
    for (const b of bums) sprite(T.boom[Math.min(7, (b.t / 2.6) | 0)], b.s, b.u, b.v, Math.min(0.36 * b.tam, (2.3 * Math.max(8, b.s - K.s + DK)) / cam.f), { semNevoa: true, min: 0.3, alpha: b.s < K.s + 10 ? 0.55 : 1 });
    for (const a of ALV) desAlvo(a[0], a[1], a[2]); ALV.length = 0;
    // riscos de vento
    const corV = TR.vento || '#ffffff'; for (const q of ventoP) { const s = K.s - DK + 4 + U.mod(q[0] - K.s * 1.5, 300), a = proj(s, LC + q[1], q[2]), b = proj(s + 9 + K.vel * 3, LC + q[1], q[2]); if (a && b && a.d < 170) KA.gfx.line(a.x, a.y, b.x, b.y, corV, 0.42 * (1 - a.d / 180)); }
    if (TR.chuva) for (let i = 0; i < 34; i++) { const x = U.mod(i * 71 + tick * (2 + (rajada ? rajada.d * 6 : 0)) + i * i * 13, W + 40) - 20, y = U.mod(i * 47 + tick * (9 + (i % 4)), H + 30) - 15; g.line(x, y, x + 1 + (rajada ? rajada.d * -5 : -1), y - 9, '#e8d0ff', 0.3); }
    desKinhu(g); for (const o of pertoL) if (o.des) o.des(o); if (K.coice > 0) { K.coice--; const p = proj(K.s + 6, K.u, K.v + 1); if (p) F6.brilho(p.x, p.y, 7 + K.coice, '#60e0ff', 0.4); }
    if (rajada) { const r = rajada, k = r.t < 60 ? 1 : 0.5; if ((r.t >> 3) & 1 || r.t > 60) for (let i = 0; i < 3; i++) g.text(r.d > 0 ? '►►►' : '◄◄◄', W / 2 + (r.d > 0 ? 1 : -1) * (110 + ((r.t * 2 + i * 14) % 40)), 74 + i * 34, '#ffffff', { align: 'center', outline: true, alpha: k }); }
    if (TR.id === 'tunel' && (K.zoom > 1.1 || K.vel > 2.4)) g.speedLines(W / 2, H / 2, 70, 20, '#ffd8ff', tick >> 1, 0.35);
    fx.draw(g); desMira(g); if (fim && fim.apaga) { const k = clamp(fim.apaga / 24, 0, 1), h = Math.max(2, H * (1 - k)); g.rect(0, 0, W, (H - h) / 2, '#000000'); g.rect(0, (H + h) / 2, W, H, '#000000'); if (k > 0.7) g.rect(0, H / 2 - 2, W, 4, '#ffffff'); }
    if (limpo) return; if (trans) desTransicao(g); desDica(g);
    if (!cine && !(KA.ui.dlg && KA.ui.dlg.top)) KA.ui.hud(g, { stress: true, boss: chefe && !chefe.semMira && !chefe.furo ? { name: chefe.nome, hp: chefe.hp, max: chefe.max } : undefined }); else fx.post(g);
  }
  // beirada da mesa infinita: cadeiras vazias passando dos dois lados
  function bordas() { const Q = 46, i0 = Math.floor((K.s - DK) / Q); for (let i = i0; i < i0 + 10; i++) for (const l of [-1, 1]) { const s = i * Q + 20; malha(M.cadeirona, s, l * 70, -2, l * 1.5 + sin(i * 7) * 0.4, 0, 0, 1.15, { linha: 1.2, st: s < K.s ? 9 : 16 }); } }

  /* =========================================================
     9. ROBÔ
     Olha o que vai chegar ao plano da cadeira nos próximos ~80
     ticks, testa uma grade de posições e vai para a mais barata.
     ========================================================= */
  const RB = { b: 0 };
  function robo() {
    const r = {}, hu = F6.humano; if (!K || K.trava || K.morto) return r; const P = []; let urg = 0, at = hu ? hu.atraso : 0;
    const poe = (te, tx, u, v, du, dv, hw, hh, w = 1) => { if (tx < 0 || te > 84) return; P.push([Math.max(0, te), Math.min(110, tx), u, v, du, dv, hw + 2.9 + (hu ? 2 : 0), hh + 3.2 + (hu ? 1.6 : 0), w]); };
    for (const o of L) { if (o.morto) continue; if (o.prev) { const folga = o.tipo === 'laser' ? 1.8 : 0; for (const [a, b, u, v, du, dv, hw, hh] of o.prev(o)) poe(a, b, u, v, du, dv, hw + folga, hh + folga); continue; } if (!o.fere) continue; const rel = K.vel - o.ds; for (const c of o.cx) { const d = o.s + c[2] - K.s, hd = c[5] + 2.2; if (rel < 0.08) { if (abs(d) < hd) poe(0, 30, o.u + c[0], o.v + c[1], o.du, o.dv, c[3], c[4]); continue; } poe((d - hd) / rel, (d + hd) / rel, o.u + c[0], o.v + c[1], o.du, o.dv, c[3], c[4], o.leve && o.hp <= 1 ? 0.6 : 1); } }
    const aula = L.some(o => o.blindado && !o.morto); for (const b of balas) { const rel = K.vel - b.ds, te = (b.s - K.s) / rel; if (te < -1) continue; if (!aula) poe(te - 1, te + 1, b.u, b.v, b.du, b.dv, b.r, b.r, 0.9); if (te < 11 && abs(b.u + b.du * te - K.u - K.vu * te) < b.r + 3.4 && abs(b.v + b.dv * te - K.v - K.vv * te) < b.r + 3.8) urg = 1; }
    const it = []; for (const o of L) { if (o.morto) continue; const d = o.s - K.s; if (o.item && !o.vai && d > 0 && d < 150) it.push([d / K.vel, o.u, o.v, o.tipo === 'fig' ? 5 : o.tipo === 'anel' ? (G.hp < G.maxHp ? 6 : 2.2) : o.tipo === 'xicara' ? 5 : 1.4, o.tipo === 'vale' ? 5 : 4]); else if (o.tipo === 'meta' && o.n === 2 && d > 0) it.push([d / K.vel, o.u, o.v, 4, 6]); } if (aula) for (const b of balas) { const te = (b.s - K.s) / (K.vel - b.ds); if (te > 0) it.push([60, b.u + b.du * te, b.v + b.dv * te, 9, 2.6]); }
    let bu = K.u, bv = K.v, bc = 1e9; const al = L.filter(o => o.hp > 0 && !o.semMira && !o.morto && o.s - K.s > 24 && o.s - K.s < (o.chefe ? 400 : 200));
    const nota = (cu, cv) => {
      let c = (abs(cu - K.u) + abs(cv - K.v)) * 0.012 + (abs(cu - LC) + abs(cv - 19)) * 0.006;
      for (const p of P) { const f = t => { const m = 0.74 * Math.max(0, t - 5), n = 0.6 * Math.max(0, t - 5), u = K.u + clamp(cu - K.u, -m, m), v = K.v + clamp(cv - K.v, -n, n), q = Math.min(t, 40), ex = p[6] - abs(u - p[2] - p[4] * q), ey = p[7] - abs(v - p[3] - p[5] * q); return ex > 0 && ey > 0 ? 1 + Math.min(ex, ey) * 0.06 : 0; }; const h = Math.max(f(p[0]), f((p[0] + p[1]) / 2), f(p[1])); if (h) c += h * p[8] * (9 - p[0] * 0.07); }
      for (const [t, u, v, g, rr] of it) if (abs(cu - u) < rr && abs(cv - v) < rr && t * 0.8 > abs(u - K.u) - 4) c -= g * (1 - t / 120); let m = 0; for (const o of al) { const e = Math.hypot(o.u + (o.au || 0) - cu, o.v + (o.av || 0) - cv); m = Math.max(m, (o.chefe ? 1.1 : 0.9) * (1 - Math.min(1, e / 24)) * (o.grupo || o.chefe || o.tipo === 'fimJ' || o.tipo === 'div0' || o.tipo === 'parede' ? 1 : 0.8)); } return c - m;
    };
    const tenta = (u, v) => { const c = nota(u, v); if (c < bc) { bc = c; bu = u; bv = v; } }; tenta(K.u, K.v); for (let i = 0; i <= 10; i++) for (let j = 0; j <= 6; j++) tenta(LC - LR + 1 + (i / 10) * (LR * 2 - 2), V0 + 1 + (j / 6) * (V1 - V0 - 2));
    if (hu) { if (tick % hu.passo === 0 || RB.u === undefined) { const q = hu.r || rnd; RB.u = bu + (q() - 0.5) * 2 * hu.erro; RB.v = bv + (q() - 0.5) * 2 * hu.erro; } bu = RB.u; bv = RB.v; if (urg && RB.q !== tick >> 4) { RB.q = tick >> 4; RB.ok = (hu.r || rnd)() < hu.giro; } if (!RB.ok) urg = 0; } const eu = bu - K.u - K.vu * (6 + at * 0.8), ev = bv - K.v - K.vv * (6 + at * 0.8); if (eu > 0.9) r.right = true; if (eu < -0.9) r.left = true; if (ev > 0.9) r.up = true; if (ev < -0.9) r.down = true;
    r.a = tick % 66 < 60; if (urg && K.giro <= 0 && K.gcd <= 0 && !RB.b) r.b = true; RB.b = r.b ? 1 : 0; if (G.stress >= 100 && tick % 3 === 0 && (vivos().length > 3 || (chefe && !chefe.semMira) || balas.length > 5)) r.c = true; return r;
  }

  /* =========================================================
     10. CENA
     ========================================================= */
  const extras = () => {
    T.rota = {}; T.setas = [0, 1].map(k => { const b = new Bmp(16, 16); b.ellipse(8, 8, 8, 8, '#20143c'); b.ellipse(8, 8, 6.6, 6.6, k ? '#ffd040' : '#ff4050'); const y = v => (k ? 16 - v : v); b.poly([[8, y(3)], [13, y(9)], [3, y(9)]], '#ffffff'); b.rect(6, k ? 4 : 8, 4, 5, '#ffffff'); return b; });
    T.ref = (() => { const b = new Bmp(36, 36); b.rect(0, 0, 36, 36, '#ffe8e8'); b.frame(0, 0, 36, 36, '#c02440'); b.frame(1, 1, 34, 34, '#c02440'); b.text('#REF!', 18, 14, '#c02440', { align: 'center' }); b.rect(6, 26, 24, 2, '#f0a0a8'); return b; })();
    T.vagaTxt = (() => { const b = new Bmp(70, 11, 35, 6); b.text('VAGA ABERTA', 35, 2, '#ffe070', { align: 'center', outline: '#2a1a50' }); return b; })();
    T.pct = ['+300%', '+110%', '+12%', '+900%', '+???%'].map(s => { const b = new Bmp(40, 20); b.text(s, 20, 6, '#ffffff', { align: 'center', outline: '#20143c' }); return b; });
    T.tampa = (() => { const b = new Bmp(120, 66); b.rect(0, 0, 120, 66, '#e0b070'); b.rect(0, 30, 120, 6, '#f0d8a0'); b.frame(0, 0, 120, 66, '#8a5c2c'); b.text('PENSE', 60, 8, '#7a3a14', { align: 'center', scale: 2 }); b.text('FORA DAQUI', 60, 44, '#7a3a14', { align: 'center', scale: 2 }); return b; })();
    T.div0 = (() => { const b = new Bmp(84, 42); b.rect(0, 0, 84, 42, '#fff6c8'); b.frame(0, 0, 84, 42, '#b87808'); b.frame(1, 1, 82, 40, '#b87808'); b.text('#DIV/0!', 42, 10, '#c02440', { align: 'center', scale: 2 }); b.text('atire aqui', 42, 29, '#8a5a10', { align: 'center' }); return b; })();
    M.moldura = F6.obra(o => { o.caixa(0, 0, 0, 43, 25.4, 1.6, { all: '#3a3e6a', front: '#5a60a0', top: '#8a92d8' }); }); M.tampa = F6.obra(o => { o.caixa(0, 0, 0, 59, 47, 2, { all: '#a8743c', front: '#d8a460' }); for (const x of [-20, 20]) o.caixa(x, 0, -1.1, 1, 47, 0.4, '#c08848'); }); M.div0 = F6.obra(o => { o.caixa(0, 0, 0, 31, 22.6, 10, { all: '#e0a020', front: '#ffd860', top: '#fff0a8' }); });
    M.cadeirona = F6.obra(o => { o.caixa(0, 12, 0, 13, 3, 13, '#3a3e78'); o.caixa(0, 23, 6, 13, 18, 3, '#4a50a0'); o.cil(0, 5, 0, 1.3, 11, 6, '#8a94c0'); for (let i = 0; i < 5; i++) o.caixa(cos(i * 1.257) * 4, -1, sin(i * 1.257) * 4, 8, 1.6, 1.8, '#5a6090', { yaw: -i * 1.257 }); });
  };
  F6.lotes.push(extras); F6.espia = () => ({ K, L, balas, tiros, TR, nTR, chefe, fim, cam, dica, machuca }); // usado só pelos testes
  const BANS = [['CADEIRA TURBO!', 26], ['VALE DOS GRÁFICOS', 22], ['O ORGANOGRAMA', 22], ['TEMPESTADE DE JARGÕES', 18], ['PLANILHA INFINITA', 22], ['MESA DE REUNIÃO INFINITA', 18], ['REESTRUTURAÇÃO!', 22], ['PRESIDÊNCIA', 24], ['BRAINSTORM!', 28], ['PIZZA SUPREMA', 28], ['SLIDE 1 DE 9.999', 28], ['OBRIGADO!', 34], ['ENCERRAR?', 28], ['FUNIL DE VENDAS!', 24]];

  KA.scene('fase6', {
    pausable: true,
    preload() { return [...F6.lotes, () => KA.ui.big('NÃÃÃO!', { h: 34, th: 0.27, wob: 1, lw: 2, fill: ['#ffffff', '#ffe070', '#ff8130', '#e23040'], ext: ['#7a1420', '#4e0c18'] }), ...['vale', 'figurinha', 'chinelo'].map(n => () => KA.item.frames(n)), ...BANS.map(([s, h]) => () => KA.ui.big(s, { h, th: 0.25, lw: 2, ext: ['#8a2a12', '#5a1a0c'], wob: 0.4 })), ...[['bia', 'normal'], ['bia', 'susto'], ['bia', 'fala'], ['bia', 'pensa'], ['bia', 'feliz'], ['bia', 'malandro'], ['vera', 'sono'], ['vera', 'susto'], ['vera', 'feliz']].flatMap(([w, e]) => [0, 1].map(t => () => KA.portrait(w, e, t, 28))), ...[['kinhu', 'grito'], ['kinhu', 'susto'], ['bia', 'susto'], ['bia', 'pensa'], ['kinhu', 'bravo'], ['kinhu', 'feliz'], ['vera', 'sono'], ['vera', 'feliz'], ['vera', 'susto'], ['sistema', 'normal'], ['kinhu', 'serio'], ['bia', 'fala']].flatMap(([w, e]) => [0, 1].map(t => () => KA.portrait(w, e, t)))]; },
    init(o) {
      const cp = o.cp || {}; if (!o.cp && !o.retry) { viuC = 0; pegos = 0; } if (o.retry && ondeCaiu === (cp.tr || 0)) quedas++; else { quedas = o.retry ? 1 : 0; ondeCaiu = cp.tr || 0; } tick = 0; rnd = U.rng(777); K = novoK(); L = []; tiros = []; balas = []; cacos = []; bums = []; trans = null; fim = null; cine = 0; raioT = 0; laco = null; G.stats.coinsTotal = 122; G.stats.coins = Math.min(G.stats.coins, cp.c || 0); Object.assign(cam, { u: 0, v: 26, roll: 0, pitch: -0.07, f: FOCO });
      KA.audio.play('fase6'); vaiTrecho(cp.tr || 0, 'none', true); camera();
    },
    update() {
      tick++; if (raioT > 0) raioT--; if (trans && ++trans.t >= trans.dur) trans = null;
      if (co) { const c = co; co.update(); if (co === c && c.done) co = null; } voa(); while (prox < fila.length && K.s >= fila[prox][0]) fila[prox++][1]();
      if (rajada) { const r = rajada; r.t++; if (r.t === 60) sfx('gust'); vento = r.t > 60 && r.t < 150 ? r.d * 0.34 * sin(((r.t - 60) / 90) * Math.PI) : 0; if (r.t >= 150) { rajada = null; vento = 0; } }
      objetos(); tirosAndam(); balasAndam(); let n = 0; for (const c of cacos) { c.t++; c.s += c.ds; c.u += c.du; c.v += c.dv; c.dv -= 0.03; c.r += c.vr; if (c.t < c.life && c.s > K.s - DK + 2) cacos[n++] = c; } cacos.length = n; n = 0; for (const b of bums) { b.t++; b.s += K.vel * 0.45; if (b.t < 21) bums[n++] = b; } bums.length = n;
      if (!dica && !viuC && nTR > 0 && G.stress >= 100 && !cine) { viuC = 1; ajuda(['c'], 'GRITO: limpa a tela inteira!', 300, () => G.stress < 60); } { const p = tela(K.s, K.u, K.v); KA.ui.heroi = p && !cine ? { x: p.x, y: p.y + 20, q: KA.ui.q } : null; } // a caixa do rádio desvia do Kinhu
      if (dica && (dica.t || !KA.ui.toasts.length)) { dica.t++; if (dica.ok && dica.t > 60 && dica.t < dica.dur - 10 && dica.ok()) dica.t = dica.dur - 10; if (dica.t >= dica.dur) dica = null; } camera();
      if (!K.morto && TR.comp < 1e6 && K.s >= TR.comp && !trans) vaiTrecho(nTR + 1, TR.saida);
    },
    draw(g) { desenha(g); },
    focus() { const p = tela(K.s, K.u, K.v); return p ? [p.x, clamp(p.y, 20, H - 20)] : [W / 2, H / 2]; },
    exit() { if (laco) { laco.stop(); laco = null; } },
    bot: robo,
  });
})(typeof window !== 'undefined' ? window : globalThis);
