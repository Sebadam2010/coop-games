// OUR SONGS: every finished song, kept on both PCs. Hear it again together, or start a new song with one of its beats. "mine" is stored, not host or guest: next time the roles may be the other way round.
import { NAMES, NEW } from './rules.js'; import { tidy } from './show.js';
const KEY = 'bbSongs', NOISE = 'bbNoise', MAX = 24, ADJ = ['Midnight', 'Rusty', 'Dancing', 'Angry', 'Lucky', 'Sleepy', 'Flying', 'Golden', 'Wobbly', 'Secret', 'Hungry', 'Crooked', 'Royal', 'Lonely', 'Electric', 'Tiny', 'Stolen', 'Barefoot', 'Haunted', 'Sunday', 'Grumpy', 'Velvet', 'Lost'];
export function songName(G) { const c = {}; for (const y of G.layers) for (const n of y.pat) { const t = y.kit && NEW[G.song]?.[n.l] || (NAMES[G.song] || NAMES.street)[n.l]; c[t] = (c[t] || 0) + 1; } const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || 'song'; return `The ${ADJ[Math.abs(G.sid) % ADJ.length]} ${top.replace(/\b./g, (z) => z.toUpperCase())}`; }
const hash = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = h * 33 + t.charCodeAt(i) | 0; return (h >>> 0).toString(36) + t.length.toString(36); };
export const toSong = (G, me, own = []) => ({ id: G.sid, song: G.song, name: songName(G), lv: G.lv || 1, star: 0, L: G.layers.map((y) => ({ m: y.by === me ? 1 : 0, k: y.kit ? 1 : 0, p: tidy(y.pat) })), S: [tidy(G.solo?.[me]), tidy(G.solo?.[1 - me])], own: G.song === 'own' ? own.map((r) => r?.t ? hash(r.t) : null) : undefined });
// what somebody asks for comes over the net: only what a song can be gets through. p: who asked
export const fromSong = (r, p, SONGS) => { if (!r || !Object.hasOwn(SONGS, r.song) || !Array.isArray(r.L) || r.L.length !== 8) return null; const layers = r.L.map((y) => ({ by: y?.m ? p : 1 - p, pat: tidy(y?.p), at: -1, pts: 0, kit: y?.k ? 1 : 0 })); if (layers.some((y) => !y.pat.length)) return null; const solo = [[], []]; solo[p] = tidy(r.S?.[0]); solo[1 - p] = tidy(r.S?.[1]); return { sid: Math.abs(r.id | 0), song: r.song, layers, solo }; };
export class Store {
  constructor(ls = localStorage) { this.ls = ls; try { this.list = JSON.parse(ls[KEY] || '[]'); this.noise = JSON.parse(ls[NOISE] || '{}'); } catch {} if (!Array.isArray(this.list)) this.list = []; this.noise ||= {}; this.list = this.list.filter((s) => s && Array.isArray(s.L) && typeof s.name === 'string'); }
  save() { for (;;) { const used = new Set(this.list.flatMap((s) => s.own || [])); for (const h of Object.keys(this.noise)) if (!used.has(h)) delete this.noise[h]; try { this.ls[KEY] = JSON.stringify(this.list); this.ls[NOISE] = JSON.stringify(this.noise); return true; } catch { if (!this.drop()) return false; } } }
  drop() { const i = this.list.findLastIndex((s) => !s.star); if (i < 1) return false; this.list.splice(i, 1); return true; } // newest first: the oldest one without a star goes
  add(G, me, own) { if (this.list.some((s) => s.id === G.sid)) return false; const s = toSong(G, me, own); this.list.unshift(s); if (s.own) for (const r of own) if (r?.t) this.noise[hash(r.t)] = r.t; while (this.list.length > MAX && this.drop()); this.save(); return true; }
  del(id) { this.list = this.list.filter((s) => s.id !== id); this.save(); }
  star(id) { const s = this.list.find((x) => x.id === id); if (s) { s.star = s.star ? 0 : 1; this.save(); } }
  noises(id) { return (this.list.find((s) => s.id === id)?.own || []).map((h) => h && this.noise[h] || null); }
}
