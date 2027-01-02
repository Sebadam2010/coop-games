# Ears Ringing: plan

Two people under the ground, near black, one revolver. A shot shows everything for a tenth of a second and then you are deaf. **First test**, started 1 January 2027: one clay gallery and two rooms, finished looks and sound. Only bots have played it, and **nobody has heard it**: sounds were only measured.
**No further places or modes before the owner's verdict:** (1) is shooting scary and good? (2) do they use their ears, and pass the gun? (3) is it too easy?

## How it plays
- W A S D, mouse, SPACE sneak, SHIFT run, LEFT MOUSE shoot, RIGHT MOUSE give or throw the gun, R load (then R right after each click), E take / lift / help up, F match, G bottle, Q cover ears, T microphone (only if both chose the voice of the game), H help.
- Way: dugout (table with the gun, 2 rounds in it and 4 loose) > gallery > first room with the lamp > middle doorway > three doors. The white hand on the right door is seen only in a flash, and only from about 3 m, so looking at all doors takes more than one shot. Both hold E at its two grips for 7 s (loud; it sinks slowly when you let go). A wrong door takes one of the two and costs two falls, so guessing loses. The door is another one each run, and the five grey men stand elsewhere.
- **Ears** (`rules.js`): a shot beside you: 3 s nothing, then the low sounds come back, the high ones last. The brother loses about half at most, so he still hears: **he should get the gun**. Ears come back at less than half speed with the gun in hand, normally with free hands, 1.7 times faster when covered (Q, not with the gun). Whoever is deaf reloads badly: the clicks come at uneven times and are only heard. Loose bullets stay in the finder's pocket until the gun is near.
- **Smoke**: a second shot in the same room within about 8 s lights only white fog.
- **Five grey men** never move and are solid; touching one is a grab, step back. **The pale one** comes after 25 s at the latest, nearer in the dark, two flashes drive it off for a while. It goes for the deaf one first, faster, and warns him a little shorter (never under 1.5 s). Once it has you, walking away in time frees you. **The blind one** goes to what it hears: shots (within about 6 s), running, bottles; it passes people who stand still. When it has you, only standing still helps (let go of the door too).
- A shot that hits or drives off what holds you frees you. A grab warns at least 1.5 s before (breath or joints) and is decided on the victim's PC. Brother holds E to help up. Falls in all: 3 Normal, 3 Hard (faster), 2 Insane.
- Between shots never quite black: a cold glow of about 2 m. Creatures further off are not drawn then. Brightness and softer flash / softer ringing are on the start page.
- At the end: one photo of every shot on a wall.

## Who decides what
- Host runs `World` in `rules.js` (creatures, doors, falls). Each PC runs `Side` in `play.js`: own player, own grabs, own pocket.
- The shooter's screen is the truth: a shot sends what stood where, and the brother's PC shows that same picture.
- A thrown gun belongs to the catcher's PC while it flies, with a wide catch; missed, it lies where both agree.
- The run is saved every 2 s and at each shot, pass and fall; a refresh goes on.

## Files
`place.js` rooms, ways, what blocks sight and sound. `rules.js` ears, smoke, gun, creatures, limits. `play.js` one player. `world.js` the room. `figs.js` people and creatures (`living.js` their skin). `flash.js` all light, smoke, the picture that stays in the eye. `view.js` draws it. `ears.js` all sound. `voice.js` microphone. `pics.js` cards and help. `main.js` page.
- Flash: one spot light with a 1024 shadow and a weak bounce, always in the scene so that the first shot builds nothing. `Gate` in `rules.js`: never more than two flashes a second, from either gun hand.
- Sound: HRTF, plus a stronger left / right and a duller behind; behind a corner it comes from the doorway; two echoes; three floors (clay, duckboard, water). The ringing is made in code and capped, the whole game goes through a hard ceiling (0.8).

## Tests (`checks.txt`)
- `test-rules.mjs` rules and creatures without a browser, at 0, 80, 250 ms. `sim.mjs <lag> <runs> <level> <good|keep|rash|blind> [v]` whole runs of two bots who know only what they see and hear; `blind` never shoots and guesses the door, it must lose most runs.
- `test-sound.mjs` loudness, ringing, direction, echo, muffling, measured. `test-voice.mjs` the microphone with a made voice.
- `test.mjs keys | run <lag>` two pages. `perf` the time of a picture at the first shot, and how often it can flash. `look` and `close` (close-ups) pictures into `shots/`.
- Bots, 80 ms, 2 January, 40 runs each, those who pass the gun / those who never do: Normal 40 / 38, Hard 38 / 37, Insane 19 / 2; who never passes falls more and takes longer. Rash 1 of 20 on Normal; never shooting 3 of 30 on Hard.
- Judged three times by fresh agents: 5, 6, then 6.5 (looks 7, sound design 7 from the code, gameplay 6) **before** its fixes: the pale one could not be walked away from, Q did nothing with the gun, falls, white glare, too many keys on the screen. Not judged again. Still weak: on Normal and Hard careful players win without passing; one map; walls a bit waxy; on Discord the brother's voice is never muffled.

## Where things come from
- Planks: Poly Haven, CC0. Figures: the ones of Coffin Run, already on this site. Clay, gun, hands, room: made here (`dev/clay.mjs`, `dev/gun.py` in Blender). Skins, sandbag weave and glove leather: made in code. Sounds: ElevenLabs (`tools/gen-audio.mjs ears`, second round `ears2`), cut by `dev/cut.mjs`; the originals lie beside the repository in `_ears-raw`. Do not generate again, it costs credits.
