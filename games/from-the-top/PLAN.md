# From The Top: plan
Two players in a big band. Notes roll towards you, D F J K. The conductor hears mistakes, walks over, stares, leaves calmly and throws something. Working name.

## State
- One song of 60 s, drums and trumpet, four levels each, bots Dennis (trombone) and Walter (bass), the stare, the throw, the riff, one "Who was that?" stop, a last throw at both. Realistic conductor, band and hall.
- Only bots have played it and **nobody has heard it**: the sound was only measured.
- No second song before the owner's verdict.

## How it plays
- Hit the note on the line. Long trumpet notes: hold. Wrong key or a press without a note makes a wrong note that both hear. A missed note closes your track on both PCs until your next good press.
- **His temper** (one bar per player): wrong notes raise it, good ones lower it slowly. Over .42, or after 2.5 to 3.5 quiet bars, he walks over to the worse one. While he stares it rises by itself (8 to 14 s to full, by level). Full: he walks off calmly and throws, always on the beat, announced at least 2 s ahead as a red bar in the notes. SPACE ducks. A hit: two beats out, a dent you can see and a duller sound for the rest of the song (a filter per dent). He also throws Walter's bass and Dennis's trombone; they go on playing without them. A good duck often hits Dennis or Walter.
- **The riff**: only while he stares at your brother. G gives you two bars of gold notes; 60 % of them pull him to you, else he stays and likes you less. While a riff runs the other one's temper cannot boil over. When it works he first throws something at Dennis or Walter, then comes to you.
- **The stop** before bar 25: fist, "Who was that?". Both pick a name. If Dennis or Walter did it, their name costs nothing. If one of you did it: his own name costs him one chair, blaming Dennis or Walter works half of the time, else two chairs. Different names: a chair each during the count-in. Then again from bar 17.
- From bar 38 he throws at both, on the last hit (`LAST` in `rules.js`), however well they played.
- PERFECT within 45 ms, notes in a row from 10 on, at 25 he nods once.
- At bar 4 Dennis always makes the first mistake, so that everybody sees what happens.

## Music
- Made with ElevenLabs Music (take C of six), asked for by form and tempo, split into tracks, cut on bar lines. Kept beside the repository in `_top-raw` with what each call cost. 160 bpm, swing, blues in C, 40 bars.
- The form was written first. The notes of the chart are those the band really plays: measured (`dev/fit.mjs` > `songs/riff/hits.js`), then thinned out by level in `song.js`. `test-audio.mjs` measures again in another way.
- Notes with `add` are not on the record: your press plays a slice of your own track.

- Drums (Easy from bar 9): the second snare of a bar is on J, or on K at the end of four bars. Same hit of the record, other finger.
- ElevenLabs credits for everything in this game: about 19,800 (six songs, tracks, effects, voice lines).

## People and hall
- No downloads and no Meshy: `dev/cast.mjs` turns the three figures the site already has (`games/is-that-you/mdl`) into the conductor, the brother, Dennis, Walter and two players behind (`mdl/*.glb`): new faces, hair, skin and clothes. The conductor is invented, not a likeness of anybody.
- `people.js` skeleton, real eyes, lids, brows, jaw, arms that reach | `hand.js` fingers | `props.js` instruments, chairs, stands | `hall.js` stage, seats, light | `figs.js` who sits and moves how | `view.js` the camera and him.
- Pictures: `dev/look.mjs`, `dev/look2.mjs a|b|c` (moments in the game), `dev/try/snap.mjs` (one figure; not published).

## No freezes
- `View.load()` runs behind the bar in the lobby: hall, both ways to share the instruments (`all`, `cast()` only shows and hides), everything in `THINGS`, every program for the buffer of the effects (`compileAsync`), textures, then two real pictures with everything in them. Whatever is added to the picture later must be in the scene there. `chart()` is made once per part and level.
- Words on the page are written only when they change (`put` in `main.js`), and letters on the sheet are little pictures that get scaled (`word`, `write` in `lane.js`). Writing the same words every frame, or letters in a new size every frame, stopped the picture once for 240 ms a few seconds into the song.
- In tests the page in the background gets a picture only once a second now and then; that is Chrome. Measure the one in front.
- Measured with two pages on one PC: before 2.2 and 2.6 s at the start of the song, after: nothing over 100 ms once the lobby is gone.

## Modules a second music game can copy
**Settled on 2 January 2027**: `clock.js`, `song.js` (its shape; the chart rules in it are for this song), `judge.js`, `tracks.js`, `calib.js`. Tested at 80 and 250 ms, but by bots only. Copy them, do not import them.
`clock.js` one song clock for two sound cards | `song.js` + `songs/<name>/` tempo, form, chart | `judge.js` presses to notes | `tracks.js` tracks, gates, slices, bent wrong notes | `calib.js` tap test | `dev/music.mjs`, `dev/listen.mjs`, `dev/cutsong.mjs`, `dev/fit.mjs` from a generated song to a chart.
Here only: `rules.js` the conductor (host, pure) | `lane.js` rolling sheet | `sfx.js` voice and crashes | `main.js` page and messages | `bot.js` for tests.

## Who decides what
- The host agrees on the moment when second 0 is heard (`S.t0`); each PC plays from its own sound card and judges only its own player and his ducks. The host runs `Band` and announces everything with its second of the song. If a player comes back, the section starts again.

## Tests (`checks.txt`)
`test-rules.mjs` chart, judge, clock with two sound cards, whole songs with good to hopeless bots at 80 and 250 ms. `test-audio.mjs` record against chart (needs ffmpeg). `test.mjs keys|song|refresh <lag>` two pages.
