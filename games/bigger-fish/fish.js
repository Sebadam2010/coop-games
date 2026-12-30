// The fish, made in code. A fish is a tube that can open its mouth and has a bulge that travels through its belly when it has something to burp.
//   const f = new Fish('shark');  f.g (group, mouth towards +x);  f.open 0..1, f.bulge 0..1 (place) f.fat 0..1 (size), f.aim(angle), f.look(x, y), f.update(dt)
import * as THREE from 'three'; import { FISH } from './flight.js';
const SEG = 22, RAD = 20, lerp = (a, b, k) => a + (b - a) * k, sm = (k) => (k = Math.max(0, Math.min(1, k)), k * k * (3 - 2 * k)), C = (c) => new THREE.Color(c);
// len and hi are in units of the fish's hit radius; top, side, belly: colours; mark: extra paint (u 0 tail..1 mouth, n up -1..1)
const LOOK = {
  worm: { len: 3.4, hi: .72, top: '#ff7f9a', side: '#ff9fb2', belly: '#ffc4cc', eye: .34, worm: 1, mark: (u) => (Math.sin(u * 44) > .55 ? '#e8607f' : null) },
  sardine: { len: 3.5, hi: .82, top: '#2f7fc4', side: '#cfe6f2', belly: '#ffffff', eye: .3, fin: '#8cc4e6', mark: (u, n) => (n > .1 && n < .3 ? '#1d5c9c' : null) },
  flyer: { len: 3.6, hi: .76, top: '#13b3a6', side: '#7fe9d6', belly: '#f4fff0', eye: .32, fin: '#ffd24a', wings: 1 },
  bass: { len: 3.2, hi: .98, top: '#4f9a3a', side: '#b6d95a', belly: '#fbf6c4', eye: .27, fin: '#e8843a', mark: (u, n) => (n > -.2 && Math.sin(u * 30) > .72 ? '#3c7a2c' : null) },
  puffer: { len: 2.3, hi: 1.12, top: '#ffb627', side: '#ffd964', belly: '#fffbe6', eye: .3, fin: '#ff8a3a', spikes: 1, mark: (u, n) => (n > .3 && Math.sin(u * 23) * Math.cos(n * 17) > .45 ? '#b5661c' : null) },
  tuna: { len: 3.3, hi: 1, top: '#23367e', side: '#7d9be0', belly: '#eef3ff', eye: .23, fin: '#ffd83a' },
  sword: { len: 3.3, hi: .92, top: '#6a3fb0', side: '#a98be6', belly: '#f3ecff', eye: .25, fin: '#5a2f9c', nose: 1 },
  shark: { len: 3.7, hi: 1, top: '#5b6f86', side: '#8fa6bb', belly: '#ffffff', eye: .19, fin: '#50637a', teeth: 1, dorsal: 1 },
  whale: { len: 3.5, hi: 1.12, top: '#1f4fb0', side: '#3f7fe0', belly: '#e6f2ff', eye: .13, fin: '#1b469c', whale: 1, mark: (u, n) => (n < -.25 && Math.sin(n * 46) > .4 ? '#a9c8ea' : null) },
};
const finGeo = (pts, d = .06) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 2 ? s.lineTo(...p) : s.quadraticCurveTo(...p); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -d / 2); return g; };
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .42, metalness: 0, ...o });
export class Fish {
  constructor(kind) {
    const L = this.L = LOOK[kind], r = FISH[kind].r; this.kind = kind; this.r = r; this.open = .12; this.bulge = .4; this.fat = 0; this.wag = 1; this.t = Math.random() * 9; this.sq = 0; this.blink = 2 + Math.random() * 3; this.puff = 0;
    this.g = new THREE.Group(); this.turn = new THREE.Group(); this.body = new THREE.Group(); this.g.add(this.turn); this.turn.add(this.body); this.body.scale.setScalar(r); this.left = false;
    const n = (SEG + 1) * (RAD + 1), geo = this.geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = [];
    for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) { const a = i * (RAD + 1) + j, b = a + RAD + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const top = C(L.top), side = C(L.side), bel = C(L.belly), c = C(0); for (let i = 0; i <= SEG; i++) for (let j = 0; j <= RAD; j++) { const u = i / SEG, th = j / RAD * Math.PI * 2, ny = Math.sin(th), k = (i * (RAD + 1) + j) * 3; ny > .25 ? c.lerpColors(side, top, sm((ny - .25) / .3)) : c.lerpColors(bel, side, sm((ny + .45) / .35)); const m = L.mark?.(u, ny); if (m) c.set(m); col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b; }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx); this.skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .02, side: THREE.DoubleSide }); this.mesh = new THREE.Mesh(geo, this.skin); this.body.add(this.mesh);
    const inside = this.inside = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: '#5a0f22' })); this.body.add(inside);
    this.lip = new THREE.Mesh(new THREE.TorusGeometry(1, .13, 10, 28), mat(L.worm ? '#e8607f' : L.whale ? '#9fc4f0' : L.teeth ? '#dfe8f0' : C(L.belly).lerp(C('#ff8a7a'), .55), { roughness: .5 })); this.lip.rotation.y = Math.PI / 2; this.body.add(this.lip);
    this.eyes = []; const ex = L.whale ? L.len * .2 : L.len * .22, ey = L.hi * (L.whale ? .05 : .42), eR = L.eye * 1.25; for (const z of [1, -1]) { const e = new THREE.Group(), w = new THREE.Mesh(new THREE.SphereGeometry(eR, 20, 16), mat('#ffffff', { roughness: .15 })), p = new THREE.Mesh(new THREE.SphereGeometry(eR * .56, 16, 12), mat('#14101c', { roughness: .1 })), s = new THREE.Mesh(new THREE.SphereGeometry(eR * .16, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); s.position.set(.12 * eR, eR * .2, eR * .5); p.add(s); p.position.z = eR * .6; const lid = new THREE.Mesh(new THREE.SphereGeometry(eR * 1.07, 18, 12, 0, 6.2832, 0, 1.35), mat(L.top)); e.add(w, p, lid); e.position.set(ex, ey, z * L.hi * .74); if (z < 0) e.rotation.y = Math.PI; e.userData = { p, lid, z, R: eR }; this.body.add(e); this.eyes.push(e); }
    if (!L.worm) {
      const f = mat(L.fin || L.top, { side: THREE.DoubleSide, roughness: .5 }), tl = this.tail = new THREE.Group(), h = L.hi * (L.whale ? .95 : 1); const tg = new THREE.Mesh(finGeo([[.1, 0], [-.35 * h, .25 * h, -.95 * h, .95 * h], [-.62 * h, .1 * h, -.95 * h, -.95 * h], [-.35 * h, -.25 * h, .1, 0]]), f); if (L.whale) tg.rotation.x = 1.15; tl.add(tg); tl.position.x = -L.len / 2 + .12; this.body.add(tl);
      const tf = new THREE.Mesh(finGeo(L.dorsal ? [[.45, 0], [.05, .5, -.35, 1.05], [-.4, .4, -.42, 0]] : [[.55, 0], [.2, .55, -.55, .42], [-.5, .2, -.62, 0]]), f); if (!L.whale && !L.spikes) { tf.position.set(-.1, L.hi * .86, 0); this.body.add(tf); }
      this.fins = []; for (const z of [1, -1]) { const q = new THREE.Group(), m = new THREE.Mesh(L.wings ? finGeo([[.2, 0], [.1, 1, -1.1, 1.9], [-1, .6, -.5, 0]]) : finGeo([[.25, 0], [.1, .45, -.5, .85], [-.45, .3, -.2, 0]]), f); if (L.whale) m.scale.set(1.2, 1.3, 1); m.rotation.x = z * (L.wings ? 1.15 : 2.2); m.rotation.z = L.wings ? .1 : -.4; q.add(m); q.position.set(L.wings ? .25 : .1, L.wings ? .2 : -.25 * L.hi, z * L.hi * .82); q.userData.z = z; this.body.add(q); this.fins.push(q); }
    }
    if (L.nose) { const n = new THREE.Mesh(new THREE.ConeGeometry(.13, 1.9, 12), mat('#d9d2ee', { roughness: .25, metalness: .3 })); n.rotation.z = -Math.PI / 2; n.position.set(L.len / 2 + .75, .42, 0); this.body.add(n); }
    if (L.spikes) { const sg = new THREE.ConeGeometry(.07, .3, 6), sm2 = mat('#fff3c4'); this.sp = []; for (let i = 0; i < 44; i++) { const y = 1 - (i + .5) / 22, a = i * 2.4, q = Math.sqrt(Math.max(0, 1 - y * y)), v = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q); if (v.x > .62 || v.y > .2 && v.y < .7 && v.x > .1) continue; const m = new THREE.Mesh(sg, sm2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); m.userData.v = v; this.sp.push(m); this.body.add(m); } }
    if (L.teeth) { this.teeth = []; const tg = new THREE.ConeGeometry(.1, .24, 5), tm = mat('#ffffff', { roughness: .2 }); for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(tg, tm); m.userData.a = i / 14 * 6.283; this.teeth.push(m); this.body.add(m); } }
    if (L.worm) { const smile = new THREE.Mesh(new THREE.TorusGeometry(.001, .001), mat('#000')); void smile; this.lip.visible = true; }
    this.body.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); inside.castShadow = false; this.shape(true);
  }
  // half height of the body at place u (0 tail .. 1 mouth)
  prof(u) { const L = this.L; let r; const m = lerp(L.worm ? .2 : .16, L.worm ? .62 : .86, this.open) * L.hi; if (L.worm) r = L.hi * (u < .1 ? Math.sqrt(u / .1) : 1) * (1 + .05 * Math.sin(u * 44)); else r = L.hi * (L.spikes ? Math.sqrt(Math.max(0, 1 - (u * 2 - .96) ** 2)) : Math.pow(Math.sin(Math.min(1, u * 1.02 + .02) * Math.PI * .5 + (u > .5 ? (u - .5) * .9 : 0)), L.whale ? .75 : .95)) + (L.spikes ? 0 : .1 * (1 - u)); const k = sm((u - .74) / .26); r = lerp(r, m, k); const d = (u - this.bulge) / .15; return r + this.fat * .62 * Math.exp(-d * d); }
  shape(force) {
    const key = this.open * 50 + this.bulge * 977 + this.fat * 7717 + (this.L.worm ? this.t * 60 : 0); if (!force && Math.abs(key - this.key) < .5) return; this.key = key; const p = this.geo.attributes.position.array, L = this.L; let k = 0;
    for (let i = 0; i <= SEG; i++) { const u = i / SEG, x = (u - .5) * L.len, r = this.prof(u), oy = L.worm ? Math.sin(u * 5 + this.t * 5) * .3 * (1 - u) : 0; for (let j = 0; j <= RAD; j++) { const th = j / RAD * Math.PI * 2; p[k++] = x; p[k++] = oy + Math.sin(th) * r; p[k++] = Math.cos(th) * r * .86; } }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals(); this.geo.computeBoundingSphere(); const m = this.prof(1), x = L.len / 2; this.lip.position.x = x; this.lip.scale.set(m * .86, m, 1.1); this.inside.position.x = x - .16; this.inside.scale.set(.1, m * .97, m * .84); if (this.teeth) for (const t of this.teeth) { const a = t.userData.a; t.position.set(x + .02, Math.sin(a) * m * .86, Math.cos(a) * m * .74); t.rotation.set(0, 0, 0); t.rotation.x = -a - Math.PI / 2 + Math.PI; t.visible = this.open > .2; }
    if (this.sp) for (const s of this.sp) { const v = s.userData.v, q = 1.06 * L.hi; s.position.set(v.x * L.len / 2 * .96, v.y * q, v.z * q * .86); }
  }
  // point the mouth along an angle in the picture plane; the eyes stay on top
  aim(a) { const c = Math.cos(a); if (c < -.08) this.left = true; else if (c > .08) this.left = false; this.g.rotation.z = this.left ? a - Math.PI : a; this.yaw = this.left ? Math.PI + .38 : -.38; if (this.L.whale) this.yaw = this.left ? Math.PI + .5 : -.5; if (this.cy === undefined) this.cy = this.yaw; }
  look(dx, dy) { const d = Math.hypot(dx, dy) || 1; this.lx = dx / d * Math.min(1, d); this.ly = dy / d * Math.min(1, d); }
  update(dt) {
    this.t += dt; const t = this.t, L = this.L; this.cy ??= -.38; this.yaw ??= -.38; this.cy += (this.yaw - this.cy) * Math.min(1, dt * 14); this.turn.rotation.y = this.cy; const w = this.wag; if (this.tail) { this.tail.rotation.y = Math.sin(t * (5 + w * 7)) * (.18 + .3 * w); for (const f of this.fins) f.rotation.x = Math.sin(t * (L.wings ? 26 : 5) + 1) * (L.wings ? .35 : .2) * f.userData.z; } this.turn.rotation.z = L.worm ? 0 : Math.sin(t * (4 + w * 3)) * .02;
    this.blink -= dt; if (this.blink < -.12) this.blink = 1.6 + Math.random() * 3.4; const shut = this.blink < 0; for (const e of this.eyes) { const { p, lid, z, R } = e.userData, fl = this.left ? -1 : 1; const X = (this.lx || 0) * z * fl * R * .34, Y = (this.ly || 0) * R * .34; p.position.x += (X - p.position.x) * Math.min(1, dt * 10); p.position.y += (Y - p.position.y) * Math.min(1, dt * 10); lid.rotation.x = z === 1 || true ? (shut ? 1.35 : this.scared ? -.9 : -.35) : 0; }
    this.sq += ((this.sqTo || 0) - this.sq) * Math.min(1, dt * 16); const s = this.sq; this.body.scale.set(this.r * (1 + s), this.r * (1 - s * .7), this.r * (1 - s * .4)).multiplyScalar(1 + this.puff); this.shape();
  }
  dispose() { this.g.removeFromParent(); this.g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
}
export const NAMES = Object.fromEntries(Object.entries(FISH).map(([k, f]) => [k, f.n]));
