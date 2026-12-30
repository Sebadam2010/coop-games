// What each man should do now, in plain words: { a: my line, b: second line, i: icon, me, him: arrows, up: flick now }. sh: the sheet as I see it.
import { JOBS, TASKS, CART, comes } from './rules2.js';
const W = { up: 'go HIGH', down: 'go LOW', left: 'go LEFT', right: 'go RIGHT' };
const two = (me, him) => ({ a: me ? `You: ${W[me]}` : 'You: stay there', b: him ? `Your brother: ${W[him]}` : 'Your brother: stay there', i: me || 'stay', me, him });
export function guide(s, sh, me) {
  const J = JOBS[s.job], T = s.job === 'yard' ? TASKS[s.j.task].id : '', far = T === 'cart' || T === 'load', A = sh.hands[me], B = sh.hands[1 - me], left = A.x <= B.x, L = left ? A : B, Q = left ? B : A, n = s.o.find((o) => !o.in && !o.gone), o = n && sh.things.find((q) => q.id === n.i), pair = (l, r) => (left ? two(l, r) : two(r, l)), gap = Q.x - L.x;
  if (!o || n.down) { if (gap < 5) return pair(L.x > J.x0 + 2 ? 'left' : '', Q.x < J.x1 - 2 ? 'right' : ''); return { a: 'Wait. A new thing is coming.', b: 'Hold the sheet between you.', i: 'stay' }; }
  if (o.on || o.y < Math.max(L.y, Q.y) && o.x > L.x && o.x < Q.x) { const d = L.y - Q.y; if (far && d < 1) return pair('up', 'down'); if (far && d > 3.4) return pair('down', 'up'); return { a: 'BOTH: move UP fast', b: T === 'high' ? 'Faster goes higher' : far ? 'It flies to the lower man' : 'At the same moment', i: 'flick', up: 1 }; }
  const p = comes(s, o, (L.y + Q.y) / 2 - .5); if (!p) return { a: 'You: go LOW', b: 'Your brother: go LOW', i: 'down', me: 'down', him: 'down' }; if (far && p.x > CART.x0 - 3) return { a: 'Look!', b: 'Does it go in?', i: 'stay' };
  if (p.x < L.x + 1.2) return pair('left', 'left'); if (p.x > Q.x - 1.2) return pair('right', 'right'); return { a: 'Good. Stay under it.', b: 'It lands on the sheet.', i: 'stay' };
}
