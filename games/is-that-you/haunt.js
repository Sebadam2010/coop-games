// Sounds that mean nothing: whispers, scratching, a scream far away. Each PC rolls its own, so often only one of the two hears it.
// Long quiet, then something rare. Never while a clue can be heard or a choice is near. No sound here: sim-haunt.mjs tests it in node.
export const WHISPERS = ['wh_1', 'wh_2', 'wh_3', 'wh_4', 'wh_6', 'wh_7', 'wh_8', 'wh_9', 'wh_10', 'wh_12'];
// where a sound comes from: ear (one side, close), behind, down the corridor, through the wall of the lift, above
const LIFT = { sc_scr1: 'wall', sc_scr2: 'wall', sc_drag: 'far', sc_scream1: 'far', sc_scream2: 'far', sc_groan1: 'above', sc_groan2: 'above', sc_child: 'far', sc_cry: 'far', sc_handle: 'far', sc_above: 'above', sc_walk: 'behind' }, DESK = { sc_handle: 'behind', sc_cry: 'wall', sc_above: 'above', sc_drag: 'wall', sc_child: 'behind', sc_teeth: 'ear', sc_scream1: 'far', sc_scream2: 'far', sc_groan1: 'above', sc_scr1: 'wall' }, MOVE = { sc_breath1: 'ear', sc_groan1: 'above', sc_groan2: 'above', sc_scr2: 'wall', sc_above: 'above', sc_teeth: 'ear' };
export const CLUES = ['say', 'say2', 'run', 'back', 'back2', 'desk', 'reveal', 'hear', 'stuck', 'arrive', 'open', 'gotin', 'inside'];
export class Haunt { constructor(rnd = Math.random) { this.r = rnd; this.bags = {}; this.t = 9 + rnd() * 14; this.since = 9; this.cut = 0; this.next = null; }
  // out of a bag: nothing comes again before everything else had its turn
  draw(k, all) { let b = this.bags[k]; if (!b?.length) { b = this.bags[k] = [...all]; for (let i = b.length; i-- > 1;) { const j = Math.floor(this.r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } if (b.length > 1 && b[b.length - 1] === this.lastOf?.[k]) b.unshift(b.pop()); } const x = b.pop(); (this.lastOf ??= {})[k] = x; return x; }
  clue() { this.since = 0; this.next = null; this.cut = 0; } // something that matters: silence now
  // c: { stop, move (between two floors), lift, d (metres of the nearest one outside, 99: nobody), busy (something is behind somebody, the jammed doors, the passengers), night }
  free(c) { return c.move || c.stop && !c.busy && this.since > 2.5 && (c.d > 14.5 || c.shut); }
  step(dt, c) { this.since += dt; if (!c.stop && !c.move) return null; if (this.next) { this.cut -= dt; if (!this.free(c)) { this.next = null; this.cut = 0; return null; } if (this.cut <= 0) { const n = this.next; this.next = null; return n; } return null; }
    this.t -= dt; if (this.t > 0 || !this.free(c)) return null; this.t = (20 + this.r() * 32) / Math.min(1.35, 1 + .1 * ((c.night || 1) - 1)); const side = this.r() < .5 ? -1 : 1; let n;
    if (this.r() < .46) n = { k: this.draw('w', WHISPERS), from: c.lift && !c.move ? this.draw('wf', ['ear', 'ear', 'far', 'wall']) : this.draw('wd', ['ear', 'behind', 'ear', 'wall']), side }; else { const T = c.move ? MOVE : c.lift ? LIFT : DESK, k = this.draw(c.move ? 'm' : c.lift ? 'l' : 'd', Object.keys(T)); n = { k, from: T[k], side }; }
    if (this.r() < .4 && !c.move) { this.next = n; this.cut = 2.4 + this.r() * 2; return null; } /* first every hum goes silent */ return n; }
  get silent() { return this.cut > 0; } }
export const HOW = { ear: (s) => ({ vol: .5, pan: s * .96, echo: .02 }), behind: (s) => ({ vol: .32, pan: s * .25, echo: .1, wall: .12 }), far: (s) => ({ vol: .75, pan: s * .3, d: 10, echo: .5 }), wall: (s) => ({ vol: .75, pan: s * .75, wall: .35, echo: .1 }), above: (s) => ({ vol: .7, pan: s * .15, wall: .2, echo: .3 }) };
