// DOUBLE BOUNCE: 3D world, HUD, panels and sound for Rooftops & Rooftop Race (mode-roof.js).
// Node-safe (no direct three.js import, all DOM access guarded). Never mutates game state.
import * as RF from './mode-roof.js';

export const SFX = 'alert bounce_big crowd_cheer crowd_clap crowd_ooh li_boing li_clink li_whoosh lose merge_pop pass_perfect ready score_ding sheet_snap squash tick ui_click win_big win_epic win_small wood_break'.split(' ');

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (now, to, rate, dt) => now + (to - now) * (1 - Math.exp(-rate * Math.min(dt, 0.05)));

const CSS = `
#rf{position:absolute;inset:0;pointer-events:none}#rf [hidden]{display:none!important}
#rfTop{position:absolute;left:50%;top:calc(10px*var(--z));transform:translateX(-50%);display:flex;align-items:center;gap:calc(14px*var(--z));background:#1c1330df;border-radius:calc(16px*var(--z));padding:calc(6px*var(--z)) calc(18px*var(--z));font:400 calc(20px*var(--z))/1.1 Bungee;color:#fff;white-space:nowrap;box-shadow:0 6px 20px #0006}
#rfTop .rfdist{color:var(--gold);font-size:calc(18px*var(--z))}
#rfTop .rfnumB{color:#fff;font-size:calc(24px*var(--z))}
#rfTop .rfpts{color:#9be26a;font-size:calc(20px*var(--z))}
#rfTop .rfalert{background:#ff2f45;color:#fff;border-radius:9px;padding:calc(2px*var(--z)) calc(10px*var(--z));font-size:calc(16px*var(--z));animation:rfpulse .7s infinite alternate}
@keyframes rfpulse{0%{transform:scale(.96);opacity:.85}100%{transform:scale(1.06);opacity:1}}
#rfTop.rfrace{min-width:calc(360px*var(--z));flex-direction:column;gap:calc(5px*var(--z));padding:calc(7px*var(--z)) calc(18px*var(--z))}
.rftrack{position:relative;width:calc(320px*var(--z));height:calc(16px*var(--z));background:#ffffff24;border-radius:99px;margin:calc(3px*var(--z)) 0}
.rftrack .rfflag{position:absolute;right:calc(-4px*var(--z));top:50%;transform:translateY(-50%);font-size:calc(18px*var(--z));line-height:1}
.rftrack .rfmark{position:absolute;top:50%;width:calc(16px*var(--z));height:calc(16px*var(--z));border-radius:50%;background:var(--c);border:2px solid #fff;box-shadow:0 0 8px var(--c);transform:translate(-50%,-50%);transition:left .18s ease-out}
.rftrack .rfmark.m0{top:26%}.rftrack .rfmark.m1{top:74%}
.rftrackrow{display:flex;width:100%;justify-content:space-between;font:800 calc(15px*var(--z))/1 Outfit;color:#fff}
.rftrackrow span{color:var(--c)}
.rfpic svg{width:100%;display:block;border-radius:14px}
.rfline{font:800 calc(21px*var(--z))/1.25 Outfit!important}
.rfnum{opacity:.7;font:600 calc(15px*var(--z))/1 Outfit}
.rfdots{display:flex;gap:8px;justify-content:center;margin-top:9px;font-weight:800}
.rfdots i{font-style:normal;border:2px solid var(--c);border-radius:9px;padding:1px 10px;opacity:.6}
.rfdots i.ok{background:var(--c);color:#fff;opacity:1}
.rfend{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:calc(10px*var(--z)) 0}
.rfend div{border:2px solid var(--c);border-radius:14px;padding:calc(8px*var(--z))}
.rfend b{display:block;font:400 calc(32px*var(--z))/1.15 Bungee;color:var(--c)}
.rfstats{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:calc(10px*var(--z)) 0}
.rfstats div{background:#ffffff14;border-radius:12px;padding:calc(8px*var(--z));font:600 calc(15px*var(--z))/1.2 Outfit}
.rfstats b{display:block;font:400 calc(28px*var(--z))/1.15 Bungee;color:var(--gold)}
.rfsub{margin-top:calc(4px*var(--z));font:800 calc(16px*var(--z))/1.2 Outfit;color:#ffe08a}
.rfhint{margin-top:calc(3px*var(--z));font:600 calc(14px*var(--z))/1.2 Outfit;color:#bfe9ff}
.rfwho{display:flex;gap:8px;margin-top:calc(6px*var(--z));font:800 calc(14px*var(--z))/1.1 Outfit}
.rfwho span{flex:1;display:flex;justify-content:space-between;align-items:center;background:#ffffff14;border-left:4px solid var(--c);border-radius:7px;padding:calc(3px*var(--z)) calc(7px*var(--z))}
.rfwho b{font:400 calc(16px*var(--z))/1 Bungee;color:var(--c)}
.rfbars{display:grid;gap:calc(5px*var(--z));margin-top:calc(6px*var(--z))}
.rfbarRow{display:grid;grid-template-columns:1fr auto;gap:4px 8px;align-items:center;font:800 calc(14px*var(--z))/1 Outfit;color:var(--c)}
.rfbarRow b{font:400 calc(16px*var(--z))/1 Bungee}
.rfbarTrack{grid-column:1/-1;height:calc(9px*var(--z));border-radius:9px;background:#ffffff22;overflow:hidden}
.rfbarTrack i{display:block;height:100%;background:var(--c);border-radius:9px;transition:width .18s ease-out}
.rfbest{font:400 calc(15px*var(--z))/1 Bungee;color:var(--gold);background:#ffffff1a;border-radius:8px;padding:calc(4px*var(--z)) calc(8px*var(--z));white-space:nowrap}
`;

// District wall palettes: [wall colors..., trim, windowLit, windowDark]
const PALETTES = [
  { walls: ['#e8c49a', '#d98463', '#c8d4a6', '#f2d59b'], trim: '#fff4e0', lit: '#ffe594', dark: '#547a99' },
  { walls: ['#e27d60', '#e8b86d', '#d9a08b', '#c46d5e'], trim: '#fff2d8', lit: '#ffdf85', dark: '#4d6f8c' },
  { walls: ['#d4b48c', '#b8a4c9', '#c9908a', '#dfb97c'], trim: '#f5ead6', lit: '#ffd97a', dark: '#475c7a' },
  { walls: ['#7eb8b8', '#e5eaee', '#7da0c4', '#e08a72'], trim: '#ffffff', lit: '#ffe699', dark: '#3f6a8c' },
  { walls: ['#d8d2c5', '#b7b9c4', '#d8bc82', '#9ba5b8'], trim: '#f4efe6', lit: '#ffde8a', dark: '#48546d' },
  { walls: ['#f2f0f7', '#f5dfb0', '#d5c7eb', '#c7e3f5'], trim: '#ffffff', lit: '#fff0ad', dark: '#6d9cc4' },
];
const SHIRT_COLS = ['#ff6b57', '#ffd23f', '#42c4ff', '#7ce073', '#ff80c4', '#fff5e4'];

