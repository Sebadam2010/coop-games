// REDRAW: the house as a grid. Pure (no DOM, no three.js). 12 x 12 cells of 2 m; the fold runs down the middle (x = 6).
// An edge is one number. Upright edge between cell (x-1,z) and (x,z): z * 13 + x. Level edge between (x,z-1) and (x,z): 156 + z * 12 + x.
export const N = 12, C = 2, EDGES = 312, FOLD = 6, RAD = .32;
export const T = { NONE: 0, WALL: 1, DRAWN: 2, DOOR: 3, INK: 4, WINDOW: 5, CRACK: 6, EXIT: 7 };
export const vE = (x, z) => z * 13 + x, hE = (x, z) => 156 + z * 12 + x, cell = (x, z) => z * N + x, cx = (c) => c % N, cz = (c) => c / N | 0;
export const at = (px, pz) => cell(Math.max(0, Math.min(11, Math.floor(px / C))), Math.max(0, Math.min(11, Math.floor(pz / C)))), mid = (c) => [(cx(c) + .5) * C, (cz(c) + .5) * C], half = (c) => cx(c) < FOLD ? 0 : 1;
// ends of an edge in metres: x0, z0, x1, z1
export const ends = (e) => { if (e < 156) { const x = e % 13, z = e / 13 | 0; return [x * C, z * C, x * C, z * C + C]; } e -= 156; const x = e % 12, z = e / 12 | 0; return [x * C, z * C, x * C + C, z * C]; };
// the two cells beside an edge (-1 = outside)
export const sides = (e) => { if (e < 156) { const x = e % 13, z = e / 13 | 0; return [x > 0 ? cell(x - 1, z) : -1, x < N ? cell(x, z) : -1]; } e -= 156; const x = e % 12, z = e / 12 | 0; return [z > 0 ? cell(x, z - 1) : -1, z < N ? cell(x, z) : -1]; };
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const edgeOf = (c, d) => { const x = cx(c), z = cz(c); return d === 0 ? vE(x + 1, z) : d === 1 ? vE(x, z) : d === 2 ? hE(x, z + 1) : hE(x, z); };
export const next = (c, d) => { const x = cx(c) + DIRS[d][0], z = cz(c) + DIRS[d][1]; return x < 0 || z < 0 || x >= N || z >= N ? -1 : cell(x, z); };
// fixed = ink: nobody can change it. The outer walls and the fold.
export const fixed = (e) => { const [a, b] = sides(e); return a < 0 || b < 0 || half(a) !== half(b); };
export const edgeHalf = (e) => { const [a, b] = sides(e); return fixed(e) ? -1 : half(a); };
export const open = (t) => t === T.NONE || t === T.DOOR, seeThrough = (t) => t === T.NONE || t === T.WINDOW || t === T.CRACK;
export const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- a house
// Each half: a shut room at the top beside the fold (start), a shut hall at the bottom beside the fold (front door), a shut room with the key, the rest joined by doors.
export const WIN = [0, 5, 11], CRACKS = [3, 8];
const X = (p, u) => p ? 6 + u : 5 - u; // u counts cells away from the fold
export function house(seed) {
  const r = rng(seed * 7919 + 13), E = new Uint8Array(EDGES), ri = (a, b) => a + Math.floor(r() * (b - a + 1)); const rooms = [], room = new Int8Array(144), keys = [], pens = [], start = [], home = [], floor = [];
  for (let p = 0; p < 2; p++) for (let tries = 0; ; tries++) {
    const R = [{ u: 0, z: 0, w: 2, h: 2, k: 'start' }, { u: 2, z: 0, w: 4, h: 2 }, { u: 0, z: 10, w: 3, h: 2, k: 'home' }, { u: 3, z: 10, w: 3, h: 2 }];
    const cut = (a) => { const sx = a.w >= 4, sz = a.h >= 4; if ((!sx && !sz) || a.w * a.h <= 6 || (a.w * a.h <= 9 && r() < .5)) return void R.push(a); if (sz && (!sx || r() < .6)) { const h = ri(2, a.h - 2); cut({ ...a, h }); cut({ ...a, z: a.z + h, h: a.h - h }); } else { const w = ri(2, a.w - 2); cut({ ...a, w }); cut({ ...a, u: a.u + w, w: a.w - w }); } }; cut({ u: 0, z: 2, w: 6, h: 8 });
    const id = (u, z) => R.findIndex((a) => u >= a.u && u < a.u + a.w && z >= a.z && z < a.z + a.h), joins = new Map(), add = (a, b, e) => { if (a === b) return; const k = Math.min(a, b) * 99 + Math.max(a, b); if (!joins.has(k)) joins.set(k, { a: Math.min(a, b), b: Math.max(a, b), e: [] }); joins.get(k).e.push(e); };
    for (let z = 0; z < N; z++) for (let u = 0; u < 6; u++) { if (u < 5) add(id(u, z), id(u + 1, z), vE(Math.max(X(p, u), X(p, u + 1)), z)); if (z < 11) add(id(u, z), id(u, z + 1), hE(X(p, u), z + 1)); }
    // the key: a small room away from the fold; without it the rest must still hang together, and the creature's cracks must lead into open rooms
    const cand = R.map((a, i) => i).filter((i) => i > 3 && R[i].u >= 2 && R[i].w * R[i].h <= 9 && R[i].w * R[i].h >= 4); if (!cand.length) continue; const ki = cand[ri(0, cand.length - 1)], shut = new Set([0, 2, ki]), rest = R.map((a, i) => i).filter((i) => !shut.has(i));
    const J = [...joins.values()].filter((j) => !shut.has(j.a) && !shut.has(j.b)), got = new Set([rest[0]]), use = [], pool = [...J]; for (; ;) { const c = pool.filter((j) => got.has(j.a) !== got.has(j.b)); if (!c.length) break; const j = c[ri(0, c.length - 1)]; got.add(j.a); got.add(j.b); use.push(j); } if (got.size !== rest.length) continue;
    const extra = pool.filter((j) => !use.includes(j)); for (let i = 0; i < 2 && extra.length; i++) use.push(extra.splice(ri(0, extra.length - 1), 1)[0]);
    for (const j of joins.values()) for (const e of j.e) E[e] = T.WALL; for (const j of use) E[j.e[ri(0, j.e.length - 1)]] = T.DOOR;
    const c0 = rooms.length; R.forEach((a, i) => { const cells = []; for (let z = a.z; z < a.z + a.h; z++) for (let u = a.u; u < a.u + a.w; u++) { const c = cell(X(p, u), z); cells.push(c); room[c] = c0 + i; } rooms.push({ p, cells, k: i === ki ? 'key' : a.k || 'room', u: a.u, z: a.z, w: a.w, h: a.h }); });
    const far = rooms[c0 + ki].cells.slice().sort((a, b) => Math.abs(cx(b) - 5.5) - Math.abs(cx(a) - 5.5)); keys[p] = far[0]; start[p] = cell(X(p, 0), 0); home[p] = cell(X(p, 0), 11); for (const i of [1, 3, 4]) { const a = rooms[c0 + i]; const c = a.cells[ri(0, a.cells.length - 1)]; if (c !== keys[p]) pens.push(c); } break;
  }
  for (let i = 0; i < N; i++) { E[vE(0, i)] = E[vE(N, i)] = E[hE(i, 0)] = E[hE(i, N)] = T.INK; E[vE(FOLD, i)] = WIN.includes(i) ? T.WINDOW : CRACKS.includes(i) ? T.CRACK : T.INK; } E[hE(5, N)] = E[hE(6, N)] = T.EXIT;
  return { seed, E, rooms, room, keys, pens, start, home, den: cell(r() < .5 ? 0 : 11, 10), goods: goods(r, E, rooms, keys, start, home, pens) };
}
// furniture: stands in the corner of a cell, never where a key, a pencil, a start or the front door is
const KINDS = { start: ['bed', 'toys'], home: ['coats', 'clock'], key: ['desk', 'mirror', 'cradle'], room: ['table', 'chair', 'clock', 'shelf', 'lamp', 'piano', 'plant', 'bath', 'mirror', 'stairs', 'chair', 'shelf'] };
function goods(r, E, rooms, keys, start, home, pens) { const out = [], no = new Set([...keys, ...start, ...home, ...pens]);
  for (const a of rooms) { let n = Math.max(1, Math.round(a.cells.length / 3)); const ks = KINDS[a.k], cs = a.cells.slice().sort(() => r() - .5); for (const c of cs) { if (!n) break; if (no.has(c)) continue; const ds = [0, 1, 2, 3].filter((d) => [T.WALL, T.INK].includes(E[edgeOf(c, d)])); if (!ds.length) continue; const d = ds[Math.floor(r() * ds.length)]; out.push({ c, d, k: ks[Math.floor(r() * ks.length)], s: r() }); no.add(c); n--; } } return out; }

