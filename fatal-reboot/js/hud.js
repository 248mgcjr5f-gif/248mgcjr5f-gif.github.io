// Screen-space drawing on top of a fight: bars, timer, announcer, ultimate cut-in, versus card.
const faceCache = {}; // portraits, rendered from the 3D models: n = calm, a = attacking, h = hurt, d = knocked out
function faceImg(c, ex) { const k = c.id + ex; if (faceCache[k]) return faceCache[k]; const i = new Image(); i.src = `face/${c.id}_${ex}.jpg`; return faceCache[k] = i; }
function drawFace(g, c, ex, x, y, w) { let i = faceImg(c, ex); if (!i.naturalWidth) i = faceImg(c, 'n'); if (i.naturalWidth) g.drawImage(i, x, y, w, w); else box(g, x, y, w, w, c.col); }
const STEEL = '#0c1018e6';

function drawHud(g, F, keys) {
  for (const f of F.f) {
    const s = f.side, m = x => s ? 1280 - x : x, bar = (x, y, w, h, col) => box(g, s ? 1280 - x - w : x, y, w, h, col), ratio = f.hp / f.max, B0 = 112, BW = 442;
    g.save(); if (s) { g.translate(1280, 0); g.scale(-1, 1); }
    shape(g, rr(16, 16, 88, 88, 6), f.c.col, 9); g.save(); g.beginPath(); g.roundRect(16, 16, 88, 88, 6); g.clip(); drawFace(g, f.c, f.hp <= 0 ? 'd' : ['hit', 'launch', 'dizzy', 'held'].includes(f.state) ? 'h' : f.state === 'attack' ? 'a' : 'n', 16, 16, 88); g.restore();
    shape(g, poly(B0, 24, B0 + BW, 24, B0 + BW - 16, 58, B0, 58), '#2a1014', 8);
    g.save(); g.beginPath(); poly(B0, 24, B0 + BW, 24, B0 + BW - 16, 58, B0, 58)(g); g.clip();
    box(g, B0, 24, BW * f.shown / f.max, 34, '#ffffff'); box(g, B0, 24, BW * ratio, 34, ratio > .3 ? grad(g, 0, 24, 0, 58, '#ffe88a', '#ffc21f', '#e08a00') : F.t % 20 < 10 ? '#ff3b2f' : '#ff7a5c'); box(g, B0, 26, BW * ratio, 3, '#ffffff88'); g.restore();
    // ultimate meter
    const full = f.meter >= 100, MW = 236; shape(g, rr(B0, 86, MW, 15, 3), '#10182a', 7); fillp(g, rr(B0, 86, Math.max(4, MW * f.meter / 100), 15, 3), full ? (F.t % 16 < 8 ? '#ffffff' : '#ff6a3d') : '#4ab8ff');
    // special cooldown pips
    for (let i = 0; i < 3; i++) { const x = 368 + i * 34, k = f.lock ? 0 : 1 - f.cd[i] / f.moves['s' + i].cd; shape(g, rr(x, 80, 27, 27, 4), '#1a2130', 6); g.save(); g.beginPath(); g.roundRect(x, 80, 27, 27, 4); g.clip(); box(g, x, 107 - 27 * k, 27, 27 * k, k >= 1 ? '#ffffff' : '#8a93b5'); g.restore(); const a = INK, cx = x + 13.5, cy = 93.5; if (i === 0) fillp(g, circ(cx, cy, 5), a); else if (i === 1) line(g, [cx - 6, cy, cx + 6, cy, cx + 1, cy - 5, cx + 6, cy, cx + 1, cy + 5], a, 3.5); else line(g, [cx, cy - 6, cx, cy + 6, cx - 5, cy + 1, cx, cy + 6, cx + 5, cy + 1], a, 3.5); }
    for (let i = 0; i < 2; i++) shape(g, circ(540 - i * 30, 84, 10), i < f.wins ? '#ffcf1f' : '#1a2130', 6);
    g.restore();
    const al = s ? 'right' : 'left'; txt(g, f.c.name, m(B0 + 2), 72, 18, '#ffffff', { a: al, o: 6 });
    if (full) txt(g, 'ULTIMATE READY' + (keys[s] ? '  ' + keys[s] : ''), m(B0 + 4), 120, 17, '#ffcf1f', { a: al, o: 6 });
    if (f.comboShow > 0 && f.comboN > 1) { const k = f.comboShow > 64 ? 1 + (f.comboShow - 64) * .06 : 1; g.globalAlpha = Math.min(1, f.comboShow / 12); txt(g, f.comboN + '', m(60), 250, 86 * k, '#ffcf1f', { a: al, o: 14 }); txt(g, 'HITS', m(60), 310, 28, '#ffffff', { a: al, o: 9 }); g.globalAlpha = 1; }
  }
  shape(g, rr(590, 14, 100, 66, 6), STEEL, 0); txt(g, F.training ? '∞' : Math.ceil(F.timer / 60), 640, 48, 44, F.timer < 600 && !F.training ? '#ff5a4a' : '#ffffff');
  if (F.training) txt(g, 'Training', 640, 102, 18, '#ffffff', { o: 6 });
  if (F.cut) drawCut(g, F.cut);
  const say = (s, k, c = '#ffffff', size = 118) => { const z = k < 8 ? 2.4 - k * .175 : 1; g.save(); g.translate(640, 330); g.scale(z, z); g.globalAlpha = Math.min(1, k / 5); g.rotate(-.04); txt(g, s, 0, 0, size, c, { o: 24 }); g.restore(); };
  if (F.phase === 'intro') { const r = F.f[0].wins === 1 && F.f[1].wins === 1; if (F.pt < 78) say(r ? 'Final round' : 'Round ' + F.round, F.pt); else say('Fight!', F.pt - 78, '#ffcf1f', 150); }
  if (F.phase === 'ko') { if (F.pt < 62) say('K.O.', F.pt, '#ff3b2f', 190); else drawCrash(g, F, F.pt - 62); }
  if (F.phase === 'time') say(F.winner ? '408: Time-out' : 'Draw', F.pt, '#ffffff', 92);
}
// Knock-out message, in the style of a system crash screen
function drawCrash(g, F, k) {
  const l = F.other(F.winner), p = Math.min(1, k / 9); g.save(); g.translate(640, 270); g.scale(1, p);
  shape(g, rr(-370, -140, 740, 280, 4), '#0b5fe0', 8); txt(g, ':(', -325, -72, 78, '#ffffff', { a: 'left' });
  txt(g, l.c.name + ' ran into a problem', -325, 4, 33, '#ffffff', { a: 'left', f: BODY, w: 700 }); txt(g, 'and needs to restart.', -325, 42, 33, '#ffffff', { a: 'left', f: BODY, w: 700 });
  txt(g, clamp(k * 1.6 | 0, 0, 100) + '% complete.  Stop code: ' + ({ dev: 'UNHANDLED_KEYBOARD', sys: 'RACK_OVERFLOW', pm: 'DEADLINE_EXCEEDED', qa: 'ASSERTION_FAILED', sec: 'UNAUTHORIZED_ACCESS', help: 'TICKET_CLOSED', hr: 'CONTRACT_TERMINATED', ceo: 'BUDGET_NOT_FOUND' })[F.winner.c.id], -325, 98, 25, '#ffffff', { a: 'left', f: BODY, w: 500 });
  g.restore();
}
function drawCut(g, c) {
  const t = c.t, k = t < 9 ? t / 9 : t > 52 ? 1 - (t - 52) / 10 : 1, f = c.f, s = f.side ? -1 : 1; g.save(); g.translate(640, 372); g.scale(s, 1);
  g.save(); g.beginPath(); poly(-700, -106 * k, 700, -166 * k, 700, 106 * k, -700, 166 * k)(g); g.clip(); box(g, -700, -180, 1400, 360, grad(g, -700, 0, 700, 0, shade(f.c.col, -.1), shade(f.c.col, -.45), shade(f.c.col, -.8))); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { g.globalAlpha = .1 + (i % 4) * .08; box(g, -1000 + ((i * 131 + t * 46) % 2000), -170 + (i * 53) % 340, 260, 2 + i % 3 * 2, '#ffffff'); } g.globalAlpha = .7; dot(g, f.c.col, -330, 0, 330); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (window.GFX) shoot(g, [{ c: f.c, pose: POSE.castS, expr: 'a', s: 1.06 }], { x0: -92 - t * .12, w: 260, h: 147, down: -205 }, -640, -185, 640, 362, { t: 20 }); g.restore();
  g.strokeStyle = '#ffffff'; for (const [a, b] of [[-106, -166], [166, 106]]) line(g, [-700, a * k, 700, b * k], '#ffffff', 4); g.scale(s, 1); g.rotate(-.043 * s); g.globalAlpha = k; txt(g, f.c.specials[3][0], 200 * s, -8, 62, '#ffffff', { o: 14, max: 720 }); txt(g, f.c.role, 200 * s, 50, 28, '#ffffff', { f: BODY, w: 700 }); g.restore();
}
const vsPose = [POSE.idle, POSE.guard];
function drawVersus(g, a, b, arena, t, ready) {
  const k = 1 - Math.pow(1 - Math.min(1, t / 16), 3); box(g, 0, 0, 1280, 720, '#0c1018');
  [[a, 0], [b, 1]].forEach(([c, s]) => {
    g.save(); g.translate((s ? 1 : -1) * 760 * (1 - k), 0); g.beginPath(); s ? poly(704, 0, 1280, 0, 1280, 720, 564, 720)(g) : poly(0, 0, 712, 0, 572, 720, 0, 720)(g); g.clip(); box(g, 0, 0, 1280, 720, grad(g, s ? 1280 : 0, 0, s ? 600 : 680, 720, shade(c.col, -.12), shade(c.col, -.55), shade(c.col, -.85))); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55; dot(g, c.col, s ? 950 : 330, 260, 430); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (Loader.has(c.id)) shoot(g, [{ c, pose: POSE.idle, expr: 'a', face: s ? -1 : 1, slot: s, snap: 0 }], { x0: s ? -145 : -95, w: 240, h: 216, down: -140 }, s ? 640 : 0, 0, 640, 576, { t: t + s * 50 });
    else { g.globalAlpha = .5; drawFace(g, c, 'n', s ? 760 : 120, 120, 380); }
    g.restore();
  });
  g.globalAlpha = k; box(g, 0, 552, 1280, 168, '#0c1018ee'); g.globalAlpha = 1;
  [[a, 0], [b, 1]].forEach(([c, s]) => {
    g.save(); g.globalAlpha = k; box(g, s ? 640 : 0, 552, 640, 4, c.col); const x = s ? 1240 : 40, al = s ? 'right' : 'left';
    txt(g, c.name, x, 594, 42, '#ffffff', { a: al, max: 520 }); txt(g, c.role, x, 632, 25, '#ffcf1f', { a: al, f: BODY, w: 700 }); txt(g, '“' + c.intro + '”', x, 674, 27, '#ffffff', { a: al, f: BODY, w: 500, max: 540 }); g.restore();
  });
  const z = t < 18 ? 0 : t < 26 ? 2.6 - (t - 18) * .2 : 1; if (z) { g.save(); g.translate(640, 330); g.scale(z, z); g.globalCompositeOperation = 'lighter'; dot(g, '#ff5a2a', 0, 0, 210); g.globalCompositeOperation = 'source-over'; txt(g, 'VS', 0, 2, 118, '#ffffff', { o: 14 }); g.restore(); }
  box(g, 470, 20, 340, 44, STEEL); txt(g, arena.name, 640, 43, 23, '#ffffff', { max: 320 }); if (!ready && t > 40) txt(g, 'Loading fighters', 640, 480, 24, '#ffffff', { f: BODY, w: 700, o: 6 });
}
