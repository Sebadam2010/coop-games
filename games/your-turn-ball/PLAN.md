# Your Turn, Ball: plan

Golf for two: one hits, the other one IS the ball. The owner's word on the first version: YES, good, but too easy; better models and physics, harder and more interesting holes. This is version 2 (31 December). Nobody has played version 2 by hand yet.

## How it plays
- Hitter: pull back with the mouse, let go. Wheel: higher or lower. W: look ahead. 1 / 2: one trampoline or fan before the hit. In the flight: one gust of wind (click; a new one after every third thing hit), fires the cannon (pull back), turns the crane and changes the speed of the big wheel (A D).
- Ball: hold = ball up (small, fast, rolls, skips over water), let go = glide. SPACE = a kick; every new thing hit gives it back. A glowing thing under the pointer: the kick goes there exactly. In the cannon he turns the barrel, on the hook or in a cabin SPACE lets go.
- Swap after every hit. 1 hit = 3 stars, par = 2. Water and too far away cost a hit. What is broken or knocked over stays so until R. R again, N skip, M menu: held for a moment.
- Levels: Easy, Normal, Hard, Insane (`HARD` in flight.js): size of the glow and the hole, dotted line, wind, speed of moving things; on Insane everything breaks after one hit. Records per level.
- Against each other: three holes, one flight each, the other one puts a goose or fan in the way first.

## The nine holes
Village: high street, bus, walled garden with cannon. Harbour: skipping stone, storm deck (rolling ship, always back to the start), crane. Fair at night: balloons (pop once), big wheel, clown (mouth opens and shuts). All rated 8 or more by a critic after changes.

## Files
`lands.js` which land is on. `village.js harbour.js fair.js` places, things and holes (`to` = where a thing throws, `T` = seconds, `mv(t)` = its way). `flight.js` the flight, pure and exact. `rules.js` host rules. `man.js` floppy man, `sculpt.js` his smooth body. `scenery.js` ground, houses, trees. `things.js` everything he can hit and the loose things. `tex.js` surfaces. `view.js` sky, water, grass, flag. `bot.js` test players. `main.js` input, network, camera, sound.
The ball's own PC works out the flight and sends 30 pictures a second. The clock of the moving things goes with the hit, so what the hitter sees is what counts.

## Tests
`sim.mjs holes 0,3 0,2` = hits per hole for three bots (holes and levels from 0); `sim.mjs check` fails if a hole cannot be done or the good bot always gets a later one in one. `trace.mjs 5 mid 4` = what happens in single flights.
`test.mjs flow | help | duel | smooth` two real pages (LAG=250 too). `look 0,1`, `man`, `thumb` = pictures in shots/.

## A judge's word (31 December, before the last fixes)
Looks 8, physics 7, holes 8, clarity 6, reason to come back 6. Its eight points are fixed (skip and menu, more for the hitter, arc on the wheel, steeper hits, title out of the way, camera beside houses, no hidden timers, the gust cannot spoil a kick).

## Open
- Scores of the owner for version 2. Then perhaps: a hole that is new every day, a trick flight (most things hit).
