// Up She Goes: every rule and all the physics, no pictures. Runs in node, on the host, and on the guest as a prediction.
// Units: metres and seconds, side-on, x to the right, y up, grass at ground(x). The whole game is one plain object `s` (JSON safe).
// Nothing here uses the cloth: a throw is worked out from the two men, their height difference and how well each one snapped.
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k;
export const MODE = {
  // sun: seconds for a job, 0 = no clock at all; ask: how much work a job is; tea: what the first fresh cup costs in tips, each next one costs more; clean: a job with nothing broken earns a cup
  relaxed: { cups: 5, sun: 0, win: 1.45, keep: .9, wind: .85, ask: 1.35, tea: 1500, clean: 1 },
  normal: { cups: 4, sun: 0, win: 1.12, keep: .88, wind: 1, ask: 1.8, tea: 950, clean: 0 },
  nasty: { cups: 3, sun: 480, win: .85, keep: .87, wind: 1.35, ask: 2, tea: 900, clean: 0 },
};
// r radius, m weight, up what two of them become, dn what it splits into on the grass
export const ITEMS = {
  toaster: { r: .8, m: 1, up: 'tv', n: 'TOASTER' }, tv: { r: 1, m: 2, up: 'fridge', dn: 'toaster', n: 'TV' }, fridge: { r: 1.35, m: 3.5, up: 'piano', dn: 'tv', n: 'FRIDGE' }, piano: { r: 1.6, m: 5, up: 'car', dn: 'fridge', n: 'PIANO' }, car: { r: 1.95, m: 8, up: 'whale', dn: 'piano', n: 'CAR' }, whale: { r: 2.7, m: 13, dn: 'car', n: 'WHALE' },
  boot: { r: .85, m: 1, up: 'bath', n: 'BOOT' }, bath: { r: 1.1, m: 2, up: 'sofa', dn: 'boot', n: 'BATHTUB' }, sofa: { r: 1.35, m: 3.5, up: 'juke', dn: 'bath', n: 'SOFA' }, juke: { r: 1.6, m: 5, up: 'bus', dn: 'sofa', n: 'JUKEBOX' }, bus: { r: 2, m: 8, up: 'whale', dn: 'juke', n: 'BUS' },
  ball: { r: 1.1, m: 1, n: 'BALL' }, dog: { r: 1.1, m: 1.5, n: 'DOG', live: 1 },
  goose: { r: .95, m: 1, n: 'GOOSE', live: 1 }, sheep: { r: 1.15, m: 2.5, n: 'SHEEP', live: 1 }, cow: { r: 1.6, m: 6, n: 'COW', live: 1 },
  bigwhale: { r: 2.5, m: 10, dn: 'calf', n: 'WHALE', live: 1 }, calf: { r: 1.6, m: 5, up: 'bigwhale', n: 'HALF WHALE', live: 1 },
  cake: { r: 1.5, m: 4, n: 'CAKE' }, tier: { r: .9, m: 1, n: 'CAKE' },
  cat: { r: .85, m: 1, n: 'CAT', live: 1, guest: 1 }, porter: { r: 1.15, m: 2, n: 'MAN', live: 1, guest: 1 }, goosey: { r: .95, m: 1, n: 'GOOSE', live: 1, guest: 1 }, jukebox: { r: 1.3, m: 3, n: 'JUKEBOX', gold: 1 }, teapot: { r: .9, m: 1, n: 'TEAPOT', gold: 1 }, grand: { r: 1.6, m: 5, n: 'PIANO', gold: 1 },
  quarter: { r: 1.6, m: 4, up: 'half', n: 'MOON PIECE' }, half: { r: 2.5, m: 8, up: 'moon', dn: 'quarter', n: 'HALF MOON' }, moon: { r: 4, m: 16, dn: 'half', n: 'MOON' },
};
export const LADDERS = [['toaster', 'tv', 'fridge', 'piano', 'car', 'whale'], ['boot', 'bath', 'sofa', 'juke', 'bus', 'whale']], ladder = (s) => LADDERS[s.j.ch || 0], tier = (k) => Math.max(...LADDERS.map((l) => l.indexOf(k)));
const dnOf = (s, k) => (k === 'whale' ? ladder(s)[4] : ITEMS[k].dn);
export const PERKS = {
  rubber: { n: 'Rubber sheet', d: 'Everything bounces higher.' },
  long: { n: 'Wide sheet', d: 'You catch things past the edge.' },
  gloves: { n: 'Sticky gloves', d: 'Grab from further away.' },
  chute: { n: 'Parasols', d: 'Everything falls slower.' },
  starch: { n: 'Stiff sheet', d: 'It hangs less low.' },
  tea: { n: '2 lives', d: 'You get 2 lives now.' },
  tips: { n: 'More money', d: 'You earn half as much again.' },
};
export const cupCost = (s) => MODE[s.mode].tea * (1 + .5 * (s.cn2 || 0)); // what the next fresh cup costs in tips

const ROOFS = [[-20, 6, 0], [6, 17, 1.6], [17, 22, 0], [22, 36, 3.2], [36, 43, 0], [43, 52, 2.2], [52, 62, 4.6], [62, 71, 0], [71, 84, 3], [84, 91, 0], [91, 105, 4.2], [105, 111, 0], [111, 124, 2.2], [124, 134, 5], [134, 140, 0], [140, 151, 2.4], [151, 162, 4.4], [162, 168, 0], [168, 184, 1.2], [184, 500, -3]];
export const JOBS = [
  { id: 'street', name: 'The Chimney', place: 'Mill Street', x0: -11, x1: 12, w0: -17, w1: 20, mid: 0, g: 13,
    line: 'Throw heavy things at the chimney.', dares: ['whale', 'swap', 'loop', 'five', 'streak'] },
  { id: 'farm', name: 'Over the Church', place: 'Nettle Farm', x0: -14, x1: 7.6, w0: -20, w1: 24, mid: -4, g: 13,
    line: 'Throw the animals over the church.', dares: ['cock', 'calm', 'swap', 'loop'] },
  { id: 'harbour', name: 'Whale to Sea', place: 'Crab Harbour', long: 1.3, x0: -12, x1: 192, w0: -19, w1: 200, mid: 0, g: 12, scroll: 1,
    line: 'Bounce the whale to the sea.', dares: ['fish', 'swap', 'loop', 'five'] },
  { id: 'wedding', name: 'The Cake', place: 'Lord Puddle\'s Lawn', x0: -8, x1: 120, w0: -14, w1: 128, mid: 0, g: 9, scroll: 1,
    line: 'Catch the cakes. Carry them to the table.', dares: ['goldcake', 'tall'] },
  { id: 'hotel', name: 'Burning Hotel', place: 'Grand Hotel', night: 1, x0: -11, x1: 11, w0: -19, w1: 19, mid: 0, g: 11,
    line: 'Catch them. Throw them into a pool.', dares: ['goldthing', 'swap', 'loop'] },
  { id: 'moon', name: 'The Moon', place: 'Night Sky', night: 1, x0: -26, x1: 26, w0: -32, w1: 32, mid: 0, g: 6.4,
    line: 'Join 4 moon pieces. Bounce the moon up.', dares: ['star', 'loop', 'five', 'swap'] },
  { id: 'fair', name: 'The Ring', place: 'Funfair', night: 1, x0: -14, x1: 6, w0: -20, w1: 25, mid: -5, g: 13,
    line: 'Throw things through the ring.', dares: ['swish', 'swap', 'loop', 'streak'] },
];
// A bonus is one thing to try in a job, never needed. t: what to do, n: how often, pay: money
export const DARES = {
  swap: { t: 'Swap sides while it is in the air.', n: 2 }, loop: { t: 'Fly a circle around it in the air.', n: 2 }, five: { t: 'Touch your brother high in the air.', n: 1 }, streak: { t: 'Flick together 5 times in a row.', n: 1 }, whale: { t: 'Knock it down with a WHALE.', n: 1 },
  cock: { t: 'Fly up and take the golden bird.', n: 1 }, calm: { t: 'Hold an animal before it kicks.', n: 3 }, fish: { t: 'Hit the golden fish.', n: 6 }, goldcake: { t: 'Bring golden cakes to the table.', n: 2 }, tall: { t: 'Bring 6 cakes to the table.', n: 1 }, goldthing: { t: 'Get golden things into a pool.', n: 2 }, star: { t: 'Fly up and take a falling star.', n: 2 }, swish: { t: 'Hit the middle of the ring.', n: 2 },
};
// Tricks have a name and are paid whenever they happen, less each time.
export const TRICKS = { swap: ['SWAP', 15], loop: ['LOOP', 15], five: ['HIGH FIVE', 15], streak: ['5 IN A ROW', 15], low: ['LAST SECOND', 6], wide: ['LONG THROW', 10], save: ['DOUBLE SAVE', 15], back: ['REBOUND', 10], swish: ['BULLSEYE', 12], close: ['CLOSE CALL', 12], three: ['3 AT ONCE', 15], a20: ['20 METRES', 6], a30: ['30 METRES', 12], a40: ['40 METRES', 25] };
export const RING = { x: 12, r: 2.9 }, ringY = (s, t = 0) => (s.j.ry ?? 10) + (s.j.home >= 4 ? Math.sin((s.t + t) * .6) * 1.2 : 0);
export const CHIM = { x: 13, w: 2.6, h: 13.5, hp: 18 }, SPIRE = { x: 9, h: 14.5, body: 5.5 }, SEA = 184, TABLE = { x: 108, h: 2.1 }, POOL = 9.2, SKY = 46;
const DMG = [1, 1, 2, 4, 7, 12], HITTIP = [1, 2, 5, 12, 25, 70]; export const dmgOf = (s, k) => (tier(k) < 0 ? 0 : DMG[tier(k)] / MODE[s.mode].ask);
export const FISH = [[11, 10], [20, 12.5], [29, 13], [39, 10.5], [47, 13], [57, 16], [66, 11], [77, 14], [88, 11], [98, 15.5], [108, 12], [118, 15], [129, 18], [141, 14], [152, 16], [163, 18], [175, 12]];

