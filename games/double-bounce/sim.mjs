// DOUBLE BOUNCE: bots at work, in node. What players of three levels reach.
//   node sim.mjs [level|all] [tries] [assist] [part of a move's name]      node sim.mjs fall 200    where falls come from
import { World } from './physics.js';
import { Judge } from './tricks.js';
import { Pilot, MOVES } from './pilot.js';
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// one bot climbs to the flight a move needs, tries it once; what came out
export function tryMove(name, level, seed, assist = 1, limit = 60, gravity = 9.81) {
  const w = new World({ gravity }), g = w.add({ assist }), J = new Judge(0), p = new Pilot(g, level, rng(seed * 77 + 5)); g.stand((seed % 5 - 2) * .06, 0, .25); p.want(name); let go = false, falls = 0;
  for (let i = 0; i < 60 * limit; i++) {
    p.step(); w.step60(); if (w.events.some(e => e.k === 'crash') && !go) falls++;
    const r = J.step(g.info, w.events).find(t => t.name); w.events.length = 0; if (p.stage === 'go') go = true;
    if (go && (r || g.phase === 'down')) return { tried: true, trick: r, ok: !!r && r.name === name && !r.fell, stood: !!r && !r.fell && r.to === 'feet', t: w.t, falls };
  }
  return { tried: false, falls };
}
export function rate(name, level, n, assist = 1, seed0 = 0, gravity = 9.81) {
  const o = { name, tried: 0, ok: 0, fly: 0, exec: 0, t: 0, falls: 0, got: {}, trav: 0, far: 0, off: 0 };
  for (let s = 0; s < n; s++) { const r = tryMove(name, level, s + seed0, assist, gravity < 5 ? 100 : 60, gravity); o.falls += r.falls; if (!r.tried) continue; o.tried++; o.t += r.t; if (r.trick) { o.trav += r.trick.travel; o.far = Math.max(o.far, r.trick.travel); o.land = (o.land || 0) + 1; } else o.off++; if (r.ok) { o.ok++; o.fly += r.trick.flight; o.exec += r.trick.exec; o.diff = r.trick.diff; } else { const k = r.trick ? (r.trick.fell ? 'fell: ' : '') + r.trick.name : 'fell'; o.got[k] = (o.got[k] || 0) + 1; } }
  const k = Math.max(1, o.ok); o.fly /= k; o.exec /= k; o.t /= Math.max(1, o.tried); o.trav /= Math.max(1, o.land || 0); return o;
}
if (process.argv[1] && process.argv[1].endsWith('sim.mjs')) {
  const [, , lv = 'all', n = '10', A = '1', part = ''] = process.argv;
  for (const level of lv === 'all' ? ['beginner', 'average', 'master'] : [lv]) {
    console.log(`\n${level}, assist ${A}`);
    for (const name in MOVES) {
      if (!name.toLowerCase().includes(part.toLowerCase()) || level === 'beginner' && MOVES[name].fly > 1.1 || level === 'average' && MOVES[name].fly > 1.62) continue; const r = rate(name, level, +n, +A);
      console.log(name.padEnd(28), `${r.ok}/${n}`.padStart(6), r.ok ? `flight ${r.fly.toFixed(2)}  exec ${r.exec.toFixed(1)}  diff ${(r.diff || 0).toFixed(1)}` : ''.padEnd(34), `after ${r.t.toFixed(0)} s`, r.ok < +n ? JSON.stringify(r.got) : '');
    }
  }
}
