// SEND IT!: the places, as plain data. No DOM. Lanes: 0 far, 1 middle, 2 near. Everything works in both directions.
//   box { x0, x1, y1, lanes, y0 = 0 }    rail: thin bar to stand on    bar: high bar to swing on    panel: a wall beside the lane (z)
export const LZ = [-2.3, 0, 2.3], LW = 2.1, FAR = [0, 1, 2];
const box = (x0, len, y1, lanes, look = 'crate', y0 = 0) => ({ k: 'box', x0, x1: +(x0 + len).toFixed(2), y0, y1, lanes, look }), rail = (x, y, lanes) => ({ k: 'rail', x0: x - .04, x1: x + .04, y0: y - .08, y1: y, lanes }), bar = (x, y, lanes) => ({ k: 'bar', x0: x - .02, x1: x + .02, x, y, y0: y - .02, y1: y + .02, lanes }), panel = (x0, len, lane, y1 = 3.1) => ({ k: 'panel', x0, x1: x0 + len, y0: 0, y1, lanes: [lane], z: LZ[lane] - 1.05 });
// something low to slide under: open below `y0`
const beam = (x0, g, lanes = FAR) => ({ ...box(x0, .4, +(g + 1.15).toFixed(2), lanes, 'beam', +(g + .85).toFixed(2)), low: true });
// a trampoline to run on: SPACE on it and he flies for a second and a half     two rails like a window: feet first through it
const tramp = (x0, lanes = FAR, h = 0, len = 2.2) => ({ ...box(x0, len, +(h + .18).toFixed(2), lanes, 'tramp', h) }), under = (x0, lanes = FAR, h = 0) => ({ ...box(x0, .08, +(h + 1.44).toFixed(2), lanes, 'bars', +(h + 1.34).toFixed(2)), under: true });
export const PLACES = [{ id: 'yard', name: 'The Schoolyard', start: 0, end: [-7, 163], solids: [
  box(9, .45, .45, FAR, 'bench'),
  box(17, .9, 1.0, [0]), box(17, .9, .9, [1]), box(16.4, 2.3, .95, [2], 'table'),
  panel(24, 6, 0), rail(24.6, .55, [1]), rail(27.6, .65, [1]), rail(30.6, .55, [1]), bar(25, 2.6, [2]), bar(28.1, 2.6, [2]),
  box(37, 9, 2.0, [0, 1], 'block'), box(37, 3, .9, [2], 'block'), box(40, 6, 1.75, [2], 'block'), box(42, .8, 2.85, [1], 'crate', 2.0),
  panel(51.4, 1.5, 0), box(54.6, 1.0, 1.45, [0], 'crate'), box(53.6, .9, .95, [1]), box(58.8, 1.0, 1.0, [1]), box(53, .45, .5, [2], 'bench'), box(57.5, .9, .9, [2]),
  panel(63, 5.5, 0), bar(65, 2.6, [1]), rail(64, .6, [2]), rail(66.8, .6, [2]),
  box(74, 1.35, 1.0, FAR, 'table'),
  box(83, 1, 3.6, [0, 1], 'wall'), box(-7, 1, 3.6, FAR, 'wall'),
  { ...box(83, 1, 3.6, [2], 'wall', .85), low: true }, beam(93, 0), box(101, .9, .95, [0, 1]), box(101, .45, .45, [2], 'bench'), under(113, [1, 2]), beam(113, 0, [0]),
  tramp(121.5), box(126.4, 9, 2.0, [0], 'block'), tramp(130, [1]), box(130, .9, .95, [2]), under(137, [2]), panel(140, 6, 0), under(146, [1]), tramp(143, [2]),
  box(162, 1, 3.6, FAR, 'wall'), // behind the wall: only sliding under it leads there
] }];
PLACES.forEach((p) => p.solids.forEach((o, i) => { o.id = i; }));
export const surf = (P, x, lane, y) => { let h = 0, on = null; for (const o of P.solids) if (o.k === 'box' && x >= o.x0 && x <= o.x1 && o.y1 <= y + .06 && o.y1 > h && o.lanes.includes(lane)) { h = o.y1; on = o; } return { y: h, on }; };
// ---------------------------------------------------------------- the roofs: hand-made pieces in a new order for every seed. team = with the things that need two
// place.roofs = [{ x, y }] where he comes back; gates [{ i, x, o, plates: [{ x, lane } orange, blue] }]; walls [{ x, y, first }]; pool { x0, x1, y }
const cache = {};
// lv 0..3: wider gaps, more wide streets, more big drops (room for a double flip); Easy has no wide street; Hard and Insane have a second row of boxes and less room before the edge (`end`). `run`: metres from the edge where he lands to the first thing: the shorter, the quicker he must be
export function roofs(seed, team = true, lv = 1) {
  const id = `roof:${seed}:${+team}:${lv}`, wide = [.85, 1, 1.15, 1.28][lv], end = [0, 0, 2.6, 4.2][lv], run = [9, 7.6, 7, 6.6][lv]; if (cache[id]) return cache[id]; let q = (seed * 48271 + 11) % 2147483647; const R = () => (q = (q * 16807) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(R() * a.length)], mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const S = [], back = [], gates = [], walls = []; let x = -5, h = 12; const roof = (len, o = {}) => { const b = { ...box(x, len, h, FAR, 'roof'), ...o }; S.push(b); back.push({ x: x + (back.length ? 1.3 : 5), y: h }); const a = x; x = b.x1; return a; }, gap = (w, dy = 0, k = wide) => { x = +(x + w * k).toFixed(2); h = +(h + dy).toFixed(2); }, on = (x0, len, y, lanes, look) => S.push(box(x0, len, +(h + y).toFixed(2), lanes, look, h));
  const two = lv > 1 ? 7.2 : 0, PIECE = {
    boxes: () => { const a = roof(10.5 + run - end + two), b = a + run, l = mix(FAR); if (two) { on(b + 7, .9, .95, [l[1]]); on(b + 7, .45, .45, [l[2]], 'bench'); on(b + 6.7, 2.3, .95, [l[0]], 'table'); } on(b, .9, .95, [l[0]]); on(b, .9, .9, [l[1]]); on(b - .3, 2.3, .95, [l[2]], 'table'); },
    vents: () => { const a = roof(15.5 + run - end), b = a + run, l = mix(FAR); on(b, .45, .45, FAR, 'bench'); on(b + 7, 1.0, 1.0, [l[0], l[1]]); on(b + 7, .45, .5, [l[2]], 'bench'); },
    house: () => { const a = roof(15.5 + run), b = a + run; on(b, 6, 2.0, [0, 1], 'block'); on(b, 6, .95, [2], 'block'); on(b + 10, .9, .9, [pick(FAR)]); },
    table: () => { const a = roof(10.5 + run - end + two), b = a + run; on(b, 1.35, 1.0, FAR, 'table'); if (two) on(b + 7.5, .9, .95, FAR); },
    pipes: () => { const a = roof(12.5 + run - end + two), b = a + run; S.push(beam(b, h)); if (two) on(b + 8, .9, .95, FAR); },
    bars: () => { const a = roof(13 + run - end + two), b = a + run, l = mix(FAR); S.push(under(b, FAR, h)); if (two) S.push(under(b + 8, [l[0], l[1]], h)); if (two) on(b + 8, .9, .95, [l[2]]); },
    bounce: () => { const a = roof(19.5 + run - end), b = a + run; S.push(tramp(b, FAR, h)); if (two) on(b + 11, .45, .45, FAR, 'bench'); },
    // three ways over a wide street: along the sign, over the chimneys, from bar to bar
    street: () => { if (!lv) return PIECE[pick(['boxes', 'vents'])](); roof(12); const E = x; S.push({ ...panel(E - 2.2, 8.4, 0), y0: h, y1: h + 3.1 }, rail(E + 2.2, h + .12, [1]), rail(E + 5.1, h + .12, [1]), { ...bar(E + 1.3, h + 2.6, [2]) }, { ...bar(E + 4.5, h + 2.6, [2]) }); gap(7.4, 0, 1); roof(9); },
    free: () => { roof(15); }, // room for flips
  };
  const G = [() => gap(2.8), () => gap(3.4), () => gap(3, -.8), () => gap(2.6, .5), () => gap(3.6, -1.1), () => gap(2.6, -2.2)];
  const gate = () => { const a = roof(30), l = mix(FAR), i = gates.length, o = { ...box(a + 22, .4, h + 2.9, FAR, 'gate', h) }; S.push(o); gates.push({ i, x: o.x0, y: h, o, plates: [{ x: a + 9.5, lane: l[0] }, { x: a + 9.5, lane: l[1] }] }); }, wall = () => { roof(13); const X = x, g = h; h = +(h + 3.2).toFixed(2); roof(14, { boost: true }); walls.push({ x: X, y: g, first: walls.length ? 1 - walls[0].first : R() < .5 ? 0 : 1 }); };
  const kinds = [...mix(['boxes', 'vents', 'house', 'table', 'pipes', 'bars']).slice(0, 3), 'bounce'].sort(() => R() - .5), order = team ? ['free', kinds[0], gate, 'street', kinds[1], wall, 'free', kinds[2], gate, kinds[3], 'street', wall] : ['free', kinds[0], kinds[1], 'street', kinds[2], 'free', kinds[3], pick(['boxes', 'vents'])];
  if (lv > 1) order.splice(5, 0, 'street'); if (lv > 2) order.splice(order.length - 1, 0, 'street', 'free');
  for (const p of order) { if (typeof p === 'string') PIECE[p](); else p(); if (p === wall) gap(3, -2.2, Math.min(1.1, wide)); else if (lv > 1 && p === 'free' && h > 9.6) gap(2.8, -2.2); else if (h > 13.5) gap(2.8, -2.2); else if (h < 10.5) gap(2.4, .6); else pick(G)(); }
  roof(13, { last: true }); const E = x, y = h - 6.2; S.push(box(E + .8, 14, y, FAR, 'pool')); S.push(box(E + 14.8, 1, y + 3, FAR, 'wall'));
  S.forEach((o, i) => { o.id = i; }); return cache[id] = { id, name: 'The Roofs', roofs: back, start: 0, end: [-6.2, E + 16], solids: S, gates, walls, edge: E, pool: { x0: E + .8, x1: E + 14.8, y } };
}
export const LOOP = 40; // metres once round
export const CAGE = { id: 'cage', name: 'The Playground', start: 0, end: [-5.3, 45.3], solids: [
  box(-5, 1, 3.6, FAR, 'wall'), box(44, 1, 3.6, FAR, 'wall'), box(6, .9, .95, [0, 2]), box(8.2, .45, .45, [1], 'bench'),
  box(13, 8, 1.75, [0, 1], 'block'), box(13, 8, .9, [2], 'block'), box(16.6, .8, 2.6, [1], 'crate', 1.75),
  box(26, .9, .95, [1]), box(26, 2.2, .95, [2], 'table'), panel(25, 6, 0), box(33.5, .45, .45, [0, 2], 'bench'), bar(33.6, 2.6, [1]),
] }; CAGE.solids.forEach((o, i) => { o.id = i; });
// 'yard' | 'cage' | 'roof:<seed>:<1 team | 0 race>:<level 0..3>'
export const place = (k = 'yard') => (k === 'yard' ? PLACES[0] : k === 'cage' ? CAGE : ((q) => roofs(+q[1], q[2] === '1', +(q[3] ?? 1)))(k.split(':')));
// an opened gate stays in the list and is in nobody's lane any more
export const openGate = (g, on = true) => { g.o.lanes = on ? [] : FAR; };
// for drawing: a box in the far and the near lane only is two boxes
export const parts = (P) => P.solids.flatMap((o) => (o.k === 'box' && o.lanes.length === 2 && Math.abs(o.lanes[0] - o.lanes[1]) === 2 ? o.lanes.map((l) => ({ ...o, lanes: [l] })) : [o]));
