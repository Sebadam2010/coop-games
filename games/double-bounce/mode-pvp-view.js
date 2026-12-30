// DOUBLE BOUNCE: 3D visuals, HUD and sound for PvP pack — King of the Sky & Target Blitz.
// Node-safe (no direct Three.js import, all DOM guarded). Never mutates game state.
import * as PVP from './mode-pvp.js';

export const SFX = [
  'ui_click', 'ready', 'tick', 'score_ding', 'pass_perfect', 'merge_pop', 'caught',
  'clock_bong', 'riser', 'alert', 'squash', 'tramp_double', 'crowd_cheer', 'crowd_clap',
  'crowd_gasp', 'crowd_ooh', 'win_small', 'win_big', 'win_epic', 'lose', 'li_boing', 'li_great',
];

const STAND = 2.08;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

const CSS = `
#pvp{position:absolute;inset:0;pointer-events:none;z-index:13}#pvp [hidden]{display:none!important}
#pvpTop{position:absolute;left:50%;top:calc(10px*var(--z));transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:calc(5px*var(--z));pointer-events:none}
.pvpBar{display:flex;align-items:center;gap:calc(10px*var(--z));background:#1c1330e6;border:2px solid #ffffff26;border-radius:calc(14px*var(--z));padding:calc(6px*var(--z)) calc(14px*var(--z));color:#fff;font:800 calc(16px*var(--z))/1.1 Outfit;box-shadow:0 8px 22px #0006;white-space:nowrap}
.pvpSide{display:flex;align-items:center;gap:calc(7px*var(--z));color:var(--c)}
.pvpSide b{font:400 calc(26px*var(--z))/1 Bungee;min-width:calc(38px*var(--z));text-align:center}
.pvpMeter{width:calc(110px*var(--z));height:calc(11px*var(--z));border-radius:999px;background:#ffffff22;overflow:hidden}
.pvpMeter i{display:block;height:100%;background:var(--c);border-radius:999px;transition:width .12s}
.pvpCrown{font-size:calc(20px*var(--z));opacity:.22;transition:opacity .15s,transform .2s}.pvpCrown.on{opacity:1;transform:scale(1.18)}
.pvpClk{font:400 calc(24px*var(--z))/1 Bungee;color:var(--gold);min-width:calc(54px*var(--z));text-align:center}
.pvpClk.low{color:#ff6a5a;animation:pvpPulse .7s infinite}.pvpClk.ot{color:#ff5a3c;font-size:calc(18px*var(--z))}
@keyframes pvpPulse{50%{transform:scale(1.12)}}
.pvpBounty{display:flex;align-items:center;gap:calc(8px*var(--z));background:#2a1b47f0;border:2px solid var(--gold);border-radius:999px;padding:calc(4px*var(--z)) calc(14px*var(--z));font:800 calc(15px*var(--z))/1.15 Outfit;color:#fff7e8;box-shadow:0 6px 18px #0006;white-space:nowrap}
.pvpBounty b{font:400 calc(17px*var(--z))/1 Bungee;color:var(--gold)}
.pvpBounty small{opacity:.8;font-size:calc(13px*var(--z))}
.pvpHeat{background:linear-gradient(90deg,#ff6a1f,#ffd23f);color:#1c1330;border-radius:999px;padding:1px 7px;font:400 calc(14px*var(--z))/1.2 Bungee}
.pvppic svg{width:100%;display:block;border-radius:12px}.pvpline{font:800 calc(20px*var(--z))/1.25 Outfit!important;margin:calc(7px*var(--z)) 0!important}.pvpnum{opacity:.7;margin:2px 0!important}
.pvpdots{display:flex;gap:8px;justify-content:center;margin-top:calc(9px*var(--z));font-weight:800}.pvpdots i{font-style:normal;border:2px solid var(--c);border-radius:9px;padding:1px 10px;opacity:.6}.pvpdots i.ok{background:var(--c);color:#fff;opacity:1}
.pvpend{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:calc(10px*var(--z)) 0}.pvpend div{border:2px solid var(--c);border-radius:14px;padding:9px;background:#ffffff0d}.pvpend b{display:block;font:400 calc(36px*var(--z))/1.1 Bungee;color:var(--c)}.pvpend small{display:block;opacity:.85;margin-top:3px;font-size:calc(14px*var(--z))}
.pvpbadge{flex:none;background:#ffffff1a;border-radius:999px;padding:2px 8px;font:800 calc(13px*var(--z))/1.2 Outfit;color:var(--gold)}
.pvpcardrow{display:flex;justify-content:space-between;align-items:baseline;color:var(--c);font-weight:800;margin-top:5px}.pvpcardrow b{font:400 calc(22px*var(--z))/1 Bungee}
`;

