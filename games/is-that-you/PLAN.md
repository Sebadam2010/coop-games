# Is That You?   co-op horror for two
One brother stands in a lift (dark corridor, slow doors), the other watches four old cameras of the same corridor. **Both see the same: a person, let them in. Something is different: not a person, close the doors.** Nine floors, about 10 minutes, they swap after five.

- `rules.js` plan of a night, the 12 kinds of difference (KINDS), what each one sees (`sees`), points. `stop.js` one stop: walking, doors, yellow line, the one behind you. `main.js` views, network, results. `world.js` building and guard room (all made in code). `people.js` figures, coats, things in the hand, walks. `sound.js` echo, distance, softer setting. `cards.js` lesson.
- The PC of the one in the lift plays the stop and sends it to the other; the host keeps the night (`S`) and saves it after every step. A refresh of the lift starts the stop again, a refresh of the cameras just joins in.
- Safe rule: start closing while it is behind the yellow line (6 m) and it never gets in; later it always does. People and things react the same to closing doors, so closing is no test.
- An independent critic: 7 as first written, 8 with four changes, all made: details only bit by bit (dark, distance, differences that begin in mid-walk), shutting out a person costs as much, the guard needs light and goes blind for it, the walk of the brother at the end was cut.
- Things that make it different every time: seed, coat, hand, head, walk, 12 differences without repeats, one stop with nobody, two at once at the end.

Tests: `checks.txt`. Pictures of chosen moments: `node games/is-that-you/dev/tour.mjs`; figures in the game's light: `dev/look.mjs`; lesson pictures: `dev/pics.mjs`. Raw figures are in `assets/_raw/ity` (not published); `dev/models.mjs`, `dev/sounds.mjs` made them.

Open: nobody has played it with two people yet. Ask: score out of 10, how scary, too easy to describe? Then perhaps more nights, another building, the brother's own walk to the lift, more figures.

Known: the shared `kit/net.js` can leave a returning host with one channel only (it answers pings but is not connected, so the guest never dials again). `main.js` hangs up after 3 s and the guest calls anew; about 1 in 3 comebacks needed it. The same could hit other games; the real fix belongs in the kit.
Next round of figures: Blender 5.2 is on this PC and runs without a window (blinking, a jaw that opens too far, baked shadows).
