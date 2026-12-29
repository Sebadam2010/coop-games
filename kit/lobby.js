// const { net } = await lobby({ game:'lights-out', title, tag, how:[['Head','text'],...], load: async (progress)=>{...} })
// Resolves when both players pressed Ready (so audio is unlocked) and assets are loaded. Room link: page.html#CODE
// Test URLs: ?net=local&role=host|guest&room=X&lag=80&auto=1
import { Net } from './net.js'; import { sound } from './audio.js';
const $ = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; };
export async function lobby({ game, title, tag, how = [], load }) {
  const q = new URLSearchParams(location.search), net = new Net(game); window.__net = net;
  const el = $(`<div id="lobby"><div class="box"><h1>${title}</h1><p>${tag}</p><div class="how">${how.map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('')}</div><div class="row act"></div><div class="st"></div></div></div>`); document.body.append(el);
  const act = el.querySelector('.act'), st = el.querySelector('.st'), say = (s) => { st.textContent = s; };
  document.body.append($('<div id="lost"><div>Connection lost<br><small style="font:500 18px Outfit">Trying to reconnect. Keep this page open.</small></div></div>')); const lost = document.getElementById('lost');
  const mini = $('<div id="hudmini"><span class="ping"></span><label>Volume <input type="range" min="0" max="1" step=".05"></label></div>'); document.body.append(mini); const vol = mini.querySelector('input'); vol.value = localStorage.duoVol ?? .8; vol.oninput = () => sound.setVolume(+vol.value); setInterval(() => { mini.querySelector('.ping').textContent = net.connected ? `${Math.round(net.rtt)} ms` : ''; }, 1000);
  let started = false; net.on('@close', () => { if (started) lost.style.display = 'grid'; else say('Your partner left. Waiting for them to come back...'); }); net.on('@open', () => { lost.style.display = 'none'; });
  const loading = Promise.resolve(load?.((s) => { el.dataset.load = s; })).catch((e) => { console.error(e); say('Loading failed: ' + e.message); throw e; }); let loaded = false; loading.then(() => { loaded = true; });
  // Listen before connecting: a partner who is already playing answers a refreshed page at once.
  let mine = false, theirs = false, upd2 = () => {}; net.on('@ready', () => { theirs = true; upd2(); }); net.on('@open', () => { if (mine) net.send('@ready', 1); });
  if (q.get('net') === 'local') { net.local_(q.get('role') || 'host', q.get('room') || 'T', +(q.get('lag') || 0)); }
  else {
    if (!window.Peer) await new Promise((r, j) => { const s = document.createElement('script'); s.src = new URL('../vendor/peerjs.min.js', import.meta.url); s.onload = r; s.onerror = j; document.head.append(s); });
    await new Promise((done) => {
      const doJoin = async (c) => { act.innerHTML = ''; say('Joining room ' + c.toUpperCase() + '...'); try { net.join(c).catch(() => say('Could not reach the room service. Refresh to try again.')); net.on('@error', (e) => { if (e.type === 'peer-unavailable') say('Room not found yet. Still trying. Is your partner\'s page open?'); }); } catch {} done(); };
      if (location.hash.length > 3) { const c = location.hash.slice(1); act.append(Object.assign($('<button class="btn">Join your partner</button>'), { onclick: () => { sound.init(); doJoin(c); } })); return; }
      const mk = $('<button class="btn">Create a room</button>'), inp = $('<input maxlength="5" placeholder="CODE">'), jn = $('<button class="btn alt">Join</button>'); act.append(mk, inp, jn);
      jn.onclick = () => { if (inp.value.trim().length === 5) { sound.init(); doJoin(inp.value); } else say('Type the 5 letter room code first.'); }; inp.onkeydown = (e) => { if (e.key === 'Enter') jn.click(); };
      mk.onclick = async () => { sound.init(); mk.disabled = true; say('Opening a room...'); try { const code = await net.host(); const url = location.origin + location.pathname + '#' + code; act.innerHTML = ''; const cp = $('<button class="btn">Copy invite link</button>'); cp.onclick = async () => { try { await navigator.clipboard.writeText(url); cp.textContent = 'Copied!'; } catch { prompt('Copy this link', url); } }; act.append($(`<div class="big" style="font-size:34px;letter-spacing:6px;padding:6px 14px">${code}</div>`), cp); say('Send the link to your partner. Waiting for them...'); done(); } catch (e) { mk.disabled = false; say('Could not open a room: ' + (e.type || e.message)); } };
    });
  }
  if (!net.connected) await new Promise((r) => net.on('@open', r));
  const upd = () => say(!loaded && mine ? 'Loading...' : mine && !theirs ? 'Ready! Waiting for your partner...' : theirs ? 'Your partner is ready!' : 'Connected! Press Ready.'); upd2 = upd;
  act.innerHTML = ''; const b = $('<button class="btn" id="ready">Ready</button>'); act.append(b); upd(); await new Promise((r) => { b.onclick = () => { sound.init(); r(); }; if (q.get('auto')) b.click(); }); b.disabled = true; mine = true; upd(); await loading; net.send('@ready', 1); upd();
  if (!theirs) await new Promise((r) => { const k = setInterval(() => { if (theirs) { clearInterval(k); r(); } }, 60); }); started = true; sound.play('ready'); el.style.opacity = 0; setTimeout(() => el.remove(), 450); return { net, me: net.me };
}
