// The village: hills, houses, water, roads, and its three holes. A thing always throws the same way: at `to`, in `T` seconds (worked out in flight.js).
const bump = (x, z, cx, cz, r, h) => { const d = Math.hypot(x - cx, z - cz) / r; return d >= 1 ? 0 : h * (1 - d * d) ** 2; };
export const HILLS = [[0, 64, 40, 11], [-72, 8, 34, 10], [58, -58, 38, 12], [6, -72, 20, 2.2], [62, 14, 22, 1.8], [-50, 46, 20, 1.6], [-30, 84, 40, 7], [90, -14, 40, 9], [-84, -50, 46, 12], [20, -112, 50, 10], [92, 56, 46, 10], [-90, 70, 40, 9], [-58, 52, 13, 3.4]];
const pond = (x, z) => { let k = 1; for (const [a, b, w, d] of PONDS) { const e = Math.hypot((x - a) / w, (z - b) / d), q = Math.max(0, Math.min(1, (e - 1.05) / .7)); k = Math.min(k, q * q * (3 - 2 * q)); } return k; };
export const gh = (x, z) => { let y = 0; for (const [a, b, r, h] of HILLS) y += bump(x, z, a, b, r, h); return y && y * pond(x, z); };
export const PONDS = [[3, -53, 13, 4.2], [-34, 33, 7, 5]];                                   // x, z, half width, half depth
export const wet = (x, z, m = 0) => PONDS.some(([a, b, w, d]) => ((x - a) / (w + m)) ** 2 + ((z - b) / (d + m)) ** 2 < 1);
export const LIMIT = 98;
// x, z, width (x), depth (z), wall height, ridge along ('x' or 'z'), wall colour, roof colour, chimney side
export const HOUSES = [
  [-13, 34.5, 9, 9, 5.2, 'z', '#f6e3c0', '#c4543a'], [-13, 16, 9, 11, 6.4, 'z', '#f3c9b8', '#a8472f'], [-13.5, 1, 10, 10, 5, 'x', '#fbf1dc', '#c86a3e'], [-14, -25, 10, 9, 6, 'z', '#d8e4e6', '#8c4a3c'], [-13, -39, 9, 9, 5, 'x', '#f7dfa8', '#b9523a'],
  [13, 27, 9, 10, 5.6, 'z', '#dfe8cf', '#b34d34'], [13, 12, 9, 9, 4.8, 'x', '#fbe4d0', '#cf6b40'], [14, -27, 10, 9, 6.2, 'x', '#f8e8c4', '#a34731'], [14, -40, 9, 8, 5, 'z', '#e9d3dd', '#c05a3c'],
  [-33, 12, 9, 9, 5, 'x', '#f4ecd6', '#b04a35'], [-33, -4, 9, 9, 5.6, 'z', '#f2cfa4', '#9c4632'], [33, 24, 10, 9, 5.2, 'x', '#e2e9ec', '#bb5638'], [36, -32, 9, 10, 5.4, 'z', '#f7e2c2', '#c4603c'], [-34, -34, 13, 10, 5.4, 'x', '#b5493a', '#6d5a50', 'barn'],
];
export const CHURCH = { x: 32, z: -8, w: 9, d: 16, h: 7, tx: 32, tz: 3, tw: 5.4, th: 15 };       // nave and tower; the bell hangs in the open top
export const TREES = [[-40, 66], [-23, -14], [23, 34], [-30, 47], [-13, -48, .8], [25, -52], [48, 1], [48, -20], [-46, -18], [-45, 24], [-22, -50], [-14, 46], [14, 44], [-58, -14], [-56, 30], [50, 34], [70, -6], [30, -72], [-10, -78], [-26, -66], [-62, 52], [22, 62], [44, 56], [72, 32], [70, -36], [-48, -52], [-66, -30], [40, -84], [4, -92], [-46, 76], [64, 60]];
export const ROADS = [[[[0, 54], [1, 40], [0, 20], [0, -20], [1, -45], [-14, -52], [-18, -62], [6, -68]], 7], [[[0, 6], [-24, 6], [-26, 10], [-44, 10], [-68, 8]], 5], [[[8, -4], [23, 12], [42, 12], [42, -20], [23, -20], [23, 12]], 5.4], [[[42, 12], [62, 14]], 4], [[[18, -18], [27, -40], [33, -62]], 4.5], [[[-4, 22], [-24, 32], [-26, 41], [-40, 46]], 4.5]];
const road = (x, z) => ROADS.some(([l, w]) => l.some(([a, b], i) => { if (!i) return false; const [c, d] = l[i - 1], u = a - c, v = b - d, t = Math.max(0, Math.min(1, ((x - c) * u + (z - d) * v) / (u * u + v * v))); return Math.hypot(x - c - u * t, z - d - v * t) < w / 2; })) || Math.hypot((x - 1) / 17, (z + 9) / 12) < 1;
const C = CHURCH, ct = C.tw / 2, GARDEN = [-54, 47, 11]; // middle and half width of the walled garden
const wall = (x, z, w, d) => [x, gh(x, z) + 1.9, z, w, 2.7, d, { tag: 'stone' }];
export const BOXES = [[C.x, C.h / 2, C.z, C.w / 2, C.h / 2, C.d / 2], ...[-1, 1].map((s) => { const half = C.w / 2 + .5, a = 40 * Math.PI / 180, up = half * Math.tan(a); return [C.x + s * half / 2, C.h + up / 2 - .15, C.z, half / Math.cos(a) / 2, .15, C.d / 2 + .4, { rz: -s * a, tag: 'roof' }]; }), [C.x, C.h + 1.2, C.z, 2.4, 1.2, C.d / 2], [C.tx, 5.2, C.tz, ct, 5.2, ct, { tag: 'stone' }], ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([i, j]) => [C.tx + i * (ct - .3), 12.6, C.tz + j * (ct - .3), .3, 2.3, .3, { tag: 'stone' }]), [C.tx, 15.1, C.tz, ct + .2, .25, ct + .2, { tag: 'stone' }], [0, .5, -14, 2.1, .5, 2.1, { tag: 'stone' }],
  wall(GARDEN[0] + GARDEN[2], GARDEN[1], .4, GARDEN[2]), wall(GARDEN[0] - GARDEN[2], GARDEN[1], .4, GARDEN[2]), wall(GARDEN[0], GARDEN[1] + GARDEN[2], GARDEN[2], .4), wall(GARDEN[0], GARDEN[1] - GARDEN[2], GARDEN[2], .4)];
