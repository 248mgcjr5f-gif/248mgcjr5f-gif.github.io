// The blank map: loads one map file, colours places, zooms and pans.
const WorldMap = (() => {
  const box = document.getElementById('map'), svg = document.getElementById('svg'), g = document.getElementById('land'), tag = document.getElementById('tag');
  const cache = {}, els = {}, NS = 'http://www.w3.org/2000/svg';
  let data, k = 1, x = 0, y = 0, timer;
  const apply = () => {
    const w = data.w, h = data.h;
    x = Math.min(w * .5, Math.max(w * .5 - w * k, x)); y = Math.min(h * .5, Math.max(h * .5 - h * k, y));
    if (k === 1) x = y = 0;
    g.setAttribute('transform', `translate(${x} ${y}) scale(${k})`);
    const s = svg.getScreenCTM()?.a || 1;
    g.querySelectorAll('circle').forEach(c => c.setAttribute('r', (k > 2 ? 5.5 : s < .6 ? 2.4 : 3.6) / k / s));
  };
  const point = (cx, cy) => { const m = svg.getScreenCTM().inverse(); return [cx * m.a + m.e, cy * m.d + m.f] };
  const zoom = (f, cx, cy) => {
    if (!data) return;
    const r = box.getBoundingClientRect(), p = point(cx ?? r.left + r.width / 2, cy ?? r.top + r.height / 2), n = Math.min(24, Math.max(1, k * f));
    x = p[0] - (p[0] - x) * n / k; y = p[1] - (p[1] - y) * n / k; k = n; hide(); apply();
  };
  const hide = () => { tag.hidden = true };
  const ptr = new Map();
  box.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; ptr.set(e.pointerId, [e.clientX, e.clientY]); e.preventDefault(); try { box.setPointerCapture(e.pointerId) } catch {} });
  box.addEventListener('pointermove', e => {
    const was = ptr.get(e.pointerId); if (!was || !data) return;
    const now = [e.clientX, e.clientY], other = [...ptr].find(([id]) => id !== e.pointerId)?.[1], s = svg.getScreenCTM().a;
    if (other) { const d = p => Math.hypot(p[0] - other[0], p[1] - other[1]); zoom(d(now) / Math.max(1, d(was)), (now[0] + other[0]) / 2, (now[1] + other[1]) / 2) }
    if (k > 1) { const q = other ? 2 : 1; x += (now[0] - was[0]) / s / q; y += (now[1] - was[1]) / s / q; hide(); apply() }
    ptr.set(e.pointerId, now);
  });
  for (const t of ['pointerup', 'pointercancel']) box.addEventListener(t, e => ptr.delete(e.pointerId));
  box.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .002), e.clientX, e.clientY) }, { passive: false });
  // mousedown keeps the keyboard open while zooming
  box.querySelector('.zoom').addEventListener('pointerdown', e => e.preventDefault());
  box.querySelector('.zoom').addEventListener('click', e => e.target.dataset.z && zoom(+e.target.dataset.z));
  const ro = new ResizeObserver(() => { if (data) { hide(); apply() } }); ro.observe(box);
  const add = (name, at) => { const e = document.createElementNS(NS, name); for (const a in at) e.setAttribute(a, at[a]); g.append(e); return e };
  return {
    async load(key) {
      g.replaceChildren(); data = null; hide();
      const d = cache[key] ||= await fetch(`map-${key}.json`).then(r => { if (!r.ok) throw Error(r.status); return r.json() });
      for (const id in els) delete els[id];
      svg.setAttribute('viewBox', `0 0 ${d.w} ${d.h}`);
      add('path', { class: 'dim', d: d.dim });
      for (const [id, p] of d.s) (els[id] ||= []).push(add('path', { d: p }));
      for (const id in d.pt) if (d.pt[id][2]) (els[id] ||= []).push(add('circle', { cx: d.pt[id][0], cy: d.pt[id][1] }));
      data = d; k = 1; x = y = 0; apply();
    },
    paint(id, cls) { els[id]?.forEach(e => e.setAttribute('class', cls)) },
    label(id, text) {
      const p = data?.pt[id]; if (!p) return;
      const m = svg.getScreenCTM(), r = box.getBoundingClientRect();
      const px = (p[0] * k + x) * m.a + m.e - r.left, py = (p[1] * k + y) * m.d + m.f - r.top;
      if (px < 0 || py < 0 || px > r.width || py > r.height) return;
      tag.textContent = text; tag.hidden = false;
      const half = tag.offsetWidth / 2 + 4;
      tag.style.left = Math.min(r.width - half, Math.max(half, px)) + 'px'; tag.style.top = Math.max(44, py) + 'px';
      clearTimeout(timer); timer = setTimeout(hide, 1600);
    }
  };
})();
