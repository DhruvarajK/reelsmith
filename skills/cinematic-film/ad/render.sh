#!/bin/bash
# bash render.sh draft   -> out/draft.mp4  6 exposures a frame (about 3x faster), small: for timing, acting and sound
# bash render.sh         -> out/ad.mp4     the delivery file
# bash render.sh 0-71    -> out/part.mp4   only those frames, at full quality (check one shot before paying for all of them)
set -e; mkdir -p out; S="$(npm pkg get config.skills | tr -d '"')/cinematic-film/scripts"
[ -f "$S/gpu.py" ] || { echo "first run: npm pkg set config.skills=<the folder that holds cinematic-film>"; exit 1; }
npx remotion bundle src/index.ts --out-dir out/bundle --log=error > /dev/null
R="python3 $S/gpu.py npx remotion render out/bundle Ad"
if [ "$1" = draft ]; then $R out/draft.mp4 --codec h264 --crf 26 --props '{"samples":6,"res":0.5}' --log=error; echo "-> out/draft.mp4"
elif [ -n "$1" ]; then $R out/part.mp4 --frames "$1" --codec h264 --pixel-format yuv420p --crf 17 --log=error; echo "-> out/part.mp4"
else $R out/ad.mp4 --codec h264 --pixel-format yuv420p --crf 17 --x264-preset slow --audio-codec aac --audio-bitrate 256k --log=error; echo "-> out/ad.mp4"; fi
