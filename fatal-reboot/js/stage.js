// Puts a fight on screen: poses the 3D fighters, spawns the 3D props, renders one lit frame, then paints light effects on top.
const FS = .95;
// ---------- loading ----------
const gfxReady = new Promise(ok => window.GFX && GFX.things ? ok() : addEventListener('gfx-ready', ok, { once: true }));
let studioEnv = null;
const Loader = {
  done: {}, studio() { return studioEnv ||= gfxReady.then(() => GFX.loadEnv(STUDIO.env)); },
  char(id) { return this.done[id] ||= Promise.all([this.studio(), gfxReady.then(() => GFX.load(id))]).then(() => this.done[id].ok = true); },
  has(id) { return !!(this.done[id] && this.done[id].ok); },
  arena(a) { return a.wait ||= gfxReady.then(() => GFX.loadArena(a)).then(p => a.plates = p); },
};
// ---------- soft light sprites for the 2D effects ----------
const glowC = {};
function glowImg(c) { if (glowC[c]) return glowC[c]; const v = document.createElement('canvas'); v.width = v.height = 128; const g = v.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#ffffff'); q.addColorStop(.18, c); q.addColorStop(.5, c + '55'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return glowC[c] = v; }
const smokeC = {};
function smokeImg(c) { if (smokeC[c]) return smokeC[c]; const v = document.createElement('canvas'); v.width = v.height = 96; const g = v.getContext('2d'); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 6 + i * 1.3, x = 48 + Math.cos(a) * r, y = 48 + Math.sin(a) * r, q = g.createRadialGradient(x, y, 0, x, y, 24); q.addColorStop(0, c + '38'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(0, 0, 96, 96); } return smokeC[c] = v; }
const dot = (g, c, x, y, r) => g.drawImage(glowImg(c), x - r, y - r, r * 2, r * 2);

// ---------- one fighter ----------
function poseRig(f, F, slot) {
  const r = GFX.rig(f.c.id, slot); if (!r) return null; if (!f.vis) { r.g.visible = false; return r; }
  const m = f.state === 'attack' ? f.move : null, off = m && m.off && f.t < m.st, lead = f.state === 'attack' || f.state === 'throwing';
  const scale = FS * f.c.build.s, age = F.clock - (f.struckAt ?? -99), look = { expr: f.expr, flash: Math.max(0, .12 - age * .03) }; if (f.limp && F.phase !== 'ko' && F.phase !== 'over') { f.limp.free(); f.limp = f.vp = null; }
  if (f.limp) { f.x = clamp(f.limp.show(look), 58, STAGE - 58); f.vx = 0; GFX.weapon(r, null); if (r.extra) for (const k in r.extra) r.extra[k].visible = false; return r; }
  springy(f, F); const vp = f.vp.slice(); if (m && m.roll && f.t >= m.st - 2 && f.t < m.st + m.ac) vp[12] -= 360 * Math.min(1, (f.t - m.st + 2) / m.ac);
  const stop = F.freeze > 0 && f.flash > 0 ? Math.sin(F.clock * 2.4) * Math.min(7, F.freeze) : 0, tail = window.PHYS && PHYS.tail(r);
  r.pose(vp, { chain: tail && r.tail ? tail.angles() : null, x: f.x + stop + f.vx * (F.slip || 0), y: f.y + f.vy * (F.slip || 0) * (f.y > 0) + (m && m.roll ? 46 * Math.sin(Math.PI * clamp((f.t - m.st + 2) / m.ac, 0, 1)) : 0), z: lead ? 16 : -16, face: f.face, scale, t: F.t + f.side * 77, sway: f.sway, expr: off ? 'd' : f.expr, blink: (F.t + f.side * 77) % 210 < 7, flash: look.flash, open: m && (m.poses[1] === 'castS' || m.poses[1] === 'grabS' || m.poses[1] === 'raise') && f.t >= m.st - 4 });
  if (window.PHYS && F.phase === 'ko' && f.hp <= 0 && F.freeze <= 0) { const h = f.blow || { x: f.x, y: 150, dir: -f.face, k: 1 }; f.limp = PHYS.limp(r, f.face, scale); f.limp.hit(h.x, h.y, h.dir, h.dir * 2.5 * h.k, 3.7 * h.k, h.k * .75); }
  const w = m ? m.item && (m.item !== 'mug' || f.t < m.st + 6) ? m.item : m.armed ? f.c.weapon : null : null; GFX.weapon(r, w, w === 'server' && f.t < m.st);
  const x = r.extra ||= {}, show = (k, on, up) => { if (on && !x[k]) r.body.parent.add(x[k] = GFX.extras[k]()); if (x[k]) { x[k].visible = !!on; if (on && up) up(x[k]); } };
  show('chute', f.chute); show('gantt', m && m.gantt && f.t >= m.st); show('aura', m && m.counter && f.t < m.st + m.ac, a => { a.position.y = 165; a.scale.setScalar(1 + Math.sin(f.t * .3) * .03); });
  swoosh(r, f, F, m, w);
  return r;
}
// The engine moves a pose a fixed share of the way each step. The body on screen follows it like a spring: it whips past the target and settles.
function springy(f, F) {
  if (!f.vp || F.phase === 'intro' && F.pt < 2) { f.vp = f.pose.slice(); f.vv = f.pose.map(() => 0); f.vt = F.clock; }
  const slow = F.slowmo > 0; for (let n = Math.min(4, F.clock - f.vt); n > 0; n--) for (let i = 0; i < 14; i++) { const e = f.pose[i] - f.vp[i]; f.vv[i] = f.vv[i] * (slow ? .3 : .4) + e * (slow ? .3 : .62); f.vp[i] = Math.abs(e) > 200 ? f.pose[i] : f.vp[i] + f.vv[i]; } f.vt = F.clock;
}
// A ribbon of light behind whatever is swinging: the weapon, the fist or the foot
const RIB = 60, KICKS = ['kickS', 'lowS', 'kneeS', 'diveS', 'slide'];
function swoosh(r, f, F, m, w) {
  const T = GFX.T; if (!r.rib) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(RIB * 6), 3)); g.setAttribute('k', new T.BufferAttribute(new Float32Array(RIB * 4), 2)); const ix = []; for (let i = 0; i < RIB - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); r.rib = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(f.c.col) }, p: { value: 1 } }, vertexShader: 'attribute vec2 k;varying vec2 v;void main(){v=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform vec3 c;uniform float p;void main(){float e=smoothstep(0.,.12,1.-v.y),a=pow(v.x,1.3)*(.2+.8*pow(v.y,1.6))*e*p*1.6,s=smoothstep(.80,.95,v.y)*e*v.x;vec3 q=mix(c,vec3(1.),s*.9+.12)*a*1.5;gl_FragColor=vec4(q,a);}' })); r.rib.frustumCulled = false; r.rib.renderOrder = 7; GFX.root.add(r.rib); r.trace = []; }
  const on = m && f.t >= Math.max(1, m.st - 1) && f.t < m.st + m.ac + 5 && (w || m.lvl > 1 || m.id === 'low' || m.air) && !m.counter && !(m.slot != null && !m.box) && !['raise'].includes(m.poses[1]), H = r.trace;
  if (on && F.flow - (r.rt || 0) > .5) {
    r.g.updateMatrixWorld(true); let a, b; if (w && r.items[w]) { const o = r.items[w].children[0]; a = o.localToWorld(new T.Vector3(0, -112, 0)); b = o.localToWorld(new T.Vector3(0, -8, 0)); } else { const B = r.bones, P = q => new T.Vector3().setFromMatrixPosition(q.matrixWorld); if (KICKS.includes(m.poses[1])) { const l = P(B[17]), k = P(B[20]), q = (l.x - k.x) * f.face > 0 ? [17, 16] : [20, 19]; a = P(B[q[0]]); b = a.clone().lerp(P(B[q[1]]), .55); } else { const l = P(B[11]), k = P(B[14]), q = (l.x - k.x) * f.face > 0 ? [11, 10] : [14, 13]; a = P(B[q[0]]); b = a.clone().lerp(P(B[q[1]]), .75); a.x += f.face * 8; } }
    H.push([a, b, F.flow]);
  }
  if (F.flow - (r.rt || 0) > .5) r.rt = F.flow; while (H.length && (F.flow - H[0][2] > 11 || H.length > 11)) H.shift(); r.rib.visible = H.length > 2; if (!r.rib.visible) return;
  const g = r.rib.geometry, P = g.attributes.position, K = g.attributes.k, n = H.length - 1, ca = new T.CatmullRomCurve3(H.map(h => h[0])), cb = new T.CatmullRomCurve3(H.map(h => h[1])), v = new T.Vector3(), age = Math.min(1, (F.flow - H[n][2]) / 7);
  for (let i = 0; i < RIB; i++) { const u = i / (RIB - 1); ca.getPoint(u, v); P.setXYZ(i * 2, v.x, v.y, v.z + 8); cb.getPoint(u, v); P.setXYZ(i * 2 + 1, v.x, v.y, v.z + 8); K.setXY(i * 2, u, 1); K.setXY(i * 2 + 1, u, 0); } P.needsUpdate = K.needsUpdate = true; r.rib.material.uniforms.c.value.set(f.haste ? '#ffcf1f' : f.c.col); r.rib.material.uniforms.p.value = 1 - age;
}
// ---------- turns what happens in the fight into particle effects (Effekseer) and physics (Jolt) ----------
const fxp = (k, x, y, o) => window.FX && FX.play(k, x, y, o);
const DIRECT = {
  tick(F, { dt }) {
    F.clock = (F.clock || 0) + 1; F.flow = (F.flow || 0) + (dt || .12); F.fxt = (F.fxt || 0) + (dt === 0 ? .3 : dt < 1 ? .45 : 1); F.slip = F.slowmo > 0 ? ((3 - F.slowmo % 3) % 3) / 3 : 0; F.punch = (F.punch || 0) * .86;
    if (!window.PHYS || owner !== F || dt === 0) return; for (const f of F.f) { const r = GFX.rig(f.c.id, f.side), t = r && r.tail && !f.limp && PHYS.tail(r); if (t) t.move(r.tail, f.face, dt / 60); } PHYS.step(F.f, dt);
  },
  hit(F, { a, d, x, y, dir, heavy, big, special }) {
    if (d.hp > 0) fxp(big ? 'hit_u' : heavy ? 'hit_h' : 'hit_l', x, y, { c: a.c.col, pale: .3 }); if (special) fxp('el_' + a.c.id, x, y, { s: big ? 1.3 : heavy ? 1 : .62 }); d.struckAt = F.clock; const at = a.state === 'attack' && a.move && a.move.box && POSE[a.move.poses[1]]; if (at) a.pose = a.pose.map((v, i) => lerp(v, at[i], .85)); F.punch = Math.max(F.punch || 0, big ? .13 : heavy ? .06 : .018); F.aim = [x, y]; d.blow = { x, y, dir, k: big ? 1.7 : heavy ? 1.25 : 1 };
    if (window.PHYS) { PHYS.burst(a.c.id, x, y, dir, big ? 26 : heavy ? 11 : special ? 6 : 3, big ? 1.6 : heavy ? 1.15 : .8); if (heavy) PHYS.shock(x, y, big ? 1000 : 330, big ? 6.5 : 2.8); }
  },
  block(F, { x, y, dir }) { fxp('block', x, y, { rot: dir > 0 ? 0 : Math.PI }); F.punch = Math.max(F.punch || 0, .012); },
  counter(F, { x, y }) { fxp('counter', x, y); F.punch = .07; F.aim = [x, y]; },
  ko(F, { a, d, x, y, dir }) { fxp('ko', x, y); F.punch = .16; F.aim = [x, y]; if (window.PHYS) { PHYS.burst(a.c.id, x, y, dir, 22, 1.5); PHYS.shock(x, y, 700, 4.5); } },
  ult(F, { a }) { fxp('charge', a.x, a.y + 150, { c: a.c.col, pale: .3, s: .9 }); F.aim = [a.x, a.y + 200]; },
  cast(F, { a, m }) { if (m.slot === 3) { fxp('ult_' + a.c.id, a.x, a.y + 150, { z: -30 }); F.punch = .08; if (window.PHYS) { PHYS.burst(a.c.id, a.x, a.y + 200, a.face, 14, 1.2); PHYS.shock(a.x, 100, 700, 3.4); } } else fxp('cast_' + a.c.id, a.x + a.face * (m.box ? 40 : 74), a.y + (m.low ? 60 : 165)); if (m.dash && m.box) DIRECT.dash(F, { a, dir: a.face }); },
  windup() { },
  spark(F, { x, y, c, k }) { fxp('hit_l', x, y, { c, pale: .4, s: k }); },
  puff(F, { x, y, c, n }) { if (c === '#00d9b8') fxp('cast_sec', x, y, { s: 1.7 }); else if (n >= 22 || F.shake >= 15) { fxp('slam', x, 3, { z: 20 }); if (window.PHYS) PHYS.shock(x, 40, 420, 3.6); F.punch = Math.max(F.punch || 0, .05); F.aim = [x, 60]; } else fxp('dust', x, Math.max(2, y - 6), c === '#d9d2c4' ? { z: 26, s: .5 + n * .05 } : { c, pale: .2, z: 26, s: .8 }); },
  dash(F, { a, dir }) { fxp('dash', a.x - dir * 20, a.y + 2, { z: 24 }); if (window.PHYS) PHYS.shock(a.x, 30, 150, .9); },
  jump(F, { a }) { fxp('dust', a.x, 2, { z: 26, s: .6 }); },
  land(F, { a }) { if (window.PHYS) PHYS.shock(a.x, 20, 120, .8); },
  thud(F, { a, x }) { fxp('slam', x, 3, { z: 20, s: .75 }); F.punch = Math.max(F.punch || 0, .035); F.aim = [x, 60]; if (window.PHYS) PHYS.shock(x, 30, 300, 2.4); },
  throw(F, { a, d, x, y, dir }) { fxp('throw', x, y, { c: a.c.col, pale: .3 }); fxp('hit_h', x, y, { c: a.c.col, pale: .3 }); d.blow = { x, y: 200, dir, k: 1.3 }; F.punch = .08; F.aim = [x, y]; if (window.PHYS) { PHYS.burst(a.c.id, x, y, dir, 9, 1.1); PHYS.shock(x, y, 330, 2.6); } },
  ghost(F, { a }) { if (a.trailing) return; a.trailing = 1; fxp('trail', a.x, a.y + 150, { c: a.c.col, s: 2.4, z: -10, follow: () => a.state === 'attack' && F.phase !== 'over' ? [a.x, a.y + 150, -10] : (a.trailing = 0, null) }) || (a.trailing = 0); },
};
Fight.prototype.onFx = function (k, o) { if (DIRECT[k]) DIRECT[k](this, o); };
function follow(F) { // effects that stay with something for as long as it exists
  for (const e of F.things) if (!e.fx && e.vx && e.spec && !['deadline', 'creep'].includes(e.k)) { e.fx = 1; fxp('trail', e.x, e.y, { c: e.own.c.col, s: Math.min(2.6, .7 + e.h / 90), z: -6, follow: () => e.life > 0 && F.things.includes(e) ? [e.x - e.dir * e.w * .3, e.y, -6] : null }); }
  for (const f of F.f) if (f.haste > 0 && !f.hasting) { f.hasting = 1; fxp('haste', f.x, f.y, { c: '#ffcf1f', z: 10, follow: () => f.haste > 0 && F.phase !== 'over' ? [f.x, f.y, 10] : (f.hasting = 0, null) }) || (f.hasting = 0); }
}
let made = new Map(), owner = null, decal3 = null;
const drop = o => { GFX.root.remove(o); o.traverse(q => { if (q.geometry && !q.isSprite && !q.geometry.userData.keep) q.geometry.dispose(); }); };
// build and compile a fighter's props while the versus card is up, so the first special does not stutter
const KIT = { dev: ['brace', 'token'], sys: ['cable', 'wall', 'bolt'], pm: ['note', 'creep', 'deadline'], qa: ['bug', 'trap', 'lens'], ceo: ['cash', 'jet'], hr: ['slip', 'stamp'], sec: ['hook', 'lock', 'packet'], help: ['music', 'reboot'], sales: ['bcard', 'tag', 'bar'], arch: ['setsq', 'beam', 'column', 'tower'], recep: ['chime', 'seat', 'door'], syseng: ['crate', 'drone', 'ping', 'bsod'] };
function warm(f) {
  const own = { x: 0, face: 1 }, tmp = []; for (const c of new Set(f.f.map(q => q.c))) for (const k of KIT[c.id]) { const e = { k, own, t: 30, life: 60, id: 1, n: 1, aim: 1, hue: 1, ph: 0, word: 'if', dir: 1, x: 0, y: 0, vx: 1, vy: 0, w: 120, spec: 1 }, o = GFX.things[k](e); o.up(e, f); GFX.root.add(o.o); tmp.push(o.o); }
  f.f.forEach(q => { const r = GFX.rig(q.c.id, q.side); GFX.weapon(r, q.c.weapon); }); GFX.light({ ...f.arena.light, env: f.arena.file }); if (window.PHYS) { PHYS.warm(f.f.map(q => q.c.id)); PHYS.scene(f.arena.id); } GFX.R.compile(GFX.scene, GFX.cam); tmp.forEach(drop); GFX.light(STUDIO);
}
function clearStage() { for (const [, o] of made) drop(o.o); made.clear(); if (decal3) decal3.visible = false; if (owner) for (const f of owner.f) if (f.limp) { f.limp.free(); f.limp = null; } if (window.FX) FX.clear(); }

