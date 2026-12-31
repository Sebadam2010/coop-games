// The crowd, the guards and the suspicion. Runs on the host's PC only, pure (node plays it too).
import { AX, AZ, MODE, clamp, hyp, wrap, rng, HANDMOVES } from './rules.js';
export const SEE = 7, FOV = .5;
export function mkWorld(L, o = {}) {
  const R = rng(L.seed + L.room * 31 + (o.salt || 1)); return { L, m: MODE[L.mode], R, t: 0, S: o.S || 0, floor: o.floor || 0, seenBy: 0, asked: o.asked || 0, q: null, snacks: [], kids: L.tables.map(() => ({ t: 0, calm: 0 })), spotted: {}, ev: [],
    w: L.walkers.map((w) => ({ ...w, wait: R.r(0, 3), h0: w.h, to: null, from: null, sweep: 0, hey: 0, calm: 0, waved: -99, sniff: 0, full: 0, rest: 0, see: 0, sp: 0 })) };
}
const lane = (w) => (w.k === 'guest' ? .55 : w.k === 'guard' ? .2 : .35), pt = (w, n, p) => { const x = AX[n[0]], z = AZ[n[1]]; if (!p) return { x, z }; const dx = Math.sign(x - AX[p[0]]), dz = Math.sign(z - AZ[p[1]]), l = lane(w); return { x: x - dz * l, z: z + dx * l }; };
export const los = (L, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, d2 = dx * dx + dz * dz || 1; for (const o of L.tall) { const t = clamp(((o.x - ax) * dx + (o.z - az) * dz) / d2, 0, 1); if (t < .98 && t > .02 && hyp(ax + dx * t - o.x, az + dz * t - o.z) < o.r * .85) return false; } return true; };
export const sees = (L, w, c) => { const d = hyp(c.x - w.x, c.z - w.z); return d < SEE && Math.abs(wrap(Math.atan2(-(c.x - w.x), -(c.z - w.z)) - w.h)) < FOV + (d < 1.2 ? .5 : 0) && los(L, w.x, w.z, c.x, c.z); };
export function noise(W, x, z, n, why) { const m = W.m; let near = 0; for (const w of W.w) { if (w.k !== 'guard') continue; const d = hyp(w.x - x, w.z - z); if (d < 4 + n * .45) { near = Math.max(near, 1 - d / 16); w.hey = 2.6; w.hx = x; w.hz = z; } } const a = n * (near ? .5 + near * .5 : .25) * m.noise; W.S += a; W.ev.push({ k: 'noise', n, x, z, why, a: Math.round(a) }); }
export const raise = (W, a, why) => { W.S += a * W.m.noise; W.ev.push({ k: 'up', a: Math.round(a * W.m.noise), why }); };
export const stolen = (W) => { W.floor = Math.min(70, W.floor + 4 * W.m.floor); };
export const wave = (W, id) => { const w = W.w[id]; if (!w || w.k === 'dog') return; const again = W.t - w.waved < 14; w.waved = W.t; if (again) return void raise(W, 6, 'waved'); w.calm = 7; w.wait = Math.max(w.wait, 1.6); if (w.k === 'guard') W.S = Math.max(W.floor, W.S - 6); W.ev.push({ k: 'waved', id }); };
export const toss = (W, x, z) => { W.snacks.push({ x, z, t: 14 }); let hit = 0; for (const w of W.w) if (w.k === 'dog' && hyp(w.x - x, w.z - z) < 3.2) { w.full = 16; w.sniff = 0; w.gx = x; w.gz = z; hit = 1; } W.L.tables.forEach((t, i) => { if (t.kid && hyp(t.x - x, t.z - z) < 2.5) { W.kids[i].calm = 999; hit = 1; } }); W.ev.push({ k: 'snack', x, z, hit }); };
// c = the coat: {x, z, show: 0|1 (prize in the hand or coat open), wob: 0..1, fall}
export function stepWorld(W, dt, c) {
  if (W.q) return stepAsk(W, dt); W.t += dt; const L = W.L, R = W.R; let rate = 0, seen = 0, asker = null;
  const act = (c.show ? 24 : 0) + (c.fall ? 14 : 0) + (c.wob > .5 && !c.fall ? 9 : 0);
  for (const w of W.w) {
    w.calm = Math.max(0, w.calm - dt); w.hey = Math.max(0, w.hey - dt); w.rest = Math.max(0, w.rest - dt); w.full = Math.max(0, w.full - dt); const d = hyp(c.x - w.x, c.z - w.z); let go = true, top = w.k === 'guard' ? .95 : w.k === 'dog' ? 1.35 : .8;
    if (w.k === 'dog') { if (w.full > 0) { w.st = 'eat'; go = false; const q = hyp(w.gx - w.x, w.gz - w.z); if (q > .3) { w.h = Math.atan2(-(w.gx - w.x), -(w.gz - w.z)); w.x += (w.gx - w.x) / q * dt * 2; w.z += (w.gz - w.z) / q * dt * 2; } } else if (d < 3 && !w.rest) { go = false; w.st = 'sniff'; w.h = Math.atan2(-(c.x - w.x), -(c.z - w.z)); if (d > .75) { w.x += (c.x - w.x) / d * dt * 1.3; w.z += (c.z - w.z) / d * dt * 1.3; w.sniff = Math.max(0, w.sniff - dt * .5); push(L, w); } else { w.sniff += dt; if (w.sniff > 2.6) { w.sniff = 0; w.rest = 9; w.to = null; noise(W, w.x, w.z, 11, 'dog'); } } } else { w.st = ''; w.sniff = 0; } }
    if (w.hey > 0) { go = false; const a = Math.atan2(-(w.hx - w.x), -(w.hz - w.z)); w.h += wrap(a - w.h) * Math.min(1, dt * 5); }
    if (w.wait > 0) { w.wait -= dt; go = false; if (w.k === 'guard' && !w.hey) w.h = w.h0 + Math.sin((w.sweep += dt) * 1.15) * 1.1 * Math.min(1, w.sweep); }
    if (go && d < 1 && w.k !== 'dog' && Math.abs(wrap(Math.atan2(-(c.x - w.x), -(c.z - w.z)) - w.h)) < 1) go = false;
    if (go) { if (!w.to) { const o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [w.n[0] + a, w.n[1] + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < 6 && b < 4 && !(w.from && a === w.from[0] && b === w.from[1])); w.to = R.pick(o); }
      const g = pt(w, w.to, w.n), dx = g.x - w.x, dz = g.z - w.z, q = hyp(dx, dz); w.sp = top; if (q < .12) { w.from = w.n; w.n = w.to; w.to = null; w.sweep = 0; w.h0 = w.h; const p = R(); w.wait = w.k === 'guard' ? (p < .4 ? R.r(2.5, 4.5) : 0) : w.k === 'guest' ? (p < .75 ? R.r(5, 16) : 0) : p < .3 ? R.r(1, 3) : 0; } else { w.h += wrap(Math.atan2(-dx, -dz) - w.h) * Math.min(1, dt * 5); w.x += dx / q * top * dt; w.z += dz / q * top * dt; push(L, w); } } else w.sp = 0;
    if (w.k === 'guard') { const s = sees(L, w, c); w.see = s ? Math.min(1, w.see + dt / .45) : Math.max(0, w.see - dt * 2); if (w.see >= 1 && !w.calm) { seen++; if (act) { rate = Math.max(rate, act * (1.25 - d / SEE * .6)); w.hey = Math.max(w.hey, .6); w.hx = c.x; w.hz = c.z; } if (!asker || d < asker.d) asker = { w, d }; }
      for (const p of L.plinths) if (c.taken?.[p.id] && !W.spotted[p.id] && sees(L, w, p)) { W.spotted[p.id] = 1; w.hey = 1.6; w.hx = p.x; w.hz = p.z; raise(W, 3, 'gone'); } }
    if (w.boots && d < 2.6 && !w.calm && act) { seen++; rate = Math.max(rate, act * .9); w.hey = .5; w.hx = c.x; w.hz = c.z; }
  }
  L.tables.forEach((t, i) => { const k = W.kids[i]; if (!t.kid) return; if (k.calm > 0) { k.calm -= dt; return; } if (hyp(c.x - t.x, c.z - t.z) < t.r + 1.05) { k.t += dt; if (k.t > 2.2) { k.t = 0; k.calm = 14; noise(W, t.x, t.z, 11, 'kid'); } } else k.t = Math.max(0, k.t - dt); });
  for (const s of W.snacks) s.t -= dt; W.snacks = W.snacks.filter((s) => s.t > 0); W.seenBy = seen; W.rate = rate * W.m.seen; W.S += W.rate * dt; if (!rate) W.S += (W.S > W.floor ? -1.6 : 1.2) * dt; W.S = Math.max(0, W.S);
  const lv = W.S >= 72 ? 2 : W.S >= 42 ? 1 : 0; if (lv > W.asked && asker && !c.fall) { W.asked = lv; const R2 = W.R; W.q = { g: asker.w.id, i: 0, n: 3, ok: [0, 0], left: W.m.ask, bad: 0, pause: 1.6, steps: Array.from({ length: 3 }, () => ({ hand: R2.i(4), foot: R2.i(4) })) }; for (let i = 1; i < 3; i++) for (const k of ['hand', 'foot']) if (W.q.steps[i][k] === W.q.steps[i - 1][k]) W.q.steps[i][k] = (W.q.steps[i][k] + 1) % 4; asker.w.h = Math.atan2(-(c.x - asker.w.x), -(c.z - asker.w.z)); W.ev.push({ k: 'ask' }); return; }
  if (W.S >= 100) { W.S = 100; W.ev.push({ k: 'caught' }); }
}
function push(L, w) { for (const o of L.obs) { const dx = w.x - o.x, dz = w.z - o.z, q = hyp(dx, dz) || .01, m = o.r + (w.k === 'dog' ? .25 : .32); if (q < m) { w.x = o.x + dx / q * m; w.z = o.z + dz / q * m; } } }
function stepAsk(W, dt) { const q = W.q; if (q.pause > 0) { q.pause -= dt; if (q.pause <= 0 && q.i >= q.n) { const good = !q.bad; W.q = null; W.S = Math.max(W.floor * .6, W.S - (good ? 26 : 12)); W.w[q.g].calm = 12; for (const w of W.w) if (w.k === 'guard') w.see = 0; W.ev.push({ k: 'askdone', good }); } return; } q.left -= dt; if (q.left <= 0) { q.bad++; W.S = Math.min(96, W.S + 9); W.ev.push({ k: 'askslow' }); next(W); } }
function next(W) { const q = W.q; q.i++; q.ok = [0, 0]; q.left = W.m.ask; q.pause = q.i >= q.n ? 1.8 : 1.1; }
// part 0 = legs, 1 = arms
export function answer(W, part, move) { const q = W.q; if (!q || q.pause > 0 || q.i >= q.n || q.ok[part]) return; const s = q.steps[q.i], right = move === (part ? s.hand : s.foot); W.ev.push({ k: 'move', part, move, right }); if (!right) { q.bad++; W.S = Math.min(96, W.S + 5 * W.m.noise); return; } q.ok[part] = 1; if (q.ok[0] && q.ok[1]) { W.ev.push({ k: 'both' }); next(W); } }
