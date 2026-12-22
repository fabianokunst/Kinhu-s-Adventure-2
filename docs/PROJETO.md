# Kinhu's Adventure 2 — guia do projeto

Jogo de navegador, sem dependências e sem build: abrir `index.html` com dois cliques já roda (`file://`).
Tudo é desenhado e tocado por código, no espírito do Super Nintendo — só que melhor.
**É um jogo isolado**: não continua nem cita o primeiro Kinhu's Adventure.

## 1. História (cânone)

Segunda-feira, 08:50. Kinhu trabalha de casa há três anos, de pijama, com a vira-lata caramelo **Farofa** roncando ao lado.
**PLIM!** E-mail do **SR. CATRACA, Diretor de Presença** da **TRAMPO S.A.**: *"FIM DO HOME OFFICE. A partir de HOJE o trabalho é 100% presencial. Esteja no escritório às 10h. Atrasos serão CATRACADOS."* Kinhu grita **NÃÃÃO!** e a aventura começa.

| # | Hora | Fase | O que acontece |
|---|------|------|----------------|
| 1 | 08:52 | HOME, DOCE HOME | De pijama e chinelo, atravessa a própria casa: acha a calça jeans, persegue a Farofa (que roubou o crachá) e derrota o robô aspirador que engoliu a chave do carro. |
| 2 | 09:17 | TRÂNSITO DO CAOS | Dirige o velho **POSSANTE** com a Farofa de carona e disputa com a limusine do Sr. Catraca a ÚLTIMA VAGA. |
| 3 | 09:41 | CORRE QUE O PONTO FECHA! | Elevador quebrado: corre pelos corredores, foge da bola de papelada, vence a impressora e bate o ponto às 09:59:59. |
| 4 | 12:07 | OPERAÇÃO COXINHA | Refeitório "só para quem bateu a META". Invade a cozinha e rouba o almoço. **Dona Neide** o pega... e vira aliada: conta que alguém trocou o café da empresa por DESCAFEINADO e dá a ele a **garrafa térmica de café de verdade**. |
| 5 | 13:58 | SONO PÓS-ALMOÇO | Sem cafeína, todo mundo virou zumbi de sono. Acorda os colegas a cafezadas. Chefe: o Coordenador Sonâmbulo. |
| 6 | 15:30 | A REUNIÃO QUE PODIA SER UM E-MAIL | É sugado pelo projetor para a Dimensão dos Slides e salva **Dona Vera**, a presidente, presa há 3 anos numa reunião que nunca acaba. Ela: *"Fim do home office? Eu nunca assinei isso!"* |
| 7 | 17:02 | A TORRE DA DIRETORIA | Catracas travam os elevadores: sobe por fora do prédio, com a papelada subindo atrás. |
| 8 | 17:51 | HORA EXTRA: SR. CATRACA | O vilão é a velha **catraca da portaria**, que ganhou vida: ela se alimenta de pontos batidos e passou fome com o home office. Vira o **CATRACATRON 9000**. Às 18:00 em ponto o expediente acaba, a Farofa rouba o crachá-mestre e o GRITO final do Kinhu encerra o assunto. |

Final: Dona Vera libera o home office para sempre; Sr. Catraca acha sua vocação girando na entrada de um parque, onde todo mundo passa feliz. Kinhu volta para casa no pôr do sol. Pós-créditos: PLIM! "Happy hour PRESENCIAL OBRIGATÓRIO" → NÃÃÃO!

**Elenco** (`KA.cast`, chaves): `kinhu`, `farofa` (cadela, late), `bia` (Bia do TI, ajuda pelo rádio), `ademir` (Seu Ademir, porteiro: "Achei que tu era só uma foto de perfil!"), `neide` (Dona Neide, cozinheira), `vera` (Dona Vera, presidente), `cida` (Cida do RH), `junior` (o estagiário), `chefe` (o Coordenador), `catraca` (Sr. Catraca), `sistema` (terminal).