Object.assign(Fight.prototype, {
  sync3D() { // match the 3D scene to the simulation
    if (owner !== this) { clearStage(); GFX.hideAll(); owner = this; if (window.PHYS) PHYS.scene(this.arena.id); GFX.useArena(this.arena, this.arena.plates); this.fans.forEach((c, i) => Loader.char(c.id).then(() => { if (owner === this) { GFX.bakeFan(i, c.id, this.arena.fanAt[i], POSE); } })); }
    if (window.PHYS && this.phase === 'intro' && this.pt === 2 && this.round > 1 && this.tidied !== this.round) { this.tidied = this.round; PHYS.tidy(); PHYS.sweep(); }
    this.f.forEach(f => poseRig(f, this, f.side)); follow(this); const seen = new Set(); let L = null;
    for (const e of this.things) { const mk = GFX.things[e.k]; if (!mk) continue; seen.add(e); let o = made.get(e); if (!o) { o = mk(e); o.o.traverse(q => { if (q.isSprite || q.material?.transparent) q.castShadow = false; }); GFX.root.add(o.o); made.set(e, o); } o.o.position.set(e.x, e.y, e.k === 'creep' ? 26 : 0); o.up(e, this); if (o.light && !o.dim) L = [e, o]; }
    for (const [e, o] of made) if (!seen.has(e)) { drop(o.o); made.delete(e); }
    const gl = GFX.glowL; if (L) { gl.color.set(L[1].light); gl.intensity = L[1].li || 300; gl.position.set(L[0].x, Math.max(60, L[0].y + (L[1].ly || 0)) , 110); } else gl.intensity *= .7;
    if (this.decal) { if (!decal3) GFX.root.add(decal3 = GFX.extras.decal()); decal3.visible = true; decal3.position.set(this.decal.x, 0, 0); decal3.children[0].material.opacity = Math.min(.8, this.decal.t / 60); } else if (decal3) decal3.visible = false;
  },
  draw(g, scale, fast) {
    if (!this.arena.plates || !this.f.every(f => Loader.has(f.c.id))) return box(g, 0, 0, 1280, 720, '#0c1018');
    this.richFx = !!(window.FX && FX.ok); this.sync3D(); if (this.richFx) { FX.step(this.fxt || 0); FX.fast = fast; } this.fxt = 0;
    // camera: a short punch towards the point of impact, and a slow push in on the knockout
    const calm_ = typeof calm !== 'undefined' && calm, sh = this.shake > .6 && !calm_ ? this.shake : 0, sx = rnd(-sh, sh) * .6, sy = rnd(-sh, sh) * .6; this.push = lerp(this.push || 0, this.phase === 'ko' && this.slowmo > 0 ? .2 : this.cut ? .12 : 0, .1); const extra = (calm_ ? 0 : this.punch || 0) + this.push, z = this.zoom * (1 + extra), vw = 1280 / z, mid = this.camX + 640 / this.zoom, camX = clamp(lerp(mid, this.aim ? this.aim[0] : mid, Math.min(1, extra * 3)) - vw / 2, 0, STAGE - vw);
    const D = this.cut ? .3 : this.dark ? 1 - Math.min(.8, this.dark / 30 * .8) : 1 - Math.min(.45, this.phase === 'ko' ? this.push * 2.4 : 0), tint = this.cut ? this.cut.f.c.col : '#ffffff';
    const [C, pw, ph] = GFX.frame({ x0: camX - sx / z, w: 1280 / z, h: 720 / z, down: (720 - FLOOR) / z + sy / z, res: scale * z }, { fx: 1, t: this.t, dim: this.cut ? shade(tint, .45) : this.dark ? '#b9c8ff' : '#ffffff', dimK: D, fast });
    g.imageSmoothingEnabled = true; g.drawImage(C, 0, 0, pw, ph, 0, 0, 1280, 720);
    g.save(); g.translate(sx, sy); g.translate(0, FLOOR); g.scale(z, z); g.translate(-camX, -FLOOR);
    for (const e of this.things) { const o = made.get(e), l = o && o.txt && o.txt(e); if (l) { g.save(); g.shadowColor = '#000c'; g.shadowBlur = 8; txt(g, l[0], e.x, FLOOR - l[1] - 20, 22, l[2], { f: BODY, w: 700 }); g.restore(); } }
    for (const f of this.f) { const m = f.state === 'attack' ? f.move : null; if (m && m.tier && f.t >= m.st && f.t < m.st + m.ac) txt(g, 'TIER ' + Math.min(3, 1 + ((f.t - m.st) / 6 | 0)), f.x, FLOOR - f.y - 420, 32, '#ffffff', { o: 9 }); }
    this.drawFx(g); this.drawStatus(g); g.restore();
    if (this.white > 0) { g.globalAlpha = this.white / 14; box(g, 0, 0, 1280, 720, '#ffffff'); g.globalAlpha = 1; }
    if (this.crt > 0) { const k = this.crt > 28 ? (40 - this.crt) / 12 : this.crt > 18 ? 1 : this.crt / 18, h = 360 * k; box(g, 0, 0, 1280, h - 3, '#05070a'); box(g, 0, 720 - h + 3, 1280, h, '#05070a'); if (k > .9) { box(g, 100, 356, 1080, 8, '#ffffff'); g.globalCompositeOperation = 'lighter'; g.drawImage(glowImg('#8fc8ff'), 0, 260, 1280, 200); g.globalCompositeOperation = 'source-over'; } }
  },
  drawFx(g) {
    for (const p of this.fx) {
      const k = p.t / p.n, y = FLOOR - p.y; g.save();
      if (p.k === 'puff') { g.globalAlpha = .8 * (1 - k); const r = p.r * (2 + k * 2.4); g.drawImage(smokeImg(p.c), p.x - r, y - r, r * 2, r * 2); g.restore(); continue; }
      if (p.k === 'boom') { const s = p.t < 5 ? 1.6 - p.t * .12 : 1; const hw = 40 + p.s.length * 20, vw_ = 1280 / this.zoom; g.translate(clamp(p.x, this.camX + hw, this.camX + vw_ - hw), Math.max(262, y - 120)); g.rotate(p.r); g.scale(s, s); g.globalAlpha = Math.min(1, (p.n - p.t) / 8); g.shadowColor = p.c; g.shadowBlur = 26; txt(g, p.s, 0, 0, 46, '#ffffff', { o: 9 }); g.restore(); continue; }
      g.globalCompositeOperation = 'lighter';
      if (p.k === 'spark') { const a = 1 - k, R = p.s * (60 + 130 * Math.min(1, p.t / 4)); g.globalAlpha = a; dot(g, p.c, p.x, y, R * (1 - k * .3)); dot(g, '#ffffff', p.x, y, R * .3 * a); g.translate(p.x, y); g.rotate(p.r); for (let i = 0; i < 11; i++) { const b = i * TAU / 11 + (i % 3) * .2, l = R * (.5 + (i * 7 % 5) * .13), s = R * .12 + l * k * .7; g.beginPath(); g.moveTo(Math.cos(b - .035) * s, Math.sin(b - .035) * s); g.lineTo(Math.cos(b) * (s + l * a), Math.sin(b) * (s + l * a)); g.lineTo(Math.cos(b + .035) * s, Math.sin(b + .035) * s); g.closePath(); g.fillStyle = i % 2 ? '#fff6dc' : p.c; g.fill(); } g.beginPath(); g.arc(0, 0, R * (.35 + k * .75), 0, TAU); g.lineWidth = 7 * a * a; g.strokeStyle = '#ffffff'; g.globalAlpha = a * .5; g.stroke(); }
      else if (p.k === 'bit') { const a = 1 - k; g.globalAlpha = a; const v = Math.hypot(p.vx, p.vy) || 1, l = 5 + v * 1.7; g.beginPath(); g.moveTo(p.x, y); g.lineTo(p.x - p.vx / v * l, y + p.vy / v * l); g.lineWidth = p.r * .42 * a + .6; g.lineCap = 'round'; g.strokeStyle = p.c; g.stroke(); dot(g, p.c, p.x, y, p.r * 1.5); }
      else if (p.k === 'shield') { g.translate(p.x, y); g.scale(-p.dir, 1); g.globalAlpha = 1 - k; const r = 60 + k * 26, q = g.createRadialGradient(-26, 0, r * .55, -26, 0, r); q.addColorStop(0, '#4ab8ff00'); q.addColorStop(.86, '#4ab8ff88'); q.addColorStop(1, '#ffffff'); g.fillStyle = q; g.beginPath(); g.arc(-26, 0, r, -1.15, 1.15); g.arc(-52, 0, r * .82, .95, -.95, true); g.closePath(); g.fill(); dot(g, '#8fd4ff', 34, 0, 70 * (1 - k)); }
      else if (p.k === 'arc') { const f = p.f; g.translate(f.x + 18 * f.face, FLOOR - f.y - 190); g.scale(f.face, 1); const a0 = -2.2 + k * 1.5, a1 = .5; for (let i = 0; i < 9; i++) { const q = i / 8, A = a0 + (a1 - a0) * q; g.globalAlpha = (1 - k) * .1 * (.3 + q); g.beginPath(); g.arc(0, 0, 178, A, a1 + .05); g.arc(-16, 14, 112 + q * 12, a1 + .05, A, true); g.closePath(); g.fillStyle = i > 5 ? '#ffffff' : p.c; g.fill(); } }
      else if (p.k === 'ghost') { const a = 1 - k; g.globalAlpha = a * .5; for (let i = 0; i < 7; i++) { const h = 40 + i * 36, l = 130 + (i * 53 % 90), x = p.x - p.face * 20, q = g.createLinearGradient(x, 0, x - p.face * l, 0); q.addColorStop(0, p.c.col); q.addColorStop(1, p.c.col + '00'); g.fillStyle = q; g.fillRect(Math.min(x, x - p.face * l), FLOOR - p.y - h, l, 5 + i % 3 * 4); } }
      g.restore();
    }
  },
  drawStatus(g) {
    for (const f of this.f) {
      const top = FLOOR - f.y - (f.crouching ? 235 : 330); let x = f.x - 26 * ((f.slow > 0) + (f.lock > 0) + (f.haste > 0) - 1);
      if (f.state === 'dizzy') { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const a = this.t * .12 + i * TAU / 5, X = f.x + f.face * 14 + Math.cos(a) * 56, Y = top + 16 + Math.sin(a) * 14; dot(g, '#ffcf1f', X, Y, 20); fillp(g, q => star(q, X, Y, 9, 3.6, 5, a), '#fff3c0'); } g.restore(); }
      const icon = (c, s) => { fillp(g, circ(x, top - 8, 17), '#0c1018cc'); g.beginPath(); g.arc(x, top - 8, 16, 0, TAU); g.lineWidth = 2.5; g.strokeStyle = c; g.stroke(); txt(g, s, x, top - 9, 20, c, { f: BODY, w: 700 }); x += 44; };
      if (f.haste) icon('#ffcf1f', '»'); if (f.slow) icon('#c99cf5', '«'); if (f.lock) icon('#8dff5a', '×');
    }
    for (const w of this.words) { const f = w.f, k = w.t / w.n; g.globalAlpha = Math.min(1, (1 - k) * 4); txt(g, w.s, clamp(f.x, this.camX + 170, this.camX + 1100), Math.max(175, FLOOR - f.y - 375 - k * 26), w.size, w.c, { o: 8 }); g.globalAlpha = 1; }
  },
});

