// what gives a good Sneak away? the good Spotter bot without one of his four ways of knowing
import { match } from './sim-bots.mjs'; import { OFF } from './bots.js'; const n = +(process.argv[2] || 40);
for (const k of ['nothing', 'tell', 'bell', 'memory', 'clue']) { for (const q in OFF) delete OFF[q]; OFF[k] = 1; let w = 0; const note = {}; for (let s = 0; s < n; s++) if (match(s * 17 + 5, .95, .8, note) === 'sneak') w++; console.log('without', k.padEnd(8), 'Sneak wins', (w / n * 100).toFixed(0) + '%', (note.t / n).toFixed(0) + ' s'); }