export function ground(s, x) { const j = JOBS[s.job].id; if (j === 'harbour') { for (const [a, b, h] of ROOFS) if (x >= a && x < b) return h; return 0; } return 0; }
export { ROOFS };
const flat = (s, x) => (JOBS[s.job].id === 'harbour' ? Math.max(0, ground(s, x - 4), ground(s, x), ground(s, x + 4)) : 0);
export const cap = (s, x) => flat(s, x) + (JOBS[s.job].id === 'moon' ? 11 : 7.6); // the highest the sheet can hold a load
export const maxLen = (s) => (JOBS[s.job].id === 'moon' ? 44 : 17) + (has(s, 'long') ? 3 : 0);
export const has = (s, p) => s.perks.includes(p);
export const pound = (n) => '\u00a3' + Math.round(n);

// The first job is always the chimney, the last the moon; four of the other five come between, in another order each run.
export function newRun({ mode = 'normal', lesson = false, seed = 1 } = {}) {
  const s = { v: 2, leg: 0, route: [0], dd: [], rid: (seed >>> 0).toString(36), mode, job: 0, ph: 'intro', pt: 0, t: 0, cups: MODE[mode].cups, tips: 0, cupAt: MODE[mode].tea, perks: [], picks: [], vote: [-1, -1], ok: [0, 0], les: lesson ? 0 : -1, ls: {}, o: [], cr: null, last: null, men: [man(-4), man(4)], id: 0, cn: 0, rng: seed >>> 0 || 1, hs: 0, slow: 0, inv: 0, j: {}, res: null, tog: 0,
    st: { best: 0, high: '', joins: 0, slam: 0, splits: 0, breaks: 0, whales: 0, tog: 0, bestTog: 0, perf: [0, 0], late: [0, 0], early: [0, 0], solo: [0, 0], grabs: [0, 0], throws: 0, time: 0, stars: 0, saved: 0 } };
  const mix = (l) => { for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(rnd(s) * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } return l; }, two = mix([1, 6]), rest = mix([2, 3, 4, two[1]]); s.route.push(two[0], ...rest.slice(0, 3), 5); startJob(s); return s;
}
export const upgrade = (s) => { if (s.v === 1) { Object.assign(s, { v: 2, route: [0, 1, 2, 3, 4, 5], leg: s.job, dd: [], les: -1 }); startJob(s); } return s; }; // a run saved by the older game starts its job again
const man = (x) => ({ x, y: 4, vx: 0, vy: 0, tx: x, ty: 4, g: 0 });
export function rnd(s) { s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0; let t = s.rng; t ^= t >>> 15; t = Math.imul(t, 0x2c1b3c6d); t ^= t >>> 12; return ((t ^ (t >>> 15)) >>> 0) / 4294967296; }
export function startJob(s) {
  const J = JOBS[s.job]; Object.assign(s, { ph: 'intro', pt: 0, t: 0, o: [], cr: null, last: null, ok: [0, 0], hs: 0, slow: 0, inv: 0, res: null, tog: 0 });
  s.j = { best: 0, ten: 0, tips: 0, lost: 0, wt: 1.5, greed: 0, over: 0, tm: 0 };
  const ds = J.dares.filter((d) => !s.dd.includes(d)), dr = (ds.length ? ds : J.dares)[Math.floor(rnd(s) * (ds.length || J.dares.length))]; s.dd.push(dr); s.j.dare = { id: dr, n: 0, need: DARES[dr].n }; s.j.tr = {};
  if (J.scroll) s.j.cam = 3; if (J.id === 'street') Object.assign(s.j, { hp: CHIM.hp, ch: s.les >= 0 ? 0 : Math.floor(rnd(s) * 2) });
  if (J.id === 'fair') { const n = Math.round(4 * MODE[s.mode].ask), p = ['ball', 'boot', 'dog', 'sofa', 'ball', 'tv', 'juke']; Object.assign(s.j, { home: 0, need: n, ry: 9.5, q: p[0], qi: 0, up: 0 }); }
  if (J.id === 'farm') Object.assign(s.j, { q: Array.from({ length: Math.round(5 * MODE[s.mode].ask) }, (_, i) => (i < 3 ? ['goose', 'sheep', 'cow'][i] : ['goose', 'sheep', 'cow', 'dog', 'cow'][Math.floor(rnd(s) * 5)])), qi: 0, home: 0, need: Math.round(5 * MODE[s.mode].ask), cock: 1 });
  if (J.id === 'harbour') Object.assign(s.j, { fish: FISH.map(() => 1), home: 0 });
  if (J.id === 'wedding') Object.assign(s.j, { n: 0, wind: 0, wc: 7, gust: 0, drops: [[-1, 1], [2, 1], [5, 1], [16, 2], [28, 2], [40, 2], [53, 2], [66, 2], [82, 2], [94, 2]], di: 0 });
  if (J.id === 'hotel') Object.assign(s.j, { all: Math.round(20 * MODE[s.mode].ask), left: Math.round(20 * MODE[s.mode].ask), saved: 0, lostG: 0, warn: null, wave: 0 });
  if (J.id === 'moon') Object.assign(s.j, { n: 0, star: null, sc: 9, ups: 0 });
  s.men.forEach((m, i) => { const x = J.mid + (i ? 4 : -4); if (s.t === 0) Object.assign(m, { x, y: 4, vx: 0, vy: 0, tx: x, ty: 4, g: 0 }); });
}
export function chord(s, a = s.men[0], b = s.men[1]) { let L = 0; if (a.x > b.x) { const t = a; a = b; b = t; L = 1; } let x0 = a.x, x1 = b.x; if (x1 - x0 < 2.8) { const m = (x0 + x1) / 2; x0 = m - 1.4; x1 = m + 1.4; } const dx = x1 - x0; return { L, x0, x1, y0: a.y, y1: b.y, dx, len: Math.hypot(dx, b.y - a.y), slope: (b.y - a.y) / Math.min(dx, 8), mid: (x0 + x1) / 2, my: (a.y + b.y) / 2, at(x) { return a.y + clamp((x - x0) / dx, 0, 1) * (b.y - a.y); }, vy(x) { return lerp(a.vy, b.vy, clamp((x - x0) / dx, 0, 1)); } }; }
export const tension = (c) => clamp((c.len - 5) / 9, 0, 1);
export const dur = (m) => .56 + .03 * Math.min(14, m); // seconds a load stays in the sheet; the bottom is half-way
export const sunOf = (s) => (JOBS[s.job].night ? 0 : MODE[s.mode].sun * (JOBS[s.job].long || 1)) || Infinity; // seconds for this job: only Nasty has a clock
const TILT = .15; export const tiltOf = (sl) => Math.sign(sl) * Math.max(0, Math.min(1.1, Math.abs(sl)) - TILT);
export const G = (s) => JOBS[s.job].g;

