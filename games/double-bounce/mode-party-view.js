// DOUBLE BOUNCE: visuals, 3D props, HUD and audio for Crack the Egg and High Five (mode-party.js).
// Node-safe: no kit imports, all DOM access guarded. Never mutates game state, only renders it.
import * as PY from './mode-party.js';

export const SFX = [
  'alert', 'caught', 'clock_bong', 'crowd_cheer', 'crowd_clap', 'crowd_gasp', 'crowd_ooh',
  'crunch_1', 'crunch_2', 'crunch_3', 'li_boing', 'li_great', 'li_knock', 'li_nice',
  'li_puff', 'li_whoosh', 'lose', 'mat_flop', 'pass_perfect', 'ready', 'score_ding',
  'sheet_snap', 'squash', 'tick', 'tramp_double', 'tramp_mid', 'ui_click',
  'win_big', 'win_epic', 'win_small', 'wood_break',
];

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const BEDY = 1.15;
const STAND = BEDY + 0.93; // 2.08 — matches gym.info.height
const PI = Math.PI;

const FIVE_WHY = {
  alone: 'Only one of you pressed E.',
  apart: 'Pressed E at different moments.',
  gap: 'Too far apart in height.',
  fell: 'Did not land clean after the five.',
  hat: 'Dropped a flying hat.',
};

// Deterministic branching crack paths in UV space (0..1) so cracks grow stably as shell drops
const CRACKS = [
  { at: .08, pts: [[.50, .48], [.44, .42], [.39, .45], [.33, .38], [.27, .41]], br: [[[.44, .42], [.46, .34], [.42, .27]], [[.33, .38], [.31, .30]]] },
  { at: .18, pts: [[.50, .48], [.57, .53], [.63, .49], [.71, .56], [.78, .52]], br: [[[.57, .53], [.55, .63], [.60, .70]], [[.63, .49], [.67, .40]]] },
  { at: .28, pts: [[.22, .56], [.28, .62], [.35, .58], [.41, .67], [.46, .74]], br: [[[.28, .62], [.24, .71]], [[.35, .58], [.38, .50]]] },
  { at: .38, pts: [[.76, .36], [.70, .41], [.64, .37], [.58, .31], [.52, .24]], br: [[[.70, .41], [.74, .48]], [[.58, .31], [.62, .23]]] },
  { at: .50, pts: [[.14, .44], [.19, .37], [.16, .29], [.23, .23], [.30, .20]], br: [[[.19, .37], [.26, .35]]] },
  { at: .62, pts: [[.84, .58], [.89, .49], [.94, .53], [.97, .43], [.92, .35]], br: [[[.89, .49], [.83, .44]]] },
  { at: .72, pts: [[.48, .72], [.53, .79], [.47, .85], [.55, .90]], br: [[[.53, .79], [.61, .81]]] },
  { at: .82, pts: [[.06, .62], [.12, .58], [.17, .67], [.11, .75], [.18, .82]], br: [[[.12, .58], [.08, .50]]] },
];

const CSS = `
#py{position:absolute;inset:0;pointer-events:none}#py [hidden]{display:none!important}
#pyTop{position:absolute;left:50%;top:calc(10px*var(--z));transform:translateX(-50%);display:flex;align-items:center;gap:calc(14px*var(--z));background:#1c1330e0;border-radius:calc(15px*var(--z));padding:calc(6px*var(--z)) calc(16px*var(--z));font:400 calc(20px*var(--z))/1.1 Bungee;color:#fff;white-space:nowrap;box-shadow:0 8px 24px #0006;border:2px solid #ffffff1c}
#pyTop small{font:800 calc(12px*var(--z))/1 Outfit;letter-spacing:.06em;opacity:.75;margin-right:calc(6px*var(--z));text-transform:uppercase}
#pyTop .pybadge{background:var(--c);color:#fff;border-radius:calc(8px*var(--z));padding:calc(3px*var(--z)) calc(10px*var(--z));font-size:calc(15px*var(--z));letter-spacing:.04em}
#pyTop .pyshell{display:flex;align-items:center;gap:calc(6px*var(--z))}
#pyTop .pytbar{width:calc(124px*var(--z));height:calc(13px*var(--z));background:#ffffff24;border-radius:99px;overflow:hidden;display:inline-block}
#pyTop .pytbar i{display:block;height:100%;background:linear-gradient(90deg,#ffd23f,#fff3cc);border-radius:99px;transition:width .15s}
#pyTop .pytbar.low i{background:linear-gradient(90deg,#ff4d5a,#ff9a5a)}
#pyTop .pycnt b{color:var(--gold)}
#pyTop .pychain b{font-size:calc(28px*var(--z));color:var(--gold)}
#pyTop .pyjob{font:800 calc(17px*var(--z))/1.15 Outfit;color:#fff7e8;max-width:calc(320px*var(--z));overflow:hidden;text-overflow:ellipsis}
#pyTop .pyhearts{font-size:calc(24px*var(--z));color:#ff5e78;letter-spacing:2px}#pyTop .pyhearts u{text-decoration:none;opacity:.22}
#pyTop .pyhit{animation:pypop .42s}@keyframes pypop{35%{transform:scale(1.26)}}
#pyRing{position:fixed;left:0;top:0;will-change:transform;z-index:12}
#pyRing .pyin{position:absolute;width:calc(88px*var(--z));height:calc(88px*var(--z));margin:calc(-44px*var(--z));border-radius:50%;border:calc(3px*var(--z)) dashed #ffffff77;box-shadow:0 0 0 2px #1c133066}
#pyRing .pyout{position:absolute;width:calc(88px*var(--z));height:calc(88px*var(--z));margin:calc(-44px*var(--z));border-radius:50%;border:calc(6px*var(--z)) solid #ffd23f;box-shadow:0 0 14px #ffd23f66,0 0 0 2px #1c1330aa}
#pyRing .pylbl{position:absolute;left:0;top:calc(-66px*var(--z));transform:translateX(-50%);white-space:nowrap;font:400 calc(24px*var(--z))/1 Bungee;color:#fff;-webkit-text-stroke:calc(5px*var(--z)) #1c1330;paint-order:stroke fill;letter-spacing:.03em}
#pyRing.now .pyin{border-color:#7dff8a;border-style:solid;box-shadow:0 0 20px #7dff8aaa}
#pyRing.now .pyout{border-color:#7dff8a;box-shadow:0 0 24px #7dff8acc,0 0 0 2px #1c1330aa}
#pyRing.now .pylbl{color:#7dff8a;font-size:calc(30px*var(--z));animation:pyflash .18s infinite alternate}
#pyRing.warn .pyin{border-color:#ff5a5a;border-style:solid}
#pyRing.warn .pyout{border-color:#ff5a5a;box-shadow:0 0 18px #ff5a5a99}
#pyRing.warn .pylbl{color:#ff8a7a}
@keyframes pyflash{from{transform:translateX(-50%) scale(1)}to{transform:translateX(-50%) scale(1.12)}}
.pypic svg{width:100%;display:block}.pyline{font:800 calc(21px*var(--z))/1.25 Outfit!important}.pynum{opacity:.7}
.pydots{display:flex;gap:8px;justify-content:center;margin-top:9px;font-weight:800}
.pydots i{font-style:normal;border:2px solid var(--c);border-radius:9px;padding:1px 10px;opacity:.6}
.pydots i.ok{background:var(--c);color:#fff;opacity:1}
.pyrow{margin-top:calc(7px*var(--z));font-weight:800;display:flex;justify-content:space-between;align-items:baseline;font-size:calc(16px*var(--z))}
.pyrow b{font:400 calc(22px*var(--z))/1 Bungee;color:#fff}
.pyrole{color:var(--c)}
.pypips{display:flex;gap:3px;margin-top:4px}.pypips u{flex:1;height:calc(11px*var(--z));border-radius:4px;background:#ffffff24}.pypips u.on{background:var(--gold)}
.pybar{height:calc(10px*var(--z));margin-top:4px;border-radius:99px;background:#ffffff22;overflow:hidden}
.pybar i{display:block;height:100%;background:linear-gradient(90deg,#ffd23f,#fff3cc);border-radius:99px;transition:width .15s}
.pybar.low i{background:linear-gradient(90deg,#ff4d5a,#ff9a5a)}
.pyhearts{color:#ff5e78;font-size:calc(22px*var(--z));letter-spacing:2px}.pyhearts u{text-decoration:none;opacity:.22}
.pybest{font:400 calc(15px*var(--z))/1 Bungee;color:var(--gold);background:#1c1330aa;border-radius:8px;padding:4px 8px;white-space:nowrap}
.pygap{border:2px solid var(--c);border-radius:16px;padding:calc(12px*var(--z));margin:calc(10px*var(--z)) 0;background:#ffffff0d}
.pygap .pybig{font:400 calc(40px*var(--z))/1 Bungee;color:var(--c)}.pygap .pybig span{font-size:calc(20px*var(--z));color:#fff;opacity:.85}
.pyswap{font:800 calc(19px*var(--z))/1.25 Outfit}
.pyend{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:calc(10px*var(--z)) 0}
.pyend div{border:2px solid var(--c);border-radius:14px;padding:calc(10px*var(--z)) 8px;background:#ffffff0a}
.pyend div.win{background:#ffffff1a;box-shadow:0 0 18px #ffd23f44}
.pyend b{display:block;font:400 calc(34px*var(--z))/1.1 Bungee;color:var(--c);margin:4px 0}
.pyend small{display:block;font:700 calc(15px*var(--z))/1.2 Outfit;opacity:.9}
.pyfiveend{margin:calc(10px*var(--z)) 0}
.pyfiveend .pyscore{background:#ffffff10;border:2px solid var(--gold);border-radius:16px;padding:calc(12px*var(--z));margin-bottom:10px}
.pyfiveend .pyscore b{display:block;font:400 calc(54px*var(--z))/1 Bungee;color:var(--gold)}
.pyfiveend .pyscore span{font:800 calc(17px*var(--z)) Outfit;opacity:.9}
.pyfiveend .pystats{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.pyfiveend .pystats div{background:#ffffff0d;border-radius:12px;padding:8px;font:700 calc(15px*var(--z)) Outfit}
.pyfiveend .pystats b{display:block;font:400 calc(26px*var(--z))/1.15 Bungee;color:#fff;margin-top:2px}
.pywhy{color:#ffb59a;font-weight:700}
`;

