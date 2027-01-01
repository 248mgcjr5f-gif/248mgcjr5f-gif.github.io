{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const CONT = { AF: 'Africa', AS: 'Asia', EU: 'Europe', NA: 'North America', SA: 'South America', OC: 'Oceania' };
const IN = { ...CONT, world: 'the world' };
const MIN = 60000, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const byId = new Map(COUNTRIES.map(c => [c.id, c]));
const letterOf = c => norm(c.name)[0].toUpperCase();
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l => [l, COUNTRIES.filter(c => letterOf(c) === l).length]);
const fmt = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` };
const fine = ms => `${fmt(ms)}.${Math.floor(ms % 1000 / 100)}`;
const clock = ms => `${ms % MIN ? fmt(ms) : ms / MIN} min`;
const plural = n => n === 1 ? '1 country' : `${n} countries`;

// Time limits: 25 minutes for the world, 20 for the states. A continent gets one minute plus
// twelve seconds per country, rounded to half a minute. A letter gets one minute plus ten seconds per country.
const letterTime = n => MIN + n * 10000;
const contTime = n => Math.round((MIN + n * 12000) / 30000) * 30000;
function rules(mode, sub) {
  if (mode === 'states') return { title: 'Name the states', map: 'US', time: 20 * MIN, items: STATES, hint: 'Type a state' };
  if (mode === 'letter') { const items = COUNTRIES.filter(c => letterOf(c) === sub); return { title: `Countries starting with ${sub}`, map: 'world', time: letterTime(items.length), items, hint: `Type a country with ${sub}` } }
  const items = sub === 'world' ? COUNTRIES : COUNTRIES.filter(c => c.c === sub);
  return { title: sub === 'world' ? 'All countries' : CONT[sub], map: sub, time: sub === 'world' ? 25 * MIN : contTime(items.length), items, hint: 'Type a country' };
}
const boardName = b => { const [m, s] = b.split(':'); return m === 'shapes' ? 'Guess the shape' : m === 'states' ? 'Name the states' : m === 'letter' ? `Countries starting with ${s}` : `Name all countries: ${s === 'world' ? 'whole world' : CONT[s]}` };

let view = 'home';
function show(v) {
  view = v;
  for (const m of document.querySelectorAll('main')) m.hidden = m.id !== v;
  scrollTo(0, 0);
  if (v === 'home') spin();
}
function home() { Voice.stop(); game = null; quiz = null; show('home') }

/* ---------- home and setup ---------- */
const art = k => `<svg class="art" viewBox="0 0 200 200" aria-hidden="true"><path d="${ART[k]}"/></svg>`;
$('modes').innerHTML = [
  ['countries', 'Name all countries', 'One continent or the whole world', art('AF'), 0],
  ['letter', 'Countries starting with the letter…', 'Pick one, find them all', '<span class="art big">S</span>', 1],
  ['states', 'Name the states', 'All 50 in 20 minutes', art('usa'), 2],
  ['shapes', 'Guess the shape', '20 outlines, four answers each', art('italy'), 4]
].map(([m, t, d, a, k]) => `<button data-mode="${m}" style="background:var(--k${k})">${a}<b>${t}</b><span>${d}</span></button>`).join('');
$('modes').onclick = e => {
  const m = e.target.closest('button')?.dataset.mode;
  if (m === 'states') startGame('states'); else if (m === 'shapes') startQuiz(); else if (m) setup(m);
};
function setup(mode) {
  const o = $('options'), L = mode === 'letter';
  $('setupTitle').textContent = L ? 'Pick a letter' : 'Where do you want to play?';
  $('setupText').textContent = L ? 'The small number is how many countries you need to find. The clock starts when you pick.' : 'The clock starts when you pick. Small countries show up as dots, and you can zoom the map.';
  o.className = L ? 'letters' : '';
  o.innerHTML = L
    ? `<button class="wide" data-sub="?"><b>Surprise me</b><span>A random letter with at least three countries</span></button>` + LETTERS.map(([l, n], i) => `<button data-sub="${l}" ${n ? '' : 'disabled'} aria-label="${l}, ${plural(n)}"><b>${l}</b><span>${n}</span></button>`).join('')
    : `<button class="wide" data-sub="world"><b>Whole world</b><span>195 countries, 25 minutes</span></button>` + Object.entries(CONT).map(([c, n], i) => `<button data-sub="${c}" style="background:var(--k${i % 5})">${art(c)}<b>${n}</b><span>${plural(rules(mode, c).items.length)}, ${clock(rules(mode, c).time)}</span></button>`).join('');
  o.onclick = e => {
    let s = e.target.closest('button')?.dataset.sub; if (!s) return;
    if (s === '?') { const p = LETTERS.filter(x => x[1] > 2); s = p[Math.floor(Math.random() * p.length)][0] }
    startGame(mode, s);
  };
  show('setup');
}
document.addEventListener('click', e => { if (e.target.closest('[data-home]')) home() });

/* ---------- naming game ---------- */
let game = null;
const say = t => { $('say').textContent = t };
async function startGame(mode, sub = '', saved) {
  Voice.stop();
  const r = rules(mode, sub), f = $('field');
  const g = game = { mode, sub, ...r, board: sub ? `${mode}:${sub}` : mode, found: new Set(), start: 0, match: Matcher(r.items, [...COUNTRIES, ...STATES]) };
  $('gameTitle').textContent = r.title; $('map').classList.toggle('nodots', mode === 'letter'); $('result').hidden = true; $('answer').hidden = $('say').hidden = false; $('quit').textContent = 'Give up'; $('quit').hidden = false;
  f.value = ''; f.placeholder = r.hint; say('Loading the map…');
  drawList(); tick(); show('game'); fitHeight();
  f.focus();  // inside the tap, so that phones open the keyboard
  try { await WorldMap.load(r.map) } catch { if (game === g) say('The map did not load. You can still play with the list.') }
  if (game !== g) return;
  g.start = saved?.start || Date.now();
  saved?.found.forEach(id => mark(id, true));
  if ($('say').textContent.startsWith('Loading')) say('Go! No need to press enter.');
  tick();
}
function drawList() {
  const groups = game.sub === 'world' ? Object.keys(CONT).map(c => [CONT[c], game.items.filter(x => x.c === c)]) : [['', game.items]];
  $('list').innerHTML = groups.map(([n, l]) => (n ? `<h3>${n}<span data-g="${l[0].c}"></span></h3>` : '') +
    `<ul>${l.slice().sort((a, b) => norm(a.name) < norm(b.name) ? -1 : 1).map(x => `<li id="i${x.id}"></li>`).join('')}</ul>`).join('');
  counts();
}
function counts() {
  $('bar').firstChild.style.width = game.found.size / game.items.length * 100 + '%';
  $('count').textContent = `${game.found.size}/${game.items.length}`;
  $('list').querySelectorAll('[data-g]').forEach(e => { const l = game.items.filter(x => x.c === e.dataset.g); e.textContent = `${l.filter(x => game.found.has(x.id)).length}/${l.length}` });
}
function mark(id, quiet) {
  const x = game.items.find(x => x.id === id); if (!x || game.found.has(id)) return false;
  game.found.add(id);
  const li = $('i' + id); li.textContent = x.name; li.className = 'on';
  WorldMap.paint(id, 'k' + x.k); counts();
  if (!quiet) { WorldMap.label(id, x.name); li.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); say(`${x.name} ✓`) }
  if (game.found.size === game.items.length) finish(true);
  return true;
}
// one recognised name: mark it, or say why it does not count
function take(v, quiet, dup) {  // quiet: no remarks at all; dup: no remark about repeats
  if (!game?.start || game.over) return;
  if (v.id) { if (!mark(v.id) && !quiet && !dup) say(`You already have ${v.name}.`); return }
  if (quiet) return;
  say(v.off === 'list' ? `${v.name} is not one of the 195 countries in this game.`
    : game.mode === 'letter' ? `${v.name} doesn't start with ${game.sub}.`
    : game.mode === 'states' ? `${v.name} is not a US state.` : STATES.some(s => s.name === v.name) ? `${v.name} is a US state.` : `${v.name} is not in ${IN[game.sub]}.`);
}
let pause, lastLen = 0, bulk = false;
$('field').addEventListener('input', () => {
  const f = $('field'), t = f.value, n = norm(t);
  clearTimeout(pause);
  // a phone keyboard's dictation drops in whole words: leave the text alone until it settles
  if (!t) bulk = false; else if (t.length - lastLen > 2) bulk = true;
  lastLen = t.length;
  if (!n || !game?.start || game.over) return;
  const clear = (v = '') => { f.value = v; lastLen = v.length; bulk = false };
  const v = game.match.exact(t);
  if (v && !game.match.open(n)) { take(v, false, bulk); if (!bulk) return clear() }
  else if (!v && n.includes(' ')) { const { hits, rest } = game.match.scan(t, { final: false }); hits.forEach(h => take(h, true)); if (hits.length && !bulk) return clear(rest) }
  pause = setTimeout(() => {
    if (!game || game.over) return;
    const w = game.match.exact(t);
    if (w) { take(w, false, bulk); return clear() }
    if (bulk) { const { hits, rest } = game.match.scan(t); hits.forEach(h => take(h, true)); if (hits.length) clear(rest) }
  }, bulk ? 1500 : 800);
});
$('answer').onsubmit = e => {
  e.preventDefault(); clearTimeout(pause);
  const f = $('field'), t = f.value, m = game?.match;
  if (!norm(t) || !game.start || game.over) return;
  const v = m.exact(t) || m.fuzzy(t), { hits } = v ? { hits: [v] } : m.scan(t);
  if (hits.length) { hits.forEach(h => take(h, hits.length > 1, bulk)); f.value = ''; lastLen = 0; bulk = false; return }
  say(`No match for “${t.trim()}”.`); f.select();
  $('answer').classList.remove('no'); void $('answer').offsetWidth; $('answer').classList.add('no');
};

