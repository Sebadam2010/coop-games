// DOUBLE BOUNCE: Slam Dunk & Slam Dunk Duel view (3D hoops, basketball, aim arc, FX, HUD, screens).
// Pure module importable in Node (no direct three.js or kit imports; DOM guarded). Never mutates game state.
import * as D from './mode-dunk.js';

export const SFX = [
  'air_whistle', 'ball_brass', 'ball_drop', 'ball_hit', 'ball_whoosh', 'bounce_big',
  'caught', 'clock_bong', 'crowd_cheer', 'crowd_clap', 'crowd_gasp', 'crowd_ooh',
  'fire_whoosh', 'li_clink', 'li_puff', 'li_whoosh', 'lose', 'pass_perfect',
  'ready', 'score_ding', 'squash', 'tick', 'ui_click', 'win_big', 'win_epic',
  'win_small', 'wood_break',
];

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const BEDY = 1.15;
const ARC_MAX = 44;
const MEDAL_NAME = ['No medal', 'Bronze!', 'Silver!', 'Gold!'];

const CSS = `
#dk{position:absolute;inset:0;pointer-events:none}#dk [hidden]{display:none!important}
#dkTop{position:absolute;left:50%;top:calc(10px*var(--z));transform:translateX(-50%);display:flex;align-items:center;gap:calc(12px*var(--z));background:#1c1330df;border-radius:calc(14px*var(--z));padding:calc(5px*var(--z)) calc(16px*var(--z));font:400 calc(22px*var(--z))/1.1 Bungee;color:#fff;white-space:nowrap;box-shadow:0 6px 20px #0006;border:2px solid #ffffff1c}
#dkTop.dkhit{animation:dkhit .45s}@keyframes dkhit{30%{transform:translateX(-50%) scale(1.12)}}
#dkTop.dkgold{border-color:#ffd23f;box-shadow:0 0 22px #ffd23f66}
#dkTop .dksc{font-size:calc(28px*var(--z));color:var(--gold)}#dkTop .dksc small{font:800 calc(13px*var(--z)) Outfit;color:#ffffffb8;margin-left:4px;letter-spacing:.5px}
#dkTop .dktr{font:800 calc(16px*var(--z)) Outfit;color:#dce8ff;background:#ffffff16;border-radius:calc(8px*var(--z));padding:calc(3px*var(--z)) calc(9px*var(--z))}
#dkTop .dkch{font:400 calc(18px*var(--z))/1 Bungee;color:#1c1330;background:#7dff8a;border-radius:calc(8px*var(--z));padding:calc(4px*var(--z)) calc(9px*var(--z));animation:dkpop .28s}
#dkTop .dkgld{font:400 calc(17px*var(--z))/1 Bungee;color:#1c1330;background:linear-gradient(90deg,#ffe47a,#ffb82e);border-radius:calc(8px*var(--z));padding:calc(4px*var(--z)) calc(10px*var(--z));box-shadow:0 0 12px #ffd23f88}
@keyframes dkpop{0%{transform:scale(.6)}65%{transform:scale(1.15)}}
#dkTop .dks{font-style:normal;display:inline-flex;align-items:center;gap:calc(7px*var(--z));color:var(--c);padding:calc(2px*var(--z)) calc(8px*var(--z));border-radius:calc(9px*var(--z));border:2px solid transparent;transition:border-color .15s,background .15s}
#dkTop .dks b{font-size:calc(28px*var(--z));color:#fff}#dkTop .dks span{font:800 calc(15px*var(--z)) Outfit;opacity:.9}
#dkTop .dks.dkhold{border-color:var(--c);background:#ffffff18;box-shadow:0 0 12px color-mix(in srgb,var(--c) 55%,transparent)}
#dkTop .dkballi{width:calc(18px*var(--z));height:calc(18px*var(--z));display:inline-block;flex:none}
#dkTop .dkto{font:800 calc(13px*var(--z)) Outfit;color:#ffffff88;letter-spacing:.5px}
.dkbadge{display:inline-flex;align-items:center;gap:calc(5px*var(--z));font:400 calc(16px*var(--z))/1 Bungee;color:var(--gold);flex:none}
.dkbadge .medal.s{width:calc(22px*var(--z));height:calc(22px*var(--z));font-size:calc(12px*var(--z))}
.dkpic svg{width:100%;display:block;border-radius:calc(14px*var(--z))}
.dkline{font:800 calc(21px*var(--z))/1.25 Outfit!important;margin-top:calc(8px*var(--z))!important}
.dknum{opacity:.7;font:700 calc(15px*var(--z)) Outfit}
.dkdots{display:flex;gap:8px;justify-content:center;margin-top:9px;font-weight:800}
.dkdots i{font-style:normal;border:2px solid var(--c);border-radius:9px;padding:1px 10px;opacity:.6}
.dkdots i.ok{background:var(--c);color:#fff;opacity:1}
.dkgoal{display:flex;align-items:center;gap:calc(6px*var(--z));margin-top:calc(5px*var(--z));font:700 calc(15px*var(--z)) Outfit;color:#dce8ff}
.dkgoal b{font:400 calc(20px*var(--z))/1 Bungee;color:#fff}.dkgoal .dkng{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-size:calc(14px*var(--z))}
.dkgoal .medal.s{width:calc(19px*var(--z));height:calc(19px*var(--z));font-size:calc(11px*var(--z))}
.dkpips{display:flex;gap:calc(4px*var(--z));margin-top:calc(7px*var(--z))}
.dkpips u{flex:1;height:calc(14px*var(--z));border-radius:calc(5px*var(--z));background:#ffffff24;text-decoration:none;position:relative;transition:background .2s,transform .2s}
.dkpips u.on{background:#7dff8a}.dkpips u.miss{background:#ff6a5a}.dkpips u.now{outline:2px solid #fff;background:#ffffff55}
.dkpips u.gold{background:linear-gradient(135deg,#ffe270,#ffae19);box-shadow:0 0 8px #ffd23f88}.dkpips u.gold.on{box-shadow:0 0 12px #ffd23f}
.dkrow{margin-top:calc(6px*var(--z));color:var(--c);font-weight:800;display:flex;justify-content:space-between;align-items:baseline}
.dkrow b{font:400 calc(24px*var(--z))/1 Bungee}.dkbar{height:calc(9px*var(--z));background:#ffffff20;border-radius:9px;overflow:hidden;margin-top:3px}
.dkbar i{display:block;height:100%;background:var(--c);border-radius:9px;transition:width .25s}
.dkend{display:grid;grid-template-columns:1fr 1fr;gap:calc(10px*var(--z));margin:calc(10px*var(--z)) 0}
.dkend div{border:2px solid var(--c);border-radius:calc(14px*var(--z));padding:calc(8px*var(--z)) calc(10px*var(--z));background:#ffffff08}
.dkend b{display:block;font:400 calc(34px*var(--z))/1.1 Bungee;color:var(--c)}
.dkend small{display:block;font:600 calc(14px*var(--z))/1.35 Outfit;opacity:.9;margin-top:3px}
.dkstats{display:flex;flex-wrap:wrap;justify-content:center;gap:calc(6px*var(--z));margin:calc(8px*var(--z)) 0;font:700 calc(14px*var(--z)) Outfit}
.dkstats span{background:#ffffff14;border-radius:calc(8px*var(--z));padding:calc(3px*var(--z)) calc(9px*var(--z))}
.dkstats b{color:var(--gold);margin-left:3px}
.dkgoals{display:flex;justify-content:center;gap:calc(12px*var(--z));margin:calc(6px*var(--z)) 0;font:700 calc(15px*var(--z)) Outfit}
.dkgoals span{display:inline-flex;align-items:center;gap:5px;opacity:.55}.dkgoals span.hit{opacity:1;color:var(--gold)}
.dkgoals .medal.s{width:calc(20px*var(--z));height:calc(20px*var(--z));font-size:calc(11px*var(--z))}
`;

