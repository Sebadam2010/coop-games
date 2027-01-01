// The course: boxes [x0,x1,d0,d1,y0,y1], the train, the falling planks and two lines for the bots. Pure. kind tells the view what to dress a box as.
export const END = 508, TX = [13, 16.6], CAR = 18, GAP = 1, CARS = 8, LEN = CARS * (CAR + GAP), HER = -(CAR + GAP) - CAR / 2, ROOF = 4.5;
const bx = [], B = (kind, x0, x1, d0, d1, y1, y0 = y1 - .6, o = {}) => { const b = { kind, x0, x1, d0, d1, y0, y1, ...o }; bx.push(b); return b; };
const ramp = (kind, x0, x1, d0, d1, ya, yb, o) => B(kind, x0, x1, d0, d1, ya, Math.min(ya, yb) - .5, { s: yb, ...o });
// 1. the platform: over, under, up
B('platform', -9, 4, -14, 58, 1, -.5);
B('wall', -10, -9, -14, 60, 20, 0); // world.js draws the station itself; higher than it looks, so that nobody climbs on top
B('gates', -9, 4, 15, 15.5, 1.95, 1);
B('trolley', -6.4, -3.6, 27, 28.4, 2.05, 1); B('trolley', -.6, 2.2, 31, 32.4, 2.05, 1);
B('sign', -9, 4, 42, 43, 3.5, 2.1);
B('kiosk', -9, -5.6, 48, 53, 3.9, 1);
ramp('stairs', -9, 4, 56, 65, 1, 4);
// 2. the roofs of the platforms
B('roof', -9, 3.5, 65, 84, 4, 3.5); B('skylight', -6, .5, 75, 76.4, 4.85, 4);
B('roof', -9, 3.5, 89.5, 108, 4.6, 4.1); B('pipe', -9, 3.5, 99, 99.5, 5.5, 4.6);
B('roof', -8.5, 3, 114, 129, 4.6, 4.1);
// 3. walls left and right: whoever has the rose takes the other side
B('hoarding', -8.2, -7.6, 129, 152, 11, 2); B('pillar', -1.4, 2.8, 135.5, 144, 4.6, 0);
B('slab', -8.5, 3.5, 151, 161, 4.6); B('crate', -3.5, -1.2, 155, 156.2, 5.6, 4.6);
B('hoarding', 2.6, 3.2, 161, 184, 10, 2); B('pillar', -8, -3.8, 167.5, 176, 4.6, 0);
B('slab', -8.5, 3.5, 183, 200, 4.6);
// 4. the scaffolding: up, under, over, across
B('scaf', -8, 2.5, 198.4, 226, 7.2, 6.95, { thin: 0 }); B('net', -8, 2.5, 198, 198.4, 7.2, 4.6); B('net', -8, 2.5, 238, 238.4, 10, 7.2); B('net', -8, 2.5, 271, 271.4, 10, 6.2); B('bar', -8, 2.5, 212, 212.3, 9.2, 8.25);
B('scaf', -8, 2.5, 231, 262, 7.2, 6.95); B('scaf', -8, 2.5, 238.4, 262, 10, 9.75); B('pipes', -8, 2.5, 249, 249.6, 10.9, 10);
const P1 = B('plank', -3.6, -1.2, 262, 271.1, 10, 9.85, { off: true }); const S1 = B('board', -3.6, -1.2, 271.6, 271.9, 12, 10);
B('scaf', -8, 2.5, 262, 271, 7.2, 6.95); B('scaf', -8, 2.5, 271.4, 300, 10, 9.75); B('bar', -8, 2.5, 284, 284.3, 12, 11.05); B('pipes', -8, 2.5, 293, 293.6, 10.9, 10);
// 5. two girders in the sky, then a long wall
B('girder', -6, -3.8, 305, 322, 10, 9.3); B('girder', -.4, 1.8, 305, 322, 10, 9.3); B('girder', -6, -3.8, 327, 345, 10, 9.3); B('girder', -.4, 1.8, 327, 345, 10, 9.3); B('vent', -6, -3.8, 335, 335.6, 10.8, 10);
B('slab', -8, 2.5, 345, 354, 10);
// 6. the tin roof: slide, and fly
ramp('tin', -8, 2.5, 354, 392, 10, 2.6); B('bar', -8, 2.5, 374, 374.3, 8.6, 7.25); ramp('tin', -8, 2.5, 392, 398, 2.6, 4.4);
B('awning', -8, 2.5, 399.5, 411, 2, 1.6); B('roof', -8, 2.5, 411, 432, 4.6, 0); B('chimney', -6, -3.4, 419, 420.2, 5.6, 4.6); B('chimney', -1.5, 1.2, 425, 426.2, 5.6, 4.6);
// 7. wall to wall
B('hoarding', -7.1, -6.5, 432, 452, 12.5, 1); B('hoarding', .6, 1.2, 445, 466, 12.5, 1); B('pillar', -4.6, -1.2, 438, 447, 4.6, 0); B('pillar', -4.6, -1.2, 453, 461, 4.6, 0);
B('slab', -8, 3, 465, 484, 4.6, 0); B('crate', -7, -2, 474, 475.2, 5.6, 4.6);
// 8. the signal bridge over the line, and down on to the train
ramp('stairs', -8, 3, 484, 493, 4.6, 7.6); B('bridge', -8, 19.5, 493, END, 7.6, 7.1); B('box', 2, 4, 499, 500, 8.6, 7.6);
export const boxes = () => bx.map((b) => ({ ...b }));
// falling planks: the first to run into the board knocks it down, it bridges the gap for the one behind
export const PLANKS = [{ id: 0, plank: bx.indexOf(P1), board: bx.indexOf(S1) }];

