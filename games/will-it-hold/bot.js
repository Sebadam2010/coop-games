// Two bots that play a crossing. They see the bridge late (lag + reaction) and act through the same input as people.
import { World, PANEL, WB, SUB } from './truss.js';
// skill: 'lazy' full speed, weight never moves. 'ok' and 'good' watch the beams; pk = colours before GO, which both have seen.
export class Crew {
  constructor(br, pk, skill = 'good', delay = .55) { this.br = br; this.pk = pk; this.skill = skill; this.delay = skill === 'ok' ? delay + .25 : delay; this.q = []; this.dir = 0; this.go = 1; this.boosts = 2; }
  // look at the world every tick; returns {go, dir, boost}
  think(w) {
    if (this.skill === 'lazy') return { go: 1, dir: 0, boost: false };
    const t = w.tr; this.q.push({ t: w.t, x: t.x, v: t.v, w: t.w, r: Array.from(w.r), d: Array.from(w.dmg), on: Array.from(w.on) }); while (this.q.length > 1 && this.q[1].t <= w.t - this.delay) this.q.shift(); const s = this.q[0]; if (w.t - s.t < this.delay - .02) return { go: 1, dir: 0, boost: false };
    const x = s.x + s.v * (this.delay + .25); let push = 0, hot = 0, near = 0; // where the truck will be when the hand arrives
    for (const b of this.br.beams) { if (!s.on[b.i] || b.kind === 'deck' || b.kind === 'chord') continue; const bad = Math.max(0, this.pk[b.i] - .85) * 1.5 + s.d[b.i] * 3 + Math.max(0, s.r[b.i] - .9) * 2; if (!bad) continue;
      const foot = b.kind === 'post' || b.kind === 'cable' ? (this.br.nodes[b.a].y === 0 ? this.br.nodes[b.a].x : this.br.nodes[b.b].x) : b.mx, u = foot - x, k = Math.exp(-((u / 5) ** 2)); push -= bad * k * Math.max(-1, Math.min(1, u / 1.2)); hot = Math.max(hot, s.d[b.i] * k); near = Math.max(near, bad * k); }
    const goal = Math.max(-1, Math.min(1, push * 2.5)), e = goal - w.tr.w; this.dir = Math.abs(e) < .15 ? 0 : Math.sign(e); let boost = false; if (this.skill === 'good' && hot > .35 && this.boosts > 0 && t.x > 0) { boost = true; this.boosts--; }
    return { go: near > .3 && hot < .3 && s.v > 3 ? 0 : 1, dir: this.dir, boost };
  }
}
export function cross(br, cuts, cargo, pk, skill, delay, onTick) { const w = new World(br, cargo); for (const i of cuts) w.on[i] = 0; for (let i = 0; i < 90; i++) w.step(false); const c = new Crew(br, pk, skill, delay); let n = 0, snaps = 0; while (!w.tr.home && !w.tr.down && n++ < 3600) { const a = c.think(w); w.input(a.go, a.dir, a.boost); onTick?.(w); w.step(); } return { ok: w.tr.home, w, sec: n / 60, snaps: w.ev.filter((e) => e[0] === 'snap').length }; }
// the crew that made a plan: a table of where the weight should be, followed with a small error
export function planned(br, cuts, cargo, plan, { late = .15, go = 1, boost = true, seed = 0, onTick } = {}) { const w = new World(br, cargo); for (const i of cuts) w.on[i] = 0; for (let i = 0; i < 60; i++) w.step(false); let k = 0, B = 2; const hist = []; while (!w.tr.home && !w.tr.down && k++ < 3000) { hist.push(w.tr.x); const x = hist[Math.max(0, hist.length - 1 - Math.round(late * 60))], e = plan(x) - w.tr.w; let b = false; if (boost && B && w.tr.x > 0 && w.tr.boost <= 0 && w.dmg.some((d) => d > .6)) { b = true; B--; } w.input(go, Math.abs(e) < .12 ? 0 : Math.sign(e), b); onTick?.(w); w.step(); } return { ok: w.tr.home, w, sec: k / 60, snaps: w.ev.filter((e) => e[0] === 'snap').length }; }