export class PartyView {
  constructor(ctx) {
    Object.assign(this, ctx);
    this.kind = '';
    this.page = 0;
    this.was = {};
    this.focus = null;
    this.redraw = false;

    // Egg 3D & feedback state
    this.eggMesh = null;
    this.eggCanvas = null;
    this.eggCtx = null;
    this.eggTex = null;
    this.shellDrawn = -1;
    this.eggTeam = -1;
    this.hatched = false;
    this.crackWobble = 0;
    this.sqPulse = 0;
    this.eggTurn = -1;
    this.localHitT = 0;
    this.t = 0;

    // High Five 3D & feedback state
    this.lineGroup = null;
    this.lineCore = null;
    this.lineHalo = null;
    this.lineY = STAND + 1;
    this.hats = null;
    this.hatToss = null;
    this.hatCaught = false;
    this.lastMiss = 0;

    const T = this;
    if (typeof document !== 'undefined') {
      const style = document.createElement('style');
      style.textContent = CSS;
      document.head.append(style);
      const el = this.el = document.createElement('div');
      el.id = 'py';
      el.innerHTML = `<div id="pyTop" hidden></div><div id="pyRing" hidden><i class="pyin"></i><i class="pyout"></i><b class="pylbl"></b></div>`;
      document.querySelector('#hud')?.append(el);
      document.addEventListener?.('click', (e) => {
        const b = e.target.closest?.('[data-py]');
        if (b) {
          T.sound?.play('ui_click', { vol: .6 });
          T.turn(b.dataset.py);
        }
      });
      this.q = (sel) => el.querySelector(sel);
    }

    const mine = (i) => i === T.me;
    const posOf = (i) => T.views?.()?.[i]?.com?.clone?.() || null;
    const snd = (n, v = .6, r = 1) => T.sound?.play(n, { vol: v, rate: r });
    const col = (i) => T.team?.[i]?.css || '#ffd23f';
    const pop = (i, text, c, size = 32) => {
      const p = posOf(i);
      if (!p || !T.st?.pop) return;
      p.y += .75;
      T.st.pop(text, p, { col: c, size: size * (T.hz?.() || 1), sec: 1.25 });
    };

    this.on = {
      // ---- Shared
      pmode: () => {
        T.clear();
        snd('ready', .5);
      },
      pok: (d) => {
        snd('tick', d.on ? .55 : .25, d.on ? 1.15 : .85);
      },

      // ---- Crack the Egg
      pegg: (d) => {
        T.hatched = false;
        T.shellDrawn = -1;
        T.eggTeam = d.egg;
        T.eggTurn = d.turn;
        T.crackWobble = 0;
        T.sqPulse = 0;
        snd('clock_bong', .55);
        T.shout?.(
          mine(d.egg) ? 'YOU ARE THE EGG!' : 'CRACK THE EGG!',
          mine(d.egg) ? 'Hold S · Tap SPACE when he lands' : 'Jump high & do tricks to crack him',
          col(d.egg),
          2.2,
        );
      },
      phit: (d) => {
        const localFresh = mine(d.who) && (Date.now() - T.localHitT < 450);
        if (d.open) {
          if (!T.hatched) T.explodeEgg(d.who);
          if (!localFresh) {
            snd('wood_break', .8, .95);
            snd('crunch_3', .75);
            T.st?.shake?.(.42);
            T.st?.hitstop?.(.07);
          }
          snd(mine(d.who) ? 'crowd_gasp' : 'crowd_cheer', .55);
          T.arena?.cheer?.(.9);
          T.shout?.(
            'CRACKED!',
            d.off ? 'Rolled off the trampoline!' : mine(d.who) ? 'Your shell broke!' : 'You cracked the egg!',
            '#ffd23f',
            1.8,
          );
          return;
        }
        if (d.miss) {
          if (!localFresh) {
            pop(d.who, 'DODGED!', '#7dff8a', 32);
            snd('li_boing', .45, 1.15);
          }
          return;
        }
        T.crackWobble = Math.min(1, T.crackWobble + clamp((d.d || 4) / 14, .35, 1));
        if (!localFresh) {
          T.eggChips(d.who, d.d || 5);
          if (d.name) {
            pop(d.who, `${d.name}! -${d.d}%`, '#ffd23f', 36);
            snd('crunch_2', .65);
            snd('score_ding', .45, 1.15);
            T.st?.shake?.(.22);
          } else if (d.dbl) {
            pop(d.who, `DOUBLE! -${d.d}%`, '#ff8a5a', 38);
            snd('tramp_double', .65);
            snd('crunch_3', .62);
            T.st?.shake?.(.28);
          } else if (d.q >= .82) {
            pop(d.who, `TIGHT! -${d.d}%`, '#7dff8a', 32);
            snd('pass_perfect', .5, 1.1);
            snd('crunch_1', .35);
          } else if (d.d >= 12) {
            pop(d.who, `CRACK! -${d.d}%`, '#ff8a7a', 36);
            snd('crunch_2', .65);
            T.st?.shake?.(.2);
          } else if (d.d > 0) {
            pop(d.who, `-${d.d}%`, '#ffe08a', 30);
            snd('crunch_1', .48);
          }
        }
      },
      pslow: (d) => {
        pop(d.who, 'TOO SLOW!', '#ffb59a', 34);
        snd('crowd_ooh', .42);
        if (mine(d.who)) T.shout?.('JUMP!', 'Too slow — lost a landing', '#ffd0b0', 1.6);
      },
      pturn: (d) => {
        if (!d.open) {
          T.openEggSafe(d.egg);
          snd(mine(d.egg) ? 'win_small' : 'crowd_ooh', .6);
          T.arena?.cheer?.(.7);
          T.shout?.(
            mine(d.egg) ? 'YOU SURVIVED!' : 'EGG SURVIVED!',
            `${Math.max(0, Math.round(d.shell))}% shell left${d.last ? '' : ' · Swap roles next!'}`,
            col(d.egg),
            2.2,
          );
        } else {
          if (!T.hatched) T.explodeEgg(d.egg);
          snd(mine(d.egg) ? 'crowd_ooh' : 'win_small', .6);
          T.shout?.(
            mine(d.egg) ? 'SHELL CRACKED!' : 'EGG CRACKED!',
            d.last ? 'Final score!' : 'Now swap roles!',
            col(1 - d.egg),
            2.2,
          );
        }
      },
      peggend: (d) => {
        const w = d.won === T.me, draw = d.won < 0;
        snd(draw || w ? 'win_epic' : 'lose', .65);
        snd('crowd_cheer', .6);
        T.arena?.cheer?.(1);
        T.say?.(draw || w ? 'win' : 'lose', 2);
        T.confetti?.();
        T.shout?.(
          draw ? 'A DRAW!' : w ? 'YOU WIN!' : 'YOUR BROTHER WINS!',
          draw ? 'Exact tie!' : d.why === 'n' ? 'Survived more landings' : 'Stronger shell left',
          draw ? '#ffd23f' : col(d.won),
          2.6,
        );
      },

      // ---- High Five
      pfive: (d) => {
        T.fiveBurst(d.g || 2);
        snd('sheet_snap', .75, 1 + .08 * (d.g || 1));
        snd(d.g === 3 ? 'pass_perfect' : d.g === 2 ? 'li_great' : 'li_nice', .65);
        T.st?.shake?.(.1 + .06 * (d.g || 1));
        T.arena?.cheer?.(.35 * (d.g || 1));
        T.shout?.(
          ['', 'HIGH FIVE!', 'GREAT FIVE!', 'PERFECT FIVE!'][d.g || 1],
          'Land clean to score!',
          ['', '#fff', '#9be26a', '#ffd23f'][d.g || 1],
          1.3,
        );
      },
      ptoss: (d) => {
        // Sync local hat flight timer with host toss event
        PY.toss(T.floor, T.session.now());
        T.startHatToss();
        T.fiveBurst(d.g || 2);
        snd('sheet_snap', .75, 1.1);
        snd('li_whoosh', .7, 1.05);
        T.st?.shake?.(.15);
        T.arena?.cheer?.(.5);
        T.shout?.('HATS AWAY!', 'Press E to catch!', '#ffd23f', 1.4);
      },
      pcaught: () => {
        T.hatCaught = true;
        snd('caught', .75, 1.1);
        snd('pass_perfect', .65, 1.15);
        snd('crowd_clap', .45);
        T.arena?.cheer?.(.8);
        const vs = T.views?.();
        if (vs && T.st?.parts) {
          for (const i of [0, 1]) {
            const hp = T.headTop(vs[i]);
            if (hp) T.st.parts.burst({ pos: hp, n: 16, shape: 'spark', col: ['#ffd23f', '#ffffff', col(1 - i)], size: .1, speed: 2.8, up: 2.4, life: .6, grav: 5, spread: .1 });
          }
        }
        T.shout?.('CAUGHT!', 'Now land clean!', '#7dff8a', 1.3);
      },
      pland: (d) => {
        T.hatToss = null;
        T.hatCaught = false;
        T.sound?.ladder?.('score_ding', Math.min(12, d.n), { vol: .65 });
        if (d.best && d.n > 1) snd('win_small', .45);
        T.arena?.cheer?.(.55);
        T.shout?.(`${d.n} IN A ROW!`, d.best ? 'New best chain!' : '', d.best ? '#ffd23f' : '#9be26a', 1.4);
      },
      pstep: () => {
        snd('tick', .35, 1.25);
      },
      pfno: (d) => {
        snd('crowd_ooh', .38);
        snd('li_puff', .45);
        const curJob = PY.job(T.session?.s?.party?.n || 0);
        T.shout?.(
          d.why === 'low' ? 'TOO LOW!' : 'DO THE TRICK FIRST!',
          d.why === 'low' ? 'Jump above the glowing line!' : curJob.line,
          '#ffe08a',
          1.5,
        );
      },
      pbreak: (d) => {
        T.hatToss = null;
        T.hatCaught = false;
        snd('squash', .55);
        snd('crowd_ooh', .55);
        if (!d.free && d.left === 1) snd('alert', .4);
        T.st?.shake?.(.26);
        T.arena?.gasp?.();
        const head = {
          alone: d.who === T.me ? 'YOU MISSED E!' : 'HE MISSED E!',
          apart: 'NOT TOGETHER!',
          gap: 'TOO FAR APART!',
          fell: d.who === T.me ? 'YOU FELL!' : 'HE FELL!',
          hat: d.who === T.me ? 'DROPPED THE HAT!' : 'HE DROPPED THE HAT!',
        }[d.why] || 'MISSED!';
        const detail = {
          alone: 'Both press E in the air',
          apart: `${Math.abs(d.dt || 0).toFixed(2)} s apart`,
          gap: 'Jump to the same height',
          fell: 'Land clean after the five',
          hat: 'Press E as the hat arrives',
        }[d.why] || '';
        const tail = d.free ? ' · Free try!' : d.left > 0 ? ` · ${d.left} ♥ left` : '';
        T.shout?.(head, detail + tail, '#ff8a7a', 1.7);
      },
      pfiveend: (d) => {
        T.hatToss = null;
        T.hatCaught = false;
        const good = d.best && d.n > 0;
        snd(good ? 'win_epic' : d.n >= 3 ? 'win_big' : 'lose', .65);
        if (d.n >= 2) snd('crowd_cheer', .55);
        T.arena?.cheer?.(d.n >= 2 ? 1 : .3);
        T.say?.(good || d.n >= 3 ? 'win' : 'lose', 2);
        if (good) T.confetti?.();
      },
    };
  }

