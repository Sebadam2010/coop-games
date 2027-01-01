# Bumpy Operation: plan

Two players online. One drives an ambulance, the other operates in the back of it, on a man who swallowed a bowling ball, a lobster and a trumpet.
**State: a TEST, one call-out. Only bots have played it. No more patients before the owner's verdict.**

## How it plays
- Driver (3rd person): W S A D, SPACE in a bend = drift (left go = boost, longer drift = bigger), bridges and ramps = jumps, T = back on the road. The big mirror shows the patient.
- Surgeon (1st person, stands on the right side, looks to the left): the mouse moves the hand, LEFT MOUSE holds, moving pulls, letting go throws. RIGHT MOUSE looks at the road. Front of the van = right on his screen.
- Zip open. Then in any order: BALL lies under the ribs, only a drift to the LEFT rolls it out (it rolls back after a few seconds). LOBSTER holds on with its claws (1 Easy, 2 Normal and Hard, 3 Insane); each jump frees one, after the last it floats out: grab it in the air. TRUMPET: pull gently on a smooth road; shaking, bends, old stones, or standing still (he wriggles) let it slip back. Zip shut, drive to the hospital, stop in the yellow box. Slow careful driving alone never frees ball or lobster.
- Throw things at the window or they fall back into him at the next jump. Tools slide off the tray too. What is in him when the zip shuts is on the X-ray at the end.
- It goes both ways: his chest honks (cars move away); too ticklish = he kicks and the steering jerks, the MASK stops it; the lobster walks to the cab and pulls the wheel, A D A D flings it back; hard braking throws things at the driver's head.
- No clock, no failing, no way to get stuck: canal = pulled out after 2 s, same side.
- Levels Easy, Normal, Hard, Insane on the last card (`LV` in back.js).

## Files
Pure, run in node: `town.js` streets, ground, walls, things, ways of the cars; `van.js` the van; `back.js` patient, hand, loose things; `play.js` one PC's side, messages, other cars; `bot.js` two players made of code.
Picture: `town3d.js`, `van3d.js`, `patient3d.js` (patient, hand, brothers), `items3d.js`, `arm3d.js` (copied from one-hand-each), `mats.js`, `sfx.js`, `pics.js`, `main.js`.

## The line between two houses
- The driver's PC owns van, cars and knocked over things (30 a second); the surgeon's PC owns everything in the back (20 a second). Each sends his whole half, so nothing gets lost; after a refresh the other PC gives it back.
- The things in the back only feel `van.feel()`: small, smoothed, capped at 11.5 (a normal bend stays under 6.5, a drift reaches 11), sent with the van and smoothed again. So delay never spoils a catch.

## Tests
`play-test.mjs rules`, `play-test.mjs run <ms> <runs> <skill> [careful] [level]` (V=1 prints). Pages: `test.mjs keys | flow | look | thumb`, `LAG=250`; `CAM='[{"p":[x,y,z],"l":[x,y,z],"car":1}]' BOT=6 test.mjs see` for a picture from anywhere.

## If they like it (not built)
More patients (piano key, alarm clock, a second patient in the front seat), a market day, night and rain, patient points at the turning.
