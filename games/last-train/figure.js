// Real bodies on the 13 points of body.js: every bone is turned so that it lies where the points say. Same way as in Coffin Run (this site).
import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { clone } from 'three/addons/utils/SkeletonUtils.js'; import { living } from './living.js';
const V = THREE.Vector3, Q = THREE.Quaternion, M = new THREE.Matrix4(), Y = new V(0, 1, 0), q0 = new Q(), q1 = new Q(), q2 = new Q(), a0 = new V(), a1 = new V(), FIG = {};
export async function loadFigures() { const ld = new GLTFLoader(); await Promise.all(['man', 'woman'].map(async (n) => { for (let i = 0; ; i++) try { FIG[n] = (await ld.loadAsync(new URL('./mdl/' + n + '.glb', import.meta.url).href)).scene; break; } catch (e) { if (i > 2) throw e; await new Promise((r) => setTimeout(r, 700)); } })); }
const world = (b, q) => { b.parent.getWorldQuaternion(q0).invert(); b.quaternion.copy(q0.multiply(q)); b.updateMatrixWorld(true); };
const aim = (b, dir) => { b.getWorldQuaternion(q1); a0.copy(Y).applyQuaternion(q1); q2.setFromUnitVectors(a0, a1.copy(dir).normalize()); world(b, q2.multiply(q1)); };
const pos = (b, v = new V()) => v.setFromMatrixPosition(b.matrixWorld);
// The models have no finger bones. Where the fingers begin, which way they point and which way the palm looks is measured once; the shader bends them.
function hands(geo, B, u) { const p = geo.attributes.position, v = new V(); ['Left', 'Right'].forEach((s, i) => { const o = pos(B[s + 'Hand']), d = o.clone().sub(pos(B[s + 'ForeArm'])).normalize(), l = []; for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); const q = v.clone().sub(o), a = q.dot(d); if (a > .03 && a < .3 && q.addScaledVector(d, -a).length() < .12) l.push([v.clone(), a]); } let end = .1; for (const [, a] of l) end = Math.max(end, a); const pts = l.filter(([, a]) => a > end * .5).map(([q]) => q), c = pts.reduce((t, q) => t.add(q), new V()).multiplyScalar(1 / (pts.length || 1)); d.copy(c).sub(o).normalize(); let n = new V(0, -1, 0), best = 1e9; const e1 = new V().crossVectors(d, Math.abs(d.y) > .8 ? new V(0, 0, 1) : Y).normalize(), e2 = new V().crossVectors(d, e1); for (let a = 0; a < 48; a++) { const w = a / 48 * Math.PI, t = e1.clone().multiplyScalar(Math.cos(w)).addScaledVector(e2, Math.sin(w)); let r = 0; for (const q of pts) r += Math.pow(a0.copy(q).sub(c).dot(t), 2); if (r < best) { best = r; n = t; } } const body = new V(o.x > 0 ? -1 : 1, -1, 0); if (n.dot(body) < 0) n.negate(); u['hO' + i].value.copy(o).addScaledVector(d, end * .48); u['hD' + i].value.copy(d); u['hN' + i].value.copy(n); }); }
export class Figure {
  constructor(scene, kind, { coat = null, own = false } = {}) {
    this.g = new THREE.Group(); const s = this.s = clone(FIG[kind]); this.B = {}; this.own = own; s.traverse((o) => { if (o.isBone) this.B[o.name] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; const m = living(o.material, kind); m.metalness = 0; m.metalnessMap = m.roughnessMap = null; m.roughness = .82; if (coat) { m.userData.u.coatOn.value = 1; m.userData.u.coat.value.set(coat); } m.userData.u.own.value = own ? 1 : 0; o.material = m; this.u = m.userData.u; this.geo = o.geometry; } });
    this.g.add(s); scene.add(this.g); this.rest = new Map(Object.values(this.B).map((b) => [b, [b.position.clone(), b.quaternion.clone()]])); this.g.updateMatrixWorld(true); hands(this.geo, this.B, this.u); this.hand = new V(); this.hq = new Q(); this.bl = 2;
  }
  fp() {}
  draw(body, o = {}) {
    const p = body.p, B = this.B; for (const [b, [t, q]] of this.rest) { b.position.copy(t); b.quaternion.copy(q); } this.g.updateMatrixWorld(true);
    const basis = (up, left) => { const u = up.clone().normalize(), f = new V().crossVectors(left, u).normalize(), l = new V().crossVectors(u, f); return new Q().setFromRotationMatrix(M.makeBasis(l, u, f)); }, sub = (a, b) => new V().subVectors(p[a], p[b]), torso = sub(1, 2), shl = sub(3, 4);
    const hl = shl.clone(); hl.y = 0; B.Hips.parent.worldToLocal(a0.copy(p[2])); B.Hips.position.copy(a0); world(B.Hips, basis(torso, hl)); const t = basis(torso, shl); world(B.Spine02, t); world(B.Spine01, t); aim(B.neck, sub(0, 1));
    if (o.look) { B.Head.getWorldQuaternion(q1); const d = o.look.clone().sub(pos(B.Head)).normalize(); const want = basis(Y.clone().addScaledVector(d, -d.y * .6), new V().crossVectors(Y, d)); world(B.Head, q1.slerp(want, .75)); }
    for (const [s, i] of [['Left', 0], ['Right', 1]]) {
      if (this.own) { const A = pos(B[s + 'Arm']), d = p[3 + i].clone().sub(A); B[s + 'Shoulder'].parent.worldToLocal(a0.copy(pos(B[s + 'Shoulder'])).add(d)); B[s + 'Shoulder'].position.copy(a0); B[s + 'Shoulder'].updateMatrixWorld(true); }
      aim(B[s + 'Arm'], sub(5 + i, 3 + i)); aim(B[s + 'ForeArm'], p[7 + i].clone().sub(pos(B[s + 'ForeArm']))); const dir = sub(7 + i, 5 + i).normalize(); if (o.flat?.[i]) dir.lerp(o.flat[i], .75); aim(B[s + 'Hand'], dir);
      aim(B[s + 'UpLeg'], p[9 + i].clone().sub(pos(B[s + 'UpLeg']))); aim(B[s + 'Leg'], p[11 + i].clone().sub(pos(B[s + 'Leg']))); const f = body.toe?.[i]; if (f) aim(B[s + 'Foot'], f); }
    const cu = o.curl || [.5, .5]; for (const i of [0, 1]) this.u['hC' + i].value += (cu[i] - this.u['hC' + i].value) * .2;
    if (this.own) B.Head.scale.setScalar(.0001); this.g.updateMatrixWorld(true); pos(B.RightHand, this.hand); B.RightHand.getWorldQuaternion(this.hq); this.hand.addScaledVector(a0.copy(Y).applyQuaternion(this.hq), .075);
    this.bl -= o.dt || .016; if (this.bl < -.14) this.bl = 1.5 + Math.random() * 3; this.u.blink.value = this.bl < 0 ? Math.sin(-this.bl / .14 * Math.PI) : 0; if (o.jaw != null) this.u.jaw.value = o.jaw;
  }
}
