# Spot Your Brother   versus for two
One hides among 44 people on a plaza and does 4 pranks in 90 s (statue, punch, balloon, cake). The other one stands on the balcony: look closer, bell, 3 nets. Roles swap, 4 or 6 rounds. Same rounds won: more pranks win.

- `rules.js` the crowd, one round (`Round`), the match. One walker for everybody. `bots.js` bots. `crowd.js` 45 figures in about 12 instanced meshes. `world.js` plaza, the four things, cannon, net. `main.js` views, network, replay. `cards.js` pictures.
- The PC of the one who hides runs the round and streams the same four numbers for all 45; the hunter's page is never told who it is before the round is over (`test.mjs` checks that). The hunter's own screen decides who is under the net.
- Click to walk, not WASD: the same code moves him and the crowd. SPACE = the crowd's own routine takes over.
- What the hunter can know: a thing shakes for 1.3 s (people in the crowd bump it too, but shorter), who stood there 5 s before it went off, the bell (who waves late or not at all), the witness (after prank 1 and 3: 30, then 20 people left).
- What the hidden one can know: the yellow circle is where his brother looks with the binoculars.
- A refresh or a lost line: the round starts again, the match goes on.

Critic (one separate run): 5.5 as first written, 7.5 to 8 with witness, late effect of a prank, a bell, click to walk. Kept from the owner's brief against the critic: 90 s, 3 nets, 4 pranks.

Tests: `checks.txt`. `sim.mjs`: is a careful Sneak hidden by how he moves? `sim-bots.mjs`: who wins. Tools: `sim-why.mjs` (which sign of movement gives him away), `sim-leak.mjs` (which of the hunter's four ways of knowing decides), `test.mjs look` (pictures).

Open: nobody has played it. Ask: score, is the shaking too easy or too hard to see, who wins more. Levers: `PRANK`, `FUSE`, the bumps in `idle`, `clue`. Ideas after a good score: a second place, a handicap for the one in the lead, a false prank to bluff.
