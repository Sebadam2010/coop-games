// Packing: things snap into a grid of 40 cm cells. x 0..3 left to right, z 0..5 front to back. z 0..2 is the roof (3 rows up), z 3..5 the open back.
export const W = 4, L = 6, ROOF = 3, CAB = 3, WALL = 2, TOP = 7, CELL = .4;
export const base = (z) => z < CAB ? ROOF : 0;
export const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// size in cells (wide, high, long), kg, price. tags: glass (cracks on bumps unless on something soft), roll, heavy (needs both), wind (blows off when open on top), soft, alive (fidgets), up (cannot lie down)
export const ITEMS = {
  tuba: { n: 'Tuba', s: [2, 3, 2], kg: 14, v: 320, t: [] }, fishbowl: { n: 'Fishbowl', s: [1, 1, 1], kg: 9, v: 240, t: ['glass', 'up'] }, lamp: { n: "Grandma's lamp", s: [1, 4, 1], kg: 6, v: 210, t: ['glass'] },
  couch: { n: 'Couch', s: [4, 2, 2], kg: 45, v: 360, t: ['soft'] }, fridge: { n: 'Fridge', s: [2, 3, 2], kg: 60, v: 330, t: ['heavy'] }, pizzas: { n: 'Pizzas', s: [1, 2, 1], kg: 5, v: 110, t: ['wind', 'up'] },
  bowling: { n: 'Bowling ball', s: [1, 1, 1], kg: 8, v: 120, t: ['roll'] }, mattress: { n: 'Mattress', s: [3, 1, 4], kg: 18, v: 170, t: ['soft', 'wind'] }, cactus: { n: 'Cactus', s: [1, 3, 1], kg: 10, v: 150, t: ['up'] },
  piano: { n: 'Piano', s: [4, 3, 2], kg: 95, v: 680, t: ['heavy', 'up'] }, jukebox: { n: 'Jukebox', s: [2, 4, 2], kg: 70, v: 560, t: ['heavy', 'glass'] }, cow: { n: 'Cow', s: [2, 3, 4], kg: 90, v: 640, t: ['heavy', 'alive', 'up'] },
  goose: { n: 'Goose', s: [1, 2, 1], kg: 6, v: 190, t: ['alive', 'up'] }, teapot: { n: 'Giant teapot', s: [2, 2, 2], kg: 16, v: 290, t: ['glass', 'up'] }, tv: { n: 'Old TV', s: [2, 2, 1], kg: 18, v: 230, t: ['glass'] },
  ladder: { n: 'Ladder', s: [1, 1, 5], kg: 12, v: 130, t: [] }, gnome: { n: 'Gnome', s: [1, 2, 1], kg: 8, v: 100, t: [] }, tyres: { n: 'Tyres', s: [2, 1, 2], kg: 20, v: 80, t: ['soft'] },
  safe: { n: 'Safe', s: [2, 2, 2], kg: 85, v: 430, t: ['heavy'] }, cake: { n: 'Wedding cake', s: [2, 2, 2], kg: 10, v: 310, t: ['glass', 'up'] }, robot: { n: 'Robot', s: [2, 3, 1], kg: 25, v: 270, t: [] }, cushion: { n: 'Big cushion', s: [2, 1, 2], kg: 4, v: 60, t: ['soft', 'wind'] },
};
export const has = (it, t) => ITEMS[it.k].t.includes(t);
// the ways a thing can be turned; each has another size. o = index into this list; quat order for the picture is in art.js
const PERM = [['I', (a) => a], ['Y', ([w, h, d]) => [d, h, w]], ['X', ([w, h, d]) => [w, d, h]], ['YX', ([w, h, d]) => [h, d, w]], ['Z', ([w, h, d]) => [h, w, d]], ['YZ', ([w, h, d]) => [d, w, h]]];
const turnsOf = {}; export const turns = (k) => turnsOf[k] ??= (() => { const seen = new Set(), out = []; for (const [n, f] of ITEMS[k].t.includes('up') ? PERM.slice(0, 2) : PERM) { const s = f(ITEMS[k].s), q = s.join(); if (!seen.has(q) && s[0] <= W && s[2] <= L) { seen.add(q); out.push({ n, s }); } } return out; })();
export const size = (it) => turns(it.k)[it.o % turns(it.k).length].s;
// item: { id, k, v, own, o, at: null | [x, y, z], held }
export function grid(items, skip = -1) { const g = Array.from({ length: W }, () => Array.from({ length: L }, (_, z) => new Array(TOP + 6).fill(-1).fill(-2, 0, base(z)))); for (const it of items) if (it.at && it.id !== skip) { const [w, h, d] = size(it), [x, y, z] = it.at; for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) for (let c = 0; c < h; c++) g[x + a][z + b][y + c] = it.id; } return g; }
const height = (col) => { let y = col.length; while (y > 0 && col[y - 1] === -1) y--; return y; };
// Where would it land? { at, ok, why, sup } ; it drops from above, so it can never be pushed under something
export function drop(items, it, x, z) { const [w, h, d] = size(it); x = Math.max(0, Math.min(W - w, x)); z = Math.max(0, Math.min(L - d, z)); const g = grid(items, it.id); let y = 0, n = 0; for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) y = Math.max(y, height(g[x + a][z + b])); for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) if (g[x + a][z + b][y - 1] !== -1 || y === base(z + b)) n++; const sup = n / (w * d); return { at: [x, y, z], sup, ok: sup >= .5 && y + h <= TOP, why: sup < .5 ? 'It needs more below it' : y + h > TOP ? 'Too high' : '' }; }
export const free = (items, it) => { if (!it.at) return true; const g = grid(items), [w, h, d] = size(it), [x, y, z] = it.at; for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) if (g[x + a][z + b][y + h] >= 0) return false; return true; };
// How well is each thing held? straps: tension 0..1 per row z, or null. Returns Map id -> {gx, gz, gy, soft, open, under:[ids], over:[ids], strap:[rows]}
export function grips(items, straps, opt = {}) {
  const on = items.filter((i) => i.at), g = grid(on), by = new Map(on.map((i) => [i.id, i])), out = new Map(), top = []; const mat = opt.mat ? .14 : 0;
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) { const y = height(g[x][z]); top[x + z * W] = g[x][z][y - 1]; }
  for (const it of on) { const [w, h, d] = size(it), [x, y, z] = it.at, under = new Set(), over = new Set(); let l = 0, r = 0, f = 0, b = 0, sup = 0, soft = 0, open = 0;
    const solid = (a, c, e) => (c < WALL || e < CAB && c < ROOF) && (a < 0 || a >= W || e >= L) ? 1 : a < 0 || a >= W || e < 0 || e >= L ? 0 : g[a][e][c] !== -1 ? 1 : 0;
    for (let c = y; c < y + h; c++) { for (let e = z; e < z + d; e++) { l += solid(x - 1, c, e); r += solid(x + w, c, e); } for (let a = x; a < x + w; a++) { f += solid(a, c, z - 1); b += solid(a, c, z + d); } }
    for (let a = x; a < x + w; a++) for (let e = z; e < z + d; e++) { const u = g[a][e][y - 1], o = g[a][e][y + h]; if (u !== -1) sup++; if (u >= 0) { under.add(u); if (has(by.get(u), 'soft')) soft++; } if (o >= 0) over.add(o); else open++; }
    const area = w * d, hs = h * d, fs = h * w, tall = Math.max(0, h / Math.min(w, d) - 1.5), foot = .6 + .4 * sup / area, fr = (has(it, 'roll') ? .04 : has(it, 'heavy') ? .42 : .34) + mat;
    let st = 0; const rows = []; for (let e = z; e < z + d; e++) if (straps[e] != null) { let n = 0; for (let a = x; a < x + w; a++) if (top[a + e * W] === it.id) n++; if (n) { st += straps[e] * (.35 + .65 * n / w); rows.push(e); } }
    const hold = .62 * (1 - Math.exp(-1.5 * st)), wei = Math.min(.3, [...over].reduce((s, o) => s + ITEMS[by.get(o).k].kg, 0) * .008), k = foot / (1 + tall * .16) * (it.worn || 1), side = (p, q) => .3 * Math.min(1, p) + .3 * Math.min(1, q) + .22 * Math.min(1, p, q);
    out.set(it.id, { gx: (fr + side(l / hs, r / hs) + hold + wei) * k, gz: (fr + side(f / fs, b / fs) + hold + wei) * k, gy: (.4 + hold * 1.3 + wei * 1.5 + Math.min(.25, ITEMS[it.k].kg * .004) + .12 * Math.min(1, (l + r) / hs)) * (.7 + .3 * foot), soft: soft / area, open: open / area, under: [...under], over: [...over], strap: rows, snug: (l + r) / hs / 2 + (f + b) / fs / 2 }); }
  // what lies under a strapped thing is held a little too
  for (const it of [...on].sort((a, b) => b.at[1] - a.at[1])) { const q = out.get(it.id); for (const u of q.under) { const w = out.get(u), s = q.strap.length || q.deep ? .16 : 0; if (s && !w.deep) { w.deep = 1; w.gx += s; w.gz += s; w.gy += s; } } }
  return out; }