export class RoofView {
  constructor(ctx) {
    Object.assign(this, ctx);
    this.page = 0;
    this.redraw = false;
    this.active = false;
    this.lastStep = '';
    this.was = {};
    this.slots = new Map();
    this.townKey = '';
    this.camCut = true;
    this.camState = { cx: 0, cy: 6, cz: 16, lx: 3, ly: 4.5, lz: 0 };
    this.savedSun = null;
    this.root = null;
    this.G = null;
    this.M = null;
    const T = this;

    if (typeof document !== 'undefined') {
      const style = document.createElement('style');
      style.textContent = CSS;
      document.head.append(style);
      const el = this.el = document.createElement('div');
      el.id = 'rf';
      el.innerHTML = `<div id="rfTop" hidden></div>`;
      document.querySelector('#hud')?.append(el);
      this.q = (sel) => el.querySelector(sel);
      document.addEventListener?.('click', (e) => {
        const b = e.target.closest?.('[data-rf]');
        if (b) {
          T.sound?.play?.('ui_click', { vol: 0.6 });
          T.turn(b.dataset.rf);
        }
      });
    }

    const mine = (i) => i === T.me;
    const col = (i) => T.team?.[i]?.css || (i ? '#35a7ff' : '#ff8a1f');
    const snd = (n, v = 0.6, r = 1) => T.sound?.play?.(n, { vol: v, rate: r });
    const posOf = (i) => {
      const v = T.getViews()?.[i];
      if (v?.com) return v.com.clone();
      const s = T.session?.s;
      if (RF.on(s)) {
        const b = RF.town(s.roof).at(s.roof.P[i]?.bed || 0);
        return T.THREE ? new T.THREE.Vector3(b.x, b.y + 1, RF.laneZ({ lane: s.roof.kind === 'roofrace' }, i)) : { x: b.x, y: b.y + 1, z: 0 };
      }
      return null;
    };
    const pop = (i, text, c, size = 32) => {
      const p = posOf(i);
      if (!p || !T.st?.pop) return;
      p.y += 0.9;
      T.st.pop(text, p, { col: c, size: size * T.getHz(), sec: 1.3 });
    };
    const bedPos = (bedIdx, who = 0) => {
      const s = T.session?.s;
      if (!RF.on(s) || !T.THREE) return null;
      const v = s.roof, b = RF.town(v).at(bedIdx);
      const t = RF.clock(T.floor, T.session.now());
      return new T.THREE.Vector3(RF.bedX(b, t), b.y + 0.15, RF.laneZ({ lane: v.kind === 'roofrace' }, who));
    };

    this.on = {
      roofnew: () => {
        T.page = 0;
        T.camCut = true;
        T.lastStep = '';
        T.was = {};
        snd('ready', 0.5);
      },
      roofok: (d) => {
        snd('tick', d.on ? 0.5 : 0.25);
      },
      roofhop: (d) => {
        const s = T.session?.s, race = s?.roof?.kind === 'roofrace';
        snd(d.first ? 'li_boing' : 'li_whoosh', mine(d.who) ? 0.5 : 0.3, 0.95 + (d.to % 5) * 0.04);
        const bp = bedPos(d.to, d.who);
        if (bp && T.st?.ring) T.st.ring(bp, col(d.who), 1.9, 0.4);
        if (d.first) {
          if (!race) {
            pop(d.who, '+10', '#ffe08a', 28);
            snd('score_ding', 0.35, 1.05);
          } else if (mine(d.who)) {
            pop(d.who, `${d.to}/${RF.RACE}`, col(d.who), 26);
          }
        }
      },
      roofmiss: (d) => {
        const s = T.session?.s, race = s?.roof?.kind === 'roofrace';
        snd('squash', 0.55);
        snd('crowd_ooh', 0.5);
        T.st?.shake?.(mine(d.who) ? 0.28 : 0.1);
        pop(d.who, 'OOPS!', '#ff7060', 36);
        if (mine(d.who)) {
          if (race) {
            T.shout?.('FELL!', `Back to roof ${d.bed}`, '#ff8a7a', 1.4);
          } else {
            const sub = {
              two: 'Wide gap! Land together!',
              late: 'Hold RIGHT earlier while landing',
              low: 'Wait for the green ring!',
            }[d.why] || 'Wait for your brother to hit the red button';
            T.shout?.('IN A BUBBLE!', sub, '#ff8a7a', 2.0);
          }
        } else if (!race) {
          snd('alert', 0.45);
          T.shout?.('BROTHER FELL!', 'Land on the red button!', '#ff6a5a', 2.1);
        }
      },
      rooffree: (d) => {
        snd('merge_pop', 0.75, 1.1);
        snd('bounce_big', 0.55);
        snd('crowd_clap', 0.4);
        const bp = bedPos(d.bed, d.by);
        if (bp) {
          T.st?.ring?.(bp, '#ff4558', 2.8, 0.55);
          T.st?.parts?.burst?.({ pos: bp, n: 28, shape: 'spark', col: ['#ff4558', '#fff', '#ffd23f'], size: 0.13, speed: 4.5, up: 4.5, life: 0.8 });
        }
        const title = d.was ? 'RESCUED!' : 'BROUGHT OVER!';
        const sub = mine(d.by) ? 'Great save!' : 'Your brother saved you!';
        T.shout?.(title, sub, col(d.by), 1.8);
        T.arena?.cheer?.(0.7);
      },
      roofstar: (d) => {
        const big = d.k === 3;
        snd('li_clink', mine(d.who) ? 0.65 : 0.35, big ? 1.28 : 1.0 + d.k * 0.08);
        if (big) snd('score_ding', 0.55, 1.3);
        const s = T.session?.s;
        let sp = posOf(d.who);
        if (RF.on(s) && T.THREE) {
          const stObj = RF.stars(s.roof, d.i)[d.k];
          if (stObj) sp = new T.THREE.Vector3(stObj.x, stObj.y, RF.laneZ({ lane: s.roof.kind === 'roofrace' }, d.who));
        }
        if (sp) {
          T.st?.pop?.((big ? '★ +' : '+') + d.p, sp, { col: big ? '#fff078' : '#ffd23f', size: (big ? 38 : 28) * T.getHz(), sec: 1.1 });
          T.st?.parts?.burst?.({ pos: sp, n: big ? 26 : 12, shape: 'spark', col: ['#ffd23f', '#fff', '#ff9f45'], size: big ? 0.14 : 0.1, speed: big ? 4 : 2.6, up: 2.5, life: 0.65 });
        }
      },
      roofflag: (d) => {
        snd('win_small', 0.65);
        snd('crowd_cheer', 0.45);
        const partName = RF.PARTS[d.part] || '';
        T.shout?.('CHECKPOINT!', `${partName} · Roof ${d.i}`, '#ffd23f', 2.2);
        const bp = bedPos(d.i, d.who);
        if (bp) {
          bp.y += 1.4;
          T.st?.parts?.burst?.({ pos: bp, n: 36, shape: 'card', col: ['#ffd23f', '#fff', '#5dff7a', col(d.who)], size: 0.13, speed: 4, up: 5, life: 1.4, grav: 6 });
        }
        T.arena?.cheer?.(0.8);
      },
      roofdown: () => {
        snd('lose', 0.6);
        snd('crowd_ooh', 0.55);
        T.st?.shake?.(0.35);
        T.arena?.gasp?.();
        T.shout?.('BOTH FELL!', 'Back to the last flag', '#ff6a5a', 2.2);
      },
      rooftrick: (d) => {
        snd('pass_perfect', 0.55);
        snd('score_ding', 0.45, 1.15);
        pop(d.who, `${d.name} +${d.p}`, '#ffd23f', 30);
        T.arena?.cheer?.(0.5);
      },
      roofpair: (d) => {
        snd('pass_perfect', 0.65, 1.15);
        snd('crowd_clap', 0.45);
        T.shout?.('TOGETHER!', `+${d.p} points`, '#ffd23f', 1.4);
        const bp = bedPos(d.to, 0);
        if (bp) {
          T.st?.ring?.(bp, '#ffd23f', 2.8, 0.5);
          T.st?.parts?.burst?.({ pos: bp, n: 24, shape: 'spark', col: ['#ffd23f', '#fff', '#9be26a'], size: 0.12, speed: 3.8, up: 4, life: 0.75 });
        }
      },
      roofwon: (d) => {
        const w = mine(d.who);
        snd(w ? 'win_epic' : 'lose', 0.65);
        snd('crowd_cheer', 0.6);
        T.shout?.(w ? 'YOU WIN!' : 'YOUR BROTHER WINS!', 'First at the flag!', col(d.who), 2.5);
        T.arena?.cheer?.(1);
        T.say?.(w ? 'win' : 'lose', 2);
        T.confetti?.();
      },
      rooftear: (d) => {
        snd('sheet_snap', 0.7);
        snd('wood_break', 0.45);
        T.st?.shake?.(0.15);
        const bp = bedPos(d.bed, T.me);
        if (bp) {
          T.st?.pop?.('RIP!', bp, { col: '#ff7a6a', size: 32 * T.getHz(), sec: 1.0 });
          T.st?.parts?.burst?.({ pos: bp, n: 22, shape: 'card', col: ['#e03a3a', '#fff7ec'], size: 0.16, speed: 3.5, up: 2.2, life: 1.0, grav: 8 });
        }
      },
    };
  }