const BALL_ICON = '<svg class="dkballi" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ef6d2b" stroke="#1c1330" stroke-width="2"/><path d="M2 12h20M12 2v20M5 5.5c3.5 3.8 3.5 9.2 0 13M19 5.5c-3.5 3.8-3.5 9.2 0 13" fill="none" stroke="#1c1330" stroke-width="1.7"/></svg>';

function makeBallTexture(THREE, gold = false) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d'); if (!g) return null;
  g.fillStyle = gold ? '#f7c53b' : '#e66424';
  g.fillRect(0, 0, 512, 256);
  // Subtle basketball pebbling
  g.fillStyle = gold ? 'rgba(255,248,196,0.22)' : 'rgba(60,18,4,0.13)';
  for (let i = 0; i < 600; i++) {
    const x = (i * 73) % 512, y = (i * 41) % 256;
    g.fillRect(x, y, 2, 2);
  }
  // Highlight band for golden ball
  if (gold) {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, 'rgba(255,255,220,0.35)');
    gr.addColorStop(.5, 'rgba(255,200,40,0.0)');
    gr.addColorStop(1, 'rgba(140,80,0,0.35)');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  }
  // Seams: equator, two meridians, and curved side ribs
  g.strokeStyle = gold ? '#7a4b00' : '#24140e';
  g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 128); g.lineTo(512, 128); g.stroke();
  g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(384, 0); g.lineTo(384, 256); g.stroke();
  g.lineWidth = 6;
  for (const s of [-1, 1]) {
    g.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const y = 128 + s * (58 + 38 * Math.cos((x / 512) * Math.PI * 2));
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function makeNetTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'); if (!g) return null;
  g.clearRect(0, 0, 256, 128);
  g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.lineCap = 'round';
  // Top cord band
  g.beginPath(); g.moveTo(0, 6); g.lineTo(256, 6); g.stroke();
  // Diagonal diamond mesh
  const step = 32;
  g.lineWidth = 4.2;
  for (let x = -128; x <= 384; x += step) {
    g.beginPath(); g.moveTo(x, 6); g.lineTo(x + 118, 122); g.stroke();
    g.beginPath(); g.moveTo(x, 6); g.lineTo(x - 118, 122); g.stroke();
  }
  // Bottom loop trim
  g.lineWidth = 4;
  g.beginPath();
  for (let x = 0; x <= 256; x += 16) {
    g.moveTo(x, 120); g.quadraticCurveTo(x + 8, 127, x + 16, 120);
  }
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

export class DunkView {
  constructor(ctx) {
    Object.assign(this, ctx);
    this.kind = '';
    this.page = 0;
    this.was = {};
    this.focus = null;
    this.redraw = false;
    this.worldBuilt = false;
    this.hoopFx = [
      { swish: 0, dir: 0, jolt: 0, flash: 0 },
      { swish: 0, dir: 0, jolt: 0, flash: 0 },
    ];
    this.ballRot = { x: 0, y: 0, z: 0 };
    this.goldBanner = -1;
    this.sparkT = 0;

    const T = this;
    if (typeof document !== 'undefined') {
      const style = document.createElement('style');
      style.textContent = CSS;
      document.head.append(style);
      const el = this.el = document.createElement('div');
      el.id = 'dk';
      el.innerHTML = '<div id="dkTop" hidden></div>';
      document.querySelector('#hud')?.append(el);
      this.q = (sel) => el.querySelector(sel);
      document.addEventListener?.('click', (e) => {
        const b = e.target.closest?.('[data-dk]');
        if (b) {
          T.sound?.play('ui_click', { vol: .6 });
          T.turn(b.dataset.dk);
        }
      });
    }

    const mine = (i) => i === T.me;
    const col = (i) => T.team?.[i]?.css || (i ? '#35a7ff' : '#ff8a1f');
    const snd = (n, v = .6, r = 1, p = 0) => T.sound?.play(n, { vol: v, rate: r, pan: p });
    const P = (i) => T.views?.()?.[i]?.com?.clone?.() || null;
    const pop = (i, text, c, size = 32) => {
      const p = P(i); if (!p || !T.st?.pop) return;
      p.y += .85;
      T.st.pop(text, p, { col: c, size: size * (T.hz?.() || 1), sec: 1.3 });
    };
    const hoopPos = (i) => {
      const s = T.session?.s, K = T.floor?.dk;
      const h = K?.h || s?.dunk?.h; if (!h || !T.THREE) return null;
      const t = K ? K.t : (s?.dunk?.t || 0);
      const r = D.hoop(h, h.kind === 'dunkvs' ? 0 : i, t);
      return new T.THREE.Vector3(r.x, r.y, 0);
    };

    this.on = {
      dkmode: () => { T.clear(); snd('ready', .55); },
      dkok: (d) => snd('tick', d.on ? .5 : .25),
      dkball: () => {},
      dkslam: (d) => {
        const vs = T.session?.s?.dunk?.kind === 'dunkvs', hi = vs ? 0 : d.who;
        const fx = T.hoopFx[hi]; fx.swish = 1; fx.jolt = 1; fx.dir = vs ? (d.who ? -1 : 1) : (d.who ? -1 : 1);
        snd('fire_whoosh', .7, d.g ? 1.15 : 1);
        snd('wood_break', .55, .95);
        if (d.g) snd('ball_brass', .65, 1.1);
        T.st?.shake(mine(d.who) ? .32 : .18);
        const hp = hoopPos(hi);
        if (hp && T.st) {
          T.st.ring(hp, d.g ? '#ffd23f' : col(d.who), d.g ? 2.4 : 1.9, .48, false);
          T.st.parts?.burst({ pos: hp, n: d.g ? 34 : 24, shape: 'spark', col: d.g ? ['#ffd23f', '#fff', '#ff8a1f'] : [col(d.who), '#ffd23f', '#fff'], size: .12, speed: 4.8, up: 3.2, life: .75 });
        }
        const title = d.up ? 'UPSIDE DOWN SLAM!' : d.g ? 'GOLDEN SLAM!' : 'SLAM DUNK!';
        const sub = d.c ? `x${1 + d.c} chain · Land on your feet!` : 'Land on your feet!';
        T.shout?.(title, mine(d.who) ? sub : (d.c ? `x${1 + d.c} chain` : ''), d.g ? '#ffd23f' : col(d.who), 1.5);
        T.arena?.cheer(.55);
      },
      dkpts: (d) => {
        const vs = T.session?.s?.dunk?.kind === 'dunkvs', hi = vs ? 0 : d.who;
        if (d.how === 'shot') {
          const fx = T.hoopFx[hi]; fx.swish = .85; fx.jolt = .35;
          const hp = hoopPos(hi);
          if (hp && T.st) {
            T.st.ring(hp, d.g ? '#ffd23f' : '#7dff8a', 1.7, .42, false);
            T.st.parts?.burst({ pos: hp, n: 20, shape: 'spark', col: [col(d.who), '#7dff8a', '#ffd23f'], size: .1, speed: 3.6, up: 2.5, life: .65 });
          }
        }
        const steps = clamp(Math.round(d.t / 2), 2, 12);
        T.sound?.ladder('score_ding', steps, { vol: .6 });
        if (d.g) snd('ball_brass', .6, 1.2);
        if (d.g || d.t >= 20) { snd('win_small', .5); snd('crowd_cheer', .55); T.arena?.cheer(.95); }
        else if (d.how === 'slam' || d.t >= 6) { snd('crowd_clap', .45); T.arena?.cheer(.55); }
        else T.arena?.cheer(.3);
        const parts = [];
        if (d.how === 'slam' && d.name && d.tr) parts.push(`${d.name} +${d.tr}`);
        if (d.c > 0) parts.push(`x${1 + d.c} pass`);
        if (d.g) parts.push('x2 GOLDEN');
        const head = d.how === 'slam'
          ? (d.g ? `GOLDEN DUNK! +${d.t}` : d.up ? `INVERTED! +${d.t}` : `DUNK! +${d.t}`)
          : `${(d.name || 'SHOT').toUpperCase()}! +${d.t}`;
        T.shout?.(head, parts.join(' · '), d.g ? '#ffd23f' : col(d.who), d.g ? 2.1 : 1.5);
        pop(d.who, '+' + d.t, d.g ? '#ffd23f' : col(d.who), d.g || d.t >= 15 ? 40 : 32);
        T.pulseTop();
      },
      dkmiss: (d) => {
        const vs = T.session?.s?.dunk?.kind === 'dunkvs';
        snd('crowd_ooh', .5);
        if (d.why === 'fell') snd('squash', .55); else snd('ball_drop', .55, .85);
        T.arena?.gasp?.();
        if (d.why === 'fell') {
          T.shout?.(mine(d.who) ? 'FELL ON LANDING' : 'HE FELL', 'Dunk did not count', '#ff8a7a', 1.6);
          pop(d.who, 'NO COUNT!', '#ff8a7a', 34);
        } else {
          T.shout?.('BALL DROPPED', vs ? 'New ball coming' : 'Try lost', '#ffd0b0', 1.3);
        }
      },
      dkhoop: (d) => {
        snd('li_whoosh', .42, d.up ? 1.25 : .8);
        for (const fx of T.hoopFx) fx.flash = d.up ? 1 : -1;
      },
      dkend: (d) => {
        const s = T.session?.s, vs = s?.dunk?.kind === 'dunkvs';
        if (vs) {
          const w = mine(d.won);
          snd(w ? 'win_epic' : 'lose', .65);
          snd('crowd_cheer', .6);
          T.arena?.cheer(1);
          T.say?.(w ? 'win' : 'lose', 2);
          T.confetti?.();
        } else {
          const m = d.medal || 0;
          snd(m ? ['', 'win_small', 'win_big', 'win_epic'][m] : 'lose', .65);
          if (m > 0) {
            snd('crowd_cheer', .6);
            T.arena?.cheer(1);
            T.arena?.wave?.();
            T.say?.('win', 2);
            T.confetti?.();
          } else {
            T.arena?.gasp?.();
            T.say?.('lose', 2);
          }
        }
      },
    };
  }

  who(i) { return i === this.me ? 'You' : 'Your brother'; }
  css(i) { return `--c:${this.team?.[i]?.css || (i ? '#35a7ff' : '#ff8a1f')}`; }
  pages(kind) { return D.pages(kind); }

  isGolden(v) {
    if (!v || v.kind !== 'dunk' || v.step !== 'play') return false;
    const pend = v.pend ? v.pend.filter(Boolean) : [];
    return v.used + pend.length === D.D.tries - 1 || pend.some((p) => p.g);
  }

  pulseTop() {
    const e = this.q?.('#dkTop'); if (!e) return;
    e.classList.remove('dkhit'); void e.offsetWidth; e.classList.add('dkhit');
  }

  buttons(side, s) {
    if (side === 'together') {
      const k = D.KINDS.dunk, best = s?.dkrec?.best || 0, m = best ? D.medal(best) : 0;
      const badge = best ? `<span class="dkbadge"><span class="medal s m${m}">${m || ''}</span><b>${best}</b></span>` : '';
      return `<button class="go" data-a="dunk"><span>${k.name}<small>${k.line}</small></span>${badge}</button>`;
    }
    if (side === 'against') {
      const k = D.KINDS.dunkvs, w = s?.dkw, badge = w && (w[0] || w[1]) ? `<span class="dkbadge">${w[this.me]}-${w[1 - this.me]}</span>` : '';
      return `<button class="go" data-a="dunkvs"><span>${k.name}<small>${k.line}</small></span>${badge}</button>`;
    }
    return '';
  }

  dots(v) {
    return `<span class="dkdots">${[0, 1].map((i) => `<i style="${this.css(i)}" class="${v.ok[i] ? 'ok' : ''}">${this.who(i)}</i>`).join('')}</span>`;
  }

  turn(k) {
    const s = this.session?.s; if (!D.on(s) || s.dunk.step !== 'intro') return false;
    const n = D.pages(s.dunk.kind).length;
    if (k === 'back') this.page = Math.max(0, this.page - 1);
    else if (k === 'skip') { this.page = n - 1; if (!s.dunk.ok[this.me]) this.session.act({ a: 'ready' }); }
    else if (this.page < n - 1) this.page++;
    else this.session.act({ a: 'ready' });
    this.redraw = true;
    return true;
  }

  key(code) {
    const s = this.session?.s; if (!D.on(s)) return false;
    if (s.dunk.step === 'intro') {
      const n = D.pages(s.dunk.kind).length;
      if (code === 'Enter') return this.turn('next');
      if (code === 'ArrowRight') return this.page < n - 1 && this.turn('next');
      if (code === 'ArrowLeft') return this.turn('back');
      return false;
    }
    const a = D.key(s, this.me, code); if (!a) return false;
    this.session.act(a);
    return true;
  }

  screen(s) {
    const v = s.dunk, me = this.me;
    if (v.step === 'intro') {
      const L = D.pages(v.kind), n = L.length, i = Math.min(this.page, n - 1);
      return `<h2>${D.KINDS[v.kind].name}</h2>`
        + `<div class="dkpic">${L[i].svg}</div>`
        + `<p class="dkline">${L[i].text}</p>`
        + `<p class="dknum">${i + 1} of ${n}</p>`
        + `<div class="row">${i ? '<button class="btn alt" data-dk="back">BACK</button>' : ''}`
        + `<button class="btn" data-dk="next">${i < n - 1 ? 'ENTER: NEXT' : v.ok[me] ? 'ENTER: not ready' : 'ENTER: START'}</button>`
        + `${i < n - 1 && !v.ok[me] ? '<button class="btn alt" data-dk="skip">Skip</button>' : ''}<button class="btn alt" data-a="menu">Menu</button></div>`
        + this.dots(v);
    }
    if (v.step !== 'end') return '';
    const st = v.stat || { slam: [0, 0], shot: [0, 0], drop: 0, fell: [0, 0], pass: 0, chain: 0, knock: [0, 0], up: 0 };
    const two = (fn) => `<div class="dkend">${[0, 1].map((i) => `<div style="${this.css(i)}">${this.who(i)}${fn(i)}</div>`).join('')}</div>`;
    let h = '';
    if (v.kind === 'dunk') {
      const m = D.medal(v.pts), slams = st.slam[0] + st.slam[1], shots = st.shot[0] + st.shot[1], falls = st.fell[0] + st.fell[1];
      h += `<h2>${MEDAL_NAME[m]}</h2>`
        + `<div class="medal m${m}">${m || ''}</div>`
        + `<p class="hw">${v.pts} points${v.rec ? ' <b class="nb">New best!</b>' : ''}</p>`
        + `<div class="dkgoals">${D.GOALS.map((g, idx) => `<span class="${v.pts >= g ? 'hit' : ''}"><span class="medal s m${idx + 1}">${idx + 1}</span>${g}</span>`).join('')}</div>`
        + two((i) => `<b>${v.sc[i]}</b><small>${st.slam[i]} dunk${st.slam[i] === 1 ? '' : 's'} · ${st.shot[i]} shot${st.shot[i] === 1 ? '' : 's'}${st.fell[i] ? ` · ${st.fell[i]} fall${st.fell[i] === 1 ? '' : 's'}` : ''}</small>`)
        + `<div class="dkstats">`
        + `<span>Dunks<b>${slams}</b></span>`
        + `<span>Shots<b>${shots}</b></span>`
        + `<span>Passes<b>${st.pass}</b></span>`
        + `<span>Best chain<b>x${1 + st.chain}</b></span>`
        + (st.up ? `<span>Inverted<b>${st.up}</b></span>` : '')
        + `<span>Drops<b>${st.drop}</b></span>`
        + `<span>Falls<b>${falls}</b></span>`
        + `</div>`
        + `<p>Best score: ${s.dkrec?.best ?? v.pts}</p>`;
    } else {
      const W = s.dkw || [0, 0];
      h += `<h2>${v.won === me ? 'You win!' : 'Your brother wins!'}</h2>`
        + two((i) => `<b>${v.sc[i]}</b><small>${st.slam[i]} dunk${st.slam[i] === 1 ? '' : 's'} · ${st.shot[i]} shot${st.shot[i] === 1 ? '' : 's'}<br>${st.knock[i]} steal${st.knock[i] === 1 ? '' : 's'}${st.fell[i] ? ` · ${st.fell[i]} fall${st.fell[i] === 1 ? '' : 's'}` : ''}</small>`)
        + `<div class="dkstats">`
        + `<span>Dunks<b>${st.slam[0] + st.slam[1]}</b></span>`
        + `<span>Shots<b>${st.shot[0] + st.shot[1]}</b></span>`
        + `<span>Steals<b>${st.knock[0] + st.knock[1]}</b></span>`
        + (st.fell[0] + st.fell[1] ? `<span>Falls<b>${st.fell[0] + st.fell[1]}</b></span>` : '')
        + `</div>`
        + `<p>Matches won: you ${W[me]}, your brother ${W[1 - me]}.</p>`;
    }
    return h
      + `<div class="row"><button class="btn" data-a="dkagain">ENTER: ${v.ok[me] ? 'not yet' : 'play again'}</button><button class="btn alt" data-a="menu">Menu</button></div>`
      + this.dots(v);
  }

  todo(v) {
    if (v.step !== 'play') return 'Get ready.';
    const K = this.floor?.dk, b = K?.b, me = this.me, vs = v.kind === 'dunkvs';
    if (K?.slam) return 'Land on your feet!';
    if (!b) return 'Hold E to catch.';
    if (b.h === me) {
      if (vs) return K.line?.ok ? 'Let go of E to shoot, or fly over hoop to dunk.' : 'Fly over hoop to dunk. Let go of E to shoot.';
      if (K.line?.ok) return 'Let go of E to pass, or fly over hoop to dunk.';
      return b.c > 0 ? 'Fly over hoop to dunk! Or let go of E to pass.' : 'Let go of E to throw. Fly over hoop to dunk.';
    }
    if (b.h === 1 - me) return vs ? 'Hold E near him to knock it loose.' : 'Jump up & hold E to catch his pass.';
    if (b.dead) return 'Ball dropped...';
    return 'Hold E to catch.';
  }

  card(s) {
    const v = s.dunk, do1 = `<b>${this.todo(v)}</b>`;
    if (v.kind === 'dunk') {
      const m = D.medal(v.pts), nextIdx = Math.min(2, m), nextGoal = D.GOALS[nextIdx];
      const nextHtml = m >= 3
        ? '<span class="dkng"><span class="medal s m3">3</span>Gold!</span>'
        : `<span class="dkng"><span class="medal s m${nextIdx + 1}">${nextIdx + 1}</span>${nextGoal}</span>`;
      const goalLine = `<div class="dkgoal">Score <b>${v.pts}</b>${nextHtml}</div>`;
      const pips = Array.from({ length: D.D.tries }, (_, k) => {
        const isLast = k === D.D.tries - 1;
        const done = k < v.used;
        const now = k === v.used && v.step === 'play';
        const cls = `${done ? 'on' : now ? 'now' : ''}${isLast ? ' gold' : ''}`.trim();
        return `<u class="${cls}"${isLast ? ' title="Golden 10th ball: 2x points"' : ''}></u>`;
      }).join('');
      return [D.KINDS.dunk.name, do1 + goalLine, pips, 'dkpips'];
    }
    const rows = [0, 1].map((i) => {
      const pct = clamp((v.sc[i] / D.D.to) * 100, 0, 100).toFixed(1);
      return `<div style="${this.css(i)}"><div class="dkrow"><span>${this.who(i)}</span><b>${v.sc[i]}</b></div><div class="dkbar"><i style="width:${pct}%"></i></div></div>`;
    }).join('');
    return [D.KINDS.dunkvs.name, `${do1}<br>First to ${D.D.to}. Dunk 2+, shot 1.`, rows, ''];
  }

  set(id, html) {
    if (this.was[id] === html) return false;
    this.was[id] = html;
    const e = this.q?.(id); if (e) e.innerHTML = html;
    return true;
  }

  show(id, on) {
    const e = this.q?.(id);
    if (e && e.hidden === on) e.hidden = !on;
  }

  top(v) {
    const live = v.step === 'play';
    this.show('#dkTop', live);
    if (!live) return;
    const K = this.floor?.dk, b = K?.b, el = this.q?.('#dkTop');
    if (v.kind === 'dunk') {
      const left = Math.max(0, D.D.tries - v.used);
      const chain = b && b.c > 0 && b.clean !== false ? b.c : 0;
      const gold = this.isGolden(v);
      el?.classList.toggle('dkgold', gold);
      const html = `<span class="dksc">${v.pts}<small>PTS</small></span>`
        + `<span class="dktr">${left} ${left === 1 ? 'try' : 'tries'} left</span>`
        + (chain ? `<span class="dkch">x${1 + chain} PASS</span>` : '')
        + (gold ? '<span class="dkgld">&#9733; GOLDEN 2x</span>' : '');
      this.set('#dkTop', html);
    } else {
      el?.classList.remove('dkgold');
      const h0 = b?.h === 0, h1 = b?.h === 1;
      const html = `<i class="dks ${h0 ? 'dkhold' : ''}" style="${this.css(0)}">${h0 ? BALL_ICON : ''}<span>${this.who(0)}</span><b>${v.sc[0]}</b></i>`
        + `<span class="dkto">TO ${D.D.to}</span>`
        + `<i class="dks ${h1 ? 'dkhold' : ''}" style="${this.css(1)}"><b>${v.sc[1]}</b><span>${this.who(1)}</span>${h1 ? BALL_ICON : ''}</i>`;
      this.set('#dkTop', html);
    }
  }

  // ------------------------------------------------------------ 3D objects
  buildWorld() {
    if (this.worldBuilt || !this.THREE || !this.st?.scene) return;
    this.worldBuilt = true;
    const THREE = this.THREE, scene = this.st.scene;
    const root = this.grp = new THREE.Group();
    root.visible = false;
    scene.add(root);

    const netTex = makeNetTexture(THREE);
    const poleMat = new THREE.MeshStandardMaterial({ color: '#394356', roughness: .42, metalness: .65 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#dff2ff', transparent: true, opacity: .34, roughness: .12, metalness: .15, depthWrite: false });
    const frameMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .35, metalness: .15 });
    const targetMat = new THREE.MeshBasicMaterial({ color: '#ff4433' });
    const rimGeo = new THREE.TorusGeometry(D.RING, .024, 14, 40);
    const haloGeo = new THREE.TorusGeometry(D.RING + .075, .014, 8, 36);
    const netGeo = new THREE.CylinderGeometry(D.RING * .95, D.RING * .56, .48, 18, 4, true);

    this.hoopMeshes = [0, 1].map(() => {
      const hRoot = new THREE.Group();
      const rimMat = new THREE.MeshStandardMaterial({ color: '#ff521f', roughness: .28, metalness: .45, emissive: '#000000', emissiveIntensity: 0 });
      const haloMat = new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: .85 });
      const netMat = netTex
        ? new THREE.MeshBasicMaterial({ map: netTex, color: '#ffffff', transparent: true, alphaTest: .12, side: 2, depthWrite: false })
        : new THREE.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: .8 });

      const rimGroup = new THREE.Group();
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.castShadow = true;
      rimGroup.add(rim);

      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = Math.PI / 2;
      halo.visible = false;
      rimGroup.add(halo);

      const netPivot = new THREE.Group();
      const net = new THREE.Mesh(netGeo, netMat);
      net.position.y = -.24;
      netPivot.add(net);
      rimGroup.add(netPivot);
      hRoot.add(rimGroup);

      // Outer hoop backboard + boom arm (repositioned along side ±1 in updateWorld)
      const boardGroup = new THREE.Group();
      const glass = new THREE.Mesh(new THREE.BoxGeometry(.04, 1.07, 1.32), glassMat);
      glass.position.set(0, .415, 0);
      boardGroup.add(glass);

      // Outer white border frame around the glass
      const bTop = new THREE.Mesh(new THREE.BoxGeometry(.05, .045, 1.36), frameMat); bTop.position.set(0, .95, 0);
      const bBot = new THREE.Mesh(new THREE.BoxGeometry(.05, .045, 1.36), frameMat); bBot.position.set(0, -.12, 0);
      const bFront = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.11, .045), frameMat); bFront.position.set(0, .415, .66);
      const bBack = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.11, .045), frameMat); bBack.position.set(0, .415, -.66);
      boardGroup.add(bTop, bBot, bFront, bBack);

      // Red shooter's target square on inner face
      const target = new THREE.Group();
      const tTop = new THREE.Mesh(new THREE.BoxGeometry(.016, .032, .44), targetMat); tTop.position.set(0, .38, 0);
      const tBot = new THREE.Mesh(new THREE.BoxGeometry(.016, .032, .44), targetMat); tBot.position.set(0, .04, 0);
      const tL = new THREE.Mesh(new THREE.BoxGeometry(.016, .37, .032), targetMat); tL.position.set(0, .21, .205);
      const tR = new THREE.Mesh(new THREE.BoxGeometry(.016, .37, .032), targetMat); tR.position.set(0, .21, -.205);
      target.add(tTop, tBot, tL, tR);
      boardGroup.add(target);

      // Neck bracket connecting rim to backboard & boom extending out of frame
      const neck = new THREE.Mesh(new THREE.BoxGeometry(.14, .06, .16), poleMat);
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(.045, .055, 4.5, 10), poleMat);
      boom.rotation.z = Math.PI / 2;
      const clampBox = new THREE.Mesh(new THREE.BoxGeometry(.12, .24, .24), poleMat);
      boardGroup.add(neck, boom, clampBox);
      hRoot.add(boardGroup);

      // Central duel hoop overhead hanging mast (behind the rim along -Z so ball never clips it)
      const mastGroup = new THREE.Group();
      const rearArm = new THREE.Mesh(new THREE.BoxGeometry(.08, .06, .28), poleMat);
      rearArm.position.set(0, .01, -(D.RING + .14));
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .18, 12), poleMat);
      collar.position.set(0, .05, -(D.RING + .28));
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, 7.5, 10), poleMat);
      pole.position.set(0, 3.8, -(D.RING + .28));
      const accentRing = new THREE.Mesh(new THREE.TorusGeometry(.11, .016, 8, 24), haloMat);
      accentRing.rotation.x = Math.PI / 2;
      accentRing.position.set(0, .14, -(D.RING + .28));
      mastGroup.add(rearArm, collar, pole, accentRing);
      hRoot.add(mastGroup);

      root.add(hRoot);
      return { root: hRoot, rimGroup, rimMat, halo, netPivot, boardGroup, glass, bTop, bBot, bFront, bBack, target, neck, boom, clampBox, mastGroup };
    });

    // Basketball mesh + textures (standard orange & golden 10th ball)
    this.ballTex = makeBallTexture(THREE, false);
    this.goldTex = makeBallTexture(THREE, true);
    this.ballMat = new THREE.MeshStandardMaterial({
      map: this.ballTex || null,
      color: this.ballTex ? '#ffffff' : '#e66424',
      roughness: .55,
      metalness: .06,
      emissive: '#000000',
      emissiveIntensity: 0,
    });
    this.ballMesh = new THREE.Mesh(new THREE.SphereGeometry(D.BALL, 28, 20), this.ballMat);
    this.ballMesh.castShadow = true;
    this.ballMesh.visible = false;
    root.add(this.ballMesh);

    // Subtle soft ground/bed shadow under the ball
    this.ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(D.BALL * 1.15, 20),
      new THREE.MeshBasicMaterial({ color: '#0b0710', transparent: true, opacity: .28, depthWrite: false })
    );
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.visible = false;
    root.add(this.ballShadow);

    // Dotted trajectory aim arc pool
    const dotGeo = new THREE.SphereGeometry(.042, 10, 8);
    this.arcMat = new THREE.MeshBasicMaterial({ color: '#eef6ff', transparent: true, opacity: .9 });
    this.arcDots = Array.from({ length: ARC_MAX }, () => {
      const m = new THREE.Mesh(dotGeo, this.arcMat);
      m.visible = false;
      root.add(m);
      return m;
    });
  }

  drainFx(K, v) {
    if (!K?.fx?.length) return;
    const THREE = this.THREE, st = this.st, hz = this.hz?.() || 1;
    const pan = (x) => clamp((x || 0) / 6, -.7, .7);
    const col = (i) => this.team?.[i]?.css || (i ? '#35a7ff' : '#ff8a1f');
    const snd = (n, vol = .5, rate = 1, p = 0) => this.sound?.play(n, { vol, rate, pan: p });
    const vec = (p) => (THREE ? new THREE.Vector3(p?.[0] || 0, p?.[1] || 0, p?.[2] || 0) : null);

    for (const [ev, d = {}] of K.fx.splice(0)) {
      const pos = vec(d.p || K.b?.sp || [0, 3, 0]);
      const px = d.p?.[0] ?? K.b?.sp?.[0] ?? 0;
      const pn = pan(px);

      if (ev === 'serve') {
        const gold = this.isGolden(v);
        snd('air_whistle', .35, gold ? 1.25 : 1.05, pn);
        if (gold && this.goldBanner !== K.b?.n) {
          this.goldBanner = K.b?.n ?? -2;
          snd('clock_bong', .5, 1.15);
          this.shout?.('GOLDEN BALL!', 'Double points!', '#ffd23f', 1.7);
        }
      } else if (ev === 'grab') {
        if (d.c > 0) {
          snd('pass_perfect', .58, .95 + d.c * .08, pn);
          snd('caught', .48, 1.08, pn);
          if (pos && st) {
            st.ring?.(pos, '#ffd23f', 1.25 + d.c * .2, .36, false);
            st.parts?.burst({ pos, n: 12 + d.c * 4, shape: 'spark', col: ['#ffd23f', '#fff', col(d.by)], size: .09, speed: 3.2, up: 2.2, life: .52 });
            st.pop?.(d.c > 1 ? `PASS x${1 + d.c}!` : 'AIR PASS!', pos, { col: '#ffd23f', size: 28 * hz, sec: 1 });
          }
        } else {
          snd('caught', .52, 1, pn);
          if (pos && st) st.ring?.(pos, col(d.by), .8, .24, false);
        }
      } else if (ev === 'throw') {
        const spd = d.v ? Math.hypot(d.v[0], d.v[1]) : 6;
        snd('ball_whoosh', .48, .95 + clamp(spd / 14, 0, .35), pn);
        if (pos && st) st.parts?.burst({ pos, n: 6, shape: 'spark', col: [col(d.by), '#fff'], size: .06, speed: 1.8, up: 1, life: .3 });
      } else if (ev === 'slam') {
        const hi = K.vs ? 0 : d.by;
        const fx = this.hoopFx[hi]; if (fx) { fx.swish = 1; fx.jolt = 1; fx.dir = d.by ? -1 : 1; }
        snd('ball_hit', .62, .85, pn);
        if (pos && st) {
          st.ring?.(pos, '#ff8a1f', 1.5, .38, false);
          st.parts?.burst({ pos, n: 20, shape: 'spark', col: ['#ff8a1f', '#ffd23f', '#fff'], size: .1, speed: 4.2, up: 2.2, life: .6 });
        }
      } else if (ev === 'swatted') {
        snd('squash', .62, 1.15, pn);
        snd('ball_hit', .55, 1.1, pn);
        st?.shake?.(.15);
        if (pos && st) {
          st.ring?.(pos, '#ff6a5a', 1.35, .34, false);
          st.parts?.burst({ pos, n: 18, shape: 'spark', col: ['#ff6a5a', '#ffd23f', '#fff'], size: .1, speed: 4, up: 2.8, life: .55 });
          st.pop?.('SWATTED!', pos, { col: '#ff8a7a', size: 32 * hz, sec: 1.1 });
        }
      } else if (ev === 'swing') {
        snd('li_puff', .45, 1.2, pn);
        if (pos && st) st.ring?.(pos, '#ffffff', .65, .2, false);
      } else if (ev === 'loose') {
        snd('li_puff', .38, .85, pn);
      } else if (ev === 'bed') {
        const k = clamp((d.v || 3) / 9, .15, 1);
        snd(d.pad ? 'ball_drop' : 'bounce_big', .24 + k * .42, d.pad ? .9 : 1.05 + k * .2, pn);
        const ts = typeof this.tramps === 'function' ? this.tramps() : this.tramps;
        if (ts?.length) ts[ts.length > 1 ? (px > 0 ? 1 : 0) : 0]?.impact?.(px, 0, k * .35);
        if (k > .4 && pos && st) st.parts?.burst({ pos, n: 7, shape: 'spark', col: ['#fff', '#8fe3ff'], size: .06, speed: 2, up: 2, life: .35 });
      } else if (ev === 'ground') {
        const k = clamp((d.v || 2) / 8, .15, 1);
        snd('ball_drop', .24 + k * .48, .95 - k * .1, pn);
        if (THREE && st) st.ring?.(new THREE.Vector3(px, .04, 0), '#ffffff', .55 + k * .45, .28, true);
      } else if (ev === 'board') {
        const k = clamp((d.v || 3) / 8, .2, 1);
        snd('wood_break', .22 + k * .45, 1.2 + k * .2, pn);
        if (pos && st) st.parts?.burst({ pos, n: 8, shape: 'spark', col: ['#fff', '#ffd23f'], size: .07, speed: 2.4, up: 1.5, life: .35 });
      } else if (ev === 'rim') {
        const k = clamp((d.v || 2) / 8, .2, 1);
        snd('li_clink', .3 + k * .5, .95 + k * .25, pn);
        const hi = K.vs ? 0 : (px > 0 ? 1 : 0);
        if (this.hoopFx[hi]) this.hoopFx[hi].jolt = Math.max(this.hoopFx[hi].jolt, .3 + k * .4);
        if (pos && st) st.parts?.burst({ pos, n: 10, shape: 'spark', col: ['#ff8a1f', '#ffd23f', '#fff'], size: .07, speed: 2.8, up: 1.8, life: .36 });
      } else if (ev === 'basket') {
        const hi = K.vs ? 0 : (d.i ? 1 : 0);
        if (this.hoopFx[hi]) { this.hoopFx[hi].swish = 1; this.hoopFx[hi].dir = 0; }
        snd('ball_whoosh', .58, 1.3, pn);
        snd('score_ding', .48, 1.05, pn);
        if (pos && st) {
          st.ring?.(pos, '#7dff8a', 1.4, .4, false);
          st.parts?.burst({ pos, n: 16, shape: 'spark', col: ['#7dff8a', '#ffd23f', '#fff'], size: .09, speed: 3.2, up: 2, life: .55 });
        }
      } else if (ev === 'bump') {
        snd('ball_hit', .48, 1.15, pn);
        if (pos && st) st.ring?.(pos, '#ffffff', .75, .24, false);
      } else if (ev === 'pop') {
        snd('bounce_big', .52, 1.25, pn);
        if (THREE && st) {
          st.ring?.(new THREE.Vector3(px, BEDY + .04, 0), '#ffe08a', 1.1, .3, true);
          st.parts?.burst({ pos, n: 10, shape: 'spark', col: ['#ffe08a', '#fff'], size: .08, speed: 2.5, up: 3, life: .45 });
        }
      }
    }
  }

  updateWorld(dt, v) {
    this.buildWorld();
    const K = this.floor?.dk;
    if (K) this.drainFx(K, v);
    if (!this.grp) return;

    this.grp.visible = true;
    const h = K?.h || v.h, t = K ? K.t : v.t;
    const gold = this.isGolden(v);
    const list = D.hoops(h);

    // 1. Update 3D hoops
    for (let i = 0; i < 2; i++) {
      const H = this.hoopMeshes[i], fx = this.hoopFx[i];
      if (!list.includes(i)) { H.root.visible = false; continue; }
      H.root.visible = true;
      const r = D.hoop(h, i, t);
      H.root.position.set(r.x, r.y, 0);

      // Decay hoop animations
      fx.swish = Math.max(0, fx.swish - dt * 2.2);
      fx.jolt = Math.max(0, fx.jolt - dt * 4.5);
      if (fx.flash > 0) fx.flash = Math.max(0, fx.flash - dt * 2);
      else if (fx.flash < 0) fx.flash = Math.min(0, fx.flash + dt * 2);

      // Rim jolt & net swish
      const sw = fx.swish * fx.swish;
      const wave = Math.sin(t * 28) * sw * .14;
      H.netPivot.scale.set(1 + sw * .24, 1 - sw * .16, 1 + sw * .24);
      H.netPivot.rotation.z = fx.dir * sw * .34 + wave;
      H.rimGroup.position.y = -fx.jolt * .055;
      H.rimGroup.rotation.z = (r.side || 0) * fx.jolt * .12;

      // Golden glow or hoop-move flash
      H.halo.visible = gold;
      if (gold) {
        const pulse = .5 + .5 * Math.sin(t * 7);
        H.halo.scale.setScalar(1 + pulse * .08);
        H.halo.material.opacity = .55 + pulse * .4;
        H.rimMat.emissive.set('#ffaa00');
        H.rimMat.emissiveIntensity = .35 + pulse * .35;
      } else if (Math.abs(fx.flash) > .01) {
        H.rimMat.emissive.set(fx.flash > 0 ? '#7dff8a' : '#ff5a5a');
        H.rimMat.emissiveIntensity = Math.abs(fx.flash) * .45;
      } else {
        H.rimMat.emissiveIntensity = 0;
      }

      // Position backboard (outer co-op hoops) or central mast (duel hoop)
      if (r.side) {
        H.boardGroup.visible = true;
        H.mastGroup.visible = false;
        const bx = r.side * (D.RING + .12);
        H.glass.position.x = bx;
        H.bTop.position.x = bx; H.bBot.position.x = bx; H.bFront.position.x = bx; H.bBack.position.x = bx;
        H.target.position.x = r.side * (D.RING + .095);
        H.neck.position.set(r.side * (D.RING + .04), 0, 0);
        H.clampBox.position.set(r.side * (D.RING + .18), .22, 0);
        H.boom.position.set(r.side * (D.RING + .18 + 2.25), .22, 0);
      } else {
        H.boardGroup.visible = false;
        H.mastGroup.visible = true;
      }
    }

    // 2. Update 3D basketball
    const b = v.step === 'play' ? K?.b : null;
    const preServe = b && b.why === 'serve' && t < b.at;
    const showBall = !!b && (!preServe || t >= b.at - .28);
    this.ballMesh.visible = showBall;
    if (showBall) {
      const bx = b.sp[0], by = b.sp[1], bz = b.sp[2] || 0;
      this.ballMesh.position.set(bx, by, bz);
      const sc = preServe ? clamp((t - (b.at - .28)) / .28, .05, 1) : 1;
      this.ballMesh.scale.setScalar(sc);

      // Smooth spin from velocity
      if (b.h < 0) {
        this.ballRot.z -= (b.sv[0] || 0) * dt / D.BALL * .9;
        this.ballRot.x += ((b.sv[1] || 0) * .45 + 1.8) * dt;
      } else {
        this.ballRot.y += dt * 1.4;
      }
      this.ballMesh.rotation.set(this.ballRot.x, this.ballRot.y, this.ballRot.z);

      // Golden sheen on the 10th ball in co-op
      const wantTex = gold ? this.goldTex : this.ballTex;
      if (this.ballMat.map !== wantTex) {
        this.ballMat.map = wantTex || null;
        this.ballMat.needsUpdate = true;
      }
      if (gold) {
        this.ballMat.color.set(this.goldTex ? '#ffffff' : '#ffd23f');
        this.ballMat.metalness = .58;
        this.ballMat.roughness = .24;
        this.ballMat.emissive.set('#ffaa00');
        this.ballMat.emissiveIntensity = .28 + .16 * Math.sin(t * 8);
      } else {
        this.ballMat.color.set(this.ballTex ? '#ffffff' : '#e66424');
        this.ballMat.metalness = .06;
        this.ballMat.roughness = .55;
        this.ballMat.emissiveIntensity = 0;
      }

      // Subtle sparkle trail for golden ball or active pass chain in flight
      if ((gold || (b.c > 0 && b.clean)) && b.h < 0 && !b.dead && !preServe) {
        this.sparkT += dt;
        if (this.sparkT > .055) {
          this.sparkT = 0;
          this.st?.parts?.burst({
            pos: new this.THREE.Vector3(bx, by, bz),
            n: 2, shape: 'spark',
            col: gold ? ['#ffd23f', '#fff'] : ['#7dff8a', '#ffd23f'],
            size: .065, speed: .8, up: .6, life: .35, grav: 1,
          });
        }
      }

      // Ball shadow on bed or floor
      const overBed = D.beds(h).some((cx) => Math.abs(bx - cx) < 2.25);
      const sy = overBed && by >= BEDY ? BEDY + .03 : .03;
      const dist = Math.max(0, by - sy);
      this.ballShadow.visible = !preServe && dist < 7;
      this.ballShadow.position.set(bx, sy, bz);
      this.ballShadow.scale.setScalar(clamp(1.15 - dist * .11, .35, 1.15));
      this.ballShadow.material.opacity = clamp(.32 - dist * .04, .06, .32);
    } else {
      this.ballShadow.visible = false;
    }

    // 3. Update dotted trajectory aim arc
    const line = v.step === 'play' ? K?.line : null;
    const pts = line?.pts;
    if (pts?.length) {
      this.arcMat.color.set(line.ok ? '#6dff82' : line.near ? '#ffd23f' : '#eef6ff');
      this.arcMat.opacity = line.ok ? .95 : line.near ? .88 : .62;
      const n = Math.min(pts.length, ARC_MAX);
      for (let i = 0; i < ARC_MAX; i++) {
        const dot = this.arcDots[i];
        if (i >= n) { dot.visible = false; continue; }
        dot.visible = true;
        dot.position.set(pts[i][0], pts[i][1], .04);
        const last = i === n - 1;
        const sc = last && (line.ok || line.near)
          ? 1.55 + .25 * Math.sin(t * 14)
          : .65 + .45 * (1 - i / Math.max(1, n));
        dot.scale.setScalar(sc);
      }
    } else {
      for (const dot of this.arcDots) dot.visible = false;
    }
  }

  frame(dt, s) {
    const v = D.on(s) ? s.dunk : null;
    const cam = this.cam?.();
    if (!v) {
      if (this.kind) {
        this.clear();
        this.kind = '';
        if (cam) cam.focus = null;
      }
      return;
    }
    this.kind = v.kind;
    const focus = v.step === 'end' && v.won >= 0 ? v.won : null;
    if (cam && this.focus !== focus) {
      this.focus = focus;
      cam.focus = focus;
    }
    this.top(v);
    this.updateWorld(dt, v);
  }

  clear() {
    this.was = {};
    this.page = 0;
    this.focus = null;
    this.goldBanner = -1;
    this.sparkT = 0;
    this.show('#dkTop', false);
    for (const fx of this.hoopFx) { fx.swish = 0; fx.dir = 0; fx.jolt = 0; fx.flash = 0; }
    if (this.grp) this.grp.visible = false;
    if (this.ballMesh) this.ballMesh.visible = false;
    if (this.ballShadow) this.ballShadow.visible = false;
    if (this.arcDots) for (const dot of this.arcDots) dot.visible = false;
  }
}
