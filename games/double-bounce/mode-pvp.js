// DOUBLE BOUNCE: PvP mode pack — KING OF THE SKY ('king') and TARGET BLITZ ('blitz').
// Pure: no DOM, no three.js; runs in node and in the page. Plug-in as PLAN.md "Modes as plug-ins" says.
//
// KING OF THE SKY  One shared trampoline. A Golden Crown hovers in the air. Bounce higher or steal your brother's
//   bounce to snatch the Crown! Hold it to fill your King Meter (faster above the Throne Line) and land clean tricks
//   while wearing it for big point bursts. Fall or get your bounce robbed and the Crown pops loose! First to 30 wins.
// TARGET BLITZ     Two trampolines, 60-second arcade showdown (or first to 150). Race head-to-head to fly through
//   Sky Rings and land live Trick Bounties first! Claiming back-to-back targets builds a x2/x3 Heat Streak and sends
//   a Shockwave at your brother.
//
// Events to host ('ev'): pvpgrab { h, air }, pvpsteal { q }, pvph { h }, pvpring { id }
// Out events: pvpmode pvpok go pvpgrab pvpdrop pvptrick pvpring pvpbounty pvpstyle pvpbreak pvpend
// Buttons: { a: 'king' | 'blitz' }, { a: 'ready' }, { a: 'pvpagain' }, { a: 'menu' }
import { doubleBounce } from './physics.js';

