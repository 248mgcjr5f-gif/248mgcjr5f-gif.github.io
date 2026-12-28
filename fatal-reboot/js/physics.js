// Real physics for the fights: Jolt Physics (MIT, github.com/jrouwe/JoltPhysics), compiled to WebAssembly.
// It drives knocked-out fighters, flying debris, loose arena props and swinging hair and cloth. It only affects the picture:
// hits, damage and fighter positions stay with engine.js, so a fight plays out the same with or without it.
import * as T from './lib/three.js';
import { canWasm } from './fx.js';
const G = window.GFX, U = .0055, RAD = Math.PI / 180, rnd = (a, b) => a + Math.random() * (b - a); // U = metres per game unit
const PEL = 0, CH = 1, HD = 3, AU = 9, AF = 10, BU = 12, BF = 13, LU = 15, LS = 16, RU = 18, RS = 19;
const J = await (await import(canWasm ? './lib/jolt.js' : './lib/jolt-asm.js')).default();
// ---------- world ----------
const WALL = 0, BODY = 1, BIT = 2, LIMP = 3, PROP = 4, LINK = 5, LAYERS = 6;
const pairs = new J.ObjectLayerPairFilterTable(LAYERS); for (const [a, b] of [[WALL, BIT], [WALL, LIMP], [WALL, PROP], [BODY, BIT], [BODY, PROP], [LIMP, BIT], [LIMP, PROP], [BIT, PROP], [PROP, PROP]]) pairs.EnableCollision(a, b);
const still = new J.BroadPhaseLayer(0), moving = new J.BroadPhaseLayer(1), broad = new J.BroadPhaseLayerInterfaceTable(LAYERS, 2); for (let i = 0; i < LAYERS; i++) broad.MapObjectToBroadPhaseLayer(i, i === WALL ? still : moving);
const set = new J.JoltSettings(); set.mMaxBodies = 512; set.mMaxBodyPairs = 2048; set.mMaxContactConstraints = 2048; set.mMaxWorkerThreads = 0; set.mObjectLayerPairFilter = pairs; set.mBroadPhaseLayerInterface = broad; set.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(broad, 2, pairs, LAYERS);
const jolt = new J.JoltInterface(set); J.destroy(set); const sys = jolt.GetPhysicsSystem(), BI = sys.GetBodyInterface(), ON = J.EActivation_Activate, OFF = J.EActivation_DontActivate;
const v1 = new J.Vec3(), v2 = new J.Vec3(), p1 = new J.RVec3(), q1 = new J.Quat(0, 0, 0, 1), V = (o, x, y, z) => (o.Set(x, y, z), o);
sys.SetGravity(V(v1, 0, -16.2, 0)); // the same pull as the fight engine
const keep = s => (s.AddRef(), s), V3 = (x, y, z) => new J.Vec3(x, y, z);
const box = (x, y, z, r = .004) => { const h = V3(Math.max(x * U / 2, .004), Math.max(y * U / 2, .004), Math.max(z * U / 2, .004)), s = keep(new J.BoxShape(h, Math.min(r, h.GetX() * .4, h.GetY() * .4, h.GetZ() * .4))); J.destroy(h); return s; };
const cyl = (r, h) => keep(new J.CylinderShape(h * U / 2, r * U, Math.min(.005, r * U * .3, h * U * .2))), ball = r => keep(new J.SphereShape(r * U));
// settings instead of finished shapes, for at()
const boxS = (x, y, z, r = .004) => { const h = V3(x * U / 2, y * U / 2, z * U / 2), s = new J.BoxShapeSettings(h, r); J.destroy(h); return s; }, ballS = r => new J.SphereShapeSettings(r * U), capS = (h, r) => new J.CapsuleShapeSettings(h * U, r * U);
const at = (s, x, y, z) => { const p = V3(x * U, y * U, z * U), q = new J.Quat(0, 0, 0, 1), c = new J.RotatedTranslatedShapeSettings(p, q, s), o = keep(c.Create().Get()); J.destroy(p); J.destroy(q); J.destroy(c); return o; };
function body(shape, layer, kind, o = {}) {
  const s = new J.BodyCreationSettings(shape, V(p1, 0, -50, 0), (q1.Set(0, 0, 0, 1), q1), kind, layer); s.mFriction = o.f ?? .6; s.mRestitution = o.e ?? .25; s.mLinearDamping = o.ld ?? .05; s.mAngularDamping = o.ad ?? .1; if (o.fast) s.mMotionQuality = J.EMotionQuality_LinearCast; if (o.flat) s.mAllowedDOFs = J.EAllowedDOFs_Plane2D;
  if (o.kg) { s.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; s.mMassPropertiesOverride.mMass = o.kg; } const b = BI.CreateBody(s); J.destroy(s); return b;
}
const DYN = J.EMotionType_Dynamic, KIN = J.EMotionType_Kinematic, FIX = J.EMotionType_Static, P = J.EConstraintSpace_WorldSpace;
{ const W = STAGE, put = (w, h, d, x, y, z) => { const b = body(box(w, h, d, 0), WALL, FIX, { f: .7, e: .3 }); BI.SetPosition(b.GetID(), V(p1, x * U, y * U, z * U), OFF); BI.AddBody(b.GetID(), OFF); }; put(W + 800, 100, 800, W / 2, -50, 0); put(100, 3000, 800, -50, 1500, 0); put(100, 3000, 800, W + 50, 1500, 0); put(W + 800, 3000, 100, W / 2, 1500, -165); put(W + 800, 3000, 100, W / 2, 1500, 160); }
const _p = new T.Vector3(), _q = new T.Quaternion(), _s = new T.Vector3(), _m = new T.Matrix4();
const read = b => { const p = b.GetPosition(), q = b.GetRotation(); _p.set(p.GetX() / U, p.GetY() / U, p.GetZ() / U); _q.set(q.GetX(), q.GetY(), q.GetZ(), q.GetW()); };
const place = (b, x, y, z, q, on = ON) => BI.SetPositionAndRotation(b.GetID(), V(p1, x * U, y * U, z * U), (q1.Set(q.x, q.y, q.z, q.w), q1), on);
const speed = (b, x, y, z, ax = 0, ay = 0, az = 0) => BI.SetLinearAndAngularVelocity(b.GetID(), V(v1, x, y, z), V(v2, ax, ay, az)); // metres and radians per second

