// RACE over new roofs every time, first in the pool. Two wins. Each PC measures its own run from its own GO; the host only compares the two times.
// Who is behind gets the other's slipstream (views.js), and who lost the last races starts HEAD seconds before the other.
import { roofs } from './place.js'; import { low } from './ladder.js';
export const NEED = 2, HEAD = .5, LVHEAD = 1; // the roofs are those of the easier level; who chose a harder one starts LVHEAD later for every step
const even = (h) => h.map((v) => v - Math.min(...h)); // one of the two always starts at GO
export const RACE = {
  id: 'race', name: 'Race', line: 'First in the pool. Two wins',
  place: (s) => `roof:${s.m.seed}:0:${low(s)}`, first(s) { s.m.wins = [0, 0]; },
  go(s) { const m = s.m; Object.assign(m, { st: 'count', c: 3, t: 0, fin: [null, null], hold: even([0, 1].map((i) => Math.max(0, m.wins[i] - m.wins[1 - i]) * HEAD + ((s.lv?.[i] || 0) - low(s)) * LVHEAD)), at: [0, 0] }); },
  act(s, who, a, out) { const m = s.m; if (a !== 'next') return; if (m.st === 'res') { m.r[who] = +!m.r[who]; if (m.r[0] && m.r[1]) { m.r = [0, 0]; m.seed = 1 + (m.seed * 7919 + 13) % 99991; this.go(s); out.push({ k: 'stage' }); } } else if (m.st === 'go' && m.fin[1 - who] !== null && m.fin[who] === null) { m.fin[who] = 999; this.end(s, out); } },
  feel(s, who, e, out) { const m = s.m; if (e.k === 'at' && m.st === 'go') m.at[who] = Math.max(m.at[who], e.x); if (e.k === 'fin' && m.st === 'go' && m.fin[who] === null) { m.fin[who] = e.t; out.push({ k: 'fin', who, t: e.t }); if (m.fin[1 - who] !== null) m.over = 2.2; const q = (s.rec ??= {}).race ??= [null, null, null, null], l = low(s); if (e.t < 900 && (q[l] === null || e.t < q[l])) { q[l] = e.t; out.push({ k: 'best', who, t: e.t }); } } },
  end(s, out) { const m = s.m; delete m.over; m.by = m.fin[0] === m.fin[1] ? -1 : m.fin[0] < m.fin[1] ? 0 : 1; if (m.by >= 0) m.wins[m.by]++; m.st = m.wins[m.by] >= NEED ? 'end' : 'res'; out.push({ k: 'done', by: m.by }); },
  step(s, dt, out) { const m = s.m; if (m.st === 'count') { m.c -= dt; if (m.c <= 0) { m.st = 'go'; m.t = 0; out.push({ k: 'go' }); return true; } } else if (m.st === 'go') { m.t += dt; if (m.over > 0 && (m.over -= dt) <= 0) { this.end(s, out); return true; } } return false; },
  spawn(s, who) { const m = s.m, P = roofs(m.seed, false, low(s)); let b = P.roofs[0]; if (m.st === 'go') for (const r of P.roofs) if (r.x - 1.3 <= m.at[who]) b = r; return { x: b.x, lane: who * 2, dir: 1 }; },
};
