// The floppy man in a golf ball helmet. His middle follows the flight; arms and legs are points on soft springs that lag, fling out and settle.
import * as THREE from 'three';
const V = THREE.Vector3, Q = THREE.Quaternion, S = 1.12, UP = new V(0, 1, 0), t1 = new V(), t2 = new V(), t3 = new V(), q1 = new Q(), cl = (v, a, b) => Math.max(a, Math.min(b, v));
let dimple; const dimples = () => { if (dimple) return dimple; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 12; j++) for (let i = 0; i < 24; i++) { const x = (i + (j % 2) / 2) * 256 / 24, y = (j + .5) * 256 / 12, r = g.createRadialGradient(x, y, 1, x, y, 5); r.addColorStop(0, '#777'); r.addColorStop(1, '#fff'); g.fillStyle = r; g.beginPath(); g.ellipse(x, y, 4.2, 8, 0, 0, 7); g.fill(); } dimple = new THREE.CanvasTexture(c); return dimple; };
// side, height along the back, front
const P = {
  spread: { h: [.78, .72, .02], e: [.52, .5, -.04], k: [.3, -.62, .06], f: [.44, -1.08, -.16] },
  tuck: { h: [.17, -.12, .52], e: [.42, .12, .26], k: [.2, .02, .5], f: [.14, -.34, .4] },
  kick: { h: [.22, 1.02, .1], e: [.28, .68, .04], k: [.13, -.6, .02], f: [.1, -1.1, 0] },
  stand: { h: [.42, -.12, .2], e: [.46, .16, -.02], k: [.16, -.6, .1], f: [.18, -1.08, 0] },
  crouch: { h: [.3, -.2, .5], e: [.5, .1, .18], k: [.28, -.3, .42], f: [.24, -.66, .02] },
  limp: { h: [.72, .34, .06], e: [.48, .3, .02], k: [.26, -.58, .1], f: [.36, -1, .02] },
  club: { h: [.1, -.02, .62], e: [.36, .14, .3], k: [.24, -.56, .16], f: [.3, -1.08, 0] },
  cheer: { h: [.5, 1.05, .1], e: [.5, .62, 0], k: [.16, -.6, .1], f: [.2, -1.08, 0] },
};
const LEN = { e: .34, h: .34, k: .5, f: .5 }, ROOT = { e: [.27, .4, 0], k: [.14, -.18, 0] };
export class Man {
  constructor(scene, col, { ghost = false } = {}) {
    this.g = new THREE.Group(); scene.add(this.g); this.pos = new V(); this.vel = new V(); this.q = new Q(); this.w = new V(); this.limp = 0; this.pose = 'crouch'; this.yaw = 0; this.sq = 0; this.kickT = 0; this.t = Math.random() * 9;
    const M = (c, r = .75, o = {}) => ghost ? (this.gm ??= new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .3, depthWrite: false })) : new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
    const skin = M('#eeb48c'), shirt = M(col), dark = M('#2c3550'), shoe = M('#ffffff', .5), sole = M(col), white = M('#fdfdf8', .32, { bumpMap: dimples(), bumpScale: 2.2 }), add = (geo, mat, p) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !ghost; m.receiveShadow = !ghost; (p || this.g).add(m); return m; };
    this.body = new THREE.Group(); this.g.add(this.body); const tor = add(new THREE.CapsuleGeometry(.235, .3, 6, 16), shirt, this.body); tor.position.y = .22; tor.scale.set(1.12, 1, .84); const pel = add(new THREE.SphereGeometry(.235, 16, 12), dark, this.body); pel.position.y = -.12; pel.scale.set(1.06, .9, .9);
    const belt = add(new THREE.TorusGeometry(.235, .035, 6, 20), M('#ffcf3f'), this.body); belt.rotation.x = Math.PI / 2; belt.position.y = .02; belt.scale.set(1.04, .86, 1); const num = add(new THREE.CircleGeometry(.12, 20), M('#ffffff'), this.body); num.position.set(0, .34, -.215); num.rotation.y = Math.PI;
    this.head = new THREE.Group(); this.g.add(this.head); const face = add(new THREE.SphereGeometry(.21, 20, 16), skin, this.head); face.position.set(0, -.02, .05); const hel = add(new THREE.SphereGeometry(.3, 28, 20, 0, 6.2832, 0, 1.75), white, this.head); hel.rotation.x = -.42; hel.position.y = .02; const rim = add(new THREE.TorusGeometry(.292, .028, 8, 30), M(col), this.head); rim.rotation.x = Math.PI / 2 - .42; rim.position.set(0, -.03, -.02);
    for (const s of [-1, 1]) { const e = add(new THREE.SphereGeometry(.075, 14, 10), M('#ffffff', .2), this.head); e.position.set(s * .085, 0, .225); const p = add(new THREE.SphereGeometry(.036, 10, 8), M('#15151c', .2), this.head); p.position.set(s * .085, -.005, .287); } const nose = add(new THREE.SphereGeometry(.05, 10, 8), M('#e59a78'), this.head); nose.position.set(0, -.075, .275); this.mouth = add(new THREE.SphereGeometry(.07, 12, 8), M('#7a2028'), this.head); this.mouth.position.set(0, -.15, .2); this.mouth.scale.set(1, .5, .5);
    this.L = []; const cyl = (a, b) => new THREE.CapsuleGeometry(a, 1, 4, 10); // stretched between two points
    for (const s of [-1, 1]) { const l = { s, pt: {}, m: {} }; for (const k of 'ehkf') { const p = P.crouch[k]; l.pt[k] = { x: new V(p[0] * s, p[1], p[2]), v: new V() }; } l.m.e = add(cyl(.085), shirt); l.m.h = add(cyl(.068), skin); l.m.k = add(cyl(.115), dark); l.m.f = add(cyl(.078), skin); l.hand = add(new THREE.SphereGeometry(.105, 12, 10), M('#ffffff', .6)); l.foot = new THREE.Group(); this.g.add(l.foot); const sh = add(new THREE.CapsuleGeometry(.1, .16, 4, 10), shoe, l.foot); sh.rotation.x = Math.PI / 2; sh.position.set(0, -.03, .07); const so = add(new THREE.BoxGeometry(.2, .05, .36), sole, l.foot); so.position.set(0, -.12, .07); this.L.push(l); }
    this.old = new V();
  }
  set visible(v) { this.g.visible = v; } get visible() { return this.g.visible; }
  bump(v, k = 1) { this.limp = Math.min(.7, .28 + v * .02); this.w.add(t1.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(cl(v * .9 * k, 2, 16))); this.sq = Math.min(1, v / 18); this.scream = .5; }
  // pose: spread tuck kick limp | stand crouch club cheer (feet on the ground, looks along yaw)
  update(dt, pos, vel, pose, yaw = this.yaw) {
    dt = Math.min(dt, .05); if (dt <= 0) return; this.t += dt; this.kickT -= dt; this.limp = Math.max(0, this.limp - dt); this.sq = Math.max(0, this.sq - dt * 4); this.scream = Math.max(0, (this.scream || 0) - dt); const jump = this.pos.distanceTo(pos) > 6; const dv = t3.subVectors(vel, this.vel); if (jump) dv.set(0, 0, 0); this.pos.copy(pos); this.vel.copy(vel); this.yaw = yaw; const ground = ['stand', 'crouch', 'club', 'cheer'].includes(pose), sp = vel.length();
    if (this.kickT > 0 && pose === 'spread') pose = 'kick'; const T = P[this.limp > .12 && pose === 'spread' ? 'limp' : pose];
    // ---- which way the middle points ----
    if (ground) { q1.setFromAxisAngle(UP, yaw); this.q.slerp(q1, 1 - Math.exp(-dt * 14)); this.w.multiplyScalar(Math.exp(-dt * 9)); }
    else if (pose === 'tuck') { t1.crossVectors(UP, vel); if (t1.lengthSq() > .01) this.w.lerp(t1.normalize().multiplyScalar(cl(sp * .95, 2, 17)), 1 - Math.exp(-dt * 8)); else this.w.multiplyScalar(Math.exp(-dt * 6)); }
    else { this.w.multiplyScalar(Math.exp(-dt * (this.limp > .1 ? .8 : 4))); if (this.limp < .25) { // like a skydiver: head first, belly down
        const h = Math.hypot(vel.x, vel.z), ya = h > .8 ? Math.atan2(vel.x, vel.z) : this.fy ?? yaw; this.fy = ya; q1.setFromAxisAngle(UP, ya); const pitch = pose === 'limp' ? Math.PI / 2 : cl(Math.PI / 2 - Math.atan2(vel.y, Math.max(3, h)) * .75, .5, 2.4); q1.multiply(new Q().setFromAxisAngle(t1.set(1, 0, 0), pitch)); this.q.slerp(q1, 1 - Math.exp(-dt * (pose === 'kick' ? 16 : 6.5))); } }
    const wl = this.w.length(); if (wl > .01) this.q.premultiply(q1.setFromAxisAngle(t1.copy(this.w).divideScalar(wl), wl * dt)); this.q.normalize();
    // ---- arms and legs ----
    const kk = this.limp > 0 ? 45 : pose === 'tuck' ? 420 : pose === 'kick' ? 520 : 190, cc = this.limp > 0 ? 5 : 15, n = Math.ceil(dt * 200), h = dt / n; dv.clampLength(0, 16).multiplyScalar(.55); const fl = ground ? 0 : Math.min(1, sp / 16);
    for (const l of this.L) for (const k of 'ehkf') { const p = l.pt[k], a = T[k], end = k === 'h' || k === 'f'; if (jump) p.v.set(0, 0, 0); else p.v.addScaledVector(dv, end ? -.8 : -.4); t1.set(a[0] * l.s, a[1], a[2]); if (!ground && pose === 'spread' && end) { t1.y += Math.sin(this.t * 13 + l.s + (k === 'h' ? 0 : 2)) * .07 * fl; t1.z += Math.cos(this.t * 11 + l.s * 2) * .13 * fl; } if (pose === 'crouch' || pose === 'stand') t1.y += Math.sin(this.t * 2.6) * .02 * (end ? 0 : 1); t1.multiplyScalar(S).applyQuaternion(this.q); for (let i = 0; i < n; i++) { p.v.addScaledVector(t2.subVectors(t1, p.x), kk * h).multiplyScalar(Math.exp(-cc * h)); p.x.addScaledVector(p.v, h); } p.x.clampLength(0, 1.75); }
    this.draw(pose); }
  draw(pose) { this.g.position.copy(this.pos); const s = 1 - this.sq * .22; this.g.scale.set(2 - s, s, 2 - s); this.body.quaternion.copy(this.q); this.body.scale.setScalar(S);
    this.head.position.set(0, .74 * S, .03).applyQuaternion(this.q); this.head.quaternion.copy(this.q); this.head.scale.setScalar(S); if (pose === 'spread' || pose === 'kick' || pose === 'limp') this.head.quaternion.multiply(q1.setFromAxisAngle(t1.set(1, 0, 0), -.95)); else if (pose === 'tuck') { this.head.position.set(0, .56 * S, .2).applyQuaternion(this.q); this.head.quaternion.multiply(q1.setFromAxisAngle(t1.set(1, 0, 0), .5)); } const o = this.scream > 0 ? 1.7 : pose === 'spread' ? 1.05 : .45; this.mouth.scale.y += (o - this.mouth.scale.y) * .3;
    for (const l of this.L) { const seg = (m, a, b, len) => { t1.subVectors(b, a); const d = t1.length() || .01; if (d > len) { b.copy(a).addScaledVector(t1, len / d); t1.multiplyScalar(len / d); } m.position.copy(a).addScaledVector(t1, .5); m.quaternion.setFromUnitVectors(UP, t2.copy(t1).normalize()); m.scale.set(S, Math.max(.05, t1.length()) * .86, S); return b; };
      const A = new V(...ROOT.e).multiplyScalar(S), B = new V(...ROOT.k).multiplyScalar(S); A.x *= l.s; B.x *= l.s; A.applyQuaternion(this.q); B.applyQuaternion(this.q); const e = seg(l.m.e, A, l.pt.e.x.clone(), LEN.e * S), hd = seg(l.m.h, e, l.pt.h.x.clone(), LEN.h * S), k = seg(l.m.k, B, l.pt.k.x.clone(), LEN.k * S), f = seg(l.m.f, k, l.pt.f.x.clone(), LEN.f * S); l.hand.position.copy(hd); l.hand.scale.setScalar(S); l.foot.position.copy(f); l.foot.quaternion.copy(this.q); if (pose === 'spread' || pose === 'kick') l.foot.quaternion.multiply(q1.setFromAxisAngle(t1.set(1, 0, 0), .9)); l.foot.scale.setScalar(S); if (l.s === 1) this.hand = hd; } }
}
export const FEET = 1.25 * 1.0;
