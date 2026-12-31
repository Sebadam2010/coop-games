// DOUBLE BOUNCE: how well two fell together on one bed. Alone in a file, so that a mode can use it without loading online.js in a circle.
// dt: launcher's touch minus flyer's, in truth;  d: how late the launcher sees the flyer. 0..1
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function launch(dt, d) { const lo = -.06, hi = clamp(d + .05, .08, .26), e = dt < lo ? lo - dt : dt > hi ? dt - hi : 0; return clamp(1 - e / .16, 0, 1); }
