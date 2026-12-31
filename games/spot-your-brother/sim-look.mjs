// what gives him away? means of every feature: the crowd and the Sneak
import { play, feats } from './sim.mjs'; const F = ['stops', 'mean', 'sd', 'min', 'max', 'off', 'walk', 'turns', 'vis', 'tstop', 'back', 'vmax', 'speed', 'jerk'], care = +(process.argv[2] ?? 1), A = [], B = [];
for (let s = 0; s < 40; s++) { const { R, tr } = play(7000 + s, care); tr.forEach((t, i) => (i === R.me ? B : A).push(feats(t))); }
const st = (L, k) => { const m = L.reduce((a, x) => a + x[k], 0) / L.length; return m.toFixed(1) + ' ±' + Math.sqrt(L.reduce((a, x) => a + (x[k] - m) ** 2, 0) / L.length).toFixed(1); }; F.forEach((n, k) => console.log(n.padEnd(7), 'crowd', st(A, k).padEnd(12), 'sneak', st(B, k)));