Voice.listen((text, final) => {
  if (!game?.start || game.over) return;
  const { hits } = game.match.scan(text, { final, voice: true }), before = game.found.size;
  hits.forEach(h => take(h, true));
  if (game && !game.over && game.found.size === before) {
    if (final && hits.length) take(hits.at(-1)); else say(`Heard: ${text.trim()}`);
  }
}, (on, why) => {
  $('mic').setAttribute('aria-pressed', on);
  if (view !== 'game' || game?.over) return;
  if (on) say('Listening. Say the names one after another.');
  else if (why === 'none' || why === 'unavailable') { say('Voice is not available in this app. Tap the microphone key on your keyboard instead, then say the names.'); $('field').focus() }
  else if (why === 'not_granted') say('The microphone is blocked for this page. You can keep typing.');
  else if (why && why !== 'stopped') say('The microphone stopped. Tap it to go on.');
});
$('mic').onclick = () => { if (Voice.on) Voice.stop(); else Voice.start() };

let sure;
$('quit').onclick = () => {
  if (!game || game.over || !game.start) return home();
  if ($('quit').textContent === 'Sure?') return finish(false, 'You stopped');
  $('quit').textContent = 'Sure?'; clearTimeout(sure); sure = setTimeout(() => { if (!game?.over) $('quit').textContent = 'Give up' }, 2500);
};
function tick() {
  if (!game || game.over) return;
  const left = game.time - (game.start ? Date.now() - game.start : 0);
  $('clock').textContent = fmt(Math.max(0, Math.ceil(left / 1000) * 1000)); $('clock').className = left < MIN ? 'low' : '';
  if (left <= 0) finish(false, 'Time is up');
}
setInterval(() => { tick(); quizTick() }, 200);

