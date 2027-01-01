# Coffin Run: plan

Two brothers run through a wood with a coffin between them, face to face. Each sees only what is behind the other and shouts.
**State: grey fun test, 1 January 2027. Only bots have played it. STOP here until the owner says what they think.** Paper scores 8 and 7.5.
What decides: do they shout over each other, laugh at crashes and press Again unasked? If not: drop it, the agreed backup is another game, Night Catch. No art, no more graves, no levels before their answer.

## How it plays
- One wood of 400 m, about 2.5 to 4 minutes, new every time. W or S runs (towards / away from him), A D sideways, SPACE duck, SHIFT faster, C calm camera. No keys = stand still.
- The one in front runs BACKWARDS. He sees: the hound, the flyer, things waking behind, the white woman who points to the safe side of a thicket, and the face of the dead one. He steers his end blind.
- The other runs forwards. He sees: branches, stones with one gap, the thicket (but not which side is safe), things waking ahead.
- Half way: swap ends (both hold D, round each other), a gate opens, and the other one runs backwards.
- Knocks: scared face = true, stand still, a cold thing passes. Grin = a lie, he wants you to stand still so that he can push the lid. Only the one running backwards sees the face.
- Lid: opens when one pulls away while too far apart, with each stone hit, when he pushes, slowly when running fast. Closes when calm. Full: he falls out.
- Crash: all tumble, seen from the side, up after 1.9 s behind the danger. Crashes are only counted. At the end: both over the hole, both SPACE. Again / Harder (shorter warnings, up to 3).
- Help lines show what to shout the first two times per danger and PC.

## Files
`path.js` the way and what waits on it (pure, same seed = same wood), `play.js` one PC's side and the host's rules (runs in node), `bot.js` players who know only their screen and what is shouted, `view.js` world, coffin, tumble, `man.js` figures and loose bodies, `sfx.js`, `pics.js`, `main.js` keys, camera, words.

## The line between two houses
- Own body at once. The brother is shown where he should be NOW: his last message run on with his keys, and a spring so that a wrong guess never jerks.
- Nothing ever moves you while you press no key. With a key, the coffin helps to keep his pace and gets heavy when stretched.
- "Too far apart" counts only when BOTH screens show it, somebody pulls away, and it lasted .5 s plus the delay.
- Each PC judges its own player (duck, stand still, stone, hole), the host decides what follows. Warnings get longer with the delay.
- Measured in node, 0 / 80 / 250 ms one way: see `test-play.mjs feel`. The lid never opened by delay alone.

## Tests
`test-play.mjs feel` (random stopping and sprinting at four delays), `run <lag> <runs> <hard>` (REACT=.6 MISS=.25 for sloppy people), `refresh <lag>`. Pages: `test.mjs look | flow | crash | thumb`, `LAG=250`.

## If they like it (agreed, NOT to be built yet)
Graves of 5 to 8 minutes with one set piece each (rope bridge, mud slide, river, flooded crypt). A different dead one each time; from his knocks they work out who he is and bury him the right way. Use the coffin: ram, sledge, hide under it, float in it. Easy to Insane. Realistic dark looks and sound (ask before Meshy or ElevenLabs).
