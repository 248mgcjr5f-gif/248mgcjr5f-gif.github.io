// Keyboard (two players, remappable), gamepads and touch all end up in the same button map.
const DEFAULT_KEYS = [
  { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', L: 'KeyF', H: 'KeyG', S: 'KeyH', U: 'KeyT' },
  { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', L: 'KeyJ', H: 'KeyK', S: 'KeyL', U: 'KeyI' },
];
const ACTIONS = { u: 'Jump', d: 'Crouch', l: 'Left', r: 'Right', L: 'Light attack', H: 'Heavy attack', S: 'Special', U: 'Ultimate' };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('itf-' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('itf-' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } } };
const Keys = store.get('keys', null) || structuredClone(DEFAULT_KEYS);
const down = new Set(), touch = BLANK(), labels = {};
const ARROWS = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Space', Enter: 'Enter' };
if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then(m => { m.forEach((v, k) => labels[k] = v.toUpperCase()); dispatchEvent(new Event('labels')); }).catch(() => {});
const keyName = c => ARROWS[c] || labels[c] || c.replace(/^(Key|Digit)/, '').replace('Numpad', 'Num ');
function pads() { try { return [...navigator.getGamepads()].filter(p => p && p.connected); } catch (e) { return []; } }
function padState(p) { const b = BLANK(), q = i => p.buttons[i] && p.buttons[i].pressed ? 1 : 0, [x = 0, y = 0] = p.axes; b.l = +(q(14) || x < -.45); b.r = +(q(15) || x > .45); b.u = +(q(12) || y < -.55); b.d = +(q(13) || y > .5); b.L = q(2); b.H = q(3); b.S = q(1) || q(0); b.U = q(5) || q(7); return b; }
// solo: one human, so both key sets, every pad and touch drive player 1
function readInput(side, solo) {
  const b = BLANK(), sets = solo ? Keys : [Keys[side]]; for (const s of sets) for (const k in s) if (down.has(s[k])) b[k] = 1;
  const ps = pads(); (solo ? ps : [ps[side]]).forEach(p => { if (p) { const s = padState(p); for (const k in s) if (s[k]) b[k] = 1; } });
  if (side === 0) for (const k in touch) if (touch[k]) b[k] = 1; return b;
}
