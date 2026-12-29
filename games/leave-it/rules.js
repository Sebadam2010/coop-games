// Leave It!: numbers and pure rules. No DOM, no three.js, no physics.
import { DEF, snapPlace } from './house.js';
// The climb. One step is one prize.
export const LADDER = ['teapot', 'cat', 'goose', 'trampoline', 'jukebox', 'piano', 'cow', 'hottub', 'car', 'cannon', 'helicopter', 'whale', 'moon'];
export const NAME = { teapot: 'TEAPOT', cat: 'CAT', goose: 'GOOSE', trampoline: 'TRAMPOLINE', jukebox: 'JUKEBOX', piano: 'PIANO', cow: 'COW', hottub: 'HOT TUB', car: 'CAR', cannon: 'CANNON', helicopter: 'HELICOPTER', whale: 'WHALE', moon: 'MOON' };
export const DOES = { teapot: 'Whistles off like a rocket when it is hit.', cat: 'Leaps out of the way. Usually onto something.', goose: 'Wanders about. Hit it and it charges.', trampoline: 'Throws anything that lands on it back up.', jukebox: 'Hit it and the whole house jumps.', piano: 'Rolls a long way and plays as it goes.', cow: 'Very easy to tip over.', hottub: 'Hit it and a wave sweeps the floor.', car: 'Hit it and it drives off on its own.', cannon: 'Swallows the ball. Then fires it.', helicopter: 'Hit it and it takes off indoors.', whale: 'Bouncy. Blows everything above it at the ceiling.', moon: 'Hangs over the house. Everything falls slower.' };
export const rung = (k) => LADDER.indexOf(k), SHORT = (k) => (k === 'moon' ? 'the MOON' : (/^[aeiou]/i.test(NAME[k]) ? 'an ' : 'a ') + NAME[k]);
export const MODE = {
  relaxed: { name: 'Relaxed', vans: 17, candle: 18, least: 11, line: 3, pokes: 2, goal: -1 },
  normal: { name: 'Normal', vans: 16, candle: 14, least: 7.5, line: 1.6, pokes: 1, goal: 0 },
  nasty: { name: 'Nasty', vans: 15, candle: 10, least: 5, line: 1, pokes: 1, goal: 1 },
};
export const candleFor = (mode, kicks) => { const m = MODE[mode]; return Math.max(m.least, m.candle - kicks * 1.6); };
// Tonight's goal climbs with what you already own, and ends at the Moon.
// A goal is a number of big ones in one evening, so it is seldom settled before the last vans. The Moon only comes down for a house that has won three evenings.
const GOALS = [['car', 4], ['helicopter', 4], ['whale', 3], ['moon', 1]], MOON_AT = 3;
export function goalFor(house, mode) { const [k, n] = house.items.moon ? ['whale', 2] : GOALS[Math.min(GOALS.length - 1, house.won)]; return { goal: k, need: k === 'moon' ? 1 : Math.max(1, n + MODE[mode].goal) }; }
export const topRung = (house) => house.won >= MOON_AT || house.items.moon ? LADDER.length - 1 : LADDER.length - 2;
// Some vans bring a rule of their own.
export const TWIST = { happy: ['HAPPY HOUR', 'Every call pays one step more'], slick: ['JUST POLISHED', 'Every floor is as slippery as ice'], rubber: ['RUBBER NIGHT', 'Everything bounces much harder'], float: ['LOW GRAVITY', 'Everything falls slowly'], none: null };
export function twists(vans, rnd) { const bag = ['rubber', 'slick', 'float', 'happy'].sort(() => rnd() - .5), out = Array(vans).fill('none'); out[vans - 1] = 'happy'; const spots = [3, 6, 9, 12].filter((i) => i < vans - 1); spots.forEach((i, n) => { out[i] = bag.filter((t) => t !== 'happy')[n % 3]; }); return out; }
export const modsFor = (house, twist) => ({ moon: twist === 'float' || (house.items.moon && house.pull !== false) ? 1 : 0, slick: twist === 'slick' ? 1 : 0, rubber: twist === 'rubber' ? 1 : 0 });

