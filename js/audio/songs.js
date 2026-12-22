'use strict';
/* =========================================================
   MÚSICAS 1: o TEMA DO KINHU e a música do título.
   A notação está explicada no começo de js/audio/synth.js.
   ========================================================= */
(function (root) {
  const KA = root.KA, SOM = KA.SOM, M = SOM.musicas;

  /* ---------------------------------------------------------
     TEMA DO KINHU ("Corre, Kinhu! Corre, Kinhu! / Que o ponto já vai fechar!")
     Quatro compassos em graus da escala. A nota de cima sobe de meio em meio tom
     (1  #1  2  3) e o final desce 3-2-1: é isso que gruda no ouvido, em qualquer andamento.
       T.mel({ tom: 'g4' })                    melodia na notação normal (tom = nota do grau 1)
       T.ac({ tom: 'G' })                      acordes
       opções: modo: 'maior' | 'menor' | 'samba' (adiantado) | 'baiao' (sétima menor) | 'valsa' (compasso 12, 8 compassos)
               tempo: 2 = notas com o dobro do valor (8 compassos), 0.5 = metade (2 compassos)
               de, ate = só estes compassos (1 a 4) · soma = semitons a mais
     --------------------------------------------------------- */
  const T = SOM.tema = {
    graus: {
      maior: "3:3 5:3 1':2 6:6 5:2 | 3:3 5:3 #1':2 6:6 r:2 | 2':3 1':3 6:2 7:3 1':3 2':2 | 3':3 2':3 1':10",
      menor: "3:3 5:3 1':2 #6:6 5:2 | #3:3 5:3 #1':2 #6:6 r:2 | 2':3 1':3 6:2 #7:3 1':3 2':2 | 3':3 2':3 1':10",
      samba: "3:3 5:3 1':1 6:7 5:2 | 3:3 5:3 #1':1 6:7 r:2 | 2':3 1':3 6:1 7:4 1':3 2':2 | 3':3 2':3 1':10",
      baiao: "3:3 5:3 1':2 6:6 5:2 | b3:3 5:3 1':2 6:6 r:2 | 1':3 b7:3 5:2 2':3 1':3 b7:2 | 1':3 5:3 1':10",
      valsa: "3:4 5:4 1':4 | 6:8 5:4 | 3:4 5:4 #1':4 | 6:8 r:4 | 2':4 1':4 6:4 | 7:4 1':4 2':4 | 3':8 2':4 | 1':8 r:4",
    },
    cifras: { maior: 'I6 | VI7 | IIm7 V7 | I6', menor: 'Im6 | VI7 | IIm7(b5) V7(b9) | Im6', samba: 'I6 | VI7 | IIm7 V7 | I6', baiao: 'I7 | IV7 | I7 bVII6 | I7', valsa: 'I6 | % | VI7 | % | IIm7 | V7 | I6 | %' },
    _corta: (s, o) => s.split('|').slice((o.de || 1) - 1, o.ate || 99).join('|'),
    mel(o = {}) { const m = o.modo || 'maior'; return SOM.graus(T._corta(T.graus[m], o), { tom: o.tom, tempo: o.tempo, soma: o.soma, modo: m === 'menor' ? 'menor' : 'maior', compasso: o.compasso || (m === 'valsa' ? 12 : 16) }); },
    ac(o = {}) { const m = o.modo || 'maior'; return SOM.cifra(T._corta(T.cifras[m], o), { tom: o.tom, tempo: o.tempo, soma: o.soma, compasso: o.compasso || (m === 'valsa' ? 12 : 16) }); },
  };

  /* MOTIVO DO SR. CATRACA: três notas (1, b5, b2) que se revezam como os três braços da roleta,
     sempre no ritmo "claque, claque, CLONC". Dois compassos, seco e mecânico; combina com acorde sem terça
     (ac: 'C5') ou pedal no baixo. SOM.catraca.mel({ tom: 'c4', tempo, soma }) */
  SOM.catraca = { graus: "1:2s b5:2s b2':4! b5:2s b2':2s 1':4! | b2':2s 1':2s b5:4! b3:2s 2:2s 1:4!", mel: (o = {}) => SOM.graus(SOM.catraca.graus, { tom: o.tom, tempo: o.tempo, soma: o.soma, compasso: o.compasso, modo: 'maior' }) };

  /* ---------------------------------------------------------
     TÍTULO: samba-enredo heroico. Introdução (chamada de repique e batida do carimbo no 2º compasso)
     e depois A (tema) B (resposta) A2 (tema com naipe e coro) C (samba-funk e subida) em laço.
     --------------------------------------------------------- */
  M.titulo = {
    bpm: 126, ginga: 0.6, vol: 1, eco: { passos: 3, volta: 0.3, filtro: 3200, vol: 0.42 },
    trilhas: {
      mel: { i: 'metais', vol: 0.95, pan: -0.06, eco: 0.3, mel: true },
      mel2: { i: 'metais', vol: 0.5, pan: 0.32, eco: 0.3 },
      tp: { i: 'trompete', vol: 0.85, pan: 0.05, eco: 0.34, mel: true },
      fl: { i: 'flauta', vol: 0.5, pan: 0.38, eco: 0.45 },
      cor: { i: 'cordas', vol: 0.2, eco: 0.15, centro: 'b4', vozes: 4 },
      cor2: { i: 'cordas', vol: 0.4, pan: -0.25, eco: 0.3, a: 0.05 },
      coro: { i: 'coro', vol: 0.22, eco: 0.3, centro: 'd4', vozes: 3 },
      cav: { i: 'cavaco', vol: 0.3, pan: -0.42, eco: 0.08, centro: 'd5', rasg: 9 },
      ep: { i: 'eletrico', vol: 0.3, pan: 0.3, eco: 0.2, centro: 'g4' },
      mar: { i: 'marimba', vol: 0.6, pan: 0.36, eco: 0.22, base: 'g4' },
      bx: { i: 'slap', vol: 0.85, eco: 0 },
      gp: { i: 'golpe', vol: 0.55, eco: 0.3 },
      bat: { i: 'bateria', vol: 0.8 },
    },
    secoes: {
      I: {
        ac: 'D7sus4:8 D7:8 | G6:3 F6:3 G6:10',
        mel: '@8 r:8 a4:3 a4:1 a4:2 a4:2 | [g4 b4 d5]:3! [f4 a4 c5]:3! [g4 b4 d5]:4! r:2 d4:1 g4:1 b4:1 d5:1',
        cor2: '@4..9:16 d5:1 c5 b4 a4 g4 a4 b4 c5 d5 e5 f#5 g5 a5 b5 c6 d6 | [b5 g6]:3 [a5 f6]:3 [b5 g6]:8 r:2',
        gp: 'r:16 | g4:3 f4:3 g4:10', bx: 'r:8 d2:3 d2:1 d2:2 f#2:2 | g2:3 f2:3 g2:4 r:2 d2:1 e2 f#2 d2',
        bat: [{ 1: ['chamada', { pratoinv: '........X.......' }], 2: { bumbo: 'X..X..X.....x.x.', prato: 'X...............', surdo: 'X..X..X.........', caixa: 'X..X..X...xxxxXX', repique: 'X..X..X...x.x.xx', agogo: '........x.x.....', agogo2: '.........x..x.x.' } }],
      },
      A: {
        ac: 'G6 | E7 | Am7 D7 | G6:12 D7:4 | G6 | E7 | Am7 D7 | G6',
        mel: T.mel({ tom: 'g4', ate: 3 }) + ' | b5:3 a5:3 g5:6 r:2 d5:2 | ' + T.mel({ tom: 'g4', ate: 1 }) + ' | b4:3 d5:3 g#5:2 e5:4 e5:2 g#5:2 | a5:3 g5:3 e5:2 f#5:3 a5:3 d6:2 | b5:3 a5:3 g5:8 r:2',
        fl: 'r:10 b5:1 d6:1 e6:2 d6:2 | r:10 g#5:1 b5:1 d6:2 b5:2 | r:16 | r:6 g6:1 e6:1 d6:1 b5:1 a5:2 f#5:2 r:2 | r:10 b5:1 d6:1 e6:2 d6:2 | r:16 | r:16 | r:4 d6:1 e6:1 g6:2 e6:1 d6:1 b5:2 d6:4',
        cor: '=x---------------|%|x-------x-------|%', cav: '=X.x.Xx.X.x.X.xX.', bx: '=1--15--51--15--b',
        bat: ['enredo', { '+1': { prato: 'X...............' }, 8: 'virada2' }],
      },
      B: {
        ac: 'C7M | Cm6 | Bm7 | E7 | A7 | Am7 D7 | G6 | D7',
        tp: 'e5:3 g5:3 b5:2 a5:6 r:2 | eb5:3 g5:3 c6:2 a5:6 r:2 | d5:3 f#5:3 a5:2 b5:6 r:2 | d5:3 g#5:3 b5:2 d6:8 | c#6:3 a5:3 g5:2 e5:3 g5:3 a5:2 | c6:3 a5:3 e5:2 f#5:3 a5:3 c6:2 | b5:6 d6:2 b5:3 g5:3 e5:2 | d5:4! r:12',
        mel: 'r:16 *7 | r:8 a4:2! a4:1 a4:1 f#4:2 a4:2', cor: '=x---------------|%|%|%|%|x-------x-------|x---------------|x...............',
        mar: '=1.5.8.5.3.5.8.5.', cav: '=..x...x...x...x.', bx: '=1-----5-1---5-b.',
        fl: 'r:16 *6 | r:8 r:2 g5:1 b5:1 d6:1 e6:1 g6:2 | f#6:4 r:12', bat: ['samba', { bumbo: 'x..xo..xx..xo..x', '+1': { prato: 'X...............' }, 8: 'paradinha' }],
      },
      A2: {
        de: 'A', mel: T.mel({ tom: 'g4', ate: 3 }) + ' | b5:3 a5:3 g5:6 r:2 d5:2 | ' + T.mel({ tom: 'g4', modo: 'samba', ate: 1 }) + ' | b4:3 d5:3 g#5:1 e5:5 e5:2 g#5:2 | a5:3 g5:3 e5:2 f#5:3 a5:3 d6:2 | b5:3 a5:3 g5:8 r:2',
        mel2: 'g4:3 b4:3 d5:2 b4:6 b4:2 | g#4:3 b4:3 d5:2 b4:6 r:2 | e5:3 d5:3 c5:2 c5:3 d5:3 f#5:2 | g5:3 f#5:3 d5:6 r:2 a4:2 | g4:3 b4:3 d5:1 b4:7 b4:2 | g#4:3 b4:3 d5:1 b4:5 b4:2 d5:2 | e5:3 d5:3 c5:2 d5:3 f#5:3 a5:2 | g5:3 f#5:3 d5:8 r:2',
        coro: '=x---------------|%|x-------x-------|%', cor2: 'b5:8 d6:8 | d6:8 b5:8 | c6:8 a5:4 c6:4 | b5:6 g5:2 a5:4 f#5:4 | b5:8 d6:8 | d6:8 b5:4 d6:4 | c6:6 e6:2 d6:4 f#6:4 | d6:12 r:4',
        bat: ['enredo', { repique: '..x...xx..x...xx', '+1': { prato: 'X...............' }, '+5': { prato: 'X...............' }, 8: 'virada' }],
      },
      C: {
        ac: 'Em7 | A7 | Em7 | A7 | C7M | Bm7 | Am7 | D7sus4 D7',
        mar: 'e5:2 g5:1 a5:3 b5:2 a5:2 g5:2 e5:4 | r:4 e5:2 g5:1 a5:3 c#6:2 b5:2 a5:2 | b5:2 a5:1 g5:3 a5:2 g5:2 e5:2 d5:4 | r:4 e5:2 d5:1 e5:3 g5:2 a5:4 | r:16 *4',
        fl: 'e6:2 g6:1 a6:3 b6:2 a6:2 g6:2 e6:4 | r:4 e6:2 g6:1 a6:3 c#7:2 b6:2 a6:2 | r:16 | r:16 | r:16 *4',
        mel: '@6 r:16 *4 | e4:3 g4:3 c5:2 b4:6 g4:2 | f#4:3 a4:3 d5:2 b4:6 a4:2 | @7 a4:3 c5:3 e5:2 g5:3 e5:3 c5:2 | @8 d5:2 d5:1 d5 g5:2 g5:1 g5 a5:2 a5:1 a5 c6:4',
        ep: '=..x...x...xx..x.|%|%|%|x...............|%|%|x.......x.......', cor: '=................*4|x---------------|%|%|x-------x-------',
        bx: '=1.m1..8.m.7.5.m.|1.m1..8.m.7.5.mb|1.m1..8.m.7.5.m.|1.m1..8.m.7.5.mb|1--15--51--15--b|%|%|1...1...1.1.1.1.',
        bat: ['partido', { bumbo: 'X..x..x...x..x..', palmas: '....X.......X...', cuica: '..x...x...x.x...', cuicag: 'x...x...x.....x.', '5-7': 'enredo', 8: ['rufo', { surdo: 'X...X...X.X.X.X.', pratoinv: '........x.......' }] }],
      },
    },
    ordem: 'I [ A B A2 C ]',
  };
})(typeof window !== 'undefined' ? window : globalThis);
