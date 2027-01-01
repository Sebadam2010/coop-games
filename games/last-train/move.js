// The runner. Pure: no DOM, no three.js. x = right, y = up, d = metres along the course. yaw 0 looks along +d, positive turns left.
// Velocity is relative to what the runner stands on (cv = speed of the train under the feet, 0 elsewhere).
//   const p = runner({x,y,d,yaw});  step(p, {f,s,yaw,jump,slide}, H, world)   120 times a second; p.ev collects what happened
export const H = 1 / 120;
export const K = { r: .32, tall: 1.78, low: .85, run: 9.6, flow: 3.6, max: 19, jump: 7.9, gUp: 17.5, gDn: 25, coyote: .16, buffer: .2, step: .46, vault: 1.4, reach: 3.35, wallT: 1.75, climb: 8.8 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const topAt = (b, d) => b.s == null ? b.y1 : b.y1 + (b.s - b.y1) * clamp((d - b.d0) / (b.d1 - b.d0), 0, 1);

export class World {
  constructor(boxes) { this.boxes = boxes; this.dyn = []; this.g = new Map(); for (const b of boxes) for (let k = Math.floor((b.d0 - 1) / 8); k <= Math.floor((b.d1 + 1) / 8); k++) { if (!this.g.has(k)) this.g.set(k, []); this.g.get(k).push(b); } this.cvNow = 0; }
  near(d) { const a = this.g.get(Math.floor(d / 8)) || [], o = []; for (const b of a) if (!b.off) o.push(b); for (const b of this.dyn) if (d > b.d0 - 2 && d < b.d1 + 2) o.push(b); return o; }
  // the train: boxes given relative to its front; F = where its front is, v = its speed
  train(F, v) { for (const b of this.dyn) { b.d0 = F + b.r0; b.d1 = F + b.r1; b.cv = v; } this.cvNow = v; this.F = F; }
}
export const runner = (o = {}) => ({ x: 0, y: 1, d: 0, vx: 0, vy: 0, vd: 0, cv: 0, yaw: 0, mode: 'air', on: false, flow: 0, co: 0, buf: 0, jheld: false, sCd: 0, sT: 0, wT: 0, side: 0, wall: null, last: null, lastT: 0, wco: 0, airT: 0, peak: 1, c: null, ev: [], safe: null, sTick: 0, reach: K.reach, wallT: K.wallT, ph: 0, ...o });
export const speed = (p) => Math.hypot(p.vx, p.vd);
const set = (p, a, s) => { p.vx = -Math.sin(a) * s; p.vd = Math.cos(a) * s; }, dirOf = (p) => Math.atan2(-p.vx, p.vd);
const flow = (p, k) => { p.flow = Math.min(1, p.flow + k); };
const inX = (b, x, m) => x > b.x0 - m && x < b.x1 + m, inD = (b, d, m) => d > b.d0 - m && d < b.d1 + m;
const clear = (bs, x, y0, y1, d, skip, m = K.r - .06) => { for (const b of bs) if (b !== skip && inX(b, x, m) && inD(b, d, m) && y0 < topAt(b, d) - .02 && y1 > b.y0) return false; return true; };

export function step(p, i, dt, w) {
  const bs = w.near(p.d), sp0 = speed(p); p.yaw = i.yaw; p.airT += dt; p.sCd -= dt; p.lastT -= dt; p.wco -= dt; p.co -= dt;
  if (i.jump && !p.jheld) p.buf = K.buffer; else p.buf -= dt; p.jheld = i.jump;
  let wl = Math.hypot(i.f, i.s), wish = null; if (wl > .1) wish = i.yaw + Math.atan2(-i.s, i.f);
  const back = i.f < -.1, cap = (K.run + K.flow * p.flow + (p.help || 0)) * (back ? .6 : 1); p.flow = Math.max(0, p.flow - dt * (sp0 < 5 ? .5 : .045));
  const h = () => (p.mode === 'slide' ? K.low : K.tall);

  // --- going over and up things: a move of its own, the speed is kept
  if (p.mode === 'vault' || p.mode === 'climb') {
    const c = p.c; c.t += dt; if (c.b.cv) p.d += c.b.cv * dt;
    if (p.mode === 'vault') { p.x += p.vx * dt; p.d += p.vd * dt; p.y = Math.min(c.top, p.y + Math.max(6, c.h / .13) * dt); if (wish !== null) turn(p, wish, 4 * dt); const over = !inX(c.b, p.x, K.r) || !inD(c.b, p.d, K.r); p.ph += sp0 * dt;
      if (p.y >= c.top && (over || c.t > .17 && c.long)) { p.mode = 'air'; p.on = false; p.vy = c.long ? 0 : .8; p.co = K.coyote; p.airT = 0; p.peak = p.y; if (c.long) ground(p, bs, w); } return; }
    p.y += K.climb * (c.t < .06 ? .5 : 1) * dt; if (p.y >= c.top) { p.y = c.top; const keep = Math.max(c.keep * .95, 6.5); let a = Math.atan2(c.nx, -c.nd); if (wish !== null) a += clamp(wrap(wish - a), -1.1, 1.1); set(p, a, keep); p.x -= c.nx * .06; p.d -= c.nd * .06; p.mode = 'run'; p.on = true; p.vy = 0; p.b = c.b; if (c.b.cv) p.cv = c.b.cv; flow(p, .08); p.ev.push({ k: 'up' }); if (p.buf > 0) jump(p, 0); }
    return;
  }

  // --- wall run
  if (p.mode === 'wall') {
    const W = p.wall, b = W.b; p.wT += dt; p.cv = b.cv || 0; let s = W.ax === 'x' ? p.vd : p.vx; const dir = Math.sign(s) || 1; s = dir * Math.min(K.max, Math.max(Math.abs(s), Math.min(cap + .6, Math.abs(s) + 5 * dt)));
    p.vy -= (p.vy > 0 ? 6.5 : 4.6) * dt; if (W.ax === 'x') { p.vd = s; p.vx = 0; p.x += (W.at + W.n * (K.r + .1) - p.x) * Math.min(1, 14 * dt); } else { p.vx = s; p.vd = 0; p.d += (W.at + W.n * (K.r + .1) - p.d) * Math.min(1, 14 * dt); }
    p.ph += Math.abs(s) * dt; const face = W.ax === 'x' ? inD(b, p.d, .1) : inX(b, p.x, .1), high = p.y + .9 < topAt(b, p.d) && p.y + 1.1 > b.y0;
    if (p.buf > 0) return leap(p, i, W);
    if (!face || !high || p.wT > p.wallT || i.f < .1) { p.mode = 'air'; p.last = W; p.lastT = .7; p.wco = .22; p.airT = 0; p.peak = p.y; if (!face || !high) p.vy = Math.max(p.vy, 2.6); p.ev.push({ k: 'off' }); } // the end of a wall gives a small lift
  } else if (p.on) {
    if (p.b?.cv) p.cv = p.b.cv;
    const slope = p.b?.s != null ? (p.b.s - p.b.y1) / (p.b.d1 - p.b.d0) : 0; let s = sp0;
    if (p.mode === 'slide') {
      p.sT += dt; if (wish !== null && s > .5) turn(p, wish, 2.6 * dt); s = Math.max(0, s - (p.sT < .45 ? .6 : 3.4) * dt); if (slope) s = clamp(s - slope * 26 * dt * Math.cos(dirOf(p)), 0, K.max);
      const room = clear(bs, p.x, p.y + .5, p.y + K.tall, p.d, p.b); if (!room) s = Math.max(s, 5.5); set(p, s > .3 ? dirOf(p) : i.yaw, s); if (room && (!i.slide || s < 4)) { p.mode = 'run'; p.sCd = .35; }
    } else if (wish !== null) {
      const a = s > .4 ? Math.abs(wrap(wish - dirOf(p))) : 0; if (a > 2) { s = Math.max(0, s - 42 * dt); set(p, dirOf(p), s); if (s < .5) set(p, wish, .6); }
      else { if (s < .4) set(p, wish, s = .4); turn(p, wish, (s > 13 ? 8 : 12) * dt); s = s < cap ? Math.min(cap, s + (19 * (1 - s / cap) + 3.4) * dt) : Math.max(cap, s - 1.6 * dt); if (slope < 0) s = Math.min(K.max, s - slope * 5 * dt); set(p, dirOf(p), s); }
    } else { s *= Math.exp(-8 * dt); if (s < .1) s = 0; set(p, s ? dirOf(p) : i.yaw, s); }
    if (i.slide && p.mode === 'run' && sp0 > 4.5 && p.sCd <= 0) slide(p);
    p.ph += s * dt; p.co = K.coyote; if (p.buf > 0) jump(p, slope > 0 ? slope * s * .5 : 0);
  } else {
    if (wish !== null) { let s = sp0; if (s < .4) set(p, wish, s = .4); const a = Math.abs(wrap(wish - dirOf(p))); if (a > 2) { s = Math.max(0, s - 14 * dt); set(p, dirOf(p), s); } else { turn(p, wish, (p.airT < .55 && p.leapt ? .7 : 3.4) * dt); if (s < cap) s = Math.min(cap, s + 7 * dt); set(p, dirOf(p), s); } }
    if (p.buf > 0 && p.co > 0) jump(p, 0); else if (p.buf > 0 && p.wco > 0 && p.last) return leap(p, i, p.last);
    p.vy = Math.max(-30, p.vy - (p.vy > 0 ? (i.jump ? K.gUp : K.gUp * 1.5) : K.gDn) * dt); p.peak = Math.max(p.peak, p.y);
    if (i.f > .1 && p.airT > .04) catchWall(p, bs, i);
  }

  // --- move: sideways, forward, then down
  if (p.mode === 'wall') { if (p.wall.ax === 'x') p.d += (p.vd + p.cv) * dt; else { p.x += p.vx * dt; p.d += p.cv * dt; } p.y += p.vy * dt; block(p, bs, wish, h(), p.wall.ax === 'x' ? 'd' : 'x', p.wall.b); }
  else {
    p.x += p.vx * dt; if (block(p, bs, wish, h(), 'x')) return; p.d += (p.vd + p.cv) * dt; if (block(p, bs, wish, h(), 'd')) return;
    if (p.vy > 0) for (const b of bs) if (inX(b, p.x, .2) && inD(b, p.d, .2) && p.y + h() < b.y0 + .1 && p.y + h() + p.vy * dt > b.y0) p.vy = 0;
    const was = p.y; p.y += p.vy * dt; ground(p, bs, w, was, i);
  }
  if (p.on && (p.sTick -= dt) <= 0 && p.b && p.b.s == null && !p.b.thin && inX(p.b, p.x, -.5) && inD(p.b, p.d, -.7)) { p.sTick = .15; p.safe = { x: p.x, y: p.y, d: p.b.cv ? p.d - w.F : Math.max(p.b.d0 + .8, Math.min(p.d, p.b.d1 - 7.5)), tr: p.b.cv ? 1 : 0 }; /* with a run-up */ }
}
const turn = (p, a, m) => { const c = dirOf(p); set(p, c + clamp(wrap(a - c), -m, m), speed(p)); };
function slide(p) { p.mode = 'slide'; p.sT = 0; p.sCd = .9; const s = speed(p); set(p, dirOf(p), Math.max(s, Math.min(s + 2.6, 15))); flow(p, .1); p.ev.push({ k: 'slide' }); }
function jump(p, up) { const sl = p.mode === 'slide'; p.vy = K.jump + up + (sl ? .4 : 0); if (sl) { set(p, dirOf(p), Math.min(K.max, speed(p) + 1)); p.sCd = .35; } p.on = false; p.mode = 'air'; p.co = p.buf = 0; p.airT = 0; p.peak = p.y; p.b = null; p.leapt = false; p.ev.push({ k: 'jump', sl }); }
// off the wall: away from it, up, and bent towards where the runner looks
function leap(p, i, W) { const s = Math.min(K.max, Math.max(speed(p), 9) + 1.2); let a = W.ax === 'x' ? (Math.sign(p.vd) >= 0 ? 0 : Math.PI) : -Math.sign(p.vx) * Math.PI / 2; const out = Math.atan2(-(W.ax === 'x' ? W.n : 0), W.ax === 'd' ? W.n : 0), side = Math.sign(wrap(out - a)) || 1; a += side * clamp(side * wrap(i.yaw - a), .4, 1.1);
  set(p, a, s); p.vy = K.jump * .96; p.mode = 'air'; p.on = false; p.last = W; p.lastT = .8; p.wco = 0; p.buf = 0; p.airT = 0; p.leapt = true; p.peak = p.y; flow(p, .22); p.ev.push({ k: 'leap', side: W.side }); }
function catchWall(p, bs, i) {
  if (p.vy < -13) return; let best = null;
  for (const b of bs) { if (b.s != null || b.y1 - b.y0 < 1.8 || p.y + 1.2 > b.y1 || p.y + .9 < b.y0) continue;
    const xs = [[b.x1, 1], [b.x0, -1]]; if (b.d1 - b.d0 >= 3 && inD(b, p.d, -.1) && Math.abs(p.vd) > 4.5) for (const [at, n] of xs) { const g = (p.x - at) * n; if (g > -.05 && g < 1.05 && p.vx * n < 3 && (!best || g < best.g)) best = { b, ax: 'x', at, n, g }; }
    const ds = [[b.d1, 1], [b.d0, -1]]; if (b.x1 - b.x0 >= 3 && inX(b, p.x, -.1) && Math.abs(p.vx) > 6 && Math.abs(p.vx) > Math.abs(p.vd) * 1.6) for (const [at, n] of ds) { const g = (p.d - at) * n; if (g > -.05 && g < 1.05 && (!best || g < best.g)) best = { b, ax: 'd', at, n, g }; } }
  if (!best || p.last && p.lastT > 0 && p.last.b === best.b && p.last.n === best.n) return;
  const s = Math.min(K.max, speed(p)), fw = best.ax === 'x' ? Math.sign(p.vd) : Math.sign(p.vx); best.side = best.ax === 'x' ? -best.n * fw : best.n * fw; p.wall = best; p.side = best.side; p.mode = 'wall'; p.wT = 0; p.vy = clamp(p.vy, 2.3, 3.6); p.vx = best.ax === 'x' ? 0 : fw * (s + .5); p.vd = best.ax === 'x' ? fw * (s + .5) : 0; flow(p, .2); p.ev.push({ k: 'wall', side: best.side });
}
// something in the way: step on it, go over it, climb it, or bump into it. true = a move of its own has begun
function block(p, bs, wish, h, ax, skip) {
  for (const b of bs) { if (b === skip || !inX(b, p.x, K.r) || !inD(b, p.d, K.r)) continue; const top = topAt(b, p.d), up = top - p.y; if (up <= .001 || p.y + h <= b.y0) continue;
    if (up <= (p.on ? K.step : .34) && clear(bs, p.x, top + .05, top + h, p.d, b)) { if (p.on || p.vy <= 0) { p.y = top; if (!p.on) ground(p, bs); } continue; }
    if (b === p.b && b.s != null) { p.y = top; continue; }
    const v = ax === 'x' ? p.vx : p.vd, lo = ax === 'x' ? b.x0 : b.d0, hi = ax === 'x' ? b.x1 : b.d1, q = p[ax], n = q < (lo + hi) / 2 ? -1 : 1, s = speed(p), into = -v * n;
    const oq = ax === 'x' ? p.d : p.x, ol = ax === 'x' ? b.d0 : b.x0, oh = ax === 'x' ? b.d1 : b.x1, pen = n < 0 ? q - lo : hi - q; if (pen + K.r > .6 && Math.min(oq - ol, oh - oq) < pen) continue; // only the edge of it touches you from the other side (standing up at the end of a bar): that side pushes you out, never metres sideways
    const nx = ax === 'x' ? n : 0, nd = ax === 'd' ? n : 0, want = wish !== null && (-Math.sin(wish) * -nx + Math.cos(wish) * -nd) > .35, ix = p.x - nx * .3, id = p.d - nd * .3;
    if (b.s == null && want && up <= p.reach && p.vy > -17 && p.mode !== 'slide' && clear(bs, ix, top + .05, top + K.low, id, b)) {
      const go = { b, top, h: up, nx, nd, t: 0, keep: b.y0 - p.y > .7 && p.on ? s * .55 : s }; /* over a bar is slower than under it */ p.cv = b.cv || p.cv * 0; p.wall = null;
      if (up <= K.vault && s > 3) { go.long = (ax === 'x' ? b.x1 - b.x0 : b.d1 - b.d0) > 1.7; p.mode = 'vault'; p.c = go; p.vy = 0; p.on = false; set(p, dirOf(p), Math.min(Math.max(s, Math.min(s + .9, 15)), K.max)); flow(p, .16); p.ev.push({ k: 'vault', h: up }); return true; }
      p[ax] = (n < 0 ? lo : hi) + n * K.r; p.mode = 'climb'; p.c = go; p.on = false; p.vx = p.vd = p.vy = 0; p.ev.push({ k: 'climb', h: up }); return true;
    }
    p[ax] = (n < 0 ? lo : hi) + n * (K.r + .002); if (into > 0) { if (ax === 'x') p.vx = 0; else p.vd = 0; if (into > 6.5 && p.mode !== 'wall') { p.vx *= .5; p.vd *= .5; if (ax === 'x') p.vx = n * 2; else p.vd = n * 2; p.flow *= .4; p.ev.push({ k: 'crash', v: into }); } if (p.mode === 'wall') { p.mode = 'air'; p.last = p.wall; p.lastT = .5; p.wco = .22; } }
  }
  return false;
}
function ground(p, bs, w, was = p.y + .01, i) {
  let g = null, gt = -99; for (const b of bs) if (inX(b, p.x, .2) && inD(b, p.d, .2)) { const t = topAt(b, p.d); if (t <= Math.max(was, p.y) + (p.on ? K.step : .12) && t > gt) { gt = t; g = b; } }
  if (p.on) { if (g && p.y - gt < (p.b?.s != null || g.s != null ? .6 : .3) && p.vy <= 0) { p.y = gt; p.vy = 0; if (g !== p.b) carry(p, g); p.b = g; return; }
    p.on = false; if (p.b?.s != null) p.vy = Math.max(0, (p.b.s - p.b.y1) / (p.b.d1 - p.b.d0) * p.vd); p.airT = 0; p.peak = p.y; p.b = null; if (p.mode === 'slide') p.mode = 'air'; else p.mode = 'air'; return; }
  if (g && p.vy <= 0 && p.y <= gt + .001) { const fall = p.peak - gt, v = -p.vy; p.y = gt; p.vy = 0; p.on = true; p.mode = 'run'; p.last = null; p.wco = 0; carry(p, g); p.b = g;
    const s = speed(p); if (i?.slide && s > 4.5) { p.sCd = 0; slide(p); } else if (fall > 4.2) set(p, dirOf(p), s * .82); if (g.s != null && g.s < g.y1) set(p, dirOf(p), Math.min(K.max, speed(p) + Math.min(2, v * .12))); if (p.airT > .12) p.ev.push({ k: 'land', v, fall }); p.airT = 0; }
}
function carry(p, b) { const c = b.cv || 0; if (c === p.cv) return; const s = speed(p); p.vd += p.cv - c; p.cv = c; if (c > 0) set(p, 0, clamp(speed(p), Math.min(s, 8), 11)); }
// back on your feet beside a place where somebody stood
export function place(p, at, yaw = 0, F = 0) { Object.assign(p, runner({ reach: p.reach, wallT: p.wallT }), { x: at.x, y: at.y + .05, d: at.tr ? at.d + F : at.d, yaw, flow: .2, safe: at, mode: 'air', ev: [] }); set(p, yaw, 7); return p; }
