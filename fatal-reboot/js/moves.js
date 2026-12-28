// Attack data. Frames are at 60 per second.
// st = start-up, ac = active, re = recovery, box = [x, top, width, height] measured from the feet, forward positive.
// spec: dmg, hs = hitstun, kb = knockback, vy = launch, lvl 'low'|'high', knock, grab, slow/lock/stun = status frames.
const NORMALS = {
  jab:   { lvl: 1, st: 4, ac: 3, re: 8, box: [14, 232, 118, 60], poses: ['jabW', 'jabS', 'idle'], spec: { dmg: 30, hs: 17, kb: 5 } },
  jab2:  { lvl: 1, st: 4, ac: 3, re: 10, box: [14, 236, 126, 60], poses: ['jabS', 'jab2S', 'idle'], spec: { dmg: 34, hs: 18, kb: 6 } },
  low:   { lvl: 1, st: 5, ac: 3, re: 9, box: [14, 80, 134, 80], poses: ['crouch', 'lowS', 'crouch'], low: 1, spec: { dmg: 30, hs: 17, kb: 5, lvl: 'low' } },
  heavy: { lvl: 2, st: 11, ac: 4, re: 17, box: [14, 300, 176, 210], poses: ['swingW', 'swingS', 'swingF'], armed: 1, arc: 1, spec: { dmg: 84, hs: 25, kb: 11, heavy: 1 } },
  upper: { lvl: 2, st: 8, ac: 6, re: 22, box: [0, 340, 112, 260], poses: ['upW', 'upS', 'upS'], low: 1, spec: { dmg: 74, hs: 30, kb: 3, vy: 15, heavy: 1 } },
  airL:  { lvl: 1, st: 4, ac: 12, re: 6, box: [0, 170, 92, 120], poses: ['jump', 'kneeS', 'fall'], air: 1, spec: { dmg: 40, hs: 20, kb: 5, lvl: 'high' } },
  airH:  { lvl: 2, st: 8, ac: 9, re: 10, box: [0, 150, 128, 150], poses: ['jump', 'diveS', 'fall'], air: 1, spec: { dmg: 72, hs: 25, kb: 8, lvl: 'high', heavy: 1 } },
  throw: { lvl: 2, st: 5, ac: 3, re: 22, box: [0, 240, 92, 160], poses: ['castW', 'grabS', 'grabS'], spec: { dmg: 105, grab: 1 } },
};
const back = (f, x) => f.x + x * f.face;

