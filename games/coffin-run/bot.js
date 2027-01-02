// A player who only knows what his own screen shows and what his brother shouts. talk(word, data) goes over the voice line (the caller adds the delay).
import { GRAVE, FORK } from './path.js'; import { D0 } from './play.js';
export class Bot {
  constructor(g, { rnd = Math.random, react = .45, miss = 0, mute = false } = {}) { Object.assign(this, { g, rnd, react, miss, mute }); this.clear(); this.q = []; this.told = {}; this.talk = () => {}; this.t = 0; }
  clear() { this.l = 0; this.duckT = 0; this.stop = 0; this.runT = 0; }
  after(sec, f) { this.q.push({ t: this.t + sec * (.75 + this.rnd() * .5), f }); }
  hear(w, d) { this.after(this.react, () => this.obey(w, d)); }
  obey(w, d) { if (w === 'duck') this.duckT = 1.4; if (w === 'side') [this.l, this.from] = d; if (w === 'stop') this.stop = d || 4; if (w === 'go') this.stop = 0; if (w === 'run') this.runT = 4; if (w === 'ok') this.runT = 0; if (w === 'shake') { this.sh = d; this.shT = .9; } }
  say(key, w, d, self = w) { if (this.told[key]) return; this.told[key] = 1; if (this.rnd() < this.miss) return; this.after(this.react, () => { if (!this.mute) this.talk(w, d); if (self) this.obey(self, d); }); }
  step(dt = 1 / 60) {
    const g = this.g, s = g.s, b = g.b, h = g.him, i = g.input, W = g.way; this.t += dt; if (this.key !== g.key) { this.key = g.key; this.told = {}; this.clear(); } for (const x of this.q.filter((x) => x.t <= this.t)) x.f(); this.q = this.q.filter((x) => x.t > this.t);
    if (g.down > 0) { this.clear(); i.f = i.r = 0; i.duck = i.run = false; this.q = []; this.wasDown = true; return; } if (this.wasDown) { this.wasDown = false; this.told = {}; this.l = g.freeL(s.at); this.up = .4 + this.rnd() * .5; } this.up = (this.up || 0) - dt;
    this.duckT -= dt; this.stop -= dt; this.runT -= dt; this.shT = (this.shT || 0) - dt; const back = s.lead === g.me, sg = back ? -1 : 1, front = Math.max(b.s, h.s), d = g.d, c = s.crash.length;
    if (!back) for (const it of W.still) { const far = it.s - front; if (far < -6 || far > 17) continue;
      if (it.k === 'branch') { const v = Math.max(1.5, Math.hypot(h.vx, h.vz)); if (far < v * (this.react * 2 + .45 + g.rtt / 2) + .2 && far > -.5) this.say('b' + it.id + c + '/' + (this.t / .7 | 0), 'duck', 0, null); /* and again until he is through */ if (it.s - b.s < 1.3 && it.s - b.s > -.4) this.duckT = Math.max(this.duckT, .15); }
      if (it.k === 'stones' && far < 15) this.say('s' + it.id + c, 'side', [it.gap, it.id]); }
    else for (const it of W.still) if (it.k === 'fork' && it.s - front < 11 && it.s - front > -2) this.say('f' + it.id + c, 'side', [it.safe * 2.5, it.id]);
    for (const it of W.still) if (b.s > it.s + (it.k === 'fork' ? FORK + 2 : 2) && !this.told['x' + it.id] && Math.min(b.s, h.s) > it.s + 1) { this.told['x' + it.id] = 1; if (this.from === it.id) this.l = 0; }
    if (d) { const k = d.id + '/' + c, ahead = d.ahead, mine = ahead !== back; if (d.k === 'watch' && mine && d.t > .35) { this.say('w' + k, 'stop', 9); if (d.t > d.w + d.len + .1) this.say('g' + k, 'go'); } if (d.k === 'hound' && back) { this.say('h' + k, 'run'); if (this.runT < 1 && !this.told['o' + k]) { this.runT = 1.2; if ((this.rt = (this.rt || 0) - dt) < 0) { this.rt = 1.5; if (!this.mute) this.talk('run'); } } if (d.t > d.w) this.say('o' + k, 'ok'); } if (d.k === 'cling' && d.who !== g.me && d.t > .5) this.say('c' + k, 'shake', d.side, null); if (d.k === 'fly' && back && d.t > d.w - this.react * 2 - .5) this.say('y' + k, 'duck', 0); if (d.k === 'knock' && back && d.t > .8 && d.lie) this.say('r' + k, 'run'); if (d.k === 'knock' && back && d.t > .8 && !d.lie) { this.say('k' + k, 'stop', 9); if (d.t > d.w + d.len + .1) this.say('g' + k, 'go'); } }
    let f = sg, r = 0; const gate = !s.turned && s.at > W.turn - 3; if (gate) { i.f = 0; i.r = 1; i.run = i.duck = false; return; }
    if (s.turned && front > GRAVE - 7 && s.ph === 'run') { this.l = .85; const o = GRAVE - s.at; if (Math.abs(o) < .5) { f = 0; this.place = true; } else f = o > 0 ? sg : -sg; if (Math.abs(o) < .6 && Math.abs(this.l - b.l) < .5) { i.f = 0; i.r = 0; i.run = false; i.duck = true; return; } }
    if (this.stop > 0 || this.up > 0) f = 0; else { const e = g.e; if (back ? e > .75 : e < -.7) f = 0; if (!back && e > 2.2 && this.rnd() < .5) f = 1; }
    const err = this.l - b.l, a = W.at(b.s).h, along = f * sg, side = Math.abs(err) > .22 && !(this.stop > 0) ? Math.sign(err) : 0, t = b.yaw - a; if (along || side) { const F = along * Math.cos(t) + side * Math.sin(t), R = side * Math.cos(t) - along * Math.sin(t); f = Math.abs(F) > .4 ? Math.sign(F) : 0; r = Math.abs(R) > .4 ? Math.sign(R) : 0; } /* something on my back: no step to the side before he says which */ if (d?.k === 'cling' && d.who === g.me) r = this.shT > 0 ? this.sh : 0; i.f = f; i.r = r; i.run = this.runT > 0 && f !== 0; i.duck = this.duckT > 0;
  }
}
