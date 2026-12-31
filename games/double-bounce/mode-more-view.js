// DOUBLE BOUNCE, plug-in "more": screens, HUD strip, Silly Settings panel, 3D visual effects and sound.
// Pure module importable in Node (no Three.js import, all DOM guarded). Never mutates game state.
//   new MoreView({ THREE, st, sound, me, team, names, floor, session, shout, say, arena, loadModel, views, tramps, cam, hz, confetti })
//   .on              handlers for all host events from mode-more.js (+ Copycat rule events ccnot, ccrough, cclast, ccsaved)
//   .buttons(side,s) menu buttons ('together' -> Add One + Today's List, 'against' -> '')
//   .screen(s)       panel for intro, rules, over, end ('' while play / show / watch)
//   .card(s)         [title, lineHtml, pipsHtml, pipsClass] for #card
//   .key(code)       KeyU silly drawer toggle + intro paging / Enter shortcuts
//   .frame(dt, s)    every frame (even when !MM.on(s)): routine strip, Silly Settings UI, 3D silly effects
//   .afterCam(dt, s) after cam.update: smooth camera flip for silly.flip
import { ex } from './names.js'; import * as MM from './mode-more.js'; import { LEVELS } from './ladder.js';
import { tile, HIDE, PLUS, heart, icon } from './mode-more-pics.js';

export const SFX = [
  'ui_click', 'ready', 'tick', 'score_ding', 'card_flip', 'pass_perfect',
  'merge_pop', 'alert', 'squash', 'crowd_cheer', 'crowd_clap', 'crowd_gasp',
  'crowd_ooh', 'win_small', 'win_big', 'win_epic', 'lose', 'riser',
  'letter_stamp', 'air_whistle', 'li_boing', 'li_great', 'li_nice', 'li_puff', 'li_whoosh',
];

