// Rules of Dirty Pool: cards, hands, whose turn, what a shot changes. No page, no three.js.
// Card c = suit * 13 + rank - 2 (as in kit/cards.js; suits: spades, hearts, diamonds, clubs). Only 7 to ace are used.
import { simulate, makeTable, blockOK, fitBlock, L, W, D, R } from './physics.js';
export const FULL = 7, BOSS_START = 4, BALLS = 13, SUITS = ['♠', '♥', '♦', '♣'], COL = ['#1b1f2a', '#d3142f', '#1262d8', '#0c8342'];
export const rank = (c) => 2 + c % 13, suit = (c) => Math.floor(c / 13), RN = (r) => ({ 14: 'A', 13: 'K', 12: 'Q', 11: 'J' }[r] || String(r)), cname = (c) => RN(rank(c)) + SUITS[suit(c)], raise = (c) => rank(c) === 14 ? c : c + 1;
export const HANDS = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush', 'Five of a kind'];
export const MODE = { relaxed: { size: .98, line: 1, boss: 2.6 }, normal: { size: .88, line: .42, boss: 1.1 }, nasty: { size: .82, line: .22, boss: .9 } }; // pockets, how far the line shows the ball's way (m), the boss's error (degrees at the ball)
const P15 = [15 ** 5, 15 ** 4, 15 ** 3, 225, 15, 1];
// best five of 0-9 cards (raising can make twins, even five of a kind). five: indexes into cs, the cards that matter first
export function evaluate(cs) {
  const by = Array.from({ length: 15 }, () => []), su = [[], [], [], []]; cs.forEach((c, i) => { by[rank(c)].push(i); su[suit(c)].push(i); }); const rs = []; for (let r = 14; r > 1; r--) if (by[r].length) rs.push(r);
  const mk = (cat, k, main, detail) => { const five = main.slice(0, 5); for (const r of rs) for (const i of by[r]) if (five.length < 5 && !five.includes(i)) five.push(i); let score = cat * P15[0]; k.slice(0, 5).forEach((v, i) => { score += v * P15[i + 1]; }); return { cat, score, name: HANDS[cat], detail, five, main: main.length }; };
  const run = (has) => { for (let h = 14; h >= 5; h--) { let ok = true; for (let i = 0; i < 5 && ok; i++) ok = has(h - i === 1 ? 14 : h - i); if (ok) return h; } return 0; }, one = (h, f) => [0, 1, 2, 3, 4].map((i) => f(h - i === 1 ? 14 : h - i));
  const g = rs.slice().sort((a, b) => by[b].length - by[a].length || b - a), [a, b] = g, na = by[a]?.length || 0, nb = by[b]?.length || 0, kick = (ex, n) => { const o = []; for (const r of rs) if (!ex.includes(r)) for (const _ of by[r]) if (o.length < n) o.push(r); return o; }, pl = (r) => RN(r) + 's';
  if (na >= 5) return mk(9, [a], by[a].slice(0, 5), pl(a));
  for (const s of su) if (s.length >= 5) { const h = run((r) => s.some((i) => rank(cs[i]) === r)); if (h) return mk(8, [h], one(h, (r) => s.find((i) => rank(cs[i]) === r)), 'up to ' + RN(h)); }
  if (na === 4) return mk(7, [a, ...kick([a], 1)], by[a], pl(a)); if (na === 3 && nb >= 2) { const b2 = Math.max(...g.slice(1).filter((r) => by[r].length >= 2)); return mk(6, [a, b2], [...by[a], ...by[b2].slice(0, 2)], pl(a) + ' and ' + pl(b2)); }
  let fl = null; for (const s of su) if (s.length >= 5) { const f = s.slice().sort((x, y) => rank(cs[y]) - rank(cs[x])).slice(0, 5); fl = mk(5, f.map((i) => rank(cs[i])), f, SUITS[suit(cs[f[0]])]); } if (fl) return fl;
  const h = run((r) => by[r].length > 0); if (h) return mk(4, [h], one(h, (r) => by[r][0]), 'up to ' + RN(h));
  if (na === 3) return mk(3, [a, ...kick([a], 2)], by[a], pl(a)); if (na === 2 && nb === 2) return mk(2, [a, b, ...kick([a, b], 1)], [...by[a], ...by[b]], pl(a) + ' and ' + pl(b));
  if (na === 2) return mk(1, [a, ...kick([a], 3)], by[a], pl(a)); return mk(0, rs.slice(0, 5), rs.length ? [by[rs[0]][0]] : [], rs.length ? RN(rs[0]) : '');
}
export const short = (e) => e.cat === 0 ? (e.detail ? e.detail + ' high' : 'Nothing yet') : e.cat === 1 ? 'Pair of ' + e.detail : e.name;
// How good a hand is and can become: 0 (nothing) .. 9, with chances for the best thing it is on the way to. left: free places, pool: cards still on the table
const STEP = [1, .52, .26, .1, .04, .015, .005];
export function outlook(cs, left, pool) {
  const e = evaluate(cs), made = e.cat + (e.score - e.cat * P15[0]) / P15[0] * .9, n = {}, s = [0, 0, 0, 0], ps = [0, 0, 0, 0], pr = {}; for (const c of cs) { n[rank(c)] = (n[rank(c)] || 0) + 1; s[suit(c)]++; } for (const c of pool) { ps[suit(c)]++; pr[rank(c)] = (pr[rank(c)] || 0) + 1; if (rank(c) < 14) pr[rank(c) + 1] = (pr[rank(c) + 1] || 0) + .7; }
  let best = made, goal = null; const see = (cat, need, outs, name) => { if (need < 1 || need > left || cat <= e.cat || outs < need) return; const p = Math.min(.92, STEP[Math.min(6, need)] * (.55 + .28 * Math.min(4, outs / need)) * (left > need ? 1.15 : .8)), v = made + (cat + .45 - made) * p; if (v > best) { best = v; goal = { cat, need, name }; } };
  for (let i = 0; i < 4; i++) see(5, 5 - s[i], ps[i], SUITS[i] + ' Flush');
  const ranks = Object.keys(n).map(Number).sort((a, b) => n[b] - n[a] || b - a); if (ranks.length) { const a = ranks[0], b = ranks[1]; see(3, 3 - n[a], pr[a] || 0, 'Three ' + RN(a) + 's'); see(7, 4 - n[a], pr[a] || 0, 'Four ' + RN(a) + 's'); if (b) see(6, Math.max(0, 3 - n[a]) + Math.max(0, 2 - n[b]), (n[a] < 3 ? pr[a] || 0 : 0) + (n[b] < 2 ? ranks.slice(1).reduce((t, r) => t + (pr[r] || 0), 0) : n[a] < 3 ? pr[b] || 0 : 0), 'Full house'); }
  for (let h = 14; h >= 11; h--) { let need = 0, outs = 0; for (let i = 0; i < 5; i++) if (!n[h - i]) { need++; outs += Math.min(2, pr[h - i] || 0) || -9; } see(4, need, outs, 'Straight'); }
  return { v: best, made, e, goal };
}
// ---------- the match
export const shuffle = (n, rnd) => { const d = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const HOME = { x: -L / 4, y: 0 }, FOOT = { x: L / 4, y: 0 };
export function fresh(seed, mode = 'normal', first = 0) {
  const T = makeTable(MODE[mode].size); for (let k = 0; ; k++) { const r = rng(seed + k * 7919), deck = shuffle(32, r).map((i) => Math.floor(i / 8) * 13 + 5 + i % 8), his = deck.filter((c) => rank(c) === rank(deck[0]) && rank(c) < 12).slice(0, 3).concat(deck.find((c) => rank(c) > 11)), cards = deck.filter((c) => !his.includes(c)).slice(0, BALLS); if (his.length < BOSS_START) continue;
    const balls = [{ id: 0, x: -L / 4, y: (r() - .5) * .16 }]; let id = 1; [1, 2, 3, 4, 3].forEach((n, i) => { for (let j = 0; j < n; j++, id++) balls.push({ id, x: L / 4 - .1 + i * (D + .0005) * .8661, y: (j - (n - 1) / 2) * (D + .0005) }); });
    const dx = balls[1].x - balls[0].x, dy = balls[1].y - balls[0].y + (r() - .5) * .03, l = Math.sqrt(dx * dx + dy * dy), shot = { dx: dx / l, dy: dy / l, v: 5 + r(), a: 0, b: .1 }, q = simulate(T, { balls, block: null }, shot); if (q.pots.length || q.scratch || q.t > 7) continue;
    const left = q.balls.filter((b) => b.id && b.x < 0).length; if (left < 4) continue; // spread over the whole table
    const block = fitBlock(T, { x: 0, y: 0, c: .8, s: .6 }, q.balls) || [...Array(200)].map(() => fitBlock(T, { x: (r() - .5) * 1.2, y: (r() - .5) * .5, c: 1, s: 0 }, q.balls)).find(Boolean); if (!block) continue;
    return { v: 1, seed, mode, n: 1, first, turn: first, wait: true, ready: [0, 0], cards: [null, ...cards], ours: [], his: his.map((c, i) => ({ id: 100 + i, c, up: false })), balls: q.balls, block, want: null, spit: 1, over: null, stats: { shots: [0, 0], pots: [0, 0], ups: 0, blocks: 0, boss: 0, bossPots: 0 }, last: { n: 1, who: 3, shot, from: { balls, block: null }, res: { pots: [], scratch: false } } }; }
}
export const free = (T, balls, block, p) => { for (let k = 0; k < 400; k++) { const a = Math.sqrt(k) * .02, c = [[1, 0], [.7, .7], [0, 1], [-.7, .7], [-1, 0], [-.7, -.7], [0, -1], [.7, -.7]][k % 8], q = { x: p.x + c[0] * a, y: p.y + c[1] * a }; if (balls.every((b) => (b.x - q.x) ** 2 + (b.y - q.y) ** 2 > (D + .001) ** 2) && (!block || blockOK(T, block, [q]))) return q; } return p; };
export const next = (S) => S.turn === 2 ? S.first : S.turn === S.first ? 1 - S.first : 2; // brother, other brother, boss
// One finished shot: r is what simulate() returned. Returns the new state.
export function apply(T, S, who, shot, block, r) {
  const s = structuredClone(S), hand = who === 2 ? s.his : s.ours, res = { pots: [], back: [], scratch: r.scratch, first: r.first, full: false }; s.last = { n: S.n + 1, who, shot, from: { balls: S.balls, block } , res }; s.n++; s.balls = r.balls; s.block = r.block; const pots = r.pots.slice().sort((a, b) => a.t - b.t);
  for (const p of pots) { const c = s.cards[p.id]; if (r.scratch || hand.length >= FULL) { res.back.push(p.id); s.balls.push({ id: p.id, ...free(T, s.balls, s.block, FOOT) }); } else { const to = p.up ? raise(c) : c; hand.push({ id: p.id, c: to, up: to !== c }); res.pots.push({ id: p.id, k: p.k, c, to, up: p.up }); } }
  if (r.scratch) s.balls.push({ id: 0, ...free(T, s.balls, s.block, HOME) }); s.balls.sort((a, b) => a.id - b.id);
  const st = s.stats; if (who < 2) { st.shots[who]++; st.pots[who] += res.pots.length; st.ups += res.pots.filter((p) => p.up).length; if (r.events.some((e) => e.k === 'block')) st.blocks++; } else { st.boss++; st.bossPots += res.pots.length; }
  if (hand.length >= FULL || s.balls.length < 2) { const a = evaluate(s.ours.map((h) => h.c)), b = evaluate(s.his.map((h) => h.c)); s.over = { won: a.score >= b.score }; }
  s.turn = next(S); s.want = null; return s;
}
export function spit(T, S, id) { if (!S.spit || S.over || S.turn > 1) return null; const i = S.ours.findIndex((h) => h.id === id); if (i < 0) return null; const s = structuredClone(S); s.ours.splice(i, 1); s.spit = 0; s.balls.push({ id, ...free(T, s.balls, s.block, FOOT) }); s.balls.sort((a, b) => a.id - b.id); s.n++; s.last = { n: s.n, who: 4, id }; return s; }
