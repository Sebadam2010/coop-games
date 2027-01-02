// The crew: huge show-offs with a bet on your soap. The host's PC runs them. Pure.
// They creep only while nobody looks, freeze in a bodybuilder pose when somebody does (stare too long and they shuffle closer, still posing), prank, run off laughing, and play football with a lost soap.
import { half, floorAt, LADDER } from './course.js';
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), L = LADDER;
export const MODE = ['rest', 'creep', 'frozen', 'wind', 'prank', 'flee', 'ball', 'show', 'slip', 'sulk', 'hello'], PRANK = ['tickle', 'clap', 'boo'];
const lim = (z) => { const h = half(z); return [z < -22.8 && z > -25 ? -.35 : -h, z < -15.6 && z > -16.9 ? .55 : h]; };
export class Man {
  constructor(k, rnd) { this.k = k; this.rnd = rnd; this.x = k ? 2.6 : -.55; this.z = k ? -.9 : -8.7; this.y = 0; this.yaw = k ? 2.4 : Math.PI; this.mode = k ? 'rest' : 'hello'; this.t = 0; this.wait = 3 + k * 7; this.pose = k; this.kind = 'tickle'; this.v = 0; this.seenT = 0; this.un = 0; this.kick = 0; this.show = 5; this.tgt = 0; this.st = 0; this.ladder = false; this.ph = 0; this.n = 0; }
  set(m) { if (this.mode !== m) { this.mode = m; this.t = 0; this.near = 0; } }
  // how long he has been stared at: looking away only makes it fade slowly
  top() { return this.z < L.z && !this.ladder; }
  // one step of the way towards a spot; true when there
  go(tx, tz, sp, dt, W) {
    const up = tz < L.z; let gx = tx, gz = tz; if (!W.open && this.z > -26.5) gz = Math.max(gz, -26.4);
    if (this.ladder) { const d = up ? 1 : -1; this.y += d * Math.min(sp, 2) * .8 * dt; this.v = sp; this.ph += sp * dt * .5; this.x += (0 - this.x) * Math.min(1, dt * 8); this.z = L.z + .42; this.yaw = 0; if (this.y >= L.y1) { this.ladder = false; this.y = L.y1; this.z = L.z - .6; } else if (this.y <= L.y0) { this.ladder = false; this.y = L.y0; this.z = L.z + .6; } return false; }
    if (up !== this.z < L.z) { gx = 0; gz = up ? L.z + .5 : L.z - .5; if (Math.hypot(gx - this.x, gz - this.z) < .25) { this.ladder = true; this.y = up ? L.y0 + .05 : L.y1 - .05; return false; } }
    let dx = gx - this.x, dz = gz - this.z; const d = Math.hypot(dx, dz); this.v = 0; if (d < .06) return up === this.z < L.z; const s = Math.min(d, sp * dt); dx /= d; dz /= d; const nz = this.z + dz * s, [a, b] = lim(nz + dz * .5), [a2, b2] = lim(nz);
    this.x += dx * s; const ex = this.x < Math.max(a, a2) ? Math.max(a, a2) - this.x : this.x > Math.min(b, b2) ? Math.min(b, b2) - this.x : 0; if (ex) this.x += Math.sign(ex) * Math.min(Math.abs(ex), sp * dt * 1.2); if (Math.abs(ex) < .25) this.z = nz;
    this.y = floorAt(this.z); this.v = sp; this.ph += s; this.face(Math.atan2(-dx, -dz), dt, 9); return d < .2;
  }
  face(yaw, dt, k = 7) { let d = yaw - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * k); }
  at(p, dt, k) { this.face(Math.atan2(-(p.x - this.x), -(p.z - this.z)), dt, k); }
  far(p) { return Math.hypot(p.x - this.x, p.z - this.z, (p.y - this.y) * 1.4); }
  // W: { P: [two players {x,y,z,held,mode}], seen, S: [loose soaps {i,p,v,t}], open, L, soap(i, v), prank(kind, who), say(what) }
  step(dt, W) {
    this.t += dt; this.v = 0; if (this.mode !== 'frozen') this.st = Math.max(0, this.st - dt * .4); this.kick -= dt; const m = this.mode, near = W.P.map((p) => this.far(p)), T = this.tgt = W.P[this.tgt].held && near[this.tgt] < 30 ? this.tgt : W.P[1 - this.tgt].held ? 1 - this.tgt : near[0] < near[1] ? 0 : 1, p = W.P[T];
    this.seenT = W.seen ? this.seenT + dt : 0; this.un = W.seen ? 0 : this.un + dt;
    // a bar of soap shooting under his feet
    if (m !== 'slip' && !this.ladder) for (const s of W.S) { const v = Math.hypot(s.v[0], s.v[2]); if ((m !== 'ball' && m !== 'show' || s.t < 1) && v > 1.5 && Math.hypot(s.p[0] - this.x, s.p[2] - this.z) < .42 && Math.abs(s.p[1] - this.y) < .25) { this.set('slip'); this.down = 6; W.soap(s.i, [s.v[0] * .5 + (this.rnd() - .5) * 2, 2.6, s.v[2] * .5]); W.say('slip', this.k); return; } }
    // a soap on the floor: football
    const b = W.S.filter((s) => s.t > 1.5 && s.p[1] < this.y + 1.4).sort((a, c) => Math.hypot(a.p[0] - this.x, a.p[2] - this.z) - Math.hypot(c.p[0] - this.x, c.p[2] - this.z))[0], bd = b ? Math.hypot(b.p[0] - this.x, b.p[2] - this.z) : 99;
    if (b && bd < 11 && !this.ladder && ['rest', 'creep', 'frozen', 'flee', 'sulk'].includes(m) && (b.p[2] < L.z) === this.z < L.z) { this.set('ball'); this.show = 4 + this.rnd() * 2; this.long = 0; W.say('ball', this.k); return; }
    switch (this.mode) {
      // the first joke: he shows off in the doorway and slips himself
      case 'hello': if (this.t > 2) this.face(Math.PI - 1.35, dt, 7); if (this.t > 2.8) { this.set('slip'); this.down = 3; W.say('pride', this.k); } break;
      case 'rest': this.at(p, dt, 2); if (this.t > this.wait && Math.min(p.z, W.P[1 - T].z) < -6) this.set('creep'); break;
      case 'creep': { if (this.seenT > .12) { this.pose = (this.pose + 1 + Math.floor(this.rnd() * 3)) % 6; this.set('frozen'); W.say('freeze', this.k); break; } const d = near[T]; if (d < 1.15 && !this.ladder) { this.set('wind'); this.kind = this.rnd() < .6 ? 'tickle' : 'clap'; W.say('wind', this.k, T); break; }
        const a = d < 4 ? .8 : 1; const q = Math.max(.01, d); this.go(p.x - (p.x - this.x) / q * .8, p.z - (p.z - this.z) / q * .8 + (d < .5 ? .6 : 0), W.L.creep * a * (d > 12 ? 1.5 : 1), dt, W); break; }
      case 'frozen': { if (this.un > .6) { this.set('creep'); break; } const st = W.L.wind * 1.6; this.st += dt; if (this.st < st || this.ladder) { if (this.st > st * .55) this.at(p, dt, 1); break; } if (!this.near) { this.near = 1; W.say('shuffle', this.k, T); } if (near[T] < 1.15) { this.kind = 'boo'; this.st = 0; this.set('prank'); W.prank('boo', T, this.k); break; } if ((this.st - st) % .85 < .5) this.go(p.x, p.z, W.L.creep * .78, dt, W); this.at(p, dt, 9); break; }
      case 'wind': this.at(p, dt); if (this.seenT > .1) { this.pose = (this.pose + 1 + Math.floor(this.rnd() * 3)) % 6; this.set('frozen'); W.say('caught', this.k); break; } if (near[T] > 1.9) { this.set('creep'); break; } if (near[T] > .95) { const was = this.yaw; this.go(p.x, p.z, W.L.creep, dt, W); this.yaw = was; } if (this.t > W.L.wind) { this.set('prank'); W.prank(this.kind, T, this.k); } break;
      case 'prank': this.at(p, dt); if (this.t > 1.6) { this.set('flee'); W.say('laugh', this.k); this.to = cl(this.z + 9, -40.5 * (this.z > L.z ? 1 : 0) + (this.z > L.z ? 0 : -56) + 1, this.z > L.z ? -1 : L.z - 2); } break;
      case 'flee': if (this.go(this.rnd() * .1, Math.min(-1, this.to ?? this.z), 4.4, dt, W) || this.t > 4) { this.set('rest'); this.wait = 3 + this.rnd() * 3; } break;
      case 'ball': { this.long += dt; if (!b) { this.set('sulk'); W.say('lost', this.k); break; }
        const o = W.P.map((q) => Math.hypot(q.x - this.x, q.z - this.z)), same = W.P.map((q) => Math.abs(q.y - this.y) < 1), c = o[0] < o[1] ? 0 : 1, q = W.P[c];
        // between the two of you: he trips over it
        if (same[0] && same[1] && o[0] < 2.3 && o[1] < 2.3 && (W.P[0].x - this.x) * (W.P[1].x - this.x) + (W.P[0].z - this.z) * (W.P[1].z - this.z) < 0 && this.t > 1 || this.long > 24) { this.set('slip'); this.down = 4.5; W.soap(b.i, [(this.rnd() - .5) * 1.5, 3.2, (this.rnd() - .5) * 1.5]); W.say('slip', this.k); break; }
        this.show -= dt; if (this.show < 0 && bd < 1.5) { this.pose = (this.pose + 1) % 6; this.set('show'); W.say('show', this.k); break; }
        // keeps his body between you and the soap
        const qx = b.p[0] - q.x, qz = b.p[2] - q.z, ql = Math.hypot(qx, qz) || 1, k = o[c] < 5 && same[c] ? .5 : 0; this.go(b.p[0] - qx / ql * k, b.p[2] - qz / ql * k, bd > 2 ? 4.2 : 2.6, dt, W);
        if (bd < .75 && this.kick < 0 && Math.abs(b.p[1] - this.y) < .5) { this.kick = .9 + this.rnd() * .7; this.n++; const ang = Math.atan2(qx, qz) + (this.rnd() - .5) * 1.8, v = o[c] < 2 && same[c] ? 3 : 1.5; W.soap(b.i, [Math.sin(ang) * v, this.rnd() < .5 ? 2.4 : .5, Math.cos(ang) * v]); W.say('kick', this.k); } break; }
      case 'show': if (this.t > 1.9) { this.show = 4 + this.rnd() * 3; this.set(b ? 'ball' : 'sulk'); } else if (!b) this.set('sulk'); break;
      case 'slip': if (this.t > (this.down || 5)) { if (this.down === 3) this.set('sulk'); else this.set('rest'); this.wait = 3; } break;
      case 'sulk': this.at(p, dt); if (this.t > 1.6) { this.set('flee'); this.to = this.z > L.z ? Math.min(-1, this.z + 8) : Math.min(L.z - 2, this.z + 8); } break;
    }
  }
}
