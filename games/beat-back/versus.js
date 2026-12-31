// VERSUS, on top of rules.js. One sets a beat and must play it once more himself ("proof"), then the other one copies it ("try").
//   he proved it:   a missed copy costs the copier a string.       he did not:   a right copy costs the setter a string ("stolen").
// Beats have to grow, from round 3 on the dots are gone while playing, from round 6 on nothing is forgiven. Pure, no DOM.
export const LIVES = 3, round = (G) => G.turn >> 1, need = (G) => [[3, 1], [3, 1], [5, 2], [5, 2]][round(G)] || [7, 3], blind = (G) => round(G) > 1, sudden = (G) => round(G) > 4;
export const forgive = (G, n) => sudden(G) ? 0 : n > 6 ? 2 : 1;
export const plOf = (s) => s.pl ?? 1 - s.by; // who plays in a copy bar
export const needT = (G) => { const [h, t] = need(G); return `${h} hits or more${t > 1 ? `, ${t} different things` : ''}.`; };
export const enough = (G, p) => { const [h, t] = need(G); return p.length >= h && new Set(p.map((n) => n.l)).size >= t; };
// what a verdict means; returns the phases that follow the answer: null = the match is over
export function settle(G, { b, ok, miss, tr }) {
  const step = G.step, set = G.who, cop = 1 - set; const res = G.res = { b, kind: ok ? 'got' : 'miss', miss, step, proof: G.proof, lost: null, tr: ok ? null : clean(tr) };
  if (step === 'proof') { G.proof = res.proof = ok ? 1 : 0; G.step = 'try'; if (ok) G.stat[set].made++; return ok ? ['echo', 'copy', 'join'] : ['replay', 'echo', 'copy', 'join']; }
  if (G.proof && !ok) res.lost = cop; else if (!G.proof && ok) res.lost = set; if (ok) G.stat[cop].ok++;
  if (res.lost !== null) { G.life[res.lost]--; G.stat[res.lost].no++; }
  G.old.push(G.cur); if (ok) { const L = { by: set, pat: G.cur, at: b + 2, pts: 0, k: G.turn % 8, kit: G.turn >= 4 ? 1 : 0 }; if (G.layers.length < 6) G.layers.push(L); else G.layers[G.turn % 6] = L; }
  const second = G.turn % 2 === 1, [x, y] = G.life; if (x <= 0 && y <= 0) { if (second) G.life = [1, 1]; } else if ((x <= 0 || y <= 0) && (second || Math.max(x, y) > 1)) { G.win = x > 0 ? 0 : 1; return null; } // the other one still gets his turn, if that can save him
  return ok ? [] : ['replay'];
}
const clean = (tr) => (Array.isArray(tr) ? tr : []).slice(0, 24).filter((n) => n && n.l >= 0 && n.l < 4 && n.s >= 0 && n.s < 16).map((n) => ({ s: n.s | 0, l: n.l | 0, o: Math.max(-90, Math.min(90, +n.o || 0)), v: .95 }));