  getViews() { return typeof this.views === 'function' ? this.views() : this.views; }
  getTramps() { return (typeof this.tramps === 'function' ? this.tramps() : this.tramps) || []; }
  getCam() { return typeof this.cam === 'function' ? this.cam() : this.cam; }
  getHz() { return typeof this.hz === 'function' ? this.hz() : (this.hz || 1); }
  who(i) { return i === this.me ? 'You' : 'Your brother'; }
  css(i) { return `--c:${this.team?.[i]?.css || (i ? '#35a7ff' : '#ff8a1f')}`; }
  pages(kind) { return RF.pages(kind); }
  dots(v) {
    return `<span class="rfdots">${[0, 1].map((i) => `<i style="${this.css(i)}" class="${v.ok[i] ? 'ok' : ''}">${this.who(i)}</i>`).join('')}</span>`;
  }

  buttons(side, s) {
    if (side === 'together') {
      const far = s?.roofB?.far || 0;
      return `<button class="go" data-a="roof"><span>${RF.KINDS.roof.name}<small>${RF.KINDS.roof.line}</small></span>${far ? `<span class="rfbest">Best: Roof ${far}</span>` : ''}</button>`;
    }
    if (side === 'against') {
      const W = s?.roofB?.race;
      const tally = W && (W[0] || W[1]) ? `<span class="rfbest">${W[this.me]} - ${W[1 - this.me]}</span>` : '';
      return `<button class="go" data-a="roofrace"><span>${RF.KINDS.roofrace.name}<small>${RF.KINDS.roofrace.line}</small></span>${tally}</button>`;
    }
    return '';
  }

  turn(k) {
    const s = this.session?.s;
    if (!RF.on(s) || s.roof.step !== 'intro') return false;
    const n = RF.pages(s.roof.kind).length;
    if (k === 'back') this.page = Math.max(0, this.page - 1);
    else if (k === 'skip') {
      this.page = n - 1;
      if (!s.roof.ok[this.me]) this.session.act({ a: 'roofok' });
    } else if (this.page < n - 1) {
      this.page++;
    } else {
      this.session.act({ a: 'roofok' });
    }
    this.redraw = true;
    return true;
  }

  key(code) {
    const s = this.session?.s;
    if (!RF.on(s)) return false;
    if (s.roof.step === 'intro') {
      const n = RF.pages(s.roof.kind).length;
      if (code === 'Enter') return this.turn('next');
      if (code === 'ArrowRight') return this.page < n - 1 ? this.turn('next') : false;
      if (code === 'ArrowLeft') return this.page > 0 ? this.turn('back') : false;
      return false;
    }
    const a = RF.key(s, code);
    if (!a) return false;
    this.session.act(a);
    return true;
  }

  screen(s) {
    if (!RF.on(s)) return '';
    const v = s.roof, me = this.me;
    if (v.step === 'intro') {
      const P = RF.pages(v.kind), n = P.length, i = Math.min(this.page, n - 1);
      return `<h2>${RF.KINDS[v.kind].name}</h2>` +
        `<div class="rfpic">${P[i].svg}</div>` +
        `<p class="rfline">${P[i].text}</p>` +
        `<p class="rfnum">${i + 1} of ${n}</p>` +
        `<div class="row">${i ? '<button class="btn alt" data-rf="back">BACK</button>' : ''}` +
        `<button class="btn" data-rf="next">${i < n - 1 ? 'ENTER: NEXT' : v.ok[me] ? 'ENTER: not ready' : 'ENTER: START'}</button>` +
        `${i < n - 1 && !v.ok[me] ? '<button class="btn alt" data-rf="skip">Skip</button>' : ''}<button class="btn alt" data-a="menu">Menu</button></div>` +
        this.dots(v);
    }
    if (v.step === 'down') {
      const dist = RF.PARTS[RF.partOf(v.far)] || RF.PARTS[0];
      const best = s.roofB?.far || v.far;
      return `<h2>Both fell!</h2>` +
        `<p class="rfline">${dist}${v.fresh ? ' <b class="nb">New best!</b>' : ''}</p>` +
        `<div class="rfstats"><div>Furthest roof<b>${v.far}</b>Best: ${best}</div><div>Points kept<b>${v.kept}</b>Flag at roof ${v.flag}</div></div>` +
        `<div class="row">` +
        `<button class="btn" data-a="roofok">ENTER: ${v.ok[me] ? 'not yet' : 'Back to flag'}</button>` +
        `<button class="btn alt" data-a="rooffresh">New town</button>` +
        `<button class="btn alt" data-a="menu">Menu</button>` +
        `</div>` +
        this.dots(v);
    }
    if (v.step === 'end') {
      const w = v.won === me, W = s.roofB?.race || [0, 0];
      const cols = [0, 1].map((i) => {
        const p = v.P[i];
        return `<div style="${this.css(i)}">${this.who(i)}<b>${v.won === i ? '1ST!' : 'Roof ' + p.bed}</b>Falls: ${p.falls}<br>Stars: ${p.stars}</div>`;
      }).join('');
      return `<h2>${w ? 'You win!' : 'Your brother wins!'}</h2>` +
        `<div class="rfend">${cols}</div>` +
        `<p>Races won: you ${W[me]}, your brother ${W[1 - me]}.</p>` +
        `<div class="row">` +
        `<button class="btn" data-a="roofok">ENTER: ${v.ok[me] ? 'not yet' : 'Play again'}</button>` +
        `<button class="btn alt" data-a="menu">Menu</button>` +
        `</div>` +
        this.dots(v);
    }
    return '';
  }

  card(s) {
    if (!RF.on(s)) return ['', '', '', ''];
    const v = s.roof, me = this.me, L = this.floor?.roof;
    const T0 = RF.town(v), myBed = L ? L.bed : v.P[me].bed;
    const nextBed = T0.at(myBed + 1), sort = RF.SORT[nextBed.kind];

    if (v.kind === 'roofrace') {
      let instr = 'First at the flag wins!';
      if (v.step !== 'play') instr = 'Get ready!';
      else if (L?.bub) instr = 'Fell! Floating back...';
      else if (L?.ring === 'go') instr = 'Green ring! Hold RIGHT!';
      else instr = 'Bounce high &rarr; Hold RIGHT';

      const hint = sort?.line ? `<div class="rfhint">Next: ${sort.name} &mdash; ${sort.line}</div>` : '';
      const bars = [0, 1].map((i) => {
        const p = v.P[i], pct = clamp((p.bed / RF.RACE) * 100, 0, 100);
        return `<div class="rfbarRow" style="${this.css(i)}"><span>${this.who(i)}</span><b>${p.bed}/${RF.RACE}</b><div class="rfbarTrack"><i style="width:${pct.toFixed(1)}%"></i></div></div>`;
      }).join('');
      return [RF.KINDS.roofrace.name, `<b>${instr}</b>${hint}`, `<div class="rfbars">${bars}</div>`, ''];
    }

    const btn = RF.button(v);
    const meHang = v.P[me].hang || !!L?.bub;
    const broHang = v.P[1 - me].hang;
    let instr = 'Bounce high &rarr; Hold RIGHT to jump over';
    if (v.step !== 'play') instr = 'Get ready!';
    else if (meHang) instr = 'In a bubble! Wait for your brother.';
    else if (broHang || btn >= 0) instr = btn === myBed ? 'Land on the red button!' : `Jump to roof ${btn} for the red button!`;
    else if (nextBed.wide) instr = 'Wide gap! Land together!';
    else if (L?.ring === 'go') instr = 'Green ring! Hold RIGHT to jump!';

    const title = RF.PARTS[RF.partOf(v.far)] || RF.PARTS[0];
    const hint = sort?.line ? `<div class="rfhint">Next: ${sort.name} &mdash; ${sort.line}</div>` : `<div class="rfhint">Next: ${sort.name}</div>`;
    const lineHtml = `<b>${instr}</b><div class="rfsub">Roof ${v.far} &middot; ${v.pts} pts</div>${hint}`;
    const pipsHtml = `<div class="rfwho">${[0, 1].map((i) => `<span style="${this.css(i)}">${this.who(i)}<b>${v.P[i].hang ? 'BUBBLE' : 'R' + v.P[i].bed}</b></span>`).join('')}</div>`;
    return [title, lineHtml, pipsHtml, ''];
  }

