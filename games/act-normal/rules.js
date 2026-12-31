// Pure rules: the hall that is laid out anew every time, prizes, the coat (a 5x4 grid), money. No DOM, no three.js.
export const rng = (seed) => { let a = seed >>> 0; const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.i = (n) => Math.floor(f() * n); f.r = (a, b) => a + f() * (b - a); f.pick = (l) => l[f.i(l.length)]; f.mix = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = f.i(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; }; return f; };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const HX = 11, HZ = 8, ROOMS = 5, NIGHTS = 3, GW = 5, GH = 4;
export const AX = [-10, -6, -2, 2, 6, 10], AZ = [-6.3, -2.1, 2.1, 6.3], SX = [-8, -4, 0, 4, 8], SZ = [-4.2, 0, 4.2];
export const SYM = ['STAR', 'MOON', 'HEART', 'DROP'];
// swing: how far it may swing before it clinks (radians). cells: [x,y] in the coat. den: worth per cell.
export const KINDS = {
  egg: { n: 'Golden egg', cells: [[0, 0]], swing: .34, den: 1.5, h: .34 }, ring: { n: 'Diamond ring', cells: [[0, 0]], swing: .3, den: 2.2, h: .34 },
  crown: { n: 'Crown', cells: [[0, 0], [1, 0]], swing: .3, den: 1.4, h: .36 }, teapot: { n: 'Silver teapot', cells: [[0, 0], [1, 0]], swing: .24, den: 1.1, h: .42, noisy: 1 },
  vase: { n: 'Old vase', cells: [[0, 0], [0, 1]], swing: .2, den: 1.6, h: .62 }, cup: { n: 'Gold cup', cells: [[0, 0], [0, 1], [1, 0]], swing: .28, den: 1.1, h: .56 },
  goose: { n: 'Golden goose', cells: [[0, 0], [1, 0], [1, 1]], swing: .26, den: 1.35, h: .6, noisy: 1 }, cat: { n: 'Cat statue', cells: [[0, 0], [0, 1], [0, 2]], swing: .24, den: 1.2, h: .66 },
  whale: { n: 'Jade whale', cells: [[0, 0], [1, 0], [0, 1], [1, 1]], swing: .24, den: 1, h: .52 }, bust: { n: 'Marble head', cells: [[0, 0], [1, 0], [0, 1], [1, 1]], swing: .2, den: 1.25, h: .74 },
  diamond: { n: 'THE BIG DIAMOND', cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], swing: .2, den: 1.9, h: .6 },
};
export const MODE = {
  relaxed: { goal: 65, seen: .6, noise: .7, floor: .7, ask: 40, lives: 1, guard: 0 },
  normal: { goal: 105, seen: 1, noise: 1, floor: 1, ask: 20, lives: 0, guard: 0 },
  nasty: { goal: 130, seen: 1.25, noise: 1.2, floor: 1.2, ask: 12, lives: 0, guard: 1 },
};
const BASE = [.8, 1.5, 2.5, 3.7, 5];
// What is new in each hall: one thing, shown on a card when they walk in.
export const NEWS = [null, 'boots', 'cross', 'dogs', 'diamond'];
export const cellsOf = (k, r = 0) => { let c = KINDS[k].cells; for (let i = 0; i < r % 4; i++) c = c.map(([x, y]) => [-y, x]); const mx = Math.min(...c.map((q) => q[0])), my = Math.min(...c.map((q) => q[1])); return c.map(([x, y]) => [x - mx, y - my]); };
export const fits = (coat, it, x, y, r) => cellsOf(it.k, r).every(([a, b]) => { a += x; b += y; return a >= 0 && b >= 0 && a < GW && b < GH && !coat.some((o) => o.id !== it.id && cellsOf(o.k, o.r).some(([c, d]) => c + o.x === a && d + o.y === b)); });
export const findFit = (coat, it) => { for (let r = 0; r < 4; r++) for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (fits(coat, it, x, y, r)) return { x, y, r }; return null; };
export const load = (coat) => coat.reduce((s, o) => s + KINDS[o.k].cells.length, 0), worth = (coat) => coat.reduce((s, o) => s + o.v, 0);
// left/right balance of the coat, -1 (all left) .. 1
export const bias = (coat) => { let s = 0; for (const o of coat) for (const [a] of cellsOf(o.k, o.r)) s += a + o.x - (GW - 1) / 2; return clamp(s / 14, -1, 1); };
export const money = (v) => '$' + v + 'k';

