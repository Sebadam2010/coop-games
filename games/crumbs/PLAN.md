# Crumbs: plan

Two people, 2 cm tall, steal a cookie in a kitchen. This is a TEST in two stages, started 1 January 2027. Only bots have played it. Paper scores 8 and 7.5.
**Stop after both stages and wait for the owner's verdict:** (1) do they keep throwing each other just for fun? (2) does it look real enough? If the throwing is no fun, the agreed backup is another game (Two Hands, a marble maze). No further heists before that.

## How it plays
- W A S D run, mouse looks, SPACE jump, LEFT MOUSE take / hold to aim and let go to throw, RIGHT MOUSE put down, SHIFT in the air dives (harder hit). Hands grab edges and the cable by themselves. On the cable E up, Q down.
- Spoon on a cork: one on the low end, one comes down on the high end: the other flies, as high as the fall was hard. Coming down on the spoon again throws the brother back, higher each time (14, 30, 45 cm). Jump at the moment of the kick: 10% more. The spoon can be carried anywhere (take it at the cork), walnut and sugar also set it off.
- Way: spoon to shelf, push the cable down, swing to the oven, cookie, throw it down to the brother (falling breaks a piece), past the vacuum to the mouse hole. Over the front edge: towels throw you back.
- Each win makes the vacuum a little faster.

## Who decides what (this is why nothing jitters)
- Own body: own PC. Loose thing: PC of the last one who touched it (`own`, `n`); a throw aimed at the brother belongs to HIM from the moment it leaves the hand, so a catch is never argued about.
- Kick of the spoon: PC of the one who lands. His PC lets the brother fly at once (`ghost`) and slides over to the real flight when the news comes.
- Two at one cookie: one frame driven by both inputs. Host's frame counts; the guest runs ahead and compares with where he was when the host knew as much (`fix`). Vacuum and rules: host.

## Files
`maps.js` places, `body.js` a body, `things.js` spoon, cable, loose things, vacuum, `play.js` one PC's side (runs in node), `rules.js`, `bot.js`, `pair.mjs` two PCs in node, `man.js` figures, `grey.js` look of the fun test, `main.js` keys, camera, words, `sfx.js`, `pics.js`.

## Tests
`sim.mjs feel | rally <lag> | carry <lag> | run <lag> <n> <from>`, `test.mjs keys | run | look | thumb` (LAG=250 or `run250`). Bots steal the cookie in about 40 s with 4 to 7 of 8 pieces; people will need some minutes.

## Open
- Does it feel good? First things to change: `G` in `body.js`, `power` in `things.js`.