function finish(won, why) {
  const g = game, ms = Date.now() - g.start; g.over = true; clearTimeout(sure); clearTimeout(pause);
  Voice.stop(); $('field').blur(); $('answer').hidden = $('say').hidden = true; $('quit').textContent = 'Home';
  const miss = g.items.filter(x => !g.found.has(x.id));
  miss.forEach(x => { const li = $('i' + x.id); li.textContent = x.name; li.className = 'miss'; WorldMap.paint(x.id, 'miss') });
  const r = $('result'); r.hidden = false;
  const again = `<button id="again">Play again</button>`, other = g.mode === 'states' ? '' : `<button class="ghost" id="other">${g.mode === 'letter' ? 'Another letter' : 'Another map'}</button>`;
  r.innerHTML = won
    ? `<h3>Complete! All ${g.items.length} in ${fine(ms)}</h3>${nameForm}<div class="row">${again}${other}</div>`
    : `<h3>${why}: ${g.found.size} of ${g.items.length}</h3><p>The ones you missed are in red. Complete the list to get on the top list.</p><div class="row">${again}${other}</div>`;
  $('again').onclick = () => startGame(g.mode, g.sub);
  if ($('other')) $('other').onclick = () => setup(g.mode);
  if (won) bindName(g.board, { ms });
}
const nameForm = `<form class="row" id="nameForm"><input id="player" maxlength="24" required aria-label="Your name" placeholder="Your name" autocomplete="nickname"><button>Save to top list</button></form>`;
function bindName(board, entry) {
  const p = $('player'); try { p.value = localStorage.getItem('geogame.name') || '' } catch {}
  $('nameForm').onsubmit = async e => {
    e.preventDefault(); const name = p.value.trim(); if (!name) return;
    try { localStorage.setItem('geogame.name', name) } catch {}
    const form = e.target; form.querySelector('button').disabled = true;
    const { rank, best, stored } = await Scores.add(board, { name, ...entry });
    const out = document.createElement('div'); out.className = 'row'; out.style.alignItems = 'center';
    out.innerHTML = `<p>${!best ? 'Your earlier result was better, so that one stays.' : rank ? `Saved. You are number ${rank}.` : 'Not fast enough for the top 20 this time.'}${stored ? '' : ' This browser blocks storage, so it is gone when you close the page.'}</p><button class="ghost">See top list</button>`;
    out.querySelector('button').onclick = () => openTop(board);
    form.replaceWith(out);
  };
}

