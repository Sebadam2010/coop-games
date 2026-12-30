// DOUBLE BOUNCE: plug-in hub for all extra modes (PLAN.md "Modes as plug-ins").
// Pure: no DOM, no three.js; runs in node and in the page.
import * as VS from './versus.js';
import * as DK from './mode-dunk.js';
import * as PY from './mode-party.js';
import * as RF from './mode-roof.js';
import * as MM from './mode-more.js';
import * as PVP from './mode-pvp.js';

export const MODES = [VS, DK, PY, RF, MM, PVP];
export const of = (s) => MODES.find((m) => m.on(s)) || null;
export const on = (s) => !!of(s);
export const stage = (s) => of(s).stage(s);
export const wish = (H) => of(H.se.s)?.wish?.(H) || '';

export function act(s, who, a, out) {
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

export { VS, DK, PY, RF, MM, PVP };
