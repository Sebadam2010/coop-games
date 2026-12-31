// TAG in a closed playground. One chase each, the clock counts up, the longer escape wins. The PC of the one who runs away decides about a touch (views.js), so a dodge on his screen always counts.
// The chaser gets faster every ten seconds; whoever is free for AWAY seconds has got away (6 of 100 simulated chases never ended: both lost the same time at the same boxes).
export const AWAY = 90;
export const speed = (t) => .35 + .035 * t;
export const TAG = {
  id: 'tag', name: 'Tag', line: 'Run away as long as you can. Then swap',
  place: () => 'cage', first(s) { s.m.it = s.m.seed % 2; s.m.esc = [null, null]; },
  go(s) { Object.assign(s.m, { st: 'count', c: 3, t: 0 }); },
  act(s, who, a, out) { const m = s.m; if (a !== 'next' || m.st !== 'res') return; m.r[who] = +!m.r[who]; if (m.r[0] && m.r[1]) { m.r = [0, 0]; m.it = 1 - m.it; this.go(s); out.push({ k: 'stage' }); } },
  feel(s, who, e, out) { const m = s.m; if (e.k !== 'tagged' || m.st !== 'go' || who === m.it) return; m.esc[who] = e.t; m.t = e.t; const [a, b] = m.esc; if (a !== null && b !== null) { m.st = 'end'; m.by = Math.abs(a - b) < .05 ? -1 : a > b ? 0 : 1; } else m.st = 'res'; out.push({ k: 'caught', who, t: e.t }); },
  step(s, dt, out) { const m = s.m; if (m.st === 'count') { m.c -= dt; if (m.c <= 0) { m.st = 'go'; m.t = 0; out.push({ k: 'go' }); return true; } } else if (m.st === 'go') { m.t += dt; if (m.t >= AWAY) { this.feel(s, 1 - m.it, { k: 'tagged', t: AWAY }, out); return true; } } return false; },
  spawn(s, who) { return who === s.m.it ? { x: 1, lane: 1, dir: 1 } : { x: 11, lane: 1, dir: 1 }; },
};
