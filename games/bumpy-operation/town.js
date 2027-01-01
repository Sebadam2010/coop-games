// The little town (pure, runs in node). x = east, z = south, y = up; metres. Streets run at x = -95, 0, 95 and z = -85, -19, 19, 85; a canal lies along z = 0.
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), sm = (v, a, b) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
export const SX = [-95, 0, 95], SZ = [-85, -19, 19, 85], HALF = 6, CANAL = 7.5, WATER = -1.9, LEAP = 47.5;
export const BAY = { x: -47, z: -71, w: 8, d: 5.5 }, START = { x: -60, z: 82, yaw: -Math.PI / 2 };
// ---- height of the ground. Three hump bridges, two loading ramps facing each other over the canal, a little hill in the park
const hump = (d, l, h) => { const a = Math.abs(d); if (a >= l) return 0; const k = 1 - a / l, soft = Math.max(0, .09 - a / l); return h * (k * (k < .2 ? .5 + k * 2.5 : 1) - soft * soft * 5); };
export function ground(x, z) {
  const az = Math.abs(z); for (const b of SX) if (Math.abs(x - b) < 6.4 && az < 13) return hump(z, 13, 2.75);
  if (Math.abs(x - LEAP) < 3.1 && az > CANAL - .2 && az < 15) return 2.05 * (1 - (az - CANAL) / 7.5) ** 1;
  if (az < CANAL) return WATER - 1;
  if (z < -36 && z > -68) { const d = Math.hypot((x - LEAP) / 1.15, z + 52); if (d < 10) return 1.75 * (1 - d / 10) * (d > 8 ? .5 + (10 - d) * .25 : 1); }
  return 0;
}
// how rough: 0 = smooth asphalt, 1 = old stones, .7 = grass
export const rough = (x, z) => { const a = Math.abs(z); if (a < 27 && a > 11 && !SX.some((s) => Math.abs(x - s) < 6)) return 1; if (x > 20 && x < 75) return z > 27 && z < 76 ? .8 : z < -27 && z > -76 ? .7 : 0; if (x < -41 && x > -55 && z > 27 && z < 76) return .6; return 0; };
// ---- solid boxes [x0, z0, x1, z1, height, kind]
export const WALLS = []; const W = (a, b, c, d, h = 12, k = 'house') => WALLS.push([a, b, c, d, h, k]);
W(-122, -110, 122, -93.5); W(-122, 93.5, 122, 110); W(-122, -93.5, -103.5, -CANAL); W(-122, CANAL, -103.5, 93.5); W(103.5, -93.5, 122, -CANAL); W(103.5, CANAL, 122, 93.5);
W(-87, -62, -8, -27, 15, 'hospital'); W(-87, -76.5, -66, -62, 9); W(-28, -76.5, -8, -62, 9); W(-87, 27, -55, 76.5); W(-41, 27, -8, 76.5);
W(8, 27, 20, 76.5); W(75, 27, 87, 76.5); W(8, -76.5, 20, -27); W(75, -76.5, 87, -27);
// railings along the water, open only where the ramps are
for (const s of [-1, 1]) { const z0 = s > 0 ? CANAL - .3 : -CANAL - .1, z1 = z0 + .4; for (const [a, b] of [[-122, -101.4], [-88.6, -6.4], [6.4, LEAP - 3.2], [LEAP + 3.2, 88.6], [101.4, 122]]) W(a, z0, b, z1, 1, 'rail'); }
for (const b of SX) for (const s of [-1, 1]) W(b + s * 6.4 - .2, -12.6, b + s * 6.4 + .2, 12.6, 1, 'bridge');
// ---- small things. soft: they fly. r = radius
export const PROPS = []; const P = (kind, x, z, r, soft, o = {}) => PROPS.push({ id: PROPS.length, kind, x, z, r, soft, ...o });
for (let i = 0; i < 5; i++) for (const s of [-1, 1]) P('stall', LEAP + s * 7.2, 33 + i * 9, 1.5, 1, { a: s > 0 ? -Math.PI / 2 : Math.PI / 2, c: (i * 2 + (s > 0 ? 1 : 0)) % 4 });
for (let i = 0; i < 9; i++) P('crate', LEAP + (i % 3 - 1) * 2.1 + Math.sin(i * 7) * .4, 37 + i * 4.3, .5, 1); for (let i = 0; i < 6; i++) P('crate', 27 + i * 1.7 % 5, 36 + i * 6.3, .5, 1);
for (let i = 0; i < 5; i++) P('table', 24.5 + (i % 2) * 3, -30.5 - i * 2.9, .6, 1); for (const [x, z] of [[30, -40], [64, -38], [28, -62], [68, -64], [36, -70], [60, -28.5], [34, -29], [70, -50], [25, -51]]) P('tree', x, z, .5, 0, { size: 1 + (x % 7) * .05 });
for (let i = 0; i < 7; i++) P('bin', -52.5 + (i % 2) * 9, 31 + i * 6.4, .42, 1); for (let i = 0; i < 4; i++) P('sheet', -48, 36 + i * 10, .2, 1);
for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const x = -84 + i * 16.8; if (SX.some((c) => Math.abs(c - x) < 9) || Math.abs(x - LEAP) < 7) continue; P('lamp', x, s * 11.2, .2, 0); } for (const z of [-92, -77.7, 77.7, 92]) for (let i = 0; i < 8; i++) { const x = -78 + i * 22 + (i > 3 ? 4 : 0); if (z === -77.7 && x < -28 && x > -66) continue; if (i % 2) P('bin', x, z, .42, 1); else P('lamp', x, z, .2, 0); }
for (let i = 0; i < 6; i++) P('cone', -40 + i * 2.2, 88.5 - (i % 2) * .5, .22, 1); for (const [x, z] of [[-101.5, -50], [-101.5, 50], [101.5, -50], [101.5, 50], [6.9, -55], [-6.9, 55]]) P('box', x, z, .5, 1);
for (const s of [-1, 1]) for (let i = 0; i < 4; i++) P('cafe', -72 + i * 17, s * 26, .6, 1);
// ---- roads of the other cars: closed ways of corners, driven one after the other
const ring = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const LOOPS = [ring(-98, -88, 98, 88), ring(-92, 82, 92, -82), ring(-92, -82, -3, -22), ring(3, 82, 92, 22)];
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]); export const LOOPLEN = LOOPS.map((l) => l.reduce((s, p, i) => s + len(p, l[(i + 1) % l.length]), 0));
export function along(k, s) { const l = LOOPS[k]; s = (s % LOOPLEN[k] + LOOPLEN[k]) % LOOPLEN[k]; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], d = len(a, b); if (s <= d) { const u = s / d; return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, yaw: Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])) }; } s -= d; } return { x: l[0][0], z: l[0][1], yaw: 0 }; }
// the nearest good place on a road, for a van that fished itself out of the canal. Keeps to the side it came from.
export const shore = (x, z, yaw) => { const s = Math.cos(yaw) > 0 ? 1 : -1; return { x: clamp(x, -80, 80), z: 19 * s, yaw: Math.sin(yaw) > 0 ? Math.PI / 2 : -Math.PI / 2 }; };