// How fast and which way a load leaves the sheet. sn: [quality 0..1 or null, ...]
export function throwOf(s, V, m, sn, tog, slope) {
  const M = MODE[s.mode], moon = JOBS[s.job].id === 'moon', a = sn[0] ?? 0, b = sn[1] ?? 0;
  const keep = Math.min(.94, M.keep + (has(s, 'rubber') ? .04 : 0)), gain = ((moon ? 5 : 6) - .11 * Math.min(14, m)) * (has(s, 'rubber') ? 1.12 : 1) * Math.sqrt(G(s) / 13) * (moon ? 1.25 : 1);
  let v = Math.max(V * keep, moon ? 3.6 : 4.8) + gain * (a + b) / 2 * (tog ? 1.22 : 1); const t = tiltOf(slope);
  if (t) v = Math.max(v, moon ? 6 : 9); v = Math.min(v, 44);
  return { v, vx: clamp(-t * v * .9, -15, 15), th: Math.abs(t) > .04 };
}
// A tilted throw that nearly does the job is helped the last bit of the way. The dotted line already shows the helped throw, so nothing is hidden.
export function aimHelp(s, x, y, rad, v, vx) {
  const id = JOBS[s.job].id, g = G(s), when = (h, w = v) => { const d = w * w - 2 * g * (h - y); return d < 0 ? 0 : (w + Math.sqrt(d)) / g; }; if (Math.abs(vx) < 1) return { v, vx };
  const pull = (X, h, lo, hi) => { const t = when(h); if (!t) return; const n = (X - x) / t; if (n / vx > lo && n / vx < hi) vx = n; };
  if (id === 'farm' && vx > 0 && x < SPIRE.x - 1) { const h = SPIRE.h + rad * .8 + .8, n = Math.sqrt(Math.max(0, 2 * g * (h - y))) + .5; if (v < n && n - v < 2.6) v = n; pull(SPIRE.x + 1, h, 1, 1.7); }
  if (id === 'street' && vx > 0 && x < CHIM.x - 2 && s.les < 0) { const top = chimTop(s.j.hp); pull(CHIM.x, Math.max(2, top - 1.5), .62, 1); pull(CHIM.x, 3, 1, 1.5); }
  if (id === 'fair' && vx > 0 && x < RING.x - 3) { const t = (RING.x - x) / vx, dy = ringY(s, t) - (y + v * t - g * t * t / 2); if (t < 3 && Math.abs(dy / t) < 4) v += clamp(dy / t, -2.6, 2.6); }
  if (id === 'hotel') { const d = Math.sign(vx), X = x + vx * when(1); if (X * d > 4) { if (X * d < POOL + 1) pull(d * (POOL + 2.2), 1, 1, 2.4); else if (X * d > 17) pull(d * 15, 1, .2, 1); } }
  return { v, vx: clamp(vx, -17, 17) };
}
const inSheet = (s) => s.o.filter((o) => o.s && ITEMS[o.k] && o.k !== 'cake');
export const newObj = (s, k, x, y, vx = 0, vy = 0, e = {}) => { const o = { i: ++s.id, k, x, y, vx, vy, a: 0, w: (rnd(s) - .5) * 2, s: 0, u: .5, d: 0, V: 0, b: 0, nc: 0, th: 0, hx: 0, age: 0, kt: 0, ...e }; s.o.push(o); return o; };
const tip = (s, n, x, y, ev, why) => { n = Math.round(n * (has(s, 'tips') ? 1.5 : 1)); if (n <= 0) return; s.tips += n; s.j.tips += n; ev.push(['tip', 't' + s.tips, { n, x, y, why }]); while (s.tips >= s.cupAt) { s.cn2 = (s.cn2 || 0) + 1; s.cupAt += cupCost(s); s.cups = Math.min(12, s.cups + 1); ev.push(['cup', 'q' + s.cupAt, { x, y }]); } };
function hurt(s, x, y, ev, why) { s.st.breaks++; if (s.les >= 0 || s.ph !== 'play') return; if (s.inv > 0) return; s.inv = why === 'cake' ? 12 : s.job ? 2.5 : 18; s.cups--; s.j.lost++; ev.push(['hurt', 'h' + s.cups + '_' + s.id, { x, y, why, left: s.cups, k: s.lk }]); if (s.cups <= 0) { s.ph = 'lost'; s.pt = 0; s.slow = 0; ev.push(['lost', 'lost', {}]); } }
export function finishJob(s, ev, text) { if (s.ph !== 'play') return; s.ph = 'done'; s.pt = 0; s.ok = [0, 0]; const star = 1 + (s.j.lost === 0 ? 1 : 0) + (s.j.greed ? 1 : 0); s.st.stars += star; s.res = { star, lost: s.j.lost, greed: s.j.greed, tips: s.j.tips, best: s.j.best, text }; ev.push(['done', 'd' + s.job, { star, text }]); }

// A named trick: paid, and it counts for the bonus of the job if that asks for it
export function bump(s, id, x, y, ev, n = 1) { const d = s.j.dare; if (!d || d.id !== id || d.ok || s.les >= 0 || s.ph !== 'play') return; d.n = Math.min(d.need, d.n + n); if (d.n >= d.need) { d.ok = 1; s.j.greed = 1; ev.push(['bonus', 'bo' + s.leg, { x, y }]); tip(s, 40, x, y, ev, 'bonus'); } }
export function trick(s, id, x, y, ev) { if (s.les >= 0 || s.ph !== 'play') return; const c = s.j.tr[id] = (s.j.tr[id] || 0) + 1; bump(s, id, x, y, ev); s.st.tricks = (s.st.tricks || 0) + 1; const n = Math.round(TRICKS[id][1] / (1 + (c - 1) * .6)); if (c > 5) return; ev.push(['trick', 'tk' + id + c, { id, x, y, n }]); tip(s, n, x, y, ev, 'trick'); }

// The bang of a flick. `me` snapped bounce n with quality q (0..1) and timing error e (seconds, judged on his own screen). Late news still counts.
export function applySnap(s, me, n, q, e, ev = []) {
  if (s.cr && s.cr.n === n) { if (q > (s.cr.sn[me] ?? 0)) { s.cr.sn[me] = q; s.cr.e[me] = e; } return ev; } // his best flick of the bounce counts: a hand that only moved to the load cannot spoil it
  const l = s.last; if (!l || l.n !== n || q <= (l.sn[me] ?? 0) || l.t > .75) return ev;
  l.sn[me] = q; l.e[me] = e; const was = l.v, tog = together(l), r = throwOf(s, l.V, l.m, l.sn, tog, l.sl); let hit = 0;
  for (const i of l.ids) { const o = s.o.find((q) => q.i === i); if (!o || o.s || o.h) continue; const d = r.v - was, k = Math.max(0, 1 - l.t); o.vy += d; o.y += d * l.t * k; const z = was / r.v; if (!o.th) { o.vx *= z; if (o.ax) o.ax *= z * z; } hit = 1; }
  l.v = r.v; if (hit) snapEvent(s, l, r.v, ev, 1); return ev;
}
const together = (c) => c.sn[0] > 0 && c.sn[1] > 0 && Math.abs(c.e[0] - c.e[1]) < .11 * MODE[s0(c)].win; const s0 = (c) => c.md;
function snapEvent(s, c, v, ev, late) {
  const both = c.sn[0] > 0 && c.sn[1] > 0, tog = together(c); if (both && !c.done) { c.done = 1; if (tog) { s.tog++; s.st.tog++; s.st.bestTog = Math.max(s.st.bestTog, s.tog); if (s.tog % 5 === 0) trick(s, 'streak', c.x, c.y + 2, ev); } else s.tog = 0; if (s.les === 1) s.ls.n = (s.ls.n || 0) + 1; if (tog && Math.min(c.sn[0], c.sn[1]) > .9) s.hs = Math.max(s.hs, .07); } // a perfect one stops the world for a blink
  ev.push(['snap', 'l' + c.n + (both ? 'b' : late ? 'x' : ''), { n: c.n, a: c.sn[0], b: c.sn[1], e: c.e, tog, v, x: c.x, y: c.y, m: c.m, run: s.tog, late }]);
}

