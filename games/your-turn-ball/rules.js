// Your Turn, Ball: the rules. Run on the host only. No pictures, no three.js.
import { gadget, start, shot, makeWorld, DT, step } from './flight.js'; import { gh, wet, LEVELS, HOUSES, CHURCH } from './village.js';
const H = Math.hypot, r2 = (v) => Math.round(v * 100) / 100; export const TEAM = 'team', DUEL = 'duel', PAR = LEVELS.reduce((a, l) => a + l.par, 0);
export const starsOf = (lv, hits) => !hits ? 0 : hits === 1 ? 3 : hits <= LEVELS[lv].par ? 2 : hits <= LEVELS[lv].par + 1 ? 1 : 0;
export const teeOf = (lv) => { const [x, z] = LEVELS[lv].tee; return [x, r2(gh(x, z)), z]; };
export const hitterOf = (S) => S.mode === DUEL ? S.ball : 1 - S.ball;
// may the trampoline or fan stand here?
export function fits(S, x, z) { if (!Number.isFinite(x + z) || H(x, z) > 95 || wet(x, z, 1.5)) return false; const f = LEVELS[S.lv].flag; if (H(x - S.at[0], z - S.at[2]) < (S.mode === DUEL ? 14 : 5) || H(x - f[0], z - f[1]) < (S.mode === DUEL ? 9 : 5)) return false; for (const [a, b, w, d] of HOUSES) if (Math.abs(x - a) < w / 2 + 1.7 && Math.abs(z - b) < d / 2 + 1.7) return false; const c = CHURCH; if (Math.abs(x - c.x) < c.w / 2 + 1.7 && Math.abs(z - c.z) < c.d / 2 + 4) return false; if (H(x, z + 14) < 4) return false; return !LEVELS[S.lv].things.some((t) => H(t[2] - x, t[4] - z) < 3.6 && t[1] !== 'bell' && t[1] !== 'window'); }
export const extra = (S) => { const g = S.gad; if (!g || g.none) return []; const dx = g.x - S.at[0], dz = g.z - S.at[2], d = H(dx, dz) || 1, m = S.mode === DUEL && g.k === 'fan' ? -1 : 1; return [gadget(g.k, g.x, g.z, dx / d * m, dz / d * m)]; };
export const worldOf = (S) => makeWorld(S.lv, extra(S));
export class Rules {
  constructor({ out, save, done, saved }) { this.out = out; this.save = save; this.fin = done; this.S = { v: 1, phase: 'cards', ready: [0, 0], mode: TEAM, lv: 0, n: 0, run: 0, ball: 1, hits: 0, at: teeOf(0), gad: null, shot: null, last: null, card: [0, 0, 0], best: [0, 0, 0], chain: [0, 0, 0], duel: null, id: Math.random().toString(36).slice(2, 8) }; if (saved?.S?.v === 1) { Object.assign(this.S, saved.S); if (this.S.phase === 'fly' || this.S.phase === 'lie') this.aim(); if (this.S.phase === 'cards') this.S.ready = [0, 0]; } }
  up() { this.out(this.S); this.save?.({ S: this.S }, this.text()); }
  text() { const S = this.S; return S.mode === DUEL && S.duel ? `Against each other, ${S.duel.pts.join(' to ')}` : `${LEVELS[S.lv].name}, ${S.best.reduce((a, h, i) => a + starsOf(i, h), 0)} of 9 stars`; }
  aim() { const S = this.S; S.phase = 'aim'; S.gad = null; S.shot = null; S.n++; }
  hole(lv, ball) { const S = this.S; S.lv = lv; S.hits = 0; S.at = teeOf(lv); S.ball = ball; S.last = null; S.run++; this.aim(); }
  cmd(who, k, d = {}) { const S = this.S; clearTimeout(this.late);
    if (k === 'ready' && S.phase === 'cards') { S.ready[who] = d.on === false ? 0 : 1; if (S.ready[0] && S.ready[1]) S.phase = 'menu'; }
    else if (k === 'go' && ['menu', 'holed', 'end', 'aim'].includes(S.phase)) { const lv = Math.max(0, Math.min(2, d.lv | 0)); if (d.mode === DUEL) { S.mode = DUEL; S.duel = { i: 0, pts: [0, 0], d: [], log: [] }; this.hole(0, S.run % 2); } else { S.mode = TEAM; S.duel = null; if (d.fresh) S.card = [0, 0, 0]; this.hole(lv, 1 - S.ball); } }
    else if (k === 'menu' && S.phase !== 'cards') { S.phase = 'menu'; S.shot = null; S.gad = null; }
    else if (k === 'gad' && S.phase === 'aim') { const by = S.mode === DUEL ? 1 - S.ball : 1 - S.ball; if (who !== by) return false; if (!d.k) S.gad = S.mode === DUEL && d.none ? { none: 1 } : null; else { if (!(S.mode === DUEL ? ['back', 'fan'] : ['tramp', 'fan']).includes(d.k) || !fits(S, d.x, d.z)) return false; S.gad = { k: d.k, x: r2(d.x), z: r2(d.z) }; } }
    else if (k === 'hit' && S.phase === 'aim' && who === hitterOf(S)) { if (S.mode === DUEL && !S.gad) return false; if (!Number.isFinite(d.yaw + d.pow + d.loft)) return false; S.phase = 'fly'; S.shot = { n: S.n, yaw: d.yaw, pow: Math.max(0, Math.min(1, d.pow)), loft: Math.max(12, Math.min(65, d.loft)) }; }
    else if (k === 'done' && S.phase === 'fly' && who === S.ball && d.n === S.n) this.land(d);
    else if (k === 'retry' && S.mode === TEAM && ['aim', 'fly', 'lie', 'holed'].includes(S.phase)) { if (S.phase === 'aim' && !S.hits) return false; this.hole(S.lv, 1 - S.ball); }
    else if (k === 'next' && S.phase === 'holed') this.next(); else return false; this.up(); return true; }
  land(d) { const S = this.S; S.hits++; const inn = d.why === 'in'; S.last = { n: S.n, by: S.ball, why: d.why, d: r2(d.d), chain: d.c.length, first: S.hits === 1, t: d.t }; S.chain[S.lv] = Math.max(S.chain[S.lv], d.c.length); let p = d.p.map(r2);
    if (S.mode === DUEL) { S.duel.d[S.ball] = inn ? 0 : S.last.d; if (S.duel.i % 2) { const [a, b] = S.duel.d, w = Math.abs(a - b) < .05 ? -1 : a < b ? 0 : 1; if (w >= 0) S.duel.pts[w]++; else { S.duel.pts[0]++; S.duel.pts[1]++; } S.duel.log.push([a, b]); S.last.win = w; S.phase = 'holed'; } else S.phase = 'lie'; if (S.phase === 'lie') this.wait(2600); return; }
    if (inn) { S.card[S.lv] = S.hits; if (!S.best[S.lv] || S.hits < S.best[S.lv]) { S.last.record = true; S.best[S.lv] = S.hits; } S.phase = 'holed'; return; }
    if (d.why === 'out') p = [...S.at]; if (d.why === 'water') { const f = S.at, l = H(f[0] - p[0], f[2] - p[2]) || 1; for (let i = 0; i < 60 && wet(p[0], p[2], 1.6); i++) { p[0] += (f[0] - p[0]) / l * .5; p[2] += (f[2] - p[2]) / l * .5; } p[1] = gh(p[0], p[2]); p = p.map(r2); }
    S.to = p; S.phase = 'lie'; this.wait(1500); }
  wait(ms) { clearTimeout(this.late); this.late = setTimeout(() => this.after(), ms); }
  after() { const S = this.S; if (S.phase !== 'lie') return; if (S.mode === DUEL) { S.duel.i++; const lv = S.lv; S.hits = 0; S.ball = 1 - S.ball; S.at = teeOf(lv); this.aim(); } else { S.at = S.to; S.ball = 1 - S.ball; this.aim(); } this.up(); }
  next() { const S = this.S; if (S.mode === DUEL) { S.duel.i++; if (S.duel.i >= 6) { S.phase = 'end'; this.fin?.({ won: S.duel.pts[0] !== S.duel.pts[1], note: `Against each other: ${S.duel.pts.join(' to ')}`, id: S.id + S.run }); } else { S.duel.d = []; this.hole(S.duel.i / 2, S.duel.i / 2 % 2); } return; }
    if (S.card.every((h) => h > 0) && S.lv === 2) { const sum = S.card.reduce((a, b) => a + b, 0); S.phase = 'end'; S.sum = sum; this.fin?.({ won: sum <= PAR, note: `${sum} hits, par ${PAR}`, id: S.id + S.run }); } else this.hole((S.lv + 1) % 3, 1 - S.ball); }
}
// for the first moments on the watcher's page: the way he flies if nobody steers
export function guess(w, p, v, sec = 2.5) { const b = start(p, v), o = []; while (b.t < sec && !b.done && !b.hits.length) { step(w, b); o.push([b.t, ...b.p, ...b.v]); } void DT; return o; }
export const from = (S) => { const s = S.shot, y = S.at[1]; return [[S.at[0], y + .85, S.at[2]], shot(s.yaw, s.pow, s.loft)]; };
