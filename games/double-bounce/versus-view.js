// DOUBLE BOUNCE: what the two versus modes look and sound like. main.js hands everything over (see the top of versus.js);
// nothing is imported from the kit here, so node can load this file. It never changes the state, it only shows it.
//   new VersusView({ THREE, st, sound, me, team, names, floor, session, shout, say, arena, views, cam, loadModel, hz, confetti })
//   .on         handlers for ON: vsmode vsok vsround vstheft vsbump vsout vswon vsend vscards vsyawn vsdone vsturn vsbet vssolo vsres
//   .key(code)  true if the key meant something here (Enter, Space off, 1 2 3, arrows page the pictures)    .pages(kind)  the picture cards, for H
//   .buttons()  two buttons for the menu          .screen(s)  panel before and after a match ('' while playing)
//   .card(s)    [title, line, html, class] for #card    .frame(dt, s)  every picture, also when the mode is off
import * as V from './versus.js';
export const VSFX = 'dog_yip honk plates moo piano_chord caught card_flip lights_on clock_bong squash riser'.split(' ');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), BEDY = 1.15, fmt = (x) => (x % 1 ? x.toFixed(1) : '' + x);
const CSS = `
#vs{position:absolute;inset:0;pointer-events:none}#vs [hidden]{display:none!important}
#vsTop{position:absolute;left:50%;top:calc(10px*var(--z));transform:translateX(-50%);display:flex;align-items:center;gap:calc(14px*var(--z));background:#1c1330d9;border-radius:calc(14px*var(--z));padding:calc(5px*var(--z)) calc(16px*var(--z));font:400 calc(24px*var(--z))/1.1 Bungee;color:#fff;white-space:nowrap}
#vsTop i{font-style:normal;color:var(--c)}#vsTop .h{letter-spacing:2px}#vsTop .h u{text-decoration:none;opacity:.2}#vsTop .k{min-width:calc(48px*var(--z));text-align:center}#vsTop .k.low{color:#ff6a5a}#vsTop .b{font-size:calc(30px*var(--z))}#vsTop .hit{animation:vshit .5s}@keyframes vshit{30%{transform:scale(1.35) rotate(-5deg)}}
.vsJ{position:absolute;bottom:calc(60px*var(--z));width:calc(236px*var(--z));opacity:0;transition:opacity .25s}.vsJ.on{opacity:1}#vsJ0{left:calc(12px*var(--z));--c:var(--o)}#vsJ1{right:calc(12px*var(--z));--c:var(--b)}
.vsJ .q{background:#fff7e8;color:var(--ink);border-radius:12px;padding:calc(4px*var(--z)) calc(10px*var(--z));font:800 calc(16px*var(--z))/1.2 Outfit;text-align:center;margin-bottom:calc(6px*var(--z))}.vsJ .q:empty{display:none}
.vsJ .r{display:flex;gap:calc(6px*var(--z));justify-content:center}.vsJ .j{width:calc(70px*var(--z));text-align:center;font:800 calc(16px*var(--z))/1 Outfit;color:#fff;text-shadow:0 1px 4px #000}.vsJ svg{width:calc(44px*var(--z));height:calc(44px*var(--z));display:block;margin:0 auto calc(-6px*var(--z))}
.vsJ .n{display:block;background:#fff;color:var(--ink);border-bottom:calc(5px*var(--z)) solid var(--c);border-radius:8px;font:400 calc(28px*var(--z))/1.25 Bungee;text-shadow:none;margin-bottom:3px;position:relative}.vsJ.on .n{animation:vscard .32s backwards}.vsJ.on .j:nth-child(2) .n{animation-delay:.12s}.vsJ.on .j:nth-child(3) .n{animation-delay:.24s}@keyframes vscard{0%{transform:translateY(60%) rotateX(80deg)}70%{transform:translateY(-8%) scale(1.08)}}
.vsJ .t{text-align:center;font:400 calc(24px*var(--z))/1.1 Bungee;color:var(--c);-webkit-text-stroke:calc(5px*var(--z)) #1c1330;paint-order:stroke fill;margin-top:5px}
#vsBet{position:absolute;left:50%;bottom:calc(60px*var(--z));transform:translateX(-50%);width:calc(560px*var(--z));background:#1c1330f2;border-radius:calc(18px*var(--z));padding:calc(12px*var(--z)) calc(16px*var(--z));text-align:center;font:800 calc(17px*var(--z))/1.25 Outfit;color:#fff;box-shadow:0 10px 30px #0008}#vsBet h4{margin:0 0 calc(8px*var(--z));font:400 calc(24px*var(--z))/1.05 Bungee;color:var(--gold)}#vsBet .o{display:grid;grid-template-columns:1fr 1fr 1fr;gap:calc(8px*var(--z))}
#vsBet button{font:800 calc(17px*var(--z))/1.2 Outfit;color:#fff;background:#ffffff1c;border:2px solid #ffffff30;border-radius:12px;padding:calc(8px*var(--z)) 6px;cursor:pointer}#vsBet button:not(:disabled):hover{background:#ffffff38}#vsBet button:disabled{opacity:.6;cursor:default}#vsBet button b{color:var(--gold)}#vsBet small{display:block;font:500 calc(16px*var(--z))/1.2 Outfit;opacity:.85}#vsBet .bar{height:calc(6px*var(--z));margin-top:calc(9px*var(--z));background:#ffffff22;border-radius:9px;overflow:hidden}#vsBet .bar i{display:block;height:100%;background:var(--gold);transform-origin:left}
.vsrow{margin-top:calc(7px*var(--z));color:var(--c);font-weight:800;display:flex;justify-content:space-between;align-items:baseline}.vsrow b{font:400 calc(26px*var(--z))/1 Bungee}.vspips{display:flex;gap:3px;margin-top:3px}.vspips u{flex:1;height:calc(12px*var(--z));border-radius:4px;background:#ffffff26}.vspips u.on{background:var(--c)}.vspips u.x{background:#ff5a5a}.vspips u.l{outline:2px solid var(--gold)}
.vspic svg{width:100%;display:block}.vsline{font:800 calc(22px*var(--z))/1.25 Outfit!important}.vsnum{opacity:.7}.vsdots{display:flex;gap:8px;justify-content:center;margin-top:9px;font-weight:800}.vsdots i{font-style:normal;border:2px solid var(--c);border-radius:9px;padding:1px 10px;opacity:.6}.vsdots i.ok{background:var(--c);color:#fff;opacity:1}.vsnext{margin-top:9px}.vsnext button{font:800 calc(16px*var(--z)) Outfit;color:var(--ink);background:var(--gold);border:0;border-radius:8px;padding:4px 10px;cursor:pointer}
.vsend{display:grid;grid-template-columns:1fr 1fr;gap:12px}.vsend div{border:2px solid var(--c);border-radius:14px;padding:8px}.vsend b{display:block;font:400 calc(38px*var(--z))/1.1 Bungee;color:var(--c)}`;
// three faces, drawn: grey bun and glasses, moustache, gap teeth and a cap
const eye = '<circle cx="17" cy="23" r="2.4"/><circle cx="31" cy="23" r="2.4"/>', FACE = [
  `<circle cx="24" cy="7" r="7" fill="#d9d9e6"/><circle cx="24" cy="25" r="17" fill="#d9d9e6"/><circle cx="24" cy="27" r="14" fill="#f3c9a5"/>${eye}<g fill="none" stroke="#7a3bd1" stroke-width="2"><circle cx="17" cy="23" r="5.4"/><circle cx="31" cy="23" r="5.4"/><path d="M22.4 23h3.2"/></g><path d="M18 33q6 4 12 0" fill="none" stroke="#b03b4a" stroke-width="2.4"/>`,
  `<circle cx="24" cy="25" r="16" fill="#e8b48c"/><path d="M8 21q3-15 16-15t16 15q-6-7-16-7T8 21" fill="#5a3a22"/>${eye}<path d="M14 32q5-6 10-1 5-5 10 1-5 3-10 0-5 3-10 0" fill="#5a3a22"/>`,
  `<circle cx="24" cy="26" r="15" fill="#ffd3ae"/><path d="M9 21q1-14 15-14t15 14H9" fill="#e23b4e"/><path d="M30 17h15v4H28z" fill="#b3202f"/>${eye}<path d="M16 31q8 10 16 0z" fill="#7d1f2b"/><path d="M20 31h3v3h-3zM26 31h3v3h-3z" fill="#fff"/>`].map((p) => `<svg viewBox="0 0 48 46">${p}</svg>`);
