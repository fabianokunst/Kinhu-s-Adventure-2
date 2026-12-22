'use strict';
/* Joga uma cena SEM navegador, com o robô da própria cena (scene.bot()), mede desempenho e tira fotos.
   Uso:
     node tools/play.js fase1                         joga a fase inteira e mostra o resumo
     node tools/play.js fase1 --every 240 --sheet     folha de contato com 1 foto a cada 240 ticks
     node tools/play.js fase1 --shots 60,300,900 --up 3
   Opções: --diff 0|1|2   --t ticksMáximos (padrão 36000 = 10 min)   --from a --to b (fotos só nesse trecho)
           --out pasta    --god (não perde vida)  --infinite (não gasta vidas)  --cp '{"json":1}' (começa nesse checkpoint)
           --macaco 7 (aperta botões ao acaso, semente 7: acha travamento e exceção)  --atraso 10 (o robô reage 10 ticks atrasado, como gente)
           --idle (sem robô)  --keys "0:right;60:right,a;90:right" (roteiro de botões)  --nodraw (só lógica, rápido)  --quiet   --all (carrega todas as cenas) */
const E = require('./env.js'), path = require('path');

function run(o = {}) {
  const KA = E.boot(o.files, { scene: o.all ? null : o.scene, all: !!o.all, audio: !!o.audio }), G = KA.game, I = KA.input; KA.save.load(); KA.ui.auto = !o.idle || !!o.auto; const ev = [], names = { sfx: new Set(), mus: new Set() };
  G.log = m => { ev.push([G.stats ? +(G.stats.time / 60).toFixed(1) : 0, m]); if (!o.quiet) console.log('  [' + (G.stats ? (G.stats.time / 60).toFixed(1) : '0') + 's] ' + m); };
  const sfx0 = KA.audio.sfx, mus0 = KA.audio.play; KA.audio.sfx = function (n, q) { names.sfx.add(n); return sfx0.call(this, n, q); }; KA.audio.play = function (n, q) { names.mus.add(n); return mus0.call(this, n, q); };
  G.diff = o.diff === undefined ? 1 : +o.diff; G.god = !!o.god; G.infinite = !!o.infinite; G.run = null; I.virtual = {};
  const idx = KA.phases.findIndex(p => p.scene === o.scene), keys = o.keys ? o.keys.split(';').map(s => { const [t, a] = s.split(':'); return [+t, Object.fromEntries((a || '').split(',').filter(Boolean).map(k => [k, true]))]; }) : null;
  const t0 = performance.now(); if (idx >= 0) { G.newRun(G.diff, idx); G.cp = o.cp || null; G.resetStats(); G.enter(idx, { trans: 'none' }); } else G.go(o.scene, o.opts || {}, 'none'); const load = performance.now() - t0;
  const mk = o.macaco ? { r: KA.U.rng(+o.macaco || 1), t: 0, v: {} } : null, fila = [], atraso = +(o.atraso || 0);
  const max = +(o.t || 36000), shots = new Set(o.shots || []), pics = [], ms = [], um = []; let k = 0, res = 'tempo esgotado';
  for (; k < max; k++) {
    const sc = G.scene; let v = {}; if (keys) { for (const [t, a] of keys) if (k >= t) v = a; } else if (mk) { if (k >= mk.t) { mk.t = k + 3 + mk.r.int(42); mk.v = {}; for (const [a, p] of [['left', 0.3], ['right', 0.42], ['up', 0.2], ['down', 0.2], ['a', 0.4], ['b', 0.35], ['c', 0.06], ['l', 0.08], ['r', 0.08], ['sl', 0.06], ['sr', 0.06], ['tl', 0.06], ['tr', 0.06]]) if (mk.r() < p) mk.v[a] = true; } v = mk.v; }
    else if (!o.idle && sc.bot && !KA.ui.busy) v = sc.bot() || {}; if (atraso) { fila.push(v); v = fila.length > atraso ? fila.shift() : {}; } I.virtual = v;
    const a = performance.now(); G.update(); const b = performance.now(); if (!o.nodraw) G.draw(); const c = performance.now(); if (k > 30 && G.scene === sc) { ms.push(c - b); um.push(b - a); }
    if (o.onTick) o.onTick(KA, k);
    if (shots.has(k) || (o.every && k % o.every === 0 && k >= (o.from || 0) && k <= (o.to || 1e9))) { if (o.nodraw) G.draw(); pics.push([k, KA.gfx.snapshot()]); }
    if (idx >= 0 && (G.name === 'result' || (G.trans && G.trans.name === 'result'))) { res = 'fase concluída'; break; } if (G.name === 'gameover' || (G.trans && G.trans.name === 'gameover')) { res = 'game over'; break; }
    if (o.until && o.until(KA, k)) { res = 'parou'; break; }
  }
  ms.sort((x, y) => x - y); um.sort((x, y) => x - y); const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), p99 = a => (a.length ? a[Math.floor(a.length * 0.99)] : 0), s = G.stats || {};
  const badS = [...names.sfx].filter(n => !KA.SFX.includes(n)), badM = [...names.mus].filter(n => !KA.MUS.includes(n));
  return { cena: o.scene, resultado: res, ticks: k, segundos: +(s.time / 60 || k / 60).toFixed(1), mortes: s.deaths, danos: s.hits, vales: s.coins + '/' + (s.coinsTotal || '?'), abates: s.kills, vidas: G.run && G.run.lives, nota: idx >= 0 && res === 'fase concluída' ? G.grade().rank : '-', carga_ms: Math.round(load), desenho_ms: { media: +avg(ms).toFixed(2), p99: +p99(ms).toFixed(2), max: +(ms[ms.length - 1] || 0).toFixed(2) }, logica_ms: { media: +avg(um).toFixed(2), p99: +p99(um).toFixed(2) }, sons_desconhecidos: badS.concat(badM), eventos: ev, pics, KA };
}
// junta fotos em folhas (cols x linhas) numeradas com o tick
function sheets(KA, pics, out, name, cols = 3, rows = 4) { const files = []; for (let p = 0; p * cols * rows < pics.length; p++) { const part = pics.slice(p * cols * rows, (p + 1) * cols * rows), b = new KA.Bmp(cols * (KA.W + 4), Math.ceil(part.length / cols) * (KA.H + 14)); b.fill('#101018'); part.forEach(([k, q], i) => { const x = (i % cols) * (KA.W + 4), y = Math.floor(i / cols) * (KA.H + 14); b.paste(q, x, y + 11); const s = String(k); let cx = x + 2; for (const ch of s) { const r = KA.font.rows(ch); for (let j = 0; j < 7; j++) for (let l = 0; l < 5; l++) if (r[j] & (16 >> l)) b.set(cx + l, y + 2 + j, '#ffffff'); cx += 6; } }); files.push(E.savePng(path.join(out, name + '-folha' + (p + 1) + '.png'), b, 1)); } return files; }
module.exports = { run, sheets };

if (require.main === module) {
  const a = process.argv.slice(2), o = { scene: a[0] }; for (let i = 1; i < a.length; i++) { if (!a[i].startsWith('--')) continue; const k = a[i].slice(2), v = a[i + 1] !== undefined && !a[i + 1].startsWith('--') ? a[++i] : true; o[k] = v; }
  if (o.shots) o.shots = String(o.shots).split(',').map(Number); for (const k of ['every', 'from', 'to', 't']) if (o[k]) o[k] = +o[k]; if (o.cp) o.cp = JSON.parse(o.cp);
  const out = o.out || path.join(require('os').tmpdir(), 'ka2-fotos'), r = run(o), { pics, KA, eventos, ...sum } = r; console.log(JSON.stringify(sum, null, 1));
  if (pics.length) { const fs2 = o.sheet ? sheets(KA, pics, out, o.scene) : pics.map(([k, b]) => E.savePng(path.join(out, o.scene + '-' + String(k).padStart(5, '0') + '.png'), b, +(o.up || 3))); console.log(fs2.join('\n')); }
  process.exit(0);
}
