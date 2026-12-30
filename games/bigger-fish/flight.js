// One flight of one fish, in fixed steps. Both pages run this same code on the same inputs, so both see the same flight.
import { SOLIDS, THINGS, POSTS, PIER, SEA_Y } from './town.js';
export const DT = 1 / 60, G = 14, MAXT = 14;
export const FISH = {
  worm: { n: 'worm', size: 0, r: .38, v: 19 },
  sardine: { n: 'sardine', size: 1, r: .5, v: 19 }, flyer: { n: 'flying fish', size: 1, r: .5, v: 18, trick: 'Flies straight', g: .22 },
  bass: { n: 'bass', size: 2, r: .65, v: 19 }, puffer: { n: 'puffer fish', size: 2, r: .75, v: 18, trick: 'Goes bang', bang: 4.2 },
  tuna: { n: 'tuna', size: 3, r: .85, v: 19 }, sword: { n: 'swordfish', size: 3, r: .8, v: 19.5, trick: 'Goes through one thing', pierce: 1 },
  shark: { n: 'shark', size: 4, r: 1.1, v: 19 }, whale: { n: 'whale', size: 5, r: 1.5, v: 19 },
};
export const P = { reach: 9.5, swingR: 4.6, reel: 9, minR: 1.6, swingV: 11, e: .42, line: 'post' }; // tuning, also changed by sim.mjs
export const launch = (kind, x, y, ang, pow) => { const f = FISH[kind], v = f.v * pow; return { k: kind, x, y, ox: x, oy: y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, n: 0, held: false, used: false, post: -1, R: 0, a: 0, dir: 1, sp: 0, turn: 0, hits: 0, left: f.pierce || 0, got: [], swung: false, done: '' }; };
export const nearestPost = (s, reach = P.reach) => { let b = -1, d = reach; for (const p of POSTS) { const e = Math.hypot(p.x - s.x, p.y - s.y); if (e < d) { d = e; b = p.id; } } return b; };
const clampN = (v, a, b) => (v < a ? a : v > b ? b : v);
// circle against a convex shape: null, or [nx, ny, depth]
function touch(p, x, y, r) {
  let best = -1e9, bi = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ex = b[0] - a[0], ey = b[1] - a[1], L = Math.sqrt(ex * ex + ey * ey), d = ((x - a[0]) * ey - (y - a[1]) * ex) / L; if (d > best) { best = d; bi = i; } if (d > r) return null; }
  const a = p[bi], b = p[(bi + 1) % p.length], ex = b[0] - a[0], ey = b[1] - a[1], LL = ex * ex + ey * ey, t = ((x - a[0]) * ex + (y - a[1]) * ey) / LL;
  if (best > 0 && (t < 0 || t > 1)) { const c = t < 0 ? a : b, dx = x - c[0], dy = y - c[1], d = Math.sqrt(dx * dx + dy * dy); return d > r || d < 1e-6 ? null : [dx / d, dy / d, r - d]; }
  const L = Math.sqrt(LL); return [ey / L, -ex / L, r - best];
}
export const inThing = (t, x, y, r) => { const dx = x - clampN(x, t.x - t.w, t.x + t.w), dy = y - clampN(y, t.y - t.h, t.y + t.h); return dx * dx + dy * dy < r * r; };
// Advance one step. gone: {thingId: true} already smashed before this flight. ev: optional list that collects what happened.
export function step(s, gone, ev) {
  if (s.done) return s; const f = FISH[s.k]; s.n++;
  if (s.held && !s.used && s.n > 3) { const p = nearestPost(s); if (p >= 0) hook(s, p, ev); }
  if (s.post >= 0) {
    const q = POSTS[s.post]; if (s.R > P.swingR) s.R = Math.max(P.swingR, s.R - P.reel * DT); const w = s.sp / s.R * DT; s.a += w * s.dir; s.turn += w; s.x = q.x + Math.cos(s.a) * s.R; s.y = q.y + Math.sin(s.a) * s.R; s.vx = -Math.sin(s.a) * s.sp * s.dir; s.vy = Math.cos(s.a) * s.sp * s.dir;
    if (!s.held || s.turn > 12.6) { s.post = -1; ev?.push({ e: 'free', x: s.x, y: s.y }); }
  } else {
    if (P.line === 'back' && s.held) { const dx = s.ox - s.x, dy = s.oy - s.y, d = Math.hypot(dx, dy) || 1; s.vx += dx / d * 30 * DT; s.vy += dy / d * 30 * DT; }
    s.vy -= G * (f.g ?? 1) * DT; s.x += s.vx * DT; s.y += s.vy * DT;
  }
  for (const t of THINGS) {
    if (gone[t.id] || s.got.includes(t.id) || Math.abs(t.x - s.x) > t.w + f.r || !inThing(t, s.x, s.y, f.r)) continue;
    if (f.size >= t.need) { s.got.push(t.id); ev?.push({ e: 'smash', id: t.id, x: s.x, y: s.y }); if (s.left > 0) { s.left--; continue; } s.done = 'thing'; break; }
    if (!s.weak?.includes(t.id)) { (s.weak ??= []).push(t.id); ev?.push({ e: 'weak', id: t.id, x: s.x, y: s.y }); }
    const hit = touch([[t.x - t.w, t.y - t.h], [t.x + t.w, t.y - t.h], [t.x + t.w, t.y + t.h], [t.x - t.w, t.y + t.h]], s.x, s.y, f.r); if (hit) bounce(s, hit, ev);
  }
  if (!s.done) for (const o of SOLIDS) { const b = o.b; if (s.x + f.r < b[0] || s.x - f.r > b[2] || s.y + f.r < b[1] || s.y - f.r > b[3]) continue; const h = touch(o.p, s.x, s.y, f.r); if (h) bounce(s, h, ev); if (s.done) break; }
  if (!s.done && s.x < PIER.x0 + .3 && s.y < SEA_Y + .3) { s.y = SEA_Y + .3; s.done = 'sea'; }
  if (!s.done && s.n * DT > MAXT) s.done = 'tired';
  if (s.done && f.bang) for (const t of THINGS) if (!gone[t.id] && !s.got.includes(t.id) && t.need <= 3 && inThing(t, s.x, s.y, f.bang)) { s.got.push(t.id); ev?.push({ e: 'smash', id: t.id, x: t.x, y: t.y, bang: 1 }); }
  if (s.done) { s.post = -1; ev?.push({ e: 'land', x: s.x, y: s.y, how: s.done }); }
  return s;
}
function hook(s, p, ev) { if (P.line !== 'post') return; const q = POSTS[p], dx = s.x - q.x, dy = s.y - q.y; s.used = s.swung = true; s.post = p; s.R = Math.max(P.minR, Math.sqrt(dx * dx + dy * dy)); s.a = Math.atan2(dy, dx); s.dir = dx * s.vy - dy * s.vx >= 0 ? 1 : -1; s.sp = Math.max(P.swingV, Math.min(16, Math.sqrt(s.vx * s.vx + s.vy * s.vy))); s.turn = 0; ev?.push({ e: 'hook', p, x: s.x, y: s.y }); }
function bounce(s, [nx, ny, d], ev) {
  s.x += nx * d; s.y += ny * d; if (s.post >= 0) { s.post = -1; ev?.push({ e: 'free', x: s.x, y: s.y }); } const vn = s.vx * nx + s.vy * ny; if (vn >= 0) return;
  s.vx -= (1 + P.e) * vn * nx; s.vy -= (1 + P.e) * vn * ny; const tx = -ny, ty = nx, vt = s.vx * tx + s.vy * ty; s.vx -= vt * .3 * tx; s.vy -= vt * .3 * ty; s.hits++; ev?.push({ e: 'bump', x: s.x, y: s.y, v: -vn });
  if (ny > .5 && (s.hits >= 2 || -vn < 4) || s.hits >= 6) s.done = 'ground';
}
// Whole flight with a list of line inputs [[step, held], ...]. For bots, dotted lines and checks.
export function fly(s, log, gone, max = 900, path) { let i = 0; const n0 = s.n + max; while (!s.done && s.n < n0) { while (i < log.length && log[i][0] <= s.n) s.held = !!log[i++][1]; step(s, gone); if (path && s.n % path.every === 0) path.push([s.x, s.y]); } return s; }
// Where an empty fish comes to rest when it drops straight down.
export function settle(x, y, r) { for (let q = y; q > SEA_Y; q -= .1) { if (x < PIER.x0) continue; for (const o of SOLIDS) if (x + r > o.b[0] && x - r < o.b[2] && q - r < o.b[3] && q + r > o.b[1] && touch(o.p, x, q, r)) return Math.min(y, q + .1); } return x < PIER.x0 ? Math.min(y, SEA_Y + .2) : Math.min(y, r); }
