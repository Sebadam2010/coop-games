# High Bar: plan

Two gymnasts, bars across a town. First version, 31 December. Only bots have played it; nobody has felt or heard it yet. Paper scores 8.0 ("only if the swing feels good") and 7.5.

## How it plays
- SPACE hold = hang on or catch, let go = fly. Left / right (A D) = swing the way you move. In the air: down (S) = flip, up (W) = half twist a tap. X = move on after 5 falls in a part (or pass, in Copy my trick).
- Together: 5 parts (lamp posts, washing lines, flying swings, crane hooks, a mix with the helicopter), a checkpoint after each for both. A bar keeps swinging after you leave it, and a brother on the next bar pulls you in (reach x 1.5).
- Fall: net, back on a bar after 0.95 s. Easy the same bar, Medium one back, Hard and Insane the checkpoint. Reach .62 / .46 / .38 / .29 m; on Hard and Insane a grab lasts .6 / .42 s, so SPACE cannot be held all the way.
- Against each other: Copy my trick. Catch with a flip or twist, he must do the same (direction, flips, half twists, same or another bar). 3 misses lose. The last 4 tricks do not count again.
- The ring that closes on the right moment: first 3 bars of Easy, first try of Copy.

## Files
`swing.js` body and bars, pure: joints driven to a pose, momentum kept, springy bar, 600 steps a second. Not quite real on purpose: 7.4 instead of 9.81 gravity in flight, 10% more speed on letting go, help with the first kicks, the spin steered to face the bar, a tuck spins at least `boost`. `why()` finds the cause of a miss by letting go sooner or later in the same swing.
`town.js` ways (8 seeds a level), `rules.js` host rules, `names.js`, `play.js` one PC's side (body, brother, network; runs in node), `bot.js` players and the ring, `man.js` figure (from Double Bounce), `view.js` town, `sfx.js` sounds made in code, `main.js` keys, camera, words.
Network: own body on own PC, 30 pictures a second, let go / catch / fall as timed events shown when the late picture of the brother gets there.

## Tests
`sim.mjs check` = the swing test, `towns a-b` = every gap can be crossed, `kinds`, `levels <bots> <levels>`. `test-play.mjs tour|copy|refresh <lag> <level> <bots>` two PCs in node. `test.mjs look|parts|flow|copy|thumb` real pages.
Swing test: clumsy bot three bars in a row after 5 to 137 s (10 of 10), 4 of 5 misses early or late, dead hang to a big swing 0.8 s with perfect keys. Average / skilled bot: caught 77 / 96%, flips a catch .17 / 1.23, bars a minute 14 / 21.

## Open
- Does the swing feel good? The brothers decide. First things to change: `GA`, `POP`, the kick strength in `Body.step`, `LEVELS`.
- Bots need about 2 min for Easy, 6 for Medium and Hard, two skilled ones 5 for Insane: Easy may be short.
- Medals only count falls. One town look. No ghost, no daily town.
