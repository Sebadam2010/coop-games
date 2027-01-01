// CRUMBS: places. 1 unit = 1 cm, people are 2 tall. x to the right, z from the wall to the room, y up, worktop at 0.
// box: middle x z, size w d, from y0 to y1, turned by yaw.  cyl: round.  soft: nothing breaks on it.  no: cannot be held on to
export const box = (name, x, z, w, d, y0, y1, o = {}) => ({ k: 'box', name, x, z, w, d, y0, y1, yaw: 0, ...o }), cyl = (name, x, z, r, y0, y1, o = {}) => ({ k: 'cyl', name, x, z, r, y0, y1, ...o });
const frame = (L, R, D) => [box('top', (L + R) / 2, D / 2 - 5, R - L + 40, D + 10, -6, 0, { no: 1, base: 1 }), box('wall', (L + R) / 2, -5, R - L + 40, 10, -40, 90, { no: 1 }), box('wallL', L - 5, D / 2 + 20, 10, D + 80, -40, 90, { no: 1 }), box('wallR', R + 5, D / 2 + 20, 10, D + 80, -40, 90, { no: 1 })];
// what stands on the worktop, measured in Blender: how high it is every quarter of a centimetre
export class Field {
  constructor({ w, n, s, x, h }) { Object.assign(this, { w, n, s, x, g: { name: 'hf', y1: 0 } }); this.h = typeof h === 'string' ? Uint8Array.from(atob(h), (c) => c.charCodeAt(0)) : h; for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) { if (i < 3 || j < 3) this.h[j * w + i] = 0; const d = Math.hypot(x + i * s + 3, j * s - 11); if (d < 1.9) this.h[j * w + i] = Math.max(this.h[j * w + i], Math.round((14.75 - d * .12) * 16)); /* the hole in the top of the lid is closed: nobody may sink into it */ } }
  at(x, z) { const u = (x - this.x) / this.s, v = z / this.s; if (u < 0 || v < 0 || u >= this.w - 1 || v >= this.n - 1) return 0; const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * this.w + i, h = this.h; return ((h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + this.w] * (1 - a) + h[k + this.w + 1] * a) * b) / 16; }
}
const side4 = (name, x0, x1, z0, z1, o) => box(name, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, o?.y0 ?? -19, o?.y1 ?? 0, { no: 1, base: 1, ...o });
export const MAPS = {
  // the real looking kitchen: spoon -> teapot (the lamp's cable lies on it) -> cookie jar -> past the vacuum -> wooden spoon over the sink -> mouse hole
  kitchen: {
    L: -45, R: 84, D: 46, name: 'The cookie jar', start: [[10, 36], [13, 33]], yaw: -2, sink: [29, 57, 13, 44], hole: { x: 71, z: -.6 }, high: 7,
    shapes: [side4('top', -65, 29, -10, 46), side4('top', 57, 104, -10, 46), side4('top', 29, 57, -10, 13), side4('top', 29, 57, 44, 46),
      side4('wall', -65, 68.5, -10, 0, { y0: -40, y1: 90 }), side4('wall', 73.5, 104, -10, 0, { y0: -40, y1: 90 }), side4('wall', 68.5, 73.5, -12, -5.2, { y0: -40, y1: 90 }), side4('wall', 68.5, 73.5, -5.2, 0, { y0: 5.2, y1: 90 }), box('wallL', -50, 43, 10, 126, -40, 90, { no: 1 }), box('wallR', 89, 43, 10, 126, -40, 90, { no: 1 }), box('roof', 18, 16, 167, 34, 50, 62, { no: 1 }),
      cyl('bottle', 52.5, 6, 3.8, 0, 17, { no: 1 }), cyl('neck', 52.5, 6, 1.6, 17, 31, { no: 1 }),
      cyl('knob', -3.2, 11, .85, 12, 16.3, { no: 1, see: 1 }), cyl('tap', 37, 7, 1.8, 0, 7.9), cyl('tap', 37, 7, 1.2, 7.9, 31, { no: 1 }), box('tap', 37, 16, 2.3, 20, 31, 33.6), cyl('tap', 37, 25, 1.3, 20.4, 31, { no: 1 }), box('tap', 41.3, 7, 6.4, 1, 5, 6.6)],
    spoon: { x: -1, z: 27.5, yaw: -.785 }, cable: { x: -17.5, y: 49.8, z: 12.2, len: 47, coil: [-3, 15.3, 10.8] }, obs: [['cookie', -33.5, 12.6, 11.5], ['sugar', 7, 0, 41], ['sugar', 14.5, 0, 28], ['sugar', -33, 3.4, 38], ['sugar', 65, 0, 22]],
    vac: { x: 21.5, z: 38, yaw: -1.57 }, block: [box('b', -25, 33.6, 35, 21, 0, 4), cyl('b', -3, 10.8, 9, 0, 9), cyl('b', 17.6, 14.1, 10.4, 0, 4), box('b', 43.5, 28, 29.5, 31, 0, 4), cyl('b', -33.5, 11.5, 7.5, 0, 9), cyl('b', -19.6, 6.9, 6.6, 0, 4)],
    hunt: { x0: -6, x1: 26, west: [8, 25.5], east: [22.5, 30], run: [[8, 40], [23, 40.5], [8, 27], [22.5, 28]] },
    tips: { tower: ['Climb on the croissant. Higher jump, higher flight', [-15, 9.4, 32.6]], shelf: ['Steer onto the teapot with <kbd>W A S D</kbd>', [-3, 18.5, 11]], swing: [-33.5, 15.5, 11.5] }, onShelf: [-11, 6, 12, 99], onGoal: [-42, -25, 9, 99],
  },
  grey: {
    L: -60, R: 60, D: 50, name: 'Fun test', hole: { x: -58, z: 40, face: 1 }, start: [[-50, 20], [-47, 24]],
    shapes: [...frame(-60, 60, 50),
      box('book', -50, 9.5, 15, 12, 0, 2.6, { yaw: .12 }), box('book', -51, 8, 12, 9, 2.6, 5, { yaw: -.1 }), cyl('tin', -39.5, 11, 6, 0, 9.6), cyl('jar', -30.5, 6, 4.5, 0, 15, { tall: 1 }),
      box('shelf', -3, 4.5, 34, 9, 20.6, 21.8), box('sponge', -12, 14, 11, 7, 0, 3.4, { soft: 1, yaw: .2 }),
      box('board', 8, 12, 5, 24, 0, 6), box('board', 8, 30.5, 5, 9, 0, 4.4),
      box('oven', 46, 13, 28, 26, 0, 27), cyl('mug', 26.5, 24, 4.4, 0, 9), box('book', 27, 34, 9, 7, 0, 4.4, { yaw: .3 }), box('kettle', 27, 8, 9, 9, 0, 17.6),
      cyl('plate', 46, 14, 5.5, 27, 27.5, { no: 1 })],
    spoon: { x: -25.4, z: 18, yaw: -2.05 }, cable: { x: 22.5, y: 51, z: 12, len: 47.5, coil: [10.5, 21.8, 4.5] },
    obs: [['cookie', 46, 27.5, 14], ['walnut', -14, 21.8, 4.5], ['sugar', -44, 0, 30], ['sugar', -42.5, 0, 31.6], ['walnut', 30, 0, 42]],
    vac: { x: 50, z: 42, yaw: Math.PI }, gap: { x: 8, z: 42.5 }, high: 15, tips: { tower: ['Climb on the tin. Higher jump, higher flight', [-39.5, 11.4, 11]], shelf: ['Steer to the shelf with <kbd>W A S D</kbd>', [-3, 23.6, 5]], swing: [40, 30, 14] }, onShelf: [-99, 16, 20, 99], onGoal: [30, 99, 25, 99] },
};
// distance from a point to the side of a shape (below 0: inside) and the way out
export function side(s, x, z, o) {
  if (s.k === 'cyl') { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz) || 1e-6; o.nx = dx / d; o.nz = dz / d; return d - s.r; }
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = x - s.x, dz = z - s.z, lx = dx * c - dz * n, lz = dx * n + dz * c, qx = Math.abs(lx) - s.w / 2, qz = Math.abs(lz) - s.d / 2; let ax = 0, az = 0, d;
  if (qx > 0 && qz > 0) { d = Math.hypot(qx, qz); ax = qx / d * Math.sign(lx); az = qz / d * Math.sign(lz); } else if (qx > qz) { d = qx; ax = Math.sign(lx) || 1; } else { d = qz; az = Math.sign(lz) || 1; }
  o.nx = ax * c + az * n; o.nz = -ax * n + az * c; return d;
}
// how far a ray gets (camera, lines of sight)
const T = { nx: 0, nz: 0 };
export function ray(S, x, y, z, dx, dy, dz, len, r = .25) { const F = S.hf; const n = Math.ceil(len / .3); for (let i = 1; i <= n; i++) { const t = i / n * len, px = x + dx * t, py = y + dy * t, pz = z + dz * t; if (F && py < F.at(px, pz) + r) return Math.max(0, t - .3); for (const s of S) if (!s.see && py > s.y0 - r && py < s.y1 + r && side(s, px, pz, T) < r) return Math.max(0, t - .3); } return len; }
