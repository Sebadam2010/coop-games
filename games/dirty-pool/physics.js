// Pool physics, made for exactness. Units: metres, seconds; ball mass 1. x along the table, y across, z up, origin in the middle.
// Between hits every ball moves on the exact curve (sliding, then rolling, constant friction); hits are found at their exact moment, not "after a step".
// Only + - * / and sqrt are used, so two PCs that start from the same numbers get exactly the same shot: the game sends the stroke, not the positions.
//   const T = makeTable(1);  const r = simulate(T, { balls: [{ id, x, y }], block: { x, y, c, s } | null }, { dx, dy, v, a, b }, { frames: true })
//   id 0 is the cue ball. shot: direction, speed, a = side spin, b = top (+) or back (-) spin, as part of the radius (-.5 .. .5)
//   r = { t, balls, block, events: [{ t, k, i, j, v, x, y }], pots: [{ id, k, t, up }], scratch, first, frames }
export const R = .036, D = 2 * R, G = 9.81, L = 1.64, W = .82, BL = .2, BW = .056; // ball, table, block (length, width)
const MS = .2, MR = .017, SPIN = 14, SINT = .26, COST = Math.sqrt(1 - SINT * SINT), BM = 16, BI = BM * (BL * BL + BW * BW) / 12, BF = .55 * G; // BM: the block weighs as much as 16 balls
const sq = Math.sqrt;

export function makeTable(size = 1) { // size 1: normal pockets, more is easier
  const mc = 2.02 * D * size, ms = 2.16 * D * size, c = mc / Math.SQRT2, hx = L / 2, hy = W / 2, segs = [], C38 = .788, S38 = .616, C72 = .309, S72 = .951, J = .075;
  const seg = (ax, ay, bx, by, nx, ny, jaw, rail) => { const l = sq((bx - ax) ** 2 + (by - ay) ** 2); segs.push({ ax, ay, bx, by, l, ux: (bx - ax) / l, uy: (by - ay) / l, nx, ny, jaw, rail }); };
  const jaw = (x, y, dx, dy, tx, ty) => { let nx = -dy, ny = dx; if (nx * tx + ny * ty < 0) { nx = -nx; ny = -ny; } seg(x, y, x + dx * J, y + dy * J, nx, ny, true, -1); };
  for (const sy of [1, -1]) for (const sx of [1, -1]) { // long rails: from the side pocket to the corner
    seg(sx * ms / 2, sy * hy, sx * (hx - c), sy * hy, 0, -sy, false, sy > 0 ? 0 : 1);
    jaw(sx * ms / 2, sy * hy, -sx * C72, sy * S72, -sx, 0); jaw(sx * (hx - c), sy * hy, sx * C38, sy * S38, sx, -sy);
    jaw(sx * hx, sy * (hy - c), sx * S38, sy * C38, -sx, sy); }
  for (const sx of [1, -1]) seg(sx * hx, -(hy - c), sx * hx, hy - c, -sx, 0, false, sx > 0 ? 2 : 3);
  const pockets = [], rc = mc * .56, rs = ms * .5; // hole: where a ball falls in. ax, ay: the point to aim at
  for (const sy of [1, -1]) { for (const sx of [-1, 1]) { const mx = sx * (hx - c / 2), my = sy * (hy - c / 2), o = rc * .72 / Math.SQRT2; pockets.push({ x: mx + sx * o, y: my + sy * o, r: rc, mx, my, ax: mx + sx * o * .3, ay: my + sy * o * .3, nx: -sx / Math.SQRT2, ny: -sy / Math.SQRT2, m: mc }); }
    pockets.push({ x: 0, y: sy * (hy + rs * .78), r: rs, mx: 0, my: sy * hy, ax: 0, ay: sy * (hy + .012), nx: 0, ny: -sy, m: ms, side: true }); }
  return { segs, pockets, size };
}

// the four sides of the block, as walls
export function blockSegs(b) { const ex = b.c * BL / 2, ey = b.s * BL / 2, fx = -b.s * BW / 2, fy = b.c * BW / 2, P = [[b.x - ex - fx, b.y - ey - fy], [b.x + ex - fx, b.y + ey - fy], [b.x + ex + fx, b.y + ey + fy], [b.x - ex + fx, b.y - ey + fy]], N = [[b.s, -b.c], [b.c, b.s], [-b.s, b.c], [-b.c, -b.s]];
  return P.map((p, i) => { const q = P[(i + 1) % 4], l = i % 2 ? BW : BL; return { ax: p[0], ay: p[1], bx: q[0], by: q[1], l, ux: (q[0] - p[0]) / l, uy: (q[1] - p[1]) / l, nx: N[i][0], ny: N[i][1], block: true }; }); }
