// Up She Goes: the jobs with three levels each. Rules only (host). Import rules2.js first: the two files use each other.
// A job: { id, name, place, line, levels: [{ ...where the men can go, what stands there, feat }], solids(L), start(s, L), step(s, dt, ev, sh, cmd, L) }
// L.y1 is the rope: no hand goes higher. L.hp: hearts. A miss costs one heart. No miss = gold, one = silver, done = bronze. L.feat: the star.
import { ITEMS, add, drop, lob, trick, finishLevel } from './rules2.js'; import { SHIP, TWO } from './jobs2.js';
export const box = (name, a, b, c, d, o) => ({ k: 'poly', p: [[a, c], [b, c], [b, d], [a, d]], name, ...o }), grass = { k: 'ground', y: 0, name: 'grass' };
export const NOCLOTH = { cloth: 0 };
export function miss(s, ev, d) { const j = s.j; if (s.ph !== 'play') return; j.miss++; j.hp--; ev.push(['miss', 'ms' + s.try + '_' + j.miss, { hp: j.hp, ...d }]); if (j.hp <= 0) finishLevel(s, ev, false); }
export function star(s, ev, x, y) { if (s.j.star) return; s.j.star = 1; ev.push(['star', 'st' + s.try, { x, y }]); }
export const live = (s) => s.o.filter((o) => !o.in && !o.gone), say = (s, ev, o, q, k, d) => ev.push([k, k + o.i, { i: o.i, x: q.x, y: q.y, k: o.k, ...d }]);
const calm = (q) => Math.hypot(q.vx, q.vy) < 2.5;
// things that cannot be used any more go; what is in goes after a moment
export function tidy(s, dt, ev, sh, cmd) {
  for (const o of live(s)) { const q = sh.get(o.i); if (!q) continue; o.still = !q.on && Math.hypot(q.vx, q.vy) < .6 ? (o.still || 0) + dt : 0; if (o.down && s.t - o.down > 1.1 || o.still > 2 || (o.pin = q.on && sh.hands.some((h) => Math.hypot(h.tx - h.x, h.ty - h.y) > 1.6) ? (o.pin || 0) + dt : 0) > 2 /* caught on an edge and it holds the hands */ || q.y < -5) { say(s, ev, o, q, 'poof'); drop(s, o, cmd); } }
  for (const o of s.o) if (o.in && !o.gone && s.t - o.it > 1.1) drop(s, o, cmd);
}

