// Train, rose, petals, endings. Pure.
import { END, LEN, HER, KILL } from './course.js';
export const PETALS = 12;
export const LEVELS = {
  easy: { name: 'Easy', pace: 9.2, top: 6.5, reach: 3.7, wallT: 2.1, good: .42, text: 'Slow train, long arms' },
  normal: { name: 'Normal', pace: 11, top: 8, reach: 3.35, wallT: 1.75, good: .32, text: 'The train gets away if you dawdle' },
  hard: { name: 'Hard', pace: 12.4, top: 9, reach: 2.95, wallT: 1.45, good: .24, text: 'Fast train, short arms' },
  insane: { name: 'Insane', pace: 13.8, top: 9.6, reach: 2.9, wallT: 1.25, good: .18, text: 'Every slip costs two petals' },
};
// The train. F = where its front is. It is never out of reach: it slows at a red signal before its last car has passed the bridge, but then you get on at the
// very back and have the whole roof to run. Quick runners land close to her window. That is the only clock.
export const START = 62;
export class Train {
  constructor(level = 'normal') { this.L = LEVELS[level]; this.F = START; this.v = 0; this.t = 0; this.go = false; }
  // first = the front runner, last = the one behind (metres), aboard = how many stand on the train
  step(dt, first, last, aboard) {
    if (!this.go) { if (first > 5) this.go = true; else return; } this.t += dt;
    const plan = START + this.L.pace * Math.max(0, this.t - 2.5), lo = first + 72, hi = Math.min(first + LEN - 24, END + LEN - 16);
    let want = Math.max(lo, Math.min(hi, plan)); if (first > END - 60) want = Math.max(Math.min(want, hi), END + 82);
    let v; if (aboard >= 2) v = this.L.top; else if (aboard === 1) v = this.F < END + LEN - 22 ? Math.min(this.L.top, (END + LEN - 22 - this.F) * .5) : 0; else v = Math.max(0, Math.min(19, this.L.pace * (first > 5 ? 1 : 0) + (want - this.F) * .9));
    if (aboard === 0 && want <= this.F + .1) v = Math.min(v, Math.max(0, (want - this.F) * .9 + this.L.pace * .9)); if (first > END - 22 && aboard === 0) v = Math.min(v, 6);
    if (aboard < 2 && this.F + v * dt > END + LEN - 14) v = 0;
    const a = (v > this.v ? 4 : 7) * dt; this.v += Math.max(-a, Math.min(a, v - this.v)); this.F += this.v * dt;
  }
}
export const fell = (p) => p.y < (p.cv ? 2.6 : p.d > END - 2 || p.x > 5 && p.d > 480 ? 1.5 : KILL(p.x, p.d));
// where a fallen runner gets up: beside the brother if he is further on, otherwise on his own last good spot
export const again = (mine, his, F) => { const at = (s) => (s ? (s.tr ? s.d + F : s.d) : -99), a = at(mine), b = at(his); const s = b > a - 1 ? his : mine; return s ? { ...s } : { x: 0, y: 1, d: 0, tr: 0 }; };
// the rose flies to where the brother is; longer throws take longer and are worth more
export const flight = (dist) => Math.max(.55, Math.min(1.5, .45 + dist * .028));
export const burst = (dist) => Math.min(5, 1.2 + dist * .12);
export const left = (lost) => Math.max(0, PETALS - lost[0] - lost[1]);
export const ENDINGS = [
  [12, 'NOT ONE PETAL LOST', 'She cries. He cries. The conductor cries.'], [9, 'A PROPER ROSE', 'She puts it in her hair.'], [6, 'STILL A ROSE', '"Did you run here?" You cannot speak yet.'],
  [3, 'MOSTLY A STICK', 'She counts the petals. It does not take long.'], [1, 'ONE BRAVE PETAL', 'It falls off while she says thank you.'], [0, 'A STICK', '"You ran all this way to give me... a stick?"'],
];
export const ending = (n) => ENDINGS.find(([k]) => n >= k);
// a good catch helps both, but most of all the one behind, so that the two stay together; and whoever is far behind runs a little faster
export const share = (lead) => (lead > 6 ? .5 : lead < -6 ? 1.5 : 1);
export const pull = (lead) => 3.2 * Math.max(0, Math.min(1, (-lead - 5) / 15));