export class PvpView {
  constructor(ctx) {
    Object.assign(this, ctx);
    this.page = 0;
    this.was = {};
    this.kind = '';
    this.redraw = false;
    this.t = 0;
    this.focus = null;
    this.worldBuilt = false;
    this.sparkT = 0;

    const T = this;
    if (typeof document !== 'undefined') {
      const style = document.createElement('style');
      style.textContent = CSS;
      document.head.append(style);
      const el = this.el = document.createElement('div');
      el.id = 'pvp';
      el.innerHTML = '<div id="pvpTop" hidden></div>';
      document.querySelector('#hud')?.append(el);
      this.q = (sel) => el.querySelector(sel);
      document.addEventListener?.('click', (e) => {
        const b = e.target?.closest?.('[data-pvp]');
        if (b) {
          T.sound?.play('ui_click', { vol: .6 });
          T.turn(b.dataset.pvp);
        }
      });
    }

    const mine = (i) => i === T.me;
    const col = (i) => T.team?.[i]?.css || (i ? '#35a7ff' : '#ff8a1f');
    const snd = (n, v = .6, r = 1) => T.sound?.play(n, { vol: v, rate: r });
    const P = (i) => T.views?.()?.[i]?.com?.clone?.() || null;
    const pop = (i, text, c, size = 34) => {
      const p = P(i); if (!p || !T.st?.pop) return;
      p.y += .85; T.st.pop(text, p, { col: c, size: size * (T.hz?.() || 1), sec: 1.3 });
    };

    this.on = {
      pvpmode: () => { T.clear(); snd('ready', .5); },
      pvpok: (d) => { snd('tick', d.on ? .5 : .25, d.on ? 1.1 : .9); },
      pvpgrab: (d) => {
        snd(d.steal ? 'caught' : 'pass_perfect', .75, d.steal ? 1.1 : 1.05);
        snd('win_small', .45, 1.15);
        const p = P(d.who);
        if (p && T.st?.parts) {
          T.st.parts.burst({ pos: p, n: 28, shape: 'spark', col: ['#ffd23f', '#fff', col(d.who)], size: .12, speed: 4, up: 3.5, life: .8 });
          T.st.ring(p, '#ffd23f', 2.4, .45, false);
        }
        T.st?.shake?.(d.steal ? .24 : .14);
        T.arena?.cheer?.(.7);
        T.shout?.(
          d.steal ? (mine(d.who) ? 'CROWN STOLEN!' : 'HE STOLE THE CROWN!') : (mine(d.who) ? 'YOU HAVE THE CROWN!' : 'HE HAS THE CROWN!'),
          mine(d.who) ? 'Stay high & do tricks!' : 'Steal his bounce or press E higher!',
          col(d.who),
          1.7,
        );
      },
      pvpdrop: (d) => {
        snd(d.why === 'stolen' ? 'tramp_double' : 'squash', .7);
        snd('crowd_gasp', .45);
        T.st?.shake?.(.26);
        T.arena?.gasp?.();
        pop(d.who, 'CROWN LOOSE!', '#ffd23f', 36);
        T.shout?.(
          'CROWN LOOSE!',
          d.why === 'stolen' ? 'Bounce robbed! Grab it!' : 'He fell! Grab it!',
          '#ffd23f',
          1.5,
        );
      },
      pvptrick: (d) => {
        snd('score_ding', .65, 1.18);
        snd('crowd_clap', .4);
        pop(d.who, `+${d.pts} ROYAL!`, '#ffd23f', 36);
        T.arena?.cheer?.(.6);
      },
      pvpring: (d) => {
        snd('merge_pop', .75, 1.2);
        snd('score_ding', .6, 1.05 + (d.mult - 1) * .15);
        const bx = d.who ? 2.8 : -2.8;
        if (T.st?.parts && T.THREE) {
          const pos = new T.THREE.Vector3(bx, STAND + d.h, 0);
          T.st.parts.burst({ pos, n: 32, shape: 'spark', col: [col(d.who), '#ffd23f', '#fff'], size: .12, speed: 4.5, up: 2.5, life: .8 });
          T.st.ring(pos, col(d.who), 2.8, .42, true);
        }
        pop(d.who, `+${d.pts}${d.mult > 1 ? ` x${d.mult}!` : ''}`, '#ffd23f', 36);
        T.arena?.cheer?.(.45);
      },
      pvpbounty: (d) => {
        snd('li_great', .65);
        snd('win_small', .55, 1 + (d.mult - 1) * .1);
        snd('crowd_cheer', .5);
        T.st?.shake?.(mine(d.who) ? .16 : .32); // Shockwave shakes rival harder!
        pop(d.who, `BOUNTY +${d.pts}!`, '#7dff8a', 40);
        T.shout?.(
          mine(d.who) ? `BOUNTY +${d.pts}!` : `HE GOT IT! (+${d.pts})`,
          `${d.name}${d.mult > 1 ? ` · HEAT x${d.mult}!` : ''}`,
          col(d.who),
          1.7,
        );
        T.arena?.cheer?.(.9);
      },
      pvpstyle: (d) => {
        snd('score_ding', .4, .95);
        pop(d.who, `+${d.pts}`, col(d.who), 26);
      },
      pvpbreak: (d) => {
        snd('crowd_ooh', .35);
        pop(d.who, 'STREAK LOST', '#ff8a7a', 28);
      },
      pvpot: () => {
        snd('clock_bong', .75);
        snd('riser', .6);
        T.shout?.('OVERTIME!', 'Next score wins!', '#ff6a5a', 2.2);
      },
      pvpend: (d) => {
        const w = mine(d.won);
        snd(w ? 'win_epic' : 'lose', .65);
        snd('crowd_cheer', .6);
        T.arena?.cheer?.(1);
        T.say?.(w ? 'win' : 'lose', 2);
        T.confetti?.();
      },
    };
  }

