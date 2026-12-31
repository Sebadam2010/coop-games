// The whole game without pictures: canyons, money, trucks, who drives. The host runs one Game; both pages draw what it sends.
import { World, makeBridge, CANYONS, CARGO, PANEL, WB, DT } from './truss.js';
export const LEVELS = { relaxed: { strong: 1.15, trucks: 4, goal: 12000 }, normal: { strong: 1, trucks: 3, goal: 20000 }, nasty: { strong: .92, trucks: 2, goal: 22000 } };
export const BLADES = 4, BOOSTS = 2, SAVE = 100, RIDE = 1.5;
export const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
export class Game {
  constructor(mode = 'normal', seed = 1, from = null) { this.mode = mode; this.L = LEVELS[mode]; this.seed = seed; this.ci = 0; this.tries = 0; this.trucks = this.L.trucks; this.bank = 0; this.pot = 0; this.ev = []; this.stats = { cuts: 0, saves: 0, falls: 0, best: 0 }; this.acc = 0; if (from) Object.assign(this, from, { L: this.L, ev: [] }); this.plan(from?.now); }
  // what a refresh needs; only planning is kept, a crossing starts again from GO
  save() { const { seed, ci, tries, trucks, bank, pot, stats } = this; return { seed, ci, tries, trucks, bank, pot, stats, now: this.phase === 'choice' ? { choice: true, earned: this.earned } : { cuts: this.early, cargo: this.cargo } }; }
  plan(now) { this.phase = 'plan'; this.br = makeBridge(this.ci, this.seed * 31 + this.tries, this.L.strong); this.cargo = now?.cargo ?? 0; this.w = new World(this.br, this.cargo); this.early = []; this.cuts = new Map(); this.yes = [false, false]; this.vote = [null, null]; this.inp = [{}, {}]; this.wait = 0; this.earned = 0; this.saves = 0; this.hot = new Set(); this.blades = BLADES; this.boosts = BOOSTS; this.first = -1; this.broke = -9; this.won = null;
    for (const i of now?.cuts || []) { this.w.cut(i); this.early.push(i); this.cuts.set(i, 1); } this.w.ev.length = 0; if (now?.choice) { this.phase = 'choice'; this.won = true; this.earned = now.earned; } this.emit('phase'); }
  emit(...e) { this.ev.push(e); }
  get driver() { return this.tries % 2; } // they swap after every crossing
  get loot() { let s = 0; for (const [i, m] of this.cuts) s += this.br.beams[i].price * m; return Math.round((s + this.saves * SAVE) * CARGO[this.cargo].pay); }
  // what a cut pays now: 1 before GO; on the way 2, or 3 close to the truck
  times(i) { if (this.phase === 'plan') return 1; const b = this.br.beams[i], t = this.w.tr; return Math.abs(b.mx - t.x) < WB / 2 + PANEL * .6 ? 3 : 2; }
  canCut(p, i) { const b = this.br.beams[i]; if (!b?.price || !this.w.on[i]) return false; if (this.phase === 'plan') return true; return this.phase === 'cross' && p !== this.driver && this.blades > 0 && !this.w.tr.down && !this.w.tr.home && this.w.tr.x + WB / 2 > 0 && this.w.tr.x + WB / 2 < this.br.span; }
  act(p, a) {
    if (a.t === 'cut') { if (!this.canCut(p, a.i)) return; const m = this.times(a.i); this.cuts.set(a.i, m); this.stats.cuts++; if (this.phase === 'plan') { this.early.push(a.i); this.yes = [false, false]; } else this.blades--; this.w.cut(a.i); this.emit('cut', a.i, m, p); }
    else if (a.t === 'cargo' && this.phase === 'plan' && CARGO[a.c] && a.c !== this.cargo) { this.cargo = a.c; this.w.setCargo(a.c); this.yes = [false, false]; this.emit('cargo', a.c, p); }
    else if (a.t === 'yes') { if (this.phase !== 'plan' && this.phase !== 'lost' && this.phase !== 'over') return; this.yes[p] = !this.yes[p]; this.emit('yes', p); if (this.yes[0] && this.yes[1]) this.next(); }
    else if (a.t === 'vote' && this.phase === 'choice') { this.vote[p] = a.v; this.emit('yes', p); if (this.vote[0] !== null && this.vote[0] === this.vote[1]) this.settle(a.v); }
    else if (a.t === 'in') this.inp[p] = a;
    else if (a.t === 'boost' && this.phase === 'cross' && p === this.driver && this.boosts > 0 && this.w.tr.boost <= 0 && !this.w.tr.down) { this.boosts--; this.kick = true; this.emit('boost'); }
  }
  next() { this.yes = [false, false]; if (this.phase === 'plan') { this.phase = 'cross'; this.emit('phase'); } else if (this.phase === 'lost') { this.tries++; if (this.trucks <= 0) this.over(false); else this.plan(); } }
  settle(v) { if (v === 'ride') { this.pot = Math.round((this.pot + this.earned) * RIDE); } else { this.bank += this.pot + this.earned; this.pot = 0; } this.emit('settle', v); this.tries++; this.ci++; this.plan(); }
  over(won) { this.phase = 'over'; this.won = won; this.emit('phase'); }
  tick() { // one step of 1/60 s
    if (this.phase === 'over' || this.phase === 'choice' || this.phase === 'lost') return; const w = this.w, cross = this.phase === 'cross';
    if (this.wait > 0 && w.tr.down) { this.acc += this.wait > 2.2 ? .35 : .8; if (this.acc < 1) return this.clock(); this.acc -= 1; }
    if (cross) { const d = this.inp[this.driver], c = this.inp[1 - this.driver]; w.input(d.go || 0, c.dir || 0, this.kick); this.kick = false; } w.step(cross);
    for (const e of w.ev.splice(0)) { if (e[0] === 'cut') continue; if (e[0] === 'snap') { if (this.first < 0 && cross) this.first = e[1]; this.broke = w.t; this.emit('snap', e[1]); } else if (!this.wait) { this.wait = e[0] === 'down' ? 3.6 : 1.8; this.emit(e[0]); } }
    if (cross && !w.tr.down) for (let i = 0; i < w.dmg.length; i++) { if (!w.on[i]) { this.hot.delete(i); continue; } if (w.dmg[i] > .6) this.hot.add(i); else if (this.hot.has(i) && w.dmg[i] < .38) { this.hot.delete(i); if (w.t - (this.broke ?? -9) < 1.5 || w.tr.y < -1.6) continue; /* it only went slack because the bridge comes down */ this.saves++; this.stats.saves++; this.emit('save', i); } }
    this.clock();
  }
  clock() { if (!this.wait) return; this.wait -= DT; if (this.wait > 0) return; this.wait = 0; if (this.w.tr.home) { this.earned = this.loot; this.stats.best = Math.max(this.stats.best, this.earned); if (this.ci === CANYONS.length - 1) { this.bank += this.pot + this.earned; this.pot = 0; this.over(this.bank >= this.L.goal); } else { this.phase = 'choice'; this.emit('phase'); } } else { this.trucks--; this.stats.falls++; this.gone = this.pot + this.loot; this.pot = 0; this.phase = 'lost'; this.emit('phase'); } }
}
