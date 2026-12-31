// Night Shift: six short stops out of all the jobs, another set every day, the same for both (from the date). One set of hearts for the whole night.
// Every stop is made of places and throws that the labs have tried (practice.js), so a night is never impossible.
import { PRACTICE, WALLS, SHOTS } from './practice.js';
export const STOPS = 6, TWIST = { clear: { n: 'A clear night', t: 'Nothing special. Five hearts.', hp: 5 }, dark: { n: 'No dots', t: 'You do not see where it flies.', hp: 5 }, thin: { n: 'Thin ice', t: 'Only three hearts tonight.', hp: 3 }, long: { n: 'Overtime', t: 'More to do. Seven hearts.', hp: 7 } };
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function makeNight(day) {
  let r = 7; for (const c of String(day)) r = (Math.imul(r, 31) + c.charCodeAt(0)) >>> 0; const R = () => { r = (r + 0x6d2b79f5) >>> 0; let t = r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, I = (n) => Math.floor(R() * n), mix = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const k = I(i + 1); [l[i], l[k]] = [l[k], l[i]]; } return l; };
  const twist = ['clear', 'dark', 'thin', 'long'][I(4)], order = mix(['house', 'wall', 'china', 'ship', 'two']); order.push(mix(['house', 'china', 'ship', 'two'].filter((j) => j !== order[4]))[0]); const seen = {}, list = order.map((job, i) => { const hard = i > 3 ? 1 : 0, more = (hard || twist === 'long') ? 1 : 0; let lv = seen[job] !== undefined ? (seen[job] + 1) % 3 : hard ? 1 + I(2) : I(3); seen[job] = lv; return MAKE[job]({ lv, hard, more, I, mix }); });
  return { day, twist, stop: 0, hp: TWIST[twist].hp, hp0: TWIST[twist].hp, over: 0, list };
}
const best = (l) => l?.[0]?.[0] || 0;
const MAKE = {
  // floors want one thing each, and there is a way to do it that works more often than not
  house({ lv, more, mix }) { const P = PRACTICE[lv], n = 2 + more, kinds = mix(Object.keys(P)); for (let a = 0; a < 60; a++) { const ks = mix(kinds).slice(0, n), fl = n === 3 ? mix([0, 1, 2].slice(0, lv ? 3 : 2).concat(lv ? [] : [1])) : mix([0, 1, 2].slice(0, lv ? 3 : 2)).slice(0, 2); if (ks.every((k, i) => best(P[k][fl[i]]) >= .55)) { const w = [0, 0, 0]; fl.forEach((f) => w[f]++); return { job: 'house', lv, L: { bag: ks, want: w } }; } } return { job: 'house', lv, L: { bag: [kinds[0]], want: [1, 0, 0] } }; },
  wall({ lv, more, mix }) { lv %= 2; const F = Object.values(WALLS[lv]), ok = mix(Object.keys(F[0])).filter((k) => k !== 'sofa' /* too heavy: it can take for ever */ && F.every((f) => best(f[k]) >= .4)); return { job: 'wall', lv, L: { bag: (ok.length ? ok : ['tv']).slice(0, more ? 2 : 1) } }; },
  china({ lv, hard, more, I, mix }) { const k = () => ['vase', 'urn', 'teapot'][I(3)], w = mix([0, 1, 2]), q = [[[k(), w[0] % (lv ? 3 : 2)]], [[k(), w[1] % (lv ? 3 : 2)]]]; if (more) q.push(hard && lv ? [['vase', 0], ['vase', 1]] : [[k(), 0]]); return { job: 'china', lv, L: { q } }; },
  ship({ lv, more, mix }) { const ids = Object.keys(SHOTS[lv][0]).filter((k) => k !== 'port' && Object.values(SHOTS[lv]).every((g) => best(g[k]) >= .45)); return { job: 'ship', lv, L: { only: mix(ids).slice(0, 2 + more) } }; },
  two({ lv, hard, more, mix }) { lv %= 2; const a = mix(['ball', 'toaster', 'teapot', 'boot'])[0], b = mix(['tv', 'bath', 'sofa', 'toaster', 'ball'].filter((k) => k !== a))[0]; return { job: 'two', lv, L: { set: [a, b], goal: 4 + more * 2 + hard } }; },
};
// the level of a stop: the place of the job, with tonight's wishes
export function nightLevel(L, q, nt) { const o = { ...L, ...q.L, hp: nt.hp0, feat: '', say: '', night: 1, dark: nt.twist === 'dark' }; if (q.L.want) o.f = L.f.map((f, i) => ({ ...f, n: q.L.want[i] || 0 })); if (q.L.only) o.parts = L.parts.filter((p) => q.L.only.includes(p.id)); return o; }
// the sheets: how many points open them. A point is a gold medal or a star, a whole night is two
export const SKINS = [['Kitchen', 0], ['Sailor', 3], ['Hearts', 6], ['Pirate', 10], ['Night sky', 15], ['Rainbow', 21], ['Gold', 28]];
