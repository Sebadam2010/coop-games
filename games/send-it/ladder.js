// SEND IT!: the ladder of harder tricks. No DOM. A dare = { k: 'climb back+2@45', x, lane, dir } : a line of tricks one after the other (small ones in between do not matter) and where to start.
// a move: id, +r onto a rail, +2 double, +t1 / +t2 twists, @x take off about here (else: where the bright line is, or free ground)
// Doer = somebody at the keys who wants exactly this line. With err = null he is the example the game shows; with human errors he measures how hard it is (ladder-check.mjs).
const ON = { speed: ['speed', ''], kong: ['kong', 'front'], dash: ['dash', 'back'], handflip: ['handflip', 'side'], double: ['double', ''], over: ['over', ''], onto: ['onto', ''], climb: ['climb', ''], diveroll: ['diveroll', 'front'], rail: ['rail', ''], wallrun: ['wallrun', ''], tictac: ['tictac', ''], wallturn: ['wallturn', ''], wallflip: ['wallflip', 'back'], swing: ['lache', ''], lache: ['lache', ''], front: ['open', 'front'], back: ['open', 'back'], side: ['open', 'side'], slide: ['slide', ''], cartwheel: ['open', 'spin'], palm: ['palm', 'spin'], tramp: ['tramp', ''], under: ['under', ''], wallspin: ['wallspin', 'spin'], jump: ['open', ''], roll: ['roll', ''] };
export const move = (t) => { const [a, at] = t.split('@'), [id, ...m] = a.split('+'); return { key: a, id, kind: m.includes('r') ? 'rail' : ON[id][0], style: ON[id][1], r: m.includes('r'), dbl: m.includes('2'), tw: +(m.find((q) => q[0] === 't') || 't0')[1], at: at === undefined ? null : +at }; };
export const moves = (k) => k.split(' ').map(move);
export const PEOPLE = { beginner: { s: .11, slip: .07, re: .3, rs: .09 }, middle: { s: .07, slip: .03, re: .22, rs: .06 }, good: { s: .04, slip: .01, re: .16, rs: .03 } };
export class Doer {
  constructor(r, dare, err = null, R = Math.random) { this.r = r; this.d = dare; this.l = moves(dare.k); this.i = 0; this.e = err; this.R = R; this.t = 0; this.plan(); }
  g() { let s = 0; for (let i = 0; i < 6; i++) s += this.R(); return (s - 3) / .707; }
  begin() { const { r, d } = this; r.put(d.x, d.lane, d.dir || 1); }
  plan() { const m = this.m = this.l[this.i]; if (!m) return; const e = this.e; this.off = e ? this.g() * e.s : 0; this.slip = e ? this.R() < e.slip * (1 + (m.style ? .5 : 0)) : false; this.lost = e ? this.R() < e.slip * (m.dbl ? 2 : 0) : false; this.taps = 0; this.next = e ? e.re + this.g() * e.rs - (m.kind === 'open' ? .1 : .04) : .08; this.pressed = 0; this.wait = .12; }
  set(s) { for (const k of ['front', 'back', 'side', 'spin']) this.r.input[k] = s === k; }
  tap(s) { this.set(this.slip ? '' : s); this.r.press(); this.pressed = this.t; }
  // the trick is done (or another one came): on to the next one
  did() { this.i++; this.plan(); }
  step() {
    const { r, m } = this; this.t += 1 / 60; const d = this.d.dir || 1; r.input.run = r.mode === 'run' ? (this.i ? r.dir : d) : r.dir; if (!m) { this.set(''); return; } if (r.mode !== 'air' || !r.air?.flip) this.set(this.pressed && this.t - this.pressed < .4 || m.kind !== 'open' ? m.style : '');
    if (r.mode === 'run' && !r.want && !(this.pressed && this.t - this.pressed < .5) && this.t - (this.small ?? -9) > .4) { const n = r.next(m.style), go = m.at !== null ? (r.x - m.at) * r.dir / Math.max(2, r.v) >= this.off : m.kind === 'open' ? r.v > 4.6 && (!n || n.tau > .75) : n && n.kind === m.kind && n.tau + this.off < .008; if (go) this.tap(m.style); else if (n && m.kind !== n.kind && n.tau < .02 && n.kind !== 'gap' && n.kind !== 'tramp') { this.set(''); r.press(); this.small = this.t; } }
    else if (r.mode === 'perch' && r.mt > .16 + Math.abs(this.off)) this.tap(m.style); else if (r.mode === 'swing' && r.fv > 0 && r.f > .8 + this.off * 3) this.tap(m.id === 'swing' || m.id === 'lache' ? '' : m.style);
    else if (m.kind === 'roll' && r.mode === 'air' && r.air && r.air.left < .15 + this.off && !this.pressed) this.tap(''); else if (r.mode === 'plan' && r.plan.press && m.kind === 'open' && r.plan.t > .5 + this.off) this.tap(m.style);
    if (r.mode === 'plan' && this.pressed && m.kind === 'open' && this.e && !r.plan.press && this.taps < m.tw && this.t - this.pressed > this.next + .1) { if (!this.e || this.R() > this.e.slip) r.twist(); this.taps++; this.next += Math.max(.07, .15 + this.g() * .04); }
    if (r.mode === 'air' && r.air?.flip) { this.set(m.dbl && !(this.lost && r.mt > .45) ? m.style : ''); if (this.taps < m.tw && r.mt > this.next) { if (!this.e || this.R() > this.e.slip) r.twist(); this.taps++; this.next = Math.max(0, r.mt) + (this.e ? Math.max(.07, .15 + this.g() * .04) : .1); } }
  }
}
// what a runner's trick is called on the ladder
export const keyOf = (e) => e.id + (e.rail && e.id !== 'rail' ? '+r' : '') + (e.double ? '+2' : '') + (e.tw ? '+t' + e.tw : '');

