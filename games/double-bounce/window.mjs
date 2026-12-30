// node window.mjs <assist,assist...> <flight s, 0 = Space held> <shape>   How forgiving is a somersault for a human: hold left on the bed, tuck, open. Map of landings over hold time and opening time.
import { World } from './physics.js';
const run = (assist, hold, open, fly = 0, shape = 'tuck', seed = 1) => { const w = new World({ beds: [{ x: 0, z: 0 }], seed }), g = w.add({ bed: 0, assist, skill: 1 }), u = g.input; let n = 0, stage = 0, bed = 0, air = 0, was = 'bed', out = null, ev = [];
  for (let i = 0; i < 60 * 25 && !out; i++) { const f = g.info; w.events && (w.events.length = 0);
    if (f.phase === 'bed' && was !== 'bed') { bed = 0; if (stage === 0 && f.next >= fly - .02 && n > 5) stage = 1; n++; } if (f.phase === 'air' && was !== 'air') { air = 0; if (stage === 1) stage = 2; } was = f.phase;
    u.push = fly > 1.1 ? (f.phase === 'bed' && f.vy > -1.2 && f.depth > .2) : true; u.lean = 0; u.tuck = u.pike = u.straight = false;
    if (f.phase === 'bed') { bed += 1 / 60; if (stage === 1) u.lean = bed < hold ? -1 : 0; } else if (stage === 2) { air += 1 / 60; if (air > .08) { if (air < open) u[shape] = true; else u.straight = true; } }
    w.step60(); for (const e of w.events) { if (stage === 2 && air > .2 && e.k === 'land') { out = { part: e.part, lean: e.lean * 57.3, bad: e.bad, fl: e.flight }; } if (e.k === 'crash' && stage === 2) out = { part: 'CRASH', lean: 0, bad: 1, fl: air }; } }
  // does he stay up?
  let fell = false; if (out && out.part !== 'CRASH') for (let i = 0; i < 90; i++) { u.lean = 0; u.straight = false; w.events.length = 0; w.step60(); if (w.events.some((e) => e.k === 'crash')) fell = true; } return { ...out, fell }; };
const [mode = '1', fly = '0', shape = 'tuck'] = process.argv.slice(2);
for (const as of mode.split(',')) { const T = +fly || 1.0; console.log(`assist ${as}, flight wanted ${T} s, ${shape}: rows = how long LEFT is held on the bed, columns = when the tuck is let go (s after take-off). Number = lean at landing in degrees; * falls; s seat b back f front h head`);
  const cols = []; for (let o = .2; o <= T + .02; o += .06) cols.push(+o.toFixed(2)); console.log('hold ' + cols.map((c) => String(c).padStart(5)).join(''));
  for (const h of [.06, .1, .14, .18, .22, .26, .3, .5]) console.log(String(h).padEnd(5) + cols.map((o) => { const r = run(+as, h, o, +fly, shape); return (r.part === 'feet' ? Math.round(r.lean) + (r.fell ? '*' : '') : (r.part || '-').slice(0, r.part === 'CRASH' ? 2 : 1) + (r.fell ? '*' : '')).padStart(5); }).join('')); }
