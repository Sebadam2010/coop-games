// The places of the jobs in rules2.js, built on the ones of world.js.
import * as THREE from 'three'; import { World } from './world.js'; import { box, cyl, ball, plain } from './items.js'; import { CHIM } from './rules.js'; import { CART, LINE, JOBS } from './rules2.js';
const IDX = { yard: 0 };
export class World2 extends World {
  async open(id) { this.id = id; await this.build(IDX[id]); }
  async street(g) {
    await super.street(g); const x = CHIM.x + CHIM.w / 2; for (const c of [...g.children]) if (Math.abs(c.position.x - x) < .01 && Math.abs(c.position.z) < .5) g.remove(c); this.anim = this.anim.filter((f) => !/CHIM/.test(f.toString())); if (this.id !== 'yard') return;
    // the cart: its walls are where the physics has them
    const c = (CART.x0 + CART.x1) / 2, w = CART.x1 - CART.x0, wood = '#b9793f', dark = '#8a5428', k = new THREE.Group(); k.add(box(w, .3, 4, dark, 0, .65, 0, .06)); for (let i = 0; i < 3; i++) k.add(box(w, .5, .16, i % 2 ? wood : '#c98a4c', 0, 1 + i * .53, -1.95, .05)); for (let i = 0; i < 2; i++) k.add(box(w, .3, .12, i % 2 ? wood : '#c98a4c', 0, .92 + i * .34, 1.95, .05));
    for (let i = 0; i < 3; i++) k.add(box(.35, .5, 4, i % 2 ? wood : '#c98a4c', -w / 2 + .175, 1.03 + i * .5, 0, .06)); const H = CART.back - .5, m = Math.round(H / .55); for (let i = 0; i < m; i++) k.add(box(.35, H / m - .03, 4, i % 2 ? '#e0503a' : '#fff4e0', w / 2 - .175, .5 + (i + .5) * H / m, 0, .05)); for (const q of [-1, 1]) for (const z of [-2.2, 2.2]) { const r = cyl(.72, .72, .24, '#4a3a34', q * w * .3, .72, z, 26); r.rotation.x = Math.PI / 2; const h = cyl(.24, .24, .3, '#ffc93c', q * w * .3, .72, z, 18); h.rotation.x = Math.PI / 2; k.add(r, h); } const s = this.sign('CART', 2.6, .8, { bg: '#7a2230', px: 240 }); s.position.set(-.2, 1.12, 2.1); k.add(s); k.position.x = c; g.add(k);
    // men stop here
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(.3, 7), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75 })); ln.rotation.x = -Math.PI / 2; ln.position.set(JOBS.yard.x1 + 1.2, .05, 0); g.add(ln);
    // the height line: a washing line between two poles, with flags
    const f = new THREE.Group(); f.add(cyl(.1, .14, LINE + .3, '#ece4d4', -12.4, LINE / 2, -1.6, 10), cyl(.1, .14, LINE + .3, '#ece4d4', 7.4, LINE / 2, -1.6, 10), box(19.8, .1, .1, '#fff', -2.5, LINE, -1.6, 0)); for (let i = 0; i < 22; i++) { const t = new THREE.Mesh(new THREE.CircleGeometry(.42, 3, -Math.PI / 2), plain(['#ff5a4a', '#ffc93c', '#38a8e0', '#7ad05a'][i % 4])); t.material.side = 2; t.position.set(-12 + i * .9, LINE - .26, -1.55); f.add(t); } g.add(f); this.x.line = f;
  }
  // wind and time of day do not matter yet: the older world reads them from its own state
  tick(dt, s, cx, cy) { this.update(dt, { job: -1, t: s.t, j: { wind: 0, fish: [], ...s.j } }, cx, cy, Math.min(.4, s.t / 900)); if (this.x.van && !this.vx) this.vx = this.x.van.position.x; }
}
