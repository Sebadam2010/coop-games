// Up She Goes, the rules on top of the real sheet (sheet.js). No picture, no cloth and no throw in here.
// Only the host runs this. After every update of the sheet he calls step(s, dt, sheet, sure, ev, cmd):
//   sheet = duo.known (both hands are certain), sure = duo.sure (what happened in it), ev = list to fill for the pictures, cmd = { add(thing), remove(id) } = the Duo.
// Nothing here ever changes the speed of a thing. New things come in, finished ones go out, and what happened is counted.
// Units: metres, seconds; x to the right, y up, the grass is at 0. The whole state `s` is plain JSON; s.o has one note per thing, the thing itself lives in the sheet.
import { EXTRA, miss } from './levels.js'; import { makeNight, nightLevel, SKINS, STOPS } from './night.js';
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, pound = (n) => '\u00a3' + Math.round(n);
export const MODE = { relaxed: { less: 1, hp: 3 }, normal: { less: 0, hp: 0 }, nasty: { less: 0, hp: -1 } }; // less: how many throws fewer a task asks for; hp: hearts more or less
// r radius, m weight, as in items.js
export const ITEMS = {
  ball: { r: 1.1, m: 1, n: 'BALL', b: .55 }, toaster: { r: .8, m: 1, n: 'TOASTER' }, boot: { r: .85, m: 1, n: 'BOOT' }, teapot: { r: .9, m: 1, n: 'TEAPOT' }, tv: { r: 1, m: 2, n: 'TV' }, dog: { r: 1.1, m: 1.5, n: 'DOG', live: 1 }, bath: { r: 1.1, m: 2, n: 'BATHTUB' }, sofa: { r: 1.35, m: 3.5, n: 'SOFA' }, fridge: { r: 1.35, m: 3.5, n: 'FRIDGE' }, juke: { r: 1.6, m: 5, n: 'JUKEBOX' }, piano: { r: 1.6, m: 5, n: 'PIANO' }, vase: { r: .95, m: 1, n: 'VASE', b: .1 }, urn: { r: 1.2, m: 2, n: 'BIG VASE', b: .1 }, shot: { r: .8, m: 1.5, n: 'CANNONBALL', b: .3 }, bomb: { r: 1, m: 3, n: 'BIG BOMB', b: .2 },
};
// Named things worth doing. Paid for what really happened, a little less each time.
export const TRICKS = { h10: ['10 METRES', 5], h15: ['15 METRES', 10], h20: ['20 METRES', 20], long: ['LONG THROW', 10], swap: ['SWAPPED SIDES', 15], loop: ['ALL THE WAY ROUND', 15], five: ['HIGH FIVE', 15], low: ['LAST SECOND', 8], rim: ['OFF THE RIM', 10], first: ['FIRST TRY', 10] };
export const has = (s, p) => s.perks.includes(p);
export function rnd(s) { s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0; let t = s.rng; t ^= t >>> 15; t = Math.imul(t, 0x2c1b3c6d); t ^= t >>> 12; return ((t ^ (t >>> 15)) >>> 0) / 4294967296; }

