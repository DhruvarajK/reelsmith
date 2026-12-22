#!/bin/bash
# Look at frames without rendering the film. Bundles once, then about 5 s a frame.
# usage (inside the project):  bash stills.sh <samples> <frame> [frame...]     24 is what the render uses; 64 for shots that set samples: 64
# SKIP=1 reuses the last bundle (only when no file changed).   -> out/sheet.jpg, two per row, in order
set -e
n=$1; shift; mkdir -p out/stills; rm -f out/stills/*.png
[ -z "$SKIP" ] && npx remotion bundle src/index.ts --out-dir out/bundle --log=error > /dev/null
i=0
for f in "$@"; do
  npx remotion still out/bundle Film "out/stills/$(printf %02d $i).png" --frame="$f" --props="{\"samples\":$n}" --log=error; i=$((i+1))
done
ffmpeg -v error -y -framerate 1 -i out/stills/%02d.png -vf "scale=960:-2,tile=$([ $i -gt 1 ] && echo 2 || echo 1)x$(( (i+1)/2 )):padding=6:color=white" -frames:v 1 -q:v 2 out/sheet.jpg
echo "-> out/sheet.jpg ($i frames: $*)"
