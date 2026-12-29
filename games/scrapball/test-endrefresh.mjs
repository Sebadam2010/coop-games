// The guest refreshes on the lose screen: both must still be able to press "again". Then the hearts after a host refresh.
import { duo } from '../../tools/duo.mjs'; let bad = 0; const ok = (c, m) => { console.log(c ? '  ok  ' : '  FAIL', m); if (!c) bad++; };
await duo('scrapball', async ({ host, guest, shot, wait }) => {
  await host.evaluate(() => { __game.skipTo(2, 5); }); for (let i = 0; i < 20 && (await host.evaluate(() => __game.state().phase)) !== 'lose'; i++) { await wait(500); await host.evaluate(() => __game.end(false)); } await guest.waitForFunction(() => { const e = document.querySelector('#screen'); return e && !e.hidden && e.innerHTML; }, null, { timeout: 8000 });
  await guest.reload(); await guest.waitForFunction(() => window.__net?.connected && !document.getElementById('lobby'), null, { timeout: 20000 }); await wait(2500); await shot('endrefresh');
  const n = await guest.evaluate(() => { const e = document.querySelector('#screen'); return e.hidden ? 0 : e.querySelectorAll('button').length; }); ok(n >= 2, `refreshed guest has the end buttons (${n})`);
  for (const p of [host, guest]) await p.evaluate(() => { const b = document.querySelector('#screen button'), r = b.getBoundingClientRect(); for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) b.dispatchEvent(new (t.startsWith('p') ? PointerEvent : MouseEvent)(t, { bubbles: true, clientX: r.x + 5, clientY: r.y + 5 })); });
  await guest.waitForFunction(() => /play|room|intro/.test(__game.state()?.phase), null, { timeout: 8000 }).catch(() => {}); ok(!/lose/.test((await guest.evaluate(() => __game.state())).phase), 'both pressed, the run goes on');
  await host.evaluate(() => { __game.core.S.hearts = 2; __game.core.save(); }); const h = await host.evaluate(() => JSON.parse(localStorage['duoRun-scrapball']).data.hearts); ok(h === 2, 'saved hearts are the hearts you have: ' + h);
}, { max: 55 }); process.exitCode ||= bad ? 1 : 0;
