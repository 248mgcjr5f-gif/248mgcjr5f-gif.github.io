// The arcade cabinet: real 3D around the page's own screen, lit by an HDR photo of a room.
// Every part is placed from the position of the page elements, so it fits any window. It only draws when something changes.
import * as T from './three.js';
const $ = s => document.querySelector(s), here = f => new URL(f, import.meta.url).href;
const canvas = $('#stage'), glass = $('.glass');

async function start() {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  T.RectAreaLightUniformsLib.init();
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(), load = new T.TextureLoader(), aniso = gl.capabilities.getMaxAnisotropy();
  const tex = async (f, colour) => { const t = await load.loadAsync(here(f)); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; if (colour) t.colorSpace = T.SRGBColorSpace; return t; };
  const [hdr, vinylN, vinylR, wood, woodN, woodR] = await Promise.all([new T.RGBELoader().loadAsync(here('room.hdr')), tex('vinyl-normal.jpg'), tex('vinyl-rough.jpg'), tex('walnut.jpg', true), tex('walnut-normal.jpg'), tex('walnut-rough.jpg'), document.fonts.load('80px "Lilita One"'), document.fonts.load('500 40px Rubik')]);
  hdr.mapping = T.EquirectangularReflectionMapping;
  const env = new T.PMREMGenerator(gl).fromEquirectangular(hdr).texture; hdr.dispose();
  scene.environment = env; scene.environmentRotation.y = 2.5; scene.background = env; scene.backgroundRotation.y = -.5; scene.backgroundBlurriness = .32; scene.backgroundIntensity = .2;

  const std = o => new T.MeshStandardMaterial(o), phy = o => new T.MeshPhysicalMaterial(o), bump = s => new T.Vector2(s, s);
  const M = {
    wood: phy({ map: wood, normalMap: woodN, normalScale: bump(.9), roughnessMap: woodR, roughness: .95, color: 0x84522f, envMapIntensity: 1, clearcoat: .35, clearcoatRoughness: .38 }),
    vinyl: phy({ specularIntensity: .42, color: 0x0b0b0d, normalMap: vinylN, normalScale: bump(.8), roughnessMap: vinylR, roughness: 1, envMapIntensity: .32 }),
    bezel: phy({ specularIntensity: .5, color: 0x08090b, normalMap: vinylN, normalScale: bump(.25), roughness: .42, envMapIntensity: .3, side: T.DoubleSide }),
    mould: phy({ color: 0x6d0a10, roughness: .4, envMapIntensity: .7, clearcoat: .5, clearcoatRoughness: .2 }),
    chrome: std({ color: 0xe8ebf0, metalness: 1, roughness: .13, envMapIntensity: 1.25 }),
    alu: std({ color: 0x9a9da3, metalness: 1, roughness: .36 }),
    black: phy({ color: 0x08080a, roughness: .5, specularIntensity: .6 }),
    red: phy({ color: 0xb30d12, roughness: .22, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.1 }),
    start: phy({ color: 0x060d20, emissive: 0x1d5cff, emissiveIntensity: 0, roughness: .25, clearcoat: 1, clearcoatRoughness: .08 }),
    blue: phy({ color: 0x0b2a78, roughness: .25, clearcoat: 1, clearcoatRoughness: .08 }),
    cream: phy({ color: 0xd9ceb4, roughness: .28, clearcoat: .8, clearcoatRoughness: .1 }),
  };
  const lamp = new T.SpotLight(0xffe2bd, 900, 0, .62, .8, 2); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.radius = 5; lamp.shadow.bias = -.0004; lamp.shadow.normalBias = .02; scene.add(lamp, lamp.target);
  const tube = new T.RectAreaLight(0xffffff, 0, 1, 1); scene.add(tube);

  let world, stick, signLamp, caps = [], W, H, D;
  const paper = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const asTex = (c, colour = true) => { const t = new T.CanvasTexture(c); t.anisotropy = aniso; if (colour) t.colorSpace = T.SRGBColorSpace; return t; };

  // the printed, back-lit sign
  function signArt(w, h) {
    const s = 1024 / h * .5, [c, x] = paper(Math.round(w * s), Math.round(h * s)), CW = c.width, CH = c.height;
    x.fillStyle = '#f3e3bf'; x.fillRect(0, 0, CW, CH);
    const bands = [['#16305f', .13], ['#c32a23', .13], ['#e9b13b', .07]]; let y = CH * .16;
    for (const [f, t] of bands) { x.fillStyle = f; x.fillRect(0, y, CW, CH * t); y += CH * (t + .035); }
    x.save(); x.translate(CW / 2, 0); x.scale(-1, 1); x.restore();
    let size = CH * .7; x.font = `${size}px "Lilita One"`; let tw = x.measureText('Portfolio Console').width; if (tw > CW * .84) { size *= CW * .84 / tw; x.font = `${size}px "Lilita One"`; tw = CW * .84; }
    x.fillStyle = '#f3e3bf'; const p = size * .34; x.beginPath(); x.moveTo(CW / 2 - tw / 2 - p * 1.5, 0); x.lineTo(CW / 2 + tw / 2 + p * .7, 0); x.lineTo(CW / 2 + tw / 2 + p * 1.5, CH); x.lineTo(CW / 2 - tw / 2 - p * .7, CH); x.fill();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; const ty = CH * .485;
    x.fillStyle = '#16305f'; x.strokeStyle = '#16305f'; x.lineWidth = size * .13; x.strokeText('Portfolio Console', CW / 2 + size * .035, ty + size * .045); x.fillText('Portfolio Console', CW / 2 + size * .035, ty + size * .045);
    x.fillStyle = '#c32a23'; x.fillText('Portfolio Console', CW / 2, ty);
    // the lamp behind it is brightest in the middle
    x.globalCompositeOperation = 'multiply'; const g = x.createLinearGradient(0, 0, 0, CH); g.addColorStop(0, '#8d8276'); g.addColorStop(.45, '#fff'); g.addColorStop(.6, '#fff'); g.addColorStop(1, '#7d7166'); x.fillStyle = g; x.fillRect(0, 0, CW, CH);
    const e = x.createLinearGradient(0, 0, CW, 0); e.addColorStop(0, '#6e655c'); e.addColorStop(.14, '#fff'); e.addColorStop(.86, '#fff'); e.addColorStop(1, '#6e655c'); x.fillStyle = e; x.fillRect(0, 0, CW, CH);
    return asTex(c);
  }

  function build() {
    if (world) { scene.remove(world); world.traverse(o => { o.geometry?.dispose(); if (o.userData.own) { o.material.map?.dispose(); o.material.emissiveMap?.dispose(); o.material.dispose(); } }); }
    world = new T.Group(); scene.add(world); caps = [];
    W = innerWidth; H = canvas.clientHeight; gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.setSize(W, H, false);
    D = Math.max(H, Math.min(W, H * 1.8) * .62) * .0155; // eye distance, one unit is 100 pixels at the screen
    cam.fov = T.MathUtils.radToDeg(2 * Math.atan(H / 200 / D)); cam.aspect = W / H; cam.near = .1; cam.far = 80; cam.position.set(0, 0, D); cam.updateProjectionMatrix();
    const P = (x, y, z) => new T.Vector3((x - W / 2) / 100 * (D - z) / D, (H / 2 - y) / 100 * (D - z) / D, z);
    const box = q => $(q).getBoundingClientRect(), cab = box('.cabinet'), sign = box('.sign'), scr = glass.getBoundingClientRect(), bez = box('.bezel'), deck = box('.deck');
    const add = (g, m, shadow = true) => { const o = new T.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; world.add(o); return o; };
    // surface through rows of points; u and v in units of `size`
    const loft = (rows, m, size, flip) => { const pos = [], uv = [], idx = []; let v = 0; rows.forEach((r, j) => { let u = 0; if (j) v += r[r.length >> 1].distanceTo(rows[j - 1][r.length >> 1]); r.forEach((p, i) => { if (i) u += p.distanceTo(r[i - 1]); pos.push(p.x, p.y, p.z); uv.push(u / size, -v / size); if (i && j) { const n = r.length, a = (j - 1) * n + i - 1, b = a + 1, c = j * n + i - 1, d = c + 1; flip ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); } }); });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return add(g, m); };
    const zs = D * .09, zb = D * .03, zd = D * .17, th = Math.max(9, Math.min(24, cab.width * .015));
    const xo = -P(cab.left, 0, zs).x, xi = -P(cab.left + th, 0, zs).x, top = H / 200 + .5;

    // sides: walnut boards with a plastic edge
    for (const s of [-1, 1]) {
      const b = new T.Shape(); b.moveTo(-zs, -top - 1); b.lineTo(1.5, -top - 1); b.lineTo(1.5, top); b.lineTo(-zs, top);
      const g = new T.ExtrudeGeometry(b, { depth: xo - xi, bevelEnabled: false }); g.rotateY(Math.PI / 2); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getY(i) / 4.6, (p.getZ(i) + p.getX(i)) / 4.6);
      const o = add(g, M.wood); o.position.x = s < 0 ? -xo : xi;
      const r = (xo - xi) / 2, e = add(new T.CylinderGeometry(r * 1.04, r * 1.04, top * 2 + 2, 20, 1), M.mould); e.scale.z = .55; e.position.set(s * (xo - r), 0, zs);
    }
    // moulded surround, curving back to the glass
    const rad = parseFloat(getComputedStyle(glass).borderTopLeftRadius) || 20;
    const ring = (l, t, r, b, q, z) => { const o = [], N = 14; [[r - q, t - q, 0], [l + q, t - q, 1], [l + q, b + q, 2], [r - q, b + q, 3]].forEach(([x, y, k]) => { for (let i = 0; i <= N; i++) { const a = (k + i / N) * Math.PI / 2; o.push(new T.Vector3(x + Math.cos(a) * q, y + Math.sin(a) * q, z)); } }); o.push(o[0].clone()); return o; };
    const A = [-xi, P(0, bez.top, zb).y, xi, P(0, bez.bottom, zb).y, .02], a0 = P(scr.left + 2, scr.top + 2, 0), a1 = P(scr.right - 2, scr.bottom - 2, 0), B = [a0.x, a0.y, a1.x, a1.y, rad / 100];
    loft([[0, 0], [.12, .02], [.2, .06], [.45, .34], [.7, .66], [.86, .84], [.94, .95], [1, 1]].map(([t, z]) => ring(...A.map((v, i) => v + (B[i] - v) * t), zb * (1 - z))), M.bezel, 1.6);
    add(new T.PlaneGeometry(a1.x - a0.x + .2, a0.y - a1.y + .2), M.black, false).position.set((a0.x + a1.x) / 2, (a0.y + a1.y) / 2, -.02);

    // sign: printed sheet behind acrylic, held by two metal strips
    const zm = zs * .96, signed = sign.height > 10, s0 = P(0, sign.top - 4, zm).y, s1 = P(0, sign.bottom, zm).y, art = signed && signArt(xi * 2, s0 - s1);
    if (signed) { const lit = phy({ color: 0x0a0a0a, emissive: 0xffffff, emissiveMap: art, emissiveIntensity: 1.2, roughness: .16, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: .8 }), sheet = add(new T.PlaneGeometry(xi * 2, s0 - s1), signLamp = lit); sheet.userData.own = true; sheet.position.set(0, (s0 + s1) / 2, zm); }
    const lip = Math.min(.075, (s0 - s1) * .07); for (const y of [s0 - lip * .4, s1 + lip * .4]) { const o = add(new T.CylinderGeometry(lip, lip, xi * 2, 6, 1), M.alu); o.rotation.z = Math.PI / 2; o.scale.set(1, 1, .7); o.position.set(0, y, zm + .02); }

    // speaker panel with drilled holes, tilted under the sign
    { const y0 = s1, y1 = A[1], h = Math.hypot(y0 - y1, zm - zb), w = xi * 2, k = 1400 / w, [c, x] = paper(1400, Math.max(32, Math.round(h * k))), [bc, bx] = paper(c.width, c.height);
      x.fillStyle = '#141518'; x.fillRect(0, 0, c.width, c.height); bx.fillStyle = '#fff'; bx.fillRect(0, 0, c.width, c.height); const st = Math.max(9, .075 * k), nx = Math.min(12, Math.floor(c.width * .15 / st)), side = nx < 12 ? .18 : .22;
      for (const cx of [side, 1 - side]) for (let j = -3; j <= 3; j++) for (let i = -nx; i <= nx; i++) { const X = c.width * cx + (i + (j & 1) / 2) * st, Y = c.height / 2 + j * st * .87; if (Math.hypot((i + (j & 1) / 2) / (nx + .4), j / 3.6) > 1 || Y < st || Y > c.height - st) continue; for (const [q, f] of [[x, '#010101'], [bx, '#000']]) { q.fillStyle = f; q.beginPath(); q.arc(X, Y, st * .3, 0, 7); q.fill(); } }
      const o = add(new T.PlaneGeometry(w, h), phy({ specularIntensity: .5, map: asTex(c), bumpMap: asTex(bc, false), bumpScale: 2, roughness: .55, envMapIntensity: .4 })); o.userData.own = true; o.position.set(0, (y0 + y1) / 2, (zm + zb) / 2); o.rotation.x = Math.atan2(zm - zb, y0 - y1); }

    // control panel: vinyl over a wooden box, with a rounded front edge
    const r0 = P(W / 2, deck.top, zb), f0 = P(W / 2, H - 16, zd), slope = f0.clone().sub(r0), len = slope.length(); slope.normalize(); const up = new T.Vector3(0, slope.z, -slope.y), rr = .16, prof = [r0];
    for (const t of [.15, .3, .45, .6, .75, .9]) prof.push(r0.clone().addScaledVector(slope, len * t)); const cen = f0.clone().addScaledVector(up, -rr), a = Math.atan2(up.y, up.z); for (let i = 0; i <= 8; i++) { const q = a - a * i / 8; prof.push(new T.Vector3(0, cen.y + Math.sin(q) * rr, cen.z + Math.cos(q) * rr)); } prof.push(new T.Vector3(0, cen.y - 2, cen.z + rr));
    const wide = xi + .001; loft(prof.map(p => Array.from({ length: 9 }, (_, i) => new T.Vector3(-wide + wide * i / 4, p.y, p.z))), M.vinyl, 1.7);
    for (const s of [-1, 1]) { const q = new T.Shape(); prof.forEach((p, i) => i ? q.lineTo(-p.z, p.y) : q.moveTo(-p.z, p.y)); q.lineTo(-r0.z, cen.y - 2); const g = new T.ExtrudeGeometry(q, { depth: .05, bevelEnabled: false }); g.rotateY(Math.PI / 2); add(g, M.vinyl).position.x = s < 0 ? -wide - .05 : wide; }
    const eye = new T.Vector3(0, 0, D), on = (x, y) => { const d = P(x, y, 0).sub(eye); return eye.clone().addScaledVector(d, r0.clone().sub(eye).dot(up) / d.dot(up)); };
    const stand = (o, p) => { o.position.copy(p); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), up); world.add(o); return o; };
    const part = (g, m, y, to) => { const o = new T.Mesh(g, m); o.position.y = y; o.castShadow = o.receiveShadow = true; to.add(o); return o; };
    const lathe = p => new T.LatheGeometry(p.map(([x, y]) => new T.Vector2(x, y)), 56), dome = p => lathe([...p].reverse());

    const js = box('.stick'), R = js.width * .245 / 100 * (D - (zb + zd) / 2) / D, foot = on(js.left + js.width / 2, js.bottom - js.height * .26);
    const base = stand(new T.Group(), foot); part(dome([[0, .03], [R * .4, .03], [R * 1.2, .024], [R * 1.36, .012], [R * 1.38, 0]]), M.black, 0, base);
    stick = new T.Group(); base.add(stick); const L = R * 3.05; part(new T.CylinderGeometry(R * .235, R * .235, L, 28), M.chrome, L / 2, stick); part(lathe([[R * .23, 0], [R * .5, 0], [R * .5, R * .1], [R * .34, R * .24], [R * .23, R * .3]]), M.black, .03, stick); part(new T.SphereGeometry(R, 56, 40), M.red, L + R * .7, stick);

    const plate = [], place = p => [(p.x + xi) / (2 * xi), p.clone().sub(r0).dot(slope) / len];
    for (const [q, m, cap = m] of [['#prev-game', M.cream], ['#next-game', M.red], ['#start-game', M.blue, M.start]]) { const b = $(q).getBoundingClientRect(), p = on(b.left + b.width / 2, b.top + b.height * .4), g = stand(new T.Group(), p), k = R * 1.12;
      part(dome([[k * .72, 0], [k * .72, k * .2], [k * .78, k * .27], [k * .88, k * .28], [k * 1.02, k * .2], [k * 1.1, 0]]), m, 0, g); caps.push(part(dome([[0, k * .36], [k * .3, k * .37], [k * .52, k * .43], [k * .62, k * .44], [k * .68, k * .38], [k * .69, 0]]), cap, 0, g)); caps.at(-1).userData.sink = k * .2; plate.push([$(q).textContent, ...place(p), k]); }
    for (const x of [-1, 1]) for (const t of [.17, .86]) { const g = stand(new T.Group(), r0.clone().addScaledVector(slope, len * t).setX(x * (xi - .22))), k = Math.min(.085, R * .3); part(new T.SphereGeometry(k, 28, 12, 0, 7, 0, 1.15), M.chrome, -k * .42, g); }

    // printing and soft contact shadows on the panel
    { const w = 1800, h = Math.round(w * len / (2 * xi)), [c, x] = paper(w, h), k = w / (2 * xi), blob = (u, v, r, a) => { const g = x.createRadialGradient(u * w, v * h, 0, u * w, v * h, r * k); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.55, `rgba(0,0,0,${a * .8})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); };
      const inset = [Math.min(.42, xi * .1) * k, .13, .92]; x.lineWidth = .035 * k; for (const [col, d] of [['#9c1610', 0], ['#cdb988', .07 * k]]) { x.strokeStyle = col; x.beginPath(); x.roundRect(inset[0] + d, h * inset[1] + d, w - 2 * (inset[0] + d), h * (inset[2] - inset[1]) - 2 * d, .16 * k); x.stroke(); }
      const [ju, jv] = place(foot); blob(ju, jv, R * 2.6, .8); x.textAlign = 'center'; x.fillStyle = '#e8dcbc'; for (const [t, u, v, r] of plate) { blob(u, v, r * 1.75, .8); if (deck.height < 100) continue; x.fillStyle = '#e8dcbc'; x.font = `500 ${Math.max(.17, r * .62) * k}px Rubik`; x.save(); x.translate(u * w, v * h + r * 1.98 * k); x.scale(1, 1.25); x.fillText(t, 0, 0); x.restore(); }
      const g = x.createLinearGradient(0, 0, 0, h * .3); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      const m = phy({ specularIntensity: .4, map: asTex(c), transparent: true, roughness: .7, envMapIntensity: .3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), o = add(new T.PlaneGeometry(2 * xi, len), m, false); o.userData.own = true; o.position.copy(r0).addScaledVector(slope, len / 2).addScaledVector(up, .004); o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), up); }

    tube.width = a1.x - a0.x; tube.height = a0.y - a1.y; tube.position.set((a0.x + a1.x) / 2, (a0.y + a1.y) / 2, .02); tube.lookAt(tube.position.x, tube.position.y, 9);
    lamp.position.set(-xi * .3, H / 200 + 5, zd * 2.1); lamp.target.position.set(0, f0.y, zd * .75); lamp.angle = Math.min(1.1, Math.atan(xi * 1.5 / (H / 100 + 5))); lamp.intensity = 3.6 * lamp.position.distanceTo(lamp.target.position) ** 2;
    gl.shadowMap.needsUpdate = true;
  }

  // what site.js asks for: screen light, stick position, pressed buttons
  const now = { x: 0, y: 0, lit: 1, press: [0, 0, 0], light: new T.Color(0x3a5cc8) }, goal = window.cabinet = { x: 0, y: 0, lit: 1, press: [0, 0, 0], light: '#3a5cc8', draw: () => { if (!busy) { busy = true; last = performance.now(); requestAnimationFrame(frame); } } };
  // switching on: the sign's fluorescent lamp stutters once, the screen lights the panel when the picture opens. Pairs of seconds and brightness.
  const at = (k, s) => { let i = k.findIndex(p => p[0] > s); if (i < 0) return k.at(-1)[1]; if (!i) return k[0][1]; const [a, u] = k[i - 1], [b, v] = k[i]; return u + (v - u) * (s - a) / (b - a); };
  const signOn = [[.1, 0], [.16, .7], [.24, .5], [.28, .08], [.44, .08], [.5, .85], [.9, 1]], tubeOn = [[.55, 0], [.62, .12], [.9, .35], [1.15, 1.9], [1.6, 1]];
  let busy = false, last = 0; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, want = new T.Color(), white = new T.Color(1, 1, 1);
  function frame(n) {
    const f = calm ? 1 : 1 - Math.exp(-Math.min(.05, (n - last) / 1000) * 18); last = n; let left = 0; const ease = (o, k, v, s = 1) => { o[k] += (v - o[k]) * f * s; if (Math.abs(v - o[k]) < .002) o[k] = v; left += Math.abs(v - o[k]); };
    ease(now, 'x', goal.x); ease(now, 'y', goal.y); ease(now, 'lit', goal.lit, calm ? 1 : .4); goal.press.forEach((v, i) => ease(now.press, i, v)); want.set(goal.light).lerp(white, .4); for (const c of 'rgb') ease(now.light, c, want[c], calm ? 1 : .3);
    stick.rotation.z = -now.x * .32; stick.rotation.x = now.y * .32; caps.forEach((c, i) => c.position.y = -now.press[i] * c.userData.sink); const up = goal.since === undefined ? 0 : (n - goal.since) / 1000; if (up < 1.7 && goal.since !== undefined) left += 1; if (signLamp) signLamp.emissiveIntensity = 1.2 * at(signOn, up); M.start.emissiveIntensity = now.lit * 1.5 * at(signOn, up); tube.color.copy(now.light); tube.intensity = at(tubeOn, up) * 3.2 * Math.min(1, .35 + innerWidth / 1600);
    gl.render(scene, cam); if (left > 0) requestAnimationFrame(frame); else busy = false;
  }
  let wait; const refit = () => { build(); goal.draw(); }; build(); dispatchEvent(new Event('cabinetready')); now.light.set(goal.light).lerp(white, .4); goal.draw();
  new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(refit, 60); }).observe(document.querySelector('.cabinet'));
  canvas.addEventListener('webglcontextlost', flat); requestAnimationFrame(() => { document.documentElement.classList.remove('flat'); document.documentElement.classList.add('real'); dispatchEvent(new Event('cabinetshown')); });
}
// no 3D on this device: the drawn cabinet from style.css
const flat = () => { document.documentElement.classList.remove('real'); document.documentElement.classList.add('flat'); dispatchEvent(new Event('cabinetshown')); };
start().catch(e => { console.warn(e); flat(); });
