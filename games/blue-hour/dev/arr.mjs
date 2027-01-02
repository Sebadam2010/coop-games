// The arrangement: which bars of which take make the duel. [stem, take, take's stem, first bar, bars, at bar, gain, options]
export const BAR = 1.6, LEAD = .5, PH = .046, BARS = 56, ROUNDS = 12; export const first = (r) => 5 + 4 * r;
const CALL = [25, 27, 31, 29, 33, 35, 37, 25, 39, 33, 37, 39], SAX = [['I', 1], ['I', 3], ['I', 9], ['I', 11], ['I', 17], ['I', 21]], DRUM = [['I', 25], ['G', 21], ['I', 27], ['H', 15], ['I', 29], ['I', 31]], BASS = [13, 17, 21, 45, 49, 57]; const A = [];
// intro
A.push(['bass', 'D', 'bass', 5, 4, 1, 1], ['piano', 'D', 'piano', 5, 4, 1, 1.2], ['drums', 'F', 'drums', 1, 4, 1, .8], ['sax', 'H', 'riff', 9, 2, 3, 1]);
let f = 5; const groove = (n, at) => { A.push(['drums', 'F', 'drums', f, n, at, .8]); f += n; if (f > 18) f = 5; };
for (let r = 0; r < ROUNDS; r++) { const b = first(r), k = r >> 1, c = CALL[r]; A.push(['piano', 'D', 'piano', c, 2, b, 1.35, { tail: .25 }], ['bass', 'D', 'bass', c, 2, b, 1]);
  if (r % 2 === 0) { groove(4, b); const [t, s] = SAX[k]; A.push(['sax', t, 'other', s, 2, b + 2, 1, { tail: .22 }], ['piano', 'D', 'piano', [9, 21, 18, 14, 51, 45][k], 2, b + 2, 1], ['bass', t, 'bass', s, 2, b + 2, 1]); }
  else { groove(2, b); const [t, d] = DRUM[k]; A.push(['drums', t, 'drums', d, 2, b + 2, .9, { tail: .3 }], ['bass', 'D', 'bass', BASS[k], 2, b + 2, .85], ['sax', 'H', 'riff', 9 + 2 * (k % 4), 2, b, 1], ['sax', 'H', 'riff', 9 + 2 * ((k + 1) % 4), 2, b + 2, 1]); } }
for (const [s, t] of [['drums', 'drums'], ['bass', 'bass'], ['piano', 'piano'], ['sax', 'other']]) A.push([s, 'D', t, 63, 4, 53, s === 'piano' ? 1.3 : 1, { tail: 1 }]);
export const ARR = A;