/* ---------- guess the shape ---------- */
let quiz = null, shapes = null;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
async function startQuiz(saved) {
  game = null; $('qResult').hidden = true; document.querySelector('.ask').hidden = false; $('track').hidden = false;
  const q = quiz = saved || { i: 0, ok: [], ms: 0 };
  $('choices').innerHTML = ''; $('next').hidden = true; $('qSay').textContent = 'Loading the shapes…'; $('shape').firstChild.setAttribute('d', ''); $('qCount').textContent = ''; $('track').innerHTML = ''; q.asked = 0;
  show('quiz');
  try { shapes ||= await fetch('shapes.json').then(r => { if (!r.ok) throw Error(r.status); return r.json() }) } catch { if (quiz === q) $('qSay').textContent = 'The shapes did not load. Check your connection and try again.'; return }
  if (quiz !== q) return;
  if (!q.list) {
    const pool = COUNTRIES.filter(c => shapes['c' + c.id]);
    // wrong answers come from the same continent, so you cannot rule them out by region
    q.list = shuffle(pool.slice()).slice(0, 20).map(c => ({ id: c.id, opts: shuffle([c, ...shuffle(pool.filter(x => x.c === c.c && x !== c)).slice(0, 3)]).map(x => x.id) }));
  }
  ask();
}
function ask() {
  const q = quiz; if (q.i >= 20) return quizEnd();
  const it = q.list[q.i], c = byId.get(it.id);
  $('shape').firstChild.setAttribute('d', shapes['c' + c.id]); $('shape').firstChild.style.fill = `var(--k${c.k})`;
  $('choices').innerHTML = it.opts.map(id => `<button data-id="${id}">${esc(byId.get(id).name)}</button>`).join('');
  $('next').hidden = true; $('qSay').textContent = 'Which country is this?'; track(); q.asked = Date.now();
}
function track() {
  const q = quiz;
  $('track').innerHTML = [...Array(20).keys()].map(i => `<i class="${i < q.ok.length ? (q.ok[i] ? 'ok' : 'no') : i === q.i ? 'now' : ''}"></i>`).join('');
  $('qCount').textContent = `${q.ok.filter(Boolean).length}/${q.ok.length}`; 
}
$('choices').onclick = e => {
  const b = e.target.closest('button'), q = quiz; if (!b || !q?.asked) return;
  q.ms += Date.now() - q.asked; q.asked = 0;
  const it = q.list[q.i], ok = b.dataset.id === it.id; q.ok.push(ok); q.i++;
  for (const x of $('choices').children) { x.disabled = true; if (x.dataset.id === it.id) x.className = 'ok'; else if (x === b) x.className = 'no' }
  track(); $('qSay').textContent = ok ? 'Correct!' : `That is ${byId.get(it.id).name}.`;
  if (ok) setTimeout(() => { if (quiz === q && !q.asked) ask() }, 900);
  else { $('next').textContent = q.i < 20 ? 'Next shape' : 'See your score'; $('next').hidden = false; $('next').focus({ preventScroll: true }) }
};
$('next').onclick = () => ask();
document.addEventListener('keydown', e => { if (view === 'quiz' && quiz?.asked && /^[1-4]$/.test(e.key)) $('choices').children[e.key - 1]?.click() });
function quizTick() { if (view === 'quiz' && quiz) $('qClock').textContent = fmt(quiz.ms + (quiz.asked ? Date.now() - quiz.asked : 0)) }
function quizEnd() {
  const q = quiz, score = q.ok.filter(Boolean).length, r = $('qResult');
  document.querySelector('.ask').hidden = true; r.hidden = false;
  const wrong = q.list.filter((_, i) => !q.ok[i]).map(x => byId.get(x.id).name);
  r.innerHTML = `<h3>${score} of 20 in ${fine(q.ms)}</h3><p>${wrong.length ? `Missed: ${esc(wrong.join(', '))}.` : 'A perfect round.'} Most correct answers wins, and time breaks a tie.</p>${nameForm}<div class="row"><button id="again">Play again</button></div>`;
  $('again').onclick = () => startQuiz(); bindName('shapes', { score, ms: q.ms });
}

