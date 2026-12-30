// The farmyard: about twelve big things with simple shapes. The picture is built from the same shapes the ball bounces off.
import { rot, bound, gy, BR } from './flight.js';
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
  // the mountain
  cabin: { name: 'CABIN', e: .76, make: (x, z) => [box(x, 1.3, z, 4.8, 2.6, 2.8), box(x, 3.2, z + .95, 5.4, .3, 2.4, 0, .66), box(x, 3.2, z - .95, 5.4, .3, 2.4, 0, -.66)] },
  pine: { name: 'PINE TREE', e: .72, make: (x, z) => [sph(x, 1.9, z, 1.35), sph(x, 3.4, z, .9), cap(x, 4.5, z, .4, .5)] }, pine2: { name: 'TALL PINE', e: .72, make: (x, z) => [sph(x, 1.9, z, 1.35), sph(x, 3.4, z, .9), cap(x, 4.5, z, .4, .5)] },
  igloo: { name: 'IGLOO', e: .84, make: (x, z) => [sph(x, .25, z, 1.95)] }, snowman: { name: 'SNOWMAN', e: .8, make: (x, z) => [sph(x, .9, z, 1.05), sph(x, 2.35, z, .75), sph(x, 3.35, z, .52)] },
  rock: { name: 'ROCK', e: .86, make: (x, z) => [sph(x, .3, z, 1.55)] }, tub: { name: 'HOT TUB', e: .9, make: (x, z) => [cyl(x, .6, z, 1.45, 1.2)] },
  cat: { name: 'SNOW PLOUGH', e: .8, make: (x, z, y) => { const T = turn(x, z, y); return [box(...T(0, .75, 0), 3.2, 1.3, 1.9, y), box(...T(-.4, 1.95, 0), 1.5, 1.3, 1.6, y), box(...T(1.9, .75, 0), .35, 1.4, 2.6, y)]; } },
  ice1: { name: 'ICE WALL', e: 0, brk: 1, make: (x, z, y) => [box(x, 1.5, z, 3.6, 3, .9, y)] }, ice2: { name: 'OTHER ICE WALL', e: 0, brk: 1, make: (x, z, y) => [box(x, 1.5, z, 3.6, 3, .9, y)] },
  jump: { name: 'SKI JUMP', e: .5, make: (x, z, y) => { const T = turn(x, z, y); return [box(...T(0, 2.9, 0), 1.7, .22, 5.6, y, .16), box(...T(0, 1.4, -2.1), 1.2, 2.8, .5, y)]; }, roll: (x, z, y, h) => { const T = turn(x, z, y), a = T(0, h + 2.9 + .446 + .11, -2.77), b = T(0, h + 2.9 - .446 + .11, 2.77), d = b.map((v, i) => v - a[i]), l = Math.hypot(...d); return { from: a, dir: d.map((v) => v / l), len: l, out: [5.4, 5.2] }; } },
  // the ski lift: at = [x, z, 0, x2, z2]
  lift: { name: 'SKI LIFT', e: .86, flip: 2, mv: (a, side, K) => { const s = side ? -1 : 1, dx = (a[3] - a[0]) * s, dz = (a[4] - a[1]) * s; return (t) => { const k = Math.max(0, Math.min(1, t / 3.6)), e = k * k * (3 - 2 * k); return [dx * e, -K * dz * e, dz * e]; }; }, make: (x, z, y, x2, z2, side, K) => [side ? box(x2, 3.5 - K * (z2 - z), z2, 2.3, 1.7, 1.7) : box(x, 3.5, z, 2.3, 1.7, 1.7)] },
  // the fair
  wheel: { name: 'BIG WHEEL', e: .8, make: (x, z) => [cyl(x, 4.7, z, 2.7, .5, 0, PI / 2)] },
  ...Object.fromEntries(['RED', 'BLUE', 'GREEN'].map((n, i) => ['g' + i, { name: n + ' GONDOLA', e: .9, flip: 3, mv: (a, side) => { const w = (k) => PI / 2 + (i + k) * PI * 2 / 3, A = w(side); return (t) => { const k = Math.max(0, Math.min(1, t / 3.6)), q = w(side + k * k * (3 - 2 * k)); return [3.7 * (Math.cos(q) - Math.cos(A)), 3.7 * (Math.sin(q) - Math.sin(A)), 0]; }; }, make: (x, z, y, u, v, side) => { const q = PI / 2 + (i + side) * PI * 2 / 3; return [box(x + 3.7 * Math.cos(q), 4.7 + 3.7 * Math.sin(q) - .35, z, 1.7, 1.5, 1.7)]; } }])),
  carousel: { name: 'CAROUSEL', e: .84, make: (x, z) => [cyl(x, 1.5, z, 2, 3), sph(x, 1.9, z, 2.15)] }, tent: { name: 'CIRCUS TENT', e: .72, make: (x, z) => [cyl(x, 1.3, z, 2.3, 2.6), sph(x, 2.3, z, 2.05), cap(x, 4.4, z, .4, .8)] },
  striker: { name: 'STRONG MAN BELL', e: .86, make: (x, z) => [box(x, 2.9, z, 1, 5.8, .8), sph(x, 6.1, z, .75)] }, popcorn: { name: 'POPCORN', e: .82, make: (x, z, y) => [box(x, 1.5, z, 2, 3, 1.7, y)] }, cup: { name: 'TEACUP', e: .9, make: (x, z) => [cyl(x, .95, z, 1.35, 1.7)] },
  car: { name: 'BUMPER CAR', e: .92, make: (x, z, y) => [box(x, .75, z, 2.9, 1.5, 1.9, y)] }, balloons: { name: 'BALLOONS', e: 0, brk: 1, make: (x, z) => [sph(x, 2.9, z, 1.35)] },
  // bumpers give the ball more speed than it had
  drum: { name: 'PINK BUMPER', e: 1.3, make: (x, z) => [cyl(x, .9, z, 1.1, 1.8)] }, drum2: { name: 'BLUE BUMPER', e: 1.3, make: (x, z) => [cyl(x, .9, z, 1.1, 1.8)] }, drum3: { name: 'GREEN BUMPER', e: 1.3, make: (x, z) => [cyl(x, .9, z, 1.1, 1.8)] },
  hoop: { name: 'HOOP', e: 0, hoop: 1, make: (x, z) => [sph(x, 3.1, z, 1.2)] }, hoop2: { name: 'OTHER HOOP', e: 0, hoop: 1, make: (x, z) => [sph(x, 3.1, z, 1.2)] },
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
  load: { name: 'CRANE LOAD', e: .84, flip: 2, mv: ([, , R, a, b], side) => { const f = side ? b : a, g = side ? a : b; return (t) => { const k = Math.max(0, Math.min(1, t / 3.4)), q = f + (g - f) * (k * k * (3 - 2 * k)); return [R * (Math.cos(q) - Math.cos(f)), 0, R * (Math.sin(q) - Math.sin(f))]; }; }, make: (x, z, R, a, b, side) => { const f = side ? b : a; return [box(x + R * Math.cos(f), 3.5, z + R * Math.sin(f), 2.8, 1.5, 1.9)]; } },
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
  { place: 'harbour', name: 'WHALE BAY', start: [0, 1.6], kit: ['pan', 'tramp'], stars: [3000, 9000], feat: 'whale', open: 8, want: 'chest', lands: [[-12, -8, -7, 8], [-3.2, -3.4, 3.2, 4], [7, -8, 12, 8], [-1.8, -8, 1.8, -5.6, 1]], new: 'The whale comes up one second after the hit. Send the ball high enough.',
    at: { light: [0, -6.9], cannon: [0, -1.8], whale: [5.1, 0], boat: [-5.1, -4.2, PI / 2], buoy: [-5, 3.6], cont: [-10.2, -5, PI / 2], stall: [-10.4, 1.6, PI / 2], barrels: [-8.6, 5.6], cont2: [10.3, -5, PI / 2], bell: [10.2, .8], crates: [8.9, 4.6, -.4], chest: [10.7, 6.4, -.4], tyres: [2, 2.9] } },
  // k: how steep the ground is; ice: a frozen lake [x, z, half width, half depth]
  { place: 'snow', name: 'SNOW HILL', start: [-1.6, 2], kit: ['pan'], stars: [2000, 7500], feat: 'jump', open: 3, want: 'chest', k: .2, new: 'New: a ski jump, and ice walls. The ball breaks the ice and flies on.',
    at: { cabin: [-7.6, -6.2], pine: [-2.2, -6.5], cat: [4.4, -5.6, .3], bell: [9.8, -5.4], jump: [-5.4, -1.8, PI / 2], igloo: [3.6, -.8], pine2: [10.4, -.6], snowman: [-10, 2.8], ice1: [6.4, 2.4, .25], chest: [8.2, 5.2, -.4], tub: [-5, 5.4], rock: [1.4, 5.6] } },
  { place: 'snow', name: 'FROZEN LAKE', start: [-3, 4.6], kit: ['pan', 'tramp'], stars: [3000, 9000], feat: 'ice', open: 7, want: 'bell', k: .13, ice: [0, 1, 6.6, 3.9], new: 'New: you slide on the ice, so start running early. And the ski lift moves.',
    at: { cabin: [7.4, -6.3], igloo: [-9.4, -5.8], jump: [-1.6, -5.8, PI / 2], snowman: [.4, .6], ice1: [-7.4, 1.2, PI / 2 + .25], ice2: [7.6, 2, PI / 2 - .25], lift: [-9.4, 4.4, 0, 6.6, -2.6], chest: [-10.2, 1.2, 1.2], cat: [10.2, 1.8, 1.45], rock: [3.6, 6.4], pine: [-10.4, 6.2], bell: [10.2, -2.6], tub: [8.6, 6] } },
  { place: 'snow', name: 'SUMMIT', start: [2, 2.6], kit: ['pan', 'tramp', 'gutter'], stars: [5000, 13000], feat: 'summit', open: 12, want: 'chest', k: .28, new: 'Steep! Everything you know, on one mountain.',
    at: { bell: [1.6, -6.6], pine: [-3, -6.4], cabin: [9, -6.2], lift: [-9.6, -5.4, 0, 8.4, 2.8], jump: [5.6, -2.6, -PI / 2], ice1: [-6.6, -1.8, .2], chest: [-6.8, -4, .1], ice2: [-1.4, -3.4, -.15], igloo: [-9.8, 2.6], cannon: [-3.6, 2.2], snowman: [5.6, 5.6], rock: [-6.4, 6.2], pine2: [10.6, .2], tub: [9.4, 5.6] } },
  { place: 'fair', name: 'FUN FAIR', start: [-3.4, 3], kit: ['pan'], stars: [3000, 9000], feat: 'hoop', open: 9, want: 'balloons', new: 'New: fly through the hoop and the hit pays double. The big wheel turns with every hit.',
    at: { wheel: [0, -2.6], g0: [0, -2.6], g1: [0, -2.6], g2: [0, -2.6], tent: [-8.8, -5.6], carousel: [8.6, -5.4], hoop: [4.8, 2.6, .5], drum: [-6.4, .2], popcorn: [-10.2, 1.2, PI / 2], striker: [4.6, -6.6], cup: [9.8, .8], car: [-7.2, 5.6, .4], stall: [9.2, 5.6, -PI / 2 - .3], balloons: [1.6, 6] } },
  { place: 'fair', name: 'BUMPER PARK', start: [0, 4.4], kit: ['pan', 'tramp'], stars: [3500, 11000], feat: 'bump', open: 14, want: 'striker', new: 'New: bumpers shoot the ball off faster than it came.',
    at: { drum: [-4.2, -.6], drum2: [4.2, -.6], drum3: [0, -3.8], hoop: [-7.4, 2.8, .9], hoop2: [7.4, 2.8, -.9], tent: [-8.6, -5.6], striker: [-3.4, -6.7], popcorn: [3.6, -6.6, 0], carousel: [8.8, -5.4], car: [-10.4, -.6, 1.4], cup: [10.4, -.2], balloons: [0, .4], stall: [-4.4, 6.6, PI], tyres: [4.6, 6.2] } },
  { place: 'fair', name: 'GRAND FINALE', start: [-9.6, 1.6], kit: ['pan', 'tramp', 'gutter'], stars: [5000, 15000], feat: 'grand', open: 20, want: 'chest', lands: [[-5, -4, 5, 2.6], [-12, -8, 12, -6], [-12, -8, -7.4, 8], [7.4, -8, 12, 8], [-12, 5, 12, 8]], new: 'The last one! Water, cannon, hoops and the wheel.',
    at: { wheel: [0, -2.4], g0: [0, -2.4], g1: [0, -2.4], g2: [0, -2.4], cannon: [-3.4, 1], drum: [3.4, .9], hoop: [6.2, 3.8, .7], hoop2: [-6.2, -1.6, PI / 2], tent: [-9.6, -5.6], carousel: [9.6, -5.4], striker: [0, -7.2], popcorn: [10.4, .6, -PI / 2], cup: [-10.2, 5.4], balloons: [-2, 6.4], car: [4.6, 6.6, .1], crates: [9, 4, .8], chest: [10.6, 5.9, .8] } }
];
// Star 3: something to do in ONE video, and post it. f: counters of the video, S: the state
export const FEATS = {
  three: { text: '3 new things in one hit', done: (f) => f.max >= 3, prog: (f) => `` }, clean: { text: '8 things without a miss', done: (f, S) => S.used.length >= 8 && !f.miss, prog: (f, S) => f.miss ? 'missed' : `${S.used.length} of 8` }, quick: { text: '9 things in 5 hits or less', done: (f, S) => S.used.length >= 9 && f.hits <= 5, prog: (f, S) => `${S.used.length} in ${f.hits}` },
  skip: { text: 'Skip on the water in 5 hits', done: (f) => f.skip >= 5, prog: (f) => `${f.skip} of 5` }, gun: { text: 'Cannon hit with 3 new things', done: (f) => f.gun >= 3, prog: (f) => `` }, hoop: { text: 'Hoop hit with 2 new things', done: (f) => f.hoop >= 2, prog: () => '' }, bump: { text: '3 bumpers and 12 things in 8 hits', done: (f, S) => S.used.length >= 12 && f.hits <= 8 && ['drum', 'drum2', 'drum3'].every((d) => S.used.includes(d)), prog: (f, S) => `${S.used.length} in ${f.hits}` }, grand: { text: '14 things in 9 hits or less', done: (f, S) => S.used.length >= 14 && f.hits <= 9, prog: (f, S) => `${S.used.length} in ${f.hits}` },
  jump: { text: 'Ski jump and 2 more things in one hit', done: (f) => f.jump >= 3, prog: () => '' }, ice: { text: '12 things and both ice walls', done: (f, S) => S.used.length >= 12 && S.broken.length >= 2, prog: (f, S) => `${S.used.length} of 12` }, summit: { text: '13 things in 7 hits or less', done: (f, S) => S.used.length >= 13 && f.hits <= 7, prog: (f, S) => `${S.used.length} in ${f.hits}` },
  whale: { text: 'Whale and 2 more things in one hit', done: (f) => f.whale >= 3, prog: (f) => `` }
};
export const GADGETS = {
  pan: { name: 'PAN', e: .98, make: (x, z, y) => { const T = turn(x, z, y); return [cyl(...T(0, 1.75, 0), 1.35, .16, y, PI / 2 - .5)]; } },
  tramp: { name: 'TRAMPOLINE', e: .9, up: 8.6, make: (x, z, y) => [cyl(x, .75, z, 1.5, .24, y, .2)] },
  gutter: { name: 'GUTTER', e: .5, make: (x, z, y) => { const T = turn(x, z, y); return [box(...T(0, 2.3, 0), 1.3, .2, 5, y, .14)]; }, roll: (x, z, y) => { const T = turn(x, z, y), a = T(0, 2.3 + .35 + .1, -2.5), b = T(0, 2.3 - .35 + .1, 2.5), d = b.map((v, i) => v - a[i]), l = Math.hypot(...d); return { from: a, dir: d.map((v) => v / l), len: l }; } }
};
const cache = new Map();
const lift = (l, h) => { if (h) for (const s of l) s.c[1] += h; return l; };
export function thing(id, a, side = 0, k = 0) { const q = id + a.join(',') + side + '/' + k; if (cache.has(q)) return cache.get(q); const d = THINGS[id], h = gy({ k }, a[1]), t = bound({ id, e: d.e, brk: d.brk, s: lift(d.make(a[0], a[1], a[2] || 0, a[3], a[4], side, k), h) }); if (d.mv) t.mv = d.mv(a, side, k); if (d.hoop) { t.hoop = [Math.sin(a[2] || 0), Math.cos(a[2] || 0)]; t.c0 = t.s[0].c; t.r = 1.2; } if (d.roll) t.roll = d.roll(a[0], a[1], a[2] || 0, h); cache.set(q, t); return t; }
export const gadget = (k, x, z, yaw = 0, h = 0) => { const d = GADGETS[k], t = bound({ id: '+' + k, e: d.e, up: d.up, roll: d.roll?.(x, z, yaw), s: lift(d.make(x, z, yaw), h) }); if (t.roll) t.roll.from[1] += h; return t; };
// where the cannon points when nobody has touched it: the middle of the yard
export const gunOf = (lv, g) => { const a = LEVELS[lv].at.cannon; if (!a) return null; const L = LEVELS[lv], at = THINGS.cannon.gunAt(...a); at[1] += gy(L, a[1]); g ??= [a[0] > 3 ? -4 : 4, BR + gy(L, -1), -1]; return { at, q: g.slice(0, 3), air: g[3] || Math.max(1, Math.min(2.4, .8 + Math.hypot(g[0] - at[0], g[2] - at[2]) * .085)) }; };
// level + gadgets [[kind, x, z, yaw]] + what has happened { m: { mover: side }, b: [broken], g: cannon [x,y,z] } -> the list the ball flies through
export const world = (lv, gads = [], st = {}) => { const L = LEVELS[lv], W = [...Object.entries(L.at).filter(([id]) => !st.b?.includes(id)).map(([id, a]) => { const t = thing(id, a, st.m?.[id] || 0, L.k); return id === 'cannon' ? { ...t, gun: gunOf(lv, st.g) } : t; }), ...gads.map((g) => gadget(...g, gy(L, g[2])))]; W.lands = L.lands; W.k = L.k || 0; W.ice = L.ice; return W; };
// The rings the catcher may start in: round the hitter, and on every other quay at the nearest place
export const CIRCLE = 3; export const rings = (lv, at) => { const o = [[at[0], at[2], CIRCLE]]; for (const l of LEVELS[lv].lands || []) { if (l[4] || at[0] > l[0] && at[0] < l[2] && at[2] > l[1] && at[2] < l[3]) continue; const c = (v, a, b) => a + 2 > b - 2 ? (a + b) / 2 : Math.max(a + 2, Math.min(b - 2, v)), x = c(at[0], l[0], l[2]), z = c(at[2], l[1], l[3]); if (Math.hypot(x - at[0], z - at[2]) > 3.6) o.push([x, z, CIRCLE]); } return o; };
export const nameOf = (id) => id === 'water' ? 'WATER SKIP' : id[0] === '+' ? GADGETS[id.slice(1)].name : THINGS[id].name;
// The camera's usual place, here so that the bots point with the same eyes.
export const EYE = { p: [0, 23.6, 20.2], to: [0, .6, -1.75], fov: 36 };