const BEDY = 1.15;
const WORDS = ['FLOP', 'HORSE', 'BOUNCE', 'TRAMP'];
const TRIES = [[0, 'Auto'], [1, '1'], [2, '2'], [3, '3'], [5, '5']];
const MEDALS = ['No stamp', 'Bronze', 'Silver', 'Gold'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CSS = `
#mm{position:absolute;inset:0;pointer-events:none;z-index:15}#mm [hidden]{display:none!important}
#mmFx{position:fixed;inset:0;pointer-events:none;transition:opacity .35s,box-shadow .35s;opacity:0}
#mmFx.icy{opacity:1;box-shadow:inset 0 0 calc(85px*var(--z)) #7ae8ff66,inset 0 0 calc(22px*var(--z)) #dffbff55}
#mmFx.sticky{opacity:1;box-shadow:inset 0 0 calc(85px*var(--z)) #ffbe3b55,inset 0 0 calc(22px*var(--z)) #9be26a44}
#mmFx.icy.sticky{opacity:1;box-shadow:inset 0 0 calc(90px*var(--z)) #7ae8ff66,inset 0 0 calc(36px*var(--z)) #ffbe3b55}
#mmSilly{position:fixed;left:50%;top:calc(10px*var(--z));transform:translateX(-50%);z-index:26;display:flex;flex-direction:column;align-items:center;pointer-events:none}
.mmPill{pointer-events:auto;display:inline-flex;align-items:center;gap:calc(7px*var(--z));background:#1c1330e6;color:#fff7e8;border:2px solid #ffffff30;border-radius:999px;padding:calc(5px*var(--z)) calc(13px*var(--z));font:800 calc(15px*var(--z))/1.1 Outfit;cursor:pointer;box-shadow:0 6px 18px #0006;white-space:nowrap;transition:background .15s,border-color .15s}
.mmPill:hover{background:#2c1e4cf2;border-color:var(--gold)}.mmPill.has{border-color:var(--gold);background:#2a1945f2}
.mmPill kbd{font:800 calc(13px*var(--z))/1 Outfit;color:var(--ink);background:#fff7e8;border-radius:5px;padding:1px 5px}
.mmPill .mmCnt{background:var(--gold);color:var(--ink);border-radius:999px;padding:1px 7px;font:400 calc(14px*var(--z))/1.2 Bungee}
.mmPill .mmTags{display:inline-flex;gap:4px;align-items:center}.mmPill .mmTags i{font-style:normal;background:#ffffff1c;border-radius:999px;padding:2px 7px;font-size:calc(13px*var(--z));color:#ffe08a}
.mmDrawer{pointer-events:auto;margin-top:calc(7px*var(--z));width:calc(500px*var(--z));max-width:94vw;max-height:78vh;overflow:auto;background:#1c1330f7;border:2px solid #ffffff28;border-radius:calc(18px*var(--z));padding:calc(12px*var(--z)) calc(14px*var(--z));box-shadow:0 18px 46px #000a;color:#fff7e8}
.mmDHead{display:flex;align-items:center;justify-content:space-between;margin-bottom:calc(8px*var(--z))}
.mmDHead h4{margin:0;font:400 calc(20px*var(--z))/1.1 Bungee;color:var(--gold)}
.mmClose{background:#ffffff1a;color:#fff;border:0;border-radius:8px;width:calc(28px*var(--z));height:calc(28px*var(--z));font:800 calc(16px*var(--z))/1 Outfit;cursor:pointer}.mmClose:hover{background:#ffffff35}
.mmSGrid{display:grid;grid-template-columns:1fr 1fr;gap:calc(6px*var(--z))}
.mmSw{display:flex;align-items:center;gap:calc(8px*var(--z));text-align:left;background:#ffffff12;color:#fff7e8;border:2px solid #ffffff20;border-radius:calc(11px*var(--z));padding:calc(5px*var(--z)) calc(7px*var(--z));cursor:pointer;font:800 calc(14px*var(--z))/1.15 Outfit;transition:background .12s,border-color .12s}
.mmSw:hover{background:#ffffff24}.mmSw.on{background:#ffd23f24;border-color:var(--gold);box-shadow:0 0 12px #ffd23f33}
.mmSw svg{width:calc(46px*var(--z));height:calc(33px*var(--z));flex:none;border-radius:6px;display:block}
.mmSw span{display:block;min-width:0}.mmSw small{display:block;font:500 calc(12px*var(--z))/1.15 Outfit;opacity:.8;margin-top:1px}
.mmSw .mmWho{display:inline-block;margin-left:4px;padding:0 5px;border-radius:5px;font-size:calc(11px*var(--z));background:var(--c);color:#fff}
.mmDFoot{display:flex;align-items:center;gap:calc(8px*var(--z));margin-top:calc(9px*var(--z));flex-wrap:wrap}
.mmDFoot .mmSw{flex:1;min-width:calc(140px*var(--z))}.mmClr{background:#ffffff1a;color:#fff;border:2px solid #ffffff24;border-radius:10px;padding:calc(7px*var(--z)) calc(12px*var(--z));font:800 calc(14px*var(--z)) Outfit;cursor:pointer}.mmClr:hover:not(:disabled){background:#ffffff30}.mmClr:disabled{opacity:.4;cursor:default}
.mmDNote{margin:calc(7px*var(--z)) 0 0;font:500 calc(13px*var(--z))/1.2 Outfit;opacity:.72;text-align:center}
#mmStrip{position:absolute;left:50%;bottom:calc(52px*var(--z));transform:translateX(-50%);max-width:94vw;display:flex;align-items:flex-end;gap:calc(6px*var(--z));padding:calc(6px*var(--z)) calc(10px*var(--z));background:#1c1330e0;border:2px solid #ffffff22;border-radius:calc(16px*var(--z));box-shadow:0 8px 26px #0007;overflow-x:auto;scrollbar-width:none;pointer-events:auto}#mmStrip::-webkit-scrollbar{display:none}
.mmTile{position:relative;flex:none;width:calc(78px*var(--z));background:#251a3f;border:2px solid #ffffff2a;border-radius:calc(11px*var(--z));padding:calc(4px*var(--z)) calc(4px*var(--z)) calc(5px*var(--z));text-align:center;color:#fff7e8;transition:transform .18s,border-color .18s,opacity .18s}
.mmTile i{position:absolute;left:4px;top:3px;font-style:normal;font:400 calc(12px*var(--z))/1 Bungee;opacity:.7}
.mmTile em{position:absolute;right:4px;top:2px;font-style:normal;font:800 calc(13px*var(--z))/1 Outfit;color:#7dff8a}
.mmTile svg{width:calc(52px*var(--z));height:calc(52px*var(--z));display:block;margin:calc(2px*var(--z)) auto 0}
.mmTile span{display:block;font:800 calc(11px*var(--z))/1.1 Outfit;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mmTile.done{opacity:.62;border-color:#7dff8a88;background:#1d342b}.mmTile.done.sync{border-color:var(--gold);background:#3a2f18;opacity:.85}.mmTile.done.sync em{color:var(--gold)}.mmTile.done.miss{border-color:#ff6a7a88;background:#3a1d28}.mmTile.done.miss em{color:#ff6a7a}
.mmTile.now{transform:translateY(calc(-5px*var(--z))) scale(1.06);border-color:var(--gold);box-shadow:0 0 18px #ffd23f88;background:#332356;z-index:2}
.mmTile.hid{border-style:dashed;opacity:.82}.mmTile.mmAdd{border-style:dashed;border-color:#ffd23f88;background:#2a1d42}
.mmTk{display:flex;justify-content:center;gap:2px;margin-top:2px;flex-wrap:wrap}.mmTk b{font:800 calc(11px*var(--z))/1.15 Outfit;color:var(--ink);background:#fff7e8;border-radius:4px;padding:0 4px}
.mmpic svg{width:100%;display:block;border-radius:12px}.mmline{font:800 calc(20px*var(--z))/1.25 Outfit!important;margin:calc(7px*var(--z)) 0!important}.mmnum{opacity:.7;margin:2px 0!important}
.mmdots{display:flex;gap:8px;justify-content:center;margin-top:calc(9px*var(--z));font-weight:800}.mmdots i{font-style:normal;border:2px solid var(--c);border-radius:9px;padding:1px 10px;opacity:.6}.mmdots i.ok{background:var(--c);color:#fff;opacity:1}
.mmTag{flex:none;background:#ffd23f26;border:1px solid var(--gold);color:var(--gold);border-radius:999px;padding:2px 9px;font:800 calc(13px*var(--z))/1.2 Outfit;white-space:nowrap}
.mmPrev{display:flex;justify-content:center;gap:calc(5px*var(--z));margin:calc(8px*var(--z)) 0;flex-wrap:wrap}
.mmPrev .mmMini{width:calc(58px*var(--z));background:#ffffff12;border:1px solid #ffffff24;border-radius:9px;padding:3px;text-align:center}
.mmPrev .mmMini svg{width:calc(44px*var(--z));height:calc(44px*var(--z));display:block;margin:0 auto}
.mmPrev .mmMini span{display:block;font:700 calc(10px*var(--z))/1.1 Outfit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.mmRules{display:grid;gap:calc(9px*var(--z));text-align:left;margin:calc(10px*var(--z)) 0}
.mmRuleRow{background:#ffffff10;border:1px solid #ffffff1e;border-radius:12px;padding:calc(8px*var(--z)) calc(10px*var(--z))}
.mmRuleRow label{display:block;font:800 calc(13px*var(--z))/1.1 Outfit;text-transform:uppercase;letter-spacing:.6px;color:var(--gold);margin-bottom:calc(6px*var(--z))}
.mmChips{display:flex;gap:calc(5px*var(--z));flex-wrap:wrap;align-items:center}
.mmChip{font:800 calc(14px*var(--z))/1.15 Outfit;color:#fff7e8;background:#ffffff18;border:2px solid #ffffff26;border-radius:9px;padding:calc(4px*var(--z)) calc(8px*var(--z));cursor:pointer;transition:background .12s,border-color .12s}
.mmChip:hover{background:#ffffff2c}.mmChip.on{background:var(--gold);color:var(--ink);border-color:var(--gold)}
.mmWordRow{display:flex;gap:calc(6px*var(--z));margin-top:calc(6px*var(--z));align-items:center}
.mmInput{pointer-events:auto;flex:1;width:0;min-width:0;font:400 calc(17px*var(--z))/1.1 Bungee;text-transform:uppercase;letter-spacing:2px;color:#fff;background:#110a1f;border:2px solid #ffffff38;border-radius:9px;padding:calc(5px*var(--z)) calc(9px*var(--z));outline:none}
.mmInput:focus{border-color:var(--gold);box-shadow:0 0 0 3px #ffd23f33}.mmInput.bad{border-color:#ff6a7a}
.mmLetters{display:flex;justify-content:center;gap:4px;margin-top:calc(6px*var(--z))}.mmLetters i{font-style:normal;font:400 calc(20px*var(--z))/1 Bungee;color:#ff8a7a;background:#ffffff14;border-radius:6px;padding:3px 7px}
.mmRuleHint{display:block;font:500 calc(13px*var(--z))/1.2 Outfit;opacity:.75;margin-top:4px}
.mmGrid{display:flex;flex-wrap:wrap;justify-content:center;gap:calc(6px*var(--z));margin:calc(8px*var(--z)) 0;max-height:calc(180px*var(--z));overflow:auto}
.mmGrid .mmTile{width:calc(68px*var(--z))}.mmGrid .mmTile svg{width:calc(44px*var(--z));height:calc(44px*var(--z))}
.mmRec{display:inline-block;background:#7dff8a26;border:1px solid #7dff8a;color:#9be26a;border-radius:999px;padding:2px 10px;font:800 calc(14px*var(--z))/1.2 Outfit;vertical-align:middle}
.mmNote{font:500 calc(14px*var(--z))/1.2 Outfit;color:#ffd0b0;margin:4px 0!important}
.mmStats{display:grid;grid-template-columns:1fr 1fr;gap:calc(8px*var(--z));margin:calc(8px*var(--z)) 0}
.mmStats div{background:#ffffff12;border:1px solid #ffffff24;border-radius:12px;padding:calc(7px*var(--z)) calc(8px*var(--z));font:700 calc(14px*var(--z))/1.2 Outfit}
.mmStats b{display:block;font:400 calc(30px*var(--z))/1.1 Bungee;color:var(--gold)}
.mmStampCount{font:700 calc(16px*var(--z))/1.2 Outfit;color:#bfe9ff}
.mmCardBox{margin-top:calc(6px*var(--z));display:flex;flex-direction:column;gap:calc(6px*var(--z))}
.mmHearts{display:flex;gap:calc(4px*var(--z));align-items:center}.mmH svg{width:calc(24px*var(--z));height:calc(22px*var(--z));display:block}
.mmTell{display:block;margin-top:3px;color:#ffe08a;font-weight:800;font-size:calc(14px*var(--z))}
.mmKeys{display:flex;gap:4px;margin-top:4px;flex-wrap:wrap}.mmKeys kbd{font:800 calc(14px*var(--z))/1.15 Outfit;color:var(--ink);background:#fff7e8;border-radius:6px;padding:1px 7px;box-shadow:0 2px 0 #b8ae9a}
.mmChecks{display:flex;gap:6px;flex-wrap:wrap}.mmChecks i{font-style:normal;font:800 calc(14px*var(--z))/1.2 Outfit;border:2px solid var(--c);border-radius:8px;padding:2px 8px;opacity:.75}.mmChecks i.ok{background:var(--c);color:#fff;opacity:1}.mmChecks i.no{border-color:#ff6a7a;color:#ff8a7a;opacity:1}
.mmAct{display:flex;gap:6px;flex-wrap:wrap}
.mmBtn{font:800 calc(14px*var(--z))/1.15 Outfit;color:var(--ink);background:var(--gold);border:0;border-radius:8px;padding:calc(5px*var(--z)) calc(10px*var(--z));cursor:pointer;text-align:center}.mmBtn:hover{filter:brightness(1.08)}
.mmBtn.alt{background:#ffffff22;color:#fff}.mmBtn.alt.on{background:#7dff8a33;color:#9be26a;outline:2px solid #7dff8a}
`;

export class MoreView {
  constructor(ctx) {
    Object.assign(this, ctx);
    this.page = 0;
    this.sillyOpen = false;
    this.was = {};
    this.redraw = false;
    this.headBase = [null, null];
    this.scaled = [false, false];
    this.flipAng = 0;
    this.windAcc = 0;
    this.shimmerAcc = 0;
    this.lastKind = '';
    this.lastStep = '';
    this.lastStripNow = -1;

    const T = this;
    if (typeof document !== 'undefined') {
      const style = document.createElement('style');
      style.textContent = CSS;
      document.head.append(style);

      const root = this.el = document.createElement('div');
      root.id = 'mm';
      root.innerHTML = `<div id="mmFx" hidden></div><div id="mmSilly" hidden></div><div id="mmStrip" hidden></div>`;
      (document.querySelector('#hud') || document.body).append(root);
      this.q = (sel) => root.querySelector(sel);

      // Allow native focus & caret placement inside #mmWord despite main.js preventing mousedown on #screen
      document.addEventListener('mousedown', (e) => {
        if (e.target?.id === 'mmWord') e.stopPropagation();
      }, true);

      document.addEventListener('click', (e) => {
        if (e.target?.id === 'mmWord') { e.target.focus(); return; }
        const b = e.target?.closest?.('[data-mm]');
        if (b) {
          const act = b.dataset.mm;
          T.sound?.play('ui_click', { vol: .6 });
          if (act === 'back' || act === 'next' || act === 'skip') T.turn(act);
          else if (act === 'sillytog') { T.sillyOpen = !T.sillyOpen; T.was['#mmSilly'] = ''; T.redraw = true; }
          else if (act === 'sillyclose') { T.sillyOpen = false; T.was['#mmSilly'] = ''; T.redraw = true; }
          else if (act === 'hxword') T.submitWord();
          return;
        }
        if (T.sillyOpen && !e.target?.closest?.('#mmSilly')) {
          T.sillyOpen = false;
          T.was['#mmSilly'] = '';
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.target?.id === 'mmWord' && e.code === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          T.submitWord();
          e.target.blur();
        }
      }, true);
    }

    const mine = (i) => i === T.me;
    const col = (i) => T.team[i]?.css || '#fff';
    const getViews = () => (typeof T.views === 'function' ? T.views() : T.views);
    const P = (i) => getViews()?.[i]?.com?.clone?.();
    const snd = (n, v = .6, r = 1) => T.sound?.play(n, { vol: v, rate: r });
    const pop = (i, text, c, size = 32) => {
      const p = P(i);
      if (!p || !T.st?.pop) return;
      p.y += .85;
      T.st.pop(text, p, { col: c, size: size * (T.hz?.() || 1), sec: 1.3 });
    };
    const ring = (i, c, size = 2.1, sec = .45) => {
      const p = P(i);
      if (!p || !T.st?.ring) return;
      T.st.ring({ x: p.x, y: BEDY + .05, z: p.z }, c, size, sec);
    };

    this.on = {
      moremode: () => {
        T.page = 0;
        T.was = {};
        T.redraw = true;
        snd('ready', .5);
      },
      moreok: (d) => {
        snd('tick', d.on ? .5 : .25, d.on ? 1.1 : .9);
      },
      moreturn: (d) => {
        const my = mine(d.who);
        const sub = d.first || !d.n
          ? (my ? 'Do any trick to start' : 'Watch his first trick')
          : (my ? `Repeat ${d.n}, then add one` : `Watch him do ${d.n} + 1`);
        T.shout?.(my ? 'YOUR TURN' : 'HIS TURN', sub, col(d.who), 1.9);
        snd('ready', .45, my ? 1.05 : .95);
      },
      moreshow: (d) => {
        T.shout?.('TOGETHER!', `Do all ${d.n} trick${d.n === 1 ? '' : 's'} at once`, '#ffe08a', 2.0);
        snd('riser', .55);
        T.say?.('go', 2);
        T.arena?.cheer(.5);
      },
      morewatch: (d) => {
        T.shout?.('WATCH', `${d.n} trick routine`, '#8fe3ff', 1.5);
        snd('ready', .45);
      },
      moreseen: () => {
        snd('ui_click', .45);
      },
      moreout: (d) => {
        T.shout?.('TAKEN OFF', `${d.name} removed`, '#ffe08a', 1.6);
        snd('li_puff', .55);
      },
      morefree: (d) => {
        pop(d.who, 'FREE TRY', '#bfe9ff', 30);
        if (mine(d.who)) T.shout?.('NO WORRIES', 'First trick is free', '#bfe9ff', 1.4);
        snd('li_boing', .45);
      },
      morehit: (d) => {
        snd('tick', .35, 1.05 + Math.min(.4, (d.i || 0) * .05));
      },
      moregood: (d) => {
        if (T.sound?.ladder) T.sound.ladder('score_ding', d.i, { vol: mine(d.who) ? .55 : .35 });
        else snd('score_ding', mine(d.who) ? .55 : .35, 1 + Math.min(.4, d.i * .05));
        pop(d.who, `${d.i}/${d.n}`, col(d.who), 30);
        if (d.i === d.n) {
          const my = mine(d.who);
          T.shout?.(my ? 'NOW ADD ONE!' : 'HE MUST ADD ONE', my ? 'Do any new trick' : 'Watch closely', '#ffe08a', 1.7);
          snd('li_great', .45);
          T.arena?.cheer(.4);
        }
      },
      moreused: (d) => {
        pop(d.who, 'USED!', '#ffd0b0', 32);
        if (mine(d.who)) {
          T.shout?.('TRY ANOTHER', d.why === 'soon' ? `${d.name} was just used` : `${d.name} used twice already`, '#ffd0b0', 1.8);
        }
        snd('alert', .45);
      },
      moreadd: (d) => {
        T.shout?.(d.t.n.toUpperCase(), mine(d.who) ? `Added! #${d.n}` : `He added #${d.n}`, col(d.who), 2.0);
        pop(d.who, `+${d.t.n}`, '#7dff8a', 34);
        ring(d.who, col(d.who), 2.2, .45);
        snd('merge_pop', .65, 1 + Math.min(.3, d.n * .02));
        snd('crowd_clap', .4);
        T.arena?.cheer(.6);
      },
      moreheart: (d) => {
        T.shout?.('+1 HEART!', `${d.n} heart${d.n === 1 ? '' : 's'} left`, '#ff7a8a', 1.9);
        snd('win_small', .55);
        T.arena?.cheer(.6);
      },
      moreoops: (d) => {
        const why = d.why === 'fell' ? 'Fell' : d.why === 'missed' ? 'Missed landing' : d.name ? `Did ${d.name}` : 'Wrong trick';
        const sub = `${why}${d.want ? ` · Wanted: ${d.want}` : ''}${d.left > 0 ? ` · ${d.left} left` : ''}`;
        pop(d.who, '-1 ♥', '#ff6a7a', 38);
        T.shout?.(mine(d.who) ? 'OOPS! -1 ♥' : 'HE MISSED! -1 ♥', sub, '#ff7a8a', 2.1);
        snd('squash', .55);
        snd('crowd_ooh', .45);
        T.st?.shake(mine(d.who) ? .28 : .14);
        T.arena?.gasp();
      },
      moreover: (d) => {
        const title = d.why === 'all' ? 'FULL ROUTINE!' : d.rec ? 'NEW RECORD!' : 'ROUTINE DONE!';
        T.shout?.(title, `${d.n} trick${d.n === 1 ? '' : 's'} built`, '#ffe08a', 2.2);
        snd(d.rec || d.why === 'all' ? 'win_big' : 'win_small', .6);
        snd('crowd_cheer', .5);
        T.arena?.cheer(.9);
        if (d.rec || d.why === 'all') T.confetti?.();
      },
      moreland: (d) => {
        snd('tick', .35, 1.15);
        pop(d.who, 'NICE!', col(d.who), 28);
      },
      morebad: (d) => {
        snd('squash', .35);
        snd('crowd_ooh', .35);
        pop(d.who, d.re ? 'RETRY!' : 'MISS!', '#ff8a7a', 30);
        if (mine(d.who)) {
          const why = d.why === 'fell' ? 'Fell' : d.why === 'other' && d.name ? `Did ${d.name}` : 'Land on feet';
          T.shout?.(d.re ? 'TRY AGAIN' : 'MISSED', why, '#ff9a8a', 1.5);
        }
      },
      moreboth: (d) => {
        if (d.tog) {
          T.shout?.('TOGETHER!', `${d.i} of ${d.n}`, '#ffe08a', 1.5);
          snd('pass_perfect', .65);
          snd('crowd_clap', .45);
          T.arena?.cheer(.8);
          T.say?.('sync', 1);
          ring(0, '#ffe08a', 2.2, .45);
          ring(1, '#ffe08a', 2.2, .45);
        } else if (d.ok) {
          T.shout?.('BOTH!', `${d.i} of ${d.n}`, '#9be26a', 1.3);
          if (T.sound?.ladder) T.sound.ladder('score_ding', d.i, { vol: .55 });
          else snd('score_ding', .55);
          T.arena?.cheer(.4);
        } else {
          snd('crowd_ooh', .3);
        }
      },
      moreend: (d) => {
        if (d.kind === 'day') {
          const m = d.medal || 0;
          snd(['lose', 'win_small', 'win_big', 'win_epic'][m], .65);
          if (m) {
            snd('crowd_cheer', .6);
            T.arena?.cheer(1);
            T.arena?.wave?.();
            T.confetti?.();
            T.say?.('win', 2);
          } else {
            T.arena?.gasp();
            T.say?.('lose', 2);
          }
        } else {
          snd(d.n > 0 && d.tog >= Math.ceil(d.n / 2) ? 'win_epic' : 'win_big', .65);
          snd('crowd_cheer', .6);
          T.arena?.cheer(1);
          T.arena?.wave?.();
          T.confetti?.();
          T.say?.('win', 2);
        }
      },
      morerule: () => {
        snd('card_flip', .45, 1.15);
      },
      morecopy: () => {
        snd('ready', .6);
      },
      moresilly: (d) => {
        T.was['#mmSilly'] = '';
        if (d.id === 'none') {
          T.shout?.('SILLY OFF', 'Back to normal', '#bfe9ff', 1.2);
          snd('li_puff', .5);
          return;
        }
        if (d.id === 'auto') {
          T.shout?.(d.on ? 'SURPRISE ON!' : 'SURPRISE OFF', d.on ? 'Switches change as you jump' : '', '#d99bff', 1.5);
          snd(d.on ? 'riser' : 'li_puff', .5);
          return;
        }
        const sw = MM.SILLY.find((x) => x.id === d.id);
        const title = `${(sw?.name || d.id).toUpperCase()}${d.on ? '!' : ' OFF'}`;
        let sub = sw?.line || '';
        if (d.auto) sub = 'Surprise switch!';
        else if (d.on && (d.id === 'tiny' || d.id === 'huge')) sub = d.on - 1 === T.me ? 'On you!' : 'On your brother!';
        T.shout?.(title, sub, d.on ? '#ffe08a' : '#cfd6e6', 1.5);
        snd(d.on ? 'li_boing' : 'li_puff', .55, d.on ? 1.05 : .9);
      },
      moregust: (d) => {
        snd('air_whistle', .42, .9 + Math.abs(d.v || 1) * .25);
        T.spawnWind(d.v || 1, 14);
      },
      // Copycat rule events emitted by mode-more.js
      ccnot: (d) => {
        snd('alert', .45);
        pop(d.who, 'FLIP ONLY!', '#ffd0b0', 30);
        if (mine(d.who)) T.shout?.('SOMERSAULTS ONLY', `${d.name} does not count`, '#ffd0b0', 1.7);
      },
      ccrough: (d) => {
        snd('squash', .5);
        snd('crowd_ooh', .4);
        pop(d.who, 'TOO ROUGH!', '#ff9a8a', 32);
        if (mine(d.who)) T.shout?.('NOT CLEAN ENOUGH', `Shape ${(d.x || 0).toFixed(1)} · need ${Math.max(0, (d.need || 0) - .05).toFixed(1)}`, '#ff9a8a', 1.9);
      },
      cclast: (d) => {
        snd('riser', .65);
        snd('alert', .5);
        T.shout?.('LAST CHANCE!', mine(d.who) ? 'Set one trick to stay in!' : 'He gets one last trick!', '#ffe08a', 2.4);
        T.arena?.gasp();
      },
      ccsaved: (d) => {
        snd('win_big', .6);
        snd('crowd_cheer', .55);
        snd('letter_stamp', .5, 1.3);
        T.shout?.('SAVED!', mine(d.who) ? 'You get a letter back!' : 'He gets a letter back!', '#7dff8a', 2.3);
        T.arena?.cheer(.9);
      },
    };
  }

  who(i) { return i === this.me ? 'You' : 'Your brother'; }
  css(i) { return `--c:${this.team[i]?.css || '#fff'}`; }
  dots(ok) { return `<span class="mmdots">${[0, 1].map((i) => `<i style="${this.css(i)}" class="${ok?.[i] ? 'ok' : ''}">${this.who(i)}</i>`).join('')}</span>`; }

  submitWord() {
    if (typeof document === 'undefined') return;
    const inp = document.querySelector('#mmWord');
    if (!inp) return;
    const clean = MM.tidyWord(inp.value);
    if (clean.length < 3) {
      inp.classList.add('bad');
      this.sound?.play('alert', { vol: .4 });
      setTimeout(() => inp.classList.remove('bad'), 450);
      return;
    }
    this.session.act({ a: 'hx', k: 'word', v: clean });
  }

  buttons(side, s) {
    if (side !== 'together') return '';
    const best = s?.more?.best?.n || 0;
    const stamp = s?.more?.stamps?.[MM.today()] || 0;
    return (
      `<button class="go" data-a="add"><span>${MM.KINDS.add.name}<small>${MM.KINDS.add.line}</small></span>${best ? `<span class="mmTag">Best ${best}</span>` : ''}</button>` +
      `<button class="go" data-a="day"><span>${MM.KINDS.day.name}<small>${MM.KINDS.day.line}</small></span>${stamp ? `<span class="medal s m${stamp}">${stamp}</span>` : ''}</button>`
    );
  }

  turn(k) {
    const s = this.session.s;
    if (!MM.on(s) || s.more.g.step !== 'intro') return false;
    const n = MM.pages(s.more.g.kind).length;
    if (k === 'back') this.page = Math.max(0, this.page - 1);
    else if (k === 'skip') { this.page = n - 1; if (!s.more.g.ok[this.me]) this.session.act({ a: 'ready' }); }
    else if (this.page < n - 1) this.page++;
    else this.session.act({ a: 'ready' });
    this.redraw = true;
    return true;
  }

  key(code) {
    const s = this.session.s;
    if (code === 'KeyU' && MM.silliable(s)) {
      this.sillyOpen = !this.sillyOpen;
      this.was['#mmSilly'] = '';
      this.redraw = true;
      return true;
    }
    if (code === 'Escape' && this.sillyOpen) {
      this.sillyOpen = false;
      this.was['#mmSilly'] = '';
      this.redraw = true;
      return true;
    }
    if (!MM.on(s)) return false;
    const g = s.more.g;
    if (g.step === 'intro') {
      if (code === 'Enter') return this.turn('next');
      if (code === 'ArrowRight') return this.page < MM.pages(g.kind).length - 1 && this.turn('next');
      if (code === 'ArrowLeft') return this.turn('back');
      return false;
    }
    if (code === 'Enter') {
      if (g.step === 'rules' || g.step === 'over' || g.step === 'watch') {
        this.session.act({ a: 'ready' });
        return true;
      }
      if (g.step === 'end') {
        this.session.act({ a: 'moreagain' });
        return true;
      }
    }
    return false;
  }

  screen(s) {
    if (!MM.on(s)) return '';
    const m = s.more, g = m.g, me = this.me;

    if (g.step === 'intro') {
      const L = MM.pages(g.kind), n = L.length, i = Math.min(this.page, n - 1);
      const title = MM.KINDS[g.kind]?.name || 'Add One';
      let extra = '';
      if (g.kind === 'day') {
        const st = MM.stampOf(m, g.day, g.lv);
        extra = `<p class="mmStampCount">${esc(g.day || MM.today())}${st ? ` · Today: <b>${MEDALS[st]}</b>` : ''}</p>` +
          `<div class="mmPrev">${g.list.map((t) => `<div class="mmMini">${tile(t)}<span>${esc(t.n)}</span></div>`).join('')}</div>`;
      } else if (g.kind === 'add' && MM.bestOf(m, g.lv)?.n) {
        extra = `<p class="mmStampCount">Best routine: <b>${MM.bestOf(m, g.lv).n}</b> tricks</p>`;
      }
      const watchBtn = g.kind === 'add' && MM.bestOf(m, g.lv)?.list?.length
        ? `<button class="btn alt" data-a="morewatch">Watch best routine</button>` : '';
      return `<h2>${title}</h2><div class="mmpic">${L[i].svg}</div><p class="mmline">${L[i].text}</p><p class="mmnum">${i + 1} of ${n}</p>${extra}` +
        `<div class="row">${i ? '<button class="btn alt" data-mm="back">BACK</button>' : ''}<button class="btn" data-mm="next">${i < n - 1 ? 'ENTER: NEXT' : g.ok[me] ? 'ENTER: not ready' : 'ENTER: START'}</button>${i < n - 1 && !g.ok[me] ? '<button class="btn alt" data-mm="skip">Skip</button>' : ''}${watchBtn}<button class="btn alt" data-a="menu">Menu</button></div>${this.dots(g.ok)}`;
    }

    if (g.step === 'rules') {
      const hx = m.hx || {}, w = MM.word(s);
      return `<h2>Copycat Rules</h2><div class="mmRules">` +
        `<div class="mmRuleRow"><label>Word (${w.length} letters lose)</label>` +
          `<div class="mmChips">${WORDS.map((q) => `<button class="mmChip ${w === q ? 'on' : ''}" data-a="hx" data-k="word" data-v="${q}">${q}</button>`).join('')}</div>` +
          `<div class="mmWordRow"><input id="mmWord" class="mmInput" type="text" maxlength="8" placeholder="3-8 letters" value="${esc(w)}" autocomplete="off" spellcheck="false"><button class="mmChip" data-mm="hxword">Set</button></div>` +
          `<div class="mmLetters">${[...w].map((c) => `<i>${esc(c)}</i>`).join('')}</div>` +
        `</div>` +
        `<div class="mmRuleRow"><label>Tricks &amp; Landing</label><div class="mmChips">` +
          `<button class="mmChip ${hx.only === 'som' ? 'on' : ''}" data-a="hx" data-k="only">${hx.only === 'som' ? 'Only somersaults: ON' : 'Only somersaults: OFF'}</button>` +
          `<button class="mmChip ${hx.clean ? 'on' : ''}" data-a="hx" data-k="clean">${hx.clean ? 'Must land cleaner: ON' : 'Must land cleaner: OFF'}</button>` +
        `</div></div>` +
        `<div class="mmRuleRow"><label>Tries per trick</label><div class="mmChips">` +
          TRIES.map(([v, label]) => `<button class="mmChip ${(hx.tries || 0) === v ? 'on' : ''}" data-a="hx" data-k="tries" data-v="${v}">${label}</button>`).join('') +
        `</div></div>` +
        `<div class="mmRuleRow"><label>Last chance</label><div class="mmChips">` +
          `<button class="mmChip ${hx.last ? 'on' : ''}" data-a="hx" data-k="last">${hx.last ? 'Last chance: ON' : 'Last chance: OFF'}</button>` +
        `</div><span class="mmRuleHint">Out of letters? Set one trick to win a letter back.</span></div>` +
      `</div>` +
      `<div class="row"><button class="btn" data-a="ready">${g.ok[me] ? 'ENTER: not ready' : 'ENTER: START'}</button><button class="btn alt" data-a="menu">Menu</button></div>${this.dots(g.ok)}`;
    }

    if (g.step === 'over') {
      const n = g.list.length;
      const cards = n
        ? `<div class="mmGrid">${g.list.map((t, i) => `<div class="mmTile"><i>${i + 1}</i>${tile(t)}<span>${esc(t.n)}</span></div>`).join('')}</div>`
        : `<p>No tricks were added yet.</p>`;
      return `<h2>${g.why === 'all' ? 'Full Routine!' : 'Routine Ready!'}</h2>` +
        `<p class="mmline"><b>${n}</b> trick${n === 1 ? '' : 's'}${g.rec ? ' <span class="mmRec">New record!</span>' : ''}</p>` +
        `${g.sad ? '<p class="mmNote">Silly switches were on — record not saved.</p>' : ''}` +
        `${cards}` +
        `<div class="row"><button class="btn" data-a="ready">${g.ok[me] ? 'ENTER: not yet' : n ? 'ENTER: Perform it together!' : 'ENTER: Finish'}</button>${n ? '<button class="btn alt" data-a="morewatch">Watch bots do it</button>' : ''}<button class="btn alt" data-a="menu">Menu</button></div>${this.dots(g.ok)}`;
    }

    if (g.step === 'end') {
      if (g.kind === 'add') {
        const h = g.show || { tog: 0, res: [] }, n = g.list.length;
        const done = (h.res || []).filter((x) => x > 0).length;
        const tiles = n
          ? `<div class="mmGrid">${g.list.map((t, i) => {
              const r = h.res?.[i];
              const cls = r === 2 ? 'done sync' : r === 1 ? 'done' : r === 0 ? 'done miss' : '';
              const mk = r === 2 ? '★' : r === 1 ? '✓' : r === 0 ? '✕' : '';
              return `<div class="mmTile ${cls}"><i>${i + 1}</i>${mk ? `<em>${mk}</em>` : ''}${tile(t)}<span>${esc(t.n)}</span></div>`;
            }).join('')}</div>` : '';
        return `<h2>Show Complete!</h2>` +
          `<div class="mmStats"><div><b>${done}/${n}</b>Tricks together</div><div><b>${h.tog || 0}</b>In sync</div></div>` +
          `${g.rec ? `<p><span class="mmRec">New record: ${n} tricks!</span></p>` : ''}${tiles}` +
          `<div class="row"><button class="btn" data-a="moreagain">${g.ok[me] ? 'ENTER: not yet' : 'ENTER: Play again'}</button>${n ? '<button class="btn alt" data-a="morewatch">Watch bots do it</button>' : ''}<button class="btn alt" data-a="menu">Menu</button></div>${this.dots(g.ok)}`;
      }
      if (g.kind === 'day') {
        const h = g.show || { miss: [0, 0], tog: 0 }, miss = (h.miss?.[0] || 0) + (h.miss?.[1] || 0);
        const medal = g.medal || 0, days = Object.keys(m.stamps || {}).length;
        return `<h2>${medal ? MEDALS[medal] + '!' : 'Today\'s List'}</h2>` +
          `<div class="medal m${medal}">${medal || ''}</div>` +
          `<p class="mmline">${esc(g.day || MM.today())}${medal > (g.old || 0) ? ' <span class="mmRec">Stamped!</span>' : ''}</p>` +
          `<div class="mmStats"><div><b>${miss}</b>Mistake${miss === 1 ? '' : 's'}</div><div><b>${h.tog || 0}/${g.list.length}</b>In sync</div></div>` +
          `<p class="mmStampCount">Total days stamped: <b>${days}</b></p>` +
          `<div class="row"><button class="btn" data-a="moreagain">${g.ok[me] ? 'ENTER: not yet' : 'ENTER: Try again'}</button><button class="btn alt" data-a="menu">Menu</button></div>${this.dots(g.ok)}`;
      }
    }

    return '';
  }

  card(s) {
    if (!MM.on(s)) return ['', '', '', ''];
    const g = s.more.g, me = this.me, face = this.floor?.g?.info?.face ?? 1;

    if (g.step === 'play') {
      const my = g.who === me;
      const hearts = `<div class="mmHearts">${Array.from({ length: g.max || MM.TUNE.hearts }, (_, k) => `<span class="mmH">${heart(k < g.hearts ? 1 : 0)}</span>`).join('')}</div>`;
      let stepLine = '';
      if (g.pos < g.list.length) {
        const want = g.list[g.pos], seen = MM.open(g, me, g.pos);
        stepLine = my
          ? `Do trick #${g.pos + 1}${seen ? `: <b>${esc(want.n)}</b>` : ' <b>(?)</b>'}`
          : `He must do #${g.pos + 1}${seen ? `: <b>${esc(want.n)}</b>` : ' <b>(?)</b>'}`;
        if (!my && seen && !MM.open(g, g.who, g.pos)) {
          stepLine += `<small class="mmTell">Tell him: ${esc(want.n)}!</small>`;
        }
      } else {
        stepLine = my ? '<b>Add a new ' + (g.lv > 1 ? LEVELS[g.lv].n.toUpperCase() + ' ' : '') + 'trick!</b>' : 'He must add a new trick!';
      }
      const line = `<b style="color:${this.team[g.who].css}">${my ? 'YOUR TURN' : 'HIS TURN'}</b><br>${stepLine}`;
      const btns = [];
      if (MM.canOut(g)) btns.push(`<button class="mmBtn" data-a="moreout">Take off list</button>`);
      if (g.list.length >= 2) btns.push(`<button class="mmBtn alt ${g.stop?.[me] ? 'on' : ''}" data-a="morestop">${g.stop?.[me] ? 'Waiting to finish…' : 'Finish &amp; perform'}</button>`);
      return [MM.KINDS.add.name, line, hearts + (btns.length ? `<div class="mmAct">${btns.join('')}</div>` : ''), 'mmCardBox'];
    }

    if (g.step === 'show') {
      const h = g.show || { i: 0, got: [0, 0], miss: [0, 0] };
      const idx = Math.min(h.i, Math.max(0, g.list.length - 1));
      const cur = g.list[idx];
      const ks = cur ? MM.keysOf(cur, face) : [];
      const title = g.kind === 'day' ? MM.KINDS.day.name : 'Perform Together';
      const line = `Trick <b>${Math.min(h.i + 1, g.list.length)}</b> of ${g.list.length}` +
        (cur ? `<br><b>${esc(cur.n)}</b>${ex(cur.n) ? `<small class="ex">${esc(ex(cur.n))}</small>` : ''}` : '') +
        (ks.length ? `<div class="mmKeys">${ks.map((k) => `<kbd>${esc(k)}</kbd>`).join('')}</div>` : '');
      const checks = `<div class="mmChecks">${[0, 1].map((i) => {
        const v = h.got?.[i] || 0;
        return `<i style="${this.css(i)}" class="${v > 0 ? 'ok' : v < 0 ? 'no' : ''}">${this.who(i)} ${v > 0 ? '✓' : v < 0 ? '✕' : '…'}</i>`;
      }).join('')}</div>`;
      const extra = g.kind === 'day' ? `<div style="font-size:calc(14px*var(--z));opacity:.85">Mistakes: <b>${(h.miss?.[0] || 0) + (h.miss?.[1] || 0)}</b> (Gold ≤ ${MM.DAY.gold})</div>` : '';
      const stopBtn = `<div class="mmAct"><button class="mmBtn alt ${g.ok[me] ? 'on' : ''}" data-a="ready">${g.ok[me] ? 'Waiting…' : 'Stop early'}</button></div>`;
      return [title, line, checks + extra + stopBtn, 'mmCardBox'];
    }

    if (g.step === 'watch') {
      const list = g.w?.l || g.list;
      const at = MM.watchAt(this.floor);
      const cur = at >= 0 ? list[Math.min(at, list.length - 1)] : null;
      const line = cur ? `Trick <b>${Math.min(at + 1, list.length)}</b> of ${list.length}<br><b>${esc(cur.n)}</b>` : `${list.length} trick routine`;
      return ['Watching routine...', line, `<div class="mmAct"><button class="mmBtn" data-a="ready">ENTER: Done</button></div>`, 'mmCardBox'];
    }

    return ['', '', '', ''];
  }

  set(sel, html) {
    if (this.was[sel] === html) return false;
    this.was[sel] = html;
    const e = this.q?.(sel);
    if (e) e.innerHTML = html;
    return true;
  }

  show(sel, on) {
    const e = this.q?.(sel);
    if (e && e.hidden === on) e.hidden = !on;
  }

  frame(dt, s) {
    if (MM.on(s)) {
      const g = s.more.g;
      if (g.kind !== this.lastKind || g.step !== this.lastStep) {
        if (g.step === 'intro') this.page = 0;
        this.lastKind = g.kind;
        this.lastStep = g.step;
      }
      this.renderStrip(g);
    } else {
      this.lastKind = '';
      this.lastStep = '';
      this.show('#mmStrip', false);
    }

    this.renderSilly(s);
    this.applyEffects(dt, s);
  }

  renderStrip(g) {
    const live = g.step === 'play' || g.step === 'show' || g.step === 'watch';
    this.show('#mmStrip', live);
    if (!live) return;

    const list = g.step === 'watch' ? (g.w?.l || g.list) : g.list;
    const cur = g.step === 'play' ? g.pos : g.step === 'show' ? (g.show?.i ?? 0) : MM.watchAt(this.floor);
    const face = this.floor?.g?.info?.face ?? 1;
    let html = list.map((t, i) => {
      const done = cur >= 0 && i < cur;
      const now = i === cur;
      const vis = g.step === 'play' ? MM.open(g, this.me, i) : true;
      const res = g.step === 'show' ? g.show?.res?.[i] : undefined;
      const cls = [
        'mmTile',
        done ? 'done' : now ? 'now' : '',
        done && res === 2 ? 'sync' : done && res === 0 ? 'miss' : '',
        !vis ? 'hid' : '',
      ].filter(Boolean).join(' ');
      const mark = done ? (res === 0 ? '✕' : res === 2 ? '★' : '✓') : '';
      const ks = now && vis && g.step !== 'watch' ? MM.keysOf(t, face) : [];
      return `<div class="${cls}"><i>${i + 1}</i>${mark ? `<em>${mark}</em>` : ''}${vis ? tile(t) : HIDE}<span>${vis ? esc(t.n) : '?'}</span>${vis && now && ex(t.n) ? `<small class="ex">${esc(ex(t.n))}</small>` : ''}${ks.length ? `<div class="mmTk">${ks.map((k) => `<b>${esc(k)}</b>`).join('')}</div>` : ''}</div>`;
    }).join('');

    if (g.step === 'play' && list.length < MM.TUNE.max) {
      html += `<div class="mmTile mmAdd ${cur === list.length ? 'now' : ''}"><i>+</i>${PLUS}<span>ADD ONE</span></div>`;
    }

    if (this.set('#mmStrip', html) || this.lastStripNow !== cur) {
      this.lastStripNow = cur;
      const activeEl = this.q?.('#mmStrip .mmTile.now');
      activeEl?.scrollIntoView?.({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }

  renderSilly(s) {
    const can = MM.silliable(s);
    if (!can) {
      this.sillyOpen = false;
      this.show('#mmSilly', false);
      return;
    }
    this.show('#mmSilly', true);

    const onMap = s.more?.sl?.on || {};
    const active = MM.SILLY.filter((x) => onMap[x.id]);
    const autoOn = !!onMap.auto;
    const count = active.length;

    const tags = active.slice(0, 3).map((x) => `<i>${esc(x.name)}</i>`).join('') +
      (active.length > 3 ? `<i>+${active.length - 3}</i>` : '') +
      (autoOn ? '<i>Surprise</i>' : '');
    const pill = `<button class="mmPill ${count || autoOn ? 'has' : ''}" data-mm="sillytog">` +
      `Silly Settings <kbd>U</kbd>${count || autoOn ? `<span class="mmCnt">${count}${autoOn ? '★' : ''}</span>` : ''}` +
      `${tags ? `<span class="mmTags">${tags}</span>` : ''}</button>`;

    let drawer = '';
    if (this.sillyOpen) {
      const switches = MM.SILLY.map((x) => {
        const val = onMap[x.id];
        const whoBadge = val && (x.id === 'tiny' || x.id === 'huge')
          ? `<span class="mmWho" style="${this.css(val - 1)}">${val - 1 === this.me ? 'You' : 'Bro'}</span>` : '';
        return `<button class="mmSw ${val ? 'on' : ''}" data-a="silly" data-k="${x.id}">${icon(x.id)}<span>${esc(x.name)}${whoBadge}${x.line ? `<small>${esc(x.line)}</small>` : ''}</span></button>`;
      }).join('');
      drawer = `<div class="mmDrawer">` +
        `<div class="mmDHead"><h4>Silly Settings</h4><button class="mmClose" data-mm="sillyclose" aria-label="Close">✕</button></div>` +
        `<div class="mmSGrid">${switches}</div>` +
        `<div class="mmDFoot">` +
          `<button class="mmSw ${autoOn ? 'on' : ''}" data-a="silly" data-k="auto">${icon('auto')}<span>Surprise!<small>Changes every 8 landings</small></span></button>` +
          `<button class="mmClr" data-a="silly" data-k="none" ${!count && !autoOn ? 'disabled' : ''}>Clear all</button>` +
        `</div>` +
        `<p class="mmDNote">No records while silly switches are on</p>` +
      `</div>`;
    }

    this.set('#mmSilly', pill + drawer);
  }

  spawnWind(dir, n = 2) {
    if (!this.st?.parts) return;
    const sign = Math.sign(dir || 1) || 1;
    const speed = Math.abs(dir || 1);
    this.st.parts.burst({
      pos: { x: -sign * (5.2 + Math.random() * 1.5), y: 1.6 + Math.random() * 4.2, z: (Math.random() - .5) * 2.8 },
      n,
      col: ['#e9fbff', '#bfe9ff', '#ffffff'],
      speed: .45,
      up: .15,
      size: .085,
      life: 1.35,
      grav: 0,
      drag: .12,
      spread: 1.1,
      shape: 'spark',
      dir: { x: sign * (7.5 + speed * 2.5), y: .08, z: 0 },
    });
  }

  applyEffects(dt, s) {
    const o = MM.looks(s);
    const vs = typeof this.views === 'function' ? this.views() : this.views;

    // 1. Giant heads + Tiny / Huge brother (always restore cleanly when off)
    if (vs) {
      for (let i = 0; i < vs.length; i++) {
        const v = vs[i];
        if (!v) continue;

        if (v.rig?.head?.s) {
          if (!this.headBase[i]) this.headBase[i] = v.rig.head.s.clone();
          if (o?.heads) v.rig.head.s.set(2.35, 2.35, 2.35);
          else v.rig.head.s.copy(this.headBase[i]);
        } else if (v.cap?.head) {
          v.cap.head.scale.setScalar(o?.heads ? 2.1 : 1);
        }

        if (v.root) {
          const sc = o?.tiny === i + 1 ? .55 : o?.huge === i + 1 ? 1.45 : 1;
          if (sc !== 1) {
            v.root.scale.setScalar(sc);
            v.root.position.set(v.com.x * (1 - sc), BEDY * (1 - sc), v.com.z * (1 - sc));
            this.scaled[i] = true;
          } else if (this.scaled[i] || v.root.scale.x !== 1) {
            v.root.scale.set(1, 1, 1);
            v.root.position.set(0, 0, 0);
            this.scaled[i] = false;
          }
        }
      }
    }

    // 2. Wind streaks
    if (o?.wind) {
      this.windAcc += Math.min(dt, .05);
      if (this.windAcc >= .09) {
        this.windAcc = 0;
        this.spawnWind(s.ride?.blow || s.more?.sl?.wind || 1, 2);
      }
    } else {
      this.windAcc = 0;
    }

    // 3. Icy / Sticky subtle visual overlay & bed sparkles
    const fx = this.q?.('#mmFx');
    if (fx) {
      const icy = !!o?.icy, sticky = !!o?.sticky;
      fx.hidden = !icy && !sticky;
      fx.classList.toggle('icy', icy);
      fx.classList.toggle('sticky', sticky);
    }

    if ((o?.icy || o?.sticky) && this.st?.parts) {
      this.shimmerAcc += Math.min(dt, .05);
      if (this.shimmerAcc >= .24) {
        this.shimmerAcc = 0;
        const tr = typeof this.tramps === 'function' ? this.tramps() : this.tramps;
        const xs = tr?.length ? tr.map((t) => t.bed?.x || 0) : [-2.8, 2.8];
        const bx = xs[Math.floor(Math.random() * xs.length)] || 0;
        if (o.icy) {
          this.st.parts.burst({
            pos: { x: bx + (Math.random() - .5) * 3.6, y: BEDY + .12, z: (Math.random() - .5) * 1.6 },
            n: 2,
            col: ['#dffbff', '#8fe3ff', '#ffffff'],
            speed: .35,
            up: .7,
            size: .07,
            life: .75,
            grav: .2,
            drag: 1.5,
            spread: .25,
            shape: 'spark',
          });
        }
        if (o.sticky) {
          this.st.parts.burst({
            pos: { x: bx + (Math.random() - .5) * 3.6, y: BEDY + .08, z: (Math.random() - .5) * 1.6 },
            n: 2,
            col: ['#ffd23f', '#9be26a', '#ffaa2b'],
            speed: .2,
            up: .45,
            size: .065,
            life: .8,
            grav: 1.2,
            drag: 2.0,
            spread: .25,
            shape: 'chip',
          });
        }
      }
    } else {
      this.shimmerAcc = 0;
    }
  }

  afterCam(dt, s) {
    const cam = this.st?.camera;
    if (!cam?.up) return;
    const target = MM.looks(s)?.flip ? Math.PI : 0;
    if (this.flipAng !== target) {
      const k = 1 - Math.exp(-Math.min(dt, .05) * 6);
      this.flipAng += (target - this.flipAng) * k;
      if (Math.abs(this.flipAng - target) < .001) this.flipAng = target;
    }
    cam.up.set(Math.sin(this.flipAng), Math.cos(this.flipAng), 0);
  }
}
