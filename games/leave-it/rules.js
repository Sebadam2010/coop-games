// Leave It!: numbers and pure rules. No DOM, no three.js, no physics.
import { DEF, snapPlace, MAPS } from './house.js';
// The climb. One step is one prize.
export const LADDER = ['teapot', 'cat', 'goose', 'trampoline', 'jukebox', 'piano', 'cow', 'hottub', 'car', 'cannon', 'helicopter', 'whale', 'moon'];
export const NAME = { teapot: 'TEAPOT', cat: 'CAT', goose: 'GOOSE', trampoline: 'TRAMPOLINE', jukebox: 'JUKEBOX', piano: 'PIANO', cow: 'COW', hottub: 'HOT TUB', car: 'CAR', cannon: 'CANNON', helicopter: 'HELICOPTER', whale: 'WHALE', moon: 'MOON' };
export const DOES = { teapot: 'Hit it: it flies off.', cat: 'It jumps away from the ball.', goose: 'It walks around. Hit it: it runs at the ball.', trampoline: 'Things that land on it bounce up.', jukebox: 'Hit it: everything on that floor jumps.', piano: 'Hit it: it rolls a long way.', cow: 'It falls over easily.', hottub: 'Hit it: a wave pushes everything away.', car: 'Hit it: it drives off.', cannon: 'It catches the ball and shoots it.', helicopter: 'Hit it: it flies up.', whale: 'Very bouncy. It blows things up in the air.', moon: 'Everything falls more slowly.' };
export const rung = (k) => LADDER.indexOf(k), SHORT = (k) => (k === 'moon' ? 'the MOON' : (/^[aeiou]/i.test(NAME[k]) ? 'an ' : 'a ') + NAME[k]);
export const MODE = {
  // candle 0 = no clock at all: nobody is ever hurried. Only Nasty has one.
  relaxed: { name: 'Relaxed', vans: 13, candle: 0, least: 0, see: [4, 2.2], pokes: 2, goal: 0, from: 0, rise: .03, step: .25, climb: .1, most: 1 },
  normal: { name: 'Normal', vans: 12, candle: 0, least: 0, see: [1.6, .4], pokes: 1, goal: 0, from: .9, rise: .07, step: .3, climb: .2, most: 3 },
  nasty: { name: 'Nasty', vans: 11, candle: 24, least: 14, see: [1.2, .4], pokes: 1, goal: 0, from: 1, rise: .08, step: .35, climb: .22, most: 3 },
};
// The dealer gets harder to please: how many things the ball must touch before the target. It rises with every hit, with the size of the prize on the van (so your own big one is no easy start), and from van to van.
export const needFor = (mode, van, kicks, prize = 0) => { const m = MODE[mode]; return Math.max(0, Math.min(m.most, Math.floor(m.from + (van - 1) * m.rise + kicks * m.step + prize * m.climb + 1e-6))); };
// How far the dotted line goes on after the first bounce: shorter from van to van.
export const sight = (mode, van) => { const [a, b] = MODE[mode].see; return Math.round((a + (b - a) * Math.min(1, Math.max(0, van - 1) / 9)) * 10) / 10; };
export const candleFor = (mode, kicks) => { const m = MODE[mode]; return m.candle ? Math.max(m.least, m.candle - kicks * 2) : null; };
// Tonight's goal climbs with what you already own, and ends at the Moon.
// A goal is a number of big ones in one evening, so it is seldom settled before the last vans. The Moon only comes down for a house that has won three evenings.
const GOALS = [['car', 3], ['helicopter', 2], ['whale', 2], ['moon', 1]], MOON_AT = 3;
export function goalFor(house, mode) { const [k, n] = house.items.moon ? ['whale', 2] : GOALS[Math.min(GOALS.length - 1, house.won)]; return { goal: k, need: k === 'moon' ? 1 : Math.max(1, n + MODE[mode].goal) }; }
export const topRung = (house) => house.won >= MOON_AT || house.items.moon ? LADDER.length - 1 : LADDER.length - 2;
// Some vans bring a rule of their own.
export const TWIST = { happy: ['BONUS VAN', 'Every hit gives a bigger prize'], slick: ['ICE FLOORS', 'Everything slides'], rubber: ['BOUNCY WALLS', 'Everything bounces more'], float: ['LOW GRAVITY', 'Everything falls slowly'], none: null };
export function twists(vans, rnd) { const bag = ['rubber', 'slick', 'float', 'happy'].sort(() => rnd() - .5), out = Array(vans).fill('none'); out[vans - 1] = 'happy'; const spots = [3, 6, 9, 12].filter((i) => i < vans - 1); spots.forEach((i, n) => { out[i] = bag.filter((t) => t !== 'happy')[n % 3]; }); return out; }
export const modsFor = (house, twist) => ({ moon: twist === 'float' || (house.items.moon && house.pull !== false) ? 1 : 0, slick: twist === 'slick' ? 1 : 0, rubber: twist === 'rubber' ? 1 : 0 });

