'use strict';
/* Joga o JOGO INTEIRO sem navegador: título → novo jogo → as 8 fases (com o robô de cada uma), notas, cenas e final → título.
   Confere as emendas: progresso salvo, vidas, figurinhas, músicas, tempo de cada parte e exceções.
     node tools/jornada.js                    dificuldade normal, desenhando 1 a cada 6 quadros
     node tools/jornada.js --diff 2 --cada 1  Sênior, desenhando tudo (mais lento)
     node tools/jornada.js --de 3 --ate 5     só da fase 3 à 5
   Outras opções: --god (não perde vida)  --max ticks por cena (padrão 40000)  --quiet */
const E = require('./env.js'), a = process.argv.slice(2), o = {}; for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) o[a[i].slice(2)] = a[i + 1] !== undefined && !a[i + 1].startsWith('--') ? a[++i] : true;
E.boot.quiet = true; const KA = E.boot(null, { all: true, audio: false }), G = KA.game, de = +(o.de || 1) - 1, ate = +(o.ate || 8) - 1, cada = +(o.cada || 6), MAX = +(o.max || 40000); KA.save.load(); KA.ui.auto = true; KA.input.virtual = {}; G.god = !!o.god; KA.audio.log = [];
const faltam = KA.phases.filter(p => !KA.scenes[p.scene]).map(p => p.scene); for (const n of faltam) KA.scene(n, { pausable: true, init() { this.t = 0; }, update() { if (++this.t > 30) G.phaseClear(); }, draw(g) { g.clear('#203060'); } }); if (faltam.length) console.log('fases que ainda não existem (puladas): ' + faltam.join(', '));
const linhas = [], problemas = []; let nome = '', ini = 0, k = 0, soma = 0, n = 0, pior = 0, total = 0, volta = false; const t0 = performance.now();
const fecha = () => { if (!nome) return; const mus = KA.audio.log.filter(s => s.startsWith('m:')).map(s => s.slice(2)); linhas.push([nome, ((k - ini) / 60).toFixed(0) + 's', n ? (soma / n).toFixed(2) : '-', pior.toFixed(0), [...new Set(mus)].join(' ')]); if (!o.quiet) console.log('  ' + linhas[linhas.length - 1].join(' | ')); KA.audio.log.length = 0; soma = n = pior = 0; };
const usados = new Set(), sfx0 = KA.audio.sfx; KA.audio.sfx = function (s, q) { usados.add(s); return sfx0.call(this, s, q); };
try {
  if (de === 0) { G.go('title', {}, 'none'); for (let i = 0; i < 60; i++) { G.update(); G.draw(); } } G.newRun(o.diff === undefined ? 1 : +o.diff, de); G.startPhase(de, { trans: 'kinhu' });
  for (; ; k++) {
    if (G.name !== nome) { fecha(); nome = G.name + (G.name === 'cut' ? '' : ''); ini = k; total++; if (nome === 'title' && total > 2) { volta = true; break; } if (nome === 'gameover') { problemas.push('GAME OVER na fase ' + (G.run.phase + 1)); break; } if (nome === 'cut' && G.opts.to > ate) break; }
    if (k - ini > MAX) { problemas.push('travou em ' + nome + ' (' + MAX + ' ticks)'); break; }
    const sc = G.scene, fase = KA.phases.findIndex(p => p.scene === G.name); KA.input.virtual = sc && sc.bot && !KA.ui.busy && !G.trans ? sc.bot() || {} : {};
    if (fase >= 0 && G.run.phase !== fase) problemas.push('partida na fase ' + (G.run.phase + 1) + ' mas a cena é ' + G.name);
    const t = performance.now(); G.update(); if (k % cada === 0) { G.draw(); const d = performance.now() - t; if (!G.trans) { soma += d; n++; if (d > pior) pior = d; } }
    if (G.name === 'result' && nome !== 'result') { const f = G.opts.phase, s = G.stats; if (!o.quiet) console.log('  fase ' + (f + 1) + ' concluída: nota ' + G.grade().rank + ', ' + (s.time / 60).toFixed(0) + ' s, danos ' + s.hits + ', mortes ' + s.deaths + ', vales ' + s.coins + '/' + s.coinsTotal + ', figurinhas ' + (KA.save.data.stickers[f] || 0).toString(2).replace(/0/g, '').length + '/3'); const d = KA.save.data; if (f < 7 && (d.unlocked < f + 2 || !d.run || d.run.phase !== f + 1)) problemas.push('depois da fase ' + (f + 1) + ' o save não avançou'); if (!s.coinsTotal) problemas.push('fase ' + (f + 1) + ' sem total de vales'); }
  }
} catch (e) { problemas.push('EXCEÇÃO em ' + G.name + ': ' + (e.stack || e).split('\n').slice(0, 4).join(' ← ')); }
const estranhos = [...usados].filter(s => !KA.SFX.includes(s)); if (estranhos.length) problemas.push('sons desconhecidos: ' + estranhos.join(', '));
if (volta && !KA.save.data.done) problemas.push('terminou o jogo mas o save não marcou');
console.log((volta ? 'JOGO INTEIRO: chegou ao fim e voltou ao título' : 'parou em ' + G.name) + ' | ' + (k / 3600).toFixed(1) + ' min de jogo | vidas ' + (G.run && G.run.lives) + ' | ' + ((performance.now() - t0) / 1000).toFixed(0) + ' s de teste'); console.log(problemas.length ? 'PROBLEMAS:\n  - ' + problemas.join('\n  - ') : 'nenhum problema'); process.exit(problemas.length ? 1 : 0);
