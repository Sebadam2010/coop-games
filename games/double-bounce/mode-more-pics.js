// DOUBLE BOUNCE, the plug-in "more": all its drawings, made in code. Pure text, no DOM: node can load it.
//   tile(t, on)   one trick as a small picture, 72 x 72.  t = { q quarter somersaults, h half twists, b backwards, s shape, f from, t to }
//   PAGES         the picture cards before a game: { add, rules, day } -> [[svg, text]]          icon(id)  a silly switch, 72 x 52
export const INK = '#1c1330', SKIN = '#ffd2a8', O = '#ff8a1f', B = '#35a7ff', GOLD = '#ffd23f', RED = '#ff5a6e', GREEN = '#7dff8a';
// joints from the hip, y down: head, neck, elbow, hand, knee, foot. He looks to the right
const P = {
  stand: [[0, -37], [0, -24], [7, -12], [12, 0], [1, 15], [0, 30]], up: [[0, -37], [0, -24], [5, -38], [7, -53], [1, 15], [0, 30]], tuck: [[9, -25], [1, -20], [14, -14], [17, -2], [16, -13], [9, 6]],
  pike: [[13, -24], [4, -20], [18, -16], [29, -10], [17, -7], [34, -13]], seat: [[-3, -36], [-1, -23], [-9, -12], [-9, 1], [16, -1], [32, -3]], lie: [[-37, -4], [-24, -1], [-18, -14], [-8, -20], [15, -6], [30, -9]], prone: [[37, -5], [24, -1], [33, 6], [44, 4], [-15, -2], [-30, -5]],
};
export const man = (x, y, p, c = O, rot = 0, flip = 1, k = 1, hair = c === B ? '#e8b84a' : '#6b3d1e', hk = 1) => {
  const [h, n, e, a, kn, f] = P[p], L = (l, w, col) => `<polyline points="${l.map((q) => q.join()).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, r = 10.5 * hk, hy = h[1] - (hk - 1) * 9;
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${flip * k} ${k})">${L([[0, 0], kn, f], 12, INK)}${L([[0, 0], n], 17, INK)}${L([n, e, a], 10, INK)}<circle cx="${h[0]}" cy="${hy}" r="${r + 2}" fill="${INK}"/>${L([[0, 0], kn, f], 8, c)}${L([[0, 0], n], 13, c)}<circle cx="${h[0]}" cy="${hy}" r="${r}" fill="${SKIN}"/><path d="M${h[0] - r} ${hy}a${r} ${r} 0 0 1 ${2 * r} 0q${-.38 * r} ${-.57 * r} ${-.95 * r} ${-.48 * r}t${-1.05 * r} ${.48 * r}z" fill="${hair}"/>${L([n, e, a], 6, SKIN)}</g>`;
};
// an arrow with its own head: no markers, so many small pictures on one page never get in each other's way
const head = (x, y, a, c, s = 1) => `<path d="M${-3 * s} ${-8 * s}L${9 * s} 0L${-3 * s} ${8 * s}z" fill="${c}" stroke="${INK}" stroke-width="2" stroke-linejoin="round" transform="translate(${x} ${y}) rotate(${a})"/>`;
const line = (d, c = GOLD, w = 5) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 4}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
// part of a circle from angle a to b (degrees, clockwise on the screen), with a head at b
const turn = (x, y, r, a, b, c = GOLD, w = 5, s = 1) => { const p = (d) => [x + r * Math.cos(d * Math.PI / 180), y + r * Math.sin(d * Math.PI / 180)], [x0, y0] = p(a), [x1, y1] = p(b), cw = b > a; return line(`M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${cw ? 1 : 0} ${x1.toFixed(1)} ${y1.toFixed(1)}`, c, w) + head(x1, y1, b + (cw ? 90 : -90), c, s); };
const txt = (x, y, t, s = 20, c = '#fff') => `<text x="${x}" y="${y}" font-family="Bungee,Arial Black" font-size="${s}" fill="${c}" text-anchor="middle" stroke="${INK}" stroke-width="${s / 5}" paint-order="stroke" stroke-linejoin="round">${t}</text>`;
const half = (h) => (h & 1 ? (h > 1 ? (h >> 1) + '½' : '½') : h >> 1);
const swirl = (x, y, c = '#8fe3ff') => line(`M${x - 17} ${y - 3}C${x - 14} ${y + 9} ${x + 12} ${y + 9} ${x + 17} ${y - 1}`, c, 4) + head(x + 17, y - 2, -65, c, .75);
// ------------------------------------------------------------ one trick
export function tile(t, col = t.w ? B : O) {
  const q = t.q, h = t.h, som = q / 4, bed = (y) => `<path d="M8 ${y}H64" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`; let g = '';
  if (q >= 3) g = man(33, 38, t.s === 'pike' ? 'pike' : t.s === 'straight' ? 'stand' : 'tuck', col, t.b ? -125 : 140, 1, .66) + (t.b ? turn(35, 36, 27, 40, -200, GOLD, 5, .95) : turn(35, 36, 27, 140, 380, GOLD, 5, .95)) + (som >= 2 ? txt(57, 67, 'x' + Math.floor(som), 21, GOLD) : '') + (h ? txt(14, 67, half(h), 20, '#8fe3ff') + swirl(18, 45) : '');
  else if (t.t === 'seat') g = bed(60) + man(29, 50, 'seat', col, 0, 1, .74) + (h ? txt(58, 24, half(h), 21, '#8fe3ff') + swirl(33, 40) : line('M57 14V30') + head(57, 32, 90, GOLD, .9));
  else if (t.t === 'back' || t.t === 'front') g = bed(60) + man(36, 48, t.t === 'back' ? 'lie' : 'prone', col, 0, 1, .74) + line('M36 9V20') + head(36, 23, 90, GOLD, .9) + (h ? txt(58, 24, half(h), 21, '#8fe3ff') : '');
  else if (h) g = man(33, 39, 'stand', col, 0, 1, .74) + swirl(34, 40) + txt(58, 24, half(h), 22, '#8fe3ff');
  else g = man(t.s === 'pike' ? 29 : 32, 42, t.s === 'pike' ? 'pike' : t.s === 'tuck' ? 'tuck' : 'up', col, 0, 1, .82) + line('M59 30V16') + head(59, 13, -90, GOLD, .8);
  return `<svg viewBox="0 0 72 72" aria-hidden="true">${g}</svg>`;
}
export const HIDE = `<svg viewBox="0 0 72 72" aria-hidden="true">${txt(36, 50, '?', 40, '#fff')}</svg>`, PLUS = `<svg viewBox="0 0 72 72" aria-hidden="true"><path d="M36 18V54M18 36H54" stroke="${GOLD}" stroke-width="10" stroke-linecap="round"/></svg>`;
export const heart = (on = 1) => `<svg viewBox="0 0 40 36" aria-hidden="true"><path d="M20 33C2 21 3 4 12 4q6 0 8 7q2 -7 8 -7c9 0 10 17 -8 29z" fill="${on ? RED : '#ffffff26'}" stroke="${on ? '#fff' : '#ffffff40'}" stroke-width="2.5"/></svg>`;

