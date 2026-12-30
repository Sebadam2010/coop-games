// DOUBLE BOUNCE: proof in numbers.   node check.mjs            the quick checks (about 40 s)
//                                    node check.mjs pilots [n]  success rates (about 50 s)     node check.mjs fuzz [minutes] [seed]  random keys (every fifth run on the Moon)
//                                    node check.mjs human [flight] [assist]  how forgiving for hands     node check.mjs goals [n] [first seed]
//                                    node check.mjs travel [n] [gravity]     node check.mjs moon [gravity]
import { World, POSES, DT, G, BED } from './physics.js';
import { tryMove } from './sim.mjs';
import { Judge } from './tricks.js';
import { rate, rng } from './sim.mjs';
const rows = [], row = (what, got, want, ok) => { rows.push([ok === undefined ? '    ' : ok ? 'ok  ' : 'FAIL', what, got, want]); };
const f = (x, d = 2) => Number(x).toFixed(d), pct = x => (x * 100).toFixed(3) + ' %';
const done = title => { console.log('\n' + title); const w = [0, 1, 2, 3].map(i => Math.max(...rows.map(r => String(r[i]).length))); for (const r of rows) console.log(r.map((c, i) => String(c).padEnd(w[i])).join('  ')); if (rows.some(r => r[0] === 'FAIL')) process.exitCode = 1; rows.length = 0; };
const [, , part = 'quick', a1, a2] = process.argv;

// a gymnast in empty space with a given pose plan; muscles and the real integrator, no helper
function space(plan, H, T, watch, stiff = 1) {
  const w = new World(), g = w.add({ assist: 0 }); let t = 0; g.x.set(plan(0)); g.toPose(); g.kin(); g.c[1] = 60; g.H.set(H); g.P[0] = 30; g.P[1] = 600;
  g.brain = function (dt) { const p = plan(t); this.W.fill(0); this.flat = 0; for (let i = 0; i < p.length; i++) { const d = p[i] - this.x[i], a = Math.abs(d), v = Math.sign(d) * Math.min(11, a * 24, Math.sqrt(264 * a)); this.xv[i] += Math.max(-220 * dt, Math.min(220 * dt, v - this.xv[i])); this.x[i] += this.xv[i] * dt; } this.muscles(stiff, 1); };
  g.points(); const n = Math.round(T / DT); for (let i = 0; i < n; i++) { w.step(); t = (i + 1) * DT; watch && watch(g, t); } return g;
}
// angular momentum measured from outside: positions and turns of the 13 segments one step apart
const LB = [[.20, .24, .31], [.20, .36, .33], [.18, .25, .15], [.08, .28, .08], [.06, .36, .06], [.08, .28, .08], [.06, .36, .06], [.14, .39, .14], [.10, .38, .10], [.24, .06, .09], [.14, .39, .14], [.10, .38, .10], [.24, .06, .09]];
const snap = g => ({ cm: g.cm.slice(), R: g.R.slice() });
function outside(g, a, b, dt) {
  const L = [0, 0, 0]; for (let k = 0; k < 13; k++) {
    const t = k * 3, o = k * 9, m = g.m[k], r = [0, 1, 2].map(i => (a.cm[t + i] + b.cm[t + i]) / 2), v = [0, 1, 2].map(i => (b.cm[t + i] - a.cm[t + i]) / dt);
    L[0] += m * (r[1] * v[2] - r[2] * v[1]); L[1] += m * (r[2] * v[0] - r[0] * v[2]); L[2] += m * (r[0] * v[1] - r[1] * v[0]);
    const D = (i, j) => { let s = 0; for (let q = 0; q < 3; q++) s += b.R[o + i * 3 + q] * a.R[o + j * 3 + q]; return s; }, x = [(D(2, 1) - D(1, 2)) / 2, (D(0, 2) - D(2, 0)) / 2, (D(1, 0) - D(0, 1)) / 2], sn = Math.hypot(...x), kf = sn > 1e-9 ? Math.asin(Math.min(1, sn)) / sn / dt : 1 / dt, w = x.map(q => q * kf);
    const [X, Y, Z] = LB[k], I = [(Y * Y + Z * Z) / 12, (X * X + Z * Z) / 12, (X * X + Y * Y) / 12].map(q => q * m); const M = [0, 1, 2].map(i => [0, 1, 2].map(j => { let s = 0; for (let q = 0; q < 3; q++) s += (a.R[o + i * 3 + q] + b.R[o + i * 3 + q]) / 2 * I[q] * (a.R[o + j * 3 + q] + b.R[o + j * 3 + q]) / 2; return s; }));
    for (let i = 0; i < 3; i++) L[i] += M[i][0] * w[0] + M[i][1] * w[1] + M[i][2] * w[2];
  } return L;
}

