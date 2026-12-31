// The rules, run by the host only. No DOM, no three.js. Everything a player does comes in through cmd(who, kind, data).
import { newThings, isHoop, noThing, dist, onLand, gy, YARD } from './flight.js'; import { LEVELS, FEATS, GADGETS, THINGS, DAILY, setDay, turns, world, thing, rings } from './yard.js';
export const PAY = 100; // the first new thing pays 100, the next 200, the next 300 ...
export const MODE = { relaxed: { speed: 5.6, spare: 2 }, normal: { speed: 5, spare: 1 }, nasty: { speed: 4.6, spare: 0 } };
// Two new things in one hit pay double, three or more pay triple.
export const gainOf = (n, k, x = 1) => { let s = 0; for (let i = 1; i <= k; i++) s += n + i; return PAY * s * Math.min(3, k) * x; }, H = Math.hypot;
const r3 = (v) => Math.round(v * 1e3) / 1e3;
export const slim = (P, t) => ({ a: P.a.filter((a) => a[0] < t), c: P.c.filter((c) => c.t < t).map(({ t, id, p }) => ({ t, id, p })), T: r3(t), end: 'caught', land: P.land, ...(P.h === undefined ? {} : { h: P.h }) });
// ---------- stars: one number per level, bit 1 = star 1, bit 2 = star 2, bit 4 = star 3 ----------
export const count = (m) => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1), sum = (stars) => stars.reduce((a, m) => a + count(m), 0), open = (stars, lv) => sum(stars) >= LEVELS[lv].open;
export const merge = (a = [], b = []) => LEVELS.map((_, i) => ((a[i] | 0) | (b[i] | 0)) & 15); // bit 8: the crown
export const crowns = (stars) => stars.filter((m) => m & 8).length, isDay = (lv) => typeof lv === 'string', DAYOPEN = 2;
// what was won on which day: { '2026-12-31': [stars, stars, stars] }
export const mergeDays = (a = {}, b = {}) => { const o = {}; for (const d of [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)).sort().slice(-60)) o[d] = [0, 1, 2].map((i) => ((a[d]?.[i] | 0) | (b[d]?.[i] | 0)) & 7); return o; };
const dayNow = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
export const ORDER = LEVELS.map((_, i) => i).sort((a, b) => LEVELS[a].open - LEVELS[b].open || a - b);
export const crownAt = (L) => Math.round(L.stars[1] * .75 / 500) * 500;
export const starsFor = (S) => { const L = LEVELS[S.lv], one = S.pot >= L.stars[0]; return (one ? 1 : 0) | (S.pot >= L.stars[1] ? 2 : 0) | (one && FEATS[L.feat].done(S.f, S) ? 4 : 0) | (S.hard && S.pot >= crownAt(L) ? 8 : 0); };
export const stateOf = (S) => ({ m: S.mv, b: S.broken, g: S.gun, ...(S.hot ? { h: 1 } : {}) });
export const fits = (S, k, x, z) => { const L = LEVELS[S.lv]; if (!(Math.abs(x) < YARD.x - 1.2 && z > YARD.z0 + 1.5 && z < YARD.z1 - 1.2) || H(x - S.at[0], z - S.at[2]) < 2.6) return false; const r = k === 'gutter' ? 1.5 : 1.3; if (L.lands) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!onLand(L, x + a, z + b)) return false; for (const [id, a] of Object.entries(L.at)) { const t = thing(id, a, 0, L.k); if (t.mv || S.broken.includes(id)) continue; for (const s of t.s) if (dist(s, x, 1.2 + gy(L, z), z) < r) return false; } return S.gads.every((g) => g[0] === k || H(g[1] - x, g[2] - z) > 2.8); };
export class Rules {
  constructor({ mode = 'normal', first = 0, saved = null, stars = [], days = {}, day = dayNow, out = () => {}, save = () => {} } = {}) { this.out = out; this.saveFn = save; this.dayFn = day; if (saved?.S?.day) setDay(saved.S.day); if (saved?.S?.v === 2 && LEVELS[saved.S.lv]) { this.S = saved.S; this.legs = saved.legs; const S = this.S; S.stars = merge(S.stars, stars); if (S.phase === 'fly') S.phase = 'aim'; S.P = null; S.ready = false; S.post = [0, 0]; S.next = [0, 0]; S.hoops ??= []; S.days = mergeDays(S.days, days); S.day ??= day(); setDay(S.day); S.n++; } else { this.legs = []; this.S = { v: 2, id: Math.random().toString(36).slice(2, 9), mode, phase: 'cards', n: 1, run: 0, first, stars: merge(stars), days: mergeDays(days), day: day(), hard: false, next: [0, 0], post: [0, 0], stats: { hits: [0, 0], catches: [0, 0], dives: [0, 0], misses: [0, 0], run: 0 } }; setDay(this.S.day); this.level(this.best()); this.S.phase = 'cards'; } }
  // a new day only starts on the map, never in the middle of a video
  newDay() { const S = this.S, d = this.dayFn(); if (d !== S.day) { S.day = d; setDay(d); } }
  // the level to offer: the first open one without a star, else the first with a star missing
  best() { const s = this.S.stars, o = ORDER.filter((l) => open(s, l)); return o.find((l) => !(s[l] & 1)) ?? o.find((l) => (s[l] & 7) !== 7) ?? 0; }
  level(lv) { const S = this.S, L = LEVELS[lv]; this.legs = []; Object.assign(S, { phase: 'aim', lv, pick: lv, run: S.run + 1, hitter: (S.first + S.run) % 2, at: [L.start[0], r3(1.3 + gy(L, L.start[1])), L.start[1]], used: [], pot: 0, spare: S.hard || L.bare ? 0 : MODE[S.mode].spare, ready: false, post: [0, 0], next: [0, 0], gads: [], locked: [], kit: L.kit, hot: false, wanted: L.want, last: null, miss: null, mv: {}, hoops: [], broken: [], gun: null, f: { hits: 0, max: 0, miss: 0, skip: 0, gun: 0, whale: 0, port: 0, orbit: 0, relay: 0, royal: 0 }, got: 0 }); }
  get W() { return world(this.S.lv, this.S.gads, stateOf(this.S)); }
  up(quiet) { this.S.n++; this.out(this.S, this.legs); if (!quiet) this.save(); }
  save() { const S = this.S; this.saveFn({ S, legs: this.legs }, `${isDay(S.lv) ? 'Today' : LEVELS[S.lv].name}, ${sum(S.stars)} star${sum(S.stars) === 1 ? '' : 's'}`); }
  addDays(d) { const S = this.S, m = mergeDays(S.days, d); if (JSON.stringify(m) === JSON.stringify(S.days)) return; S.days = m; this.up(); }
  addStars(l) { const S = this.S, m = merge(S.stars, l); if (m.join() === S.stars.join()) return; S.stars = m; if (S.phase === 'cards' || S.phase === 'map' && !S.next[0] && !S.next[1]) { const b = this.best(); if (S.phase === 'cards') { S.run--; this.level(b); S.phase = 'cards'; } S.pick = b; } this.up(); }
  cmd(w, k, d) { const S = this.S, H1 = S.hitter === w; if (w !== 0 && w !== 1) return false;
    if (k === 'next') { if (!['cards', 'posted', 'lost', 'map'].includes(S.phase) || d?.p !== S.phase) return false; S.next[w] = d.on === false ? 0 : 1; if (S.next[0] && S.next[1]) this.go(); this.up(); return true; }
    if (k === 'map') { if (S.phase !== 'posted' && S.phase !== 'lost') return false; S.phase = 'map'; this.newDay(); S.pick = isDay(S.lv) ? S.lv : this.best(); S.hard = false; S.next = [0, 0]; this.up(); return true; }
    if (k === 'hard') { if (S.phase !== 'map' || isDay(S.pick) || (S.stars[S.pick] & 7) !== 7) return false; S.hard = !!d.on; S.next = [0, 0]; this.up(true); return true; }
    if (k === 'pick') { if (S.phase !== 'map' || !LEVELS[d?.lv] || !(isDay(d.lv) ? DAILY.includes(d.lv) && sum(S.stars) >= DAYOPEN : open(S.stars, d.lv))) return false; if (S.pick !== d.lv) { S.next = [0, 0]; S.hard = false; } S.pick = d.lv; this.up(true); return true; }
    if (S.phase === 'aim') {
      if (k === 'ready' && !H1) { if (S.ready === !!d.on) return false; S.ready = !!d.on; if (S.ready) S.post = [0, 0]; this.up(true); return true; }
      if (k === 'post' && S.pot > 0) { S.post[w] = d.on ? 1 : 0; if (d.on) S.ready = false; if (S.post[0] && S.post[1]) this.post(); this.up(); return true; }
      if (k === 'quit') { if (S.pot > 0) return false; S.phase = 'map'; this.newDay(); S.pick = S.lv; S.next = [0, 0]; this.up(); return true; }
      if (k === 'hit' && H1) { if (!S.ready || !d?.P?.a?.length || H(d.P.a[0][1] - S.at[0], d.P.a[0][3] - S.at[2]) > .1) return false; S.phase = 'fly'; S.P = d.P; S.post = [0, 0]; S.stats.hits[w]++; this.up(true); return true; }
      if (k === 'gun' && !H1) { if (!turns(S.lv) || !(d?.g?.length >= 3) || d.g.some((v) => !Number.isFinite(v))) return false; S.gun = d.g.map(r3); S.ready = false; this.up(true); return true; }
      if (k === 'gad' && !H1) { const [t, x, z, y] = d.g; if (!GADGETS[t] || !S.kit.includes(t) || S.locked.includes(t)) return false; const rest = S.gads.filter((g) => g[0] !== t); if (d.off) S.gads = rest; else if (fits(S, t, x, z)) S.gads = [...rest, [t, r3(x), r3(z), r3(y)]]; else return false; S.ready = false; this.up(true); return true; }
      return false; }
    if (S.phase === 'fly') { if (k === 'done' && !H1) { this.done(w, d); this.up(); return true; } if (k === 'stop') { S.phase = 'aim'; S.ready = false; S.P = null; this.up(); return true; } }
    return false; }
  // The catcher's own page decides whether he had it: he is judged by what he saw.
  done(w, d) { const S = this.S, P = S.P, h = 1 - w, f = S.f; S.P = null; S.ready = false; S.post = [0, 0]; S.stats.run += d.run || 0; if (d.dive) S.stats.dives[w]++;
    if (d.ok) { const got = newThings(P, S.used, d.t), pot0 = S.pot, ids = P.c.filter((c) => c.t <= d.t).map((c) => c.id); const hoop = ids.filter((id, i) => isHoop(id) && !S.hoops.includes(id) && ids.indexOf(id) === i), x2 = got.length ? 2 ** hoop.length : 1; S.pot += gainOf(S.used.length, got.length, x2); if (got.length) S.hoops.push(...hoop); if (hoop.length) f.hoop = Math.max(f.hoop || 0, got.length); S.used = [...S.used, ...got]; for (const id of ids) if (id[0] === '+' && !S.locked.includes(id.slice(1))) S.locked.push(id.slice(1)); const want = S.wanted && got.includes(S.wanted); if (want) { S.spare++; S.wanted = null; }
      f.hits++; f.max = Math.max(f.max, got.length); if (ids.includes('water')) f.skip++; if (ids.includes('cannon')) f.gun = Math.max(f.gun, got.length); if (ids.includes('jump')) f.jump = Math.max(f.jump || 0, got.length); if (ids.some((i) => /^port/.test(i))) f.port = Math.max(f.port || 0, got.length); if (ids.includes('~orbit')) f.orbit = Math.max(f.orbit || 0, got.length); const lit = ids.includes('fire'), web = ids.findIndex((i) => /^web/.test(i)); if (S.hot && web >= 0 && got.includes('skull') && !(lit && ids.indexOf('fire') < web)) f.relay = (f.relay || 0) + 1; if (got.includes('key') && got.includes('crown')) f.royal = 1; if (ids.includes('whale')) f.whale = Math.max(f.whale, got.length);
      this.legs.push({ by: h, x: S.at[0], z: S.at[2], y: S.at[1], got, P: slim(P, d.t), st: JSON.parse(JSON.stringify(stateOf(S))) }); S.stats.catches[w]++;
      for (const id of ids) { const q = thing2(S.lv, id); if ((q?.brk || q?.web) && !S.broken.includes(id)) S.broken.push(id); for (const o of q?.opens || []) if (!S.broken.includes(o)) S.broken.push(o); } S.hot = lit; /* a ball that was lit still burns for the next hit */ for (const id of Object.keys(LEVELS[S.lv].at)) if (THINGS[id].flip) S.mv[id] = ((S.mv[id] || 0) + 1) % THINGS[id].flip; // crane, lift and wheel stay where they stopped
      S.at = [r3(d.x), r3(1.3 + gy(LEVELS[S.lv], d.z)), r3(d.z)]; S.hitter = w; S.miss = null; S.last = { ok: 1, got, gain: S.pot - pot0, x2, want, dive: !!d.dive, by: w, n: S.n };
      if (S.gads.some((g) => H(g[1] - S.at[0], g[2] - S.at[2]) < 1)) S.gads = S.gads.filter((g) => S.locked.includes(g[0]) || H(g[1] - S.at[0], g[2] - S.at[2]) >= 1); S.phase = 'aim'; if (LEVELS[S.lv].max && f.hits >= LEVELS[S.lv].max && S.pot) this.post(); }
    else { S.stats.misses[w]++; f.miss++; S.miss = { a: P.a, c: P.c.map(({ t, id, p }) => ({ t, id, p })), T: P.T, land: P.land, end: P.end }; S.last = { ok: 0, d: Math.round((d.d || 0) * 10) / 10, end: P.end, by: w, n: S.n, x: d.x, z: d.z }; if (S.spare > 0) { S.spare--; S.phase = 'aim'; } else { S.phase = 'lost'; S.last.lost = S.pot; S.next = [0, 0]; } } }
  post() { const S = this.S, m = starsFor(S); if (isDay(S.lv)) { const i = DAILY.indexOf(S.lv), o = S.days[S.day] || [0, 0, 0], d = m & 7; S.got = d; S.before = sum(S.stars); S.days = mergeDays(S.days, { [S.day]: o.map((x, j) => j === i ? x | d : x) }); S.phase = 'posted'; S.next = [0, 0]; S.pick = d & 1 ? DAILY.find((l, j) => !(S.days[S.day][j] & 1)) || S.lv : S.lv; return; }
    S.fresh = m & ~S.stars[S.lv]; S.got = m; S.before = sum(S.stars); S.stars = S.stars.map((x, i) => i === S.lv ? x | m : x); S.phase = 'posted'; S.next = [0, 0]; S.pick = S.hard ? S.lv : m & 1 ? this.best() : S.lv; }
  go() { const S = this.S, p = S.phase; S.next = [0, 0]; if (p === 'cards') { S.phase = S.stars.some(Boolean) ? 'map' : 'aim'; if (S.phase === 'map') this.newDay(); } else if (p === 'lost') this.level(S.lv); else this.level(S.pick); }
}
const thing2 = (lv, id) => LEVELS[lv].at[id] && thing(id, LEVELS[lv].at[id]);
export { rings };
// what a hit is worth: { n: new things, x: doubled by a hoop, gain }
export const worth = (S, ids) => { const l = [...new Set(ids)], n = l.filter((i) => !noThing(i) && !S.used.includes(i)).length, x = n ? 2 ** l.filter((i) => isHoop(i) && !S.hoops?.includes(i)).length : 1; return { n, x, gain: gainOf(S.used.length, n, x) }; };
