// 3D side of the game: HDR environment light, triplanar fabric textures, character rigs, and rendering into the 2D stage.
import * as T from './lib/three.js';
const RAD = Math.PI / 180, V = (x, y, z) => new T.Vector3(x, y, z);
const PEL = 0, CH = 1, NK = 2, HD = 3, JAW = 4, BRN = 5, BRF = 6, LIDU = 7, LIDL = 8, AU = 9, AF = 10, AH = 11, BU = 12, BF = 13, BH = 14, LU = 15, LS = 16, LF = 17, RU = 18, RS = 19, RF = 20, TAIL = 21, AO = 22, BO = 23, T2 = 24, T3 = 25, STR = 26, NB = 27;
const R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.setClearColor(0, 0); R.info.autoReset = true;
const scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 4000), TILT = 8 * RAD;
const key = new T.DirectionalLight('#fff', 2), rim = new T.DirectionalLight('#fff', 1.5), fill = new T.DirectionalLight('#fff', .3);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0006; key.shadow.normalBias = 2.2; key.shadow.radius = 5; Object.assign(key.shadow.camera, { left: -700, right: 700, top: 560, bottom: -300, near: 10, far: 2600 });
scene.add(key, key.target, rim, rim.target, fill, fill.target);
const ground = new T.Mesh(new T.PlaneGeometry(4000, 1400), new T.ShadowMaterial({ opacity: .55 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const root = new T.Group(); scene.add(root);

// ---------- HDR probes: 8-bit PNG holding log2 radiance from 2^-8 to 2^8 ----------
const pmrem = new T.PMREMGenerator(R), envs = {};
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function loadEnv(name) {
  if (envs[name]) return envs[name]; const i = await img(`env/${name}.png`), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data, o = new Float32Array(d.length), W = c.width, H = c.height; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = (y * W + x) * 4, q = ((H - 1 - y) * W + x) * 4; for (let k = 0; k < 3; k++) o[q + k] = 2 ** (d[s + k] / 255 * 16 - 8); o[q + 3] = 1; }
  const t = new T.DataTexture(o, W, H, T.RGBAFormat, T.FloatType); t.mapping = T.EquirectangularReflectionMapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return envs[name] = pmrem.fromEquirectangular(t).texture;
}
function light(L) { // one arena's or menu's light rig
  scene.environment = envs[L.env]; scene.environmentIntensity = L.ei ?? 1; scene.environmentRotation.y = (L.rot || 0) * RAD; R.toneMappingExposure = L.exp ?? 1;
  key.color.set(L.key); key.intensity = L.ki; rim.color.set(L.rim); rim.intensity = L.ri; fill.color.set(L.fill || '#fff'); fill.intensity = L.fi ?? .3; light.dir = L.dir || [-.45, .9, .75]; light.rim = L.rdir || [.6, .5, -.9]; ground.material.opacity = L.shadow ?? .5;
}

// ---------- materials ----------
const texs = {}, texP = [], mgr = new T.LoadingManager(), loader = new T.TextureLoader(mgr); let busy = false; mgr.onStart = () => busy = true; mgr.onLoad = () => busy = false;
function tx(n) { if (texs[n]) return texs[n]; let done; texP.push(new Promise(ok => done = ok)); const t = loader.load(`tex/${n}.jpg`, done, undefined, done); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return texs[n] = t; }
// scale = texture repeats per unit; b = bump strength
const MAT = {
  skin: { r: .52, sss: 1, t: 'leather', s: .05, b: .07, dk: .12, spec: .45 }, eye: { r: .06, cc: 1 }, hair: { r: .55, sheen: .5, sc: '#fff', aniso: 1 }, strand: { r: .5, sheen: .6, two: 1 }, teeth: { r: .25 }, knit: { t: 'knit', s: .034, b: .9, r: 1, sheen: .7 }, jersey: { t: 'jersey', s: .04, b: .8, r: 1, sheen: .4 },
  denim: { t: 'denim', s: .03, b: .9, r: .95, sheen: .25 }, wool: { t: 'wool', s: .03, b: .8, r: .95, sheen: .5 }, twill: { t: 'twill', s: .035, b: .8, r: .95, sheen: .3 }, leather: { t: 'leather', s: .022, b: .7, r: .62, cc: .25 }, pique: { t: 'pique', s: .035, b: 1, r: 1, sheen: .4 },
  linen: { t: 'linen', s: .035, b: .7, r: .95, sheen: .3 }, curly: { t: 'curly', s: .03, b: 1.3, r: 1, sheen: .8 }, satin: { t: 'satin', s: .03, b: .5, r: .42, sheen: .5 }, fabric: { t: 'fabric', s: .04, b: .7, r: .95, sheen: .3 },
  pin: { t: 'wool', s: .03, b: .6, r: .9, sheen: .5, pat: 'float u=abs(vRN.x)>abs(vRN.z)?vRP.z:vRP.x;float q=abs(mod(u+103.5,7.)-3.5);bc=mix(bc,vec3(.36,.42,.62),.55*(1.-smoothstep(.28,.62,q))*step(abs(vRN.y),.8));' },
  plaid: { t: 'wool', s: .03, b: .7, r: 1, sheen: .5, pat: 'float u=abs(vRN.x)>abs(vRN.z)?vRP.z:vRP.x;vec2 q=abs(mod(vec2(u,vRP.y)+209.,19.)-9.5);vec2 k=1.-smoothstep(vec2(3.6),vec2(4.),q);bc*=mix(1.,.36,k.x)*mix(1.,.36,k.y);vec2 y2=1.-smoothstep(vec2(.35),vec2(.75),abs(mod(vec2(u,vRP.y)+217.,19.)-9.5));bc=mix(bc,vec3(.75,.5,.1),.7*max(y2.x,y2.y));' },
  rubber: { r: .8 }, plastic: { r: .34, cc: .35 }, gloss: { r: .16, cc: 1 }, metal: { r: .28, m: 1 }, gold: { r: .22, m: 1 }, glass: { r: .04, glass: 1 }, glow: { glow: 1, r: .5 }, paper: { r: .85 }, wood: { t: 'linen', s: .02, b: .4, r: .5, cc: .4 },
};
const mats = {};
// baked = the fighter's own 2048 texture set (albedo, surface detail, occlusion/roughness/cavity), made by sculpt/bake.py
// the iris is computed per pixel: fibres, limbal ring, pupil, a little refraction and fine veins in the white
const EYE = `vec3 en=normalize(vRN);vec3 ev=normalize(transpose(vM)*normalize(vViewPosition));en=normalize(en+(ev-en*dot(ev,en))*-.13*smoothstep(.55,.3,acos(clamp(en.x,-1.,1.))));float ea=acos(clamp(en.x,-1.,1.)),eq=atan(en.z,en.y);float fib=.5+.5*sin(eq*37.+sin(eq*11.)*2.+ea*9.);fib*=.6+.4*sin(eq*83.+ea*31.);float ir=smoothstep(.485,.465,ea),pu=smoothstep(.185,.2,ea);vec3 ic=uI*(.5+1.5*fib*smoothstep(.18,.34,ea))*mix(1.5,.55,smoothstep(.2,.47,ea))+uI.brg*.12*smoothstep(.27,.2,ea);ic*=1.-.85*smoothstep(.41,.475,ea);float vn=pow(max(0.,1.-abs(sin(eq*7.+sin(ea*17.+eq*3.)*1.3))),9.)*smoothstep(.55,1.2,ea);vec3 sc=mix(vec3(.80,.76,.72),vec3(.62,.2,.16),vn*.45+.18*smoothstep(.8,1.5,ea));bc=mix(sc,ic*pu,ir);AOv=mix(.45,1.,smoothstep(.75,-.1,en.y))*mix(.6,1.,smoothstep(1.35,.6,ea));`;
function material(name, skinned = true, baked = false) {
  const id = name + skinned + baked; if (mats[id]) return mats[id]; const c = MAT[name] || MAT.plastic, m = new T.MeshPhysicalMaterial({ roughness: c.r, metalness: c.m || 0, clearcoat: c.cc || 0, clearcoatRoughness: c.cc === 1 ? .05 : .35, sheen: c.sheen || 0, sheenRoughness: .55, sheenColor: new T.Color(.35, .35, .35), specularIntensity: c.spec ?? 1 });
  if (c.two) m.side = T.DoubleSide;
  if (c.glass) { m.transparent = true; m.opacity = .16; m.depthWrite = false; } m.uniforms_ = { uFlash: { value: 0 } };
  m.onBeforeCompile = s => {
    if (c.t) { s.uniforms.tN = { value: tx(c.t + '_n') }; s.uniforms.tD = { value: tx(c.t + '_d') }; }
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aC;${baked?'attribute vec2 aU;varying vec2 vU;':''}varying vec4 vC;varying vec3 vRP,vRN;varying mat3 vM;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvC=aC;${baked?'vU=aU;':''}vRP=position;vRN=normal;${skinned ? 'vM=normalMatrix*mat3(skinMatrix);' : 'vM=normalMatrix;'}`);
    const tri = `vec3 tw=pow(abs(normalize(vRN)),vec3(5.));tw/=tw.x+tw.y+tw.z;vec3 tp=vRP*${(c.s || .03).toFixed(4)};`;
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vC;${baked ? 'varying vec2 vU;uniform sampler2D bC,bN,bO;' : ''}${name === 'eye' ? 'uniform vec3 uI;' : ''}varying vec3 vRP,vRN;varying mat3 vM;${c.t ? 'uniform sampler2D tN,tD;' : ''}`);
    f = f.replace('#include <map_fragment>', `${c.t ? tri + 'vec3 td=texture2D(tD,tp.zy).rgb*tw.x+texture2D(tD,tp.xz).rgb*tw.y+texture2D(tD,tp.xy).rgb*tw.z;' : ''}
      ${baked ? 'vec3 orm=texture2D(bO,vU).rgb;float AOv=orm.r;vec3 bc=pow(texture2D(bC,vU).rgb,vec3(2.2));' : 'float AOv=vC.a;vec3 bc=pow(vC.rgb,vec3(2.2));'}${name === 'eye' ? EYE : ''}${c.sss ? 'bc*=vec3(1.1,.93,.82);' : ''}${c.pat || ''}${c.t ? `bc*=mix(1.,pow(td.r*2.,1.6),${((c.dk ?? .9) * (baked ? .75 : 1)).toFixed(2)});` : ''}diffuseColor.rgb*=bc;`);
    if (baked) f = f.replace('#include <normal_fragment_maps>', `vec3 bd=texture2D(bN,vU).xyz*2.-1.00392;bd.z*=vU.x>1.?-1.:1.;vec3 smoothN=normal;normal=normalize(vM*(normalize(vRN)+bd));\n#include <normal_fragment_maps>`);
    if (baked && !c.t) f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness*orm.g*2.,.05,1.);');
    if (c.t) f = f.replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(roughness*mix(1.,td.g*1.5,.5)${baked ? '*orm.g*2.' : ''},.05,1.);`).replace('#include <normal_fragment_maps>', `vec2 nx=texture2D(tN,tp.zy).xy*2.-1.,ny=texture2D(tN,tp.xz).xy*2.-1.,nz=texture2D(tN,tp.xy).xy*2.-1.;vec3 no=vec3(0.,nx.y,nx.x)*tw.x+vec3(ny.x,0.,ny.y)*tw.y+vec3(nz.x,nz.y,0.)*tw.z;normal=normalize(normal+vM*no*${(c.b || .5).toFixed(2)});`);
    if (c.aniso && !baked) f = f.replace('#include <normal_fragment_maps>', `float hu=mix(atan(vRP.z,vRP.x)*22.,vRP.z,smoothstep(.35,.8,abs(normalize(vRN).y)));float hw=sin(vRP.y*.16+hu*.21)*1.6;float hs=.5*sin(hu*3.1+hw)+.45*sin(hu*7.3+hw*2.1+1.)+.4*sin(hu*13.7+hw*3.);normal=normalize(normal+vM*normalize(vec3(-vRP.z,2.,vRP.x+4.))*hs*.2);diffuseColor.rgb*=1.+hs*.22;`);
    f = f.replace('#include <aomap_fragment>', c.sss ? 'vec3 aoC=pow(vec3(AOv),vec3(.7,1.15,1.3));reflectedLight.indirectDiffuse*=aoC;reflectedLight.indirectSpecular*=AOv;reflectedLight.directDiffuse*=mix(vec3(1.),aoC,.6);float fr=pow(1.-saturate(dot(normal,geometryViewDir)),2.5);reflectedLight.indirectDiffuse+=reflectedLight.indirectDiffuse*vec3(.55,.16,.08)*fr;' : 'reflectedLight.indirectDiffuse*=AOv;reflectedLight.indirectSpecular*=AOv;reflectedLight.directDiffuse*=mix(1.,AOv,.5);');
    if (c.sss) f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n{float nl=dot(${baked ? 'smoothN' : 'normal'},directionalLights[0].direction);float w=max(0.,(nl+.42)/1.42)-max(0.,nl);reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(.62,.17,.08)*w*RECIPROCAL_PI*AOv;}`);
    if (c.glow) f = f.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=bc*1.5;');
    s.uniforms.uF = m.uniforms_.uFlash; f = f.replace('#include <common>', '#include <common>\nuniform float uF;').replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,vec3(1.6),uF);\n#include <opaque_fragment>'); s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => id; return mats[id] = m;
}

