// Up She Goes: Return to Sender and Two in the Air. Rules only (host), same form as in levels.js.
import { add, drop, finishLevel } from './rules2.js'; import { miss, star, box, NOCLOTH, live, say, tidy } from './levels.js';
const grass = { k: 'ground', y: 0, name: 'grass' };

// ---------- Return to Sender: the sheet stands up like a sail, catches the cannonball and shoots it back at the ship ----------
// guns: where a ball leaves the ship and how fast. parts: what can be shot off; hard: only a ball this fast breaks it. hull: only a clonk.
export const SEA = 7.5, G1 = { x: 10.4, y: 3, vx: -11, vy: 11.6, k: 'shot' }, G2 = { x: 10.4, y: 1.7, vx: -16, vy: 9.4, k: 'shot' }, G3 = { x: 10.4, y: 3, vx: -11, vy: 12.6, k: 'bomb' };
const HULL = { x0: 12, x1: 26, y1: 4 }, P = (id, n, x0, x1, y0, y1, hard = 0) => ({ id, n, x0, x1, y0, y1, hard });
export const SHIP = {
  id: 'ship', name: 'Return to Sender', place: 'Pirate Bay', line: 'Make a wall. Catch it. Shoot it back.', g: 13, own: 1,
  levels: [
    { x0: -15, x1: 3, y1: 10.5, w0: -22, mid: -6, W: 47, cx: 3, hp: 4, guns: [G1], parts: [P('sail', 'SAIL', 15.4, 19, 5.8, 12), P('cabin', 'CABIN', 21.4, 25.6, 4, 8.6), P('gun', 'CANNON', 12.2, 14.6, 4, 6.2)], feat: 'port', say: 'Shoot it into the hole it came from.' },
    { x0: -15, x1: 3, y1: 10.5, w0: -22, mid: -6, W: 47, cx: 3, hp: 5, guns: [G1, G2], parts: [P('sail', 'SAIL', 14.8, 18, 5.8, 10.4), P('sail2', 'BIG SAIL', 18.8, 22, 7, 13.6), P('nest', 'LOOKOUT', 19.3, 21.5, 14.4, 16.4), P('gun', 'CANNON', 12.2, 14.4, 4, 6), P('cabin', 'CABIN', 22.6, 25.8, 4, 8)], feat: 'first', say: 'Hit the LOOKOUT with your first ball.' },
    { x0: -15, x1: 3, y1: 10.5, w0: -22, mid: -6, W: 47, cx: 3, hp: 4, guns: [G2, G3], parts: [P('gate', 'IRON DOOR', 11.6, 12, .4, 4, 24), P('sail', 'SAIL', 15, 18.4, 5.8, 11), P('nest', 'LOOKOUT', 15.6, 17.8, 11.8, 13.8), P('flag', 'FLAG', 21.8, 24.8, 10, 12.8), P('cabin', 'CABIN', 22.4, 25.8, 4, 7.8), P('gun', 'CANNON', 12.2, 14.4, 4, 6)], feat: 'quick', say: 'Shoot back within HALF a second, and hit.' },
  ],
  solids(L, s) { const gone = s?.j?.gone || [], l = [grass, box('hull', HULL.x0, HULL.x1, 0, HULL.y1, { ...NOCLOTH, bounce: .5 })]; L.guns.forEach((g, i) => { if (!l.some((q) => q.name === 'port' && q.p[0][1] === g.y - .8)) l.push(box('port', 11.7, 12, g.y - .8, g.y + .8, { ...NOCLOTH, bounce: .2 })); }); for (const p of L.parts) if (!gone.includes(p.id)) l.push(box('part_' + p.id, p.x0, p.x1, p.y0, p.y1, { ...NOCLOTH, bounce: .35 })); return l; },
  start(s, L) { Object.assign(s.j, { gone: [], shot: 0, ready: 0, goal: L.parts.length }); },
  back(s) { s.j.ready = 0; },
  step(s, dt, ev, sh, cmd, L, sure) {
    const j = s.j; for (const e of sure) { const o = s.o.find((q) => q.i === e.id); if (!o || o.gone) continue;
      if (e.e === 'touch' && !o.held) { o.held = s.t; say(s, ev, o, e, 'stop', { v: e.v }); } if (e.e === 'leave' && o.held) o.shot = s.t; if (e.e !== 'ground' || o.fin) continue;
      if (e.on === 'grass') { if (!e.sheet) end(s, o, e.x > SEA ? (o.clonk ? 'hull' : 'sea') : o.held ? 'fell' : 'under', e); continue; }
      if (!o.held) continue; const p = L.parts.find((p) => 'part_' + p.id === e.on); if (e.on === 'port' && L.feat === 'port') star(s, ev, e.x, e.y); if (!p || j.gone.includes(p.id)) { o.clonk = 1; continue; } if (p.hard && e.v < p.hard) { o.clonk = 1; ev.push(['weak', 'wk' + o.i + p.id, { x: e.x, y: e.y }]); continue; }
      j.gone.push(p.id); o.hits = (o.hits || 0) + 1; cmd.solids(SHIP.solids(L, s)); ev.push(['part', 'pt' + s.try + p.id, { id: p.id, n: p.n, x: e.x, y: e.y, left: j.goal - j.gone.length, v: e.v }]); if (L.feat === 'first' && p.id === 'nest' && j.shot === 1 || L.feat === 'quick' && o.shot - o.held < .5) star(s, ev, e.x, e.y); }
    for (const o of live(s)) { const q = sh.get(o.i); if (!q) continue; if (!o.fin) { o.still = !q.on && Math.hypot(q.vx, q.vy) < .7 ? (o.still || 0) + dt : 0; o.pin = q.on && sh.hands.some((h) => Math.hypot(h.tx - h.x, h.ty - h.y) > 1.6) ? (o.pin || 0) + dt : 0; if (q.x < L.x0 - 2.5) end(s, o, 'through', q); else if (q.x > 29) end(s, o, 'sea', q); else if (o.still > .8 || o.pin > 2) end(s, o, o.clonk ? 'hull' : 'fell', q); }
      if (o.fin && !o.paid) { o.paid = 1; if (!o.hits) { miss(s, ev, { why: o.why, x: o.fx, y: o.fy, k: o.k }); if (s.ph !== 'play') return; } } if (o.fin && s.t - o.fin > .5) { say(s, ev, o, q, 'poof', { sea: q.x > SEA ? 1 : 0 }); drop(s, o, cmd); } }
    if (j.gone.length >= j.goal) { if ((j.end = (j.end || 0) + dt) > 1.3) finishLevel(s, ev, true); return; }
    // the next ball only when the sheet stands like a wall, and still
    if (live(s).length) { j.ready = 0; return; } j.gun = j.shot % L.guns.length; const [a, b] = sh.hands, ok = stands(a, b) && Math.hypot(a.vx, a.vy) < 3 && Math.hypot(b.vx, b.vy) < 3; j.ready = ok ? j.ready + dt : Math.max(0, j.ready - dt * 2);
    if (j.ready > 1.8) { j.ready = 0; const g = L.guns[j.gun], i = add(s, cmd, g.k, g.x, g.y, g.vx, g.vy); j.shot++; ev.push(['fire', 'fi' + i, { i, x: g.x, y: g.y, k: g.k }]); }
  },
};
export const stands = (a, b) => Math.abs(a.y - b.y) > 4.2 && Math.abs(a.x - b.x) < 5;
function end(s, o, why, q) { if (o.fin) return; o.fin = s.t; o.why = why; o.fx = q.x; o.fy = q.y; }

