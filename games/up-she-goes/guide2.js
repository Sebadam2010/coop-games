// What each man should do now, in plain words: { a: my line, b: second line, i: icon, me, him: arrows, up: flick now }. sh: the sheet as I see it.
import { JOBS, TASKS, CART, comes, lay } from './rules2.js';
const W = { up: 'go HIGH', down: 'go LOW', left: 'go LEFT', right: 'go RIGHT' };
const two = (me, him) => ({ a: me ? `You: ${W[me]}` : 'You: stay there', b: him ? `Your brother: ${W[him]}` : 'Your brother: stay there', i: me || 'stay', me, him });
export function guide(s, sh, me) {
  const J = lay(s), T = s.job === 'yard' ? TASKS[s.j.task].id : s.job, far = T !== 'bounce' && T !== 'high', A = sh.hands[me], B = sh.hands[1 - me], left = A.x <= B.x, L = left ? A : B, Q = left ? B : A, n = s.o.find((o) => !o.in && !o.gone), o = n && sh.things.find((q) => q.id === n.i), pair = (l, r) => (left ? two(l, r) : two(r, l)), gap = Q.x - L.x;
  if (s.job === 'china') return china(s, sh, J, L, Q, o, n, pair);
  if (!o || n.down) { if (gap < 5) return pair(L.x > J.x0 + 2 ? 'left' : '', Q.x < J.x1 - 2 ? 'right' : ''); return { a: 'Wait. A new thing is coming.', b: 'Hold the sheet between you.', i: 'stay' }; }
  if (o.on || o.y < Math.max(L.y, Q.y) && o.x > L.x && o.x < Q.x) { const d = L.y - Q.y; if (far && d < .8) return pair('up', 'down'); if (far && d > 5) return pair('down', 'up'); return { a: 'BOTH: move UP fast', b: T === 'high' ? 'Faster goes higher' : T === 'house' ? 'Agree on a floor first' : T === 'wall' ? (o.x > J.w.at(-1).x ? 'Now into the cart' : 'Over the wall!') : far ? 'It flies to the lower man' : 'At the same moment', i: 'flick', up: 1 }; }
  const p = comes(s, o, (L.y + Q.y) / 2 - .5), end = T === 'house' ? J.f[0].x0 - 1.5 : T === 'wall' ? J.x1 + 1 : CART.x0 - 3; if (!p) return { a: 'You: go LOW', b: 'Your brother: go LOW', i: 'down', me: 'down', him: 'down' }; if (far && p.x > end) return { a: 'Look!', b: 'Does it go in?', i: 'stay' };
  if (p.x < L.x + 1.2) return pair('left', 'left'); if (p.x > Q.x - 1.2) { const g = pair('right', 'right'); if (T === 'wall' && J.w.some((w) => p.x > w.x && Q.x < w.x + 3)) g.b = 'Go through the bars. Catch it!'; return g; } return { a: 'Good. Stay under it.', b: 'It lands on the sheet.', i: 'stay' };
}
function china(s, sh, J, L, Q, o, n, pair) {
  const w = s.j.sill; if (!o) { if (!w) return { a: 'Wait for the next vase.', b: 'Hold the sheet between you.', i: 'stay' }; if (w[1] < L.x + 1.8) return pair('left', 'left'); if (w[1] > Q.x - 1.8) return pair('right', 'right'); if (Math.min(L.y, Q.y) < J.y1 - 2) return pair('up', 'up'); return { a: s.j.ready > 1.6 ? 'It falls NOW!' : 'Hold still. It falls soon.', b: 'As it lands: BOTH go DOWN', i: 'down' }; }
  if (!o.on && o.y > Math.max(L.y, Q.y)) return { a: 'As it lands: go DOWN', b: 'Both at the same speed', i: 'down', me: 'down', him: 'down' }; if (o.vy < -2) return { a: 'DOWN with it!', b: 'Slowly, both together', i: 'down', me: 'down', him: 'down' };
  const b = J.bed, roll = J.x1 < b.x0 + 2; if (roll) { if (Q.x < J.x1 - 1) return { ...pair('right', 'right'), b: 'Slowly. No hard pull.' }; if (Q.y > 3) return pair('', 'down'); return { ...pair('up', ''), b: 'Let it roll off. Slowly!' }; }
  if ((L.x + Q.x) / 2 < b.x0 + 1.6) return { ...pair('right', 'right'), b: 'Slowly. No hard pull.' }; return { a: 'Lay it on the straw', b: 'Go down slowly', i: 'down', me: 'down', him: 'down' };
}
