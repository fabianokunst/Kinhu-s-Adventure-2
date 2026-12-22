# Projeto detalhado das fases

Cada fase tem câmera e jogabilidade próprias. O que está aqui é o mínimo; surpreenda para melhor.
As cenas entre as fases (garagem, portaria, refeitório fechado, elevador travado etc.) ficam em `js/scenes/cuts.js`; cada fase só cuida do que acontece **dentro** dela, do começo ao fim.

---

## Fase 1 — HOME, DOCE HOME (plataforma de lado)

**Câmera/estilo**: plataforma 2D com `KA.Hero`. A casa vista como um mundo: móveis são plataformas.
**Começo**: Kinhu de `pijama`, no quarto-escritório. Fala curta. Bia avisa pelo rádio que faltam CALÇA, CRACHÁ e CHAVE (mostre os 3 itens no HUD ou num cantinho, acendendo quando pega).
**Trechos** (cada um com fundo, paleta e mecânica próprios; ~45 a 60 blocos de largura cada):
1. **Quarto-escritório** (manhã azul-dourada pela persiana): ensina andar, pular, chinelada, correr. Caixas de encomenda que quebram, cama elástica (colchão), prateleiras. Inimigos: bolas de poeira que pulam, **despertador** que corre e solta ondas de som.
2. **Closet/corredor**: roupas penduradas balançando, **meias-cobra**, gavetas que abrem e fecham como plataformas. No fim, a **CALÇA JEANS**: transformação com giro/escala e música de poder (`hero.look = 'kinhu'`; antes disso, sem calça, ele corre um pouco mais devagar ou não corre: a calça libera o CORRER ou aumenta a velocidade).
3. **Máquina de lavar gigante** (o trecho "uau"): Farofa pula dentro com o crachá e Kinhu cai atrás. Por dentro, o **tambor gira** (rotozoom do fundo inteiro, estilo sala giratória do Castlevania IV): plataformas giram em volta do centro, espuma, bolhas que carregam o Kinhu para cima, água subindo, meias perdidas.
4. **Cozinha de casa**: fogão com bocas que acendem em ritmo, panela de pressão que lança vapor (elevador), torneira pingando, geladeira; **pernilongos** que vêm do fundo crescendo (escala) e **boletos voadores** em bando.
5. **Sala/quintal**: perseguição à Farofa (ela corre à frente, para, olha, foge; no fim entrega o crachá em troca de um biscoito — cena fofa). Sofá trampolim, varal, mangueira de jardim, galinha do vizinho.
6. **Garagem — chefe ASPIRO-3000**: robô aspirador gigante que engoliu a CHAVE. Padrões: (a) corre e bate na parede girando; (b) aspira (puxa o Kinhu com vento e partículas; dá para tacar chinelo na boca aberta = dano dobrado); (c) pula para o **fundo do cenário**, encolhe, mira e volta **em direção à tela** crescendo (escala) até cair na arena; com menos vida, solta mini-robôs. Explode em peças e a chave cai girando.
**Final**: pega a chave, Farofa pula no colo/late, porta da garagem abre com luz do dia.

---

## Fase 2 — TRÂNSITO DO CAOS (direção em Mode 7)

**Câmera/estilo**: atrás do carro, chão em Mode 7 de verdade (direção livre, como Super Mario Kart/F-Zero), objetos em sprites com escala.
**Carro**: o **POSSANTE**, carrinho velho, redondinho, cor creme/azul com ferrugem e porta de outra cor (sem marca). Modelado em `KA.Model`, 16+ ângulos ou só os vistos por trás com inclinação nas curvas, quique da suspensão, fumaça, faróis, **Kinhu careca visível ao volante e Farofa com a cabeça para fora da janela, orelhas ao vento**.
**Percurso** ponto a ponto (~3 min, textura 1024×1024 ou mais de uma; trechos com cor própria e placas): **Bairro** (lombadas, buracos, cachorro, carro da pamonha com alto-falante) → **Avenida** (trânsito, ônibus, motoboys costurando, semáforo, radar que tira pontos se passar rápido demais — com placa avisando) → **Viaduto** sobre a cidade (cair = guincho traz de volta) com **rampa**: salto com o carro crescendo na tela → **chuva repentina** (pista brilhante, derrapa, limpador de para-brisa, relâmpago suave) → **Centro** (feira livre, melancias rolando de um caminhão, obras) → **reta final contra a limusine do Sr. Catraca** pela ÚLTIMA VAGA: ela solta cones e multas; batidas laterais; quem chegar primeiro.
**Mecânica**: acelerar, frear, derrapar com graça, **café = nitro** (▲), tempo por checkpoint ("+20"), corações = lataria. Dano por batida forte com invencibilidade curta. Sem tempo = perde vida e volta ao checkpoint. **BUZINAÇO** (C, estresse cheio): onda que empurra os carros para o lado. Vales em fileiras que ensinam o traçado. Setas claras antes das curvas; minimapa pequeno.
**Pilotos**: tráfego que anda pela faixa certa e reage. Nada de tráfego aparecendo do nada (névoa/escala suave).
**Começo**: câmera Mode 7 sobrevoa o bairro girando até ficar atrás do carro, contagem 3-2-1. **Final**: manobra de vaga em câmera de cima, com giro e "ESTACIONOU!".