export const id = 'pvp';
export const KINDS = {
  king: { name: 'King of the Sky', line: 'Grab the crown. Steal his bounce. First to 30.', side: 'against' },
  blitz: { name: 'Target Blitz', line: 'Race for sky rings & trick bounties. 60s duel.', side: 'against' },
};
export const on = (s) => !!s && s.ph === 'pvp' && !!s.pvp;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const G = 9.81;
export const hash = (a, b = 0) => {
  let t = (a * 7919 + b * 104729 + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ t >>> 15, 1 | t);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

export const KING = { goal: 30, throne: 1.15, crownBase: 1.9, crownAmp: .42, rateLow: 1.4, rateHigh: 2.6, grace: .9, stealDrop: .34, spot: .72, stay: .65 };
export const BLITZ = { time: 60, goal: 150, ringPts: 15, stay: .55 };

// Trick bounties for Target Blitz
export const BOUNTIES = [
  { id: 'tuck', name: 'Tuck jump', pts: 15, keys: 'Hold S in the air', move: 'Tuck jump', q: 0, h: 0, shape: 'tuck', to: 'feet' },
  { id: 'half', name: 'Half twist', pts: 15, keys: 'Tap UP once', move: 'Half twist jump', q: 0, h: 1, to: 'feet' },
  { id: 'pike', name: 'Pike jump', pts: 15, keys: 'Hold D in the air', move: 'Pike jump', q: 0, h: 0, shape: 'pike', to: 'feet' },
  { id: 'seat', name: 'Seat drop', pts: 20, keys: 'Hold D all the way down', move: 'Seat drop', q: 0, h: 0, to: 'seat' },
  { id: 'full', name: 'Full twist', pts: 20, keys: 'Tap UP twice', move: 'Full twist jump', q: 0, h: 2, to: 'feet' },
  { id: 'back', name: 'Back somersault', pts: 25, keys: 'LEFT on bed, then S', move: 'Back somersault (tuck)', q: 4, h: 0, back: true, to: 'feet' },
  { id: 'front', name: 'Front somersault', pts: 25, keys: 'RIGHT on bed, then S', move: 'Front somersault (tuck)', q: 4, h: 0, back: false, to: 'feet' },
  { id: 'bpike', name: 'Back in pike', pts: 30, keys: 'LEFT on bed, then D', move: 'Back somersault (pike)', q: 4, h: 0, back: true, shape: 'pike', to: 'feet' },
  { id: 'barani', name: 'Barani', pts: 35, keys: 'RIGHT, F, then UP once', move: 'Barani (straight)', q: 4, h: 1, back: false, to: 'feet' },
  { id: 'multi', name: 'Double somersault', pts: 45, keys: 'High jump, LEFT, S x2', move: 'Double back (tuck)', qmin: 8, to: 'feet' },
];

export function matchesBounty(t, b) {
  if (!t || !b || !t.real || t.fell || t.failed || t.up || t.stumble) return false;
  if (b.qmin) return Math.abs(t.quarters) >= b.qmin && t.to === 'feet';
  if (Math.abs(t.quarters) !== b.q) return false;
  if (b.h !== undefined && Math.abs(t.halves) !== b.h) return false;
  if (b.shape && t.shape !== b.shape) return false;
  if (b.back !== undefined && t.back !== b.back) return false;
  return t.to === (b.to || 'feet') && t.from === 'feet';
}

export const crownHeight = (v, t) => clamp(KING.crownBase + Math.sin(t * 1.35 + (v?.seed || 0) * .01) * KING.crownAmp, 1.35, 2.65);

function pickRing(v) {
  const n = (v.ring?.id || 0) + 1;
  const heights = [1.4, 1.8, 2.2, 2.6, 3.0, 2.0, 2.4, 2.8, 3.3];
  const prev = v.ring?.h || 0;
  let h = heights[Math.floor(hash(v.seed, 100 + n * 7) * heights.length)];
  if (Math.abs(h - prev) < .35) h = heights[(heights.indexOf(h) + 3) % heights.length];
  return { id: n, h, pts: BLITZ.ringPts };
}

function pickBounty(v) {
  const n = (v.bounty?.id || 0) + 1;
  // Early bounties favor accessible tricks; later ones open up the full pool
  const cap = n <= 2 ? 6 : n <= 4 ? 8 : BOUNTIES.length;
  let idx = Math.floor(hash(v.seed, 400 + n * 13) * cap);
  if (v.bounty && BOUNTIES[idx].id === v.bounty.want) idx = (idx + 1) % cap;
  const b = BOUNTIES[idx];
  return { id: n, want: b.id, name: b.name, pts: b.pts, keys: b.keys, idx };
}

export const multOf = (streak) => (streak >= 4 ? 3 : streak >= 2 ? 2 : 1);

// ------------------------------------------------------------ the host: start, buttons, clock
const to = (v, step) => { v.step = step; v.pt = 0; v.ok = [0, 0]; };

export function start(s, kind, out, again) {
  const was = on(s) && s.pvp.kind;
  if (was !== kind) s.sid++;
  s.pvpw ??= { king: [0, 0], blitz: [0, 0] };
  const seed = Math.floor(Math.random() * 1e6);
  const v = {
    kind, step: 'intro', t: 0, pt: 0, ok: [0, 0], sc: [0, 0], won: -1, seed, pend: [null, null],
    // king fields
    holder: -1, grace: 0, crownH: KING.crownBase, airH: [0, 0], steals: [0, 0], ktricks: [0, 0],
    // blitz fields
    left: BLITZ.time, ot: false, streak: [0, 0], bestStreak: [0, 0], rings: [0, 0], bounties: [0, 0],
    ring: null, bounty: null,
  };
  if (kind === 'blitz') {
    v.ring = pickRing(v);
    v.bounty = pickBounty(v);
  }
  s.pvp = v; s.ph = 'pvp'; s.pt = 0; s.cc = null; s.run = null; s.res = null;
  out.push(['pvpmode', { kind }]);
  if (again) begin(s, out);
}

function begin(s, out) {
  const v = s.pvp;
  to(v, 'play');
  v.t = -.5;
  v.sc = [0, 0];
  v.pend = [null, null];
  if (v.kind === 'king') {
    v.holder = -1; v.grace = 0; v.crownH = KING.crownBase; v.airH = [0, 0]; v.steals = [0, 0]; v.ktricks = [0, 0];
  } else {
    v.left = BLITZ.time; v.ot = false; v.streak = [0, 0]; v.bestStreak = [0, 0]; v.rings = [0, 0]; v.bounties = [0, 0];
    v.ring = pickRing(v); v.bounty = pickBounty(v);
  }
  out.push(['go', { from: 0 }]);
}

export function stage(s) {
  const v = s.pvp, king = v.kind === 'king';
  return {
    id: s.sid,
    place: king ? 3 : 4, // Pier for King of the Sky, Stadium for Target Blitz
    g: G,
    beds: king ? [0] : [-2.8, 2.8],
    fly: -1,
    kind: 'pvp',
    nudge: 0,
    high: null,
    bell: false,
    pi: 0,
    pk: 0,
    pvp: { kind: v.kind, live: v.step === 'play', holder: v.holder, crownH: v.crownH, grace: v.grace, ring: v.ring, bounty: v.bounty },
  };
}

export function act(s, who, a, out) {
  const k = a.a, v = s.pvp;
  if (KINDS[k] && (s.ph === 'menu' || on(s) && v.step === 'end')) { start(s, k, out); return true; }
  if (!on(s)) return false;
  if (k === 'menu') { s.sid++; s.pvp = null; s.ph = 'pvpoff'; return false; }
  if (k === 'pvpagain' && v.step === 'end' && v.pt > .5 || k === 'ready' && v.step === 'intro') {
    v.ok[who] = v.ok[who] ? 0 : 1;
    out.push(['pvpok', { who, on: v.ok[who] }]);
    if (v.ok[0] && v.ok[1]) {
      if (v.step === 'intro') begin(s, out);
      else start(s, v.kind, out, true);
    }
  }
  return true;
}

export function key(s, me, code) {
  if (!on(s) || code !== 'Enter') return null;
  const st = s.pvp.step;
  return st === 'intro' ? { a: 'ready' } : st === 'end' ? { a: 'pvpagain' } : null;
}

export function back(F, s) {
  if (F) F.pvp = null;
  if (!on(s)) return;
  const v = s.pvp;
  v.re = true;
  v.pend = [null, null];
}

export function run(s, dt) {
  if (!on(s)) return;
  const v = s.pvp;
  v.t += dt; v.pt += dt;
  if (v.kind === 'blitz' && v.step === 'play' && !v.ot) v.left = Math.max(0, v.left - dt);
}

function finish(s, won, out) {
  const v = s.pvp;
  v.won = won;
  s.pvpw ??= { king: [0, 0], blitz: [0, 0] };
  if (won >= 0) s.pvpw[v.kind][won]++;
  to(v, 'end');
  out.push(['pvpend', { won, kind: v.kind, sc: v.sc.map((x) => Math.round(x * 10) / 10) }]);
}

export function step(s, dt, out) {
  if (!on(s)) return false;
  const v = s.pvp;
  v.t += dt; v.pt += dt;
  if (v.re) {
    v.re = false;
    if (v.step === 'play') out.push(['go', { from: Math.max(0, v.t + .5), again: 1 }]);
  }
  if (v.step !== 'play') return true;

  // Settle pending clean tricks
  for (const i of [0, 1]) {
    if (v.pend[i] && (v.pend[i].left -= dt) <= 0) settleTrick(s, i, out);
  }
  if (v.step !== 'play') return true;

  if (v.kind === 'king') {
    v.grace = Math.max(0, v.grace - dt);
    if (v.holder < 0) {
      v.crownH = crownHeight(v, Math.max(0, v.t));
    } else {
      const h = v.airH[v.holder] || 0;
      const rate = h >= KING.throne ? KING.rateHigh : KING.rateLow;
      v.sc[v.holder] = Math.min(KING.goal, Math.round((v.sc[v.holder] + rate * dt) * 100) / 100);
      if (v.sc[v.holder] >= KING.goal) return finish(s, v.holder, out), true;
    }
  } else {
    if (!v.ot) {
      v.left = Math.max(0, v.left - dt);
      if (v.left <= 0) {
        if (v.sc[0] !== v.sc[1]) return finish(s, v.sc[0] > v.sc[1] ? 0 : 1, out), true;
        v.ot = true;
        out.push(['pvpot', {}]);
      }
    }
  }
  return true;
}

function settleTrick(s, who, out) {
  const v = s.pvp, p = v.pend[who];
  if (!p) return;
  v.pend[who] = null;
  const e = p.e;
  if (v.kind === 'king') {
    if (v.holder !== who || !e.real || e.stumble) return;
    const bonus = clamp(Math.round(e.diff * 8 + 2.5), 3, 8);
    v.ktricks[who]++;
    v.sc[who] = Math.min(KING.goal, Math.round((v.sc[who] + bonus) * 100) / 100);
    out.push(['pvptrick', { who, name: e.name, pts: bonus }]);
    if (v.sc[who] >= KING.goal) finish(s, who, out);
  } else {
    const b = BOUNTIES[v.bounty.idx];
    if (matchesBounty(e, b)) {
      v.streak[who]++;
      v.streak[1 - who] = 0;
      v.bestStreak[who] = Math.max(v.bestStreak[who], v.streak[who]);
      const mult = multOf(v.streak[who]), pts = b.pts * mult;
      v.sc[who] += pts;
      v.bounties[who]++;
      v.bounty = pickBounty(v);
      out.push(['pvpbounty', { who, name: b.name, pts, mult, streak: v.streak[who], next: v.bounty }]);
      if (v.sc[who] >= BLITZ.goal || v.ot) finish(s, who, out);
    } else if (e.real && e.diff > 0 && !e.stumble) {
      const pts = clamp(Math.round(e.diff * 10 + 3), 4, 14);
      v.sc[who] += pts;
      out.push(['pvpstyle', { who, name: e.name, pts }]);
      if (v.sc[who] >= BLITZ.goal || v.ot) finish(s, who, out);
    }
  }
}

export function feel(s, who, e, out) {
  if (!on(s) || s.pvp.step !== 'play') return;
  const v = s.pvp;

  if (e.k === 'fell' || e.k === 'crash') {
    v.pend[who] = null;
    if (v.kind === 'king' && v.holder === who) {
      v.holder = -1;
      v.crownH = KING.crownBase;
      v.grace = .35;
      out.push(['pvpdrop', { who, why: 'fell' }]);
    } else if (v.kind === 'blitz' && v.streak[who] > 0) {
      v.streak[who] = 0;
      out.push(['pvpbreak', { who }]);
    }
    return;
  }

  if (e.k === 'touch') {
    if (v.pend[who]) settleTrick(s, who, out);
    return;
  }

  if (e.k === 'trick' && !e.up) {
    if (e.failed || e.fell || e.stumble) {
      v.pend[who] = null;
      return;
    }
    if (e.real) {
      if (v.pend[who]) settleTrick(s, who, out);
      if (v.step !== 'play') return;
      v.pend[who] = { e, left: v.kind === 'king' ? KING.stay : BLITZ.stay };
    }
    return;
  }

  if (v.kind === 'king') {
    if (e.k === 'pvph') {
      v.airH[who] = e.h || 0;
    } else if (e.k === 'pvpgrab') {
      if (v.holder === who) return;
      if (v.holder < 0 && v.grace <= 0) {
        v.holder = who;
        v.grace = KING.grace;
        out.push(['pvpgrab', { who, steal: 0 }]);
      } else if (v.holder === 1 - who && v.grace <= 0 && e.air) {
        v.holder = who;
        v.grace = KING.grace;
        v.steals[who]++;
        out.push(['pvpgrab', { who, steal: 1 }]);
      }
    } else if (e.k === 'pvpsteal') {
      // who got his bounce stolen by 1 - who
      const thief = 1 - who;
      if (v.holder === who && (e.q || 0) >= KING.stealDrop) {
        v.holder = -1;
        v.crownH = KING.crownBase + .2;
        v.grace = .2;
        v.steals[thief]++;
        out.push(['pvpdrop', { who, by: thief, why: 'stolen' }]);
      }
    }
  } else {
    if (e.k === 'pvpring' && v.ring && e.id === v.ring.id) {
      v.streak[who]++;
      v.streak[1 - who] = 0;
      v.bestStreak[who] = Math.max(v.bestStreak[who], v.streak[who]);
      const mult = multOf(v.streak[who]), pts = v.ring.pts * mult;
      v.sc[who] += pts;
      v.rings[who]++;
      const h = v.ring.h;
      v.ring = pickRing(v);
      out.push(['pvpring', { who, h, pts, mult, streak: v.streak[who], next: v.ring }]);
      if (v.sc[who] >= BLITZ.goal || v.ot) finish(s, who, out);
    }
  }
}

// ------------------------------------------------------------ on each PC: my own body (F = Floor of online.js)
export function go(F, d, now) {
  const st = F.st;
  if (!st?.pvp) return;
  const king = st.pvp.kind === 'king';
  F.pvp = { t0: now - (d.from || 0) * 1000, kind: st.pvp.kind, sentH: 0, grabT: -9, ringId: 0 };
  if (king) {
    for (const [g, i] of [[F.g, F.me], [F.hg, 1 - F.me]]) {
      g.spot = (i ? 1 : -1) * KING.spot;
      g.place = { x: g.spot, z: 0 };
      g.info.home = g.spot;
    }
  }
  F.g.stand(undefined, undefined, F.up);
  F.push = 4.2;
}

export function leave(F, e, me) {
  const st = F.st;
  if (!st?.pvp) return false;
  if (st.pvp.kind !== 'king' || !st.pvp.live) return true;
  // Shared bed bounce-steal physics: landing slightly after your brother steals his bounce!
  const o = F.near(me.at);
  if (!o || Math.abs(o.at - me.at) > .65) return true;
  const dt = o.at - me.at; // > 0: brother landed after me (he steals from me); < 0: I landed after brother (I steal!)
  const late = clamp((F.late || 0) + (F.hisLate || 0), 0, .25);
  if (dt > 0 && dt < .32) {
    // Brother robbed my bounce!
    const q = clamp(1 - Math.abs(dt - .09) / .23, 0, 1);
    if (q > .22) {
      F.push = -e.v * (1 - Math.sqrt(Math.max(.25, 1 - .62 * q)));
      F.out.push({ k: 'pvpsteal', q: Math.round(q * 100) / 100 });
    }
  } else if (dt < 0 && dt > -.34 - late * .5) {
    // I robbed his bounce — boost me up!
    const boost = doubleBounce(dt, true);
    if (boost > 1.05) {
      const v2 = Math.min(10.2, e.v * Math.min(1.38, Math.sqrt(boost)));
      F.push = v2 - e.v;
    }
  }
  return true;
}

export function body(F, now) {
  const st = F.st;
  if (!st?.pvp || !F.g) return;
  if (!F.pvp) F.pvp = { t0: now, kind: st.pvp.kind, sentH: 0, grabT: -9, ringId: 0 };
  const P = F.pvp, g = F.g, f = g.info, t = (now - P.t0) / 1000;
  if (!st.pvp.live) return;

  if (st.pvp.kind === 'king') {
    // Periodically report height for throne line rate
    if (t - P.sentH > .18) {
      P.sentH = t;
      F.out.push({ k: 'pvph', h: f.phase === 'air' ? Math.round(Math.max(0, f.height) * 100) / 100 : 0 });
    }
    if (f.phase === 'air' && t - P.grabT > .35) {
      const h = f.height || 0;
      if (st.pvp.holder < 0 && h >= (st.pvp.crownH || KING.crownBase) - .2) {
        P.grabT = t;
        F.out.push({ k: 'pvpgrab', h: Math.round(h * 100) / 100, air: 0 });
      } else if (st.pvp.holder === 1 - F.me && (st.pvp.grace || 0) <= 0) {
        const hisH = F.hg?.info?.height || 0;
        if (h > Math.max(1.55, hisH + .35) && (F.grab || h > hisH + .65)) {
          P.grabT = t;
          F.out.push({ k: 'pvpgrab', h: Math.round(h * 100) / 100, air: 1 });
        }
      }
    }
  } else {
    const r = st.pvp.ring;
    if (r && r.id !== P.ringId && f.phase === 'air' && (f.height || 0) >= r.h - .12) {
      P.ringId = r.id;
      F.out.push({ k: 'pvpring', id: r.id });
    }
  }
}

export function heard() {}

// ------------------------------------------------------------ bots for tests
const KING_TRICKS = ['Half twist jump', 'Back somersault (tuck)', 'Front somersault (tuck)', 'Full twist jump'];
export function wish(H) {
  const s = H.se.s;
  if (H.idle || !on(s) || s.pvp.step !== 'play') return '';
  const v = s.pvp, me = H.se.me, f = H.se.floor.g?.info;
  if (!f) return '';
  if (H.p.stage === 'go' || H.p.stage === 'load') return H.want;
  if (v.kind === 'king') {
    if (v.holder === me && f.next > 1.15) return KING_TRICKS[(Math.floor(v.t) + me) % KING_TRICKS.length];
    return '';
  }
  const b = BOUNTIES[v.bounty?.idx ?? 0];
  return b?.move || 'Back somersault (tuck)';
}

export function rival(H, u) {
  const s = H.se.s;
  if (!on(s) || s.pvp.step !== 'play') return;
  if (s.pvp.kind === 'king') {
    H.se.floor.grab = s.pvp.holder === 1 - H.se.me;
  }
}

// ------------------------------------------------------------ SVG picture cards
const O = '#ff8a1f', B = '#35a7ff', Y = '#ffd23f';
const P = (x, y, c, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})" stroke="${c}" stroke-width="9" stroke-linecap="round" fill="none"><circle cx="0" cy="-34" r="9" fill="#ffd9b8" stroke="none"/><path d="M0-20V2M0 2L-8 28M0 2L8 28M0-16L-17-30M0-16L17-30"/></g>`;
const bed = (x, w, dip = 0) => `<path d="M${x} 160Q${x + w / 2} ${160 + dip * 2} ${x + w} 160" fill="none" stroke="#2f6fe0" stroke-width="9"/><path d="M${x + 5} 164v22M${x + w - 5} 164v22" stroke="#aeb7c4" stroke-width="6"/>`;
const crown = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 10L-26-10-10 0 0-18 10 0 26-10 22 10z" fill="${Y}" stroke="#7a4200" stroke-width="3" stroke-linejoin="round"/><circle cx="0" cy="-18" r="3.5" fill="#ff4a5a"/><circle cx="-26" cy="-10" r="3" fill="#35a7ff"/><circle cx="26" cy="-10" r="3" fill="#7dff8a"/></g>`;
const txt = (x, y, s, c = '#fff', z = 26) => `<text x="${x}" y="${y}" fill="${c}" font-family="Bungee" font-size="${z}" text-anchor="middle">${s}</text>`;
const pic = (h) => `<svg viewBox="0 0 340 196"><rect width="340" height="196" rx="16" fill="#31507c"/>${h}</svg>`;
const ring = (x, y, c = Y) => `<ellipse cx="${x}" cy="${y}" rx="34" ry="11" fill="none" stroke="${c}" stroke-width="6"/>`;