export function mkLevel(seed, room, mode = 'normal') {
  const R = rng(seed * 7919 + room * 104729 + 13), m = MODE[mode], L = { seed, room, mode, start: { x: 0, z: 6.6 }, plinths: [], tables: [], tall: [], puddles: [], boards: [], walkers: [], obs: [] };
  L.centre = R.pick(['piano', 'swan', 'fountain']); L.tall.push({ x: 0, z: 0, r: 1.15, k: L.centre });
  const slots = R.mix(SX.flatMap((x) => SZ.map((z) => ({ x, z }))).filter((s) => s.x || s.z)), at = () => { const s = slots.pop(); return { x: +(s.x + R.r(-.45, .45)).toFixed(2), z: +(s.z + R.r(-.45, .45)).toFixed(2) }; };
  const pool = R.mix(['egg', 'ring', 'crown', 'teapot', 'vase', 'cup', 'goose', 'cat', 'whale', 'bust']).slice(0, 6); if (room === ROOMS - 1) pool[0] = 'diamond';
  pool.forEach((k, i) => { const gr = R.mix([0, 1, 2, 3]).slice(0, 3), safe = R.pick(gr), side = R.i(4), split = room >= 2, bad = gr.filter((g) => g !== safe);
    L.plinths.push({ id: room * 10 + i, ...at(), r: .5, h: .95, k, v: Math.max(1, Math.round(KINDS[k].cells.length * KINDS[k].den * BASE[room] * R.r(.85, 1.25))), grips: gr, safe, plates: split ? [{ side, no: bad[0] }, { side: (side + 1 + R.i(3)) % 4, no: bad[1] }] : [{ side, yes: safe }] }); });
  for (let i = 0; i < 3; i++) L.tables.push({ id: i, ...at(), r: .95, h: .8, kid: 0, side: R.i(4) }); [...L.tables].sort((a, b) => hyp(b.x, b.z - 6.6) - hyp(a.x, a.z - 6.6)).slice(0, 1 + (room > 1)).forEach((t) => { t.kid = 1; });
  for (let i = 0; i < 3; i++) L.tall.push({ ...at(), r: .8, k: i ? R.pick(['palm', 'pillar']) : 'pillar' });
  L.obs = [...L.plinths, ...L.tables, ...L.tall];
  const free = (x, z, d) => hyp(x, z - 6.6) > 2.4 && hyp(x, z + 7.4) > 1.6 && [...L.puddles, ...L.boards].every((o) => hyp(o.x - x, o.z - z) > d), spot = () => { for (let i = 0; i < 60; i++) { const v = R() < .5, x = v ? R.pick(AX) + R.r(-.5, .5) : R.r(-9.5, 9.5), z = v ? R.r(-6.6, 6.6) : R.pick(AZ) + R.r(-.4, .4); if (free(x, z, 1.9) && L.obs.every((o) => hyp(o.x - x, o.z - z) > o.r + .75)) return { x: +x.toFixed(2), z: +z.toFixed(2) }; } return null; };
  for (let i = 0; i < 5 + room; i++) { const s = spot(); if (s) L.puddles.push({ ...s, r: R.r(.5, .72) }); } for (let i = 0; i < 5 + room; i++) { const s = spot(); if (s) L.boards.push({ ...s, r: .5, a: R.i(2) }); }
  const node = (far) => { for (;;) { const n = [R.i(6), R.i(4)]; if (!far || hyp(AX[n[0]], AZ[n[1]] - 6.6) > 6) return n; } }, add = (k, o = {}) => { const n = node(k !== 'waiter'); L.walkers.push({ id: L.walkers.length, k, n, x: AX[n[0]], z: AZ[n[1]], h: R.r(-3, 3), look: R.i(1e6), ...o }); };
  for (let i = 0; i < [2, 2, 3, 3, 4][room] + m.guard; i++) add('guard'); for (let i = 0; i < [1, 1, 2, 3, 3][room]; i++) add('dog'); add('waiter');
  const under = [0, 1, 1, 2, 2][room]; for (let i = 0; i < 9; i++) add('guest', { boots: i < under ? 1 : 0, g: i % 2 }); return L;
}
// What can be spied through the inner door: the top one sees the prizes, the bottom one sees the feet under the door.
export const peek = (seed, room, mode) => { const L = mkLevel(seed, room, mode); return { best: Math.max(...L.plinths.map((p) => p.v)), sum: L.plinths.reduce((s, p) => s + p.v, 0), guards: L.walkers.filter((w) => w.k === 'guard').length, boots: L.walkers.filter((w) => w.boots).length, dogs: L.walkers.filter((w) => w.k === 'dog').length }; };
export const DOOR = { out: { x: 0, z: 7.3, r: 1.25 }, in: { x: 0, z: -7.3, r: 1.25 } };
export const HANDMOVES = ['WAVE', 'SALUTE', 'POINT UP', 'CLAP'], FOOTMOVES = ['KICK', 'STAMP', 'KNEEL', 'SPIN'];
