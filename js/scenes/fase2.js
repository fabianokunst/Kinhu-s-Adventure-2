'use strict';
/* =========================================================
   FASE 2 — TRÂNSITO DO CAOS (regras e roteiro)
   Direção livre em Mode 7. A rua é uma linha no mapa (KA.f2.Percurso):
     s = distância percorrida, t = lado (0 = meio, + = direita).
   O Possante anda no mapa (x, y); o resto do mundo é escrito em (s, t).
   Partes deste arquivo:
     1. trechos            2. mundo fixo (casas, placas, buracos, vales)
     3. o carro            4. tráfego
     5. gente, bichos, sinal e radar
     6. a limusine do Sr. Catraca
     7. desenho do mundo   8. painel
     9. começo e final    10. robô e cena
   Os desenhos ficam em fase2-arte.js.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, G = KA.game, I = KA.input, UI = KA.ui, FX = KA.fx, W = KA.W, H = KA.H, F = KA.f2, TAU = U.TAU, DEG = U.DEG, E = U.ease, PAL = KA.PAL;
  const sen = Math.sin, cos = Math.cos, abs = Math.abs, clamp = U.clamp, lerp = U.lerp, by = G.by, max = Math.max, min = Math.min;
  const art = n => KA.art.get('f2:' + n), sfx = (n, o) => KA.audio.sfx(n, o);
  const VM = 6.4, VN = 9.4, GRAV = 0.055, KMH = 14;       // velocidade normal e de nitro (unidades por tick), gravidade, conversão para km/h

  /* =======================================================
     1. TRECHOS
     vias: [t, sentido (1 = o nosso), velocidade mínima, máxima, tipo fixo]
     vagos: pedaços sem prédio [de, até, lado] · dens: carros à vista
     ======================================================= */
  const TR = [
    { nome: 'BAIRRO', sub: 'VILA SONECA', meia: 88, calc: 126, lim: 120, hor: 'hor0', ceu: ['#3a86dc', '#74b8f0', '#b4dcf4', '#e8e2d2'], nev: ['#e8e2d2', 460, 1400], nuv: 1, dens: 3.4, chao: 0.03,
      vias: [[44, 1, 2.6, 3.3], [-44, -1, 2.4, 3.2]], tipos: ['hatch', 'hatch', 'seda', 'perua'], vagos: [[3580, 3820], [5170, 5430, -1]],
      segs: [['r', 1500], ['c', 620, 40], ['r', 700], ['c', 520, -75], ['r', 900], ['c', 480, 70], ['r', 800], ['c', 600, -50], ['r', 900], ['c', 560, 45], ['r', 700]] },
    { nome: 'AVENIDA', sub: 'DOS BOLETOS', meia: 132, calc: 180, lim: 172, hor: 'hor1', ceu: ['#2c70c8', '#5ca2e6', '#9cc8ea', '#ccd8e2'], nev: ['#ccd8e2', 460, 1400], nuv: 1, dens: 6, chao: 0.02,
      vias: [[-99, 1, 2.8, 3.6], [-33, 1, 3.2, 4.2], [33, 1, 3.2, 4.2], [99, 1, 3.3, 3.7, 'onibus']], tipos: ['hatch', 'seda', 'taxi', 'perua', 'hatch', 'taxi'], vagos: [[1290, 1510], [5390, 5610], [640, 780, -1], [2560, 2720, 1], [6060, 6220, -1], [8250, 8420, 1]],
      segs: [['r', 1800], ['c', 900, 35], ['r', 1400], ['c', 800, -70], ['r', 1700], ['c', 760, 60], ['r', 1500], ['c', 900, -40], ['r', 1300]] },
    { nome: 'VIADUTO', sub: 'DA PRESSA', meia: 104, calc: 104, lim: 86, hor: 'hor2', ceu: ['#4c62b8', '#8c8ccc', '#d0a8c4', '#f0c8b8'], nev: ['#f0c8b8', 460, 1400], nuv: 1, dens: 5, chao: 0.02,
      vias: [[-66, 1, 3, 4], [0, 1, 3.2, 4.3], [66, 1, 3, 4]], tipos: ['hatch', 'seda', 'taxi', 'perua', 'melanc'],
      segs: [['r', 1000], ['c', 900, -45], ['r', 900], ['c', 700, 80], ['r', 1300], ['c', 800, -60], ['r', 1600], ['c', 900, 40], ['r', 900]] },
    { nome: 'MARGINAL', sub: 'DO RIO QUASE LIMPO', meia: 118, calc: 146, lim: 132, hor: 'hor3', ceu: ['#1c2438', '#2e3a54', '#46566e', '#64768c'], nev: ['#64768c', 380, 1300], nuv: 2, dens: 5, chao: 0.02,
      vias: [[-76, 1, 2.8, 3.8], [0, 1, 3, 4], [76, 1, 2.8, 3.8]], tipos: ['hatch', 'seda', 'taxi', 'perua', 'onibus'],
      segs: [['r', 1100], ['c', 1100, -40], ['r', 1500], ['c', 900, 55], ['r', 1400], ['c', 1000, -50], ['r', 1700], ['c', 800, 35], ['r', 1300]] },
    { nome: 'CENTRO', sub: 'PARALELEPÍPEDO E PASTEL', meia: 84, calc: 118, lim: 110, hor: 'hor4', ceu: ['#4c90d4', '#8cbce0', '#d0dcd8', '#f0dcc0'], nev: ['#f0dcc0', 440, 1350], nuv: 1, dens: 3, chao: 0.15,
      vias: [[46, 1, 2.4, 3], [-46, -1, 2.2, 2.8]], tipos: ['hatch', 'seda', 'perua', 'taxi', 'bonde'], vagos: [[4730, 4950]],
      segs: [['r', 900], ['c', 420, -80], ['r', 800], ['c', 380, 90], ['r', 1000], ['c', 420, -70], ['r', 900], ['c', 400, 75], ['r', 1000], ['c', 460, -55], ['r', 900]] },
    { nome: 'AVENIDA TRAMPO', sub: 'ÚLTIMA VAGA: VALENDO!', meia: 128, calc: 200, lim: 138, hor: 'hor5', ceu: ['#3c50a4', '#9080c0', '#e4a0a8', '#fcd4a8'], nev: ['#fcd4a8', 480, 1450], nuv: 1, dens: 2, chao: 0.02,
      vias: [[-96, 1, 3, 3.6], [-32, 1, 3, 3.8], [32, 1, 3, 3.8], [96, 1, 3, 3.6]], tipos: ['taxi', 'hatch', 'seda'],
      segs: [['r', 2200], ['c', 1200, 40], ['r', 2200], ['c', 1100, -60], ['r', 2400], ['c', 1200, 45], ['r', 2400], ['c', 1100, -40], ['r', 3200]] },
  ];
  const RP = { a: 4150, b: 4270, c: 4520, h: 26 };         // rampa do viaduto (somada ao começo do trecho 2 em montar)
  const FALHAS = [];                                       // pedaços sem mureta no viaduto [s0, s1, lado]
  let CHEGADA = 0, M = null, J = null, per = null, mapa = null; const cam = { x: 0, y: 0, z: 64, ang: 0, hor: 76, f: 230 };

  /* =======================================================
     2. MUNDO FIXO (montado uma vez só)
     ======================================================= */
  function montar() {
    if (M) return M;
    per = new F.Percurso(TR); const r = U.rng(2609), pol = [], obj = [], decs = [], itens = [], ev = [], at = [], S = (k, o) => TR[k].s0 + o; for (const k of ['a', 'b', 'c']) RP[k] += TR[2].s0; CHEGADA = S(5, 15300);
    const dec = (s, t, n) => { const q = F.decalque(per, s, t, typeof n === 'string' ? art('dec:' + n) : n); decs.push(q); return q; };
    const poe = o => { if (o.n) Object.defineProperty(o, 'b', { configurable: true, get() { const b = o.n.pop ? art(o.n[0])[o.n[1]] : art(o.n); Object.defineProperty(o, 'b', { value: b }); return b; } }); const p = per.em(o.s, o.t); o.x = p[0]; o.y = p[1]; if (o.z === undefined) o.z = 0; if (!o.e) o.e = F.EO; obj.push(o); return o; };
    const enf = (n, s, t, o) => poe(Object.assign({ n, s, t }, o));
    const item = (k, s, t, z = 0, o) => itens.push(Object.assign({ k, s, t, z: z + 10 }, o)), vale = (s, t, z) => item('vale', s, t, z);
    // fileira de vales: n moedas de t0 a t1 (em curva suave), a cada "passo" unidades
    const fila = (s, n, t0, t1 = t0, passo = 62) => { const q = max(3, Math.round(n * 0.45)), p = min(112, ((n - 1) * passo) / (q - 1)); for (let i = 0; i < q; i++) vale(s + i * p, lerp(t0, t1, U.smooth(i / (q - 1)))); };
    const diz = (k, o, fn) => ev.push([S(k, o), fn]);
    const placa = (n, s, k, soD) => { const m = TR[k].meia + 14; enf(n, s, m); if (!soD) enf(n, s, -m); };

    /* paredes: l = 1 à direita da rua, -1 à esquerda (a face olha para a rua) */
    const face = (s0, t0, s1, t1, z0, z1, b, l, u) => { const a = per.em(s0, t0), c = per.em(s1, t1), w = u || b.w, h = b.h; return l > 0 ? [c[0], c[1], z1, 0, 0, a[0], a[1], z1, w, 0, a[0], a[1], z0, w, h, c[0], c[1], z0, 0, h] : [a[0], a[1], z1, 0, 0, c[0], c[1], z1, w, 0, c[0], c[1], z0, w, h, a[0], a[1], z0, 0, h]; };
    const ponta = (s, t0, t1, z0, z1, b, l) => { const a = per.em(s, l > 0 ? t0 : t1), c = per.em(s, l > 0 ? t1 : t0); return [a[0], a[1], z1, 0, 0, c[0], c[1], z1, b.w, 0, c[0], c[1], z0, b.w, b.h, a[0], a[1], z0, 0, b.h]; };
    const tampa = (s0, s1, ta, za, tb, zb, b, l, u) => { const p0 = per.em(s0, ta), p1 = per.em(s1, ta), q0 = per.em(s0, tb), q1 = per.em(s1, tb), h = b.h; return l > 0 ? [q1[0], q1[1], zb, 0, 0, q0[0], q0[1], zb, u, 0, p0[0], p0[1], za, u, h, p1[0], p1[1], za, 0, h] : [q0[0], q0[1], zb, 0, 0, q1[0], q1[1], zb, u, 0, p1[0], p1[1], za, u, h, p0[0], p0[1], za, 0, h]; };
    const bloco = (s0, s1, t, faces, o) => { const a = per.em(s0, t), c = per.em(s1, t); pol.push(Object.assign({ s0, s1, x0: a[0], y0: a[1], x1: c[0], y1: c[1], faces }, o)); };
    const LZ = 212;
    const casa = (s, l, n, t0 = 140) => { const A = art('casa' + n), w = A.f.w, a = t0 * l, d = (t0 + 72) * l, m = (t0 + 36) * l, e = (t0 - 6) * l, T2 = A.t; bloco(s, s + w, a, [{ P: ponta(s, a, d, 0, 82, A.l, l), b: A.l, luz: LZ }, { P: face(s, a, s + w, a, 0, 52, A.f, l), b: A.f }, { P: tampa(s - 4, s + w + 4, (t0 + 78) * l, 49, m, 83, T2, -l, w + 8), b: T2, rep: true, luz: 200, alto: true }, { P: tampa(s - 4, s + w + 4, e, 49, m, 83, T2, l, w + 8), b: T2, rep: true }]); };
    const predio = (s, l, nome, t0, prof, base = 0) => { const A = art(nome), w = A.f.w, h = A.f.h, a = t0 * l, d = (t0 + prof) * l, F2 = [{ P: ponta(s, a, d, base, base + h, A.l, l), b: A.l, luz: LZ }, { P: face(s, a, s + w, a, base, base + h, A.f, l), b: A.f }]; if (base < 0) F2.push({ P: tampa(s, s + w, a, base + h, d, base + h, A.t, l, w), b: A.t, rep: true }); bloco(s, s + w, a, F2); return w; };
    const cerca = (s0, s1, t, n, l, z = 18, t1 = t) => { for (let s = s0; s < s1 - 8; s += 128) { const e = min(s1, s + 128), b = art(n), k0 = lerp(t, t1, (s - s0) / (s1 - s0)), k1 = lerp(t, t1, (e - s0) / (s1 - s0)); bloco(s, e, k0, [{ P: face(s, k0, e, k1, 0, z, b, l, e - s), b, rep: true, tz: true }]); } };
    const ocupado = (k, a, b, l) => { if ((k && a < TR[k].s0 + 112) || (k < 5 && b > TR[k].s1 - 112)) return true; return (TR[k].vagos || []).some(v => (!v[2] || v[2] === l) && a < TR[k].s0 + v[1] && b > TR[k].s0 + v[0]); };
    // enche os dois lados de um trecho; larg(n, l) diz a largura do lote e faz(s, l, n) constrói
    const lotes = (k, de, vao, larg, faz) => { for (const l of [-1, 1]) { let s = S(k, de), n = 0; while (s < TR[k].s1 - 40) { const w = larg(n, l); if (ocupado(k, s, s + w, l)) { s += 20; continue; } faz(s, l, n, w); s += w + vao; n++; } } };
    // enfeites de calçada a cada "passo", sem cair nos cruzamentos
    const beira = (k, de, passo, fn) => { for (let s = S(k, de), n = 0; s < TR[k].s1 - 60; s += passo, n++) for (const l of [-1, 1]) if (!ocupado(k, s - 14, s + 14, l)) fn(s, l, n); };

    /* ---------- curvas: placa antes e setas do lado de fora ---------- */
    M = { curvas: [] };
    for (const e of per.S) { if (!e.r) continue; const g = (e.len / abs(e.r)) / DEG, l = e.r > 0 ? 1 : -1, tr = TR[e.tr], fo = e.tr === 2 ? 98 : tr.meia + 12; if (g < 34) continue; M.curvas.push({ s0: e.s0, s1: e.s0 + e.len, l, g, forte: g >= 50 || abs(e.r) < 520 }); if (e.tr !== 2) placa(l > 0 ? 'pl:curvaD' : 'pl:curvaE', e.s0 - 330, e.tr); else enf(l > 0 ? 'pl:curvaD' : 'pl:curvaE', e.s0 - 330, 99, { z: 14 }); for (let s = e.s0 + 30; s < e.s0 + e.len - 20; s += 96) enf(['chev', l > 0 ? 0 : 1], s, -l * fo, { z: e.tr === 2 ? 14 : 0 }); }
    // portais de ponto entre os trechos, com um cruzamento embaixo
    for (let k = 1; k < 6; k++) { if (k !== 2 && k !== 3) dec(S(k, 0), 0, art('dec:cruz')[[0, 1, 1, 1, 2, 3][k]]); else dec(S(k, 0), 0, art('dec:cruz')[1]); }

    /* ---------- T0: BAIRRO ---------- */
    lotes(0, 60, 12, (n, l) => ((n * 3 + (l > 0 ? 1 : 0)) % 7 === 5 ? 128 : [112, 112, 104, 112, 120][(n * 2 + (l > 0 ? 1 : 3)) % 5]), (s, l, n, w) => { if (w === 128) { bloco(s, s + 128, 140 * l, [{ P: face(s, 140 * l, s + 128, 140 * l, 0, 34, art('muro'), l), b: art('muro') }]); for (let i = 0; i < 2; i++) enf('arv' + [0, 1, 4, 2][(n + i) % 4], s + 34 + i * 60, l * (172 + i * 18)); } else { casa(s, l, (n * 2 + (l > 0 ? 1 : 3)) % 5); if (n % 2) enf(n % 4 === 1 ? 'arv4' : 'arv0', s + w / 2, l * 246); } });
    beira(0, 150, 210, (s, l, n) => { if (l > 0) enf('poste', s, 106, { flip: true }); else enf(['arv1', 'moita', 'arv2', 'arv1', 'lixeira', 'arv0', 'arv2'][n % 7], s + 60, -110); if (n % 5 === 2) enf(['orelhao', 'lixeira'][n % 2], s + 50, 108); });
    dec(S(0, 330), 0, 'largada'); dec(S(0, 3700), 0, art('dec:cruz')[0]); for (const s of [1120, 6180]) dec(S(0, s), 44, 'devagar');
    for (const s of [1330, 6400]) { dec(S(0, s), 0, 'lomb'); poe({ k: 'lomb', s: S(0, s), t: 0, W: 88, L: 15 }); placa('pl:lomb', S(0, s - 330), 0); }
    [[2040, 44, 0], [2190, -8, 1], [2330, 56, 2], [2460, 4, 0], [6680, 40, 1], [6790, -20, 0], [6900, 58, 2]].forEach(([s, t, i]) => { dec(S(0, s), t, art('dec:bur')[i]); poe({ k: 'bur', s: S(0, s), t, W: 15, L: 13 }); });
    fila(S(0, 620), 6, 44); vale(S(0, 1376), 44, 9); vale(S(0, 1420), 44, 13); vale(S(0, 1464), 44, 9); fila(S(0, 1580), 5, 36, 56, 66); fila(S(0, 2040), 7, 0, 20, 70); fila(S(0, 2700), 7, 30, -10, 76); fila(S(0, 4280), 6, 50, 30, 72); fila(S(0, 5680), 5, 20, -20, 74); vale(S(0, 6446), 30, 9); vale(S(0, 6490), 30, 13); vale(S(0, 6534), 30, 9); fila(S(0, 7120), 5, 44, 44, 66);
    item('cafe', S(0, 2560), 44); item('cafe', S(0, 7000), 0); placa('pl:cao', S(0, 4700), 0);
    // terreno baldio com a figurinha (atrás do muro, do lado esquerdo)
    { const s0 = S(0, 5170), s1 = S(0, 5430), b = art('muro'); bloco(s0, s0 + 128, -150, [{ P: face(s0, -150, s0 + 128, -150, 0, 34, b, -1), b }]); for (const [o, t] of [[150, -300], [215, -310], [70, -290], [30, -270], [250, -262]]) enf(['arv4', 'arv0'][(o >> 1) & 1], s0 + o, t); enf('moita', s0 + 250, -240); enf('cacamba', s0 + 44, -226); item('fig', s0 + 192, -226, 6, { i: 0 }); vale(s0 + 158, -128); vale(s0 + 180, -176); FALHAS.lote = [s0 + 132, s1 - 10, s0 + 12]; }
    for (const [s, t, n] of [[560, -112, 11], [1010, 112, 12], [2380, 110, 13], [3480, -110, 14], [4560, 112, 15], [6240, -112, 16], [7540, 110, 11]]) enf(null, S(0, s), t, { fn: k => F.parado(n, k >> 4), e: 1.3 });
    at.push([S(0, 3100), () => pamonha()], [S(0, 5010), () => cachorro(S(0, 5010))]);
    diz(0, 420, () => dica('lr', 'VIRAR', 220)); diz(0, 660, () => fala('bia', 'Lombada! Freie com *' + I.label('b') + '*... ou voe com estilo.', { id: 'f2lomb', y: 28, ate: S(0, 1330) })); diz(0, 880, () => dica('b', 'FREIO', 220)); diz(0, 1760, () => fala('kinhu', 'Quem cavou esses buracos? E por que TANTOS?', { id: 'f2bur', y: 28, emo: 'susto', ate: S(0, 2400) }));
    diz(0, 2880, () => { fala('bia', 'Carro da pamonha! Um toque no *' + I.label('c') + '* buzina e ele abre caminho.', { id: 'f2pam', y: 28, ate: S(0, 4000) }); dica('c', 'BUZINA', 260); }); diz(0, 4380, () => fala('farofa', 'Au! AU AU! (tem um primo meu na pista!)', { id: 'f2cao', y: 28, ate: S(0, 4960) }));
    M.pontos = []; M.fios = []; for (let s = S(0, 150), a = null; s < TR[0].s1 - 60; s += 210) { if (ocupado(0, s - 14, s + 14, 1)) { a = null; continue; } if (a !== null) M.fios.push([a, s]); a = s; }

    /* ---------- T1: AVENIDA ---------- */
    lotes(1, 120, 6, () => 128, (s, l, n) => predio(s, l, 'pred' + ((n * 2 + (l > 0 ? 1 : 0)) % 5), 190, 80));
    beira(1, 170, 230, (s, l, n) => { if (n % 2 === 0) enf('luminaria', s, l * 142); else enf(['arv3', 'arv0', 'arv3', 'lixeira', 'arv2'][(n + (l > 0 ? 2 : 0)) % 5], s, l * 160); if (n % 7 === 3) { enf(l > 0 ? 'pontoOn' : 'banca', s + 90, l * 164); if (l > 0) M.pontos.push(s + 90); } });
    TR[1].vagos.slice(2).forEach(([a, , l], i) => { const s = S(1, a) + 8, b = art('muro'); bloco(s, s + 128, 190 * l, [{ P: face(s, 190 * l, s + 128, 190 * l, 0, 34, b, l), b }]); enf('out' + i, s + 60, 236 * l, { e: 0.95 }); });
    dec(S(1, 1400), 0, art('dec:cruz')[1]); dec(S(1, 5500), 0, art('dec:cruz')[1]); for (const s of [300, 2200, 4300, 6700, 8800]) dec(S(1, s), 99, 'onibus'); for (const s of [820, 3300, 7100, 9500]) for (const t of [-99, -33, 33]) dec(S(1, s), t, 'seta');
    for (const s of [2960, 8060]) { placa('pl:radar', S(1, s - 520), 1); dec(S(1, s - 330), -33, '60'); dec(S(1, s - 330), 33, '60'); at.push([S(1, s), () => radar(S(1, s))]); }
    for (const s of [1400, 5500]) { placa('pl:ped', S(1, s - 420), 1); at.push([S(1, s), () => sinal(S(1, s), 1)]); }
    fila(S(1, 260), 5, 30, -30, 70); fila(S(1, 3120), 6, -33, 33, 70); fila(S(1, 3860), 7, -40, -80, 92); fila(S(1, 6480), 7, 60, 90, 86); fila(S(1, 7400), 5, 0, -66, 70); fila(S(1, 9700), 6, 33, -33, 80);
    item('cafe', S(1, 3640), 33); item('cafe', S(1, 6300), -99); item('cafe', S(1, 9420), 66); item('pao', S(1, 4680), 99);
    [[700, 158, 12], [1300, 156, 13], [2260, -160, 14], [3180, 158, 15], [5380, -158, 16], [6660, 160, 11], [7480, -158, 12], [9300, 158, 14]].forEach(([s, t, n]) => enf(null, S(1, s), t, { fn: k => F.parado(n, k >> 4), e: 1.3 }));
    enf(['portico', 0], S(1, 9900), 0, { e: 330 / 330 * 1.0, portico: 330 / (2 * 160) });
    // cada aviso sai antes do que ele avisa: sinal (1400), radar (2960), ônibus e motoboys
    diz(1, 560, () => { fala('kinhu', 'O sinal vai fechar... *Freia*, Possante! Freia bonito!', { id: 'f2sin', y: 28, emo: 'susto', ate: S(1, 1330) }); dica('b', 'PARAR NO SINAL', 300); }); diz(1, 2060, () => fala('bia', 'Radar de *60* aí na frente. Tire o pé ou sorria pra foto!', { id: 'f2rad', y: 28, ate: S(1, 2900) }));
    diz(1, 3080, () => fala('bia', 'A faixa da direita é do *ônibus*. Ele não freia, ele só chega.', { id: 'f2bus', y: 28, ate: S(1, 5000) })); diz(1, 4250, () => { J.motos = 1; fala('bia', 'Atrás de você: *motoboys*! Siga reto que eles desviam.', { id: 'f2mot', y: 28, emo: 'susto' }); });

    /* ---------- T2: VIADUTO ---------- */
    FALHAS.push([S(2, 1830), S(2, 2060), 1], [S(2, 3010), S(2, 3270), -1], [S(2, 6250), S(2, 6520), 1]);
    for (const l of [-1, 1]) { cerca(S(1, 10651 - 380), S(1, 10651 - 108), 176 * l, 'defensa', l, 18, 106 * l); let s = S(2, 0) + 100; const fs2 = FALHAS.filter(q => q[2] === l).concat([[RP.a - 10, RP.c + 6, l]]).sort((a, b) => a[0] - b[0]); for (const q of fs2) { cerca(s, q[0], 106 * l, 'mureta', l); s = q[1]; } cerca(s, TR[2].s1 - 100, 106 * l, 'mureta', l); }
    for (const q of FALHAS) for (let i = 0; i < 4; i++) { const s = q[0] - 60 + i * 26; poe({ k: 'cone', n: 'cone', s, t: q[2] * (98 - i * 2), W: 6, L: 6, e: 1.5 }); } FALHAS.forEach(q => { enf('pl:obra', q[0] - 300, q[2] * 99, { z: 14 }); });
    for (let i = 0; i < 60; i++) { const l = i & 1 ? 1 : -1, s = S(2, 420 + i * 136 + r() * 40); if (s > TR[2].s1 - 700) break; predio(s, l, r.chance(0.35) ? 'tor' + r.int(4) : 'pred' + r.int(5), 210 + r() * 190, 80, -150); }
    beira(2, 240, 330, (s, l, n) => { if (n % 2 === (l > 0 ? 1 : 0) && !FALHAS.some(q => s > q[0] - 40 && s < q[1] + 40) && !(s > RP.a - 40 && s < RP.c + 40)) enf('luminaria', s, l * 109, { z: 14 }); });
    dec((RP.b + RP.c) / 2, 0, 'vao'); dec(RP.a - 60, 0, 'zebra'); for (const s of [240, 420]) for (const t of [-44, 44]) dec(RP.a - s, t, 'nitro'); dec(RP.a - 620, 0, 'acelera'); placa('pl:obra', RP.a - 480, 2);
    fila(S(2, 260), 6, 0, -50, 70); fila(S(2, 1760), 5, -20, -60, 70); fila(S(2, 2700), 7, 30, 50, 100); /* arco no ar: a meia altura entre o salto comum e o do nitro (os dois pegam); as duas últimas só o nitro alcança e levam à figurinha */ for (let i = 0; i < 8; i++) { const d = 38 + i * 53, z = v => RP.h + 0.3 * d - 0.0275 * (d / v) * (d / v); vale(RP.b + d, 0, (i < 6 ? (z(6.4) + z(9.3)) / 2 : z(9.3)) - 2); } fila(S(2, 5860), 6, -30, -40, 90); fila(S(2, 7380), 5, 40, 40, 90); fila(S(2, 8020), 5, 0);
    item('cafe', RP.a - 760, 0); item('cafe', RP.a - 560, 0); item('fig', RP.b + 470, 0, 86, { i: 1 }); item('cafe', S(2, 5760), 66); item('pao', S(2, 7000), -66); item('cafe', S(2, 7900), 0);
    at.push([S(2, 700), () => pombos(S(2, 700), 40)], [S(2, 5620), () => pombos(S(2, 5620), -30)]);
    diz(2, 690, () => fala('bia', 'Viaduto! A mureta está... *incompleta*. Fique longe da beirada!', { id: 'f2via', y: 28 })); ev.push([RP.a - 1150, () => fala('bia', 'A PONTE ACABOU? *Acelera TUDO* e mira no meio da rampa!', { id: 'f2rmp', y: 28, emo: 'grito' })]); ev.push([RP.a - 560, () => { if (J.cafe > 0) dica('up', 'NITRO', 200); }]);

    /* ---------- T3: MARGINAL ---------- */
    for (const l of [-1, 1]) cerca(S(3, 110), TR[3].s1 - 380, 151 * l, 'defensa', l); for (const l of [-1, 1]) cerca(TR[3].s1 - 380, TR[3].s1 - 108, 151 * l, 'defensa', l, 18, 128 * l);
    beira(3, 150, 150, (s, l, n) => { if (l < 0) { enf(['arv4', 'arv0', 'moita', 'arv4', 'arv3'][n % 5], s + r() * 50, -190 - r() * 70); if (n % 3 === 0) enf('luminaria', s, -136); } else if (n % 3 === 1) enf('luminaria', s, 136); });
    [[900, 2], [3500, 3], [6700, 0], [8900, 1]].forEach(([s, i]) => enf('out' + i, S(3, s), -240, { e: 0.95 })); enf(['portico', 1], S(3, 650), 0, { portico: 330 / (2 * 142) });
    [[1960, -76, 0], [2130, 40, 1], [2600, 76, 2], [4500, 0, 2], [4980, -76, 0], [6900, 30, 1], [7050, -60, 2], [8780, 0, 0]].forEach(([s, t, i]) => { const b = art('dec:poca')[i]; dec(S(3, s), t, b); poe({ k: 'poca', s: S(3, s), t, W: b.w / 2 - 6, L: b.h / 2 - 4 }); }); dec(S(3, 4720), 0, 'alaga'); poe({ k: 'poca', s: S(3, 4720), t: 0, W: 132, L: 118, fundo: true });
    placa('pl:capi', S(3, 2560), 3); placa('pl:capi', S(3, 6980), 3); at.push([S(3, 3060), () => capivaras(S(3, 3060))], [S(3, 7480), () => capivaras(S(3, 7480))]);
    fila(S(3, 240), 5, 0, 40, 72); fila(S(3, 1180), 6, -30, -50, 96); fila(S(3, 3440), 7, 40, 70, 96); fila(S(3, 5200), 5, 76, 0, 72); fila(S(3, 8260), 5, 40, 40, 84); fila(S(3, 9100), 6, 0, 0, 70);
    item('cafe', S(3, 1700), 0); item('cafe', S(3, 4300), 76); item('pao', S(3, 5560), -76); item('cafe', S(3, 6600), 0); item('cafe', S(3, 8600), 76);
    diz(3, 700, () => { J.chuva = 1; sfx('thunder'); FX.flash('#c8d8ff', 18, 0.35); fala('kinhu', 'Chuva? AGORA? A previsão dizia *"sol, com chance de reunião"*!', { id: 'f2chu', y: 28, emo: 'susto' }); }); diz(3, 1300, () => fala('bia', 'A pista virou sabão! *Vire antes* e segure o volante leve.', { id: 'f2sab', y: 28, ate: S(3, 2500) })); diz(3, 2340, () => fala('bia', 'Capivaras! Elas têm preferência. *Sempre* tiveram.', { id: 'f2cap', y: 28, emo: 'susto', ate: S(3, 2960) })); diz(3, 8380, () => { J.chuva = 0; fala('kinhu', 'Parou de chover. Agora só falta parar de dar tudo errado.', { id: 'f2sol', y: 28 }); });

    /* ---------- T4: CENTRO ---------- */
    lotes(4, 116, 2, () => 96, (s, l, n) => predio(s, l, 'sob' + ((n * 2 + (l > 0 ? 1 : 0)) % 5), 126, 80)); beira(4, 160, 190, (s, l, n) => { if ((n + (l > 0 ? 1 : 0)) % 2) enf('luminaria', s, l * 98); else if (n % 3 === 0) enf(null, s + 40, l * 104, { fn: k => F.parado(11 + (n % 6), k >> 4), e: 1.3 }); });
    const feira = (s, n) => { for (let i = 0; i < n; i++) for (const l of [-1, 1]) { const o = poe({ k: 'barraca', n: 'barr' + ((i * 2 + (l > 0 ? 1 : 0)) % 4), s: s + i * 108 + (l > 0 ? 40 : 0), t: l * 104, W: 22, L: 14, e: F.EO }); enf(null, o.s + 46, l * 110, { fn: k => F.parado(11 + ((i * 3 + (l > 0 ? 1 : 0)) % 6), k >> 4), e: 1.3 }); } }; feira(S(4, 1560), 6); feira(S(4, 5900), 7);
    dec(S(4, 4840), 0, art('dec:cruz')[2]); dec(S(4, 4640), 42, 'pare'); placa('pl:obra', S(4, 4420), 4); at.push([S(4, 4840), () => sinal(S(4, 4840), 4)]); [[4560, -70, 'cavalete'], [4590, -36, 'cavalete'], [5000, 76, 'tambor'], [5040, 76, 'tambor'], [5080, 72, 'tambor'], [5080, -78, 'cacamba'], [3350, -74, 'tambor'], [3390, -70, 'tambor']].forEach(([s, t, n]) => poe({ k: n, n, s: S(4, s), t, W: n === 'cavalete' ? 18 : n === 'cacamba' ? 20 : 9, L: n === 'cacamba' ? 24 : 8, e: n === 'cacamba' ? F.EO : 1.4 }));
    [[2100, 98, 'caixotes', 'vale'], [6150, -76, 'caixote', 'vale'], [6716, 96, 'caixotes', 'fig'], [7420, -70, 'caixote', 'cafe'], [660, 74, 'caixote', 'vale']].forEach(([s, t, n, d]) => poe({ k: 'caixa', n, s: S(4, s), t, W: n === 'caixotes' ? 24 : 12, L: 14, e: 1.4, dentro: d }));
    fila(S(4, 220), 6, 0, 30, 70); fila(S(4, 1600), 6, 0, 0, 100); fila(S(4, 2320), 6, 26, 30, 84); fila(S(4, 3420), 6, 20, -20, 74); fila(S(4, 5140), 3, 0); fila(S(4, 5920), 8, 0, 0, 92); fila(S(4, 6860), 5, -20, -20, 74);
    item('pao', S(4, 1900), 46); item('cafe', S(4, 2960), 0); item('cafe', S(4, 5230), 46); item('cafe', S(4, 7300), 0); at.push([S(4, 3700), () => melancieiro()], [S(4, 420), () => pombos(S(4, 420), -20)], [S(4, 7700), () => pombos(S(4, 7700), 30)]);
    diz(4, 560, () => { fala('bia', 'Curva fechada! Vire e toque o *' + I.label('b') + '*: você *derrapa* e ganha turbo!', { id: 'f2der', y: 28 }); dica('b', 'NA CURVA: DERRAPAR', 300); }); diz(4, 2420, () => fala('kinhu', 'Olha a MELANCIA! Não, sério: OLHA A MELANCIA!', { id: 'f2mel', y: 28, emo: 'grito', ate: S(4, 3900) })); diz(4, 3980, () => fala('bia', 'Obra com entulho cruzando: obedeça a plaquinha *PARE* e *SIGA*.', { id: 'f2obr', y: 28, ate: S(4, 4700) }));

    /* ---------- T5: AVENIDA TRAMPO ---------- */
    lotes(5, 130, 14, () => 136, (s, l, n) => { if (s < CHEGADA + 60) predio(s, l, 'tor' + ((n + (l > 0 ? 2 : 0)) % 4), 212, 100); }); beira(5, 190, 210, (s, l, n) => { if (s > CHEGADA + 200) return; enf(n % 2 ? 'arv3' : 'luminaria', s, l * (n % 2 ? 176 : 152)); });
    enf(['portico', 2], S(5, 640), 0, { portico: 330 / (2 * 150) }); dec(S(5, 900), 0, 'trampo'); for (const s of [2600, 6900, 10300]) dec(S(5, s), 0, 'meta'); dec(CHEGADA, 0, 'chegada'); for (const s of [420, 260]) for (const t of [-64, 0, 64]) dec(CHEGADA - s, t, 'seta'); enf('sede', CHEGADA + 560, 0, { e: 0.8 });
    fila(S(5, 1500), 5, -32, 32, 80); fila(S(5, 3400), 6, 32, -32, 80); fila(S(5, 9000), 5, 50, 40, 110); fila(S(5, 13900), 8, 0, 0, 90);
    [[1200, 32], [2900, -32], [4600, 96], [6500, 0], [8200, -96], [9900, 32], [11700, -32], [13100, 32], [14200, -32]].forEach(([s, t]) => item('cafe', S(5, s), t)); item('pao', S(5, 5900), 96); item('pao', S(5, 10900), -96);

    // tampas de rampa e ordem final
    M.fundo = art('fundo').lv ? art('fundo') : F.quadrada(art('fundo')); for (const q of itens) { const p = per.em(q.s, q.t); q.x = p[0]; q.y = p[1]; }
    obj.sort((a, b) => a.s - b.s); itens.sort((a, b) => a.s - b.s); pol.sort((a, b) => a.s0 - b.s0); ev.sort((a, b) => a[0] - b[0]); at.sort((a, b) => a[0] - b[0]);
    Object.assign(M, { obj, pol, itens, ev, at, decs, vales: itens.filter(q => q.k === 'vale').length }); mapa = new F.Mapa(per, [0, 1, 2, 3, 4, 5].map(i => art('tira' + i)), decs);
    return M;
  }

  const trechoDe = s => { let k = 0; while (k < 5 && s >= TR[k].s1) k++; return k; };
  // altura do chão em (s, t); null = não tem chão
  const piso = (s, t) => { if (s >= RP.a && s < RP.b && abs(t) < 104) return ((s - RP.a) / (RP.b - RP.a)) * RP.h; if (s >= RP.b && s < RP.c) return null; return s > TR[2].s0 + 200 && s < TR[2].s1 - 200 && abs(t) > 111 ? null : 0; };
  // até onde o centro do carro pode ir para o lado l
  function limite(s, l) {
    const k = trechoDe(s), tr = TR[k];
    if (k === 0 && l < 0 && s > FALHAS.lote[0] && s < FALHAS.lote[1]) return 252; if (k === 0 && l < 0 && s > FALHAS.lote[2] && s < FALHAS.lote[1] && J.c.t < -165) return 252;
    if (k === 2) for (const q of FALHAS) if (q[2] === l && s > q[0] && s < q[1]) return 9999;
    const p = TR[k + 1]; if (p && p.lim < tr.lim && s > tr.s1 - 380) return lerp(tr.lim, p.lim, clamp((s - tr.s1 + 380) / 272, 0, 1)); return tr.lim;
  }

  /* =======================================================
     3. O CARRO
     ======================================================= */
  const solta = o => { const L = J.pt; if (L.length > 220) L.shift(); L.push(Object.assign({ z: 2, vx: 0, vy: 0, vz: 0, g: 0, t: 0, vida: 30, tam: 4, cres: 0, k: 'disco', a: 0.7, c: '#ffffff', arr: 0.97 }, o)); };
  const rd = U.rng(77), rnd = () => FX.rnd(), rr = (a, b) => a + rnd() * (b - a);
  // ponto do mundo em volta do carro: f = para a frente, d = para a direita
  const ponto = (c, f, d) => [c.x + sen(c.ang) * f + cos(c.ang) * d, c.y - cos(c.ang) * f + sen(c.ang) * d];
  function carro0(s, t) { const c = { vx: 0, vy: 0, vs: 0, vt: 0, vf: 0, st: 0, z: 0, vz: 0, ar: false, dr: 0, drT: 0, drF: 0, dv: 0, nit: 0, mini: 0, inv: 0, qx: 0, qv: 0, gira: 0, fora: false, agua: 0, freio: false, seguro: s, sub: false, contra: 0, rasp: 0 }; poeEm(c, s, t); c.ang = c.dir; return c; }
  function poeEm(c, s, t) { const p = per.em(s, t); c.x = p[0]; c.y = p[1]; c.dir = p[2]; c.s = s; c.t = t; c.seg = per.seg(s).i; }
  function daRua(c, vs, vt) { const si = sen(c.dir), co = cos(c.dir); c.vx = si * vs + co * vt; c.vy = -co * vs + si * vt; c.vs = vs; c.vt = vt; }
  // e = { x: -1..1, a, b, n (nitro) }
  function dirige(c, e) {
    const tr = TR[J.tr], mol = J.mol, chao0 = !c.ar;
    let si = sen(c.ang), co = cos(c.ang), vf = c.vx * si - c.vy * co, vl = c.vx * co + c.vy * si; const av = abs(vf);
    c.st += (e.x - c.st) * (e.x ? 0.17 : 0.25);
    // nitro: um café inteiro de uma vez
    if (e.n && J.cafe > 0 && c.nit < 20) { J.cafe--; c.nit = 92; c.qv += 1.6; sfx('gulp'); sfx('nitro'); FX.shake(2, 12); J.nitros++; J.papel.forEach(p => { p.t = max(p.t, p.vida - 16); }); }
    if (c.nit > 0) c.nit--; if (c.mini > 0) c.mini--; if (c.inv > 0) c.inv--;
    if (e.b && c.nit > 0 && c.nit < 84) c.nit = 0; const nit = c.nit > 0, vm = (nit ? VN : c.mini > 0 ? 7.9 : VM) * (c.fora && !nit ? 0.62 : 1) * (c.agua && !nit ? 0.8 : 1);
    if (chao0) {
      if (e.a || nit) vf += vf < vm ? (nit ? 0.34 : c.mini > 0 ? 0.24 : 0.125) * (1 - max(0, vf) / vm) + 0.012 : (vm - vf) * (nit ? 0.02 : 0.045);
      else vf -= Math.sign(vf) * min(av, 0.02 + av * 0.006);
      c.freio = e.b && vf > 0.2; if (e.b && c.dr && c.drT > 16) vf = max(0, vf - 0.085); if (e.b && !c.dr) { if (vf > 0.2) vf = max(0, vf - 0.15 * (1 - mol * 0.4)); else if (!e.a) vf = max(-2.2, vf - 0.07); }
      // derrapagem: vira + toque no freio. Segurar para o lado aperta a curva; soltar dá um turbinho
      if (!c.dr && e.b && abs(e.x) > 0.5 && vf > 3.2) { c.dr = Math.sign(e.x); c.drT = c.drF = 0; c.qv += 1.7; sfx('brake', { vol: 0.5 }); }
    } else c.freio = false;
    if (c.dr) { c.drT++; c.drF = e.x ? (e.x * c.dr < 0 ? c.drF + 0.6 : max(0, c.drF - 1)) : c.drF + 1; if (c.drT === 40 || c.drT === 85) sfx('charge', { vol: 0.5, rate: c.drT > 50 ? 1.4 : 1 }); if (c.drF > 13 || vf < 2 || !(e.a || nit)) { if (c.drT >= 40 && vf > 2) { c.mini = c.drT >= 85 ? 48 : 28; sfx('nitro', { vol: 0.6, rate: 1.3 }); J.drifts++; if (c.drT >= 85) FX.text(W / 2, 120, 'DERRAPAGEM ARTÍSTICA!', '#ffe49a'), G.score(200); } c.dr = 0; } }
    c.dv += (c.dr * 0.36 - c.dv) * 0.14;
    c.vx = si * vf + co * vl; c.vy = -co * vf + si * vl;
    // giro do volante
    const cur = per.S[c.seg].r ? 1 / per.S[c.seg].r : 0, k = av < 1.2 ? av / 1.2 : 1; let w = c.dr ? c.dr * (0.0135 + 0.0125 * e.x * c.dr) : c.st * lerp(0.032, 0.0187, clamp((av - 1.4) / 5, 0, 1)) * k * (vf < -0.1 ? -1 : 1);
    if (c.ar) w *= 0.45; w += cur * c.vs * by(0.55, 0.36, 0.16) * (c.dr ? 0.4 : 1); const erro = U.angDiff(c.ang, c.dir); if (!e.x && !c.dr && vf > 0.8) w += clamp(erro, -0.35, 0.35) * by(0.055, 0.035, 0.018);
    // na contramão: avisa e ajuda a voltar
    c.contra = abs(erro) > 1.9 ? c.contra + 1 : 0; if (c.contra > 40) w += clamp(erro, -1, 1) * 0.03;
    c.ang += w; si = sen(c.ang); co = cos(c.ang); vf = c.vx * si - c.vy * co; vl = c.vx * co + c.vy * si;
    const ad = c.ar ? 0.004 : c.agua ? 0.035 : c.dr ? 0.05 : lerp(0.17, 0.062, mol), per0 = abs(vl) * ad; vl *= 1 - ad; vf += per0 * 0.3 * Math.sign(vf); c.vf = vf;
    c.vx = si * vf + co * vl; c.vy = -co * vf + si * vl; c.x += c.vx; c.y += c.vy;
    const s0 = c.s, t0 = c.t, q = per.achar(c.x, c.y, c.seg); c.s = q[0]; c.t = q[1]; c.seg = q[2]; const g = per.S[c.seg]; c.dir = g.r ? g.a + (c.s - g.s0) / g.r : g.a; const sd = sen(c.dir), cd = cos(c.dir); c.vs = c.vx * sd - c.vy * cd; c.vt = c.vx * cd + c.vy * sd;
    if (c.s < J.smin) { poeEm(c, J.smin, c.t); daRua(c, max(0, c.vs), c.vt); }
    // paredes, defensas e muretas
    const l = c.t < 0 ? -1 : 1, lim = limite(c.s, l);
    if (abs(c.t) > lim && !(c.ar && c.z < -4)) {
      if (l < 0 && J.tr === 0 && t0 < -150 && c.s > FALHAS.lote[2] - 40 && c.s < FALHAS.lote[1] + 40) { const v = Math.hypot(c.vx, c.vy); poeEm(c, clamp(s0, FALHAS.lote[2] + 1, FALHAS.lote[1] - 1), t0 + 0.7 + min(1.4, v * 0.35)); c.vx *= 0.9; c.vy *= 0.9; c.ang += U.angDiff(c.ang, c.dir + 1.35) * 0.09; if (v > 3.4) pancada(v, 0, 'muro'); }
      else if (abs(c.t) > lim + 34) { poeEm(c, s0, t0 * l > lim ? lim * l : t0); const v = c.vs; daRua(c, -v * 0.3, c.vt * 0.3); if (abs(v) > 2.6) pancada(abs(v), 0, 'parede'); }
      else { const f = c.vt * l; poeEm(c, c.s, lim * l); if (f > 0) { daRua(c, c.vs * (f > 2 ? 0.72 : 0.982), -c.vt * 0.28); if (f > by(4, 3.3, 2.7)) pancada(f, l, 'parede'); else if (c.rasp-- <= 0 && c.vs > 1.5) { c.rasp = 9; sfx('metal', { vol: 0.35, rate: 1.2 }); } if (c.vs > 1.5) for (let i = 0; i < 2; i++) { const p = ponto(c, rr(-20, 24), 18 * l); solta({ x: p[0], y: p[1], z: rr(4, 12), vx: c.vx * 0.6 + rr(-0.5, 0.5), vy: c.vy * 0.6 + rr(-0.5, 0.5), vz: rr(0.4, 1.6), g: 0.1, k: 'faisca', c: '#ffe080', vida: 16 }); } /* aponta um tico para dentro: quem solta o volante descola da parede */ if (!c.dr) c.ang += U.angDiff(c.ang, c.dir - l * 0.12) * 0.1; } }
    }
    // calçada: um quique ao subir e ao descer
    const fora = J.tr !== 2 && abs(c.t) > tr.meia + 4; if (fora !== c.fora) { c.fora = fora; if (av > 1.4 && !c.ar) { c.qv += fora ? 2.4 : 1.6; sfx('bump', { vol: 0.4 }); } }
    // altura: rampa, buraco do viaduto, pulos
    const h = piso(c.s, c.t);
    if (!c.ar) { if (h === null) { c.ar = true; c.vz = c.sub ? max(0.4, c.vs * 0.3) : 0; if (c.sub) { sfx('jump'); sfx('whoosh'); J.salto = 1; c.dr = 0; } } else { c.sub = h > 0; c.z = h; if (h === 0 && !fora && abs(c.t) < tr.lim && !(c.s > RP.a - 460 && c.s < RP.c)) c.seguro = c.s; } }
    else { c.vz -= GRAV; c.z += c.vz; if (h !== null && c.z <= h && c.z > h - 14) { const f = -c.vz; c.z = h; c.vz = 0; c.ar = false; c.sub = h > 0; c.qv -= min(4.5, f * 1.9); if (f > 0.5) { sfx(f > 1.4 ? 'land' : 'bump', { vol: clamp(f / 2, 0.3, 1) }); poeira(c, f * 5 | 0); } if (f > 1.5) { FX.shake(min(6, f * 2.4), 14); FX.hitstop(2); if (J.salto) { J.salto = 0; G.score(500); FX.text(W / 2, 96, 'POUSOU! (MAIS OU MENOS)', '#ffe49a'); J.voou = 1; } } } else if (c.z < -46) { cai(); return; } }
    // suspensão
    c.qv += -c.qx * 0.17 - c.qv * 0.2 + (c.ar ? 0 : (rnd() - 0.5) * av * (tr.chao + (fora ? 0.1 : 0)) * 1.6); c.qx = clamp(c.qx + c.qv, -7, 9); c.gira += vf * 0.09;
    // rastro
    if (!c.ar && ((c.dr && av > 2) || (c.freio && vf > 2.4) || (abs(vl) > 1.5 && mol < 0.5))) { if (J.t % 2 === 0) for (const d of [-15, 15]) { const p = ponto(c, -20, d); J.marca.push([p[0], p[1], d, J.t]); if (rnd() < 0.7) solta({ x: p[0], y: p[1], z: 3, vx: rr(-0.4, 0.4), vy: rr(-0.4, 0.4), vz: rr(0.1, 0.5), tam: rr(4, 7), cres: 0.35, c: mol > 0.4 ? '#c8dcf0' : '#ece6e0', a: 0.55, vida: 26 }); } if (c.dr && c.drT > 40) for (const d of [-15, 15]) { const p = ponto(c, -22, d); solta({ x: p[0], y: p[1], z: 2, vx: c.vx * 0.7 + rr(-1, 1), vy: c.vy * 0.7 + rr(-1, 1), vz: rr(0.6, 1.6), g: 0.1, k: 'faisca', c: c.drT > 85 ? '#ff8030' : '#60c0ff', vida: 14 }); } } else if (J.marca.length && J.marca[J.marca.length - 1]) J.marca.push(null);
    while (J.marca.length > 150) J.marca.shift();
    if (mol > 0.4 && !c.ar && av > 2 && J.t % 2 === 0) for (const d of [-16, 16]) { const p = ponto(c, -26, d); solta({ x: p[0], y: p[1], z: 2, vx: c.vx * 0.5 + rr(-0.6, 0.6), vy: c.vy * 0.5 + rr(-0.6, 0.6), vz: rr(0.5, 1.4), g: 0.07, k: 'gota', c: '#d8ecff', vida: 18 }); }
    // escapamento: fumacinha, e fogo no nitro
    if (nit || c.mini > 0) { const p = ponto(c, -35, 9.5); for (let i = 0; i < 2; i++) solta({ x: p[0], y: p[1], z: 5, vx: c.vx * 0.72 + rr(-0.4, 0.4), vy: c.vy * 0.72 + rr(-0.4, 0.4), vz: rr(-0.1, 0.4), tam: rr(1.6, 3.4), cres: 0.12, cs: nit ? ['#ffb040', '#ff7a28', '#a83a3a', '#5a4450'] : ['#a0e0ff', '#5a90f0', '#40508a'], a: 0.8, vida: 15 }); } else if (J.t % (e.a ? 9 : 16) === 0) { const p = ponto(c, -35, 9.5); solta({ x: p[0], y: p[1], z: 5, vx: c.vx * 0.4, vy: c.vy * 0.4, vz: 0.22, tam: rr(2.5, 4), cres: 0.16, c: G.hp <= 1 ? '#5a5468' : '#c4c0cc', a: 0.45, vida: 30 }); }
    if (G.hp <= 2 && G.hp > 0 && J.t % (G.hp <= 1 ? 6 : 14) === 0) { const p = ponto(c, 24, rr(-6, 6)); solta({ x: p[0], y: p[1], z: 24, vx: c.vx * 0.8, vy: c.vy * 0.8, vz: 0.5, tam: 4, cres: 0.2, c: '#6a6478', a: 0.5, vida: 34 }); }
  }
  const poeira = (c, n) => { for (let i = 0; i < 6 + n; i++) { const p = ponto(c, rr(-24, 24), rr(-20, 20)); solta({ x: p[0], y: p[1], z: 1, vx: c.vx * 0.5 + rr(-1, 1), vy: c.vy * 0.5 + rr(-1, 1), vz: rr(0.1, 0.7), tam: rr(3, 6), cres: 0.25, c: J.mol > 0.4 ? '#c8dcf0' : '#e8dcc8', a: 0.6, vida: 24 }); } };
  const estilhaco = (x, y, z, n, cs, vx = 0, vy = 0) => { for (let i = 0; i < n; i++) solta({ x, y, z: z + rr(-4, 6), vx: vx + rr(-1.6, 1.6), vy: vy + rr(-1.6, 1.6), vz: rr(0.6, 2.6), g: 0.1, k: 'caco', c: cs[(rnd() * cs.length) | 0], tam: rr(1.5, 3.4), vida: rr(24, 44) }); };
  // batida forte: f = força, l = lado em que bateu
  function pancada(f, l, como) {
    const c = J.c, p = ponto(c, l ? 0 : 30, 18 * l); estilhaco(p[0], p[1], 12, 9, ['#ffe080', '#ffffff', '#c0c8d8', '#ff9040'], c.vx * 0.5, c.vy * 0.5); FX.hitstop(clamp(f * 1.4, 3, 8) | 0); sfx('crash', { vol: clamp(f / 5, 0.5, 1) }); c.dr = 0; c.qv += 2.6; c.nit = min(c.nit, 10); fere(1, como);
  }
  function fere(n, como) {
    const c = J.c; if (c.inv > 0 || J.est !== 'corre' || J.venceu) return; c.inv = 100; J.como = como;
    UI.radios.length = min(UI.radios.length, 1); const morreu = G.damage(n); const gr = ['AI, MEU PARA-CHOQUE!', 'ERA SÓ TINTA!', 'ISSO JÁ ESTAVA ASSIM!', 'FAROFA, SEGURA!', 'O SEGURO VENCEU ONTEM!']; FX.text(W / 2, 108, gr[(J.dito++) % gr.length], '#ffffff'); if (morreu) quebra();
  }
  function quebra() { J.est = 'morre'; J.n = 0; J.c.nit = J.c.mini = 0; sfx('explode'); cala(); UI.banner('QUEBROU!', { kind: 'slam', sub: 'O POSSANTE PEDIU CINCO MINUTINHOS', t: 110, y: 74 }); }
  function cai() { J.est = 'queda'; J.n = 0; J.salto = 0; sfx('whine'); cala(); J.c.nit = J.c.mini = 0; J.c.dr = 0; }
  function buzina() {
    if (G.stress >= 100) { buzinaco(); return; } if (J.buz > 0) return; J.buz = 34; sfx('horn'); const c = J.c; FX.text(W / 2 + rr(-20, 20), 124, ['BI-BI!', 'FON-FON!', 'BIIII!'][(J.dito++) % 3], '#ffe49a');
    for (const o of J.tra) { const ds = o.s - c.s; if (o.cruz || o.voo || ds < 0 || ds > 330) continue; if (abs(o.t - c.t) < 46) { const l = o.t >= c.t ? 1 : -1, vias = TR[J.tr], m = vias.meia - 24; o.tt = clamp(o.t + l * 44, -m, m); if (vias.vias.some(v => v[1] < 0)) o.tt = o.dir > 0 ? clamp(c.t < 30 ? 66 : 14, 10, m) : clamp(o.t - 20, -m, -20); o.susto = 60; o.v0 += 0.5; if (o.fala === undefined && rnd() < 0.5) balao(o, ['CALMA!', 'PASSA, UÉ!', 'TÔ INDO!', 'QUE ISSO?'][(rnd() * 4) | 0], 70); } }
    for (const a of J.at) if (a.buzina && a.s > c.s - 40 && a.s < c.s + 420) a.buzina();
  }
  // estresse cheio: onda que joga todo mundo para o lado
  function buzinaco() {
    const c = J.c; for (const r of UI.radios) { r.t = r.n = 0; J.falas.push(r); } UI.radios.length = 0; G.stress = 0; J.onda = 1; sfx('scream'); sfx('horn', { rate: 0.6 }); FX.shake(8, 44); FX.flash('#fff4d8', 14, 0.45); FX.hitstop(6); UI.banner('BUZINAÇO!', { kind: 'slam', t: 60, y: 70, h: 32, fill: ['#ffffff', '#ffe070', '#ff8130', '#e23040'], sfx: null });
    for (const o of J.tra) if (!o.voo && o.s > c.s - 120 && o.s < c.s + 900) voa(o, o.t >= c.t ? 1 : -1, 1.2); for (const o of J.obs) if (!o.q && abs(o.s - c.s) < 700) { o.q = 1; estoura(o); } for (const a of J.at) if (a.buzina && abs(a.s - c.s) < 900) a.buzina(true);
    if (J.lim && !J.lim.fora && abs(J.lim.s - c.s) < 700) acertaLimo(1, 'buz');
  }

  /* =======================================================
     4. TRÁFEGO
     o = { tipo, cor, s, t, v (módulo), dir, tt (lado que quer), v0 }
     cruz: atravessa a rua (anda em t) · voo: foi arremessado
     ======================================================= */
  const balao = (o, txt, t = 80, espera = 0) => { o.fala = txt; o.falaT = t; o.falaE = espera; };
  function carroNovo(o) { const T = F.TIPOS[o.tipo], cs = { hatch: ['verm', 'azul', 'pra', 'verd'], seda: ['verm', 'bran', 'pret', 'roxo'], perua: ['verm', 'azul', 'lara'], moto: ['verm', 'lara'] }[o.tipo]; const c = Object.assign({ L: T.L, W: T.W, H: T.H, cor: T.cor || (cs ? cs[(J.rng() * cs.length) | 0] : 'verm'), z: 0, vz: 0, tt: o.t, v0: o.v, dir: 1, n: 0, fre: 0, q: 0, voo: 0, rot: 0, susto: 0, mole: 0, preso: 0, fura: 0, k: trechoDe(o.s) }, o); J.tra.push(c); return c; }
  function povoa(livre) {
    const c = J.c, tr = TR[J.tr], comuns = J.tra.filter(q => q.comum && q.s > c.s - 60); if (comuns.length >= Math.round(tr.dens * by(0.7, 1, 1.25))) return;
    const s = livre || c.s + 1430 + J.rng() * 200, k = trechoDe(s), T = TR[k]; if (s > per.len - 200 || (k === 5 && s > CHEGADA - 200) || s > T.s1 - 130 || s < T.s0 + 130 || (s > RP.a - 1500 && s < RP.c + 200)) return; for (const a of J.at) if (a.limpa && abs(a.s - s) < a.limpa) return;
    const v = J.rng.pick(T.vias), t = v[0]; let tipo = v[4] || J.rng.pick(T.tipos); if (tipo === 'bonde' && comuns.some(q => q.tipo === 'bonde')) tipo = 'hatch';
    const perto = J.tra.filter(q => !q.voo && abs(q.s - s) < 330); if (perto.some(q => abs(q.t - t) < 40 && abs(q.s - s) < 230)) return; const mesmo = T.vias.filter(q => q[1] === v[1]).length; if (mesmo > 1 && new Set(perto.map(q => Math.round(q.tt / 30))).size >= mesmo - 1) return; if (mesmo === 1 && perto.some(q => q.dir !== v[1] && abs(q.s - s) < 120)) return;
    carroNovo({ tipo, s, t: tipo === 'bonde' ? 26 * v[1] : t, dir: v[1], v: v[2] + J.rng() * (v[3] - v[2]), comum: true });
  }
  function voa(o, l, f = 1) { o.voo = 1; o.vz = 1.9 * f + rnd() * 0.7; o.vt = l * (2.6 + rnd() * 1.4) * f; o.v = max(2, abs(J.c.vs) * 0.7) * (o.dir > 0 ? 1 : 0.4); o.dir = 1; o.vr = l * (0.05 + rnd() * 0.07); o.z = max(1, o.z); G.stats.kills++; G.score(150); sfx('spring', { vol: 0.6 }); balao(o, ['UAAAU!', 'EU SÓ VIM VER!', 'DE NOVO NÃO!', 'TCHAU, GENTE!'][(rnd() * 4) | 0], 90); }
  function andaTrafego() {
    const c = J.c;
    for (const o of J.tra) {
      o.n++; if (o.falaE > 0) o.falaE--; else if (o.falaT > 0 && --o.falaT === 0) o.fala = undefined; if (o.susto > 0) o.susto--;
      if (o.voo) { o.voo++; o.vz -= 0.085; o.z += o.vz; o.s += o.v; o.t += o.vt; o.rot += o.vr; if (o.z < 0) { o.z = 0; if (o.vz < -0.7) { o.vz *= -0.42; o.vt *= 0.55; o.v *= 0.6; o.vr *= 0.5; sfx('bump', { vol: 0.4 }); const p = per.em(o.s, o.t); for (let i = 0; i < 5; i++) solta({ x: p[0], y: p[1], z: 2, vx: rr(-1, 1), vy: rr(-1, 1), vz: rr(0.2, 0.8), tam: 5, cres: 0.2, c: '#e8dcc8', a: 0.5 }); } else { o.vz = 0; o.vt *= 0.8; o.v *= 0.9; o.vr = 0; o.rot *= 0.8; } } const m = J.tr === 2 ? 1e4 : TR[J.tr].calc + 10; if (abs(o.t) > m && !(J.tr === 2)) { o.t = m * Math.sign(o.t); o.vt *= -0.3; } if (o.voo > 260) o.fim = true; continue; }
      if (o.cruz) { o.v += clamp(o.v0 - o.v, -0.1, 0.06); if (abs(c.s - o.s) < 50 && c.vs < 2 && (c.t - o.t) * o.cruz > 0 && (c.t - o.t) * o.cruz < 90) o.v = max(0, o.v - 0.25); o.t += o.cruz * o.v; o.q += o.v * 0.1; if (abs(o.t) > 640) o.fim = true; bate(o); continue; }
      if (o.tipo === 'onibus' && o.dir > 0 && o.k === 1) for (const p of M.pontos) if (abs(p - 40 - o.s) < 4 && o.ponto !== p) { o.ponto = p; o.para = 130; if (abs(o.s - c.s) < 600) { sfx('brake', { vol: 0.3 }); balao(o, ['CABE MAIS UM!', 'UM PASSINHO PRO FUNDO!', 'SÓ TROCADO!'][(rnd() * 3) | 0], 110); } } let alvo = o.v0, fre = false; const moto = o.tipo === 'moto';
      if (o.para > 0) { o.para--; alvo = 0; }
      // quem está na frente: outro carro, o Possante ou o sinal
      if (!moto) for (const q of J.tra) { if (q === o || q.cruz || q.voo || abs(q.t - o.t) > 28) continue; const d = (q.s - o.s) * o.dir - q.L - o.L; if (d > -30 && d < 60 + o.v * 14) alvo = min(alvo, max(0, q.v * q.dir * o.dir - (d < 24 ? 0.5 : 0))); }
      if (o.fura > 0) o.fura--; else if (abs(c.t - o.t) < 34 && c.z < 20) { const d = (c.s - o.s) * o.dir - 30 - o.L; if (d > -24 && d < 50 + o.v * 12) { alvo = min(alvo, max(0, c.vs * o.dir - (d < 20 ? 0.6 : 0))); if (o.v < 0.3 && ++o.preso > 70) { o.preso = 0; o.fura = 150; const m = TR[J.tr].meia - 20, l = o.t >= c.t ? 1 : -1; o.tt = abs(o.t + l * 44) < m ? o.t + l * 44 : o.t - l * 60; } if (o.n % 90 === 0 && d < 60) { sfx('horn', { vol: 0.3, rate: 1.2 }); balao(o, ['ANDA!', 'BI BI!', 'ACORDA!'][(rnd() * 3) | 0], 60); } } }
      if (o.dir > 0) for (const q of J.at) if (q.fecha && (q.est === 'vermelho' || q.est === 'amarelo')) { const d = q.s - 58 - o.s - o.L; if (d > -14 && d < 130) alvo = min(alvo, max(0, d * 0.035)); }
      fre = o.v > alvo + 0.12; o.fre = fre ? 8 : max(0, o.fre - 1); o.v += clamp(alvo - o.v, -0.11, 0.035); o.s += o.v * o.dir; o.q += o.v * 0.1;
      if (moto) { o.t += clamp(o.tt - o.t, -1.3, 1.3); const ds = c.s - o.s; if (ds > 10 && ds < 200 && abs(o.tt - c.t) < 36) { const l = o.tt >= c.t ? 1 : -1; o.tt = clamp(c.t + l * 44, -118, 118); } if (ds < -60 && o.n % 50 === 0) { o.tt = J.rng.pick([-66, 0, 66]); if (J.rng() < 0.5) sfx('horn', { vol: 0.25, rate: 1.7 }); } }
      else {
        // o meio da rampa é do Possante: quem vai no centro passa para uma faixa livre do lado antes do salto
        if (o.dir > 0 && abs(o.tt) < 50 && o.s > RP.a - 900 && o.s < RP.c + 100) { const vaga = l => !J.tra.some(q => q !== o && !q.voo && abs(q.s - o.s) < 100 && abs(q.t - l * 66) < 34) && !(abs(c.s - o.s) < 110 && abs(c.t - l * 66) < 44), l = c.t > 0 ? -1 : 1; if (vaga(l)) o.tt = l * 66; else if (vaga(-l)) o.tt = -l * 66; }
        const dl = clamp(o.tt - o.t, -1, 1) * min(1, o.v / 2 + 0.25); o.vt = dl; o.t += dl; }
      // fim do trecho: escolhe a faixa nova; quem vem de frente vira na esquina
      const k = trechoDe(o.s); if (k !== o.k) { if (o.dir < 0) { o.cruz = -1; o.v0 = 3; o.virou = true; continue; } o.k = k; let b = null; for (const v of TR[k].vias) if (v[1] > 0 && (b === null || abs(v[0] - o.t) < abs(b - o.t))) b = v[0]; o.tt = b; if (o.tipo === 'bonde') o.fim = o.s < c.s - 100; }
      if (o.upd) o.upd(o); bate(o);
      // passou raspando sem encostar
      const ds = o.s - c.s, lat = abs(o.t - c.t) - o.W - 17; if (o.ds0 !== undefined && o.ds0 > 0 && ds <= 0 && lat > 0 && lat < 11 && c.vs - o.v * o.dir > 2.1 && c.z < 10 && c.inv <= 0) { G.score(100); J.finas++; G.addStress(3); FX.text(W / 2 + (o.t > c.t ? 70 : -70), 150, J.finas % 5 === 0 ? 'FINA x' + J.finas + '!' : 'TIROU FINA!', '#90f0a8'); sfx('whoosh', { vol: 0.5 }); } o.ds0 = ds;
      if (o.s < c.s - 430 || o.s > c.s + 1900) o.fim = true;
    }
    J.tra = J.tra.filter(o => !o.fim);
  }
  function bate(o) {
    const c = J.c, ds = o.s - c.s, dt = o.t - c.t, Lo = o.cruz ? o.W : o.L, Wo = o.cruz ? o.L : o.W, Ls = Lo + 29, Ws = Wo + 16.5; if (abs(ds) >= Ls || abs(dt) >= Ws || c.z > o.H - 12 || o.z > 26 || J.est !== 'corre') return;
    const pl = Ws - abs(dt), ps = Ls - abs(ds), l = dt >= 0 ? 1 : -1, vo = o.cruz ? 0 : o.v * o.dir, dv = c.vs - vo;
    if (c.nit > 8 || c.inv > 60) { if (o.boa) { o.tt = clamp(o.t + l * 30, -TR[J.tr].meia, TR[J.tr].meia); o.v0 += 0.4; if (c.nit > 8 && dv > 1) daRua(c, max(vo, c.vs * 0.9), c.vt); } else voa(o, l); if (c.nit > 8) { FX.hitstop(3); FX.shake(4, 12); FX.text(W / 2, 118, 'STRIKE!', '#ffe49a'); } return; }
    if (pl < ps * 0.62 || abs(ds) < Lo * 0.5) { // raspão de lado
      const f = abs(c.vt - (o.cruz ? o.cruz * o.v : (o.vt || 0))); poeEm(c, c.s, clamp(c.t - l * pl * 0.8, -400, 400)); daRua(c, c.vs * 0.985, -l * max(0.7, f * 0.45)); if (!o.cruz) { o.tt = clamp(o.tt + l * 14, -TR[J.tr].meia + 18, TR[J.tr].meia - 18); o.t += l * 1.5; } if (J.toque-- <= 0) { J.toque = 14; sfx('bump'); c.qv += 1; const p = ponto(c, 4, 18 * l); estilhaco(p[0], p[1], 10, 4, ['#ffe080', '#ffffff'], c.vx * 0.6, c.vy * 0.6); G.addStress(4); if (!o.fala) balao(o, ['EI!', 'OLHA A PINTURA!', 'BRAÇO CURTO!'][(rnd() * 3) | 0], 60); }
      if (f > 3 || o.cruz) { if (o.cruz) { daRua(c, c.vs * 0.5, o.cruz * 2.6); } pancada(3, l, 'lateral'); }
    } else { // frente ou traseira
      const frente = ds > 0, v = abs(dv); poeEm(c, o.s - (frente ? 1 : -1) * (Ls + 0.5), c.t);
      if (v > 2.3 && (frente ? dv > 0 : dv < 0)) { if (o.cruz) { daRua(c, -0.8, 0); o.v = 0.4; } else if (o.dir < 0) { daRua(c, -1.4, -l * 1.6); o.v = 0; o.para = 80; o.tt = clamp(o.t + l * 16, -TR[J.tr].meia + 18, TR[J.tr].meia - 18); } else { daRua(c, vo * 0.55, -l * 1.2); o.v += v * 0.4; o.vz = 0; o.mole = 14; } balao(o, ['MEU CARRO!', 'EU VI TUDO!', 'NOVINHO! ERA NOVINHO!', 'CADÊ O RECIBO?'][(rnd() * 4) | 0], 90, 42); pancada(v, 0, 'carro'); }
      else if (frente) { daRua(c, min(c.vs, max(0, vo) - 0.15), c.vt); if (J.toque-- <= 0) { J.toque = 16; sfx('bump', { vol: 0.6 }); c.qv += 0.8; o.v += 0.3; } } else { o.v = max(0, min(o.v, c.vs - 0.1)); }
    }
  }

  /* =======================================================
     5. GENTE, BICHOS, SINAL E RADAR
     cada ator: { s, upd(), pinta(), buzina(), solidos() }
     ======================================================= */
  const bicho = (s, t, z, b, e, o) => { const p = per.em(s, t); return spr(b, p[0], p[1], z, e, o); };
  function multa(motivo) { sfx('radar'); FX.flash('#ffffff', 9, 0.5); J.foto = 150; J.fotoM = motivo; G.run.score = max(0, G.run.score - 300); J.multas++; FX.text(W / 2, 104, '-300 PONTOS', '#ff8a70'); if (J.multas === 1) fala('kinhu', 'Eu pisquei! Dá pra tirar *outra*?', { id: 'f2foto', y: 28, emo: 'susto' }); }
  function radar(s) {
    const a = { s, on: false, luz: 0, upd() { const c = J.c; if (a.luz > 0) a.luz--; if (!a.on && c.s >= s) { a.on = true; a.kmh = Math.round(max(0, c.vs) * KMH); if (a.kmh > 62) { a.luz = 20; multa('RADAR: ' + a.kmh + ' KM/H'); } else { G.score(500); sfx('tada'); FX.text(W / 2, 104, '+500 MOTORISTA EXEMPLAR', '#90f0a8'); } } },
      pinta() { const m = TR[trechoDe(s)].meia + 16; for (const l of [-1, 1]) { const p = bicho(s, m * l, 0, art('radar'), F.EO); if (p && a.luz > 0) bota(p.d - 1, () => KA.gfx.disc(p.x, p.y - 66 * p.s, 26 * p.s * (a.luz / 20), '#ffffff', { blend: 'add', alpha: 0.7 })); if (p && l > 0 && !a.on && p.d < 900) { const v = Math.round(max(0, J.c.vs) * KMH); bota(p.d - 1, g => { const x = p.x, y = p.y - 92 * p.s, w = 34; g.rect(x - w / 2, y - 9, w, 13, '#20141c'); g.text(String(v), x, y - 6, v > 62 ? '#ff5a40' : '#50f090', { align: 'center', shadow: null }); }); } } } };
    return a;
  }
  // sinal de trânsito (avenida) ou fiscal da obra (centro): fecha quando você chega e passa gente atravessando
  function sinal(s, k) {
    const obra = k === 4, tr = TR[k], VERM = by(120, 165, 200), a = { s, fecha: true, limpa: 200, est: 'verde', lig: false, n: 0, ped: [], furou: false,
      upd() {
        const c = J.c, d = s - c.s; a.n++;
        if (!a.lig) { if (d < 760 && d > 0) { a.lig = true; a.est = 'amarelo'; a.n = 0; } return; }
        if (a.est === 'amarelo' && a.n > 60) { a.est = 'vermelho'; a.n = 0; if (abs(d) < 500) sfx(obra ? 'warning' : 'bell', { vol: 0.5 }); if (!obra) for (let i = 0; i < 3; i++) a.ped.push({ t: (i & 1 ? 1 : -1) * (150 + i * 22), o: 1 + i, v: (i & 1 ? -1 : 1) * (0.75 + i * 0.12), ds: i === 1 ? 76 : -76, z: 0, vz: 0 }); }
        else if (a.est === 'vermelho' && a.n > VERM) { a.est = 'livre'; a.n = 0; sfx('go', { vol: 0.4 }); }
        const cruza = (a.est === 'amarelo' && a.n > 14) || (a.est === 'vermelho' && a.n < VERM - 70); if (cruza && a.n % (obra ? 62 : 46) === 15) { a.lado = -(a.lado || 1); carroNovo({ tipo: obra ? J.rng.pick(['perua', 'hatch']) : J.rng.pick(['hatch', 'perua', 'hatch']), s: s + a.lado * -24, t: -a.lado * (tr.calc + 300), cruz: a.lado, v: 5, dir: 1 }); }
        if (!a.furou && c.s > s - 60 && c.s < s + 20) { a.furou = true; if (a.est === 'vermelho') multa(obra ? 'FUROU O PARE' : 'SINAL VERMELHO'); else if (a.est === 'livre' && J.parou) { G.score(500); FX.text(W / 2, 104, '+500 PACIÊNCIA DE MONGE', '#90f0a8'); } } if (d > 0 && d < 200 && c.vs < 0.8) J.parou = 1; else if (d < -60) J.parou = 0;
        for (const p of a.ped) { const dx = c.s - (s + p.ds), dy = c.t - p.t; if (!p.z && abs(dx) < 60 && abs(dy) < 34 && abs(c.vs) > 1) { p.vz = 1.7; p.z = 0.1; p.v = (dy > 0 ? -1 : 1) * 2.2; sfx('jump', { vol: 0.5 }); FX.text(W / 2, 130, 'OPA!', '#ffffff'); } if (p.z > 0) { p.z += p.vz; p.vz -= 0.08; if (p.z <= 0) p.z = 0; } p.t += p.v; } a.ped = a.ped.filter(p => abs(p.t) < tr.calc + 40);
      },
      pinta(tk) {
        if (obra) { for (const l of [1]) bicho(s - 66, 66 * l, 0, F.fiscal(a.est === 'vermelho' || a.est === 'amarelo' ? 1 : 0), 1.5); } else { const b = art('sinal')[a.est === 'amarelo' ? 1 : a.est === 'vermelho' ? 2 : 0]; const cor = a.est === 'amarelo' ? '#ffb020' : a.est === 'vermelho' ? '#ff3038' : '#20ff80', zl = a.est === 'vermelho' ? 10 : a.est === 'amarelo' ? 0 : -10; for (const l of [1, -1]) { const p = bicho(s + 92, (tr.meia + 10) * l, 0, b, F.EO, l < 0 ? FLIP : undefined); if (p && p.d < 1150) bota(p.d - 0.5, g => { for (const [dx, dz] of [[-70, 78], [5, 58]]) { const x = p.x + dx * l * p.s, y = p.y - (dz + zl) * p.s, r = max(2.5, 11 * p.s); g.disc(x, y, r * 1.5, cor, { blend: 'add', alpha: 0.28 }); g.disc(x, y, r * 0.8, cor, { blend: 'add', alpha: 0.4 }); if (p.d > 420) g.rect(x - 1, y - 1, 3, 3, cor); } }); } }
        for (const p of a.ped) bicho(s + p.ds, p.t, p.z, F.anda(p.o, tk >> 3), 1.3, { flip: p.v < 0 });
      } };
    return a;
  }
  // cachorro atravessando: ninguém se machuca, ele pula por cima
  function cachorro(s) {
    const a = { s, t: -150, z: 0, vz: 0, v: 0, n: 0, pressa: 1, upd() { const c = J.c, d = s - c.s; a.n++; if (!a.v && d < 520 && d > 0) { a.v = 1.5; sfx('bark'); } if (a.v && a.t < 128) a.t += a.v * a.pressa; if (a.z > 0 || a.vz) { a.vz -= 0.09; a.z = max(0, a.z + a.vz); if (a.z === 0) a.vz = 0; } if (a.v && !a.z && abs(d) < 62 && abs(c.t - a.t) < 34 && c.vs > 1) { a.vz = 2.8; a.z = 0.2; sfx('bark'); sfx('spring'); daRua(c, c.vs * 0.6, c.vt); FX.text(W / 2, 110, 'ELE PULOU O CARRO!', '#ffe49a'); G.addStress(8); } },
      buzina() { a.pressa = 2; }, pinta(tk) { const fim = a.t >= 128; bicho(s, a.t, a.z, a.v && !fim ? F.cao(tk >> 2) : KA.dog.get('sit', 0, fim ? -40 : 60, { s: 1.4, pitch: 8 }), 1.4, { cheio: true }); }, solidos: L => { if (a.v && a.t < 100) L.push({ s, t: a.t, L: 14, W: 16, vt: a.v * a.pressa, v: 0 }); } };
    return a;
  }
  // família de capivaras: o carro para, elas não
  function capivaras(s) {
    const g = [0, 1, 2, 3].map(i => ({ ds: (i % 2) * 34 - 10 + i * 4, t: 176 + i * 40, k: i ? 0.72 : 1.25, susto: 0 })), a = { s, limpa: 260, v: 0, n: 0, pressa: 1, upd() { const c = J.c, d = s - c.s; a.n++; if (!a.v && d < 900 && d > 0) { a.v = 0.78; sfx('warning'); if (!UI.radios.length) UI.banner('CAPIVARAS!', { kind: 'slide', y: 62, h: 20, t: 70, sfx: null }); } for (const p of g) { if (p.susto > 0) p.susto--; if (a.v) p.t -= a.v * a.pressa * (p.k > 1 ? 1 : 1.04); if (J.est === 'corre' && abs(c.s - s - p.ds) < 44 * min(1, p.k) + 6 && abs(c.t - p.t) < 17 + 15 * p.k && c.z < 20) { const v = c.vs; poeEm(c, s + p.ds - Math.sign(s + p.ds - c.s || 1) * (44 * min(1, p.k) + 7), c.t); daRua(c, v > 0 ? -max(1, v * 0.35) : 1, 0); if (abs(v) > 1) { sfx('bump'); p.susto = 90; if (v > 3.4) pancada(3, 0, 'capivara'); FX.text(W / 2, 96, 'ELA NEM PISCOU', '#ffe49a'); } } } },
      buzina(f) { a.pressa = f ? 3 : 1.7; }, pinta(tk) { for (const p of g) if (p.t > -190) { const b = art('capivara')[a.v ? (tk >> 3) & 3 : 0], q = bicho(s + p.ds, p.t, 0, b, 1.3 / p.k, { flip: true }); if (q && p.susto) balaoDe(q, p.k > 1 ? '...' : 'OI', 34 * p.k); } }, solidos: L => { for (const p of g) if (p.t > -140 && p.t < 230) L.push({ s: s + p.ds, t: p.t, L: 24, W: 20 * p.k, vt: -a.v * a.pressa, v: 0 }); } };
    return a;
  }
  function pombos(s, t) {
    const g = []; for (let i = 0; i < 7; i++) g.push({ s: s + (i * 23) % 60, t: t + ((i * 31) % 70) - 35, z: 0, vz: 0, vt: 0, vs: 0 }); const a = { s, voou: false, upd() { const c = J.c; if (!a.voou && s - c.s < 190 && s - c.s > -60) { a.voou = true; sfx('pigeon'); for (const p of g) { p.vz = 0.7 + J.rng() * 0.6; p.vt = (J.rng() - 0.5) * 3; p.vs = 3 + J.rng() * 2; } } if (a.voou) for (const p of g) { p.z += p.vz; p.t += p.vt; p.s += p.vs; } }, pinta(tk) { g.forEach((p, i) => { if (p.z < 160) bicho(p.s, p.t, p.z, art('pombo')[a.voou ? 1 + (((tk + i * 3) >> 2) & 1) : 0], 1.4, { flip: i & 1, cheio: true }); }); } };
    return a;
  }
  // carro da pamonha: devagar, no meio do caminho, com alto-falante
  function pamonha() {
    const o = carroNovo({ tipo: 'pamonha', s: max(J.c.s + 700, TR[0].s0 + 3100), t: 40, v: 2.3, boa: true }), fr = ['PAMONHA, PAMONHA!', 'QUENTINHA, FREGUESA!', 'TÁ ACABANDO! (MENTIRA)', 'TEM DE SAL E DE SONHO!']; let i = 0;
    o.upd = () => { if (o.n % 130 === 20) { balao(o, fr[i++ % 4], 100); if (abs(o.s - J.c.s) < 700) sfx('robot', { vol: 0.25, rate: 0.8 }); } if (o.s - J.c.s < 330 && o.s > J.c.s && !o.deu) { o.deu = true; J.item.push({ k: 'pao', s: o.s - 40, t: o.t, z: 10, cai: 1 }); FX.text(W / 2, 100, 'CAIU UMA PAMONHA!', '#ffe49a'); } };
    return { s: o.s, morto: true, upd() {}, pinta() {} };
  }
  // caminhão que perde melancias
  function melancieiro() {
    const o = carroNovo({ tipo: 'melanc', s: max(J.c.s + 620, TR[4].s0 + 2960), t: 30, v: 3.4, boa: true }); let n = 0;
    o.upd = () => { const c = J.c, d = o.s - c.s; if (d > 1100) o.v0 = 2.6; else if (d < 420) o.v0 = max(3.4, c.vs * 0.98); else o.v0 = 3.6; if (o.s < TR[4].s0 + 5100 && d < 900 && d > by(400, 330, 240) && o.n % by(74, 58, 46) === 0 && c.vs > 1) { n++; J.obs.push({ k: 'melancia', s: o.s - 44, t: o.t + J.rng.pick([-8, 8]), z: 26, vz: 1.1, v: 1.3 + J.rng() * 0.5, vt: J.rng.pick([-1.05, -0.55, 0.3, 0.62]), L: 11, W: 10, gira: 0 }); sfx('box', { vol: 0.4 }); if (n % 3 === 1) balao(o, ['OPA, CAIU!', 'LEVA QUE É GRÁTIS!', 'SEGURA AÍ!'][(n / 3 | 0) % 3], 70); } if (o.n % 160 === 0) o.tt = J.rng.pick([-10, 30, 50]); if (o.s > TR[4].s0 + 5300) { o.v0 = 6; } };
    return { s: o.s, morto: true, upd() {}, pinta() {} };
  }
  // coisas soltas na pista (melancias, cones do chefe)
  function andaObs() {
    const c = J.c; for (const o of J.obs) {
      if (o.q) { o.fim = true; continue; } if (o.z > 0 || o.vz > 0) { o.vz -= 0.075; o.z += o.vz; if (o.z <= 0) { o.z = 0; o.vz = o.vz < -0.8 ? -o.vz * 0.42 : 0; if (o.k === 'melancia' && abs(o.s - c.s) < 500) sfx('bump', { vol: 0.25, rate: 1.4 }); } }
      o.s += o.v || 0; o.t += o.vt || 0; o.gira = (o.gira || 0) + 0.12; const m = TR[trechoDe(o.s)].meia - 8; if (o.k === 'melancia' && abs(o.t) > m) { o.t = m * Math.sign(o.t); o.vt = -o.vt; } if (o.k === 'cone' && o.alvo !== undefined) { o.t += clamp(o.alvo - o.t, -4.2, 4.2); }
      if (abs(o.s - c.s) < o.L + 26 && abs(o.t - c.t) < o.W + 14 && o.z < 24 && c.z < 14 && J.est === 'corre') { o.q = 1; estoura(o); if (o.k === 'melancia') { daRua(c, c.vs * 0.62, c.vt); J.suco = 90; G.addStress(8); if (G.diff > 1) fere(1, 'melancia'); else { c.qv += 2; J.sucoTxt = ['CADÊ O LIMPADOR?', 'VITAMINA GRÁTIS!', 'TEM CAROÇO NO MEU OLHO!'][(J.dito++) % 3]; } } else { daRua(c, c.vs * 0.76, c.vt); if (c.inv <= 0) fere(0.5, 'cone'); } }
      if (o.s < c.s - 200) o.fim = true;
    } J.obs = J.obs.filter(o => !o.fim);
  }
  function estoura(o) { const p = per.em(o.s, o.t), c = J.c; if (o.k === 'melancia') { sfx('splash'); estilhaco(p[0], p[1], 12, 14, ['#e83848', '#ff7a78', '#3c9a48', '#20141c'], c.vx * 0.7, c.vy * 0.7); } else { sfx('bump'); arremessa(art(o.k), o, 1.5); } }
  // sprite que sai voando e gira
  const arremessa = (b, o, e, f = 1) => { const p = per.em(o.s, o.t), c = J.c; solta({ x: p[0], y: p[1], z: 6, vx: c.vx * 0.9 + rr(-1, 1), vy: c.vy * 0.9 + rr(-1, 1), vz: rr(1.6, 2.8) * f, g: 0.09, k: 'bmp', b, e, rot: 0, vr: rr(-0.25, 0.25), vida: 60 }); };
  // coisas fixas: buracos, lombadas, poças, cones, barracas, caixas
  function toca(o) {
    const c = J.c; switch (o.k) {
      case 'lomb': if (c.z < 3) { o.q = 1; const v = c.vs; if (v > 3.4) { c.ar = true; c.vz = min(1.35, v * 0.2); c.qv += 2; sfx('jump', { vol: 0.5 }); FX.shake(2, 8); } else { c.qv += 2.2; sfx('bump', { vol: 0.5 }); } } break;
      case 'bur': if (c.z < 3 && c.vs > 1.2) { o.q = 1; c.qv -= 3.4; daRua(c, c.vs * 0.62, c.vt + rr(-0.5, 0.5)); sfx('hole'); FX.shake(3, 10); G.addStress(6); poeira(c, 4); FX.text(W / 2, 112, ['MINHA COLUNA!', 'TUM!', 'QUEBRA-MOLA AO CONTRÁRIO!'][(J.dito++) % 3], '#ffffff'); } break;
      case 'poca': if (c.z < 3) { if (!c.agua) { sfx('splash', { vol: o.fundo ? 1 : 0.6 }); for (let i = 0; i < 16; i++) { const l = i & 1 ? 1 : -1, p = ponto(c, rr(-10, 24), 18 * l), a = c.ang + l * 1.2; solta({ x: p[0], y: p[1], z: 2, vx: c.vx * 0.6 + sen(a) * rr(1, 2.6), vy: c.vy * 0.6 - cos(a) * rr(1, 2.6), vz: rr(1, 2.4), g: 0.09, k: 'gota', c: '#c8e4ff', tam: 3, vida: 34 }); } if (o.fundo) { for (let i = 0; i < 9; i++) J.gotas.push({ x: rr(20, W - 20), y: rr(40, H - 30), r: rr(3, 7), v: rr(0.1, 0.5) }); G.addStress(4); } } c.agua = 8; } break;
      case 'cone': o.q = 1; daRua(c, c.vs * 0.95, c.vt); sfx('bump', { vol: 0.5 }); arremessa(o.b, o, o.e); break;
      case 'tambor': case 'cavalete': o.q = 1; sfx('metal'); arremessa(o.b, o, o.e); if (c.nit <= 0) { const v = c.vs; daRua(c, v * 0.55, c.vt); if (v > 3.4) pancada(3, 0, o.k); } break;
      case 'cacamba': { const v = c.vs; poeEm(c, o.s - Math.sign(o.s - c.s || 1) * (o.L + 30), c.t); const l = -Math.sign(o.t); /* sempre para o meio da rua: do outro lado é parede */ daRua(c, -v * 0.3, l * 1.6); c.ang += l * 0.16; if (abs(v) > 2.2) pancada(abs(v), 0, 'caçamba'); break; }
      case 'caixa': { o.q = 1; sfx('break'); const p = per.em(o.s, o.t); estilhaco(p[0], p[1], 14, 14, ['#c8905a', '#98683a', '#6e4426', '#e8c088'], c.vx * 0.6, c.vy * 0.6); daRua(c, c.vs * 0.86, c.vt); G.score(50); if (o.dentro === 'vale') for (let i = 0; i < 4; i++) J.item.push({ k: 'vale', s: o.s + 90 + i * 46, t: lerp(clamp(c.t, -78, 78), clamp(c.t, -44, 44), i / 3), z: 10, extra: true }); else J.item.push({ k: o.dentro, i: 2, s: o.s + 170, t: clamp(c.t, -78, 78), z: 12, extra: true, ima: true }); break; }
      case 'barraca': { o.q = 1; sfx('break'); sfx('box'); const p = per.em(o.s, o.t); estilhaco(p[0], p[1], 24, 22, ['#e06018', '#c82838', '#f0c028', '#48a040', '#b87840', '#ffffff'], c.vx * 0.5, c.vy * 0.5); arremessa(o.b, o, o.e, 1.5); { const q = J.pt[J.pt.length - 1], m = per.em(o.s, 0), d = Math.hypot(p[0] - m[0], p[1] - m[1]) || 1; if (q && q.k === 'bmp') { q.vx = c.vx * 0.55 + (p[0] - m[0]) / d * 3.4; q.vy = c.vy * 0.55 + (p[1] - m[1]) / d * 3.4; q.vida = 40; } } /* voa para a calçada, não para cima do Possante */ const v = c.vs; daRua(c, v * 0.6, -Math.sign(o.t) * 1.4); if (!(J.feira > J.t)) { J.feira = J.t + 90; FX.text(W / 2, 90, 'DESCULPA, FEIRA!', '#ffe49a'); } if (v > 3.2 && c.nit <= 0) pancada(3, Math.sign(o.t), 'barraca'); break; }
    }
  }
  function mexeFixos() {
    const c = J.c; c.agua = max(0, c.agua - 1); while (J.i0 < M.obj.length && M.obj[J.i0].s < c.s - 330) J.i0++;
    for (let i = J.i0; i < M.obj.length; i++) { const o = M.obj[i]; if (o.s > c.s + 140) break; if (!o.k || J.q.has(o)) continue; if (abs(o.s - c.s) < o.L + 27 && abs(o.t - c.t) < o.W + (o.k === 'poca' ? 6 : 15) && c.z < 22) { o.q = 0; toca(o); if (o.q) J.q.add(o); } }
    // itens: os do mapa e os que caíram durante a corrida
    const pega = q => { const v = max(6, c.vs), d = q.s - c.s; return d < 20 + v * 0.5 && d > -24 - v * 0.6 && abs(q.t - c.t) < (q.k === 'fig' ? 32 : 29) && abs(q.z - 10 - c.z) < (q.k === 'fig' ? 20 : 21); };
    while (J.j0 < M.itens.length && M.itens[J.j0].s < c.s - 80) J.j0++;
    for (let i = J.j0; i < M.itens.length; i++) { const q = M.itens[i]; if (q.s > c.s + 60) break; if (!J.q.has(q) && pega(q)) { J.q.add(q); ganha(q); } }
    for (const q of J.item) { if (q.ima) { q.n = (q.n || 0) + 1; q.z = 12 + abs(sen(q.n * 0.13)) * 16 * max(0.2, 1 - q.n / 60); q.t += (c.t - q.t) * min(0.16, q.n * 0.006); if (q.n > 50 && q.s < c.s) q.s = c.s + 4; } if (q.cai !== undefined && q.cai > 0) { q.cai = max(0, q.cai - 0.03); } if (pega(q)) { q.fim = true; ganha(q); } if (q.s < c.s - 200) q.fim = true; } J.item = J.item.filter(q => !q.fim);
  }
  function ganha(q) {
    const c = J.c, y = J.py - 62; for (let i = 0; i < 4; i++) solta({ x: c.x + rr(-14, 14), y: c.y + rr(-14, 14), z: 24 + rr(0, 14), vz: 0.5, vx: c.vx, vy: c.vy, k: 'brilho', c: '#fff6c0', vida: 16, tam: 3 });
    if (q.k === 'vale') G.coin(1); /* os das caixas também contam: compensam algum que ficou para trás */ else if (q.k === 'cafe') { J.cafe = min(5, J.cafe + 1); sfx('coffee'); FX.text(W / 2, y, 'CAFÉ!', '#ffd8a0'); if (!J.viuCafe && !J.nitros) { J.viuCafe = 1; fala('bia', 'Café é *NITRO*! Aperte *▲* numa reta. Reta, Kinhu. RETA.', { id: 'f2caf', y: 28 }); dica('up', 'TOMAR CAFÉ = NITRO', 360); } }
    else if (q.k === 'pao') { G.heal(1); FX.text(W / 2, y, q.cai === undefined ? 'LATARIA +1' : 'PAMONHA! LATARIA +1', '#ffb0a0'); } else if (q.k === 'fig') { G.sticker(q.i); }
  }

  /* =======================================================
     6. A LIMUSINE DO SR. CATRACA
     ataques: 'cones' (fileira com um vão), 'multas' (papel na tela) e
     'lado' (pisca a seta e dá uma trombada; se errar, bate sozinha)
     ======================================================= */
  function nasceLimo() { J.lim = { tipo: 'limo', s: J.c.s - 330, t: J.c.t > 0 ? -80 : 80, tt: 0, v: 9.2, vt: 0, L: 58, W: 22, H: 40, z: 0, hp: by(5, 6, 7), max: by(5, 6, 7), est: 'chega', n: 0, pose: 'costas', inv: 0, q: 0, ciclo: 0, seta: 0, ang: 0, tremo: 0, linhas: 0, vao: 0 }; J.lim.tt = J.lim.t; }
  const limoVai = (L, est) => { L.est = est; L.n = 0; L.seta = 0; };
  function acertaLimo(n, como) {
    const L = J.lim, c = J.c; if (!L || L.inv > 0 || L.est === 'chega' || L.est === 'pifou' || L.est === 'reserva') return; L.hp = max(0, L.hp - n); L.inv = 80; L.tremo = 26; sfx('bosshit'); FX.hitstop(7); FX.shake(6, 18); const p = per.em(L.s, L.t); estilhaco(p[0], p[1], 18, 18, ['#ffbf30', '#5a4680', '#ffffff', '#b098d8'], c.vx * 0.8, c.vy * 0.8); G.score(500); FX.text(W / 2, 84, { nitro: 'NA TRASEIRA!', lado: 'CHEGA PRA LÁ!', buz: 'BUZINA NELE!', muro: 'BATEU SOZINHO!' }[como] || 'POU!', '#ffe49a');
    if (L.hp <= 0 && !L.reserva && CHEGADA - L.s > 4200) { L.reserva = 1; L.hp = Math.ceil(L.max / 2); limoVai(L, 'reserva'); sfx('bigexplode'); fala('catraca', 'Ligar o motor *RESERVA*! E mandem a conta pro Kinhu!', { y: 28, emo: 'bravo' }); } else if (L.hp <= 0) { limoVai(L, 'pifou'); sfx('bigexplode'); sfx('bossdie'); UI.banner('PIFOU!', { kind: 'slam', t: 80, y: 70, sub: 'AGORA É SÓ CHEGAR!' }); J.papel.length = 0; KA.audio.tempo(1); } else { limoVai(L, 'tonto'); if (L.hp === Math.ceil(L.max / 2)) fala('catraca', 'Isso vai ser descontado do seu *salário*, Kinhu!', { y: 28, emo: 'bravo' }); }
  }
  function chefe() {
    const L = J.lim, c = J.c; if (!L) return; const gap = L.s - c.s, reta = L.s > CHEGADA - 2500, m = 104; L.n++; if (L.inv > 0) L.inv--; if (L.tremo > 0) L.tremo--;
    const base = by(5.75, 6.05, 6.3) - J.ajuda * by(0.12, 0.09, 0.06), forca = L.hp / L.max; let alvo;
    const PROX = ['cones', 'lado', 'multas', 'lado'][L.ciclo % 4], turbo = L.reserva ? 0.86 : 1;
    if (gap > 620) alvo = 4.5; else if (PROX === 'lado') alvo = gap > 50 ? max(3.6, c.vs - 1.2) : gap < -50 ? c.vs + 1.1 : c.vs; else alvo = gap < 250 ? max(base, c.vs + 1.5) : gap > 420 ? base - 0.9 : max(base - 0.4, min(base + 0.5, c.vs));
    if (reta) alvo = gap > 380 ? base - 1 : gap < -200 ? base + 0.4 : base - 0.42 - (1 - forca) * 0.45;
    switch (L.est) {
      case 'chega': alvo = 9.4; L.pose = L.n < 40 ? 'costas' : 'ri'; if (gap > 250) { limoVai(L, 'corre'); L.v = c.vs; } break;
      case 'corre': L.pose = (L.n >> 4) % 6 < 3 ? 'costas' : 'ri'; if (L.n % 80 === 10) L.tt = J.rng.pick([-90, -30, 30, 90]);
        if (L.s > CHEGADA - 900) break; if (PROX === 'lado' ? gap > -100 && gap < 110 && L.n > 40 : gap > (reta ? 130 : 220) && gap < 560 && L.n > by(100, 70, 50)) { L.ciclo++; limoVai(L, PROX); L.linhas = 0; } else if (reta && L.n > 150) L.ciclo++; break;
      case 'reserva': L.pose = L.n < 60 ? 'tonto' : 'raiva'; alvo = L.n < 60 ? 4 : c.vs + 1.6; L.inv = 40; L.tt = 0; if (L.n % 4 === 0) { const p = per.em(L.s + 40, L.t); solta({ x: p[0], y: p[1], z: 24, vz: 0.7, tam: 6, cres: 0.35, c: L.n < 60 ? '#5a5468' : '#ff9040', a: 0.6, vida: 34 }); } if (L.n === 60) { sfx('nitro'); sfx('charge'); UI.banner('MOTOR RESERVA!', { kind: 'slam', y: 84, h: 22, t: 70, sfx: null }); } if (L.n > 130) { L.inv = 0; limoVai(L, 'corre'); } break;
      case 'cones': { const AV = max(by(66, 50, 40), by(72, 58, 46) * turbo) | 0, IT = by(58, 48, 40), nl = by(2, 3, 4); if (L.n === 1) { sfx('warning'); L.vao = clamp(Math.round((c.t + 96) / 64) + J.rng.pick([-1, 1]), 0, 3); L.tt = 0; L.mostra = true; } L.pose = L.n < AV || (L.n - AV) % IT > 14 ? 'mira' : 'joga'; if (L.n >= AV && (L.n - AV) % IT === 0) { if (L.linhas++ < nl) { sfx('throw'); const v0 = -96 + L.vao * 64; for (let t = -112; t <= 112; t += 28) if (abs(t - v0) > 40) J.obs.push({ k: 'cone', s: L.s - 46, t: L.t, alvo: t, z: 34, vz: 0.9, v: 0.4, L: 7, W: 7 }); J.vaos.push({ s: L.s - 46, t: v0 }); L.vao = clamp(L.vao + J.rng.pick([-1, 0, 1]), 0, 3); L.mostra = L.linhas < nl; } else limoVai(L, 'corre'); } break; }
      case 'multas': { const AV = max(by(66, 50, 40), by(72, 58, 46) * turbo) | 0, nt = by(5, 7, 9); if (L.n === 1) { sfx('warning'); sfx('paper'); } L.pose = 'multa'; if (L.n >= AV && (L.n - AV) % 13 === 0) { if (L.linhas++ < nt) { sfx('paper', { vol: 0.6 }); J.tiro.push({ s: L.s - 50, t: L.t, z: 36, v: 2.4, fase: L.linhas * 1.3, vt: clamp((c.t - L.t) / 60, -1.4, 1.4) + J.rng.pick([-0.7, 0, 0.7]), n: 0 }); } else limoVai(L, 'corre'); } break; }
      case 'lado': { const AV = by(76, 60, 48), l = c.t >= L.t ? 1 : -1; L.pose = 'ri'; if (L.n === 1) { L.lado = l; L.vm = clamp(c.vs, 4.4, base + 0.5); sfx('warning'); if (!J.dicaLado) { J.dicaLado = 1; fala('bia', 'Ele deu *seta*? Ele vai bater! *FREIE* que ele passa reto!', { id: 'f2set', y: 28, emo: 'grito' }); } }
        if (L.n < AV) { L.seta = L.lado; alvo = L.vm + clamp(-gap * 0.012, -0.5, 0.5) * (L.n < 26 ? 1 : 0); L.tt = clamp(c.t - L.lado * 62, -108, 108); if (L.n % 16 === 1) sfx('count', { vol: 0.5 }); if (gap < -170) limoVai(L, 'corre'); else if (L.n > 30 && gap > 112) L.n = AV - 1; }
        else if (L.n < AV + 64) { if (L.n === AV) { sfx('whoosh'); sfx('horn', { rate: 0.7 }); L.seta = 0; } alvo = L.vm; L.t += L.lado * 3.7; L.tt = L.t; if (abs(L.t) > 112) { L.t = 112 * Math.sign(L.t); L.tt = L.t * 0.6; acertaLimo(1, 'muro'); } } else limoVai(L, 'corre'); break; }
      case 'tonto': L.pose = 'tonto'; alvo = max(3.2, base - 2.2); L.tt = sen(L.n * 0.12) * 50; if (L.n > 74) { limoVai(L, 'corre'); L.pose = 'raiva'; } break;
      case 'pifou': L.pose = 'raiva'; alvo = 2.4; L.tt = 100; if (L.n % 5 === 0) { const p = per.em(L.s + 40, L.t); solta({ x: p[0], y: p[1], z: 24, vx: rr(-0.3, 0.3), vy: rr(-0.3, 0.3), vz: 0.7, tam: 7, cres: 0.35, c: '#5a5468', a: 0.6, vida: 46 }); } break;
    }
    L.v += clamp(alvo - L.v, -0.12, 0.09); L.s += L.v; const t0 = L.t; if (!(L.est === 'lado' && L.seta === 0)) L.t += clamp((L.tt - L.t) * 0.06, -1.7, 1.7); L.t = clamp(L.t, -112, 112); L.vt = L.t - t0; L.ang += (L.vt * 0.09 - L.ang) * 0.2; L.q += L.v * 0.1;
    // contato com o Possante
    const ds = L.s - c.s, dt = L.t - c.t, Ls = L.L + 29, Ws = L.W + 17; if (abs(ds) < Ls && abs(dt) < Ws && c.z < 24 && L.est !== 'chega' && J.est === 'corre') {
      const l = dt >= 0 ? 1 : -1, pl = Ws - abs(dt), ps = Ls - abs(ds);
      if (ps < pl && abs(ds) > L.L * 0.6) { const fr = ds > 0; poeEm(c, L.s - (fr ? 1 : -1) * (Ls + 1), c.t); if (fr) { const dv = c.vs - L.v; if ((c.nit > 0 || c.mini > 0) && L.inv <= 0) { acertaLimo(1, 'nitro'); L.v = c.vs + 1.6; daRua(c, c.vs * 0.8, c.vt); c.nit = min(c.nit, 12); } else { if (dv > 1.8) { L.v += 0.7; sfx('bump'); c.qv += 1; } daRua(c, min(c.vs, L.v - 0.2), c.vt); } } else { L.v = min(L.v, c.vs - 0.3); } }
      else { poeEm(c, c.s, c.t - l * pl); const tromba = L.est === 'lado' && L.seta === 0; if (tromba && L.lado === -l) { daRua(c, c.vs * 0.8, -l * 3); pancada(4, l, 'trombada'); limoVai(L, 'corre'); } else if ((c.nit > 0 || c.vt * l > 2.1) && L.inv <= 0) { acertaLimo(1, 'lado'); L.tt = clamp(L.t + l * 70, -110, 110); daRua(c, c.vs, -l * 1.2); } else { daRua(c, c.vs * 0.99, -l * 0.8); L.tt = clamp(L.t + l * 16, -110, 110); if (J.toque-- <= 0) { J.toque = 14; sfx('metal', { vol: 0.5 }); } } }
    }
    // papéis voando
    for (const p of J.tiro) { p.n++; p.s += p.v; p.t += p.vt + sen(p.n * 0.09 + p.fase) * 1.1; p.z = 22 + sen(p.n * 0.13 + p.fase) * 9; if (abs(p.s - c.s) < 34 && abs(p.t - c.t) < 24 && c.z < 30) { p.fim = true; if (c.nit <= 0) { sfx('paper'); J.papel.push({ x: rr(90, W - 90), y: rr(76, 140), rot: rr(-0.5, 0.5), t: 0, vida: by(110, 150, 190) }); while (J.papel.length > 3) J.papel.shift(); G.addStress(6); J.multas++; if (!J.dicaPapel) { J.dicaPapel = 1; fala('kinhu', 'Multa na CARA! O vento do *nitro* arranca isso!', { id: 'f2pap', y: 28, emo: 'grito' }); } } } if (p.s < c.s - 160 || abs(p.t) > 170) p.fim = true; } J.tiro = J.tiro.filter(p => !p.fim); J.vaos = J.vaos.filter(v => v.s > c.s - 20);
    // chegada
    if (!J.venceu && J.est === 'corre') { if (c.s >= CHEGADA) venceu(); else if (L.s >= CHEGADA + 40) { J.est = 'perde'; J.n = 0; J.motivo = 'vaga'; cala(); UI.banner('PERDEU A VAGA!', { kind: 'slam', t: 120, y: 74, sub: 'O SR. CATRACA ESTACIONOU. TORTO, MAS ESTACIONOU.' }); sfx('dun'); } }
  }

  /* =======================================================
     andamento da corrida
     ======================================================= */
  const insiste = { k: -1, n: 0 };
  // fala no rádio: espera a faixa de letras grandes sair da frente
  const cala = () => { UI.radios.length = J.falas.length = 0; J.sucoTxt = null; };
  // uma por vez: a nova encurta a que está no ar; a que perdeu a hora (passou de "ate") é descartada
  function fala(who, txt, o = {}) { if (o.id && UI.seen.has(o.id)) return; J.falas.push([who, txt, o]); const r = UI.radios[0]; if (r) r.dur = min(r.dur, max(r.t + 10, r.len / 0.9 + 84)); }
  function andaFala() { if (J.salto) { const r = UI.radios[0]; if (r) r.dur = min(r.dur, r.t + 10); return; } /* no ar, a tela é do Possante */ if (!J.falas.length || UI.banners.length || UI.radios.length || J.est !== 'corre') return; const q = J.falas.shift(); if (!Array.isArray(q)) UI.radios.push(q); else if (!(J.c.s > q[2].ate)) UI.radio(...q); }
  const dica = (k, txt, t = 220) => { J.dica = { k, txt, t, n: 0 }; };
  const tempoDe = k => (k === 5 ? 0 : (Math.ceil((TR[k].s1 - TR[k].s0) / 60 / by(3.2, 3.9, 4.7) / 5) * 5 + (k === 4 ? 5 : 0)) * 60);
  function comecaTrecho(k, veio) {
    J.tr = k; const tr = TR[k]; cala(); UI.banner(tr.nome, { kind: 'slide', sub: tr.sub, y: 64, h: 24, t: 110, sfx: null });
    if (!veio) return; const seg = tempoDe(k) / 60; sfx('checkpoint'); sfx('stamp'); J.batido = k; J.bate = 40; FX.flash('#d0ffd8', 10, 0.3); if (seg) { const sobra = max(0, J.tempo), leva = min(sobra, by(20, 12, 8) * 60); if (sobra > leva) G.score(Math.floor((sobra - leva) / 60) * 50); J.tempo = leva + seg * 60; J.mais = { n: seg, t: 0 }; } J.povo = 0; G.score(1000); G.checkpoint({ t: k, c: G.stats.coins, cafe: J.cafe }, true);
    if (k === 5) apresentaChefe();
  }
  function apresentaChefe() {
    KA.audio.play('chefe', { restart: true }); nasceLimo(); J.fala = 96; J.tempo = 0;
  }
  function falaChefe() { UI.say([['catraca', 'normal', 'KINHU! Atrasado, despenteado... quer dizer, *isso* não. E querendo a MINHA vaga!'], ['kinhu', 'bravo', 'Tem placa com o seu nome?!'], ['catraca', 'bravo', 'TEM! Eu mandei fazer *três*! Motorista: cones, multas e zero educação!'], ['bia', 'grito', 'Kinhu! Bata na traseira dele com o *NITRO* e chegue *primeiro*!']], { id: 'f2chefe', top: true, done: () => { UI.banner('VALENDO A VAGA!', { kind: 'slam', t: 80, y: 78, sfx: 'go' }); dica('up', 'NITRO NA TRASEIRA DELE!', 300); } }); }
  function venceu() { J.venceu = true; J.n = 0; J.est = 'chegou'; J.papel.length = 0; J.obs.length = 0; J.tiro.length = 0; KA.audio.play('vitoria', { restart: true }); cala(); UI.banner('CHEGOU PRIMEIRO!', { kind: 'zoom', t: 110, y: 74 }); sfx('crowd'); FX.confetti(50); G.score(3000 + J.cafe * 200); }

  function camera(snap) {
    const c = J.c, k = snap ? 1 : c.dr ? 0.07 : 0.095; const alvo = c.ang + (c.dr ? c.dr * -0.05 : 0); cam.ang = snap ? alvo : cam.ang + U.angDiff(cam.ang, alvo) * k;
    J.nk += (((c.nit > 0 ? 1 : c.mini > 0 ? 0.5 : 0)) - J.nk) * (snap ? 1 : 0.07); J.cz += (max(0, c.z) - J.cz) * (snap ? 1 : 0.08); J.lat += (clamp(-(c.vx * cos(cam.ang) + c.vy * sen(cam.ang)) * 5 - c.st * 7, -26, 26) - J.lat) * 0.1;
    cam.f = 230 - J.nk * 44; cam.z = 64 + J.cz * 0.62 - J.nk * 4; cam.hor = 76 + J.cz * 0.22 + clamp(c.qx * 0.25, -2, 2); const d = (cam.f / F.EC); J.dist = d; cam.x = c.x - sen(cam.ang) * d + cos(cam.ang) * J.lat; cam.y = c.y + cos(cam.ang) * d + sen(cam.ang) * J.lat; F.mira(cam);
  }

  /* =======================================================
     7. DESENHO DO MUNDO
     ======================================================= */
  let lista = []; const bota = (d, fn) => lista.push([d, fn]);
  // põe um sprite do mundo na fila; e = pixels da imagem por unidade. Devolve a projeção
  function spr(b, x, y, z, e, o) {
    const p = F.proj(cam, x, y, z); if (!p || p.d < 12 || p.d > F.nev.n1) return null; const s = p.s / e, m = (b.w + 8) * s; if (p.x < -m || p.x > W + m || p.y - b.h * s > H + 20) return null;
    const a = p.d < (J.dist || 128) - 8 && J.px !== undefined && !(o && o.cheio) && abs(p.x + (b.w / 2 - b.ox) * s - J.px) < b.w * s * 0.5 + 30 && p.y - b.oy * s < J.py && p.y + (b.h - b.oy) * s > J.py - 58 ? 6 : ((F.nev.n1 - p.d) / 190) * 16; let q = o; if (a < 16) q = Object.assign({ al: a | 0 }, o); bota(p.d + ((o && o.dd) || 0), () => F.blit(b, p.x, p.y, s, p.d, q)); return p;
  }
  // balão de fala preso a um ponto da tela
  function balaoDe(p, txt, alt) { if (!p || p.d > 760) return; bota(Math.min(p.d - 0.5, 90), g => { const w = KA.font.width(txt) + 9, x = clamp(p.x, w / 2 + 3, W - w / 2 - 3) - w / 2, y = clamp(p.y - alt * p.s - 17, UI.radios.length ? 70 : 58, H - 40); g.rect(x, y + 1, w, 11, '#20141c'); g.rect(x + 1, y, w - 2, 13, '#20141c'); g.rect(x + 1, y + 1, w - 2, 11, '#ffffff'); const q = clamp(p.x, x + 6, x + w - 6); g.rect(q - 2, y + 12, 5, 1, '#ffffff'); g.rect(q - 1, y + 13, 3, 1, '#ffffff'); g.rect(q, y + 14, 1, 1, '#ffffff'); g.text(txt, x + 5, y + 3, '#20141c', { shadow: null }); }); }
  const sombraDe = (x, y, rx, ry, k = 0.4) => { const p = F.proj(cam, x, y, 0); if (!p || p.d > 1000 || p.d < 20) return; KA.gfx.oval(p.x, p.y, rx * p.s, max(1, ry * p.s), '#1c1230', { alpha: k }); };
  function pintaCarro(o, tipo) {
    const c = o.cruz ? 0 : o.ang || 0, e = per.em(o.s, o.t), dir = e[2] + (o.cruz ? (o.cruz > 0 ? Math.PI / 2 : -Math.PI / 2) : o.dir < 0 ? Math.PI : 0) + c + (o.vt ? clamp(o.vt * 0.13, -0.3, 0.3) * (o.dir < 0 ? -1 : 1) : 0), p = F.proj(cam, e[0], e[1], o.z); if (!p || p.d < 14 || p.d > F.nev.n1) return;
    const rel = dir - cam.ang - Math.atan((p.x - W / 2) / cam.f), [i, flip] = F.angV(rel), b = F.veic(tipo || o.tipo, i, o.cor || 'verm'), s = p.s / F.EV, m = b.w * s; if (p.x < -m || p.x > W + m) return; const perto = p.d < (J.dist || 128) - 22 && J.px !== undefined && abs(p.x - J.px) < (o.cruz ? o.L : o.W) * p.s + 46, a = perto ? 6 : ((F.nev.n1 - p.d) / 190) * 16, q = o.mole > 0 ? o.mole-- : 0, tr = o.tremo > 0 ? ((o.tremo >> 1) & 1 ? 1.5 : -1.5) : 0;
    bota(p.d, g => {
      if (p.d < 900) sombraDe(e[0], e[1], (o.cruz ? o.L : o.W + (o.L - o.W) * abs(sen(rel))) * 1.05, o.W * 0.42);
      if (o.voo && (o.rot || o.z)) g.sprEx(b, p.x, p.y - b.h * s * 0.3 + b.h * s * 0.3, { s, rot: o.rot, flip }); else F.blit(b, p.x + tr, p.y - (o.v > 0.5 ? ((J.t + (o.s | 0)) >> 3) & 1 : 0) * s * 0.7, s, p.d, { flip, al: a < 16 ? a | 0 : 16, sy: q ? 1 + sen(q) * 0.06 : 1, tinta: o.inv > 60 && (J.t >> 1) & 1 ? ['#ffffff', 0.6] : undefined });
      // luz de freio
      if (o.fre > 0 && i < 4 && p.d < 1000) for (const l of [-1, 1]) g.disc(p.x + l * (o.W - 4) * p.s * cos(rel) + o.L * sen(rel) * -p.s * 0.6, p.y - 13 * p.s, max(1.5, 6 * p.s), '#ff3020', { blend: 'add', alpha: 0.6 });
      if (J.mol > 0.3 && i < 4 && p.d < 700) for (const l of [-1, 1]) for (let k = 0; k < 9; k++) g.rect(p.x + l * (o.W - 4) * p.s - 1 + sen(k + J.t * 0.2) * 0.8, p.y + k * 2 * p.s, max(1, 3 * p.s), 1, o.fre ? '#ff5040' : '#c03040', 0.5 * J.mol * (1 - k / 9));
      if (o.seta && (J.t >> 3) & 1) { const x = p.x + o.seta * o.W * p.s; g.disc(x, p.y - 15 * p.s, 9 * p.s, '#ffb020', { blend: 'add', alpha: 0.9 }); }
    });
    if (o.fala && !(o.falaE > 0)) balaoDe(p, o.fala, o.H); return [p, rel, e, dir];
  }
  function ceu(g) {
    const s = J.vis === undefined ? J.c.s : J.vis, k = trechoDe(s), hor = cam.hor, A = TR[k]; let B = A, m = 0; const d1 = A.s1 - s, d0 = s - A.s0; if (k < 5 && d1 < 420) { B = TR[k + 1]; m = 0.5 - d1 / 840; } else if (k > 0 && d0 < 420) { B = TR[k - 1]; m = 0.5 - d0 / 840; } m = Math.round(clamp(m, 0, 0.5) * 16) / 16;
    const esc = J.escuro, cc = A.ceu.map((c, i) => { let v = m ? C.mix(c, B.ceu[i], m) : C.of(c); return C.hex(v); }), nv = C.of(cc[3]); F.nev = { c: nv, n0: lerp(A.nev[1], B.nev[1], m), n1: lerp(A.nev[2], B.nev[2], m) };
    if (hor < -4) return; g.gradV(hor - 122, hor + 2, cc, { steps: 16 }); if (hor > 122) g.rect(0, 0, W, hor - 121, cc[0]); const ox = cam.ang * cam.f, nu = A.nuv === 2 || (B.nuv === 2 && m > 0.2) ? 2 : 1;
    if (nu === 1) { const sx = W / 2 - (cam.ang + 0.62) * cam.f; if (k < 3 || k > 3) { g.disc(sx, hor - 52, 30, '#fff4c8', { blend: 'add', alpha: 0.16 }); g.disc(sx, hor - 52, 20, '#fff4c8', { blend: 'add', alpha: 0.2 }); g.disc(sx, hor - 52, 12, '#fffbe4'); } g.layer(art('nuvens'), ox * 0.9 + J.t * 0.04, hor - 74, { alpha: 0.85 }); } else { g.layer(art('nuvensChuva'), ox * 0.8 + J.t * 0.16, hor - 84 - 10, { alpha: clamp(J.escuro * 1.3, 0, 1) }); }
    if (J.arco > 0) { const ax = W / 2 - U.angDiff(cam.ang, J.arcoA) * cam.f * -1, cs = ['#ff7a70', '#ffb060', '#ffe880', '#90e890', '#80b8ff', '#b890f0']; for (let i = 0; i < 6; i++) g.ring(ax, hor + 26, 118 - i * 4, 4, cs[i], 0.34 * J.arco); }
    const h1 = art(A.hor), h2 = art(B.hor); g.layer(h1, ox, hor - h1.h + 2, {}); if (m > 0.02 && h1 !== h2) g.layer(h2, ox + 90, hor - h2.h + 2, { alpha: m });
  }
  function mundo(g) {
    const c = J.c, cs = J.vis === undefined ? c.s : J.vis, t = J.t; lista = []; ceu(g); const n1 = F.nev.n1;
    // o chão. No viaduto, a cidade fica lá embaixo e a pista é vazada
    const T2 = TR[2], via = cs > T2.s0 - 1500 && cs < T2.s1 + 100; F.zb.fill(1e9); if (via) { const dz = 150 * U.smooth((cs - T2.s0 - 60) / 1100) * U.smooth((T2.s1 - 60 - cs) / 1000); J.dz = dz; F.plano(cam, M.fundo, dz + 0.01, { c: F.nev.c, n0: F.nev.n0 * 1.1, n1: n1 * 1.35 }, 1); } else J.dz = 0;
    // prédios lá embaixo e a beirada quebrada aparecem por trás da pista
    const alto = cam.z > 130, faces = (q, zb) => { for (const f of q.faces) if (!f.alto || alto) F.poli(cam, zb ? f.P.map((v, i) => (i % 5 === 2 ? v + zb : v)) : f.P, f.P.length / 5, f.b, f); };
    if (J.p0 === undefined || M.pol[J.p0] === undefined) J.p0 = 0; while (J.p0 < M.pol.length - 1 && M.pol[J.p0].s0 < cs - 460) J.p0++;
    const baixo = []; for (let i = J.p0; i < M.pol.length; i++) { const q = M.pol[i]; if (q.s0 > cs + n1 + 60) break; const a = (q.x0 - cam.x) * cam.si - (q.y0 - cam.y) * cam.co, b = (q.x1 - cam.x) * cam.si - (q.y1 - cam.y) * cam.co, d = max(a, b); if (d < 6 || min(a, b) > n1) continue; const fundo = q.faces[0].P[12] < -40; if (fundo) { baixo.push([d, q]); continue; } const al = ((n1 - min(a, b)) / 190) * 16; bota(d, () => { if (al < 16) for (const f of q.faces) f.al = al | 0; faces(q); if (al < 16) for (const f of q.faces) f.al = 16; }); }
    if (baixo.length) { baixo.sort((a, b) => b[0] - a[0]); for (const [, q] of baixo) { const alta = q.faces[1].P[2] + 150 - J.dz > 40; for (const fc of q.faces) fc.zb = alta; faces(q, 150 - J.dz); for (const fc of q.faces) fc.zb = false; } }
    if (cs > RP.a - 1500 && cs < RP.c + 40) { const a = per.em(RP.c - 14, -112), b = per.em(RP.c - 14, 112), lb = art('laje2'); F.poli(cam, [a[0], a[1], 0, 0, 0, b[0], b[1], 0, lb.w, 0, b[0], b[1], -34, lb.w, lb.h, a[0], a[1], -34, 0, lb.h], 4, lb, { luz: 190 }); }
    const caindo = J.est === 'queda' && c.z < 0; if (caindo) possante(g); F.chao(cam, mapa, via ? null : M.fundo, art('agua'), t);
    // rampa
    if (cs > RP.a - 1400 && cs < RP.b + 130) { const p0 = per.em(RP.a, -104), p1 = per.em(RP.a, 104), q0 = per.em(RP.b, -104), q1 = per.em(RP.b, 104), b = art('rampa'), d = F.proj(cam, (q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2, 0); if (d) bota(d.d + 4, () => F.poli(cam, [q0[0], q0[1], RP.h, 0, 0, q1[0], q1[1], RP.h, b.w, 0, p1[0], p1[1], 0, b.w, b.h, p0[0], p0[1], 0, 0, b.h], 4, b, { dois: true })); }
    marcas(g);
    // onda do buzinaço rente ao chão
    if (J.onda > 0) for (let k = 0; k < 4; k++) { const R = J.onda * 26 - k * 74, larg = 26 - k * 4; if (R < 24) continue; const cor = ['#ffffff', '#ffe070', '#ff9a30', '#ff5a40'][k], pt = []; for (let i = -14; i <= 14; i++) { const an = cam.ang + (i / 14) * 1.45, a = F.proj(cam, c.x + sen(an) * R, c.y - cos(an) * R, 6), b = F.proj(cam, c.x + sen(an) * (R + larg), c.y - cos(an) * (R + larg), 6 + larg * 0.7); pt.push(a && b ? [a, b] : null); } for (let i = 1; i < pt.length; i++) if (pt[i] && pt[i - 1]) { const [a, b] = pt[i - 1], [d, e] = pt[i]; g.poly([[a.x, a.y], [b.x, b.y], [e.x, e.y], [d.x, d.y]], cor, { blend: 'add', alpha: 0.5 * (1 - J.onda / 46) + 0.12 }); g.line(b.x, b.y, e.x, e.y, cor); } }
    // enfeites e itens
    for (let i = J.i0; i < M.obj.length; i++) { const o = M.obj[i]; if (o.s > cs + n1 + 40) break; if ((!o.n && !o.fn) || J.q.has(o)) continue; if (o.portico) { const e = 1 / (1 / o.portico); spr(o.b, o.x, o.y, 0, e, null); continue; } const b = o.fn ? o.fn(t + (o.s | 0)) : o.b; spr(b, o.x, o.y, o.z, o.e, o.flip ? FLIP : null); }
    for (let k = 1; k < 6; k++) { const s = TR[k].s0; if (s < cs - 100 || s > cs + n1) continue; const p = per.em(s, 0), b = art('portal')[J.batido >= k ? 1 : 0]; spr(b, p[0], p[1], 0, 340 / (2 * (min(TR[k].meia, TR[k - 1].meia) + 30)), null); }
    const it = (q, x, y) => { const p = spr(KA.item.get(q.k === 'fig' ? 'figurinha' : q.k, t + (q.s >> 4)), x, y, q.z + sen(t * 0.07 + q.s) * 1.4 + (q.cai ? sen(q.cai * Math.PI) * 26 : 0), q.k === 'vale' ? 1.25 : 1.05, null); if (p && p.d < 760) sombraDe(x, y, 6, 2, 0.28); };
    for (let i = J.j0; i < M.itens.length; i++) { const q = M.itens[i]; if (q.s > cs + 1050) break; if (!J.q.has(q)) it(q, q.x, q.y); } for (const q of J.item) { const p = per.em(q.s, q.t); it(q, p[0], p[1]); }
    // fios entre os postes do bairro
    for (const [a, b] of M.fios) if (b > cs - 60 && a < cs + 1000) for (const dt of [-9, 0, 9]) { let q = null; for (let i = 0; i <= 5; i++) { const e = per.em(lerp(a, b, i / 5), 106 + dt), p = F.proj(cam, e[0], e[1], 116 - sen((i / 5) * Math.PI) * 9); if (q && p && q.d > 20 && abs(p.x) < 900) { const x0 = q.x, y0 = q.y, x1 = p.x, y1 = p.y; bota(p.d, () => g.line(x0, y0, x1, y1, '#38304a', 0.75)); } q = p; } }
    for (const o of J.tra) pintaCarro(o); for (const a of J.at) a.pinta(t);
    for (const o of J.obs) { const p = per.em(o.s, o.t); if (o.k === 'melancia') { spr(art('melancia')[(o.gira * 1.6 | 0) % 6], p[0], p[1], o.z + 9, 1.5, null); sombraDe(p[0], p[1], 10, 4, 0.35); } else spr(art(o.k), p[0], p[1], o.z, 1.5, null); }
    // por onde passar na fileira de cones
    for (const v of J.lim && J.lim.est === 'cones' && J.lim.mostra ? J.vaos.concat([{ s: J.lim.s - 50, t: -96 + J.lim.vao * 64 }]) : J.vaos) { const p = per.em(v.s, v.t), q = F.proj(cam, p[0], p[1], 6); if (q && q.d < 700 && q.d > 40) bota(q.d + 1, () => { const s = clamp(q.s * 9, 3, 12), y = q.y - ((t >> 2) % 3) * s * 0.3; g.poly([[q.x, y], [q.x - s, y - s], [q.x - s * 0.4, y - s], [q.x - s * 0.4, y - s * 2], [q.x + s * 0.4, y - s * 2], [q.x + s * 0.4, y - s], [q.x + s, y - s]], '#50f090'); }); }
    for (const p of J.tiro) { const q = per.em(p.s, p.t); spr(art('multinha'), q[0], q[1], p.z, 1.15, { sx: 0.35 + abs(cos(p.n * 0.14 + p.fase)) * 0.65 }); sombraDe(q[0], q[1], 9, 3, 0.3); }
    if (J.lim) { const L = J.lim, r = pintaCarro(L, 'limo'); if (r) { const [p, rel, e, dir] = r, zx = e[0] - sen(dir) * 14, zy = e[1] + cos(dir) * 14, q = F.proj(cam, zx, zy, 33); if (q && q.d > 14) { const n = L.pose, b = F.catraca(L.est === 'corre' && n === 'ri' ? 'ri' : n, (t >> 3) & 1); bota(p.d - 0.4, () => F.blit(b, q.x + (L.tremo > 0 ? ((t >> 1) & 1) * 2 - 1 : 0), q.y, q.s / 1.3, q.d, { al: q.d < (J.dist || 128) - 22 ? 6 : 16, tinta: L.inv > 60 && (t >> 1) & 1 ? ['#ffffff', 0.6] : undefined })); } if (L.est === 'cones' && L.linhas === 0) balaoDe(p, 'CONE É DE GRAÇA!', 78); else if (L.est === 'multas' && L.linhas === 0) balaoDe(p, 'MULTADO! MULTADO!', 78); } }
    // partículas
    for (const p of J.pt) { const q = F.proj(cam, p.x, p.y, p.z); if (!q || q.x < -40 || q.x > W + 40 || q.d > 1100) continue; bota(q.d - 3, () => pinta1(g, p, q)); }
    if (!caindo && J.est !== 'some') bota(J.dist || 128, () => possante(g));
    lista.sort((a, b) => b[0] - a[0]); for (const q of lista) q[1](g);
  }
  /* desenhos que só aparecem mais adiante: feitos aos poucos durante a contagem (nada se mexe nessa hora) */
  // arte adiada: anda um pedacinho por quadro, sem estourar o tempo do quadro
  let tarde = null, meio = null;
  function adianta(ms, parado) {
    if (!tarde) { tarde = F.depois(J.tr); tarde.fila.push(...['pao', 'figurinha'].map(n => () => { KA.item.frames(n); }), ...[['bia', 'normal'], ['bia', 'susto'], ['bia', 'grito'], ['kinhu', 'susto'], ['catraca', 'bravo']].flatMap(([w, e]) => [0, 1].map(k => () => { KA.portrait(w, e, k, 28); })), ...[1, 2, 3, 4].map(k => () => { maisN(tempoDe(k) / 60); }), () => { lugar(true); }, () => { lugar(false); }, ...[['catraca', 'normal'], ['kinhu', 'bravo'], ['catraca', 'bravo'], ['bia', 'grito'], ['kinhu', 'malandro'], ['catraca', 'serio'], ['kinhu', 'susto']].flatMap(([w, e]) => [0, 1].map(k => () => { KA.portrait(w, e, k); }))); }
    const L = tarde.fila, t = performance.now(); if (tarde.parado.length && (parado ? J.t % 3 === 0 : !L.length && J.t % 40 === 0)) { tarde.parado.shift()(); return; }
    while (L.length && performance.now() - t < ms) { if (meio) { if (meio.next().done) { meio = null; L.shift(); } } else { const r = L[0](); if (r && r.next) meio = r; else L.shift(); } }
  }
  const FLIP = { flip: true };
  function pinta1(g, p, q) {
    const k = p.t / p.vida, s = q.s, r = max(0.6, p.tam * s), c = p.cs ? p.cs[min(p.cs.length - 1, (k * p.cs.length) | 0)] : p.c;
    switch (p.k) { case 'faisca': { const a = F.proj(cam, p.x - p.vx * 1.6, p.y - p.vy * 1.6, p.z - p.vz * 1.6); if (a) g.line(a.x, a.y, q.x, q.y, k < 0.4 ? '#ffffff' : c); break; } case 'gota': g.rect(q.x, q.y, max(1, r * 0.4), max(1, r * 0.6), c, 0.85); break; case 'caco': g.rect(q.x - r / 2, q.y - r / 2, max(1, r), max(1, r * 0.8), c); break; case 'brilho': { const w = max(1, Math.round(3 * sen(Math.PI * k))); g.line(q.x - w, q.y, q.x + w, q.y, c); g.line(q.x, q.y - w, q.x, q.y + w, c); break; } case 'bmp': if (p.vida - p.t > 10 || p.t & 1) g.sprEx(p.b, q.x, q.y, { s: s / p.e, rot: p.rot }); break; default: g.disc(q.x, q.y, r, c, { alpha: p.a * (1 - k), dither: 0.6 }); }
  }
  function andaPart() { const L = J.pt; let n = 0; for (const p of L) { if (++p.t >= p.vida) continue; p.vz -= p.g; p.x += p.vx; p.y += p.vy; p.z += p.vz; p.vx *= p.arr; p.vy *= p.arr; if (p.z < 0 && p.k !== 'disco') { p.z = 0; p.vz *= -0.4; } p.tam = max(0.4, p.tam + p.cres); if (p.vr) p.rot += p.vr; L[n++] = p; } L.length = n; }
  // riscos de pneu no asfalto
  function marcas(g) { const ul = {}; for (const m of J.marca) { if (!m) { ul[-15] = ul[15] = null; continue; } const q = F.proj(cam, m[0], m[1], 0), a = ul[m[2]]; if (q && a && q.d < 700) { const k = clamp(1 - (J.t - m[3]) / 220, 0, 1) * 0.6; if (k > 0) { g.line(a.x, a.y, q.x, q.y, '#1c1428', k); if (q.s > 0.7) { g.line(a.x + 1, a.y, q.x + 1, q.y, '#1c1428', k); g.line(a.x + 2, a.y, q.x + 2, q.y, '#1c1428', k); } } } ul[m[2]] = q; } }
  function possante(g) {
    const c = J.c, p = F.proj(cam, c.x, c.y, c.z); if (!p) return; const cai2 = J.est === 'queda' || J.est === 'guincho', s0 = (p.s / F.EC) * (1 + max(0, c.z - 8) * 0.0042), s = abs(s0 - 1) < 0.045 ? 1 : s0, giro = U.angDiff(cam.ang, c.ang + c.dv) / DEG, i = F.giroI(giro), q = J.est === 'abre' ? 1 : abs(c.vf) > 0.4 ? U.mod(Math.floor(c.gira), 3) : (J.t >> 4) & 1, b = F.carroQ(i, q), morto = J.est === 'morre' || J.est === 'perde';
    p.x = Math.round(p.x); p.y = Math.round(p.y); J.px = p.x; J.py = p.y; J.esc = s; const h = piso(c.s, c.t); if (h !== null && c.z > -1) { const sz = F.proj(cam, c.x, c.y, h); if (sz) { const k = clamp(1 - (c.z - h) / 130, 0.3, 1); g.oval(sz.x, sz.y - 2, 37 * k * sz.s / 1.8, 9 * k * sz.s / 1.8, '#1c1230', { alpha: 0.45 * k }); } }
    const pisca = c.inv > 0 && c.inv < 86 && (J.t >> 2) & 1 && !morto; const y = p.y - Math.round(max(-3, c.qx * 0.8) * s);
    if (pisca && !cai2) { g.sprEx(b, p.x, y, { s, alpha: 0.5 }); return; } /* fica translúcido: num carro deste tamanho, sumir parece defeito */
    if (cai2 && c.z < 0) { g.sprEx(b, p.x, p.y, { s: s * clamp(1 + c.z / 260, 0.2, 1), rot: J.n * 0.05 }); return; }
    // reflexo no asfalto molhado
    if (J.mol > 0.2 && !c.ar) g.sprEx(b, p.x, p.y + 3, { sx: s, sy: s * 0.42, flipY: true, alpha: 0.26 * J.mol });
    if (J.est === 'guincho') { const t2 = art('gancho'), gy = p.y - 78 * s; g.rect(p.x - 1, 0, 2, max(0, gy - 90), '#20141c'); g.sprEx(b, p.x, p.y, { s, rot: sen(J.t * 0.07) * 0.07 }); g.spr(t2, p.x, gy + 14); return; }
    F.blit(b, p.x, y, s, 1); const lx = v => p.x + (v[0] - b.ox) * s, ly = v => y + (v[1] - b.oy) * s;
    if (c.freio && i > 1 && i < F.GIROS.length - 2) for (const v of b.lan) g.disc(lx(v), ly(v), 6 * s, '#ff3828', { blend: 'add', alpha: 0.65 }); if (J.mol > 0.3 || J.escuro > 0.4) farois(g, c);
    if (J.mol > 0.3) for (const v of b.lan) for (let k = 0; k < 10; k++) g.rect(lx(v) - 2, p.y + 2 + k * 2, 4, 1, c.freio ? '#ff6050' : '#c03848', 0.5 * J.mol * (1 - k / 10));
    if (c.nit > 0 || c.mini > 0) { const n = c.nit > 0, ex = lx(b.esc), ey = ly(b.esc), r = (n ? 7.5 : 5) * s * (0.8 + 0.4 * rd()), K = n ? ['#ff5a18', '#ff8a28', '#ffd850'] : ['#2858e0', '#4a90ff', '#a8e4ff']; g.disc(ex, ey, r * 2.4, K[0], { blend: 'add', alpha: 0.3 }); for (let i = 0; i < 5; i++) { const an = (i / 5) * TAU + J.t * 0.7, q = r * (1.3 + rd() * 0.9); g.poly([[ex + cos(an - 0.5) * r * 0.8, ey + sen(an - 0.5) * r * 0.8], [ex + cos(an) * q, ey + sen(an) * q], [ex + cos(an + 0.5) * r * 0.8, ey + sen(an + 0.5) * r * 0.8]], K[1]); } g.disc(ex, ey, r, K[1]); g.disc(ex, ey, r * 0.68, K[2]); g.disc(ex, ey, r * 0.36, '#ffffff'); }
    if (c.dr && c.drT > 40) { const cor = c.drT > 85 ? '#ff8a30' : '#60c0ff'; for (const v of b.rod) g.disc(lx(v), ly(v), (5 + (J.t & 3)) * s, cor, { blend: 'add', alpha: 0.6 }); }
  }
  // facho dos faróis na pista (só na chuva)
  function farois(g, c) { for (const d of [-13, 13]) { const a = ponto(c, 34, d), P = [[60, 14], [170, 34], [300, 56]]; const A2 = F.proj(cam, a[0], a[1], 0); if (!A2) return; let e0 = [A2.x - 6, A2.y], e1 = [A2.x + 6, A2.y]; P.forEach(([f, w], i) => { const p = ponto(c, 34 + f, d * 1.3 - w / 2), q = ponto(c, 34 + f, d * 1.3 + w / 2), u = F.proj(cam, p[0], p[1], 0), v = F.proj(cam, q[0], q[1], 0); if (!u || !v) return; g.poly([e0, e1, [v.x, v.y], [u.x, u.y]], '#fff0b0', { blend: 'add', alpha: [0.16, 0.11, 0.06][i] * J.escuro }); e0 = [u.x, u.y]; e1 = [v.x, v.y]; }); } }
  /* chuva: riscos, gotas na lente e o limpador que passa na tela */
  function chuva(g) {
    const k = J.mol; if (k > 0.05) { const c = J.c, v = c.vs / VM, n = (70 * k) | 0; for (let i = 0; i < n; i++) { const x = rd() * W, y = rd() * H, a = (x - W / 2) / W, l = 7 + rd() * 9; g.line(x, y, x + a * (6 + v * 18) - c.st * 2, y + l, '#b8cce8', 0.32 + 0.2 * rd()); } for (let i = 0; i < 16 * k; i++) { const y = cam.hor + 18 + Math.pow(rd(), 1.6) * (H - cam.hor - 18), x = rd() * W; g.rect(x, y, 1 + (y > 140 ? 1 : 0), 1, '#dcecff', 0.7); } g.colorMath('#2a3a60', 'sub', 0.1 * k); }
    if (J.gotas.length) { const fb = g.fb; for (const d of J.gotas) { const r = d.r | 0, X = d.x | 0, Y = d.y | 0; for (let j = r; j >= -r; j--) for (let i = -r; i <= r; i++) { const q = i * i + j * j; if (q > r * r) continue; const x = X + i, y = Y + j; if (x < 0 || y < 0 || x >= W || y >= H) continue; const sx = clamp(X - (i * 2.4 | 0), 0, W - 1), sy = clamp(Y - (j * 2.6 | 0) - r * 3, 0, H - 1); fb[y * W + x] = q > (r - 1) * (r - 1) ? g.mixPx(fb[sy * W + sx], j < 0 ? 0xffffffff : 0xff402818, 90) : fb[sy * W + sx]; } if (r > 1) g.px(X - (r >> 1), Y - (r >> 1), '#ffffff'); } }
    if (J.limpa >= 0) { const a = lerp(-1.28, 1.28, U.smooth(J.limpa / 24)) * J.limpaL, px = W / 2, py = H + 40, si = sen(a), co = cos(a); for (let i = 0; i < 4; i++) g.line(px + si * 60 + i, py - co * 60, px + si * 236 + i, py - co * 236, i === 0 ? '#4a4660' : '#14101e'); g.line(px + si * 56 + 5, py - co * 56, px + si * 236 + 5, py - co * 236, '#e8f4ff', 0.4); }
  }
  function andaChuva() {
    const alvo = J.chuva ? 1 : 0; J.mol += clamp(alvo - J.mol, -0.004, 0.009); J.escuro += clamp(alvo - J.escuro, -0.006, 0.02); if (J.mol > 0.02 && !J.somChuva) J.somChuva = KA.audio.loop('rain', { vol: 0 }); if (J.somChuva && J.t % 6 === 0) J.somChuva.set({ vol: 0.5 * J.mol });
    if (J.mol > 0.2) { if (J.chuva && FX.rnd() < 0.13 * J.mol) J.gotas.push({ x: FX.rnd() * W, y: 24 + FX.rnd() * (H - 40), r: 1.6 + FX.rnd() * 3.6, v: FX.rnd() * 0.3 }); if (J.chuva && J.t % 520 === 200) { FX.flash('#c8d8ff', 20, 0.3); J.trovao = 40; } if (J.trovao > 0 && --J.trovao === 0) sfx('thunder', { vol: 0.8 }); }
    for (const d of J.gotas) { d.y += d.v; d.v += 0.004 * d.r; } if (J.limpa < 0) { if (J.gotas.length > 16 || (J.mol > 0.3 && J.t % 170 === 0)) { J.limpa = 0; J.limpaL = -(J.limpaL || 1); sfx('slide', { vol: 0.25 }); } } else { const a = lerp(-1.28, 1.28, U.smooth(J.limpa / 24)) * J.limpaL; J.gotas = J.gotas.filter(d => abs(Math.atan2(d.x - W / 2, H + 40 - d.y) - a) > 0.16); if (++J.limpa > 24) J.limpa = -1; } J.gotas = J.gotas.filter(d => d.y < H + 8); while (J.gotas.length > 34) J.gotas.shift();
    if (J.arcoL && J.mol < 0.5) J.arco = min(1, J.arco + 0.008); if (J.tr === 3 && !J.chuva && J.c.s > TR[3].s1 - 1200 && !J.arcoL) { J.arcoL = 1; J.arcoA = J.c.dir + 0.5; } if (J.tr > 3 && J.c.s > TR[4].s0 + 900) { J.arcoL = 0; J.arco = max(0, J.arco - 0.01); }
  }

  /* =======================================================
     8. PAINEL
     ======================================================= */
  function painel(g) {
    const c = J.c, t = J.t, L = J.lim, O = { outline: true }; UI.hud(g, { clock: false });
    // estresse = buzinaço
    { const k = clamp(G.stress / 100, 0, 1), cheio = k >= 1; g.rect(5, 24, 56, 8, PAL.out); g.rect(6, 25, 54, 6, '#4a4460'); for (let i = 0; i < Math.round(52 * k); i++) g.rect(7 + i, 26, 1, 4, cheio && (t >> 2) & 1 ? '#ffffff' : C.mix(C.mix('#48c058', '#ffd040', min(1, (i / 52) * 2)), '#e23040', clamp((i / 52) * 2 - 1, 0, 1))); g.text(cheio ? I.label('c') + ' = BUZINAÇO!' : 'ESTRESSE', 65, 25, cheio ? ((t >> 3) & 1 ? '#ffffff' : '#ffbf30') : '#c8ccd8', O); }
    for (let i = 0; i < J.cafe; i++) g.sprEx(KA.item.get('cafe', t), 13 + i * 13, 43, { s: 0.8 }); if (J.cafe && J.t % 240 < 70 && c.nit <= 0) g.text('▲', 13 + J.cafe * 13, 40, '#ffe49a', O);
    // relógio da corrida
    if (J.tr < 5 || J.mais) { const n = Math.ceil(max(0, J.tempo) / 60), pouco = n <= 10 && J.tr < 5, y = 3, w = 54; if (J.tr < 5) { g.rect(W / 2 - w / 2, y, w, 25, PAL.out); g.rect(W / 2 - w / 2 + 1, y + 1, w - 2, 23, pouco && (t >> 3) & 1 ? '#8a1420' : '#1c1430'); g.rect(W / 2 - w / 2 + 1, y + 1, w - 2, 8, pouco ? '#c02838' : '#3a2c5a'); g.text('TEMPO', W / 2, y + 1, '#ffe49a', { align: 'center', shadow: null }); g.text(String(n), W / 2, y + 9, pouco ? '#ffb0a0' : '#ffffff', { align: 'center', scale: 2, shadow: null }); } if (J.mais) { const m = J.mais, k = clamp(m.t / 60, 0, 1), b = maisN(m.n); g.sprEx(b, W / 2, lerp(132, 18, E.inCubic(k)), { s: k < 0.2 ? lerp(3, 1.2, k * 5) : lerp(1.2, 0.3, E.inCubic((k - 0.2) / 0.8)), rot: (1 - min(1, k * 5)) * -0.6 }); if (++m.t > 60) { J.mais = null; J.pisca = 14; } } }
    if (J.pisca > 0) { J.pisca--; g.frame(W / 2 - 29, 1, 58, 29, '#90f0a8'); }
    // velocímetro
    { const v = max(0, c.vs) * KMH, x = W - 34, y = H - 12, n = 13; for (let i = 0; i <= n; i++) { const a = -2.5 + (i / n) * 3.0 + 0.4 - 0.5, on = v / 135 > i / n, cs = i < 6 ? '#48d070' : i < 9 ? '#ffd040' : '#ff5a40'; const px = x + sen(a + 0.55) * 26, py = y - cos(a + 0.55) * 24; g.rect(px - 2, py - 2, 5, 5, PAL.out); g.rect(px - 1, py - 1, 3, 3, on ? cs : '#4a4460'); } g.text(String(Math.round(v)), x, y - 17, c.nit > 0 ? '#ffb060' : '#ffffff', { align: 'center', scale: 2, outline: true }); g.text('KM/H', x, y - 1, '#c8ccd8', { align: 'center', outline: true }); }
    gps(g);
    // posição na corrida contra a limusine
    if (L && J.est === 'corre') { const p1 = c.s > L.s, m = Math.round(abs(c.s - L.s) / 10); g.sprEx(lugar(p1), W / 2 - 20, 15, { s: 1 }); g.text((p1 ? '+' : '-') + m + ' M', W / 2 + 4, 9, p1 ? '#90f0a8' : '#ffb0a0', O); const q = clamp((CHEGADA - c.s) / (CHEGADA - TR[5].s0), 0, 1); g.rect(W / 2 - 31, 28, 62, 5, PAL.out); g.rect(W / 2 - 30, 29, 60, 3, '#4a4460'); g.rect(W / 2 - 30, 29, 60 * (1 - q), 3, '#ffbf30'); const ql = clamp((L.s - TR[5].s0) / (CHEGADA - TR[5].s0), 0, 1); g.rect(W / 2 - 30 + 60 * ql - 1, 27, 3, 7, '#b070f0'); g.rect(W / 2 - 30 + 60 * (1 - q) - 1, 27, 3, 7, '#80d0ff');
      if (!UI.radios.length && !UI.banners.length && L.est !== 'chega') { g.text('SR. CATRACA', W / 2, 37, L.inv > 60 && (t >> 1) & 1 ? '#ffffff' : '#e0c0ff', { align: 'center', outline: true }); const n = L.max, w = 11, x0 = W / 2 - (n * w) / 2; for (let i = 0; i < n; i++) { g.rect(x0 + i * w, 47, w, 8, PAL.out); g.rect(x0 + i * w + 1, 48, w - 2, 6, i < L.hp ? (L.reserva ? '#ff7030' : '#b070f0') : '#3a3450'); if (i < L.hp) g.rect(x0 + i * w + 1, 48, w - 2, 2, L.reserva ? '#ffc060' : '#e0b8ff'); } } }
    // seta de curva forte
    if (J.est === 'corre') for (const q of M.curvas) if (q.forte && c.s > q.s0 - 430 && c.s < q.s0 + 30 && !UI.radios.length) { const x = W / 2 + q.l * 4, on = (t >> 3) % 3; for (let i = 0; i < 3; i++) { const cx = x + (i - 1) * 15 * q.l, y = 46, k = i <= on; g.poly([[cx - 6 * q.l, y - 9], [cx, y - 9], [cx + 8 * q.l, y], [cx, y + 9], [cx - 6 * q.l, y + 9], [cx + 2 * q.l, y]], '#20141c'); g.poly([[cx - 4 * q.l, y - 7], [cx, y - 7], [cx + 6 * q.l, y], [cx, y + 7], [cx - 4 * q.l, y + 7], [cx + 3 * q.l, y]], k ? '#ffd040' : '#8a6a30'); } }
    // motoboy chegando por trás
    for (const o of J.tra) if (o.tipo === 'moto' && !o.voo && c.s - o.s > 60 && c.s - o.s < 420) { const dx = (o.t - c.t) * 1.5, x = clamp(W / 2 + (dx < 0 ? min(dx, -64) : max(dx, 64)), 80, W - 80), y = H - 22 + ((t >> 3) & 1); /* nunca em cima do Possante */ g.poly([[x, y - 12], [x + 11, y + 6], [x - 11, y + 6]], '#20141c'); g.poly([[x, y - 9], [x + 8, y + 4], [x - 8, y + 4]], (t >> 3) & 1 ? '#ff5a40' : '#ffbf30'); g.text('!', x, y - 4, '#20141c', { align: 'center', shadow: null }); }
    if (c.contra > 40 && (t >> 4) & 1) g.text('CONTRAMÃO! VOLTE!', W / 2, 60, '#ff6a50', { align: 'center', outline: true, scale: 2 });
    // dica de botão
    if (J.dica) { const d = J.dica; d.n++; const k = min(1, d.n / 10, (d.t - d.n) / 10), lab = { lr: '◄ ►', up: '▲', a: I.label('a'), b: I.label('b'), c: I.label('c') }[d.k], w = KA.font.width(lab) + 8 + 6 + KA.font.width(d.txt), x = (W - w) / 2, y = H - 18 + (1 - k) * 24 - (J.sobe = lerp(J.sobe || 0, UI.toasts.length ? 22 : 0, 0.2)); UI.box(g, x - 7, y - 4, w + 14, 20, 'escuro'); UI.key(g, lab, x, y - 1, (d.n >> 4) & 1); g.text(d.txt, x + w - KA.font.width(d.txt), y + 2, '#ffffff'); if (d.n >= d.t) J.dica = null; }
    // foto da multa
    if (J.foto > 0) { J.foto--; const k = min(1, (150 - J.foto) / 14, J.foto / 14); g.sprEx(art('foto'), 58, lerp(-60, 104, E.outBack(k)), { rot: -0.1, s: 0.92 }); if (k >= 1) g.text(J.fotoM, 58, 146, '#ffffff', { align: 'center', outline: true }); }
    for (const p of J.papel) { p.t++; const a = min(1, p.t / 9), f = clamp((p.vida - p.t) / 16, 0, 1); g.sprEx(art('multa'), p.x + (1 - f) * 200 * (p.rot > 0 ? 1 : -1), p.y + p.t * 0.08 - (1 - f) * 60, { s: lerp(2.6, 1, E.outCubic(a)), rot: p.rot + sen(p.t * 0.2) * 0.04 + (1 - f) * 2 }); } J.papel = J.papel.filter(p => p.t < p.vida);
    if (J.suco > 0) { J.suco--; const k = J.suco, r = U.rng(11), cai = max(0, 90 - k); for (let i = 0; i < 7; i++) { const b = art('suco')[i % 3], x = 34 + r() * (W - 68), y = 60 + r() * 96, q = 0.7 + r() * 0.6, a = min(1, k / 26), e = min(1, cai / 5); g.sprEx(b, x, y + cai * (0.1 + 0.25 * r()), { s: q * (0.5 + 0.5 * e), rot: r() * 0.8 - 0.4, alpha: a * 0.9 }); } if (J.sucoTxt && k > 14) g.text(J.sucoTxt, W / 2, 104 - min(10, cai * 0.4), '#ffffff', { align: 'center', outline: true }); }
    if (J.conta) { const q = J.conta, k = clamp(q.t / 48, 0, 1), b = UI.big(q.txt, { h: q.txt.length > 1 ? 40 : 54, th: 0.27, lw: 2, fill: q.txt.length > 1 ? ['#ffffff', '#c0ffb0', '#40d070'] : ['#ffffff', '#ffe070', '#ff8130'], ext: ['#5a1a4a', '#2a0a30'] }); g.sprEx(b, W / 2, 84, { s: k < 0.25 ? lerp(4, 1, E.outCubic(k * 4)) : 1 + (k - 0.25) * 0.15, rot: (1 - min(1, k * 4)) * 0.8, alpha: k > 0.8 ? (1 - k) * 5 : 1 }); }
  }
  // letras grandes que faltam na fonte: "+45" e "1º"
  const GD = new Map(), grande = (k, fn) => { let b = GD.get(k); if (!b) GD.set(k, (b = fn())); return b; };
  const maisN = n => grande('+' + n, () => { const a = UI.big(String(n), { h: 24, th: 0.28, fill: ['#ffffff', '#c0ffb0', '#40d070'], ext: ['#0a4a2a'] }), m = 24, b = new KA.Bmp(a.w + m, a.h, (a.w + m) / 2, a.h / 2), y = (a.h >> 1) - 1; for (const [d, c] of [[3, '#0a4a2a'], [2, '#20141c'], [0, null]]) for (const [x, yy, w, h] of [[4, y - 3, 17, 6], [9, y - 8, 6, 17]]) { if (c) b.roundRect(x - 2, yy - 2 + (d === 3 ? 2 : 0), w + 4, h + 4, 2, c); else b.gradV(x, yy, w, h, h > 8 ? ['#ffffff', '#c0ffb0', '#40d070'] : ['#d8ffd0', '#a0f0a0'], { steps: 6 }); } b.paste(a, m - 2 + (a.ox || 0) * 0, 0); return b; });
  const lugar = p1 => grande(p1 ? '1º' : '2º', () => { const o = { h: 20, th: 0.27, fill: p1 ? ['#ffffff', '#ffe070', '#f0a020'] : ['#ffffff', '#c0d0f0', '#7888b8'], ext: ['#3a1a4a'] }, a = UI.big(p1 ? '1' : '2', o), z = UI.big('O', Object.assign({}, o, { h: 9, th: 0.3 })), b = new KA.Bmp(a.w + z.w - 9, a.h, (a.w + z.w - 9) / 2, a.h / 2); b.paste(z, a.w - 9, 0); b.paste(a, 0, 0); return b; });
  // GPS: a rua em volta do carro, com a frente para cima
  function gps(g) {
    const c = J.c, x = 6, y = H - 58, w = 52, h = 52, e = 0.021, si = sen(cam.ang), co = cos(cam.ang), cx = x + w / 2, cy = y + h - 13, P = (s, t) => { const p = per.em(s, t), dx = p[0] - c.x, dy = p[1] - c.y; return [cx + (dx * co + dy * si) * e, cy - (dx * si - dy * co) * e]; };
    g.rect(x - 1, y, w + 2, h, PAL.out); g.rect(x, y - 1, w, h + 2, PAL.out); g.rect(x, y, w, h, '#1c4a44'); g.clip(x, y, w, h); for (let i = 0; i < 6; i++) { g.rect(x + i * 10 - ((c.x * e) | 0) % 10, y, 1, h, '#28605a'); g.rect(x, y + i * 10 - ((c.y * e) | 0) % 10, w, 1, '#28605a'); }
    for (const [d, cor] of [[2, '#0c2a28'], [1, '#f4ecd8']]) { let a = null; for (let s = max(0, c.s - 700); s <= min(per.len, c.s + 2500); s += 80) { const p = P(s, 0); if (a) for (let i = -d; i <= d; i++) { g.line(a[0] + i, a[1], p[0] + i, p[1], cor); if (d > 1) g.line(a[0], a[1] + i, p[0], p[1] + i, cor); } a = p; } }
    for (let k = 1; k < 6; k++) if (TR[k].s0 > c.s) { const p = P(TR[k].s0, 0); g.rect(p[0] - 2, p[1] - 2, 5, 5, '#20141c'); g.rect(p[0] - 1, p[1] - 1, 3, 3, (J.t >> 4) & 1 ? '#ff5a40' : '#ffbf30'); break; } if (J.tr === 5) { const p = P(CHEGADA, 0); g.rect(p[0] - 2, p[1] - 2, 5, 5, '#20141c'); g.rect(p[0] - 1, p[1] - 1, 3, 3, '#50f090'); }
    for (const o of J.tra) if (abs(o.s - c.s) < 1200) { const p = P(o.s, o.t); g.rect(p[0], p[1], 1, 1, '#d04850'); } if (J.lim) { const p = P(J.lim.s, J.lim.t); g.rect(p[0] - 1, p[1] - 1, 3, 3, '#b070f0'); } g.poly([[cx, cy - 4], [cx + 4, cy + 4], [cx - 4, cy + 4]], '#20141c'); g.poly([[cx, cy - 2], [cx + 2, cy + 3], [cx - 2, cy + 3]], '#60c8ff'); g.clip(); g.text('GPS', x + 3, y + 2, '#90f0a8', { shadow: null });
  }

  /* =======================================================
     9. COMEÇO E FINAL
     ======================================================= */
  function* abertura() {
    const N = 230, a1 = J.c.ang; J.est = 'abre'; UI.radio('bia', 'GPS ligado: 6 trechos até a Trampo. O tempo já está *correndo*!', { id: 'f2ini', y: 150, t: 172 });
    for (let i = 0; i <= N; i++) { if (i > 16 && (I.pressed('a') || I.pressed('b'))) i = max(i, N - 6); if (i === 92) UI.banner(TR[0].nome, { kind: 'slide', sub: TR[0].sub, y: 72, h: 24, t: 110, sfx: null }); const k = i / N, q = E.inOut(k), z = lerp(880, 64, Math.pow(q, 0.62)), hor = lerp(-300, 76, Math.pow(q, 0.8)), Y = lerp(112, 191, q); cam.f = 230; cam.z = z; cam.hor = hor; cam.ang = a1 - (1 - q) * 5.4; const d = (z * 230) / (Y - hor), pv = lerp(420, 0, q), p = per.em(J.c.s + pv, lerp(0, J.c.t, q)); cam.x = p[0] - sen(cam.ang) * d; cam.y = p[1] + cos(cam.ang) * d; F.mira(cam); yield 1; }
    J.cz = J.nk = J.lat = 0; camera(true); yield* largada(true);
  }
  function* largada(tudo) {
    J.est = 'conta'; if (tudo) dica('a', 'ACELERAR (SEGURE)', 300); else { for (let i = 0; i < 62; i++) yield 1; sfx('go'); J.est = 'corre'; J.partiu = 0; J.c.mini = I.down('a') ? 30 : 0; return; } for (const n of ['3', '2', '1']) { J.conta = { txt: n, t: 0 }; sfx('countdown'); for (let i = 0; i < 46; i++) { J.conta.t++; yield 1; } }
    J.conta = { txt: 'VAI!', t: 0 }; sfx('go'); J.est = 'corre'; J.partiu = 0; if (I.held.a > 0 && I.held.a < 34) { J.c.mini = 46; sfx('nitro'); FX.text(W / 2, 128, 'LARGADA PERFEITA!', '#90f0a8'); G.score(500); } for (let i = 0; i < 48; i++) { J.conta.t++; yield 1; } J.conta = null;
  }
  // manobra vista de cima e a vaga
  function* fim() {
    J.est = 'chegou'; for (let i = 0; i < 74; i++) yield 1; J.iris = 1; for (let i = 0; i < 26; i++) { J.iris = 1 - i / 26; yield 1; } J.est = 'fim'; if (J.som) { J.som.stop(); J.som = null; } J.lim2 = null; const K = J.patio = { x: -70, y: 226, ang: Math.PI / 2, zoom: 1.5, cam: 0.5, z: 0, t: 0, marcas: [] }; const [VX, VY] = F.VAGA; sfx('brake'); J.iris = 0;
    // entra rápido, puxa o freio de mão e roda uma vez e meia até encaixar
    for (let i = 0; i < 66; i++) { const k = i / 66; J.iris = min(1, i / 22); K.x = lerp(-70, 250, E.outQuad(k)); K.y = 226 - sen(k * 3) * 8; K.ang = Math.PI / 2 + sen(k * 7) * 0.1; K.zoom = lerp(1.5, 1.25, k); K.cam = lerp(0.5, 0.2, k); yield 1; }
    sfx('brake'); FX.shake(3, 30); const x0 = K.x, y0 = K.y, a0 = K.ang; for (let i = 0; i <= 74; i++) { const k = i / 74, q = E.inOut(k); K.ang = a0 + (TAU * 2 - Math.PI / 2) * E.outQuad(k); K.x = lerp(x0, VX, q) + sen(k * Math.PI) * 46; K.y = lerp(y0, VY + 78, q) + sen(k * Math.PI * 2) * 16; K.z = sen(k * Math.PI) * 14; K.cam = lerp(0.2, 0, q); K.zoom = lerp(1.25, 1.45, q); if (i % 2 === 0) K.marcas.push([K.x, K.y, K.ang]); if (i % 3 === 0) FX.smoke(tela(K.x, K.y)[0], tela(K.x, K.y)[1], { n: 1, size: 9, c: '#e8e4ec' }); yield 1; }
    for (let i = 0; i <= 26; i++) { K.y = lerp(VY + 78, VY, E.outBack(i / 26)); K.ang = 0; if (i === 12) { sfx('bump'); sfx('stamp'); } yield 1; } FX.shake(5, 16); FX.hitstop(5); sfx('tada'); UI.banner('ESTACIONOU!', { kind: 'slam', t: 130, y: 158, sub: 'NA VAGA. DE PRIMEIRA. INACREDITÁVEL.' }); FX.confetti(60, { spread: 40 }); K.pronto = true; for (let i = 0; i < 100; i++) yield 1;
    // a limusine chega atrasada
    J.lim2 = { x: -190, y: 214, ang: Math.PI / 2 }; sfx('horn', { rate: 0.7 }); for (let i = 0; i <= 70; i++) { J.lim2.x = lerp(-190, 250, E.outCubic(i / 70)); J.lim2.y = lerp(214, 196, U.smooth(i / 70)); K.zoom = lerp(1.45, 1.12, U.smooth(i / 50)); K.desce = U.smooth(i / 40); if (i === 34) { sfx('brake'); FX.shake(3, 14); } yield 1; } K.grita = 1; sfx('horn', { rate: 0.6 }); /* a câmera abre e desce: os dois aparecem acima da caixa de diálogo */ for (let i = 0; i < 52; i++) { K.fala = U.smooth(min(1, i / 44)); K.zoom = lerp(1.12, 0.9, K.fala); yield 1; } K.grita = 0;
    let ok = false; UI.say([['catraca', 'bravo', 'ESSA VAGA... É... *MINHA*!'], ['kinhu', 'malandro', '*Era*, Sr. Catraca. Era.'], ['catraca', 'serio', 'Aproveite, Kinhu. Às *10 horas em ponto* eu TRAVO a entrada.'], ['kinhu', 'susto', 'Dez horas?! Farofa, CORRE!']], { done: () => { ok = true; }, top: false }); yield 1; yield () => ok; for (let i = 0; i < 20; i++) yield 1; G.phaseClear();
  }
  const foco = () => { const K = J.patio; return [clamp(lerp(K.x, F.VAGA[0], 0.55), 132 * 1.5 / K.zoom, 640 - 132 * 1.5 / K.zoom), clamp(lerp(K.y, F.VAGA[1] + 14, 0.5), 84 * 1.4 / K.zoom, 420 - 84 * 1.4 / K.zoom) + (K.desce || 0) * 34 + (K.fala || 0) * 20]; };
  // ponto do pátio -> tela
  const tela = (x, y) => { const K = J.patio, z = K.zoom, a = K.cam, [cx, cy] = foco(), dx = (x - cx) * z, dy = (y - cy) * z; return [W / 2 + dx * cos(a) - dy * sen(a), H / 2 + dx * sen(a) + dy * cos(a)]; };
  function pintaPatio(g) {
    const K = J.patio, [cx, cy] = foco(), P = (x, y) => tela(x, y); g.clear('#2c6c3c'); g.rotozoom(KA.art.get('f2:vaga:patio'), { cx, cy, ang: K.cam, zoom: K.zoom });
    let a = null; for (const m of K.marcas) { for (const d of [-13, 13]) { const p = P(m[0] + cos(m[2]) * d, m[1] + sen(m[2]) * d); g.rect(p[0] - 1, p[1] - 1, 3, 3, '#14101e', 0.5); } a = m; }
    if (J.lim2) { const p = P(J.lim2.x, J.lim2.y); g.sprEx(F.topo('limo').mono('#140e20'), p[0] + 6, p[1] + 9, { s: K.zoom, rot: J.lim2.ang + K.cam, alpha: 0.4 }); g.sprEx(F.topo('limo'), p[0], p[1], { s: K.zoom, rot: J.lim2.ang + K.cam }); const tr = K.grita ? ((J.t >> 1) & 1) * 2 - 1 : 0, q = P(J.lim2.x - 15 + tr, J.lim2.y); g.sprEx(KA.art.get('f2:vaga:chefe'), q[0], q[1], { s: K.zoom, rot: J.lim2.ang + K.cam + sen(J.t * 0.2) * 0.08 }); }
    const b = F.topo('possante'), p = P(K.x, K.y); if (!J.sTopo) J.sTopo = b.mono('#140e20'); g.sprEx(J.sTopo, p[0] + 5 + K.z * 0.6, p[1] + 8 + K.z, { s: K.zoom, rot: K.ang + K.cam, alpha: 0.4 }); g.sprEx(b, p[0], p[1] - K.z * 0.5, { s: K.zoom * (1 + K.z * 0.008), rot: K.ang + K.cam });
    if (K.grita && J.lim2) { const q = P(J.lim2.x - 14, J.lim2.y), w = KA.font.width('MINHA VAGA!') + 9, y = q[1] - 34; g.rect(q[0] - w / 2, y, w, 13, '#20141c'); g.rect(q[0] - w / 2 + 1, y + 1, w - 2, 11, '#ffffff'); g.poly([[q[0] - 3, y + 12], [q[0] + 4, y + 12], [q[0], y + 19]], '#ffffff'); g.text('MINHA VAGA!', q[0], y + 3, '#c01c2c', { align: 'center', shadow: null }); }
    if (K.pronto && (J.t >> 4) & 1) { const q = P(F.VAGA[0], F.VAGA[1] - 72); g.text('OCUPADA!', q[0], q[1], '#90f0a8', { align: 'center', outline: true }); }
  }

  /* =======================================================
     10. ROBÔ E CENA
     ======================================================= */
  function robo() {
    const c = J.c; if (J.est === 'abre') return {}; if (J.est === 'conta') return { a: J.conta ? J.conta.txt === '1' && J.conta.t > 22 : J.t > 40 }; if (J.est !== 'corre') return {};
    // tudo o que é duro nos próximos metros: onde estará quando eu chegar lá
    const O = [], T = TR[J.tr], v = max(1.2, c.vs), L = J.lim, ramp = c.s > RP.a - 900 && c.s < RP.c;
    const poe = (s, t, Lo, Wo, vs = 0, vt = 0, p = 1) => { const ds = s - c.s; if (ds < -Lo - 34 || ds > 640) return; const d = max(0, ds - Lo - 29), n = d / max(0.5, v - vs); if (n > 150) return; O.push({ t0: t, t: t + vt * min(n, 80), W: Wo + 17, n, p, d, vs }); };
    for (const o of J.tra) if (!o.voo) { if (o.cruz) poe(o.s, o.t, o.W + 6, o.L + 16, 0, o.cruz * o.v, 1.5); else poe(o.s, abs(o.tt - o.t) > 6 ? (o.t + o.tt) / 2 : o.t, o.L, o.W + abs(o.tt - o.t) / 2, o.v * o.dir); }
    for (const o of J.obs) poe(o.s, o.alvo !== undefined ? o.alvo : o.t, o.L, o.W, o.v || 0, o.alvo !== undefined ? 0 : (o.vt || 0) * 0.7); for (const a of J.at) if (a.solidos) { const q = []; a.solidos(q); for (const w of q) poe(w.s, w.t, w.L, w.W + 6, w.v, w.vt, 1.5); }
    for (let i = J.i0; i < M.obj.length; i++) { const o = M.obj[i]; if (o.s > c.s + 620) break; if (!o.k || J.q.has(o) || o.k === 'lomb' || o.fundo) continue; poe(o.s, o.t, o.L, o.W, 0, 0, o.k === 'poca' ? 0.1 : o.k === 'bur' ? 0.6 : o.k === 'caixa' ? 0.15 : 1); }
    const caca = L && L.est !== 'chega' && L.inv <= 0 && (J.cafe > 0 || c.nit > 0) && L.s > c.s && CHEGADA - c.s > 2600; if (L && !caca && L.est !== 'chega') poe(L.s, L.t, L.L, L.W + 6, L.v);
    const mao = T.vias.some(q => q[1] < 0) ? 1 : 0, lim = min(T.meia - 20, limite(c.s, 1), limite(c.s + 200, 1)), caf = []; for (let i = J.j0; i < M.itens.length; i++) { const q = M.itens[i]; if (q.s > c.s + 440) break; if (!J.q.has(q) && q.s > c.s + 40 && abs(q.t) < 110 && q.z < 40) caf.push(q); }
    let bt = J.rt || 0, bc = 1e9; for (let t = -lim; t <= lim; t += 7) {
      let k = abs(t - c.t) * 0.3 + abs(t - (J.rt || 0)) * 0.14 + (ramp ? abs(t) * 3 : 0) + (mao && t < 4 ? (4 - t) * 0.6 : 0) + max(0, abs(t) - lim + 14); if (caca && L.s - c.s < 420) k += abs(t - L.t) * 0.7;
      for (const o of O) { const q = o.W + 12 - abs(t - o.t); if (q > 0) k += o.p * (q > 12 ? 60 + q : q * 2.4) * (80 / (o.n + 16)); if (o.p >= 0.5 && o.n < 26 && (t - o.t) * (c.t - o.t) < 0) k += 700 / (o.n + 4); }
      for (const q of caf) if (abs(q.t - t) < 13) k -= q.k === 'vale' ? 6 : q.k === 'pao' && G.hp >= G.maxHp ? 2 : 20; if (k < bc) { bc = k; bt = t; } }
    J.rt = bt;
    const p = per.em(min(per.len - 2, c.s + 46 + v * 12), bt), des = Math.atan2(p[0] - c.x, -(p[1] - c.y)), av = v > 1.4 ? Math.atan2(c.vx, -c.vy) : c.ang, dif = U.angDiff(c.ang + U.angDiff(c.ang, av) * 0.6, des) - c.st * 0.045, r = { a: true, left: dif < -0.024, right: dif > 0.024 };
    // freio: só quando não dá tempo de desviar
    const para = (d, vs, k = 0.085) => { const dv = v - vs; if (dv <= 0.25) return; const dec = (dv * dv) / (2 * max(3, d)); if (dec > k) { r.a = false; r.b = true; } else if (dec > k * 0.6) r.a = false; };
    for (const o of O) { if (o.p < 1 || o.vs < -1 || o.d <= 0) continue; const falta = max(o.W + 3 - abs(c.t - o.t), abs(bt - o.t) < o.W ? 99 : 0); if (falta > 0 && (falta > 90 || falta / 1.5 + 8 > o.n)) para(o.d - 10, o.vs); }
    let livre = true; for (const a of J.at) { if (a.fecha && a.s > c.s && a.s - c.s < 1300 && a.est !== 'livre') livre = false; if (a.fecha && a.s - 70 > c.s && (a.est === 'vermelho' || (a.est === 'amarelo' && a.s - c.s > 90))) para(a.s - 92 - c.s, 0); if (a.kmh === undefined && a.luz !== undefined && a.s > c.s) { if (a.s - c.s < 700) livre = false; if (a.s - c.s < 190 && v * KMH > 58) { r.a = false; r.b = v * KMH > 60; } } }
    if (L && L.est === 'lado' && L.seta && L.n > 12 && L.s - c.s < 120) { r.a = false; r.b = true; }
    if (r.b && v > 3.2) r.left = r.right = false; if (c.vs < 1 && !r.a && abs(bt - c.t) > 10 && !J.at.some(a => a.fecha && a.est !== 'livre' && a.est !== 'verde' && a.s > c.s && a.s - c.s < 160)) { r.a = J.t % 200 < 150; r.b = !r.a; } // sem derrapar sem querer; parado, sai devagarinho
    // nitro só em reta livre, na rampa ou atrás da limusine
    const curva = M.curvas.some(q => c.s < q.s1 && c.s > q.s0 - 780), reto = !curva && O.every(o => abs(o.t - c.t) > o.W + 4 || o.n > 80 || o.p < 1); if (J.cafe > 0 && c.nit <= 0 && r.a && !r.b && abs(dif) < 0.07) { if (ramp) r.up = c.s > RP.a - 420 && c.s < RP.a - 60; else if (L) r.up = L.est !== 'chega' && ((caca && L.s - c.s < 330 && abs(L.t - c.t) < 24) || (reto && (L.s - c.s > 460 || c.s > CHEGADA - 1500))); else r.up = reto && livre && (c.s < RP.a - 1900 || c.s > RP.c) && J.cafe > (J.tr === 1 || J.tr === 4 ? 1 : 0); }
    if (G.stress >= 100 && J.t % 40 === 0 && (L ? abs(L.s - c.s) < 600 && L.inv <= 0 : J.tra.length > 2)) r.c = true; return r;
  }

  KA.scene('fase2', {
    pausable: true,
    preload() { return [...F.tarefas(), ...['vale', 'cafe'].map(n => () => KA.item.frames(n)), () => montar()]; },
    init(o) {
      montar(); F.zb.fill(1e9); const cp = o.cp || {}, k = clamp(cp.t || 0, 0, 5), ajuda = insiste.n = o.retry ? (insiste.k === k ? min(3, insiste.n + 1) : 1) : 0; insiste.k = k; const s = k ? TR[k].s0 + 170 : 250, curto = k > 0 || !!o.retry; // quem volta não vê o voo de novo
      J = { t: 0, n: 0, est: curto ? 'conta' : 'abre', tr: k, ajuda, falas: [], tempo: tempoDe(k) + ((k ? 6 : 15) + ajuda * 4) * 60, cafe: k ? min(5, max(1, cp.cafe || 0) + (k === 5 ? ajuda : 0)) : 0, viuCafe: UI.seen.has('f2caf'), i0: 0, j0: 0, p0: 0, q: new Set(), tra: [], at: [], obs: [], item: [], pt: [], marca: [], gotas: [], papel: [], tiro: [], vaos: [], rng: U.rng(97 + k * 13 + G.stats.deaths * 7), smin: k ? TR[k].s0 - 20 : 200, batido: k, bate: 0, mol: k === 3 ? 0 : 0, escuro: 0, chuva: 0, arco: 0, limpa: -1, buz: 0, onda: 0, dito: 0, toque: 0, foto: 0, suco: 0, finas: 0, drifts: 0, nitros: 0, multas: 0, cz: 0, nk: 0, lat: 0, motos: k > 1 ? 0 : 0, prox: 200, pisca: 0, iris: 1, lim: null, povo: 0 };
      J.ie = M.ev.findIndex(e => e[0] > s); J.ia = M.at.findIndex(e => e[0] > s + 200); G.stats.coinsTotal = M.vales; G.stats.coins = cp.c || 0; J.c = carro0(s, k === 1 || k === 5 ? 0 : k === 2 || k === 3 ? 0 : 44);
      camera(true); const q = per.em(s + 300); mapa.tudo(q[0], q[1], 1500); KA.audio.play(k === 5 ? 'chefe' : 'fase2', { restart: true }); KA.audio.tempo(1); J.som = KA.audio.loop('engine', { vol: 0.32, rate: 0.6 }); J.somD = null;
      for (let i = 0; i < 40; i++) povoa(s + (k ? 640 : 460) + J.rng() * 860); if (k === 5) { nasceLimo(); J.lim.s = J.c.s + 260; J.lim.est = 'corre'; J.lim.v = 5; } J.co = KA.co(curto ? largada(false) : abertura());
      if (curto) { J.est = 'conta'; UI.banner(TR[k].nome, { kind: 'slide', sub: o.retry ? 'DE NOVO, COM MAIS CALMA' : TR[k].sub, y: 60, h: 22, t: 80, sfx: null }); }
    },
    focus() { return J && J.px !== undefined && J.est !== 'fim' ? [J.px, J.py - 26] : [W / 2, H / 2]; },
    update() {
      J.t++; andaFala(); const c = J.c, est = J.est; if (J.co && !J.co.done) J.co.update(); if (J.est === 'fim') return; if (J.buz > 0) J.buz--; if (J.onda > 0 && ++J.onda > 44) J.onda = 0;
      if (est === 'abre') { adianta(6); andaTrafego(); for (const a of J.at) a.upd(); return; }
      if (J.est === 'corre') {
        const e = { x: I.axisX(), a: I.down('a'), b: I.down('b'), n: I.pressed('up') }; if (e.a) J.partiu = 1; dirige(c, e); if (I.pressed('c')) buzina(); const k = trechoDe(c.s); if (k > J.tr) { J.smin = TR[k].s0 - 10; comecaTrecho(k, true); }
        if (!J.partiu && !J.dica && J.t % 60 === 0) dica('a', 'ACELERAR (SEGURE)', 300); J.trava = e.a && abs(c.vf) < 0.45 && c.agua === 0 ? (J.trava || 0) + 1 : 0; if (J.trava === 100) dica('b', 'DAR RÉ (SEGURE)', 240); if (J.fala > 0 && --J.fala === 0) falaChefe(); if (J.t % 2 === 0) adianta(0.1);
        while (J.ie >= 0 && J.ie < M.ev.length && M.ev[J.ie][0] <= c.s) M.ev[J.ie++][1](); while (J.ia >= 0 && J.ia < M.at.length && M.at[J.ia][0] < c.s + 1450) { const a = M.at[J.ia++][1](); if (!a.morto) J.at.push(a); }
        if (J.tr < 5 && J.partiu) { J.tempo--; if (J.tempo <= 600 && J.tempo > 0 && J.tempo % 60 === 0) { sfx('count'); if (J.tempo === 600) { KA.audio.tempo(1.15); fala('bia', 'Dez segundos! *CORRE!*', { y: 28, emo: 'grito' }); } } if (J.tempo > 700) KA.audio.tempo(1); if (J.tempo <= 0) { J.est = 'perde'; J.n = 0; J.motivo = 'tempo'; cala(); UI.banner('ACABOU O TEMPO!', { kind: 'slam', t: 120, y: 74, sub: 'O PONTO NÃO ESPERA NINGUÉM' }); sfx('dun'); KA.audio.tempo(1); } }
        if (J.t % 10 === 0) povoa(); if (J.motos && J.tr === 1 && J.t % by(420, 330, 260) === 0 && c.vs > 3) { sfx('horn', { vol: 0.4, rate: 1.6 }); carroNovo({ tipo: 'moto', s: c.s - 400, t: J.rng.pick([-66, 0, 66]), v: 7.4 }); if (G.diff > 0) carroNovo({ tipo: 'moto', s: c.s - 520, t: J.rng.pick([-66, 0, 66]), v: 7.2 }); }
        mexeFixos(); andaObs(); chefe();
      } else if (J.est === 'conta') { adianta(8, true); dirige(c, { x: 0, a: false, b: c.vf > 0.3, n: false }); if (I.down('a') && J.t % 7 === 0) { c.qv += 0.5; const p = ponto(c, -35, 9.5); solta({ x: p[0], y: p[1], z: 5, vz: 0.3, tam: 4, cres: 0.3, c: '#c4c0cc', a: 0.6 }); } }
      else if (J.est === 'queda') { J.n++; c.vz -= GRAV; c.z += c.vz; c.x += c.vx * 0.8; c.y += c.vy * 0.8; if (J.n === 4) UI.banner('ERA SÓ NÃO CAIR!', { kind: 'slide', y: 58, h: 20, t: 54, sfx: null }); if (J.n > 62) { const s = c.seguro > RP.a - 900 && c.seguro < RP.c ? RP.a - 820 : max(J.smin, c.seguro - 120); poeEm(c, s, 0); c.ang = c.dir; c.vx = c.vy = c.vs = c.vt = c.vf = 0; c.z = 150; c.vz = 0; c.ar = false; c.sub = false; J.est = 'guincho'; J.n = 0; J.i0 = J.j0 = J.p0 = 0; J.tra = J.tra.filter(q => abs(q.s - s) > 260 || q.s < s - 200); camera(true); const q = per.em(s + 300); mapa.tudo(q[0], q[1], 1100); sfx('robot', { vol: 0.5 }); if (s < RP.a && s > RP.a - 1000) J.cafe = max(J.cafe, 1); } }
      else if (J.est === 'guincho') { J.n++; c.z = max(0, 150 - J.n * 2.1); J.cz = 0; if (c.z <= 0) { J.est = 'corre'; c.qv -= 3; sfx('land'); c.inv = 0; J.batidas = 0; FX.text(W / 2, 96, 'GUINCHO: PARCELADO EM 48X', '#ffe49a'); fere(1, 'queda'); } }
      else if (J.est === 'morre' || J.est === 'perde') { J.n++; dirige(c, { x: 0, a: false, b: J.est === 'perde' && c.vf > 0.3, n: false }); if (J.est === 'morre') { c.ang += 0.05 * max(0, 1 - J.n / 60); if (J.n % 4 === 0) { const p = ponto(c, 22, rr(-10, 10)); solta({ x: p[0], y: p[1], z: 22, vz: 0.8, vx: rr(-0.3, 0.3), vy: rr(-0.3, 0.3), tam: 7, cres: 0.4, c: '#4a4458', a: 0.7, vida: 44 }); } } if (J.n === 118) G.die({ how: J.motivo || J.como || 'queda' }); if (J.lim) { J.lim.s += J.lim.v; J.lim.v = max(2, J.lim.v - 0.03); } }
      else if (J.est === 'chegou') { const l = clamp(-c.t * 0.02, -1, 1); dirige(c, { x: abs(l) > 0.25 ? Math.sign(l) : 0, a: c.vs < 5, b: false, n: false }); if (!J.fimOn) { J.fimOn = 1; J.co = KA.co(fim()); } if (J.lim) { const L = J.lim; L.v = max(0.6, L.v - 0.16); L.s += L.v; if (L.s > c.s - 200) L.s = max(L.s - 5, c.s - 200); L.pose = 'raiva'; } }
      andaTrafego(); for (const a of J.at) a.upd(); J.at = J.at.filter(a => a.s > c.s - 420); andaPart(); andaChuva(); if (J.est !== 'queda') camera(); const q = per.em(min(per.len - 1, c.s + 420)); mapa.update(q[0], q[1], 40, 1500);
      // motor e pneus
      if (J.som && J.t % 4 === 0) J.som.set({ rate: 0.55 + abs(c.vf) * 0.15 + (c.nit > 0 ? 0.25 : 0) + (J.est === 'conta' && I.down('a') ? 0.6 : 0), vol: 0.22 + abs(c.vf) * 0.022 }); const canta = c.dr && !c.ar && J.mol < 0.6; if (canta && !J.somD) J.somD = KA.audio.loop('skid', { vol: 0.35 }); else if (!canta && J.somD) { J.somD.stop(); J.somD = null; }
    },
    draw(g) {
      if (!J) return; if (J.est === 'fim') { pintaPatio(g); FX.draw(g, 0, 0); if (J.iris < 1) g.iris(W / 2, H / 2, J.iris * 260); return; }
      mundo(g); const c = J.c; if (J.nk > 0.2) g.speedLines(W / 2, cam.hor + 14, 150 - J.nk * 26, 16, '#ffffff', J.t >> 1, 0.3 * J.nk); chuva(g); FX.draw(g, 0, 0); if (J.iris < 1) { FX.post(g); g.iris(J.px, J.py - 26, J.iris * 300); }
      if (J.est !== 'abre') painel(g); else if (J.t > 20 && J.t < 200) { FX.post(g); g.text('09:17', W / 2, 20, '#ffffff', { align: 'center', outline: true, scale: 2 }); g.text('FALTAM 43 MINUTOS PARA O PONTO FECHAR', W / 2, 40, '#ffe49a', { align: 'center', outline: true }); }
    },
    exit() { if (J) { for (const k of ['som', 'somD', 'somChuva']) if (J[k]) { J[k].stop(); J[k] = null; } } KA.audio.tempo(1); },
    bot() { return J ? robo() : {}; },
  });
  // para os testes
  F.estado = () => J; F.TR = TR; F.per = () => per; F.mapaAtual = () => mapa; F.mundoFixo = () => M; F.RP = RP;

  KA.phases[1].figs = [{ nome: 'POSSANTE, O INCANSÁVEL', desc: 'Anda com fé, fita isolante e um café por quilômetro.' }, { nome: 'O PULO DO VIADUTO', desc: 'Acabou a ponte? Acelere. (Não tente nem no trabalho.)' }, { nome: 'PAMONHA MÓVEL', desc: 'Toca a mesma gravação desde 1987. A pilha é eterna.' }];
})(typeof window !== 'undefined' ? window : globalThis);
