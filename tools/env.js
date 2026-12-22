'use strict';
/* Ambiente de testes em Node: carrega o jogo SEM navegador (a tela é um vetor de pixels),
   simula o controle e grava imagens PNG. Usado por todas as ferramentas da pasta tools/. */
const zlib = require('zlib'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = buf => { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]), crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
// px: Uint32Array 0xAABBGGRR; up = ampliação; bg = cor de fundo para transparência (ou null)
function png(px, w, h, up = 1, bg = null) {
  const W = w * up, H = h * up, raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c = px[((y / up) | 0) * w + ((x / up) | 0)]; const p = y * (W * 4 + 1) + 1 + x * 4;
    if (!(c >>> 24) && bg !== null) c = bg;
    raw[p] = c & 255; raw[p + 1] = (c >>> 8) & 255; raw[p + 2] = (c >>> 16) & 255; raw[p + 3] = c >>> 24;
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
function savePng(file, bmp, up = 1, bg = null) { fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, png(bmp.px, bmp.w, bmp.h, up, bg)); return file; }

// lista de scripts na mesma ordem do index.html
function scripts() { const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'); return [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]); }
/* boot(lista?, { scene, all, audio }): por padrão carrega o motor + SÓ os arquivos da cena pedida,
   assim uma fase em obras não atrapalha o teste das outras. all = todas as cenas; audio = carrega também js/audio/ */
function boot(files, o = {}) {
  if (!global.window) {
    global.window = global; const store = {};
    const def = (k, v) => Object.defineProperty(global, k, { value: v, writable: true, configurable: true });
    def('localStorage', { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }, _store: store });
    global.KA_TEST = true;
  }
  const pick = f => { const b = path.basename(f, '.js'); if (f.startsWith('js/audio/')) return !!o.audio; if (f.startsWith('js/scenes/') && o.scene && !o.all) return b === o.scene || b.startsWith(o.scene + '-'); return true; };
  for (const f of files || scripts().filter(pick)) {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)) { if (!boot.quiet && !o.all) console.warn('(ainda não existe: ' + f + ')'); continue; }
    vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: p });
  }
  // recado do coordenador para quem está fazendo a cena (pasta fora do Git; quem leu apaga o arquivo)
  if (o.scene && !boot.recado) { boot.recado = true; const r = path.join(ROOT, '.claude', 'recados', o.scene + '.txt'); try { console.warn('\n===== RECADO DO COORDENADOR (' + o.scene + ') =====\n' + fs.readFileSync(r, 'utf8').trim() + '\nLido? Apague .claude/recados/' + o.scene + '.txt\n=====\n'); } catch (e) { /* sem recado */ } }
  return global.KA;
}
// folha de sprites: junta vários Bmp numa imagem só
function sheet(KA, list, o = {}) {
  const cols = o.cols || 8, pad = o.pad === undefined ? 2 : o.pad, cw = o.cw || Math.max(...list.map(b => b.w)), ch = o.ch || Math.max(...list.map(b => b.h)), rows = Math.ceil(list.length / cols);
  const out = new KA.Bmp(cols * (cw + pad) + pad, rows * (ch + pad) + pad); out.fill(o.bg || '#6a8ac0');
  list.forEach((b, i) => { const x = pad + (i % cols) * (cw + pad), y = pad + Math.floor(i / cols) * (ch + pad); if (o.cell) out.rect(x, y, cw, ch, o.cell); out.paste(b, x + ((cw - b.w) >> 1), y + (ch - b.h)); });
  return out;
}
module.exports = { ROOT, png, savePng, boot, scripts, sheet };