// ---------- Two in the Air: the sheet carries one thing only. When you throw it, the next one falls ----------
export const TWO = {
  id: 'two', name: 'Two in the Air', place: 'The Big Top', line: 'Throw one. Catch the other. Never two in the sheet!', g: 13,
  levels: [
    { x0: -15, x1: 15, y1: 9.5, w0: -20, mid: 0, W: 46, cx: 0, hp: 3, set: ['ball', 'tv'], goal: 8, hatch: [-3.5, 3.5], y: 11, feat: 'air', H: 26, say: 'BOTH over 26 metres at the same time.' },
    { x0: -15, x1: 15, y1: 9.5, w0: -20, mid: 0, W: 46, cx: 0, hp: 3, set: ['sofa', 'toaster'], goal: 10, hatch: [-7, 7], y: 11, feat: 'air', H: 22, say: 'BOTH over 22 metres at the same time.' },
    { x0: -15, x1: 15, y1: 9.5, w0: -20, mid: 0, W: 46, cx: 0, hp: 5, set: ['ball', 'tv', 'teapot'], late: 3, goal: 12, hatch: [-6, 6, 0], y: 11, feat: 'three', H: 14, say: 'All THREE over 14 metres at once.' },
  ],
  solids: () => [grass],
  start(s, L) { Object.assign(s.j, { n: 0, goal: L.goal, q: L.set.map((k, i) => [k, i]), ready: 0, run: 0 }); },
  back(s, up) { s.j.q = [...up.map((o) => [o.k, o.w]), ...s.j.q]; s.j.ready = 0; },
  step(s, dt, ev, sh, cmd, L) {
    const j = s.j, up = live(s), at = (o) => sh.get(o.i), air = up.filter((o) => { const q = at(o); return q && !q.on && !o.down; });
    for (const [what, o, d] of s.now) if (what === 'land' && !o.down && (d.first || d.air > 1) /* a hop in the cloth is no throw */ && (air.some((p) => p !== o) || up.some((p) => p !== o && !p.down && at(p)?.on))) { if (up.some((p) => p !== o && !p.down && at(p)?.on)) continue; j.n++; j.run++; ev.push(['swap', 'sw' + s.try + '_' + s.st.catches, { n: j.n, left: L.goal - j.n, x: d.x, y: d.y, k: o.k }]); if (j.n >= L.goal) return finishLevel(s, ev, true); }
    if (L.feat === 'air' && air.filter((o) => at(o).y - at(o).r > L.H && !o.fresh).length > 1 || L.feat === 'three' && air.length > 2 && air.every((o) => at(o).y - at(o).r > L.H)) star(s, ev, 0, 10);
    const on = up.filter((o) => at(o)?.on && !o.down); j.both = on.length > 1 ? (j.both || 0) + dt : 0; if (j.both > .15) { j.both = 0; const o = on.reduce((a, b) => (b.lt > a.lt ? b : a)), q = at(o); say(s, ev, o, q, 'poof'); j.q.push([o.k, o.w]); drop(s, o, cmd); miss(s, ev, { why: 'both', x: q.x, y: q.y, k: o.k }); if (s.ph !== 'play') return; }
    const had = live(s); tidy(s, dt, ev, sh, cmd); for (const o of had) if (o.gone && !j.q.some((q) => q[1] === o.w)) j.q.push([o.k, o.w]); if (s.ph !== 'play' || !j.q.length) return;
    // the first one falls when the sheet is under it, the others fall at the moment a thing is thrown up
    const [k, w] = j.q[0], x = L.hatch[w], l = live(s).filter((o) => !o.down), [a, b] = sh.hands, lo = Math.min(a.x, b.x), hi = Math.max(a.x, b.x); j.sill = [k, x, L.y]; let go = 0; if (!l.length) { j.ready = x > lo + 1.5 && x < hi - 1.5 ? j.ready + dt : 0; go = j.ready > 1.6; } else { j.ready = 0; const t = l.length === l.filter((o) => { const q = at(o); return q && !q.on; }).length && l.find((o) => o.off && !o.used && at(o).vy > 6 && at(o).y > 7.5); if (t && (l.length < 2 || j.n >= (L.late || 0))) { t.used = 1; go = 1; } }
    for (const o of l) if (at(o)?.on) o.used = 0; if (go) { j.ready = 0; j.q.shift(); j.sill = j.q.length ? [j.q[0][0], L.hatch[j.q[0][1]], L.y] : null; const i = add(s, cmd, k, x, L.y, 0, 0); s.o.at(-1).w = w; ev.push(['spawn', 'sp' + i, { i, k, x, y: L.y, sky: 1 }]); }
  },
  dropped() {},
};
