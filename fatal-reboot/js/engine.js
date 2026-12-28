// The fight simulation (fixed 60 steps per second) and its in-world drawing.
const GRAV = .82, BUF = 8, ROUND = 60 * 60;
const BLANK = () => ({ l: 0, r: 0, u: 0, d: 0, L: 0, H: 0, S: 0, U: 0 });

class Fighter {
  constructor(c, side, F) {
    this.c = c; this.F = F; this.side = side; this.wins = 0; this.max = c.hp; this.meter = 0; this.pose = POSE.idle.slice();
    this.moves = {}; for (const k in NORMALS) { const m = this.moves[k] = { id: k, ...NORMALS[k], spec: { ...NORMALS[k].spec } }; m.spec.dmg *= c.pow; if (m.spec.heavy && c.pow > 1.05) m.st += 1; }
    SPECIALS[c.id].forEach((m, i) => this.moves['s' + i] = { id: 's' + i, slot: i, lvl: i === 3 ? 4 : 3, ac: 1, ...m });
    this.stat = { hits: 0, combo: 0, dmg: 0 }; this.reset();
  }
  reset() {
    Object.assign(this, { x: STAGE / 2 + (this.side ? 210 : -210), y: 0, vx: 0, vy: 0, face: this.side ? -1 : 1, hp: this.max, shown: this.max, state: 'idle', t: 0, move: null, stun: 0, inv: 0, combo: 0, taken: 0, juggle: 0, slow: 0, lock: 0, haste: 0, cd: [0, 0, 0, 0], buf: { L: 0, H: 0, S: 0, U: 0 }, prev: BLANK(), inp: BLANK(), tap: [0, 0], flash: 0, sway: 0, chute: 0, struck: 0, hold: null, comboShow: 0, comboN: 0, wt: 0, vis: 1, expr: 'n' });
  }
  get grounded() { return this.y <= 0; }
  get crouching() { return this.state === 'crouch' || (this.state === 'attack' && this.move.low) || (this.state === 'block' && this.inp.d); }
  set(s, t = 0) { this.state = s; this.t = t; }
  hurt() { // hurtbox [x0, x1, y0, y1]
    const w = 32 + (this.c.build.sh - 34); let h = this.crouching ? 165 : 262, y = this.y;
    if (this.state === 'launch') h = 170; else if (!this.grounded) { y += 40; h = 200; }
    return [this.x - w, this.x + w, y, y + h];
  }
  start(id) {
    const m = this.moves[id]; this.move = m; this.struck = 0; this.set('attack'); this.buf.L = this.buf.H = this.buf.S = this.buf.U = 0;
    if (m.slot != null) {
      this.F.word(this, this.c.specials[m.slot][0], m.slot === 3 ? '#ffcf1f' : '#ffffff', 1);
      if (m.slot === 3) { this.meter = 0; this.F.freeze = 62; this.F.cut = { f: this, t: 0 }; this.inv = 80; this.F.emit('ult', { a: this }); Snd.play('ult'); }
      else { this.cd[m.slot] = m.cd; this.meter = Math.min(100, this.meter + 3); Snd.play('special'); }
    } else Snd.play(m.lvl > 1 ? 'swing' : 'swish');
    if (m.inv) this.inv = Math.max(this.inv, m.inv);
  }
  canSpecial(i) {
    const m = this.moves['s' + i]; if (this.lock) return false;
    if (i === 3) return this.meter >= 100;
    return this.cd[i] <= 0 && !(m.max && this.F.things.filter(e => e.own === this && ['bug', 'trap', 'slip', 'drone'].includes(e.k)).length >= m.max);
  }
  // Try to start an attack stronger than lvl from the buffered buttons
  tryAttack(lvl, chain) {
    const b = this.buf, i = this.inp, fwd = this.face > 0 ? i.r : i.l;
    if (!this.grounded) { if (lvl < 1) { if (b.H) return this.start('airH'), 1; if (b.L) return this.start('airL'), 1; } return 0; }
    if (b.U && lvl < 4 && this.canSpecial(3)) return this.start('s3'), 1;
    if (b.S && lvl < 3) { const s = i.d ? 2 : fwd ? 1 : 0; if (this.canSpecial(s)) return this.start('s' + s), 1; if (b.S === BUF - 1) { Snd.play('deny'); if (this.lock) this.F.word(this, 'LOCKED!', '#8dff5a'); } }
    if (b.L && b.H && lvl < 1) return this.start('throw'), 1;
    if (b.H && lvl < 2) return this.start(i.d ? 'upper' : 'heavy'), 1;
    if (b.L && (lvl < 1 || (lvl < 2 && chain && this.chainN < 3))) { this.chainN = lvl < 1 ? 1 : this.chainN + 1; return this.start(i.d ? 'low' : this.move && this.move.id === 'jab' && lvl === 1 ? 'jab2' : 'jab'), 1; }
    return 0;
  }
  step(inp) {
    const F = this.F, o = F.other(this); this.inp = inp;
    for (const k of ['L', 'H', 'S', 'U']) { if (inp[k] && !this.prev[k]) this.buf[k] = BUF; else if (this.buf[k]) this.buf[k]--; }
    const tapF = this.face > 0 ? inp.r && !this.prev.r : inp.l && !this.prev.l, tapB = this.face > 0 ? inp.l && !this.prev.l : inp.r && !this.prev.r;
    const fwd = this.face > 0 ? inp.r : inp.l, bwd = this.face > 0 ? inp.l : inp.r; this.prev = { ...inp };
    this.tap[0]--; this.tap[1]--; this.t++; this.expr = 'n';
    for (const k of ['inv', 'slow', 'lock', 'haste', 'flash', 'comboShow']) if (this[k] > 0) this[k]--;
    for (let i = 0; i < 3; i++) if (this.cd[i] > 0) this.cd[i]--;
    this.shown = this.combo || this.hold ? this.shown : lerp(this.shown, this.hp, .08);
    const sp = this.c.spd * (this.slow ? .5 : 1) * (this.haste ? 1.4 : 1); let target = 'idle', rate = .28;
    switch (this.state) {
      case 'idle': case 'walk': case 'crouch': {
        this.combo = 0; this.juggle = 0; this.face = o.x >= this.x ? 1 : -1; this.chainN = 0;
        if (this.tryAttack(0)) { target = this.move.poses[0]; break; }
        if (inp.u) { this.set('jump'); this.vy = 16.4; this.vx = (inp.r - inp.l) * sp * 1.12; this.y = 1; Snd.play('jump'); F.emit('jump', { a: this }); target = 'jump'; break; }
        if (tapF) { if (this.tap[0] > 0) { this.set('dash'); this.vx = this.face * 13 * (this.slow ? .6 : 1); Snd.play('swish'); F.emit('dash', { a: this, dir: this.face }); break; } this.tap[0] = 14; }
        if (tapB) { if (this.tap[1] > 0) { this.set('back'); this.vx = -this.face * 12.5; this.inv = 7; Snd.play('swish'); F.emit('dash', { a: this, dir: -this.face }); break; } this.tap[1] = 14; }
        const threat = bwd && F.threat(this);
        if (inp.d) { this.state = 'crouch'; this.vx = 0; target = threat ? 'guardC' : 'crouch'; }
        else if (inp.l !== inp.r) { this.state = 'walk'; const dir = inp.r ? 1 : -1; this.vx = threat ? 0 : dir * sp * (dir === this.face ? 1 : .8); this.wt += this.vx * this.face * .034; target = threat ? 'guard' : 'walk'; }
        else { this.state = 'idle'; this.vx = 0; }
        break;
      }
      case 'dash': target = 'dash'; rate = .4; if (this.t > 4 && this.tryAttack(0)) break; if (this.t > 15) { this.vx = 0; this.set('idle'); } break;
      case 'back': target = 'back'; rate = .4; this.vx *= .95; if (this.t > 17) { this.vx = 0; this.set('idle'); } break;
      case 'jump': target = this.vy > 0 ? 'jump' : 'fall'; if (this.chute) { target = 'chute'; this.vx = (inp.r - inp.l) * 4; } if (this.tryAttack(0)) break; if (this.grounded) this.land(); break;
      case 'attack': [target, rate] = this.stepAttack(o); break;
      case 'block': target = inp.d ? 'guardC' : 'guard'; rate = .5; this.vx *= .84; if (--this.stun <= 0) this.set('idle'); break;
      case 'hit': target = this.gut ? 'gut' : 'hit'; rate = .5; this.expr = 'h'; this.vx *= .86; if (--this.stun <= 0) this.set('idle'); break;
      case 'launch': target = 'air'; rate = .3; this.expr = 'h'; if (this.grounded && this.vy <= 0) { if (this.t > 4) { this.set('down'); this.vx *= .4; Snd.play('thud'); F.richFx ? F.emit('thud', { a: this, x: this.x }) : F.puff(this.x, 6, '#d9d2c4', 8); F.shake = Math.max(F.shake, 6); this.inv = 60; } } break;
      case 'down': target = 'down'; rate = .35; this.expr = this.hp <= 0 ? 'd' : 'h'; this.vx *= .85; this.combo = 0; this.inv = 30; if (this.hp > 0 && this.t > (inp.u || inp.l || inp.r ? 20 : 34)) { this.set('getup'); } break;
      case 'getup': target = 'crouch'; rate = .22; this.vx = 0; this.inv = 16; if (this.t > 15) this.set('idle'); break;
      case 'dizzy': target = 'dizzy'; this.expr = 'h'; this.vx *= .8; if (--this.stun <= 0) { this.set('idle'); this.inv = 20; } break;
      case 'held': target = 'hit'; rate = .5; this.expr = 'h'; this.vx = 0; break;
      case 'throwing': {
        const h = this.hold; target = this.t < 16 ? 'grabS' : this.t < 26 ? 'lift' : 'swingF'; rate = .35; this.expr = 'a'; this.vx = 0;
        if (this.t < 24) { h.x = lerp(h.x, this.x + this.face * 72, .4); h.y = this.t < 16 ? 0 : (this.t - 16) * 13; if (this.t > 16) h.pose = h.pose.map((v, i) => lerp(v, POSE.air[i], .3)); }
        if (this.t === 24) { const s = h.heldBy; h.set('launch'); h.vy = 6; h.vx = this.face * 11; h.y = 90; h.combo = 1; F.damage(this, h, s.dmg, 1); if (s.steal) { const m = Math.min(h.meter, s.steal); h.meter -= m; this.meter = Math.min(100, this.meter + m); F.word(this, 'ACQUIRED!', '#ffcf1f'); } if (s.heal) { this.hp = Math.min(this.max, this.hp + s.heal); F.puff(this.x, 180, '#ff9cc4', 12); } Snd.play('heavy'); F.shake = 14; F.richFx ? F.emit('throw', { a: this, d: h, x: h.x, y: 150, dir: this.face }) : F.sparks(h.x, 150, '#ffffff', 1.3); }
        if (this.t > 46) { this.hold = null; this.set('idle'); }
        break;
      }
      case 'win': target = 'win'; rate = .16; this.expr = 'w'; this.vx = 0; break;
      case 'lose': target = 'lose'; rate = .12; this.expr = 'h'; this.vx = 0; break;
    }
    // physics
    if (!this.grounded || this.vy > 0) { this.y += this.vy; this.vy -= this.chute && this.vy < 0 ? .05 : GRAV; if (this.chute && this.vy < -3.2) this.vy = -3.2; if (this.y <= 0) { this.y = 0; this.vy = 0; } }
    this.x += this.vx;
    this.sway = lerp(this.sway, clamp(this.vx * this.face * .5, -6, 6), .12);
    let P = POSE[target];
    if (target === 'walk') { P = POSE.idle.slice(); const s = Math.sin(this.wt), q = Math.cos(this.wt); P[6] += 17 + s * 30; P[7] += 18 + s * 24 - Math.max(0, q) * 34; P[8] -= 21 + s * 30; P[9] -= 6 + s * 24 + Math.max(0, -q) * 34; P[2] += s * 7; P[4] -= s * 7; }
    else if (target === 'idle') { P = POSE.idle.slice(); const s = Math.sin(F.t * .09 + this.side * 2); P[0] += s * 1.6; P[2] += s * 5; P[3] += s * 4; P[4] -= s * 4; P[6] += s * 2; P[7] -= s * 3; P[8] += s * 2; P[9] -= s * 3; }
    else if (target === 'win') { P = POSE.win.slice(); const s = Math.abs(Math.sin(F.t * .13)); P[11] = s * 12; P[2] += s * 12; }
    else if (target === 'dizzy') { P = POSE.dizzy.slice(); P[0] += Math.sin(F.t * .12) * 12; P[1] += Math.cos(F.t * .12) * 14; }
    for (let i = 0; i < 14; i++) this.pose[i] = lerp(this.pose[i], P[i], rate);
  }
  land() { this.set('idle'); this.vx = 0; this.chute = 0; Snd.play('land'); this.F.puff(this.x, 4, '#d9d2c4', 4); this.F.emit('land', { a: this }); }
  stepAttack(o) {
    const m = this.move, F = this.F, t = this.t, [w, s, r] = m.poses; let pose = w, rate = .34; this.expr = t >= m.st ? 'a' : 'n';
    if (!m.air) this.vx *= m.dash ? .8 : .7;
    // a second button in the first frames turns a normal into a throw
    if (t < 5 && this.grounded && ((m.id === 'jab' && this.buf.H) || (m.id === 'heavy' && this.buf.L))) { this.start('throw'); return ['castW', .4]; }
    if (m.hop && t === m.hop[0]) { this.vy = m.hop[1]; this.y = 1; } if (m.hop && t > m.hop[0] && t < m.st) this.vx = this.face * 7;
    if (m.warp) { if (t === 7) { F.puff(this.x, 130, '#00d9b8', 16); this.vis = 0; this.inv = 14; Snd.play('warp'); } if (t === 17) { const side = Math.sign(o.x - this.x) || 1; this.x = clamp(o.x + side * 105, 60, STAGE - 60); this.face = Math.sign(o.x - this.x) || -side; this.vis = 1; F.puff(this.x, 130, '#00d9b8', 16); this.pose = POSE.swingW.slice(); } if (t > 17) pose = 'swingW'; }
    if (t === m.st && m.slot != null) F.emit('cast', { a: this, m }); if (t === 1 && m.slot == null && m.lvl > 1) F.emit('windup', { a: this, m });
    if (t === m.st) { if (m.fire) m.fire(this, F); if (m.fly) { this.vy = m.fly; this.y = 1; this.vx = this.face * 4; } if (m.arc && !F.richFx) F.fx.push({ k: 'arc', f: this, t: 0, n: 11, c: this.c.col }); }
    const act = t >= m.st && t < m.st + m.ac;
    if (act) {
      if (m.dash) { this.vx = this.face * m.dash; if (m.trail && t % 3 === 0) F.ghost(this); }
      if (m.counter && t === m.st) F.word(this, 'Please, take a seat', '#ff9cc4', 1);
      if (m.multi && t > m.st && (t - m.st) % m.multi === 0) { this.struck = 0; Snd.play('swish'); }
      if (m.spec && !this.struck) {
        const b = m.box, x0 = this.face > 0 ? this.x + b[0] : this.x - b[0] - b[2], y1 = this.y + b[1];
        const last = m.multi && t >= m.st + m.ac - m.multi;
        if (F.overlap(o, x0, x0 + b[2], y1 - b[3], y1)) { const sp = last ? { ...m.spec, kb: 13, vy: Math.max(m.spec.vy || 0, 9), knock: 1, heavy: 1 } : m.spec; const res = F.strike(this, o, sp, this.face, clamp((x0 + (this.face > 0 ? b[2] : 0)), o.x - 30, o.x + 30), clamp(y1 - 30, o.y + 40, o.y + 220)); if (this.state !== 'attack') return ['grabS', .4]; if (res) { this.struck = res; if (m.dash && !m.multi && !m.gantt) this.vx *= .2; } }
      }
    }
    if (t >= m.st) { pose = s; rate = .62; if (m.multi && m.dash) { pose = (t / 5 | 0) % 2 ? s : r; rate = .75; } }
    if (t >= m.st + m.ac + 5) { pose = r; rate = m.fly ? .3 : .2; }
    if (m.roll && t < m.st + m.ac) pose = 'tuck';
    if (m.air) { if (this.grounded) this.land(); return [pose, rate]; }
    if (this.struck && t > m.st && !m.fly && this.tryAttack(m.lvl, 1)) return [this.move.poses[0], .4];
    if (m.fly) { if (m.chute && t > m.st + m.ac) { this.chute = 1; this.set('jump'); return ['chute', .3]; } if (t > m.st + 4 && this.grounded) { if (t < m.st + m.ac + 8) this.t = Math.max(t, m.st + m.ac); if (this.t > m.st + m.ac + m.re) this.set('idle'); this.vx = 0; } return [pose, rate]; }
    if (t >= m.st + m.ac + m.re && this.grounded) { this.set(this.inp.d ? 'crouch' : 'idle'); this.vx = 0; }
    return [pose, rate];
  }
}

