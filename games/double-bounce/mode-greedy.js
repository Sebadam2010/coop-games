// DOUBLE BOUNCE: the mode GREEDY!, against each other. Pure: no DOM, no three.js; runs in node.
// One pot between the beds. Every trick of either brother fills it: harder is more, a trick this pot has seen already is half. The best trick in the pot
// holds the KEY (as good is enough, the newest wins). Only the key opens the pot, from 150 on: stop dead on your feet. Everybody hears it (SIREN), and a
// trick as good as his, landed before he stands still, snatches the key. A fall drops it. First to 900.
//
// Each PC feels its own body: tricks, braking, standing still. The host adds it up; what counts is the true time on the clock both share, and he waits
// a moment for late news before a pot is gone, so the line never decides.
// steps:   intro -> play -> end
// buttons: { a: 'greedy' } start, 'ready' (intro, both), 'gyagain' (both), 'menu'
// events:  gyon, gyoff (he brakes, he jumps on), gystill            out: gymode gyok gygo gytrick gykey gydrop gysiren gycalm gyclose gytake gyend
import * as D from './ladder.js';
export const id = 'greedy';
export const KINDS = { greedy: { name: 'Greedy!', line: 'Fill the pot. Best trick holds the key' } };
export const GOAL = 900, LOCK = 150, FIRST = 20, STAND = 1.2, LATE = .45, PRICE = [, [25, 50, 90, 90, 90], [10, 25, 50, 90, 90], [5, 10, 25, 50, 90]];
export const EXAMPLE = ['bsom', 'bar', 'db', 'tb', 'fout'];
export const on = (s) => !!s && s.ph === 'greedy' && !!s.greedy;
export const levelOf = (s, i) => Math.min(3, D.get(s, 'greedy', i));
export const price = (l, rank) => PRICE[l][Math.max(1, Math.min(5, rank)) - 1];
const to = (v, step) => { v.step = step; v.pt = 0; };
const fresh = () => ({ pot: FIRST, key: -1, best: 0, top: [0, 0], seen: [], siren: -1, hold: null });
export function start(s, out, again) { s.sid++; s.ph = 'greedy'; s.greedy = { step: again ? 'play' : 'intro', pt: 0, ok: [0, 0], a: 1, pts: [0, 0], takes: [0, 0], snatch: [0, 0], big: 0, ...fresh() }; out.push(['gymode', {}]); if (again) out.push(['gygo', {}]); }
export function stage(s) { const v = s.greedy; return { id: s.sid, place: 3, g: 9.81, beds: [-2.8, 2.8], fly: -1, kind: 'greedy', nudge: 0, high: null, bell: false, pi: 0, pk: 0, gy: { a: v.a, on: v.step === 'play', key: v.key, open: v.pot >= LOCK } }; }
export function act(s, who, a, out) {
  const k = a.a, v = s.greedy; if (k === 'greedy' && s.ph === 'menu') { start(s, out); return true; } if (!on(s)) return false;
  if (k === 'menu') { s.sid++; s.greedy = null; s.ph = 'gyoff'; return false; }
  const both = () => { v.ok[who] = v.ok[who] ? 0 : 1; out.push(['gyok', { who, on: v.ok[who] }]); return v.ok[0] && v.ok[1]; };
  if (k === 'ready' && v.step === 'intro') { if (both()) { v.ok = [0, 0]; to(v, 'play'); out.push(['gygo', {}]); } } else if (k === 'gyagain' && v.step === 'end' && v.pt > .5) { if (both()) start(s, out, true); }
  return true;
}
export function back(F, s) { if (F) { F.gySt = 0; F.gyOn = 0; } if (on(s)) { s.greedy.siren = -1; s.greedy.hold = null; } }
export function run(s, dt) { if (on(s)) s.greedy.pt += dt; }
const calm = (v, out) => { if (v.siren >= 0) { out.push(['gycalm', { who: v.siren }]); v.siren = -1; } v.hold = null; };
export function step(s, dt, out) {
  if (!on(s)) return false; const v = s.greedy; v.pt += dt; const h = v.hold; if (v.step !== 'play' || !h || (h.left -= dt) > 0) return true;
  const who = h.who, pot = v.pot; v.pts[who] += pot; v.takes[who]++; v.big = Math.max(v.big, pot); Object.assign(v, fresh()); v.a++; out.push(['gytake', { who, pot, pts: [...v.pts] }]);
  if (v.pts[who] >= GOAL) { v.won = who; v.ok = [0, 0]; s.gyw ??= [0, 0]; s.gyw[who]++; to(v, 'end'); out.push(['gyend', { won: who }]); } return true;
}
function drop(s, who, out) { const v = s.greedy; if (v.hold && v.hold.who === who) v.hold = null; v.top[who] = 0; if (v.key !== who) return; calm(v, out); const o = 1 - who; v.key = v.top[o] ? o : -1; v.best = v.top[o]; out.push(['gydrop', { who, to: v.key }]); }
export function feel(s, who, e, out) {
  if (!on(s)) return; const v = s.greedy; if (v.step !== 'play' || e.gy !== v.a) return;
  if (e.k === 'gyon') { if (v.key === who && v.pot >= LOCK && v.siren < 0) { v.siren = who; out.push(['gysiren', { who }]); } return; }
  if (e.k === 'gyoff') { if (v.siren === who) calm(v, out); return; }
  if (e.k === 'gystill') { if (v.key === who && v.pot >= LOCK && !v.hold) v.hold = { who, at: e.at, left: LATE }; return; }
  if (e.k === 'crash' || e.k === 'fell' || e.k === 'trick' && e.failed) { drop(s, who, out); return; }
  if (e.k !== 'trick' || !e.real || v.hold && e.at > v.hold.at) return;
  const key = `${Math.abs(e.quarters)}/${Math.abs(e.halves)}/${e.to}/${e.back && e.quarters ? 1 : 0}`, old = v.seen.includes(key), full = price(levelOf(s, who), D.rank(e)), p = Math.ceil(full / (old ? 2 : 1)); if (!old) v.seen.push(key); const shut = v.pot < LOCK; v.pot += p; v.top[who] = Math.max(v.top[who], p);
  out.push(['gytrick', { who, p, old: old ? 1 : 0, pot: v.pot, name: e.name }]);
  if (p >= v.best && v.key !== who) { const was = v.key, hot = v.siren >= 0; calm(v, out); v.key = who; v.best = p; if (was >= 0) v.snatch[who]++; out.push(['gykey', { who, was, hot: hot ? 1 : 0 }]); } else if (v.key === who) v.best = Math.max(v.best, p);
  if (shut && v.pot >= LOCK) out.push(['gyopen', {}]);
}

