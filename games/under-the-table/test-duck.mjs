// The curtain between the two views really moves, and going up and down quickly never sticks.
import { duo } from '../../tools/duo.mjs'; let bad = 0; const ok = (c, m) => { console.log(c ? '  ok  ' : '  FAIL', m); if (!c) bad++; };
await duo('under-the-table', async ({ host, guest, wait }) => {
  for (const p of [host, guest]) await p.waitForFunction(() => __game.state().phase === 'play', null, { timeout: 15000 });
  const low = (p) => p.evaluate(() => document.querySelector('.low') !== null), wipe = () => host.evaluate(() => { const a = document.getElementById('wipe').getAnimations(); return a.length ? getComputedStyle(document.getElementById('wipe')).transform : ''; });
  await host.bringToFront(); await host.keyboard.down('Space'); let seen = new Set(); for (let i = 0; i < 6; i++) { const w = await wipe(); if (w) seen.add(w); if (i === 2) await host.screenshot({ path: 'shots/under-the-table_wipe_host.jpg', type: 'jpeg' }); await wait(25); } ok(seen.size > 0, `curtain moves (${seen.size} positions seen)`);
  await wait(900); ok(await low(host), 'down while Space is held'); ok((await guest.evaluate(() => __game.state().duck[0])) === 1, 'the partner knows it'); await host.keyboard.up('Space'); await wait(900); ok(!(await low(host)), 'up again after letting go');
  for (let i = 0; i < 6; i++) { await host.keyboard.down('Space'); await wait(60 + i * 40); await host.keyboard.up('Space'); await wait(50); } await wait(1200); ok(!(await low(host)), 'quick taps end up'); ok((await guest.evaluate(() => __game.state().duck[0])) === 0, 'and the partner agrees');
  await guest.bringToFront(); await guest.keyboard.down('Space'); await wait(1000); ok(await low(guest), 'guest goes down'); await guest.keyboard.up('Space'); await wait(1000); ok(!(await low(guest)), 'guest comes up');
}, { max: 50 }); process.exitCode ||= bad ? 1 : 0;
