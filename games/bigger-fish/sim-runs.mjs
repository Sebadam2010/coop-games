import { THINGS } from './town.js'; import { FISH, DT } from './flight.js'; import { choose, human, SKILL, gauss } from './bot.js'; import { Core, WIN, MODE, SPOTS } from './rules.js';
import fs from 'node:fs'; import os from 'node:os'; import crypto from 'node:crypto'; import { cache } from './bot.js';
const D = import.meta.dirname, CF = os.tmpdir() + '/bigger-fish-' + crypto.createHash('md5').update(['flight.js', 'town.js'].map((f) => fs.readFileSync(D + '/' + f, 'utf8').split('// Where an empty')[0]).join('') + 'v1').digest('hex').slice(0, 8) + '.json'; try { for (const [k, v] of JSON.parse(fs.readFileSync(CF, 'utf8'))) cache.set(k, v); } catch {} // flights already worked out
const [, , , N = '12', opt = '', dif = 'normal'] = process.argv, useLine = !opt.includes('noline'), CASTS = MODE[dif].casts;
const LADDER = [['sardine', 'flyer'], ['bass', 'puffer'], ['tuna', 'sword'], ['shark'], ['whale']], TS = { bad: 110, average: 70, good: 42 }, STOP = { bad: 3, average: 4, good: 5 }, SEC = +(process.argv[6] || 13), TH = {};
const tug = (size, sk) => Math.abs(gauss()) * TS[sk] < WIN[size] * MODE[dif].wide && Math.abs(gauss()) * TS[sk] < WIN[size] * MODE[dif].wide; // one try
const avg = (a) => (a.length ? (a.reduce((p, q) => p + q, 0) / a.length) : 0);
for (const sk of opt.includes('only') ? [opt.split('-')[1]] : ['bad', 'average', 'good']) {
  const k = SKILL[sk], R = [], hitBy = {}, called = [0, 0], links = [], rows = [], want = [0, 0], air = [], lost = [0, 0], swung = [0, 0]; const t0 = Date.now();
  for (let r = 0; r < +N && Date.now() - t0 < SEC * 1000; r++) {
    const c = new Core({ mode: dif, cards: false }), casts = []; let n = 0;
    while (!c.S.over && n++ < 20) { const S = c.S; let st = ['worm']; const stop = STOP[sk] - Math.floor(Math.random() * 3); for (let i = 0; i < stop; i++) { lost[1]++; if (tug(i + 1, sk)) st.push(LADDER[i][Math.random() < .4 ? LADDER[i].length - 1 : 0]); else { lost[0]++; if (st.length < 2) { i--; lost[0]--; lost[1]--; continue; } st = st.slice(0, 2); break; } }
      S.stack = st; links.push(st.length); c.go('call'); const open = THINGS.filter((t) => !S.gone[t.id] && t.need <= FISH[st.at(-1)].size).sort((a, b) => { const P = SPOTS[S.spot], d = (t) => Math.hypot(t.x - P.x, t.y - P.y); return d(a) - d(b); }).slice(0, 3).sort(() => Math.random() - .5); for (const w of [0, 1]) if (open[w]) { c.cmd(w, 'call', open[w].id); called[1]++; } c.cmd(0, 'ok', 1); c.cmd(1, 'ok', 1); let row = 0;
      while (c.S.phase === 'aim') { const S = c.S, f = S.stack.at(-1), call = Object.fromEntries(S.calls.filter(Boolean).map((q) => [q, true])), o = choose(f, S.from.x, S.from.y, S.gone, call, S.row, S.stack.at(-2), k, useLine); c.cmd(S.aimer, 'fire', { a: o.o.a * Math.PI / 180, p: o.o.p, pn: S.pn }); const s = human(f, S.fl.x, S.fl.y, S.gone, o.o, k); air.push(s.n * DT); swung[1]++; if (s.swung) swung[0]++; if (o.want) { want[1]++; if (s.got.includes(o.want)) want[0]++; } c.landed(s); for (const h of S.last.got) { if (h.called) called[0]++; hitBy[h.id] = (hitBy[h.id] || 0) + 1; } row = Math.max(row, S.row); c.tick(3); }
      rows.push(row); { const q = TH[sk + (c.S.cast + 1)] ??= [0, 0, 0]; q[0]++; if (c.S.hits.length) q[1]++; q[2] += c.S.hits.reduce((a, h) => a + h.pay, 0); } if (c.S.phase === 'count') { c.cmd(0, 'ok', 1); c.cmd(1, 'ok', 1); } }
    R.push({ m: c.S.money, n: c.S.total, c: c.S.cast, l: c.S.stats.launches, w: c.S.over?.won });
  }
  const m = R.map((r) => r.m).sort((a, b) => a - b);
  console.log(`${sk.padEnd(8)} runs ${R.length} broken ${avg(R.map((r) => r.n)).toFixed(1)} casts ${avg(R.map((r) => r.c)).toFixed(1)} | money avg $${avg(m).toFixed(0)}, low ${m[0]}, mid ${m[m.length >> 1]}, high ${m.at(-1)}, goal reached ${(avg(R.map((r) => +!!r.w)) * 100).toFixed(0)}% | aimed-for hit ${(want[0] / want[1] * 100).toFixed(0)}% called hit ${(called[0] / called[1] * 100).toFixed(0)}% | links ${avg(links).toFixed(1)} best row avg ${avg(rows).toFixed(1)} max ${Math.max(...rows)} | swings ${(swung[0] / swung[1] * 100).toFixed(0)}% flight ${avg(air).toFixed(1)}s launches/run ${avg(R.map((r) => r.l)).toFixed(0)} tug lost ${(lost[0] / lost[1] * 100).toFixed(0)}%`);
  console.log('    each throw, hits something and pays:', Object.entries(TH).filter(([k]) => k.startsWith(sk)).map(([k, q]) => `${k.slice(sk.length)}: ${(q[1] / q[0] * 100).toFixed(0)}% $${(q[2] / q[0]).toFixed(0)} (${q[0]})`).join('  ')); console.log('    money, sorted tenths:', [.1, .3, .4, .5, .6, .7, .9].map((x) => m[Math.floor(x * m.length)]).join(' '));
  console.log('   ', THINGS.map((t) => `${t.id}:${((hitBy[t.id] || 0) / R.length * 100).toFixed(0)}`).join(' '));
}

try { fs.writeFileSync(CF, JSON.stringify([...cache])); } catch {}