export const topRow = (items) => items.reduce((m, i) => i.at ? Math.max(m, i.at[1] + size(i)[1]) : m, 0);
export const comRow = (items) => { let m = 0, s = 0; for (const i of items) if (i.at) { const k = ITEMS[i.k].kg; m += k; s += k * (i.at[1] + size(i)[1] / 2); } return { kg: m, y: m ? s / m : 0 }; };
export const worth = (items) => items.reduce((s, i) => s + (i.at ? i.v : 0), 0);
// The yard: 16 things out of the list, half of them each player's own. Always something soft, something glass, something big.
export function yard(seed, trip = 0) { const r = mulberry(seed * 7 + 13 + trip * 1009), pick = (a) => a.splice(Math.floor(r() * a.length), 1)[0], all = Object.keys(ITEMS), chosen = []; const one = (f) => { const c = all.filter((k) => !chosen.includes(k) && f(ITEMS[k])); if (c.length) chosen.push(pick(c)); };
  one((i) => i.t.includes('soft')); one((i) => i.t.includes('soft')); one((i) => i.t.includes('glass')); one((i) => i.t.includes('glass')); one((i) => i.v > 550); one((i) => i.v > 550); one((i) => i.v > 320 && i.v < 550); one((i) => i.v > 280 && i.v < 550); one((i) => i.t.includes('roll') || i.t.includes('alive')); one((i) => i.t.includes('wind')); while (chosen.length < 16) one(() => true);
  const mix = []; while (chosen.length) mix.push(pick(chosen)); return mix.map((k, id) => ({ id, k, own: id % 2, v: Math.round(ITEMS[k].v * (.75 + r() * .5) * (1 + trip * .12) / 10) * 10, o: 0, at: null, held: null })); }
