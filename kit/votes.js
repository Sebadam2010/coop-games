// YES / MAYBE / NO and feedback for every game on the main page, the same on every PC.
// Shared through one public entry of mantledb.sh (no account, anyone with the link can read and write it: nothing private goes in there).
// Entry: { "v_<game>": {v:'yes'|'maybe'|'no'|'', at}, "n_<game>_<id>": {t:text, at} or {del:1, at} }; the newer "at" wins.
// "w_<game>": {v:'stop'|'', at} = work on this game is stopped (the button under the feedback).
// Each PC keeps a copy and sends again whatever the shared entry lacks, so a lost line or a wiped entry repairs itself.
const NAME = (() => { try { return localStorage.duoVotesEntry || 'site'; } catch { return 'site'; } })(); // tests use an entry of their own
const URL_ = 'https://mantledb.sh/v2/two-player-trouble-k7q2/' + NAME, KEEP = 'duoVotes-' + NAME, MAX = 500;
const KEY = /^([vw]_[a-z0-9-]{1,40}|n_[a-z0-9-]{1,40}_[a-z0-9]{1,20})$/, WORDS = { yes: 'YES', maybe: 'MAYBE', no: 'NO' };
let all = {}; try { all = JSON.parse(localStorage[KEEP] || '{}') || {}; } catch {}
const keep = () => { try { localStorage[KEEP] = JSON.stringify(all); } catch {} };
const good = (k, x) => KEY.test(k) && x && typeof x === 'object' && Number.isFinite(x.at) && x.at < Date.now() + 864e5 && (k[0] === 'w' ? x.v === '' || x.v === 'stop' : k[0] === 'v' ? x.v === '' || Object.hasOwn(WORDS, x.v) : x.del || typeof x.t === 'string' && x.t.length <= MAX);
const ask = async (method, body) => { const r = await fetch(URL_, { method, cache: 'no-store', signal: AbortSignal.timeout(12000), ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) }); if (r.status === 404) return null; if (!r.ok) throw new Error('votes ' + r.status); return r.json(); };

let busy = false, again = false, state = 'wait'; const cards = new Map();
// read the shared entry, take what is newer there, send what is newer here
async function sync() {
  if (busy) { again = true; return; } busy = true;
  try {
    const there = await ask('GET'), send = {};
    for (const [k, x] of Object.entries(there || {})) if (good(k, x) && !(all[k]?.at >= x.at)) all[k] = x;
    for (const [k, x] of Object.entries(all)) if (!there || !good(k, there[k]) || there[k].at < x.at) send[k] = x.del ? { t: null, ...x } : x;
    keep();
    if (Object.keys(send).length) { if (there && await ask('PATCH', send) === null || !there) await ask('POST', all); }
    state = 'ok';
  } catch { state = 'off'; }
  busy = false; paint(); if (again) { again = false; sync(); }
}
const set = (k, x) => { all[k] = { ...x, at: Math.max(Date.now(), (all[k]?.at || 0) + 1) }; keep(); state = 'wait'; paint(); sync(); };

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const day = (at) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
function paint() {
  for (const [g, c] of cards) {
    const v = all['v_' + g]?.v || ''; for (const b of c.btns) { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    const stop = all['w_' + g]?.v === 'stop'; c.card.classList.toggle('stopped', stop); c.sign.hidden = !stop; c.stop.textContent = stop ? 'Undo stop' : 'Stop work on this game'; c.stop.setAttribute('aria-pressed', stop);
    const list = Object.entries(all).filter(([k, x]) => k.startsWith('n_' + g + '_') && !x.del).sort((a, b) => a[1].at - b[1].at), sig = JSON.stringify(list);
    if (sig !== c.sig) { c.sig = sig; c.list.replaceChildren(...list.map(([k, x]) => { const li = el('li'), t = el('div', 'fbt', x.t), d = el('small', '', day(x.at)), del = el('button', 'fbx', '×'); del.type = 'button'; del.title = 'Delete this note'; del.setAttribute('aria-label', 'Delete this note');
      del.onclick = () => { if (del.classList.contains('sure')) set(k, { del: 1 }); else { del.classList.add('sure'); del.textContent = 'Delete?'; setTimeout(() => { del.classList.remove('sure'); del.textContent = '×'; }, 3000); } }; li.append(t, d, del); return li; })); c.list.scrollTop = 1e6; }
    c.note.textContent = c.touched ? { ok: 'Saved for both of you', wait: 'Saving…', off: 'No connection. Kept on this PC, sent later' }[state] : ''; c.note.classList.toggle('off', state === 'off');
  }
}
function build(a) {
  const g = a.getAttribute('href').split('/')[1], card = el('div', 'card'), box = el('div', 'fb'), row = el('div', 'fbv'), form = el('form', 'fbf'), txt = el('textarea'), go = el('button', 'fbs', 'Send'), c = { btns: [], list: el('ul'), note: el('div', 'fbn'), sig: '[]', touched: false, card, stop: el('button', 'fbstop'), sign: el('div', 'fbsign', 'Work stopped. You can still play it') };
  a.replaceWith(card); card.append(a, box); row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Did you enjoy it?');
  for (const v in WORDS) { const b = el('button', 'fb-' + v, WORDS[v]); b.type = 'button'; b.dataset.v = v; b.onclick = () => { c.touched = true; set('v_' + g, { v: all['v_' + g]?.v === v ? '' : v }); }; c.btns.push(b); row.append(b); }
  txt.maxLength = MAX; txt.rows = 1; txt.placeholder = 'Write feedback'; txt.setAttribute('aria-label', 'Feedback for ' + (a.querySelector('h2')?.textContent || g)); go.type = 'submit';
  const fit = () => { txt.style.height = 'auto'; txt.style.height = Math.min(160, txt.scrollHeight + 4) + 'px'; form.classList.toggle('has', !!txt.value.trim()); }; txt.oninput = fit;
  txt.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } };
  form.onsubmit = (e) => { e.preventDefault(); const t = txt.value.trim(); if (!t) return txt.focus(); c.touched = true; txt.value = ''; fit(); set('n_' + g + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), { t }); };
  c.stop.type = 'button'; c.stop.onclick = () => { c.touched = true; set('w_' + g, { v: all['w_' + g]?.v === 'stop' ? '' : 'stop' }); };
  form.append(txt, go); box.append(c.sign, el('div', 'fbq', 'Did you enjoy it?'), row, c.list, form, c.stop, c.note); cards.set(g, c);
}
const CSS = '.fb button.fbstop{align-self:center;display:block;margin:8px auto 0;min-height:36px;padding:6px 14px;border-radius:10px;border:1.5px solid #ffffff59;background:none;color:#ffffffb8;font:600 14px Outfit,sans-serif;cursor:pointer}.fb button.fbstop:hover,.fb button.fbstop:focus-visible{background:#ffffff18;color:#fff}.fbsign{margin:0 0 8px;padding:7px 10px;border-radius:10px;background:#c8372d;color:#fff;font:700 14px Outfit,sans-serif}.fbsign[hidden]{display:none}.stopped .pic{filter:grayscale(.85) brightness(.75)}';
export function votes(links) { document.head.append(el('style', '', CSS)); for (const a of links) build(a); paint(); sync(); setInterval(() => { if (!document.hidden) sync(); }, 20000); addEventListener('visibilitychange', () => { if (!document.hidden) sync(); }); addEventListener('online', sync); }
