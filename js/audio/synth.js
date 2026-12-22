'use strict';
/* =========================================================
   SOM: instrumentos amostrados (sintetizados aqui mesmo, 32 kHz, como no SNES), notação das músicas e tocador.
   Este arquivo cria KA.SOM = { sfx, lacos, musicas } e troca as funções mudas de KA.audio (js/core/audio.js).

   =========================================================
   COMO ESCREVER UMA MÚSICA (guia completo; o exemplo no fim roda de verdade)
   =========================================================
   Unidade de tempo: 1 PASSO = 1 semicolcheia. Compasso 4/4 = 16 passos, 3/4 = 12, 2/4 = 8, 6/8 = 12.

   KA.SOM.musicas.nome = {
     bpm: 126,              semínimas (4 passos) por minuto
     compasso: 16,          passos por compasso (padrão 16)
     vol: 1,                volume geral da música
     ginga: 0.6,            samba: adianta de leve o 3º e o 4º passo de cada tempo (0 a 1)
     suingue: 0.33,         jazz/xote: atrasa os passos ímpares (0.33 = tercina)
     tom: 0,                transpõe tudo (semitons)
     humano: 1,             imprecisão natural de tempo e força (0 = máquina)
     interrompe: true,      só para alarmes: quando a música anterior voltar, ela continua de onde parou
     eco: { passos: 3, volta: 0.3, filtro: 3200, vol: 0.42 },   eco estéreo; em vez de passos pode ser ms: 90 (sala curta)
     trilhas: { ... },  secoes: { ... },  ordem: 'I [ A A B A C ]'    [ ] = trecho que repete para sempre; sem [ ] toca uma vez e acaba
   };

   TRILHAS  nome: { i: instrumento, vol: 0..1.2, pan: -1..1, eco: 0..1 (quanto manda para o eco), ...opções }
     mel: true    marca a melodia (o medidor confere se ela aparece)     oit: 1  toca uma oitava acima (-1 abaixo)
     vib: 20      vibrato em cents nas notas longas (0 desliga)          corte: 0.9  parte da nota que soa
     a d s r      troca ataque, decaimento, sustentação e soltura (s)    dobra: 10  dobra a voz, aberta em estéreo (cents)
     livre: true  o conferidor de harmonia ignora esta trilha            porta: 0.08  duração da ligadura entre notas (s)
     para padrões "=": centro: 'c5' (região dos acordes), vozes: 4, aberta: true, rasg: 9 (ms entre as cordas), base: 'g3' (grau 1)
     pecas: { surdo: { vol: 0.8, pan: 0, eco: 0, tom: -2 } }   (só na bateria) ajusta uma peça

   SEÇÕES  A: { n: 8 (compassos; sai dos acordes se faltar), ac: 'acordes', tom: 2, din: 0.8 ou [0.5, 1] (crescendo), de: 'B', trilha: ..., trilha: ... }
     de: 'B' copia a seção B e troca só o que você escrever (null cala uma trilha). Texto mais curto que a seção se repete até encher.
     Uma trilha pode receber uma lista de textos: vozes simultâneas.

   1) NOTAS      'e5:3 g5 a5:2! | [c5 e5 g5]:4 r:4 c5:8v'
     c d e f g a b + # ou b + oitava (c4 = dó central; bb4 = si bemol). Sem oitava ou sem duração vale a da nota anterior.
     :n duração em passos; aceita 1.5 e fração (:4/3 = tercina de colcheia).  r = pausa.  [ ] = notas juntas.
     Depois da nota:  ! forte   ? fraca   s seca (staccato)   v vibrato   q cai no fim (metais)   z rulo/trêmulo
                      ~ liga na próxima (mesma nota = soma; outra nota = legato)   > desliza até a próxima
     Antes da nota:   < entra escorregando de um tom abaixo.
     @5 força daqui em diante (1 a 9, padrão 7).  @3..9:32 cresce de 3 a 9 em 32 passos.
     |  fecha o compasso e CONFERE a soma (erro diz música, seção, trilha e compasso).   %  repete o compasso anterior.
     *4 logo depois de um compasso = ele toca 4 vezes no total ('r:16 *4').

   2) ACORDES    ac: 'C6 | Am7 | Dm7 G7 | C6:12 G7:4'     dividem o compasso por igual, ou dê os passos com :n.  % e *n valem aqui também.
     Tipos: C Cm C7 Cm7 C7M (ou Cmaj7) Cm7M C6 Cm6 C69 C9 Cm9 C7M9 Cadd9 Csus4 Csus2 C7sus4 Cdim Cm7(b5) C+ C7(#5) C7b5 C7(b9) C7(#9) C7(#11) C13 Cm11 C5 C/E
            (sétima maior é C7M; "C7+" aqui quer dizer quinta aumentada)

   3) PADRÃO SOBRE OS ACORDES: o texto começa com "=" e cada sinal vale um passo; as notas saem do acorde do momento.
     x X o     acorde inteiro normal, forte, fraco (as vozes andam o mínimo entre um acorde e outro)
     1 3 5 7 8 9 (e 2 4 6)   uma nota do acorde: baixos e arpejos.   ' sobe e , desce uma oitava (5,)   ! forte  ? fraca
     b c       aproximação: meio tom aBaixo / aCima do baixo do próximo acorde       m  nota morta (slap, guitarra)
     -         prolonga      .  pausa      | % *n  como nas notas
     bx: '=1--15--51--15--b'      cav: '=X.x.Xx.X.x.X.xX.'      cor: '=x---------------'      harpa: '=1358 5318 1358 5318'

   4) BATERIA    trilha com i: 'bateria'; na seção: nome de uma levada, objeto { peça: 'padrão' } ou lista que soma os dois.
     x normal   X forte   o fraco   1..9 força   r dois toques rápidos   t três   . pausa     (sem |, um padrão curto repete até encher; com |, cada pedaço tem o compasso inteiro; % e *n valem)
     bat: ['samba', { cuica: '..x...x...x.x...', tamborim: null, 8: 'virada', '+1': { prato: 'X...............' } }]
       chave numérica TROCA aquele compasso da seção (8, '7-8', '4,8'); com + SOMA nele.
     Levadas: samba batucada enredo partido bossa baiao xote frevo ijexa maracatu sambareggae marcha rock rockrapido disco funk
              tamborzao lenta espreita relogio maquina coracao     (quase todas de 1 compasso de 16)
     Viradas de 1 compasso: chamada (repique) virada virada2 paradinha rufo fim
     Peças: bumbo bumbo2 (grave, eletrônico) caixa aro palmas chimbal aberto prato pratoinv (sobe; comece 8 passos antes) conducao tom1 tom2 tom3
            surdo surdo2 surdom (abafado) repique tarol (caixa de samba) tamborim cuica cuicag (grave) agogo agogo2 (grave) pandeiro (tapa)
            pandeirog (polegar) platinela ganza caixeta triangulo triangulof (fechado) zabumba bacalhau estalo (dedos)
            tique taque (relógio) tecla plim (máquina de escrever) carimbo: o som do escritório

   5) INSTRUMENTOS (faixa que soa melhor)
     baixos:  slap e1-g3 · baixo e1-g3 (redondo) · baixosint e1-g3 · tuba f1-c4
     teclas:  eletrico c2-c7 · piano a1-c7 · pianola c2-c7 (desafinado) · orgao c2-c7 · sanfona f2-f6
     conjuntos (estéreo, notas longas): cordas g1-c7 · coro e "coruu" g2-c6 (á / u) · tapete c2-c6 · cristal c3-c7      curtas: pizz c2-c7
     sopros:  metais a2-e6 (naipe) · trompete g3-e6 · surdina g3-e6 (cômico) · trompa e2-g5 · flauta c4-c7 · assobio g4-c7 · clarinete d3-f6 · fagote a#1-a4
     dedilhados: violao e2-c6 · cavaco g3-a6 · limpa e2-e6 (guitarra) · harpa c2-c7 · guitarra e2-f6 (distorcida, uma nota por vez) · power a1-e4 (já é o acorde: tônica+quinta)
     lâminas: marimba f2-c7 · vibrafone f3-a6 · sinos b4-a7      outros: golpe g2-g5 (orquestra) · timpano b1-c4 · teremim e3-f6 (desliza) · solo f2-c7 · quadrada f2-c7

   6) TEMA DO KINHU (js/audio/songs.js): cite-o em todas as músicas principais.
     const T = KA.SOM.tema;   mel: T.mel({ tom: 'g4' }), ac: T.ac({ tom: 'G' })      modo: 'maior' 'menor' 'samba' 'baiao' 'valsa'
     tempo: 2 dobra os valores (8 compassos), 0.5 reduz à metade (2 compassos) · de: 1, ate: 2 só um pedaço · soma: 3 transpõe
     Sua própria melodia em graus: KA.SOM.graus("5,:2 1 3:4 | 1':8 r", { tom: 'd5', modo: 'dorico', tempo: 1 })   modos: maior menor harmonica dorico mixolidio lidio frigio
     Acordes em graus: KA.SOM.cifra('I6 | VI7 | IIm7 V7 | I6', { tom: 'D' })      Vilão: KA.SOM.catraca.mel({ tom: 'c4' }) (três notas que giram)

   7) CONFERIR SEM OUVIR
     node tools/wav.js --notas nome      compassos, notas longas fora do acorde e choques de meio tom (passagem curta pode ficar)
                                         as notas aparecem como você escreveu (sem o tom). O TEMA sempre acusa uma: o grau 1 sobre o V7 no compasso 3; é de propósito
     node tools/wav.js --mix nome        volume de cada trilha e de cada seção; a melodia deve sobrar em 80% do tempo ou mais e ficar de 4 a 0 dB abaixo do resto em CADA seção
     node tools/wav.js --medir nome      pico <= 0,95; volume geral perto de -17 lufs (calma -20, chefe -15)
     node tools/wav.js nome --rolo x.png --espectro y.png saida.wav
     Volumes que funcionam: melodia 0.95 a 1.15 · baixo 0.85 · bateria 0.8 · contracanto 0.3 a 0.5 · acordes de 4 vozes em "=" 0.2 a 0.3 · efeitos de cor 0.3 a 0.5.
     Contracanto mais agudo que a melodia rouba a atenção: deixe-o baixo ou escreva por baixo dela. Trecho com solo tímido: comece o texto com @9.
     Carga: um ajudante (seção 6) compila e gera tudo em segundo plano desde a abertura da página; sem ele, as amostras nascem na primeira vez (até 3 ms por quadro). Cena pesada pode adiantar somando KA.snd.tarefas('nome') às tarefas do preload().
     Limite de 64 notas soando juntas. Escreva a melodia com respiro (pausas) e com uma ideia de ritmo que volta.

   EXEMPLO COMPLETO
   KA.SOM.musicas.exemplo = {
     bpm: 112, ginga: 0.5, eco: { passos: 3, volta: 0.3, filtro: 3000, vol: 0.4 },
     trilhas: {
       mel: { i: 'flauta', vol: 0.9, eco: 0.35, mel: true },
       ct: { i: 'metais', vol: 0.45, pan: 0.3, eco: 0.3 },
       vio: { i: 'violao', vol: 0.3, pan: -0.35, centro: 'g4', rasg: 12 },
       cor: { i: 'cordas', vol: 0.2, eco: 0.2 },
       bx: { i: 'baixo', vol: 0.85, eco: 0 },
       bat: { i: 'bateria', vol: 0.75, pecas: { surdo: { tom: -1 } } },
     },
     secoes: {
       I: { n: 2, ac: 'G7sus4 | G7', vio: '=x..xx.x..x.xx.x.', bat: { 1: 'chamada', 2: ['samba', { pratoinv: '........x.......' }] } },
       A: {
         ac: 'C6 | A7 | Dm7 G7 | C6', mel: KA.SOM.tema.mel({ tom: 'c5' }), vio: '=x..xx.x..x.xx.x.', bx: '=1--15--51--15--b',
         cor: '=x---------------|%|x-------x-------|%', bat: ['samba', { '+1': { prato: 'X...............' } }],
       },
       B: {
         ac: 'F7M | Fm6 | Em7 A7 | Dm7 G7', mel: '<a5:3 c6:3 e5:2 a5:6v r:2 | ab5:3 c6 d6:2 ab5:8> | g5:4/3 a5 b5 g5:4 c#6:6s e5:2 | @5..9:16 d5:2 e5 f5 a5 b5 a5 g5:4q',
         ct: 'r:16 | r:8 c5:2! c5:1 c5 f4:4 | r:16 | [f4 a4 d5]:4z [f4 b4 d5]:8 r:4', vio: '=..x...x...xx..x.', bx: '=1-----5,-1---5-b.', bat: ['bossa', { 4: 'virada2' }],
       },
       A2: { de: 'A', tom: 2, cor: '=X---------------', din: [0.8, 1] },
     },
     ordem: 'I [ A B A A2 ]',
   };
   FIM DO EXEMPLO

   EFEITOS (sfx.js): KA.SOM.sfx.nome = { vol, gera(SR) → Float32Array ou [E, D], max: cópias juntas (4), varia: 0.04 (afinação ao acaso) }
   SONS CONTÍNUOS:   KA.SOM.lacos.nome = { vol, gera(SR) } (o vetor precisa emendar sem clique)
   ========================================================= */
