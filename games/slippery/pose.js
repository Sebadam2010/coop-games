// Every body in the game as 13 points: players, the brother, the crew. Own code; the picture (grey sticks or a real skin) is put on these points.
import * as THREE from 'three'; const V = THREE.Vector3;
export const J = { head: 0, chest: 1, hip: 2, shL: 3, shR: 4, elL: 5, elR: 6, haL: 7, haR: 8, knL: 9, knR: 10, foL: 11, foR: 12 };
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), S = Math.sin, C = Math.cos, t1 = new V(), t2 = new V(), t3 = new V();
function bend(a, b, l1, l2, h, out) { t1.subVectors(b, a); let L = t1.length() || .001; const m = (l1 + l2) * .995; if (L > m) { b.copy(a).addScaledVector(t1, m / L); L = m; } t1.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)); t2.copy(h).addScaledVector(t1, -h.dot(t1)).normalize(); out.copy(a).addScaledVector(t1, x).addScaledVector(t2, y); }
// hands (right, up, forward) and where the elbows go; chest turn, head turn, one-knee
export const FLEX = [
  { n: 'biceps', h: [[-.33, 1.83, .06], [.33, 1.83, .06]], e: [[-1, .25, 0], [1, .25, 0]] },
  { n: 'side', h: [[.16, 1.16, .3], [.2, 1.13, .27]], e: [[-1, -.2, .1], [.4, -.4, -1]], tw: .9 },
  { n: 'most', h: [[-.17, .98, .33], [.17, .98, .33]], e: [[-1, .35, .1], [1, .35, .1]], low: .12, lean: .2 },
  { n: 'lats', h: [[-.23, 1.04, .1], [.23, 1.04, .1]], e: [[-1, .1, .25], [1, .1, .25]] },
  { n: 'archer', h: [[-.72, 1.86, .04], [.3, 1.66, .1]], e: [[-.2, -1, 0], [1, .1, -.2]], tw: -.4, hd: .5 },
  { n: 'whistle', h: [[-.1, .98, -.2], [.1, .98, -.2]], e: [[-1, 0, -.3], [1, 0, -.3]], hd: .9 },
];
export class Pose {
  constructor(big = 1, wide = 1) { this.p = Array.from({ length: 13 }, () => new V()); this.l = Array.from({ length: 13 }, () => new V()); this.big = big; this.wide = wide; this.t = Math.random() * 9; this.s = { lie: 0, duck: 0 }; this.hl = [new V(), new V()]; this.f = null; this.look = 0; this.tw = 0; this.toe = [new V(), new V()]; }
  // o: { x, y, z, yaw, ph, sp, mode, crouch, hands: [Vector3 | null], act, t, flex, kind, ladder, back }
  set(o, dt) {
    this.t += dt; const L = this.l, t = this.t, k = this.big, w = this.wide, sp = o.sp || 0, run = cl(sp / 4.5), go = cl(sp / 1.2), act = o.act || '', q = (a, r, u, f) => L[a].set(r, u, f), em = Math.min(1, dt * 12);
    const fx = o.flex >= 0 ? FLEX[o.flex] : null, sneak = act === 'creep' || act === 'wind' ? 1 : 0, lie = o.mode === 'down' || act === 'slip' ? 1 : 0; this.s.lie += (lie - this.s.lie) * Math.min(1, dt * (lie ? 11 : 5)); const duck = Math.max(o.crouch || 0, sneak * .32, fx?.low || 0); this.s.duck += (duck - this.s.duck) * em; const d = this.s.duck;
    const c = o.ph / (sneak ? .62 : .78 + run * .35) * Math.PI, bob = Math.abs(S(c)) * .035 * go, br = S(t * 1.9) * .006, lean = .03 + run * .1 + d * .3 + (fx?.lean || 0) + sneak * .16;
    q(2, S(c) * .015 * go, .96 - d * .46 + bob, -d * .2); q(1, 0, .96 - d * .5 + .4 + bob + br - d * .04, lean - d * .16); q(0, 0, .96 - d * .52 + .7 + bob + br - d * .08, lean + .05 - d * .1 + (act === 'sulk' ? .1 : 0));
    const tw = (fx?.tw || 0) + S(c) * .1 * go; this.tw += (tw - this.tw) * em; for (const s of [-1, 1]) q(s < 0 ? 3 : 4, s * .19 * w * C(this.tw) + L[1].x, L[1].y + .1, L[1].z - s * .19 * w * S(this.tw));
    for (const s of [-1, 1]) { const i = s < 0 ? 0 : 1, a = c + (i ? Math.PI : 0), st = (sneak ? .24 : .26 + run * .2) * go, lift = Math.max(0, C(a)) * (sneak ? .3 : .1 + run * .22) * go; let fr = s * (.1 * w), fu = .08 + lift, ff = S(a) * st - .02; if (fx) ff *= .55; if (fx?.n === 'side' && i) { ff += .1; fu += .05; } if (act === 'kick' && i) { ff += .35; fu += .12; } q(11 + i, fr, fu, ff); this.toe[i].set(s * .25, -lift * 1.2, 1); }
    // arms that nobody else moves
    const T = [null, null], E = [null, null]; if (fx) { const p = act === 'show' ? S(t * 7) * .03 : S(t * 11) * .006; for (const i of [0, 1]) { T[i] = t3.set(...fx.h[i]).clone(); T[i].x *= w * .95; T[i].y += p - d * .4; E[i] = new V(...fx.e[i]); } }
    else if (act === 'creep') for (const i of [0, 1]) { const s = i ? 1 : -1; T[i] = new V(s * .27 * w, 1.24 + S(c * 1 + i * 3) * .07 - d * .3, .44); E[i] = new V(s, .1, -.1); }
    else if (act === 'wind' || act === 'prank') for (const i of [0, 1]) { const s = i ? 1 : -1, tk = o.kind === 'tickle', g = act === 'prank'; T[i] = tk ? (i ? new V(.12 + S(t * 19) * (g ? .12 : .03), 1.32 + C(t * 23) * (g ? .1 : .03), .58) : new V(-.1, 1.42, .2)) : new V(s * (g ? .05 + Math.abs(C(Math.min(o.t, .9) * 7)) * .3 : .42), 1.4, .46); E[i] = new V(s, -.2, -.1); }
    else if (act === 'flee') for (const i of [0, 1]) { const s = i ? 1 : -1; T[i] = new V(s * (.42 + S(t * 13 + i) * .06), 1.72 + S(t * 15 + i * 2) * .1, .12); E[i] = new V(s, .1, 0); }
    else if (act === 'sulk') for (const i of [0, 1]) { const s = i ? 1 : -1; T[i] = new V(s * .12, 1.68, .13); E[i] = new V(s, .2, .3); }
    else if (act === 'ball') for (const i of [0, 1]) { const s = i ? 1 : -1; T[i] = new V(s * .58 * w, 1.06 + S(c + i * 3) * .1, .1); E[i] = new V(s, .2, -.3); }
    else for (const i of [0, 1]) { const s = i ? 1 : -1; T[i] = new V(s * .25 * w, .84 - d * .2 + Math.abs(S(c)) * .1 * run, -S(c + (i ? Math.PI : 0)) * (.12 + run * .2) * go + .06 + run * .1); E[i] = new V(s * .4, -.1, -1); }
    if (act === 'kick') { const a = .18; q(11, -a, .08, 0); }
    if (o.ladder || o.mode === 'climb') { const g = S(o.ph * 3.2); q(2, 0, .95, .02); q(1, 0, 1.36, .05); q(0, 0, 1.66, .08); for (const i of [0, 1]) { const s = i ? 1 : -1; q(11 + i, s * .12, .12 + Math.max(0, s * g) * .32, .3); T[i] = new V(s * .2, 1.58 - s * g * .2, .34); E[i] = new V(s, -.6, 0); } }
    for (const i of [0, 1]) { const h = this.hl[i]; if (!h.lengthSq()) h.copy(T[i]); h.lerp(T[i], Math.min(1, dt * (act === 'prank' ? 30 : 13))); L[7 + i].copy(h); }
    // push-ups
    const pu = act === 'push'; if (pu) { const u = .5 + .5 * S(t * 3.4), h = .31 + .29 * u, Y = (z) => .11 + (h - .11) * (z + 1.34) / 1.34; q(1, 0, Y(-.1), -.1); q(2, 0, Y(-.5) + .03, -.5); q(0, 0, Y(.2) + .1, .2); for (const i of [0, 1]) { const s = i ? 1 : -1; q(3 + i, s * .19 * w, Y(0), 0); q(7 + i, s * .31 * w, .06, .04); q(11 + i, s * .11 * w, .11, -1.34); this.toe[i].set(0, -1, .25); E[i] = new V(s, .5, -.5); } }
    // lying on the back, legs in the air
    const lq = this.s.lie, cy = C(o.yaw), sy = S(o.yaw), W = (v) => v.set(o.x + (v.x * cy - v.z * sy) * k, o.y + v.y * k, o.z + (-v.x * sy - v.z * cy) * k);
    if (lq > .01) for (let i = 0; i < 13; i++) { const v = L[i], a = -lq * 1.53, y = v.y - .1, z = v.z; v.y = .105 * lq + y * C(a) + z * S(a) * -1 + .1 * (1 - lq); v.z = z * C(a) + y * S(a) + .5 * lq; if (lie && i > 8) { const g = act === 'slip' ? Math.max(0, 1 - (o.t || 0) * 1.1) : .55; v.x *= .55 + g * .4; v.y += (.3 * lq + S(t * 9 + i * 2) * .12) * g; } if (lie && (i === 7 || i === 8)) { v.y += .3; v.x *= 1.5; } v.y = Math.max(.07, v.y); }
    for (let i = 0; i < 13; i++) this.p[i].copy(L[i]); for (const v of this.p) W(v); for (const v of this.toe) v.set(v.x * cy - v.z * sy, v.y, -v.x * sy - v.z * cy).normalize();
    if (o.hands) for (const i of [0, 1]) if (o.hands[i]) this.p[7 + i].copy(o.hands[i]);
    const P = this.p, dir = (x, y, z, out) => out.set(x * cy - z * sy, y, -x * sy - z * cy), h = new V(); for (const i of [0, 1]) { const s = i ? 1 : -1, e = E[i] && !o.hands?.[i] ? dir(...E[i], h) : dir(s * .7, -.75, -.25, h); bend(P[3 + i], P[7 + i], .3 * k, .27 * k, e, P[5 + i]); const hp = t3.copy(P[2]).add(dir(s * .09 * w, -.02, 0, new V())).clone(); bend(hp, P[11 + i], .45 * k, .46 * k, pu ? h.set(0, -1, 0).clone() : lq > .5 ? h.set(0, 1, 0).clone() : dir(s * .25, 0, 1, h).clone(), P[9 + i]); }
    this.headYaw = o.yaw + (fx?.hd || 0); return this;
  }
}