export function step(s, dt, ev = []) {
  s.pt += dt; if (s.ph !== 'play' && s.ph !== 'done') { if (s.ph === 'intro' && s.ok[0] && s.ok[1] && s.pt > .4) { s.ph = 'play'; s.pt = 0; ev.push(['go', 'go' + s.job, {}]); } if (s.ph === 'pick' && s.ok[0] && s.ok[1]) { const [a, b] = s.vote; takePerk(s, s.picks[a === b ? a : rnd(s) < .5 ? a : b], ev); } return ev; }
  if (s.hs > 0) { s.hs -= dt; dt *= .04; } else if (s.slow > 0) { s.slow -= dt; dt *= .38; }
  if (s.ph === 'done' && s.ok[0] && s.ok[1] && s.pt > .8) { nextJob(s, ev); return ev; }
  if (s.ff?.[0] && s.ff[1] && s.ph === 'play' && s.les < 0 && s.j.wt > 0 && !s.o.some((o) => !o.gone && !o.over && !o.out && o.k !== 'cake')) s.j.wt -= dt * 5; // both hold SPACE: the next load comes at once
  const J = JOBS[s.job], M = MODE[s.mode], c = chord(s), T = tension(c), g = G(s), men = s.men; s.inv = Math.max(0, s.inv - dt); if (s.ph === 'play') { if (s.les < 0) s.t += dt; s.st.time += dt; }
  // who is holding what
  for (const o of s.o) o.h = 0; men.forEach((m, i) => { if (!m.g) return; const o = s.o.find((q) => q.i === m.g); if (o && !o.s && !o.gone && o.k !== 'cake') o.h |= i + 1; });
  const any = men[0].g || men[1].g;
  if (s.last) { s.last.t += dt; if (s.last.t > 1.2) s.last = null; }
  // the cradle: everything in the sheet goes down and up together
  if (s.cr) {
    const cr = s.cr, inn = inSheet(s); if (!inn.length) s.cr = null; else {
      cr.t += dt; const k = Math.min(1, cr.t / cr.D), sh = Math.sin(Math.PI * k) ** .85, stiff = (8.4 - .14 * Math.min(16, cr.m)) * (.82 + .5 * T) * (has(s, 'starch') ? 1.3 : 1) * (J.id === 'moon' ? .95 : 1), A = Math.min(9, cr.V / stiff + .05 * cr.m * (1.2 - T)); cr.A = A;
      inn.sort((a, b) => a.u - b.u); for (const o of inn) { o.d += (A * sh - o.d) * (1 - Math.exp(-28 * dt)); o.u += (.5 - o.u) * dt * .8 - clamp(c.slope, -1, 1) * dt * .5; o.u = clamp(o.u, .1, .9); }
      for (let i = 1; i < inn.length; i++) { const a = inn[i - 1], b = inn[i], want = (R(a) + R(b)) * .9 / c.dx, gap = b.u - a.u; if (gap < want) { const p = (want - gap) / 2 * Math.min(1, dt * 14); a.u -= p; b.u += p; } }
      const sag = Math.max(...inn.map((o) => o.d));
      for (const o of inn) { const x = lerp(c.x0, c.x1, o.u), top = lerp(c.y0, c.y1, o.u), y = top - sag * (.75 + .25 * (o.d / (sag || 1))) + R(o) * .92; o.vx = (x - o.x) / Math.max(dt, .001); o.x = x; o.y = y; o.vy = 0; o.a += -c.slope * dt * 1.5 - o.a * dt * 3 * (ITEMS[o.k].live ? 1 : .6); }
      if (k >= 1) launch(s, c, inn, ev);
      else for (const o of inn) if (o.y - R(o) * .92 < ground(s, o.x) - .12) { s.cr = inn.length > 1 ? s.cr : null; o.s = 0; o.y = ground(s, o.x) + R(o); touch(s, o, ev, true); }
    }
  }
  // flying things
  if (J.scroll && s.ph === 'play') { const d = c.mid - s.j.cam, v = J.id === 'wedding' ? 1.25 : 7.5; s.j.cam = clamp(s.j.cam + clamp((Math.abs(d) < .8 ? 0 : d - Math.sign(d) * .8) * .9, -v, v) * dt, J.x0 + 11, J.x1 - 11); }
  for (const o of s.o) { o.age += dt; o.nc = Math.max(0, o.nc - dt); if (o.s || o.gone) continue; const it = ITEMS[o.k];
    let gg = g * (o.gk || 1); if (o.vy < 0) gg *= (has(s, 'chute') ? .72 : 1); const twin = o.h && ITEMS[o.k].up && !o.whole && s.o.find((q) => q !== o && q.k === o.k && !q.gone), free = twin || J.id === 'moon'; if (o.h) gg *= o.vy < 0 ? (free ? .5 : .75) : .85; o.vy -= gg * dt; if (o.vy < -26) o.vy = -26;
    // without a twin a load can be steadied, never carried: only the sheet lifts
    if (o.h) { let F = 13 + 62 / it.m; if (has(s, 'gloves')) F *= 1.8; const n = o.h === 3 ? 2 : 1; let ax = 0, ay = 0; men.forEach((m, i) => { if (!(o.h & (i + 1))) return; const tow = J.id === 'moon' || twin && (twin.x - o.x) * (m.tx - o.x) > 0 ? 17 : J.id === 'harbour' ? 3 : 5; ax += clamp((clamp((m.tx - o.x) * 5, -tow, tow) - o.vx) * 9, -F, F) / n; ay += clamp((m.ty - o.y) * 2.2, -6, free ? 6 : Math.min(6, gg * .6)) / n; }); o.vx += ax * dt; o.vy += ay * dt; o.th = 0; }
    else if (o.ax) o.vx += o.ax * dt; // twins drift apart on the way up and back together on the way down, as planned at the launch
    if (it.live && o.kick !== undefined) kick(s, o, dt, ev);
    o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.w * dt; o.w *= 1 - dt * .3; if (it.live || it.guest) o.a -= o.a * dt * .8;
    if (o.x < J.w0 + R(o) && !o.out) { o.x = J.w0 + R(o); o.vx = Math.abs(o.vx) * .5; o.th = 0; } if (o.x > J.w1 - R(o) && !o.out) { o.x = J.w1 - R(o); o.vx = -Math.abs(o.vx) * .5; o.th = 0; }
    const h = o.y - R(o); if (h > s.j.best && s.ph === 'play') { s.j.best = h; if (h > s.st.best) { s.st.best = h; s.st.high = o.k; } if (o.vy > 0 && s.les < 0) { const k = Math.floor(h / 10); if (k > s.j.ten) { s.j.ten = k; if (k > 1 && k < 5) trick(s, 'a' + k * 10, o.x, o.y, ev); } } }
  }
  // twins: a held one and its twin, both in the air
  const fly = s.o.filter((o) => !o.s && !o.gone);
  for (let i = 0; i < fly.length; i++) for (let k = i + 1; k < fly.length; k++) { const a = fly[i], b = fly[k]; if (a.gone || b.gone) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, rr = R(a) + R(b), up = a.k === b.k && !a.whole && ITEMS[a.k].up;
    if (up && (a.h || b.h) && a.age > .25 && b.age > .25) { if (d < rr * 1.02) { merge(s, a, b, up, ev); continue; } if (d < rr + 3) { const p = 26 * dt / d; a.vx += dx * p * .5; b.vx -= dx * p * .5; a.vy += dy * p; b.vy -= dy * p; } }
    else if (d < rr * .95 && !(a.h || b.h)) { const p = (rr * .95 - d) * 6 * dt * Math.sign(dx || 1); a.x -= p * .5; b.x += p * .5; } }
  // into the sheet
  for (const o of s.o) { if (o.s || o.gone || o.h || o.nc > 0 || o.vy > 1 || o.k === 'cake') continue; if (o.x < c.x0 - 1.1 - (has(s, 'long') ? 1.2 : 0) || o.x > c.x1 + 1.1 + (has(s, 'long') ? 1.2 : 0)) continue; const top = c.at(o.x), bot = o.y - R(o) * .92, cv = c.vy(o.x); if (bot > top + .1 || bot < top - (any ? .6 : 2.1) - R(o) * .3 || o.vy - cv > 1 || cv > 9 || (top > flat(s, o.x) + (J.id === 'moon' ? 12.5 : 9.2) && (any || cv > 1.5 || o.vy > -2))) continue;
    if (J.id === 'wedding') { stack(s, o, c, ev); continue; }
    land(s, o, c, Math.min(34, Math.max(3, -(o.vy - Math.min(0, cv)) * (has(s, 'chute') ? 1.18 : 1))), ev); }
  // onto the grass
  for (const o of [...s.o]) if (!o.s && !o.gone && o.k !== 'cake' && o.y - R(o) < ground(s, o.x)) { const gy = ground(s, o.x); if (o.y - R(o) < gy - 1.4 && J.id === 'harbour' && o.y < gy) { o.x -= Math.sign(o.vx || 1) * .3; o.vx *= -.4; o.y += .5; } touch(s, o, ev, false); }
  s.o = s.o.filter((o) => !o.gone && o.y > -9);
  if (s.ph === 'play') { if (s.les >= 0) lesson(s, dt, ev); else { JOB[J.id](s, dt, ev, c); air(s, dt, ev, c); }
    if (s.les < 0 && s.ph === 'play' && s.t > sunOf(s)) { s.j.over += dt; if (s.j.over > 18) { s.j.over = 0; s.inv = 0; hurt(s, c.mid, c.my + 2, ev, 'dark'); } } }
  return ev;
}
export const R = (o) => ITEMS[o.k].r;
// Tricks the two men do while a load is up: a circle around it, touching each other high up
function air(s, dt, ev, c) {
  const a = s.men[0], b = s.men[1], up = s.o.filter((o) => !o.s && !o.gone && !o.out && o.k !== 'cake' && o.k !== 'tier'); s.mt = Math.max(0, (s.mt || 0) - dt); if (!up.length) { s.lp = null; return; }
  if (!s.mt && a.y > 9 && b.y > 9 && !a.g && !b.g && Math.hypot(a.x - b.x, a.y - b.y) < 2.3) { s.mt = 4; trick(s, 'five', (a.x + b.x) / 2, (a.y + b.y) / 2 + 1, ev); }
  s.lp ??= [[0, 0, 0], [0, 0, 0]]; s.men.forEach((m, i) => { const l = s.lp[i], o = up.find((q) => q.i === l[0]) || up.reduce((p, q) => (Math.hypot(q.x - m.x, q.y - m.y) < Math.hypot(p.x - m.x, p.y - m.y) ? q : p)); if (m.g || Math.hypot(o.x - m.x, o.y - m.y) > R(o) + 5.5) { l[0] = 0; return; } const t = Math.atan2(m.y - o.y, m.x - o.x); if (l[0] !== o.i) { s.lp[i] = [o.i, 0, t]; return; } let d = t - l[2]; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; l[1] += d; l[2] = t; if (Math.abs(l[1]) > 5.9) { s.lp[i] = [0, 0, 0]; trick(s, 'loop', o.x, o.y + R(o), ev); } });
}
function land(s, o, c, V, ev) {
  o.s = 1; o.h = 0; o.b = 0; o.nb = 0; o.th = 0; o.nc = 0; o.u = clamp((o.x - c.x0) / c.dx, .1, .9); o.d = 0; if (o.kick !== undefined) { o.kick = 1; o.kd = rnd(s) < .5 ? -1 : 1; } const m = ITEMS[o.k].m;
  if (!s.cr) { s.cr = { n: ++s.cn, t: 0, D: dur(m) * (JOBS[s.job].id === 'moon' ? 1.25 : 1), V, m, A: 0, sn: [null, null], e: [0, 0], md: s.mode }; } else { s.cr.V = Math.max(s.cr.V, V); s.cr.m = Math.min(16, s.cr.m + m); if (s.cr.t < s.cr.D * .4) s.cr.D = Math.max(s.cr.D, dur(s.cr.m)); }
  if (o.sh && s.les < 0) { if (o.lc !== undefined && o.lc !== c.L) trick(s, 'swap', o.x, o.y + 1, ev); if (o.x0 !== undefined && Math.abs(o.x - o.x0) > 13) trick(s, 'wide', o.x, o.y + 1, ev); if (o.y - R(o) - ground(s, o.x) < 1.5 && V > 9) trick(s, 'low', o.x, o.y + 1, ev); if (o.rb) trick(s, 'back', o.x, o.y + 1, ev); } o.rb = 0; o.lc = undefined;
  if (o.sp) { const q = s.o.find((z) => z !== o && z.sp === o.sp && !z.gone); if (o.spd || q?.spd) trick(s, 'save', o.x, o.y + 1, ev); else if (q) q.spd = 1; o.sp = 0; }
  if (o.fresh) { o.fresh = 0; if (s.les === 5) s.ls.c = 1; ev.push(['caught', 'k' + o.i, { k: o.k, x: o.x, y: o.y }]); if (o.k === 'whale' || o.k === 'moon') tip(s, 10, o.x, o.y, ev, 'catch'); }
  ev.push(['land', 'c' + s.cn + '_' + o.i, { k: o.k, V, m, x: o.x, y: o.y, n: s.cn }]);
}
// a level throw comes down near the middle, wherever it lay in the sheet
const homeOf = (s, c, x) => { const J = JOBS[s.job], md = J.scroll || J.id === 'farm' ? c.mid : c.mid * .65 + J.mid * .35; return lerp(x, md, .85); };
function launch(s, c, inn, ev) {
  const cr = s.cr, tog = together(cr), r = throwOf(s, cr.V + (inn[0].k === 'moon' ? Math.min(8, s.j.ups * .5) : 0), cr.m, cr.sn, tog, c.slope), g = G(s), T = r.v / g, n = inn.length; s.cr = null; s.st.throws++;
  const sm = (cr.sn[0] || 0) - (cr.sn[1] || 0), side = c.L ? -1 : 1, crook = (cr.sn[0] !== null || cr.sn[1] !== null) && Math.abs(sm) > .3 ? sm * side * 1.3 : 0; // a lonely snap drifts towards the man who missed it
  if (inn[0].k === 'moon') s.j.ups++; if (n > 2) trick(s, 'three', c.mid, c.my + 2, ev); for (const o of inn) { o.lc = c.L; o.x0 = o.x; }
  inn.forEach((o, i) => { o.s = 0; o.sh = 1; o.nc = .28; o.vy = r.v; o.th = r.th ? 1 : 0; const idx = i - (n - 1) / 2; o.ax = 0; o.vx = r.vx + crook + (r.th ? idx * .8 : 0); if (r.th) { const q = aimHelp(s, o.x, o.y, R(o), r.v, o.vx); o.vy = q.v; o.vx = q.vx; } if (!r.th) { const e = homeOf(s, c, o.x) + (n > 1 ? idx * (R(o) * 2 + .9) : 0); if (n < 2) o.vx += clamp((e - o.x) / (2 * T), -4, 4); else { const S = (o.x + e) / 2 * .2 + (c.mid * .8 + idx * (R(o) * 2 + 3.6)) , a = clamp((e - 2 * S + o.x) / (T * T), -9, 9); o.ax = a; o.vx += clamp((e - o.x) / (2 * T) - a * T, -9, 9); } } o.w = (ITEMS[o.k].live ? .4 : 1) * (-o.vx * .16 + (rnd(s) - .5) * 1.6); if (o.kick !== undefined) o.kick = 0; o.h0 = 0; });
  s.last = { n: cr.n, t: 0, V: cr.V, m: cr.m, sn: cr.sn, e: cr.e, md: cr.md, sl: c.slope, v: r.v, ids: inn.map((o) => o.i), x: c.mid, y: c.my, done: cr.done }; snapEvent(s, s.last, r.v, ev, 0);
}
function merge(s, a, b, up, ev) {
  const slam = Math.hypot(a.vx - b.vx, a.vy - b.vy), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; a.gone = b.gone = 1; const g = G(s), o = newObj(s, up, x, y, (a.vx + b.vx) * .1, Math.max(-1, (a.vy + b.vy) * .2) + Math.sqrt(g / 13) * (8.2 + Math.min(18, slam) * .22), { nc: .3, fresh: 1, sh: a.sh || b.sh, nb: a.nb || b.nb, w: (rnd(s) - .5) * 3 }); if (ITEMS[up].live) o.kick = 1; o.a = 0;
  s.mt = 3; s.st.joins++; s.st.slam = Math.max(s.st.slam, slam); if (up === 'whale' || up === 'bigwhale') s.st.whales++; const m = ITEMS[up].m; s.hs = .05 + .009 * m; s.slow = m >= 8 ? .55 : .15; if (s.les === 4) s.ls.m = 1; s.men.forEach((q) => { if (q.g === a.i || q.g === b.i) q.g = 0; });
  ev.push(['merge', 'm' + a.i + '_' + b.i, { k: up, x, y, slam, m, h: a.h | b.h, a: a.i, b: b.i }]); if (s.les < 0) tip(s, 2 + m * .6 + (slam > 14 ? 4 : 0), x, y, ev, slam > 14 ? 'slam' : 'join');
}
function touch(s, o, ev, belly) {
  const it = ITEMS[o.k], gy = ground(s, o.x), J = JOBS[s.job].id, x = o.x; if (SAFE[J]?.(s, o, ev)) return; const hop = Math.sqrt(G(s) / 13);
  if (it.dn && !o.whole) { o.gone = 1; const k = dnOf(s, o.k), r = ITEMS[k].r, face = o.x > s.men[0].x / 2 + s.men[1].x / 2 ? -1 : 1; s.st.splits++; for (const d of [-1, 1]) { const q = newObj(s, k, x + d * r * .9, gy + r + .1, d * 3.1 * hop + face * .8, (10.4 + (d === face ? .6 : 0)) * hop, { b: 1, sh: o.sh, nb: 1, nc: .25, th: 0, w: -d * 4 }); if (it.live) q.kick = 1; q.hx = d * 2.2; q.sp = o.i; } ev.push(['split', 's' + o.i, { k: o.k, to: k, x, y: gy, belly }]); if (s.les === 5) s.les = 4; if (o.nb && J === 'harbour') hurt(s, x, gy + 1, ev, 'again'); return; } // joined again off the grass and dropped again: nothing was caught in between
  if (!o.b) { o.b = 1; o.y = gy + R(o); o.vy = 9.8 * hop; o.vx = clamp((s.men[0].x / 2 + s.men[1].x / 2 - x) * .5, -3, 3); o.th = 0; o.nc = .2; ev.push(['thud', 'u' + o.i + '_' + Math.round(o.age), { k: o.k, x, y: gy, m: it.m }]); return; }
  o.gone = 1; s.lk = o.k; ev.push(['break', 'b' + o.i, { k: o.k, x, y: gy, m: it.m }]); if (it.gold) { s.st.breaks++; return; } s.j.lostG = (s.j.lostG || 0) + 1; hurt(s, x, gy + 1, ev, it.live ? 'live' : 'break');
}
function kick(s, o, dt, ev) { // animals brace for half a second, then kick sideways, unless a man holds them
  if (o.kick === 0 && !o.th && o.vy < 7 && o.y > 7) { o.kick = 2; o.kt = .75; ev.push(['brace', 'r' + o.i + '_' + s.cn, { i: o.i, x: o.x, y: o.y }]); }
  if (o.kick === 2) { o.kt -= dt; if (o.h) { o.kick = 1; o.vy = Math.max(o.vy, 2) + 3; ev.push(['calm', 'a' + o.i + '_' + s.cn, { x: o.x, y: o.y, k: o.k }]); bump(s, 'calm', o.x, o.y, ev); tip(s, 3, o.x, o.y, ev, 'calm'); } else if (o.kt <= 0) { o.kick = 1; const d = o.kd || 1; o.vx += d * 3.4; o.w = d * 5; o.th = 1; ev.push(['kick', 'e' + o.i + '_' + s.cn, { x: o.x, y: o.y, k: o.k, d }]); } }
}
const arc = (s, k, x, y, tx, T, e = {}) => { const g = G(s), o = newObj(s, k, x, y, (tx - x) / T, (4 - y) / T + g * T / 2, { free: 1, ...e }); s.o.at(-1).w = 2; return o; };
// seconds until a flying thing is back at sheet height; a new twin is thrown so that it lands together with the first: two loads, one bounce, one UP
const landIn = (s, o) => { const h = o.y - R(o) - 4.6, g = G(s); return h < 0 && o.vy <= 0 ? 0 : (o.vy + Math.sqrt(Math.max(0, o.vy * o.vy + 2 * g * h))) / g; };
const meet = (s, live, wait) => { const o = live.find((q) => !q.s && !q.h && !q.b); if (o) { const t = landIn(s, o); if (t > 1.45 && t < 2.9) return t + .05; } return wait < -4 ? 1.9 : 0; };
const spawn = (s, k, x, y, tx, T, ev, e) => { const o = arc(s, k, x, y, tx, T, e); ev.push(['spawn', 'n' + o.i, { k, x, y }]); return o; };

