// CRUMBS: the bones of the little people, used by man.js and by the modelling script (dev/man.mjs)
export const LEG = [.395, .395], ARM = [.35, .36];
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const hd = norm([.72, -.7, 0]), ap = [.7, -.35, -.8], a0 = [.2, 1.365, -.01], h0 = [.115, .84, 0];
// a bone's frame: y along it, z to where the elbow or knee points. px: to the palm, pz: to the thumb (bind pose, x > 0)
export const frame = (d, pole) => { const y = norm(d), k = dot(pole, y), z = norm(pole.map((v, i) => v - y[i] * k)), x = cross(y, z), pz = norm([0 - y[0] * y[2], 0 - y[1] * y[2], 1 - y[2] * y[2]]); let px = cross(y, pz); if (px[0] > 0) px = px.map((v) => -v); return { x, y, z, px, pz }; };
export const BIND = { hips: [0, .88, 0], chest: [0, .88, 0], head: [0, 1.54, .01], arm: [a0, a0.map((v, i) => v + hd[i] * ARM[0]), a0.map((v, i) => v + hd[i] * (ARM[0] + ARM[1]))], hd, ap, leg: [h0, [h0[0], h0[1] - LEG[0], 0], [h0[0], h0[1] - LEG[0] - LEG[1], 0]], foot: [h0[0], h0[1] - LEG[0] - LEG[1] - .06, 0] };
