// SEND IT!: what the two have done so far. Pure: no DOM, runs in node. The host owns the state s; both send what they did.
// s = { v, ph: 'cards' | 'lesson' | 'free' | a mode's word, step, done: [n, n], ready: [b, b], total: [n, n], best, most, tog, falls: [n, n], got: { trick: 1 his | 2 other's | 3 both } }
import * as M from './modes.js';
export const STEPS = [
  { t: 'Jump', l: 'Hold <b>→</b> to run. Press <b>SPACE</b> before the low wall.', pic: 'jump', x: 1, ok: (e) => ['over', 'diveroll', 'onto'].includes(e.id) || ((e.id === 'front' || e.id === 'back' || e.id === 'side') && e.x > 9) },
  { t: 'Vault', l: 'Press <b>SPACE</b> at the bright line, before a box.', pic: 'vault', x: 11, ok: (e) => ['speed', 'lazy', 'kong', 'double', 'dash', 'handflip', 'palm'].includes(e.id) },
  { t: 'Kong', l: 'Hold <b>S</b>. Press <b>SPACE</b> before a box.', pic: 'kong', x: 11, ok: (e) => e.id === 'kong' || e.id === 'double' },
  { t: 'Flip', l: 'Hold <b>S</b>. Press <b>SPACE</b> where the ground is free.', pic: 'flip', x: -5, ok: (e) => ['front', 'back', 'side'].includes(e.id) },
  { t: 'Combo', l: 'Do <b>4 tricks</b>. Do not stop running.', pic: 'combo', x: 1, ok: (e) => e.n >= 4 },
];
export const fresh = (lesson = true) => ({ v: 1, ph: 'cards', step: 0, lesson, done: [0, 0], ready: [false, false], total: [0, 0], best: 0, most: 0, tog: 0, falls: [0, 0], got: {}, lv: [0, 0], rec: {} });
export const label = (s) => (s.ph === 'cards' ? 'Start' : s.ph === 'lesson' ? `Lesson ${s.step + 1} of ${STEPS.length}` : M.of(s) ? M.of(s).name : `${s.total[0] + s.total[1]} points`);
export const spawn = (s, who) => M.spawn(s, who) || { x: s.ph === 'lesson' ? STEPS[s.step].x : 0, lane: s.ph === 'lesson' && s.step === 3 ? who + 1 : who + (s.ph === 'lesson' && s.step ? 0 : 1), dir: 1 };
function next(s, out) { s.ready = [false, false]; if (s.ph === 'cards') { s.ph = s.lesson ? 'lesson' : 'free'; s.step = 0; } else if (s.ph === 'lesson') { s.done = [0, 0]; if (++s.step >= STEPS.length) { s.ph = 'free'; s.step = 0; out.push({ k: 'ready' }); } } out.push({ k: 'stage' }); }
export function act(s, who, a, out) { if (M.act(s, who, a, out)) return; if (a === 'next' && (s.ph === 'cards' || s.ph === 'lesson')) { s.ready[who] = !s.ready[who]; if (s.ready[0] && s.ready[1]) next(s, out); } else if (a === 'lesson') { delete s.m; s.ph = 'lesson'; s.step = 0; s.done = [0, 0]; s.ready = [false, false]; out.push({ k: 'stage' }); } }
// the same trick by both within TOG seconds: both PCs tell the host at once, so the line's delay (up to .25 s) is part of the window
export const TOG = .9;
export function feel(s, who, e, out, t = 0, mem = {}) {
  M.feel(s, who, e, out); if (e.k === 'dare' && s.ph === 'free') { s.got ??= {}; const had = s.got[e.d] || 0; s.got[e.d] = had | (1 << who); if (s.got[e.d] !== had) out.push({ k: 'landed', who, d: e.d, both: s.got[e.d] === 3 }); } if (e.k === 'fall') s.falls[who]++; if (e.k === 'cash') { s.total[who] += e.sum; s.best = Math.max(s.best, e.sum); s.most = Math.max(s.most, e.n); }
  if (e.k !== 'trick') return; if (e.q > 0) { s.got ??= {}; s.got[e.id] = (s.got[e.id] || 0) | (1 << who); } if (s.ph === 'lesson' && !s.done[who] && STEPS[s.step].ok(e)) { s.done[who] = 1; out.push({ k: 'did', who, step: s.step }); if (s.done[0] && s.done[1]) s.go = 1.4; }
  if (s.m && s.ph !== 'roof') return; const o = mem[1 - who]; if (o && t - o.t < TOG && o.id === e.id && Math.abs(o.x - e.x) < 9 && e.id !== 'roll') { const p = 50; s.total[0] += p; s.total[1] += p; s.tog++; M.of(s)?.together?.(s); out.push({ k: 'together', name: e.name, p, id: e.id }); mem[1 - who] = null; mem[who] = null; } else mem[who] = { id: e.id, x: e.x, t };
}
export function step(s, dt, out) { if (M.step(s, dt, out)) return true; if (s.go > 0 && (s.go -= dt) <= 0) { delete s.go; next(s, out); return true; } return false; }
