// DOUBLE BOUNCE: plug-in hub for all extra modes (PLAN.md "Modes as plug-ins").
// Pure: no DOM, no three.js; runs in node and in the page.
import * as VS from './versus.js';
import * as MM from './mode-more.js';
import * as BD from './mode-bid.js';
import * as BZ from './mode-blitz.js';
import * as RC from './mode-race.js';
import * as LP from './mode-launchpad.js';
import * as RI from './mode-ride.js';
import * as GY from './mode-greedy.js';
import * as D from './ladder.js';

export const MODES = [VS, MM, BD, BZ, RC, LP, RI, GY];
export const of = (s) => MODES.find((m) => m.on(s)) || null;
export const on = (s) => !!of(s);
export const stage = (s) => of(s).stage(s);
export const wish = (H) => of(H.se.s)?.wish?.(H) || '';

export function act(s, who, a, out) {
  // how hard (ladder.js): { a: 'lv', l: 1..4 }. In a race my own level, else the one of both. It counts from the next round
  if (a.a === 'lv') { const m = D.modeOf(s), l = D.clampL(a.l); if (m && a.l >= 1 && D.get(s, m, who) !== l) { D.set(s, m, who, l); MM.relevel(s); LP.relevel(s); RI.relevel(s); out.push(['lvset', { m, who, l }]); } return true; }
  for (const m of MODES) if (m.act?.(s, who, a, out)) return true;
  return false;
}
export function step(s, dt, out) {
  let active = false;
  for (const m of MODES) if (m.step?.(s, dt, out)) active = true;
  return active;
}
export function feel(s, who, e, out) {
  for (const m of MODES) m.feel?.(s, who, m === VS && e.failed && !e.fell ? { ...e, fell: true } : e, out);
}
export function back(F, s) { for (const m of MODES) m.back?.(F, s); }
export function go(F, d, t) { for (const m of MODES) m.go?.(F, d, t); }
export function body(F, t) { for (const m of MODES) m.body?.(F, t); }
export function heard(F, e) { for (const m of MODES) m.heard?.(F, e); }
export function run(s, dt) { for (const m of MODES) m.run?.(s, dt); }
export function leave(F, e, me) {
  for (const m of MODES) if (m.leave?.(F, e, me)) return true;
  return false;
}
export function rival(H, u, was) {
  of(H.se.s)?.rival?.(H, u, was);
}

// what this version still knows. A saved run in a mode that is gone leads to the menu (rules.js, revive)
const GONE = ['dunk', 'party', 'roof', 'pvp'];
export function clear(s) {
  let gone = GONE.includes(s.ph) || s.ph === 'vs' && s.vs?.kind !== 'show'; for (const k of GONE) if (s[k]) delete s[k]; if (s.vs && s.vs.kind !== 'show') s.vs = null; return gone;
}
export { VS, MM, BD, BZ, RC, LP, RI, GY, D };
