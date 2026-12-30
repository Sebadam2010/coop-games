// What should I do now? One short line for me and one for my brother, worked out from the state alone, so node can test it.
// guide(s, me) -> { a: my line, b: his line, i: icon, me: arrow for my man, him: arrow for his, hot: now! }   arrows: up down left right grab
import { JOBS, ITEMS, chord, tiltOf, throwOf, aimHelp, coming, G, R, SPIRE, CHIM, RING, ringY, TABLE, SEA, SKY, POOL, dmgOf, tier, clamp } from './rules.js';
export const aThing = (k) => (/^[AEIOU]/.test(ITEMS[k].n) ? 'an ' : 'a ') + ITEMS[k].n;
// Which way should the next throw go: -1 left, 0 straight up, 1 right. low: it does not fly high enough yet.
export function plan(s, c, x, V, m, k, n) {
  const id = JOBS[s.job].id; if (s.les === 3) return { d: 1 }; if (s.les >= 0 || n > 1 && id !== 'fair' && id !== 'farm') return { d: 0 };
  const best = (f) => { for (let sl = .18; sl <= 1; sl += .04) { const r = throwOf(s, V, m, [.75, .75], false, -sl); Object.assign(r, aimHelp(s, x, c.my + 1, ITEMS[k].r, r.v, r.vx)); if (f(r)) return true; } return false; }, yAt = (r, X) => { const t = (X - x) / r.vx; return c.my + 1 + r.v * t - G(s) * t * t / 2; };
  if (id === 'street') return tier(k) >= 3 || dmgOf(s, k) >= s.j.hp ? { d: 1 } : { d: 0, wait: 1 };
  if (id === 'farm') return best((r) => yAt(r, SPIRE.x) - ITEMS[k].r * .8 > SPIRE.h + .3) ? { d: 1 } : { d: 0, low: 1 };
  if (id === 'fair') return best((r) => Math.abs(yAt(r, RING.x) - ringY(s)) < RING.r - .4) ? { d: 1 } : { d: 0, low: 1 };
  if (id === 'harbour') return { d: 1 }; if (id === 'hotel') return { d: c.mid + (x - c.mid) * .5 > 0 ? 1 : -1 };
  return { d: 0 };
}
export function guide(s, me) {
  if (s.ph !== 'play') return null; const c = chord(s), id = JOBS[s.job].id, left = c.L === me, j = s.j, live = s.o.filter((o) => !o.gone && !o.out && !o.over), cake = live.find((o) => o.k === 'cake'), both = (a, b = '', i = '', x = {}) => ({ a, b, i, ...x });
  const lr = (off, t, hot) => both(off < 0 ? 'Go LEFT' : 'Go RIGHT', t, off < 0 ? 'left' : 'right', { me: off < 0 ? 'left' : 'right', him: off < 0 ? 'left' : 'right', hot }), split = (up, t) => (up ? { a: 'You: go UP', b: t || 'Your brother: go DOWN', i: 'up', me: 'up', him: 'down' } : { a: 'You: go DOWN', b: t || 'Your brother: go UP', i: 'down', me: 'down', him: 'up' });
  if (id === 'wedding' && s.les < 0) {
    if (cake) { const l = cake.a + cake.w * .35, bad = Math.abs(l) > .34; if (Math.abs(l) > .13) return { ...split(l < 0 ? left : !left), hot: bad, bad: 1 }; }
    const t = live.find((o) => o.k === 'tier'); if (t && (!cake || Math.abs(t.x - c.mid) < 14)) { const d = t.x - c.mid; if (Math.abs(d) > 2.2) return lr(d, 'Catch the cake', t.y < 9); return both('Stay here', 'The cake falls on the sheet', 'stay'); }
    if (!cake) return both('Wait for the cake', 'Hold the sheet flat', 'stay'); if (j.near && Math.abs(c.mid - TABLE.x) < 3.2) return both('Both: go DOWN slowly', 'Put the cake on the table', 'down', { me: 'down', him: 'down' });
    if (j.di < 3) return both('Wait for the next cake', 'Hold the sheet flat', 'stay'); return c.mid > TABLE.x + 3 ? lr(-1, 'Back to the table') : both('Both: walk RIGHT slowly', 'Keep the sheet flat', 'right', { me: 'right', him: 'right' });
  }
  // two the same in the air: take one each
  const fly = live.filter((o) => !o.s && !o.whole && ITEMS[o.k].up); let tw = null; for (const a of fly) for (const b of fly) if (a.i < b.i && a.k === b.k && (!tw || ITEMS[a.k].m > ITEMS[tw[0].k].m)) tw = [a, b];
  if (tw && !s.cr) { const g = s.men[me].g, n = ITEMS[tw[0].k].n; if (tw.some((o) => o.i === g)) return both('Pull it into the other one', 'Keep holding', 'lmb', { hot: 1 }); const lo = tw[0].y < tw[1].y ? tw[0] : tw[1], v = Math.sqrt(Math.max(0, lo.vy ** 2 + 2 * G(s) * Math.max(0, lo.y - 5))), t = (lo.vy + v) / G(s); if (Math.min(tw[0].y, tw[1].y) > 7.5 && t > .55) return both(`Grab ${aThing(tw[0].k)}: hold LEFT MOUSE`, 'Your brother grabs the other one', 'lmb', { hot: 1, me: 'grab', him: 'grab' }); }
  // animals about to kick
  const kk = live.find((o) => o.kick === 2 && !o.s); if (kk) { const mine = Math.hypot(kk.x - s.men[me].x, kk.y - s.men[me].y) <= Math.hypot(kk.x - s.men[1 - me].x, kk.y - s.men[1 - me].y); return mine ? both(`Hold the ${ITEMS[kk.k].n}`, 'or it kicks and flies away', 'lmb', { hot: 1, me: 'grab' }) : both('Your brother: hold it', 'You: stay under it', 'stay', { him: 'grab' }); }
  const fresh = live.find((o) => o.fresh && !o.s && o.age < 1.1), inn = live.filter((o) => o.s && o.k !== 'cake'), k = s.cr ? s.cr.t / s.cr.D : 0, n = s.cr ? null : coming(s, c);
  if (!inn.length && n?.off) return lr(n.off, n.o.b ? 'Catch it before it lands again' : `Catch the ${ITEMS[n.o.k].n}`, n.t < 1.2); if (fresh) return both('Let go. Get back under it', `Catch the ${ITEMS[fresh.k].n}`, 'stay', { hot: 1 });
  const o = inn[0] || n?.o; if (!o) { const wait = { street: 'Wait for the van', farm: 'Wait for the next animal', fair: 'Wait for the next thing', harbour: 'Wait for the whale', hotel: 'Wait. Somebody will jump', moon: 'Wait for a moon piece' }[id]; return both(wait, 'Pull the sheet tight', 'stay'); }
  const V = s.cr ? s.cr.V : Math.min(34, n.v), x = s.cr ? (inn.length > 1 ? c.mid : o.x) : clamp(n.x, c.x0, c.x1), m = s.cr ? s.cr.m : ITEMS[o.k].m, p = plan(s, c, x, V, m, o.k, inn.length || 1), now = s.cr && k > .28 && k < .72, have = -Math.sign(c.slope) * (Math.abs(tiltOf(c.slope)) > .1 ? 1 : 0), name = ITEMS[o.k].n;
  const why = p.d ? { street: `The ${name} hits the chimney`, farm: `The ${name} flies over the church`, fair: `The ${name} flies to the ring`, harbour: 'The whale flies right', hotel: `Into the ${p.d < 0 ? 'left' : 'right'} pool` }[id] : '';
  const fl = now ? { hot: 1, up: 1 } : {};
  if (p.d && have !== p.d) { const low = left ? p.d < 0 : p.d > 0; return { a: low ? 'You: go LOW' : 'You: stay HIGH', b: low ? 'Your brother: stay HIGH' : 'Your brother: go LOW', i: low ? 'down' : 'up', me: low ? 'down' : 'up', him: low ? 'up' : 'down', ...fl }; }
  if (p.d) return both(s.cr ? 'Good. Now flick UP together' : 'Good. Flick UP when it lands', why, 'flick', fl);
  if (Math.abs(tiltOf(c.slope)) > .12) { const low = s.men[me].y < s.men[1 - me].y; return { a: low ? 'You: go UP a bit' : 'You: go DOWN a bit', b: 'Hold the sheet flat', i: low ? 'up' : 'down', me: low ? 'up' : 'down', ...fl }; }
  const more = p.low ? 'Not high enough yet' : p.wait ? (live.length < 2 && k < .3 ? `Another ${name} is coming` : 'Make it fly high') : id === 'moon' ? (o.k === 'moon' ? 'Higher every time' : live.length < 2 ? 'Another piece is coming' : 'Make it fly high') : 'Both together';
  return both('Flick UP when it lands', more, 'flick', fl);
}
