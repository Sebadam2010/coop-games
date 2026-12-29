// LIGHTS OUT rules: pure state machine, no DOM, no three.js scene. The host runs Game.step(dt); both players act through Game.act(player, type, data).
import { deck, card, rankOf, suitOf, evaluate } from '../../kit/cards.js';
export { evaluate, rankOf, suitOf, card };

export const BOSSES = [
  { id: 'pit', model: 'boss_pit', name: 'THE PIT BOSS', rule: 'He grabs the best card you LIGHT, even off your mats if the flame is over them.', short: 10, long: 16, first: 6, gap: 6, pull: 1.6, bank: 600, stake: [50, 100], col: '#ff5a3c' },
  { id: 'lady', model: 'boss_lady', name: 'THE BLIND LADY', rule: 'She cannot see. She grabs the card that MOVED the most.', short: 9, long: 15, first: 5.4, gap: 6, pull: 1.4, extra: 1, bank: 1400, stake: [100, 200], col: '#3ddc97' },
  { id: 'magic', model: 'boss_magician', name: 'THE MAGICIAN', rule: 'He swaps one of your cards in the dark. Follow the purple sparks!', short: 9, long: 15, first: 5.6, gap: 5.8, pull: 1.25, extra: 2, bank: 3400, stake: [200, 400], col: '#b36bff' },
];
export const TRICKS = {
  rubber: { name: 'Rubber hand', good: 'Press E in the dark: his next grab takes a fake hand. Once per dark.', bad: 'Every dark is 2 seconds shorter.', icon: '🧤' },
  flame: { name: 'Big flame', good: 'The lighter shows 40% more table.', bad: 'It gets hot 40% faster.', icon: '🔥' },
  sleeve: { name: 'Deep sleeve', good: 'Both mats get a third slot. A third card is a bonus, not a must.', bad: 'Every deal costs you half a short stake.', icon: '👔' },
  grease: { name: 'Greasy table', good: 'His grip slips: you get twice as long to snatch a card back.', bad: 'Cards slide a lot further.', icon: '🧈' },
  cough: { name: 'Loud cough', good: 'Press Q while he reaches: he looks up and has to start again. Once per dark.', bad: 'You blow the flame out for a second.', icon: '🤧' },
  kick: { name: 'Table kick', good: 'Press R: he drops the card he is pulling away. Once per dark.', bad: 'Every loose card flies somewhere else.', icon: '🦵' },
  peek: { name: 'Bent corner', good: 'One of you sees the suit of the last card. Tell your brother!', bad: 'Every dark is 1 second shorter.', icon: '👀' },
  marked: { name: 'Glowing ink', good: 'Starred cards glow through the dark.', bad: 'Only one star each.', icon: '✨' },
  fuse: { name: 'Loose fuse', good: 'Every dark lasts 3 seconds longer.', bad: 'One spare card less on the table.', icon: '🔌' },
};
// Difficulty, per boss: extra cards he is dealt, his bank (times), seconds added to every dark, one more grab per dark. normal is the game as designed.
export const MODES = { relaxed: { name: 'Relaxed', extra: [0, 0, 0], chips: [.8, .7, .6], dark: 3 }, normal: { name: 'Normal', extra: [0, 1, 2], chips: [1, 1, 1], dark: 0 }, nasty: { name: 'Nasty', extra: [1, 2, 2], chips: [1, 1.2, 1.3], dark: 0, grabs: 1 } };
export const LEVEL = Object.fromEntries(Object.entries(MODES).map(([k, m]) => [k, BOSSES.map((b, i) => ({ ...b, extra: m.extra[i], bank: Math.round(b.bank * m.chips[i] / 10) * 10 }))]));
export const bossOf = (S) => (LEVEL[S.mode] || LEVEL.normal)[S.boss];
export const darkSecs = (S, long) => { const b = bossOf(S), has = (t) => S.tricks.includes(t); return (long ? b.long : b.short) + (has('fuse') ? 3 : 0) - (has('rubber') ? 2 : 0) - (has('peek') ? 1 : 0) + (S.help && !b.extra ? 2 : 0) + (MODES[S.mode]?.dark || 0); };
export const START_BANK = 600, R_LIGHT = 2.0, R_CUP = 1.0, CW = 1.2, CH = 1.68;
// Places a card can be ("at"): 0 loose, 1/2 held by player 0/1, 3 in the boss's fist, 20+i boss card, 30+5p+s mat slot, 100+i board, -1 gone
export const LOOSE = 0, FIST = 3, BOSS = 20, MAT = 30, BOARD = 100;
export const isMat = (a) => a >= MAT && a < MAT + 10, matOf = (a) => (a - MAT) / 5 | 0, slotOf = (a) => (a - MAT) % 5;
const SX = [[-4.15, -2.75, -5.36], [2.75, 4.15, 5.36]];
export function posOf(at) { if (at >= BOARD) return [-3 + (at - BOARD) * 1.5, -2.35]; if (isMat(at)) return [SX[matOf(at)][slotOf(at)], slotOf(at) === 2 ? 2.45 : 3.55]; if (at >= BOSS) { const i = at - BOSS; return [i < 5 ? -1.9 + i * 1.27 : 3.18 + (i - 4) * .9, -4.45]; } return [0, .6]; }
export const AREA = { x: 5.7, z0: -.55, z1: 1.75 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

// Fast score for 5 to 10 cards; same order as evaluate().score. Category = floor(score / 15^5).
const cnt = new Uint8Array(15), P5 = 15 ** 5;
const straightTop = (m) => { if (m & 1 << 14) m |= 2; for (let h = 14; h >= 5; h--) if ((m >> (h - 4) & 31) === 31) return h; return 0; };
export function score(cs) {
  cnt.fill(0); let m = 0; const sm = [0, 0, 0, 0], sc = [0, 0, 0, 0];
  for (const c of cs) { const r = 2 + c % 13, s = c / 13 | 0; cnt[r]++; m |= 1 << r; sm[s] |= 1 << r; sc[s]++; }
  const k = (cat, a, b = 0, c = 0, d = 0, e = 0) => ((((cat * 15 + a) * 15 + b) * 15 + c) * 15 + d) * 15 + e;
  let fl = -1; for (let s = 0; s < 4; s++) if (sc[s] >= 5) fl = s; if (fl >= 0) { const h = straightTop(sm[fl]); if (h) return k(8, h); }
  let q = 0, t = 0, p1 = 0, p2 = 0; for (let r = 14; r >= 2; r--) { const n = cnt[r]; if (n === 4) q ||= r; else if (n === 3) { if (!t) t = r; else p1 = Math.max(p1, r); } else if (n === 2) { if (!p1) p1 = r; else if (r > p1) { p2 = p1; p1 = r; } else p2 ||= r; } }
  const kick = (n, x, y) => { const o = []; for (let r = 14; r >= 2 && o.length < n; r--) if (cnt[r] && r !== x && r !== y) o.push(r); return o; };
  if (q) return k(7, q, ...kick(1, q)); if (t && p1) return k(6, t, p1);
  if (fl >= 0) { const o = []; for (let r = 14; r >= 2 && o.length < 5; r--) if (sm[fl] & 1 << r) o.push(r); return k(5, ...o); }
  const st = straightTop(m); if (st) return k(4, st); if (t) return k(3, t, ...kick(2, t)); if (p1 && p2) return k(2, p1, p2, ...kick(1, p1, p2)); if (p1) return k(1, p1, ...kick(3, p1)); return k(0, ...kick(5));
}
export const catOf = (sc) => Math.floor(sc / P5);
// Chance that `hole` beats `boss` when one more card lands on `board`. Ties count half. Returns {win, outs:[cards that win]}
export function odds(hole, boss, board, unseen) { if (!unseen.length) return { win: 0, outs: [] }; let w = 0; const outs = []; for (const c of unseen) { const a = score([...hole, ...board, c]), b = score([...boss, ...board, c]); if (a > b) { w++; outs.push(c); } else if (a === b) w += .5; } return { win: w / unseen.length, outs }; }

// ---- reading a state (works on the host's game and on the guest's copy) ----
export const cardsAt = (S, f) => S.cs.filter((k) => f(k.at)).sort((a, b) => a.at - b.at);
export const holeOf = (S, p) => cardsAt(S, (a) => isMat(a) && matOf(a) === p).map((k) => k.c);
export const bossHole = (S) => cardsAt(S, (a) => a >= BOSS && a < MAT).map((k) => k.c);
export const boardOf = (S) => cardsAt(S, (a) => a >= BOARD).map((k) => k.c);
export const unseenOf = (S) => { const u = new Set(S.cs.map((k) => k.c)); return [...Array(52).keys()].filter((c) => !u.has(c) && (S.know == null || suitOf(c) === S.know)); }; // know: only the test bots set it
export function outlook(S, p, hole = holeOf(S, p)) { const b = boardOf(S).slice(0, 4), o = odds(hole, bossHole(S), b, unseenOf(S)); return { ...o, now: evaluate([...hole, ...b]) }; }
// Extra cards the boss is dealt (one fewer once he has cleaned you out twice), and what a second chance gives you to play with
export const extraOf = (S) => Math.max(0, bossOf(S).extra - (S.help ? 1 : 0));
export const MIN_BACK = 8, HELP_AT = 2, HELP_DARK = 2; // bank of a second chance: what you brought, or at least this many short stakes
export const backBank = (S) => Math.max(S.brought, BOSSES[S.boss].stake[0] * MIN_BACK);
export const helpNext = (S) => S.fails >= HELP_AT;
export const slotCount = (S) => S.tricks.includes('sleeve') ? 3 : 2;
// Best way to use spare card c in player p's hand: {win, drop (card), now}
export function tryCard(S, p, c) { const h = holeOf(S, p); if (h.length < slotCount(S)) return outlook(S, p, [...h, c]); let best = null; for (const d of h) { const o = outlook(S, p, h.map((x) => x === d ? c : x)); o.drop = d; if (!best || o.win > best.win || o.win === best.win && o.now.score > best.now.score) best = o; } return best; }
export const bossLikes = (S, c) => score([...bossHole(S), ...boardOf(S).slice(0, 4), c]);
export const radius = (S, l) => { const b = R_LIGHT * (S.tricks.includes('flame') ? 1.4 : 1); return l.out > 0 ? 0 : l.air != null ? b * (1 + .8 * Math.sin(Math.PI * l.air)) : l.cup ? R_CUP : b; };
// Which mat slot would a card dropped here (with this speed) snap to? -1 = none
export function slotFor(S, x, z, vx = 0, vz = 0, mag = 1.25) { const px = x + clamp(vx * .13, -2.2, 2.2), pz = z + clamp(vz * .13, -2.2, 2.2); let best = -1, bd = mag; for (let p = 0; p < 2; p++) for (let s = 0; s < slotCount(S); s++) { const at = MAT + p * 5 + s, [sx, sz] = posOf(at); for (const [qx, qz] of [[x, z], [px, pz]]) { const d = Math.hypot((qx - sx) / .95, Math.max(0, Math.abs(qz - sz) - .25)); if (d < bd) { bd = d; best = at; } } } return best; }
// Nearest card a free hand can pick up at x,z
export function pickAt(S, x, z, extra = .32) { let best = null, bd = 9; for (const k of S.cs) { if (!(k.at === LOOSE || isMat(k.at) || k.at === FIST)) continue; const e = k.at === FIST ? .75 : extra, dx = Math.max(0, Math.abs(k.x - x) - CW / 2), dz = Math.max(0, Math.abs(k.z - z) - CH / 2); if (dx > e || dz > e) continue; const d = dist(k.x, k.z, x, z) - (k.at === FIST ? 1.5 : 0); if (d < bd) { bd = d; best = k; } } return best; }

const newStats = () => ({ hands: 0, won: 0, lost: 0, folds: 0, steals: 0, junk: 0, snatch: 0, tosses: 0, burns: 0, swaps: [0, 0], lit: [0, 0], best: null, bestCat: -1, bestBy: 0, biggest: 0, secs: 0 });

const SAFE = ['intro', 'deal', 'show', 'down', 'trick', 'lose'];
export class Game {
  constructor({ emit = () => {}, rand = Math.random, tutorial = true, mode = 'normal' } = {}) { this.mode = MODES[mode] ? mode : 'normal'; this.gen = Math.random().toString(36).slice(2); /* one per opened page: tells the guest that the host restarted */ this.emit = emit; this.rand = rand; this.tutorial = tutorial; this.paused = false; this.rev = 0; this.ack = [0, 0]; this.reset(); }
  reset() {
    this.cur = [{ x: -2, z: 1.2, cup: 0 }, { x: 2, z: 1.2, cup: 0 }]; this.arm = { st: 0, k: 0, x: 0, z: -5.4, id: -1 }; this.l = { h: 0, x: 0, z: 0, heat: 0, cup: 0, out: 0, air: null }; this.peel = 0; this.hold = [0, 0];
    this.s = { phase: 'intro', t: 6.5, n: 0, boss: 0, bank: START_BANK, bossBank: 0, mode: this.mode, id: this.rand().toString(36).slice(2, 10) + Date.now().toString(36), gen: this.gen, tricks: [], cs: [], votes: [null, null], stake: 0, long: 0, bet: [0, 0], play: [null, null], holder: 1, stars: [[], []], tut: 0, ts: 0, stats: newStats(), res: null, offer: null, rub: 0, bossHand: 0, T: 6.5, lastBank: START_BANK, short: [0, 0], eq: [0, 0], brought: START_BANK, fails: 0, retries: 0, help: 0 };
    this.s.bossBank = this.B.bank; this.bump(); this.emit('boss', { i: 0 });
  }
  bump() { this.rev++; } go(phase, t) { this.s.phase = phase; this.s.t = t; this.s.T = t; this.bump(); }
  get B() { return bossOf(this.s); }
  put(k, at) { k.at = at; [k.x, k.z] = posOf(at); k.vx = k.vz = k.vr = 0; k.r = at >= BOSS && at < MAT ? .04 * ((k.id * 7) % 5 - 2) : 0; }
  stakes() { const [a, b] = this.B.stake, cap = Math.floor(this.s.bank / 20) * 5; return { short: Math.min(a, cap), long: Math.min(b, cap), canLong: cap >= b, need: a }; }

  // ---- players ----
  cursor(p, x, z, cup) { const c = this.cur[p]; c.x = clamp(x, -7, 7); c.z = clamp(z, -5.6, 5.2); c.cup = cup ? 1 : 0; }
  act(p, type, d) {
    const s = this.s; if (this.paused && type !== 'drop') return; // letting go always counts, or the card would stick to the hand
    switch (type) {
      case 'vote': if (s.phase === 'plan' && (d === 0 || d === 1)) { if (d === 1 && !this.stakes().canLong) d = 0; if (s.votes[p] === d) return; s.votes[p] = d; this.emit('vote', { p, d }); this.bump(); if (s.votes[0] === s.votes[1]) s.t = Math.min(s.t, .9); } break;
      case 'star': if (s.phase === 'plan' && s.cs[d]?.at === LOOSE) { const a = s.stars[p], i = a.indexOf(d), max = s.tricks.includes('marked') ? 1 : 2; if (i >= 0) a.splice(i, 1); else { a.push(d); while (a.length > max) a.shift(); } this.emit('star', { p, id: d, on: i < 0 }); this.bump(); } break;
      case 'play': if (s.phase === 'bet' && s.play[p] == null && (d === 0 || d === 1)) { this.play(p, d); this.emit('play', { p, d }); this.bump(); } break;
      case 'trick': if (s.phase === 'trick' && (d === 0 || d === 1)) { s.votes[p] = d; this.emit('vote', { p, d }); this.bump(); if (s.votes[0] === s.votes[1]) s.t = Math.min(s.t, 1.1); } break;
      case 'again': if (s.phase === 'win' || s.phase === 'lose') { d = s.phase === 'lose' && d === 1 ? 1 : 0; if (s.votes[p] === d) return; s.votes[p] = d; this.emit('vote', { p, d }); this.bump(); s.t = s.votes[0] === s.votes[1] ? .6 : 9999; } break; // 1 = this boss again, 0 = new run; you may change your mind until you agree
      case 'skip': if (s.phase === 'intro' && !s.votes[p]) { s.votes[p] = 1; this.bump(); if (s.votes[0] && s.votes[1]) s.t = Math.min(s.t, .3); } break;
      case 'hold': this.hold[p] = d ? 1 : 0; break;
      case 'toss': if (s.phase === 'dark') { if (this.l.h === p && this.l.air == null) this.toss(); else if (this.l.h !== p) this.emit('ask', { p }); } break;
      case 'rubber': if (s.phase === 'dark' && s.tricks.includes('rubber') && !s.rub) { s.rub = 1; this.emit('rubber', { p }); this.bump(); } break;
      case 'cough': if (s.phase === 'dark' && s.tricks.includes('cough') && !s.cough && this.arm.st === 1) { s.cough = 1; this.arm.k = 0; this.arm.T = 2; if (this.l.air == null) this.l.out = 1; this.emit('cough', { p }); this.bump(); } break;
      case 'kick': if (s.phase === 'dark' && s.tricks.includes('kick') && !s.kick) { s.kick = 1; const a = this.arm, k = a.st === 3 ? s.cs[a.id] : null; if (k) { k.at = LOOSE; a.st = 4; a.k = 0; a.id = -1; } this.scatter(.6); this.emit('kick', { p, saved: k ? k.id : -1 }); this.bump(); } break;
      case 'grab': if (!d) return; this.ack[p] = d.q; this.grab(p, d); break;
      case 'drop': if (!d) return; this.ack[p] = d.q; this.drop(p, { id: d.id, x: d.x, z: d.z, vx: d.vx, vz: d.vz }); break;
    }
  }
  play(p, d) { const s = this.s; s.play[p] = d; if (d) { s.bank -= s.stake; s.bet[p] += s.stake; } }
  heldBy(p) { return this.s.cs.find((k) => k.at === 1 + p); }
  grab(p, d) {
    const s = this.s; if (s.phase !== 'dark' || this.l.h === p || this.heldBy(p)) return; const k = s.cs[d.id]; if (!k) return;
    const late = k.at >= BOSS && k.at < MAT && this.lastSteal?.id === k.id && this.lastSteal.age < .3; // the partner's screen is a little behind
    if (k.at === FIST || late) { if (late) this.uncount(); this.arm.st = 4; this.arm.k = 0; this.arm.id = -1; s.stats.snatch++; k.from = LOOSE; this.emit('snatch', { p, id: k.id }); }
    else if (k.at !== LOOSE && !isMat(k.at)) return; else k.from = k.at;
    k.at = 1 + p; k.vx = k.vz = 0; this.emit('grab', { p, id: k.id }); this.bump();
  }
  drop(p, d = {}) {
    const k = this.heldBy(p); if (!k || d.id != null && d.id !== k.id) return; const s = this.s; if (Number.isFinite(d.x) && Number.isFinite(d.z)) { k.x = clamp(d.x, -7, 7); k.z = clamp(d.z, -5.5, 5); }
    const vx = clamp(d.vx || 0, -22, 22), vz = clamp(d.vz || 0, -22, 22), at = slotFor(s, k.x, k.z, vx, vz, d.mag), before = [this.cat(0), this.cat(1)];
    if (at >= 0) {
      const old = s.cs.find((c) => c.at === at && c !== k);
      if (old) { if (isMat(k.from) && k.from !== at) this.put(old, k.from); else { old.at = LOOSE; old.vx = (this.rand() - .5) * 5 - Math.sign(old.x) * 3; old.vz = -11 - this.rand() * 3; } }
      this.put(k, at); s.stats.swaps[p]++; const m = matOf(at), c = this.cat(m); this.emit('snap', { p, m, id: k.id, up: c > before[m] ? c : -1, out: old?.id ?? -1 });
    } else { k.at = LOOSE; const g = s.tricks.includes('grease') ? 1.6 : 1; k.vx = vx * .8 * g; k.vz = vz * .8 * g; k.x = clamp(k.x, -AREA.x - .8, AREA.x + .8); this.emit('land', { p, id: k.id }); }
    this.bump();
  }
  cat(p) { const h = holeOf(this.s, p); return h.length < 2 ? -1 : catOf(score([...h, ...boardOf(this.s).slice(0, 4)])); }
  toss() { const l = this.l, to = 1 - l.h, c = this.cur[to]; l.air = 0; l.fx = l.x; l.fz = l.z; l.h = to; l.cup = 0; this.s.stats.tosses++; if (this.heldBy(to)) this.drop(to, { x: c.x, z: c.z }); this.emit('toss', { to }); this.bump(); }

  // ---- time ----
  step(dt) { if (this.paused) return; const s = this.s; s.t -= dt; s.stats.secs += dt; this['p_' + s.phase]?.(dt); }
  p_intro() { if (this.s.t <= 0) this.deal(); }
  deal() {
    const s = this.s; s.n++; s.bossHand++; s.tut = this.tutorial && s.n === 1 ? 1 : 0; s.ts = 0; this.tg = 0; let d = deck(this.rand); const spares = s.tricks.includes('fuse') ? 5 : 6;
    if (s.tut) { const top = 'Ah 4c 9d 8c Ks Td Kh 7h 2c 9s 9c Qh 3s 5d Jc Ts 4h'.split(' ').map(card); d = [...top, ...d.filter((c) => !top.includes(c))]; }
    else for (let i = 0; i < 40; i++) { // every deal must be worth cheating: not already won
      const b = d.slice(6, 10), un = d.slice(10 + spares), bo = [...d.slice(4, 6), ...d.slice(11 + spares, 11 + spares + extraOf(s))], a = odds(d.slice(0, 2), bo, b, un).win, c = odds(d.slice(2, 4), bo, b, un).win; if (a + c < 1.5 && a + c > .3 && Math.max(a, c) < .95) break; d = deck(this.rand); }
    const at = [MAT, MAT + 1, MAT + 5, MAT + 6, BOSS, BOSS + 1, BOARD, BOARD + 1, BOARD + 2, BOARD + 3], X = s.tut ? 0 : extraOf(s); s.cs = [];
    for (let i = 0; i < 10 + spares; i++) { const k = { id: i, c: d[i], at: 0, x: 0, z: 0, r: 0, vx: 0, vz: 0, vr: 0, noise: 0 }; if (i < 10) this.put(k, at[i]); else { k.x = (i - 10 - (spares - 1) / 2) * 1.62; k.z = .62; } s.cs.push(k); }
    for (let i = 0; i < X; i++) { const k = { id: s.cs.length, c: d[11 + spares + i], noise: 0 }; s.cs.push(k); this.put(k, BOSS + 2 + i); }
    this.river = d[10 + spares]; s.holder = s.tut ? 0 : 1 - s.holder; s.stars = [[], []]; s.votes = [null, null]; s.play = [null, null]; s.bet = [0, 0]; s.stake = 0; s.res = null; s.rub = s.cough = s.kick = 0; s.peek = s.tricks.includes('peek') ? suitOf(this.river) : null; s.short = [0, 0]; this.peel = 0; this.arm.st = 0; this.arm.id = -1; s.fee = 0;
    s.lastBank = s.bank; if (s.tricks.includes('sleeve')) { s.fee = Math.min(this.B.stake[0] / 2, Math.max(0, s.bank - 20)); s.bank -= s.fee; }
    s.last = this.stakes().short < this.B.stake[0] ? 1 : 0; this.go('deal', 2.1); this.emit('deal', {});
  }
  p_deal() { if (this.s.t <= 0) { this.go('plan', this.s.tut ? 90 : 60); this.emit('plan', {}); } }
  p_plan() {
    const s = this.s; if (s.t > 0) return; const st = this.stakes(), [a, b] = s.votes; s.long = st.canLong && (a === 1 && b !== 0 || b === 1 && a !== 0) ? 1 : 0;
    s.stake = s.long ? st.long : st.short; s.bank -= s.stake * 2; s.bet = [s.stake, s.stake]; this.go('slam', 2.1); this.emit('ante', { long: s.long }); this.slammed = false; Object.assign(this.l, { h: s.holder, heat: 0, out: 0, air: null, cup: 0, x: this.cur[s.holder].x, z: this.cur[s.holder].z });
  }
  scatter(f) { for (const k of this.s.cs) if (k.at === LOOSE) { const a = this.rand() * 6.28, v = (7 + this.rand() * 9) * f; k.vx = Math.cos(a) * v * 1.5; k.vz = Math.sin(a) * v; k.vr = (this.rand() - .5) * 22 * f; } }
  p_slam(dt) {
    const s = this.s; if (!this.slammed && s.t < 1.05) { this.slammed = true; this.scatter(1); this.emit('slam', {}); }
    this.phys(dt); this.light(dt, false); if (s.t > 0) return;
    const B = this.B, T = darkSecs(s, s.long); this.e = 0; this.dt = 0;
    this.grabs = s.tut ? [] : MODES[this.mode].grabs ? [3.4, 7.4, ...(s.long ? [11.6] : [])] : [B.first, ...(s.long ? [B.first + B.gap] : [])]; this.swaps = B.id === 'magic' ? s.long ? [1.7, 8.2] : [1.7] : []; this.arm.st = 0; s.warned = 0; this.lastSteal = null; for (const k of s.cs) k.noise = 0; this.go('dark', s.tut ? 999 : T); this.emit('dark', {});
  }
  phys(dt) {
    const s = this.s, fr = Math.exp(-(s.tricks.includes('grease') ? 1.9 : 3.4) * dt), L = s.cs.filter((k) => k.at === LOOSE), wall = Math.min(1, dt * 14), W = slotCount(s) > 2 ? 4.5 : AREA.x;
    for (const k of L) { k.x += k.vx * dt; k.z += k.vz * dt; k.r += k.vr * dt; k.vx *= fr; k.vz *= fr; k.vr *= fr; if (Math.abs(k.vr) < .6) k.r += (Math.round(k.r / 6.2832) * 6.2832 - k.r) * Math.min(1, dt * 4); const v = Math.hypot(k.vx, k.vz); if (v > 1.5) k.noise += v * dt;
      if (k.x < -W) { k.x += (-W - k.x) * wall; k.vx = Math.abs(k.vx) * .5; } if (k.x > W) { k.x += (W - k.x) * wall; k.vx = -Math.abs(k.vx) * .5; } if (k.z < AREA.z0) { k.z += (AREA.z0 - k.z) * wall; k.vz = Math.abs(k.vz) * .5; } if (k.z > AREA.z1) { k.z += (AREA.z1 - k.z) * wall; k.vz = -Math.abs(k.vz) * .5; } }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.x - a.x, dz = b.z - a.z, ox = 1.24 - Math.abs(dx), oz = 1.68 - Math.abs(dz); if (ox > 0 && oz > 0) { const f = Math.min(1, dt * 9) * .5; if (ox < oz) { const q = (dx < 0 ? -1 : 1) * ox * f; a.x -= q; b.x += q; } else { const q = (dz < 0 ? -1 : 1) * oz * f; a.z -= q; b.z += q; } } }
    for (const k of s.cs) k.noise *= Math.exp(-1.5 * dt);
  }
  light(dt, hot = true) {
    const l = this.l, s = this.s, c = this.cur[l.h];
    if (l.air != null) { l.air += dt / .55; const k = Math.min(1, l.air); l.x = l.fx + (c.x - l.fx) * k; l.z = l.fz + (c.z - l.fz) * k; if (l.air >= 1) { l.air = null; l.heat = 0; l.out = 0; this.emit('catch', { p: l.h }); this.bump(); } return; }
    l.x = c.x; l.z = c.z; l.cup = c.cup; if (!hot) return; s.stats.lit[l.h] += dt;
    if (l.out > 0) { l.out -= dt; if (l.out <= 0) { l.out = 0; l.heat = .35; this.emit('relight', { p: l.h }); } return; }
    if (!s.tut) l.heat = clamp(l.heat + (l.cup ? -.3 : (s.tricks.includes('flame') ? 1.4 : 1) / 7.5) * dt, 0, 1); if (l.heat >= 1) { l.out = 1.4; s.stats.burns++; this.emit('burn', { p: l.h }); }
  }
  lit(k) { const r = radius(this.s, this.l); return r > 0 && dist(k.x, k.z, this.l.x, this.l.z) < r; }
  // The card he is after right now
  target() {
    const s = this.s, loose = s.cs.filter((k) => k.at === LOOSE), top = (a, f) => a.reduce((b, k) => !b || f(k) > f(b) ? k : b, null), like = (k) => bossLikes(s, k.c);
    if (s.rub === 1) return { rub: 1 };
    if (this.B.id === 'lady') { const m = top(s.cs.filter((k) => k.at === LOOSE || k.at === 1 || k.at === 2), (k) => k.noise); return m && m.noise > .35 ? m : top(loose, like); }
    const lit = s.cs.filter((k) => (k.at === LOOSE || this.B.id === 'pit' && !s.tut && isMat(k.at) && dist(k.x, k.z, this.l.x, this.l.z) < 1.25) && this.lit(k)) /* mats count only when the flame is right over them */; return top(lit, like) || top(loose, like);
  }
  fav() { return this.s.cs.filter((k) => k.at === LOOSE).reduce((b, k) => !b || bossLikes(this.s, k.c) > bossLikes(this.s, b.c) ? k : b, null); }
  p_dark(dt) {
    const s = this.s; this.e += dt;
    for (let p = 0; p < 2; p++) { const k = this.heldBy(p); if (k) { const c = this.cur[p]; k.noise += dist(k.x, k.z, c.x, c.z); k.x = c.x; k.z = c.z; k.r *= .9; } }
    this.phys(dt); this.light(dt);
    if (this.swaps.length && this.e > this.swaps[0]) { this.swaps.shift(); const m = s.cs.filter((k) => isMat(k.at)), L = s.cs.filter((k) => k.at === LOOSE); if (m.length && L.length) { const a = m[this.rand() * m.length | 0], b = L[this.rand() * L.length | 0], at = a.at, p1 = [a.x, a.z], p2 = [b.x, b.z]; a.at = LOOSE; a.x = b.x; a.z = b.z; a.vx = a.vz = 0; this.put(b, at); this.emit('swap', { a: a.id, b: b.id, p1, p2, m: matOf(at) }); this.bump(); } }
    if (s.tut) this.tutor(dt); else if (this.grabs.length && this.e > this.grabs[0] - 1.5 && this.arm.st === 0) { this.grabs.shift(); this.windup(1.5); }
    this.armStep(dt); if (this.lastSteal) this.lastSteal.age += dt;
    if (s.t < 3 && !s.warned && !s.tut) { s.warned = 1; this.emit('hurry', {}); } if (s.t <= 0) this.lightsOn();
  }
  windup(t) { Object.assign(this.arm, { st: 1, k: 0, T: t }); this.emit('crack', {}); }
  armStep(dt) {
    const a = this.arm, s = this.s, hx = 0, hz = -5.6; if (!a.st) return; const can = (k) => k && (k.at === LOOSE || isMat(k.at) || this.B.id === 'lady' && (k.at === 1 || k.at === 2));
    if (a.st === 1) { a.k += dt / a.T; a.x = hx; a.z = hz; if (a.k < .86) { const t = this.target(); a.id = t?.rub ? -2 : t?.id ?? -1; } if (a.k >= 1) { a.st = 2; a.k = 0; const k = s.cs[a.id]; [a.tx, a.tz] = k ? [k.x, k.z] : [0, .6]; this.emit('reach', { id: a.id }); } return; }
    if (a.st === 2) {
      const k = s.cs[a.id]; if (can(k)) { a.tx = k.x; a.tz = k.z; } a.k += dt / .32; const q = Math.min(1, a.k) ** 2; a.x = hx + (a.tx - hx) * q; a.z = hz + (a.tz - hz) * q; if (a.k < 1) return; a.k = 0;
      if (a.id === -2) { s.rub = 2; a.st = 4; this.emit('fooled', {}); this.bump(); return; } if (!can(k)) { a.st = 4; a.id = -1; this.emit('miss', {}); return; }
      const mat = isMat(k.at) ? matOf(k.at) : -1; k.at = FIST; a.st = 3; for (const o of s.cs) if (o.at === LOOSE) { const dx = o.x - a.x, dz = o.z - a.z, d = Math.hypot(dx, dz) || 1; if (d < 1.9) { o.vx += dx / d * 5; o.vz += dz / d * 4; } } this.emit('nab', { id: k.id, mat }); this.bump(); return;
    }
    if (a.st === 3) { const k = s.cs[a.id]; a.k += dt / (this.B.pull * (s.tut ? 1.5 : 1) * (s.tricks.includes('grease') ? 2 : 1)); const q = Math.min(1, a.k), e = q * q * (3 - 2 * q); a.x = a.tx + (hx - a.tx) * e; a.z = a.tz + (hz + 1 - a.tz) * e; k.x = a.x; k.z = a.z; if (a.k < 1) return; this.steal(k); a.st = 4; a.k = 0; return; }
    if (a.st === 4) { a.k += dt / .5; a.x += (hx - a.x) * Math.min(1, dt * 9); a.z += (hz - a.z) * Math.min(1, dt * 9); if (a.k >= 1) { a.st = 0; a.id = -1; } }
  }
  wins() { return [0, 1].reduce((t, p) => t + (holeOf(this.s, p).length < 2 ? 0 : outlook(this.s, p).win), 0); }
  steal(k) { const s = this.s, n = bossHole(s).length, w0 = this.wins(), c0 = catOf(score([...bossHole(s), ...boardOf(s).slice(0, 4)])); this.put(k, BOSS + n); const junk = w0 - this.wins() < .1 && catOf(score([...bossHole(s), ...boardOf(s).slice(0, 4)])) <= c0; s.stats.steals++; if (junk) s.stats.junk++; this.lastSteal = { id: k.id, age: 0, junk }; this.emit('stole', { id: k.id, junk }); this.bump(); }
  uncount() { this.s.stats.steals--; if (this.lastSteal.junk) this.s.stats.junk--; this.lastSteal = null; }
  // First dark: one job at a time, no clock.
  tutor(dt) {
    const s = this.s, at = (n) => s.cs.find((k) => k.c === card(n)), next = (n) => { s.ts = n; this.dt = 0; this.emit('step', { n }); this.bump(); }; this.dt += dt; const late = this.dt > 30; s.t = 999;
    if (s.ts === 0) { this.seen = this.lit(at('9c')) ? (this.seen || 0) + dt : 0; if (this.seen > .5 || late) next(1); }
    else if (s.ts === 1) { if (isMat(at('9c').at) && matOf(at('9c').at) === 1 || late) next(2); }
    else if (s.ts === 2) { if (this.l.h !== s.holder && this.l.air == null) next(3); else if (late && this.l.air == null && this.l.h === s.holder) this.toss(); }
    else if (s.ts === 3) { if (isMat(at('Qh').at) && matOf(at('Qh').at) === 0 || late) next(4); }
    else if (s.ts === 4) { if (!this.tg) { if (this.dt > 3.2) { this.tg = 1; this.windup(3.6); } } else if (this.arm.st === 0) next(5); }
    else if (this.dt > 2.6) s.t = 0;
  }
  lightsOn() {
    const s = this.s; for (let p = 0; p < 2; p++) { const k = this.heldBy(p), c = this.cur[p]; if (!k) continue; this.drop(p, { x: c.x, z: c.z, mag: 2.1 }); if (k.at === LOOSE && isMat(k.from) && !s.cs.some((q) => q.at === k.from)) this.put(k, k.from); }
    if (this.arm.st === 3) { const k = s.cs[this.arm.id]; if (this.arm.k > .55) this.steal(k); else { k.at = LOOSE; k.vx = k.vz = 0; this.emit('saved', {}); } } this.arm.st = 0; this.arm.id = -1;
    for (let i = 0; i < 120; i++) this.phys(1 / 60); for (const k of s.cs) { k.vx = k.vz = k.vr = 0; if (k.at === LOOSE) { k.r = 0; k.x = clamp(k.x, -AREA.x, AREA.x); k.z = clamp(k.z, AREA.z0, AREA.z1); } }
    // a mat with one card holds nothing: that hand is out and only loses its first bet
    s.short = [0, 1].map((p) => holeOf(s, p).length < 2 ? 1 : 0); s.eq = [0, 1].map((p) => s.short[p] ? 0 : outlook(s, p).win); this.go('on', 2.4); this.emit('on', { short: s.short });
  }
  p_on() { const s = this.s; if (s.t > 0) return; this.wait = .7; for (let p = 0; p < 2; p++) if (s.short[p] || s.eq[p] <= 0) this.play(p, 0); else if (s.eq[p] >= 1) this.play(p, 1); this.go('bet', s.tut ? 40 : 22); this.emit('bet', {}); }
  p_bet(dt) {
    const s = this.s; if (s.t <= 0) for (let p = 0; p < 2; p++) if (s.play[p] == null) this.act(p, 'play', s.eq[p] >= .25 ? 1 : 0);
    if (s.play[0] == null || s.play[1] == null || (this.wait -= dt) > 0) return; if (!s.play[0] && !s.play[1]) return this.resolve(true);
    this.peel = 0; this.hold = [0, 0]; this.rt = 0; s.rv = this.river; s.sure = [0, 1].every((p) => !s.play[p] || s.eq[p] <= 0 || s.eq[p] >= 1) ? 1 : 0; this.go('river', 14); this.emit('river', { sure: s.sure });
  }
  p_river(dt) { this.rt += dt; if (this.rt < 1.1) return; const n = this.hold[0] + this.hold[1]; let v = n ? .16 + .1 * n : this.rt > 3.5 ? .16 : .02; if (this.s.sure) v = .6; if (this.peel > .72) v = Math.max(v, .5); this.peel = Math.min(1, this.peel + v * dt); if (this.peel >= 1 || this.s.t <= 0) { this.peel = 1; this.resolve(false); } }
  resolve(folded) {
    const s = this.s, st = s.stats; st.hands++; if (!folded) { const k = { id: s.cs.length, c: this.river, noise: 0 }; s.cs.push(k); this.put(k, BOARD + 4); }
    const board = boardOf(s), bh = evaluate([...bossHole(s), ...board]), bs = score([...bossHole(s), ...board]), res = []; let best = -1;
    for (let p = 0; p < 2; p++) {
      const h = holeOf(s, p), e = h.length >= 2 ? evaluate([...h, ...board]) : null; let r;
      if (!s.play[p]) { r = { r: s.short[p] ? 'short' : 'fold', d: -s.bet[p] }; st.folds++; }
      else if (score([...h, ...board]) > bs) { const pay = Math.min(s.bet[p], s.bossBank); s.bossBank -= pay; s.bank += s.bet[p] + pay; r = { r: 'win', d: pay }; st.won++; best = Math.max(best, e.cat); if (e.score > (st.bestScore || -1)) { st.bestScore = e.score; st.best = e.name + ', ' + e.detail; st.bestCat = e.cat; st.bestBy = p; } }
      else if (score([...h, ...board]) === bs) { s.bank += s.bet[p]; r = { r: 'push', d: 0 }; } else { r = { r: 'lose', d: -s.bet[p] }; st.lost++; } // lost chips go to the house, not to this boss
      res.push({ ...r, e: e && { cat: e.cat, name: e.name, detail: e.detail, cards: e.cards } });
    }
    const tot = res[0].d + res[1].d; st.biggest = Math.max(st.biggest, tot); s.res = { h: res, boss: { cat: bh.cat, name: bh.name, detail: bh.detail, cards: bh.cards }, best, both: res[0].r === 'win' && res[1].r === 'win' ? 1 : 0, folded: folded ? 1 : 0, tot };
    this.go('show', folded ? 2.2 : best < 0 ? 5 : [5.6, 6, 6.4, 7, 7.4, 8, 8.4, 9, 9][best]); this.emit('show', s.res);
  }
  p_show() {
    const s = this.s; if (s.t > 0) return; if (s.bossBank <= 0) { this.go('down', 5.2); this.emit('down', { i: s.boss }); return; } if (s.bank < 20) { this.lose(); return; } this.deal();
  }
  lose() { const s = this.s; s.fails++; s.votes = [null, null]; this.go('lose', 9999); this.emit('lose', {}); }
  p_win() { const s = this.s; if (s.t <= 0 && s.votes[0] != null && s.votes[0] === s.votes[1]) { if (s.phase === 'lose') this.emit('over', { id: s.id, won: false, mode: s.mode }); this.tutorial = false; this.reset(); } }
  p_lose() { const s = this.s; if (s.t > 0 || s.votes[0] !== s.votes[1] || s.votes[0] == null) return; if (!s.votes[0]) return this.p_win(); s.retries++; s.help = helpNext(s) ? 1 : 0; s.bank = backBank(s); s.got = null; this.enter(); }
  enter() { const s = this.s; s.bossHand = 0; s.bossBank = this.B.bank; s.cs = []; s.stars = [[], []]; s.votes = [null, null]; s.offer = null; s.res = null; this.go('intro', 7); this.emit('boss', { i: s.boss, got: s.got }); }
  p_down() {
    const s = this.s; if (s.t > 0) return; s.votes = [null, null]; if (s.boss === BOSSES.length - 1) { this.go('win', 9999); this.emit('win', {}); return; }
    const pool = Object.keys(TRICKS).filter((k) => !(s.shown || []).includes(k)), pull = () => pool.splice(this.rand() * pool.length | 0, 1)[0]; s.offer = [pull(), pull()]; s.shown = [...(s.shown || []), ...s.offer]; this.go('trick', 40); this.emit('trick', {});
  }
  p_trick() {
    const s = this.s; if (s.t > 0) return; const [a, b] = s.votes, v = a === b && a != null ? a : a == null && b != null ? b : b == null && a != null ? a : this.rand() < .5 ? 0 : 1; s.got = s.offer[v]; s.tricks.push(s.got); s.boss++; s.brought = s.bank; s.fails = s.help = 0; this.enter();
  }
  // ---- saving: only at safe points, so a refresh can never cost (or win) money. In a hand that is the deal, before any bet: the same cards come back.
  safe() { return SAFE.includes(this.s.phase); }
  save() { return structuredClone({ v: 1, s: this.s, river: this.river, tutorial: this.tutorial }); }
  load(d) {
    if (d?.v !== 1 || !Array.isArray(d.s?.cs) || !SAFE.includes(d.s.phase) || !BOSSES[d.s.boss] || !(d.s.bank >= 0)) return false; const gen = this.gen; this.s = { ...this.s, ...structuredClone(d.s), gen }; this.mode = this.s.mode; this.river = d.river; this.tutorial = !!d.tutorial; const s = this.s; if (s.phase === 'show' || s.phase === 'down') s.t = Math.min(s.t, 2.5); if (s.phase !== 'lose') s.votes = [null, null]; this.bump();
    if (s.phase === 'deal') this.emit('deal', {}); if (s.phase === 'intro') this.emit('boss', { i: s.boss, got: s.got }); this.emit('resume', {}); return true;
  }
  // ---- network ----
  full() { return { ...this.s, l: { ...this.l }, rev: this.rev }; }
  fast() { const s = this.s, q = (v) => Math.round(v * 100) / 100, l = this.l, a = this.arm; return { rev: this.rev, t: q(s.t), cs: s.cs.map((k) => [q(k.x), q(k.z), q(k.r), k.at, q(Math.min(9, k.noise))]), l: { h: l.h, x: q(l.x), z: q(l.z), heat: q(l.heat), cup: l.cup, out: q(l.out), air: l.air == null ? null : q(l.air) }, a: { st: a.st, k: q(a.k), x: q(a.x), z: q(a.z), id: a.id }, cur: this.cur.map((c) => [q(c.x), q(c.z), c.cup]), ack: this.ack, peel: Math.round(this.peel * 1000) / 1000, hold: this.hold, fav: s.phase === 'plan' || s.phase === 'dark' ? this.fav()?.id ?? -1 : -1 }; }
  // ---- tests: jump ahead ----
  skipTo(w) {
    const s = this.s, bossTo = (i) => { s.boss = i; s.bossHand = 0; s.bossBank = this.B.bank; s.bank = s.brought = [600, 1000, 1800][i]; s.fails = s.help = 0; s.cs = []; s.n = Math.max(1, s.n); s.votes = [null, null]; this.tutorial = false; this.go('intro', 2); this.emit('boss', { i }); };
    if (/^boss\d$/.test(w)) bossTo(+w[4]); else if (w === 'deal') { this.tutorial = false; s.n = Math.max(1, s.n); this.deal(); } else if (w === 'trick') { s.boss = 0; s.bossBank = 0; this.go('down', .5); this.emit('down', { i: 0 }); } else if (w === 'win') { s.boss = 2; this.go('down', 1.5); this.emit('down', { i: 2 }); } else if (w === 'lose') { s.bank = 0; s.res = null; this.lose(); }
  }
}