// ---------- Moving In: a house like stairs. Every floor wants its number of things; which thing goes where is up to them ----------
const HOUSE = {
  id: 'house', name: 'Moving In', place: 'Hill House', line: 'Fill every floor. You choose what goes where.', g: 13,
  levels: [
    { x0: -14, x1: 5.5, y1: 10, w0: -19, mid: -4, W: 43, cx: 3, hp: 3, bag: ['tv', 'toaster', 'bath', 'boot'], f: [{ x0: 8.5, x1: 15, y: 2.4, n: 2 }, { x0: 15, x1: 22, y: 6.4, n: 2 }], feat: 'bank', say: 'Hit the wall, then land on a floor.' },
    { x0: -14, x1: 5.5, y1: 10, w0: -19, mid: -4, W: 43, cx: 3, hp: 4, bag: ['sofa', 'toaster', 'tv', 'bath', 'boot'], f: [{ x0: 7.5, x1: 12.7, y: 1.8, n: 2 }, { x0: 12.7, x1: 18, y: 5, n: 1 }, { x0: 18, x1: 23.2, y: 8.2, n: 2 }], feat: 'sky', say: 'Throw over 21 metres high, and land it.' },
    { x0: -14, x1: 5, y1: 10, w0: -19, mid: -4, W: 43, cx: 3, hp: 4, bag: ['tv', 'juke', 'boot', 'sofa', 'toaster', 'fridge'], f: [{ x0: 7.5, x1: 12, y: 1.8, n: 2 }, { x0: 12, x1: 18, y: 4.8, n: 2 }, { x0: 15.6, x1: 22.4, y: 10.4, n: 2, over: 18 }], feat: 'juke', say: 'Get the JUKEBOX on the top floor.' },
  ],
  solids(L) { const l = [grass], F = L.f; F.forEach((f, i) => { if (f.over) l.push(box('f' + i, f.over, f.x1, 0, f.y, NOCLOTH), box('f' + i, f.x0, f.over, f.y - .5, f.y, NOCLOTH)); else l.push(box('f' + i, f.x0, f.x1, 0, f.y, NOCLOTH)); l.push(box('lip' + i, f.x0, f.x0 + .3, f.y, f.y + .7, NOCLOTH)); }); const e = F.at(-1); l.push(box('back', e.x1, e.x1 + .6, 0, e.y + 6, { ...NOCLOTH, bounce: .7 })); return l; },
  start(s, L) { Object.assign(s.j, { have: L.f.map(() => 0), wait: 1, k: 0 }); },
  step(s, dt, ev, sh, cmd, L, sure) {
    const j = s.j; for (const e of sure) if (e.e === 'ground' && /^(f|back)/.test(e.on)) { const o = s.o.find((q) => q.i === e.id); if (o) (o.hit ??= []).includes(e.on) || o.hit.push(e.on); }
    for (const o of live(s)) { const q = sh.get(o.i); if (!q) continue; const f = q.on ? -1 : L.f.findIndex((f) => q.x > f.x0 && q.x < f.x1 && q.y - q.r > f.y - .4 && q.y - q.r < f.y + .6); o.dw = f >= 0 && calm(q) ? (o.dw || 0) + dt : 0; if (o.dw < .3) continue;
      o.in = 1; o.it = s.t; if (j.have[f] >= L.f[f].n) { j.back = o.k; miss(s, ev, { why: 'full', x: q.x, y: q.y, k: o.k }); continue; }
      j.have[f]++; j.last = f; say(s, ev, o, q, 'in', { f, left: L.f[f].n - j.have[f] }); if (L.feat === 'bank' && (o.hit || []).includes('back') || L.feat === 'sky' && o.top > 21 || L.feat === 'juke' && o.k === 'juke' && f === 2) star(s, ev, q.x, q.y); }
    tidy(s, dt, ev, sh, cmd); if (s.ph !== 'play') return; if (j.have.every((n, i) => n >= L.f[i].n)) return finishLevel(s, ev, true);
    const busy = live(s).length; if (busy) j.wait = .7; else if ((j.wait -= dt) <= 0) { j.now = j.back || L.bag[j.k++ % L.bag.length]; j.back = null; lob(s, j.now, ev, sh, cmd); } // what fell comes again, so nobody gets rid of the heavy ones
  },
  dropped(s, o) { s.j.back = o.k; },
};

// ---------- Over the Wall: men and sheet go through the bars, things do not ----------
const WALL = {
  id: 'wall', name: 'Over the Wall', place: 'Nettle Farm', line: 'You can go through the bars. Things cannot.', g: 13,
  levels: [
    { x0: -16, x1: 10.5, y1: 8.5, w0: -21, mid: -9, W: 46, cx: 3, hp: 3, bag: ['toaster', 'tv', 'sofa'], w: [{ x: 0, h: 10 }], c: { x0: 13.5, x1: 23 }, feat: 'cart', say: 'Over the wall and straight into the cart.' },
    { x0: -17, x1: 11.5, y1: 8.5, w0: -22, mid: -11.5, W: 47, cx: 2.5, hp: 4, bag: ['toaster', 'bath', 'sofa'], w: [{ x: -6, h: 10 }, { x: 4, h: 11.2 }], c: { x0: 14.5, x1: 23 }, feat: 'sky', say: 'Throw over 26 metres high, and catch it.' },
    { x0: -19, x1: 13, y1: 8.5, w0: -24, mid: -14, W: 50, cx: 2, hp: 5, bag: ['toaster', 'tv', 'bath'], w: [{ x: -9.5, h: 10.5 }, { x: -1, h: 13.2 }, { x: 6.5, h: 12 }], c: { x0: 16, x1: 23.5 }, feat: 'two', say: 'Over TWO walls with one throw.' },
  ],
  solids(L) { const c = L.c; return [grass, ...L.w.map((w, i) => box('wall' + i, w.x - .25, w.x + .25, 0, w.h, NOCLOTH)), box('front', c.x0, c.x0 + .35, .5, 2, NOCLOTH), box('floor', c.x0, c.x1, .5, .8, NOCLOTH), box('back', c.x1 - .35, c.x1, .5, 7, { ...NOCLOTH, bounce: .4 })]; },
  start(s, L) { Object.assign(s.j, { n: 0, sec: 0, wait: 1, goal: L.bag.length }); },
  step(s, dt, ev, sh, cmd, L) {
    const j = s.j, sec = (x) => L.w.filter((w) => x > w.x).length;
    for (const [what, o, d] of s.now) if (what === 'land') { const n = sec(d.x), by = n - (o.sec ?? 0); if (by > 0) { ev.push(['over', 'ov' + s.try + '_' + s.st.catches, { n: by, x: d.x, y: d.y, k: o.k }]); if (L.feat === 'two' && by > 1) star(s, ev, d.x, d.y); } if (L.feat === 'sky' && o.top > 26 && !d.first) star(s, ev, d.x, d.y); o.sec = n; j.sec = n; }
    for (const o of live(s)) { const q = sh.get(o.i); if (!q || q.x < L.c.x0 + .3 || q.x > L.c.x1 - .3) { o.over = 0; continue; } o.over = q.on && q.y < 6 ? (o.over || 0) + dt : 0; /* in the cloth over the cart: it is there */ if (o.over < .8 && (q.on || q.y - q.r > 1.7)) continue; o.in = 1; o.it = s.t; j.n++; const by = L.w.length - (o.sec ?? 0); say(s, ev, o, q, 'in', { f: -1, left: j.goal - j.n }); if (L.feat === 'cart' && by > 0 || L.feat === 'two' && by > 1) star(s, ev, q.x, q.y); j.sec = 0; }
    tidy(s, dt, ev, sh, cmd); if (s.ph !== 'play') return; if (j.n >= j.goal) return finishLevel(s, ev, true);
    const busy = live(s).length; if (busy) j.wait = 1.4; else if ((j.wait -= dt) <= 0) { const k = L.bag[j.n]; if (!j.sec) lob(s, k, ev, sh, cmd); else { const a = L.w[j.sec - 1].x, b = L.w[j.sec]?.x ?? L.x1 + 2, x = (a + b) / 2, i = add(s, cmd, k, x, 22, 0, 0); s.o.at(-1).sec = j.sec; ev.push(['spawn', 'sp' + i, { i, k, x, y: 20, sky: 1 }]); } } // it comes back where it was caught last
  },
};

