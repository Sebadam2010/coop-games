// HIGH BAR: the two gymnasts (model, face, trails), taken over from Double Bounce's look.js and fitted to bars: segs() turns a Body (swing.js) into the parts the figure is drawn from.
import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; 
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, V = (x = 0, y = 0, z = 0) => new V3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, lin = (c) => new THREE.Color(c), ease = (now, to, rate, dt) => now + (to - now) * (1 - Math.exp(-rate * dt));
export const BED = { w: 99, d: 9, y: -4.6 };
export const TEAM = [{ name: 'orange', css: '#ff8a1f', main: '#ff5a08', deep: '#c22f04', hair: '#3a1a0c', trail: '#ff9d3c', eye: '#6b3d1c' }, { name: 'blue', css: '#35a7ff', main: '#0a6cf0', deep: '#0a2f9e', hair: '#d99a45', trail: '#58c4ff', eye: '#2d6f9c' }];

// ---------------------------------------------------------------- the character file
const YAW = new Q4().setFromAxisAngle(V(0, 1, 0), Math.PI / 2), GIRTH = 1.1, DOWN = V(0, -1, 0), I4 = new M4();
const FILE = (n) => new URL(`../../assets/models/${n}.glb`, import.meta.url).href;
// the kit of the first brother; kit.two is the second one's (he borrows the first if his file is missing)
export async function loadGymnast(url) { const [a, b] = await Promise.all([loadBody(url || FILE('gymnast'), 0), url ? null : loadBody(FILE('gymnast2'), 1)]); if (a && b) a.two = b; return a; }
async function loadBody(url, look) {
  try {
    const g = await new GLTFLoader().loadAsync(url); let m; g.scene.traverse((o) => { if (o.isSkinnedMesh) m = o; }); const sk = m.skeleton, rest = {}, order = sk.bones.map((b) => b.name);
    sk.bones.forEach((b, i) => { rest[b.name] = new V3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()).applyQuaternion(YAW).multiplyScalar(GIRTH); });
    for (const k of ['Hips', 'Spine02', 'Spine01', 'Spine', 'neck', 'Head', 'LeftArm', 'RightHand', 'LeftFoot', 'RightLeg']) if (!rest[k]) throw new Error('bone ' + k);
    const geo = m.geometry; geo.deleteAttribute('tangent'); { const x = rest.Hips.x, z = rest.Hips.z; for (const k in rest) { rest[k].x -= x; rest[k].z -= z; } geo.translate(z / GIRTH, 0, -x / GIRTH); } return { look, geo, low: decimate(geo, .034), map: m.material.map, normal: m.material.normalMap, rest, order };
  } catch (e) { console.info('gymnast model not used:', e.message); return null; }
}
// Few-triangle copy (shadow and ghosts): snaps corners to a grid and drops what collapses.
function decimate(geo, c) {
  const P = geo.attributes.position, J = geo.attributes.skinIndex, W = geo.attributes.skinWeight, N = geo.attributes.normal, map = new Map(), id = new Uint32Array(P.count), sum = [], ji = [], we = [], no = [];
  for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map((v) => Math.round(v / c)).join(); let q = map.get(k); if (q === undefined) { map.set(k, q = sum.length); sum.push([0, 0, 0, 0]); no.push([0, 0, 0]); ji.push(J.getX(i), J.getY(i), J.getZ(i), J.getW(i)); we.push(W.getX(i), W.getY(i), W.getZ(i), W.getW(i)); } const s = sum[q]; s[0] += P.getX(i); s[1] += P.getY(i); s[2] += P.getZ(i); s[3]++; no[q][0] += N.getX(i); no[q][1] += N.getY(i); no[q][2] += N.getZ(i); id[i] = q; }
  const ix = [], I = geo.index; for (let i = 0; i < I.count; i += 3) { const a = id[I.getX(i)], b = id[I.getX(i + 1)], d = id[I.getX(i + 2)]; if (a !== b && b !== d && a !== d) ix.push(a, b, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sum.flatMap((s) => [s[0] / s[3], s[1] / s[3], s[2] / s[3]]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no.flatMap((n) => { const l = Math.hypot(...n) || 1; return n.map((v) => v / l); }), 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ji, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(we, 4)); g.setIndex(ix); return g;
}

// ---------------------------------------------------------------- segments -> bones
// Limbs follow the joints exactly (so contacts look right) and turn by the shortest way from the T-pose, which keeps shoulders and elbows from wringing.
const qa = new Q4(), qb = new Q4(), qc = new Q4(), va = V(), vb = V(), vc = V(), vs = V(), ma = new M4(), up = V(0, 1, 0);
const align = (dir) => new Q4().setFromUnitVectors(DOWN, dir.clone().normalize());
const SOLE = .04;
class Rig3 {
  constructor(kit) {
    const R = kit.rest, N = new M4().compose(V(), YAW, V(GIRTH, GIRTH, GIRTH)); this.kit = kit; this.bones = kit.order.map((n) => { const b = new THREE.Bone(); b.name = n; b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; return b; }); this.ix = Object.fromEntries(kit.order.map((n, i) => [n, i]));
    this.hip = R.LeftUpLeg.clone().add(R.RightUpLeg).multiplyScalar(.5); this.neckY = R.neck.y; this.f = {}; // rest frames
    const F = (n, p, q = new Q4()) => { this.f[n] = { p: p.clone(), q: q.clone(), inv: new M4().compose(p, q, V(1, 1, 1)).invert().multiply(N) }; };
    for (const n of ['Hips', 'Spine02', 'Spine01', 'Spine', 'neck']) F(n, V(0, R[n].y, 0)); F('Head', V(0, R.neck.y, 0));
    this.dir = {}; this.len = {}; const seg = (n, a, b) => { const d = b.clone().sub(a); this.len[n] = d.length(); this.dir[n] = d.normalize().clone(); return this.dir[n]; };
    for (const s of ['Left', 'Right']) {
      F(s + 'Shoulder', R[s + 'Shoulder']); F(s + 'Arm', R[s + 'Arm'], align(seg(s + 'Arm', R[s + 'Arm'], R[s + 'ForeArm']))); F(s + 'ForeArm', R[s + 'ForeArm'], align(seg(s + 'ForeArm', R[s + 'ForeArm'], R[s + 'Hand']))); this.dir[s + 'Hand'] = V(0, 0, s === 'Left' ? -1 : 1); F(s + 'Hand', R[s + 'Hand'], align(this.dir[s + 'Hand']));
      F(s + 'UpLeg', R[s + 'UpLeg'], align(seg(s + 'UpLeg', R[s + 'UpLeg'], R[s + 'Leg']))); F(s + 'Leg', R[s + 'Leg'], align(seg(s + 'Leg', R[s + 'Leg'], R[s + 'Foot']))); F(s + 'Foot', R[s + 'Foot']); this.f[s + 'ToeBase'] = this.f[s + 'Foot'];
    }
    this.f.head_end = this.f.headfront = this.f.Head; this.inv = kit.order.map((n) => (this.f[n] || this.f.Hips).inv); this.skel = new THREE.Skeleton(this.bones, this.inv);
    this.tY = (y) => (y - this.hip.y) / (this.neckY - this.hip.y); this.head = { q: new Q4(), p: V(), s: kit.look ? V(.96, .96, .96) : V(1.06, 1.06, 1.06) }; this.squash = 0;
  }
  put(n, p, q, sy = 1, s = 1) { const b = this.bones[this.ix[n]]; if (b) b.matrixWorld.compose(p, q, vs.set(s, sy * s, s)); }
  pose(S) {
    const P = S.p, Q = S.q, H = va.copy(P.legUL).add(P.legUR).multiplyScalar(.5).clone(), W = P.chest, K = P.head, l1 = H.distanceTo(W), l2 = W.distanceTo(K), sy = (l1 + l2) / (this.neckY - this.hip.y);
    // spine: a smooth curve hip -> waist -> neck, the bend spread over all spine bones
    const wT = l1 / (l1 + l2 || 1), at = (t, o) => { if (t <= 0) return o.set(0, (this.neckY - this.hip.y) * sy * t, 0).applyQuaternion(Q.pelvis).add(H); const A = 1 - 2 * wT, u = Math.abs(A) < 1e-3 ? t : (-2 * wT + Math.sqrt(4 * wT * wT + 4 * A * t)) / (2 * A), a = (1 - u) ** 2, b = 2 * u * (1 - u), c = u * u; return o.set(H.x * a + W.x * b + K.x * c, H.y * a + W.y * b + K.y * c, H.z * a + W.z * b + K.z * c); };
    for (const n of ['Hips', 'Spine02', 'Spine01', 'Spine']) { const t = this.tY(this.f[n].p.y); at(t, vb); qa.slerpQuaternions(Q.pelvis, Q.chest, ss(.1, .85, t)); this.put(n, vb, qa, sy); }
    qa.slerpQuaternions(Q.chest, Q.head, .5); this.put('neck', K, qa); const hs = this.head, sq = 1 + this.squash; hs.p.copy(K); hs.q.copy(Q.head); for (const n of ['Head', 'head_end', 'headfront']) { const b = this.bones[this.ix[n]]; b?.matrixWorld.compose(K, Q.head, vs.set(hs.s.x / Math.sqrt(sq), hs.s.y * sq, hs.s.z / Math.sqrt(sq))); }
    for (const [s, d] of [['Left', 'L'], ['Right', 'R']]) {
      const sh = P['armU' + d], el = P['armL' + d], ha = P['hand' + d]; vb.copy(el).sub(sh); const la = vb.length(); vb.normalize(); vc.copy(vb).applyQuaternion(qb.copy(Q.chest).invert()); qa.setFromUnitVectors(this.dir[s + 'Arm'], vc); // swing in the chest's frame
      const R0 = this.f[s + 'Shoulder'].p; qc.identity().slerp(qa, .3).premultiply(Q.chest); at(this.tY(R0.y), vc); vc.add(vs.set(0, 0, R0.z).applyQuaternion(Q.chest)); this.put(s + 'Shoulder', vc, qc, 1);
      qa.premultiply(Q.chest); this.put(s + 'Arm', sh, qc.copy(qa).multiply(this.f[s + 'Arm'].q), la / this.len[s + 'Arm']);
      vb.copy(ha).sub(el); const lf = vb.length(); vb.normalize(); qb.setFromUnitVectors(vc.copy(this.dir[s + 'ForeArm']).applyQuaternion(qa), vb).multiply(qa); this.put(s + 'ForeArm', el, qc.copy(qb).multiply(this.f[s + 'ForeArm'].q), lf / this.len[s + 'ForeArm']);
      vb.copy(DOWN).applyQuaternion(Q['hand' + d]); qa.setFromUnitVectors(vc.copy(this.dir[s + 'Hand']).applyQuaternion(qb), vb).multiply(qb); this.put(s + 'Hand', ha, qc.copy(qa).multiply(this.f[s + 'Hand'].q), 1.08, 1.08);
      const hp = P['legU' + d], kn = P['legL' + d], an = vb.set(0, SOLE, 0).applyQuaternion(Q['foot' + d]).add(P['foot' + d]); this.put(s + 'UpLeg', hp, Q['legU' + d], hp.distanceTo(kn) / this.len[s + 'UpLeg']); this.put(s + 'Leg', kn, Q['legL' + d], kn.distanceTo(an) / this.len[s + 'Leg']); this.put(s + 'Foot', an, Q['foot' + d], 1.05, 1.05); this.put(s + 'ToeBase', an, Q['foot' + d], 1.05, 1.05);
    }
  }
}

// ---------------------------------------------------------------- his skin: the white suit gets its colours, the face is drawn alive
const FACE_V = `uniform vec3 uSway;uniform float uCheek;varying vec3 vR;`, FACE_P = `
uniform vec3 uMain,uDeep,uHair,uEye,uRim;uniform vec4 uGaze,uMouth,uBrow;uniform float uFill,uRimK;varying vec3 vR;uniform sampler2D uSheet;uniform vec4 uBed;varying vec3 vWp;
float el(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
float cov(float d){float w=max(fwidth(d),.0006);return 1.-smoothstep(-w,w,d);}`, FACE_M = `
{ vec3 c=diffuseColor.rgb;float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sat=(mx-mn)/max(mx,.001);vec3 R=vR;float ax=abs(R.x);
 float cloth=(1.-smoothstep(.12,.34,sat))*smoothstep(.2,.45,mx)*step(R.y,1.215);float L=mix(.72,1.,smoothstep(.5,.8,mx));cloth=max(cloth,max(step(R.y,1.0)*step(ax,.4),step(.2,ax)*step(ax,.46)*step(R.y,1.2)));
 float w=max(fwidth(R.y),.0012);vec3 s=uMain;
 if(ax<.24&&R.y<1.05){ s=mix(uDeep,uMain,smoothstep(.795-w,.795+w,R.y)); float band=smoothstep(.79-w,.79+w,R.y)*(1.-smoothstep(.815-w,.815+w,R.y)); band=max(band,smoothstep(.978-w,.978+w,R.y)*(1.-smoothstep(1.043-w,1.043+w,R.y)));
  float side=step(.05,ax)*step(R.y,.79)*(1.-smoothstep(.016,.019,abs(R.z-.004)))*step(.065+.03*smoothstep(.1,.7,R.y),ax); band=max(band,side); band=max(band,1.-smoothstep(.088-w,.088+w,R.y)); s=mix(s,vec3(.86),band); s=mix(s,uMain*.9,1.-smoothstep(.016-w,.016+w,R.y)); }
 if(ax>.2&&R.y>.95){ float wx=max(fwidth(R.x),.0012); s=mix(s,vec3(.86),smoothstep(.49-wx,.49+wx,ax)); s=mix(s,vec3(.86),(1.-smoothstep(.011,.014,abs(R.z+.004)))*step(1.1,R.y)); }
 c=mix(c,s*L,cloth);
 float cap=max(smoothstep(1.495,1.505,R.y),step(1.3,R.y)*smoothstep(-.035,-.045,R.z));float hair=max((1.-smoothstep(.09,.2,mx))*step(1.2,R.y),cap);c=mix(c,uHair*(.75+min(mx,.09)*4.),hair);
 if(R.z>.02&&R.y>1.215){ vec3 skin=vec3(.914,.416,.258);
  // mouth
  vec2 m=R.xy-vec2(0.,1.272);c=mix(c,skin*vec3(.99,.96,.95),cov(el(m-vec2(0.,-.004),vec2(.068,.030))-.0));
  float mw=uMouth.y,k=clamp(m.x/mw,-1.,1.),q=1.-k*k,base=uMouth.z*(k*k-.45),lo=base-uMouth.x*q-.0032*sqrt(q),hi=base+uMouth.x*.3*q+.0032*sqrt(q);float in_=min(m.y-lo,hi-m.y),ed=max(fwidth(m.y),.0008);
  float mo=smoothstep(-ed,ed,in_)*step(abs(m.x),mw);vec3 mc=vec3(.16,.012,.012);mc=mix(mc,vec3(.75,.16,.17),cov(el(m-vec2(0.,lo+.004),vec2(mw*.55,uMouth.x*.75+.001))));float te=max(uMouth.w,1.-smoothstep(.0,ed*2.,hi-m.y-min(.011,uMouth.x*.42)));te*=step(.006,uMouth.x);te*=1.-uMouth.w*(1.-smoothstep(.0007,.0016,abs(m.y-(lo+hi)*.5)));mc=mix(mc,vec3(.9),te);mc=mix(vec3(.3,.05,.04),mc,smoothstep(.0,.0035,in_));c=mix(c,mc,mo);
  // cheeks
  c=mix(c,vec3(.95,.2,.13),.36*uBrow.w*exp(-dot((vec2(ax,R.y)-vec2(.088,1.306))/vec2(.026,.019),(vec2(ax,R.y)-vec2(.088,1.306))/vec2(.026,.019))));
  // eyes: old ones covered, new ones follow what he looks at
  float sd=sign(R.x);vec2 e=vec2(ax,R.y)-vec2(.064,1.364);if(hair<.5||R.y<1.442){c=mix(c,skin,cov(el(e-vec2(.002,.006),vec2(.047,.041)))); c=mix(c,skin*.97,cov(el(e-vec2(.006,.055),vec2(.050,.018)))*(1.-smoothstep(1.441,1.448,R.y)));}
  float open=uGaze.z;vec2 r=vec2(.036,.0335*mix(1.,1.1,uBrow.z));float white=el(e,r);float lid=e.y-(-r.y+2.*r.y*open)+e.x*e.x*7.;float joy=smoothstep(.0,1.,-uGaze.w);
  vec3 ec=vec3(.93);vec2 g=vec2(e.x-uGaze.x*sd,e.y-uGaze.y);float ir=length(g);float irR=mix(.0215,.0165,uBrow.z);ec=mix(ec,vec3(.02,.012,.01),cov(ir-irR));ec=mix(ec,uEye*(.8+18.*max(0.,-g.y)),cov(ir-irR+.0028));ec=mix(ec,vec3(.008),cov(ir-irR*.55));ec=mix(ec,vec3(1.4),cov(length(vec2(R.x-sd*.064-uGaze.x,g.y)-vec2(.007,.0085))-.0052));ec=mix(ec,vec3(.9),cov(length(vec2(R.x-sd*.064-uGaze.x,g.y)-vec2(-.006,-.008))-.0024));ec*=mix(1.,.72,smoothstep(.010,.0,-lid));
  float inEye=cov(white);vec3 lash=uHair*.45;c=mix(c,lash,cov(white-.0035)*smoothstep(-.012,.004,e.y+.35*e.x)*(1.-joy));c=mix(c,mix(ec,skin*.9,smoothstep(-.0008,.0008,lid)),inEye*(1.-joy));c=mix(c,lash,inEye*(1.-smoothstep(.0018,.0034,abs(lid)))*step(open,.97)*(1.-joy));
  float arc=abs(length((e-vec2(0.,-.016))*vec2(1.,1.1))-.031);c=mix(c,vec3(.05,.018,.01),(1.-smoothstep(.0036,.005,arc))*step(-.006,e.y)*joy);
  // brows
  vec2 b=e-vec2(.004,.052+uBrow.x);b.y-=b.x*uBrow.y-b.x*b.x*5.;c=mix(c,uHair*.7,cov(el(b,vec2(.036,.0078)))*(1.-smoothstep(1.47,1.48,R.y)));
 }
 diffuseColor.rgb=c; }`;
// the second brother: other proportions, his own hair and brows; the face is drawn in the first one's measures (eyes on eyes, mouth on mouth)
const HIS = [['.088-w,.088+w','.135-w,.135+w'], ['s=mix(s,uMain*.9,1.-smoothstep(.016-w,.016+w,R.y)); }','}'], ['step(R.y,1.215);float L','step(R.y,1.15);float L'], ['ax<.24&&R.y<1.05){ s=mix','ax<(R.y<.5?.4:.24)&&R.y<1.0){ s=mix'], ['.795-w,.795+w','.735-w,.735+w'], ['.79-w,.79+w','.73-w,.73+w'], ['.815-w,.815+w','.757-w,.757+w'], ['.978-w,.978+w','.915-w,.915+w'], ['1.043-w,1.043+w','.98-w,.98+w'],
  ['step(R.y,.79)*(1.-smoothstep(.016,.019,abs(R.z-.004)))*step(.065+.03*smoothstep(.1,.7,R.y),ax)','step(R.y,.73)*(1.-smoothstep(.016,.019,abs(R.z-mix(-.012+.02*step(0.,-R.x),.05,smoothstep(.1,.38,R.y))+.048*smoothstep(.4,.68,R.y))))*step(mix(.165,.09,smoothstep(.1,.7,R.y)),ax)'], ['R.y>.95){ float wx','R.y>.9){ float wx'], ['.49-wx,.49+wx','.525-wx,.525+wx'], ['abs(R.z+.004)))*step(1.1,R.y)','abs(R.z+.006)))*step(1.05,R.y)'], ['c=mix(c,uHair*(.75+min(mx,.09)*4.),hair);','hair=0.;c=mix(c,c*vec3(1.12,1.0,.8),step(1.42,R.y));'],
  ['if(R.z>.02&&R.y>1.215){ vec3 skin=vec3(.914,.416,.258);','if(vR.z>.05&&vR.y>1.19){ vec3 R=vec3(vR.x*1.2,(vR.y-1.336)*1.07+1.364,vR.z);float ax=abs(R.x);vec3 skin=vec3(SKIN);'], ['vec2(.068,.030))-.0)','vec2(.082,.026))-.0)'], ['vec2 m=R.xy-vec2(0.,1.272);','vec2 m=R.xy-vec2(.004,1.270);m.y-=m.x*.09;'],
  ['vec2(.047,.041))))','vec2(.050,.036))))'], ['cov(el(e-vec2(.006,.055),vec2(.050,.018)))*(1.-smoothstep(1.441,1.448,R.y))','cov(el(e-vec2(.004,.047),vec2(.068,.031)))'], ['vec2 r=vec2(.036,.0335*','vec2 r=vec2(.0355,.0285*'], ['mix(.0215,.0165,uBrow.z)','mix(.0205,.0165,uBrow.z)'], ['vec3 lash=uHair*.45;','vec3 lash=vec3(.05,.022,.01);'], ['vec2 b=e-vec2(.004,.052+uBrow.x);b.y-=b.x*uBrow.y-b.x*b.x*5.;c=mix(c,uHair*.7,cov(el(b,vec2(.036,.0078)))*(1.-smoothstep(1.47,1.48,R.y)));','vec2 b=e-vec2(.002,.049+uBrow.x);b.y-=b.x*(uBrow.y+.2)-b.x*b.x*5.;c=mix(c,vec3(.115,.055,.022),cov(el(b,vec2(.043,.0125))-.001));']];
const FACE_2 = HIS.reduce((s, [a, b]) => { if (s.split(a).length !== 2) console.warn('face of gymnast2: ' + a); return s.replace(a, () => b); }, FACE_M).replace('SKIN', '.9,.42,.26');
function skinMat(kit, team) {
  const U = { uSway: { value: V() }, uCheek: { value: 0 }, uMain: { value: lin(team.main) }, uDeep: { value: lin(team.deep) }, uHair: { value: lin(team.hair) }, uEye: { value: lin(team.eye) }, uRim: { value: lin(team.trail).multiplyScalar(.5) }, uGaze: { value: new THREE.Vector4(0, 0, 1, 0) }, uMouth: { value: new THREE.Vector4(.008, .045, .008, 0) }, uBrow: { value: new THREE.Vector4(0, 0, 0, .6) }, uFill: { value: .1 }, uRimK: { value: 1 }, uSheet: { value: null }, uBed: { value: new THREE.Vector4() } };
  const m = new THREE.MeshStandardMaterial({ map: kit.map, normalMap: kit.normal, normalScale: new THREE.Vector2(.5, .5), roughness: .62, metalness: 0 }); m.userData.U = U; m.customProgramCacheKey = () => 'skin' + (kit.look || 0);
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;\n' + FACE_V).replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;').replace('#include <begin_vertex>', `#include <begin_vertex>
    vR=position;{float h=smoothstep(1.36,1.6,position.y)*smoothstep(.12,-.05,position.z-.25*(position.y-1.4));transformed+=uSway*h;vec2 q=(vec2(abs(position.x),position.y)-vec2(.09,1.29))/vec2(.05,.045);float k=exp(-dot(q,q))*step(.02,position.z);transformed.y+=uCheek*k*.02;transformed.x+=sign(position.x)*abs(uCheek)*k*.007;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FACE_P).replace('#include <map_fragment>', 'if(uBed.z>0.){vec2 bu=(vWp.xz-uBed.xy)/uBed.zw+.5;if(bu.x>.01&&bu.x<.99&&bu.y>.01&&bu.y<.99&&vWp.y<texture2D(uSheet,bu).r-.002)discard;}\n#include <map_fragment>\n' + (kit.look ? FACE_2 : FACE_M)).replace('#include <opaque_fragment>', `{float f=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.6);outgoingLight+=uRim*f*uRimK+diffuseColor.rgb*uFill;}\n#include <opaque_fragment>`); }; return m;
}

