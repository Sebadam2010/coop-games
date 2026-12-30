# Dirty Pool: state
First try, 30 December: one table, one boss. No upgrades, no run. Nobody has played it yet; it is a test of the core.

## Rules as built
- 13 card balls (7 to ace), one hand for both brothers. Order: brother, other brother, boss. Shooter aims and strikes, the partner drags and turns the block; both see one aiming line. After "play again" the other brother starts.
- A ball that goes in after a real bounce (rail or block; its own, or the white ball's before the first hit) counts one higher. Ace stays ace. Grazing a rail next to a pocket does not count.
- Every potted ball counts. The seventh ball of either side ends the match, best five win, a tie goes to the brothers. One ball may be thrown back on the table, once (click it in the rack). White ball in a pocket: everything from that shot comes back.
- The boss starts with three of a kind and a queen, king or ace. His ball has a red ring before your two shots; if he cannot reach it he takes another one. The block stays for his shot.
- Relaxed / Normal / Nasty: pocket size, length of the line after the hit, the boss's aim (`MODE` in rules.js).

## Files
physics.js (own solver, only + - * / sqrt: the same stroke gives the same shot on both PCs, so only strokes are sent; aimLine uses it too) · rules.js · brain.js (finds shots: boss and bots) · worker.js · table.js (3D) · sound.js (hits are computed, not files; rest from assets) · lesson.js (four pictures) · main.js (page, network)

## Measured with bots (sim.mjs, Normal, 60 matches)
- Decent pair together 55 %, if the partner never touches the block about 30 %. About 7 to 8 own shots a match.
- Best idea is a shot with the block in about 70 % of the turns (white ball off the block 45 %, ball off the block 25 %), straight 27 %.
- Limits: bots choose perfectly and need no time to agree on a block place. Real people will win less and may use the block less.

## Open: ask the owner first
Score out of 10? Was the partner ever just waiting? Did you use the block by choice? Again? Only then: more bosses, pockets that change cards, special balls, the run.
To watch: is the white ball off the block too strong; is a match (7 to 8 own shots) too short; do the hits sound right (nobody has listened).

## Test
`node check.mjs` (physics, rules) · `node ../../tools/run.mjs games/dirty-pool/sim.mjs 20 normal 1 decent-together` from the main folder · `test.mjs play|refresh|look 150` (two pages; pictures in shots/)
