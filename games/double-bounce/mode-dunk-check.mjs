// DOUBLE BOUNCE: SLAM DUNK played in node by two whole players: two Sessions with the real physics, a bad line between them, bots at the keys.
// Until modes.js knows the mode, it is plugged into rules.js and online.js in memory (the hooks of versus.js and of this mode side by side).
//   (heavy: run it as  node tools/run.mjs games/double-bounce/mode-dunk-check.mjs ...  from the main folder)
//   node mode-dunk-check.mjs [all|parts|play|idle|refresh|view|rate] [dunk|dunkvs|both] [games] [bot 0] [bot 1] [lag] [first seed]
import { registerHooks } from 'node:module'; import { readFileSync, existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import * as M from './mode-dunk.js';
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log(c ? '  ok  ' : '  BAD ', t); };
const HOOKS = 'act step feel run rival'.split(' '), SHIM = `import * as A from './versus.js'; import * as B from './mode-dunk.js'; const X = [A, B], of = (s) => X.find((m) => m.on(s));
export const on = (s) => !!of(s), stage = (s) => of(s).stage(s), wish = (H) => of(H.se.s).wish(H), key = (s, me, c) => of(s)?.key(s, me, c) || null;
export const act = (s, ...a) => X.some((m) => m.act(s, ...a)), step = (s, ...a) => X.some((m) => m.step(s, ...a)), leave = (...a) => X.some((m) => m.leave(...a));
export const feel = (...a) => X.forEach((m) => m.feel(...a)), run = (...a) => X.forEach((m) => m.run(...a)), back = (...a) => X.forEach((m) => m.back(...a)), go = (...a) => X.forEach((m) => m.go(...a)), body = (...a) => X.forEach((m) => m.body(...a)), heard = (...a) => X.forEach((m) => m.heard(...a)), rival = (H, u, w) => { const m = of(H.se.s); if (m) m.rival(H, u, w); };`;
const here = new URL('.', import.meta.url).href, MODES = existsSync(new URL('modes.js', import.meta.url)) && /mode-dunk/.test(readFileSync(new URL('modes.js', import.meta.url), 'utf8'));
registerHooks({ load(url, ctx, next) {
  if (url === here + 'dunk-shim.js') return { format: 'module', source: SHIM, shortCircuit: true }; if (MODES || !/\/double-bounce\/(rules|online)\.js$/.test(url)) return next(url, ctx);
  const t = readFileSync(fileURLToPath(url), 'utf8'), n = t.replace(/from '\.\/(versus|modes)\.js'/, "from './dunk-shim.js'"); if (n === t) ok(false, url + ': no place for the mode'); return { format: 'module', source: n, shortCircuit: true };
}, resolve(spec, ctx, next) { return spec.endsWith('dunk-shim.js') ? { url: here + 'dunk-shim.js', shortCircuit: true } : next(spec, ctx); } });
console.log(MODES ? 'plugged in through modes.js' : 'plugged in in memory');
const { Session, Hands } = await import('./online.js'), { rng } = await import('./sim.mjs');
const [, , what = 'all', KIND = 'both', N = '6', B0 = 'average', B1 = B0, LAG = '80', SEED = '1'] = process.argv, kinds = KIND === 'both' ? ['dunk', 'dunkvs'] : [KIND], all = what === 'all', T00 = Date.now();