// distance from a point to the block (0 inside) and the way out
export function blockDist(b, x, y) { const dx = x - b.x, dy = y - b.y, u = dx * b.c + dy * b.s, w = -dx * b.s + dy * b.c, qu = Math.max(-BL / 2, Math.min(BL / 2, u)), qw = Math.max(-BW / 2, Math.min(BW / 2, w)); let a = u - qu, e = w - qw, d = sq(a * a + e * e);
  if (d < 1e-9) { const o1 = BL / 2 - Math.abs(u), o2 = BW / 2 - Math.abs(w); if (o1 < o2) { a = u < 0 ? -1 : 1; e = 0; d = -o1; } else { a = 0; e = w < 0 ? -1 : 1; d = -o2; } } else { a /= d; e /= d; } return { d, nx: a * b.c - e * b.s, ny: a * b.s + e * b.c }; }
export const KEEP = 2 * D; // the block stays this far from the middle of a pocket's mouth
const corners = (b) => { const o = []; for (const i of [-1, 1]) for (const j of [-1, 1]) o.push([b.x + b.c * BL / 2 * i - b.s * BW / 2 * j, b.y + b.s * BL / 2 * i + b.c * BW / 2 * j]); return o; };
export function blockOK(T, b, balls, gap = .002) { for (const [x, y] of corners(b)) if (Math.abs(x) > L / 2 - .004 || Math.abs(y) > W / 2 - .004) return false; for (const p of T.pockets) if (blockDist(b, p.mx, p.my).d < KEEP) return false; for (const o of balls) if (blockDist(b, o.x, o.y).d < R + gap) return false; return true; }
// the nearest allowed place for a block that somebody wants at b: pushed out of balls, rails and pocket mouths. null if there is none close by
export function fitBlock(T, b, balls) { const q = { ...b }; for (let k = 0; k < 40; k++) { let moved = false; for (const o of balls) { const e = blockDist(q, o.x, o.y), g = R + .0032 - e.d; if (g > 0) { q.x -= e.nx * g; q.y -= e.ny * g; moved = true; } } for (const p of T.pockets) { const e = blockDist(q, p.mx, p.my), g = KEEP + .001 - e.d; if (g > 0) { q.x -= e.nx * g; q.y -= e.ny * g; moved = true; } }
  let a = 0, c = 0; for (const [x, y] of corners(q)) { const ex = Math.abs(x) - (L / 2 - .005), ey = Math.abs(y) - (W / 2 - .005); if (ex > Math.abs(a)) a = ex * (x > 0 ? 1 : -1); if (ey > Math.abs(c)) c = ey * (y > 0 ? 1 : -1); } if (a || c) { q.x -= a; q.y -= c; moved = true; } if (!moved) return q; } return blockOK(T, q, balls, .001) ? q : null; }

function move(b, h) {
  let t = h; const ux = b.vx - b.wy * R, uy = b.vy + b.wx * R, u = sq(ux * ux + uy * uy);
  if (u > 1e-5) { const ts = u / (3.5 * MS * G), s = ts < t ? ts : t, kx = ux / u, ky = uy / u, ax = -MS * G * kx, ay = -MS * G * ky, q = 2.5 * MS * G / R * s; b.x += b.vx * s + .5 * ax * s * s; b.y += b.vy * s + .5 * ay * s * s; b.vx += ax * s; b.vy += ay * s; b.wx -= q * ky; b.wy += q * kx; t -= s; if (ts <= h) { b.wx = -b.vy / R; b.wy = b.vx / R; } }
  if (t > 0) { const v = sq(b.vx * b.vx + b.vy * b.vy); if (v > 1e-6) { const tr = v / (MR * G), s = tr < t ? tr : t, k = MR * G / v; b.x += b.vx * s * (1 - .5 * k * s); b.y += b.vy * s * (1 - .5 * k * s); const f = tr <= t ? 0 : 1 - k * s; b.vx *= f; b.vy *= f; } else { b.vx = b.vy = 0; } b.wx = -b.vy / R; b.wy = b.vx / R; }
  const z = SPIN * h; b.wz = b.wz > z ? b.wz - z : b.wz < -z ? b.wz + z : 0; if (b.vx === 0 && b.vy === 0 && b.wx === 0 && b.wy === 0) { b.mv = false; b.wz = 0; }
}
function hitBalls(a, b) { let nx = b.x - a.x, ny = b.y - a.y; const d = sq(nx * nx + ny * ny) || 1; nx /= d; ny /= d; const rx = a.vx - b.vx, ry = a.vy - b.vy, vn = rx * nx + ry * ny; if (vn <= 0) return 0;
  const e = vn < .015 ? 0 : .95, J = (1 + e) / 2 * vn, vt = -rx * ny + ry * nx + R * (a.wz + b.wz), vz = R * ((a.wx + b.wx) * ny - (a.wy + b.wy) * nx), s = sq(vt * vt + vz * vz), mu = .01 + .1 / (1 + 1.1 * s + .6 * s * s); let jt = 0, jz = 0; if (s > 1e-9) { const f = Math.min(mu * J, s / 7) / s; jt = -vt * f; jz = -vz * f; }
  const jx = -J * nx - jt * ny, jy = -J * ny + jt * nx, q = 2.5 / R; a.vx += jx; a.vy += jy; b.vx -= jx; b.vy -= jy; for (const o of [a, b]) { o.wx += q * ny * jz; o.wy -= q * nx * jz; o.wz += q * jt; o.mv = true; } return vn; }