  who(i) { return i === this.me ? 'You' : 'Your brother'; }
  css(i) { return `--c:${this.team?.[i]?.css || '#ffd23f'}`; }
  pages(kind) { return PY.pages(kind); }
  dots(v) {
    return `<span class="pydots">${[0, 1].map((i) => `<i style="${this.css(i)}" class="${v.ok?.[i] ? 'ok' : ''}">${this.who(i)}</i>`).join('')}</span>`;
  }

  buttons(side, s) {
    if (side === 'together') {
      const k = PY.KINDS.five;
      const best = s?.pw?.five || 0;
      return `<button class="go" data-a="five"><span>${k.name}<small>${k.line}</small></span>${best ? `<span class="pybest">Best: ${best}</span>` : ''}</button>`;
    }
    if (side === 'against') {
      const k = PY.KINDS.egg;
      const w = s?.pw?.egg;
      const rec = w && (w[0] || w[1]) ? `<span class="pybest">${w[this.me]}–${w[1 - this.me]}</span>` : '';
      return `<button class="go" data-a="egg"><span>${k.name}<small>${k.line}</small></span>${rec}</button>`;
    }
    return '';
  }

  turn(k) {
    const s = this.session?.s;
    if (!PY.on(s) || s.party.step !== 'intro') return false;
    const n = PY.pages(s.party.kind).length;
    if (k === 'back') this.page = Math.max(0, this.page - 1);
    else if (k === 'skip') {
      this.page = n - 1;
      if (!s.party.ok[this.me]) this.session.act({ a: 'ready' });
    } else if (this.page < n - 1) {
      this.page++;
    } else {
      this.session.act({ a: 'ready' });
    }
    this.redraw = true;
    return true;
  }

