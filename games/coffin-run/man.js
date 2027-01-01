// Figures made of 13 points and thick lines between them: the same points run, duck and, in a crash, tumble (Body2). Grey test look.
import * as THREE from 'three'; const V = THREE.Vector3, up = new V(0, 1, 0), t1 = new V(), t2 = new V();
export const P = { head: 0, chest: 1, hip: 2, shL: 3, shR: 4, elL: 5, elR: 6, haL: 7, haR: 8, knL: 9, knR: 10, foL: 11, foR: 12 };
const BONES = [[1, 2, .17], [3, 5, .06], [5, 7, .05], [4, 6, .06], [6, 8, .05], [2, 9, .085], [9, 11, .065], [2, 10, .085], [10, 12, .065], [3, 4, .075]];
const geo = new THREE.CylinderGeometry(1, 1, 1, 10), ball = new THREE.SphereGeometry(1, 16, 12);
export class Figure {
  constructor(scene, col = '#999', thin = 1) {
    this.g = new THREE.Group(); scene.add(this.g); this.p = Array.from({ length: 13 }, () => new V()); this.m = new THREE.MeshStandardMaterial({ color: col, roughness: .9 }); this.skin = new THREE.MeshStandardMaterial({ color: '#b9b4ac', roughness: .8 }); this.ph = 0;
    const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; this.g.add(o); return o; }; this.b = BONES.map(([a, b, r]) => ({ a, b, r: r * thin, o: mesh(geo, this.m) })); this.j = [[0, .135, this.skin], [1, .17, this.m], [2, .165, this.m], [7, .06, this.skin], [8, .06, this.skin], [9, .085, this.m], [10, .085, this.m], [11, .085, this.m], [12, .085, this.m], [5, .06, this.m], [6, .06, this.m], [3, .075, this.m], [4, .075, this.m]].map(([i, r, m]) => ({ i, r: i ? r * thin : r, o: mesh(ball, m) }));
    this.eyes = [-1, 1].map((s) => { const o = mesh(ball, new THREE.MeshBasicMaterial({ color: '#111' })); o.scale.setScalar(.022); return { s, o }; });
  }
  show(what) { this.g.visible = what !== 'none'; const arms = what === 'arms'; for (const x of this.b) x.o.visible = !arms || x.a === 5 || x.a === 6; for (const x of this.j) x.o.visible = !arms || x.i === 7 || x.i === 8; for (const e of this.eyes) e.o.visible = !arms; }
  // run: where, which way he looks, how low, how fast; hands = where his hands hold on
  pose({ x, z, yaw, duck = 0, vx = 0, vz = 0 }, dt, hands, fear = 0) {
    const F = t1.set(Math.sin(yaw), 0, -Math.cos(yaw)).clone(), R = t2.set(Math.cos(yaw), 0, Math.sin(yaw)).clone(), v = Math.hypot(vx, vz), D = v > .1 ? new V(vx / v, 0, vz / v) : F, p = this.p, o = this.ph; this.ph += v * dt * (2.15 - Math.min(.7, v * .1)); this.step = Math.floor(this.ph / Math.PI) !== Math.floor(o / Math.PI);
    const bob = Math.abs(Math.sin(this.ph)) * .05 * Math.min(1, v / 2), lean = Math.min(.16, v * .03), q = (i, a, f, r, y) => p[i].set(x, y, z).addScaledVector(F, f).addScaledVector(R, r).addScaledVector(D, a);
    const hy = .93 - duck * .42 + bob; q(2, 0, -duck * .16, 0, hy); q(1, lean, duck * .12, 0, hy + .47 - duck * .12); q(0, lean * 1.3, .03 + duck * .26, 0, hy + .76 - duck * .24); q(3, lean, duck * .12, -.21, hy + .5 - duck * .12); q(4, lean, duck * .12, .21, hy + .5 - duck * .12);
    const st = Math.min(.42, v * .11), leg = (k, f, s, a) => { const c = Math.cos(a), l = Math.max(0, c) * .3 * Math.min(1, v / 2.5); q(f, Math.sin(a) * st, 0, s * .12, .08 + l); p[k].copy(p[f]).add(p[2]).multiplyScalar(.5).addScaledVector(F, .1 + duck * .28 + l * .3).addScaledVector(R, s * .05); p[k].y += .03; }; leg(9, 11, -1, this.ph); leg(10, 12, 1, this.ph + Math.PI);
    const arm = (e, h, sh, s, to) => { if (to) p[h].copy(to); else q(h, 0, .2, s * .28, hy - .05); p[e].copy(p[h]).add(p[sh]).multiplyScalar(.5).addScaledVector(R, s * .1); p[e].y -= .09; }; arm(5, 7, 3, -1, hands?.[0]); arm(6, 8, 4, 1, hands?.[1]); this.look = F; this.draw();
  }
  draw() {
    const p = this.p; for (const { a, b, r, o } of this.b) { t1.subVectors(p[b], p[a]); const l = t1.length() || .01; o.position.copy(p[a]).addScaledVector(t1, .5); o.quaternion.setFromUnitVectors(up, t1.multiplyScalar(1 / l)); o.scale.set(r, l, r); } for (const { i, r, o } of this.j) { o.position.copy(p[i]); o.scale.setScalar(r); }
    const u = t1.subVectors(p[0], p[1]).normalize(), s = t2.subVectors(p[4], p[3]).normalize(), f = new V().crossVectors(u, s).normalize(); if (this.look && f.dot(this.look) < 0 && !this.loose) f.negate(); for (const e of this.eyes) e.o.position.copy(p[0]).addScaledVector(f, .125).addScaledVector(s, e.s * .05).addScaledVector(u, .02);
  }
}
// ---------------------------------------------------------------- tumbling: points that remember where they were, held together by sticks
const SKEL = [[0, 1], [1, 2], [1, 3], [1, 4], [3, 4], [2, 3], [2, 4], [0, 3], [0, 4], [3, 5], [5, 7], [4, 6], [6, 8], [2, 9], [9, 11], [2, 10], [10, 12]], SOFT = [[9, 10, .16], [11, 12, .2], [0, 2, .55], [7, 2, .25], [8, 2, .25], [11, 1, .7], [12, 1, .7]];
class Loose {
  constructor(pts, sticks, soft, r, floor) { this.p = pts.map((p) => p.clone()); this.o = pts.map((p) => p.clone()); this.r = r; this.floor = floor; this.s = sticks.map(([a, b]) => [a, b, Math.max(.02, pts[a].distanceTo(pts[b]))]); this.soft = soft; this.hit = 0; }
  push(v, spin = new V(), rnd = 0) { const c = this.p.reduce((a, p) => a.add(p), new V()).multiplyScalar(1 / this.p.length); this.p.forEach((p, i) => { const w = new V().crossVectors(spin, t1.subVectors(p, c)).add(v); w.x += (Math.random() - .5) * rnd; w.y += (Math.random() - .5) * rnd; w.z += (Math.random() - .5) * rnd; this.o[i].copy(p).addScaledVector(w, -1 / 120); }); return this; }
  step() {
    const d = 1 / 120; for (let i = 0; i < this.p.length; i++) { const p = this.p[i], o = this.o[i]; t1.subVectors(p, o).multiplyScalar(.998); o.copy(p); p.add(t1); p.y -= 11 * d * d; }
    for (let k = 0; k < 7; k++) { for (const [a, b, l] of this.s) { t1.subVectors(this.p[b], this.p[a]); const q = t1.length() || 1e-4; t1.multiplyScalar((q - l) / q * .5); this.p[a].add(t1); this.p[b].sub(t1); } for (const [a, b, l] of this.soft) { t1.subVectors(this.p[b], this.p[a]); const q = t1.length() || 1e-4; if (q < l) { t1.multiplyScalar((q - l) / q * .5); this.p[a].add(t1); this.p[b].sub(t1); } }
      for (let i = 0; i < this.p.length; i++) { const p = this.p[i], o = this.o[i], f = this.floor(p.x, p.z) + this.r; if (p.y < f) { const v = o.y - p.y; if (v > .025) this.hit = Math.max(this.hit, v * 120); p.y = f; o.y = f - Math.max(0, v) * .25 * (k === 0 ? 1 : 0); o.x += (p.x - o.x) * .12; o.z += (p.z - o.z) * .12; } } }
  }
}
const ALL = []; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) ALL.push([a, b]);
export const looseMan = (pts, floor) => new Loose(pts, SKEL, SOFT, .09, floor);
// a box as 8 points; the picture follows their mean place and direction
export class LooseBox { constructor(obj, size, floor) { this.obj = obj; const q = []; obj.updateMatrixWorld(); for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) q.push(new V(x * size[0] / 2, y * size[1] / 2, z * size[2] / 2).applyQuaternion(obj.quaternion).add(obj.position)); this.l = new Loose(q, ALL, [], .02, floor); this.M = new THREE.Matrix4(); }
  draw() { const p = this.l.p, c = p.reduce((a, q) => a.add(q), new V()).multiplyScalar(1 / 8), ax = (f) => p.reduce((a, q, i) => a.addScaledVector(q, f(i) ? 1 : -1), new V()).normalize(), x = ax((i) => i & 4), z = ax((i) => i & 1), y = new V().crossVectors(z, x).normalize(); z.crossVectors(x, y); this.M.makeBasis(x, y, z); this.obj.position.copy(c); this.obj.quaternion.setFromRotationMatrix(this.M); } }