const WHY = { fall: ['YOU FELL', 'fell'], edge: ['RED END!', 'landed on the red end'], low: ['TOO LOW!', 'bounced too low'], still: ['TOO SLOW!', 'stood still'], thing: ['', 'got hit'] };
// the picture cards: one idea, one drawing, one line. P: a gymnast (x, y of the hips, colour, turned by a degrees)
const P = (x, y, c, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})" stroke="${c}" stroke-width="9" stroke-linecap="round" fill="none"><circle cx="0" cy="-34" r="9" fill="#ffd9b8" stroke="none"/><path d="M0-20V2M0 2L-8 28M0 2L8 28M0-16L-17-30M0-16L17-30"/></g>`, O = '#ff8a1f', B = '#35a7ff', RED = '#ff3b4c', arrow = (d, c = '#ffd23f') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" marker-end="url(#vsa)"/>`;
const bed = (x, w, dip = 0, red = 0) => `<path d="M${x} 150Q${x + w / 2} ${150 + dip * 2} ${x + w} 150" fill="none" stroke="#2f6fe0" stroke-width="9"/>${red ? `<path d="M${x} 150h${red}M${x + w - red} 150h${red}" stroke="${RED}" stroke-width="13"/>` : ''}<path d="M${x + 4} 154v32M${x + w - 4} 154v32" stroke="#aeb7c4" stroke-width="6"/>`, txt = (x, y, s, c = '#fff', z = 30) => `<text x="${x}" y="${y}" fill="${c}" font-family="Bungee" font-size="${z}" text-anchor="middle">${s}</text>`, pic = (h) => `<svg viewBox="0 0 340 196"><defs><marker id="vsa" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ffd23f"/></marker></defs><rect width="340" height="196" rx="16" fill="#31507c"/>${h}</svg>`, key = (x, y, s, w = 44) => `<rect x="${x}" y="${y}" width="${w}" height="38" rx="8" fill="#fff7e8"/>${txt(x + w / 2, y + 28, s, '#1c1330', 22)}`;
const card = (x, n, c) => `<rect x="${x}" y="58" width="66" height="84" rx="9" fill="#fff"/><rect x="${x}" y="134" width="66" height="8" fill="${c}"/>${txt(x + 33, 114, n, '#1c1330', 38)}`;
export const PAGES = {
  show: [
    [bed(16, 140) + bed(184, 140) + P(86, 60, O, 140) + P(254, 74, B, -120) + arrow('M46 96Q20 40 74 22') + arrow('M296 104Q330 50 282 26'), 'Do 9 tricks. Your brother does 9 too.'],
    [card(46, '8', O) + card(137, '5', O) + card(228, '7', O) + txt(170, 40, '= 20 POINTS', '#ffd23f', 26) + txt(170, 180, 'YOU FALL = 0', '#ff9a8a', 24), 'Three judges give points. A fall gives 0.'],
    [P(70, 82, O, 150) + txt(70, 160, '20', '#7dff8a', 36) + P(170, 82, O, 150) + txt(170, 160, '11', '#ffd23f', 36) + P(270, 82, O, 150) + txt(270, 160, '6', '#ff9a8a', 36), 'Same trick again? Fewer points. Change your trick.'],
    [key(38, 30, '1') + key(148, 30, '2') + key(258, 30, '3') + P(100, 128, O, 160) + txt(222, 122, 'x2', '#7dff8a', 54) + txt(222, 164, 'or 0', '#ff9a8a', 30), 'Choose your last trick. Land it: double points.']],
  last: [
    [bed(40, 260, 16) + P(112, 134, O) + P(226, 66, B) + arrow('M264 36V104') + txt(112, 66, '1', '#fff', 30) + txt(292, 40, '2', '#fff', 30), 'Land just after your brother. You steal his bounce.'],
    [bed(40, 260, 0, 46) + P(64, 84, O, -30) + P(226, 58, B) + arrow('M136 84Q112 62 92 76') + txt(64, 26, '-1 &#9829;', '#ff9a8a', 26), 'He flies to the red end. He loses a life.'],
    [bed(40, 260, 0, 46) + P(170, 112, O) + arrow('M84 106Q112 78 140 92') + key(148, 20, 'R'), 'Near the red end? Press R: back to safety.'],
    [txt(170, 84, '&#9829; &#9829; &#9829;', '#ff6a7a', 54) + txt(170, 146, '3 LIVES', '#fff', 34), 'You have 3 lives. Win 3 rounds.']],
};

