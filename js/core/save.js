'use strict';
/* =========================================================
   Salvamento: automático no navegador (localStorage) e em
   arquivo .json (baixar/carregar). Chave própria: não mistura
   com o save do primeiro jogo.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, KEY = 'kinhus-adventure-2:save', GAME = "Kinhu's Adventure 2";
  const S = KA.save = {
    data: null,
    blank: () => ({
      unlocked: 1, done: false, hiscore: 0, plays: 0, introSeen: false,
      best: {},                      // por fase: { rank, time, score }
      stickers: {},                  // figurinhas por fase: bits 1, 2, 4
      run: null,                     // partida em andamento
      opt: { music: 8, sfx: 9, crt: false, shake: true, diff: 1 },
    }),
    hash(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); },
    sanitize(d) {
      const n = (v, a, b, def) => (Number.isFinite(+v) && v !== null ? U.clamp(Math.floor(+v), a, b) : def), o = S.blank(), N = KA.phases ? KA.phases.length : 8;
      if (!d || typeof d !== 'object') return o;
      o.unlocked = n(d.unlocked, 1, N, 1); o.done = !!d.done; o.hiscore = n(d.hiscore, 0, 99999999, 0); o.plays = n(d.plays, 0, 1e6, 0); o.introSeen = !!d.introSeen;
      if (d.best && typeof d.best === 'object') for (let i = 0; i < N; i++) { const b = d.best[i]; if (b && typeof b === 'object') o.best[i] = { rank: ['S', 'A', 'B', 'C'].includes(b.rank) ? b.rank : 'C', time: n(b.time, 0, 1e7, 0), score: n(b.score, 0, 99999999, 0) }; }
      if (d.stickers && typeof d.stickers === 'object') for (let i = 0; i < N; i++) { const v = n(d.stickers[i], 0, 7, 0); if (v) o.stickers[i] = v; }
      const r = d.run; if (r && typeof r === 'object') { o.run = { phase: n(r.phase, 0, N - 1, 0), lives: n(r.lives, 1, 99, 4), coins: n(r.coins, 0, 99, 0), score: n(r.score, 0, 99999999, 0), diff: n(r.diff, 0, 2, 1), cp: null, savedAt: n(r.savedAt, 0, 4102444800000, 0) }; try { const c = JSON.stringify(r.cp === undefined ? null : r.cp); if (c && c.length < 4000) o.run.cp = JSON.parse(c); } catch (e) { /* ignora */ } o.unlocked = Math.max(o.unlocked, o.run.phase + 1); }
      const p = d.opt; if (p && typeof p === 'object') o.opt = { music: n(p.music, 0, 10, 8), sfx: n(p.sfx, 0, 10, 9), crt: !!p.crt, shake: p.shake !== false, diff: n(p.diff, 0, 2, 1) };
      return o;
    },
    load() { S.data = S.blank(); try { const raw = localStorage.getItem(KEY); if (raw) S.data = S.sanitize(JSON.parse(raw)); } catch (e) { /* sem armazenamento: segue sem salvar */ } return S.data; },
    persist() { try { localStorage.setItem(KEY, JSON.stringify(S.data)); return true; } catch (e) { return false; } },
    fileText() { return JSON.stringify({ game: GAME, format: 1, exportedAt: new Date().toISOString(), save: S.data, check: S.hash(JSON.stringify(S.data)) }, null, 2); },
    exportFile() {
      try {
        const d = new Date(), p = v => String(v).padStart(2, '0'), url = URL.createObjectURL(new Blob([S.fileText()], { type: 'application/json' })), a = document.createElement('a');
        a.href = url; a.download = `kinhus-adventure-2-save-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`;
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500); return true;
      } catch (e) { return false; }
    },
    importText(txt) {
      let b; try { b = JSON.parse(txt); } catch (e) { return { ok: false, msg: 'ARQUIVO INVÁLIDO' }; }
      if (!b || b.game !== GAME || !b.save) return { ok: false, msg: 'NÃO É UM SAVE DO KINHU 2' };
      if (b.check !== S.hash(JSON.stringify(b.save))) return { ok: false, msg: 'ARQUIVO CORROMPIDO' };
      const d = S.sanitize(b.save); d.hiscore = Math.max(d.hiscore, S.data ? S.data.hiscore : 0); S.data = d; S.persist(); return { ok: true, msg: 'SAVE CARREGADO!' };
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
