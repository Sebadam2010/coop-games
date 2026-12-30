// The farmyard: about twelve big things with simple shapes. The picture is built from the same shapes the ball bounces off.
import { rot, bound } from './flight.js';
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
  tyres: { name: 'TYRES', e: 1.04, make: (x, z) => [cyl(x, .85, z, 1.15, 1.7)] }
};
// Three yards with the same things: the buildings stay at the back, the rest moves.
export const YARDS = [
  { start: [-2.6, 1.2], at: { barn: [-6.6, -6.6], silo: [-.9, -6.8], tank: [4.4, -6.4], bell: [9.6, -5.2], stall: [-9.6, -.4, PI / 2], coop: [9.4, 1, -PI / 2], tractor: [4.2, -1.4, .5], cow: [-5.4, 1.2, 2.7], hay: [1.2, 5.3, .5], melon: [-6.6, 5.4], well: [5.9, 4.9, .3], tyres: [-1.4, -2.2] } },
  { start: [3, 1.6], at: { barn: [5.6, -6.6], silo: [-.4, -6.8], tank: [-5.6, -6.4], bell: [-10, -4.6], stall: [9.6, 0, -PI / 2], coop: [-9.4, 1.4, PI / 2], tractor: [-3.4, 4.9, -.4], cow: [-4.6, -1.6, .3], hay: [5.4, 5, -.6], melon: [.4, -1.8], well: [6.4, -.8, .2], tyres: [-7, 5.6] } },
  { start: [0, 2.6], at: { barn: [-1.2, -6.6], silo: [-7.2, -6.6], tank: [6.2, -6.4], bell: [10, -3.6], stall: [-9.7, 1.6, PI / 2], coop: [9.3, 4.4, -PI / 2], tractor: [-4.4, -1.4, .9], cow: [5, 4.8, 3.6], hay: [-5.6, 5.4, 1.2], melon: [4.6, -.6], well: [-.2, -1.4, 0], tyres: [1, 6.2] } }
];
export const GADGETS = {
  pan: { name: 'PAN', e: .98, make: (x, z, y) => { const T = turn(x, z, y); return [cyl(...T(0, 1.75, 0), 1.35, .16, y, PI / 2 - .5)]; } },
  tramp: { name: 'TRAMPOLINE', e: .9, up: 8.6, make: (x, z, y) => [cyl(x, .75, z, 1.5, .24, y, .2)] },
  gutter: { name: 'GUTTER', e: .5, make: (x, z, y) => { const T = turn(x, z, y); return [box(...T(0, 2.3, 0), 1.3, .2, 5, y, .14)]; }, roll: (x, z, y) => { const T = turn(x, z, y), a = T(0, 2.3 + .35 + .1, -2.5), b = T(0, 2.3 - .35 + .1, 2.5), d = b.map((v, i) => v - a[i]), l = Math.hypot(...d); return { from: a, dir: d.map((v) => v / l), len: l }; } }
};
const cache = new Map();
export function thing(id, a) { const k = id + a.join(','); if (cache.has(k)) return cache.get(k); const d = THINGS[id], t = bound({ id, e: d.e, s: d.make(a[0], a[1], a[2] || 0) }); cache.set(k, t); return t; }
export const gadget = (k, x, z, yaw = 0) => { const d = GADGETS[k]; return bound({ id: '+' + k, e: d.e, up: d.up, roll: d.roll?.(x, z, yaw), s: d.make(x, z, yaw) }); };
// yard number + gadgets [[kind, x, z, yaw]] -> the list the ball flies through
export const world = (y, gads = []) => [...Object.entries(YARDS[y].at).map(([id, a]) => thing(id, a)), ...gads.map((g) => gadget(...g))];
export const nameOf = (id) => id[0] === '+' ? GADGETS[id.slice(1)].name : THINGS[id].name;
// The camera's usual place, here so that the bots point with the same eyes.
export const EYE = { p: [0, 23.6, 20.2], to: [0, .6, -1.75], fov: 36 };