// ---------- the house you keep ----------
// items: { kind: { x, f } } in a room, or { kind: { out: 1 } } on the lawn. rev counts every change, so two saves can be compared without trusting clocks.
export const newHouse = () => ({ v: 1, rev: 0, items: {}, evenings: 0, won: 0, best: '', lost: 0, kept: 0, pull: true });
export function mend(h) { if (!h || h.v !== 1 || typeof h.items !== 'object' || !h.items) return null; const o = { ...newHouse(), ...h, items: {} }; for (const k in h.items) if (LADDER.includes(k) && h.items[k]) { const p = h.items[k]; o.items[k] = Number.isFinite(p.x) ? { x: p.x, f: p.f ? 1 : 0 } : { out: 1 }; if (p.gold) o.items[k].gold = 1; } o.rev = +o.rev || 0; return o; }
export const newer = (a, b) => !a ? b : !b ? a : b.rev > a.rev ? b : a;
export const owned = (h) => LADDER.filter((k) => h.items[k]);
// A second one of the same thing is not wasted: yours turns to gold, and gold survives being lost once.
export function win(h, kind, place) { const had = h.items[kind]; if (had) { had.gold = 1; h.rev++; return 'gold'; } h.items[kind] = kind === 'moon' ? { out: 1 } : place ? { x: place.x, f: place.f } : { out: 1 }; h.kept++; if (rung(kind) > rung(h.best)) h.best = kind; h.rev++; return place ? 'in' : 'out'; }
export function lose(h, kind) { if (!h.items[kind]) return; if (h.items[kind].gold) delete h.items[kind].gold; else delete h.items[kind]; h.lost++; h.rev++; }
export const placeFor = (h, kind, x, f) => kind === 'moon' ? null : snapPlace(kind, x, f, h.items);

// ---------- the ending ----------
export const newStats = () => ({ kicks: [0, 0], good: [0, 0], calls: [0, 0], came: [0, 0], pokes: 0, saves: 0, silly: 0, needless: 0, ands: 0, took: 0, doubles: 0, longest: 0, lost: [], won: [], hits: {}, broke: 0, brink: 0, top: '' });
const pct = (a, b) => b ? Math.round(a / b * 100) : 0, THINGS = Object.fromEntries(Object.entries(DEF).map(([k, d]) => [k, d.n]));
export const thing = (k) => THINGS[k] || k;
export function awards(st, names = ['ORANGE', 'BLUE']) { // [title, line], funniest first
  const o = [], big = st.lost.reduce((a, k) => rung(k) > rung(a) ? k : a, ''), hit = Object.entries(st.hits).sort((a, b) => b[1] - a[1])[0], k = [0, 1].map((i) => pct(st.good[i], st.kicks[i])), c = [0, 1].map((i) => pct(st.came[i], st.calls[i]));
  if (big && rung(big) > 2) o.push(['The one that got away', `You had ${SHORT(big)} on that van. You had it.`]);
  if (st.kicks[0] + st.kicks[1] > 3) { const i = k[0] >= k[1] ? 0 : 1; o.push(['Golden boot', `${names[i]}: ${k[i]}% of his kicks came good. The other boot: ${k[1 - i]}%.`]); }
  if (hit) o.push(['Most battered', `${THINGS[hit[0]][0].toUpperCase() + THINGS[hit[0]].slice(1)}, set off ${hit[1]} times. It did nothing wrong.`]);
  if (st.calls[0] + st.calls[1] > 3) { const i = c[0] <= c[1] ? 0 : 1; if (c[i] < 100) o.push(['Terrible adviser', `${names[i]}: only ${c[i]}% of his calls came true.`]); }
  if (st.saves) o.push(['The finger', `${st.saves} ${st.saves > 1 ? 'prizes' : 'prize'} saved by a poke.`]); if (st.needless) o.push(['Trust issues', `${st.needless} ${st.needless > 1 ? 'pokes' : 'poke'} at a shot that was going in anyway.`]); if (st.silly) o.push(['Helping', `${st.silly} good ${st.silly > 1 ? 'shots' : 'shot'} ruined by a poke.`]);
  if (st.doubles) o.push(['Double trouble', `${st.doubles} AND ${st.doubles > 1 ? 'calls' : 'call'} landed.`]); if (st.lost.length > 1) o.push(['Generous', `${st.lost.length} prizes given back to the dealer.`]); if (st.longest > 3) o.push(['On a roll', `${st.longest} good kicks in a row for one prize.`]); if (st.broke > 5) o.push(['Home improvement', `${st.broke} things set off in your own house.`]);
  return o;
}