  // ------------------------------------------------------------ DOM helpers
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
  updateTop(v) {
    const live = v.step === 'play';
    this.show('#rfTop', live);
    if (!live) return;
    const el = this.q?.('#rfTop');
    if (v.kind === 'roofrace') {
      el?.classList.add('rfrace');
      const p0 = clamp((v.P[0].bed / RF.RACE) * 100, 0, 100);
      const p1 = clamp((v.P[1].bed / RF.RACE) * 100, 0, 100);
      this.set('#rfTop',
        `<div class="rftrackrow"><span style="${this.css(0)}">${this.who(0)}: ${v.P[0].bed}/${RF.RACE}</span><span style="${this.css(1)}">${this.who(1)}: ${v.P[1].bed}/${RF.RACE}</span></div>` +
        `<div class="rftrack"><i class="rfmark m0" style="${this.css(0)};left:${p0.toFixed(1)}%"></i><i class="rfmark m1" style="${this.css(1)};left:${p1.toFixed(1)}%"></i><span class="rfflag">&#127937;</span></div>`);
    } else {
      el?.classList.remove('rfrace');
      const dist = RF.PARTS[RF.partOf(v.far)] || RF.PARTS[0];
      const btn = RF.button(v);
      this.set('#rfTop',
        `<span class="rfdist">${dist}</span>` +
        `<span class="rfnumB">ROOF ${v.far}</span>` +
        `<span class="rfpts">${v.pts} PTS</span>` +
        (btn >= 0 ? `<span class="rfalert">RED BUTTON!</span>` : ''));
    }
  }

  // ------------------------------------------------------------ 3D shared assets (built lazily once)
  tex(w, h, fn) {
    if (typeof document === 'undefined' || !this.THREE) return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    fn(c.getContext('2d'), w, h);
    const t = new this.THREE.CanvasTexture(c);
    t.colorSpace = this.THREE.SRGBColorSpace;
    return t;
  }

