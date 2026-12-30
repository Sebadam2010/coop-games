// SWEEP! rules, no DOM. One honest sum moves the bath, and the same sum draws the X, the dots and the arrow.
import { HILLS } from './hills.js'; export { HILLS };
export const DT = 1 / 60, G = .45, F = .85, A = F - G;                 // slope pull, ice drag, what is left on a straight run
export const P = { slick: .28, lean: .85, puff: 55, rub0: .35, fill: 3.4, burst: 10, sling: 20, slingT: .55, range: 11, pickR: 10.5, grabT: .55, ahead: [1.6, 8], side: 3.6, brush: 1.3, minL: 3.2, hide: 1.3 };
export const THINGS = { cow: { n: 'cow', cost: 18, h: 1.5 }, goose: { n: 'goose', cost: 7, h: 1.25 }, cat: { n: 'cat', cost: 6, h: 1.15 }, dog: { n: 'dog', cost: 8, h: .8 }, penguin: { n: 'penguin', cost: 5, h: 1.1 }, snowman: { n: 'snowman', cost: 9, h: 1.5 }, shoe: { n: 'giant shoe', cost: 11, h: 1.5 }, robot: { n: 'robot', cost: 14, h: 1.7 }, toilet: { n: 'gold toilet', cost: 15, h: 1.35 }, sofa: { n: 'sofa', cost: 13, h: 1.05 }, jukebox: { n: 'jukebox', cost: 20, h: 1.8 }, piano: { n: 'piano', cost: 24, h: 1.7 }, car: { n: 'car', cost: 30, h: 1.4 }, heli: { n: 'helicopter', cost: 22, h: 1.7 }, whale: { n: 'whale', cost: 42, h: 2.1 } };
export const a = (k) => (/^[aeiou]/.test(THINGS[k].n) ? 'an ' : 'a ') + THINGS[k].n;
export const MODE = { relaxed: { ts: .7, puff: 1.5, r: 3.5, again: 60, shoves: 3 }, normal: { ts: .85, puff: 1, r: 1, again: 28, shoves: 1 }, nasty: { ts: 1, puff: .85, r: -.5, again: 24, shoves: 1 } };
// Relaxed is wider: a bigger circle, a ramp across the whole hill, and a fence at the bottom that stops the bath.
export function setMode(m) { for (const H of HILLS) { H.c.r0 ??= H.c.r; H.c.r = H.c.r0 + MODE[m].r; H.safe = m === 'relaxed'; H.near = null; if (H.ramp) { H.ramp0 ??= { ...H.ramp }; H.ramp = H.safe ? { ...H.ramp0, x: (H.x0 + H.x1) / 2, w: H.x1 - H.x0 } : { ...H.ramp0 }; } } }
const C = .5, NX = 200, X0 = -50, NY = 340, Y0 = -8;                                                  // paint grid
export class Paint {
  constructor(list) { this.g = new Uint8Array(NX * NY); this.co = new Uint8Array(32 * 50); this.list = []; this.v = 0; this.box = null; for (const s of list || []) this.dab(...s); }
  dab(x, d, s) { this.list.push([x, d, s]); { const a = (x - X0) / 4 | 0, b = (d - Y0) / 4 | 0; for (let j = Math.max(0, b - 2); j <= b + 2; j++) for (let i = Math.max(0, a - 2); i <= a + 2; i++) this.co[j * 32 + i] = 1; } const r = P.brush, v = Math.round(s * 255); for (let j = Math.max(0, Math.floor((d - r - Y0) / C)); j <= Math.min(NY - 1, (d + r - Y0) / C); j++) for (let i = Math.max(0, Math.floor((x - r - X0) / C)); i <= Math.min(NX - 1, (x + r - X0) / C); i++) { const dx = X0 + (i + .5) * C - x, dd = Y0 + (j + .5) * C - d; if (dx * dx + dd * dd <= r * r) { const k = j * NX + i; if (this.g[k] < v) this.g[k] = v; } } this.v++; }
  at(x, d) { const i = Math.floor((x - X0) / C), j = Math.floor((d - Y0) / C); return i < 0 || j < 0 || i >= NX || j >= NY ? 0 : this.g[j * NX + i] / 255; }
}
// Coarse map of where something solid is near, so that the sum stays fast.
function solid(H) { if (H.near) return H.near; const n = new Uint8Array(64 * 90); for (let j = 0; j < 90; j++) for (let i = 0; i < 64; i++) { const x = X0 + i * 2 + 1, d = Y0 + j * 2 + 1, m = BR + 2.2; let q = H.trees.some((t) => Math.hypot(t[0] - x, t[1] - d) < m + .75) || H.posts.some((t) => Math.hypot(t[0] - x, t[1] - d) < m + .3) || H.barns.some((b) => Math.abs(b.x - x) < b.w / 2 + m && Math.abs(b.d - d) < b.h / 2 + m); for (const w of [...H.walls, ...H.fences.map((f) => [...f, .3])]) { const [a, b] = near(x, d, w); q ||= Math.hypot(a - x, b - d) < m + w[4]; } if (H.ramp && Math.abs(d - H.ramp.d) < 4) q = true; if (H.gap && d > H.gap[0] - 3 && d < H.gap[1] + 3) q = true; n[j * 64 + i] = q ? 1 : 0; } return H.near = n; }
export const GRID = { C, NX, NY, X0, Y0 };
// One slide. S is plain data (it travels to the other PC as it is); ground = paint + hill, shared by all copies.
export function newSlide(hill, cargo = [], mode = 'normal') { const H = HILLS[hill]; return { t: 0, x: 0, d: 0, vx: 0, vd: 0, rope: null, sl: -9, bt: -9, bh: [0, 1], lean: 0, air: 0, airT: 0, on: cargo.map((k) => ({ k })), things: H.things.map(([k, x, d]) => ({ k, x, d, vx: 0, vd: 0, s: 0 })), tea: H.tea.map(([x, d]) => ({ x, d, s: 0 })), fences: H.fences.map(() => 0), hit: -9, cool: 0, done: '' }; }
export const clone = (S) => ({ ...S, rope: S.rope && { ...S.rope }, on: S.on.slice(), things: S.things.map((t) => ({ ...t })), tea: S.tea.map((t) => ({ ...t })), fences: S.fences.slice() });
export const speed = (S) => Math.hypot(S.vx, S.vd), vFor = (m) => Math.sqrt(2 * A * Math.max(0, m)), metres = (v) => v * v / 2 / A;
export const shove = (S, ang, m) => { const v = vFor(m); S.vx = Math.sin(ang) * v; S.vd = Math.cos(ang) * v; S.done = ''; };
const leanMax = (n) => [99, 17, 14, 12, 10.5, 9.5, 8.8][n] ?? 8.2;
function bounce(S, nx, nd, H, ev, e = .62) { const vn = S.vx * nx + S.vd * nd; if (vn >= 0) return; S.vx -= (1 + e) * vn * nx; S.vd -= (1 + e) * vn * nd; if (S.t - S.hit > .25) { ev?.push({ e: 'bump', x: S.x, d: S.d, v: -vn }); if (-vn > 3.6 && S.on.length) dropTop(S, ev, 'bump'); } S.hit = S.t; if (S.rope) { S.rope = null; ev?.push({ e: 'snap' }); } }
function dropTop(S, ev, why) { const o = S.on.pop(); if (!o) return; const v = speed(S) || 1; S.things.push({ k: o.k, x: S.x, d: S.d, vx: S.vx * 1.05 + (Math.sign(S.lean) || 1) * S.vd / v * 1.2, vd: S.vd * 1.05 - (Math.sign(S.lean) || 1) * S.vx / v * 1.2, s: 3, own: 1 }); S.lean = 0; ev?.push({ e: 'off', k: o.k, why, x: S.x, d: S.d }); }
const near = (px, pd, w) => { const ux = w[2] - w[0], ud = w[3] - w[1], L = ux * ux + ud * ud, k = L ? Math.max(0, Math.min(1, ((px - w[0]) * ux + (pd - w[1]) * ud) / L)) : 0; return [w[0] + ux * k, w[1] + ud * k]; };
export const BR = 1.05; // bath radius
export function step(S, H, paint, ev, dt = DT) {
  if (S.done) return; S.t += dt; if (S.cool > 0) S.cool -= dt;
  let v = Math.hypot(S.vx, S.vd); const px = S.x, pd = S.d;
  if (S.air > 0) { S.air -= dt; if (S.air <= 0) { S.air = 0; ev?.push({ e: 'land', x: S.x, d: S.d, v }); } }
  else if (v > 1e-4) {
    const hx = S.vx / v, hd = S.vd / v, any = paint.co[((S.d - Y0) / 4 | 0) * 32 + ((S.x - X0) / 4 | 0)], c = !any ? 0 : (paint.at(S.x, S.d) * 2 + paint.at(S.x + hd * .6, S.d - hx * .6) + paint.at(S.x - hd * .6, S.d + hx * .6)) / 4; S.c = c;
    let side = 0; if (any && !S.rope?.taut) for (let f = 1; f < 4; f++) for (let w = 1.2; w < 3; w++) side += paint.at(S.x + hx * f + hd * w, S.d + hd * f - hx * w) - paint.at(S.x + hx * f - hd * w, S.d + hd * f + hx * w); side = Math.max(-1, Math.min(1, side / 3)) * Math.min(P.lean, v * .25);
    S.vd += G * dt; const drag = (F - c * P.slick) * dt; v = Math.hypot(S.vx, S.vd); const k = Math.max(0, v - drag) / v; S.vx = S.vx * k + hd * side * dt; S.vd = S.vd * k - hx * side * dt; v = Math.hypot(S.vx, S.vd); }
  S.x += S.vx * dt; S.d += S.vd * dt;
  // rope: takes up slack until the bath is closest, then an exact circle
  if (S.rope && !S.air) { const R = S.rope, dx = S.x - R.x, dd = S.d - R.d, L = Math.hypot(dx, dd); if (L <= R.L && !(L < P.minL && S.vx * dx + S.vd * dd < 0)) R.L = L; else { const nx = dx / L, nd = dd / L, vr = S.vx * nx + S.vd * nd; let tx = -nd, td = nx, vt = S.vx * tx + S.vd * td; if (!R.taut) { R.taut = 1; R.t0 = S.t; R.dir = Math.sign(vt) || 1; const keep = L < P.minL ? 1 : .6; vt = R.dir * Math.sqrt(vt * vt + keep * vr * vr); R.L = Math.max(L, P.minL * .8); ev?.push({ e: 'taut', v: Math.abs(vt) }); } S.x = R.x + nx * R.L; S.d = R.d + nd * R.L; S.vx = tx * vt; S.vd = td * vt; if (Math.sign(vt) !== R.dir && Math.abs(vt) > .05) { R.dir = Math.sign(vt); } } v = Math.hypot(S.vx, S.vd); if (R.taut && (v < .5 || S.t - R.t0 > 16)) letGo(S, ev); }
  const tl = S.rope?.taut ? v * v / S.rope.L / leanMax(S.on.length) * -S.rope.dir : 0; S.lean += (tl - S.lean) * Math.min(1, dt * 1.5); if (Math.abs(S.lean) > 1 && S.on.length) { S.lean = Math.sign(S.lean); dropTop(S, ev, 'swing'); }
  // solid things
  const cx0 = H.x0 + BR, cx1 = H.x1 - BR; if (S.x < cx0) { S.x = cx0; bounce(S, 1, 0, H, ev); } else if (S.x > cx1) { S.x = cx1; bounce(S, -1, 0, H, ev); }
  if (S.d < -6) { S.d = -6; bounce(S, 0, 1, H, ev); }
  if (!S.air && solid(H)[((S.d - Y0) / 2 | 0) * 64 + ((S.x - X0) / 2 | 0)]) {
    for (const [x, d] of H.trees) circ(S, x, d, .75 + BR, H, ev); for (const [x, d] of H.posts) circ(S, x, d, .3 + BR, H, ev); for (const w of H.walls) { const [x, d] = near(S.x, S.d, w); circ(S, x, d, w[4] + BR, H, ev); }
    for (const b of H.barns) { const x = Math.max(b.x - b.w / 2, Math.min(b.x + b.w / 2, S.x)), d = Math.max(b.d - b.h / 2, Math.min(b.d + b.h / 2, S.d)); circ(S, x, d, BR, H, ev); }
    H.fences.forEach((f, i) => { if (S.fences[i]) return; const [x, d] = near(S.x, S.d, f); if (Math.hypot(S.x - x, S.d - d) < BR + .1) { const pia = S.on.some((o) => o.k === 'piano'); S.fences[i] = S.t || 1; if (!pia) slow(S, 12); ev?.push({ e: 'fence', pia, x, d }); } });
    if (H.ramp) { const r = H.ramp; if (pd < r.d && S.d >= r.d && Math.abs(S.x - r.x) < r.w / 2 && S.vd > 1.2) { S.air = S.airT = Math.max(6.6 / S.vd, 1); if (S.rope) letGo(S, ev); ev?.push({ e: 'fly', x: S.x, d: S.d }); } }
    if (H.gap && !S.air && S.d > H.gap[0] + .3 && S.d < H.gap[1] - .3) { S.done = 'gap'; ev?.push({ e: 'gap' }); return; }
  }
  for (let i = 0; i < S.things.length; i++) { const t = S.things[i];
    if (t.s === 1) { t.f -= dt; if (t.f <= 0) { t.s = 2; S.on.push({ k: t.k }); ev?.push({ e: 'aboard', k: t.k, n: S.on.length }); } }
    else if (t.s === 0 && !S.air) { const dx = t.x - S.x, dd = t.d - S.d; if (dx * dx + dd * dd < 3.2 && v > .4) { const L = Math.hypot(dx, dd) || 1, vn = Math.max(1, S.vx * dx / L + S.vd * dd / L); t.s = 3; t.vx = dx / L * vn * 1.15; t.vd = dd / L * vn * 1.15; t.own = 1; slow(S, THINGS[t.k].cost * .35); ev?.push({ e: 'knock', k: t.k, x: t.x, d: t.d }); } }
    else if (t.s === 3) roll(t, H, dt, ev); }
  if (H.safe && S.d > H.len - 1.8) { S.d = H.len - 1.8; bounce(S, 0, -1, H, ev, .3); }
  if (S.d > H.len) { S.done = 'over'; ev?.push({ e: 'over' }); return; }
  if (!S.air && !S.rope?.taut && Math.hypot(S.vx, S.vd) < .035) { S.rope = null; S.vx = S.vd = 0; S.done = 'stop'; ev?.push({ e: 'stop' }); }
}
// The bath has stopped: things that fell off may still be sliding.
export function settle(S, H, dt = DT, ev) { let n = 0; for (const t of S.things) { if (t.s === 3) { roll(t, H, dt, ev); n++; } else if (t.s === 1) { t.s = 2; S.on.push({ k: t.k }); } } return n; }
function circ(S, x, d, r, H, ev) { const dx = S.x - x, dd = S.d - d, q = dx * dx + dd * dd; if (q < r * r) { const L = Math.sqrt(q) || .01; S.x = x + dx / L * r; S.d = d + dd / L * r; bounce(S, dx / L, dd / L, H, ev); } }
function roll(t, H, dt, ev) { let v = Math.hypot(t.vx, t.vd); if (v < .04) { t.vx = t.vd = 0; t.s = t.d > H.len ? 4 : 5; return; } t.vd += G * dt; v = Math.hypot(t.vx, t.vd); const k = Math.max(0, v - (F + .12) * dt) / v; t.vx *= k; t.vd *= k; t.x += t.vx * dt; t.d += t.vd * dt; if (t.x < H.x0 + .8 || t.x > H.x1 - .8) { t.x = Math.max(H.x0 + .8, Math.min(H.x1 - .8, t.x)); t.vx *= -.6; } for (const w of H.walls) { const [x, d] = near(t.x, t.d, w); push(t, x, d, w[4] + .8); } for (const [x, d] of H.trees) push(t, x, d, 1.5); for (const b of H.barns) push(t, Math.max(b.x - b.w / 2, Math.min(b.x + b.w / 2, t.x)), Math.max(b.d - b.h / 2, Math.min(b.d + b.h / 2, t.d)), .8); if (H.gap && t.d > H.gap[0] && t.d < H.gap[1]) { t.s = 4; } if (t.d > H.len) { t.s = 4; ev?.push({ e: 'thingover', k: t.k }); } }
function push(t, x, d, r) { const dx = t.x - x, dd = t.d - d, q = dx * dx + dd * dd; if (q >= r * r) return; const L = Math.sqrt(q) || .01, nx = dx / L, nd = dd / L; t.x = x + nx * r; t.d = d + nd * r; const vn = t.vx * nx + t.vd * nd; if (vn < 0) { t.vx -= 1.5 * vn * nx; t.vd -= 1.5 * vn * nd; } }
export function slow(S, m) { const v = speed(S); if (v < 1e-4) return; const n = Math.sqrt(Math.max(0, v * v - 2 * A * m)); S.vx *= n / v; S.vd *= n / v; }
// ---- what the ROPE brother can do
export const canPost = (S, H, i) => { const p = H.posts[i]; return !S.done && !S.air && !S.rope && Math.hypot(p[0] - S.x, p[1] - S.d) <= P.range; };
export function hold(S, H, i, ev) { if (!canPost(S, H, i)) return false; const p = H.posts[i]; S.rope = { i, x: p[0], d: p[1], L: Math.hypot(p[0] - S.x, p[1] - S.d), taut: 0, t0: 0, dir: 1 }; ev?.push({ e: 'hook', i }); return true; }
export function letGo(S, ev) { if (!S.rope) return; const was = S.rope.taut; S.rope = null; ev?.push({ e: 'free', was }); if (!was) return; S.sl = S.t; if (S.t - S.bt < P.slingT) { S.bt = S.sl = -9; gain(S, P.sling - P.burst, S.bh); ev?.push({ e: 'sling' }); } }
export const canGrab = (S, i) => { const t = S.things[i]; return !!t && !S.done && S.cool <= 0 && (t.s === 0 || t.s === 3 || t.s === 5) && S.t > .3 && Math.hypot(t.x - S.x, t.d - S.d) <= P.pickR; };
export const canTea = (S, i) => { const t = S.tea[i]; return !!t && !S.done && !t.s && Math.hypot(t.x - S.x, t.d - S.d) <= P.pickR; };
export function grab(S, i, ev) { if (!canGrab(S, i)) return false; const t = S.things[i]; t.s = 1; t.f = P.grabT; t.own = 1; S.cool = .35; const c = THINGS[t.k].cost; slow(S, c); ev?.push({ e: 'grab', i, k: t.k, c, x: t.x, d: t.d }); return true; }
export function drink(S, i, ev) { if (!canTea(S, i)) return false; S.tea[i].s = 1; ev?.push({ e: 'tea', i, x: S.tea[i].x, d: S.tea[i].d }); return true; }
// ---- the BROOM brother's strong move: a push worth so many metres, towards his broom (up to 35 degrees off)
function gain(S, m, h) { const v = speed(S); let ux = h[0], ud = h[1]; if (S.rope?.taut || v < .01) { ux = S.vx / (v || 1); ud = S.vd / (v || 1); } const q = S.vx * ux + S.vd * ud, k = -q + Math.sqrt(q * q + 2 * A * m); S.vx += ux * k; S.vd += ud * k; }
export function burst(S, tx, td, ev, late = 0) { if (S.done || S.air || speed(S) < .02) return false; const h = Math.atan2(S.vx, S.vd); let w = Math.atan2(tx - S.x, td - S.d) - h; w = Math.atan2(Math.sin(w), Math.cos(w)); w = h + Math.max(-.62, Math.min(.62, w)); S.bh = [Math.sin(w), Math.cos(w)]; const sling = S.t - S.sl < P.slingT + late; gain(S, sling ? P.sling : P.burst, S.bh); if (sling) { S.sl = -9; ev?.push({ e: 'burst', x: S.x, d: S.d }, { e: 'sling' }); } else { S.bt = S.t; ev?.push({ e: 'burst', x: S.x, d: S.d }); } return true; }
// Where will it stop if nobody does anything more? (rope: if he lets go now.) dots: the way there.
export function predict(S0, H, paint, { grabI = -1, max = 45, dots = 0 } = {}) { const S = clone(S0); if (S.rope) S.rope = null; if (grabI >= 0) grab(S, grabI); const out = []; let n = 0; const N = max / DT; while (!S.done && n < N) { step(S, H, paint, null); if (dots && n % dots === 0) out.push([S.x, S.d, S.air > 0 ? 1 : 0]); n++; } return { x: S.x, d: S.d, done: S.done || 'stop', dots: out, t: n * DT, S }; }
export const inCircle = (H, x, d, extra = 0) => Math.hypot(x - H.c.x, d - H.c.d) <= H.c.r + extra;
// What is yours when everything has stopped.
export function haul(S, H, extra = 0) { const ok = S.done === 'stop' && inCircle(H, S.x, S.d, extra), ice = S.things.filter((t) => t.own && (t.s === 5 || t.s === 3) && inCircle(H, t.x, t.d, extra)).map((t) => t.k); return { ok, mid: ok && Math.hypot(S.x - H.c.x, S.d - H.c.d) < 2.2, on: S.on.map((o) => o.k), ice, off: Math.hypot(S.x - H.c.x, S.d - H.c.d) - H.c.r - extra }; }
// The broom's own store: metres of stripe and the burst.
export class Broom { constructor(m = 'normal') { this.max = P.puff * MODE[m].puff; this.puff = this.max; this.b = .5; this.last = null; this.rub = 0; }
  // returns dabs to paint
  sweep(x, d, on, rub, dt) { if (!on || this.puff <= 0) { this.last = null; return []; } const s = P.rub0 + (1 - P.rub0) * rub, l = this.last; let m = l ? Math.hypot(x - l[0], d - l[1]) : 0; this.puff = Math.max(0, this.puff - Math.max(l ? m : 0, dt * 1.6)); this.b = Math.min(1, this.b + s * dt / P.fill); if (l && m < .3) return []; const out = [], n = l ? Math.min(12, Math.ceil(m / .5)) : 1; for (let i = 1; i <= n; i++) out.push([+(l ? l[0] + (x - l[0]) * i / n : x).toFixed(2), +(l ? l[1] + (d - l[1]) * i / n : d).toFixed(2), +s.toFixed(2)]); this.last = [x, d]; return out; } }
export const reach = (S, x, d) => { const v = speed(S), hx = v > .05 ? S.vx / v : 0, hd = v > .05 ? S.vd / v : 1, dx = x - S.x, dd = d - S.d; const f = Math.max(P.ahead[0], Math.min(P.ahead[1], dx * hx + dd * hd)), w = Math.max(-P.side, Math.min(P.side, dx * hd - dd * hx)); return [S.x + hx * f + hd * w, S.d + hd * f - hx * w]; };
