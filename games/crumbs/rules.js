// CRUMBS: what both agree on. The host keeps it; plain JSON.
export const PIECES = 8, fresh = () => ({ ph: 'play', map: 'kitchen', n: 1, left: PIECES, awake: 0, cable: 0, sec: 0, home: 0, done: null, runs: 0, high: 0, rally: 0, at: null, obs: null, spoon: null });
export const clean = (s) => (s && typeof s === 'object' && s.v === 2 && ['play', 'end'].includes(s.ph) && typeof s.left === 'number' ? s : null);
export function act(s, who, a, out) {
  const say = (k, d = {}) => out.push([k, { who, ...d }]);
  if (a.a === 'again') { const f = fresh(); Object.assign(s, f, { v: 2, n: s.n + 1, map: a.map || s.map, runs: s.runs, high: s.high, rally: s.rally }); say('start'); return; }
  if (a.n !== undefined && a.n !== s.n) return;
  if (a.a === 'high') { if (a.h > s.high) s.high = Math.round(a.h); if (a.row > s.rally) s.rally = a.row; return; }
  if (s.ph !== 'play') return;
  if (a.a === 'cable' && !s.cable) { s.cable = 1; say('cable'); }
  if (a.a === 'wake' && !s.awake) { s.awake = 1; say('wake'); }
  if (a.a === 'break' && !(s.sec < s.next)) {
    if (s.left > 1) { s.left = Math.max(1, s.left - (a.k || 1)); s.next = s.sec + 1.2; say('broke', { left: s.left, why: a.why }); }
    else if (a.why === 'vac') { s.next = s.sec + 1.2; say('steal'); } // the last piece is never gone: the vacuum runs away with it
  }
  if (a.a === 'home' && !s.home) { s.home = 1; s.ph = 'end'; s.runs++; s.done = { left: s.left, sec: Math.round(s.sec) }; say('win', s.done); }
}
export const text = (s) => (s.ph === 'end' ? 'Cookie stolen' : s.awake ? `Running with the cookie, ${s.left} of ${PIECES} pieces` : s.cable ? 'The cable is down' : 'On the way up');
