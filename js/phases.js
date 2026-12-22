'use strict';
/* =========================================================
   As 8 fases: nome, horário, objetivo, controles, música e
   tempo de referência (par, em segundos) para a nota.
   figs = 3 figurinhas do álbum por fase (a arte fica no arquivo
   da fase: KA.art.def('fig:INDICE:0..2', () => Bmp 56x64)).
   ========================================================= */
(function (root) {
  const KA = root.KA;
  KA.phases = [
    { scene: 'fase1', hora: '08:52', fim: '09:15', nome: 'HOME, DOCE HOME', estilo: 'PLATAFORMA', objetivo: 'Vista a calça, ache a chave do carro e saia de casa!', par: 210, music: 'fase1', cor: ['#ffe49a', '#ff9a4a', '#c8402e'],
      controles: [['◄ ►', 'Andar'], ['A', 'Pular'], ['B', 'Chinelada (segure: correr)'], ['▼', 'Agachar'], ['C', 'GRITO (com estresse cheio)']] },
    { scene: 'fase2', hora: '09:17', fim: '09:40', nome: 'TRÂNSITO DO CAOS', estilo: 'CORRIDA MODE 7', objetivo: 'Dirija o Possante até a Trampo S.A. e pegue a ÚLTIMA VAGA!', par: 200, music: 'fase2', cor: ['#c0f0ff', '#48a0f0', '#1a3a9a'],
      controles: [['◄ ►', 'Virar'], ['A', 'Acelerar'], ['B', 'Freio / ré'], ['▲', 'Nitro'], ['C', 'BUZINAÇO (estresse cheio)']] },
    { scene: 'fase3', hora: '09:41', fim: '10:00', nome: 'CORRE QUE O PONTO FECHA!', estilo: 'VISTO DE COSTAS', objetivo: 'Corra até o relógio de ponto antes das 10h!', par: 230, music: 'fase3', cor: ['#e8f8d0', '#58c878', '#0e5a5a'],
      controles: [['◄ ►', 'Trocar de lado'], ['A', 'Pular'], ['▼', 'Escorregar'], ['B', 'Chinelada'], ['C', 'GRITO (com estresse cheio)']] },
    { scene: 'fase4', hora: '12:07', fim: '12:58', nome: 'OPERAÇÃO COXINHA', estilo: 'FURTIVIDADE', objetivo: 'Entre na cozinha da empresa e roube o almoço sem ser visto!', par: 300, music: 'fase4', cor: ['#fff0a0', '#f0903a', '#8a2a1a'],
      controles: [['◄▲▼►', 'Andar na ponta do pé'], ['A', 'Pegar / usar / esconder'], ['B', 'Correr (faz barulho)'], ['C', 'Assobiar (distrai)']] },
    { scene: 'fase5', hora: '13:58', fim: '15:25', nome: 'SONO PÓS-ALMOÇO', estilo: 'PRIMEIRA PESSOA', objetivo: 'Acorde todo mundo com café de verdade!', par: 330, music: 'fase5', cor: ['#c8d0ff', '#6a5ad0', '#1a1040'],
      controles: [['▲ ▼', 'Andar'], ['◄ ►', 'Girar'], ['Q E', 'Andar de lado'], ['A', 'Jogar café'], ['B', 'Abrir, correr, trocar café'], ['C', 'GRITO (acorda geral)']] },
    { scene: 'fase6', hora: '15:30', fim: '16:58', nome: 'A REUNIÃO QUE PODIA SER UM E-MAIL', estilo: 'VOO 3D', objetivo: 'Voe de cadeira pela Dimensão dos Slides e salve a Dona Vera!', par: 260, music: 'fase6', cor: ['#ffc0f0', '#b040d0', '#200a50'],
      controles: [['◄▲▼►', 'Voar'], ['A', 'Atirar chinelo-laser'], ['B', 'Giro da cadeira (rebate tiros)'], ['C', 'GRITO (limpa a tela)']] },
    { scene: 'fase7', hora: '17:02', fim: '17:50', nome: 'A TORRE DA DIRETORIA', estilo: 'TORRE GIRATÓRIA', objetivo: 'Suba por fora do prédio antes que a papelada te alcance!', par: 300, music: 'fase7', cor: ['#ffe0a0', '#e86a5a', '#4a1a60'],
      controles: [['◄ ►', 'Andar em volta da torre'], ['A', 'Pular'], ['B', 'Chinelada (segure: correr)'], ['▲', 'Entrar na porta'], ['▼', 'Abaixar (no carrinho)'], ['C', 'GRITO (com estresse cheio)']] },
    { scene: 'fase8', hora: '17:51', fim: '18:00', nome: 'HORA EXTRA: SR. CATRACA', estilo: 'CHEFÃO FINAL', objetivo: 'Sobreviva até as 18h em ponto!', par: 300, music: 'final1', cor: ['#ffd0a0', '#e23040', '#1a0410'],
      controles: [['◄▲▼►', 'Andar (▼ agachar)'], ['A', 'Pular'], ['B', 'Chinelada'], ['▲ + B', 'Jogar crachá no robô'], ['C', 'GRITO (com estresse cheio)']] },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
