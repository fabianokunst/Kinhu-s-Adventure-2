'use strict';
/* =========================================================
   Plataforma 2D: física, câmera, mapa de blocos, HERÓI (Kinhu
   visto de lado) e o CHINELO BUMERANGUE. Usado pelas fases de
   lado; a sensação do controle é a mesma em todas.

   "world" é qualquer objeto com:
     solids(x0, y0, x1, y1) => [{ x, y, w, h,
        one: true (só por cima), dx, dy (se move; já somado neste tick),
        ice, belt: ±n (esteira), bounce: n (mola), id/ref livres }, ...]
     gravity (opcional, padrão 1), wind (opcional), ladder(x, y) => bool (opcional), killY (opcional)
   Corpos: x = centro, y = PÉS, w, h.
   ========================================================= */
(function (root) {
  const KA = root.KA, U = KA.U, W = KA.W, H = KA.H;

  const P = KA.plat = {
    // move um corpo {x, y, w, h, vx, vy, drop} e resolve colisões. Marca ground, wall (-1|0|1), head, ride
    move(world, b) {
      const hw = b.w / 2, wasGround = b.ground; b.wall = 0; b.head = null; b.landed = false;
      // carona em plataforma que se move
      if (b.ride && b.ground) { b.x += b.ride.dx || 0; b.y += b.ride.dy || 0; if (b.ride.belt) b.x += b.ride.belt; }
      const S = world.solids(b.x - hw - Math.abs(b.vx) - 6, b.y - b.h - Math.abs(b.vy) - 8, b.x + hw + Math.abs(b.vx) + 6, b.y + Math.abs(b.vy) + 10);
      // horizontal
      b.x += b.vx;
      for (const r of S) {
        if (r.one || r.off) continue;
        if (b.x + hw > r.x && b.x - hw < r.x + r.w && b.y > r.y + 0.01 && b.y - b.h < r.y + r.h - 0.01) {
          const up = b.y - r.y; if (up <= (b.step === undefined ? 5 : b.step) && b.vy >= 0 && !S.some(q => q !== r && !q.one && !q.off && b.x + hw > q.x && b.x - hw < q.x + q.w && r.y > q.y && r.y - b.h < q.y + q.h)) { b.y = r.y; continue; } // sobe degrauzinho
          const fromL = b.x < r.x + r.w / 2; b.x = fromL ? r.x - hw : r.x + r.w + hw; b.wall = fromL ? 1 : -1; b.wallRef = r; if (U.sign(b.vx) === b.wall) b.vx = 0;
        }
      }
      // vertical
      const oy = b.y; b.y += b.vy; b.ground = false; let land = null;
      for (const r of S) {
        if (r.off || !(b.x + hw > r.x + 0.01 && b.x - hw < r.x + r.w - 0.01)) continue;
        if (b.vy >= 0) {
          const tol = 3 + Math.max(0, r.dy || 0) + (wasGround ? 2 : 0);
          if (r.one ? !(b.drop > 0) && oy <= r.y + tol && b.y >= r.y - 0.01 : b.y >= r.y - 0.01 && b.y - b.h < r.y + r.h && oy <= r.y + tol + 4) { if (!land || r.y < land.y) land = r; }
        } else if (!r.one && b.y - b.h < r.y + r.h && b.y > r.y + r.h && oy - b.h >= r.y + r.h - 4) { b.y = r.y + r.h + b.h; b.vy = 0; b.head = r; }
      }
      // gruda em descidas e plataformas que descem
      if (!land && wasGround && b.vy >= 0 && !(b.drop > 0)) for (const r of S) if (!r.off && b.x + hw > r.x && b.x - hw < r.x + r.w && r.y >= b.y - 1 && r.y - b.y <= 4) { if (!land || r.y < land.y) land = r; }
      if (land) { b.landed = !wasGround; b.fallV = b.vy; b.y = land.y; b.vy = land.bounce ? -land.bounce : 0; b.ground = !land.bounce; b.ride = land; if (land.bounce) b.bounced = land; } else b.ride = null;
      if (b.drop > 0) b.drop--;
      return b;
    },
    // caixa do corpo {x,y,w,h} com x,y no canto (para U.overlap)
    box: (b, m = 0) => ({ x: b.x - b.w / 2 + m, y: b.y - b.h + m, w: b.w - m * 2, h: b.h - m * 2 }),
    touch: (a, b, m = 0) => U.overlap(P.box(a, m), P.box(b, m)),
  };

  /* ---------- mapa de blocos em texto ----------
     new KA.TileMap({ rows: ['....', '####'], ts: 16, solid: '#=', one: '-', extra: ch => ({...}) })
     at(tx,ty) letra | set(tx,ty,ch) | solids(...) */
  KA.TileMap = class {
    constructor(o) { this.ts = o.ts || 16; this.rows = o.rows.map(r => r.split('')); this.h = this.rows.length; this.w = Math.max(...this.rows.map(r => r.length)); this.solidSet = new Set(o.solid || '#'); this.oneSet = new Set(o.one || '-'); this.extra = o.extra || null; this.pw = this.w * this.ts; this.ph = this.h * this.ts; this.dyn = []; }
    at(x, y) { const r = this.rows[y]; return r && r[x] !== undefined ? r[x] : y < 0 ? '.' : x < 0 || x >= this.w ? '#' : '.'; }
    set(x, y, c) { if (this.rows[y]) this.rows[y][x] = c; }
    isSolid(x, y) { return this.solidSet.has(this.at(x, y)); }
    solidAt(px, py) { return this.isSolid(Math.floor(px / this.ts), Math.floor(py / this.ts)); }
    solids(x0, y0, x1, y1) {
      const T = this.ts, out = [];
      for (let y = Math.floor(y0 / T); y <= Math.floor(y1 / T); y++) for (let x = Math.floor(x0 / T); x <= Math.floor(x1 / T); x++) { const c = this.at(x, y); if (this.solidSet.has(c)) out.push(Object.assign({ x: x * T, y: y * T, w: T, h: T, tx: x, ty: y, ch: c }, this.extra && this.extra(c))); else if (this.oneSet.has(c)) out.push(Object.assign({ x: x * T, y: y * T, w: T, h: T, one: true, tx: x, ty: y, ch: c }, this.extra && this.extra(c))); }
      for (const d of this.dyn) if (!d.off && d.x < x1 && d.x + d.w > x0 && d.y < y1 && d.y + d.h > y0) out.push(d); // plataformas móveis, caixas...
      return out;
    }
  };

  /* ---------- câmera de lado ---------- */
  KA.Cam = class {
    constructor(x0, y0, x1, y1) { this.x0 = x0; this.y0 = y0; this.x1 = x1; this.y1 = y1; this.x = x0; this.y = y0; this.lx = 0; }
    // olha um pouco à frente; na vertical só acompanha quando pisa (como no SNES)
    follow(h, o = {}) {
      this.lx = U.approach(this.lx, (h.face || 1) * (o.look === undefined ? 40 : o.look), 1.4);
      const tx = h.x + this.lx - W / 2, ty = h.y - (o.oy || H * 0.64), dx = tx - this.x; this.x += U.clamp(dx * 0.12, -7, 7);
      const dy = ty - this.y; if (h.ground || dy > 26 || dy < -70 || h.climb) this.y += U.clamp(dy * (h.ground ? 0.1 : 0.16), -7, 9);
      return this.limit();
    }
    limit() { this.x = U.clamp(this.x, this.x0, Math.max(this.x0, this.x1 - W)); this.y = U.clamp(this.y, this.y0, Math.max(this.y0, this.y1 - H)); return this; }
    snap(h, o = {}) { this.lx = (h.face || 1) * 40; this.x = h.x + this.lx - W / 2; this.y = h.y - (o.oy || H * 0.64); return this.limit(); }
    get ix() { return Math.round(this.x); } get iy() { return Math.round(this.y); }
    sees(x, y, m = 32) { return x > this.x - m && x < this.x + W + m && y > this.y - m && y < this.y + H + m; }
  };

  /* ---------- atores do Kinhu (um por roupa, com cache de sprites) ---------- */
  const acts = {};
  KA.heroActor = (look = 'kinhu') => acts[look] || (acts[look] = KA.actor(KA.look[look], { s: 1.08, w: 64, h: 64, oy: 56 }));
  const YAW = 62;
  KA.heroTasks = (look = 'kinhu', names = ['idle', 'walk', 'run', 'jump', 'fall', 'land', 'duck', 'skid', 'throw', 'airthrow', 'hurt']) => { const a = KA.heroActor(look); return a.tasks(names, [YAW, -YAW]).concat(a.tasks(['idle'], [28, 0, -28])); };

  /* =========================================================
     HERÓI. new KA.Hero(world, x, y, { look: 'kinhu', armed: true, run: true })
       update() lê KA.input (ou passe um objeto de ações)
       draw(g, cam)          desenha com invencibilidade piscando
       hurt(deX, dano)       devolve true se acertou; na última vida roda a morte e chama KA.game.die()
       bounce(v)             quica (pisou em inimigo)
       lock = true           ignora o jogador (cenas); auto = {right:true} controla por roteiro
       eventos por tick: jumped, landed, threw, bumped (bloco na cabeça)
     ========================================================= */
  KA.Hero = class {
    constructor(world, x, y, o = {}) {
      Object.assign(this, { world, x, y, w: 14, h: 35, vx: 0, vy: 0, face: 1, yaw: YAW, ground: false, ride: null, coyote: 0, jbuf: 0, inv: 0, t: 0, anim: 'idle', at: 0, throwT: 0, hurtT: 0, landT: 0, duck: false, dead: false, deadT: 0, lock: false, auto: null, drop: 0, climb: false, sx: 1, sy: 1, look: 'kinhu', armed: true, shots: [], maxShots: 1, walkV: 1.75, runV: 3.0, jumpV: 7.3, visible: true, pose: null, tint: null }, o);
    }
    get actor() { return KA.heroActor(this.look); }
    get cx() { return this.x; } get cy() { return this.y - this.h / 2; }
    box(m = 2) { return P.box(this, m); }
    update(inp) {
      this.t++; this.jumped = this.threw = this.bumped = null; this.landed = false;
      if (this.dead) { this._dying(); for (const s of this.shots) s.update(); return; }
      const I = KA.input, on = a => (this.lock || KA.ui.busy ? !!(this.auto && this.auto[a]) : inp ? !!inp[a] : I.down(a)), hit = a => { const n = on(a), h = n && !(this._pv && this._pv[a]); return this.lock || inp || KA.ui.busy ? h : I.pressed(a); };
      const L = on('left'), R = on('right'), D = on('down'), Up = on('up'), aH = on('a'), bH = on('b'), aP = hit('a'), bP = hit('b'); const pv = { a: aH, b: bH };
      const w = this.world, G = (w.gravity === undefined ? 1 : w.gravity), ice = this.ride && this.ride.ice;
      if (this.inv > 0) this.inv--; if (this.throwT > 0) this.throwT--; if (this.landT > 0) this.landT--;
      if (this.hurtT > 0) { this.hurtT--; this.vx *= 0.96; } else {
        // escada
        if (w.ladder) { const on = w.ladder(this.x, this.y - 12); if (!this.climb && on && (Up || (D && !this.ground)) && this.vy > -3) { this.climb = true; this.vx = 0; } if (this.climb && !w.ladder(this.x, this.y - 6) && !w.ladder(this.x, this.y + 2)) this.climb = false; }
        if (this.climb) { this.vx = ((R ? 1 : 0) - (L ? 1 : 0)) * 0.9; this.vy = ((D ? 1 : 0) - (Up ? 1 : 0)) * 1.5; if (aP) { this.climb = false; this._jump(5.4); } }
        else {
          this.duck = D && this.ground && !L && !R ? true : D && this.ground && Math.abs(this.vx) > 0.5 ? this.duck : D && this.ground;
          const top = bH && this.run !== false ? this.runV : this.walkV, acc = (this.ground ? (ice ? 0.05 : 0.15) : 0.12), dir = this.duck && this.ground ? 0 : (R ? 1 : 0) - (L ? 1 : 0);
          if (dir) { const turning = this.vx * dir < 0; this.vx += dir * (turning && this.ground && !ice ? acc * 2.2 : acc); this.face = dir; } else this.vx *= this.ground ? (ice ? 0.985 : 0.8) : 0.965;
          if (Math.abs(this.vx) < 0.05) this.vx = 0;
          if (Math.abs(this.vx) > top) this.vx = U.sign(this.vx) * Math.max(top, Math.abs(this.vx) - 0.12);
          if (w.wind) this.vx += w.wind * (this.ground ? 0.5 : 1);
          this.skid = this.ground && dir && this.vx * dir < -0.8; if (this.skid && this.t % 4 === 0) KA.fx.dust(this.x + dir * -4, this.y, 1);
          // pulo: tolerância na beirada + memória do botão + altura variável
          if (aP) this.jbuf = 7; else if (this.jbuf > 0) this.jbuf--;
          this.coyote = this.ground ? 6 : Math.max(0, this.coyote - 1);
          if (this.jbuf > 0 && this.coyote > 0) { if (D && this.ride && this.ride.one) { this.drop = 10; this.jbuf = this.coyote = 0; this.ground = false; this.y += 2; } else this._jump(this.jumpV + Math.abs(this.vx) * 0.28); }
          this.vy += (this.vy < 0 && aH ? 0.32 : 0.62) * G; if (this.vy > 7.6) this.vy = 7.6;
        }
        // chinelada
        if (bP && this.armed && this.shots.length < this.maxShots && !this.climb) {
          this.throwT = 14; this.threw = true; KA.audio.sfx('throw'); const s = new KA.Chinelo(this, Up ? (L || R ? this.face * 0.7 : 0) : this.face, Up ? -1 : D && !this.ground ? 1 : 0); this.shots.push(s);
        }
      }
      if (this.hurtT > 0) { this.vy += 0.5 * G; if (this.vy > 7.6) this.vy = 7.6; }
      this.h = this.duck ? 22 : 35;
      const vy0 = this.vy; P.move(w, this); if (this.head) { this.bumped = this.head; KA.audio.sfx('bump'); }
      if (this.bounced) { KA.audio.sfx('spring'); this.jumped = true; this.sx = 0.7; this.sy = 1.35; this.bounced = null; }
      if (this.landed) { this.landT = vy0 > 5 ? 7 : 0; if (vy0 > 3) { KA.fx.dust(this.x, this.y, 3); this.sx = 1.18; this.sy = 0.84; KA.audio.sfx('land', { vol: 0.5 }); } }
      if (w.killY !== undefined && this.y - this.h > w.killY) { this.kill('buraco'); }
      this.sx += (1 - this.sx) * 0.2; this.sy += (1 - this.sy) * 0.2;
      for (const s of this.shots) s.update(); this.shots = this.shots.filter(s => s.alive);
      const ty = this.face > 0 ? YAW : -YAW; this.yaw = U.approach(this.yaw, ty, 26); this._anim(); this._pv = pv;
    }
    _jump(v) { this.vy = -v; this.ground = false; this.coyote = this.jbuf = 0; this.ride = null; this.jumped = true; this.sx = 0.84; this.sy = 1.16; KA.audio.sfx('jump'); KA.fx.dust(this.x, this.y, 2); }
    bounce(v = 5.2) { this.vy = KA.input.down('a') ? -v - 2.4 : -v; this.ground = false; this.ride = null; this.sx = 1.15; this.sy = 0.85; }
    _anim() {
      const v = Math.abs(this.vx); let a = 'idle';
      if (this.pose) a = this.pose; else if (this.hurtT > 0) a = 'hurt'; else if (this.throwT > 0) a = this.ground ? 'throw' : 'airthrow'; else if (this.climb) a = 'climb'; else if (!this.ground) a = this.vy < 1.2 ? 'jump' : 'fall'; else if (this.duck) a = 'duck'; else if (this.skid) a = 'skid'; else if (this.landT > 0 && v < 1) a = 'land'; else if (this.wall && v < 0.3 && (this._pv && (KA.input.down('left') || KA.input.down('right')) && !this.lock) && this.wallRef && this.wallRef.push) a = 'push'; else if (v > 2.2) a = 'run'; else if (v > 0.25) a = 'walk';
      if (a !== this.anim) { this.anim = a; this.at = 0; }
      this.at += a === 'walk' ? v * 0.62 : a === 'run' ? v * 0.42 : a === 'climb' ? (Math.abs(this.vy) + Math.abs(this.vx) > 0.2 ? 1 : 0) : 1;
      if ((a === 'walk' || a === 'run') && this.ground && Math.floor(this.at / 15) !== this._st) { this._st = Math.floor(this.at / 15); KA.audio.sfx('step', { vol: a === 'run' ? 0.35 : 0.2 }); if (a === 'run') KA.fx.dust(this.x - this.face * 5, this.y, 1); }
    }
    sprite() { if (this.climb && !this.pose) return this.actor.at('climb', this.at, 180); const an = this.actor.anim(this.anim); if (this.anim === 'throw' || this.anim === 'airthrow') return this.actor.get(this.anim, U.clamp((14 - this.throwT) / 14, 0, 0.99), this.face > 0 ? YAW : -YAW); const y = Math.abs(this.yaw) === YAW ? this.yaw : this.anim === 'idle' ? (this.yaw > 14 ? 28 : this.yaw < -14 ? -28 : 0) : this.face > 0 ? YAW : -YAW; return this.actor.at(this.anim, this.at, y, this.extra); }
    draw(g, cam) {
      for (const s of this.shots) s.draw(g, cam); if (!this.visible) return; KA.ui.heroi = { x: this.x - cam.ix, y: this.y - cam.iy, q: KA.ui.q };
      if (this.dead) { const k = this.deadT; g.sprEx(this.actor.get('hurt', 0, this.face * YAW), this.dx - cam.ix, this.dy - cam.iy, { s: this.ds, rot: this.drot }); return; }
      if (this.inv > 0 && this.hurtT <= 0 && (this.t >> 1) & 1) return;
      const b = this.sprite(), sq = Math.abs(this.sx - 1) + Math.abs(this.sy - 1) > 0.03, x = this.x - cam.ix, y = this.y - cam.iy + 1;
      if (sq || this.tint) g.sprEx(b, x, y, { sx: this.sx, sy: this.sy, tint: this.tint || undefined }); else g.spr(b, x, y);
    }
    // leva dano. Devolve true se valeu
    hurt(fromX, n = 1) {
      if (this.inv > 0 || this.dead || this.lock || KA.game.clearing) return false;
      const morreu = KA.game.damage(n); this.inv = 90; this.hurtT = 22; this.climb = false; this.vx = (fromX === undefined ? -this.face : this.x < fromX ? -1 : 1) * 2.2; this.vy = -3.6; this.ground = false; this.ride = null; this.duck = false; KA.fx.hitstop(5); KA.fx.burst(this.x, this.cy, { n: 8, cols: ['#ffffff', '#ff9a90', '#ee3040'], spd: 2.6 });
      if (morreu) this.kill('dano', true); return true;
    }
    kill(how = 'dano', already) { if (this.dead || KA.game.clearing) return; if (!already) { KA.game.hp = 0; KA.game.stats.hits++; } this.dead = true; this.how = how; this.deadT = 0; this.dx = this.x; this.dy = Math.min(this.y, how === 'buraco' && this.world.killY !== undefined ? this.world.killY - 30 : this.y) - 20; this.dvy = 0; this.ds = 1; this.drot = 0; KA.audio.stop(0.05); KA.audio.sfx('die'); }
    // morte no estilo "scale" do SNES: para, gira e voa na direção da tela
    _dying() { const t = ++this.deadT; if (t < 22) return; if (t === 22) { this.dvy = -6.8; } this.dvy += 0.24; this.dy += this.dvy; this.ds = 1 + (t - 22) * 0.05; this.drot += 0.2 * this.face; if (t === 84) KA.game.die(); }
  };

  /* ---------- chinelo bumerangue ----------
     acerta na ida e na volta. A fase testa: for (const s of hero.shots) if (s.hits(inimigo)) {...; s.mark(inimigo);} */
  KA.Chinelo = class {
    constructor(o, dx, dy) { this.o = o; this.x = o.x + (dx || 0) * 10; this.y = o.y - (o.duck ? 12 : 22) + dy * 8; const v = 6.4; this.vx = dx * v + o.vx * 0.4; this.vy = dy * v; this.t = 0; this.back = false; this.alive = true; this.w = 14; this.h = 12; this.seen = new Map(); this.dmg = 1; }
    update() {
      this.t++; const o = this.o, w = o.world;
      if (!this.back) { this.x += this.vx; this.y += this.vy; this.vx *= 0.955; this.vy *= 0.955; if (this.t > 24) this.back = true; if (w.solids && this.t > 2) for (const r of w.solids(this.x - 5, this.y - 4, this.x + 5, this.y + 4)) if (!r.one && !r.off && this.x + 4 > r.x && this.x - 4 < r.x + r.w && this.y + 3 > r.y && this.y - 3 < r.y + r.h) { this.back = true; this.hitWall = r; KA.audio.sfx('tac'); KA.fx.spark(this.x, this.y, { size: 4 }); break; } if (this.back) this.seen.clear(); }
      else { const dx = o.x - this.x, dy = o.y - 20 - this.y, d = Math.hypot(dx, dy) || 1, v = Math.min(8.5, 2 + (this.t - 20) * 0.35); this.x += (dx / d) * v; this.y += (dy / d) * v; if (d < 14) { this.alive = false; KA.audio.sfx('catch', { vol: 0.5 }); } if (this.t > 240) this.alive = false; }
      if (this.t % 3 === 0) KA.fx.add({ x: this.x, y: this.y, life: 9, size: 3, c: '#ff9a80', kind: 'dot' });
    }
    // corpo b = {x (centro), y (pés), w, h}. cada alvo só leva 1 golpe na ida e 1 na volta
    hits(b) { return this.alive && !this.seen.has(b) && Math.abs(this.x - b.x) < (this.w + b.w) / 2 && this.y + this.h / 2 > b.y - b.h && this.y - this.h / 2 < b.y; }
    mark(b, volta) { this.seen.set(b, 1); if (volta) this.back = true; KA.fx.spark(this.x, this.y, { size: 7 }); }
    draw(g, cam) { KA.item.draw(g, 'chinelo', this.x - cam.ix, this.y - cam.iy, this.t); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