function lesson(s, dt, ev) {
  const l = s.ls, van = JOBS[0].w0 + 2; l.t = (l.t || 0) + dt; const live = s.o.filter((o) => !o.gone), next = () => { s.les++; s.ls = {}; ev.push(['step', 'z' + s.les, {}]); };
  if (s.les === 0) { if (!live.length && l.t > 2.2) spawn(s, 'toaster', van, 2, chord(s).mid, 1.9, ev); if (s.cn >= 3) next(); }
  else if (s.les === 1) { if (!live.length && l.t > .8) { l.t = 0; spawn(s, 'toaster', van, 2, chord(s).mid, 1.9, ev); } if ((l.n || 0) >= 2) next(); }
  else if (s.les === 2) { if (!live.length && l.t > .8) { l.t = 0; spawn(s, 'toaster', van, 2, chord(s).mid, 1.9, ev); } if (live.some((o) => o.y > 10.5)) next(); }
  else if (s.les === 3) { if (!live.length && l.t > .8) { l.t = 0; spawn(s, 'toaster', van, 2, chord(s).mid, 1.9, ev); } for (const o of live) if (!o.s && o.th && o.vx > 2 && o.x + R(o) > CHIM.x && o.y < chimTop(CHIM.hp) + 3) { o.gone = 1; s.hs = .08; ev.push(['chim', 'wl' + o.i, { d: 1, x: CHIM.x, y: o.y, k: o.k, hp: CHIM.hp, m: 4 }]); next(); break; } }
  else if (s.les === 4) { if (live.length < 2 && l.t > .9 && !live.some((o) => o.k !== 'toaster')) { const T = live.length ? meet(s, live, 1 - l.t) : 1.9; if (T) { l.t = 0; spawn(s, 'toaster', van, 2, chord(s).mid + 1.2, T, ev); } } if (l.m) next(); }
  else if (s.les === 5) { if (l.c || !live.length && l.t > 1) skipLesson(s, ev); }
}
// after the lesson comes the card of the first job
export const skipLesson = (s, ev) => { if (s.les < 0) return; s.les = -1; s.ls = {}; s.tog = 0; startJob(s); ev.push(['real', 'real', {}]); };

