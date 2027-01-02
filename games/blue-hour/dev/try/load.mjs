// how long loading takes, and which part of it
import { duo } from '../../../../tools/duo.mjs';
await duo('blue-hour', async ({ host, guest }) => { for (const p of [host, guest]) console.log(await p.evaluate(() => performance.getEntriesByType('mark').map((m) => m.name + ' ' + Math.round(m.startTime)).join(', ') + ' | now ' + Math.round(performance.now()))); }, { lag: +(process.argv[2] || 80), max: 50 });