// ------------------------------------------------------------ the picture cards
const T = { back: { q: 4, h: 0, b: true, s: 'tuck', t: 'feet' }, twist: { q: 0, h: 1, s: 'loose', t: 'feet' }, seat: { q: 0, h: 0, s: 'pike', t: 'seat' }, tuck: { q: 0, h: 0, s: 'tuck', t: 'feet' } };
const at = (x, y, t, c, w = 72, on = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="12" fill="${on ? '#1c1330' : '#1c133088'}" stroke="${c}" stroke-width="4"/>` + (t ? tile(t, c) : HIDE).replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${w}" `);
const card = (h) => `<svg viewBox="0 0 340 176" aria-hidden="true"><rect width="340" height="176" rx="16" fill="#31507c"/>${h}</svg>`, tri = (x, y) => `<path d="M${x} ${y - 13}l20 13l-20 13z" fill="${GOLD}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
const say = (x, y, t, w = 120) => `<rect x="${x}" y="${y}" width="${w}" height="36" rx="12" fill="#fff7e8" stroke="${INK}" stroke-width="3"/><text x="${x + w / 2}" y="${y + 25}" font-family="Outfit,Arial" font-weight="800" font-size="19" fill="${INK}" text-anchor="middle">${t}</text>`;
const key = (x, y, t, w = 34) => `<rect x="${x}" y="${y}" width="${w}" height="34" rx="8" fill="#fff7e8" stroke="${INK}" stroke-width="3"/><text x="${x + w / 2}" y="${y + 24}" font-family="Outfit,Arial" font-weight="800" font-size="20" fill="${INK}" text-anchor="middle">${t}</text>`;
const letters = (x, y, n) => [...'FLOP'].map((q, i) => `<text x="${x + i * 26}" y="${y}" font-family="Bungee" font-size="28" fill="${i < n ? RED : '#ffffff55'}" text-anchor="middle">${q}</text>`).join('');
const beds = `<path d="M34 146H146M194 146H306" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`, tick = (x, y, c = '#38c172') => `<circle cx="${x}" cy="${y}" r="18" fill="${c}" stroke="${INK}" stroke-width="3"/><path d="M${x - 8} ${y}l6 7 10 -12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
export const PAGES = {
  add: [
    [card(at(16, 52, T.back, O) + tri(104, 88) + at(140, 52, T.back, O) + `<path d="M232 88h16M240 80v16" stroke="${GOLD}" stroke-width="6" stroke-linecap="round"/>` + at(256, 52, T.twist, B)), 'Do your brother\'s trick. Then add one.'],
    [card(at(22, 18, T.back, O, 66) + at(100, 18, null, B, 66) + at(178, 18, T.seat, O, 66) + at(256, 18, null, B, 66) + man(120, 146, 'stand', O, 0, 1, .7) + man(236, 146, 'stand', B, 0, -1, .7) + say(128, 100, 'Half twist!', 98)), 'Later pictures hide. Tell your brother the trick.'],
    [card(heart().replace('<svg ', '<svg x="60" y="42" width="62" height="56" ') + heart().replace('<svg ', '<svg x="140" y="42" width="62" height="56" ') + heart(0).replace('<svg ', '<svg x="220" y="42" width="62" height="56" ') + man(84, 142, 'lie', O, 14, 1, .8) + txt(224, 150, 'FALL = -1', 26, '#ffb0b8')), 'Wrong trick or a fall: one heart gone.'],
    [card(beds + man(90, 92, 'tuck', O, -130, 1, 1) + man(250, 92, 'tuck', B, -130, 1, 1) + turn(90, 86, 36, 30, -190) + turn(250, 86, 36, 30, -190) + tick(170, 72)), 'At the end you do it all together.']],
  day: [
    [card([T.back, T.twist, T.seat, T.tuck].map((t, i) => at(18 + i * 78, 34, t, GOLD, 70)).join('') + txt(170, 152, 'NEW EVERY DAY', 26, GOLD)), 'Every day a new list of tricks.'],
    [card(beds + man(90, 92, 'tuck', O, -130, 1, 1) + man(250, 88, 'stand', B, 0, 1, 1) + swirl(252, 90) + key(74, 14, '1') + key(234, 14, '2')), 'Both do the list, at the same time.'],
    [card([0, 1, 2, 3, 4].map((i) => `<rect x="${20 + i * 62}" y="50" width="52" height="60" rx="8" fill="#fff7e8" stroke="${INK}" stroke-width="3"/>` + (i < 3 ? tick(46 + i * 62, 80, [GOLD, '#b9c6d6', '#d98b4a'][i]) : '')).join('') + txt(170, 152, 'FEW MISTAKES = GOLD', 22, GOLD)), 'Finish it: you get today\'s stamp.']],
  rules: [[card(letters(40, 60, 2) + letters(222, 60, 0) + man(74, 128, 'stand', O, 0, 1, .8) + man(262, 128, 'up', B, 0, 1, .8)), 'Do a trick. Your brother must copy it.']],
};

