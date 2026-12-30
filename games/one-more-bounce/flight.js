// Pure geometry and flight. No DOM, no three.js: node and both pages run exactly this.
// Solids: { k:'box'|'cyl'|'cap'|'sph', c:[x,y,z], h:[half sizes] (box) | r, hh (cyl, cap: along the local y axis) | r (sph), m: 3x3 rotation }
// A path is a list of arcs, so it is tiny and exact: { a:[[t, x,y,z, vx,vy,vz, ax,ay,az], ...], c:[{t,id,p,n,v}], T, end:'ground'|'out', land:[x,z] }
export const G = 7, BR = .4, EPS = 1e-6, YARD = { x: 12, z0: -8, z1: 8 };
const H = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c), cos = Math.cos, sin = Math.sin;
export const rot = (yaw = 0, pitch = 0, roll = 0) => { const a = cos(yaw), b = sin(yaw), c = cos(pitch), d = sin(pitch), e = cos(roll), f = sin(roll); // R = Ry * Rx * Rz, rows
  return [a * e + b * d * f, -a * f + b * d * e, b * c, c * f, c * e, -d, -b * e + a * d * f, b * f + a * d * e, a * c]; };
// Distance from a point to the skin of a solid; writes the outward normal into N.
export const N = [0, 1, 0];
export function dist(s, x, y, z) { const m = s.m, X = x - s.c[0], Y = y - s.c[1], Z = z - s.c[2]; if (s.k === 'sph') { const l = H(X, Y, Z) || EPS; N[0] = X / l; N[1] = Y / l; N[2] = Z / l; return l - s.r; }
  let a = X, b = Y, c = Z; if (m) { a = m[0] * X + m[3] * Y + m[6] * Z; b = m[1] * X + m[4] * Y + m[7] * Z; c = m[2] * X + m[5] * Y + m[8] * Z; } let n0, n1, n2, d;
  if (s.k === 'cap') { const q = Math.max(-s.hh, Math.min(s.hh, b)), l = H(a, b - q, c) || EPS; n0 = a / l; n1 = (b - q) / l; n2 = c / l; d = l - s.r; }
  else if (s.k === 'cyl') { const l = H(a, c) || EPS, u = l - s.r, w = Math.abs(b) - s.hh, sb = b < 0 ? -1 : 1; if (u > 0 && w > 0) { d = H(u, w); n0 = a / l * u / d; n2 = c / l * u / d; n1 = sb * w / d; } else if (u > w) { d = u; n0 = a / l; n1 = 0; n2 = c / l; } else { d = w; n0 = 0; n1 = sb; n2 = 0; } }
  else { const u = Math.abs(a) - s.h[0], v = Math.abs(b) - s.h[1], w = Math.abs(c) - s.h[2], su = a < 0 ? -1 : 1, sv = b < 0 ? -1 : 1, sw = c < 0 ? -1 : 1; if (u > 0 || v > 0 || w > 0) { const U = Math.max(u, 0), V = Math.max(v, 0), W = Math.max(w, 0); d = H(U, V, W); n0 = su * U / d; n1 = sv * V / d; n2 = sw * W / d; } else if (u > v && u > w) { d = u; n0 = su; n1 = n2 = 0; } else if (v > w) { d = v; n1 = sv; n0 = n2 = 0; } else { d = w; n2 = sw; n0 = n1 = 0; } }
  if (m) { N[0] = m[0] * n0 + m[1] * n1 + m[2] * n2; N[1] = m[3] * n0 + m[4] * n1 + m[5] * n2; N[2] = m[6] * n0 + m[7] * n1 + m[8] * n2; } else { N[0] = n0; N[1] = n1; N[2] = n2; } return d; }
