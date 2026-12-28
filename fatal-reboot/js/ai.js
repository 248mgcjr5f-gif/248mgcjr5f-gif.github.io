// Computer opponent. It presses the same buttons a player does.
const LEVELS = [
  { name: 'Intern', hint: 'Easy', react: 26, block: .16, think: 34, attack: .42, combo: .15, special: .35, anti: .1 },
  { name: 'Medior', hint: 'Medium', react: 15, block: .48, think: 19, attack: .68, combo: .55, special: .65, anti: .4 },
  { name: 'Senior', hint: 'Hard', react: 8, block: .8, think: 10, attack: .85, combo: .92, special: .85, anti: .75 },
];
class Brain {
  constructor(l, me, F) { this.L = LEVELS[l]; this.me = me; this.F = F; this.wait = 20; this.plan = {}; this.hold = 0; this.press = null; this.guard = 0; this.seen = null; }
  think() {
    const { me, F, L } = this, o = F.other(me), i = BLANK(), d = Math.abs(o.x - me.x), fwd = o.x > me.x ? 'r' : 'l', bwd = fwd === 'r' ? 'l' : 'r';
    const tap = (k, dir) => { this.press = { k, dir, n: 2 }; };
    if (this.press) { i[this.press.k] = 1; if (this.press.k2) i[this.press.k2] = 1; const w = this.press.dir; if (w === 'f') i[fwd] = 1; if (w === 'd') i.d = 1; if (--this.press.n <= 0) this.press = null; return i; }
    // notice an attack or projectile once, then decide whether to guard
    const danger = o.state === 'attack' && o.t < o.move.st + o.move.ac && (o.move.spec || o.move.fire) && d < (o.move.dash || o.move.id === 's0' && o.c.id === 'sys' ? 390 : 215) ? o : F.things.find(e => e.own !== me && e.spec && (e.vx ? Math.sign(me.x - e.x) === Math.sign(e.vx) && Math.abs(me.x - e.x) < 260 + e.w / 2 : Math.abs(me.x - e.x) < e.w / 2 + 70));
    const key = danger && (danger.id || danger.move.id + '-' + (F.t - danger.t));
    if (danger && key !== this.seen) { this.seen = key; const s = danger.spec || danger.move && danger.move.spec; if (Math.random() < L.block) this.guard = danger.id && danger.spec ? 26 : 30; this.low = s && s.lvl === 'low' || (!(s && s.lvl === 'high') && Math.random() < .2); if (Math.random() > L.block + .2) this.low = !this.low; this.jumpIt = s && s.grab ? Math.random() < L.block : danger.k && !s.ult && Math.random() < .3; }
    if (this.guard > 0) { this.guard--; if (this.jumpIt && me.grounded) { this.jumpIt = 0; this.guard = 0; i.u = 1; i[fwd] = 1; return i; } i[bwd] = 1; if (this.low) i.d = 1; if (!danger) this.guard = Math.min(this.guard, 4); return i; }
    // hit confirm into heavy, special and ultimate
    if (me.state === 'attack' && me.struck === 1 && me.move.lvl < 3 && !me.confirmed) { me.confirmed = 1; if (Math.random() < L.combo) { if (me.meter >= 100) tap('U'); else if (me.move.lvl === 1) tap(Math.random() < .3 ? 'L' : 'H'); else { const best = [1, 0].find(s => me.canSpecial(s) && me.moves['s' + s].spec); tap('S', best === 1 ? 'f' : ''); } return i; } }
    if (me.state !== 'attack') me.confirmed = 0; else if (me.t < 3) me.confirmed = 0;
    if (me.state === 'jump') { if (!me.chute && d < 150 && me.vy < 1 && Math.random() < L.attack * .2) tap(Math.random() < .6 ? 'H' : 'L'); if (me.chute) i[fwd] = 1; return i; }
    if (this.wait-- > 0) { const p = this.plan.go; if (p === 'f' && d > 95) i[fwd] = 1; else if (p === 'b') i[bwd] = 1; else if (p === 'd') i.d = 1; return i; }
    this.wait = L.think * rnd(.5, 1.5) | 0;
    if (!['idle', 'walk', 'crouch'].includes(me.state)) return i;
    if (o.state === 'down' || o.state === 'getup') { this.plan.go = d > 210 ? 'f' : Math.random() < .5 ? 'b' : ''; return i; }
    // anti-air
    if (!o.grounded && o.state === 'jump' && d < 190 && Math.random() < L.anti) { const up = { ceo: 2, help: 1 }[me.c.id]; if (up && me.canSpecial(up)) tap('S', up === 2 ? 'd' : 'f'); else tap('H', 'd'); return i; }
    if (me.meter >= 100 && !me.lock && Math.random() < L.special * (o.state === 'hit' || o.state === 'dizzy' ? .9 : .22)) { tap('U'); return i; }
    if (o.state === 'dizzy') { if (d < 150) tap('H'); else this.plan.go = 'f'; return i; }
    const opts = [];
    for (let s = 0; s < 3; s++) { const m = me.moves['s' + s]; if (me.canSpecial(s) && d >= m.ai[0] && d <= m.ai[1] && !(me.c.id === 'help' && s === 2 && me.hp > me.max * .75)) opts.push([m.ai[2] * L.special * .5, () => tap('S', ['', 'f', 'd'][s])]); }
    if (d < 135) { opts.push([3 * L.attack, () => tap('L')], [1.6 * L.attack, () => tap('L', 'd')], [1.1, () => { this.press = { k: 'L', k2: 'H', n: 3 }; }]); if (o.state === 'block') opts.push([3 * L.attack, () => { this.press = { k: 'L', k2: 'H', n: 3 }; }]); }
    if (d < 200) opts.push([2 * L.attack, () => tap('H')], [1 - L.attack * .5, () => { this.plan.go = 'b'; this.wait = 14; }]);
    if (d > 180 && d < 420) opts.push([.9 * L.attack, () => { i.u = 1; i[fwd] = 1; }]);
    if (d > 130) opts.push([2.6, () => { this.plan.go = 'f'; }], [.8, () => { this.plan.go = ''; }]);
    opts.push([.6, () => { this.plan.go = Math.random() < .5 ? 'b' : 'd'; this.wait = Math.min(this.wait, 16); }]);
    if (d < 200 && Math.random() > L.attack) { this.plan.go = ''; return i; }
    let r = Math.random() * opts.reduce((s, q) => s + q[0], 0); for (const q of opts) if ((r -= q[0]) <= 0) { q[1](); break; }
    return i;
  }
}
