// HIGH BAR: rules, run by the host. State is plain JSON.  act(s, who, a, out): who did what; out gets [name, data] for both screens.
import { town, stageOf } from './town.js'; import { nameOf, plain } from './names.js';
export const LVN = ['Easy', 'Medium', 'Hard', 'Insane'], GOLD = [4, 8, 14, 20], LOSE = 3;
export const fresh = (seed = 1) => ({ ph: 'menu', mode: 'tour', lv: 0, seed, n: 0, wins: [0, 0], done: [], t: null, c: null });
export const clean = (s) => (s && typeof s === 'object' && ['menu', 'tour', 'copy', 'end'].includes(s.ph) && Array.isArray(s.wins) ? s : null);
// where a fall puts him back: Easy the bar he left, Medium one bar back, then the last checkpoint
export function backTo(s, tw, last) { const st = s.t; if (s.ph !== 'tour') return 1; const cp = st.cp ? tw.stages[st.cp - 1] : 0; return s.lv === 0 ? Math.max(cp, last) : s.lv === 1 ? Math.max(cp, last - 1) : cp; }
const start = (s, seed) => { s.n++; if (seed) s.seed = seed; if (s.mode === 'tour') { s.ph = 'tour'; s.t = { cp: 0, at: [0, 0], falls: [0, 0], sf: [0, 0], pts: [0, 0], best: [null, null], sec: 0, row: [0, 0] }; s.c = null; } else { s.ph = 'copy'; s.t = null; s.c = { turn: s.n % 2, show: true, trick: null, by: 0, used: [], miss: [0, 0], sec: 0, k: 0 }; } };
export function act(s, who, a, out) {
  const say = (n, d) => out.push([n, d]);
  if (s.ph === 'menu' || s.ph === 'end') {
    if (a.a === 'mode' && ['tour', 'copy'].includes(a.v)) { s.mode = a.v; s.ph = 'menu'; } else if (a.a === 'lv' && a.v >= 0 && a.v <= 3) { s.lv = a.v; s.ph = 'menu'; } else if (a.a === 'start') { start(s, a.seed); say('start', { n: s.n }); } else if (a.a === 'next' && s.ph === 'end') { if (s.mode === 'tour' && s.lv < 3 && s.won) s.lv++; start(s, a.seed); say('start', { n: s.n }); } else if (a.a === 'menu') s.ph = 'menu'; return;
  }
  if (a.n !== undefined && a.n !== s.n) return;                                                         // news from the game before
  if (s.ph === 'tour') {
    const t = s.t, tw = town(s.lv, s.seed);
    if (a.a === 'fall') { t.falls[who]++; t.sf[who]++; t.row[who] = 0; t.at[who] = backTo(s, tw, a.last | 0); }
    if (a.a === 'catch' && a.bar >= 0 && a.bar < tw.bars.length) {
      t.at[who] = a.bar; t.row[who]++; const n = nameOf(a.trick || { som: 0, halves: 0, face: 1 }); if (n.pts) { t.pts[who] += n.pts; if (!t.best[who] || n.pts > t.best[who].pts) t.best[who] = n; }
    }
    if (a.a === 'skip' && t.sf[who] >= 5 && !(t.at[who] >= tw.stages[t.cp])) { t.at[who] = Math.max(t.at[who] + 1, Math.min(t.at[1 - who], tw.stages[t.cp])); t.sf[who] = 2; say('carry', { who, bar: t.at[who], n: s.n }); }
    const c = tw.stages[t.cp]; if (t.at[0] >= c && t.at[1] >= c) { t.cp++; t.sf = [0, 0]; if (t.cp >= tw.stages.length) { t.cp = tw.stages.length - 1; s.ph = 'end'; s.won = true; const f = t.falls[0] + t.falls[1]; s.medal = f <= GOLD[s.lv] ? 3 : f <= GOLD[s.lv] * 2.5 ? 2 : 1; s.done[s.lv] = Math.max(s.done[s.lv] || 0, s.medal); say('win', { medal: s.medal }); } else say('cp', { cp: t.cp }); }
    return;
  }
  if (s.ph !== 'copy') return; const c = s.c, him = 1 - who; if (c.turn !== who || a.k !== c.k) return;                 // k: number of the try, so that late news cannot count twice
  const miss = () => { c.miss[who]++; const lost = c.miss[who] >= LOSE; say('missed', { who, n: c.trick, left: LOSE - c.miss[who] }); if (lost) { s.ph = 'end'; s.won = him; s.wins[him]++; say('over', { won: him }); } else { c.turn = c.by; c.show = true; c.trick = null; } c.k++; };
  if (c.show) {
    if (a.a === 'fall') { if (a.tried) { say('gone', { who }); c.turn = him; c.k++; } }                                                    // his trick failed: the other one may show
    else if (a.a === 'catch') { const n = nameOf(a.trick); if (plain(a.trick)) return; if (c.used.includes(n.key)) { say('old', { who, n }); return; } c.trick = n; c.by = who; c.show = false; c.turn = him; c.used.push(n.key); if (c.used.length > 4) c.used.shift(); c.k++; say('shown', { who, n }); }
    else if (a.a === 'pass') { c.turn = him; c.k++; say('gone', { who, pass: true }); }
  } else if (a.a === 'fall') { if (a.tried) miss(); } else if (a.a === 'catch') { if (plain(a.trick)) return; const n = nameOf(a.trick); if (n.key === c.trick.key) { say('copied', { who, n }); c.turn = c.by; c.show = true; c.trick = null; c.k++; } else { say('other', { who, n }); miss(); } } else if (a.a === 'pass') miss();
}
export const text = (s) => (s.ph === 'tour' ? `Town, ${LVN[s.lv]}, part ${s.t.cp + 1} of 5` : s.ph === 'copy' ? `Copy my trick, ${s.c.miss[1]} : ${s.c.miss[0]}` : 'Start page');
export { stageOf };
