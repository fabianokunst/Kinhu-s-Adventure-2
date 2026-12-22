'use strict';
/* =========================================================
   FASE 8 — HORA EXTRA: SR. CATRACA (lógica)

   ato 'cor'  corredor da diretoria: aquecimento até a porta
   ato 'dir'  Sr. Catraca de terno, na sala dele (3 fúrias)
   ato 'cob'  CATRACATRON 9000 vem chegando do fundo da cidade:
              crachás arremessados PARA DENTRO da tela (▲+B)
   ato 'tel'  17:59: o telhado solto gira em Mode 7 até as 18h
   ato 'fim'  a Farofa, o crachá-mestre e o GRITO FINAL

   1. base e ajudantes        5. ato 'cob' (robô e golpes)
   2. perigos de lado         6. ato 'tel'
   3. ato 'cor'               7. ato 'fim'
   4. ato 'dir'               8. cena
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, G = KA.game, I = KA.input, fx = KA.fx, ui = KA.ui, au = KA.audio, W = KA.W, H = KA.H, E = U.ease, TAU = U.TAU, F8 = KA.f8arte;
  const art = n => KA.art.get('f8:' + n), sfx = (n, o) => au.sfx(n, o), FL = 172, HOR = 60, FOC = 240, CZ = 112, PAR = 0.805;   // FL = linha dos pés
  let S = null, R = U.rng(8008), visto = {}, fila = [], porPonto = false; // fila = arte que se termina de preparar durante o corredor
  const ATO = {}, lacos = [];
  const TCHAU = 'TCHAAAAU!', LETRA = { h: 60, th: 0.28, wob: 1, lw: 2, fill: ['#ffffff', '#ffe070', '#ff8130', '#e23040'], ext: ['#7a1420', '#4e0c18'] }, NUMERO = { h: 60, th: 0.26, lw: 2, ext: ['#8a2a12', '#5a1a0c'] };
  const FAIXAS = [['SR. CATRACA', 26], ['CATRACATRON', 26], ['SOBREVIVA!', 32], ['EXPEDIENTE', 32], ['ENCERRADO!', 32]]; // [texto, altura] das faixas da fase, preparadas antes da hora
  const laco = (n, vol, rate) => { const q = au.loop(n, { vol, rate }); if (q) lacos.push(q); return q; }, paraLacos = () => { for (const q of lacos.splice(0)) if (q.stop) q.stop(); };

  KA.phases[7].figs = [
    { nome: 'FUNCIONÁRIO DO MÊS', desc: 'De todos os meses. Desde 1987.' },
    { nome: 'FAROFA, A HEROÍNA', desc: 'Melhor assaltante de crachá da empresa.' },
    { nome: 'CATRACATRON 9000', desc: 'Gira, trava e não dá bom-dia.' },
  ];

  /* =======================================================
     1. BASE
     ======================================================= */
  const av = n => Math.round(n * G.by(1.35, 1, 0.68));                       // tempo de aviso de um golpe (n >= 50 → 67 / 50 / 34 ticks)
  const poe = e => { e.t = e.t || 0; S.E.push(e); return e; };
  const toca = (x, y, w, h, m = 2) => !S.hero.dead && KA.plat.touch(S.hero, { x, y, w, h }, m);
  // ponto do cenário → tela, na mesma perspectiva do piso. z > 0 = mais ao fundo; h = altura
  const P2 = (x, z = 0, h = 0) => { const s = FOC / (FOC + z); return { x: 192 + (x - S.cam.ix - 192) * s, y: HOR + (CZ - h) * s, s }; };
  // fala com retrato dentro de um roteiro (só aparece uma vez por partida)
  function* fala(id, linhas, o) { let ok = false; ui.say(linhas, Object.assign({ id: 'f8-' + id, top: S.ato === 'cor' || S.ato === 'dir', done() { ok = true; } }, o)); if (!ok) { yield 1; yield () => ok; } }
  // dica de botão em cima do Kinhu; cada uma aparece no máximo n vezes por partida
  const dica = (id, teclas, txt, n = 2, dur = 150) => { visto[id] = (visto[id] || 0) + 1; if (visto[id] <= n) S.dica = { id, teclas, txt, t: 0, dur }; };
  const semDica = (...ids) => { if (S.dica && ids.includes(S.dica.id)) S.dica = null; }; // a pessoa já fez o que a dica pedia
  const tecla = k => (k === 'cima' ? '▲' : k === 'dir' ? '►' : k === 'baixo' ? '▼' : k === 'lados' ? '◄►' : k === 'setas' ? '◄▲▼►' : I.label(k));
  function desDica(g, x, y, lado) { // lado: ao lado do Kinhu em vez de em cima (para não tapar o robô)
    const d = S.dica; if (!d) return; const ks = d.teclas.map(tecla), wk = ks.reduce((a, k) => a + KA.font.width(k) + 8, 0) + (ks.length - 1) * 9, wt = d.txt ? KA.font.width(d.txt) + 6 : 0, w = wk + wt + 8, k = d.t < 8 ? E.outBack(d.t / 8) : 1;
    if (lado) x += (x < 192 ? 1 : -1) * (w / 2 + 14); x = U.clamp(Math.round(x - w / 2), 4, W - w - 4); y = Math.max(40, Math.round(y - 20 * k)); const r = ui.radios[0]; if (r && x + w > W - 232) { const ry = r.yy === undefined ? 34 : r.yy, rh = r.h || 38; if (y + 21 > ry && y < ry + rh + 3) y = Math.round(ry + rh + 3); } /* não some atrás do rádio */ ui.box(g, x, y, w, 19, 'escuro'); let X = x + 4; ks.forEach((q, i) => { if (i) { g.text('+', X + 2, y + 6, '#ffffff'); X += 9; } X += ui.key(g, q, X, y + 3, (d.t >> 3) & 1); }); if (d.txt) g.text(d.txt, X + 5, y + 6, '#ffe49a');
  }
  const balao = (g, x, y, s, c = '#ffffff') => { const w = KA.font.width(s) + 8; x = U.clamp(Math.round(x - w / 2), 3, W - w - 3); g.rect(x, y - 1, w, 13, KA.PAL.out); g.rect(x + 1, y, w - 2, 11, '#fff8e8'); g.text(s, x + 4, y + 2, c === '#ffffff' ? '#3a1430' : c, { shadow: null }); };
  // pisos e plataformas do momento
  const solidos = () => S.solid;
  const atualizaSolidos = () => { S.solid = S.base.slice(); for (const e of S.E) if (e.plat && !e.plat.off) S.solid.push(e.plat); };
  const heroi = (x, y) => { const h = new KA.Hero(S.world, x, y, { look: 'f8' }); h.sombra = true; return h; };
  function monta(nome, o = {}) { paraLacos(); S = { ato: nome, t: 0, E: [], itens: [], rot: null, hero: null, cam: new KA.Cam(0, 0, 448, 216), base: [], solid: [], dica: null, clock: '17:51', o }; S.world = { solids: solidos, wind: 0 }; ATO[nome].ini(o); if (S.hero) atualizaSolidos(); }
  const salva = d => G.checkpoint(d);

  // vales, pão de queijo, crachás e figurinha: caem, quicam e esperam no chão
  function item(tipo, x, y, o = {}) { const q = Object.assign({ tipo, x, y, vx: 0, vy: 0, g: 0.24, w: 16, h: 16, t: Math.floor(R() * 40), solto: true, idade: 0 }, o); S.itens.push(q); return q; }
  const chuva = (x, y, n) => { for (let i = 0; i < n; i++) item('vale', x, y, { vx: (i - (n - 1) / 2) * 0.75, vy: -3.4 - R() * 1.2 }); };
  function pegaItem(q) {
    const X = q.x, Y = q.y - 10;
    if (q.tipo === 'vale') G.coin(1, X, Y); else if (q.tipo === 'pao') { sfx('eat'); G.heal(1); fx.text(X, Y - 8, '+1', '#ff9a90'); } else if (q.tipo === 'vida') G.life(X, Y); else if (q.tipo === 'fig') G.sticker(q.i); else if (q.tipo === 'cracha') { S.mun = Math.min(5, S.mun + 1); sfx('card'); fx.text(X, Y - 6, 'CRACHÁ!', '#8cc0ff'); fx.spark(X, Y, { size: 6 }); }
  }
  // fim de ato: os vales que ficaram no chão voam até o Kinhu (a cena trava o controle e ninguém deve perdê-los por isso)
  const puxaVales = () => { let n = 0; for (const q of S.itens) if (q.tipo === 'vale' && !q.ima) { q.ima = 1; q.espera = 20 + n++ * 3; } };
  function upItens() {
    const h = S.hero; for (const q of S.itens) {
      q.t++; q.idade++; if (q.ima && ++q.ima > q.espera) { const dx = h.x - q.x, dy = h.y - 10 - q.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 9, 1 + (q.ima - q.espera) * 0.3); q.x += (dx / d) * v; q.y += (dy / d) * v; if (d < 12 && !h.dead) { q.fim = true; pegaItem(q); } continue; } if (q.solto) { q.vy = Math.min(6, q.vy + q.g); q.x += q.vx; q.y += q.vy; if (q.x < 16) { q.x = 16; q.vx = Math.abs(q.vx) * 0.6; } const mx = (S.larg || 448) - 16; if (q.x > mx) { q.x = mx; q.vx = -Math.abs(q.vx) * 0.6; } if (q.y >= FL && q.vy > 0) { q.y = FL; if (q.vy > 1.2) { q.vy *= -0.45; q.vx *= 0.7; } else { q.vy = 0; q.vx = 0; q.solto = false; } } }
      if (q.idade > 14 && !h.dead && Math.abs(q.x - h.x) < 15 && q.y > h.y - h.h - 8 && q.y - 16 < h.y + 2) { q.fim = true; pegaItem(q); }
      if (q.dura && q.idade > q.dura) q.fim = true;
    }
    S.itens = S.itens.filter(q => !q.fim);
  }
  function desItens(g) { for (const q of S.itens) { if (q.dura && q.dura - q.idade < 90 && (q.idade >> 2) & 1) continue; const x = q.x - S.cam.ix, y = q.y - 8 + (q.solto ? 0 : Math.sin(q.t * 0.08) * 1.5); if (q.tipo === 'cracha') { if (!q.solto) g.sprEx(art('luz:azul'), x, y - 4, { s: 0.5 + Math.sin(q.t * 0.12) * 0.08, blend: 'add', alpha: 0.7 }); g.spr(art('cracha')[(q.t >> 2) & 7], x, y - 6); } else if (q.tipo === 'fig') { const tem = G.hasSticker(q.i); g.sprEx(art('luz:amar'), x, y - 2, { s: 0.6, blend: 'add', alpha: 0.7 }); KA.item.draw(g, 'figurinha', x, y - 2, q.t, { alpha: tem ? 0.5 : 1 }); } else KA.item.draw(g, q.tipo, x, y, q.t); } }

  const sombra = (g, x, y, r, a = 0.35) => g.oval(x, y, r, Math.max(1.5, r * 0.26), '#180820', { alpha: a });
  function desHeroi(g, o = {}) {
    const h = S.hero, x = h.x - S.cam.ix; if (h.visible && !h.dead) { let y = FL; for (const p of S.solid) if (p.one && h.x > p.x - 4 && h.x < p.x + p.w + 4 && p.y >= h.y - 2 && p.y < y) y = p.y; const k = U.clamp01((y - h.y) / 110); sombra(g, x, y + 1, 11 - k * 5, 0.38 - k * 0.2); if (o.reflexo && y === FL && !(h.inv > 0 && (h.t >> 1) & 1)) g.sprEx(h.sprite(), x, FL + 1 + (FL - h.y) * 0.5, { flipY: true, alpha: 0.18 }); }
    h.draw(g, S.cam);
  }
  // comum aos atos de lado: herói, câmera, itens, perigos e o GRITO
  function upLado(o = {}) {
    const h = S.hero; atualizaSolidos();
    if (I.pressed('c') && !h.dead && !h.lock && !S.cine && h.hurtT <= 0 && G.scream(h.x - S.cam.ix, h.y - 20)) { semDica('grito'); h.pose = 'scream'; S.gritoT = 40; if (o.grito) o.grito(); }
    if (G.stress >= 100 && !visto.grito && !S.dica && !h.lock) dica('grito', ['c'], 'SOLTE O GRITO!', 1, 260);
    if (S.gritoT > 0 && --S.gritoT === 0 && h.pose === 'scream') h.pose = null;
    h.update(); S.cam.follow(h, { look: o.look === undefined ? 24 : o.look }); upItens();
    for (const e of S.E) { e.t++; e.up(e); } S.E = S.E.filter(e => !e.fim);
    if (S.dica && ++S.dica.t > S.dica.dur) S.dica = null;
  }
  const desE = (g, camada) => { for (const e of S.E) if (e.dr && (e.cam || 0) === camada) e.dr(g, e); };
  const limpa = () => { for (const e of S.E) { if (e.tipo === 'carimbo' || e.tipo === 'catraca' || e.tipo === 'aviao' || e.tipo === 'serra') { fx.burst(e.x, (e.y || FL) - 16, { n: 8, spd: 3 }); fx.smoke(e.x, (e.y || FL) - 12, { n: 3 }); } if (!e.fica) e.fim = true; } S.world.wind = 0; };
  // chinelo do Kinhu acertando corpo b: devolve o chinelo que acertou
  const chinelada = b => { for (const s of S.hero.shots) if (s.hits(b)) return s; return null; };

  /* =======================================================
     2. PERIGOS DE LADO (usados nos atos 'cor', 'dir' e 'cob')
     ======================================================= */
  // mira no chão: sombra que cresce + contorno tracejado vermelho
  const mira = (g, x, y, r, k, t) => { g.oval(x, y, r * (0.35 + 0.65 * k), r * 0.26 * (0.35 + 0.65 * k), '#200818', { alpha: 0.25 + k * 0.35 }); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + t * 0.03; if (i & 1) continue; const c = (t >> 2) & 1 && k > 0.55 ? '#ffe070' : '#ff3848'; g.line(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.28, x + Math.cos(a + 0.34) * r, y + Math.sin(a + 0.34) * r * 0.28, c); } };
  function carimbo(x, o = {}) {
    const aviso = o.av || av(56), e = { tipo: 'carimbo', x: U.clamp(x, 26, (S.larg || 448) - 26), y: -64, t: -(o.espera || 0), fase: 'mira', vy: 2, q: 0 };
    e.up = () => {
      if (e.t < 0) return; const h = S.hero;
      if (e.fase === 'mira') { if (e.t === 1) sfx('warning', { vol: 0.3 }); if (e.t >= aviso) { e.fase = 'cai'; sfx('whoosh', { vol: 0.5 }); } }
      else if (e.fase === 'cai') { e.vy += 1.4; e.y += e.vy; if (Math.abs(h.x - e.x) < 23 && h.y > e.y - 6 && h.y - h.h < e.y) h.hurt(e.x); if (e.y >= FL) { e.y = FL; e.fase = 'chao'; e.q = 0; sfx('stamp'); fx.shake(4, 12); fx.dust(e.x - 18, FL, 4); fx.dust(e.x + 18, FL, 4); poe({ tipo: 'marca', x: e.x, up(m) { if (m.t > 260) m.fim = true; }, dr(g, m) { const p = P2(m.x, 0, 0); g.sprEx(art('reprovado'), p.x, p.y + 1, { sy: 0.55, alpha: Math.min(1, (260 - m.t) / 60) * 0.85 }); }, cam: -1 }); e.plat = { x: e.x - 19, y: FL - 54, w: 38, h: 8, one: true, dx: 0, dy: 0 }; if (o.bateu) o.bateu(e); } }
      else if (e.fase === 'chao') { if (++e.q > (o.fica || 44)) { e.fase = 'sobe'; e.plat = null; } }
      else { e.y -= 5; if (e.y < -70) e.fim = true; }
    };
    e.dr = g => { if (e.t < 0) return; const X = e.x - S.cam.ix; if (e.fase === 'mira' || e.fase === 'cai') mira(g, X, FL + 2, 22, U.clamp01(e.t / aviso), e.t); else sombra(g, X, FL + 2, 20 * U.clamp01(1 + (e.y - FL) / 160)); if (e.fase !== 'mira') { const sq = e.fase === 'chao' && e.q < 8 ? 1 - Math.sin((e.q / 8) * Math.PI) * 0.22 : 1; g.sprEx(art('carimbo'), X, e.y + 2, { sy: e.fase === 'cai' ? 1.12 : sq, sx: 2 - sq > 1 ? 1 + (1 - sq) * 0.6 : 0.95 }); } };
    return poe(e);
  }
  // catraca que brota do chão, gira os braços e depois recolhe. Dá para subir em cima
  function catraca(x, o = {}) {
    const aviso = o.av || av(56), e = { tipo: 'catraca', x, y: FL, t: -(o.espera || 0), fase: 'mira', alt: 0, a: R() * 5, v: 0, hp: 3, q: 0, flash: 0 };
    e.up = () => {
      if (e.t < 0) return; const h = S.hero; if (e.flash > 0) e.flash--;
      if (e.fase === 'mira') { if (e.t % 7 === 0) fx.dust(e.x + (R() - 0.5) * 26, FL, 1, '#c89878'); if (e.t === 1) sfx('warning', { vol: 0.3 }); if (e.t >= aviso) { e.fase = 'sobe'; e.q = 0; sfx('metal'); fx.dust(e.x, FL, 8); if (Math.abs(h.x - e.x) < 20 && h.y > FL - 8 && !h.lock) { h.vy = -7; h.ground = false; h.ride = null; h.y -= 2; sfx('spring'); } } }
      else if (e.fase === 'sobe') { e.q++; e.alt = E.outBack(Math.min(1, e.q / 14)); if (e.q >= 14) { e.fase = 'gira'; e.q = 0; } }
      else if (e.fase === 'gira') { e.q++; e.v = Math.min(0.42, e.v + 0.012); if (e.q > (o.dura || 330)) { e.fase = 'desce'; e.q = 0; } }
      else { e.v *= 0.9; e.alt = 1 - ++e.q / 16; if (e.q >= 16) e.fim = true; }
      e.a += e.v; if (e.a >= 5) { e.a -= 5; if (e.fase === 'gira' && S.cam.sees(e.x, FL - 40)) sfx('tac', { vol: 0.12, rate: 0.7 }); }
      e.plat = e.alt > 0.85 ? { x: e.x - 15, y: FL - 39, w: 30, h: 6, one: true, dx: 0, dy: 0 } : null;
      const c = { x: e.x, y: FL - 5, w: 40, h: 29 }; if (e.v > 0.2 && toca(c.x, c.y, c.w, c.h, 3)) h.hurt(e.x);
      if (e.alt > 0.8) { e.corpo = e.corpo || { x: e.x, y: FL, w: 26, h: 38 }; const s = chinelada(e.corpo); if (s) { s.mark(e.corpo, true); e.flash = 8; sfx('metal'); if (--e.hp <= 0) { e.fim = true; G.stats.kills++; G.addStress(10); G.score(300, e.x, FL - 40); sfx('explode'); fx.hitstop(4); fx.burst(e.x, FL - 20, { n: 16, spd: 3.4, up: 1, cols: ['#fbe4d0', '#9086a2', '#ff6a4c', '#ffe070'] }); fx.toss(art('brota')[0], e.x, FL, { vs: 0.02 }); if (o.premio !== 0) chuva(e.x, FL - 30, o.premio || 2); } } }
    };
    e.dr = g => {
      if (e.t < 0) return; const X = e.x - S.cam.ix; if (e.fase === 'mira') { const k = U.clamp01(e.t / aviso); mira(g, X, FL + 2, 20, k, e.t); g.oval(X, FL + 2, 13, 3.4, (e.t >> 3) & 1 ? '#ff5040' : '#7a1020'); const b = art('brota')[0]; g.clip(0, 0, W, FL + 2); g.spr(b, X, FL + 40 - Math.round(k * 7)); g.clip(); return; }
      sombra(g, X, FL + 2, 18 * e.alt); const b = art('brota')[Math.floor(e.a) % 5]; g.clip(0, 0, W, FL + 3); g.sprEx(b, X + (e.flash & 1), FL + 2 + (1 - e.alt) * 46, { tint: e.flash ? ['#ffffff', 0.6] : e.v < 0.2 && e.fase !== 'desce' ? ['#ffe070', 0.18] : undefined }); g.clip();
    };
    return poe(e);
  }
  // advertência: aviãozinho que persegue devagar; a chinelada desmancha
  function aviao(x, y, o = {}) {
    const e = { tipo: 'aviao', x, y, vx: 0, vy: -1.4, w: 20, h: 14, ang: o.ang || 0, esp: av(48), t: 0 };
    e.up = () => {
      const h = S.hero, tx = h.x, ty = h.y - 18; let a = Math.atan2(ty - e.y, tx - e.x);
      if (e.t < e.esp) { e.x += (o.sx || 0) * (1 - e.t / e.esp); e.y += Math.sin(e.t * 0.14) * 0.6 - 0.25; e.ang = U.lerpAng(e.ang, a, 0.08); if (e.t === e.esp - 1) sfx('paper', { vol: 0.6 }); }
      else { e.ang += U.clamp(U.angDiff(e.ang, a), -0.034, 0.034); const v = G.by(1.5, 1.9, 2.3) + Math.min(0.7, e.t * 0.001); e.x += Math.cos(e.ang) * v; e.y += Math.sin(e.ang) * v + Math.sin(e.t * 0.1) * 0.35; if (e.t % 6 === 0) fx.add({ x: e.x - Math.cos(e.ang) * 10, y: e.y - Math.sin(e.ang) * 10, life: 12, size: 2, c: '#ffd0c0', kind: 'dot' }); }
      const corpo = e.b || (e.b = { w: 22, h: 16 }); corpo.x = e.x; corpo.y = e.y + 8; const s = chinelada(corpo);
      if (s) { s.mark(corpo); e.fim = true; G.stats.kills++; G.addStress(9); G.score(200, e.x, e.y - 6); sfx('paper'); fx.burst(e.x, e.y, { n: 9, spd: 2.4, cols: ['#ffffff', '#e4dce4', '#ff6a4c'], size: 4 }); if (R() < 0.5) item('vale', e.x, e.y, { vy: -2 }); }
      else if (toca(e.x, e.y + 6, 16, 11, 1)) { if (S.hero.hurt(e.x)) { e.fim = true; sfx('paper'); fx.text(e.x, e.y - 10, 'ADVERTÊNCIA!', '#ff6a4c'); } }
      if (e.t > 520) { e.fim = true; fx.smoke(e.x, e.y, { n: 2 }); }
    };
    e.dr = g => { const X = e.x - S.cam.ix, pronto = e.t < e.esp; sombra(g, X, FL + 1, 7, 0.22); if (pronto && (e.t >> 2) & 1) g.ring(X, e.y, 13, 1, '#ff5040', 0.8); g.sprEx(art('aviao'), X, e.y, { rot: Math.cos(e.ang) < 0 ? e.ang - Math.PI : e.ang, flip: Math.cos(e.ang) < 0, s: pronto ? E.outBack(Math.min(1, e.t / 12)) : 1 }); };
    return poe(e);
  }

  /* =======================================================
     3. ATO 'cor': CORREDOR DA DIRETORIA
     ======================================================= */
  const LC = 1600, PORTA = 1223, QUAD = [[43, 0, 0], [99, 0, 1], [199, 1, 0], [299, 0, 2], [355, 0, 3], [455, 1, 1], [555, 0, 4], [611, 0, 5], [711, 1, 2], [839, 1, 3], [967, 1, 4], [1067, 0, 1], [1123, 0, 2]], TORTO = 6, PITO = ['PSIU!', 'CADÊ O CRACHÁ?', 'SEM CORRER!', 'ISSO É HORA?', 'JÁ BATEU O PONTO?', 'EU VI, HEIN!', 'COLUNA RETA!', 'ANOTADO!'];
  const texs = {}, tex = n => texs[n] || (texs[n] = n === 'laje' ? F8.texLaje() : KA.gfx.tex(art(n)));
  const VCOR = [[250, 160], [272, 160], [294, 160], ...[-2, -1, 0, 1, 2].map(i => [380 + i * 17, 100 + i * i * 5]), [470, 160], [492, 160], [514, 160], [690, 120], [712, 120], [752, 92], [770, 92], [810, 120], [832, 120], [890, 160], [912, 130], [934, 160], [956, 130], [978, 160], [1060, 160], [1120, 160], [1180, 160], ...[-2, -1, 0, 1, 2].map(i => [1290 + i * 17, 96 + i * i * 5]), [1370, 160], [1392, 160]];
  ATO.cor = {
    nome: null,
    ini(o) {
      S.larg = LC; S.cam = new KA.Cam(0, 0, LC, 216); S.clock = '17:51'; S.base = [{ x: -200, y: FL, w: LC + 400, h: 90 }, { x: -40, y: -400, w: 50, h: 800 }, { x: LC - 60, y: -400, w: 90, h: 800 }];
      S.hero = heroi(64, FL); for (const [x, y] of VCOR) S.itens.push({ tipo: 'vale', x, y: y + 8, vx: 0, vy: 0, t: x & 31, idade: 20, w: 16, h: 16 });
      S.itens.push({ tipo: 'pao', x: 1420, y: FL, vx: 0, vy: 0, t: 0, idade: 20, w: 16, h: 16 }); S.toc = 0; S.porta = 0; S.portaT = 0; S.quadro = { y: 60, vy: 0, st: 0, t: 0 }; S.passou = 0; au.play('final1');
      S.fofoca = null; S.gat = [[230, () => catraca(380, { dura: 520 })], [215, () => dica('pula', ['a'], 'PULE A CATRACA!', 1, 170)], [452, () => { carimbo(545); carimbo(600, { espera: 26 }); dica('sombra', ['lados'], 'SAIA DA SOMBRA!', 1, 130); }], [460, () => ui.radio('catraca', 'Correndo no corredor? *CARIMBO* nele!', { id: 'f8-r1', emo: 'bravo' })], [610, () => { catraca(702, { dura: 560 }); catraca(822, { espera: 24, dura: 560 }); }], [850, () => { aviao(S.cam.ix + 400, 78, { sx: -2.4, ang: Math.PI }); aviao(S.cam.ix + 410, 120, { sx: -1.8, ang: Math.PI }); dica('avi', ['b'], 'CHINELADA!', 1, 170); }], [860, () => ui.radio('catraca', 'Pisou no tapete? *ADVERTÊNCIA*, em duas vias!', { id: 'f8-r2', emo: 'malandro' })], [1000, () => { for (let i = 0; i < 4; i++) carimbo(1060 + i * 48, { espera: i * 20 }); }], [1170, () => catraca(1290, { dura: 520 })], [1350, () => dica('bate', ['b'], 'BATA NA PORTA!', 1, 420)]];
      if (o.volta) { S.cam.snap(S.hero); return; }
      S.hero.visible = false; S.hero.lock = true; S.cam.snap(S.hero);
      S.rot = KA.co(function* () {
        const h = S.hero; S.voo = { x: 430, y: 60, r: 0 }; yield 26; sfx('whoosh'); let n = 40; for (let i = 0; i <= n; i++) { const k = i / n; S.voo.x = U.lerp(430, 64, k); S.voo.y = 72 - Math.sin(k * Math.PI * 0.9) * 26 + k * k * 88; S.voo.r = -k * 15; if (i % 4 === 0) fx.smoke(S.voo.x, S.voo.y, { n: 1, size: 5 }); yield 1; }
        S.voo = null; h.visible = true; h.pose = 'lie'; h.face = 1; fx.shake(6, 18); sfx('impact'); fx.dust(64, FL, 10); fx.text(64, FL - 34, 'BARRADO!', '#ff6a4c'); yield 56; h.pose = null; sfx('step'); yield 14;
        yield* fala('ini', [['catraca', 'malandro', 'Falar com a *diretoria*? Só com HORA MARCADA! Volte para a recepção.', { sfx: 'radio' }], ['kinhu', 'bravo', 'Ele me *catracou* pra fora da sala!'], { who: 'bia', emo: 'serio', text: 'Kinhu, são *17h51*. Ele só manda enquanto durar o expediente...', sfx: 'radio' }, ['bia', 'feliz', 'Aguenta firme até as *18h em ponto*! A sala é no fim do corredor!']]);
        h.lock = false; dica('anda', ['lados'], 'SEGURE ' + tecla('b') + ' E CORRA', 1, 130);
      });
    },
    up() {
      const h = S.hero; upLado({ look: 40, grito: limpa });
      // quem fica parado sem saber o que fazer ganha uma seta
      if (h.lock || S.dica || Math.abs(h.x - (S.xp || 0)) > 24) { S.xp = h.x; S.parado = 0; } else if (++S.parado > 420 && S.porta === 0 && h.x < 1360) { S.parado = 0; dica('poraqui', ['dir'], 'A SALA DELE É PARA LÁ!', 99, 170); }
      while (S.gat.length && h.x > Math.min(...S.gat.map(q => q[0]))) { const i = S.gat.reduce((m, q, j) => (q[0] < S.gat[m][0] ? j : m), 0); S.gat.splice(i, 1)[0][1](); }
      // os retratos do funcionário do mês reclamam de quem passa
      if (!S.fofoca) { const i = QUAD.findIndex(([x, k], n) => !k && n !== TORTO && Math.abs(x - S.cam.ix * PAR + S.cam.ix - h.x) < 16 && !visto['q' + n]); if (i >= 0) { visto['q' + i] = 1; S.fofoca = { i, t: 0, s: PITO[(visto.pito = (visto.pito || 0) + 1) % PITO.length] }; sfx('huh', { vol: 0.35, rate: 1.4 }); } } else if (++S.fofoca.t > 84) S.fofoca = null;
      // quadro torto: chinelada derruba e mostra o cofre
      const w = S.cam.ix * PAR, Q = S.quadro, qx = QUAD[TORTO][0] - w + S.cam.ix;
      if (Q.st === 0) { const s = h.shots.find(s => Math.abs(s.x - qx) < 20 && Math.abs(s.y - 62) < 28); if (s) { Q.st = 1; Q.vy = -2; sfx('hit'); fx.spark(s.x, s.y, { size: 7 }); } }
      else if (Q.st === 1) { Q.vy += 0.3; Q.y += Q.vy; Q.t++; if (Q.y > 156) { Q.st = 2; sfx('glass'); fx.burst(qx, 150, { n: 16, spd: 2.6, up: 1, cols: ['#f0b03c', '#ffe08c', '#ffffff'] }); item('fig', qx, 66, { i: 0, vy: -2, vx: 0.4 }); ui.radio('catraca', 'O meu *COFRE*! Quer dizer... o meu quadro!', { emo: 'susto', id: 'f8-cofre' }); } }
      // porta: "bata antes de entrar"
      const px = PORTA - w + S.cam.ix; if (S.porta === 0 && h.x > px - 130) for (const s of h.shots) if (!s.toc && Math.abs(s.x - px) < 58 && s.y < 165) { s.toc = 1; S.toc++; S.portaT = 12; s.back = true; sfx('door', { rate: 1.3 }); fx.text(px + [0, -66, 66, 0][S.toc], 96, ['', 'TOC!', 'TOC! TOC!', 'POU!!!'][S.toc], '#ffe49a', { big: 2 }); fx.shake(2 + S.toc, 8); if (S.toc >= 3) this.abre(px); }
      if (S.portaT > 0) S.portaT--;
      if (S.porta === 0 && h.x > px - 60 && S.t % 400 === 0) dica('bate2', ['b'], 'BATA NA PORTA!', 9, 200);
    },
    abre(px) {
      const h = S.hero; S.porta = 0.5; h.lock = true; S.dica = null; S.rot = KA.co(function* () {
        yield () => h.ground && !h.dead; h.face = 1; yield 24; yield* fala('porta', [['catraca', 'bravo', 'QUEM É?!', { sfx: 'radio' }], ['kinhu', 'malandro', 'É o *HOME OFFICE*.'], ['catraca', 'grito', 'NÃÃÃO!']]);
        S.porta = 1; sfx('break'); sfx('door'); fx.shake(6, 16); fx.burst(px, 100, { n: 20, spd: 3.4, cols: ['#ffd080', '#ff8a48', '#8a4040'] }); limpa(); S.itens = S.itens.filter(q => q.tipo !== 'vale' || q.x < px - 200); yield 20;
        const d = () => px - h.x; h.auto = { right: d() > 0, left: d() < 0 }; let n = 0; while (Math.abs(d()) > 4 && n++ < 200) { h.auto = { right: d() > 0, left: d() < 0 }; yield 1; } h.auto = null; h.x = px; h.vx = 0; h.visible = false; S.entra = { x: px, k: 0 }; sfx('step');
        for (let i = 0; i <= 34; i++) { S.entra.k = i / 34; if (i % 9 === 0) sfx('step'); yield 1; } S.iris = { x: px - S.cam.ix, y: 128, k: 0, v: 1 / 26 }; yield 30; monta('dir'); });
    },
    fundo(g) {
      const w = S.cam.ix * PAR; g.layer(art('cor:parede'), w, 0); const Q = S.quadro;
      QUAD.forEach(([x, k, i], n) => { const X = x - w; if (X < -70 || X > W + 70) return; if (n === TORTO) { g.spr(art('cofre'), X, 62); if (Q.st === 0) g.sprEx(art('quadros')[i], X, 62, { rot: 0.13 + Math.sin(S.t * 0.05) * 0.03 }); else if (Q.st === 1) g.sprEx(art('quadros')[i], X, Q.y, { rot: 0.13 + Q.t * 0.06 }); else g.sprEx(art('quadros')[i], X + 6, 143, { rot: 1.5, sy: 0.7 }); return; } const F = S.fofoca; if (F && F.i === n) { g.sprEx(art('quadros')[i], X, 60, { rot: Math.sin(F.t * 0.9) * 0.05 * Math.max(0, 1 - F.t / 40) }); balao(g, X, 88 - Math.round(E.outBack(Math.min(1, F.t / 10)) * 2), F.s); return; } g.spr(art(k ? 'placas' : 'quadros')[i], X, k ? 62 : 60); });
      const dx = PORTA - w + (S.portaT > 0 ? Math.round(Math.sin(S.portaT * 2) * 2) : 0); if (dx > -60 && dx < W + 60) { g.spr(art('porta')[S.porta === 1 ? 1 : 0], dx, 150); if (S.porta < 1) g.sprEx(art('batasign'), dx, 74, { rot: S.portaT > 0 ? Math.sin(S.portaT) * 0.08 : 0 }); else g.sprEx(art('luz:amar'), dx, 96, { s: 2.6, blend: 'add', alpha: 0.6 }); }
      const cam = g.cam7({ x: S.cam.ix + 192, y: 298, z: CZ, hor: HOR, f: FOC }); g.mode7(tex('cor:piso'), cam, { y0: 150 });
      for (let x = -(w % 128) + 7; x < W + 16; x += 128) { const cab = Math.abs(x - dx) < 56; if (cab) continue; g.spr(art('arandela'), x, 60); g.sprEx(art('luz:amar'), x, 52, { s: 1.5 + Math.sin(S.t * 0.04 + x) * 0.05, blend: 'add', alpha: 0.7 }); }
    },
    des(g) {
      this.fundo(g); desE(g, -1); desE(g, 0); desItens(g); if (S.voo) { const v = S.voo; sombra(g, v.x, FL + 1, 9); g.sprEx(KA.heroActor('f8').get('hurt', 0, -62), v.x, v.y - 16, { rot: v.r, s: 1.15 }); }
      if (S.entra) { const q = S.entra, s = U.lerp(1, 0.7, q.k); g.sprEx(KA.heroActor('f8').at('walk', S.t, 180), q.x - S.cam.ix, U.lerp(FL, 147, q.k), { s }); } else desHeroi(g); desE(g, 1); fx.draw(g, S.cam.ix, 0);
      if (S.dica) desDica(g, S.hero.x - S.cam.ix, S.hero.y - S.hero.h - 12);
    },
    bot() {
      const h = S.hero, k = { right: true, b: false }; if (S.porta === 0 && S.gat.length === 0 && h.x > 1420) { k.right = h.x < 1440; k.left = h.x > 1480; k.b = S.t % 30 < 3; return k; }
      // figurinha: chinelada para cima no quadro torto
      const qx = QUAD[TORTO][0] - S.cam.ix * PAR + S.cam.ix, fig = S.itens.find(q => q.tipo === 'fig'); if (S.quadro.st === 0 && Math.abs(qx - h.x) < 10 && h.ground) return { up: true, b: S.t % 24 < 3 }; if (fig) return { right: fig.x > h.x + 4, left: fig.x < h.x - 4 }; if (S.quadro.st === 1) return {};
      for (const e of S.E) {
        const d = e.x - h.x; if (e.tipo === 'catraca' && e.t >= 0) { if (e.fase === 'mira' || e.fase === 'sobe') { if (d > 0 && d < 60) k.right = false; } else if (d > 0 && d < 62 && h.ground) k.a = true; if (!h.ground && h.vy < 0) k.a = true; k.b = d < 80 && d > 0; }
        if (e.tipo === 'carimbo' && e.t >= 0 && (e.fase === 'mira' || e.fase === 'cai') && d > -10 && d < 44) { k.right = false; if (d < 24) k.left = true; }
        if (e.tipo === 'aviao' && Math.abs(d) < 120) { k.right = false; if (d < 0) k.left = true; k.b = S.t % 20 < 3; if (e.y < h.y - 44) { k.up = true; } }
      }
      if (!h.ground && h.vy < 0 && !k.right) k.right = true; if (!h.ground) k.a = true; return k;
    },
  };

  /* =======================================================
     4. ATO 'dir': SR. CATRACA NA DIRETORIA
     ======================================================= */
  const FURIA = ['SR. CATRACA', 'SR. CATRACA, FURIOSO', 'SR. CATRACA, EM CURTO'];
  // a sala (também usada quando o piso sobe para a cobertura). est: 0 inteira, 1 vidro quebrado, 2 em curto
  function sala(g, camX, est, t) {
    const w = camX * PAR, oy = g.oy; g.clip(0, 18 + oy, W, 84); g.layer(art('ceu:dir'), 0, 18); g.layer(art('nuvens1'), camX * 0.08 + 40 + t * 0.06, 22); g.layer(art('nuvens2'), camX * 0.12 + 300 + t * 0.03, 48); g.layer(art('cidade1'), camX * 0.15, 48); g.layer(art('cidade2'), camX * 0.25 + 14, 20); g.clip();
    g.layer(art('dir:parede'), w, 0, { noWrap: true });
    F8.JAN.forEach(([x, jw], i) => { const v = est > 0 ? 1 : 0, b = v ? Math.sin(t * 0.13 + i) * 5 + (S.world && S.world.wind ? 5 : 0) : Math.sin(t * 0.03 + i); if (v) g.spr(art('cacosjanela'), x - w, 26); const c = art('cortina'); g.quad(c, [[x - 3 - w, 22], [x + 19 - w, 22], [x + 19 - w + b, 104], [x - 3 - w + b * 0.7, 104]]); g.quad(c, [[x + jw + 3 - w, 22], [x + jw - 19 - w, 22], [x + jw - 19 - w + b, 104], [x + jw + 3 - w + b * 0.7, 104]]); g.spr(art('bando'), x - 12 - w, 18); });
    g.mode7(tex('dir:piso'), g.cam7({ x: camX + 192 + 32, y: 298, z: CZ, hor: HOR, f: FOC }), { y0: 150 + oy });
    if (est > 1) { // em curto: apagão, com o giroflex dele varrendo a sala
      const a = t * 0.045, pisca = t % 97 < 4 || t % 151 < 3; g.colorMath('#2c2440', 'sub', pisca ? 0.1 : 0.72, 0, H); for (const q of [0, Math.PI]) { const x = 192 + Math.sin(a + q) * 260, l = 30 + Math.abs(Math.sin(a + q)) * 50, k = Math.max(0, Math.cos(a + q)); if (k > 0.05) { g.poly([[x - l, 0], [x + l, 0], [x + l * 1.3, 150 + oy], [x - l * 1.3, 150 + oy]], '#c82038', { alpha: 0.26 * k }); g.poly([[x - l * 1.3, 150 + oy], [x + l * 1.3, 150 + oy], [x + l * 2, H], [x - l * 2, H]], '#ff3040', { alpha: 0.2 * k }); } }
    }
  }
  // rachaduras que descem do teto (k = 0..1)
  const RACHA = [0, 1, 2, 3, 4, 5, 6].map(i => { const q = U.rng(40 + i), p = [[30 + i * 70 + q() * 20, 0]]; while (p[p.length - 1][1] < 150) { const [x, y] = p[p.length - 1]; p.push([x + (q() - 0.5) * 22, y + 7 + q() * 12]); } return p; });
  function rachaduras(g, camX, k) { const w = camX * PAR; RACHA.forEach((p, i) => { const n = Math.floor((p.length - 1) * U.clamp01(k * 1.4 - i * 0.06)); for (let j = 0; j < n; j++) { const [x0, y0] = p[j], [x1, y1] = p[j + 1], e = Math.max(0, 1.6 - j * 0.16); g.poly([[x0 - w - e, y0], [x0 - w + e, y0], [x1 - w + e * 0.8, y1], [x1 - w - e * 0.8, y1]], '#1c0a18'); g.line(x0 - w + e + 1, y0, x1 - w + e + 1, y1, '#b06a68', 0.7); if (j % 3 === 1) g.line(x1 - w, y1, x1 - w + (i & 1 ? 9 : -9), y1 + 6, '#1c0a18'); } }); }
  const novoCat = (x, y) => ({ x, y, vx: 0, vy: 0, w: 34, h: 66, face: -1, anim: 'idle', at: 0, yaw: null, inv: 0, flash: 0, furia: 0, hp: 30, max: 30, tonto: false, giro: false, braco: null, t: 0, vis: true, tomaT: 0 });
  const vira = () => { const b = S.b; b.face = S.hero.x < b.x ? -1 : 1; };
  const poseCat = (a, y = null) => { if (S.b.anim !== a) { S.b.anim = a; S.b.at = 0; } S.b.yaw = y; };
  // anda na direção do Kinhu por n ticks (é a hora de bater nele)
  function* passeia(n, v = 0.75) { const b = S.b; for (let i = 0; i < n; i++) { vira(); const d = Math.abs(S.hero.x - b.x); poseCat(d > 46 ? 'walk' : 'idle'); if (d > 46) b.x += b.face * v; yield 1; } }
  function* cansa(n) { poseCat('cansado'); S.b.vx = 0; sfx('groan', { rate: 0.7 }); for (let i = 0; i < n; i++) { if (i % 16 === 0) fx.smoke(S.b.x + S.b.face * 10, S.b.y - 66, { n: 1, c: '#e8dcc8', size: 5 }); yield 1; } }
  // investida de touro: cava o chão, corre e dá de cara na parede
  function* investida(vezes = 1) {
    const b = S.b; for (let q = 0; q < vezes; q++) {
      vira(); poseCat('cava'); sfx('charge', { vol: 0.7 }); dica('touro', ['a'], 'PULE POR CIMA!', 2, 110); const n = q ? av(50) : av(62); for (let i = 0; i < n; i++) { if (i < n - 14) vira(); if (i % 5 === 0) fx.dust(b.x - b.face * 14, FL, 1); yield 1; }
      const dir = b.face, vm = G.by(3.5, 4.2, 5); poseCat('touro'); sfx('roar', { vol: 0.7 }); b.w = 40; b.h = 42; b.vx = 0; for (;;) { b.vx = U.approach(b.vx, dir * vm, 0.22); b.x += b.vx; if (S.t % 3 === 0) fx.dust(b.x - dir * 16, FL, 1); if ((dir > 0 && b.x > 412) || (dir < 0 && b.x < 36)) break; yield 1; }
      b.x = dir > 0 ? 412 : 36; b.vx = 0; b.w = 34; b.h = 66; fx.shake(7, 20); sfx('impact'); sfx('metal'); fx.burst(b.x + dir * 16, FL - 34, { n: 12, spd: 3, cols: ['#ffffff', '#ffe070', '#c9b4b8'] }); if (q === vezes - 1) { poseCat('tonto'); b.tonto = true; for (let i = 0; i < G.by(150, 120, 88); i++) { if (i % 20 === 0) sfx('huh', { vol: 0.3, rate: 0.8 }); yield 1; } b.tonto = false; } else { poseCat('idle'); yield 12; }
    }
  }
  /* varredura: os três braços da catraca esticam e giram em volta dele.
     alto = na altura da cabeça (agachar); baixo = plantando bananeira, rente ao chão (pular corda) */
  function* varredura(alto, voltas = 1, anda = 0) {
    const b = S.b, L = G.by(120, 150, 172), sentido = S.hero.x < b.x ? 1 : -1; vira(); poseCat(alto ? 'agacha' : 'pula'); if (!alto) { b.vy = -4.6; sfx('jump', { rate: 0.6 }); yield () => b.y >= FL; poseCat('bananeira', 0); sfx('land'); }
    sfx('warning', { vol: 0.5 }); dica(alto ? 'agacha' : 'corda', alto ? ['baixo'] : ['a'], alto ? 'AGACHE!' : 'PULE OS BRAÇOS!', 2, 170);
    const n = av(58), br = b.braco = { alto, L: 0, a: Math.PI / 2 + 0.3, v: 0, on: false, k: 0 }; b.giro = true; for (let i = 0; i < n; i++) { br.k = i / n; br.L = L * E.outCubic(br.k); yield 1; }
    br.on = true; const vm = (TAU / G.by(210, 180, 150)) * sentido; const T = Math.round(G.by(210, 180, 150) * voltas); for (let i = 0; i < T; i++) { br.v = U.approach(br.v, vm, 0.0016); br.a += br.v; b.yaw = (i * 11 * sentido) % 360; if (anda) b.x = U.clamp(b.x + Math.sign(S.hero.x - b.x) * anda, 60, 388); if (i % 20 === 0) sfx('whoosh', { vol: 0.3, rate: 0.8 }); yield 1; }
    br.on = false; for (let i = 0; i < 16; i++) { br.L *= 0.8; yield 1; } b.braco = null; b.giro = false; poseCat('idle');
  }
  function* carimbada(xs, gap = 24) { const b = S.b; vira(); poseCat('aponta'); sfx('whistle', { vol: 0.5, rate: 0.8 }); dica('sombra2', ['lados'], 'SAIA DA SOMBRA!', 1, 110); yield 18; for (const x of xs) { carimbo(typeof x === 'function' ? x() : x); yield gap; } yield 34; poseCat('idle'); }
  function* advertencias(n) { const b = S.b; for (let i = 0; i < n; i++) { vira(); poseCat('throw'); sfx('paper'); yield 9; aviao(b.x + b.face * 18, FL - 56, { sx: b.face * 1.6, ang: b.face > 0 ? -0.5 : Math.PI + 0.5 }); yield 17; } poseCat('idle'); yield 20; }
  function* brotacao(xs) { const b = S.b; vira(); poseCat('pisa'); yield 26; poseCat('idle'); fx.shake(5, 14); sfx('stomp'); fx.dust(b.x, FL, 6); for (const x of xs) catraca(x, { dura: 420, espera: 8, premio: 0 }); yield 50; }
  const hx = o => () => U.clamp(S.hero.x + (o || 0), 30, 418), lado = () => (S.hero.x < 224 ? 1 : -1);
  const FURIAS = [
    function* () { yield* passeia(70); for (;;) { yield* investida(); yield* passeia(50); yield* varredura(false, 1); yield* cansa(80); yield* passeia(30); yield* carimbada([hx(), hx(), hx()], 30); yield* passeia(60); yield* varredura(true, 1); yield* cansa(80); } },
    function* () { for (;;) { yield* advertencias(2); yield* passeia(70); yield* brotacao([lado() > 0 ? 300 : 148]); yield* investida(); yield* passeia(30); yield* varredura(false, 0.7); yield* varredura(true, 0.7); yield* cansa(90); S.vento = { t: 0, d: lado(), n: 200 }; yield* carimbada([hx(), hx(36), hx(-36), hx()], 26); yield* passeia(50); } },
    function* () { for (;;) { yield* investida(2); yield* passeia(16); yield* carimbada([60, 124, 188, 252, 316, 380].filter((x, i, a) => i !== a.findIndex(q => Math.abs(q - S.hero.x) < 40)), 9); yield* cansa(70); yield* varredura(true, 0.8, 0.5); yield* varredura(false, 0.8, 0.5); yield* cansa(90); yield* advertencias(3); yield* passeia(40); yield* brotacao([110, 338]); yield* passeia(40); } },
  ];
  function feriuCat(n) {
    const b = S.b; b.hp = Math.max(b.furia < 2 ? 20 - b.furia * 10 : 0, b.hp - n); b.inv = 26; b.flash = 9; b.tomaT = 12; sfx('bosshit', { rate: 0.9 + R() * 0.2 }); fx.hitstop(b.tonto ? 6 : 4); G.addStress(b.tonto ? 5 : 4); fx.burst(b.x, b.y - 46, { n: b.tonto ? 14 : 8, spd: 3, cols: ['#ffffff', '#ffe070', '#ff6a4c'] }); if (b.tonto) fx.text(b.x, b.y - 84, 'EM DOBRO!', '#ffe070'); G.score(b.tonto ? 200 : 100);
    const f = b.hp <= 0 ? 3 : b.hp <= 10 ? 2 : b.hp <= 20 ? 1 : 0; if (f > b.furia) { b.furia = f; b.ia = null; b.braco = null; b.giro = b.tonto = false; b.w = 34; b.h = 66; limpa(); chuva(b.x, b.y - 50, 8); f === 3 ? caiuCat() : viraFuria(f); }
  }
  // entre uma fúria e outra: ele voa pela janela (1) e entra em curto (2)
  function viraFuria(f) {
    const b = S.b, h = S.hero; S.cine = true; S.rot = KA.co(function* () {
      poseCat('voa'); fx.hitstop(10); fx.shake(8, 26); sfx('bigexplode', { vol: 0.6 }); b.vy = -5.6; b.vx = b.x < 224 ? 1.6 : -1.6; yield () => b.y >= FL; b.vx = 0; fx.shake(6, 16); fx.dust(b.x, FL, 10); sfx('land'); poseCat('ajoelha'); yield 34; h.lock = true; h.auto = null;
      if (f === 1) { S.est = 1; sfx('glass'); fx.flash('#fff4d8', 12, 0.5); fx.shake(8, 26); for (const [x, jw] of F8.JAN) fx.burst(x + jw / 2 - S.cam.ix * PAR + S.cam.ix, 62, { n: 18, spd: 4, up: 0.6, cols: ['#ffffff', '#ffd0a0', '#c890b0'], size: 4, life: 46 }); yield 24; yield* fala('fur1', [['catraca', 'susto', 'A minha *JANELA PANORÂMICA*!'], ['catraca', 'bravo', 'Vai ser descontada do seu salário! E do seu *VALE*!', { shake: 4 }], ['farofa', 'feliz', 'Au!', { sfx: 'bark' }]]); }
      else { sfx('zap'); fx.flash('#ff8060', 14, 0.4); for (let i = 0; i < 4; i++) { fx.burst(b.x, b.y - 50, { n: 8, spd: 3, cols: ['#ffe070', '#ffffff', '#ff6a4c'], kind: 'streak' }); sfx('zap', { vol: 0.5 }); yield 9; } S.est = 2; yield* fala('fur2', [['catraca', 'tonto', 'Bzzt... quem foi que autorizou... esse *CHINELO*?!'], ['catraca', 'grito', 'Agora é modo *BANCO DE HORAS*: você apanha hoje e descansa NUNCA!', { shake: 6, sfx: 'roar' }]]); }
      poseCat('ri'); sfx('robot'); if (G.hp < G.maxHp) item('pao', U.clamp(h.x + (b.x > h.x ? -40 : 40), 40, 408), 40, { vy: 0, dura: 1200 }); yield 40; S.cine = false; h.lock = false; G.checkpoint({ ato: 'dir', f }); b.ia = KA.co(FURIAS[f]);
    });
  }
  // fim do duelo: ele se liga na parede e o piso vira elevador até a cobertura
  function caiuCat() {
    const b = S.b, h = S.hero; S.cine = true; S.rot = KA.co(function* () {
      poseCat('voa'); fx.hitstop(16); fx.shake(9, 40); sfx('bossdie'); b.vy = -6.4; b.vx = b.x < 224 ? 1.2 : -1.2; yield () => b.y >= FL; b.vx = 0; sfx('land'); fx.shake(6, 16); fx.dust(b.x, FL, 12); poseCat('ajoelha'); yield 20; puxaVales(); yield 40; h.lock = true; h.auto = null; yield () => h.ground || h.dead; h.face = b.x > h.x ? 1 : -1; b.face = -h.face;
      yield* fala('caiu', [['kinhu', 'feliz', 'Acabou, Catraca! Desliga isso e vamos todos pra *CASA*!'], ['catraca', 'tonto', 'Casa... não... O expediente só acaba quando *EU* bater o ponto...'], ['catraca', 'grito', 'E eu vou me ligar no *PRÉDIO INTEIRO*!', { shake: 8, sfx: 'roar' }]]);
      poseCat('aponta'); S.tom = { x: b.x + b.face * 20, y: FL - 74 }; sfx('charge'); yield 26; const wx = b.x < 224 ? 30 : 418; for (let i = 0; i <= 26; i++) { S.tom.x = U.lerp(b.x + b.face * 20, wx, E.inCubic(i / 26)); S.tom.y = U.lerp(FL - 74, 96, i / 26) - Math.sin(i / 26 * Math.PI) * 20; yield 1; }
      sfx('zap'); sfx('thunder'); fx.flash('#ffffff', 18, 0.7); fx.shake(10, 90); for (let i = 0; i < 40; i++) { S.racha = (i + 1) / 40; if (i % 5 === 0) { fx.dust(S.cam.ix + R() * W, 20, 2); fx.burst(S.cam.ix + R() * W, 14, { n: 3, spd: 1.2, cols: ['#c8a0a0', '#8a5058'], life: 50 }); } if (i % 10 === 0) sfx('break', { vol: 0.5 }); if (i % 4 === 0) { fx.burst(b.x, b.y - 40, { n: 6, spd: 4, cols: ['#ffffff', '#60a8ff', '#ffe070'], kind: 'streak' }); fx.burst(wx, 96, { n: 4, spd: 3, cols: ['#ffffff', '#60a8ff'] }); } b.x += (i & 1 ? 1 : -1) * 2; if (i % 12 === 0) sfx('zap', { vol: 0.6 }); yield 1; }
      b.vis = false; S.tom = null; fx.burst(b.x, b.y - 36, { n: 34, spd: 5, cols: ['#ffffff', '#ffe070', '#60a8ff'], kind: 'dot', size: 5 }); sfx('warp'); yield 34; h.pose = null; sfx('siren', { vol: 0.5 }); yield* fala('sobe', [['kinhu', 'susto', 'Por que o chão tá *TREMENDO*?', { shake: 5 }], ['bia', 'grito', 'Kinhu! O prédio inteiro tá se *MEXENDO*! Segura firme!', { sfx: 'radio' }]]);
      monta('cob', { sobe: true, camX: S.cam.ix, hx: h.x, racha: 1 }); });
  }
  ATO.dir = {
    ini(o) {
      S.clock = '17:53'; S.larg = 448; S.base = [{ x: -200, y: FL, w: 900, h: 90 }, { x: -40, y: -400, w: 48, h: 800 }, { x: 440, y: -400, w: 48, h: 800 }]; S.est = 0; S.vento = null; S.papeis = [];
      S.hero = heroi(70, FL); S.b = novoCat(330, FL); if (o.f) { S.b.furia = o.f; S.b.hp = 30 - o.f * 10; S.est = o.f; } S.cam.snap(S.hero); const h = S.hero, b = S.b; S.cine = true; h.lock = true; S.iris = { x: 80, y: 140, k: 1, v: -1 / 24 }; au.play('final1'); if (!o.f) G.checkpoint({ ato: 'dir' }, !!G.opts.retry);
      S.rot = KA.co(function* () { yield 26; if (o.f) { poseCat('ri'); sfx('robot'); yield 40; S.cine = false; h.lock = false; b.ia = KA.co(FURIAS[o.f]); return; } yield* fala('duelo', [['catraca', 'normal', 'Sente-se. Isto é uma reunião de *ALINHAMENTO*.'], ['kinhu', 'bravo', 'Isso podia ser um *E-MAIL*!'], ['catraca', 'grito', 'PODIA. Mas eu prefiro *PRESENCIAL*!', { shake: 6, sfx: 'roar' }]]); ui.banner('SR. CATRACA', { kind: 'slam', sub: 'DIRETOR DE PRESENÇA', h: 26, t: 84, y: 84 }); poseCat('ri'); yield 56; poseCat('idle'); S.cine = false; h.lock = false; dica('bater', ['b'], 'CHINELADA NELE!', 1, 190); b.ia = KA.co(FURIAS[0]); });
    },
    up() {
      const h = S.hero, b = S.b; b.t++; b.at++; if (b.inv > 0) b.inv--; if (b.flash > 0) b.flash--; if (b.tomaT > 0) b.tomaT--;
      if (S.vento) { const v = S.vento; v.t++; const f = v.t < av(50) ? 0 : Math.min(1, (v.t - av(50)) / 20) * (v.t > v.n ? 0 : 1); S.world.wind = v.d * 0.055 * f; if (v.t === 1) sfx('gust'); if (v.t % 4 === 0) fx.add({ x: v.d > 0 ? S.cam.ix - 8 : S.cam.ix + W + 8, y: 30 + R() * 130, vx: v.d * (3 + R() * 3), vy: R() - 0.4, life: 120, size: 3 + R() * 3, c: ['#ffffff', '#e4dce4', '#ffd0a0'][v.t % 3], kind: 'sq', flut: R() * 6 }); if (v.t > v.n + 20) { S.vento = null; S.world.wind = 0; } }
      upLado({ look: 14, grito() { limpa(); if (b.ia && b.hp > 0) { b.braco = null; b.giro = false; feriuCat(3); if (!S.cine) { b.tonto = true; const f = b.furia; b.ia = KA.co(function* () { poseCat('tonto'); yield 150; b.tonto = false; yield* FURIAS[f](); }); } } } });
      if (b.vy || b.y < FL) { b.vy += 0.3; b.y += b.vy; b.x = U.clamp(b.x + (S.cine ? b.vx : 0), 36, 412); if (b.y >= FL) { b.y = FL; b.vy = 0; } }
      if (S.cine || h.dead) return; if (b.ia) b.ia.update(); if (S.cine) return;
      if (b.vis && toca(b.x, b.y, b.w - 8, b.h - 6, 3) && !b.tonto && b.anim !== 'cansado') h.hurt(b.x);
      const br = b.braco; if (br && br.on) for (let j = 0; j < 3; j++) { const a = br.a + (j * TAU) / 3, dx = h.x - b.x; if (dx * Math.cos(a) > 0 && Math.abs(dx * Math.cos(a)) < br.L + 5 && Math.abs(dx * Math.sin(a)) < 8) { if (br.alto ? h.y > FL - 32 && h.y - h.h < FL - 25 : h.y > FL - 14) h.hurt(b.x); } }
      const s = chinelada(b); if (s) { if (b.giro) { s.mark(b, true); sfx('tac'); fx.text(b.x, b.y - 74, 'CLANG!', '#c9b4b8'); } else if (!b.inv) { s.mark(b); feriuCat(b.tonto ? 2 : 1); } }
    },
    bracos(g, frente) {
      const b = S.b, br = b.braco; if (!br) return; const gm = art('r:gomo:P'), bo = art('r:bola:M'), y0 = br.alto ? 29 : 9;
      if (!frente) { const X = b.x - S.cam.ix, k = br.on ? 0.55 : 0.4 + 0.4 * ((S.t >> 3) & 1); for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU + S.t * 0.02; if (i & 1) continue; const p = P2(b.x + Math.cos(a) * br.L, -Math.sin(a) * br.L * 0.35, 0); g.rect(p.x - 2, p.y, 4, 1, br.on ? '#ff4850' : '#ffe070', k); } }
      for (let j = 0; j < 3; j++) { const a = br.a + (j * TAU) / 3, z = -Math.sin(a) * br.L * 0.35; if (z < 0 !== frente) continue; const n = 8; for (let i = 1; i <= n; i++) { const t = i / (n + 0.6), p = P2(b.x + Math.cos(a) * br.L * t, z * t, y0 + (br.on ? 0 : (1 - br.k) * 12)); g.sprEx(gm, p.x, p.y, { s: p.s * 1.05, alpha: br.on ? 1 : 0.75 }); } const p = P2(b.x + Math.cos(a) * br.L, z, y0 + (br.on ? 0 : (1 - br.k) * 12)); g.sprEx(bo, p.x, p.y, { s: p.s * 1.45, tint: br.on ? undefined : ['#ffe070', 0.5] }); if (br.on) { const q = P2(b.x + Math.cos(a) * br.L, z, 0); sombra(g, q.x, q.y + 1, 9 * q.s, 0.25); } }
    },
    desCat(g) {
      const b = S.b; if (!b.vis) return; const a = F8.cat(), giro = b.yaw !== null, bm = giro ? a.get(b.anim, 0, U.mod(Math.round(b.yaw / 45) * 45, 360)) : a.at(b.anim, b.at, 62), x = b.x - S.cam.ix + (b.tomaT > 0 ? ((b.tomaT >> 1) & 1 ? 2 : -2) : 0), fl = !giro && b.face < 0, tint = b.flash > 5 ? ['#ffffff', 0.75] : S.est > 1 && !S.cine ? ['#ff4020', 0.12 + Math.sin(S.t * 0.1) * 0.1] : undefined;
      const k = U.clamp01((FL - b.y) / 120); sombra(g, x, FL + 1, 20 - k * 8); if (b.y >= FL - 1) g.sprEx(bm, x, FL + 1, { flipY: true, alpha: 0.16, flip: fl }); g.sprEx(bm, x, b.y + 1, { flip: fl, tint, sx: b.tomaT > 6 ? 0.9 : 1, sy: b.tomaT > 6 ? 1.08 : 1 });
      if (b.tonto) for (let i = 0; i < 4; i++) { const q = S.t * 0.1 + (i * TAU) / 4; g.spr(KA.icon('fig'), Math.round(x + Math.cos(q) * 20 - 3), Math.round(b.y - 84 + Math.sin(q) * 5)); }
      if (S.est > 1 && S.t % 14 === 0 && !S.cine) fx.smoke(b.x, b.y - 70, { n: 1, c: '#6a5a78', size: 6 });
    },
    des(g) {
      sala(g, S.cam.ix, S.est, S.t); if (S.racha) rachaduras(g, S.cam.ix, S.racha); desE(g, -1); this.bracos(g, false); desE(g, 0); this.desCat(g); desItens(g); desHeroi(g, { reflexo: true }); this.bracos(g, true); desE(g, 1); if (S.tom) g.sprEx(art('tomada'), S.tom.x - S.cam.ix, S.tom.y, { flip: S.b.face < 0 }); fx.draw(g, S.cam.ix, 0);
      if (S.dica) desDica(g, S.hero.x - S.cam.ix, S.hero.y - S.hero.h - 12);
    },
    chefe: () => ({ name: FURIA[Math.min(2, S.b.furia)], hp: S.b.hp, max: S.b.max }),
    bot() {
      const h = S.hero, b = S.b, k = {}, d = b.x - h.x, ad = Math.abs(d), quer = b.tonto || b.anim === 'cansado' ? 70 : 118; let dir = 0; if (ad < quer - 14) dir = -Math.sign(d); else if (ad > quer + 26) dir = Math.sign(d); if ((h.x < 26 && dir < 0) || (h.x > 422 && dir > 0)) dir = 0;
      if (h.x < 40 && d > 0 && ad < 70) dir = 1; if (h.x > 408 && d < 0 && ad < 70) dir = -1;
      const br = b.braco; if (br) { if (br.alto) k.down = ad < br.L + 16; else if (br.on) for (let j = 0; j < 3; j++) for (let f = 2; f < 15; f++) { const a = br.a + br.v * f + (j * TAU) / 3; if (d && -d * Math.cos(a) > 0 && Math.abs(d * Math.sin(a)) < 9 && Math.abs(d * Math.cos(a)) < br.L + 8 && f < 12) k.a = true; } dir = 0; }
      if (b.anim === 'touro' && Math.sign(b.vx) === -Math.sign(d) && ad < 92) { k.a = true; dir = Math.sign(d); }
      for (const e of S.E) { const q = e.x - h.x; if (e.tipo === 'carimbo' && e.t >= 0 && (e.fase === 'mira' || e.fase === 'cai') && Math.abs(q) < 34) { dir = q > 0 ? -1 : 1; if (h.x < 40) dir = 1; if (h.x > 408) dir = -1; } if (e.tipo === 'catraca' && e.t >= 0 && Math.abs(q) < 52) { if (e.fase === 'mira') dir = q > 0 ? -1 : 1; else if (dir === Math.sign(q) || b.anim === 'touro') k.a = true; else if (Math.abs(q) < 30) dir = -Math.sign(q) || 1; } if (e.tipo === 'aviao' && Math.hypot(q, e.y - h.y + 18) < 90) { if (Math.sign(q) === h.face && Math.abs(e.y - h.y + 20) < 16) k.b = S.t % 16 < 3; else if (Math.hypot(q, e.y - h.y + 18) < 34) k.a = true; } }
      if (dir > 0) k.right = true; if (dir < 0) k.left = true; if (!k.a && h.shots.length === 0 && ad < 190 && !b.giro) { if (h.face !== Math.sign(d)) { if (!dir) { if (d > 0) k.right = true; else k.left = true; } } else k.b = k.b || S.t % 18 < 3; } if (!h.ground && h.vy < 0) k.a = true; k.c = G.stress >= 100 && S.t % 30 === 0; return k;
    },
  };

  /* =======================================================
     5. ATO 'cob': CATRACATRON 9000 VEM CHEGANDO
     ======================================================= */
  const NOMES = ['CATRACATRON 9000', 'CATRACATRON 9000 PLUS', 'CATRACATRON 9000 PREMIUM'], CORTE = [10, 7, 4, 0], PERTO = [0.27, 0.6, 0.95], PONTO = ['joelhos', 'olhos', 'boca'];
  const yR = k => (k < 0.4 ? 113 - 67 * k : k < 0.6 ? 146 : 146 + (k - 0.6) * 103);     // longe: pés no horizonte; perto: só o peito aparece
  const novoRobo = k => ({ x: 192, y: yR(k), k, alvoK: k, vk: 0.004, dy: 0, dx: 0, rot: 0, cx: 0, cy: 0, crot: 0, boca: 0, bocaA: 0, giro: 0, vg: 0.05, vgA: 0.05, olho: 'bravo', cor: 'verm', olhar: 0, led: 'HORA EXTRA', ledT: 0, mao: [0, 1].map(i => ({ x: (i ? 1 : -1) * 150, y: -46, t: 'punho', s: 1, rot: 0 })), pernas: [0, 0], luz: { joelhos: 0, boca: 0 }, mestre: true, flash: 0, sem: new Set(), fora: [false, false], t: 0, tonto: 0, pose: null });
  const POSE = {
    ergue: (i, sg, t) => ({ x: sg * 122, y: (S.r.k > 0.8 ? 84 : 126) + Math.sin(t * 0.3) * 4 }), agarra: (i, sg, t) => ({ x: sg * 168 + Math.sin(t * 0.9 + i) * 4, y: 34 + Math.cos(t * 0.8) * 3, t: 'garra', s: 1.15, v: 0.16 }),
    orelhas: (i, sg, t) => ({ x: sg * 60, y: 112 + Math.sin(t * 0.7) * 3, t: 'palma', v: 0.3 }), peito: (i, sg, t) => ({ x: sg * 52, y: 10 + (Math.sin(t * 0.35 + i * Math.PI) > 0 ? 16 : 0), v: 0.4 }), mira: (i, sg, t) => ({ x: sg * 138, y: 60 + Math.sin(t * 0.1 + i) * 5, t: 'palma' }),
  };
  function animaRobo(r, alvoX) {
    r.t++; r.ledT++; r.vg = U.lerp(r.vg, r.vgA, 0.05); r.giro += r.vg; if (r.flash > 0) r.flash = Math.max(0, r.flash - 0.07); if (r.tonto > 0) r.tonto--;
    r.k = U.approach(r.k, r.alvoK, r.vk); r.y = (r.yFixo || yR(r.k)) + r.dy; r.x = 192 + r.dx; r.olhar = U.lerp(r.olhar, U.clamp((alvoX - 192) / 150, -1, 1), 0.07); const z = r.tonto > 0;
    r.cx = Math.sin(r.t * 0.021) * 3 + (z ? Math.sin(r.t * 0.8) * 5 : 0); r.cy = Math.sin(r.t * 0.05) * 2.5; r.crot = Math.sin(r.t * 0.017) * 0.02 + (z ? Math.sin(r.t * 0.25) * 0.12 : 0); r.boca = U.lerp(r.boca, z ? 0.5 : r.bocaA, 0.14); r.olho = z ? 'tonto' : r.olhoA || (r.t % 230 < 7 ? 'pisca' : 'bravo');
    for (let i = 0; i < 2; i++) { const m = r.mao[i], sg = i ? 1 : -1, a = (r.pose && r.pose(i, sg, r.t)) || (r.yFixo ? { x: sg * 196, y: 8 + Math.sin(r.t * 0.05 + i * 2) * 3 } : { x: sg * 150, y: -46 + Math.sin(r.t * 0.05 + i * 2) * 6 }) /* no telhado solto, os punhos se apoiam na beirada */, v = a.v || 0.1; m.x = U.lerp(m.x, a.x, v); m.y = U.lerp(m.y, a.y, v); m.s = U.lerp(m.s, a.s || 1, 0.1); m.rot = U.lerp(m.rot, a.rot || 0, 0.12); m.t = r.fora[i] ? null : a.t || 'punho'; m.atras = !!a.atras; }
  }
  const pontoRobo = (x, y) => { const r = S.r, co = Math.cos(r.rot), si = Math.sin(r.rot); return [r.x + (x * co + y * si) * r.k, r.y + (x * si - y * co) * r.k]; };
  const pontos = tipo => { const r = S.r; return (tipo === 'joelhos' ? [[-48, -90 + r.pernas[0]], [48, -90 + r.pernas[1]]] : tipo === 'olhos' ? [[-23 + r.cx, 122 + r.cy], [23 + r.cx, 122 + r.cy]] : [[r.cx, 66 + r.cy]]).map(q => pontoRobo(q[0], q[1])); };
  // braço comprido: sai do ombro lá no fundo e vem até o ponto (X, Y) da frente, crescendo
  function bracao(g, i, X, Y, s, alt = 70) { const [x0, y0] = pontoRobo((i ? 1 : -1) * 104, 44), k0 = S.r.k, mx = (x0 + X) / 2 + (i ? 1 : -1) * 20, my = Math.min(y0, Y) - alt, n = 9; for (let j = 0; j <= n; j++) { const t = (j + 0.5) / (n + 1), u = 1 - t, q = U.lerp(k0, s, t), T = q > 0.74 ? 'G' : 'M'; g.sprEx(art('r:gomo:' + T), u * u * x0 + 2 * u * t * mx + t * t * X, u * u * y0 + 2 * u * t * my + t * t * Y, { s: q / F8.TAM[T], rot: t * (i ? 1 : -1) }); } }

  /* ---- roteiro: passos, ponto fraco, ajudantes ---- */
  function* passosR(n, k1) { const r = S.r, k0 = r.k; for (let q = 1; q <= n; q++) { const i = q & 1, m = 24; for (let j = 0; j <= m; j++) { const s = Math.sin((j / m) * Math.PI); r.pernas[i] = s * 26; r.k = r.alvoK = U.lerp(k0, k1, (q - 1 + E.inOut(j / m)) / n); r.dy = -s * 9 * r.k; r.rot = s * 0.035 * (i ? 1 : -1); yield 1; } r.rot = r.dy = 0; r.pernas[i] = 0; fx.shake(1 + r.k * 8, 12); sfx('stomp', { vol: 0.35 + r.k * 0.65, rate: 1.25 - r.k * 0.5 }); yield 7; } }
  const fecha = () => { const r = S.r; S.alvo = null; r.cor = 'verm'; r.luz.joelhos = r.luz.boca = 0; r.brilhoOlho = 0; r.bocaA = 0; r.olhoA = null; };
  function* abre(n, tipo = PONTO[S.et]) { const r = S.r; if (S.alvo) fecha(); S.alvo = { tipo, t: 0, n: Math.round(n * G.by(1.35, 1, 0.8)), toques: 0 }; sfx('lockon'); r.led = 'PASSE O CRACHÁ'; while (S.alvo) { const a = S.alvo, p = 0.8 + Math.sin(S.t * 0.2) * 0.25; a.t++; if (tipo === 'joelhos') r.luz.joelhos = p; else if (tipo === 'olhos') { r.cor = 'verde'; r.brilhoOlho = p; } else { r.luz.boca = p; r.bocaA = 1; } if (a.t > a.n || a.toques >= 2) { fecha(); r.led = S.et ? 'CRACHÁ INVÁLIDO' : 'HORA EXTRA'; } yield 1; } }
  const FRASES = { cida: 'PEGA, KINHU! É O MEU!', ademir: 'ACHEI NA PORTARIA!', junior: 'TOMA! NEM USO MAIS!', bia: 'ESTE É DE ADMINISTRADOR!', neide: 'COME, MEU FILHO!', colega3: 'VIVA O HOME OFFICE!', colega7: 'ACERTA ELE!' }, TURMA = ['cida', 'ademir', 'junior', 'colega3', 'bia', 'colega7'];
  // alguém aparece no alçapão e joga um crachá (ou um pão de queijo)
  function ajuda(quem, tipo = 'cracha') {
    const esq = S.hero.x > 224, x = S.cam.ix + (esq ? 48 : 336), dir = esq ? 1 : -1, e = poe({ tipo: 'ajuda', x, fica: true, k: 0 });
    e.up = () => { const t = e.t; if (t === 1) sfx('door', { vol: 0.6 }); e.k = t < 14 ? E.outBack(t / 14) : t > 126 ? Math.max(0, 1 - (t - 126) / 14) : 1; if (t === 36) { sfx('throw'); item(tipo, x + dir * 12, FL - 48, { vx: dir * (1.1 + R()), vy: -4.4, dura: 1200 }); } if (t > 142) e.fim = true; };
    e.dr = g => { const p = P2(x, 30), [tampa, caixa] = art('alcapao'), ab = U.clamp01(e.k); g.sprEx(tampa, p.x, p.y, { s: p.s, sy: p.s * Math.max(0.1, ab) }); g.clip(0, 0, W, Math.round(p.y) - 3); const a = F8.gente(quem), t = e.t, b = t > 28 && t < 46 ? a.get('throw', U.clamp((t - 28) / 18, 0, 0.99), 36) : a.at('cheer', t, 36); g.sprEx(b, p.x, p.y + 6 + (1 - e.k) * 46, { s: 0.94, flip: dir < 0 }); g.clip(); g.sprEx(caixa, p.x, p.y, { s: p.s }); if (t > 22 && t < 120) balao(g, p.x, p.y - 58, FRASES[quem] || 'PEGA!'); };
  }

  /* ---- golpes do robô ---- */
  function* misseis(n, gap = 26) { const r = S.r; r.pose = POSE.ergue; r.led = 'REPROVADO'; sfx('robot'); yield 26; for (let i = 0; i < n; i++) { const [x, y] = pontoRobo(i & 1 ? 120 : -120, 140); fx.toss(art('carimbo'), x, y, { vx: (i & 1 ? 1 : -1) * 0.7, vy: -5, g: 0.02, s: Math.max(0.3, r.k * 0.7), vs: 0.01, scr: true, life: 50 }); fx.smoke(x, y, { n: 3, scr: true, size: 4 + r.k * 6 }); sfx('rocket', { vol: 0.5 }); carimbo(S.hero.x + [0, 44, -44, 0, 60, -60][i % 6] * (i > 2 ? 1 : 0.6), { av: av(62), espera: 14 }); yield gap; } r.pose = null; yield av(50) + 20; }
  // onda de lajotas que corre o telhado (pular)
  function onda(dir, o = {}) {
    const e = { tipo: 'onda', dir, x: dir > 0 ? 2 : 446, y: FL, v: G.by(2, 2.6, 3.3) };
    e.up = () => { e.x += dir * e.v; if (e.t % 4 === 0) fx.dust(e.x - dir * 12, FL, 1); if (e.t % 16 === 0) sfx('break', { vol: 0.2, rate: 0.7 }); if (toca(e.x, FL, 18, 17, 1)) S.hero.hurt(e.x); if (e.x < -30 || e.x > 480) e.fim = true; };
    e.dr = g => { const q = art('entulho'); for (let i = -3; i <= 3; i++) { const h = Math.max(0, Math.cos(i * 0.5 + Math.sin(e.t * 0.5) * 0.2)) * 17; g.clip(0, 0, W, FL + 3); g.sprEx(q[U.mod(i + (e.t >> 3), q.length)], e.x - S.cam.ix + i * 11, FL + 12 - h, { rot: i * 0.16 + Math.sin(e.t * 0.3 + i) * 0.1 }); g.clip(); } };
    return poe(e);
  }
  function* pisao(n = 1) { const r = S.r; for (let q = 0; q < n; q++) { const i = S.hero.x < 224 ? 1 : 0, dir = i ? -1 : 1, m = av(54); r.led = 'PISÃO'; sfx('warning', { vol: 0.5 }); poe({ tipo: 'seta', up(e) { if (e.t > m) e.fim = true; }, dr(g, e) { const X = dir > 0 ? 8 : W - 8; for (let j = 0; j < 3; j++) { const k = ((e.t >> 2) + j) % 3; g.poly([[X + dir * (j * 11), FL - 16], [X + dir * (j * 11 + 9), FL - 9], [X + dir * (j * 11), FL - 2]], k === 0 ? '#ffe070' : '#ff3848'); } } }); dica('onda', ['a'], 'PULE A ONDA!', 2, 130); for (let j = 0; j < m; j++) { r.pernas[i] = E.outQuad(Math.min(1, j / (m - 8))) * 34; r.rot = (i ? 1 : -1) * 0.06 * (j / m); yield 1; } r.pernas[i] = 0; r.rot = 0; fx.shake(8, 20); sfx('stomp'); sfx('impact'); onda(dir); yield av(60) + 30; } yield 40; }
  // soco: a sombra persegue, trava, e o punho desce do fundo. Fica preso um tempo (dá para subir) e solta um crachá
  function soco(i, o = {}) {
    const r = S.r, a1 = o.a1 || av(62), a2 = av(36), e = { tipo: 'soco', i, x: U.clamp(S.hero.x, 40, 408), y: -90, fase: 'mira', q: 0 }; r.fora[i] = true; sfx('charge', { vol: 0.4 }); dica('soco', ['lados'], 'FUJA DA SOMBRA!', 1, 110);
    e.up = () => {
      const h = S.hero; e.q++; if (e.fase === 'mira') { e.x = U.clamp(e.x + U.clamp(h.x - e.x, -2, 2), 40, 408); if (e.q >= a1) { e.fase = 'trava'; e.q = 0; sfx('lockon'); } } else if (e.fase === 'trava') { if (e.q >= a2) { e.fase = 'cai'; e.q = 0; sfx('whoosh'); } }
      else if (e.fase === 'cai') { e.y += 20; if (Math.abs(h.x - e.x) < 34 && h.y > e.y - 6 && h.y - h.h < e.y) h.hurt(e.x); if (e.y >= FL) { e.y = FL; e.fase = 'preso'; e.q = 0; fx.shake(9, 24); sfx('impact'); sfx('break'); fx.dust(e.x - 30, FL, 6); fx.dust(e.x + 30, FL, 6); fx.burst(e.x, FL - 6, { n: 12, spd: 4, up: 1.4, cols: ['#a89cbc', '#706692', '#ffb070'], size: 5 }); e.plat = { x: e.x - 30, y: FL - 50, w: 60, h: 9, one: true, dx: 0, dy: 0 }; if (o.cracha !== false && S.mun + S.itens.filter(q => q.tipo === 'cracha').length < 4) item('cracha', e.x, FL - 66, { vx: e.x < 224 ? 1.5 : -1.5, vy: -3.6, dura: 1200 }); } }
      else if (e.fase === 'preso') { if (e.q > (o.fica || 90)) { e.fase = 'volta'; e.plat = null; e.q = 0; } } else { e.y -= 8; if (e.y < -90) { e.fim = true; r.fora[i] = false; } }
    };
    e.saiu = () => { r.fora[i] = false; };
    e.dr = g => { const X = e.x - S.cam.ix; if (e.fase !== 'preso' && e.fase !== 'volta') { const k = e.fase === 'mira' ? U.clamp01(e.q / a1) * 0.8 : 1; mira(g, X, FL + 3, 34, k, e.t * (e.fase === 'mira' ? 1 : 3)); if (e.fase === 'trava' && (e.q >> 2) & 1) g.text('!', X, FL - 62, '#ffe070', { align: 'center', outline: true, scale: 2 }); } else sombra(g, X, FL + 3, 34 * U.clamp01(1 + (e.y - FL) / 200), 0.4); if (e.fase === 'cai' || e.fase === 'preso' || e.fase === 'volta') { const Y = e.y - 26; bracao(g, i, X, Y - 26, 0.8); const sq = e.fase === 'preso' && e.q < 8 ? 1 - Math.sin((e.q / 8) * Math.PI) * 0.2 : 1; g.sprEx(art('r:punho:G'), X, Y + 4, { sx: 0.8 * (2 - sq), sy: 0.8 * sq, flip: i === 1, rot: e.fase === 'preso' && e.q > (o.fica || 90) - 24 ? Math.sin(e.q) * 0.05 : 0 }); } };
    return poe(e);
  }
  const semSoco = () => !S.E.some(e => e.tipo === 'soco' && e.fase !== 'volta');
  // laser dos olhos: linha pontilhada mostra o caminho, depois o raio varre o chão (pular)
  function* laser(dir = S.hero.x < 224 ? -1 : 1, v = G.by(2.4, 3.1, 4)) {
    const r = S.r, x0 = dir > 0 ? 12 : 436, x1 = 448 - x0, m = av(66); r.led = 'SORRIA PARA A FOTO'; r.cor = 'amar'; sfx('charge'); dica('laser', ['a'], 'PULE O LASER!', 2, 150); const e = poe({ tipo: 'laser', x: x0, on: false, dir, v, up() {}, cam: 1 });
    e.dr = g => { const X = e.x - S.cam.ix, o = pontos('olhos'); if (!e.on) { const k = e.t / m; for (let x = x0; dir > 0 ? x < x1 : x > x1; x += dir * 12) { const q = (x - x0) / (x1 - x0), on = Math.abs(q - ((e.t * 0.035) % 1.15)) < 0.12; g.rect(x - S.cam.ix, FL + 1, 6, 2, on ? '#ffe070' : '#ff3848', on ? 1 : 0.55); } for (const p of o) if ((e.t >> 1) & 1) g.line(p[0], p[1], x0 - S.cam.ix, FL, '#ff6070', 0.5 + k * 0.4); return; } for (const p of o) { g.poly([[p[0] - 3, p[1]], [p[0] + 3, p[1]], [X + 5, FL + 1], [X - 5, FL + 1]], '#ff2840', { alpha: 0.65 }); g.poly([[p[0] - 1, p[1]], [p[0] + 1, p[1]], [X + 2, FL], [X - 2, FL]], (e.t >> 1) & 1 ? '#ffffff' : '#ffe8a0'); } g.sprEx(art('luz:verm'), X, FL - 2, { s: 0.9 + Math.sin(e.t) * 0.1, blend: 'add' }); g.oval(X, FL + 1, 9, 3, '#ffffff'); };
    for (let i = 0; i < m; i++) { r.brilhoOlho = (i / m) * 1.3; yield 1; } e.on = true; sfx('laser'); r.brilhoOlho = 1.4; for (;;) { e.x += dir * v; if (e.t % 3 === 0) { fx.burst(e.x, FL, { n: 3, spd: 2.4, up: 1.6, cols: ['#ffe070', '#ff8040', '#ffffff'], life: 20 }); fx.add({ x: e.x - dir * 8, y: FL + 2, life: 46, size: 4, c: '#ff7030', kind: 'dot' }); } if (e.t % 24 === 0) sfx('laser', { vol: 0.35 }); if (Math.abs(S.hero.x - e.x) < 11 && S.hero.y > FL - 9) S.hero.hurt(e.x - dir * 6); if (dir > 0 ? e.x > x1 : e.x < x1) break; yield 1; } e.fim = true; r.brilhoOlho = 0; r.cor = 'verm'; yield 24;
  }
  // catraca-serra: gira parada na beirada, atravessa rolando, bate na parede e volta (pular)
  function serra(dir, o = {}) {
    const aviso = av(58), e = { tipo: 'serra', dir, x: dir > 0 ? 24 : 424, y: FL, rot: 0, vx: 0, volta: o.volta === undefined ? 1 : o.volta }; sfx('metal'); dica('serra', ['a'], 'PULE A SERRA!', 1, 120);
    e.up = () => { e.rot += dir * (e.t < aviso ? 0.3 : 0.11 * Math.abs(e.vx)); if (e.t < aviso) { if (e.t % 4 === 0) fx.burst(e.x, FL, { n: 2, spd: 3, cols: ['#ffe070', '#ffffff'], kind: 'streak', arc: e.dir > 0 ? [180, 230] : [310, 360], life: 14 }); return; } e.vx = U.approach(e.vx, e.dir * G.by(2.5, 3.1, 3.9), 0.16); e.x += e.vx; if (e.t % 5 === 0) fx.burst(e.x, FL, { n: 1, spd: 2.5, cols: ['#ffe070'], life: 12, arc: [200, 340] }); if (e.t % 18 === 0) sfx('barrel', { vol: 0.35 }); if (e.dir > 0 ? e.x > 424 : e.x < 24) { if (e.volta-- > 0) { e.dir = dir = -e.dir; e.vx = 0; sfx('metal'); fx.shake(3, 8); fx.burst(e.x, FL - 20, { n: 8, spd: 3, cols: ['#ffe070', '#ffffff'] }); } else { e.fim = true; fx.smoke(e.x, FL - 20, { n: 6 }); sfx('break', { vol: 0.6 }); } } if (toca(e.x, FL - 2, 30, 30, 2)) S.hero.hurt(e.x); e.b = e.b || { w: 36, h: 36, y: FL }; e.b.x = e.x; const s = chinelada(e.b); if (s) { s.mark(e.b, true); sfx('tac'); fx.text(e.x, FL - 50, 'CLANG!', '#c9b4b8'); } };
    e.dr = g => { const X = e.x - S.cam.ix, n = Math.min(1, e.t / 12); sombra(g, X, FL + 2, 20 * n); if (e.t < aviso && (e.t >> 3) & 1) { const d = e.dir; for (let j = 0; j < 3; j++) g.poly([[X + d * (32 + j * 10), FL - 26], [X + d * (40 + j * 10), FL - 20], [X + d * (32 + j * 10), FL - 14]], '#ffe070'); } g.sprEx(art('serra'), X, FL - 20, { rot: e.rot, s: 0.82 * E.outBack(n) }); };
    return poe(e);
  }
  // tapa de mão aberta: passa na altura da cabeça (agachar). baixo = de punho fechado, rente ao chão (pular)
  function tapa(i, baixo) {
    const dir = i ? -1 : 1, m = av(64), r = S.r, e = { tipo: 'tapa', baixo, i, dir, x: dir > 0 ? -10 : 458, y: FL - (baixo ? 25 : 44), fase: 0 }; r.fora[i] = true; sfx('charge', { vol: 0.5 }); if (baixo) dica('rasteira', ['a'], 'PULE!', 2, 130); else dica('tapa', ['baixo'], 'AGACHE!', 2, 130);
    e.up = () => { if (e.t < m) { e.x = (dir > 0 ? 6 : 442) - dir * Math.sin(Math.min(1, e.t / m) * Math.PI * 0.5) * 14 + Math.sin(e.t * 0.8) * 1.5; if (e.t === m - 1) sfx('whoosh'); return; } e.x += dir * G.by(4.6, 5.8, 7.2); const h = S.hero; if (e.t % 2 === 0) fx.add({ x: e.x - dir * 30, y: e.y + (R() - 0.5) * 40, vx: dir, life: 12, size: 3, c: '#ffffff', kind: 'streak' }); { const q = (h.x - e.x) * dir; if (q > -10 && q < 32 && (baixo ? h.y > FL - 30 : h.y - h.h < FL - 27 && h.y > FL - 70)) h.hurt(e.x - dir * 20); if (baixo && e.t % 3 === 0) fx.dust(e.x - dir * 16, FL, 1); } if (dir > 0 ? e.x > 500 : e.x < -52) { e.fim = true; r.fora[i] = false; } };
    e.saiu = () => { r.fora[i] = false; };
    e.dr = g => { const X = e.x - S.cam.ix; if (e.t < m) { const a = 0.16 + 0.2 * ((e.t >> 3) & 1), y0 = baixo ? FL - 28 : FL - 66; g.rect(0, y0, W, baixo ? 32 : 38, '#ff3848', a); for (let x = (e.t * 2 * dir) % 48; x < W + 20; x += 48) g.poly([[x, y0 + 10], [x + dir * 10, y0 + 17], [x, y0 + 24]], '#ffe070', { alpha: 0.6 }); } else if (baixo) sombra(g, X, FL + 3, 30, 0.35); bracao(g, i, X - dir * 26, e.y - 8, 0.86, 40); if (baixo) g.sprEx(art('r:punho:G'), X, e.y, { s: 0.66, flip: i === 1, rot: dir * 0.12 }); else g.sprEx(art('r:palma:G'), X, e.y, { s: 0.74, flip: i === 1, rot: dir * 0.2 }); };
    return poe(e);
  }
  function* atualiza() { const r = S.r; ui.radio('bia', 'Mandei uma *atualização* pro sistema dele!', { emo: 'malandro', id: 'f8-upd', t: 120 }); sfx('power'); r.pose = (i, sg) => ({ x: sg * 140, y: -70, t: 'palma' }); r.vgA = 0; S.upd = { t: 0, n: 300 }; r.led = 'ATUALIZANDO'; for (let i = 0; i < 96; i++) { S.upd.t += 0.6; yield 1; } const it = abre(290); for (;;) { const q = it.next(); if (S.upd) S.upd.t++; if (q.done || !S.alvo) break; yield 1; } S.upd = null; r.pose = null; r.vgA = 0.05; r.led = 'REINICIAR DEPOIS'; yield 40; }
  const mexeu = ['SENHA INCORRETA', 'ERRO: FALTA CAFÉ', 'CHAME O SUPORTE', 'BANCO DE HORAS: -1', 'SISTEMA LENTO', 'ATUALIZANDO 99%'];
  const ROBO = [
    // longe: carimbos-míssil e pisões; ponto fraco nos joelhos
    function* () { yield 40; ajuda('cida'); yield 60; dica('arr', ['cima', 'b'], 'JOGUE PARA DENTRO DA TELA!', 1, 420); yield* abre(900); for (let q = 0; ; q++) { yield* misseis(3 + Math.min(2, q)); yield* abre(270); yield* pisao(q ? 2 : 1); yield* abre(250); } },
    // meio: socos e laser; ponto fraco nos olhos
    function* () { yield 30; for (;;) { soco(S.hero.x < 224 ? 1 : 0); yield av(62) + av(36) + 30; yield* abre(230); yield* laser(); yield* (visto.upd ? abre(210) : atualiza()); visto.upd = 1; soco(0, { fica: 70 }); yield 70; soco(1, { fica: 70 }); yield semSoco; yield* abre(200); catraca(224, { dura: 260, premio: 0 }); yield* misseis(3); yield* abre(200); } },
    // perto: ele tenta engolir, dá tapa, solta serra; ponto fraco na boca
    function* () { yield 20; for (;;) { const troca = S.b.hp <= 2 && R() < 0.5; tapa(S.hero.x < 224 ? 1 : 0, troca); yield av(64) + 96; yield* sucao(); tapa(S.hero.x < 224 ? 1 : 0, !troca); yield av(64) + 90; yield* abre(210); { const d = S.hero.x < 224 ? -1 : 1; if (S.b.hp > 2) serra(d); else { serra(d, { volta: 0 }); yield 64; serra(d, { volta: 0 }); } } yield av(58) + 90; yield* misseis(4, 20); yield* abre(210); yield* laser(undefined, G.by(2.8, 3.6, 4.6)); soco(S.hero.x < 224 ? 1 : 0); yield semSoco; yield* abre(190); } },
  ];
  // a boca aberta puxa tudo; enquanto puxa, o crachá entra. No meio da laje brota uma catraca
  function* sucao() { const r = S.r; r.led = 'ENGOLINDO SEU TEMPO'; r.vgA = 0.42; sfx('charge'); ui.radio('bia', 'Ele tá puxando tudo! *Crachá na boca dele*!', { id: 'f8-suga', emo: 'grito' }); catraca(224, { dura: 210, premio: 0 }); yield av(40); S.suga = true; sfx('gust'); yield* abre(240); S.suga = false; S.world.wind = 0; r.vgA = 0.05; yield 30; }

  /* ---- arremesso para dentro da tela ---- */
  const letreiroX = () => 105 - (S.cam.ix * 0.25 + 14);
  function arremessa() {
    semDica('arr', 'arr2'); const h = S.hero, x0 = h.x - S.cam.ix, y0 = h.y - 30, v = { x0, y0, t: 0, n: 28, alvo: 'nada', x1: x0, y1: 78, s1: 0.3 }; S.mun--; h.throwT = 14; sfx('throw'); sfx('card', { vol: 0.6 }); if (S.alvo) { v.alvo = 'fraco'; v.i = pontos(S.alvo.tipo).map((p, i) => [Math.abs(p[0] - x0), i]).sort((a, b) => a[0] - b[0])[0][1]; v.tipo = S.alvo.tipo; v.s1 = Math.max(0.3, S.r.k * 0.9); } else if (Math.abs(x0 - letreiroX()) < 30) { v.alvo = 'placa'; v.x1 = letreiroX(); v.y1 = 70; } S.voos.push(v);
  }
  function upVoos() {
    for (const v of S.voos) { v.t++; if (v.alvo === 'fraco') { const p = pontos(v.tipo); [v.x1, v.y1] = p[v.i] || p[0]; } const k = v.t / v.n; v.x = U.lerp(v.x0, v.x1, k); v.y = U.lerp(v.y0, v.y1, k) - Math.sin(k * Math.PI) * 36; v.s = U.lerp(1.6, v.s1, E.outQuad(k)); if (v.t % 2 === 0) fx.add({ x: v.x, y: v.y, life: 12, size: 2 + v.s * 2, c: '#a8d4ff', kind: 'dot', scr: true }); if (k < 1) continue; v.fim = true;
      if (v.alvo === 'fraco') feriuRobo(v.x, v.y); else if (v.alvo === 'placa' && !S.pastel) { S.pastel = 1; sfx('bell'); fx.burst(v.x, v.y, { n: 14, spd: 2.6, scr: true, cols: ['#ffe070', '#ffffff', '#ff8040'] }); item('fig', v.x + S.cam.ix, 66, { i: 1, vy: -3.4, vx: 0.9, g: 0.16, dura: 1500 }); ui.radio('neide', 'Acertou a *pastelaria*! O brinde é uma figurinha!', { emo: 'feliz', id: 'f8-past' }); }
      else { const robo = Math.abs(v.x - S.r.x) < 130 * S.r.k; if (robo) { sfx('buzz'); fx.text(v.x, v.y - 8, 'INVÁLIDO!', '#ff6a4c', { scr: true }); } else sfx('tac', { vol: 0.3 }); item('cracha', U.clamp(v.x + S.cam.ix, 40, 408), -10, { vy: 1, dura: 1200 }); } }
    S.voos = S.voos.filter(v => !v.fim);
  }
  function feriuRobo(x, y) {
    const b = S.b, r = S.r, n0 = CORTE[S.et + 1]; if (b.hp <= n0 || S.cine) return; b.hp--; if (S.alvo) S.alvo.toques++; r.flash = r.k > 0.8 ? 0.6 : 0.85; r.tonto = 56; r.led = mexeu[(10 - b.hp) % mexeu.length]; sfx('bosshit'); sfx('zap'); fx.hitstop(8); fx.shake(7, 18); G.addStress(9); G.score(500); fx.text(U.clamp(x, 50, W - 50), Math.max(52, y - 14), 'ACEITO!', '#90f0a8', { scr: true, big: 2 }); fx.burst(x, y, { n: 18, spd: 2 + r.k * 3, scr: true, cols: ['#90f0a8', '#ffffff', '#ffe070'], kind: 'streak' }); fx.ring(x, y, 20 + r.k * 40, '#90f0a8', 18, { scr: true }); chuva(U.clamp(S.hero.x + 40, 60, 390), 30, 1);
    if (S.et === 0 && b.hp === 9) ui.radio('farofa', 'Snif, snif! (tradução: *aquele letreiro tem cheiro de PASTEL!*)', { emo: 'feliz', id: 'f8-snif' });
    if (b.hp <= n0) { S.ia = null; fecha(); limpaR(); S.suga = false; r.vgA = 0.05; S.et < 2 ? etapa(S.et + 1) : arranca(); }
  }
  const limpaR = () => { S.upd = null; S.r.pose = null; S.r.vgA = 0.05; for (const e of S.E) if (e.saiu) e.saiu(); limpa(); for (const e of S.E) if (e.tipo !== 'ajuda') e.fim = true; };
  // troca de etapa: ele chega mais perto
  function etapa(n) {
    const r = S.r, h = S.hero; S.cine = true; r.tonto = 90; S.rot = KA.co(function* () {
      yield 50; h.lock = true; h.auto = null; r.pose = POSE.peito; sfx('roar');
      if (n === 1) { yield* fala('et1', [['catraca', 'grito', '*CRACHÁ NÃO AUTORIZADO*! Vou resolver isso de perto!', { shake: 5 }]]); r.pose = POSE.ergue; for (let i = 0; i <= 26; i++) { r.dy = -E.inQuad(i / 26) * 190; if (i === 6) sfx('rocket'); if (i % 3 === 0) fx.smoke(r.x, 126, { n: 2, scr: true }); yield 1; } r.pernas = null; yield 26; r.k = r.alvoK = PERTO[1]; sfx('whoosh'); for (let i = 0; i <= 16; i++) { r.dy = -(1 - E.inQuad(i / 16)) * 260; yield 1; } r.dy = 0; fx.shake(12, 40); sfx('bigexplode'); fx.flash('#ffd0a0', 10, 0.4); for (let i = 0; i < 12; i++) fx.smoke(60 + i * 24, 128, { n: 2, scr: true, size: 14, life: 60, c: '#c890a0' }); r.pose = null; yield 50; yield* fala('et1b', [{ who: 'bia', emo: 'susto', text: 'Agora são os *OLHOS* dele! Quando ficarem verdes, joga o crachá!', sfx: 'radio', fn() { r.cor = 'verde'; r.brilhoOlho = 1; } }]); r.cor = 'verm'; r.brilhoOlho = 0; }
      else { yield* fala('et2', [['catraca', 'bravo', 'Chega! Agora é *CARA A CATRACA*!', { shake: 6 }]]); r.pernas = [0, 0]; yield* passosR(3, PERTO[2]); r.pose = null; yield 12;
        // cara a cara: ele se debruça para fora da tela e ruge
        r.led = 'GRRRRR'; sfx('charge'); for (let i = 0; i <= 74; i++) { const q = i < 22 ? E.outBack(i / 22) : i < 54 ? 1 : 1 - E.inOut((i - 54) / 20); r.k = r.alvoK = U.lerp(PERTO[2], 1.6, q); r.boca = r.bocaA = Math.min(1, q); if (i === 14) { sfx('roar'); S.revela = 44; fx.shake(11, 40); } yield 1; } r.k = r.alvoK = PERTO[2]; r.bocaA = 0; yield 24;
        yield* fala('et2b', [['kinhu', 'susto', 'Ele não tinha *esse tamanho* na portaria...'], { who: 'bia', emo: 'grito', text: 'Mira na *BOCA*, Kinhu! É lá que ele engole os crachás!', sfx: 'radio', fn() { r.boca = 1; r.luz.boca = 1; } }]); r.luz.boca = 0; }
      comeca(n); h.lock = false; S.cine = false; G.checkpoint({ ato: 'cob', et: n }); if (G.hp < G.maxHp) ajuda('neide', 'pao'); });
  }
  const comeca = n => { S.et = n; S.clock = n ? '17:58' : '17:57'; S.b.hp = CORTE[n]; S.ia = KA.co(ROBO[n]); S.r.led = ['HORA EXTRA', 'CRACHÁ INVÁLIDO', 'CARA A CATRACA'][n]; };
  // fim do ato: ele arranca a cobertura do prédio
  function arranca() {
    const r = S.r, h = S.hero; S.cine = true; r.tonto = 80; S.rot = KA.co(function* () {
      yield 30; puxaVales(); yield 40; h.lock = true; h.auto = null; r.led = S.clock = '17:59'; sfx('dun'); r.fora = [true, true]; for (let i = 0; i <= 24; i++) { S.garras = i / 24; yield 1; } sfx('impact'); fx.shake(8, 20); for (const x of [40, 344]) fx.dust(x + S.cam.ix, 152, 6); yield 26; yield* fala('arr', [['catraca', 'bravo', 'Faltam *30 segundos* pras seis... e ninguém bate o ponto sem mim!'], ['catraca', 'grito', 'Nem que eu leve o *TELHADO EMBORA*!', { shake: 10, sfx: 'roar' }]]);
      sfx('metal'); for (let i = 0; i < 80; i++) { if (i % 9 === 0) { fx.shake(4 + i / 10, 12); sfx(i % 18 ? 'break' : 'metal', { rate: 0.7 }); fx.burst(R() * W, 150, { n: 5, spd: 3, up: 2, scr: true, cols: ['#a89cbc', '#706692', '#ffb070'], size: 5 }); } r.dy = Math.sin(i * 0.7) * 3 - i * 0.12; S.treme = i / 80; yield 1; } sfx('bigexplode'); fx.flash('#ffffff', 26, 1); yield 6; monta('tel', { intro: true }); });
  }
  ATO.cob = {
    ini(o) {
      S.clock = o.et ? '17:58' : '17:57'; S.larg = 448; S.base = [{ x: -200, y: FL, w: 900, h: 90 }, { x: -40, y: -400, w: 48, h: 800 }, { x: 440, y: -400, w: 48, h: 800 }]; S.et = o.et || 0; S.mun = 0; S.voos = []; S.b = { hp: CORTE[S.et], max: 10 }; S.r = novoRobo(o.et ? PERTO[S.et] : 0.07); S.alvo = null; S.elev = o.sobe ? { t: 0, n: 130 } : null; S.falta = 0; S.treme = 0; S.pastel = 0;
      const h = S.hero = heroi(o.hx || 224, FL); S.cam.snap(h); if (o.camX !== undefined) S.cam.x = o.camX; S.cine = true; h.lock = true; if (S.et === 1) S.r.pernas = null; au.play('final1');
      if (o.et) { S.iris = { x: 192, y: 140, k: 1, v: -1 / 24 }; S.rot = KA.co(function* () { yield 30; h.lock = false; S.cine = false; S.mun = 1; comeca(o.et); }); return; }
      if (!o.sobe) S.iris = { x: 192, y: 140, k: 1, v: -1 / 24 }; G.checkpoint({ ato: 'cob' }, !o.sobe);
      S.rot = KA.co(function* () {
        const r = S.r; if (S.elev) { sfx('elevator'); yield () => !S.elev; } else yield 30; yield 26; yield* fala('hor', [['kinhu', 'normal', 'Ufa. Que vista. E cadê o Catraca?'], { who: 'bia', emo: 'susto', text: 'Kinhu... olha o *HORIZONTE*.', sfx: 'radio' }], { top: true });
        au.stop(0.3); sfx('dun'); r.pernas = [0, 0]; yield* passosR(4, 0.17); sfx('siren', { vol: 0.5 }); au.play('final1'); ui.banner('CATRACATRON', { kind: 'zoom', sub: 'MODELO 9000, EDIÇÃO HORA EXTRA', h: 26, t: 96, y: 178 }); S.revela = 96; r.pose = POSE.ergue; sfx('robot'); yield 80; r.pose = null; yield* passosR(4, PERTO[0]);
        yield* fala('exp', [{ who: 'bia', emo: 'serio', text: 'Os joelhos dele são *LEITORES DE CRACHÁ*! Quando a luz ficar verde...', sfx: 'radio', fn() { r.luz.joelhos = 1; } }, { who: 'bia', emo: 'grito', text: '...joga um crachá *PRA DENTRO DA TELA*! Aperta ' + tecla('cima') + ' + ' + tecla('b') + '!', sfx: 'radio' }, ['farofa', 'feliz', 'Au!', { sfx: 'bark' }]], { top: true }); r.luz.joelhos = 0; h.lock = false; S.cine = false; comeca(0);
      });
    },
    up() {
      const h = S.hero, r = S.r; if (S.revela > 0) S.revela--; if (S.elev) { const q = S.elev; q.t++; fx.shake(2, 4); if (q.t % 16 === 0) sfx('barrel', { vol: 0.3 }); if (q.t >= q.n) { S.elev = null; sfx('bigexplode'); fx.shake(11, 30); fx.flash('#fff0d0', 14, 0.7); for (let i = 0; i < 26; i++) fx.burst(S.cam.ix + i * 15, FL - 20 - R() * 60, { n: 1, spd: 4, up: 2, cols: ['#a89cbc', '#706692', '#8a4040'], size: 6, life: 60 }); } }
      const joga = !S.cine && !h.lock && !h.dead && h.hurtT <= 0 && I.down('up') && S.mun > 0; h.armed = !joga; if (joga && I.pressed('b')) arremessa(); if (S.suga) { const d = 224 - h.x; S.world.wind = Math.sign(d) * (Math.abs(d) > 10 ? 0.052 : 0); if (S.t % 2 === 0) { const a = R() * TAU, [x, y] = pontos('boca')[0]; fx.add({ x: x + Math.cos(a) * 190, y: y + Math.sin(a) * 90, vx: -Math.cos(a) * 8.6, vy: -Math.sin(a) * 4.1, life: 21, size: 2 + R() * 3, c: ['#ffffff', '#ffd0a0', '#c8b0d0'][S.t % 3], kind: S.t % 4 ? 'sq' : 'streak', scr: true }); } }
      upLado({ look: 10, grito: () => { if (S.cine) return; limpaR(); S.suga = false; r.vgA = 0.05; S.world.wind = 0; r.tonto = 70; S.ia = KA.co(function* () { r.pose = POSE.orelhas; r.led = 'NÃO GRITE COMIGO'; if (!S.itens.some(q => q.tipo === 'cracha') && !S.mun) S.mun = 1; yield 30; r.pose = null; yield* abre(330); yield* ROBO[S.et](); }); } });
      animaRobo(r, h.x - S.cam.ix); upVoos(); if (S.cine || h.dead) return; if (S.ia) S.ia.update();
      // nunca falta munição: alguém sempre aparece no alçapão
      if (!S.mun && !S.voos.length && !S.itens.some(q => q.tipo === 'cracha') && !S.E.some(e => e.tipo === 'ajuda')) { if (++S.falta > 70) { S.falta = 0; ajuda(TURMA[(S.vez = (S.vez || 0) + 1) % TURMA.length]); } } else S.falta = 0;
      if (G.hp <= 2 && !S['pao' + S.et] && !S.E.some(e => e.tipo === 'ajuda')) { S['pao' + S.et] = true; ajuda('neide', 'pao'); }
      // enquanto não acertar nesta etapa, a dica volta; depois do primeiro acerto, só três vezes
      if (S.alvo && S.mun > 0 && !S.dica && S.alvo.t % 200 === 40) dica('arr2', ['cima', 'b'], 'JOGUE O CRACHÁ!', S.b.hp === CORTE[S.et] ? 99 : 3, 150);
    },
    raios(g) { if (!(S.revela > 0)) return; const r = S.r, k = Math.min(1, S.revela / 16), y = r.y - 60 * r.k; g.colorMath('#503c40', 'sub', k, 0, 140); g.speedLines(r.x, y, 26 + r.k * 90, 26, '#ffe49a', S.t >> 1, 0.75 * k); g.sprEx(art('luz:amar'), r.x, y, { s: 2.4 + Math.sin(S.t * 0.5) * 0.2, blend: 'add', alpha: k }); },
    ceu(g, cx) { const t = S.t, r = S.r; g.layer(art('ceu:cob'), 0, 0); g.layer(art('nuvens1'), cx * 0.05 + 40 + t * 0.06, 40); g.spr(art('sol'), 260, 92); g.layer(art('nuvens2'), cx * 0.1 + 300 + t * 0.03, 74); g.layer(art('cidade1'), cx * 0.12, 76); this.raios(g); const far = r.k < 0.4; if (far) F8.robo(g, r); if (r.k > 0.08 && far) this.nevoa(g); g.layer(art('cidade2'), cx * 0.25 + 14, 44); if (!far) F8.robo(g, r); if (S.pastel && (S.t >> 3) & 1 && S.pastel++ < 120) g.sprEx(art('luz:amar'), letreiroX(), 70, { s: 0.9, blend: 'add' }); },
    nevoa(g) { const k = U.clamp01((0.24 - S.r.k) / 0.16); if (k > 0) g.rectBlend ? g.rect(150, 60, 84, 76, '#e87860', k * 0.35) : 0; },
    chao(g, cx, n = 'telhado') { const q = S.treme ? Math.sin(S.t * 1.7) * 3 * S.treme : 0; g.mode7(tex(n), g.cam7({ x: cx + 192 + 32, y: n === 'telhado' ? 360 : 298, z: CZ, hor: HOR, f: FOC }), { y0: 150 + Math.round(q) }); },
    des(g) {
      const cx = S.cam.ix; this.ceu(g, cx);
      if (S.elev) { const k = S.elev.t / S.elev.n, dy = Math.round(E.inOut(k) * 176) - 14; g.layer(art('mureta'), cx * PAR, 126, { noWrap: true }); g.origin(g.ox, dy); sala(g, cx, 2, S.t); if (S.o.racha) rachaduras(g, cx, 1); g.origin(g.ox, 0); g.rect(0, dy - 16, W, 16, '#4c426c'); g.rect(0, dy - 16, W, 2, '#a89cbc'); g.rect(0, dy - 3, W, 3, '#2a2244'); for (let x = 10 - (cx % 40); x < W; x += 40) g.rect(x, dy - 11, 18, 3, '#3a3258'); this.chao(g, cx, 'dir:piso'); desHeroi(g); fx.draw(g, cx, 0); return; }
      g.layer(art('mureta'), cx * PAR, 126 + (S.treme ? Math.round(Math.sin(S.t * 1.3) * 2 * S.treme) : 0), { noWrap: true }); this.chao(g, cx); if (S.garras) this.garras(g, S.garras); this.reticulo(g); if (S.upd) this.barraUpd(g); desE(g, -1); desE(g, 0); desItens(g); desHeroi(g); desE(g, 1); for (const v of S.voos) if (v.s) g.sprEx(art('cracha')[(v.t >> 1) & 7], v.x, v.y, { s: v.s, rot: v.t * 0.24 }); fx.draw(g, cx, 0);
      if (S.dica) desDica(g, S.hero.x - cx, FL - 12, true); else if (S.alvo && !S.mun && !S.cine) { const q = S.itens.find(q => q.tipo === 'cracha'); if (q) { const x = q.x - cx, y = q.y - 34 + Math.sin(S.t * 0.15) * 3; g.poly([[x - 6, y - 6], [x + 6, y - 6], [x, y + 2]], '#8cc0ff'); } }
    },
    garras(g, k) { const q = E.outBack(k), j = S.treme * 3; for (const i of [0, 1]) { const X = (i ? 384 - 44 : 44) + Math.sin(S.t * 1.9 + i) * j, Y = U.lerp(60, 146, q) + Math.cos(S.t * 1.6) * j; bracao(g, i, X, Y - 16, 0.82, 34); g.sprEx(art('r:garra:G'), X, Y, { s: 0.8 * (0.7 + 0.3 * k), flip: i === 1 }); } },
    barraUpd(g) { const q = S.upd, p = Math.min(99, Math.floor(q.t * 1.6)), x = 122, y = 100; g.rect(x - 1, y - 1, 142, 30, KA.PAL.out); g.rect(x, y, 140, 28, '#1c3a8a'); g.rect(x, y, 140, 9, '#3a6ad0'); { const nao = p === 99 && (S.t >> 5) & 1; g.text(nao ? 'NÃO DESLIGUE O ROBÔ' : 'ATUALIZANDO O SISTEMA', x + 70, y + 1, nao ? '#ffe070' : '#ffffff', { align: 'center', shadow: null }); } g.rect(x + 6, y + 14, 100, 9, '#0c1a4a'); g.rect(x + 7, y + 15, Math.round(98 * p / 100), 7, (S.t >> 3) & 1 ? '#90f0a8' : '#60d080'); g.text(p + '%', x + 134, y + 15, '#ffffff', { align: 'right', shadow: null }); },
    reticulo(g) { const a = S.alvo; if (!a || S.cine || (a.n - a.t < 60 && (S.t >> 2) & 1)) return; const c = S.mun ? '#a8ffb8' : '#ffffff'; for (const [x, y] of pontos(a.tipo)) { if (a.tipo === 'joelhos') g.sprEx(art('luz:verde'), x, y, { s: 0.55 + Math.sin(S.t * 0.2) * 0.12, blend: 'add' }); const q = 8 + S.r.k * 12 + Math.sin(S.t * 0.16) * 2 + Math.max(0, 14 - a.t) * 3; for (let i = 0; i < 4; i++) { const b = S.t * 0.04 + (i * TAU) / 4; for (let j = -2; j <= 2; j++) g.rect(x + Math.cos(b + j * 0.16) * q - 1, y + Math.sin(b + j * 0.16) * q - 1, 2, 2, c); } } },
    chefe: () => (S.b && S.r.k > 0.12 ? { name: NOMES[S.et], hp: S.b.hp, max: 10 } : null),
    hud: () => ({ weapon: { icon: art('ico:cracha'), n: S.mun } }),
    bot() {
      const h = S.hero, k = {}; let dir = 0, per = false; const foge = (q, m) => { if (Math.abs(q) < m) { per = true; dir = q > 0 ? -1 : 1; if (h.x < 50) dir = 1; if (h.x > 398) dir = -1; } };
      for (const e of S.E) { const q = e.x - h.x, aq = Math.abs(q); if (e.tipo === 'carimbo' && e.t >= 0 && (e.fase === 'mira' || e.fase === 'cai')) foge(q, 36); if (e.tipo === 'soco') { if (e.fase === 'mira') { per = true; dir = S.foge || (S.foge = h.x < 224 ? 1 : -1); if (h.x > 400) S.foge = dir = -1; if (h.x < 48) S.foge = dir = 1; } else if (e.fase === 'trava' || e.fase === 'cai') foge(q, 50); } if (e.tipo === 'catraca' && e.t >= 0) { if (e.fase === 'mira') foge(q, 34); else if (aq < 54 && e.fase === 'gira') { if (S.suga) { dir = -Math.sign(q) || 1; } if (aq < 44) k.a = true; } } if (e.tipo === 'onda' && Math.sign(q) === -e.dir && aq < 16 + e.v * 11) k.a = true; if (e.tipo === 'laser' && e.on && Math.sign(q) === -e.dir && aq < e.v * 13) k.a = true; if (e.tipo === 'serra' && Math.sign(q) === -Math.sign(e.dir) && aq < 26 + Math.abs(e.vx) * 11) k.a = true; if (e.tipo === 'tapa' && e.baixo) { if (Math.sign(q) === -e.dir && aq < 32 + G.by(4.6, 5.8, 7.2) * 9) k.a = e.t > 30; } else if (e.tipo === 'tapa' && -q * e.dir > -48 && -q * e.dir < 210 && e.t > 20) { k.down = true; per = true; dir = 0; } }
      if (!per) { const c = S.itens.filter(q => q.tipo !== 'vale' || !S.alvo).sort((a, b) => (a.tipo === 'vale') - (b.tipo === 'vale') || Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0]; if (!S.pastel && !S.alvo && S.mun && S.et === 0 && S.b.hp < 10) { const X = letreiroX() + S.cam.ix; if (Math.abs(X - h.x) > 14) dir = Math.sign(X - h.x); else { k.up = true; k.b = S.t % 30 < 3; } } else if (S.alvo && S.mun && !S.voos.length && S.alvo.t > 14 && h.hurtT <= 0) { k.up = true; k.b = S.t % 20 < 3; } else if (c) { if (Math.abs(c.x - h.x) > 6) dir = Math.sign(c.x - h.x); } else if (Math.abs(h.x - 224) > 90) dir = Math.sign(224 - h.x); }
      if (dir > 0) k.right = true; if (dir < 0) k.left = true; if (per && !k.down && dir) k.b = k.b || h.shots.length === 0 ? k.b : k.b; if (!h.ground && h.vy < 0) k.a = true; k.c = G.stress >= 100 && !S.alvo && S.t % 30 === 0; return k;
    },
  };

  /* =======================================================
     6. ATO 'tel': 17:59 — O TELHADO SOLTO NO CÉU
     Coordenadas do disco vistas pela câmera: u = lado, v = fundo (+), h = altura.
     O disco gira de verdade: quem está parado é levado junto.
     ======================================================= */
  const RAIO = 150, P3 = (u, v, h = 0) => { const c = S.c3, d = Math.max(24, c.D + v), s = FOC / d; return { x: 192 + c.sx + u * s, y: c.hor + c.sy + (c.z - h) * s, s }; };
  const chao3 = (g, u, v, r, k, t, cor) => { const p = P3(u, v), a = r * p.s, b = a * U.clamp(S.c3.z / (S.c3.D + v), 0.2, 0.6); g.oval(p.x, p.y, a * (0.3 + 0.7 * k), b * (0.3 + 0.7 * k), '#200818', { alpha: 0.22 + k * 0.33 }); for (let i = 0; i < 16; i += 2) { const q = (i / 16) * TAU + t * 0.04; g.line(p.x + Math.cos(q) * a, p.y + Math.sin(q) * b, p.x + Math.cos(q + 0.3) * a, p.y + Math.sin(q + 0.3) * b, cor || ((t >> 2) & 1 && k > 0.6 ? '#ffe070' : '#ff3848')); } };
  const quad3 = (g, pts, c, o) => g.poly(pts.map(([u, v, h]) => { const p = P3(u, v, h); return [p.x, p.y]; }), c, o || {});
  const perto3 = (e, r) => Math.hypot(S.k.u - e.u, S.k.v - e.v) < r;
  const h3 = () => { const k = S.k, p = P3(k.u, k.v, k.h + 16); return p; };
  function fere3(u, v) { const k = S.k; if (k.inv > 0 || k.morto || k.lock || S.fim || G.clearing) return false; const m = G.damage(1); k.inv = 96; k.dor = 22; const d = Math.hypot(k.u - u, k.v - v) || 1; k.vu = ((k.u - u) / d) * 2.6; k.vv = ((k.v - v) / d) * 2.6; k.vh = 3; fx.hitstop(5); const p = h3(); fx.burst(p.x, p.y, { n: 8, spd: 2.6, cols: ['#ffffff', '#ff9a90', '#ee3040'], scr: true }); if (m) { k.morto = 1; k.t = 0; sfx('die'); } return true; }
  const poe3 = e => { e.t = e.t || 0; e.v3 = true; S.E.push(e); return e; };

  // soco com sombra e onda de choque (sair de baixo e pular o anel)
  function soco3(i, o = {}) {
    const a1 = o.a1 || av(60), a2 = av(30), r = S.r, e = { tipo: 'soco', i, u: S.k.u, v: S.k.v, h: 300, fase: 'mira', q: 0 }; r.fora[i] = true; dica('foge3', ['setas'], 'SAIA DA SOMBRA!', 1, 110);
    e.up = () => { e.q++; if (e.fase === 'mira') { e.u += U.clamp(S.k.u - e.u, -1.9, 1.9); e.v += U.clamp(S.k.v - e.v, -1.9, 1.9); if (e.q >= a1) { e.fase = 'trava'; e.q = 0; sfx('lockon', { vol: 0.6 }); } } else if (e.fase === 'trava') { if (e.q >= a2) { e.fase = 'cai'; e.q = 0; sfx('whoosh'); } } else if (e.fase === 'cai') { e.h -= 30; if (e.h <= 0) { e.h = 0; e.fase = 'preso'; e.q = 0; fx.shake(8, 20); sfx('impact'); sfx('stomp'); const p = P3(e.u, e.v); fx.burst(p.x, p.y, { n: 14, spd: 3.6, up: 1.2, scr: true, cols: ['#a89cbc', '#706692', '#ffb070'], size: 4 }); if (perto3(e, 36) && S.k.h < 40) fere3(e.u, e.v); if (o.anel !== false) anel3(e.u, e.v); } } else if (e.fase === 'preso') { if (e.q > av(40)) { e.fase = 'volta'; sfx('whoosh', { vol: 0.6, rate: 0.7 }); } } else { e.h += 14; if (e.h > 300) { e.fim = true; r.fora[i] = false; } } };
    e.saiu = () => { r.fora[i] = false; };
    e.chao = g => { const k = e.fase === 'mira' ? U.clamp01(e.q / a1) * 0.8 : 1; chao3(g, e.u, e.v, 36, k, e.t * (e.fase === 'mira' ? 1 : 3)); };
    e.dr = g => { if (e.fase === 'mira' || e.fase === 'trava') return; const p = P3(e.u, e.v, e.h), s = p.s * 0.86, y = p.y - 36 * s; bracao(g, i, p.x, y - 24 * s, s, 40); g.sprEx(art('r:punho:' + (s > 0.6 ? 'G' : 'M')), p.x, y + 6 * s, { s: s / (s > 0.6 ? 1 : F8.TAM.M), flip: i === 1 }); };
    return poe3(e);
  }
  function anel3(u, v) {
    const e = { tipo: 'anel', u, v, r: 30, vr: 0, n: av(40) }; dica('anel', ['a'], 'PULE A ONDA!', 2, 150); // acende por n ticks, depois corre
    e.up = () => { if (e.t < e.n) { e.r = 28 + E.outCubic(e.t / e.n) * 14 + Math.sin(e.t * 0.9) * 1.2 * (e.t / e.n); if (e.t % 5 === 0) { const a = R() * TAU, p = P3(e.u + Math.cos(a) * 32, e.v + Math.sin(a) * 32); fx.burst(p.x, p.y, { n: 1, spd: 1.6, up: 1.4, scr: true, cols: ['#ffe070', '#ff8040'], life: 18 }); } return; } e.vr = G.by(1.7, 2.1, 2.6); e.r += e.vr; const d = Math.hypot(S.k.u - e.u, S.k.v - e.v); if (Math.abs(d - e.r) < 6 && S.k.h < 9) fere3(e.u, e.v); if (e.r > 290) e.fim = true; };
    const meia = (g, frente) => { const n = 40; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU; if (i >= n / 2 !== frente) continue; const ua = e.u + Math.cos(a) * e.r, va = e.v + Math.sin(a) * e.r; if (Math.hypot(ua, va) > 172) continue; const ub = e.u + Math.cos(b) * e.r, vb = e.v + Math.sin(b) * e.r, al = U.clamp01((290 - e.r) / 80), hh = e.vr ? 11 : 2 + 11 * E.outQuad(e.t / e.n) * (0.75 + 0.25 * Math.sin(e.t * 0.8 + i)); quad3(g, [[ua, va, 0], [ub, vb, 0], [ub, vb, hh], [ua, va, hh]], e.vr || (e.t >> 2) & 1 ? '#ff8040' : '#ffd060', { alpha: (e.vr ? 0.75 : 0.9) * al }); const p = P3(ua, va, hh), q = P3(ub, vb, hh); g.line(p.x, p.y, q.x, q.y, (e.t >> 1) & 1 ? '#ffffff' : '#ffe070'); } };
    e.chao = g => meia(g, false); e.dr = g => meia(g, true); // metade de trás antes do punho, metade da frente depois
    return poe3(e);
  }
  // o ponteiro dos minutos varre a laje rente ao chão (pular)
  function ponteiro3(voltas = 1.6, dir = 1) {
    const aviso = av(84), e = { tipo: 'barra', u: 0, v: 0, a: Math.atan2(S.k.v, S.k.u) + Math.PI * (dir > 0 ? 0.8 : -0.8), w: 0, ang: 0, L: 164 }; e.a0 = e.a; sfx('metal'); dica('pont', ['a'], 'PULE O PONTEIRO!', 2, 150); S.r.led = 'HORA DE TRABALHAR';
    e.up = () => { if (e.t < aviso) { e.h = 90 * (1 - E.outCubic(Math.min(1, e.t / (aviso - 20)))); if (e.t === aviso - 20) { sfx('impact'); fx.shake(4, 10); } return; } e.h = 0; e.w = U.approach(e.w, dir * G.by(0.021, 0.026, 0.033), 0.0005); e.a += e.w; e.ang += Math.abs(e.w); if (e.t % 26 === 0) sfx('whoosh', { vol: 0.3, rate: 0.7 }); const k = S.k, d = k.u * Math.cos(e.a) + k.v * Math.sin(e.a), n = -k.u * Math.sin(e.a) + k.v * Math.cos(e.a); { const c = Math.hypot(k.u, k.v); if (c < 26 && k.h < 14 && !k.morto) { const q = c < 1 ? [1, 0] : [k.u / c, k.v / c]; k.u += q[0] * 1.6; k.v += q[1] * 1.6; } } if (d > 24 && d < e.L && Math.abs(n) < 7 && k.h < 11) fere3(k.u - Math.cos(e.a + Math.sign(e.w) * -1.5) * -8, k.v); if (e.ang > voltas * TAU) { e.fim = true; const p = P3(0, 0); fx.burst(p.x, p.y, { n: 16, spd: 4, scr: true, cols: ['#e02038', '#ffb070', '#ffffff'] }); sfx('break'); } };
    const forma = (q, h, w, a = e.a) => { const c = Math.cos(a), s = Math.sin(a), f = (d, n) => [c * d - s * n, s * d + c * n, h]; return [f(-20, w), f(q * 0.72, w * 0.7), f(q * 0.72, w * 1.7), f(q, 0), f(q * 0.72, -w * 1.7), f(q * 0.72, -w * 0.7), f(-20, -w)]; };
    e.chao = g => { quad3(g, forma(e.L, 0, 6), '#200818', { alpha: 0.4 }); if (e.t < aviso) { for (let i = 1; i < 8; i++) { const a = e.a + dir * i * 0.16; quad3(g, [[Math.cos(a) * 24, Math.sin(a) * 24, 0], [Math.cos(a) * e.L, Math.sin(a) * e.L, 0], [Math.cos(a + 0.05) * e.L, Math.sin(a + 0.05) * e.L, 0], [Math.cos(a + 0.05) * 24, Math.sin(a + 0.05) * 24, 0]], ((e.t >> 2) + 8 - i) % 4 === 0 ? '#ffe070' : '#ff3848', { alpha: 0.45 * (1 - i / 9) }); } } };
    e.dr = g => { const h = e.h; quad3(g, forma(e.L, h + 3, 6), '#7a1424'); quad3(g, forma(e.L, h + 7, 6), '#b01c34'); quad3(g, forma(e.L, h + 10, 5.6), '#e8384c'); quad3(g, forma(e.L * 0.96, h + 11, 2), '#ff9a80'); const p = P3(0, 0, h + 10); g.oval(p.x, p.y, 13 * p.s, 6 * p.s, '#ffd058'); g.oval(p.x, p.y - 1, 8 * p.s, 3.6 * p.s, '#fff2b4'); };
    return poe3(e);
  }
  function carimbo3(u, v, espera = 0) {
    const d = Math.hypot(u, v), aviso = av(58); if (d > 142) { u *= 142 / d; v *= 142 / d; } const e = { tipo: 'carimbo', u, v, h: 260, t: -espera, fase: 'mira', q: 0 };
    e.up = () => { if (e.t < 0) return; if (e.fase === 'mira') { if (e.t >= aviso) e.fase = 'cai'; } else if (e.fase === 'cai') { e.h -= 24; if (e.h <= 0) { e.h = 0; e.fase = 'chao'; e.q = 0; sfx('stamp'); fx.shake(3, 8); const p = P3(e.u, e.v); fx.burst(p.x, p.y, { n: 6, spd: 2.4, scr: true, cols: ['#ffd0a0', '#c8a0b0'] }); if (perto3(e, 25) && S.k.h < 44) fere3(e.u, e.v); } } else if (e.fase === 'chao') { if (++e.q > 30) e.fase = 'sobe'; } else { e.h += 12; if (e.h > 260) e.fim = true; } };
    e.chao = g => { if (e.t >= 0) chao3(g, e.u, e.v, 24, e.fase === 'mira' ? U.clamp01(e.t / aviso) : 1, e.t); }; e.dr = g => { if (e.t < 0 || e.fase === 'mira') return; const p = P3(e.u, e.v, e.h); g.sprEx(art('carimbo'), p.x, p.y + 2, { s: p.s * 1.3 }); };
    return poe3(e);
  }
  // catraca-serra em 3D: vem rolando do fundo para a frente por uma raia marcada
  function serra3(u, espera = 0) {
    const aviso = av(60), e = { tipo: 'serra', u, v: 176, t: -espera, vv: 0, rot: 0 };
    e.up = () => { if (e.t < 0) return; e.rot += 0.3; if (e.t === 1) sfx('metal', { vol: 0.5 }); if (e.t < aviso) return; e.vv = U.approach(e.vv, G.by(2.7, 3.3, 4.1), 0.2); e.v -= e.vv; if (e.t % 16 === 0) sfx('barrel', { vol: 0.3 }); if (Math.abs(S.k.u - e.u) < 21 && Math.abs(S.k.v - e.v) < 12 && S.k.h < 34) fere3(e.u, e.v + 20); if (e.v < -230) e.fim = true; };
    e.chao = g => { if (e.t < 0) return; if (e.t < aviso + 14) for (let i = 0; i < 9; i++) { const v = 160 - i * 34, on = ((e.t >> 2) - i) % 5; quad3(g, [[e.u - 13, v, 0], [e.u, v - 16, 0], [e.u + 13, v, 0], [e.u + 13, v - 8, 0], [e.u, v - 24, 0], [e.u - 13, v - 8, 0]], on === 0 ? '#ffe070' : '#ff3848', { alpha: on === 0 ? 0.95 : 0.5 }); } const p = P3(e.u, e.v); g.oval(p.x, p.y, 22 * p.s, 7 * p.s, '#200818', { alpha: 0.4 }); };
    e.dr = g => { if (e.t < 0) return; const p = P3(e.u, e.v, 24); g.sprEx(art('serra'), p.x, p.y, { s: p.s * 1.15, sx: p.s * 1.15 * (0.55 + 0.45 * Math.abs(Math.cos(e.rot * 0.5))), rot: e.rot }); };
    return poe3(e);
  }
  // raio dos olhos: linha de um lado ao outro, varrendo a laje (pular)
  function laser3(dir = S.k.u < 0 ? -1 : 1) {
    const aviso = av(72), r = S.r, e = { tipo: 'laser', u: dir * -178, dir, v: 0 }; r.cor = 'amar'; sfx('charge'); dica('laser3', ['a'], 'PULE O LASER!', 2, 130);
    e.up = () => { if (e.t < aviso) { r.brilhoOlho = (e.t / aviso) * 1.3; return; } if (e.t === aviso) sfx('laser'); r.brilhoOlho = 1.4; e.u += dir * G.by(2, 2.5, 3.2); if (e.t % 22 === 0) sfx('laser', { vol: 0.3 }); if (e.t % 2 === 0) { const v = (R() - 0.5) * 280, p = P3(e.u, v); if (Math.hypot(e.u, v) < 160) fx.burst(p.x, p.y, { n: 2, spd: 1.8, up: 1.2, scr: true, cols: ['#ffe070', '#ff8040'], life: 18 }); } if (Math.abs(S.k.u - e.u) < 8 && S.k.h < 9) fere3(e.u - dir * 10, S.k.v); if (e.u * dir > 172) { e.fim = true; r.cor = 'verm'; r.brilhoOlho = 0; } };
    e.saiu = () => { r.cor = 'verm'; r.brilhoOlho = 0; };
    e.chao = g => { const L = Math.sqrt(Math.max(0, 164 * 164 - Math.min(162, Math.abs(e.u)) ** 2)); if (e.t < aviso) { const q = -162 + ((e.t * 6) % 340), Q = q * dir; for (const [u, a] of [[Q, 0.8], [Q - dir * 40, 0.4], [Q - dir * 80, 0.2]]) { const l = Math.sqrt(Math.max(0, 164 * 164 - u * u)); if (l > 4) quad3(g, [[u - 2, -l, 0], [u + 2, -l, 0], [u + 2, l, 0], [u - 2, l, 0]], '#ff4858', { alpha: a }); } return; } const al = (e.t >> 1) & 1; quad3(g, [[e.u - 8, -L, 0], [e.u + 8, -L, 0], [e.u + 8, L, 0], [e.u - 8, L, 0]], '#ff2840', { alpha: 0.6 }); quad3(g, [[e.u - 3, -L, 0], [e.u + 3, -L, 0], [e.u + 3, L, 0], [e.u - 3, L, 0]], al ? '#ffffff' : '#ffe8a0'); };
    e.dr = g => { if (e.t < aviso) return; const L = Math.sqrt(Math.max(0, 164 * 164 - Math.min(162, Math.abs(e.u)) ** 2)), p = P3(e.u, L); for (const q of pontos('olhos')) { g.poly([[q[0] - 2, q[1]], [q[0] + 2, q[1]], [p.x + 4, p.y], [p.x - 4, p.y]], '#ff2840', { alpha: 0.6 }); g.line(q[0], q[1], p.x, p.y, '#ffe8a0'); } g.sprEx(art('luz:verm'), p.x, p.y, { s: 0.6, blend: 'add' }); }; e.v = 150;
    return poe3(e);
  }
  // roda de vales deitados no disco (giram junto com ele)
  const roda3 = (n, r, u = 0, v = 0) => { for (let i = 0; i < n; i++) S.it3.push({ tipo: 'vale', u: u + Math.cos((i / n) * TAU) * r, v: v + Math.sin((i / n) * TAU) * r, t: i * 5, dura: 900 }); };

  /* ---- a mão que segura o relógio ---- */
  const CX = 192, CY = 92, angSeg = () => (S.seg / 60) * TAU, pontaSeg = (L = 54) => [CX + Math.sin(angSeg()) * L, CY - Math.cos(angSeg()) * L];
  function agarraTempo() {
    const r = S.r, k0 = S.k; S.agarra = { hp: 3, t: 0, flash: 0, vai: 0 }; r.led = 'TEMPO PARADO'; sfx('rewind'); sfx('metal'); r.pose = (i, sg) => { if (i) return null; const [x, y] = pontaSeg(46); return { x: (x - r.x) / r.k, y: (r.y - y) / r.k, t: 'palma', s: 0.8, v: 0.2 }; };
    if (!visto.agarra) { visto.agarra = 1; ui.radio('bia', 'Ele *SEGUROU O PONTEIRO*! O tempo tá voltando! Chinelada na mão dele!', { emo: 'grito', t: 210 }); } dica('mao', ['b'], 'CHINELO NA MÃO DELE!', 2, 170);
  }
  function soltaTempo() { semDica('mao'); const r = S.r, [x, y] = pontaSeg(46); S.agarra = null; S.soltou = (S.soltou || 0) + 1; r.pose = null; r.tonto = 60; r.led = 'AI!'; r.flash = 0.8; sfx('polyhit'); sfx('tada', { vol: 0.5 }); fx.shake(6, 16); fx.burst(x, y, { n: 20, spd: 4, scr: true, cols: ['#ffffff', '#ffe070', '#ff8040'] }); fx.text(x, y - 12, 'O TEMPO VOLTOU!', '#ffe49a', { scr: true }); G.score(1000); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.8; S.it3.push({ tipo: 'vale', u: Math.cos(a) * 56, v: Math.sin(a) * 44, t: i * 5, dura: 900, cai: 180 + i * 28 }); } } // troco do relógio: quatro vales caem do céu

  /* ---- roteiro dos trinta segundos ---- */
  const ate = s => () => S.seg >= s && !S.agarra, anda3 = (ang, r) => [S.k.u + Math.cos(ang) * r, S.k.v + Math.sin(ang) * r];
  function* chuva3(n, gap = 10) { if (!S.agarra) { S.r.pose = POSE.ergue; S.r.led = 'REPROVADO'; } sfx('rocket', { vol: 0.5 }); yield 20; for (let i = 0; i < n; i++) { const a = R() * TAU, [u, v] = i % 3 === 0 ? [S.k.u, S.k.v] : anda3(a, 46 + R() * 60); carimbo3(u, v); yield gap; } if (!S.agarra) S.r.pose = null; yield av(50); }
  function* RITMO(o) {
    if (!o.seg) { yield 40; soco3(0); yield av(84) + 90; soco3(1); yield av(84) + 96; roda3(8, 70); ponteiro3(1.4, 1); yield av(84) + 230; yield* chuva3(5, 16); yield ate(38); for (const u of [-70, 0, 70]) serra3(u, 0); serra3(-35, 66); serra3(35, 66); yield av(60) + 130; soco3(0); yield av(84) + 60; yield ate(41.5);
    limpa3(); yield 20; agarraTempo(); yield 90; while (S.agarra) { serra3(U.clamp(S.k.u, -110, 110)); yield 130; } G.checkpoint({ ato: 'tel', seg: 42 }); if (G.hp < G.maxHp) S.it3.push({ tipo: 'pao', u: 0, v: 40, t: 0, dura: 1200, cai: 220 }); }
    yield 50; S.teco = { t: 0, s: 'PASTEL JÁ PEDIDO! VEM LOGO, KINHU!' }; roda3(8, 100); laser3(); yield av(72) + 150; yield* chuva3(6, 12); soco3(1); yield av(84) + 50; laser3(); yield av(72) + 110; yield ate(50);
    limpa3(); yield 16; agarraTempo(); yield 70; while (S.agarra) { yield* chuva3(3, 18); yield 50; } yield 30; roda3(6, 50); ponteiro3(1.5, -1); yield av(84) + 60; carimbo3(S.k.u, S.k.v); yield 90; carimbo3(S.k.u, S.k.v); yield 70; for (;;) { soco3(R() < 0.5 ? 0 : 1); yield av(84) + 70; yield* chuva3(4, 10); serra3(U.clamp(S.k.u, -110, 110)); yield av(60) + 40; }
  }
  const limpa3 = () => { for (const e of S.E) { if (e.saiu) e.saiu(); const p = P3(e.u, e.v, 10); fx.smoke(p.x, p.y, { n: 3, scr: true }); } S.E = []; };
  // chinelo para dentro da tela: vai até o alvo encolhendo e volta
  function chinelo3() { const k = S.k; if (k.chin || k.morto) return; k.arr = 14; sfx('throw'); k.chin = { t: 0, bateu: false }; }
  function upChinelo3() { const k = S.k, c = k.chin; if (!c) return; c.t++; const n = 20, a = S.agarra ? pontaSeg(46) : pontos('boca')[0], o = h3(), q = c.t <= n ? c.t / n : 2 - c.t / n; c.x = U.lerp(o.x, a[0], q); c.y = U.lerp(o.y, a[1], q) - Math.sin(q * Math.PI) * 14; c.s = U.lerp(1.1, 0.6, q); if (c.t % 3 === 0) fx.add({ x: c.x, y: c.y, life: 9, size: 3, c: '#ff9a80', kind: 'dot', scr: true }); if (c.t === n) { if (S.agarra) { const g = S.agarra; g.hp--; g.flash = 8; sfx('hit'); fx.hitstop(4); fx.shake(3, 8); fx.burst(a[0], a[1], { n: 10, spd: 3, scr: true, cols: ['#ffffff', '#ffe070'] }); G.addStress(5); if (g.hp <= 0) soltaTempo(); } else { sfx('tac'); fx.spark(c.x, c.y, { size: 6, scr: true }); S.r.flash = 0.25; G.addStress(1); const n2 = S.tosse = (S.tosse || 0) + 1; if (n2 === 2 || n2 === 4) { fx.text(a[0], a[1] - 6, n2 === 2 ? 'COF...' : 'COF! COF!', '#ffffff', { scr: true }); sfx('groan', { rate: 0.6, vol: 0.6 }); S.r.tonto = 16; } if (n2 === 6) { fx.text(a[0], a[1] - 10, 'ATCHIM!', '#ffe49a', { scr: true, big: 2 }); sfx('roar', { rate: 1.5 }); fx.shake(6, 16); fx.burst(a[0], a[1], { n: 18, spd: 4, scr: true, cols: ['#ffffff', '#a8d4ff', '#ffe070'] }); S.r.tonto = 50; S.it3.push({ tipo: 'fig', i: 2, u: 0, v: 96, t: 0, dura: 900, cai: 90 }); } } } if (c.t >= n * 2) { k.chin = null; sfx('catch', { vol: 0.5 }); } }

  function upKinhu3() {
    const k = S.k, c = S.c3; k.t++; const w = c.w; { const u = k.u; if (k.h <= 0) { k.u -= w * k.v; k.v += w * u; } } if (k.inv > 0) k.inv--; if (k.arr > 0) k.arr--; if (k.morto) { k.morto++; if (k.morto === 84) G.die({ how: 'telhado' }); return; }
    if (k.dor > 0) { k.dor--; k.vu *= 0.94; k.vv *= 0.94; } else { const L = k.lock || ui.busy, x = L ? (k.auto ? k.auto[0] : 0) : I.axisX(), y = L ? (k.auto ? k.auto[1] : 0) : -I.axisY(), d = Math.hypot(x, y) || 1, v = 2.25; k.mu = x / d; k.mv = y / d; k.anda = x || y; k.vu = U.approach(k.vu, k.mu * v, 0.3); k.vv = U.approach(k.vv, k.mv * v * 1.1, 0.33); if (k.anda) { k.yaw = U.lerpAng(k.yaw, Math.atan2(k.mu, -k.mv), 0.32); k.par = 0; } else if (++k.par > 26) k.yaw = U.lerpAng(k.yaw, Math.PI, 0.1); if (!L) { if (I.pressed('a')) k.jb = 7; if (I.pressed('b')) chinelo3(); if (I.pressed('c')) { const p = h3(); if (G.scream(p.x, p.y)) { semDica('grito'); k.grito = 40; limpa3(); if (S.agarra) soltaTempo(); else { S.seg = Math.min(59.4, S.seg + 2); fx.text(CX, 60, 'O RELÓGIO SE ASSUSTOU: +2 s', '#ffe49a', { scr: true }); } } } } }
    if (k.grito > 0) k.grito--; if (k.jb > 0 && --k.jb >= 0 && k.h <= 0 && k.dor <= 0) { k.vh = 4.7; k.jb = 0; sfx('jump'); } if (k.h > 0 || k.vh > 0) { k.h += k.vh; k.vh -= k.vh > 0 && I.down('a') ? 0.2 : 0.3; if (k.h <= 0) { k.h = 0; k.vh = 0; sfx('land', { vol: 0.4 }); const p = P3(k.u, k.v); fx.dust(p.x + S.cam.ix, p.y, 2); } } else if (k.anda && k.t % 15 === 0) sfx('step', { vol: 0.25 });
    k.u += k.vu; k.v += k.vv; const d = Math.hypot(k.u, k.v); if (d > RAIO) { k.u *= RAIO / d; k.v *= RAIO / d; } const lim = 216 - 8, dMin = (c.z * FOC) / (lim - c.hor) - c.D; if (k.v < dMin) k.v = dMin;
  }
  function desKinhu3(g) {
    const k = S.k; if (k.some) return; const p = P3(k.u, k.v, k.h), ch = P3(k.u, k.v), a = F8.kin3(!k.sem), s = p.s * 1.28; ui.heroi = { x: p.x, y: p.y, q: ui.q }; /* a caixa do rádio desvia dele */ if (!k.morto) g.oval(ch.x, ch.y, 12 * ch.s, 4.4 * ch.s, '#180820', { alpha: 0.4 });
    if (k.morto) { g.sprEx(a.get('hurt', 0, 180), p.x, p.y - k.morto * 1.4 + k.morto * k.morto * 0.05, { s: s * (1 + k.morto * 0.012), rot: k.morto * 0.16 }); return; } if (k.inv > 0 && k.dor <= 0 && (k.t >> 1) & 1) return;
    let y = U.mod(Math.round(((k.yaw / TAU) * 360) / 45) * 45, 360), fl = false; if (y > 180) { y = 360 - y; fl = true; } const b = k.dor > 0 ? a.get('hurt', 0, 180) : k.grito > 0 ? a.at('throw', k.t, 180) : k.arr > 0 ? a.get('throw', U.clamp((14 - k.arr) / 14, 0, 0.99), 180) : k.h > 0 ? a.get(k.vh > 0 ? 'jump' : 'fall', 0.5, 180) : k.anda ? a.at('corre', k.t, y) : a.at('idle', k.t, 180); g.sprEx(b, p.x, p.y + 2, { s, flip: fl, rot: k.pend || 0 });
  }
  const LEDS = ['17:59 E CONTANDO', 'SÓ MAIS UM MINUTINHO', 'QUEM MANDA É O RELÓGIO', 'CADÊ MEU CAFÉ?', 'ATUALIZANDO 99%'];
  ATO.tel = {
    ini(o) {
      S.clock = '17:59'; S.hero = null; S.fim = null; S.cam.x = 0; S.r = novoRobo(0.55); Object.assign(S.r, { yFixo: 138, led: '17:59' }); S.seg = o.seg || 30; if (o.seg) visto.agarra = 1; S.it3 = []; S.agarra = null; S.soltou = 0; S.placar = S.seg; S.k = { u: 0, v: -20, h: 0, vu: 0, vv: 0, vh: 0, yaw: Math.PI, inv: 0, dor: 0, arr: 0, jb: 0, t: 0, par: 0, lock: true };
      S.c3 = { D: 340, z: 120, hor: 76, ang: 0, w: 0, wA: 0.0034, sx: 0, sy: 0 }; S.cine = true; const c = S.c3; if (o.intro) { c.D = 1100; c.z = 330; c.hor = 60; } else S.iris = { x: 192, y: 150, k: 1, v: -1 / 24 }; if (!o.seg) G.checkpoint({ ato: 'tel' }, !o.intro); au.play('final2'); laco('windloop', 0.35);
      S.rot = KA.co(function* () {
        if (o.intro) { fx.flash('#ffffff', 30, 1); sfx('wind'); sfx('rocket'); for (let i = 0; i <= 110; i++) { const k = E.inOut(i / 110); c.D = U.lerp(1100, 340, k); c.z = U.lerp(330, 120, k); c.hor = U.lerp(60, 76, k); c.w = 0.03 * (1 - k); if (i % 22 === 0) fx.shake(4, 14); yield 1; } }
        else yield 26; yield* fala('tel', [['kinhu', 'grito', 'O *TELHADO* saiu do *PRÉDIO*!'], { who: 'bia', emo: 'grito', text: '*17h59 e 30 segundos*! Aguenta até as 18h, Kinhu! São só trinta segundinhos!', sfx: 'radio' }, ['catraca', 'malandro', 'O último minuto do expediente é sempre... o mais *COMPRIDO*.']]);
        ui.banner('SOBREVIVA!', { kind: 'zoom', sub: 'ATÉ AS 18:00:00', h: 32, t: 80, y: 88 }); yield 30; S.k.lock = false; S.cine = false; S.ia = KA.co(RITMO(o)); });
    },
    up() {
      const r = S.r, c = S.c3; c.w = S.cine ? c.w : U.approach(c.w, c.wA * (1 + (S.seg - 30) / 40), 0.0002); c.ang += c.w; if (!S.fim) { c.sx = Math.sin(S.t * 0.013) * 5; r.dx = Math.sin(S.t * 0.017) * 10; }
      if (G.stress >= 100 && !visto.grito && !S.dica && !S.cine) dica('grito', ['c'], 'SOLTE O GRITO!', 1, 260); if (S.teco) S.teco.t++; upKinhu3(); upChinelo3(); if (S.agarra) { const q = S.agarra; if (q.flash > 0) q.flash--; if (++q.t % 260 === 0 && !S.dica && !S.cine) dica('mao', ['b'], 'CHINELO NA MÃO DELE!', 99, 170); } for (const e of S.E) { e.t++; if (e.tipo === 'barra' || e.tipo === 'anel' || e.tipo === 'laser') { /* fixos na câmera */ } e.up(e); } S.E = S.E.filter(e => !e.fim); if (S.dica && ++S.dica.t > S.dica.dur) S.dica = null; animaRobo(r, h3().x); if (S.t % 260 === 0 && !S.agarra && !S.fim) r.led = LEDS[((S.t / 260) | 0) % LEDS.length];
      for (const q of S.it3) { q.t++; const u = q.u; q.u -= c.w * q.v; q.v += c.w * u; if (q.cai > 0) q.cai = Math.max(0, q.cai - 4); if (!q.cai && !S.k.morto && Math.hypot(S.k.u - q.u, S.k.v - q.v) < 15 && S.k.h < 32) { q.fim = true; const p = P3(q.u, q.v, 12); if (q.tipo === 'vale') G.coin(1, p.x + S.cam.ix, p.y); else if (q.tipo === 'fig') G.sticker(q.i); else { sfx('eat'); G.heal(1); } } if (q.t > q.dura) q.fim = true; } S.it3 = S.it3.filter(q => !q.fim);
      if (S.cine || S.k.morto || S.fim) return; if (S.ia) S.ia.update(); if (G.hp <= 2 && !S.paoT) { S.paoT = 1; S.it3.push({ tipo: 'pao', u: 0, v: 30, t: 0, dura: 1500, cai: 220 }); ui.radio('neide', 'Kinhu! Pão de queijo *voador* chegando!', { emo: 'grito', id: 'f8-paov' }); }
      // relógio da história: um segundo demora... bastante
      const a0 = Math.floor(S.seg); if (S.agarra) { S.seg = Math.max(S.placar - 2, S.seg - 0.006); if (S.t % 30 === 0) sfx('rewind', { vol: 0.2 }); } else S.seg = Math.min(60, S.seg + 1 / G.by(88, 98, 104)); const a1 = Math.floor(S.seg); if (a1 !== a0) { S.placar = a1; if (a1 > a0 && a1 < 60) sfx(a1 >= 55 ? 'countdown' : 'tac', { vol: a1 >= 55 ? 0.9 : 0.25 }); if (a1 >= 55 && a1 < 60 && a1 > a0) { S.num = { n: 60 - a1, t: 0 }; if (a1 === 55) laco('heartbeat', 0.8); }
        if (a1 === 53 && a1 > a0) ui.radio('bia', 'Tá acabando! *TODO MUNDO CONTANDO JUNTO*!', { emo: 'grito', id: 'f8-cinco', t: 168 }); } if (S.num && ++S.num.t > 70) S.num = null; if (S.seg >= 60) { S.seg = 60; fimDoDia(); }
    },
    ceu(g) {
      const c = S.c3, t = S.t, hz = Math.round(c.hor + c.sy), s = S.seg, r = S.r; g.layer(art('ceu:tel'), 0, 0); const m = (59 + s / 60) / 60, H0 = (17 + m) / 12; F8.ponteiro(g, CX, CY, H0 * TAU, 32, 4, '#8a2440'); F8.ponteiro(g, CX, CY, m * TAU, 46, 3, '#8a2440'); F8.ponteiro(g, CX, CY, angSeg(), 54, 2, '#e02038');
      g.layer(art('nuvens1'), 40 + c.ang * 60 + t * 0.1, 46); if (hz < H) { const mar = g.cam7({ x: 0, y: -c.ang * 300 - t * 0.6, z: 700, hor: hz, f: FOC }); g.mode7(tex('marnuvens'), mar, { scale: 14, fog: { c: '#ffb070', near: 1500, far: 9000 } });
        // banco de nuvens e brilho no horizonte: sem isso o céu acaba num corte reto
        g.layer(art('nuvens2'), 90 + c.ang * 150 + t * 0.16, hz - 14, { h: 26, alpha: 0.75 }); g.lightV([[hz - 16, '#ff9a50', 0], [hz + 1, '#ffb868', 0.42], [hz + 20, '#ff9a50', 0]]); }
    },
    teco(g) { const q = S.teco; if (!q) return; const x = W + 30 - q.t * 1.15, y = 58 + Math.sin(q.t * 0.04) * 4, s = q.s, w = KA.font.width(s) + 10; if (x + 40 + w < -20) { S.teco = null; return; } g.line(x + 14, y, x + 30, y + 1, '#5a2a48'); for (let i = 0; i < w; i++) g.rect(x + 30 + i, y - 6 + Math.round(Math.sin(i * 0.09 + q.t * 0.16) * 1.6), 1, 13, i < 1 || i > w - 2 ? '#8a2440' : '#fff4e0'); g.text(s, x + 35, y - 3, '#8a2440', { shadow: null, wave: 1.6, t: q.t }); g.spr(art('teco')[(q.t >> 1) & 1], x, y); },
    disco(g) { const c = S.c3, x = 256 - Math.sin(c.ang) * c.D, y = 256 + Math.cos(c.ang) * c.D, o = z => g.cam7({ x: x - c.sx * Math.cos(c.ang) * c.D / FOC, y: y - c.sx * Math.sin(c.ang) * c.D / FOC, z, ang: c.ang, hor: c.hor + c.sy, f: FOC }); const y0 = Math.max(0, Math.floor(c.hor + c.sy + (c.z * FOC) / (c.D + 205)) - 1), y1 = Math.max(y0, Math.floor(c.hor + c.sy + (c.z * FOC) / c.D) - 8); for (let i = 3; i >= 1; i--) g.mode7(tex('laje'), o(c.z + i * 8), { wrap: false, y0: y1, shade: () => 0.64 - i * 0.12 }); /* a espessura só aparece da metade para a frente */ g.mode7(tex('laje'), o(c.z), { wrap: false, y0 }); }, // só varre as linhas onde a laje aparece
    des(g) {
      this.ceu(g); this.teco(g); if (!S.fim || !S.fim.semRobo) F8.robo(g, S.r); if (S.agarra) { const [x, y] = pontaSeg(46), q = S.agarra; if (q.flash) g.sprEx(art('luz:branco'), x, y, { s: 1.4, blend: 'add' }); if ((S.t >> 3) & 1) g.ring(x, y, 20, 2, '#ffe070'); for (let i = 0; i < q.hp; i++) g.disc(x - 8 + i * 8, y - 27, 2.4, '#ffe070'); }
      if (S.num && !S.fim) { const q = S.num, b = ui.big(String(q.n), NUMERO), k = q.t / 70; g.sprEx(b, 192, 92, { s: 0.5 + E.outBack(Math.min(1, k * 4)) * 0.8 + k * 0.5, alpha: 1 - k * k }); } // o número fica atrás da laje: não tapa o Kinhu nem os perigos
      this.disco(g); for (const e of S.E) if (e.chao) e.chao(g); const L = S.E.filter(e => e.dr).map(e => [e.v, () => e.dr(g)]); for (const q of S.it3) L.push([q.v, () => this.item3(g, q)]); L.push([S.k.v, () => desKinhu3(g)]); L.sort((a, b) => b[0] - a[0]); for (const q of L) q[1](); const c = S.k.chin; if (c && c.s) KA.item.draw(g, 'chinelo', c.x, c.y, S.t, { s: c.s }); this.turma(g); fx.draw(g, S.cam.ix, 0);
      if (S.dica && !S.fim) { const p = P3(S.k.u, S.k.v, S.k.h + 44); desDica(g, p.x, p.y); }
    },
    item3(g, q) { const p = P3(q.u, q.v, (q.cai || 0) + 3), b = P3(q.u, q.v); if (q.dura - q.t < 90 && (q.t >> 2) & 1) return; g.oval(b.x, b.y, 8 * b.s, 3 * b.s, '#180820', { alpha: 0.35 }); if (q.tipo === 'fig') g.sprEx(art('luz:amar'), p.x, p.y - 8, { s: 0.7, blend: 'add', alpha: 0.8 }); KA.item.draw(g, q.tipo === 'fig' ? 'figurinha' : q.tipo, p.x, p.y - 7 * p.s, q.t, { s: p.s * (q.tipo === 'vale' ? 1.25 : 1.4) }); },
    relogio(g) { const s = S.fim ? S.fim.txt || '18:00:00' : '17:59:' + String(Math.min(59, Math.floor(S.seg))).padStart(2, '0'), w = KA.font.width(s) * 2 + 12, x = Math.round(192 - w / 2), ult = S.seg >= 55 && !S.fim, c = S.agarra ? ((S.t >> 2) & 1 ? '#60a8ff' : '#a8d4ff') : ult ? ((S.t >> 3) & 1 ? '#ffe070' : '#ff6a50') : S.fim ? (S.fim.ruim ? ((S.t >> 3) & 1 ? '#ffffff' : '#ff3848') : '#90f0a8') : '#ff6a50'; g.rect(x, 3, w, 22, KA.PAL.out); g.rect(x + 1, 4, w - 2, 20, '#3a0c14'); g.text(s, x + 6, 7, c, { scale: 2, shadow: null }); },
    hud: () => ({ clock: false }),
    bot() {
      const k = S.k, o = {}; if (S.fim) return { c: S.fim.tecla > 70 }; if (k.morto) return o; let pula = false; const perigo = (u, v) => { let p = Math.max(0, Math.hypot(u, v) - 118) * 0.5 + Math.hypot(u, v + 10) * 0.05; for (const e of S.E) { if (e.tipo === 'soco' && e.fase !== 'volta') { const d = Math.hypot(u - e.u, v - e.v); p += d < 54 ? 90 - d : 0; } else if (e.tipo === 'carimbo' && e.t >= 0 && e.fase !== 'sobe') { const d = Math.hypot(u - e.u, v - e.v); p += d < 36 ? 80 - d : 0; } else if (e.tipo === 'serra' && e.t >= 0 && e.v > v - 20) { const d = Math.abs(u - e.u); p += d < 30 ? 70 - d : 0; } } return p; }, premio = (u, v) => { let p = 0; for (const q of S.it3) if (!q.cai) p += Math.max(0, 30 - Math.hypot(u - q.u, v - q.v) * 0.2) * (q.tipo === 'vale' ? 0.2 : 1.6); return p; };
      // escolhe um lugar e vai até ele (só muda de ideia se o lugar ficar perigoso)
      let A = S.rumo; if (A && (Math.hypot(A.u - k.u, A.v - k.v) < 5 || ++A.t > 30 || perigo(A.u, A.v) > A.p + 12)) A = null;
      if (!A) { const c0 = perigo(k.u, k.v); let m = c0 * 1.8 - premio(k.u, k.v) - 3; for (const r of [16, 34, 60, 95]) for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, u = k.u + Math.cos(a) * r, v = k.v + Math.sin(a) * r; if (Math.hypot(u, v) > 140 || v < -84) continue; const q = perigo(u, v); let c = 0; for (const f of [0.3, 0.55, 0.8]) c = Math.max(c, perigo(k.u + (u - k.u) * f, k.v + (v - k.v) * f)); const p = q + 0.8 * Math.max(0, c - c0 * 0.6) - premio(u, v) + r * 0.06; if (p < m) { m = p; A = { u, v, p: q, t: 0 }; } } } S.rumo = A;
      if (A) { const x = A.u - k.u, y = A.v - k.v; o.right = x > 3 && x > Math.abs(y) * 0.4; o.left = x < -3 && -x > Math.abs(y) * 0.4; o.up = y > 3 && y > Math.abs(x) * 0.4; o.down = y < -3 && -y > Math.abs(x) * 0.4; }
      for (const e of S.E) { if (e.tipo === 'anel') { const d = Math.hypot(k.u - e.u, k.v - e.v) - e.r; if (d > 0 && d < 9 + e.vr * 6) pula = true; } if (e.tipo === 'barra' && e.w) { const a = Math.atan2(k.v, k.u), d = Math.hypot(k.u, k.v), q = U.angDiff(e.a, a) * Math.sign(e.w); if (q > 0 && q * d < 14 + Math.abs(e.w) * d * 9) pula = true; } if (e.tipo === 'laser' && Math.sign(k.u - e.u) === e.dir && Math.abs(k.u - e.u) < 34 && e.u * e.dir > -177) pula = true; }
      if (pula || (k.h > 0 && k.vh > 0)) o.a = pula && k.h <= 0 ? S.t % 2 === 0 : true; if (S.agarra || (S.tosse || 0) < 6) o.b = S.t % 12 < 3; o.c = G.stress >= 100 && S.t % 30 === 0 && (S.E.length > 3 || !!S.agarra); return o;
    },
  };

  /* =======================================================
     7. O FIM: 18:00:00
     ======================================================= */
  function fimDoDia() {
    const r = S.r, k = S.k, c = S.c3, F = S.fim = { t: 0, txt: '18:00:00', tecla: 0, zoom: 0, cara: null, dog: null }; S.ia = null; limpa3(); S.cine = true; k.lock = true; k.inv = 0; S.dica = null; S.num = null; r.fora = [false, false]; r.cor = 'verm'; r.brilhoOlho = 0; r.pose = null; G.clearing = true; ui.radios.length = 0; paraLacos();
    S.rot = KA.co(function* () {
      au.stop(0.2); fx.flash('#fff4d8', 20, 0.8); for (let i = 0; i < 3; i++) { sfx('bell'); fx.shake(4, 12); fx.ring(192, 92, 160, '#ffe49a', 30, { scr: true }); if (i === 0) ui.banner('EXPEDIENTE', { kind: 'slam', h: 32, t: 134, y: 66, sfx: null }); if (i === 1) ui.banner('ENCERRADO!', { kind: 'slam', h: 32, t: 100, y: 104, sfx: null }); yield 34; } sfx('crowd'); fx.confetti(40); r.led = 'ATÉ AMANHÃ'; r.olhoA = 'pisca'; r.vgA = 0; r.pose = (i, sg) => ({ x: sg * 120, y: -110, t: 'palma' }); c.wA = c.w = 0.0012; for (let i = 0; i < 90; i++) { const x = -62 - k.u, y = -46 - k.v, d = Math.hypot(x, y); k.auto = d > 5 ? [x / d, y / d] : null; if (d <= 5 && i > 60) break; yield 1; } k.auto = null; c.wA = c.w = 0; F.limpo = true; yield 10;
      yield* fala('fim1', [['kinhu', 'feliz', 'Dezoito horas. *EM PONTO*. Tchau, Catraca!']]); sfx('huh'); yield 30; r.olhoA = 'bravo'; r.cor = 'verm'; r.led = 'NEGADO'; r.vgA = 0.3; sfx('robot'); fx.shake(6, 40); F.txt = '18:00:01'; F.ruim = true; r.brilhoOlho = 1.2; yield 30; yield* fala('fim2', [['catraca', 'serio', 'HORA...'], ['catraca', 'grito', '*...EXTRA*!!!', { shake: 12, sfx: 'roar' }], ['kinhu', 'susto', 'Não. Não, não, não. *HOJE NÃO*!']]);
      r.pose = (i, sg, t) => (i ? { x: 150, y: 116 + Math.sin(t * 0.2) * 4, t: 'punho', s: 1.2 } : { x: -92, y: -112, t: 'palma', s: 1.1 }); sfx('charge'); yield 40;
      // Farofa pula da mochila, corre pelo braço do robô e rouba o crachá-mestre
      sfx('bark'); fx.text(h3().x + 34, h3().y - 34, 'AU!', '#ffe49a', { scr: true, big: 2 }); k.sem = true; const o = h3(), via = [[o.x, o.y, 1], [...pontoRobo(-92, -100), 0.95], [...pontoRobo(-140, -30), 0.85], [...pontoRobo(-104, 58), 0.75], [...pontoRobo(-40, 40), 0.75], [...pontoRobo(0, -8), 0.75]]; F.dog = { x: o.x, y: o.y, s: 1, an: 'run', yaw: 150, cr: false }; yield 10;
      for (let i = 1; i < via.length; i++) { const [x0, y0, s0] = via[i - 1], [x1, y1, s1] = via[i], n = i === 1 ? 26 : i === 5 ? 18 : 16; F.dog.yaw = x1 > x0 ? 90 : -90; if (i === 1) { F.dog.yaw = -120; sfx('jump'); } if (i === 5) sfx('jump'); for (let j = 1; j <= n; j++) { const q = j / n; F.dog.x = U.lerp(x0, x1, q); F.dog.y = U.lerp(y0, y1, q) - (i === 1 ? Math.sin(q * Math.PI) * 40 : i === 5 ? Math.sin(q * Math.PI) * 14 : 0); F.dog.s = U.lerp(s0, s1, q); if (j % 6 === 0) sfx('step', { vol: 0.4, rate: 1.6 }); yield 1; } }
      r.mestre = false; F.dog.cr = true; F.dog.an = 'happy'; sfx('steal'); sfx('card'); fx.hitstop(14); fx.shake(6, 20); fx.burst(F.dog.x, F.dog.y, { n: 24, spd: 4, scr: true, cols: ['#ffe070', '#ffffff', '#3a78e0'], kind: 'star' }); r.olhoA = 'medo'; r.led = 'CADÊ MEU CRACHÁ'; r.brilhoOlho = 0; yield 26; { const x0 = F.dog.x, y0 = F.dog.y, b = P3(k.u + 30, k.v - 6); sfx('jump'); F.dog.an = 'run'; F.dog.yaw = 60; for (let j = 1; j <= 34; j++) { const q = j / 34; F.dog.x = U.lerp(x0, b.x, q); F.dog.y = U.lerp(y0, b.y, q) - Math.sin(q * Math.PI) * 54; F.dog.s = U.lerp(0.75, 1.05, q); yield 1; } F.dog.an = 'sit'; F.dog.yaw = 40; F.dog.chao = true; sfx('land'); }
      r.vgA = 0; sfx('power', { rate: 0.5 }); r.pose = (i, sg) => ({ x: sg * 128, y: -80, t: 'palma' }); F.txt = '18:00:00'; F.ruim = false; yield 20; yield* fala('fim3', [['farofa', 'cracha', 'Rrrf! (tradução: *crachá-mestre confiscado*)', { sfx: 'bark' }], ['catraca', 'tonto', '*ACESSO... NEGADO?* Mas... eu *SOU* o acesso!'], { who: 'bia', emo: 'grito', text: 'Ele tá sem energia! Kinhu, sabe aquele grito que você guardou o dia *INTEIRO*?', sfx: 'radio' }, ['kinhu', 'malandro', 'Sei.']]);
      // botão gigante: agora sim
      G.stress = 100; F.tecla = 1; au.play('tensao'); let n = 0; yield () => { n++; F.tecla++; return I.pressed('c') || (n > 480 && (I.pressed('a') || I.pressed('b') || I.pressed('start'))) || n > 1500; }; F.tecla = 0; G.stress = 0; au.stop(0.1); sfx('ok');
      yield* gritoFinal(F); G.phaseClear({ trans: 'white' });
    });
  }
  // inspira → close → GRITO → robô desmonta em câmera lenta → catraquinha
  function* gritoFinal(F) {
    const r = S.r, k = S.k, c = S.c3, D0 = c.D; k.yaw = Math.PI; F.suga = 1; sfx('gust'); for (let i = 0; i <= 84; i++) { const q = i / 84; c.D = U.lerp(D0, 250, E.inQuad(q)); c.sy = -10 * q; F.esc = q * 0.55; k.pend = Math.sin(i * 0.9) * 0.02 * q; const p = h3(), a = R() * TAU; fx.add({ x: p.x + Math.cos(a) * 200, y: p.y + Math.sin(a) * 150, vx: -Math.cos(a) * 11, vy: -Math.sin(a) * 8.2, life: 17, size: 3, c: i & 1 ? '#ffffff' : '#ffe49a', kind: 'streak', scr: true }); if (i % 21 === 0) { sfx('charge', { rate: 0.8 + q * 0.6 }); fx.shake(1 + q * 4, 12); } yield 1; }
    F.suga = 0; F.cara = { i: 0, t: 0, s: 1 }; sfx('whoosh'); for (let i = 0; i < 46; i++) { F.cara.t++; yield 1; } fx.hitstop(10); F.cara = { i: 1, t: 0, s: 1 }; F.esc = 0; F.letras = []; sfx('scream'); sfx('roar', { rate: 1.3 }); sfx('bigexplode'); fx.flash('#ffffff', 16, 1); F.sai = 0; for (let i = 0; i < 160; i++) { F.cara.t++; if (i % 6 === 0 && i / 6 < TCHAU.length) F.letras.push({ c: TCHAU[i / 6], t: 0, i: i / 6 }); for (const q of F.letras) q.t++; F.sai = U.clamp01((i - 130) / 28); if (i % 12 === 0) { fx.shake(9, 16); fx.ring(192, 150, 260, i % 24 ? '#ffffff' : '#ffe070', 24, { scr: true }); } if (i % 40 === 0) sfx('scream', { rate: 0.8 }); yield 1; }
    // de volta ao telhado: a onda do grito pega o robô
    F.cara = null; F.letras = null; fx.flash('#fff4d8', 16, 0.9); c.D = D0; c.sy = 0; k.pend = 0; k.grito = 200; r.olhoA = 'tonto'; r.led = 'TCHAU?'; r.pose = POSE.orelhas; const ondaG = j => { const p = h3(); F.ondas = F.ondas || []; F.ondas.push({ t: 0, x: p.x, y: p.y }); }; for (let i = 0; i < 60; i++) { if (i % 9 === 0) { ondaG(); sfx('impact', { vol: 0.5 }); } r.dx = Math.sin(i * 1.3) * (2 + i * 0.16); r.rot = Math.sin(i * 0.9) * 0.04 * (i / 60); if (i % 14 === 0) { fx.shake(7, 14); r.flash = 0.8; } for (const o of F.ondas) o.t++; yield 1; }
    const solta = [['rotor', 'r:cubo', 0, 107, 'warp'], ['mao0', 'r:palma', -128, 60, 'explode'], ['ombro0', 'r:ombro', -104, 44, 'break'], ['mao1', 'r:palma', 128, 60, 'explode'], ['ombro1', 'r:ombro', 104, 44, 'break'], ['queixo', 'r:queixo', 0, 70, 'metal'], ['cabeca', 'r:cabeca', 0, 107, 'explode'], ['torso', 'r:torso', 0, 0, 'bigexplode']];
    for (let i = 0; i < solta.length; i++) { const [nome, peca, x, y, som] = solta[i], [X, Y] = pontoRobo(x, y), f = x ? Math.sign(x) : i & 1 ? 1 : -1; r.sem.add(nome); if (nome === 'cabeca') { r.sem.add('queixo'); r.sem.add('rotor'); } fx.toss(art(peca + ':M'), X, Y, i > 5 ? { vx: f * 0.6, vy: -2.4, g: 0.056, s: 1, vs: 0.014, vr: f * 0.03, scr: true, life: 130 } : { vx: f * (0.5 + R() * 0.7), vy: -1.7 - R(), g: 0.022, s: 1, vs: 0.012, vr: f * 0.03, scr: true, life: 240 }); if (i === 0) for (let j = 0; j < 3; j++) fx.toss(art('r:bola:M'), X, Y, { vx: (j - 1) * 1.6, vy: -2.4, g: 0.03, s: 1, vs: 0.02, vr: 0.1, scr: true, life: 200 }); fx.burst(X, Y, { n: 22, spd: 3, scr: true, cols: ['#ffffff', '#ffe070', '#ff8040', '#c9b4b8'], life: 60, size: 5, drag: 0.97 }); fx.ring(X, Y, 60, '#ffe49a', 30, { scr: true }); fx.smoke(X, Y, { n: 5, scr: true, size: 12, life: 70, c: '#e0a0a0' }); sfx(som); fx.shake(5 + i, 20); if (i > 5) fx.flash('#fff4d8', 12, 0.5); for (const o of F.ondas) o.t += 9; yield i > 5 ? 34 : 19; }
    F.semRobo = true; k.grito = 0; sfx('fireworks'); fx.confetti(60); au.play('calma'); yield 78;
    // sobra só ela: a catraquinha da portaria
    const m = F.mini = { u: 46, v: 20, h: 240, vh: 0, giro: 0 }; sfx('whistle', { rate: 0.7 }); for (;;) { m.vh -= 0.16; m.h += m.vh; m.giro += 0.2; if (m.h <= 0) { m.h = 0; if (m.vh > -1.2) break; m.vh *= -0.42; sfx('tac'); fx.shake(2, 6); } yield 1; } sfx('huh', { rate: 1.6 }); m.fala = 'BIP?'; yield 70; m.fala = null; k.auto = null; yield* fala('fim4', [['catraca', 'triste', '...bip? (tradução: *era só solidão...*)'], ['kinhu', 'feliz', 'Amanhã a gente conversa. *HOJE* eu vou pra casa.'], ['farofa', 'feliz', 'Au!', { sfx: 'bark' }]], { top: true }); F.branco = 0.001; sfx('tada', { vol: 0.6 }); for (let i = 0; i < 70; i++) { F.branco = i / 70; yield 1; }
  }
  ATO.tel.turma = function (g) { // Farofa e catraquinha: ficam atrás dos destroços e das faíscas
    const F = S.fim; if (!F) return; if (F.mini) { const m = F.mini, p = P3(m.u, m.v, m.h), q = P3(m.u, m.v); g.oval(q.x, q.y, 15 * q.s, 5 * q.s, '#180820', { alpha: 0.4 }); g.sprEx(art('catraquinha')[Math.floor(m.giro) % 5], p.x, p.y + 1, { s: p.s * 1.1 }); if (m.fala) balao(g, p.x, p.y - 46, m.fala); }
    if (F.dog) { const d = F.dog; if (d.chao) g.oval(d.x, d.y, 11, 3.4, '#180820', { alpha: 0.4 }); g.sprEx(KA.dog.at(d.an, S.t, Math.abs(d.yaw), { badge: d.cr }), d.x, d.y, { s: d.s, flip: d.yaw < 0 }); }
  };
  ATO.tel.final = function (g) { // tudo o que fica por cima da cena no fim
    const F = S.fim; if (!F) return; if (F.ondas) for (const o of F.ondas) { const q = o.t / 40; if (q < 1) { const x = U.lerp(o.x, S.r.x, q), y = U.lerp(o.y, S.r.y - 30, q), R0 = 10 + q * 90; for (let i = 0; i < 3; i++) g.ring(x, y, R0 - i * 4, 2, i ? '#ffe070' : '#ffffff', { alpha: 1 - q }); } }
    if (F.esc > 0) g.colorMath('#40483c', 'sub', F.esc, 0, H);
    if (F.tecla) { const t = S.t, s = 1 + Math.sin(t * 0.16) * 0.06, q = Math.min(1, F.tecla / 20), b = art('botao'); g.colorMath('#201040', 'sub', 0.35 * q, 0, H); g.speedLines(192, 100, 74, 18, '#ffe49a', t >> 2, 0.5 * q); g.sprEx(b, 192, 100 + Math.round(Math.sin(t * 0.16) * 2), { s: s * E.outBack(q) * 1.15 }); const L = ui.big(tecla('c'), { h: tecla('c').length > 2 ? 22 : 46, th: 0.26, lw: 2, ext: ['#8a2a12', '#5a1a0c'] }); g.sprEx(L, 192, 94 + Math.round(Math.sin(t * 0.16) * 2), { s: s * E.outBack(q) }); if ((t >> 4) & 1) g.text('AGORA. SIM. PODE.', 192, 158, '#ffe49a', { align: 'center', outline: true }); }
    if (F.cara) { const q = F.cara, a = q.i, t = q.t; g.rotozoom(art(a ? 'raios' : 'raiosAzul'), { ang: t * (a ? 0.05 : 0.012), zoom: 2 + (a ? Math.sin(t * 0.3) * 0.15 : 0) }); const s = a ? 1 + E.outBack(Math.min(1, t / 14)) * 0.12 + t * 0.0012 : 0.82 + E.inQuad(t / 46) * 0.22, j = a ? 4 : t / 24; g.sprEx(art('cara' + (a ? 1 + ((t >> 2) & 1) : 0)), 192 + Math.sin(t * 2.1) * j, 118 + Math.cos(t * 1.7) * j, { s: s * 1.24, rot: Math.sin(t * (a ? 0.7 : 0.2)) * (a ? 0.05 : 0.03) }); g.speedLines(192, 118, a ? 96 : 120, a ? 40 : 16, a ? '#ffffff' : '#a8c8ff', t >> 1, a ? 0.8 : 0.5); }
    // cada letra sai da boca, cresce até a câmera e pousa no arco: dá para ler a palavra inteira. No fim, ela atravessa a tela
    if (F.letras) for (const q of F.letras) {
      const m = (TCHAU.length - 1) / 2, d = (q.i - m) / m, X = 192 + d * 158, Y = 40 + d * d * 12, voa = Math.min(1, q.t / 13), cai = U.clamp01((q.t - 13) / 9), z = F.sai * F.sai, treme = 1.6 + z * 5; if (F.sai >= 1) continue;
      const s = (cai > 0 ? U.lerp(1.9, 0.74, E.outBack(cai)) : U.lerp(0.2, 1.9, E.inQuad(voa))) * (1 + z * 5), x = U.lerp(192, X, E.inQuad(voa)), y = U.lerp(150, Y, E.inQuad(voa));
      g.sprEx(ui.big(q.c, LETRA), 192 + (x - 192) * (1 + z * 4) + Math.sin(q.t * 2.3 + q.i) * treme, 110 + (y - 110) * (1 + z * 4) + Math.cos(q.t * 1.9 + q.i * 2) * treme, { s, rot: d * 0.12 + Math.sin(q.t * 0.8 + q.i) * 0.05, alpha: F.sai > 0.7 ? (1 - F.sai) / 0.3 : 1 });
    }
  };

  /* =======================================================
     8. CENA
     ======================================================= */
  KA.scene('fase8', {
    pausable: true,
    preload() {
      const r = [], A = n => r.push(() => art(n)); for (const T of ['P', 'M', 'G']) for (const n of F8.partes) if (KA.art.has ? KA.art.has('f8:r:' + n + ':' + T) : true) r.push(() => { try { art('r:' + n + ':' + T); } catch (e) { /* peça que não existe nesse tamanho */ } });
      for (const n of ['r:boca', 'r:lingua', 'mestre', 'cor:parede', 'quadros', 'cofre', 'placas', 'batasign', 'arandela', 'porta', 'dir:parede', 'cortina', 'bando', 'cacosjanela', 'sol', 'luz:sol', 'nuvens1', 'nuvens2', 'cidade1', 'cidade2', 'mureta', 'solrel', 'luz:verde', 'luz:verm', 'luz:amar', 'luz:azul', 'luz:branco', 'carimbo', 'reprovado', 'brota', 'aviao', 'cracha', 'ico:cracha', 'serra', 'alcapao', 'tomada', 'entulho', 'catraquinha', 'botao', 'raios', 'raiosAzul', 'cara0', 'cara1', 'cara2', 'teco', 'ceu:dir', 'ceu:cob', 'ceu:tel']) A(n);
      for (const o of ['bravo:verm', 'bravo:verde', 'bravo:amar', 'pisca:verm', 'tonto:verm', 'medo:verm']) A('olho:' + o); for (const n of ['cor:piso', 'dir:piso', 'telhado', 'laje', 'marnuvens']) r.push(() => tex(n)); for (const c of new Set(TCHAU)) r.push(() => ui.big(c, LETRA));
      const cara = (q, e, s) => [0, 1].map(t => () => KA.portrait(q, e, t, s)), cp = (G.trans && G.trans.opts && G.trans.opts.cp) || {}; r.push(...cara('catraca', 'malandro'), ...cara('kinhu', 'bravo'), ...cara('bia', 'serio'), ...cara('bia', 'feliz')); // retratos da primeira conversa
      const he = KA.heroActor('f8'); r.push(...he.tasks(['lie'], [62])); for (const h of [33, 54, 65, 68, 67, 64, 62]) r.push(() => ui.boxBmp(356, h, 'vermelho')); // o tombo e a caixa de fala abrindo
      // o resto só aparece mais adiante: fica pronto durante a primeira conversa e o corredor. Quem entra por um ponto salvo espera tudo na barra de carga
      fila = [...F8.catTarefas(), ...he.tasks(['scream'], [62, -62]), () => ui.boxBmp(356, 62, 'azul')]; for (const [s, L] of [[48, 'catraca bravo,kinhu malandro,catraca grito,catraca normal,catraca susto,farofa feliz,catraca tonto,kinhu feliz,kinhu susto,bia grito,kinhu normal,bia susto,kinhu grito,catraca serio,farofa cracha,catraca triste'], [28, 'catraca bravo,catraca malandro,catraca susto,bia malandro,bia grito,neide feliz,neide grito,farofa feliz']]) for (const q of L.split(',')) fila.push(...cara(...q.split(' '), s));
      for (const [s, h] of FAIXAS) fila.push(() => ui.big(s, { h, th: 0.25, lw: 2, ext: ['#8a2a12', '#5a1a0c'], wob: 0.4 })); for (let i = 1; i <= 5; i++) fila.push(() => ui.big(String(i), NUMERO)); if (cp.ato !== 'tel') fila.push(...F8.genteTarefas()); fila.push(...F8.kin3Tarefas(), ...F8.kin3(false).tasks(['idle', 'throw', 'corre'], [180]));
      for (let i = 0; i < 4; i++) fila.push(() => { const g = KA.gfx, c = g.cam7({ x: 250.5, y: 900.5, z: 230.5, hor: 60.5, f: FOC, ang: 0.03 }); g.mode7(tex('marnuvens'), c, { scale: 14, y0: 150, fog: { c: '#ffb070', near: 1500, far: 9000 } }); g.mode7(tex('laje'), c, { wrap: false, y0: 150, shade: () => 0.5 }); g.mode7(tex('laje'), c, { wrap: false, y0: 150 }); }); // aquece o Mode 7 do telhado (a cena desenha por cima)
      // por ponto salvo, só o que ainda vai aparecer: no robô não há mais o Catraca de terno, no telhado solto nem os colegas do alçapão
      porPonto = !!cp.ato && cp.ato !== 'cor'; if (porPonto) { const nc = cp.ato === 'dir' ? 0 : F8.catTarefas().length, tudo = fila.splice(0); r.push(...tudo.slice(nc)); fila = tudo.slice(0, nc); }
      return [...r, ...KA.heroTasks('f8'), ...KA.item.preload()];
    },
    init(o) { S = null; visto = o.retry ? visto : {}; if (!o.retry) G.stats.coinsTotal = 88; const cp = o.cp || {}; monta(cp.ato || 'cor', Object.assign({ volta: !!o.retry }, cp)); },
    update() { S.t++; if (G.stats.coins > G.stats.coinsTotal) G.stats.coins = G.stats.coinsTotal; /* quem volta de um ponto salvo repega vales */ if (fila.length && S.t % 3 === 0 && (S.ato === 'cor' ? S.t > 170 : !porPonto)) fila.shift()(); if (S.iris) { const q = S.iris; q.k = U.clamp01(q.k + q.v); if (q.v < 0 && q.k <= 0) S.iris = null; } const s0 = S; if (S.rot) { S.rot.update(); if (S !== s0) return; if (S.rot && S.rot.done) S.rot = null; } ATO[S.ato].up(); },
    draw(g) {
      if (fila.length && ui.dlg && ui.dlg.lt > 12 && G.tick % 3 === 0) fila.shift()(); // a cena está parada na conversa: ninguém nota um quadro mais pesado
      const a = ATO[S.ato]; a.des(g); if (a.final) a.final(g); const F = S.fim; if (!F || (!F.cara && !F.tecla)) ui.hud(g, Object.assign({ stress: true, clock: S.clock }, F && F.t !== undefined && F.limpo ? { stress: false, hearts: false, vales: false, score: false, figs: false } : {}, a.hud ? a.hud() : {}, a.chefe && !S.cine ? { boss: a.chefe() } : {})); if (a.relogio && !(F && (F.cara || F.tecla))) a.relogio(g);
      if (S.iris) { const q = S.iris; g.iris(q.x, q.y, (1 - E.inOut(q.k)) * 260, '#180820'); } if (F && F.branco) g.fade(F.branco, '#ffffff');
    },
    exit() { paraLacos(); },
    focus() { if (S.k) { const p = h3(); return [p.x, p.y]; } return [S.hero.x - S.cam.ix, S.hero.y - 20]; },
    bot() { return ATO[S.ato].bot(); },
    _S: () => S, _ATO: ATO, _monta: monta, _P: { onda, laser, serra, tapa, soco, soco3, anel3, ponteiro3, carimbo3, serra3, laser3, catraca, carimbo, aviao, investida, varredura, novoCat }, // só para os testes
  });
})(typeof window !== 'undefined' ? window : globalThis);
