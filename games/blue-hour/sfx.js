// Voices, room and glass. Loaded from snd/, silent if a file is missing.
import { LINES, SFX } from './lines.js';
export class Sfx { constructor(ctx, out) { this.ctx = ctx; this.out = out; this.b = {}; }
  async load() { await Promise.all([...SFX, ...Object.keys(LINES).map((k) => 'v_' + k)].map(async (n) => { try { const r = await fetch(new URL(`./snd/${n}.ogg`, import.meta.url)); if (r.ok) this.b[n] = await this.ctx.decodeAudioData(await r.arrayBuffer()); } catch {} })); }
  play(n, { vol = 1, pan = 0, delay = 0, rate = 1, from = 0, len, loop } = {}) { const b = this.b[n]; if (!b) return 0; const c = this.ctx, t = c.currentTime + Math.max(0, delay), s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.loop = !!loop; s.playbackRate.value = rate; g.gain.value = vol; p.pan.value = pan; s.connect(g).connect(p).connect(this.out); if (len) s.start(t, from, len); else s.start(t, from); return loop ? { s, g } : b.duration / rate; }
  say(k, { pan = 0, vol = 1.3, delay = 0 } = {}) { const L = LINES[k]; if (!L) return 0; const d = this.play('v_' + k, { pan, vol, delay }) || 1.8; this.onsay?.(k, L, d, delay); return d; } }
