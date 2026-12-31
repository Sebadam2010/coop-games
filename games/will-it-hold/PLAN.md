# Will It Hold?
Two players. Saw beams out of a bridge for money, then cross it: one drives, one slides a 4 t weight along the truck's roof. Four bridges, a money goal, three trucks (Normal).

## State (first try, 30 December): nobody has played it yet
- Critic: 6/10 as the brief stood (all decided before GO), 8/10 with: sawing on the way, a weight that is really in the physics, cracked beams and new prices each try, colours before GO, money that can be lost. All built, except the weight on the bridge's top beam: parked over a support it would cost nothing, so it stays on the roof as in the brief. Left out on purpose: wind, two trucks.
- Before GO: no timer, both cut (hold the mouse .38 s), no way back. Colours = load if the truck just drives over with the weight in the middle. On the way: the brother with the weight has 4 cuts, x2, or x3 near the truck. The driver has 2 dashes. They swap after every crossing.
- After a crossing both pick: keep it safe, or risk it for x1.5. A fall loses the truck and all money not kept safe, and replays the beam that went first.

## Why the weight matters
The axles are exactly two road joints apart (WB = 2 x PANEL). A weak joint feels half the truck twice, or about a tenth of it if the weight is on the other end each time: back while the front wheels pass, front while the rear wheels pass. So where the weak spots are, one after another, is what makes cuts go together or not.
On bridges where a lazy crew always falls, a crew with a plan, half a second late, holds 46 / 50 / 33 / 83 % (creek, legs, harp, big one; lab7.mjs, 6 seeds each). Only reacting, .55 s late: about 1 in 7. So planning together is what counts.

## Files
truss.js physics, canyons, strengths (`KIND`, `TUNE`). rules.js game, money (`LEVELS`). view.js 3D. main.js input, sound, screens, network. pics.js cards. bot.js, plan.js bots (plan.js finds the best place for the weight).

## Test
checks.txt has them all. `node tools/run.mjs games/will-it-hold/sim.mjs normal 8 clever-ok` for balance; lab5.mjs <canyon> how far a bridge can be stripped; lab7.mjs <canyon> what the crew can save. Pictures: test.mjs look | play pics | fall pics | end.

## Open
Their score. Is the goal (20,000) right? Is driving enough to do? Then maybe: more canyons, wind, a photo of the best crossing.