// ---------- the house you keep ----------
// items: { kind: { x, f } } in a room, or { kind: { out: 1 } } on the lawn. rev counts every change, so two saves can be compared without trusting clocks.
export const newHouse = () => ({ v: 2, rev: 0, items: {}, evenings: 0, won: 0, best: '', lost: 0, kept: 0, pull: true });
// Houses from before the big house (v 1: 22 wide, two floors) move over: same floor, same place from left to right, the nearest free spot. The biggest things choose first; nothing is lost.
function grow(h) { const o = { ...h, v: 2, items: {} }; for (const k of [...LADDER].reverse()) { const p = h.items[k]; if (!p) continue; const q = Number.isFinite(p.x) ? snapPlace(k, 1 + p.x * 13 / 11, p.f ? 1 : 0, o.items) : null; o.items[k] = { ...(q || { out: 1 }), ...(p.gold ? { gold: 1 } : {}) }; } return o; }
export function mend(h) { if (!h || h.v !== 1 && h.v !== 2 || typeof h.items !== 'object' || !h.items) return null; if (h.v === 1) h = grow(h); const o = { ...newHouse(), ...h, items: {} }; for (const k in h.items) if (LADDER.includes(k) && h.items[k]) { const p = h.items[k]; o.items[k] = Number.isFinite(p.x) ? { x: p.x, f: Math.max(0, Math.min(2, p.f | 0)) } : { out: 1 }; if (p.gold) o.items[k].gold = 1; } o.rev = +o.rev || 0; return o; }
export const newer = (a, b) => !a ? b : !b ? a : b.rev > a.rev ? b : a;
export const owned = (h) => LADDER.filter((k) => h.items[k]);
// A second one of the same thing is not wasted: yours turns to gold, and gold survives being lost once.
export function win(h, kind, place) { const had = h.items[kind]; if (had) { had.gold = 1; h.rev++; return 'gold'; } h.items[kind] = kind === 'moon' ? { out: 1 } : place ? { x: place.x, f: place.f } : { out: 1 }; h.kept++; if (rung(kind) > rung(h.best)) h.best = kind; h.rev++; return place ? 'in' : 'out'; }
// The longest called shots of this house, the best first. Gives the place it took (1 to 5), or 0.
export function record(h, s) { const l = h.shots = [...(h.shots || []), s].sort((a, b) => b.m - a.m).slice(0, 5), i = l.indexOf(s) + 1; if (i) h.rev++; return i; }
export const shotText = (s) => cap([...s.via, s.t].map((k) => thing(k).replace('the ', '')).join(' \u2192 '));
export function lose(h, kind) { if (!h.items[kind]) return; if (h.items[kind].gold) delete h.items[kind].gold; else delete h.items[kind]; h.lost++; h.rev++; }
export const placeFor = (h, kind, x, f, room) => kind === 'moon' ? null : snapPlace(kind, x, f, h.items, room?.things);

// ---------- what happened, in one plain line ----------
export const cap = (s) => s[0].toUpperCase() + s.slice(1);
const HOWMANY = ['', 'once', 'twice', 'three times', 'four times'], BY = { floor: 'It fell down', goose: 'The goose hit it' };
// chain: who hit whom, from the ball to the target. walls: how often the ball bounced before it touched anything.
export function whyHit(l) { const c = l.chain || [], t = thing(l.call); if (c[0] === 'floor') return `${cap(t)} fell down.`; if (c.length > 2) return c.slice(0, -1).map((k, i) => `${i ? cap(thing(k)) : cap(k === 'ball' ? 'the ball' : thing(k))} hit ${thing(c[i + 1])}`).slice(-3).join('. ') + '.'; return l.walls ? `The ball bounced ${HOWMANY[Math.min(4, l.walls)]} and hit ${t}.` : `The ball hit ${t}.`; }
export function whyMiss(l) { const t = thing(l.call); if (l.half) return `${cap(thing(l.half === 1 ? l.call : l.and))} was hit, ${thing(l.half === 1 ? l.and : l.call)} was not.`; if (l.near === undefined || l.near > 6) return `The ball never got near ${t}.`; return l.near < .2 ? `So close! The ball just missed ${t}.` : `The ball missed ${t} by ${l.near < 1 ? Math.round(l.near * 100) + ' cm' : l.near.toFixed(1) + ' m'}.`; }