  init3D() {
    if (this.root || !this.THREE || !this.st?.scene) return;
    const THREE = this.THREE;
    const root = this.root = new THREE.Group();
    root.name = 'roof_world';
    this.st.scene.add(root);
    this.townGroup = new THREE.Group();
    root.add(this.townGroup);

    // Shared geometries
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 === 0 ? 0.34 : 0.145;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(x, y); else starShape.lineTo(x, y);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 1 });
    starGeo.center();

    const chevShape = new THREE.Shape();
    chevShape.moveTo(-0.32, 0.34);
    chevShape.lineTo(0.02, 0.34);
    chevShape.lineTo(0.36, 0);
    chevShape.lineTo(0.02, -0.34);
    chevShape.lineTo(-0.32, -0.34);
    chevShape.lineTo(0.02, 0);
    chevShape.closePath();
    const chevGeo = new THREE.ExtrudeGeometry(chevShape, { depth: 0.08, bevelEnabled: false });
    chevGeo.center();

    const flagGeo = new THREE.PlaneGeometry(1.2, 0.68, 6, 1);
    const fPos = flagGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const x = fPos.getX(i) + 0.6;
      fPos.setX(i, x);
      fPos.setZ(i, Math.sin(x * 5.2) * 0.07 * (x / 1.2));
    }
    flagGeo.computeVertexNormals();

    this.G = {
      box: new THREE.BoxGeometry(1, 1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
      wheel: new THREE.CylinderGeometry(0.38, 0.38, 0.22, 16).rotateX(Math.PI / 2),
      hub: new THREE.CylinderGeometry(0.18, 0.18, 0.24, 10).rotateX(Math.PI / 2),
      plane: new THREE.PlaneGeometry(1, 1),
      sphere: new THREE.SphereGeometry(1, 20, 16),
      star: starGeo,
      starHalo: new THREE.RingGeometry(0.38, 0.48, 24),
      chev: chevGeo,
      flag: flagGeo,
      ringTorus: new THREE.TorusGeometry(1.05, 0.085, 10, 40).rotateX(Math.PI / 2),
      ringDisc: new THREE.CircleGeometry(1.02, 36).rotateX(-Math.PI / 2),
      btnRing: new THREE.RingGeometry(0.75, 0.96, 32).rotateX(-Math.PI / 2),
    };

    // Procedural textures
    const awningTex = this.tex(256, 128, (g, w, h) => {
      const n = 10, sw = w / n;
      for (let i = 0; i < n; i++) {
        g.fillStyle = i % 2 === 0 ? '#df3434' : '#fff8ec';
        g.fillRect(i * sw, 0, sw + 1, h);
      }
      g.fillStyle = '#00000018';
      g.fillRect(0, h - 14, w, 14);
    });
    const checkerTex = this.tex(256, 128, (g, w, h) => {
      const cols = 8, rows = 4, cw = w / cols, ch = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          g.fillStyle = (r + c) % 2 === 0 ? '#e82c3a' : '#ffffff';
          g.fillRect(c * cw, r * ch, cw + 1, ch + 1);
        }
      }
    });
    const doubleSignTex = this.tex(512, 128, (g, w, h) => {
      g.fillStyle = '#1c1330dd';
      g.strokeStyle = '#ffd23f';
      g.lineWidth = 8;
      if (g.roundRect) {
        g.beginPath();
        g.roundRect(6, 6, w - 12, h - 12, 26);
        g.fill();
        g.stroke();
      } else {
        g.fillRect(6, 6, w - 12, h - 12);
        g.strokeRect(6, 6, w - 12, h - 12);
      }
      g.fillStyle = '#ffd23f';
      g.font = 'bold 46px Bungee, Arial Black, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('DOUBLE BOUNCE!', w / 2, h / 2 + 3);
    });
    const trampTex = this.tex(256, 128, (g, w, h) => {
      g.fillStyle = '#f2ece0';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#d92b3a';
      g.lineWidth = 6;
      g.strokeRect(24, 18, w - 48, h - 36);
      g.beginPath();
      g.moveTo(w / 2 - 22, h / 2); g.lineTo(w / 2 + 22, h / 2);
      g.moveTo(w / 2, h / 2 - 22); g.lineTo(w / 2, h / 2 + 22);
      g.stroke();
    });

    // Shared materials
    const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.78, ...o });
    this.M = {
      palettes: PALETTES.map((p) => ({
        walls: p.walls.map((c) => std({ color: c, roughness: 0.88 })),
        trim: std({ color: p.trim, roughness: 0.75 }),
        lit: new THREE.MeshBasicMaterial({ color: p.lit }),
        dark: std({ color: p.dark, roughness: 0.35, metalness: 0.15 }),
      })),
      laneAcc: [std({ color: '#ff8a1f', roughness: 0.5 }), std({ color: '#35a7ff', roughness: 0.5 })],
      trampFrame: std({ color: '#c8d0dc', metalness: 0.5, roughness: 0.35 }),
      trampPad: std({ color: '#1f6ae6', roughness: 0.45 }),
      trampSheet: std({ map: trampTex, color: '#ffffff', roughness: 0.85 }),
      awning: std({ map: awningTex, color: '#ffffff', roughness: 0.7 }),
      awningFrame: std({ color: '#454a54', metalness: 0.4, roughness: 0.5 }),
      waterFrame: std({ color: '#146078', roughness: 0.45 }),
      water: std({ color: '#34d8f0', emissive: '#0c6880', emissiveIntensity: 0.35, transparent: true, opacity: 0.84, roughness: 0.12, metalness: 0.18 }),
      waterFoam: new THREE.MeshBasicMaterial({ color: '#d8fbff', transparent: true, opacity: 0.55 }),
      road: std({ color: '#494e5a', roughness: 0.92 }),
      roadStripe: new THREE.MeshBasicMaterial({ color: '#f5d96b' }),
      vanBody: std({ color: '#ffda57', roughness: 0.42, metalness: 0.12 }),
      vanCab: std({ color: '#f4f7fb', roughness: 0.38, metalness: 0.1 }),
      vanGlass: std({ color: '#5898c8', roughness: 0.15, metalness: 0.3 }),
      vanBumper: std({ color: '#343840', roughness: 0.6 }),
      vanTire: std({ color: '#222429', roughness: 0.85 }),
      vanHub: std({ color: '#d8dfe8', metalness: 0.6, roughness: 0.3 }),
      vanMattress: std({ color: '#56c4ff', roughness: 0.65 }),
      vanMattressTrim: std({ color: '#ffffff', roughness: 0.6 }),
      wood: std({ color: '#8a5932', roughness: 0.85 }),
      rope: std({ color: '#fff3d6', emissive: '#886a30', emissiveIntensity: 0.2, roughness: 0.6 }),
      shirts: SHIRT_COLS.map((c) => std({ color: c, roughness: 0.85, side: 2 })),
      pole: std({ color: '#eef2f8', metalness: 0.55, roughness: 0.25 }),
      gold: std({ color: '#ffd23f', emissive: '#d88c00', emissiveIntensity: 0.35, metalness: 0.45, roughness: 0.25 }),
      flagRed: std({ color: '#ff434f', emissive: '#8a121b', emissiveIntensity: 0.2, side: 2, roughness: 0.6 }),
      flagGold: std({ color: '#ffd23f', emissive: '#e09a00', emissiveIntensity: 0.45, side: 2, roughness: 0.35 }),
      flagCheck: std({ map: checkerTex, color: '#ffffff', side: 2, roughness: 0.55 }),
      starSmall: std({ color: '#ffd84a', emissive: '#ff9a00', emissiveIntensity: 0.38, metalness: 0.45, roughness: 0.22 }),
      starBig: std({ color: '#fff07c', emissive: '#ffae14', emissiveIntensity: 0.65, metalness: 0.45, roughness: 0.16 }),
      starHalo: new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0.55, side: 2, depthWrite: false }),
      chev: new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.92 }),
      doubleSign: new THREE.MeshBasicMaterial({ map: doubleSignTex, transparent: true, depthWrite: false, side: 2 }),
      bgBldg: std({ color: '#9ab6cc', roughness: 0.95 }),
      bgBldg2: std({ color: '#86a4bf', roughness: 0.95 }),
      streetBelow: std({ color: '#5c6676', roughness: 1 }),
    };

    // Distant skyline & street floor that slide cleanly with camera X
    this.bgGroup = new THREE.Group();
    const street = new THREE.Mesh(this.G.box, this.M.streetBelow);
    street.scale.set(140, 0.4, 56);
    street.position.set(0, -6.2, -10);
    this.bgGroup.add(street);
    this.bgBldgs = [];
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(this.G.box, i % 2 ? this.M.bgBldg : this.M.bgBldg2);
      const w = 5 + (i * 7 % 5), h = 9 + (i * 11 % 10), z = -15 - (i % 3) * 5;
      m.scale.set(w, h, 4.5);
      m.userData = { idx: i, h, z };
      this.bgGroup.add(m);
      this.bgBldgs.push(m);
    }
    root.add(this.bgGroup);

    // Next-roof landing ring (single dynamic object for my gymnast)
    const ring = this.ringObj = new THREE.Group();
    this.ringMat = new THREE.MeshBasicMaterial({ color: '#5dff7a', transparent: true, opacity: 0.92, depthWrite: false });
    this.ringDiscMat = new THREE.MeshBasicMaterial({ color: '#5dff7a', transparent: true, opacity: 0.22, depthWrite: false });
    ring.add(new THREE.Mesh(this.G.ringTorus, this.ringMat));
    ring.add(new THREE.Mesh(this.G.ringDisc, this.ringDiscMat));
    ring.visible = false;
    root.add(ring);

    // Glowing pulsing RED RESCUE BUTTON
    const btn = this.btnObj = new THREE.Group();
    const base = new THREE.Mesh(this.G.cyl, this.M.pole);
    base.scale.set(0.86, 0.08, 0.86);
    base.position.y = 0.04;
    this.btnCapMat = new THREE.MeshStandardMaterial({ color: '#ff2438', emissive: '#ff1224', emissiveIntensity: 0.75, roughness: 0.28 });
    this.btnCap = new THREE.Mesh(this.G.cyl, this.btnCapMat);
    this.btnCap.scale.set(0.72, 0.18, 0.72);
    this.btnCap.position.y = 0.15;
    this.btnRingMat = new THREE.MeshBasicMaterial({ color: '#ff4252', transparent: true, opacity: 0.85, side: 2, depthWrite: false });
    this.btnRing = new THREE.Mesh(this.G.btnRing, this.btnRingMat);
    this.btnRing.position.y = 0.06;
    btn.add(base, this.btnCap, this.btnRing);
    btn.visible = false;
    root.add(btn);

    // Translucent iridescent rescue BUBBLES (one per player)
    this.bubbles = [0, 1].map((i) => {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: '#b8ecff',
        emissive: this.team?.[i]?.css || (i ? '#35a7ff' : '#ff8a1f'),
        emissiveIntensity: 0.28,
        transparent: true,
        opacity: 0.34,
        roughness: 0.06,
        metalness: 0.2,
        depthWrite: false,
      });
      const main = new THREE.Mesh(this.G.sphere, mat);
      main.scale.setScalar(1.04);
      const spec = new THREE.Mesh(this.G.sphere, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false }));
      spec.scale.set(0.24, 0.14, 0.12);
      spec.position.set(-0.42, 0.48, 0.65);
      g.add(main, spec);
      g.visible = false;
      root.add(g);
      return g;
    });
  }

  // Build one roof + building + stars + flag + wide indicator for (bed b, lane index, race?)
  makeSlot(v, b, prev, laneIdx, race) {
    const THREE = this.THREE, G = this.G, M = this.M;
    const z = RF.laneZ({ lane: race }, laneIdx);
    const g = new THREE.Group();
    g.position.set(b.x, 0, z);
    const pal = M.palettes[RF.partOf(b.i) % M.palettes.length];
    const wallMat = pal.walls[Math.floor(RF.hash(v.seed, b.i * 31 + laneIdx * 7) * pal.walls.length)];
    const bd = race ? 2.12 : 2.9;
    const td = race ? 1.85 : 2.25;
    const data = { g, b, laneIdx, z, stars: [] };

    if (b.kind === 'van') {
      // Viaduct deck underneath the moving van
      const deckY = b.y - 1.56;
      const span = b.w + (b.van ? b.van.a * 2 : 0) + 1.4;
      const h = deckY + 6;
      const base = new THREE.Mesh(G.box, wallMat);
      base.scale.set(span, h, bd);
      base.position.set(0, -6 + h / 2, 0);
      base.receiveShadow = true;
      g.add(base);

      const deck = new THREE.Mesh(G.box, M.road);
      deck.scale.set(span + 0.16, 0.22, bd + 0.14);
      deck.position.set(0, deckY, 0);
      deck.receiveShadow = true;
      g.add(deck);

      for (let k = -2; k <= 2; k++) {
        const stp = new THREE.Mesh(G.box, M.roadStripe);
        stp.scale.set(0.55, 0.02, 0.1);
        stp.position.set(k * 1.15, deckY + 0.12, 0);
        g.add(stp);
      }

      // Moving Delivery Van
      const van = new THREE.Group();
      van.position.set(0, deckY + 0.11, 0);
      const cargo = new THREE.Mesh(G.box, M.vanBody);
      cargo.scale.set(b.w - 0.9, 1.02, td * 0.86);
      cargo.position.set(-0.45, 0.78, 0);
      cargo.castShadow = cargo.receiveShadow = true;
      const cab = new THREE.Mesh(G.box, M.vanCab);
      cab.scale.set(0.95, 0.82, td * 0.82);
      cab.position.set(b.w / 2 - 0.48, 0.68, 0);
      cab.castShadow = true;
      const wind = new THREE.Mesh(G.box, M.vanGlass);
      wind.scale.set(0.1, 0.42, td * 0.7);
      wind.position.set(b.w / 2 - 0.01, 0.82, 0);
      const bumpF = new THREE.Mesh(G.box, M.vanBumper);
      bumpF.scale.set(0.16, 0.16, td * 0.88);
      bumpF.position.set(b.w / 2 + 0.02, 0.34, 0);
      const bumpB = new THREE.Mesh(G.box, M.vanBumper);
      bumpB.scale.set(0.16, 0.16, td * 0.88);
      bumpB.position.set(-b.w / 2 + 0.02, 0.34, 0);

      // Bouncy mattress strapped onto van roof at y = b.y (local y = 1.45)
      const mat = new THREE.Mesh(G.box, M.vanMattress);
      mat.scale.set(b.w, 0.22, td * 0.92);
      mat.position.set(0, 1.35, 0);
      mat.castShadow = mat.receiveShadow = true;
      const matTrim = new THREE.Mesh(G.box, M.vanMattressTrim);
      matTrim.scale.set(b.w + 0.04, 0.05, td * 0.94);
      matTrim.position.set(0, 1.35, 0);
      van.add(cargo, cab, wind, bumpF, bumpB, mat, matTrim);

      // 4 spinning wheels
      const wheels = [];
      for (const wx of [-b.w * 0.3, b.w * 0.32]) {
        for (const wz of [-td * 0.43, td * 0.43]) {
          const wg = new THREE.Group();
          wg.position.set(wx, 0.38, wz);
          wg.add(new THREE.Mesh(G.wheel, M.vanTire));
          wg.add(new THREE.Mesh(G.hub, M.vanHub));
          van.add(wg);
          wheels.push(wg);
        }
      }
      g.add(van);
      data.van = van;
      data.wheels = wheels;
      data.lastVanX = b.x;
    } else {
      // Standard pastel town building underneath
      const topY = b.y - 0.18;
      const h = topY + 6;
      const bw = b.w + 0.42;
      const body = new THREE.Mesh(G.box, wallMat);
      body.scale.set(bw, h, bd);
      body.position.set(0, -6 + h / 2, 0);
      body.receiveShadow = true;
      g.add(body);

      const cornice = new THREE.Mesh(G.box, pal.trim);
      cornice.scale.set(bw + 0.18, 0.2, bd + 0.16);
      cornice.position.set(0, topY + 0.02, 0);
      cornice.receiveShadow = true;
      g.add(cornice);

      if (race) {
        const stripe = new THREE.Mesh(G.box, M.laneAcc[laneIdx]);
        stripe.scale.set(bw + 0.2, 0.1, 0.08);
        stripe.position.set(0, topY - 0.12, bd / 2 + 0.07);
        g.add(stripe);
      }

      // Windows on +Z front face
      const cols = b.w < 3.8 ? 2 : 3;
      const winZ = bd / 2 + 0.025;
      for (let r = 0; r < 3; r++) {
        const wy = topY - 0.9 - r * 1.45;
        if (wy < -4.8) break;
        for (let c = 0; c < cols; c++) {
          const wx = (c - (cols - 1) / 2) * (bw / (cols + 0.3));
          const lit = RF.hash(v.seed, b.i * 53 + r * 11 + c * 3 + laneIdx) > 0.55;
          const wf = new THREE.Mesh(G.box, pal.trim);
          wf.scale.set(0.76, 0.92, 0.05);
          wf.position.set(wx, wy, winZ);
          const wg = new THREE.Mesh(G.box, lit ? pal.lit : pal.dark);
          wg.scale.set(0.62, 0.78, 0.06);
          wg.position.set(wx, wy, winZ + 0.01);
          g.add(wf, wg);
        }
      }

      // Distinct bouncy rooftop surface at y = b.y
      if (b.kind === 'tramp') {
        const pad = new THREE.Mesh(G.box, M.trampPad);
        pad.scale.set(b.w + 0.26, 0.14, td + 0.24);
        pad.position.set(0, b.y - 0.04, 0);
        pad.castShadow = pad.receiveShadow = true;
        const sheet = new THREE.Mesh(G.box, M.trampSheet);
        sheet.scale.set(b.w - 0.18, 0.06, td - 0.18);
        sheet.position.set(0, b.y + 0.01, 0);
        sheet.receiveShadow = true;
        g.add(pad, sheet);
        for (const lx of [-b.w / 2 + 0.25, b.w / 2 - 0.25]) {
          for (const lz of [-td / 2 + 0.2, td / 2 - 0.2]) {
            const leg = new THREE.Mesh(G.cyl, M.trampFrame);
            leg.scale.set(0.05, 0.22, 0.05);
            leg.position.set(lx, b.y - 0.14, lz);
            g.add(leg);
          }
        }
      } else if (b.kind === 'awning') {
        const awning = new THREE.Group();
        awning.position.set(0, b.y, 0);
        const canopy = new THREE.Mesh(G.box, M.awning);
        canopy.scale.set(b.w, 0.14, td);
        canopy.position.set(0, -0.04, 0);
        canopy.castShadow = canopy.receiveShadow = true;
        const valance = new THREE.Mesh(G.box, M.awning);
        valance.scale.set(b.w, 0.24, 0.06);
        valance.position.set(0, -0.18, td / 2);
        awning.add(canopy, valance);
        g.add(awning);
        for (const sx of [-b.w / 2 + 0.08, b.w / 2 - 0.08]) {
          const bar = new THREE.Mesh(G.box, M.awningFrame);
          bar.scale.set(0.08, 0.24, td + 0.06);
          bar.position.set(sx, b.y - 0.12, 0);
          g.add(bar);
        }
        data.awning = awning;
      } else if (b.kind === 'water') {
        const frame = new THREE.Mesh(G.box, M.waterFrame);
        frame.scale.set(b.w + 0.24, 0.22, td + 0.22);
        frame.position.set(0, b.y - 0.09, 0);
        frame.receiveShadow = true;
        const water = new THREE.Mesh(G.box, M.water);
        water.scale.set(b.w - 0.08, 0.18, td - 0.08);
        water.position.set(0, b.y - 0.02, 0);
        const foam1 = new THREE.Mesh(G.box, M.waterFoam);
        foam1.scale.set(b.w * 0.65, 0.02, 0.14);
        foam1.position.set(-0.2, b.y + 0.075, 0.28);
        const foam2 = new THREE.Mesh(G.box, M.waterFoam);
        foam2.scale.set(b.w * 0.45, 0.02, 0.12);
        foam2.position.set(0.4, b.y + 0.075, -0.32);
        g.add(frame, water, foam1, foam2);
        data.water = water;
        data.foams = [foam1, foam2];
      } else if (b.kind === 'line') {
        for (const px of [-b.w / 2, b.w / 2]) {
          const post = new THREE.Mesh(G.cyl, M.wood);
          post.scale.set(0.075, 0.72, 0.075);
          post.position.set(px, b.y + 0.08, 0);
          post.castShadow = true;
          const cap = new THREE.Mesh(G.box, M.wood);
          cap.scale.set(0.14, 0.09, td * 0.68);
          cap.position.set(px, b.y + 0.36, 0);
          g.add(post, cap);
        }
        const rope = new THREE.Mesh(G.cyl, M.rope);
        rope.rotation.z = Math.PI / 2;
        rope.scale.set(0.048, b.w, 0.048);
        rope.position.set(0, b.y, 0);
        const rope2 = new THREE.Mesh(G.cyl, M.rope);
        rope2.rotation.z = Math.PI / 2;
        rope2.scale.set(0.025, b.w, 0.025);
        rope2.position.set(0, b.y - 0.02, -0.36);
        g.add(rope, rope2);

        const shirts = [];
        const nS = 5;
        for (let k = 0; k < nS; k++) {
          const sx = -b.w * 0.38 + (k / (nS - 1)) * (b.w * 0.76);
          const pivot = new THREE.Group();
          pivot.position.set(sx, b.y - 0.02, -0.18 + (k % 2) * 0.14);
          const cloth = new THREE.Mesh(G.plane, M.shirts[(b.i * 3 + k) % M.shirts.length]);
          const cw = 0.42 + (k % 2) * 0.12, ch = 0.46 + ((k + 1) % 2) * 0.14;
          cloth.scale.set(cw, ch, 1);
          cloth.position.y = -ch / 2 - 0.02;
          pivot.add(cloth);
          g.add(pivot);
          shirts.push(pivot);
        }
        data.shirts = shirts;
      }
    }

    // Checkpoint / Finish Flag
    if (b.flag && (b.i > 0 || race)) {
      const fx = b.w / 2 - 0.28, fz = -bd / 2 + 0.24;
      const pole = new THREE.Mesh(G.cyl, M.pole);
      pole.scale.set(0.042, 2.7, 0.042);
      pole.position.set(fx, b.y + 1.35, fz);
      const finial = new THREE.Mesh(G.sphere, M.gold);
      finial.scale.setScalar(0.11);
      finial.position.set(fx, b.y + 2.72, fz);
      const flagMat = race ? M.flagCheck : (b.i <= v.flag ? M.flagGold : M.flagRed);
      const pennant = new THREE.Mesh(G.flag, flagMat);
      pennant.position.set(fx, b.y + 2.34, fz);
      g.add(pole, finial, pennant);
      data.pennant = pennant;
    }

    // Wide-gap indicator between prev and b
    if (b.wide && prev && laneIdx === 0) {
      const gapMidX = ((prev.x + prev.w / 2) + (b.x - b.w / 2)) / 2 - b.x;
      const gapY = Math.max(prev.y, b.y) + 0.9;
      const wg = new THREE.Group();
      wg.position.set(gapMidX, gapY, 0);
      const c1 = new THREE.Mesh(G.chev, M.chev);
      c1.position.x = -0.34;
      const c2 = new THREE.Mesh(G.chev, M.chev);
      c2.position.x = 0.28;
      const sign = new THREE.Mesh(G.plane, M.doubleSign);
      sign.scale.set(3.2, 0.8, 1);
      sign.position.set(0, 0.82, 0);
      wg.add(c1, c2, sign);
      g.add(wg);
      data.wideObj = wg;
    }

    // Collectible 3D Golden Stars over the gap before bed b
    const sList = RF.stars(v, b.i);
    for (const s of sList) {
      const sg = new THREE.Group();
      sg.position.set(s.x - b.x, s.y, 0);
      const starMesh = new THREE.Mesh(G.star, s.big ? M.starBig : M.starSmall);
      starMesh.scale.setScalar(s.big ? 1.42 : 1.0);
      sg.add(starMesh);
      if (s.big) {
        const halo = new THREE.Mesh(G.starHalo, M.starHalo);
        halo.scale.setScalar(1.3);
        sg.add(halo);
      }
      g.add(sg);
      data.stars.push({ mesh: sg, s });
    }

    this.townGroup.add(g);
    return data;
  }

  clearTown() {
    for (const slot of this.slots.values()) slot.g.removeFromParent();
    this.slots.clear();
    this.townKey = '';
  }

  // ------------------------------------------------------------ per-frame update
  frame(dt, s) {
    const v = RF.on(s) ? s.roof : null;
    if (!v) {
      if (this.active) this.clear();
      return;
    }

    if (!this.active) {
      this.active = true;
      this.camCut = true;
      this.lastStep = '';
      if (this.arena?.sun && !this.savedSun) {
        this.savedSun = {
          pos: this.arena.sun.position.clone(),
          tgt: this.arena.sun.target.position.clone(),
        };
      }
    }

    if (v.step !== this.lastStep) {
      if (v.step === 'play' || this.lastStep === '') this.camCut = true;
      this.lastStep = v.step;
    }

    // Hide default trampolines & default ground arena props while keeping sky visible
    for (const t of this.getTramps()) {
      if (t?.root && t.root.visible) t.root.visible = false;
      if (t?.miss) for (const m of t.miss) if (m.visible) m.visible = false;
    }
    if (this.arena?.root) {
      for (const c of this.arena.root.children) {
        if (c !== this.arena.sky && c.visible) {
          c.userData._rfHid = true;
          c.visible = false;
        }
      }
    }

    this.updateTop(v);
    this.init3D();
    if (!this.root) return;
    this.root.visible = true;

    const F = this.floor, L = F?.roof, T0 = RF.town(v);
    const race = v.kind === 'roofrace';
    const t = L ? RF.clock(F, this.session.now()) : (v.t || 0);
    const key = v.seed + ':' + v.kind;
    if (this.townKey !== key) {
      this.clearTown();
      this.townKey = key;
    }

    // Rolling window around active beds
    const beds = [v.P[0].bed, v.P[1].bed];
    if (L) beds.push(L.bed, L.hisBed);
    const minBed = Math.max(0, Math.min(...beds) - 3);
    const maxBed = Math.max(...beds) + 6;
    const lanes = race ? [0, 1] : [0];
    const keep = new Set();

    for (const laneIdx of lanes) {
      for (let i = minBed; i <= maxBed; i++) {
        const k = laneIdx + ':' + i;
        keep.add(k);
        let slot = this.slots.get(k);
        if (!slot) {
          const b = T0.at(i), prev = i > 0 ? T0.at(i - 1) : null;
          slot = this.makeSlot(v, b, prev, laneIdx, race);
          this.slots.set(k, slot);
        }

        // Update animated roof props
        const b = slot.b;
        if (slot.van) {
          const vx = RF.bedX(b, t);
          const dx = vx - slot.lastVanX;
          slot.lastVanX = vx;
          slot.van.position.x = vx - b.x;
          for (const w of slot.wheels) w.rotation.z -= dx / 0.38;
        }
        if (slot.awning) {
          const tear = v.tears?.[b.i] || 0;
          if (tear < 0) {
            // Torn: vanished / fading back near 0
            const back = clamp((tear + 0.6) / 0.6, 0, 1);
            slot.awning.visible = back > 0.05;
            slot.awning.scale.set(1, Math.max(0.05, back), 1);
            slot.awning.position.y = b.y - (1 - back) * 0.5;
          } else {
            slot.awning.visible = true;
            const sag = tear * 0.045;
            const shake = tear >= 3 ? Math.sin(t * 28) * 0.025 : 0;
            slot.awning.scale.set(1, 1, 1);
            slot.awning.position.set(shake, b.y - sag, 0);
            slot.awning.rotation.z = tear ? Math.sin(t * (6 + tear * 4)) * 0.015 * tear : 0;
          }
        }
        if (slot.water) {
          slot.water.position.y = b.y - 0.02 + Math.sin(t * 3.2 + b.i) * 0.025;
          slot.water.scale.y = 0.18 + Math.sin(t * 4.5 + b.i) * 0.018;
          slot.foams[0].position.x = -0.2 + Math.sin(t * 1.8 + b.i) * 0.35;
          slot.foams[1].position.x = 0.4 + Math.cos(t * 1.5 + b.i) * 0.3;
        }
        if (slot.shirts) {
          slot.shirts.forEach((sh, idx) => {
            sh.rotation.x = 0.12 + Math.sin(t * 3.1 + b.i + idx * 1.3) * 0.22;
            sh.rotation.z = Math.cos(t * 2.2 + idx) * 0.06;
          });
        }
        if (slot.pennant) {
          slot.pennant.rotation.y = Math.sin(t * 4.6 + b.i) * 0.24;
          if (!race) {
            const want = b.i <= v.flag ? this.M.flagGold : this.M.flagRed;
            if (slot.pennant.material !== want) slot.pennant.material = want;
          }
        }
        if (slot.wideObj) {
          slot.wideObj.children[0].position.x = -0.34 + Math.sin(t * 6) * 0.14;
          slot.wideObj.children[1].position.x = 0.28 + Math.sin(t * 6 - 0.5) * 0.14;
          const sPulse = 1 + Math.sin(t * 4) * 0.05;
          slot.wideObj.children[2].scale.set(3.2 * sPulse, 0.8 * sPulse, 1);
        }

        // Stars
        const gotKey = race ? b.i + '' + laneIdx : b.i;
        const mask = v.got?.[gotKey] || 0;
        for (const item of slot.stars) {
          const kBit = 1 << item.s.k;
          const taken = !!(mask & kBit) || ((!race || laneIdx === this.me) && !!L?.got?.[b.i + '/' + item.s.k]);
          item.mesh.visible = !taken;
          if (!taken) {
            item.mesh.rotation.y = t * (item.s.big ? 2.8 : 2.1) + item.s.k;
            item.mesh.position.y = item.s.y + Math.sin(t * 3.2 + b.i + item.s.k) * 0.09;
          }
        }
      }
    }

    // Recycle out-of-window slots
    for (const [k, slot] of this.slots) {
      if (!keep.has(k)) {
        slot.g.removeFromParent();
        this.slots.delete(k);
      }
    }

    // Next-roof landing ring for my gymnast
    const showRing = v.step === 'play' && !!L && !L.bub && !(race && L.bed >= RF.RACE);
    this.ringObj.visible = showRing;
    if (showRing) {
      const nb = T0.at(L.bed + 1);
      const rx = RF.bedX(nb, t), rz = RF.laneZ({ lane: race }, this.me);
      this.ringObj.position.set(rx, nb.y + 0.06, rz);
      const state = L.ring || 'low';
      const hex = state === 'go' ? '#5dff7a' : state === 'two' ? '#ffd23f' : '#ff7050';
      this.ringMat.color.set(hex);
      this.ringDiscMat.color.set(hex);
      const pulse = state === 'go' ? 1 + Math.sin(t * 8) * 0.09 : state === 'two' ? 1 + Math.sin(t * 6) * 0.07 : 0.94 + Math.sin(t * 4) * 0.03;
      this.ringObj.scale.set(pulse, 1, pulse);
      this.ringDiscMat.opacity = state === 'go' ? 0.28 : state === 'two' ? 0.24 : 0.14;
    }

    // Glowing pulsing RED RESCUE BUTTON
    const btnIdx = RF.button(v);
    this.btnObj.visible = btnIdx >= 0;
    if (btnIdx >= 0) {
      const bb = T0.at(btnIdx);
      this.btnObj.position.set(RF.bedX(bb, t), bb.y + 0.02, 0);
      const p = 0.5 + 0.5 * Math.sin(t * 7);
      this.btnCap.position.y = 0.13 + p * 0.05;
      this.btnCapMat.emissiveIntensity = 0.55 + p * 0.75;
      const rs = 1 + ((t * 1.4) % 1) * 0.9;
      this.btnRing.scale.set(rs, 1, rs);
      this.btnRingMat.opacity = (1 - ((t * 1.4) % 1)) * 0.85;
    }

    // Rescue bubbles around hanging gymnasts
    const V = this.getViews();
    for (let i = 0; i < 2; i++) {
      const bub = this.bubbles[i];
      const onBub = v.step === 'play' && (i === this.me ? (!!L?.bub || !!v.P[i].hang) : !!v.P[i].hang);
      bub.visible = onBub;
      if (onBub) {
        const gv = V?.[i];
        if (gv?.com) {
          bub.position.copy(gv.com);
        } else if (i === this.me && L?.bub) {
          bub.position.set(L.bub.x, L.bub.y, RF.laneZ({ lane: race }, i));
        }
        bub.scale.set(
          1 + Math.sin(t * 4.2 + i) * 0.045,
          1 - Math.sin(t * 4.2 + i) * 0.045,
          1 + Math.cos(t * 3.5 + i) * 0.045,
        );
      }
    }

    // Slide background buildings seamlessly around camera X (zero popping)
    const refX = this.camState.lx, bgStep = 8, baseSlot = Math.floor(refX / bgStep);
    this.bgGroup.position.x = baseSlot * bgStep;
    for (const m of this.bgBldgs) {
      const idx = m.userData.idx;
      const worldSlot = baseSlot + idx - 9;
      const bx = (idx - 9) * bgStep + (RF.hash(v.seed + 7, worldSlot) - 0.5) * 2.5;
      const bh = 9 + RF.hash(v.seed + 19, worldSlot) * 9;
      const bw = 5 + Math.floor(RF.hash(v.seed + 29, worldSlot) * 4.5);
      const bz = -15 - (Math.abs(worldSlot) % 3) * 5;
      m.scale.set(bw, bh, 4.5);
      m.position.set(bx, -6 + bh / 2, bz);
    }
  }

  // ------------------------------------------------------------ smooth rooftop tracking camera
  afterCam(dt, s) {
    if (!RF.on(s) || !this.st?.camPos || !this.st?.camLook) return;
    const v = s.roof, me = this.me, L = this.floor?.roof, T0 = RF.town(v);
    const V = this.getViews();
    const race = v.kind === 'roofrace';
    const myBedIdx = L ? L.bed : v.P[me].bed;
    const b0 = T0.at(myBedIdx), b1 = T0.at(myBedIdx + 1);
    const myV = V?.[me], broV = V?.[1 - me];
    const myX = myV?.com?.x ?? b0.x;
    const myY = myV?.com?.y ?? (b0.y + 1.2);
    const broX = broV?.com?.x ?? T0.at(v.P[1 - me].bed).x;
    const broY = broV?.com?.y ?? (T0.at(v.P[1 - me].bed).y + 1.2);

    let lx, ly, lz, cx, cy, cz;
    if (race) {
      const myZ = RF.laneZ({ lane: true }, me);
      const roofY = (b0.y + b1.y) * 0.5;
      const D = clamp(15.2 + Math.max(0, myY - roofY - 3.6) * 0.85, 14.8, 22.5);
      lx = myX + 3.2;
      ly = roofY + 1.45 + Math.max(0, myY - roofY - 2.6) * 0.4;
      lz = myZ * 0.45;
      cx = lx - 0.8;
      cy = ly + 1.65 + (D - 15.2) * 0.14;
      cz = myZ * 0.35 + D;
    } else {
      const spread = Math.abs(myX - broX);
      const midX = spread > 18 ? myX * 0.72 + broX * 0.28 : (myX + broX) * 0.5;
      const roofY = b0.y * 0.45 + b1.y * 0.55;
      const topY = Math.max(myY, broY);
      const D = clamp(
        15.6 + Math.min(spread, 18) * 0.55 + Math.max(0, topY - roofY - 4.0) * 0.75 + (b1.wide ? 2.2 : 0),
        15.2,
        26.5,
      );
      lx = midX + (b1.wide ? 3.5 : 2.8);
      ly = roofY + 1.55 + Math.max(0, topY - roofY - 3.0) * 0.36;
      lz = 0;
      cx = lx - 0.6;
      cy = ly + 1.4 + (D - 15.6) * 0.12;
      cz = D;
    }

    const C = this.camState;
    if (this.camCut) {
      C.cx = cx; C.cy = cy; C.cz = cz;
      C.lx = lx; C.ly = ly; C.lz = lz;
      this.camCut = false;
    } else {
      C.cx = ease(C.cx, cx, 5.2, dt);
      C.cy = ease(C.cy, cy, 4.5, dt);
      C.cz = ease(C.cz, cz, 3.6, dt);
      C.lx = ease(C.lx, lx, 6.0, dt);
      C.ly = ease(C.ly, ly, 4.8, dt);
      C.lz = ease(C.lz, lz, 4.5, dt);
    }

    this.st.camPos.set(C.cx, C.cy, C.cz);
    this.st.camLook.set(C.lx, C.ly, C.lz);

    if (this.st.camera && Math.abs(this.st.camera.fov - 38) > 0.02) {
      this.st.camera.fov = ease(this.st.camera.fov, 38, 5, dt);
      this.st.camera.updateProjectionMatrix();
    }

    // Keep sunlight shadow frustum centered on the active rooftops
    if (this.arena?.sun) {
      this.arena.sun.position.set(C.lx - 11, 21, 12);
      this.arena.sun.target.position.set(C.lx, 3.5, 0);
      this.arena.sun.target.updateMatrixWorld?.();
    }
  }

  clear() {
    this.active = false;
    this.was = {};
    this.page = 0;
    this.lastStep = '';
    this.camCut = true;
    this.show('#rfTop', false);
    if (this.root) this.root.visible = false;
    if (this.ringObj) this.ringObj.visible = false;
    if (this.btnObj) this.btnObj.visible = false;
    if (this.bubbles) for (const b of this.bubbles) b.visible = false;

    // Restore default trampolines & arena props
    for (const t of this.getTramps()) {
      if (t?.root) t.root.visible = true;
    }
    if (this.arena?.root) {
      for (const c of this.arena.root.children) {
        if (c.userData?._rfHid) {
          c.visible = true;
          delete c.userData._rfHid;
        }
      }
    }
    if (this.arena?.sun && this.savedSun) {
      this.arena.sun.position.copy(this.savedSun.pos);
      this.arena.sun.target.position.copy(this.savedSun.tgt);
      this.arena.sun.target.updateMatrixWorld?.();
      this.savedSun = null;
    }
  }
}
