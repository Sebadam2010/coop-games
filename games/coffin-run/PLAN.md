# Coffin Run: plan

Two brothers run through a wood with a coffin between them, face to face. Each sees only what is behind the other and shouts.
**State, 2 January 2027: real looks, a coffin of our own, recorded sounds, the climber, four kinds of night. Only bots have played it, nobody has heard it.** Waits for the owner's verdict: no more graves or levels before it. If they do not like it: the agreed backup is another game, Night Catch.

### Looks and sound
- `skin.js`, `living.js`, `mdl/man|woman|thing`: bodies and clips from Is That You?. `beings.js`: the creatures and the faces behind the glass. `wood.js`: the wood in pieces of 20 m (small plants only within 20 m, shadows only near), mist, the grave with a real hole. `sfx.js`: most sounds are made in code.
- Caught by the hound, the flyer or a thing that woke: its face rushes at you for half a second (off with C). At the burial the camera goes down to the glass.
- `prepare()` in `main.js` builds a wood and `World.warm()` compiles and draws everything once behind the loading bar of the start page, so that nothing stalls later (longest pause after it 124 ms with two pages on one PC, before 4 s; measure: `node --import ./shots/_probe.mjs games/coffin-run/test.mjs flow`). Never hide or show a light on the way: every surface would compile again (a second of standstill).

### Sources and licences
All surfaces and plants are from Poly Haven (polyhaven.com), licence CC0, made smaller (about 6 MB in all): forest_leaves_03, brown_mud_leaves_01, pine_bark, weathered_brown_planks, mossy_rock (`tex/`); fern_02, grass_medium_01, shrub_03, dry_branches_medium_01, tree_stump_01, dead_tree_trunk, dead_tree_trunk_02, boulder_01, rock_moss_set_01, pine_roots, root_cluster_01, wooden_lantern_01 (`mdl/wood.glb`). The originals are not in the repository. Trees, gravestones and the coffin are made in code. Sounds in `snd/` were on this site already.

Coffin and lamp (`mdl/coffin.glb`): our own model, made in Blender by a script (boards, mouldings, iron, nails, lining; shade and worn edges are baked into the corner colours), wood surface from weathered_brown_planks above. Rebuild: `shots/coffin.py`, then `shots/packc.mjs` (kept on this PC only).
Sounds (`snd/`): made with ElevenLabs sound effects for this site, 28 new ones on 2 January (about 2,300 credits); `real()` in `sfx.js` cuts the silence off, makes them as loud as the ones made in code and lets several of a kind take turns.

## How it plays
- One wood of 440 m, about 2.5 to 4 minutes, new every time (from the second run on the first half is shuffled too). W or S runs (towards / away from him), A D sideways, SPACE duck (2.4 s at most while running, `HOLD`), SHIFT faster, C calm camera. No keys = stand still.
- The one in front runs BACKWARDS. He sees: the hound, the flyer, things waking behind, the white woman who points to the safe side of a thicket, and the face of the dead one. He steers his end blind.
- The other runs forwards. He sees: branches, stones with one gap, the thicket (but not which side is safe), things waking ahead.
- Half way: swap ends (both hold D, round each other), a gate opens, and the other one runs backwards.
- Knocks: scared face = true, stand still, a cold thing passes. Grin = a lie: both must really run (SHIFT). Who stands loses a life, who only jogs sees the lid come up. Only the one running backwards sees the face.
- The climber (`cling`): sits on ONE brother's back, only the other sees on which side. Shout it (your left is his right), he holds A or D that way for half a second. Wrong way or too late: it bites.
- Nights (`NIGHTS` in `path.js`), from the second run on, one after the other: The Hunt, The Climbers, Thick fog, The Liar. Who has finished a run before starts with one of them, on Hard (`crHard`). Brutal adds one more climber. Only for the eye: figures between the trees that one of them sees, lamps that fail, his eyes that open.
- Weight: slow to start and to stop; he slides inside and thumps against the ends (`carry` in `view.js`), the view nods.
- Lid: opens when one pulls away while too far apart, with each stone hit, slowly when running fast. Closes when calm. Full: he falls out.
- Crash: all tumble, seen from the side, up after 1.9 s BEFORE the danger, and it comes again. Three lives (two from Harder 2 on), full again at the gate. None left: back to the gate, or to the start. Falling into the grave at the very end costs none. Who fails at the same hound or branch again gets a little more room each time (`tries`, `hits`).
- Ends are swapped at the gate only; elsewhere nobody slips past the other, and after a crash both get up at their own ends. At the end: both over the hole, both SPACE. Again / the next level (Normal, Hard, Brutal: `STEPS`); after a run with at most one crash Enter means harder. In the first 9 m keys 1 2 3 pick Normal / Hard / Brutal (`hard` 0, 2, 3) for both.
- Help lines show what to shout the first two times per danger and PC.

## Files
`path.js` the way and what waits on it (pure, same seed = same wood), `play.js` one PC's side and the host's rules (runs in node), `bot.js` players who know only their screen and what is shouted, `view.js` world, coffin, tumble, `man.js` figures and loose bodies, `sfx.js`, `pics.js`, `main.js` keys, camera, words.

## The line between two houses
- Own body at once. The brother is shown where he should be NOW: his last message run on with his keys, and a spring so that a wrong guess never jerks.
- Nothing ever moves you while you press no key. With a key, the coffin helps to keep his pace and gets heavy when stretched.
- Clocks and delay are taken from the quickest message of the last second or two (`low` in `play.js`), so a stall of one PC is forgotten soon; the kit's own number is too slow for that. While he still lies on the ground his place is ignored once you are up.
- "Too far apart" counts only when BOTH screens show it, somebody pulls away, and it lasted .5 s plus the delay.
- Each PC judges its own player (duck, stand still, stone, hole), the host decides what follows. Warnings get longer with the delay.
- Measured in node, 0 / 80 / 250 ms one way: see `test-play.mjs feel`. The lid never opened by delay alone.

## Tests
`test-play.mjs feel` (random stopping and sprinting at four delays), `run <lag> <runs> <hard>` (REACT=.6 MISS=.25 for sloppy people), `refresh <lag>`. Pages: `test.mjs look | flow | crash | thumb`, `LAG=250`.

## If they like it (agreed, NOT to be built yet)
Graves of 5 to 8 minutes with one set piece each (rope bridge, mud slide, river, flooded crypt). A different dead one each time; from his knocks they work out who he is and bury him the right way. Use the coffin: ram, sledge, hide under it, float in it. Easy to Insane. Realistic dark looks and sound (ask before Meshy or ElevenLabs).
