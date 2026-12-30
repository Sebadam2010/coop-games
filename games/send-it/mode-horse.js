// COPY ME (HORSE): one lands a line of tricks, the other copies it in the same order, two tries, else a letter of S-E-N-D. They take turns. 1 trick in the first round, then 2, then 3.
// The setter runs freely until he presses ENTER; from then on his next tricks are the line. Small things on the way (hurdle, jump up, climb, roll...) count for nobody.
export const WORD = 'SEND', TRIES = 2, SMALL = new Set(['over', 'onto', 'climb', 'cat', 'roll', 'gap', 'wallturn', 'boost', 'pull', 'swing', 'lazy']);
export const keyOf = (e) => e.id + (e.double ? '+2' : '') + (e.tw ? '+t' + e.tw : '');
export const len = (m) => Math.min(3, 1 + (m.turn >> 1));
export const HORSE = {
  id: 'horse', name: 'Copy me', line: 'Land a trick. He must copy it',
  place: () => 'yard', first(s) { s.m.set = s.m.seed % 2; s.m.let = [0, 0]; s.m.turn = 0; s.m.used = []; },
  go(s) { Object.assign(s.m, { st: 'set', rec: 0, line: [], got: 0, tries: TRIES, x: 0, lane: 1, dir: 1 }); },
  swap(s, out, why) { const m = s.m; m.turn++; m.set = 1 - m.set; this.go(s); m.why = why; out.push({ k: 'turn', why }); },
  act(s, who, a, out) { const m = s.m; if (a !== 'next' || m.st !== 'set' || who !== m.set || m.rec) return; m.rec = 1; m.line = []; out.push({ k: 'rec' }); },
  feel(s, who, e, out) {
    const m = s.m; if (e.k === 'back') { if (m.st === 'copy' && who !== m.set) m.got = 0; if (m.st === 'set' && who === m.set) { m.rec = 0; m.line = []; } out.push({ k: 'state' }); return; } if (m.st === 'set' && who === m.set) {
      if (e.k === 'start' && m.rec && !m.line.length) { m.x = e.x; m.lane = e.lane; m.dir = e.dir; }
      if (!m.rec) return; if (e.k === 'fall') { out.push({ k: 'nolines' }); return this.swap(s, out, 'fell'); } if (e.k !== 'trick' || SMALL.has(e.id)) return; if (!(e.q > 0)) return; const k = keyOf(e); if (m.line.some((q) => q.k === k)) return;
      m.line.push({ k, id: e.id, name: e.name, tw: e.tw || 0, double: !!e.double }); out.push({ k: 'lit', who, i: m.line.length - 1 }); if (m.line.length >= len(m)) { const all = m.line.map((q) => q.k).join(); if (m.used.includes(all)) { m.line = []; m.rec = 0; out.push({ k: 'old' }); return; } m.used.push(all); m.st = 'copy'; m.got = 0; m.tries = TRIES; out.push({ k: 'copy' }); }
    } else if (m.st === 'copy' && who !== m.set) {
      if (e.k === 'fall') return this.miss(s, out); if (e.k !== 'trick' || SMALL.has(e.id)) return; if (keyOf(e) !== m.line[m.got].k || !(e.q > 0)) return this.miss(s, out, e.name); m.got++; out.push({ k: 'lit', who, i: m.got - 1 }); if (m.got >= m.line.length) { out.push({ k: 'copied', who }); this.swap(s, out, 'copied'); }
    }
  },
  miss(s, out, name) { const m = s.m, who = 1 - m.set; m.got = 0; if (--m.tries > 0) { out.push({ k: 'again', who, name }); return; } m.let[who]++; out.push({ k: 'letter', who, c: WORD[m.let[who] - 1] }); if (m.let[who] >= WORD.length) { m.st = 'end'; m.by = m.set; out.push({ k: 'done', by: m.by }); } else this.swap(s, out, 'letter'); },
  spawn(s, who) { const m = s.m; if (m.st === 'copy' && who !== m.set) return { x: m.x, lane: m.lane, dir: m.dir }; return { x: 0, lane: who === m.set ? 1 : 2, dir: 1 }; },
};
