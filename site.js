// The cabinet: scrolling moves through the games, on a game the joystick and the Back and Next buttons do the same, on the title screen they move the cursor. Start launches the game on screen.
const $ = i => document.getElementById(i), root = document.documentElement.style, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const list = $('games'), games = [...list.children], stick = document.querySelector('.stick');
const N = games.length; let at = -1, goal = 0;

// Artwork sits behind the text and moves slower than it.
$('art').innerHTML = games.map(g => `<div><i style="${['--p', '--pm', '--z'].map(v => g.style.getPropertyValue(v) && `${v}:${g.style.getPropertyValue(v)}`).filter(Boolean).join(';')}"></i></div>`).join('');
const art = [...$('art').children], load = i => { const g = games[i]; if (g) for (const v of ['--i', '--im']) if (g.style.getPropertyValue(v)) art[i].firstChild.style.setProperty(v, g.style.getPropertyValue(v)); };

// Sound is off until someone turns it on.
let ac, on = false;
const tone = (f, t = 0, l = .09) => { if (!on) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + t; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.035, n); g.gain.exponentialRampToValueAtTime(.0001, n + l); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + l); };
$('snd').onclick = () => { on = !on; ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); $('snd').textContent = on ? 'Sound on' : 'Sound off'; $('snd').setAttribute('aria-pressed', on); tone(660); tone(990, .08); };

// The 3D cabinet (cabinet/cabinet.js) follows along when it is there.
const state = {}; function deck(o) { Object.assign(state, o); if (window.cabinet) { Object.assign(window.cabinet, state); window.cabinet.draw(); } }
addEventListener('cabinetready', () => deck({}));

// Nothing shows until the cabinet stands there; then it switches on and the picture tube opens up (.on in style.css, `since` in cabinet.js).
const html = document.documentElement; let awake = false;
function boot() { html.classList.remove('on'); void html.offsetWidth; html.classList.add('on'); awake = true; deck({ since: calm ? -1e6 : performance.now() }); }
addEventListener('cabinetshown', () => { if (!awake) boot(); }); if (html.classList.contains('flat')) boot();
// On a very slow connection the drawn cabinet stands in; the 3D one takes over when it arrives.
const standIn = () => { if (awake) return; if (document.hidden) return setTimeout(standIn, 1000); html.classList.add('flat'); boot(); }; setTimeout(standIn, 9000);

function arrive(i) {
  if (i === at) return; const first = at < 0; at = i; const g = games[i], d = g.dataset;
  root.setProperty('--body', d.body); root.setProperty('--one', d.one); root.setProperty('--two', d.two);
  document.body.dataset.game = g.id; const play = g.querySelector('.play'); deck({ light: d.light || d.body, lit: play || !i ? 1 : 0 });
  $('start-game').setAttribute('aria-disabled', !!i && !play); $('start-game').setAttribute('aria-label', !i ? 'Show the selected game' : play ? play.textContent : 'Not playable yet');

  [i, i + 1, i - 1].forEach(load); weather(d.air); stick.setAttribute('aria-label', !i ? 'Move down the list' : i === N - 1 ? 'Back to the start' : 'Next game');
  if (!first) { tone(330 + i * 55); }
}
function place() {
  const y = list.scrollTop, h = list.clientHeight; let best = 0;
  games.forEach((g, i) => { const a = g.offsetTop - y, b = a + g.offsetHeight; // art fills the screen while its game does
    const s = a > 0 ? Math.min(1, a / h) : b < h ? Math.max(-1, (b - h) / h) : 0;
    art[i].style.visibility = Math.abs(s) < 1 ? 'visible' : 'hidden'; art[i].style.transform = `translateY(${s * 100}%)`; art[i].firstChild.style.transform = calm ? '' : `translateY(${s * -45}%)`;
    if (Math.abs(s) < .5) best = i; });
  arrive(best);
}
let queued = false; list.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; place(); }); } }, { passive: true });
list.addEventListener('scrollend', () => { goal = at; if (at && used) mark(at - 1); });
let moved = 0;
function go(i) { goal = (i + N) % N; moved = performance.now(); if (goal) mark(goal - 1); list.scrollTo({ top: games[goal].offsetTop, behavior: calm ? 'auto' : 'smooth' }); }
// On the title screen the joystick, the arrows and Back and Next move the cursor in the list.
const menu = [...document.querySelectorAll('.menu a')]; let sel = 0;
function mark(i) { sel = (i + menu.length) % menu.length; menu.forEach((a, k) => a.classList.toggle('on', k === sel)); }
menu.forEach((a, k) => { a.addEventListener('pointerenter', e => e.pointerType === 'mouse' && mark(k)); a.addEventListener('focus', () => mark(k)); }); mark(0);
const move = d => { if (at || performance.now() - moved < 500 && goal) return step(d); lean(0, d); mark(sel + d); tone(d > 0 ? 440 : 494, 0, .06); };
const step = d => { const from = performance.now() - moved < 700 ? goal : at; if (d < 0 && from === 0) return; lean(0, d); go(from + d); };