class Fight {
  // Presentation hook: the stage listens here for physics and particle effects. The simulation never reads anything back.
  emit(k, o) { if (this.onFx) this.onFx(k, o); }
  constructor(o) { // {a, b: fighter ids, arena, ai:[lvl|null, lvl|null], training, onEnd}
    Object.assign(this, { t: 0, things: [], fx: [], words: [], shake: 0, freeze: 0, cut: null, dark: 0, crt: 0, white: 0, decal: null, camX: 360, zoom: 1, round: 1, phase: 'intro', pt: 0, timer: ROUND, id: 0, slowmo: 0 }, o);
    this.f = [new Fighter(BY_ID[o.a], 0, this), new Fighter(BY_ID[o.b], 1, this)];
    this.brains = o.ai.map((l, i) => l == null ? null : new Brain(l, this.f[i], this));
    this.fans = this.arena.fans.filter(i => i !== o.a && i !== o.b).slice(0, this.arena.fanAt.length).map(i => BY_ID[i]);
  }
  other(f) { return this.f[f.side ^ 1]; }
  shot(f, k, o) {
    const e = { k, own: f, id: ++this.id, t: 0, vx: 0, vy: 0, y: 0, w: 0, h: 0, life: 110, hits: 1, every: 0, cool: 0, dir: f.face, ...o };
    e.x = o.abs ? o.x : back(f, o.x || 0); e.vx = o.abs && k === 'packet' ? o.vx : (o.vx || 0) * f.face; if (k === 'packet') e.dir = Math.sign(o.vx); this.things.push(e); return e;
  }
  overlap(o, x0, x1, y0, y1) { const h = o.hurt(); return x0 < h[1] && x1 > h[0] && y0 < h[3] && y1 > h[2]; }
  threat(f) { const o = this.other(f); if (o.state === 'attack' && o.t < o.move.st + o.move.ac + 3 && Math.abs(o.x - f.x) < (o.move.dash ? 330 : 250)) return 1; return this.things.some(e => e.own !== f && e.spec && Math.abs(e.x - f.x) < 210 + e.w / 2); }
  // ---- hit resolution: returns 0 nothing, 1 hit, 2 blocked, 3 countered ----
  strike(a, d, s, dir, hx, hy) {
    if (d.inv > 0 || d.hp <= 0 || this.phase !== 'fight' || d.state === 'held' || a.state === 'held') return 0;
    if (s.grab) {
      if (!d.grounded || ['hit', 'block', 'launch', 'dizzy', 'getup'].includes(d.state)) return 0;
      if (d.state === 'attack' && d.move.id === 'throw' && d.t < 10) { a.set('hit'); a.stun = 14; a.vx = -a.face * 9; d.set('hit'); d.stun = 14; d.vx = -d.face * 9; this.word(d, 'ESCAPED!', '#ffffff'); Snd.play('block'); return 2; }
      d.set('held'); d.move = null; d.heldBy = s; a.hold = d; a.set('throwing'); a.move = null; Snd.play('grab'); this.freeze = 6; return 1;
    }
    if (d.state === 'attack' && d.move.counter && d.t >= d.move.st && d.t < d.move.st + d.move.ac) {
      const melee = Math.abs(a.x - d.x) < 330; this.word(d, 'MANDATORY TRAINING!', '#ff9cc4'); Snd.play('counter'); this.freeze = 14; d.set('idle'); d.inv = 25;
      this.emit('counter', { a: d, d: a, x: d.x + d.face * 40, y: 180 }); if (melee) { a.set('dizzy'); a.move = null; a.stun = 80; a.vx = -a.face * 5; this.damage(d, a, 50); this.sparks(a.x, 190, '#ff9cc4', 1.2); } return 3;
    }
    const i = d.inp, away = d.face > 0 ? i.l : i.r, free = ['idle', 'walk', 'crouch', 'block'].includes(d.state) && d.grounded;
    if (free && (away || d.state === 'block') && !(s.lvl === 'low' && !i.d) && !(s.lvl === 'high' && i.d)) {
      d.set('block'); d.stun = s.hs * .62 + 3; d.vx = dir * (s.kb * .8 + 3); if (d.x < 80 || d.x > STAGE - 80) a.vx = -a.face * 7; const chip = Math.min(s.dmg * (s.chip || (s.ult ? .22 : .1)), Math.max(0, d.hp - 1)); d.hp -= chip; d.meter = Math.min(100, d.meter + 2); a.meter = Math.min(100, a.meter + 2);
      this.freeze = 4; if (this.richFx) this.emit('block', { a, d, x: hx, y: hy, dir }); else this.fx.push({ k: 'shield', x: hx, y: hy, t: 0, n: 14, dir }); Snd.play('block'); return 2;
    }
    if (d.state === 'launch' && d.juggle > 5 && !s.ult) return 0;
    const crossUp = d.state === 'attack' && d.t < d.move.st + d.move.ac && !s.ult; // counter hit
    d.combo++; a.comboN = d.combo; a.comboShow = 70; a.stat.combo = Math.max(a.stat.combo, d.combo); a.stat.hits++;
    if (d.combo === 1) d.taken = 0;
    const scale = Math.max(s.ult ? .72 : .38, 1 - (d.combo - 1) * .1) * (crossUp ? 1.2 : 1) * (a.haste ? 1.12 : 1);
    this.damage(a, d, s.dmg * scale, s.heavy); if (crossUp && d.combo === 1) this.word(d, 'INTERRUPTED!', '#ffcf1f');
    d.move = null; d.chute = 0; d.vis = 1; d.hold = null; d.flash = 5; d.gut = hy < 120 || Math.random() < .35;
    if (s.slow) d.slow = Math.max(d.slow, s.slow); if (s.lock) { d.lock = s.lock; this.word(d, 'SPECIALS LOCKED!', '#8dff5a'); }
    if (s.stun) { d.set('dizzy'); d.stun = s.stun; d.vx = 0; this.word(d, s.say || 'HALTED!', '#ff5a36'); }
    else if (s.vy || !d.grounded || d.hp <= 0) { d.set('launch'); d.juggle++; d.vy = s.vy ? s.vy * (d.juggle > 2 ? .8 : 1) : 7; if (d.hp <= 0) d.vy = Math.max(d.vy, 11); d.y = Math.max(d.y, 2); d.vx = dir * (s.kb * .7 + 1); }
    else { d.set('hit'); d.stun = s.hs + (crossUp ? 5 : 0); d.vx = dir * s.kb; if ((d.x < 80 || d.x > STAGE - 80) && Math.abs(a.x - d.x) < 250) a.vx = -a.face * s.kb * .7; }
    if (s.pull) { const gap = Math.abs(d.x - a.x) - 105; d.vx = -dir * Math.max(0, gap) * .15; }
    this.freeze = s.ult && s.dmg > 200 ? 20 : s.heavy ? 12 : 6; this.shake = Math.max(this.shake, s.heavy ? 12 : 4);
    if (this.richFx) this.emit('hit', { a, d, x: hx, y: hy, dir, heavy: !!s.heavy, big: !!(s.ult && s.dmg > 200), special: !Object.values(a.moves).some(m => m.slot == null && m.spec === s) }); else this.sparks(hx, hy, s.shock ? '#8fd0ff' : a.c.col, s.heavy ? 1.35 : .8); Snd.play(s.heavy ? 'heavy' : 'hit');
    if (s.heavy && d.combo < 2 || s.ult && s.dmg > 200) this.fx.push({ k: 'boom', x: hx, y: hy + 60, t: 0, n: 34, s: pick(a.c.hits), c: a.c.col, r: rnd(-.18, .18) });
    a.meter = Math.min(100, a.meter + (s.ult ? 0 : s.dmg * .11)); d.meter = Math.min(100, d.meter + s.dmg * .07);
    return 1;
  }
  damage(a, d, n) {
    if (this.training) { d.hp = Math.max(1, d.hp - n); d.regen = 90; } else d.hp = Math.max(0, d.hp - n);
    d.taken += n; a.stat.dmg += n;
    if (d.hp <= 0 && this.phase === 'fight') { this.phase = 'ko'; this.pt = 0; this.slowmo = 55; this.winner = a; if (d.grounded && d.state !== 'launch') { d.set('launch'); d.vy = 11; d.y = 2; d.vx = -d.face * 7; } d.combo = 0; Snd.play('ko'); this.shake = 22; this.white = 7; this.emit('ko', { a, d, x: d.x, y: d.y + 150, dir: a.x < d.x ? 1 : -1 }); }
  }
  // ---- particles and text ----
  sparks(x, y, c, k) { if (this.richFx) return this.emit('spark', { x, y, c, k }); this.fx.push({ k: 'spark', x, y, t: 0, n: 15, s: k, c, r: rnd(0, 6) }); for (let i = 0; i < 9 * k; i++) this.fx.push({ k: 'bit', x, y, vx: rnd(-10, 10) * k, vy: rnd(-3, 12) * k, t: 0, n: rnd(18, 34), c: pick([c, '#ffffff', '#ffcf1f']), r: rnd(4, 9) }); }
  puff(x, y, c, n) { if (this.richFx) return this.emit('puff', { x, y, c, n }); for (let i = 0; i < n; i++) this.fx.push({ k: 'puff', x: x + rnd(-24, 24), y: y + rnd(-10, 24), vx: rnd(-4, 4), vy: rnd(0, 4), t: 0, n: rnd(16, 34), c, r: rnd(7, 17) }); }
  ghost(f) { if (this.richFx) return this.emit('ghost', { a: f }); this.fx.push({ k: 'ghost', x: f.x, y: f.y, face: f.face, c: f.c, p: f.pose.slice(), t: 0, n: 13 }); }
  word(f, s, c, small) { this.words = this.words.filter(w => w.f !== f); this.words.push({ f, s, c, t: 0, n: 62, size: small ? 23 : 30 }); }
  // ---- one tick ----
  step(ins) {
    if (this.slowmo > 0) { this.slowmo--; this.emit('tick', { dt: 1 / 3 }); if (this.slowmo % 3) return; } else this.emit('tick', { dt: this.freeze > 0 ? 0 : 1 });
    this.t++; if (this.shake > 0) this.shake *= .88; if (this.white > 0) this.white--; if (this.crt > 0) this.crt--; if (this.cut && ++this.cut.t > 62) this.cut = null;
    for (const w of this.words) w.t++; this.words = this.words.filter(w => w.t < w.n);
    const [a, b] = this.f;
    if (this.freeze > 0) { this.freeze--; for (const [i, f] of this.f.entries()) { const inp = this.brains[i] ? null : ins[i]; if (inp) for (const k of ['L', 'H', 'S', 'U']) if (inp[k] && !f.prev[k]) { f.buf[k] = BUF + 2; f.prev[k] = 1; } } return; }
    for (const p of this.fx) { p.t++; if (p.vx != null) { p.x += p.vx; p.y += p.vy; if (p.k === 'bit') { p.vy -= .7; if (p.y < 0) { p.y = 0; p.vy *= -.4; } } else p.vx *= .92; } } this.fx = this.fx.filter(p => p.t < p.n);
    if (this.dark > 0) this.dark--; if (this.decal && --this.decal.t <= 0) this.decal = null;
    this.pt++; const live = this.phase === 'fight';
    if (this.phase === 'intro') { if (this.pt === 1) Snd.play('round'); if (this.pt === 82) Snd.play('fight'); if (this.pt > 104) { this.phase = 'fight'; this.pt = 0; } }
    const inp = this.f.map((f, i) => !live ? BLANK() : this.brains[i] ? this.brains[i].think() : ins[i]);
    (this.t % 2 ? [0, 1] : [1, 0]).forEach(i => this.f[i].step(inp[i]));
    // things
    for (const e of this.things) {
      e.t++; e.life--; const T = THINGS[e.k]; if (T.u) T.u(e, this); e.x += e.vx; e.y += e.vy; if (e.cool > 0) e.cool--;
      if (T.follow) { e.x = e.own.x; e.y = e.own.y; e.dir = e.own.face; }
      if (T.follow && e.own.state !== 'attack') e.life = 0;
      const o = this.other(e.own);
      if (live && e.spec && e.life > 0 && !e.cool && !(e.t < e.arm) && !(o.move && o.move.roll && !e.spec.ult && o.t < o.move.st + o.move.ac) && this.overlap(o, e.x - e.w / 2, e.x + e.w / 2, e.y - e.h / 2, e.y + e.h / 2)) {
        const res = this.strike(e.own, o, e.spec, Math.sign(e.vx) || Math.sign(o.x - e.x) || e.dir, o.x - Math.sign(o.x - e.x) * 20, clamp(e.y, 50, 220));
        if (res) { e.hits--; e.cool = e.every; if (e.hits <= 0) { if (e.stay || (e.through && !e.wall)) e.spec = null; else e.life = 0; } }
      }
      if (e.x < -500 || e.x > STAGE + 500) e.life = 0;
    }
    // projectiles cancel each other out; firewalls swallow them
    for (const e of this.things) for (const q of this.things) if (e.own !== q.own && (e.spec || e.stay) && q.spec && !e.pass && !q.pass && e.life > 0 && q.life > 0 && !q.spec.ult && !(e.spec && e.spec.ult) && !q.wall && q.vx && Math.abs(e.x - q.x) < (e.w + q.w) / 2 && Math.abs(e.y - q.y) < (e.h + q.h) / 2 && (e.wall || (e.vx && e.id < q.id)) && !['creep'].includes(q.k) && e.k !== 'creep') { q.life = 0; if (!e.wall) e.life = 0; this.sparks(q.x, q.y, '#ffffff', .8); Snd.play('block'); }
    this.things = this.things.filter(e => e.life > 0);
    // bodies push apart, stay on stage and on screen
    const dx = b.x - a.x, min = 78;
    if (Math.abs(dx) < min && Math.abs(a.y - b.y) < 170 && a.vis && b.vis && ![a.state, b.state].some(s => s === 'held' || s === 'down')) { const p = (min - Math.abs(dx)) / 2 * .6 * (dx < 0 || (dx === 0 && a.face < 0) ? -1 : 1); a.x -= p; b.x += p; }
    const mid = (a.x + b.x) / 2; for (const f of this.f) f.x = clamp(clamp(f.x, mid - 560, mid + 560), 58, STAGE - 58);
    if (this.training) for (const f of this.f) { if (f.regen > 0) f.regen--; else f.hp = Math.min(f.max, f.hp + 12); f.meter = Math.min(100, f.meter + .5); }
    if (live && !this.training) { if (--this.timer <= 0) this.timeUp(); }
    if (this.phase === 'ko' || this.phase === 'time') this.endRound();
    // camera
    const gap = Math.abs(a.x - b.x), z = clamp(1.16 - (gap - 260) / 520 * .16 - Math.max(a.y, b.y) / 2600, 1, 1.16); this.zoom = lerp(this.zoom, z, .06);
    const vw = 1280 / this.zoom; this.camX = lerp(this.camX, clamp(mid - vw / 2, 0, STAGE - vw), .12); this.camX = clamp(this.camX, 0, STAGE - vw);
  }
  timeUp() { this.phase = 'time'; this.pt = 0; const [a, b] = this.f, ra = a.hp / a.max, rb = b.hp / b.max; this.winner = Math.abs(ra - rb) < .001 ? null : ra > rb ? a : b; Snd.play('round'); }
  endRound() {
    if (this.pt === 95 && this.winner) { if (this.winner.grounded) this.winner.set('win'); const l = this.other(this.winner); if (l.hp > 0 && l.grounded) l.set('lose'); Snd.play('win'); }
    if (this.pt === 220) {
      if (this.winner) this.winner.wins++; else { this.f[0].wins++; this.f[1].wins++; }
      const [a, b] = this.f;
      if (a.wins >= 2 || b.wins >= 2) { this.phase = 'over'; if (a.wins === b.wins) { this.winner = a.hp >= b.hp ? a : b; } this.onEnd(this.winner, this.other(this.winner)); return; }
      const m = this.f.map(f => f.meter); this.round++; this.f.forEach((f, i) => { f.reset(); f.pose = POSE.idle.slice(); f.meter = m[i]; }); this.things = []; this.dark = 0; this.decal = null; this.timer = ROUND; this.phase = 'intro'; this.pt = 0; this.camX = 360; this.winner = null;
    }
  }
}
