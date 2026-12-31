// which single feature gives the careful Sneak away? control = somebody from the crowd instead of him (must be chance)
import { make, learn, rate } from './sim.mjs'; const F = ['stops', 'mean', 'sd', 'min', 'max', 'off', 'walk', 'turns', 'vis', 'tstop', 'back', 'vmax', 'speed', 'jerk'], n = +(process.argv[3] || 90), c = +(process.argv[2] ?? 1), tr = make(3e4, n, c), te = make(6e4, 60, c), p = (r) => (r.top3 * 100).toFixed(0) + '%';
const ctl = (S) => S.map((g, i) => ({ ...g, me: (g.me + 1 + i % 40) % 45 })); console.log('all', p(rate(te, learn(tr))), 'control', p(rate(ctl(te), learn(ctl(tr)))));
const only = (S, ks) => S.map((g) => ({ ...g, x: g.x.map((v) => [1, ...ks.flatMap((k) => [v[1 + k], v[15 + k]])]) })); console.log(F.map((f, k) => f + ' ' + p(rate(only(te, [k]), learn(only(tr, [k]))))).join('  '));
const w = learn(tr); console.log(F.map((f, k) => f + ' ' + w[1 + k].toFixed(1) + '/' + w[15 + k].toFixed(1)).join('  '));