export function trainBoxes() { const o = []; for (let i = 0; i < CARS; i++) { const r1 = -i * (CAR + GAP), r0 = r1 - CAR; o.push({ kind: 'car', i, x0: TX[0], x1: TX[1], y0: .9, y1: ROOF, r0, r1 }); if (i < CARS - 1) o.push({ kind: 'link', i, x0: TX[0] + .6, x1: TX[1] - .6, y0: .9, y1: ROOF - .5, r0: r0 - GAP, r1: r0 }); if (i !== 1) o.push({ kind: 'ac', i, x0: TX[0] + .5, x1: TX[1] - .5, y0: ROOF, y1: ROOF + .75, r0: r0 + 8, r1: r0 + 9.6 }); } return o; }

// Lines for bots and for the test: [d, x, action]. j = jump here, s/e = start / end of a slide, w = jump off the wall here. x is where to be at that d.
const start = [[0, null], [40, null, 's'], [44.5, null, 'e'], [57, -1.8], [83.3, null, 'j'], [107.3, null, 'j']];
const mid = [[210, null, 's'], [213.5, null, 'e'], [225.3, null, 'j'], [261.2, null, 'j'], [282.5, null, 's'], [286, null, 'e'], [299.2, null, 'j'], [321.2, null, 'j'], [347, null], [356, null, 's'], [376, null, 'e'], [397.3, -2, 'j']];
export const LINES = [
  [...start, [120, -6.8], [128, -6.9, 'j'], [149, -6.9, 'w'], [156, -6], [160.3, -6.2, 'j'], [175.3, -6.2, 'j'], [190, -5], ...mid.map((a) => (a[0] > 262 && a[0] < 350 ? [a[0], -4.9, a[2]] : a[0] > 350 ? a : [a[0], -4.6, a[2]])), [418, -2.4], [424, -2.4], [431, -5.8, 'j'], [449, -5.9, 'w'], [462, 0, 'w'], [472, -.5], [490, 0], [496, 9], [503, 14.8], [507.3, 14.8, 'j']],
  [...start, [120, .8], [128.3, .8, 'j'], [143.3, .8, 'j'], [152, .8], [160.3, 1.9, 'j'], [181, 1.9, 'w'], [190, 0], ...mid.map((a) => [a[0], a[0] > 262 && a[0] < 350 ? .7 : a[0] > 350 ? a[1] : 0, a[2]]), [418, 1.5], [423, -2.6], [431.3, -2.8, 'j'], [446.3, -2.8, 'j'], [460.2, -2.8, 'j'], [472, 0], [490, 0], [496, 9], [503, 14.8], [507.3, 14.8, 'j']],
];
// what the ground under you kills: below this you have fallen
export const KILL = (x, d) => (d > 395 && d < 413 ? 1.1 : d < 60 && x < 4.2 ? .2 : .75);
// one short line in front of each new thing, only the first time
export const TIPS = [[6, 'vault'], [33, 'slide'], [74, 'jump'], [119, 'wall'], [190, 'up'], [350, 'slope'], [425, 'zigzag'], [490, 'train']];
