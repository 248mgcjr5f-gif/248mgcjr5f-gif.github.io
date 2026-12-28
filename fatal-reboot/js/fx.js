// Particle effects, played by the Effekseer runtime (MIT, effekseer.github.io) inside the game's own WebGL picture.
// The effects themselves are Effekseer projects made for this game, see sculpt/fx/.
import * as T from './lib/three.js';
const G = window.GFX, gl = G.R.getContext(), bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.append(s); });
export const canWasm = (() => { try { return typeof WebAssembly === 'object' && !!new WebAssembly.Module(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0])); } catch { return false; } })();
let ctx = null, live = [], effects = {}, warp = true;
async function start() {
  const pack = await (await fetch('fx/effects.json')).json();
  if (canWasm) {
    await script('js/lib/effekseer.js'); const wasm = bytes((await (await fetch('fx/runtime.json')).json()).wasm), X = window.XMLHttpRequest;
    // the runtime insists on fetching its .wasm by XMLHttpRequest; hand it the bytes that are already here
    await new Promise((ok, no) => { window.XMLHttpRequest = class { open() { } send() { this.response = wasm; this.onload(); } }; try { window.effekseer.initRuntime('', ok, no); } finally { window.XMLHttpRequest = X; } });
  } else await script('js/lib/effekseer-asm.js');
  for (let i = 0; !(ctx = window.effekseer.createContext()); i++) { if (i > 200) throw new Error('Effekseer did not start'); await new Promise(r => setTimeout(r, 50)); }
  ctx.init(gl, { instanceMaxCount: 4000, squareMaxCount: 8000 }); ctx.setRestorationOfStatesFlag(true);
  await Promise.all(Object.entries(pack).map(([k, v]) => new Promise((ok, no) => { effects[k] = ctx.loadEffect(bytes(v), 1, ok, (m, u) => no(new Error(`${k}: ${m} ${u}`)), p => 'fx/' + p.replace(/^.*(?=Texture\/)/, '')); })));
  G.R.resetState(); FX.ok = true;
}
const C = new T.Color();
const FX = window.FX = {
  ok: false,
  // o: c colour, s scale, z depth, rot turn in radians, speed, follow() returning [x, y, z] or null to end
  play(k, x, y, o = {}) {
    if (!this.ok || !effects[k]) return null; const h = ctx.play(effects[k], x, y, o.z ?? 50); if (!h) return null;
    if (o.s) h.setScale(o.s, o.s, o.s); if (o.rot) h.setRotation(0, 0, o.rot); if (o.speed) h.setSpeed(o.speed);
    if (o.c) { C.set(o.c).convertLinearToSRGB(); const l = o.pale ?? .25; h.setAllColor(...[C.r, C.g, C.b].map(v => Math.round((v + (1 - v) * l) * 255)), Math.round((o.a ?? 1) * 255)); }
    if (o.follow) live.push({ h, f: o.follow }); return h;
  },
  step(n) { // n = frames of 1/60 s
    if (!this.ok) return; live = live.filter(e => { const p = e.f(); if (!p) { e.h.stopRoot(); return false; } e.h.setLocation(...p); return e.h.exists; }); if (n > 0) ctx.update(n);
  },
  clear() { if (this.ok) { ctx.stopAll(); live = []; ctx.update(1); } },
  draw(x, y, w, h, cam) { // on top of what three.js just drew
    if (!this.ok) return; ctx.setProjectionMatrix(cam.projectionMatrix.elements); ctx.setCameraMatrix(cam.matrixWorldInverse.elements);
    if (warp && !this.fast) ctx.captureBackground(x, y, w, h); ctx.draw(); G.R.resetState();
    gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h); gl.colorMask(false, false, false, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(true, true, true, true); G.R.resetState();
  },
};
FX.ready = start().catch(e => { console.warn('Particle effects are off:', e.message); });
