// "Your own sounds": a noise from the microphone becomes a thing to hit. The first half is pure (node tests it), mic() needs a page.
import { level } from './synth.js';
export const RATE = 22050, LONG = .5, MINE = (me) => (me ? [2, 3] : [0, 1]);
const env = (x, i, n) => { let e = 0, c = 0; for (let j = Math.max(0, i); j < i + n && j < x.length; j++) { e += x[j] * x[j]; c++; } return Math.sqrt(e / (c || 1)); };
// a hit has to sound at once: cut to where the noise is a quarter of its full strength, end when it has died away. null = nothing there
export function trim(x, sr) {
  const n = Math.round(sr * .004), E = []; for (let i = 0; i + n <= x.length; i += n) E.push(env(x, i, n)); const pk = Math.max(0, ...E); if (pk < .008) return null;
  const a = E.findIndex((e) => e > pk * .25); let b = E.length - 1; while (b > a && E[b] < pk * .06) b--; const i0 = Math.max(0, a * n - Math.round(sr * .003)), len = Math.min(Math.round(LONG * sr), Math.max(Math.round(sr * .06), (b + 1) * n - i0)), o = x.slice(i0, i0 + len);
  const f = Math.round(sr * .002), g = Math.min(o.length >> 1, Math.round(sr * .03)); for (let i = 0; i < f && i < o.length; i++) o[i] *= i / f; for (let i = 0; i < g; i++) o[o.length - 1 - i] *= i / g; return level(o, sr);
}
export function resample(x, step) { const n = Math.floor((x.length - 1) / step), o = new Float32Array(Math.max(1, n)); let y = 0; const src = step > 1 ? new Float32Array(x.length) : x; if (step > 1) { const a = 1 - Math.exp(-2.6 / step); let z = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); z += a * (y - z); src[i] = z; } } for (let i = 0; i < n; i++) { const p = i * step, j = p | 0; o[i] = src[j] + (src[j + 1] - src[j]) * (p - j); } return o; }
// one byte per sample, as on the telephone, as text
export const pack = (x) => { let s = ''; for (const v of x) { const a = Math.min(1, Math.abs(v)); s += String.fromCharCode(128 + Math.round(Math.sign(v) * 127 * Math.log1p(255 * a) / Math.log(256))); } return btoa(s); };
export const unpack = (t) => { const s = atob(t), o = new Float32Array(Math.min(s.length, Math.ceil(RATE * LONG) + 9)); for (let i = 0; i < o.length; i++) { const v = (s.charCodeAt(i) - 128) / 127; o[i] = Math.sign(v) * (Math.exp(Math.abs(v) * Math.log(256)) - 1) / 255; } return o; };
// the note somebody sang, as a midi number, or null for a clap or a burp without one
export function tone(x, sr = RATE) {
  const n = Math.min(1400, x.length >> 1); if (n < 500) return null; let at = 0, best = 0; for (let i = 0; i + 2 * n <= x.length; i += 200) { const e = env(x, i, n); if (e > best) { best = e; at = i; } } let bl = 0, bv = 0; const c = [];
  for (let L = Math.floor(sr / 900); L < Math.min(n, sr / 75); L++) { let a = 0, p = 0, q = 0; for (let i = 0; i < n; i += 2) { const u = x[at + i], v = x[at + i + L]; a += u * v; p += u * u; q += v * v; } c[L] = a / Math.sqrt(p * q + 1e-9); if (c[L] > bv) { bv = c[L]; bl = L; } }
  if (bv < .8) return null; for (let L = Math.floor(sr / 900) + 1; L < bl; L++) if (c[L] > bv * .93 && c[L] >= c[L - 1] && c[L] >= (c[L + 1] ?? 0)) { bl = L; break; } return 69 + 12 * Math.log2(sr / bl / 440);
}
const PC = [null, 9, 5, 0, 7, 2, 9, 5], FREE = [0, 3, -2, 5, -4, 2, -5, 4], PENTA = [2, 5, 7, 9, 0], wrap = (d) => ((d + 6) % 12 + 12) % 12 - 6;
export const shift = (m, k) => { if (m === null) return FREE[k % 8]; const pc = PC[k % 8]; return pc === null ? PENTA.map((p) => wrap(p - m)).sort((a, b) => Math.abs(a) - Math.abs(b))[0] : wrap(pc - m); }; // beat k: his note is pulled into the key of the song
export const cook = (rec, k, sr) => resample(rec.x, 2 ** (shift(rec.m, k) / 12) * RATE / sr);
export const recFrom = (t) => { const x = unpack(t); return { t, x, m: tone(x) }; };
// ---------- the microphone. say(state): ask | quiet | now | got. Gives a recording, or throws: 'none' (heard nothing) or anything else (no microphone)
export async function mic(ctx, say) {
  say('ask'); const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  try {
    if (!ctx._own) { await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob(['registerProcessor("own",class extends AudioWorkletProcessor{process(i){const x=i[0][0];if(x)this.port.postMessage(x.slice());return true}})'], { type: 'text/javascript' }))); ctx._own = 1; }
    const s = ctx.createMediaStreamSource(st), w = new AudioWorkletNode(ctx, 'own', { numberOfOutputs: 0 }), sr = ctx.sampleRate, buf = []; let n = 0, floor = 0, on = -1, open = 0; say('quiet');
    const x = await new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('none')), 6500); w.port.onmessage = ({ data }) => { buf.push(data); n += data.length; const e = env(data, 0, data.length), T = n / sr; if (T < .3) return; /* the click of the mouse and of the microphone */ if (T < .6) { floor = Math.max(floor, e); return; } if (!open) { open = 1; say('now'); } if (on < 0 && e > Math.max(.015, Math.min(.12, floor * 3.5))) on = n; if (on > 0 && n > on + sr * (LONG + .1)) { clearTimeout(t); const all = new Float32Array(n); let p = 0; for (const b of buf) { all.set(b, p); p += b.length; } res(all.slice(Math.max(0, on - Math.round(sr * .06)))); } }; s.connect(w); });
    s.disconnect(); w.port.onmessage = null; const y = trim(resample(x, sr / RATE), RATE); if (!y) throw new Error('none'); say('got'); return recFrom(pack(y));
  } finally { for (const t of st.getTracks()) t.stop(); }
}
