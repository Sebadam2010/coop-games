# Building a game on this kit

Three browser games for two players in different places, on voice chat, desktop PC with mouse and keyboard. No build step: plain ES modules, served as static files (relative paths only, it will sit in a sub-folder of a site).

## Rules
- Work only in `games/<yours>/`. `kit/`, `vendor/`, `assets/`, `tools/` are shared and read-only for you. If the kit has a bug or lacks something you really need, work around it in your folder and say so in your report. Do not run git, npm install, asset generation or anything that uses API keys. Do not touch other folders on this PC.
- Files: `index.html`, `main.js` (view, input), `rules.js` (pure rules, no DOM or three.js, so node can test it), `test.mjs` (two-player browser test), `sim.mjs` (node, fast). Split further if it helps.
- `index.html` head: copy `games/_smoke/index.html` (import map, `kit/ui.css`, favicon line).
- This PC is also being used by its owner and has little free memory. Only open a browser through `tools/duo.mjs`, which queues for the single slot. Keep each browser test under about 60 s and do as much as you can in node. Never start other servers or browsers, and never kill processes you did not start.
- `Read` screenshots you take and judge them like a picky player. Fix what looks bad.

## Kit
- `kit/lobby.js` lobby(...) -> `{net, me}`; `kit/net.js` Net + Interp; `kit/audio.js` sound; `kit/fx.js` Stage, popAt, loadModel, ticker; `kit/cards.js` cards, `evaluate`, `cardMesh`, `cardHTML`. Read the header comment of each file, and `games/_smoke/` for a working example.
- Models (`assets/models/*.glb`, may still be arriving; loadModel falls back to a capsule): boss_pit, boss_lady, boss_magician, mark_cowboy, mark_heiress (busts cut at the waist, facing +Z or close: check in a screenshot and use rotY), lighter, shoe, dog, hero, robot, wrecking_ball, machine. They are static: animate the group (bob, lean, squash, shake).
- Sounds: list `assets/sfx`, `assets/voice`, `assets/music`. Use many. Combine layers, use `sound.ladder` for streaks.
- Fonts: Bungee for numbers and shouts, Outfit for text.

## Networking
- Host (player 0) owns rules, physics and random numbers and sends state; the guest sends intents. Each player's own hand, cursor or body responds instantly on their own PC and is reconciled softly. Snapshots 20-30 Hz with `net.fast` and `Interp`; events and rule state with `net.send`. Keep messages under 16 KB.
- Never trust the two clocks to match. Send durations or remaining time, not absolute times. Judge a player's timing with what THEY saw where it matters.
- Reconnect: on `@open` after the start, and when the guest sends `hello`, the host sends the full state and the game goes on. Pause the simulation while the partner is gone.
- Host simulation in `ticker()` so it survives a hidden tab.

## What good means here
1. **Understood in 90 seconds.** The first hand or room teaches by doing: one short prompt at a time, on screen, big. Controls always visible in a small strip. Each brother is told what HE does and what his brother sees.
2. **Feels great.** Every input gets an instant sound and motion. Every success has anticipation, impact, then payoff, and the payoff grows with its size (see `B:/GameMaking/GameDevKnowledge/game-feel.md`). Hit-stop, shake, particles, slow motion on the big ones only. Never cover what must be read, never shake while reading.
3. **Looks finished.** A real place with floor, walls, props, coloured light and shadows. Readable first: cards large, high contrast, never blown out. Text at least 16 px, big numbers much bigger. No debug text, no placeholder boxes in view, no overlap at 1120x630 and 1920x1080.
4. **Fair.** Forgiving hit areas and timing. Losing is clearly your own fault. Lag of 150 ms must stay fun.
5. **A whole game.** Intro, about 15-25 minutes of escalating play, choices between rounds, a win screen and a lose screen with funny stats, and "Play again" that works for both.
6. **Never stuck.** No state from which neither player can go on. Handle: both press at once, a player does nothing at all, time runs out while dragging.

## Testing
- `window.__game` must expose what tests need: `state()`, plus helpers that act as that player (press, aim, grab...) and helpers to jump ahead (`skipTo`). Use the same code paths as real input.
- `sim.mjs`: thousands of runs with simple bots of low, medium and good skill, to check that nothing hangs and to tune: decent first-time players should clear the first stage nearly always and win the whole run about 1 time in 3; good players about 2 in 3.
- `test.mjs`: a complete round with real input events (mouse and keyboard through Playwright) on both pages at lag 80, plus separate quick runs (command line argument) for the later stages, the win screen, the lose screen, restart and a guest refresh.

## Player feedback, binding for every game (30 December)
The owner played the games. In his words: make the timers longer or not at all; to go to the next stage (flop and so on) we can just skip ahead; the instructions are too cryptic and poetic, make it super damn simple, ideally with images.

**Time.** Thinking, betting, choosing, planning, reading: NO timer, ever, on Relaxed and Normal. The game moves on when both have pressed NEXT (big button, also ENTER or SPACE if free; it shows two dots: you, him; the first press can be taken back). If only one player has something to decide, his decision moves the game on and nobody has to press NEXT. A timer stays only where time itself is the fun (a real-time action, a dark round), and then at least twice as long as before on Normal, longer on Relaxed, with a way to end it early together ("Done", both). Nasty may keep clocks, clearly shown. Never punish somebody for talking to his brother. Results, cards and shouts stay until read: NEXT, or at least 3 s, and a click skips every animation.

**Words.** Write for somebody who has never seen the game, is tired, and does not read. One thing at a time. At most 8 words a line, 2 lines. Say the key, the thing, the result: "Hold LEFT MOUSE to pull. Let go to throw." No jokes, riddles, metaphors, made-up terms or mood in instructions; the characters may joke, instructions never. Call the same thing by the same plain name everywhere (his chips, your card, the ball). Say "you" and "your brother". If a rule needs a sentence of explanation, show it instead.

**Pictures.** Before the first round: 3 or 4 picture cards, one idea each, big picture (a drawing made in code, SVG or a cropped picture of the real game with an arrow and a circle), under it one short line. NEXT and BACK, both can page on their own, "Skip". The same cards stay in the help panel (H). Buttons and prompts get an icon of the key or the mouse button beside the words.

**Always on screen:** (1) whose turn, (2) what to do now, in one plain line at a fixed place, (3) what you win or lose. After something happened: one line saying what and why.

**Check.** Give your screenshots and texts to yourself as if you had never seen the game: at every moment, can you answer "what do I do now?" within 2 seconds? If not, fix it.

**Sharing the PC (many builders at once).** Run every simulation and check as `node tools/run.mjs games/x/sim.mjs args` from the main folder (low priority, at most 4 at once on this PC, the rest wait), one at a time per builder, each under 60 s. Browser tests go through the shared slot as before; you may wait several minutes for it, so start them in the background with a time limit of 560 s and do other work meanwhile. Collect several questions into one browser run.