export class VersusView {
  constructor(o) {
    Object.assign(this, o); this.models = []; this.seen = null; this.kind = ''; this.was = {}; this.page = 0; const T = this;
    if (typeof document !== 'undefined') { const c = document.createElement('style'); c.textContent = CSS; document.head.append(c); const e = this.el = document.createElement('div'); e.id = 'vs'; e.innerHTML = `<div id="vsTop" hidden></div><div class="vsJ" id="vsJ0"></div><div class="vsJ" id="vsJ1"></div><div id="vsBet" hidden></div>`; document.querySelector('#hud').append(e); document.addEventListener?.('click', (x) => { const b = x.target.closest?.('[data-vs]'); if (b) { T.sound.play('ui_click', { vol: .6 }); T.turn(b.dataset.vs); } }); this.q = (s) => e.querySelector(s); }
    const mine = (i) => i === T.me, P = (i) => T.views()?.[i]?.com.clone(), snd = (n, v = .6, r = 1) => T.sound.play(n, { vol: v, rate: r }), col = (i) => T.team[i].css, pop = (i, text, c, size = 32) => { const p = P(i); if (!p) return; p.y += .8; T.st.pop(text, p, { col: c, size: size * T.hz(), sec: 1.3 }); };
    this.on = {
      vsmode: (d) => { T.clear(); snd('ready', .5); if (d.kind === 'last') T.load(); }, vsok: (d) => snd('tick', d.on ? .5 : .25), vsdone: (d) => { if (mine(d.who)) T.shout('9 TRICKS DONE', 'Wait for your brother', col(d.who), 3); },
      // ---- last man
      vsround: (d) => { const R = V.ROUNDS[d.rd - 1]; T.seen = null; T.shout('ROUND ' + d.rd, R.name, '#ffe08a', 1.3); snd('clock_bong', .5); },
      vstheft: (d) => { const p = P(d.who); snd('caught', .7, 1.1); snd('tramp_double', .4 + .4 * d.q); if (p) T.st.ring({ ...p, x: p.x, y: BEDY + .05, z: p.z }, col(d.who), 2.4, .5); pop(d.from, 'ROBBED!', '#ffb59a', 34); if (mine(d.who)) T.shout('YOU STOLE HIS BOUNCE', '', col(d.who), 1.1); else T.shout('HE STOLE YOUR BOUNCE', 'Land just after him', col(d.who), 1.3); T.arena.cheer(.4); },
      vsbump: (d) => { const w = T.now().who; pop(d.who, 'BUMP!', '#ffe08a', 34); snd('squash', .5); snd(w.sfx, .5); if (mine(d.who)) T.shout('HIT BY ' + w.name, 'You move to the red end', '#ffe08a', 1.3); },
      vsout: (d) => { const w = d.why === 'thing' ? T.now().who : null, t = w ? 'HIT BY ' + w.name : mine(d.who) || d.why !== 'fall' ? WHY[d.why][0] : 'HE FELL'; pop(d.who, t, '#ff8a7a', 38); snd('squash', .6); snd(w ? w.sfx : 'crowd_ooh', .6); T.st.shake(mine(d.who) ? .3 : .12); T.hurt = d.who; if (mine(d.who) && d.left > 0) T.shout(t, d.why === 'low' ? 'Press SPACE to bounce high' : d.why === 'still' ? 'Press SPACE to bounce' : `You have ${d.left} ${d.left === 1 ? 'life' : 'lives'}`, '#ff8a7a', 1.2); },
      vswon: (d) => { T.shout(mine(d.won) ? 'YOU WIN THE ROUND' : 'YOUR BROTHER WINS THE ROUND', { lives: 'More lives left', 'a whisker': 'He fell a moment later', thefts: 'More stolen bounces', 'air time': 'More time in the air', 'the dog chose': 'Even. The dog chose' }[d.why].replace('He', mine(d.won) ? 'You' : 'He'), col(d.won), 2.3); snd(mine(d.won) ? 'win_small' : 'crowd_ooh', .6); T.arena.cheer(.8); },
      // ---- show-off
      vscards: (d) => T.judges(d), vsyawn: (d) => { pop(d.who, 'YAWN...', '#cfd6e6'); if (mine(d.who)) T.shout('TOO SLOW', 'You lost one trick', '#ffd0b0', 3); snd('crowd_ooh', .3); },
      vsturn: (d) => { if (d.first) { snd('riser', .5); T.shout('LAST TRICK', mine(d.who) ? 'Choose your trick' : 'Your brother chooses first', '#ffe08a', 3); } else snd('tick', .6); },
      vsbet: (d) => { snd('lights_on', .5); snd('letter_stamp', .5); T.shout(d.name.toUpperCase(), mine(d.who) ? 'You chose this trick' : 'Your brother chose this trick', col(d.who), 3); },
      vssolo: () => { snd('ready', .6); setTimeout(() => { const s = T.session.s; if (V.on(s) && s.vs.step === 'solo') T.shout('NOW DO IT', V.LADDER[s.vs.P[T.me].bet].name, col(T.me), 3); }, 1600); },
      vsres: (d) => { T.judges({ ...d, name: d.why ? '' : d.name, n: 10, r: 0, fell: d.why === 'fell', last: 1 }); const g = !d.why; if (mine(d.who)) T.shout(g ? 'YOU DID IT' : '0 POINTS', g ? `${fmt(d.t)} points` : { fell: 'You fell', other: `You did: ${d.did}`, time: 'No trick done' }[d.why], g ? '#9be26a' : '#ff8a7a', 3); snd(g ? 'win_small' : 'crowd_ooh', .6); if (g) T.arena.cheer(1); else T.arena.gasp(); },
      vsend: (d) => { const w = mine(d.won); snd(w ? 'win_epic' : 'lose', .6); snd('crowd_cheer', .6); T.arena.cheer(1); T.say(w ? 'win' : 'lose', 2); T.confetti(); },
    };
  }
  now() { return V.ROUNDS[clamp((this.session.s?.vs?.rd || 1) - 1, 0, 4)]; }
  who(i) { return i === this.me ? 'You' : 'Your brother'; }
  css(i) { return `--c:${this.team[i].css}`; }
  buttons() { return Object.entries(V.KINDS).map(([k, x]) => `<button class="go" data-a="${k}"><span>${x.name}<small>${x.line}</small></span></button>`).join(''); }

