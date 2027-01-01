// A runner's body: 13 points posed from what the runner does. The same pose is used for your own arms and legs and for your brother. r = right, u = up, f = forward.
import * as THREE from 'three'; const V = THREE.Vector3;
export const J = { head: 0, chest: 1, hip: 2, shL: 3, shR: 4, elL: 5, elR: 6, haL: 7, haR: 8, knL: 9, knR: 10, foL: 11, foR: 12 };
const mix = (a, b, k) => a + (b - a) * k, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2;
export const stride = (sp) => 1.5 + sp * .17; // metres for two steps
// two bones from a to b, bent towards h
const t1 = new V(), t2 = new V(), t3 = new V();
function bend(a, b, l1, l2, h, out) { t1.subVectors(b, a); let L = t1.length() || .001; const m = (l1 + l2) * .995; if (L > m) { b.copy(a).addScaledVector(t1, m / L); L = m; } t1.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)); t2.copy(h).addScaledVector(t1, -h.dot(t1)).normalize(); out.copy(a).addScaledVector(t1, x).addScaledVector(t2, y); }
export class Body {
  constructor() { this.l = Array.from({ length: 13 }, () => new V()); this.p = Array.from({ length: 13 }, () => new V()); this.k = {}; this.w = { run: 1, air: 0, wall: 0, slide: 0, vault: 0, climb: 0 }; this.tt = 9; this.ct = 9; this.dip = 0; this.cyc = 0; this.eye = new V(0, 1.62, 0); this.hand = new V(); this.q = new THREE.Quaternion(); this.sway = new V(); this.ly = 0; }
  throw() { this.tt = 0; } catch() { this.ct = 0; } land(v) { this.dip = Math.min(.34, v * .02); }
  // s: {x,y,d,yaw,pitch,mode,side,sp,vy,ph,on,top,rose,fp,calm,wave}
  pose(s, dt) {
    const L = this.l, w = this.w, mode = s.mode === 'run' && !s.on ? 'air' : s.mode; for (const k in w) w[k] += ((k === mode ? 1 : 0) - w[k]) * Math.min(1, dt * (k === 'vault' || k === 'climb' ? 22 : 13)); let W = 0; for (const k in w) W += w[k];
    this.tt += dt; this.ct += dt; this.dip *= Math.exp(-7 * dt); const sp = s.sp, run = cl(sp / 8), st = stride(sp); this.cyc = s.ph / st * TAU; const c = this.cyc, S = Math.sin, C = Math.cos, t = performance.now() / 1000, breathe = S(t * 1.8) * .008;
    const sum = (i, f) => { let r = 0, u = 0, fo = 0; for (const k in w) { if (w[k] < .004) continue; const v = f[k] || f.run; r += v[0] * w[k]; u += v[1] * w[k]; fo += v[2] * w[k]; } L[i].set(r / W, u / W, fo / W); };
    const bob = Math.abs(S(c)) * .05 * run, lean = .1 * run + cl((sp - 9) / 10) * .12, sd = s.side || 0, h = cl(s.top ?? 1, .2, 2.05), a = (k) => S(c + k);
    sum(J.hip, { run: [a(0) * .015, .93 + bob - this.dip, -.02], air: [0, .95, 0], wall: [sd * .1, .95 + bob, 0], slide: [0, .3, .05], vault: [-.1, .98, 0], climb: [0, .92, 0] });
    sum(J.chest, { run: [0, 1.32 + bob - this.dip * 1.15 + breathe, lean], air: [0, 1.34, .1], wall: [-sd * .1, 1.33 + bob, lean], slide: [-.03, .58, -.28], vault: [.05, 1.3, .22], climb: [0, 1.33, .05] });
    sum(J.head, { run: [0, 1.62 + bob * .8 - this.dip * 1.2 + breathe, lean + .07], air: [0, 1.63, .16], wall: [-sd * .17, 1.61 + bob, lean + .06], slide: [-.03, .84, -.24], vault: [.06, 1.58, .3], climb: [0, 1.62, .06] });
    const sh = (k, x) => { const i = k < 0 ? J.shL : J.shR; L[i].copy(L[J.chest]); L[i].x += k * .19; L[i].y += s.fp ? -.06 : .09; L[i].z += x - (s.fp ? .12 : 0); if (s.fp) L[i].x += k * .05; }; sh(-1, a(0) * .07 * run * w.run); sh(1, -a(0) * .07 * run * w.run);
    // feet
    const foot = (k) => { const o = k < 0 ? 0 : Math.PI, g = a(o), lift = Math.max(0, C(c + o)), A = .62 * run, side = k * (.1 - .04 * run); const r = [side, .09 + lift * (.1 + .38 * run) + Math.max(0, -g) * .22 * run, g * A - .05], sit = k > 0;
      sum(k < 0 ? J.foL : J.foR, { run: r, air: [k * .13, sit ? .38 : .16, sit ? .38 : -.42], wall: [sd * (.3 + .02 * k) + k * .04, .12 + lift * .34, g * .58], slide: [k * .1 - .02, sit ? .1 : .22, sit ? 1.02 : .7], vault: [.36 + k * .1, h * .25 + .62, .28 + k * .1], climb: [k * .13, .12 + Math.max(0, S(t * 22 + o)) * .35, .24] }); };
    foot(-1); foot(1);
    // hands
    const up = s.fp ? .01 : 0, hand = (k) => { const o = k < 0 ? Math.PI : 0, g = a(o), near = sd === k; const r = [k * (.25 - .07 * Math.max(0, g) * run), mix(.86, 1.2 + up + g * .17, run) + breathe, mix(.06, .3 + g * .27, run)];
      sum(k < 0 ? J.haL : J.haR, { run: r, air: [k * .42, 1.3 + up + cl(s.vy * .025, -.1, .12), .42], wall: near ? [sd * .47, 1.5, .4 + g * .05] : [k * .5, 1.22 + up + g * .05, .32 + g * .1], slide: k < 0 ? [-.5, .22, -.2] : [.42, .6, .42], vault: [k * .2 - .06, h + .03, .5], climb: [k * .24, h + .03, .36] }); };
    hand(-1); hand(1); const hr = L[J.haR];
    if (s.rose) { const k = 1 - .5 * w.climb - .5 * w.vault; hr.lerp(t3.set(.27, L[J.chest].y + .03 + up + a(0) * .035 * run, .47 + a(0) * .05 * run), .82 * k); }
    if (this.tt < .5) { const q = this.tt / .5, e = q < .25 ? -q * 1.2 : mix(-.3, 1, cl((q - .25) / .25)) * (q > .6 ? 1 - (q - .6) / .4 : 1); t3.set(.2, 1.42 + up + e * .2, .3 + e * .45); hr.lerp(t3, q < .7 ? .95 : (1 - q) * 3); }
    if (this.ct < .45) { const q = this.ct / .45; t3.set(.16, 1.56 + up * .5, .58); hr.lerp(t3, q < .2 ? q * 4.5 : (1 - q) * 1.1); }
    if (s.reach > 0) hr.lerp(t3.set(.2, 1.6, .56), s.reach * .85);
    if (s.wave) { hr.set(.42 + S(t * 7) * .16, 1.86, .12); }
    for (const k of [-1, 1]) { const l = k < 0; bend(L[l ? J.shL : J.shR], L[l ? J.haL : J.haR], .29, .29, t3.set(k * .6, -.7, -.45), L[l ? J.elL : J.elR]); t3.copy(L[J.hip]); t3.x += k * .09; const hp = t2.copy(t3).clone(); bend(hp, L[l ? J.foL : J.foR], .44, .45, new V(k * .08, w.slide > .5 ? .8 : .1, 1), L[l ? J.knL : J.knR]); }
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw); for (let i = 0; i < 13; i++) { const v = L[i]; this.p[i].set(s.x + v.x * cy - v.z * sy, s.y + v.y, -(s.d + v.x * sy + v.z * cy)); } return this;
  }
}
const BONES = [[1, 2, .15], [3, 5, .052], [5, 7, .042], [4, 6, .052], [6, 8, .042], [2, 9, .085], [9, 11, .06], [2, 10, .085], [10, 12, .06], [3, 4, .075]], cyl = new THREE.CylinderGeometry(1, 1, 1, 14), ball = new THREE.SphereGeometry(1, 16, 12), Y = new V(0, 1, 0);
export class Blocks { // the grey test's figure
  constructor(scene, col, skin = '#c9a98c') { this.g = new THREE.Group(); scene.add(this.g); const m = new THREE.MeshStandardMaterial({ color: col, roughness: .85 }), sk = new THREE.MeshStandardMaterial({ color: skin, roughness: .7 }), dk = new THREE.MeshStandardMaterial({ color: '#2b2f38', roughness: .9 }), mk = (g, q) => { const o = new THREE.Mesh(g, q); o.castShadow = true; this.g.add(o); return o; };
    this.b = BONES.map(([a, b, r], i) => ({ a, b, r, o: mk(cyl, i === 2 || i === 4 ? sk : i > 4 && i < 9 ? dk : m), up: i === 0 || i === 9 })); this.j = [[0, .125, sk], [1, .15, m], [2, .145, dk], [3, .07, m], [4, .07, m], [5, .052, m], [6, .052, m], [7, .062, sk], [8, .062, sk], [9, .082, dk], [10, .082, dk], [11, .085, mk], [12, .085, mk]].map(([i, r, q]) => ({ i, r, o: mk(ball, i > 10 ? new THREE.MeshStandardMaterial({ color: '#e9ecef' }) : q) })); }
  fp(on) { for (const x of this.b) if (x.up) x.o.visible = !on; for (const x of this.j) if (x.i < 5 && x.i !== 2) x.o.visible = !on; }
  draw(b) { const p = b.p; for (const x of this.b) { const a = p[x.a], c = p[x.b]; x.o.position.addVectors(a, c).multiplyScalar(.5); t1.subVectors(c, a); const L = t1.length() || .01; x.o.scale.set(x.r, L, x.r); x.o.quaternion.setFromUnitVectors(Y, t1.multiplyScalar(1 / L)); } for (const x of this.j) { x.o.position.copy(p[x.i]); x.o.scale.setScalar(x.r); } }
}
