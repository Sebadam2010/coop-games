// node games/send-it/dev/reach.mjs [step]   everything the keys can do in the yard: which tricks land, and from how much of the ground. Prints id | landed / tried
import { Runner } from '../physics.js'; import { PLACES } from '../place.js'; import { keyOf } from '../mode-horse.js';
const P = PLACES[0], step = +(process.argv[2] || .5), got = {}, st = ['', 'front', 'back', 'side'];
for (const lane of [0, 1, 2]) for (const dir of [1, -1]) for (let x = -5; x < 82; x += step) for (const s of st) for (const s2 of st) for (const tw of [0, 1, 2]) for (const hold of [0, 1]) {
  if (s2 && s) continue; if (tw && !s && !s2) continue; if (hold && !s && !s2) continue; const r = new Runner(P, { lane, x, dir }); if (r.blocked(.5)) continue; r.vx = 6 * dir; r.input.run = dir; const set = (q) => { for (const k of ['front', 'back', 'side']) r.input[k] = k === q; }; set(s); r.press(); let via = '', t2 = 0, n = 0, wt = 0, res = null;
  for (let i = 0; i < 260 && !res; i++) { r.step60();
    if (s2 && !via && (r.mode === 'perch' && r.mt > .15 || r.mode === 'swing' && r.fv > 0 && r.f > .8 || r.mode === 'plan' && r.plan.press && r.plan.t > .5)) { via = r.mode === 'plan' ? 'wallrun' : r.mode === 'perch' ? 'rail' : 'bar'; r.events.length = 0; set(s2); r.press(); n = 0; }
    if (r.mode === 'air' && r.air?.flip && (!s2 || via)) { if (!hold && r.mt > .05) set(''); if (n < tw && r.mt > .06 + n * .1) { r.twist(); n++; } }
    if (s2 && !via) { r.events = r.events.filter((e) => e.k === 'fall'); if (r.events.length) res = 'no'; continue; }
    for (const e of r.events.splice(0)) { if (e.k === 'trick' && !['roll'].includes(e.id)) res = [e.q > 0 ? keyOf(e) + (e.rail ? '>rail' : '') : 'sloppy', r.v]; else if (e.k === 'fall') res = ['fall']; } }
  if (!res || res === 'no' || (s2 && !via)) continue; const want = (via ? via + ':' : '') + (s2 || s || '-') + (tw ? '+t' + tw : '') + (hold ? ' hold' : ''), k = (via ? via + ': ' : '') + res[0]; const o = got[k] ??= { n: 0, w: {}, at: new Set() }; o.n++; o.w[want] = (o.w[want] || 0) + 1; if (o.at.size < 6) o.at.add(lane + (dir > 0 ? '>' : '<') + x); }
for (const [k, o] of Object.entries(got).sort((a, b) => b[1].n - a[1].n)) console.log(k.padEnd(26), String(o.n).padStart(5), JSON.stringify(o.w).slice(0, 110), [...o.at].join(' '));
