# Send It! (parkour for two)
First try. One schoolyard (84 m, both directions, 3 lanes), 20 tricks to collect, combos, +50 each for the same trick together. No modes yet.

## Files
- `physics.js` the runner (no DOM; its head says what is honest physics and what is planned), `body.js` skeleton, `place.js` obstacles as data, `tricks.js` names, points, combo and how-to texts, `rules.js` lesson and shared score, `online.js` the line, `modes.js` where modes plug in (empty, its head explains how).
- `main.js` page, keys, sounds; `look.js` the brothers; `scene.js` yard and camera; `pics.js` drawings; `pilot.js` a pretend person.

## How it plays
Arrows run, SPACE at the bright line, hold S forward / D backward / F sideways, up / down lane or (in the air) twist. SPACE can come up to .55 s early: he takes off at the right spot, the timing only sets the quality. The same trick counts full once per combo, half the second time. A fall halves the running combo.

## Test
- `checks.txt` runs at release: people (30 beginners, 30 good), keys (mashing must not pay), 200 wild runs, rules, two pages at 150 ms with the whole lesson.
- Looks: `node dev/film.mjs "out=a kong dash | out=b wallrun:.9:2"` makes strips in `shots/`; names in `dev/sets.mjs`.
- Limbs in boxes or off their place: `dev/slow.mjs` (all speeds), `dev/odd.mjs good|beginner` (rare moments).

## Open
- Nobody has played it: feel of SPACE, speed, sounds and camera are judged from numbers and pictures only.
- Rare single pictures where an arm or foot is in a box (edge hang on the red crate, turning at the end wall while changing lane).
- Next, after the owner's choice: rooftop run together, race, tag or HORSE. One, done well. Let the critic score it first.
