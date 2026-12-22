'use strict';
/* =========================================================
   Navegador: tela, laço de 60 quadros, teclado, toque, tela
   cheia, arquivos de save e filtro de TV.
   ========================================================= */
(function (root) {
  const KA = root.KA, W = KA.W, H = KA.H, G = KA.game, I = KA.input;
  if (root.KA_TEST) return;                     // nos testes em Node quem manda é tools/
  const $ = id => document.getElementById(id), cv = $('screen'), cx = cv.getContext('2d', { alpha: false }), tela = document.createElement('canvas'); tela.width = W; tela.height = H; const tx = tela.getContext('2d', { alpha: false }), img = tx.createImageData(W, H), px = new Uint32Array(img.data.buffer);
  const M = KA.main = {
    fps: 60, slow: 0, err: null,
    fit() {
      const full = !!document.fullscreenElement, touch = document.body.classList.contains('touch'), land = innerWidth > innerHeight, bar = full || touch ? 0 : 46, aw = innerWidth - (full || touch ? 0 : 24), ah = innerHeight - bar - (full || touch ? 0 : 20), dpr = root.devicePixelRatio || 1;
      let s = Math.min(aw / W, ((touch && !land ? innerHeight * 0.58 : ah)) / H); const q = Math.floor(s * dpr) / dpr; if (q >= 1 && q / s > 0.86) s = q; // escala inteira quando fica quase do mesmo tamanho
      // escala quebrada (ex.: notebook 1366x768): amplia em número inteiro e o navegador reduz suavizando, para os traços ficarem todos iguais
      const real = s * dpr, k = Math.abs(real - Math.round(real)) < 0.01 || real < 1 ? 1 : Math.min(6, Math.ceil(real)); if (cv.width !== W * k) { cv.width = W * k; cv.height = H * k; } cx.imageSmoothingEnabled = false; cv.style.imageRendering = k > 1 ? 'auto' : '';
      cv.style.width = Math.floor(W * s) + 'px'; cv.style.height = Math.floor(H * s) + 'px'; $('stage').style.setProperty('--px', s + 'px');
    },
    applyOptions() { const o = KA.save.data.opt; document.body.classList.toggle('crt', !!o.crt); },
    toggleFull() { const el = document.documentElement; try { const r = document.fullscreenElement ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (r && r.catch) r.catch(() => {}); } catch (e) { /* sem tela cheia */ } },
    openFile() { $('loadFile').click(); },
    readFile(f) { const r = new FileReader(); r.onload = () => { const q = KA.save.importText(String(r.result)); KA.ui.toast(q.msg); KA.audio.sfx(q.ok ? 'save' : 'erro'); if (q.ok) { M.applyOptions(); G.go('title', {}, 'mosaic'); } }; r.readAsText(f); },
    save() { if (G.run && G.scene && G.scene.pausable) G.saveRun(); KA.ui.toast(KA.save.exportFile() ? 'ARQUIVO DE SAVE BAIXADO!' : 'NÃO FOI POSSÍVEL SALVAR'); },
    fail(e) { M.err = e; console.error(e); const k = cv.width / W; cx.setTransform(k, 0, 0, k, 0, 0); cx.fillStyle = '#00153b'; cx.fillRect(0, 0, W, H); cx.fillStyle = '#fff'; cx.font = '10px monospace'; cx.fillText('Deu ruim! Recarregue a página (F5).', 10, 30); cx.fillText(String(e && e.message).slice(0, 60), 10, 50); },
  };
  // laço com passo fixo de 60 Hz (o jogo roda igual em monitor de 60, 120 ou 144 Hz)
  let last = 0, acc = 0; const STEP = 1000 / 60;
  function frame(t) {
    requestAnimationFrame(frame); if (M.err) return; let dt = t - last; last = t; if (dt > 250) dt = STEP; acc += dt; if (Math.abs(acc - STEP) < 1.2) acc = STEP; let n = 0;
    try { while (acc >= STEP && n < 4) { G.update(); acc -= STEP; n++; } if (n === 4) acc = 0; if (n) { G.draw(); px.set(KA.gfx.fb); if (cv.width === W) cx.putImageData(img, 0, 0); else { tx.putImageData(img, 0, 0); cx.drawImage(tela, 0, 0, cv.width, cv.height); } } } catch (e) { M.fail(e); }
  }
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (I.GAME.has(e.code)) e.preventDefault(); KA.audio.unlock(); if (e.code === 'KeyF' && !e.repeat) M.toggleFull(); I.onKey(e.code, true, e.repeat); if (document.body.classList.contains('touch')) { document.body.classList.remove('touch'); M.fit(); } });
  addEventListener('keyup', e => I.onKey(e.code, false)); addEventListener('blur', () => I.release()); addEventListener('resize', M.fit); document.addEventListener('fullscreenchange', M.fit);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { I.release(); if (G.scene && G.scene.pausable && !G.paused && !G.trans && !KA.ui.busy) G.pause(); KA.audio.suspend(); } else KA.audio.resume(); });
  const btn = (id, fn) => { const b = $(id); if (b) b.addEventListener('click', e => { e.preventDefault(); KA.audio.unlock(); fn(); b.blur(); }); };
  btn('btnSave', M.save); btn('btnLoad', M.openFile); btn('btnFull', M.toggleFull); btn('btnMute', () => { KA.audio.mute(!KA.audio.muted); KA.ui.toast(KA.audio.muted ? 'SOM DESLIGADO' : 'SOM LIGADO'); });
  $('loadFile').addEventListener('change', e => { const f = e.target.files[0]; if (f) M.readFile(f); e.target.value = ''; });
  addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) M.readFile(f); });
  // toque
  if (root.matchMedia && matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
  document.querySelectorAll('[data-act]').forEach(el => { const as = el.dataset.act.split(','), set = v => { for (const a of as) I.onTouch(a, v); el.classList.toggle('on', v); }; el.addEventListener('pointerdown', e => { e.preventDefault(); KA.audio.unlock(); set(true); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, e => { e.preventDefault(); set(false); }); el.addEventListener('contextmenu', e => e.preventDefault()); });
  // direcional de toque: arrastar o dedo troca de direção sem levantar
  const pad = $('pad'); if (pad) { const mv = e => { const r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5, d = Math.hypot(x, y), on = { left: false, right: false, up: false, down: false }; if (d > 0.12) { const a = Math.atan2(y, x); if (Math.cos(a) > 0.38) on.right = true; if (Math.cos(a) < -0.38) on.left = true; if (Math.sin(a) > 0.5) on.down = true; if (Math.sin(a) < -0.5) on.up = true; } for (const k in on) { if (!!I.touch[k] !== on[k]) I.onTouch(k, on[k]); pad.classList.toggle(k, on[k]); } }, off = () => { for (const k of ['left', 'right', 'up', 'down']) { I.onTouch(k, false); pad.classList.remove(k); } }; pad.addEventListener('pointerdown', e => { e.preventDefault(); KA.audio.unlock(); pad.setPointerCapture(e.pointerId); mv(e); }); pad.addEventListener('pointermove', e => { if (e.pressure > 0 || e.buttons) mv(e); }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, off); }
  // na tela de espera, tocar em qualquer lugar da página começa o jogo
  addEventListener('pointerdown', e => { if (G.name !== 'boot' || e.target === cv || (e.target.closest && e.target.closest('button, #pad'))) return; KA.audio.unlock(); I.onTouch('confirm', true); setTimeout(() => I.onTouch('confirm', false), 60); });
  cv.addEventListener('pointerdown', () => { KA.audio.unlock(); I.onTouch('confirm', true); setTimeout(() => I.onTouch('confirm', false), 60); if (!document.body.classList.contains('touch')) I.lastDevice = 'teclado'; });

  KA.save.load(); const o = KA.save.data.opt; KA.audio.setVol({ music: o.music / 10, sfx: o.sfx / 10 }); M.applyOptions(); M.fit();
  // atalhos de teste: ?fase=3 abre direto numa fase; ?cena=title
  const q = new URLSearchParams(location.search); if (q.get('fase')) { G.diff = +(q.get('dif') || 1); G.enter(KA.U.clamp(+q.get('fase') - 1, 0, 7), { trans: 'fade' }); } else G.go(q.get('cena') || 'boot', {}, 'fade');
  requestAnimationFrame(t => { last = t; frame(t); });
})(typeof window !== 'undefined' ? window : globalThis);