(function fabrica(root) {
  const KA = root.KA = root.KA || {}, SOM = KA.SOM = KA.SOM || {}; for (const k of ['sfx', 'lacos', 'musicas']) SOM[k] = SOM[k] || {};
  const SR = 32000, PI = Math.PI, TAU = PI * 2;                       // 32 kHz: a taxa do chip de som do SNES
  const agora = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const Hz = n => 440 * Math.pow(2, (n - 69) / 12), Mi = f => 69 + 12 * Math.log2(f / 440), lim = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* =========================================================
     1. CAIXA DE FERRAMENTAS (tudo em Float32Array, 32 kHz)
     ========================================================= */
  const novo = s => new Float32Array(Math.max(8, Math.round(s * SR)));
  const rnd = s => { s = (s * 7919 + 13) | 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return s / 2147483648; }; };   // ruído -1..1 com semente
  // filtro de 2 polos: lp, hp, bp, pk (sino), ls, hs (prateleiras)
  function bq(d, tipo, f, q = 0.707, g = 0) {
    const w = TAU * Math.min(f, SR * 0.49) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = Math.pow(10, g / 40); let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    if (tipo === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (tipo === 'hp') { b1 = -(1 + c); b0 = b2 = (1 + c) / 2; } else if (tipo === 'bp') { b0 = al; b1 = 0; b2 = -al; }
    else if (tipo === 'pk') { b0 = 1 + al * A; b1 = a1; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
    else { const h = tipo === 'ls' ? 1 : -1, r = 2 * Math.sqrt(A) * al, p = A + 1, m = A - 1; b0 = A * (p - h * m * c + r); b1 = h * 2 * A * (m - h * p * c); b2 = A * (p - h * m * c - r); a0 = p + h * m * c + r; a1 = -h * 2 * (m + h * p * c); a2 = p + h * m * c - r; }
    b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y; } return d;
  }
  const eq = (d, L) => { for (const [t, f, q, g] of L) bq(d, t, f, q, g); return d; };
  // passa-baixa que se move no tempo: fc(t) em Hz; 2 ou 4 polos
  function varre(d, fc, q = 0.7, pol = 2, ate = 1e9) {
    for (let v = 0; v < pol / 2; v++) { let a = 0, b = 0, a1 = 0, a2 = 0, a3 = 0; const k = 1 / q; for (let n = 0; n < d.length; n++) { if (!(n & 15) && n < ate) { const g = Math.tan(PI * lim(fc(n / SR), 20, SR * 0.45) / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; } const v3 = d[n] - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; d[n] = v2; } } return d;
  }
  // soma senoides que morrem: [frequência, amplitude, t60 em s, início em s, fase]
  function modos(d, L) { for (const [f, a, t, i0 = 0, fa = 0] of L) { if (!(f > 0) || f > SR * 0.47) continue; const w = TAU * f / SR, r = Math.pow(10, -3 / (t * SR)), c = 2 * r * Math.cos(w), r2 = r * r, n0 = Math.round(i0 * SR), n1 = Math.min(d.length, n0 + Math.round(t * 1.25 * SR)); let y1 = a * Math.sin(fa), y2 = a * Math.sin(fa - w) / r; for (let n = n0; n < n1; n++) { d[n] += y1; const y = c * y1 - r2 * y2; y2 = y1; y1 = y; } } return d; }
  // soma ruído que morre (t = t60; at = ataque)
  function chia(d, a, t, s = 1, i0 = 0, at = 0) { const r = rnd(s), k = Math.pow(10, -3 / (t * SR)), n0 = Math.round(i0 * SR), A = Math.round(at * SR), n1 = Math.min(d.length, n0 + A + Math.round(t * 1.3 * SR)); let e = a; for (let n = n0; n < n1; n++) { const q = n - n0; if (q < A) d[n] += r() * a * q / A; else { d[n] += r() * e; e *= k; } } return d; }
  // pele de tambor: senoide que cai de f0 para f1
  function tombo(d, f0, f1, tau, a, t60) { let p = 0, e = a, df = f0 - f1; const k = Math.pow(10, -3 / (t60 * SR)), kk = Math.exp(-1 / (tau * SR)); for (let n = 0; n < d.length; n++) { d[n] += Math.sin(TAU * p) * e; p += (f1 + df) / SR; df *= kk; e *= k; } return d; }
  const satura = (d, k, v = 0) => { const z = Math.tanh(v); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k + v) - z; return d; };
  const mais = (d, q, k = 1, i0 = 0) => { const o = Math.round(i0 * SR), n = Math.min(q.length, d.length - o); for (let i = 0; i < n; i++) d[i + o] += q[i] * k; return d; };
  const some = (d, s) => { const n = Math.min(d.length, Math.round(s * SR)), o = d.length - n; for (let i = 0; i < n; i++) d[o + i] *= 0.5 + 0.5 * Math.cos(PI * (i + 1) / n); return d; };     // apaga o fim
  const entra = (d, s) => { const n = Math.round(s * SR); for (let i = 0; i < n; i++) d[i] *= i / n; return d; };
  const picoDe = d => { let m = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > m) m = v; } return m; };
  // um ciclo de onda com harmônicos h(k, hz), sem passar da metade da taxa
  function tabela(h, f, n = 48) { const T = new Float32Array(2049), K = Math.max(1, Math.min(n, Math.floor(SR * 0.45 / f))); for (let k = 1; k <= K; k++) { const a = h(k, k * f) * (K > 6 ? 1 - 0.75 * Math.pow(k / (K + 1), 4) : 1); if (Math.abs(a) < 1e-4) continue; const w = TAU * k / 2048, c = 2 * Math.cos(w); let y1 = 0, y2 = -a * Math.sin(w); for (let i = 0; i < 2048; i++) { T[i] += y1; const y = c * y1 - y2; y2 = y1; y1 = y; } } T[2048] = T[0]; return T; }
  // distorção de amplificador sem dobra de frequência (média da curva entre duas amostras)
  const lnc = x => { const a = Math.abs(x); return a + Math.log1p(Math.exp(-2 * a)); };
  function distorce(d, g, v) { let x0 = d[0] * g + v, F0 = lnc(x0); const z = Math.tanh(v); for (let i = 0; i < d.length; i++) { const x = d[i] * g + v, F = lnc(x), dx = x - x0; d[i] = (Math.abs(dx) < 1e-3 ? Math.tanh((x + x0) / 2) : (F - F0) / dx) - z; x0 = x; F0 = F; } return d; }
  const res = (f, F, B) => 1 / (1 + (f - F) * (f - F) / (B * B));       // ressonância (formante)

  /* Som sustentado com laço perfeito: um número inteiro de ciclos cabe no laço, e tudo que varia
     dentro dele (músicos, batimentos, sopro) também dá voltas inteiras. o = {
       h(k, hz) harmônicos · v: músicos [{ r: razão, c: desafinação em cents, a: volume, t: atraso, w: balanço em cents }]
       laco, pre (s) · at: ataque de cada músico · esc: [cents, tau] escorregão no ataque
       fc(t), q, pol: filtro · ar: { f, q, a, c } sopro e chiado do ataque · env(t) · meio(d) · eq } */
  function sust(f, o) {
    let K = Math.max(2, Math.round(f * (o.laco || 0.5))); if (K & 1) K++; const N = Math.round(K * SR / f), fr = K * SR / N, pre = Math.round((o.pre || 0.16) * SR), L = pre + N, d = new Float32Array(L), V = o.v || [{}], Ts = [], at = (o.at || 0.008) * SR;
    V.forEach((v, j) => {
      const h = v.h || o.h, rz = v.r || 1; let T = Ts.find(q => q[0] === h && q[1] === rz); if (!T) Ts.push(T = [h, rz, tabela(h, fr * rz, o.n)]); T = T[2];
      const hz = fr * rz, inc = hz / SR + Math.round(hz * (v.c || 0) * 0.000578 * N / SR) / N, cy = [2, 3, 5, 4][j & 3], w = hz * (v.w === undefined ? o.w || 0 : v.w) * 0.000578 * N / (TAU * cy * SR), c1 = TAU * cy / N, c2 = TAU * [1, 2, 1, 3][j & 3] / N, f1 = j * 1.7 + 0.4, a = v.a === undefined ? 1 : v.a, n0 = Math.round((v.t || 0) * SR), fa = (j * 0.37) % 1, B = o.esc ? fr * rz * (1 - Math.pow(2, -o.esc[0] / 1200)) * o.esc[1] : 0, tb = o.esc ? o.esc[1] * SR : 1;
      const ph = n => inc * (n - n0) + fa + (w ? w * (Math.sin(c1 * n + f1) + 0.7 * Math.sin(c2 * n + f1 * 2.3)) : 0) + (B ? B * Math.exp(-(n - n0) / tb) : 0) + 64; let p0 = ph(n0);
      for (let n = n0; n < L; n += 16) { const p1 = ph(n + 16), st = (p1 - p0) / 16, fim = Math.min(L, n + 16); let p = p0; for (let i = n; i < fim; i++) { const q = (p - Math.floor(p)) * 2048, k = q | 0; let s = (T[k] + (T[k + 1] - T[k]) * (q - k)) * a; if (i - n0 < at) { const e = (i - n0) / at; s *= e * e * (3 - 2 * e); } d[i] += s; p += st; } p0 = p1; }
    });
    if (o.meio) o.meio(d, fr, pre); if (o.fc) varre(d, o.fc, o.q || 0.7, o.pol || 2, pre);
    if (o.ar) { const r = rnd(o.ar.s || 9), B = new Float32Array(N), q = new Float32Array(L), A = o.ar; for (let i = 0; i < N; i++) B[i] = r(); for (let i = 0, j = (8 * N - pre) % N; i < L; i++) { q[i] = B[j]; if (++j === N) j = 0; } bq(q, 'bp', A.f, A.q || 1); let e = (A.c || 0) * A.a; const ke = Math.exp(-1 / (0.028 * SR)); for (let i = 0; i < L; i++) { d[i] += q[i] * (A.a + e) * (i < 192 ? i / 192 : 1); e = i < pre ? e * ke : 0; } }
    if (o.eq) eq(d, o.eq); if (o.env) { let e0 = o.env(0); for (let n = 0; n < L; n += 16) { const e1 = n < pre ? o.env((n + 16) / SR) : e0, fim = Math.min(L, n + 16); for (let i = n; i < fim; i++) d[i] *= e0 + (e1 - e0) * (i - n) / 16; e0 = e1; } } return { d, a: pre, b: L, r: Mi(fr) };
  }
  // transformada rápida (só para as amostras de conjunto: cordas, coro, tapete)
  const GIRO = {};
  function fft(re, im) {
    const n = re.length; let T = GIRO[n]; if (!T) { T = GIRO[n] = new Float32Array(n); for (let i = 0; i < n / 2; i++) { T[2 * i] = Math.cos(TAU * i / n); T[2 * i + 1] = Math.sin(TAU * i / n); } }
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let i = 0; i < n; i += 2) { const x = re[i + 1], y = im[i + 1]; re[i + 1] = re[i] - x; im[i + 1] = im[i] - y; re[i] += x; im[i] += y; }
    for (let l = 4; l <= n; l <<= 1) { const h = l >> 1, p = 2 * n / l; for (let i = 0; i < n; i += l) for (let k = 0, q = 0; k < h; k++, q += p) { const r = T[q], m = T[q + 1], a = i + k, b = a + h, x = re[b] * r - im[b] * m, y = re[b] * m + im[b] * r; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
  }
  /* Conjunto em ESTÉREO com laço perfeito (um segundo): cada harmônico vira uma faixa estreita de
     frequências vizinhas, como vinte músicos quase afinados. larg = largura em cents */
  const CIRC = new Float64Array(2048); for (let i = 0; i < 2048; i++) CIRC[i] = Math.sin(TAU * i / 2048);
  function conjunto(f, h, larg, sem = 1, lider = 0.55) {
    const N = 32768, re = new Float32Array(N), im = new Float32Array(N), hz = SR / N, r = rnd(sem), c1 = Math.max(1, Math.round(f / hz)), fr = c1 * hz, K = Math.floor(SR * 0.44 / fr), lb = Math.pow(2, larg / 1200) - 1, bota = (b, g, mono) => { const p = (r() * 1024 + 1024) & 2047, q = mono ? p : (r() * 1024 + 1024) & 2047, cp = CIRC[(p + 512) & 2047] * g, sp = CIRC[p] * g, cq = CIRC[(q + 512) & 2047] * g, sq = CIRC[q] * g; re[b] += cp - sq; im[b] += sp + cq; re[N - b] += cp + sq; im[N - b] += cq - sp; };
    for (let k = 1; k <= K; k++) {
      const A = h(k, k * fr); if (A < 2e-4) continue; const c = k * c1, bw = Math.max(0.8, lb * c), M = Math.min(Math.ceil(2.4 * bw), N / 2 - 1 - c, c - 1), mono = k * fr < 180; let s = 0; for (let x = 1; x <= M; x++) { const y = x / bw; s += 2 * Math.exp(-2 * y * y); }
      const G = A * Math.sqrt((1 - lider) / (s || 1)); bota(c, A * Math.sqrt(lider), k < 3); for (let x = 1; x <= M; x++) { const y = x / bw, g = G * Math.exp(-y * y); bota(c - x, g, mono); bota(c + x, g, mono); }
    }
    fft(re, im); return { d: re, e: im, a: 0, b: N, r: Mi(fr), solto: true };
  }
  /* Corda dedilhada (Karplus-Strong afinado): pos = onde a palheta toca (0..0.5), inc = quanto os agudos
     já nascem fracos, s = quanto somem depois (0..0.5), t = duração do fundamental (t60) */
  function corda(f, seg, o) {
    const L = Math.round(seg * SR), d = new Float32Array(L), Pd = SR / f, s = o.s, g = Math.pow(10, -3 / (f * o.t)), N = Math.max(2, Math.floor(Pd - s - 0.2)), fr = Pd - N - s, ap = (1 - fr) / (1 + fr), b = new Float64Array(N), r = rnd(o.n || 5), K = Math.min(o.K || 60, Math.floor(N / 2) - 1);
    for (let k = 1; k <= K; k++) { const a = Math.abs(Math.sin(PI * k * o.pos)) * Math.pow(k, -o.inc), w = TAU * k / N, fa = r() * PI, c = 2 * Math.cos(w); let y1 = a * Math.sin(fa), y2 = a * Math.sin(fa - w); for (let i = 0; i < N; i++) { b[i] += y1; const y = c * y1 - y2; y2 = y1; y1 = y; } }
    let i = 0, u = b[N - 1], ax = 0, ay = 0; for (let n = 0; n < L; n++) { const x = b[i], l = g * ((1 - s) * x + s * u); u = x; const q = ap * (l - ay) + ax; ax = l; ay = q; b[i] = q; if (++i === N) i = 0; d[n] = x; }
    const e = Math.min(L, 40); for (let n = 0; n < e; n++) d[n] *= n / e; return d;
  }

  /* =========================================================
     2. INSTRUMENTOS (I = com altura, P = percussão)
     z = notas das amostras (cada uma cobre as vizinhas; só são geradas as que a música usa)
     a d s r = envelope · solto = deixa soar · vib = vibrato em cents nas notas longas
     ========================================================= */
  const I = {}, P = {};
  const def = (n, z, o, g) => { I[n] = Object.assign({ z, vol: 1, a: 0, d: 0, s: 1, r: 0.1, vib: 0, corte: 0.94, centro: 65, base: 48, g }, o); };
  const ESC = (a, b, p) => { const L = []; for (let n = a; n <= b; n += p) L.push(n); return L; };

  // ---- baixos ----
  def('slap', [28, 33, 38, 43, 48, 54], { r: 0.05, base: 28 }, f => {
    const d = novo(1.35), K = Math.min(44, Math.floor(7200 / f)), L = []; for (let k = 1; k <= K; k++) { const a = Math.sin(PI * k * 0.16) * Math.pow(k, -0.7), fk = k * f * Math.sqrt(1 + 0.00008 * k * k); const fa = PI * k * k / K; L.push([fk, a, 1.9 / (1 + 0.17 * k), 0, fa]); if (k > 6) L.push([fk * 1.003, a * 1.1, 0.11, 0, fa + 1]); }
    modos(d, L); const c = novo(0.05); chia(c, 0.55, 0.02, 3); bq(c, 'bp', 2700, 0.8); mais(d, c, picoDe(d) * 0.55); entra(d, 0.0012); satura(d, 1.9 / picoDe(d)); return some(eq(d, [['pk', 85, 0.8, 3], ['pk', 480, 0.9, -5], ['pk', 2600, 0.9, 5]]), 0.25);
  });
  def('baixo', [28, 33, 38, 43, 48, 54], { r: 0.07, base: 28 }, f => {
    const d = novo(1.7), L = []; for (let k = 1; k <= Math.min(18, 3000 / f); k++) L.push([k * f * Math.sqrt(1 + 0.00006 * k * k), Math.sin(PI * k * 0.23) * Math.pow(k, -1.05) * (k === 2 ? 1.25 : 1), 2.6 / (1 + 0.42 * (k - 1)), 0, PI * k * k / 14]);
    modos(d, L); const c = novo(0.06); chia(c, 0.5, 0.035, 5); bq(c, 'lp', 900); mais(d, c, picoDe(d) * 0.35); entra(d, 0.002); satura(d, 1.2 / picoDe(d)); return some(bq(d, 'pk', 700, 0.8, 3), 0.35);
  });
  def('baixosint', [28, 33, 38, 43, 48, 54], { r: 0.05, base: 28 }, f => sust(f, { h: k => 1 / k, n: 90, w: 5, v: [{ a: 1 }, { c: 9, a: 0.8 }, { r: 0.5, a: 0.55, w: 0, h: k => (k & 1 ? 1 / k : 0) }], laco: 0.6, pre: 0.3, at: 0.003, fc: t => 240 + f * 2.2 + 2600 * Math.exp(-t / 0.055), q: 1.5, pol: 4, env: t => 0.82 + 0.4 * Math.exp(-t / 0.06), meio: d => satura(d, 0.7) }));
  def('tuba', [29, 36, 43, 50, 57], { r: 0.08, base: 29, vib: 8 }, f => sust(f, { h: k => Math.pow(k, -0.9), n: 40, w: 5, v: [{}, { a: 0.6, t: 0.012 }], pre: 0.2, at: 0.022, esc: [45, 0.02], fc: t => (260 + f * 2.6) * (1 + 1.1 * Math.exp(-Math.pow((t - 0.045) / 0.035, 2)) - 0.6 * Math.exp(-t / 0.014)), pol: 4, eq: [['pk', 330, 1, 4]] }));
  // ---- teclas ----
  def('eletrico', ESC(34, 90, 7), { r: 0.22, base: 48 }, f => {
    const d = novo(1.9), T = 2.8 * Math.pow(262 / f, 0.35), k1 = Math.pow(10, -3 / (T * SR)), k2 = Math.exp(-1 / (0.42 * SR)), w = TAU * f / SR, r = f < 1500 ? 6.27 : 3.5; let e = 1, m = 0.95; for (let n = 0; n < d.length; n++) { const p = w * n, s = Math.sin(p + (m + 0.28) * Math.sin(p)) * e; d[n] = s + 0.22 * s * s; e *= k1; m *= k2; }
    modos(d, [[f * r, 0.2, 0.32], [f * 14.1, 0.12, 0.12], [f * 2, 0.12, 0.8]]); const a = 50; for (let n = 0; n < a; n++) d[n] *= n / a; return some(bq(d, 'hp', 40), 0.5);
  });
  const martelo = (f, desaf, br, T0) => { const d = novo(1.75), K = Math.min(26, Math.floor(SR * 0.42 / f)), L = []; for (let k = 1; k <= K; k++) { const fk = k * f * Math.sqrt(1 + 0.00035 * k * k), a = Math.pow(k, -br) * (0.25 + Math.abs(Math.sin(PI * k / 7.4))), t = T0 * Math.pow(262 / f, 0.45) / (1 + 0.2 * (k - 1)), x = Math.pow(2, desaf / 1200); const fa = PI * k * k / K; L.push([fk / Math.pow(x, 0.7), a, t, 0, fa], [fk * Math.pow(x, 1.3), a * 0.85, t * 0.85, 0, fa]); } modos(d, L); entra(d, 0.001); const c = novo(0.05); chia(c, 1, 0.025, 7); bq(c, 'bp', lim(f * 4, 900, 3200), 0.7); mais(d, c, picoDe(d) * 0.4); return some(d, 0.45); };
  def('piano', ESC(29, 92, 7), { r: 0.16 }, f => martelo(f, 0.7, 1.15, 3.4)); def('pianola', ESC(36, 92, 7), { r: 0.12 }, f => bq(martelo(f, 8.5, 0.72, 2.2), 'pk', 2600, 0.8, 4));
  def('orgao', ESC(36, 92, 7), { r: 0.04, corte: 0.96 }, f => {
    const z = sust(f, { h: k => ({ 1: 0.75, 2: 1, 3: 0.7, 4: 0.5, 6: 0.32, 8: 0.26, 10: 0.1, 12: 0.12 })[k] || 0, v: [{ r: 0.5 }], laco: 0.6, pre: 0.2, at: 0.003, meio: (d, fr) => { modos(d, [[fr * 3, 0.55, 0.28]]); satura(d, 0.55); }, eq: [['lp', 6500, 0.7], ['hp', 70]] }), n = z.d.length, N = z.b - z.a, e = new Float32Array(n), D = new Float32Array(n), S = z.d;
    for (let i = 0; i < n; i++) { const w = TAU * 4 * (i - z.a) / N, a = Math.max(0, i - 6 - 5 * Math.sin(w)), b = Math.max(0, i - 6 + 5 * Math.sin(w + 0.6)), p = Math.floor(a), q = Math.floor(b); D[i] = (S[p] + ((S[p + 1] || 0) - S[p]) * (a - p)) * (1 + 0.16 * Math.sin(w + 1)); e[i] = (S[q] + ((S[q + 1] || 0) - S[q]) * (b - q)) * (1 - 0.16 * Math.sin(w + 1)); } z.d = D; z.e = e; return z;
  });
  const palheta = (k, f) => Math.pow(k, -0.62) * (0.45 + res(f, 1000, 500) + 0.7 * res(f, 2700, 900)) / (1 + Math.pow(f / 6500, 4));
  def('sanfona', ESC(41, 90, 7), { r: 0.06, a: 0.012 }, f => sust(f, { h: palheta, n: 50, w: 3, v: [{ c: -9 }, { c: 11, a: 0.9 }, { r: 2, c: 5, a: 0.28 }, { r: 0.5, a: 0.3 }], laco: 0.7, pre: 0.14, at: 0.03, ar: { f: 3000, q: 0.6, a: 0.03 }, eq: [['hp', 160]] }));
  // ---- cordas de arco e conjuntos ----
  const arco = (k, f) => Math.pow(k, -0.95) * (0.5 + 0.7 * res(f, 290, 110) + 0.6 * res(f, 500, 150) + 0.9 * res(f, 1150, 380) + 0.95 * res(f, 2700, 800)) / (1 + Math.pow(f / 6200, 4));
  def('cordas', [31, 40, 48, 55, 62, 69, 76, 83, 90], { a: 0.07, r: 0.24, centro: 65 }, (f, n) => conjunto(f, arco, 21, n));
  def('coro', ESC(43, 85, 7), { a: 0.11, r: 0.32 }, (f, n) => conjunto(f, (k, q) => Math.pow(k, -0.55) * (res(q, 720, 130) + 0.55 * res(q, 1180, 150) + 0.3 * res(q, 2800, 260) + 0.16 * res(q, 3600, 300) + 0.03) * (k === 1 ? 1.5 : 1), 23, n + 3));
  def('coruu', ESC(43, 85, 7), { a: 0.14, r: 0.4 }, (f, n) => conjunto(f, (k, q) => Math.pow(k, -0.8) * (res(q, 380, 120) + 0.35 * res(q, 780, 130) + 0.04 * res(q, 2600, 250) + 0.012) * (k === 1 ? 1.3 : 1), 20, n + 5));
  def('tapete', ESC(36, 84, 8), { a: 0.3, r: 0.6 }, (f, n) => conjunto(f, (k, q) => Math.pow(k, -1.25) * (k % 2 ? 1 : 0.7) / (1 + Math.pow(q / 2300, 3)), 16, n + 11));
  def('cristal', ESC(48, 90, 7), { a: 0.05, r: 0.8 }, (f, n) => conjunto(f, (k, q) => ({ 1: 1, 2: 0.35, 3: 0.12, 4: 0.3, 7: 0.14, 8: 0.1, 11: 0.07, 16: 0.03 })[k] / (1 + Math.pow(q / 7000, 4)) || 0, 9, n + 17, 0.8));
  def('pizz', ESC(36, 92, 7), { r: 0.3, solto: true }, f => { const d = novo(0.75), o = { pos: 0.16, inc: 0.95, s: 0.48, t: 0.5 * Math.pow(262 / f, 0.35) }; [[1, 0, 1], [1.0035, 0.006, 0.8], [0.997, 0.011, 0.7]].forEach(([x, t, a], i) => mais(d, corda(f * x, 0.7, Object.assign({ n: 5 + i }, o)), a, t)); modos(d, [[190, picoDe(d) * 0.25, 0.06]]); return some(eq(d, [['pk', 290, 1.2, 5], ['pk', 560, 1.2, 3], ['lp', 4200]]), 0.2); });
  // ---- sopros ----
  const metal = (k, f) => Math.pow(k, -0.72) * (0.55 + 0.8 * res(f, 1250, 550) + 0.4 * res(f, 2600, 800));
  def('metais', ESC(46, 88, 7), { r: 0.07, centro: 64, vib: 0 }, f => { const B = 2300 + 1.5 * f; return sust(f, { h: metal, n: 44, w: 7, v: [{}, { t: 0.007, a: 0.9 }, { t: 0.014, a: 0.85 }], laco: 0.6, pre: 0.24, at: 0.02, esc: [38, 0.018], fc: t => B * (0.2 + 0.8 * (1 - Math.exp(-t / 0.016)) + 0.85 * Math.exp(-Math.pow((t - 0.05) / 0.035, 2))), pol: 2, q: 0.8, env: t => 0.86 + 0.42 * Math.exp(-Math.pow((t - 0.04) / 0.045, 2)), ar: { f: 2600, q: 0.7, a: 0.012, c: 6 }, eq: [['hp', 130]] }); });
  def('trompete', ESC(55, 88, 7), { r: 0.07, vib: 12 }, f => { const B = 3300 + 1.4 * f; return sust(f, { h: (k, q) => metal(k, q) * (k === 1 ? 0.8 : 1), n: 40, w: 3, laco: 0.5, pre: 0.2, at: 0.014, esc: [30, 0.014], fc: t => B * (0.18 + 0.82 * (1 - Math.exp(-t / 0.013)) + 0.5 * Math.exp(-Math.pow((t - 0.04) / 0.03, 2))), q: 0.8, env: t => 0.9 + 0.3 * Math.exp(-Math.pow((t - 0.03) / 0.035, 2)), ar: { f: 3200, q: 0.7, a: 0.014, c: 8 } }); });
  def('surdina', ESC(55, 88, 7), { r: 0.07, vib: 14 }, f => sust(f, { h: k => Math.pow(k, -0.35), n: 40, w: 3, laco: 0.5, pre: 0.2, at: 0.012, esc: [40, 0.02], fc: t => 1300 + 3600 * (1 - Math.exp(-t / 0.05)), ar: { f: 3500, q: 0.7, a: 0.03, c: 5 }, eq: [['hp', 700], ['pk', 1700, 2.5, 9], ['pk', 3300, 2, 6], ['lp', 6500]] }));
  def('trompa', ESC(41, 78, 7), { r: 0.13, a: 0.01, centro: 60 }, f => sust(f, { h: k => Math.pow(k, -0.85), n: 30, w: 4, v: [{}, { t: 0.011, a: 0.85 }, { t: 0.02, a: 0.6 }], laco: 0.6, pre: 0.26, at: 0.04, esc: [30, 0.03], fc: t => (520 + 1.5 * f) * (0.35 + 0.65 * (1 - Math.exp(-t / 0.04)) + 0.35 * Math.exp(-Math.pow((t - 0.09) / 0.05, 2))), pol: 4, eq: [['pk', 450, 1, 3]] }));
  def('flauta', ESC(60, 95, 7), { r: 0.08, vib: 15 }, f => sust(f, { h: k => [0, 1, 0.42, 0.2, 0.07, 0.035, 0.015][k] || 0, w: 3, laco: 0.7, pre: 0.18, at: 0.03, esc: [22, 0.02], ar: { f: Math.min(f * 2.5, 5200), q: 0.7, a: 0.075, c: 3.5 }, eq: [['hp', 200]] }));
  def('assobio', ESC(67, 95, 7), { r: 0.07, vib: 16 }, f => sust(f, { h: k => [0, 1, 0.035, 0.012][k] || 0, w: 4, laco: 0.8, pre: 0.16, at: 0.03, esc: [90, 0.025], ar: { f: f * 1.02, q: 3, a: 0.11, c: 1.5 } }));
  def('clarinete', ESC(50, 92, 7), { r: 0.07, vib: 5 }, f => sust(f, { h: (k, q) => (k & 1 ? Math.pow(k, -0.8) : 0.07) * (0.6 + 0.6 * res(q, 1500, 700)) / (1 + Math.pow(q / 4200, 3)), n: 30, w: 3, pre: 0.15, at: 0.026, ar: { f: 2600, q: 0.7, a: 0.018, c: 5 } }));
  def('fagote', ESC(34, 69, 7), { r: 0.07, vib: 5, base: 36 }, f => sust(f, { h: (k, q) => 0.12 / k + res(q, 480, 170) + 0.32 * res(q, 1150, 220) + 0.08 * res(q, 2300, 400), n: 40, w: 4, pre: 0.14, at: 0.016, esc: [25, 0.015], ar: { f: 1800, q: 0.7, a: 0.02, c: 6 } }));
  // ---- cordas dedilhadas ----
  def('violao', ESC(40, 82, 6), { r: 0.13, corte: 1, centro: 60 }, f => { const d = corda(f, 1.6, { pos: 0.19, inc: 0.95, s: 0.42, t: 3 * Math.pow(110 / f, 0.42) }), c = novo(0.05); chia(c, 1, 0.02, 4); bq(c, 'bp', 1400, 0.8); mais(d, c, picoDe(d) * 0.16); return some(eq(d, [['pk', 108, 1.5, 3], ['pk', 215, 2, 4], ['pk', 2300, 1, 2], ['lp', 6200]]), 0.4); });
  def('cavaco', ESC(57, 92, 5), { r: 0.045, corte: 1, centro: 70 }, f => { const d = corda(f, 0.95, { pos: 0.12, inc: 0.5, s: 0.24, t: 1.3 * Math.pow(294 / f, 0.5) }), c = novo(0.04); chia(c, 1, 0.012, 6); bq(c, 'bp', 3600, 0.8); mais(d, c, picoDe(d) * 0.3); satura(d, 1.5 / picoDe(d)); return some(eq(d, [['hp', 230], ['pk', 540, 1.6, 5], ['pk', 1150, 1.4, 3], ['pk', 3300, 1, 3]]), 0.25); });
  def('limpa', ESC(40, 87, 6), { r: 0.12, corte: 1, centro: 62 }, f => { const d = corda(f, 1.7, { pos: 0.24, inc: 0.7, s: 0.3, t: 2.8 * Math.pow(165 / f, 0.4) }), c = novo(0.03); chia(c, 1, 0.01, 6); bq(c, 'bp', 2800, 0.8); mais(d, c, picoDe(d) * 0.22); satura(d, 0.8 / picoDe(d)); return some(eq(d, [['hp', 85], ['pk', 2100, 0.9, 4], ['lp', 5200]]), 0.4); });
  def('harpa', ESC(36, 92, 7), { r: 0.9, solto: true, corte: 1 }, f => some(eq(corda(f, 1.8, { pos: 0.36, inc: 1, s: 0.36, t: 3 * Math.pow(220 / f, 0.45) }), [['pk', 260, 0.9, 3], ['lp', 5800]]), 0.5));
  const CAB = [['hp', 95], ['pk', 420, 0.9, -4], ['pk', 2500, 1.1, 7], ['lp', 4300, 0.9], ['lp', 5200, 0.6]];
  const ampli = (g, v) => d => { const k = picoDe(d), r = rnd(4); for (let i = 0; i < 260; i++) d[i] += r() * k * 0.35 * (1 - i / 260); distorce(d, g / k, v); };
  def('guitarra', ESC(40, 89, 7), { r: 0.06, vib: 20, centro: 60 }, f => { const z = sust(f, { h: k => Math.sin(PI * k * 0.13) * Math.pow(k, -0.85), n: 40, w: 4, laco: 0.6, pre: 0.3, at: 0.002, fc: t => 2600 + 3 * f + 5000 * Math.exp(-t / 0.05) }); ampli(7, 0.22)(z.d); eq(z.d, CAB); return z; });
  def('power', ESC(33, 63, 5), { r: 0.05, base: 33, centro: 45 }, f => { const z = sust(f, { h: k => Math.sin(PI * k * 0.12) * Math.pow(k, -0.8), n: 60, w: 4, v: [{}, { r: 1.5, c: 3, a: 0.8 }, { r: 2, c: -4, a: 0.6 }], laco: 0.8, pre: 0.28, at: 0.002, fc: t => 2200 + 4 * f + 4200 * Math.exp(-t / 0.045) }); ampli(8, 0.2)(z.d); eq(z.d, CAB); return z; });
  // ---- lâminas e sinos ----
  const lamina = (L, T, m, seg) => f => { const d = novo(seg), t = Math.pow(262 / f, 0.55); modos(d, L.map(([r, a, x]) => [f * r, a, T * x * t])); const c = novo(0.04); chia(c, 1, 0.016, 8); bq(c, 'bp', m, 0.8); mais(d, c, picoDe(d) * 0.22); return some(d, seg * 0.25); };
  def('marimba', ESC(41, 96, 7), { r: 0.35, solto: true, corte: 1 }, lamina([[1, 1, 1], [3.93, 0.34, 0.28], [9.3, 0.13, 0.09]], 0.85, 1300, 0.95));
  def('vibrafone', ESC(53, 92, 7), { r: 0.6, solto: true, corte: 1 }, lamina([[1, 1, 1], [3.98, 0.2, 0.4], [10.2, 0.07, 0.08]], 3.2, 2600, 1.8));
  def('sinos', ESC(70, 105, 7), { r: 0.9, solto: true, corte: 1, centro: 84 }, lamina([[1, 1, 1], [2.76, 0.42, 0.55], [5.4, 0.22, 0.3], [8.9, 0.1, 0.15]], 3, 6000, 1.6));
  // ---- efeitos orquestrais ----
  def('golpe', ESC(43, 78, 5), { r: 0.5, solto: true, corte: 1, centro: 60 }, f => {
    const T = tabela(k => 1 / k, f * 2, 24), T2 = tabela(k => 1 / k, f, 60), d = novo(1), r = rnd(1); [[0.5, 0.8, 1], [1, 1, 2], [1.5, 0.6, 1], [2, 0.9, 2], [3, 0.35, 1], [4, 0.55, 1]].forEach(([x, a, nj]) => { for (let j = 0; j < nj; j++) { const tb = x < 2 ? T2 : T, inc = f * x * Math.pow(2, (j ? 7 : -6) * (1 + r() * 0.4) / 1200) / SR * 2048; let p = Math.abs(r()) * 2047; for (let n = 0; n < 20000; n++) { const k = p | 0; d[n] += (tb[k] + (tb[k + 1] - tb[k]) * (p - k)) * a; p += inc; if (p >= 2048) p -= 2048; } } });
    varre(d, t => 900 + 6800 * Math.exp(-t / 0.13), 0.8, 2); const m = picoDe(d); chia(d, m * 0.5, 0.16, 6); tombo(d, 150, Math.max(55, f * 0.25), 0.03, m * 0.9, 0.4); for (let n = 0; n < d.length; n++) { const t = n / SR; d[n] *= Math.min(1, t / 0.004) * (Math.exp(-t / 0.13) * 0.85 + Math.exp(-t / 0.36) * 0.3) * lim((0.68 - t) / 0.2, 0, 1); }
    bq(d, 'hp', 45); const e = d.slice(), sala = (x, L) => { for (const [q, a] of L) { const o = Math.round(q * SR); for (let n = x.length - 1; n >= o; n--) x[n] += x[n - o] * a; } return some(x, 0.3); }; return [sala(d, [[0.031, 0.34], [0.057, 0.26], [0.093, 0.2], [0.141, 0.15]]), sala(e, [[0.026, 0.32], [0.064, 0.28], [0.101, 0.2], [0.153, 0.14]])];
  });
  def('timpano', [36, 41, 46, 51, 56], { r: 0.7, solto: true, corte: 1, base: 38 }, f => { const d = novo(1.5); modos(d, [[f, 1, 1.5], [f * 1.5, 0.62, 1.1], [f * 1.98, 0.42, 0.8], [f * 2.44, 0.25, 0.5], [f * 2.9, 0.16, 0.35]]); tombo(d, f * 1.6, f, 0.025, 0.7, 0.2); const c = novo(0.08); chia(c, 1, 0.05, 3); bq(c, 'lp', 1500); mais(d, c, 0.5); return some(d, 0.4); });
  def('teremim', ESC(52, 88, 9), { a: 0.05, r: 0.14, vib: 38, porta: 0.09, corte: 1 }, f => sust(f, { h: k => [0, 1, 0.24, 0.09, 0.04, 0.02][k] || 0, w: 3, laco: 0.6, pre: 0.06, at: 0.02 }));
  // ---- sintetizadores ----
  def('solo', ESC(41, 96, 7), { r: 0.06, vib: 14 }, f => sust(f, { h: k => 1 / k, n: 60, w: 4, v: [{ c: -7 }, { c: 8, a: 0.75 }, { a: 0.7, h: k => Math.sin(PI * k * 0.3) / k }], laco: 0.6, pre: 0.16, at: 0.004, fc: t => 2400 + 2.2 * f + 3800 * Math.exp(-t / 0.05), q: 1, pol: 2, eq: [['hp', 90]] }));
  def('quadrada', ESC(41, 96, 7), { r: 0.03, vib: 12 }, f => sust(f, { h: k => Math.sin(PI * k * 0.25) / k, n: 50, laco: 0.4, pre: 0.05, at: 0.002, eq: [['lp', 7500], ['hp', 90]] }));

  // ---- percussão: per(nome, volume, pan, eco, gera, { gr: grupo que se abafa }) ----
  const per = (n, vol, pan, eco, g, o) => { P[n] = Object.assign({ z: [60], vol, pan, eco, g, r: 0.03, solto: true }, o); };
  let METAL = null; const latao = (d, a, t, s, k = 1) => {
    if (!METAL) { METAL = new Float32Array(32768); const r = rnd(3); for (const f of [263, 400, 421, 474, 587, 845, 1130]) { const inc = f * 3.1 / SR; let c = Math.abs(r()); for (let n = 0; n < 32768; n++) { c += inc; if (c >= 1) c -= 1; METAL[n] += c < 0.5 ? 0.5 : -0.5; } } for (let n = 0; n < 32768; n++) METAL[n] += r() * 1.6; }
    const n1 = Math.min(d.length, Math.round(t * 1.3 * SR)), q = new Float32Array(n1), kk = Math.pow(10, -3 / (t * SR)); let e = a, p = s * 5077.3 % 32768; for (let n = 0; n < n1; n++) { q[n] = METAL[p & 32767] * e; p += k; e *= kk; } return q; };
  const cor = (d, a, t, s, f, q, i0, at) => { const c = new Float32Array(d.length); chia(c, 1, t, s, i0, at); bq(c, 'bp', f, q); return mais(d, c, a); };   // ruído colorido
  // bateria
  per('bumbo', 1, 0, 0, () => { const d = novo(0.42); tombo(d, 190, 55, 0.022, 1, 0.42); cor(d, 0.9, 0.012, 2, 3000, 0.7); cor(d, 0.5, 0.05, 3, 420, 0.7); satura(d, 1.5); return some(d, 0.1); });
  per('bumbo2', 1, 0, 0, () => { const d = novo(0.6); tombo(d, 160, 47, 0.045, 1, 0.75); cor(d, 0.4, 0.01, 2, 2200, 0.7); satura(d, 1.8); return some(d, 0.15); });
  per('caixa', 0.8, 0, 0.22, () => { const d = novo(0.34); tombo(d, 260, 188, 0.012, 0.9, 0.13); modos(d, [[334, 0.45, 0.09], [472, 0.2, 0.06]]); const c = novo(0.34); chia(c, 1, 0.23, 4); chia(c, 1.1, 0.04, 5); eq(c, [['hp', 1300], ['pk', 2300, 1, 5], ['pk', 5200, 0.9, 4]]); mais(d, c, 0.62); satura(d, 1.25); return some(d, 0.08); });
  per('aro', 0.55, 0.12, 0.3, () => { const d = novo(0.1); modos(d, [[1720, 1, 0.05], [2630, 0.55, 0.035], [815, 0.75, 0.06], [470, 0.4, 0.05]]); cor(d, 0.6, 0.012, 6, 4200, 0.8); return some(d, 0.03); });
  per('palmas', 0.6, -0.1, 0.35, () => { const d = novo(0.3); for (const [i, t, a] of [[0, 0.018, 1], [0.0105, 0.018, 0.9], [0.0215, 0.02, 0.95], [0.033, 0.19, 0.8]]) chia(d, a, t, 10 + i * 900 | 0, i); return some(eq(d, [['hp', 620], ['pk', 1250, 1.3, 9], ['pk', 2700, 1.5, 4], ['lp', 9000]]), 0.08); });
  per('chimbal', 0.34, 0.26, 0.04, () => { const d = novo(0.09); return some(eq(mais(d, latao(d, 1, 0.07, 3)), [['hp', 6200], ['hp', 5200], ['pk', 9500, 1, 3]]), 0.02); }, { gr: 'chimbal' });
  per('aberto', 0.36, 0.26, 0.06, () => { const d = novo(0.5); return some(eq(mais(d, latao(d, 1, 0.5, 4)), [['hp', 6000], ['hp', 4800], ['pk', 9000, 1, 3]]), 0.12); }, { gr: 'chimbal' });
  const pratos = (s, T) => { const q = novo(T); mais(q, latao(q, 1, T * 0.95, s, 1.31)); mais(q, latao(q, 1.2, 0.12, s + 9, 1.9)); eq(q, [['hp', 2400], ['pk', 5200, 0.7, 4], ['pk', 700, 1, 2]]); modos(q, [[531, 0.1, 0.9], [809, 0.1, 0.8], [1217, 0.08, 0.8]]); return some(q, T * 0.4); };
  per('prato', 0.55, -0.12, 0.08, () => [pratos(5, 1.9), pratos(6, 1.9)]); per('pratoinv', 0.4, 0, 0.1, () => [pratos(5, 0.9).reverse(), pratos(6, 0.9).reverse()]);
  per('conducao', 0.36, 0.3, 0.05, () => { const d = novo(0.95), M = [[587, 0.3, 0.7], [845, 0.3, 0.8], [1217, 0.35, 0.8], [1762, 0.4, 0.9], [2410, 0.5, 0.9], [3130, 0.55, 0.8], [4270, 0.5, 0.7], [5390, 0.45, 0.6], [6890, 0.4, 0.5], [8640, 0.35, 0.4]]; modos(d, M); mais(d, eq(latao(d, 1, 0.45, 8), [['hp', 6500]]), 0.35); cor(d, 0.8, 0.01, 4, 5200, 0.8); return some(d, 0.35); });
  const tom = (f, t) => () => { const d = novo(t * 1.1); tombo(d, f * 1.55, f, 0.03, 1, t); modos(d, [[f * 1.59, 0.3, t * 0.4], [f * 2.14, 0.16, t * 0.25]]); cor(d, 0.7, 0.03, 5, 1800, 0.6); satura(d, 1.3); return some(d, t * 0.3); };
  per('tom1', 0.75, -0.3, 0.18, tom(196, 0.42)); per('tom2', 0.8, 0, 0.18, tom(142, 0.5)); per('tom3', 0.85, 0.32, 0.18, tom(98, 0.6));
  // batucada
  per('surdo', 1, 0, 0.03, () => { const d = novo(0.95); tombo(d, 104, 61, 0.024, 1, 0.95); modos(d, [[99, 0.3, 0.35], [131, 0.16, 0.22]]); cor(d, 1.1, 0.045, 2, 380, 0.6); satura(d, 1.25); return some(d, 0.3); }, { gr: 'surdo' });
  per('surdo2', 0.85, -0.12, 0.03, () => { const d = novo(0.75); tombo(d, 138, 83, 0.02, 1, 0.72); modos(d, [[134, 0.28, 0.28], [178, 0.14, 0.18]]); cor(d, 1, 0.04, 3, 460, 0.6); satura(d, 1.2); return some(d, 0.25); }, { gr: 'surdo2' });
  per('surdom', 0.75, 0, 0.03, () => { const d = novo(0.2); tombo(d, 112, 70, 0.014, 1, 0.17); cor(d, 1.2, 0.03, 4, 500, 0.6); satura(d, 1.2); return some(d, 0.06); }, { gr: 'surdo' });
  per('repique', 0.6, 0.32, 0.12, () => { const d = novo(0.28); tombo(d, 345, 292, 0.01, 1, 0.24); modos(d, [[464, 0.5, 0.14], [625, 0.35, 0.1], [781, 0.22, 0.07]]); cor(d, 0.9, 0.035, 5, 3200, 0.6); satura(d, 1.2); return some(d, 0.08); });
  per('tarol', 0.45, 0.16, 0.1, () => { const d = novo(0.22); tombo(d, 300, 242, 0.008, 0.7, 0.08); const c = novo(0.22); chia(c, 1, 0.15, 7); chia(c, 1.2, 0.02, 8); eq(c, [['hp', 1900], ['pk', 4300, 0.8, 5], ['lp', 11000]]); mais(d, c, 0.7); return some(d, 0.06); });
  per('tamborim', 0.42, -0.45, 0.14, () => { const d = novo(0.13), f = 612; modos(d, [[f, 0.8, 0.075], [f * 1.59, 0.75, 0.065], [f * 2.14, 0.6, 0.055], [f * 2.65, 0.5, 0.045], [f * 3.16, 0.4, 0.04], [f * 4.06, 0.3, 0.03]]); cor(d, 1.5, 0.035, 6, 4200, 0.6); return some(d, 0.04); });
  const cuica = (C, dur) => () => { const d = novo(dur), T = tabela(k => [0, 1, 0.7, 0.55, 0.3, 0.22, 0.14, 0.1, 0.06][k] || 0, 700, 8), r = rnd(5); let p = 0, j = 0, i = 0; for (let n = 0; n < d.length; n++) { const t = n / SR; while (i < C.length - 2 && t > C[i + 1][0]) i++; let q = lim((t - C[i][0]) / (C[i + 1][0] - C[i][0]), 0, 1); q = q * q * (3 - 2 * q); j += (r() - j) * 0.012; p += (C[i][1] + (C[i + 1][1] - C[i][1]) * q) * (1 + j * 0.22) / SR * 2048; if (p >= 2048) p -= 2048; const k = p | 0; d[n] = (T[k] + (T[k + 1] - T[k]) * (p - k)) * Math.min(1, t / 0.014) * (1 + j * 2.2) * Math.pow(Math.max(0, 1 - t / dur), 0.55); } cor(d, 0.12, dur, 7, 1900, 0.9); return some(eq(d, [['hp', 260], ['pk', 980, 1.6, 8], ['pk', 2100, 2, 5], ['lp', 6500]]), 0.05); };
  per('cuica', 0.45, -0.5, 0.3, cuica([[0, 470], [0.055, 745], [0.13, 690], [0.2, 520]], 0.2), { gr: 'cuica' }); per('cuicag', 0.45, -0.5, 0.3, cuica([[0, 285], [0.06, 402], [0.17, 350], [0.26, 262]], 0.26), { gr: 'cuica' });
  const sinete = f => () => { const d = novo(0.45); modos(d, [[f, 1, 0.42], [f * 1.504, 0.5, 0.3], [f * 2.07, 0.35, 0.3], [f * 2.56, 0.4, 0.24], [f * 3.39, 0.3, 0.18], [f * 5.13, 0.2, 0.1], [f * 7.7, 0.12, 0.05]]); cor(d, 0.6, 0.008, 3, 5200, 0.8); return some(d, 0.15); };
  per('agogo', 0.32, 0.5, 0.2, sinete(938)); per('agogo2', 0.34, 0.5, 0.2, sinete(626));
  const soalhas = (d, a, t, s) => { const c = new Float32Array(d.length); for (const [i, x] of [[0, 1], [0.009, 0.6], [0.021, 0.45], [0.034, 0.25]]) chia(c, x, t, s + i * 1000 | 0, i); eq(c, [['hp', 5200], ['pk', 7400, 3, 9], ['pk', 10300, 3, 7]]); return mais(d, c, a); };
  per('pandeiro', 0.42, 0.36, 0.1, () => { const d = novo(0.2); cor(d, 1.4, 0.05, 4, 1500, 0.5); modos(d, [[410, 0.5, 0.06], [655, 0.35, 0.05]]); soalhas(d, 0.5, 0.08, 6); return some(d, 0.05); });
  per('pandeirog', 0.6, 0.36, 0.05, () => { const d = novo(0.3); tombo(d, 168, 112, 0.02, 1, 0.26); cor(d, 0.5, 0.03, 4, 600, 0.6); soalhas(d, 0.12, 0.07, 7); return some(d, 0.08); });
  per('platinela', 0.26, 0.36, 0.05, () => { const d = novo(0.15); soalhas(d, 1, 0.075, 8); return some(d, 0.04); });
  per('ganza', 0.24, -0.3, 0.04, () => { const d = novo(0.11); chia(d, 1, 0.075, 9, 0, 0.014); return some(eq(d, [['hp', 3800], ['pk', 6800, 1, 5]]), 0.03); });
  per('caixeta', 0.4, -0.35, 0.22, () => { const d = novo(0.13); modos(d, [[902, 1, 0.075], [2240, 0.45, 0.04], [1488, 0.4, 0.05]]); cor(d, 0.4, 0.008, 3, 3600, 0.8); return some(d, 0.04); });
  // forró
  const tri = T => () => { const d = novo(T); modos(d, [[1730, 0.12, 0.6 * T], [3920, 0.55, 1.1 * T], [5240, 0.8, T], [6890, 0.6, 0.9 * T], [8630, 0.5, 0.75 * T], [11060, 0.35, 0.55 * T]]); cor(d, 0.35, 0.006, 3, 8000, 0.8); return some(d, T * 0.4); };
  per('triangulo', 0.24, 0.42, 0.08, tri(0.95), { gr: 'triangulo' }); per('triangulof', 0.22, 0.42, 0.03, tri(0.1), { gr: 'triangulo' });
  per('zabumba', 1, 0, 0.04, () => { const d = novo(0.45); tombo(d, 128, 71, 0.02, 1, 0.42); modos(d, [[118, 0.3, 0.2]]); cor(d, 1, 0.035, 2, 520, 0.6); satura(d, 1.4); return some(d, 0.14); }); per('bacalhau', 0.5, -0.08, 0.08, () => { const d = novo(0.12); modos(d, [[318, 0.7, 0.07], [505, 0.45, 0.05], [742, 0.3, 0.04]]); cor(d, 1.5, 0.04, 6, 2500, 0.6); return some(d, 0.04); });
  // escritório: relógio de ponto, máquina de escrever, carimbo (o som da Trampo S.A.)
  const estalido = f => () => { const d = novo(0.07); modos(d, [[f, 1, 0.03], [f * 1.58, 0.6, 0.02], [f * 2.3, 0.35, 0.014], [f * 0.41, 0.4, 0.03]]); cor(d, 0.7, 0.004, 3, 6000, 0.8); return some(d, 0.02); };
  per('tique', 0.34, -0.15, 0.2, estalido(2380)); per('taque', 0.34, 0.15, 0.2, estalido(1840));
  per('tecla', 0.36, -0.2, 0.08, () => { const d = novo(0.09); modos(d, [[1240, 0.6, 0.02], [2910, 0.6, 0.015], [4350, 0.4, 0.012], [190, 0.5, 0.03]]); cor(d, 1, 0.012, 4, 3400, 0.6); cor(d, 1.4, 0.016, 5, 5200, 0.7, 0.021); return some(d, 0.03); });
  per('plim', 0.3, 0.3, 0.3, () => { const d = novo(1.3); modos(d, [[2093, 1, 1.4], [2099, 0.6, 1.3], [5777, 0.35, 0.6], [11300, 0.12, 0.2]]); cor(d, 0.4, 0.005, 3, 7000, 0.8); return some(d, 0.5); });
  per('carimbo', 0.8, 0, 0.2, () => { const d = novo(0.26); tombo(d, 175, 84, 0.012, 1, 0.16); cor(d, 1.2, 0.05, 3, 900, 0.6); cor(d, 0.5, 0.012, 4, 3500, 0.7); modos(d, [[233, 0.4, 0.09]]); satura(d, 1.4); return some(d, 0.08); });
  per('estalo', 0.5, 0.1, 0.35, () => { const d = novo(0.14); chia(d, 1, 0.012, 3); chia(d, 1.1, 0.05, 4, 0.009); return some(eq(d, [['hp', 1100], ['pk', 2350, 2, 11], ['pk', 3900, 2, 5], ['lp', 9500]]), 0.04); });

  // --- volume percebido: iguala todas as amostras (filtro K + janela de 0,1 s) ---
  function sonoro(d, e) { const n = Math.min(d.length, Math.round(0.95 * SR)), W = 3200, H = 800, S = new Float64Array(Math.ceil(n / H) + 1); for (const x of e ? [d, e] : [d]) { const q = x.slice(0, n); bq(bq(q, 'hs', 1500, 0.707, 4), 'hp', 45, 0.5); for (let i = 0; i < n; i++) S[(i / H) | 0] += q[i] * q[i] * (e ? 0.5 : 1); } let m = 0; for (let i = 0; i < S.length; i++) { let s = 0; for (let j = i; j < i + W / H && j < S.length; j++) s += S[j]; if (s > m) m = s; } return Math.sqrt(m / W); }
  const ALVO = 0.19, prontas = new Map();
  // amostra pronta de um instrumento: { d, e?, a, b (laço, ou b = 0), r (nota exata) }
  function zona(n, i) {
    const J = I[n] || P[n], k = n + '/' + i; let z = prontas.get(k); if (z) return z; const nt = J.z[i], q = J.g(Hz(nt), nt); z = q instanceof Float32Array ? { d: q } : Array.isArray(q) ? { d: q[0], e: q[1] } : q; if (z.r === undefined) z.r = nt; z.a = z.a || 0; z.b = z.b || 0;
    const g = Math.min(ALVO * J.vol / Math.max(1e-6, sonoro(z.d, z.e)), 0.98 / Math.max(picoDe(z.d), z.e ? picoDe(z.e) : 0, 1e-6)), X = z.solto || !z.b ? 0 : Math.min(420, z.a);
    for (const c of ['d', 'e']) { const s = z[c]; if (!s) continue; if (!z.b) { for (let j = 0; j < s.length; j++) s[j] *= g; continue; } const u = new Float32Array(z.b + 8); for (let j = 0; j < z.b; j++) u[j] = s[j] * g; for (let j = 0; j < X; j++) { const w = (j + 1) / X; u[z.b - X + j] = u[z.b - X + j] * (1 - w) + u[z.a - X + j] * w; } for (let j = 0; j < 8; j++) u[z.b + j] = u[z.a + j]; z[c] = u; }
    prontas.set(k, z); return z;
  }
  const zonaDe = (J, n) => { let b = 0, m = 1e9; for (let i = 0; i < J.z.length; i++) { const x = Math.abs(J.z[i] - n) + (J.z[i] < n ? 0.1 : 0); if (x < m) { m = x; b = i; } } return b; };

  /* =========================================================
     3. LEVADAS PRONTAS (16 passos por compasso)
     ========================================================= */
  const TB = 'x.x.xx.x.x.x.xx.', AG = { agogo: 'x.x....x.x......', agogo2: '....xx.....x.x..' };
  SOM.levadas = {
    samba: { surdo: '....X.......X...', surdo2: 'x.......x.......', ganza: 'XooxXooxXooxXoox', tamborim: TB, pandeirog: 'X..o...xX..o...x', pandeiro: '....x.......x...', platinela: '.oo..oo..oo..oo.' },
    batucada: { surdo: '....X.......X...', surdo2: 'X.......X.......', surdom: '..o..o.x..o..o.x', tarol: 'XooXooXooXoXooXo', tamborim: TB, repique: '..o...o...o...o.', ganza: 'XooxXooxXooxXoox', ...AG },
    enredo: { surdo: '....X.......X...', surdo2: 'X.......X.......', tarol: 'XooXooXooXoXooXo', tamborim: TB, ganza: 'XooxXooxXooxXoox', bumbo: 'x..xo..xx..xo..x', caixa: '....x.......x..o', ...AG },
    partido: { surdo: '....X.......X...', pandeirog: 'X..x....X..x..x.', pandeiro: '..x..x.x..x..x.x', platinela: '.o..o.o..o..o...', ganza: 'xooxxooxxooxxoox', caixeta: 'x..x..x...x.x...' },
    bossa: { bumbo: 'x..ox..ox..ox..o', aro: 'x..x..x...x..x..', chimbal: 'xoxoxoxoxoxoxoxo', ganza: 'oooooooooooooooo' },
    baiao: { zabumba: 'X..X....X..X..o.', bacalhau: '..x...x...x...x.', triangulof: 'xx.xxx.xxx.xxx.x', triangulo: '..X...X...X...X.', ganza: 'x.oxx.oxx.oxx.ox' },
    xote: { zabumba: 'X..o..x.X..o....', bacalhau: '....X.......X...', triangulof: 'x..xx..xx..xx..x', triangulo: '..X...X...X...X.' },
    frevo: { surdo: '....X.......X...', surdo2: 'x.......x.......', tarol: 'X.xxX.xxX.xxXxXx', pandeiro: 'x.x.x.x.x.x.x.x.', platinela: '.o.o.o.o.o.o.o.o' },
    ijexa: { agogo: '..x.x....x.x.x..', agogo2: 'x.....xx........', surdo: 'x.....o.x...o...', tom3: '..o..x....o..xx.', ganza: 'x.oxx.oxx.oxx.ox' },
    maracatu: { surdo: 'X..X..X...X.X...', tarol: 'XooXooXoXooXooXo', agogo2: 'x.x.xx.x.x.xx.x.', ganza: 'xoxxxoxxxoxxxoxx' },
    sambareggae: { surdo2: 'X.......X.......', surdo: '....X.......X.X.', repique: '..x..x.x..x..x.x', tarol: 'XooXooXoXooXooXo', caixa: '....x..x....x.x.' },
    marcha: { bumbo: 'X...x...X...x...', tarol: '..xx..xx..xx.xxx', chimbal: '..x...x...x...x.' },
    rock: { bumbo: 'X.....x.X.x.....', caixa: '....X.......X...', chimbal: 'x.x.x.x.x.x.x.x.' },
    rockrapido: { bumbo: 'X..xX...X..xX...', caixa: '..X...X...X...X.', chimbal: 'x.x.x.x.x.x.x.x.' },
    disco: { bumbo: 'X...X...X...X...', caixa: '....X.......X...', chimbal: 'xo.oxo.oxo.oxo.o', aberto: '..x...x...x...x.' },
    funk: { bumbo: 'X.x...x..xx.....', caixa: '....X..o.o..X..o', chimbal: 'xoxoxoxoxoxoxoxo' },
    tamborzao: { bumbo2: 'X.......X..x....', palmas: '...x..x....x..x.', tom3: '......x.x.....xx', chimbal: 'x.x.x.x.x.x.x.x.' },
    lenta: { bumbo: 'X.....x...x.....', aro: '....x.......x...', chimbal: 'x.o.x.o.x.o.x.o.' },
    espreita: { conducao: 'x...x.x.x...x.x.', estalo: '....X.......X...', bumbo: 'o.....o...o.....', aro: '..........o....o' },
    relogio: { tique: 'x.......x.......', taque: '....x.......x...' },
    maquina: { tecla: 'x.xxx.xx.xxx.xx.xx.x.xxx.xx.x...', plim: '............................X...', carimbo: '..............................X.' },
    coracao: { surdo: 'X..o............', tique: 'x.......x.......', taque: '....x.......x...' },
    // viradas de um compasso
    chamada: { repique: 'X.xXx.X.xXx.XxXx', tarol: '............xxXX', surdom: '............X.X.' },
    virada: { bumbo: 'X...x...X...x...', caixa: 'X.xxXx..........', tom1: '......Xx........', tom2: '........Xx.x....', tom3: '............XxX.' },
    virada2: { bumbo: 'x..xx..x........', caixa: '....x.......XxXX', chimbal: 'x.x.x.x.........', surdo: '....x...........' },
    paradinha: { surdo: 'X..X..X.........', repique: 'X..X..X.....xxXX', tarol: 'X..X..X.........', caixa: 'X..X..X.........' },
    rufo: { caixa: '2233344455667789', bumbo: 'o...o...x...x...' },
    fim: { bumbo: 'X...............', prato: 'X...............', surdo: 'X...............' },
  };

  /* =========================================================
     4. PARTITURA → EVENTOS (a notação está no começo do arquivo)
     ========================================================= */
  const NOTA = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, ACID = { '': 0, '#': 1, b: -1 }, md = (a, n) => ((a % n) + n) % n;
  const altura = (s, oit = 4) => { const m = /^([a-gA-G])([#b]?)(-?\d)?$/.exec(s); if (!m) return null; const o = m[3] === undefined ? oit : +m[3]; return { n: 12 * (o + 1) + NOTA[m[1].toLowerCase()] + ACID[m[2]], o }; };
  const FC = f => Math.pow(lim(f, 1, 9) / 9, 1.35);                    // força 1..9 → volume
  const TIPO = { '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 69: [0, 4, 7, 9, 14], m69: [0, 3, 7, 9, 14], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], '7M': [0, 4, 7, 11], m7M: [0, 3, 7, 11], 9: [0, 4, 7, 10, 14], m9: [0, 3, 7, 10, 14], '7M9': [0, 4, 7, 11, 14], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], sus4: [0, 5, 7], sus2: [0, 2, 7], '7sus4': [0, 5, 7, 10], '9sus4': [0, 5, 7, 10, 14], dim: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], '+': [0, 4, 8], '7+': [0, 4, 8, 10], '7b5': [0, 4, 6, 10], '7b9': [0, 4, 7, 10, 13], '7#9': [0, 4, 7, 10, 15], '7#11': [0, 4, 7, 10, 18], 13: [0, 4, 7, 10, 21], 11: [0, 5, 7, 10, 14], m11: [0, 3, 7, 10, 17], '7M#11': [0, 4, 7, 11, 18] };
  const SIN = { maj7: '7M', M7: '7M', maj: '', M: '', maj9: '7M9', min: 'm', '-': 'm', m7M9: 'm7M', '°': 'dim', dim7: 'dim', o: 'dim', 'ø': 'm7b5', m75b: 'm7b5', aug: '+', '#5': '+', '7#5': '7+', '7b13': '7+', sus: 'sus4', 4: 'sus4', '7sus': '7sus4', 74: '7sus4', 79: '9', 713: '13', '7913': '13', m79: 'm9', 2: 'sus2' };
  // cifra → { r (0..11), bx (baixo), iv (notas), ok (notas longas permitidas), b9, s }
  function acorde(s) {
    const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(s.replace('6/9', '69')); if (!m) return null; let q = m[2].replace(/[(),\s]/g, ''); if (SIN[q] !== undefined) q = SIN[q]; const iv = TIPO[q]; if (!iv) return null; const r = md(altura(m[1]).n, 12), S = new Set(iv.map(x => x % 12)), ad = (...a) => a.forEach(x => S.add(x));
    if (S.size < 3) ad(1, 2, 3, 4, 5, 6, 8, 9, 10, 11); else if (S.has(4) && S.has(10)) { if (!S.has(1) && !S.has(3)) ad(2); if (!S.has(8)) ad(9); } else if (S.has(4)) ad(2, 9, 11); else if (S.has(3) && S.has(6)) ad(2, 5, 8); else if (S.has(3)) ad(2, 5, 9, 10); else ad(2, 9);
    return { r, bx: m[3] ? md(altura(m[3]).n, 12) : r, iv, ok: [...S], b9: S.has(1) || S.has(3) && S.has(4), s };
  }
  // corta o texto em compassos e desfaz % (repete o anterior) e *n (n vezes no total)
  const compassos = txt => { const out = []; txt.split('|').forEach(b => { b = b.trim(); if (!b) return; const m = /^(.*?)\s*\*(\d+)$/.exec(b); const c = m ? m[1].trim() || out.pop() : b, n = m ? +m[2] : 1; for (let k = 0; k < n; k++) out.push(c === '%' ? out[out.length - 1] : c); }); return out; };
  function acordes(txt, bar, erro) {
    const out = []; let t = 0; for (const b of compassos(txt)) { const T = b.split(/\s+/).map(x => { const m = /^(.*?)(?::([\d.]+))?$/.exec(x); return [m[1], m[2] ? +m[2] : 0]; }), dado = T.reduce((s, x) => s + x[1], 0), livres = T.filter(x => !x[1]).length, cada = livres ? (bar - dado) / livres : 0; if (livres ? cada <= 0 : Math.abs(dado - bar) > 0.02) erro('acordes: o compasso ' + (t / bar + 1) + ' ("' + b + '") soma ' + dado + ', esperado ' + bar); for (const [s, d] of T) { const a = acorde(s); if (!a) erro('acorde desconhecido "' + s + '" (exemplos: C Am7 F7M G7(b9) Bm7(b5) C/E Bb6 F#dim D7sus4 A5)'); a.t = t; a.d = d || cada; out.push(a); t += a.d; } t = Math.round(t / bar) * bar; } return { ac: out, len: t };
  }
  // notas: devolve { ev, len }
  function notas(txt, bar, erro) {
    const re = /\s*(?:(\|)|(%)|(?:\*(\d+)|@(\d)(?:\.\.(\d):([\d.]+))?|(<)?(?:\[([^\]]*)\]|([a-g][#b]?\d?)|(r))(?::(\d+(?:\.\d+)?)(?:\/(\d+))?)?([!?~>vsqz]*))(?=[\s|<@*%[]|$))/y;
    const ev = []; let t = 0, b0 = 0, bAnt = 0, oit = 4, dur = 4, f0 = 7, rampa = null, pend = null, liga = '', ult = 0, p = 0; const S = txt.trim(), nb = () => Math.floor(b0 / bar + 0.01) + 1, copia = (a, b, em) => { for (const e of ev.filter(e => e.t >= a - 1e-6 && e.t < b - 1e-6)) ev.push(Object.assign({}, e, { t: e.t - a + em })); };
    while (p < S.length) {
      re.lastIndex = p; const m = re.exec(S); if (!m) erro('compasso ' + nb() + ': não entendi "' + S.slice(p, p + 14).trim() + '..."'); p = re.lastIndex;
      if (m[1]) { const s = t - b0; if (s > 0.01 && Math.abs(s / bar - Math.round(s / bar)) * bar > 0.02) erro('compasso ' + nb() + ': soma ' + +s.toFixed(3) + ' passos, esperado ' + bar); if (s > 0.01) { t = Math.round(t / bar) * bar; bAnt = b0; b0 = t; } continue; }
      if (m[2]) { copia(b0 - bar, b0, t); t += bar; pend = null; continue; }
      if (m[3]) { const a = t > b0 + 0.01 ? b0 : bAnt, b = t; if (Math.abs((b - a) / bar - Math.round((b - a) / bar)) > 0.01) erro('compasso ' + nb() + ': soma ' + (b - a) + ' antes do *' + m[3]); for (let k = 1; k < +m[3]; k++) { copia(a, b, t); t += b - a; } bAnt = b0; b0 = Math.round(t / bar) * bar; pend = null; continue; }
      if (m[4]) { if (m[5]) rampa = { a: +m[4], b: +m[5], t, d: +m[6] }; else { f0 = +m[4]; rampa = null; } continue; }
      if (m[11]) dur = +m[11] / (m[12] ? +m[12] : 1); const mk = m[13]; if (m[10]) { t += dur; pend = null; continue; }
      const ns = (m[8] !== undefined ? m[8].trim().split(/\s+/) : [m[9]]).map(x => { const a = altura(x, oit); if (!a) erro('compasso ' + nb() + ': nota desconhecida "' + x + '"'); oit = a.o; return a.n; });
      let f = f0; if (rampa) { f = rampa.a + (rampa.b - rampa.a) * lim((t - rampa.t) / rampa.d, 0, 1); if (t >= rampa.t + rampa.d) { f0 = f = rampa.b; rampa = null; } } if (mk.includes('!')) f = Math.min(9, f + 2); if (mk.includes('?')) f = Math.max(1, f - 3);
      let at; if (pend && pend.length === ns.length) { at = pend; ns.forEach((n, i) => { const e = at[i], o = t - e.t; if (n !== e.fim) { const c = liga === '>' ? Math.min(ult * 0.6, 3) : 0; (e.g = e.g || []).push([o - c, n, c]); } e.d = o + dur; e.fim = n; }); }
      else { at = ns.map(n => ({ t, d: dur, n, f, fim: n })); if (m[7]) at.forEach(e => { e.s = 2; }); ev.push(...at); }
      if (mk.includes('v')) at.forEach(e => { e.vb = 1; }); if (mk.includes('s')) at.forEach(e => { e.st = 1; }); if (mk.includes('q')) at.forEach(e => { e.q = 1; }); if (mk.includes('z')) at.forEach(e => { e.z = 1; });
      ult = dur; t += dur; liga = mk.includes('>') ? '>' : '~'; pend = /[~>]/.test(mk) ? at : null;
    }
    const s = t - b0; if (Math.abs(s / bar - Math.round(s / bar)) * bar > 0.02) erro('compasso ' + nb() + ' (último): soma ' + +s.toFixed(3) + ' passos, esperado ' + bar); return { ev, len: Math.round(t / bar) * bar };
  }
  // padrão em grade: cada sinal vale um passo
  function grade(txt, bar, perm, erro) {
    const out = []; compassos(txt).forEach((b, i, L) => { const c = []; for (const x of b) { if (x === ' ') continue; const u = c[c.length - 1]; if (u && x === '!') u.f = 9; else if (u && x === '?') u.f = 4; else if (u && x === ',') u.o--; else if (u && x === "'") u.o++; else if (perm.includes(x)) c.push({ c: x, f: 7, o: 0 }); else erro('padrão "' + b + '": sinal desconhecido "' + x + '"'); } if (c.length % bar && (L.length > 1 || bar % c.length)) erro('padrão "' + b + '" (compasso ' + (i + 1) + ') tem ' + c.length + ' passos, esperado ' + bar); out.push(...c); }); if (!out.length) erro('padrão vazio'); return out;
  }
  const FT = { x: 7, X: 9, o: 4, r: 6, t: 6 };
  // bateria: nome de levada, objeto { peça: 'x...' } ou lista dos dois; chave numérica troca um compasso, '+8' soma nele
  function bateria(v, n, bar, erro) {
    const base = {}, tr = [], out = []; for (const q of Array.isArray(v) ? v : [v]) { let o = q; if (typeof q === 'string') { o = SOM.levadas[q]; if (!o) erro('levada desconhecida "' + q + '" (existem: ' + Object.keys(SOM.levadas).join(' ') + ')'); } for (const k in o) if (/^\+?\d/.test(k)) { const so = k[0] === '+'; for (const p of k.replace('+', '').split(',')) { const [a, b] = p.split('-').map(Number); for (let c = a; c <= (b || a); c++) if (c <= n) tr.push([c, so, o[k]]); } } else base[k] = o[k]; }
    const fora = new Set(tr.filter(x => !x[1]).map(x => x[0]));
    for (const k in base) { if (!base[k]) continue; if (!P[k]) erro('peça de percussão desconhecida "' + k + '" (existem: ' + Object.keys(P).join(' ') + ')'); const g = grade(base[k], bar, 'xXo.-rt123456789', erro); for (let i = 0; i < n * bar; i++) { const c = g[i % g.length].c; if (c === '.' || c === '-' || fora.has(Math.floor(i / bar) + 1)) continue; const f = FT[c] || +c, m = c === 'r' ? 2 : c === 't' ? 3 : 1; for (let j = 0; j < m; j++) out.push({ pc: k, t: i + j / m, d: 1 / m, f: f + (j === m - 1 && m > 1 ? 1 : 0) }); } }
    for (const [c, , q] of tr) for (const e of bateria(q, 1, bar, erro)) { e.t += (c - 1) * bar; out.push(e); } return out;
  }
  // nota de um acorde pelo grau (1 3 5 7 8 9 e também 2 4 6), a partir da nota-base da trilha
  function grau(a, g, base) { const S = a.iv, tem = (...L) => L.find(x => S.includes(x)), b = base + md(a.bx - base, 12), r = b - md(a.bx - a.r, 12) + (md(a.bx - a.r, 12) ? 12 : 0); switch (g) { case '1': return b; case '2': return r + 2; case '3': return r + (tem(4, 3, 5, 2) || 7); case '4': return r + 5; case '5': return r + (tem(7, 6, 8) || 7); case '6': return r + 9; case '7': return r + (tem(10, 11, 9) || (S.includes(3) ? 10 : 9)); case '8': return b + 12; default: return r + (tem(14, 13, 15) || 14); } }
  // abre o acorde perto da nota central, andando o mínimo possível a partir do anterior
  function abreAcorde(a, q, ant) {
    let iv = [...new Set(a.iv.map(x => x % 12))]; const voz = q.vozes || 4; if (iv.length > voz && iv.includes(7)) iv = iv.filter(x => x !== 7); if (iv.length > voz) iv = iv.filter(x => x !== 0); iv = iv.slice(-voz); const pc = iv.map(x => (a.r + x) % 12), C = [], c0 = q.centro; for (let n = c0 - 14; n <= c0 + 14; n++) if (pc.includes(md(n, 12))) C.push(n);
    let m = null, mc = 1e9; for (let i = 0; i + voz <= C.length; i++) { const v = C.slice(i, i + voz); let c = Math.abs(v.reduce((s, x) => s + x, 0) / voz - c0) * 0.7 + (pc.length - new Set(v.map(x => md(x, 12))).size) * 3; for (let j = 1; j < voz; j++) if (v[j] - v[j - 1] === 1) c += 7; if (ant && ant.length === voz) for (let j = 0; j < voz; j++) c += Math.abs(v[j] - ant[j]) * 0.45; if (c < mc) { mc = c; m = v; } } if (q.aberta && voz > 3) { m = m.slice(); m[voz - 2] -= 12; m.sort((x, y) => x - y); } return m;
  }
  function padrao(txt, len, bar, A, q, erro) {
    const g = grade(txt, bar, 'xXo.-123456789bcm', erro), ev = []; if (!A.length) erro('padrão com "=" precisa dos acordes da seção (ac)'); let j = 0, ant = null, va = null; const em = t => { while (j + 1 < A.length && A[j + 1].t <= t + 0.01) j++; return A[j]; };
    for (let i = 0; i < len; i++) { const c = g[i % g.length]; if (c.c === '.' || c.c === '-') continue; let d = 1; while (i + d < len && g[(i + d) % g.length].c === '-') d++; const a = em(i); if (FT[c.c]) { if (a !== va) { ant = abreAcorde(a, q, ant); va = a; } const v = i & 1 ? ant.slice().reverse() : ant; v.forEach((n, k) => ev.push({ t: i, d, n: n + 12 * c.o, f: c.f !== 7 ? c.f : FT[c.c], o: k * q.rasg })); continue; } let n, st = 0, f = c.f; if (c.c === 'b' || c.c === 'c') { let k = j; while (k < A.length && A[k].t <= i + 0.01) k++; n = grau(A[k] || A[0], '1', q.base) + (c.c === 'b' ? -1 : 1); } else if (c.c === 'm') { n = grau(a, '1', q.base); st = 1; f = Math.min(f, 4); } else n = grau(a, c.c, q.base); ev.push({ t: i, d, n: n + 12 * c.o, f, st: st ? 2 : 0 }); }
    return ev;
  }
  const feitas = new Map(), obras = new Map();
  /* devolve { tr: trilhas, ev: eventos em ordem, sec: seções, ac: acordes, len, volta (passo do laço ou -1), sp (s por passo), seg } */
  function compila(nome) { const M = SOM.musicas[nome]; if (!M) return null; let m = feitas.get(M); while (!m) m = fatia(nome, M); return m; }
  // faz só um pedaço da compilação (uma seção, 1 a 8 ms); devolve a música quando termina. Assim o preparo não derruba quadros
  function fatia(nome, M) { let g = obras.get(M); if (!g) obras.set(M, g = obra(nome, M)); let r; try { r = g.next(); } catch (e) { obras.delete(M); throw e; } if (r.done) obras.delete(M); return r.value; }
  function* obra(nome, M) {
    const er = s => { throw new Error('música "' + nome + '", ' + s); }; if (!(M.bpm > 0)) er('falta o bpm'); if (!M.trilhas || !M.secoes || !M.ordem) er('faltam trilhas, secoes ou ordem');
    const bar = M.compasso || 16, sp = 15 / M.bpm, tr = [], idx = {}, sec = [], ac = [], ev = [], RES = ['n', 'ac', 'tom', 'din', 'de'], rn = rnd(77);
    for (const n in M.trilhas) { const q = M.trilhas[n]; if (RES.includes(n)) er('"' + n + '" não pode ser nome de trilha'); if (q.i === 'bateria') continue; const J = I[q.i]; if (!J) er('trilha ' + n + ': instrumento desconhecido "' + q.i + '" (existem: bateria ' + Object.keys(I).join(' ') + ')'); const c = typeof q.centro === 'string' ? altura(q.centro).n : q.centro, b = typeof q.base === 'string' ? altura(q.base).n : q.base; idx[n] = tr.length; tr.push(Object.assign({}, { nome: n, J, p: false, vol: 0.7, pan: 0, eco: 0.2, a: J.a, d: J.d, s: J.s, r: J.r, vib: J.vib, corte: J.corte, solto: J.solto, porta: J.porta || 0.035, rasg: 0, dobra: 0 }, q, { centro: c || J.centro, base: b || J.base, rasg: (q.rasg || 0) / 1000 })); }
    const S0 = {}, dados = n => { const s = M.secoes[n]; if (!s) er('a ordem pede a seção "' + n + '", que não existe'); return s.de ? Object.assign({}, dados(s.de), s) : s; };
    const secao = n => {
      if (S0[n]) return S0[n]; const s = dados(n), erro = x => er('seção ' + n + ', ' + x), A = s.ac ? acordes(s.ac, bar, erro) : { ac: [], len: 0 }, tm = (s.tom || 0) + (M.tom || 0), out = []; for (const a of A.ac) { a.r = md(a.r + tm, 12); a.bx = md(a.bx + tm, 12); }
      const par = {}; let len = (s.n || 0) * bar || A.len; for (const k in s) { if (RES.includes(k) || !s[k]) continue; const q = M.trilhas[k]; if (!q) erro('trilha "' + k + '" não está em trilhas'); if (q.i === 'bateria') continue; const E = x => erro('trilha ' + k + ', ' + x); par[k] = (Array.isArray(s[k]) ? s[k] : [s[k]]).map(x => (x.trim()[0] === '=' ? x.trim().slice(1) : notas(x, bar, E))); for (const x of par[k]) if (x.len && !s.n && !A.len) len = Math.max(len, x.len); }
      if (!len) erro('diga quantos compassos tem (n)'); if (A.len && len % A.len) erro('os acordes têm ' + A.len / bar + ' compassos, a seção tem ' + len / bar); const Ac = []; for (let t = 0; A.len && t < len; t += A.len) for (const a of A.ac) Ac.push(Object.assign({}, a, { t: a.t + t }));
      const din = t => (Array.isArray(s.din) ? s.din[0] + (s.din[1] - s.din[0]) * t / len : s.din === undefined ? 1 : s.din);
      for (const k in par) for (const x of par[k]) { const q = tr[idx[k]], E = y => erro('trilha ' + k + ', ' + y); let L; if (typeof x === 'string') L = padrao(x, len, bar, Ac, q, E); else { if (!x.len) continue; if (len % x.len) E('tem ' + x.len / bar + ' compassos, a seção tem ' + len / bar); L = []; for (let t = 0; t < len; t += x.len) for (const e of x.ev) L.push(Object.assign({}, e, { t: e.t + t, n: e.n + tm, g: e.g && e.g.map(w => [w[0], w[1] + tm, w[2]]) })); }
        const o8 = 12 * (q.oit || 0); for (const e of L) { e.k = idx[k]; e.n += o8; if (e.g && o8) e.g = e.g.map(w => [w[0], w[1] + o8, w[2]]); e.v = FC(e.f) * din(e.t); e.l = e.st === 2 ? 0.3 : e.st ? Math.min(e.d * 0.42, 1.6) : e.d * q.corte; if (e.z) { for (let c = 0; c < e.d - 0.01; c += 0.5) out.push(Object.assign({}, e, { t: e.t + c, d: 0.5, l: 0.5, z: 0, v: e.v * (c % 1 ? 0.7 : 0.85) })); } else out.push(e); } }
      for (const k in s) { const q = M.trilhas[k]; if (RES.includes(k) || !s[k] || q.i !== 'bateria') continue; for (const e of bateria(s[k], len / bar, bar, x => erro('trilha ' + k + ', ' + x))) { const id = k + '/' + e.pc; if (idx[id] === undefined) { const J = P[e.pc], c = (q.pecas || {})[e.pc] || {}; idx[id] = tr.length; tr.push({ nome: k, i: e.pc, J, p: true, vol: (q.vol === undefined ? 0.7 : q.vol) * (c.vol === undefined ? 1 : c.vol), pan: c.pan === undefined ? J.pan : c.pan, eco: (c.eco === undefined ? J.eco : c.eco) * (q.eco === undefined ? 1 : q.eco), n: 60 + (c.tom || 0), a: 0, s: 1, r: J.r, solto: true, vib: 0, dobra: 0 }); } out.push({ t: e.t, d: e.d, l: e.d, n: tr[idx[id]].n, v: FC(e.f) * din(e.t), k: idx[id] }); } }
      return (S0[n] = { len, ev: out, ac: Ac, tom: tm });
    };
    let t = 0, volta = -1; for (const k of M.ordem.replace(/([[\]])/g, ' $1 ').trim().split(/\s+/)) { if (k === '[') { volta = t; continue; } if (k === ']') continue; if (!S0[k]) { secao(k); yield null; } const s = S0[k]; sec.push({ n: k, t, len: s.len, bar, tom: s.tom }); for (const a of s.ac) ac.push(Object.assign({}, a, { t: a.t + t })); for (const e of s.ev) ev.push(Object.assign({}, e, { t: e.t + t })); t += s.len; }
    if (!t) er('a ordem está vazia'); if (volta >= t) volta = -1; yield null; ev.sort((a, b) => a.t - b.t || a.k - b.k || a.n - b.n); yield null;
    // jogo de cintura: suingue (atrasa os passos ímpares), ginga (samba: adianta o 3º e o 4º passo) e mãos humanas
    const su = M.suingue || 0, gi = M.ginga || 0, hu = M.humano === undefined ? 1 : M.humano; for (const e of ev) { const p = md(Math.floor(e.t + 0.001), 4); e.x = (p & 1 ? su : 0) - gi * [0, 0.03, 0.09, 0.17][p] + hu * rn() * 0.0035 / sp; if (e.x < 0 && e.t < 0.01) e.x = 0; e.v *= 1 + hu * rn() * 0.055; }
    const zs = [], vi = new Set(); for (const e of ev) { const q = tr[e.k], i = zonaDe(q.J, e.n), k = q.i + '/' + i; e.zi = i; if (!vi.has(k)) { vi.add(k); zs.push([q.i, i, e.t]); } }
    const ec = Object.assign({ passos: 3, volta: 0.32, filtro: 3400, vol: 0.5 }, M.eco), m = { nome, M, tr, ev, sec, ac, zs, bar, len: t, volta, sp, seg: t * sp, vol: M.vol === undefined ? 1 : M.vol, eco: ec, interrompe: !!M.interrompe }; m.iv = volta < 0 ? 0 : ev.findIndex(e => e.t >= volta - 1e-6); if (m.iv < 0) er('o trecho que repete está vazio'); feitas.set(M, m); return m;
  }

  // --- melodias em graus da escala (para o tema e para transpor à vontade) ---
  const MODO = { maior: [0, 2, 4, 5, 7, 9, 11], menor: [0, 2, 3, 5, 7, 8, 10], harmonica: [0, 2, 3, 5, 7, 8, 11], dorico: [0, 2, 3, 5, 7, 9, 10], mixolidio: [0, 2, 4, 5, 7, 9, 10], lidio: [0, 2, 4, 6, 7, 9, 11], frigio: [0, 1, 3, 5, 7, 8, 10] };
  const NS = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'], NB = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b'], fx3 = v => String(+v.toFixed(3));
  const nomeNota = (n, sus) => (sus ? NS : NB)[md(n, 12)] + (Math.floor(n / 12) - 1);
  /* SOM.graus("5,:2 1 3 5 | 1':8 r", { tom: 'g4', modo, tempo, compasso, soma }) → texto na notação normal.
     Grau 1 a 7; ' sobe e , desce uma oitava; # e b antes alteram. tempo 2 = dobra os valores, 0.5 = metade */
  SOM.graus = (txt, o = {}) => {
    const T = altura(String(o.tom || 'c5').toLowerCase(), 5), E = MODO[o.modo || 'maior'], tp = o.tempo || 1, bar = o.compasso || 16, sus = [7, 2, 9, 4, 11, 6].includes(md(T.n, 12)), re = /\s*(?:(\|)|(@\d(?:\.\.\d:[\d.]+)?)|(<)?(?:\[([^\]]*)\]|([#b]*[1-7][',]*)|(r))(?::(\d+(?:\.\d+)?)(?:\/(\d+))?)?([!?~>vsqz]*))(?=[\s|<@[]|$)/y, S = txt.trim(), out = []; let p = 0, dur = 4, pos = 0; if (!E) throw new Error('modo desconhecido: ' + o.modo);
    const nt = g => { const m = /^([#b]*)([1-7])([',]*)$/.exec(g); if (!m) throw new Error('grau desconhecido "' + g + '"'); let n = T.n + E[+m[2] - 1] + (o.soma || 0); for (const c of m[1]) n += c === '#' ? 1 : -1; for (const c of m[3]) n += c === "'" ? 12 : -12; return nomeNota(n, m[1] ? m[1][0] === '#' : sus); };
    while (p < S.length) { re.lastIndex = p; const m = re.exec(S); if (!m) throw new Error('graus: não entendi "' + S.slice(p, p + 14) + '"'); p = re.lastIndex; if (m[1]) continue; if (m[2]) { out.push(m[2]); continue; } if (m[7]) dur = +m[7] / (m[8] ? +m[8] : 1); const alt = m[6] ? 'r' : m[4] !== undefined ? '[' + m[4].trim().split(/\s+/).map(nt).join(' ') + ']' : nt(m[5]); let d = dur * tp, pre = m[3] || ''; while (d > 1e-3) { const cabe = bar - pos, q = Math.min(d, cabe); d -= q; pos += q; out.push(pre + alt + ':' + fx3(q) + (d > 1e-3 ? (alt === 'r' ? '' : '~') : m[9])); pre = ''; if (pos > bar - 1e-3) { pos = 0; out.push('|'); } } }
    if (out[out.length - 1] === '|') out.pop(); return out.join(' ');
  };
  const ROM = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 };
  // SOM.cifra('I6 | VI7 | IIm7 V7 | I6', { tom: 'G', tempo }) → 'G6 | E7 | Am7 D7 | G6' (graus sempre contados na escala maior)
  SOM.cifra = (txt, o = {}) => {
    const T = md(altura((o.tom || 'C').replace(/\d/g, '')).n + (o.soma || 0), 12), tp = o.tempo || 1, bar = o.compasso || 16, sus = [7, 2, 9, 4, 11, 6].includes(T), L = []; let t = 0; const ro = s => { const m = /^([#b]?)(VII|VI|IV|V|III|II|I)$/.exec(s); if (!m) throw new Error('grau de acorde desconhecido "' + s + '"'); const n = nomeNota(T + ROM[m[2]] + ACID[m[1]] + 60, m[1] ? m[1] === '#' : sus).replace(/\d/, ''); return n[0].toUpperCase() + n.slice(1); };
    for (const b of compassos(txt)) { const q = b.split(/\s+/).map(x => /^([#b]?(?:VII|VI|IV|V|III|II|I))([^/:]*)(?:\/([#b]?(?:VII|VI|IV|V|III|II|I)))?(?::([\d.]+))?$/.exec(x) || (() => { throw new Error('acorde em grau desconhecido "' + x + '"'); })()), dado = q.reduce((s, m) => s + (+m[4] || 0), 0), n = q.filter(m => !m[4]).length; for (const m of q) { const d = (m[4] ? +m[4] : (bar - dado) / n) * tp; L.push([t, d, ro(m[1]) + m[2] + (m[3] ? '/' + ro(m[3]) : '')]); t += d; } }
    const out = []; for (let b = 0; b < t - 0.01; b += bar) out.push(L.filter(q => q[0] < b + bar - 0.01 && q[0] + q[1] > b + 0.01).map(q => q[2] + ':' + fx3(Math.min(b + bar, q[0] + q[1]) - Math.max(b, q[0]))).join(' ')); return out.join(' | ');
  };

  /* =========================================================
     5. MESA DE SOM E TOCADOR
     Caminho: nota → envelope → posição (pan) → música → cede (abre espaço para efeito muito forte)
     → abafador do duck → mesa → filtro de 32 kHz → limitador suave → saída. O eco de cada música fica
     na própria música e some junto com ela. Os sons contínuos têm um abafador só deles: na pausa o duck
     também os recolhe (mais que a música), senão o motor do carro ficaria roncando atrás do menu.
     ========================================================= */
  let cx = null, G = null, bufs = null, atual = null, vivos = [], fxs = [], lacos = new Set(), pedido = null, guardada = null, abaixo = 1, adiante = 0.16, antes = 0, parado = false, avisos = new Set(), esperam = [], calor = 0, tCalor = 0, cedeAte = 0;
  const A = KA.audio = KA.audio || {}, MAXV = 64, MAXFX = 22, quieto = p => { if (p && p.catch) p.catch(() => {}); };
  const avisa = s => { if (avisos.has(s)) return; avisos.add(s); if (typeof console !== 'undefined' && !root.KA_TEST) console.warn('som: ' + s); };
  const forca = v => Math.pow(lim(v, 0, 1.5), 1.4);                    // controle de volume 0..1 → ganho
  const no = (v, dest) => { const g = cx.createGain(); g.gain.value = v; if (dest) g.connect(dest); return g; };
  const lado = (p, dest) => { if (!cx.createStereoPanner) return no(1, dest); const n = cx.createStereoPanner(); n.pan.value = lim(p, -1, 1); n.connect(dest); return n; };
  const filtro = (t, f, q, dest) => { const n = cx.createBiquadFilter(); n.type = t; n.frequency.value = f; n.Q.value = q; if (dest) n.connect(dest); return n; };
  // limitador: reto até 0,6 e depois dobra de leve, sem nunca passar de 0,93 (a curva cobre sinais até 2,0)
  const CURVA = (() => { const c = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.33 * Math.tanh((a - 0.6) / 0.33)); } return c; })();
  function abre(c) {
    cx = c; bufs = new Map(); const sai = no(A.muted ? 0 : 1, cx.destination), limi = cx.createWaveShaper(); limi.curve = CURVA; limi.connect(sai);
    const pre = no(0.5, limi), lp = filtro('lowpass', 13500, -3, pre), mesa = filtro('highpass', 27, -3, lp); G = { sai, mesa }; G.duck = no(abaixo, mesa); G.cede = no(1, G.duck); G.mus = no(forca(A.vol.music), G.cede); calor = tCalor = cedeAte = 0; G.fx = no(forca(A.vol.sfx), mesa); G.lac = no(abaixo * abaixo, G.fx); antes = cx.currentTime; adiante = 0.16; return cx;
  }
  function fecha() { for (const T of vivos) T.fim(); for (const v of fxs) solta(v); for (const l of lacos) l._fim(); if (G) for (const k in G) try { G[k].disconnect(); } catch (e) { /* já solto */ } cx = G = bufs = atual = pedido = guardada = null; vivos = []; fxs = []; esperam = []; lacos.clear(); A.playing = null; A.ready = false; abaixo = 1; parado = false; }
  // amostra → AudioBuffer (gerada na hora em que é pedida pela primeira vez)
  function monta(k, d, e) { const n = d.length, b = cx.createBuffer(e ? 2 : 1, n, SR); b.getChannelData(0).set(d); if (e) b.getChannelData(1).set(e.length === n ? e : e.subarray(0, n)); bufs.set(k, b); return b; }
  function buf(n, i) { const k = n + '/' + i; let q = bufs.get(k); if (!q) { const z = zona(n, i); q = { z, b: monta(k + '*', z.d, z.e) }; bufs.set(k, q); if (!root.KA_TEST) z.d = z.e = null, prontas.delete(k); } return q; }
  function solta(v) { try { v.s.stop(); } catch (e) { /* já parou */ } v.s.disconnect(); v.g.disconnect(); if (v.x) v.x.disconnect(); }
  function mata(v, t, r = 0.02) { if (v.fim <= t) return; const g = v.g.gain; g.cancelScheduledValues(t); if (t <= v.ta) g.setValueAtTime(v.ta > v.t ? v.v * lim((t - v.t) / (v.ta - v.t), 0, 1) : 0, t); g.setTargetAtTime(0, t, r / 4); v.fim = t + r * 1.8; v.s.stop(v.fim); }
  const limpa = (L, t, f) => { let j = 0; for (let i = 0; i < L.length; i++) { const v = L[i]; if (v.fim < t - 0.04) f(v); else L[j++] = v; } L.length = j; };

  class Tocador {
    constructor(m, passo, fade) {
      this.m = m; this.nome = m.nome; this.k = 1; this.sp = m.sp; this.vz = []; this.gr = {}; this.ca = []; this.des = 0; this.gr0 = passo; this.i = 0; while (this.i < m.ev.length && m.ev[this.i].t < passo - 0.01) this.i++;
      this.fila = m.zs.filter(z => !bufs.has(z[0] + '/' + z[1])); this.t0 = -1; this.pediu = agora(); this.morre = Infinity; this.acaba = Infinity; this.ini = passo; this.fade = fade > 0.2 ? fade : 0;
      const E = m.eco, L = this.nos = [], g = v => { const n = no(v); L.push(n); return n; }; this.sai = g(this.fade ? 0 : m.vol); this.sai.connect(G.mus);
      // eco estéreo com filtro dentro da volta (a marca do console); a cada repetição troca de lado
      this.eco = g(1); const hp = filtro('highpass', 190, -3), dl = this.dl = cx.createDelay(1.6), lp = filtro('lowpass', E.filtro, -3), fb = g(lim(E.volta, 0, 0.8)), wet = g(E.vol); L.push(hp, dl, lp); dl.delayTime.value = this.atraso(); this.eco.connect(hp); hp.connect(dl); dl.connect(lp); lp.connect(wet); wet.connect(this.sai);
      if (cx.createChannelSplitter) { const sp = cx.createChannelSplitter(2), jn = cx.createChannelMerger(2); L.push(sp, jn); lp.connect(sp); sp.connect(jn, 0, 1); sp.connect(jn, 1, 0); jn.connect(fb); } else lp.connect(fb); fb.connect(dl);
    }
    atraso() { const E = this.m.eco; return lim(E.ms ? E.ms / 1000 : E.passos * this.sp, 0.012, 1.5); }
    quando(g) { return this.t0 + (g - this.gr0) * this.sp; }
    pronto() { return !this.fila.length || this.fila[0][2] > this.ini + 6 || agora() - this.pediu > 700; }
    comeca(t) { this.t0 = t; const m = this.m; if (this.fade) { this.sai.gain.setValueAtTime(0, t); this.sai.gain.linearRampToValueAtTime(m.vol, t + this.fade); } }
    tempo(k) { k = lim(k, 0.4, 2.5); if (k === this.k) return; this.k = k; if (this.t0 >= 0) { const h = Math.max(this.ate || this.t0, this.t0), g = this.gr0 + (h - this.t0) / this.sp; this.gr0 = g; this.t0 = h; } this.sp = this.m.sp / k; this.dl.delayTime.setTargetAtTime(this.atraso(), cx.currentTime, 0.12); }
    agenda(now) {
      const m = this.m; if (this.t0 < 0) { if (!this.pronto()) return; this.comeca(now + 0.05); }
      if (this.acaba === Infinity) {
        const e0 = m.ev[this.i]; if (e0) { const at = now + 0.012 - this.quando(e0.t + this.des); if (at > 0.045) this.t0 += at; }      // o jogo engasgou: a música espera em vez de atropelar
        const ate = this.ate = now + adiante; for (let q = 0; q < 4000; q++) { if (this.i >= m.ev.length) { if (m.volta < 0) { this.acaba = this.quando(this.des + m.len) + 2.6; break; } if (this.quando(this.des + m.len) > ate) break; this.des += m.len - m.volta; this.i = m.iv; continue; } const e = m.ev[this.i], g = e.t + this.des; if (this.quando(g - 0.35) > ate) break; this.i++; this.nota(e, Math.max(now + 0.003, this.quando(g + e.x)) + (e.o || 0)); }
      }
      limpa(this.vz, now, solta);
    }
    canal(k) { let c = this.ca[k]; if (c) return c; const q = this.m.tr[k], mk = p => { const n = lado(p, this.sai); this.nos.push(n); if (q.eco > 0) { const e = no(q.eco, this.eco); this.nos.push(e); n.connect(e); } return n; }; return (this.ca[k] = q.dobra ? [mk(lim(q.pan - 0.6, -1, 1)), mk(lim(q.pan + 0.6, -1, 1))] : [mk(q.pan)]); }
    nota(e, t) {
      const q = this.m.tr[e.k]; if (snd.solo && !snd.solo(q)) return; const J = q.J, B = buf(q.i, e.zi), c = this.canal(e.k); if (J.gr) { const a = this.gr[J.gr]; if (a) mata(a, t, 0.016); }
      // limite de vozes: só conta quem ainda soa no instante t; se passar, cala a que já ia acabar (de preferência fraca)
      if (this.vz.length >= MAXV) { const V = this.vz; let n = 0, p = -1; for (let i = 0; i < V.length; i++) { const v = V[i]; if (v.fim <= t) continue; n++; if (p < 0 || v.fim - v.v * 0.4 < V[p].fim - V[p].v * 0.4) p = i; } if (n >= MAXV) { mata(V[p], t, 0.012); snd.cortes++; } }
      let v; if (q.dobra) { this.voz(e, t, q, B, -q.dobra / 2, c[0], 0.72); v = this.voz(e, t + 0.011, q, B, q.dobra / 2, c[1], 0.72); } else v = this.voz(e, t, q, B, 0, c[0], 1); if (J.gr) this.gr[J.gr] = v;
    }
    voz(e, t, q, B, cents, dest, kv) {
      const z = B.z, s = cx.createBufferSource(), g = cx.createGain(), G1 = g.gain, rt = n => Math.pow(2, (n - z.r) / 12 + cents / 1200), pc = q.p, hz = rt(e.n) * (pc ? 1 + ((e.t * 7.31 + e.k * 3.7) % 1 - 0.5) * 0.022 : 1), vol = e.v * q.vol * kv, R = s.playbackRate, sp = this.sp; s.buffer = B.b; R.value = hz;
      const seg = e.l * sp, t1 = t + seg, dura = z.b ? Infinity : B.b.duration / hz; let fim, ta = t; if (z.b) { s.loop = true; s.loopStart = z.a / SR; s.loopEnd = z.b / SR; }
      if (q.a > 0.002) { const a = Math.min(q.a, seg * 0.8); ta = t + a; G1.setValueAtTime(0, t); G1.linearRampToValueAtTime(vol, ta); } else G1.setValueAtTime(vol, t); if (q.d > 0) G1.setTargetAtTime(vol * q.s, ta, q.d / 3);
      const r = e.q ? 0.2 : e.st === 2 ? 0.03 : q.r; if (q.solto && !z.b && !e.st) fim = t + dura; else if (q.solto && z.b && !q.p) { G1.setTargetAtTime(0, t1, q.r / 3); fim = t1 + q.r * 2.2; } else if (t1 + r * 0.3 < t + dura) { G1.setTargetAtTime(0, Math.max(t1, ta), r / 4.6); fim = Math.min(t + dura, Math.max(t1, ta) + r * 1.5); } else fim = t + dura;
      if (e.s) { R.setValueAtTime(rt(e.n - e.s), t); R.exponentialRampToValueAtTime(hz, t + 0.075); }
      if (e.g) { let x = hz; for (const [d, n, w] of e.g) { const a = t + d * sp, b = a + (w ? w * sp : q.porta); R.setValueAtTime(x, a); x = rt(n); R.exponentialRampToValueAtTime(x, b); } } if (e.q) { const x = rt(e.g ? e.fim : e.n); R.setValueAtTime(x, t1 - 0.03); R.exponentialRampToValueAtTime(x * 0.62, t1 + 0.24); }
      let x = null; const vb = e.vb ? Math.max(q.vib, 18) : q.vib; if (vb && !pc && (e.vb || seg > 0.3)) { if (!this.lfo) { this.lfo = cx.createOscillator(); this.lfo.frequency.value = 5.7; this.lfo.start(t); } x = cx.createGain(); x.gain.value = 0; const a = t + (e.vb ? 0.07 : 0.17); x.gain.setValueAtTime(0, a); x.gain.linearRampToValueAtTime(rt(e.g ? e.fim : e.n) * vb * 0.000578, a + 0.22); this.lfo.connect(x); x.connect(R); }
      s.connect(g); g.connect(dest); if (z.solto && z.b) s.start(t, ((e.t * 0.37 + e.n * 0.113) % 1) * (z.b / SR - 0.01)); else s.start(t); if (fim !== t + dura || z.b) s.stop(fim); const v = { s, g, x, fim, t, ta, v: vol }; this.vz.push(v); return v;
    }
    some(f) { if (this.morre < Infinity) return; const now = cx.currentTime; f = Math.max(0.012, f); if (this.t0 < 0) { this.morre = now; return; } const S = this.sai.gain; S.cancelScheduledValues(now); S.setValueAtTime(this.m.vol * (this.fade ? lim((now - this.t0) / this.fade, 0, 1) : 1), now); S.setTargetAtTime(0, now, f / 4); this.morre = now + f * 1.3; }
    fim() { for (const v of this.vz) solta(v); this.vz.length = 0; if (this.lfo) { try { this.lfo.stop(); } catch (e) { /* já parou */ } this.lfo.disconnect(); this.lfo = null; } for (const n of this.nos) n.disconnect(); this.ca = []; }
  }

  // --- efeitos e sons contínuos ---
  const crus = new Map();
  function cru(tipo, n) { const D = SOM[tipo][n]; if (!D) return null; let q = crus.get(D); if (!q) { const r = D.gera(SR); q = Array.isArray(r) ? { d: r[0], e: r[1] } : { d: r }; if (!q.d || !q.d.length) throw new Error('som "' + n + '" vazio'); crus.set(D, q); } return q; }
  function bufDe(tipo, n) { const k = tipo + ':' + n; let b = bufs.get(k); if (!b) { const q = cru(tipo, n); if (!q) return null; b = monta(k, q.d, q.e); if (!root.KA_TEST) crus.delete(SOM[tipo][n]); } return b; }
  const num = (v, d) => (typeof v === 'number' && v === v && Math.abs(v) < 1e6 ? v : d);
  /* MIXAGEM AUTOMÁTICA DOS EFEITOS. peso = potência do trecho mais forte (0,4 s, sem os graves que o ouvido desconta).
     calor = quanto de efeito soou agora há pouco. Poucos sons: nada muda. Muitos ao mesmo tempo (tiroteio da fase 6):
     cada novo entra mais baixo (até uns 7 dB), para a música continuar viva e nada virar chiado no limitador.
     O contrário também: um som muito forte sozinho (GRITO, explosão grande) faz a música ceder por um instante. */
  const ajuda = { vivo: false, pede() {} };                              // o ajudante da seção 6
  const CHEIO = 0.03, FORTE = 0.085, pesos = new WeakMap();
  function pesoDe(b) {
    let p = pesos.get(b); if (p !== undefined) return p; const H = 1600, N = Math.ceil(b.length / H), S = new Float64Array(N + 8), C = b.numberOfChannels; for (let c = 0; c < C; c++) { const d = b.getChannelData(c); let g = 0; for (let i = 0; i < d.length; i += 2) { const x = d[i]; g += (x - g) * 0.045; const y = x - g; S[(i / H) | 0] += y * y * 2; } }
    p = 0; for (let i = 0; i < N; i++) { let s = 0; for (let j = i; j < i + 8; j++) s += S[j]; if (s > p) p = s; } pesos.set(b, p = p / (H * 8) * (C > 1 ? 1 : 2)); return p;
  }
  // devolve o ajuste de volume (0,45 a 1) de um efeito que vai tocar agora com ganho v
  function equilibra(b, v, t, dur) {
    const p = pesoDe(b) * v * v; calor *= Math.exp(-Math.max(0, t - tCalor) / 0.5); tCalor = t; const x = calor / (CHEIO + p), k = Math.max(0.45, 1 / Math.sqrt(1 + x * x * x)), q = p * k * k; calor += q;
    if (q > FORTE && t > cedeAte - 0.15) { const g = G.cede.gain, f = t + Math.min(1.5, dur * 0.65); g.cancelScheduledValues(t); g.setTargetAtTime(Math.max(0.5, Math.sqrt(FORTE / q)), t, 0.02); g.setTargetAtTime(1, f, 0.22); cedeAte = f; } return k;
  }
  class Laco {
    constructor(n, o) { this.n = n; this.o = { vol: num(o.vol, 1), rate: num(o.rate, 1), pan: num(o.pan, 0) }; this.u = null; this.vivo = true; }
    _abre() { if (!this.vivo || this.s || !cx) return; let b; try { b = bufDe('lacos', this.n); } catch (e) { avisa('laço ' + this.n + ': ' + e.message); } if (!b) { avisa('som contínuo sem gravação: ' + this.n); return; } const t = cx.currentTime, D = SOM.lacos[this.n]; this.dv = D.vol === undefined ? 0.5 : D.vol; this.s = cx.createBufferSource(); this.s.buffer = b; this.s.loop = true; this.g = no(0); this.p = lado(this.o.pan, G.lac); this.s.connect(this.g); this.g.connect(this.p); this.s.playbackRate.value = lim(this.o.rate, 0.1, 6); this.g.gain.setValueAtTime(0, t); this.g.gain.setTargetAtTime(this.dv * Math.max(0, this.o.vol), t, 0.035); this.s.start(t); this.u = Object.assign({}, this.o); }
    set(o) { if (!o) return; for (const k of ['vol', 'rate', 'pan']) if (o[k] !== undefined) this.o[k] = num(o[k], this.o[k]); }
    _atualiza(t) { const o = this.o, u = this.u; if (!u) return; if (Math.abs(o.vol - u.vol) > 0.004) { this.g.gain.setTargetAtTime(this.dv * Math.max(0, o.vol), t, 0.03); u.vol = o.vol; } if (Math.abs(o.rate - u.rate) > 0.002) { this.s.playbackRate.setTargetAtTime(lim(o.rate, 0.1, 6), t, 0.03); u.rate = o.rate; } if (this.p.pan && Math.abs(o.pan - u.pan) > 0.01) { this.p.pan.setTargetAtTime(lim(o.pan, -1, 1), t, 0.03); u.pan = o.pan; } }
    stop(f = 0.09) { if (!this.vivo) return; this.vivo = false; if (!this.s) { lacos.delete(this); return; } const t = cx.currentTime; f = num(f, 0.09); this.g.gain.setTargetAtTime(0, t, Math.max(0.004, f / 4)); this.fim = t + f * 1.7; this.s.stop(this.fim); }
    _fim() { if (this.s) { try { this.s.stop(); } catch (e) { /* já parou */ } this.s.disconnect(); this.g.disconnect(); this.p.disconnect(); this.s = null; this.u = null; } }
  }

  // --- a interface do jogo (a mesma de js/core/audio.js) ---
  function inicia(name, o) {
    let m = null; try { m = compila(name); } catch (e) { if (root.KA_TEST && !snd.calado) throw e; avisa(e.message); } const f = num(o.fade, 0.18), era = atual; for (const T of vivos) T.some(f); atual = null; if (!m) { avisa('música sem partitura: ' + name); return; }
    // música que interrompe (alarme): ao voltar, a anterior continua do compasso em que parou
    let p = 0; if (m.interrompe && era && !era.m.interrompe && era.t0 >= 0) { const V = era.m.volta; let g = era.gr0 + (cx.currentTime - era.t0) / era.sp - era.des; if (era.des > 0 && g < V) g += era.m.len - V; /* a agenda já deu a volta, o ouvido ainda não */ guardada = { nome: era.nome, p: Math.max(0, Math.floor(g / era.m.bar) * era.m.bar) }; } else if (guardada && guardada.nome === name && era && era.m.interrompe && !o.restart) { p = Math.min(guardada.p, m.len - m.bar); guardada = null; } else if (!m.interrompe) guardada = null;
    atual = new Tocador(m, Math.max(0, p), num(o.fade, 0)); vivos.push(atual); if (atual.fila.length) ajuda.pede(m, true);
  }
  function efeito(name, o) {
    const D = SOM.sfx[name], t = cx.currentTime; if (!D) { avisa('efeito sem gravação: ' + name); return; } let n = 0, velha = null; for (const v of fxs) if (v.nome === name && v.fim > t) { n++; if (!velha || v.t < velha.t) velha = v; if (t - v.t < 0.016) return; } if (n >= (D.max || 4)) mata(velha, t, 0.012); else if (fxs.length >= MAXFX) mata(fxs.reduce((a, b) => (b.fim < a.fim ? b : a)), t, 0.012);
    let b; try { b = bufDe('sfx', name); } catch (e) { avisa('efeito ' + name + ': ' + e.message); return; } const s = cx.createBufferSource(), g = cx.createGain(), r = lim(num(o.rate, 1) * (D.varia ? 1 + (((t * 977) % 1) - 0.5) * 2 * D.varia : 1), 0.1, 8), pan = lim(num(o.pan, 0), -1, 1); s.buffer = b; s.playbackRate.value = r; const vol = (D.vol === undefined ? 0.5 : D.vol) * lim(num(o.vol, 1), 0, 3); g.gain.value = vol * equilibra(b, vol, t, b.duration / r); s.connect(g); let x = null; if (pan) { x = lado(pan, G.fx); g.connect(x); } else g.connect(G.fx); s.start(t); fxs.push({ s, g, x, nome: name, t, ta: t, v: 1, fim: t + b.duration / r + 0.01 });
  }
  const snd = KA.snd = {
    SR, I, P, solo: null, calado: false, cortes: 0, abre, fecha, zona, zonaDe, altura, acorde, musica: compila, tocando: () => atual,
    // tarefas(nome): lista de funções curtas (quase todas de 1 a 10 ms; as piores, cordas e golpe, perto de 45) que deixam a música pronta; dá para somar ao preload() de uma cena
    tarefas(n) { let m = null; try { m = compila(n); } catch (e) { avisa(e.message); } return m ? m.zs.map(z => () => { if (cx) buf(z[0], z[1]); else zona(z[0], z[1]); }) : []; },
    prepara(n) { for (const f of snd.tarefas(n)) f(); }, esquece: k => prontas.delete(k), fxBuf: n => cru('sfx', n), lacoBuf: n => cru('lacos', n), fxDur: n => { const q = cru('sfx', n); return q ? q.d.length / SR : 0; }, vozes: () => vivos.reduce((s, T) => s + T.vz.length, 0) + fxs.length,
  };
  Object.assign(A, {
    ready: false, playing: null, muted: !!A.muted, vol: A.vol || { music: 0.8, sfx: 0.9 }, log: A.log || null,
    unlock() {
      if (!cx) { const C = root.AudioContext || root.webkitAudioContext; if (!C) return; let c; try { c = new C({ latencyHint: 'interactive' }); } catch (e) { try { c = new C(); } catch (e2) { return; } } abre(c); if (pedido) { const p = pedido; pedido = null; if (A.playing === p[0]) inicia(p[0], p[1]); } for (const l of lacos) l._abre(); }
      if (cx.state !== 'running' && cx.state !== 'closed' && !parado) quieto(cx.resume()); A.ready = cx.state === 'running';
    },
    play(name, o) { o = o || {}; if (this.log) this.log.push('m:' + name); if (!cx) { A.playing = name; pedido = [name, o]; return; } if (A.playing === name && atual && atual.nome === name && !o.restart && cx.currentTime < atual.acaba - 2.6) return; A.playing = name; inicia(name, o); },
    stop(fade = 0.1) { A.playing = null; pedido = null; guardada = null; atual = null; if (cx) for (const T of vivos) T.some(num(fade, 0.1)); },
    sfx(name, o) {
      if (this.log) this.log.push(name); if (!cx || parado) return; if (cx.state !== 'running') { esperam.push([name, o, agora()]); if (esperam.length > 4) esperam.shift(); return; } efeito(name, o || {});
    },
    loop(name, o) { const l = new Laco(name, o || {}); lacos.add(l); if (cx) l._abre(); return l; },
    tempo(k) { if (atual) atual.tempo(num(k, 1)); },
    duck(k) { abaixo = lim(num(k, 1), 0, 1); if (G) { G.duck.gain.setTargetAtTime(abaixo, cx.currentTime, 0.06); G.lac.gain.setTargetAtTime(abaixo * abaixo, cx.currentTime, 0.04); } },
    setVol(o) { Object.assign(A.vol, o); if (G) { G.mus.gain.setTargetAtTime(forca(A.vol.music), cx.currentTime, 0.02); G.fx.gain.setTargetAtTime(forca(A.vol.sfx), cx.currentTime, 0.02); } },
    mute(m) { A.muted = !!m; if (G) G.sai.gain.setTargetAtTime(m ? 0 : 1, cx.currentTime, 0.015); },
    suspend() { parado = true; if (cx) quieto(cx.suspend()); }, resume() { parado = false; if (cx) quieto(cx.resume()); },
    update() {
      if (!cx) return; A.ready = cx.state === 'running'; if (atual && atual.fila.length) {      // no máximo ~3 ms de amostras por quadro; com o ajudante trabalhando, aqui só nasce o que vai soar em 2 s
        const T = atual, F = T.fila, t = agora(), perto = (T.t0 < 0 ? T.ini : T.gr0 + (cx.currentTime - T.t0) / T.sp) + 2 / T.sp; let j = 0; for (const z of F) { if ((prontas.has(z[0] + '/' + z[1]) || !ajuda.vivo || z[2] < perto) && agora() - t < 3) buf(z[0], z[1]); else F[j++] = z; } F.length = j;
      }
      if (cx.state !== 'running') return; if (esperam.length) { const L = esperam; esperam = []; for (const [n, o, t] of L) if (agora() - t < 350) efeito(n, o || {}); } const now = cx.currentTime, vao = now - antes; antes = now; adiante = lim(Math.max(adiante * 0.997, vao * 2.2 + 0.1), 0.16, 0.9);
      for (const T of vivos) { T.agenda(now); if (now >= T.morre || now >= T.acaba) { T.fim(); T.foi = true; if (atual === T) { atual = null; A.playing = null; } } } if (vivos.some(T => T.foi)) vivos = vivos.filter(T => !T.foi);
      limpa(fxs, now, solta); for (const l of lacos) { if (!l.vivo && l.s && now > l.fim + 0.05) { l._fim(); lacos.delete(l); } else if (l.vivo) l._atualiza(now); }
    },
  });
  /* cinto de segurança: 'interrupted' do iPhone e abas que voltam sozinhas são resolvidos no próximo toque (unlock) */

  /* =========================================================
     6. AJUDANTE: adianta o serviço, para nenhuma música travar o jogo ao entrar
     Assim que a página abre, as partituras são compiladas em fatias de poucos ms e um Worker (outro núcleo do
     computador, feito deste mesmo código, sem carregar arquivo: serve em file://) gera as amostras na ordem do jogo.
     A música pedida agora passa na frente da fila. Se o navegador recusar o Worker, as amostras nascem aqui
     mesmo, uma por vez, até o primeiro toque; o que faltar nasce aos poucos no update().
     ========================================================= */
  if (root.document && root.setTimeout && (root.AudioContext || root.webkitAudioContext) && !root.KA_TEST) {
    const ORDEM = ['titulo', 'abertura', 'cartao', 'tensao', 'fase1', 'chefe', 'vitoria', 'resultado', 'gameover', 'calma', 'fase2', 'fase3', 'fase4', 'alerta', 'fase5', 'fase6', 'fase7', 'final1', 'final2', 'final', 'creditos'], pedidas = new Set(), vieram = new Set(), ruins = new Set(), ch = z => z[0] + '/' + z[1]; let w = null, url = null, tudo = false;
    // sem ajudante: enquanto ninguém tocou em nada (tela parada esperando o jogador), as amostras nascem aqui mesmo, uma por vez
    const resta = [], sozinho = () => { if (ajuda.vivo || cx) return false; let z; do z = resta.shift(); while (z && prontas.has(ch(z))); if (z) zona(z[0], z[1]); return !!z; };
    const fim = () => { ajuda.vivo = false; if (w) w.terminate(); w = null; if (url) root.URL.revokeObjectURL(url); url = null; if (tudo) root.setTimeout(passo, 20); }, confere = () => { if (tudo && vieram.size >= pedidas.size) fim(); };
    ajuda.pede = (m, ja) => { if (!w) return; const L = m.zs.filter(z => { const k = ch(z); return !vieram.has(k) && !prontas.has(k) && !(bufs && bufs.has(k)) && (ja || !pedidas.has(k)); }); for (const z of L) pedidas.add(ch(z)); if (L.length) w.postMessage([L.map(z => [z[0], z[1]]), ja]); };
    const fala = "const feito = new Set(), ch = z => z[0] + '/' + z[1]; let F = [], anda = false; const passo = () => { const z = F.shift(); if (!z) { anda = false; return; } const k = ch(z); if (!feito.has(k)) { feito.add(k); const q = KA.snd.zona(z[0], z[1]); KA.snd.esquece(k); postMessage([k, q], q.e ? [q.d.buffer, q.e.buffer] : [q.d.buffer]); } setTimeout(passo, 0); }; self.onmessage = e => { const L = e.data[0], S = new Set(L.map(ch)); F = e.data[1] ? L.concat(F.filter(z => !S.has(ch(z)))) : F.concat(L); if (!anda) { anda = true; passo(); } };";
    if (root.Worker && root.Blob && root.URL && root.URL.createObjectURL) try {
      url = root.URL.createObjectURL(new root.Blob(["'use strict';\n(" + fabrica + ')(self);\nconst KA = self.KA;\n' + fala], { type: 'text/javascript' })); w = new root.Worker(url); ajuda.vivo = true;
      w.onmessage = e => { const [k, z] = e.data; vieram.add(k); if (!prontas.has(k) && !(bufs && bufs.has(k))) prontas.set(k, z); confere(); }; w.onerror = e => { if (e && e.preventDefault) e.preventDefault(); fim(); };
    } catch (e) { fim(); }
    function passo() {
      if (root.document.readyState === 'loading') { root.setTimeout(passo, 120); return; } if (sozinho()) { root.setTimeout(passo, 12); return; } const n = ORDEM.find(q => SOM.musicas[q] && !feitas.has(SOM.musicas[q]) && !ruins.has(q)); if (!n) { tudo = true; if (ajuda.vivo) confere(); return; }
      let m = null; try { m = fatia(n, SOM.musicas[n]); } catch (e) { ruins.add(n); avisa(e.message); } if (m) { resta.push(...m.zs); ajuda.pede(m, false); } root.setTimeout(passo, 25);
    }
    root.setTimeout(passo, 60);
  }
})(typeof window !== 'undefined' ? window : globalThis);
