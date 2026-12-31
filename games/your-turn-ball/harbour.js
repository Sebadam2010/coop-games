// The harbour in the evening: a quay, a container quay with a big crane, an island, a ship. Everything else is water: skip over it or get wet.
import { frame } from './flight.js';
const H = Math.hypot, sm = (d, w = 2.4) => { const k = Math.max(0, Math.min(1, d / w)); return k * k * (3 - 2 * k); };
export const ISLAND = [-12, -46, 15], ROCK = [-66, -18, 9];
const isle = (x, z) => { const d = H(x - ISLAND[0], (z - ISLAND[1]) * 1.12); return d < ISLAND[2] ? 2.4 * sm(ISLAND[2] - d, 12) : 0; }, rock = (x, z) => { const d = H(x - ROCK[0], z - ROCK[1]); return d < ROCK[2] ? 3 * sm(ROCK[2] - d, 5) : 0; };
const quay = (x, z) => 1.3 * Math.max(sm(z - 36, 1.6), sm(x - 38, 1.6)); // the two stone quays
export const gh = (x, z) => Math.max(quay(x, z), isle(x, z), rock(x, z)) + (z > 72 ? 9 * sm(z - 72, 34) : 0) + (x > 74 ? 5 * sm(x - 74, 26) : 0);
export const wet = (x, z, m = 0) => m ? [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].some(([a, b]) => gh(x + a, z + b) < .06) : gh(x, z) < .06;
export const HOUSES = [[-34, 58, 9, 9, 5.6, 'z', '#f1c7a0', '#8a4a3c'], [-22, 59, 9, 10, 6.4, 'z', '#a9c9d8', '#5b6472'], [-10, 58, 9, 9, 5.4, 'z', '#f3e3c2', '#a5503a'], [16, 59, 10, 9, 6, 'z', '#e59a86', '#5d5560'], [28, 58, 9, 9, 5.2, 'z', '#d9e2c4', '#94503c'], [-48, 57, 11, 9, 5.4, 'x', '#c9564a', '#6d5a50', 'barn']];
// containers: x, z, how many high, turned (1 = along z), colours
const CC = ['#c8483a', '#2f7fa8', '#d99a2b', '#4c8a52', '#7a5aa0', '#d7d2c4'];
export const STACKS = [[45, -52, 3, 0], [58, -52, 1, 0], [60, -38, 2, 1], [68, -56, 3, 0], [52, -26, 1, 1], [60, -20, 2, 0], [66, 6, 2, 1], [58, 24, 1, 0], [48, 28, 2, 0], [70, 30, 3, 1], [45, -66, 2, 0], [62, -68, 1, 1], [72, -30, 2, 1]];
export const CRATES = STACKS.flatMap(([x, z, n, t], i) => Array.from({ length: n }, (_, k) => [x, 1.3 + 1.35 + k * 2.7, z, t ? 2.5 : 6, 1.35, t ? 6 : 2.5, CC[(i * 2 + k * 3) % 6]]));
export const CRANE = { x: 47, z: -4, top: 23.4, arm: 23 };
const PIER = [0, 32, 3, 9]; // the little wooden pier with the tee
export const LAND = { gh, wet, houses: HOUSES, limit: 99, surf: (x, z) => H(x - ISLAND[0], z - ISLAND[1]) < 6.5 ? 'green' : isle(x, z) > .05 ? 'sand' : rock(x, z) > .05 ? 'stone' : z > 73 || x > 75 ? 'grass' : 'stone',
  trees: [[-58, 78], [-30, 80], [-8, 82], [14, 80], [36, 78], [58, 76], [80, 50], [84, 20], [86, -14], [84, -44], [-20, -53, .7], [-3, -52, .7]],
  boxes: [...CRATES.map(([x, y, z, a, b, c]) => [x, y, z, a, b, c, { tag: 'metal' }]), [CRANE.x, 6, CRANE.z, 1.3, 6, 1.3, { tag: 'metal' }], [ROCK[0], 9, ROCK[1], 2.3, 7, 2.3, { tag: 'stone' }], [PIER[0], 1.15, PIER[1], PIER[2], .2, PIER[3], { tag: 'wood' }]],
  props: [['barrel', -4, 44], ['barrel', -5.2, 44.3], ['barrel', -4.5, 43], ['crate', 17, 47], ['crate', 18.1, 47.2], ['crate', 17.5, 47, 1], ['crate', 12, 42], ['barrel', 22, 41], ['barrel', 23, 42], ['bin', -14, 44], ['crate', 41, 14], ['crate', 42.2, 14.2], ['crate', 41.5, 14, 1], ['barrel', 44, -16], ['barrel', 45.2, -16.4], ['barrel', 44.6, -17.6], ['crate', 52, -40], ['barrel', 52, -36], ['barrel', 53, -35], ['pump', -20, -44], ['pump', -4, -42], ['crate', -8, -38], ['barrel', -18, -39], ['crate', 42, 20], ['crate', 60, -44], ['barrel', 50, 12]] };
