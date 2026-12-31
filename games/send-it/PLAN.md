# Send It! (parkour for two)
Live: picture lesson, free run in the schoolyard, four modes (keys 1 to 4 in the free run), slide, cartwheel and palm spin, four levels of difficulty. On the site it has a YES, with the note that it has a lot of potential, that the movement needs some polish, and maybe more variety of moves.

## Files
- `physics.js` the runner (no DOM; its head says what is honest physics and what is planned), `body.js` skeleton, `tricks.js` names, points, combo, how-to texts, `rules.js` lesson and shared score, `online.js` the line (`age(H)` = how old the shown brother is; `late` has another clock's zero, never use it as a delay), `pilot.js` a pretend person.
- `place.js` places as data: yard, playground (a ring of 40 m with tunnels), roofs(seed, team) built from hand-made pieces. `scene.js` yard, playground, camera. `city.js` roofs and pool.
- `modes.js` hub (its head explains a mode), `mode-roof|race|tag|horse.js` rules, `views.js` their words, pictures and sounds. `main.js` page, keys, sounds; `pics.js` drawings.

## The levels: Easy, Medium, Hard, Insane (same names as in Double Bounce)
- Each brother has his own (`s.lv`), chosen in the free run (L) or on the card before a round and between two (keys 1 to 4). `ladder.js` holds everything: the lists (`DARES`, 53 tricks and lines), what a trick adds (`cost`), the level of any line (`levelOf`), and `Doer`, who does exactly one line: with human errors he measures it, without errors he is WATCH IT (V) in the game.
- Measured, landed at the first go by simulated beginner / middle / good: Easy 82/94/98 %, Medium 60/94/97, Hard 46/81/95, Insane 16/57/92. A new trick or line goes in only if `ladder-check.mjs` passes (`dev/hard.mjs` measures candidates, `dev/reach.mjs` lists what the keys can do at all).
- Free run: a list per level. Copy me: you must show something of your level or harder; one more try for every step your brother's level is above yours. Rooftop run: dares of your own level (3 each = third star), roofs of the easier of the two levels. Race: roofs of the easier level, the higher level starts 1 s later per step. Tag: none, it asks for no tricks.
- Roofs per level (`roofs(seed, team, lv)`): room after a landing (9, 7.6, 7, 6.6 m) is what makes them hard; wider gaps alone did not.
- Double flips: any flight over 1.04 s (off the high block, big drops, pool): body open = one turn, key held = two. ↑ already counts during the take-off.
- Records per level in `s.rec` (roof stars, best race time, wins in Copy me). Saves without `lv` / `rec` play as Easy.

## Movement and moves (31 December, after the note "polish the movement, more variety")
- `dev/feel.mjs` measures what the hands feel: 4 m/s after .37 s, the other way round in .6 s, lane change .5 s, a fall costs 1.7 s, almost every move keeps its speed. Before: .57, .95, .65, 2.35.
- Key A (hands): cartwheel on free ground (`cart`: a vault whose box is the ground), palm spin on a box. Slide: SPACE before anything `low` (a beam in the yard and on the roofs, the wall at 83 m in the near lane). Behind that wall the yard goes on to 113 m.
- New roofs piece `pipes` (a beam): four of five pieces are drawn for each run.

## The modes
- Rooftop run (team): one chain for both, two gates (each runs over his own colour), two high walls (SPACE at the wall = help, the other SPACE = goes up, then kneels and pulls), dive into the pool. Stars: both in, chain of 30, 3 dares each. The same trick together still adds to the chain. A fall into the street: back on the roof, or on the brother's if he is further.
- Race: same roofs without the team pieces, two wins, each PC measures its own time, slipstream for the one behind, .5 s head start per lost race.
- Tag: clock counts up, one chase each; free for 90 s = got away. The PC of the one who runs away judges the touch, with the chaser moved forward by the delay. The chaser gets faster all the time.
- Copy me (HORSE with S-E-N-D): setter runs freely, ENTER starts his line of 1, 2, then 3 tricks; two tries or more; small tricks (hurdle, climb, roll...) count for nobody.

## Test
- `checks.txt` runs at release. Two pages per mode: `modes-test.mjs roof|race|tag|horse|levels`. Without a browser: `modes-check.mjs rules|team|tag`, `dev/roofsim.mjs good|beginner [seed or 0] [level]` (where people fall off).
- Looks: `dev/film.mjs`, `dev/pool.mjs` (wall and dive), `dev/slow.mjs` and `dev/odd.mjs` (limbs in boxes).

- Bugs: `dev/hunt.mjs [runs] [kind]` (messy fingers in every place: snapping limbs, lost keys, bodies in boxes, with an example each), `dev/late.mjs` (the brother over a bad line), `dev/play.mjs` (two pages, real keys, all modes).
- The body that is shown is `r.shown` (`Calm` in `body.js` takes up jumps between moves); physics uses `r.body`. ↑ ↓ and SPACE pressed in the middle of a move are kept for a moment (`updown`, `pend`).

- `turn-check.mjs [lag] [folder]`: Copy me on two pages, every text about who is up against the real state. Found on 31 December: a second ENTER on the start card began the line (now `m.hush`), a miss and the fall after it cost two tries (now attempts are numbered, `m.a`), texts meant for the other one. The one who waits is told what the brother REALLY does (runs, stands, looks at an example, is away) and what comes next.

- Second round, 31 December: a press in the middle of a move is kept up to 0.65 s if something to jump is in reach (`dev/press.mjs`: ignored presses 85 of 178 before, 34 of 155 after); an edge missed by a hair is a stumble (`stumble`, keeps his feet, ends the combo), not a fall. New moves: big bounce (`tramp`), underbar (`under`: a box with `under`), wall spin (`wallspin`: A at a painted wall). New places: yard from x 113 to 163, on the roofs the blocks `bounce` (one in every run) and `bars`. Pictures: `dev/look2.mjs`.

## Open
- Nobody has played or heard it: feel of SPACE, speed, sounds, camera; how long a chase lasts between people (simulated 3 to 99 s, middle about 20).
- Nobody has tried the levels: is Easy friendly, are the double twists on Insane possible for real fingers (two quick taps of ↑)?
- The bars over the wide street are the hardest way.
- Rare single pictures where an arm or foot is in a box.
- Next: the owner's scores; polish of the movement and new moves (their note). Improve the best mode, drop what is not fun.
