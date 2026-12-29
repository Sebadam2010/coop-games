// Two real Cores joined by a fake network with lag and jitter, played by bots. No browser.
//   node sim.mjs [runs] [skill] [lag] [room]      skill: low | mid | good | idle (one player does nothing) | hold (both hold for ever)
import { Core } from './core.js'; import { ROOMS, W, D, radius, sizeOf, machR, windowOf, aimAt, mulberry, clamp, PR } from './rules.js';
const H = Math.hypot, DT = 1 / 120;
export const SKILL = { low: { sd: .115, miss: .03, think: .5, aim: .9 }, mid: { sd: .085, miss: .013, think: .3, aim: .5 }, good: { sd: .055, miss: .004, think: .15, aim: .25 } };
export function link(lag, rand) {
  let now = 0; const q = []; const cores = [null, null]; let last = [0, 0];
  const mk = (from) => ({ send: (t, d) => { const at = Math.max(last[from], now + lag + rand() * lag * .3); last[from] = at; q.push([at, 1 - from, t, JSON.stringify(d ?? null)]); }, fast: (t, d) => { if (rand() < .02) return; q.push([now + lag + rand() * lag * .3, 1 - from, t, JSON.stringify(d)]); } });
  return { cores, mk, adv(dt) { now += dt; q.sort((a, b) => a[0] - b[0]); while (q.length && q[0][0] <= now) { const m = q.shift(); cores[m[1]].recv(m[2], JSON.parse(m[3])); } } };
}
// A bot sees only its own screen.
export class Bot {
  constructor(core, sk, rand, idle) { this.c = core; this.k = sk; this.r = rand; this.idle = idle; this.t = 0; this.goal = null; this.err = 0; }
  gauss() { return Math.sqrt(-2 * Math.log(1 - this.r())) * Math.cos(6.283 * this.r()); }
  step(dt) {
    const c = this.c, S = c.S, i = c.input; this.t -= dt; if (!S) return; i.mx = i.mz = 0;
    if (S.phase === 'pick') { i.hold = false; if (S.votes && S.votes[c.me] < 0) c.cmd('vote', c.me, c.me ? (S.votes[0] >= 0 ? S.votes[0] : -1) : 0); return; } if (S.phase !== 'play') { i.hold = false; return; }
    if (this.idle === 'idle') return; if (this.idle === 'hold') { i.hold = true; return; }
    const me = c.pl[c.me], bro = c.pl[1 - c.me], b = c.b, size = sizeOf(S.mass), mine = b.m === 'fly' && b.p === c.me, his = (b.m === 'fly' || b.m === 'whip') && b.p === 1 - c.me;
    if (S.tut === 0) { this.go((c.me ? 8.5 : -8.5) - me.x, -me.z); return; }
    const target = S.machines.map((m, k) => ({ m, k })).filter((o) => o.m.n && !o.m.off).sort((a, d) => a.m.n - d.m.n)[0], ready = target && size >= target.m.n;
    // whose turn is next, and is this a smash?
    const lined = (p, from) => { if (!ready) return false; const dx = p.x - from.x, dz = p.z - from.z, d = H(dx, dz) || 1; return S.machines[aimAt(S, p.x, p.z, dx / d, dz / d, b.r)]?.n <= size && H(target.m.x - p.x, target.m.z - p.z) < 8; };
    if (mine) { const eta = b.eta; if (this.err === null) this.err = this.r() < this.k.miss ? -.2 : clamp(.13 + this.gauss() * this.k.sd, -.3, .8); i.hold = eta > this.err || b.t < .1 && b.wind; if (!i.hold) this.err = null; if (ready) this.spot(target.m, me); return; }
    if (this.err === undefined) this.err = null; this.err = null;
    if (his) { const hands = lined(bro, b); const eta = b.eta; this.eta = eta; i.hold = !hands && b.m === 'fly' && eta < .65; } else { // free ball
      const mineTurn = b.last === 1 - c.me || b.last < 0 && c.me === 0 || (c.idleW = (c.idleW || 0) + dt) > 1.6; i.hold = b.m === 'carry' && !b.dud && b.last !== c.me && ready && b.t < .8 ? false : !!mineTurn; if (b.m === 'fly') c.idleW = 0; if (me.flat > 0) i.hold = false; }
    if (this.t <= 0 || !this.goal) { this.t = this.k.think + this.r() * .5; this.goal = ready ? this.smashSpot(target.m) : this.best(his ? bro : b); this.goal.x += this.gauss() * this.k.aim; this.goal.z += this.gauss() * this.k.aim; }
    for (const l of c.lanes) if (c.inLane(me, l, 1)) { const dx = l.x2 - l.x, dz = l.z2 - l.z, s = ((me.x - l.x) * dz - (me.z - l.z) * dx) > 0 ? 1 : -1, L = H(dx, dz); this.go(dz / L * s * 3, -dx / L * s * 3); i.hold = false; return; }
    this.go(this.goal.x - me.x, this.goal.z - me.z);
  }
  go(x, z) { const l = H(x, z); if (l < .3) return; this.c.input.mx = x / l; this.c.input.mz = z / l; }
  spot(m, me) { const g = this.smashSpot(m); this.go(g.x - me.x, g.z - me.z); }
  smashSpot(m) { const cx = -m.x, cz = -m.z, l = H(cx, cz) || 1, q = machR(m) + 1.6; return { x: m.x + cx / l * q, z: m.z + cz / l * q }; }
  best(from) { const c = this.c; let bs = -1, g = { x: 0, z: 0 }; for (let k = 0; k < 14; k++) { const x = (this.r() * 2 - 1) * (W - 2.5), z = (this.r() * 2 - 1) * (D - 2), dx = x - from.x, dz = z - from.z, L = H(dx, dz); if (L < 7) continue; if (c.R.shred?.some((s) => H(s.x - x, s.z - z) < 4)) continue; let n = -L * .05 - H(x - c.pl[c.me].x, z - c.pl[c.me].z) * .12; for (const r of c.robots) { const t = clamp(((r.x - from.x) * dx + (r.z - from.z) * dz) / (L * L), 0, 1); if (H(r.x - from.x - dx * t, r.z - from.z - dz * t) < c.b.r + .5) n++; } if (n > bs) { bs = n; g = { x, z }; } } return g; }
}
export function play({ seed = 1, skill = 'mid', lag = .08, room = 0, max = 2400, mode, ups = [], onStep, mass }) {
  const rand = mulberry(seed), net = link(lag, rand), A = new Core({ me: 0, ...net.mk(0), seed }), B = new Core({ me: 1, ...net.mk(1), seed: seed + 9 }); net.cores[0] = A; net.cores[1] = B; A.rtt = B.rtt = lag * 2.3; if (room || ups.length) { A.S.ups = ups; A.S.mass = mass || 2; A.startRoom(room); } B.hello();
  const bots = [new Bot(A, SKILL[skill], rand, mode === 'hold' ? 'hold' : null), new Bot(B, SKILL[skill], rand, mode)]; const log = { rooms: [], hearts: [], jump: 0, jumpAt: '', bad: 0, inTime: 0, squashedAfterRelease: 0, alive: 0, n: 0, size: 0 }; let t = 0, r0 = -1, rt = 0;
  while (t < max) { t += DT; net.adv(DT); bots[0].step(DT); bots[1].step(DT); const pv = [A, B].map((c) => ({ ...c.vb })); A.step(DT); B.step(DT);
    [A, B].forEach((c, i) => { if (!c.S) return; const j = H(c.vb.x - pv[i].x, c.vb.z - pv[i].z); if (c.S.phase === 'play' && c.S.rt > .5 && j > log.jump) { log.jump = j; log.jumpAt = `pc${i} t${t.toFixed(1)} ${c.b.m} auth${c.b.auth} ghost${c.ghost}`; } if (j > 1) log.bad++; }); onStep?.(A, B, t);
    const S = A.S; if (S.phase === 'play') { log.n++; log.alive += A.robots.length; log.size = Math.max(log.size, sizeOf(S.mass)); } for (const e of A.out) if (e.k === 'clear') { log.rooms.push(+S.rt.toFixed(0)); log.hearts.push(S.hearts); } A.out.length = B.out.length = 0;
    if (S.phase === 'win' || S.phase === 'lose') { log.end = S.phase; log.room = S.room; break; } }
  log.end ??= 'timeout'; log.t = t; log.S = A.S; log.A = A; log.B = B; return log;
}
if (process.argv[1] === import.meta.filename) {
  const N = +(process.argv[2] || 60), lag = +(process.argv[4] || 80) / 1000, room = +(process.argv[5] || 0), sk = process.argv[3] || 'all';
  for (const skill of sk === 'all' ? ['low', 'mid', 'good'] : [sk]) { const mode = skill === 'idle' || skill === 'hold' ? skill : null; const r = []; const t0 = Date.now(); for (let i = 0; i < N; i++) r.push(play({ seed: i * 77 + 5, skill: mode ? 'mid' : skill, mode, lag, room, mass: [1.5, 2, 3, 4, 4, 5][room], max: mode ? 500 : 2400 }));
    const w = r.filter((x) => x.end === 'win'), avg = (a) => a.length ? (a.reduce((x, y) => x + y, 0) / a.length) : 0; const died = {}; r.forEach((x) => { if (x.end !== 'win') { const k = x.end + ' room ' + ((x.room ?? x.S.room) + 1); died[k] = (died[k] || 0) + 1; } });
    console.log(`${skill} lag ${lag * 1000}: win ${(w.length / N * 100).toFixed(0)}%  minutes ${(avg(r.map((x) => x.t)) / 60).toFixed(1)}  room secs ${ROOMS.map((_, i) => avg(r.map((x) => x.rooms[i]).filter((v) => v)).toFixed(0)).join('/')}  passes ${avg(r.map((x) => x.S.st.passes[0] + x.S.st.passes[1])).toFixed(0)} kills ${avg(r.map((x) => x.S.st.kills)).toFixed(0)} streak ${avg(r.map((x) => x.S.best)).toFixed(0)} flats ${avg(r.map((x) => x.S.st.flats[0] + x.S.st.flats[1])).toFixed(1)} early ${avg(r.map((x) => x.S.st.early[0] + x.S.st.early[1])).toFixed(1)} hurts ${avg(r.map((x) => x.S.st.hurts[0] + x.S.st.hurts[1])).toFixed(1)} alive ${avg(r.map((x) => x.alive / x.n)).toFixed(0)} biggest ${avg(r.map((x) => x.size)).toFixed(1)}  jump max ${Math.max(...r.map((x) => x.jump)).toFixed(2)} (${r.sort((a, b) => b.jump - a.jump)[0].jumpAt}) steps>1u ${avg(r.map((x) => x.bad)).toFixed(1)}  ends`, died, `${((Date.now() - t0) / 1000).toFixed(0)}s`); }
}