  who(i) { return i === this.me ? 'You' : 'Your brother'; }
  css(i) { return `--c:${this.team?.[i]?.css || (i ? '#35a7ff' : '#ff8a1f')}`; }

  buttons(side, s) {
    if (side !== 'against') return '';
    return Object.entries(PVP.KINDS).map(([k, x]) => {
      const w = s?.pvpw?.[k], badge = w && (w[0] || w[1]) ? `<span class="pvpbadge">${w[this.me]}-${w[1 - this.me]}</span>` : '';
      return `<button class="go" data-a="${k}"><span>${x.name}<small>${x.line}</small></span>${badge}</button>`;
    }).join('');
  }

  dots(v) {
    return `<span class="pvpdots">${[0, 1].map((i) => `<i style="${this.css(i)}" class="${v.ok[i] ? 'ok' : ''}">${this.who(i)}</i>`).join('')}</span>`;
  }

  turn(k) {
    const s = this.session?.s;
    if (!PVP.on(s) || s.pvp.step !== 'intro') return false;
    const n = PVP.pages(s.pvp.kind).length;
    if (k === 'back') this.page = Math.max(0, this.page - 1);
    else if (k === 'skip') { this.page = n - 1; if (!s.pvp.ok[this.me]) this.session.act({ a: 'ready' }); }
    else if (this.page < n - 1) this.page++;
    else this.session.act({ a: 'ready' });
    this.redraw = true;
    return true;
  }