// ---------------------------------------------------------------- one gymnast
const PARTS = ['pelvis', 'chest', 'head', 'armUL', 'armLL', 'armUR', 'armLR', 'handL', 'handR', 'legUL', 'legLL', 'footL', 'legUR', 'legLR', 'footR'], MASS = { pelvis: [.16, 0, .05], chest: [.32, 0, .2], head: [.08, 0, .14], armUL: [.028, 1], armUR: [.028, 1], armLL: [.018, 1], armLR: [.018, 1], handL: [.007, 0, 0], handR: [.007, 0, 0], legUL: [.105, 1], legUR: [.105, 1], legLL: [.046, 1], legLR: [.046, 1], footL: [.014, 0, 0], footR: [.014, 0, 0] }, NEXT = { armUL: 'armLL', armUR: 'armLR', armLL: 'handL', armLR: 'handR', legUL: 'legLL', legUR: 'legLR', legLL: 'footL', legLR: 'footR' };
const GH = 5, RIB = 30;
export class GymnastView {
  constructor(st, kit, who = 0) { if (who && kit?.two) kit = kit.two;
    this.st = st; this.who = who; this.team = TEAM[who]; this.root = new THREE.Group(); st.scene.add(this.root); this.S = { p: {}, q: {} }; for (const n of PARTS) { this.S.p[n] = V(); this.S.q[n] = new Q4(); }
    this.com = V(0, 2, 0); this.vel = V(); this.spin = 0; this.land = { on: false, t: 0, x: 0, z: 0, ok: true }; this.headV = V(); this.hp = V(); this.sway = V(); this.swayV = V(); this.cheek = 0; this.cheekV = 0; this.blink = 2; this.f = { fear: 0, joy: 0, effort: 0, daze: 0 }; this.t = 0; this.fresh = 3; this.mood = null;
    if (kit) { this.rig = new Rig3(kit); this.mat = skinMat(kit, this.team); this.U = this.mat.userData.U; const m = this.mesh = new THREE.SkinnedMesh(kit.geo, this.mat); m.bind(this.rig.skel, I4); m.frustumCulled = false; m.receiveShadow = false; this.root.add(m); const c = this.caster = new THREE.SkinnedMesh(kit.low, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); c.bind(this.rig.skel, I4); c.frustumCulled = false; c.castShadow = true; this.root.add(c); } else this.plain();
    if (kit) this.ghosts = Array.from({ length: GH }, () => { const bones = this.rig.bones.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }), mat = new THREE.MeshBasicMaterial({ color: this.team.trail, transparent: true, opacity: 0, depthWrite: false }), m = new THREE.SkinnedMesh(kit.low, mat); mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vF;').replace('#include <project_vertex>', '#include <project_vertex>\n vF=pow(1.-abs(dot(normalize(transformedNormal),normalize(-mvPosition.xyz))),1.3);gl_Position.z+=.0011*gl_Position.w;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vF;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a*=.25+.9*vF;'); };
      m.bind(new THREE.Skeleton(bones, this.rig.inv), I4); m.frustumCulled = false; m.visible = false; m.renderOrder = 2; this.root.add(m); return { m, bones, life: 0 }; }); else this.ghosts = [];
    this.gi = 0; this.turn = 0; this.ribs = ['feet', 'hands'].map((k) => this.ribbon(k));
  }
  // Simple rounded body, only used when the model file is missing
  plain() { const t = this.team, M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: .7 }), main = M(t.main), deep = M(t.deep), skin = M('#f5ad8c'), hair = M(t.hair), wh = M('#f2f2f2'), dk = M('#1a0f0a'); this.cap = {}; const add = (n, g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.position.set(x, y, z); (this.cap[n] ??= (() => { const q = new THREE.Group(); this.root.add(q); return q; })()).add(o); return o; }, limb = (n, l, a, b, m) => { add(n, new THREE.SphereGeometry(a, 20, 14), m); add(n, new THREE.CylinderGeometry(a, b, l, 20), m, 0, -l / 2); add(n, new THREE.SphereGeometry(b, 20, 14), m, 0, -l); };
    add('pelvis', new THREE.SphereGeometry(.14, 24, 18), deep, 0, .03).scale.set(.9, 1, 1.15); add('chest', new THREE.CapsuleGeometry(.125, .2, 8, 24), main, 0, .16).scale.set(.9, 1, 1.25); add('chest', new THREE.CylinderGeometry(.128, .128, .05, 24), wh, 0, .18).scale.set(.94, 1, 1.28); add('head', new THREE.SphereGeometry(.15, 32, 24), skin, 0, .17); add('head', new THREE.SphereGeometry(.16, 32, 20, 0, 6.3, 0, 1.6), hair, -.015, .185).rotation.z = .35; for (const s of [-1, 1]) { const e = add('head', new THREE.SphereGeometry(.034, 18, 14), wh, .125, .18, s * .056); e.scale.set(.5, 1.1, 1); add('head', new THREE.SphereGeometry(.019, 14, 10), dk, .142, .18, s * .054).scale.set(.5, 1, 1); }
    for (const d of ['L', 'R']) { limb('armU' + d, .27, .05, .042, main); limb('armL' + d, .24, .042, .034, main); add('hand' + d, new THREE.SphereGeometry(.05, 16, 12), skin, 0, -.06).scale.set(.6, 1.3, .9); limb('legU' + d, .38, .082, .06, deep); limb('legL' + d, .38, .06, .042, deep); add('foot' + d, new THREE.CapsuleGeometry(.045, .12, 6, 14), wh, .02, -.07); } }
  ribbon(kind) { const g = new THREE.BufferGeometry(), n = RIB * 2, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, uniforms: { c: { value: lin(this.team.css).multiplyScalar(1.1) } }, vertexShader: 'attribute vec2 k;varying vec2 v;void main(){v=k;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying vec2 v;void main(){float e=1.-abs(v.y);float a=v.x*smoothstep(0.,.5,e);gl_FragColor=vec4(mix(c,vec3(1.3),smoothstep(.6,1.,e)*.6*v.x),a*.9);}' })); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('k', new THREE.BufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage)); const ix = []; for (let i = 0; i < RIB - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); m.frustumCulled = false; m.renderOrder = 3; this.root.add(m); return { kind, m, pts: Array.from({ length: RIB }, () => ({ p: V(), a: 0 })), acc: 0 }; }
  jump() { this.fresh = 2; for (const r of this.ribs) for (const p of r.pts) p.a = 0; for (const g of this.ghosts) { g.life = 0; g.m.visible = false; } this.sway.set(0, 0, 0); this.swayV.set(0, 0, 0); } // call after a teleport
  update(seg, info = {}, dt = 1 / 60, { bed = null, look = null, g = 9.81 } = {}) {
    const S = this.S; for (const s of seg) { const p = S.p[s.name]; if (!p) continue; const a = s.p, q = s.q; p.set(a[0], a[1], a[2]); S.q[s.name].set(q[0], q[1], q[2], q[3]).normalize(); } this.t += dt; const P = S.p;
    // where he is, how fast, how he turns
    const c = vc.set(0, 0, 0); for (const n of PARTS) { const [m, k, o] = MASS[n]; if (k) c.addScaledVector(P[n], m * .55).addScaledVector(P[NEXT[n]], m * .45); else { c.addScaledVector(P[n], m); if (o) c.addScaledVector(va.set(0, o, 0).applyQuaternion(S.q[n]), m); } } const com = c.clone(), jump = com.distanceTo(this.com) > 1.2; if (jump) this.jump();
    const hv = vb.copy(P.head).sub(this.hp).divideScalar(Math.max(dt, 1e-3)); this.hp.copy(P.head); this.axis ??= V(0, 1, 0); const ax = va.set(0, 1, 0).applyQuaternion(S.q.pelvis);
    if (this.fresh > 0) { this.fresh--; this.vel.set(0, 0, 0); this.headV.set(0, 0, 0); hv.set(0, 0, 0); this.spin = 0; } else if (dt > 1e-4) { const v = com.clone().sub(this.com).divideScalar(dt); this.vel.lerp(v, 1 - Math.exp(-dt * 40)); const w = Math.atan2(this.axis.x * ax.y - this.axis.y * ax.x, this.axis.x * ax.x + this.axis.y * ax.y) / dt; if (Math.hypot(ax.x, ax.y) > .35) this.spin = ease(this.spin, clamp(w, -25, 25), 18, dt); }
    this.com.copy(com); this.axis.copy(ax); const acc = hv.clone().sub(this.headV).divideScalar(Math.max(dt, 1e-3)); this.headV.copy(hv); acc.clampLength(0, 120);
    const by = BED.y, air = info.phase ? info.phase === 'air' : com.y > by + 1.05, hgt = com.y - by - .95, low = Math.min(P.footL.y, P.footR.y, P.head.y, P.pelvis.y) - by; this.air = air; this.height = hgt;
    this.grav = g; { const v = this.vel.y, h = com.y - by - .9, d = v * v + 2 * g * Math.max(0, h); this.land.on = air && h > .05; this.land.t = (v + Math.sqrt(d)) / g; this.land.x = com.x + this.vel.x * this.land.t; this.land.z = com.z + this.vel.z * this.land.t; const X = this.land.x - (bed?.x ?? 0), Z = this.land.z - (bed?.z ?? 0); this.land.ok = !info.lost; }
    // feelings
    const upside = va.set(0, 1, 0).applyQuaternion(S.q.chest).y, f = this.f, down = info.phase === 'down', want = this.mood ?? {}; const fear = want.fear ?? (down ? 0 : clamp((air && this.vel.y < 0 ? ss(3.4, 6.5, hgt) * .8 : 0) + (air && this.vel.y < -1 && upside < -.1 && low < 1.1 ? 1 : 0) + (air && !this.land.ok ? .9 : 0), 0, 1)), effort = want.effort ?? (info.phase === 'bed' ? 1 : air ? ss(5, 11, Math.abs(this.spin)) * .7 : 0), joy = want.joy ?? (air && fear < .3 ? ss(.4, 2, hgt) * (1 - effort * .8) : 0), daze = want.daze ?? (down ? 1 : 0); f.fear = ease(f.fear, fear, 12, dt); f.effort = ease(f.effort, effort, 14, dt); f.joy = ease(f.joy, joy, 8, dt); f.daze = ease(f.daze, daze, 8, dt);
    if (this.rig) {
      // hair and cheeks: little springs pushed by the head's acceleration and by the wind
      const inv = qa.copy(S.q.head).invert(), L = acc.multiplyScalar(-.00055).addScaledVector(hv, -.0032).applyQuaternion(inv), tx = -L.z, ty = L.y, tz = L.x; for (let i = 0, h = Math.min(dt, .05) / 3; i < 3; i++) { this.swayV.x += ((tx - this.sway.x) * 420 - this.swayV.x * 15) * h; this.swayV.y += ((ty - this.sway.y) * 420 - this.swayV.y * 15) * h; this.swayV.z += ((tz - this.sway.z) * 420 - this.swayV.z * 15) * h; this.sway.addScaledVector(this.swayV, h); this.cheekV += ((clamp(ty * 28, -1.6, 1.6) - this.cheek) * 500 - this.cheekV * 14) * h; this.cheek += this.cheekV * h; } this.sway.clampLength(0, .045); this.cheek = clamp(this.cheek, -2, 2); this.rig.squash = clamp(this.sway.y * 1.6, -.08, .06); this.U.uSway.value.copy(this.sway); this.U.uCheek.value = this.cheek;
      // eyes
      const tgt = look || (this.land.on ? vb.set(this.land.x + (this.vel.y > 0 ? 1.5 : .4), by, this.land.z) : vb.set(com.x + 3, com.y + .4, com.z)); va.copy(tgt).sub(P.head).applyQuaternion(inv).normalize(); const U = this.U; let gx = clamp(-va.z, -.8, .8) * .016, gy = clamp(va.y, -.8, .8) * .013; if (f.daze > .3) { gx = Math.cos(this.t * 9) * .011; gy = Math.sin(this.t * 9) * .009; } const G = U.uGaze.value; G.x = ease(G.x, gx, 18, dt); G.y = ease(G.y, gy, 18, dt);
      this.blink -= dt; if (this.blink < -.13) this.blink = 1.6 + Math.random() * 3; const bl = this.blink < 0 ? 1 - Math.sin(clamp(-this.blink / .13, 0, 1) * Math.PI) : 1, open = clamp(.9 + f.fear * .3 - f.effort * .34 - f.daze * .3, .3, 1.15) * bl; G.z = open; const happy = f.joy > .75 && this.vel.y > -1.5 && f.fear < .1 && this.vel.y < 2; G.w = ease(G.w, happy ? -1 : 0, 22, dt);
      const M = U.uMouth.value, r = 14, wob = f.daze * Math.sin(this.t * 7) * .004; M.x = ease(M.x, clamp(.002 + f.joy * .019 + f.fear * .024 + f.effort * .009, 0, .027), r, dt); M.y = ease(M.y, clamp(.043 + f.joy * .008 - f.fear * .018 - f.effort * .002, .02, .055), r, dt); M.z = ease(M.z, .008 + f.joy * .008 - f.fear * .012 - f.effort * .007 - f.daze * .014, r, dt) + wob; M.w = ease(M.w, f.effort > .5 && f.joy < .5 && f.fear < .5 ? 1 : 0, r, dt);
      const B = U.uBrow.value; B.x = ease(B.x, f.fear * .012 + f.joy * .007 - f.effort * .006, r, dt); B.y = ease(B.y, -f.fear * .28 + f.effort * .42 - f.daze * .3 + .02, r, dt); B.z = ease(B.z, f.fear, r, dt); B.w = ease(B.w, .5 + f.joy * .5 + f.effort * .5, r, dt);
      this.rig.pose(S);
    } else for (const n in this.cap) { this.cap[n].position.copy(P[n]); this.cap[n].quaternion.copy(S.q[n]); if (n === 'pelvis') this.cap[n].position.copy(P.legUL).add(P.legUR).multiplyScalar(.5); }
    this.trails(dt, air);
  }
  trails(dt, air) {
    const sp = Math.abs(this.spin), on = air && sp > 3.2; this.turn += sp * dt; if (on && this.turn > .5 && this.ghosts.length) { this.turn = 0; const g = this.ghosts[this.gi = (this.gi + 1) % GH]; g.bones.forEach((b, i) => b.matrixWorld.copy(this.rig.bones[i].matrixWorld)); g.life = 1; g.m.visible = true; } for (const g of this.ghosts) if (g.life > 0) { g.life -= dt * 3.4; g.m.material.opacity = Math.max(0, g.life) ** 1.4 * .5 * ss(1, .72, g.life); if (g.life <= 0) g.m.visible = false; }
    const P = this.S.p, cam = this.st.camera.position, step = .011; for (const r of this.ribs) {
      const a = r.kind === 'feet' ? va.copy(P.footL).add(P.footR).multiplyScalar(.5) : va.copy(P.handL).add(P.handR).multiplyScalar(.5); r.pts[0].p.copy(a); r.pts[0].a = on ? ss(3.2, 7.5, sp) * (r.kind === 'feet' ? 1 : .6) : 0; r.acc += dt; for (const p of r.pts) p.a *= Math.exp(-dt * 2.2); while (r.acc > step) { r.acc -= step; const l = r.pts.pop(); l.p.copy(r.pts[0].p); l.a = r.pts[0].a; r.pts.splice(1, 0, l); } if (r.acc > step) r.acc = 0;
      const any = r.pts.some((p) => p.a > .01); r.m.visible = any; if (!any) continue; const X = r.m.geometry.attributes.position, K = r.m.geometry.attributes.k; for (let i = 0; i < RIB; i++) { const p = r.pts[i].p, q = r.pts[Math.min(RIB - 1, i + 1)].p, o = r.pts[Math.max(0, i - 1)].p; vb.copy(o).sub(q); vs.copy(cam).sub(p); vb.cross(vs); const l = vb.length(); if (l > 1e-6) vb.multiplyScalar(1 / l); const k = 1 - i / (RIB - 1), w = (.02 + .055 * k) * (i === 0 ? .6 : 1); X.setXYZ(i * 2, p.x + vb.x * w, p.y + vb.y * w, p.z + vb.z * w); X.setXYZ(i * 2 + 1, p.x - vb.x * w, p.y - vb.y * w, p.z - vb.z * w); const al = r.pts[i].a * k; K.setXY(i * 2, al, 1); K.setXY(i * 2 + 1, al, -1); } X.needsUpdate = K.needsUpdate = true;
    }
  }
  dispose() { this.root.removeFromParent(); }
}

