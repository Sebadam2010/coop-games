#!/bin/bash
# bash games/one-more-bounce/lv.sh [n] [levels, one part each, e.g. "0,1 2,3 4,5"]   the stars simulation in three parts at once
cd "$(dirname "$0")/../.."; O=shots/release/omb-lv; mkdir -p $O; rm -f $O/*; for l in ${2:-0,1 2,3 4,5}; do node tools/run.mjs games/one-more-bounce/sim.mjs levels ${1:-40} $l > $O/$l.txt 2>&1 & done; wait; cat $O/*.txt | grep -v waiting