// ---------- the jobs ----------
// x0..x1: where the men can go. solids: what things bounce off, in the form sheet.js wants.
const box = (name, a, b, c, d, o) => ({ k: 'poly', p: [[a, c], [b, c], [b, d], [a, d]], name, ...o }), grass = { k: 'ground', y: 0, name: 'grass' };
export const LINE = 7, CART = { x0: 10, x1: 19, h: 2, back: 7 }; // the height line and the cart of the first job
export const TASKS = [ // the first job goes from one feeling to the next: bounce, high, far, everything
  { id: 'bounce', n: 3, line: 'Bounce it on the sheet.' }, { id: 'high', n: 2, line: 'Bounce it over the line.' }, { id: 'cart', n: 2, line: 'Throw it into the cart.' }, { id: 'load', n: 3, line: 'Load the cart. Everything goes in.' },
];
export const JOBS = {
  yard: { id: 'yard', name: 'Warm Up', place: 'Mill Street', line: 'Learn to bounce, throw and aim.', g: 13, x0: -13, x1: 7, w0: -19, w1: 24, mid: -3,
    solids: () => [grass, box('front', CART.x0, CART.x0 + .35, .5, CART.h, { cloth: 0 }), box('floor', CART.x0, CART.x1, .5, .8, { cloth: 0 }), box('back', CART.x1 - .35, CART.x1, .5, CART.back, { cloth: 0, bounce: .4 })],
    start: (s) => { s.j = { ...s.j, task: 0, n: 0, wait: 1.2, bag: [], miss: 0 }; },
    step: yard },
  ...EXTRA(),
};
export const LIST = ['yard', 'house', 'wall', 'china', 'ship', 'two'];
// where the men can go and what the level has, all in one
export const lay = (s) => { const J = JOBS[s.job]; const L = J.levels ? { ...J, ...J.levels[s.lv || 0] } : J, q = s.nite?.list[s.nite.stop]; return q && q.job === s.job ? nightLevel(L, q, s.nite) : L; };
export const solidsOf = (s) => (JOBS[s.job].levels ? JOBS[s.job].solids(lay(s), s) : JOBS[s.job].solids(s));
const POOL = [['ball'], ['ball', 'toaster', 'tv'], ['ball', 'boot', 'tv'], ['toaster', 'sofa', 'dog', 'bath', 'tv', 'juke', 'teapot', 'boot', 'fridge']];
export const need = (s) => Math.max(1, TASKS[s.j.task].n - MODE[s.mode].less);
function yard(s, dt, ev, sh, cmd) {
  const j = s.j, T = TASKS[j.task], cart = T.id === 'cart' || T.id === 'load', live = s.o.filter((o) => !o.in && !o.gone); j.wait -= dt;
  const score = (x, y, k) => { if (s.ph !== 'play') return; j.n++; ev.push(['score', 'sc' + j.task + '_' + j.n, { task: T.id, n: j.n, need: need(s), x, y, k }]); if (j.n < need(s)) return; pay(s, 20, x, y, ev, 'task'); if (j.task === TASKS.length - 1) return finishLevel(s, ev, true); j.task++; j.n = 0; j.miss = 0; ev.push(['task', 'ta' + j.task, { task: TASKS[j.task].id }]); };
  for (const [what, o, d] of s.now) { if (TASKS[j.task] !== T) break; if (what === 'land' && T.id === 'bounce' && d.air > .35 && !d.first) score(d.x, d.y, o.k); if (what === 'top' && T.id === 'high' && d.h > LINE) score(d.x, d.y, o.k); }
  if (cart) for (const o of live) { const q = sh.get(o.i); if (!q || q.x < CART.x0 + .35 || q.x > CART.x1 - .35 || TASKS[j.task] !== T) { o.over = 0; continue; } o.over = q.on && q.y < CART.h + 4 ? (o.over || 0) + dt : 0; /* hanging in the cloth over the cart: it is there */ if (o.over < .8 && (q.on || q.y - q.r > CART.h - .4)) continue; o.in = 1; o.it = s.t; ev.push(['cart', 'ca' + o.i, { i: o.i, x: q.x, y: q.y, k: o.k, m: q.m }]); if (o.rim) trick(s, 'rim', q, ev); else if (!j.miss && T.id === 'load') trick(s, 'first', q, ev); j.miss = 0; pay(s, 8, q.x, q.y, ev, 'cart'); score(q.x, q.y, o.k); }
  // on the grass: nothing is lost, it may still be scooped up; after a moment it goes and a new one comes. What is in the cart is put away for the next.
  for (const o of live) { const q = sh.get(o.i); if (!q || o.in) continue; o.still = !q.on && Math.hypot(q.vx, q.vy) < .6 ? (o.still || 0) + dt : 0; /* caught on an edge: nobody has to wait for it */ if (o.down && s.t - o.down > 1.8 || o.still > 1.5 || (o.pin = q.on && sh.hands.some((h) => Math.hypot(h.tx - h.x, h.ty - h.y) > 1.6) ? (o.pin || 0) + dt : 0) > 2 /* caught, and it holds the hands */ || q.y < -5) { ev.push(['poof', 'po' + o.i, { i: o.i, x: q.x, y: q.y, k: o.k }]); drop(s, o, cmd); } } for (const o of s.o) if (o.in && s.t - o.it > 1.6) drop(s, o, cmd);
  const busy = s.o.some((o) => !o.in && !o.gone); if (busy) j.wait = .9; else if (s.ph === 'play' && j.wait <= 0) { const P = POOL[j.task]; if (!j.bag.length || !P.includes(j.bag[0])) { j.bag = [...P]; for (let i = j.bag.length - 1; i > 0; i--) { const k = Math.floor(rnd(s) * (i + 1)); [j.bag[i], j.bag[k]] = [j.bag[k], j.bag[i]]; } } lob(s, j.bag.shift(), ev, sh, cmd); }
}
export const drop = (s, o, cmd) => { o.gone = 1; cmd.remove(o.i); };
// a new thing comes in a high, slow curve from the van to the middle of the sheet
export function lob(s, k, ev, sh, cmd, T = 2.1) { const J = lay(s), c = mid(sh), x = J.w0 + 2.5, y = 2.6, i = add(s, cmd, k, x, y, (c.x - x) / T, (c.y - y) / T + J.g * T / 2); ev.push(['spawn', 'sp' + i, { i, k, x, y }]); }
export function add(s, cmd, k, x, y, vx = 0, vy = 0) { const it = ITEMS[k], i = ++s.id; s.o.push({ i, k, fresh: 1, lt: s.t, at: s.t }); cmd.add({ id: i, r: it.r, mass: it.m, shape: 'ball', bounce: it.b ?? .3, roll: k === 'ball' ? 1 : .2, x, y, vx, vy, w: (rnd(s) - .5) * 2, tag: k }); return i; }
export const mid = (sh) => ({ x: (sh.hands[0].x + sh.hands[1].x) / 2, y: (sh.hands[0].y + sh.hands[1].y) / 2 });