// ------------------------------------------------------------ the silly switches
const ic = (h, bg) => `<svg viewBox="0 0 72 52" aria-hidden="true"><rect width="72" height="52" rx="9" fill="${bg}"/>${h}</svg>`;
const ICON = {
  moon: () => ic('<circle cx="52" cy="17" r="11" fill="#fff3c4"/><circle cx="57" cy="14" r="10" fill="#232a5c"/>' + man(27, 28, 'up', O, -14, 1, .5) + '<path d="M6 47q12 -6 30 -1t30 0" stroke="#8a90c0" stroke-width="5" fill="none"/>', '#232a5c'),
  springs: () => ic('<path d="M20 47l14 -6 -14 -6 14 -6 -14 -6 14 -6" fill="none" stroke="#ffd23f" stroke-width="4.5" stroke-linejoin="round"/>' + line('M53 44V16') + head(53, 13, -90, GOLD, 1), '#7a2f66'),
  slow: () => ic('<path d="M8 40q0 -5 9 -5h27q14 0 14 -12q0 -5 -3 -6" fill="none" stroke="#d6b27a" stroke-width="8" stroke-linecap="round"/><circle cx="29" cy="26" r="14" fill="#c86f3a" stroke="#1c1330" stroke-width="3"/><path d="M29 26m-7 0a7 7 0 1 1 7 7" fill="none" stroke="#1c1330" stroke-width="3"/><path d="M55 16V8M60 17l3 -7" stroke="#d6b27a" stroke-width="3" stroke-linecap="round"/>', '#2f6b52'),
  heads: () => ic(man(36, 41, 'stand', O, 0, 1, .5, '#6b3d1e', 2.5), '#3b5f9e'),
  tiny: () => ic(man(22, 31, 'stand', O, 0, 1, .62) + man(53, 43, 'stand', B, 0, 1, .22), '#4d6e34'),
  huge: () => ic(man(18, 41, 'stand', O, 0, 1, .3) + man(48, 33, 'stand', B, 0, 1, .8), '#8a5a1f'),
  icy: () => ic('<path d="M4 44H68" stroke="#e9fbff" stroke-width="6" stroke-linecap="round"/><path d="M8 16h12M4 24h12M8 32h10" stroke="#e9fbff" stroke-width="3" stroke-linecap="round"/>' + man(42, 26, 'stand', B, 24, 1, .56), '#3d8db8'),
  sticky: () => ic('<path d="M4 14H68V24q-4 10 -8 0q-4 -4 -8 0q-4 20 -9 2q-5 -5 -8 0q-4 12 -8 0q-4 -4 -8 0q-4 16 -9 0q-3 -4 -6 -2z" fill="#8fdc4a" stroke="#1c1330" stroke-width="2.5"/><circle cx="51" cy="44" r="4" fill="#8fdc4a"/>', '#40306b'),
  flip: () => ic(`<g transform="rotate(180 36 26)">${man(28, 28, 'up', O, 0, 1, .5)}<path d="M8 46H48" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>` + turn(54, 26, 11, -70, 200, GOLD, 4, .7), '#9c3550'),
  wind: () => ic('<path d="M6 17h34q9 0 9 -6t-7 -5M6 28h48q10 0 10 7t-9 6M6 39h22q8 0 8 4" fill="none" stroke="#e9fbff" stroke-width="4.5" stroke-linecap="round"/>', '#5b7f96'),
  auto: () => ic(txt(36, 40, '?', 36, GOLD) + '<path d="M9 14l3 6 6 1 -5 4 1 6 -5 -3 -5 3 1 -6 -4 -4 6 -1zM61 26l2 4 5 1 -4 3 1 5 -4 -2 -4 2 1 -5 -4 -3 5 -1z" fill="#fff"/>', '#8f3bd1'),
};
export const icon = (id) => ICON[id]?.() || '';
