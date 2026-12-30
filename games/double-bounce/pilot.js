// DOUBLE BOUNCE: bots and "show me". A pilot reads what a player can see (gym.info: where he is, how fast he turns, how
// long he has) and plays the keys: it writes gym.input and nothing else. Its mistakes are human ones: late or early keys.
//   const p = new Pilot(gym, 'master'); p.want('Double back (tuck)' or a spec from MOVES);   p.step() before world.step60()
const PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// dir -1 left (a back somersault when he faces right), 1 right; som whole somersaults; twists [half twists, begin after this many somersaults]
// fly: seconds of flight the move wants. Moves with `q` end on another part of the body.
export const MOVES = {
  'Tuck jump': { som: 0, shape: 'tuck', fly: .8 }, 'Pike jump': { som: 0, shape: 'pike', fly: .9 },
  'Half twist jump': { som: 0, tw: [1, 0], fly: .8 }, 'Full twist jump': { som: 0, tw: [2, 0], fly: 1.0 },
  'Seat drop': { som: 0, seat: true, fly: .7 },
  'Back somersault (tuck)': { dir: -1, som: 1, shape: 'tuck', fly: 1.0 }, 'Front somersault (tuck)': { dir: 1, som: 1, shape: 'tuck', fly: 1.0 },
  'Back somersault (pike)': { dir: -1, som: 1, shape: 'pike', fly: 1.15 }, 'Back somersault (straight)': { dir: -1, som: 1, shape: 'straight', fly: 1.45 },
  'Barani (straight)': { dir: 1, som: 1, shape: 'straight', tw: [1, .22], fly: 1.45 }, 'Back full (straight)': { dir: -1, som: 1, shape: 'straight', tw: [2, .10], fly: 1.5 },
  'Rudy (straight)': { dir: 1, som: 1, shape: 'straight', tw: [3, .10], fly: 1.6 }, 'Double full (straight)': { dir: -1, som: 1, shape: 'straight', tw: [4, .06], fly: 1.75 },
  'Double back (tuck)': { dir: -1, som: 2, shape: 'tuck', fly: 1.45 }, 'Double front (tuck)': { dir: 1, som: 2, shape: 'tuck', fly: 1.5 }, 'Double back (pike)': { dir: -1, som: 2, shape: 'pike', fly: 1.65 },
  'Half-out (tuck)': { dir: 1, som: 2, shape: 'tuck', tw: [1, 1.05], fly: 1.6 }, 'Full-out (tuck)': { dir: -1, som: 2, shape: 'tuck', tw: [2, .95], fly: 1.75 },
  'Triple back (tuck)': { dir: -1, som: 3, shape: 'tuck', fly: 1.85 }, 'Triple front (tuck)': { dir: 1, som: 3, shape: 'tuck', fly: 1.85 },
};
// sd of key timing (s), of the push, how well he judges the turn (rad), reaction, how he pushes
export const LEVELS = {
  beginner: { t: .055, push: .09, eye: .35, bias: .05, hold: true }, average: { t: .028, push: .05, eye: .16, bias: .02 }, master: { t: .010, push: .018, eye: .05, bias: 0 }, perfect: { t: 0, push: 0, eye: 0, bias: 0 },
};
const I = { tuck: 3.0, pike: 3.5, straight: 8.2, loose: 8.4 };

