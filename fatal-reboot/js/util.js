// Shared maths and canvas drawing helpers.
const TAU = Math.PI * 2, RAD = Math.PI / 180, INK = '#10131b';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
// repeatable random numbers, so each arena's tune is always the same
function seeded(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const DISPLAY = '"Dela Gothic One", "Arial Black", sans-serif', BODY = '"Barlow Condensed", "Arial Narrow", sans-serif';

const shadeCache = new Map();
// shade('#rrggbb', -0.3) mixes towards ink, +0.3 towards warm white
function shade(hex, k) {
  const key = hex + k;
  let v = shadeCache.get(key);
  if (v) return v;
  const n = parseInt(hex.slice(1), 16), t = k < 0 ? [27, 20, 40] : [255, 248, 230], a = Math.abs(k);
  v = '#' + [n >> 16, n >> 8 & 255, n & 255].map((c, i) => Math.round(lerp(c, t[i], a)).toString(16).padStart(2, '0')).join('');
  shadeCache.set(key, v);
  return v;
}
// Outlined shape: path drawn by fn, dark outline outside, flat fill inside
function shape(g, fn, fill, ow = 5) {
  g.beginPath(); fn(g);
  if (ow) { g.lineWidth = ow * .55; g.lineJoin = 'round'; g.strokeStyle = '#0a0d14cc'; g.stroke(); }
  g.fillStyle = fill; g.fill();
}
const fillp = (g, fn, fill) => shape(g, fn, fill, 0);
function line(g, pts, col, w = 3, cap = 'round') {
  g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.lineWidth = w; g.lineCap = cap; g.lineJoin = 'round'; g.strokeStyle = col; g.stroke();
}
const poly = (...p) => g => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
const rr = (x, y, w, h, r = 6) => g => g.roundRect(x, y, w, h, r);
const circ = (x, y, r) => g => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };
const oval = (x, y, a, b, rot = 0) => g => g.ellipse(x, y, a, b, rot, 0, TAU);
function box(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function grad(g, x0, y0, x1, y1, ...c) {
  const q = g.createLinearGradient(x0, y0, x1, y1);
  c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q;
}
function glow(g, x, y, r, c) {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + '00');
  g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
}
// Tapered capsule from (x1,y1) to (x2,y2)
function cap(g, x1, y1, x2, y2, r1, r2) {
  const a = Math.atan2(y2 - y1, x2 - x1), q = Math.PI / 2;
  g.moveTo(x1 + Math.cos(a + q) * r1, y1 + Math.sin(a + q) * r1);
  g.arc(x1, y1, r1, a + q, a - q + TAU); g.arc(x2, y2, r2, a - q, a + q); g.closePath();
}
function txt(g, s, x, y, size, col, o = {}) {
  g.font = `${o.w || 400} ${size}px ${o.f || DISPLAY}`;
  g.textAlign = o.a || 'center'; g.textBaseline = o.b || 'middle';
  if (o.o) { g.lineWidth = o.o * .6; g.lineJoin = 'round'; g.strokeStyle = o.oc || '#0a0d14d9'; g.strokeText(s, x, y, o.max); }
  g.fillStyle = col; g.fillText(s, x, y, o.max);
}
function star(g, x, y, r, r2, n, rot = 0) {
  for (let i = 0; i < n * 2; i++) {
    const a = rot + i * Math.PI / n, q = i % 2 ? r2 : r;
    g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
}