const JOB = {
  street(s, dt, ev, c) { const j = s.j, live = s.o.filter((o) => !o.gone); j.wt -= dt;
    const n = {}; for (const o of live) n[o.k] = (n[o.k] || 0) + 1; const lone = ladder(s).find((k) => n[k] === 1 && k !== 'whale');
    if (j.wt <= 0) { if (!live.length) { j.wt = 1.1; spawn(s, ladder(s)[1], -15, 2, c.mid, 1.9, ev); } else if (live.length < 3 && lone && !live.some((o) => o.free && o.age < 3)) { const T = meet(s, live, j.wt); if (T) { j.wt = 1.4; spawn(s, lone, -15, 2, c.mid + 1.5, T, ev); } } }
    if (n[lone] && s.o.some((o) => o.fresh)) j.wt = Math.max(j.wt, 1.6);
    const top = chimTop(j.hp); for (const o of live) { if (o.s || o.hitT > s.t || o.x + R(o) < CHIM.x || o.x - R(o) > CHIM.x + CHIM.w || o.y - R(o) > top) continue; const d = o.sh && tier(o.k) >= 0 ? DMG[tier(o.k)] : 0; /* only what the sheet threw does harm */ j.hp = Math.max(0, j.hp - d / MODE[s.mode].ask); o.rb = 1; if (j.hp < .2) j.hp = 0; o.hitT = s.t + .8; const side = o.x < CHIM.x + CHIM.w / 2 ? -1 : 1; o.x = side < 0 ? Math.min(o.x, CHIM.x - R(o) * .6) : o.x; s.hs = .04 + .012 * ITEMS[o.k].m; ev.push(['chim', 'w' + o.i + '_' + j.hp.toFixed(1), { d, x: CHIM.x, y: Math.min(o.y, top), k: o.k, hp: j.hp, m: ITEMS[o.k].m }]); if (d) tip(s, HITTIP[tier(o.k)], o.x, o.y, ev, 'hit');
      if (j.hp <= 0) { if (o.k === 'whale') bump(s, 'whale', o.x, o.y, ev); o.out = 1; o.th = 1; o.vx = 9; o.vy = 6; s.slow = 1.4; finishJob(s, ev, { k: o.k }); } else { o.vx = side * -1 * -Math.max(5, Math.abs(o.vx) * .7) * 1; o.vx = side < 0 ? -Math.max(5, Math.abs(o.vx) * .8) : Math.abs(o.vx); o.vy = Math.max(5.5, o.vy * .4 + 5); o.th = 0; o.w = 5; } }
  },
  farm(s, dt, ev, c) { const j = s.j, J = JOBS[1], live = s.o.filter((o) => !o.gone && !o.over); j.wt -= dt;
    if (j.wt <= 0 && j.qi < j.q.length && live.length < (j.qi >= 3 ? 2 : 1)) { spawn(s, j.q[j.qi++], -18, 1.5, c.mid, 2, ev, { kick: 1 }); j.wt = j.qi >= 3 ? 5 : 2.2; }
    for (const o of s.o) { if (o.s || o.gone || o.over) continue; const h = Math.abs(o.x - SPIRE.x) < 1.1 ? SPIRE.h : 0, body = o.x > SPIRE.x - 4.5 ? SPIRE.body : 0, low = o.y - R(o) * .8;
      if (o.x + R(o) * .6 > SPIRE.x - .5 && o.x < SPIRE.x && low < SPIRE.h || o.x + R(o) > SPIRE.x - 4.4 && low < SPIRE.body) { if (o.vx > 0 || o.vy < 0) { const T = (8 + Math.sqrt(64 + 2 * J.g * Math.max(0, o.y - 5))) / J.g; o.vy = 8; o.vx = Math.min(-2.5, (c.mid - o.x) / T); o.th = 0; o.ax = 0; o.x -= .15; o.w = 4; o.rb = 1; ev.push(['bong', 'g' + o.i + '_' + s.cn, { x: o.x + R(o), y: o.y, k: o.k }]); } }
      else if (o.x > SPIRE.x) { o.over = 1; o.th = 1; o.out = 1; o.kick = 1; o.vx = Math.max(4, o.vx); o.gk = .8; const m = low - SPIRE.h; ev.push(['over', 'v' + o.i, { x: o.x, y: o.y, k: o.k, m }]); tip(s, 6 + ITEMS[o.k].m * 2, o.x, o.y, ev, 'over'); if (m < 1) trick(s, 'close', o.x, o.y + 1, ev); } }
    if (j.cock && s.o.some((o) => !o.s && o.y > 6)) s.men.forEach((m, i) => { if (m.hb && j.cock && Math.hypot(m.x - SPIRE.x, m.y - SPIRE.h - 1) < 2.8) { j.cock = 0; s.st.solo[i]++; bump(s, 'cock', SPIRE.x, SPIRE.h + 1, ev); ev.push(['gold', 'cock', { x: SPIRE.x, y: SPIRE.h + 1, who: i }]); tip(s, 40, SPIRE.x, SPIRE.h + 1, ev, 'gold'); } });
    if (j.qi >= j.q.length && !s.o.length) finishJob(s, ev, { n: j.home });
  },
  harbour(s, dt, ev, c) { const j = s.j, live = s.o.filter((o) => !o.gone && !o.wet); j.wt -= dt; if (!live.length && j.wt <= 0) { if (j.home > 0) return finishJob(s, ev, { n: j.home, h: j.splash }); const m = c.mid; spawn(s, 'bigwhale', m - 9, flat(s, m) + 8, m, 2.1, ev, { kick: 1 }); j.fresh = 1; j.wt = 3; }
    FISH.forEach(([x, y], i) => { if (!j.fish[i]) return; const fy = y + Math.sin(s.t * 1.3 + i) * .8; for (const o of live) if (Math.hypot(o.x - x, o.y - fy) < R(o) + 1.3) { j.fish[i] = 0; j.ate = (j.ate || 0) + 1; bump(s, 'fish', x, fy, ev); ev.push(['fish', 'f' + i, { x, y: fy, n: j.ate }]); tip(s, 8 + 2 * j.ate, x, y, ev, 'fish'); return; } });
  },
  wedding(s, dt, ev, c) { const j = s.j, cake = s.o.find((o) => o.k === 'cake' && !o.gone); j.wt -= dt; const M = MODE[s.mode];
    j.wc -= dt; if (j.wc <= 0) { if (j.gust) { j.gust = 0; j.gd = rnd(s) < .5 ? -1 : 1; j.wc = 5 + rnd(s) * 3; } else { j.gust = (j.gd || 1) * (.7 + rnd(s) * .5) * M.wind; j.wc = 3.4; ev.push(['gust', 'y' + Math.round(s.t * 10), { d: Math.sign(j.gust) }]); } } j.wind += ((j.gust && j.wc < 2.4 ? j.gust : 0) - j.wind) * dt * 2.2;
    const need = j.drops[j.di]; if (need && j.wt <= 0 && !s.o.some((o) => o.k === 'tier') && (need[1] === 1 || c.mid > need[0] - 6)) { const gold = need[1] === 2, x = gold ? need[0] : clamp(c.mid + (rnd(s) - .5) * 7, -6, TABLE.x); newObj(s, 'tier', x, 21, 0, -1, { free: 1, th: 1, gk: .32, gold: gold ? 1 : 0, w: .2, dl: 1.6 }); ev.push(['spawn', 'n' + s.id, { k: 'tier', x, y: 21, gold }]); j.di++; j.wt = 3; }
    if (!cake && j.di >= 3 && !s.o.length && j.wt <= 0 && j.n === 0) { j.di = Math.max(0, j.di - 1); j.drops.splice(j.di, 0, [0, 1]); j.wt = 1; }
    if (!cake) return; cake.age += 0; const acc = clamp((c.mid - (j.lm ?? c.mid)) / dt, -14, 14); j.mv = lerp(j.mv || 0, acc, Math.min(1, dt * 5)); j.lm = c.mid; const n = j.n, x = lerp(c.x0, c.x1, .5), T2 = tension(c);
    cake.d = lerp(cake.d, (.5 + n * .22) * (1.4 - T2 * .7), Math.min(1, dt * 8)); cake.x = x; cake.y = c.my - cake.d; cake.s = 1;
    const wob = Math.abs(cake.a) < .035 ? 0 : cake.a, pull = -(clamp(c.slope, -1, 1)) * 4; cake.w += (wob * (.3 + n * .14) + pull + j.wind * (.24 + n * .07) - clamp(j.mv, -9, 9) * .035 - cake.w * 2.3) * dt; cake.a += cake.w * dt;
    if (cake.y < ground(s, x) + .05 && c.mid < TABLE.x - 4) { ev.push(['thud', 'uc' + Math.round(s.t), { k: 'cake', x, y: 0, m: 4 }]); cake.a += .5 * Math.sign(cake.a || 1); }
    if (j.n === 1) cake.a = clamp(cake.a, -.5, .5); if (Math.abs(cake.a) > .6) { const d = Math.sign(cake.a), top = cake.y + 1 + n * 1.25; j.n--; const gold = j.gs?.pop() || 0; newObj(s, 'tier', x + Math.sin(cake.a) * n * 1.2 + d, top, d * 2.2, 7.4, { free: 1, th: 1, gk: .5, nc: .5, gold, w: -d * 2 }); cake.a *= .15; cake.w = -d * .3; ev.push(['slip', 'j' + s.id, { x, y: top, d }]); if (j.n <= 0) cake.gone = 1; }
    if (j.n > 0 && c.mid > TABLE.x - 3.4 && c.mid < TABLE.x + 3.4) { j.near = 1; if (cake.y < TABLE.h + 1.1) { const g = (j.gs || []).filter(Boolean).length; bump(s, 'goldcake', x, cake.y + 3, ev, g); if (j.n >= 6) bump(s, 'tall', x, cake.y + 3, ev); tip(s, 12 * j.n + 15 * g, x, cake.y + 3, ev, 'cake'); cake.x = TABLE.x; cake.y = TABLE.h; cake.a = 0; cake.put = 1; finishJob(s, ev, { n: j.n }); } }
  },
  hotel(s, dt, ev, c) { const j = s.j, live = s.o.filter((o) => !o.gone); j.wt -= dt; const done = j.all - j.left;
    if (j.warn && (j.warn.t -= dt) <= 0) { const w = j.warn; j.warn = null; newObj(s, w.k, w.x, w.y, (rnd(s) - .5) * 1.2, 3.5, { free: 1, th: 1, w: (rnd(s) - .5) * 4, gk: .74 }); ev.push(['spawn', 'n' + s.id, { k: w.k, x: w.x, y: w.y }]); }
    const busy = live.filter((o) => !(o.sh && o.th && Math.abs(o.vx) > 2)).length; if (!j.warn && j.wt <= 0 && j.left > 0 && busy < (done < 8 || s.mode === 'relaxed' && done < 16 ? 1 : done < 22 || s.mode !== 'nasty' ? 2 : 3)) { const gold = done > 2 && done % 4 === 3 && j.lg !== done; if (gold) j.lg = done; else j.left--; const pool = ['cat', 'porter', 'goosey', 'porter', 'dog'], gd = ['teapot', 'jukebox', 'grand']; const k = gold ? gd[(done >> 2) % 3] : pool[Math.floor(rnd(s) * 5)]; j.warn = { k, x: [-5.4, -1.8, 1.8, 5.4][j.nx ?? 1], y: [12.2, 16, 19.8][Math.floor(rnd(s) * 3)], t: 1.15 }; j.nx = Math.floor(rnd(s) * 4); j.wt = busy ? 2.2 : 1; ev.push(['help', 'p' + s.id + '_' + j.left + gold, { ...j.warn }]); }
    if (j.left <= 0 && !j.warn && !live.length) finishJob(s, ev, { n: j.saved });
  },
  fair(s, dt, ev, c) { const j = s.j, live = s.o.filter((o) => !o.gone && !o.over && !(o.sh && o.th && o.vx > 3)); j.wt -= dt; j.ry += clamp((j.rt ?? 9.5) - j.ry, -dt * 5, dt * 5); const pool = ['ball', 'boot', 'dog', 'sofa', 'tv', 'juke'];
    if (j.wt <= 0 && live.length < (j.home >= 5 ? 2 : 1) && j.home < j.need && (j.need - j.home > 1 || !s.o.some((o) => !o.over))) { const T = live.length ? meet(s, live, j.wt) : 1.9; if (T) { spawn(s, j.q, -18, 1.5, c.mid, T, ev, { whole: 1 }); j.q = pool[Math.floor(rnd(s) * pool.length)]; j.wt = 2; } }
    for (const o of s.o) { if (o.s || o.gone || o.over || o.x < RING.x || o.vx < 0) continue; o.over = 1; o.th = 1; const d = o.y - ringY(s), ok = Math.abs(d) < RING.r; ev.push([ok ? 'ring' : 'wide', 'rg' + o.i, { x: RING.x, y: o.y, k: o.k, d, n: j.home + 1 }]); if (ok) { j.home++; tip(s, 10 + ITEMS[o.k].m * 2, o.x, o.y, ev, 'ring'); if (Math.abs(d) < .8) trick(s, 'swish', o.x, o.y + 1, ev); } const h = [9.5, 12, 8, 14, 10.5, 13]; j.rt = h[++j.up % 6]; }
    if (j.home >= j.need && !s.o.length) finishJob(s, ev, { n: j.home });
  },
  moon(s, dt, ev, c) { const j = s.j, live = s.o.filter((o) => !o.gone); j.wt -= dt; const mass = live.reduce((a, o) => a + ({ quarter: 1, half: 2, moon: 4 }[o.k] || 0), 0);
    const up = live.find((o) => !o.s && !o.h), li = up ? landIn(s, up) : 0;
    if (mass < 4 && j.wt <= 0 && live.length < 3 && (!live.length || li > 3.1 && li < 3.8 || j.wt < -7)) { const x = [-9, 9, -5, 5][j.n++ % 4]; newObj(s, 'quarter', clamp(c.mid + x * .55, -14, 14), 30, 0, -2, { free: 1, gk: .5, w: 1 }); ev.push(['spawn', 'n' + s.id, { k: 'quarter', x, y: 30 }]); j.wt = 4.2; }
    const m = live.find((o) => o.k === 'moon'); if (m && !m.s && m.y > SKY && j.ups >= 2) { m.out = 1; m.gone = 1; tip(s, 100, m.x, m.y, ev, 'moon'); finishJob(s, ev, { k: 'moon' }); return; }
    j.sc -= dt; if (!j.star && j.sc <= 0) { const d = j.sd || 1; j.sd = rnd(s) < .5 ? 1 : -1; j.star = { x: -d * 20, y: 13 + rnd(s) * 6, vx: d * 6.5, vy: 1.2 }; ev.push(['star', 'st' + Math.round(s.t), {}]); } if (j.star) { const q = j.star; q.x += q.vx * dt; q.y += q.vy * dt; q.vy -= .35 * dt; s.men.forEach((a, i) => { if (j.star && a.hb && Math.hypot(a.x - q.x, a.y - q.y) < 2.6) { s.st.solo[i]++; j.ns = (j.ns || 0) + 1; bump(s, 'star', q.x, q.y, ev); ev.push(['gold', 'sg' + j.ns, { x: q.x, y: q.y, who: i }]); tip(s, 20, q.x, q.y, ev, 'star'); j.star = null; j.sc = 9; } }); if (j.star && Math.abs(q.x) > 24) { j.star = null; j.sc = 8; } }
  },
};
export const chimTop = (hp) => 5 + (CHIM.h - 5) * hp / CHIM.hp;
function stack(s, o, c, ev) { const j = s.j; let cake = s.o.find((q) => q.k === 'cake' && !q.gone); const off = o.x - c.mid; o.gone = 1; if (!cake) { cake = newObj(s, 'cake', c.mid, c.my, 0, 0, { s: 1, a: 0, w: 0 }); j.n = 0; j.gs = []; } j.n++; (j.gs ??= []).push(o.gold || 0); cake.a += clamp(off * .035, -.16, .16); cake.d += .7; s.hs = .05; ev.push(['stack', 'i' + o.i, { x: c.mid, y: c.my + j.n, n: j.n, gold: o.gold, off }]); tip(s, o.gold ? 15 : 5, c.mid, c.my + j.n * 1.2, ev, o.gold ? 'gold' : 'stack'); }
const SAFE = {
  fair: (s, o, ev) => { if (o.x < RING.x - 1.5) return false; o.gone = 1; ev.push(['pit', 'hay' + o.i, { x: o.x, y: 1, k: o.k }]); return true; },
  street: (s, o) => { if (o.out) { o.gone = 1; return true; } },
  farm: (s, o, ev) => { if (o.x < SPIRE.x + 1) return false; o.gone = 1; s.j.home++; ev.push(['hay', 'hay' + o.i, { x: o.x, y: 1, k: o.k }]); return true; },
  harbour: (s, o, ev) => { if (o.x < SEA - .6) return false; const h = Math.max(o.top || 0, 0); o.wet = 1; o.gone = 1; s.j.home += o.k === 'bigwhale' ? 2 : 1; s.j.splash = Math.max(s.j.splash || 0, Math.abs(o.vy)); s.slow = .6; s.j.wt = 1.6; ev.push(['splash', 'sp' + o.i, { x: o.x, y: -1, k: o.k, m: ITEMS[o.k].m, v: Math.abs(o.vy) }]); tip(s, (o.k === 'bigwhale' ? 30 : 12) + Math.abs(o.vy) * 1.5, o.x, 3, ev, 'splash'); return true; },
  hotel: (s, o, ev) => { if (Math.abs(o.x) < POOL - .4) return false; o.gone = 1; const it = ITEMS[o.k]; if (!it.gold) { s.j.saved++; s.st.saved++; } else { s.j.gold = (s.j.gold || 0) + 1; bump(s, 'goldthing', o.x, 2, ev); } ev.push(['splash', 'sp' + o.i, { x: o.x, y: .3, k: o.k, m: it.m, v: 12, pool: 1 }]); tip(s, it.gold ? 25 : 5, o.x, 2, ev, it.gold ? 'gold' : 'saved'); return true; },
  wedding: (s, o, ev) => { o.gone = 1; ev.push(['splat', 'b' + o.i, { x: o.x, y: 0, gold: o.gold }]); if (!o.gold) hurt(s, o.x, 1, ev, 'cake'); return true; },
  moon: () => false,
};
function nextJob(s, ev) { if (s.leg >= s.route.length - 1) { s.ph = 'won'; s.pt = 0; ev.push(['won', 'won', {}]); return; } const pool = Object.keys(PERKS).filter((p) => p === 'tea' || !has(s, p)); s.picks = []; while (s.picks.length < 3 && pool.length) s.picks.push(pool.splice(Math.floor(rnd(s) * pool.length), 1)[0]); s.vote = [-1, -1]; s.ok = [0, 0]; s.ph = 'pick'; s.pt = 0; s.j.tm = 0; ev.push(['pick', 'pick' + s.job, {}]); }
export function takePerk(s, p, ev = []) { if (p === 'tea') s.cups += 2; else if (p) s.perks.push(p); ev.push(['perk', 'perk' + s.leg, { p }]); s.job = s.route[++s.leg]; if (s.res && !s.res.lost && MODE[s.mode].clean) s.cups = Math.min(12, s.cups + 1); /* a job with nothing broken earns a cup */ startJob(s); return ev; }
export function skipTo(s, job) { s.job = job; s.les = -1; if (s.route.indexOf(job) < 0) s.route.splice(1, 1, job); s.leg = s.route.indexOf(job); startJob(s); }

