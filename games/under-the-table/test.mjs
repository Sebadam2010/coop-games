// node games/under-the-table/test.mjs [lesson|boss|tables|show|end|refresh]
import { duo } from '../../tools/duo.mjs'; const what = process.argv[2] || 'lesson';
const S = (p) => p.evaluate(() => __game.state()), until = (p, f, a, t = 15000) => p.waitForFunction(f, a, { timeout: t, polling: 60 });
export async function duckDown(p) { await p.bringToFront(); await p.keyboard.down('Space'); await until(p, () => __game.low() && __game.state().duck[__game.me]); await p.waitForTimeout(420); }
export async function sitUp(p) { await p.bringToFront(); await p.keyboard.up('Space'); await until(p, () => !__game.low()); }
export async function flick(p, c, shotName) { await p.bringToFront(); const a = await p.evaluate((c) => __game.card(c), c), h = await p.evaluate(() => { const b = __game.shoe(); return b; }); const x = a.x, y = a.y; await p.mouse.move(x, y); await p.mouse.down(); const dx = (h.x - x) * -.42, dy = innerH * .2; await p.mouse.move(x + dx * .5, y + dy * .5, { steps: 4 }); await p.mouse.move(x + dx, y + dy, { steps: 6 }); if (shotName) { await p.waitForTimeout(160); await shotName(); } await p.mouse.up(); }
const innerH = 630;
await duo('under-the-table', async ({ host, guest, shot, wait, log }) => {
  await until(host, () => __game?.ok() && __game.state().phase); await until(guest, () => __game?.ok() && __game.state().phase);
  if (what === 'lesson') {
    await wait(1300); await shot('1deal'); await until(host, () => __game.state().phase === 'play'); await wait(1600); await shot('2above'); await duckDown(host); await duckDown(guest); await shot('3below');
    let s = await S(host); const heart = s.hands[1][0], club = s.hands[0][1]; await flick(guest, heart, () => shot('4aim')); await wait(330); await shot('5fly'); await until(host, (c) => __game.state().hands[0].includes(c), heart); await wait(500); await shot('6caught'); await flick(host, club); await until(guest, (c) => __game.state().hands[1].includes(c), club); await wait(300); await sitUp(host); await sitUp(guest); await wait(500); await shot('7done');
    for (const p of [host, guest]) { await p.bringToFront(); await p.keyboard.press('Enter'); } await until(host, () => __game.state().phase === 'show'); s = await S(host); log('result', s.R.win, s.R.name, 'double', s.R.dbl, 'total', s.R.total, 'hands', JSON.stringify(s.hands)); if (!s.R.win || !s.R.dbl) throw new Error('lesson hand should win first and second'); await wait(2300); await shot('8show'); await wait(1500); await shot('9win'); await wait(3300); await shot('10pour'); await until(host, () => __game.state().n === 2); log('second hand dealt, bank', (await S(host)).bank);
  }
}, { lag: 80, max: 75 });
