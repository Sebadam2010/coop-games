// A backing band from patterns, so that a new style is one short file.
// drums: [sound, 16 or 32 signs ('.' = nothing, 1..9 = how hard), volume, from how many beats on, pan]
// chords: {letter: [notes]}, bass: {letter: {step: note}}, prog: letters bar by bar, jam: letters bar by bar in the jam, tune: one {step: note} for each jam bar
const uniq = (a) => [...new Set(a.flat())];
export function make({ drums, chords, bass, prog, jam: jprog, tune, bassI = 'bass', bassV = .5, chordI = 'organ', chordV = .1, chordAt = '..x...x...x...x.', arp = 0, tuneI = 'brass', tuneV = .24, sets, ...rest }) {
  return {
    ...rest, sets, bassI, chordI, tuneI, bassNotes: uniq(Object.values(bass).map((b) => Object.values(b))), chordNotes: uniq([Object.values(chords).flat(), arp ? Object.values(chords).flat().map((m) => m + 12) : []]), tuneNotes: uniq(tune.map((t) => Object.values(t))),
    band({ bar, s, n, jb, quiet: q }) {
      const e = [], jam = jb >= 0, k = jam ? jprog[jb % jprog.length] : prog[bar % prog.length], ch = chords[k], add = (i, v, m = 0, p = 0) => e.push({ i, v, m, p });
      for (const [i, pt, v, from = 0, p = 0] of drums) { const c = pt[(bar * 16 + s) % pt.length]; if (c !== '.' && (jam || n >= from)) add(i, v * c / 9, 0, p); }
      if (n > 0 || jam) { const m = bass[k][s]; if (m) add(bassI, bassV, m); }
      if (n > 2 || jam) { if (arp) { if (s % 2 === 0) add(chordI, chordV * q, ch[s / 2 % ch.length] + (s % 8 > 5 ? 12 : 0), s % 4 ? -.3 : .3); } else if (chordAt[s] === 'x') ch.forEach((m, i) => add(chordI, chordV * q, m, -.3 + i * .15)); }
      if (jam) { const m = tune[jb % tune.length][s]; if (m) add(tuneI, tuneV, m, .15); if (s === 0 && jb % 4 === 0) add('crash', .28); }
      return e;
    },
  };
}
