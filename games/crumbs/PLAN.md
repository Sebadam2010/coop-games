# Crumbs: plan

Two people, 2 cm tall, steal a cookie in a kitchen at night. ONE small heist, in a real looking kitchen, finished as well as we can. Started 1 January 2027. Only bots have played it.
**No further heists or levels before the owner's verdict:** (1) do they keep throwing each other just for fun? (2) does it look real enough? If the throwing is no fun, the agreed backup is another game (Two Hands, a marble maze). The first grey fun test is still there with `?map=grey` (the quick tests use it).

## How it plays
- W A S D run, mouse looks, SPACE jump, LEFT MOUSE take / hold to aim and let go to throw, RIGHT MOUSE put down, SHIFT in the air dives (harder hit). Hands grab edges and the cable by themselves. On the cable E up, Q down.
- Spoon on a cork: one on the low end, one comes down on the high end: the other flies, as high as the fall was hard. Coming down on the spoon again throws the brother back, higher each time (14, 30, 45 cm). Jump at the moment of the kick: 10% more. The spoon can be carried anywhere (take it at the cork), walnut and sugar also set it off.
- Way: spoon to the teapot (one climbs on the croissant and jumps), push the cable down, swing into the jar, take the cookie (that wakes the vacuum), throw it down to the brother (falling breaks a piece), across the sink on the wooden spoon, mouse hole. Over the edge: towels throw you back; out of the sink too, but the cookie loses a piece.
- A short film at the start shows cookie, hole and vacuum (any key ends it; tests: `&film=1`). At the end both are put beside the cookie for a photo (`film` in `main.js`).
- Loading (`warm()` in `kitchen.js`): nothing is drawn until `__built`; behind the bar all programs are compiled in every kind they are used (picture, mirror cut, shadow), then real pictures. Anything new in the kitchen must be in the scene, with its full geometry, before `warm()`, or it freezes the game when first seen. Shadow and focus sample counts are uniforms, so a lower quality needs no new programs.
- The vacuum (`hunt` in `play.js`, host): wants the cookie; cannot get to the jar, so it chases the brother without the cookie if he runs about near it (be the bait!), else it waits at the only way out. It stops, flashes, and dashes. The last piece is never gone: the vacuum runs away with it on its back, jump and take it. Standing on it steers it.
- Jumping down from high with the cookie costs 1 or 2 pieces, a caught throw none. Each win: faster vacuum, less help to hit the spoon.

## Who decides what (this is why nothing jitters)
- Own body: own PC. Loose thing: PC of the last one who touched it (`own`, `n`); a throw aimed at the brother belongs to HIM from the moment it leaves the hand, so a catch is never argued about.
- Kick of the spoon: PC of the one who lands. His PC lets the brother fly at once (`ghost`) and slides over to the real flight when the news comes.
- Two at one cookie: one frame driven by both inputs. Host's frame counts; the guest runs ahead and compares with where he was when the host knew as much (`fix`). Vacuum and rules: host.

## The look
Solid things, places and the way of the bots: `MAPS.kitchen` in `maps.js`. Everything that moves gets its light in `kitchen.js` (`dress`, `wrap`), also the red eyes of the vacuum (`led`) and the lamp of the hole (`homeL`).
- **Figures**: modelled in code out of soft shapes by `dev/man.mjs` (0 or 1) into `fig/man?.bin`, bones in `fig.js`, movement in `man.js`. `dev/view.html` shows them in poses.
- **Cookie**: each piece that breaks off is a bite (`broke`), cut in the shader.
- **Sound** is all made in code (`sfx.js`): steps by what is under the feet (`surf`), room, clock, drops, vacuum, two pieces of music; the small echo of the tiles lies on everything.
- **Light** is computed in Blender (Cycles) by `dev/kitchen.py` + `dev/bake.py` in two parts: the lamp under the cupboard by itself, and all the rest. On the page only the lamp's part gets the soft shadows of what moves (`shade` in `kitchen.js`: one depth picture from the lamp, width of the edge from the distance). What moves is lit by the same lamp and by the light map under it.
- **Reflections**: panorama of the room bent to the walls (`boxp`), plus a real mirror picture in the tiles and in the wood. Spoon, bottle and tea set show a picture of the things around them (`cube`; the spoon's is drawn anew all the time, one side per picture). The jar bends the last picture at its edges (`glassMat`).
- **Camera** `lens.js`: light in full range, shallow focus on your figure, glow, AgX film curve, grain. Steps high, medium, low: goes down by itself when pictures take over 21 ms for some seconds (kept in the browser as `crumbs_q`; `?q=high` forces one).
- **Solid shapes** come from a height grid measured in Blender (`look/heights.json`, `Field` in `maps.js`), so feet stand on the real surface.
- Make it again: `blender -b --factory-startup -P dev/kitchen.py -- <out> scene,height`, then `scene,light 512`, `scene,export`, `scene,env`; then `node dev/pack.mjs <out>`. Out folder and originals lie beside the repo (`_crumbs-build`, `_crumbs-assets`), about 10 minutes on the RTX 2080. `ONLY=wall,props` bakes single groups.

### Assets, all from Poly Haven, licence CC0 (polyhaven.com/license)
| What | Asset | By |
|---|---|---|
| teapot, cup, plates (pictures in 4K) | tea_set_01 | James Ray Cock, Rico Cilliers, Jurita Burger |
| croissant | croissant | Greg Zaal, Dario Barresi |
| board | wooden_cutting_board | Kuutti Siitonen |
| lemon | lemon | Kuutti Siitonen |
| kiwi | food_kiwi_01 | Oliver Harries |
| cooking spoon | wooden_spoon | Ronnie Barter |
| bottle | wine_bottles_01 | Rico Cilliers, Jurita Burger |
| oak of the worktop | oak_veneer_01 | Jenelle van Heerden |
| room behind | fireplace (HDRI) | Greg Zaal |

Made by ourselves in Blender or code: worktop, tiles, sink, tap, jar, cookies, crumbs, teaspoon, cork, sugar, figures, sounds.

## Files
`maps.js` places, `body.js` a body, `things.js` spoon, cable, loose things, vacuum, `play.js` one PC's side (runs in node), `rules.js`, `bot.js`, `pair.mjs` two PCs in node, `man.js` figures, `grey.js` look of the fun test, `kitchen.js` + `lens.js` look of the kitchen, `main.js` keys, camera, words, `sfx.js`, `pics.js`.

## Tests
`sim.mjs heist <lag> <n> <from>` (bots play the kitchen), `sim.mjs feel | rally <lag> | carry <lag> | run <lag> <n> <from>`, `field.mjs` (walking on the measured shapes), `look.mjs start,jar,in,spoon,pot,bridge,hole,vac,plates,far,board` (pictures and pace of the kitchen), `test.mjs keys | kitchen | run | look | thumb` (LAG=250 or `run250`). Bots steal the cookie in about 40 s with 4 to 7 of 8 pieces; people will need some minutes.

## Open
- Judge (one fresh agent, twice): first 6.5 overall, after the vacuum was rebuilt 7.5 (looks 8, feel 7.5, clarity 7). Its last seven points were then fixed too, not scored again. No person has played it.
- Pace on the RTX 2080 at 1080p: about 7 to 15 ms a picture on high (wanted: under 16), 8 ms on low. Never tried on a second PC or a weaker card.
- Does it feel good? First things to change: `G` in `body.js`, `power` in `things.js`.