// a wall (rail, jaw, block) with normal n towards the ball; the rubber touches the ball a little above its middle. Returns the push on the ball.
function hitWall(b, nx, ny, wvx, wvy, soft) { const vx = b.vx - wvx, vy = b.vy - wvy, vn = -(vx * nx + vy * ny); if (vn <= 0) return null; const e = vn < .02 ? 0 : Math.max(.7, .9 - .035 * vn) * soft, J = (1 + e) * vn, tx = -ny, ty = nx;
  const rn = -R * COST, rz = R * SINT, wt = b.wx * tx + b.wy * ty, wn = b.wx * nx + b.wy * ny; // slip of the touching point: along the wall, and up and down
  const st = vx * tx + vy * ty + (b.wz * rn - wn * rz), cn = -vn + wt * rz, cz = -wt * rn, s2 = cn * SINT + cz * COST, s = sq(st * st + s2 * s2); let jt = 0, j2 = 0; if (s > 1e-9) { const f = Math.min(.17 * J, s / 3.5) / s; jt = -st * f; j2 = -s2 * f; }
  const jn = j2 * SINT, jz = j2 * COST, q = 2.5 / (R * R), fx = (J + jn) * nx + jt * tx, fy = (J + jn) * ny + jt * ty; b.vx += fx; b.vy += fy; const on = -rz * jt, ot = rz * jn - rn * jz; b.wx += q * (on * nx + ot * tx); b.wy += q * (on * ny + ot * ty); b.wz += q * rn * jt; b.mv = true; return { vn, fx, fy }; }

