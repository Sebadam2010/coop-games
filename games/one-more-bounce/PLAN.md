# One More Bounce: plan

Owner: "good game, more diverse obstacles + levels". Vote YES, notes: more levels, clearly different places, more to hit (30 Dec).

## What was there (two bots played, both screens looked at)
- Keep: point and click with the exact dotted line, run and catch, gold things, POST or one more, the video at the end, gadgets of the catcher.
- Dull: three yards with the same twelve things. Too easy: good bots reached the goal in 100 % of runs, average ones 70 %.
- Unfair: 45 % of a good player's misses come from bounces nobody could see. Say so before the hit, show the whole way after a miss.
- Diver clips through things.

## Structure
A map of levels. One level = one video. Star 1 = likes, star 2 = more likes, star 3 = a named feat in a posted video (no luck, no grinding). Stars open levels. Best video per level is kept.

## Obstacles (scores of one harsh critic)
Built or next: water (9) flat skips, steep sinks; cannon (9) the catcher aims it; movers (8) start at the click, stay where they stop; breaking things (8); hoop (7).
Built: water, cannon, crane, whale, crates (harbour, 3 levels); slope, ice walls, frozen lake, ski jump, lift (mountain, 3 levels); ferris wheel with gondolas, hoops, bumpers (fair, 3 levels).
Thrown out: fan 6, seesaw 5, pig 4, magnet 3 (luck).

## Places
1 Farm (3 levels). 2 Harbour: quays with water between, the catcher picks a side (E). 3 Snowy mountain: a real slope, ice walls that break. 4 Fair at night: ferris wheel in the middle, hoops, bumpers. Twelve levels, 36 stars. A fifth place only after their score.

## Files and tests
flight.js trace (water, movers `mv(t)`, breaking, cannon, slope `k`), yard.js things + LEVELS + FEATS, rules.js host rules and stars, art.js/art2.js looks, places.js scenery, view.js, main.js, bot.js.
`lv.sh 40` = how often bots get each star. `sim.mjs check`, `test.mjs flow|hands|play <level>|thumb`. Do not change the order of LEVELS (stars and best videos are kept by number).