class Line { // reliable messages in order, fast ones may overtake or get lost
  constructor(lag, r) { Object.assign(this, { t: 0, q: [], lag, r, order: [0, 0], gen: 0 }); this.n = [this.end(0), this.end(1)]; }
  end(me) { const l = this, h = {}; let n = 0; return { me, isHost: !me, connected: true, seqIn: {}, h, on(k, f) { (h[k] ??= []).push(f); }, emit(k, d) { for (const f of h[k] || []) f(d); }, send(k, d) { l.post(me, k, d, 0); }, fast(k, d) { l.post(me, k, d, ++n); } }; }
  post(me, k, d, s) { if (!this.n[me].connected || s && this.r() < .02) return; let at = this.t + this.lag * (1 + this.r() * .4); if (!s) at = this.order[me] = Math.max(at, this.order[me]); this.q.push({ at, to: 1 - me, k, j: JSON.stringify(d), s, g: this.gen }); }
  run(t) { this.t = t; this.q.sort((a, b) => a.at - b.at); while (this.q.length && this.q[0].at <= t) { const m = this.q.shift(), n = this.n[m.to]; if (!n.connected || m.g !== this.gen) continue; if (m.s) { if (m.s <= (n.seqIn[m.k] || 0)) continue; n.seqIn[m.k] = m.s; } n.emit(m.k, m.j === undefined ? undefined : JSON.parse(m.j)); } }
}
export function game({ lag = 80, seed = 1, level = [B0, B1], idle = [], mode = 'normal' }) {
  const r = rng(seed * 31 + 7), line = new Line(lag, r), saved = [], skew = [5000, 91234.5], G = { t: 0, line, log: [[], []], gap: [] }; const mk = (i, res) => new Session({ net: line.n[i], now: () => G.t + skew[i], mode, resume: i ? null : res, save: (s) => { saved[i] = JSON.stringify(s); } }), hand = (i) => { const h = new Hands(G.se[i], level[i], rng(seed * 9 + i + 1)); h.idle = idle.includes(i); return h; };
  G.se = [mk(0), mk(1)]; G.hands = [hand(0), hand(1)];
  G.step = () => { G.t += 1000 / 60; line.run(G.t); G.se.forEach((s, i) => { G.hands[i].step(G.t); s.run(false); for (const [k, d] of s.take()) { if (/^dk|^go$/.test(k)) G.log[i].push([k, d, G.t / 1000]); G.hands[i].hear(k, d, G.t); G.on?.(i, k, d); } G.fx?.(i, s.floor.dk?.fx.splice(0) || []); }); };
  G.until = (f, sec) => { const e = G.t + sec * 1000; while (G.t < e) { G.step(); if (f(G.se[0].s)) return true; } return false; }; G.act = (i, a) => G.se[i].act(a);
  G.start = (kind) => { G.until(() => false, 1.6); G.act(0, { a: kind }); G.until((s) => M.on(s), 2); G.until(() => false, .5); G.act(0, { a: 'ready' }); G.act(1, { a: 'ready' }); G.until((s) => s.dunk.step === 'play', 2); G.t0 = G.t; };
  G.drop = () => { line.gen++; for (const n of line.n) { n.connected = false; n.emit('@close'); } }; G.open = () => { line.order = [G.t, G.t]; for (const n of line.n) { n.connected = true; n.seqIn = {}; n.emit('@open'); } };
  G.refresh = (i) => { G.drop(); for (let q = 0; q < 90; q++) G.step(); const n = line.n[i]; for (const k in n.h) delete n.h[k]; skew[i] = 777 - G.t; n.connected = false; G.se[i] = mk(i, saved[0] && JSON.parse(saved[0])); G.hands[i] = hand(i); G.open(); };
  return G;
}
const score = (s) => { const v = s?.dunk; return v ? JSON.stringify([v.step, v.used, v.pts, v.sc, v.lv, v.list.map((l) => l.t), v.won]) : ''; };
const tell = (v) => (v.kind === 'dunk' ? `${v.pts} points: ${v.list.map((l) => `${l.t}${l.name ? '(' + l.name + ')' : ''}x${l.c + 1}`).join(' ')}` : `${v.sc.join(' : ')}  ${v.list.map((l) => 'OB'[l.who] + l.t).join(' ')}`) + ` | ${JSON.stringify(v.stat)}`;

