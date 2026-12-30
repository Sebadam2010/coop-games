# Leave It!: plan

**The game.** One picks a target, the other kicks the ball, both decide keep or risk. Every hit makes the prize on the van bigger; prizes kept stand in your house for good. The host runs `core.js`; `house.js` is the physics (also in the workers and in node), `maps.js` the building, `main.js` the page, `scene.js` the 3D things.

**Played by the owners (the small first house):** "Everything was cluttered so it was hard to hit exactly what you wanted", and "the same setup always started": same start, same allowed targets.

## Done
1. Every van: other furniture on other places (`arrange()` in `house.js`: 7 to 10 things, a gap wider than the ball around each), the ball starts anywhere, a random brother picks first. At least 4 targets always count. SHIFT while aiming = five times finer.

## Next, one at a time, best first
2. Spin on the ball (the physics know it already: `Sim.kick(a, p, spin)`, `trace(..., spin)`) together with named, scored trick shots.
3. New kinds of balls. 4. A second house (`MAPS` is ready for more than one). 5. Shorter waiting between shots.

Open: nobody has played step 1 yet. An empty house has 3 to 8 reachable targets per start (5 to 6 on average).

## Test
`node check.mjs` (rules, saves, rooms), `node sim.mjs med 1 45` (whole evenings by bots), `node games/leave-it/test.mjs smoke | extras | flow` from the main folder (two real pages, pictures in `shots/`).
