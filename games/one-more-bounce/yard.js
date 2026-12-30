// The farmyard: about twelve big things with simple shapes. The picture is built from the same shapes the ball bounces off.
import { rot, bound, BR } from './flight.js';
const box = (x, y, z, w, h, d, yaw = 0, pitch = 0, roll = 0) => ({ k: 'box', c: [x, y, z], h: [w / 2, h / 2, d / 2], m: rot(yaw, pitch, roll) }), cyl = (x, y, z, r, h, yaw = 0, pitch = 0, roll = 0) => ({ k: 'cyl', c: [x, y, z], r, hh: h / 2, m: rot(yaw, pitch, roll) }), cap = (x, y, z, r, h, yaw = 0, pitch = 0, roll = 0) => ({ k: 'cap', c: [x, y, z], r, hh: h / 2, m: rot(yaw, pitch, roll) }), sph = (x, y, z, r) => ({ k: 'sph', c: [x, y, z], r });
const PI = Math.PI, turn = (x, z, yaw) => (dx, y, dz) => [x + Math.cos(yaw) * dx + Math.sin(yaw) * dz, y, z - Math.sin(yaw) * dx + Math.cos(yaw) * dz];
// name, bounce, sound, maker(x, z, yaw)
export const THINGS = {
  barn: { name: 'BARN', e: .74, make: (x, z) => { const a = .62, w = 7.4, L = 2.75; return [box(x, 1.7, z, 7, 3.4, 3.4), box(x, 4.25, z + 1.12, w, .3, L, 0, a), box(x, 4.25, z - 1.12, w, .3, L, 0, -a)]; } },
  silo: { name: 'SILO', e: .8, make: (x, z) => [cyl(x, 2.9, z, 1.5, 5.8), sph(x, 5.8, z, 1.5)] },
  tank: { name: 'WATER TANK', e: .84, make: (x, z) => [sph(x, 3.75, z, 1.95), cyl(x, 1.1, z, .5, 2.2)] },
  bell: { name: 'BELL', e: .88, make: (x, z) => [cap(x, 2.7, z, .95, .7)] },
  coop: { name: 'HEN HOUSE', e: .76, make: (x, z, y) => { const T = turn(x, z, y), p = T(0, 2.2, .62), q = T(0, 2.2, -.62); return [box(x, .95, z, 2.6, 1.9, 2, y), box(...p, 3, .22, 1.7, y, .6), box(...q, 3, .22, 1.7, y, -.6)]; } },
  tractor: { name: 'TRACTOR', e: .8, make: (x, z, y) => { const T = turn(x, z, y); return [box(...T(.75, 1.05, 0), 1.9, .9, 1.1, y), box(...T(-.7, 1.55, 0), 1.3, 1.9, 1.3, y), cyl(...T(-.8, .95, .95), .95, .5, y, PI / 2), cyl(...T(-.8, .95, -.95), .95, .5, y, PI / 2), cyl(...T(1.25, .55, .8), .55, .4, y, PI / 2), cyl(...T(1.25, .55, -.8), .55, .4, y, PI / 2)]; } },
  cow: { name: 'COW', e: .82, make: (x, z, y) => { const T = turn(x, z, y); return [cap(...T(-.15, 1.35, 0), .72, 1.1, y, 0, PI / 2), sph(...T(1.2, 1.85, 0), .5)]; } },
  hay: { name: 'HAY ROLL', e: .7, make: (x, z, y) => [cyl(x, 1.25, z, 1.25, 2.2, y, PI / 2)] },
  melon: { name: 'MELON', e: .84, make: (x, z) => [sph(x, 1.1, z, 1.35)] },
  stall: { name: 'MARKET STALL', e: .98, make: (x, z, y) => { const T = turn(x, z, y); return [box(...T(0, 2.75, 0), 3.4, .24, 2.5, y, .36), box(...T(0, .55, -.1), 2.9, 1.1, 1, y)]; } },
  well: { name: 'WELL', e: .78, make: (x, z, y) => { const T = turn(x, z, y); return [cyl(x, .55, z, 1.1, 1.1), box(...T(0, 2.75, .5), 2.5, .2, 1.35, y, .6), box(...T(0, 2.75, -.5), 2.5, .2, 1.35, y, -.6)]; } },
  tyres: { name: 'TYRES', e: 1.04, make: (x, z) => [cyl(x, .85, z, 1.15, 1.7)] },
  // the harbour
  light: { name: 'LIGHTHOUSE', e: .8, make: (x, z) => [cyl(x, 2.8, z, 1.25, 5.6), sph(x, 6.1, z, 1.15)] },
  cont: { name: 'RED CONTAINER', e: .8, make: (x, z, y) => [box(x, 1.25, z, 4.6, 2.5, 2.1, y)] },
  cont2: { name: 'GREEN CONTAINERS', e: .8, make: (x, z, y) => [box(x, 1.1, z, 4.4, 2.2, 2, y), box(...turn(x, z, y)(-.5, 3.2, 0), 3, 2, 1.9, y + .16)] },
  inn: { name: 'BOAT HOUSE', e: .76, make: (x, z) => [box(x, 1.3, z, 5, 2.6, 2.6), box(x, 3.15, z + .85, 5.4, .26, 2.1, 0, .6), box(x, 3.15, z - .85, 5.4, .26, 2.1, 0, -.6)] },
  boat: { name: 'FISHING BOAT', e: .82, make: (x, z, y) => { const T = turn(x, z, y); return [box(...T(0, .5, 0), 4.4, 1.2, 1.9, y), box(...T(-.7, 1.7, 0), 1.7, 1.4, 1.4, y)]; } },
  buoy: { name: 'BUOY', e: 1, make: (x, z) => [cap(x, .9, z, .85, .9)] },
  barrels: { name: 'BARRELS', e: .92, make: (x, z) => [cyl(x - .62, .75, z + .3, .62, 1.5), cyl(x + .66, .75, z + .25, .62, 1.5), cyl(x, .75, z - .8, .62, 1.5), cyl(x, 2.2, z - .05, .62, 1.4)] },
  chest: { name: 'TREASURE', e: .8, make: (x, z, y) => [box(x, .65, z, 1.7, 1.3, 1.2, y)] },
  crates: { name: 'CRATES', e: 0, brk: 1, make: (x, z, y) => [box(x, 1.45, z, 3.3, 2.9, 1.05, y)] },
  cannon: { name: 'CANNON', e: 0, gunAt: (x, z) => [x, 2, z], make: (x, z) => [sph(x, 1.9, z, 1.3), cyl(x, .5, z, 1.15, 1)] },
  // moves over the water when the ball is hit, and stays on the other side: at = [mast x, mast z, radius, angle 1, angle 2]
  load: { name: 'CRANE LOAD', e: .84, mv: ([, , R, a, b], side) => { const f = side ? b : a, g = side ? a : b; return (t) => { const k = Math.max(0, Math.min(1, t / 3.4)), q = f + (g - f) * (k * k * (3 - 2 * k)); return [R * (Math.cos(q) - Math.cos(f)), 0, R * (Math.sin(q) - Math.sin(f))]; }; }, make: (x, z, R, a, b, side) => { const f = side ? b : a; return [box(x + R * Math.cos(f), 3.5, z + R * Math.sin(f), 2.8, 1.5, 1.9)]; } },
  mast: { name: 'CRANE', e: .8, make: (x, z) => [box(x, 4.3, z, 1.1, 8.6, 1.1), box(x, .5, z, 2, 1, 2)] },
  // comes up a second after the hit, looks around, goes down again
  whale: { name: 'WHALE', e: .95, mv: () => (t) => { if (t < 0) return [0, 0, 0]; const up = Math.max(0, Math.min(1, (t - .8) / .6)), dn = Math.max(0, Math.min(1, (t - 2.5) / .7)), e = (k) => k * k * (3 - 2 * k); return [0, -4.6 * (1 - e(up) * (1 - e(dn))), 0]; }, make: (x, z) => [cap(x, .7, z, 1.55, 1.6)] }
};
// ---------- the levels ----------
// place, name, start of the first hitter, things [x, z, turn], kit of the catcher, star 1 and 2 in likes, the feat of star 3, open: stars needed, new: one sentence
// Do not change the order: best videos and stars are kept by number.
export const LEVELS = [
  { place: 'farm', name: 'FARM', start: [-2.6, 1.2], kit: [], stars: [1500, 6000], feat: 'three', open: 0, want: 'bell', at: { barn: [-6.6, -6.6], silo: [-.9, -6.8], tank: [4.4, -6.4], bell: [9.6, -5.2], stall: [-9.6, -.4, PI / 2], coop: [9.4, 1, -PI / 2], tractor: [4.2, -1.4, .5], cow: [-5.4, 1.2, 2.7], hay: [1.2, 5.3, .5], melon: [-6.6, 5.4], well: [5.9, 4.9, .3], tyres: [-1.4, -2.2] } },
  { place: 'farm', name: 'FARM 2', start: [3, 1.6], kit: ['pan', 'tramp'], stars: [2500, 8000], feat: 'clean', open: 2, want: 'stall', at: { barn: [5.6, -6.6], silo: [-.4, -6.8], tank: [-5.6, -6.4], bell: [-10, -4.6], stall: [9.6, 0, -PI / 2], coop: [-9.4, 1.4, PI / 2], tractor: [-3.4, 4.9, -.4], cow: [-4.6, -1.6, .3], hay: [5.4, 5, -.6], melon: [.4, -1.8], well: [6.4, -.8, .2], tyres: [-7, 5.6] }, new: 'New: put down a pan and a trampoline. They count.' },
  { place: 'farm', name: 'FARM 3', start: [0, 2.6], kit: ['pan', 'tramp', 'gutter'], stars: [3000, 9000], feat: 'quick', open: 6, want: 'coop', at: { barn: [-1.2, -6.6], silo: [-7.2, -6.6], tank: [6.2, -6.4], bell: [10, -3.6], stall: [-9.7, 1.6, PI / 2], coop: [9.3, 4.4, -PI / 2], tractor: [-4.4, -1.4, .9], cow: [5, 4.8, 3.6], hay: [-5.6, 5.4, 1.2], melon: [4.6, -.6], well: [-.2, -1.4, 0], tyres: [1, 6.2] }, new: 'New: a gutter. The ball rolls along it.' },
  { place: 'harbour', name: 'HARBOUR', start: [-6.6, 1.6], kit: [], stars: [1500, 6500], feat: 'skip', open: 1, want: 'chest', lands: [[-12, -8, -3.2, 8], [3.2, -8, 12, 8], [-3.8, 5.5, 3.8, 7.5, 1], [-1.6, -8, 1.6, -5.8, 1]], new: 'New: a flat, fast ball skips on the water. A steep one sinks!',
    at: { light: [-10, -6], cont: [-6, -6.5], mast: [0, -7], load: [0, -7, 6.4, 2.75, .39], boat: [0, -2.6], buoy: [.2, 3], stall: [-10, 1, PI / 2], barrels: [-5.6, -2.6], inn: [7.6, -6.2], cont2: [10.4, -.6, PI / 2], crates: [7.4, 3.4, .45], chest: [9.4, 5.6, -.5] } },
  { place: 'harbour', name: 'HARBOUR 2', start: [-8.6, -1.2], kit: ['pan'], stars: [2500, 9000], feat: 'gun', open: 4, want: 'buoy', lands: [[-12, -8, 12, -3.2], [-12, -4, -5.8, 8], [6, -4, 12, 8]], new: 'New: a cannon. The one who catches points it: click where the ball should go.',
    at: { inn: [-1, -6.3], light: [10.2, -6.2], cont: [-8.4, -6.4], cannon: [4.6, -5], boat: [-1.4, 1.2, .5], buoy: [3.4, 4], stall: [-10.2, 2, PI / 2], cont2: [10.4, 4.6, PI / 2], barrels: [8.2, -.6], bell: [-9.8, 6], tyres: [-3.2, -4.6] } },
  { place: 'harbour', name: 'WHALE BAY', start: [0, 1.6], kit: ['pan', 'tramp'], stars: [3000, 9000], feat: 'whale', open: 8, want: 'chest', lands: [[-12, -8, -7, 8], [-3.2, -3.4, 3.2, 4], [7, -8, 12, 8], [-1.8, -8, 1.8, -5.6, 1]], new: 'New: the whale comes up one second after the hit. Send the ball high enough.',
    at: { light: [0, -6.9], cannon: [0, -1.8], whale: [5.1, 0], boat: [-5.1, -4.2, PI / 2], buoy: [-5, 3.6], cont: [-10.2, -5, PI / 2], stall: [-10.4, 1.6, PI / 2], barrels: [-8.6, 5.6], cont2: [10.3, -5, PI / 2], bell: [10.2, .8], crates: [8.9, 4.6, -.4], chest: [10.7, 6.4, -.4], tyres: [2, 2.9] } }
];
// Star 3: something to do in ONE video, and post it. f: counters of the video, S: the state
export const FEATS = {
  three: { text: '3 new things in one hit', done: (f) => f.max >= 3, prog: (f) => `` }, clean: { text: '8 things without a miss', done: (f, S) => S.used.length >= 8 && !f.miss, prog: (f, S) => f.miss ? 'missed' : `${S.used.length} of 8` }, quick: { text: '9 things in 5 hits or less', done: (f, S) => S.used.length >= 9 && f.hits <= 5, prog: (f, S) => `${S.used.length} in ${f.hits}` },
  skip: { text: 'Skip on the water in 5 hits', done: (f) => f.skip >= 5, prog: (f) => `${f.skip} of 5` }, gun: { text: 'Cannon hit with 3 new things', done: (f) => f.gun >= 3, prog: (f) => `` }, whale: { text: 'Whale and 2 more things in one hit', done: (f) => f.whale >= 3, prog: (f) => `` }
};
export const GADGETS = {
  pan: { name: 'PAN', e: .98, make: (x, z, y) => { const T = turn(x, z, y); return [cyl(...T(0, 1.75, 0), 1.35, .16, y, PI / 2 - .5)]; } },
  tramp: { name: 'TRAMPOLINE', e: .9, up: 8.6, make: (x, z, y) => [cyl(x, .75, z, 1.5, .24, y, .2)] },
  gutter: { name: 'GUTTER', e: .5, make: (x, z, y) => { const T = turn(x, z, y); return [box(...T(0, 2.3, 0), 1.3, .2, 5, y, .14)]; }, roll: (x, z, y) => { const T = turn(x, z, y), a = T(0, 2.3 + .35 + .1, -2.5), b = T(0, 2.3 - .35 + .1, 2.5), d = b.map((v, i) => v - a[i]), l = Math.hypot(...d); return { from: a, dir: d.map((v) => v / l), len: l }; } }
};
const cache = new Map();
export function thing(id, a, side = 0) { const k = id + a.join(',') + side; if (cache.has(k)) return cache.get(k); const d = THINGS[id], t = bound({ id, e: d.e, brk: d.brk, s: d.make(a[0], a[1], a[2] || 0, a[3], a[4], side) }); if (d.mv) t.mv = d.mv(a, side); cache.set(k, t); return t; }
export const gadget = (k, x, z, yaw = 0) => { const d = GADGETS[k]; return bound({ id: '+' + k, e: d.e, up: d.up, roll: d.roll?.(x, z, yaw), s: d.make(x, z, yaw) }); };
// where the cannon points when nobody has touched it: the middle of the yard
export const gunOf = (lv, g) => { const a = LEVELS[lv].at.cannon; if (!a) return null; const at = THINGS.cannon.gunAt(...a); g ??= [a[0] > 3 ? -4 : 4, BR, -1]; return { at, q: g.slice(0, 3), air: g[3] || Math.max(1, Math.min(2.4, .8 + Math.hypot(g[0] - at[0], g[2] - at[2]) * .085)) }; };
// level + gadgets [[kind, x, z, yaw]] + what has happened { m: { mover: side }, b: [broken], g: cannon [x,y,z] } -> the list the ball flies through
export const world = (lv, gads = [], st = {}) => { const L = LEVELS[lv], W = [...Object.entries(L.at).filter(([id]) => !st.b?.includes(id)).map(([id, a]) => { const t = thing(id, a, st.m?.[id] || 0); return id === 'cannon' ? { ...t, gun: gunOf(lv, st.g) } : t; }), ...gads.map((g) => gadget(...g))]; W.lands = L.lands; W.k = L.k || 0; return W; };
// The rings the catcher may start in: round the hitter, and on every other quay at the nearest place
export const CIRCLE = 3; export const rings = (lv, at) => { const o = [[at[0], at[2], CIRCLE]]; for (const l of LEVELS[lv].lands || []) { if (l[4] || at[0] > l[0] && at[0] < l[2] && at[2] > l[1] && at[2] < l[3]) continue; const c = (v, a, b) => a + 2 > b - 2 ? (a + b) / 2 : Math.max(a + 2, Math.min(b - 2, v)), x = c(at[0], l[0], l[2]), z = c(at[2], l[1], l[3]); if (Math.hypot(x - at[0], z - at[2]) > 3.6) o.push([x, z, CIRCLE]); } return o; };
export const nameOf = (id) => id === 'water' ? 'WATER SKIP' : id[0] === '+' ? GADGETS[id.slice(1)].name : THINGS[id].name;
// The camera's usual place, here so that the bots point with the same eyes.
export const EYE = { p: [0, 23.6, 20.2], to: [0, .6, -1.75], fov: 36 };