  key(code) {
    const s = this.session?.s;
    if (!PVP.on(s)) return false;
    if (s.pvp.step === 'intro') {
      const n = PVP.pages(s.pvp.kind).length;
      if (code === 'Enter') return this.turn('next');
      if (code === 'ArrowRight') return this.page < n - 1 && this.turn('next');
      if (code === 'ArrowLeft') return this.turn('back');
      return false;
    }
    const a = PVP.key(s, this.me, code);
    if (!a) return false;
    this.session.act(a);
    return true;
  }

  screen(s) {
    if (!PVP.on(s)) return '';
    const v = s.pvp, me = this.me;
    if (v.step === 'intro') {
      const L = PVP.pages(v.kind), n = L.length, i = Math.min(this.page, n - 1);
      return `<h2>${PVP.KINDS[v.kind].name}</h2>`
        + `<div class="pvppic">${L[i].svg}</div>`
        + `<p class="pvpline">${L[i].text}</p>`
        + `<p class="pvpnum">${i + 1} of ${n}</p>`
        + `<div class="row">${i ? '<button class="btn alt" data-pvp="back">BACK</button>' : ''}`
        + `<button class="btn" data-pvp="next">${i < n - 1 ? 'ENTER: NEXT' : v.ok[me] ? 'ENTER: not ready' : 'ENTER: START'}</button>`
        + `${i < n - 1 && !v.ok[me] ? '<button class="btn alt" data-pvp="skip">Skip</button>' : ''}<button class="btn alt" data-a="menu">Menu</button></div>`
        + this.dots(v);
    }
    if (v.step !== 'end') return '';
    const W = s.pvpw?.[v.kind] || [0, 0], win = v.won === me;
    const cols = [0, 1].map((i) => {
      const sc = v.kind === 'king' ? Math.round(v.sc[i]) : Math.round(v.sc[i]);
      const sub = v.kind === 'king'
        ? `${v.ktricks[i]} royal trick${v.ktricks[i] === 1 ? '' : 's'} · ${v.steals[i]} steal${v.steals[i] === 1 ? '' : 's'}`
        : `${v.bounties[i]} bount${v.bounties[i] === 1 ? 'y' : 'ies'} · ${v.rings[i]} ring${v.rings[i] === 1 ? '' : 's'}<br>Best streak: ${v.bestStreak[i]}`;
      return `<div style="${this.css(i)}">${this.who(i)}<b>${sc}</b><small>${sub}</small></div>`;
    }).join('');
    return `<h2>${win ? 'You win!' : 'Your brother wins!'}</h2>`
      + `<div class="pvpend">${cols}</div>`
      + `<p>Matches won: you ${W[me]}, your brother ${W[1 - me]}.</p>`
      + `<div class="row"><button class="btn" data-a="pvpagain">ENTER: ${v.ok[me] ? 'not yet' : 'play again'}</button><button class="btn alt" data-a="menu">Menu</button></div>`
      + this.dots(v);
  }

  card(s) {
    if (!PVP.on(s)) return ['', '', '', ''];
    const v = s.pvp, me = this.me;
    if (v.kind === 'king') {
      const line = v.step !== 'play'
        ? '<b>Get ready!</b>'
        : v.holder === me
          ? '<b>You wear the Crown!</b><br>Soar above the gold line &amp; land tricks!'
          : v.holder < 0
            ? '<b>Crown is loose!</b><br>Bounce high to grab it!'
            : '<b>Your brother has the Crown!</b><br>Steal his bounce or soar higher + E!';
      const rows = [0, 1].map((i) => `<div class="pvpcardrow" style="${this.css(i)}"><span>${v.holder === i ? '&#128081; ' : ''}${this.who(i)}</span><b>${Math.floor(v.sc[i])}/${PVP.KING.goal}</b></div>`).join('');
      return [PVP.KINDS.king.name, line, rows, ''];
    }
    const b = v.bounty, line = v.step !== 'play'
      ? '<b>Get ready!</b>'
      : `<b>Bounty: ${b?.name || ''} (+${b?.pts || 0})</b><br>${b?.keys || ''}`;
    const rows = [0, 1].map((i) => {
      const m = PVP.multOf(v.streak[i]);
      return `<div class="pvpcardrow" style="${this.css(i)}"><span>${this.who(i)}${m > 1 ? ` 🔥x${m}` : ''}</span><b>${Math.round(v.sc[i])}</b></div>`;
    }).join('');
    return [PVP.KINDS.blitz.name, line, rows, ''];
  }