---

## Fase 3 — CORRE QUE O PONTO FECHA! (visto de costas)

**Câmera/estilo**: corredor em perspectiva com Kinhu grande **de costas** (`yaw` 180, s ≈ 1.5 a 1.8), correndo para dentro da tela: chão e teto em Mode 7, paredes com portas, janelas, quadros e plantas em escala. Curvas do corredor (o horizonte desliza), rampas e escadas (câmera sobe e desce).
**Controles**: 3 faixas com deslocamento suave, pular, escorregar, chinelada para a frente, GRITO.
**Trechos**: 1. **Recepção/térreo** (ensina: piso molhado, carrinho de correspondência, catracas para pular, vales em trilha). 2. **Escritório aberto** (cadeiras rolando, galões de água, estagiário Júnior com pilha de caixas, portas corta-fogo descendo: escorregue; atalhos por salas laterais). 3. **BOLA DE PAPELADA**: a câmera **vira** e mostra o Kinhu **de frente**, correndo em direção à tela com a bola gigante girando atrás (os obstáculos aparecem por trás, com aviso na borda). 4. **Escadaria/passarela de vidro** com a cidade lá embaixo, trechos quebrados para saltar. 5. **Chefe: IMPRESSORA MULTIFUNCIONAL 9000**, estilo Space Harrier: ela voa à frente, aproxima e afasta com escala, cospe folhas (desviar), toner (mancha a tela por instantes), abre a tampa = hora da chinelada; morre com ATOLAMENTO DE PAPEL. 6. **Sprint final**: portão do relógio de ponto fechando, cronômetro 09:59:5x, câmera lenta, desliza por baixo e **bate o ponto: PLIM 09:59:59**.
**Vilão**: Sr. Catraca aparece em TVs e alto-falantes pelo corredor, provocando.
**Regra**: bater em obstáculo = dano + tropeço; cair no vão = dano e volta à pista. Velocidade cresce aos poucos.

---

## Fase 4 — OPERAÇÃO COXINHA (furtividade vista de cima)

**Câmera/estilo**: 3/4 de cima, como Zelda: A Link to the Past; Kinhu com `pitch` ≈ 30, 8 direções. Começa com a **planta da empresa inteira em Mode 7**, girando e dando zoom até a porta da cozinha.
**Objetivo**: lista de compras no HUD: 3 COXINHAS, 1 PUDIM VIP, 1 GARRAFA TÉRMICA. Sair com tudo.
**Salas** (rolagem, cada uma com paleta e truque): **Corredor do refeitório** (ensina cone de visão e esconderijo) → **Depósito** (caixas: dá para vestir uma **caixa de papelão** e andar disfarçado; se olharem enquanto anda, desconfiam) → **Câmara fria** (chão que escorrega, neblina, bafo, barra de frio que obriga a parar perto de aquecedores) → **Cozinha principal** (vapor em ondas, chapas acesas, cozinheiros em rota, panelas no chão que fazem barulho, exaustor, monta-carga) → **Despensa VIP** (lasers/câmeras, escuro com lanterna) → **fuga**.
**IA**: cozinheiros com rota, **cone de visão visível** (luz translúcida), estados claros: tranquilo → "?" (investiga barulho) → "!" (persegue) → volta. Correr faz barulho (anel visível). **C = assobio** atrai para o ponto. Esconder em armário/caixa/atrás do balcão. Ser pego: panelada, perde 1 coração e volta para a entrada da sala com o que já pegou. **Dona Neide** é a guarda forte: rolo de massa, mais rápida, patrulha imprevisível.
**Viradas**: apagar a luz no quadro (escuridão com lanternas e chama do fogão), distrair com panela no fogo/micro-ondas, disfarce de cozinheiro por tempo limitado.
**Clímax**: ao pegar o pudim, alarme: fuga correndo com uma **torre de comida** balançando na mão, Dona Neide arremessando panelas atrás, obstáculos, contagem. No fim ela o encurrala... e ri: *"Era só pedir, menino!"* Conta do DESCAFEINADO, entrega a **garrafa térmica**.
**Música**: `fase4` normal, `alerta` quando perseguido (volta ao normal ao despistar).

