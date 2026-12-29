// Scrapball rules: pure data and maths. No DOM, no three.js.
export const W = 15.5, D = 9.2, PR = .55, MR = 1.6;           // arena half width / depth, player radius, machine radius
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;
export const wrap = (a) => { a %= TAU; return a < 0 ? a + TAU : a; };
export const radius = (mass) => .66 + .2 * Math.min(mass, 14);
export const sizeOf = (mass) => Math.max(1, Math.floor(mass + 1e-6));
export const has = (S, u) => S.ups.includes(u);

// Robot types: 0 grunt, 1 shield, 2 runner (thief), 3 magnet, 4 golden (runs away, worth GOLD coins for 10 seconds)
export const RSPD = [2.7, 2.1, 5.2, 1.6, 4.4], RWORTH = [1, 2, 1.5, 3, 2], GOLD = 8, GOLD_T = 10;
export const EVENTS = ['gold', 'rain', 'surge']; // at most one surprise in about half of rooms 2 to 5
export const UPS = {
  hungry: ['Hungry ball', 'Robots add a third more scrap to the ball.'],
  hands: ['Easy hands', 'The time to let go is 40% longer.'],
  boom: ['Boom catch', 'A perfect release blows up every robot near you.'],
  fire: ['Fire trail', 'The ball leaves flames that burn robots.'],
  spikes: ['Spikes', 'The ball flattens a much wider path.'],
  heart: ['Spare heart', 'One more heart, and your hearts fill up.'],
  welded: ['Welded tight', 'Breaking a machine costs 1 size, not 2.'],
  zap: ['Chain lightning', 'Every third pass zaps the 6 nearest robots.'],
  piggy: ['Piggy bank', 'Coins count double towards the next heart.'],
  boots: ['Rocket boots', 'You both walk 25% faster.'],
};
// Machines: n = the ball size that hurts it, hp = hits it takes (every 3 sizes extra counts as one more hit). pillars: hot ones set the ball on fire.
export const ROOMS = [
  { name: 'Loading bay', start: [4.6, 4.2], rule: 'Pull, let go, pass, smash.', look: 0, machines: [{ x: 0, z: -7.3, n: 3, hp: 1, max: 1 }, { x: 0, z: 7.2, n: 4, hp: 2, max: 2, late: 1 }], hatches: [[-13, -7], [13, 7], [13, -7], [-13, 7]], max: 14, squad: [4, 5], every: 2.2, mix: [1, 0, 0, 0], barrels: 0, coins: 0 },
  { name: 'The foundry', start: [8.6, 2.6], ball: [0, -1], rule: 'The ball swings round pillars. Touch a glowing one and it catches fire.', look: 1, machines: [{ x: -13, z: 0, n: 3, hp: 2, max: 2 }, { x: 13, z: 0, n: 5, hp: 3, max: 3 }, { x: 0, z: -7, n: 6, hp: 3, max: 3 }], pillars: [{ x: -5.5, z: 0, r: 1.1, hot: 1 }, { x: 5.5, z: 0, r: 1.1, hot: 1 }, { x: 0, z: 4.6, r: 1 }], hatches: [[-13, -7.5], [13, -7.5], [-13, 7.5], [13, 7.5]], max: 26, squad: [5, 7], every: 1.8, mix: [1, 0, 0, 0], barrels: 4, coins: 12 },
  { name: 'The belts', rule: 'Belts drag everything to the shredder. Shields: hit them from behind.', look: 2, machines: [{ x: -10, z: -7, n: 4, hp: 3, max: 3 }, { x: 10, z: 7, n: 6, hp: 4, max: 4 }, { x: 5, z: -7, n: 7, hp: 4, max: 4 }], belts: [{ x: 0, z: -2.7, w: 15.5, d: 1.5, vx: 2.6 }, { x: 0, z: 2.7, w: 15.5, d: 1.5, vx: -2.6 }], shred: [{ x: 14.6, z: -2.7, w: .9, d: 1.5 }, { x: -14.6, z: 2.7, w: .9, d: 1.5 }], hatches: [[-13, 7.5], [13, -7.5], [-3, 7.5], [-3, -7.5]], max: 30, squad: [5, 7], every: 1.7, mix: [.75, .25, 0, 0], barrels: 4, coins: 12 },
  { name: 'Cold storage', ball: [0, 4.8], rule: 'Slippery floor. Runners steal a dropped ball.', look: 3, ice: 1, machines: [{ x: -12.8, z: -5.5, n: 5, hp: 3, max: 3 }, { x: 12.8, z: 5.5, n: 6, hp: 3, max: 3 }, { x: 12.8, z: -5.5, n: 7, hp: 4, max: 4 }, { x: -12.8, z: 5.5, n: 8, hp: 4, max: 4 }], pillars: [{ x: 0, z: 0, r: 1.7 }], hatches: [[0, -7.8], [0, 7.8], [-13.5, 0], [13.5, 0]], max: 32, squad: [5, 8], every: 1.6, mix: [.72, .1, .18, 0], barrels: 5, coins: 14 },
  { name: 'The split', ball: [-5, 3], rule: 'Aim through the gaps, or smash the wall with size 6. Magnet robots bend the ball.', look: 4, machines: [{ x: -13, z: 0, n: 5, hp: 4, max: 4 }, { x: 13, z: 0, n: 7, hp: 4, max: 4 }, { x: -9, z: -7, n: 8, hp: 4, max: 4 }, { x: 9, z: 7, n: 8, hp: 4, max: 4 }], panels: [-7.6, -4.6, 0, 4.6, 7.6].map((z) => ({ x: 0, z, w: .35, d: 1.35 })), hatches: [[-13.5, 7.5], [13.5, -7.5], [-5, 7.8], [5, -7.8]], max: 36, squad: [6, 8], every: 1.5, mix: [.68, .14, .08, .1], barrels: 6, coins: 14 },
  { name: 'The vault', start: [6, 3], ball: [0, 2], rule: 'Three hits: size 6, 8 and 10. Stay off the red strips.', look: 5, boss: 1, machines: [{ x: 0, z: -7.4, n: 6, hp: 4, max: 4, boss: 1, st: 0 }], pillars: [{ x: -9.5, z: 0, r: 1.1, hot: 1 }, { x: 9.5, z: 0, r: 1.1, hot: 1 }], shred: [{ x: -14.8, z: 5, w: .7, d: 2.4 }, { x: 14.8, z: 5, w: .7, d: 2.4 }], hatches: [[-13, -7.5], [13, -7.5], [-5, 8], [5, 8]], max: 40, squad: [6, 9], every: 1.4, mix: [.68, .16, .08, .08], barrels: 6, coins: 14 },
];
// Difficulty. win: time to let go, late: forgiveness after the ball touches you, speed: of the ball, hearts: at the start, lane: pause between the boss's fire strips, tel: their warning time, robots: walking speed, heal: a free heart after each room. The lesson is the same in every mode.
export const MODE = {
  relaxed: { name: 'Relaxed', win: 1.4, late: .12, speed: .94, hearts: 4, lane: 1.12, tel: 1.1, robots: .9, heal: 1 },
  normal: { name: 'Normal', win: 1, late: .07, speed: 1, hearts: 3, lane: 1, tel: 1, robots: 1, heal: 1 },
  nasty: { name: 'Nasty', win: .8, late: .04, speed: 1.1, hearts: 3, lane: .5, tel: .76, robots: 1.2, heal: 0 },
};
export const modeOf = (S) => S.room === 0 && S.tut < 5 ? MODE.normal : MODE[S.mode] || MODE.normal;
export const BOSS_N = [6, 8, 10], PANEL_SIZE = 6, SHIELD_SIZE = 8;
export const machR = (m) => m.boss ? 2.7 : MR;
export const perRobot = (S, mass) => (has(S, 'hungry') ? 1.34 : 1) / (8 + 1.6 * Math.max(0, mass - 1));
export const windowOf = (S) => (S.room === 0 && S.tut < 5 ? .5 : [.46, .42, .39, .36, .36, .36][S.room]) * (has(S, 'hands') ? 1.4 : 1) * modeOf(S).win;
export const PERFECT = .125;
export const speedFor = (S) => S.room === 0 && S.tut < 3 ? 8.5 : S.room === 0 && S.tut < 5 ? 10 : Math.min(20, 12.5 + S.streak * .33) * [.85, .88, .94, 1, 1, 1][S.room] * modeOf(S).speed;
export const HEART_COINS = 20;

