// The town in numbers: one flat plane, metres, x to the right (away from the sea), y up. No DOM, no three.js.
export const PIER = { x0: -5, x1: 4 }, SEA_Y = -1.2, END = 84;
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // corners always counter-clockwise
export const SOLIDS = [
  { id: 'ground', p: box(4, -12, 100, 0) }, { id: 'pier', p: box(PIER.x0, -.6, 4.2, 0) },
  { id: 'shed', p: box(9, 0, 15, 4) },
  { id: 'house', p: box(20, 0, 26, 5.5) }, { id: 'houseRoof', p: [[19.6, 5.5], [26.4, 5.5], [23, 8.4]] },
  { id: 'nave', p: box(33, 0, 39, 5) }, { id: 'naveRoof', p: [[32.6, 5], [39, 5], [39, 8]] },
  { id: 'tower', p: box(39, 0, 42.6, 7.4) }, { id: 'spire', p: [[38.7, 10.4], [42.9, 10.4], [40.8, 14]] },
  { id: 'bakery', p: box(49, 0, 55, 5) },
  { id: 'hall', p: box(61, 0, 67, 8) }, { id: 'balcony', p: box(67, 2.7, 70, 3.1) },
  { id: 'rock', p: box(74, 0, 84, 3) }, { id: 'light', p: box(76, 3, 78.4, 13) },
  { id: 'cliff', p: box(END, -2, END + 6, 60) },
].map((s) => ({ ...s, b: [Math.min(...s.p.map((q) => q[0])), Math.min(...s.p.map((q) => q[1])), Math.max(...s.p.map((q) => q[0])), Math.max(...s.p.map((q) => q[1]))] }));
// Things worth hitting. need: the smallest fish that can break it (3 tuna, 4 shark). pay: dollars.
export const THINGS = [
  { id: 'stall', n: 'fruit stall', x: 6.6, y: 1.1, w: 1.3, h: 1.1, need: 0, pay: 100 },
  { id: 'tank', n: 'water tank', x: 12, y: 5.4, w: 1.3, h: 1.4, need: 3, pay: 300 },
  { id: 'van', n: 'ice cream van', x: 17.4, y: 1.3, w: 1.7, h: 1.3, need: 0, pay: 100 },
  { id: 'aerial', n: 'TV aerial', x: 21.2, y: 8.8, w: .9, h: 1.3, need: 0, pay: 200 },
  { id: 'washing', n: 'washing line', x: 29.4, y: 6.6, w: 2, h: .9, need: 0, pay: 200 },
  { id: 'statue', n: 'statue', x: 29.4, y: 1.9, w: .9, h: 1.9, need: 4, pay: 500 },
  { id: 'bell', n: 'church bell', x: 40.8, y: 8.9, w: 1.2, h: 1.3, need: 0, pay: 300 },
  { id: 'cake', n: 'wedding cake', x: 45.7, y: 1.4, w: 1.1, h: 1.4, need: 0, pay: 300 },
  { id: 'pretzel', n: 'giant pretzel', x: 52, y: 6.3, w: 1.3, h: 1.3, need: 0, pay: 200 },
  { id: 'car', n: 'parked car', x: 58, y: .9, w: 1.6, h: .9, need: 0, pay: 200 },
  { id: 'clock', n: 'town clock', x: 60.6, y: 6, w: .6, h: 1.2, need: 0, pay: 400 },
  { id: 'balloon', n: 'balloon', x: 55, y: 15, w: 1.7, h: 1.9, need: 0, pay: 400 },
  { id: 'piano', n: 'piano', x: 68.5, y: 4, w: 1.1, h: .9, need: 0, pay: 500 },
  { id: 'cow', n: 'cow', x: 72, y: 1, w: 1.2, h: 1, need: 0, pay: 400 },
  { id: 'lamp', n: 'lighthouse lamp', x: 77.2, y: 14.2, w: 1.2, h: 1.2, need: 0, pay: 600 },
];
export const POSTS = [ // golden hooks the line can swing round: one high above every street
  { id: 0, x: 5, y: 11 }, { id: 1, x: 17.4, y: 10.5 }, { id: 2, x: 29.4, y: 12.5 }, { id: 3, x: 46, y: 11.5 }, { id: 4, x: 58, y: 12 }, { id: 5, x: 72, y: 11.5 },
];