// Start presses the play button of the game on screen; on the title screen it goes to the selected game.
function start() { if (!at) { tone(660); tone(990, .08); return go(sel + 1); } const p = games[at].querySelector('.play'); if (!p) return tone(140, 0, .2); tone(660); tone(880, .08); tone(1320, .16); p.click(); }

// The push buttons
['prev-game', 'next-game', 'start-game'].forEach((id, k) => { const b = $(id), press = v => deck({ press: [0, 1, 2].map(n => n === k ? v : 0) }); b.onclick = () => { if (k < 2) { tone(520); move(k ? 1 : -1); } else start(); }; b.addEventListener('pointerdown', () => press(1)); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, () => press(0)); });

// Links to a game (sign, start button) scroll the screen instead of the page.
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const i = games.findIndex(g => g.id === a.hash.slice(1)); tone(520); go(i); });

// Wheel and trackpad: one push is one game. A game taller than the screen scrolls normally until its edge.
let last = 0, power = 0, busy = 0;
addEventListener('wheel', e => { if (!awake || $('box').open || e.ctrlKey) return; const d = e.deltaY || e.deltaX, n = e.timeStamp, g = games[at];
  const more = d > 0 ? g.offsetTop + g.offsetHeight - list.scrollTop - list.clientHeight : list.scrollTop - g.offsetTop;
  if (more > 4 && g.offsetHeight > list.clientHeight + 4 && list.contains(e.target)) return;
  e.preventDefault(); const fresh = n - last > 140 || Math.abs(d) > power * 1.4 + 4; last = n; power = Math.abs(d);
  if (Math.abs(d) < 3 || n < busy || !fresh) return; busy = n + 420; step(Math.sign(d)); }, { passive: false });

addEventListener('keydown', e => { if (!awake || $('box').open || e.metaKey || e.ctrlKey || e.altKey) return;
  const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, s: 1, d: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1, w: -1, a: -1 }[e.key];
  if (d) { e.preventDefault(); if (!e.repeat || !at) move(d); } else if (e.key === 'Home') { e.preventDefault(); go(0); } else if (e.key === 'End') { e.preventDefault(); go(N - 1); } });

// Joystick: pull it up, down, left or right. A plain click goes to the next game.
let back; function lean(x, y, hold) { stick.style.setProperty('--rx', x * 26 + 'deg'); stick.style.setProperty('--ry', 1 - y * .3); deck({ x, y }); clearTimeout(back); if (!hold) back = setTimeout(() => { stick.style.removeProperty('--rx'); stick.style.removeProperty('--ry'); deck({ x: 0, y: 0 }); }, 170); }
let grab = null, pulled = false;
stick.addEventListener('pointerdown', e => { grab = [e.clientX, e.clientY]; pulled = false; stick.setPointerCapture(e.pointerId); });
stick.addEventListener('pointermove', e => { if (!grab) return; const lim = v => Math.max(-1, Math.min(1, v / 40)), x = lim(e.clientX - grab[0]), y = lim(e.clientY - grab[1]); const big = Math.abs(x) > Math.abs(y) ? x : y;
  if (Math.abs(big) > .55 && !pulled) { pulled = true; move(Math.sign(big)); } if (Math.abs(big) < .3 && pulled && performance.now() - moved > 250) pulled = false; lean(x, y, true); });
const drop = () => { grab = null; lean(0, 0); }; stick.addEventListener('pointerup', drop); stick.addEventListener('pointercancel', drop);
stick.addEventListener('click', () => { if (!pulled) move(1); pulled = false; });

