// Imagines kicks off the main thread: prices every object, and plays a kick ahead to know when to hold its breath.
import R from '../../vendor/rapier.js'; import { fan, lookAhead } from './house.js';
const up = R.init(); let cur = 0;
onmessage = async ({ data: m }) => { await up; if (m.k === 'look') return postMessage({ id: m.id, r: lookAhead(R, m.W, m.a, m.p, m.want, m.s, m.need, m.via) }); cur = m.id; const g = fan(R, m.W, { part: m.part, parts: m.parts }); let n = 0, r; while (!(r = g.next()).done) if (++n % 6 === 0) { await new Promise((f) => setTimeout(f)); if (cur !== m.id) return postMessage({ id: m.id, r: {} }); } postMessage({ id: m.id, r: r.value }); };