  key(code) {
    const s = this.session?.s;
    if (!PY.on(s)) return false;
    if (code === 'KeyE' && s.party.step === 'play' && s.party.kind === 'five') {
      PY.press(this.floor);
      return false;
    }
    if (s.party.step === 'intro') {
      const n = PY.pages(s.party.kind).length;
      if (code === 'Enter') return this.turn('next');
      if (code === 'ArrowRight') return this.page < n - 1 ? this.turn('next') : false;
      if (code === 'ArrowLeft') return this.page > 0 ? this.turn('back') : false;
      return false;
    }
    const a = PY.key(s, code);
    if (!a) return false;
    this.session.act(a);
    return true;
  }

  screen(s) {
    if (!PY.on(s)) return '';
    const v = s.party, me = this.me;

    if (v.step === 'intro') {
      const L = PY.pages(v.kind), n = L.length, i = Math.min(this.page, Math.max(0, n - 1));
      return `<h2>${PY.KINDS[v.kind].name}</h2><div class="pypic">${L[i].svg}</div><p class="pyline">${L[i].text}</p><p class="pynum">${i + 1} of ${n}</p><div class="row">${i ? '<button class="btn alt" data-py="back">BACK</button>' : ''}<button class="btn" data-py="next">${i < n - 1 ? 'ENTER: NEXT' : v.ok[me] ? 'ENTER: not ready' : 'ENTER: START'}</button>${i < n - 1 && !v.ok[me] ? '<button class="btn alt" data-py="skip">Skip</button>' : ''}<button class="btn alt" data-a="menu">Menu</button></div>${this.dots(v)}`;
    }

    if (v.step === 'gap' && v.kind === 'egg') {
      const r = v.res?.[v.egg] || { n: v.n, shell: v.shell, open: (v.shell ?? 0) <= 0 ? 1 : 0 };
      const sh = clamp(Math.round(r.shell ?? 0), 0, 100);
      const title = r.open
        ? (v.egg === me ? 'Your shell cracked!' : 'Egg cracked!')
        : (v.egg === me ? 'You survived!' : 'Egg survived!');
      const nextEgg = 1 - v.egg;
      const swap = v.turn === 0
        ? `<p class="pyswap">Next turn: <b style="${this.css(nextEgg)}" class="pyrole">${this.who(nextEgg)}</b> ${nextEgg === me ? 'are' : 'is'} the Egg!</p>`
        : `<p class="pyswap">Tallying final scores…</p>`;
      return `<h2>${title}</h2><div class="pygap" style="${this.css(v.egg)}"><div class="pybig">${r.n}<span> / ${PY.EGG.n} landings</span></div><p>${r.open ? `Cracked after ${r.n} landing${r.n === 1 ? '' : 's'}.` : `Survived all ${r.n} landings with <b>${sh}%</b> shell left!`}</p></div>${swap}<div class="row"><button class="btn" data-a="ready">ENTER: ${v.ok[me] ? 'WAITING' : 'NEXT'}</button><button class="btn alt" data-a="menu">Menu</button></div>${this.dots(v)}`;
    }

    if (v.step !== 'end') return '';

    if (v.kind === 'egg') {
      const w = v.won === me, draw = v.won < 0, W = s.pw?.egg || [0, 0];
      const cols = [0, 1].map((i) => {
        const r = v.res?.[i] || { n: 0, shell: 0, open: 1 };
        const sh = clamp(Math.round(r.shell ?? 0), 0, 100);
        return `<div style="${this.css(i)}" class="${v.won === i ? 'win' : ''}">${this.who(i)}<b>${r.n}/${PY.EGG.n}</b><small>${r.open ? 'Cracked!' : `${sh}% shell left`}</small></div>`;
      }).join('');
      return `<h2>${draw ? 'A draw!' : w ? 'You win!' : 'Your brother wins!'}</h2><div class="pyend">${cols}</div><p>Matches won: you ${W[me]}, your brother ${W[1 - me]}.</p><div class="row"><button class="btn" data-a="partyagain">ENTER: ${v.ok[me] ? 'not yet' : 'play again'}</button><button class="btn alt" data-a="menu">Menu</button></div>${this.dots(v)}`;
    }

    const best = s.pw?.five || v.n;
    const isNew = v.n > (v.was || 0) && v.n > 0;
    const whyText = FIVE_WHY[v.why] || '';
    return `<h2>${isNew ? 'New best chain!' : v.n >= 5 ? 'Great teamwork!' : 'Chain over!'}</h2><div class="pyfiveend"><div class="pyscore"><b>${v.n}</b><span>high five${v.n === 1 ? '' : 's'}</span></div><div class="pystats"><div>Best chain<b>${best}</b></div><div>Highest five<b>${(v.top || 0).toFixed(1)} m</b></div></div></div>${whyText ? `<p class="pywhy">${whyText}</p>` : ''}<div class="row"><button class="btn" data-a="partyagain">ENTER: ${v.ok[me] ? 'not yet' : 'play again'}</button><button class="btn alt" data-a="menu">Menu</button></div>${this.dots(v)}`;
  }

