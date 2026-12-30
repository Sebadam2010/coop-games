// One song clock for two PCs. Each PC plays from its own sound card; only the moment of bar 0 is agreed on.
// perf = performance.now() in ms. "heard" = what is coming out of the speaker now, not what is being computed.
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
export class Clock {
  constructor(ctx, net) { this.ctx = ctx; this.net = net; this.o = []; this.off = 0; this.ss = []; this.sent = new Set(); this.rem = 0; this.ok = net.isHost; this.at0 = null; this.t0 = null; this.jumps = 0; this.err = 0;
    net.on('c', (c) => net.fast('c2', { c, h: performance.now() }));
    net.on('c2', ({ c, h }) => { if (!this.sent.delete(c)) return; /* an answer meant for the page before the refresh */ const now = performance.now(), s = { r: now - c, o: h - (c + now) / 2 }; this.ss.push(s); if (this.ss.length > 24) this.ss.shift(); const best = [...this.ss].sort((a, b) => a.r - b.r).slice(0, 4); this.rem = best.reduce((q, x) => q + x.o, 0) / best.length; if (this.ss.length >= 5) this.ok = true; });
    net.on('@open', () => { if (!net.isHost) this.resync(); }); if (!net.isHost) { this.resync(); setInterval(() => this.ping(), 2000); } this.sample(); }
  ping() { if (!this.net.connected) return; const c = performance.now(); this.sent.add(c); if (this.sent.size > 40) this.sent.clear(); this.net.fast('c', c); }
  resync() { this.sent.clear(); this.ss = []; this.ok = false; let i = 0; clearInterval(this.k); this.k = setInterval(() => { this.ping(); if (++i > 12 && this.ok) clearInterval(this.k); }, 110); }
  // where the speaker is, in the time of the sound card, minus perf; the middle of many readings, because one reading jumps by some ms
  sample() { const c = this.ctx, now = performance.now(), ts = c.getOutputTimestamp?.(); const o = ts && ts.contextTime > 0 && Math.abs(now - ts.performanceTime) < 500 ? ts.contextTime - ts.performanceTime / 1000 : c.currentTime - (c.outputLatency || c.baseLatency || 0) - now / 1000; if (c.state !== 'running') return; if (this.o.length > 8 && Math.abs(o - this.off) > .08) { if (++this.bad > 5) { this.o = []; this.bad = 0; } else return; } else this.bad = 0; this.o.push(o); if (this.o.length > 41) this.o.shift(); this.off = med(this.o); }
  set(t0) { if (t0 !== this.t0) { this.t0 = t0; this.at0 = null; } }
  // call often: drift is taken out in steps nobody can hear, only a big hole makes it jump. Returns true after a jump.
  tick() { this.sample(); if (this.t0 === null || !this.ok || !this.o.length) return false; const want = (this.t0 - this.rem) / 1000 + this.off; if (this.at0 === null || Math.abs(want - this.at0) > .25) { this.at0 = want; this.jumps++; return true; } this.err = want - this.at0; if (Math.abs(this.err) > .003) this.at0 += Math.max(-.0002, Math.min(.0002, this.err)); return false; }
  get running() { return this.at0 !== null; }
  song(perf = performance.now()) { return perf / 1000 + this.off - this.at0; } // seconds of the song heard at that moment
  ctxAt(t) { return this.at0 + t; } // when to start a sound that belongs to second t of the song
  hostNow() { return performance.now() + this.rem; }
}
