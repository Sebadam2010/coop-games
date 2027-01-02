// The place: rooms as rectangles [x0, x1, z0, z1, height], walls between them, floors, ways for feet and for sound. Pure, runs in node.
// Yaw 0 looks along -z, as in three.js turned by -yaw.
export const ROOMS = {
  A: [-3.5, 3.5, 0, 6, 2.5], G: [-1.1, 1.1, 6, 13.2, 2.1], H: [1.1, 2.3, 9, 10.6, 1.9], K: [-1.1, 8.2, 13.2, 15.4, 2.15], C: [5.6, 7.2, 15.4, 16.4, 2.05],
  B: [2.5, 12.5, 16.4, 20.7, 3], N: [5.7, 9.3, 20.7, 21.3, 2.3], D: [2.5, 12.5, 21.3, 25.4, 3] };
// which echo and which smoke a room has
export const ZONE = { A: 'room', G: 'gallery', H: 'gallery', K: 'gallery', C: 'gallery', B: 'room', N: 'room', D: 'room' };
export const AIR = { A: 'A', G: 'G', H: 'G', K: 'K', C: 'B', B: 'B', N: 'B', D: 'B' };
export const LAMP = { x: 7.5, y: 2.02, z: 18.6, top: 2.95 }, DOORS = [4.4, 7.5, 10.6].map((x) => ({ x, z: 25.4, w: 1.5, grips: [[x - .78, 24.8], [x + .78, 24.8]] }));
// how well a flash from there shows the paint on a door: thin paint, only close by
export const paint = (o, i) => Math.max(0, Math.min(1, (3.5 - Math.hypot(DOORS[i].x - o.x, 25.2 - o.z)) / .6)) * (o.z > 21.3 ? 1 : 0);
export const TABLE = [1.5, 3.1, 3.3, 4.1, .8];
export const PROPS = [TABLE, [2.55, 3.5, .3, 2.5, .55], [-3.5, -2.6, .2, 1.3, .7], [-3.5, -2.9, 4.6, 5.5, .6], [11.5, 12.5, 16.5, 17.6, .7], [2.5, 3.3, 19.5, 20.6, .7]];
const E = 1e-6, N = Object.keys(ROOMS);
export const roomAt = (x, z) => N.find((k) => { const r = ROOMS[k]; return x >= r[0] - E && x <= r[1] + E && z >= r[2] - E && z <= r[3] + E; }) || null;
// openings: where two rooms share an edge
export const GATES = []; for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) { const a = ROOMS[N[i]], b = ROOMS[N[j]];
  for (const [p, q] of [[a, b], [b, a]]) { if (Math.abs(p[3] - q[2]) < E) { const lo = Math.max(p[0], q[0]), hi = Math.min(p[1], q[1]); if (hi - lo > .3) GATES.push({ a: N[i], b: N[j], x: (lo + hi) / 2, z: p[3], lo, hi, dir: 'x' }); } if (Math.abs(p[1] - q[0]) < E) { const lo = Math.max(p[2], q[2]), hi = Math.min(p[3], q[3]); if (hi - lo > .3) GATES.push({ a: N[i], b: N[j], x: p[1], z: (lo + hi) / 2, lo, hi, dir: 'z' }); } } }
// walls: the edges of the rooms without the openings. [x0, z0, x1, z1, room, nx, nz] with the normal into the room
export const WALLS = []; for (const k of N) { const [x0, x1, z0, z1] = ROOMS[k]; for (const [ax, at, lo, hi, nx, nz] of [['x', z0, x0, x1, 0, 1], ['x', z1, x0, x1, 0, -1], ['z', x0, z0, z1, 1, 0], ['z', x1, z0, z1, -1, 0]]) {
  const cut = GATES.filter((g) => (g.a === k || g.b === k) && g.dir === ax && Math.abs((ax === 'x' ? g.z : g.x) - at) < E).sort((a, b) => a.lo - b.lo); let s = lo; const put = (a, b) => { if (b - a > .01) WALLS.push(ax === 'x' ? [a, at, b, at, k, nx, nz] : [at, a, at, b, k, nx, nz]); }; for (const g of cut) { put(s, g.lo); s = g.hi; } put(s, hi); } }
// keeps a circle out of walls and things
export function collide(p, r = .28) { for (let n = 0; n < 3; n++) { for (const [x0, z0, x1, z1] of WALLS) { const dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((p.x - x0) * dx + (p.z - z0) * dz) / (dx * dx + dz * dz))), ex = p.x - x0 - dx * t, ez = p.z - z0 - dz * t, d = Math.hypot(ex, ez); if (d < r && d > 1e-5) { p.x += ex / d * (r - d); p.z += ez / d * (r - d); } }
  for (const [x0, x1, z0, z1, h] of PROPS) { if ((p.y ?? 0) > h) continue; const cx = Math.max(x0, Math.min(x1, p.x)), cz = Math.max(z0, Math.min(z1, p.z)), ex = p.x - cx, ez = p.z - cz, d = Math.hypot(ex, ez); if (d >= r) continue; if (d > 1e-5) { p.x += ex / d * (r - d); p.z += ez / d * (r - d); } else { const o = [[p.x - x0, -1, 0], [x1 - p.x, 1, 0], [p.z - z0, 0, -1], [z1 - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; p.x += o[1] * (o[0] + r); p.z += o[2] * (o[0] + r); } } } return p; }