  // three cards on his side of the screen, the same joke on both PCs
  judges(d) {
    const e = this.q?.('#vsJ' + d.who); this.sound.play('card_flip', { vol: .5 }); if (!e) return; const j = d.q % 3, J = V.JUDGES[j], l = d.fell ? V.FALLQ : d.c[j] >= (d.last ? 12 : 6) ? J.hi : d.r ? ['We saw that one.', 'Again? Really?', 'Copy, paste.'] : J.lo, name = d.name || (d.fell ? 'Splat' : 'Nothing');
    e.classList.remove('on'); void e.offsetWidth; e.innerHTML = `<div class="q">${J.name}: ${l[(d.q >> 2) % l.length]}</div><div class="r">${V.JUDGES.map((x, i) => `<div class="j">${FACE[i]}<span class="n">${fmt(d.c[i])}</span></div>`).join('')}</div><div class="t">${d.fell ? 'fell: ' : d.r ? 'same trick: ' : ''}+${fmt(d.t)}</div>`; e.classList.add('on'); clearTimeout(e.off); e.off = setTimeout(() => e.classList.remove('on'), d.last ? 4500 : 3000);
    e.title = name; const n = Math.min(12, Math.round(d.t / 2)); if (d.t > 0) this.sound.ladder('score_ding', n, { vol: d.who === this.me ? .5 : .25 }); if (d.t >= 18) this.arena.cheer(.6);
  }
  // the one line that says what to do now
  todo(v) {
    if (v.kind === 'last') { const F = this.floor, t = V.clock(F, this.session.now()), near = V.visits(v.seed, Math.max(1, v.rd)).some((x) => x.c - t > -.4 && x.c - t < 2.6); return v.step !== 'play' ? 'Get ready.' : near ? `Jump over ${this.now().who.name.toLowerCase()}.` : V.pushed(F) > .45 ? 'Red end is close. Press R.' : 'Land just after your brother.'; }
    const p = v.P[this.me]; return v.step === 'play' ? (p.done ? 'Wait for your brother.' : p.n ? 'Do another trick.' : 'Bounce high. Then do a trick.') : v.step === 'bet' ? (v.turn === this.me ? 'Choose: press 1, 2 or 3.' : 'Your brother chooses. Wait.') : v.step === 'solo' ? (p.res ? 'Wait for your brother.' : `Do this: <b>${V.LADDER[p.bet].name}</b>`) : '';
  }
  card(s) {
    const v = s.vs, do1 = `<b>${this.todo(v)}</b>`; if (v.kind === 'last') return [v.rd ? 'Round ' + v.rd : V.KINDS.last.name, do1 + '<br>Red end or fall: lose a life.', '', ''];
    const row = v.P.map((p, i) => `<div style="${this.css(i)}"><div class="vsrow"><span>${this.who(i)}</span><b>${fmt(p.pts)}</b></div><div class="vspips">${Array.from({ length: V.SHOW.n }, (_, k) => { const l = p.list[k], r = k === V.SHOW.n - 1 ? p.res : null; return `<u class="${l ? (l.fell || !l.name ? 'x' : 'on') : r ? (r.why ? 'x' : 'on') : ''}${k === V.SHOW.n - 1 ? ' l' : ''}"></u>`; }).join('')}</div></div>`).join('');
    const end = (v.step === 'play' && v.P.some((p) => p.done) || v.step === 'solo' && v.P.some((p) => p.res)) ? `<div class="vsnext"><button data-a="ready">ENTER: stop here</button>${this.dots(v)}</div>` : ''; return [V.KINDS.show.name, do1 + '<br>Most points wins.', row + end, ''];
  }
  dots(v) { return `<span class="vsdots">${[0, 1].map((i) => `<i style="${this.css(i)}" class="${v.ok[i] ? 'ok' : ''}">${this.who(i)}</i>`).join('')}</span>`; }
  pages(kind) { return PAGES[kind].map(([h, text]) => ({ svg: pic(h), text })); }
  // next, back, skip: everybody turns his own pages; the last NEXT says ready
  turn(k) { const s = this.session.s; if (!V.on(s) || s.vs.step !== 'intro') return false; const n = PAGES[s.vs.kind].length; if (k === 'back') this.page = Math.max(0, this.page - 1); else if (k === 'skip') { this.page = n - 1; if (!s.vs.ok[this.me]) this.session.act({ a: 'ready' }); } else if (this.page < n - 1) this.page++; else this.session.act({ a: 'ready' }); this.redraw = true; return true; }
  key(code) { const s = this.session.s, a = V.key(s, this.me, code); if (V.on(s) && s.vs.step === 'intro') return code === 'Enter' ? this.turn('next') : code === 'ArrowRight' ? this.page < PAGES[s.vs.kind].length - 1 && this.turn('next') : code === 'ArrowLeft' ? this.turn('back') : false; if (!a) return false; this.session.act(a); return true; }
  screen(s) {
    const v = s.vs, me = this.me; if (v.step === 'intro') { const L = PAGES[v.kind], n = L.length, i = Math.min(this.page, n - 1); return `<h2>${V.KINDS[v.kind].name}</h2><div class="vspic">${pic(L[i][0])}</div><p class="vsline">${L[i][1]}</p><p class="vsnum">${i + 1} of ${n}</p><div class="row">${i ? '<button class="btn alt" data-vs="back">BACK</button>' : ''}<button class="btn" data-vs="next">${i < n - 1 ? 'ENTER: NEXT' : v.ok[me] ? 'ENTER: not ready' : 'ENTER: START'}</button>${i < n - 1 && !v.ok[me] ? '<button class="btn alt" data-vs="skip">Skip</button>' : ''}<button class="btn alt" data-a="menu">Menu</button></div>${this.dots(v)}`; }
    if (v.step !== 'end') return ''; const w = v.won === me, two = (f) => `<div class="vsend">${[0, 1].map((i) => `<div style="${this.css(i)}">${this.who(i)}${f(i)}</div>`).join('')}</div>`, W = s.vsw?.[v.kind] || [0, 0]; let h = `<h2>${w ? 'You win!' : 'Your brother wins!'}</h2>`;
    if (v.kind === 'show') { h += two((i) => { const p = v.P[i], t = p.list.filter((l) => l.name && !l.fell).sort((a, c) => c.t - a.t)[0]; return `<b>${fmt(p.pts)}</b>${t ? `Best: ${t.name}` : 'No trick'}<br>Last trick: ${p.res?.why ? '0' : '+' + fmt(p.res?.t || 0)}`; }); if (v.why !== 'points') h += `<p>Same points. ${{ neatness: 'Cleaner landings win.', height: 'The highest jump wins.' }[v.why] || 'Kevin tossed a coin.'}</p>`; }
    else { h += two((i) => `<b>${v.w[i]}</b>${v.tot.th[i]} stolen bounce${v.tot.th[i] === 1 ? '' : 's'}`); for (const i of [0, 1]) { const l = Object.entries(v.tot.by[i]).sort((a, c) => c[1] - a[1])[0]; if (l) h += `<p>${this.who(i)} ${WHY[l[0]][1]} ${l[1]} time${l[1] === 1 ? '' : 's'}.</p>`; } }
    return h + `<p>Matches won: you ${W[me]}, your brother ${W[1 - me]}.</p><div class="row"><button class="btn" data-a="vsagain">ENTER: ${v.ok[me] ? 'not yet' : 'play again'}</button><button class="btn alt" data-a="menu">Menu</button></div>${this.dots(v)}`;
  }

