'use strict';
/* Junta tudo num único arquivo: dist/kinhus-adventure-2.html (bom para mandar para os amigos).
   Uso: node tools/bundle.js */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let html = rd('index.html');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, f) => '<style>\n' + rd(f) + '\n</style>');
html = html.replace(/<link rel="icon" type="image\/png" href="([^"]+)">/, (m, f) => (fs.existsSync(path.join(ROOT, f)) ? '<link rel="icon" type="image/png" href="data:image/png;base64,' + fs.readFileSync(path.join(ROOT, f)).toString('base64') + '">' : ''));
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, f) => { if (!fs.existsSync(path.join(ROOT, f))) { console.warn('faltando: ' + f); return ''; } return '<script>/* ' + f + ' */\n' + rd(f).replace(/<\/script/gi, '<\\/script') + '\n</script>'; });
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true }); const out = path.join(ROOT, 'dist', 'kinhus-adventure-2.html'); fs.writeFileSync(out, html); console.log(out + ' (' + Math.round(html.length / 1024) + ' KB)');