**Tom**: humor de escritório brasileiro, leve, sem palavrão, sem ofender ninguém, sem marca/empresa/pessoa real. Frases curtas. Português correto e com acentos. Nada de emoji (a fonte não tem).

**Piadas recorrentes**: o relógio da história; "podia ser um e-mail"; o GRITO do Kinhu; vale-refeição como moeda; relógio de ponto como checkpoint; chinelo como arma; pão de queijo cura.

## 2. Arquitetura

- Scripts clássicos (nada de `import`), um global só: **`KA`**. Cada arquivo é `(function (root) { const KA = root.KA; ... })(typeof window !== 'undefined' ? window : globalThis);`
- Tela interna **384×216** (`KA.W`, `KA.H`), 60 atualizações por segundo, tudo em software num `Uint32Array` (`KA.gfx.fb`). Nada de canvas/DOM nas cenas: elas rodam também em Node, sem navegador.
- `js/core/` motor · `js/art/` personagens e itens · `js/audio/` som · `js/scenes/` cenas · `tools/` testes · `docs/`.
- Cada fase tem **dois arquivos**: `js/scenes/faseN-arte.js` (sprites, texturas, fundos: `KA.art.def`) e `js/scenes/faseN.js` (lógica). Os dois já estão no `index.html`.
- **Não altere arquivos de outras fases nem de `js/core`, `js/art`.** Se achar um defeito no motor, contorne na sua fase e relate no fim.
- Sorteio: use `KA.U.rng(semente)`; não use `Math.random()` na lógica (os testes precisam repetir o resultado).

### Cena

```js
KA.scene('fase1', {
  pausable: true,
  preload() { return [...KA.heroTasks('kinhu'), ...KA.item.preload(), ...KA.art.preload(['f1:quarto', 'f1:chefe'])]; }, // funções curtas (< 60 ms cada)
  init(o) { /* monta TUDO do zero. o.cp = dados do último checkpoint (ou null); o.retry = voltou da morte */ },
  update() {}, draw(g) {},
  focus() { return [xTela, yTela]; },      // centro da íris nas transições (normalmente o Kinhu)
  exit() {},                                // pare sons contínuos aqui
  bot() { return { right: true, a: true }; } // robô que TERMINA a fase sozinho
});
KA.phases[0].figs = [{ nome: 'O PIJAMA', desc: 'Uniforme oficial por três anos.' }, ...3];
KA.art.def('fig:0:0', () => bmp56x64);      // arte de cada figurinha do álbum (índice da fase, 0..2)
```

Durante diálogo modal, pausa e "hitstop" o `update()` da cena não roda (o `draw()` sim). Botão apertado durante o hitstop não se perde: `I.pressed` responde no primeiro tick em que a cena volta a rodar. Tremida e clarão continuam apagando durante o diálogo.

### KA.game (regras gerais)

| uso | efeito |
|---|---|
| `G.diff` / `G.by(facil, medio, dificil)` | 0 ESTAGIÁRIO, 1 PLENO, 2 SÊNIOR |
| `G.damage(n)` → `true` se morreu | tira corações, som, tremida, +12 estresse. **O `KA.Hero` já chama isso**; nas outras fases você chama, dá invencibilidade temporária (≈90 ticks piscando) e, se morreu, anima a derrota e chama `G.die()` |
| `G.die()` | gasta uma vida e recomeça a cena no checkpoint (ou game over) |
| `G.heal(n)`, `G.coin(n, x, y)`, `G.score(n, x, y)`, `G.life(x, y)` | itens (x, y no mesmo sistema de `KA.fx`) |
| `G.stats.coinsTotal = N` | total de vales da fase (conta para a nota); `G.stats.kills++` ao derrotar |
| `G.addStress(n)` / `G.stress` (0..100) | enche o medidor do GRITO: derrotar inimigo +8 a +15, tomar dano +12 (automático) |
| `if (I.pressed('c') && G.scream(xTela, yTela)) {...}` | gasta o medidor cheio; você aplica o efeito (atordoa/derrota tudo que está na tela) |
| `G.hasSticker(i)`, `G.sticker(i)` | figurinhas (3 por fase; se já tem, mostre meio transparente e dê pontos) |
| `G.checkpoint({ ...json pequeno })` | salva o ponto de volta |
| `G.clearing = true` | trava dano e cronômetro (use quando começar a animação de vitória) |
| `G.phaseClear()` | fim da fase → cartão de ponto com a nota |
| `G.stats.time` | ticks de jogo na fase; `G.clock()` = hora da história "09:03" |
| `G.trans` | não nulo durante transições |

