# Sweep! (second version: steep hills, real swinging)
Wish of the players: "Pretty satisfying. Not too much replayability. Would be fun if the hill was steeper and you needed to swing to dodge stuff." A critic gave the first plan 6.5; its changes (below) are built in: 8.

## The game
- A bathtub races down a steep hill, 3 to 7 rows. A row = a lamp post, below it a fence, trees or a road with a gap to the side. Green flags = easy way, gold flags = harder way with a gold thing.
- ROPE: hold the mouse = the nearest post is grabbed, the tub swings under it (exact pendulum). Let go when the dots are green.
- BROOM: hold = sweep. On the rope: ice keeps the swing alive, snow eats it. In flight: the tub follows the broom (direct steering). SPACE at the lowest point = push and loads the SLINGSHOT; the next let-go spends it. Nobody has to press at the same moment (delay!). The push is judged on the screen of the one who presses.
- At the bottom the old curling end: sweep the X into the circle (double points).
- Crash = a heart and the top thing. Never stuck: it smashes through. No hearts = the bath broke, nothing from this try.
- 3 stars: circle, no crash, all gold. After each hill both choose: same hill again (best try counts) or one of two new hills (forest, road, jumps). Five hills, roles swap, lodge with records. No timers.

## Files
rules.js (sum, makeHill from a number), seeds.js (hills proven doable), seedgen.mjs (makes them again: needed after changes to rules.js that move things), bot.js, sim.mjs (balance tables), world.js (slope, scenery), main.js (view, input, net: ROPE's PC runs the slide), check.mjs + test.mjs (see checks.txt).

## Open
- No human has played this version. Ask for a score before building more. Ideas: more obstacles (snowball, bridge), a hill of the day.