export const WALLS = BOXES.slice(-4);
// loose things that he knocks over: kind, x, z, how high above the ground, turned
export const PROPS = [['crate', -5.4, 27], ['crate', -5.6, 28.3], ['crate', -5.5, 27.6, 1], ['barrel', 5.2, 34], ['barrel', 6.5, 34.4], ['barrel', 5.9, 33.1], ['pot', -4.6, 12], ['pot', -4.6, 13.6], ['pot', 4.6, 17], ['pot', 4.6, 18.4], ['chair', 8.4, -1], ['chair', 3.4, -4.5], ['chair', -7.6, -8], ['chair', -3, -10.8], ['bin', 5, 7], ['bin', -5, -20], ['crate', 5, -20], ['crate', 6.1, -20.4], ['crate', 5.5, -20.2, 1], ['barrel', -6, -30], ['pot', 6, -31], ['pot', 6, -32.4], ['hay', -26, -28], ['hay', -26.4, -30], ['hay', -26.2, -29, 1.3], ['hay', -25, -27], ['sheep', -14, -58], ['sheep', -9, -64], ['sheep', -4, -60], ['sheep', 13, -62], ['sheep', 16, -57], ['sheep', 24, -64], ['sheep', 20, -66], ['fence', -8, -53], ['fence', -10, -53.4], ['fence', -6, -52.8], ['fence', 10, -57], ['fence', 12, -57], ['hay', -24, 24], ['hay', -25.4, 24.4], ['hay', -24.7, 24.2, 1.3], ['sheep', -18, 44], ['sheep', -30, 24], ['sheep', -40, 30], ['barrel', 27, 14.5], ['barrel', 28.2, 14.8], ['crate', 19, 1], ['crate', 19.2, 2.2], ['pot', 38, 18], ['pot', 28, 18], ['bin', 20, -14], ['sheep', 52, 12], ['sheep', 56, 5], ['sheep', -54, 4], ['sheep', -48, 12], ['fence', -38, 6.5], ['fence', -40, 6.5], ['pump', -50, 41], ['pump', -60, 43], ['pump', -48, 54]];
export const LAND = { gh, wet, surf: (x, z) => HOLES.some((h) => Math.hypot(x - h.flag[0], z - h.flag[1]) < 8) ? 'green' : road(x, z) ? 'stone' : 'grass', limit: LIMIT, houses: HOUSES, trees: TREES, boxes: BOXES, props: PROPS };
// two buses on a loop round the church, one every five seconds
const loop = (pts, r = 4) => { const seg = []; let len = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push([a, b, len, l]); len += l; } const at = (d) => { d = ((d % len) + len) % len; const q = seg.find((s) => d <= s[2] + s[3]) || seg[0], k = (d - q[2]) / q[3]; return [q[0][0] + (q[1][0] - q[0][0]) * k, q[0][1] + (q[1][1] - q[0][1]) * k]; }; return { len, at: (d) => { const a = at(d - r), b = at(d + r), m = at(d), e = .5; return [m[0] * (1 - e) + (a[0] + b[0]) / 2 * e, m[1] * (1 - e) + (a[1] + b[1]) / 2 * e, Math.atan2(b[0] - a[0], -(b[1] - a[1]))]; } }; };
const ring = loop([[23, 12], [23, -20], [42, -20], [42, 12]]), bus = (off) => (t) => { const [x, z, a] = ring.at(t * 10.6 + off * ring.len); return [x, 3.25, z, a]; };
// ---- the three holes ----
// thing: [id, kind, x, y above the ground, z, yaw in degrees, [aim x, y, z], seconds in the air]
export const HOLES = [
  { land: 'village', name: 'Down the high street', idea: 'Hit what glows', par: 2, tee: [0, 62], flag: [6, -68], glow: 1, things: [
    ['a1', 'awning', -7.4, 3.3, 24, 90, [4.5, 2, 5], 1.6], ['a2', 'awning', 7.4, 3.2, 12, -90, [-3, 2, -8], 1.6], ['t1', 'tramp', 1.5, 1, 21, 0, [5, 3, -4], 1.9],
    ['p1', 'parasol', 6, 2.7, -3, 0, [3, 5, -20], 1.6], ['p2', 'parasol', -5, 2.7, -9, 0, [-1, 5, -23], 1.5], ['w1', 'washing', 0, 4.6, -24, 0, [-3, 1.5, -43], 1.6],
    ['g1', 'window', 13, 3.4, -22.1, 0, [7, 1, -61], 2.7], ['c1', 'cow', -5.5, 1.3, -45, 12, [1.5, 2, -60], 1.6], ['b1', 'bell', 32, 12.6, 3, 0, [15, 3, -26], 2.2],
  ] },
  { land: 'village', name: 'Catch the bus', idea: 'Wait for the bus. It throws you where it drives', par: 2, tee: [-28, 20], flag: [38, -64], things: [
    { id: 'u1', kind: 'bus', drive: [13.5, 12], mv: bus(0) }, { id: 'u2', kind: 'bus', drive: [13.5, 12], mv: bus(.5) },
    ['p1', 'parasol', 6, 2.7, -3, 0, [12, 6, -16], 1.7], ['p2', 'parasol', -5, 2.7, -9, 0, [-1, 5, -23], 1.5], ['t1', 'tramp', 1.5, 1, -19, 0, [2, 5, -35], 1.7], ['c1', 'cow', 8, 1.3, -47, 60, [32, 4, -60], 2], ['g1', 'window', 14, 3.4, -36.1, 0, [31, 3, -59], 2.2],
  ] },
  { land: 'village', name: 'The walled garden', idea: 'Into the cannon. Your brother fires you over the wall', par: 2, tee: [44, 38], flag: [-51, 45], cup: 1.1, things: [
    { id: 'k1', kind: 'cannon', x: -3, z: 31, up: 1.5, yaw: -74 }, ['p3', 'parasol', 23, 2.7, 31, 0, [7, 5, 32], 1.6], ['t1', 'tramp', 6, 1, 25, -70, [-3, 4, 30], 1.4], ['a2', 'awning', 7.4, 3.2, 12, -90, [-5, 4, 22], 1.7],
    { id: 's1', kind: 'stack', x: -23, z: 40, up: 1.3, to: [-42, 8, 44], T: 1.7 }, ['c2', 'cow', -20, 1.3, 27, -60, [-27, 7, 38], 1.5], ['t4', 'tramp', -34, 1, 52, -80, [-46, 5, 47], 2],
  ] },
];
