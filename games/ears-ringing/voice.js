// The game's own voice: straight between the two PCs, never stored. Only if both choose it. Runs through the same ears as everything else.
export class Talk {
  constructor(net, ears, say) { this.net = net; this.ears = ears; this.say = say; this.want = [null, null]; this.on = false; this.muted = false; }
  // mine or his choice: 'game' or 'discord'
  choose(who, v) { this.want[who] = v; if (this.want[0] === 'game' && this.want[1] === 'game') this.start(); else if (this.want.includes('discord')) this.stop(); }
  async mic() { if (this.own) return true; try { this.own = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); return true; } catch { return false; } }
  async start() { const n = this.net; if (this.on || this.busy || n.local || !n.peer || !this.own) return; this.busy = true; if (n.isHost) { if (this.bound !== n.peer) { this.bound = n.peer; n.peer.on('call', (c) => { if (!this.own || this.want.includes('discord')) return c.close(); c.answer(this.own); this.take(c); }); } } else { const c = n.peer.call(n._id(n.code), this.own); if (c) this.take(c); } this.busy = false; }
  take(c) { this.call?.close(); this.call = c; c.on('stream', (s) => { if (this.call !== c) return; /* Chrome moves no sound of a far stream unless an element holds it */ const a = this.el ||= new Audio(); a.srcObject = s; a.muted = true; a.play().catch(() => {}); this.ears.voice(s); this.on = true; this.say?.(true); }); c.on('close', () => { if (this.call === c) { this.on = false; this.ears.hush(); this.say?.(false); } }); c.on('error', () => {}); }
  again() { this.call?.close(); this.call = null; this.on = false; this.busy = false; if (this.want[0] === 'game' && this.want[1] === 'game') setTimeout(() => this.start(), this.net.isHost ? 0 : 900); }
  mute(m) { this.muted = m; for (const t of this.own?.getTracks() || []) t.enabled = !m; }
  stop() { this.call?.close(); this.call = null; this.on = false; this.ears.hush(); for (const t of this.own?.getTracks() || []) t.stop(); this.own = null; this.say?.(false); }
}
