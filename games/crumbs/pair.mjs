// two PCs in node with a slow line between them
import { Game } from './play.js'; import { rng } from './bot.js';
export function line(lag = .08, seed = 7, state = null) {
  const r = rng(seed), w = [], o = { clock: 0, g: [], rules: [], log: [], on: null, r, ms: 0 }; const mk = (me, state) => { const last = {}; const tx = (t, d, fast) => { const at = o.clock + lag * (1 + r() * .3); if (fast && r() < .02) return; w.push({ at: fast ? at : Math.max(at, last.t || 0), to: 1 - me, t, d: JSON.stringify(d), fast, s: last.s = (last.s || 0) + 1 }); if (!fast) last.t = Math.max(at, last.t || 0); }; const x = new Game({ me, host: me === 0, send: (t, d) => tx(t, d), fast: (t, d) => tx(t, d, true), state }); x.rtt = lag * 2; return x; };
  o.mk = mk; o.g = [mk(0, state), mk(1)]; o.g[1].send('hello', 1); const seen = [0, 0];
  o.tick = () => { o.clock += 1 / 60; for (let i = 0; i < w.length; i++) if (w[i].at <= o.clock) { const [m] = w.splice(i--, 1); if (m.fast) { if (m.s < seen[m.to]) continue; seen[m.to] = m.s; } o.g[m.to].recv(m.t, JSON.parse(m.d)); } for (const x of o.g) { x.step(); for (const e of x.out) { if (e.k === 'rule' && x.me === 0) o.rules.push(e.n + (e.d.why ? ':' + e.d.why : '')); o.on?.(x, e); } x.out.length = 0; for (const k of ['x', 'y', 'z']) if (!isFinite(x.b[k])) throw new Error('NaN ' + k + ' ' + x.b.mode); } };
  o.wait = (s, f) => { for (let i = 0; i < s * 60; i++) { f?.(); o.tick(); } }; o.until = (f, s, each) => { for (let i = 0; i < s * 60; i++) { if (f()) return i / 60; each?.(); o.tick(); } return null; }; return o;
}
