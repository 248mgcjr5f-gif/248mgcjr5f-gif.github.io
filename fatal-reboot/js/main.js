// Screens, match flow and the frame loop.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, isTouch = matchMedia('(pointer: coarse)').matches;
const cv = $('#view'), g2 = cv.getContext('2d');
const HOME = ARENAS.findIndex(a => a.id === 'board'); // the arena on the title screen, and where the last arcade fight takes place
let screen = 'title', F = null, vs = null, paused = false, scale = 1, shrink = 0, frame = 0;
const S = { mode: 'arcade', step: 0, a: store.get('last', 'dev'), b: 'ceo', cur: store.get('last', 'dev'), level: store.get('level', 1), arena: 0, ladder: [], rung: 0, retries: 0 };

function show(id) { screen = id; $$('.screen').forEach(e => e.hidden = e.id !== id); document.body.dataset.screen = id; if (id !== 'fight') scrollTo(0, 0); }
function focusFirst(sel) { const e = $(sel); if (e && !isTouch) e.focus({ preventScroll: true }); }
function title() { F = null; vs = null; Snd.music(null); show('title'); focusFirst('#menu button'); }

// ---------- fighter select ----------
function openSelect(mode) { S.mode = mode; S.step = 0; S.cur = S.a; show('select'); drawSelect(); focusFirst(`.tile[data-id=${S.cur}]`); }
function drawSelect() {
  const who = { arcade: ['Choose your fighter'], cpu: ['Choose your fighter', 'Choose your opponent'], duo: ['Player 1, choose your fighter', 'Player 2, choose your fighter'], train: ['Choose your fighter', 'Choose a sparring partner'] }[S.mode];
  $('#pickwho').textContent = who[S.step]; $('#levels').hidden = !['arcade', 'cpu'].includes(S.mode); const c = BY_ID[S.cur];
  $$('#levels button').forEach((b, i) => b.setAttribute('aria-pressed', i === S.level));
  $$('.tile').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === S.cur)); $('#select').style.setProperty('--c', c.col);
  $('#fname').textContent = c.name; $('#fnick').textContent = c.nick; $('#frole').textContent = c.role + ', ' + c.style.toLowerCase(); $('#fbio').textContent = c.bio;
  $('#fstats').innerHTML = ['Health', 'Speed', 'Power', 'Tricks'].map((n, i) => `<li><span>${n}</span><b role="img" aria-label="${c.stats[i]} out of 5">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= c.stats[i] ? 'on' : ''}"></i>`).join('')}</b></li>`).join('');
  const how = ['Special', 'Forward + Special', 'Down + Special', 'Ultimate']; $('#fmoves').innerHTML = c.specials.map(([n, d], i) => `<li><strong>${n}</strong> <em>${how[i]}</em><span>${d}</span></li>`).join(''); $('#choose').textContent = 'Choose ' + c.name.split(' ')[0]; S.pt = 0;
}
function choose() {
  Snd.play('ok');
  if (S.step === 0) { S.a = S.cur; store.set('last', S.a); if (S.mode === 'arcade') return startLadder(); S.step = 1; S.cur = pick(ROSTER.filter(c => c.id !== S.a)).id; drawSelect(); scrollTo(0, 0); focusFirst(`.tile[data-id=${S.cur}]`); return; }
  S.b = S.cur; show('arena'); focusFirst('.place');
}
function startLadder() { const boss = S.a === 'ceo' ? 'dev' : 'ceo', rest = ROSTER.map(c => c.id).filter(i => i !== S.a && i !== boss); for (let i = rest.length; i-- > 1;) { const j = Math.random() * (i + 1) | 0;[rest[i], rest[j]] = [rest[j], rest[i]]; } S.ladder = [...rest, boss]; S.rung = 0; S.retries = 0; nextRung(); }
function nextRung() { S.b = S.ladder[S.rung]; const last = S.rung === S.ladder.length - 1; S.arena = last ? HOME : (S.rung + S.a.length) % ARENAS.length; startFight(); }

// ---------- match ----------
function startFight() {
  const lv = S.mode === 'arcade' ? clamp(S.level + (S.rung >= 7 ? 1 : 0) - (S.rung < 1 ? 1 : 0), 0, 2) : S.level;
  F = new Fight({ a: S.a, b: S.b, arena: ARENAS[S.arena], training: S.mode === 'train', ai: [null, S.mode === 'duo' || S.mode === 'train' ? null : lv], onEnd: endMatch });
  if (calm) { Object.defineProperty(F, 'shake', { get: () => 0, set() {} }); Object.defineProperty(F, 'white', { get: () => 0, set() {} }); }
  vs = { t: 0 }; F.ready = false; { const f = F; Promise.all([Loader.char(S.a), Loader.char(S.b), Loader.arena(f.arena)]).then(() => { warm(f); f.ready = true; }).catch(() => { if (F === f) overlay('Could not load the fight', '<p>Check your connection and try again.</p>', [['Try again', 'retry0'], ['Main menu', 'title']]); }); } posterFor = null; paused = false; $('#over').hidden = true; show('fight'); fit(); $('#fight').focus({ preventScroll: true }); Snd.music(ARENAS[S.arena].music);
}
function endMatch(w, l) {
  Snd.music(null); const mine = w.side === 0, arc = S.mode === 'arcade', done = arc && mine && S.rung === S.ladder.length - 1;
  const h = done ? 'You run the company now' : S.mode === 'duo' ? `Player ${w.side + 1} wins` : mine ? 'You win' : 'You lose';
  const btn = arc ? mine ? done ? [['Play again', 'arcade']] : [[`Next: ${BY_ID[S.ladder[S.rung + 1]].name}`, 'next']] : [['Try again', 'retry']] : [['Rematch', 'retry']]; btn.push(['Change fighters', 'select'], ['Main menu', 'title']);
  const s = F.f[0].stat; overlay(h, `<p class="quote">“${w.c.win}”<br><span>${w.c.name}, ${w.c.role}</span></p>` + (done ? `<p>All eleven colleagues beaten with ${S.retries} ${S.retries === 1 ? 'retry' : 'retries'}. Enjoy the parking spot.</p>` : arc ? `<ol class="ladder" aria-label="Arcade progress">${S.ladder.map((id, i) => `<li class="${i < S.rung + (mine ? 1 : 0) ? 'beat' : ''}"><canvas data-face="${id}" width="96" height="96"></canvas></li>`).join('')}</ol>` : '') + `<p class="nums">${S.mode === 'duo' ? 'Player 1: ' : ''}${s.hits} hits landed, best combo ${s.combo}, ${Math.round(s.dmg)} damage</p>`, btn);
}
function overlay(h, body, btns) { const o = $('#over'); $('#overh').textContent = h; $('#overb').innerHTML = body; $('#overa').innerHTML = btns.map(([t, a]) => `<button data-act="${a}">${t}</button>`).join(''); o.hidden = false; paintFaces(o); focusFirst('#overa button'); }
function pause() {
  if (screen !== 'fight' || !F || F.phase === 'over') return; if (paused) return resume(); paused = true; if (Snd.ctx) Snd.ctx.suspend(); const c = BY_ID[S.a];
  overlay('Paused', `<ul class="mini">${c.specials.map(([n], i) => `<li><strong>${n}</strong><span>${['Special', 'Forward + Special', 'Down + Special', 'Ultimate, full meter'][i]}</span></li>`).join('')}</ul>`, [['Resume', 'resume'], ['Restart fight', 'retry0'], ['Change fighters', 'select'], ['Main menu', 'title']]);
}
function resume() { paused = false; $('#over').hidden = true; if (Snd.ctx) Snd.ctx.resume(); $('#fight').focus({ preventScroll: true }); }
const ACT = { resume, retry() { if (S.mode === 'arcade') S.retries++; startFight(); }, retry0: startFight, next() { S.rung++; nextRung(); }, select() { openSelect(S.mode); }, arcade() { openSelect('arcade'); }, title };
$('#over').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; if (Snd.ctx) Snd.ctx.resume(); paused = false; Snd.play('ok'); ACT[b.dataset.act](); });

// ---------- static parts of the menus ----------
function paintFaces(root) { root.querySelectorAll('canvas[data-face]').forEach(c => { const g = c.getContext('2d'), f = BY_ID[c.dataset.face], i = faceImg(f, 'n'), go = () => drawFace(g, f, 'n', 0, 0, c.width); i.complete ? go() : i.addEventListener('load', go); }); }
$('#tiles').innerHTML = ROSTER.map(c => `<button class="tile" data-id="${c.id}" style="--c:${c.col}"><i><canvas data-face="${c.id}" width="220" height="220"></canvas></i><span>${c.role}</span></button>`).join('');
$('#levels').innerHTML = LEVELS.map((l, i) => `<button data-l="${i}">${l.name} <small>${l.hint}</small></button>`).join('');
$('#places').innerHTML = ARENAS.map((a, i) => `<button class="place" data-i="${i}"><canvas width="960" height="540"></canvas><div><strong>${a.name}</strong><span>${a.sub}</span></div></button>`).join('');
function paintPlaces() { $$('.place canvas').forEach((c, i) => { const m = new Image(); m.onload = () => c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); m.src = `arena/${ARENAS[i].file}_s.jpg`; }); }
$('#tiles').addEventListener('click', e => { const b = e.target.closest('.tile'); if (!b) return; if (S.cur === b.dataset.id) return choose(); S.cur = b.dataset.id; Snd.play('move'); drawSelect(); });
$('#tiles').addEventListener('focusin', e => { const b = e.target.closest('.tile'); if (b && b.matches(':focus-visible') && S.cur !== b.dataset.id) { S.cur = b.dataset.id; Snd.play('move'); drawSelect(); } });
$('#levels').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.level = +b.dataset.l; store.set('level', S.level); Snd.play('move'); drawSelect(); } });
$('#choose').addEventListener('click', choose); $('#anyone').addEventListener('click', () => { S.cur = pick(ROSTER).id; choose(); });
$('#places').addEventListener('click', e => { const b = e.target.closest('.place'); if (b) { S.arena = +b.dataset.i; Snd.play('ok'); startFight(); } });
$('#menu').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Snd.init(); Snd.play('ok'); b.dataset.mode === 'help' ? openHelp() : openSelect(b.dataset.mode); });
$$('[data-back]').forEach(b => b.addEventListener('click', () => { Snd.play('move'); if (screen === 'arena') { S.step = 1; show('select'); drawSelect(); } else if (screen === 'select' && S.step) { S.step = 0; S.cur = S.a; drawSelect(); } else title(); }));
$('#pausebtn').addEventListener('click', pause); $$('.mute').forEach(b => b.addEventListener('click', () => { Snd.init(); const on = Snd.toggle(); $$('.mute').forEach(m => m.textContent = on ? 'Sound on' : 'Sound off'); }));

// ---------- controls screen ----------
let binding = null;
function openHelp() { show('help'); drawKeys(); focusFirst('#help [data-back]'); }
function drawKeys() { $('#keys').innerHTML = Object.entries(ACTIONS).map(([k, n]) => `<tr><th scope="row">${n}</th>${[0, 1].map(p => `<td><button class="key" data-p="${p}" data-k="${k}" aria-label="Player ${p + 1} ${n}">${binding && binding.p === p && binding.k === k ? 'Press a key' : keyName(Keys[p][k])}</button></td>`).join('')}</tr>`).join(''); }
$('#keys').addEventListener('click', e => { const b = e.target.closest('.key'); if (b) { binding = { p: +b.dataset.p, k: b.dataset.k }; drawKeys(); $(`.key[data-p="${binding.p}"][data-k="${binding.k}"]`).focus(); } });
$('#resetkeys').addEventListener('click', () => { DEFAULT_KEYS.forEach((s, i) => Object.assign(Keys[i], s)); store.set('keys', Keys); drawKeys(); }); addEventListener('labels', () => { if (screen === 'help') drawKeys(); });

// ---------- keyboard ----------
const DIRS = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };
function navigate(k) { // move focus to the nearest control in that direction
  const root = !$('#over').hidden && screen === 'fight' ? $('#over') : $('#' + screen), els = [...root.querySelectorAll('button')].filter(e => e.offsetParent), c = document.activeElement; if (!els.includes(c)) return els[0] && els[0].focus();
  const [dx, dy] = DIRS[k], r = c.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2; let best = null, bs = 1e9;
  for (const e of els) { if (e === c) continue; const q = e.getBoundingClientRect(), x = q.x + q.width / 2 - cx, y = q.y + q.height / 2 - cy, along = x * dx + y * dy, off = Math.abs(x * dy) + Math.abs(y * dx); if (along < 6) continue; const s = along + off * 2.4; if (s < bs) { bs = s; best = e; } } if (best) { best.focus(); if (!best.closest('#tiles')) Snd.play('move'); }
}
const fighting = () => screen === 'fight' && !paused && $('#over').hidden;
addEventListener('keydown', e => {
  if (e.key.length === 1) labels[e.code] = e.key.toUpperCase(); Snd.init();
  if (binding) { e.preventDefault(); if (e.code !== 'Escape') { for (const s of Keys) for (const k in s) if (s[k] === e.code) s[k] = Keys[binding.p][binding.k]; Keys[binding.p][binding.k] = e.code; store.set('keys', Keys); } const b = binding; binding = null; drawKeys(); $(`.key[data-p="${b.p}"][data-k="${b.k}"]`).focus(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Escape' || (e.code === 'KeyP' && screen === 'fight')) { e.preventDefault(); if (screen === 'fight') pause(); else if (screen !== 'title') $('#' + screen + ' [data-back]').click(); return; }
  if (fighting()) { if (vs && !e.repeat && vs.t > 12) { vs.t = 999; } down.add(e.code); if (Keys.some(s => Object.values(s).includes(e.code)) || e.code === 'Space') e.preventDefault(); return; }
  for (const s of Keys) for (const k of 'lrud') if (s[k] === e.code) { e.preventDefault(); navigate(k); return; }
});
addEventListener('keyup', e => down.delete(e.code));
addEventListener('blur', () => { down.clear(); if (fighting() && !vs) pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && fighting()) pause(); });
addEventListener('pointerdown', () => Snd.init());

// ---------- touch pad ----------
if (isTouch) document.body.classList.add('touch');
{
  const pad = $('#dpad'), at = e => { const r = pad.getBoundingClientRect(), x = (e.clientX - r.x) / r.width - .5, y = (e.clientY - r.y) / r.height - .5, m = Math.hypot(x, y); touch.l = +(m > .12 && x < -.12 && -x > Math.abs(y) * .45); touch.r = +(m > .12 && x > .12 && x > Math.abs(y) * .45); touch.u = +(y < -.18 && -y > Math.abs(x) * .6); touch.d = +(y > .14 && y > Math.abs(x) * .5); $('#nub').style.transform = `translate(${clamp(x, -.35, .35) * r.width}px,${clamp(y, -.35, .35) * r.height}px)`; };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.setPointerCapture(e.pointerId); at(e); }); pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) at(e); });
  const off = () => { touch.l = touch.r = touch.u = touch.d = 0; $('#nub').style.transform = ''; }; pad.addEventListener('pointerup', off); pad.addEventListener('pointercancel', off);
  $$('#acts button').forEach(b => { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); touch[k] = 1; b.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { touch[k] = 0; b.classList.remove('on'); }); });
  $('#fight').addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('pointerdown', () => { if (vs && vs.t > 12) vs.t = 999; });
}

// ---------- gamepad menu navigation ----------
let padPrev = {};
function padMenu() { const p = pads()[0]; if (!p) return; const s = padState(p), a = p.buttons[0]?.pressed, b = p.buttons[1]?.pressed, st = p.buttons[9]?.pressed; const n = { ...s, a, b, st }; const hit = k => n[k] && !padPrev[k]; if (hit('st') && screen === 'fight') pause(); else if (!fighting()) { for (const k of 'lrud') if (hit(k)) navigate(k); if (hit('a')) { Snd.init(); document.activeElement?.click?.(); } if (hit('b') && !['title', 'fight'].includes(screen)) $('#' + screen + ' [data-back]').click(); } padPrev = n; }

// ---------- drawing the menus ----------
function sizeCanvas(c) { const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return [r.width, r.height, d]; }
function drawPoster(t) { // the System Engineer against the CEO in the boardroom
  const c = $('#poster'), [w, h, d] = sizeCanvas(c), g = c.getContext('2d'), A = ARENAS[HOME]; if (!w || !h || !A.plates || !Loader.has('syseng') || !Loader.has('ceo')) return;
  const wide = innerWidth > 700, vh = wide ? 540 : 430, vw = Math.min(2100, vh * w / h), H = vw * h / w, mid = 1000, q = Math.min(1, 1500 * 900 / (w * d * h * d)) ** .5, b = Math.sin(t * .05) * 3, P = (p, a) => { const o = p.slice(); o[2] += b * a; o[0] += b * .4; o[4] -= b; return o; };
  if (posterFor !== A) { GFX.useArena(A, A.plates); posterFor = A; owner = null; } g.setTransform(d, 0, 0, d, 0, 0);
  shoot(g, [{ c: BY_ID.ceo, slot: 1, pose: P(POSE.swingW, 1), x: mid + 122, z: -14, face: -1, expr: 'a', weapon: 'club', sway: 3 }, { c: BY_ID.syseng, slot: 0, pose: P(POSE.swingS, -1), x: mid - 118, z: 14, expr: 'a', weapon: 'blade', sway: 3 }], { x0: mid - vw * (wide ? .7 : .5), w: vw, h: H, down: wide ? 62 : 44 }, 0, 0, w, h, { arena: 1, t, dim: .8, res: d * q });
  const s = w / vw, x = w * (wide ? .7 : .5) + 34 * s, y = h - (wide ? 62 : 44) * s - 236 * s; g.save(); g.globalCompositeOperation = 'lighter'; const p = .85 + Math.sin(t * .21) * .1; dot(g, '#a4ff2a', x, y, 120 * s * p); dot(g, '#ffffff', x, y, 42 * s * p); g.translate(x, y); g.scale(s, s); for (let i = 0; i < 13; i++) { const a = i * TAU / 13 + .2, l = 60 + (i * 37 + t * .8) % 90; g.globalAlpha = 1 - l / 160; line(g, [Math.cos(a) * l * .6, Math.sin(a) * l * .6, Math.cos(a) * l, Math.sin(a) * l], i % 2 ? '#ffffff' : '#a4ff2a', 2.4); } g.restore();
}
let posterFor = null;
function drawPreview(t) {
  const c = $('#preview'), [w, h, d] = sizeCanvas(c), g = c.getContext('2d'), f = BY_ID[S.cur]; if (!w) return; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); posterFor = null;
  Loader.char(f.id); if (!Loader.has(f.id)) { const n = Math.min(w, h) * .7; g.globalAlpha = .5 + Math.sin(t * .1) * .15; drawFace(g, f, 'n', (w - n) / 2, (h - n) / 2, n); g.globalAlpha = 1; return; }
  S.pt = (S.pt || 0) + 1; const q = S.pt % 300; let p = POSE.idle, ex = 'n', wp = null; if (q > 130 && q < 145) { p = POSE.swingW; wp = f.weapon; } else if (q >= 145 && q < 178) { p = POSE.swingS; wp = f.weapon; ex = 'a'; } else if (q > 230 && q < 285) { p = POSE.win; ex = 'w'; }
  S.pose = (S.pose || POSE.idle).map((v, i) => lerp(v, p[i] + (p === POSE.idle ? Math.sin(t * .07 + i) * 2 * (i < 6) : 0), .22)); const H = 400, W = H * w / h; shoot(g, [{ c: f, pose: S.pose, expr: ex, weapon: wp }], { x0: -W / 2 + 24, w: W, h: H, down: 34 }, 0, 0, w, h, { t, ground: 1, res: d });
}

// ---------- loop ----------
function fit() { const r = cv.getBoundingClientRect(); const s = clamp(Math.ceil(r.width * Math.min(devicePixelRatio || 1, 2) / 1280 * 4) / 4, .5, 1.75) - shrink; const n = Math.max(.5, s); if (n !== scale || cv.width !== 1280 * n) { scale = n; cv.width = 1280 * n; cv.height = 720 * n; } }
addEventListener('resize', () => { if (screen === 'fight') fit(); });
let last = performance.now(), acc = 0, slow = 0;
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(100, now - last); last = now; frame++; padMenu();
  if (screen === 'title') return frame % 2 || drawPoster(calm ? 40 : now * .06); if (screen === 'select') return drawPreview(calm ? 40 : now * .06); if (screen !== 'fight' || !F) return;
  if (!paused && F.phase !== 'over') {
    acc = Math.min(acc + dt, 80); let n = 0;
    while (acc >= 1000 / 60 - .5 && n++ < 5) { acc -= 1000 / 60; if (vs) { if (++vs.t > 150 && !F.ready) vs.t = 100; if (vs.t > 150) { vs = null; down.clear(); } } else F.step([readInput(0, S.mode !== 'duo'), S.mode === 'duo' ? readInput(1, 0) : BLANK()]); }
    // drop resolution on slow devices
    slow = dt > 24 ? slow + 1 : Math.max(0, slow - .5); if (slow > 70 && scale > .75) { slow = 0; shrink += .25; fit(); if (window.GFX && shrink >= .5) GFX.quality(1); }
  }
  render();
}
function render() { g2.setTransform(scale, 0, 0, scale, 0, 0); if (vs) return drawVersus(g2, F.f[0].c, F.f[1].c, F.arena, vs.t, F.ready); F.draw(g2, scale, shrink >= .5); g2.setTransform(scale, 0, 0, scale, 0, 0); drawHud(g2, F, isTouch ? ['', ''] : [keyName(Keys[0].U), S.mode === 'duo' ? keyName(Keys[1].U) : '']); }
paintFaces(document); show('title'); focusFirst('#menu button');
paintPlaces(); document.fonts.load('40px "Dela Gothic One"').catch(() => {}); document.fonts.load('700 20px "Barlow Condensed"').catch(() => {}); document.fonts.load('500 20px "Barlow Condensed"').catch(() => {});
Loader.studio().then(() => Promise.all([Loader.arena(ARENAS[HOME]), Loader.char('syseng'), Loader.char('ceo')])).catch(() => {});
addEventListener('nogl', () => overlayNoGL());
function overlayNoGL() { const p = $('.lead p'); p.textContent = 'This browser has 3D graphics (WebGL) switched off, and the game needs it. Turn on hardware acceleration or try another browser.'; $('#menu').hidden = true; }
requestAnimationFrame(loop);
