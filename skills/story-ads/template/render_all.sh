#!/bin/bash
# Render every hook variant: out/ad_A.mp4, out/ad_B.mp4, ...  (run inside the ad project)
set -e
mkdir -p out
for v in $(node -e 'console.log(Object.keys(require("./src/timeline.json")).join(" "))'); do
  echo "rendering variant $v"
  npx remotion render src/index.ts "Ad-$v" "out/ad_$v.mp4" --codec h264 --pixel-format yuv420p --crf 18 --log=error
  npx remotion still src/index.ts "Ad-$v" "out/ad_${v}_cover.png" --frame=20 --log=error
done
ls -la out/ad_*.mp4