if (all || what === 'parts') {
  console.log('parts'); const h = { kind: 'dunk', y0: 3.5, y1: 3.5, at: -9, mv: null }, drop = (p, v) => { const b = M.wake({ p, v, at: 0, why: 'throw', c: 0 }), l = []; M.fly(b, h, 3.5, (n, x) => l.push(n)); return [b, l]; };
  const [b, l] = drop([2.4, 5], [0, 0]); ok(l[0] === 'bed' && l.filter((x) => x === 'bed').length >= 2 && !b.dead, 'a ball on the bed bounces and stays: ' + l.join(' ')); ok(drop([0, 5], [0, 0])[1].includes('ground'), 'between the beds it falls on the ground'); ok(drop([M.hoop(h, 1, 0).x, 5], [0, 0])[1][0] === 'basket', 'from straight above it goes in'); ok(drop([M.hoop(h, 1, 0).x + .33, 5], [0, 0])[1][0] !== 'basket', 'on the rim it does not');
  const A = [], B = [], p0 = { n: 1, by: 2, at: 0 }; A.push({ ...p0 }); B.push({ ...p0 }); const a = { n: 2, by: 0, pb: 2, at: 1.02 }, c = { n: 2, by: 1, pb: 2, at: 1.0 }, a2 = { n: 3, by: 0, pb: 0, at: 1.05 }; M.take(A, a); M.take(A, a2); M.take(A, c); M.take(B, c); M.take(B, a); M.take(B, a2); ok(JSON.stringify(A) === JSON.stringify(B) && A.at(-1).by === 1, 'both touch it: the earlier one has it, on both PCs');
}
if (all || what === 'play') for (const kind of kinds) for (const lag of process.argv[7] ? [+LAG] : [80, 150]) {
  const G = game({ lag, seed: +SEED }); let far = 0, n = 0, first = 0; G.on = (i, k, d) => { if (!i && k === 'dkpts') first ||= (G.t - G.t0) / 1000; }; G.start(kind); const st = G.step; G.step = () => { st(); const [a, b] = G.se.map((s) => s.floor.dk); if (a?.b && b?.b && a.b.n === b.b.n && a.b.sp && b.b.sp) { n++; if (Math.hypot(a.b.sp[0] - b.b.sp[0], a.b.sp[1] - b.b.sp[1]) > .45) far++; } };
  const fin = G.until((s) => s.dunk?.step === 'end', 500); ok(fin, `${kind}, lag ${lag}: over after ${((G.t - G.t0) / 1000).toFixed(0)} s, first points after ${first.toFixed(0)} s: ${tell(G.se[0].s.dunk)}`); ok(far / n < .06, `the ball is at the same place on both screens ${(100 - 100 * far / n).toFixed(1)} % of the time`);
  G.until(() => false, 1.5); ok(score(G.se[0].s) === score(G.se[1].s), 'same score on both'); const seq = G.log.map((l) => l.filter(([k]) => k !== 'go').map(([k, d]) => k + JSON.stringify(d)).join()); ok(seq[0] === seq[1], `same ${G.log[0].length} shouts in the same order on both`);
  G.act(1, { a: 'dkagain' }); ok(!G.until((s) => s.dunk?.step === 'play', 1), 'one alone changes nothing'); G.act(0, { a: 'dkagain' }); ok(G.until((s) => s.dunk?.step === 'play', 2), 'both: play again'); G.act(0, { a: 'menu' }); G.until(() => false, .5); ok(G.se.every((x) => x.s.ph === 'menu' && !x.s.dunk && !M.on(x.s)), 'back in the menu');
}
if (all || what === 'idle') for (const kind of kinds) for (const idle of [[0, 1], [0]]) { const G = game({ seed: 4, idle }); G.start(kind); G.until(() => false, idle.length > 1 ? 60 : 40); const v = G.se[0].s.dunk; ok(!idle.some((i) => v.sc[i]) && (idle.length === 1 || !v.pts && !v.stat.pass) && v.step !== 'intro', `${kind}: ${idle.length > 1 ? 'both do' : 'one does'} nothing: ${tell(v)}, tries used ${v.used}`); }
if (all || what === 'refresh') for (const kind of kinds) for (const who of [0, 1]) {
  const G = game({ seed: 6 + who }); G.start(kind); G.until((s) => s.dunk.pts > 0 && s.dunk.t > 14, 90); G.until(() => false, 2.1); const a = G.se[0].s.dunk, was = [a.pts, a.sc + '', a.used] + ''; G.refresh(who); G.until(() => false, 1); const b = G.se[0].s.dunk; ok(b && [b.pts, b.sc + '', b.used] + '' === was, `${kind}, ${who ? 'guest' : 'host'} refreshed: ${was} -> ${b && [b.pts, b.sc + '', b.used]}`);
  G.until(() => false, 3); const [x, y] = G.se.map((s) => M.clock(s.floor, s.now())); ok(Math.abs(x - y) < .035, `  clocks apart ${(1000 * (x - y)).toFixed(0)} ms`); ok(G.until((s) => s.dunk?.step === 'end', 400), '  played to the end: ' + tell(G.se[0].s.dunk)); G.until(() => false, 1.5); ok(score(G.se[0].s) === score(G.se[1].s), '  same score on both');
}
if (what === 'rate') for (const kind of kinds) {
  const T0 = Date.now(), P = [], first = [], len = [], w = [0, 0], S = {}, how = {}; let hang = 0, apart = 0; for (let q = 0; q < +N && Date.now() - T0 < 50000; q++) { const G = game({ seed: +SEED + q, lag: +LAG }); let f = 0; G.on = (i, k, d) => { if (!i && k === 'dkpts') f ||= (G.t - G.t0) / 1000; if (!i && k === 'dkmiss') how[d.why] = (how[d.why] || 0) + 1; }; G.fx = (i, l) => { if (!i) for (const [k] of l) how[k] = (how[k] || 0) + 1; }; G.start(kind); if (!G.until((s) => s.dunk.step === 'end', 500)) { hang++; console.log('  hung: ' + tell(G.se[0].s.dunk)); continue; } const v = G.se[0].s.dunk; P.push(kind === 'dunk' ? v.pts : v.sc.join(':')); first.push(f); len.push((G.t - G.t0) / 1000); if (v.won >= 0) w[v.won]++; for (const k in v.stat) { const x = [].concat(v.stat[k]).reduce((a, b) => a + b, 0); S[k] = +((S[k] || 0) + x).toFixed(1); } G.until(() => false, 1.5); if (score(G.se[0].s) !== score(G.se[1].s)) apart++; }
  const n = P.length || 1, avg = (l) => (l.reduce((a, b) => a + b, 0) / n).toFixed(0); console.log(`${kind} ${B0} + ${B1}, lag ${LAG}: ${n} games, ${kind === 'dunk' ? 'points ' + [...P].sort((a, b) => a - b).join(' ') + ', average ' + avg(P) : P.join(' ') + ', won ' + w.join(' : ')}\n   first points after ${avg(first)} s (longest ${Math.max(...first).toFixed(0)}), a game ${avg(len)} s, hung ${hang}, scores apart ${apart}\n   a game: ${Object.entries(S).map(([k, x]) => k + ' ' + (x / n).toFixed(1)).join(', ')}\n   ball: ${Object.entries(how).map(([k, x]) => k + ' ' + (x / n).toFixed(1)).join(', ')}  [${((Date.now() - T0) / 1000).toFixed(0)} s]`); if (hang || apart) bad++;
}
console.log(bad ? `${bad} BAD` : 'all good', `[${((Date.now() - T00) / 1000).toFixed(0)} s]`); process.exit(bad ? 1 : 0);