---

## Fase 5 — SONO PÓS-ALMOÇO (primeira pessoa)

**Câmera/estilo**: raycaster com texturas 64×64, chão e teto texturizados, altura/portas que deslizam, janelas com a cidade em parallax, luz que cai com a distância e lâmpadas falhando de leve. HUD de tiro dos anos 90 **com o rosto do Kinhu** embaixo reagindo (dano, vitória, pouca vida, estresse), munição, cartões e minimapa.
**Arma**: a mão do Kinhu (manga laranja) com a **garrafa térmica** e copinhos: A joga café (projétil em arco com respingo). Também: **expresso** (rajada) e **cappuccino** (área), com munição. Cafeteiras recarregam. Movimento: ▲▼ anda, ◄► gira, Q/E ou A/D de lado; B abre portas e, segurado, corre. Mira com leve ajuda vertical/horizontal.
**Inimigos** (`KA.look.zumbi`): sonolento comum; do TI (arremessa mouse), do financeiro (moedas), **da cadeira** (vem deslizando), vigia dormindo (acorda bravo se correr perto); copiadora-torreta. Eles **não morrem: ACORDAM** — brilho, cor volta ao normal, "Bom dia!", agradecem, às vezes dão item e ficam por ali trabalhando/comemorando.
**Andares**: 1. **Baias** (labirinto curto, cartão azul); 2. **Corredor das salas + copa** (lâmpadas apagadas, cartão amarelo, cadeiras rolantes); 3. **Arquivo/auditório** com o chefe. Segredos: divisória que abre, com figurinha. Elevador entre andares (checkpoint).
**Chefe: COORDENADOR SONÂMBULO** no auditório: enorme, flutua de olhos fechados abraçado a um travesseiro, solta ondas de **Zzz** que embaçam/ondulam a visão, chama carneirinhos que pulam a cerca, projeta slides. Três estágios, com cafeteira industrial no meio da arena. Acorda e entrega o crachá da sala de reunião.
**Conforto**: sem enjoo (balanço leve, campo de visão ~66°), curvas suaves, seta/pista quando a pessoa se perde (Bia avisa).

---

## Fase 6 — A REUNIÃO QUE PODIA SER UM E-MAIL (voo 3D, estilo SuperFX)

