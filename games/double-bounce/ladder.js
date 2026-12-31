// DOUBLE BOUNCE: how hard a trick is, for all modes. Pure. Four levels, and BOSS (5): the last trick of an Insane match only.
// Sorted by measuring (ladder-check.mjs: seconds an average bot needs for one clean landing), not by the points of the sport.
//   Easy ~4 s   Medium 4 to 12   Hard 8 to 25   Insane 20 to 50   boss longer
export const LEVELS = [, { n: 'Easy', c: '#5fd35f', ex: 'bsom' }, { n: 'Medium', c: '#ffd23e', ex: 'bar' }, { n: 'Hard', c: '#ff8a1f', ex: 'db' }, { n: 'Insane', c: '#ff4a5a', ex: 'tb' }];
export const clampL = (l) => Math.max(1, Math.min(4, l | 0 || 2));
// how hard is what somebody just did?  q: quarter somersaults, h: half twists, to: where he landed, shape, back
export function rank(e) {
  const q = Math.abs(e.quarters), h = Math.abs(e.halves), to = e.to, pk = e.shape === 'pike', st = e.shape === 'straight';
  if (q >= 11) return q === 12 && !h && !pk && !st ? 4 : 5; if (q === 9) return h ? 5 : 4; if (q === 8) return h >= 4 || pk && e.back ? 5 : h === 2 && e.back ? 5 : h || pk || st ? 4 : 3;
  if (q === 7) return h || e.back ? 4 : 3; if (q === 5 || q === 6) return h ? 3 : 2; if (q === 4) return h >= 4 ? 5 : h === 3 ? 4 : h === 2 ? 3 : h === 1 || to !== 'feet' ? (h && to !== 'feet' ? 3 : 2) : pk || st ? 3 : 1;
  if (q === 3) return h ? 3 : 2; if (q >= 1) return h >= 2 ? 3 : h ? 2 : 1; return h >= 4 ? 3 : h === 3 || h === 2 && to === 'seat' ? 2 : 1;
}

