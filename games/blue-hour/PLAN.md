# Blue Hour: plan
A jazz duel for two in a small bar: drums and saxophone against a pianist who smiles and never waits his turn. Working name.

## State
- The first duel is complete: 90 s, two instruments, four levels, the bar, the street, the pianist with his Japanese voice. Only bots have played it and **nobody has heard it**: the sound was only measured.
- Then it stops: two more bosses only after the owner's verdict. Idea that waits with them: other solos every evening (now the notes are the same each time).

## How it plays
- 12 rounds of 4 bars (`song.js`). Bars 1-2 he calls. Bars 3-4 one of you answers, sax and drums in turn. Then four bars for both, and one last hit together.
- **Groove**: the one who does not solo plays the groove for all four bars. It lights lamps (0..4). Every solo note needs 0..4 lamps (`need`), 45 to 60 % are open without any; the others stay grey and cannot be played. Opened at least 1.15 s ahead (`LOCK`), decided on the soloist's PC.
- **His call** comes with the keys of the answer, at the same places two bars earlier. Playing along is free, sounds soft, and takes a third off what he gains.
- **Red bar**: he does not wait his turn, at the start of a solo. Both SPACE. Both = every note left opens and this solo counts a third more. One = he plays over you for 1.3 s (`OVER`). None = the whole solo is his. Much too early counts as missed.
- The last bar of a solo is decided only when the solo starts (`due`), so the whole groove before it counts. Every lit lamp also makes the solo count more.
- Someone drops out or refreshes: the round stops and starts again from its beginning with the score it began with (`snap`, `rewind`).
- The groove player sees the brother's solo in a strip at the right: grey rings get their colour when his groove opens them.
- Who leads is pushed harder (`push` in duel.js), so it stays a fight.
- **The room**: one bar. His calls pull it to him, solo notes pull it back. Over the middle at the end = won. Lost: again from the middle of the song.
- **The joke**: his subtitles are far too polite (`en` in lines.js) until you have won; then the end card shows what he really said (`real`) and plays it again.

## Music
- ElevenLabs Music, nine takes at 150 bpm (raw in `_blue-raw` beside the repository, with the plans). All keep the tempo; beat 1 is always 46 ms after the bar. `dev/arr.mjs` is the arrangement: which two bars of which take come where. `dev/cutsong.mjs` cuts it, `dev/fit.mjs` measures every hit to `songs/duel/hits.js`, `song.js` thins them out by level. The saxophone riff is moved up three half tones to fit D minor.
- Your track is open while you play well. Notes the groove has not opened are heard only as a breath. The brother's notes are known ahead, so his good notes are in time on your PC and only his mistakes come late.

## Picture
`view.js` chooses the shot by the bar of the song and moves everything; the one who matters stands beside the notes (`OFF`). `bar.js` room, lamps, glasses (springs, `wave()` pushes all that is loose), `piano.js`, `street.js` (start page and the end, blue when you have won), `band.js` people, `people.js` rigs and faces. `dev/cast.mjs` makes the people (`mdl/`) out of the figures of Is That You: invented faces, no real person. `dev/try/`: stills, e.g. `node games/blue-hour/dev/try/snap.mjs view.html "s=18&shot=sax&l=4" out`.

## Where things come from
- Music, sounds and the three voices (designed from a written description, no real person): ElevenLabs, owner's account, `dev/music.mjs`, `dev/people.mjs`, `dev/snd.sh`. Instruments, room, street, surfaces: made in code here. Nothing else from outside.

## Files
`duel.js` rules (host, pure) | `song.js` rounds and notes | `judge.js`, `clock.js`, `tracks.js`, `calib.js` from From The Top, changed: shut notes, half open gates | `lane.js` rolling notes | `view.js` picture | `sfx.js`, `lines.js` voices and room | `main.js` page and messages | `bot.js` for tests.

## Tests (`checks.txt`)
`test-rules.mjs` notes, lamps, clock, whole duels with good to hopeless bots at 80 and 250 ms (`tune` prints levels). `test-audio.mjs` record against notes (needs ffmpeg). `test.mjs keys|cut|duel|refresh <lag>` two pages.
