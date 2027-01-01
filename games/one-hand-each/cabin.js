// The inside of the car in its own axes (x right, y up, z back; metres; 0,0,0 = on the ground under the middle). Pure: used by the rules, the loose things and the picture.
// seat 0 = left, drives with the RIGHT arm. seat 1 = right, works with the LEFT arm. Both other arms are in plaster.
export const SIDE = [-1, 1], FLOOR = .3, RIM = .19;
export const EYE = [[-.38, 1.235, .1], [.38, 1.235, .1]], SHOULDER = [[-.19, 1.01, .19], [.19, 1.01, .19]], REST = [[-.25, .68, -.1], [.25, .68, -.1]], REACH = .66;
export const WHEEL = { c: [-.38, .935, -.37], n: [0, .42, .9075], up: [0, .9075, -.42] }, STICK = { base: [.05, .34, -.3], h: .42 }, HB = { pivot: [0, .42, .17], len: .33 }, KEY = [-.13, .865, -.585], PEDAL = { clutch: [-.52, .42, -.72], brake: [-.37, .42, -.72], gas: [-.22, .4, -.74] };
export const rim = (a) => WHEEL.c.map((c, i) => c + RIM * ((i ? 0 : Math.sin(a)) + Math.cos(a) * WHEEL.up[i])); // a: clockwise from the top
export const knob = (gx, gy) => [STICK.base[0] + gx * .055, STICK.base[1] + STICK.h - Math.abs(gy) * .012, STICK.base[2] + gy * .085];
export const lever = (v) => { const a = .12 + v * .85; return [HB.pivot[0], HB.pivot[1] + HB.len * Math.sin(a), HB.pivot[2] - HB.len * Math.cos(a)]; };
// boxes [x0,y0,z0, x1,y1,z1] that loose things bump into
const B = (a, b, c, d, e, f) => [a, b, c, d, e, f];
export const BOXES = [B(-1, 0, -1.2, 1, FLOOR, .8), B(-1, FLOOR, -1.3, 1, 1.0, -.84), B(-.76, .74, -.9, .76, .97, -.6), B(-.78, FLOOR, -.9, -.73, .98, .6), B(.73, FLOOR, -.9, .78, .98, .6), B(-.76, FLOOR, -.04, -.1, .54, .5), B(.1, FLOOR, -.04, .76, .54, .5), B(-.66, .5, .38, -.1, 1.08, .6), B(.1, .5, .38, .66, 1.08, .6), B(-1, .3, .46, 1, 1.5, .7), B(-.09, .3, .05, .09, .4, .5), B(-1, 1.47, -1, 1, 1.7, 1), B(.03, .3, -.32, .07, .6, -.28), B(-.8, .98, -.9, -.73, 1.5, -.5), B(.73, .98, -.9, .8, 1.5, -.5)];
// the windscreen leans: from y .97, z -.78 up to y 1.45, z -.34
export const GLASS = { y: .97, z: -.78, ny: -.675, nz: .738 }; { const l = Math.hypot(.44, .48); GLASS.ny = -.44 / l; GLASS.nz = .48 / l; }
export const outside = (p) => Math.abs(p[0]) > .84 || p[2] < -1 || p[1] > 1.75;
const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); export const dist = d2;
export const UNDER = (p) => Math.abs(p[0] - PEDAL.brake[0]) < .1 && p[2] < -.68 && p[1] < .42; // under the brake
