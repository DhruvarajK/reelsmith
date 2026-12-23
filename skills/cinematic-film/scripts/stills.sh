#!/bin/bash
# Kept for older films: bash stills.sh <samples> <frame> [frame...]  -> out/sheet.jpg
# It now runs stills.mjs (one bundle, one browser, about 3x faster). New films: `npm run sheet -- <times>`.
n=$1; shift
exec node "$(dirname "$0")/stills.mjs" --samples "$n" --scale 1 --cols 2 "$@"
