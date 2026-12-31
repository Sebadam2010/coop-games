// The load on the road. The passenger's PC runs this, from what the car does, so that his hand is never late.
import { grips, size, has, ITEMS, W, comRow, topRow, CELL, ROOF } from './pack.js';
import { headroom } from './road.js';
export const HOLD = .75, CRANK = .7, WARN = [1.6, 2.5], FORCE = 1.35;
export function newLoad(items, straps, up = {}, ease = 1) { const L = { items: items.filter((i) => i.at).map((i) => ({ ...i, slip: 0, wob: 0, T: 0, grab: 0, worn: 1, crack: 0, lost: false, fid: 0 })), straps: straps.slice(), crank: 0, tip: 0, lean: 0, up, ease, t: 0, lost: [], saves: 0, clumsy: 0, tipped: 0, dirty: true, n: 0 }; regrip(L); return L; }
const live = (L) => L.items.filter((i) => !i.lost);
export function regrip(L) { L.g = grips(live(L), L.straps, L.up); L.com = comRow(live(L)); L.dirty = false; }
const wob = (L, it, e, ev) => { if (it.wob > 0 || it.lost) return; it.T = it.wob = Math.max(WARN[0], Math.min(WARN[1], (2.5 - .35 * e) * (L.ease > 1 ? 1.15 : 1))); it.slip = 1; it.grab = 0; ev.push({ e: 'wobble', id: it.id, T: it.T }); };
function lose(L, it, why, ev, v = 0) { if (it.lost) return; const q = L.g.get(it.id); it.lost = true; it.why = why; it.wob = 0; L.lost.push({ id: it.id, why }); ev.push({ e: 'lost', id: it.id, why, v }); L.dirty = true;
  // what stood on it comes loose, with its own full warning
  for (const o of q?.over || []) { const u = L.items.find((i) => i.id === o); if (u && !u.lost) wob(L, u, .6, ev); } }
