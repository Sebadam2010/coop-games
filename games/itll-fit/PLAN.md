# It'll Fit!
Two players load a tiny car too full, one drives it down a mountain, the other holds the load. Three trips, rent after each; miss it and the run is over.

## How it works
- Yard: 16 things, 8 each. You see only your own prices. Snap grid of 40 cm cells (`pack.js`: 4 wide, 6 long, roof 3 rows up). Three straps. Heavy things need a click from both. The red and white line is the lowest bridge of this road. No timer; both GO.
- Hold (`grips`): neighbours, straps, weight on top, low = good. Dots: green, yellow, red.
- Road: the DRIVER's PC runs the car (`road.js`), the PASSENGER's PC runs the load (`load.js`), so his hand is never late whatever the delay. A loose thing always wobbles 1.6 to 2.5 s first. Only the passenger has the list of what is coming and which side is free; the driver has fog.
- Host decides the yard and the money (`rules.js`); the guest applies his own wishes at once and replays them on each answer.
- A page that is refreshed in the middle of a drive: both are back in the yard with the same load.

## Critic
As in the brief 5.5; 8 with: both pack at once with split prices, the passenger reads the road, difficulty from overlap and not from reaction, road shown before packing, one upgrade of two between trips.

## Tests
`node tools/run.mjs games/itll-fit/check.mjs rules|a|b` (rules; whole runs with bots), `sim.mjs [seeds] [trip]` (packing styles against driving styles), `node games/itll-fit/test.mjs cards|yard|drive|hands|run|refresh|thumb`.

## Balance, bots (31 December)
Whole runs won on Normal: safe packing 0%, taking everything about 70%, clever packing 90%, clever packing with a first-evening driver and passenger 50%, nobody holding the load 0%. The delay costs nothing (`lagtest.mjs`: same forces on both PCs at 80 and 250 ms).
The low side of a bridge is one row lower; two rows took ten things for one wrong call.

## Open
- The card in the main `index.html` goes live with the next release that includes `index.html` (it was held back: three other new cards in it had no game online yet).
- Nobody has played it. Bots pack better than people: watch whether Normal is too hard or too easy (`RENT` in `rules.js`).
- Left out on purpose: ramps, highlights, more roads and cars, throwing things out.