// ---------- close-ups for menus, the versus card and the ultimate cut-in ----------
// who = [{c, pose, x, face, expr, open, weapon, slot}], view = {x0, w, h, down} in world units, drawn into dx, dy, dw, dh
const steady = new WeakMap();
function shoot(g, who, view, dx, dy, dw, dh, o = {}) {
  const res = o.res || 1, vis = GFX.root.children.map(q => q.visible); GFX.hideAll(); if (!o.arena) GFX.light(STUDIO); GFX.glowL.intensity = 0;
  for (const w of who) { const r = GFX.rig(w.c.id, w.slot ?? 'm'); if (!r) continue; const first = !steady.has(r); steady.set(r, 1); for (let i = 0; i < (first || o.snap ? 14 : 1); i++) r.pose(w.pose, { x: w.x || 0, y: 0, z: w.z || 0, face: w.face || 1, scale: (w.s || 1) * w.c.build.s, expr: w.expr, open: w.open, t: o.t || 0, sway: w.sway, look: w.look, blink: (o.t || 0) % 210 < 7 }); GFX.weapon(r, w.weapon, 0); if (r.extra) for (const k in r.extra) r.extra[k].visible = false; }
  const [C, pw, ph] = o.arena ? GFX.frame({ ...view, res: dw / view.w * res }, { t: o.t, dimK: o.dim }) : GFX.render(view.x0, view.w, view.h, view.down, dw / view.w * res, { noGround: !o.ground }); g.drawImage(C, 0, 0, pw, ph, dx, dy, dw, dh);
  GFX.hideAll(); GFX.root.children.forEach((q, i) => q.visible = !!vis[i]); if (owner && owner.arena.plates && !o.arena) GFX.light({ ...owner.arena.light, env: owner.arena.file });
}