const cross = (ax, az, bx, bz, [cx, cz, dx, dz]) => { const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(d) < 1e-9) return null; const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d; return t > 1e-4 && t < 1 - 1e-4 && u >= -1e-6 && u <= 1 + 1e-6 ? t : null; };
// how far a line gets before a wall, as a part of its length (1 = free)
export const ray = (ax, az, bx, bz) => { let m = 1; for (const w of WALLS) { const t = cross(ax, az, bx, bz, w); if (t !== null && t < m) m = t; } return m; };
export const sees = (ax, az, bx, bz) => ray(ax, az, bx, bz) === 1;
// the shortest way: a list of openings between two points, for creatures and for sound
export function way(ax, az, bx, bz) { const ra = roomAt(ax, az), rb = roomAt(bx, bz); if (!ra || !rb || ra === rb || sees(ax, az, bx, bz)) return { pts: [], len: Math.hypot(bx - ax, bz - az) };
  const D = GATES.map((g) => (g.a === ra || g.b === ra ? Math.hypot(g.x - ax, g.z - az) : Infinity)), P = GATES.map(() => -1), done = new Set(); let best = Infinity, end = -1;
  for (;;) { let i = -1; for (let j = 0; j < D.length; j++) if (!done.has(j) && D[j] < Infinity && (i < 0 || D[j] < D[i])) i = j; if (i < 0 || D[i] >= best) break; done.add(i); const g = GATES[i]; if (g.a === rb || g.b === rb) { const t = D[i] + Math.hypot(g.x - bx, g.z - bz); if (t < best) { best = t; end = i; } } GATES.forEach((h, j) => { if (done.has(j) || ![h.a, h.b].some((r) => r === g.a || r === g.b)) return; const d = D[i] + Math.hypot(h.x - g.x, h.z - g.z); if (d < D[j]) { D[j] = d; P[j] = i; } }); }
  const pts = []; for (let i = end; i >= 0; i = P[i]) pts.unshift([GATES[i].x, GATES[i].z]); return { pts, len: best }; }
// where a sound seems to come from: straight on if it is in sight, otherwise the last opening on its way to you that you can see
export function heard(ex, ez, sx, sz) { if (sees(ex, ez, sx, sz)) return { x: sx, z: sz, len: Math.hypot(sx - ex, sz - ez), bends: 0 }; const w = way(sx, sz, ex, ez); let at = w.pts.length - 1; while (at > 0 && sees(ex, ez, w.pts[at - 1][0], w.pts[at - 1][1])) at--; const p = w.pts[at] || [sx, sz]; return { x: p[0], z: p[1], len: Math.max(w.len, Math.hypot(p[0] - ex, p[1] - ez)), bends: at + 1 }; }
export const floorAt = (x, z) => { const r = roomAt(x, z); if (r === 'A') return z > 5.2 && Math.abs(x) > 1.4 ? 'clay' : 'wood'; if (r === 'G') return Math.abs(x) < .46 ? 'wood' : 'clay'; if (r === 'K') return x > 1.3 && x < 5.1 ? 'water' : 'clay'; if (r === 'B') return Math.hypot((x - 9.6) / 1.7, (z - 18.4) / 1.3) < 1 ? 'water' : 'clay'; if (r === 'D') return z > 24.1 ? 'wood' : 'clay'; return 'clay'; };
export const WATER = [[1.3, 5.1, 13.2, 15.4], [7.9, 11.3, 17.1, 19.7]];
export const rng = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// what is different in every run
export const SLOTS = [6.15, 7.05, 7.95, 8.85];
export function deal(seed) { const r = rng(seed), gap = Math.floor(r() * 4), side = r() < .5 ? -1 : 1, side2 = r() < .5 ? -1 : 1;
  return { seed, gap, mark: Math.floor(r() * 3), crowd: [[side * .5, 11.2 + r() * .9], [3.5 + r() * .9, 14.3 + side2 * .55], ...SLOTS.filter((_, i) => i !== gap).map((x) => [x, 21 + (r() - .5) * .2])].map(([x, z]) => ({ x, z, who: r() < .7 ? 'man' : 'woman', pose: Math.floor(r() * 6), yaw: r() * 6.28 })),
    listener: r() < .5 ? [4, 18.5] : [11, 19.4], bottles: [[-3.05, .75, .72], [-2.8, .95, .72], [11.9, 17, .72]] }; }
