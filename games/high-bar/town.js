// HIGH BAR: the way through the town, from bar to bar. town(level 0..3, seed) -> { bars: [plain objects for new Bar], stages: [index of the last bar of each part] }
// Parts: lamp posts, washing lines, flying swings, crane hooks, a mix with the helicopter at the end. The bar that ends a part is a checkpoint.
import { Bar } from './swing.js'; import { rng } from './bot.js';
export const NAMES = ['Lamp posts', 'Washing lines', 'Flying swings', 'Cranes', 'Helicopter'];
const GAP = [3.1, 3.55, 4, 4.4], VAR = [.4, .5, .6, .7], UP = [.3, .5, .7, .85], N = [3, 3, 4, 4];
export function town(lv = 0, seed = 1) {
  const r = rng(seed * 7919 + lv * 131 + 5), bars = [], stages = []; let x = 0, y = 0;
  const put = (kind, dx, o = {}) => { x += dx; y = Math.max(-1, Math.min(1, y + (r() * 2 - 1) * UP[lv])); bars.push({ x: +x.toFixed(2), y: +y.toFixed(2), kind, ...o }); };
  const g = (k = 0) => GAP[lv] + k + r() * VAR[lv], end = (kind = 'bar', dx = g(-.2), o) => { put(kind, dx, { cp: stages.length, ...o }); stages.push(bars.length - 1); };
  bars.push({ x: 0, y: 0, kind: 'bar', start: true });
  for (let i = 0; i < N[lv]; i++) put('lamp', g(i ? 0 : -.2)); end();
  for (let i = 0; i < N[lv]; i++) put('line', g(lv < 2 ? -.35 : -.25)); end();
  for (let i = 0; i < N[lv]; i++) put('swing', g(i ? .5 : 0), { rope: +(2.2 + r() * .8).toFixed(2) }); end('bar', g(.3));
  for (let i = 0; i < N[lv]; i++) put('crane', g(lv < 2 ? 0 : .1), { move: { ax: +(.35 + lv * .14 + r() * .15).toFixed(2), w: +(.8 + r() * .25 + lv * .06).toFixed(2), ph: +(r() * 6).toFixed(2) } }); end();
  put('lamp', g()); put('swing', g(), { rope: 2.6 }); put('line', g()); if (lv > 1) put('crane', g(-.1), { move: { ax: .5, w: 1, ph: 1 } }); end('heli', g(-.2), { move: { ax: .3, ay: .25, w: .8, ph: 0 } });
  return { bars, stages, lv, seed };
}
// the yard for showing tricks: four bars in a row, start on the second
export const yard = () => ({ bars: [0, 1, 2, 3, 4].map((i) => ({ x: i * 3.5, y: [0, 0, 0, .25, 0][i], kind: 'bar', start: true })), stages: [], yard: true });
export const make = (t) => t.bars.map((b) => new Bar({ x: b.x, y: b.y, kind: b.kind, rope: b.rope || 0, move: b.move || null }));
export const stageOf = (t, i) => { const k = t.stages.findIndex((s) => i <= s); return k < 0 ? t.stages.length - 1 : k; };
// a bar to start a part from: the end of the part before
export const startBar = (t, cp) => (cp ? t.stages[cp - 1] : 0);