### Entrada — `KA.input` (I)

`I.down(a)`, `I.pressed(a)`, `I.released(a)`, `I.axisX()`, `I.axisY()`, `I.held[a]` (ticks). Ações: `left right up down a b c l r start`; para primeira pessoa também `sl sr` (andar de lado: A/D, Q/E) e `tl tr` (girar: setas). `I.label('a')` = nome do botão no aparelho em uso (use nas dicas). O robô devolve um objeto com essas mesmas ações.

### Desenho — `KA.gfx` (parâmetro `g` do `draw`)

- `g.spr(bmp, x, y, flip)` · `g.sprEx(bmp, x, y, { s, sx, sy, rot, flip, flipY, alpha, blend: 'add'|'sub', tint: [cor, k], mono: cor, zbuf, z })` — a âncora do Bmp cai em x, y.
- `g.quad(bmp, [[x,y] sup-esq, sup-dir, inf-dir, inf-esq], { alpha, blend, tint })` — imagem em perspectiva.
- `g.layer(bmp, rolagemX, y, { line: (linhaTela, linhaBmp) => desloc, alpha, blend, h, wrapY, sy, noWrap })` — camada que repete na horizontal, com parallax por linha. `bmp.opaque = true` deixa muito mais rápido quando não há transparência.
- **Mode 7**: `tex = g.tex(bmp)` (lados potência de 2; gera mipmaps), `cam = g.cam7({ x, y, z, ang, hor, f })`, `g.mode7(tex, cam, { y0, y1, ceil, ceilZ, wrap, out, outTex, scale, fog: { c, near, far, max }, shade })`; `cam.project(x, y, z)` → `{ x, y, s, d }` ou `null` (para desenhar sprites sobre o plano), `cam.ground(sx, sy)`.
- `g.rotozoom(bmp, { cx, cy, ang, zoom, sx, sy, wrap, alpha })` — plano que gira e escala na tela toda.
- Formas: `rect(x,y,w,h,c,alpha)`, `rectBlend`, `frame`, `line`, `disc(cx,cy,r,c,{alpha,blend,dither})`, `oval`, `ring(cx,cy,r,esp,c,alpha)`, `poly(pts, c, { c2, t, alpha, blend })`, `gradV(y0, y1, cores)`, `px`.
- Tela inteira: `mosaic(n)`, `fade(k, cor)`, `colorMath(cor, 'add'|'sub', k, y0, y1)`, `lightV([[y, cor, k], ...], 'add')`, `wave(amp, freq, fase, y0, y1)`, `iris`, `irisShape`, `darkness(k, [{ x, y, r, i, c }])`, `speedLines(cx, cy, r0, n, cor, semente, alpha)`, `snapshot()`, `put(bmp)`, `clip(x, y, w, h)` / `clip()`.
- Texto: `g.text(s, x, y, cor, { align, outline: true, shadow, scale, hi, max, wave, t, alpha })` (`*trecho*` destaca), `g.para(s, x, y, largura, cor)`, `KA.font.width/wrap`. Letras gigantes: `KA.ui.big('TEXTO', { h, th, fill: [...], ext: [...], wob, lw, line })` → Bmp com cache.

