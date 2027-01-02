# Blue Hour: plan
A jazz duel for two in a small bar: drums and saxophone against a pianist who smiles and never waits his turn. Working name.

## State
- Step 1: one duel of 90 s, both instruments, four levels, his red bars, grey figures. Only bots have played it and **nobody has heard it**: the sound was only measured.
- Two more bosses only after the owner's verdict.

## How it plays
- 12 rounds of 4 bars (`song.js`). Bars 1-2 he calls. Bars 3-4 one of you answers, sax and drums in turn. Then four bars for both, and one last hit together.
- **Groove**: the one who does not solo plays the groove for all four bars. It lights lamps (0..4). Every solo note needs 0..4 lamps (`need`), 45 to 60 % are open without any; the others stay grey and cannot be played. Opened at least 1.15 s ahead (`LOCK`), decided on the soloist's PC.
- **His call** comes with the keys of the answer. Playing along is free, sounds soft, and takes a third off what he gains.
- **Red bar**: he does not wait his turn. Both SPACE. Both = the room cheers and every note left opens; one or none = he plays over the rest of the solo.
- **The room**: one bar. His calls pull it to him, solo notes pull it back. Over the middle at the end = won. Lost: again from the middle of the song.

## Music
- ElevenLabs Music, nine takes at 150 bpm (raw in `_blue-raw` beside the repository, with the plans). All keep the tempo; beat 1 is always 46 ms after the bar. `dev/arr.mjs` is the arrangement: which two bars of which take come where. `dev/cutsong.mjs` cuts it, `dev/fit.mjs` measures every hit to `songs/duel/hits.js`, `song.js` thins them out by level. The saxophone riff is moved up three half tones to fit D minor.
- Your track is open while you play well. Notes the groove has not opened are heard only as a breath. The brother's notes are known ahead, so his good notes are in time on your PC and only his mistakes come late.

## Files
`duel.js` rules (host, pure) | `song.js` rounds and notes | `judge.js`, `clock.js`, `tracks.js`, `calib.js` from From The Top, changed: shut notes, half open gates | `lane.js` rolling notes | `view.js` picture | `sfx.js`, `lines.js` voices and room | `main.js` page and messages | `bot.js` for tests.

## Tests (`checks.txt`)
`test-rules.mjs` notes, lamps, clock, whole duels with good to hopeless bots at 80 and 250 ms (`tune` prints levels). `test-audio.mjs` record against notes (needs ffmpeg). `test.mjs keys|duel|refresh <lag>` two pages.
