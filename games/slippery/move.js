// One body that walks, climbs the ladder, slips and falls. Pure. yaw 0 looks along -z, + turns left.
import { wetAt, LADDER } from './course.js';
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = .28, UP = .36;
export const WALK = 2.9, RUN = 4.7, DOWN = 1.5;
export const walker = (x, y, z) => ({ x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: -.1, on: true, mode: 'walk', t: 0, ph: 0, crouch: 0, eyeY: y, ev: [] });
export const fwd = (yaw) => [-Math.sin(yaw), 0, -Math.cos(yaw)], right = (yaw) => [Math.cos(yaw), 0, -Math.sin(yaw)];
function ground(B, x, z, y) { let g = -50; for (const b of B) if (!b.off && b.b[1] <= y + UP && b.b[1] > g && x > b.a[0] - .12 && x < b.b[0] + .12 && z > b.a[2] - .12 && z < b.b[2] + .12) g = b.b[1]; return g; }
function push(B, p) { for (const b of B) { if (b.off || b.b[1] <= p.y + UP || b.a[1] >= p.y + 1.7) continue; const cx = cl(p.x, b.a[0], b.b[0]), cz = cl(p.z, b.a[2], b.b[2]); let dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d >= R) continue;
  if (d < 1e-6) { const s = [[p.x - b.a[0], -1, 0], [b.b[0] - p.x, 1, 0], [p.z - b.a[2], 0, -1], [b.b[2] - p.z, 0, 1]].sort((a, c) => a[0] - c[0])[0]; p.x += s[1] * (s[0] + R); p.z += s[2] * (s[0] + R); dx = s[1]; dz = s[2]; } else { dx /= d; dz /= d; p.x = cx + dx * R; p.z = cz + dz * R; }
  const n = p.vx * dx + p.vz * dz; if (n < 0) { p.vx -= n * dx; p.vz -= n * dz; } } }
// i: { f, s, run, free (both hands empty) }
export function step(p, i, dt, B) {
  p.t += dt; const F = fwd(p.yaw), Ri = right(p.yaw); let wx = F[0] * i.f + Ri[0] * i.s, wz = F[2] * i.f + Ri[2] * i.s; const l = Math.hypot(wx, wz); if (l > 1) { wx /= l; wz /= l; }
  if (p.mode === 'down') { const k = Math.exp(-2.2 * dt); p.vx *= k; p.vz *= k; if (p.t > DOWN) { p.mode = 'walk'; p.ev.push({ k: 'up' }); } wx = wz = 0; }
  if (p.mode === 'climb') { const L = LADDER, v = (i.f > 0 ? 1.75 : i.f < 0 ? -2.3 : 0) * (i.free ? 1 : 0); p.x += (L.x - p.x) * Math.min(1, dt * 9); p.z += (L.z + .42 - p.z) * Math.min(1, dt * 9); p.y += v * dt; p.ph += Math.abs(v) * dt; p.vx = p.vz = p.vy = 0; p.on = true;
    if (!i.free) { p.mode = 'walk'; p.on = false; } else if (p.y <= L.y0) { p.y = L.y0; if (i.f < 0) { p.mode = 'walk'; p.z = L.z + .55; } } else if (p.y >= L.y1 - .05) { p.y = L.y1; p.z = L.z - .5; p.mode = 'walk'; p.ev.push({ k: 'top' }); }
    p.eyeY += (p.y - p.eyeY) * Math.min(1, dt * 14); return; }
  const wet = p.on && wetAt(p.x, p.y, p.z), V = (i.run ? RUN : WALK) * (i.f < 0 ? .78 : 1) * (1 - p.crouch * .45), acc = p.mode === 'down' ? 0 : p.on ? (wet ? 7 : i.free ? 15 : 9) : 3, dx = wx * V - p.vx, dz = wz * V - p.vz, d = Math.hypot(dx, dz), m = Math.min(d, acc * dt); if (d > 1e-6) { p.vx += dx / d * m; p.vz += dz / d * m; }
  const ox = p.x, oz = p.z, bx = p.vx, bz = p.vz; p.x += p.vx * dt; p.z += p.vz * dt; push(B, p); push(B, p); { const hit = Math.hypot(p.vx - bx, p.vz - bz); if (hit > 1.3 && p.t - (p.bt ?? -9) > .5) { p.bt = p.t; p.ev.push({ k: 'bump', v: hit }); } } const sp = Math.hypot(p.x - ox, p.z - oz); const was = p.ph; if (p.on) p.ph += sp; if (p.on && Math.floor(p.ph / .78) !== Math.floor(was / .78)) p.ev.push({ k: 'step', wet, v: sp / dt });
  const g = ground(B, p.x, p.z, p.y); if (p.on) { if (g > p.y - .4) { if (Math.abs(g - p.y) > .05) p.ev.push({ k: 'stair', h: g - p.y }); p.y = g; p.vy = 0; } else p.on = false; }
  if (!p.on) { p.vy -= 13 * dt; p.y += p.vy * dt; if (p.y <= g && p.vy <= 0) { p.y = g; p.on = true; p.ev.push({ k: 'land', v: -p.vy }); p.vy = 0; } }
  // the ladder takes whoever walks at it with empty hands
  const L = LADDER; if (p.mode === 'walk' && i.free && Math.abs(p.x - L.x) < .5) { const look = F[2]; if (i.f > 0 && look < -.4 && p.z < L.z + .68 && p.z > L.z && p.y < L.y0 + .3 && p.y > L.y0 - .3) { p.mode = 'climb'; p.y = L.y0 + .02; p.ev.push({ k: 'ladder' }); } else if (!p.on && p.z > L.z && p.z < L.z + .8 && p.y > L.y0 + 1.2 && p.y < L.y1) { p.mode = 'climb'; p.on = true; p.ev.push({ k: 'ladder' }); } }
  p.eyeY += (p.y - p.eyeY) * Math.min(1, dt * (p.on ? 13 : 30));
}
export const tumble = (p) => { if (p.mode === 'down') return false; p.mode = 'down'; p.t = 0; p.on = true; p.ev.push({ k: 'fall' }); return true; };