**Câmera/estilo**: polígonos chapados em `KA.P3`, terceira pessoa atrás da **cadeira de escritório voadora** com o Kinhu (sprites pré-renderizados em vários ângulos ou malha), mira dupla à frente, voo sobre trilho com liberdade na tela, inclinação da câmera nas curvas.
**Abertura**: o projetor suga o Kinhu — túnel de slides girando (rotozoom + quadros em 3D).
**Trechos**: 1. **Vale dos gráficos de barras** (barras que sobem e descem, passar por dentro de anéis de pizza, setas de crescimento); 2. **Organograma** no espaço (caixinhas ligadas por linhas, torretas-cargos, setas que viram mísseis); 3. **Tempestade de jargões**: palavras 3D gigantes girando (`P3.word`): SINERGIA, META, KPI, FOCO, ALINHAR — umas quebram em letras, outras são túnel/porta; 4. **Planilha infinita** (chão de células que se levantam como paredes, #REF! inimigo); 5. **chefe**.
**Inimigos**: clipes em formação, gráficos-donut, post-its em esquadrilha, cursores do mouse, setas. Formações coreografadas, com bônus por derrotar todas.
**Mecânica**: atirar (A, segurar = rajada; soltar após carregar = tiro teleguiado), **giro da cadeira** (B, rebate tiros), GRITO limpa a tela, anéis que curam, 2 caminhos (fácil/difícil).
**Chefe: O GRÁFICO DE PIZZA SUPREMO**: fatias que se abrem e atacam, laser da legenda, rosto poligonal; na segunda forma vira **"SLIDE 1 de 9.999"**: um telão que muda de slide e muda o ataque (capa, gráfico, "DÚVIDAS?" com pontos de interrogação teleguiados). Por fim, `ENCERRAR APRESENTAÇÃO`.
**Final**: Dona Vera (sentada numa cadeira, exausta, com barba de post-its) é solta: *"Três anos nessa reunião... Fim do home office? Eu nunca assinei isso!"*

---

## Fase 7 — A TORRE DA DIRETORIA (torre que gira)

**Câmera/estilo**: escalada por fora de uma **torre cilíndrica** com rotação 3D real (como Nebulus/Tower Toppler e a torre do Mickey Mania): o Kinhu fica no centro e o prédio inteiro gira. Paredes, janelas e plataformas mapeadas no cilindro (x = seno do ângulo), plataformas saindo da parede com volume, passando por trás e pela frente. Usa `KA.Hero` com um `world` em coordenadas desenroladas (dê a volta com módulo).
**Fundo**: cidade em Mode 7 lá embaixo **encolhendo conforme sobe**, nuvens em camadas, sol descendo: tarde → pôr do sol → crepúsculo (o céu muda com a altura).
**Pressão**: **a PAPELADA** (mar de papéis e advertências) sobe por baixo, com ondas; acelera e desacelera em trechos; encostar = dano e impulso para cima.
**Trechos** (~5, mudando arquitetura e truque): **vidraças** (ensina a dar a volta; plataformas simples) → **andaimes e gôndola** do limpador de janelas (elevadores, contrapesos) → **RH** (janelas que abrem de surpresa, carimbos que batem, currículos voadores) → **ventania** (rajadas anunciadas por folhas e som, bandeiras indicam a direção; saídas de ar que lançam) → **letreiro luminoso TRAMPO S.A.** (letras gigantes como plataformas, algumas piscam/caem) → **topo**.
**Extras**: portas que atravessam a torre (▲: gira 180° rápido), pombos em bando, drones que orbitam por trás e pela frente (escala com a profundidade), plataformas que desmoronam, molas de clipe.
**Meio**: mini-chefe **DRONE DO RH** orbitando a torre. **Clímax**: arrancada final com a papelada colada, e o Kinhu se joga na cobertura.

---

## Fase 8 — HORA EXTRA: SR. CATRACA (chefão final em 3 atos)

**Ato 1 — Diretoria** (arena de lado, `KA.Hero`): sala luxuosa ao entardecer, janelas panorâmicas. Sr. Catraca de terno (`KA.look.catraca`, `face.spin` gira os braços da cabeça): golpes com telegrafia: braços giratórios que varrem (pular/agachar), **carimbos** REPROVADO caindo com sombra, advertências teleguiadas, catracas que brotam do chão e giram (dá para montar/passar por cima), corrida. A cada terço da vida muda o padrão e a sala (vidro quebra, vento, papéis).
**Ato 2 — CATRACATRON 9000**: ele se liga ao prédio; o cenário racha; na cobertura, um **robô-catraca colossal** surge **atrás do horizonte** (sprites grandes em partes, articulado, com escala) e **vem se aproximando** conforme a luta avança. Kinhu na cobertura em primeiro plano; punhos que saem do fundo e crescem até bater na arena; raio laser varrendo; chuva de carimbos; catraca-serra que rola. Para acertar: pegar **crachás** e arremessar **para dentro da tela** (▲+B, o sprite encolhe até o alvo) nas partes que acendem (fenda do cartão, olhos, joelhos). Colegas acordados da fase 5, Dona Neide (joga pão de queijo) e Bia ajudam em momentos marcados.
**Ato 3 — 17:59**: arena vira uma **plataforma em Mode 7 girando** (o telhado inteiro solto, girando no céu do pôr do sol), relógio gigante contando 17:59:30 → 18:00:00; sobreviver aos ataques mais intensos, ainda justos. Às **18:00 toca o sino**: *EXPEDIENTE ENCERRADO*. Ele tenta: *"HORA... EXTRA!"* — a **Farofa** sai da mochila e rouba o crachá-mestre; aparece o botão **C** gigante: Kinhu inspira e solta o **GRITO FINAL** (a maior sequência de escala/rotação/linhas de velocidade do jogo). Robô desmonta em câmera lenta, clarão suave para branco.
**Checkpoints** entre atos. Barra de chefe com nome que muda. Músicas: `final1`, `final2`. Encerrar com `G.phaseClear({ trans: 'white' })`.
