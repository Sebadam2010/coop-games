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

## The look test (`?map=kitchen`, or button 2 on the first screen)
One corner of a worktop: tiles, tap, sink, jar with cookies, plates, tea set, croissant on a board, crumbs. Spoon on a real cork, a cookie and four sugar cubes to throw. No aim, no vacuum. The sink and the front edge throw you back.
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
`sim.mjs feel | rally <lag> | carry <lag> | run <lag> <n> <from>`, `field.mjs` (walking on the measured shapes), `look.mjs a,b,c` (pictures and pace of the kitchen), `test.mjs keys | kitchen | run | look | thumb` (LAG=250 or `run250`). Bots steal the cookie in about 40 s with 4 to 7 of 8 pieces; people will need some minutes.

## Open
- Look: a fresh agent gave the first version 5 of 10 (offline render 7.5). Everything it named was then worked on: figures, contact, steel, porcelain, focus, glass, crumbs, contrast. Nobody has judged the new version. Still weakest: very close to the teapot, and crumbs a bit like gravel.
- Pace on the RTX 2080 at 1080p: about 7 to 15 ms a picture on high (wanted: under 16), 8 ms on low. Never tried on a second PC or a weaker card.
- Does it feel good? First things to change: `G` in `body.js`, `power` in `things.js`.
