// The duel as data: tempo, rounds, and what each player has to press. Pure: no sound, no DOM. The notes are those the record really plays (songs/duel/hits.js, measured).
import { drums as D, sax as S, piano as P } from './songs/duel/hits.js';
export const SONG = { name: 'duel', title: 'Blue Hour', bpm: 150, bars: 56, lead: .5, stems: ['drums', 'sax', 'bass', 'piano'] };
export const BEAT = .4, BAR = 1.6, barAt = (b) => SONG.lead + (b - 1) * BAR, barOf = (t) => Math.floor((t - SONG.lead + .03) / BAR) + 1, END = barAt(56) + 1.1;
export const LEVELS = ['Easy', 'Normal', 'Hard', 'Insane'], PARTS = { drums: { name: 'Drums', stem: 'drums' }, sax: { name: 'Saxophone', stem: 'sax' } };
export const ROUNDS = 12, FINALE = 53, MID = 6; export const roundBar = (r) => 5 + 4 * r, soloist = (r) => r % 2 ? 'drums' : 'sax';
// 4 bars each. -1 = intro, ROUNDS = finale. A breath early, so that a pickup belongs to its answer
export const roundAt = (t) => { const b = Math.floor((t - SONG.lead + .02) / BAR) + 1; return b < 5 ? -1 : Math.min(ROUNDS, (b - 5) >> 2); };
// where he does not wait his turn: both SPACE. id = round
export const CUTS = [[2, .8], [4, 0], [5, .8], [7, .8], [8, 0], [10, .8], [11, 0]].map(([r, d]) => ({ id: r, t: barAt(roundBar(r) + 2) + d })), LAST = { id: 99, t: barAt(56), last: true }; CUTS.push(LAST);
const near = (t, l, w) => l.some((c) => Math.abs(c.t - t) < w), inBars = (L, b, n, pre = .03) => L.filter((h) => h[0] >= barAt(b) - pre && h[0] < barAt(b + n) - pre);
// the strongest notes that leave room for a hand
const thin = (L, gap, w = (h) => h.v) => { const out = []; for (const h of [...L].sort((a, b) => w(b) - w(a) || a.t - b.t)) if (!near(h.t, out, gap)) out.push(h); return out.sort((a, b) => a.t - b.t); };
const beatness = (t) => { const k = (t - SONG.lead) / BEAT, e = Math.abs(k - Math.round(k)); return e < .12 ? (Math.round(k) % 2 ? 1.5 : 2.5) : 0; };
const byRank = (v, all) => { const s = [...new Set(all)].sort((a, b) => a - b); return s.length < 2 ? 1 : Math.min(3, Math.floor(s.indexOf(v) / (s.length - 1) * 3.99)); };
const GAP = [.45, .25, .19, .12], ECHO = [.72, .38, .3, .25], SHARE = [.45, .6, .74, .88, 1]; // SHARE: how much of a solo is open with 0..4 lamps
function answer(part, r, lv) { const b = roundBar(r) + 2, n = 2; let L;
  if (part === 'sax') { L = thin(inBars(S, b, n, .17).map(([t, v, m, len]) => ({ t, v: v * .6 + Math.min(4, len * 7) + beatness(t), m, len })), GAP[lv]); const all = L.map((h) => h.m); for (const h of L) h.lane = byRank(h.m, all); }
  else { L = thin(inBars(D, b, n).map(([t, k, lo, hi, c]) => ({ t, v: Math.max(k, lo, hi, c) + beatness(t), k, lo, hi, c, len: 0 })), GAP[lv]); const ratio = L.map((h) => h.hi - h.lo).sort((x, y) => x - y)[L.length >> 1]; for (const h of L) h.lane = h.c >= 7 && h.c >= Math.max(h.lo, h.hi) ? 3 : h.k >= 7 && h.k > h.hi ? 0 : h.hi - h.lo > ratio ? 2 : 1; }
  // the same key three times in a row, quickly, is no fun for a hand that solos
  for (let i = 2; i < L.length; i++) if (L[i].lane === L[i - 1].lane && L[i].lane === L[i - 2].lane && L[i].t - L[i - 2].t < .9) L[i].lane = L[i].lane === 3 ? 2 : L[i].lane + 1;
  L = L.filter((h) => !near(h.t, CUTS, .3)); const rank = [...L].sort((x, y) => y.v - x.v); rank.forEach((h, i) => { const u = (i + .5) / L.length; h.need = SHARE.findIndex((s) => u <= s); });
  return L.map((h) => ({ t: h.t, lane: h.lane, len: part === 'sax' && h.len > .55 ? +(h.len - .12).toFixed(2) : 0, need: h.need, kind: 'solo', r })); }