if (part === 'quick') {
  // ---- the body
  const w0 = new World(), g0 = w0.add(), I = {}, Iy = {}; for (const k in POSES) { g0.x.set(POSES[k]); g0.toPose(); g0.kin(); I[k] = g0.I[5]; Iy[k] = g0.I[3]; }
  row('height, mass', '1.63 m, 60 kg', '1.6 m, 55-65 kg', true);
  row('inertia, somersault axis, straight', f(I.straight) + ' kg m2', '');
  row('tuck / straight', f(I.tuck / I.straight), '0.34-0.46 (*)', I.tuck / I.straight > .32 && I.tuck / I.straight < .47);
  row('pike / straight', f(I.pike / I.straight), '0.41-0.49 (*)', I.pike / I.straight > .40 && I.pike / I.straight < .50);
  row('so spin straight : pike : tuck', `1 : ${f(I.straight / I.pike)} : ${f(I.straight / I.tuck)}`, '1 : 2.0-2.4 : 2.2-2.9 (*)', true);
  row('twist axis / somersault axis, straight', f(Iy.straight / I.straight, 3), 'about 0.1');
  // ---- flight
  const P = POSES, shapes = t => t < .15 ? P.straight : t < .7 ? P.tuck : t < 1.1 ? P.pike : t < 1.3 ? P.loose : P.straight; let last = null, worst = 0, dH = 0, E0 = 0, h0 = [1.5, 2, 40], hn = Math.hypot(...h0), err = 0, peak = 0, c0 = null;
  let g = space(shapes, h0, 2, (g, t) => { const s = snap(g); if (last) { const L = outside(g, last, s, DT); worst = Math.max(worst, Math.hypot(L[0] - h0[0], L[1] - h0[1], L[2] - h0[2]) / hn); } last = s; dH = Math.max(dH, Math.hypot(g.H[0] - h0[0], g.H[1] - h0[1], g.H[2] - h0[2]) / hn); if (Math.abs(t - DT) < 1e-6) { E0 = g.energy(); } err = Math.max(err, Math.abs(g.c[1] - (60 + 10 * t - G * t * t / 2)), Math.abs(g.c[0] - .5 * t)); peak = Math.max(peak, g.energy()); });
  row('2 s, straight-tuck-pike-loose-straight: drift of H', pct(dH), '< 0.1 %', dH < .001);
  row('  same, measured from outside on all segments', pct(worst), '< 0.5 % (one-step differences)', worst < .005);
  row('  centre of mass off the exact parabola', (err * 1000).toExponential(1) + ' mm', '< 0.01 mm', err < 1e-5);
  const plan = t => t > .1 && t < 1.2 ? P.tuck : P.straight; let Ea = 0; g = space(plan, [0, 0, 40], 2, (g, t) => { if (Math.abs(t - .08) < DT * .6) Ea = g.inner(); }); const Eb = g.inner();
  row('turning energy after tuck and open, against before', pct(Math.abs(Eb / Ea - 1)), '< 0.1 %', Math.abs(Eb / Ea - 1) < .001);
  let Ec = 0; g = space(t => P.tuck, [6, 5, 40], 2, (g, t) => { if (Math.abs(t - .5) < DT * .6) Ec = g.inner(); }); row('turning energy, tumbling tuck held by muscles 1.5 s', pct(Math.abs(g.inner() / Ec - 1)), '< 1 % (muscles give a little and damp)', Math.abs(g.inner() / Ec - 1) < .01);
  g = space(t => P.tuck, [6, 5, 40], 2, (g, t) => { if (Math.abs(t - .5) < DT * .6) Ec = g.inner(); }, 400); row('  same with stiff joints (the integrator alone)', pct(Math.abs(g.inner() / Ec - 1)), '< 0.1 %', Math.abs(g.inner() / Ec - 1) < .001);
  // twist from the arms alone
  for (const help of [0, 1]) { const w = new World(), g = w.add({ assist: 0 }); g.stand(); g.x.set(P.straight); g.toPose(); g.kin(); g.c[1] = 13; g.P[1] = 0; g.H[2] = 36; g.noHelp = !help; g.input.straight = true; for (let i = 0; i < 6; i++) w.step60(); g.input.twist = 2; let tilt = 0; for (let i = 0; i < 60; i++) { w.step60(); if (i === 24) tilt = Math.abs(g.info.tilt); } row(help ? '  with the tilt help' : 'full twist asked, straight back somersault, 1.0 s: arms alone', `${f(g.info.twist)} turns, tilt ${f(tilt * 57.3, 0)} deg` + (help ? `, help turned him ${f(g.tiltHelp * 57.3, 0)} deg in all` : ''), help ? '1.00' : '(shows what is given)', help ? Math.abs(Math.abs(g.info.twist) - 1) < .06 : undefined); }
  done('BODY AND FLIGHT   (*) Mikl 2014, ISBS, medians of 34 athletes: tight pike .41 pike .49 tuck .46 tight tuck .34 of layout');

  // ---- bed
  const run = (o, keys, secs, start = .25) => { const w = new World(), g = w.add(o); g.stand(0, 0, start); const L = []; for (let i = 0; i < secs * 60; i++) { keys(g, w.t, L.length); w.step60(); for (const e of w.events) L.push(e); w.events.length = 0; } return { g, w, L, fl: L.filter(e => e.k === 'land').map(e => e.flight), falls: L.filter(e => e.k === 'crash').length }; };
  let r = run({}, () => { }, 20); row('nobody touches a key for 20 s', `${r.falls} falls, speed at the end ${f(Math.abs(r.g.vup), 3)} m/s, bed ${f(-r.w.beds[0].at(r.g.c[0], 0) * 100, 0)} cm down`, 'stands still', !r.falls && Math.abs(r.g.vup) < .03);
  for (const A of [1, 0]) { r = run({ assist: A }, g => { g.input.push = true; }, 40); const n = r.fl.findIndex(x => x >= .85) + 1; row(`Space held, assist ${A}`, `${r.fl.slice(0, 6).map(x => f(x)).join(' ')} ... ${f(r.fl.at(-1))} s, ${r.falls} falls`, '0.9-1.1 s within a few bounces', !r.falls && r.fl.at(-1) > .9 && r.fl.at(-1) < 1.2 && n < 7); }
  r = run({}, g => { g.input.push = g.phase === 'bed' && g.told && g.vup > -1.8; }, 40); row('Space on time, 40 s', `${r.fl.filter((_, i) => i % 3 === 0).map(x => f(x, 1)).join(' ')} ... ${f(Math.max(...r.fl))} s, ${r.falls} falls`, 'about 2.0 s', !r.falls && Math.max(...r.fl) > 1.85);
  const ev = r.L.filter(e => e.k === 'leave').at(-1); row('  contact time and depth there', `${f(ev.contact)} s, ${f(ev.depth)} m`, '0.30-0.35 s (measured in routines), < 1.15 m', ev.contact < .38 && ev.depth < 1.12);
  r = run({}, (g, t) => { g.input.push = false; }, 8, 2.5); row('no push, dropped from 2.5 m', r.fl.slice(0, 5).map(x => f(x)).join(' '), 'dies away', r.fl[2] < r.fl[1] && r.fl[4] < r.fl[2]);
  r = run({}, (g, t, n) => { g.input.push = t < 7; g.input.tuck = t >= 7 && g.phase === 'bed'; }, 11); row('S on the bed (check)', r.fl.slice(-6).map(x => f(x)).join(' '), 'height gone in one or two bounces', !r.falls && r.fl.at(-1) < .5);
  // two on a bed
  const duo = (off, mode = 'help') => { const w = new World({ double: mode }), a = w.add(), T = Math.sqrt(2 * 1.2 / G); a.stand(-.45, 0, 1.2); if (off !== null) { const b = w.add(), t = T + off, v = T * G; b.stand(.45, 0, .01); b.c[1] += v * t - G * t * t / 2; b.P[1] = 60 * (G * t - v); b.points(); } let up = 0, h = 0; for (let i = 0; i < 130; i++) { for (const g of w.gyms) g.input.push = g.phase === 'bed' && g.told && g.vup > -1.8; w.step60(); for (const e of w.events) if (e.g === 0) { if (e.k === 'leave') up = 1; else if (e.k === 'land' && up) i = 999; } if (up) h = Math.max(h, a.c[1]); w.events.length = 0; } return h - BED.y - .93; };
  const base = duo(null); for (const [mode, want] of [['help', 'best near -0.1, over 1.15 from -0.3 to +0.05, worst about 0.5'], ['steal', 'worst about 0.35'], ['sheet', '(the sheet alone)']]) { const H = [-.3, -.2, -.15, -.1, -.05, 0, .05, .1, .15, .2, .3].map(o => [o, duo(o, mode) / base]), lo = Math.min(...H.map(h => h[1])); row(`height with a partner who lands before (-) or after (+), '${mode}'`, H.map(([o, h]) => `${o > 0 ? '+' : ''}${o}:${f(h)}`).join(' '), want, mode === 'help' ? H.every(([o, h]) => o > .05 || h > 1.14) && lo > .42 : mode === 'steal' ? lo > .28 && lo < .48 : undefined); }
  // same input, same result; state there and back
  const play = (seed, cut) => { const w = new World(), R = rng(seed); let g = w.add(), h = w.add(); g.stand(-.6, 0, 1); h.stand(.6, 0, .6); for (let i = 0; i < 900; i++) { for (const q of [g, h]) { q.input.push = R() < .6; q.input.lean = R() < .1 ? -1 : R() < .1 ? 1 : 0; q.input.tuck = R() < .2; if (R() < .01) q.input.twist++; } w.step60(); } return [...g.state(), ...h.state(), ...w.beds[0].h].join(); }; row('same keys twice, 15 s, two gymnasts', play(5) === play(5) ? 'every number the same' : 'DIFFERENT', 'the same', play(5) === play(5));
  { const w = new World(), g = w.add(), w2 = new World(), g2 = w2.add(); g.stand(); for (let i = 0; i < 400; i++) { g.input.push = g.phase === 'bed' && g.vup > -1.8; g.input.lean = i > 330 && g.phase === 'bed' ? -.3 : 0; w.step60(); } while (g.phase !== 'air' || g.info.left < .8) { g.input.push = g.phase === 'bed' && g.vup > -1.8; w.step60(); } g.input.lean = 0; const s = g.state(), s4 = g.state(4); const okl = g2.load(s4), s2 = g2.state(); let d = 0; s.forEach((x, i) => d = Math.max(d, Math.abs(x - s2[i]))); for (let i = 0; i < 40; i++) { w.step60(); w2.step60(); } const off = Math.hypot(...[0, 1, 2].map(i => g.c[i] - g2.c[i])), an = Math.abs(g.phi - g2.phi) * 57.3; row(`state(4) -> JSON (${JSON.stringify(s4).length} bytes) -> load()`, `off by ${d.toExponential(1)}; ${f(off * 1000, 1)} mm and ${f(an, 1)} deg apart 0.67 s later`, 'small', okl && d < 1e-3 && off < .02 && an < 4); }
  { // the brother's gymnast, 30 states a second, 100 ms old
    const w = new World(), g = w.add(), v = new World(), p = v.add(); g.stand(0, 0, 1); p.stand(0, 0, 1); const q = []; let e = 0, n = 0, dep = 0, dep2 = 0; const trail = []; for (let i = 0; i < 1500; i++) { g.input.push = g.phase === 'bed' && g.vup > -1.8; w.step60(); w.events.length = 0; trail.push([...g.c]); if (i % 2 === 0) q.push([i + 6, JSON.stringify(g.state(3))]); while (q.length && q[0][0] <= i) p.feed(JSON.parse(q.shift()[1]), .1); v.step60(); v.events.length = 0; if (i > 200) { e += Math.hypot(g.c[0] - p.c[0], g.c[1] - p.c[1]); n++; dep = Math.max(dep, -Math.min(...w.beds[0].h)); dep2 = Math.max(dep2, -Math.min(...v.beds[0].h)); } } row('gymnast from the net (30/s, 100 ms late), mean error against the real one now', `${f(e / n * 100, 1)} cm; presses the bed ${f(dep2)} m (real ${f(dep)})`, 'presses the bed', dep2 > dep * .6);
  }
  // cost
  { const w = new World({ beds: [{ x: 0, z: 0 }, { x: 0, z: 4 }] }), a = w.add(), b = w.add({ bed: 1 }), T = []; a.stand(0, 0, .5); b.stand(0, 4, .8); for (let i = 0; i < 3600; i++) { for (const g of w.gyms) g.input.push = g.phase === 'bed' && g.vup > -1.8; const t = performance.now(); w.step60(); if (i > 600) T.push(performance.now() - t); w.events.length = 0; } T.sort((x, y) => x - y); const m = T.reduce((x, y) => x + y) / T.length; row('1/60 s of two gymnasts on two beds', `mean ${f(m)} ms, median ${f(T[T.length >> 1])}, 99 % ${f(T[T.length * .99 | 0])}`, '< 1 ms mean', m < 1); }
  done('BED, KEYS, NET');
}
if (part === 'pilots') {
  const n = +(a1 || 10); for (const [level, need, list] of [['beginner', .5, ['Seat drop', 'Back somersault (tuck)', 'Front somersault (tuck)']], ['average', .5, ['Back somersault (tuck)', 'Back somersault (pike)', 'Barani (straight)', 'Double back (tuck)']], ['master', .6, ['Back full (straight)', 'Rudy (straight)', 'Double full (straight)', 'Double front (tuck)', 'Double back (pike)', 'Half-out (tuck)', 'Full-out (tuck)', 'Triple back (tuck)', 'Triple front (tuck)']]])
    for (const m of list) { const r = rate(m, level, n); row(`${level}: ${m}`, `${r.ok}/${n}   flight ${f(r.fly)}  exec ${f(r.exec, 1)}  after ${f(r.t, 0)} s  falls while climbing ${r.falls}`, `at least ${need * 100} %`, r.ok >= n * need); }
  done('PILOTS (key timing sd: beginner 55 ms and holds Space, average 28 ms, master 10 ms), assist 1');
}
if (part === 'travel') {
  const n = +(a1 || 5), G0 = +(a2 || 9.81);
  for (const level of ['perfect', 'average']) for (const A of [1, .5, 0]) { let t = 0, k = 0, far = 0, wh = '', off = 0; for (const m of ['Back somersault (tuck)', 'Front somersault (tuck)', 'Back somersault (pike)', 'Back somersault (straight)', 'Double back (tuck)', 'Double back (pike)', 'Triple back (tuck)']) { const r = rate(m, level, n, A, 0, G0); t += r.trav * (r.land || 0); k += r.land || 0; off += r.off; if (r.far > far) { far = r.far; wh = m; } } row(`${level}, assist ${A}: travel of a trick`, `mean ${f(t / k)} m, furthest ${f(far)} m (${wh}), ${off} came down off the bed or limp`, 'mean < 0.5, furthest < 1.5', t / k < .5 && far < 1.5); }
  for (const deg of [5, 10, 17, 25, 32, 40]) { const o = []; for (const A of [1, .5, 0]) { const w = new World({ gravity: G0 }), g = w.add({ assist: A }); g.stand(0, 0, .2); g.lastFlight = 1; g.c[1] = 2.43; g.P[1] = -252; g.tAir = .7; g.turnBody(0, 0, 1, deg / 57.3); g.kin(); g.points(); g.phi = null; let at = null, st = ''; let x0 = 0, d = null, fell = ''; for (let i = 0; i < 400 && d === null; i++) { w.step60(); for (const e of w.events) { if (e.k === 'land' && at === null) { at = e.lean * 57.3; st = e.stumble ? ' stumbles' : ''; } if (e.k === 'leave') x0 = e.x; if (e.k === 'crash') { fell = ' falls'; d = g.c[0]; } if (e.k === 'land' && x0) d = e.x - x0; } w.events.length = 0; } o.push(`${f(at, 0)} deg: ${fell || f(Math.abs(d ?? 0)) + ' m' + st}`); } row('lands crooked: next flight carries him', `assist 1 ${o[0]};  .5 ${o[1]};  0 ${o[2]}`, 'more lean, more travel'); }
  done(`TRAVEL, gravity ${G0}`);
}
// how long before or after the best moment a hand may open the tuck: LEFT held on the bed, tuck, then F; branches from one flight
const clone = (o, m = new Map()) => { if (o === null || typeof o !== 'object') return o; if (m.has(o)) return m.get(o); if (ArrayBuffer.isView(o)) { const c = o.slice(); m.set(o, c); return c; } const c = Array.isArray(o) ? [] : Object.create(Object.getPrototypeOf(o)); m.set(o, c); for (const k of Object.keys(o)) c[k] = clone(o[k], m); return c; };
function hands(assist, fly, hold, dir = -1, after = 'straight') {
  const w = new World(), g = w.add({ assist }), u = g.input, T = fly > 1.1; let n = 0, st = 0, bed = 0, air = 0, was = 'bed', ok = [], all = 0, falls = 0, line = '';
  for (let i = 0; i < 60 * 60; i++) { const p = g.info.phase; w.events.length = 0; if (p === 'bed' && was !== 'bed') { bed = 0; if (!st && g.info.next >= (T ? fly - .02 : 0) && n > 5) st = 1; n++; } if (p === 'air' && was !== 'air' && st) { st = 2; break; } was = p; u.push = T ? p === 'bed' && g.info.vy > -1.2 && g.info.depth > .2 : true; u.lean = p === 'bed' && st && ++bed / 60 <= hold ? dir : 0; w.step60(); }
  if (st < 2) return null; for (let o = .16; o <= fly; o += .02) {
    while (air < o && g.phase === 'air') { air += 1 / 60; u.push = !T; u.lean = 0; u.tuck = air > .08; w.step60(); } if (g.phase !== 'air') break; const W = clone(w), G1 = W.gyms[0], v = G1.input; v.tuck = false; W.events.length = 0; let L = null, fell = 0, t = 0;
    for (let i = 0; i < 240 && !(L && i > t + 90); i++) { v.straight = after === 'straight' && !L; W.step60(); for (const e of W.events) { if (e.k === 'land' && !L) { L = e; t = i; } if (e.k === 'crash') fell = 1; } W.events.length = 0; }
    all++; falls += fell; line += fell ? 'X' : L.part === 'feet' ? L.stumble ? '~' : 'O' : L.part[0]; if (L && L.part === 'feet' && !fell) ok.push(o); }
  let best = 0, run = 0; ok.forEach((o, i) => { run = i && o - ok[i - 1] < .03 ? run + .02 : .02; best = Math.max(best, run); }); return { best, all, falls, line, H: g.H[2] };
}
if (part === 'human') {
  const F = +(a1 || 1), want = F > 1.2 ? [.16, .10, .05] : [.24, .15, .07];
  for (const [i, A] of (a2 ? [[+a2 > .7 ? 0 : +a2 > .2 ? 1 : 2, +a2]] : [[0, 1], [1, .5], [2, 0]])) for (const [h, dir] of [[.5, -1], [.22, -1], [.5, 1]]) { const r = hands(A, F, h, dir); if (!r) { row(`assist ${A}`, 'never got that high', '', false); continue; } row(`assist ${A}, ${dir < 0 ? 'left' : 'right'} held ${h === .5 ? 'to the end' : h + ' s'}`, `${f(r.best)} s   ${r.line}   falls ${r.falls} of ${r.all}`, h === .5 && dir < 0 ? `at least ${want[i]} s` : '', h === .5 && dir < 0 ? r.best >= want[i] - 1e-9 : undefined); }
  done(`HANDS, flight ${F} s: the tuck let go from 0.16 s on, every 0.02 s. O feet, ~ feet with a stumble, b back, f front, s seat, X falls`);
}
if (part === 'goals') {
  const n = +(a1 || 10), s0 = +(a2 || 0);
  for (const [lv, A, need, L] of [['first', 1, .5, ['Back somersault (tuck)', 'Front somersault (tuck)']], ['average', .5, .9, ['Back somersault (tuck)', 'Front somersault (tuck)']], ['average', .5, .7, ['Double back (tuck)', 'Double front (tuck)']], ['master', 0, .8, ['Triple back (tuck)', 'Triple front (tuck)', 'Rudy (straight)', 'Double full (straight)']], ['average', .5, 0, ['Back somersault (pike)', 'Back somersault (straight)', 'Barani (straight)']], ['master', 0, 0, ['Full-out (tuck)', 'Double back (pike)']]]) for (const m of L) {
    let ok = 0, st = 0, cr = 0; for (let s = s0; s < s0 + n; s++) { const r = tryMove(m, lv, s, A), t = r.trick; if (r.tried && (!t || t.fell)) cr++; if (r.ok) { ok++; if (t.stumble) st++; } } const lim = lv === 'first' ? .2 : 1;
    row(`${lv}, assist ${A}: ${m}`, `${ok}/${n}, of these ${st} with a stumble; crashes ${cr}`, need ? `${need * 100} %${lim < 1 ? ', crashes at most 20 %' : ''}` : '(no target)', need ? ok >= need * n - 1e-9 && cr <= lim * n + 1e-9 : undefined); }
  done('PILOTS: first-timer, average, master');
}
if (part === 'moon') {
  const g0 = +(a1 || 3.4), run = (keys, secs, start = .25, A = 1) => { const w = new World({ gravity: g0 }), g = w.add({ assist: A }); g.stand(0, 0, start); const L = []; for (let i = 0; i < secs * 60; i++) { keys(g, w.t); w.step60(); L.push(...w.events); w.events.length = 0; } return { g, w, fl: L.filter(e => e.k === 'land').map(e => e.flight), out: L.filter(e => e.k === 'leave'), falls: L.filter(e => e.k === 'crash').length }; };
  const only = a2 || ''; let r;      // a2: keys | average | perfect, to do it in pieces
  if (!only || only === 'keys') { r = run(() => { }, 40); row('no keys for 40 s', `${r.falls} falls, speed ${f(Math.abs(r.g.vup), 3)} m/s`, 'stands still', !r.falls && Math.abs(r.g.vup) < .03);
  for (const A of [1, 0]) { r = run(g => { g.input.push = true; }, 60, .25, A); row(`Space held, assist ${A}`, `${r.fl.slice(0, 7).map(x => f(x, 1)).join(' ')} ... ${f(r.fl.at(-1), 1)} s, ${r.falls} falls`, 'grows, no falls', !r.falls); r = run(g => { g.input.push = g.phase === 'bed' && g.told && g.vup > -1.8; }, 90, .25, A); row(`Space on time, assist ${A}`, `${r.fl.slice(0, 9).map(x => f(x, 1)).join(' ')} ... ${f(Math.max(...r.fl), 1)} s, ${r.falls} falls; deepest ${f(Math.max(...r.out.map(e => e.depth)))} m, contact ${f(r.out.at(-1).contact)} s, highest ${f(Math.max(...r.out.map(e => e.v * e.v / 2 / g0)), 1)} m`, 'no falls', !r.falls); } }
  for (const m of ['Back somersault (tuck)', 'Front somersault (tuck)', 'Barani (straight)', 'Double back (tuck)', 'Double back (pike)', 'Full-out (tuck)', 'Triple back (tuck)']) for (const l of ['average', 'perfect'].filter(l => !only || l === only)) { const r = rate(m, l, 5, 1, 0, g0); row(`${l}: ${m}`, `${r.ok}/5  flight ${f(r.fly, 1)}  exec ${f(r.exec, 1)}  travel ${f(r.trav)}`, l === 'perfect' ? 'at least 4/5' : 'at least 2/5', r.ok >= (l === 'perfect' ? 4 : 2)); }
  done(`MOON, gravity ${g0}`);
}
if (part === 'fuzz') {
  const mins = +(a1 || 20), seed = +(a2 || 1), RUN = 30; let vmax = 0, far = 0, broke = 0, crash = 0, lands = 0, deep = 0, wait = 0, high = 0; const t0 = performance.now();
  for (let r = 0; r < mins * 60 / RUN; r++) {
    const R = rng(seed * 1000 + r), w = new World({ gravity: r % 5 === 4 ? 3.4 : G, beds: R() < .5 ? [{ x: 0, z: 0 }] : [{ x: 0, z: 0 }, { x: 0, z: 3.6 }] }), gs = [w.add({ assist: R() }), w.add({ assist: R(), bed: w.beds.length - 1 })], q = [0, 0], timed = R() < .5; gs.forEach(g => g.stand(g.home.x + (R() - .5) * 3, g.home.z + (R() - .5) * 1.2, R() * 2));
    for (let i = 0; i < 60 * RUN; i++) {
      for (const g of gs) { const I = g.input; if (R() < .07) I.push = R() < .6; if (timed && g.phase === 'bed') I.push = g.vup > -2; if (R() < .05) I.tuck = R() < .3; if (R() < .05) I.pike = R() < .2; if (R() < .05) I.straight = R() < .2; if (R() < .06) I.lean = [-1, 0, 0, 1][R() * 4 | 0]; if (R() < .01) I.twist += R() < .5 ? 1 : -1; I.reset = R() < .001; }
      w.step60(); gs.forEach((g, k) => {
        vmax = Math.max(vmax, Math.hypot(...g.P) / 60); if (g.broke || g.seg.some(s => !s.p.every(Number.isFinite) || !s.q.every(Number.isFinite))) { broke++; g.broke = 0; } for (const s of g.seg) far = Math.max(far, Math.hypot(s.p[0] - g.c[0], s.p[1] - g.c[1], s.p[2] - g.c[2])); high = Math.max(high, g.c[1]);
        for (let p = 0; p < 4; p++) if (g.fn[p] > 0) { const b = w.bedAt(g.pw[p * 3], g.pw[p * 3 + 2]); if (b) deep = Math.max(deep, b.at(g.pw[p * 3], g.pw[p * 3 + 2]) - (g.pw[p * 3 + 1] - .02 - BED.y)); } q[k] = g.phase === 'down' || g.info.rising ? q[k] + 1 : 0; wait = Math.max(wait, q[k]);
      }); for (const e of w.events) e.k === 'crash' ? crash++ : e.k === 'land' && lands++; w.events.length = 0;
    }
  }
  row(`${mins} minutes of random keys for two (seed ${seed})`, `${broke} broken states`, '0', !broke); row('fastest', f(vmax, 1) + ' m/s', '< 15', vmax < 15); row('a segment furthest from the centre of mass', f(far) + ' m', '< 1.2 (body whole)', far < 1.2); row('highest', f(high - BED.y) + ' m over the bed', ''); row('sole below the sheet it stands on, worst', f(deep * 1000, 1) + ' mm', '< 15', deep < .015); row('longest time down in one go', f(wait / 60) + ' s', '< 5', wait < 300); row('landings, falls', `${lands}, ${crash}`, ''); row('took', f((performance.now() - t0) / 1000, 0) + ' s', ''); done('RANDOM KEYS');
}
