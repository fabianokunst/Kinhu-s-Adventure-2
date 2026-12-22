'use strict';
/* =========================================================
   FASE 1 — HOME, DOCE HOME (plataforma de lado)
   Segunda-feira, 08:52. De pijama e chinelo, o Kinhu atravessa a
   própria casa atrás de CALÇA, CRACHÁ e CHAVE DO CARRO.

   Trechos (TRECHOS[i]):
     0 quarto-escritório   3 cozinha
     1 closet              4 sala e quintal (atrás da Farofa)
     2 máquina de lavar    5 garagem: ASPIRO-3000

   Como o cenário é montado ("diorama"): o piso é um plano em
   Mode 7 visto de 58 px de altura. Quem está na linha de jogo anda
   1:1 com a câmera; a parede fica mais longe (PAR = 0,72) e o
   primeiro plano mais perto (1,5). As contas batem com o piso,
   então tudo parece estar no mesmo espaço 3D.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, C = KA.C, D = KA.D, W = KA.W, H = KA.H, G = KA.game, I = KA.input, E = U.ease, P = KA.plat, F = KA.f1, fx = KA.fx, ui = KA.ui, TAU = U.TAU;
  const A = n => KA.art.get('f1:' + n), sfx = (n, o) => KA.audio.sfx(n, o);
  const CHAO = 288, PAR = 0.72, ALT = 58, FOCO = 220;       // piso (px do mundo), paralaxe da parede, altura e foco da câmera do piso
  let S = null, hero = null, cam = null, map = null, T = 0, rng = U.rng(1), bt = {};
  const pegos = new Set();                                  // vales e caixas já recolhidos (não voltam quando o Kinhu morre)
  const loops = {};                                         // sons contínuos ligados
  const liga = (n, o) => { if (!loops[n]) loops[n] = KA.audio.loop(n, o); return loops[n]; };
  const desliga = n => { if (loops[n]) { loops[n].stop(); delete loops[n]; } };

  /* ---------------------------------------------------------
     AVISOS NA TELA
     --------------------------------------------------------- */
  // texto que sobe ("NHAC!", "100"): procura altura livre, não sai pelos lados e não entra no HUD
  function fala(x, y, s, c = '#ffffff', o = {}) {
    const b = o.big || 1, w = (KA.font.width(String(s)) * b) / 2 + 2; if (cam && Math.abs(x - cam.x - W / 2) < W / 2 + 30) { x = U.clamp(x, cam.x + w + 3, cam.x + W - w - 3); y = Math.max(y, cam.y + 44); }
    const livre = v => !fx.list.some(p => p.kind === 'text' && p.q && p.life - p.t > 12 && Math.abs(p.x - x) < w + p.q && Math.abs(p.y - v) < 5 * (b + (p.big || 1)) + 1);
    if (!livre(y)) for (const d of [-11, 11, -22, 22, -33, 33]) if (y + d > cam.y + 43 && livre(y + d)) { y += d; break; }
    fx.text(x, y, s, c, Object.assign({ q: w }, o));
  }
  // dica da Bia pelo rádio: a nova passa na frente da que já deu tempo de ler
  function dica(s, o = {}) { if (o.id && ui.seen.has(o.id)) return; const r = ui.radios[0]; if (r && r.t > 80) { r.dur = Math.min(r.dur, r.t + 10); ui.radios.length = 1; } ui.radio('bia', s, o); }
  // letras gigantes: o texto e o estilo ficam aqui para poderem ser gerados na carga
  const FAIXAS = {
    calca: ['CALÇA JEANS!', { kind: 'slam', y: 152, t: 104, h: 26, sub: 'COM BOTÃO, BOLSO E DIGNIDADE!' }], porta: ['PORTA LIBERADA!', { kind: 'slam', y: 92, t: 80, h: 26 }], biscoito: ['BISCOITO DE 2021!', { kind: 'zoom', y: 92, t: 70, h: 24, sub: 'CROCANTE POR FORA. E POR DENTRO TAMBÉM.' }], cracha: ['CRACHÁ!', { kind: 'slam', y: 84, t: 66, h: 30 }],
    chefe: ['ASPIRO-3000', { kind: 'slam', y: 80, t: 90, sub: 'LIMPA ATÉ DEMAIS', fill: ['#ffffff', '#ffd0c0', '#ff6a50', '#b01828'] }], chave: ['CHAVE DO CARRO!', { kind: 'slam', y: 74, t: 96, sub: 'CALÇA, CRACHÁ E CHAVE: LISTA COMPLETA!' }],
  };
  [['LAVAGEM', 'ROUPA DELICADA E DONO TAMBÉM'], ['ENXÁGUE', 'SEGURA O FÔLEGO!'], ['CENTRIFUGAÇÃO', 'AGORA É QUE GIRA!']].forEach(([t, sub], i) => { FAIXAS['ciclo' + i] = [t, { kind: 'spin', sub, t: 100, y: 96, h: 28, fill: ['#ffffff', '#c0f0ff', '#50b8ff', '#2a6ae0'] }]; });
  const faixa = n => ui.banner(...FAIXAS[n]);
  /* tarefas de carga do que só aparece em conversa e cena: retratos ('bia fala'), letras gigantes e quadros da
     Farofa ('run 62 1' = animação, ângulo, com crachá). Sem isso o jogo engasga na primeira vez de cada um. */
  const aquece = (retratos, letras, farofa = []) => [
    ...retratos.flatMap(r => { const [q, e] = r.split(' '); return [0, 1].map(f => () => KA.portrait(q, e, f)); }), ...[0, 1].map(f => () => KA.portrait('bia', 'normal', f, 28)),
    ...letras.map(n => () => { const [t, o] = FAIXAS[n]; ui.big(t, Object.assign({ h: o.h || 30, th: 0.25, lw: 2, ext: ['#8a2a12', '#5a1a0c'], wob: 0.4 }, o.fill ? { fill: o.fill } : {})); }),
    ...farofa.flatMap(d => { const [a, y, c] = d.split(' '); return Array.from({ length: 8 }, (_, i) => () => KA.dog.get(a, i / 8, +y, { badge: c === '1' })); }),
  ];

  /* ---------------------------------------------------------
     MUNDO: mapa de blocos (KA.TileMap) + móveis (retângulos livres)
     --------------------------------------------------------- */
  // cômodo de w blocos com piso em CHAO; buracos = [[x0, x1], ...] em blocos
  function novoMapa(w, buracos = [], y0 = 0) {
    const rows = []; for (let y = 0; y < 26; y++) { let s = ''; for (let x = 0; x < w; x++) s += y >= 18 && !buracos.some(b => x >= b[0] && x < b[1]) ? '#' : '.'; rows.push(s); }
    map = new KA.TileMap({ rows, ts: 16, solid: '#' }); S.w = w * 16; S.buracos = buracos; hero.world = map; cam = new KA.Cam(0, y0, S.w, 320); return map;
  }
  const bloco = (x, y, w, h, o) => { const r = Object.assign({ x, y, w, h, dx: 0, dy: 0 }, o); map.dyn.push(r); return r; };
  const plat = (x, y, w, o) => bloco(x, y, w, 8, Object.assign({ one: true }, o));
  // móvel na linha de jogo: desenha e (se tiver) cria os apoios. s = [[dx, dy, w, h|0 (0 = só por cima), extras], ...]
  function movel(nome, x, y, s = [], o = {}) { const m = Object.assign({ b: nome, x, y, i: 0, larg: 0 }, o); m.r = s.map(q => (q[3] ? bloco(x + q[0], y + q[1], q[2], q[3], q[4]) : plat(x + q[0], y + q[1], q[2], q[4]))); S.movs.push(m); return m; }
  const decor = (nome, x, y, o = {}) => { S.decor.push(Object.assign({ b: nome, x, y, i: 0, p: PAR }, o)); };
  const frente = (nome, x, y, o = {}) => { S.fg.push(Object.assign({ b: nome, x, y, p: 1.5 }, o)); };
  // plataforma móvel: pos(t) => [x, y] é a posição do canto no tick t (o robô de teste usa a mesma conta para prever o pulo)
  const movel7 = (w, pos, o) => { const p = pos(T); return plat(p[0], p[1], w, Object.assign({ pos }, o)); };
  function tickPlats() { for (const r of map.dyn) if (r.pos) { const p = r.pos(T); r.dx = p[0] - r.x; r.dy = p[1] - r.y; r.x = p[0]; r.y = p[1]; } }
  // tempo de aviso antes de qualquer perigo (ticks)
  const AV = () => G.by(62, 47, 33);
  // apoio mais alto abaixo de um ponto (para sombras)
  function apoio(x, y) { let m = 1e9; for (const r of map.solids(x - 1, y - 2, x + 1, y + 130)) if (!r.off && r.y >= y - 3 && r.x <= x && r.x + r.w >= x && r.y < m) m = r.y; return m; }

  /* ---------------------------------------------------------
     VALES, CAIXAS E ITENS
     --------------------------------------------------------- */
  const linha = (x, y, n, dx = 18, dy = 0) => Array.from({ length: n }, (_, i) => [x + i * dx, y + i * dy]);
  const arco = (x, y, n, larg, alt) => Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) : 0.5; return [x + larg * t, y - alt * 4 * t * (1 - t)]; });
  function poeVales(lista) { lista.forEach(([x, y], i) => { const id = S.a + ':' + i; if (!pegos.has(id)) S.vales.push({ x, y, id, f: (i * 5) % 48 }); }); }
  const item = (tipo, x, y, o) => { S.itens.push(Object.assign({ tipo, x, y, t: 0 }, o)); };
  function pegaVale(v) { pegos.add(v.id); G.coin(1, v.x, v.y); }
  function tickItens() {
    S.vales = S.vales.filter(v => { if (v.vy !== undefined) { v.vy += 0.2; v.x += v.vx; v.y += v.vy; const a = apoio(v.x, v.y - 10); if (v.vy > 0 && v.y > a - 8) { v.y = a - 8; v.vy *= -0.55; v.vx *= 0.8; } if (++v.t > 420) return false; if (v.t < 18) return true; } if (Math.abs(v.x - hero.x) < 15 && Math.abs(v.y - hero.cy) < hero.h / 2 + 9 && !hero.dead) { if (v.id) pegaVale(v); else G.coin(1, v.x, v.y); return false; } return true; });
    S.itens = S.itens.filter(i => {
      i.t++; if (i.cai) { i.vy = Math.min(5, (i.vy || 0) + 0.25); i.y += i.vy; const a = apoio(i.x, i.y - 8); if (i.y > a - 10) { i.y = a - 10; i.vy *= -0.4; } }
      if (hero.dead || Math.abs(i.x - hero.x) > 17 || Math.abs(i.y - hero.cy) > 28) return true;
      if (i.tipo === 'ponto') { if (!i.ok) { i.ok = true; fx.burst(i.x, i.y - 34, { n: 14, cols: ['#90f0a8', '#ffffff', '#30b068'], spd: 2.4 }); G.checkpoint({ a: S.a, p: i.p || 0, calca: S.calca, cracha: S.cracha }); G.heal(G.by(2, 1, 0) || 0); } return true; }
      if (i.t < 14) return true;
      fx.spark(i.x, i.y, { size: 8 });
      if (i.tipo === 'pao') { G.heal(1); fala(i.x, i.y - 14, 'NHAC!', '#ffe49a'); sfx('eat'); } else if (i.tipo === 'vida') G.life(i.x, i.y); else if (i.tipo === 'figurinha') { G.sticker(i.n); fx.burst(i.x, i.y, { n: 18, cols: ['#ffd040', '#ffffff', '#6aa8ff'], spd: 3 }); fx.ring(i.x, i.y, 40, '#ffe49a', 24); } else if (i.pega) i.pega(i);
      return false;
    });
  }
  // solta vales pulando (inimigo derrotado, caixa quebrada)
  const chuva = (x, y, n) => { for (let i = 0; i < n; i++) S.vales.push({ x, y, vx: (i - (n - 1) / 2) * 0.8, vy: -3.6 - (i & 1) * 0.6, t: 0, f: i * 7 }); };
  // caixa de encomenda: sólida, cai, quebra com chinelo, cabeçada ou trombada em alta velocidade
  function caixa(x, y, tem, o = {}) { const id = S.a + ':c' + x + ',' + y; if (pegos.has(id)) return null; const c = Object.assign({ x, y, tem, id, vy: 0, t: 0, arte: 'caixa', w: 28, h: 28 }, o); c.r = bloco(x - c.w / 2, y - c.h, c.w, c.h, { caixa: c }); S.caixas.push(c); return c; }
  function quebra(c, vx = 0) {
    if (c.fim) return; c.fim = true; pegos.add(c.id); map.dyn.splice(map.dyn.indexOf(c.r), 1); sfx('box'); sfx('break', { vol: 0.5 }); fx.hitstop(2); fx.shake(1.5, 6);
    fx.burst(c.x, c.y - 14, { n: 10, cols: ['#d8aa6c', '#b08048', '#f6d8a0', '#7c5230'], spd: 3, up: 1.4, size: 5, g: 0.2, vx: vx * 0.4 }); fx.smoke(c.x, c.y - 10, { n: 3, c: '#e8d8c0', size: 8 });
    const t = c.tem; if (t === 'v1') chuva(c.x, c.y - 14, 1); else if (t === 'v3') chuva(c.x, c.y - 14, 3); else if (t === 'v5') chuva(c.x, c.y - 14, 5); else if (t === 'pao' || t === 'vida') item(t, c.x, c.y - 16, { cai: true, vy: -3 }); else if (typeof t === 'function') t(c); G.score(10);
  }
  function tickCaixas() {
    for (const c of S.caixas) {
      c.t++; const r = c.r; r.dx = r.dy = 0; let ch = 1e9; for (const q of map.solids(r.x + 3, r.y + r.h - 4, r.x + r.w - 3, r.y + r.h + 14)) if (q !== r && !q.off && q.y >= r.y + r.h - 5 && q.x < r.x + r.w - 2 && q.x + q.w > r.x + 2) ch = Math.min(ch, q.y);
      if (r.y + r.h < ch) { c.vy = Math.min(6, c.vy + 0.35); const ny = Math.min(ch, r.y + r.h + c.vy); r.dy = ny - r.y - r.h; r.y += r.dy; c.y = r.y + r.h; if (ny >= ch) { if (c.vy > 2) { sfx('box', { vol: 0.5 }); fx.dust(c.x, c.y, 4); } c.vy = 0; } }
    }
    for (const s of hero.shots) if (s.hitWall && s.hitWall.caixa && !s.usou) { s.usou = 1; quebra(s.hitWall.caixa, s.vx * 0.2); }
    if (hero.bumped && hero.bumped.caixa) quebra(hero.bumped.caixa);
    if (hero.wall && hero.wallRef && hero.wallRef.caixa && Math.abs(S.vxA || 0) > 2.75) { quebra(hero.wallRef.caixa, S.vxA); hero.vx = S.vxA * 0.94; S.atr = (S.atr || 0) + 1; if (S.atr % 2 === 0) fala(hero.x + 10, hero.y - 54, ['ENTREGUE!', 'FRETE GRÁTIS!', 'EXTRAVIADO!', 'DEVOLUÇÃO!'][(S.atr / 2 - 1) % 4], '#ffe070'); }
    S.caixas = S.caixas.filter(c => !c.fim); S.vxA = hero.vx;
  }

  /* ---------------------------------------------------------
     INIMIGOS: motor comum
     e = { x, y (pés), w, h, hp, perigo (encostar machuca), pisa (dá para pisar), tick(), pinta(g, x, y) }
     --------------------------------------------------------- */
  const ente = o => { const e = Object.assign({ x: 0, y: CHAO, w: 18, h: 18, vx: 0, vy: 0, t: 0, hp: 1, vivo: true, perigo: true, pisa: true, face: -1, pisca: 0, raio: 250, pontos: 100, combo: 0 }, o); S.ents.push(e); return e; };
  function derrota(e, vx = 0) {
    if (!e.vivo) return; e.vivo = false; G.stats.kills++; G.addStress(10); sfx('kill'); fx.hitstop(3); if (e.fim) e.fim(vx); else { const b = e.foto ? e.foto() : null; if (b) fx.toss(b, e.x, e.y, { vx: vx || rng.range(-1, 1), flip: e.face > 0 }); }
    fx.burst(e.x, e.y - e.h / 2, { n: 8, spd: 2.6 }); const n = Math.min(5, S.combo++), p = [100, 200, 400, 800, 1000, 2000][n]; G.score(p); fala(e.x, e.y - e.h - 6, p); if (n >= 2) fala(e.x, e.y - e.h - 18, ['', '', 'BOA!', 'ÓTIMO!', 'CRAQUE!', 'LENDÁRIO!'][n], '#ffe070'); if (e.solta) chuva(e.x, e.y - 12, e.solta);
  }
  function golpe(e, n, de) { if (e.pisca > 0) return; e.hp -= n; e.pisca = 12; sfx('hit'); fx.hitstop(2); if (e.aoLevar) e.aoLevar(n, de); if (e.hp <= 0) derrota(e, e.x < de ? -2 : 2); }
  function tickEntes() {
    if (hero.ground) S.combo = 0;
    for (const e of S.ents.slice()) {
      if (!e.vivo) continue; if (e.raio && !e.acordou && Math.abs(e.x - hero.x) > e.raio) continue; e.acordou = true; e.t++; if (e.pisca > 0) e.pisca--;
      if (e.tick) e.tick(e); if (!e.vivo) continue;
      if (!e.fantasma) for (const s of hero.shots) if (s.hits(e)) { s.mark(e, true); golpe(e, s.dmg, s.x - s.vx * 4); if (!e.vivo) break; }
      if (!e.vivo || e.fantasma || hero.dead || hero.lock) continue;
      if (P.touch(hero, e, 1)) {
        if (e.pisa && hero.vy > 0.3 && hero.y - hero.vy <= e.y - e.h + 9) { hero.bounce(); sfx('stomp'); fx.ring(e.x, e.y - e.h, 16, '#ffffff', 10); if (e.pisado) e.pisado(); else golpe(e, 1, hero.x); }
        else if (e.perigo && e.pisca <= 0) { if (hero.hurt(e.x, e.dano || 1) && e.acertou) e.acertou(); }
      }
    }
    S.ents = S.ents.filter(e => e.vivo);
  }
  // corpo simples com gravidade e paredes
  function anda(e, g = 0.4) { e.vy = Math.min(6, e.vy + g); P.move(map, e); if (e.wall) { e.face = -e.wall; e.vx = Math.abs(e.vx) * e.face; } }
  const beira = e => { const x = e.x + e.face * (e.w / 2 + 4); return !map.solids(x - 1, e.y, x + 1, e.y + 6).length; };

  // bola de poeira: pula na direção do Kinhu
  const poeira = (x, y = CHAO, o) => ente(Object.assign({ x, y, w: 20, h: 18, esp: 20 + ((x * 7) % 30), sx: 1, sy: 1, foto: () => A('poeira')[1],
    tick(e) { const no = e.ground; anda(e, 0.3); if (e.ground) { if (!no) { e.sx = 1.3; e.sy = 0.7; fx.dust(e.x, e.y, 2, '#c8c4d8'); } e.vx *= 0.8; if (--e.esp <= 0) { e.esp = G.by(74, 56, 40); e.face = hero.x < e.x ? -1 : 1; e.vy = -4.1; e.vx = e.face * G.by(1.0, 1.3, 1.6); e.sx = 0.75; e.sy = 1.3; } else if (e.esp < 10) { e.sx = 1.15; e.sy = 0.85; } } e.sx += (1 - e.sx) * 0.16; e.sy += (1 - e.sy) * 0.16; },
    fim() { fx.smoke(this.x, this.y - 8, { n: 7, c: '#b8b4ca', size: 10 }); fx.burst(this.x, this.y - 8, { n: 12, cols: ['#8a86a2', '#b8b4ca', '#e2deee'], kind: 'dot', spd: 2.4, size: 4 }); },
    pinta(g, X, Y) { g.sprEx(A('poeira')[(this.t + 40) % 150 < 6 ? 1 : 0], X, Y + 1, { sx: this.sx, sy: this.sy, flip: this.face < 0 }); } }, o));

  // despertador: dorme, toca, corre atrás e solta ondas de som
  const desperta = (x, y = CHAO, o) => ente(Object.assign({ x, y, w: 22, h: 30, hp: 2, st: 'dorme', st0: 0, raio: 0, perigo: false, solta: 2, foto: () => A('desperta').tonto[0],
    muda(s) { this.st = s; this.st0 = this.t; },
    tick(e) {
      const q = e.t - e.st0; anda(e, 0.4);
      if (e.st === 'dorme') { if (Math.abs(e.x - hero.x) < 128) { e.muda('acorda'); sfx('alarmclock'); fala(e.x, e.y - 44, 'TRRRIM!', '#ff9a80'); } }
      else if (e.st === 'acorda') { e.vx = 0; if (q > AV()) { e.muda('corre'); e.perigo = true; e.face = hero.x < e.x ? -1 : 1; e.vy = -4.4; } }
      else if (e.st === 'corre') { if (q % 26 === 1) e.face = hero.x < e.x ? -1 : 1; e.vx = U.approach(e.vx, e.face * G.by(1.0, 1.35, 1.7), 0.1); if (e.ground && beira(e)) e.vx = 0; if (e.t % 9 === 0 && e.ground) sfx('tac', { vol: 0.25, rate: 1.6 }); if (q > G.by(150, 120, 96) && e.ground) e.muda('mira'); }
      else if (e.st === 'mira') { e.vx = 0; if (q === 1) fala(e.x, e.y - 42, '!', '#ffe070', { big: 2 }); if (q > AV()) { e.muda('toca'); sfx('alarmclock'); for (const s of [-1, 1]) S.ondas.push({ x: e.x + s * 14, y: e.y - 14, vx: s * 2.1, t: 0 }); } }
      else if (e.st === 'toca') { if (q > 40) e.muda('corre'); }
      else if (e.st === 'soneca') { e.vx *= 0.8; e.perigo = false; if (q % 30 === 5) fala(e.x + 8, e.y - 36, 'z', '#ffffff', { vx: 0.3 }); if (q > 150) { e.muda('acorda'); sfx('alarmclock'); } }
    },
    pisado() { golpe(this, 1, hero.x); }, aoLevar() { if (this.hp > 0) { this.muda('soneca'); fala(this.x, this.y - 44, '+5 MINUTINHOS', '#c0e0ff'); } },
    pinta(g, X, Y) { const f = A('desperta'), s = this.st, t = this.t; const b = s === 'dorme' || s === 'soneca' ? f.dorme[0] : s === 'corre' ? f.corre[(t >> 2) % f.corre.length] : f.toca[(t >> 1) & 1]; const tr = s === 'acorda' || s === 'mira' || s === 'toca' ? ((t >> 1) & 1 ? 1 : -1) : 0; g.sprEx(b, X + tr, Y + 1, { flip: this.face < 0, sy: s === 'dorme' || s === 'soneca' ? 1 + Math.sin(t * 0.08) * 0.04 : 1 }); } }, o));
  // ondas de som: arcos que avançam rente ao chão (dá para pular)
  function tickOndas() { for (const o of S.ondas) { o.t++; o.x += o.vx; if (!hero.dead && Math.abs(o.x - hero.x) < 8 && hero.y > o.y - 4 && hero.y - hero.h < o.y + 12) hero.hurt(o.x - o.vx * 4); } S.ondas = S.ondas.filter(o => o.t < 62); }
  function pintaOndas(g) { for (const o of S.ondas) { const s = U.sign(o.vx), k = o.t / 62; for (let i = 0; i < 3; i++) { const x = o.x - cam.ix - s * i * 5, h = 12 - i * 3 + k * 5; for (let j = -h; j <= h; j++) { const q = j / h; g.px(x - s * q * q * 5, o.y - cam.iy + j, i ? '#ffd070' : '#ffffff', 1 - k * 0.7); g.px(x - s * q * q * 5 - s, o.y - cam.iy + j, '#ff8a50', 1 - k * 0.7); } } } }

  /* ---------------------------------------------------------
     DESENHO DO CÔMODO (diorama)
     --------------------------------------------------------- */
  const px = (x, p) => (x - cam.ix - W / 2) * p + W / 2;     // x do mundo → tela num plano com paralaxe p
  let c7 = null;
  function camPiso(g) { return (c7 = g.cam7({ x: cam.ix + W / 2, y: 0, z: ALT, ang: 0, hor: CHAO - cam.iy - ALT, f: FOCO })); }
  const chao = (x, d) => c7.project(x, -d, 0);              // ponto do piso a d de distância (FOCO = linha de jogo)
  function pintaParede(g, nome, y0 = 0) { g.layer(A(nome), Math.round((cam.ix + W / 2) * PAR - W / 2), y0 - cam.iy); }
  function pintaPiso(g, nome, o = {}) { camPiso(g); const y = CHAO - 16 - cam.iy; if (y >= H) return; g.mode7(A(nome), c7, Object.assign({ y0: y }, o)); if (o.sombra !== false) for (let i = 0; i < 5; i++) g.rect(0, y + i, W, 1, '#140c20', 0.42 - i * 0.08); }
  const arte = (n, i) => { const b = A(n); return Array.isArray(b) ? b[i % b.length] : b; };
  function pintaDecor(g, lista) { for (const d of lista) { const b = arte(d.b, d.i), x = px(d.x, d.p); if (x + b.w - b.ox < 0 || x - b.ox > W) continue; const y = d.y - cam.iy; if (d.antes) d.antes(g, x, y, d); if (d.rot || d.sy) g.sprEx(b, x, y, { rot: d.rot, sy: d.sy, flip: d.flip }); else g.spr(b, x, y, d.flip); if (d.extra) d.extra(g, x, y, d); } }
  function sombra(g, x, y, w, k = 0.34) { const a = apoio(x, y); if (a > y + 120) return; const q = 1 - (a - y) / 150; g.oval(x - cam.ix, a - cam.iy + 1, w * q, Math.max(2, w * 0.22 * q), '#140c20', { alpha: k * q }); }
  function pintaMoveis(g) { for (const m of S.movs) { const b = arte(m.b, m.i), x = m.x - cam.ix, y = m.y - cam.iy; if (x + b.w < -20 || x - b.w > W + 20) continue; if (m.sombra) g.oval(x, CHAO - cam.iy + 1, m.sombra, 5, '#140c20', { alpha: 0.32 }); if (m.sy || m.rot) g.sprEx(b, x, y, { sy: m.sy, rot: m.rot, flip: m.flip }); else g.spr(b, x, y, m.flip); if (m.extra) m.extra(g, x, y, m); } }
  function pintaItens(g) {
    for (const v of S.vales) if (cam.sees(v.x, v.y)) KA.item.draw(g, 'vale', v.x - cam.ix, v.y - cam.iy, T + v.f);
    for (const i of S.itens) { if (!cam.sees(i.x, i.y, 60)) continue; const x = i.x - cam.ix, y = i.y - cam.iy; if (i.pinta) i.pinta(g, x, y, i); else if (i.tipo === 'ponto') KA.item.draw(g, i.ok ? 'pontoOk' : 'ponto', x, y + 1, T); else { const by = Math.sin(i.t * 0.08) * 2; if (i.tipo === 'figurinha') { g.disc(x, y + by, 15 + Math.sin(T * 0.1) * 2, '#ffe070', { blend: 'add', alpha: 0.22 }); if (T % 20 === 0) fx.spark(i.x + rng.range(-10, 10), i.y + rng.range(-12, 12), { size: 4 }); } KA.item.draw(g, i.tipo, x, y + by, T, i.tipo === 'figurinha' && G.hasSticker(i.n) ? { alpha: 0.5 } : undefined); } }
  }
  function pintaCaixas(g) { for (const c of S.caixas) if (cam.sees(c.x, c.y, 40)) g.spr(A(c.arte), c.x - cam.ix, c.y - cam.iy); }
  function pintaEntes(g) { for (const e of S.ents) { if (!cam.sees(e.x, e.y, 70)) continue; if (e.sombra !== false) sombra(g, e.x, e.y, e.w * 0.6); if (e.pisca > 0 && e.pisca & 2 && !e.inteiro) continue; e.pinta(g, e.x - cam.ix, e.y - cam.iy); } }
  function pintaHeroi(g) { if (hero.visible && !hero.dead) sombra(g, hero.x, hero.y, 11); hero.draw(g, cam); }
  function pintaFrente(g) { for (const d of S.fg) { const b = arte(d.b, d.i || 0), x = px(d.x, d.p); if (x + b.w - b.ox < 0 || x - b.ox > W) continue; const y = d.y - (d.fixo ? 0 : cam.iy); if (d.balanca) g.sprEx(b, x, y, { rot: Math.sin(T * 0.03 + d.x) * d.balanca, flip: d.flip }); else g.spr(b, x, y, d.flip); } }
  // feixes de sol entrando pela persiana: x = centro da janela no plano da parede; y0..y1 altura do vidro
  /* escuridão com luzes: o mesmo resultado de gfx.darkness, só que a luz é calculada numa malha
     de 8 em 8 pontos e interpolada (o closet inteiro fica nela, então o custo importa) */
  const GW = (W >> 3) + 1, GH = (H >> 3) + 1, GL = new Float32Array(GW * GH), GR = new Float32Array(GW * GH), GV = new Float32Array(GW * GH), GZ = new Float32Array(GW * GH);
  const NK = Array.from({ length: 14 }, (_, e) => Math.min(256, ((e * 256) / 12) | 0)), NR = NK.map(k => (0x1c * k) >> 8), NG = NK.map(k => (0x0a * k) >> 8), NB = NK.map(k => (0x14 * k) >> 8);
  function penumbra(g, k, luzes) {
    const fb = g.fb, B4 = KA.D.B4, L = luzes.map(l => ({ x: l.x + g.ox, y: l.y + g.oy, q: 1 / (l.r * l.r), i: l.i === undefined ? 1 : l.i, c: l.c ? KA.C.of(l.c) : 0 }));
    for (let j = 0, n = 0; j < GH; j++) for (let i = 0; i < GW; i++, n++) {
      let v = 0, t = 0, c = 0; for (const l of L) { const dx = i * 8 - l.x, dy = j * 8 - l.y, d = (1 - (dx * dx + dy * dy) * l.q) * l.i; if (d > 0) { v += d; if (l.c && d > t) { t = d; c = l.c; } } }
      GL[n] = k * (1 - Math.min(1, v)) * 12; t *= 60 / 256; GR[n] = (c & 255) * t; GV[n] = ((c >>> 8) & 255) * t; GZ[n] = ((c >>> 16) & 255) * t;
    }
    for (let y = 0; y < H; y++) {
      const fy = (y & 7) / 8, a = (y >> 3) * GW, b = a + GW, B = (y & 3) * 4;
      for (let i = 0; i < GW - 1; i++) {
        const n = a + i, m = b + i; let l = GL[n] + (GL[m] - GL[n]) * fy, r = GR[n] + (GR[m] - GR[n]) * fy, v = GV[n] + (GV[m] - GV[n]) * fy, z = GZ[n] + (GZ[m] - GZ[n]) * fy;
        const l1 = GL[n + 1] + (GL[m + 1] - GL[n + 1]) * fy, r1 = GR[n + 1] + (GR[m + 1] - GR[n + 1]) * fy; if (l < 0.05 && l1 < 0.05 && r < 1 && r1 < 1) continue;
        const dl = (l1 - l) / 8, dr = (r1 - r) / 8, dv = (GV[n + 1] + (GV[m + 1] - GV[n + 1]) * fy - v) / 8, dz = (GZ[n + 1] + (GZ[m + 1] - GZ[n + 1]) * fy - z) / 8;
        for (let x = 0, p = y * W + i * 8; x < 8; x++, p++) {
          let e = l | 0; if ((l - e) * 16 > B4[B + (x & 3)]) e++;
          const c = fb[p], q = 256 - NK[e]; let R = (((c & 255) * q) >> 8) + NR[e] + (r | 0), G2 = ((((c >>> 8) & 255) * q) >> 8) + NG[e] + (v | 0), Z = ((((c >>> 16) & 255) * q) >> 8) + NB[e] + (z | 0);
          fb[p] = 0xff000000 | ((Z > 255 ? 255 : Z) << 16) | ((G2 > 255 ? 255 : G2) << 8) | (R > 255 ? 255 : R); l += dl; r += dr; v += dv; z += dz;
        }
      }
    }
  }
  /* polígono de luz: soma saturada nos três canais de uma vez (os feixes cobrem meia tela por quadro) */
  function poliLuz(g, pts, cor, k) {
    const fb = g.fb, c0 = KA.C.of(cor), q = Math.round(k * 256), c = ((((c0 >>> 16) & 255) * q) >> 8 << 16) | ((((c0 >>> 8) & 255) * q) >> 8 << 8) | (((c0 & 255) * q) >> 8), c7f = c & 0x7f7f7f, c80 = c & 0x808080, n = pts.length;
    let mY = Infinity, MY = -Infinity; for (const p of pts) { if (p[1] < mY) mY = p[1]; if (p[1] > MY) MY = p[1]; }
    const y0 = Math.max(0, Math.floor(mY + g.oy)), y1 = Math.min(H - 1, Math.ceil(MY + g.oy));
    for (let j = y0; j <= y1; j++) {
      const yy = j + 0.5 - g.oy; let a = Infinity, b = -Infinity;     // convexo: basta o menor e o maior cruzamento
      for (let i = 0; i < n; i++) { const p = pts[i], r = pts[i + 1 === n ? 0 : i + 1]; if ((p[1] <= yy) !== (r[1] <= yy)) { const x = p[0] + ((yy - p[1]) / (r[1] - p[1])) * (r[0] - p[0]); if (x < a) a = x; if (x > b) b = x; } }
      const x1 = Math.min(W, Math.round(b + g.ox)); for (let i = j * W + Math.max(0, Math.round(a + g.ox)), f = j * W + x1; i < f; i++) { const p = fb[i], s = (p ^ c80) & 0x808080; let t = p & c80; const u = (p & 0x7f7f7f) + c7f; t |= s & u; t = (t << 1) - (t >>> 7); fb[i] = 0xff000000 | (u ^ s) | t; }
    }
  }
  function feixes(g, x, y0, y1, o = {}) {
    const n = o.n || 4, X = px(x, PAR), k = (o.k || 0.1) * (0.9 + 0.1 * Math.sin(T * 0.013 + x)), c = o.c || '#ffd890', L = o.larg || 50, inc = o.inc || 1.15, yc = CHAO - cam.iy + 12;
    for (let i = 0; i < n; i++) { const a = y0 + ((y1 - y0) * i) / n, b = a + ((y1 - y0) / n) * 0.62, ya = a - cam.iy, yb = b - cam.iy, xa = X - L, xb = X + L; if (X < -260 || X > W + 120) return; poliLuz(g, [[xa, ya], [xb, ya], [xb + (yc - ya) * inc, yc], [xa + (yc - yb) * inc, yc], [xa, yb]], c, k); }
    for (let i = 0; i < 16; i++) { const r = U.hash2(i, x, 3), q = (T * (0.0012 + r * 0.0015) + U.hash2(i, x, 7)) % 1, w = U.hash2(i, x, 9), sx = X - L + w * L * 2 + q * (yc - (y0 - cam.iy)) * inc + Math.sin(T * 0.02 + i) * 6, sy = y0 - cam.iy + q * (yc - y0 + cam.iy); g.px(sx, sy, '#fff4d0', 0.5 + 0.4 * Math.sin(T * 0.05 + i * 2)); }
  }
  // bilhete adesivo na parede: linhas com texto e teclas ('{a}' vira o botão do aparelho em uso)
  function bilhete(x, y, linhas, o = {}) { S.decor.push({ b: 'bilhete', x, y, p: PAR, i: o.cor || 0, bil: linhas, extra: pintaBilhete }); }
  function pintaBilhete(g, x, y, d) {
    const L = d.bil; L.forEach((s, i) => { const ps = s.split(/(\{\w+\})/).filter(Boolean); let w = 0; for (const p of ps) w += p[0] === '{' ? KA.font.width(I.label(p.slice(1, -1))) + 10 : KA.font.width(p) + 2; let X = Math.round(x - w / 2); const Y = Math.round(y - L.length * 7 + i * 14 + 3); for (const p of ps) { if (p[0] === '{') X += ui.key(g, I.label(p.slice(1, -1)), X, Y - 3, (T >> 4) & 1) + 2; else X += g.text(p, X, Y, '#4a3018', { shadow: null }) + 2; } });
  }

  /* ---------------------------------------------------------
     TROCA DE TRECHO: cobre a tela, carrega a arte aos poucos
     (uma tarefa por tick) e abre no trecho seguinte
     --------------------------------------------------------- */
  function troca(i, tipo = 'iris', o = {}) { if (S.tr) return; hero.lock = true; S.tr = { i, tipo, o, t: 0, fase: 'sai', n: o.n || 28, tar: null, foto: null }; }
  function tickTroca() {
    const r = S.tr; r.t++;
    if (r.fase === 'sai') { if (r.t >= r.n) { r.fase = 'carga'; r.tar = KA.art.preload(F.arte[TRECHOS[r.i].nome] || []).concat(TRECHOS[r.i].tarefas ? TRECHOS[r.i].tarefas() : []); r.t = 0; } }
    else if (r.fase === 'carga') { r.n0 = r.n0 || r.tar.length; const f = r.tar.shift(); if (f) { f(); if (r.t & 1 && r.tar.length > 24) r.tar.shift()(); } else { entra(r.i, r.o); G.heal(G.by(2, 1, 1)); G.checkpoint({ a: r.i, p: 0, calca: S.calca, cracha: S.cracha }, true); r.fase = 'entra'; r.t = 0; } }
    else if (r.t >= r.n) S.tr = null;
  }
  function pintaTroca(g) {
    const r = S.tr, v = r.fase === 'sai' ? r.t / r.n : r.fase === 'carga' ? 1 : 1 - r.t / r.n, X = U.clamp(hero.x - cam.ix, 0, W), Y = U.clamp(hero.y - cam.iy - 20, 0, H);
    if (r.tipo === 'iris') g.iris(X, Y, Math.pow(1 - v, 1.5) * 440); else if (r.tipo === 'branco') g.fade(v, '#ffffff'); else if (r.tipo === 'mosaico') { g.mosaic(1 + Math.round(v * 15)); g.fade(U.clamp01(v * 1.6 - 0.6)); }
    else if (r.tipo === 'giro') { if (r.fase === 'sai') { if (!r.foto) r.foto = g.snapshot(); const q = E.inCubic(v); g.clear('#0a1430'); g.rotozoom(r.foto, { cx: X, cy: Y, sx: U.lerp(X, W / 2, q), sy: U.lerp(Y, H / 2, q), ang: q * 7, zoom: Math.max(0.01, 1 - q) }); } else if (r.fase === 'carga') g.clear('#0a1430'); else g.iris(W / 2, H / 2, Math.pow(1 - v, 1.4) * 440, '#0a1430'); }
    else g.fade(v);
    if (r.fase === 'carga' && r.n0) { const X2 = W / 2, Y2 = H / 2 + 16, k = 1 - r.tar.length / r.n0, claro = r.tipo === 'branco'; g.oval(X2, Y2, 17, 3, '#000000', { alpha: claro ? 0.18 : 0.4 }); g.spr(KA.dog.at('run', r.t * 2, 62, { badge: !S.cracha }), X2, Y2); for (let i = 0; i < 9; i++) g.rect(X2 - 44 + i * 10, Y2 + 12, 6, 2, i / 9 < k ? '#ffcb40' : claro ? '#c8c4d8' : '#3a3458'); }
  }
  function entra(i, o = {}) {
    for (const n in loops) desliga(n);
    Object.assign(S, { a: i, vales: [], itens: [], caixas: [], ents: [], ondas: [], movs: [], decor: [], fg: [], co: null, cur: null, voo: null, dog: null, ar: null, arV: false, fuga: null, boiada: null, par: 0, combo: 0, luz: null, mar: null }); T = 0; bt = {}; fx.clear(); hero.shots = []; hero.lock = false; hero.auto = null; hero.pose = null; hero.visible = true; hero.vx = hero.vy = 0; hero.climb = false; hero.tint = null; rng = U.rng(100 + i);
    const t = TRECHOS[i]; S.lugar = { t: -20, n: t.lugar }; t.monta(o); if (t.vales) poeVales(t.vales); if (cam) cam.snap(hero, t.cam);
  }
  const roteiro = fn => { S.co = KA.co(fn); return S.co; };
  const cena = fn => { ui.radios.length = 0; return roteiro(fn); };       // cena com diálogo: cala o rádio pendente

  /* ---------------------------------------------------------
     ROBÔ DE TESTE: anda para a direita, pula o que aparece e
     taca o chinelo; cada trecho completa com marcas próprias
     --------------------------------------------------------- */
  /* Quando o teste atrasa os botões (--atraso), o robô mede o atraso e age como gente que
     antecipa: eu() é o Kinhu como ele vai estar quando o botão apertado agora fizer efeito
     (refaz os últimos comandos ainda não executados). Sem atraso, eu() é o próprio herói.   */
  const hist = [];                                          // comandos já dados: [quadro, botões]
  const atraso = () => bt.lag | 0;
  function mede() { const v = I.virtual || {}; bt.lag = v._q === undefined ? bt.lag | 0 : U.clamp(ui.q - 1 - v._q, 0, 30); bt.eu = null; }
  function anota(k) { k._q = ui.q; hist.push(k); if (hist.length > 40) hist.shift(); return k; }
  function eu() {
    const L = atraso(); if (!L) return hero; if (bt.eu) return bt.eu; const p = (bt.eu = Object.create(hero)), g = map.gravity === undefined ? 1 : map.gravity; let { x, y, vx, vy, ground } = hero, pv = hero._pv || {}, tiro = 0;
    for (let q = ui.q - L; q < ui.q; q++) {
      const c = hist.find(z => z._q === q) || {}, dir = hero.lock ? 0 : (c.right ? 1 : 0) - (c.left ? 1 : 0), top = c.b ? hero.runV : hero.walkV;
      if (dir) vx += dir * (ground ? (vx * dir < 0 ? 0.33 : 0.15) : 0.12); else vx *= ground ? 0.8 : 0.965; if (Math.abs(vx) > top) vx = U.sign(vx) * Math.max(top, Math.abs(vx) - 0.12);
      if (ground && c.a && !pv.a) { ground = false; vy = -(hero.jumpV + Math.abs(vx) * 0.28); } if (c.b && !pv.b) tiro = 1; if (!ground) { vy = Math.min(7.6, vy + (vy < 0 && c.a ? 0.32 : 0.62) * g); y += vy; if (map.pw && y >= CHAO && !S.noMar) { y = CHAO; vy = 0; ground = true; } } x += vx; if (ground && hero.ride && hero.ride.tambor) { x += arrasto(x); y = chaoT(x); } else if (ground && hero.ride) { x += (hero.ride.dx || 0) + (hero.ride.belt || 0); y += hero.ride.dy || 0; } pv = c;
    }
    p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.ground = ground; p._pv = pv; if (ground !== hero.ground) p.ride = null; if (tiro && !hero.shots.length) p.shots = [1]; Object.defineProperty(p, 'cy', { value: y - hero.h / 2 }); return p;
  }
  function robo(marcas = [], o = {}) {
    const h = eu(), k = { right: true, b: true }; bt.p = Math.max(0, (bt.p || 0) - 1);
    if (h.lock) return {};
    let pula = 0;
    if (h.ground) {
      for (const r of map.solids(h.x + 6, h.y - 34, h.x + 26 + h.vx * 5, h.y - 7)) if (!r.one && !r.off && !(r.caixa && S.calca) && r.y < h.y - 6 && r.y > h.y - 100) pula = 24;
      for (const e of S.ents) if (e.perigo && !e.fantasma && e.x > h.x && e.x - h.x < 46 + h.vx * 6 && Math.abs(e.y - h.y) < 16) pula = 16;
      for (const w of S.ondas) if (w.vx < 0 && w.x > h.x && w.x - h.x < 44) pula = 16;
    }
    // chinelo em quem está na reta
    const alvo = S.ents.find(e => !e.fantasma && (e.perigo || e.alvo) && (e.x - h.x) * h.face > 0 && Math.abs(e.x - h.x) < 112 && Math.abs(e.y - e.h / 2 - (h.y - 22)) < 20) || S.caixas.find(c => c.x > h.x && c.x - h.x < 60 && Math.abs(c.y - h.y) < 10);
    if (alvo && !h.shots.length) k.b = !(h._pv && h._pv.b);
    for (const m of marcas) if (h.x >= m.x0 && h.x < m.x1 && (m.y0 === undefined || h.y >= m.y0) && (m.y1 === undefined || h.y <= m.y1) && (!m.se || m.se())) { if (m.para) k.right = false; if (m.esq) { k.right = false; k.left = true; } if (m.anda) k.b = alvo ? k.b : false; if (m.pula && h.ground) pula = Math.max(pula, m.pula); if (m.faz) m.faz(k); if (!m.segue) break; }
    if (pula && h.ground && bt.p <= 0 && !(h._pv && h._pv.a)) bt.p = pula; if (bt.p > 0) k.a = true;
    return k;
  }

  // anda até x (freando); devolve true quando chegou
  function vaiX(k, x, tol = 5) { const h = eu(), d = x - h.x, v = d - h.vx * 3; if (Math.abs(d) <= tol && Math.abs(h.vx) < 0.9) return true; if (v > 2) k.right = true; else if (v < -2) k.left = true; return false; }
  const rumo = (cx, x, vx) => { const d = cx - x - vx * 4; return Math.abs(d) > 4 ? U.sign(d) : 0; };
  // prevê o pulo dado agora na direção da plataforma r (mesma física do KA.Hero); devolve em quantos ticks pousa, ou 0
  function preve(r, corre, g = 1) {
    const h = eu(), t0 = T + atraso(), top = corre ? h.runV : h.walkV; let x = h.x, y = h.y, vx = h.vx, vy = 0;
    for (let n = 1; n < 80; n++) {
      const p = r.pos ? r.pos(t0 + n) : [r.x, r.y], dir = rumo(p[0] + r.w / 2, x, vx), ac = n === 1 ? 0.15 : 0.12; if (dir) vx += dir * ac; else vx *= n === 1 ? 0.8 : 0.965; if (Math.abs(vx) > top) vx = U.sign(vx) * Math.max(top, Math.abs(vx) - 0.12);
      if (n === 1) vy = -(h.jumpV + Math.abs(vx) * 0.28); vy = Math.min(7.6, vy + (vy < 0 ? 0.32 : 0.62) * g); const oy = y; x += vx; y += vy;
      if (vy > 0 && oy <= p[1] + 3 && y >= p[1] - 0.01) { if (Math.abs(x - p[0] - r.w / 2) < r.w / 2 - 1) return n; if (y > p[1] + 40) return 0; }
    }
    return 0;
  }
  // robô: vai até "de" e pula em cima de r quando a conta fecha
  function pulaEm(k, r, de, corre) {
    const h = eu(), p = r.pos ? r.pos(T + atraso() + 2) : [r.x, r.y]; if (corre) k.b = true;
    if (!h.ground) { const d = rumo(p[0] + r.w / 2, h.x, h.vx); if (d > 0) k.right = true; else if (d < 0) k.left = true; k.a = h.vy < 0; return; }
    if (h.ride === r) return; if (de !== undefined && !vaiX(k, de, 7)) return;
    if (!(h._pv && h._pv.a) && preve(r, corre)) { k.a = true; const d = rumo(p[0] + r.w / 2, h.x, h.vx); k.left = d < 0; k.right = d > 0; }
  }
  // robô: simula o chinelo (frente, cima, diagonal) contra a posição prevista de cada alvo; aperta os botões se acertar
  function tiroEm(k, alvos, pos = (e, n) => [e.x + (e.vx || 0) * n, e.y - e.h / 2 + (e.vy || 0) * n], r = 14) {
    const h = eu(), at = atraso(), pv = h._pv || {}; if (h.shots.length || pv.b || h.throwT > at) return false;
    for (const [dx, dy] of [[h.face, 0], [0, -1], [h.face * 0.7, -1], [-h.face, 0]]) {
      let x = h.x + dx * 10, y = h.y - 22 + dy * 8, vx = dx * 6.4 + h.vx * 0.4, vy = dy * 6.4, ok = false; for (let n = 1; n < 22 && !ok; n++) { x += vx; y += vy; vx *= 0.955; vy *= 0.955; for (const t of alvos) { const p = pos(t, n + at); if (p && Math.abs(x - p[0]) < r && Math.abs(y - p[1]) < r) ok = true; } }
      if (ok) { if (dx === -h.face && !dy) { k.left = dx < 0; k.right = dx > 0; return true; } k.b = true; if (dy) k.up = true; if (dy && dx) { k.left = dx < 0; k.right = dx > 0; } return true; }
    }
    return false;
  }
  // arena: prende a câmera e o Kinhu entre x0 e x1 enquanto S.ar existir
  function arena(x0, x1, hx) { S.ar = { x0, x1, hx: hx || x1 - 10, a: cam.x, b: cam.x + W, onda: 0 }; }
  function tickArena() { const r = S.ar; if (!r) { if (S.arV) { cam.x0 = 0; cam.x1 = S.w; S.arV = false; } return; } S.arV = true; r.a = U.approach(r.a, r.x0, 3); r.b = U.approach(r.b, r.x1, 3); cam.x0 = r.a; cam.x1 = Math.max(r.a + W, r.b); const x = U.clamp(hero.x, r.x0 + 10, r.hx); if (x !== hero.x) { hero.x = x; hero.vx = 0; } }
  // "!" piscando na borda quando um inimigo rápido vem de fora da tela
  function pintaAvisos(g) { for (const e of S.ents) if (e.avisa && e.acordou) { const x = e.x - cam.ix; if (x > W + 6 && x < W + 170 && (T >> 3) & 1) { g.text('!', W - 9, U.clamp(e.y - 16 - cam.iy, 44, H - 20), '#ff8060', { align: 'center', outline: true, scale: 2 }); break; } } }
  // robô: chinelada em quem está na reta
  function atira(k, dist = 100) { const h = eu(); if (h.shots.length || (h._pv && h._pv.b)) return; const e = S.ents.find(q => q.vivo && !q.fantasma && (q.perigo || q.alvo) && (q.x - h.x) * h.face > 0 && Math.abs(q.x - h.x) < dist && Math.abs(q.y - q.h / 2 - (h.y - 22)) < q.h / 2 + 6); if (e) k.b = true; }

  /* =========================================================
     TRECHOS
     ========================================================= */
  const TRECHOS = [];

  /* ---------- 0. QUARTO-ESCRITÓRIO ---------- */
  const JANQ = [300, 860, 1316];                              // janelas
  TRECHOS.push({
    nome: 'quarto', lugar: ['QUARTO', 'home office desde sempre'],
    tarefas: () => [0, 1, 2, 3, 4, 5, 6, 7].map(i => () => KA.dog.at('sit', i * 8, -62, { badge: true })).concat(aquece(['kinhu grito', 'bia fala', 'kinhu susto', 'bia pensa', 'kinhu feliz', 'farofa cracha'], [], ['run 62 1'])),
    extra: 5, vales: [...linha(262, 262, 2, 24), ...arco(318, 232, 3, 64, 26), ...linha(652, 160, 3, 22), ...linha(782, 134, 2, 30), ...linha(940, 214, 2, 24), ...linha(1092, 252, 2, 40)],
    monta(o) {
      novoMapa(88); hero.x = 178; hero.y = CHAO; hero.face = 1;
      // parede
      decor('quadro:mes', 0, 142); decor('quadro:calend', 82, 150); decor('relogio', 187, 164, { p: PAR, extra: ponteiros });
      for (const x of JANQ) decor('janela', x, 86, { antes: vistaJanela });
      decor('quadro:frase', 954, 142);
      bilhete(250, 214, ['◄ ► ANDAR']); bilhete(442, 166, ['{a} PULAR', 'segure: + alto'], { cor: 1 }); bilhete(574, 168, ['{b} CHINELADA'], { cor: 2 }); bilhete(704, 208, ['NÃO PULAR', 'NA CAMA!!!'], { cor: 3 }); bilhete(1170, 166, ['segure {b}', 'CORRER'], { cor: 1 });
      // móveis (na ordem de trás para a frente)
      movel('mesa', 92, CHAO, [[-64, -52, 128, 0]], { sombra: 66 }); movel('monitor', 78, CHAO - 50, [], { extra: (g, x, y, m) => { m.i = (T >> 4) & 1; } }); movel('cadeira', 158, CHAO, [], { sombra: 20 });
      movel('planta', 1254, CHAO, [], { sombra: 16 });
      movel('criado', 476, CHAO, [[-25, -38, 50, 0]], { sombra: 26 }); movel('abajur', 476, CHAO - 37);
      const cama = movel('cama', 620, CHAO, [[-88, -78, 0.1, 0], [-78, -40, 168, 0, { bounce: 8.6, cama: true }]], { sombra: 96 }); S.cama = cama;
      movel('prat', 674, CHAO - 118, [[-46, -2, 92, 0]]); movel('estante', 800, CHAO, [[-49, -143, 98, 0], [-49, -75, 98, 0]], { sombra: 50 });
      movel('comoda', 966, CHAO, [[-50, -53, 100, 53]], { sombra: 54 });
      movel('esteira', 1130, CHAO, [[-76, -15, 142, 15, { belt: -1.1, esteira: true }]], { sombra: 78, extra: pintaLona });
      S.porta = movel('porta', 1330, CHAO);
      caixa(318, CHAO, 'v1'); caixa(362, CHAO, 'v1'); caixa(362, CHAO - 28, 'v1'); caixa(880, CHAO, 'pao');
      item('figurinha', 800, CHAO - 166, { n: 0 });
      poeira(430); poeira(720); poeira(1190); desperta(980, CHAO - 53);
      frente('fg:planta', 60, CHAO + 76); frente('fg:planta', 1450, CHAO + 84);
      if (!o.cp || !o.cp.p) roteiro(function* () {
        hero.lock = true; S.lugar.fala = true; yield 34; ui.say([['kinhu', 'grito', 'Cem por cento *presencial*?! HOJE?! Às *DEZ*?!'], ['bia', 'fala', 'Alô, Kinhu? É a *Bia do TI*. Corre, que o Catraca tá na porta contando gente!'], ['kinhu', 'susto', 'Bia... eu não uso calça há *três anos*.'], ['bia', 'pensa', 'Então anota: *CALÇA*, *CRACHÁ* e *CHAVE DO CARRO*. Sem os três, nem adianta sair de casa!'], ['bia', 'fala', 'Começa pela calça: *closet*, porta da *direita*. VAI!']], { id: 'f1-inicio' }); yield 1;
        hero.lock = false; S.hudN = 60;
      });
    },
    tick() {
      const c = S.cama.r[1]; if (hero.jumped && hero.y < c.y + 4 && hero.y > c.y - 14 && Math.abs(hero.x - S.cama.x) < 84 && hero.vy < -8) { S.cama.am = 1; fx.burst(hero.x, c.y, { n: 6, cols: ['#ffffff', '#ffc8b0'], kind: 'dot', spd: 1.8, up: 1 }); }
      S.cama.am = (S.cama.am || 0) * 0.86; S.cama.sy = 1 - S.cama.am * 0.16;
      // Farofa sentada na porta com o crachá
      if (!S.fug && hero.x > 1196) { S.fug = true; cena(cenaPorta); }
    },
    fundo(g) { pintaParede(g, 'parede:quarto'); pintaDecor(g, S.decor); pintaPiso(g, 'piso:quarto'); for (const x of JANQ) manchaSol(g, x); },
    frente(g) { for (const x of JANQ) feixes(g, x, 98, 196); g.lightV([[0, '#0a1440', 0.34], [70, '#0a1440', 0]], 'sub'); },
    bot() { return robo([{ x0: 540, x1: 560, pula: 20 }, { x0: 1180, x1: 1420, anda: true }]); },
  });
  const dogQ = { x: 1318, st: 'senta' };
  function* cenaPorta() {
    hero.lock = true; hero.auto = {}; const d = (S.dog = { x: 1322, y: CHAO, anim: 'sit', yaw: -62, badge: true }); yield 10; sfx('bark'); fala(d.x, d.y - 44, 'AU!', '#ffe49a'); yield 20;
    ui.say([['kinhu', 'feliz', 'Farofa! Que menina boazinha... Agora devolve o *crachá* do papai.'], ['farofa', 'cracha', 'Au! (tradução: *vem pegar*)'], ['kinhu', 'susto', 'Não. Não, não, não...']], { id: 'f1-farofa' }); yield 1;
    S.porta.i = 1; sfx('door'); d.anim = 'run'; d.yaw = 62; yield* KA.tween(26, k => { d.x = 1322 + k * 26; d.some = k > 0.7; }, 'inQuad'); S.dog = null; hero.auto = { right: true }; hero.lock = true; if (hero.x < 1318) yield () => hero.x > 1322; hero.auto = {}; yield 4; proximo('iris');
  }
  // vai para o trecho seguinte (ou termina a fase, enquanto ele não existir)
  function proximo(tipo, o) { if (S.a + 1 < TRECHOS.length) troca(S.a + 1, tipo, o); else G.phaseClear(); }
  function ponteiros(g, x, y) { const t = G.clock().split(':'), m = +t[1] || 0, a = (m / 60) * TAU, h = (((+t[0] || 8) + m / 60) / 12) * TAU; g.line(x, y, x + Math.sin(h) * 6, y - Math.cos(h) * 6, '#20141c'); g.line(x + 1, y, x + 1 + Math.sin(h) * 6, y - Math.cos(h) * 6, '#20141c'); g.line(x, y, x + Math.sin(a) * 9, y - Math.cos(a) * 9, '#20141c'); const s = ((T / 60) * TAU) / 60; g.line(x, y, x + Math.sin(s) * 9, y - Math.cos(s) * 9, '#e23040'); }
  function vistaJanela(g, x, y) { const x0 = Math.round(x - 58), w = 116; g.clip(x0, y + 8, w, 102); const v = A('vista'); g.layer(v, Math.round((cam.ix + W / 2) * 0.12 + 40), y + 4); g.clip(); }
  function manchaSol(g, x) { for (let i = 0; i < 4; i++) { const a = x + 50 + i * 26, p = [chao(a, 300), chao(a + 17, 300), chao(a + 30, 165), chao(a + 9, 165)]; if (p.some(q => !q)) continue; poliLuz(g, p.map(q => [q.x, q.y]), '#ffc870', 0.2); } }
  // sulcos da lona da esteira correndo para trás
  function pintaLona(g, x, y) { const d = (T * 1.1) % 14; for (let i = 0; i < 10; i++) { const X = x - 66 + i * 14 + (14 - d) - 14; if (X > x - 68 && X < x + 60) g.line(X, y - 14, X - 2, y - 11, '#5a6080'); } g.rect(x + 54, y - 89, 32, 13, KA.PAL.out); g.rect(x + 55, y - 88, 30, 11, '#0c2a1c'); g.rect(x + 55, y - 88, 30, 1, '#2c6a48'); g.text('0 KM', x + 70, y - 86, (T >> 5) & 1 ? '#7cf09a' : '#48b870', { align: 'center', shadow: null }); }

  /* ---------- meias-cobra ---------- */
  // corpo em corrente: gomos de (x0, y0) até a cabeça, com barriga em S
  function corrente(g, cor, x0, y0, x1, y1, n, fase, face, boca, amp = 6) {
    const m = A('meia'), G2 = m.gomo[cor % 3]; for (let i = 0; i < n; i++) { const t = i / n, a = Math.sin(t * Math.PI) * amp, s = Math.sin(fase + t * 5) * a; g.spr(G2[i & 1], x0 + (x1 - x0) * t + s, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 6); }
    g.spr(m.cabeca[cor % 3][boca ? 1 : 0], x1, y1, face < 0);
  }
  // cobra de cesto: espia, sobe, balança, ABRE A BOCA (aviso) e dá o bote
  const cobra = (x, y = CHAO, cor = 0, o) => { S.movs.push({ b: 'cesto', x, y, i: 0, larg: 0, sombra: 24, r: [] }); return ente(Object.assign({ cx: x, cy: y - 34, x, y: y - 26, hx: x, hy: y - 30, w: 22, h: 20, hp: 2, raio: 0, cor, st: 'dentro', st0: 0, perigo: false, fantasma: true, sombra: false, solta: 2, boca: 0, foto: () => A('meia').cabeca[cor % 3][1],
    muda(s) { this.st = s; this.st0 = this.t; },
    tick(e) {
      const q = e.t - e.st0, d = hero.x - e.cx, F2 = Math.sign(d) || 1; let ax = e.hx, ay = e.hy, k = 0.14; e.boca = 0;
      if (e.st === 'dentro') { ax = e.cx; ay = e.cy + 8; if (Math.abs(d) < 150 && q > 40) { e.muda('sobe'); sfx('zip', { vol: 0.6 }); } }
      else if (e.st === 'sobe') { e.fantasma = false; ax = e.cx + F2 * 6; ay = e.cy - 34; e.face = F2; if (q > 34) { e.perigo = true; e.muda('danca'); } }
      else if (e.st === 'danca') { e.face = F2; ax = e.cx + Math.sin(e.t * 0.075) * 13; ay = e.cy - 38 + Math.cos(e.t * 0.1) * 5; if (q > G.by(100, 72, 46) && Math.abs(d) < 118) e.muda('mira'); else if (Math.abs(d) > 210) { e.muda('dentro'); e.perigo = false; e.fantasma = true; } }
      else if (e.st === 'mira') { e.face = F2; e.boca = 1; ax = e.cx - F2 * 20; ay = e.cy - 44 + (q & 2 ? 1 : 0); if (q === 1) { fala(e.hx, e.hy - 16, '!', '#ffe070', { big: 2 }); sfx('zip', { rate: 0.7 }); } if (q > AV()) { e.tx = U.clamp(hero.x, e.cx - 84, e.cx + 84); e.ty = U.clamp(hero.y - 14, e.cy - 50, e.cy + 24); e.muda('bote'); sfx('whoosh', { vol: 0.6 }); } }
      else if (e.st === 'bote') { e.boca = 1; ax = e.tx; ay = e.ty; k = 0.24; if (q > 26) e.muda('volta'); }
      else if (e.st === 'volta') { ax = e.cx + e.face * 10; ay = e.cy - 20; k = 0.1; if (q > 44) e.muda('danca'); }
      e.hx += (ax - e.hx) * k; e.hy += (ay - e.hy) * k; e.x = e.hx; e.y = e.hy + 9;
    },
    aoLevar() { if (this.hp > 0) { this.muda('volta'); fx.burst(this.hx, this.hy, { n: 6, cols: ['#fffaec', '#f2685a'], kind: 'dot', spd: 2 }); } },
    fim(vx) { fx.toss(A('meia').cabeca[cor % 3][1], this.hx, this.hy, { vx: vx || 1 }); for (let i = 0; i < 6; i++) fx.toss(A('meia').gomo[cor % 3][i & 1], this.cx + (this.hx - this.cx) * (i / 6), this.cy + (this.hy - this.cy) * (i / 6), { vx: (i - 2.5) * 0.7, vy: -3 - i * 0.3, life: 60 }); },
    pinta(g) { const X = this.cx - cam.ix, Y = this.cy - cam.iy, hx = this.hx - cam.ix, hy = this.hy - cam.iy; g.clip(0, 0, W, Math.round(Y + 9)); if (this.st === 'dentro') { if ((this.t + 30) % 160 > 90) g.spr(A('meia').cabeca[cor % 3][0], X, Y + 7 - U.clamp(((this.t + 30) % 160) - 90, 0, 8), hero.x < this.cx); } else corrente(g, cor, X, Y + 12, hx, hy, 8, this.t * 0.09, this.face, this.boca, this.st === 'bote' ? 1 : 6); g.clip(); g.spr(A('cestoF'), X, Y + 34); } }, o)); };
  // meia rasteira: ondula pelo chão e volta na beirada
  const rasteja = (x, y = CHAO, cor = 1, o) => ente(Object.assign({ x, y, w: 22, h: 16, cor, solta: 1, foto: () => A('meia').cabeca[cor % 3][1],
    tick(e) { if (e.t === 1) e.face = hero.x < e.x ? -1 : 1; e.vx = e.face * G.by(0.8, 1.05, 1.35) * (0.3 + 0.7 * Math.max(0, Math.sin(e.t * 0.09))); if (e.ground && beira(e)) e.face = -e.face; anda(e); },
    pinta(g, X, Y) { const m = A('meia'), f = this.face; for (let i = 6; i >= 1; i--) { const q = Math.sin(this.t * 0.09 - i * 0.85); g.spr(m.gomo[cor % 3][i & 1], X - f * (4 + i * 6.4), Y - 6 - Math.max(0, q) * 7); } g.spr(m.cabeca[cor % 3][(this.t >> 4) & 1], X, Y - 9 - Math.max(0, Math.sin(this.t * 0.09)) * 3, f < 0); } }, o));
  // MEIA-TUBARÃO: só a ponta da meia aparece cortando o mar de roupa
  const tubarao = (x) => ente({ x, y: MAR.y + 16, w: 26, h: 24, hp: 2, raio: 0, pisa: true, solta: 3, sombra: false, foto: () => A('barbatana'),
    tick(e) { const d = hero.x - e.x, noMar = S.mar && hero.y > MAR.y && Math.abs(d) < 210; if (noMar) e.face = d < 0 ? -1 : 1; e.vx = U.approach(e.vx, e.face * (noMar ? G.by(1.1, 1.5, 1.9) : 0.8), 0.04); e.x += e.vx; if (e.x < MAR.x0 + 30) e.face = 1; if (e.x > MAR.x1 - 30) e.face = -1; e.y = MAR.y + 15 + Math.sin(e.t * 0.06) * 3; if (noMar && e.t % 26 === 0) sfx('zip', { vol: 0.3, rate: 0.6 }); if (e.t % 6 === 0) fx.add({ x: e.x - e.face * 14, y: MAR.y - 2, vx: -e.face * 0.6, vy: -1.2, g: 0.12, life: 18, size: 3, c: rng.pick(['#f2685a', '#6496e6', '#fffaec', '#7cd4b0']) }); },
    pinta(g, X, Y) { g.sprEx(A('barbatana'), X, Y - 2, { flip: this.face < 0, rot: Math.sin(this.t * 0.12) * 0.1 }); } });

  /* ---------- 1. CLOSET ---------- */
  const MAR = { x0: 608, x1: 1008, y: CHAO - 10 }, GAVX = 500, CALX = 1290, LAVX = 1668;
  // gaveta que abre e fecha: ciclo = [aberta, fechada, defasagem] (sem ciclo = sempre aberta)
  function gaveta(c, l, ciclo) { const x = GAVX + F.GAV.col[c], y = CHAO - F.GAV.lin[l], m = { x, y, k: ciclo ? 0 : 1, q: 0, r: plat(x - 33, y - 18, 66, { off: !!ciclo }) }; m.r.gav = m; m.aberta = n => { if (!ciclo) return true; const p = U.mod(T + n + ciclo[2], ciclo[0] + ciclo[1]); return p > 16 && p < ciclo[0] - 4; };
    m.tick = () => { if (!ciclo) return; const p = U.mod(T + ciclo[2], ciclo[0] + ciclo[1]), av = Math.min(38, AV()); m.treme = (p > ciclo[0] - av && p < ciclo[0]) || p > ciclo[0] + ciclo[1] - 22; const a = p < ciclo[0] ? 1 : 0, k0 = m.k; m.k = U.approach(m.k, a, a ? 0.08 : 0.07); m.r.off = m.k < 0.6; if (a && k0 < 0.1 && m.k >= 0.08 && cam.sees(x, y, 0)) sfx('zip', { vol: 0.4 }); if (!a && k0 > 0.1 && m.k <= 0.1 && cam.sees(x, y, 0)) sfx('tac', { vol: 0.4 }); };
    S.gav.push(m); return m; }
  // cabide-plataforma: corre no varão e balança atrasado
  function cabide(x0, amp, w, ph) { const an = t => -Math.cos(t * w + ph) * Math.min(0.16, amp * 0.005), r = movel7(70, t => { const a = an(t); return [x0 + amp * Math.sin(t * w + ph) + Math.sin(a) * 57 - 35, 50 + Math.cos(a) * 57]; }); r.cab = { an }; S.cabs.push(r); return r; }
  TRECHOS.push({
    nome: 'closet', lugar: ['CLOSET', 'onde as meias perdem o par'], extra: 6,
    vales: [...linha(118, 262, 2, 24), ...linha(322, 226, 2, 44), [463, 232], [537, 194], [463, 156], [537, 118], ...linha(470, 98, 2, 50), ...arco(660, 76, 3, 270, 12), [1036, 114], ...linha(720, 262, 2, 160), ...linha(1150, 262, 2, 30)],
    tarefas: () => { const a = KA.heroActor('kinhu'); return KA.heroTasks('kinhu').concat([0, 45, 90, 135, 180, 225, 270, 315].map(y => () => a.get('cheer', 0.25, y))).concat([() => a.get('win', 0, 28), () => a.get('win', 0, 0)], aquece(['kinhu feliz', 'bia feliz', 'kinhu bravo', 'farofa cracha', 'kinhu grito', 'kinhu serio'], ['calca'], ['idle -62 1', 'run 62 1'])); },
    monta(o) {
      const p = (o.cp && o.cp.p) || 0; novoMapa(112, [[38, 63]]); S.gav = []; S.cabs = []; S.mar = MAR; hero.x = [66, 1066, 1340][p]; hero.y = CHAO; hero.face = 1; S.afunda = 0;
      // parede: roupas penduradas em varões, espelho e luminárias
      for (const [a, n] of [[60, 6], [640, 8], [1010, 3], [1380, 4]]) for (let i = 0; i < n; i++) decor('roupa', a + i * 50, 146 + (i % 2) * 2, { i: (a / 10 + i * 5) % 9 | 0, bal: 0.035 });
      for (const [x, i] of [[150, 0], [372, 1], [742, 0], [980, 1], [1290, 0], [1560, 1]]) { decor('maleiro', x, 76); decor('mala', x + (i ? 26 : -30), 70, { i }); decor('sapato', x + (i ? -34 : 24), 70); if (i) decor('sapato', x - 30, 54); else decor('sapato', x + 60, 70); }
      decor('espelho', 1172, CHAO - 8, { antes: reflexo }); for (const x of LAMPS) decor('lampada', x, 104, { p: 0.86, antes: (g, X, Y) => g.line(X, Y, X, -2 - cam.iy, '#1a1428') });
      movel('porta', 40, CHAO, [], { i: 1 });
      cobra(226, CHAO, 0); movel('mala', 336, CHAO, [[-31, -30, 62, 30]], { sombra: 34 }); movel('mala', 388, CHAO, [[-23, -40, 46, 40]], { i: 1, sombra: 26 }); movel('sapato', 334, CHAO - 30, [[-16, -18, 32, 18]]);
      movel('gaveteiro', GAVX, CHAO, [[-84, -170, 168, 0]], { sombra: 86 });
      gaveta(0, 0); gaveta(1, 1, G.by([210, 70, 0], [150, 84, 0], [120, 96, 0])); gaveta(0, 2, G.by([210, 70, 150], [150, 84, 150], [120, 96, 140])); gaveta(1, 3);
      cabide(676, 10, 0.03, 0); cabide(790, 38, G.by(0.022, 0.028, 0.034), 1); cabide(905, 40, G.by(0.022, 0.028, 0.034), 3.6);
      for (const x of [1024, 1064]) movel('maleiro', x, CHAO - 154, []); plat(980, CHAO - 158, 148); movel('coluna', 1132, CHAO - 0, []);
      if (p < 1) { tubarao(800); }
      item('ponto', 1066, CHAO, { p: 1, ok: p >= 1 });
      if (p < 2) { rasteja(1148, CHAO, 1); cobra(1216, CHAO, 2); }
      movel('altar', CALX, CHAO, [[-23, -27, 46, 27]], { sombra: 30 }); if (!S.calca) item('calca', CALX, CHAO - 66, { pinta: pintaCalcaItem, pega: () => cena(vesteCalca) });
      bilhete(CALX + 150, 186, ['segure {b}', 'E ATROPELE!'], { cor: 1 });
      [[1424, 3], [1452, 3], [1480, 2]].forEach(([x, n], i) => { for (let j = 0; j < n; j++) caixa(x, CHAO - j * 28, i === j ? 'v1' : null); });
      movel('lavadora', LAVX, CHAO, [], { sombra: 70 });
      frente('fg:malas', 350, CHAO + 84); frente('fg:malas', 1130, CHAO + 88, { flip: true }); frente('fg:malas', 1560, CHAO + 86);
      if (!p) { dica('Cuidado com as *meias sem par*. Elas estão... *carentes*.', { id: 'f1-r2' }); }
    },
    antes() { S.noMar = hero.x > MAR.x0 && hero.x < MAR.x1 && hero.y > MAR.y && !hero.dead; if (S.noMar) hero.coyote = 7; },
    tick() {
      for (const m of S.gav) m.tick();
      // mar de roupa: afunda devagar (dá para pular quantas vezes quiser); no fundo, cospe o Kinhu de volta
      if (S.noMar) {
        if (hero.vy > 0) hero.vy = Math.min(hero.vy, 0.62); hero.vx *= 0.9; if (T % 10 === 0) fx.add({ x: hero.x + rng.range(-10, 10), y: MAR.y, vx: rng.range(-1, 1), vy: -1.6, g: 0.12, life: 24, size: 4, c: rng.pick(['#f2685a', '#6496e6', '#fffaec', '#ffcb40']) });
        if (!S.eca) { S.eca = true; sfx('splash', { vol: 0.5, rate: 0.7 }); dica('Isso é roupa suja desde quando?! *Pula pra sair!*', { id: 'f1-mar' }); }
        if (hero.y > MAR.y + 62) { if (hero.hurt(hero.x - hero.face, 1)) fala(hero.x, MAR.y - 20, 'ECA!', '#ffe49a'); hero.vy = -9.2; hero.y = MAR.y + 30; sfx('spring'); }
      }
      if (!S.calca && hero.x > CALX - 14 && !S.co) { S.itens = S.itens.filter(i => i.tipo !== 'calca'); cena(vesteCalca); }
      if (S.calca && !S.lav && hero.x > 1532) { S.lav = true; cena(cenaLavadora); }
      if (S.calca && T % 7 === 0 && hero.x > 1330 && hero.x < 1500 && Math.abs(hero.vx) > 2.7) fx.add({ x: hero.x - 8, y: hero.y - rng.range(6, 30), vx: -1.4, life: 12, size: 1, c: '#ffffff', kind: 'streak' });
    },
    fundo(g) {
      pintaParede(g, 'parede:closet'); for (const [a, n] of [[60, 6], [640, 8], [1010, 3], [1380, 4]]) { const x0 = px(a - 40, PAR), x1 = px(a + n * 50 - 8, PAR), y = 143 - cam.iy; if (x1 > 0 && x0 < W) { g.clip(x0, y - 2, x1 - x0, 10); g.layer(A('varao'), Math.round((cam.ix + W / 2) * PAR), y); g.clip(); } }
      pintaDecor(g, S.decor); pintaPiso(g, 'piso:closet');
      const Y = CHAO - cam.iy, L = px(MAR.x0, 1), R = px(MAR.x1, 1); if (R > -60 && L < W + 60) { const q = [chao(MAR.x0, 330), chao(MAR.x1, 330), chao(MAR.x1, 120), chao(MAR.x0, 120)]; if (q.every(Boolean)) g.poly(q.map(v => [v.x, v.y]), '#0e0618'); pintaMar(g, 0, 0.84, -26); pintaMar(g, 1, 0.94, -14); }
      // varão dos cabides
      const x0 = px(596, 1), x1 = px(1012, 1); if (x1 > 0 && x0 < W) { g.clip(x0, 0, x1 - x0, H); g.layer(A('varao'), cam.ix, 46 - cam.iy); g.clip(); }
    },
    meio(g) {
      const b = A('gaveta'); for (const m of S.gav) { const x = m.x - cam.ix, y = m.y - cam.iy; if (x < -60 || x > W + 60) continue; g.spr(b[Math.round(m.k * 3)], x + (m.treme ? ((T >> 1) & 1 ? 1 : -1) : 0), y); }
      for (const r of S.cabs) { const x = r.x + 35 - cam.ix, y = r.y + 6 - cam.iy; if (x > -60 && x < W + 60) g.sprEx(A('cabide'), x, y, { rot: -r.cab.an(T) }); }
    },
    sobre(g) { pintaMar(g, 2, 1.06, 2); },
    frente(g) { const L = []; for (const x of LAMPS) { const X = px(x, 0.86); if (X > -150 && X < W + 150) L.push({ x: X, y: 172 - cam.iy + 30, r: 158, i: 1.05, c: '#ff9a40' }); } if (!S.calca) { const X = CALX - cam.ix; if (X > -90 && X < W + 90) L.push({ x: X, y: CHAO - 64 - cam.iy, r: 100, i: 1.2, c: '#ffd050' }); } L.push({ x: hero.x - cam.ix, y: hero.y - 18 - cam.iy, r: 74, i: 0.8 }); penumbra(g, 0.52, L); for (const x of LAMPS) { const X = px(x, 0.86); if (X > -40 && X < W + 40) { g.disc(X, 168 - cam.iy, 17, '#ffb040', { blend: 'add', alpha: 0.28 }); g.disc(X, 168 - cam.iy, 9, '#ffe090', { blend: 'add', alpha: 0.4 }); } } },
    bot() {
      const k = {}, h = eu(), at = atraso(); if (h.lock) return k; if (S.noMar) { if (h.x < 780) k.left = h.x > 640; else k.right = true; if (h.x < 660) k.right = true, k.left = false; k.a = !(h._pv && h._pv.a) && h.vy > -1; return k; }
      if (h.x > 404 && h.x < 600 && h.y > 124) { // sobe pelas gavetas
        if (!h.ground) { if (bt.g) pulaEm(k, bt.g.r); else k.right = true; return k; } const i = h.ride && h.ride.gav ? S.gav.indexOf(h.ride.gav) + 1 : 0, g = S.gav[i]; if (!g) { const t = S.movs.find(m => m.b === 'gaveteiro').r[0]; bt.g = { r: t }; pulaEm(k, t); return k; }
        bt.g = g; const de = i ? g.x + (g.x < GAVX ? 38 : -38) : g.x - 12; const n = preve(g.r); if (n && g.aberta(n + at) && g.aberta(n + at + 30) && (g.k > 0 || g.aberta(at))) pulaEm(k, g.r, i ? undefined : de); else vaiX(k, i ? S.gav[i - 1].x : de, 8); return k;
      }
      if (h.x > 480 && h.x < 1010 && h.y <= 150) { const L = [...S.cabs, map.dyn.find(r => r.x === 980)], i = h.ride && h.ride.cab ? S.cabs.indexOf(h.ride) + 1 : h.ground ? 0 : bt.c || 0; if (h.ground && h.ride === L[3]) return robo(); bt.c = i; pulaEm(k, L[i], h.ground ? (i ? L[i - 1].x + 58 : 576) : undefined, true); return k; }
      // cobra: chinelo na diagonal enquanto ela dança; se mirar, recua para fora do alcance
      const e = S.ents.find(z => z.cx !== undefined && !(z.fantasma && z.st !== 'dentro') && h.x > z.cx - 126 && h.x < z.cx - 6); if (e && h.y > CHAO - 40) { if ((e.st === 'mira' || e.st === 'bote') && h.x > e.cx - 110 && h.x < e.cx - 20) { k.left = true; k.b = true; return k; } if (e.st === 'mira' || e.st === 'bote') return k; if (e.st === 'dentro' || e.st === 'sobe') { vaiX(k, e.cx - 40, 5); return k; } if (tiroEm(k, [e], () => [e.hx, e.hy], 11)) return k; vaiX(k, e.cx - 40, 5); if (h.face < 0) k.right = true; return k; }
      return robo();
    },
  });
  const LAMPS = [120, 392, 640, 900, 1130, 1420, 1640];
  // faixa k do mar de roupa (0 fundo, 1 meio, 2 na frente do Kinhu), recortada nas margens
  function pintaMar(g, k, p, dy) {
    const x0 = px(MAR.x0 - 4, p), x1 = px(MAR.x1 + 4, p); if (x1 < 0 || x0 > W) return; const b = A('mar')[k], y = MAR.y + dy + Math.sin(T * 0.035 + k * 2) * 2 - cam.iy, sc = Math.round((cam.ix + W / 2) * p - W / 2 + Math.sin(T * 0.017 + k) * 7), R0 = 44;
    const faixa = (a, l, d) => { if (a + l <= 0 || a >= W) return; g.clip(a, 0, l, H); g.layer(b, sc, y + d, { line: null }); g.rect(a, y + d + b.h - 2, l, W, '#12071e'); };
    faixa(x0 + R0, x1 - x0 - R0 * 2, 0); for (let i = 0; i < R0; i += 4) { const t = 1 - (i + 2) / R0, d = (1 - Math.sqrt(1 - t * t)) * (30 - k * 3); faixa(x0 + i, 4, d); faixa(x1 - i - 4, 4, d); } g.clip();
  }
  // espelho: o reflexo já está de calça
  function reflexo(g, x, y) {
    g.clip(x - 41, y - 125, 82, 118); g.rect(x - 41, y - 125, 82, 118, '#38508c'); g.poly([[x - 41, y - 60], [x + 10, y - 125], [x + 34, y - 125], [x - 41, y - 26]], '#5a78b8'); g.poly([[x - 20, y - 7], [x + 41, y - 88], [x + 41, y - 74], [x - 8, y - 7]], '#5a78b8');
    const a = KA.heroActor('kinhu'), hx = hero.x - cam.ix, para = hero.ground && Math.abs(hero.vx) < 0.2 && Math.abs(hx - x) < 40; S.pose = para ? (S.pose || 0) + 1 : 0; const b = S.pose > 40 ? a.get('win', 0, 0) : hero.anim === 'throw' || hero.anim === 'airthrow' ? a.get('idle', 0, 28) : a.at(hero.anim, hero.at, hero.face > 0 ? 62 : -62); g.sprEx(b, x + (hx - x) * 0.9, y - 6 - (CHAO - hero.y), { tint: ['#88b8ff', 0.22] }); g.clip();
    if (S.pose === 40 && !S.piada) { S.piada = true; fala(hero.x, hero.y - 56, 'ELE JÁ TÁ DE CALÇA?!', '#ffe49a', { life: 90 }); }
  }
  // a CALÇA no altar: raios de luz girando atrás
  function raios(g, x, y, r, n, giro, c, k) { for (let i = 0; i < n; i++) { const a = giro + (i / n) * TAU, w = TAU / n / 3.4; poliLuz(g, [[x, y], [x + Math.cos(a - w) * r, y + Math.sin(a - w) * r], [x + Math.cos(a + w) * r, y + Math.sin(a + w) * r]], c, k); } }
  function pintaCalcaItem(g, x, y, i) { const by = Math.sin(i.t * 0.06) * 3; raios(g, x, y + by, 58, 10, T * 0.012, '#ffc040', 0.2); g.disc(x, y + by, 24 + Math.sin(T * 0.08) * 2, '#ffe070', { blend: 'add', alpha: 0.25 }); g.spr(A('calca')[(T >> 3) & 7], x, y + by); if (T % 12 === 0) fx.spark(i.x + rng.range(-20, 20), i.y + rng.range(-24, 24), { size: 5 }); }
  // transformação: a calça gira, cresce até encher a tela, desce no Kinhu e libera a corrida de verdade
  function* vesteCalca() {
    hero.lock = true; hero.auto = {}; hero.vx = 0; const c = { k: 0, x: CALX - cam.ix, y: CHAO - 66 - cam.iy, s: 1 }, x0 = c.x, y0 = c.y; S.cur = g => { g.fade(c.k * 0.62, '#160a30'); if (c.k > 0) { raios(g, c.x, c.y, 330, 14, T * 0.014, '#ffb830', 0.2 * c.k); raios(g, c.x, c.y, 240, 9, -T * 0.01, '#ffe8a0', 0.13 * c.k); g.disc(c.x, c.y, 34 * c.s * 0.7, '#ffd860', { blend: 'add', alpha: 0.35 * c.k }); } if (c.giro) { const n = Math.floor(c.giro) & 7; g.spr(KA.heroActor('kinhu').get('cheer', 0.25, n * 45), hero.x - cam.ix, hero.y - cam.iy + 1 - c.pulo); } if (c.s > 0) g.sprEx(A('calca')[(T >> 2) & 7], c.x, c.y, { s: c.s }); };
    sfx('charge'); yield* KA.tween(50, k => { c.k = U.clamp01(k); c.x = U.lerp(x0, W / 2, k); c.y = U.lerp(y0, 84, k); c.s = 1 + k * 2.1; }, 'outBack'); sfx('power'); faixa('calca'); yield 92;
    sfx('whoosh'); const x1 = c.x, y1 = c.y; yield* KA.tween(24, k => { c.x = U.lerp(x1, hero.x - cam.ix, k); c.y = U.lerp(y1, hero.y - 20 - cam.iy, k); c.s = U.lerp(3.1, 0.7, k); }, 'inCubic');
    c.s = 0; S.calca = true; hero.look = 'kinhu'; hero.runV = 3.0; hero.visible = false; c.giro = 0.01; c.pulo = 0; fx.flash('#fff4d8', 22, 0.9); fx.shake(4, 16); sfx('tada'); for (let i = 0; i < 3; i++) fx.ring(hero.x, hero.y - 18, 90, '#ffe49a', 24, { wait: i * 6 }); fx.burst(hero.x, hero.y - 18, { n: 26, cols: ['#ffffff', '#6496e6', '#ffcb40'], spd: 4 });
    yield* KA.tween(44, k => { c.giro = 0.01 + k * 24; c.pulo = Math.sin(k * Math.PI) * 34; c.k = 1 - k; }, 'outQuad'); hero.visible = true; hero.face = 1; hero.pose = 'win'; S.cur = null; S.hudN = 60; fx.dust(hero.x, hero.y, 6); yield 26;
    ui.say([['kinhu', 'feliz', 'Ainda *serve*! ...É só eu não respirar.'], ['bia', 'feliz', 'Calça: *OK*! Agora sim dá para *correr de verdade*. Segura ' + I.label('b') + ' e atropela essas caixas!']], { id: 'f1-calca' }); yield 1; hero.pose = null; hero.lock = false; hero.auto = null; G.checkpoint({ a: 1, p: 2, calca: true, cracha: false }, true);
  }
  // a Farofa se esconde na máquina de lavar... e o Kinhu vai atrás
  function* cenaLavadora() {
    hero.lock = true; hero.auto = {}; const d = (S.dog = { x: 1612, y: CHAO, anim: 'idle', yaw: -62, badge: true }); sfx('bark'); fala(d.x, d.y - 40, 'AU!', '#ffe49a'); yield 24;
    ui.say([['kinhu', 'bravo', 'Farofa! O *crachá*! Aí não tem saída, mocinha.'], ['farofa', 'cracha', 'Au. (tradução: *tem sim*)']], { id: 'f1-lava1' }); yield 1;
    d.anim = 'run'; d.yaw = 62; sfx('jump'); const X = LAVX - 4, Y = CHAO - 58; yield* KA.tween(30, k => { d.x = U.lerp(1612, X, k); d.y = U.lerp(CHAO, Y, k) - Math.sin(k * Math.PI) * 40; d.s = 1 - 0.3 * k; d.rot = k * 5; }, 'lin'); S.dog = null; sfx('splash'); fx.burst(X, Y - 8, { n: 22, cols: ['#ffffff', '#a8d0ff', '#e0f8ff'], kind: 'dot', spd: 3, up: 1.6, size: 5 }); fx.shake(2, 10); yield 26;
    ui.say([['kinhu', 'grito', 'FAROFA, NÃO! Aí é *ROUPA DELICADA*!'], ['kinhu', 'serio', '...Eu lavo mais do que falo com gente. Vou entrar.']], { id: 'f1-lava2' }); yield 1;
    hero.auto = { right: true, b: true }; yield () => hero.x > 1606; hero.auto = {}; hero.visible = false; sfx('jump'); const x0 = hero.x, a = KA.heroActor('kinhu'); S.voo = { b: a.get('jump', 0, 62), x: x0, y: CHAO, s: 1 }; yield* KA.tween(30, k => { S.voo.x = U.lerp(x0, X, k); S.voo.y = U.lerp(CHAO, Y + 14, k) - Math.sin(k * Math.PI) * 46; S.voo.s = 1 - 0.35 * k; S.voo.rot = k * TAU; }, 'lin'); S.voo = null; sfx('splash'); fx.burst(X, Y - 8, { n: 30, cols: ['#ffffff', '#a8d0ff', '#e0f8ff'], kind: 'dot', spd: 3.6, up: 2, size: 6 }); fx.shake(4, 16); hero.x = X; yield 16; proximo('giro');
  }

  /* ---------- 2. DENTRO DA MÁQUINA DE LAVAR ----------
     O tambor inteiro gira. O centro do mundo é (0, 0); o piso é a
     própria parede redonda (o Kinhu anda, escorrega e é arrastado
     por ela). Esponjas presas ao tambor giram junto, os sabonetes
     giram ao contrário. Três ciclos: LAVAGEM, ENXÁGUE (enche de
     água) e CENTRIFUGAÇÃO (rápido, invertendo o sentido).       */
  const RT = 166, FIOS = 112;                                   // raio útil e raio das esponjas
  const chaoT = x => Math.sqrt(Math.max(0, RT * RT - x * x));
  // quanto o tambor arrasta quem está em pé no fundo dele (menos nas encostas; nunca mais que o passo do Kinhu)
  const arrasto = x => U.clamp(-S.tb.w * chaoT(x) * U.clamp01(1 - (Math.abs(Math.asin(U.clamp(x / RT, -1, 1))) - 0.3) / 0.5) * 0.85, -1.6, 1.6);
  const naRoda = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  TRECHOS.push({
    nome: 'tambor', lugar: ['LAVADORA', 'ciclo: dono delicado'], cam: { look: 0, oy: 122 }, extra: 16, vales: [], tarefas: () => aquece(['kinhu tonto', 'sistema normal', 'bia fala'], ['ciclo0', 'ciclo1', 'ciclo2', 'porta'], ['run 62 1', 'run -62 1']).concat(() => KA.dog.get('run', 0.3, 20, { badge: true, s: 2 })),
    monta(o) {
      const p = (o.cp && o.cp.p) || 0, tb = (S.tb = { rot: 0.6, w: 0, wA: 0, ciclo: p, q: 0, agua: 260, aguaA: 260, travas: [], bolhas: [], patos: [], voz: 0, naBolha: null, sec: 0 });
      map = { dyn: [], gravity: 1, solids(x0, y0, x1, y1) { const out = []; for (const d of this.dyn) if (!d.off && d.x < x1 && d.x + d.w > x0 && d.y < y1 && d.y + d.h > y0) out.push(d); const larg = x1 - x0; if (larg < 9 || larg > 24) { const x = larg > 24 ? hero.x + hero.vx : (x0 + x1) / 2, y = chaoT(x); if (Math.abs(x) < RT) out.push({ x: x - 40, y, w: 80, h: 60, one: true, dx: 0, dy: 7, tambor: true }); } return out; } };
      hero.world = map; cam = new KA.Cam(-W / 2, -RT - 26, W / 2, RT + 26); S.w = W; hero.x = 0; hero.y = p ? chaoT(0) : -40; hero.face = 1;
      for (let i = 0; i < 5; i++) { const a0 = (i / 5) * TAU; const r = movel7(50, t => { const [x, y] = naRoda(tb.rot + tb.w * (t - T) + a0, FIOS); return [x - 25, y - 5]; }); r.a0 = a0; r.tipo = 'esponja'; }
      for (let i = 0; i < 2; i++) { const a0 = i * Math.PI, r = movel7(40, t => { const [x, y] = naRoda(-(tb.rot + tb.w * (t - T)) * 0.8 + a0, 44); return [x - 20, y - 4]; }, { ice: true }); r.tipo = 'sabao'; }
      const roda = (n, r, giro, off) => { for (let i = 0; i < n; i++) { const id = '2:' + r + ':' + i; if (!pegos.has(id)) S.vales.push({ x: 0, y: 0, id, f: i * 6, orb: [r, (i / n) * TAU + off, giro] }); } }; roda(6, 78, 1, 0.1); roda(4, 142, 1, TAU / 10); item('figurinha', 0, 6, { n: 1 });
      ciclo(p); if (!p) roteiro(quedaTambor); else hero.lock = false;
    },
    antes() {
      const tb = S.tb; tb.q++; tb.w += (tb.wA - tb.w) * (tb.fim ? 0.03 : 0.025); tb.rot += tb.w; tb.agua += U.clamp(tb.aguaA - tb.agua, -0.9, 1.7);
      for (const v of S.vales) if (v.orb) { const [x, y] = naRoda(v.orb[1] + tb.rot * v.orb[2], v.orb[0]); v.x = x; v.y = y; }
      const h = hero, molhado = h.y - 12 > tb.agua && !h.dead; if (molhado !== tb.mol && !h.lock) { if (Math.abs(h.vy) > 1.5) { sfx('splash', { vol: 0.7 }); for (let i = 0; i < 9; i++) fx.add({ x: h.x + rng.range(-10, 10), y: tb.agua, vx: rng.range(-1.6, 1.6), vy: rng.range(-3.4, -1), g: 0.16, life: 26, size: 3.4, c: rng.pick(['#ffffff', '#bfeaff', '#6ab8ff']), kind: 'dot' }); } } tb.mol = molhado; map.gravity = 1;
      // carregado por uma bolha: sobe flutuando; o botão de pulo estoura
      if (tb.naBolha) { const b = tb.naBolha; if (b.fim || h.hurtT > 0 || h.dead) tb.naBolha = null; else if (I.pressed('a') && !h.lock) { estoura(b); tb.naBolha = null; h.coyote = 8; h.vy = 0; } else { map.gravity = 0; h.vy = -1.25; h.vx = U.clamp(h.vx, -1.3, 1.3); h.ground = false; h.ride = null; return; } }
      if (molhado) { map.gravity = 0.36; if (h.vy > 1.3) h.vy = 1.3; if (h.vy < -3.6 && !tb.salto) h.vy *= 0.9; h.vx *= 0.955; const flor = h.y - 26 < tb.agua; if (I.pressed('a') && !h.ground && !h.lock) { if (flor) { h.coyote = 8; tb.salto = 20; map.gravity = 1; } else { h.vy = -3.1; h.coyote = 0; sfx('swim'); h.at = 0; fx.add({ x: h.x, y: h.y - 30, vy: -0.6, life: 40, size: 3, c: '#d8f4ff', kind: 'dot' }); } } if (tb.salto > 0) { tb.salto--; map.gravity = 1; } } else tb.salto = 0;
      // encosta íngreme: escorrega de volta para o fundo
      if (h.ground && h.ride && h.ride.tambor) { const a = Math.asin(U.clamp(h.x / RT, -1, 1)), q = Math.abs(a) - 0.52; h.ride.one = false; h.ride.dy = 0; h.ride.belt = arrasto(h.x); if (q > 0) { h.vx -= U.sign(a) * q * 0.95; if (T % 5 === 0) fx.dust(h.x, h.y, 1, '#e8f8ff'); } }
    },
    tick() {
      const tb = S.tb, h = hero; if (h.drop > 0 && h.y > chaoT(h.x) - 4) h.drop = 0;
      // mantém dentro do círculo
      if (!h.dead) { h.x = U.clamp(h.x, -150, 150); const yf = chaoT(h.x); if (h.y > yf + 0.5) { h.y = yf; if (h.vy > 0) h.vy = 0; } const yh = h.y - h.h; if (yh < 0) { const l = Math.sqrt(Math.max(100, (RT - 2) * (RT - 2) - yh * yh)) - 6; if (Math.abs(h.x) > l) h.x = U.sign(h.x) * l; if (yh < -RT + 6) { h.y = -RT + 6 + h.h; if (h.vy < 0) { h.vy = 0; sfx('bump', { vol: 0.5 }); } } } }
      for (const t of tb.travas) { const [x, y] = naRoda(t.a + tb.rot, RT - 15); t.x = x; t.y = y + 16; t.w = 30; t.h = 32; if (t.pisca > 0) t.pisca--; if (t.ok || h.lock) continue; for (const s of h.shots) if (t.pisca <= 0 && s.hits(t)) { s.mark(t, true); acertaTrava(t); break; } }
      // bolhas que sobem
      if (tb.ciclo < 3 && !h.lock && T % (tb.ciclo === 1 ? 84 : 128) === 40 && tb.bolhas.length < 4) tb.bolhas.push({ x: rng.range(-96, 96), y: Math.min(tb.agua + 30, 138), r: 3, R: 20 + rng.int(4), t: 0, f: rng() * 6, pao: tb.ciclo > 0 && G.hp < G.maxHp && !tb.bolhas.some(b => b.pao) && T - (tb.paoT || -999) > 700 ? ((tb.paoT = T), 1) : 0 });
      for (const b of tb.bolhas) { b.t++; b.r = Math.min(b.R, b.r + 0.5); if (tb.naBolha === b) { b.x = h.x; b.y = h.y - 17; b.r = U.approach(b.r, 25, 1); if (b.y < -104 || Math.hypot(b.x, b.y) > 138 && b.y < 0) { estoura(b); tb.naBolha = null; h.vy = -2; } } else { b.y -= 0.72; b.x += Math.sin(b.t * 0.04 + b.f) * 0.5; if (Math.hypot(b.x, b.y) > RT - b.r) { if (b.y < 0) estoura(b); else b.x *= 0.98; } if (!b.fim && !tb.naBolha && !h.dead && !h.lock && b.r > 14 && Math.hypot(b.x - h.x, b.y - h.cy) < b.r + 5 && h.hurtT <= 0) { tb.naBolha = b; b.x = h.x; h.vy = 0; sfx('gulp', { rate: 1.4 }); if (!tb.dica) { tb.dica = 1; dica('A bolha te carrega! ' + I.label('a') + ' *estoura* e pula.', { id: 'f1-bolha' }); } } } }
      tb.bolhas = tb.bolhas.filter(b => !b.fim); if (tb.naBolha && T % 9 === 0) fx.add({ x: h.x + rng.range(-14, 14), y: h.y + 8, vy: -0.4, life: 26, size: 2, c: '#ffffff', kind: 'dot' });
      // patinhos boiando
      for (const p of tb.patos) { p.t++; const r = p.r, sobre = h.ride === r; p.x += Math.sin(p.t * 0.013 + p.f) * 0.55; const L = Math.sqrt(Math.max(400, RT * RT - tb.agua * tb.agua)) - 34; p.x = U.clamp(p.x, -L, L); const y = tb.agua + Math.sin(T * 0.05 + p.f) * 2 + (sobre ? 4 : 0) - 9; r.dx = p.x - 19 - r.x; r.dy = y - r.y; r.x += r.dx; r.y = y; r.off = tb.agua > 120; if (sobre && !p.quac) { p.quac = 1; sfx('spring', { rate: 1.6, vol: 0.5 }); fala(p.x, y - 30, 'QUÉ!', '#ffe070'); } if (!sobre) p.quac = 0; }
      if (tb.passo) tb.passo();
    },
    hud: () => ({ bar: { label: 'TRAVAS', v: S.tb.abertas || 0, max: 6, c: '#48d870' } }),
    pinta: pintaTambor,
    grito() { for (const t of S.tb.travas) if (!t.ok && cam.sees(t.x, t.y, 0)) acertaTrava(t, 9); },
    bot() {
      const k = {}, h = eu(), tb = S.tb; if (h.lock) return k; const pv = h._pv || {}; const alvos = tb.travas.filter(t => !t.ok);
      if (tiroEm(k, alvos, (t, n) => (t.pisca - n < 0 ? naRoda(t.a + tb.rot + tb.w * n, RT - 15) : null), 19)) return k;
      const e = S.ents.find(q => q.vivo && q.perigo && Math.hypot(q.x + q.vx * 14 - h.x, q.y - 10 - h.cy) < 44); if (e && h.ground && !pv.a && !(e.y < h.y - 60)) { k.a = true; k[e.x > h.x ? 'left' : 'right'] = true; return k; } if (!h.ground && h.vy < 0 && tb.agua > 100) k.a = pv.a;
      if (tb.agua < 120) { const lado = alvos.length && Math.cos(alvos[0].a + tb.rot + 0.5) < 0 ? -1 : 1; vaiX(k, lado * 74, 10); if (!tb.naBolha && h.y - 20 > tb.agua && h.vy > 0.3) k.a = !pv.a; return k; }
      vaiX(k, tb.w > 0 ? 24 : -24, 12); return k;
    },
  });
  function estoura(b) { if (b.fim) return; b.fim = true; if (b.pao) { if (Math.hypot(b.x - hero.x, b.y - hero.cy) < 50) { G.heal(1); fala(b.x, b.y - 14, 'NHAC!', '#ffe49a'); sfx('eat'); } else item('pao', b.x, b.y, { t: 14 }); } sfx('tac', { rate: 1.8 }); fx.burst(b.x, b.y, { n: 12, cols: ['#ffffff', '#bfeaff', '#ffd0f0'], kind: 'dot', spd: 2.6, size: 3, g: 0.05 }); fx.ring(b.x, b.y, 30, '#e0f8ff', 12); }
  // começa um ciclo da máquina
  function ciclo(n) {
    const tb = S.tb; tb.ciclo = n; tb.q = 0; tb.abertas = [0, 1, 3][n]; tb.passo = null; const mk = (a, hp) => ({ a, hp, hp0: hp, ok: false, pisca: 30 });
    if (n === 0) { tb.wA = 0.0075; tb.travas = [mk(2.4 - tb.rot, 1)]; if (G.diff) meiaSolta(1.2, 84, 0); }
    if (n === 1) {
      tb.wA = -0.0065; tb.aguaA = 34; tb.travas = [mk(0.4 - tb.rot, 1), mk(0.4 - tb.rot + Math.PI, 1)]; sfx('splash'); liga('flood', { vol: 0.35 });
      for (let i = 0; i < 2; i++) { const p = { x: i ? 62 : -62, t: 0, f: i * 2.6, r: null }; p.r = plat(p.x - 19, 200, 38, { off: true }); tb.patos.push(p); }
      piranha(-1, 150); if (G.diff) piranha(1, 330); dica('Tá enchendo! ' + I.label('a') + ' na água *nada*. As travas só abrem *fora d\'água*!', { id: 'f1-agua' });
    }
    if (n === 2) {
      desliga('flood'); tb.aguaA = 260; const v = G.by(0.0105, 0.0125, 0.0145); tb.wA = v; tb.travas = [0, 1, 2].map(i => mk(i * (TAU / 3) + 0.9 - tb.rot, 1)); for (const p of tb.patos) p.vai = 1; for (const e of S.ents.slice()) derrota(e, 1); meiaSolta(0, 78, 1); if (G.diff) meiaSolta(Math.PI, 78, 2);
      // inverte o sentido: a máquina apita antes. A ida é mais longa que a volta, senão uma trava poderia
      // ficar só balançando lá no alto e nunca passar perto do Kinhu
      tb.vira = 460; tb.ida = true; tb.passo = () => { if (tb.q === tb.vira - 60) { sfx('warning', { vol: 0.7 }); tb.av = 60; } if (tb.av > 0) tb.av--; if (tb.q >= tb.vira) { tb.ida = !tb.ida; tb.vira = tb.q + (tb.ida ? 460 : 290); tb.wA = -tb.wA; sfx('whoosh'); fx.shake(3, 16); } };
      dica('Última etapa: *três travas* de uma vez! Dá para jogar o chinelo *para cima* com ▲.', { id: 'f1-centri' });
    }
    faixa('ciclo' + n);
  }
  function acertaTrava(t, n = 1) {
    const tb = S.tb; if (t.ok || t.pisca > 0 && n < 9) return; if (t.y - 16 > tb.agua) { sfx('tac'); fala(t.x, t.y - 34, 'EMPERRADA!', '#bfeaff'); t.pisca = 20; return; }
    t.hp -= n; t.pisca = 22; fx.hitstop(3); fx.shake(2, 8); if (t.hp > 0) { sfx('metal'); fx.spark(t.x, t.y - 16, { size: 10 }); return; }
    t.ok = true; tb.abertas++; sfx('switch'); sfx('metal', { rate: 0.8 }); fx.burst(t.x, t.y - 16, { n: 18, cols: ['#a0ffb8', '#28d860', '#ffffff'], spd: 3.4 }); fx.ring(t.x, t.y - 16, 46, '#90f0a8', 20); G.score(300); fala(t.x, t.y - 40, 300); G.addStress(8); chuva(t.x * 0.8, t.y * 0.8 - 14, 1);
    if (tb.travas.every(q => q.ok)) { const n2 = tb.ciclo + 1; sfx('checkpoint', { vol: 0.6 }); if (n2 < 3) roteiro(function* () { tb.wA = 0; yield 70; ciclo(n2); G.checkpoint({ a: 2, p: n2, calca: true, cracha: false }, true); }); else roteiro(fimTambor); }
  }
  // meia solta: dá voltas ao contrário do tambor
  const meiaSolta = (a, r, cor) => ente({ a, r, cor, raio: 0, w: 24, h: 24, sombra: false, foto: () => A('meiaSolta')[cor], tick(e) { const tb = S.tb, s = tb.w >= 0 ? -1 : 1; e.wv = U.approach(e.wv || 0, s * G.by(0.009, 0.012, 0.015), 0.0004); e.a += e.wv; const [x, y] = naRoda(e.a, e.r + Math.sin(e.t * 0.03) * 26); e.vx = x - e.x; e.x = x; e.y = y + 12; e.perigo = e.t > 50; }, pinta(g, X, Y) { g.sprEx(A('meiaSolta')[cor], X, Y - 12, { rot: this.t * 0.07 * (this.wv > 0 ? 1 : -1), alpha: this.t < 50 ? 0.4 + (this.t & 8 ? 0.3 : 0) : 1 }); } });
  // meia-piranha: nada no fundo, borbulha (aviso) e salta para fora d'água
  const piranha = (lado, espera) => ente({ x: lado * 90, y: 400, w: 28, h: 18, raio: 0, st: 'nada', st0: 0, hp: 1, sombra: false, esp: espera, face: -lado, foto: () => A('piranha')[1],
    tick(e) { const tb = S.tb, q = e.t - e.st0; e.perigo = tb.agua < 100;
      if (e.st === 'nada') { e.vx = e.face * 1.1; e.x += e.vx; const L = Math.sqrt(Math.max(400, RT * RT - (tb.agua + 46) * (tb.agua + 46))) - 26; if (Math.abs(e.x) > L) { e.x = U.sign(e.x) * L; e.face = -U.sign(e.x); } e.y = Math.max(tb.agua + 62, e.y - 2) + Math.sin(e.t * 0.08) * 0.6; if (tb.agua < 60 && q > e.esp) { e.st = 'aviso'; e.st0 = e.t; e.ax = U.clamp(hero.x + (hero.x > e.x ? -46 : 46), -100, 100); } }
      else if (e.st === 'aviso') { e.x += (e.ax - e.x) * 0.08; e.y += (tb.agua + 34 - e.y) * 0.1; e.face = hero.x < e.x ? -1 : 1; if (q % 4 === 0) fx.add({ x: e.x + rng.range(-8, 8), y: tb.agua, vx: rng.range(-0.5, 0.5), vy: -1.4, g: 0.06, life: 18, size: 4, c: '#ffffff', kind: 'dot' }); if (q > AV()) { e.st = 'salta'; e.st0 = e.t; e.vy = -5.4; e.vx = e.face * 1.7; sfx('splash', { vol: 0.8 }); } }
      else { e.vy += 0.17; e.x += e.vx; e.y += e.vy; if (e.vy > 0 && e.y > tb.agua + 40) { e.st = 'nada'; e.st0 = e.t; e.esp = G.by(190, 130, 90); sfx('splash', { vol: 0.5 }); } } },
    pinta(g, X, Y) { g.sprEx(A('piranha')[this.st === 'salta' || (this.t >> 3) & 1 ? 1 : 0], X, Y - 9, { flip: this.face < 0, rot: this.st === 'salta' ? Math.atan2(this.vy, 4) * this.face : Math.sin(this.t * 0.1) * 0.12 }); } });
  /* desenho do tambor: tabela (ângulo, profundidade, luz) + giro */
  function pintaTambor(g) {
    const tb = S.tb, TB = F.TB, m = A('tambor:mapa'), U1 = m.u, V1 = m.v, fb = g.fb, cy = cam.iy + TB.H / 2, rot = Math.round((tb.rot / TAU) * 1024), rapido = Math.abs(tb.w) > 0.03; g.clear('#0a1024');
    if (rapido) { const t = A('tambor:borrao'); for (let y = 0; y < H; y++) { const Y = y + cy; if (Y < 0 || Y >= TB.H) continue; let k = Y * W, i = y * W; for (let x = 0; x < W; x++, k++, i++) { const v = V1[k]; if (v >= 0) fb[i] = t[(v >> 3) + (((U1[k] - rot) & 1023) >> 3)]; } } }
    else { const t = A('tambor:luz'); for (let y = 0; y < H; y++) { const Y = y + cy; if (Y < 0 || Y >= TB.H) continue; let k = Y * W, i = y * W; for (let x = 0; x < W; x++, k++, i++) { const v = V1[k]; if (v >= 0) fb[i] = t[v + ((U1[k] - rot) & 1023)]; } } }
    const ox = -cam.ix, oy = -cam.iy;
    // a Farofa passeia lá no fundo, dentro de uma bolha
    if (!tb.semDog) { const a = T * 0.011, [x, y] = naRoda(a, 40); g.sprEx(KA.dog.at('run', T, Math.cos(a) > 0 ? 62 : -62, { badge: true }), x + ox, y + oy + 12, { s: 0.8, rot: a + 1.5, tint: ['#28436e', 0.34] }); g.disc(x + ox, y + oy, 23, '#bfeaff', { blend: 'add', alpha: 0.1 }); g.ring(x + ox, y + oy, 23, 1.4, '#d8f4ff', 0.6); }
    // travas (atrás de tudo) e hastes
    for (const t of tb.travas) { const a = t.a + tb.rot, [x, y] = naRoda(a, RT - 14); if (!t.ok) { g.disc(x + ox, y + oy, 20 + Math.sin(T * 0.1) * 3, t.y - 16 > tb.agua ? '#4080c0' : '#ff3020', { blend: 'add', alpha: 0.3 }); } g.sprEx(A('trava')[t.ok ? 2 : (T >> 4) & 1], x + ox, y + oy, { rot: a - Math.PI / 2, s: t.pisca > 12 ? 1.15 : 1 }); }
    for (const r of map.dyn) if (r.tipo === 'esponja') { const a = tb.rot + r.a0, [x0, y0] = naRoda(a, RT - 1), [x1, y1] = naRoda(a, FIOS + 2); for (const [d, c] of [[-2, '#0c1830'], [-1, '#6490bc'], [0, '#d8f0ff'], [1, '#6490bc'], [2, '#0c1830']]) { const nx = -Math.sin(a) * d, ny = Math.cos(a) * d; g.line(x0 + nx + ox, y0 + ny + oy, x1 + nx + ox, y1 + ny + oy, c); } }
    for (const r of map.dyn) if (r.tipo) g.spr(A(r.tipo), r.x + r.w / 2 + ox, r.y + (r.tipo === 'sabao' ? 4 : 8) + oy);
    pintaItens(g); for (const p of tb.patos) if (p.r.y < 170) g.sprEx(A('pato'), p.x + ox, p.r.y + 27 + oy, { rot: Math.sin(T * 0.05 + p.f) * 0.07, flip: Math.sin(p.t * 0.013 + p.f) < 0 }); pintaEntes(g);
    for (const b of tb.bolhas) if (b !== tb.naBolha) { if (b.pao) KA.item.draw(g, 'pao', b.x + ox, b.y + oy, T); pintaBolha(g, b.x + ox, b.y + oy, b.r); } pintaHeroi(g); if (tb.naBolha) pintaBolha(g, hero.x + ox, hero.y - 17 + oy, tb.naBolha.r); pintaVoo(g);
    if (tb.agua < 200) pintaAgua(g, tb.agua + oy, tb.w);
    fx.draw(g, cam.ix, cam.iy); if (tb.luz) { g.disc(ox, oy, tb.luz * 1.25, '#fff0b0', { blend: 'add', alpha: 0.35 }); g.disc(ox, oy, tb.luz, '#fffbe8'); }
    g.spr(A('tambor:frente'), ox, oy);
    // seta para a trava mais próxima quando ela está fora da tela
    if (!hero.lock) { const t = tb.travas.filter(q => !q.ok).sort((a, b) => Math.abs(a.y - hero.y) - Math.abs(b.y - hero.y))[0]; if (t) { const y = t.y - 16 - cam.iy; if (y < 34 || y > H - 8) { const b = Math.round(Math.sin(T * 0.15) * 2); g.text(y < 34 ? '▲' : '▼', t.x + ox, y < 34 ? 44 + b : H - 18 - b, '#ff8060', { align: 'center', outline: true, scale: 2 }); } } }
    if (tb.av > 0 && (tb.av >> 3) & 1) g.text('INVERTENDO!', W / 2, H - 24, '#ffe070', { align: 'center', outline: true });
  }
  function pintaBolha(g, x, y, r) { g.disc(x, y, r, '#a8d8ff', { blend: 'add', alpha: 0.13 }); g.ring(x, y, r, 1.6, '#e8faff', 0.75); g.ring(x, y, r - 2, 1.5, '#ff9ae0', 0.2); g.oval(x - r * 0.42, y - r * 0.46, r * 0.24, r * 0.15, '#ffffff', { alpha: 0.85 }); g.px(x + r * 0.5, y + r * 0.45, '#ffffff'); g.px(x + r * 0.42, y + r * 0.56, '#ffffff'); }
  // água na frente de tudo: translúcida, com onda, espuma e refração
  function pintaAgua(g, y0, w) {
    if (y0 > H + 4) return; const fb = g.fb, c = C.of('#1c62d8'), c2 = C.of('#0c2a80'), ys = new Int16Array(W); g.wave(1.4, 0.16, T * 0.09, Math.max(0, y0 + 5), H); for (let x = 0; x < W; x++) ys[x] = Math.round(y0 + (x - W / 2) * w * 9 + Math.sin(x * 0.045 + T * 0.06) * 2.6 + Math.sin(x * 0.11 - T * 0.045) * 1.4);
    for (let y = Math.max(0, Math.floor(y0) - 14); y < H; y++) { const q = U.clamp01((y - y0) / 130), cc = C.mix(c, c2, q), k = 92 + Math.round(q * 70); for (let x = 0, i = y * W; x < W; x++, i++) { const d = y - ys[x]; if (d < 0) continue; if (d < 2) fb[i] = 0xffffffff; else if (d < 4) fb[i] = g.mixPx(fb[i], 0xffffe8b0, 200); else fb[i] = g.mixPx(fb[i], cc, k); } }
    for (let i = 0; i < 15; i++) { const x = U.mod(i * 27 + T * 0.35 + Math.sin(i * 7) * 9, W + 30) - 15, y = ys[U.clamp(Math.round(x), 0, W - 1)], r = 4 + (i * 5) % 6; g.disc(x, y + 1, r, '#c8e8ff'); g.disc(x - 1, y, r - 1.4, '#ffffff'); }
    for (let i = 0; i < 12; i++) { const r = U.hash2(i, 4, 1), y = H - ((T * (0.5 + r * 0.6) + r * 300) % Math.max(20, H - y0)); g.ring(U.hash2(i, 9, 2) * W + Math.sin(T * 0.05 + i) * 4, y, 1.6 + r * 2, 1, '#d8f4ff', 0.6); }
  }
  // chegada: o Kinhu despenca da tela para dentro do tambor
  function* quedaTambor() {
    const tb = S.tb; hero.lock = true; hero.auto = {}; hero.visible = false; hero.x = 0; hero.y = chaoT(0); cam.snap(hero, { oy: 122 }); cam.y = -60; const a = KA.heroActor('kinhu'); S.voo = { b: a.get('fall', 0, 0), x: 0, y: -100, s: 6 }; sfx('whoosh');
    yield* KA.tween(54, k => { S.voo.x = Math.sin(k * 5) * 40 * (1 - k); S.voo.y = U.lerp(-60, chaoT(0), k); S.voo.s = U.lerp(6, 1, Math.sqrt(k)); S.voo.rot = (1 - k) * 9; }, 'inQuad'); S.voo = null; hero.visible = true; hero.sx = 1.5; hero.sy = 0.55; sfx('land'); sfx('splash'); fx.shake(5, 18); fx.burst(0, hero.y, { n: 20, cols: ['#ffffff', '#bfeaff'], kind: 'dot', spd: 3, up: 1.6, size: 4 }); yield 34;
    ui.say([['kinhu', 'tonto', 'Tá... tudo... *girando*? Ah, não. É a máquina mesmo.'], ['sistema', 'normal', 'CICLO INICIADO: *ROUPA DELICADA*. A PORTA SÓ ABRE COM AS *TRAVAS* LIBERADAS.'], ['bia', 'fala', 'Kinhu! Acerta as *travas vermelhas* com o chinelo ' + I.label('b') + ' e a porta abre!']], { id: 'f1-tambor' }); yield 1; hero.lock = false; hero.auto = null; tb.q = 0;
  }
  // saída: centrifugação total, a porta abre e a máquina cospe os dois
  function* fimTambor() {
    const tb = S.tb, a = KA.heroActor('kinhu'); hero.lock = true; hero.auto = {}; tb.fim = true; tb.passo = null; tb.av = 0; for (const e of S.ents.slice()) derrota(e, 1); tb.wA = 0; yield 50; faixa('porta'); yield 60;
    tb.wA = 0.11; liga('motor', { vol: 0.5, rate: 1.2 }); sfx('charge'); hero.visible = false; const f = { a: Math.atan2(hero.cy, hero.x), r: 146 }; S.voo = { b: a.get('hurt', 0, 28), x: 0, y: 0, s: 1 }; const roda = () => { f.a += tb.w; const [x, y] = naRoda(f.a, f.r); S.voo.x = x; S.voo.y = y; S.voo.rot = f.a - Math.PI / 2; cam.x = -W / 2; cam.y += (-H / 2 - cam.y) * 0.08; };
    for (let i = 0; i < 130; i++) { roda(); if (i % 20 === 0) { fx.shake(2 + i / 30, 20); } if (i % 3 === 0) fx.add({ x: S.voo.x, y: S.voo.y, life: 14, size: 5, c: '#bfeaff', kind: 'dot' }); yield 1; }
    desliga('motor'); sfx('door'); tb.semDog = true; for (let i = 0; i < 40; i++) { roda(); tb.luz = E.outBack(i / 40) * 60; yield 1; }
    // a Farofa passa primeiro, crescendo até encher a tela; depois o Kinhu
    sfx('bark'); const o = { s: 0.5, r: 0 }; S.cur = g => { g.sprEx(KA.dog.get('run', 0.3, 20, { badge: true, s: 2 }), W / 2 + Math.sin(o.r) * 20, H / 2 + 20 * o.s, { s: o.s * 0.5, rot: o.r }); }; yield* KA.tween(30, k => { roda(); o.s = 0.5 + k * 13; o.r = k * 4; }, 'inCubic');
    S.cur = null; sfx('scream', { vol: 0.6 }); const x0 = S.voo.x, y0 = S.voo.y; S.voo = null; o.s = 1; o.r = 0; o.x = x0 - cam.ix; o.y = y0 - cam.iy; const x1 = o.x, y1 = o.y; S.cur = g => { g.sprEx(a.get('fall', 0, 0), o.x, o.y + 20 * o.s, { s: o.s, rot: o.r }); g.fade(U.clamp01(o.s / 7 - 0.8), '#ffffff'); }; yield* KA.tween(36, k => { o.s = 1 + k * 13; o.r = k * 7; o.x = U.lerp(x1, W / 2, k); o.y = U.lerp(y1, H / 2, k); }, 'inCubic');
    fx.flash('#ffffff', 20, 1); proximo('branco', { n: 10 });
  }

  /* ---------- inimigos da cozinha ---------- */
  // BOLETO VOADOR: papel dobrado que vem em bando, ondulando. Acertou? "PAGO!"
  // cuco da parede: o pêndulo balança e, de tempos em tempos, o passarinho dá um palpite
  function penduloCuco(g, x, y, d) { const a = Math.sin(T * 0.07) * 0.4, X = x - 2 + Math.sin(a) * 22, Y = y + 4 + Math.cos(a) * 20; g.line(x - 2, y + 2, X, Y, '#c08a30'); g.disc(X, Y, 5, '#5a2c08'); g.disc(X, Y, 4, '#ffcb40'); g.disc(X - 1, Y - 1, 1.4, '#fff2a0'); const c = S.cuco, v = x > 40 && x < W - 40 && y > 30; c.t = v ? c.t + 1 : 0; const q = c.t % 260; d.i = q > 60 && q < 120 && (q >> 4) & 1 ? 1 : 0; if (v && q === 64) { const fr = ['CUCO!', 'ATRASADO!', 'CORRE, CARECA!', 'É SEGUNDA!'][(c.n = (c.n || 0) + 1) % 4]; sfx('whistle', { vol: 0.4 }); fala(x + 14 + cam.ix, y - 58 + cam.iy, fr, '#ffe49a', { life: 60 }); } }
  const boleto = (x, y, f, amp, o) => ente(Object.assign({ x, y, y0: y, f, amp, w: 26, h: 18, raio: 330, avisa: true, foto: () => A('boleto')[1],
    tick(e) { e.vx = -G.by(1.0, 1.3, 1.6); e.x += e.vx; const y1 = e.y0 + Math.sin(e.t * 0.05 + e.f) * e.amp; e.vy = y1 - e.y; e.y = y1; if (e.t % 34 === 0 && cam.sees(e.x, e.y, 0)) sfx('paper', { vol: 0.25 }); if (e.x < cam.x - 60) e.vivo = false; },
    fim(vx) { fx.toss(A('boleto')[1], this.x, this.y, { vx: vx || 1 }); fala(this.x, this.y - 30, 'PAGO!', '#90f0a8'); for (let i = 0; i < 5; i++) fx.add({ x: this.x, y: this.y - 8, vx: rng.range(-2, 2), vy: rng.range(-3, -1), g: 0.08, drag: 0.94, life: 40, size: 3, c: rng.pick(['#ffffff', '#c8d0e8']) }); },
    pinta(g, X, Y) { g.sprEx(A('boleto')[(this.t >> 2) & 3], X, Y - 9, { flip: true, rot: this.vy * 0.12 }); } }, o));
  const bando = (x, y, n, amp = 20) => { for (let i = 0; i < n; i++) boleto(x + Math.abs(i - (n >> 1)) * 42 + (i > n >> 1 ? 16 : 0), y + (i - (n >> 1)) * 19, i * 0.55, amp, i === n >> 1 ? { solta: n > 4 ? 2 : 1 } : null); };
  // PERNILONGO: entra pela janela lá no fundo, vem crescendo até o ponto marcado no chão, depois paira e mergulha
  const pernilongo = (x0, y0, esp, o) => ente(Object.assign({ tipo: 'pern', x: x0, y: y0, wx: x0, wy: y0, esp, w: 24, h: 22, raio: 0, st: 'janela', st0: 0, fantasma: true, perigo: false, sombra: false, k: 0, foto: () => A('pernilongo')[1][0],
    muda(s) { this.st = s; this.st0 = this.t; },
    tick(e) {
      const q = e.t - e.st0; e.face = hero.x < e.x ? -1 : 1;
      if (e.st === 'janela') { e.x = e.wx + Math.sin(e.t * 0.09 + e.esp) * 22; e.y = e.wy + Math.cos(e.t * 0.13 + e.esp) * 9; if (q > e.esp) { e.muda('vem'); e.ox = e.x; e.oy = e.y; e.tx = hero.x; } }
      else if (e.st === 'vem') { const D2 = 34 + AV(); if (q < 34) e.tx = hero.x; else e.marca = true; if (q === 34) { sfx('whine', { vol: 0.5, rate: 1.6 }); } e.k = q / D2; const z = e.k * e.k; e.x = U.lerp(e.ox, e.tx, z); e.y = U.lerp(e.oy, CHAO - 6, z) - Math.sin(e.k * Math.PI) * 26; if (e.k > 0.9) { e.perigo = true; e.fantasma = false; } if (q >= D2) { e.k = 1; e.marca = false; e.muda('sobe'); fx.dust(e.x, CHAO, 3); sfx('zip', { vol: 0.5 }); } }
      else if (e.st === 'sobe') { e.alto = e.alto || 84 + (e.esp % 3) * 14; e.y += (CHAO - e.alto - e.y) * 0.07; e.x += Math.sin(e.t * 0.1) * 0.8; if (q > 40) e.muda('paira'); }
      else if (e.st === 'paira') { const ax = hero.x + Math.sin(e.t * 0.021 + e.esp) * 70; e.vx = U.clamp((ax - e.x) * 0.03, -1.5, 1.5); e.x += e.vx; e.y = CHAO - e.alto + Math.sin(e.t * 0.09) * 6; if (q > G.by(130, 95, 66)) e.muda('mira'); }
      else if (e.st === 'mira') { if (q === 1) { e.tx = hero.x; fala(e.x, e.y - 30, '!', '#ff9070', { big: 2 }); sfx('whine', { vol: 0.5, rate: 1.9 }); } e.marca = true; e.y -= 0.25; e.x += (q & 2 ? 1 : -1) * 0.8; if (q > AV()) { e.muda('bote'); e.ox = e.x; e.oy = e.y; } }
      else if (e.st === 'bote') { const z = q / 36; e.x = U.lerp(e.ox, 2 * e.tx - e.ox, z); e.y = e.oy + Math.pow(Math.sin(Math.min(1, z) * Math.PI), 3) * (CHAO - 8 - e.oy); if (q > 20) e.marca = false; if (q >= 36) e.muda('sobe'); }
      if (S.ar) e.x = U.clamp(e.x, S.ar.x0 + 14, S.ar.x1 - 14);
    },
    pinta(g, X, Y) {
      if (this.marca) { const r = 11 + Math.sin(T * 0.3) * 2, x = this.tx - cam.ix, y = CHAO - cam.iy; g.oval(x, y, r * 1.5, r * 0.45, '#ff3020', { alpha: 0.35 }); g.ring(x, y, r, 1, '#ffb070', 0.0); for (const s of [-1, 1]) { g.rect(x + s * r * 1.5 - 1, y - 2, 3, 4, '#ffe070'); } }
      const f = this.st === 'janela' || this.st === 'vem', b = A('pernilongo')[f ? 0 : 1][this.t & 1], s = f ? 0.24 + 0.76 * this.k * this.k * this.k : 1; if (!f) sombra(g, this.x, CHAO - 2, 10);
      g.sprEx(b, X, Y - 11 * s, { s, flip: !f && this.face < 0, rot: this.st === 'bote' ? this.face * 0.5 : 0, tint: this.st === 'mira' && this.t & 4 ? ['#ff4030', 0.5] : f && this.k < 0.8 ? ['#24405c', 0.4 * (1 - this.k)] : undefined });
    } }, o));
  // o PINGUIM DE GELADEIRA: enfeite. Só enfeite. (segue o Kinhu com a cabeça e não gosta de chinelada)
  const pinguim = (x, y) => ente({ x, y, w: 20, h: 38, hp: 999, raio: 0, perigo: false, pisa: false, sombra: false, susto: 0, n: 0, tick(e) { if (e.susto > 0) e.susto--; const d = hero.x - e.x, i = d < -20 ? 0 : d > 20 ? 2 : 1; if (i !== e.i && e.i !== undefined && Math.abs(d) < 150 && !e.susto) sfx('tac', { vol: 0.3, rate: 0.7 }); e.i = i; },
    aoLevar() { this.susto = 40; this.n++; const id = '3:pinguim'; if (this.n === 5 && !pegos.has(id)) { pegos.add(id); fala(this.x, this.y - 54, 'TÁ BOM, TÁ BOM!', '#ffe49a'); item('vida', this.x, this.y - 40, { cai: true, vy: -4 }); } else fala(this.x, this.y - 54, ['EI!', 'EU SOU ENFEITE!', 'PORCELANA!', 'VOU QUEBRAR!'][Math.min(3, this.n - 1)], '#c0e0ff'); }, gritado() { this.susto = 90; fala(this.x, this.y - 54, 'AAAH!', '#c0e0ff'); },
    pinta(g, X, Y) { g.spr(A('pinguim')[this.susto ? 3 : this.i || 0], X + (this.susto ? ((T >> 1) & 1 ? 1 : -1) : 0), Y); } });

  /* ---------- 3. COZINHA ---------- */
  const FOG = 836, PAN = 1012, GEL = 1136, ARC = [1310, 1694];
  // boca do fogão: faísca azul (aviso) → fogo → descanso. n = daqui a quantos ticks
  const fogoEm = (b, n = 0) => { const a = AV(), per = a + 50 + 56, p = U.mod(T + n + b.f * per, per); return p < 56 ? 0 : p < 56 + a ? 1 : 2; };
  // vapor da panela: 0 parada, 1 chiando, 2 vapor
  const vaporEm = (n = 0) => { const p = U.mod(T + n, 250); return p < 66 ? 0 : p < 116 ? 1 : 2; };
  const GOTA = 150, gotaEm = (n = 0) => U.mod(T + n, GOTA);     // cresce até 88, cai até 104, respinga até 118
  TRECHOS.push({
    nome: 'cozinha', lugar: ['COZINHA', 'cheiro de pão de queijo'], extra: 6, tarefas: () => aquece(['kinhu tonto', 'farofa cracha', 'bia fala', 'kinhu bravo'], [], ['run 62 1', 'sit -40 1', 'idle 62 1']), vales: [...linha(270, 262, 2, 24), [384, 200], [540, 200], [790, 172], [882, 172], [1012, 164], [1012, 124], ...linha(1100, 70, 2, 30), ...linha(1380, 262, 2, 24), ...linha(1470, 214, 3, 30), ...linha(1750, 236, 2, 34)],
    monta(o) {
      const p = (o.cp && o.cp.p) || 0; novoMapa(120, [], -48); hero.x = [214, 1248, 1716][p]; hero.y = CHAO; hero.face = 1; S.arFeita = p >= 2; S.bocas = [0, 1, 2, 3].map(i => ({ x: FOG - 69 + i * 46, f: (i & 1) * 0.5 }));
      for (const x of [330, 1020, 1502]) decor('janela:coz', x, 88, { antes: vistaCoz }); for (const [x, i] of [[560, 0], [760, 1], [1270, 0], [1760, 1]]) decor('armario', x, 150, { i }); decor('galo', 176, 158); decor('galo', 1870, 150, { flip: true });
      decor('potes', 930, 76); decor('potes', 1396, 70); decor('alho', 1030, 8); decor('alho', 1300, 6); decor('quadro:pinguim', 1212, 12); S.cuco = { t: 0 }; decor('cuco', 1112, 66, { extra: penduloCuco });
      movel('lavadora', 96, CHAO, [], { sombra: 70 }); movel('pia', 460, CHAO, [[-130, -62, 260, 62]], { sombra: 132 }); movel('torneira', 452, CHAO - 104);
      movel('coifa', FOG, 110); movel('fogao', FOG, CHAO, [[-99, -66, 198, 66]], { sombra: 102 });
      const pn = movel('panela', PAN, CHAO, [[-30, -74, 60, 0, { panela: true }]], { sombra: 40, extra: pintaValvula }); pn.tick = m => { const v = vaporEm(); m.rot = v === 1 ? (T & 2 ? 0.03 : -0.03) : v === 2 ? (T & 2 ? 0.015 : -0.015) : 0; }; S.pan = pn;
      S.banco = movel('banco', 957, CHAO, [[-14, -26, 28, 0]], { sombra: 15 }); S.banco2 = movel('banco', 1062, CHAO, [[-14, -26, 28, 0]], { sombra: 15 });
      movel('geladeira', GEL, CHAO, [[-55, -196, 110, 196, { ice: true }]], { sombra: 62 }); pinguim(GEL + 18, CHAO - 196);
      item('ponto', 1248, CHAO, { p: 1, ok: p >= 1 }); if (p < 2) caixa(1296, CHAO, 'pao');
      movel('cadeiraCoz', 1404, CHAO, [[-14, -34, 30, 0]], { sombra: 18 }); movel('cadeiraCoz', 1606, CHAO, [[-16, -34, 30, 0]], { sombra: 18, flip: true }); movel('mesaCoz', 1504, CHAO, [[-73, -53, 146, 0]], { sombra: 76 });
      movel('porta', 1868, CHAO, [], { i: 1 });
      if (p < 1) bando(690, 214, 4, 18); if (p < 3) bando(1980, 214, 5, 26); frente('fg:panelas', 640, -34, { fixo: true, balanca: 0.03 }); frente('fg:panelas', 1500, -38, { fixo: true, balanca: 0.03 });
      if (!p) roteiro(chegaCozinha); else if (p === 1) S.dog = { x: 1478, y: CHAO - 53, anim: 'sit', yaw: -40, badge: true };
    },
    antes() {
      if (vaporEm() === 2 && Math.abs(hero.x - PAN) < 21 && hero.y < CHAO - 46 && hero.y > CHAO - 262 && !hero.dead && hero.hurtT <= 0) { hero.vy = Math.max(-5.4, hero.vy - 1.5); if (hero.ground) { hero.vy = -5.4; hero.ground = false; } hero.sobe = 6; }
    },
    tick() {
      if (!S.r1 && hero.x > 640) { S.r1 = true; dica('As bocas do fogão *faíscam azul* antes de acender. Vai no ritmo!', { id: 'f1-fogao' }); }
      if (!S.r2 && hero.x > 948) { S.r2 = true; dica('Panela de pressão! Sobe na tampa e espera *chiar*: o vapor te leva.', { id: 'f1-panela' }); }
      for (const b of S.bocas) { const s = fogoEm(b); if (s !== b.s) { if (cam.sees(b.x, 220, 0)) { if (s === 1) sfx('switch', { vol: 0.35, rate: 1.7 }); if (s === 2) sfx('sizzle', { vol: 0.35 }); } b.s = s; } b.k = U.approach(b.k || 0, s === 2 ? 1 : 0, 0.16); if (s === 2 && b.k > 0.5 && Math.abs(hero.x - b.x) < 14 && hero.y > CHAO - 66 - 32 && hero.y < CHAO - 60) { if (hero.hurt(b.x)) { fala(hero.x, hero.y - 50, 'QUENTE!', '#ff9a60'); fx.smoke(hero.x, hero.y - 6, { n: 5, c: '#c8b8b0', size: 7 }); } } }
      const v = vaporEm(); if (v !== S.vap) { S.vap = v; if (cam.sees(PAN, 200, 20)) { if (v === 1) sfx('whistle', { vol: 0.5, rate: 1.5 }); if (v === 2) sfx('gust', { vol: 0.7 }); } }
      if (v === 2 && T % 2 === 0) fx.add({ x: PAN + rng.range(-9, 9), y: CHAO - 88, vx: rng.range(-0.5, 0.5), vy: -rng.range(4, 6.4), drag: 0.975, life: 30, size: 6 + rng() * 6, c: rng.pick(['#ffffff', '#e8f0f4', '#d0dce4']), kind: 'smoke' }); if (v === 1 && T % 5 === 0) fx.add({ x: PAN + rng.range(-3, 3), y: CHAO - 92, vx: rng.range(-1.4, 1.4), vy: -1.6, drag: 0.95, life: 16, size: 4, c: '#ffffff', kind: 'smoke' });
      const gt = gotaEm(); if (gt === 104 && cam.sees(452, 200, 0)) { sfx('sizzle', { vol: 0.3, rate: 1.4 }); fx.burst(452, CHAO - 64, { n: 8, cols: ['#ffffff', '#ffd0a0', '#bfe8ff'], kind: 'dot', spd: 2, up: 1.4, size: 3 }); fx.smoke(452, CHAO - 66, { n: 3, c: '#ffffff', size: 7 }); } if (gt > 90 && gt < 112 && Math.abs(hero.x - 452) < 13 && hero.y > CHAO - 72 && hero.y < CHAO - 50 || gt > 88 && gt < 104 && Math.abs(hero.x - 452) < 10 && Math.abs(hero.cy - (CHAO - 104 + (gt - 88) * 2.6)) < 20) { if (hero.hurt(452)) fala(hero.x, hero.y - 50, 'FERVENDO!', '#ff9a60'); }
      if (!S.arFeita && !S.ar && hero.x > 1392) { S.arFeita = true; cena(cenaPernilongo); }
      if (S.ar && !S.co) { const n = S.ents.filter(e => e.tipo === 'pern').length; if (!n) { if (S.ar.onda < 2) { S.ar.onda++; ondaPern(S.ar.onda); } else { S.ar = null; desliga('fly'); sfx('tada', { vol: 0.6 }); dica('Zero picadas! A Farofa foi para a *sala*. Corre!', { id: 'f1-pernfim' }); G.checkpoint({ a: 3, p: 2, calca: true, cracha: false }, true); chuva(1500, 200, 3); } } }
      if (!S.sai && hero.x > 1850) { S.sai = true; hero.lock = true; hero.auto = {}; proximo('iris'); }
    },
    fundo(g) { pintaParede(g, 'parede:cozinha', -48); pintaDecor(g, S.decor); pintaPiso(g, 'piso:cozinha'); for (const x of [330, 1020, 1502]) manchaSol(g, x - 30); },
    meio(g) {
      // fogo, faíscas e gota fervendo
      for (const b of S.bocas) { const x = b.x - cam.ix, y = CHAO - 68 - cam.iy; if (x < -40 || x > W + 40) continue; if (b.s === 1) { const q = (T >> 1) & 3; for (let i = 0; i < 3; i++) { const a = T * 0.9 + i * 2.1; g.px(x + Math.cos(a) * 9, y - 1 - Math.abs(Math.sin(a * 1.7)) * 8, '#c0e8ff'); g.px(x + Math.cos(a) * 6, y - 2, '#4090ff'); } g.disc(x, y - 1, 10 + q, '#3080ff', { blend: 'add', alpha: 0.35 }); if (q === 0) { g.line(x - 7, y - 2, x - 2, y - 8, '#ffffff'); g.line(x + 7, y - 2, x + 3, y - 9, '#ffffff'); } } if (b.k > 0) chama(g, x, y, 34 * b.k, 13, b.x); }
      const gt = gotaEm(), x = 452 - cam.ix, y0 = CHAO - 101 - cam.iy; if (x > -20 && x < W + 20 && gt < 104) { const r = gt < 88 ? 0.8 + gt / 88 * 3.8 : 4.4, y = gt < 88 ? y0 + r : y0 + 4 + (gt - 88) * 2.4, tr = gt > 40 && gt < 88 ? ((T >> 1) & 1 ? 0.7 : -0.7) : 0; if (gt > 40) g.disc(x, y, r + 3, '#ff7020', { blend: 'add', alpha: 0.3 + 0.15 * Math.sin(T * 0.4) }); g.oval(x + tr, y, r, r * 1.25, gt > 40 ? '#ff9a50' : '#7cc8ff'); g.oval(x + tr - r * 0.3, y - r * 0.4, r * 0.4, r * 0.4, '#ffffff'); }
    },
    frente(g) { for (const x of [330, 1020, 1502]) feixes(g, x, 96, 176, { c: '#ffe0a0', k: 0.1 }); g.lightV([[0, '#1a1040', 0.3], [60, '#1a1040', 0]], 'sub'); },
    bot() {
      const k = {}, h = eu(), at = atraso(); if (h.lock) return k; if (S.ar) return botPern(k);
      if (h.x > 340 && h.x < 452 && h.y < 240 && h.ground) { const n = Math.ceil((470 - h.x) / 2.6); let ruim = false; for (let i = 0; i <= n + 4; i++) { const q = gotaEm(i + at); if (q > 84 && q < 114 && h.x + i * 2.6 > 434) ruim = true; } if (ruim) { vaiX(k, 424, 6); return k; } }
      if (h.x > FOG - 100 && h.x < FOG + 100 && h.y > 200 && h.y < 230) { const b = S.bocas.find(q => q.x > h.x - 17); if (b) { const n = Math.ceil((b.x + 20 - h.x) / 2.2); let ruim = false; for (let i = 0; i <= n + 6; i++) if (fogoEm(b, i + at) === 2 && h.x + i * 2.7 > b.x - 20) ruim = true; if (ruim) { vaiX(k, b.x - 24, 4); return k; } } k.right = k.b = true; return k; }
      if (h.x > FOG + 92 && h.x < GEL + 52 && h.y > 100) { if (!h.ground && vaporEm() === 2 && Math.abs(h.x - PAN) < 34) { if (h.y < 86) k.right = true; else vaiX(k, PAN, 4); return k; } if (h.y < 110) { k.right = true; return k; } if (h.ride && h.ride.panela) { vaiX(k, PAN, 5); return k; }
        // sobe pelo banquinho (ou direto da beirada do fogão)
        const bk = h.x < PAN ? S.banco : S.banco2, pv = h._pv || {}, vai = x => { if (Math.abs(x - h.x) > 4) k[x > h.x ? 'right' : 'left'] = true; }; if (at && hero.ride === bk.r[0]) bt.al = 1; if (!h.ground) { k.a = h.vy < 0; vai(bt.al ? PAN : bk.x); return k; }
        if (h.ride === bk.r[0]) { bt.al = 1; k.a = !pv.a; vai(PAN); return k; } if (h.y < CHAO - 30) { bt.al = 1; vai(PAN); if (h.x > 920 && h.x < PAN) k.a = !pv.a; return k; } bt.al = 0; if (vaiX(k, bk.x, 9)) k.a = !pv.a; return k; }
      return robo([{ x0: GEL - 60, x1: GEL + 80, y1: 98, anda: true }]);
    },
  });
  function vistaCoz(g, x, y) { const x0 = Math.round(x - 56); g.clip(x0, y + 14, 112, 86); g.layer(A('vista'), Math.round((cam.ix + W / 2) * 0.12 + 160), y - 6); g.clip(); }
  function pintaValvula(g, x, y) { const v = vaporEm(), q = v ? Math.sin(T * 0.8) * (v === 2 ? 1.2 : 0.7) : 0; g.sprEx(A('valvula'), x, y - 72 - (v ? Math.abs(Math.sin(T * 0.6)) * 3 : 0), { rot: q }); if (v === 1) { g.disc(x, y - 82, 10, '#ff6040', { blend: 'add', alpha: 0.25 + 0.2 * Math.sin(T * 0.5) }); g.text('CHIII!', x, y - 112, (T >> 2) & 1 ? '#ffffff' : '#ffd070', { align: 'center', outline: true }); } }
  // chama em três camadas (vermelho, laranja, amarelo) com base azul de gás
  function chama(g, x, y, h, w, f) { g.disc(x, y - h * 0.4, h * 0.8, '#ff7020', { blend: 'add', alpha: 0.22 }); [['#d83018', 1, 1], ['#ff8a20', 0.82, 0.78], ['#ffd840', 0.58, 0.55], ['#fffbd0', 0.32, 0.34]].forEach(([c, kh, kw]) => { for (let i = -1; i <= 1; i++) { const a = h * kh * (1 - Math.abs(i) * 0.34) * (0.82 + 0.18 * Math.sin(T * 0.55 + i * 2.3 + f)), X = x + i * w * 0.5 * kw, L = w * 0.46 * kw, s = Math.sin(T * 0.4 + i + f) * 3; g.poly([[X - L, y], [X - L * 0.9, y - a * 0.34], [X + s, y - a], [X + L * 0.9, y - a * 0.34], [X + L, y]], c); } }); for (let i = -2; i <= 2; i++) g.rect(x + i * 5 - 1, y - 3, 3, 3, i & 1 ? '#3a78ff' : '#a0d8ff'); }
  // chegada: a máquina cospe a Farofa e o Kinhu; ela se sacode e foge
  function* chegaCozinha() {
    const a = KA.heroActor('kinhu'), X0 = 92, Y0 = CHAO - 60; hero.lock = true; hero.auto = {}; hero.visible = false; hero.x = 214; const d = (S.dog = { x: X0, y: Y0, anim: 'run', yaw: 62, badge: true, rot: 0 }); sfx('splash');
    yield* KA.tween(30, k => { d.x = U.lerp(X0, 292, k); d.y = U.lerp(Y0, CHAO, k) - Math.sin(k * Math.PI) * 50; d.rot = k * TAU; }, 'lin'); d.rot = 0; d.anim = 'idle'; sfx('land'); fx.dust(d.x, d.y, 5); S.voo = { b: a.get('fall', 0, 62), x: X0, y: Y0, s: 1 }; sfx('spring'); yield* KA.tween(30, k => { S.voo.x = U.lerp(X0, 214, k); S.voo.y = U.lerp(Y0, CHAO, k) - Math.sin(k * Math.PI) * 44; S.voo.rot = k * TAU; }, 'lin'); S.voo = null; hero.visible = true; hero.sx = 1.5; hero.sy = 0.6; sfx('land'); fx.shake(3, 10); fx.burst(214, CHAO, { n: 14, cols: ['#ffffff', '#bfeaff'], kind: 'dot', spd: 2.6, up: 1.4, size: 4 });
    // sacudida: gotas para todo lado
    for (let i = 0; i < 44; i++) { d.yaw = Math.sin(i * 1.1) * 60; if (i % 2 === 0) for (const s of [-1, 1]) fx.add({ x: d.x + s * 12, y: d.y - 22, vx: s * rng.range(1, 3.6), vy: rng.range(-3, 0), g: 0.14, life: 26, size: 3, c: rng.pick(['#ffffff', '#bfeaff', '#7cc8ff']), kind: 'dot' }); if (i % 12 === 0) sfx('splash', { vol: 0.3, rate: 1.6 }); yield 1; }
    ui.say([['kinhu', 'tonto', 'Limpo, cheiroso e... *centrifugado*. Que segunda-feira.'], ['farofa', 'cracha', 'Au! (tradução: *de novo! de novo!*)'], ['bia', 'fala', 'Kinhu, o relógio não para! Cozinha, sala, quintal, garagem: *VAI*!']], { id: 'f1-coz' }); yield 1; d.yaw = 62; d.anim = 'run'; sfx('bark'); hero.lock = false; hero.auto = null; for (let i = 0; i < 70; i++) { d.x += 5; if (i % 8 === 0) fx.dust(d.x, CHAO, 1); if (d.x > 332 && d.x < 600) d.y += (CHAO - 62 - 30 * Math.max(0, Math.sin((d.x - 320) / 30)) - d.y) * 0.4; else d.y += (CHAO - d.y) * 0.3; yield 1; } S.dog = { x: 1478, y: CHAO - 53, anim: 'sit', yaw: -40, badge: true };
  }
  function* cenaPernilongo() {
    const d = S.dog || (S.dog = { x: 1478, y: CHAO - 53, anim: 'sit', yaw: -40, badge: true }); hero.lock = true; hero.auto = {}; arena(ARC[0], ARC[1]); yield 26; ui.say([['kinhu', 'bravo', 'Farofa! *Desce* da mesa! Isso é o meu *pão de queijo*!'], ['farofa', 'cracha', 'Nhac. (tradução: *nhac*)']], { id: 'f1-mesa' }); yield 1; d.yaw = 62; d.anim = 'run'; sfx('bark'); for (let i = 0; i < 44; i++) { d.x += 5.4; d.y = Math.min(CHAO, d.y + (d.x > 1576 ? 3 : -0.6)); yield 1; } S.dog = null;
    liga('fly', { vol: 0.5 }); fala(1500, 150, 'BZZZZZ!', '#e0c8ff', { life: 80 }); S.ar.onda = 1; ondaPern(1); yield 20; dica('*Pernilongos*! Olha a *marca no chão* e taca o chinelo *para cima*: ▲ + ' + I.label('b') + '!', { id: 'f1-pern' }); hero.lock = false; hero.auto = null;
  }
  function ondaPern(n) { const q = n === 1 ? G.by(2, 3, 3) : G.by(2, 3, 5); for (let i = 0; i < q; i++) pernilongo(1502 + (i - (q - 1) / 2) * 30, 138 + (i & 1) * 16, 10 + i * G.by(120, 88, 58)); }
  // robô: foge da marca, procura ângulo para o chinelo
  function botPern(k) {
    const h = eu(), L = S.ents.filter(e => e.tipo === 'pern'), am = L.find(e => e.marca && Math.abs(e.tx - h.x) < 46); if (am) { k[(am.tx > h.x && h.x > S.ar.x0 + 40) || h.x > S.ar.x1 - 40 ? 'left' : 'right'] = true; k.b = h._pv && h._pv.b; if (h.ground && Math.abs(am.x - h.x) < 40 && am.y > h.y - 60 && am.perigo) k.a = true; return k; }
    const V = L.filter(e => !e.fantasma); if (tiroEm(k, V)) return k; const e = V.sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0]; if (e) vaiX(k, e.x + (e.x > h.x ? -10 : 10), 6); else vaiX(k, 1400, 20); return k;
  }

  /* ---------- FAROFA EM FUGA ----------
     Espera em cada ponto fazendo graça; quando o Kinhu chega perto,
     late e dispara para o próximo, saltando os obstáculos.       */
  function fuga(pts, saltos, i = 0) { const p = pts[i]; S.dog = { x: p.x, y: p.y || CHAO, anim: p.anim || 'idle', yaw: -62, badge: true }; S.fuga = { i, pts, saltos, st: 'espera', t: 0 }; }
  function tickFuga() {
    const f = S.fuga, d = S.dog; if (!f || !d) return; f.t++; const p = f.pts[f.i], q = f.pts[f.i + 1];
    if (f.st === 'espera') { d.anim = p.anim || 'idle'; d.yaw = p.yaw !== undefined ? p.yaw : hero.x < d.x ? -62 : 62; d.y = (p.y || CHAO) - (p.pula ? Math.abs(Math.sin(f.t * 0.09)) * p.pula : 0); if (p.pula && Math.sin(f.t * 0.09) * Math.sin((f.t - 1) * 0.09) < 0 && cam.sees(d.x, d.y, 0)) sfx('spring', { vol: 0.35, rate: 1.4 }); if (q && (Math.abs(hero.x - d.x) < (p.raio || 104) || hero.x > d.x)) { f.st = 'susto'; f.t = 0; sfx('bark'); fala(d.x, d.y - 42, p.fala || 'AU!', '#ffe49a'); } }
    else if (f.st === 'susto') { d.anim = 'bark'; d.yaw = -62; if (f.t > 16) { f.st = 'corre'; f.y0 = d.y; f.x0 = d.x; sfx('steal', { vol: 0.4 }); } }
    else { d.anim = 'run'; d.yaw = 62; d.x = Math.min(q.x, d.x + 5.2); let h = 0; for (const [a, b, l] of f.saltos) if (d.x > a && d.x < b) h = Math.max(h, l * Math.sin((Math.PI * (d.x - a)) / (b - a))); f.y0 += ((q.x - d.x < 40 ? q.y || CHAO : CHAO) - f.y0) * 0.14; d.y = f.y0 - h; if (f.t % 7 === 0 && !h) fx.dust(d.x - 10, d.y, 1); if (d.x >= q.x) { f.i++; f.st = 'espera'; f.t = 0; d.y = q.y || CHAO; } }
  }
  /* ---------- bichos do quintal ---------- */
  // GALINHA DO VIZINHO: cisca, encara agachada (aviso) e salta batendo asa. Derrotada, sai voando de ré
  const galinha = (x, y = CHAO, cor = 0, o) => ente(Object.assign({ x, y, w: 20, h: 26, cor, st: 'cisca', st0: 0, raio: 270, solta: 1, face: -1, foto: () => A('galinha')[cor][5],
    muda(s) { this.st = s; this.st0 = this.t; },
    tick(e) {
      const q = e.t - e.st0, d = hero.x - e.x; if (e.st !== 'corre') anda(e, e.st === 'salta' && e.vy > 0 ? 0.13 : 0.3);
      if (e.st === 'cisca') { e.face = q % 120 < 60 ? -1 : 1; e.vx = q % 60 < 20 ? e.face * 0.5 : 0; if (Math.abs(d) < 130) { e.muda('mira'); sfx('pigeon', { vol: 0.5, rate: 0.8 }); fala(e.x, e.y - 40, '!', '#ffe070', { big: 2 }); } }
      else if (e.st === 'mira') { e.vx = 0; e.face = d < 0 ? -1 : 1; if (q > AV()) { e.muda('salta'); e.vy = -4.7; e.vx = e.face * G.by(1.2, 1.5, 1.9); sfx('jump', { vol: 0.5, rate: 1.5 }); } }
      else if (e.st === 'salta') { if (q > 6 && e.ground) { e.muda('anda'); fx.dust(e.x, e.y, 3); } }
      else if (e.st === 'anda') { e.vx = e.face * 0.9; if (q > G.by(80, 60, 40)) e.muda('mira'); }
      else if (e.st === 'corre') { e.x += e.vx; e.y = CHAO; if (e.t % 8 === 0) fx.dust(e.x + 8, CHAO, 1); if (e.x < cam.x - 50) e.vivo = false; }
    },
    fim(vx) { sfx('pigeon', { rate: 1.3 }); fala(this.x, this.y - 40, rng.pick(['CÓÓÓ!', 'CÓ?!', 'COCORI-NÃO!']), '#ffffff'); fx.toss(A('galinha')[cor][5], this.x, this.y - 10, { vx: (vx || 1) * 1.4, vy: -5.4, flip: this.face < 0 }); for (let i = 0; i < 9; i++) fx.add({ x: this.x, y: this.y - 14, vx: rng.range(-2.4, 2.4), vy: rng.range(-3, -0.6), g: 0.05, drag: 0.93, life: 60, size: 3, c: cor ? '#e0b070' : '#ffffff' }); },
    pinta(g, X, Y) { const F2 = A('galinha')[cor], s = this.st, t = this.t, i = s === 'mira' ? 4 : s === 'salta' ? 5 + ((t >> 2) & 1) : s === 'cisca' ? (t % 60 < 20 ? (t >> 2) & 3 : (t >> 3) & 1 ? 7 : 0) : (t >> (s === 'corre' ? 1 : 2)) & 3; g.spr(F2[i], X + (s === 'mira' ? ((t >> 1) & 1 ? 1 : -1) : 0), Y + 1, this.face < 0); } }, o));
  // MANGUEIRA: cobra d'água; o jato empurra para trás (não machuca) e passa por cima de quem abaixa
  const mangueira = x => ente({ tipo: 'mang', x, y: CHAO - 10, bx: x, hp: 3, w: 34, h: 40, raio: 0, perigo: false, pisa: true, sombra: false, solta: 2, k: 0, hx: x, hy: CHAO - 30, foto: () => A('mang').bico[1],
    fase(n = 0) { const a = AV(), p = U.mod(this.t + n, 96 + a + 92); return p < 96 ? 0 : p < 96 + a ? 1 : 2; },
    tick(e) {
      const f = e.fase(); if (f !== e.f0) { e.f0 = f; if (cam.sees(e.x, e.y, 0)) { if (f === 1) sfx('gulp', { rate: 0.7 }); if (f === 2) sfx('splash'); } }
      const ax = f === 2 ? e.bx - 14 : f === 1 ? e.bx + 8 : e.bx - 4 + Math.sin(e.t * 0.05) * 16, ay = f === 2 ? CHAO - 31 : f === 1 ? CHAO - 48 : CHAO - 44 + Math.sin(e.t * 0.08) * 9; e.hx += (ax - e.hx) * 0.2; e.hy += (ay - e.hy) * 0.2; e.k = U.approach(e.k, f === 2 ? 1 : 0, 0.07); e.x = e.hx; e.y = e.hy + 16;
      if (e.k > 0.3) { const x0 = e.hx - 18 - 150 * e.k; if (hero.x < e.hx - 8 && hero.x > x0 && hero.y > CHAO - 36 && hero.y - hero.h < CHAO - 26 && !hero.dead) { hero.vx = Math.max(-3.4, hero.vx - 0.62); if (T % 3 === 0) fx.add({ x: hero.x + 8, y: hero.y - rng.range(16, 34), vx: rng.range(0, 2), vy: rng.range(-2, 0.4), g: 0.12, life: 18, size: 3, c: '#e0f8ff', kind: 'dot' }); if (!S.r5) { S.r5 = true; dica('A mangueira se *soltou*! ' + '▼' + ' *abaixa*, que o jato passa por cima!', { id: 'f1-mang' }); } } if (T % 2 === 0) fx.add({ x: x0 + rng.range(0, 24), y: CHAO - 30 + rng.range(-6, 6), vx: -rng.range(0.5, 2), vy: rng.range(-1.4, 0.4), g: 0.14, life: 22, size: 3, c: rng.pick(['#ffffff', '#bfe8ff', '#7cc8ff']), kind: 'dot' }); }
    },
    fim(vx) { fx.toss(A('mang').bico[1], this.hx, this.hy, { vx: vx || 1 }); sfx('splash'); fala(this.x, this.y - 40, 'TORNEIRA FECHADA!', '#90f0a8'); },
    pinta(g) {
      const X = this.bx - cam.ix, Y = CHAO - cam.iy, hx = this.hx - cam.ix, hy = this.hy - cam.iy, f = this.fase(); g.spr(A('mang').rolo, X + 14, Y + 2); const P2 = []; for (let i = 0; i <= 14; i++) { const t = i / 14, s = Math.sin(t * Math.PI * 1.5 + this.t * 0.08) * 9 * Math.sin(t * Math.PI); P2.push([U.lerp(X + 12, hx + 10, t) + s + Math.sin(t * Math.PI) * 14, U.lerp(Y - 18, hy, t), 3.6 + (f === 1 ? Math.max(0, Math.sin(t * 9 - this.t * 0.4)) * 3 : 0)]); }
      for (const p of P2) g.disc(p[0], p[1], p[2] + 1.3, '#123018'); for (const p of P2) g.disc(p[0], p[1], p[2], '#3c9a3c'); for (const p of P2) g.disc(p[0] - 1, p[1] - 1.4, 1.4, '#9ce47c');
      if (this.k > 0.05) { const L = 150 * this.k; for (let i = 0; i < L; i += 3) { const y = hy + 1 + i * i * 0.0004 + Math.sin(i * 0.2 + T * 0.9) * 1.6, r = 4 + i * 0.022; g.disc(hx - 20 - i, y, r, i % 9 ? '#8cd4ff' : '#e8fbff'); } for (let i = 0; i < L; i += 7) g.disc(hx - 20 - i - ((T * 5) % 7), hy - 1 + Math.sin(i * 0.2 + T * 0.9) * 1.6, 1.8, '#ffffff'); }
      g.sprEx(A('mang').bico[f === 2 || (f === 1 && this.t & 4) ? 1 : 0], hx, hy, { flip: true, rot: f === 1 ? -0.35 : f === 2 ? Math.sin(T * 0.9) * 0.06 : Math.sin(this.t * 0.05) * 0.25 });
    } });

  /* ---------- 4. SALA E QUINTAL (atrás da Farofa) ---------- */
  const DIV = F.DIV, VAR = [936, 1086], CERCA = 1130, MANG = 1404, PIS = 1650, ARV = 1850, CASA = 2300;
  const FUGA = [{ x: 330, y: CHAO - 40, anim: 'happy', pula: 30, fala: 'AU AU!' }, { x: 716, anim: 'sit', raio: 96 }, { x: 1210, anim: 'idle', raio: 70 }, { x: 1520, anim: 'happy' }, { x: 1772, anim: 'sit' }, { x: 2030, anim: 'bark', raio: 120, fala: 'AUUU!' }, { x: 2246, anim: 'sit' }];
  const SALTOS = [[480, 640, 140], [900, 1000, 90], [1060, 1200, 150], [1350, 1450, 60], [1560, 1740, 66]];
  TRECHOS.push({
    nome: 'quintal', lugar: ['SALA', 'sofá com molas demais'], extra: 5, tarefas: () => { const a = KA.heroActor('kinhu'); return [() => a.get('cheer', 0.25, 62), () => a.get('win', 0, 62)].concat(aquece(['kinhu serio', 'farofa cracha', 'kinhu pensa', 'farofa feliz', 'kinhu feliz', 'bia feliz', 'kinhu normal', 'kinhu susto'], ['biscoito', 'cracha'], ['run 62 1', 'bark -62 1', 'sit -62 1', 'happy -62 1', 'idle -62 1', 'bark -62 0', 'happy -62 0', 'idle -62 0'])); }, vales: [[214, 262], ...arco(350, 146, 3, 150, 44), [560, 150], ...linha(812, 262, 2, 24), ...arco(1024, 166, 3, 150, 38), ...linha(1270, 262, 2, 50), ...linha(1616, 224, 3, 34), [1801, 166], [1934, 102], ...linha(2100, 262, 3, 30)],
    monta(o) {
      const p = (o.cp && o.cp.p) || 0; novoMapa(148, [], -48); hero.x = [70, 862, 1756][p]; hero.y = CHAO; hero.face = 1; S.am = 0; S.bor = Array.from({ length: 7 }, (_, i) => ({ x: 900 + i * 210, y: 200 + (i % 3) * 20, f: i * 2, c: ['#ffd040', '#ff8ac0', '#ffffff', '#8cd0ff'][i & 3] }));
      // sala
      decor('janela', 130, 106, { antes: vistaCoz }); decor('quadro:farofa', 330, 122); decor('quadro:peixe', 470, 128); decor('luminaria', 236, CHAO - 12); decor('janela', 640, 106, { antes: vistaCoz });
      movel('porta', 38, CHAO, [], { i: 1 }); const sf = movel('sofa', 330, CHAO, [[-76, -40, 152, 0, { bounce: 9.6, sofa: true }], [-97, -56, 22, 0], [75, -56, 22, 0]], { sombra: 104 }); S.sofa = sf;
      movel('tv', 560, CHAO, [[-66, -38, 132, 38], [-50, -110, 100, 72]], { sombra: 74, extra: pintaTV }); movel('antena', 556, CHAO - 108); movel('planta', 690, CHAO, [], { sombra: 16 });
      // quintal: canteiros e o anão de jardim ao pé do muro
      S.decorQ = [[1010, 'canteiro', 0], [1290, 'anao', 0], [1500, 'canteiro', 1], [2010, 'canteiro', 0], [2222, 'anao', 0], [2470, 'canteiro', 1]].map(([x, b, i]) => ({ b, x, y: 276, i, p: PAR }));
      for (const x of VAR) movel('poste', x, CHAO, [], { sombra: 8 }); S.corda = plat(VAR[0] + 4, CHAO - 66, VAR[1] - VAR[0] - 8, { bounce: 9.3, corda: true }); movel('cerca', CERCA, CHAO, [[-22, -110, 44, 110]], { sombra: 30 });
      if (p < 2) { poeira(200); poeira(462); mangueira(MANG); } movel('piscina', PIS, CHAO, [[-88, -34, 24, 0, { bounce: 8.6, pisc: true }], [64, -34, 24, 0, { bounce: 8.6, pisc: true }]], { sombra: 84 }); S.pato = movel7(38, t => [PIS - 19 + Math.sin(t * 0.017) * 34, CHAO - 34 + Math.sin(t * 0.06) * 2], { pato: true });
      movel('arvore', ARV, CHAO + 2, [], { sombra: 60 }); movel('galho', 1796, CHAO - 98, [[-34, -4, 66, 0]]); S.pneu = movel7(34, t => { const a = Math.sin(t * 0.032) * 0.42; return [ARV + 14 + Math.sin(a) * 150 - 17, -14 + Math.cos(a) * 150]; }, { pneu: true, pivo: [ARV + 14, -36] }); movel('galho', 1938, CHAO - 164, [[-34, -4, 66, 0]], { flip: true }); movel('ninho', 2010, CHAO - 206, [[-16, -8, 32, 0]]); movel('galho', 2012, CHAO - 200, [], { flip: true });
      item('figurinha', 2010, CHAO - 232, { n: 2 }); item('ponto', 862, CHAO, { p: 1, ok: p >= 1 }); item('ponto', 1756, CHAO, { p: 2, ok: p >= 2 });
      if (p < 2) { galinha(980, CHAO, 1); galinha(1500, CHAO, 0); galinha(1556, CHAO, 1); } caixa(1476, CHAO, 'pao'); movel('casinha', CASA, CHAO, [[-40, -52, 80, 0]], { sombra: 50 });
      frente('fg:folhas', 1300, -12, { fixo: true, balanca: 0.03 }); frente('fg:folhas', 1960, -16, { fixo: true, balanca: 0.03 }); frente('fg:planta', 420, CHAO + 124);
      fuga(FUGA, SALTOS, [0, 2, 5][p]); if (!p) dica('A Farofa tá no *sofá*! Molas boas: segura ' + I.label('a') + ' para voar mais alto.', { id: 'f1-sofa', y: H - 46 });
    },
    antes() { const em = hero.x > PIS - 64 && hero.x < PIS + 64 && hero.y > CHAO - 26 && !hero.dead; if (em !== S.noPis) { S.noPis = em; if (Math.abs(hero.vy) > 1) { sfx('splash', { vol: 0.6 }); for (let i = 0; i < 10; i++) fx.add({ x: hero.x + rng.range(-10, 10), y: CHAO - 26, vx: rng.range(-1.8, 1.8), vy: rng.range(-3.6, -1), g: 0.16, life: 26, size: 3, c: rng.pick(['#ffffff', '#bfe8ff', '#6ab8ff']), kind: 'dot' }); } } if (em) { hero.vx *= 0.92; } },
    tick() {
      const c = S.sofa.r[0]; if (hero.jumped && hero.vy < -8 && Math.abs(hero.y - c.y) < 14 && Math.abs(hero.x - S.sofa.x) < 90) { S.sofa.am = 1; fx.burst(hero.x, c.y, { n: 6, cols: ['#9cdccc', '#ffffff'], kind: 'dot', spd: 1.8, up: 1 }); } S.sofa.am = (S.sofa.am || 0) * 0.86; S.sofa.sy = 1 - S.sofa.am * 0.14; if (hero.jumped && hero.vy < -8 && Math.abs(hero.y - S.corda.y) < 14 && hero.x > VAR[0] && hero.x < VAR[1]) { S.am = 1; S.amX = hero.x; } S.am *= 0.93;
      if (!S.fora && hero.x > DIV + 20) { S.fora = true; S.lugar = { t: 0, n: ['QUINTAL', 'propriedade das galinhas'] }; }
      tickFuga(); if (!S.r4 && hero.x > 890 && hero.x < 1000) { S.r4 = true; dica('Cerca alta? Pula no *varal*. Eu não vi nada.', { id: 'f1-varal', y: H - 46 }); }
      if (!S.est && hero.x > 1990) { S.est = true; arena(1830, 2214, 2084); roteiro(estouro); } if (S.ar && S.estFim && !S.ents.some(e => e.st === 'corre')) { S.ar = null; dica('Boa! A Farofa parou na *casinha*. Vai com jeitinho.', { id: 'f1-est2' }); fala(hero.x, hero.y - 52, 'UFA!', '#ffe49a'); } if (!S.trocaB && hero.x > 2196 && S.fuga && S.fuga.i === 6 && S.fuga.st === 'espera' && !S.co) { S.trocaB = true; cena(cenaBiscoito); }
    },
    fundo: g => fundoQuintal(g),
    meio(g) {
      // varal: corda, lençóis ao vento e o balanço
      const y0 = CHAO - 66 - cam.iy, xa = VAR[0] - cam.ix, xb = VAR[1] - cam.ix, cor = x => { const wx = x + cam.ix, q = (wx - VAR[0]) / (VAR[1] - VAR[0]); return y0 + Math.sin(q * Math.PI) * 4 + (S.am > 0.02 ? S.am * Math.sin(T * 0.7) * 9 * Math.max(0, 1 - Math.abs(wx - S.amX) / 60) : 0); };
      if (xb > -10 && xa < W + 10) { for (const [x0, n, c1, c2] of [[VAR[0] + 14, 56, C.of('#f8fbff'), C.of('#b8c8e8')], [VAR[0] + 80, 58, C.of('#ff9ab0'), C.of('#c85878')]]) for (let i = 0; i < n; i++) { const X = Math.round(x0 + i - cam.ix); if (X < 0 || X >= W) continue; const on = Math.sin(i * 0.17 - T * 0.07) + Math.sin(i * 0.31 - T * 0.05) * 0.4, a = Math.round(cor(X)), h = Math.round(45 + on * 2.4), c = C.mix(c1, c2, U.clamp01(0.4 + on * 0.36)); g.rect(X, a, 1, h, i === 0 || i === n - 1 ? '#40304c' : c); g.rect(X, a + h, 1, 1, '#40304c'); if (c1 === C.of('#f8fbff')) { if ((i >> 3) % 2 === 0) g.rect(X, a + 6, 1, h - 12, C.mix(c, C.of('#7cb8f0'), 0.55)); } else for (let j = 6; j < h - 5; j += 11) if (((i + (j % 2) * 6) % 12) < 4) g.rect(X, a + j, 1, 4, '#fff4e0'); } for (let X = Math.max(0, xa); X < Math.min(W, xb); X++) { const y = Math.round(cor(X)); g.px(X, y, '#fff4d8'); g.px(X, y + 1, '#6a4a3a'); } for (const x of [18, 44, 66, 84, 110, 134]) { const X = xa + x; g.rect(X, cor(X) - 3, 3, 8, x & 4 ? '#ffd040' : '#ff7050'); } }
      const r = S.pneu, x = r.x + 17 - cam.ix, y = r.y + 21 - cam.iy, px2 = r.pivo[0] - cam.ix, py = r.pivo[1] - cam.iy; if (x > -60 && x < W + 60) { const n = Math.hypot(x - px2, y - py), ux = (x - px2) / n, uy = (y - py) / n; for (const d of [-1, 0, 1]) g.line(px2 + d, py, x - ux * 16 + d, y - uy * 16, d ? '#5a3a20' : '#e8c890'); g.sprEx(A('pneu'), x, y, { rot: -Math.atan2(ux, uy) }); }
      const p = S.pato; if (cam.sees(p.x, p.y, 40)) g.spr(A('pato'), p.x + 19 - cam.ix, p.y + 27 - cam.iy, Math.cos(T * 0.017) < 0);
    },
    sobre(g) { const x = PIS - cam.ix; if (x > -100 && x < W + 100) g.spr(A('piscinaF'), x, CHAO - cam.iy); },
    frente(g) { const X = px(DIV, PAR); if (X > 0) { feixes(g, 130, 118, 196, { c: '#ffe0a0' }); feixes(g, 640, 118, 196, { c: '#ffe0a0' }); } const d = S.dog; if (d && S.fuga && d.x - cam.ix > W + 14 && (T >> 4) & 1) g.text('FAROFA ►', W - 6, 60, '#ffe070', { align: 'right', outline: true }); },
    bot() {
      const h = eu(), at = atraso(), e = S.ents.find(q => q.tipo === 'mang'); if (e && h.x > 1180 && h.x < MANG - 10 && h.y > CHAO - 40) { const k = {}; if (h.x > 1232 && e.k > 0.05) { k.down = true; return k; } let ok = true; const n = Math.ceil((MANG - h.x) / 2.8); if (h.x < 1240) { for (let i = 0; i < n; i += 4) if (e.fase(i + at) === 2) ok = false; if (!ok) { vaiX(k, 1222, 6); return k; } } }
      const sobe = q => { if (!h.ground && h.vy < 0) q.a = true; };
      // caiu entre o varal e a cerca: volta e pula de novo na corda
      if (h.ground && h.y > CHAO - 4 && h.x > VAR[0] - 4 && h.x < CERCA - 20) bt.volta = true; if (bt.volta) { const k = {}; if (h.ground && vaiX(k, 898, 8)) { bt.volta = false; bt.p = 0; } atira(k); return k; }
      if (h.x > VAR[0] - 6 && h.x < CERCA - 22 && h.y < CHAO - 20) { const k = { b: true, a: !h.ground }; if (S.am > 0.5 && S.amX > 1004) bt.ult = T; if (T - (bt.ult || -99) < 50 || (h.x > 1052 && h.y < CHAO - 84)) k.right = true; else vaiX(k, 1046, 5); return k; }
      return robo([{ x0: 196, x1: 236, y0: CHAO - 4, pula: 22 }, { x0: 236, x1: 492, faz: sobe }, { x0: 896, x1: 934, y0: CHAO - 4, pula: 26 }, { x0: 934, x1: 1160, faz: sobe }, { x0: 1534, x1: 1560, y0: CHAO - 4, pula: 24 }, { x0: 1560, x1: 1740, faz: sobe }]);
    },
  });
  // TV: previsão do tempo da segunda-feira
  function pintaTV(g, x, y) { const X = Math.round(x - 43), Y = Math.round(y - 97 + 0), q = (T >> 7) & 3; if (X > W || X < -70) return; g.clip(X, Y, 62, 46); g.rect(X, Y, 62, 46, q === 3 ? '#401828' : '#1c4a8c'); if (q < 2) { g.disc(X + 14, Y + 15, 8 + Math.sin(T * 0.1), '#ffd040'); g.text('HOJE', X + 28, Y + 4, '#ffffff'); g.text('100%', X + 28, Y + 14, '#ffe070'); g.rect(X, Y + 29, 62, 17, '#c03040'); g.text(q ? 'DE CHANCE' : 'SEGUNDA', X + 31, Y + 33, '#ffffff', { align: 'center' }); } else if (q === 2) { for (let i = 0; i < 6; i++) g.rect(X + 4 + i * 9, Y + 34 - i * 4 - Math.abs(Math.sin(T * 0.05 + i)) * 4, 6, 40, '#50d878'); g.text('CAFÉ', X + 4, Y + 3, '#ffffff'); g.text('+12%', X + 4, Y + 13, '#90f0a8'); } else { g.disc(X + 31, Y + 20, 13, '#ffd8b0'); g.rect(X + 18, Y + 5, 26, 8, '#5a3020'); g.rect(X + 24, Y + 18, 3, 3, '#201018'); g.rect(X + 35, Y + 18, 3, 3, '#201018'); g.rect(X + 27, Y + 26, 8, (T >> 3) & 1 ? 4 : 1, '#a03040'); g.rect(X, Y + 35, 62, 11, '#e8e8f8'); g.text('BOM DIA?', X + 31, Y + 37, '#c03040', { align: 'center', shadow: null }); } for (let i = 0; i < 46; i += 3) g.rect(X, Y + i, 62, 1, '#081020', 0.22); g.rect(X, Y + ((T >> 1) % 60) - 6, 62, 5, '#ffffff', 0.12); g.clip(); g.poly([[X + 4, Y + 3], [X + 18, Y + 3], [X + 8, Y + 24], [X + 4, Y + 24]], '#ffffff', { blend: 'add', alpha: 0.16 }); g.disc(x - 12, y - 74, 46, '#4080ff', { blend: 'add', alpha: 0.07 + 0.02 * Math.sin(T * 0.7) }); }
  // fundo: sala de um lado, quintal do outro, com a parede da casa em perspectiva na divisa
  function fundoQuintal(g) {
    const Xp = Math.round(px(DIV, PAR)), Xl = px(DIV, 1);
    if (Xp < W) { g.clip(Math.max(0, Xp), 0, W - Math.max(0, Xp), H); g.layer(A('ceu'), 0, -cam.iy * 0.2 - 30); g.disc(px(1500, 0.05) + 60, 52 - cam.iy * 0.2, 40, '#fff4c0', { blend: 'add', alpha: 0.3 }); g.disc(px(1500, 0.05) + 60, 52 - cam.iy * 0.2, 17, '#fffbe0'); g.layer(A('nuvens'), Math.round(cam.ix * 0.08 + T * 0.06), 20 - Math.round(cam.iy * 0.25), { line: null }); g.layer(A('casario'), Math.round(cam.ix * 0.3), 66 - Math.round(cam.iy * 0.55), { line: null }); g.layer(A('muro'), Math.round((cam.ix + W / 2) * PAR), 152 - cam.iy, { line: null }); pintaBoiada(g); g.clip(); }
    if (Xp > 0) { g.clip(0, 0, Math.min(W, Xp), H); pintaParede(g, 'parede:sala', -48); pintaDecor(g, S.decor); g.clip(); }
    pintaPiso(g, 'piso:quintal'); if (Xp < W) { g.clip(Math.max(0, Xp), 0, W - Math.max(0, Xp), H); for (const d of S.decorQ) if (d.b === 'anao') d.i = hero.x > d.x ? 1 : 0; pintaDecor(g, S.decorQ); g.clip(); }
    // parede lateral: do fundo até o batente da porta (d = 246)
    const a = chao(DIV, FOCO / PAR), b = chao(DIV, 246); if (a && b && Math.max(a.x, b.x) > -20 && Math.min(a.x, b.x) < W + 20) { const dentro = b.x > a.x; g.poly([[a.x, 0], [b.x, 0], [b.x, b.y], [a.x, a.y]], dentro ? '#5a2c4c' : '#e8c898'); g.poly([[a.x, a.y - 44], [b.x, b.y - 48], [b.x, b.y], [a.x, a.y]], dentro ? '#5a3420' : '#b87848'); if (Math.abs(b.x - a.x) > 6) for (let i = 1; i < 5; i++) { const x = U.lerp(a.x, b.x, i / 5); g.line(x, 0, x, U.lerp(a.y, b.y, i / 5) - 46, dentro ? '#6e3a58' : '#d4b080'); } g.rect(b.x - 4, 0, 9, b.y, '#40304c'); g.rect(b.x - 3, 0, 7, b.y, '#e8eef8'); g.rect(b.x - 3, 0, 2, b.y, '#ffffff'); g.rect(b.x + 2, 0, 2, b.y, '#8f9ab8'); const c = chao(DIV, 176); if (c) { g.poly([[b.x + 4, 0], [c.x + 4, 0], [c.x + 4, c.y - 150], [b.x + 4, b.y - 130]], '#e8eef8'); } }
    for (const m of S.bor) { m.f += 0.05; const x = px(m.x + Math.sin(m.f * 0.6) * 60, 0.9), y = m.y + Math.sin(m.f * 1.7) * 18 - cam.iy, q = Math.abs(Math.sin(T * 0.35 + m.f)) * 3; if (x < Xp + 20 || x > W + 6) continue; g.rect(x - q, y - 2, q, 3, m.c); g.rect(x + 1, y - 2, q, 3, m.c); g.rect(x, y - 2, 1, 4, '#30203c'); }
  }
  // a boiada do fundo: vinte galinhas correndo por cima do muro, em fila, aos pulinhos
  function pintaBoiada(g) {
    const b = S.boiada; if (!b) return; const t = T - b.t, Y = 167 - cam.iy; let viu = false;
    for (let i = 0; i < 20; i++) { const r = U.hash2(i, 3, 9), x = px(b.x, PAR) + 40 + i * 25 + r * 14 - t * (3 + r * 0.25); if (x > -30) viu = true; if (x < -30 || x > W + 30) continue; const q = t * 0.24 + i * 1.7, h = Math.abs(Math.sin(q)) * (4 + r * 7); g.sprEx(A('galinha')[i & 1][h > 6 ? 5 + ((t >> 2) & 1) : (t + i * 2 >> 1) & 3], x, Y - h, { s: 0.7 + r * 0.16, flip: true, tint: ['#c6b4cc', 0.26] }); if ((t + i * 5) % 26 === 0) fx.add({ x: x + cam.ix, y: Y + cam.iy - 12, vx: rng.range(0.4, 1.6), vy: rng.range(-1.6, -0.4), g: 0.03, drag: 0.95, life: 50, size: 2.4, c: i & 1 ? '#e8c890' : '#ffffff' }); }
    if (!viu && t > 60) S.boiada = null;
  }
  // estouro de galinhas: chão tremendo, poeira na borda e três levas
  function* estouro() {
    fx.shake(2, 60); sfx('stomp', { vol: 0.5, rate: 0.6 }); dica('Esse barulho... *GALINHAS*! Pula por cima, ou *em* cima!', { id: 'f1-est', t: 150 }); for (let i = 0; i < 64; i++) { if (i % 5 === 0) fx.dust(cam.x + W - rng.range(0, 12), CHAO, 2); if (i % 16 === 0) { if (i === 48) S.boiada = { t: T, x: cam.x + W }; sfx('pigeon', { vol: 0.5, rate: 0.9 + i / 160 }); fala(cam.x + W - 30, CHAO - 50 - rng.range(0, 20), 'CÓ!', '#ffffff'); } yield 1; }
    for (let l = 0; l < 3; l++) { for (let i = 0; i < G.by(1, 2, 3); i++) galinha(cam.x + W + 30 + i * 30, CHAO, (l + i) & 1, { st: 'corre', vx: -G.by(2.1, 2.6, 3.1), raio: 0, avisa: true, solta: 0 }); yield G.by(84, 70, 60); } S.estFim = true;
  }
  // o crachá em troca de um biscoito de 2021
  function* cenaBiscoito() {
    const d = S.dog; hero.lock = true; hero.auto = { right: true }; for (const e of S.ents.slice()) if (e.x > 2000) derrota(e, 2); let n = 0; yield () => hero.x > 2204 || ++n > 60; hero.auto = {}; hero.face = 1; d.anim = 'sit'; d.yaw = -62; yield 20;
    ui.say([['kinhu', 'serio', 'Fim da linha, mocinha. Passa o *crachá*.'], ['farofa', 'cracha', 'Grrr... (tradução: *e o que eu ganho com isso?*)'], ['kinhu', 'pensa', 'Espera. Agora eu tenho *calça*. E calça tem... *bolso*!']], { id: 'f1-troca1' }); yield 1;
    const o = { x: hero.x + 6, y: hero.y - 16, s: 0.3, r: 0, k: 0 }; S.cur = g => { const x = o.x - cam.ix, y = o.y - cam.iy; if (o.k > 0) { raios(g, x, y, 60 * o.k, 9, T * 0.02, '#ffd860', 0.22); g.disc(x, y, 18 * o.k, '#fff0a0', { blend: 'add', alpha: 0.3 }); } if (o.s > 0) g.sprEx(A('biscoito'), x, y, { s: o.s, rot: o.r }); }; hero.pose = 'cheer'; sfx('tada'); yield* KA.tween(30, k => { o.k = k; o.s = 0.3 + k * 0.9; o.y = hero.y - 16 - k * 44; }, 'outBack'); faixa('biscoito'); yield 76;
    ui.say([['farofa', 'feliz', 'AU! AU! AU! (tradução: *NEGÓCIO FECHADO!*)']], { id: 'f1-troca2' }); yield 1; hero.pose = null; o.k = 0; sfx('throw'); const x0 = o.x, y0 = o.y; d.anim = 'happy'; yield* KA.tween(30, k => { o.x = U.lerp(x0, d.x - 8, k); o.y = U.lerp(y0, d.y - 30, k) - Math.sin(k * Math.PI) * 40; o.r = k * 12; if (k > 0.6) d.y = CHAO - Math.sin((k - 0.6) / 0.4 * Math.PI) * 16; }, 'lin'); o.s = 0; d.y = CHAO; d.badge = false; sfx('eat'); fala(d.x, d.y - 44, 'NHAC!', '#ffe49a'); for (let i = 0; i < 6; i++) fx.add({ x: d.x + rng.range(-14, 14), y: d.y - 30 - rng.range(0, 14), text: '♥', kind: 'text', c: '#ff7090', vy: -0.8, vx: rng.range(-0.4, 0.4), life: 50, wait: i * 7 });
    const cr = { x: d.x - 10, y: d.y - 22, r: 0, s: 1 }; S.cur = g => g.sprEx(A('ico:cracha')[0], cr.x - cam.ix, cr.y - cam.iy, { rot: cr.r, s: cr.s }); yield* KA.tween(44, k => { cr.x = U.lerp(d.x - 10, hero.x, k); cr.y = U.lerp(d.y - 22, hero.y - 52, k) - Math.sin(k * Math.PI) * 50; cr.r = k * TAU * 2; cr.s = 1 + Math.sin(k * Math.PI) * 2; }, 'lin'); S.cracha = true; S.hudN = 70; sfx('key'); sfx('coin'); hero.pose = 'win'; fx.ring(hero.x, hero.y - 50, 60, '#ffe49a', 22); fx.burst(hero.x, hero.y - 50, { n: 20, cols: ['#ffd040', '#ffffff', '#6aa8ff'], spd: 3 }); faixa('cracha'); yield 70; S.cur = null;
    ui.say([['kinhu', 'feliz', 'Boa menina! ...A foto tá um pouco *mastigada*. Melhorou, até.'], ['bia', 'feliz', '*CRACHÁ: OK*! Agora só falta a *chave do carro*.'], ['kinhu', 'normal', 'Essa é moleza. Tá penduradinha na garagem, bem do lado do...']], { id: 'f1-troca3' }); yield 1; hero.pose = null; d.anim = 'idle'; liga('vacuum', { vol: 0.7 }); fx.shake(4, 80); fala(CASA - 74, 170, 'VRUUUUUUM!', '#ff9a70', { life: 90, big: 2 }); d.anim = 'bark'; sfx('whine'); yield 50; ui.say([['kinhu', 'susto', '...do *ASPIRO-3000*.']], { id: 'f1-troca4' }); yield 1; desliga('vacuum'); proximo('iris');
  }

  /* ---------- 5. GARAGEM: ASPIRO-3000 ----------
     Três golpes, sempre avisados:
       corrida  → treme, solta fumaça e gira; bate nos pneus e fica TONTO
       sucção   → abre a boca e puxa tudo; chinelo na boca vale dobrado
       pulo     → vai para o fundo do cenário, mira e volta crescendo   */
  const ARE = [288, 736], BX = [346, 678], PORT = 540;
  const mini = (x, y, vx) => ente({ tipo: 'mini', x, y, vx, vy: -4.2, w: 24, h: 22, raio: 0, st: 'cai', perigo: false, face: vx < 0 ? -1 : 1, foto: () => A('mini')[2],
    tick(e) { anda(e, 0.24); if (e.st === 'cai') { if (e.ground) { e.st = 'liga'; e.q = 0; e.vx = 0; sfx('robot', { vol: 0.4, rate: 1.6 }); } } else if (e.st === 'liga') { e.vx = 0; if (++e.q > AV()) { e.st = 'corre'; e.perigo = true; e.face = hero.x < e.x ? -1 : 1; } } else { if (e.t % 90 === 0) e.face = hero.x < e.x ? -1 : 1; e.vx = U.approach(e.vx, e.face * G.by(1, 1.35, 1.7), 0.08); if (e.x < ARE[0] + 26) { e.x = ARE[0] + 26; e.face = 1; } if (e.x > ARE[1] - 26) { e.x = ARE[1] - 26; e.face = -1; } if (e.t % 5 === 0) fx.add({ x: e.x - e.face * 12, y: e.y - 3, vx: -e.face * 0.6, life: 14, size: 2, c: '#c8c4d8' }); } },
    pinta(g, X, Y) { const b = A('mini')[this.st === 'corre' ? (this.t >> 3) & 1 : 2]; g.spr(b, X + (this.st === 'liga' ? ((T >> 1) & 1 ? 1 : -1) : 0), Y + 1, this.face < 0); } });
  const chefe = x => { const HP = G.by(12, 18, 22); return ente({ tipo: 'chefe', x, y: CHAO, w: 84, h: 44, hp: HP, max: HP, raio: 0, fantasma: true, inteiro: true, sombra: false, st: 'parado', st0: 0, z: 1, s: 1, alt: 0, ang: 0, face: -1, n: 0, ondaX: 0, tr: 0,
    muda(s) { this.st = s; this.st0 = this.t; },
    // leva n de dano; em "corre" a carcaça gira e desvia o chinelo
    leva(n, x) {
      const e = this; if (e.pisca > 0) return; e.hp = Math.max(0, e.hp - n); e.pisca = 20; e.bate = 10; sfx('bosshit'); fx.hitstop(n > 1 ? 6 : 4); fx.shake(n > 1 ? 4 : 2.4, 12); G.addStress(4); fx.burst(x, e.y - 24, { n: 10 + n * 6, cols: ['#ffffff', '#ffd860', '#ff7040'], spd: 3.4 }); fala(e.x, e.y - 74, n > 1 ? 'DANO DUPLO!' : ['TOMA!', 'PLAFT!', 'CHINELADA!'][e.hp % 3], n > 1 ? '#ff9a50' : '#ffe49a', n > 1 ? { big: 2 } : {});
      if (e.hp <= 0) { e.muda('morto'); cena(() => fimChefe(e)); return; } if (!e.turbo && e.hp <= e.max / 2) { e.turbo = true; e.vento(0); e.muda('raiva'); }
    },
    vento(k) { map.wind = k; if (k) liga('vacuum', { vol: 0.7 }); else desliga('vacuum'); },
    escolhe() { const L = this.turbo ? ['avC', 'avF', 'avS', 'avF'] : ['avC', 'avS', 'avF']; this.muda(L[this.n++ % L.length]); this.ric = this.turbo ? 1 : 0; },
    tick(e) {
      if (e.st === 'suga') { e.pl = U.approach(e.pl || 0, e.turbo ? 1 : 0.3, e.turbo ? 0.014 : 0.008); e.pv = 0; if (e.turbo && e.pl > 0.6 && !S.r8) { S.r8 = true; dica('Ele tá engolindo até o *PLACAR*! Taca o chinelo *na boca*!', { id: 'f1-placar' }); } } else if (e.pl || e.pv) { e.pv = (e.pv - e.pl * 0.09) * 0.86; e.pl += e.pv; if (Math.abs(e.pl) + Math.abs(e.pv) < 0.004) e.pl = e.pv = 0; }
      const q = e.t - e.st0, h = hero, V = e.turbo ? 1.22 : 1; if (e.bate > 0) e.bate--; if (e.alvo < 0) e.alvo = 0;
      if (hero.lock && S.co) { if (e.st === 'suga') { e.vento(0); e.muda('parado'); } return; } e.tr = 0;
      if (e.st === 'parado') { e.face = h.x < e.x ? -1 : 1; if (q > (e.turbo ? 26 : 44)) e.escolhe(); }
      else if (e.st === 'raiva') { e.tr = 1; if (q === 1) sfx('siren', { vol: 0.5 }); if (q === 26) fala(e.x, e.y - 72, 'MODO TURBO!', '#ff7050', { big: 2, life: 70 }); if (q % 5 === 0) fx.smoke(e.x + rng.range(-30, 30), e.y - 40, { n: 1, c: '#ff9a70', size: 9 }); if (q === 46) soltaMinis(e, G.by(1, 2, 2)); if (q > 78) e.escolhe(); }
      // corrida
      else if (e.st === 'avC') { if (q === 1) { e.face = h.x < e.x ? -1 : 1; fala(e.x, e.y - 74, '!', '#ffe070', { big: 3 }); sfx('charge'); } e.tr = 1; e.ang += q * 0.004; if (q % 4 === 0) fx.smoke(e.x - e.face * 44, e.y - 8, { n: 1, c: '#d8d4e4', size: 8, vx: -e.face * 1.6 }); if (q > AV() + 8) { e.muda('corre'); sfx('nitro', { vol: 0.6 }); } }
      else if (e.st === 'corre') { e.vx = U.approach(e.vx || 0, e.face * G.by(3.1, 3.7, 4.3) * V, 0.4); e.x += e.vx; e.ang += 0.42 * e.face; if (e.t % 3 === 0) fx.dust(e.x - e.face * 40, CHAO, 1); if (e.t % 9 === 0) sfx('brake', { vol: 0.2, rate: 1.5 }); const lim = e.face < 0 ? BX[0] : BX[1]; if ((e.x - lim) * e.face >= 0) { e.x = lim; fx.shake(6, 20); fx.hitstop(4); sfx('crash'); fx.burst(e.x + e.face * 46, e.y - 24, { n: 18, cols: ['#ffffff', '#ffd860', '#9ca4bc'], spd: 3.6 }); (e.face < 0 ? S.pilha[0] : S.pilha[1]).sq = 1; if (e.ric > 0) { e.ric--; e.face = -e.face; e.vx = 0; } else { e.vx = -e.face * 2; e.muda('tonto'); } } }
      else if (e.st === 'tonto') { e.x += e.vx || 0; e.vx = (e.vx || 0) * 0.9; if (q === 8) sfx('groan', { vol: 0.5 }); if (q > G.by(150, 126, 108)) { e.face = h.x < e.x ? -1 : 1; e.muda('parado'); } }
      // sucção
      else if (e.st === 'avS') { if (q === 1) { sfx('robot'); fala(e.x, e.y - 74, 'VRUUU...', '#ffc0a0'); } e.face = h.x < e.x ? -1 : 1; e.tr = 1; if (q > AV() + 8) { e.muda('suga'); e.vento(G.by(0.1, 0.13, 0.16) * (h.x < e.x ? 1 : -1)); if (!S.r7) { S.r7 = true; dica('Ele tá *aspirando tudo*! Corre para longe e joga o chinelo *na boca*!', { id: 'f1-suga' }); } } }
      else if (e.st === 'suga') { e.tr = 1; e.face = h.x < e.x ? -1 : 1; e.vento(G.by(0.1, 0.13, 0.16) * -e.face * V); map.wind = -e.face * G.by(0.1, 0.13, 0.16) * V; const bx = e.x + e.face * 34, by = e.y - 12; if (T % 2 === 0) { const d = rng.range(60, 210), y = rng.range(-60, 24); fx.add({ x: bx + e.face * d, y: by + y, vx: (-e.face * d) / 26, vy: -y / 26, life: 25, size: rng.range(1, 3), c: rng.pick(['#ffffff', '#e0dcf0', '#ffe0a0', '#c8c4d8']), kind: T % 6 ? 'sq' : 'streak' }); } if (Math.abs(h.x - bx) < 22 && h.y > e.y - 40 && h.hurtT <= 0) { if (h.hurt(e.x)) { h.vx = e.face * 5; h.vy = -5; e.vento(0); e.muda('engasga'); fala(e.x, e.y - 74, 'ECA! HUMANO!', '#ffc0a0'); } } if (q > G.by(150, 180, 200)) { e.vento(0); e.muda('parado'); } }
      else if (e.st === 'engasga') { if (q === 1) { sfx('gulp'); for (let i = 0; i < 9; i++) fx.add({ x: e.x + e.face * 40, y: e.y - 14, vx: e.face * rng.range(0.6, 3.4), vy: rng.range(-3.6, -0.6), g: 0.14, life: 40, size: 4, c: rng.pick(['#8a86a2', '#b8b4ca', '#ffe49a', '#f2685a']) }); } e.tr = q < 40 ? 1 : 0; if (q % 16 === 0 && q < 60) { sfx('tac', { rate: 0.6 }); fx.smoke(e.x + e.face * 44, e.y - 14, { n: 3, c: '#e8e0f0', size: 9, vx: e.face * 1.4 }); } if (q > G.by(110, 90, 66)) e.muda('parado'); }
      // pulo para o fundo
      else if (e.st === 'avF') { e.sq = Math.sin(U.clamp01(q / 34) * Math.PI) * 0.35; if (q === 1) fala(e.x, e.y - 74, '!', '#ffe070', { big: 3 }); if (q > 34) { e.sq = 0; e.x0 = e.x; e.muda('sobeF'); sfx('jump', { rate: 0.6 }); sfx('whoosh'); } }
      else if (e.st === 'sobeF') { const k = U.clamp01(q / 40); e.z = k; e.x = U.lerp(e.x0, U.clamp(e.x0 + (512 - e.x0) * 0.6, 420, 604), k); e.alt = Math.sin(k * Math.PI) * 74 + k * 50; if (q > 40) { e.z = 1; e.muda('miraF'); sfx('robot', { rate: 1.3 }); } }
      else if (e.st === 'miraF') { e.alt = 50 + Math.sin(q * 0.13) * 4; if (q % 6 === 0) fx.add({ x: px(e.x, PAR) + cam.ix + rng.range(-8, 8), y: 272 - e.alt, vy: 1.2, life: 14, size: 2, c: '#ffb070' }); const d = h.x - e.x; e.x += U.clamp(d * 0.05, -2.6, 2.6); if (q === 10) sfx('lockon'); if (q > (e.turbo ? 40 : 62)) { e.tx = U.clamp(h.x, BX[0] - 20, BX[1] + 20); e.muda('vem'); sfx('whoosh', { rate: 0.7 }); } }
      else if (e.st === 'vem') { const n = 30 + AV(), k = q / n; e.k = k; if (q < 26) e.tx = U.clamp(h.x, BX[0] - 20, BX[1] + 20); if (q === 26) sfx('lockon', { rate: 1.3 }); if (q >= n) { e.x = e.tx; e.z = 0; e.alt = 230; e.muda('cai'); } }
      else if (e.st === 'cai') { e.alt -= 21; if (e.alt <= 0) { e.alt = 0; e.muda('preso'); e.sq = 0.4; fx.shake(8, 26); fx.hitstop(5); sfx('bigexplode', { vol: 0.7 }); sfx('stomp'); fx.dust(e.x - 40, CHAO, 7); fx.dust(e.x + 40, CHAO, 7); for (const s of [-1, 1]) S.ondas.push({ x: e.x + s * 40, y: CHAO - 14, vx: s * 2.4, t: 0 }); if (Math.abs(h.x - e.x) < 52 && h.y > CHAO - 44) h.hurt(e.x); if (e.turbo && S.ents.filter(z => z.tipo === 'mini').length < 2) soltaMinis(e, G.by(1, 1, 2)); } }
      else if (e.st === 'preso') { e.sq = (e.sq || 0) * 0.88; e.tr = q & 8 ? 1 : 0; if (q % 14 === 0) fx.smoke(e.x, e.y - 6, { n: 2, c: '#c8c4d8', size: 8 }); if (q > G.by(124, 100, 84)) e.muda('parado'); }
      // chinelo e contato (só no plano do jogo)
      if (e.z > 0 || e.st === 'vem' || e.st === 'cai' || e.st === 'morto' || h.dead) return; const mole = e.st === 'tonto' || e.st === 'preso' || e.st === 'engasga';
      for (const s of h.shots) if (s.hits(e)) { s.mark(e, true); if (!mole && e.st !== 'suga') { sfx('metal'); fx.spark(s.x, s.y, { size: 9 }); fala(s.x, s.y - 16, 'TINC!', '#c0d0f0'); } else if (e.st === 'suga') { e.vento(0); e.muda('engasga'); e.leva(2, s.x); } else e.leva(1, s.x); break; }
      if (e.st === 'morto' || h.lock) return; if (P.touch(h, e, 2)) { if (h.vy > 0.3 && h.y - h.vy <= e.y - e.h + 12) { h.bounce(5.6); sfx('stomp'); e.sq = 0.3; if (mole) e.leva(1, h.x); else fala(e.x, e.y - 74, 'BOING!', '#c0e0ff'); } else if (!mole && e.st !== 'parado') h.hurt(e.x); else if (Math.abs(h.x - e.x) < 46) h.x += U.sign(h.x - e.x || 1) * 1.6; }
    },
    pinta(g) {
      const e = this, st = e.st; if (e.some) return; let X = e.x - cam.ix + (e.tr ? ((T >> 1) & 1 ? 1.5 : -1.5) : 0), s = 1, Y = CHAO - cam.iy + 1; const sq = e.sq || 0, cor = e.pisca > 6 ? ['#ffffff', (e.pisca - 6) / 18] : e.turbo && (T >> 3) & 1 ? ['#ff4020', 0.16] : undefined;
      if (st === 'vem') { const k = E.inQuad(U.clamp01(e.k)), x0 = px(e.x, PAR), x1 = e.tx - cam.ix; mira7(g, e.tx, e.k); s = U.lerp(0.42, 2.9, k); X = U.lerp(x0, x1, k) + Math.sin(e.k * 9) * 6; Y = U.lerp(224 - cam.iy, -30, k) - Math.sin(e.k * Math.PI) * 40 + s * 24; g.sprEx(A('aspiro:grande'), X, Y, { s: s * 0.5, rot: Math.sin(e.k * 7) * 0.18, tint: k < 0.5 ? ['#30304c', 0.4 - k * 0.8] : undefined }); return; }
      if (e.z > 0) { s = U.lerp(1, 0.42, e.z); X = U.lerp(e.x - cam.ix, px(e.x, PAR), e.z); Y = U.lerp(CHAO, 274, e.z) - cam.iy - e.alt; g.oval(X, U.lerp(CHAO, 274, e.z) - cam.iy, 40 * s, 6 * s, '#140c20', { alpha: 0.4 }); g.sprEx(A('aspiro:frente')[st === 'miraF' && T & 8 ? 1 : 0], X, Y, { s, rot: st === 'sobeF' ? e.z * TAU : 0, tint: ['#30304c', 0.4 * e.z] }); if (st === 'miraF') for (const q of [-1, 1]) g.disc(X + q * 8, Y - 13, 5, '#ff3020', { blend: 'add', alpha: 0.5 }); return; }
      if (st === 'cai') { mira7(g, e.x, 1); Y -= e.alt; } g.oval(e.x - cam.ix, CHAO - cam.iy + 1, 46 * (1 - Math.min(0.6, e.alt / 300)), 7, '#140c20', { alpha: 0.42 });
      const b = st === 'corre' || (st === 'avC' && e.ang > 0.6) ? A('aspiro:giro')[U.mod(Math.round((e.ang / TAU) * 8), 8)] : st === 'cai' || st === 'raiva' ? A('aspiro:frente')[st === 'raiva' ? 1 : 0] : st === 'preso' ? A('aspiro:frente')[2] : A('aspiro:lado')[st === 'suga' || st === 'avS' ? 1 : st === 'tonto' || st === 'engasga' || st === 'morto' ? 2 : 0];
      g.sprEx(b, X, Y, { sx: 1 + sq, sy: 1 - sq * 0.8, flip: b === A('aspiro:lado')[0] || b === A('aspiro:lado')[1] || b === A('aspiro:lado')[2] ? e.face < 0 : false, tint: cor });
      if (st === 'tonto' || st === 'preso' || st === 'engasga') for (let i = 0; i < 4; i++) { const a = T * 0.09 + (i / 4) * TAU, sx = X + Math.cos(a) * 30, sy = Y - 62 + Math.sin(a) * 7; g.text('★', sx, sy - 4, Math.sin(a) > 0 ? '#ffe070' : '#c89030', { align: 'center', outline: true }); }
      if (st === 'suga' || st === 'avS') { const bx = X + e.face * 38, by = Y - 12; for (let i = 0; i < 3; i++) { const r = 26 - ((T * 1.3 + i * 9) % 27); g.ring(bx + e.face * r * 0.7, by, r * 0.8 + 3, 1.4, '#e0d8ff', 0.5 * (r / 26)); } }
    } }); };
  function soltaMinis(e, n) { for (let i = 0; i < n; i++) mini(e.x + (i ? 20 : -20), e.y - 40, (i ? 1 : -1) * rng.range(1.2, 2)); sfx('spring', { rate: 1.4 }); }
  // mira no chão: anel que fecha em volta do ponto da queda
  function mira7(g, x, k) { const X = x - cam.ix, Y = CHAO - cam.iy, r = U.lerp(70, 44, U.clamp01(k)); g.oval(X, Y, 46 * U.clamp01(0.3 + k), 8 * U.clamp01(0.3 + k), '#ff2818', { alpha: 0.24 + 0.14 * Math.sin(T * 0.4) }); for (let i = 0; i < 24; i++) { if (((i + (T >> 2)) & 3) === 0) continue; const a = (i / 24) * TAU; g.rect(X + Math.cos(a) * r - 1, Y + Math.sin(a) * r * 0.18 - 1, 3, 2, k > 0.45 ? '#ff5030' : '#ffd060'); } if ((T >> 3) & 1) g.text('▼', X, Y - 58, '#ff6040', { align: 'center', outline: true, scale: 2 }); }
  TRECHOS.push({
    nome: 'garagem', lugar: ['GARAGEM', 'luz queimada desde 2019'], extra: 8, musica: 'chefe', vales: [...linha(120, 262, 3)],
    tarefas: () => { const a = KA.heroActor('kinhu'); return [() => a.get('win', 0, 28), () => a.get('win', 0, 62), () => a.get('cheer', 0.25, 0)].concat(aquece(['kinhu feliz', 'bia pensa', 'kinhu grito', 'sistema normal', 'farofa feliz', 'bia grito'], ['chefe', 'chave'], ['run 62 0', 'run -62 0', 'happy 62 0', 'happy -62 0'])); },
    monta(o) {
      const p = (o.cp && o.cp.p) || 0; novoMapa(46); hero.x = p ? 170 : 62; hero.y = CHAO; hero.face = 1; S.luzG = p ? 0.55 : 0.3; S.port = 0; S.pilha = [{ x: 280, y: -60, vy: 0 }, { x: 744, y: CHAO, vy: 0 }];
      movel('porta', 34, CHAO, [], { i: 1 }); decor('bici', 150, 150); decor('prateleira', 236, 170); decor('carroCapa', 352, 278); decor('painel', 712, 144); for (const x of LUZG) decor('luzFria', x, 52, { p: 0.86, antes: (g, X, Y) => { g.line(X - 40, Y - 6, X - 40, -2, '#1a1a2c'); g.line(X + 40, Y - 6, X + 40, -2, '#1a1a2c'); } });
      bloco(730, CHAO - 82, 60, 82); item('ponto', 170, CHAO, { p: 1, ok: p >= 1 }); caixa(226, CHAO, 'pao'); caixa(254, CHAO, 'v3'); caixa(254, CHAO - 28, 'v1'); frente('fg:pneu', 40, CHAO + 74); frente('fg:pneu', 770, CHAO + 80);
      S.asp = null; S.olhos = 0; S.dbg = () => (S.asp ? ' ' + S.asp.st + ' ' + S.asp.hp : ''); if (KA.audio.playing !== 'tensao') KA.audio.play('tensao');
    },
    tick() {
      if (!S.ini && hero.x > 372) { S.ini = true; cena(entradaChefe); }
      const c = S.pilha[0]; if (c.cai) { c.vy += 0.5; c.y += c.vy; if (c.y > CHAO) { c.y = CHAO; c.vy *= -0.32; fx.dust(c.x, CHAO, 4); if (Math.abs(c.vy) < 1) { c.vy = 0; c.cai = false; } else sfx('box'); } } for (const q of S.pilha) q.sq = (q.sq || 0) * 0.88;
      if (S.ar && !S.co && hero.x < 308) hero.x = 308;
    },
    hud: () => (S.asp && S.asp.vivo && S.asp.pronto ? { boss: { name: 'ASPIRO-3000', hp: S.asp.hp, max: S.asp.max } } : null),
    fundo(g) {
      pintaParede(g, 'parede:garagem'); const X = Math.round(px(PORT, PAR)), Y = 272 - cam.iy, k = S.port || 0;
      if (X > -120 && X < W + 120) { g.rect(X - 112, Y - 139, 224, 139, '#1a1a2c'); g.rect(X - 110, Y - 137, 220, 137, '#aeb0c0'); g.rect(X - 110, Y - 137, 220, 2, '#e8e8f4'); g.clip(X - 106, Y - 132, 212, 132); if (k > 0) g.spr(A('rua'), X, Y); g.spr(A('portao'), X, Math.round(Y - k * 126)); g.clip(); }
      pintaDecor(g, S.decor); pintaPiso(g, 'piso:garagem');
      if (k > 0.02) { const a = [chao(PORT - 146, 300), chao(PORT + 146, 300), chao(PORT + 190, 150), chao(PORT - 230, 150)]; if (a.every(Boolean)) g.poly(a.map(v => [v.x, v.y]), '#ffe8a0', { blend: 'add', alpha: 0.42 * k }); }
      if (S.olhos > 0) { const x = px(PORT, PAR), y = 258 - cam.iy; for (const q of [-1, 1]) { g.disc(x + q * 9, y, 7, '#ff2818', { blend: 'add', alpha: 0.5 * S.olhos }); g.rect(x + q * 9 - 4, y - 2, 8, 3, '#ff6040'); } }
    },
    meio(g) { for (const q of S.pilha) if (q.y > -20) g.sprEx(A('pneus'), q.x - cam.ix, q.y - cam.iy + 1, { sx: 1 + (q.sq || 0) * 0.3, sy: 1 - (q.sq || 0) * 0.2 }); },
    frente(g) {
      const k = S.port || 0; if (k > 0.02) { const X = px(PORT, PAR), Y = 272 - cam.iy, h = 128 * k; g.poly([[X - 104, Y - h], [X + 104, Y - h], [X + 240, H + 20], [X - 240, H + 20]], '#fff0b8', { blend: 'add', alpha: 0.2 * k }); g.disc(X, Y - 60, 150 * k, '#ffe8a8', { blend: 'add', alpha: 0.12 * k }); }
      if (S.luzG < 1) { const L = [{ x: hero.x - cam.ix, y: hero.y - 18 - cam.iy, r: 84, i: 0.9 }]; for (const x of LUZG) { const X = px(x, 0.86); if (X > -120 && X < W + 120) L.push({ x: X, y: 60 - cam.iy + 60, r: 130 * S.luzG, i: 0.9 }); } if (S.olhos) L.push({ x: px(PORT, PAR), y: 250 - cam.iy, r: 60, i: S.olhos, c: '#ff3020' }); if (k > 0) L.push({ x: px(PORT, PAR), y: 200 - cam.iy, r: 230 * k, i: 1 }); penumbra(g, 0.66 * (1 - S.luzG), L); }
      for (const x of LUZG) { const X = px(x, 0.86); if (X > -60 && X < W + 60 && S.luzG > 0.4) g.disc(X, 58 - cam.iy, 40, '#c8e8ff', { blend: 'add', alpha: 0.12 }); }
      const e = S.asp; if (e && e.turbo && e.st !== 'morto') g.lightV([[0, '#ff2810', 0.2 + 0.07 * Math.sin(T * 0.09)], [110, '#ff2810', 0.02], [190, '#ff2810', 0.02], [H, '#ff2810', 0.12]]); if (e && e.st === 'suga') for (let i = 0; i < 7; i++) { const y = 80 + i * 17 + Math.sin(T * 0.2 + i) * 4, x = U.mod(i * 71 - e.face * T * 9, W + 80) - 40; g.rect(x, y, 26, 1, '#ffffff', 0.35); }
    },
    grito() { const e = S.asp; if (e && e.vivo && e.pronto && e.st !== 'morto' && e.z <= 0 && e.st !== 'vem' && e.st !== 'cai') { e.pisca = 0; e.vento(0); if (e.st !== 'raiva') e.muda('tonto'); e.leva(3, e.x); } },
    bot() {
      const k = {}, h = eu(), at = atraso(), e = S.asp; if (h.lock) return k; if (!e || !e.pronto) return robo(); const pv = h._pv || {}, d = e.x + (e.st === 'corre' ? (e.vx || 0) * at : 0) - h.x, ad = Math.abs(d), st = e.st;
      const on = S.ondas.find(o => (o.x + o.vx * at - h.x) * o.vx < 0 && Math.abs(o.x + o.vx * at - h.x) < 34); if (on && h.ground) { k.a = !pv.a; return k; } if (!h.ground && h.vy < 0) k.a = true;
      const mn = S.ents.find(q => q.tipo === 'mini' && Math.abs(q.x - h.x) < 110 && Math.abs(q.y - h.y) < 40); if (mn && st !== 'corre' && st !== 'vem' && st !== 'cai') { if (Math.abs(mn.x - h.x) < 30 && h.ground && mn.perigo) { k.a = !pv.a; k[mn.x > h.x ? 'right' : 'left'] = true; return k; } if ((mn.x - h.x) * h.face < 0) k[mn.x > h.x ? 'right' : 'left'] = true; else if (!h.shots.length) k.b = !pv.b; return k; }
      if (st === 'corre' || st === 'avC') { const lado = d > 0 ? 1 : -1; if (st === 'avC') { if (ad < 90) k[lado > 0 ? (h.x > 340 ? 'left' : 'right') : h.x < 684 ? 'right' : 'left'] = true; return k; } if (e.face === -lado && ad < 92 && h.ground) k.a = !pv.a; if (!h.ground) { k.a = h.vy < 0; k[e.face > 0 ? 'left' : 'right'] = true; } return k; }
      if (st === 'vem' || st === 'cai') { if (bt.vem !== e.st0) { bt.vem = e.st0; if (st === 'vem') bt.lado = h.x > 512 ? -1 : 1; } if (h.x < 336) bt.lado = 1; if (h.x > 688) bt.lado = -1; if (st === 'vem' || Math.abs(e.x - h.x) < 92) { k.b = true; k[bt.lado > 0 ? 'right' : 'left'] = true; } return k; }
      if (e.z > 0) { vaiX(k, 512, 40); return k; }
      const longe = st === 'suga' ? 106 : st === 'tonto' || st === 'preso' || st === 'engasga' ? 78 : 96; if (ad < longe - 12) k[d > 0 ? 'left' : 'right'] = true; else if (ad > longe + 8) k[d > 0 ? 'right' : 'left'] = true; else if (d * h.face < 0) k[d > 0 ? 'right' : 'left'] = true;
      if (d * h.face > 0 && ad < 122 && !h.shots.length && st !== 'raiva') k.b = !pv.b; return k;
    },
  });
  const LUZG = [150, 420, 660];
  // a chave é aspirada diante do Kinhu
  function* entradaChefe() {
    hero.lock = true; hero.auto = { right: true }; yield () => hero.x > 404; hero.auto = {}; arena(ARE[0], ARE[1]); const visto = pegos.has('5:abertura'); pegos.add('5:abertura'); yield visto ? 8 : 24;
    if (!visto) { const cv = { x: 704, y: 172, r: 0, s: 0.8 }; S.cur = g => { const x = px(cv.x, U.lerp(PAR, 1, cv.k || 0)), y = cv.y - cam.iy; if (!cv.k) g.disc(x, y, 12, '#ffe070', { blend: 'add', alpha: 0.3 }); g.sprEx(A('chaveG')[cv.k ? (T >> 1) & 7 : 0], x, y, { s: cv.s, rot: cv.r }); };
    ui.say([['kinhu', 'feliz', 'Olha ela ali: a *chave*! Quietinha, penduradinha...'], ['bia', 'pensa', 'Kinhu... tem alguma coisa *ligada* aí dentro.']], { id: 'f1-g1' }); yield 1; S.olhos = 0.01; sfx('robot'); yield* KA.tween(40, k => { S.olhos = k; }); liga('vacuum', { vol: 0.8 }); fx.shake(3, 60); sfx('wind'); yield 20;
    yield* KA.tween(60, k => { cv.k = k; cv.x = U.lerp(704, PORT, k); cv.y = U.lerp(172, 256, k * k) - Math.sin(k * Math.PI) * 30; cv.r = k * 14; cv.s = U.lerp(0.8, 0.3, k); }, 'inQuad'); S.cur = null; desliga('vacuum'); sfx('gulp'); fala(px(PORT, PAR) + cam.ix, 236, 'GLUP!', '#ffe49a'); yield 30;
    ui.say([['kinhu', 'grito', 'NÃO! Isso não é sujeira! É *PARCELADO EM 48 VEZES*!'], ['sistema', 'normal', 'SUJEIRA DETECTADA: *1 (UM) KINHU*. INICIAR *LIMPEZA PESADA*.']], { id: 'f1-g2' }); yield 1; } S.olhos = 0; const e = (S.asp = chefe(PORT)); e.muda('cena'); e.z = 1; e.face = -1; S.pilha[0].cai = true; KA.audio.play('chefe'); sfx('jump', { rate: 0.6 }); bloco(230, CHAO - 82, 70, 82);
    yield* KA.tween(44, k => { e.z = 1 - k; e.x = U.lerp(PORT, 640, k); e.alt = Math.sin(k * Math.PI) * 110; e.t++; S.luzG = U.lerp(0.55, 1, k); }, 'lin'); e.z = 0; e.alt = 0; e.sq = 0.4; fx.shake(8, 24); sfx('stomp'); sfx('crash'); fx.dust(e.x - 40, CHAO, 7); fx.dust(e.x + 40, CHAO, 7); S.luzG = 1; faixa('chefe'); sfx('roar', { vol: 0.6 }); yield* KA.tween(60, k => { e.sq = 0.4 * (1 - k); }); e.sq = 0; e.pronto = true; e.muda('parado'); hero.lock = false; hero.auto = null; yield 66; dica('A casca é dura! Espera ele *bater nos pneus* e ficar *tonto*!', { id: 'f1-g3' });
  }
  // desmonte: estouros em cadeia, peças voando na direção da tela e a chave girando
  function* fimChefe(e) {
    G.clearing = true; hero.lock = true; hero.auto = {}; S.ondas = []; map.wind = 0; desliga('vacuum'); for (const m of S.ents.slice()) if (m.tipo === 'mini') derrota(m, 1); G.stats.kills++; e.z = 0; e.alt = 0; e.tr = 1; KA.audio.stop && KA.audio.stop(); fx.hitstop(18); fx.flash('#ffffff', 12, 0.8);
    for (let i = 0; i < 110; i++) { e.tr = 1; e.sq = Math.sin(i * 0.5) * 0.05 * (1 + i / 40); if (i % 4 === 0) fx.smoke(e.x + rng.range(-36, 36), e.y - 30, { n: 1, c: i & 4 ? '#5a5674' : '#8a86a2', size: 9 + i / 12, vy: -1.4 }); if (i % (i < 60 ? 9 : 6) === 0) { const x = e.x + rng.range(-44, 44), y = e.y - rng.range(4, 50); sfx('explode', { vol: 0.5, rate: 0.9 + i / 200 }); fx.burst(x, y, { n: 14, cols: ['#ffffff', '#ffe070', '#ff8030', '#e03020'], spd: 3.4 }); fx.ring(x, y, 34, '#ffd0a0', 14); fx.smoke(x, y, { n: 3, c: '#8a86a2', size: 12 }); fx.shake(3, 10); } yield 1; }
    e.some = true; e.vivo = false; fx.flash('#ffffff', 26, 1); fx.shake(10, 44); sfx('bossdie'); sfx('bigexplode'); fx.burst(e.x, e.y - 24, { n: 60, cols: ['#ffffff', '#ffe070', '#ff8030', '#e03020', '#9ca4bc'], spd: 6.4, life: 60 }); for (let i = 0; i < 3; i++) fx.ring(e.x, e.y - 24, 150, '#ffe0a0', 34, { wait: i * 8 }); const P2 = A('pecas'); for (let i = 0; i < 16; i++) fx.toss(P2[i ? 1 + (i % 5) : 0], e.x + rng.range(-30, 30), e.y - 24, { vx: rng.range(-4, 4), vy: rng.range(-8, -4), vr: rng.range(-0.3, 0.3), vs: i % 4 === 1 ? 0.04 : 0.004, life: 120 }); G.score(5000, e.x, e.y - 60); chuva(e.x, e.y - 30, 4);
    // a chave cai girando na mão do Kinhu
    const cv = { x: e.x, y: e.y - 30, s: 1 }; S.cur = g => { const x = cv.x - cam.ix, y = cv.y - cam.iy; raios(g, x, y, 60, 9, T * 0.02, '#ffd860', 0.2); g.disc(x, y, 20, '#fff0a0', { blend: 'add', alpha: 0.3 }); g.sprEx(A('chaveG')[(T >> 2) & 7], x, y, { s: cv.s }); }; yield* KA.tween(60, k => { cv.y = U.lerp(e.y - 30, 176, k); cv.s = 1 + k * 0.8; }, 'outQuad'); yield 30; const x0 = cv.x; hero.face = x0 < hero.x ? -1 : 1; yield* KA.tween(50, k => { cv.x = U.lerp(x0, hero.x, k); cv.y = U.lerp(176, hero.y - 54, k * k) - Math.sin(k * Math.PI) * 16; for (const v of S.vales) { v.x += (hero.x - v.x) * 0.09; v.y += (hero.y - 16 - v.y) * 0.09; } cv.s = U.lerp(1.8, 1, k); }, 'lin');
    S.chave = true; S.hudN = 90; hero.pose = 'win'; sfx('tada'); sfx('key'); fx.ring(hero.x, hero.y - 50, 80, '#ffe49a', 24); KA.audio.play('vitoria'); faixa('chave'); yield 90; S.cur = null;
    // a Farofa pula no colo e o portão abre com a luz do dia
    const lado = hero.x > 512 ? -1 : 1, d = (S.dog = { x: hero.x + lado * 260, y: CHAO, anim: 'run', yaw: -62 * lado, badge: false }); sfx('bark'); hero.face = lado; yield* KA.tween(52, k => { d.x = U.lerp(hero.x + lado * 260, hero.x + lado * 44, k); d.y = CHAO; if (T % 7 === 0) fx.dust(d.x, CHAO, 1); }, 'lin'); hero.pose = 'cheer'; yield* KA.tween(22, k => { d.x = U.lerp(hero.x + lado * 44, hero.x + lado * 11, k); d.y = U.lerp(CHAO, hero.y - 11, k) - Math.sin(k * Math.PI) * 26; }, 'lin'); d.anim = 'happy'; d.fr = true; hero.pose = 'win'; hero.sx = 1.2; hero.sy = 0.85; for (let i = 0; i < 7; i++) fx.add({ x: hero.x + rng.range(-20, 20), y: hero.y - 40 - rng.range(0, 14), text: '♥', kind: 'text', c: '#ff7090', vy: -0.8, vx: rng.range(-0.4, 0.4), life: 50, wait: i * 7 }); yield 40;
    sfx('elevator'); fx.shake(2, 80); yield* KA.tween(100, k => { S.port = k; }, 'inOutQuad'); sfx('tada', { vol: 0.5 }); ui.say([['kinhu', 'feliz', '*CALÇA*, *CRACHÁ*, *CHAVE*. Eu sou praticamente um... *funcionário presencial*!'], ['farofa', 'feliz', 'Au! (tradução: *traz mais biscoito*)'], ['bia', 'grito', 'São *' + G.clock() + '*, Kinhu! Ainda dá! Pega o carro e *VOA*!']], { id: 'f1-fim' }); yield 20; G.phaseClear({ trans: 'white' });
  }

  const TOTAL = () => TRECHOS.reduce((s, t) => s + (t.vales ? t.vales.length : 0) + (t.extra || 0), 0);

  /* =========================================================
     A CENA
     ========================================================= */
  KA.scene('fase1', {
    pausable: true,
    preload() { const a = (G.cp && G.cp.a) || 0; return [...KA.heroTasks('pijama'), ...(a ? KA.heroTasks('kinhu') : []), ...KA.item.preload(), ...KA.art.preload(F.arte.comum), ...KA.art.preload(F.arte[TRECHOS[a].nome]), ...(TRECHOS[a].tarefas ? TRECHOS[a].tarefas() : [])]; },
    init(o) {
      const cp = o.cp || {}; if (!o.retry) pegos.clear(); S = { calca: !!cp.calca, cracha: !!cp.cracha, chave: false, tr: null }; G.stats.coinsTotal = TOTAL();
      hero = new KA.Hero(null, 0, 0, { look: S.calca ? 'kinhu' : 'pijama', runV: S.calca ? 3.0 : 2.3 }); entra(cp.a || 0, { cp }); if (!TRECHOS[S.a].musica && KA.audio.playing !== 'fase1') KA.audio.play('fase1');
    },
    exit() { for (const n in loops) desliga(n); },
    focus() { return [hero.x - cam.ix, hero.y - cam.iy - 20]; },
    update() {
      T++; const t = TRECHOS[S.a]; if (S.tr) { const f = S.tr.fase; tickTroca(); if (f === 'carga') return; }
      if (S.co && S.co.update()) S.co = null;
      if (t.antes) t.antes(); tickMoveis(); hero.update(); tickCaixas(); tickEntes(); tickOndas(); tickItens(); if (t.tick) t.tick(); tickArena();
      if (I.pressed('c') && !hero.lock && !hero.dead) grito(); if (S.lugar && !S.tr && (!ui.busy || S.lugar.fala) && S.lugar.t < 171) S.lugar.t++;
      if (hero.lock || hero.dead || S.tr || ui.busy || I.any || I.down('left') || I.down('right') || I.down('a') || I.down('down')) S.par = 0; else if (++S.par === 840 && !ui.radios.length) { ui.radio('catraca', ['Kinhu, seu status está *AUSENTE*. Caiu a *conexão* ou caiu no *sono*?', 'Ainda parado? Marquei uma *reunião* para falar dessa sua *pausa*.', 'Esse minuto vai sair do seu *cafezinho*. Com juros.'][(S.parN = (S.parN || 0) + 1) % 3], { emo: 'serio' }); S.par = 0; }
      if (!S.dicaG && G.stress >= 100 && !hero.lock && !hero.dead && !S.tr) { S.dicaG = true; dica('Estresse no talo! Aperta ' + I.label('c') + ' e *GRITA*: derruba tudo na tela!', { id: 'f1-grito' }); }
      if (t.camera) t.camera(); else cam.follow(hero, t.cam);
    },
    draw(g) {
      const t = TRECHOS[S.a]; g.clear('#0a0814');
      if (t.pinta) t.pinta(g); else { t.fundo(g); pintaMoveis(g); pintaCaixas(g); if (t.meio) t.meio(g); pintaItens(g); pintaEntes(g); if (S.dog && !S.dog.fr) pintaDog(g, S.dog); pintaHeroi(g); if (S.dog && S.dog.fr) pintaDog(g, S.dog); pintaVoo(g); pintaOndas(g); if (t.sobre) t.sobre(g); fx.draw(g, cam.ix, cam.iy); t.frente(g); pintaFrente(g); pintaAvisos(g); }
      if (S.cur) S.cur(g);
      if (S.tr) pintaTroca(g); hud(g); if (!S.tr) pintaLugar(g);
    },
    bot() { mede(); return anota(S.tr ? {} : TRECHOS[S.a].bot()); },
    hero: () => hero,                                       // só para os testes
    dbg: () => S.a + '(' + Math.round(hero.x) + ',' + Math.round(hero.y) + ')' + (hero.lock ? 'L' : '') + G.hp + (S.dbg ? S.dbg() : ''),   // só para os testes
  });
  function tickMoveis() { tickPlats(); for (const m of S.movs) if (m.tick) m.tick(m); for (const d of S.decor) if (d.bal) d.rot = Math.sin(T * 0.022 + d.x) * d.bal; }
  // sprite avulso de cena (mergulho na máquina, cambalhota...): S.voo = { b, x, y, s, rot }
  function pintaVoo(g) { const v = S.voo; if (v) g.sprEx(typeof v.b === 'function' ? v.b() : v.b, v.x - cam.ix, v.y - cam.iy, { s: v.s === undefined ? 1 : v.s, rot: v.rot || 0, flip: v.flip }); }
  function pintaDog(g, d) { if (!d.fr) sombra(g, d.x, d.y, 14); const b = KA.dog.at(d.anim, T, d.yaw, { badge: d.badge }); if (d.some) g.sprEx(b, d.x - cam.ix, d.y - cam.iy, { s: d.s || 1, tint: ['#1c1028', 0.6] }); else g.sprEx(b, d.x - cam.ix, d.y - cam.iy + 1, { s: d.s || 1, rot: d.rot || 0 }); }
  // GRITO: derrota (ou atordoa) tudo que está na tela
  function grito() { if (!G.scream(hero.x - cam.ix, hero.y - cam.iy - 26)) return; if (TRECHOS[S.a].grito) TRECHOS[S.a].grito(); hero.pose = 'scream'; hero.auto = {}; const h = hero; S.gr = 34; for (const e of S.ents.slice()) if (cam.sees(e.x, e.y, 10) && !e.fantasma) { if (e.gritado) e.gritado(); else { e.pisca = 0; e.hp = 0; derrota(e, e.x < h.x ? -3 : 3); } } }
  // nome do cômodo: entra deslizando pela esquerda, abaixo do HUD
  function pintaLugar(g) {
    const l = S.lugar; if (!l || (ui.busy && !l.fala) || l.t > 170) return; const q = l.t, x = 8 - Math.round((1 - E.outCubic(U.clamp01(q / 18))) * 200) - Math.round(E.inCubic(U.clamp01((q - 146) / 24)) * 240), w = Math.max(KA.font.width(l.n[0]) * 2, KA.font.width(l.n[1])) + 12;
    g.rect(x - 8, 54, w + 6, 30, KA.PAL.out, 0.6); g.rect(x - 8, 54, w + 6, 1, '#ffcb40'); g.rect(x - 8, 83, w + 6, 1, '#ffcb40'); g.text(l.n[0], x, 57, '#ffffff', { scale: 2, outline: true }); g.text(l.n[1], x, 74, '#ffe49a', { outline: true });
  }
  /* estica o HUD para dentro da boca do ASPIRO: separa os pixels que o HUD pintou (comparando com a cópia do
     fundo), devolve o fundo e redesenha cada um puxado para (mx, my); perto da boca puxa mais. k < 0 = ricochete */
  const HUDH = 46, fundoHud = new Uint32Array(W * HUDH);
  function puxaHud(g, mx, my, k) {
    const fb = g.fb, P2 = []; for (let i = 0; i < fundoHud.length; i++) if (fb[i] !== fundoHud[i]) { P2.push(i, fb[i]); fb[i] = fundoHud[i]; }
    for (let n = 0; n < P2.length; n += 2) {
      const i = P2[n], x = i % W, y = (i / W) | 0, d = Math.abs(x - mx) / W, a = k * U.clamp(0.16 + 0.62 * (1 - d) * (1 - d) + (y / HUDH) * 0.12 + Math.sin(T * 0.3 + x * 0.06) * 0.03, 0, 0.8), X = Math.round(x + (mx - x) * a * 0.9), Y = Math.round(y + (my - y) * a * a + Math.sin(T * 0.45 + x * 0.09) * 2.4 * k), l = k > 0.35 ? 2 : 1;
      if (X >= 0 && X < W - 1 && Y >= 0 && Y < H - 1) { fb[Y * W + X] = P2[n + 1]; if (l > 1 && d < 0.6) fb[Y * W + W + X] = P2[n + 1]; }
    }
  }
  function hud(g) {
    if (S.gr > 0 && --S.gr === 0) { hero.pose = null; }
    // fundo escurecido no alto e uma plaquinha atrás dos medidores: o HUD lê bem em qualquer cômodo
    if (!S.tr) { g.lightV([[0, '#4a4060', 0.6], [26, '#4a4060', 0.42], [50, '#4a4060', 0]], 'sub'); g.rect(3, 22, 121, S.a === 2 ? 26 : 12, KA.PAL.out, 0.42); }
    const as = S.asp, pl = as && as.vivo && as.pl && !S.tr ? as.pl : 0; fx.post(g); if (pl) fundoHud.set(g.fb.subarray(0, W * HUDH));
    const t = TRECHOS[S.a]; ui.hud(g, Object.assign({ stress: true }, t.hud ? t.hud() : null));
    // os três itens que faltam: acendem quando o Kinhu pega
    const x = 222, y = 3; g.rect(x - 2, y, 56, 17, KA.PAL.out, 0.55); [['calca', S.calca], ['cracha', S.cracha], ['chave', S.chave]].forEach(([n, on], i) => { const b = A('ico:' + n)[on ? 0 : 1], q = S.hudN > 0 && (S.hudN >> 3) & 1 ? 1 : 0; g.spr(b, x + 7 + i * 18, y + 8 - q); }); if (S.hudN > 0) S.hudN--; if (pl) puxaHud(g, as.x + as.face * 38 - cam.ix, as.y - 12 - cam.iy, pl);
  }
})(typeof window !== 'undefined' ? window : globalThis);
