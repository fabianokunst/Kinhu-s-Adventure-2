'use strict';
/* Junta tudo num único arquivo: dist/kinhus-adventure-2.html (bom para mandar para os amigos).
   Uso: node tools/bundle.js [outro arquivo de saída]
   Confere a sintaxe de cada arquivo antes: se algum estiver quebrado ou faltando, avisa e termina com erro. */
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let html = rd('index.html'), ruim = 0;
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, f) => '<style>\n' + rd(f) + '\n</style>');
html = html.replace(/<link rel="icon" type="image\/png" href="([^"]+)">/, (m, f) => (fs.existsSync(path.join(ROOT, f)) ? '<link rel="icon" type="image/png" href="data:image/png;base64,' + fs.readFileSync(path.join(ROOT, f)).toString('base64') + '">' : ''));
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, f) => { if (!fs.existsSync(path.join(ROOT, f))) { console.warn('faltando: ' + f); ruim++; return ''; } try { new vm.Script(rd(f), { filename: f }); } catch (e) { console.warn('com erro de sintaxe: ' + f + ' (' + e.message + ')'); ruim++; } return '<script>/* ' + f + ' */\n' + rd(f).replace(/<\/script/gi, '<\\/script') + '\n</script>'; });
const out = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'dist', 'kinhus-adventure-2.html'); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html); console.log(out + ' (' + Math.round(Buffer.byteLength(html) / 1024) + ' KB)' + (ruim ? ' — ATENÇÃO: ' + ruim + ' arquivo(s) com problema' : '')); if (ruim) process.exitCode = 1;