// ---------- the run ----------
// phases: intro (how to play) -> board (pick a job and a level together) -> play -> done (the result) -> play or board
export function newRun({ mode = 'normal', seed = 1 } = {}) { return { v: 4, rid: (seed >>> 0).toString(36), mode, job: 'yard', lv: 0, try: 0, ph: 'intro', pt: 0, t: 0, ok: [0, 0], tips: 0, perks: [], done: [], medals: {}, nights: {}, nite: null, day: '', skin: 0, pick: ['house', 0], o: [], id: 0, rng: seed >>> 0 || 1, j: { tips: 0, tr: {}, best: 0, task: 0, n: 0 }, now: [], res: null, st: { best: 0, high: '', far: 0, catches: 0, run: 0, bestRun: 0, drops: 0, tricks: 0, time: 0 } }; }
export function startLevel(s, job, lv, sh, cmd, ev = []) {
  for (const o of sh ? [...sh.things] : []) cmd.remove(o.id); Object.assign(s, { job, lv, ph: 'play', pt: 0, t: 0, try: (s.try || 0) + 1, ok: [0, 0], sk: [0, 0], o: [], now: [], res: null, lp: null, mt: 0, up: null, uf: null, pick: s.nite ? ['night', 0] : [job, lv] }); s.st.run = 0;
  const J = lay(s), hp = s.nite ? s.nite.hp : J.hp ? Math.max(1, J.hp + MODE[s.mode].hp) : 0; s.j = { tips: 0, tr: {}, best: 0, hp, hp0: s.nite ? s.nite.hp0 : hp, miss: 0, star: 0 }; J.start(s, J); cmd?.stage?.(solidsOf(s), J); ev.push(['go', 'go' + s.try, { job, lv }]); return s;
}
// the night: one stop after the other with the same hearts
export function startNight(s, stop, sh, cmd, ev) { if (!stop) { s.nite = makeNight(s.day || '2026-12-31'); s.nite.hp0 = s.nite.hp = Math.max(1, s.nite.hp + MODE[s.mode].hp); } s.nite.stop = stop; const q = s.nite.list[stop]; return startLevel(s, q.job, q.lv, sh, cmd, ev); }
export const mergeNights = (a, b) => { if (b && typeof b === 'object') for (const d of Object.keys(b).slice(-400)) if (/^\d{4}-\d\d-\d\d$/.test(d)) a[d] = Math.max(a[d] || 0, Math.min(STOPS, b[d] | 0)); return a; };
export const crowns = (n) => Object.values(n || {}).filter((v) => v >= STOPS).length, points = (s) => total(s.medals) + 2 * crowns(s.nights), openSkins = (s) => SKINS.filter((q) => q[1] <= points(s)).length;
const OLD = ['street', 'farm', 'harbour', 'wedding', 'hotel', 'moon', 'fair'];
export function upgrade(q, seed = 1) {
  if (!q || typeof q !== 'object') return null; const own = q.v === 4 && JOBS[q.job] && q.medals && Array.isArray(q.o) && q.st && q.j;
  if (own) { const s = { ...q, ok: [0, 0], now: [], o: [], lp: null, id: (q.id || 0) + 50, nights: mergeNights({}, q.nights), nite: q.nite?.list?.[q.nite.stop] ? q.nite : null, skin: q.skin | 0 }; if (s.job === 'china' && s.ph === 'play') { const L = lay(s); if (q.o.length || s.j.set?.length) { s.j.set = [...q.o.filter((o) => !o.in && !o.gone).map((o) => [o.k, o.w]), ...(s.j.set || []), ...(s.j.again || [])]; s.j.again = null; } void L; } if (s.job === 'house' && s.ph === 'play') { const o = q.o.find((o) => !o.in && !o.gone); if (o) s.j.back = o.k; } if (s.ph === 'play') JOBS[s.job].back?.(s, q.o.filter((o) => !o.in && !o.gone)); return s; } /* what was in the air comes again */
  const s = newRun({ mode: MODE[q.mode] ? q.mode : 'normal', seed }); s.tips = Number.isFinite(q.tips) ? q.tips : 0; if (q.rid) s.rid = String(q.rid); return s;
}
// medals: 'house1' -> { m: 1 bronze, 2 silver, 3 gold; s: 1 the star }. The best of all tries counts.
export const LEVELS = LIST.flatMap((j) => (JOBS[j].levels || [0]).map((_, l) => [j, l]));
export const total = (md) => Object.values(md).reduce((a, q) => a + (q.m === 3 ? 1 : 0) + (q.s ? 1 : 0), 0), MAX = LEVELS.filter(([j]) => JOBS[j].levels).length * 2;
export function merge(md, more) { if (more && typeof more === 'object') for (const [j, l] of LEVELS) { const k = j + l, q = more[k]; if (!q) continue; const o = md[k] || { m: 0, s: 0 }; md[k] = { m: Math.max(o.m, Math.min(3, q.m | 0)), s: o.s || q.s ? 1 : 0 }; } return md; }
export function nextOf(s) { const i = LEVELS.findIndex(([j, l]) => j === s.job && l === s.lv); return LEVELS[(i + 1) % LEVELS.length]; }
export function finishLevel(s, ev, won) { if (s.ph !== 'play') return; if (s.nite) return finishStop(s, ev, won); const L = lay(s), was = openSkins(s), k = s.job + s.lv, m = !won ? 0 : !L.hp ? 3 : s.j.miss === 0 ? 3 : s.j.miss === 1 ? 2 : 1, old = s.medals[k] || { m: 0, s: 0 }; s.ph = 'done'; s.pt = 0; s.ok = [0, 0]; s.res = { won: won ? 1 : 0, m, star: won && s.j.star ? 1 : 0, miss: s.j.miss, up: m > old.m || won && s.j.star && !old.s ? 1 : 0 }; if (won) merge(s.medals, { [k]: { m, s: s.j.star } }); s.res.skin = openSkins(s) > was ? openSkins(s) - 1 : 0; ev.push(['done', 'dn' + s.try, { ...s.res }]); }
function finishStop(s, ev, won) { const n = s.nite, done = n.stop + (won ? 1 : 0), old = s.nights[n.day] || 0, was = openSkins(s); n.hp = s.j.hp; const back = won && done === STOPS / 2 && n.hp < n.hp0 ? 1 : 0; n.hp += back; n.over = !won || done >= STOPS ? 1 : 0; if (done > old) s.nights[n.day] = done; s.ph = 'done'; s.pt = 0; s.ok = [0, 0]; s.res = { won: won ? 1 : 0, m: 0, star: 0, miss: s.j.miss, night: done, back, all: done >= STOPS ? 1 : 0, up: done > old ? 1 : 0, skin: openSkins(s) > was ? openSkins(s) - 1 : 0 }; ev.push(['done', 'dn' + s.try, { ...s.res }]); }
export const skipTask = (s, ev) => { const j = s.j; if (s.job !== 'yard' || s.ph !== 'play' || j.task >= TASKS.length - 1) return; j.task++; j.n = 0; ev.push(['task', 'ta' + j.task, { task: TASKS[j.task].id }]); };
// a: ok (both: go on), pick (one: choose on the board), board (one, from a result), leave (both, while playing), skip (both, a task of the warm up)
export function act(s, me, a, ev = []) {
  if (a.a === 'ok' && s.ph !== 'play') s.ok[me] = a.on === false ? 0 : 1;
  if (a.a === 'pick' && s.ph === 'board' && (a.job === 'night' || LEVELS.some(([j, l]) => j === a.job && l === a.lv)) && (s.pick[0] !== a.job || s.pick[1] !== a.lv)) { s.pick = [a.job, a.lv]; s.ok = [0, 0]; }
  if (a.a === 'skin' && Number.isInteger(a.i) && a.i >= 0 && a.i < openSkins(s)) s.skin = a.i;
  if (a.a === 'board' && s.ph === 'done') { s.ph = 'board'; s.pt = 0; s.ok = [0, 0]; }
  if (a.a === 'skip' && s.ph === 'play') { (s.sk ??= [0, 0])[me] = a.on === false ? 0 : 1; if (s.sk[0] && s.sk[1]) { s.sk = [0, 0]; if (s.job === 'yard' && s.j.task < TASKS.length - 1) skipTask(s, ev); else { s.ph = 'board'; s.pt = 0; s.ok = [0, 0]; ev.push(['left', 'lf' + s.try, {}]); } } }
  return ev;
}
export function pay(s, n, x, y, ev, why) { n = Math.round(n); s.tips += n; s.j.tips += n; ev.push(['tip', 't' + s.tips, { n, x, y, why }]); }
export function trick(s, id, o, ev) { const c = s.j.tr[id] = (s.j.tr[id] || 0) + 1; s.st.tricks++; if (c > 4) return; const n = Math.max(1, Math.round(TRICKS[id][1] / (1 + (c - 1) * .5))); ev.push(['trick', 'tk' + id + c + '_' + s.try, { id, x: o.x, y: o.y, n }]); pay(s, n, o.x, o.y, ev, 'trick'); }