// ---------------------------------------------------------------- the four levels
export const LEVELS = ['Easy', 'Medium', 'Hard', 'Insane'], EXAMPLE = ['one flip or vault', 'two tricks, or a double flip', 'three tricks, or flips on the rails', 'double twists'];
// small things on the way count for nobody and break no line
export const SMALL = new Set(['over', 'onto', 'climb', 'cat', 'roll', 'gap', 'wallturn', 'boost', 'pull', 'swing', 'lazy', 'tramp']);
// what a trick adds: about 100 x -ln(how often three kinds of simulated people land it at the first go), measured by dev/hard.mjs; ladder-check.mjs proves that the levels come out in this order
const COST = { front: 6, back: 6, side: 6, speed: 7, kong: 11, dash: 12, handflip: 10.5, diveroll: 10, double: 8, rail: 3, wallrun: 8, tictac: 9, lache: 8, wallflip: 11, slide: 6, cartwheel: 6, palm: 11, under: 7, wallspin: 9 };
export const cost = (k) => { const m = move(k); return SMALL.has(m.id) ? 0 : (COST[m.id] || 0) + (m.r && m.id !== 'rail' ? 6 : 0) + (m.dbl ? 8 : 0) + (m.tw === 1 ? (m.r ? 24 : 3.5) : m.tw ? (m.dbl ? 10 : 43) : 0); };
export const levelOf = (keys) => { const c = keys.reduce((a, k) => a + cost(k), 0); return c >= 42 ? 3 : c >= 23 ? 2 : c >= 13 ? 1 : 0; };
export const big = (k) => moves(k).map((m) => m.key).filter((q) => !SMALL.has(q));
const D = (l) => l.split(';').map((q) => { const a = q.trim().split(' '), dir = a[a.length - 1] === '<' ? (a.pop(), -1) : 1, lane = +a.pop(), x = +a.pop(); return { k: a.join(' '), x, lane, dir }; });
export const DARES = [
  D('over 4 1; speed 12 1; kong 12 1; front -4 1; onto 30 2; climb 32 1; roll 43 0; dash 12 1; side -4 1; double 11 2; back -4 1; rail 19 1; wallrun 18 0; swing 20 2; diveroll 4 1; lache 20 2; wallturn 76 1; wallflip 76 1; tictac 46 0; handflip 12 1; slide 77 2; cartwheel -4 1; palm 12 1; tramp 113.5 1; under 105 2; wallspin 18 0'),
  D('speed wallrun 12 0; climb back+2@45 32 0; front kong -4 1; kong back 22.5 1 <; wallrun front 18 0; climb front+2+t1@45 32 0; double back 11 2; handflip side 22.5 1 <; lache back 20 2; wallflip+t1 76 1; dash back+t1 22.5 1 <; kong wallflip 70 1; slide palm 87 1; cartwheel palm -4 1; front+2@122.4 114.5 1; back+2@122.4 114.5 2; under side+2@122.4 105 1'),
  D('front back dash -4 0; back+r back+r 19 1; climb side+2+t2@45 32 0; kong back+r 12 1; kong handflip side 50 1; front+r+t1 19 1; side+r front+r back+r 19 1; kong rail back+r 12 1; diveroll kong back+r 4 1; speed front+r front+r 12 1; palm back+r 12 1; wallspin back+2@45 18 0; under back+2+t1@122.4 105 1'),
  D('back+t2 -4 1; side+t2 -4 1; wallflip+t2 76 1; lache back+t2 20 2; wallrun back+t2 18 0; kong back+r+t1 12 1; kong handflip side+t2 50 1; front+r+t1 back+r+t1 19 1; dash back+t2 22.5 1 <; diveroll kong wallrun back+t2 4 0; handflip side+r+t1 front+r back+r+t1 12 1'),
];
// on the roofs, for each his own: any flip or box will do, a double needs a big drop
export const ROOFDARES = [['front', 'kong', 'side', 'back', 'dash', 'cartwheel'], ['back+t1', 'handflip', 'palm', 'front+t1', 'side+t1', 'kong back'], ['front+t1 back+t1', 'front+2', 'side back', 'back+2', 'side+t1 front+t1'], ['back+t2', 'side+t2', 'back+2+t1', 'front+t2', 'front+t1 back+t2']];
// the last tricks of somebody: is this line their end?   h: keys, newest last
export const ends = (h, k) => { const w = big(k).length ? big(k) : moves(k).map((m) => m.key); return h.length >= w.length && w.every((q, i) => q === h[h.length - w.length + i]); };
export const low = (s) => Math.min(...(s.lv || [0, 0]));
