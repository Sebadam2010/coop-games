// DOUBLE BOUNCE: what was that? Watches one gymnast's info and events and names, rates and judges each flight.
// No DOM. Counting is geometric: how far the body turned between leaving and landing, in quarter somersaults that fit
// the part he left from and landed on, and in half twists. Direction is seen from his own facing at take-off.
const PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// body angle (quarters, falling backward positive) when lying or sitting on a part
const REST = { feet: 0, knees: 0, seat: 0, legs: 0, hands: 0, back: 1, front: -1, head: 2 };
const FR = ['', '¼', '½', '¾'], TW = n => n === 1 ? 'half' : n === 2 ? 'full' : n === 4 ? 'double' : n === 6 ? 'triple' : `${n >> 1 || ''}${n & 1 ? '½' : ''}`;

const FRONT1 = { 0: 'Front somersault', 1: 'Barani', 2: 'Full front', 3: 'Rudy', 5: 'Randy', 7: 'Adolph' };
const BACK1 = { 0: 'Back somersault', 1: 'Back half', 2: 'Back full', 3: 'Back 1½ twist', 4: 'Double full', 6: 'Triple full' };

// in: half twists in the first somersault, out: in the last
export function nameOf({ quarters: q, halves: h, back, from, to, shape, split = [] }) {
  const tw = Math.abs(h), n = Math.abs(q), som = n >> 2, ft = p => p === 'feet', sh = (n % 4 || ft(to) ? '' : ' to ' + to) + (shape === 'loose' ? '' : ` (${shape})`);
  const inn = split.filter(s => s < 1).length, out = tw - inn, t = tw ? ` with ${TW(tw)} twist` : '';
  if (to === 'head') return 'Headfirst';
  if (n === 0) {
    if (ft(from) && ft(to)) return tw ? `${TW(tw)[0].toUpperCase() + TW(tw).slice(1)} twist jump` : shape === 'loose' || shape === 'straight' ? 'Straight jump' : `${shape[0].toUpperCase() + shape.slice(1)} jump`;
    if (from === 'seat' && to === 'seat') return tw === 1 ? 'Swivel hips' : tw === 2 ? 'Roller' : 'Seat bounce' + t;
    if (to === 'seat') return tw ? `${TW(tw)[0].toUpperCase() + TW(tw).slice(1)} twist to seat` : 'Seat drop';
    if (from === 'back' && to === 'back') return tw === 2 ? 'Cat twist' : tw ? 'Back to back' + t : 'Back bounce';
    if (from === 'front' && to === 'front') return tw ? 'Front to front' + t : 'Front bounce';
    if (to === 'knees') return 'Knee drop' + t;
    return ft(to) ? 'Up to feet' + t : `To ${to}` + t;
  }
  if (from === 'back' && to === 'back' && tw === 1 && n === 2) return 'Cradle';
  if (n === 1) {
    if (to === 'back') return (from === 'seat' ? 'Seat to back' : 'Back drop') + t; if (to === 'front') return (from === 'seat' ? 'Seat to front' : 'Front drop') + t;
    return `${from[0].toUpperCase() + from.slice(1)} to ${to}` + t;
  }
  if (n === 2) return (to === 'front' ? 'Back to front' : 'Front to back') + t;
  if (n === 3 && !tw) { if (to === 'back' && !back) return 'Crash dive' + sh; if (to === 'front' && back) return 'Lazy back' + sh; }
  if (n === 5 && ft(to)) {
    if (from === 'back' && !back) return ({ 0: 'Ball out', 1: 'Barani ball out', 3: 'Rudy ball out', 5: 'Randy ball out' }[tw] || 'Ball out' + t) + sh;
    if (from === 'front' && back) return ({ 0: 'Cody', 2: 'Full Cody' }[tw] || 'Cody' + t) + sh;
  }
  if (n === 9 && ft(to)) { if (from === 'back' && !back) return 'Double ball out' + t + sh; if (from === 'front' && back) return 'Double Cody' + t + sh; }
  if (n % 4 === 0) {
    if (som === 1) return ((back ? BACK1 : FRONT1)[tw] || (back ? 'Back' : 'Front') + t) + sh;
    if (som === 2) {
      if (!tw) return (back ? 'Double back' : 'Double front') + sh;
      if (tw === 1) return (back ? (inn ? 'Back half-in' : 'Back half-out') : inn ? 'Barani-in' : 'Half-out') + sh;
      if (tw === 2) return (inn === 1 ? (back ? 'Back half-in half-out' : 'Half-in half-out') : (back ? '' : 'Front ') + (inn ? 'Full-in' : 'Full-out')) + sh;
      if (tw === 3 && !back) return (inn === 1 ? 'Full-half' : inn ? 'Rudy-in' : 'Rudy-out') + sh;
      if (tw === 4 && back) return (inn === 2 ? 'Full-in full-out' : 'Double full double back') + sh;
      if (tw === 6 && back) return 'Miller' + sh;
      if (tw === 5 && !back) return 'Randy-out' + sh;
    }
    if (som === 3) return (!tw ? (back ? 'Triple back' : 'Triple front') : tw === 1 && !back ? 'Triffis' : (back ? 'Triple back' : 'Triple front') + t) + sh;
    if (som === 4) return (back ? 'Quad back' : 'Quad front') + t + sh;
  }
  return `${som || ''}${FR[n % 4]} ${back ? 'back' : 'front'}${ft(to) ? '' : ' to ' + to}${t}${sh}`;
}
// 0.1 for each quarter somersault and half twist, more for whole somersaults, and for pike and straight
export function diffOf({ quarters, halves, shape }) {
  const q = Math.abs(quarters), h = Math.abs(halves), s = q >> 2; let d = q + h + [0, 1, 2, 4, 6, 8][Math.min(5, s)];
  if (s && (shape === 'pike' || shape === 'straight') && (!h || s > 1)) d += s; return d / 10;
}