export const strike = (c, s) => { c.vx = s.dx * s.v; c.vy = s.dy * s.v; const q = 2.5 * s.v / R; c.wx = -s.dy * q * s.b; c.wy = s.dx * q * s.b; c.wz = q * s.a; c.mv = true; };
export function simulate(T, st, shot, { frames = false, until = null, max = 24, path = null } = {}) {
  const B = st.balls.map((b) => ({ id: b.id, x: b.x, y: b.y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, mv: false, on: true, up: false })), cue = B.find((b) => b.id === 0), K = st.block ? { ...st.block, vx: 0, vy: 0, w: 0, mv: false } : null, ev = [], pots = [], F = []; let t = 0, first = null, cueUp = false, scratch = false, next = 0, ks = K ? blockSegs(K) : [], n = B.length;
  strike(cue, shot); const snap = () => { F.push({ t, b: B.map((b) => b.on ? [b.x, b.y, b.wx, b.wy, b.wz] : null), k: K ? [K.x, K.y, K.c, K.s] : null }); next = t + 1 / 60; }; if (frames) snap(); if (path) path.start(B);
  for (let guard = 0; guard < 40000 && t < max; guard++) {
    let vm = K?.mv ? .5 : 0, any = !!K?.mv; for (const b of B) if (b.on && b.mv) { any = true; const v = b.vx * b.vx + b.vy * b.vy; if (v > vm) vm = v; } if (!any) break; vm = sq(vm); let left = vm > 1.6 ? .008 / vm : .005; const h0 = left;
    for (let k = 0; k < 300 && left > 0; k++) { let best = left, kind = 0, A = null, C = null, nx = 0, ny = 0;
      for (let i = 0; i < n; i++) { const a = B[i]; if (!a.on) continue;
        for (let j = i + 1; j < n; j++) { const b = B[j]; if (!b.on || !(a.mv || b.mv)) continue; const dx = b.x - a.x, dy = b.y - a.y; if (dx > .12 || dx < -.12 || dy > .12 || dy < -.12) continue; const wx = b.vx - a.vx, wy = b.vy - a.vy, bb = dx * wx + dy * wy; if (bb > -1e-8) continue; const c = dx * dx + dy * dy - D * D; let q; if (c <= 0) q = 0; else { const aa = wx * wx + wy * wy, d = bb * bb - aa * c; if (d < 0) continue; q = (-bb - sq(d)) / aa; } if (q < best) { best = q; kind = 1; A = a; C = b; } }
        const near = a.x > L / 2 - .07 || a.x < -L / 2 + .07 || a.y > W / 2 - .07 || a.y < -W / 2 + .07;
        const walls = (S, wx, wy) => { const vx = a.vx - wx, vy = a.vy - wy; if (vx * vx + vy * vy < 1e-14) return; for (const s of S) { const px = a.x - s.ax, py = a.y - s.ay, dn = px * s.nx + py * s.ny, vn = vx * s.nx + vy * s.ny; if (vn < -1e-8 && dn > -R * .6) { const q = dn <= R ? 0 : (dn - R) / -vn; if (q < best) { const u = (px + vx * q) * s.ux + (py + vy * q) * s.uy; if (u >= 0 && u <= s.l) { best = q; kind = s.block ? 3 : 2; A = a; C = s; nx = s.nx; ny = s.ny; continue; } } }
          for (let e = 0; e < 2; e++) { const ex = a.x - (e ? s.bx : s.ax), ey = a.y - (e ? s.by : s.ay), bb = ex * vx + ey * vy; if (bb > -1e-8) continue; const c = ex * ex + ey * ey - R * R, aa = vx * vx + vy * vy; let q; if (c <= 0) q = 0; else { const d = bb * bb - aa * c; if (d < 0) continue; q = (-bb - sq(d)) / aa; } if (q < best) { best = q; kind = s.block ? 3 : 2; A = a; C = s; const mx = ex + vx * q, my = ey + vy * q, l = sq(mx * mx + my * my) || 1; nx = mx / l; ny = my / l; } } } };
        if (a.mv && near) walls(T.segs, 0, 0); if (K && (a.mv || K.mv) && (a.x - K.x) ** 2 + (a.y - K.y) ** 2 < .034) walls(ks, K.vx, K.vy); }
      if (best < 0) best = 0; for (const b of B) if (b.on && b.mv) move(b, best); left -= best;
      if (K?.mv && best > 0) { const v = sq(K.vx * K.vx + K.vy * K.vy), f = Math.max(0, v - BF * best) / (v || 1), wf = BF * 9 * best; K.vx *= f; K.vy *= f; K.w = Math.abs(K.w) <= wf ? 0 : K.w - (K.w > 0 ? wf : -wf); const a = K.w * best, c = K.c - K.s * a, s = K.s + K.c * a, l = sq(c * c + s * s), q = { ...K, x: K.x + K.vx * best, y: K.y + K.vy * best, c: c / l, s: s / l }; if (blockOK(T, q, [])) Object.assign(K, q); else K.vx = K.vy = K.w = 0; if (K.vx === 0 && K.vy === 0 && K.w === 0) K.mv = false; ks = blockSegs(K); }
      if (!kind) break; const T0 = t + h0 - left;
      if (kind === 1) { if (!first && (A === cue || C === cue)) { first = (A === cue ? C : A).id; if (path) path.first(A === cue ? A : C, A === cue ? C : A, T0); } const v = hitBalls(A, C); if (v > .01) ev.push({ t: T0, k: 'bb', i: A.id, j: C.id, v, x: (A.x + C.x) / 2, y: (A.y + C.y) / 2 }); if (path) path.after(A, C, T0); }
      else { const ox = A.vx, oy = A.vy, sp = sq(ox * ox + oy * oy); let r; if (kind === 3) { const px = A.x - nx * R - K.x, py = A.y - ny * R - K.y; r = hitWall(A, nx, ny, K.vx - K.w * py, K.vy + K.w * px, .98); if (r) { K.vx -= r.fx / BM; K.vy -= r.fy / BM; K.w -= (px * r.fy - py * r.fx) / BI; K.mv = true; } } else r = hitWall(A, nx, ny, 0, 0, C.jaw ? .82 : 1);
        if (r) { const ax = A.x - (C.ax ?? 0), ay = A.y - (C.ay ?? 0), u = kind === 2 && !C.jaw ? ax * C.ux + ay * C.uy : 1, real = kind === 3 ? r.vn > .06 : !C.jaw && r.vn > .07 && r.vn > .1 * sp && u > D * .8 && u < C.l - D * .8; if (real) { A.up = true; if (A === cue && !first) cueUp = true; } if (r.vn > .01) ev.push({ t: T0, k: kind === 3 ? 'block' : C.jaw ? 'jaw' : 'rail', i: A.id, v: r.vn, x: A.x, y: A.y, up: real }); if (path) path.wall(A, kind === 3, real, T0); } } }
    t += h0; for (const b of B) if (b.on && b.mv && (b.x > L / 2 - .06 || b.x < -L / 2 + .06 || b.y > W / 2 - .04 || b.y < -W / 2 + .04)) { let k = -1; T.pockets.forEach((p, i) => { if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 < p.r * p.r) k = i; }); if (k < 0 && (Math.abs(b.x) > L / 2 + .02 || Math.abs(b.y) > W / 2 + .02)) k = T.pockets.reduce((m, p, i) => (b.x - p.x) ** 2 + (b.y - p.y) ** 2 < (b.x - T.pockets[m].x) ** 2 + (b.y - T.pockets[m].y) ** 2 ? i : m, 0);
      if (k >= 0) { b.on = false; b.mv = false; ev.push({ t, k: 'pot', i: b.id, p: k, v: sq(b.vx * b.vx + b.vy * b.vy), vx: b.vx, vy: b.vy, x: b.x, y: b.y }); if (b === cue) scratch = true; else pots.push({ id: b.id, k, t, up: b.up || cueUp }); } }
    if (frames && t >= next) snap(); if (until && until(B, t, { first, pots, scratch, ev })) break;
  }
  if (frames) snap(); return { t, balls: B.filter((b) => b.on).map((b) => ({ id: b.id, x: b.x, y: b.y })), all: B, block: K ? { x: K.x, y: K.y, c: K.c, s: K.s } : null, events: ev, pots, scratch, first, cueUp, frames: F };
}