// ---------- character loading ----------
const chars = {}, script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
async function load(id) {
  if (chars[id]) return chars[id]; return chars[id] = (async () => {
    const [, ...tq] = await Promise.all([script(`js/models/${id}.js`), ...['c', 'n', 'o'].map(k => loadTex(`tex/f/${id}_${k}.webp`))]); const M = window.MODELS[id], b = Uint8Array.from(atob(M.data), c => c.charCodeAt(0)); M.data = null; M.hasTail = ['pm', 'hr', 'sec', 'arch'].includes(id); M.tex = tq.map(t => { t.wrapS = T.RepeatWrapping; t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; return t; }); const buf = b.buffer; M.geo = M.parts.map(p => {
      const n = p.v, pad = x => x + (-x & 3); let o = p.o; const g = new T.BufferGeometry(), q = new Int16Array(buf, o, n * 3), pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = q[i] / 100; o += pad(n * 6); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(buf, o, n * 3), 3, true)); o += pad(n * 3); g.setAttribute('aC', new T.BufferAttribute(new Uint8Array(buf, o, n * 4), 4, true)); o += n * 4;
      const bi = new Uint8Array(buf, o, n * 2); o += pad(n * 2); const w = new Uint8Array(buf, o, n); o += pad(n); const si = new Uint8Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = bi[i * 2]; si[i * 4 + 1] = bi[i * 2 + 1]; sw[i * 4] = 1 - w[i] / 255; sw[i * 4 + 1] = w[i] / 255; } g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); const uq = new Uint16Array(buf, o, n * 2), uf = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) uf[i] = uq[i] / 32767; o += n * 4; g.setAttribute('aU', new T.BufferAttribute(uf, 2)); g.setIndex(new T.BufferAttribute(p.w === 4 ? new Uint32Array(buf, o, p.t) : new Uint16Array(buf, o, p.t), 1)); return [p.m, g];
    }); for (const [m] of M.geo) { const t = (MAT[m] || {}).t; if (t) { tx(t + '_n'); tx(t + '_d'); } } await Promise.all(texP); return M;
  })();
}
class Rig {
  constructor(id, M) {
    this.id = id; this.M = M; this.g = new T.Group(); this.body = new T.Group(); this.g.add(this.body); this.bones = []; for (let i = 0; i < NB; i++) { const b = new T.Bone(); b.position.set(...M.rest[i]); this.body.add(b); this.bones.push(b); } this.g.updateMatrixWorld(true);
    this.sk = new T.Skeleton(this.bones); this.mats = []; for (const [m, g] of M.geo) { const base = material(m, true, !['eye', 'glass', 'glow', 'strand'].includes(m)), mt = base.clone(); mt.customProgramCacheKey = base.customProgramCacheKey; mt.uniforms_ = { uFlash: { value: 0 } }; mt.onBeforeCompile = s => { base.onBeforeCompile(s); s.uniforms.uF = mt.uniforms_.uFlash; s.uniforms.bC = { value: M.tex[0] }; s.uniforms.bN = { value: M.tex[1] }; s.uniforms.bO = { value: M.tex[2] }; s.uniforms.uI = { value: new T.Color(M.P.iris || '#4a3320') }; }; const k = new T.SkinnedMesh(g, mt); k.bind(this.sk, new T.Matrix4()); k.frustumCulled = false; k.castShadow = m !== 'glass' && m !== 'strand'; k.receiveShadow = m !== 'eye' && m !== 'glass'; if (m === 'glass') k.renderOrder = 5; this.body.add(k); this.mats.push(mt); }
    this.hand = new T.Group(); this.body.add(this.hand); this.sway = 0; root.add(this.g);
  }
  // p = the engine's 14-number pose. o: x, y, face, scale, expr, open, flash, sway, t, blink
  pose(p, o) {
    const M = this.M, P = M.P, tr = P.torso, l = P.leg || 1, a = P.arm || 1, hs = P.head || 1, th = 70 * l, sh = 66 * l, ua = 50 * a, fa = 48 * a, B = this.bones, Z = V(0, 0, 1), Y = V(0, 1, 0), X = V(1, 0, 0), q = (z, y = 0, x = 0) => new T.Quaternion().setFromAxisAngle(Z, z * RAD).multiply(new T.Quaternion().setFromAxisAngle(Y, y * RAD)).multiply(new T.Quaternion().setFromAxisAngle(X, x * RAD)), sin = d => Math.sin(d * RAD), cos = d => Math.cos(d * RAD);
    const reach = sin(p[2]) - sin(p[4]) * (p[4] > 120 ? .6 : 1), yc = T.MathUtils.clamp(34 - 26 * reach, 4, 62), yp = 30, foot = 12.3 * Math.sqrt(P.limb || 1) * .95, low = Math.max(th * cos(p[6]) + sh * cos(p[7]), th * cos(p[8]) + sh * cos(p[9])) + foot, br = Math.sin((o.t || 0) * .07);
    this.g.position.set(o.x || 0, o.y || 0, o.z || 0); const s = o.scale || 1; this.g.scale.set(s * (o.face || 1), s, s); this.body.position.set(0, 150 - p[13], 0); this.body.rotation.z = -p[12] * RAD; const off = V(0, -150, 0);
    const set = (i, v, r) => { B[i].position.copy(v).add(off); B[i].quaternion.copy(r); }, hip = V(p[10], low + p[11], 0), qp = q(-p[0] * .3, -yp), qc = q(-p[0], -yc, 0); set(PEL, hip, qp);
    const c = hip.clone().add(V(0, tr * .42, 0).applyQuaternion(q(-p[0] * .6))); set(CH, c, qc); B[CH].scale.set(1 + br * .012, 1, 1 + br * .006); const nk = c.clone().add(V(1, tr * .58 - 4, 0).applyQuaternion(qc)); const hl = p[0] * .4 + p[1]; set(NK, nk, q(-hl * .7, -30)); const qh = q(-hl, -40 - (o.look || 0)), hd = nk.clone().add(V(3, 40, 0).applyQuaternion(q(-hl * .8, -30))); set(HD, hd, qh);
    this.face(hd, qh, o);
    const arm = (u, f, h, op, U, F, sgn) => { const S = M.rest[u], at = c.clone().add(V(S[0], S[1] - tr * .42, S[2]).applyQuaternion(qc)), fw = Math.max(0, sin(U)), qu = q(U, -6 * sgn, -sgn * (9 - 11 * fw)), qf = q(F, -10 * sgn, sgn * (9 * Math.max(0, sin((F - U) / 1.2)) - 3)), e = at.clone().add(V(0, -ua, 0).applyQuaternion(qu)), w = e.clone().add(V(0, -fa, 0).applyQuaternion(qf)); set(u, at, qu); set(f, e, qf); set(h, w, qf); set(op, w, qf); const z = o.open; B[h].scale.setScalar(z ? .001 : 1); B[op].scale.setScalar(z ? 1 : .001); return [w, qf]; };
    const [wn, qn] = arm(AU, AF, AH, AO, p[2], p[3], 1); arm(BU, BF, BH, BO, p[4], p[5], -1); this.hand.position.copy(wn).add(off); this.hand.quaternion.copy(qn);
    const hairT = M.P.tail === 'hair', leg = (u, k, f, A, S, sgn) => { const at = hip.clone().add(V(0, 0, M.rest[u][2]).applyQuaternion(qp)), y = -16 - sgn * 8, qt = q(A, y, -sgn * 3.5), qs = q(S, y, -sgn * 1.5), kn = at.clone().add(V(0, -th, 0).applyQuaternion(qt)), an = kn.clone().add(V(0, -sh, 0).applyQuaternion(qs)); set(u, at, qt); set(k, kn, qs); const hgt = T.MathUtils.clamp((an.y - foot - p[11]) / 40, 0, 1); set(f, an, q(p[12] && Math.abs(p[12]) > 5 ? S : S * hgt, y - sgn * 6)); };
    for (const i of [LU, RU]) B[i].scale.set(.93, 1, .95); if (!hairT) for (const i of [TAIL, T2, T3]) B[i].scale.set(1.16, 1, 1.12); leg(LU, LS, LF, p[6], p[7], 1); leg(RU, RS, RF, p[8], p[9], -1);
    this.sway += ((o.sway || 0) - this.sway) * .3; const hair = M.P.tail === 'hair', H = M.rest[HD], A = M.rest[TAIL];
    // ponytail, skirt or cape: three links that hang from here. Physics gives their angles in a fight, a simple sway does it elsewhere.
    const at = hair ? hd.clone().add(V(A[0] - H[0], A[1] - H[1], 0).applyQuaternion(qh)) : hip.clone().add(V(...A).applyQuaternion(qp)), yaw = hair ? -31 : -yp, base = hair ? -this.sway * 5 + p[0] * .15 + br * 2 : -this.sway * 4 - p[0] * .1;
    const w3 = this.body.localToWorld(at.clone().add(off)); this.tail = [w3.x, w3.y, hair ? -hl * .35 - p[12] : -p[0] * .3 - p[12]]; this.chain(at.add(off), yaw, o.chain ? o.chain.map(v => v + p[12]) : [base, base * 1.8, base * 2.4]);
    const S = M.rest[STR]; if (S) set(STR, c.clone().add(V(S[0], S[1] - tr * .42, 0).applyQuaternion(qc)), q(Math.max(0, -p[0]) - this.sway * 4 + br, -yc));
    for (const m of this.mats) m.uniforms_.uFlash.value = o.flash || 0; this.g.visible = true;
  }
  chain(at, yaw, a) { // at = first joint in body space, a = the angle of each link in degrees
    const M = this.M, B = this.bones, L = [TAIL, T2, T3], y = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw * RAD);
    L.forEach((b, i) => { if (i) at = at.clone().add(V(M.rest[b][0] - M.rest[L[i - 1]][0], M.rest[b][1] - M.rest[L[i - 1]][1], 0).applyQuaternion(B[L[i - 1]].quaternion)); B[b].position.copy(at); B[b].quaternion.setFromAxisAngle(V(0, 0, 1), a[i] * RAD).multiply(y); });
  }
  // jaw, eyelids and brows, placed relative to the head
  face(hd, qh, o, shift = -150) {
    const M = this.M, B = this.bones, hs = M.P.head || 1, off = V(0, shift, 0), q = (z, y = 0, x = 0) => new T.Quaternion().setFromAxisAngle(V(0, 0, 1), z * RAD).multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), y * RAD)).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), x * RAD)), set = (i, v, r) => { B[i].position.copy(v).add(off); B[i].quaternion.copy(r); };
    const face = (i, dz, extra = V(0, 0, 0)) => { const r = M.rest[i], h = M.rest[HD]; set(i, hd.clone().add(V(r[0] - h[0], r[1] - h[1], r[2] - h[2]).add(extra).applyQuaternion(qh)), qh.clone().multiply(q(...dz))); };
    const ex = o.expr || 'n', J = { n: -2.6, a: 15, h: 11, d: 8, w: 5 }[ex]; this.j = (this.j ?? J) + (J - (this.j ?? J)) * .4; face(JAW, [-this.j]);
    const L = M.P.lid || [27, -30], lid = { n: L, a: [L[0] * .74, L[1] * .8], h: [3, -3], d: [-4, 4], w: [L[0] * .5, L[1] * .3] }[ex], bl = o.blink ? 1 : 0; const lu = bl ? -4 : lid[0]; this.lu = (this.lu ?? lu) + (lu - (this.lu ?? lu)) * .5; face(LIDU, [this.lu]); face(LIDL, [bl ? 3 : lid[1]]);
    const bw = { n: [0, 0], a: [-2.2, -16], h: [2.5, 20], d: [2, 14], w: [2.4, 6] }[ex]; face(BRN, [0, 0, bw[1]], V(0, bw[0] * hs, 0)); face(BRF, [0, 0, -bw[1]], V(0, bw[0] * hs, 0));
  }
  // Ragdoll: put the bones where the physics bodies are. m = bone number -> [position, rotation] in this fighter's own space (facing right, scale 1)
  limp(m, x, face, scale, o) {
    const M = this.M, B = this.bones, r = M.rest, set = (i, v, q) => { B[i].position.copy(v); B[i].quaternion.copy(q); }, by = (i, p) => { const [v, q] = m[p]; set(i, V(r[i][0] - r[p][0], r[i][1] - r[p][1], r[i][2] - r[p][2]).applyQuaternion(q).add(v), q); };
    this.g.position.set(x, 0, 0); this.g.scale.set(scale * face, scale, scale); this.body.position.set(0, 0, 0); this.body.rotation.z = 0; for (const i in m) set(+i, ...m[i]); B[CH].scale.set(1, 1, 1);
    by(NK, CH); B[NK].quaternion.slerp(m[HD][1], .5); by(AH, AF); by(AO, AF); by(BH, BF); by(BO, BF); by(LF, LS); by(RF, RS); by(STR, CH); for (const i of [AH, BH]) B[i].scale.setScalar(.001); for (const i of [AO, BO]) B[i].scale.setScalar(1);
    this.face(m[HD][0], m[HD][1], o, 0); const p = M.P.tail === 'hair' ? HD : PEL; by(TAIL, p); by(T2, p); by(T3, p); this.hand.position.copy(B[AO].position); this.hand.quaternion.copy(B[AO].quaternion); for (const k of this.mats) k.uniforms_.uFlash.value = o.flash || 0; this.g.visible = true;
  }
}
const rigs = {};
function rig(id, slot = 0) { const k = id + slot; return rigs[k] || (chars[id] && window.MODELS?.[id]?.geo ? rigs[k] = new Rig(id, window.MODELS[id]) : null); }
// ---------- drawing ----------
// view: x0..x0+w in world units, floor sits `down` units above the bottom edge, h = height, res = pixels per unit
function aim({ x0, w, h, down }) {
  cam.left = -w / 2; cam.right = w / 2; cam.top = h - down; cam.bottom = -down; cam.updateProjectionMatrix(); const cx = x0 + w / 2; cam.position.set(cx, Math.sin(TILT) * 1500, Math.cos(TILT) * 1500); cam.lookAt(cx, 0, 0);
  for (const [l, d] of [[key, light.dir], [rim, light.rim], [fill, [.9, .2, .9]]]) { l.target.position.set(cx, 120, 0); l.position.set(cx + d[0] * 1000, 120 + d[1] * 1000, d[2] * 1000); } ground.position.x = cx; 
}
function render(x0, w, h, down, res, opt = {}) {
  const pw = Math.round(w * res), ph = Math.round(h * res); if (R.domElement.width < pw || R.domElement.height < ph || opt.exact) R.setSize(Math.max(pw, opt.exact ? pw : R.domElement.width), Math.max(ph, opt.exact ? ph : R.domElement.height), false);
  aim({ x0, w, h, down }); ground.visible = !opt.noGround;
  const H = R.domElement.height; R.setViewport(0, H - ph, pw, ph); R.setScissor(0, H - ph, pw, ph); R.setScissorTest(true); R.render(scene, cam); return [R.domElement, pw, ph];
}
const hideAll = () => root.children.forEach(c => c.visible = false);
// ---------- arena plates ----------
// The plates were rendered by a camera 2000 units from the fighters, 280 above the floor. Every row of floor and ceiling
// slides at the speed of its own depth, so the room keeps true perspective while the camera pans.
const bg = new T.Scene(), bgCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), VIEW = { x0: { value: 0 }, w: { value: 1280 }, h: { value: 720 }, down: { value: 88 } };
const DIM = { value: new T.Color(1, 1, 1) }, ADD = { value: new T.Color(0, 0, 0) }, texL = new T.TextureLoader(), plates = {};
const PV = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy*2.,0.,1.);}';
const plateMat = (own, frag) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, toneMapped: false, uniforms: { ...VIEW, dim: DIM, add: ADD, ...own }, vertexShader: PV, fragmentShader: `varying vec2 vU;uniform float x0,w,h,down;uniform vec3 dim,add;${frag}` });
const quad = new T.PlaneGeometry(1, 1), roomM = plateMat({ t: { value: null }, k: { value: .69 }, top: { value: 590 }, bias: { value: .35 } }, `uniform sampler2D t;uniform float k,top,bias;void main(){float x=x0+vU.x*w,y=632.+down-vU.y*h,cx=x0+w*.5;float s=max(k,max((y-352.)/280.,(352.-y)/(top-280.)));vec2 p=vec2(x-cx+(cx-1000.)*s+1140.,y+20.);vec3 c=texture2D(t,vec2(p.x/2280.,1.-p.y/760.),bias).rgb;gl_FragColor=vec4(c*dim+add,1.);}`);
const propM = plateMat({ t: { value: null }, k: { value: .826 }, bias: { value: .1 } }, `uniform sampler2D t;uniform float k,bias;void main(){float x=x0+vU.x*w,y=632.+down-vU.y*h,cx=x0+w*.5;vec2 p=vec2(x-cx+(cx-1000.)*k+1140.,y+20.);vec4 c=texture2D(t,vec2(p.x/2280.,1.-p.y/760.),bias);gl_FragColor=vec4((c.rgb*dim+add*c.a),c.a);}`); propM.premultipliedAlpha = true; propM.blending = T.CustomBlending; propM.blendSrc = T.OneFactor; propM.blendDst = T.OneMinusSrcAlphaFactor;
const mk = (m, o) => { const q = new T.Mesh(quad, m); q.frustumCulled = false; q.renderOrder = o; bg.add(q); return q; }, room = mk(roomM, 0), props_ = mk(propM, 5);
// spectators: short loops drawn once into a strip of frames
const FW = 240, FH = 390, FN = 10, fanQ = [0, 1].map(i => { const q = mk(plateMat({ t: { value: null }, k: { value: .75 }, X: { value: 1000 }, fr: { value: 0 }, flip: { value: 1 } }, `uniform sampler2D t;uniform float k,X,fr,flip;void main(){float x=x0+vU.x*w,y=632.+down-vU.y*h,cx=x0+w*.5;vec2 p=vec2(((x-cx)-(X-cx)*k)/k*flip/${FW}.+.5,(352.+280.*k-y)/k/${FH}.+.03);if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)discard;vec4 c=texture2D(t,vec2((p.x+fr)/${FN}.,p.y));gl_FragColor=vec4(c.rgb*dim*vec3(.62,.64,.7)+add*c.a,c.a);}`), 3); q.material.blending = T.CustomBlending; q.material.blendSrc = T.OneFactor; q.material.blendDst = T.OneMinusSrcAlphaFactor; q.visible = false; return q; });
// blinking rack lights
const ledG = new T.BufferGeometry(), ledM = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T.AdditiveBlending, toneMapped: false, uniforms: { ...VIEW, dim: DIM, t: { value: 0 }, px: { value: 1 } }, vertexShader: 'uniform float x0,w,h,down,t,px;attribute vec4 a;varying vec3 vC;void main(){float cx=x0+w*.5,k=2000./(2000.-a.z);float x=(a.x-cx)*k+cx,y=352.+(280.-a.y)*k;float on=step(.45,fract(sin(floor(t*.11+a.w*37.)*12.9898+a.w*78.233)*43758.5453));vC=(a.w<.55?vec3(.1,1.,.4):a.w<.85?vec3(.15,.55,1.):vec3(1.,.4,.08))*on;gl_Position=vec4((x-x0)/w*2.-1.,1.-(y-632.-down+h)/h*2.,0.,1.);gl_PointSize=9.*px;}', fragmentShader: 'varying vec3 vC;uniform vec3 dim;void main(){float d=length(gl_PointCoord-.5)*2.;float f=pow(max(0.,1.-d),2.2);gl_FragColor=vec4(vC*dim*f,f);}' }), ledP = new T.Points(ledG, ledM); ledP.frustumCulled = false; ledP.renderOrder = 1; ledP.visible = false; bg.add(ledP);
const loadTex = u => new Promise((ok, no) => texL.load(u, t => { t.colorSpace = T.NoColorSpace; t.anisotropy = 2; ok(t); }, undefined, no));
function loadArena(A) {
  return plates[A.id] ||= Promise.all([loadTex(`arena/${A.file}_a.jpg`), loadTex(`arena/${A.file}_b.webp`), loadEnv(A.file), A.leds ? fetch('arena/leds.json').then(r => r.json()).catch(() => []) : 0]).then(([a, b, , l]) => { b.premultiplyAlpha = true; b.needsUpdate = true; return { a, b, l }; });
}
let cur = null;
function useArena(A, P) { cur = A; light({ ...A.light, env: A.file }); roomM.uniforms.t.value = P.a; roomM.uniforms.k.value = A.k; roomM.uniforms.top.value = A.top; propM.uniforms.t.value = P.b; propM.uniforms.k.value = A.kb; fanQ.forEach(q => q.visible = false); ledP.visible = !!(P.l && P.l.length); if (ledP.visible) ledG.setAttribute('a', new T.BufferAttribute(new Float32Array(P.l.flatMap((p, i) => [p[0], p[1], p[2], p[3] === 'g' ? (i * .618 % 1) * .54 : p[3] === 'b' ? .56 + (i * .618 % 1) * .28 : .86 + (i * .618 % 1) * .13])), 4)), ledG.setAttribute('position', new T.BufferAttribute(new Float32Array(P.l.length * 3), 3)); mir.opacity.value = A.mirror; }
function bakeFan(i, id, X, POSE) { // needs the arena's light to be active
  const r = rig(id, 'f'); if (!r) return; const c = document.createElement('canvas'); c.width = FW * FN; c.height = FH; const g = c.getContext('2d'), vis = root.children.map(q => q.visible); hideAll(); const cheer = i % 2 === 0, s = i ? -1 : 1;
  for (let n = 0; n < FN; n++) { const a = n / FN * Math.PI * 2, p = (cheer ? POSE.win : POSE.idle).slice(); if (cheer) { p[11] = Math.max(0, Math.sin(a)) * 16; p[2] += Math.sin(a) * 14; p[4] = 150 + Math.sin(a + 1) * 14; p[5] = 170; } else { p[2] = 60 + Math.sin(a * 2) * 12; p[3] = 100; p[4] = 60 - Math.sin(a * 2) * 12; p[5] = 104; p[0] += Math.sin(a) * 3; p[6] = -4; p[7] = -8; p[8] = 12; p[9] = 2; } for (let k = 0; k < (n ? 2 : 10); k++) r.pose(p, { t: n * 9, scale: .95, expr: cheer ? 'w' : 'a', open: cheer }); r.g.visible = true; const [C, pw, ph] = render(-FW / 2, FW, FH, FH * .03, 1, { noGround: 1 }); g.drawImage(C, 0, 0, pw, ph, n * FW, 0, FW, FH); }
  r.g.visible = false; root.children.forEach((q, j) => q.visible = vis[j] ?? false); r.g.visible = false; const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.premultiplyAlpha = true; const u = fanQ[i].material.uniforms; u.t.value?.dispose(); u.t.value = t; u.X.value = X; u.flip.value = s; fanQ[i].visible = true;
}
// floor reflection of everything in the fight
const mrt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 0 }), mir = { opacity: { value: .3 } }, mirQ = mk(plateMat({ t: { value: mrt.texture }, o: mir.opacity }, `uniform sampler2D t;uniform float o;void main(){float y=vU.y*h-down;if(y>2.)discard;vec4 c=vec4(0.);float s=(4.-y*.12)/h;for(int i=-2;i<3;i++)for(int j=-1;j<2;j++)c+=texture2D(t,vU+vec2(float(i)*s*.45,float(j)*s*1.1));c/=15.;float a=o*exp(y/130.);c.rgb=c.rgb/(c.a+.001);vec3 q=c.rgb*.6;c.rgb=pow(clamp(q*(2.51*q+.03)/(q*(2.43*q+.59)+.14),0.,1.),vec3(.4545));gl_FragColor=vec4(c.rgb*dim,c.a*a);}`), 8);
const glowL = new T.PointLight('#ffffff', 0, 900, 1); glowL.position.set(0, 150, 90); scene.add(glowL);
// one frame of a fight: room, spectators, props, reflection, then the lit 3D scene. Returns the canvas region like render().
function frame(v, o = {}) {
  const pw = Math.round(v.w * v.res), ph = Math.round(v.h * v.res); if (R.domElement.width < pw || R.domElement.height < ph) R.setSize(Math.max(pw, R.domElement.width), Math.max(ph, R.domElement.height), false);
  VIEW.x0.value = v.x0; VIEW.w.value = v.w; VIEW.h.value = v.h; VIEW.down.value = v.down; DIM.value.set(o.dim || '#ffffff'); if (o.dimK != null) DIM.value.multiplyScalar(o.dimK); ADD.value.set(o.add || '#000000'); ledM.uniforms.t.value = o.t || 0; ledM.uniforms.px.value = v.res; fanQ.forEach((q, i) => q.material.uniforms.fr.value = ((o.t || 0) / (i ? 7 : 5) | 0) % FN);
  aim(v); mirQ.visible = !o.fast && mir.opacity.value > 0;
  if (mirQ.visible) { const mw = pw >> 1, mh = ph >> 1; if (mrt.width !== mw || mrt.height !== mh) mrt.setSize(mw, mh); const au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; ground.visible = false; root.scale.y = -1; root.updateMatrixWorld(true); R.setRenderTarget(mrt); R.setClearColor(0, 0); R.clear(); R.render(scene, cam); R.setRenderTarget(null); root.scale.y = 1; root.updateMatrixWorld(true); R.shadowMap.autoUpdate = au; }
  ground.visible = true; const H = R.domElement.height; R.setViewport(0, H - ph, pw, ph); R.setScissor(0, H - ph, pw, ph); R.setScissorTest(true); const ac = R.autoClear; R.autoClear = false; R.clear(); R.render(bg, bgCam); R.clearDepth(); R.render(scene, cam); R.autoClear = ac; if (o.fx && window.FX) FX.draw(0, H - ph, pw, ph, cam); return [R.domElement, pw, ph];
}
function quality(k) { const s = k ? 1024 : 2048; if (key.shadow.mapSize.x !== s) { key.shadow.mapSize.set(s, s); key.shadow.map?.dispose(); key.shadow.map = null; } }
window.GFX = { T, R, scene, cam, root, loadEnv, light, load, rig, rigs, render, frame, loadArena, useArena, bakeFan, quality, glowL, bg, hideAll, material, tx, MAT, get busy() { return busy; } };
await import('./props.js');
window.dispatchEvent(new Event('gfx-ready'));
import('./fx.js'); import('./physics.js').catch(e => console.warn('Physics is off:', e.message));