// Changes that a ball event makes to the shared state. Run by the host for real, and by the guest as a prediction.
export function mutate(S, e) {
  const m0 = S.mass;
  switch (e.k) {
    case 'kill': for (const w of e.w) S.mass = Math.min(14, S.mass + w * perRobot(S, S.mass) * (S.fire > 0 ? 1.5 : 1)); break;
    case 'coin': for (const i of e.i) { const c = S.coins[i]; if (c && c[2]) { c[2] = 0; S.purse += has(S, 'piggy') ? 2 : 1; } } break;
    case 'barrel': if (S.barrels[e.i]) S.barrels[e.i][2] = 0; break;
    case 'panel': if (S.panels) S.panels[e.i] = 0; break;
    case 'rel': S.streak++; S.best = Math.max(S.best, S.streak); break;
    case 'early': S.streak = 0; if (S.room > 0) S.mass = Math.max(1, S.mass - 1); break;
    case 'flat': S.streak = 0; break;
    case 'fire': S.fire = 6; break;
    case 'mach': { const m = S.machines[e.i]; if (!m || !m.n) { e.r = 'none'; break; }
      const over = sizeOf(S.mass) - m.n; if (over >= 0) { e.was = m.n; e.dmg = m.boss ? 1 : 1 + Math.floor(over / 3); m.hp = Math.max(0, (m.hp || 1) - e.dmg); S.mass = Math.max(1, S.mass - (has(S, 'welded') ? 1 : 2)); if (m.hp) e.r = 'hit'; else if (m.boss && m.st < 2) { m.st++; m.n = BOSS_N[m.st]; m.hp = m.max; e.r = 'stage'; } else { m.n = 0; e.r = 'break'; } }
      else { e.r = 'dent'; m.cr = (m.cr || 0) + 1; if (m.cr % 2 === 0 && m.n > 2) { m.n--; e.low = 1; } } break; }
  }
  return S.mass - m0;
}
// Geometry
export function pushCircle(o, r, c, cr) { const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz), m = r + cr; if (d >= m) return null; const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0; o.x = c.x + nx * m; o.z = c.z + nz * m; return { nx, nz }; }
export function pushBox(o, r, b) { const cx = clamp(o.x, b.x - b.w, b.x + b.w), cz = clamp(o.z, b.z - b.d, b.z + b.d); let dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz); if (d >= r) return null; if (d < 1e-4) { const s = o.x < b.x ? -1 : 1; o.x = b.x + s * (b.w + r); return { nx: s, nz: 0 }; } dx /= d; dz /= d; o.x = cx + dx * r; o.z = cz + dz * r; return { nx: dx, nz: dz }; }
export const inBox = (o, b, m = 0) => Math.abs(o.x - b.x) < b.w + m && Math.abs(o.z - b.z) < b.d + m;
// The machine a ball let go here would hit (gentle aim help): returns index or -1
export function aimAt(S, x, z, ux, uz, r = 1, range = 15) { let best = -1, bs = .8; S.machines.forEach((m, i) => { if (!m.n || m.off) return; const dx = m.x - x, dz = m.z - z, d = Math.hypot(dx, dz) || 1, dot = (dx * ux + dz * uz) / d, near = d < r + machR(m) + 3.5; if (d < range + r && dot > (near ? .5 : .82)) { const s = dot + (near ? .5 : 0); if (s > bs) { bs = s; best = i; } } }); return best; }
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