const reach = (s) => s.k === 'sph' ? s.r : s.k === 'box' ? H(...s.h) : H(s.r, s.hh) + (s.k === 'cap' ? s.r : 0);
export const bound = (t) => { let x = 0, y = 0, z = 0; for (const s of t.s) { x += s.c[0]; y += s.c[1]; z += s.c[2]; } const n = t.s.length, c = [x / n, y / n, z / n]; let r = 0; for (const s of t.s) r = Math.max(r, H(s.c[0] - c[0], s.c[1] - c[1], s.c[2] - c[2]) + reach(s)); t.b = [...c, r]; return t; };
// Nearest thing to a point within `lim`: { id, d } and N. World = list of things { id, s:[solids], b, e (bounce), up?, roll? }
function near(W, x, y, z, lim) { let best = null, bd = lim, n0 = 0, n1 = 1, n2 = 0; for (const t of W) { const b = t.b; if (H(x - b[0], y - b[1], z - b[2]) - b[3] > bd) continue; for (const s of t.s) { const d = dist(s, x, y, z); if (d < bd) { bd = d; best = t; n0 = N[0]; n1 = N[1]; n2 = N[2]; } } } N[0] = n0; N[1] = n1; N[2] = n2; return best && { t: best, d: bd }; }
export const at = (P, t) => { const A = P.a; let i = A.length - 1; while (i > 0 && A[i][0] > t) i--; const q = A[i], u = Math.max(0, Math.min(t, P.T) - q[0]); return [q[1] + q[4] * u + q[7] * u * u / 2, q[2] + q[5] * u + q[8] * u * u / 2, q[3] + q[6] * u + q[9] * u * u / 2]; };
export const velAt = (P, t) => { const A = P.a; let i = A.length - 1; while (i > 0 && A[i][0] > t) i--; const q = A[i], u = Math.max(0, Math.min(t, P.T) - q[0]); return [q[4] + q[7] * u, q[5] + q[8] * u, q[6] + q[9] * u]; };
const r3 = (v) => Math.round(v * 1e3) / 1e3;
export function trace(W, p, v, maxT = 14) { // the whole flight, worked out once
  const A = [], C = []; let t = 0, x = p[0], y = p[1], z = p[2], vx = v[0], vy = v[1], vz = v[2], last = null, lastT = -9, n = 0; const arc = (ax = 0, ay = -G, az = 0) => A.push([t, x, y, z, vx, vy, vz, ax, ay, az].map(r3)); arc();
  const D = 1 / 100; for (;;) { const q = A[A.length - 1]; let u = t - q[0]; const u0 = u; u += D; const X = (w) => q[1] + q[4] * w + q[7] * w * w / 2, Y = (w) => q[2] + q[5] * w + q[8] * w * w / 2, Z = (w) => q[3] + q[6] * w + q[9] * w * w / 2;
    if (Y(u) <= BR) { let a = u0, b = u; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (Y(m) <= BR) b = m; else a = m; } const lx = X(b), lz = Z(b), out = Math.abs(lx) > YARD.x + .6 || lz < YARD.z0 - .6 || lz > YARD.z1 + .6; return { a: A, c: C, T: r3(q[0] + b), end: out ? 'out' : 'ground', land: [r3(lx), r3(lz)] }; }
    if (t > maxT || n > 40) return { a: A, c: C, T: r3(t), end: 'stuck', land: [r3(X(u)), r3(Z(u))] };
    let h = near(W, X(u), Y(u), Z(u), BR); const dvx = q[4] + q[7] * u, dvy = q[5] + q[8] * u, dvz = q[6] + q[9] * u;
    if (!h || dvx * N[0] + dvy * N[1] + dvz * N[2] >= 0) { t = q[0] + u; continue; }
    let a = u0, b = u; for (let i = 0; i < 10; i++) { const m = (a + b) / 2; if (near(W, X(m), Y(m), Z(m), BR)) b = m; else a = m; } near(W, X(b), Y(b), Z(b), BR + .02); const th = h.t; t = q[0] + b; x = X(b); y = Y(b); z = Z(b); vx = q[4] + q[7] * b; vy = q[5] + q[8] * b; vz = q[6] + q[9] * b;
    const nx = N[0], ny = N[1], nz = N[2]; x += nx * .004; y += ny * .004; z += nz * .004; const vn = vx * nx + vy * ny + vz * nz, speed = H(vx, vy, vz);
    if (!(last === th.id && t - lastT < .12)) { C.push({ t: r3(t), id: th.id, p: [r3(x - nx * BR), r3(y - ny * BR), r3(z - nz * BR)], n: [r3(nx), r3(ny), r3(nz)], v: r3(-vn) }); }
    last = th.id; lastT = t; n++;
    if (th.roll && ny > .3) { // the gutter takes the ball along and lets it go at its low end
      const g = th.roll, k = Math.max(0, Math.min(g.len, (x - g.from[0]) * g.dir[0] + (y - g.from[1]) * g.dir[1] + (z - g.from[2]) * g.dir[2])); x = g.from[0] + g.dir[0] * k; y = g.from[1] + g.dir[1] * k + BR; z = g.from[2] + g.dir[2] * k; const v0 = Math.max(2.2, Math.min(6, vx * g.dir[0] + vz * g.dir[2])), ac = 3.2, L = g.len - k + .05; vx = g.dir[0] * v0; vy = g.dir[1] * v0; vz = g.dir[2] * v0; arc(g.dir[0] * ac, g.dir[1] * ac, g.dir[2] * ac); const T = (-v0 + Math.sqrt(v0 * v0 + 2 * ac * L)) / ac, v1 = v0 + ac * T; t += T; x += g.dir[0] * L; y += g.dir[1] * L; z += g.dir[2] * L; vx = g.dir[0] * v1; vy = .8; vz = g.dir[2] * v1; arc(); lastT = t; continue; }
    const e = th.e ?? .8, out = Math.max(1.6, -vn * e), f = .94; let tx = (vx - vn * nx) * f, ty = (vy - vn * ny) * f, tz = (vz - vn * nz) * f; vx = tx + nx * out; vy = ty + ny * out; vz = tz + nz * out;
    if (th.up && ny > .5) { const k = th.up; if (vy < k) vy = k; const l = H(vx, vz); if (l > 3.6) { vx *= 3.6 / l; vz *= 3.6 / l; } } const l = H(vx, vy, vz); if (l > 15) { vx *= 15 / l; vy *= 15 / l; vz *= 15 / l; }
    arc(); }
}
// A hit goes through the point you point at. air = seconds in the air until it gets there (the wheel): short is fast and flat, long is high.
export const AIR = [.7, 3.2]; export const autoAir = (p, q) => Math.max(1, Math.min(2.2, .75 + H(q[0] - p[0], q[2] - p[2]) * .075 + Math.max(0, q[1] - p[1]) * .05));
export const VMAX = 15.5;
export function launch(p, q, air) { for (let i = 0; i < 60; i++) { const v = [(q[0] - p[0]) / air, (q[1] - p[1]) / air + G * air / 2, (q[2] - p[2]) / air]; if (H(...v) <= VMAX || air > 3.4) { const l = H(...v), k = l > VMAX ? VMAX / l : 1; return { v: v.map((a) => r3(a * k)), air }; } air += .05; } }
// What a ray (the mouse) touches first: a thing or the ground. The aim point is where the middle of the ball will be.
export function pick(W, o, d) { let t = 0; for (let i = 0; i < 160 && t < 90; i++) { const x = o[0] + d[0] * t, y = o[1] + d[1] * t, z = o[2] + d[2] * t, h = near(W, x, y, z, 6); const g = y, s = Math.min(h ? h.d : 6, Math.max(g, 0) / Math.max(.05, -d[1])); if (h && h.d < .02) return { id: h.t.id, q: [x + N[0] * BR, y + N[1] * BR, z + N[2] * BR], n: [...N] }; if (g < .02) return { id: null, q: [x, BR, z], n: [0, 1, 0] }; t += Math.max(.01, s); } return null; }
// How far the dotted line goes: through the second bounce. Gadgets bend it for free. Returns { t, second } (second: show a short arrow for the way it comes off)
export const isGadget = (id) => id[0] === '+'; export function shownTo(P) { let n = 0; for (const c of P.c) { if (isGadget(c.id)) continue; if (++n === 2) return { t: c.t, stop: c }; } return { t: P.T, stop: null }; }
export const newThings = (P, used, until = 1e9) => { const o = []; for (const c of P.c) if (c.t <= until && !used.includes(c.id) && !o.includes(c.id)) o.push(c.id); return o; };
// ---- the runner ----
export const RUN = { speed: 5, acc: 11, dive: 9.5, diveT: .34, down: .75, r: .5, reach: .95, high: 2.5 };
export const body = (x = 0, z = 0) => ({ x, z, vx: 0, vz: 0, a: Math.PI / 2, dive: 0, down: 0, dx: 0, dz: 0 });
export function stepBody(b, mx, mz, dive, dt, W, R = RUN, circle) { if (b.dive > 0) { b.dive -= dt; const k = R.dive * (.45 + .55 * Math.max(0, b.dive) / R.diveT); b.vx = b.dx * k; b.vz = b.dz * k; if (b.dive <= 0) { b.dive = 0; b.down = R.down; b.vx *= .3; b.vz *= .3; } } else if (b.down > 0) { b.down = Math.max(0, b.down - dt); const f = Math.exp(-dt * 7); b.vx *= f; b.vz *= f; } else { const l = H(mx, mz); if (l > 1) { mx /= l; mz /= l; } if (dive) { const m = H(mx, mz) > .1 ? [mx, mz] : [cos(b.a), sin(b.a)], q = H(...m); b.dx = m[0] / q; b.dz = m[1] / q; b.a = Math.atan2(b.dz, b.dx); b.dive = R.diveT; } const f = 1 - Math.exp(-dt * R.acc); b.vx += (mx * R.speed - b.vx) * f; b.vz += (mz * R.speed - b.vz) * f; if (l > .1) b.a = Math.atan2(mz, mx); }
  b.x += b.vx * dt; b.z += b.vz * dt; for (let i = 0; i < 2; i++) for (const t of W) { if (H(b.x - t.b[0], b.z - t.b[2]) > t.b[3] + 1) continue; for (const s of t.s) for (const y of [.5, 1.3]) { const d = dist(s, b.x, y, b.z), h = H(N[0], N[2]); if (d < R.r && h > .15) { const k = (R.r - d) / h; b.x += N[0] * Math.min(k, .3); b.z += N[2] * Math.min(k, .3); } } }
  if (circle) { const x = b.x - circle[0], z = b.z - circle[1], l = H(x, z); if (l > circle[2]) { b.x = circle[0] + x / l * circle[2]; b.z = circle[1] + z / l * circle[2]; } } b.x = Math.max(-YARD.x + .4, Math.min(YARD.x - .4, b.x)); b.z = Math.max(YARD.z0 + .4, Math.min(YARD.z1 - .4, b.z)); return b; }
export function canCatch(b, p, R = RUN) { const lying = b.dive > 0 || b.down > R.down - .2; if (b.down > 0 && !lying) return false; const k = lying ? .75 : 0, x = p[0] - b.x - cos(b.a) * k, z = p[2] - b.z - sin(b.a) * k; return H(x, z) < R.reach + (lying ? .25 : 0) && p[1] < (lying ? 1.5 : R.high); }
