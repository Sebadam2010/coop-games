// Two-player networking. Player 0 = host (runs the rules and physics), player 1 = guest.
//   net.send(type, data)            reliable, ordered
//   net.fast(type, data)            newest-wins; for snapshots and cursors (older packets are dropped per type)
//   net.on(type, (data) => {})      receive;  special types: '@open' (peer joined or came back), '@close'
// Transports: PeerJS over the internet, or BroadcastChannel for tests (?net=local&lag=80).
const ICE = { config: undefined }; // PeerJS defaults: public STUN plus its free TURN relay
export class Net {
  constructor(game) { this.game = game; this.h = {}; this.connected = false; this.me = 0; this.isHost = true; this.rtt = 0; this.seqOut = 0; this.seqIn = {}; this.last = 0; globalThis.addEventListener?.('pagehide', () => { if (this.connected) (this._now || this._tx)?.({ t: '@bye' }, false); }); }
  on(t, f) { (this.h[t] ??= []).push(f); return this; }
  emit(t, d) { for (const f of this.h[t] || []) f(d); }
  send(t, d) { this._tx?.({ t, d }, false); }
  fast(t, d) { this._tx?.({ t, d, s: ++this.seqOut }, true); }
  _rx(m) {
    this.last = performance.now();
    if (m.s) { if (m.s <= (this.seqIn[m.t] || 0)) return; this.seqIn[m.t] = m.s; }
    if (m.t === '@bye') return this._close(); // the partner's page is closing: do not wait for the time-out
    if (m.t === '@ping') return this.send('@pong', m.d);
    if (m.t === '@hi') return;
    if (m.t === '@pong') { const r = performance.now() - m.d; this.rtt = this.rtt ? this.rtt * .8 + r * .2 : r; return; }
    this.emit(m.t, m.d);
  }
  _open() { if (this.connected) return; this.connected = true; this.seqIn = {}; this.last = performance.now(); clearInterval(this._pi); this._pi = setInterval(() => { this.fast2ping(); if (performance.now() - this.last > 9000) this._close(); }, 1000); this.emit('@open'); }
  fast2ping() { this.send('@ping', performance.now()); }
  _close() { if (!this.connected) return; this.connected = false; clearInterval(this._pi); const old = this.c; this.c = null; if (old) this._hang(old); /* only the guest dials: hang up, so that it notices and calls again */ this.emit('@close'); if (!this.isHost && !this.local) this._dial(); }

