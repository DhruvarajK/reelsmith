#!/bin/bash
# Render only the hooks: out/hook_<V>.mp4 (each opening until 1.2 s into the first shared line)
# and out/hooks_reel.mp4 (all of them back to back). Run inside the ad project.
set -e
mkdir -p out
node -e '
const T = require("./src/timeline.json"), B = require("./beats.json");
const off = Math.round((B.voice_start_s ?? 0.1) * 30), vs = Object.keys(T);
for (const v of vs) {
  const first = T[v].find((r) => vs.every((w) => T[w].some((x) => x.k === r.k)));
  console.log(v, off + Math.round((first ? first.s : 3) * 30) + 36);
}' > out/.hooks
: > out/hooks.txt
while read v last; do
  echo "rendering the hook of variant $v (frames 0-$last)"
  npx remotion render src/index.ts "Ad-$v" "out/hook_$v.mp4" --frames=0-$last --codec h264 --pixel-format yuv420p --crf 18 --log=error
  echo "file 'hook_$v.mp4'" >> out/hooks.txt
done < out/.hooks
ffmpeg -v error -y -f concat -safe 0 -i out/hooks.txt -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k out/hooks_reel.mp4
echo "-> out/hooks_reel.mp4"
