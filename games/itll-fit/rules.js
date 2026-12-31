// The run: three trips, rent after each. Host only. No DOM, no three.js.
import { yard, drop, free, has, worth, L, ITEMS } from './pack.js'; import { makeRoad } from './road.js';
export const RENT = [900, 2800, 4100], MODE = { relaxed: { rent: .65, ease: 1.2 }, normal: { rent: 1, ease: 1 }, nasty: { rent: 1.35, ease: .92 } };
export const UPS = { arm: ['Strong arm', 'Things stop wobbling faster'], shocks: ['Soft springs', 'Bumps shake less'], mat: ['Sticky mats', 'Everything slides less'], low: ['Flat tyres', 'One row more under bridges'], strap: ['One more strap', 'You get an extra strap'] };
export const newRun = (seed, mode = 'normal') => { const S = { id: 'r' + seed, seed, mode, trip: -1, pot: 0, ups: {}, stats: { got: 0, lost: 0, saves: 0, best: null }, k: 0 }; next(S); return S; };
export const rent = (S) => Math.round(RENT[S.trip] * MODE[S.mode].rent / 50) * 50;
export const road = (S) => makeRoad(S.seed, S.trip); export const nStraps = (S) => 3 + (S.ups.strap ? 1 : 0);
export function next(S) { S.trip++; S.ph = 'yard'; S.items = yard(S.seed, S.trip); S.straps = Array(L).fill(null); S.ok = [0, 0]; S.pick = [null, null]; S.driver = S.trip % 2; S.res = null; S.offer = null; }
const heldBy = (S, p) => S.items.find((i) => i.held === p);
// every wish of a player goes through here; returns null when nothing changed, else { e: what happened, ... } for sound
export function act(S, p, m) { const it = S.items?.find((i) => i.id === m.id);
  if (S.ph === 'yard') { const open = () => { S.ok = [0, 0]; };
    if (m.a === 'pick') { if (!it || it.held !== null) return null; if (it.at && !free(S.items, it)) return { e: 'no', p, why: 'Something is on top of it' }; const mine = heldBy(S, p); if (mine) return null;
      if (has(it, 'heavy') && it.ask !== 1 - p) { for (const i of S.items) if (i.ask === p) i.ask = null; if (it.ask === p) return null; it.ask = p; return { e: 'ask', p, id: it.id }; }
      const who = has(it, 'heavy') && it.ask === 1 - p && !heldBy(S, 1 - p) ? 1 - p : p; for (const i of S.items) if (i.ask === who) i.ask = null; it.ask = null; it.held = who; it.at = null; it.o = it.o || 0; open(); return { e: 'pick', p: who, id: it.id, two: has(it, 'heavy') }; }
    if (m.a === 'back') { if (!it || it.held !== p) return null; it.held = null; it.at = null; return { e: 'back', p, id: it.id }; }
    if (m.a === 'place') { if (!it || it.held !== p) return null; it.o = m.o | 0; const q = drop(S.items, it, m.x | 0, m.z | 0); if (!q.ok) return { e: 'no', p, why: q.why }; it.at = q.at; it.held = null; open(); return { e: 'place', p, id: it.id }; }
    if (m.a === 'strap') { if (!(m.z >= 0 && m.z < L)) return null; if (S.straps[m.z] != null) { S.straps[m.z] = null; open(); return { e: 'unstrap', p, z: m.z }; } if (S.straps.filter((x) => x != null).length >= nStraps(S)) return { e: 'no', p, why: 'No straps left. Click one to take it off' }; S.straps[m.z] = 1; open(); return { e: 'strap', p, z: m.z }; }
    if (m.a === 'swap') { S.driver = 1 - S.driver; open(); return { e: 'swap', p }; }
    if (m.a === 'go') { if (!S.items.some((i) => i.at)) return { e: 'no', p, why: 'Put something on the car first' }; if (S.items.some((i) => i.held !== null)) return { e: 'no', p, why: 'Put down what you both hold first' }; S.ok[p] = S.ok[p] ? 0 : 1; if (S.ok[0] && S.ok[1]) { S.ph = 'drive'; S.k++; S.ok = [0, 0]; return { e: 'drive', p }; } return { e: 'ok', p }; } return null; }
  if (S.ph === 'result' && m.a === 'go') { S.ok[p] = S.ok[p] ? 0 : 1; if (S.ok[0] && S.ok[1]) { S.ok = [0, 0]; if (S.res.short) S.ph = 'end'; else if (S.trip === 2) S.ph = 'end'; else { S.ph = 'shop'; const all = Object.keys(UPS).filter((u) => !S.ups[u]), a = (S.seed + S.trip * 3) % all.length; S.offer = [all[a], all[(a + 1 + S.seed % (all.length - 1)) % all.length]]; } } return { e: 'ok', p }; }
  if (S.ph === 'shop' && m.a === 'up' && S.offer.includes(m.u)) { S.pick[p] = m.u; if (S.pick[0] && S.pick[0] === S.pick[1]) { S.ups[m.u] = 1; next(S); return { e: 'bought', p, u: m.u }; } return { e: 'ok', p }; }
  return null; }
export const bonus = (r, t) => Math.max(0, Math.round((r.len / 12 - t)) * 10);
// out: { lost: [{id, why}], crack: [ids], saves, tipped }, t = seconds on the road
export function arrive(S, out, t) { if (S.ph !== 'drive') return; const r = road(S), lost = new Map(out.lost.map((l) => [l.id, l.why])), rows = S.items.filter((i) => i.at).map((i) => { const c = out.crack.includes(i.id), why = lost.get(i.id); return { id: i.id, k: i.k, v: i.v, why: why || (c ? 'crack' : ''), got: why ? 0 : c ? Math.round(i.v / 20) * 10 : i.v }; }); const got = rows.reduce((s, x) => s + x.got, 0), fast = got ? bonus(r, t) : 0, due = rent(S); S.pot += got + fast; const short = S.pot < due; if (!short) S.pot -= due;
  S.stats.got += got; S.stats.lost += rows.filter((x) => !x.got).length; S.stats.saves += out.saves; for (const x of rows) if (!x.got && (!S.stats.best || x.v > S.stats.best.v)) S.stats.best = { k: x.k, v: x.v }; S.res = { rows, got, fast, due, short, miss: short ? due - S.pot : 0, tipped: out.tipped, t: Math.round(t) }; S.won = !short && S.trip === 2; S.ph = 'result'; S.ok = [0, 0]; }
