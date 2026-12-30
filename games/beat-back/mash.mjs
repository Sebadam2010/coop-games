// Hammers every thing at many speeds and draws each picture on a canvas that is as strict as the real one (a negative radius throws, and then half the screen is gone).
import { View } from './view.js';
const neg = (n, ...r) => { if (r.some((v) => !(v >= 0))) throw new RangeError(`${n}: negative radius ${r}`); };
const ctx = () => new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'arc' ? (x, y, r) => neg('arc', r) : k === 'ellipse' ? (x, y, a, b) => neg('ellipse', a, b) : k === 'createRadialGradient' ? (a, b, r, c, d, q) => (neg('gradient', r, q), { addColorStop() {} }) : /^create/.test(k) ? () => ({ addColorStop() {} }) : () => {} });
globalThis.devicePixelRatio = 1; globalThis.innerWidth = 1280; globalThis.innerHeight = 720; globalThis.addEventListener = () => {};
const cv = () => { const c = ctx(); return { getContext: () => c }; }; globalThis.document = { createElement: cv };
let bad = 0; const TOPMOST = -170;
for (const side of [0, 1]) for (let l = 0; l < 4; l++) for (const gap of [40, 70, 100, 150, 220, 300, 340]) for (const fps of [144, 60, 20]) {
  const v = new View(cv()); v.im = v.pp = [0, 0, 0, 0]; v.size(); let t = 1000, next = t, hi = 0, err = '';
  const S = { x: 0, me: 0, turn: -1, cells: [{ s: 2, l, c: 'on' }], head: 3, layers: [], max: 3, strings: 3, fans: 40, energy: 1, count: '' };
  for (; t < 9000 && !err; t += 1000 / fps) { while (next <= t) { v.hit(side, l, 1.12); next += gap; } S.x = t / 2500; try { v.draw(S, t); } catch (e) { err = e.message; } hi = Math.min(hi, v.o[side][l].y); }
  if (err || hi < TOPMOST) { bad++; if (bad < 6) console.log(`FAIL side ${side} thing ${l} every ${gap} ms at ${fps} fps: ${err || 'flew to ' + Math.round(hi)}`); }
}
console.log(bad ? `mash: ${bad} FAILED` : 'mash: ok, the picture stays whole however fast anyone plays'); process.exit(bad ? 1 : 0);
