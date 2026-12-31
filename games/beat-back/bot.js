// A test player: presses real keys on this page, at the moments a person would. Only loaded with ?auto=1.
import { check, rng } from './rules.js';
export function bot({ sd = .02, bias = 0, wrong = 0, fail = () => false, seed = 5, hurry = 1, only = null, lazy = false } = {}) {
  const g = window.__game, r = rng(seed), gs = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r()), KEYS = ['KeyD', 'KeyF', 'KeyJ', 'KeyK']; let done = {}, stop = false; const log = [];
  const at = (songSec, f) => { const go = () => { const d = songSec + g.cal - g.clock.song(); if (d > .012) setTimeout(go, Math.max(1, d * 1000 - 10)); else { while (songSec + g.cal > g.clock.song()); f(); } }; go(); }, press = (code) => dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
  const beat = (G) => { for (let i = 0; i < 4000; i++) { const p = [], n = (G.vs ? [4, 6, 8][Math.min(2, G.turn >> 2)] : 4 + Math.min(4, G.layers.length >> 1)) + Math.floor(r() * 2); while (p.length < n) { const s = Math.floor(r() * 8) * 2 + (r() < .15 ? 1 : 0), l = Math.floor(r() * 4); if (s < 16 && !p.some((q) => q.s === s && (q.l === l || r() < .7))) p.push({ s, l }); } if (!check(G, p)) return p; } return [{ s: 0, l: 0 }]; };
  const k = setInterval(() => { if (stop) return clearInterval(k); const G = g.G; if (!G || !g.clock.running) return; const x = g.bar(), B = g.barLen, b = Math.floor(x + .06), s = G.segs.find((q) => q.b === b), last = G.segs.at(-1), one = (key, f) => { if (!done[key]) { done[key] = 1; f(); } }; if (only && !only.includes(g.seg())) return;
    if (last.ph === 'warm' && x > 1 * hurry && !G.ready[g.me]) one('w' + G.sid + b, () => press('Space')); if (last.ph === 'prep' && G.who === g.me && x > last.b + .3 * hurry) one('p' + last.b + b, () => press('Space'));
    if (s?.ph === 'make' && s.by === g.me) one('m' + b, () => { for (const n of beat(G)) at(b * B + g.noteT(n) + gs() * sd + bias, () => press(KEYS[n.l])); });
    if (s?.ph === 'copy' && (s.pl ?? 1 - s.by) === g.me && g.pat()) one('c' + b, () => { if (fail(G)) { if (G.vs) at(b * B + g.noteT({ s: 5 }), () => press('KeyK')); return; } for (const n of g.pat()) { const e = gs() * sd + bias; at(b * B + g.noteT(n) + e, () => press(KEYS[r() < wrong ? (n.l + 1) % 4 : n.l])); } });
    const jm = G.segs.find((q) => q.ph === 'jam'); if (jm && b === jm.b + 18 && !lazy) one('l' + jm.b + '/' + (G.rk || 0), () => at((jm.b + 19) * B + gs() * sd + bias, () => press('KeyD')));
    if (['jam', 'warm'].includes(g.seg())) one('j' + b + '/' + (G.rk || 0), () => { for (let i = 0; i < 5; i++) { const q = Math.floor(r() * 16); at(b * B + g.noteT({ s: q }), () => press(KEYS[Math.floor(r() * 4)])); } });
  }, 20); return { stop: () => { stop = true; }, log };
}