  set(id, html) {
    if (this.was[id] === html) return false;
    this.was[id] = html;
    const e = this.q?.(id);
    if (e) e.innerHTML = html;
    return true;
  }
  show(id, on) {
    const e = this.q?.(id);
    if (e && e.hidden === on) e.hidden = !on;
  }

  buildWorld() {
    if (this.worldBuilt || !this.THREE || !this.st?.scene) return;
    const THREE = this.THREE, scene = this.st.scene;
    this.worldBuilt = true;

    // 3D Golden Crown
    const crown = this.crown = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#a86400', emissiveIntensity: .35, metalness: .72, roughness: .22 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(.22, .20, .14, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#a86400', emissiveIntensity: .35, metalness: .72, roughness: .22, side: 2 }));
    crown.add(band);
    const spikeGeo = new THREE.ConeGeometry(.065, .20, 4);
    const gemCols = ['#ff3b5c', '#35a7ff', '#7dff8a', '#ff3b5c', '#35a7ff'];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const sp = new THREE.Mesh(spikeGeo, goldMat);
      sp.position.set(Math.cos(a) * .20, .15, Math.sin(a) * .20);
      crown.add(sp);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.045), new THREE.MeshBasicMaterial({ color: gemCols[i] }));
      gem.position.set(Math.cos(a) * .20, .25, Math.sin(a) * .20);
      crown.add(gem);
    }
    const halo = this.crownHalo = new THREE.Mesh(
      new THREE.RingGeometry(.30, .40, 28),
      new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: .55, side: 2, depthWrite: false }),
    );
    crown.add(halo);
    crown.visible = false;
    scene.add(crown);

    // Throne line (horizontal glowing gold bar at KING.throne height)
    const throne = this.throneLine = new THREE.Mesh(
      new THREE.CylinderGeometry(.026, .026, 4.6, 10),
      new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: .55 }),
    );
    throne.rotation.z = Math.PI / 2;
    throne.visible = false;
    scene.add(throne);

    // Sky Rings (2 glowing golden hoops over beds x = -2.8 and +2.8 for Target Blitz)
    this.skyRings = [-2.8, 2.8].map((x) => {
      const g = new THREE.Group();
      const tor = new THREE.Mesh(
        new THREE.TorusGeometry(.85, .055, 12, 36),
        new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ff9d00', emissiveIntensity: .65, metalness: .5, roughness: .25 }),
      );
      tor.rotation.x = Math.PI / 2;
      const inner = new THREE.Mesh(
        new THREE.RingGeometry(.62, .80, 32),
        new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: .3, side: 2, depthWrite: false }),
      );
      inner.rotation.x = -Math.PI / 2;
      g.add(tor, inner);
      g.position.set(x, STAND + 2, 0);
      g.visible = false;
      scene.add(g);
      return g;
    });
  }

  frame(dt, s) {
    this.t += dt || 0;
    const cam = this.cam?.();
    if (!PVP.on(s)) {
      if (this.kind) {
        this.clear();
        this.kind = '';
        if (cam) cam.focus = null;
      }
      return;
    }
    const v = s.pvp;
    if (this.kind && this.kind !== v.kind) this.clear();
    this.kind = v.kind;
    this.buildWorld();

    const focus = v.step === 'end' ? v.won : null;
    if (cam && this.focus !== focus) { this.focus = focus; cam.focus = focus; }

    this.updateTop(v);

    if (v.kind === 'king') {
      if (this.skyRings) for (const r of this.skyRings) r.visible = false;
      const live = v.step === 'play' || v.step === 'end';
      if (this.throneLine) {
        this.throneLine.visible = v.step === 'play';
        this.throneLine.position.set(0, STAND + PVP.KING.throne, -.35);
        const hi = v.holder >= 0 && (v.airH?.[v.holder] || 0) >= PVP.KING.throne;
        this.throneLine.material.opacity = hi ? .92 : .38 + .1 * Math.sin(this.t * 4);
      }
      if (this.crown) {
        this.crown.visible = live;
        const vs = this.views?.();
        if (v.holder >= 0 && vs?.[v.holder]) {
          const head = vs[v.holder].S.p.head;
          const hq = vs[v.holder].S.q.head;
          const up = new this.THREE.Vector3(0, .36, 0).applyQuaternion(hq);
          this.crown.position.copy(head).add(up);
          this.crown.quaternion.copy(hq);
          this.crown.scale.setScalar(.88);
          if (this.crownHalo) this.crownHalo.visible = false;
          this.sparkT += dt || 0;
          if (this.sparkT > .12 && v.step === 'play' && this.st?.parts) {
            this.sparkT = 0;
            this.st.parts.burst({ pos: this.crown.position.clone(), n: 2, shape: 'spark', col: ['#ffd23f', '#fff'], size: .07, speed: .8, up: .8, life: .45, grav: 2 });
          }
        } else {
          const cy = STAND + (v.crownH || PVP.KING.crownBase);
          this.crown.position.set(Math.sin(this.t * 1.1) * .28, cy, 0);
          this.crown.rotation.set(0, this.t * 2.2, Math.sin(this.t * 2.5) * .12);
          this.crown.scale.setScalar(1.22 + Math.sin(this.t * 5) * .06);
          if (this.crownHalo) {
            this.crownHalo.visible = true;
            this.crownHalo.lookAt(this.st.camera.position);
          }
        }
      }
    } else {
      if (this.crown) this.crown.visible = false;
      if (this.throneLine) this.throneLine.visible = false;
      const showRing = v.step === 'play' && !!v.ring;
      if (this.skyRings) {
        this.skyRings.forEach((g, i) => {
          g.visible = showRing;
          if (!showRing) return;
          const targetY = STAND + v.ring.h;
          g.position.y += (targetY - g.position.y) * Math.min(1, (dt || 0.016) * 10);
          g.rotation.y = this.t * 1.8 * (i ? -1 : 1);
          g.scale.setScalar(1 + Math.sin(this.t * 5 + i) * .05);
        });
      }
    }
  }

  updateTop(v) {
    const live = v.step === 'play';
    this.show('#pvpTop', live);
    if (!live) return;
    if (v.kind === 'king') {
      const side = (i) => {
        const pct = clamp((v.sc[i] / PVP.KING.goal) * 100, 0, 100).toFixed(1);
        return `<div class="pvpSide" style="${this.css(i)}"><span class="pvpCrown ${v.holder === i ? 'on' : ''}">&#128081;</span><div class="pvpMeter"><i style="width:${pct}%"></i></div><b>${Math.floor(v.sc[i])}</b></div>`;
      };
      this.set('#pvpTop', `<div class="pvpBar">${side(0)}<span class="pvpClk">/${PVP.KING.goal}</span>${side(1)}</div>`);
    } else {
      const side = (i) => {
        const m = PVP.multOf(v.streak[i]);
        return `<div class="pvpSide" style="${this.css(i)}">${m > 1 ? `<span class="pvpHeat">x${m}</span>` : ''}<b>${Math.round(v.sc[i])}</b></div>`;
      };
      const secs = Math.ceil(v.left || 0);
      const clk = v.ot ? `<span class="pvpClk ot">OT!</span>` : `<span class="pvpClk ${secs <= 10 ? 'low' : ''}">${secs}s</span>`;
      const b = v.bounty;
      const bounty = b ? `<div class="pvpBounty"><span>BOUNTY:</span><b>${b.name} +${b.pts}</b><small>${b.keys}</small></div>` : '';
      this.set('#pvpTop', `<div class="pvpBar">${side(0)}${clk}${side(1)}</div>${bounty}`);
    }
  }

  clear() {
    this.was = {};
    this.page = 0;
    this.focus = null;
    this.show('#pvpTop', false);
    if (this.crown) this.crown.visible = false;
    if (this.throneLine) this.throneLine.visible = false;
    if (this.skyRings) for (const r of this.skyRings) r.visible = false;
  }
}
