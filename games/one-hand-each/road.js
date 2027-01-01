// The way and the ground (pure, runs in node). s = metres along the road, l = metres to the right of its middle.
// Headings: yaw 0 looks along -z, turning right makes yaw smaller (three.js style, so that group.rotation.y = yaw).
export const HALF = 3.1, LEN = 585, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (k) => k * k * (3 - 2 * k), step = (v, a, b) => ease(clamp((v - a) / (b - a), 0, 1));
// [from, to, radius] + = right, - = left
const BENDS = [[78, 126, 62], [150, 205, -36], [398, 452, -31], [470, 492, 60]];
export const GATE = 292, BAR = [285.5, 290], BOX = [541, 551], START = 12, END = 562, BUMPS = [56, 138, 231, 366, 462, 505];
const curve = (s) => { let c = 0; for (const [a, b, r] of BENDS) c += step(s, a - 7, a + 7) * (1 - step(s, b - 7, b + 7)) / r; return c; };
const slope = (s) => .125 * step(s, 236, 256) * (1 - step(s, 318, 340)) - .105 * step(s, 352, 378) * (1 - step(s, 440, 468));
const noise = (x, z) => Math.sin(x * .9 + Math.sin(z * .7) * 1.3) * .5 + Math.sin(z * 1.3 + x * .37) * .3 + Math.sin(x * 2.3 - z * 1.9) * .2;
export const P = []; { let x = 0, z = 0, h = 0, y = 0; for (let s = -40; s <= LEN + 40; s++) { P.push({ s, x, z, h, y }); h -= curve(s + .5); x -= Math.sin(h); z -= Math.cos(h); y += slope(s + .5); } }
const at0 = (s) => { const i = clamp(s + 40, 0, P.length - 1.001), n = i | 0, k = i - n, a = P[n], b = P[n + 1]; return [a, b, k]; }, mix = (a, b, k) => a + (b - a) * k;
export const at = (s, l = 0) => { const [a, b, k] = at0(s), h = mix(a.h, b.h, k); return { x: mix(a.x, b.x, k) + Math.cos(h) * l, z: mix(a.z, b.z, k) - Math.sin(h) * l, h, y: mix(a.y, b.y, k) }; };
export const bend = curve, grade = slope;
// where am I? near = last known s (looks only around it); without it the whole road is searched
export function find(x, z, near = null) {
  let lo = 0, hi = P.length - 2, best = 1e9, n = 0; if (near !== null) { lo = clamp(Math.floor(near + 40) - 14, 0, hi); hi = clamp(lo + 28, 0, hi); }
  for (let i = lo; i <= hi; i++) { const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (d < best) { best = d; n = i; } }
  const a = P[n], dx = x - a.x, dz = z - a.z, f = -dx * Math.sin(a.h) - dz * Math.cos(a.h), s = a.s + clamp(f, -1.5, 1.5), q = at(s); return { s, l: (x - q.x) * Math.cos(q.h) - (z - q.z) * Math.sin(q.h), h: q.h, y: q.y };
}
const bump = (s) => { let h = 0; for (const b of BUMPS) { const d = Math.abs(s - b); if (d < .9) h += .09 * (.5 + .5 * Math.cos(d / .9 * Math.PI)); } return h; };
// height of the ground at a place on the road: flat in the middle, rough grass, then a steep bank that nobody climbs
export const lift = (q, x, z) => { const a = Math.abs(q.l), g = step(a, HALF, HALF + 1.2), b = Math.max(0, a - 6.4); return q.y + bump(q.s) * (1 - g) + g * (noise(x * .8, z * .8) * .06 - .05) + Math.min(3.2, b * b * .16); };
export const height = (x, z, near = null) => lift(find(x, z, near), x, z);
// things to drive into. soft: it flies away. r = radius
export const PROPS = []; const put = (kind, s, l, r, soft, o = {}) => { const a = at(s, l); PROPS.push({ id: PROPS.length, kind, s, l, r, soft, x: a.x, z: a.z, h: a.h, y: a.y, ...o }); };
for (const [s, l] of [[88, 4.4], [95, -3.9], [112, -4.1]]) put('bin', s, l, .38, 1);
for (let i = 0; i < 7; i++) put('cone', 158 + i * 7.5, 3.75 + Math.sin(i) * .1, .2, 1); for (let i = 0; i < 6; i++) put('cone', 404 + i * 8, 3.8, .2, 1);
for (const s of [222, 226]) put('bin', s, 4.3, .38, 1); for (let i = 0; i < 5; i++) put('post', 282 + i * 2.3, -.55, .2, 0); // the gate: an island on the left, the button on the right
put('hut', GATE + 3, -4.6, 1.5, 0); put('bin', 268, 4.1, .38, 1); put('bin', 262, -3.9, .38, 1);
for (let i = 0; i < 5; i++) put('bale', END, -4 + i * 2, .95, 0); for (const l of [-4.2, 4.2]) put('bale', END - 6, l, .95, 0);
for (let i = 0; i < 64; i++) { const s = 4 + i * 9.1 + Math.sin(i * 7.7) * 3, l = (i % 2 ? 1 : -1) * (8.6 + (i * 37 % 10) * .33); put('tree', s, l, .42, 0, { size: .8 + (i * 53 % 10) * .05 }); }
