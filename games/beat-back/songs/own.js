// Your own sounds: four noises from two microphones over a plain disco band, D minor. sets: the number of the beat, own.js turns it into a pitch.
import { make } from './make.js';
export default make({
  id: 'own', name: 'Your own', bpm: 104, swing: .06, look: 'own', things: ['own0', 'own1', 'own2', 'own3'],
  sets: Array.from({ length: 8 }, (_, k) => [k, k, k, k]),
  alt: { 1: ['bucket', [50, 45, 48, 43, 50, 45, 53, 48]], 3: ['chicken', [77, 74, 81, 72, 69, 79, 74, 77]] }, // one noise of each brother rests, and the chicken is back
  fin: [38, 62, 69, 74, 77],
  drums: [['kick', '9...8...9...8...', .7], ['hat', '..8...8...8...8.', .26, 0, .25], ['clap', '....8.......8...', .28, 0, -.15], ['hat', '3.3.3.3.3.3.3.33', .16, 5, .3], ['snare', '..............24', .3, 4]],
  chords: { d: [57, 62, 65], b: [58, 62, 65], c: [55, 60, 64], g: [55, 58, 62] }, prog: 'dc', jam: 'dbgc', chordAt: '..x..x....x..x..', chordV: .1,
  bass: { d: { 0: 38, 2: 50, 4: 38, 6: 50, 8: 38, 11: 48, 14: 50 }, c: { 0: 36, 2: 48, 4: 36, 6: 48, 8: 36, 11: 43, 14: 48 }, b: { 0: 34, 2: 46, 4: 34, 6: 46, 8: 34, 11: 41, 14: 46 }, g: { 0: 43, 2: 55, 4: 43, 6: 55, 8: 43, 11: 50, 14: 55 } }, bassV: .42,
  tune: [{ 0: 74, 3: 77, 6: 81, 10: 79, 14: 77 }, { 0: 77, 3: 74, 6: 70, 10: 74 }, { 0: 79, 3: 77, 6: 74, 10: 70, 14: 74 }, { 0: 76, 4: 79, 8: 76, 12: 72 }], tuneV: .2,
});