export class Judge {
  constructor(id = 0) { this.id = id; this.reset(); }
  reset() { this.f = null; this.combo = 0; this.last = null; this.count = {}; this.t = 0; }
  // call once per 1/60 s after world.step60(); events may hold both gymnasts' events
  step(info, events) {
    const out = [];
    for (const e of events) {
      if (e.g !== this.id) continue;
      if (e.k === 'leave') this.f = { phi: e.phi, psi: e.psi, from: e.part, face: e.face, x: e.x, z: e.z, n: 0, tuck: 0, pike: 0, line: 0, half: 0, split: [], open: 0, spin: 0 };
      else if (e.k === 'land' && this.f) { if (e.flight > .28 || e.bad) out.push(this.finish(e)); this.f = null; }
      else if (e.k === 'crash' || e.k === 'reset') { if (e.k === 'crash' && this.last && !this.last.fell && e.t - this.last.t < .7) { this.last.fell = true; out.push({ fell: true, k: 'fell', of: this.last }); } this.combo = 0; this.f = null; }
    }
    const f = this.f;
    if (f && info.phase === 'air') {
      f.n++; f.held = info.shape; const bent = info.hip > (info.shape === 'tuck' || info.shape === 'pike' ? 1.15 : 1.7);      // (what he does by himself to land well is not a tuck)
      if (bent && info.knee > 1.1) f.tuck++; else if (bent && info.knee < .6) f.pike++; else if (info.hip < .5 && info.shape === 'straight') f.line++;
      f.open = bent ? 0 : f.open + 1; const h = Math.floor(Math.abs(info.twist) * 2 + .5); while (f.half < h) { f.split.push(Math.floor(Math.abs(info.som) + .0)); f.half++; }
    }
    return out;
  }
  finish(e) {
    const f = this.f, halves = Math.round((e.psi - f.psi) / PI), face1 = f.face * (halves & 1 ? -1 : 1), raw = (e.phi - f.phi) / (PI / 2);
    const want = (REST[e.part] || 0) * face1 - (REST[f.from] || 0) * f.face; let q = want + 4 * Math.round((raw - want) / 4); if (Object.is(q, -0)) q = 0;
    const back = q * f.face > 0, soms = Math.abs(q) / 4, n = Math.max(1, f.n), shape = f.tuck > n * .22 ? 'tuck' : f.pike > n * .22 ? 'pike' : f.line > n * .4 ? 'straight' : 'loose';
    const split = f.split.slice(0, Math.abs(halves)).map(s => Math.min(s, Math.max(0, Math.ceil(soms) - 1))), T = { quarters: q, halves, shape, from: f.from, to: e.part, back, split };
    const off = e.part === 'feet' ? Math.abs(e.lean) : Math.abs(wrap(e.phi - (REST[e.part] || 0) * face1 * PI / 2)), dx = Math.hypot(e.x, e.z), miss = Math.abs(wrap((e.psi - f.psi) - halves * PI));
    let x = 10; x -= clamp((off - .14) * 6, 0, 3); x -= clamp(e.tilt * 4, 0, 1.5); x -= clamp((dx - .45) * 1.6, 0, 2); x -= clamp((miss - .12) * 3, 0, 1.5);
    if (soms >= 1 && f.tuck + f.pike > 0) x -= clamp((.2 - f.open / n) * 8, 0, 1.6);                     // opened too late
    if (e.stumble) x = Math.min(x, 3);
    // getting back up to feet (back/front/seat/knees to feet, with or without twist) or plain bouncing on back/front/seat is never a trick;
    // a landing on the back or front counts, after a somersault too, when it is a good one: flat (within 40 degrees), not tipped sideways,
    // no longer curled up. A somersault onto the seat counts when it was meant: pike held on landing,
    // or upright (within 25 degrees) and not curled up. A somersault that ends on the knees has failed; seat and knee drops without one count.
    const aq = Math.abs(q), feet = e.part === 'feet', up = f.from !== 'feet' && (feet && aq < 4 || e.part === f.from && !aq && !halves), cradle = f.from === 'back' && e.part === 'back' && aq === 2 && Math.abs(halves) === 1;
    const lying = e.part === 'back' || e.part === 'front', curled = shape === 'tuck' && f.open < 4, flat = off <= .7 && e.tilt <= .35, sat = e.part === 'seat' && e.tilt <= .35 && (f.held === 'pike' || off <= .45 && f.held !== 'tuck' && !curled);
    const fell = !!e.bad, failed = !up && (fell || e.part === 'head' || lying && !cradle && (!flat || curled) || !feet && !lying && (aq >= 2 && !sat || f.from === 'feet' && curled)), plain = !up && !failed && feet && f.from === 'feet' && !aq && !halves && (shape === 'loose' || shape === 'straight');
    if (failed) x = 0;
    const diff = up || failed && !fell ? 0 : diffOf(T), name = up ? '' : failed && !fell ? 'Missed' : nameOf(T), t = Object.assign(T, { up, failed, real: !up && !failed && !plain, name, diff, exec: fell ? 0 : +clamp(x, 0, 10).toFixed(1), flight: e.flight, travel: Math.hypot(e.x - f.x, e.z - f.z), top: e.top, fell, stumble: !!e.stumble, t: e.t, g: this.id });
    const key = `${q}/${halves}/${t.from}/${t.to}/${t.shape}`, seen = this.count[key] || 0; if (diff) this.count[key] = seen + 1;
    this.combo = failed || e.stumble ? 0 : diff > 0 ? this.combo + 1 : 0; t.combo = this.combo; t.repeat = seen; this.last = t; return t;
  }
}
