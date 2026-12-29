// const { net } = await lobby({ game:'lights-out', title, tag, how:[['Head','text'],...], load: async (progress)=>{...} })
// Resolves when both players pressed Ready (so audio is unlocked) and assets are loaded. Room link: page.html#CODE
// Test URLs: ?net=local&role=host|guest&room=X&lag=80&auto=1
import { Net } from './net.js'; import { loadRun, clearRun, room, live, MODES } from './save.js'; import { sound } from './audio.js';
const $ = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; };
export async function lobby({ game, title, tag, how = [], load, modes = false, fullKey }) {
  const q = new URLSearchParams(location.search), net = new Net(game); window.__net = net;
  const el = $(`<div id="lobby"><div class="box"><h1>${title}</h1><p>${tag}</p><div class="how">${how.map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('')}</div><div class="row act"></div><div class="st"></div></div></div>`); document.body.append(el);
  const act = el.querySelector('.act'), st = el.querySelector('.st'), say = (s) => { st.textContent = s; };
  document.body.append($('<div id="lost"><div>Connection lost<br><small style="font:500 18px Outfit">Trying to reconnect. Keep this page open.</small></div></div>')); const lost = document.getElementById('lost');
  miniBar(net, title, how, fullKey);
  // Somebody is waiting for a player who looks at another tab: ring and show it in the tab's title.
  const name0 = document.title, call = (t) => { if (!document.hidden) return; document.title = t; sound.play('ready'); }; document.addEventListener('visibilitychange', () => { if (!document.hidden) document.title = name0; }); net.on('@open', () => call('(!) Your partner is here')); net.on('@ready', () => call('(!) Your partner is ready'));
  let started = false; net.on('@close', () => { if (started) lost.style.display = 'grid'; else say('Your partner left. Waiting for them to come back...'); }); net.on('@open', () => { lost.style.display = 'none'; });
  const loading = Promise.resolve(load?.((s) => { el.dataset.load = s; })).catch((e) => { console.error(e); say('Loading failed: ' + e.message); throw e; }); let loaded = false; loading.then(() => { loaded = true; });
  // Listen before connecting: a partner who is already playing answers a refreshed page at once.
  let mine = false, theirs = false, upd2 = () => {}; net.on('@ready', () => { theirs = true; upd2(); }); net.on('@open', () => { if (mine) net.send('@ready', 1); upd2(); }); net.on('@close', () => { if (!started) theirs = false; });
  // Host's choices, shown to the guest: difficulty, lesson, carry on with a saved run. back = this page was refreshed in the middle of a game.
  const run = loadRun(game); let back = live.get(game), locked = false; const opt = { mode: MODES.includes(q.get('mode')) ? q.get('mode') : localStorage['duoMode-' + game] || 'normal', lesson: !localStorage['duoSeen-' + game], resume: !!run, text: run?.text || '' }; let shown = null, draw = () => {}; if (run) opt.mode = run.mode;
  net.on('@opt', (o) => { shown = o; draw(); }); const sendOpt = () => { if (net.isHost && modes) net.send('@opt', opt); }; net.on('@open', sendOpt);
  if (q.get('net') === 'local') { net.local_(q.get('role') || 'host', q.get('room') || 'T', +(q.get('lag') || 0)); }
  else {
    if (!window.Peer) await new Promise((r, j) => { const s = document.createElement('script'); s.src = new URL('../vendor/peerjs.min.js', import.meta.url); s.onload = r; s.onerror = j; document.head.append(s); });
    await new Promise((done) => {
      const doJoin = async (c) => { act.innerHTML = ''; say('Joining room ' + c.toUpperCase() + '...'); try { net.join(c).catch(() => say('Could not reach the room service. Refresh to try again.')); net.on('@error', (e) => { if (e.type === 'peer-unavailable') say('Room not found yet. Still trying. Is your partner\'s page open?'); }); } catch {} done(); };
      if (location.hash.length > 3) { const c = location.hash.slice(1); act.append(Object.assign($('<button class="btn">Join your partner</button>'), { onclick: () => { sound.init(); doJoin(c); } })); return; }
      const old = room.get(game), openRoom = async (again) => { sound.init(); act.querySelectorAll('button').forEach((x) => { x.disabled = true; }); say(again ? 'Opening your room again...' : 'Opening a room...'); try { const code = await net.host(again); room.set(game, code); if (again && run) back = true; const url = location.origin + location.pathname + '#' + code; act.innerHTML = ''; const cp = $('<button class="btn">Copy invite link</button>'); cp.onclick = async () => { try { await navigator.clipboard.writeText(url); cp.textContent = 'Copied!'; } catch { prompt('Copy this link', url); } }; act.append($(`<div class="big" style="font-size:34px;letter-spacing:6px;padding:6px 14px">${code}</div>`), cp); say(again ? 'Your room is open again. If your partner still has the page open, they come back by themselves.' : 'Send the link to your partner. Waiting for them...'); done(); } catch (e) { act.querySelectorAll('button').forEach((x) => { x.disabled = false; }); say('Could not open a room: ' + (e.type || e.message)); } };
      if (old) act.append(Object.assign($(`<button class="btn" id="again">${run ? 'Carry on' : 'Same room'}: ${old}</button>`), { onclick: () => openRoom(old) }));
      const mk = $(`<button class="btn${old ? ' alt' : ''}">Create a room</button>`), inp = $('<input maxlength="5" placeholder="CODE">'), jn = $('<button class="btn alt">Join</button>'); act.append(mk, inp, jn);
      jn.onclick = () => { if (inp.value.trim().length === 5) { sound.init(); doJoin(inp.value); } else say('Type the 5 letter room code first.'); }; inp.onkeydown = (e) => { if (e.key === 'Enter') jn.click(); };
      mk.onclick = () => openRoom();
    });
  }
  if (!net.connected) await new Promise((r) => net.on('@open', r));
  const upd = () => say(!loaded && mine ? 'Loading...' : mine && !theirs ? 'Ready! Waiting for your partner...' : theirs ? 'Your partner is ready!' : 'Connected! Press Ready.'); upd2 = upd;
  act.innerHTML = ''; const b = $('<button class="btn" id="ready">Ready</button>'), box = $('<div class="opts"></div>'); act.append(b); act.after(box);
  if (!(back && run)) back = false; if (q.has('resume')) opt.resume = q.get('resume') !== '0' && !!run; else if (!back && q.get('auto')) opt.resume = false;
  const NAME = { relaxed: 'Relaxed', normal: 'Normal', nasty: 'Nasty' };
  draw = () => { if (!modes) return; if (!net.isHost) { const o = shown; box.innerHTML = o ? `<span>${o.resume ? 'Carrying on: ' + o.text + ' &middot; ' : ''}${NAME[o.mode]}${!o.resume && o.lesson ? ' &middot; with the lesson' : ''}</span>` : ''; return; }
    const bt = (k, v, t, on) => `<button data-k="${k}" data-v="${v}" class="${on ? 'on' : ''}" ${locked ? 'disabled' : ''}>${t}</button>`; box.innerHTML = (run ? '<div>' + bt('resume', 1, 'Carry on: ' + (run.text || 'saved run'), opt.resume) + bt('resume', '', 'New run', !opt.resume) + '</div>' : '') + (opt.resume ? '' : '<div>' + MODES.map((m) => bt('mode', m, NAME[m], opt.mode === m)).join('') + '</div><div>' + bt('lesson', 1, 'Teach us', opt.lesson) + bt('lesson', '', 'We know how to play', !opt.lesson) + '</div>'); };
  box.addEventListener('pointerdown', (e) => { const t = e.target.closest('button'); if (!t || locked) return; const k = t.dataset.k, v = t.dataset.v; opt[k] = k === 'mode' ? v : !!v; if (k === 'resume' && v) opt.mode = run.mode; sound.play('ui_click'); draw(); sendOpt(); }); draw(); sendOpt();
  upd(); await new Promise((r) => { b.onclick = () => { sound.init(); r(); }; if (q.get('auto') || back) b.click(); }); b.disabled = true; locked = true; mine = true; draw(); upd(); await loading; net.send('@ready', 1); upd();
  if (!theirs) await new Promise((r) => { const k = setInterval(() => { if (theirs) { clearInterval(k); r(); } }, 60); }); started = true; live.set(game); sound.play('ready'); el.style.opacity = 0; setTimeout(() => el.remove(), 450);
  if (net.isHost && modes) { try { localStorage['duoMode-' + game] = opt.mode; localStorage['duoSeen-' + game] = '1'; } catch {} if (!opt.resume) clearRun(game); }
  const o = net.isHost ? opt : shown || opt; return { net, me: net.me, mode: o.mode, lesson: o.lesson, resume: net.isHost && opt.resume ? run.data : null };
}