// ---------------------------------------------------------------- ways
// cheapest way from cell a to cell b. cost(e) = what it costs to go through that edge (Infinity = never)
export function way(a, b, cost) { const D = new Float64Array(144).fill(Infinity), P = new Int16Array(144).fill(-1), done = new Uint8Array(144); D[a] = 0;
  for (; ;) { let c = -1, m = Infinity; for (let i = 0; i < 144; i++) if (!done[i] && D[i] < m) { m = D[i]; c = i; } if (c < 0) return null; if (c === b) break; done[c] = 1; for (let d = 0; d < 4; d++) { const n = next(c, d); if (n < 0 || done[n]) continue; const q = m + 1 + cost(edgeOf(c, d)); if (q < D[n]) { D[n] = q; P[n] = c; } } }
  const path = [b]; while (path[0] !== a) path.unshift(P[path[0]]); path.cost = D[b]; return path; }
export const between = (a, b) => { for (let d = 0; d < 4; d++) if (next(a, d) === b) return edgeOf(a, d); return -1; };
export const walk = (E) => (e) => open(E[e]) ? 0 : Infinity; // a player
// the creature: doors and cracks slow it, pencil it can scratch through, old walls too when there is no other way. Only ink stops it, so it is never shut in for good.
export const CHEW = { [T.DOOR]: 1.3, [T.CRACK]: 2, [T.DRAWN]: 6, [T.WALL]: 11 };
export const crawl = (E, v = 1.6) => (e) => { const t = E[e]; return t === T.NONE ? 0 : t in CHEW ? CHEW[t] * v : Infinity; };
export function reach(E, c, can = (e) => open(E[e])) { const s = new Set([c]), q = [c]; while (q.length) { const a = q.pop(); for (let d = 0; d < 4; d++) { const n = next(a, d); if (n >= 0 && !s.has(n) && can(edgeOf(a, d))) { s.add(n); q.push(n); } } } return s; }
// does a straight line from a to b stay clear of walls?
export function sees(E, x0, z0, x1, z1, clear = seeThrough) { const dx = x1 - x0, dz = z1 - z0; const list = []; for (let g = Math.floor(Math.min(x0, x1) / C) + 1; g <= Math.ceil(Math.max(x0, x1) / C) - 1; g++) { const t = (g * C - x0) / dx, z = (z0 + dz * t) / C; list.push(vE(g, Math.max(0, Math.min(11, Math.floor(z))))); } for (let g = Math.floor(Math.min(z0, z1) / C) + 1; g <= Math.ceil(Math.max(z0, z1) / C) - 1; g++) { const t = (g * C - z0) / dz, x = (x0 + dx * t) / C; list.push(hE(Math.max(0, Math.min(11, Math.floor(x))), g)); } return list.every((e) => clear(E[e])); }

