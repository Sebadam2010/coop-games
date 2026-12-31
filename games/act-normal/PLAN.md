# Act Normal!
Two brothers in one coat rob a gala. One is LEGS (walks, sees only the floor), one is ARMS (hands, sees the room). First playable version, 30 December. Critic: 6/10 as briefed, 8/10 with the changes that were built in.

## How it plays
Run = 3 nights, goal $105k on Normal. A night = up to 5 halls. Each hall is laid out anew from a seed. Two prizes taken: the inner door opens. WAY OUT banks the coat; caught loses it.
- Theft: ARMS sees 3 symbols on a prize, LEGS reads the right one on the stand. Pull slowly (it swings, too far = clink), pack it into the 5x4 coat.
- LEGS only: signs, puddles, loose boards, dogs, child under a table, black boots of spies, prizes that fell. ARMS only: prizes and prices, guards and what they see, waiter with snacks. ARMS throws a snack where LEGS says.
- Suspicion: prize in the hand, open coat or a big wobble while a guard sees you, and noise. The white part never goes away in this hall. At 42 and 72 a guard asks: each sees the move the OTHER must make.
- Weight makes the coat slower to settle; a heavy coat falls over when it turns fast, and one prize falls out (LEGS kneels, ARMS grabs).
- New per hall: 2 spies, 3 crossed-out signs, 4 dogs, 5 The Big Diamond.

## Files
rules.js (hall, prizes, coat) - body.js (legs, hands, swing) - world.js (crowd, suspicion, questions; host only) - main.js (view, input, net) - art.js, hall.js, pics.js - bot.js (test players)
Each body runs on the PC of its player and is never corrected. The host's PC runs world.js. Layers: 1 = only ARMS sees it, 2 = only LEGS.

## Tests
`node tools/run.mjs games/act-normal/sim.mjs 40 normal ok` (plans; skill new, ok, good; BUDGET = ms per plan), `check.mjs`, `test.mjs play|ask|flow`, `proof.mjs` (feel at 250 ms).