const PAGES = {
  king: [
    [bed(40, 260, 10) + P(122, 118, O) + P(218, 96, B) + crown(170, 42, 1.15) + txt(170, 186, 'FIRST TO 30', Y, 20), 'Fly up to grab the Golden Crown!'],
    [bed(40, 260, 14) + `<line x1="24" y1="92" x2="316" y2="92" stroke="${Y}" stroke-width="3" stroke-dasharray="9 7"/>` + P(126, 66, O, 160) + crown(126, 26, .8) + txt(242, 68, '+6 PTS!', '#7dff8a', 28) + P(228, 126, B), 'Stay above the gold line & land tricks for bonus points.'],
    [bed(40, 260, 18) + P(126, 124, O) + P(222, 74, B) + crown(174, 46, .95) + txt(170, 24, 'STEAL!', '#ff8a7a', 26), 'Steal his bounce or soar higher with E to snatch the Crown!'],
  ],
  blitz: [
    [bed(16, 136) + bed(188, 136) + ring(84, 58, Y) + ring(256, 58, Y) + P(84, 82, O) + P(256, 118, B) + txt(84, 34, '+15', '#7dff8a', 26), 'Sky Rings appear on both sides. First to reach them scores!'],
    [bed(16, 136) + bed(188, 136) + P(84, 86, O, 160) + P(256, 92, B, -120) + `<rect x="74" y="14" width="192" height="36" rx="10" fill="#1c1330"/><text x="170" y="39" fill="${Y}" font-family="Bungee" font-size="18" text-anchor="middle">BACKFLIP +25</text>`, 'Race to land the Trick Bounty first!'],
    [txt(170, 74, 'x2  ·  x3', Y, 44) + txt(170, 126, 'HEAT STREAK', '#ff6a3c', 30) + txt(170, 166, '60 SECONDS OR 150 PTS', '#fff', 19), 'Claim targets back-to-back for x2 and x3 points!'],
  ],
};

export const pages = (kind) => (PAGES[kind] || PAGES.king).map(([h, text]) => ({ svg: pic(h), text }));
