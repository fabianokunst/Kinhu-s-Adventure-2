'use strict';
/* =========================================================
   Entrada: teclado, controle (gamepad), toque e "controle
   virtual" (usado pelos robôs de teste).
   Ações: left right up down | a (pular/confirmar/acelerar)
          b (atacar/correr/voltar) | c (especial) | l r (ombros)
          start | sl sr (andar de lado) tl tr (girar) para 1ª pessoa
   ========================================================= */
(function (root) {
  const KA = root.KA;
  const I = KA.input = {
    keys: {}, hits: {}, touch: {}, touchHits: {}, cur: {}, prev: {}, held: {}, virtual: null, anyHit: false, lastDevice: 'teclado',
    mouse: { dx: 0, dy: 0, btn: false, hit: false, locked: false },
    map: {
      left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
      a: ['KeyZ', 'Space', 'KeyK'], b: ['KeyX', 'ShiftLeft', 'ShiftRight', 'KeyJ'], c: ['KeyC', 'KeyL', 'KeyI'], l: ['KeyQ'], r: ['KeyE'],
      start: ['Enter', 'Escape', 'KeyP'],
      confirm: ['Enter', 'Space', 'KeyZ', 'KeyK'], back: ['Escape', 'Backspace', 'KeyX'],
      mute: ['KeyM'], full: ['KeyF'],
      sl: ['KeyA', 'KeyQ'], sr: ['KeyD', 'KeyE'], tl: ['ArrowLeft'], tr: ['ArrowRight'],
    },
    GAME: new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter', 'Backspace']),
    onKey(code, isDown, repeat) { if (isDown) { if (!repeat) { I.hits[code] = true; I.anyHit = true; } I.keys[code] = true; I.lastDevice = 'teclado'; } else I.keys[code] = false; },
    onTouch(act, v) { I.touch[act] = v; if (v) { I.touchHits[act] = true; I.anyHit = true; I.lastDevice = 'toque'; } },
    release() { I.keys = {}; I.touch = {}; I.mouse.btn = false; },
    // lê tudo uma vez por tick
    update() {
      I.prev = I.cur; const cur = {};
      if (I.virtual) { for (const a in I.map) { cur[a] = !!I.virtual[a]; } if (I.virtual.left) cur.tl = cur.tl || !!I.virtual.left; if (I.virtual.right) cur.tr = cur.tr || !!I.virtual.right; if (I.virtual.a) cur.confirm = true; }
      else {
        for (const a in I.map) { cur[a] = I.map[a].some(k => I.keys[k]) || !!I.touch[a]; if (I.map[a].some(k => I.hits[k]) || I.touchHits[a]) cur['!' + a] = true; }
        const pads = root.navigator && navigator.getGamepads ? navigator.getGamepads() : [];
        for (const gp of pads) {
          if (!gp || !gp.connected) continue;
          const b = i => gp.buttons[i] && gp.buttons[i].pressed, ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, rx = gp.axes[2] || 0; let used = false;
          const on = (k, v) => { if (v) { cur[k] = true; used = true; } };
          on('left', b(14) || ax < -0.4); on('right', b(15) || ax > 0.4); on('up', b(12) || ay < -0.5); on('down', b(13) || ay > 0.5);
          on('a', b(0)); on('confirm', b(0)); on('b', b(2) || b(7)); on('c', b(3)); on('back', b(1)); on('c', b(1)); on('l', b(4)); on('r', b(5)); on('start', b(9));
          on('sl', ax < -0.4 || b(4)); on('sr', ax > 0.4 || b(5)); on('tl', rx < -0.3 || b(14)); on('tr', rx > 0.3 || b(15));
          if (used) { I.lastDevice = 'controle'; if (!I._padOn) I.anyHit = true; } I._padOn = used;
        }
      }
      for (const a in I.tarde) cur['!' + a] = true; I.tarde = {};
      I.cur = cur; I.hits = {}; I.touchHits = {}; I.any = I.anyHit; I.anyHit = false;
      for (const a in I.map) I.held[a] = cur[a] ? (I.held[a] || 0) + 1 : 0;
      if (I.virtual) I.any = Object.keys(cur).some(a => cur[a] && !I.prev[a]);
    },
    down: a => !!I.cur[a],
    pressed: a => (!!I.cur[a] && !I.prev[a]) || !!I.cur['!' + a],
    released: a => !I.cur[a] && !!I.prev[a],
    // -1, 0, 1
    axisX: () => (I.down('right') ? 1 : 0) - (I.down('left') ? 1 : 0),
    axisY: () => (I.down('down') ? 1 : 0) - (I.down('up') ? 1 : 0),
    // tecla crua (ex.: 'KeyT'); sempre false nos robôs
    key: code => !I.virtual && !!I.keys[code],
    // esquece apertos pendentes (ao trocar de tela)
    // guarda para o próximo tick os botões apertados agora (o jogo está parado no impacto e a cena não os veria)
    tarde: {}, guarda() { for (const a in I.map) if (I.pressed(a)) I.tarde[a] = true; },
    clear() { I.tarde = {}; I.hits = {}; I.touchHits = {}; I.anyHit = false; I.any = false; for (const k in I.cur) if (k[0] === '!') delete I.cur[k]; I.prev = Object.assign({}, I.cur); },
    // nome do botão para mostrar nas dicas, conforme o aparelho usado
    label(a) {
      const T = { teclado: { a: 'Z', b: 'X', c: 'C', start: 'ENTER', confirm: 'ENTER', l: 'Q', r: 'E' }, controle: { a: 'A', b: 'X', c: 'Y', start: 'START', confirm: 'A', l: 'LB', r: 'RB' }, toque: { a: 'A', b: 'B', c: 'C', start: 'START', confirm: 'A', l: 'L', r: 'R' } };
      return (T[I.lastDevice] || T.teclado)[a] || a.toUpperCase();
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
