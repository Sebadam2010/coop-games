// Pure rules: the plan of a night, what each brother sees, what a stop is worth. No DOM, no three.js.
export const LEN = 27, LINE = 6, CLOSE = 2.4, OPEN = 2.4, MAXBAD = 3, HALF = 5;
export const PACE = { relaxed: .92, normal: 1.12, nasty: 1.4 }; // metres a second
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const COATS = { grey: '#9b988f', red: '#8e1c18', blue: '#22417f', green: '#2c5f38', yellow: '#b98a1c' }, ITEMS = ['case', 'lantern', 'umbrella', 'bear'], HEADS = ['hat', 'bag'];
export const NAME = { case: 'a suitcase', lantern: 'a lantern', umbrella: 'an umbrella', bear: 'a teddy bear', hat: 'a hat', bag: 'a bag over the head' };
// how the two pictures can differ. ease 1: obvious, 2: needs a careful look. late: may begin in the middle of the walk
export const KINDS = {
  body: { ease: 1 }, item: { ease: 1, late: 1 }, head: { ease: 1, late: 1 }, nobodyCam: { ease: 1, late: 1 }, two: { ease: 1, late: 1 }, crawl: { ease: 1, late: 1 },
  coat: { ease: 2, late: 1 }, limp: { ease: 2, late: 1 }, still: { ease: 2, late: 1 }, near: { ease: 2, late: 1 }, stare: { ease: 2, late: 1 }, nobodyLift: { ease: 2 },
};
const pick = (r, a) => a[Math.floor(r() * a.length)], other = (r, a, not) => pick(r, a.filter((x) => x !== not));
const look = (r) => ({ body: r() < .5 ? 'man' : 'woman', coat: pick(r, Object.keys(COATS)), item: r() < .72 ? pick(r, ITEMS) : null, head: r() < .34 ? pick(r, HEADS) : null, gait: pick(r, ['calm', 'calm', 'limp', 'limp', 'stop', 'sway']), size: .94 + r() * .1, say: 1 + Math.floor(r() * 3), sayAt: 9 + r() * 10, stopAt: 11 + r() * 8, stopFor: 3 + r() * 2.5 });
export function visitor(r, kind) { const v = look(r); v.kind = kind || null; if (!kind) return v; // the camera shows v changed by diff, from distance `at` on
  const K = KINDS[kind], d = v.diff = {}; v.at = K.late && r() < .65 ? 11 + r() * 8 : 99;
  if (kind === 'body') { if (r() < .45) { v.body = 'guard'; v.coat = null; d.coat = pick(r, Object.keys(COATS)); } d.body = v.body === 'man' ? 'woman' : 'man'; } if (kind === 'item') d.item = v.item && r() < .5 ? null : other(r, ITEMS, v.item); if (kind === 'head') d.head = v.head ? null : pick(r, HEADS); if (kind === 'coat') d.coat = other(r, Object.keys(COATS), v.coat);
  if (kind === 'limp') { v.gait = r() < .5 ? 'limp' : 'calm'; d.gait = v.gait === 'limp' ? 'calm' : 'limp'; } if (kind === 'still' || kind === 'near' || kind === 'crawl') v.gait = 'calm'; if (kind === 'near') v.at = 15 + r() * 6; if (kind === 'still') v.at = 9 + r() * 9; return v; }
// what somebody sees of a visitor at distance d (metres to the doors). who: 'lift' | 'cam'. null: nobody there
export function sees(v, d, who) { const on = v.kind && d <= v.at; if (who === 'lift') return v.kind === 'nobodyLift' ? null : { ...v, d }; if (!on) return { ...v, d }; const o = { ...v, ...v.diff, d };
  if (v.kind === 'nobodyCam') return null; if (v.kind === 'two') o.behind = true; if (v.kind === 'crawl') o.gait = 'crawl'; if (v.kind === 'stare') o.stare = true; if (v.kind === 'still') { o.d = v.at; o.gait = 'stand'; } if (v.kind === 'near') o.d = Math.max(1.3, d - 9); return o; }