// ---- the ship: one stiff piece that rolls in the waves.  its own middle is the deck
export const SHIP = { x: -8, z: -14, y: 4.6, L: 21, W: 8 };
const ship = (t) => frame([SHIP.x, SHIP.y + Math.sin(t * .9) * .35, SHIP.z], Math.sin(t * .82) * .155, 0, Math.sin(t * .53 + 1) * .05), { L: SL, W: SW } = SHIP, wood = { tag: 'wood' };
// x, y (deck = 0), z, half sizes
export const DECK = [[0, -.4, 0, SL, .4, SW, wood], [0, -2.6, 0, SL - 1, 1.9, SW - 1, wood], [-SL + 3.4, 1.7, 0, 3.4, 1.7, 5, wood], // hull, cabin
  [-5, .5, -SW + .15, 11, .5, .15, wood], [15.2, .5, -SW + .15, 5.6, .5, .15, wood], [-14, .5, SW - .15, 7, .5, .15, wood], [8.5, .5, SW - .15, 12.4, .5, .15, wood], [SL - .15, .5, 0, .15, .5, SW, wood], // railings, two gaps
  [3, 5, 0, .35, 5, .35, wood], [-9, 4, 0, .3, 4, .3, wood], [7.6, .7, -3.4, 1, .7, 1, wood], [9.8, .7, 3, 1, .7, 1.6, wood], [-3.4, .7, 3.6, 1.4, .7, 1, wood], [12.4, .6, -.4, .6, .6, 2.1, wood]];
const sail = (id, r, sp, off, to) => ({ id, kind: 'sail', to, T: 2, up: 3.4, mv: (t) => { const a = Math.sin(t * sp + off); return [r[0] + r[2] * a, 3.5 + Math.sin(t * 1.3 + off) * .2, r[1] + r[3] * a, r[4]]; } });
export const HOLES = [
  { land: 'harbour', name: 'Skipping stone', idea: 'Hit low. Ball up on the water: you skip', par: 3, tee: [0, 26, 1.35], flag: [-12, -46], cup: .75, duel: 1, keep: 9, look: [0, 0], things: [
    sail('s1', [14, -6, 12, 4, 0], .42, 0, [-6, 5, -34]), sail('s2', [-34, -14, 10, -6, 0], .5, 2, [-15, 5, -36]), { id: 'y2', kind: 'buoy', x: -12, z: -10, up: .9, to: [-12, 2.5, -31], T: 1.5 }, { id: 'y3', kind: 'buoy', x: 20, z: -24, up: .9, to: [0, 4, -38], T: 1.7 } ] },
  { land: 'harbour', name: 'Storm deck', idea: 'Land on the ship. Ball up and roll into the hole', par: 3, tee: [-26, 41], flag: [16.6, 5, .1], on: 'ship', cup: .7, wind: 1, keep: 0, look: [0, 0], decks: [{ id: 'ship', R: 24, boxes: DECK, mv: ship }], things: [
    { id: 'y1', kind: 'buoy', x: 12, z: 8, up: .9, to: [2, 9, -10], T: 1.6 }, { id: 'y2', kind: 'buoy', x: -14, z: 10, up: .9, to: [-6, 9, -12], T: 1.6 }, { id: 's1', kind: 'sail', to: [8, 9, -14], T: 1.8, mv: (t) => [30 + 5 * Math.sin(t * .4), 3.5, 2 + 6 * Math.sin(t * .4), .6] } ] },
  { land: 'harbour', name: 'The crane', idea: 'Hang on the hook. Your brother turns the crane, you let go', par: 3, tee: [6, 44], flag: [45, -52, 9.4], arm: -2.25, cup: 1.25, wind: 0, keep: 9, look: [30, -10], things: [
    { id: 'h1', kind: 'hook', tower: [CRANE.x, CRANE.z], arm: CRANE.arm, top: CRANE.top, rope: 13.5, fl: 1.25 }, { id: 't1', kind: 'tramp', x: 22, z: 41, up: 1, to: [29.1, 9.2, 10.4], T: 1.7 }, { id: 't3', kind: 'tramp', x: 45, z: -34, up: 1, to: [45, 13, -51], T: 1.8 }, { id: 't4', kind: 'tramp', x: 46, z: -44, up: 1, to: [45, 11, -51.5], T: 1.7 } ] },
];