  card(s) {
    if (!PY.on(s)) return ['', '', '', ''];
    const v = s.party;
    if (v.kind === 'egg') {
      const isEgg = v.egg === this.me;
      const sh = clamp(Math.round(v.shell ?? 100), 0, 100);
      const line = v.step !== 'play'
        ? '<b>Get ready!</b>'
        : isEgg
          ? `<b class="pyrole" style="${this.css(this.me)}">You are the Egg!</b><br>Hold <b>S</b>! Tap <b>SPACE</b> when he lands!`
          : `<b class="pyrole" style="${this.css(this.me)}">You are the Jumper!</b><br>Jump high &amp; do tricks to crack the egg!`;
      const pips = `
        <div class="pyrow"><span>Landings</span><b>${v.n}/${PY.EGG.n}</b></div>
        <div class="pypips">${Array.from({ length: PY.EGG.n }, (_, k) => `<u class="${k < v.n ? 'on' : ''}"></u>`).join('')}</div>
        <div class="pyrow"><span>Shell</span><b>${sh}%</b></div>
        <div class="pybar ${sh <= 30 ? 'low' : ''}"><i style="width:${sh}%"></i></div>
      `;
      return [PY.KINDS.egg.name, line, pips, ''];
    }
    const j = PY.job(v.n);
    const left = clamp(PY.FIVE.lives - (v.miss || 0), 0, PY.FIVE.lives);
    const line = v.step === 'play' ? `<b>${j.line}</b>` : '<b>Get ready!</b>';
    const pips = `
      <div class="pyrow"><span>Chain</span><b>${v.n}</b></div>
      <div class="pyrow"><span>Lives</span><span class="pyhearts">${'&#9829;'.repeat(left)}<u>${'&#9829;'.repeat(PY.FIVE.lives - left)}</u></span></div>
    `;
    return [PY.KINDS.five.name, line, pips, ''];
  }

  // ------------------------------------------------------------ per-frame update
  frame(dt, s) {
    this.t += dt || 0;
    const cam = this.cam?.();
    if (!PY.on(s)) {
      if (this.kind) {
        this.clear();
        this.kind = '';
        if (cam) cam.focus = null;
      }
      return;
    }
    const v = s.party;
    if (this.kind && this.kind !== v.kind) this.clear();
    this.kind = v.kind;

    const focus = v.step === 'end' && v.kind === 'egg' && v.won >= 0 ? v.won : null;
    if (cam && this.focus !== focus) {
      this.focus = focus;
      cam.focus = focus;
    }

    this.drainFx(v);
    if (v.kind === 'egg') this.eggFrame(dt, v);
    else this.fiveFrame(dt, v);
  }

  set(id, h) {
    if (this.was[id] === h) return false;
    this.was[id] = h;
    const e = this.q?.(id);
    if (e) e.innerHTML = h;
    return true;
  }

  show(id, on) {
    const e = this.q?.(id);
    if (e && e.hidden === on) e.hidden = !on;
  }

  // ------------------------------------------------------------ local FX queue
  drainFx(v) {
    const fx = this.floor?.party?.fx;
    if (!fx?.length) return;
    const list = fx.splice(0);
    const snd = (n, vol = .55, rate = 1) => this.sound?.play(n, { vol, rate });
    const pos = this.views?.()?.[this.me]?.com?.clone?.();
    const popMe = (text, col, size = 30) => {
      if (!pos || !this.st?.pop) return;
      const p = pos.clone();
      p.y += .78;
      this.st.pop(text, p, { col, size: size * (this.hz?.() || 1), sec: 1.1 });
    };

    for (const [k, d] of list) {
      if (v.kind === 'egg') {
        if (k === 'hold') {
          snd('tick', .28, 1.2);
        } else if (k === 'loose') {
          popMe('HOLD S!', '#ff8a7a', 30);
          snd('li_puff', .45, .85);
        } else if (k === 'tired') {
          popMe('TIRED!', '#ffb59a', 26);
          snd('li_puff', .38, .7);
        } else if (k === 'squeeze') {
          this.sqPulse = 1;
          snd('sheet_snap', .38, 1.22);
        } else if (k === 'early') {
          popMe('EARLY!', '#ffd23f', 30);
          snd('li_puff', .4, .95);
        } else if (k === 'thump') {
          this.crackWobble = Math.max(this.crackWobble, clamp((d.v || 3) / 7, .35, .85));
          snd('li_knock', clamp(.38 + (d.v || 3) * .05, .38, .75));
          snd('tramp_mid', .32);
        } else if (k === 'hit') {
          this.localHitT = Date.now();
          if (d.open) {
            if (!this.hatched) this.explodeEgg(this.me);
            snd('wood_break', .8, .95);
            snd('crunch_3', .75);
            this.st?.shake?.(.42);
            this.st?.hitstop?.(.07);
          } else if (d.miss) {
            popMe('DODGED!', '#7dff8a', 32);
            snd('li_boing', .45, 1.15);
          } else {
            this.crackWobble = Math.min(1, this.crackWobble + clamp((d.d || 4) / 14, .4, 1));
            this.eggChips(this.me, d.d || 5);
            if (d.name) {
              popMe(`${d.name}! -${d.d}%`, '#ffd23f', 36);
              snd('crunch_2', .65);
              snd('score_ding', .45, 1.15);
              this.st?.shake?.(.22);
            } else if (d.dbl) {
              popMe(`DOUBLE! -${d.d}%`, '#ff8a5a', 38);
              snd('tramp_double', .65);
              snd('crunch_3', .62);
              this.st?.shake?.(.28);
            } else if (d.q >= .82) {
              popMe(`TIGHT! -${d.d}%`, '#7dff8a', 32);
              snd('pass_perfect', .55, 1.12);
              snd('crunch_1', .32);
            } else if (d.d >= 12) {
              popMe(`CRACK! -${d.d}%`, '#ff8a7a', 36);
              snd('crunch_2', .65);
              this.st?.shake?.(.22);
            } else if (d.d > 0) {
              popMe(`-${d.d}%`, '#ffe08a', 30);
              snd('crunch_1', .48);
            }
          }
        } else if (k === 'free') {
          this.openEggSafe(this.me);
          popMe('SAFE!', '#7dff8a', 36);
          snd('li_boing', .55, 1.15);
        }
      } else {
        if (k === 'slap') {
          snd('sheet_snap', .5, 1.06);
          const ch = this.views?.()?.[this.me]?.S?.p?.chest;
          if (ch && this.st?.parts) {
            this.st.parts.burst({ pos: ch, n: 8, shape: 'spark', col: ['#fff', '#ffd23f'], size: .07, speed: 2, up: 1.5, life: .35, grav: 4, spread: .08 });
          }
        } else if (k === 'ground') {
          popMe('JUMP FIRST!', '#ffd23f', 28);
          snd('mat_flop', .38, 1.15);
        } else if (k === 'catch') {
          const perf = Math.abs(d.dt || 0) < .07;
          popMe(perf ? 'PERFECT CATCH!' : 'CAUGHT!', '#7dff8a', 34);
          snd(perf ? 'pass_perfect' : 'li_nice', .65, 1.15);
          snd('caught', .55);
        } else if (k === 'drop') {
          popMe('DROPPED!', '#ff8a7a', 34);
          snd('mat_flop', .55, .9);
          snd('squash', .42);
        }
      }
    }
  }