// What a player may ask the host for
export function act(s, me, a, ev = []) {
  if (a.a === 'ff') (s.ff ??= [0, 0])[me] = a.on ? 1 : 0; if (a.a === 'ok' && (s.ph === 'intro' || s.ph === 'done' || s.ph === 'pick' && s.vote[me] >= 0)) s.ok[me] = a.on === false ? 0 : 1; /* NEXT; a second press takes it back */ if (a.a === 'vote' && s.ph === 'pick' && a.i >= 0 && a.i < s.picks.length && s.vote[me] !== a.i) { s.vote[me] = a.i; s.ok = [0, 0]; } if (a.a === 'skip') skipLesson(s, ev);
  return ev;
}
// What only one of the two can see: short, worth saying out loud, never needed.
export function secret(s, me) {
  if (s.ph !== 'play' || s.les >= 0) return ''; const j = s.j, id = JOBS[s.job].id, side = (d) => (d < 0 ? 'LEFT' : 'RIGHT'), c = (s.men[0].x + s.men[1].x) / 2, o = s.o.find((q) => q.kick !== undefined && q.kd && !q.gone && !q.over && (q.s || q.kick === 0 || q.kick === 2));
  if (id === 'farm') return me ? (o ? `It will kick ${side(o.kd)}` : '') : j.qi < j.q.length ? `Next: a ${ITEMS[j.q[j.qi]].n}` : '';
  if (id === 'harbour') { if (me) return o ? `It will kick ${side(o.kd)}` : ''; const r = ROOFS.find(([a, , h]) => h <= 0 && a > c + 1); return r && r[0] < SEA ? `Hole in ${Math.round(r[0] - c)} metres` : ''; }
  if (id === 'wedding') { if (me) return j.gust ? '' : `Next wind: ${side(j.gd || 1)}`; const n = j.drops[j.di]; return n && n[1] === 2 ? `Golden cake in ${Math.max(0, Math.round(n[0] - c))} metres` : ''; }
  if (id === 'hotel') { if (!me) return j.left > 0 && !j.warn ? `Next jump: window ${(j.nx ?? 1) + 1}` : ''; const n = (3 - (j.all - j.left) % 4 + 4) % 4; return j.left > n && n < 2 ? 'Gold comes soon' : ''; }
  return '';
}
// The thing that comes down next: where and when it reaches the height of the sheet, and how fast
export function coming(s, c) {
  let best = null; for (const o of s.o) { if (o.s || o.h || o.gone || o.over || o.out || o.k === 'cake' || o.nc > 0 && o.vy > 0 && o.age < .1) continue; const g = G(s) * (o.gk || 1), h = o.y - R(o) - c.my; if (h < -1 && o.vy <= 0) continue; const v = Math.sqrt(Math.max(0, o.vy * o.vy + 2 * g * Math.max(0, h))), t = (o.vy + v) / g, x = o.x + o.vx * t + (o.ax || 0) * t * t / 2; if (JOBS[s.job].id === 'fair' && x > RING.x || JOBS[s.job].id === 'farm' && o.th && o.sh && x > SPIRE.x - 2 || JOBS[s.job].id === 'hotel' && o.sh && Math.abs(x) > POOL || o.sh && o.th && x > CHIM.x - 1 && JOBS[s.job].id === 'street') continue; if (!best || t < best.t) best = { o, t, x, v, off: x < c.x0 - .6 ? -1 : x > c.x1 + .6 ? 1 : 0 }; }
  return best;
}
// Where the load in the sheet will go if both flick well, or, while one is coming down onto the sheet, where it would go with the sheet held as it is now
export function arcOf(s, c, q = null) {
  const g = G(s); let V, m, sn, x0, rr; const inn = inSheet(s); if (s.cr && inn.length) { V = s.cr.V; m = s.cr.m; sn = q === null ? s.cr.sn : [s.cr.sn[0] ?? q, s.cr.sn[1] ?? q]; x0 = inn.length === 1 ? inn[0].x : c.mid; rr = Math.max(...inn.map(R)); }
  else { const n = coming(s, c); if (!n || n.off || n.t > 1.5 || Math.abs(tiltOf(c.slope)) < .02) return null; V = Math.min(34, n.v); m = ITEMS[n.o.k].m; sn = [q ?? 0, q ?? 0]; x0 = clamp(n.x, c.x0, c.x1); rr = R(n.o); }
  const r = throwOf(s, V, m, sn, false, c.slope), y0 = lerp(c.my, c.at(x0), .5), pts = []; if (r.th) Object.assign(r, aimHelp(s, x0, y0 + rr, rr, r.v, r.vx)); const home = r.th ? 0 : clamp((homeOf(s, c, x0) - x0) / (2 * r.v / g), -4, 4);
  for (let t = 0; t < 7; t += .09) { const x = x0 + (r.vx + home) * t, y = y0 + rr + r.v * t - g * t * t / 2; pts.push([x, y]); if (y < ground(s, x) + rr || t > .3 && y < c.my + rr && Math.abs(x - c.mid) < c.dx / 2 && !r.th) break; } return { pts, th: r.th, v: r.v, vx: r.vx, x0, y0: y0 + rr, r: rr };
}
