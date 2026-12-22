'use strict';
/* Bateria de provas das fases, em paralelo (cada prova em um processo):
     node tools/confere.js              todas as fases
     node tools/confere.js 1 4 8        só essas
     --junto 4                          quantas provas ao mesmo tempo (padrão 3)
   Provas de cada fase: concluir em ESTAGIÁRIO, PLENO e SÊNIOR sem ajuda; com o robô reagindo atrasado (reflexo de gente);
   botões ao acaso (acha travamento e exceção); e o custo do desenho em PLENO. */
const { spawn } = require('child_process'), path = require('path'), a = process.argv.slice(2), J = a.includes('--junto') ? +a.splice(a.indexOf('--junto'), 2)[1] : 3, F = (a.filter(s => /^\d$/.test(s)).map(Number).length ? a.filter(s => /^\d$/.test(s)).map(Number) : [1, 2, 3, 4, 5, 6, 7, 8]);
const PROVAS = [['estagiário', ['--diff', '0', '--nodraw']], ['pleno', ['--diff', '1']], ['sênior', ['--diff', '2', '--nodraw']], ['atraso 8', ['--diff', '1', '--atraso', '8', '--nodraw', '--infinite']], ['macaco 1', ['--macaco', '1', '--nodraw', '--god', '--t', '18000']], ['macaco 2', ['--macaco', '2', '--nodraw', '--god', '--t', '18000']], ['macaco 3', ['--macaco', '3', '--diff', '2', '--infinite', '--t', '9000']]];
const fila = F.flatMap(f => PROVAS.map(([n, o]) => ({ f, n, o }))), res = [];
const roda = q => new Promise(ok => { const p = spawn(process.execPath, [path.join(__dirname, 'play.js'), 'fase' + q.f, ...q.o, '--quiet']), t0 = Date.now(); let s = '', e = ''; const lim = setTimeout(() => p.kill(), 240000); p.stdout.on('data', d => { s += d; }); p.stderr.on('data', d => { e += d; }); p.on('close', c => { clearTimeout(lim); let j = null; try { j = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); } catch (x) { /* não terminou */ } res.push(Object.assign(q, { j, c, e: e.trim().split('\n').filter(l => !/ainda não existe/.test(l)).slice(0, 6).join(' ← '), s: ((Date.now() - t0) / 1000).toFixed(0) })); ok(); }); });
(async () => {
  await Promise.all(Array.from({ length: J }, async () => { while (fila.length) await roda(fila.shift()); })); let ruins = 0; res.sort((x, y) => x.f - y.f || PROVAS.findIndex(p => p[0] === x.n) - PROVAS.findIndex(p => p[0] === y.n)); let ant = 0;
  for (const r of res) { if (r.f !== ant) { ant = r.f; console.log('FASE ' + r.f); } const j = r.j, macaco = /macaco/.test(r.n), bom = j && r.c === 0 && !j.sons_desconhecidos.length && (macaco || j.resultado === 'fase concluída') && (r.n !== 'pleno' || (j.desenho_ms.media + j.logica_ms.media < 8)); if (!bom) ruins++;
    console.log((bom ? '  ok   ' : '  RUIM ') + r.n.padEnd(11) + (j ? j.resultado.padEnd(16) + ' ' + j.segundos + ' s, danos ' + j.danos + ', mortes ' + j.mortes + ', vales ' + j.vales + ', nota ' + j.nota + (r.n === 'pleno' ? ', desenho ' + j.desenho_ms.media + '/' + j.desenho_ms.p99 + ' ms, lógica ' + j.logica_ms.media + ' ms, carga ' + j.carga_ms + ' ms' : '') + (j.sons_desconhecidos.length ? ' SONS: ' + j.sons_desconhecidos : '') : 'NÃO TERMINOU') + (r.e ? '  ' + r.e : '') + '  [' + r.s + ' s de teste]'); }
  console.log(ruins ? ruins + ' prova(s) com problema' : 'todas as provas passaram'); process.exit(ruins ? 1 : 0);
})();
