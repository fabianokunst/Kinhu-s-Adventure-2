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
     MUNDO: mapa de blocos (KA.TileMap) + móveis (retângulos livres)
     --------------------------------------------------------- */
  // cômodo de w blocos com piso em CHAO; buracos = [[x0, x1], ...] em blocos
  function novoMapa(w, buracos = []) {
    const rows = []; for (let y = 0; y < 26; y++) { let s = ''; for (let x = 0; x < w; x++) s += y >= 18 && !buracos.some(b => x >= b[0] && x < b[1]) ? '#' : '.'; rows.push(s); }
    map = new KA.TileMap({ rows, ts: 16, solid: '#' }); S.w = w * 16; S.buracos = buracos; hero.world = map; cam = new KA.Cam(0, 0, S.w, 320); return map;
  }
  const bloco = (x, y, w, h, o) => { const r = Object.assign({ x, y, w, h, dx: 0, dy: 0 }, o); map.dyn.push(r); return r; };
  const plat = (x, y, w, o) => bloco(x, y, w, 8, Object.assign({ one: true }, o));
  // móvel na linha de jogo: desenha e (se tiver) cria os apoios. s = [[dx, dy, w, h|0 (0 = só por cima), extras], ...]
  function movel(nome, x, y, s = [], o = {}) { const m = Object.assign({ b: nome, x, y, i: 0, larg: 0 }, o); m.r = s.map(q => (q[3] ? bloco(x + q[0], y + q[1], q[2], q[3], q[4]) : plat(x + q[0], y + q[1], q[2], q[4]))); S.movs.push(m); return m; }
  const decor = (nome, x, y, o = {}) => { S.decor.push(Object.assign({ b: nome, x, y, i: 0, p: PAR }, o)); };
  const frente = (nome, x, y, o = {}) => { S.fg.push(Object.assign({ b: nome, x, y, p: 1.5 }, o)); };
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
      if (i.tipo === 'pao') { G.heal(1); fx.text(i.x, i.y - 14, 'NHAC!', '#ffe49a'); sfx('eat'); } else if (i.tipo === 'vida') G.life(i.x, i.y); else if (i.tipo === 'figurinha') { G.sticker(i.n); fx.burst(i.x, i.y, { n: 18, cols: ['#ffd040', '#ffffff', '#6aa8ff'], spd: 3 }); fx.ring(i.x, i.y, 40, '#ffe49a', 24); } else if (i.pega) i.pega(i);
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
    if (hero.wall && hero.wallRef && hero.wallRef.caixa && Math.abs(S.vxA || 0) > 2.75) { quebra(hero.wallRef.caixa, S.vxA); hero.vx = S.vxA * 0.94; }
    S.caixas = S.caixas.filter(c => !c.fim); S.vxA = hero.vx;
  }

  /* ---------------------------------------------------------
     INIMIGOS: motor comum
     e = { x, y (pés), w, h, hp, perigo (encostar machuca), pisa (dá para pisar), tick(), pinta(g, x, y) }
     --------------------------------------------------------- */
  const ente = o => { const e = Object.assign({ x: 0, y: CHAO, w: 18, h: 18, vx: 0, vy: 0, t: 0, hp: 1, vivo: true, perigo: true, pisa: true, face: -1, pisca: 0, raio: 250, pontos: 100, combo: 0 }, o); S.ents.push(e); return e; };
  function derrota(e, vx = 0) {
    if (!e.vivo) return; e.vivo = false; G.stats.kills++; G.addStress(10); sfx('kill'); fx.hitstop(3); if (e.fim) e.fim(vx); else { const b = e.foto ? e.foto() : null; if (b) fx.toss(b, e.x, e.y, { vx: vx || rng.range(-1, 1), flip: e.face > 0 }); }
    fx.burst(e.x, e.y - e.h / 2, { n: 8, spd: 2.6 }); const n = Math.min(5, S.combo++), p = [100, 200, 400, 800, 1000, 2000][n]; G.score(p, e.x, e.y - e.h - 6); if (n >= 2) fx.text(e.x, e.y - e.h - 18, ['', '', 'BOA!', 'ÓTIMO!', 'CRAQUE!', 'LENDÁRIO!'][n], '#ffe070'); if (e.solta) chuva(e.x, e.y - 12, e.solta);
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
    fim() { fx.smoke(e2.x, e2.y - 8, { n: 7, c: '#b8b4ca', size: 10 }); fx.burst(e2.x, e2.y - 8, { n: 12, cols: ['#8a86a2', '#b8b4ca', '#e2deee'], kind: 'dot', spd: 2.4, size: 4 }); },
    pinta(g, X, Y) { g.sprEx(A('poeira')[(this.t + 40) % 150 < 6 ? 1 : 0], X, Y + 1, { sx: this.sx, sy: this.sy, flip: this.face < 0 }); } }, o));
  let e2 = null; // inimigo que está sendo derrotado (para os "fim")

  // despertador: dorme, toca, corre atrás e solta ondas de som
  const desperta = (x, y = CHAO, o) => ente(Object.assign({ x, y, w: 22, h: 30, hp: 2, st: 'dorme', st0: 0, raio: 0, perigo: false, solta: 2, foto: () => A('desperta').tonto[0],
    muda(s) { this.st = s; this.st0 = this.t; },
    tick(e) {
      const q = e.t - e.st0; anda(e, 0.4);
      if (e.st === 'dorme') { if (Math.abs(e.x - hero.x) < 128) { e.muda('acorda'); sfx('alarmclock'); fx.text(e.x, e.y - 44, 'TRRRIM!', '#ff9a80'); } }
      else if (e.st === 'acorda') { e.vx = 0; if (q > 44) { e.muda('corre'); e.perigo = true; e.face = hero.x < e.x ? -1 : 1; e.vy = -4.4; } }
      else if (e.st === 'corre') { if (q % 26 === 1) e.face = hero.x < e.x ? -1 : 1; e.vx = U.approach(e.vx, e.face * G.by(1.0, 1.35, 1.7), 0.1); if (e.ground && beira(e)) e.vx = 0; if (e.t % 9 === 0 && e.ground) sfx('tac', { vol: 0.25, rate: 1.6 }); if (q > G.by(150, 120, 96) && e.ground) e.muda('mira'); }
      else if (e.st === 'mira') { e.vx = 0; if (q === 1) fx.text(e.x, e.y - 42, '!', '#ffe070', { big: 2 }); if (q > 32) { e.muda('toca'); sfx('alarmclock'); for (const s of [-1, 1]) S.ondas.push({ x: e.x + s * 14, y: e.y - 14, vx: s * 2.1, t: 0 }); } }
      else if (e.st === 'toca') { if (q > 40) e.muda('corre'); }
      else if (e.st === 'soneca') { e.vx *= 0.8; e.perigo = false; if (q % 30 === 5) fx.text(e.x + 8, e.y - 36, 'z', '#ffffff', { vx: 0.3 }); if (q > 150) { e.muda('acorda'); sfx('alarmclock'); } }
    },
    pisado() { golpe(this, 1, hero.x); }, aoLevar() { if (this.hp > 0) { this.muda('soneca'); fx.text(this.x, this.y - 44, '+5 MINUTINHOS', '#c0e0ff'); } },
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
  function pintaEntes(g) { for (const e of S.ents) { if (!cam.sees(e.x, e.y, 70)) continue; if (e.sombra !== false) sombra(g, e.x, e.y, e.w * 0.6); if (e.pisca > 0 && e.pisca & 2) continue; e.pinta(g, e.x - cam.ix, e.y - cam.iy); } }
  function pintaHeroi(g) { if (hero.visible && !hero.dead) sombra(g, hero.x, hero.y, 11); hero.draw(g, cam); }
  function pintaFrente(g) { for (const d of S.fg) { const b = arte(d.b, d.i || 0), x = px(d.x, d.p); if (x + b.w - b.ox < 0 || x - b.ox > W) continue; const y = d.y - (d.fixo ? 0 : cam.iy); if (d.balanca) g.sprEx(b, x, y, { rot: Math.sin(T * 0.03 + d.x) * d.balanca, flip: d.flip }); else g.spr(b, x, y, d.flip); } }
  // feixes de sol entrando pela persiana: x = centro da janela no plano da parede; y0..y1 altura do vidro
  function feixes(g, x, y0, y1, o = {}) {
    const n = o.n || 4, X = px(x, PAR), k = (o.k || 0.13) * (0.9 + 0.1 * Math.sin(T * 0.013 + x)), c = o.c || '#ffd890', L = o.larg || 50, inc = o.inc || 1.15, yc = CHAO - cam.iy + 12;
    for (let i = 0; i < n; i++) { const a = y0 + ((y1 - y0) * i) / n, b = a + ((y1 - y0) / n) * 0.62, ya = a - cam.iy, yb = b - cam.iy, xa = X - L, xb = X + L; if (X < -260 || X > W + 120) return; g.poly([[xa, ya], [xb, ya], [xb + (yc - ya) * inc, yc], [xa + (yc - yb) * inc, yc], [xa, yb]], c, { blend: 'add', alpha: k }); }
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
    else if (r.fase === 'carga') { const f = r.tar.shift(); if (f) f(); else { entra(r.i, r.o); r.fase = 'entra'; r.t = 0; } }
    else if (r.t >= r.n) S.tr = null;
  }
  function pintaTroca(g) {
    const r = S.tr, v = r.fase === 'sai' ? r.t / r.n : r.fase === 'carga' ? 1 : 1 - r.t / r.n, X = U.clamp(hero.x - cam.ix, 0, W), Y = U.clamp(hero.y - cam.iy - 20, 0, H);
    if (r.tipo === 'iris') g.iris(X, Y, Math.pow(1 - v, 1.5) * 440); else if (r.tipo === 'branco') g.fade(v, '#ffffff'); else if (r.tipo === 'mosaico') { g.mosaic(1 + Math.round(v * 15)); g.fade(U.clamp01(v * 1.6 - 0.6)); }
    else if (r.tipo === 'giro') { if (r.fase === 'sai') { if (!r.foto) r.foto = g.snapshot(); const q = E.inCubic(v); g.clear('#0a1430'); g.rotozoom(r.foto, { cx: X, cy: Y, sx: U.lerp(X, W / 2, q), sy: U.lerp(Y, H / 2, q), ang: q * 7, zoom: Math.max(0.01, 1 - q) }); } else if (r.fase === 'carga') g.clear('#0a1430'); else g.iris(W / 2, H / 2, Math.pow(1 - v, 1.4) * 440, '#0a1430'); }
    else g.fade(v);
  }
  function entra(i, o = {}) {
    for (const n in loops) desliga(n);
    Object.assign(S, { a: i, vales: [], itens: [], caixas: [], ents: [], ondas: [], movs: [], decor: [], fg: [], co: null, cur: null, combo: 0, luz: null }); T = 0; bt = {}; fx.clear(); hero.shots = []; hero.lock = false; hero.auto = null; hero.pose = null; hero.visible = true; hero.vx = hero.vy = 0; hero.climb = false; hero.tint = null; rng = U.rng(100 + i);
    const t = TRECHOS[i]; t.monta(o); if (t.vales) poeVales(t.vales); if (cam) cam.snap(hero, t.cam);
  }
  const roteiro = fn => { S.co = KA.co(fn); return S.co; };

  /* ---------------------------------------------------------
     ROBÔ DE TESTE: anda para a direita, pula o que aparece e
     taca o chinelo; cada trecho completa com marcas próprias
     --------------------------------------------------------- */
  function robo(marcas = [], o = {}) {
    const h = hero, k = { right: true, b: true }; bt.p = Math.max(0, (bt.p || 0) - 1);
    if (h.lock) return {};
    let pula = 0;
    if (h.ground) {
      for (const r of map.solids(h.x + 6, h.y - 34, h.x + 26 + h.vx * 5, h.y - 7)) if (!r.one && !r.off && r.y < h.y - 6 && r.y > h.y - 100) pula = 24;
      for (const e of S.ents) if (e.perigo && !e.fantasma && e.x > h.x && e.x - h.x < 46 + h.vx * 6 && Math.abs(e.y - h.y) < 16) pula = 16;
      for (const w of S.ondas) if (w.vx < 0 && w.x > h.x && w.x - h.x < 44) pula = 16;
    }
    // chinelo em quem está na reta
    const alvo = S.ents.find(e => !e.fantasma && (e.perigo || e.alvo) && (e.x - h.x) * h.face > 0 && Math.abs(e.x - h.x) < 112 && Math.abs(e.y - e.h / 2 - (h.y - 22)) < 20) || S.caixas.find(c => c.x > h.x && c.x - h.x < 60 && Math.abs(c.y - h.y) < 10);
    if (alvo && !h.shots.length) k.b = !(h._pv && h._pv.b);
    for (const m of marcas) if (h.x >= m.x0 && h.x < m.x1 && (m.y0 === undefined || (h.y >= m.y0 && h.y <= m.y1)) && (!m.se || m.se())) { if (m.para) k.right = false; if (m.esq) { k.right = false; k.left = true; } if (m.anda) k.b = alvo ? k.b : false; if (m.pula && h.ground) pula = Math.max(pula, m.pula); if (m.faz) m.faz(k); if (!m.segue) break; }
    if (pula && h.ground && bt.p <= 0 && !(h._pv && h._pv.a)) bt.p = pula; if (bt.p > 0) k.a = true;
    return k;
  }

  /* =========================================================
     TRECHOS
     ========================================================= */
  const TRECHOS = [];

  /* ---------- 0. QUARTO-ESCRITÓRIO ---------- */
  TRECHOS.push({
    nome: 'quarto',
    vales: [...linha(262, 262, 3), ...arco(306, 236, 5, 80, 34), ...linha(420, 262, 3), ...linha(590, 160, 6, 16), ...arco(620, 226, 4, 90, 60), ...linha(772, 134, 4, 20), ...linha(936, 214, 4), ...linha(1086, 252, 5, 20), ...linha(1236, 262, 2)],
    monta(o) {
      novoMapa(88); hero.x = 178; hero.y = CHAO; hero.face = 1;
      // parede
      decor('quadro:mes', 40, 96); decor('quadro:calend', 122, 104); decor('relogio', 158, 70, { p: PAR, extra: ponteiros });
      for (const x of [300, 860, 1210]) decor('janela', x, 86, { antes: vistaJanela });
      decor('quadro:frase', 474, 92); decor('quadro:frase', 1010, 100);
      bilhete(236, 176, ['◄ ► ANDAR']); bilhete(392, 178, ['{a} PULAR', 'segure: + alto'], { cor: 1 }); bilhete(520, 188, ['{b} CHINELADA'], { cor: 2 }); bilhete(700, 150, ['NÃO PULAR', 'NA CAMA!!!'], { cor: 3 }); bilhete(1040, 190, ['segure {b}', 'CORRER'], { cor: 1 });
      // móveis (na ordem de trás para a frente)
      movel('mesa', 92, CHAO, [[-64, -52, 128, 0]], { sombra: 66 }); movel('monitor', 78, CHAO - 50, [], { extra: (g, x, y, m) => { m.i = (T >> 4) & 1; } }); movel('cadeira', 158, CHAO, [], { sombra: 20 });
      movel('planta', 232, CHAO, [], { sombra: 16 });
      movel('criado', 476, CHAO, [[-25, -38, 50, 0]], { sombra: 26 }); movel('abajur', 476, CHAO - 37);
      const cama = movel('cama', 620, CHAO, [[-88, -78, 0.1, 0], [-78, -40, 168, 0, { bounce: 8.6, cama: true }]], { sombra: 96 }); S.cama = cama;
      movel('prat', 634, CHAO - 118, [[-46, -2, 92, 0]]); movel('estante', 800, CHAO, [[-49, -143, 98, 0], [-49, -75, 98, 0]], { sombra: 50 });
      movel('comoda', 966, CHAO, [[-50, -53, 100, 53]], { sombra: 54 });
      movel('esteira', 1130, CHAO, [[-76, -15, 142, 15, { belt: -1.1, esteira: true }]], { sombra: 78, extra: pintaLona });
      S.porta = movel('porta', 1330, CHAO);
      caixa(318, CHAO, 'v1'); caixa(362, CHAO, 'v3'); caixa(362, CHAO - 28, 'v1'); caixa(880, CHAO, 'pao');
      item('figurinha', 800, CHAO - 166, { n: 0 });
      poeira(430); poeira(720); poeira(1190); desperta(980, CHAO - 53);
      frente('fg:planta', 60, CHAO + 76); frente('fg:cadeira', 560, CHAO + 58); frente('fg:luminaria', 910, 112, { fixo: true, y: 96 }); frente('fg:planta', 1270, CHAO + 84);
      if (!o.cp || !o.cp.p) roteiro(function* () {
        hero.lock = true; yield 34; ui.say([['kinhu', 'grito', 'Cem por cento *presencial*?! HOJE?! Às *DEZ*?!'], ['bia', 'fala', 'Alô, Kinhu? É a *Bia do TI*. Corre, que o Catraca tá na porta contando gente!'], ['kinhu', 'susto', 'Bia... eu não uso calça há *três anos*.'], ['bia', 'pensa', 'Então anota: *CALÇA*, *CRACHÁ* e *CHAVE DO CARRO*. Sem os três, nem adianta sair de casa!']], { id: 'f1-inicio' }); yield 1;
        hero.lock = false; S.hudN = 60; ui.radio('bia', 'A calça deve estar no *closet*. Segue para a direita!', { id: 'f1-r1' });
      });
    },
    tick() {
      const c = S.cama.r[1]; if (hero.jumped && hero.y < c.y + 4 && hero.y > c.y - 14 && Math.abs(hero.x - S.cama.x) < 84 && hero.vy < -8) { S.cama.am = 1; fx.burst(hero.x, c.y, { n: 6, cols: ['#ffffff', '#ffc8b0'], kind: 'dot', spd: 1.8, up: 1 }); }
      S.cama.am = (S.cama.am || 0) * 0.86; S.cama.sy = 1 - S.cama.am * 0.16;
      // Farofa sentada na porta com o crachá
      if (!S.fug && hero.x > 1196) { S.fug = true; roteiro(cenaPorta); }
    },
    fundo(g) { pintaParede(g, 'parede:quarto'); pintaDecor(g, S.decor); pintaPiso(g, 'piso:quarto'); for (const x of [300, 860, 1210]) manchaSol(g, x); },
    frente(g) { for (const x of [300, 860, 1210]) feixes(g, x, 98, 196); g.lightV([[0, '#0a1440', 0.34], [70, '#0a1440', 0]], 'sub'); },
    bot() { return robo([{ x0: 540, x1: 560, pula: 20 }, { x0: 1180, x1: 1420, anda: true }]); },
  });
  const dogQ = { x: 1318, st: 'senta' };
  function* cenaPorta() {
    hero.lock = true; hero.auto = {}; const d = (S.dog = { x: 1322, y: CHAO, anim: 'sit', yaw: -62, badge: true }); yield 10; sfx('bark'); fx.text(d.x, d.y - 44, 'AU!', '#ffe49a'); yield 20;
    ui.say([['kinhu', 'feliz', 'Farofa! Que menina boazinha... Agora devolve o *crachá* do papai.'], ['farofa', 'cracha', 'Au! (tradução: *vem pegar*)'], ['kinhu', 'susto', 'Não. Não, não, não...']], { id: 'f1-farofa' }); yield 1;
    S.porta.i = 1; sfx('door'); d.anim = 'run'; d.yaw = 62; yield* KA.tween(26, k => { d.x = 1322 + k * 26; d.some = k > 0.7; }, 'inQuad'); S.dog = null; hero.auto = { right: true }; hero.lock = true; if (hero.x < 1318) yield () => hero.x > 1322; hero.auto = {}; yield 4; proximo('iris');
  }
  // vai para o trecho seguinte (ou termina a fase, enquanto ele não existir)
  function proximo(tipo, o) { if (S.a + 1 < TRECHOS.length) troca(S.a + 1, tipo, o); else G.phaseClear(); }
  function ponteiros(g, x, y) { const m = 52 + Math.floor(G.stats.time / 3600), a = (m / 60) * TAU, h = ((8 + m / 60) / 12) * TAU; g.line(x, y, x + Math.sin(h) * 6, y - Math.cos(h) * 6, '#20141c'); g.line(x + 1, y, x + 1 + Math.sin(h) * 6, y - Math.cos(h) * 6, '#20141c'); g.line(x, y, x + Math.sin(a) * 9, y - Math.cos(a) * 9, '#20141c'); const s = ((T / 60) * TAU) / 60; g.line(x, y, x + Math.sin(s) * 9, y - Math.cos(s) * 9, '#e23040'); }
  function vistaJanela(g, x, y) { const x0 = Math.round(x - 58), w = 116; g.clip(x0, y + 8, w, 102); const v = A('vista'); g.layer(v, Math.round((cam.ix + W / 2) * 0.12 + 40), y + 4); g.clip(); }
  function manchaSol(g, x) { for (let i = 0; i < 4; i++) { const a = x + 50 + i * 26, p = [chao(a, 300), chao(a + 17, 300), chao(a + 30, 165), chao(a + 9, 165)]; if (p.some(q => !q)) continue; g.poly(p.map(q => [q.x, q.y]), '#ffc870', { blend: 'add', alpha: 0.2 }); } }
  // sulcos da lona da esteira correndo para trás
  function pintaLona(g, x, y) { const d = (T * 1.1) % 14; for (let i = 0; i < 10; i++) { const X = x - 66 + i * 14 + (14 - d) - 14; if (X > x - 68 && X < x + 60) g.line(X, y - 14, X - 2, y - 11, '#5a6080'); } g.text('0 KM', x + 58, y - 82, (T >> 5) & 1 ? '#083018' : '#0c4824', { shadow: null }); }

  const TOTAL = () => TRECHOS.reduce((s, t) => s + (t.vales ? t.vales.length : 0) + (t.extra || 0), 0);

  /* =========================================================
     A CENA
     ========================================================= */
  KA.scene('fase1', {
    pausable: true,
    preload() { const a = (G.cp && G.cp.a) || 0; return [...KA.heroTasks('pijama'), ...KA.heroTasks('kinhu'), ...KA.item.preload(), ...KA.art.preload(F.arte.comum), ...KA.art.preload(F.arte[TRECHOS[a].nome])]; },
    init(o) {
      const cp = o.cp || {}; if (!o.retry) pegos.clear(); S = { calca: !!cp.calca, cracha: !!cp.cracha, chave: false, tr: null }; G.stats.coinsTotal = TOTAL();
      hero = new KA.Hero(null, 0, 0, { look: S.calca ? 'kinhu' : 'pijama', runV: S.calca ? 3.0 : 2.3 }); entra(cp.a || 0, { cp }); if (KA.audio.playing !== (TRECHOS[S.a].musica || 'fase1')) KA.audio.play(TRECHOS[S.a].musica || 'fase1');
    },
    exit() { for (const n in loops) desliga(n); },
    focus() { return [hero.x - cam.ix, hero.y - cam.iy - 20]; },
    update() {
      T++; const t = TRECHOS[S.a]; if (S.tr) { const f = S.tr.fase; tickTroca(); if (f === 'carga') return; }
      if (S.co && S.co.update()) S.co = null;
      if (t.antes) t.antes(); tickMoveis(); hero.update(); tickCaixas(); tickEntes(); tickOndas(); tickItens(); if (t.tick) t.tick();
      if (I.pressed('c') && !hero.lock && !hero.dead) grito();
      if (t.camera) t.camera(); else cam.follow(hero, t.cam);
    },
    draw(g) {
      const t = TRECHOS[S.a]; g.clear('#0a0814');
      if (t.pinta) t.pinta(g); else { t.fundo(g); pintaMoveis(g); pintaCaixas(g); if (t.meio) t.meio(g); pintaItens(g); pintaEntes(g); if (S.dog) pintaDog(g, S.dog); pintaHeroi(g); pintaOndas(g); if (t.sobre) t.sobre(g); fx.draw(g, cam.ix, cam.iy); t.frente(g); pintaFrente(g); }
      if (S.tr) pintaTroca(g); hud(g);
    },
    bot() { return S.tr ? {} : TRECHOS[S.a].bot(); },
  });
  function tickMoveis() { for (const m of S.movs) if (m.tick) m.tick(m); }
  function pintaDog(g, d) { sombra(g, d.x, d.y, 14); const b = KA.dog.at(d.anim, T, d.yaw, { badge: d.badge }); if (d.some) g.sprEx(b, d.x - cam.ix, d.y - cam.iy, { s: d.s || 1, tint: ['#1c1028', 0.6] }); else g.sprEx(b, d.x - cam.ix, d.y - cam.iy + 1, { s: d.s || 1, rot: d.rot || 0 }); }
  // GRITO: derrota (ou atordoa) tudo que está na tela
  function grito() { if (!G.scream(hero.x - cam.ix, hero.y - cam.iy - 26)) return; hero.pose = 'scream'; hero.auto = {}; const h = hero; S.gr = 34; for (const e of S.ents.slice()) if (cam.sees(e.x, e.y, 10) && !e.fantasma) { if (e.gritado) e.gritado(); else { e.pisca = 0; e.hp = 0; derrota(e, e.x < h.x ? -3 : 3); } } }
  function hud(g) {
    if (S.gr > 0 && --S.gr === 0) { hero.pose = null; }
    const t = TRECHOS[S.a]; ui.hud(g, Object.assign({ stress: true }, t.hud ? t.hud() : null));
    // os três itens que faltam: acendem quando o Kinhu pega
    const x = 222, y = 3; g.rect(x - 2, y, 56, 17, KA.PAL.out, 0.55); [['calca', S.calca], ['cracha', S.cracha], ['chave', S.chave]].forEach(([n, on], i) => { const b = A('ico:' + n)[on ? 0 : 1], q = S.hudN > 0 && (S.hudN >> 3) & 1 ? 1 : 0; g.spr(b, x + 7 + i * 18, y + 8 - q); }); if (S.hudN > 0) S.hudN--;
  }
})(typeof window !== 'undefined' ? window : globalThis);
