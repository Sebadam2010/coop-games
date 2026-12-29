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
    if (m.t === '@pong') { const r = performance.now() - m.d; this.rtt = this.rtt ? this.rtt * .8 + r * .2 : r; return; }
    this.emit(m.t, m.d);
  }
  _open() { if (this.connected) return; this.connected = true; this.seqIn = {}; this.last = performance.now(); clearInterval(this._pi); this._pi = setInterval(() => { this.fast2ping(); if (performance.now() - this.last > 9000) this._close(); }, 1000); this.emit('@open'); }
  fast2ping() { this.send('@ping', performance.now()); }
  _close() { if (!this.connected) return; this.connected = false; clearInterval(this._pi); if (this.isHost && this.c) for (const k of ['rel', 'fast']) { try { this.c[k]?.close(); } catch {} } /* only the guest dials: hang up, so that it notices and calls again */ this.emit('@close'); if (!this.isHost && !this.local) this._dial(); }

  local_(role, room, lag) {
    this.local = true; this.isHost = role !== 'guest'; this.me = this.isHost ? 0 : 1;
    const ch = new BroadcastChannel('duo-' + this.game + room), from = this.me;
    let line = Promise.resolve(); // reliable messages keep their order, like the real channel
    this._tx = (m, fast) => { const s = JSON.stringify(m), d = new Promise((r) => setTimeout(r, lag + (lag ? Math.random() * lag * .3 : 0))); if (fast) d.then(() => ch.postMessage({ from, s })); else line = Promise.all([line, d]).then(() => ch.postMessage({ from, s })); };
    this._now = (m) => ch.postMessage({ from, s: JSON.stringify(m) }); ch.onmessage = (e) => { if (e.data.from === from) return; if (e.data.hi) { if (!this.connected) { ch.postMessage({ from, hi: 1 }); this._open(); } return; } this._rx(JSON.parse(e.data.s)); };
    const k = setInterval(() => { if (this.connected) clearInterval(k); else ch.postMessage({ from, hi: 1 }); }, 200);
  }
  // Host a room. Resolves with the code once the room is reachable.
  // With a code: open that same room again (after a refresh the room service can hold the old name for a while, so keep trying).
  host(code, tries = 40) {
    this.isHost = true; this.me = 0; this.code = code || Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('');
    return new Promise((res, rej) => {
      const p = this.peer = new Peer(this._id(this.code)); p.on('open', () => res(this.code));
      p.on('error', (e) => { if (e.type === 'unavailable-id' && !code) { p.destroy(); this.host().then(res, rej); } else if (e.type === 'unavailable-id' && tries > 0) { p.destroy(); setTimeout(() => this.host(code, tries - 1).then(res, rej), 1500); } else rej(e); });
      p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => p.reconnect(), 1500); });
      p.on('connection', (c) => this._wire(c));
    });
  }
  join(code) {
    this.isHost = false; this.me = 1; this.code = code.trim().toUpperCase();
    return new Promise((res, rej) => { const p = this.peer = new Peer(); let ok = false; p.on('open', () => { this._dial(); }); p.on('error', (e) => { this.emit('@error', e); if (!ok && e.type !== 'peer-unavailable') rej(e); else if (!this.connected) setTimeout(() => this._dial(), 2000); }); p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => p.reconnect(), 1500); }); this.on('@open', () => { ok = true; res(); }); });
  }
  _id(c) { return `brosduo-${this.game}-${c}`; }
  _dial() { if (this.connected || !this.peer || this.peer.destroyed) return; const id = this._id(this.code), now = performance.now(); // Give up on calls nobody answered: a browser allows only so many, and a partner can be away for an hour.
    this._calls = (this._calls || []).filter((x) => { if (x.c.open || now - x.at < 20000) return true; try { x.c.close(); } catch {} return false; });
    for (const label of ['rel', 'fast']) { const c = this.peer.connect(id, { label, reliable: label === 'rel', serialization: 'json' }); if (c) { this._calls.push({ c, at: now }); this._wire(c); } } clearTimeout(this._re); this._re = setTimeout(() => { if (!this.connected) this._dial(); }, 7000); }
  _wire(c) {
    const slot = c.label; (this.c ??= {});
    c.on('open', () => {
      // A refreshed partner arrives on new channels while the old ones may still look open: drop both old ones and start clean, or packet numbers restart and get ignored.
      const old = this.c[slot]; if (old && old !== c) { for (const k of ['rel', 'fast']) { const o = this.c[k]; if (o && (k === slot || o.peer !== c.peer || o.open === false)) { this.c[k] = null; try { o.close(); } catch {} } } if (this.connected) { this.connected = false; clearInterval(this._pi); this.emit('@close'); } }
      this.c[slot] = c; this._tx = (m, f) => { const k = f && this.c.fast?.open ? this.c.fast : this.c.rel; if (!k?.open) return; if (f && k.dataChannel?.bufferedAmount > 60000) return; k.send(m); }; if (this.c.rel?.open && this.c.fast?.open && this.c.rel.peer === this.c.fast.peer) this._open(); });
    c.on('data', (m) => this._rx(m)); c.on('close', () => { if (this.c[slot] === c) this._close(); }); c.on('error', () => {});
  }
}
// Smooths host snapshots on the guest: push({t, ...numbers/arrays}), sample() returns an interpolated copy ~delay ms behind.
export class Interp {
  constructor(delay = 100) { this.delay = delay; this.b = []; this.off = null; }
  push(s) { const now = performance.now(), o = now - s.t; if (this.b.length && s.t < this.b[this.b.length - 1].t - 1000) { this.b = []; this.off = null; } /* the host refreshed: its clock restarted */ this.off = this.off === null ? o : Math.min(this.off + .02, o); this.b.push(s); if (this.b.length > 40) this.b.shift(); }
  sample() { const b = this.b; if (!b.length) return null; const t = performance.now() - this.off - this.delay; let i = b.length - 1; while (i > 0 && b[i].t > t) i--; const a = b[i], c = b[i + 1]; if (!c || t <= a.t) return a; return lerp(a, c, Math.min(1, (t - a.t) / (c.t - a.t))); }
}
function lerp(a, b, k) { if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * k; if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length ? a.map((v, i) => lerp(v, b[i], k)) : b; if (a && b && typeof a === 'object' && typeof b === 'object') { const o = {}; for (const n in b) o[n] = n in a ? lerp(a[n], b[n], k) : b[n]; return o; } return k < .5 ? a : b; }
