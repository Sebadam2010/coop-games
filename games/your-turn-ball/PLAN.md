# Your Turn, Ball: plan

Golf for two in a village: one hits, the other one IS the ball (floppy man in a golf ball helmet). Built 31 December from the ideas list (paper scores 8.0 and 7.5). First try; nobody has played it by hand yet.

## How it plays
- Hitter: pull back with the mouse, let go. Wheel: higher or lower. W: look ahead. 1 / 2: put ONE trampoline or fan down before the hit.
- Ball: while his brother aims he points at a place in the village and both see the pin. In the air: point with the mouse. Hold = ball up (small, fast, rolls, thrown farther), let go = glide (steers, brakes). SPACE = one kick to where he points; every new thing hit gives it back. What glows can be reached with one kick, the kick goes there exactly.
- Together: swap after every hit. Par 2 on each hole, 1 hit = three stars. R starts the hole again. The best flight from the tee runs along as a ghost; the result shows the last flight again.
- Against each other: three holes, one flight each, the other one first puts a goose or a fan in the way. Closer wins the hole.

## Files
`village.js` houses, hills, things of the three holes (`to` = where a thing throws, `T` = seconds). `flight.js` the flight, pure and exact. `rules.js` host rules. `man.js` the floppy man. `view.js` looks. `bot.js` test players. `main.js` input, network, camera, sound.
The ball's own PC works out the flight and sends 30 pictures a second; the hitter's page follows about 0.1 s plus the delay behind.

## Tests
`sim.mjs flight` = is steering skill; `sim.mjs holes` = hits against par; `sim.mjs line <hole>` = what can be reached from each thing (use it after moving anything). `test.mjs flow | duel | smooth | flight <hole> | thumb`, `LAG=250` for a long delay.
Flight test, 30 flights a hole with the same hits (nobody steers / clumsy / average / good bot): things hit 0.9 / 1.0 / 2.6 / 6.5, metres left to the flag 77 / 71 / 40 / 0.

## Open
- Does it feel as good as the numbers say? The brothers decide. A perfect player always gets a hole in one: if it is too easy, make the glow need more exact pointing (`look4` in main.js) or give fewer things. The ring to point at already shrinks with every thing hit.
- No daily hole, no trick flight mode, one village.
