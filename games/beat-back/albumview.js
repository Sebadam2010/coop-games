// The window with your songs. Everybody looks at his own; HEAR IT and START A SONG act for both.
import { SONGS } from './songs/all.js'; import { LOOK } from './looks.js'; import { ME, HIM, COL } from './art.js'; import { pic } from './pick.js';
export class AlbumView {
  constructor({ store, act, hear }) { Object.assign(this, { store, act, hear }); this.sel = null; this.beat = 0; this.sure = 0; const e = this.el = document.createElement('div'); e.id = 'album'; e.hidden = true; document.body.append(e);
    e.addEventListener('click', (v) => { const b = v.target.closest('button'); if (!b) { if (v.target === e) this.close(); return; } b.blur(); const k = b.dataset.a, s = this.song(); if (k !== 'del') this.sure = 0;
      if (k === 'x') return this.close(); if (k === 'song') { this.sel = +b.dataset.id; this.beat = 0; } if (k === 'beat') { this.beat = +b.dataset.k; this.hear(s, this.beat); } if (k === 'star') this.store.star(s.id); if (k === 'del') { if (this.sure) { this.store.del(s.id); this.sel = null; this.sure = 0; } else this.sure = 1; }
      if (k === 'play') { this.act('hear', { id: s.id, song: s.song, L: s.L, S: s.S }); return; } if (k === 'use') { this.act('borrow', { m: s.L[this.beat].m, p: s.L[this.beat].p, from: s.name }); return this.close(); } this.draw(); }); }
  get open() { return !this.el.hidden; }
  song() { return this.store.list.find((s) => s.id === this.sel) || this.store.list[0]; }
  show(id) { this.sel = id ?? this.sel; this.beat = 0; this.sure = 0; this.el.hidden = false; this.draw(); }
  close() { this.el.hidden = true; }
  draw() { const s = this.song(), top = this.el.querySelector('.list')?.scrollTop || 0; if (!s) { this.el.innerHTML = '<div class="box"><h2>Our songs</h2><p>Finish a song together and it is kept here.</p><button class="btn" data-a="x">Close</button></div>'; return; }
    const tile = (y, k) => `<button data-a="beat" data-k="${k}" class="${k === this.beat ? 'on' : ''}" style="--c:${y.m ? ME : HIM}"><svg viewBox="0 0 64 34">${y.p.map((n) => `<rect x="${2 + n.s * 3.8}" y="${3 + n.l * 7.6}" width="4.600" height="6" rx="1.500" fill="#1c1230"/>`).join('')}</svg></button>`;
    this.el.innerHTML = `<div class="box"><h2>Our songs</h2><div class="cols"><div class="list">${[...this.store.list].sort((a, b) => b.star - a.star).map((x) => `<button data-a="song" data-id="${x.id}" class="${x === s ? 'on' : ''}">${pic(LOOK[SONGS[x.song] ? SONGS[x.song].look : 'street'][x.song === 'street' ? 3 : 0], 'a' + x.song)}<span>${x.name.replace(/[<&]/g, '')}</span>${x.star ? '<em>&#9733;</em>' : ''}</button>`).join('')}</div>
<div class="one"><h3>${s.name.replace(/[<&]/g, '')}</h3><button class="btn" data-a="play">&#9654; Hear it together</button><p>Its 8 beats. Click one to hear it.</p><div class="tiles">${s.L.map(tile).join('')}</div><button class="btn alt" data-a="use">Start a new song with this beat</button><div class="small"><button data-a="star">${s.star ? '&#9733; Favourite' : '&#9734; Make it a favourite'}</button><button data-a="del">${this.sure ? 'Really delete?' : 'Delete'}</button></div></div></div><button class="btn alt" data-a="x">Close</button></div>`; this.el.querySelector('.list').scrollTop = top; }
}
