// node games/is-that-you/sim-watch.mjs   the "keep looking at it" floor: talking must win, guessing or not listening must lose
import { Watch } from './watch.js'; import { rng } from './rules.js'; let bad = 0; const ok = (c, m) => { console.log(c ? '  ok  ' : '  FAIL', m); if (!c) bad++; };
// say: seconds until the one in the lift knows that the cameras failed; tell: until the guard has heard the side and pressed the key
const HOW = { quick: { say: .7, tell: 1.1 }, usual: { say: 1.1, tell: 1.6 }, slow: { say: 1.6, tell: 2.3 }, guess: { guess: 1 }, silent: { guess: 1, stay: 1 }, asleep: { never: 1 } };
function play(kind, mode, seed) { const r = rng(seed), h = HOW[kind]; let out = null, T = 0, last = -1, jT = 0, heard = null, wrongT = 0; const inp = { shut: false }; const w = new Watch({}, mode, { rnd: r, ev: (n, p) => { if (n === 'hear') heard = heard?.j === w.jumps ? heard : { p, t: T, j: w.jumps }; }, done: (o) => { out = o; } });
  while (!out && T < 200) { T += .05; w.step(.05, inp); if (w.ph !== 'watch') continue; if (last !== w.jumps) { last = w.jumps; jT = T; if (h.guess && !h.stay) w.setCam((w.cam + 1 + Math.floor(r() * 2)) % 3); wrongT = 0; }
    if (h.never) { inp.shut = true; continue; }
    if (h.guess) { inp.shut = true; if (w.fail <= 0 && w.camT <= 0 && w.cam !== w.p) { wrongT += .05; if (wrongT > .5) { w.setCam((w.cam + 1) % 3); wrongT = 0; } } continue; }
    const j = r() * .05, know = heard && heard.j === w.jumps; inp.shut = T - jT < h.say || !!know && T - heard.t > h.tell * .5; if (know && T - heard.t > h.tell + j) w.setCam(heard.p); }
  return { won: out && !out.back, T, j: w.jumps }; }
for (const mode of ['relaxed', 'normal', 'nasty']) { const row = {}; for (const k in HOW) { let n = 0, T = 0, J = 0; for (let s = 0; s < 400; s++) { const g = play(k, mode, s * 7 + 1); n += g.won; T += g.T; J += g.j; } row[k] = n / 4; console.log(mode.padEnd(8), k.padEnd(7), 'wins', (n / 4).toFixed(0) + '%', ' seconds', (T / 400).toFixed(0), ' moves', (J / 400).toFixed(1)); }
  ok(row.quick > 97, mode + ': two who talk quickly win'); ok(row.usual > 85, mode + ': the usual pair wins mostly'); ok(row.slow > (mode === 'nasty' ? 30 : 70), mode + ': slow talkers have a good chance'); ok(row.guess < (mode === 'relaxed' ? 45 : 25), mode + ': guessing without listening mostly loses'); ok(row.asleep < 2, mode + ': nobody watching loses'); }
console.log(bad ? 'FAILED ' + bad : 'WATCH OK'); if (bad) process.exitCode = 1;
