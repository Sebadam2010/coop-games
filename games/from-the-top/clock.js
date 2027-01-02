// One song clock for two PCs. Each PC plays from its own sound card; only the moment when second 0 is heard is agreed on. (Grew out of Beat Back's clock.)
// perf = performance.now() in ms. "heard" = what comes out of the speaker now, not what is being computed.
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
export class Clock {
  constructor(ctx, net) { Object.assign(this, { ctx, net, o: [], off: 0, ss: [], sent: new Set(), rem: 0, ok: net.isHost, at0: null, bad: 0 });
    net.on('c', (c) => net.fast('c2', { c, h: performance.now() }));
    net.on('c2', ({ c, h }) => { if (!this.sent.delete(c)) return; const now = performance.now(); this.ss.push({ r: now - c, o: h - (c + now) / 2 }); if (this.ss.length > 30) this.ss.shift(); const best = [...this.ss].sort((a, b) => a.r - b.r).slice(0, 4); this.rem = best.reduce((q, x) => q + x.o, 0) / best.length; if (this.ss.length >= 5) this.ok = true; });
    if (!net.isHost) { net.on('@open', () => this.resync()); this.resync(); setInterval(() => this.ping(), 2000); } setInterval(() => this.sample(), 100); this.sample(); }
  ping() { if (!this.net.connected) return; const c = performance.now(); if (this.sent.size > 40) this.sent.clear(); this.sent.add(c); this.net.fast('c', c); }
  resync() { this.sent.clear(); this.ss = []; this.ok = this.net.isHost; let i = 0; clearInterval(this.k); this.k = setInterval(() => { this.ping(); if (++i > 14 && this.ok) clearInterval(this.k); }, 110); }
  // sound card time of what is heard, minus perf; the middle of many readings, because one reading jumps by some ms
  sample() { const c = this.ctx; if (c.state !== 'running') { this.o = []; return; } const now = performance.now(), ts = c.getOutputTimestamp?.(), o = ts && ts.contextTime > 0 && Math.abs(now - ts.performanceTime) < 500 ? ts.contextTime - ts.performanceTime / 1000 : c.currentTime - (c.outputLatency || c.baseLatency || 0) - now / 1000;
    if (this.o.length > 8 && Math.abs(o - this.off) > .06) { if (++this.bad > 5) { this.o = []; this.bad = 0; } else return; } else this.bad = 0; this.o.push(o); if (this.o.length > 41) this.o.shift(); this.off = med(this.o); }
  get ready() { return this.ok && this.o.length > 4; }
  // host: when shall second 0 be heard? In the host's perf. Both PCs turn it into the time of their own sound card, once: the stems then run on that card alone.
  start(hostPerf) { this.at0 = (hostPerf - this.rem) / 1000 + this.off; this.t0 = hostPerf; return this.at0; }
  // how far this PC's sound has drifted from the agreed moment (s). Over .04 the tracks are started again, with a fade.
  drift() { return this.at0 === null ? 0 : (this.t0 - this.rem) / 1000 + this.off - this.at0; }
  song(perf = performance.now()) { return this.at0 === null ? -99 : perf / 1000 + this.off - this.at0; }
  hostNow() { return performance.now() + this.rem; }
}
