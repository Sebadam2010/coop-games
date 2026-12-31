// What sounds on one sixteenth. Pure: the game and the node check use the same function.
//   sounds(c) -> [{i: sound, m: midi, v: volume, p: pan, o: seconds off the grid, x: variant}]
import { showSounds, restSounds } from './show.js';
export const SPREAD = [-.5, .5, -.28, .28, -.72, .72, -.4, .4]; // where each layer sits, left to right
const LOOPS = { warm: .5, prep: .42, make: .3, echo: .22, replay: .22, copy: .3, join: .5, jam: .44, end: .42, over: .2 }, QUIET = { make: .35, echo: .35, replay: .35, copy: .45, prep: .8 };
const ROOM = { pan: .8, bucket: 1, bottle: .62, chicken: .72, duck: .66, drop: .95, frog: .95, bug: .72, coin: .62, jump: .66, laser: .62, boom: 1, own0: .8, own1: .8, own2: .8, own3: .8, bell: .6, spring: .8, bird: .62, crab: .85, star: .58, alien: .6 }; // the same loudness is not the same loud
// kit 1: the second half of a song, two of the four things are others
export const thing = (song, l, kit) => kit && song.alt?.[l]?.[0] || song.things[l];
export const note = (song, k, n, v, p, kit = 0) => ({ i: thing(song, n.l, kit), m: kit && song.alt?.[n.l] ? song.alt[n.l][1][k % 8] : song.sets[k % 8][n.l], v: v * ROOM[thing(song, n.l, kit)] * (n.v ?? .9), p, o: (n.o || 0) / 1000, x: n.x ?? (n.s * 7 + n.l * 3 + k) % 4 });
// c: {bar, s, ph, n, jb, layers, fresh: {pat, at} | null, echo: pattern | null, res: '' | got | again | broke, next: phase of the next bar}
export function sounds(song, c) {
  if (c.ph === 'jam') return showSounds(song, c, { note, thing, SPREAD }); if (c.ph === 'end') return restSounds(song, c, { note, SPREAD });
  const { s, ph, layers, res } = c, e = [], stop = ph === 'join' && (s < 4 || res && res !== 'got' && s < 8);
  if (stop) { // the held breath: a roll on beat 1, the answer on beat 2, the same moment in both houses
    if (s < 4) { e.push({ i: 'snare', v: .16 + s * .1, m: 0, p: 0, x: s % 2 }); if (s === 0) e.push({ i: 'kick', v: .8, m: 0, p: 0 }); } else if (s === 4) { e.push({ i: 'kick', v: .7, m: 0, p: 0 }, { i: 'wah', v: .5, m: res === 'broke' ? 53 : 57, p: 0 }); }
  } else {
    if (ph === 'join' && s === 4 && res === 'got') e.push({ i: 'crash', v: .42, m: 0, p: 0 }, { i: 'kick', v: .85, m: 0, p: 0 }, { i: 'brass', v: .34, m: 69, p: -.2 }, { i: 'brass', v: .34, m: 74, p: .2 }, { i: 'brass', v: .26, m: 77, p: 0 });
    e.push(...song.band({ bar: c.bar, s, n: ph === 'over' ? 0 : c.n, jb: ph === 'jam' ? c.jb : -1, quiet: QUIET[ph] ?? 1 }));
    if ((c.next === 'make' && ph === 'prep' || c.next === 'copy') && s % 4 === 0 && s) e.push({ i: 'stick', v: .3 + s * .012, m: 0, p: 0 }); // count in
  }
  const seen = {}; let many = 0; for (let k = layers.length - 1; k >= 0; k--) { const L = layers[k]; if (c.bar === L.at && s < 4 || c.bar < L.at || stop && s > 3) continue; const young = c.bar === L.at; for (const n of L.pat) if (n.s === s && !seen[n.l] && many < 4) { seen[n.l] = 1; many++; e.push(note(song, L.k ?? k, n, young ? .85 : (LOOPS[ph] ?? .4) * (k >= layers.length - 2 ? 1.15 : .95), SPREAD[k], L.kit)); } }
  if (c.echo && (ph === 'echo' || ph === 'replay')) for (const n of c.echo) if (n.s === s) e.push(note(song, c.k ?? layers.length, n, 1, 0, c.kit));
  return e;
}
export const feel = (s, gap, i) => Math.max(.62, Math.min(1.12, .88 + (s % 4 === 0 ? .14 : s % 2 ? -.08 : 0) + (gap > .8 ? .08 : gap < .2 && i % 2 ? -.12 : 0))); // how hard a hit is: beats are strong, fast runs go strong-weak
export const swing = (song, s) => s % 2 ? song.swing : 0; // in sixteenths
export const clip = (x) => { const a = Math.abs(x); return a < .6 ? x : Math.sign(x) * (.6 + .38 * Math.tanh((a - .6) / .38)); };