// ------------------------------------------------------------ on each PC: my own body. Braking and standing still
export function body(F) {
  const b = F.st?.gy; if (!b) return; const i = F.g.info, t = F.now / 1000; for (const e of F.out) { if (e.k === 'touch') F.gyFeet = e.part === 'feet' && !e.bad; if (['trick', 'fell', 'crash'].includes(e.k)) e.gy = b.a; }
  const may = b.on && b.key === F.me && b.open; if (!may) { F.gyOn = 0; F.gySt = 0; F.gyDone = 0; return; } const say = (k) => F.out.push({ k, gy: b.a, at: t }), quiet = i.phase === 'bed' && F.gyFeet && Math.abs(i.vy || 0) < .5 && !F.g.input.push;
  if (i.phase === 'bed' && F.gyFeet && (F.g.checking || quiet && i.next < .32)) { if (!F.gyOn) { F.gyOn = 1; say('gyon'); } } else if (F.gyOn && (i.phase === 'down' || i.phase === 'bed' && F.g.input.push || i.phase === 'air' && Math.abs(i.som || 0) > .2)) { F.gyOn = 0; F.gySt = 0; F.gyDone = 0; say('gyoff'); }
  F.gySt = quiet && F.gyOn ? (F.gySt || 0) + 1 / 60 : 0; if (F.gySt >= STAND && !F.gyDone) { F.gyDone = 1; say('gystill'); }
}

// ------------------------------------------------------------ bots for tests. They want what is worth the key, and stop when the pot is big enough for them
export function wish(H) {
  const s = H.se.s, v = s.greedy, me = H.se.me; if (H.idle || v.step !== 'play') return ''; H.gyStop = v.key === me && v.pot >= (H.gyWant ??= LOCK + Math.floor(H.r() * 160)); if (v.a !== H.gyA) { H.gyA = v.a; H.gyWant = undefined; H.gyPick = ''; } if (H.gyStop) return ''; if (H.p.stage === 'go' || H.p.stage === 'load') return H.want;
  const need = v.key === 1 - me ? v.best : 0, l = levelOf(s, me), max = H.level === 'beginner' ? 2 : H.level === 'average' ? 3 : 4, ok = (k) => { const t = D.T[k], q = `${t.q}/${t.h}/${t.to}/${t.back ? 1 : 0}`; return price(l, t.l) / (v.seen.includes(q) ? 2 : 1); }; const key = v.seen.length + '/' + v.key; if (H.gyPick && H.gyKey === key) return H.gyPick;
  H.gyKey = key; const all = Object.keys(D.T).filter((k) => D.T[k].l <= max && D.T[k].to === 'feet' && D.T[k].q >= 4); const good = all.filter((k) => ok(k) >= need), l2 = good.length ? good : all; H.gyPick = 'rc ' + l2[Math.floor(H.r() * l2.length)]; return H.gyPick;
}
export function rival(H, u, was) {
  const i = H.se.floor.g.info; if (H.idle) { u.push = u.tuck = u.pike = u.straight = false; u.lean = 0; u.twist = was; return; } if (H.gyStop) { u.push = false; u.lean = 0; u.twist = was; u.tuck = i.phase === 'bed' || i.phase === 'air' && i.left < .15; H.stood = 0; return; }
  if (i.phase !== 'bed') H.stood = 0; else if ((H.stood = (H.stood || 0) + 1) > 60) { H.stood = 0; H.se.floor.push = 3.6; }
}