### Bitmaps — `new KA.Bmp(w, h, ox, oy)`

`Bmp.rows(linhas, paleta)`, `fill rect frame bevel roundRect line ellipse ball ring poly gradV paint speckle outline paste flipX flipY rot90 crop trim scale swap swapRamp tint mono pad anchor feet center clone text(s, x, y, cor, {align, scale, outline})`. Cor = `'#rrggbb'` ou inteiro; quase toda forma aceita função `(x, y) => cor`.

Cores: `KA.C.ramp('#base', n)` cria rampa escura→clara com desvio de matiz (sombra fria, luz quente); `C.mix`; `KA.D.pick(rampa, t, x, y)` escolhe tom com pontilhado; `KA.PAL` paletas do projeto; `U.noise/fbm(x, y, ..., periodo)` para texturas que emendam.

### Modelo 3D → sprite (estilo Donkey Kong Country) — `KA.Model`

```js
const bmp = KA.photo(m => {                       // ou KA.turn(fn, 16, opts) → 16 rotações
  m.box(0, 8, 0, 30, 10, 14, KA.mat('#d04030', { gloss: .3 }));   // x, y, z (centro), w, h, d
  m.part().ball(0, 16, 0, [8, 6, 7], KA.mat('#88c0f0'));          // part() = nova peça (gera linha interna)
  m.limb(-8, 4, 6, -8, 4, 9, 3, 3, KA.mat(KA.PAL.metal));         // cápsula de a até b, raios ra, rb
  m.cyl(0, 0, 0, 5, 3, 'x', KA.mat('#222230')); m.prism([[z, y], ...], x0, x1, mat, { smooth: true });
}, { w: 64, h: 48, s: 1, yaw: 62, pitch: 10 });   // âncora padrão: meio da base
```
Eixos: x direita, y cima, z para o observador. `yaw` 0 = de frente, 90 = virado para a direita, 180 = costas. `pitch` > 0 = visto de cima. Tudo em graus. `KA.mat(corOuRampa, { gloss, shine, amb, dither, flat, prio, noLine })`. `paint` nas formas troca o material por região. **Prefira isto para personagens, veículos, máquinas e chefes**: o resultado é o padrão visual do jogo.

### Gente

- `KA.look`: `kinhu`, `pijama`, `chinelo` (jeans + chinelo), `cafe` (turbinado), `terno`, `bia`, `ademir`, `neide`, `vera`, `cida`, `junior`, `chefe`, `catraca`, `colega(n)` (gente genérica, determinística), `zumbi(n)`.
- `ator = KA.actor(look, { s, w, h, oy, pitch, anims, mod })`; `ator.get('run', t 0..1, yaw, { face, pose })`, `ator.at('run', tick, yaw)`, `ator.tasks(['run','idle'], [yaws])` (pré-carga). Altura do Kinhu ≈ 37·s px. Animações: `idle walk run sprint jump fall land duck slide skid throw airthrow hurt scream cheer win climb push sneak carry hold sit type drink drive fly sleep zombie talk angry point lie`. Pode criar outras em `anims` (veja `js/art/anim.js`).
- `KA.dog.get/at('idle|walk|run|sit|bark|sleep|happy', t, yaw, { badge, s })`.
- `KA.portrait('bia', 'feliz', falando, tamanho)`; emoções: `normal feliz fala susto grito bravo triste sono malandro serio tonto pensa`.
- Cada sprite custa ~3 a 10 ms para gerar: gere na pré-carga, com poucos ângulos e quadros.

### Plataforma 2D (fases de lado) — `KA.plat`, `KA.TileMap`, `KA.Cam`, `KA.Hero`, `KA.Chinelo`