// ---------- Handle With Care: vases fall out of windows. The sheet must give way, and then they are laid down softly ----------
export const SOFTEN = .1; // s: the force is smoothed over this, or one hard corner of the cloth would count
// The force on every thing, read after each tick of the physics (it changes nothing in it). Online the ticks come in lumps: one look per lump would count a short knock many times over.
export function gauge(sh) { if (sh.soft) return sh; const tick = sh.tick, k = 1 - Math.exp(-1 / 120 / SOFTEN); sh.soft = new Map(); sh.tick = function () { tick.call(this); for (const o of this.things) { const g = this.soft.get(o.id) || { v: 0, top: 0 }; g.v += ((o.on ? o.load : 0) - g.v) * k; g.top = Math.max(g.top, g.v); this.soft.set(o.id, g); } if (this.soft.size > 12) for (const id of this.soft.keys()) if (!this.things.some((o) => o.id === id)) this.soft.delete(id); }; return sh; }
const CHINA = {
  id: 'china', own: 1, name: 'Handle With Care', place: 'Puddle Hall', line: 'Go DOWN with it as it lands. Then lay it on the straw.', g: 13,
  levels: [
    { x0: -15, x1: 17, y1: 9, w0: -19, mid: -4, W: 45, cx: 1, hp: 3, lim: 6.9, put: 7, q: [[['vase', 0]], [['teapot', 1]], [['vase', 1]]], win: [[-3, 13], [-8, 14.5]], bed: { x0: 12, x1: 19, y: 1.2 }, feat: 'soft', say: 'Keep the ring green all the time.' },
    { x0: -15, x1: 13, y1: 9, w0: -19, mid: -4, W: 49, cx: 1, hp: 3, lim: 6.9, put: 7, q: [[['vase', 0]], [['urn', 1]], [['vase', 2]], [['urn', 0]]], win: [[-9, 16], [1, 18], [-4, 17]], bed: { x0: 12.5, x1: 19.5, y: 1.2 }, feat: 'lay', say: 'Lay all of them down very softly.' },
    { x0: -15, x1: 13, y1: 9, w0: -19, mid: -4, W: 50, cx: 1, hp: 4, lim: 7, put: 6.2, q: [[['vase', 0], ['vase', 1]], [['urn', 2]], [['urn', 1], ['vase', 0]]], win: [[-8, 16], [-2, 18.5], [-5, 19]], bed: { x0: 12.5, x1: 19.5, y: 1.2 }, feat: 'pair', say: 'Carry TWO at once and lay both down.' },
  ],
  solids(L) { const b = L.bed; return [grass, box('straw', b.x0, b.x1, 0, b.y, { ...NOCLOTH, bounce: .1 }), box('back', b.x1, b.x1 + .4, 0, b.y + 2.4, { ...NOCLOTH, bounce: .2 })]; },
  start(s, L) { Object.assign(s.j, { r: 0, put: 0, goal: L.q.flat().length, out: 0, ready: 0, load: {}, peak: 0, worst: 0, lay: 0, gone: {} }); },
  step(s, dt, ev, sh, cmd, L, sure) {
    const j = s.j, crack = (o, q, why, v) => { if (o.gone || o.in) return; say(s, ev, o, q, 'crack', { why }); j.again = [...(j.again || []), [o.k, o.w]]; drop(s, o, cmd); miss(s, ev, { why, x: q.x, y: q.y, k: o.k, v }); };
    for (const o of live(s)) { const q = sh.get(o.i); if (!q) continue; const g = gauge(sh).soft.get(o.i); o.ld = g ? g.top : 0; if (g) g.top = g.v; /* the most since the last look */ if (q.on && !o.was) o.pk = 0; o.was = q.on; o.pk = Math.max(o.pk || 0, o.ld); j.peak = o.pk; j.worst = Math.max(j.worst, o.ld); if (o.ld > L.lim) crack(o, q, 'hard', o.ld); }
    { const l = live(s).filter((o) => sh.get(o.i)?.on); if (l.length > 1) { l[0].mate = l[1].i; l[1].mate = l[0].i; } }
    for (const e of sure) { const o = s.o.find((q) => q.i === e.id); if (!o || o.gone || o.in) continue; const q = sh.get(o.i) || e; if (e.e === 'ground' && e.v > 1) { if (e.on === 'grass' && !e.sheet) crack(o, q, 'grass', e.v); else if (e.v > L.put) crack(o, q, e.on === 'straw' ? 'put' : 'low', e.v); else if (e.on === 'straw') j.lay = Math.max(j.lay, e.v); } if (e.e === 'hit' && e.power > 6) crack(o, q, 'knock', e.power); }
    for (const o of live(s)) { const q = sh.get(o.i); if (!q || q.x < L.bed.x0 || q.x > L.bed.x1 || q.y - q.r > L.bed.y + .5) continue; o.dw = Math.hypot(q.vx, q.vy) < 1.5 ? (o.dw || 0) + dt : 0; if (o.dw < .35) continue; o.in = 1; o.it = s.t; j.put++; if (o.mate) { if (L.feat === 'pair' && s.o.some((p) => p.i === o.mate && p.in)) star(s, ev, q.x, q.y); } say(s, ev, o, q, 'in', { f: -1, left: j.goal - j.put }); }
    tidy(s, dt, ev, sh, cmd); if (s.ph !== 'play') return;
    if (j.put >= j.goal) { const F = L.feat; if (F === 'soft' && j.worst < 5.6 || F === 'lay' && j.lay < 5) star(s, ev, 0, 8); return finishLevel(s, ev, true); }
    // the next one waits in its window until the sheet is under it. The second of a pair comes when the first lies still in the sheet
    if (!j.set?.length) { if (live(s).length) return; if (j.again?.length) { j.set = j.again; j.again = null; } else j.set = [...(L.q[j.r++] || [])]; j.ready = 0; }
    const n = j.set[0]; if (!n) return; const [wx, wy] = L.win[n[1]], [a, b] = sh.hands, lo = Math.min(a.x, b.x), hi = Math.max(a.x, b.x), l = live(s); j.sill = [n[0], wx, wy]; const ok = wx > lo + 1.5 && wx < hi - 1.5 && l.every((o) => { const q = sh.get(o.i); return q?.on && Math.hypot(q.vx, q.vy) < 1.5; }); j.ready = ok ? j.ready + dt : 0;
    if (j.ready > 2.4) { j.ready = 0; j.set.shift(); j.sill = null; const i = add(s, cmd, n[0], wx, wy, 0, 0); s.o.at(-1).w = n[1]; ev.push(['spawn', 'sp' + i, { i, k: n[0], x: wx, y: wy, sky: 1 }]); }
  },
};
export const EXTRA = () => ({ house: HOUSE, wall: WALL, china: CHINA, ship: SHIP, two: TWO });