  // ------------------------------------------------------------ every picture
  frame(dt, s) {
    const v = V.on(s) ? s.vs : null, cam = this.cam?.(); if (!v) { if (this.kind) { this.clear(); this.kind = ''; if (cam) cam.focus = null; } return; } this.kind = v.kind;
    const focus = v.step === 'end' ? v.won : null; if (cam && this.focus !== focus) { this.focus = focus; cam.focus = focus; }
    if (v.kind === 'last') { this.top(v); this.world(v, dt); } else this.betting(v);
  }
  set(id, h) { if (this.was[id] === h) return false; this.was[id] = h; const e = this.q?.(id); if (e) e.innerHTML = h; return true; }
  show(id, on) { const e = this.q?.(id); if (e && e.hidden === on) e.hidden = !on; }
  top(v) {
    const live = v.step === 'play' || v.step === 'gap', left = Math.max(0, Math.ceil(V.LAST.end - Math.max(0, v.t))), hearts = (i) => `<i class="h ${this.hurt === i ? 'hit' : ''}" style="${this.css(i)}">${'&#9829;'.repeat(v.lives[i])}<u>${'&#9829;'.repeat(V.LAST.lives - v.lives[i])}</u></i>`, n = (i) => `<i class="b" style="${this.css(i)}">${v.w[i]}</i>`; this.show('#vsTop', live); if (!live) return;
    if (this.set('#vsTop', `${hearts(0)}${n(0)}<span class="k ${left <= V.LAST.end - V.LAST.late ? 'low' : ''}">${v.step === 'play' ? left : '-'}</span>${n(1)}${hearts(1)}`)) this.hurt = -1;
  }
  betting(v) {
    this.show('#vsBet', v.step === 'bet'); if (v.step !== 'bet' || !v.offer) return; const my = v.turn === this.me, gap = Math.abs(v.P[0].pts - v.P[1].pts);
    this.set('#vsBet', `<h4>${my ? 'Choose your last trick' : 'Your brother chooses'}</h4><div class="o">${v.offer[v.turn].map((i, k) => { const l = V.LADDER[i]; return `<button data-a="bet" data-k="${k}" ${my ? '' : 'disabled'}><b>${k + 1}</b> ${l.name}<small>${my && this.floor.g?.info.face < 0 ? l.keys.replace(/LEFT|RIGHT/, (x) => (x === 'LEFT' ? 'RIGHT' : 'LEFT')) : l.keys}</small><small>${['easy', 'hard', 'very hard'][k]}</small></button>`; }).join('')}</div><div style="margin-top:8px">Land it: <b>double points${v.turn === v.first ? '' : ` + ${V.SHOW.kevin}`}</b>. Miss it: <b>0</b>.</div><div>${gap ? `${my ? 'You are' : 'He is'} ${v.turn === v.first ? 'ahead' : 'behind'} by ${fmt(gap)}.` : 'Same points now.'}</div>${v.clock ? '<div class="bar"><i></i></div>' : ''}`); const b = this.q?.('#vsBet .bar i'); if (b) b.style.transform = `scaleX(${clamp(1 - v.pt / V.SHOW.bet, 0, 1)})`;
  }
  // the red ends of the bed and who comes running across it. Same clock as the judging: what you see is what hits you
  load() { if (this.loading || !this.loadModel) return; this.loading = true; V.ROUNDS.forEach((r, i) => Promise.resolve(this.loadModel(r.who.model, { height: r.who.top })).then((m) => { m.visible = false; this.st.scene.add(m); this.models[i] = m; }).catch(() => {})); }
  world(v, dt) {
    const F = this.floor, t = V.clock(F, this.session.now()), { THREE, st } = this, go = v.step === 'play' && F.vs?.rd === v.rd && t > -1; this.load();
    if (!this.red && THREE) this.red = [-1, 1].map((k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.1), new THREE.MeshBasicMaterial({ color: '#ff2a3c', transparent: true, opacity: .45, depthWrite: false, side: 2 })); m.rotation.x = -Math.PI / 2; m.userData.k = k; st.scene.add(m); return m; });
    const z = V.zoneAt(clamp(v.rd, 1, 5), Math.max(0, t)), w = 2.15 - z; this.red?.forEach((m) => { m.visible = v.rd > 0 && w > .02; m.scale.x = Math.max(.01, w); m.position.set(m.userData.k * (z + w / 2), BEDY + .04, 0); m.material.opacity = .4 + .12 * Math.sin(t * 5); });
    this.models.forEach((m) => { if (m) m.visible = false; }); if (!go) return; const R = V.ROUNDS[v.rd - 1].who, m = this.models[v.rd - 1];
    V.visits(v.seed, v.rd).forEach((x, i) => {
      const k = t - x.c; if (k > -2.3 && k < 0 && this.seen !== v.rd + '/' + i) { this.seen = v.rd + '/' + i; this.sound.play(R.sfx, { vol: .7, pan: -x.dir * .7 }); st.pop((x.dir > 0 ? '\u25B6 ' : '') + R.name + (x.dir < 0 ? ' \u25C0' : ''), { x: -x.dir * 2.6, y: 2.2, z: 0 }, { col: '#ffe08a', size: 30 * this.hz(), sec: 1.4, rise: 20 }); }
      if (!m) return; const px = V.whereIs(x, v.rd, t), a = Math.abs(px); if (a > 4.6) return; const off = clamp((a - 2.2) / 1.6, 0, 1), hop = Math.abs(Math.sin(t * 9)) * .07; m.visible = true; m.position.set(px, BEDY * (1 - off * off) + (off > 0 && off < 1 ? Math.sin(off * Math.PI) * .35 : 0) + hop, 0); m.rotation.set(0, x.dir * Math.PI / 2, Math.sin(t * 18) * .06);
    });
  }
  clear() { this.was = {}; this.page = 0; this.seen = null; this.hurt = -1; this.focus = null; this.show('#vsTop', false); this.show('#vsBet', false); for (const i of [0, 1]) this.q?.('#vsJ' + i)?.classList.remove('on'); this.models.forEach((m) => { if (m) m.visible = false; }); this.red?.forEach((m) => { m.visible = false; }); }
}
