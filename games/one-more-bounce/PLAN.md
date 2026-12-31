# One More Bounce: plan

Owner: vote YES. "Very fun, just needs more levels, with diverse environments/themes and objects to hit", "just keep going" (30 Dec). They often find games too easy.

## Structure
A map of 18 levels. One level = one video. Star 1 = likes, star 2 = more likes, star 3 = a named feat in a posted video. Stars open levels (54). All three stars: the CROWN (short line to the first bounce, no spare ball, 75 % of the likes of star 2).
TODAY: three levels a day, made from the date (`setDay` in yard.js): a handmade yard, mirrored, 5 guests from other places, one odd rule (TWISTS). The host's date counts, a new day only starts on the map. Days played are counted, never reset.

## Places and what is special
1 Farm. 2 Harbour: water skips, cannon, crane, whale. 3 Mountain: slope, ice walls, ski jump, lift. 4 Fair: wheel, hoops x2, bumpers. 5 Space: portals (the catcher turns the blue one), planets that bend the ball, low gravity. 6 Castle: fire lights the ball (lasts for the next hit), webs hold a cold ball, a key opens the cage, a skull in a crypt.
Critic (31 Dec): fire and webs 9, portals 8, crown 8, planet 7, key 7, daily 6. Main warning: every toy needs a decision for the catcher, or one aims and the other only fetches. Thrown out: pendulum 3, fan 6, seesaw 5, pig 4, magnet 3.

## Files and tests
flight.js trace (water, movers `mv(t)`, breaking, cannon, slope, portals `port`, planets `well`, fire `hot`, webs), yard.js things + LEVELS + FEATS + daily, rules.js host rules, stars, crowns, days, art.js / art2.js / art3.js looks, places.js scenery, view.js, main.js, bot.js.
`sim.mjs levels 20 14,15` how often bots get each star (HARD=1: the crown), `sim.mjs days 2026-12-31 9` levels of the day, `sim.mjs check`; `test.mjs flow|hands|hands2|play <level>|tour 12,d0|thumb <level>`. Do not change the order of LEVELS (stars and best videos are kept by number).

## Open
Nobody has played places 3 to 6 yet as far as known. Diver clipping: fixed, not looked at by eye. Ask for a score, the best and the most annoying thing.
