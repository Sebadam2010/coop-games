// Runs the course along a line, as a person would: look ahead, hold W, press SPACE and SHIFT at marks. Pure; used by the tests in node and in the browser.
import { LINES, HER } from './course.js';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function bot(line = 0, { late = 0, miss = 0, rnd = Math.random, x0 = null } = {}) {
  const L = LINES[line], st = { i: 0, slide: false, hold: 0, yaw: 0, off: 0, stuck: 0, ld: 0 }, lane = x0 ?? (line ? 1.2 : -4.9);
  return (p, dt, F) => {
    const o = { f: 1, s: 0, jump: false, slide: st.slide, yaw: st.yaw };
    if (p.cv > 0 && p.on || p.b?.cv || p.tr) { const g = F + HER - p.d; aim(o, p, 14.8, 5, dt); if (g < 1) o.f = 0; st.slide = o.slide = false; stuck(o, p, dt); return o; }
    while (st.i > 0 && L[st.i - 1][0] > p.d + 2) st.i--; // fell back
    while (st.i < L.length && p.d >= L[st.i][0] + st.off) { const a = L[st.i][2]; if (rnd() >= miss) { if (a === 'j' || a === 'w') { if (p.d < L[st.i][0] + 3) st.hold = .35; } else if (a === 's') st.slide = true; else if (a === 'e') st.slide = false; } else if (a === 'e') st.slide = false; st.i++; st.off = (rnd() - .6) * late; }
    const n = L.slice(st.i).find((a) => a[1] != null), next = L[st.i]; let x = n ? n[1] : 14.8; if (p.d < 50 && (!n || n[0] > 50)) x = lane; const end = next?.[0] > 490; aim(o, p, x, end ? 4 : Math.min(7, Math.max(3.5, (n?.[0] ?? 999) - p.d)), dt);
    if (st.hold > 0) { o.jump = true; st.hold -= dt; } if (!p.on && p.mode === 'air' && p.wco > 0) o.jump = true; o.slide = st.slide && p.d < 400; stuck(o, p, dt); return o;
  };
  function aim(o, p, x, ahead, dt) { const a = Math.atan2(-(x - p.x), ahead), c = wrap(Math.max(-1.1, Math.min(1.1, a)) - st.yaw); st.yaw += Math.max(-5 * dt, Math.min(5 * dt, c)); o.yaw = st.yaw; }
  function stuck(o, p, dt) { st.stuck = Math.hypot(p.vx, p.vd) < 2 && p.mode !== 'climb' ? st.stuck + dt : 0; if (st.stuck > .8) { o.jump = true; if (st.stuck > 1.1) st.stuck = .5; } }
}