// ---------- debris: a pool per fighter, drawn as instances ----------
const K = G.kit, { M, rb, cy, geo, label } = K, page = (key, ink) => K.face(key, 96, 96, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = ink; for (let y = 16; y < 88; y += 12) g.fillRect(12, y, 40 + (y * 37 % 34), 4); }, 0, { side: T.DoubleSide, roughness: .8 });
// [geometry, material, collision shape, tints, how many, mass, air drag]
const KINDS = {
  dev: () => [rb(11, 11, 8, 2.5, 1.6), M('#ffffff', { roughness: .42, id: 'key' }), box(11, 11, 8), ['#f3f0e8', '#d9d4c8', '#ff7a2f', '#2b2f38', '#1fb8a0'], 44, .02],
  sys: () => [cy(3.4, 15, 3.4, 6), M('#ffffff', { metalness: 1, roughness: .25, id: 'bolt' }), cyl(3.4, 15), ['#c9d0d8', '#aab4c0', '#e0a83a', '#8f98a6'], 40, .04],
  pm: () => [geo('note3', () => { const q = new T.PlaneGeometry(22, 22, 4, 1), a = q.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, (a.getX(i) / 11) ** 2 * 2.6); q.computeVertexNormals(); return q; }), page('note3', '#00000055'), box(22, 22, 2, 0), ['#ffe14a', '#ff8fc0', '#7fe0ff', '#b7f06a'], 40, .01, 2.6],
  qa: () => [geo('beet', () => { const q = new T.SphereGeometry(7, 14, 8); q.scale(1.35, .7, 1); return q; }), M('#ffffff', { roughness: .16, clearcoat: 1, id: 'beet' }), box(18, 9, 13), ['#d6302a', '#8f1a1a', '#6fd01a', '#2c3a10'], 36, .02],
  sec: () => [rb(9, 15, 6, 1.5), M('#ffffff', { roughness: .3, metalness: .3, id: 'bit' }), box(9, 15, 6), ['#00c8a4', '#0c1a1c', '#8dffe9', '#22303a'], 40, .02],
  help: () => [rb(12, 24, 5, 2), M('#ffffff', { roughness: .3, id: 'usb' }), box(12, 24, 5), ['#2f7de1', '#f4f4f4', '#ffc21f', '#e0452a'], 36, .02],
  hr: () => [geo('slip3', () => { const q = new T.PlaneGeometry(26, 34, 1, 5), a = q.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getY(i) * .12) * 2.4); q.computeVertexNormals(); return q; }), page('slip3', '#c8145066'), box(26, 34, 2, 0), ['#ffffff', '#ffd3e4', '#fff3d8'], 36, .01, 3],
  sales: () => [rb(26, 15, 1.6, 1, .4), page('bcard', '#c9172f'), box(26, 15, 1.6), ['#ffffff', '#fff4e0', '#ffd23a'], 36, .02, 1.6],
  arch: () => [geo('chunk', () => new T.DodecahedronGeometry(8.5, 0)), M('#ffffff', { roughness: .92, flatShading: true, id: 'chunk' }), ball(7.6), ['#aeb4ba', '#8d949b', '#c8cdd2'], 40, .5],
  recep: () => [cy(9, 2.4, 9, 20), M('#ffffff', { roughness: .25, clearcoat: 1, id: 'token' }), cyl(9, 2.4), ['#19c3f2', '#ffb91f', '#f4f6f8'], 36, .05],
  syseng: () => [rb(20, 13, 5, 1.6, .8), M('#ffffff', { roughness: .4, metalness: .55, id: 'ssd' }), box(20, 13, 5), ['#a4e024', '#2a3036', '#8a949c'], 36, .12],
  ceo: () => [cy(8, 2.6, 8, 24), M('#ffffff', { metalness: 1, roughness: .18, id: 'coin' }), cyl(8, 2.6), ['#ffc83a', '#e0a83a', '#ffdf86'], 44, .03],
};
const pools = {}, bitsG = new T.Group(); G.root.add(bitsG);
function pool(id) {
  if (pools[id]) return pools[id]; const [g, m, s, tint, n, kg, drag] = KINDS[id](), I = new T.InstancedMesh(g, m, n); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; I.count = 0; bitsG.add(I); const list = [];
  for (let i = 0; i < n; i++) { I.setColorAt(i, _c.set(tint[i % tint.length])); list.push({ b: body(s, BIT, DYN, { kg, e: .42, f: .5, ld: drag || .05, ad: drag ? 1.5 : .3 }), t: 0 }); } I.count = n; return pools[id] = { I, list, next: 0 };
}
const _c = new T.Color();
function burst(id, x, y, dir, n, power = 1) { // debris flies off a hit
  const p = pool(id); for (let i = 0; i < n; i++) {
    const e = p.list[p.next]; p.next = (p.next + 1) % p.list.length; const a = rnd(-.5, 1.35), v = rnd(2.4, 6.2) * power; _q.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
    if (!BI.IsAdded(e.b.GetID())) BI.AddBody(e.b.GetID(), ON); place(e.b, x + rnd(-16, 16), Math.max(12, y + rnd(-20, 20)), rnd(-14, 34), _q); speed(e.b, Math.cos(a) * v * dir * (Math.random() < .2 ? -.6 : 1), Math.sin(a) * v + 1.4, rnd(-1.6, 1.9), rnd(-18, 18), rnd(-18, 18), rnd(-18, 18)); e.t = rnd(240, 330);
  }
}
function drawBits(dt) {
  for (const k in pools) { const { I, list } = pools[k]; list.forEach((e, i) => { if (e.t > 0) { e.t -= dt; if (e.t <= 0) BI.RemoveBody(e.b.GetID()); } if (e.t > 0) { read(e.b); _m.compose(_p, _q, _s.setScalar(Math.min(1, e.t / 24))); } else _m.makeScale(0, 0, 0); I.setMatrixAt(i, _m); }); I.instanceMatrix.needsUpdate = true; I.visible = true; }
}