// what he must do: q quarter somersaults, h half twists, to where he lands, back: which way, shape: only where it is the whole trick.
// keys: B / F stand for the arrow of a back / front turn. m: for the pilot
const drop = (dir, tws) => ({ dir, som: 0, drop: .14, tws, fly: tws ? 1 : .95 }), S = (dir, som, shape, fly, o) => ({ dir, som, shape, fly, ...o });
const LB = 'On the bed: [B]. In the air: ', LF = 'On the bed: [F]. In the air: ', HI = 'Jump very high first. ';
export const T = {
  tuck: { l: 1, n: 'Tuck jump', q: 0, h: 0, to: 'feet', shape: 'tuck', keys: 'In the air: [S]', hint: 'Hold S in the air. Let go to land.', m: { som: 0, shape: 'tuck', fly: .8 } },
  pike: { l: 1, n: 'Pike jump', q: 0, h: 0, to: 'feet', shape: 'pike', keys: 'In the air: [D]', hint: 'Hold D in the air. Let go to land.', m: { som: 0, shape: 'pike', fly: .9 } },
  half: { l: 1, n: 'Half twist jump', q: 0, h: 1, to: 'feet', keys: 'In the air: [↑]', hint: 'Tap UP once in the air.', m: { som: 0, tw: [1, 0], fly: .8 } },
  seat: { l: 1, n: 'Seat drop', q: 0, h: 0, to: 'seat', keys: 'In the air: hold [D]', hint: 'Hold D until you sit.', m: { som: 0, seat: true, fly: .7 } },
  full: { l: 1, n: 'Full twist jump', q: 0, h: 2, to: 'feet', keys: 'In the air: [↑][↑]', hint: 'Tap UP twice, early in the air.', m: { som: 0, tw: [2, 0], fly: 1 } },
  hseat: { l: 1, n: 'Half twist to seat', q: 0, h: 1, to: 'seat', keys: 'In the air: [↑], hold [D]', hint: 'Tap UP once. Hold D until you sit.', m: { som: 0, seat: true, tw: [1, 0], fly: .8 } },
  back: { l: 1, n: 'Back drop', q: 1, h: 0, to: 'back', keys: 'On the bed: tap [B]. Then [F key]', hint: 'Only a short tap. Then hold F.', m: drop(-1) },
  front: { l: 1, n: 'Front drop', q: 1, h: 0, to: 'front', keys: 'On the bed: tap [F]. Then [F key]', hint: 'Only a short tap. Then hold F.', m: drop(1) },
  bsom: { l: 1, n: 'Back somersault', q: 4, h: 0, to: 'feet', back: true, any: 1, keys: LB + '[S]', hint: 'Jump high first. Let S go to land.', m: S(-1, 1, 'tuck', 1) },
  fsom: { l: 1, n: 'Front somersault', q: 4, h: 0, to: 'feet', back: false, any: 1, keys: LF + '[S]', hint: 'Jump high first. Let S go to land.', m: S(1, 1, 'tuck', 1) },

  h3: { l: 2, n: '1½ twist jump', q: 0, h: 3, to: 'feet', keys: 'In the air: [↑][↑][↑]', hint: 'Tap UP three times, early in the air.', m: { som: 0, tw: [3, 0], fly: 1.1 } },
  fseat: { l: 2, n: 'Full twist to seat', q: 0, h: 2, to: 'seat', keys: 'In the air: [↑][↑], hold [D]', hint: 'Tap UP twice, early. Hold D.', m: { som: 0, seat: true, tw: [2, 0], fly: 1 } },
  hback: { l: 2, n: 'Back drop with half twist', q: 1, h: 1, to: 'back', keys: 'On the bed: tap [F]. In the air: [↑]', hint: 'Fall forward, tap UP, land on your back.', m: drop(1, 1) },
  hfront: { l: 2, n: 'Front drop with half twist', q: 1, h: 1, to: 'front', keys: 'On the bed: tap [B]. In the air: [↑]', hint: 'Fall back, tap UP, land on your front.', m: drop(-1, 1) },
  crash: { l: 2, n: 'Crash dive', q: 3, h: 0, to: 'back', back: false, keys: LF + '[S]', hint: 'Let S go early. Land on your back.', m: S(1, .75, 'tuck', 1) },
  lazy: { l: 2, n: 'Lazy back', q: 3, h: 0, to: 'front', back: true, keys: LB + '[S]', hint: 'Let S go early. Land on your front.', m: S(-1, .75, 'tuck', 1) },
  bseat: { l: 2, n: 'Back somersault to seat', q: 4, h: 0, to: 'seat', back: true, keys: LB + 'hold [D]', hint: 'Hold D until you sit.', m: S(-1, .88, 'pike', 1.08, { open: 1 }) },
  bar: { l: 2, n: 'Barani', q: 4, h: 1, to: 'feet', back: false, keys: LF + '[S], tap [↑]', hint: 'Front somersault. Tap UP once on the way.', m: S(1, 1, 'tuck', 1.05, { tw: [1, .3] }) },
  bhalf: { l: 2, n: 'Back half', q: 4, h: 1, to: 'feet', back: true, keys: LB + '[S], tap [↑]', hint: 'Back somersault. Tap UP once on the way.', m: S(-1, 1, 'tuck', 1.05, { tw: [1, .3] }) },
  b5: { l: 2, n: '1¼ back somersault to back', q: 5, h: 0, to: 'back', back: true, keys: LB + '[S]', hint: 'Hold S a bit longer. Land on your back.', m: S(-1, 1.25, 'tuck', 1.2) },
  f5: { l: 2, n: '1¼ front somersault to front', q: 5, h: 0, to: 'front', back: false, keys: LF + '[S]', hint: 'Hold S a bit longer. Land on your front.', m: S(1, 1.25, 'tuck', 1.2) },

  fullback: { l: 3, n: 'Back drop with full twist', q: 1, h: 2, to: 'back', keys: 'On the bed: tap [B]. In the air: [↑][↑]', hint: 'Fall back, tap UP twice at once.', m: drop(-1, 2) },
  fullfront: { l: 3, n: 'Front drop with full twist', q: 1, h: 2, to: 'front', keys: 'On the bed: tap [F]. In the air: [↑][↑]', hint: 'Fall forward, tap UP twice at once.', m: drop(1, 2) },
  crashh: { l: 3, n: 'Crash dive with half twist', q: 3, h: 1, to: 'front', back: false, keys: LF + '[S], tap [↑]', hint: 'Tap UP early. Land on your front.', m: S(1, .75, 'tuck', 1.1, { tw: [1, .2] }) },
  lazyh: { l: 3, n: 'Lazy back with half twist', q: 3, h: 1, to: 'back', back: true, keys: LB + '[S], tap [↑]', hint: 'Tap UP early. Land on your back.', m: S(-1, .75, 'tuck', 1.1, { tw: [1, .2] }) },
  bpike: { l: 3, n: 'Back somersault, piked', q: 4, h: 0, to: 'feet', back: true, shape: 'pike', keys: LB + '[D]', hint: 'Hold D, not S. Straight legs.', m: S(-1, 1, 'pike', 1.15) },
  bfull: { l: 3, n: 'Back full', q: 4, h: 2, to: 'feet', back: true, keys: LB + '[↑][↑]', hint: HI + 'Tap UP twice at once.', m: S(-1, 1, 'straight', 1.5, { tw: [2, .1] }) },
  ffull: { l: 3, n: 'Full front', q: 4, h: 2, to: 'feet', back: false, keys: LF + '[↑][↑]', hint: HI + 'Tap UP twice at once.', m: S(1, 1, 'straight', 1.55, { tw: [2, .12], more: 1.07 }) },
  f7: { l: 3, n: '1¾ front somersault to back', q: 7, h: 0, to: 'back', back: false, keys: LF + 'long [S]', hint: HI + 'Nearly a double. Land on your back.', m: S(1, 1.75, 'tuck', 1.45) },
  db: { l: 3, n: 'Double back', q: 8, h: 0, to: 'feet', back: true, any: 1, keys: LB + 'long [S]', hint: HI + 'Hold S for two turns.', m: S(-1, 2, 'tuck', 1.45) },
  df: { l: 3, n: 'Double front', q: 8, h: 0, to: 'feet', back: false, any: 1, keys: LF + 'long [S]', hint: HI + 'Hold S for two turns.', m: S(1, 2, 'tuck', 1.5) },

  b3: { l: 4, n: 'Back 1½ twist', q: 4, h: 3, to: 'feet', back: true, keys: LB + '[↑][↑][↑]', hint: HI + 'Tap UP three times at once.', m: S(-1, 1, 'straight', 1.6, { tw: [3, .08] }) },
  rudy: { l: 4, n: 'Rudy', q: 4, h: 3, to: 'feet', back: false, keys: LF + '[↑][↑][↑]', hint: HI + 'Tap UP three times at once.', m: S(1, 1, 'straight', 1.6, { tw: [3, .14], more: 1.09 }) },
  b7: { l: 4, n: '1¾ back somersault to front', q: 7, h: 0, to: 'front', back: true, keys: LB + 'long [S]', hint: HI + 'Nearly a double. Land on your front.', m: S(-1, 1.75, 'tuck', 1.45) },
  f9: { l: 4, n: '2¼ front somersault to front', q: 9, h: 0, to: 'front', back: false, keys: LF + 'long [S]', hint: HI + 'Two turns and a bit. Land on your front.', m: S(1, 2.25, 'tuck', 1.65) },
  b9: { l: 4, n: '2¼ back somersault to back', q: 9, h: 0, to: 'back', back: true, keys: LB + 'long [S]', hint: HI + 'Two turns and a bit. Land on your back.', m: S(-1, 2.25, 'tuck', 1.65) },
  hout: { l: 4, n: 'Double front with half twist', q: 8, h: 1, to: 'feet', back: false, keys: LF + 'long [S], tap [↑]', hint: HI + 'Tap UP once in the second turn.', m: S(1, 2, 'tuck', 1.6, { tw: [1, 1.05] }) },
  bhout: { l: 4, n: 'Double back with half twist', q: 8, h: 1, to: 'feet', back: true, keys: LB + 'long [S], tap [↑]', hint: HI + 'Tap UP once in the second turn.', m: S(-1, 2, 'tuck', 1.6, { tw: [1, 1.05] }) },
  tb: { l: 4, n: 'Triple back', q: 12, h: 0, to: 'feet', back: true, keys: LB + 'very long [S]', hint: 'Jump as high as you can. Three turns!', m: S(-1, 3, 'tuck', 1.85) },
  tf: { l: 4, n: 'Triple front', q: 12, h: 0, to: 'feet', back: false, keys: LF + 'very long [S]', hint: 'Jump as high as you can. Three turns!', m: S(1, 3, 'tuck', 1.92) },

  fout: { l: 5, n: 'Double back with full twist', q: 8, h: 2, to: 'feet', back: true, keys: LB + 'long [S], [↑][↑]', hint: HI + 'Tap UP twice in the second turn.', m: S(-1, 2, 'tuck', 1.75, { tw: [2, .95], more: 1.25 }) },
  dfull: { l: 5, n: 'Double full', q: 4, h: 4, to: 'feet', back: true, keys: LB + '4 x [↑]', hint: HI + 'Tap UP four times at once.', m: S(-1, 1, 'straight', 1.68, { tw: [4, .06] }) },
  f11: { l: 5, n: '2¾ front somersault to back', q: 11, h: 0, to: 'back', back: false, keys: LF + 'very long [S]', hint: 'Nearly a triple. Land on your back.', m: S(1, 2.75, 'tuck', 1.85) },
};
export const EXTRA = Object.fromEntries(Object.entries(T).map(([k, x]) => ['rc ' + k, x.m]));
export const same = (t, e) => Math.abs(e.quarters) === t.q && Math.abs(e.halves) === t.h && e.to === t.to && (t.back === undefined || !!e.back === t.back) && (!t.shape || e.shape === t.shape);
export const ofLevel = (l) => Object.keys(T).filter((k) => T[k].l === l);
const DEF = { tour: 1, copy: 1, add: 1, day: 1, launchpad: 1, ride: 1 };       // as the game was before there were levels
// each brother's own level (races) or one for both
export const get = (s, mode, who = 0) => { const x = s.lv?.[mode]; return x === undefined ? DEF[mode] || 2 : clampL(Array.isArray(x) ? x[who] : x); };
export const OWN = ['race', 'greedy'];
export function set(s, mode, who, l) { s.lv ??= {}; if (OWN.includes(mode)) { const x = Array.isArray(s.lv[mode]) ? s.lv[mode] : [2, 2]; x[who] = clampL(l); s.lv[mode] = x; } else s.lv[mode] = clampL(l); }
// which mode's level is it now? '' where there is none: show-off, free jumping, the lesson
export const modeOf = (s) => ({ greedy: 'greedy', ride: 'ride', launchpad: 'launchpad', race: 'race', bid: 'bid', blitz: 'blitz', copy: 'copy', copyend: 'copy', menu: 'tour', intro: 'tour', play: 'tour', done: 'tour', more: { add: 'add', day: 'day', rules: 'copy' }[s.more?.g?.kind] }[s.ph] || '');

