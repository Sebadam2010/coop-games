// Your Turn, Ball: the rules. Run on the host only. No pictures, no three.js.
import { gadget, start, shot, makeWorld, DT, step, HARD, clear } from './flight.js'; import { gh, wet, use, LEVELS, L } from './lands.js';
const H = Math.hypot, r2 = (v) => Math.round(v * 100) / 100, N = LEVELS.length, zero = () => Array(N).fill(0); export const TEAM = 'team', DUEL = 'duel', PAR = LEVELS.reduce((a, l) => a + l.par, 0);
export const DUELS = LEVELS.map((l, i) => l.duel || i === 0 ? i : -1).filter((i) => i >= 0);
export const starsOf = (lv, hits) => !hits ? 0 : hits === 1 ? 3 : hits <= LEVELS[lv].par ? 2 : hits <= LEVELS[lv].par + 2 ? 1 : 0;
export const teeOf = (lv) => { const q = LEVELS[lv]; use(q.land); return [q.tee[0], r2(q.tee[2] ?? gh(q.tee[0], q.tee[1])), q.tee[1]]; };
export const hitterOf = (S) => S.mode === DUEL ? S.ball : 1 - S.ball;
// may the trampoline or fan stand here?
export function fits(S, x, z) { if (!Number.isFinite(x + z)) return false; const q = LEVELS[S.lv], f = q.flag, d = S.mode === DUEL; use(q.land); if (H(x, z) > (L.limit || 98) - 3 || wet(x, z, 1.5) || H(x - S.at[0], z - S.at[2]) < (d ? 14 : 5) || H(x - f[0], z - f[1]) < (d ? 9 : q.keep || 7) || !clear(x, z, 1.8)) return false; return !q.things.some((t) => { const [k, a, b] = Array.isArray(t) ? [t[1], t[2], t[4]] : [t.kind, t.x, t.z]; return a !== undefined && H(a - x, b - z) < 3.8 && k !== 'bell' && k !== 'window'; }); }
export const extra = (S) => { const g = S.gad; if (!g || g.none) return []; const dx = g.x - S.at[0], dz = g.z - S.at[2], d = H(dx, dz) || 1, m = S.mode === DUEL && g.k === 'fan' ? -1 : 1; use(LEVELS[S.lv].land); return [gadget(g.k, g.x, g.z, dx / d * m, dz / d * m)]; };
export const worldOf = (S) => makeWorld(S.lv, extra(S), { hard: S.hard, wind: S.wind, gone: S.gone });
export class Rules {
  constructor({ out, save, done, saved }) { this.out = out; this.save = save; this.fin = done; this.S = { v: 2, phase: 'cards', ready: [0, 0], mode: TEAM, hard: 1, lv: 0, n: 0, run: 0, ball: 1, hits: 0, at: teeOf(0), wind: null, gone: [], gad: null, shot: null, last: null, card: zero(), best: HARD.map(zero), who: HARD.map(zero), chain: zero(), duel: null, id: Math.random().toString(36).slice(2, 8) }; if (saved?.S?.v === 2 && saved.S.card?.length === N) { Object.assign(this.S, saved.S); if (this.S.phase === 'fly' || this.S.phase === 'lie') this.aim(); if (this.S.phase === 'cards') this.S.ready = [0, 0]; } else if (saved?.S?.v === 1) { const o = saved.S; for (let i = 0; i < 3; i++) this.S.chain[i] = o.chain?.[i] | 0; } }
  up() { this.out(this.S); this.save?.({ S: this.S }, this.text()); }
  stars(h = this.S.hard) { return this.S.best[h].reduce((a, x, i) => a + starsOf(i, x), 0); }
  text() { const S = this.S; return S.mode === DUEL && S.duel ? `Against each other, ${S.duel.pts.join(' to ')}` : `${HARD[S.hard].name}: hole ${S.lv + 1}, ${this.stars()} of ${N * 3} stars`; }
  aim() { const S = this.S; S.phase = 'aim'; S.gad = null; S.shot = null; S.n++; S.wind = null; if (LEVELS[S.lv].wind) { const a = Math.random() * 6.283, f = 2.2 + Math.random() * 2.3; S.wind = [r2(Math.sin(a) * f), r2(Math.cos(a) * f)]; } }
  hole(lv, ball) { const S = this.S; S.lv = lv; S.hits = 0; S.at = teeOf(lv); S.ball = ball; S.last = null; S.gone = []; S.run++; this.aim(); }
  cmd(who, k, d = {}) { const S = this.S; clearTimeout(this.late);
    if (k === 'ready' && S.phase === 'cards') { S.ready[who] = d.on === false ? 0 : 1; if (S.ready[0] && S.ready[1]) S.phase = 'menu'; }
    else if (k === 'hard' && S.phase === 'menu' && HARD[d.v]) { S.hard = d.v; S.card = zero(); }
    else if (k === 'go' && ['menu', 'holed', 'end', 'aim'].includes(S.phase)) { const lv = Math.max(0, Math.min(N - 1, d.lv | 0)); if (d.mode === DUEL) { S.mode = DUEL; S.duel = { i: 0, pts: [0, 0], d: [], log: [] }; this.hole(DUELS[0], S.run % 2); } else { S.mode = TEAM; S.duel = null; if (d.fresh) S.card = zero(); this.hole(lv, 1 - S.ball); } }
    else if (k === 'menu' && S.phase !== 'cards') { S.phase = 'menu'; S.shot = null; S.gad = null; }
    else if (k === 'gad' && S.phase === 'aim') { if (who !== 1 - S.ball) return false; if (!d.k) S.gad = S.mode === DUEL && d.none ? { none: 1 } : null; else { if (!(S.mode === DUEL ? ['back', 'fan'] : ['tramp', 'fan']).includes(d.k) || !fits(S, d.x, d.z)) return false; S.gad = { k: d.k, x: r2(d.x), z: r2(d.z) }; } }
    else if (k === 'hit' && S.phase === 'aim' && who === hitterOf(S)) { if (S.mode === DUEL && !S.gad) return false; if (!Number.isFinite(d.yaw + d.pow + d.loft)) return false; S.phase = 'fly'; S.shot = { n: S.n, yaw: d.yaw, pow: Math.max(0, Math.min(1, d.pow)), loft: Math.max(8, Math.min(76, d.loft)), wt: Number.isFinite(d.wt) ? Math.max(0, d.wt) : 0 }; }
    else if (k === 'done' && S.phase === 'fly' && who === S.ball && d.n === S.n) this.land(d);
    else if (k === 'retry' && S.mode === TEAM && ['aim', 'fly', 'lie', 'holed'].includes(S.phase)) { if (S.phase === 'aim' && !S.hits) return false; this.hole(S.lv, 1 - S.ball); }
    else if (k === 'skip' && S.mode === TEAM && ['aim', 'fly', 'lie'].includes(S.phase)) this.hole((S.lv + 1) % N, 1 - S.ball);
    else if (k === 'next' && S.phase === 'holed') this.next(); else return false; this.up(); return true; }
  land(d) { const S = this.S; S.hits++; const inn = d.why === 'in'; S.last = { n: S.n, by: S.ball, why: d.why, d: r2(d.d), chain: d.c.length, first: S.hits === 1, t: d.t }; if (d.c.length > S.chain[S.lv]) { S.chain[S.lv] = d.c.length; S.last.most = d.c.length > 3; } let p = d.p.map(r2); if (S.mode === TEAM && Array.isArray(d.down)) S.gone = [...new Set([...S.gone, ...d.down])].slice(0, 200);
    if (S.mode === DUEL) { S.duel.d[S.ball] = inn ? 0 : S.last.d; if (S.duel.i % 2) { const [a, b] = S.duel.d, w = Math.abs(a - b) < .05 ? -1 : a < b ? 0 : 1; if (w >= 0) S.duel.pts[w]++; else { S.duel.pts[0]++; S.duel.pts[1]++; } S.duel.log.push([a, b]); S.last.win = w; S.phase = 'holed'; } else S.phase = 'lie'; if (S.phase === 'lie') this.wait(2600); return; }
    if (inn) { S.card[S.lv] = S.hits; const best = S.best[S.hard]; if (!best[S.lv] || S.hits < best[S.lv]) { S.last.record = !!best[S.lv]; best[S.lv] = S.hits; } S.phase = 'holed'; return; }
    if (d.why === 'out' || LEVELS[S.lv].on) p = [...S.at]; else if (d.why === 'water') { const f = S.at, l = H(f[0] - p[0], f[2] - p[2]) || 1; use(LEVELS[S.lv].land); for (let i = 0; i < 400 && wet(p[0], p[2], 1.6); i++) { p[0] += (f[0] - p[0]) / l * .5; p[2] += (f[2] - p[2]) / l * .5; } if (wet(p[0], p[2], .5)) p = [...f]; p[1] = gh(p[0], p[2]); p = p.map(r2); }
    S.to = p; S.phase = 'lie'; this.wait(1500); }
  wait(ms) { clearTimeout(this.late); this.late = setTimeout(() => this.after(), ms); }
  after() { const S = this.S; if (S.phase !== 'lie') return; if (S.mode === DUEL) { S.duel.i++; S.hits = 0; S.ball = 1 - S.ball; S.at = teeOf(S.lv); this.aim(); } else { S.at = S.to; S.ball = 1 - S.ball; this.aim(); } this.up(); }
  next() { const S = this.S; if (S.mode === DUEL) { S.duel.i++; if (S.duel.i >= DUELS.length * 2) { S.phase = 'end'; this.fin?.({ won: S.duel.pts[0] !== S.duel.pts[1], note: `Against each other: ${S.duel.pts.join(' to ')}`, id: S.id + S.run }); } else { S.duel.d = []; this.hole(DUELS[S.duel.i / 2], S.duel.i / 2 % 2); } return; }
    if (S.card.every((h) => h > 0) && S.lv === N - 1) { const sum = S.card.reduce((a, b) => a + b, 0); S.phase = 'end'; S.sum = sum; this.fin?.({ won: sum <= PAR, note: `${HARD[S.hard].name}, ${N} holes: ${sum} hits, par ${PAR}`, id: S.id + S.run }); } else this.hole((S.lv + 1) % N, 1 - S.ball); }
}
// for the first moments on the watcher's page: the way he flies if nobody steers
export function guess(w, p, v, wt = 0, sec = 2.5) { const b = start(p, v, wt, w.arm0), o = []; while (b.t < sec && !b.done && !b.hits.length) { step(w, b); o.push([b.t, ...b.p, ...b.v]); } void DT; return o; }
export const from = (S) => { const s = S.shot, y = S.at[1]; return [[S.at[0], y + .85, S.at[2]], shot(s.yaw, s.pow, s.loft)]; };
