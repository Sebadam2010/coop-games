// ROOFTOP RUN, together. One chain for both: every landed trick +1, it lives LIFE seconds without a trick, a fall halves it, it waits while one gives a hand.
import { roofs } from './place.js';
export const LIFE = 6, CHAIN = 30, TOGETHER = 5;
export const ROOF = {
  id: 'roof', name: 'Rooftop run', line: 'Together over the roofs, into the pool',
  place: (s) => `roof:${s.m.seed}:1`,
  go(s) { Object.assign(s.m, { st: 'go', t: 0, gate: [[0, 0], [0, 0]], n: 0, best: 0, tog: 0, left: 0, at: [0, 0], hold: [0, 0], dive: [null, null] }); },
  add(m, k = 1) { m.n += k; m.best = Math.max(m.best, m.n); m.left = LIFE; },
  feel(s, who, e, out) {
    const m = s.m; if (m.st !== 'go') return;
    if (e.k === 'at') { m.at[who] = e.x; m.hold[who] = +!!e.h; } else if (e.k === 'trick' && e.q > 0) this.add(m); else if (e.k === 'fall' || e.k === 'pit') { if (m.n > 1) out.push({ k: 'half', who }); m.n >>= 1; }
    else if (e.k === 'plate' && m.gate[e.i] && !m.gate[e.i][who]) { m.gate[e.i][who] = 1; this.add(m); out.push({ k: 'plate', who, i: e.i }); if (m.gate[e.i][0] && m.gate[e.i][1]) out.push({ k: 'gate', i: e.i }); }
    else if (e.k === 'splash' && !m.dive[who]) { m.dive[who] = { name: e.name, p: e.p }; if (e.p >= 40) this.add(m); if (m.dive[0] && m.dive[1]) { m.over = 3.2; } out.push({ k: 'dived', who, ...m.dive[who] }); }
  },
  together(s) { if (s.m.st === 'go') { s.m.tog++; this.add(s.m, 2); } },
  stars: (m) => [!!(m.dive?.[0] && m.dive?.[1]), m.best >= CHAIN, m.tog >= TOGETHER],
  step(s, dt, out) { const m = s.m; if (m.st !== 'go') return false; m.t += dt; if (m.over > 0 && (m.over -= dt) <= 0) { delete m.over; m.st = 'end'; m.stars = this.stars(m).filter(Boolean).length; s.star = Math.max(s.star || 0, m.stars); out.push({ k: 'done' }); return true; } if (m.n && !m.hold[0] && !m.hold[1] && !m.dive[0] && !m.dive[1] && (m.left -= dt) <= 0) { m.n = 0; out.push({ k: 'lost' }); return true; } return false; },
  // back on the roof he was on, or on his brother's if that one is further
  spawn(s, who) { const m = s.m, P = roofs(m.seed, true); if (m.st !== 'go') return { x: 0, lane: who + 1, dir: 1 }; const far = Math.max(m.at[0], m.at[1]); let b = P.roofs[0]; for (const r of P.roofs) if (r.x - 1.3 <= far) b = r; return { x: b.x, lane: who + 1, dir: 1 }; },
};