  local_(role, room, lag) {
    this.local = true; this.isHost = role !== 'guest'; this.me = this.isHost ? 0 : 1;
    const ch = new BroadcastChannel('duo-' + this.game + room), from = this.me;
    let line = Promise.resolve(); // reliable messages keep their order, like the real channel
    this._tx = (m, fast) => { const s = JSON.stringify(m), d = new Promise((r) => setTimeout(r, lag + (lag ? Math.random() * lag * .3 : 0))); if (fast) d.then(() => ch.postMessage({ from, s })); else line = Promise.all([line, d]).then(() => ch.postMessage({ from, s })); };
    this._now = (m) => ch.postMessage({ from, s: JSON.stringify(m) }); ch.onmessage = (e) => { if (e.data.from === from) return; if (e.data.hi) { if (!this.connected) { ch.postMessage({ from, hi: 1 }); this._open(); } return; } this._rx(JSON.parse(e.data.s)); };
    const k = setInterval(() => { if (this.connected) clearInterval(k); else ch.postMessage({ from, hi: 1 }); }, 200);
  }
  // Host a room. Resolves with the code once the room is reachable.
  // With a code: open that same room again. The room service keeps the old name for up to a minute after a page has gone; it gives it back at once to
  // whoever shows the same token, so this browser always uses its own. Another tab that still has the room open lets go of it. No answer: try again.
  host(code) {
    this.isHost = true; this.me = 0; const gen = this._hg = (this._hg || 0) + 1, t0 = performance.now(), last = this.peer; this.peer = null; last?.destroy(); let key; try { key = localStorage.duoKey ||= Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(36)).join(''); } catch { key = Math.random().toString(36).slice(2); }
    this._tab ??= Math.random().toString(36).slice(2); if (!this._bc && globalThis.BroadcastChannel) { this._bc = new BroadcastChannel('duoHost'); this._bc.onmessage = (e) => { if (e.data.tab !== this._tab && this.isHost && e.data.id === this._id(this.code)) this._evict(); }; }
    this.code = code; if (code) this._bc?.postMessage({ id: this._id(code), tab: this._tab });
    return new Promise((res, rej) => {
      const go = () => {
        if (gen !== this._hg) return; if (!code) this.code = Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('');
        const p = this.peer = new Peer(this._id(this.code), { token: key + this.code }); let up = false, over = false;
        const next = (ms, e) => { if (up || over) return; over = true; clearTimeout(quiet); p.destroy(); if (gen !== this._hg) return; if (performance.now() - t0 > 75000) rej(e); else setTimeout(go, ms); }, quiet = setTimeout(() => next(0, { type: 'the room service does not answer' }), 12000);
        p.on('open', () => { if (over) return; up = true; clearTimeout(quiet); res(this.code); }); p.on('error', (e) => next(e.type === 'unavailable-id' && !code ? 0 : 1500, e));
        p.on('disconnected', () => { if (up && !p.destroyed) setTimeout(() => { if (!p.destroyed) p.reconnect(); }, 1500); }); p.on('connection', (c) => this._wire(c));
      }; go();
    });
  }
  _evict() { this._hg++; const p = this.peer; this.peer = null; p?.destroy(); this.emit('@taken'); }
  join(code) {
    this.isHost = false; this.me = 1; this.code = code.trim().toUpperCase();
    return new Promise((res, rej) => { const p = this.peer = new Peer(); let ok = false; p.on('open', () => { this._dial(); }); p.on('error', (e) => { this.emit('@error', e); if (!ok && e.type !== 'peer-unavailable') rej(e); else if (!this.connected) this._again(2000); }); /* one timer for all: both channels of a call report the missing partner */ p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => p.reconnect(), 1500); }); this.on('@open', () => { ok = true; res(); }); });
  }
  _id(c) { return `brosduo-${this.game}-${c}`; }
  // A call is a pair of channels, 'rel' and 'fast', with the same number. Several calls can be under way at once (the partner was away for a while), and
  // the two PCs may see them open in a different order. So the guest alone decides: the first whole pair wins, it hangs up the others and speaks on it
  // ('@hi'); the host takes a call only once the guest has spoken on it. Until then the host stays silent, and a guest nobody answers calls again after 9 s.
  _dial() { if (this.connected || !this.peer || this.peer.destroyed) return; const id = this._id(this.code), now = performance.now(), n = this._n = (this._n || 0) + 1; // Give up on calls nobody answered: a browser allows only so many, and a partner can be away for an hour.
    for (const [k, x] of this._calls ??= new Map()) if (now - x.at > 20000) { this._calls.delete(k); this._hang(x); }
    for (const label of ['rel', 'fast']) { const c = this.peer.connect(id, { label, reliable: label === 'rel', serialization: 'json', metadata: { n } }); if (c) this._wire(c); } this._again(7000); }
  _again(ms) { clearTimeout(this._re); this._re = setTimeout(() => { if (!this.connected) this._dial(); }, ms); }
  _hang(x) { for (const k of ['rel', 'fast']) { try { x[k]?.close(); } catch {} } }
  _wire(c) {
    const calls = this._calls ??= new Map(), key = c.peer + ' ' + (c.metadata?.n ?? ''), slot = c.label === 'fast' ? 'fast' : 'rel'; let x = calls.get(key);
    if (!x) { calls.set(key, x = { at: performance.now(), key, wait: [], said: false }); if (this.isHost) for (const [k, o] of calls) if (o !== this.c && x.at - o.at > 60000) { calls.delete(k); this._hang(o); } }
    x[slot] = c; const mine = () => x[slot] === c, look = () => { if (mine() && x !== this.c && x.rel?.open && x.fast?.open && (this.isHost ? x.said : !this.connected)) this._take(x); };
    c.on('open', look); c.on('data', (m) => { if (!mine()) return; if (x === this.c) return this._rx(m); if (!this.isHost && this.connected) return; x.said = true; if (x.wait.length < 500) x.wait.push(m); look(); });
    c.on('close', () => { if (!mine()) return; calls.delete(key); if (x === this.c) this._close(); else this._hang(x); }); c.on('error', () => {});
  }
  _take(x) {
    const old = this.c; this.c = x; if (old) this._hang(old); if (this.connected) { this.connected = false; clearInterval(this._pi); this.emit('@close'); } // a refreshed partner on new channels: start clean, or packet numbers restart and get ignored
    this._tx = (m, f) => { const c = this.c, k = f && c?.fast?.open ? c.fast : c?.rel; if (!k?.open) return; if (f && k.dataChannel?.bufferedAmount > 60000) return; k.send(m); };
    if (!this.isHost) { this.send('@hi'); for (const o of [...this._calls.values()]) if (o !== x) { this._calls.delete(o.key); this._hang(o); } }
    this._open(); for (const m of x.wait.splice(0)) if (this.c === x) this._rx(m);
  }
}
// Smooths host snapshots on the guest: push({t, ...numbers/arrays}), sample() returns an interpolated copy ~delay ms behind.
export class Interp {
  constructor(delay = 100) { this.delay = delay; this.b = []; this.off = null; }
  push(s) { const now = performance.now(), o = now - s.t; if (this.b.length && s.t < this.b[this.b.length - 1].t - 1000) { this.b = []; this.off = null; } /* the host refreshed: its clock restarted */ this.off = this.off === null ? o : Math.min(this.off + .02, o); this.b.push(s); if (this.b.length > 40) this.b.shift(); }
  sample() { const b = this.b; if (!b.length) return null; const t = performance.now() - this.off - this.delay; let i = b.length - 1; while (i > 0 && b[i].t > t) i--; const a = b[i], c = b[i + 1]; if (!c || t <= a.t) return a; return lerp(a, c, Math.min(1, (t - a.t) / (c.t - a.t))); }
}
function lerp(a, b, k) { if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * k; if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length ? a.map((v, i) => lerp(v, b[i], k)) : b; if (a && b && typeof a === 'object' && typeof b === 'object') { const o = {}; for (const n in b) o[n] = n in a ? lerp(a[n], b[n], k) : b[n]; return o; } return k < .5 ? a : b; }
