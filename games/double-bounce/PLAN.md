# DOUBLE BOUNCE (working title)

A two-player trampoline game in the spirit of an old freeware classic the owner loves (Walaber's Trampoline, 2006): a real trampoline simulation, few keys, huge skill ceiling, funny falls. Our own name, characters, places, art, words and music. Never copy its names, texts, characters or files. Same feel, better: online for two, fine control, clear teaching.

## What made the original great, and what we must match
- You feel the bed: you sink in, it throws you out. Height is earned bounce by bounce with timing.
- Rotation is loaded BEFORE take-off (hold left/right, the longer the more) and leaves the bed with you. In the air nothing can add rotation: tuck spins fast, pike medium, straight slow. The skill is WHEN to open.
- Half twists on tap, and a twist changes how the somersault runs.
- Lean on landing and you travel. Drift to the edge and you are in trouble.
- Landing on your feet, body straight, keeps the height. Seat, back and front landings are legal moves. Heads and springs are not: you crumple, and that is funny.
What players disliked: brutal learning curve, no fine control of rotation, constant resets, feet stuck in the bed, body exploding when landing off the bed. Fix all of these.

## Keys (both players, own PC)
Space hold: push for height (early = weak, on time = strong). S tuck, D pike, F straight, nothing held: loose, natural body. Left/Right: hold on the bed to load backward/forward rotation; in the air, a small lean of head and arms: fine control, a few per cent of spin, never free rotation. Up/Down: half twist one way or the other, each tap one more. R: back to the middle (costs a combo). Q: point/shout. Option: auto push. H, M are used by the shared bar; full screen is on G here.

## Physics (physics.js, no DOM, no three.js; runs in node and in the page)
- Metres, kg, seconds, y up. Bed about 4.3 x 2.15 m at height 1.15, long side along x, somersaults in the x-y plane seen from the side. Real numbers: 55-65 kg, 1.6 m, flight times 0.8 s (beginner) to 2.0 s (master).
- Gymnast: a body of 11-15 segments with real masses and lengths whose JOINT ANGLES are driven by muscles towards the pose asked for (rate and torque limited), and whose whole-body motion is honest physics: linear and angular momentum conserved in flight, inertia tensor from the current shape, internal movement included. Somersault speed-up in the tuck, the twist from an arm/hip tilt and its return must come out of that, in 3D. This is how sport scientists simulate trampolinists (Yeadon).
- Bed: a real sheet of springs (grid of masses, spring edge) that takes contact forces at feet, knees, seat, back, front, hands and head, stays stable at any impact, and throws you back with real losses. Two gymnasts can load the same bed. Pads and springs around it, floor mats beyond.
- Muscles on the bed: pushing at the right moment adds energy, bending at the bottom kills it (a "check").
- Bad landing: muscles go limp (ragdoll of the same body, same momentum), later they get up by themselves within 1.5 s or on a key.
- Fixed step, deterministic for equal input, never NaN, never explodes, feet never stuck. Cost under 1 ms per 1/60 s for two gymnasts and beds.
- An assist layer that is honest: small corrections (a few per cent of spin, slight self-centring) by difficulty level, none on the hardest.

## Tricks (tricks.js, no DOM)
Counts quarter somersaults, half twists and their placing, shape, take-off and landing part (feet, seat, back, front). Gives real names (Barani, Rudy, Half-in half-out, Full-in, Cody, Swivel hips...), difficulty (real scoring: 0.1 per quarter somersault and half twist, bonuses), execution (shape held, open in time, landing upright, travel), flight time, combo.

## Modes
- **Together: the Tour (co-op, the main thing).** Six places from a back garden to a stadium and a silly last one. Each place asks for jumps the two do together: SYNCHRO (two beds side by side, same trick, same moment: count down on the voice chat), LAUNCH (one bed: one lands at the right time and gives his brother a double bounce to a height nobody reaches alone; ring a bell, catch a thing, clear a bar), RELAY (he starts a trick list, you finish it). Medals, skills to level up for both gymnasts (height, spin, twist, landing), kept across evenings.
- **Against each other:** COPYCAT (do a trick, he must copy it or takes a letter), SHOW-OFF (ten bounces each, judges), LAST MAN BOUNCING (one bed, steal each other's bounce, stay on).
- **Practice:** free bouncing with "show me" for each trick; also alone while waiting for the brother.

## Online
Each player's PC simulates his own gymnast at once, without waiting, and sends its state 30 times a second; the other PC shows it about 100 ms behind. The bed takes both. Double bounces are agreed by event so that both see the same boost: judged on what the launcher and the flyer each felt, never on delayed pictures. Host owns rules, scores, saves (kit/save.js) and random numbers.

## Interface between the parts
physics.js
  new World({ beds: [{ x, z }], seed })            step(dt = 1/240 inside; call step60())
  world.add({ bed, assist, skill }) -> Gymnast
  gym.input = { push, tuck, pike, straight, lean: -1..1, twist: taps so far (signed), reset }
  gym.state()  -> compact array of numbers for the net: root position, root rotation, joint angles, speeds, flags;   gym.load(array, mix)
  gym.seg      -> [{ name, p: [x,y,z], q: [x,y,z,w] }] world transforms of segments, for drawing
     names: pelvis, chest, head, armUL, armLL, armUR, armLR, handL, handR, legUL, legLL, footL, legUR, legLR, footR. Origin at the joint nearest the pelvis, bone along local -y (chest, head: +y), body faces local +x, his left is local -z.
  gym.info     -> { phase: 'bed'|'air'|'down', part, flight, height, som, twist, tilt, spin, lean, L: [..], energy, centre: [x,z] }
  world.beds[i].h -> Float32Array of heights, nx, nz, for drawing;   world.events -> [{ t, k: 'land'|'leave'|'push'|'crash'|'spring', ... }] emptied by the caller
tricks.js   new Judge(); judge.step(gym.info, events) -> finished tricks { name, quarters, halves, shape, from, to, diff, exec, flight, travel }

## Interface changes (physics, tricks, pilot)
Everything above still holds; this is what was added or made exact.
- `new World({ beds, seed, gravity })`: gravity 9.81 if left out, 3.4 for the Moon. `world.add({ bed, assist: 0..1, skill, mass })`. `gym.stand(x, z, height above standing)` puts him somewhere.
- `input.lean`: -1 = left = turns anticlockwise on the screen (camera at +z), whatever way he faces: a back somersault when he faces +x. `input.twist` counts taps, signed, and never goes back to 0 by itself.
- `info` also has: top (height of the flight), left (s to landing), next (flight he just had, s), load (N), depth, charge (-1..1, spin loaded so far), face (1 or -1), vy, I, shape, rising, checking, help (rad the twist help gave). `som` and `twist` are in TURNS, signed; som + is anticlockwise.
- `gym.seg`: a foot has its origin at the ankle, toes along local +x, sole at local y -0.07. Hands ride on the forearms, 0.24 down.
- `bed.h[i * nz + k]`: metres from flat (down is negative) at world y 1.15 + h; i runs along x, k along z.
- Events, all with t and g (gymnast): land { part, speed, lean, tilt, flight, x, z, bad, top }, leave { part, v, H, depth, pushed, contact, x, z }, push { q }, crash { part, where, speed }, spring { speed }, reset, up.
- Net: `gym.state(digits)` is 88 numbers; `gym.load(a, mix)` puts them back; `gym.feed(a, age in s)` runs the other player's gymnast from received states, and he presses the bed. `gym.kick(dv)` gives an agreed double bounce.
- `new Judge(id).step(info, events)` returns finished tricks (flights under 0.28 s are left out). `new Pilot(gym, 'beginner' | 'average' | 'master' | 'perfect', rnd)`, `.want(name in MOVES)`, `.step()` before `world.step60()`.
- Proof: `node check.mjs`, `check.mjs pilots | travel | moon | fuzz`; `node sim.mjs`.

### Round 2 of the physics (forgiving hands)
Nothing was taken away; old calls keep working.
- **Spotting**: with no key held, or F, he steers the end of a somersault by his shape, by himself (assist 1 full, .5 half, 0 none). Left, right, S and D always win. `gym.goalPart`: -1 not steering, 0 feet, 3 back, 4 front.
- **Crooked landings**: `land` events carry `wobble` (0..1: arms wave, height lost) and `stumble` (true: caught himself, no crash, `bad` stays null). A trick then has `stumble: true`, exec at most 3 and combo 0; `fell` stays false. Rules that want a clean landing should also ask for `!t.stumble`.
- Landing on the shoulders counts as a rough back or front landing (stumble), not as a crash, the more the higher the assist.
- A somersault made without S, D or F now has shape 'loose' and no shape in its name (it was called straight before).
- **Hold left/right**: full after 0.30 s (was 0.26) and a little less at the top, so that one frame matters less. The numbers are exported as `LOAD`.
- **Double bounce**: `import { doubleBounce } from './physics.js'`; `doubleBounce(dt, steal)` = height against jumping alone, dt = partner's touch minus his own in s (below 0: partner first). Two gymnasts in ONE World get it by themselves: `new World({ double: 'help' | 'steal' | 'sheet' })`, event `double { by, dt, height, v }`. With one World per player nothing happens by itself: use the function and `kick()`.
- `kick(dv)` now also sets `lastFlight`, `info.next`, `info.left`, `info.vy`.
- **A place of his own**: `world.add({ place: { x, z } })` or `gym.place = { x, z }` (null: middle of the bed). Centring, R and `info.centre`, `land.x` use it. Overriding `home` still works.
- `best` exists on every gymnast from the start, fed ones too.
- From a seat drop he now comes up onto his feet at every assist (a stumble at 0): his hands push off behind him.
- **Skills** are factors, 1 = none, and none is needed: `landing` 1..1.6 widens the lean he can save (assist 1: 26 -> 41 degrees); `height` 1..2.1 now really jumps higher (best flight 1.84 -> 2.07 s; before this round it did nothing); `spin` and `twist` as before.
- Pilot level `first`: a first evening (key timing 90 ms, Space held, never fine-tunes).
- Proof: `node check.mjs human`, `goals`, `travel`, `moon`, `fuzz`. In pieces: `check.mjs moon 3.4 keys | average | perfect`.

## Modes as plug-ins (30 December): many builders, no shared files
Every new mode is its own pair of files, `mode-<name>.js` (pure rules, runs in node) and `mode-<name>-view.js` (pictures, sound, screens), plus `mode-<name>-check.mjs`. Nobody but the game's builder edits rules.js, online.js, main.js, index.html, style.css; nobody edits physics.js, tricks.js, look.js or scene.js without asking (say in your report what you need).
`modes.js` (game's builder) holds the list `MODES` and calls the same hook of every mode; the hooks are exactly those that versus.js has today, with the same arguments. A hook a mode does not need is left out:
- rules side: `id`, `KINDS` { id: { name, line } }, `on(s)`, `act(s, who, a, out)` true if it was his, `stage(s)`, `step(s, dt, out)` true while it runs, `feel(s, who, e, out)`, `back(floor, s)`, `go(floor, d, t)`, `body(floor, t)`, `heard(floor, e)`, `run(s, dt)`, `leave(floor, e, me)`, `rival(hands, u, was)`, `wish(hands)` (bots), `pages(kind)` picture cards [{ svg, text }].
- view side: `class View { constructor(ctx) }` with the ctx that versus-view.js gets, `on` { name: (d) => ... } for the out events, `screen(s)`, `card(s)`, `key(code)`, `frame(dt, s)`, `buttons()`; its own CSS is added by the module itself, every class with the mode's prefix; everything it adds to the scene is removed when the mode ends.
- state: one object `s.<id>`, plain JSON, small; `s.ph` is the mode's own word. A refresh of either page must carry on.
- a trick counts only if `e.real` (tricks.js); one that is followed by a fall within .75 s does not count.
- only the host changes the state; what happened to a body is decided on that body's own PC and told as an event; the other one is seen 80 to 250 ms late, so never let a late picture cost anybody anything.

## Levels: how hard are the tricks (ladder.js, level-view.js)
Easy, Medium, Hard, Insane; the Relaxed / Normal / Nasty of the start page is something else (help with landing, clocks).
- One table `T` of 43 tricks sorted by measuring (`ladder-check.mjs try`): how long an average bot needs for one clean landing. `rank(e)` says how hard a done trick was. BOSS tricks (5) come only as the last trick of an Insane match.
- `s.lv[mode]`; act `{ a: 'lv', l }`, counts from the next round. In the two races each brother has his own level (a handicap), else one level for both. Row of four pictures on the start and end pages, button "Level" on the score card.
- Races: tricks of that level, harder = shorter (first to 7, 7, 5, 3). I can do that: other cards (`DECKS`). Blitz: rows twisted and double. Copycat and Add One: easier tricks do not count ("Too easy"). Today's list: one list for each level. Tour: Easy (as it was), Medium, Hard (`UP` in rules.js) with medals of their own (`s.tl`).
- No levels: Show-off (free tricks, hard ones already pay more), free jumping, lesson.
- Old saves: old totals, medals and bests stay with Easy; a race that was running goes on.

## The two trick races (mode-race.js, -view.js, -check.mjs)
FIRST TO LAND IT (`first`): one trick for both, first to 7. RACE THE LIST (`list`): the same 8 or 14 tricks for both. One module, state `s.race`.
- Same start: the `go` message (`quiet`: no shout) puts both on the bed at a shared time; 1.7 s later (`floor.rcGo`, own clock) the trick shows. Only flights that begin after that count.
- Fair: each PC stamps its own landing and says four times a second how far it is (`rct`). The host decides when both are .75 s past the landing. Within .03 s: a point for both (first).
- Stuck: hint after 20 s, another trick after 40 s if both want it (X), in the list alone after 75 s. V shows the trick.
- Tricks: table `T` in ladder.js; `paper` plays thousands of races with those times (needs `rate` first; writes shots/race/rate.json).
- Open: no human has played it. Two equally quick players often land easy tricks in the same flight, so those points are close.

## Whose turn is it (fixed 30 December, late)
The owner's bug: in Copycat the second player read that the brother was doing a trick when he was not. Causes: the words were drawn once per 6 pictures (a slow PC showed an old turn), the name of a trick stayed over his head when his packets stopped, and "Your brother does a trick" was shown all through his turn.
Now: `fresh()` in main.js draws the words by the clock and at once when the turn changes; `hisCall` (online.js) is empty when his last picture is older than .35 s; the texts say what he must do, not what he does; no news from the host for 4 s says "Waiting for your brother's PC...".
Checks: `turn-check.mjs copy|echo|bid|blitz|add [lag]` compares both real pages with the host's state, also after a refresh; `label-check.mjs` breaks the line in node.

## Next modes (briefs of the owner, one critic run, 30 December, late)
Scores as briefed > with changes: Launchpad 6.5 > 8.5 (build first), Let It Ride 6 > 8 (second, after they played the first: all four are "bank or lose it"), Greedy 5.5 > 7.5 (not yet), Air Mail 4.5 > 6.5 (do not build: it plays itself and is crack the egg again).
- Launchpad, smallest version: one bed, three tiers (Backyard, Blimp, Orbit) with gravity 9.8 / 7 / 4 and the same fastest throw (online.js: below 9 the cap is 6.8 now). One good throw (q .6) always reaches the target, height earns nothing. The target asks for a trick of the ladder, held within .35 s of the peak, judged on the flyer's PC; missed = no loss. The launcher calls "now" (only his screen shows when the porthole is open) and CATCHES: touching down together (q .5) saves a stumble and is the next throw. Only a crash loses the haul. Then roles swap, Bank or Go on. First test, before any art: is throw and catch good at 150 to 250 ms with grey boxes?
- Let It Ride: BUILT 31 December (below).
- Greedy: BUILT 31 December as one shared pot with a key (below). Air Mail: reworked and scored once more (6.5), dropped: a rhythm chore, and crack the egg again.
- Menu: done, tabs Together / Against / Practice (`MTAB` in main.js), NEW on the latest two.
### Launchpad, how it works (built; nobody but bots has played it, wait for a score)
- One bed (`beds: [0]`), the mode answers `leave` itself (modes.js) and throws the flyer with exactly the speed of the tier. The THROW: the launcher curls up (S) on his way down = cannonball, and both touch down together (`launch()` q .6). Without the S nothing happens, so he picks the moment. Only his screen shows when the porthole will be open at the flyer's peak: he has to say "now".
- The TOP: the flyer must be in the middle of the asked trick (ladder, level of the mode) while he passes the porthole, .35 s round the peak: too early is as wrong as too late. Missed = the next throw, nothing lost.
- The CATCH: a ring on the launcher's screen shows when the flyer comes down; landing together (q .5) turns a fall into "SAVED" (host's rule, `fell` within the catch). Off the bed is always a crash: the haul is gone.
- After a hit: roles swap, both choose Bank or Go on (new tier = new stage, fresh start). Garden 9.8, blimp 7, orbit 4. Best haul per level.
- First: node test with two Sessions at 150 and 250 ms: share of throws, hits, catches for beginner / average / master.
- Measured (`mode-launchpad-try.mjs`, average bot, no brother): thrown at 10.2 / 10.2 / 8.5 m/s under 9.8 / 7 / 4 he flies 2.1 / 2.9 / 4.3 s, lands 3 to 5 of 6 somersaults and doubles, falls with the rest (so the catch matters), and is in the middle of the trick at the top nearly every time. A tuck jump has no "middle": use tricks that turn.
- Files: `mode-launchpad.js` (rules, lamp, tiers, bot), `-view.js` (LaunchView), `-check.mjs` (`parts`, `play <lag> <seed> [level]`, `refresh`, `rate [lag] [level]`). Average bots, 240 s: Easy 16 of 18 throws hit, Medium 14 of 16, one throw about every 13 s, caught about a third of the time. While the launcher rises he drifts a little towards the flyer's landing (`push`, at most .07), that is how they find one beat; the moment, the trick and the catch are theirs.
- A mode must be in `PH` (rules.js), or a host refresh throws the run away and the other one hangs.

### Let It Ride!, how it works (built 31 December; only bots have played it, wait for a score)
- `mode-ride.js` (rules, bot), `-view.js` (RideView), `-check.mjs` (`parts`, `play <lag> <seed> [level]`, `refresh`, `rate [lag] [level]`). Two beds. One screen: three cards (Safe x1.2 once in a game, Bold x2, Reckless x3; both do it x1.4 / x3 / x5), each with You / Brother / Both, and Cash out. Both must choose the same.
- Only tricks that turn over count as a try, plain jumps are free. Another trick, or a shape under 8.5 on a "clean" card: one more chance. A fall loses the pot, unless the brother lands at the same moment (`launch() >= .4`), rings show him when.
- Five deals; the world of the next one is told first: moon (place 5), wind, super springs, upside down. The last three are the silly settings (`st.silly`, `looks()` in mode-more.js for the picture).
- Average bots: Easy about 20 of 21 deals done, Medium 18 of 21, Hard 6 of 9; 20 s a deal, on Hard 45 s.

### Greedy!, how it works (built 31 December; only bots have played it, wait for a score)
- `mode-greedy.js` (rules, braking, bot), `-view.js` (GreedyView), `-check.mjs` (`parts`, `play <lag> <seed> [levels] [bots]`, `refresh`, `rate`). Against each other, one pot between two beds, no clock, first to 900.
- Critic, second run: 5 as one pot for everybody (staying low and stopping first always won), 8 with the KEY: the best trick in the pot holds it, as good is enough, seen already = half. Pot opens at 150. Braking (S) sounds the siren; standing still 1.2 s takes it; an equal trick landed before that snatches the key; a fall drops it.
- Own level per brother moves the prices (`PRICE`): Easy 25/50/90, Medium 10/25/50/90, Hard 5/10/25/50.
- Average bots: 5 to 6 minutes, 38 sirens: 20 takes, 10 snatched. If people hardly ever snatch, make `STAND` longer.
- Host waits `LATE` .45 s for late news before a pot is gone; what counts is the landing time.
