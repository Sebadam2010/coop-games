# Last Train (working name; "Last Train Home" is a well known strategy game, so ask the owner for a final name)
First person parkour for two: her train leaves, you chase it over roofs, walls and scaffolding, and throw one rose to each other.

## State
- One course of about 510 m with its real looks: station, building site, town, train, two runners, a rose that loses petals. 50 to 60 s, then a run along the roof of the train. Four levels.
- Only bots have played it. Waits for the owner's verdict; no second course before it.

## Rules
- Movement: run 9.6 m/s, chained moves raise it to 13 (`flow`), slides, slopes and good catches go up to 19. Low things are vaulted and edges up to 3.35 m are climbed just by running at them (W); climbing costs speed, jumping over does not. SPACE beside a wall = wall run, SPACE again jumps off towards where you look.
- Rose: LEFT MOUSE throws (1 s pause), it always arrives. A click in the last moment = good catch, both get faster, more for a long throw. 12 petals; lost by wall running with the rose, a crash with it, a fall of either, R.
- No clock: the train is never out of reach, but the slower you are, the further back you get on and the longer the roof you have to run.
- The one behind gets a little help (`help`, `share`), so that they stay in sight of each other.
- Fall: 0.75 s later you stand beside your brother, if he is further on. R does it on purpose (one petal). When one is at her window the other has 9 s, then he is pulled up.
- The first one at the orange board (271 m) knocks down a bridge for the other.

## Files
Pure: `move.js` runner, `course.js` boxes, bot lines, tips, `rules.js` train, rose, endings, `bot.js`.
Looks: `world.js` dresses the boxes, `tex.js` surfaces, `body.js` 13 points of a pose, `figure.js` and `living.js` put the models on it, `rose.js`, `pics.js`. `sfx.js` sounds. `main.js` game and net.
`mdl/` are the two people of Coffin Run (the owner's own models); surfaces and sounds are all calculated, nothing was downloaded.
Each PC owns its runner and its count of lost petals. The host drives the train (`tr`, 10 a second), the guest eases to it. d = metres along the course = -z.

## Test
`node games/last-train/sim.mjs` (10 s; `trace 0|1` lists the moves of a bot), `node games/last-train/test.mjs cards|run|keys|falls|pull|refresh|shots|look|thumb|fps|mem [lag] [level]`. `__game.auto()` in the console lets the bot run, `__game.skipTo(d,x,y)` jumps ahead.
Trap: HUD text only through `put()` (writes on change); writing it every frame filled the memory until the page crashed.

## Open
- More courses, rivals with roses, silly endings (wrong train, her gran, his girlfriend), versus with a rose each: only after the verdict.
