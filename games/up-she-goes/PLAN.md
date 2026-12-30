# Up She Goes: state

Two removal men, one bedsheet with real physics. **They like the physics: do not change `sheet.js`.** Votes 30 Dec: YES, "too easy", "need more challenges". This version answers that; nobody has played it yet.

## What is there
Cards (how to play), then the **job board**: both pick together, everything is open. Three jobs with three levels each and a warm up. No clock anywhere.
- Hearts: a miss costs one. No miss = gold, one = silver, done = bronze. Each level has its own star trick. 9 gold + 9 stars = 18. Medals stay on both PCs (`usg-medals`).
- **Moving In** (`house`): floors like stairs, each wants a number of things. They choose what goes where; a full floor is a miss, and what fell comes again.
- **Over the Wall** (`wall`): men and sheet go through the bars, things do not. Throw over, run, catch. A lost thing comes back in the field where it was caught last.
- **Handle With Care** (`china`): vases fall from windows; the real force of the cloth cracks them, so sink with them. Level 1 lay it down, level 2 and 3 let it roll off. Level 3 star: two at once.

## Why these
Eight ideas, one harsh critic: Over the Wall 9, Handle With Care 8, Moving In 8, Too Many Things (juggling) 7, Hoops 6, Left-Right 5, Chimney 5, Squeeze 4. Built the three best. Next if they want more: Too Many Things, as "different weights into the cart while the others stay alive" (risk: luck when things collide in the cloth).

## Files
`rules2.js` run, medals, warm up; `levels.js` the three jobs and all their numbers; `guide2.js` words; `world2.js` places; `pics2.js` pictures; `main2.js` screen; `bot3.js` bot. `world.js`, `rules.js`, `items.js`, `actors.js` are used too. The rest (`main.js`, `bot.js`, `index2.html` ...) is the older game.

## Measured (node tools/run.mjs games/up-she-goes/...)
Won by the best bot, offline (`sim3.mjs house0 8 1`): Moving In 6/8, 6/8, 3/8; Over the Wall 4/5, 4/5, 3/3 without a gold; Handle With Care always, middling hands 5/6 on level 3, bad ones half, holding still never. So every level can be won; gold is for the good ones.
- `online.mjs house1 4 80 60` (level, tries, one way ms, pictures/s): the same over a slow line, two pages without a browser. Moving In level 1 and 2 are won about every second time at 80 to 125 ms, level 2 hardly better at 5 ms: the lag is not what makes it hard. The vases: 5/6 or better; under 30 pictures/s more of them crack.
- `lab.mjs 0..2`, `lab2.mjs 0..2`: finds throws by practice (hold level, tilt, let it roll, throw) and says how often they work again when two people do it unevenly (a little / normal / sloppy). Every thing reaches every floor and gets over every wall, 45 to 95 %. Changed a floor, wall or bag? Run it with SAVE=folder/ and put the result into `practice.js`: the bot throws what is in there.
- A hand can be 30 ms late and the throw changes by metres. So floors are never narrower than 4.5 m: narrower would be luck.
- The force on a vase is read after every tick (`gauge` in levels.js), not per message, or a short knock counts many times online.

## Tests
`checks.txt` (release.sh runs it). `test3.mjs look` makes pictures of the board and the levels of both players in `shots/`.
