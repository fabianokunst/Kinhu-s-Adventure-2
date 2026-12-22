'use strict';
/* =========================================================
   Contrato do som. Esta versão é MUDA (testes em Node e
   navegadores sem áudio); js/audio/*.js substitui as funções.
   ========================================================= */
(function (root) {
  const KA = root.KA;
  const mudo = { set() {}, stop() {} };
  // nomes oficiais (as fases só usam estes; o tocador avisa se faltar algum)
  KA.MUS = ['abertura', 'titulo', 'cartao', 'fase1', 'fase2', 'fase3', 'fase4', 'alerta', 'fase5', 'fase6', 'fase7', 'chefe', 'final1', 'final2', 'vitoria', 'resultado', 'gameover', 'tensao', 'calma', 'final', 'creditos'];
  KA.SFX = [
    // interface
    'move', 'ok', 'back', 'pause', 'type', 'radio', 'save', 'erro', 'stamp', 'count', 'rank', 'whoosh', 'impact', 'dun', 'mail', 'phone', 'rewind', 'tada', 'logo',
    // Kinhu
    'jump', 'land', 'step', 'throw', 'catch', 'tac', 'bump', 'spring', 'hurt', 'die', 'scream', 'power', 'slide', 'climb', 'splash', 'swim', 'eat', 'gulp', 'snore', 'zip',
    // itens
    'coin', 'heart', '1up', 'sticker', 'checkpoint', 'key', 'door', 'locked', 'switch', 'box', 'break',
    // inimigos e chefes
    'stomp', 'hit', 'kill', 'shoot', 'zap', 'explode', 'bigexplode', 'bosshit', 'bossdie', 'roar', 'robot', 'laser', 'charge', 'buzz', 'alarmclock', 'bark', 'whine', 'pigeon', 'paper', 'glass', 'metal', 'warning',
    // carro
    'horn', 'brake', 'nitro', 'crash', 'hole', 'radar', 'lap', 'countdown', 'go',
    // cozinha
    'alert', 'huh', 'whistle', 'steal', 'freezer', 'pan', 'sizzle', 'siren',
    // primeira pessoa
    'coffee', 'wake', 'groan', 'empty', 'card', 'elevator', 'printer',
    // reunião / torre / final
    'warp', 'barrel', 'lockon', 'polyhit', 'wind', 'gust', 'thunder', 'bell', 'crowd', 'fireworks', 'rocket',
  ];
  // sons contínuos: KA.audio.loop(nome)
  KA.LOOPS = ['engine', 'skid', 'vacuum', 'windloop', 'flood', 'alarm', 'fridge', 'rain', 'crowdloop', 'motor', 'heartbeat', 'fly'];
  KA.audio = {
    ready: false, playing: null, muted: false, vol: { music: 0.8, sfx: 0.9 }, log: null,
    unlock() {},                                   // chamar no 1º toque/tecla
    play(name, o = {}) { this.playing = name; if (this.log) this.log.push('m:' + name); },   // o = { restart, fade }
    stop(fade = 0.1) { this.playing = null; },
    sfx(name, o = {}) { if (this.log) this.log.push(name); },    // o = { vol, rate, pan }
    loop(name, o = {}) { return mudo; },           // som contínuo: devolve { set({vol, rate, pan}), stop() }
    tempo(k) {},                                   // 1 = normal; 1.25 = apressado
    duck(k) {},                                    // abaixa a música (0..1) durante pausa/diálogo
    setVol(o) { Object.assign(this.vol, o); },
    mute(m) { this.muted = m; },
    suspend() {}, resume() {}, update() {},
  };
})(typeof window !== 'undefined' ? window : globalThis);
