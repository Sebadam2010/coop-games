# BEAT BACK, core (working notes)
Files: rules.js (pure rules, dares, judge) | synth.js (every sound, made in code) | songs/street.js (one song = one file) | band.js (what sounds on each sixteenth) | clock.js (shared clock) | engine.js (WebAudio) | calib.js | art.js, view.js, guide.js (screen) | main.js (glue) | bot.js (test players) | sim.mjs, sound.mjs (node) | test.mjs (two pages)
Later as own files: versus.js, album.js, shop.js, more songs/*.js.
A round: prep (open end, SPACE records) > make > echo > copy > join (result falls on beat 2 on both PCs). Host appends bars to G.segs ahead of time; each PC reads them with its own clock.
Hits are streamed one by one, so the echo has a whole bar to spare. Missing "made"/"verdict": the host repeats the bar, nobody is punished.
Run (from the main folder): node tools/run.mjs games/beat-back/sim.mjs | sound.mjs ; node games/beat-back/test.mjs [song|end|refresh]
Status: see the bottom.
Status 30 Dec: the core is complete (co-op song, retry, strings, dares, jam, end, new song, refresh, calibration). test.mjs modes: song, lobby, late (argument 2 = delay), refresh, lose, calib.
Open: nobody has LISTENED yet (first thing to do, above all the chicken and the mix with 8 beats). Play test with two people. In the simulation strings hardly ever matter on Normal: danger comes only from bold beats, so tune win/slips in rules.js after a real evening.
Not begun: versus, album, shop, more songs, 3D.
