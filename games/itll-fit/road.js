// The road and the car. s = metres along the road, x = metres right of the middle. The driver's PC runs this.
import { mulberry } from './pack.js';
export const HALF = 3.6, LANES = [-2.2, 0, 2.2], CARW = .85;
export function makeRoad(seed, trip = 0) { const r = mulberry(seed * 31 + trip * 977 + 5), len = 980 + trip * 90, bends = [], hz = []; let s = 60, side = r() < .5 ? 1 : -1;
  while (s < len - 90) { const l = 38 + r() * 42, R = 34 + r() * 44 - trip * 4; bends.push({ s, l, k: side / R, sharp: R < 45 }); s += l + 22 + r() * 40; side = r() < .68 ? -side : side; }
  // hazards: hole (blocks some lanes), bump (whole road), bridge (high on one side), rock. go = the lane that is good (-1 left, 0 middle, 1 right)
  const kinds = [], nb = 2 + (trip > 0 ? 1 : 0); let n = 0; s = 115; let last = null; const step = () => 40 + r() * 24 - trip * 3; const spots = []; while (s < len - 60) { spots.push(s); s += step(); }
  const bi = new Set(); while (bi.size < nb) { const i = 1 + Math.floor(r() * (spots.length - 2)); if (![...bi].some((j) => Math.abs(j - i) < 3)) bi.add(i); }
  spots.forEach((q, i) => { let k = bi.has(i) ? 'bridge' : r() < .52 ? 'hole' : r() < .55 ? 'rock' : 'bump'; if (k === 'bump' && last === 'bump') k = 'hole'; last = k; const go = k === 'bridge' ? (r() < .5 ? -1 : 1) : Math.floor(r() * 3) - 1; hz.push({ s: q, k, go, id: i }); });
  const low = 5 + (r() < .55 ? 1 : 0); return { len, bends, hz, low, seed, trip }; }
export const curve = (road, s) => { for (const b of road.bends) if (s >= b.s && s <= b.s + b.l) { const q = Math.min(s - b.s, b.s + b.l - s) / 12; return b.k * Math.min(1, q); } return 0; };
export const nextBend = (road, s) => road.bends.find((b) => b.s + b.l > s);
export const laneX = (g) => LANES[g + 1];
// rows of head room at place x under a bridge: high on the good side, one row less on the other
export const headroom = (road, h, x) => h.go * x > -.15 ? road.low : road.low - 1;
export const newCar = () => ({ s: 8, x: 0, h: 0, v: 0, st: 0, ay: 0, az: 0, t: 0, done: false, stun: 0 });
export const SPEED = { slow: 8, cruise: 14, fast: 21 };
// inp {l, r, gas, brake}; returns what happened: [{e:'jolt', j, x, id, k} | {e:'bridge', id, x} | {e:'rail', j} | {e:'end'}]
export function stepCar(c, road, inp, dt, kg = 0) { const ev = []; if (c.done) return ev; c.t += dt; c.stun = Math.max(0, c.stun - dt); const goal = c.stun > 0 ? 3 : inp.brake ? SPEED.slow - 1.5 : inp.gas ? SPEED.fast : SPEED.cruise, dv = goal - c.v, acc = dv < 0 ? (inp.brake ? 9 - kg * .008 : 3.2) : inp.gas ? 4.4 - kg * .004 : 4, a = Math.max(-acc, Math.min(acc, dv * 2.2)); c.v += a * dt; c.az = a;
  const want = (inp.r ? 1 : 0) - (inp.l ? 1 : 0); c.st += (want - c.st) * Math.min(1, dt * 7.5); const k = curve(road, c.s), turn = c.st * (.62 - c.v * .008);
  // the car follows the road two thirds by itself; the keys do the rest, so a bend must be steered but never needs fine work
  const w = turn + k * c.v * .72 - c.h * 1.9; c.h += (w - k * c.v) * dt; c.h = Math.max(-.5, Math.min(.5, c.h)); c.ay = (k * c.v * c.v) + (w - k * c.v) * c.v * .55; c.x += Math.sin(c.h) * c.v * dt; const s0 = c.s; c.s += Math.cos(c.h) * c.v * dt;
  if (Math.abs(c.x) > HALF - CARW + .35) { const sg = Math.sign(c.x); c.x = sg * (HALF - CARW + .35); if (Math.sign(c.h) === sg) { const j = Math.min(1.1, .35 + Math.abs(c.h) * 2.2); if (!c.rail || c.t - c.rail > .7) { ev.push({ e: 'rail', j, x: sg }); c.rail = c.t; } c.h *= -.35; c.v *= .93; } }
  for (const h of road.hz) if (s0 < h.s && c.s >= h.s) { const v = c.v / SPEED.cruise, g = laneX(h.go), off = Math.abs(c.x - g); if (h.k === 'bridge') ev.push({ e: 'bridge', id: h.id, x: c.x }); else if (h.k === 'bump') ev.push({ e: 'jolt', k: 'bump', id: h.id, j: .95 * v * v, x: 0 }); else if (off > 1.05) { ev.push({ e: 'jolt', k: h.k, id: h.id, j: (h.k === 'rock' ? 1.45 : 1.2) * (.5 + .5 * v), x: Math.sign(c.x - g) }); if (h.k === 'rock') c.v *= .6; } }
  if (c.s >= road.len) { c.done = true; ev.push({ e: 'end' }); } return ev; }
