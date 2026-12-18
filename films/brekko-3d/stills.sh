#!/bin/bash
# usage: bash stills.sh <comp> <samples> <frame>...   -> out/sheet.jpg, four per row
set -e
comp=$1; n=$2; shift 2; mkdir -p out/stills; rm -f out/stills/*.png
[ -z "$SKIP" ] && npx remotion bundle src/index.ts --out-dir out/bundle --log=error > /dev/null
i=0
for f in "$@"; do
  npx remotion still out/bundle "$comp" "out/stills/$(printf %02d $i).png" --frame="$f" --props="{\"variant\":\"${comp#Ad-}\",\"samples\":$n}" --log=error; i=$((i+1))
done
cols=$(( i < 4 ? i : 4 )); rows=$(( (i+3)/4 ))
ffmpeg -v error -y -framerate 1 -i out/stills/%02d.png -vf "scale=400:-2,tile=${cols}x${rows}:padding=6:color=white" -frames:v 1 -q:v 2 out/sheet.jpg
echo "-> out/sheet.jpg ($i frames: $*)"