// Small bar during play: delay, help (H), mute (M), full screen (F). Help holds the how-to cards, sound sliders, the invite link and the way back to the menu.
function miniBar(net, title, how, fullKey = 'KeyF') { const FK = fullKey.slice(-1);
  const bar = $(`<div id="hudmini"><span class="ping" title="Delay between you two"></span><button data-a="help" title="Help and settings (H)">?</button><button data-a="mute" title="Sound on or off (M)"></button><button data-a="full" title="Full screen (${FK})">&#x26F6;</button></div>`);
  const pan = $(`<div id="helpbox"><div class="hb"><h2>${title}</h2><div class="how">${how.map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('')}</div><div class="sl"><label>Sound<input data-s="v" type="range" min="0" max="1" step=".05"></label><label>Music<input data-s="m" type="range" min="0" max="1" step=".05"></label></div><div class="keys"><span><b>H</b> help</span><span><b>M</b> mute</span><span><b>${FK}</b> full screen</span></div><div class="row2"><button data-a="copy">Copy invite link</button><a href="../../">All games</a><button data-a="help" class="go">Keep playing</button></div><small>The game does not stop while this is open.</small></div></div>`);
  document.body.append(bar, pan); const sp = bar.querySelector('[data-a=mute]'), vol = pan.querySelector('[data-s=v]'), mus = pan.querySelector('[data-s=m]');
  const show = () => { const m = sound.ctx ? sound.muted : localStorage.duoMute === '1'; sp.innerHTML = m ? '&#x1F507;' : '&#x1F50A;'; sp.classList.toggle('off', m); vol.value = localStorage.duoVol ?? .8; mus.value = localStorage.duoMus ?? 1; }; show();
  const run = async (a, el) => { if (a === 'help') { pan.classList.toggle('on'); show(); } else if (a === 'mute') { sound.setMuted(!(sound.ctx ? sound.muted : localStorage.duoMute === '1')); show(); } else if (a === 'full') { try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); } catch {} } else if (a === 'copy') { const u = location.origin + location.pathname + '#' + (net.code || ''); try { await navigator.clipboard.writeText(u); el.textContent = 'Copied!'; setTimeout(() => { el.textContent = 'Copy invite link'; }, 1500); } catch { prompt('Copy this link', u); } } };
  vol.oninput = () => { sound.setVolume(+vol.value); show(); }; mus.oninput = () => sound.setMusic(+mus.value);
  // Clicks here must never reach the game, and a clicked button must not keep the focus (or the space bar would press it again).
  for (const e of [bar, pan]) { for (const t of ['pointerdown', 'mousedown', /* not the up events: a game must see that a held button was let go */ 'click', 'contextmenu', 'wheel']) e.addEventListener(t, (ev) => ev.stopPropagation()); e.addEventListener('mousedown', (ev) => { if (ev.target.type !== 'range') ev.preventDefault(); }); e.addEventListener('click', (ev) => { const b = ev.target.closest('[data-a]'); if (b) { run(b.dataset.a, b); b.blur(); } else if (ev.target === pan) run('help'); }); }
  for (const r of [vol, mus]) r.addEventListener('change', () => r.blur());
  addEventListener('keydown', (e) => { if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return; if (e.code === 'KeyH') run('help'); else if (e.code === 'KeyM') run('mute'); else if (e.code === fullKey) run('full'); else if (e.code === 'Escape') pan.classList.remove('on'); });
  setInterval(() => { bar.querySelector('.ping').textContent = net.connected ? `${Math.round(net.rtt)} ms` : ''; }, 1000);
}