export class Pilot {
  constructor(gym, level = 'average', rnd = Math.random) { this.g = gym; this.L = typeof level === 'string' ? LEVELS[level] : level; this.rnd = rnd; this.move = null; this.was = ''; this.stage = 'idle'; this.flyMax = 9; this.plan(); }
  gauss() { let s = -3; for (let i = 0; i < 6; i++) s += this.rnd(); return s * 1.41; }
  want(m) { this.move = typeof m === 'string' ? { name: m, ...MOVES[m] } : m; this.stage = 'climb'; }
  // new errors for every bounce
  plan() { const { L } = this; this.slow = Math.sqrt(9.81 / this.g.world.gravity); this.ePush = this.gauss() * L.push + L.bias; this.eT = this.gauss() * L.t; this.eOpen = this.gauss() * L.t + L.bias * .5; this.eEye = this.gauss() * L.eye; this.eTw = Math.abs(this.gauss() * L.t); }
  // how long to hold left or right on the bed for this many turns in this flight
  loading(m, T) {
    const turn = 2 * PI * m.som - (m.shape === 'straight' ? .75 : .45), open = clamp(T * .26, .28, .42), start = .16, shape = m.shape || 'tuck', It = I[shape], k = shape === 'straight' ? 1 : 0;
    const H = turn / (k ? T / I.straight : (start * .75) / I.straight + (T - start - open) / It + open / (I.straight * .93)), g = this.g.world.gravity, z = this.g.info.next * g / 9.81, cap = (10 + 27 * clamp(z, .5, 2.1)) * clamp(z / .6, .05, 1) * Math.sqrt(g / 9.81);
    return { H, time: clamp(H / cap, 0, 1) * .26 * 1.03 };
  }
  step() {
    const { g, L } = this, f = g.info, u = g.input, m = this.move; u.tuck = u.pike = u.straight = false; u.lean = 0;
    if (f.phase === 'down') { u.push = false; this.was = 'down'; if (this.stage === 'go') this.stage = m ? 'climb' : 'idle'; return; }
    if (f.phase !== this.was) { if (f.phase === 'bed') { this.plan(); this.bed = 0; this.pushed = false; if (this.stage === 'go') { this.stage = 'done'; this.move = null; } } if (f.phase === 'air') { this.air = 0; this.opened = false; this.tapped = false; this.go = this.stage === 'load'; if (this.go) { this.stage = 'go'; this.flew = true; this.H = Math.abs(f.L[2]); this.dir = Math.sign(f.L[2]); this.lean0 = f.lean; } } this.was = f.phase; }
    if (f.phase === 'bed') {
      this.bed += 1 / 60; const T = f.next;
      // push: beginners hold; others press a little before the bottom
      if (L.hold) u.push = true; else { const lead = .06; if (this.bottomIn(f) < lead - this.ePush) this.pushed = true; u.push = this.pushed && (f.next < this.flyMax || this.stage === 'load'); }
      if (m && this.stage === 'climb' && T >= (m.fly || .8) * this.slow - .04 && this.bed < .03 && Math.abs(f.lean) < .5) this.stage = 'load';
      if (m && this.stage === 'load' && m.som) { const need = this.loading(m, Math.max(T, m.fly * this.slow)); u.lean = this.bed < need.time + this.eT + .008 ? m.dir : 0; }
      return;
    }
    // held keys stay down through the air for beginners (Space); others let go
    u.push = !!L.hold; this.air += 1 / 60; if (!this.go || !m && !this.fly) return; const w = m || this.fly;
    if (w.seat) { u.pike = true; return; }
    const T = f.left, turned = Math.abs(f.som) * 2 * PI + Math.abs(this.lean0), Hz = Math.abs(f.L[2]);
    if (!w.som) { if (w.shape) u[w.shape] = this.air > .12 && T > .32 + this.eOpen; if (w.tw && !this.tapped && this.air > .04) { u.twist += w.tw[0]; this.tapped = true; } return; }
    if (w.tw && !this.tapped && Math.abs(f.som) >= w.tw[1] + this.eTw) { u.twist += w.tw[0] * (w.side || 1); this.tapped = true; }
    // when to open: what is left to turn is what the open body will turn by itself in the time left
    const slow = Hz / I.straight, fast = Math.abs(f.spin), swing = Math.max(0, fast - slow) * .085, end = 2 * PI * w.som - (w.dir < 0 ? .38 : .14);
    if (!this.opened && this.air > .1) { if (turned + swing + slow * (T + .01) + this.eEye * .35 >= end + fast * this.eOpen) this.opened = true; }
    const shape = w.shape || 'tuck'; if (!this.opened && this.air > .07) u[shape] = true;
    // fine control: lean with or against the turn
    if (this.opened || shape === 'straight') { const e = end - (turned + Hz / Math.max(f.I, 6) * T) + this.eEye * .5; if (Math.abs(e) > .12) u.lean = -Math.sign(f.L[2]) * Math.sign(e); if (shape === 'straight' && T > .25) u.straight = true; }
  }
  bottomIn(f) { return f.vy >= 0 ? 0 : clamp(-f.vy * this.g.mass / Math.max(300, f.load * 1.15 - this.g.mass * this.g.world.gravity), 0, 1); }
}
