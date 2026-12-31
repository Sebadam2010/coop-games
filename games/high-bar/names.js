// HIGH BAR: what was that trick? nameOf(trick) -> { name, mean, pts, key }.  trick comes from Body.catch: som (turns, + = anticlockwise), halves, face, same (caught the bar he let go of), over (bars in between), rounds
const N = ['', '', 'Double ', 'Triple ', 'Quadruple ', 'Quintuple '], H = ['', '½ twist', 'full twist', '1½ twists', 'double twist', '2½ twists', 'triple twist'];
export function nameOf(t) {
  const n = Math.min(5, Math.abs(t.som)), h = Math.min(6, Math.abs(t.halves)), back = t.som * t.face > 0, over = t.over || 0; let name = '', mean = '';
  if (!n && !h) { name = over ? `Long flight` : ''; mean = over ? `${over} bar${over > 1 ? 's' : ''} skipped` : ''; }
  else if (!n) name = ['', 'Half turn', 'Full turn', '1½ turn', 'Double turn', '2½ turn', 'Triple turn'][h];
  else { const f = `${N[n]}${n > 1 ? (back ? 'back flip' : 'front flip') : back ? 'Back flip' : 'Front flip'}`; name = f + (h ? ' with ' + H[h] : '');
    const real = t.same ? { b10: 'Deltchev', b11: 'Gienger', b20: 'Kovacs', b22: 'Kolman', f10: 'Jaeger', f20: 'Gaylord' }[(back ? 'b' : 'f') + n + h] : { f11: 'Barani', b12: 'Full', b14: 'Double full', f13: 'Rudy', b22: 'Full-in', f21: 'Half-out', b26: 'Miller', f31: 'Triffis' }[(back ? 'b' : 'f') + n + h];
    if (real && !(real === 'Deltchev')) { mean = name; name = real; } }
  if (t.same && (n || h)) mean = (mean ? mean + ', ' : '') + 'same bar again';
  if (over && (n || h)) mean = (mean ? mean + ', ' : '') + over + ' skipped';
  const pts = Math.round((n * n * 60 + n * 40) + h * 40 + (n && h ? 30 : 0) + (t.same && (n || h) ? 50 : 0) + over * 60 + (t.shape === 'pike' && n ? 20 : 0));
  return { name, mean, pts, key: `${back ? 'b' : n ? 'f' : ''}${n}/${h}/${t.same ? 's' : ''}` };
}
// the trick asked for: does this one count as the same? Direction, flips, twists, and same bar or another one.
export const plain = (t) => !t.som && !t.halves;
