// The two bodies, pure. Legs run on the PC of the one below, hands on the PC of the one on top: neither ever waits for the other.
import { clamp, hyp, wrap, HX, HZ, KINDS } from './rules.js';
export const WALK = 1.8, SLOW = .85, REACH = 1.3, R0 = .36;
export const mkLegs = (x = 0, z = 6.6) => ({ x, z, vx: 0, vz: 0, h: 0, lx: 0, lz: 0, ux: 0, uz: 0, slip: 0, fall: 0, kneel: 0, step: 0, on: {}, bump: 0 });
// inp: {f,s: -1..1, yaw, slow, lean: -1..1, kneel}; env: {load, bias, walkers}. Returns events: {k:'step'|'slip'|'board'|'fall'|'bump', ...}
export function stepLegs(b, inp, dt, L, env = {}) {
  const ev = [], ld = env.load || 0; b.bump = Math.max(0, b.bump - dt); b.slip = Math.max(0, b.slip - dt); b.kneel += ((inp.kneel && !b.fall ? 1 : 0) - b.kneel) * Math.min(1, dt * 12);
  if (b.fall > 0) { b.fall = Math.max(0, b.fall - dt); inp = { ...inp, f: 0, s: 0, lean: 0 }; if (!b.fall) { b.lx = b.lz = b.ux = b.uz = 0; } }
  const n = hyp(inp.f, inp.s) || 1, sp = (inp.slow || inp.kneel ? SLOW : WALK) * (inp.kneel ? .5 : 1), c = Math.cos(inp.yaw), s = Math.sin(inp.yaw), f = inp.f / Math.max(1, n), r = inp.s / Math.max(1, n);
  const tx = (-s * f + c * r) * sp, tz = (-c * f - s * r) * sp, lim = (b.slip > 0 ? .9 : b.fall ? 5 : 7.5) * dt; let ax = tx - b.vx, az = tz - b.vz; const d = hyp(ax, az); if (d > lim) { ax *= lim / d; az *= lim / d; } b.vx += ax; b.vz += az;
  b.h += wrap(inp.yaw - b.h) * Math.min(1, dt * 14); let x = b.x + b.vx * dt, z = b.z + b.vz * dt;
  for (const o of L.obs) { const dx = x - o.x, dz = z - o.z, q = hyp(dx, dz) || .01, m = o.r + R0; if (q < m) { x = o.x + dx / q * m; z = o.z + dz / q * m; } }
  for (const w of env.walkers || []) { if (w.k === 'dog') continue; const dx = x - w.x, dz = z - w.z, q = hyp(dx, dz) || .01, m = R0 + .28; if (q < m) { x = w.x + dx / q * m; z = w.z + dz / q * m; if (!b.bump) { b.bump = 1.6; ev.push({ k: 'bump', id: w.id }); } } }
  x = clamp(x, -HX + R0, HX - R0); z = clamp(z, -HZ + R0, HZ - R0); const v0 = hyp(b.vx, b.vz), mvx = (x - b.x) / dt, mvz = (z - b.z) / dt; b.x = x; b.z = z; if (hyp(mvx, mvz) < v0 - .01) { b.vx = mvx; b.vz = mvz; }
  // the stack of two: a spring that gets slower and wilder with every prize in the coat
  if (!b.fall) { const w = 5.6 - ld * .07, z2 = 2 * w * (.42 - ld * .008), g = 1 + ld * .05, tl = (inp.lean || 0) * .5 + (env.bias || 0) * .22; b.ux += (-w * w * (b.lx - c * tl) - z2 * b.ux) * dt - ax * g; b.uz += (-w * w * (b.lz + s * tl) - z2 * b.uz) * dt - az * g; b.lx += b.ux * dt; b.lz += b.uz * dt; if (hyp(b.lx, b.lz) > 1) { b.fall = 1.7; b.slip = 0; ev.push({ k: 'fall' }); } }
  const sp1 = hyp(b.vx, b.vz); b.step += sp1 * dt; if (Math.floor(b.step / .62) !== Math.floor((b.step - sp1 * dt) / .62)) ev.push({ k: 'step', v: sp1 });
  L.puddles.forEach((p, i) => { const on = hyp(b.x - p.x, b.z - p.z) < p.r; if (on && !b.on['p' + i] && sp1 > SLOW + .25) { b.slip = .75; const q = 2.6 / (1 + ld * .02); b.ux -= b.vx / sp1 * q; b.uz -= b.vz / sp1 * q; ev.push({ k: 'slip', i }); } b.on['p' + i] = on; });
  L.boards.forEach((p, i) => { const on = hyp(b.x - p.x, b.z - p.z) < p.r; if (on && !b.on['b' + i] && sp1 > .1) ev.push({ k: 'board', i, v: sp1 }); b.on['b' + i] = on; });
  return ev;
}
// Hands live in coat space: o is the offset from the middle of the coat. y is height.
export const mkHand = (side) => ({ side, x: side * .45, z: .1, y: .95, vx: 0, vz: 0, vy: 0 });
export function stepHand(h, to, dt) { for (const k of ['x', 'y', 'z']) { const v = 'v' + k; h[v] += ((to[k] - h[k]) * 1200 - h[v] * 64) * dt; h[k] += h[v] * dt; } return h; }
export const reach = (o, lx, lz) => { const cx = lx * .45, cz = lz * .45, dx = o.x - cx, dz = o.z - cz, d = hyp(dx, dz), m = REACH; return d <= m ? { x: o.x, z: o.z, far: 0 } : { x: cx + dx / d * m, z: cz + dz / d * m, far: d - m }; };
// The prize hangs from the hand and swings with everything the hand does. Swinging too far makes a noise.
export const mkSwing = (x, z) => ({ px: x, pz: z, vx: 0, vz: 0, ax: 0, az: 0, wx: 0, wz: 0, rest: .25, amp: 0 });
export function stepSwing(q, x, z, dt, kind) {
  const vx = (x - q.px) / dt, vz = (z - q.pz) / dt; q.px = x; q.pz = z; const k = Math.min(1, dt * 30), dvx = (vx - q.vx) * k, dvz = (vz - q.vz) * k; q.vx += dvx; q.vz += dvz;
  q.wx += -30 * q.ax * dt - 2.6 * q.wx * dt - dvx * 1.7; q.wz += -30 * q.az * dt - 2.6 * q.wz * dt - dvz * 1.7; q.ax += q.wx * dt; q.az += q.wz * dt; q.amp = hyp(q.ax, q.az); const big = 1.1; if (q.amp > big) { q.ax *= big / q.amp; q.az *= big / q.amp; }
  q.rest = Math.max(0, q.rest - dt); const lim = KINDS[kind].swing; if (q.amp > lim && !q.rest) { q.rest = .5; return Math.min(3, q.amp / lim); } return 0;
}
// A held prize has some weight: the hand follows the mouse a little softly, so that a stutter of the PC is no yank. Small steps, however long the frame was.
export const ease = (a, b, dt) => { const k = 1 - Math.exp(-dt / .09); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; };
export function swing(q, x, z, dt, kind) { const n = Math.max(1, Math.ceil(dt * 120)), x0 = q.px, z0 = q.pz; let m = 0; for (let i = 1; i <= n; i++) m = Math.max(m, stepSwing(q, x0 + (x - x0) * i / n, z0 + (z - z0) * i / n, dt / n, kind)); return m; }
