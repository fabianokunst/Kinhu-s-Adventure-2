# Kinhu's Adventure 2: De Volta ao Presencial

![Tela de título](assets/capa.png)

Segunda-feira, 08:50. O Kinhu trabalha de casa há três anos, de pijama, com a vira-lata Farofa roncando do lado.
**PLIM!** Chega um e-mail da empresa: *"FIM DO HOME OFFICE. Esteja no escritório às 10h. Atrasos serão CATRACADOS."*
E a aventura começa.

Um jogo de navegador no espírito do Super Nintendo: Mode 7, sprites com escala e rotação, polígonos 3D e paralaxe.
Todo o desenho, a música e os efeitos são feitos por código: não há imagem nem áudio pronto dentro do jogo.

![As oito fases](assets/fases.png)

## Como jogar

Baixe só o arquivo `dist/kinhus-adventure-2.html`, que tem o jogo inteiro dentro, e abra com dois cliques. Ou baixe a pasta toda e abra o `index.html`. Não precisa instalar nada, nem de internet.

| Tecla | Faz |
|---|---|
| Setas (ou WASD) | andar, virar, voar |
| Z (ou espaço) | **A**: pular, acelerar, pegar, atirar |
| X | **B**: chinelada, freio, correr |
| C | **C**: GRITO, com a barra de estresse cheia |
| Q e E | andar de lado na fase em primeira pessoa |
| Enter | START: pausa e confirma |
| M / F | som / tela cheia |

Um controle de videogame ligado ao computador também serve. No celular, os botões aparecem na tela. Os controles de cada fase são mostrados antes de ela começar.

O progresso fica salvo no navegador. **Baixar save** e **Carregar save**, embaixo da tela, levam o progresso para outro computador.

## As oito fases

| | Hora | Fase | Estilo |
|---|---|---|---|
| 1 | 08:52 | Home, Doce Home | plataforma |
| 2 | 09:17 | Trânsito do Caos | corrida de carrinho em Mode 7 |
| 3 | 09:41 | Corre que o Ponto Fecha! | corrida vista de costas |
| 4 | 12:07 | Operação Coxinha | furtividade: roubar o almoço na cozinha da empresa |
| 5 | 13:58 | Sono Pós-Almoço | primeira pessoa |
| 6 | 15:30 | A Reunião que Podia Ser um E-mail | voo 3D |
| 7 | 17:02 | A Torre da Diretoria | escalada em torre giratória |
| 8 | 17:51 | Hora Extra: Sr. Catraca | chefão final |

São três dificuldades (Estagiário, Pleno e Sênior), notas de C a S e 24 figurinhas escondidas, três por fase.

## Para quem quer mexer

- `js/core/`: o motor (tela de 384×216, Mode 7, modelos 3D, som, save).
- `js/art/`: personagens e objetos. `js/scenes/`: abertura, menus, cenas e fases. `js/audio/`: sons e músicas.
- `docs/PROJETO.md`: a história completa e como o motor funciona. `docs/FASES.md`: o plano de cada fase.
- `node tools/play.js fase1`: joga uma fase sozinho, sem navegador, e tira fotos.
- `node tools/jornada.js`: joga o jogo inteiro, do título ao final.
- `node tools/bundle.js`: junta tudo em um único arquivo, `dist/kinhus-adventure-2.html`.
- `node tools/confere.js`: bateria de provas de todas as fases, nas três dificuldades.
- `node tools/make-assets.js`: refaz o ícone e a capa (com `--fotos`, o quadro das fases).
