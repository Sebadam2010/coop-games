# Send It! (parkour for two)
Live as a first try: picture lesson, free run in the schoolyard (20 tricks to collect), and four modes (keys 1 to 4 in the free run). The owner asked for all four at once; no score yet.

## Files
- `physics.js` the runner (no DOM; its head says what is honest physics and what is planned), `body.js` skeleton, `tricks.js` names, points, combo, how-to texts, `rules.js` lesson and shared score, `online.js` the line (`age(H)` = how old the shown brother is; `late` has another clock's zero, never use it as a delay), `pilot.js` a pretend person.
- `place.js` places as data: yard, playground (a ring of 40 m with tunnels), roofs(seed, team) built from hand-made pieces. `scene.js` yard, playground, camera. `city.js` roofs and pool.
- `modes.js` hub (its head explains a mode), `mode-roof|race|tag|horse.js` rules, `views.js` their words, pictures and sounds. `main.js` page, keys, sounds; `pics.js` drawings.

## The modes
- Rooftop run (team): one chain for both, two gates (each runs over his own colour), two high walls (SPACE at the wall = help, the other SPACE = goes up, then kneels and pulls), dive into the pool. Stars: both in, chain of 30, 5 times together. A fall into the street: back on the roof, or on the brother's if he is further.
- Race: same roofs without the team pieces, two wins, each PC measures its own time, slipstream for the one behind, .5 s head start per lost race.
- Tag: clock counts up, one chase each. The PC of the one who runs away judges the touch, with the chaser moved forward by the delay. The chaser gets faster all the time.
- Copy me (HORSE with S-E-N-D): setter runs freely, ENTER starts his line of 1, 2, then 3 tricks; two tries; small tricks (hurdle, climb, roll...) count for nobody.

## Test
- `checks.txt` runs at release. Two pages per mode: `modes-test.mjs roof|race|tag|horse`. Without a browser: `modes-check.mjs rules|team|tag`, `dev/roofsim.mjs good|beginner [seed]` (where people fall off).
- Looks: `dev/film.mjs`, `dev/pool.mjs` (wall and dive), `dev/slow.mjs` and `dev/odd.mjs` (limbs in boxes).

## Open
- Nobody has played or heard it: feel of SPACE, speed, sounds, camera; how long a chase lasts between people (simulated 3 to 99 s, middle about 20).
- The bars over the wide street are the hardest way (most falls of simulated people).
- Rare single pictures where an arm or foot is in a box.
- Next: the owner's scores. Improve the best mode, drop what is not fun.