`hero = new KA.Hero(world, x, y, { look, maxShots })`; `hero.update(); hero.draw(g, cam)`; `hero.hurt(deX, dano)`; `hero.bounce()`; `hero.lock = true; hero.auto = { right: true }` (roteiros); `for (const s of hero.shots) if (s.hits(inimigo)) { ...; s.mark(inimigo); }`. `world.solids(x0, y0, x1, y1)` devolve retângulos `{ x, y, w, h, one, dx, dy, ice, belt, bounce }`. `KA.plat.move(world, corpo)` serve para inimigos (corpo: `x` centro, `y` pés, `w`, `h`, `vx`, `vy`). Pulo do Kinhu: ≈ 5 blocos de 16 px parado, ≈ 6 correndo; vão correndo ≈ 9 blocos.

### Polígonos estilo SuperFX — `KA.P3`

`P3.begin({ x, y, z, yaw, pitch, roll, f }, { fog: { c, near, far }, light })` limpa o z-buffer; `P3.mesh(malha, { x, y, z, yaw, pitch, roll, s }, { glow, flash: [cor, k], recolor })`; `P3.poly(pts, cor, { two, glow })`; `P3.sprite(bmp, x, y, z, alturaMundo, { alpha, tint })`; `P3.line(a, b, cor, esp)`; `P3.project(x, y, z)`. Malhas: `P3.box(w,h,d,cores)`, `cyl`, `ball`, `pie(r, h, a0, a1, cor)`, `extrude`, `word('META', px, prof, cor)`, `join([[malha, x, y, z, {yaw...}], ...])`. x direita, y cima, z para longe. Radianos.

### Efeitos — `KA.fx`

`burst(x, y, { n, spd, up, g, life, size, cols, kind, add, scr })`, `dust`, `smoke`, `spark`, `ring`, `text(x, y, '+100')`, `toss(bmp, x, y, { vs })` (inimigo derrotado voa girando), `confetti`, `add({...})`, `shake(amp, ticks)`, `hitstop(n)`, `flash(cor, ticks, k)`. A cena desenha com `KA.fx.draw(g, camX, camY)`; em 3D use partículas com `z` e `KA.fx.draw3(g, p => projecao)`.

### Interface — `KA.ui`

- `KA.ui.say([['kinhu', 'susto', 'Texto com *destaque*.'], { who, emo, text, sfx, shake, music, top }], { id: 'f1-inicio', done: fn, top, live })` — modal; com `id` só aparece uma vez por partida (não repete ao morrer).
- `KA.ui.radio('bia', 'Dica rápida.', { id, emo, y })` — não para o jogo. A caixa desvia do Kinhu sozinha (sobe ou desce) quando ele é um `KA.Hero`; quem desenha o Kinhu de outro jeito pode avisar a cada quadro com `KA.ui.heroi = { x, y, q: KA.ui.q }` (x, y = pés dele na tela).
- `KA.ui.banner('CHEFE!', { kind: 'zoom'|'slam'|'slide'|'spin', sub, t, y, h })`, `KA.ui.toast(...)`.
- `KA.ui.hud(g, { stress: true, weapon: { icon, n }, bar: { label, v, max, c }, boss: { name, hp, max, y }, clock, hearts, vales, score, figs })` — chame no fim do `draw` (a tremida de tela é aplicada nele). O topo da tela (y < 38) é do HUD. `boss.y` muda a altura da barra do chefe (padrão: rodapé).
- `KA.ui.box(g, x, y, w, h, 'azul'|'papel'|'escuro'|'verde'|'vermelho'|'branco')`, `KA.ui.key(g, 'Z', x, y)`.

### Roteiros

`const r = KA.co(function* () { hero.lock = true; yield 30; KA.ui.say([...]); yield 1; yield* KA.tween(40, t => { cam.x = t * 100; }, 'outCubic'); yield () => hero.ground; });` e `r.update()` a cada tick.

### Som — `KA.audio`