// Gamepad: stick or d-pad to move, first button to play.
let pad = {}; function gamepad() { const g = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!g || !awake || $('box').open) return;
  const n = { up: g.buttons[12]?.pressed || g.buttons[14]?.pressed || g.axes[1] < -.6 || g.axes[0] < -.6, down: g.buttons[13]?.pressed || g.buttons[15]?.pressed || g.axes[1] > .6 || g.axes[0] > .6, a: g.buttons[0]?.pressed };
  if (n.up && !pad.up) move(-1); if (n.down && !pad.down) move(1); if (n.a && !pad.a) { const p = games[at].querySelector('.play'); at && p ? location.assign(p.href) : start(); } pad = n; }

// Screenshots
let shots = [], J = 0; const show = () => { const i = shots[J]; $('big').src = i.src; $('big').alt = $('cap').textContent = i.alt; }, turn = d => { J = (J + d + shots.length) % shots.length; show(); };
list.addEventListener('click', e => { const b = e.target.closest('.shots button'); if (!b) return; shots = [...b.parentElement.querySelectorAll('img')]; J = shots.indexOf(b.firstElementChild); show(); $('box').showModal(); tone(700); });
$('prev').onclick = () => turn(-1); $('next').onclick = () => turn(1); $('shut').onclick = () => $('box').close(); $('box').onclick = e => { if (e.target === $('box')) $('box').close(); }; $('box').onkeydown = e => { if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); };

// Weather on the screen: rain in Norway, ash over the bunker, stars for Pip.
const cv = $('air'), x = cv.getContext('2d'); let W = 0, H = 0, bits = [], kind = '';
function weather(k) { kind = k; bits = Array.from({ length: { rain: 100, ash: 55, dust: 40, spark: 28, star: 20, snow: 55 }[k] }, () => ({ x: Math.random() * W, y: Math.random() * H, z: .4 + Math.random() * .9, p: Math.random() * 6.3 })); }
function fit() { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); if (kind) weather(kind); if (at >= 0) list.scrollTo({ top: games[at].offsetTop, behavior: 'instant' }); place(); }
let t0 = 0; function draw(n) {
  const dt = Math.min(.05, (n - t0) / 1000), t = n / 1000; t0 = n; gamepad(); x.clearRect(0, 0, W, H);
  for (const b of bits) {
    if (kind === 'rain') { b.y += dt * 800 * b.z; b.x -= dt * 110 * b.z; x.strokeStyle = `rgba(190,210,255,${.32 * b.z})`; x.lineWidth = 1.3; x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(b.x + 3, b.y - 20 * b.z); x.stroke(); }
    else if (kind === 'star') { b.y -= dt * 30 * b.z; x.save(); x.translate(b.x, b.y); x.rotate(t * .6 + b.p); x.fillStyle = `rgba(255,221,90,${.55 + .4 * Math.sin(t * 2 + b.p)})`; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = (i % 2 ? 3.6 : 8) * b.z; x.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } x.fill(); x.restore(); }
    else { const ash = kind === 'ash', snow = kind === 'snow'; b.y += dt * (snow ? 75 : ash ? 30 : -13) * b.z; b.x += (Math.sin(t * .7 + b.p) * 14 + (snow ? -40 : ash ? 18 : 6)) * dt; x.fillStyle = `rgba(${{ ash: '255,190,130', dust: '255,236,200', spark: '255,255,255', snow: '255,255,255' }[kind]},${snow ? .75 * b.z : Math.max(0, .3 + .35 * Math.sin(t * 1.6 + b.p))})`; x.beginPath(); x.arc(b.x, b.y, 2.1 * b.z, 0, 7); x.fill(); }
    if (b.y > H + 25) b.y = -15; if (b.y < -25) b.y = H + 15; if (b.x > W + 15) b.x = -10; if (b.x < -15) b.x = W + 10;
  }
  requestAnimationFrame(draw);
}
// Every visit opens on the list. A link such as /#bunkered only puts the cursor on that game.
let used = false; for (const e of ['pointerdown', 'wheel', 'keydown', 'touchstart']) addEventListener(e, () => used = true, { capture: true, passive: true, once: true });
const home = () => { if (!used) { goal = 0; list.scrollTo({ top: 0, behavior: 'instant' }); } };
const linked = games.findIndex(g => '#' + g.id === location.hash); if (linked > 0) mark(linked - 1); if (location.hash) history.replaceState(null, '', location.pathname + location.search);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
home(); fit(); new ResizeObserver(fit).observe(list); addEventListener('load', home); addEventListener('pageshow', e => { if (e.persisted) { used = false; if (awake) boot(); } home(); requestAnimationFrame(home); setTimeout(home, 250); }); if (!calm) requestAnimationFrame(draw);
