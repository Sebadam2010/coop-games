// COFFIN RUN: the way through the wood and what waits on it. Pure, the same on both PCs for the same seed.
//   s = metres along the way, l = metres to the side (right of the way is +)
export const LEN = 440, GRAVE = LEN - 12, HALF = 3.1, STEP = .5;
export const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export class Way {
  constructor(seed, hard = 0, run = 1) {
    const r = this.r = rng(seed * 7919 + hard * 31 + 5), N = Math.ceil((LEN + 40) / STEP), p = this.p = [], a = r() * 6, b = r() * 6; let x = 0, z = 0;
    // gentle bends only: sharp ones make people feel sick
    for (let i = 0; i <= N; i++) { const s = i * STEP, k = Math.min(1, s / 30), h = k * (.42 * Math.sin(s / 27 + a) + .3 * Math.sin(s / 61 + b)); p.push([x, z, h]); x += Math.sin(h) * STEP; z -= Math.cos(h) * STEP; }
    this.night = run < 2 ? 0 : 1 + (run - 2) % 4; this.items = plan(r, hard, run, this.night); this.turn = this.items.find((i) => i.k === 'turn').s; this.still = this.items.filter((i) => ['branch', 'stones', 'fork'].includes(i.k));
    // only to be seen, by one of them: who stands between the trees, where the lamps fail. Own dice, so that the way stays the same
    const q = rng(seed * 31 + run), free = (s) => !this.items.some((i) => (i.k === 'fork' || i.k === 'turn') && s > i.s - 24 && s < i.s + 20); this.ghosts = []; for (let s = 34 + q() * 20; s < GRAVE - 30; s += 30 + q() * 34) if (free(s)) this.ghosts.push({ s, l: (q() < .5 ? -1 : 1) * (HALF + 1.6 + q() * 1.6), ahead: q() < .5, lady: q() < .45 }); const spot = (a, w) => { for (let i = 0; i < 12; i++) { const s = a + q() * w; if (free(s)) return s; } return -99; }; this.dark = [run > 1 ? spot(50, 140) : -99, spot(this.turn + 22, 130)].filter((s) => s > 0);
  }
  at(s, l = 0) { const q = Math.max(0, Math.min(this.p.length - 1.001, s / STEP)), i = q | 0, k = q - i, a = this.p[i], b = this.p[i + 1], h = a[2] + (b[2] - a[2]) * k; return { x: a[0] + (b[0] - a[0]) * k + Math.cos(h) * l, z: a[1] + (b[1] - a[1]) * k + Math.sin(h) * l, h }; }
  // where on the way is this point? near = the last answer, so that it is quick
  find(x, z, near = 0) { let i = Math.max(0, Math.min(this.p.length - 2, Math.round(near / STEP))), d = (j) => (this.p[j][0] - x) ** 2 + (this.p[j][1] - z) ** 2; while (i < this.p.length - 2 && d(i + 1) < d(i)) i++; while (i > 0 && d(i - 1) < d(i)) i--; const [a, b, h] = this.p[i], dx = x - a, dz = z - b; return { s: i * STEP + dx * Math.sin(h) - dz * Math.cos(h), l: dx * Math.cos(h) + dz * Math.sin(h) }; }
  half(s) { let w = HALF; for (const f of this.items) if (f.k === 'fork' || f.k === 'turn') { const c = f.k === 'fork' ? f.s + 6 : f.s, d = Math.abs(s - c); w = Math.max(w, HALF + 1.5 * Math.max(0, Math.min(1, (14 - d) / 6))); } return w; }
}
// stones lie across the whole way but for one gap
export const stones = (it) => { const o = []; for (let l = -2.9; l <= 2.95; l += .83) if (Math.abs(l - it.gap) > 1.35) o.push(l); return o; };
export const FORK = 12, ISLE = .8; // length and half width of the thicket in the middle
export const NIGHTS = [null, ['The Hunt', 'More things run after you'], ['The Climbers', 'Look at his back'], ['Thick fog', 'You see less, shout sooner'], ['The Liar', 'He knocks more, and he lies more']];
function plan(r, hard, run, night) {
  const o = [], pick = (a) => a[r() * a.length | 0], gap = () => pick([-1.8, 0, 1.8]), side = () => (r() < .5 ? -1 : 1), gaps = []; const g3 = () => { let g; do g = gap(); while (g === gaps.at(-1)); gaps.push(g); return g; };
  // first half: one new thing at a time, each side has something to shout
  const one = [['branch', 16], ['stones', 19], ['watch', 18, { ahead: true }], ['branch', 17], ['hound', 16], ['fork', 42], ['cling', 24, { rear: false }], ['fly', 20], ['knock', 18, { lie: false }], ['stones', 16]];
  /* from the second run on they come in any order, with more or less room between them */
  if (run > 1) { for (let i = one.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [one[i], one[j]] = [one[j], one[i]]; } for (const e of one) if (e[2] && r() < .5) e[2] = e[0] === 'cling' ? { rear: true } : e[0] === 'knock' ? { lie: true } : { ahead: !e[2].ahead }; const room = { branch: 15, stones: 16, watch: 17, hound: 16, fork: 20, fly: 18, knock: 17, cling: 16 }, after = { hound: 15, fork: 10, cling: 5 }; one.forEach((e, i) => { e[1] = room[e[0]] + (after[one[i - 1]?.[0]] || 0) + r() * 5 - 1; }); }
  let s = 12; for (const [k, d, e] of one) { s += d; o.push({ k, s, ...e }); } s += 20; o.push({ k: 'turn', s }); s += 6;
  // second half: mixed, two things at once, the other one runs backwards now
  const pool = [['knockL', 'hound', 'clingR', 'fly', 'fork', 'knockT', 'watchA', 'clingL', 'hound'], ['hound', 'knockL', 'hound', 'clingR', 'fork', 'hound', 'fly', 'watchA', 'hound'], ['clingR', 'hound', 'clingL', 'fork', 'watchA', 'clingR', 'knockL', 'fly', 'clingL'], ['watchA', 'hound', 'fly', 'fork', 'clingR', 'watchB', 'knockT', 'hound', 'fly'], ['knockL', 'knockT', 'hound', 'knockL', 'fork', 'clingR', 'knockT', 'knockL', 'hound']][night], mix = []; if (hard > 2) pool.splice(4, 0, 'clingR'); /* Brutal: no time to breathe */ while (pool.length) mix.push(pool.splice(r() * Math.min(3, pool.length) | 0, 1)[0]); const end = GRAVE - 16, n = mix.length, gapS = (end - s) / (n + .6);
  for (let i = 0; i < n; i++) { const m = mix[i], a = s + 9 + gapS * i; if (m === 'fork') o.push({ k: 'fork', s: a + 5 }); else o.push({ k: m.replace(/[A-Z]$/, ''), rear: m === 'clingR', s: a, lie: m === 'knockL', ahead: m === 'watchA' });
    if (m !== 'fork' && !(m.startsWith('cling') && hard < 2)) { const k = m === 'hound' ? pick(['branch', 'stones']) : pick(['branch', 'stones']), b = a + (m === 'hound' ? 14 : 12); o.push({ k, s: b }); if (hard === 2 && m !== 'hound' && k === 'branch') o.push({ k: 'stones', s: b + 7 }); } }
  for (const i of o) { if (i.k === 'stones') i.gap = g3(); if (i.k === 'fork') i.safe = side(); if (i.k === 'cling') i.side = side(); } return o.sort((a, b) => a.s - b.s).map((i, id) => ({ ...i, id }));
}
