// SEND IT!: the places, as plain data. No DOM. Lanes: 0 far, 1 middle, 2 near. Everything works in both directions.
//   box { x0, x1, y1, lanes, y0 = 0 }    rail: thin bar to stand on    bar: high bar to swing on    panel: a wall beside the lane (z)
export const LZ = [-2.3, 0, 2.3], LW = 2.1, FAR = [0, 1, 2];
const box = (x0, len, y1, lanes, look = 'crate', y0 = 0) => ({ k: 'box', x0, x1: +(x0 + len).toFixed(2), y0, y1, lanes, look }), rail = (x, y, lanes) => ({ k: 'rail', x0: x - .04, x1: x + .04, y0: y - .08, y1: y, lanes }), bar = (x, y, lanes) => ({ k: 'bar', x0: x - .02, x1: x + .02, x, y, y0: y - .02, y1: y + .02, lanes }), panel = (x0, len, lane, y1 = 3.1) => ({ k: 'panel', x0, x1: x0 + len, y0: 0, y1, lanes: [lane], z: LZ[lane] - 1.05 });
export const PLACES = [{ id: 'yard', name: 'The Schoolyard', start: 0, end: [-7, 84], solids: [
  box(9, .45, .45, FAR, 'bench'),
  box(17, .9, 1.0, [0]), box(17, .9, .9, [1]), box(16.4, 2.3, .95, [2], 'table'),
  panel(24, 6, 0), rail(24.6, .55, [1]), rail(27.6, .65, [1]), rail(30.6, .55, [1]), bar(25, 2.6, [2]), bar(28.1, 2.6, [2]),
  box(37, 9, 2.0, [0, 1], 'block'), box(37, 3, .9, [2], 'block'), box(40, 6, 1.75, [2], 'block'), box(42, .8, 2.85, [1], 'crate', 2.0),
  panel(51.4, 1.5, 0), box(54.6, 1.0, 1.45, [0], 'crate'), box(53.6, .9, .95, [1]), box(58.8, 1.0, 1.0, [1]), box(53, .45, .5, [2], 'bench'), box(57.5, .9, .9, [2]),
  panel(63, 5.5, 0), bar(65, 2.6, [1]), rail(64, .6, [2]), rail(66.8, .6, [2]),
  box(74, 1.35, 1.0, FAR, 'table'),
  box(83, 1, 3.6, FAR, 'wall'), box(-7, 1, 3.6, FAR, 'wall'),
] }];
PLACES.forEach((p) => p.solids.forEach((o, i) => { o.id = i; }));
export const surf = (P, x, lane, y) => { let h = 0, on = null; for (const o of P.solids) if (o.k === 'box' && x >= o.x0 && x <= o.x1 && o.y1 <= y + .06 && o.y1 > h && o.lanes.includes(lane)) { h = o.y1; on = o; } return { y: h, on }; };
