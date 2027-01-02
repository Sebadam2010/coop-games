// st: '' open, 'shut' = the groove has not opened it (cannot be played, costs nothing)
// One player's ears: which note does a key press belong to, and how good was it. Pure. Times are seconds of the song as this player hears it
// (offset already taken off). Every PC judges only its own player; the other PC gets the verdict.
export const WINDOW = [.16, .13, .105, .085], FINE = .045;
export class Judge {
  constructor(notes, lv) { this.lv = lv; this.w = WINDOW[lv]; this.set(notes); this.out = []; this.hold = null; this.lastStray = -9; }
  set(notes, from = -9) { const old = new Map((this.n || []).map((n) => [n.i, n])); this.n = notes.map((n) => ({ ...n, st: old.get(n.i)?.st || (n.t < from ? 'skip' : n.need ? 'shut' : ''), d: old.get(n.i)?.d })); this.p = 0; }
  // start again from a second of the song: everything after it is open again
  rewind(t) { for (const n of this.n) if (n.t >= t - .05) { n.st = n.need ? 'shut' : ''; n.d = undefined; } else if (!n.st) n.st = 'skip'; this.p = 0; this.hold = null; }
  say(e) { this.out.push(e); return e; }
  press(lane, t) { let best = null, other = null; for (let k = this.p; k < this.n.length; k++) { const n = this.n[k]; if (n.t > t + this.w) break; if (n.st || n.t < t - this.w) continue; if (n.lane === lane) { if (!best || Math.abs(n.t - t) < Math.abs(best.t - t)) best = n; } else if (!other || Math.abs(n.t - t) < Math.abs(other.t - t)) other = n; }
    if (best) { const d = t - best.t; best.st = 'hit'; best.d = d; if (best.len) this.hold = { n: best, lane }; return this.say({ k: 'hit', n: best, d, fine: Math.abs(d) <= FINE, t }); }
    if (t - this.lastStray < .12) return null; this.lastStray = t; if (other && Math.abs(other.t - t) < this.w * .7) { other.st = 'miss'; return this.say({ k: 'wrong', n: other, lane, t }); } return this.say({ k: 'stray', lane, t }); }
  release(lane, t) { const h = this.hold; if (!h || h.lane !== lane) return null; this.hold = null; if (t < h.n.t + h.n.len - .17) { h.n.cut = true; return this.say({ k: 'cut', n: h.n, t }); } return this.say({ k: 'held', n: h.n, t }); }
  tick(t) { while (this.p < this.n.length && this.n[this.p].t < t - this.w) { const n = this.n[this.p]; if (!n.st) { n.st = 'miss'; this.say({ k: 'miss', n, t }); } else if (n.st === 'shut') { n.st = 'past'; this.say({ k: 'shut', n, t }); } this.p++; } for (let k = this.p; k < this.n.length && this.n[k].t < t - this.w; k++) if (!this.n[k].st) { this.n[k].st = 'miss'; this.say({ k: 'miss', n: this.n[k], t }); }
    const h = this.hold; if (h && t > h.n.t + h.n.len) { this.hold = null; this.say({ k: 'held', n: h.n, t }); } }
  take() { return this.out.splice(0); }
}
