import { ed } from './ed.mjs';
ed('main.js',["else if (S.phase === 'plan' && hover >= 0) act('star', hover);","else if (S.phase === 'plan') { const k = R.pickAt(seen(), mouse.x, mouse.z, .1); if (k?.at === LOOSE) act('star', k.id); }"]);
ed('test.mjs',["ok(s.cs[12].at === 22, 'boss took the junk that was lit: ' + s.cs.findIndex((c) => c.at === 22))","ok(s.stats.junk === 1, 'boss took junk that was lit: ' + s.cs.findIndex((c) => c.at === 22))"]);
