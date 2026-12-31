// node sim-bots.mjs [rounds] [beginner|medium|good = the Sneak]   who wins? Sneak bots against Spotter bots of different skill; the Spotter gets what his page gets, 0.2 s late
import { Round, N } from './rules.js'; import { SneakBot, SpotBot, FLY, NET_R } from './bots.js';
const n = +(process.argv[2] || 60), dt = 1 / 20; let bad = 0;
export function match(seed, care, skill, note = {}) { const R = new Round(seed), S = new SneakBot(R, seed * 3 + 1, care), B = new SpotBot(R.looks(), seed * 5 + 2, skill), old = []; let e = 0, land = null, shots = 0, step = 0;
  while (!R.over && R.t < 130) { S.step(dt, B.aim); R.step(dt); if (step++ % 2 === 0) { old.push(R.snap()); if (old.length > 3) old.shift(); }
    while (e < R.ev.length) B.event(R.ev[e++], R.t); const w = B.step(dt, R.t, old[0]);
    if (w?.bell) R.bell(); if (w?.shoot && R.shot()) { shots++; land = { ...w.shoot, t: R.t + FLY }; } if (land && R.t >= land.t) { const a = old[0], ids = []; for (let i = 0; i < N; i++) if (Math.hypot(a[i * 4] / 100 - land.x, a[i * 4 + 1] / 100 - land.z) < NET_R) ids.push(i); R.land(land.x, land.z, ids); land = null; } }
  note[R.over?.why || 'stuck'] = (note[R.over?.why || 'stuck'] || 0) + 1; note.t = (note.t || 0) + R.t; note.done = (note.done || 0) + R.fuses.length; return R.over?.won; }
if (process.argv[1]?.endsWith('sim-bots.mjs')) { const lv = { beginner: .3, medium: .6, good: .95 }, only = process.argv[3], eq = [];
  for (const me in lv) { if (only && only !== me) continue; const c = lv[me], out = {}; let row = '';
    for (const pn in lv) { const k = lv[pn], note = {}, m = pn === me ? n * 4 : n; let w = 0; for (let s = 0; s < m; s++) if (match(s * 31 + c * 1000 + k * 77, c, k, note) === 'sneak') w++; out[pn] = w / m; if (note.stuck) bad++; const { t, done, ...why } = note; row += ` | ${pn} ${(w / m * 100).toFixed(0)}% ${(t / m).toFixed(0)} s ${(done / m).toFixed(1)} pranks ${JSON.stringify(why).replace(/["{}]/g, '')}`; }
    const v = out[me], good = v > .3 && v < .7; eq.push(v); console.log((good ? '  ok   ' : '  FAIL ') + me + ' Sneak wins against' + row); if (!good) bad++; if (out.beginner < out.good - .08) { console.log('  FAIL a better Spotter must win more'); bad++; } }
  if (!only) { const a = eq.reduce((p, q) => p + q, 0) / eq.length, good = a > .4 && a < .6; console.log((good ? '  ok   ' : '  FAIL ') + 'players of the same skill: the Sneak wins ' + (a * 100).toFixed(0) + '%'); if (!good) bad++; }
  process.exitCode = bad ? 1 : 0; }
