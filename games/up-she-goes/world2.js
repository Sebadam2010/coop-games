// The places of the jobs in rules2.js, built on the ones of world.js. Everything solid is drawn exactly where the physics has it.
import * as THREE from 'three'; import { World } from './world.js'; import { box, cyl, ball, plain } from './items.js'; import { CHIM } from './rules.js'; import { CART, LINE, JOBS, lay } from './rules2.js';
const IDX = { yard: 0, house: 4, wall: 1, china: 3 };
export class World2 extends World {
  async open(id, lv = 0) { this.id = id; this.lv = lv; this.Lv = lay({ job: id, lv }); await this.build(IDX[id]); }
  async town(g) { await super.street(g); const x = CHIM.x + CHIM.w / 2; for (const c of [...g.children]) if (Math.abs(c.position.x - x) < .01 && Math.abs(c.position.z) < .5) g.remove(c); this.anim = this.anim.filter((f) => !/CHIM/.test(f.toString())); }
  // men stop here; no hand goes above the rope
  limits(g, L) {
    for (const x of [L.x1 + 1.2]) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(.3, 7), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75 })); ln.rotation.x = -Math.PI / 2; ln.position.set(x, .05, 0); g.add(ln); }
    if (!L.levels) return; const y = L.y1 + 1.1, a = L.x0 - 1.5, b = L.x1 + 1.5, n = Math.round((b - a) / 1.2); g.add(cyl(.09, .12, y, '#ece4d4', a, y / 2, -1.3, 10), cyl(.09, .12, y, '#ece4d4', b, y / 2, -1.3, 10)); for (let i = 0; i < n; i++) g.add(box((b - a) / n, .13, .13, i % 2 ? '#e0402e' : '#fff', a + (i + .5) * (b - a) / n, y, -1.3, 0));
  }
  cart(g, C, back = 7) {
    const c = (C.x0 + C.x1) / 2, w = C.x1 - C.x0, wood = '#b9793f', dark = '#8a5428', k = new THREE.Group(); k.add(box(w, .3, 4, dark, 0, .65, 0, .06)); for (let i = 0; i < 3; i++) k.add(box(w, .5, .16, i % 2 ? wood : '#c98a4c', 0, 1 + i * .53, -1.95, .05)); for (let i = 0; i < 2; i++) k.add(box(w, .3, .12, i % 2 ? wood : '#c98a4c', 0, .92 + i * .34, 1.95, .05));
    for (let i = 0; i < 3; i++) k.add(box(.35, .5, 4, i % 2 ? wood : '#c98a4c', -w / 2 + .175, 1.03 + i * .5, 0, .06)); const H = back - .5, m = Math.round(H / .55); for (let i = 0; i < m; i++) k.add(box(.35, H / m - .03, 4, i % 2 ? '#e0503a' : '#fff4e0', w / 2 - .175, .5 + (i + .5) * H / m, 0, .05)); for (const q of [-1, 1]) for (const z of [-2.2, 2.2]) { const r = cyl(.72, .72, .24, '#4a3a34', q * w * .3, .72, z, 26); r.rotation.x = Math.PI / 2; const h = cyl(.24, .24, .3, '#ffc93c', q * w * .3, .72, z, 18); h.rotation.x = Math.PI / 2; k.add(r, h); } const s = this.sign('CART', 2.6, .8, { bg: '#7a2230', px: 240 }); s.position.set(-.2, 1.12, 2.1); k.add(s); k.position.x = c; g.add(k);
  }
  async street(g) {
    await this.town(g); this.cart(g, CART, CART.back); this.limits(g, JOBS.yard);
    // the height line: a washing line between two poles, with flags
    const f = new THREE.Group(); f.add(cyl(.1, .14, LINE + .3, '#ece4d4', -12.4, LINE / 2, -1.6, 10), cyl(.1, .14, LINE + .3, '#ece4d4', 7.4, LINE / 2, -1.6, 10), box(19.8, .1, .1, '#fff', -2.5, LINE, -1.6, 0)); for (let i = 0; i < 22; i++) { const t = new THREE.Mesh(new THREE.CircleGeometry(.42, 3, -Math.PI / 2), plain(['#ff5a4a', '#ffc93c', '#38a8e0', '#7ad05a'][i % 4])); t.material.side = 2; t.position.set(-12 + i * .9, LINE - .26, -1.55); f.add(t); } g.add(f); this.x.line = f;
  }
  // Moving In: a house like stairs, in the evening
  async hotel(g) {
    const L = this.Lv; await this.town(g); for (const c of [...g.children]) if (c.isGroup && c.position.z < -12 && c.position.x > 5) g.remove(c); /* the house stands free */ this.limits(g, L); const F = L.f, wall = ['#e6b98a', '#d99a78', '#c97f6c'], end = F.at(-1);
    F.forEach((f, i) => { const a = f.over || f.x0, w = f.x1 - a, D = 5, z = -.6; g.add(box(w, f.y - .3, D, wall[i], (a + f.x1) / 2, (f.y - .3) / 2, z, .04), box(f.x1 - f.x0 + .1, .5, D + .7, '#fff4e2', (f.x0 + f.x1) / 2, f.y - .25, z, .05), box(.3, .7, D + .5, '#7a4a34', f.x0 + .15, f.y + .35, z, .05));
      if (f.y > 3) for (let x = a + 1.5; x < f.x1 - .8; x += 2.3) for (let y = f.y - 2; y > (F[i - 1] && f.over ? 1.4 : 1.2); y -= 3) g.add(this.win(1.1, 1.3, x, y, z + D / 2, (x + y) % 2 < 1.2 ? 1 : 0));
      for (let x = f.x0 + 1.1; x < f.x1 - .3; x += 1.1) g.add(cyl(.05, .05, .8, '#fff4e2', x, f.y + .4, -2.9, 8)); g.add(box(f.x1 - f.x0, .1, .12, '#fff4e2', (f.x0 + f.x1) / 2, f.y + .8, -2.9, .03)); // a rail at the back
      const nx = F[i + 1]; if (nx && !nx.over) g.add(box(.12, 2.2, 1.5, '#3f7a86', f.x1 - .02, f.y + 1.1, .2, .04)); });
    g.add(box(.6, end.y + 6, 5.4, '#b86a5c', end.x1 + .3, (end.y + 6) / 2, -.6, .05), box(1.4, .5, 6, '#7d4a40', end.x1 + .3, end.y + 6.1, -.6, .08)); g.add(box(.1, 2.2, 1.5, '#3f7a86', end.x1 - .02, end.y + 1.1, .2, .04), ball(.24, new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb84a', emissiveIntensity: 1.6 }), end.x1 - .2, end.y + 3, 1.2)); const l = new THREE.PointLight('#ffc27a', 60, 26, 1.4); l.position.set((F[0].x0 + end.x1) / 2 - 2, end.y + 3, 7); g.add(l);
  }
  // Over the Wall: tall gates of bars
  async farm(g) {
    const L = this.Lv; this.limits(g, L); for (const [a, z, q] of [[-24, -9, 1.6], [-13, -15, 1.5], [-3, -17, 1.4], [10, -13, 1.6], [21, -9, 1.7], [31, -8, 1.8], [-32, -6, 1.8]]) this.tree(a, z, q, '#5aa044'); const hay = plain('#e8c04e'); for (const [a, b] of [[-19.5, 0], [-16.4, 0], [-18, 2.4]]) { const c = cyl(1.4, 1.4, 2.4, hay, a, b + 1.3, -7); c.rotation.x = Math.PI / 2; g.add(c); }
    g.add(box(9, 5.2, 6, '#b8443a', 3, 2.6, -14, .05)); const s = new THREE.Shape(); s.moveTo(-5, 0); s.lineTo(-3.4, 2.2); s.lineTo(0, 3.6); s.lineTo(3.4, 2.2); s.lineTo(5, 0); const r = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 6.6, bevelEnabled: false }), plain('#e9e2d2')); r.position.set(3, 5.1, -17.3); g.add(r, box(3, 3.4, .2, '#fff6e4', 3, 1.7, -10.95, .04), box(2.6, 3, .22, '#a13a32', 3, 1.6, -10.92, .04)); for (let a = -34; a < 36; a += 2) g.add(box(.2, 1.3, .2, '#a5835c', a, .65, -5, .04)); g.add(box(70, .14, .1, '#b8966c', 1, 1, -5, .02), box(70, .14, .1, '#b8966c', 1, .55, -5, .02));
    L.w.forEach((w, i) => { const c = ['#e0503a', '#2f86c8', '#8a4ac0'][i]; for (const z of [-2.6, 0, 2.6]) g.add(box(.5, w.h, .26, z ? c : '#fff4e4', w.x, w.h / 2, z, .05)); for (let y = .8; y < w.h - .4; y += 1.05) { const b = cyl(.09, .09, 5.2, '#fff4e4', w.x, y, 0, 8); b.rotation.x = Math.PI / 2; g.add(b); } g.add(box(.62, .45, 5.7, '#ffc93c', w.x, w.h - .22, 0, .08)); }); this.cart(g, L.c);
  }
  // Handle With Care: a big house, vases hang from its windows on ropes, straw on the right
  async wedding(g) {
    const L = this.Lv, B = L.bed; this.limits(g, L); const cream = '#f3e3cf', W = 27, H = 23; g.add(box(W, H, 5, cream, -4, H / 2, -8, .06), box(W + 1, .7, 6, '#b9a58f', -4, H, -8, .08)); for (const x of [-17.6, 9.6]) g.add(box(1, H, 5.4, '#e2cdb4', x, H / 2, -7.9, .05)); for (const y of [7.6, 12]) g.add(box(W + .3, .3, 5.4, '#e2cdb4', -4, y, -8, .04)); g.add(box(3.4, 5, .5, '#7a4a5a', -4, 2.5, -5.4, .1), box(5, .5, 2.2, '#b9a58f', -4, 5.3, -5, .08));
    for (const x of [-14, -10.5, 2.5, 6]) for (const y of [3, 9.8]) g.add(this.win(1.7, 2.3, x, y, -5.4)); for (const x of [-7.3, -.7]) g.add(this.win(1.7, 2.3, x, 9.8, -5.4)); for (const [x, z, q] of [[14, -10, 1.5], [22, -8, 1.7], [-22, -8, 1.7], [29, -12, 1.6]]) this.tree(x, z, q, '#6cb35a');
    this.x.hang = L.win.map(([x, y]) => { g.add(box(2.6, 3.2, .3, '#fffaf0', x, y + 1.5, -5.4, .06), box(2.1, 2.7, .3, '#4a5a78', x, y + 1.5, -5.3, .02), box(.22, .22, 5.8, '#8a5428', x, y + 3, -2.6, .04)); const p = new THREE.Group(); p.userData.dyn = 1; const c = cyl(.05, .05, 1, '#e8d8a8', 0, 0, 0, 6); c.userData.dyn = 1; p.add(c); p.position.set(x, y + 1.95, 0); p.scale.y = 2; p.visible = false; g.add(p); return p; });
    const w = B.x1 - B.x0, m = (B.x0 + B.x1) / 2, str = plain('#f0c850'), s2 = plain('#dcae3a'); g.add(box(w, B.y - .1, 4, str, m, (B.y - .1) / 2, 0, .3), box(.4, B.y + 2.4, 4.2, '#b9793f', B.x1 + .2, (B.y + 2.4) / 2, 0, .06)); let q = 7; const R = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 150; i++) { const t = box(.07, .8, .07, i % 2 ? str : s2, B.x0 + .1 + R() * (w - .2), B.y - .2 - R() * .5, -1.9 + R() * 4, 0); t.rotation.set(R() * 2 - 1, 0, R() * 2.6 - 1.3); g.add(t); } const sg = this.sign('SOFT', 2.6, .8, { bg: '#7a2230', px: 240 }); sg.position.set(m, .55, 2.12); g.add(sg);
  }
  tick(dt, s, cx, cy) { this.update(dt, { job: -1, t: s.t, men: [{ x: 0 }, { x: 0 }], o: [], j: { wind: 0, fish: [], h: 0 } }, cx, cy, Math.min(.4, s.st.time / 2400)); if (this.x.hang) { const l = s.ph === 'play' && s.job === 'china' ? s.j.sill : null; this.x.hang.forEach((h) => { h.visible = !!l && Math.abs(h.position.x - l[1]) < .1 && Math.abs(h.position.y - 1.95 - l[2]) < .2; }); } }
}
