// HIGH BAR: sounds made in code: the creak of the bar, hands on steel, the wind of the swing, soft marimba notes. Kit files do the rest.
import { sound } from '../../kit/audio.js';
export function make() {
  const c = sound.ctx; if (!c || sound.buf.hb_slap) return; const R = c.sampleRate, mk = (n, sec, f) => { const b = c.createBuffer(1, sec * R | 0, R), d = b.getChannelData(0); f(d, d.length); sound.buf[n] = b; }, rnd = () => Math.random() * 2 - 1, TAU = Math.PI * 2;
  mk('hb_slap', .3, (d, n) => { let l = 0, h = 0; for (let i = 0; i < n; i++) { const t = i / R, x = rnd(); l += (x - l) * .22; h = x - l; const two = t > .022 ? Math.exp(-(t - .022) * 70) : 0; d[i] = (l * .9 + h * .12) * (Math.exp(-t * 60) + two * .7) * .8 + Math.sin(TAU * 132 * t) * Math.exp(-t * 26) * .4 + (Math.sin(TAU * 610 * t) + .6 * Math.sin(TAU * 1130 * t)) * Math.exp(-t * 17) * .05; } });
  mk('hb_go', .22, (d, n) => { let l = 0; for (let i = 0; i < n; i++) { const t = i / R; l += (rnd() - l) * (.1 + t * .9); d[i] = l * Math.sin(Math.PI * Math.min(1, t / .22)) * .5 + Math.sin(TAU * (240 + 420 * t) * t) * Math.exp(-t * 24) * .12; } });
  mk('hb_creak', .42, (d, n) => { let ph = 0, y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const t = i / R, f = 46 + 26 * Math.sin(t * 7) + 8 * Math.sin(t * 31); ph += f / R; let x = 0; if (ph > 1) { ph -= 1; x = 1 + rnd() * .35; } const w = TAU * 520 / R, r = .992, y = x + 2 * r * Math.cos(w) * y1 - r * r * y2; y2 = y1; y1 = y; d[i] = y * .07 * Math.sin(Math.PI * t / .42); } });
  mk('hb_wind', 2, (d, n) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { a += (rnd() - a) * .09; b += (a - b) * .16; d[i] = (a - b * .4) * 1.6; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); } });
  mk('hb_note', 1.1, (d, n) => { for (let i = 0; i < n; i++) { const t = i / R, f = 392; d[i] = (Math.sin(TAU * f * t) * Math.exp(-t * 5) + .28 * Math.sin(TAU * f * 3.93 * t) * Math.exp(-t * 16) + .1 * Math.sin(TAU * f * 9.2 * t) * Math.exp(-t * 40)) * Math.min(1, t * 900) * .4; } });
  mk('hb_rope', .3, (d, n) => { for (let i = 0; i < n; i++) { const t = i / R; d[i] = Math.sin(TAU * (95 + 30 * Math.exp(-t * 12)) * t) * Math.exp(-t * 11) * .5; } });
  for (const k of ['hb_slap', 'hb_go', 'hb_creak', 'hb_wind', 'hb_note', 'hb_rope']) sound.trim[k] = 1;
}
// a small tune under it all: soft notes over four chords, made from hb_note; more notes when he is on a roll
const CH = [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]], ST = .29;
export class Tune { constructor() { this.at = 0; this.i = 0; this.on = true; }
  step(row) { const c = sound.ctx; if (!c || !this.on || document.hidden) return; if (this.at < c.currentTime) this.at = c.currentTime + .05; while (this.at < c.currentTime + .25) { const i = this.i++, bar = (i >> 3) % 4, ch = CH[bar], k = i & 7, bus = sound.musBus; const n = (s, v) => { const o = c.createBufferSource(), g = c.createGain(); o.buffer = sound.buf.hb_note; o.playbackRate.value = 2 ** (s / 12); g.gain.value = v; o.connect(g).connect(bus || sound.master); o.start(this.at); }; if (k === 0) n(ch[0] - 24, .3); if (k === 4) n(ch[2] - 24, .2); if ([0, 3, 6].includes(k)) n(ch[1 + (i * 5 >> 2) % 3] - 12, .11); if (row > 2 && [2, 5, 7].includes(k)) n(ch[(i * 7 >> 1) % 4], .07); if (row > 6 && (k & 1)) n(ch[(i * 3) % 4] + 12, .045); this.at += ST; } }
}