// ---------------------------------------------------------------- bodies
export const gap = (e, px, pz) => { const [a, b, c, d] = ends(e), dx = c - a, dz = d - b, k = Math.max(0, Math.min(1, ((px - a) * dx + (pz - b) * dz) / 4)); return Math.hypot(px - a - dx * k, pz - b - dz * k); };
const DW = .68; // half the width of a doorway
// push a round body out of walls and furniture. Small steps only (a body never gets through a wall: at most .2 m a call)
export function collide(E, b, goodsAt) { for (let it = 0; it < 3; it++) { const X0 = Math.floor(b.x / C), Z0 = Math.floor(b.z / C); let hit = false; const push = (x, z, r) => { const dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz); if (d < r && d > 1e-6) { b.x = x + dx / d * r; b.z = z + dz / d * r; hit = true; } };
    const seg = (x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, l = dx * dx + dz * dz, k = Math.max(0, Math.min(1, ((b.x - x0) * dx + (b.z - z0) * dz) / l)); push(x0 + dx * k, z0 + dz * k, RAD); };
    for (let z = Z0 - 1; z <= Z0 + 1; z++) for (let x = X0 - 1; x <= X0 + 1; x++) for (const e of [x >= 0 && x <= N && z >= 0 && z < N ? vE(x, z) : -1, x + 1 <= N && x + 1 >= 0 && z >= 0 && z < N ? vE(x + 1, z) : -1, x >= 0 && x < N && z >= 0 && z <= N ? hE(x, z) : -1, x >= 0 && x < N && z + 1 >= 0 && z + 1 <= N ? hE(x, z + 1) : -1]) { if (e < 0 || E[e] === T.NONE) continue; const [x0, z0, x1, z1] = ends(e); if (E[e] === T.DOOR) { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, k = DW / C; seg(x0, z0, mx - (x1 - x0) * k, mz - (z1 - z0) * k); seg(mx + (x1 - x0) * k, mz + (z1 - z0) * k, x1, z1); } else seg(x0, z0, x1, z1); }
    if (goodsAt) for (const g of goodsAt(at(b.x, b.z))) push(g.x, g.z, .3 + RAD); if (!hit) break; } return b; }
// where a piece of furniture stands: against its wall, in the corner
export const spot = (g) => { const [mx, mz] = mid(g.c), [dx, dz] = DIRS[g.d], s = g.s < .5 ? -1 : 1; return { x: mx + dx * .6 + (dx ? 0 : s * .62), z: mz + dz * .6 + (dz ? 0 : s * .62), a: Math.atan2(-dx, -dz) }; };
// it only stands firm while the walls around its corner do (so that it can never block a way the brother has made)
export const firm = (E, g) => { for (let d = 0; d < 4; d++) { const t = E[edgeOf(g.c, d)]; if (t === T.DOOR || (d === g.d && t === T.NONE)) return false; } return true; };

// ---------------------------------------------------------------- what the pencil may do
// why an edit is refused: '' = fine, 'wait' = somebody stands there
export const DRAW = { wall: 1, door: 1 };
export function may(E, e, kind, who) { if (!(e >= 0 && e < EDGES) || edgeHalf(e) !== 1 - who) return 'no'; const t = E[e]; return kind === 'rub' ? t === T.NONE ? 'no' : '' : kind === 'wall' ? t === T.WALL || t === T.DRAWN ? 'no' : '' : kind === 'door' ? t === T.DOOR ? 'no' : '' : 'no'; }
