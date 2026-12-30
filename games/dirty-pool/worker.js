import { bossShot } from './brain.js'; import { MODE } from './rules.js'; import { makeTable } from './physics.js';
onmessage = (e) => { const S = e.data; postMessage({ n: S.n, ...bossShot(makeTable(MODE[S.mode].size), S, MODE[S.mode].boss) }); };
