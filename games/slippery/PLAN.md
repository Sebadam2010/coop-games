# Slippery: plan

Two people, one wet bar of soap each, first person: from the shower to the cell. Huge show-offs have a bet that the soap will be dropped. Slapstick only: nothing sexual and no threat of it, no joke about anyone's race; everybody decently covered.
**State: a TEST, one route (shower, corridor, gate, stairs, ladder, top floor, cell). Only bots have played it. No more levels before the owner's verdict.** Question for them: is the tenth drop still funny?

## How it plays
- W A S D walk, SHIFT run, mouse looks. LEFT MOUSE: squeeze; catch; pick up; hold on the gate. RIGHT MOUSE: throw (to the brother when you look at him, a soft hand-over when he is near). V calm camera.
- The soap slides in the palms when the hands are jolted: stairs, puddles, running, turning fast, bumping into things or the brother, pranks. Walking on dry floor needs no squeezing. Squeezing holds it, but the pressure (ring round the dot) grows: 1.35 s on Normal, then it shoots out.
- When it gets away it always hops up first; up to three hops on the fingers, each one a chance to CLICK.
- On the floor it is a real rigid body: slides, tumbles downstairs. Grabbing it while it is fast sends it off again; walking into it kicks it; RUNNING over it throws you on your back and your own soap in the air.
- Gate and ladder need empty hands, so one holds both. From above you can jump down again.
- Crew: creep while neither of you looks, freeze in a flexing pose when seen. Behind you they giggle 1.5 to 2.4 s, then tickle or clap. A soap on the floor: football, body always between you and the soap; one left, one right, or wait for him to show off. A sliding soap trips them for 6 s (costs a drop).
- Every drop makes the soap smaller and slipperier. Over the bet (12 / 8 / 5 / 3 drops) the crew wins, but the walk always goes on.

## Files
Pure, run in node: `course.js` boxes and places, `move.js` one walker, `hold.js` soap in the hands and the levels, `phys.js` loose soap (Rapier), `crew.js`, `play.js` one PC's side and all messages, `bot.js`.
Picture: `pose.js` 13 points for every body, `look.js` puts all on the screen, `arm3d.js` hand with 16 joints (copied from One Hand Each), `world3d.js`, `sfx.js` (all sounds calculated), `pics.js`, `main.js`.

## The line between two houses
- Own body and hands at once. Who holds a soap owns it; who loses it owns it on the floor; thrown to the brother it is HIS from the moment it leaves the hand and is aimed again at where he really is, so a catch is never argued about. Numbers `n` decide when both grab: higher wins, same number player 0.
- The thrower sees the flight stretched by the delay, so nothing jumps back.
- The host runs the crew. Each PC decides by its own screen whether it sees a crew man and freezes him there at once.
- After a refresh the other PC hands everything back (`full`, `restore`).

## Tests
`feel.mjs` (numbers of the soap: what is safe, what is not, hops, slides, passes at 0 / 80 / 250 ms, both grabbing), `sim.mjs run <lag> <n> <level> <skill>` (bots, whole way), `sim.mjs trace <lag> <seed> <level>`. Pages: `test.mjs keys | flow | refresh | look | cards | thumb [lag] [level]`.
Trap: never cut a page test off with a `timeout` that also counts the wait for the browser slot; it looks like a crash.

## If they like it (not built)
Canteen, yard, laundry, guards' corridor; guard with a handshake and a pat-down; bubbles; crew blocking the way; laundry day, the warden's inspection, two soaps carved into a key.