// ---------- loose things standing in each arena ----------
// [mesh maker, collision shape, half height, mass]
const grp = f => () => { const g = new T.Group(); f(g); return g; }, A = K.add;
const LOOSE = {
  carton: [grp(g => { A(g, rb(72, 54, 60, 1.5, .8), M('#b98a56', { roughness: .85 })); A(g, rb(73, 1.4, 14, .5, .3), M('#d9bd8a', { roughness: .4 }), 0, 27); A(g, rb(14, 20, 61, .5, .3), M('#d9bd8a', { roughness: .4 }), 0, 17.6); K.card(g, 26, 18, label('FRAGILE\nPROD DB', '#f4efe4', '#b3241a', 208, 144, 34), 17, -10, 30.6); }), () => box(72, 54, 60), 27, 4],
  bin: [grp(g => { A(g, geo('bin3', () => K.lathe([[0, -24], [17, -24], [18, -22], [22, 24], [21, 25], [20, 23]])), M('#20242c', { roughness: .5, metalness: .4, side: T.DoubleSide })); for (let i = 0; i < 5; i++) A(g, geo('wad', () => new T.IcosahedronGeometry(9, 1)), M('#f1efe8', { roughness: .9, flatShading: true }), Math.cos(i * 2.4) * 9, 16 + i % 2 * 5, Math.sin(i * 2.4) * 9, [i, i * 2, 0]); }), () => cyl(21, 50), 25, 1.2],
  blade: [grp(g => { A(g, rb(120, 18, 66, 2), M('#2a3140', { metalness: .75, roughness: .35 })); A(g, rb(114, 13, 3, 1.5), M('#10141b', { metalness: .4 }), 0, 0, 33); for (let i = 0; i < 6; i++) A(g, rb(13, 9, 2, 1), M('#3b4557', { metalness: .6, roughness: .3 }), -44 + i * 15, 0, 34.6); for (let i = 0; i < 3; i++) A(g, rb(3, 3, 2, 1, .4), K.lit(['#2dff7a', '#2dff7a', '#ffb02e'][i]), 48 + i * 4 - 4, 0, 35); }), () => box(120, 18, 66), 9, 6],
  spool: [grp(g => { for (const s of [-1, 1]) A(g, cy(27, 4), M('#c79a62', { roughness: .7 }), 0, s * 19); A(g, cy(19, 34), M('#1f8fff', { roughness: .45 })); for (let i = -3; i < 4; i++) A(g, K.tor(19, 2.6), M('#1f8fff', { roughness: .4 }), 0, i * 5, 0, [Math.PI / 2, 0, 0]); }), () => cyl(27, 42), 21, 3],
  cone: [grp(g => { const o = M('#ff5a14', { roughness: .45 }), w = M('#f7f5ee', { roughness: .3 }); A(g, rb(46, 5, 46, 4), M('#1b1d22', { roughness: .8 }), 0, -30.5); A(g, cy(17, 22, 12.4), o, 0, -17); A(g, cy(12.6, 14, 9.4), w, 0, 1); A(g, cy(9.4, 13, 6.4), o, 0, 14.4); A(g, cy(6.4, 6, 5), w, 0, 24); A(g, cy(5, 6, 3.6), o, 0, 30); }), () => cyl(17, 66), 33, 1.6],
  tyre: [grp(g => { A(g, geo('tyre3', () => { const q = new T.TorusGeometry(25, 11, 18, 48); q.rotateX(Math.PI / 2); q.scale(1, 1.05, 1); return q; }), M('#15161a', { roughness: .85 })); A(g, cy(17, 12), M('#aeb6c0', { metalness: 1, roughness: .3 })); }), () => cyl(35, 22), 11, 7],
  can: [grp(g => { A(g, cy(9, 28), label('404\nCOLA', '#d4212c', '#ffffff', 256, 128, 44)); A(g, cy(9, 2, 7.6), M('#d3d8de', { metalness: 1, roughness: .25 }), 0, 15); A(g, cy(7.6, 2, 9), M('#d3d8de', { metalness: 1, roughness: .25 }), 0, -15); }), () => cyl(9, 32), 16, .3],
  bottle: [grp(g => { A(g, geo('btl', () => K.lathe([[0, -17], [8, -17], [9, -15], [9, 3], [7.6, 9], [3.6, 13], [3.6, 17], [0, 17]])), new T.MeshPhysicalMaterial({ color: '#bfe6f5', roughness: .05, transparent: true, opacity: .5, clearcoat: 1 })); A(g, cy(9.2, 9), M('#1c6fd0', { roughness: .5 }), 0, -5); A(g, cy(4, 4), M('#f4f6f8', { roughness: .4 }), 0, 18); }), () => cyl(9, 38), 19, .4],
  bag: [grp(g => { A(g, rb(74, 50, 24, 6, 4), M('#4a2818', { roughness: .45, clearcoat: .3 })); A(g, rb(76, 4, 25, 1, .5), M('#2c170d', { roughness: .5 }), 0, 6); A(g, K.tor(12, 2.4, Math.PI), M('#2c170d', { roughness: .5 }), 0, 25); for (const x of [-22, 22]) A(g, rb(7, 9, 2, 1, .5), M('#e0b04a', { metalness: 1, roughness: .25 }), x, 6, 13); }), () => box(74, 50, 24), 25, 3],
  roll: [grp(g => { A(g, geo('tp', () => { const s = new T.Shape(); s.absarc(0, 0, 14, 0, Math.PI * 2); const h = new T.Path(); h.absarc(0, 0, 5, 0, Math.PI * 2, true); s.holes.push(h); const q = new T.ExtrudeGeometry(s, { depth: 24, bevelEnabled: true, bevelSize: .8, bevelThickness: .8, curveSegments: 28 }); q.translate(0, 0, -12); q.rotateX(Math.PI / 2); return q; }), M('#f6f5f1', { roughness: .95 })); }), () => cyl(14.5, 25), 12.6, .25],
  bucket: [grp(g => { A(g, geo('bkt', () => K.lathe([[0, -24], [20, -24], [25, 22], [27, 23], [26, 25], [23, 22], [19, -21], [0, -21]])), M('#ffc61a', { roughness: .35, clearcoat: .6, side: T.DoubleSide })); A(g, cy(22, .8), M('#7fc4d8', { roughness: .05 }), 0, 8); A(g, K.tor(24, 1.4, Math.PI), M('#c9d0d8', { metalness: 1, roughness: .3 }), 0, 22, 0, [.5, 0, 0]); }), () => cyl(24, 50), 25, 3],
  pizza: [grp(g => { A(g, rb(70, 8, 70, 1.5, .8), M('#e8dcc6', { roughness: .85 })); K.card(g, 44, 44, label('PIZZA', '#e8dcc6', '#b3241a', 128, 128, 40), 0, 4.3, 0, [-Math.PI / 2, 0, 0]); }), () => box(70, 8, 70), 4, .5],
  jug: [grp(g => { A(g, geo('jug3', () => K.lathe([[0, -38], [22, -38], [24, -34], [24, 14], [22, 22], [10, 30], [8, 38], [0, 38]])), new T.MeshPhysicalMaterial({ color: '#5fb4ff', roughness: .06, transparent: true, opacity: .55, clearcoat: 1 })); A(g, cy(9, 8), M('#1c5fd0', { roughness: .4 }), 0, 40); }), () => cyl(24, 80), 40, 5],
};
const SETS = { // [thing, x, y of the underside, z, turn]
  board: [['bag', 330, 0, -92, .3], ['bottle', 700, 0, -92, 0], ['bottle', 724, 0, -90, 1], ['bin', 640, 0, -90, 0], ['bag', 1360, 0, -92, -.25], ['bottle', 1610, 0, -90, 0], ['bottle', 1632, 0, -94, 2], ['bin', 1740, 0, -90, 1]],
  toilet: [['roll', 372, 0, -90, 0], ['roll', 402, 0, -90, 0], ['roll', 432, 0, -90, 0], ['roll', 387, 26, -90, 0], ['roll', 417, 26, -90, 0], ['roll', 402, 52, -90, 0], ['bucket', 690, 0, -92, .4], ['roll', 1330, 0, -90, 0], ['bucket', 1420, 0, -92, 1], ['bin', 1700, 0, -90, 0]],
  office: [['carton', 330, 0, -92, .2], ['carton', 346, 54, -94, -.15], ['bin', 640, 0, -88, 0], ['carton', 1395, 0, -92, -.1], ['bin', 1660, 0, -90, 1], ['carton', 1740, 0, -94, .3]],
  dc: [['blade', 360, 0, -92, .1], ['blade', 366, 18, -92, -.06], ['blade', 356, 36, -92, .14], ['spool', 690, 0, -96, 0], ['spool', 1330, 0, -96, 1], ['blade', 1620, 0, -92, -.1], ['blade', 1612, 18, -92, .12]],
  park: [['cone', 300, 0, -92, .2], ['cone', 620, 0, -92, .5], ['tyre', 1330, 0, -98, 0], ['tyre', 1334, 23, -98, 0], ['tyre', 1328, 46, -98, 0], ['cone', 1500, 0, -92, .1], ['cone', 1720, 0, -92, .9]],
  lunch: [['can', 372, 0, -90, 1], ['can', 394, 0, -90, 2], ['can', 416, 0, -90, 2.6], ['can', 383, 32, -90, 1.4], ['can', 405, 32, -90, 1.9], ['can', 394, 64, -90, 1.5], ['jug', 690, 0, -92, 0], ['pizza', 1340, 0, -98, .1], ['pizza', 1342, 8, -98, -.1], ['pizza', 1338, 16, -98, .16], ['pizza', 1341, 24, -98, .02], ['jug', 1640, 0, -92, 0]],
};
const shapes = {}; let loose = [];
function furnish(id) { for (const l of loose) { G.root.remove(l.o); BI.RemoveBody(l.b.GetID()); BI.DestroyBody(l.b.GetID()); } loose = (SETS[id] || []).map(s => { const L = LOOSE[s[0]], b = body(shapes[s[0]] ||= L[1](), PROP, DYN, { kg: L[3], f: .7, e: .15, ad: .25 }), o = L[0](); G.root.add(o); BI.AddBody(b.GetID(), OFF); return { s, o, b, h: L[2] }; }); tidy(); }
function tidy() { for (const l of loose) { place(l.b, l.s[1], l.s[2] + l.h + .3, l.s[3], _q.setFromAxisAngle(_s.set(0, 1, 0), l.s[4])); speed(l.b, 0, 0, 0); } }
function shock(x, y, r, power) { // a blow pushes everything around it away
  for (const l of loose) { read(l.b); const dx = _p.x - x, dy = _p.y - y * .5, d = Math.hypot(dx, dy); if (d > r) continue; const k = (1 - d / r) * power; BI.ActivateBody(l.b.GetID()); BI.SetLinearAndAngularVelocity(l.b.GetID(), V(v1, (Math.sign(dx) || 1) * k * rnd(.7, 1.1), k * rnd(.7, 1.2), rnd(0, .5) * k), V(v2, rnd(-1, 1) * k * 1.6, rnd(-1, 1) * k, rnd(-1, 1) * k * 2)); }
  for (const k in pools) for (const e of pools[k].list) if (e.t > 0) { read(e.b); const dx = _p.x - x, d = Math.hypot(dx, _p.y - y * .4); if (d < r) { const f = (1 - d / r) * power; BI.ActivateBody(e.b.GetID()); BI.AddLinearVelocity(e.b.GetID(), V(v1, (Math.sign(dx) || 1) * f, f * 1.1, 0)); } }
}