// ---------- trick shots ----------
// [name, how]. The house remembers which ones were ever landed.
export const TRICK = { bank: ['BANK SHOT', 'off a wall'], ceiling: ['CEILING SHOT', 'off the ceiling'], ricochet: ['RICOCHET', 'off another thing'], double: ['DOUBLE BOUNCE', '2 touches first'], pinball: ['PINBALL', '3 touches or more'], domino: ['DOMINO', 'another thing hits it'], chain: ['CHAIN REACTION', '2 things in between'], bender: ['BENDER', 'spin, long flight, no bounce'], yoyo: ['YO-YO', 'back spin, the ball comes back'], above: ['FROM ABOVE', 'falls right on top'] };
export const needText = (n) => n ? `Touch ${n} ${n > 1 ? 'things' : 'thing'} first. Walls count, the floor does not.` : '';

// ---------- the ending ----------
export const newStats = () => ({ kicks: [0, 0], good: [0, 0], calls: [0, 0], came: [0, 0], pokes: 0, saves: 0, silly: 0, needless: 0, ands: 0, took: 0, doubles: 0, longest: 0, lost: [], won: [], hits: {}, broke: 0, brink: 0, top: '' });
const pct = (a, b) => b ? Math.round(a / b * 100) : 0, THINGS = Object.fromEntries(Object.entries(DEF).map(([k, d]) => [k, d.n]));
export const thing = (k) => THINGS[k] || k;
export function awards(st, names = ['ORANGE', 'BLUE']) { // [title, line], funniest first
  const o = [], big = st.lost.reduce((a, k) => rung(k) > rung(a) ? k : a, ''), hit = Object.entries(st.hits).sort((a, b) => b[1] - a[1])[0], k = [0, 1].map((i) => pct(st.good[i], st.kicks[i])), c = [0, 1].map((i) => pct(st.came[i], st.calls[i]));
  if (big && rung(big) > 2) o.push(['The one that got away', `You had ${SHORT(big)} on that van. You had it.`]);
  if (st.kicks[0] + st.kicks[1] > 3) { const i = k[0] >= k[1] ? 0 : 1; o.push(['Golden boot', `${names[i]}: ${k[i]}% of his kicks came good. The other boot: ${k[1 - i]}%.`]); }
  if (hit) o.push(['Most battered', `${THINGS[hit[0]][0].toUpperCase() + THINGS[hit[0]].slice(1)}, set off ${hit[1]} ${hit[1] > 1 ? 'times' : 'time'}. It did nothing wrong.`]);
  if (st.calls[0] + st.calls[1] > 3) { const i = c[0] <= c[1] ? 0 : 1; if (c[i] < 100) o.push(['Terrible adviser', `${names[i]}: only ${c[i]}% of his targets were hit.`]); }
  if (st.saves) o.push(['The finger', `${st.saves} ${st.saves > 1 ? 'prizes' : 'prize'} saved by a push.`]); if (st.needless) o.push(['Trust issues', `${st.needless} ${st.needless > 1 ? 'pushes' : 'push'} at a shot that was going in anyway.`]); if (st.silly) o.push(['Helping', `${st.silly} good ${st.silly > 1 ? 'shots' : 'shot'} ruined by a push.`]);
  if (st.doubles) o.push(['Double trouble', `${st.doubles} double ${st.doubles > 1 ? 'hits' : 'hit'}.`]); if (st.lost.length > 1) o.push(['Generous', `${st.lost.length} prizes given back to the dealer.`]); if (st.longest > 3) o.push(['On a roll', `${st.longest} good kicks in a row for one prize.`]); if (st.broke > 5) o.push(['Home improvement', `${st.broke} things set off in your own house.`]);
  return o;
}
