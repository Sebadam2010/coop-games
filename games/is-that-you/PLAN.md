# Is That You?   co-op horror for two
One brother stands in a lift (dark corridor, slow doors), the other watches four old cameras of the same corridor. **Both see the same: a person, let them in. Something is different: not a person, close the doors.** Nine floors, about 10 minutes, they swap after five.

- `rules.js` plan of a night, the 12 kinds of difference (KINDS), what each one sees (`sees`), points. `stop.js` one stop: walking, doors, yellow line, the one behind you. `main.js` views, network, results. `world.js` building and guard room (all made in code). `people.js` figures, coats, things in the hand, walks. `sound.js` echo, distance, softer setting. `cards.js` lesson.
- The PC of the one in the lift plays the stop and sends it to the other; the host keeps the night (`S`) and saves it after every step. A refresh of the lift starts the stop again, a refresh of the cameras just joins in.
- Safe rule: start closing while it is behind the yellow line (6 m) and it never gets in; later it always does. People and things react the same to closing doors, so closing is no test.
- An independent critic: 7 as first written, 8 with four changes, all made: details only bit by bit (dark, distance, differences that begin in mid-walk), shutting out a person costs as much, the guard needs light and goes blind for it, the walk of the brother at the end was cut.
- Things that make it different every time: seed, coat, hand, head, walk, 12 differences without repeats, one stop with nobody, two at once at the end.

Tests: `checks.txt`. Pictures of chosen moments: `node games/is-that-you/dev/tour.mjs`; figures in the game's light: `dev/look.mjs`; lesson pictures: `dev/pics.mjs`. Raw figures are in `assets/_raw/ity` (not published); `dev/models.mjs`, `dev/sounds.mjs` made them.

Owner: voted yes, "Interesting game for sure. Keep going and iterating". Open: score out of 10, how scary, too easy to describe?

**Nights** (`S.night`, `NIGHTS`): the end of a night leads to the next one; the host can pick a reached night on the first card, `?night=2` in the address starts there. 1 hospital: what they look like. 2 hotel: what they DO (`acts`, kinds wave, turn, shake, halt, order), pairs, 10% faster. Colours and light per building: `SKIN` / `HOTEL` in `world.js`. The jammed doors (`watch.js`, once a night from night 2): the thing comes closer only while the right camera is not on it; the cameras fail now and then, and only the ear of the one in the lift knows where it is (left, right, behind). `sim-watch.mjs`: talking wins, guessing loses. Pictures: `dev/tour3.mjs`. Next, chosen with a critic: night 3, a flooded cellar (`setStyle("cellar")` exists), where one of the passengers may be false. Pictures of night 2: `dev/tour2.mjs`.
Next round of figures: Blender 5.2 is on this PC and runs without a window (blinking, a jaw that opens too far, baked shadows).
