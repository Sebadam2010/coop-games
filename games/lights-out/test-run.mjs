// node test-run.mjs   One whole run, dealt from the first hand to the end screen, by two bots with real mouse and keyboard on both pages.
// No skipping: only the pauses are 4x faster (the dark runs at normal speed). Split into browser sessions of about a minute; the run carries over in a file.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { tryCard, outlook, holeOf, bossLikes, isMat, matOf, slotCount, posOf, MAT, BOSSES } from './rules.js';
const FILE = path.join(os.tmpdir(), 'lights-out-run.json');
function plan(s) { const L = s.cs.filter((c) => c.at === 0), base = [0, 1].map((p) => outlook(s, p).win), T = [0, 1].map((p) => L.map((c) => ({ id: c.id, p, ...tryCard(s, p, c.c) }))); let best = { v: base[0] + base[1], m: [] }; for (const a of [null, ...T[0]]) for (const b of [null, ...T[1]]) { if (a && b && a.id === b.id) continue; const v = (a ? a.win : base[0]) + (b ? b.win : base[1]) - (a ? .02 : 0) - (b ? .02 : 0); if (v > best.v) best = { v, m: [a, b].filter(Boolean) }; } return best; }
export const runTest = ({ S, ok }) => async ({ host, guest, shot, wait, log }) => {
  const P = [host, guest], t0 = Date.now(), T = () => (Date.now() - t0) / 1000, mem = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { trail: [], tricks: [], losses: 0, hands: 0, cat: {} }; if (mem.save) { await host.evaluate((j) => __game.load(j), mem.save); await wait(600); }
  const go = async (p, x, z, steps = 3) => { const q = await p.evaluate(([x, z]) => __game.screen(x, z), [x, z]); await p.mouse.move(q.x, q.y, { steps }); }, click = async (p, sel) => { const b = await p.evaluate((q) => { const e = document.querySelector(q); if (!e || e.disabled) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel); if (!b) return false; await p.mouse.move(...b); await p.mouse.down(); await p.mouse.up(); return true; }, note = (w) => { if (mem.trail.at(-1) !== w) mem.trail.push(w); };
  let n = -1, pl = null, todo = [], bait = null, done = {}, once = (k) => done[k] ? false : (done[k] = 1), holding = false, darkSeen = 0;
  while (T() < 62) {
    const [s, g] = await Promise.all(P.map(S)); if (!s.phase || s.phase !== g.phase || s.n !== g.n) { await wait(60); continue; } const key = s.boss + s.phase + s.n + ':' + mem.losses; note('boss' + (s.boss + 1));
    if (s.phase !== 'river' && holding) { holding = false; for (const p of P) await p.mouse.up(); }
    if (s.phase === 'intro') { if (once(key)) await Promise.all(P.map((p) => click(p, '[data-a=skip]'))); }
    else if (s.phase === 'plan') {
      if (T() > 46) { ok(s.bank === g.bank && s.bossBank === g.bossBank && s.cs.every((c, i) => c.c === g.cs[i].c && c.at === g.cs[i].at), 'both pages agree on the table'); mem.save = await host.evaluate(() => __game.save()); break; }
      if (once(key)) { mem.hands++; pl = plan(s); todo = pl.m.slice(); for (const [i, m] of todo.entries()) { const c = s.cs[m.id]; await go(P[i], c.x, c.z); await P[i].mouse.down(); await P[i].mouse.up(); } const long = pl.v > 1.1 && s.bank > BOSSES[s.boss].stake[1] * 6 ? 1 : 0; await host.keyboard.press(String(long + 1)); await wait(120); await click(guest, `[data-a=vote][data-v="${long}"]`); }
      else if (s.votes[0] == null || s.votes[1] == null) { for (const p of P) await p.keyboard.press('1'); }
    } else if (s.phase === 'dark') {
      darkSeen++; const h = s.l.h, H = P[h], X = P[1 - h], x = h ? s : g, loose = x.cs.filter((c) => c.at === 0), wind = x.arm?.st === 1, lady = BOSSES[s.boss].id === 'lady', t = todo[0], junk = loose.filter((c) => !todo.some((q) => q.id === c.id)).sort((a, b) => bossLikes(s, a.c) - bossLikes(s, b.c))[0]; if (s.l.air != null) { await wait(50); continue; }
      if (wind && s.tricks.includes('rubber') && !s.rub) await X.keyboard.press('e');
      if (t && x.arm?.st === 3 && x.arm.id === t.id) { const c = x.cs[t.id]; await go(X, c.x, c.z, 1); await X.mouse.down(); await go(X, 0, 1.4, 3); await X.mouse.up(); continue; }
      if (wind && junk && !lady) { if (bait !== junk.id) { bait = junk.id; await go(H, junk.x, junk.z, 2); } await wait(40); continue; } bait = null;
      if (wind && junk && lady) { await go(X, junk.x, junk.z, 1); await X.mouse.down(); for (let i = 0; i < 4; i++) await go(X, i % 2 ? 1.6 : -1.6, .6, 4); await go(X, 0, .4, 2); await X.mouse.up(); continue; }
      if (s.l.heat > .8 && s.t > 2) { await H.keyboard.press('Space'); await wait(120); continue; }
      if (!t || !(x.cs[t.id].at === 0)) { if (t && x.cs[t.id].at !== 1 && x.cs[t.id].at !== 2) todo.shift(); await wait(40); continue; }
      const c = x.cs[t.id]; await go(H, c.x, c.z); await wait(260); if (x.arm?.st === 2) continue; const d = x.cs.find((q) => q.c === t.drop), full = d && isMat(d.at) && matOf(d.at) === t.p, slots = [...Array(slotCount(x)).keys()].map((i) => MAT + t.p * 5 + i), at = full ? d.at : slots.find((a) => !x.cs.some((q) => q.at === a)) ?? slots[0], [ax, az] = posOf(at); const y = await S(X); if (y.phase !== 'dark' || y.arm?.st === 1 && lady) continue; await go(X, y.cs[t.id].x, y.cs[t.id].z); await X.mouse.down(); await go(X, ax, az, 7); await X.mouse.up(); await wait(200);
    } else if (s.phase === 'bet') { for (const [i, p] of P.entries()) if (s.play[i] == null) { const v = s.eq[i] >= .25 ? 1 : 0; if (i) await click(p, `[data-a=play][data-v="${v}"]`); else await p.keyboard.press(String(v + 1)); } }
    else if (s.phase === 'river') { if (!holding) { holding = true; for (const p of P) { await p.mouse.move(560, 220); await p.mouse.down(); } } }
    else if (s.phase === 'show') { if (once(key)) { const r = s.res; log(`  boss ${s.boss + 1} hand ${s.bossHand}: ${r.h.map((q) => q.r + (q.e ? ' ' + q.e.name : '')).join(' / ')} vs ${r.boss.name}, bank ${s.bank}, boss ${s.bossBank}`); } }
    else if (s.phase === 'trick') { if (once(key)) { await click(host, '.trick[data-v="0"]'); await wait(200); await click(guest, '.trick[data-v="0"]'); mem.tricks.push(s.offer[0]); note('trick ' + s.offer[0]); } }
    else if (s.phase === 'lose' || s.phase === 'win') {
      const w = s.phase; await wait(900); await shot('run_' + w); const st = s.stats; ok(st.won + st.lost + st.folds <= st.hands * 2 && st.hands === s.n, `${w} screen after ${s.n} hands: ${st.won} won, ${st.lost} lost, ${st.folds} folded, ${st.steals} steals (${st.junk} junk), ${st.snatch} snatched back, ${st.tosses} tosses`); note(w);
      await click(host, '[data-a=again]'); await wait(300); await click(guest, '[data-a=again]'); await guest.waitForFunction(() => __game.state().phase === 'intro' && __game.state().bank === 600, null, { timeout: 5000 }); ok(true, 'play again starts a new run'); if (w === 'win') { ok(s.boss === 2 && s.tricks.length === 2, 'all three bosses beaten with tricks ' + s.tricks); mem.done = 1; break; } mem.losses++; mem.trail = []; mem.tricks = [];
    }
    await wait(45);
  }
  if (!mem.done && T() >= 62) { ok(false, 'no hand boundary for a minute'); } fs.writeFileSync(FILE, JSON.stringify(mem)); log('trail:', mem.trail.join(' > '), `(${mem.hands} hands, ${mem.losses} lost runs)`);
};
if (process.argv[1] === import.meta.filename) { fs.rmSync(FILE, { force: true }); let i = 0; for (; i < 24; i++) { const r = spawnSync(process.execPath, ['test.mjs', 'run'], { cwd: import.meta.dirname, encoding: 'utf8' }); console.log(`-- session ${i + 1}\n` + r.stdout + r.stderr); if (r.status) { process.exitCode = 1; break; } if (JSON.parse(fs.readFileSync(FILE, 'utf8')).done) { console.log(`WHOLE RUN PASSED in ${i + 1} browser sessions`); break; } } fs.rmSync(FILE, { force: true }); if (i === 24) process.exitCode = 1; }
