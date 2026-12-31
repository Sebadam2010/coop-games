// COPY ME (HORSE): one lands a line of tricks, the other copies it in the same order, two tries, else a letter of S-E-N-D. They take turns. 1 trick in the first round, then 2, then 3.
// The setter runs freely until he presses ENTER; from then on his next tricks are the line. Small things on the way (hurdle, jump up, climb, roll...) count for nobody.
// Each has his own level: what he shows must be at least of that level (ladder.js levelOf), and he gets one more try for every step his brother's level is above his own.
import { SMALL, keyOf, levelOf } from './ladder.js'; export { SMALL, keyOf };
export const WORD = 'SEND', TRIES = 2, MOST = 4;
export const triesOf = (s, who) => Math.min(4, TRIES + Math.max(0, (s.lv?.[1 - who] || 0) - (s.lv?.[who] || 0)));
export const len = (m) => Math.min(3, 1 + (m.turn >> 1));
// m.a counts the attempts: what a runner did before he was put back belongs to the last one and does not count again. m.hush: for so long after a start or a swap ENTER does not begin a line (a second press on the card, or he is not even back at the start).
export const HORSE = {
  id: 'horse', name: 'Copy me', line: 'Land a trick. He must copy it',
  place: () => 'yard', first(s) { s.m.set = s.m.seed % 2; s.m.let = [0, 0]; s.m.turn = 0; s.m.used = []; },
  go(s) { Object.assign(s.m, { st: 'set', rec: 0, line: [], got: 0, tries: triesOf(s, 1 - s.m.set), x: 0, lane: 1, dir: 1, a: (s.m.a || 0) + 1, hush: s.m.turn ? 2.2 : .9 }); },
  step(s, dt) { if (s.m.hush > 0) s.m.hush -= dt; return false; },
  swap(s, out, why) { const m = s.m; m.turn++; m.set = 1 - m.set; this.go(s); m.why = why; out.push({ k: 'turn', why }); },
  act(s, who, a, out) { const m = s.m; if (a !== 'next' || m.st !== 'set' || who !== m.set || m.rec || m.hush > 0) return; m.rec = 1; m.line = []; out.push({ k: 'rec' }); },
  feel(s, who, e, out) {
    const m = s.m; if (e.k === 'back') { if (m.st === 'copy' && who !== m.set) m.got = 0; if (m.st === 'set' && who === m.set) { m.rec = 0; m.line = []; } out.push({ k: 'state' }); return; } if (e.a !== undefined && e.a !== m.a) return; if (m.st === 'set' && who === m.set) {
      if (e.k === 'start' && m.rec && !m.line.length) { m.x = e.x; m.lane = e.lane; m.dir = e.dir; }
      if (!m.rec) return; if (e.k === 'fall') { out.push({ k: 'nolines', who }); return this.swap(s, out, 'fell'); } if (e.k !== 'trick' || SMALL.has(e.id)) return; if (!(e.q > 0)) return; const k = keyOf(e); if (m.line.some((q) => q.k === k)) return;
      m.line.push({ k, id: e.id, name: e.name, tw: e.tw || 0, double: !!e.double, rail: !!e.rail }); out.push({ k: 'lit', who, i: m.line.length - 1 }); const hard = levelOf(m.line.map((q) => q.k)) >= (s.lv?.[who] || 0); if (!hard && m.line.length >= MOST) { m.line = []; m.rec = 0; out.push({ k: 'easy' }); return; } if (hard && m.line.length >= len(m)) { const all = m.line.map((q) => q.k).join(); if (m.used.includes(all)) { m.line = []; m.rec = 0; out.push({ k: 'old' }); return; } m.used.push(all); m.st = 'copy'; m.a++; m.got = 0; m.tries = triesOf(s, 1 - m.set); out.push({ k: 'copy' }); }
    } else if (m.st === 'copy' && who !== m.set) {
      if (e.k === 'fall') return this.miss(s, out); if (e.k !== 'trick' || SMALL.has(e.id)) return; if (keyOf(e) !== m.line[m.got].k || !(e.q > 0)) return this.miss(s, out, e.name); m.got++; out.push({ k: 'lit', who, i: m.got - 1 }); if (m.got >= m.line.length) { out.push({ k: 'copied', who }); this.swap(s, out, 'copied'); }
    }
  },
  miss(s, out, name) { const m = s.m, who = 1 - m.set; m.got = 0; m.a++; if (--m.tries > 0) { out.push({ k: 'again', who, name }); return; } m.let[who]++; out.push({ k: 'letter', who, c: WORD[m.let[who] - 1] }); if (m.let[who] >= WORD.length) { m.st = 'end'; m.by = m.set; const w = (s.rec ??= {}).horse ??= [[0, 0], [0, 0], [0, 0], [0, 0]]; w[s.lv?.[m.by] || 0][m.by]++; out.push({ k: 'done', by: m.by }); } else this.swap(s, out, 'letter'); },
  spawn(s, who) { const m = s.m; if (m.st === 'copy' && who !== m.set) return { x: m.x, lane: m.lane, dir: m.dir }; return { x: 0, lane: who === m.set ? 1 : 2, dir: 1 }; },
};