// ---------------------------------------------------------------- Body -> parts. s: { x, y, th, psi, q: [a, h, k], bar: [x, y] | null, reach: 0..1 towards aim: [x, y] }, z: his lane
const names = PARTS, seg = () => names.map((name) => ({ name, p: [0, 0, 0], q: [0, 0, 0, 1] })), Z1 = V(0, 0, 1), Y1 = V(0, 1, 0), R0 = new Q4(), R1 = new Q4(), t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V();
export class Pose {
  constructor() { this.seg = seg(); this.by = Object.fromEntries(this.seg.map((s) => [s.name, s])); this.arm = [V(), V()]; this.k = 0; this.squeeze = 0; }
  set(n, p, q) { const s = this.by[n]; s.p[0] = p.x; s.p[1] = p.y; s.p[2] = p.z; s.q[0] = q.x; s.q[1] = q.y; s.q[2] = q.z; s.q[3] = q.w; }
  from(s, body, z, dt) {
    const [a, h, k] = s.q, f = Math.cos(s.psi); R0.setFromAxisAngle(Z1, s.th).multiply(R1.setFromAxisAngle(Y1, s.psi));                   // whole trunk
    const loc = (x, y, zz, o) => o.set(x, y, zz).applyQuaternion(R0).add(t5), rel = (ang) => new Q4().copy(R0).multiply(R1.setFromAxisAngle(Z1, ang));
    // the middle of the shoulders, from the same chain as in swing.js: hands -> shoulders -> centre
    const c = Math.cos(s.th), n = Math.sin(s.th), hx = s.hand[0], hy = s.hand[1], A = f * a, sx = -Math.sin(A) * .6, sy = -Math.cos(A) * .6; t5.set(hx + c * sx - n * sy, hy + n * sx + c * sy, z);
    const bow = Math.max(-.35, Math.min(.5, h * .22)), pel = rel(bow * .9), che = rel(-bow * .25); loc(-.012 * h, -.43, 0, t1); this.set('pelvis', t1, pel); const w = loc(-.03 * Math.max(0, h), -.30, 0, t2); this.set('chest', w, che);
    const up = loc(0, .06, 0, t3); this.set('head', up, rel(s.on ? .12 : -.28 * Math.max(0, h - .3)));
    this.k += ((s.on || s.near ? 1 : 0) - this.k) * (1 - Math.exp(-dt * (s.on ? 45 : 14)));
    for (let i = 0; i < 2; i++) { const d = i ? 'R' : 'L', sd = i ? 1 : -1, sh = loc(0, 0, sd * .17, t1).clone(), ang = a; // hand asked for by the pose, or the bar itself
      const free = loc(Math.sin(ang) * .52, Math.cos(ang) * .52, sd * (.2 + .1 * Math.sin(Math.min(ang, 3))), t2).clone(); if (s.hug) free.copy(loc(.3, -.42, sd * .2, t2)); const tg = s.aim ? t3.set(s.aim[0], s.aim[1], z + sd * .2 * (f < 0 ? -1 : 1)) : t3.copy(free); if (s.aim) { t4.copy(sh).sub(tg).normalize().multiplyScalar(.075); tg.add(t4); } free.lerp(tg, s.aim ? this.k : 0);
      const v = free.clone().sub(sh); let L = v.length(); const la = .28, lb = .25; if (L > la + lb - .004) { if (s.on) { /* stretched: the shoulder gives */ sh.addScaledVector(v, Math.min(.16, L - la - lb + .004) / L); v.copy(free).sub(sh); L = Math.min(v.length(), la + lb - .004); v.setLength(L); free.copy(sh).add(v); } else { v.setLength(L = la + lb - .004); free.copy(sh).add(v); } }
      const x = (L * L + la * la - lb * lb) / (2 * L), y = Math.sqrt(Math.max(0, la * la - x * x)), u = v.clone().normalize(), side = t4.set(-.35, -.1, sd * 1).applyQuaternion(R0); side.addScaledVector(u, -side.dot(u)).normalize(); const el = sh.clone().addScaledVector(u, x).addScaledVector(side, y);
      const q1 = new Q4().setFromUnitVectors(DOWN, el.clone().sub(sh).normalize()), q2 = new Q4().setFromUnitVectors(DOWN, free.clone().sub(el).normalize()); this.set('armU' + d, sh, q1); this.set('armL' + d, el, q2); this.set('hand' + d, free, q2);
      const hip = loc(-.012 * h, -.47, sd * .085, t1).clone(), qt = rel(h).multiply(R1.setFromAxisAngle(V(1, 0, 0), -sd * (.03 + .05 * Math.max(0, k - 1)))), kn = V(0, -.39, 0).applyQuaternion(qt).add(hip), qs = rel(h - k), an = V(0, -.39, 0).applyQuaternion(qs).add(kn); this.set('legU' + d, hip, qt); this.set('legL' + d, kn, qs); this.set('foot' + d, an, rel(h - k - .95)); }
    return this.seg;
  }
}
export function puff(st, pos, k = .5) { st.parts.burst({ pos, n: Math.round(6 + 14 * k), shape: 'smoke', col: ['#fff6e6', '#efe4d0', '#e4e2de'], speed: 1.8 + 3.4 * k, up: .35 + .5 * k, size: .07 + .1 * k, life: .35 + .25 * k, grav: .6, drag: 3.6, spread: .1 }); }