// nine stops: eight with visitors, one where nobody comes. lesson: the first two are always a person and then an easy difference
export function night(seed, lesson) { const r = rng(seed), sh = (a) => { a = [...a]; for (let i = a.length; i-- > 1;) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const easy = sh(Object.keys(KINDS).filter((k) => KINDS[k].ease === 1)), hard = sh(Object.keys(KINDS).filter((k) => KINDS[k].ease === 2));
  let t; do t = [...sh([1, 1, 0, 0]), ...sh([1, 1, 0])]; while (/111|000/.test(t.join('')) || lesson && (t[0] || !t[1])); // 1: not a person
  const stops = t.map((x, i) => ({ v: [visitor(r, x ? (i < 3 ? easy : r() < .8 ? hard : easy).pop() : null)] }));
  const p = visitor(r, null), q = visitor(r, r() < .7 ? pick(r, ['item', 'head', 'coat', 'body', 'nobodyCam', 'crawl']) : null); p.gait = 'calm'; q.gait = 'calm'; q.at = 99; q.gap = 11; stops.push({ v: [p, q] }); // the last: two, one behind the other
  stops.splice(3 + Math.floor(r() * 4), 0, { v: [], empty: true, back: 5 + r() * 4 }); // nobody comes, but the lift is not empty
  const b = pick(r, stops.map((s, i) => i).filter((i) => i > 1 && i < 8 && !stops[i].empty && Math.abs(i - stops.findIndex((s) => s.empty)) > 1)); if (b !== undefined) stops[b].back = 6 + r() * 5;
  return stops; }
// out: { in: [true/false per visitor], back: true when the one behind him was never sent away }
export function judge(stop, out) { const r = { saved: 0, bad: 0, lines: [], got: 0, lost: 0 }; stop.v.forEach((v, i) => { const inn = out.in[i]; if (!v.kind && inn) r.saved++; else if (!v.kind) { r.bad++; r.lost++; } else if (inn) { r.bad++; r.got++; } r.lines.push({ person: !v.kind, in: !!inn, kind: v.kind, v }); }); if (out.back) { r.bad++; r.got++; r.back = true; } return r; }
export const people = (stops) => stops.reduce((n, s) => n + s.v.filter((v) => !v.kind).length, 0);
const he = (v) => v.body === 'man' ? 'He' : 'She', thing = (v, d = v) => ({ item: d.item ? NAME[d.item] : 'nothing in the hand', head: d.head ? NAME[d.head] : 'nothing on the head', coat: 'a ' + d.coat + ' coat', body: d.body === 'guard' ? 'your brother' : 'a ' + d.body }); // one plain line: what gave it away
export function why(v) { const c = { ...v, ...v.diff }, a = thing(v)[v.kind], b = thing(c)[v.kind]; return ({ nobodyCam: 'The camera showed nobody.', nobodyLift: 'Only the camera showed somebody.', two: 'The camera showed a second one behind.', crawl: 'On camera it was crawling.', still: 'On camera it stood still.', near: 'On camera it was much closer.', stare: 'On camera it stared into the camera.', limp: v.gait === 'limp' ? 'On camera it did not limp.' : 'On camera it was limping.' })[v.kind] || `Lift: ${a}. Camera: ${b}.`; }
export const fresh = (seed, lesson, mode, first = 0) => ({ n: 1, ph: 'cards', i: 0, seed, lesson: !!lesson, mode, first, saved: 0, lost: 0, bad: 0, dead: 0, pass: [], ready: [0, 0], log: [], res: null });
export const liftOf = (s) => (s.i < HALF ? s.first : 1 - s.first);
export function result(s, stops, out) { const r = judge(stops[s.i], out); s.saved = Math.max(0, s.saved + r.saved - r.got); s.lost += r.lost + r.got; s.bad += r.bad; for (const l of r.lines) if (l.person && l.in) s.pass.push({ body: l.v.body, coat: l.v.coat, item: l.v.item === 'lantern' ? null : l.v.item, head: l.v.head, size: l.v.size }); for (let k = 0; k < r.got; k++) s.pass.pop(); s.res = r; s.log.push(r.bad ? 0 : 1); s.ph = s.bad >= MAXBAD ? 'dead' : 'result'; s.ready = [0, 0]; s.n++; }
export function next(s, stops) { s.ready = [0, 0]; s.n++; if (s.ph === 'cards' || s.ph === 'swap') s.ph = 'stop'; else if (s.ph === 'dead') { s.dead++; s.bad = MAXBAD - 2; advance(s, stops); } else if (s.ph === 'result') advance(s, stops); else if (s.ph === 'end') { const f = fresh(s.seed + 7919, false, s.mode, 1 - s.first); f.n = s.n; Object.assign(s, f, { ph: 'stop' }); } }
function advance(s, stops) { s.i++; s.res = null; s.ph = s.i >= stops.length ? 'end' : s.i === HALF ? 'swap' : 'stop'; }
