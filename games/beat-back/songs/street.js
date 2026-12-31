// One song. Another song = another file with the same fields. Everything is D minor (D F G A C fit over each chord), so any beat fits.
const Dm = [57, 60, 65], G7 = [59, 62, 65], Bb = [58, 62, 65], C = [60, 64, 67];
const BASS = { d: { 0: 38, 3: 38, 6: 41, 10: 43, 14: 36 }, g: { 0: 43, 3: 43, 6: 47, 8: 50, 10: 41, 14: 40 }, b: { 0: 34, 3: 34, 6: 38, 8: 41, 10: 46, 14: 34 }, c: { 0: 36, 3: 36, 6: 40, 8: 43, 10: 48, 14: 36 } };
const TUNE = [{ 0: 74, 3: 74, 6: 77, 10: 74 }, { 0: 76, 3: 76, 6: 79, 10: 76 }, { 0: 77, 3: 76, 6: 74, 10: 69, 12: 72, 14: 74 }, { 0: 74, 6: 69, 8: 72, 10: 74 }];
export default {
  id: 'street', name: 'Street', look: 'street', things: ['pan', 'bucket', 'bottle', 'chicken'], bassI: 'bass', chordI: 'organ', tuneI: 'brass', bpm: 96, swing: .13,
  // how high each thing sounds, per layer: pan, bucket, bottle, chicken. The two tables never sound the same.
  sets: [[74, 50, 81, 77], [69, 45, 84, 74], [77, 48, 86, 81], [72, 43, 79, 72], [81, 50, 88, 69], [67, 45, 81, 79], [74, 48, 91, 74], [79, 43, 86, 77]],
  // from the fifth beat on two things are new: row: [sound, how high in each beat]
  alt: { 0: ['bell', [81, 86, 84, 79, 81, 88, 84, 86]], 2: ['spring', [57, 62, 60, 65, 55, 57, 62, 67]] },
  fin: [38, 62, 69, 74, 77], // the last chord: bass, then the tune's instrument
  bassNotes: [...new Set(Object.values(BASS).flatMap(Object.values))], chordNotes: [...new Set([Dm, G7, Bb, C].flat())], tuneNotes: [...new Set([...TUNE.flatMap(Object.values), 69, 72, 74])],
  // c: {bar, s, n: layers so far, ph, jb: bar of the jam or -1, quiet: 0..1 for the parts that would cover the player}
  band({ bar, s, n, jb, quiet: q }) {
    const e = [], jam = jb >= 0, k = jam ? 'bcdd'[jb % 4] : 'dg'[bar % 2], ch = { d: Dm, g: G7, b: Bb, c: C }[k], add = (i, v, m = 0, p = 0) => e.push({ i, v, m, p });
    if (s === 0 || s === 10 || s === 7 && bar % 2) add('kick', s ? .6 : .78); if (s === 4 || s === 12) add('snare', .5); if (s === 15 && bar % 4 === 3) add('snare', .2);
    if (s % 2 === 0) add('hat', s % 4 ? .27 : .18, 0, .25); else if (n > 4 || jam) add('hat', .1, 0, .25);
    if (n > 0) { const m = BASS[k][s]; if (m) add('bass', .52, m); }
    if ((n > 2 || jam) && s % 4 === 2) ch.forEach((m, i) => add('organ', .105 * q, m, -.3 + i * .12));
    if ((n > 5 || jam) && (s === 4 || s === 12)) add('clap', .24, 0, -.2);
    if (jam) { const m = TUNE[jb % 4][s]; if (m) { add('brass', .24, m, .15); if (jb >= 8) add('brass', .13, m - 12, -.2); } if (s === 0 && jb % 4 === 0) add('crash', .3); }
    else if (n > 6 && bar % 2 === 0 && (s === 11 || s === 14)) add('brass', .13 * q, s === 11 ? 69 : 72, .3);
    return e;
  },
};
