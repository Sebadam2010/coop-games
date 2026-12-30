# Leave It!: plan

**The game.** One picks a target, the other kicks the ball, both decide keep or risk. Every hit makes the prize on the van bigger; prizes kept stand in your house for good. The host runs `core.js`; `house.js` is the physics (also in the workers and in node), `maps.js` the building, `main.js` the page, `scene.js` the 3D things.

**Played by the owners:** the first house was "cluttered so it was hard to hit exactly what you wanted", with "the same setup" every time. After step 1: vote MAYBE, "Too easy". (The line showed a straight hit completely, so a patient player never missed.)

## Done
1. Every van: other furniture on other places (`arrange()`), the ball starts anywhere. SHIFT while aiming = five times finer.
2. Harder through skill:
   - The dealer asks for touches: 0, 1 or 2 things (walls, ceiling, furniture; never the floor) before the target. `needFor()` in `rules.js`; it rises inside a van and from van to van, and drops only when the room cannot give two targets. `Sim.touches()` counts.
   - Hit without them = TOO STRAIGHT: you keep what you have, the van goes. No loss, so it is never worth more than KEEP.
   - One touch more than asked = one prize extra.
   - The line shows the way up to the last touch that is asked, then a short piece (`sight()`), shorter from van to van.
   - Spin with the mouse wheel or arrow keys while aiming. Ten named tricks (`Sim.trick()`, `TRICK`), kept in the house as the trick book (end screen).

## Numbers (bots that see the line exactly and guess the rest about 5 degrees wrong)
Straight 9 of 10 hit, one touch about 7 of 10, two about 6 or 7 of 10. Worked out from that, evenings won: Relaxed about 8 to 9 of 10, Normal about half, Nasty about 3 of 10. No person has confirmed this yet; if it feels wrong, change `from`, `rise`, `step` and `see` in `MODE`.

## Next, one at a time, best first
3. The picker puts one bounce board in the house before each kick, so both have a job every turn (idea of the critic; first check that it does not make everything easy again). 4. New kinds of balls. 5. A second house (`MAPS`). 6. Shorter waiting between shots.

## Test
`node tools/run.mjs games/leave-it/check.mjs` (rules, saves, rooms, touches, tricks), `... sim.mjs low 1 290` (whole evenings by bots), `node games/leave-it/test.mjs smoke | extras | flow | spin` from the main folder (two real pages, pictures in `shots/`).