// The aiming line, from the very same physics: the cue ball up to its first ball, then that ball, up to `len` metres and one bounce. Returns points for drawing.
export function aimLine(T, st, shot, len = .5) {
  const cue = [], obj = [], after = []; let c = null, o = null, lo = 0, hit = null, bounces = 0, cueB = 0, lc = 0, done = false, up = false, blockHit = false, lx, ly; const add = (a, b) => { const p = a[a.length - 1]; if (!p || (p[0] - b.x) ** 2 + (p[1] - b.y) ** 2 > 1e-5) a.push([b.x, b.y]); };
  const r = simulate(T, { balls: st.balls, block: st.block }, shot, { max: 7, path: { start(B) { c = B.find((b) => b.id === 0); cue.push([c.x, c.y]); }, first(a, b) { cue.push([a.x, a.y]); hit = [a.x, a.y]; o = b; obj.push([b.x, b.y]); after.push([a.x, a.y]); lx = b.x; ly = b.y; }, after(a, b) { if (o && obj.length > 1 && (a === o || b === o)) { obj.push([o.x, o.y]); done = true; } }, wall(a, blk, real) { if (a === o && !done) { obj.push([a.x, a.y]); if (++bounces > 1) done = true; if (real) up = true; if (blk) blockHit = true; } else if (a === c && !o) { cue.push([a.x, a.y]); if (real) up = true; if (blk) blockHit = true; if (++cueB > 1) done = true; } } },
    until(B) { if (done) return true; if (!o) { add(cue, c); return !c.on || !c.mv; } add(obj, o); lo += sq((o.x - lx) ** 2 + (o.y - ly) ** 2); lx = o.x; ly = o.y; if (c.on && lc < .13) { const p = after[after.length - 1]; add(after, c); const q = after[after.length - 1]; lc += sq((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2); } return lo >= len || !o.on || !o.mv; } });
  return { cue, hit, obj, after, id: o?.id ?? null, up, blockHit, pot: o && !o.on };
}
