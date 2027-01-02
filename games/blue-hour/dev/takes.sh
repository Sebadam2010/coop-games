# bash takes.sh A B ...   makes, splits and measures songs, two at a time (the account allows two)
cd "$(dirname "$0")/../../.."; R=../_blue-raw; M=games/blue-hour/dev/music.mjs
one() { s=$1; for i in 1 2; do [ -f $R/song$s.mp3 ] || node $M make song$s song$s.json; done; for i in 1 2 3; do [ -f $R/song${s}_stems.zip ] || node $M stems song$s six_stems_v1; done; mkdir -p $R/song${s}_stems; unzip -o -q $R/song${s}_stems.zip -d $R/song${s}_stems; node games/blue-hour/dev/beats.mjs $R/song${s}_stems 148 152; }
for s in "$@"; do one $s > $R/log$s.txt 2>&1 & while [ $(jobs -r | wc -l) -ge 2 ]; do sleep 1; done; done; wait