// Specials in order: neutral, forward, down, ultimate.
const SPECIALS = {
  dev: [
    { st: 13, re: 17, cd: 45, poses: ['castW', 'castS', 'castS'], ai: [260, 900, 3], fire: (f, F) => F.shot(f, 'brace', { x: 80, y: 165, vx: 11, w: 60, h: 70, spec: { dmg: 64, hs: 22, kb: 8 } }) },
    { st: 11, ac: 13, re: 16, cd: 70, poses: ['castW', 'rush', 'rush'], ai: [120, 330, 3], dash: 17, trail: 1, box: [0, 240, 96, 190], spec: { dmg: 92, hs: 28, kb: 17, vy: 8, knock: 1, heavy: 1 } },
    { st: 30, re: 10, cd: 660, poses: ['drink', 'drink', 'idle'], item: 'mug', ai: [330, 1200, 7], fire: (f, F) => { f.haste = 360; F.puff(f.x, 170, '#ffcf1f', 12); F.word(f, 'CAFFEINATED!', '#ffcf1f'); } },
    { st: 12, re: 46, poses: ['raise', 'raise', 'raise'], ai: [0, 900, 9], fire: (f, F) => F.shot(f, 'rain', { life: 112, spec: null }) },
  ],
  sys: [
    { st: 16, ac: 5, re: 24, cd: 75, poses: ['swingW', 'whipS', 'whipS'], ai: [150, 350, 4], box: [20, 220, 350, 80], spec: { dmg: 56, hs: 23, kb: 5, shock: 1 }, fire: (f, F) => F.shot(f, 'cable', { life: 16, spec: null }) },
    { st: 25, ac: 5, re: 29, cd: 110, poses: ['lift', 'swingS', 'swingF'], item: 'server', ai: [60, 260, 3], hop: [7, 9], box: [0, 330, 170, 330], spec: { dmg: 108, hs: 34, kb: 9, vy: 9, lvl: 'high', knock: 1, heavy: 1 }, fire: (f, F) => { F.shake = 16; F.puff(back(f, 110), 10, '#c9c2d2', 14); } },
    { st: 20, re: 16, cd: 420, poses: ['plant', 'plant', 'crouch'], ai: [240, 800, 3], fire: (f, F) => F.shot(f, 'wall', { x: 135, y: 110, w: 70, h: 220, life: 250, hits: 3, every: 32, wall: 1, spec: { dmg: 42, hs: 24, kb: 13 } }) },
    { st: 14, re: 40, poses: ['raise', 'raise', 'raise'], ai: [0, 1200, 9], fire: (f, F) => { F.dark = 190; F.shot(f, 'storm', { life: 176, spec: null }); } },
  ],
  pm: [
    { st: 12, re: 18, cd: 50, poses: ['castW', 'castS', 'castS'], ai: [220, 800, 3], fire: (f, F) => { for (let i = -1; i < 2; i++) F.shot(f, 'note', { x: 70, y: 170, vx: 11 - Math.abs(i), vy: i * 1.7, w: 44, h: 44, hue: i + 1, spec: { dmg: 26, hs: 19, kb: 5, slow: 100 } }); } },
    { st: 9, ac: 20, re: 17, cd: 60, poses: ['crouch', 'slide', 'crouch'], ai: [120, 340, 3], dash: 13, gantt: 1, low: 1, box: [0, 80, 120, 80], spec: { dmg: 76, hs: 28, kb: 6, vy: 9, lvl: 'low', knock: 1 } },
    { st: 18, re: 18, cd: 260, poses: ['plant', 'plant', 'crouch'], ai: [250, 900, 4], fire: (f, F) => F.shot(f, 'creep', { x: 90, y: 14, vx: 2.4, w: 60, h: 30, life: 250, hits: 6, every: 26, through: 1, spec: { dmg: 22, hs: 13, kb: 1, slow: 60 } }) },
    { st: 14, re: 40, poses: ['raise', 'castS', 'castS'], ai: [0, 1200, 9], fire: (f, F) => F.shot(f, 'deadline', { x: 40, y: 300, vx: 9.5, w: 40, h: 640, life: 230, through: 1, spec: { dmg: 285, hs: 44, kb: 14, vy: 13, knock: 1, heavy: 1, ult: 1 } }) },
  ],
  qa: [
    { st: 14, re: 16, cd: 50, max: 2, poses: ['castW', 'plant', 'crouch'], ai: [240, 900, 3], fire: (f, F) => F.shot(f, 'bug', { x: 70, y: 22, vx: 5.4, w: 58, h: 44, life: 230, spec: { dmg: 54, hs: 23, kb: 6 } }) },
    { st: 9, ac: 28, re: 18, cd: 75, multi: 6, poses: ['jabW', 'jabS', 'jab2S'], ai: [40, 170, 4], dash: 4.5, box: [10, 240, 134, 130], spec: { dmg: 19, hs: 20, kb: 4 } },
    { st: 17, re: 14, cd: 240, max: 1, poses: ['plant', 'plant', 'crouch'], ai: [220, 900, 4], fire: (f, F) => F.shot(f, 'trap', { x: 85, y: 30, w: 66, h: 60, life: 900, arm: 18, spec: { dmg: 42, hs: 0, kb: 0, stun: 78 } }) },
    { st: 14, re: 46, poses: ['raise', 'raise', 'raise'], ai: [0, 1200, 9], fire: (f, F) => F.shot(f, 'lens', { life: 132, spec: null }) },
  ],
  ceo: [
    { st: 17, re: 19, cd: 60, poses: ['swingW', 'castS', 'castS'], ai: [260, 900, 3], fire: (f, F) => F.shot(f, 'cash', { x: 80, y: 170, vx: 9, w: 72, h: 60, spec: { dmg: 76, hs: 25, kb: 11, heavy: 1 } }) },
    { st: 15, ac: 12, re: 28, cd: 110, poses: ['castW', 'grabS', 'grabS'], ai: [100, 260, 3], dash: 13, box: [0, 250, 96, 180], spec: { dmg: 128, grab: 1, steal: 25 } },
    { st: 5, ac: 14, re: 0, cd: 170, inv: 16, poses: ['upW', 'upS', 'chute'], ai: [0, 150, 2], fly: 19, chute: 1, box: [-40, 330, 140, 300], spec: { dmg: 78, hs: 32, kb: 6, vy: 14, heavy: 1 } },
    { st: 14, re: 50, poses: ['raise', 'castS', 'castS'], ai: [0, 1200, 9], fire: (f, F) => F.shot(f, 'jet', { abs: 1, x: f.x - 1100 * f.face, y: 160, vx: 21, w: 430, h: 240, life: 130, through: 1, spec: { dmg: 290, hs: 44, kb: 18, vy: 14, knock: 1, heavy: 1, ult: 1 } }) },
  ],
  hr: [
    { st: 12, re: 17, cd: 60, max: 1, poses: ['swingW', 'castS', 'castS'], ai: [200, 620, 3], fire: (f, F) => F.shot(f, 'slip', { x: 70, y: 170, vx: 15, w: 60, h: 46, life: 110, hits: 2, every: 22, through: 1, spec: { dmg: 50, hs: 23, kb: 4 } }) },
    { st: 14, ac: 5, re: 28, cd: 100, poses: ['castW', 'grabS', 'grabS'], ai: [0, 125, 4], dash: 7, box: [0, 250, 120, 180], spec: { dmg: 125, grab: 1, heal: 60 } },
    { st: 3, ac: 34, re: 17, cd: 80, counter: 1, poses: ['calm', 'calm', 'calm'], ai: [60, 170, 1] },
    { st: 14, re: 46, poses: ['raise', 'raise', 'swingS'], ai: [0, 1200, 9], fire: (f, F) => F.shot(f, 'stamp', { life: 108, w: 270, h: 200, spec: null }) },
  ],
  sec: [
    { st: 14, re: 21, cd: 70, poses: ['swingW', 'castS', 'castS'], ai: [230, 540, 4], fire: (f, F) => F.shot(f, 'hook', { x: 80, y: 165, vx: 18, w: 40, h: 60, life: 30, spec: { dmg: 44, hs: 32, kb: 0, pull: 1 } }) },
    { st: 23, ac: 4, re: 19, cd: 95, warp: 1, poses: ['calm', 'swingS', 'swingF'], armed: 1, arc: 1, ai: [230, 900, 3], box: [0, 300, 160, 230], spec: { dmg: 84, hs: 27, kb: 10, heavy: 1 } },
    { st: 18, re: 17, cd: 300, poses: ['plant', 'plant', 'crouch'], ai: [230, 800, 3], fire: (f, F) => F.shot(f, 'lock', { x: 80, y: 36, vx: 7, w: 56, h: 70, life: 150, spec: { dmg: 52, hs: 23, kb: 6, lock: 240 } }) },
    { st: 14, re: 40, poses: ['raise', 'raise', 'raise'], ai: [0, 1200, 9], fire: (f, F) => F.shot(f, 'ddos', { life: 110, spec: null }) },
  ],
  sales: [
    { st: 12, re: 17, cd: 48, poses: ['castW', 'castS', 'castS'], ai: [220, 850, 3], fire: (f, F) => { F.shot(f, 'bcard', { x: 74, y: 205, vx: 14, w: 50, h: 30, spec: { dmg: 36, hs: 21, kb: 5 } }); F.shot(f, 'bcard', { x: 40, y: 52, vx: 10.5, w: 50, h: 30, ph: 1, spec: { dmg: 36, hs: 21, kb: 5, lvl: 'low' } }); } },
    { st: 12, ac: 11, re: 20, cd: 80, poses: ['castW', 'kickS', 'kickS'], ai: [110, 310, 3], dash: 15, trail: 1, box: [0, 230, 128, 170], spec: { dmg: 86, hs: 28, kb: 15, vy: 7, knock: 1, heavy: 1, chip: .4 } },
    { st: 20, re: 18, cd: 250, poses: ['raise', 'raise', 'swingF'], ai: [150, 900, 4], fire: (f, F) => F.shot(f, 'tag', { life: 66, y: 430, w: 120, h: 130, stay: 1, spec: { dmg: 88, hs: 30, kb: 6, vy: 9, lvl: 'high', knock: 1, heavy: 1 } }) },
    { st: 14, re: 46, poses: ['raise', 'castS', 'castS'], ai: [0, 1200, 9], fire: (f, F) => F.shot(f, 'chart', { life: 96, spec: null }) },
  ],
  arch: [
    { st: 14, re: 18, cd: 55, poses: ['castW', 'castS', 'castS'], ai: [240, 900, 3], fire: (f, F) => F.shot(f, 'setsq', { x: 80, y: 150, vx: 8.4, vy: 5, w: 66, h: 66, life: 170, spec: { dmg: 64, hs: 23, kb: 8 } }) },
    { st: 19, ac: 6, re: 24, cd: 105, poses: ['castW', 'castS', 'castS'], ai: [150, 390, 4], box: [20, 215, 400, 70], spec: { dmg: 78, hs: 26, kb: 24, heavy: 1 }, fire: (f, F) => F.shot(f, 'beam', { life: 22, spec: null }) },
    { st: 22, re: 18, cd: 340, poses: ['plant', 'plant', 'crouch'], ai: [200, 800, 4], fire: (f, F) => F.shot(f, 'column', { abs: 1, x: clamp(F.other(f).x, 80, STAGE - 80), y: 115, w: 92, h: 230, life: 200, arm: 18, wall: 1, stay: 1, spec: { dmg: 80, hs: 30, kb: 5, vy: 14, knock: 1, heavy: 1 } }) },
    { st: 14, re: 44, poses: ['raise', 'raise', 'raise'], ai: [0, 1200, 9], fire: (f, F) => F.shot(f, 'tower', { life: 122, spec: null }) },
  ],
  recep: [
    { st: 11, re: 18, cd: 62, poses: ['castW', 'plant', 'castS'], ai: [180, 700, 3], fire: (f, F) => F.shot(f, 'chime', { x: 66, y: 130, vx: 9, w: 44, h: 120, life: 66, through: 1, pass: 1, spec: { dmg: 50, hs: 24, kb: 7 } }) },
    { st: 10, ac: 30, re: 18, cd: 85, multi: 8, armed: 1, poses: ['swingW', 'swingS', 'whipS'], ai: [40, 200, 4], dash: 5, box: [0, 260, 168, 180], spec: { dmg: 22, hs: 21, kb: 4 } },
    { st: 16, re: 17, cd: 240, poses: ['castW', 'plant', 'crouch'], ai: [200, 800, 4], fire: (f, F) => F.shot(f, 'seat', { x: 90, y: 50, vx: 9.6, w: 80, h: 96, life: 130, spec: { dmg: 34, hs: 0, kb: 0, lvl: 'low', stun: 66, say: 'PLEASE WAIT!' } }) },
    { st: 14, re: 46, poses: ['raise', 'castS', 'castS'], ai: [0, 1200, 9], fire: (f, F) => F.shot(f, 'door', { life: 132, spec: null }) },
  ],
  syseng: [
    { st: 14, re: 19, cd: 60, poses: ['castW', 'castS', 'castS'], ai: [230, 760, 3], fire: (f, F) => F.shot(f, 'crate', { x: 70, y: 190, vx: 9.4, vy: 8.5, w: 80, h: 64, life: 130, spec: { dmg: 68, hs: 25, kb: 10, heavy: 1 } }) },
    { st: 8, ac: 22, re: 17, cd: 90, roll: 1, low: 1, armed: 1, poses: ['crouch', 'upS', 'upS'], ai: [130, 380, 3], dash: 12.5, box: [-10, 260, 126, 250], spec: { dmg: 80, hs: 29, kb: 8, vy: 11, knock: 1, heavy: 1 } },
    { st: 16, re: 14, cd: 500, max: 1, poses: ['raise', 'raise', 'castS'], ai: [200, 1200, 5], fire: (f, F) => F.shot(f, 'drone', { x: 20, y: 250, life: 430, spec: null }) },
    { st: 14, re: 46, poses: ['raise', 'castS', 'castS'], ai: [0, 1200, 9], fire: (f, F) => F.shot(f, 'bsod', { life: 112, spec: null }) },
  ],
  help: [
    { st: 14, re: 18, cd: 65, poses: ['castW', 'castS', 'castS'], ai: [220, 800, 3], fire: (f, F) => { for (let i = 0; i < 3; i++) F.shot(f, 'music', { x: 60 - i * 62, y: 160, vx: 7, w: 46, h: 50, life: 150, ph: i * 1.3, spec: { dmg: 27, hs: 20, kb: 5, slow: 50 } }); } },
    { st: 6, ac: 18, re: 24, cd: 90, inv: 10, multi: 6, poses: ['upW', 'upS', 'upS'], ai: [0, 120, 3], fly: 13, tier: 1, box: [-20, 340, 130, 320], spec: { dmg: 40, hs: 28, kb: 3, vy: 11 } },
    { st: 52, re: 18, cd: 840, off: 1, poses: ['lose', 'lose', 'raise'], ai: [330, 1300, 14], fire: (f, F) => { f.hp = Math.min(f.max, f.hp + 115); f.slow = f.lock = 0; F.puff(f.x, 150, '#46e08a', 16); F.word(f, 'BACK ONLINE!', '#46e08a'); } },
    { st: 14, re: 50, poses: ['raise', 'castS', 'castS'], ai: [0, 1200, 9], fire: (f, F) => F.shot(f, 'reboot', { life: 92, spec: null }) },
  ],
};

