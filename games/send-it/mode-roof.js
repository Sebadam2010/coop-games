// ROOFTOP RUN, together. One chain for both: every landed trick +1, it lives LIFE seconds without a trick, a fall halves it, it waits while one gives a hand.
import { roofs } from './place.js'; import { ROOFDARES, SMALL, keyOf, ends, low, big, move } from './ladder.js';
export const LIFE = 6, CHAIN = 30, NEED3 = 3; // the third star: both have landed so many dares of their own level
export const dareOf = (s, who) => { const l = ROOFDARES[s.lv?.[who] || 0]; return l[(s.m.seed + (s.m.di?.[who] || 0)) % l.length]; };
// how many tricks of the dare he has just done, and (for pretend people) the next one
export const doneOf = (s, who) => { const l = big(dareOf(s, who)), h = s.m.h[who]; let g = 0; for (let i = 1; i < l.length; i++) if (h.length >= i && l.slice(0, i).every((q, j) => q === h[h.length - i + j])) g = i; return g; };
export const wishOf = (s, who) => (s.m?.st === 'go' && s.m.h ? move(big(dareOf(s, who))[doneOf(s, who)]) : null);
export const ROOF = {
  id: 'roof', name: 'Rooftop run', line: 'Together over the roofs, into the pool',
  place: (s) => `roof:${s.m.seed}:1:${low(s)}`,
  act(s, who, a, out) { const m = s.m; if (a === 'next' && m.st === 'go') { m.di[who]++; m.h[who] = []; out.push({ k: 'state' }); } },
  go(s) { Object.assign(s.m, { st: 'go', t: 0, gate: [[0, 0], [0, 0]], n: 0, best: 0, tog: 0, left: 0, at: [0, 0], hold: [0, 0], dive: [null, null], di: [0, 0], dn: [0, 0], h: [[], []] }); },
  add(m, k = 1) { m.n += k; m.best = Math.max(m.best, m.n); m.left = LIFE; },
  feel(s, who, e, out) {
    const m = s.m; if (m.st !== 'go') return;
    if (e.k === 'at') { m.at[who] = e.x; m.hold[who] = +!!e.h; } else if (e.k === 'trick') { if (!(e.q > 0)) { m.h[who] = []; return; } this.add(m); if (SMALL.has(e.id)) return; const h = m.h[who]; h.push(keyOf(e)); if (h.length > 4) h.shift(); if (ends(h, dareOf(s, who))) { m.dn[who]++; m.di[who]++; m.h[who] = []; this.add(m, 3); out.push({ k: 'dare', who, n: m.dn[who] }); } } else if (e.k === 'fall' || e.k === 'pit') { m.h[who] = []; if (m.n > 1) out.push({ k: 'half', who }); m.n >>= 1; }
    else if (e.k === 'plate' && m.gate[e.i] && !m.gate[e.i][who]) { m.gate[e.i][who] = 1; this.add(m); out.push({ k: 'plate', who, i: e.i }); if (m.gate[e.i][0] && m.gate[e.i][1]) out.push({ k: 'gate', i: e.i }); }
    else if (e.k === 'splash' && !m.dive[who]) { m.dive[who] = { name: e.name, p: e.p }; if (e.p >= 40) this.add(m); if (m.dive[0] && m.dive[1]) { m.over = 3.2; } out.push({ k: 'dived', who, ...m.dive[who] }); }
  },
  together(s) { if (s.m.st === 'go') { s.m.tog++; this.add(s.m, 2); } },
  stars: (m) => [!!(m.dive?.[0] && m.dive?.[1]), m.best >= CHAIN, Math.min(...(m.dn || [0, 0])) >= NEED3],
  step(s, dt, out) { const m = s.m; if (m.st !== 'go') return false; m.t += dt; if (m.over > 0 && (m.over -= dt) <= 0) { delete m.over; m.st = 'end'; m.stars = this.stars(m).filter(Boolean).length; s.star = Math.max(s.star || 0, m.stars); const q = (s.rec ??= {}).roof ??= [0, 0, 0, 0]; q[low(s)] = Math.max(q[low(s)], m.stars); out.push({ k: 'done' }); return true; } if (m.n && !m.hold[0] && !m.hold[1] && !m.dive[0] && !m.dive[1] && (m.left -= dt) <= 0) { m.n = 0; out.push({ k: 'lost' }); return true; } return false; },
  // back on the roof he was on, or on his brother's if that one is further
  spawn(s, who) { const m = s.m, P = roofs(m.seed, true, low(s)); if (m.st !== 'go') return { x: 0, lane: who + 1, dir: 1 }; const far = Math.max(m.at[0], m.at[1]); let b = P.roofs[0]; for (const r of P.roofs) if (r.x - 1.3 <= far) b = r; return { x: b.x, lane: who + 1, dir: 1 }; },
};