`play('fase1')`, `stop(fade)`, `sfx('coin', { vol, rate, pan })`, `const m = loop('engine', { vol, rate }); m.set({ rate }); m.stop()`, `tempo(1.2)`. Só use nomes de `KA.MUS`, `KA.SFX`, `KA.LOOPS` (`js/core/audio.js`). A música da fase começa no `init`.

## 3. Direção de arte

- 16 bits "caro": formas arredondadas, luz do alto à esquerda, **contorno escuro colorido**, rampas de 4 a 6 tons com desvio de matiz, pontilhado (dither) nas transições, brilho pontual. Nada de retângulo chapado, cinza puro ou preto puro em objeto.
- Cada trecho da fase tem paleta própria e identidade. O fundo tem menos contraste e saturação que o que é jogável. Perigo é quente/vermelho; ajuda é dourada/verde.
- Vida em tudo: poeira, vapor, luz piscando devagar, bandeiras, gente ao fundo, sombras no chão.
- Efeitos do SNES são o tempero principal do jogo: Mode 7, escala, rotação, parallax por linha, transparência aditiva, ondas, mosaico, HDMA, luzes. Cada fase usa vários, com propósito.
- Leitura em primeiro lugar: em qualquer foto dá para achar o Kinhu, o perigo e o caminho em um segundo.
- Nada de estrobo (clarões repetidos): um pulso suave por vez.

## 4. Critérios de aceitação de uma fase

1. `node tools/play.js faseN` termina com **"fase concluída"** em PLENO, com o robô jogando de verdade (sem `--god`), sem erro e sem `sons_desconhecidos`; também conclui em `--diff 0` e `--diff 2` (nesta pode usar `--infinite`).
2. Desempenho nesta máquina: desenho+lógica com média < 6 ms e p99 < 12 ms; `carga_ms` total < 3000.
3. Duração para uma pessoa jogando a primeira vez: 3 a 6 minutos. Ritmo variado: a cada ~30 s surge algo novo (mecânica, inimigo, cenário, evento).
4. Começo que ensina jogando, dificuldade crescente, pelo menos 2 checkpoints (testados com `--cp`), 3 figurinhas escondidas de verdade, ~60 a 120 vales, chefe ou clímax com 3 padrões e telegrafia clara.
5. Morrer e voltar funciona de qualquer ponto; nunca dá para ficar preso; nenhum dano sem aviso visível.
6. Fotos conferidas (`--every 200 --sheet`, `--shots ... --up 3`): nada cortado, sobreposto ao HUD, ilegível ou com cara de provisório.
7. Textos revisados; tudo em português.

## 5. Ferramentas

```
node tools/play.js fase1                               joga a fase com o robô e mostra o resumo
node tools/play.js fase1 --every 240 --sheet --out DIR folhas de contato (várias fotos numa imagem)
node tools/play.js fase1 --shots 300,900 --up 3        fotos ampliadas de ticks específicos
node tools/play.js fase1 --cp '{"x":900}' --t 1200     começa de um checkpoint
node tools/play.js fase1 --keys "0:right;60:right,a"   roteiro de botões   (--idle = parado)
node tools/play.js fase1 --nodraw --infinite --diff 2  só a lógica, bem rápido
node tools/play.js fase1 --macaco 7 --nodraw --god     aperta botões ao acaso (acha travamento e exceção)
node tools/play.js fase1 --atraso 10                   o robô reage 10 ticks atrasado, como gente
node tools/jornada.js                                  joga o JOGO INTEIRO (--de 3 --ate 5 = só um trecho; --diff 2 = Sênior)
node tools/confere.js 1 4                              bateria de provas das fases (3 dificuldades, reflexo lento, botões ao acaso)
node tools/bundle.js                                   gera dist/kinhus-adventure-2.html
```
Em scripts próprios: `const E = require('./tools/env.js'), KA = E.boot(); E.savePng(arquivo, bmp, ampliacao); E.sheet(KA, [bmps], { cols })` e `require('./tools/play.js').run({ scene, t, onTick(KA, k) {} })`.
