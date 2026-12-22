'use strict';
/* =========================================================
   MÚSICAS 1: o TEMA DO KINHU, título, abertura, cartão, fases 1 a 4,
   alerta, vitória, resultado e fim de jogo.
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
      mel: { i: 'metais', vol: 1.15, pan: -0.06, eco: 0.3, mel: true },
      mel2: { i: 'metais', vol: 0.5, pan: 0.32, eco: 0.3 },
      tp: { i: 'trompete', vol: 1, pan: 0.05, eco: 0.34, mel: true },
      fl: { i: 'flauta', vol: 0.5, pan: 0.38, eco: 0.45 },
      cor: { i: 'cordas', vol: 0.2, eco: 0.15, centro: 'b4', vozes: 4 },
      cor2: { i: 'cordas', vol: 0.3, pan: -0.25, eco: 0.3, a: 0.05 },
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
        de: 'A', mel: '@8 ' + T.mel({ tom: 'g4', ate: 3 }) + ' | b5:3 a5:3 g5:6 r:2 d5:2 | ' + T.mel({ tom: 'g4', modo: 'samba', ate: 1 }) + ' | b4:3 d5:3 g#5:1 e5:5 e5:2 g#5:2 | a5:3 g5:3 e5:2 f#5:3 a5:3 d6:2 | b5:3 a5:3 g5:8 r:2',
        mel2: 'g4:3 b4:3 d5:2 b4:6 b4:2 | g#4:3 b4:3 d5:2 b4:6 r:2 | e5:3 d5:3 c5:2 c5:3 d5:3 f#5:2 | g5:3 f#5:3 d5:6 r:2 a4:2 | g4:3 b4:3 d5:1 b4:7 b4:2 | g#4:3 b4:3 d5:1 b4:5 b4:2 d5:2 | e5:3 d5:3 c5:2 d5:3 f#5:3 a5:2 | g5:3 f#5:3 d5:8 r:2',
        coro: '=x---------------|%|x-------x-------|%', cor2: 'b5:8 d6:8 | d6:8 b5:8 | c6:8 a5:4 c6:4 | b5:6 g5:2 a5:4 f#5:4 | b5:8 d6:8 | d6:8 b5:4 d6:4 | c6:6 e6:2 d6:4 f#6:4 | d6:12 r:4',
        bat: ['enredo', { repique: '..x...xx..x...xx', '+1': { prato: 'X...............' }, '+5': { prato: 'X...............' }, 8: 'virada' }],
      },
      C: {
        ac: 'Em7 | A7 | Em7 | A7 | C7M | Bm7 | Am7 | D7sus4 D7',
        mar: '@9 e5:2 g5:1 a5:3 b5:2 a5:2 g5:2 e5:4 | r:4 e5:2 g5:1 a5:3 c#6:2 b5:2 a5:2 | b5:2 a5:1 g5:3 a5:2 g5:2 e5:2 d5:4 | r:4 e5:2 d5:1 e5:3 g5:2 a5:4 | r:16 *4',
        fl: '@9 e6:2 g6:1 a6:3 b6:2 a6:2 g6:2 e6:4 | r:4 e6:2 g6:1 a6:3 c#7:2 b6:2 a6:2 | r:16 | r:16 | r:16 *4',
        mel: '@6 r:16 *4 | e4:3 g4:3 c5:2 b4:6 g4:2 | f#4:3 a4:3 d5:2 b4:6 a4:2 | @7 a4:3 c5:3 e5:2 g5:3 e5:3 c5:2 | @8 d5:2 d5:1 d5 g5:2 g5:1 g5 a5:2 a5:1 a5 c6:4',
        ep: '=..x...x...xx..x.|%|%|%|x...............|%|%|x.......x.......', cor: '=................*4|x---------------|%|%|x-------x-------',
        bx: '=1.m1..8.m.7.5.m.|1.m1..8.m.7.5.mb|1.m1..8.m.7.5.m.|1.m1..8.m.7.5.mb|1--15--51--15--b|%|%|1...1...1.1.1.1.',
        bat: ['partido', { bumbo: 'X..x..x...x..x..', palmas: '....X.......X...', cuica: '..x...x...x.x...', cuicag: 'x...x...x.....x.', '5-7': 'enredo', 8: ['rufo', { surdo: 'X...X...X.X.X.X.', pratoinv: '........x.......' }] }],
      },
    },
    ordem: 'I [ A B A2 C ]',
  };

  /* ---------------------------------------------------------
     ABERTURA, medida pela cena (90 bpm = 6 passos por segundo; 1 compasso = 2,67 s):
       N   0,0 s  madrugada: o tema em ré menor, na flauta, amanhece em ré maior (o dia clareia aos 8 s)
       Q  10,7 s  "Kinhu: profissional exemplar": o tema em marcha de cinejornal... que desaba aos 14,2 s, quando o pijama aparece,
                  e vira o tema de brinquedo no clarinete. 20,0 s: PLIM! (chega o e-mail)
       S  21,3 s  suspense: a catraca na penumbra; 22,75 s baque (o envelope); 24,0 s as três notas em cima do relógio (o texto sendo
                  digitado); 30,0 s GOLPE junto do carimbo; 32,0 s silêncio; 33,3 s só cordas subindo, sem pulso: quem bate é o coração
       E  37,3 s  um respiro e, aos 37,7 s, NÃÃÃO! com a orquestra inteira
       F  40,0 s  a câmera foge: "Corre, Kinhu!" a galope, em menor; 45,0 s corta para o espaço (coro e cristal);
                  47,3 s "hã?"; 48,0 s assobio e um acorde que sobe e desemboca no título (49,3 s)
     Só vale se a cena deixar a música correr do começo ao fim, sem stop() nem outra música no meio.
     --------------------------------------------------------- */
  M.abertura = {
    bpm: 90, vol: 1.05, eco: { passos: 3, volta: 0.36, filtro: 3000, vol: 0.5 },
    trilhas: {
      fl: { i: 'flauta', vol: 0.95, pan: -0.08, eco: 0.55, mel: true },
      tr: { i: 'trompa', vol: 1.05, pan: 0.12, eco: 0.4, mel: true },
      tp: { i: 'trompete', vol: 1.05, pan: 0.05, eco: 0.35, mel: true },
      cl: { i: 'clarinete', vol: 1.2, pan: -0.1, eco: 0.3, mel: true },
      fg: { i: 'fagote', vol: 1, pan: -0.15, eco: 0.4, mel: true },
      mt: { i: 'metais', vol: 0.6, pan: 0.15, eco: 0.3 },
      cv: { i: 'cordas', vol: 0.5, pan: -0.1, eco: 0.35 },
      cb: { i: 'cordas', vol: 0.6, pan: 0.1, eco: 0.2 },
      pad: { i: 'tapete', vol: 0.42, eco: 0.4 },
      hp: { i: 'harpa', vol: 0.5, pan: -0.35, eco: 0.45 },
      ass: { i: 'assobio', vol: 0.3, pan: 0.5, eco: 0.6 },
      sn: { i: 'sinos', vol: 0.6, pan: 0.2, eco: 0.5 },
      pz: { i: 'pizz', vol: 0.7, pan: 0.3, eco: 0.25 },
      pn: { i: 'piano', vol: 0.6, pan: -0.2, eco: 0.3 },
      tb: { i: 'tuba', vol: 1.05, eco: 0.1 },
      ti: { i: 'timpano', vol: 0.75, eco: 0.2 },
      gp: { i: 'golpe', vol: 0.7, eco: 0.3 },
      uu: { i: 'coruu', vol: 0.4, eco: 0.5 },
      te: { i: 'teremim', vol: 0.4, pan: 0.25, eco: 0.55 },
      cr: { i: 'cristal', vol: 0.45, pan: -0.15, eco: 0.6 },
      bat: { i: 'bateria', vol: 0.75, pecas: { ganza: { vol: 0.5, pan: -0.6 }, triangulof: { vol: 0.5, pan: 0.6 } } },
    },
    secoes: {
      N: {
        ac: 'Dm9 | Bb6 D7(b9) | Em7 A7 | D69',
        fl: '@6 r:8 f5:3 a5:3 d6:2 | bb5:6v a5:2 f#5:3 a5:3 eb6:2 | @7 d6:4 b5:4 c#6:2 d6:2 e6:4 | f#6:6v r:10',
        tr: 'r:16 | r:16 | @5..8:16 e4:3 d4:3 b3:2 c#4:3 d4:3 e4:2 | @7 f#4:3 e4:3 d4:10',
        cv: 'r:16 | @3..5:16 d5:8 c5:8 | @5..8:16 [b4 e5]:3 [g4 d5]:3 [e4 b4]:2 [g4 c#5]:3 [a4 d5]:3 [b4 e5]:2 | @7 [a4 f#5]:3 [a4 e5]:3 [f#4 d5]:10',
        cb: '@3..5:32 d2:16 | bb1:8 f#2:8 | @5..8:16 e2:8 a1:8 | @8 d2:16', pad: '@5 [d3 a3 d4 f4]:16 | [bb3 d4 f4 g4]:8 [c4 eb4 f#4 a4]:8 | [b3 e4 g4 b4]:8 [e4 g4 a4]:8 | [d4 f#4 a4 e5]:16',
        hp: '@5 d3:1 a3 e4 f4 a4 d5 e5 f5 r:8 | bb3:1 f4 bb4 d5 f5 g5 r:2 d4:1 f#4 a4 c5 eb5 f#5 r:2 | e4:1 g4 b4 d5 e5 g5 b5 d6 a4 d5 e5 g5 a5 b5 e6 g6 | @7 d4:1 f#4 a4 d5 e5 f#5 a5 d6 e6 f#6 a6 d6 a5 f#5 e5 a5',
        ass: 'r:16 *3 | r:3 a6:1s b6:0.5s a6:0.5s r:3 f#6:1s a6:0.5s b6:0.5s a6:1s r:5', sn: 'r:16 *3 | d7:4 r:12', ti: 'r:16 | r:16 | @2..7:8 r:8 a2:8z | @8 d2:4! r:12',
        bat: { 1: { ganza: 'o.o.ooo.o.o.ooo.', triangulof: '..o...o...o...o.' }, 2: { ganza: 'o.o.ooo.o.o.ooo.', triangulof: '..o...o...o...o.' }, 3: { ganza: 'o.o.ooo.........', pratoinv: '........x.......' }, 4: { prato: 'x...............', triangulo: 'x.......o.......' } },
      },
      Q: {
        ac: 'Bb6 | G7:8 Bb6:8 | G7:8 Cm7:4 F7:4 | Bb6:8 Edim:8',
        tp: 'd5:3! f5:3! bb5:2! g5:6 f5:2 | d5:3! f5:2 b5:3!q r:8 | r:16 | r:16', mt: '[f4 bb4]:3! [bb4 d5]:3! [d5 f5]:2! [bb4 d5]:6 [bb4 d5]:2 | [f4 b4]:3! [b4 d5]:2 [d5 g5]:3!q r:8 | r:16 | r:16',
        cv: 'r:8 bb5:1 c6 d6 c6 bb5 a5 g5 f5 | [b4 f5]:5 r:11 | r:16 | r:16', cb: 'bb1:16 | g1:5 r:11 | r:16 | r:16', ti: 'bb1:4! f2:4 bb1:4! f2:2 bb1:2 | g1:3! r:13 | r:16 | r:16',
        cl: 'r:16 | r:8 d5:1.5s f5:1.5s bb5:1s g5:3 f5:1s | d5:1.5s f5:1.5s b5:1s g5:3 r:1 c6:1.5s bb5:1.5s g5:1s a5:1.5s bb5:1.5s c6:1s | d6:1.5s c6:1.5s bb5:2s r:11',
        tb: 'r:16 | r:8 bb1:2s r:2 f2:2s r:2 | g1:2s r:2 d2:2s r:2 c2:2s r:2 f1:2s a1:2s | bb1:2s r:2 bb1:2s! r:10', pz: 'r:16 | r:10 [d4 g4 bb4]:2 r:2 [d4 g4 bb4]:2 | r:2 [d4 f4 b4]:2 r:2 [d4 f4 b4]:2 r:2 [eb4 g4 bb4]:2 r:2 [eb4 f4 a4]:2 | r:2 [d4 f4 bb4]:2 r:12',
        sn: 'r:16 *3 | r:8 b6:2! e7:6!', ass: 'r:16 *4',
        bat: { 1: ['marcha', { prato: 'X...............', tarol: 'X.xxX.xxX.xxXxxx' }], 2: { bumbo: 'X...X...........', tarol: 'X.xxX...........', caixeta: '..........x...x.' }, 3: { caixeta: '..x...x...x...x.', pandeiro: 'x...x...x...x...' }, 4: { caixeta: '..x.............', pandeiro: 'x...x...........' } },
      },
      S: {
        n: 6, ac: 'Edim | Edim | Fdim | Edim | Edim | F#dim', din: 0.9,
        fg: '@6 e3:2s bb3:2s f3:4! r:8 | @5..8:32 ' + SOM.catraca.mel({ tom: 'e3' }) + ' | r:16 *3', pn: '@5 r:8.5 [e2 bb2]:4! r:3.5 | @4..7:32 ' + SOM.catraca.mel({ tom: 'e2' }) + ' | r:4 [e2 f2]:8! r:4 | r:16 | r:16',
        cv: '@2..4:16 [bb4 e5]:16z | @4 [bb4 e5]:16z | @4..7:16 [b4 f5]:16z | @6 [bb4 e5]:4z @7..3:12 [g5 bb5]:12 | r:8 @2..4:8 [bb4 e5]:8z | @4..9:16 [c5 f#5]:7z [eb5 a5]:5z [f#5 c6]:4z',
        cb: '@4 e2:8.5 e2:7.5! | @4..6:32 e2:16 | f2:16 | @7 e2:4 @8..3:12 e2:12 | r:8 @3 e2:8 | @4..8:16 f#2:7 a2:5 c3:4', uu: 'r:16 *3 | r:4 @6..3:12 [e3 bb3 g4]:12 | r:16 | @3..7:16 [f#3 c4 a4]:16', te: 'r:16 *4 | r:8 @3..5:8 e5:4 f5:4> | @5..7:16 f#5:7> a5:5> c6:4',
        ti: 'r:8.5 @7 e2:3! r:4.5 | r:16 | r:8 @2..5:8 f2:8z | r:4 @9 e2:4! r:8 | r:16 | r:16', gp: 'r:16 *3 | r:4 @6 e3:8 r:4 | r:16 *2', tb: 'r:8.5 @5 e2:3 r:4.5 | r:16 *2 | r:4 @8 e2:6! r:6 | r:16 *2',
        bat: { 1: { tique: 'x...x...x...x...', taque: '..x...x...x...x.', surdom: '........x.......' }, '2-3': { tique: 'x...x...x...x...', taque: '..x...x...x...x.', surdom: 'x..o....x..o....' }, '+3': { caixeta: '........o...o.oo' }, 4: { bumbo: '....X...........', surdo: '....X...........' }, 6: { pratoinv: '........X.......', caixa: '........12345678' } },
      },
      E: {
        ac: 'Gm6', din: 0.76, tp: '@9 r:2 g5:2! bb5:2! e6:6!q r:4', mt: '@9 r:2 [g4 bb4 e5]:8!q [g4 d5]:4 r:2', tr: '@7 r:2 g3:4! bb3:4! g3:4! r:2', cv: '@9 r:2 [e6 g6]:10z r:4',
        gp: '@8 r:2 g3:10 r:4', cb: '@9 r:2 g1:6 e2:4 d2:4', tb: '@7 r:2 g1:6! e2:4! d2:4!', ti: '@9 r:2 g2:4! g2:4z d2:2! d2:2! d2:2!',
        bat: { bumbo: '..X...X...X.X.X.', prato: '..X.............', caixa: '..X.......x.xxXX', surdo: '..X...X...X.X.X.', tom3: '..........x.x.x.' },
      },
      F: {
        n: 4, ac: 'Gm6:8 E7:8 | Am7(b5):4 D7(b9):4 Gm6:6 Eb7M:2 | Eb7M:12 Eb7(#11):4 | D7sus4:16', din: [0.86, 0.8],
        tp: '@9 bb4:1.5! d5:1.5 g5:1! e5:3 d5:1 b4:1.5! d5:1.5 g#5:1! e5:3 r:1 | a5:1.5! g5:1.5 eb5:1 f#5:1.5! g5:1.5 a5:1 bb5:1.5! a5:1.5 g5:3! r:2 | r:16 | r:16',
        mt: '@8 [g3 d4]:1s r:1 [bb3 d4]:1s [bb3 d4]:1s r:1 [bb3 d4]:1s [bb3 d4]:1s r:1 [g#3 d4]:1s r:1 [b3 d4]:1s [b3 d4]:1s r:1 [b3 d4]:1s [b3 d4]:1s r:1 | [c4 eb4]:3 r:1 [c4 f#4]:3 r:1 [bb3 d4]:1.5! [c4 d4]:1.5! [bb3 g4]:3! r:2 | r:16 | r:8 @3..8:8 [g3 c4 d4]:8',
        cv: '@8 g5:1 a5 bb5 c6 d6 c6 bb5 a5 g#5 b5 d6 b5 g#5 e5 d5 b4 | eb5:1 g5 a5 g5 f#5 a5 c6 a5 [d6 g6]:6 r:2 | @5 [g5 d6]:16 | @4..8:16 [g5 c6]:16', cb: '@8 g1:2 g2 g1 g2 e2 g#2 e2 b1 | a1:2 eb2 d2 a1 g1:3 d2:3 r:2 | @6 eb2:16 | @5..8:16 d2:16',
        tb: '@6 g1:2s r:2 g1:2s r:2 e2:2s r:2 e2:2s r:2 | a1:2s r:2 d2:2s r:2 g1:3s d2:3s r:2 | r:16 | r:16', ti: '@8 g2:4! r:4 e2:4! r:4 | a2:2 r:2 d2:2 r:2 g2:3! d2:3! r:2 | r:16 | r:8 @3..7:8 d2:8z',
        uu: 'r:14 r:2 | r:14 @6 [g3 d4 bb4]:2~ | [g3 d4 bb4]:12 [g3 db4 a4]:4 | @5..7:16 [g3 c4 a4]:16', cr: 'r:16 | r:14 @8 [d5 g5 bb5]:2~ | [d5 g5 bb5]:12 r:4 | r:16', hp: 'r:16 | r:14 eb4:0.5 g4 bb4 d5 | f5:0.5 g5 bb5 d6 f6:4 r:8 r:2 | d4:1 g4 a4 c5 d5 g5 a5 c6 d6:4 r:4',
        te: 'r:16 | r:16 | r:12 @8 eb5:1.5> a5:2.5v | r:16', ass: 'r:16 *3 | d6:0.5 e6 g6 a6 c7:2 r:12', sn: 'r:16 | r:14 @6 bb6:2 | r:4 d6:4 g6:8 | r:2 d7:4 r:10',
        bat: { 1: { bumbo: 'X...X...X...X...', caixa: 'x.xxx.xxx.xxx.xx', prato: 'X...............', chimbal: 'x.x.x.x.x.x.x.x.' }, 2: { bumbo: 'X...X...X..X..X.', caixa: 'x.xxx.xxX..X....', prato: '..............X.' }, 3: { triangulo: 'x...............' }, 4: { pratoinv: 'X...............', triangulo: '..x.............', platinela: '....o.o.o.o.oooo' } },
      },
    },
    ordem: 'N Q S E F',
  };

  /* ---------------------------------------------------------
     CARTÃO: o ponteiro sobe e a pergunta também. O salto do tema (3 5 1) em cada degrau de um baixo que só sobe (lá, si, dó, ré, fá, fá#),
     seguido de três bipes de contagem; chega na dominante e para tudo. B = o ponteiro desce: o baixo escorrega de lá até ré, a marimba
     improvisa, o trompete cutuca, e a caixa vai enchendo até recomeçar.
     --------------------------------------------------------- */
  M.cartao = {
    bpm: 140, ginga: 0.2, vol: 0.94, eco: { passos: 3, volta: 0.3, filtro: 3000, vol: 0.45 },
    trilhas: {
      tp: { i: 'trompete', vol: 0.95, pan: -0.06, eco: 0.35, mel: true },
      mar: { i: 'marimba', vol: 0.9, pan: 0.16, eco: 0.3, mel: true },
      vb: { i: 'vibrafone', vol: 0.45, pan: 0.38, eco: 0.4 },
      pz: { i: 'pizz', vol: 0.45, pan: -0.34, eco: 0.25, centro: 'e4', vozes: 3 },
      cor: { i: 'cordas', vol: 0.3, eco: 0.3, a: 0.03, r: 0.1 },
      st: { i: 'metais', vol: 0.36, pan: 0.3, eco: 0.25 },
      bx: { i: 'baixo', vol: 0.95, eco: 0.04 },
      ti: { i: 'timpano', vol: 0.6, eco: 0.15 },
      bat: { i: 'bateria', vol: 0.8, pecas: { tique: { vol: 1.3 }, taque: { vol: 1.3 }, chimbal: { vol: 0.8 } } },
    },
    secoes: {
      A: {
        ac: 'Am | Bm7(b5) | C6 | D7 | F6 | F#m7(b5) | E7sus4 | E7(b9)', din: [0.94, 1.04],
        tp: 'c5:3! e5:3! a5:2! r:8 | d5:3! f5:3! b5:2! r:8 | e5:3! g5:3! c6:2! r:8 | f#5:3! a5:3! d6:2! r:8 | c6:3! a5:3 f5:2 a5:4 c6:4 | c6:3! a5:3 f#5:2 a5:4 c6:4 | b5:6 a5:2 b5:3 d6:3 e6:2 | g#5:3! b5:3! d6:2! r:8',
        mar: 'c5:3 e5:3 a5:2 a5:1s r a5:1s r a5:1s r:3 | d5:3 f5:3 b5:2 b5:1s r b5:1s r b5:1s r:3 | e5:3 g5:3 c6:2 c6:1s r c6:1s r c6:1s r:3 | f#5:3 a5:3 d6:2 d6:1s r d6:1s r d6:1s r a5:1 f#5 | f5:1 a5 c6 a5 f5 a5 c6 a5 f5 a5 c6 a5 f5 a5 c6 a5 | f#5:1 a5 c6 a5 f#5 a5 c6 a5 f#5 a5 c6 a5 eb6 c6 a5 f#5 | e5:1 a5 b5 a5 e5 a5 b5 a5 e5 b5 d6 b5 e6 d6 b5 a5 | g#5:3 b5:3 d6:2 r:8',
        vb: 'r:16 | r:13 b5:1 d6 f6 | r:16 | r:13 a5:1 d6 f#6 | [f5 a5 d6]:16 | [f#5 a5 c6]:16 | [e5 a5 b5]:16 | [d5 g#5 f6]:8 r:8', pz: '=..x...x...x...x.|%|%|%|%|%|................|x..x..x.........',
        cor: 'r:16 | r:16 | @4..6:32 [g4 c5]:16z | [f#4 c5]:16z | @6 [a4 c5 f5]:16 | [a4 c5 f#5]:16 | @6..8:16 [b4 e5]:16z | [g#4 b4 f5]:8! r:8', st: 'r:16 *4 | [a4 c5 f5]:3 [a4 c5 f5]:1 r:12 | [a4 c5 f#5]:3 [a4 c5 f#5]:1 r:12 | r:16 | [g#4 d5 f5]:3 [g#4 d5 f5]:3 [g#4 d5 f5]:2 r:8',
        bx: '=1..1..8.1..5.8.b|1..1..8.1..5.8.b|1..1..8.1..5.8.b|1..1..8.1.3.5.b.|1..1..8.1..5.8.b|1..1..8.1..5.8.b|1..1..8.1.1.1.1.|1..1..1.....1.3.', ti: 'a2:2 r:14 | r:16 | c3:2 r:14 | r:16 | f2:2 r:14 | f#2:2 r:14 | r:8 @4..7:8 e2:2 e2:2 e2:1 e2 e2 e2 | e2:3 e2:3 e2:2 r:8',
        bat: [{ bumbo: 'X..x....X..x....', palmas: '....X.......X...', chimbal: 'x.x.x.x.x.x.x.x.', tique: 'x...x...x...x...', taque: '..x...x...x...x.', '+1': { prato: 'x...............' }, '5-6': { bumbo: 'X..x..x.X..x..x.', caixa: '....X..o....X..o', chimbal: 'xoxoxoxoxoxoxoxo', palmas: '....X.......X...', tique: 'x...x...x...x...', taque: '..x...x...x...x.' }, '+5': { prato: 'x...............' }, 7: { bumbo: 'X...X...X.X.X.X.', caixa: 'o.o.o.o.o.x.xxXX', chimbal: 'xoxoxoxoxoxoxoxo', pratoinv: '........x.......' }, '+2,4': { bumbo: '..............x.', caixa: '..............ox' }, 8: { bumbo: 'X..X..X.........', caixa: 'X..X..X.........', prato: 'X...............', tique: '........x...x...', taque: '..........x...x.', caixeta: '............x.x.' } }],
      },
      B: {
        ac: 'Am7 | Am/G | F#m7(b5) | F7M | Em7 | D#dim | Dm7 | E7sus4 E7', din: [0.96, 1.04],
        mar: '@9 r:2 e5:1 g5 a5:3 c6:3 a5:2 g5:2 e5:2 | d5:3 e5:3 a5:2 r:2 a5:1 b5 c6:2 b5:2 | a5:3 c6:3 e6:2 c6:2 r:2 a5:1 c6 e6 c6 | c6:3 a5:3 f5:2 e5:4 r:4 | r:2 b4:1 d5 e5:3 g5:3 e5:2 d5:2 b4:2 | c5:3 d#5:3 f#5:2 a5:4 c6:4 | d6:3 c6:3 a5:2 f5:2 r:2 a5:1 c6 d6 f6 | e6:3! d6:3! b5:2! g#5:2 r:6',
        tp: 'r:16 *3 | r:10 c5:2s e5:2s a5:2s | r:16 | r:16 | r:16 | r:10 e5:1 e5 g#5:2 b5:2', st: 'r:16 | r:12 [g4 c5]:1 r:1 [g4 c5]:2s | r:16 | r:16 | r:16 | r:12 [f#4 a4]:1 r:1 [f#4 a4]:2s | r:16 | [a4 d5]:3! [a4 d5]:3! [a4 d5]:2! [g#4 d5]:2 r:6',
        vb: '[g4 c5 e5]:16 | r:16 | [e4 a4 c5]:16 | r:16 | [g4 b4 d5]:16 | r:16 | [f4 a4 c5]:16 | r:16', cor: 'r:16 *4 | @3..6:48 [g4 b4]:16 | [f#4 a4]:16 | [f4 a4]:16 | [a4 b4]:8! [g#4 b4]:4 r:4', pz: '=..x...x...x...x.|%|%|%|%|%|%|x..x..x.........',
        bx: 'a1:3 a1:3 a2:2 r:2 e2:1 a1:2 r:1 a1:2 | g1:3 g1:3 g2:2 r:2 e2:1 g1:2 r:1 g1:2 | f#1:3 f#1:3 f#2:2 r:2 c2:1 f#1:2 r:1 f#1:2 | f1:3 f1:3 f2:2 r:2 c2:1 f1:2 r:1 f1:2 | e2:3 e2:3 b1:2 r:2 e2:1 g2:2 r:1 e2:2 | d#2:3 d#2:3 a1:2 r:2 d#2:1 f#2:2 r:1 d#2:2 | d2:2 d2 d2 d2 d2 d2 d2 a1 | e2:3 e2:3 e2:2 r:4 e2:1 e2 g#2:2',
        ti: 'r:16 *6 | r:8 @4..7:8 a2:2 a2 d2 d2 | e2:3! e2:3! e2:2! r:8',
        bat: [{ bumbo: 'X.........x.....', estalo: '....X.......X...', ganza: 'x.oxx.oxx.oxx.ox', tamborim: 'x.x..x.x.x..x.x.', tique: 'x...x...x...x...', taque: '..x...x...x...x.', '+1': { prato: 'o...............' }, '5-6': { bumbo: 'X..x....X..x..x.', palmas: '....X.......X...', ganza: 'x.oxx.oxx.oxx.ox', tamborim: 'x.x..x.x.x..x.x.', caixa: 'o..o..o.o..o..o.', tique: 'x...x...x...x...', taque: '..x...x...x...x.' }, 7: { bumbo: 'X...X...X.X.X.X.', caixa: 'o.o.o.o.x.x.xxXX', ganza: 'xoxoxoxoxoxoxoxo', palmas: '....X.......X...', pratoinv: '........x.......' }, 8: { bumbo: 'X..X..X.........', caixa: 'X..X..X.......xx', prato: 'X...............', tique: '........x...x...', taque: '..........x...x.', caixeta: '............x.x.' } }],
      },
    },
    ordem: '[ A B ]',
  };

  /* ---------------------------------------------------------
     FASE 1, HOME, DOCE HOME: samba-funk de segunda de manhã, assobiado de pijama.
     A (assobio) A2 (enfeitado, com cavaco e metais) B (o tema em samba; depois a janela aberta) C (batucada na cozinha).
     A melodia sobe um arpejo e volta em bico de pé, sempre no mesmo passinho, um degrau acima a cada compasso.
     --------------------------------------------------------- */
  M.fase1 = {
    bpm: 108, ginga: 0.55, vol: 1, eco: { passos: 3, volta: 0.27, filtro: 3300, vol: 0.4 },
    trilhas: {
      ass: { i: 'assobio', vol: 1.05, pan: -0.06, eco: 0.36, mel: true },
      met: { i: 'metais', vol: 1.12, pan: 0.04, eco: 0.25, mel: true },
      mar: { i: 'marimba', vol: 1.25, pan: 0.14, eco: 0.2, mel: true },
      st: { i: 'metais', vol: 0.42, pan: 0.34, eco: 0.28 },
      fl: { i: 'flauta', vol: 0.4, pan: 0.36, eco: 0.42 },
      mb: { i: 'marimba', vol: 0.7, pan: 0.42, eco: 0.2, base: 'f4' },
      gt: { i: 'limpa', vol: 0.3, pan: -0.45, eco: 0.12, centro: 'c5', rasg: 7 },
      ep: { i: 'eletrico', vol: 0.3, pan: 0.28, eco: 0.18, centro: 'e4' },
      cav: { i: 'cavaco', vol: 0.28, pan: -0.4, eco: 0.08, centro: 'c5', rasg: 9 },
      cor: { i: 'cordas', vol: 0.17, eco: 0.2, centro: 'c5' },
      bx: { i: 'slap', vol: 0.85, eco: 0 },
      bat: { i: 'bateria', vol: 0.8, pecas: { agogo: { vol: 0.7 }, agogo2: { vol: 0.7 }, chimbal: { vol: 0.8 } } },
    },
    secoes: {
      I: {
        ac: 'F9 | % | % | C7sus4 C7', din: [0.88, 1],
        bx: 'f1:3! f1:1 r:1 c2:1s d2:1s f2:2 r:1 eb2:2 d2:1 c2:1 d2:1 e2:1s | f1:3! f1:1 r:1 c2:1s d2:1s f2:2 r:1 ab2:2 a2:1 f2:1 d2:1 c2:1s | f1:3! f1:1 r:1 c2:1s d2:1s f2:2 r:1 eb2:2 d2:1 c2:1 d2:1 b1:1s | c2:3 c2:1 r:1 g2:1s bb2:2 c2:2! c2:1 c2:1 d2:2 e2:2',
        ass: 'r:16 | r:8 a5:2 c6:1 d6:1~ d6:2 c6:2q | r:16 | r:14 c5:1 d5:1',
        mb: 'r:16 | r:16 | c5:1s r:2 a4:1s r:2 c5:1s r:2 d5:1s r:1 c5:1s r:1 a4:1s r:2 | r:16', gt: '=................|....x..x....x..x|%|x..x..x.X..X....',
        st: 'r:16 | r:16 | r:12 [eb4 g4 a4]:1s r:1 [f4 a4 c5]:2! | [f4 bb4 d5]:3! [f4 bb4 d5]:3! [f4 bb4 d5]:2! [e4 bb4 d5]:4! r:4',
        bat: [{ 1: { tique: 'x...x...x...x...', taque: '..x...x...x...x.', estalo: '....X.......X...', caixeta: '........x..x..x.' }, 2: { bumbo: 'X..x..x...Xx....', estalo: '....X.......X...', chimbal: 'x.x.x.x.x.x.x.x.', pandeiro: '..x..x.x..x..x.x', caixeta: 'x..x..x...x.x...' }, 3: { bumbo: 'X..x..x...Xx....', palmas: '....X.......X...', chimbal: 'xoxoxoxoxoxoxoxo', pandeiro: '..x..x.x..x..x.x', cuica: '..x...x...x.x...', cuicag: 'x...x...x.....x.' }, 4: ['virada2', { bumbo: 'X..X..X.X.......', pratoinv: '........x.......' }] }],
      },
      A: {
        ac: 'F69 | Em7(b5) A7 | Dm7 | Cm7 F7 | Bb69 | Bbm6 | Am7 D7 | Gm7 C7', din: 0.94,
        ass: 'c5:2 f5:1 a5:3 g5:2 f5:2 e5:1 f5:3 r:2 | d5:2 g5:1 bb5:3 a5:2 g5:2 f5:1 e5:3 r:2 | f5:2 a5:1 d6:3 c6:2 a5:2 g5:1 a5:3 r:2 | r:2 g5:1 a5:1 bb5:2 a5:1 g5:3 f5:2 eb5:4 | d5:2 f5:1 bb5:3 a5:2 f5:2 d5:1 f5:3 r:2 | db5:2 f5:1 bb5:3 ab5:2 g5:2 f5:1 g5:3 r:2 | a5:3 c6:3 e6:2 d6:3 c6:3 a5:2 | bb5:3 a5:1 g5:2 f5:2 e5:3 g5:3 r:2',
        mb: 'r:13 c5:1s a4:1s e4:1s | r:13 c#5:1s a4:1s g4:1s | r:13 c5:1s a4:1s f4:1s | r:16 | r:13 d5:1s bb4:1s a4:1s | r:13 db5:1s bb4:1s g4:1s | r:16 | r:12 g4:1s c5:1s e5:1s g5:1s',
        gt: '=..x..x.X..x..x..|..x..x.X..x..x..|%|%|%|%|%|x.x..x.X..x.X...', ep: '=x-----..x----...|x-----..x-----..|x-----..x----...|x-----..x-----..|x-----..x----...|x-----..x----...|x-----..x-----..|x-----..x-----..',
        bx: '=1--1.m8-m.5-6.b.|1--1..5-1--1..b.|1--1.m8-m.5-7.b.|1--1..5-1--1..b.|1--1.m8-m.5-3.5.|1--1.m8-m.5-6.b.|1--1..5-1--1..b.|1--1..5-1--1..b.',
        bat: [{ bumbo: 'X..x..x...Xx..o.', caixa: '....X..o.o..X..o', chimbal: 'xoxoxoxoxoxoxoxo', pandeiro: '..x..x.x..x..x.x', ganza: 'xooxxooxxooxxoox', caixeta: 'x..x..x...x.x...', '+1': { prato: 'X...............' }, '+2,6': { caixa: '..............ox', aberto: '......x.........' }, '+4': { aberto: '..............x.', caixa: '...........o.xxo' }, 8: ['virada2', { pandeiro: '..x..x.x..x..x.x' }] }],
      },
      A2: {
        de: 'A', ac: 'F69 | Em7(b5) A7 | Dm7 | Cm7 F7 | Bb7M | Bbm6 | Am7 D7 | Gm7:6 C7:4 F69:6', din: 1,
        ass: 'c5:1 d5:1 f5:1 a5:3 g5:1 f5:1 e5:2 f5:1 f5:3 c6:2 | bb5:2 g5:1 bb5:3 a5:2 g5:1 a5:1 f5:1 e5:3 c#5:2 | d5:1 f5:1 a5:1 d6:3 c6:1 a5:1 c6:2 a5:1 g5:1 a5:3 r:1 | r:2 g5:1 a5:1 bb5:2 c6:1 bb5:3 a5:2 f5:4 | d6:2 c6:1 d6:3 f6:2 d6:2 c6:1 a5:3 r:2 | db6:2 c6:1 db6:3 f6:2 db6:2 bb5:1 g5:3 r:2 | c6:3 e6:3 d6:2 c6:3 a5:3 f#5:2 | g5:2 bb5:2 d6:2 c6:2 e5:2 f5:4 r:2',
        mb: null, ep: '=x-----..x----...|x-----..x-----..|x-----..x----...|x-----..x-----..|x-----..x----...|x-----..x----...|x-----..x-----..|x-----....x---..', st: 'r:16 | r:12 [g4 c#5 e5]:1s r:1 [g4 c#5 e5]:2! | r:16 | r:12 [a4 c5 eb5]:1s r:1 [a4 c5 eb5]:2! | r:6 [a4 d5 f5]:2 r:6 [a4 d5 f5]:2! | r:6 [g4 bb4 db5]:2 r:6 [g4 bb4 db5]:2! | [g4 c5 e5]:3 [g4 c5 e5]:3 r:2 [f#4 c5 d5]:3 [f#4 c5 d5]:3 r:2 | [f4 bb4 d5]:6 [e4 bb4 d5]:4 [f4 a4 d5]:4! r:2',
        cav: '=X.x.Xx.X.x.X.xX.', bx: '=1--1.m8-m.5-6.b.|1--1..5-1--1..b.|1--1.m8-m.5-7.b.|1--1..5-1--1..b.|1--1.m8-m.5-3.5.|1--1.m8-m.5-6.b.|1--1..5-1--1..b.|1--1.51--.1---5.',
        bat: [{ bumbo: 'X..x..x...Xx..o.', caixa: '....X..o.o..X..o', chimbal: 'xoxoxoxoxoxoxoxo', tamborim: 'x.x.xx.x.x.x.xx.', pandeiro: '..x..x.x..x..x.x', ganza: 'xooxxooxxooxxoox', agogo: 'x.x....x.x......', agogo2: '....xx.....x.x..', '+1': { prato: 'X...............' }, '+3,7': { caixa: '..............ox', aberto: '......x.........' }, '+4': { repique: '..........x.xxXx' }, 8: { bumbo: 'X.....X...X.....', caixa: 'X.....X...X.xxXX', prato: '..........x.....', tamborim: 'x.x.xx.x.x......' } }],
      },
      B: {
        ac: 'F6 | D7 | Gm7 C7 | F6 | Bb69 | A7 | Dm7 G7 | C7sus4 C7',
        met: T.mel({ tom: 'f4', modo: 'samba' }) + ' | r:16 *4', ass: 'r:16 *4 | d6:3 c6:1 d6:2 f6:4 d6:2 a5:4 | c#6:3 b5:1 c#6:2 e6:4 c#6:2 g5:4 | f5:2 a5:2 d6:2 c6:2 b5:2 d6:2 f6:4 | f6:3 d6:3 c6:2 bb5:2 g5:2 e5:2 r:2',
        fl: 'r:9 a5:1 c6:1 d6:3 c6:2 | r:9 a5:1 c6:1 d6:1 c6:1 a5:1 f#5:2 | r:16 | r:7 c6:1 a5:1 c6:1 d6:2 f6:4 | a5:6 d6:6 c6:4 | g5:6 c#6:6 e6:4 | d6:8 f6:8 | g6:6 f6:2 e6:4 r:4',
        st: 'r:16 *4 | r:6 [f4 bb4 d5]:2 r:8 | r:6 [g4 c#5 e5]:2 r:8 | r:6 [f4 a4 c5]:2 r:4 [f4 b4 d5]:2 r:2 | [f4 bb4 d5]:3 [f4 bb4 d5]:3 [f4 bb4 d5]:2 [e4 bb4 c5]:2 [e4 bb4 c5]:2 [e4 g4 c5]:2! r:2',
        cor: '=x---------------|%|x-------x-------|x---------------|%|%|x-------x-------|x-------x-------', cav: '=X.x.Xx.X.x.X.xX.', ep: '=..x...x...x...x.',
        bx: '=1--15--51--15--b|%|1--5..5-1--5..b.|1--15--51--13--b|1-----5-1---5-b.|1-----5-1---5-b.|1--5--5-1--5--b-|1..1..1.1.1.1.b.',
        bat: ['samba', { bumbo: 'x..xo..xx..xo..x', caixa: '....x..o.o..x..o', '+1': { prato: 'X...............' }, '+2': { repique: '........x..xx.x.' }, '+4': { repique: '......x.x.xxx.Xx', cuica: '..x...x.........', cuicag: 'x...x...........' }, '+5': { prato: 'x...............' }, '+6': { repique: '........x..xx.x.' }, 8: ['virada', { surdo: 'X..X..X.X.X.X...' }] }],
      },
      C: {
        ac: 'Dm7 | G7 | Dm7 | G7 | Bbm7 | Eb7 | Am7 D7 | Gm7 C7', din: 0.95,
        mar: 'a4:1s a4:1s r:1 c5:2 d5:1 r:1 f5:1 r:1 d5:2 c5:1 a4:1s c5:2 r:1 | r:2 d5:1 f5:1 g5:2 f5:1 d5:2 b4:1 r:1 d5:2 r:3 | a4:1s a4:1s r:1 c5:2 d5:1 r:1 f5:1 r:1 d5:2 c5:1 a4:1s c5:2 r:1 | r:2 b5:1 a5:1 g5:2 f5:1 d5:2 f5:1 g5:3 r:3 | ab4:1s bb4:1s r:1 db5:2 eb5:1 r:1 f5:1 r:1 eb5:2 db5:1 bb4:1s db5:2 r:1 | r:2 eb5:1 g5:1 bb5:2 ab5:1 g5:2 eb5:1 db5:3 r:3 | c5:3 e5:3 g5:2 f#5:3 a5:3 c6:2 | bb5:3 g5:1 a5:2 bb5:2 c6:3 e6:1 r:4',
        ass: 'r:16 | r:12 a5:1 b5:1 d6:2~ | d6:2 r:14 | r:12 d6:1 b5:1 a5:2 | r:16 | r:12 bb5:1 c6:1 eb6:2~ | eb6:2 r:14 | r:14 c5:1 d5:1',
        fl: 'a5:1s a5:1s r:1 c6:2 d6:1 r:1 f6:1 r:1 d6:2 c6:1 a5:1s c6:2 r:1 | r:16 | a5:1s a5:1s r:1 c6:2 d6:1 r:1 f6:1 r:1 d6:2 c6:1 a5:1s c6:2 r:1 | r:16 | ab5:1s bb5:1s r:1 db6:2 eb6:1 r:1 f6:1 r:1 eb6:2 db6:1 bb5:1s db6:2 r:1 | r:16 | c6:3 e6:3 g6:2 f#6:3 a6:3 c7:2 | bb6:3 g6:1 a6:2 bb6:2 c7:4 r:4',
        st: 'r:16 | r:16 | r:16 | r:13 [f4 b4 d5]:1s r:1 [f4 b4 d5]:1s | [ab4 db5 f5]:2! r:14 | r:13 [g4 db5 eb5]:1s r:1 [g4 db5 eb5]:1s | [g4 c5 e5]:3 [g4 c5 e5]:3 r:2 [f#4 c5 d5]:3 [f#4 c5 d5]:3 r:2 | [f4 bb4 d5]:3! [f4 bb4 d5]:3! [f4 bb4 d5]:2! [e4 bb4 d5]:4! r:4',
        gt: '=................|%|............x..x|%|%|%|x..x..x.x..x..x.|x..x..x.X..X....', ep: '=x...............|................|%|%|x-------x-------|%|%|%',
        bx: 'd2:2! r:1 d2:1s r:2 a1:1s c2:1 d2:2 r:1 f2:1s r:1 d2:1s c2:1 a1:1s | g1:2! r:1 g1:1s r:2 d2:1s f2:1 g2:2 r:1 f2:1s r:1 d2:1s b1:1 g1:1s | d2:2! r:1 d2:1s r:2 a1:1s c2:1 d2:2 r:1 f2:1s g2:1 f2:1s d2:1 c2:1s | g1:2! r:1 g1:1s r:2 d2:1s f2:1 g2:2 r:1 f2:1s r:1 d2:1s b1:1 a1:1s | bb1:2! r:1 bb1:1s r:2 f2:1s ab2:1 bb2:2 r:1 ab2:1s r:1 f2:1s db2:1 bb1:1s | eb2:2! r:1 eb2:1s r:2 bb1:1s db2:1 eb2:2 r:1 g2:1s r:1 eb2:1s db2:1 bb1:1s | a1:3 a1:1 r:2 e2:2 d2:3 d2:1 r:2 f#2:2 | g1:3 bb1:1 r:1 d2:1 g2:2 c2:2! c2:1 c2:1 d2:2 e2:2',
        bat: [{ palmas: '....X.......X...', chimbal: 'xoxoxoxoxoxoxoxo', caixeta: 'x..x..x...x.x...', agogo: 'x.x....x.x......', agogo2: '....xx.....x.x..', '+1': { prato: 'X...............', bumbo: 'X.....x...X.....' }, '+2': { bumbo: 'X.....x...X.....', cuica: '............x...', cuicag: '..........x...x.' }, '+3': { bumbo: 'X..x..x...Xx..o.', pandeiro: '..x..x.x..x..x.x' }, '+4': { bumbo: 'X..x..x...Xx..o.', pandeiro: '..x..x.x..x..x.x', cuica: '............x.x.', cuicag: '..........x..x..', caixa: '..........o.x.xx' },
          '5-6': { bumbo: 'X..x..x...Xx..o.', caixa: '....X..o.o..X..o', chimbal: 'xoxoxoxoxoxoxoxo', pandeiro: '..x..x.x..x..x.x', caixeta: 'x..x..x...x.x...', agogo: 'x.x....x.x......', agogo2: '....xx.....x.x..' }, '+6': { cuica: '............x...', cuicag: '..........x...x.' }, 7: ['samba', { bumbo: 'X..x..x.X..x..x.', caixa: '....x.......x..o' }], 8: ['rufo', { surdo: 'X..X..X.X.X.X...', pratoinv: '........x.......', plim: '............X...' }] }],
      },
    },
    ordem: 'I [ A A2 B C ]',
  };

  /* ---------------------------------------------------------
     FASE 2, TRÂNSITO DO CAOS: surf rock de asfalto. Guitarra com mola, bumbo de motor, cuíca pedindo passagem.
     I (o motor pega) A (guitarra, mi menor) B (o tema em sol, largo, por cima da bateria a mil) A2 (troca de marcha: um tom acima) C (a ladeira: acordes que descem de meio em meio tom).
     pica() repica cada nota em semicolcheias, a palhetada da surf music.
     --------------------------------------------------------- */
  const pica = s => s.replace(/([a-g][#b]?\d):(\d+)/g, (m, n, d) => Array.from({ length: +d }, (_, i) => n + ':1' + (i % 4 ? '' : '!')).join(' '));
  M.fase2 = {
    bpm: 172, ginga: 0.15, vol: 1, eco: { ms: 78, volta: 0.42, filtro: 3800, vol: 0.45 },
    trilhas: {
      gt: { i: 'limpa', vol: 1.25, pan: -0.08, eco: 0.5, mel: true },
      met: { i: 'metais', vol: 1.05, pan: 0.04, eco: 0.3, mel: true },
      tp: { i: 'trompete', vol: 1, pan: 0.08, eco: 0.35, mel: true },
      g2: { i: 'limpa', vol: 0.55, pan: 0.5, eco: 0.5 },
      ri: { i: 'limpa', vol: 0.3, pan: -0.55, eco: 0.25, centro: 'g4', rasg: 6 },
      org: { i: 'orgao', vol: 0.2, pan: 0.38, eco: 0.2, centro: 'b4' },
      st: { i: 'metais', vol: 0.42, pan: 0.3, eco: 0.25 },
      bx: { i: 'baixo', vol: 0.9, eco: 0 },
      bat: { i: 'bateria', vol: 0.8, pecas: { chimbal: { vol: 0.8 }, conducao: { vol: 0.8 }, cuica: { vol: 1.2 }, cuicag: { vol: 1.2 } } },
    },
    secoes: {
      I: {
        ac: 'Em | % | Em | B7', gt: 'b4:4!> e3:12 | r:8 e5:3!> e4:5 | e3:2s e3:1 e3:1 g3:2 g#3:2 a3:2s a3:1 a3:1 bb3:2 b3:2 | b3:2s b3:1 b3:1 c4:2 c#4:2 d4:2 d#4:2 e4:2! f#4:2!',
        g2: 'r:16 | r:16 | r:16 | b4:2s b4:1 b4:1 c5:2 c#5:2 d5:2 d#5:2 e5:2 f#5:2', st: 'r:16 | r:16 | r:16 | r:8 [f#4 a4 d#5]:2 r:2 [f#4 b4 d#5]:2! [f#4 b4 d#5]:2!',
        bx: 'e1:16 | r:8 e2:4!> e1:4 | e2:2 e2:1 e2:1 e2:2 e2:2 e2:2 e2:1 e2:1 d2:2 c#2:2 | b1:2 b1:1 b1:1 b1:2 b1:2 b1:2 b1:2 c2:2 d#2:2',
        bat: [{ 1: { bumbo: 'X...............', prato: 'X...............', cuicag: '........x...x...' }, 2: { cuica: '..x...x.........', tom1: 'XxXx............', tom2: '....XxXx........', tom3: '........XxXxXxXx', caixa: '........o.o.x.xX' }, 3: { bumbo: 'X...x...X...x...', caixa: '..x...x...x...x.', chimbal: 'x.x.x.x.x.x.x.x.', prato: 'X...............', cuica: '......x.......x.', cuicag: '....x.......x...' }, 4: { bumbo: 'X...x...X...X...', caixa: '..x...x.x.xxXxXX', chimbal: 'x.x.x.x.........', pratoinv: '........x.......' } }],
      },
      A: {
        ac: 'Em | % | Am | % | Em | % | C7 | B7 | Em | % | Am | % | F#m7(b5) | B7 | Em | Em:8 D7:8', din: 0.96,
        gt: 'b4:2 b4 c5 b4 a4 g4 f#4 g4 | e4:4 r:2 e4:2 g4 a4 b4:4 | c5:2 c5 d5 c5 b4 a4 g#4 a4 | e4:4 r:2 a4:2 b4 c5 e5:4 | g5:3! f#5:3 e5:2 d#5:3 e5:3 b4:2 | d5:3 b4:3 a4:2 g4:3 a4:3 b4:2 | bb4:3 c5:3 e5:2 g5:6! e5:2 | f#5:3 d#5:3 b4:2 a4:4 b4:4 | ' +
          'b4:2 b4 c5 b4 a4 g4 f#4 g4 | e4:4 r:2 e4:2 g4 b4 e5:4 | e5:2 e5 f#5 e5 d5 c5 b4 c5 | a4:4 r:2 c5:2 d5 e5 a5:4! | a5:3! f#5:3 e5:2 f#5:3 e5:3 c5:2 | b4:3 d#5:3 f#5:2 a5:3 f#5:3 d#5:2 | e5:2! e5:1 e5 e5:2 d#5 e5 b4 g4 b4 | e4:6! r:10',
        ri: '=....X.......X...|....X.......X.x.', org: 'r:16 *8 | [g4 b4 e5]:16 | % | [a4 c5 e5]:16 | % | [a4 c5 e5]:16 | [a4 b4 d#5]:16 | [g4 b4 e5]:16 | [g4 b4 e5]:8 [f#4 a4 d5]:8',
        st: 'r:16 *8 | r:12 [g4 b4 e5]:1s r:1 [g4 b4 e5]:2! | r:16 | r:12 [a4 c5 e5]:1s r:1 [a4 c5 e5]:2! | r:16 | r:16 | r:16 | r:16 | r:6 a4:1 c5:1 d5:2! f#5:2! a5:2! f#5:2!',
        bx: '=1.1.3.5.8.7.5.3.|1.1.3.5.8.7.5.b.|1.1.3.5.8.7.5.3.|1.1.3.5.8.7.5.b.|1.1.3.5.8.7.5.3.|1.1.3.5.8.7.5.b.|1.1.3.5.8.7.5.b.|1.1.3.5.8.5.3.b.|1.1.3.5.8.7.5.3.|1.1.3.5.8.7.5.b.|1.1.3.5.8.7.5.3.|1.1.3.5.8.7.5.b.|1.1.3.5.8.7.5.b.|1.1.3.5.8.5.3.b.|1.1.3.5.8.7.5.3.|1.....b.1.3.5.b.',
        bat: [{ bumbo: 'X.......X.X.....', caixa: '....X.X.....X...', chimbal: 'x.x.x.x.x.x.x.x.', '+1': { prato: 'X...............' }, '+2,6': { bumbo: '......x.......x.' }, '+4': { aberto: '..............x.', caixa: '..............xx' }, 8: { bumbo: 'X.......X...X...', caixa: '....X.X.....XxXX', tom1: '........Xx......', tom2: '..........Xx....', chimbal: 'x.x.x.x.........' }, '9-14': { bumbo: 'X.......X.X.....', caixa: '....X.X.....X...', conducao: 'x.x.x.x.x.x.x.x.', pandeiro: '..x...x...x...x.', ganza: 'xoxoxoxoxoxoxoxo' }, '+9': { prato: 'X...............' }, '+10,14': { bumbo: '......x.......x.', caixa: '...............o' }, '+12': { tom1: '............Xx..', tom2: '..............Xx', cuica: '........x.......', cuicag: '..........x.....' }, 15: { bumbo: 'X.xXx...X.xXx...', caixa: '....x.x.....x.x.', prato: 'X...............', chimbal: 'x.x.x.x.x.x.x.x.' }, 16: { bumbo: 'X...............', prato: 'X...............', cuica: '........x.x...x.', cuicag: '......x.....x...', caixa: '..........x.xxXX' } }],
      },
      B: {
        ac: T.ac({ tom: 'G', tempo: 2 }) + ' | C7M | D | Bm7 | Em7 | Am7 | C7M | B7sus4 | B7:12 C#7:4',
        met: '@8 ' + T.mel({ tom: 'g4', tempo: 2 }) + ' | r:16 *8',
        tp: 'r:16 *8 | e5:6 g5:2 e5:4 c5:4 | f#5:6 a5:2 f#5:4 d5:4 | d5:6 f#5:2 a5:4 f#5:4 | g5:6 b5:2 g5:4 e5:4 | c5:3 e5:3 a5:2 g5:3 e5:3 c5:2 | e5:3 g5:3 c6:2! b5:3 g5:3 e5:2 | b5:12! a5:4 | f#5:3! d#5:3! b4:2! r:8',
        g2: pica('r:16 | b4:4 d5:4 e5:4 d5:4 | r:16 | g#4:4 b4:4 d5:4 b4:4 | r:16 | f#4:4 a4:4 c5:4 d5:4 | r:16 | g4:4 b4:4 d5:4 g5:4 | ') + 'r:16 *6 | ' + pica('e4:4 f#4:4 a4:4 b4:4 | b4:4 d#5:4 f#5:4 g#5:2 b5:2'),
        ri: '=....X.......X...|....X.......X.x.', org: 'r:16 *8 | [e4 g4 c5]:16 | [f#4 a4 d5]:16 | [f#4 a4 d5]:16 | [g4 b4 e5]:16 | [g4 a4 c5]:16 | [g4 b4 e5]:16 | [e4 a4 b4]:16 | [d#4 a4 b4]:8 r:8',
        st: 'r:16 *8 | r:8 [e4 g4 c5]:2! r:6 | r:8 [f#4 a4 d5]:2! r:6 | r:8 [f#4 a4 d5]:2! r:6 | r:8 [g4 b4 e5]:2! r:6 | [e4 g4 c5]:3 [e4 g4 c5]:3 [e4 g4 c5]:2 r:8 | [g4 b4 e5]:3 [g4 b4 e5]:3 [g4 b4 e5]:2 r:8 | r:16 | [f#4 a4 d#5]:3! [f#4 a4 d#5]:3! [f#4 a4 d#5]:2! r:8',
        bx: '=1.1.5.1.8.1.5.6.|1.1.5.1.8.7.5.b.|1.1.5.1.8.1.5.7.|1.1.5.1.8.7.5.b.|1.1.5.1.8.1.5.b.|1.1.5.1.8.1.5.b.|1.1.5.1.8.1.5.6.|1.1.5.1.8.7.5.b.|1.1.5.1.8.7.5.b.|1.1.5.1.8.7.5.b.|1.1.5.1.8.7.5.b.|1.1.5.1.8.7.5.b.|1.1.5.1.8.7.5.b.|1.1.5.1.8.7.5.b.|1.1.1.1.1.1.1.1.|1..1..1.........',
        bat: [{ bumbo: 'X...x...X.x.x...', caixa: '....X.......X..o', chimbal: 'x.x.x.x.x.x.x.x.', surdo: '....x.......x...', tamborim: 'x.x.xx.x.x.x.xx.', '+1': { prato: 'X...............' }, '+2,6': { caixa: '..........o..o.x', cuica: '..........x.x...', cuicag: '..............x.' }, '+4': { tom1: '............Xx..', tom3: '..............Xx' }, '+5': { prato: 'x...............' }, 8: { bumbo: 'X.....X.X...x...', caixa: '....X.....x.XxXX', tamborim: 'x.x.xx.x.x......', surdo: '....x.......x...' }, '+9': { prato: 'X...............' }, '+13': { prato: 'x...............' }, 15: { bumbo: 'X...X...X...X...', caixa: 'x.x.x.x.xxxxXXXX', pratoinv: '........x.......' }, 16: { bumbo: 'X..X..X.........', caixa: 'X..X..X.........', prato: 'X...............', cuica: '........x.x...x.', cuicag: '............x...', tom3: '............X.XX' } }],
      },
      A2: {
        tom: 2, ac: 'Em | % | Am | % | Em | % | C7 | B7', din: 1.03,
        gt: 'b4:2! b4 c5 b4 a4 g4 f#4 g4 | e4:4 r:2 e4:2 g4 b4 e5:4 | e5:2! e5 f#5 e5 d5 c5 b4 c5 | a4:4 r:2 c5:2 d5 e5 a5:4! | b5:3! a5:3 g5:2 f#5:3 g5:3 e5:2 | d5:3 b4:3 a4:2 g4:3 b4:3 e5:2 | g5:3! e5:3 c5:2 bb4:6 c5:2 | d#5:3 f#5:3 a5:2 f#5:4 d#5:4',
        g2: 'g4:2 g4 a4 g4 f#4 e4 d#4 e4 | b3:4 r:12 | c5:2 c5 d5 c5 b4 a4 g#4 a4 | e4:4 r:12 | g5:3 f#5:3 e5:2 d5:3 e5:3 b4:2 | a4:3 g4:3 f#4:2 e4:3 g4:3 b4:2 | e5:3 c5:3 g4:2 e4:6 g4:2 | f#4:3 a4:3 b4:2 a4:4 f#4:4',
        ri: '=....X.......X...|....X.......X.x.', org: '[g4 b4 e5]:16 | % | [a4 c5 e5]:16 | % | [g4 b4 e5]:16 | % | [g4 bb4 e5]:16 | [f#4 a4 d#5]:16',
        st: 'r:16 | r:6 [g4 b4 e5]:2! r:8 | r:16 | r:6 [a4 c5 e5]:2! r:8 | r:16 | r:16 | [e4 g4 bb4]:3 [e4 g4 bb4]:3 [e4 g4 bb4]:2 r:8 | [f#4 a4 b4]:3 [f#4 a4 b4]:3 [f#4 a4 b4]:2 r:8',
        bx: '=1.1.3.5.8.7.5.3.|1.1.3.5.8.7.5.b.|1.1.3.5.8.7.5.3.|1.1.3.5.8.7.5.b.|1.1.3.5.8.7.5.3.|1.1.3.5.8.7.5.b.|1.1.3.5.8.7.5.b.|1.1.3.5.8.5.3.b.',
        bat: [{ bumbo: 'X...x...X.x.x...', caixa: '....X.X.....X..o', conducao: 'x.x.x.x.x.x.x.x.', pandeiro: '..x...x...x...x.', ganza: 'xoxoxoxoxoxoxoxo', '+1': { prato: 'X...............' }, '+2,6': { bumbo: '......x.......x.', caixa: '..............ox' }, '+4': { caixa: '..............xX', tom1: '............Xx..' }, '+5': { prato: 'X...............' }, 8: { bumbo: 'X..X..X.X...X...', caixa: 'x..x..x.....XxXX', tom1: '........Xx......', tom2: '..........Xx....' } }],
      },
      C: {
        ac: 'F#m7 | F7 | Em7 | Eb7 | D7 | C7 | B7 | %', din: [0.92, 1.02],
        gt: '[f#4 c#5]:3! [f#4 c#5]:3! [a4 e5]:2! r:8 | [f4 c5]:3 [f4 c5]:3 [a4 eb5]:2 r:8 | [e4 b4]:3! [e4 b4]:3! [g4 d5]:2! r:8 | [eb4 bb4]:3 [eb4 bb4]:3 [g4 db5]:2 r:8 | a4:2 c5 d5 f#5 a5:3 f#5:3 d5:2 | bb4:2 c5 e5 g5 bb5:3 g5:3 e5:2 | ' + pica('b4:4 d#5:4 f#5:4 d#5:4 | f#5:4 a5:4 b5:4 a5:2 f#5:2'),
        tp: 'r:16 | r:10 a5:2 c6:1 a5:3q | r:16 | r:10 g5:2 bb5:1 g5:3q | r:16 *4', st: 'r:8 [a4 c#5 e5]:1s r:1 [a4 c#5 e5]:1s r:1 [a4 c#5 e5]:4q | r:16 | r:8 [g4 b4 d5]:1s r:1 [g4 b4 d5]:1s r:1 [g4 b4 d5]:4q | r:16 | [f#4 a4 c5]:3 [f#4 a4 c5]:3 [f#4 a4 c5]:2 r:8 | [e4 g4 bb4]:3 [e4 g4 bb4]:3 [e4 g4 bb4]:2 r:8 | [d#4 f#4 a4]:16 | [f#4 a4 d#5]:8 [f#4 a4 d#5]:2! [f#4 a4 d#5]:2! [f#4 b4 d#5]:4!',
        ri: '=................*6|X.x.X.x.X.x.X.x.|%', bx: '=1..1..1.m.1.5.b.|%|%|%|1.1.3.5.8.7.5.b.|1.1.3.5.8.7.5.b.|1.1.1.1.1.1.1.1.|1.1.1.1.3.3.5.5.',
        bat: [{ bumbo: 'X..x..X...X.....', caixa: '............X...', cuica: '........x.x.....', cuicag: '..............x.', chimbal: 'x.x.x.x.x.x.x.x.', ganza: 'xoxoxoxoxoxoxoxo', '+1': { prato: 'X...............' }, '2,4': { bumbo: 'X..x..X...X..x..', caixa: '............X.xx', cuica: '........x.......', cuicag: '..........x...x.', chimbal: 'x.x.x.x.x.x.x.x.', ganza: 'xoxoxoxoxoxoxoxo' }, '5-6': { bumbo: 'X.......X.X.....', caixa: '....X.X.....X...', conducao: 'x.x.x.x.x.x.x.x.', ganza: 'xoxoxoxoxoxoxoxo' }, '+5': { prato: 'X...............' }, 7: { bumbo: 'X...X...X...X...', caixa: 'x.x.x.x.x.x.x.x.', tom3: 'x...x...x...x...' }, 8: { bumbo: 'X...X...X.X.X.X.', caixa: '3344556677889999', pratoinv: '........x.......' } }],
      },
    },
    ordem: 'I [ A B A2 C ]',
  };

  /* ---------------------------------------------------------
     FASE 3, CORRE QUE O PONTO FECHA!: frevo de rua atrasado para o trabalho, com ska no refrão.
     A e A2: os metais perguntam, as madeiras respondem correndo (sol menor). B: o tema, primeiro em maior (dá tempo!), depois em menor (não dá...).
     C: escada de quintas, meio compasso para cada naipe. D: só o relógio, a marimba e a tuba, enchendo até estourar de novo.
     --------------------------------------------------------- */
  M.fase3 = {
    bpm: 158, ginga: 0.25, vol: 0.94, eco: { passos: 3, volta: 0.24, filtro: 3400, vol: 0.36 },
    trilhas: {
      met: { i: 'metais', vol: 1.1, pan: -0.12, eco: 0.25, mel: true },
      cl: { i: 'clarinete', vol: 1.08, pan: 0.3, eco: 0.25, mel: true },
      fl: { i: 'flauta', vol: 0.42, pan: 0.42, eco: 0.35, oit: 1 },
      tp: { i: 'trompete', vol: 0.5, pan: -0.36, eco: 0.25 },
      st: { i: 'metais', vol: 0.45, pan: -0.3, eco: 0.2 },
      mar: { i: 'marimba', vol: 0.92, pan: 0.12, eco: 0.2, mel: true },
      org: { i: 'orgao', vol: 0.23, pan: 0.34, eco: 0.14, centro: 'd5' },
      gt: { i: 'limpa', vol: 0.34, pan: -0.42, eco: 0.1, centro: 'd5', rasg: 5 },
      cor: { i: 'cordas', vol: 0.3, eco: 0.25, a: 0.05 },
      tb: { i: 'tuba', vol: 0.95, eco: 0.06 },
      bx: { i: 'baixo', vol: 0.9, eco: 0 },
      bat: { i: 'bateria', vol: 0.8, pecas: { tarol: { vol: 1.1 }, tique: { vol: 1.3 }, taque: { vol: 1.3 } } },
    },
    secoes: {
      I: {
        ac: 'Gm | D7 | Gm:8 D7:8 | D7(b9)', met: '@8 d5:1! d5 d5 r d5:1 d5 d5 r g5:3! f#5:1 g5:2 r:2 | d5:1! d5 d5 r d5:1 d5 d5 r a5:3! g5:1 a5:2 r:2 | bb5:3! a5:3! g5:2! f#5:3 g5:3 d5:2 | eb5:3! d5:3! c5:2! a4:2! r:6',
        cl: 'r:16 | r:16 | r:16 | r:10 d5:1 e5 f#5 g5 a5 c6', fl: 'r:16 | r:16 | r:16 | r:10 d5:1 e5 f#5 g5 a5 c6', st: '[g4 bb4]:1 [g4 bb4] [g4 bb4] r [g4 bb4]:1 [g4 bb4] [g4 bb4] r [g4 d5]:3 [g4 d5]:1 [g4 d5]:2 r:2 | [f#4 a4]:1 [f#4 a4] [f#4 a4] r [f#4 a4]:1 [f#4 a4] [f#4 a4] r [f#4 d5]:3 [f#4 d5]:1 [f#4 d5]:2 r:2 | [g4 d5]:3! [g4 d5]:3! [g4 bb4]:2! r:8 | [f#4 c5]:3! [f#4 c5]:3! [f#4 a4]:2! [f#4 c5]:2! r:6',
        tb: 'g2:1 g2 g2 r g2:1 g2 g2 r g1:3! g1:1 g1:2 r:2 | d2:1 d2 d2 r d2:1 d2 d2 r d2:3! d2:1 d2:2 r:2 | g1:3! g1:3! g1:2! d2:3 eb2:3 e2:2 | f#2:3! f#2:3! d2:2! d2:2! r:2 d2:1 c2 bb1 a1',
        bat: [{ 1: { caixa: 'Xxx.Xxx.X..xX...', bumbo: 'X...X...X..xX...', prato: 'X...............', tique: '..............x.' }, 2: { caixa: 'Xxx.Xxx.X..xX.xx', bumbo: 'X...X...X..xX...', prato: 'X...............' }, 3: ['frevo', { bumbo: 'X..X..X.x...x...', caixa: 'X..X..X.....x..x' }], 4: { bumbo: 'X..X..X.X.......', caixa: 'X..X..X.X.xxxXXX', surdo: 'X..X..X.X.......', prato: 'X...............', pratoinv: '........x.......' } }],
      },
      A: {
        ac: 'Gm | % | Cm | % | Am7(b5) D7(b9) | Gm | Eb7 D7 | Gm:8 D7:8', din: 0.96,
        met: 'g4:1! r bb4 d5:2 g5:1 r f#5 g5:2 r:2 d5:2 bb4:2 | r:16 | c5:1! r eb5 g5:2 c6:1 r b5 c6:2 r:2 g5:2 eb5:2 | r:16 | a5:1! a5 r a5 c6:2 bb5:1 a5 f#5:1! f#5 r a5 d5:2 eb5:1 c5 | bb4:1 a4 bb4 c5 d5:2 g5:2 r:8 | g5:2! bb5:1 db6:3 bb5:1 g5 f#5:2! a5:1 c6:3 a5:1 f#5 | g5:2! r:1 d5:1 g5:2! r:10',
        cl: 'r:16 | d5:1! eb5 d5 c5 bb4 a4 bb4 c5 d5 g5 f#5 g5 a5 g5 f5 eb5 | d5:2 r:14 | g5:1! ab5 g5 f5 eb5 d5 eb5 f5 g5 c6 b5 c6 d6 c6 bb5 a5 | r:16 | r:8 g4:1 bb4 d5 g5 f#5 g5 a5 bb5 | r:16 | r:8 d5:1! e5 f#5 a5 d6:2! r:2',
        fl: 'r:16 | d5:1! eb5 d5 c5 bb4 a4 bb4 c5 d5 g5 f#5 g5 a5 g5 f5 eb5 | d5:2 r:14 | g5:1! ab5 g5 f5 eb5 d5 eb5 f5 g5 c6 b5 c6 d6 c6 bb5 a5 | r:16 | r:8 g4:1 bb4 d5 g5 f#5 g5 a5 bb5 | r:16 | r:8 d5:1! e5 f#5 a5 d6:2! r:2',
        st: 'r:16 | r:2 [g4 bb4 d5]:1s r:3 [g4 bb4 d5]:1s r:3 [g4 bb4 d5]:1s r:3 [g4 bb4 d5]:1s r:1 | r:16 | r:2 [g4 c5 eb5]:1s r:3 [g4 c5 eb5]:1s r:3 [g4 c5 eb5]:1s r:3 [g4 c5 eb5]:1s r:1 | r:16 | r:8 r:2 [g4 bb4 d5]:1s r:3 [g4 bb4 d5]:1s r:1 | r:16 | [g4 bb4]:2 r:1 [g4 bb4]:1 [g4 bb4]:2 r:10',
        gt: '=..X...X...X...X.', tb: '=1...5...1...5...|1...5...1.7.5.b.|1...5...1...5...|1...5...1.7.5.b.|1...5...1...5.b.|1...5...1.3.5.b.|1...1...1...1.b.|1..11...1...5.b.',
        bat: ['frevo', { bumbo: 'x...x...x...x...', caixa: '....x..o....x..o', '+1': { prato: 'X...............' }, '+2,6': { caixa: '..o...o...o..o.x' }, '+4': { caixa: '..........x.xxXx' }, '+5': { prato: 'x...............' }, 8: { bumbo: 'X..xX...X...X...', caixa: 'X..xX...x.x.xxXX', tarol: '........XxXxXxXx', prato: 'X...............' } }],
      },
      A2: {
        ac: 'Gm | % | Cm | F7 | Bb | Eb | Am7(b5) D7 | Gm F7', din: 1,
        met: 'g4:1! bb4 d5 g5:3! f#5:1 g5 bb5:2 g5:2 d5:4 | r:16 | c5:1! eb5 g5 c6:3! b5:1 c6 eb6:2 c6:2 g5:4 | r:16 | d6:2! bb5:1 f5 r:2 f5:1 bb5 d6:2 c6:1 bb5 c6:2 d6:2 | eb6:2! bb5:1 g5 r:2 g5:1 bb5 eb6:2 d6:1 c6 d6:2 eb6:2 | c6:3! a5:3! eb5:2 d5:2 f#5:1 a5:3 c6:2 | bb5:3 a5:1 g5:4! r:8',
        tp: 'd4:1 g4 bb4 d5:3 d5:1 d5 g5:2 d5:2 bb4:4 | r:16 | g4:1 c5 eb5 g5:3 g5:1 g5 c6:2 g5:2 eb5:4 | r:16 | bb5:2 f5:1 d5 r:2 d5:1 f5 bb5:2 a5:1 g5 a5:2 bb5:2 | g5:2 g5:1 eb5 r:2 eb5:1 g5 bb5:2 bb5:1 g5 bb5:2 c6:2 | a5:3 eb5:3 c5:2 a4:2 d5:1 f#5:3 a5:2 | g5:3 f#5:1 d5:4 r:8',
        cl: 'r:16 | bb5:1! a5 g5 f5 eb5 d5 c5 bb4 a4 bb4 c5 d5 eb5 f#5 g5 a5 | g5:2 r:14 | eb6:1! d6 c6 bb5 a5 g5 f5 eb5 d5 eb5 f5 g5 a5 bb5 c6 a5 | r:16 | r:16 | r:16 | r:8 f5:1! a5 c6 eb6:3! r:2',
        fl: 'r:16 | bb5:1! a5 g5 f5 eb5 d5 c5 bb4 a4 bb4 c5 d5 eb5 f#5 g5 a5 | g5:2 r:14 | eb5:1! d5 c5 bb4 a4 g4 f4 eb4 d4 eb4 f4 g4 a4 bb4 c5 a4 | r:4 bb4:1 c5 d5 eb5 f5:2 r:6 | r:4 bb4:1 c5 d5 f5 g5:2 r:6 | r:16 | r:8 f4:1! a4 c5 eb5:3! r:2',
        st: 'r:16 | r:2 [g4 bb4 d5]:1s r:3 [g4 bb4 d5]:1s r:3 [g4 bb4 d5]:1s r:3 [g4 bb4 d5]:1s r:1 | r:16 | r:2 [f4 a4 eb5]:1s r:3 [f4 a4 eb5]:1s r:3 [f4 a4 eb5]:1s r:3 [f4 a4 eb5]:1s r:1 | r:16 *3 | r:8 [f4 a4 eb5]:3! [f4 a4 eb5]:3! r:2',
        gt: '=..X...X...X...X.', org: '=..x...x...x...x.', tb: '=1...5...1...5...|1...5...1.7.5.b.|1...5...1...5.b.|1...5...1.7.5.b.|1...5...1.3.5.b.|1...5...1.3.5.b.|1...5...1...5.b.|1..11...1...3.5.',
        bat: ['frevo', { bumbo: 'x...x...x...x..o', caixa: '....X..o....X..o', chimbal: 'x.x.x.x.x.x.x.x.', '+1': { prato: 'X...............' }, '+2,6': { caixa: '..o...o...o..o.x' }, '+4': { caixa: '..........x.xxXx', aberto: '..............x.' }, '+5': { prato: 'X...............' }, 8: { bumbo: 'X..xX...X..X....', caixa: 'X..xX...X..X..XX', prato: 'X.......X..X....', tom1: '............XX..' } }],
      },
      B: {
        ac: T.ac({ tom: 'Bb' }) + ' | ' + T.ac({ tom: 'G', modo: 'menor' }), din: 1,
        met: '@8 ' + T.mel({ tom: 'bb4' }) + ' | ' + T.mel({ tom: 'g4', modo: 'menor' }),
        tp: 'f4:3 bb4:3 d5:2 d5:6 d5:2 | b4:3 d5:3 f5:2 d5:6 r:2 | eb5:3 d5:3 c5:2 c5:3 eb5:3 f5:2 | f5:3 eb5:3 d5:8 r:2 | r:16 *4',
        cl: '@6 r:8 bb5:1 a5 g5 f5 g5:2 r:2 | r:8 g5:1 f5 d5 b4 d5:2 r:2 | r:16 | r:6 f5:1 g5 bb5 d6 c6 bb5 g5 bb5 f5:2 | r:8 g5:1 f#5 g5 a5 bb5:2 r:2 | r:8 g#5:1 b5 d6 b5 g#5:2 r:2 | r:16 | r:6 d5:1 eb5 e5 f5 f#5 g5 a5 bb5 a5 f#5',
        fl: 'r:8 bb4:1 a4 g4 f4 g4:2 r:2 | r:8 g4:1 f4 d4 b3 d4:2 r:2 | r:16 | r:6 f4:1 g4 bb4 d5 c5 bb4 g4 bb4 f4:2 | r:8 g4:1 f#4 g4 a4 bb4:2 r:2 | r:8 g#4:1 b4 d5 b4 g#4:2 r:2 | r:16 | r:6 d4:1 eb4 e4 f4 f#4 g4 a4 bb4 a4 f#4',
        cor: 'r:16 *4 | [bb4 d5 e5]:16 | [b4 d5 e5]:16 | [a4 c5 eb5]:8 [a4 c5 eb5]:8 | [bb4 d5 g5]:16', org: '=..X...X...X...X.', gt: '=..X...X...X...X.',
        bx: '=1.1.3.3.5.5.6.5.|1.1.3.3.5.5.7.b.|1.1.3.b.1.1.5.b.|1.1.3.3.5.5.3.b.|1.1.3.3.5.5.6.5.|1.1.3.3.5.5.3.b.|1.1.3.b.1.1.5.b.|1.1.3.3.5.b.1.5.',
        bat: [{ bumbo: '....X.......X..x', caixa: '....X.......X...', chimbal: 'x...x...x...x...', aberto: '..x...x...x...x.', pandeiro: '..x...x...x...x.', '+1': { prato: 'X...............' }, 4: { bumbo: 'X...X...X...X...', caixa: '....X.....x.xxXX', aberto: '..x...x.........' }, '5-7': ['frevo', { bumbo: 'x...x...x...x...', caixa: '....X..o....X..o' }], '+5': { prato: 'X...............' }, 8: ['frevo', { bumbo: 'X...X...X...X...', caixa: '....X...x.x.XxXX' }] }],
      },
      C: {
        ac: 'D7 | G7 | C7 | F7 | Bb7 | Eb7 | Am7(b5) | D7', din: [0.95, 1.04],
        met: 'f#5:1! f#5 r a5 c6:2 a5:2 r:8 | f5:1! f5 r g5 b5:2 g5:2 r:8 | e5:1! e5 r g5 bb5:2 g5:2 r:8 | eb5:1! eb5 r f5 a5:2 f5:2 r:8 | d5:1! d5 r f5 ab5:2 f5:2 r:8 | db5:1! db5 r eb5 g5:2 eb5:2 r:8 | c5:3! eb5:3! a5:2! g5:3 eb5:3 c5:2 | f#5:3! a5:3! d6:2! r:8',
        tp: 'a4:1 a4 r c5 f#5:2 c5:2 r:8 | b4:1 b4 r d5 f5:2 d5:2 r:8 | g4:1 g4 r bb4 e5:2 bb4:2 r:8 | a4:1 a4 r c5 eb5:2 c5:2 r:8 | f4:1 f4 r ab4 d5:2 ab4:2 r:8 | g4:1 g4 r bb4 db5:2 bb4:2 r:8 | eb4:3 a4:3 c5:2 c5:3 a4:3 g4:2 | c5:3 f#5:3 a5:2 r:8',
        cl: 'r:8 d6:1! c6 bb5 a5 g5 f#5 e5 d5 | r:8 d6:1! c6 b5 a5 g5 f5 e5 d5 | r:8 c6:1! bb5 a5 g5 f5 e5 d5 c5 | r:8 c6:1! bb5 a5 g5 f5 eb5 d5 c5 | r:8 bb5:1! ab5 g5 f5 eb5 d5 c5 bb4 | r:8 bb5:1! ab5 g5 f5 eb5 db5 c5 bb4 | r:16 | r:8 d5:1! e5 f#5 g5 a5 bb5 c6 d6',
        fl: 'r:8 d6:1! c6 bb5 a5 g5 f#5 e5 d5 | r:8 d6:1! c6 b5 a5 g5 f5 e5 d5 | r:8 c6:1! bb5 a5 g5 f5 e5 d5 c5 | r:8 c6:1! bb5 a5 g5 f5 eb5 d5 c5 | r:8 bb5:1! ab5 g5 f5 eb5 d5 c5 bb4 | r:8 bb5:1! ab5 g5 f5 eb5 db5 c5 bb4 | r:16 | r:8 d5:1! e5 f#5 g5 a5 bb5 c6 d6',
        gt: '=..X...X...X...X.', tb: '=1...3...5...3.b.|1...3...5...3.b.|1...3...5...3.b.|1...3...5...3.b.|1...3...5...3.b.|1...3...5...3.b.|1..1..1.3..3..3.|1..1..1.1.1.1.1.',
        bat: ['frevo', { bumbo: 'x...x...x...x...', caixa: 'X..X....o.o.o.o.', '+1': { prato: 'X...............' }, '+2,6': { caixa: '............x.xx' }, '+4': { tom1: '........xx......', tom2: '..........xx....', tom3: '............Xxxx' }, 7: { bumbo: 'X..X..X.X..X..X.', caixa: 'X..X..X.X..X..X.', prato: 'X...............', tarol: 'xxxxxxxxxxxxxxxx' }, 8: { bumbo: 'X..X..X.X...X...', caixa: 'X..X..X.45566789', prato: 'X...............' } }],
      },
      D: {
        ac: 'Gm | % | % | % | Eb7 | % | D7 | %', din: [0.82, 1.02],
        mar: 'g5:1! d5 bb4 d5 g5 d5 a5! d5 bb5! d5 a5 d5 g5! d5 f#5 d5 | g5:1! d5 bb4 d5 g5 d5 a5! d5 bb5! d5 c6 d5 bb5! d5 a5 d5 | g5:1! d5 bb4 d5 g5 d5 a5! d5 bb5! d5 a5 d5 g5! d5 f#5 d5 | g5:1! d5 bb4 d5 g5 d5 a5! d5 d6! d5 c6 d5 bb5! d5 a5 d5 | g5:1! eb5 bb4 eb5 g5 eb5 a5! eb5 bb5! eb5 a5 eb5 g5! eb5 f5 eb5 | g5:1! eb5 db5 eb5 bb5! eb5 g5 eb5 db6! eb5 bb5 eb5 g5! eb5 bb5 eb5 | f#5:1! d5 a4 d5 a5! d5 f#5 d5 c6! d5 a5 d5 f#5! d5 a5 d5 | d6:1! a5 f#5 a5 d6! a5 f#5 a5 c6:1 r:7',
        st: 'r:16 | r:12 [g3 d4]:1s r:1 [g3 d4]:2! | r:16 | r:12 [g3 d4]:1s r:1 [g3 d4]:2! | [g4 db5]:8z r:8 | [g4 db5]:16z | [f#4 c5]:16z | [f#4 c5 d5]:8! r:8',
        cl: 'r:16 *7 | r:8 a5:1! bb5 a5 g5 f#5 e5 d5 c5', fl: 'r:16 *7 | r:8 a5:1! bb5 a5 g5 f#5 e5 d5 c5',
        cor: 'r:16 *4 | [g4 bb4]:16 | [g4 bb4 db5]:16 | [a4 c5 f#5]:16 | [a4 c5 f#5]:8 r:8', tb: 'g1:2! r:14 | g1:2! r:10 d2:2 f#2:2 | g1:2! r:14 | g1:2! r:10 f2:2 e2:2 | eb2:3! eb2:3! eb2:2! r:8 | eb2:3 eb2:3 eb2:2 eb2:2 g2:2 bb2:2 g2:2 | d2:2 d2 d2 d2 d2 d2 d2 d2 | d2:2! d2 d2 d2 d2:1! c2 bb1 a1 g#1:2 a1:2',
        bat: [{ tique: 'x...x...x...x...', taque: '..x...x...x...x.', surdo: 'X...............', caixeta: 'x..x..x...x.x...', '+1': { prato: 'X...............' }, '3-4': { tique: 'x...x...x...x...', taque: '..x...x...x...x.', surdo: 'X...............', chimbal: 'xoxoxoxoxoxoxoxo', caixeta: 'x..x..x...x.x...' }, 5: { tique: 'x...x...x...x...', taque: '..x...x...x...x.', bumbo: 'X..X..X.........', chimbal: 'xoxoxoxoxoxoxoxo', tarol: 'oooooooooooooooo' }, 6: { tique: 'x...x...x...x...', taque: '..x...x...x...x.', bumbo: 'X..X..X.x.x.x.x.', chimbal: 'xoxoxoxoxoxoxoxo', tarol: 'xooxxooxxooxxoox' }, 7: { bumbo: 'X...X...X...X...', tarol: 'XxxxXxxxXxxxXxxx', caixa: 'o...o...x...x...' }, 8: { bumbo: 'X.X.X.X.X.......', tarol: 'XxXxXxXxXXXXXXXX', caixa: 'x.x.x.x.x.x.XxXX', pratoinv: '........x.......' } }],
      },
    },
    ordem: 'I [ A A2 B C D ]',
  };

  /* ---------------------------------------------------------
     FASE 4, OPERAÇÃO COXINHA: bossa de espião com fome, em dó menor: contrabaixo, vassourinha, estalo de dedos e clarinete na ponta do pé.
     A (clarinete com pizzicato) A2 (trompete com surdina) B (barra limpa: o tema vira bossa em mi bemol, na flauta) C (parou! ouviu alguma coisa?).
     HARM4 é a harmonia do A; a perseguição ('alerta') corre pelos MESMOS acordes, por isso a troca soa natural.
     --------------------------------------------------------- */
  const HARM4 = 'Cm6 | Ab7(#11) | Dm7(b5) | G7(b9) | Cm6 | Fm7 Bb7 | Eb7M Ab7 | Dm7(b5) G7(b9)';
  M.fase4 = {
    bpm: 88, suingue: 0.12, vol: 1.02, eco: { passos: 3, volta: 0.34, filtro: 2800, vol: 0.5 },
    trilhas: {
      cl: { i: 'clarinete', vol: 1, pan: -0.06, eco: 0.4, mel: true },
      sd: { i: 'surdina', vol: 1, pan: 0.08, eco: 0.45, mel: true },
      fl: { i: 'flauta', vol: 0.95, pan: 0, eco: 0.45, mel: true },
      pz: { i: 'pizz', vol: 0.6, pan: 0.26, eco: 0.3 },
      vb: { i: 'vibrafone', vol: 0.36, pan: 0.36, eco: 0.35, centro: 'a4', vozes: 3 },
      v2: { i: 'vibrafone', vol: 0.55, pan: 0.4, eco: 0.4 },
      vio: { i: 'violao', vol: 0.42, pan: -0.38, eco: 0.12, centro: 'g4', rasg: 10 },
      cor: { i: 'cordas', vol: 0.3, eco: 0.35, a: 0.09 },
      fg: { i: 'fagote', vol: 0.6, pan: -0.2, eco: 0.25 },
      bx: { i: 'baixo', vol: 1, eco: 0.05 },
      bat: { i: 'bateria', vol: 0.95, pecas: { tarol: { vol: 0.75, pan: 0.1 }, conducao: { vol: 0.7 }, aro: { vol: 0.9 }, bumbo: { vol: 0.7 }, estalo: { vol: 1.1 }, ganza: { vol: 0.9 } } },
    },
    secoes: {
      I: {
        ac: 'Cm6 | Cm6:12 G7(b9):4', bx: 'c2:3 eb2:3 f#2:1 r:1 g2:4 r:2 g1:1 b1:1 | c2:3 eb2:3 f#2:1 r:1 g2:4! r:4',
        cl: '@6 r:16 | r:8 g4:1s ab4:1s g4:1s f#4:1s g4:2s r:2', pz: 'r:8 g4:2s c5:2s eb5:4 | r:8 r:6 b4:1s d5:1s',
        bat: [{ estalo: '....X.......X...', tarol: '................', tique: 'x...x...x...x...', 2: { estalo: '....X.......X...', tarol: '........o.ooxoxx', tique: 'x...x...........', chimbal: '....x.......x...' } }],
      },
      A: {
        ac: HARM4,
        cl: 'c5:3s eb5:3s g5:5v f#5:1 g5:2s r:2 | c5:3s eb5:3s gb5:5v f5:1 eb5:2s r:2 | d5:3s f5:3s ab5:5v g5:1 f5:2s r:2 | b4:3s d5:3s f5:2 ab5:2 g5:4 r:2 | c5:3s eb5:3s g5:5v f#5:1 g5:2 a5:2 | c6:3! ab5:3 f5:2 ab5:3 g5:3 f5:2 | g5:3 d5:3 bb4:2 c5:3 gb5:3 eb5:2 | f5:3 d5:3 ab4:2 b4:4 r:4',
        pz: 'c4:3 eb4:3 g4:2 r:8 | c4:3 eb4:3 gb4:2 r:8 | d4:3 f4:3 ab4:2 r:8 | b3:3 d4:3 f4:2 r:8 | c4:3 eb4:3 g4:2 r:8 | r:16 | r:16 | r:12 b4:1s d5:1s f5:1s ab5:1s',
        vb: '=......x...x.....|%|%|%|%|x-----..x-----..|%|x-----..x---....', bx: '=1--1--5-8--7--b.|1--1--5-8--7--b.|1--1--5-8--7--5-|1--1--3-5--7--b.|1--1--5-8--7--b.|1--1--b.1--5--b.|1--1--b.1--5--b.|1--1--b.1---....',
        bat: [{ tarol: 'o.ooxoo.o.ooxoo.', aro: '...x..x...x..x..', bumbo: 'x.....o.x.....o.', estalo: '....X.......X...', chimbal: '....x.......x...', '+2,6': { tarol: '..............x.', bumbo: '..............o.' }, '+4': { aro: '..............x.', tarol: '.............xo.' }, 8: { tarol: 'o.ooxoo.o.oo....', bumbo: 'x.....o.x.......', aro: '...x..x...x.....', estalo: '....X.......X...', caixeta: '............x..x' } }],
      },
      A2: {
        ac: 'Cm6 Cm7M | Ab7(#11) | Dm7(b5) | G7(b9) | Cm6 | Fm7 Bb7 | Eb7M Ab7 | Dm7(b5):4 G7(b9):4 Cm6:4 Bb7:4',
        sd: 'r:2 g5:1 f#5:1 g5:2s c5:2s eb5:2s g5:4v r:2 | r:2 gb5:1 f5:1 gb5:2s c5:2s eb5:2s gb5:4v r:2 | r:2 ab5:1 g5:1 ab5:2s d5:2s f5:2s c6:4v r:2 | b5:3 ab5:3 f5:2 d5:3 b4:3 ab4:2 | g4:2 c5:2 eb5:2 g5:1 a5:1 g5:4v eb5:2 c5:2 | ab5:2 c6:1 ab5:3 f5:2 d5:2 f5:1 ab5:3 bb5:2 | bb5:3 g5:3 d5:2 c5:2 eb5:1 gb5:3 ab5:2 | f5:3 d5:3 b4:2 c5:6 r:2',
        fg: 'c3:8 r:4 c3:1s d3:1s eb3:1s g3:1s | ab2:8 r:4 ab2:1s c3:1s eb3:1s gb3:1s | f3:8 r:4 f3:1s ab3:1s c4:1s ab3:1s | g3:4 f3:4 d3:4 b2:4 | c3:8 r:8 | r:16 | r:16 | r:8 c3:2s eb3:2s d3:2s bb2:2s',
        cor: '[c5 eb5]:8 [b4 eb5]:8 | [bb4 eb5]:8 [c5 gb5]:8 | [ab4 d5]:16 | [ab4 b4]:16 | [a4 c5]:16 | [ab4 c5]:8 [ab4 d5]:8 | [g4 bb4]:8 [gb4 c5]:8 | [f4 ab4]:4 [f4 b4]:4 [eb4 a4]:4 [d4 ab4]:4',
        vb: '=..x..x....x..x..|%|%|%|%|..x..x....x..x..|%|%', vio: '=x..x..x...x..x..|%|%|%|%|x..x..x.x..x..x.|%|x...x...x.......',
        bx: '=1--1--5-8--7--b.|1--1--5-8--7--b.|1--1--5-8--7--5-|1--1--3-5--7--b.|1--1--5-8--7--b.|1--1--b.1--5--b.|1--1--b.1--5--b.|1---1---1---1--b',
        bat: [{ tarol: 'o.ooxoo.o.ooxoo.', aro: 'x..x..x...x..x..', bumbo: 'x..ox..ox..ox..o', estalo: '....x.......x...', conducao: 'x.x.x.x.x.x.x.x.', ganza: 'oooooooooooooooo', '+1': { prato: 'o...............' }, '+4': { tarol: '..........o.xoxo' }, '+6': { caixeta: '..........o..o..' }, 8: { tarol: 'o.ooxoo.o.ooxxxx', bumbo: 'x..ox..ox..ox...', aro: 'x..x..x...x.....', conducao: 'x.x.x.x.x.......' } }],
      },
      B: {
        ac: T.ac({ tom: 'Eb' }) + ' | Abm6 | Gm7 C7(b9) | Fm7 Dm7(b5) | G7sus4 G7(b9)', din: 1.04,
        fl: T.mel({ tom: 'eb5' }) + ' | r:16 *4', cl: 'r:16 *4 | b4:3 eb5:3 ab5:4v f5:4 r:2 | d5:3 f5:3 bb5:2 g5:2 e5:2 db5:4 | c5:3 ab4:3 c5:2 f5:3 ab5:3 c6:2 | c6:8v b5:3 ab5:1 r:4',
        v2: 'r:6 g4:1 bb4 eb5:2 g5:2 r:4 | r:6 g4:1 bb4 c5:2 e5:2 r:4 | r:16 | r:6 bb4:1 c5 eb5:2 g5:2 bb5:4 | r:16 *4', sd: '@5 r:16 *4 | r:10 b4:1 c5 eb5:2 r:2 | r:10 bb4:1 c5 e5:2 r:2 | r:16 | r:12 g5:1 f5 d5 b4',
        cor: 'eb5:16 | e5:8 c5:8 | f5:8 d5:8 | eb5:12 g5:4 | [ab4 b4 eb5]:16 | [bb4 d5]:8 [bb4 e5]:8 | [ab4 c5]:8 [ab4 d5]:8 | [g4 c5 f5]:8 [f4 b4 f5]:4 r:4', vio: '=x..x..x...x..x..', vb: '=x---------------|%|x-------x-------|x---------------|%|x-------x-------|%|%',
        bx: '=1-----5-1---5-5,-|1-----5-1---5-b.|1-----5-1---5-b.|1-----5-1---5-6-|1-----5-1---5-b.|1-----b.1---5-b.|1-----b.1---5-b.|1-----5-1---....',
        bat: ['bossa', { conducao: 'x.x.x.x.x.x.x.x.', tarol: 'o.ooxoo.o.ooxoo.', '+1': { prato: 'o...............' }, '+4': { triangulo: '............o...', tarol: '............xoxo' }, '+5': { triangulo: 'o...............' }, 8: { bumbo: 'x..ox..ox.......', aro: 'x..x..x...x.....', tarol: 'o.ooxooxo.x.....', estalo: '............X...' } }],
      },
      C: {
        ac: 'Cm6 | Db7 | Cm6 | G7(b9)', din: [0.9, 1],
        bx: 'c2:3 eb2:3 f#2:1 r:1 g2:4 r:2 g1:1s b1:1s | db2:3 f2:3 g2:1 r:1 ab2:4 r:2 ab1:1s c2:1s | c2:3 eb2:3 f#2:1 r:1 g2:4 r:2 f#2:1s f2:1s | g1:2! r:14',
        pz: 'r:8 c4:1 eb4 f#4 g4 c5 eb5 f#5 g5 | r:8 db4:1 f4 g4 ab4 b4 db5 f5 g5 | r:8 c4:1 eb4 f#4 g4 c5 eb5 f#5 g5 | r:16', cl: '@6 r:12 g5:1 f#5:1 g5:2s | r:12 ab5:1 g5:1 ab5:2s | r:12 g5:1 f#5:1 g5:2s | r:8 bb4:1s b4:1s d5:1s f5:1s ab5:2s g5:2s',
        sd: 'g5:4q r:12 | ab5:4q r:12 | r:16 | [g4 b4 f5]:2 r:14', vb: '=x-----..........|%|%|X...............', cor: 'r:16 | r:16 | [c5 eb5]:16z | r:16',
        bat: [{ estalo: '....X.......X...', chimbal: '....x.......x...', tarol: 'o.ooxoo.o.ooxoo.', bumbo: 'x.....o.........', 4: { bumbo: 'X...............', prato: 'x...............', tique: '....x...x.......', taque: '......x...x.....', caixeta: '............x.xx' } }],
      },
    },
    ordem: 'I [ A A2 B C ]',
  };

  /* ---------------------------------------------------------
     ALERTA: a fase 4 com o cozinheiro atrás. Mesmos acordes e mesma melodia do A da fase4, a galope:
     metais no lugar do clarinete, marimba correndo e panelada no lugar da vassourinha. Ao despistar, a fase4 volta do compasso em que parou.
     --------------------------------------------------------- */
  M.alerta = {
    bpm: 152, ginga: 0.2, vol: 0.95, interrompe: true, eco: { passos: 3, volta: 0.24, filtro: 3400, vol: 0.36 },
    trilhas: {
      met: { i: 'metais', vol: 1.08, pan: -0.06, eco: 0.25, mel: true },
      mar: { i: 'marimba', vol: 0.95, pan: 0.2, eco: 0.18, mel: true },
      cl: { i: 'clarinete', vol: 0.62, pan: 0.36, eco: 0.25 },
      tp: { i: 'trompete', vol: 0.62, pan: 0.28, eco: 0.3 },
      sir: { i: 'metais', vol: 0.62, pan: -0.42, eco: 0.3, porta: 0.09 },
      cor: { i: 'cordas', vol: 0.3, eco: 0.22, a: 0.03, r: 0.08 },
      pn: { i: 'piano', vol: 0.34, pan: -0.32, eco: 0.1, centro: 'g4' },
      bx: { i: 'slap', vol: 0.9, eco: 0 },
      bat: { i: 'bateria', vol: 0.8, pecas: { caixeta: { vol: 1.1 }, agogo: { vol: 0.9 }, agogo2: { vol: 0.9 } } },
    },
    secoes: {
      I: {
        n: 1, ac: 'G7(b9)', met: '[g4 b4 f5]:2! r:1 [g4 b4 f5]:1 r:2 [ab4 b4 f5]:2! r:2 g4:1 ab4 b4 d5 f5 ab5', sir: 'b4:4> f5:4> b4:4> f5:4', bx: 'g1:2! r:1 g1:1 r:2 g1:2! r:2 g1:1s ab1:1s b1:1s d2:1s c2:1s b1:1s',
        mar: 'r:10 g5:1 ab5 b5 d6 f6 ab6', bat: { bumbo: 'X..x..X...x.x.x.', caixa: 'X..x..X...xxxxXX', prato: 'X...............', agogo: 'X..x..X.........', caixeta: '..........x.x.x.' },
      },
      A: {
        ac: HARM4, din: 0.97,
        met: 'c5:2! c5:1 eb5:2! eb5:1 g5:4!v f#5:1 g5:1 r:1 c6:1! r:2 | c5:2! c5:1 eb5:2! eb5:1 gb5:4!v f5:1 eb5:1 r:1 c6:1! r:2 | d5:2! d5:1 f5:2! f5:1 ab5:4!v g5:1 f5:1 r:1 d6:1! r:2 | b4:2! b4:1 d5:2! d5:1 f5:2 ab5:2 g5:2 f5:1 d5:1 b4:2 | c5:2! c5:1 eb5:2! eb5:1 g5:4!v f#5:1 g5:1 a5:2 b5:2 | c6:3! ab5:3 f5:2 ab5:3 g5:3 f5:2 | g5:3! d5:3 bb4:2 c5:3 gb5:3 eb5:2 | f5:2! d5:1 ab4:3 f5:2 g5:2! g5:1 g5:1 r:4',
        mar: '@5 r:16 *3 | r:16 | r:16 *3 | @8 r:12 g4:1 b4 d5 f5', cl: 'r:13 eb5:1 g5 c6 | r:13 eb5:1 gb5 c6 | r:13 f5:1 ab5 d6 | r:16 | r:16 | f4:1 ab4 c5 f5 ab5 f5 c5 ab4 bb4 d5 f5 ab5 bb5 ab5 f5 d5 | eb4:1 g4 bb4 eb5 g5 eb5 bb4 g4 ab4 c5 eb5 gb5 ab5 gb5 eb5 c5 | d4:1 f4 ab4 d5 f5 d5 ab4 f4 g4:2! r:6',
        pn: '=..X...X...X...X.', bx: '=1.1.5.1.8.1.6.b.|1.1.5.1.8.1.7.b.|1.1.5.1.8.1.7.5.|1.1.3.1.5.1.7.b.|1.1.5.1.8.1.6.b.|1.1.5.b.1.1.5.b.|1.1.5.b.1.1.5.b.|1.1.5.b.1.1.1.b.',
        bat: [{ bumbo: 'X...x...X.x.x...', caixa: '....X..o....X..o', chimbal: 'xoxoxoxoxoxoxoxo', caixeta: 'x..x..x...x.x...', pandeiro: '..x...x...x...x.', '+1': { prato: 'X...............' }, '+2,6': { bumbo: '......x.......x.', caixa: '..............ox' }, '+4': { agogo: 'x.x.....x.x.....', agogo2: '....x.x.....x.x.' }, 8: { bumbo: 'X.....X.X.X.....', caixa: 'X..x..X.x.x.xxXX', prato: 'X...............', agogo: '........x.x.x.x.' } }],
      },
      A2: {
        ac: HARM4, din: 1,
        mar: '@6 c5:1! g4 c5 eb5 g5! eb5 c5 eb5 g5! f#5 g5 a5 g5! eb5 c5 g4 | c5:1! ab4 c5 eb5 gb5! eb5 c5 eb5 gb5! f5 gb5 ab5 gb5! eb5 c5 ab4 | d5:1! ab4 d5 f5 ab5! f5 d5 f5 ab5! g5 ab5 c6 ab5! f5 d5 ab4 | d5:1! b4 d5 f5 ab5! f5 d5 f5 b5! ab5 f5 ab5 g5! f5 d5 b4 | c5:1! g4 c5 eb5 g5! eb5 c5 eb5 a5! g5 a5 c6 eb6! c6 a5 g5 | f5:1! c5 f5 ab5 c6! ab5 f5 ab5 bb5! f5 bb5 d6 f6! d6 bb5 ab5 | g5:1! eb5 g5 bb5 eb6! bb5 g5 bb5 gb5! eb5 gb5 c6 eb6! c6 ab5 gb5 | f5:1! d5 f5 ab5 d6! ab5 f5 d5 b5! ab5 f5 d5 b4! d5 f5 ab5',
        tp: 'c5:12!v r:4 | gb5:12!v r:4 | f5:12!v r:4 | d5:6 f5:2 b4:4! r:4 | g5:12!v r:4 | ab5:8 f5:8 | g5:8 gb5:8 | f5:8 g5:4! r:4', sir: '@5 c5:4> eb5:4> c5:4 r:4 | c5:4> gb4:4> c5:4 r:4 | ab4:4> d5:4> ab4:4 r:4 | r:16 | c5:4> eb5:4> c5:4 r:4 | r:16 *3',
        met: 'r:16 | r:12 [gb4 c5 eb5]:1s r:1 [gb4 c5 eb5]:2! | r:16 | r:8 [f4 b4 d5]:1s r:1 [f4 b4 d5]:1s r:1 [f4 ab4 d5]:4! | r:16 | r:6 [f4 ab4 c5]:2! r:6 [f4 ab4 d5]:2! | r:6 [g4 bb4 eb5]:2! r:6 [gb4 c5 eb5]:2! | [f4 ab4 d5]:3! [f4 ab4 d5]:3! r:2 [f4 b4 d5]:2! [f4 b4 d5]:2! r:4',
        pn: '=..X...X...X...X.', bx: '=1.1.5.1.8.1.6.b.|1.1.5.1.8.1.7.b.|1.1.5.1.8.1.7.5.|1.1.3.1.5.1.7.b.|1.1.5.1.8.1.6.b.|1.1.5.b.1.1.5.b.|1.1.5.b.1.1.5.b.|1.1.5.b.1.1.1.b.',
        bat: [{ bumbo: 'X...x...X.x.x...', caixa: '....X..o....X..o', conducao: 'x.x.x.x.x.x.x.x.', caixeta: 'x..x..x...x.x...', ganza: 'xoxoxoxoxoxoxoxo', '+1': { prato: 'X...............' }, '+2,6': { bumbo: '......x.......x.', caixa: '..............ox' }, '+4': { agogo: 'x.x.....x.x.....', agogo2: '....x.x.....x.x.' }, 8: { bumbo: 'X..X..X.X.......', caixa: 'X..X..X.xxxxXXXX', prato: 'X...............', tom1: '........Xx......', tom2: '..........Xx....', tom3: '............XxXX' } }],
      },
      B: {
        ac: T.ac({ tom: 'C', modo: 'menor' }) + ' | Ab7M | Fm6 | Dm7(b5) | G7(b9)', din: 1.03,
        met: '@8 ' + T.mel({ tom: 'c5', modo: 'menor' }) + ' | r:4 c5:1! c5 eb5:2 g5:3 eb5:3 c5:2 | r:4 c5:1! c5 d5:2 f5:3 ab5:3 f5:2 | r:4 d5:1! d5 f5:2 ab5:3 c6:3 ab5:2 | b5:3! ab5:3! f5:2! d5:2! b4:2 r:4',
        tp: 'g4:3 c5:3 eb5:2 eb5:6 eb5:2 | g4:3 c#5:3 e5:2 e5:6 r:2 | f5:3 eb5:3 c5:2 d5:3 eb5:3 f5:2 | g5:3 f5:3 eb5:8 r:2 | [c5 eb5]:3! [c5 eb5]:1 r:12 | [ab4 c5]:3! [ab4 c5]:1 r:12 | [ab4 c5]:3! [ab4 c5]:1 r:12 | r:16',
        mar: '@6 r:8 c6:1 a5 g5 eb5 g5:2 r:2 | r:8 c#6:1 a5 g5 e5 g5:2 r:2 | r:16 | r:6 eb5:1 f5 f#5 g5 a5 c6 a5 g5 eb5 c5 | eb5:1 c5 ab4 c5 eb5 c5 g5 eb5 ab5 eb5 c5 eb5 g5 eb5 c5 ab4 | f5:1 c5 ab4 c5 f5 c5 ab5 f5 c6 ab5 f5 ab5 d6 ab5 f5 c5 | f5:1 d5 ab4 d5 f5 d5 ab5 f5 c6 ab5 f5 ab5 d6 c6 ab5 f5 | r:12 g5:1 ab5 b5 d6',
        cor: '[a4 c5 eb5]:16 | [a4 c#5 g5]:16 | [ab4 d5 f5]:8 [ab4 b4 f5]:8 | [g4 c5 eb5]:16 | [g4 eb5]:16z | [ab4 f5]:16z | [c5 f5]:16z | [b4 f5]:16z', pn: '=..X...X...X...X.',
        bx: '=1.1.3.3.5.5.6.5.|1.1.3.3.5.5.7.b.|1.1.5.b.1.1.5.b.|1.1.3.3.5.5.3.5.|1.1.3.3.5.5.3.b.|1.1.3.3.5.5.3.b.|1.1.3.3.5.5.7.b.|1.1.1.1.1.1.1.1.',
        bat: [{ bumbo: 'X..xX...X..xX...', caixa: '..X...X...X...X.', chimbal: 'x.x.x.x.x.x.x.x.', tamborim: 'x.x.xx.x.x.x.xx.', '+1': { prato: 'X...............' }, '5-7': { bumbo: 'X...x...X.x.x...', caixa: '....X..o....X..o', chimbal: 'xoxoxoxoxoxoxoxo', caixeta: 'x..x..x...x.x...' }, '+5': { prato: 'X...............' }, 8: { bumbo: 'X..X..X.X.X.....', caixa: 'X..X..X.X.X.xxXX', prato: 'X...............', agogo: '............x.x.', agogo2: '.............x.x' } }],
      },
      C: {
        n: 4, ac: 'Cm6 | % | Ab7(#11) | G7(b9)', din: [0.86, 1.02],
        mar: '@7 c5:1s r c5:1s eb5:1s r f#5:1s g5:2 r:8 | c5:1s r c5:1s eb5:1s r f#5:1s g5:2 r:4 c6:1! b5 bb5 a5 | c5:1s r c5:1s eb5:1s r f#5:1s gb5:2 r:8 | b4:1! d5 f5 ab5 b4! d5 f5 ab5 b4! d5 f5 ab5 b5! d6 f6 ab6',
        cl: 'r:8 c6:1! b5 bb5 a5 ab5 g5 f#5 g5 | r:16 | r:8 c6:1! b5 bb5 ab5 gb5 f5 eb5 c5 | r:16', sir: 'r:16 | r:16 | gb4:4> c5:4> gb4:4> c5:4 | b4:4> f5:4> b4:4> ab5:4', cor: 'r:16 | r:16 | [gb4 c5]:16z | [f4 b4]:16z',
        met: 'r:16 | r:16 | r:16 | r:8 [g4 b4 f5]:2! r:2 [g4 b4 f5]:2! [ab4 b4 f5]:2!', bx: 'c2:1! r c2:1s eb2:1 r f#2:1s g2:2 r:8 | c2:1! r c2:1s eb2:1 r f#2:1s g2:2 r:4 a2:1s g2:1s eb2:1s c2:1s | ab1:1! r ab1:1s c2:1 r eb2:1s gb2:2 r:4 gb2:1s eb2:1s c2:1s ab1:1s | g1:2 g1 g1 g1 g1:2! g1:2! g1:2! g1:1 b1:1',
        bat: [{ bumbo: 'X.xx..X.........', agogo: '........x.x.....', agogo2: '...........x..x.', caixeta: '........xxx.x.x.', chimbal: 'x.x.x.x.x.x.x.x.', '+1': { prato: 'X...............' }, 2: { bumbo: 'X.xx..X.........', caixeta: '........x.x.....', agogo: '........x..x....', agogo2: '.........x......', caixa: '............x.xX', chimbal: 'x.x.x.x.x.x.x.x.' }, 3: { bumbo: 'X.xx..X.X.x.X.x.', caixa: '........o.o.x.x.', chimbal: 'xoxoxoxoxoxoxoxo' }, 4: ['rufo', { bumbo: 'X...X...X.X.X.X.', pratoinv: '........x.......' }] }],
      },
    },
    ordem: 'I [ A A2 B C ]',
  };

  /* ---------------------------------------------------------
     VITÓRIA: o tema inteiro na metade do tempo, em lá maior, e a cadência de herói (fá, sol, LÁ). Uma vez só.
     --------------------------------------------------------- */
  M.vitoria = {
    bpm: 138, ginga: 0.3, vol: 0.82, eco: { passos: 3, volta: 0.3, filtro: 3400, vol: 0.45 },
    trilhas: {
      met: { i: 'metais', vol: 1.05, pan: -0.06, eco: 0.3, mel: true },
      tp: { i: 'trompete', vol: 0.7, pan: 0.2, eco: 0.35, mel: true },
      m2: { i: 'metais', vol: 0.5, pan: 0.32, eco: 0.25 },
      cor: { i: 'cordas', vol: 0.4, pan: -0.2, eco: 0.3, a: 0.03 },
      sn: { i: 'sinos', vol: 0.4, pan: 0.4, eco: 0.4 },
      cav: { i: 'cavaco', vol: 0.3, pan: -0.42, eco: 0.1, centro: 'c#5', vozes: 3, rasg: 9 },
      bx: { i: 'slap', vol: 0.9, eco: 0 },
      ti: { i: 'timpano', vol: 0.7, eco: 0.15 },
      bat: { i: 'bateria', vol: 0.8 },
    },
    secoes: {
      A: {
        ac: 'A6 F#7 | Bm7:4 E7:4 A6:8 | F6:3 G6:3 A69:10',
        met: '@8 ' + T.mel({ tom: 'a4', tempo: 0.5 }) + ' | a5:3! b5:3! c#6:6!v r:4', tp: '@7 ' + T.mel({ tom: 'a4', tempo: 0.5 }) + ' | c6:3! d6:3! e6:6!v r:4',
        m2: 'a4:1.5 c#5:1.5 e5:1 c#5:3 c#5:1 a#4:1.5 c#5:1.5 e5:1 c#5:3 r:1 | f#5:1.5 e5:1.5 d5:1 d5:1.5 e5:1.5 g#5:1 a5:1.5 g#5:1.5 e5:4 r:1 | [f4 c5]:3! [g4 d5]:3! [a4 e5]:6! r:4',
        cor: '[c#5 e5]:8 [c#5 f#5]:8 | [d5 f#5]:4 [d5 g#5]:4 e5:1 f#5 g#5 a5 b5 c#6 d6 e6 | [f5 a5 c6]:3! [g5 b5 d6]:3! [a5 c#6 e6]:8! r:2', sn: 'r:16 | r:8 a5:1 c#6 e6 a6 r:4 | f6:3 g6:3 a6:2 c#7:2 e7:6',
        cav: '=X.x.Xx.X.x.X.xX.|X.x.Xx.X.x.X.xX.|X..X..X.........', bx: '=1..1.5.51..1.5.b|1..11..11..5.8.5|1..1..1..1..1...', ti: 'a2:3! r:13 | r:12 e2:2 e2:2 | f2:3! g2:3! a2:1 a2 a2 a2 a2:2! r:4',
        bat: [{ 1: ['batucada', { prato: 'X...............', bumbo: 'X..x..X.X..x..X.' }], 2: ['batucada', { caixa: '........x.x.xxXX', tom1: '............Xx..', tom3: '..............Xx' }], 3: { bumbo: 'X..X..X.....X...', prato: 'X.....X.........', caixa: 'X..X..X..xxxX...', surdo: 'X..X..X.....X...', repique: '.........xxxX...', agogo: '......X.........' } }],
      },
    },
    ordem: 'A',
  };

  /* ---------------------------------------------------------
     RESULTADO: happy hour de boteco. Marimba preguiçosa em ré maior sobre ijexá, violão e baixo; no meio a flauta passa com o tema em bossa.
     --------------------------------------------------------- */
  M.resultado = {
    bpm: 96, ginga: 0.45, vol: 1.02, eco: { passos: 3, volta: 0.32, filtro: 3000, vol: 0.48 },
    trilhas: {
      mar: { i: 'marimba', vol: 1.62, pan: -0.06, eco: 0.35, mel: true },
      fl: { i: 'flauta', vol: 0.95, pan: 0.06, eco: 0.45, mel: true },
      f2: { i: 'flauta', vol: 0.36, pan: 0.4, eco: 0.45 },
      vb: { i: 'vibrafone', vol: 0.36, pan: 0.34, eco: 0.35, centro: 'a4', vozes: 3 },
      v2: { i: 'vibrafone', vol: 0.55, pan: 0.42, eco: 0.4 },
      vio: { i: 'violao', vol: 0.4, pan: -0.38, eco: 0.12, centro: 'f#4', rasg: 11 },
      cor: { i: 'cordas', vol: 0.17, eco: 0.3, centro: 'a4', vozes: 3 },
      bx: { i: 'baixo', vol: 0.95, eco: 0.03 },
      bat: { i: 'bateria', vol: 0.72, pecas: { agogo: { vol: 0.75 }, agogo2: { vol: 0.75 }, tom3: { vol: 0.7 }, surdo: { vol: 0.85 } } },
    },
    secoes: {
      I: {
        ac: 'D7M9 | Em7 A7', vio: '=x..x..x...x..x..|x..x..x.x..x..x.', bx: '=1-----5-1---5-b.|1-----5-1---5-b.', v2: 'r:8 a5:1 c#6 e6 f#6 e6:4 | r:8 g5:1 b5 c#6 e6 a6:4', mar: 'r:16 | r:12 a4:1 c#5 d5 e5',
        bat: { 1: { ganza: 'x.oxx.oxx.oxx.ox', agogo: '..x.x....x.x.x..', agogo2: 'x.....xx........' }, 2: ['ijexa', { cuicag: '............x...', cuica: '..........x...x.' }] },
      },
      A: {
        ac: 'D7M9 | Bm7 | Em7 | A9 | F#m7 | B7(b9) | Em7 A7 | D69:12 A7:4', din: 1.02,
        mar: 'r:2 f#5:2 a5:3 c#6:1 b5:4 a5:2 f#5:2 | r:2 d5:2 f#5:3 a5:1 f#5:4 e5:2 d5:2 | r:2 g5:2 b5:3 d6:1 c#6:2 b5:2 a5:2 g5:2 | f#5:6 e5:2 c#5:4 r:4 | r:2 a5:2 c#6:3 e6:1 c#6:4 b5:2 a5:2 | r:2 d#5:2 f#5:3 a5:1 c6:4 b5:2 a5:2 | g5:3 b5:3 d6:2 c#6:3 b5:3 g5:2 | f#5:3 e5:1 d5:4 r:2 a4:1 b4 c#5:2 e5:2',
        v2: 'r:16 | r:16 | r:16 | r:10 e5:1 f#5 a5 c#6 e6:2 | r:16 | r:16 | r:16 | r:16', vio: '=x..x..x...x..x..', vb: '=......x.......x.|%|%|x...............|......x.......x.|%|x-----..x-----..|x---------------', bx: '=1-----5-1---5-b.|1-----5-1---3-b.|1-----5-1---5-b.|1-----5-1---3-5-|1-----5-1---5-b.|1-----5-1---3-b.|1-----b.1---5-b.|1-----5-1---5-6.',
        bat: ['ijexa', { '+1': { triangulo: 'x...............' }, '+4': { triangulo: '........x.......', pandeiro: '..........x..x.x' }, '+5': { triangulo: 'x...............' }, '+6': { tom3: '............x.x.' }, 8: ['ijexa', { cuica: '........x...x...', cuicag: '..........x...x.' }] }],
      },
      B: {
        ac: T.ac({ tom: 'D' }) + ' | G7M | Gm6 | F#m7 B7(b9) | Em7 A7', din: 1,
        fl: T.mel({ tom: 'd5' }) + ' | b5:3 d6:3 f#6:2 d6:6v b5:2 | bb5:3 d6:3 g6:2 e6:6v d6:2 | c#6:3 a5:3 f#5:2 d#5:3 a5:3 c6:2 | b5:3 g5:3 e5:2 c#6:4 a5:2 r:2',
        mar: '@3 r:8 b4:1 d5 f#5 a5 f#5:2 r:2 | r:8 b4:1 d#5 f#5 a5 f#5:2 r:2 | r:16 | r:6 f#5:1 a5 b5 d6 b5 a5 f#5:4 | g4:1 b4 d5 f#5 r:12 | g4:1 bb4 d5 e5 r:12 | r:16 | r:8 e5:1 g5 a5 c#6 e6 c#6 a5 g5',
        cor: '=x---------------|%|x-------x-------|x---------------|%|%|x-------x-------|x-------x-------', vio: '=x..x..x...x..x..', bx: '=1-----5-1---5-b.|1-----5-1---3-b.|1-----b.1---5-b.|1-----5-1---3-b.|1-----5-1---5-7.|1-----5-1---5-b.|1-----b.1---5-b.|1-----b.1---5-b.',
        bat: ['bossa', { conducao: 'x.x.x.x.x.x.x.x.', surdo: '........x.......', '+1': { prato: 'o...............' }, 8: ['bossa', { caixa: '............o.xx', cuica: '........x...x...', cuicag: '..........x...x.' }] }],
      },
      A2: {
        ac: 'D69 | Bm7 | Em7 | A9 | F#m7 | B7(b9) | Em7 A7 | D69:8 Em7:4 A7:4', din: 1.02,
        mar: 'f#5:2 a5:1 c#6:3 d6:2 b5:3 a5:1 f#5:4 | d5:2 f#5:1 a5:3 b5:2 f#5:3 e5:1 d5:4 | g5:2 b5:1 d6:3 e6:2 c#6:3 b5:1 g5:4 | f#5:2 e5:1 c#5:3 e5:2 g5:3 f#5:1 e5:4 | a5:2 c#6:1 e6:3 f#6:2 e6:3 c#6:1 a5:4 | d#6:2 c6:1 a5:3 f#5:2 a5:3 c6:1 d#6:4 | e6:3 d6:3 b5:2 c#6:3 b5:3 g5:2 | f#5:3 e5:1 d5:6 r:6',
        f2: 'r:3 f#6:9v r:4 | r:3 d6:9v r:4 | r:3 g6:9v r:4 | r:3 c#6:5 e6:4v r:4 | r:3 a6:9v r:4 | r:3 f#6:5 d#6:4v r:4 | g6:8 e6:8 | d6:3 a5:1 f#5:4 r:2 a5:1 b5 c#6:2 e6:2', vio: '=x..x..x...x..x..', vb: '=......x.......x.|%|%|%|%|%|x-----..x-----..|x-------x---x---', cor: '=x---------------|%|%|%|%|%|x-------x-------|x-------x---x---',
        bx: '=1--1..5-8-1.5.b.|1--1..5-8-1.3.b.|1--1..5-8-1.5.b.|1--1..5-8-1.3.5.|1--1..5-8-1.5.b.|1--1..5-8-1.3.b.|1--1.5b.1--1.5b.|1--1..5-1--.1--b', bat: ['ijexa', { bumbo: 'x..ox..ox..ox..o', aro: '....x.......x...', '+1': { triangulo: 'x...............', prato: 'o...............' }, '+3,7': { pandeiro: '..x..x.x..x..x.x' }, '+4': { pandeiro: '..x..x.x..x..x.x', triangulo: '........x.......' }, '+5': { triangulo: 'x...............' }, 8: ['ijexa', { cuica: '........x...x...', cuicag: '..........x...x.', tom3: '............x.xx' }] }],
      },
    },
    ordem: 'I [ A B A2 ]',
  };

  /* ---------------------------------------------------------
     JUSTA CAUSA: o tema em ré menor, no clarinete, começa digno... e murcha. A surdina ri baixinho e o carimbo encerra.
     Depois fica a sala de espera do RH: relógio, piano e o tema devagarinho, bem baixo, enquanto o jogador decide se tenta de novo.
     --------------------------------------------------------- */
  M.gameover = {
    bpm: 100, suingue: 0.1, vol: 1.1, eco: { passos: 3, volta: 0.34, filtro: 2600, vol: 0.5 },
    trilhas: {
      cl: { i: 'clarinete', vol: 1.05, pan: -0.08, eco: 0.45, mel: true },
      sd: { i: 'surdina', vol: 1.05, pan: 0.1, eco: 0.4, mel: true },
      pn: { i: 'piano', vol: 0.5, pan: 0.2, eco: 0.3 },
      cor: { i: 'cordas', vol: 0.42, eco: 0.35 },
      pz: { i: 'pizz', vol: 0.8, pan: 0.25, eco: 0.35 },
      tb: { i: 'tuba', vol: 0.8, eco: 0.1 },
      bat: { i: 'bateria', vol: 0.7 },
    },
    secoes: {
      A: {
        ac: 'Dm6 | Dm6:4 C#dim:4 Cm6:4 G7:4 | G7:4 A7:4 Dm6:8',
        cl: 'f5:3 a5:3 d6:2 b5:6v a5:2q | r:16 | r:16', sd: 'r:16 | d5:3!q r:1 c#5:3!q r:1 c5:3!q r:1 b4:4~ | b4:4!q r:2 a4:1s c#5:1s r:8',
        pn: '[f4 a4 d5]:8 [f4 b4 d5]:8 | [f3 a3 d4]:4 [e3 bb3 c#4]:4 [eb3 a3 c4]:4 [d3 f3 b3]:4 | r:4 [c#3 g3 a3]:2 r:2 r:8', cor: '@5 [d4 a4]:8 [d4 b4]:8 | @4 [d4 f4 a4]:4 [c#4 e4 a#4]:4 [c4 eb4 a4]:4 [b3 f4 g4]:4 | [b3 f4]:4 [c#4 g4]:2 r:10',
        pz: 'r:16 | r:16 | r:8 d4:2s a3:2s d3:4!', tb: 'd2:8 g1:8 | d2:4 c#2:4 c2:4 g1:4 | g1:4 a1:3 r:1 r:4 d2:1s r:1 d1:2!',
        bat: [{ 1: { tique: 'x...x...x...x...', taque: '..x...x...x...x.' }, 2: { bumbo: 'x...x...x...x...', tique: 'x...x...........', aro: '..o...o...o...o.' }, 3: { bumbo: 'x...........X...', caixeta: '........x.x.....', carimbo: '............X...', prato: '............o...' } }],
      },
      E: {
        ac: T.ac({ tom: 'D', modo: 'menor', tempo: 2, ate: 3 }) + ' | Bb7M | A7sus4:8 A7:8', din: 0.74,
        cl: 'r:16 | r:16 | ' + 'r:16 | r:16 | ' + 'e5:6 d5:6 bb4:4 | c#5:6 e5:6 g5:4 | f5:6v e5:2 d5:8 | d5:8 c#5:4 r:4', sd: T.mel({ tom: 'd4', modo: 'menor', tempo: 2, ate: 2 }) + ' | r:16 *4',
        pn: 'r:4 [a3 d4 f4]:4 r:4 [b3 d4 f4]:4 | % | r:4 [a3 d#4 f#4]:4 r:4 [a3 d#4 f#4]:4 | % | r:4 [g3 bb3 e4]:4 r:4 [g3 bb3 d4]:4 | r:4 [g3 bb3 c#4]:4 r:4 [g3 bb3 e4]:4 | r:4 [a3 d4 f4]:4 r:4 [a3 d4 f4]:4 | r:4 [g3 a3 d4]:4 [g3 a3 c#4]:4 r:4',
        pz: 'd3:2s r:14 | a2:2s r:14 | b2:2s r:14 | f#3:2s r:14 | e3:2s r:14 | a2:2s r:14 | bb2:2s r:14 | a2:2s r:6 a2:2s r:2 c#3:2s e3:2s', cor: '@4 r:16 *4 | [g4 bb4]:16 | [g4 bb4]:16 | [f4 a4]:16 | [g4 a4]:12 r:4',
        bat: { tique: 'x.......x.......', taque: '....x.......x...', 8: { tique: 'x.......x.......', taque: '....x.......x...', caixeta: '............x.x.' } },
      },
    },
    ordem: 'A [ E ]',
  };
})(typeof window !== 'undefined' ? window : globalThis);
