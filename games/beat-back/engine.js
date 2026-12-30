// Plays the sounds. Everything is computed once at the start, then only started: a hit costs well under a millisecond.
import { sound } from '../../kit/audio.js'; import { render, VARS } from './synth.js'; import { clip } from './band.js'; import { THINGS } from './rules.js';
export class Engine {
  constructor(song) { sound.init(); this.song = song; this.ctx = sound.ctx; this.b = {}; this.i = 0; }
  wire() { const c = this.ctx; this.pre = c.createGain(); this.pre.gain.value = 1.45; this.pre.connect(sound.master); // the kit's compressor would look ahead 6 ms and pump: replaced by a limiter without any delay
    const g = c.createGain(), w = c.createWaveShaper(), N = 4097, y = new Float32Array(N); for (let i = 0; i < N; i++) y[i] = clip((i / (N - 1) * 2 - 1) * 3); w.curve = y; g.gain.value = 1 / 3; sound.master.disconnect(); sound.master.connect(g).connect(w).connect(c.destination); }
  key(i, m, x) { return i + m + '_' + x; }
  get(i, m = 0, x = 0) { x %= VARS[i] || 1; const k = this.key(i, m, x); if (this.b[k]) return this.b[k]; const d = render(i, m, x, this.ctx.sampleRate), a = this.ctx.createBuffer(1, d.length, this.ctx.sampleRate); a.copyToChannel(d, 0); return this.b[k] = a; }
  async load() { const S = this.song, L = []; for (const s of S.sets) s.forEach((m, l) => { for (let v = 0; v < 4; v++) L.push([THINGS[l], m, v]); }); for (const m of S.bassNotes) L.push(['bass', m]); for (const m of S.chordNotes) L.push(['organ', m]); for (const m of S.tuneNotes) L.push(['brass', m], ['brass', m - 12]); L.push(['brass', 77], ['wah', 53], ['wah', 57], ['kick'], ['snare', 0, 0], ['snare', 0, 1], ['hat', 0, 0], ['hat', 0, 1], ['hat', 0, 2], ['clap'], ['crash'], ['stick']);
    let t = performance.now(); for (const [i, m, v] of L) { this.get(i, m, v); if (performance.now() - t > 30) { await new Promise((r) => setTimeout(r)); t = performance.now(); } } this.wire(); }
  play(e, when = 0) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = this.get(e.i, e.m, e.x ?? this.i++); g.gain.value = e.v; p.pan.value = e.p || 0; s.connect(g).connect(p).connect(this.pre); s.start(when); return s; }
}
