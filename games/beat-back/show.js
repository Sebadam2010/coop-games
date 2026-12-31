// THE SHOW: what happens with the eight beats when a song is done. 20 bars with a shape, made of their own beats. Pure: game and node checks use the same functions.
//   0-1 the first beat alone | 2-8 bass, drums and the other beats come in one by one | 9 all | 10-13 a solo of each, and each solo once more | 14-17 the big end, both solos in it | 18 silence, 3 2 1 | 19 the last hit
export const BARS = 20, SOLO = [10, 12], FIN = 14, COUNT = 18, HIT = 19, WIN = .25;
export const firstOf = (G) => G.layers[0]?.by ?? 0;
export function part(j, first) {
  if (j < 2) return { id: 'intro', play: [0], young: 0 };
  if (j < 9) { const n = j; return { id: 'build', play: Array.from({ length: 8 }, (_, i) => i).filter((i) => i < n && i >= n - 5), young: j - 1 }; } // the newest five: each one can be heard
  if (j === 9) return { id: 'full', play: [0, 1, 2, 3, 4, 5, 6, 7], young: -1 };
  if (j < FIN) return { id: j % 2 ? 'again' : 'solo', play: [], young: -1, who: j < 12 ? first : 1 - first, at: j < 12 ? 10 : 12 };
  if (j < COUNT) return { id: 'fin', play: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 2, 4, 6, 1, 3], [0, 1, 2, 3, 4, 5, 6, 7]][j - FIN], young: -1 };
  return { id: j === COUNT ? 'count' : 'hit', play: [], young: -1 };
}
export const kitIn = (j) => j < 5 ? 0 : 1; // the things of the first half stand there while their beats come in
export const energy = (j) => j < 2 ? .15 : j < 10 ? .2 + j * .07 : j < FIN ? .45 : j < COUNT ? 1 : j === COUNT ? .1 : 1;
export const dark = (j) => j < 2 ? .55 : j < 6 ? .45 - (j - 1) * .09 : j >= 10 && j < FIN ? .4 : j === COUNT ? .6 : 0;
// one sixteenth of the show. c: {s, jb, layers, solo: [pattern, pattern], echo, rot, bar}; note, spread, thing come from band.js
export function showSounds(song, c, { note, thing, SPREAD }) {
  const { s, jb: j, layers: L } = c, P = part(j, L[0]?.by ?? 0), e = [], add = (i, v, m = 0, p = 0) => e.push({ i, v, m, p }), solo = P.id === 'solo' || P.id === 'again';
  if (P.id === 'intro') { if (s % 4 === 0) add('stick', s ? .1 : .16); }
  else if (P.id === 'build' || P.id === 'full') { const b = song.band({ bar: c.bar, s, n: Math.min(8, j), jb: -1, quiet: .8 }); e.push(...(j === 2 ? b.filter((x) => x.i === song.bassI || x.i === 'hat') : b)); if (j === 9 && s > 11) add('snare', .16 + (s - 12) * .1); }
  else if (solo) { if (s === 0 || s === 8) add('kick', .6); if (s % 2 === 0) add('hat', s % 4 ? .2 : .13, 0, .25); if (j === 13 && s > 11) add('snare', .16 + (s - 12) * .1); }
  else if (P.id === 'fin') { e.push(...song.band({ bar: c.bar, s, n: 8, jb: j - FIN + (c.rot || 0), quiet: 1 }).filter((x) => x.i !== 'crash')); if (s === 0 && (j === FIN || j === FIN + 2)) add('crash', .3); }
  else if (P.id === 'count') { if (s === 0) { add('kick', .7); add(song.bassI, .5, song.fin[0]); } else if (s % 4 === 0) add('stick', .4 + s * .025); }
  else if (s === 0) { add('kick', .95); add('snare', .4); add('crash', .5); add(song.bassI, .6, song.fin[0]); song.fin.slice(1).forEach((m, i) => add(song.tuneI, .24, m, -.3 + i * .2)); }
  if (P.id === 'fin' && c.solo) c.solo.forEach((pat, w) => { for (const n of pat || []) if (n.s === s) e.push(note(song, 0, n, .62, w ? .5 : -.5, 1)); });
  if (c.echo && solo) for (const n of c.echo) if (n.s === s) e.push(note(song, 0, n, 1, 0, 1));
  const seen = {}; let many = 0; for (const k of [...P.play].sort((a, b) => b - a)) { const y = L[k]; if (!y) continue; for (const n of y.pat) { const t = thing(song, n.l, y.kit); if (n.s !== s || seen[t] || many > 4) continue; seen[t] = 1; many++; e.push(note(song, k, n, k === P.young ? .85 : P.id === 'fin' ? .46 : .4, SPREAD[k], y.kit)); } }
  return e;
}
// after the last hit the song goes on softly, two beats at a time
export function restSounds(song, c, { note, SPREAD }) { const { s, jb: j, layers: L } = c, e = []; if (j < 1 || !L.length) return e; e.push(...song.band({ bar: c.bar, s, n: 1, jb: -1, quiet: .6 }).filter((x) => x.i === song.bassI || x.i === 'hat')); const p = (j >> 1) % Math.ceil(L.length / 2) * 2; for (const k of [p, p + 1]) for (const n of L[k]?.pat || []) if (n.s === s) e.push(note(song, L[k].k ?? k, n, .5, SPREAD[k], L[k].kit)); return e; }
export const tidy = (a, max = 16) => (Array.isArray(a) ? a : []).filter((n) => n && Number.isInteger(n.s) && Number.isInteger(n.l) && n.s >= 0 && n.s < 16 && n.l >= 0 && n.l < 4).slice(0, max).map((n) => ({ s: n.s, l: n.l, o: Math.max(-14, Math.min(14, Math.round(+n.o || 0))), v: Math.max(.5, Math.min(1.15, +n.v || .9)) }));
const jam = (G) => G.segs.find((s) => s.ph === 'jam');
export function setSolo(G, p, { b, pat } = {}) { const s = jam(G); if (!s || G.re) return false; const P = part(b - s.b, firstOf(G)); if (P.id !== 'solo' || P.who !== p) return false; (G.solo ??= [[], []])[p] = tidy(pat); return true; }
export function setLast(G, p) { if (!jam(G) || G.last?.[p]) return false; (G.last ??= [0, 0])[p] = 1; return true; }
// each song has its own speed, a little slower or faster than its style
export const tempo = (sid) => [1, .95, 1.05, .975, 1.03][Math.abs(sid) % 5];
