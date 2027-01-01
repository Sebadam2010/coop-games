# One Hand Each: plan

One old car, two people, one good arm each, first person. LEFT drives (wheel, clutch, gas, brake). RIGHT does stick, handbrake, key, and the red bar out of the window.
**State: a TEST, one short drive (580 m). Only bots have played it. No more trips before the owner's verdict.** Keep it only if they laugh within three minutes and go again unasked.

Judged twice by a harsh critic (a machine, not a player): 34.5, then 39.5 of 60; its last six points were fixed after that and not judged again. Nobody has listened to the sounds and voices yet.

## How it plays
- Mouse looks. LEFT MOUSE on a thing = grab and hold; a short click keeps hold until the next click. While holding the wheel, stick or handbrake the mouse pulls it; RIGHT MOUSE looks around meanwhile. Let go of a loose thing = throw it (it goes where you look, plus the swing of the hand). Empty hand held out catches.
- Left keys: SPACE clutch, W gas, S brake, (A D also steer), T back on the road. C calm camera for both.
- Drive: key, clutch, gear 1, handbrake down, two bends, a gate on a hill (stop, push the red bar, hill start), down a bend, stop in the yellow box, handbrake, key off. Then a repair bill, and Swap seats.
- Things come off: every bump in the road shakes wheel and stick looser, and so do crunches, yanking, pulling against each other and crashes. Left alone the wheel is in your hand at about 366 m, just before the downhill bend. A loose stick that nobody holds jumps out of gear on a bump. Hits make a part tight again; just put back, it holds for 12 s. Bots that never repair lose the wheel 1 time (careful) to 6 times (rough) in a drive.
- A hard crash or driving through the gate throws the bonnet up in front of the glass; hard braking shuts it. A slap jerks the wheel.
- Words help only for the first two gears; after that they must shout.
- Put a part back: hold it on its hole and look at it; the wheel must be HELD by one while the other hits the horn.
- The can rolls with the car. Braking rolls it to the pedals; braking on it jams the brake until somebody pulls it out. Thrown out: another one turns up after 22 s.
- No countdown, no failing. T puts a stuck car back.

## Looks
Everything is made in code: surfaces in `mats.js`, hands, heads and helmets from soft shapes, sounds in `sfx.js`. No downloads, no outside models. Game time follows the real clock, so a slow PC drops pictures, not speed.

## Files
Pure, run in node: `road.js` way, ground, things to hit; `car.js` engine, clutch, gears, steering, springs; `cabin.js` measures of the inside; `loose.js` loose things; `hand.js` look, reach, grab, hit, hold, throw; `play.js` one PC's side, rules, messages; `bot.js` two players made of code.
Picture: `arm3d.js` hand with 16 joints made from soft shapes, soft tubes; `figure.js` a person; `cabin3d.js`, `world3d.js`, `mats.js`, `sfx.js`, `pics.js`, `main.js`.
To copy into other games: `hand.js` + `arm3d.js` + `figure.js` (arm), `loose.js` + `cabin.js` (things in a moving cabin: they only feel `car.feel()`, never real bodies in a moving car).

## The line between two houses
- Left's PC owns car, wheel and pedals; right's PC owns stick, handbrake and key. Both run the same car; the right one takes each message, runs it forward by half the round trip and slides the small difference away. Apart at most about 0.7 m at 250 ms in the bot runs.
- Right may pull the wheel too: he sees his pull at once, the left PC adds it up.
- The clutch counts for 0.35 s plus the round trip after it was let go: never a timing test.
- A loose thing belongs to whoever held it last; the newer grab wins, at the same moment player 0.

## Tests
`play-test.mjs rules` (parts off and on, robbing, same grab, refresh, at 0 / 80 / 250 ms), `play-test.mjs run <ms> <runs> <sloppy 0..1> [tidy]` (whole drives; V=3 prints; tidy 2 = nobody repairs, so wheel and stick come off several times). Pages: `test.mjs keys | flow | look | thumb`, `LAG=250`; `CAM='[{"p":[x,y,z],"l":[x,y,z],"car":1}]' BOT=7 test.mjs see` for a picture from anywhere.

"Target crashed" with an AudioContext error means the test was cut off from outside (a `timeout` that also counted the wait for a browser slot), not a crash of the game: checked by cutting one off on purpose. `flow 250` needs about 100 s.

## If they like it (not built)
Trips: wedding cake on your laps, driving test with an examiner behind, ferry ramp, car wash with open windows, mountain at night with the lamp held out of the window. Arm signals that other drivers take as rude. Mirror, wipers, doors that break. Garage photo with the bill. Easy to Insane.