// ---------- fighters: one moving capsule each, so they knock things over ----------
const caps = [0, 1].map(() => { const b = body(at(capS(80, 30), 0, 118, 0), BODY, KIN, { f: .4 }); BI.AddBody(b.GetID(), ON); return { b, x: 0, y: 0 }; });

// ---------- hair, skirt and cape: three hinged links that lag behind their owner ----------
class Tail {
  constructor(rig) {
    const r = rig.M.rest, hair = rig.M.P.tail === 'hair', len = [28, 28, 34]; this.hair = hair; this.J = [r[21], r[24], r[25]]; this.root = body(ball(3), LINK, KIN, { flat: 0 }); BI.AddBody(this.root.GetID(), ON); this.links = []; this.joints = [];
    let prev = this.root, o = this.J[0]; for (let i = 0; i < 3; i++) {
      const b = body(at(boxS(11, len[i], 11), 0, -len[i] / 2, 0), LINK, DYN, { kg: [.5, .35, .22][i], ad: hair ? 2.2 : 3.4, ld: hair ? .5 : 1.1, flat: 1 }), j = this.J[i]; place(b, j[0] - o[0], j[1] - o[1], 0, _q.identity()); BI.AddBody(b.GetID(), ON);
      const s = new J.HingeConstraintSettings(); s.mSpace = P; s.mPoint1 = s.mPoint2 = V(p1, (j[0] - o[0]) * U, (j[1] - o[1]) * U, 0); s.mHingeAxis1 = s.mHingeAxis2 = V(v1, 0, 0, 1); s.mNormalAxis1 = s.mNormalAxis2 = V(v2, 1, 0, 0); s.mLimitsMin = [-95, -45, -45][i] * RAD; s.mLimitsMax = (hair ? [14, 30, 30] : [3, 10, 14])[i] * RAD; s.mMaxFrictionTorque = hair ? .02 : .05;
      if (!i) { place(this.root, 0, 0, 0, _q.identity()); } const c = s.Create(prev, b); J.destroy(s); sys.AddConstraint(c); prev = b; this.links.push(b);
    }
  }
  // t = [x, y, angle of what it hangs from], face space (x already multiplied by the facing side)
  move(t, face, dt) {
    const x = t[0] * face, jump = this.face !== face || Math.abs(x - this.x) > 70 || Math.abs(t[1] - this.y) > 90; this.face = face; _q.setFromAxisAngle(_s.set(0, 0, 1), t[2] * RAD);
    if (jump) { place(this.root, x, t[1], 0, _q); const o = this.J[0]; this.links.forEach((b, i) => { _p.set(this.J[i][0] - o[0], this.J[i][1] - o[1], 0).applyQuaternion(_q); place(b, x + _p.x, t[1] + _p.y, 0, _q); speed(b, 0, 0, 0); }); }
    else BI.MoveKinematic(this.root.GetID(), V(p1, x * U, t[1] * U, 0), (q1.Set(_q.x, _q.y, _q.z, _q.w), q1), Math.max(dt, 1 / 180)); this.x = x; this.y = t[1];
  }
  angles() { return this.links.map(b => { const q = b.GetRotation(); return 2 * Math.atan2(q.GetZ(), q.GetW()) / RAD; }); }
}
const tails = new Map(), tail = rig => { if (!rig.M.hasTail) return null; if (!tails.has(rig)) tails.set(rig, new Tail(rig)); return tails.get(rig); };

