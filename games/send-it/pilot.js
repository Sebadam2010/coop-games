// SEND IT!: a pretend person at the keys, for the proofs and for showing moves. He sees the world .2 s late in his decisions and his fingers miss.
// new Pilot(runner, 'beginner' | 'good', rnd).step()  before every runner.step60()
const LEVEL = { beginner: { s: .11, miss: .14, st: .35, roll: .45, plan: .5 }, good: { s: .04, miss: .01, st: .9, roll: .95, plan: 1 } };
export class Pilot {
  constructor(r, level = 'good', rnd = Math.random, dir = 1) { this.r = r; this.L = LEVEL[level]; this.R = rnd; this.dir = dir; this.key = null; this.err = 0; this.use = null; this.used = {}; this.wait = 0; this.open = 0; }
  g() { let s = 0; for (let i = 0; i < 6; i++) s += this.R(); return (s - 3) / .707; }
  styles(k) { for (const s of ['front', 'back', 'side']) this.r.input[s] = s === k; }
  tap() { this.styles(this.pick || ''); this.r.press(); this.wait = .2; this.open = .5 + this.R() * .9; }
  choose(kind) { const l = { speed: ['', 'front', 'back', 'side'], lazy: ['', 'front'], kong: ['', 'back', 'side'], over: ['', 'front', 'side', 'back'], onto: ['', 'front'], climb: [''], open: ['front', 'back', 'side'], wallturn: ['', 'back'], swing: ['front', 'back', ''] }[kind] || ['']; if (this.R() > this.L.st) return kind === 'open' ? null : ''; return l.reduce((b, s) => ((this.used[kind + s] || 0) + this.R() * .5 < (this.used[kind + b] ?? 0) + .25 ? s : b), l[0]); }
  step() {
    const r = this.r, dt = 1 / 60; this.wait -= dt; this.open -= dt; if (r.mode === 'run' && r.x > r.place.end[1] - 2.6 && !r.want) this.dir = -1; if (r.mode === 'run' && r.x < r.place.end[0] + 3.4) this.dir = 1; if (r.mode === 'run' && this.was === 'air' && r.dir !== this.dir) this.dir = r.dir; this.was = r.mode; r.input.run = this.dir;
    if (r.mode === 'down') this.key = null; if (r.mode === 'help' || r.mode === 'swim') { r.input.run = 0; return; }
    // on the roofs: his own button, a closed gate, and the wall that needs two (me = 0 orange, 1 blue)
    const P = r.place; if (P.roofs) { this.dir = 1; r.input.run = 1; if (this.me !== undefined && r.mode === 'run') { for (const g of P.gates) { const p = g.plates[this.me]; if (r.x > p.x - 9 && r.x < p.x + 1.5) { if (r.goLane !== p.lane) { if (this.wait < 0) { r.lanes(Math.sign(p.lane - r.goLane)); this.wait = .15; } } return; } if (g.o.lanes.length && r.x > g.x - 3.2 && r.x < g.x) { r.input.run = 0; return; } } for (const w of P.walls) if (r.x > w.x - 13 && r.x < w.x) { if (r.goLane !== 1) { if (this.wait < 0) { r.lanes(1 - r.goLane); this.wait = .2; } } const h = r.helper; if (!h && w.first !== this.me) { if (r.x > w.x - 8) r.input.run = 0; return; } const n = r.next(''); if (n && ['help', 'lift'].includes(n.kind) && n.tau < .03 && this.wait < 0 && !r.want) { this.styles(''); r.press(); this.wait = .5; } return; } } }
    if (r.mode === 'run' && !r.want) {
      const n = r.next(this.pick || ''); if (n && n.o !== this.key) { this.key = n.o; this.pick = this.choose(n.kind); this.used[n.kind + this.pick] = (this.used[n.kind + this.pick] || 0) + 1; this.err = this.g() * this.L.s; this.skip = this.R() < this.L.miss; }
      if (n && this.wait < 0 && !this.skip && n.tau < 1.2) { if (n.tau + this.err < .008) this.tap(); return; } if (!n || (this.still = r.v < .5 ? (this.still || 0) + dt : 0) > 1.2) { this.key = null; this.still = 0; }
      if (this.open < 0 && this.wait < 0 && (!n || n.tau > 1.5) && r.v > 4.5) { const s = this.choose('open'); if (s) { const o = this.pick; this.pick = s; this.used['open' + s] = (this.used['open' + s] || 0) + 1; this.tap(); this.pick = o; } this.open = .8 + this.R(); }
    } else if (r.mode === 'perch' && this.wait < 0 && r.mt > .12 + Math.abs(this.g()) * this.L.s) { this.pick = this.R() < this.L.st * .3 ? 'front' : ''; this.tap(); this.wait = .5; }
    else if (r.mode === 'swing') { if (this.sw === undefined) { this.sw = .8 + this.g() * this.L.s * 3.5; const more = r.place.solids.some((b) => b.k === 'bar' && b.lanes.includes(r.lane) && (b.x - r.on.x) * r.dir > .5 && (b.x - r.on.x) * r.dir < 4); this.pick = more ? '' : this.choose('swing') || ''; } if (r.fv > 0 && r.f > this.sw || r.mt > 2.5) { this.tap(); this.sw = undefined; } }
    else if (r.mode === 'air' && r.air) { if (r.air !== this.a) { this.a = r.air; this.rl = this.R() < this.L.roll ? .16 + this.g() * this.L.s : -1; } if (r.vy < -4.6 && r.air.left < this.rl) { this.rl = -1; r.press(); } }
    else if (r.mode === 'hang' && r.mt > .3) r.press();
  }
}
