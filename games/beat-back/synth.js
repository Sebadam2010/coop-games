// Every sound of the game, computed in code. render(name, midi, variant, sampleRate) -> Float32Array (mono). No DOM: node can measure it.
const hz = (m) => 440 * 2 ** ((m - 69) / 12), TAU = Math.PI * 2;
const rnd = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2147483648 - 1; };
const lp = (f, sr) => { let y = 0; const a = 1 - Math.exp(-TAU * f / sr); return (x) => (y += a * (x - y)); }, hp = (f, sr) => { const l = lp(f, sr); return (x) => x - l(x); };
// partials: [ratio, level, seconds until quiet]; each a decaying sine
function modes(o, sr, f, P, amp = 1) { for (const [k, a, d] of P) { const w = TAU * f * k / sr; if (f * k > sr * .42) continue; const c = 2 * Math.cos(w), dec = Math.exp(-4.6 / (d * sr)); let y1 = -Math.sin(w), y2 = -Math.sin(2 * w), e = amp * a; for (let i = 0; i < o.length; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; o[i] += y * e; e *= dec; } } }
function noise(o, sr, r, level, dec, f0, f1, at = 0) { const h = hp(f0, sr), l = lp(f1, sr), l2 = lp(f1, sr), d = Math.exp(-4.6 / (dec * sr)); let e = level; for (let i = Math.round(at * sr); i < o.length; i++) { o[i] += l2(l(h(r()))) * e; e *= d; } }
const jit = (r, a) => 1 + r() * a;
const S = {
  // a frying pan hit with a spoon: a clear note with a clang on top
  pan: [.5, (o, sr, f, r, v) => { const b = [1, .8, 1.25, 1.1][v]; modes(o, sr, f, [[1, 1, .42], [2.003, .55 * jit(r, .3) * b, .3], [3.01, .42 * jit(r, .3) * b, .2], [4.2, .3 * jit(r, .4) * b, .13], [5.43, .24 * jit(r, .4) * b, .09], [6.79, .16 * b, .06], [9.2, .1 * b, .04]]); noise(o, sr, r, .5 * b, .014, 2500, 9000); }],
  // an upturned bucket: a round tom with a plastic slap
  bucket: [.42, (o, sr, f, r, v) => { let ph = 0; const b = [1, .85, 1.2, 1.05][v]; for (let i = 0; i < o.length; i++) { const t = i / sr; ph += TAU * f * (1 + .55 * Math.exp(-t * 60)) / sr; o[i] += Math.sin(ph) * Math.exp(-t * 11) + .28 * b * Math.sin(ph * 2) * Math.exp(-t * 20); } modes(o, sr, f, [[2.95, .2 * b, .1], [4.6, .13 * jit(r, .4), .07]]); noise(o, sr, r, 1.1 * b, .03, 500, 3200); }],
  // a glass bottle: short, high, sparkling
  bottle: [.6, (o, sr, f, r, v) => { const b = [1, .75, 1.2, 1.05][v]; modes(o, sr, f, [[1, 1, .5], [1.004, .3, .4], [2.32 * jit(r, .004), .5 * b, .22], [3.98, .28 * b * jit(r, .3), .14], [5.6, .14 * b, .08]]); noise(o, sr, r, .35 * b, .007, 4000, 12000); }],
  // a rubber chicken: a squeeze up to the note, a throat, a sad end
  chicken: [.3, (o, sr, f, r, v) => { const D = [.23, .19, .27, .21][v], up = [.7, .78, .62, .74][v], rasp = [62, 78, 55, 70][v], F = [[1150, 260, 1], [2700, 420, .7], [4300, 700, .3]].map(([a, w, g]) => [a * jit(r, .06), w, g]), H = Math.min(20, Math.floor(9000 / f)), hh = hp(1800, sr); const A = []; for (let h = 1; h <= H; h++) { const x = h * f; A.push((.16 / h + F.reduce((q, [c, w, g]) => q + g / (1 + ((x - c) / w) ** 2), 0)) * (h % 2 ? 1 : .8)); }
    let ph = 0; for (let i = 0; i < D * sr && i < o.length; i++) { const t = i / sr, u = t / D, c = t < .03 ? up + (1.03 - up) * Math.sin(t / .03 * 1.57) : u < .72 ? 1.03 - .03 * Math.min(1, (t - .03) / .03) : 1 - .3 * ((u - .72) / .28) ** 1.5; ph += TAU * f * c * (1 + .008 * Math.sin(TAU * 27 * t)) / sr; let y = 0; for (let h = 1; h <= H; h++) y += A[h - 1] * Math.sin(ph * h); const env = Math.min(1, t / .004) * (u < .72 ? 1 : 1 - (u - .72) / .28) * (1 - .22 * (1 + Math.sin(TAU * rasp * t)) * (.4 + u * .6)); o[i] += (y + .5 * hh(r())) * env; } }],
  kick: [.32, (o, sr, f, r) => { let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / sr; ph += TAU * (49 + 95 * Math.exp(-t * 38)) / sr; o[i] += Math.sin(ph) * Math.exp(-t * 11); } noise(o, sr, r, .5, .008, 800, 5000); }],
  snare: [.24, (o, sr, f, r) => { modes(o, sr, 188, [[1, .5, .1], [1.76, .3, .07]]); noise(o, sr, r, 1, .17, 1200, 7500); }],
  hat: [.07, (o, sr, f, r) => noise(o, sr, r, 1, .045, 7000, 15000)],
  clap: [.24, (o, sr, f, r) => { for (const t of [0, .011, .022]) noise(o, sr, r, .7, .012, 900, 5000, t); noise(o, sr, r, .8, .15, 900, 4500, .03); }],
  crash: [1.6, (o, sr, f, r) => { noise(o, sr, r, 1, 1.3, 4500, 13000); modes(o, sr, 412, [[1, .05, .8], [1.47, .06, .9], [2.09, .05, .7], [3.33, .05, .6]]); }],
  stick: [.08, (o, sr, f, r) => { modes(o, sr, 1760, [[1, 1, .05], [1.52, .5, .03]]); noise(o, sr, r, .4, .006, 2000, 9000); }],
  bass: [.42, (o, sr, f) => { const P = []; for (let h = 1; h < 9; h++) P.push([h, 1 / h ** 1.15, .5 / (1 + h * .55)]); modes(o, sr, f, P); }],
  organ: [.2, (o, sr, f) => { modes(o, sr, f, [[1, 1, .5], [2, .5, .4], [3, .3, .25], [4, .18, .18], [6, .08, .1]]); for (let i = 0; i < o.length; i++) o[i] *= i / sr < .11 ? 1 : Math.exp(-(i / sr - .11) * 60); }],
  brass: [.42, (o, sr, f) => { const H = Math.min(12, Math.floor(8000 / f)); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / sr, br = 2.2 + 5 * Math.min(1, t / .035) * Math.exp(-t * 5), env = Math.min(1, t / .014) * Math.exp(-t * 4.5); ph += TAU * f * (1 - .03 * Math.exp(-t * 45) + .004 * Math.sin(TAU * 5.5 * t)) / sr; let y = 0; for (let h = 1; h <= H; h++) y += Math.sin(ph * h) / h * Math.min(1, Math.exp(-(h - br) / 2.2)); o[i] += y * env; } }],
  wah: [.75, (o, sr, f) => { let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / sr, g = t < .3 ? 1 - .02 * t : .94 * (1 - .32 * ((t - .3) / .45) ** 1.3), m = .5 + .5 * Math.cos(TAU * (t < .3 ? t / .3 : (t - .3) / .45)), br = 2 + 5 * (1 - m); ph += TAU * f * g * (1 + .01 * Math.sin(TAU * 6 * t)) / sr; let y = 0; for (let h = 1; h < 14; h++) y += Math.sin(ph * h) / h * Math.min(1, Math.exp(-(h - br) / 2)); o[i] += y * Math.min(1, t / .02) * Math.min(1, (.75 - t) / .1); } }],
};
// One loudness for all: the loudest 50 ms of every sound lands on the same level, so the volumes in the songs mean what they say.
const LV = .22;
export const VARS = { pan: 4, bucket: 4, bottle: 4, chicken: 4, hat: 3, snare: 2 };
export function render(name, m = 0, v = 0, sr = 48000) {
  const [d, f] = S[name], o = new Float32Array(Math.round(d * sr)); f(o, sr, hz(m || 69), rnd(name.length * 977 + m * 31 + v * 7 + 5), v); const W = Math.round(sr * .05); let best = 0, e = 0, pk = 0;
  for (let i = 0; i < o.length; i++) { e += o[i] * o[i]; if (i >= W) e -= o[i - W] ** 2; best = Math.max(best, e); pk = Math.max(pk, Math.abs(o[i])); } const g = Math.min(LV / Math.sqrt(best / W + 1e-12), .95 / pk), n = Math.min(o.length, Math.round(sr * .012)); for (let i = 0; i < o.length; i++) o[i] *= g; for (let i = 0; i < n; i++) o[o.length - 1 - i] *= i / n; return o;
}
