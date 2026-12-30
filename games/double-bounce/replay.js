// The slow-motion replay. It keeps the last 6 seconds of both gymnasts and the beds (about 1.2 MB) and shows a part of them again,
// with its own camera, light blur around the picture and a strip of film. It only reads; the running game never notices.
//
// What main.js needs:
//   import { Replay } from './replay.js';
//   const rep = new Replay(st);                                                       // once
//   in st.run, right after blend(...):      rep.record(rd, segs, F.gyms, vb);          // every picture, also while a replay runs
//   then, around the lines from views[i].update(...) to cam.update(...):
//       if (!rep.update(rd, views, tramps, arena)) { ...the usual lines...; cam.update(rd, views); rep.settle(rd, cam); }
//   when something was worth it (best about .5 s after he landed):   rep.play({ who: 1, title: 'Double back', sub: 'Leo' })
//   in blend, where F.fresh is handled:     rep.clear();                               // nobody wants to see a teleport
// rep.play({ who: 0 | 1 | 'both',            the camera stays with him; default: his last whole flight, or give from / to in seconds ago
//            from, to, best,                 best = seconds ago of the slowest moment (default: the top of the flight)
//            title, sub, on(k, who, v), done(skipped) })   on: 'land' / 'leave' in the replay, for quiet low sounds
//     -> true if it plays; false if there is nothing to show. Never longer than 5 s. Enter, Escape or a click ends it at once (for this
//     player only; Space, arrows and letters stay his playing keys). rep.stop() does the same.   rep.on = it is on screen.
// While rep.on is true, leave out: watch(), landed(), left(), rings, bursts and shouts (they belong to the live picture). body.replaying hides #hud and #screen.
import * as THREE from 'three'; import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const HZ = 60, SEC = 6.1, N = Math.ceil(HZ * SEC), PH = ['bed', 'air', 'down'], WIPE = .17, MAX = 4.5, COL = ['#ff7a1f', '#2590ff'];
const CSS = `body.replaying #hud,body.replaying #screen{visibility:hidden!important}
#rep{position:fixed;inset:0;z-index:25;pointer-events:none;overflow:hidden;color:#fff6df;font:400 26px Bungee,Arial Black}#rep[hidden]{display:none}
#rep .f{position:absolute;left:0;right:0;height:9.2vh;background:#0c0a0f;display:none}#rep.in .f{display:block}#rep .f.a{top:0}#rep .f.b{bottom:0}
#rep .f i{position:absolute;left:-90px;right:-90px;top:50%;height:3.1vh;margin-top:-1.55vh;background:repeating-linear-gradient(90deg,#0000 0 24px,#efe6d02e 24px 60px,#0000 60px 84px);border-radius:4px}
#rep .f::after{content:'';position:absolute;left:0;right:0;height:2px;background:#efe6d055}#rep .a::after{bottom:-1px}#rep .b::after{top:-1px}
#rep .t{position:absolute;left:3vw;bottom:11.6vh;display:none;text-shadow:0 2px 0 #000a,0 0 14px #0009}#rep.in .t{display:block}#rep .t b{display:block;font-weight:400;font-size:clamp(28px,3.4vw,58px);line-height:1.05}#rep .t span{display:block;font:500 clamp(18px,1.5vw,28px) Outfit,sans-serif}
#rep .r{position:absolute;right:3vw;top:11.4vh;display:none;align-items:center;gap:10px;text-shadow:0 2px 0 #000a}#rep.in .r{display:flex}#rep .r u{width:14px;height:14px;border-radius:50%;background:#ff3b30;animation:repdot 1s infinite}@keyframes repdot{50%{opacity:.25}}
#rep .k{position:absolute;right:3vw;bottom:11.6vh;display:none;font:500 18px Outfit,sans-serif;text-shadow:0 1px 3px #000}#rep.in .k{display:block}
#rep .w{position:absolute;top:-5%;height:110%;left:-30vw;width:160vw;transform:translateX(-175vw) skewX(-14deg);background:linear-gradient(90deg,#fff6df 0 5vw,var(--c) 5vw 9vw,#1c1330 9vw 151vw,var(--c) 151vw 155vw,#fff6df 155vw);display:grid;place-items:center;font-size:clamp(40px,7vw,120px)}#rep .w em{font-style:normal;transform:skewX(14deg)}`;
const LENS = { uniforms: { tDiffuse: { value: null }, c: { value: new THREE.Vector2(.5, .5) }, r: { value: .3 }, k: { value: 1 }, t: { value: 0 }, asp: { value: 1.78 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D tDiffuse;uniform vec2 c;uniform float r,k,t,asp;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 d=(u-c)*vec2(asp,1.);float e=smoothstep(r,r*2.7,length(d))*k;vec3 s=texture2D(tDiffuse,u).rgb;float w=1.;if(e>.02){float a0=h(u*917.)*1.4;for(int i=1;i<17;i++){float f=float(i),a=f*2.39996+a0,q=sqrt(f/16.)*.0105*e;vec3 x=texture2D(tDiffuse,u+vec2(cos(a)/asp,sin(a))*q).rgb;float l=1.+2.*dot(x,vec3(.33));s+=x*l;w+=l;}}s/=w;
  float g=dot(s,vec3(.3,.59,.11));s=mix(vec3(g),s,1.06)*vec3(1.035,1.,.95);s+=(h(u*vec2(811.,467.)+t)-.5)*.045;vec2 v=u-.5;s*=1.-dot(v,v)*.62;gl_FragColor=vec4(s,1.);}` };

export class Replay {
  constructor(st) {
    this.st = st; this.on = false; this.n = 0; this.i = 0; this.t = 0; this.acc = 1; this.glide = 0; this.ph = 'off';
    this.pass = new ShaderPass(LENS); this.pass.enabled = false; st.composer.addPass(this.pass);
    const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); const e = this.el = document.createElement('div'); e.id = 'rep'; e.hidden = true; e.innerHTML = '<div class="f a"><i></i></div><div class="f b"><i></i></div><div class="r"><u></u><span></span></div><div class="t"><b></b><span></span></div><div class="k">Enter: skip</div><div class="w"><em>REPLAY</em></div>'; document.body.append(e);
    this.q = Object.fromEntries(['.a i', '.b i', '.t b', '.t span', '.r span', '.w'].map((k) => [k, e.querySelector(k)]));
    addEventListener('keydown', (x) => { if (this.on && !x.repeat && (x.code === 'Enter' || x.code === 'NumpadEnter' || x.code === 'Escape')) this.stop(); }); addEventListener('pointerdown', () => { if (this.on) this.stop(); });
  }
  clear() { this.n = 0; this.acc = 1; }
  // ---- keep
  record(dt, segs, gyms, beds) {
    this.t += dt; this.acc += dt; if (this.acc < 1 / HZ - .0015) return; this.acc = Math.min(this.acc - 1 / HZ, 1 / HZ); const G = segs.length, S = segs[0].length, H = beds.reduce((a, b) => a + b.h.length, 0);
    if (!this.R || this.R.G !== G || this.R.S !== S || this.R.H !== H) { this.R = { G, S, H, names: segs[0].map((s) => s.name), T: new Float64Array(N), X: new Float32Array(N * G * S * 7), P: new Uint8Array(N * G), h: new Int16Array(N * H) }; this.clear(); }
    const R = this.R, i = this.i, W = G * S * 7; let o = i * W; if (this.n) { const p = ((i + N - 1) % N) * W; for (let g = 0; g < G; g++) { const a = p + g * S * 7, b = segs[g][0].p; if (Math.abs(R.X[a] - b[0]) + Math.abs(R.X[a + 1] - b[1]) > 1.6) { this.n = 0; break; } } }
    for (let g = 0; g < G; g++) { for (const s of segs[g]) { const p = s.p, q = s.q; R.X[o] = p[0]; R.X[o + 1] = p[1]; R.X[o + 2] = p[2]; R.X[o + 3] = q[0]; R.X[o + 4] = q[1]; R.X[o + 5] = q[2]; R.X[o + 6] = q[3]; o += 7; } R.P[i * G + g] = Math.max(0, PH.indexOf(gyms[g].info.phase)); }
    let k = i * H; for (const b of beds) for (let j = 0; j < b.h.length; j++) R.h[k++] = b.h[j] * 8000; R.T[i] = this.t; this.i = (i + 1) % N; this.n = Math.min(N, this.n + 1);
  }
  at(k) { return (this.i - this.n + k + N * 2) % N; } // k-th oldest
  // his last whole flight: [take-off, landing] as places in the memory
  flight(who, least = .45) { const R = this.R; if (!R) return null; let end = -1; for (let k = this.n - 1; k > 0; k--) { const a = R.P[this.at(k - 1) * R.G + who] === 1, b = R.P[this.at(k) * R.G + who] === 1; if (a && !b) end = k; else if (!a && b && end > 0) { if (R.T[this.at(end)] - R.T[this.at(k)] >= least) return [k, end]; end = -1; } } return null; }
  // ---- show
  play({ who = 0, from, to, best, title = '', sub = '', on = null, done = null } = {}) {
    if (this.ph !== 'off' || this.n < 20) return false; const R = this.R, A = who === 'both' ? 0 : who, last = R.T[this.at(this.n - 1)], first = R.T[this.at(0)]; let a, b;
    if (from !== undefined) { a = last - from; b = last - (to || 0); } else { const f = this.flight(A) || (who === 'both' ? this.flight(1) : null); if (!f) return false; a = R.T[this.at(f[0])] - .4; b = R.T[this.at(f[1])] + .5; } a = Math.max(a, first); b = Math.min(b, last); if (b - a < .5) return false;
    // own copy, because recording goes on
    const id = []; for (let k = 0; k < this.n; k++) { const t = R.T[this.at(k)]; if (t >= a - .03 && t <= b + .03) id.push(this.at(k)); } if (id.length < 12) return false; const W = R.G * R.S * 7, C = this.C = { n: id.length, T: new Float64Array(id.length), X: new Float32Array(id.length * W), P: new Uint8Array(id.length * R.G), h: new Int16Array(id.length * R.H), W, G: R.G, S: R.S, H: R.H }; id.forEach((j, k) => { C.T[k] = R.T[j]; C.X.set(R.X.subarray(j * W, j * W + W), k * W); C.P.set(R.P.subarray(j * R.G, j * R.G + R.G), k * R.G); C.h.set(R.h.subarray(j * R.H, j * R.H + R.H), k * R.H); });
    // where the camera looks: middle of the body, smoothed forwards and backwards
    const nm = R.names, part = (g, k, n, o) => C.X[k * W + (g * R.S + nm.indexOf(n)) * 7 + o], mid = (g, k, o) => part(g, k, 'pelvis', o) * .5 + part(g, k, 'chest', o) * .35 + part(g, k, 'head', o) * .15, both = who === 'both' && R.G > 1, raw = []; for (let k = 0; k < C.n; k++) raw.push([0, 1, 2].map((o) => (both ? (mid(0, k, o) + mid(1, k, o)) / 2 : mid(A, k, o)))); C.F = raw.map((_, k) => { const s = [0, 0, 0]; let w = 0; for (let j = -7; j <= 7; j++) { const e = Math.exp(-j * j / 18), q = raw[clamp(k + j, 0, C.n - 1)]; w += e; for (let o = 0; o < 3; o++) s[o] += q[o] * e; } return s.map((x) => x / w); });
    C.sep = both ? Math.abs(mid(0, 0, 0) - mid(1, 0, 0)) : 0; C.low = both ? raw.map((_, k) => Math.abs(mid(0, k, 1) - mid(1, k, 1)) / 2) : null; let top = 0, touch = C.T[C.n - 1] + 9; raw.forEach((q, k) => { if (q[1] > raw[top][1]) top = k; if (k > top && k && C.P[k * R.G + A] === 0 && C.P[(k - 1) * R.G + A] === 1) touch = C.T[k]; });
    const m = best !== undefined ? clamp(last - best, a, b) : C.T[top]; let base = 1, slow = .2, w = Math.min(.34, .16 + (b - a) * .08), near = .5; const f = (t) => { const g = (t - m) / w, l = (t - touch - .13) / .13; return base - (base - slow) * Math.exp(-g * g) - (base - near) * Math.exp(-l * l) * .85; }, sum = () => { let s = 0; for (let t = a; t < b; t += .01) s += .01 / f(t); return s; };
    for (let i = 0; i < 80 && sum() > MAX - .05; i++) { base = Math.min(1.45, base + .03); slow = Math.min(.42, slow + .006); w *= .985; near = Math.min(1, near + .02); } if (sum() > MAX) a = Math.max(a, b - MAX * .95); C.rate = f; C.dur = Math.min(MAX, sum()); C.a = a; C.b = b;
    { const k = clamp(top + 8, 0, C.n - 1), g = A, j = k * W + (g * R.S + nm.indexOf('chest')) * 7, y = C.X[j + 4], z = C.X[j + 5]; C.side = 1 - 2 * (y * y + z * z) < -.2 ? -1 : 1; } C.both = both; C.who = A;
    this.segs ??= Array.from({ length: R.G }, () => nm.map((name) => ({ name, p: [0, 0, 0], q: [0, 0, 0, 1] }))); this.info = Array.from({ length: R.G }, () => ({ phase: 'air' })); this.cb = on; this.done = done; this.on = true; this.ph = 'wait'; this.w = 0; this.tau = a; this.real = 0; this.k = 0; this.skipped = false;
    this.q['.t b'].textContent = title; this.q['.t span'].textContent = sub; this.el.style.setProperty('--c', COL[A]); this.el.hidden = false; this.wipe(0); return true;
  }
  stop() { if (!this.on) return; this.skipped = true; if (this.ph === 'wait') { this.on = false; this.ph = 'out'; this.end(); } else this.leave(); }
  wipe(p) { this.q['.w'].style.transform = `translateX(${mix(-175, 175, p)}vw) skewX(-14deg)`; } // .5 = everything covered
  // draws one picture of the replay. false: nothing to do, draw the live game
  update(dt, views, tramps, arena) {
    if (this.ph === 'off') return false; const C = this.C;
    if (this.ph === 'wait') { this.w += dt; this.wipe(Math.min(.5, this.w / WIPE * .5)); if (this.w < WIPE) return false; this.ph = 'run'; this.view = { views, tramps, beds: tramps.map((t) => t.bed) }; tramps.forEach((t, i) => { const b = t.bed; t.bed = { x: b.x, z: b.z, nx: b.nx, nz: b.nz, h: Float32Array.from(b.h) }; }); document.body.classList.add('replaying'); this.el.classList.add('in'); this.pass.enabled = true; views.forEach((v) => v.jump()); this.draw(1 / HZ); this.draw(1 / HZ); }
    if (this.ph !== 'run') return false; if (tramps[0] !== this.view.tramps[0]) { this.view = null; this.leave(); return false; } // a new place was built meanwhile
    this.real += dt; const rate = clamp(C.rate(this.tau), .15, 1.5), d = dt * rate; this.tau += d; this.w += dt; if (this.w < WIPE * 2) this.wipe(this.w / WIPE * .5); else if (this.real > C.dur - WIPE) this.wipe(Math.min(.5, (this.real - C.dur + WIPE) / WIPE * .5)); else this.wipe(1);
    if (this.real >= C.dur || this.tau >= C.b + .02) { this.leave(); return false; } this.draw(d); arena?.update(d, views); this.camera(dt, rate); return true;
  }
  draw(d) {
    const C = this.C, { views, tramps } = this.view; while (this.k < C.n - 2 && C.T[this.k + 1] <= this.tau) { this.k++; for (let g = 0; g < C.G; g++) { const p = C.P[this.k * C.G + g], o = C.P[(this.k - 1) * C.G + g]; if (p !== o && p < 2 && o < 2) { const t = tramps[Math.min(g, tramps.length - 1)], c = views[g].com, v = Math.abs(views[g].vel.y), q = clamp(v / 9, .1, 1); if (p) t.throw(c.x, c.z, q); else t.impact(c.x, c.z, q); this.cb?.(p ? 'leave' : 'land', g, v); } } }
    const k = this.k, f = clamp((this.tau - C.T[k]) / Math.max(1e-3, C.T[k + 1] - C.T[k]), 0, 1), X = C.X; let a = k * C.W, b = a + C.W; for (let g = 0; g < C.G; g++) { for (const s of this.segs[g]) { for (let n = 0; n < 3; n++) s.p[n] = X[a + n] + (X[b + n] - X[a + n]) * f; let e = 0; for (let n = 3; n < 7; n++) e += X[a + n] * X[b + n]; const r = e < 0 ? -f : f; for (let n = 0; n < 4; n++) s.q[n] = X[a + 3 + n] * (1 - f) + X[b + 3 + n] * r; a += 7; b += 7; } this.info[g].phase = PH[C.P[k * C.G + g]]; const bed = tramps[Math.min(g, tramps.length - 1)].bed; views[g].update(this.segs[g], this.info[g], d, { bed }); }
    let o = k * C.H; for (const t of tramps) { const h = t.bed.h; for (let j = 0; j < h.length; j++, o++) h[j] = (C.h[o] + (C.h[o + C.H] - C.h[o]) * f) / 8000; t.update(d, views); } this.f = f;
  }
  camera(dt, rate) {
    const C = this.C, st = this.st, k = this.k, A = C.F[k], B = C.F[k + 1], x = mix(A[0], B[0], this.f), y = mix(A[1], B[1], this.f), z = mix(A[2], B[2], this.f), p = clamp(this.real / C.dur, 0, 1), up = ss(2.1, 3.7, y), t = this.real, e = mix(p, ss(0, 1, p), .7);
    const yaw = C.side * (C.both ? mix(-.3, .34, e) : mix(-.62, .92, e)), D = C.both ? C.sep * .74 + 5.3 + (C.low[k] || 0) * 1.4 : mix(4.7, 3.95, up) - .25 * p, cy = C.both ? Math.max(3.1, y - .4) : mix(2.4, y - .95, up), fov = mix(35, 30, up) - 1.5 * ss(.6, .2, rate);
    st.camPos.set(x + Math.sin(yaw) * D + Math.sin(t * 1.3) * .02, cy + Math.sin(t * 1.7 + 1) * .015, z + Math.cos(yaw) * D); st.camLook.set(x, y + .06 - .05 * up, z); st.trauma = 0; st.kick.set(0, 0, 0); const c = st.camera; if (Math.abs(c.fov - fov) > .01) { c.fov = fov; c.updateProjectionMatrix(); }
    const U = this.pass.uniforms; U.asp.value = innerWidth / innerHeight; U.r.value = C.both ? .42 : .74 / (D * 2 * Math.tan(fov * Math.PI / 360)) + .05; U.k.value = ss(0, .3, t); U.t.value = (Math.floor(t * 24) * .137) % 1; U.c.value.set(.5, .5);
    const s = (this.tau * 260) % 84; this.q['.a i'].style.transform = this.q['.b i'].style.transform = `translateX(${-s}px)`; this.q['.r span'].textContent = rate > .75 ? 'REPLAY' : 'SLOW x' + rate.toFixed(1);
  }
  leave() { // the cut back to the live picture happens behind the wipe
    if (this.view) { this.view.tramps.forEach((t, i) => { t.bed = this.view.beds[i]; }); this.view.views.forEach((v) => v.jump()); } this.view = null; this.on = false; this.ph = 'out'; this.w = WIPE; this.wipe(.5); this.pass.enabled = false; document.body.classList.remove('replaying'); this.el.classList.remove('in'); this.glide = 1; this.cut = true;
  }
  end() { this.ph = 'off'; this.el.hidden = true; this.C = null; const d = this.done; this.done = null; d?.(this.skipped); }
  // after cam.update: the live camera starts a little nearer and glides back to its place
  settle(dt, cam = null) {
    if (this.ph === 'out') { this.w += dt; this.wipe(Math.min(1, this.w / WIPE * .5)); if (this.w >= WIPE * 2) this.end(); }
    if (this.glide > 0) { if (this.cut) { this.cut = false; cam?.cut(); } this.glide = Math.max(0, this.glide - dt / .8); const g = this.glide; this.st.camPos.lerp(this.st.camLook, .3 * g * g * (3 - 2 * g)); }
  }
}
