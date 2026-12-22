'use strict';
/* Gera as imagens da pasta assets/ com a própria arte do jogo:
     node tools/make-assets.js            ícone da aba e capa
     node tools/make-assets.js --fotos    o quadro com uma foto de cada fase, para o README (demora mais) */
const E = require('./env.js'), path = require('path'); E.boot.quiet = true;
const OUT = path.join(E.ROOT, 'assets'), cenas = E.scripts().filter(f => !f.startsWith('js/audio') && !/fase\d/.test(f) && !f.endsWith('main.js'));
if (!process.argv.includes('--fotos')) {
  const KA = E.boot(cenas), C = KA.C, D = KA.D, b = new KA.Bmp(64, 64);
  // ícone: Kinhu num quadrado azul com moldura dourada e o "2" vermelho
  const az = C.list(['#0a1c52', '#1c3f9a', '#3a74d8', '#86b8ff']); b.roundRect(0, 0, 64, 64, 12, KA.PAL.out); b.roundRect(1, 1, 62, 62, 11, '#ffbf30'); b.roundRect(4, 4, 56, 56, 8, (x, y) => D.pick(az, 1 - y / 76 + (((Math.atan2(y - 40, x - 28) * 16) / Math.PI) & 1 ? 0.1 : 0), x, y));
  const r = KA.portrait('kinhu', 'feliz', 0), o = new KA.Bmp(r.w, r.h); o.paste(r, 0, 0); for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const c = o.px[y * r.w + x]; if (!c) continue; const fundo = r.px[2 * r.w + 2]; const d = Math.abs((c & 255) - (fundo & 255)) + Math.abs(((c >> 8) & 255) - ((fundo >> 8) & 255)) + Math.abs(((c >> 16) & 255) - ((fundo >> 16) & 255)); if (y < 46 && d < 70) o.px[y * r.w + x] = 0; }
  b.paste(o, 5, 11); const n = KA.ui.big('2', { h: 15, th: 0.34, lw: 1, fill: ['#ffd0b0', '#ff6a50', '#d8203c'], ext: ['#7a1020', '#4a0814'] }); b.paste(n, 61 - n.w, 5);
  console.log(E.savePng(path.join(OUT, 'icon.png'), b, 4));
  // capa: a tela de título de verdade
  KA.save.load(); KA.input.virtual = {}; KA.game.go('title', {}, 'none'); for (let i = 0; i < 400; i++) KA.game.update(); KA.game.draw(); console.log(E.savePng(path.join(OUT, 'capa.png'), KA.gfx.snapshot(), 2));
} else {
  // um quadro com as oito fases. Cada foto sai em um processo, para as cenas não se misturarem
  const { execFileSync } = require('child_process'), QUANDO = [2720, 3000, 5650, 4500, 7320, 1500, 7200, 9950], KA = E.boot(cenas), q = new KA.Bmp(384 * 2 + 6, 216 * 4 + 18); q.fill('#101018');
  QUANDO.forEach((t, i) => {
    const cod = 'const E=require("./env.js");E.boot.quiet=true;const r=require("./play.js").run({scene:"fase' + (i + 1) + '",shots:[' + t + '],t:' + (t + 2) + ',nodraw:true,quiet:true});process.stdout.write(Buffer.from(r.pics[0][1].px.buffer).toString("base64"))';
    const o = execFileSync(process.execPath, ['-e', cod], { cwd: __dirname, maxBuffer: 1 << 24 }).toString(), b = Buffer.from(o.slice(o.lastIndexOf('\n') + 1), 'base64'), f = new KA.Bmp(384, 216); for (let k = 0; k < f.px.length; k++) f.px[k] = b.readUInt32LE(k * 4); q.paste(f, (i % 2) * 390, (i >> 1) * 222);
  });
  console.log(E.savePng(path.join(OUT, 'fases.png'), q, 1));
}
