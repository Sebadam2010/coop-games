import { Runner } from '../physics.js'; import { PLACES } from '../place.js'; import { BALLS, ballAt } from '../body.js';
// n name, lane, x start, v, style, kind to wait for, then: extra presses [{ mode, t | f, style }]
const P = PLACES[0]; export const S = (n, lane, x, kind, o = {}) => ({ n, lane, x, kind, v: 6, ...o });
export const SETS = [
  S('run', 1, 0, null, { sec: 1.2 }), S('speed', 0, 12, 'speed'), S('kong', 0, 12, 'kong', { style: 'front' }), S('dash', 0, 12, 'dash', { style: 'back' }), S('handflip', 0, 12, 'handflip', { style: 'side' }), S('lazy', 1, 14, 'lazy', { v: 2.4, hold: 2.4 }), S('double', 2, 12, 'double'),
  S('front', 1, -1, 'open', { style: 'front' }), S('gainer', 1, -1, 'open', { style: 'back' }), S('side', 1, -1, 'open', { style: 'side' }), S('fulltwist', 1, -1, 'open', { style: 'back', tw: 1 }), S('jump', 1, -1, 'open'), S('over', 1, 5, 'over'), S('diveroll', 1, 5, 'diveroll', { style: 'front' }),
  S('slide', 1, 87, 'slide'), S('cartwheel', 1, -1, 'open', { style: 'spin' }), S('palm', 0, 12, 'palm', { style: 'spin' }),
  S('climb', 0, 32, 'climb'), S('wallflip', 1, 78, 'wallflip', { style: 'back' }), S('wallturn', 1, 78, 'wallturn'), S('wallrun', 0, 20, 'wallrun', { sec: 2.6 }), S('tictac', 0, 48, 'tictac', { sec: 2.6 }), S('rails', 1, 21, 'rail', { again: 'perch', sec: 3 }), S('lache', 2, 21.5, 'lache', { again: 'swing', f: .8, sec: 3.4 }), S('barflip', 1, 61.5, 'lache', { again: 'swing', f: .8, style2: 'back', sec: 3 }),
  S('roll', 0, 43, null, { roll: 1, sec: 2.2 }), S('drop', 0, 43, null, { sec: 2.2 }), S('onto', 2, 33, 'onto', { sec: 1.6 }), S('fall', 1, 13, null, { sec: 2.6 }), S('cat', 0, 33.6, 'open', { v: 5, at: 34.6, sec: 2.6 }),
];
export function setup(s) { const r = new Runner(P, { lane: s.lane, x: s.x, dir: s.dir || 1 }); r.vx = s.v * r.dir; r.input.run = r.dir; r.put2 = 0; return r; }
// one step of a script that presses at the perfect moment
export function drive(r, s, m) {
  if (s.hold) r.vx = Math.min(r.vx, s.hold); if (!m.went && s.kind) { r.input.front = s.style === 'front'; r.input.back = s.style === 'back'; r.input.side = s.style === 'side'; r.input.spin = s.style === 'spin'; const h = r.hint(); if (s.kind === 'open' ? (s.at ? r.x >= s.at : r.t > .25) : h && h.kind === s.kind && h.tau < .01) { if (s.at) { r.hop(); } else r.press(); m.went = r.t; } }
  if (s.tw && r.mode === 'air' && !m.tw && r.mt > .06) { m.tw = 1; r.twist(); } if (s.roll && r.mode === 'air' && r.air.left < .15) r.press();
  if (s.again === 'perch' && r.mode === 'perch' && r.mt > .15) r.press(); if (s.again === 'swing' && r.mode === 'swing' && r.fv > 0 && r.f > s.f) { for (const k of ['front', 'back', 'side']) r.input[k] = s.style2 === k; r.press(); }
}
export function measure(r, m, prev) {
  for (const k in r.body.err) if (r.pins[k]?.on !== false && r.body.err[k] > m.pin && r.t > .1) { m.pin = r.body.err[k]; m.pinW = k + '@' + r.t.toFixed(2); }
  for (const b of BALLS) { const [x, y, z, q] = ballAt(r.body, b); for (const o of P.solids) { if (o.k === 'panel' ? !(Math.abs(z - o.z) < 1 && o.lanes.includes(r.lane)) : !o.lanes.includes(r.lane) || o.k !== 'box') continue; const dx = Math.min(x - o.x0, o.x1 - x) + q, dy = Math.min(o.y1 - y + q, y - o.y0 + q), dz = o.k === 'panel' ? o.z - z + q : 9, e = Math.min(dx, dy, dz); if (e > m.deep) { m.deep = e; m.deepW = b[0] + '@' + r.t.toFixed(2) + ' ' + r.mode; } } if (q - y > m.deep) { m.deep = q - y; m.deepW = b[0] + '@' + r.t.toFixed(2) + ' floor ' + r.mode; } }
  if (prev) { const a = Math.hypot(r.vx - prev[0], r.vy - prev[1]) * 120; if (a > m.acc && prev[2] === r.mode && r.mode === 'plan') m.acc = a; } for (const v of [r.x, r.y, r.pitch, ...r.a]) if (!Number.isFinite(v)) m.nan = 1;
}
export function play(s, each) { const r = setup(s), m = { pin: 0, pinW: '', deep: 0, deepW: '', acc: 0, v0: s.v }, ev = []; let p = null; const n = (s.sec || 2) * 120; for (let i = 0; i < n; i++) { drive(r, s, m); r.step(); measure(r, m, p); p = [r.vx, r.vy, r.mode]; each?.(r, m); for (const e of r.events.splice(0)) if (['trick', 'fall', 'heavy', 'bump', 'missed'].includes(e.k)) ev.push(e.k === 'trick' ? `${e.id}:${e.q}${e.tw ? '+tw' : ''}${e.double ? '+x2' : ''}` : e.k.toUpperCase() + (e.rem !== undefined ? `(${e.rem.toFixed(2)},${e.tw.toFixed(2)})` : '')); } m.v1 = r.v; m.ev = ev.join(' ') + (m.nan ? ' NAN' : ''); return m; }
for (const n of ['speed', 'kong', 'dash', 'handflip', 'lazy', 'double', 'climb', 'wallrun', 'lache', 'wallflip', 'slide', 'palm']) { const s = SETS.find((q) => q.n === n), X = { lazy: 21, double: 24, climb: 50.5, wallrun: 34, lache: 31.5, wallflip: -2, slide: 98 }[n] ?? 23; SETS.push({ ...s, n: n + '-', x: X, dir: -1 }); }
