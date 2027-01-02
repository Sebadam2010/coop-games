// The way from the shower to the cell. Pure. Metres, y up, you walk towards -z. box: [x0, y0, z0, x1, y1, z1, kind]
export const box = (x0, y0, z0, x1, y1, z1, k = 'wall') => ({ a: [x0, y0, z0], b: [x1, y1, z1], k });
export const FLOORS = { low: 0, mid: 3.15, top: 6.3 }, GATE = { z: -27.15, w: 1, h: 2.5, need: 2.2 }, LADDER = { x: 0, z: -41.2, y0: 3.15, y1: 6.3, w: .32 }, STAIR = { z0: -30.5, n: 18, tread: .3, rise: .175, w: 1.6 };
export const DISH = [[-.62, 7.27, -59.72], [.62, 7.27, -59.72]], START = [[-.9, 0, -2.2], [.9, 0, -2.2]], END = -56.4;
export function boxes() {
  const B = [], b = (...a) => { const o = box(...a); B.push(o); return o; };
  // shower room
  b(-4.3, -.4, -7.3, 4.3, 0, .6, 'tile'); b(-4.3, 0, -7.3, -4, 3.2, .6, 'tileW'); b(4, 0, -7.3, 4.3, 3.2, .6, 'tileW'); b(-4, 0, .3, 4, 3.2, .6, 'tileW'); b(-4, 0, -7.3, -1.2, 3.2, -7, 'tileW'); b(1.2, 0, -7.3, 4, 3.2, -7, 'tileW'); b(-1.2, 2.5, -7.3, 1.2, 3.2, -7, 'tileW'); b(-4.3, 3.2, -7.3, 4.3, 3.4, .6, 'ceil');
  // long corridor
  b(-1.9, -.4, -27.3, 1.9, 0, -7.3, 'floor'); b(-1.9, 0, -27, -1.6, 3, -7.3); b(1.6, 0, -27, 1.9, 3, -7.3); b(-1.9, 3, -27.3, 1.9, 3.2, -7.3, 'ceil');
  b(.95, 0, -16.5, 1.45, .48, -16, 'bucket'); b(-1.58, 0, -24.6, -.75, .95, -23.2, 'cart');
  // gate
  b(-3.3, 0, -27.3, -1, 9.6, -27); b(1, 0, -27.3, 3.3, 9.6, -27); b(-1, 2.5, -27.3, 1, 9.6, -27); const gate = b(-1, 0, -27.2, 1, 2.5, -27.1, 'gate');
  // hall, stairs, landing
  b(-3.3, -.4, -41.2, 3.3, 0, -27.3, 'floor'); b(-3.3, 0, -41.2, -3, 9.6, -27.3); b(3, 0, -41.2, 3.3, 9.6, -27.3); b(-3.3, 9.6, -41.2, 3.3, 9.8, -27, 'ceil');
  const S = STAIR; b(-3, 0, -35.9, -S.w, 9.6, S.z0, 'wallS'); b(S.w, 0, -35.9, 3, 9.6, S.z0, 'wallS');
  for (let i = 0; i < S.n; i++) b(-S.w, 0, S.z0 - (i + 1) * S.tread, S.w, (i + 1) * S.rise, S.z0 - i * S.tread, 'step');
  b(-3, 0, -41.2, 3, 3.15, -35.9, 'floor');
  // upper gallery with the cells
  b(-3.3, 0, -60.3, 3.3, 6.3, -41.2, 'gal'); b(-3.3, 6.3, -56, -1.8, 9.6, -41.2, 'cells'); b(1.8, 6.3, -56, 3.3, 9.6, -41.2, 'cells'); b(-3.3, 9.6, -60.3, 3.3, 9.8, -41.2, 'ceil');
  b(-1.8, 6.3, -41.32, -.45, 7.3, -41.24, 'rail'); b(.45, 6.3, -41.32, 1.8, 7.3, -41.24, 'rail');
  // your cell
  b(-3.3, 6.3, -56.15, -.95, 9.6, -56, 'bars'); b(.95, 6.3, -56.15, 3.3, 9.6, -56, 'bars'); b(-2.3, 6.3, -60, -2, 9.6, -56.15); b(2, 6.3, -60, 2.3, 9.6, -56.15); b(-2.3, 6.3, -60.3, 2.3, 9.6, -60); b(-1.1, 6.3, -60, 1.1, 7.2, -59.5, 'sink'); b(-2, 6.3, -59.3, -1.15, 6.85, -57.3, 'bunk');
  return Object.assign(B, { gate });
}
// wet floor: [x0, z0, x1, z1, floor height]
export const WET = [[-4, -6.2, 4, .3, 0], [-1.6, -14.6, .35, -12, 0], [-1.6, -21.7, 1.6, -19.3, 0], [-1.8, -49.6, 1.8, -47, 6.3]];
export const wetAt = (x, y, z) => WET.some((w) => x > w[0] && x < w[2] && z > w[1] && z < w[3] && Math.abs(y - w[4]) < .5);
// free half width of the way at z (for somebody who walks by himself)
export const half = (z) => (z > -7 ? 3.7 : z > -7.3 ? .9 : z > -27 ? 1.3 : z > -27.3 ? .7 : z > -30.5 ? 2.7 : z > -35.9 ? 1.3 : z > -41.2 ? 2.6 : z > -56 ? 1.4 : z > -56.2 ? .6 : 1.6);
export const floorAt = (z) => (z > STAIR.z0 ? 0 : z > -35.9 ? Math.min(3.15, Math.ceil((STAIR.z0 - z) / STAIR.tread + 1e-6) * STAIR.rise) : z > LADDER.z ? 3.15 : 6.3);
export const PLACES = [[-7, 'Showers'], [-27, 'Long corridor'], [-30.5, 'Gate'], [-35.9, 'Stairs'], [-41.2, 'Ladder'], [-56, 'Top floor'], [-99, 'Your cell']];
export const placeAt = (z) => PLACES.find((p) => z > p[0])[1];
// does something solid stand between two points?
export function blocked(B, p, q) { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; for (const b of B) { if (b.off || b.k === 'rail' || b.k === 'gate' || b.k === 'bars') continue; let t0 = 0, t1 = 1; for (let i = 0; i < 3 && t0 <= t1; i++) { if (Math.abs(d[i]) < 1e-9) { if (p[i] < b.a[i] || p[i] > b.b[i]) t0 = 2; continue; } let u = (b.a[i] - p[i]) / d[i], v = (b.b[i] - p[i]) / d[i]; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); } if (t0 <= t1) return true; } return false; }
