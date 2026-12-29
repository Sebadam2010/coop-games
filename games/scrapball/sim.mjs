// Two real Cores joined by a fake network with lag and jitter, played by bots. No browser.
//   node sim.mjs [runs] [skill] [lag] [room]      skill: low | mid | good | idle (one player does nothing) | hold (both hold for ever)
import { Core } from './core.js'; import { ROOMS, mulberry, sizeOf } from './rules.js'; import { Bot, SKILL } from './bot.js';
const H = Math.hypot, DT = 1 / 120;
export function link(lag, rand) {
  let now = 0; const q = []; const cores = [null, null]; let last = [0, 0];
  const mk = (from) => ({ send: (t, d) => { const at = Math.max(last[from], now + lag + rand() * lag * .3); last[from] = at; q.push([at, 1 - from, t, JSON.stringify(d ?? null)]); }, fast: (t, d) => { if (rand() < .02) return; q.push([now + lag + rand() * lag * .3, 1 - from, t, JSON.stringify(d)]); } });
  return { cores, mk, adv(dt) { now += dt; q.sort((a, b) => a[0] - b[0]); while (q.length && q[0][0] <= now) { const m = q.shift(); cores[m[1]].recv(m[2], JSON.parse(m[3])); } } };
}
export function play({ diff = 'normal', seed = 1, skill = 'mid', lag = .08, room = 0, max = 2400, mode, ups = [], onStep, mass }) {
  const rand = mulberry(seed), net = link(lag, rand), A = new Core({ me: 0, ...net.mk(0), seed, mode: diff }), B = new Core({ me: 1, ...net.mk(1), seed: seed + 9 }); net.cores[0] = A; net.cores[1] = B; A.rtt = B.rtt = lag * 2.3; if (room || ups.length) { A.S.ups = ups; A.S.mass = mass || 2; A.startRoom(room); } B.hello();
  const bots = [new Bot(A, SKILL[skill], rand, mode === 'hold' ? 'hold' : null), new Bot(B, SKILL[skill], rand, mode)]; const log = { rooms: [], hearts: [], jump: 0, jumpAt: '', bad: 0, inTime: 0, squashedAfterRelease: 0, alive: 0, n: 0, size: 0 }; let t = 0, r0 = -1, rt = 0;
  while (t < max) { t += DT; net.adv(DT); bots[0].step(DT); bots[1].step(DT); const pv = [A, B].map((c) => ({ ...c.vb })); A.step(DT); B.step(DT);
    [A, B].forEach((c, i) => { if (!c.S) return; const j = H(c.vb.x - pv[i].x, c.vb.z - pv[i].z); if (c.S.phase === 'play' && c.S.rt > .5 && j > log.jump) { log.jump = j; log.jumpAt = `pc${i} t${t.toFixed(1)} ${c.b.m} auth${c.b.auth} ghost${c.ghost}`; } if (j > 1) log.bad++; }); onStep?.(A, B, t);
    const S = A.S; if (S.phase === 'play') { log.n++; log.alive += A.robots.length; log.size = Math.max(log.size, sizeOf(S.mass)); } for (const e of A.out) if (e.k === 'clear') { log.rooms.push(+S.rt.toFixed(0)); log.hearts.push(S.hearts); } A.out.length = B.out.length = 0;
    if (S.phase === 'win' || S.phase === 'lose') { log.end = S.phase; log.room = S.room; break; } }
  log.end ??= 'timeout'; log.t = t; log.S = A.S; log.A = A; log.B = B; return log;
}
if (process.argv[1] === import.meta.filename) {
  const N = +(process.argv[2] || 60), lag = +(process.argv[4] || 80) / 1000, room = +(process.argv[5] || 0), sk = process.argv[3] || 'all';
  for (const skill of sk === 'all' ? ['low', 'mid', 'good'] : [sk]) { const mode = skill === 'idle' || skill === 'hold' ? skill : null; const r = []; const t0 = Date.now(); for (let i = 0; i < N; i++) r.push(play({ diff: process.env.MODE || 'normal', seed: i * 77 + 5, skill: mode ? 'mid' : skill, mode, lag, room, mass: [1.5, 2, 3, 4, 4, 5][room], max: mode ? 500 : 2400 }));
    const w = r.filter((x) => x.end === 'win'), avg = (a) => a.length ? (a.reduce((x, y) => x + y, 0) / a.length) : 0; const died = {}; r.forEach((x) => { if (x.end !== 'win') { const k = x.end + ' room ' + ((x.room ?? x.S.room) + 1); died[k] = (died[k] || 0) + 1; } });
    console.log(`${skill} lag ${lag * 1000}: win ${(w.length / N * 100).toFixed(0)}%  minutes ${(avg(r.map((x) => x.t)) / 60).toFixed(1)}  room secs ${ROOMS.map((_, i) => avg(r.map((x) => x.rooms[i]).filter((v) => v)).toFixed(0)).join('/')}  passes ${avg(r.map((x) => x.S.st.passes[0] + x.S.st.passes[1])).toFixed(0)} kills ${avg(r.map((x) => x.S.st.kills)).toFixed(0)} streak ${avg(r.map((x) => x.S.best)).toFixed(0)} flats ${avg(r.map((x) => x.S.st.flats[0] + x.S.st.flats[1])).toFixed(1)} early ${avg(r.map((x) => x.S.st.early[0] + x.S.st.early[1])).toFixed(1)} hurts ${avg(r.map((x) => x.S.st.hurts[0] + x.S.st.hurts[1])).toFixed(1)} alive ${avg(r.map((x) => x.alive / x.n)).toFixed(0)} biggest ${avg(r.map((x) => x.size)).toFixed(1)}  jump max ${Math.max(...r.map((x) => x.jump)).toFixed(2)} (${r.sort((a, b) => b.jump - a.jump)[0].jumpAt}) steps>1u ${avg(r.map((x) => x.bad)).toFixed(1)}  ends`, died, `${((Date.now() - t0) / 1000).toFixed(0)}s`); }
}
