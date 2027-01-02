// The soap once it is out of the hands: real rigid bodies (Rapier) between the walls of the course. Runs in the browser and in node.
import R from '../../vendor/rapier.js'; import { wetAt } from './course.js';
export const ready = () => R.init(); export const SIZE = [.145, .05, .092]; // length, height, width of a new bar
export const scale = (m) => .55 + .45 * m; // what is left of it
export class Phys {
  constructor(B) { const w = this.w = new R.World({ x: 0, y: -9.81, z: 0 }); w.timestep = 1 / 120; this.B = B; this.c = B.map((b) => w.createCollider(R.ColliderDesc.cuboid(...[0, 1, 2].map((i) => (b.b[i] - b.a[i]) / 2)).setTranslation(...[0, 1, 2].map((i) => (b.b[i] + b.a[i]) / 2)).setFriction(1).setFrictionCombineRule(R.CoefficientCombineRule.Multiply).setRestitution(.3)));
    this.s = [0, 1].map(() => { const b = w.createRigidBody(R.RigidBodyDesc.dynamic().setCcdEnabled(true).setAngularDamping(.5).setLinearDamping(.03).setEnabled(false)); return { b, col: null, m: 0, on: false }; }); this.s.forEach((_, i) => this.mass(i, 1));
    this.men = [0, 1, 2].map(() => { const b = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -20, 0)); w.createCollider(R.ColliderDesc.capsule(.5, .24).setTranslation(0, .76, 0).setFriction(.3).setRestitution(.2), b); return b; }); }
  mass(i, m) { const s = this.s[i]; if (Math.abs(s.m - m) < .015) return; s.m = m; if (s.col) this.w.removeCollider(s.col, false); const k = scale(m), r = .012 * k; s.col = this.w.createCollider(R.ColliderDesc.roundCuboid(SIZE[0] / 2 * k - r, SIZE[1] / 2 * k - r, SIZE[2] / 2 * k - r, r).setDensity(900).setFriction(.1).setFrictionCombineRule(R.CoefficientCombineRule.Multiply).setRestitution(.42), s.b); }
  free(i, p, v, q = [0, 0, 0, 1], w = [0, 0, 0]) { const s = this.s[i]; s.on = true; s.b.setEnabled(true); s.b.setTranslation({ x: p[0], y: p[1], z: p[2] }, true); s.b.setLinvel({ x: v[0], y: v[1], z: v[2] }, true); s.b.setRotation({ x: q[0], y: q[1], z: q[2], w: q[3] }, true); s.b.setAngvel({ x: w[0], y: w[1], z: w[2] }, true); }
  take(i) { const s = this.s[i]; s.on = false; s.b.setEnabled(false); }
  vel(i, v) { this.s[i].b.setLinvel({ x: v[0], y: v[1], z: v[2] }, true); } spin(i, w) { this.s[i].b.setAngvel({ x: w[0], y: w[1], z: w[2] }, true); }
  get(i) { const b = this.s[i].b, p = b.translation(), v = b.linvel(), q = b.rotation(), w = b.angvel(); return { p: [p.x, p.y, p.z], v: [v.x, v.y, v.z], q: [q.x, q.y, q.z, q.w], w: [w.x, w.y, w.z] }; }
  man(k, x, y, z) { this.men[k].setNextKinematicTranslation({ x, y, z }); }
  gate(open) { const g = this.B.gate, i = this.B.indexOf(g); this.c[i].setTranslation({ x: open * 1.92, y: 1.25, z: -27.15 }); g.a[0] = -1 + open * 1.92; g.b[0] = 1 + open * 1.92; }
  step(slick = 1) { for (const s of this.s) if (s.on) { const p = s.b.translation(); s.col.setFriction((wetAt(p.x, p.y, p.z) ? .035 : p.z < -30.5 && p.z > -35.9 && p.y < 3.15 ? .03 : .115) / slick); } this.w.step(); }
}
// speed that carries a thing from p to q in T seconds
export const lob = (p, q, T) => [(q[0] - p[0]) / T, (q[1] - p[1]) / T + 4.905 * T, (q[2] - p[2]) / T];