// ---------- knocked-out fighters ----------
class Limp {
  constructor(rig, face, scale) { // starts from the pose the fighter is in right now
    this.rig = rig; this.face = face; this.scale = scale; this.parts = {}; this.joints = []; const R = rig.M, P_ = R.P, l = P_.leg || 1, a = P_.arm || 1, w = P_.limb || 1, tr = P_.torso, sh = (P_.sh || 34), S = scale; rig.g.updateMatrixWorld(true);
    const cap = (len, r) => at(capS(Math.max(2, len / 2 - r) * S, r * S), 0, -len / 2 * S, 0), seg = { [PEL]: [at(boxS(30 * S, 26 * S, 40 * S, .02), 0, -2 * S, 0), 12], [CH]: [at(boxS(34 * S, tr * .62 * S, sh * 1.5 * S, .03), 0, tr * .24 * S, 0), 24], [HD]: [at(ballS(27 * (P_.head || 1) * S), 4 * S * face, 8 * S, 0), 5], [AU]: [cap(50 * a, 9), 2.4], [BU]: [cap(50 * a, 9), 2.4], [AF]: [cap(66 * a, 8), 2], [BF]: [cap(66 * a, 8), 2], [LU]: [cap(70 * l, 12 * Math.sqrt(w)), 7.5], [RU]: [cap(70 * l, 12 * Math.sqrt(w)), 7.5], [LS]: [cap(80 * l, 9 * Math.sqrt(w)), 4.5], [RS]: [cap(80 * l, 9 * Math.sqrt(w)), 4.5] };
    const rootQ = rig.body.quaternion, W = this.W = {}; for (const i in seg) { const b = rig.bones[i], v = b.position.clone().applyQuaternion(rootQ).add(rig.body.position), q = rootQ.clone().multiply(b.quaternion); W[i] = [new T.Vector3(rig.g.position.x + v.x * S * face, Math.max(4, rig.g.position.y + v.y * S), rig.g.position.z + v.z * S), this.flip(q)]; const B = body(seg[i][0], LIMP, DYN, { kg: seg[i][1], f: .75, e: .12, ad: .55, ld: .05, fast: 1 }); place(B, W[i][0].x, W[i][0].y, W[i][0].z, W[i][1]); BI.AddBody(B.GetID(), ON); this.parts[i] = B; }
    const ax = (i, x, y, z) => { const v = new T.Vector3(x * face, y, z).normalize().applyQuaternion(W[i][1]); return V3(v.x, v.y, v.z); };
    const swing = (a, b, n, c, cone, plane, tw, grip) => { const s = new J.SwingTwistConstraintSettings(), t1 = ax(a, ...n), t2 = ax(b, ...c), q = ax(b, 0, 0, 1), k = new T.Vector3(t1.GetX(), t1.GetY(), t1.GetZ()), z = new T.Vector3(0, 0, 1).applyQuaternion(W[a][1]); z.addScaledVector(k, -z.dot(k)).normalize(); const z1 = V3(z.x, z.y, z.z); s.mSpace = P; s.mPosition1 = s.mPosition2 = V(p1, W[b][0].x * U, W[b][0].y * U, W[b][0].z * U); s.mTwistAxis1 = t1; s.mTwistAxis2 = t2; s.mPlaneAxis1 = z1; s.mPlaneAxis2 = q; s.mNormalHalfConeAngle = cone * RAD; s.mPlaneHalfConeAngle = plane * RAD; s.mTwistMinAngle = -tw * RAD; s.mTwistMaxAngle = tw * RAD; s.mMaxFrictionTorque = grip; this.link(s, a, b); [t1, t2, q, z1].forEach(o => J.destroy(o)); };
    const hinge = (a, b, lo, hi, grip) => { const s = new J.HingeConstraintSettings(), h1 = ax(a, 0, 0, 1), h2 = ax(b, 0, 0, 1), n1 = ax(a, 0, -1, 0), n2 = ax(b, 0, -1, 0); s.mSpace = P; s.mPoint1 = s.mPoint2 = V(p1, W[b][0].x * U, W[b][0].y * U, W[b][0].z * U); s.mHingeAxis1 = h1; s.mHingeAxis2 = h2; s.mNormalAxis1 = n1; s.mNormalAxis2 = n2; const [m, M_] = face > 0 ? [lo, hi] : [-hi, -lo]; s.mLimitsMin = m * RAD; s.mLimitsMax = M_ * RAD; s.mMaxFrictionTorque = grip; this.link(s, a, b); [h1, h2, n1, n2].forEach(o => J.destroy(o)); };
    swing(PEL, CH, [0, 1, 0], [0, 1, 0], 38, 26, 50, 9); swing(CH, HD, [.1, 1, 0], [0, 1, 0], 38, 32, 60, 3); for (const [u, f] of [[AU, AF], [BU, BF]]) { swing(CH, u, [.55, -.8, u === AU ? .25 : -.25], [0, -1, 0], 88, 72, 55, 2.2); hinge(u, f, 0, 148, 1.6); } for (const [u, f] of [[LU, LS], [RU, RS]]) { swing(PEL, u, [.45, -.9, u === LU ? .12 : -.12], [0, -1, 0], 72, 34, 32, 6); hinge(u, f, -140, 0, 4); }
  }
  flip(q) { return this.face > 0 ? q.clone() : new T.Quaternion(q.x, -q.y, -q.z, q.w); } // mirrored fighters
  link(s, a, b) { const c = s.Create(this.parts[a], this.parts[b]); J.destroy(s); sys.AddConstraint(c); this.joints.push(c); }
  hit(x, y, dir, vx, vy, k) { // everything flies, what is close to the blow flies faster and starts the spin
    for (const i in this.parts) { const w = this.W[i][0], n = Math.max(0, 1 - Math.hypot(w.x - x, w.y - y) / 130); speed(this.parts[i], vx + dir * n * 3.4 * k, vy + n * 1.6 * k, rnd(-.5, .5), rnd(-1.5, 1.5), rnd(-2, 2), -dir * rnd(1.5, 3.4) * k); }
  }
  show(o) {
    const m = {}, S = this.scale; read(this.parts[PEL]); const X = _p.x; for (const i in this.parts) { read(this.parts[i]); m[i] = [new T.Vector3((_p.x - X) * this.face / S, _p.y / S, _p.z / S), this.flip(_q)]; } this.rig.limp(m, X, this.face, S, o); return X;
  }
  free() { for (const c of this.joints) sys.RemoveConstraint(c); for (const i in this.parts) { const id = this.parts[i].GetID(); BI.RemoveBody(id); BI.DestroyBody(id); } }
}
sys.OptimizeBroadPhase();
let arena = null;
window.PHYS = {
  ok: true, tail, burst, shock, limp: (r, f, s) => new Limp(r, f, s), warm: ids => ids.forEach(pool),
  scene(id) { if (arena !== id) { arena = id; furnish(id); } else tidy(); this.sweep(); },
  tidy, sweep() { for (const k in pools) { for (const e of pools[k].list) e.t = Math.min(e.t, .01); } drawBits(1); },
  step(f, dt) { // f = the two fighters, dt = share of a 1/60 s frame
    const s = dt / 60; f.forEach((q, i) => { const c = caps[i], gone = !q.vis || q.limp, x = gone ? q.x : q.x, y = gone ? -900 : q.y; q1.Set(0, 0, 0, 1); V(p1, x * U, y * U, 0); if (Math.abs(x - c.x) > 80 || Math.abs(y - c.y) > 80) BI.SetPositionAndRotation(c.b.GetID(), p1, q1, ON); else BI.MoveKinematic(c.b.GetID(), p1, q1, s); c.x = x; c.y = y; });
    jolt.Step(s, 1); drawBits(dt); bitsG.visible = true; for (const l of loose) { read(l.b); l.o.position.copy(_p); l.o.quaternion.copy(_q); l.o.visible = true; }
  },
};
