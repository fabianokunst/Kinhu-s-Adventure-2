'use strict';
/* =========================================================
   MÚSICAS 2: fases 5, 6 e 7, chefes, os dois atos finais, suspense, carinho, pôr do sol e créditos.
   A notação está explicada no começo de js/audio/synth.js; o tema do Kinhu (T) vem de songs.js.
   ========================================================= */
(function (root) {
  const KA = root.KA, SOM = KA.SOM, M = SOM.musicas, T = SOM.tema;

  /* acordes escritos à mão no ritmo de um desenho: toca('x---..x-........', 'f3 a3 c4 | e3 g3 c4, e3 g3 bb3')
     | separa compassos, vírgula divide o compasso em partes iguais; X forte, o fraco, - prolonga */
  const toca = (des, vozes, bar = 16) => {
    const D = des.split('|').map(s => s.replace(/\s/g, '')); return vozes.split('|').map((c, i) => {
      const V = c.split(',').map(s => s.trim()), d = D[i % D.length]; let out = '', k = 0; while (k < bar) { let n = 1; while (k + n < bar && (d[k] === '.' ? d[k + n] === '.' : d[k + n] === '-')) n++; out += d[k] === '.' ? ' r:' + n : ' [' + V[Math.floor(k * V.length / bar)] + ']:' + n + (d[k] === 'X' ? '!' : d[k] === 'o' ? '?' : ''); k += n; } return out;
    }).join(' |');
  };

  /* ---------------------------------------------------------
     FASE 5 · SONO PÓS-ALMOÇO: lo-fi sonolento e assombrado, em ré menor.
     A = piano desafinado: a cabeça pesa, a frase cai; no 7º compasso tudo escorrega de meio em meio tom
         (Dm C#m Cm Bm) e no 8º o teremim BOCEJA.
     B = o baixo desce oito degraus sem parar (fá, mi, mib, ré, réb, dó, sib, lá): afundando na cadeira.
     C = o sonho: o tema do Kinhu, menor e em câmera lenta, numa caixinha de música; quem marca o tempo
         é um ronco (fagote puxa o ar, assobio solta) e o coração.
     --------------------------------------------------------- */
  const LOFI = { bumbo: 'X......xx.x.....', caixa: '....x.......x..o', chimbal: 'x.xox.x.x.xox.x.', ganza: 'o..o..o.o..o..o.', tique: 'o.......o.......', taque: '....o.......o...' };
  M.fase5 = {
    bpm: 80, suingue: 0.3, humano: 1.5, vol: 1.22, eco: { passos: 3, volta: 0.42, filtro: 2100, vol: 0.5 },
    trilhas: {
      mel: { i: 'pianola', vol: 1.25, pan: -0.08, eco: 0.35, mel: true },
      cla: { i: 'clarinete', vol: 0.85, pan: 0.06, eco: 0.38, vib: 9, mel: true },
      cx: { i: 'sinos', vol: 1.35, pan: 0.1, eco: 0.45, mel: true },
      boc: { i: 'teremim', vol: 0.85, pan: 0.12, eco: 0.5, a: 0.34, r: 0.4 },
      te: { i: 'teremim', vol: 0.34, pan: 0.38, eco: 0.6, a: 0.12 },
      ep: { i: 'eletrico', vol: 0.4, pan: -0.28, eco: 0.2 },
      uu: { i: 'coruu', vol: 0.3, eco: 0.3 },
      vb: { i: 'vibrafone', vol: 0.34, pan: 0.42, eco: 0.45, base: 'f4' },
      fg: { i: 'fagote', vol: 0.42, pan: -0.3, eco: 0.2, a: 0.12, r: 0.16 },
      ap: { i: 'assobio', vol: 0.26, pan: 0.34, eco: 0.35, a: 0.05 },
      bx: { i: 'baixo', vol: 0.9, eco: 0 },
      bat: { i: 'bateria', vol: 0.72, pecas: { caixa: { vol: 0.75, tom: -4, eco: 0.3 }, bumbo: { tom: -2 }, chimbal: { vol: 0.8 }, ganza: { vol: 0.7 } } },
    },
    secoes: {
      I: {
        ac: 'Dm9 | Eb7M:8 A7(#5):8', ep: toca('x---------------|x-------x-----..', 'c3 f3 a3 d4 | d3 g3 bb3 f4, c#3 g3 b3 f4'), boc: 'd4:4> a5:6v> f5:2> d5:2> a4:2 | r:16', mel: 'r:16 | r:14 a4:2',
        bx: 'r:16 | eb2:8 a1:6 c#2:2', bat: { tique: 'x.......x.......', taque: '....x.......x...', 2: { tique: 'x.......x.......', taque: '....x.......x...', bumbo: 'o.......o.x.....', chimbal: '..........o.x.xx' } },
      },
      A: {
        ac: 'Dm7:14 Eb7M:2 | Eb7M:14 Dm7:2 | Dm9:14 Eb7M:2 | Eb7M | Bb7M | A7(#5) | Dm7 C#m7 Cm7 Bm7 | Bb7M A7(#5)',
        mel: 'f5:4 e5:2 d5:2 a4:6 bb4:2 | g5:4 f5:2 eb5:2 d5:6 a4:2 | f5:3 e5:1 f5:2 a5:2 c6:4 a5:2 g5:2 | bb5:4 g5:2 f5:2 d5:6 r:2 | d6:4 c6:2 bb5:2 a5:4 f5:2 a5:2 | g5:4 f5:2 c#5:2 a4:6 r:2 | f5:4 e5:4 eb5:4 d5:4 | d5:6 r:10',
        ep: toca('x-----..x--..x..|x------.x---....|x-----..x--..x..|x------.x---....|x-----..x--..x..|x------.x---....|x---x---x---x---|x------.x-------', 'c3 f3 a3 d4 | d3 g3 bb3 f4 | c3 f3 a3 d4, f3 a3 c4 e4 | d3 g3 bb3 f4, g3 bb3 d4 f4 | d3 f3 a3 c4 | g3 c#4 f4 | c3 f3 a3 d4, b2 e3 g#3 c#4, bb2 eb3 g3 c4, a2 d3 f#3 b3 | d3 f3 a3 c4, c#3 g3 b3 f4'),
        te: 'r:16 | r:8 d5:3> g5:5 | r:16 | r:8 g5:3> bb5:5 | r:16 | r:8 c#5:3> a5:5 | r:16 | r:16', boc: 'r:16 *7 | d4:4> a5:6v> f5:2> c#5:2> a4:2',
        bx: 'd2:7 d2:1 a2:2 f2:4 eb2:2 | eb2:7 eb2:1 bb2:2 g2:4 d2:2 | d2:7 d2:1 a2:2 c3:4 eb2:2 | eb2:7 eb2:1 bb2:2 d3:4 c3:2 | bb1:7 bb1:1 f2:2 d2:4 bb1:2 | a1:7 a1:1 g2:2 c#2:4 a1:2 | d2:4 c#2:4 c2:4 b1:4 | bb1:8 a1:6 c#2:2',
        bat: [LOFI, { '+1': { prato: 'o...............' }, 6: [LOFI, { caixa: '....x.......x.oo' }], 7: { bumbo: 'x...o...o...o...', tique: 'x.......x.......', taque: '....x.......x...' }, 8: { tique: 'x.......x.......', taque: '....x.......x...', caixa: '............o.rx', bumbo: '..............x.' } }],
      },
      B: {
        ac: 'F7M | C7/E | Eb7M | Bb7M/D | Dbdim | C7sus4 C7 | Bbm6 | A7(b9)',
        cla: 'a4:3 c5:1 e5:6v d5:2 c5:4 | bb4:3 c5:1 g5:6v e5:2 c5:4 | bb4:3 d5:1 g5:6v f5:2 eb5:4 | <a5:6v f5:4 d5:4 r:2 | g5:3 e5:1 bb5:6v g5:2 e5:4 | f5:4 g5:4 e5:6v r:2 | f5:3 g5:1 bb5:6 db6:6v | c#6:4 bb5:2 a5:2 g5:2 e5:2 c#5:4',
        vb: '=..5...8.....9...|..5...8.....7...', uu: '[f3 a3 c4]:16 | [e3 g3 c4]:16 | [eb3 g3 bb3]:16 | [d3 f3 a3]:16 | [db3 g3 bb3]:16 | [c3 f3 g3]:8 [c3 e3 g3]:8 | [bb2 db3 g3]:16 | [a2 c#3 g3]:16',
        ep: toca('x-----..x--..x..|x------.x---....', 'a3 c4 e4 g4 | e3 bb3 c4 g4 | g3 bb3 d4 f4, g3 bb3 f4 | d3 f3 a3 c4 | e3 g3 bb3 db4 | f3 bb3 c4 g4, e3 bb3 c4 g4 | db3 g3 bb3 f4 | c#3 g3 c#4 e4'),
        te: 'r:16 *3 | r:12 f5:4> | bb5:8> g5:8 | r:16 | r:8 g5:8~ | g5:12 r:4', bx: 'f2:7 f2:1 c3:2 a2:4 f2:2 | e2:7 e2:1 c3:2 bb2:4 e2:2 | eb2:7 eb2:1 bb2:2 g2:4 eb2:2 | d2:7 d2:1 bb2:2 f2:4 d2:2 | db2:7 db2:1 g2:2 bb2:4 db2:2 | c2:7 c2:1 g2:2 bb2:4 c2:2 | bb1:7 bb1:1 f2:2 db2:4 bb1:2 | a1:7 a1:1 e2:2 g2:4 a1:2',
        bat: [LOFI, { caixa: null, aro: '....X..o....X...', conducao: 'x...o.x.x...o.x.', chimbal: '....x.......x...', bumbo: 'X......xo.x..x..', '+1': { prato: 'o...............' }, '4,8': [LOFI, { caixa: '....x.......x.xx', bumbo: 'X......xx.x..x..' }] }],
      },
      C: {
        ac: 'Dm6 | % | B7 | % | Em7(b5) | A7(b9):6 Em7(b5)/A:6 A7(b9):4 | Dm6 | Bb7M A7(#5)', cx: T.mel({ tom: 'd5', modo: 'menor', tempo: 2, ate: 3 }) + ' | f6:6 e6:6 d6:4~ | d6:6 r:10', mel: 'r:16 *7 | r:14 a4:2',
        fg: 'd2:5> a2:3 r:8 | % | b1:5> f#2:3 r:8 | % | e2:5> bb2:3 r:8 | a2:5> e3:3 r:8 | d2:5> a2:3 r:8 | r:16', ap: 'r:8 a5:3> d5:5 | % | r:8 b5:3> f#5:5 | % | r:8 bb5:3> e5:5 | r:8 g5:3> e5:5 | r:16 | r:16',
        uu: '@4 [d3 a3 b3]:16 | [f3 a3 b3]:16 | [d#3 a3 b3]:16 | [f#3 a3 b3]:16 | [e3 g3 bb3]:16 | [c#3 e3 g3]:6 [d3 e3 g3]:6 [c#3 e3 g3]:4 | [d3 a3 b3]:16 | [d3 f3 a3]:8 [c#3 f3 g3]:8',
        ep: toca('........x-------', 'f3 a3 b3 d4 | f3 a3 b3 d4 | d#3 a3 b3 f#4 | d#3 a3 b3 f#4 | e3 g3 bb3 d4 | g3 bb3 e4 | f3 a3 b3 d4 | c#3 g3 b3 f4'), boc: 'r:16 *6 | r:12 f4:4> | a5:7v> f5:3> c#5:3> a4:3', bx: 'd2:16 | d2:14 a1:2 | b1:16 | b1:16 | e2:16 | a1:16 | d2:16 | bb1:8 a1:6 c#2:2',
        bat: [{ surdo: 'x..o............', tique: 'x.......x.......', taque: '....x.......x...', 7: { surdo: 'x..o............', tique: 'x.......x.......', taque: '....x.......x...', chimbal: '........o.o.o.o.' }, 8: { tique: 'x.......x.......', taque: '....x.......x...', bumbo: 'x.......x.......', caixa: '............o.rx', chimbal: 'x.x.x.x.x.x.....' } }],
      },
    },
    ordem: 'I [ A B C ]',
  };

  /* ---------------------------------------------------------
     FASE 6 · A REUNIÃO QUE PODIA SER UM E-MAIL: ópera espacial de sintetizador, em mi menor.
     A = o voo (salto de oitava, si-mi-SI); B = os metais respondem e repetem tudo uma terça acima;
     C = tema do Kinhu em sol e em sib; A2 = o voo com coro e naipe; D = a ópera: coro em Em / Cm e subida.
     --------------------------------------------------------- */
  M.fase6 = {
    bpm: 156, vol: 1, eco: { passos: 3, volta: 0.36, filtro: 4200, vol: 0.4 },
    trilhas: {
      so: { i: 'solo', vol: 0.95, pan: 0.04, eco: 0.35, mel: true },
      mt: { i: 'metais', vol: 1.05, pan: -0.08, eco: 0.3, mel: true },
      co: { i: 'coro', vol: 0.85, pan: 0, eco: 0.4, mel: true },
      arp: { i: 'quadrada', vol: 0.2, pan: -0.45, eco: 0.35, base: 'e4' },
      q2: { i: 'quadrada', vol: 0.36, pan: 0.42, eco: 0.45 },

      cor: { i: 'cordas', vol: 0.22, eco: 0.2, centro: 'b4', vozes: 4 },
      cor2: { i: 'cordas', vol: 0.36, pan: 0.25, eco: 0.3, a: 0.04 },
      coro: { i: 'coro', vol: 0.22, eco: 0.3, centro: 'e4', vozes: 3 },
      bx: { i: 'baixosint', vol: 0.82, eco: 0 },
      gp: { i: 'golpe', vol: 0.55, eco: 0.3 },
      ti: { i: 'timpano', vol: 0.6, eco: 0.2 }, tir: { i: 'timpano', vol: 0.5, eco: 0.2, solto: false, r: 0.12 },
      bat: { i: 'bateria', vol: 0.8 },
    },
    secoes: {
      I: {
        ac: 'Em7 | C | Am7 | B7sus4 B7', arp: '=1358985313589853|%|%|1357875313578753', cor: '@3..7:64 [e5 g5]:16z | [e5 g5]:16z | [e5 a5]:16z | [e5 b5]:8z [d#5 b5]:8z',
        mt: 'r:16 | r:16 | a4:3 a4:1 c5:4 e5:4 g5:4 | [e5 f#5 b5]:8 [d#5 f#5 b5]:6 r:2', ti: 'e2:4 r:12 | c2:4 r:12 | a2:4 r:4 a2:2 a2:2 a2:4 | r:16', tir: 'r:16 *3 | @4..8:16 b1:16z', bx: '=1---------------|%|1.111.111.111.11|1.111.111.111.11',
        bat: { bumbo: 'X...............', '+1': { prato: 'X...............' }, 3: { bumbo: 'X...X...X...X...', chimbal: 'x.x.x.x.x.x.x.x.' }, 4: ['virada', { pratoinv: '........X.......' }] },
      },
      A: {
        ac: 'Em7 | % | C | D | Am7 | Bm7 | C D | Em',
        so: 'b4:2 e5:2 <b5:8v a5:4~ | a5:2 g5:2 a5:2 b5:6 r:4 | b4:2 e5:2 <c6:8v b5:4~ | b5:2 a5:2 b5:2 d6:6v r:4 | c6:3 b5:3 a5:2 <e6:6v d6:2 | d6:3 b5:3 a5:2 f#5:6 r:2 | g5:4 a5:4 b5:4 d6:4 | e6:10v r:6',
        q2: 'r:16 | r:12 e5:1 f#5 g5 a5 | r:16 | r:12 a5:1 b5 d6 e6 | r:16 | r:14 b4:1 d5:1 | r:16 | r:10 e6:1 d6 b5 a5 g5 f#5', arp: '=1358985313589853|%|%|%|%|1357875313578753|1358985313589853|%', cor: '=x---------------|%|%|%|%|%|x-------x-------|x---------------',
        bx: '=1.118.111.118.1b', bat: ['rock', { bumbo: 'X..xX.....x.X...', aberto: '..............x.', '+1': { prato: 'X...............' }, 8: 'virada' }],
      },
      B: {
        ac: 'C | D/C | Bm7 | Em7 | Eb | F | G | B7sus4 B7',
        mt: 'e5:6 d5:2 e5:4 g5:4 | a5:6 f#5:2 d5:6 r:2 | d5:6 e5:2 f#5:4 a5:4 | b5:6 g5:2 e5:6 r:2 | g5:6 f5:2 g5:4 bb5:4 | c6:6 a5:2 f5:6 r:2 | b5:4 a5:2 b5:2 d6:4 b5:4 | f#5:6 e5:2 d#5:4 r:4',
        q2: 'r:16 | r:8 f#5:1 a5 d6 a5 f#6 d6 a5 f#5 | r:16 | r:8 e6:1 d6 b5 g5 e5 g5 b5 d6 | r:16 | r:8 a5:1 c6 f6 c6 a6 f6 c6 a5 | r:16 | r:12 b4:1 d#5 f#5 a5', cor: '=x---------------|%|%|%|%|%|%|x-------x-------', cor2: 'g5:16 | f#5:16 | a5:8 f#5:8 | g5:8 b5:8 | bb5:16 | a5:8 c6:8 | d6:16 | e6:8 d#6:8',
        arp: '=1.5.8.5.3.5.8.5.', bx: '=1.8.1.8.1.8.1.8b', bat: ['disco', { '+1': { prato: 'X...............' }, 4: ['disco', { tom2: '............x.x.', tom3: '..............xx' }], 8: 'virada2' }],
      },
      C: {
        ac: 'G6 | E7 | Am7 Am7/D | G6 | Bb6 | G7 | Cm7 Cm7/F | Bb6 B7', mt: T.mel({ tom: 'g4' }) + ' | ' + T.mel({ tom: 'bb4', ate: 3 }) + ' | d6:3 c6:3 bb5:2 b5:6 r:2',
        so: '@5 ' + T.mel({ tom: 'g5' }) + ' | ' + T.mel({ tom: 'bb4', ate: 3 }) + ' | d6:3 c6:3 bb5:2 b5:6 r:2', cor: '=x---------------|%|x-------x-------|x---------------|%|%|x-------x-------|%', arp: '=1358535813585358',
        cor2: 'd5:8 e5:8 | g#5:8 b5:8 | c6:8 a5:8 | b5:8 g5:8 | f5:8 g5:8 | b5:8 d6:8 | eb6:8 c6:8 | bb5:8 a5:8', bx: '=1.111.111.111.5b', bat: ['rock', { bumbo: 'X.x.X.x.X.x.X.x.', chimbal: 'x.x.x.x.x.x.x.x.', '+1': { prato: 'X...............' }, '+5': { prato: 'X...............' }, 4: 'virada2', 8: 'virada' }],
      },
      A2: {
        de: 'A', mt: 'r:16 | r:4 e4:2 g4:2 b4:4 e5:4 | r:16 | r:4 d4:2 f#4:2 a4:4 d5:4 | [a4 c5 e5]:3! [a4 c5 e5]:3! [a4 c5 e5]:2 [c5 e5 g5]:8 | [b4 d5 f#5]:3! [b4 d5 f#5]:3! [a4 b4 d5]:2 [f#4 a4 d5]:8 | [e4 g4 c5]:8 [f#4 a4 d5]:8 | [g4 b4 e5]:3! [g4 b4 e5]:3! [g4 b4 e5]:4 r:6',
        cor2: 'g5:8 f#5:8 | e5:8 g5:8 | g5:8 e5:8 | f#5:8 a5:8 | a5:8 c6:8 | b5:8 a5:8 | g5:8 f#5:8 | g5:16', coro: '=x---------------|%|%|%|%|%|x-------x-------|x---------------',
        bat: ['rock', { bumbo: 'X..xX..xX.x.X..x', aberto: '..x...x...x...x.', chimbal: null, '+1': { prato: 'X...............' }, '+5': { prato: 'X...............' }, 8: 'virada' }],
      },
      D: {
        ac: 'Em | Cm | Em | Cm | Am7 | F#m7(b5) | B7sus4 | B7',
        co: '@8 e4:6 f#4:2 g4:4 b4:4 | c5:6 d5:2 eb5:6 r:2 | e5:6 d5:2 b4:4 g4:4 | g4:6 f4:2 eb4:6 r:2 | e4:4 a4:4 c5:4 e5:4 | e5:6 c5:2 a4:6 r:2 | b4:8 e5:8 | d#5:8 f#5:8',
        so: '@5 e5:6 f#5:2 g5:4 b5:4 | c6:6 d6:2 eb6:6 r:2 | e6:6 d6:2 b5:4 g5:4 | g5:6 f5:2 eb5:6 r:2 | @6 e5:4 a5:4 c6:4 e6:4 | e6:6 c6:2 a5:6 r:2 | @7 b5:8 e6:8 | d#6:8v f#6:8v', arp: '=1358985313589853|%|%|%|%|1357875313578753|%|%',
        cor: '=x---------------', coro: '=x---------------', gp: 'e3:16 | c3:16 | e3:16 | c3:16 | a3:16 | f#3:16 | r:16 | r:16', ti: 'e2:4 r:8 e2:2 e2:2 | c2:4 r:8 c2:2 c2:2 | e2:4 r:8 e2:2 e2:2 | c2:4 r:8 c2:2 c2:2 | a2:4 r:12 | f#2:4 r:12 | r:16 | r:16', tir: 'r:16 *6 | @3..8:32 b1:16z | b1:16z',
        bx: '=1---------------|%|%|%|1-------1-------|1-------1-------|1.1.1.1.1.1.1.1.|1.111.111.111.1b', bat: [{ bumbo: 'X.........x.....', caixa: '........X.......', chimbal: 'x...x...x...x...', '+1': { prato: 'X...............' }, '5-6': { bumbo: 'X...X...X...X...', caixa: '........X.......', chimbal: 'x.x.x.x.x.x.x.x.' }, 7: { bumbo: 'X...X...X...X...', caixa: 'x...x...x.x.x.x.' }, 8: ['rufo', { pratoinv: '........X.......' }] }],
      },
    },
    ordem: 'I [ A B C A2 D ]',
  };

  /* ---------------------------------------------------------
     FASE 7 · A TORRE DA DIRETORIA: baião épico que só cresce.
     I = triângulo, zabumba e um aboio de trompa; A = sanfona no modo do sertão (quarta aumentada e sétima
     menor) sobre pedal de ré; B = as cordas e o baixo sobem degrau por degrau (ré mi fá sol lá sib dó si);
     A2 = a mesma sanfona um andar (um tom) acima, com metais e coro; C = tema do Kinhu em baião, em lá
     e depois em ré; D = arrancada final.
     --------------------------------------------------------- */
  M.fase7 = {
    bpm: 120, vol: 1, eco: { passos: 3, volta: 0.34, filtro: 3000, vol: 0.45 },
    trilhas: {
      sf: { i: 'sanfona', vol: 0.95, pan: -0.06, eco: 0.25, mel: true },
      cl: { i: 'cordas', vol: 0.85, pan: 0.05, eco: 0.35, a: 0.045, mel: true },
      mt: { i: 'metais', vol: 1.05, pan: 0.04, eco: 0.3, mel: true },
      sf2: { i: 'sanfona', vol: 0.42, pan: -0.34, eco: 0.2 },
      tr: { i: 'trompa', vol: 0.62, pan: 0.28, eco: 0.45 },
      mt2: { i: 'metais', vol: 0.5, pan: 0.3, eco: 0.3 },
      cor: { i: 'cordas', vol: 0.21, eco: 0.2, centro: 'a4', vozes: 4 },
      co: { i: 'coro', vol: 0.26, eco: 0.35, centro: 'd4', vozes: 3 },
      pz: { i: 'pizz', vol: 0.42, pan: 0.4, eco: 0.25, base: 'd4' },
      vio: { i: 'violao', vol: 0.42, pan: -0.4, eco: 0.12, base: 'd3' },
      ti: { i: 'timpano', vol: 0.6, eco: 0.25 },
      tir: { i: 'timpano', vol: 0.5, eco: 0.25, solto: false, r: 0.12 },
      bx: { i: 'baixo', vol: 0.92, eco: 0 },
      bat: { i: 'bateria', vol: 0.82 },
    },
    secoes: {
      I: {
        ac: 'D7 | % | C/D | D7', vio: '=1.58.5.81.58.59.', tr: '@6 r:16 | a4:4> d5:12v | e5:3 d5:3 c5:2 a4:3 g4:3 a4:2 | d4:12 r:4', cor: '@2..6:64 [d5 a5]:16z | [d5 a5]:16z | [c5 e5 g5]:16z | [d5 f#5 a5]:16z',
        bx: 'r:16 | d2:3 r:3 a2:2 d2:3 r:3 a2:2 | d2:3 r:3 a2:2 d2:3 r:3 a2:2 | d2:3 r:3 a2:2 d2:2 e2:2 f#2:2 a2:2', bat: { 1: { triangulof: 'xx.xxx.xxx.xxx.x', triangulo: '..X...X...X...X.', zabumba: 'X...............' }, '2-3': ['baiao', { bacalhau: null }], 4: ['baiao', { caixa: '........34455678', pratoinv: '........X.......' }] },
      },
      A: {
        din: 0.9, ac: 'D7:14 E7/D:2 | E7/D:14 D7:2 | C/D:14 D7:2 | D7 | D7 | E7/D:14 D7:2 | C G/B | D7',
        sf: 'a5:3 a5:3 a5:2 b5:3 a5:3 g#5:2 | b5:2 a5:1 g#5:3 f#5:2 g#5:6 r:2 | g5:3 g5:3 g5:2 a5:3 g5:3 f#5:2 | a5:2 g5:1 f#5:3 e5:2 d5:6 r:2 | d6:3 d6:3 d6:2 e6:3 d6:3 c6:2 | b5:2 c6:1 b5:3 g#5:2 b5:6 r:2 | c6:3 b5:3 a5:2 b5:3 a5:3 g5:2 | a5:10 r:6',
        sf2: 'r:16 *4 | f#5:3 f#5:3 f#5:2 a5:3 f#5:3 f#5:2 | g#5:2 a5:1 g#5:3 e5:2 g#5:6 r:2 | a5:3 g5:3 e5:2 g5:3 f#5:3 d5:2 | f#5:10 r:6', tr: 'r:16 *7 | r:4 d5:3 c5:3 a4:2 d5:4', cor: '=x---------------|%|%|%|%|%|x-------x-------|x---------------',
        vio: '=1.58.5.81.58.59.', bx: 'd2:3 r:3 a2:2 d2:3 r:3 a2:2 | d2:3 r:3 g#2:2 b2:3 r:3 a2:2 | d2:3 r:3 g2:2 c3:3 r:3 a2:2 | d2:3 r:3 a2:2 f#2:3 r:3 e2:2 | d2:3 r:3 a2:2 d2:3 r:3 a2:2 | d2:3 r:3 g#2:2 b2:3 r:3 a2:2 | c2:3 r:3 g2:2 b1:3 r:3 g2:2 | d2:3 r:3 a2:2 d2:2 e2:2 f#2:2 a2:2',
        bat: ['baiao', { '+1': { prato: 'x...............' }, 4: ['baiao', { zabumba: 'X..X....X..X.xxo' }], 8: ['baiao', { zabumba: 'X..X....X.X.XxXx', caixa: '........o.o.xxxx' }] }],
      },
      B: {
        din: 0.95, ac: 'Dm | C/E | F | G7 | Am7 | Bb | C | B7',
        cl: 'a4:6 d5:2 f5:6v e5:2 | e5:6 c5:2 g5:8v | c5:6 f5:2 a5:6v g5:2 | g5:6 d5:2 b5:8v | c6:6 b5:2 a5:4 e5:4 | d6:6 c6:2 bb5:4 f5:4 | e6:6 d6:2 c6:4 g5:4 | f#6:8 d#6:6 r:2',
        tr: 'a3:6 d4:2 f4:8 | e4:6 c4:2 g4:8 | c4:6 f4:2 a4:6 g4:2 | g4:6 d4:2 b4:8 | c5:6 b4:2 a4:4 e4:4 | d5:6 c5:2 bb4:4 f4:4 | e5:6 d5:2 c5:4 g4:4 | f#5:8 d#5:6 r:2', co: '=x---------------', pz: '=1.5.8.5.3.5.8.5.', vio: '=1.58.5.81.58.58.',
        bx: 'd2:3 d2:3 a2:2 d3:3 a2:3 f2:2 | e2:3 e2:3 g2:2 c3:3 g2:3 e2:2 | f2:3 f2:3 c3:2 f2:3 a2:3 f2:2 | g2:3 g2:3 d3:2 b2:3 g2:3 g2:2 | a2:3 a2:3 e2:2 a2:3 c3:3 a2:2 | bb2:3 bb2:3 f2:2 bb2:3 d3:3 bb2:2 | c3:3 c3:3 g2:2 c3:3 e3:3 c3:2 | b2:3 b2:3 f#2:2 b2:2 a2:2 f#2:2 d#2:2',
        ti: 'd2:8 r:8 | r:16 | f2:8 r:8 | r:16 | a2:8 r:8 | r:16 | c2:8 r:8 | b1:2 b1:2 b1:2 b1:2 b1:2 b1:2 b1:2 b1:2', bat: ['baiao', { triangulo: null, surdo: '........X.....o.', tarol: 'o..o..o.x..o..xo', '+1': { prato: 'X...............' }, '+5': { prato: 'x...............' }, 8: ['baiao', { caixa: '4.4.5.5.66778899' }] }],
      },
      A2: {
        de: 'A', tom: 2, din: 1, sf: '@9 a5:3 a5:3 a5:2 b5:3 a5:3 g#5:2 | b5:2 a5:1 g#5:3 f#5:2 g#5:6 r:2 | g5:3 g5:3 g5:2 a5:3 g5:3 f#5:2 | a5:2 g5:1 f#5:3 e5:2 d5:6 r:2 | d6:3 d6:3 d6:2 e6:3 d6:3 c6:2 | b5:2 c6:1 b5:3 g#5:2 b5:6 r:2 | c6:3 b5:3 a5:2 b5:3 a5:3 g5:2 | a5:10 r:6', sf2: 'f#5:3 f#5:3 f#5:2 f#5:3 f#5:3 e5:2 | g#5:2 f#5:1 e5:3 d5:2 e5:6 r:2 | e5:3 e5:3 e5:2 e5:3 e5:3 d5:2 | f#5:2 e5:1 d5:3 c5:2 a4:6 r:2 | f#5:3 f#5:3 f#5:2 a5:3 f#5:3 f#5:2 | g#5:2 a5:1 g#5:3 e5:2 g#5:6 r:2 | a5:3 g5:3 e5:2 g5:3 f#5:3 d5:2 | f#5:10 r:6',
        tr: 'f#4:8 a4:8 | b4:8 g#4:6 r:2 | c5:8 e5:8 | d5:8 a4:6 r:2 | a4:8 c5:8 | b4:8 e5:6 r:2 | c5:8 b4:8 | a4:3 c5:3 d5:2 e5:3 f#5:3 a4:2', mt2: 'r:16 | r:10 [e4 g#4 b4]:2s [e4 g#4 b4]:4 | r:16 | r:10 [d4 f#4 a4]:2s [d4 f#4 a4]:4 | r:16 | r:10 [e4 g#4 b4]:2s [e4 g#4 b4]:4 | r:16 | [d4 f#4 a4]:3! [d4 f#4 a4]:3! [d4 f#4 c5]:4! r:6', co: '=x---------------|%|%|%|%|%|x-------x-------|x---------------', pz: '=1.5.8.5.9.8.5.3.',
        bat: ['baiao', { caixa: '....x.......x...', bumbo: 'X..X....X..X....', '+1': { prato: 'X...............' }, '+5': { prato: 'x...............' }, 4: ['baiao', { zabumba: 'X..X....X..X.xxo', caixa: '....x.......xxxx' }], 8: ['virada', { triangulo: '..X...X...X...X.', zabumba: 'X..X..X.X..X..X.' }] }],
      },
      C: {
        ac: 'A7 | D7 | A7 G6 | A7 | D7 | G7 | D7 C6 | D7', mt: T.mel({ tom: 'a4', modo: 'baiao' }) + ' | ' + T.mel({ tom: 'd5', modo: 'baiao' }), sf: '@6 ' + T.mel({ tom: 'a4', modo: 'baiao' }) + ' | ' + T.mel({ tom: 'd5', modo: 'baiao' }),
        cl: null, cor: '=x---------------|%|x-------x-------|x---------------|%|%|x-------x-------|x---------------', co: '=x---------------|%|x-------x-------|x---------------|%|%|x-------x-------|x---------------',
        tr: 'e4:8 c#4:8 | f#4:8 a4:8 | g4:8 b4:8 | a4:4 b4:4 c#5:4 e5:4 | a4:8 f#4:8 | b4:8 d5:8 | c5:8 e5:8 | d5:4 e5:4 f#5:4 a4:4', mt2: 'r:16 | r:16 | r:16 | r:8 [e4 g4 c#5]:3! [e4 g4 c#5]:3! [e4 g4 c#5]:2! | r:16 | r:16 | r:16 | r:8 [a4 c5 f#5]:3! [a4 c5 f#5]:3! [a4 c5 f#5]:2!', vio: '=1.58.5.81.58.58.', pz: '=1.5.8.5.7.8.5.3.',
        bx: 'a1:3 a1:3 e2:2 a2:3 e2:3 c#2:2 | d2:3 d2:3 a2:2 c3:3 a2:3 f#2:2 | a2:3 a2:3 e2:2 g2:3 g2:3 d2:2 | a1:3 a1:3 e2:2 a1:2 b1:2 c#2:2 e2:2 | d2:3 d2:3 a2:2 d3:3 a2:3 f#2:2 | g2:3 g2:3 d3:2 f3:3 d3:3 b2:2 | d3:3 d3:3 a2:2 c3:3 c3:3 g2:2 | d2:3 d2:3 a2:2 d2:2 e2:2 f#2:2 a2:2',
        bat: ['baiao', { caixa: '....X.......X...', bumbo: 'X..X....X..X....', palmas: '....x.......x...', '+1': { prato: 'X...............' }, '+3': { prato: 'x...............' }, '+5': { prato: 'X...............' }, '+7': { prato: 'x...............' }, 4: ['baiao', { caixa: 'X..X..X.xxxxXXXX', bumbo: 'X..X..X.X.X.X.X.' }], 8: ['virada', { zabumba: 'X..X..X.X..X..X.', prato: 'X...............' }] }],
      },
      D: {
        ac: 'Gm7 A7 | Bb C | A7sus4 | A7', mt: '@9 d5:2 e5 f5 g5 a5:4 e5:4 | bb5:4 f5:4 c6:4 g5:4 | d6:6v e6:2 d6:4 a5:4 | c#6:4 r:12', sf: '@9 r:16 | r:16 | d6:2 e6:1 d6:1 a5:2 e5:2 d5:2 e5:1 a5:1 d6:2 e6:2 | c#6:3 a5:3 g5:2 e5:3 c#5:3 a4:2', cor: '=x-------x-------|%|x---------------|%', co: '=x-------x-------|%|x---------------|%', tr: '@8 g4:8 a4:8 | bb4:8 c5:8 | d5:16 | c#5:16',
        mt2: 'r:16 | r:16 | [a4 d5 e5]:3! [a4 d5 e5]:3! [a4 d5 e5]:2! [a4 d5 e5]:8 | [a4 c#5 g5]:3! [a4 c#5 g5]:3! [a4 c#5 g5]:2! r:8', bx: 'g2:3 g2:3 d2:2 a2:3 a2:3 e2:2 | bb2:3 bb2:3 f2:2 c3:3 c3:3 g2:2 | a2:2 a1:2 a2:2 a1:2 a2:2 a1:2 a2:2 a1:2 | a1:2 a1 a1 a1 a2 g2 e2 c#2', tir: 'r:16 | r:16 | @4..8:32 a1:16z | a1:16z',
        bat: ['baiao', { caixa: 'x..x..x.x..x..x.', bumbo: 'X..X..X.X..X..X.', '+1': { prato: 'X...............' }, '+2': { prato: 'x.......x.......' }, 3: { bumbo: 'X...X...X...X...', caixa: '4.4.4.4.55556666', zabumba: 'X.X.X.X.X.X.X.X.', prato: 'X...............' }, 4: ['rufo', { zabumba: 'X.X.X.X.XXXXXXXX', pratoinv: '........X.......' }] }],
      },
    },
    ordem: 'I [ A B A2 C D ]',
  };

  /* ---------------------------------------------------------
     CHEFE: rock pesado com metais, em mi menor com quinta diminuta. Serve para todos os chefes.
     A = o martelo (3+1+4 passos) nos metais e na guitarra, por cima do riff; B = perseguição em dobro;
     C = peso: metade do andamento, coro e trítono; D = tema do Kinhu, menor: o herói revida; E = solo.
     --------------------------------------------------------- */
  const RIFF = (a, b, c, d) => a + ':2s ' + a + ':1s ' + a + ':1s ' + b + ':2 ' + a + ':1s ' + a + ':1s ' + c + ':3 ' + d + ':1 ' + b + ':2 ' + a + ':2s';      // a = nota do acorde, b = terça, c e d = o tranco
  M.chefe = {
    bpm: 166, vol: 1.05, eco: { passos: 2, volta: 0.22, filtro: 3000, vol: 0.3 },
    trilhas: {
      mt: { i: 'metais', vol: 1.1, pan: -0.05, eco: 0.3, mel: true },
      gui: { i: 'guitarra', vol: 0.85, pan: 0.08, eco: 0.35, mel: true },
      rit: { i: 'power', vol: 0.5, dobra: 14, eco: 0.06 },
      mt2: { i: 'metais', vol: 0.55, pan: 0.3, eco: 0.25 },
      cor: { i: 'cordas', vol: 0.24, eco: 0.2, centro: 'b4', vozes: 4 },
      co: { i: 'coro', vol: 0.5, eco: 0.35 },
      gp: { i: 'golpe', vol: 0.7, eco: 0.25 },
      ti: { i: 'timpano', vol: 0.7, eco: 0.2 },
      bx: { i: 'slap', vol: 0.8, eco: 0 },
      bat: { i: 'bateria', vol: 0.86 },
    },
    secoes: {
      I: {
        ac: 'E5 | %', gp: 'e3:16! | r:8 e3:2 bb3:2 a3:2 f3:2', ti: 'e2:16 | r:8 e2:2 bb1:2 a2:2 f2:2', rit: 'e2:16! | r:8 e2:2 bb2:2 a2:2 f2:2', bx: 'e2:16 | r:8 e2:2 bb2:2 a2:2 f2:2', mt: 'r:16 | r:8 [e4 b4 e5]:2! [bb4 e5 bb5]:2! [a4 e5 a5]:2! [f4 c5 f5]:2!',
        bat: { 1: { bumbo: 'X...............', prato: 'X...............', chimbal: '....x...x...x...' }, 2: ['virada', { prato: '........x.......' }] },
      },
      A: {
        ac: 'E5 | % | C | B7 | E5 | G | F7 | E5', rit: [RIFF('e2', 'g2', 'bb2', 'a2'), RIFF('e2', 'g2', 'b2', 'bb2'), RIFF('c3', 'e3', 'g3', 'f3'), RIFF('b2', 'a2', 'f#3', 'e3'), RIFF('e2', 'g2', 'bb2', 'a2'), RIFF('g2', 'b2', 'd3', 'c3'), RIFF('f2', 'a2', 'c3', 'b2'), 'e2:2! r:1 e2:1s g2:2! r:1 g2:1s a2:2! r:1 a2:1s b2:2 d3:2'].join(' | '),
        bx: [RIFF('e2', 'g2', 'bb2', 'a2'), RIFF('e2', 'g2', 'b2', 'bb2'), RIFF('c2', 'e2', 'g2', 'f2'), RIFF('b1', 'a1', 'f#2', 'e2'), RIFF('e2', 'g2', 'bb2', 'a2'), RIFF('g1', 'b1', 'd2', 'c2'), RIFF('f1', 'a1', 'c2', 'b1'), 'e2:2! r:1 e2:1s g2:2! r:1 g2:1s a2:2! r:1 a2:1s b2:2 d3:2'].join(' | '),
        mt: 'b4:3 bb4:1 b4:4 e5:6 r:2 | g5:3 f#5:1 e5:4 b4:6 r:2 | c5:3 b4:1 c5:4 e5:4 g5:4 | f#5:3 g5:1 a5:4 f#5:4 d#5:4 | b4:3 bb4:1 b4:4 e5:6 r:2 | b5:3 a5:1 g5:4 d5:6 r:2 | c6:3 b5:1 c6:4 a5:4 f5:4 | e5:6 r:10',
        gui: 'r:16 *4 | @5 b4:3 bb4:1 b4:4 <e5:6v r:2 | b5:3 a5:1 g5:4 <d5:6v r:2 | c6:3 b5:1 c6:4 a5:4 f5:4 | e5:6v r:2 @7 b5:1 d6 b5 a5 g5 e5 d5 b4', mt2: 'r:14 [e4 g4 b4]:2s | r:14 [e4 g4 b4]:2s | r:14 [e4 g4 c5]:2s | r:14 [d#4 f#4 b4]:2s | r:14 [e4 g4 b4]:2s | r:14 [d4 g4 b4]:2s | r:14 [eb4 a4 c5]:2s | r:8 [e4 a4 c#5]:2! r:2 [f#4 b4 d#5]:2! r:2', cor: '=................|%|%|%|x---------------|%|%|x-------........',
        bat: ['rock', { bumbo: 'X.xxX.x.X.xxX.x.', caixa: '....X.......X..o', chimbal: null, aberto: 'x...x...x...x...', '+1': { prato: 'X...............' }, '+5': { prato: 'X...............' }, 4: ['rock', { bumbo: 'X.xxX.x.X...X...', caixa: '....X.......XxXX' }], 8: { bumbo: 'X..xX..xX..xX.X.', caixa: '..X...X...X.XXXX', prato: 'X...............' } }],
      },
      B: {
        ac: 'Am | G | F | E7 | Am | C | F7 | B7', gui: '@9 a4:2 c5 e5 <a5:4 g5:2 e5 c5 | b4:2 d5 g5 <b5:4 a5:2 g5 d5 | c5:2 f5 a5 <c6:4 b5:2 a5 f5 | b5:2 g#5 e5 d5:4 e5:2 g#5 b5 | <c6:6v b5:2 a5:4 e5:4 | <e6:6v d6:2 c6:4 g5:4 | <eb6:6v c6:2 a5:4 c6:4 | <d#6:6v b5:2 f#5:4 r:4',
        rit: 'a2:2s a2:1s a2:1s a2:2s a2:1s a2:1s a2:2s a2:1s a2:1s c3:2 b2:2 | g2:2s g2:1s g2:1s g2:2s g2:1s g2:1s g2:2s g2:1s g2:1s b2:2 a2:2 | f2:2s f2:1s f2:1s f2:2s f2:1s f2:1s f2:2s f2:1s f2:1s a2:2 g2:2 | e2:2s e2:1s e2:1s e2:2s e2:1s e2:1s e2:2s e2:1s e2:1s g#2:2 b2:2 | a2:8 e3:8 | c3:8 g3:8 | f2:8 c3:8 | b2:3! b2:3! b2:2! b2:2s b2:2s b2:4',
        bx: '=1.111.111.111.5b|%|%|%|1.111.111.111.5b|%|%|1..1..1.1.1.1...', mt2: 'r:6 [a4 c5 e5]:2s r:8 | r:6 [g4 b4 d5]:2s r:8 | r:6 [f4 a4 c5]:2s r:8 | r:6 [g#4 b4 e5]:2s r:4 [g#4 b4 e5]:4 | [a4 c5 e5]:8 [a4 c5 e5]:6 r:2 | [g4 c5 e5]:8 [g4 c5 e5]:6 r:2 | [a4 c5 f5]:8 [a4 c5 f5]:6 r:2 | [a4 b4 f#5]:3! [a4 b4 f#5]:3! [a4 b4 f#5]:2! r:8', cor: '=x---------------',
        bat: ['rockrapido', { chimbal: null, conducao: 'x.x.x.x.x.x.x.x.', '+1': { prato: 'X...............' }, '+5': { prato: 'X...............' }, 4: ['rockrapido', { caixa: '..X...X...X.XXXX' }], 8: { bumbo: 'X..X..X.X.X.X.X.', caixa: 'X..X..X.44556789', prato: 'X...............' } }],
      },
      C: {
        ac: 'E5 | F5 | E5 | Bb5 | E5 | F5 | G5 A5 | Bb5 B5', rit: 'e2:6! r:4 e2:2s e2:2s e2:2s | f2:6! r:4 f2:2s f2:2s f2:2s | e2:6! r:4 e2:2s e2:2s e2:2s | bb2:6! r:4 bb2:2s bb2:2s bb2:2s | e2:6! r:4 e2:2s e2:2s e2:2s | f2:6! r:4 f2:2s f2:2s f2:2s | g2:2s g2 g2 g2 a2 a2 a2 a2 | bb2:2s bb2 bb2 bb2 b2 b2 b2 b2',
        bx: 'e2:6! r:4 e2:2s e2:2s e2:2s | f2:6! r:4 f2:2s f2:2s f2:2s | e2:6! r:4 e2:2s e2:2s e2:2s | bb1:6! r:4 bb1:2s bb1:2s bb1:2s | e2:6! r:4 e2:2s e2:2s e2:2s | f2:6! r:4 f2:2s f2:2s f2:2s | g2:2s g2 g2 g2 a2 a2 a2 a2 | bb2:2s bb2 bb2 bb2 b2 b2 b2 b2',
        mt: '@9 e4:6 f4:2 e4:4 b3:4 | c4:6 db4:2 c4:8 | e4:6 f4:2 g4:4 e4:4 | f4:6 gb4:2 f4:8 | e4:6 f4:2 e4:4 b4:4 | c5:6 db5:2 c5:8 | b4:4 d5:4 c#5:4 e5:4 | d5:4 f5:4 d#5:4 f#5:4', co: '[b4 e5]:16 | [c5 f5]:16 | [b4 e5]:16 | [bb4 f5]:16 | [b4 e5]:16 | [c5 f5]:16 | [d5 g5]:8 [e5 a5]:8 | [f5 bb5]:8 [f#5 b5]:8',
        gp: 'e3:16 | f3:16 | e3:16 | bb3:16 | e3:16 | f3:16 | r:16 | r:16', ti: 'e2:10 e2:2 e2:4 | f2:10 f2:2 f2:4 | e2:10 e2:2 e2:4 | bb1:10 bb1:2 bb1:4 | e2:10 e2:2 e2:4 | f2:10 f2:2 f2:4 | g2:4 g2 a2 a2 | bb1:4 bb1 b1 b1',
        bat: [{ bumbo: 'X.x.......X.X.X.', caixa: '........X.......', aberto: 'x...x...x...x...', '+1': { prato: 'X...............' }, '+3': { prato: 'x...............' }, '+5': { prato: 'X...............' }, 7: { bumbo: 'X.X.X.X.X.X.X.X.', caixa: '....X.......X...', aberto: 'x...x...x...x...' }, 8: { bumbo: 'XxXxXxXxXxXxXxXx', caixa: '4.4.5.5.66778899' } }],
      },
      D: {
        ac: 'Em6 | C#7 | F#m7(b5) B7 | Em6 | Em6 | C#7 | F#m7(b5) B7 | C7(#11) B7', mt: '@8 ' + T.mel({ tom: 'e4', modo: 'menor' }) + ' | ' + T.mel({ tom: 'e4', modo: 'menor', ate: 3 }) + ' | g5:3 f#5:3 e5:2 d#5:4 b4:4',
        gui: 'r:16 | r:12 g#5:1 b5 c#6 e6 | r:16 | r:8 b5:1 a5 g5 f#5 e5 d5 c#5 b4 | ' + T.mel({ tom: 'e5', modo: 'menor', ate: 3 }) + ' | g6:3 f#6:3 e6:2 d#6:4 b5:4', rit: 'e2:3 e2:3 e2:2 e2:4 g2:4 | c#3:3 c#3:3 c#3:2 c#3:4 g#2:4 | a2:3 a2:3 a2:2 b2:3 b2:3 b2:2 | e2:3 e2:3 e2:2 e2:2s g2:2 a2:2 b2:2 | e2:3 e2:3 e2:2 e2:4 g2:4 | c#3:3 c#3:3 c#3:2 c#3:4 g#2:4 | a2:3 a2:3 a2:2 b2:3 b2:3 b2:2 | c3:3! c3:3! c3:2! b2:4 b2:4',
        bx: 'e2:3 e2:3 b2:2 e2:2 g2 b2 g2 | c#2:3 c#2:3 g#2:2 c#2:2 f2 g#2 f2 | f#2:3 f#2:3 c2:2 b1:3 b1:3 a1:2 | e2:3 e2:3 b2:2 e2:2 g2 a2 b2 | e2:3 e2:3 b2:2 e2:2 g2 b2 g2 | c#2:3 c#2:3 g#2:2 c#2:2 f2 g#2 f2 | f#2:3 f#2:3 c2:2 b1:3 b1:3 a1:2 | c2:3! c2:3! c2:2! b1:4 b1:4', cor: '=x---------------|%|x-------........|x---------------|%|%|x-------........|........x-------',
        bat: ['rock', { bumbo: 'X..X..X.X..X..X.', chimbal: null, aberto: 'x...x...x...x...', '+1': { prato: 'X...............' }, '+3': { prato: 'x...............' }, '+5': { prato: 'X...............' }, 4: 'virada', 8: { bumbo: 'X..X..X.X...X...', caixa: 'X..X..X.X...XxXX', prato: 'X..X..X.........' } }],
      },
      E: {
        ac: 'Em | Am | D7 | G | C | F#m7(b5) | B7sus4 | B7',
        gui: '@9 e5:1 g5 b5 g5 e5 g5 b5 e6 b5 g5 e5 g5 b5:4 | e5:1 a5 c6 a5 e5 a5 c6 e6 c6 a5 e5 a5 c6:4 | d5:1 f#5 a5 f#5 d5 f#5 a5 c6 a5 f#5 d5 f#5 a5:4 | d5:1 g5 b5 g5 d5 g5 b5 d6 b5 g5 d5 g5 b5:4 | c6:3 b5:1 c6:4 e6:6 d6:2 | c6:2 a5:1 f#5:1 e5:2 c5:2 a5:6v r:2 | b5:2 e6:2 b5:1 a5 f#5 e5 b5:2 e6:2 f#6:4v | f#6:1 d#6 b5 a5 d#6 b5 a5 f#5 b5 a5 f#5 d#5 a5 f#5 d#5 b4',
        mt: 'r:16 *7 | r:8 [b4 d#5]:2! r:2 [b4 f#5]:2! r:2', mt2: '[g4 b4 e5]:2s r:4 [g4 b4 e5]:2s r:8 | [a4 c5 e5]:2s r:4 [a4 c5 e5]:2s r:8 | [f#4 a4 d5]:2s r:4 [f#4 a4 d5]:2s r:8 | [g4 b4 d5]:2s r:4 [g4 b4 d5]:2s r:8 | [g4 c5 e5]:6 r:2 [g4 c5 e5]:6 r:2 | [a4 c5 e5]:6 r:2 [a4 c5 e5]:6 r:2 | [e4 a4 b4]:16 | [d#4 a4 b4]:8 r:8',
        rit: 'e2:2s e2:1s e2:1s e2:2s e2:2 e2:2s e2:1s e2:1s g2:2 e2:2s | a2:2s a2:1s a2:1s a2:2s a2:2 a2:2s a2:1s a2:1s c3:2 a2:2s | d3:2s d3:1s d3:1s d3:2s d3:2 d3:2s d3:1s d3:1s c3:2 a2:2s | g2:2s g2:1s g2:1s g2:2s g2:2 g2:2s g2:1s g2:1s b2:2 g2:2s | c3:2s c3:1s c3:1s c3:2s c3:2 c3:2s c3:1s c3:1s e3:2 c3:2s | a2:2s a2:1s a2:1s a2:2s a2:2 a2:2s a2:1s a2:1s c3:2 a2:2s | b2:8! b2:8! | b2:3! b2:3! b2:2! b2:2s b2:2s b2:2s b2:2s',
        bx: '=1.111.111.111.5b|%|%|%|%|%|1.1.1.1.1.1.1.1.|1..1..1.1.1.1.1.', bat: ['rock', { bumbo: 'X.x.X.x.X.x.X.x.', chimbal: null, conducao: 'x.x.x.x.x.x.x.x.', '+1': { prato: 'X...............' }, '+5': { prato: 'X...............' }, 4: ['rock', { caixa: '....X.....x.XxXX' }], 7: { bumbo: 'X...X...X...X...', caixa: 'x...x...x.x.x.x.', prato: 'X...............' }, 8: ['rufo', { bumbo: 'X..X..X.X.X.X.X.' }] }],
      },
    },
    ordem: 'I [ A B C D E ]',
  };

  /* ---------------------------------------------------------
     FINAL 1 · HORA EXTRA: marcha de repartição, em dó menor. A 120 por minuto o tique-taque é um relógio
     de verdade (um segundo por par de batidas); máquina de escrever e carimbo fazem a bateria.
     A = a marcha empertigada (clarinete e fagote em oitavas); B = o órgão desce a escadaria (dó sib láb sol);
     C = o motivo da catraca gira e sobe uma terça a cada volta, com o relógio em dobro;
     D = o tema do Kinhu, menor, no trompete, enfrentando a catraca nos graves.
     --------------------------------------------------------- */
  const CAT = (tom, soma, ate) => SOM.catraca.mel({ tom, soma }).split('|').slice(0, ate || 2).join('|');
  M.final1 = {
    bpm: 120, humano: 0.6, vol: 1, eco: { passos: 4, volta: 0.36, filtro: 2600, vol: 0.5 },
    trilhas: {
      cla: { i: 'clarinete', vol: 0.85, pan: -0.12, eco: 0.3, mel: true },
      fg: { i: 'fagote', vol: 0.85, pan: 0.12, eco: 0.25, mel: true },
      org: { i: 'orgao', vol: 0.85, eco: 0.4, mel: true },
      mt: { i: 'metais', vol: 1, pan: 0.05, eco: 0.35, mel: true },
      tp: { i: 'trompete', vol: 0.95, pan: -0.05, eco: 0.38, mel: true },
      orp: { i: 'orgao', vol: 0.24, eco: 0.35, centro: 'f3', vozes: 3 },
      tu: { i: 'tuba', vol: 0.85, eco: 0.08 },
      pz: { i: 'pizz', vol: 0.5, pan: -0.3, eco: 0.2 },
      cor: { i: 'cordas', vol: 0.24, eco: 0.25, centro: 'g4', vozes: 4 },
      cor2: { i: 'cordas', vol: 0.42, pan: 0.25, eco: 0.35 },
      mt2: { i: 'metais', vol: 0.5, pan: 0.32, eco: 0.3 },
      co: { i: 'coro', vol: 0.45, eco: 0.4 },
      sn: { i: 'sinos', vol: 0.42, pan: 0.2, eco: 0.5 },
      ti: { i: 'timpano', vol: 0.68, eco: 0.25 },
      tir: { i: 'timpano', vol: 0.5, eco: 0.25, solto: false, r: 0.12 },
      gp: { i: 'golpe', vol: 0.6, eco: 0.3 },
      bat: { i: 'bateria', vol: 0.8, pecas: { tique: { vol: 1.1 }, taque: { vol: 1.1 }, tecla: { vol: 0.9 } } },
    },
    secoes: {
      I: { ac: 'C5 | %', orp: '[c2 g2]:16 | [c2 g2]:16', tu: 'c2:16 | c2:16', sn: 'c6:16 | r:16', fg: 'r:16 | ' + CAT('c3', 0, 1), cor2: '@2..6:32 c6:32', bat: [{ tique: 'x.......x.......', taque: '....x.......x...', 2: ['relogio', { carimbo: '....X.......X...', caixa: '............oxxX' }] }] },
      A: {
        ac: 'Cm | % | Fm6 | G7(b9) | Cm | Ab7 | Dm7(b5) G7 | Cm:10 G7:2 Cm:4',
        cla: 'c5:2s c5:1s c5:1s eb5:2s d5:2s c5:2s g4:2s c5:4 | eb5:2s eb5:1s eb5:1s g5:2s f5:2s eb5:6 r:2 | ab5:2s g5:1s ab5:1s c6:2s ab5:2s f5:2s d5:2s f5:4 | b4:2s d5:2s f5:2s ab5:2s g5:6 r:2 | c5:2s c5:1s c5:1s eb5:2s d5:2s c5:2s g5:2s c6:4 | c6:2s bb5:1s c6:1s gb5:2s f5:2s eb5:6 r:2 | d5:2s f5:2s ab5:2s c6:2s b5:2s g5:2s f5:2s d5:2s | c5:2! r:6 g5:2s b5:2s c6:2! r:2',
        fg: 'c4:2s c4:1s c4:1s eb4:2s d4:2s c4:2s g3:2s c4:4 | eb4:2s eb4:1s eb4:1s g4:2s f4:2s eb4:6 r:2 | ab4:2s g4:1s ab4:1s c4:2s ab4:2s f4:2s d4:2s f4:4 | b3:2s d4:2s f4:2s ab4:2s g4:6 r:2 | c4:2s c4:1s c4:1s eb4:2s d4:2s c4:2s g3:2s c4:4 | c4:2s bb3:1s c4:1s gb4:2s f4:2s eb4:6 r:2 | d4:2s f4:2s ab4:2s c4:2s b3:2s g3:2s f3:2s d3:2s | c4:2! r:6 g3:2s b3:2s c4:2! r:2',
        tu: 'c2:2 r:2 g1:2 r:2 c2:2 r:2 g1:2 r:2 | c2:2 r:2 g1:2 r:2 c2:2 r:2 eb2:2 r:2 | f2:2 r:2 c2:2 r:2 f2:2 r:2 ab2:2 r:2 | g2:2 r:2 d2:2 r:2 g2:2 f2:2 d2:2 b1:2 | c2:2 r:2 g1:2 r:2 c2:2 r:2 bb1:2 r:2 | ab1:2 r:2 eb2:2 r:2 ab2:2 r:2 gb2:2 r:2 | f2:2 r:2 d2:2 r:2 g2:2 r:2 g1:2 r:2 | c2:2! r:6 g2:2 g1:2 c2:2! r:2',
        pz: toca('..x...x...x...x.|..x...x...x...x.|..x...x...x...x.|..x...x...x.x.x.|..x...x...x...x.|..x...x...x...x.|..x...x...x...x.|x.......x.x.x...', 'g4 c5 eb5 | g4 c5 eb5 | ab4 c5 d5 | g4 b4 f5 | g4 c5 eb5 | gb4 c5 eb5 | f4 ab4 d5, f4 g4 b4 | g4 c5 eb5'),
        cor2: 'r:16 *4 | g5:8 f5:4 eb5:4 | eb5:8 gb5:8 | f5:8 d5:8 | eb5:4 r:12', bat: ['maquina', 'relogio', { bumbo: 'x.......x.......', tarol: '....x..o....x.oo', 4: ['relogio', { tecla: 'xxxxxxxxxxxx....', plim: '............X...', carimbo: '..............X.', bumbo: 'x.......x.......' }], 8: ['relogio', { carimbo: 'X...X.........X.', tecla: '........xxxx....', bumbo: 'X...........x...', caixa: '............x.X.' }] }],
      },
      B: {
        ac: 'Cm | Bb | Ab | G7 | Fm | Eb | Dm7(b5) | G7',
        org: 'c5:2 eb5 g5 c6 eb6:4 d6:2 c6 | bb4:2 d5 f5 bb5 d6:4 c6:2 bb5 | ab4:2 c5 eb5 ab5 c6:4 bb5:2 ab5 | g4:2 b4 d5 g5 b5:4 d6:2 f6 | ab5:6 c6:2 f6:4 eb6:2 c6 | g5:6 bb5:2 eb6:4 d6:2 bb5 | f5:6 ab5:2 d6:4 c6:2 ab5 | d6:6 b5:2 g5:6 r:2',
        orp: '=x---------------', cor: '=x---------------', cor2: 'r:16 *4 | [c5 f5]:16z | [bb4 eb5]:16z | [ab4 d5]:16z | [b4 f5]:8z [b4 g5]:8z', co: 'r:16 *4 | [f4 ab4 c5]:16 | [eb4 g4 bb4]:16 | [d4 f4 ab4]:16 | [d4 f4 b4]:16',
        tu: 'c2:6 c2:2 c2:4 g1:4 | bb1:6 bb1:2 bb1:4 f2:4 | ab1:6 ab1:2 ab1:4 eb2:4 | g1:6 g1:2 g1:4 b1:4 | f2:6 f2:2 f2:4 c2:4 | eb2:6 eb2:2 eb2:4 bb1:4 | d2:6 d2:2 ab2:4 d2:4 | g2:4 f2:4 d2:4 g1:4', ti: 'c2:12 g2:2 g2:2 | bb1:12 bb1:4 | ab2:12 ab2:4 | g2:12 g2:2 g2:2 | f2:12 f2:4 | eb2:12 eb2:4 | d2:12 d2:4 | r:16', tir: 'r:16 *7 | @4..8:16 g2:16z', sn: 'c6:16 | bb5:16 | c6:16 | b5:16 | c6:16 | bb5:16 | d6:16 | r:16',
        bat: ['relogio', { bumbo: 'X.....x.x.......', caixa: '....X.......X...', tarol: 'o.oxo.oxo.oxoxxx', '+1': { prato: 'X...............' }, '+5': { prato: 'X...............' }, 8: ['relogio', { bumbo: 'X...X...X...X...', caixa: '4.4.5.5.66778899' }] }],
      },
      C: {
        ac: 'C5 | % | Eb5 | % | Gb5 | % | Ab7 | G7',
        mt: CAT('c4', 0) + ' | ' + CAT('c4', 3) + ' | ' + CAT('c4', 6) + ' | eb5:4! c5:2 ab4:2 gb4:4 c5:4 | b4:2 d5 f5 g5 f5:4! b4:4!', org: '@4 ' + CAT('c5', 0) + ' | ' + CAT('c5', 3) + ' | ' + CAT('c4', 6) + ' | c5:16 | b4:16',
        fg: CAT('c3', 0) + ' | ' + CAT('c3', 3) + ' | ' + CAT('c3', 6) + ' | r:16 | r:16', cor2: '@4..8:128 [gb5 bb5]:16z | [gb5 bb5]:16z | [a5 db6]:16z | [a5 db6]:16z | [c6 e6]:16z | [c6 e6]:16z | [c6 eb6]:16z | [b5 f6]:16z',
        co: '[gb4 bb4]:16 | [gb4 bb4]:16 | [a4 db5]:16 | [a4 db5]:16 | [c5 e5]:16 | [c5 e5]:16 | [eb5 gb5]:16 | [d5 f5]:16', tu: 'c2:2s c2 c2 c2 c2 c2 c2 g1 | c2:2s c2 c2 c2 c2 c2 c2 d2 | eb2:2s eb2 eb2 eb2 eb2 eb2 eb2 bb1 | eb2:2s eb2 eb2 eb2 eb2 eb2 eb2 f2 | gb2:2s gb2 gb2 gb2 gb2 gb2 gb2 db2 | gb2:2s gb2 gb2 gb2 gb2 gb2 gb2 db2 | ab2:2s ab2 ab2 ab2 ab1 ab1 ab1 ab1 | g2:2s g2 g2 g2 g1 g1 g1 g1',
        gp: 'gb3:16 | r:16 | a3:16 | r:16 | c4:16 | r:16 | ab3:16 | g3:16', ti: 'r:4 c2:4! r:4 c2:4! | % | r:4 eb2:4! r:4 eb2:4! | % | r:4 gb2:4! r:4 gb2:4! | % | ab2:4 ab2:4 ab2:4 ab2:4 | g2:4 g2 g2 g2',
        bat: [{ tique: 'x...x...x...x...', taque: '..x...x...x...x.', carimbo: '....X.......X...', bumbo: 'X.x.....X.x.....', tarol: 'o.oo..ooo.oo..oo', '+1': { prato: 'X...............' }, '+3': { prato: 'X...............' }, '+5': { prato: 'X...............' }, 7: { tique: 'x.x.x.x.x.x.x.x.', taque: '.x.x.x.x.x.x.x.x', bumbo: 'X...X...X...X...', caixa: 'x...x...x.x.x.x.' }, 8: ['rufo', { tique: 'x.x.x.x.x.x.x.x.', taque: '.x.x.x.x.x.x.x.x', pratoinv: '........X.......' }] }],
      },
      D: {
        ac: 'Cm6 | A7 | Dm7(b5) G7 | Cm6 | Cm6 | A7 | Ab7 | G7', tp: '@8 ' + T.mel({ tom: 'c5', modo: 'menor', ate: 3 }) + ' | eb6:3 d6:3 c6:8 r:2 | ' + T.mel({ tom: 'c5', modo: 'menor', ate: 2 }) + ' | eb6:3 c6:3 ab5:2 gb5:4 c6:4 | b5:4 d6:4 g5:6 r:2',
        mt2: 'c4:3 eb4:3 g4:2 eb4:6 eb4:2 | c#4:3 e4:3 g4:2 e4:6 r:2 | f4:3 ab4:3 f4:2 f4:3 ab4:3 b4:2 | c5:3 a4:3 g4:8 r:2 | c4:3 eb4:3 g4:2 eb4:6 eb4:2 | c#4:3 e4:3 g4:2 e4:6 r:2 | [c4 eb4 gb4]:8! [c4 eb4 ab4]:8 | [b3 d4 f4]:8! [b3 f4 g4]:6 r:2', cor: '=x---------------|%|x-------........|x---------------|%|%|%|%',
        fg: 'r:8 a3:2s eb3:2s a3:4! | r:8 g3:2s c#3:2s g3:4! | r:16 | r:8 a3:2s eb3:2s a3:4! | r:8 a3:2s eb3:2s a3:4! | r:8 g3:2s c#3:2s g3:4! | r:8 gb3:2s c3:2s gb3:4! | r:8 f3:2s b2:2s f3:4!', tu: 'c2:4 g1:4 c2:4 eb2:4 | a1:4 e2:4 a1:4 c#2:4 | d2:4 ab2:4 g1:4 g2:4 | c2:4 g1:4 c2:4 bb1:4 | c2:4 g1:4 c2:4 eb2:4 | a1:4 e2:4 a1:4 g1:4 | ab1:4 eb2:4 ab1:4 c2:4 | g1:4 d2:4 g1:4 b1:4',
        co: 'r:16 *4 | [c5 eb5]:16 | [c#5 e5]:16 | [c5 eb5]:16 | [b4 d5]:16', ti: 'c2:8 c2:8 | a2:8 a2:8 | d2:8 g2:8 | c2:8 c2:4 c2:4 | c2:8 c2:8 | a2:8 a2:8 | ab2:4 ab2:4 ab2:4 ab2:4 | r:16', tir: 'r:16 *7 | @4..8:16 g2:16z', sn: 'r:16 *6 | eb6:8 c6:8 | b5:8 d6:8',
        bat: ['relogio', { bumbo: 'X.....x.X.....x.', caixa: '....X.......X..o', tarol: 'x.xxo.xxx.xxo.xx', '+1': { prato: 'X...............' }, '+5': { prato: 'X...............' }, 4: ['relogio', { bumbo: 'X.....x.X...x...', caixa: '....X...XxXxXXXX' }], 8: { tique: 'x...x...x...x...', taque: '..x...x...x...x.', bumbo: 'X...X...X...X...', caixa: '4.4.5.5.6.7.8.9.', carimbo: '............X.X.' } }],
      },
    },
    ordem: 'I [ A B C D ]',
  };

  /* ---------------------------------------------------------
     FINAL 2 · O ÚLTIMO MINUTO: coro, naipe e bateria de escola de samba inteira. Lá menor que vira lá maior.
     A = o canto do coro (menor, sobe de lá a si); B = trompetes abrem caminho até o mi;
     C = tema do Kinhu heroico em lá maior; D = o tema um andar acima, em dó, com todo mundo;
     E = a bateria para e só canta a arquibancada, com palmas; repique chama e tudo volta.
     --------------------------------------------------------- */
  M.final2 = {
    bpm: 138, ginga: 0.55, vol: 0.94, eco: { passos: 3, volta: 0.32, filtro: 3200, vol: 0.45 },
    trilhas: {
      co: { i: 'coro', vol: 1.05, eco: 0.38, a: 0.05, mel: true },
      tp: { i: 'trompete', vol: 0.92, pan: -0.1, eco: 0.34, mel: true },
      mt: { i: 'metais', vol: 1.1, pan: 0.08, eco: 0.3, mel: true },
      mt2: { i: 'metais', vol: 0.52, pan: 0.32, eco: 0.28 },
      tr: { i: 'trompa', vol: 0.6, pan: -0.28, eco: 0.35 },
      cor: { i: 'cordas', vol: 0.2, eco: 0.2, centro: 'b4', vozes: 4 },
      cor2: { i: 'cordas', vol: 0.36, pan: 0.2, eco: 0.35, a: 0.05 },
      coh: { i: 'coro', vol: 0.24, eco: 0.3, centro: 'c4', vozes: 3 },
      cav: { i: 'cavaco', vol: 0.3, pan: -0.42, eco: 0.08, centro: 'd5', rasg: 9, vozes: 3 },
      bx: { i: 'slap', vol: 0.85, eco: 0 },
      gp: { i: 'golpe', vol: 0.62, eco: 0.3 },
      ti: { i: 'timpano', vol: 0.6, eco: 0.22 },
      sn: { i: 'sinos', vol: 0.36, pan: 0.25, eco: 0.45 },
      bat: { i: 'bateria', vol: 0.84 },
    },
    secoes: {
      I: {
        ac: 'Am | Am:3 G:3 E7:10 | F | E7', gp: 'a3:16! | a3:3 g3:3 e3:10 | f3:16 | e3:16', ti: 'a2:16 | a2:3 g2:3 e2:10 | f2:8 f2:4 f2:4 | e2:4 e2 e2 e2', co: 'r:16 | r:16 | a4:3 a4:3 c5:2 f5:6 d5:2 | d5:3 b4:3 d5:2 e5:8', sn: 'a5:16 | r:16 | a5:16 | b5:16', mt: 'r:16 | [a4 c5 e5]:3! [g4 b4 d5]:3! [e4 g#4 b4]:6! r:4 | r:16 | r:16', cor: '=................|%|x---------------|%',
        bx: 'a2:16 | a2:3 g2:3 e2:6 r:4 | f2:3 f2:3 c3:2 f2:3 a2:3 f2:2 | e2:3 e2:3 b2:2 e2:2 d2:2 b1:2 g#1:2', bat: { 1: 'chamada', 2: { bumbo: 'X..X..X.........', surdo: 'X..X..X.........', prato: 'X.....X.........', repique: '..........X.xxXX', tarol: '............xxXX' }, 3: ['batucada', { prato: 'X...............' }], 4: ['virada', { surdo: '....X.......X...' }] },
      },
      A: {
        ac: 'Am | F | G7 | Em7 | F | Dm7 | E7sus4 | E7',
        co: 'a4:3 a4:3 c5:2 e5:6 d5:2 | c5:3 d5:3 c5:2 a4:6 r:2 | b4:3 b4:3 d5:2 g5:6 f5:2 | e5:3 d5:3 b4:2 e5:6 r:2 | a4:3 c5:3 f5:2 a5:6 g5:2 | f5:3 e5:3 d5:2 a5:6 r:2 | b5:6 a5:2 b5:4 a5:4 | g#5:8 r:8',
        tr: 'a3:3 a3:3 c4:2 e4:6 d4:2 | c4:3 d4:3 c4:2 a3:6 r:2 | b3:3 b3:3 d4:2 g4:6 f4:2 | e4:3 d4:3 b3:2 e4:6 r:2 | a3:3 c4:3 f4:2 a4:6 g4:2 | f4:3 a3:3 d4:2 a4:6 r:2 | b4:6 a4:2 b4:4 a4:4 | g#4:8 r:8', tp: 'r:16 *7 | r:8 e5:2! e5:1 e5 g#5:2 b5:2',
        mt2: 'r:16 | r:10 [f4 a4 c5]:2s [f4 a4 c5]:4 | r:16 | r:10 [g4 b4 d5]:2s [g4 b4 e5]:4 | r:16 | r:10 [f4 a4 d5]:2s [f4 a4 d5]:4 | [e4 a4 b4]:3! [e4 a4 b4]:3! [e4 a4 b4]:2 r:8 | [e4 g#4 b4]:3! [e4 g#4 b4]:3! [e4 g#4 d5]:2! r:8', cor: '=x---------------', cor2: 'e5:16 | f5:8 a5:8 | d5:8 f5:8 | g5:16 | c6:16 | a5:8 f5:8 | e5:16 | d5:8 b4:8',
        bx: 'a2:3 a2:3 e2:2 a2:3 c3:3 a2:2 | f2:3 f2:3 c3:2 f2:3 a2:3 f2:2 | g2:3 g2:3 d3:2 g2:3 b2:3 g2:2 | e2:3 e2:3 b2:2 e2:3 g2:3 e2:2 | f2:3 f2:3 c3:2 f2:3 a2:3 f2:2 | d2:3 d2:3 a2:2 d3:3 c3:3 a2:2 | e2:3 e2:3 b2:2 e2:3 e2:3 b2:2 | e2:3 e2:3 e2:2 e2:2 f#2:2 g#2:2 e2:2',
        bat: ['batucada', { bumbo: 'x..xo..xx..xo..x', '+1': { prato: 'X...............' }, '+5': { prato: 'x...............' }, 4: ['batucada', { repique: '..x.x.x...x.xxXX' }], 8: ['paradinha', { prato: 'X...............' }] }],
      },
      B: {
        ac: 'F | G7/F | Em7 | Am7 | Dm7 | G7 | Bm7(b5) | E7',
        tp: 'c5:3 f5:3 a5:2 c6:6 a5:2 | b5:3 a5:3 g5:2 d5:6 r:2 | b4:3 e5:3 g5:2 b5:6 g5:2 | a5:3 g5:3 e5:2 c5:6 r:2 | d5:3 f5:3 a5:2 d6:6 c6:2 | b5:3 a5:3 b5:2 d6:6 r:2 | d6:4 b5:4 a5:4 f5:4 | e5:2! e5:1 e5 g#5:2! g#5:1 g#5 b5:2! b5:1 b5 d6:4!',
        co: '@4 [a4 c5]:16 | [b4 d5]:16 | [g4 b4]:16 | [a4 c5]:16 | [a4 d5]:16 | [b4 d5]:16 | [a4 d5]:16 | [g#4 b4]:12 r:4', mt2: 'r:8 c4:2 f4:2 a4:4 | r:8 d4:2 g4:2 b4:4 | r:8 e4:2 g4:2 b4:4 | r:8 e4:2 a4:2 c5:4 | r:8 d4:2 f4:2 a4:4 | r:8 d4:2 g4:2 b4:4 | [f4 a4 d5]:16 | [e4 g#4 d5]:8 [g#4 b4 e5]:8', cor2: 'a5:8 c6:8 | b5:16 | g5:16 | c6:8 a5:8 | f5:8 a5:8 | g5:8 b5:8 | f5:16 | e5:16',
        cav: '=X.x.Xx.X.x.X.xX.', bx: 'f2:3 f2:3 c3:2 a2:3 f2:3 a2:2 | f2:3 f2:3 d3:2 b2:3 g2:3 f2:2 | e2:3 e2:3 b2:2 g2:3 e2:3 b2:2 | a2:3 a2:3 e2:2 c3:3 a2:3 e2:2 | d2:3 d2:3 a2:2 f2:3 d2:3 f2:2 | g2:3 g2:3 d3:2 b2:3 g2:3 a2:2 | b2:3 b2:3 f2:2 d3:3 b2:3 f2:2 | e2:3 e2:3 e2:2 e2:2 f#2:2 g#2:2 b2:2',
        bat: ['enredo', { repique: '..x...xx..x...xx', '+1': { prato: 'X...............' }, '+5': { prato: 'X...............' }, 8: ['rufo', { surdo: 'X...X...X.X.X.X.', repique: 'X...X...X.X.XXXX', pratoinv: '........X.......' }] }],
      },
      C: {
        ac: 'A6 | F#7 | Bm7 Bm7/E | A6 | A6 | F#7 | Bm7 Bm7/E | A6 G7', mt: T.mel({ tom: 'a4' }) + ' | ' + T.mel({ tom: 'a4', modo: 'samba', ate: 3 }) + ' | c#6:3 b5:3 a5:4 g5:2 b5:2 d6:2', tp: '@6 ' + T.mel({ tom: 'a4' }) + ' | ' + T.mel({ tom: 'a4', modo: 'samba', ate: 3 }) + ' | c#6:3 b5:3 a5:4 g5:2 b5:2 d6:2',
        co: '@4 [a4 c#5 e5]:16 | [a#4 c#5 e5]:16 | [b4 d5]:8 [a4 d5]:8 | [a4 c#5]:16 | [a4 c#5 e5]:16 | [a#4 c#5 e5]:16 | [b4 d5]:8 [a4 d5]:8 | [a4 c#5]:8 [g4 b4 d5]:8', mt2: 'a4:3 c#5:3 e5:2 c#5:6 c#5:2 | a#4:3 c#5:3 e5:2 c#5:6 r:2 | d5:3 b4:3 f#4:2 d5:3 b4:3 e5:2 | a4:3 f#4:3 e4:6 r:4 | a4:3 c#5:3 e5:1 c#5:7 c#5:2 | a#4:3 c#5:3 e5:1 c#5:7 r:2 | d5:3 b4:3 f#4:1 d5:4 b4:3 e5:2 | a4:3 f#4:3 e4:4 d4:2 g4:2 b4:2',
        cor2: 'e5:8 a5:8 | a#5:8 f#5:8 | f#5:8 e5:8 | c#6:8 a5:8 | e5:8 a5:8 | a#5:8 c#6:8 | f#5:8 e5:8 | e5:8 d6:8', cav: '=X.x.Xx.X.x.X.xX.', bx: 'a2:3 a2:3 e2:2 c#3:3 a2:3 e2:2 | f#2:3 f#2:3 c#3:2 a#2:3 f#2:3 a#2:2 | b2:3 b2:3 f#2:2 e2:3 e2:3 g#2:2 | a2:3 a2:3 e2:2 a2:2 g#2:2 f#2:2 e2:2 | a2:3 a2:3 e2:2 c#3:3 a2:3 e2:2 | f#2:3 f#2:3 c#3:2 a#2:3 f#2:3 a#2:2 | b2:3 b2:3 f#2:2 e2:3 e2:3 g#2:2 | a2:3 a2:3 e2:2 g2:2 g2:2 a2:2 b2:2',
        bat: ['enredo', { repique: '..x...xx..x...xx', '+1': { prato: 'X...............' }, '+5': { prato: 'X...............' }, 4: ['enredo', { repique: '..x...xx..xxxxXX', caixa: '....x.......xxXX' }], 8: 'virada' }],
      },
      D: {
        ac: 'C6 | A7 | Dm7 Dm7/G | C6 | F | Fm6 | C/G | E7', mt: '@8 ' + T.mel({ tom: 'c5' }) + ' | a5:6 g5:2 f5:4 a5:4 | ab5:6 f5:2 d5:4 f5:4 | e5:3 g5:3 c6:2 e6:6 d6:2 | b5:6 d6:2 e6:4 r:4', tp: '@6 ' + T.mel({ tom: 'c5' }) + ' | c6:6 c6:2 a5:4 c6:4 | c6:6 bb5:2 ab5:4 f5:4 | e5:3 g5:3 c6:2 e6:6 d6:2 | b5:6 d6:2 e6:4 r:4',
        co: '@5 ' + T.mel({ tom: 'c4' }) + ' | [c5 f5]:8 [a4 c5]:8 | [c5 f5]:8 [ab4 d5]:8 | [c5 e5]:8 [c5 g5]:8 | [b4 e5]:8 [b4 g#5]:4 r:4', coh: '=x---------------|%|x-------x-------|x---------------|%|%|%|%', mt2: 'c5:3 e5:3 g5:2 e5:6 e5:2 | c#5:3 e5:3 g5:2 e5:6 r:2 | a4:3 f5:3 d5:2 d5:3 f5:3 a4:2 | g4:3 e4:3 c5:8 r:2 | f4:4 a4:4 c5:8 | f4:4 ab4:4 c5:8 | g4:4 c5:4 e5:8 | g#4:4 b4:4 e5:4 r:4',
        cor2: 'g6:8 e6:8 | e6:8 c#6:8 | d6:16 | g6:16 | a6:8 f6:8 | ab6:8 f6:8 | g6:16 | e6:8 g#6:8', sn: 'e6:16 | e6:16 | d6:16 | c6:16 | f6:16 | f6:16 | e6:16 | b5:16', cav: '=X.x.Xx.X.x.X.xX.', bx: 'c3:3 c3:3 g2:2 e3:3 c3:3 g2:2 | a2:3 a2:3 e2:2 c#3:3 a2:3 c#3:2 | d3:3 d3:3 a2:2 g2:3 g2:3 d3:2 | c3:3 c3:3 g2:2 c3:2 g2:2 a2:2 g2:2 | f2:3 f2:3 c3:2 a2:3 f2:3 c3:2 | f2:3 f2:3 c3:2 ab2:3 f2:3 c3:2 | g2:3 g2:3 e2:2 g2:3 c3:3 g2:2 | e2:3 e2:3 b2:2 e2:4 r:4',
        bat: ['enredo', { repique: '..x...xx..x...xx', palmas: '....x.......x...', '+1': { prato: 'X...............' }, '+3': { prato: 'x...............' }, '+5': { prato: 'X...............' }, '+7': { prato: 'x...............' }, 4: ['enredo', { repique: 'x.xxx.xxx.xxxxXX', caixa: '....x.......xxXX' }], 8: { bumbo: 'X..X..X.X.......', surdo: 'X..X..X.X.......', caixa: 'X..X..X.X.......', repique: 'X..X..X.X.......', prato: 'X.......X.......', chimbal: '................' } }],
      },
      E: {
        ac: 'Am | % | F | G7 | Am | % | F | E7', co: '@7 a4:2s a4:1s c5:3 a4:2s e5:2 d5:1 c5:3 r:2 | r:2 c5:2s d5:1s e5:3 c5:2s a4:4 r:2 | a4:2s a4:1s c5:3 a4:2s f5:2 e5:1 c5:3 r:2 | r:2 d5:2s d5:1s f5:3 d5:2s b4:4 r:2 | [a4 e5]:2s [a4 e5]:1s [c5 e5]:3 [a4 e5]:2s [e5 a5]:2 [d5 g5]:1 [c5 e5]:3 r:2 | r:2 [c5 e5]:2s [d5 g5]:1s [e5 a5]:3 [c5 e5]:2s [a4 e5]:4 r:2 | [a4 f5]:2s [a4 f5]:1s [c5 f5]:3 [a4 f5]:2s [f5 a5]:2 [e5 g5]:1 [c5 f5]:3 r:2 | [b4 e5]:4! [d5 g#5]:4! [e5 b5]:6 r:2',
        mt2: 'r:16 *4 | r:12 [a3 e4]:4 | [a3 e4]:4 r:12 | r:12 [a3 f4]:4 | [g#3 e4]:3! [g#3 e4]:3! [b3 e4]:2! [d4 g#4]:8', bx: 'r:16 *4 | a2:3 a2:3 a2:2 r:8 | a2:3 a2:3 a2:2 r:4 g2:2 e2:2 | f2:3 f2:3 f2:2 r:8 | e2:2 e2 e2 e2 e2 f#2 g#2 b2', ti: 'r:16 *4 | a2:8 r:8 | a2:8 r:8 | f2:8 r:8 | e2:4 e2 e2 e2',
        bat: [{ surdo: '....X.......X...', surdo2: 'X.......X.......', palmas: '....X.......X..x', tamborim: '................', '5-7': { surdo: '....X.......X...', surdo2: 'X.......X.......', palmas: '....X.......X..x', repique: '..x...x...x...x.', ganza: 'XooxXooxXooxXoox', tamborim: 'x.x.xx.x.x.x.xx.' }, 8: ['rufo', { repique: 'X.xXx.X.xXx.XxXx', surdo: 'X...X...X.X.XXXX', pratoinv: '........X.......' }], '+1': { prato: 'X...............' } }],
      },
    },
    ordem: 'I [ A B C D E ]',
  };

  /* ---------------------------------------------------------
     TENSÃO: suspense curto em laço, para as cenas entre as fases. Tom de ré menor que não para quieto:
     A = pizzicato na ponta dos pés; o clarinete pergunta (1 b3 b5 4) e o acorde escorrega de terça maior
         em terça maior (Dm Bbm F#m), sem chão; B = o Kinhu passa de fininho: o tema em menor, na surdina,
         só com a pergunta, e a catraca responde lá embaixo (fagote e piano); C = o baixo desce de meio em
         meio tom enquanto as cordas sobem; no último compasso tudo corta e só fica o relógio.
     --------------------------------------------------------- */
  M.tensao = {
    bpm: 104, humano: 0.8, vol: 1.08, eco: { passos: 3, volta: 0.4, filtro: 2300, vol: 0.5 },
    trilhas: {
      cla: { i: 'clarinete', vol: 0.95, pan: -0.1, eco: 0.42, mel: true },
      cl: { i: 'cordas', vol: 0.95, pan: 0.08, eco: 0.4, a: 0.08, mel: true },
      pz: { i: 'pizz', vol: 0.62, pan: 0.2, eco: 0.25, base: 'd3' },
      fg: { i: 'fagote', vol: 0.5, pan: 0.32, eco: 0.35 },
      vb: { i: 'vibrafone', vol: 0.42, pan: -0.38, eco: 0.5 },
      tm: { i: 'cordas', vol: 0.3, pan: -0.2, eco: 0.35, a: 0.03, r: 0.1 },
      cb: { i: 'cordas', vol: 0.5, pan: 0.1, eco: 0.15, a: 0.1 },
      uu: { i: 'coruu', vol: 0.34, eco: 0.4 },
      bx: { i: 'baixo', vol: 0.8, eco: 0 },
      sd: { i: 'surdina', vol: 0.9, pan: 0.06, eco: 0.42, mel: true },
      pn: { i: 'piano', vol: 0.5, pan: 0.25, eco: 0.35 },
      vbc: { i: 'vibrafone', vol: 0.24, pan: -0.38, eco: 0.4, centro: 'd4', vozes: 3 },
      mt: { i: 'metais', vol: 0.36, pan: 0.28, eco: 0.3 },
      tir: { i: 'timpano', vol: 0.5, eco: 0.3, solto: false, r: 0.12 },
      bat: { i: 'bateria', vol: 0.75, pecas: { surdo: { vol: 0.8 } } },
    },
    secoes: {
      A: {
        ac: 'Dm7(b5) | Dm | Bbm7(b5) | Bbm | F#m7(b5) | F#m | Em7(b5) | A7(b9)',
        cla: 'r:4 d4:2s f4:2s ab4:4 g4:4~ | g4:2 f4:2 e4:6 r:6 | r:4 bb3:2s db4:2s e4:4 eb4:4~ | eb4:2 f4:2 gb4:3 f4:3 db4:4 r:2 | r:2 c5:2s a4:2s f#4:2s e5:4 d5:4~ | d5:2 c#5:2 a4:3 g#4:3 f#4:4 r:2 | r:4 e4:2s g4:2s bb4:2s d5:4 e5:2~ | e5:3 d5:1 c#5:4 bb4:3 g4:3 e4:2',
        pz: '=1...5...3...5...|1...5...3...2...|1...5...3...5...|1...5...3...2...|1.5.3.5.8.5.3.5.|1.5.3.5.8.5.3.2.|1.5.3.5.7.5.3.5.|1.3.5.7.9.7.5.3.', vb: 'r:16 | r:10 a5:2 d6:4 | r:16 | r:10 f5:2 bb5:4 | r:16 | r:10 c#6:2 f#6:4 | r:16 | r:16',
        fg: 'r:16 | r:8 d3:2s f3:2s a3:2s g3:2 | r:16 | r:8 bb2:2s e3:2s b2:4 | r:16 | r:8 f#2:2s a2:2s c#3:2s b2:2 | r:16 | r:8 a2:2s c#3:2s e3:2s g3:2', tm: 'r:16 *4 | @2..6:64 [a5 c#6]:16z | [a5 c#6]:16z | [bb5 d6]:16z | [bb5 c#6]:12z r:4',
        bx: 'd2:3 d2:5s r:8 | d2:3 d2:5s r:4 c2:4 | bb1:3 bb1:5s r:8 | bb1:3 bb1:5s r:4 g#1:4 | f#1:3 f#1:5s r:8 | f#1:3 f#1:5s r:8 | e2:3 e2:5s r:8 | a1:3 a1:5s c#2:4 a1:4', bat: { surdo: 'x..o............', tique: 'x.......x.......', taque: '....x.......x...', '5-8': { surdo: 'x..o....x..o....', tique: 'x.......x.......', taque: '....x.......x...', conducao: '....o..o....o..o' } },
      },
      B: {
        ac: 'Gm6 | E7 | Am7(b5) | % | Fm6 | D7 | Bb7 | A7(b9)',
        sd: T.mel({ tom: 'g4', modo: 'menor', ate: 2 }) + ' | r:16 | r:12 c5:1s eb5:1s a5:2s | ' + T.mel({ tom: 'f4', modo: 'menor', ate: 2 }) + ' | f5:3 d5:3 ab4:2 g4:6 r:2 | g4:3 bb4:3 c#5:2 e5:6v r:2',
        fg: '@7 r:16 | r:8 e3:2s g#3:2s d3:2s r:2 | ' + SOM.catraca.mel({ tom: 'a2' }) + ' | r:16 | r:8 d3:2s f#3:2s c3:2s r:2 | r:8 bb2:2s d3:2s ab3:2s f3:2 | r:8 a2:2s c#3:2s e3:2s g3:2',
        pn: '@6 r:16 | r:16 | ' + SOM.catraca.mel({ tom: 'a1' }) + ' | r:16 *4', pz: '=1..5..8.1..5..3.', vbc: '=..x...x...x..x..|%|................|%|..x...x...x..x..|%|%|x...............',
        bx: 'g2:3 g2:3s r:4 g2:2 d2:2 f2:2 | g#2:3 g#2:3s r:4 g#2:2 e2:2 g#2:2 | a1:3 a1:3s r:10 | a1:3 a1:3s r:6 a1:2 g1:2 | f2:3 f2:3s r:4 f2:2 c2:2 e2:2 | f#2:3 f#2:3s r:4 f#2:2 d2:2 a1:2 | bb1:3 bb1:3s r:4 bb1:2 f2:2 bb1:2 | a1:3 a1:3s r:4 a1:2 b1:2 c#2:2',
        bat: { surdo: 'x..o....x..o....', tique: 'x...x...x...x...', taque: '..x...x...x...x.', caixeta: '......x.......x.', '3-4': { surdo: 'x...............', tique: 'x...x...x...x...', taque: '..x...x...x...x.' }, 8: { surdo: 'x..o....x..o....', tique: 'x...x...x...x...', taque: '..x...x...x...x.', pratoinv: '........o.......' } },
      },
      C: {
        ac: 'Dm | Dm/C | Bm7(b5) | Bbm | Dm/A | G#dim | Gm6 | A7(b9)',
        cl: '@5..9:120 d4:4 f4:4 a4:6 g#4:2 | a4:6 c5:2 a4:4 f4:4 | d4:4 f4:4 b4:6 a4:2 | bb4:6 db5:2 bb4:4 f4:4 | d5:3 f5:3 a5:4 g#5:2 a5:2 f5:2 | g#5:3 f5:3 d5:2 b5:6 a5:2 | bb5:3 g5:3 e5:2 bb5:3 c6:3 d6:2 | c#6:6! r:10',
        fg: 'r:16 | r:8 d3:2s f3:2s a3:2s g3:2s | r:16 | r:8 bb2:2s db3:2s f3:2s eb3:2s | r:16 | r:8 b2:2s d3:2s f3:2s g#3:2s | r:16 | r:16',
        mt: 'r:16 *4 | r:8 [a3 d4]:3! [a3 d4]:3! r:2 | r:8 [b3 d4]:3! [b3 d4]:3! r:2 | @5..9:16 [bb3 d4]:3! [bb3 d4]:3! [bb3 e4]:2! [bb3 d4]:3! [bb3 d4]:3! [bb3 e4]:2! | [g3 c#4]:3! r:13',
        pz: '=1.5.8.5.3.5.8.5.|1.5.8.5.3.5.8.5.|1.5.8.5.3.5.8.5.|1.5.8.5.3.5.8.5.|1.5.8.5.3.5.8.5.|1.5.8.5.3.5.8.5.|1.5.8.5.3.5.8.5.|1...............', uu: '[f3 a3 d4]:16 | [f3 a3 d4]:16 | [f3 a3 d4]:16 | [f3 bb3 db4]:16 | [f3 a3 d4]:16 | [f3 b3 d4]:16 | [g3 bb3 e4]:16 | [g3 c#4 e4]:6 r:10',
        cb: 'd2:16 | c2:16 | b1:16 | bb1:16 | a1:16 | g#1:16 | g1:16 | a1:6! r:10', bx: 'd2:3 d2:3s d2:2s d2:3 d2:3s d2:2s | c2:3 c2:3s c2:2s c2:3 c2:3s c2:2s | b1:3 b1:3s b1:2s b1:3 b1:3s b1:2s | bb1:3 bb1:3s bb1:2s bb1:3 bb1:3s bb1:2s | a1:3 a1:3s a1:2s a1:3 a1:3s a1:2s | g#1:3 g#1:3s g#1:2s g#1:3 g#1:3s g#1:2s | g1:2 g1 g1 g1 g1 g1 g1 g1 | a1:4! r:12',
        tir: 'r:16 *6 | @2..8:16 g2:16z | a2:2! r:14', bat: [{ surdo: 'x..o....x..o....', tique: 'x.......x.......', taque: '....x.......x...', conducao: 'x..ox..ox..ox..o', '5-6': { surdo: 'x..x..o.x..x..o.', tique: 'x...x...x...x...', taque: '..x...x...x...x.', conducao: 'x.oxx.oxx.oxx.ox' }, 7: { surdo: 'x.x.x.x.x.x.x.x.', tique: 'x.x.x.x.x.x.x.x.', taque: '.x.x.x.x.x.x.x.x', caixa: '2.2.3.3.44455667' }, 8: { bumbo: 'X...............', prato: 'x...............', tique: '........X.......', taque: '............X...' } }],
      },
    },
    ordem: '[ A B C ]',
  };

  /* ---------------------------------------------------------
     CALMA: valsa carinhosa, para a Farofa e a Dona Vera. Violão, flauta, clarinete e cordas, em fá.
     A = a flauta abre os braços (sexta, sexta, oitava); A2 = o clarinete conversa com ela;
     B = tema do Kinhu em valsa, em sib; C = as cordas levam para réb (um cobertor) e devolvem para casa.
     --------------------------------------------------------- */
  M.calma = {
    bpm: 94, compasso: 12, humano: 1.4, vol: 1.08, eco: { passos: 4, volta: 0.3, filtro: 2800, vol: 0.45 },
    trilhas: {
      fl: { i: 'flauta', vol: 0.9, pan: 0.08, eco: 0.4, mel: true },
      cla: { i: 'clarinete', vol: 0.8, pan: -0.12, eco: 0.35, mel: true },
      cl: { i: 'cordas', vol: 0.72, pan: 0.05, eco: 0.35, a: 0.09, mel: true },
      vio: { i: 'violao', vol: 0.74, pan: -0.25, eco: 0.2 },
      vb: { i: 'vibrafone', vol: 0.42, pan: 0.35, eco: 0.45 },
      cor: { i: 'cordas', vol: 0.23, eco: 0.3, centro: 'a3', vozes: 3 },
      cor2: { i: 'cordas', vol: 0.36, pan: 0.2, eco: 0.35, a: 0.1 },
      bx: { i: 'baixo', vol: 0.8, eco: 0.05 },
      bat: { i: 'bateria', vol: 0.6 },
    },
    secoes: {
      I: { ac: 'F7M | C7sus4', vio: 'f3:2 a3 c4 e4 c4 a3 | f3:2 bb3 c4 g4 c4 bb3', vb: 'r:6 a5:2 g5 e5 | f5:12', bx: 'f2:12 | c2:12', fl: 'r:12 | r:12' },
      A: {
        ac: 'F7M | Dm7 | Gm7 | C7 | Am7(b5) | D7 | Gm7 C7 | F6',
        fl: 'c5:4 a5:6 g5:2 | f5:4 e5:2 f5:2 a5:4 | bb4:4 g5:6 f5:2 | e5:4 d5:2 e5:2 g5:4 | c5:4 c6:6 a5:2 | f#5:4 a5:2 c6:2 d6:4v | d6:4 bb5:2 g5:2 e5:4 | f5:8v r:4',
        vio: 'f3:2 c4 e4 a4 e4 c4 | d3:2 a3 c4 f4 c4 a3 | g3:2 bb3 d4 f4 d4 bb3 | c3:2 g3 bb3 e4 bb3 g3 | a3:2 c4 eb4 g4 eb4 c4 | d3:2 a3 c4 f#4 c4 a3 | g3:2 bb3 f4 bb3 e4 bb3 | f3:2 a3 d4 f4 d4 a3',
        cor: '=............*4|x-----------|%|x-----x-----|x-----------', bx: 'f2:8 c2:4 | d2:8 a2:4 | g2:8 d2:4 | c2:8 g2:4 | a2:8 eb2:4 | d2:8 a2:4 | g2:6 c2:6 | f2:8 c2:4', bat: { platinela: '....o...o...', surdom: 'o...........' },
      },
      A2: {
        ac: 'F6 | A7(b9)/E | Dm7 | Bbm6 | F/C | D7 | Gm7 C7 | F6',
        cla: 'c5:2 f5:2 a5:4 c6:4 | bb5:4 a5:2 g5:2 c#5:4 | d5:4 f5:4 a5:4 | g5:4 f5:2 db5:2 bb4:4 | r:12 | r:12 | bb4:4 a4:2 bb4:4 c5:2 | a4:8 r:4',
        fl: 'r:12 | r:12 | r:12 | r:4 db6:6v c6:2 | a5:4 c6:2 a5:2 f5:4 | c5:4 f#5:4 a5:4 | bb5:4 a5:2 g5:2 d5:2 e5:2 | f5:10v r:2',
        vio: 'f3:2 c4 d4 a4 d4 c4 | e3:2 bb3 c#4 g4 c#4 bb3 | d3:2 a3 c4 f4 c4 a3 | db3:2 g3 bb3 f4 bb3 g3 | c3:2 a3 c4 f4 c4 a3 | d3:2 a3 c4 f#4 c4 a3 | g3:2 bb3 f4 bb3 e4 bb3 | f3:2 a3 d4 f4 d4 a3',
        cor: '=x-----------|%|%|%|%|%|x-----x-----|x-----------', cor2: 'r:12 *4 | c5:12 | c5:12 | d5:6 e5:6 | f5:12', vb: 'r:12 *7 | r:4 a5:2 c6 d6 f6', bx: 'f2:8 c2:4 | e2:8 c#2:4 | d2:8 a2:4 | db2:8 f2:4 | c2:8 f2:4 | d2:8 f#2:4 | g2:6 c2:6 | f2:8 a2:4', bat: { platinela: '....o...o...', surdom: 'o...........' },
      },
      B: {
        ac: 'Bb6 | Bb6/D | G7/B | G7 | Cm7 | F7:4 F7sus4:4 F7:4 | Bb6 | C7sus4 C7', cla: T.mel({ tom: 'bb4', modo: 'valsa', ate: 6 }) + ' | d6:8 c6:4 | bb5:4 r:8', fl: 'r:12 *3 | r:4 b5:2 d6:2 f6:4 | r:12 | r:12 | r:12 | r:6 g5:2 bb5:2 g5:2',
        vio: 'bb2:2 f3 d4 g4 d4 f3 | d3:2 f3 bb3 g4 bb3 f3 | b2:2 g3 d4 f4 d4 g3 | g3:2 b3 d4 f4 d4 b3 | c3:2 g3 bb3 eb4 bb3 g3 | f3:2 a3 eb4 bb3 c4 eb4 | bb2:2 f3 d4 g4 d4 f3 | c3:2 g3 f4 e4 bb3 g3', vb: 'f5:2 d5:2 r:8 | r:12 | f5:2 d5:2 r:8 | r:12 | eb5:2 g5:2 r:8 | r:12 | r:12 | r:12',
        cor: '=x-----------|%|%|%|%|x---........|x-----------|x-----x-----', cor2: 'f5:12 | g5:12 | f5:12 | d5:12 | eb5:6 g5:6 | c5:6 eb5:6 | f5:12 | f5:6 e5:6', bx: 'bb1:8 f2:4 | d2:8 bb1:4 | b1:8 d2:4 | g2:8 d2:4 | c2:8 g2:4 | f2:6 f2:6 | bb1:8 f2:4 | c2:6 c2:6', bat: { platinela: 'o...x..ox..o', surdom: 'x...........', estalo: '............' },
      },
      C: {
        ac: 'Db7M | Ebm7 Ab7 | Db7M | Bbm7 | Gb7M | Fm7 | Gm7 | C7sus4 C7', cl: 'ab5:6 f5:2 eb5:4 | gb5:4 bb5:2 ab5:6 | f5:6 ab5:2 db6:4 | db6:6 c6:2 bb5:4 | bb5:6 ab5:2 f5:4 | ab5:6 g5:2 eb5:4 | f5:4 g5:4 bb5:4 | c6:6 e5:4 r:2',
        fl: 'r:12 *3 | r:12 | r:12 | r:12 | r:4 d6:2 bb5:2 g5:4 | f5:6 r:6', vio: 'db3:2 ab3 c4 f4 c4 ab3 | eb3:2 bb3 db4 c4 gb3 eb3 | db3:2 ab3 c4 f4 c4 ab3 | bb2:2 f3 ab3 db4 ab3 f3 | gb3:2 bb3 db4 f4 db4 bb3 | f3:2 ab3 c4 eb4 c4 ab3 | g3:2 bb3 d4 f4 d4 bb3 | c3:2 g3 f4 e4 bb3 g3',
        cla: 'r:8 c5:4 | db5:6 c5:6 | r:12 | r:6 db5:2 f5:4 | db5:8 bb4:4 | c5:8 ab4:4 | bb4:8 d5:4 | bb4:6 g4:6', cor: '=x-----------|x-----x-----|x-----------|%|%|%|%|x-----x-----', vb: 'r:12 *7 | r:6 c6:2 g5 e5', bx: 'db2:8 ab2:4 | eb2:6 ab2:6 | db2:8 ab2:4 | bb1:8 f2:4 | gb2:8 db2:4 | f2:8 c2:4 | g2:8 d2:4 | c2:6 c2:6', bat: { platinela: 'o...o...o...', surdom: 'o...........' },
      },
    },
    ordem: 'I [ A A2 B C ]',
  };

  /* ---------------------------------------------------------
     FINAL · PÔR DO SOL: o tema do Kinhu com o dobro do tamanho das notas, de volta para casa.
     A = piano sozinho, em ré, com harmonia nova (o último compasso escurece: sol maior vira sol menor);
     B = as cordas tomam ar e sobem até o dó; A2 = o tema inteiro em fá: cordas, metais, coro e tímpanos;
     C = a flauta traz o sol de volta para o ré, e o piano recomeça.
     --------------------------------------------------------- */
  M.final = {
    bpm: 84, humano: 1.4, vol: 1, eco: { passos: 3, volta: 0.36, filtro: 3000, vol: 0.48 },
    trilhas: {
      pn: { i: 'piano', vol: 1.4, pan: 0.02, eco: 0.32, r: 0.4, mel: true },
      cl: { i: 'cordas', vol: 0.95, pan: 0.04, eco: 0.38, a: 0.08, mel: true },
      mt: { i: 'metais', vol: 0.8, pan: -0.06, eco: 0.35, a: 0.02, mel: true },
      fl: { i: 'flauta', vol: 0.7, pan: 0.3, eco: 0.45, mel: true },
      pe: { i: 'piano', vol: 0.62, pan: -0.18, eco: 0.2, r: 0.5 },
      hp: { i: 'harpa', vol: 0.36, pan: 0.36, eco: 0.3 },
      tr: { i: 'trompa', vol: 0.58, pan: -0.3, eco: 0.4 },
      cor: { i: 'cordas', vol: 0.2, eco: 0.3, centro: 'a3', vozes: 4 },
      co: { i: 'coro', vol: 0.5, eco: 0.4 },
      bx: { i: 'baixo', vol: 0.72, eco: 0.05 },
      ti: { i: 'timpano', vol: 0.55, eco: 0.3 },
      tir: { i: 'timpano', vol: 0.45, eco: 0.3, solto: false, r: 0.12 },
      sn: { i: 'sinos', vol: 0.3, pan: 0.22, eco: 0.5 },
      bat: { i: 'bateria', vol: 0.6 },
    },
    secoes: {
      I: { ac: 'D | G/D', pe: 'd2:2 a2 d3 f#3 a3 f#3 d3 a2 | d2:2 b2 d3 g3 b3 g3 d3 b2', hp: 'r:16 | r:8 g4:2 b4 d5 g5', fl: 'r:16 | r:16' },
      A: {
        ac: 'D | Bm7 | B7/D# | Em7 | G6 | A7:6 A7sus4:6 A7:4 | D/F# | G Gm6', pn: T.mel({ tom: 'd4', tempo: 2 }),
        pe: '@6 d2:2 a2 d3 f#3 a3 f#3 d3 a2 | b1:2 f#2 b2 d3 a3 d3 b2 f#2 | d#2:2 b2 f#3 a3 b3 a3 f#3 b2 | e2:2 b2 e3 g3 d4 g3 e3 b2 | g2:2 d3 g3 b3 e4 b3 g3 d3 | a2:2 e3 c#4 d4 g3 d4 c#4 e3 | f#2:2 d3 a3 d4 a3 d4 a3 d3 | g2:2 d3 g3 b3 g2 d3 g3 bb3',
        cor: '=................*4|x---------------|x-----x-----x---|x---------------|x-------x-------', fl: 'r:16 *3 | r:12 e5:2 g5:2 | r:16 *3 | r:8 d5:2 e5 g5 bb5', hp: 'r:16 | r:8 b4:2 d5 f#5 a5 | r:16 | r:16 | r:16 *3 | r:16', bx: 'r:16 *4 | g1:16 | a1:16 | f#2:16 | g1:16',
      },
      B: {
        din: [0.82, 1.05], ac: 'Bm7 | F#m7 | G | D/F# | Em7 | A7sus4 A7 | Bb | C7',
        cl: 'd5:4 f#5:4 b5:6 a5:2 | a5:6 c#5:2 e5:8 | b4:4 d5:4 g5:6 a5:2 | f#5:12v r:4 | e5:4 g5:4 d6:6 c#6:2 | b5:4 d6:4 c#6:4 a5:4 | d6:6 c6:2 bb5:4 f5:4 | e6:6 d6:2 c6:4 bb5:4',
        tr: 'r:16 | r:8 a4:4 c#5:4 | d5:12 b4:4 | a4:4 d5:4 a4:4 f#4:4 | g4:8 b4:8 | d5:8 e5:8 | f4:8 bb4:8 | g4:8 c5:8', pe: '@6 b1:2 f#2 b2 d3 f#3 d3 b2 f#2 | f#2:2 c#3 e3 a3 c#4 a3 e3 c#3 | g2:2 d3 g3 b3 d4 b3 g3 d3 | f#2:2 d3 a3 d4 f#4 d4 a3 d3 | e2:2 b2 e3 g3 b3 g3 e3 b2 | a2:2 e3 a3 d4 c#4 a3 g3 e3 | bb1:2 f2 bb2 d3 f3 d3 bb2 f2 | c2:2 g2 c3 e3 bb3 e3 c3 g2',
        cor: '=x---------------|%|%|%|%|x-------x-------|x---------------|%', co: 'r:16 *4 | [g4 b4]:16 | [a4 d5]:8 [a4 c#5]:8 | [f4 bb4]:16 | [g4 c5]:16', fl: 'r:16 *3 | r:4 a5:2 d6 f#6:4 e6:4 | r:16 *3 | r:16', hp: '=..5.8...3.5.8...', bx: 'b1:12 f#2:4 | f#2:12 c#2:4 | g1:12 d2:4 | f#2:12 d2:4 | e2:12 b1:4 | a1:8 a1:8 | bb1:12 f2:4 | c2:8 c2:4 e2:4', ti: 'r:16 *6 | bb1:16 | r:16', tir: 'r:16 *7 | @2..8:16 c2:16z',
        bat: ['lenta', { chimbal: 'x.o.x.o.x.o.x.o.', '5-6': ['lenta', { bumbo: 'X.....x.X.....x.', caixa: '....o.......o...', aro: null }], 7: { bumbo: 'X.....x.X.....x.', caixa: '....x.......x...', chimbal: 'x.x.x.x.x.x.x.x.' }, 8: { bumbo: 'X...x...X...x...', caixa: '2.2.3.3.44455667', pratoinv: '........X.......' } }],
      },
      A2: {
        ac: 'F | Dm7 | D7/F# | Gm7 | Bb6 | C7:6 C7sus4:6 C7:4 | F/A | Bb Bbm6', cl: T.mel({ tom: 'f5', tempo: 2 }), mt: T.mel({ tom: 'f4', tempo: 2 }),
        tr: 'c4:4 f4:4 a4:8 | f4:4 a4:4 c5:8 | d5:8 c5:8 | bb4:4 g4:4 d5:8 | bb4:4 d5:4 g4:8 | g4:6 f4:6 e4:4 | c5:8 a4:8 | d5:8 db5:8', co: '[f4 a4 c5]:16 | [f4 a4 d5]:16 | [f#4 a4 d5]:16 | [g4 bb4 d5]:16 | [g4 bb4 d5]:16 | [g4 bb4 c5]:16 | [f4 a4 c5]:16 | [f4 bb4 d5]:8 [g4 bb4 db5]:8', cor: '=x---------------|%|%|%|%|x-----x-----x---|x---------------|x-------x-------',
        hp: '=1.3.5.8.3.5.8.9.', pe: '@7 f1:2 c2 f2 a2 c3 a2 f2 c2 | d2:2 a2 d3 f3 a3 f3 d3 a2 | f#2:2 a2 d3 f#3 a3 f#3 d3 a2 | g1:2 d2 g2 bb2 d3 bb2 g2 d2 | bb1:2 f2 bb2 d3 g3 d3 bb2 f2 | c2:2 g2 c3 f3 bb3 f3 c3 g2 | a1:2 f2 c3 f3 a3 f3 c3 f2 | bb1:2 f2 bb2 d3 bb1 f2 bb2 db3', bx: 'f1:12 c2:4 | d2:12 a1:4 | f#1:12 a1:4 | g1:12 d2:4 | bb1:12 f2:4 | c2:12 g1:4 | a1:12 c2:4 | bb1:8 bb1:8',
        ti: 'f2:12 c2:4 | d2:12 a2:4 | f#2:12 a2:4 | g2:12 g2:4 | bb1:12 bb1:4 | c2:8 c2:4 c2:4 | a2:12 a2:4 | bb1:8 bb1:8', sn: 'a5:6 c6:6 f6:4 | d6:12 c6:4 | a5:6 c6:6 f#6:4 | d6:16 | g6:6 f6:6 d6:4 | e6:6 f6:6 g6:4 | a6:6 g6:6 f6:4 | f6:8 db6:8',
        bat: [{ bumbo: 'X.....x.X.....x.', caixa: '....X.......X...', chimbal: 'x.x.x.x.x.x.x.x.', tarol: '......oo......oo', '+1': { prato: 'X...............' }, '+3': { prato: 'x...............' }, '+5': { prato: 'X...............' }, '+7': { prato: 'x...............' }, 4: ['virada2', { chimbal: 'x.x.x.x.x.......' }], 8: { bumbo: 'X.......x.......', prato: '........o.......', chimbal: 'x...x...x...x...' } }],
      },
      C: { ac: 'Em7(b5) | A7sus4 A7', fl: 'bb5:6 a5:2 g5:4 e5:4 | d5:8v c#5:4 r:4', pe: '@6 e2:2 bb2 e3 g3 d4 g3 e3 bb2 | a1:2 e2 a2 d3 c#3 g3 e3 a2', cor: '=x---------------|x-------x-------', tr: '@5 g4:16 | g4:8 e4:8', bx: 'e2:16 | a1:12 r:4', hp: 'r:16 | r:16', bat: { chimbal: 'o...o...o...o...', bumbo: 'o...............' } },
    },
    ordem: 'I [ A B A2 C ]',
  };

  /* ---------------------------------------------------------
     CRÉDITOS: a festa com tudo. O tema do Kinhu passeia pelo jogo inteiro:
     A = samba-enredo em sib; B = baião da torre em mib; C = frevo em dó menor;
     D = a marcha da repartição virou funk (o Sr. Catraca feliz na entrada do parque) e a subida;
     E = refrão final em dó, com coro, sinos e a despedida.
     --------------------------------------------------------- */
  M.creditos = {
    bpm: 134, ginga: 0.5, vol: 1, eco: { passos: 3, volta: 0.3, filtro: 3300, vol: 0.4 },
    trilhas: {
      mt: { i: 'metais', vol: 1.18, pan: 0.05, eco: 0.3, mel: true },
      tp: { i: 'trompete', vol: 0.95, pan: -0.06, eco: 0.32, mel: true },
      sf: { i: 'sanfona', vol: 1, pan: 0, eco: 0.26, mel: true },
      sd: { i: 'surdina', vol: 1.1, pan: -0.08, eco: 0.3, mel: true },
      co: { i: 'coro', vol: 0.62, pan: 0, eco: 0.35 },
      mt2: { i: 'metais', vol: 0.52, pan: 0.32, eco: 0.28 },
      fl: { i: 'flauta', vol: 0.5, pan: 0.38, eco: 0.42 },
      cor: { i: 'cordas', vol: 0.19, eco: 0.18, centro: 'b4', vozes: 4 },
      cor2: { i: 'cordas', vol: 0.36, pan: -0.2, eco: 0.32, a: 0.05 },
      cav: { i: 'cavaco', vol: 0.32, pan: -0.42, eco: 0.08, centro: 'd5', rasg: 9, vozes: 3 },
      vio: { i: 'violao', vol: 0.4, pan: -0.38, eco: 0.1, base: 'eb3' },
      mar: { i: 'marimba', vol: 0.55, pan: 0.34, eco: 0.22, base: 'a4' },
      ep: { i: 'eletrico', vol: 0.34, pan: 0.28, eco: 0.18, centro: 'g4' },
      tu: { i: 'tuba', vol: 0.8, eco: 0.05 },
      bx: { i: 'slap', vol: 0.86, eco: 0 },
      gp: { i: 'golpe', vol: 0.55, eco: 0.3 },
      sn: { i: 'sinos', vol: 0.36, pan: 0.24, eco: 0.45 },

      bat: { i: 'bateria', vol: 0.82 },
    },
    secoes: {
      I: {
        ac: 'Cm7/F | Cm7/F:6 F7:10', mt: 'r:8 c5:2 c5:1 c5 f5:2 a5:2 | [bb4 eb5 g5]:3! [bb4 eb5 g5]:3! [c5 eb5 a5]:4! r:6', cor2: '@4..9:16 f5:1 g5 a5 bb5 c6 bb5 c6 d6 eb6 d6 eb6 f6 g6 f6 g6 a6 | [eb6 g6]:3 [eb6 g6]:3 [eb6 a6]:6 r:4', gp: 'r:16 | f3:3 f3:3 f3:10', bx: 'r:8 f2:3 f2:1 f2:2 f2:2 | f2:3 f2:3 f2:4 r:2 c2:1 d2 eb2 f2',
        bat: { 1: ['chamada', { plim: 'X...............', pratoinv: '........X.......' }], 2: { bumbo: 'X..X..X.....x.x.', prato: 'X...............', surdo: 'X..X..X.........', caixa: 'X..X..X...xxxxXX', repique: 'X..X..X...x.x.xx', agogo: '........x.x.....', agogo2: '.........x..x.x.' } },
      },
      A: {
        ac: 'Bb6 | G7 | Cm7 Cm7/F | Bb6 | Bb6 | G7 | Cm7 F7 | Bb6', mt: T.mel({ tom: 'bb4' }) + ' | ' + T.mel({ tom: 'bb4', modo: 'samba', ate: 2 }) + ' | c6:3 bb5:3 g5:2 a5:3 c6:3 f5:2 | d6:3 c6:3 bb5:8 r:2',
        mt2: 'bb4:3 d5:3 f5:2 d5:6 d5:2 | b4:3 d5:3 f5:2 d5:6 r:2 | g5:3 eb5:3 c5:2 eb5:3 g5:3 a5:2 | bb5:3 a5:3 f5:8 r:2 | bb4:3 d5:3 f5:1 d5:7 d5:2 | b4:3 d5:3 f5:1 d5:7 r:2 | eb5:3 eb5:3 c5:2 c5:3 eb5:3 a4:2 | bb5:3 a5:3 d5:8 r:2', fl: 'r:10 d6:1 f6:1 g6:2 f6:2 | r:10 b5:1 d6 f6:2 d6:2 | r:16 | r:6 bb6:1 g6 f6 d6 c6:2 f5:2 r:2 | r:10 d6:1 f6:1 g6:2 f6:2 | r:10 b5:1 d6 f6:2 d6:2 | r:16 | r:6 bb6:1 g6 f6 d6 bb5:2 d6:2 r:2',
        cor: '=x---------------|%|x-------x-------|x---------------|%|%|x-------x-------|x---------------', cav: '=X.x.Xx.X.x.X.xX.', bx: 'bb1:3 bb1:3 f2:2 d2:3 bb1:3 f2:2 | g2:3 g2:3 d2:2 b1:3 g2:3 b1:2 | c2:3 c2:3 g2:2 f2:3 f2:3 a1:2 | bb1:3 bb1:3 f2:2 bb1:2 c2:2 d2:2 f2:2 | bb1:3 bb1:3 f2:2 d2:3 bb1:3 f2:2 | g2:3 g2:3 d2:2 b1:3 g2:3 b1:2 | c2:3 c2:3 g2:2 f2:3 f2:3 a1:2 | bb1:3 bb1:3 f2:2 bb1:2 bb1:2 c2:2 d2:2',
        bat: ['enredo', { '+1': { prato: 'X...............' }, '+5': { prato: 'x...............' }, 4: ['enredo', { repique: '..x.x.x...x.xxXX' }], 8: ['virada', { zabumba: '............X.X.' }] }],
      },
      B: {
        ac: 'Eb7 | Ab7 | Eb7 Db6 | Eb7 | Eb7 | F7/Eb | Db6 | Bb7', sf: T.mel({ tom: 'eb5', modo: 'baiao' }) + ' | eb5:3 g5:3 bb5:2 c6:3 bb5:3 g5:2 | a5:2 bb5:1 a5:3 f5:2 c6:6 r:2 | f5:3 ab5:3 bb5:2 db6:3 bb5:3 ab5:2 | bb5:2 ab5:1 f5:3 d5:2 bb5:6 r:2',
        mt2: 'r:16 | r:10 [c5 eb5 gb5]:2s [c5 eb5 ab5]:4 | r:16 | r:8 [bb4 db5 g5]:3! [bb4 db5 g5]:3! [bb4 db5 g5]:2! | r:16 | r:10 [a4 c5 f5]:2s [a4 c5 f5]:4 | r:16 | [f4 ab4 d5]:3! [f4 ab4 d5]:3! [f4 ab4 d5]:4! r:6', vio: '=1.58.5.81.58.58.', cor: '=x---------------|%|x-------x-------|x---------------|%|%|%|%',
        bx: 'eb2:3 eb2:3 bb2:2 eb2:3 g2:3 bb2:2 | ab2:3 ab2:3 eb2:2 ab2:3 c3:3 ab2:2 | eb2:3 eb2:3 bb2:2 db2:3 db2:3 ab2:2 | eb2:3 eb2:3 bb2:2 eb2:2 f2:2 g2:2 bb2:2 | eb2:3 eb2:3 bb2:2 eb2:3 g2:3 bb2:2 | eb2:3 eb2:3 a2:2 c3:3 a2:3 f2:2 | db2:3 db2:3 ab2:2 db2:3 f2:3 ab2:2 | bb1:3 bb1:3 f2:2 bb1:2 ab2:2 f2:2 d2:2',
        bat: ['baiao', { caixa: '....x.......x...', '+1': { prato: 'X...............' }, 4: ['baiao', { zabumba: 'X..X....X..X.xxo', caixa: '....x.......xxxx' }], 8: { zabumba: 'X..X..X.X..X..X.', triangulo: '..X...X...X...X.', tarol: 'x..x..x.xxxxXXXX', surdo: 'X..X..X.........' } }],
      },
      C: {
        ac: 'Cm | G7/B | Cm | C7 | Fm | Cm/G | D7 G7 | Cm:4 G7:4 Cm:8', tp: '@8 g5:1 g5 r g5 a5:2 g5:2 eb5:1 g5 c6:2 g5:4 | f5:1 f5 r f5 g5:2 f5:2 d5:1 f5 b5:2 g5:4 | eb5:1 g5 c6 eb6 d6:2 c6:2 b5:1 c6 d6 eb6 c6:4 | bb5:1 c6 bb5 g5 e5:2 g5:2 bb5:4 c6:4 | ab5:1 ab5 r ab5 bb5:2 ab5:2 f5:1 ab5 c6:2 ab5:4 | g5:1 g5 r g5 a5:2 g5:2 eb5:1 g5 c6:2 g5:4 | f#5:2 a5 c6 a5 b5 d6 e6 d6 | c6:2! r:2 g5:2! r:2 c6:4! r:4',
        mt2: 'r:12 c5:2s eb5:2s | r:12 b4:2s d5:2s | r:12 c5:2s eb5:2s | r:4 [g4 bb4 e5]:2s r:2 [g4 bb4 e5]:4 r:4 | r:12 c5:2s f5:2s | r:12 c5:2s eb5:2s | [a4 c5 f#5]:4 r:4 [b4 d5 f5]:4 r:4 | [g4 c5 eb5]:2! r:2 [g4 b4 d5]:2! r:2 [g4 c5 eb5]:4! r:4',
        cor: '=x---------------|%|%|%|%|%|x-------x-------|................', tu: 'c2:2 r:2 g2:2 r:2 c2:2 r:2 g2:2 r:2 | b1:2 r:2 g2:2 r:2 b1:2 r:2 g2:2 r:2 | c2:2 r:2 g2:2 r:2 c2:2 r:2 eb2:2 r:2 | c2:2 r:2 g2:2 r:2 bb1:2 r:2 e2:2 r:2 | f2:2 r:2 c2:2 r:2 f2:2 r:2 ab2:2 r:2 | g2:2 r:2 c2:2 r:2 g2:2 r:2 eb2:2 r:2 | d2:2 r:2 f#2:2 r:2 g2:2 r:2 g1:2 r:2 | c2:2! r:2 g1:2! r:2 c2:4! r:4', bx: '=1...5...1...5...|%|%|%|%|%|%|1...5...1.......',
        bat: ['frevo', { '+1': { prato: 'X...............' }, '+5': { prato: 'x...............' }, 4: ['frevo', { repique: '........x.x.xxXX' }], 8: { bumbo: 'X...X...X.......', caixa: 'X...X...X.....XX', prato: 'X.......X.......', bumbo2: '............X...' } }],
      },
      D: {
        ac: 'Am7 | D7 | Am7 | D7 | F7M | Em7 | Dm7 | G7sus4 G7', sd: 'a4:2s a4:1s a4:1s c5:2s b4:2s a4:2s e4:2s a4:4 | c5:2s c5:1s c5:1s e5:2s d5:2s c5:6 r:2 | a4:2s a4:1s a4:1s c5:2s b4:2s a4:2s e4:2s a4:4 | f#5:2s e5:1s f#5:1s a5:2s f#5:2s e5:2s d5:2s c5:4 | r:16 *4', mt: 'r:16 *4 | e5:3 g5:3 c6:2 a5:6 g5:2 | d5:3 g5:3 b5:2 g5:6 r:2 | d5:3 f5:3 a5:2 c6:6 a5:2 | c6:4! d6:4! b5:4! d6:4!',
        mar: '=1.....5.8.5.3...|1.....5.7.5.3...|1.....5.8.5.3...|1.....5.7.5.9...|1.5.8.5.3.5.8.5.|%|%|1.5.8.5.1.5.8.5.', ep: '=..x...x...xx..x.|%|%|%|x---------------|%|%|x-------x-------', bx: '=1.m1..8.m.7.5.m.|1.m1..8.m.7.5.mb|1.m1..8.m.7.5.m.|1.m1..8.m.7.5.mb|1--15--51--15--5|%|%|1...1...1.1.1.1.', cor: '=................*4|x---------------|%|%|x-------x-------', gp: 'a3:16 | r:16 *3 | f3:16 | r:16 | r:16 | r:16',
        bat: ['tamborzao', { cuica: '..x...x...x.x...', cuicag: 'x...x...x.....x.', '+1': { prato: 'X...............', carimbo: '........X.......' }, '+3': { carimbo: '........X.......' }, 4: ['tamborzao', { tom3: '......x.x.x.xxXX' }], '5-7': ['partido', { bumbo: 'X..x..x...x..x..', caixa: '....x.......x...' }], 8: ['rufo', { surdo: 'X...X...X.X.X.X.', pratoinv: '........x.......' }] }],
      },
      E: {
        ac: 'C6 | A7 | Dm7 Dm7/G | C6 | C6 | A7 | Dm7 Dm7/G | C6 | F | Fm6 | C6 | Cm7/F F7', mt: '@8 ' + T.mel({ tom: 'c5' }) + ' | ' + T.mel({ tom: 'c5', modo: 'samba' }) + ' | a5:6 g5:2 f5:4 a5:4 | ab5:6 f5:2 d5:4 f5:4 | e5:3 g5:3 c6:2 a5:6 g5:2 | [bb4 eb5 g5]:3! [bb4 eb5 g5]:3! [bb4 eb5 g5]:2! [a4 eb5 a5]:4! r:4',
        tp: '@5 ' + T.mel({ tom: 'c5' }) + ' | ' + T.mel({ tom: 'c5', modo: 'samba' }) + ' | c6:6 c6:2 a5:4 c6:4 | c6:6 bb5:2 ab5:4 f5:4 | e5:3 g5:3 c6:2 a5:6 g5:2 | r:16', mt2: 'c5:3 e5:3 g5:2 e5:6 e5:2 | c#5:3 e5:3 g5:2 e5:6 r:2 | a4:3 f5:3 d5:2 d5:3 f5:3 a4:2 | g4:3 e4:3 c5:8 r:2 | c5:3 e5:3 g5:1 e5:7 e5:2 | c#5:3 e5:3 g5:1 e5:7 r:2 | a4:3 f5:3 d5:1 d5:4 f5:3 a4:2 | g4:3 e4:3 c5:8 r:2 | f4:4 a4:4 c5:8 | f4:4 ab4:4 c5:8 | g4:3 c5:3 e5:2 e5:6 r:2 | r:16',
        co: '[g4 c5 e5]:16 | [g4 c#5 e5]:16 | [f4 a4 d5]:16 | [g4 c5 e5]:16 | [g4 c5 e5]:6 [g4 c5 e5]:10 | [g4 c#5 e5]:16 | [f4 a4 d5]:16 | [g4 c5 e5]:16 | [a4 c5 f5]:16 | [ab4 c5 f5]:16 | [g4 c5 e5]:16 | [bb4 eb5]:8 [a4 eb5]:8', cor2: 'g6:8 e6:8 | e6:8 c#6:8 | d6:16 | g6:16 | g6:8 e6:8 | e6:8 c#6:8 | d6:16 | g6:16 | a6:8 f6:8 | ab6:8 f6:8 | g6:16 | g6:8 f6:4 r:4', sn: 'e6:16 | e6:16 | d6:16 | c6:16 | e6:16 | e6:16 | d6:16 | c6:16 | f6:16 | f6:16 | e6:16 | r:16',
        fl: 'r:16 *3 | r:6 c7:1 a6 g6 e6 d6:2 g6:2 r:2 | r:16 *3 | r:6 c7:1 a6 g6 e6 d6:2 g6:2 r:2 | r:16 *4', cav: '=X.x.Xx.X.x.X.xX.*11|x.......x.......', bx: 'c2:3 c2:3 g2:2 e2:3 c2:3 g2:2 | a2:3 a2:3 e2:2 c#2:3 a2:3 c#2:2 | d2:3 d2:3 a2:2 g2:3 g2:3 d2:2 | c2:3 c2:3 g2:2 c2:2 d2:2 e2:2 g2:2 | c2:3 c2:3 g2:2 e2:3 c2:3 g2:2 | a2:3 a2:3 e2:2 c#2:3 a2:3 c#2:2 | d2:3 d2:3 a2:2 g2:3 g2:3 d2:2 | c2:3 c2:3 g2:2 c2:2 c2:2 d2:2 e2:2 | f2:3 f2:3 c2:2 a2:3 f2:3 c2:2 | f2:3 f2:3 c2:2 ab2:3 f2:3 c2:2 | c2:3 c2:3 g2:2 c2:3 e2:3 g2:2 | f2:3! f2:3! f2:2! f2:4! c2:1 d2 eb2 e2',
        bat: ['enredo', { repique: '..x...xx..x...xx', palmas: '....x.......x...', '+1': { prato: 'X...............' }, '+3': { prato: 'x...............' }, '+5': { prato: 'X...............' }, '+9': { prato: 'X...............' }, '+11': { prato: 'x...............' }, 4: ['enredo', { repique: 'x.xxx.xxx.xxxxXX', caixa: '....x.......xxXX' }], 8: ['enredo', { repique: 'x.xxx.xxx.xxxxXX', caixa: '....x.....x.xxXX', tom3: '........x..x..x.' }], 12: ['paradinha', { prato: 'X.....X.........', bumbo: 'X..X..X.........' }] }],
      },
    },
    ordem: 'I [ A B C D E ]',
  };
})(typeof window !== 'undefined' ? window : globalThis);