// After every update of the sheet. dt: the time that went by in it.
export function step(s, dt, sh, sure, ev, cmd) {
  s.pt += dt; if (s.ph !== 'play') { const both = s.ok[0] && s.ok[1] && s.pt > (s.ph === 'done' ? .8 : .4); if (sh.things.length && (s.ph !== 'done' || s.pt > 1.4)) for (const o of [...sh.things]) cmd.remove(o.id); if (!both) return ev; if (s.ph === 'intro') { s.ph = 'board'; s.pt = 0; s.ok = [0, 0]; } else if (s.ph === 'board') { s.nite = null; if (s.pick[0] === 'night') startNight(s, 0, sh, cmd, ev); else startLevel(s, ...s.pick, sh, cmd, ev); } else if (s.nite) { if (s.res?.all) { s.ph = 'board'; s.pt = 0; s.ok = [0, 0]; } else startNight(s, s.nite.over ? 0 : s.nite.stop + 1, sh, cmd, ev); } else startLevel(s, ...(s.res?.won ? nextOf(s) : [s.job, s.lv]), sh, cmd, ev); return ev; }
  s.t += dt; s.st.time += dt; s.now = []; s.up ??= [-9, -9]; sh.hands.forEach((h, i) => { if (h.vy > 4) { if (s.t - s.up[i] > .3) s.uf = Object.assign(s.uf || [-9, -9], { [i]: s.t }); s.up[i] = s.t; } }); const side = sh.hands[0].x <= sh.hands[1].x ? 0 : 1;
  for (const e of sure) { const o = s.o.find((q) => q.i === e.id); if (!o || o.gone) continue;
    if (e.e === 'leave') { o.lt = s.t; o.lx = e.x; o.side = side; o.told = 0; o.off = 1; o.v = [e.vx, e.vy]; const f = s.uf || [-9, -9], a = s.t - f[0] < .7, b = s.t - f[1] < .7; o.late = a && b ? (Math.abs(f[0] - f[1]) > .13 ? (f[0] > f[1] ? 0 : 1) : -1) : a ? 1 : b ? 0 : -2; }
    if (e.e === 'touch') { const air = s.t - o.lt, d = { x: e.x, y: e.y, v: e.v, air, first: o.fresh }; if (air > .22 && (o.off || o.fresh)) { s.now.push(['land', o, d]); s.st.catches++; if (++s.st.run > s.st.bestRun) s.st.bestRun = s.st.run; ev.push(['catch', 'c' + o.i + '_' + s.st.catches, { i: o.i, k: o.k, x: e.x, y: e.y, v: e.v, n: s.st.run }]); if (!o.fresh && !o.down) { if (o.side !== side) trick(s, 'swap', e, ev); if (Math.abs(e.x - o.lx) > 9) trick(s, 'long', e, ev); if (e.y - ITEMS[o.k].r < .5 && e.v > 7) trick(s, 'low', e, ev); } } o.fresh = 0; o.off = 0; o.down = 0; o.rim = 0; }
    if (e.e === 'ground') { if (e.on === 'front' || e.on === 'back') o.rim = 1; else if (e.on === 'grass' && !e.sheet && !o.in && !o.down) { o.down = s.t; o.off = 0; s.st.run = 0; s.st.drops++; const d = { i: o.i, x: e.x, y: e.y, k: o.k, why: whyOf(s, o, e), late: o.late }; if (s.job === 'yard') s.j.miss++; if (!JOBS[s.job].own) ev.push(['drop', 'dr' + o.i + '_' + s.st.drops, d]); if (JOBS[s.job].levels && !JOBS[s.job].own) { JOBS[s.job].dropped?.(s, o); if (!o.fresh) miss(s, ev, d); } } } }
  for (const o of s.o) { const q = sh.get(o.i); if (!q || o.gone || o.in || !o.off || o.told || q.vy > 0) continue; o.told = 1; const h = q.y - q.r; o.top = h; const d = { i: o.i, h, x: q.x, y: q.y, k: o.k }; s.now.push(['top', o, d]); if (h < 4.5) continue; const T = h >= 20 ? 'h20' : h >= 15 ? 'h15' : h >= 10 ? 'h10' : ''; if (T) trick(s, T, q, ev); d.best = h > s.st.best + .3; if (d.best) { s.st.best = h; s.st.high = o.k; } s.j.best = Math.max(s.j.best, h); ev.push(['top', 'tp' + o.i + '_' + s.st.catches, d]); }
  // after a refresh: a thing nobody has a note of goes, a note without its thing goes too
  for (const q of [...sh.things]) if (!s.o.some((o) => o.i === q.id)) cmd.remove(q.id); for (const o of s.o) if (s.t - o.at > 2 && !sh.get(o.i)) o.gone = 1;
  air(s, dt, sh, ev); JOBS[s.job].step(s, dt, ev, sh, cmd, lay(s), sure); s.o = s.o.filter((o) => !o.gone); return ev;
}
// why a thing came down on the grass: one plain reason, from what the hands really did
function whyOf(s, o, e) { const T = s.job === 'yard' ? TASKS[s.j.task].id : ''; if (o.fresh) return 'missed'; if (s.job === 'house' || s.job === 'wall') { const L = lay(s), end = s.job === 'house' ? L.f[0].x0 : L.w.find((w) => w.x > o.lx)?.x ?? L.c.x0; if (s.job === 'wall' && e.x > end) return e.x > L.c.x1 ? 'far' : 'chase'; if (o.late >= 0) return 'late'; if (o.v && o.v[0] < .5) return 'back'; return e.x > end ? 'far' : 'short'; } if (T !== 'cart' && T !== 'load') return o.late >= 0 ? 'late' : 'missed'; if (e.x > CART.x1 - .5) return o.v && o.v[1] > 18 ? 'strong' : 'far'; if (o.v && o.v[0] < .5) return 'back'; if (o.late === -2) return 'slow'; if (o.late >= 0) return 'late'; return o.v && o.v[1] < 8 ? 'slow' : 'flat'; }
// what the two men do while a thing is up: all the way round it, or a high five
function air(s, dt, sh, ev) { const [a, b] = sh.hands, n = s.o.find((o) => o.off && !o.in && !o.gone), o = n && sh.get(n.i); s.mt = Math.max(0, (s.mt || 0) - dt); if (!o) { s.lp = null; return; } if (!s.mt && a.y > 8 && b.y > 8 && Math.hypot(a.x - b.x, a.y - b.y) < 2.2) { s.mt = 5; trick(s, 'five', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 1 }, ev); }
  s.lp ??= [[0, 0, 0], [0, 0, 0]]; [a, b].forEach((m, i) => { const l = s.lp[i]; if (Math.hypot(o.x - m.x, o.y - m.y) > o.r + 5) { l[0] = 0; return; } const t = Math.atan2(m.y - o.y, m.x - o.x); if (l[0] !== o.id) { s.lp[i] = [o.id, 0, t]; return; } let d = t - l[2]; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; l[1] += d; l[2] = t; if (Math.abs(l[1]) > 5.9) { s.lp[i] = [0, 0, 0]; trick(s, 'loop', o, ev); } }); }

// Where a flying thing o of the sheet will be when it is back at height h: { t, x }, or null if it never gets there
export function comes(s, o, h) { const g = JOBS[s.job].g, d = o.vy * o.vy + 2 * g * (o.y - h); if (d < 0) return null; const t = (o.vy + Math.sqrt(d)) / g; return t < 0 ? null : { t, x: o.x + o.vx * t }; }
