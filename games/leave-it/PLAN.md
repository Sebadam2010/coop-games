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

3. Harder where it was still easy, less waiting, called shots:
   - Measured before: 156 of 158 straight hits came good, more than half of all kicks asked for no touch, and a pair with a few prizes at home won 8 of 9 evenings on Normal, because an own big prize started with easy kicks. Now `needFor()` also rises with the prize on the van (`climb`), up to 3 touches.
   - No KEEP or RISK question while a free prize is smaller than the trampoline (`ASK` in `core.js`; the KEEP button stays). A sure miss runs four times as fast once the nearest moment is over.
   - Called shot: after the target the picker clicks one or two things the ball must touch first (`S.via`, worth in `S.vp`, from `calls()`): +1 prize, +2 when no imagined kick went that way, not possible when it nearly happens by itself. Hit without them = you keep it, the van goes. The five longest (metres the ball travelled) stay in the house (`house.shots`, `record()`), shown at the start and the end of an evening.

## Numbers (bots that see the line and guess the rest about 3 to 6 degrees wrong, a house with four prizes, called shots used)
Normal: 21 of 42 evenings won. Nasty: 6 of 19. Relaxed: 6 of 6 (measured before the last change of Normal, its own numbers are the same). One touch about 7 to 8 of 10, two about 5 of 10, called shots about 6 of 10. An evening is about 8 minutes for bots. No person has played it. `from` for Normal is touchy: .7 gives 19 of 25, .9 gives half.

## Ideas that were turned down
Special balls with a book of 40 boxes and unlocking: a critic gave it 5 of 10 (a chore list, and variety comes last). Called shots were the critic's own proposal; they had no second score.

## Next, one at a time, after their score
4. A heavy iron ball that shoves furniture, from the start, no unlocking. 5. Replay of the longest called shot (the physics is exact, so the kick is enough to store). 6. A second house (`MAPS`).

## Test
`node tools/run.mjs games/leave-it/check.mjs` (rules, saves, rooms, touches, tricks), `... sim.mjs low 1 110 normal` (whole evenings by bots; `HOUSE=file` keeps the house between runs), `node games/leave-it/test.mjs smoke | extras | flow | spin | called` from the main folder (two real pages, pictures in `shots/`).