// ---------- projectiles, traps and ultimates: u = per-frame update (their 3D models live in props.js) ----------
const burst = (dmg, x = {}) => ({ dmg, hs: 22, kb: 3, ult: 1, ...x });
const THINGS = {
  brace: {},
  rain: { u(e, F) { if (e.t % 8 === 0) { const o = F.other(e.own); F.shot(e.own, 'token', { abs: 1, x: o.x + rnd(-95, 95), y: 760, vy: -17, w: 84, h: 56, life: 70, word: pick(['if', '{ }', '=>', 'null', '++', 'NaN', '!==', 'try', 'git', 'npm']), hue: e.t / 8, spec: burst(33) }); } } },
  token: { u(e, F) { e.vy -= .5; if (e.y < 30) { e.y = 30; e.vy *= -.35; e.spec = null; if (e.life > 22) e.life = 22; } } },
  cable: { follow: 1 },
  wall: {},
  storm: { u(e, F) { if (e.t % 26 === 4) F.shot(e.own, 'bolt', { abs: 1, x: F.other(e.own).x + rnd(-20, 20), y: 320, w: 100, h: 640, life: 34, arm: 19, through: 1, spec: burst(56, { shock: 1 }) }); } },
  bolt: { u(e, F) { if (e.t === 19) { F.shake = 12; Snd.play('zap'); F.white = 5; } if (e.t > 25) e.spec = null; } },
  note: {},
  creep: { u(e) { e.w = Math.min(250, 60 + e.t * 1.1); } },
  deadline: {},
  bug: { u(e, F) { const o = F.other(e.own); if (e.t % 50 === 30 && e.y < 24) e.vy = 7; if (e.y > 22) e.vy -= .55; else if (e.vy < 0) { e.y = 22; e.vy = 0; } if (Math.abs(o.x - e.x) > 60) e.vx = 5.4 * Math.sign(o.x - e.x); } },
  trap: {},
  lens: {
    u(e, F) { const o = F.other(e.own); if (e.t === 1) e.x = o.x; e.x += clamp(o.x - e.x, -5.2, 5.2); e.y = 460; if (e.t > 22 && e.t < 122 && e.t % 9 === 0) F.shot(e.own, 'burn', { abs: 1, x: e.x, y: 130, w: 110, h: 280, life: 5, through: 1, spec: burst(29, { hs: 20, kb: 1 }) }); if (e.t === 22) Snd.play('zap'); },
  },
  burn: {},
  cash: { u(e, F) { if (e.t % 3 === 0) F.puff(e.x - 20 * Math.sign(e.vx), e.y + rnd(-15, 15), pick(['#ff6a3d', '#ffcf1f']), 1); } },
  jet: {},
  slip: { u(e, F) { const s = e.dir; e.vx -= .42 * s; if (e.t > 40 && Math.abs(e.x - e.own.x) < 50) e.life = 0; } },
  stamp: {
    u(e, F) { const o = F.other(e.own); if (e.t === 1) e.x = o.x; if (e.t < 46) { e.x += clamp(o.x - e.x, -7.5, 7.5); e.y = 560 + Math.sin(e.t * .2) * 6; } else if (e.t < 52) e.y -= 88; if (e.t === 52) { e.y = 0; F.shake = 26; Snd.play('boom'); F.puff(e.x, 10, '#ffffff', 26); F.decal = { x: e.x, t: 340 }; F.shot(e.own, 'burn', { abs: 1, x: e.x, y: 100, w: 270, h: 220, life: 4, spec: { dmg: 295, hs: 44, kb: 8, vy: 14, knock: 1, heavy: 1, ult: 1 } }); } if (e.t > 74) e.y += 26; },
  },
  hook: {},
  lock: { u(e, F) { e.y = 36 + Math.abs(Math.sin(e.t * .16)) * 26; } },
  ddos: { u(e, F) { if (e.t % 4 === 0) { const o = F.other(e.own), s = e.t % 8 ? 1 : -1; F.shot(e.own, 'packet', { abs: 1, x: o.x - s * 620, y: rnd(30, 250), vx: 17 * s, w: 46, h: 40, life: 60, hue: (e.t / 4) % 4, spec: burst(17, { hs: 18, kb: 1 }) }); } } },
  packet: {},
  music: { u(e) { e.y = 160 + Math.sin(e.t * .11 + e.ph) * 46; } },
  bcard: {},
  tag: { u(e, F) { const o = F.other(e.own); if (e.t === 1) e.x = o.x; if (e.t < 26) e.x += clamp(o.x - e.x, -4.4, 4.4); else if (e.y > 66) { e.y = Math.max(66, e.y - 40); if (e.y === 66) { F.shake = Math.max(F.shake, 12); Snd.play('thud'); F.puff(e.x, 8, '#ffffff', 14); } } else e.spec = null; } },
  chart: { u(e, F) { const o = F.other(e.own), n = (e.t - 3) / 9; if (e.t === 1) e.x = e.own.x + 90 * e.dir; if (n === (n | 0) && n >= 0 && n < 7) { const i = n | 0, last = i === 6, x = lerp(e.x, o.x, i / 6); Snd.play(last ? 'boom' : 'swing'); if (last) F.shake = 24; F.shot(e.own, 'bar', { abs: 1, x, n: i, y: 60, w: last ? 190 : 110, h: 120 + i * 40, life: 96 - e.t, arm: 4, through: 1, spec: last ? { dmg: 215, hs: 44, kb: 9, vy: 19, knock: 1, heavy: 1, ult: 1 } : burst(34, { kb: 1, hs: 20 }) }); } } },
  bar: { u(e) { if (e.t > 14) e.spec = null; } },
  setsq: { u(e, F) { e.vy -= .55; if (e.y < 36 && e.vy < 0) { e.y = 36; e.vy = 9.6; e.n = (e.n || 0) + 1; Snd.play('swish'); F.puff(e.x, 6, '#d9d2c4', 4); if (e.n > 4) e.life = 0; } } },
  beam: { follow: 1 },
  column: { u(e, F) { if (e.t === 18) { F.shake = 14; Snd.play('boom'); F.puff(e.x, 8, '#c9c2d2', 16); } if (e.t > 30) e.spec = null; } },
  tower: { u(e, F) { const o = F.other(e.own); if (e.t === 1) e.x = o.x; if (e.t < 74) e.x += clamp(o.x - e.x, -3.4, 3.4); const n = (e.t - 24) / 12; if (n === (n | 0) && n >= 0 && n < 5) { const last = n === 4; F.shake = last ? 26 : 10; Snd.play(last ? 'boom' : 'thud'); F.puff(e.x, 8, '#d9d2c4', last ? 26 : 10); F.shot(e.own, 'burn', { abs: 1, x: e.x, y: 110, w: 230, h: 240, life: 4, spec: last ? { dmg: 165, hs: 44, kb: 10, vy: 14, knock: 1, heavy: 1, ult: 1 } : burst(38, { hs: 26, kb: 0 }) }); } } },
  chime: { u(e) { e.h = Math.min(250, 120 + e.t * 3); e.w = Math.min(70, 44 + e.t * .6); } },
  seat: {},
  door: { u(e, F) { const o = F.other(e.own); if (e.t === 1) e.x = o.x; if (e.t < 100) e.x += clamp(o.x - e.x, -7, 7); if (e.t === 26) { F.shake = 14; Snd.play('boom'); } const n = (e.t - 32) / 11; if (n === (n | 0) && n >= 0 && n < 7) { const last = n === 6; Snd.play('swing'); if (last) F.shake = 22; F.shot(e.own, 'burn', { abs: 1, x: e.x, y: 120, w: 250, h: 260, life: 4, spec: last ? { dmg: 140, hs: 44, kb: 22, vy: 12, knock: 1, heavy: 1, ult: 1 } : burst(27, { hs: 24, kb: 0 }) }); } } },
  crate: { u(e, F) { e.vy -= .55; if (e.y < 32 && e.vy < 0) { e.y = 32; e.n = (e.n || 0) + 1; Snd.play('thud'); F.puff(e.x, 6, '#d9d2c4', 8); F.shake = Math.max(F.shake, 5); if (e.n > 1) e.life = 0; else e.vy = 9; } } },
  // a drone that keeps its own schedule; one clean hit on its owner switches it off
  drone: { u(e, F) { const f = e.own, o = F.other(f); e.x += clamp(f.x - f.face * 34 - e.x, -5, 5); e.y = 330 + Math.sin(e.t * .07) * 10; e.aim = Math.sign(o.x - e.x) || 1; if (['hit', 'launch', 'dizzy', 'held', 'down'].includes(f.state)) { F.puff(e.x, e.y, '#9aa4a0', 8); e.life = 0; return; } if (e.t % 84 === 60) { const dx = o.x - e.x, dy = 140 - e.y, l = Math.hypot(dx, dy) || 1; Snd.play('zap'); F.shot(f, 'ping', { abs: 1, x: e.x + 20 * Math.sign(dx), y: e.y, w: 34, h: 30, life: 70, spec: { dmg: 32, hs: 18, kb: 4 } }).go = [dx / l * 13, dy / l * 13]; } } },
  ping: { u(e) { e.vx = e.go[0]; e.vy = e.go[1]; if (e.y < 10) e.life = 0; } },
  bsod: { u(e, F) { const o = F.other(e.own); if (e.t === 1) e.x = o.x; if (e.t < 46) e.x += clamp(o.x - e.x, -8, 8); if (e.t === 58) { F.crt = 22; F.shake = 28; Snd.play('off'); Snd.play('boom'); F.puff(e.x, 8, '#ffffff', 26); F.shot(e.own, 'burn', { abs: 1, x: e.x, y: 110, w: 400, h: 240, life: 4, spec: { dmg: 285, hs: 50, kb: 8, vy: 12, knock: 1, heavy: 1, ult: 1 } }); } } },
  reboot: {
    u(e, F) { const o = F.other(e.own); if (e.t === 1) { e.x = o.x; e.y = 170; } if (e.t < 48) e.x += clamp(o.x - e.x, -8, 8); if (e.t === 56) { F.crt = 40; F.shake = 18; Snd.play('off'); F.shot(e.own, 'burn', { abs: 1, x: e.x, y: 130, w: 190, h: 330, life: 4, spec: { dmg: 285, hs: 50, kb: 5, vy: 9, knock: 1, heavy: 1, ult: 1 } }); } },
  },
};