// ------------------------------------------------------------ for the pilot (bots, "show me")
// what the pilot does not know: twists in a drop, piking down to the seat, shorter leaning from higher jumps (as in mode-blitz.js)
export function extra(p, f, u) { const m = p.move || p.fly; if (!m) return; if (m.drop && f.phase === 'bed' && p.stage === 'load') u.lean = p.bed < m.drop * Math.min(1, .95 / f.next) ** 1.6 + p.eT ? m.dir : 0; if (p.go && f.phase === 'air') { if (m.tws && !p.tapped && p.air > .06 + p.eTw) { u.twist += m.tws; p.tapped = true; } if (m.open && p.opened) { u.pike = true; u.straight = false; } } }
// he may land the other way round while he climbs: the way to turn is chosen anew until he goes
export const turnTo = (p, m, f) => { if (m?.dir && p.move && p.stage === 'climb') p.move.dir = f.face < 0 ? -m.dir : m.dir; };
// one step of a pilot with a trick from here ('rc ...'), after its own step
export function help(p, f, u) { const m = p.move || p.fly, x = EXTRA[m?.name]; if (!x) return; turnTo(p, x, f); extra(p, f, u); }
// what bots show when any trick of a level will do, and how they copy one
export const SHOW = [, [], ['bar', 'bhalf', 'crash', 'bseat', 'lazy', 'h3'], ['db', 'bfull', 'df', 'bpike', 'f7', 'ffull'], ['tb', 'hout', 'b9', 'f9', 'bhout', 'rudy']].map((l) => l.map((k) => 'rc ' + k));
export const moveOf = (e) => { const k = Object.keys(T).find((n) => T[n].l > 1 && same(T[n], e)); return k ? 'rc ' + k : ''; };
