# Redraw: plan

Two brothers are shut in a pencil-drawn house. Each holds the map of the half the OTHER one is in, and can rub out walls, draw walls and draw doors there. A red thing hunts one or the other. You can save him, never yourself.
**State, 1 January 2027: a TEST. Only bots have played it.** Waits for the verdict of the owner: no more houses or ideas before it. (Paper scores 7 / 7, 8.5 with both inside. A harsh judge, from code and pictures, before the last fixes: scary 6.5, beautiful 8, clear 6.5, fun for two 7. Nobody has listened to the sounds. Open: does Easy feel dangerous, and can two people who talk draw a wall in time?)

## How it plays
- House: 12 x 12 cells of 2 m, new every time. The fold down the middle is ink: nobody crosses it, except the creature through two cracks. Windows in the fold: you see each other at the start, half way and at the front door.
- Both start in a room without a door. Keys lie one after the other in shut rooms (Easy 2 each, else 3); only the brother sees them on his map. When one is found the house shuts the room with the next one. Then both to the front door, side by side.
- SPACE: map on / off (covers the view, you walk slowly). 1 rubber (free), 2 wall, 3 door (one piece of pencil each, +5 for a pencil you find). Walls and doors look as they were drawn, a low door makes you crawl.
- The red thing wakes when both have left their first rooms. It sees you, stands and stares (1.5 s or more), then hunts at 3 / 3.35 / 3.7 / 4.1 m/s by level, with a leap of 1 s when it is within 4 m (at most every 9 s). It gives up only when it has lost you for 4 s. Doors take it 1.3 s, drawn walls 6 s, old walls 11 s; only ink stops it. Fresh pencil draws it there, but not out of a hunt. The lamps go out one after the other as keys are found. Rub IT on the map: it stops, gets angry and comes for the one who rubbed, and keeps his trail for 12 s (every 30 s).
- Not on your map = it is with you.
- Caught: a face, then you are crossed out in red, you stay there until the brother rubs the red off you on his map (costs no pencil, so nobody can be stuck). It leaves your half and looks at nobody until it is over with him; you still have your map and can help him. Both out: the house is drawn again, keys and places are kept. No clock, nobody loses.
- End: the picture of the whole house with the ways of all three. Again / Harder (Easy to Insane).

## Files
`rules.js` grid, houses, paths, bodies (pure), `play.js` one PC's side + the host's rules and the creature (runs in node), `bot.js`, `sketch.js` how everything is drawn (hatching in the surface, outlines over the picture, light through doors), `house.js` walls, furniture, lamps, `beast.js`, `man.js`, `paper.js` the map and its tools, `sfx.js` all sounds made by code, `pics.js`, `main.js` keys, camera, words.

## The line between two houses
Own body at once, each PC judges its own player (caught, picked up). The host owns the house; changes go out as small ops and both apply the same. The drawer sees a dashed line at once; a wall waits up to 5 s until nobody stands there.

## Tests
`test-play.mjs grid` (houses, edits, nobody stuck, no wall in a body), `run <lag> <runs> <level> <slow>`, `refresh <lag>`. Pages: `test.mjs look | flow | save | thumb`, `LAG=250`.
30 runs a level at 80 and 250 ms: all got out; crossed out 0.7 / 0.9 / 1.3 / 2.2 times a run, hunts of 5 to 8 s.
At home only: `dev/` (`night.mjs` a bot night in pictures and how loud each sound is, `see.mjs` the big moments, `sheet.mjs`, `thumb.mjs`); publish with `SKIP=dev`.
Bots know the way and need about a minute; people who have to talk should need several. Not measured.