/* ---------- top lists ---------- */
$('boardPick').innerHTML = [...['world', ...Object.keys(CONT)].map(c => 'countries:' + c), 'states', 'shapes', ...LETTERS.filter(l => l[1]).map(l => 'letter:' + l[0])].map(b => `<option value="${b}">${boardName(b)}</option>`).join('');
async function openTop(board = $('boardPick').value) {
  Voice.stop(); game = null; quiz = null; $('boardPick').value = board; show('top');
  const rows = await Scores.list(board);
  $('rows').innerHTML = rows.map(r => `<li><span>${esc(r.name)}</span>${r.score == null ? '' : `<b>${+r.score}/20</b>`}<b>${fine(+r.ms)}</b></li>`).join('');
  $('topNote').textContent = rows.length ? 'Scores are kept on this device.' : board === 'shapes' ? 'Nobody here yet. Finish a round to be the first.' : 'Nobody here yet. Complete the list to be the first.';
}
$('openTop').onclick = () => openTop(); $('boardPick').onchange = () => openTop();

/* ---------- globe ---------- */
let world, rot = -15, tilt = -18, dragging = null, spinning = false, last = 0;
const cv = $('globe'), proj = d3.geoOrthographic().clipAngle(90).precision(.6);
const css = getComputedStyle(document.documentElement), COL = [0, 1, 2, 3, 4].map(i => css.getPropertyValue('--k' + i).trim());
function drawGlobe() {
  const s = cv.clientWidth, d = Math.min(2, devicePixelRatio || 1); if (!s || !world) return;
  if (cv.width !== Math.round(s * d)) cv.width = cv.height = Math.round(s * d);
  const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, s, s);
  proj.translate([s / 2, s / 2]).scale(s * .475).rotate([rot, tilt]);
  const p = d3.geoPath(proj, c), sea = getComputedStyle(cv).color;
  c.beginPath(); p({ type: 'Sphere' }); c.fillStyle = sea; c.fill();
  c.beginPath(); p(d3.geoGraticule10()); c.strokeStyle = '#ffffff1a'; c.lineWidth = 1; c.stroke();
  c.strokeStyle = sea; c.lineWidth = 1;
  for (const f of world) { c.beginPath(); p(f); c.fillStyle = COL[f.properties.k]; c.fill(); c.stroke() }
  // night side: one shadow, light from the upper left
  const g = c.createRadialGradient(s * .36, s * .32, s * .2, s * .45, s * .45, s * .56); g.addColorStop(0, '#00000000'); g.addColorStop(1, '#0000007a');
  c.beginPath(); p({ type: 'Sphere' }); c.fillStyle = g; c.fill();
}
function spin() {
  if (spinning) return; spinning = true;
  const step = t => {
    if (view !== 'home') { spinning = false; return }
    if (t - last > 32) { if (!dragging && !calm) rot += Math.min(100, t - last) * .005; last = t; drawGlobe() }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
cv.onpointerdown = e => { dragging = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId) };
cv.onpointermove = e => { if (dragging) { rot += (e.clientX - dragging[0]) * .3; tilt = Math.max(-60, Math.min(60, tilt - (e.clientY - dragging[1]) * .3)); dragging = [e.clientX, e.clientY] } };
cv.onpointerup = cv.onpointercancel = () => { dragging = null };
fetch('globe.json').then(r => r.json()).then(t => { world = topojson.feature(t, t.objects.countries).features }).catch(() => {});

/* keep the game above a phone's keyboard */
function fitHeight() { const h = self.visualViewport?.height; if (h) document.documentElement.style.setProperty('--h', h + 'px') }
self.visualViewport?.addEventListener('resize', () => { fitHeight(); if (view === 'game') scrollTo(0, 0) }); fitHeight();

/* a new version of the page picks up a running game */
const hot = self.claude?.hot;
hot?.snapshot?.(() => ({ g: game && !game.over && game.start ? { mode: game.mode, sub: game.sub, start: game.start, found: [...game.found] } : null,
  q: quiz?.list && quiz.i < 20 ? { i: quiz.i, ok: quiz.ok, ms: quiz.ms, list: quiz.list } : null }));
const boot = d => { if (d?.g) startGame(d.g.mode, d.g.sub, d.g); else if (d?.q) startQuiz(d.q); else show('home') };
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