// his phrase: the same keys at the same places as the answer two bars later, wherever his piano really sounds there. Play along to learn it
function echo(part, r, lv) { const a = answer(part, r, lv), b = roundBar(r), H = inBars(P, b, 2, .2).map((h) => h[0]), A = thin(a.map((n) => ({ ...n, v: -n.need + beatness(n.t) })), ECHO[lv]), pick = (w) => A.filter((n) => near(n.t - 2 * BAR, H.map((t) => ({ t })), w)); let L = pick(.11); if (L.length < 3) L = pick(.2); if (L.length < 2) L = A.slice(0, 3); return L.map((n) => ({ t: n.t - 2 * BAR, lane: n.lane, len: 0, need: 0, kind: 'echo', r })); }
function groove(part, b, n, r, lv) { const out = []; if (part === 'drums') for (const [t, k, lo, hi, c] of inBars(D, b, n)) { const u = (t - SONG.lead) / BEAT, q = Math.round(u), on = Math.abs(u - q) < .14, p = ((q % 4) + 4) % 4; if (on) out.push({ t, lane: p % 2 ? 1 : 0 }); else if (lv > 1 && Math.max(k, lo, hi, c) >= 5) out.push({ t, lane: lo + hi > c ? 3 : 2 }); }
  else for (const [t, v, m, len, tongue] of inBars(S, b, n)) { if (!tongue || v < 4) continue; const u = (t - SONG.lead) / BEAT, p = ((u % 4) + 4) % 4; if (lv === 0 && p > 1.2 && p < 2.2 && m < 60) continue; out.push({ t, lane: m >= 62 ? 3 : m <= 58 ? 0 : Math.round(p) >= 3 || p > 1.8 && p < 2.2 ? 2 : 1 }); }
  if (part === 'drums' && lv > 0) for (let i = 0; i < n; i++) for (const o of lv === 1 ? [3] : lv === 2 ? [1, 3] : [0, 1, 2, 3]) { const t = barAt(b + i) + o * BEAT + .262; if (!near(t, out, .11)) out.push({ t, lane: 2 }); }
  return out.filter((h) => !near(h.t, CUTS, .3)).map((h) => ({ ...h, len: 0, need: 0, kind: 'groove', r })); }
function finale(part, lv) { const s = part === 'sax' ? inBars(S, FINALE, 3).map(([t, v, m, len]) => ({ t, v: v + beatness(t) + len * 4, m, len })) : inBars(D, FINALE, 3).map(([t, k, lo, hi, c]) => ({ t, v: Math.max(k, lo, hi, c) + beatness(t), k, lo, hi, c })), L = thin(s, GAP[lv]), all = L.map((h) => h.m); return L.filter((h) => !near(h.t, CUTS, .32)).map((h) => ({ t: h.t, lane: part === 'sax' ? byRank(h.m, all) : h.c >= 7 ? 3 : h.k >= 6 ? 0 : h.hi > h.lo ? 2 : 1, len: 0, need: 0, kind: 'final', r: ROUNDS })); }
const memo = {}; export function chart(part, lv) { return memo[part + lv] ??= (() => { let L = [...groove(part, 3, 2, -1, lv)]; for (let r = 0; r < ROUNDS; r++) { const b = roundBar(r); L.push(...(soloist(r) === part ? [...echo(part, r, lv), ...answer(part, r, lv)] : groove(part, b, 4, r, lv))); } L.push(...finale(part, lv)); L.sort((a, b) => a.t - b.t || a.lane - b.lane); L = L.filter((n, i) => !L.slice(Math.max(0, i - 8), i).some((m) => m.lane === n.lane && n.t - m.t < .115)); L.forEach((n, i) => { n.i = i; const nx = L[i + 1]; if (n.len && nx) { n.len = Math.min(n.len, +(nx.t - n.t - .12).toFixed(2)); if (n.len < .35) n.len = 0; } }); return L; })(); }
// how many notes of each kind a round has, for the rules
const sizes = {}; export const size = (part, lv, r) => sizes[part + lv + '_' + r] ??= count(part, lv, r); const count = (part, lv, r) => { const L = chart(part, lv).filter((n) => n.r === r); return { groove: L.filter((n) => n.kind === 'groove' && (r < 0 || n.t < barAt(roundBar(r) + 2) - .05)).length, solo: L.filter((n) => n.kind === 'solo' || n.kind === 'final').length, echo: L.filter((n) => n.kind === 'echo').length }; };
// his loudest chord: what he throws in when it is not his turn
export const STAB = P.filter((h) => h[0] > barAt(5)).reduce((a, h) => h[1] > a[1] || h[1] === a[1] && h[3] > a[3] ? h : a)[0] - .01;
