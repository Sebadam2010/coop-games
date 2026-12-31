// Your Turn, Ball: the village as plain numbers (no three.js): hills, houses, water, and for each hole the things that throw you on.
// x to the right, z towards the first tee, y up, metres. A thing always throws the same way: at `to`, in `T` seconds (worked out in flight.js).
const bump = (x, z, cx, cz, r, h) => { const d = Math.hypot(x - cx, z - cz) / r; return d >= 1 ? 0 : h * (1 - d * d) ** 2; };
export const HILLS = [[0, 64, 40, 11], [-72, 8, 34, 10], [58, -58, 38, 12], [6, -72, 20, 2.2], [62, 14, 22, 1.8], [-50, 46, 20, 1.6], [-30, 84, 40, 7], [90, -14, 40, 9], [-84, -50, 46, 12], [20, -112, 50, 10], [92, 56, 46, 10], [-90, 70, 40, 9]];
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
export const TREES = [[-40, 66], [-23, -14], [23, 34], [22, -2, .8], [44, -7], [-30, 47], [-13, -48, .8], [25, -52], [48, 1], [48, -20], [-46, -18], [-45, 24], [-22, -50], [40, 36], [-14, 46], [14, 44], [-58, -10], [-56, 30], [50, 34], [70, -6], [30, -72], [-10, -78], [-26, -66], [-62, 52], [-34, 58], [22, 62], [44, 56], [72, 32], [70, -36], [-48, -52], [-66, -30], [40, -84], [4, -92], [-46, 76], [64, 60]];
// ---- the three holes ----
// thing: [id, kind, x, y above the ground, z, yaw in degrees, [aim x, y, z], seconds in the air]
export const LEVELS = [
  { name: 'Down the high street', par: 2, tee: [0, 62], flag: [6, -68], look: [0, -30], things: [
    ['a1', 'awning', -7.4, 3.3, 24, 90, [4.5, 2, 5], 1.6], ['a2', 'awning', 7.4, 3.2, 12, -90, [-3, 2, -8], 1.6], ['t1', 'tramp', 1.5, 1, 21, 0, [5, 3, -4], 1.9],
    ['p1', 'parasol', 6, 2.7, -3, 0, [3, 5, -20], 1.6], ['p2', 'parasol', -5, 2.7, -9, 0, [-1, 5, -23], 1.5], ['w1', 'washing', 0, 4.6, -24, 0, [-3, 1.5, -43], 1.6],
    ['g1', 'window', 13, 3.4, -22.1, 0, [7, 1, -61], 2.7], ['c1', 'cow', -5.5, 1.3, -45, 12, [1.5, 2, -61], 1.6], ['b1', 'bell', 32, 12.6, 3, 0, [15, 3, -26], 2.2],
  ] },
  { name: 'Over the church', par: 2, tee: [-68, 8], flag: [62, 14], look: [0, 8], things: [
    ['a1', 'awning', -33, 3.3, 17.7, 0, [-14, 3, 23], 1.6], ['t1', 'tramp', -25.5, 1, 4.5, 90, [-10, 6, 7.5], 1.8], ['w1', 'washing', -20.5, 4.6, 8.5, 90, [-4, 3, 7], 1.6], ['c1', 'cow', -19, 1.3, 25.8, 90, [-3, 4, 25], 1.6],
    ['p1', 'parasol', -2, 2.7, 5.5, 0, [12, 6, -1], 1.6], ['p3', 'parasol', 2, 2.7, 21.5, 0, [18, 9, 19.5], 1.8], ['t3', 'tramp', 12, 1, 0, 80, [27, 12, 3], 1.8], ['b1', 'bell', 32, 12.6, 3, 90, [48, 3, 9], 1.9], ['t2', 'tramp', 22.5, 1, 17, 80, [38, 6, 13], 1.8],
    ['c2', 'cow', 41, 1.3, 13, 90, [55, 3, 11], 1.6], ['p2', 'parasol', 50, 2.7, 8, 0, [59, 2, 13], 1.4], ['g1', 'window', -9, 3, 16, 90, [8, 5, 19], 1.9],
  ] },
  { name: 'All the way home', par: 2, tee: [54, -56], flag: [-50, 46], look: [0, 0], things: [
    ['a1', 'awning', 36, 3.3, -25.6, 0, [22, 4, -14], 1.8], ['c1', 'cow', 25, 1.3, -39, -60, [18, 5, -21], 1.6], ['b1', 'bell', 32, 12.6, 3, -90, [8, 3, 3], 2], ['t1', 'tramp', 18.5, 1, -15, -50, [5, 5, -5], 1.7], ['p3', 'parasol', 24.5, 2.7, -19, 0, [8, 7, -7], 1.9],
    ['w1', 'washing', 3, 4.6, -3, -60, [-4, 3, 13], 1.7], ['p1', 'parasol', 5, 2.7, 5, 0, [-4, 5, 20], 1.7], ['g1', 'window', -8.4, 3.6, 16, 90, [-27, 3, 27], 2.3], ['t2', 'tramp', -4, 1, 24, -65, [-23, 4, 35], 3], ['c2', 'cow', -21, 1.3, 30, -60, [-38, 2, 39], 1.8], ['t4', 'tramp', -21, 1, 41, -80, [-39, 3, 42], 1.8], ['p2', 'parasol', -36, 2.7, 43, 0, [-46, 2, 46], 1.3],
  ] },
];
