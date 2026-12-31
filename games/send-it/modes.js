// SEND IT!: the hub of the modes. Rules only (run in node): mode-<id>.js. Pictures and words: views.js.
// A mode: { id, name, line, place(s), go(s, out), feel(s, who, e, out), step(s, dt, out) -> true if changed, spawn(s, who), act(s, who, a, out) }.
// Common to all: s.ph = id, s.m = { id, st, r: [0, 0], ... }. st 'card' (what to do, both press ENTER) -> go(); 'end' (both press ENTER: again). 'free' leaves a mode at any time.
// Only the host changes s. e is what a runner did (see online.js / main.js): trick, fall, cash, at { x, y, lane, h } 4 times a second, and each mode's own words.
import { ROOF } from './mode-roof.js'; import { RACE } from './mode-race.js'; import { TAG } from './mode-tag.js'; import { HORSE } from './mode-horse.js';
export const MODES = [ROOF, RACE, TAG, HORSE];
export const of = (s) => (s.m && MODES.find((m) => m.id === s.ph)) || null;
export const place = (s) => of(s)?.place(s) || 'yard';
let R = Math.random; export const seedWith = (f) => { R = f; };
export const newSeed = () => 1 + Math.floor(R() * 99999);
export function start(s, id, out) { const m = MODES.find((q) => q.id === id); if (!m) return; s.ph = id; s.m = { id, st: 'card', r: [0, 0], seed: newSeed() }; m.first?.(s); out.push({ k: 'stage' }); }
export function act(s, who, a, out) {
  if (typeof a === 'string' && a.startsWith('mode:')) { if (s.ph === 'free') start(s, a.slice(5), out); return true; }
  // everybody chooses his own level, before a round and between two
  if (typeof a === 'string' && a.startsWith('lv:')) { const n = +a.slice(3); if (!lvOk(s) || !(n >= 0 && n <= 3)) return true; const p = place(s); s.lv ??= [0, 0]; if (s.lv[who] === n) return true; s.lv[who] = n; if (s.m) s.m.r = [0, 0]; if (place(s) !== p) out.push({ k: 'stage' }); return true; }
  const m = of(s); if (!m) return false; if (a === 'free') { s.ph = 'free'; delete s.m; out.push({ k: 'stage' }); return true; }
  if (a === 'next' && (s.m.st === 'card' || s.m.st === 'end')) { s.m.r[who] = +!s.m.r[who]; if (s.m.r[0] && s.m.r[1]) { s.m.r = [0, 0]; if (s.m.st === 'end') { s.m = { id: m.id, st: 'card', r: [0, 0], seed: newSeed() }; m.first?.(s); } m.go(s, out); out.push({ k: 'stage' }); } return true; }
  m.act?.(s, who, a, out); return a === 'next' || a === 'lesson' ? (a === 'next') : false;
}
export const lvOk = (s) => s.ph === 'free' || !!s.m && ['card', 'res', 'end'].includes(s.m.st);
export const step = (s, dt, out) => !!of(s)?.step?.(s, dt, out);
export const feel = (s, who, e, out) => { of(s)?.feel?.(s, who, e, out); };
export const spawn = (s, who) => of(s)?.spawn?.(s, who) || null;