const crackBy = (L, it, j, ev) => { if (!has(it, 'glass') || it.lost || it.crack) return; const q = L.g.get(it.id), f = j * (1 - .75 * Math.min(1, q.soft * 1.4)); it.hurt = (it.hurt || 0) + Math.max(0, f - .52) * 1.25; if (it.hurt >= 1) { it.crack = 1; ev.push({ e: 'crack', id: it.id }); } };
// m = motion {ay, az, v} in m/s2 and m/s; hand = null | {item:id} | {strap:row}; lean -1..1 (to the right is +)
export function stepLoad(L, m, hand, lean, dt, rnd = Math.random) { const ev = []; L.t += dt; L.lean += (lean - L.lean) * Math.min(1, dt * 6); if (L.dirty || L.n++ % 12 === 0) regrip(L); const hold = HOLD * (L.up.arm ? .65 : 1);
  // leaning into the bend takes a part of the force off the load
  const ay = m.ay / 9.8 * FORCE, help = L.lean * Math.sign(ay || 1) * Math.min(.17, Math.abs(ay) * .5), fx = Math.max(0, Math.abs(ay) - help) / L.ease, fz = Math.abs(m.az) / 9.8 * FORCE / L.ease, wind = (m.v / 21) ** 2;
  for (let z = 0; z < L.straps.length; z++) if (L.straps[z] != null) { const o = L.straps[z]; if (hand?.strap === z) { L.crank += dt; if (L.crank >= CRANK) { L.crank = 0; L.straps[z] = 1; if (o < .97) ev.push({ e: 'tight', z }); L.dirty = true; } } else L.straps[z] = Math.max(.08, o - dt * (.018 + fx * .07) / L.ease); if (o >= .4 && L.straps[z] < .4) ev.push({ e: 'slack', z }); } if (hand?.strap == null) L.crank = 0;
  for (const it of live(L)) { const q = L.g.get(it.id); if (!q) continue; const hi = 1 + .09 * Math.max(0, it.at[1] + size(it)[1] / 2 - 2), mine = hand?.item === it.id;
    let e = Math.max(fx * hi / q.gx, fz * hi / q.gz) - 1; if (has(it, 'wind') && q.open > .3) e = Math.max(e, (wind * .95 * q.open - (q.strap.length ? .3 + .4 * Math.max(...q.strap.map((z) => L.straps[z])) : .1)) * 1.3);
    if (has(it, 'alive')) { it.fid -= dt; if (it.fid < 0) { it.fid = 6 + rnd() * 6; if (L.t > 6) { it.slip += .5 / Math.max(.6, q.gx); ev.push({ e: 'fidget', id: it.id }); } } }
    if (mine) { it.grab += dt / hold; it.slip = Math.max(0, it.slip - dt); if (it.grab >= 1) { it.grab = 0; if (it.wob > 0) { it.wob = 0; it.slip = 0; it.worn = Math.max(.6, it.worn * .93); L.saves++; L.dirty = true; ev.push({ e: 'saved', id: it.id, left: it.T }); } } continue; } it.grab = Math.max(0, it.grab - dt * 1.5);
    if (it.wob > 0) { it.wob -= dt; if (it.wob <= 0) lose(L, it, 'loose', ev, m.v); } else { it.slip = e > 0 ? it.slip + e * 1.6 * dt : Math.max(0, it.slip - dt * .1); if (it.slip >= 1) wob(L, it, Math.max(0, e), ev); } }
  // too heavy too high: the car goes up on two wheels, and over if nobody does anything
  const lim = (1 - .14 * Math.max(0, L.com.y - 1) * Math.min(1, L.com.kg / 140)) * L.ease, over = fx - lim; L.tip = Math.max(0, Math.min(1.01, L.tip + (over > 0 ? Math.min(.6, .3 + over * 1.2) * dt : -.9 * dt))); L.tipSide = Math.sign(ay) || 1; if (L.tip > .15 && !L.tw) { L.tw = 1; ev.push({ e: 'tipping' }); } if (L.tip <= 0) L.tw = 0;
  if (L.tip >= 1) { L.tip = 0; L.tw = 0; L.tipped++; ev.push({ e: 'tipped' }); for (const it of live(L).sort((a, b) => b.at[1] - a.at[1])) if (it.at[1] + size(it)[1] > 2) lose(L, it, 'tipped', ev, m.v); }
  return ev; }
export function jolt(L, j) { const ev = []; if (L.dirty) regrip(L); j = j * (L.up.shocks ? .72 : 1) / L.ease; for (let z = 0; z < L.straps.length; z++) if (L.straps[z] != null) { const o = L.straps[z]; L.straps[z] = Math.max(.08, o - .28 * j); if (o >= .4 && L.straps[z] < .4) ev.push({ e: 'slack', z }); }
  for (const it of live(L)) { const q = L.g.get(it.id); if (!q) continue; const e = j * .95 / q.gy - .72; crackBy(L, it, j, ev); if (e > 0 && !it.wob) { it.slip += e * 1.15; if (it.slip >= 1) wob(L, it, e, ev); } else if (it.wob > 0) it.wob = Math.max(.5, it.wob - .15 * j); } L.dirty = true; return ev; }
export function bridge(L, road, h, x) { const ev = []; if (L.dirty) regrip(L); for (const it of live(L).sort((a, b) => b.at[1] - a.at[1])) { const [w, hh] = size(it); let hit = false; for (let a = 0; a < w; a++) { const px = x + (it.at[0] + a + .5 - W / 2) * CELL; if (it.at[1] + hh > headroom(road, h, px) + (L.up.low ? 1 : 0)) hit = true; } if (hit) lose(L, it, 'bridge', ev); } if (!ev.length) ev.push({ e: 'under', id: h.id, close: topRow(live(L)) >= road.low - 1 && topRow(live(L)) > ROOF }); return ev; }
export const delivered = (L) => live(L).reduce((s, i) => s + (i.crack ? Math.round(i.v / 20) * 10 : i.v), 0);