  // ------------------------------------------------------------ Crack the Egg 3D & HUD
  ensureEgg() {
    if (this.eggMesh || !this.THREE || !this.st?.scene) return;
    const THREE = this.THREE;
    // Stylized egg geometry: slightly wider bottom, gently tapered top
    const geo = new THREE.SphereGeometry(.56, 32, 24);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const ny = y / .56; // -1..1
      const taper = 1 - .13 * ny;
      pos.setXYZ(i, x * .95 * taper, y * 1.18, z * .95 * taper);
    }
    geo.computeVertexNormals();

    let mat;
    if (typeof document !== 'undefined') {
      const c = this.eggCanvas = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      this.eggCtx = c.getContext('2d');
      const tex = this.eggTex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: .22,
        metalness: .04,
        emissive: new THREE.Color('#000000'),
        emissiveIntensity: 0,
      });
    } else {
      mat = new THREE.MeshStandardMaterial({ color: '#fff6e2', roughness: .22, metalness: .04 });
    }
    const m = this.eggMesh = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    m.visible = false;
    this.st.scene.add(m);
  }

  paintEgg(shell, teamIdx) {
    const sh = clamp(Math.round(shell), 0, 100);
    if (sh === this.shellDrawn && teamIdx === this.eggTeam) return;
    this.shellDrawn = sh;
    this.eggTeam = teamIdx;
    const g = this.eggCtx;
    if (!g) return;
    const W = 512, H = 256;

    // Glossy cream shell gradient
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#fffdf7');
    grd.addColorStop(.55, '#fff4dc');
    grd.addColorStop(1, '#ecd9b5');
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);

    // Subtle organic speckles
    g.fillStyle = 'rgba(170,130,85,0.10)';
    for (let i = 0; i < 65; i++) {
      const sx = ((i * 79 + 17) % W), sy = ((i * 53 + 29) % H), sr = 1.2 + (i % 3) * .8;
      g.beginPath();
      g.arc(sx, sy, sr, 0, PI * 2);
      g.fill();
    }

    // Subtle team-colored decorative stripe around the middle
    const tc = this.team?.[teamIdx]?.css || '#ff8a1f';
    g.save();
    g.globalAlpha = .34;
    g.fillStyle = tc;
    g.fillRect(0, H * .44, W, H * .12);
    g.globalAlpha = .55;
    g.fillRect(0, H * .42, W, 3);
    g.fillRect(0, H * .56, W, 3);
    // Zigzag accents inside stripe
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2.5;
    g.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = H * (.47 + ((x / 16) % 2) * .06);
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    g.restore();

    // Progressive cracks as shell drops (100 -> 0)
    const dmg = clamp((100 - sh) / 100, 0, 1);
    if (dmg > .04) {
      const drawPoly = (pts, frac, w, stroke, dx = 0, dy = 0) => {
        if (frac <= 0 || pts.length < 2) return;
        const total = pts.length - 1;
        const segs = frac * total;
        g.beginPath();
        g.moveTo(pts[0][0] * W + dx, pts[0][1] * H + dy);
        for (let i = 0; i < total; i++) {
          const f = clamp(segs - i, 0, 1);
          if (f <= 0) break;
          const a = pts[i], b = pts[i + 1];
          g.lineTo((a[0] + (b[0] - a[0]) * f) * W + dx, (a[1] + (b[1] - a[1]) * f) * H + dy);
        }
        g.strokeStyle = stroke;
        g.lineWidth = w;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.stroke();
      };

      for (const cr of CRACKS) {
        if (dmg < cr.at) continue;
        const prog = clamp((dmg - cr.at) / .24, 0, 1);
        const w = 2.2 + dmg * 3.8;
        // Pale bevel highlight
        drawPoly(cr.pts, prog, w + 1.4, 'rgba(255,255,255,0.65)', 1.2, 1.2);
        // Dark fracture line
        drawPoly(cr.pts, prog, w, '#3b2110');
        // Warm inner glow peeking out when near hatching
        if (dmg > .65) drawPoly(cr.pts, prog, Math.max(1.2, w * .38), '#ffd23f');

        // Sub-branches
        const bProg = clamp((dmg - cr.at - .08) / .22, 0, 1);
        if (bProg > 0 && cr.br) {
          for (const br of cr.br) {
            drawPoly(br, bProg, w * .72 + 1, 'rgba(255,255,255,0.5)', 1, 1);
            drawPoly(br, bProg, w * .68, '#4a2b16');
          }
        }

        // Chipped triangular gaps at heavy damage
        if (dmg > .58 && prog > .6) {
          const p = cr.pts[1];
          g.fillStyle = dmg > .78 ? '#ffd23f' : '#2a1609';
          g.beginPath();
          g.moveTo(p[0] * W - 5, p[1] * H - 2);
          g.lineTo(p[0] * W + 6, p[1] * H - 4);
          g.lineTo(p[0] * W + 1, p[1] * H + 6);
          g.closePath();
          g.fill();
        }
      }
    }

    if (this.eggTex) this.eggTex.needsUpdate = true;
  }

  eggChips(who, dmg) {
    const ev = this.views?.()?.[who];
    if (!ev || !this.st?.parts) return;
    const n = clamp(Math.round(4 + dmg * .7), 5, 18);
    this.st.parts.burst({
      pos: ev.com,
      n,
      shape: 'chip',
      col: ['#fff7e6', '#eed7b0', '#ffffff'],
      size: .09,
      speed: 3.2,
      up: 2.8,
      life: .85,
      grav: 14,
      floor: BEDY,
      spread: .28,
    });
  }

  explodeEgg(who) {
    this.hatched = true;
    if (this.eggMesh) this.eggMesh.visible = false;
    const ev = this.views?.()?.[who];
    if (!ev || !this.st) return;
    const p = ev.com.clone();
    this.st.parts?.burst({
      pos: p,
      n: 44,
      shape: 'chip',
      col: ['#fff8eb', '#f3dfb9', '#ffffff', this.team?.[who]?.css || '#ffd23f'],
      size: .15,
      speed: 5.2,
      up: 4.8,
      life: 1.4,
      grav: 14,
      floor: BEDY,
      spread: .32,
    });
    this.st.parts?.burst({
      pos: p,
      n: 30,
      shape: 'spark',
      col: ['#ffd23f', '#fff3a8', '#ffffff'],
      size: .13,
      speed: 4.4,
      up: 5.2,
      life: .95,
      grav: 7,
      spread: .25,
    });
    this.st.parts?.burst({
      pos: p,
      n: 12,
      shape: 'smoke',
      col: ['#fff7e8', '#eee2cc'],
      size: .22,
      speed: 2.1,
      up: 1.4,
      life: .6,
      grav: 1,
      drag: 3,
      spread: .2,
    });
    this.st.ring?.(p, '#ffd23f', 2.6, .48, false);
  }

  openEggSafe(who) {
    if (this.hatched) return;
    this.hatched = true;
    if (this.eggMesh) this.eggMesh.visible = false;
    const ev = this.views?.()?.[who];
    if (!ev || !this.st) return;
    const p = ev.com.clone();
    this.st.parts?.burst({
      pos: p,
      n: 26,
      shape: 'spark',
      col: ['#7dff8a', '#ffd23f', '#ffffff'],
      size: .11,
      speed: 3.6,
      up: 4.4,
      life: .9,
      grav: 6,
      spread: .25,
    });
    this.st.ring?.(p, '#7dff8a', 2.2, .45, false);
  }

  eggFrame(dt, v) {
    this.ensureEgg();
    this.hideFiveMeshes();

    const F = this.floor, L = F?.party;
    if (v.turn !== this.eggTurn && v.step === 'play') {
      this.eggTurn = v.turn;
      this.hatched = false;
      this.shellDrawn = -1;
    }

    const localShell = L?.role === 'egg' ? L.shell : v.shell;
    const sh = clamp(Math.round(localShell ?? 100), 0, 100);
    const live = v.step === 'play' || v.step === 'gap';
    this.show('#pyTop', live);
    if (live) {
      const isEgg = v.egg === this.me;
      this.set('#pyTop', `<span class="pybadge" style="${this.css(this.me)}">${isEgg ? 'EGG' : 'JUMPER'}</span><span class="pyshell"><small>SHELL</small><span class="pytbar ${sh <= 30 ? 'low' : ''}"><i style="width:${sh}%"></i></span><b>${sh}%</b></span><span class="pycnt"><small>LANDINGS</small><b>${v.n}/${PY.EGG.n}</b></span>`);
    }

    // 3D Eggshell around the curled egg gymnast
    const open = this.hatched || (L?.role === 'egg' && L.open) || sh <= 0;
    const showShell = v.step === 'play' && !open;
    const ev = this.views?.()?.[v.egg];
    if (this.eggMesh) {
      this.eggMesh.visible = !!(showShell && ev);
      if (this.eggMesh.visible) {
        this.paintEgg(sh, v.egg);
        this.crackWobble *= Math.exp(-dt * 8.5);
        this.sqPulse *= Math.exp(-dt * 13);

        this.eggMesh.position.copy(ev.com);
        if (ev.S?.q?.pelvis) this.eggMesh.quaternion.copy(ev.S.q.pelvis);

        const wob = this.crackWobble;
        const jx = wob > .01 ? Math.sin(this.t * 48) * .13 * wob : 0;
        const jy = wob > .01 ? -Math.sin(this.t * 48) * .10 * wob : 0;
        const sq = this.sqPulse * .09;
        this.eggMesh.scale.set(1 + jx - sq, 1 + jy - sq, 1 + jx - sq);

        const mat = this.eggMesh.material;
        if (mat?.emissive) {
          if (wob > .15) {
            mat.emissive.set('#ff8844');
            mat.emissiveIntensity = wob * .55;
          } else if (this.sqPulse > .1) {
            mat.emissive.set('#7dff8a');
            mat.emissiveIntensity = this.sqPulse * .4;
          } else if (L?.role === 'egg' && !L.held) {
            mat.emissive.set('#ff4444');
            mat.emissiveIntensity = .2 + .18 * Math.sin(this.t * 14);
          } else {
            mat.emissiveIntensity = 0;
          }
        }
      }
    }

    // Closing timing ring (#pyRing) for the Egg player
    const ring = this.q?.('#pyRing');
    if (!ring) return;
    if (v.step !== 'play' || v.egg !== this.me || L?.role !== 'egg' || L.open || !ev || !this.st?.toScreen) {
      ring.hidden = true;
      return;
    }

    const d = PY.due(F);
    const scr = this.st.toScreen(ev.com);
    if (scr.behind) {
      ring.hidden = true;
      return;
    }

    const loose = !L.held;
    if (d !== null && d > -.06 && d < .88) {
      ring.hidden = false;
      ring.style.transform = `translate(${scr.x.toFixed(1)}px,${scr.y.toFixed(1)}px)`;
      const inWin = d <= PY.EGG.win;
      ring.classList.toggle('now', inWin && !loose);
      ring.classList.toggle('warn', loose);
      const scale = 1 + clamp(d / .72, 0, 1.45);
      const out = ring.querySelector('.pyout');
      const lbl = ring.querySelector('.pylbl');
      if (out) {
        out.style.display = '';
        out.style.transform = `scale(${scale.toFixed(3)})`;
      }
      if (lbl) {
        lbl.textContent = loose ? 'HOLD S!' : inWin ? 'PRESS SPACE!' : d < .34 ? 'READY...' : 'HOLD S';
      }
    } else if (loose) {
      ring.hidden = false;
      ring.style.transform = `translate(${scr.x.toFixed(1)}px,${scr.y.toFixed(1)}px)`;
      ring.classList.remove('now');
      ring.classList.add('warn');
      const out = ring.querySelector('.pyout');
      const lbl = ring.querySelector('.pylbl');
      if (out) out.style.display = 'none';
      if (lbl) lbl.textContent = 'HOLD S!';
    } else {
      ring.hidden = true;
    }
  }

  // ------------------------------------------------------------ High Five 3D & HUD
  ensureFive() {
    if (!this.THREE || !this.st?.scene) return;
    const THREE = this.THREE;

    if (!this.lineGroup) {
      const g = this.lineGroup = new THREE.Group();
      const coreGeo = new THREE.CylinderGeometry(.024, .024, 4.4, 12);
      coreGeo.rotateZ(PI / 2);
      const coreMat = new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: .95 });
      const core = this.lineCore = new THREE.Mesh(coreGeo, coreMat);

      const haloGeo = new THREE.CylinderGeometry(.065, .065, 4.4, 12);
      haloGeo.rotateZ(PI / 2);
      const haloMat = new THREE.MeshBasicMaterial({
        color: '#ffd23f',
        transparent: true,
        opacity: .26,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const halo = this.lineHalo = new THREE.Mesh(haloGeo, haloMat);

      const capGeo = new THREE.OctahedronGeometry(.095);
      const capL = new THREE.Mesh(capGeo, coreMat);
      capL.position.x = -2.22;
      const capR = new THREE.Mesh(capGeo, coreMat);
      capR.position.x = 2.22;

      g.add(core, halo, capL, capR);
      g.visible = false;
      this.st.scene.add(g);
    }

    if (!this.hats) {
      this.hats = [0, 1].map((i) => {
        const g = new THREE.Group();
        const cMain = this.team?.[i]?.css || (i ? '#35a7ff' : '#ff8a1f');
        const cDeep = this.team?.[i]?.main || cMain;
        const brimMat = new THREE.MeshStandardMaterial({ color: cMain, roughness: .35, metalness: .08 });
        const crownMat = new THREE.MeshStandardMaterial({ color: cDeep, roughness: .38, metalness: .05 });
        const bandMat = new THREE.MeshStandardMaterial({ color: '#ffd23f', roughness: .3, metalness: .2 });

        const brim = new THREE.Mesh(new THREE.CylinderGeometry(.25, .27, .034, 24), brimMat);
        brim.castShadow = true;
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(.125, .17, .23, 20), crownMat);
        crown.position.y = .125;
        crown.castShadow = true;
        const band = new THREE.Mesh(new THREE.CylinderGeometry(.174, .174, .048, 20), bandMat);
        band.position.y = .042;
        const pom = new THREE.Mesh(new THREE.SphereGeometry(.044, 12, 8), bandMat);
        pom.position.y = .26;

        g.add(brim, crown, band, pom);
        g.visible = false;
        this.st.scene.add(g);
        return g;
      });
    }
  }

  headTop(view) {
    if (!view || !this.THREE) return null;
    const hp = view.S?.p?.head;
    if (!hp) return view.com?.clone?.().add(new this.THREE.Vector3(0, .55, 0)) || null;
    const off = new this.THREE.Vector3(0, .32, 0);
    if (view.S?.q?.head) off.applyQuaternion(view.S.q.head);
    return hp.clone().add(off);
  }

  startHatToss() {
    const vs = this.views?.();
    const t = PY.clock(this.floor, this.session.now());
    this.hatCaught = false;
    this.hatToss = {
      t,
      from: [
        this.headTop(vs?.[0]) || (this.THREE ? new this.THREE.Vector3(-.5, 2.8, 0) : null),
        this.headTop(vs?.[1]) || (this.THREE ? new this.THREE.Vector3(.5, 2.8, 0) : null),
      ],
    };
  }

  fiveBurst(g = 2) {
    const vs = this.views?.();
    if (!vs?.[0] || !vs?.[1] || !this.st || !this.THREE) return;
    const a = vs[0].S?.p?.chest || vs[0].com;
    const b = vs[1].S?.p?.chest || vs[1].com;
    const mid = new this.THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 + .28, (a.z + b.z) / 2 + .1);
    this.st.ring?.(mid, '#ffd23f', 1.7 + g * .45, .45, false);
    if (g >= 3) this.st.ring?.(mid, '#ffffff', 1.25, .32, false);
    this.st.parts?.burst({
      pos: mid,
      n: 18 + g * 10,
      shape: 'spark',
      col: ['#ffd23f', '#ffffff', this.team?.[0]?.css || '#ff8a1f', this.team?.[1]?.css || '#35a7ff'],
      size: .12,
      speed: 3.6 + g * .8,
      up: 2.2,
      life: .68,
      grav: 6,
      spread: .12,
    });
  }

  fiveFrame(dt, v) {
    this.ensureFive();
    if (this.eggMesh) this.eggMesh.visible = false;

    const F = this.floor, L = F?.party, j = PY.job(v.n);
    const left = clamp(PY.FIVE.lives - (v.miss || 0), 0, PY.FIVE.lives);
    const live = v.step === 'play';
    this.show('#pyTop', live);
    if (live) {
      const hitCls = v.miss > this.lastMiss ? 'pyhit' : '';
      const cueText = L?.hat && !L.hat.done && L.hat.mine ? 'PRESS E TO CATCH THE HAT!' : j.line;
      if (this.set('#pyTop', `<span class="pychain"><small>CHAIN</small><b>${v.n}</b></span><span class="pyhearts ${hitCls}">${'&#9829;'.repeat(left)}<u>${'&#9829;'.repeat(PY.FIVE.lives - left)}</u></span><span class="pyjob">${cueText}</span>`)) {
        this.lastMiss = v.miss || 0;
      }
    }

    const vs = this.views?.();

    // Glowing horizontal height line when j.h > 0
    if (this.lineGroup) {
      const showLine = live && j.h > 0;
      this.lineGroup.visible = showLine;
      if (showLine) {
        const targetY = STAND + j.h;
        this.lineY += (targetY - this.lineY) * (1 - Math.exp(-dt * 10));
        this.lineGroup.position.set(0, this.lineY, 0);
        const bothAbove = vs?.[0] && vs?.[1] && vs[0].com.y >= targetY - .15 && vs[1].com.y >= targetY - .15;
        const barCol = bothAbove ? '#7dff8a' : '#ffd23f';
        this.lineCore.material.color.set(barCol);
        this.lineHalo.material.color.set(barCol);
        this.lineHalo.material.opacity = (bothAbove ? .36 : .22) + .08 * Math.sin(this.t * 6);
      }
    }

    // Two team-colored party hats: worn on heads or arcing across on ptoss
    const hatActive = live && (j.hat || this.hatToss || (L?.hat && !L.hat.done));
    const nowT = PY.clock(F, this.session.now());
    if (this.hats) {
      for (const i of [0, 1]) {
        const h = this.hats[i];
        h.visible = !!(hatActive && vs?.[0] && vs?.[1]);
        if (!h.visible) continue;

        if (this.hatToss && !this.hatCaught) {
          const t0 = L?.hat ? L.hat.t : this.hatToss.t;
          const u = clamp((nowT - t0) / PY.FIVE.fly, 0, 1.3);
          const k = clamp(u, 0, 1);
          const src = this.hatToss.from[i];
          const dst = this.headTop(vs[1 - i]);
          if (src && dst) {
            h.position.lerpVectors(src, dst, k);
            h.position.y += Math.sin(k * PI) * 1.45;
            h.position.z += (i ? .2 : -.2) * Math.sin(k * PI);
            if (u > 1) h.position.y -= (u - 1) * (u - 1) * 4.5; // tumbling past if missed
            h.rotation.set(k * PI * .6, k * PI * 2, k * PI * 4 * (i ? -1 : 1));
          }
        } else {
          // Worn on head (swapped onto partner's head once caught!)
          const owner = this.hatCaught ? 1 - i : i;
          const top = this.headTop(vs[owner]);
          if (top) {
            h.position.copy(top);
            if (vs[owner].S?.q?.head) h.quaternion.copy(vs[owner].S.q.head);
          }
        }
      }
    }

    // Glowing catch ring (#pyRing) as t approaches hat.t + FIVE.fly
    const ring = this.q?.('#pyRing');
    if (!ring) return;
    const hat = L?.hat;
    if (live && hat && !hat.done && hat.mine && vs?.[this.me] && this.st?.toScreen) {
      const rem = hat.t + PY.FIVE.fly - nowT;
      if (rem > -PY.FIVE.catch && rem < PY.FIVE.fly + .15) {
        const head = this.headTop(vs[this.me]) || vs[this.me].com;
        const scr = this.st.toScreen(head);
        if (!scr.behind) {
          ring.hidden = false;
          ring.style.transform = `translate(${scr.x.toFixed(1)}px,${scr.y.toFixed(1)}px)`;
          const inWin = Math.abs(rem) <= PY.FIVE.catch;
          ring.classList.toggle('now', inWin);
          ring.classList.remove('warn');
          const scale = 1 + clamp(rem / PY.FIVE.fly, 0, 1.35);
          const out = ring.querySelector('.pyout');
          const lbl = ring.querySelector('.pylbl');
          if (out) {
            out.style.display = '';
            out.style.transform = `scale(${scale.toFixed(3)})`;
          }
          if (lbl) lbl.textContent = inWin ? 'PRESS E TO CATCH!' : 'CATCH SOON (E)';
          return;
        }
      }
    }
    ring.hidden = true;
  }

  hideFiveMeshes() {
    if (this.lineGroup) this.lineGroup.visible = false;
    this.hats?.forEach((h) => { h.visible = false; });
  }

  clear() {
    this.was = {};
    this.page = 0;
    this.focus = null;
    this.hatched = false;
    this.shellDrawn = -1;
    this.eggTeam = -1;
    this.eggTurn = -1;
    this.crackWobble = 0;
    this.sqPulse = 0;
    this.hatToss = null;
    this.hatCaught = false;
    this.lastMiss = 0;
    this.show('#pyTop', false);
    this.show('#pyRing', false);
    if (this.eggMesh) this.eggMesh.visible = false;
    this.hideFiveMeshes();
  }
}
